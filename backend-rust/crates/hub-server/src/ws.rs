use crate::state::{gen_room_code, AppState, Room, RoomPlayer, RoomSpectator};
use crate::store::{ChatMessage, HubStore, MatchRecord};
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Query, State,
    },
    response::IntoResponse,
};
use futures_util::{SinkExt, StreamExt};
use hub_core::PlayerInput;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::sync::Arc;
use tokio::sync::mpsc;
use uuid::Uuid;

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    Query(q): Query<HashMap<String, String>>,
    State(st): State<Arc<AppState>>,
) -> impl IntoResponse {
    let initial_user_id = q
        .get("token")
        .and_then(|t| st.lock_store().user_id_by_token(t));
    ws.on_upgrade(move |socket| handle_socket(socket, st, initial_user_id))
}

fn broadcast_room(room: &mut Room, store: &HubStore) {
    let chat: Vec<&ChatMessage> = store
        .data
        .chat_messages
        .iter()
        .filter(|m| m.scope == "room" && m.room_code.as_deref() == Some(&room.code))
        .rev()
        .take(40)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect();

    let events = room
        .engine
        .as_mut()
        .map(|e| e.drain_events())
        .unwrap_or_default();

    let base = json!({
        "type": if room.engine.is_some() { "game_state" } else { "room_state" },
        "roomCode": room.code,
        "gameId": room.game_id,
        "hostId": room.host_id,
        "enabledExpansions": room.enabled_expansions,
        "roomSettings": {
            "isPrivate": room.is_private,
            "allowSpectators": room.allow_spectators,
            "spectatorsHearVoice": room.spectators_hear_voice,
            "ruleMode": "full",
            "turnTimeoutSec": 45,
        },
        "players": room.players.iter().map(|p| json!({
            "id": p.id, "name": p.name, "username": p.username, "isBot": p.is_bot, "ready": p.ready
        })).collect::<Vec<_>>(),
        "spectators": room.spectators.iter().map(|s| json!({ "id": s.id, "name": s.name })).collect::<Vec<_>>(),
        "chatMessages": chat,
        "events": events,
    });

    for p in &room.players {
        if let Some(tx) = &p.tx {
            let mut msg = base.clone();
            msg["youId"] = json!(p.id);
            msg["isSpectator"] = json!(false);
            msg["game"] = room
                .engine
                .as_ref()
                .map(|e| e.public_state(Some(&p.id)))
                .unwrap_or(Value::Null);
            let _ = tx.send(msg.to_string());
        }
    }
    for sp in &room.spectators {
        let mut msg = base.clone();
        msg["youId"] = json!(sp.id);
        msg["isSpectator"] = json!(true);
        msg["game"] = room
            .engine
            .as_ref()
            .map(|e| e.public_state(None))
            .unwrap_or(Value::Null);
        let _ = sp.tx.send(msg.to_string());
    }
}

fn drive_bots_and_persist(room: &mut Room, store: &mut HubStore) {
    if let Some(engine) = &mut room.engine {
        for _ in 0..40 {
            if engine.is_finished() || !engine.run_bot_step() {
                break;
            }
        }
        if engine.is_finished() && !room.match_saved {
            room.match_saved = true;
            let winner = engine.winner();
            let winner_team = winner
                .as_ref()
                .map(|w| w.team.clone())
                .unwrap_or_else(|| "unknown".into());
            let winner_label = winner
                .as_ref()
                .map(|w| w.label_vi.clone())
                .unwrap_or_default();
            let players_json: Vec<Value> = engine
                .player_summaries()
                .into_iter()
                .map(|ep| {
                    let rp = room.players.iter().find(|p| p.id == ep.player_id);
                    json!({
                        "userId": rp.and_then(|x| x.user_id.clone()),
                        "name": ep.name,
                        "isBot": ep.is_bot,
                        "role": ep.role,
                        "character": ep.character,
                        "alive": ep.alive,
                        "won": ep.won,
                    })
                })
                .collect();
            store.record_match(MatchRecord {
                id: Uuid::new_v4().to_string(),
                room_code: room.code.clone(),
                game_id: room.game_id.clone(),
                expansions: room.enabled_expansions.clone(),
                winner_team,
                winner_label,
                rounds: engine.round_number(),
                players: players_json,
                ended_at: chrono::Utc::now().to_rfc3339(),
            });
        }
    }
}

async fn handle_socket(socket: WebSocket, st: Arc<AppState>, initial_user_id: Option<String>) {
    let (mut sender, mut receiver) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();

    let writer = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if sender.send(Message::Text(msg)).await.is_err() {
                break;
            }
        }
    });

    let mut verified_user_id: Option<String> = initial_user_id;
    let mut current_room: Option<String> = None;
    let mut current_player_id: Option<String> = None;
    let mut is_spectator = false;
    let mut chat_timestamps: Vec<i64> = Vec::new();

    while let Some(Ok(Message::Text(raw))) = receiver.next().await {
        if raw.len() > 64 * 1024 {
            let _ = tx.send(json!({ "type": "error", "message": "Payload quá lớn." }).to_string());
            continue;
        }
        let Ok(msg) = serde_json::from_str::<Value>(&raw) else {
            continue;
        };

        // Chỉ tin session token hợp lệ (chống giả mạo userId từ client)
        if let Some(tok) = msg.get("token").and_then(|v| v.as_str()).filter(|s| !s.trim().is_empty()) {
            if let Some(uid) = st.lock_store().user_id_by_token(tok.trim()) {
                verified_user_id = Some(uid);
            }
        }

        let mtype = msg.get("type").and_then(|v| v.as_str()).unwrap_or("");

        match mtype {
            "create_room" => {
                let mut rooms = st.lock_rooms();
                let store = st.lock_store();
                let code = gen_room_code(&rooms);
                let user_id = verified_user_id.clone();
                let pid = user_id
                    .clone()
                    .unwrap_or_else(|| format!("p_{}", Uuid::new_v4().simple()));
                let mut room = Room {
                    code: code.clone(),
                    game_id: msg
                        .get("gameId")
                        .and_then(|v| v.as_str())
                        .unwrap_or("loan_bien")
                        .into(),
                    host_id: pid.clone(),
                    enabled_expansions: vec!["base".into()],
                    is_private: msg.get("isPrivate").and_then(|v| v.as_bool()).unwrap_or(false),
                    allow_spectators: true,
                    spectators_hear_voice: true,
                    players: vec![RoomPlayer {
                        id: pid.clone(),
                        user_id,
                        username: msg.get("username").and_then(|v| v.as_str()).unwrap_or("").into(),
                        name: msg
                            .get("name")
                            .and_then(|v| v.as_str())
                            .unwrap_or("Thuyền trưởng")
                            .into(),
                        is_bot: false,
                        ready: true,
                        tx: Some(tx.clone()),
                    }],
                    spectators: Vec::new(),
                    engine: None,
                    match_saved: false,
                };
                broadcast_room(&mut room, &store);
                rooms.insert(code.clone(), room);
                current_room = Some(code);
                current_player_id = Some(pid);
                is_spectator = false;
            }
            "join_room" => {
                let code = msg
                    .get("code")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_uppercase();
                let mut rooms = st.lock_rooms();
                let store = st.lock_store();
                let Some(room) = rooms.get_mut(&code) else {
                    let _ = tx.send(json!({ "type": "error", "message": "Không tìm thấy phòng với mã này." }).to_string());
                    continue;
                };
                let user_id = verified_user_id.clone();
                let pid = user_id
                    .clone()
                    .unwrap_or_else(|| format!("p_{}", Uuid::new_v4().simple()));
                let name = msg.get("name").and_then(|v| v.as_str()).unwrap_or("Thủy thủ").to_string();
                let max_p = st.max_players_for(&room.game_id, &room.enabled_expansions);

                // Chỉ cho phép reconnect vào ghế cũ nếu đã xác thực đúng user_id
                let reconnect_seat = user_id
                    .as_deref()
                    .and_then(|uid| room.players.iter_mut().find(|p| p.user_id.as_deref() == Some(uid)));

                if let Some(existing) = reconnect_seat {
                    let existing_pid = existing.id.clone();
                    existing.tx = Some(tx.clone());
                    existing.is_bot = false;
                    if let Some(eng) = &mut room.engine {
                        eng.set_player_bot(&existing_pid, false);
                    }
                    is_spectator = false;
                } else if room.engine.is_some() || room.players.len() >= max_p {
                    if !room.allow_spectators || room.spectators.len() >= 30 {
                        let _ = tx.send(json!({ "type": "error", "message": "Phòng đã đầy hoặc đang chơi." }).to_string());
                        continue;
                    }
                    room.spectators.push(RoomSpectator { id: pid.clone(), name, tx: tx.clone() });
                    is_spectator = true;
                } else {
                    room.players.push(RoomPlayer {
                        id: pid.clone(),
                        user_id,
                        username: msg.get("username").and_then(|v| v.as_str()).unwrap_or("").into(),
                        name,
                        is_bot: false,
                        ready: false,
                        tx: Some(tx.clone()),
                    });
                    is_spectator = false;
                }
                broadcast_room(room, &store);
                current_room = Some(code);
                current_player_id = Some(pid);
            }
            "leave_room" => {
                if let (Some(code), Some(pid)) = (current_room.take(), current_player_id.take()) {
                    let mut rooms = st.lock_rooms();
                    let mut store = st.lock_store();
                    if let Some(room) = rooms.get_mut(&code) {
                        if is_spectator {
                            room.spectators.retain(|s| s.id != pid);
                        } else if room.engine.is_none() {
                            room.players.retain(|p| p.id != pid);
                        } else if let Some(p) = room.players.iter_mut().find(|p| p.id == pid) {
                            p.tx = None;
                            p.is_bot = true;
                            if let Some(eng) = &mut room.engine {
                                eng.set_player_bot(&pid, true);
                            }
                        }
                        if room.players.iter().all(|p| p.tx.is_none()) && room.spectators.is_empty() {
                            rooms.remove(&code);
                        } else {
                            drive_bots_and_persist(room, &mut store);
                            broadcast_room(room, &store);
                        }
                    }
                }
                let _ = tx.send(json!({ "type": "left_room" }).to_string());
            }
            "toggle_expansion" => {
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let ex = msg.get("expansionId").and_then(|v| v.as_str()).unwrap_or("");
                    if ex.is_empty() || ex == "base" {
                        continue;
                    }
                    let mut rooms = st.lock_rooms();
                    let store = st.lock_store();
                    if let Some(room) = rooms.get_mut(code) {
                        if &room.host_id == pid && room.engine.is_none() {
                            let mut set: HashSet<String> = room.enabled_expansions.drain(..).collect();
                            if !set.remove(ex) {
                                set.insert(ex.to_string());
                            }
                            set.insert("base".into());
                            room.enabled_expansions = set.into_iter().collect();
                            broadcast_room(room, &store);
                        }
                    }
                }
            }
            "add_bot" => {
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let mut rooms = st.lock_rooms();
                    let store = st.lock_store();
                    if let Some(room) = rooms.get_mut(code) {
                        let max_p = st.max_players_for(&room.game_id, &room.enabled_expansions);
                        if &room.host_id == pid && room.engine.is_none() && room.players.len() < max_p {
                            let idx = room.players.iter().filter(|p| p.is_bot).count() + 1;
                            room.players.push(RoomPlayer {
                                id: format!("bot_{}_{}", Uuid::new_v4().simple(), idx),
                                user_id: None,
                                username: format!("bot_{idx}"),
                                name: format!("Máy {idx}"),
                                is_bot: true,
                                ready: true,
                                tx: None,
                            });
                            broadcast_room(room, &store);
                        }
                    }
                }
            }
            "start_game" => {
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let mut rooms = st.lock_rooms();
                    let mut store = st.lock_store();
                    if let Some(room) = rooms.get_mut(code) {
                        if &room.host_id != pid {
                            continue;
                        }
                        let Some(plugin) = st.plugins.get(&room.game_id) else {
                            let _ = tx.send(
                                json!({ "type": "error", "message": format!("Game '{}' chưa có engine sẵn sàng.", room.game_id) })
                                    .to_string(),
                            );
                            continue;
                        };
                        let min_auto = st.min_players_for_auto_bot(&room.game_id);
                        while room.players.len() < min_auto {
                            let idx = room.players.iter().filter(|p| p.is_bot).count() + 1;
                            room.players.push(RoomPlayer {
                                id: format!("bot_{}_{}", Uuid::new_v4().simple(), idx),
                                user_id: None,
                                username: format!("bot_{idx}"),
                                name: format!("Máy {idx}"),
                                is_bot: true,
                                ready: true,
                                tx: None,
                            });
                        }
                        let inputs: Vec<PlayerInput> = room
                            .players
                            .iter()
                            .map(|p| PlayerInput {
                                id: p.id.clone(),
                                name: p.name.clone(),
                                is_bot: p.is_bot,
                            })
                            .collect();
                        match plugin.create_match(inputs, room.enabled_expansions.clone()) {
                            Ok(eng) => {
                                room.match_saved = false;
                                room.engine = Some(eng);
                                drive_bots_and_persist(room, &mut store);
                                broadcast_room(room, &store);
                            }
                            Err(e) => {
                                let _ = tx.send(json!({ "type": "error", "message": e }).to_string());
                            }
                        }
                    }
                }
            }
            "chat_message" => {
                let now_ms = chrono::Utc::now().timestamp_millis();
                chat_timestamps.retain(|&t| now_ms - t < 10_000);
                if chat_timestamps.len() >= 6 {
                    let _ = tx.send(json!({ "type": "error", "message": "Bạn gửi tin nhắn quá nhanh." }).to_string());
                    continue;
                }
                chat_timestamps.push(now_ms);
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let text = msg.get("text").and_then(|v| v.as_str()).unwrap_or("");
                    let mut rooms = st.lock_rooms();
                    let mut store = st.lock_store();
                    if let Some(room) = rooms.get_mut(code) {
                        let sender_name = room
                            .players
                            .iter()
                            .find(|p| &p.id == pid)
                            .map(|p| p.name.clone())
                            .or_else(|| room.spectators.iter().find(|s| &s.id == pid).map(|s| s.name.clone()))
                            .unwrap_or_else(|| "Thuyền viên".into());
                        store.add_chat("room", Some(code.clone()), verified_user_id.clone(), sender_name, text);
                        broadcast_room(room, &store);
                    }
                }
            }
            "game_action" | "play_card" | "respond_attack" | "end_turn" => {
                if is_spectator {
                    continue;
                }
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let action_name = if mtype == "game_action" {
                        msg.get("action").and_then(|v| v.as_str()).unwrap_or("")
                    } else {
                        mtype
                    };
                    let mut rooms = st.lock_rooms();
                    let mut store = st.lock_store();
                    if let Some(room) = rooms.get_mut(code) {
                        let res = if let Some(eng) = &mut room.engine {
                            eng.handle_action(pid, action_name, &msg)
                        } else {
                            continue;
                        };
                        if let Err(e) = res {
                            let _ = tx.send(json!({ "type": "error", "message": e }).to_string());
                        }
                        drive_bots_and_persist(room, &mut store);
                        broadcast_room(room, &store);
                    }
                }
            }
            _ => {}
        }
    }

    if let (Some(code), Some(pid)) = (current_room, current_player_id) {
        let mut rooms = st.lock_rooms();
        let mut store = st.lock_store();
        if let Some(room) = rooms.get_mut(&code) {
            if is_spectator {
                room.spectators.retain(|s| s.id != pid);
            } else if let Some(p) = room.players.iter_mut().find(|p| p.id == pid) {
                p.tx = None;
                if room.engine.is_some() {
                    p.is_bot = true;
                    if let Some(eng) = &mut room.engine {
                        eng.set_player_bot(&pid, true);
                    }
                }
            }
            if room.players.iter().all(|p| p.tx.is_none()) && room.spectators.is_empty() {
                rooms.remove(&code);
            } else {
                drive_bots_and_persist(room, &mut store);
                broadcast_room(room, &store);
            }
        }
    }
    writer.abort();
}
