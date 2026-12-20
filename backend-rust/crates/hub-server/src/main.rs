mod store;

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Query, State,
    },
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use hub_core::{load_game_modules, GameConfig, LogEnvelope};
use loan_bien::{Catalog, GameEngine, PlayerInput, Rng};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    path::PathBuf,
    sync::{Arc, Mutex},
};
use store::{default_avatars, DailyClaim, Friendship, HubStore, MatchRecord, UserSettings};
use tokio::sync::mpsc;
use tower_http::{cors::CorsLayer, services::ServeDir};
use uuid::Uuid;

type Tx = mpsc::UnboundedSender<String>;

struct RoomPlayer {
    id: String,
    user_id: Option<String>,
    username: String,
    name: String,
    is_bot: bool,
    ready: bool,
    tx: Option<Tx>,
}

struct RoomSpectator {
    id: String,
    name: String,
    tx: Tx,
}

struct Room {
    code: String,
    game_id: String,
    host_id: String,
    enabled_expansions: Vec<String>,
    is_private: bool,
    allow_spectators: bool,
    spectators_hear_voice: bool,
    players: Vec<RoomPlayer>,
    spectators: Vec<RoomSpectator>,
    engine: Option<GameEngine>,
    match_saved: bool,
}

struct AppState {
    catalog: Catalog,
    games: Vec<GameConfig>,
    store: Mutex<HubStore>,
    rooms: Mutex<HashMap<String, Room>>,
    logs: Mutex<Vec<LogEnvelope>>,
}

impl AppState {
    fn log(&self, service: &str, action: &str, metadata: Value) {
        if let Ok(mut logs) = self.logs.lock() {
            logs.push(LogEnvelope {
                ts: chrono::Utc::now().to_rfc3339(),
                level: "info".into(),
                service: service.into(),
                action: action.into(),
                metadata,
            });
            if logs.len() > 200 {
                logs.remove(0);
            }
        }
    }
}

fn gen_code(rooms: &HashMap<String, Room>) -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut rng = Rng::from_time();
    loop {
        let mut code = String::with_capacity(6);
        for _ in 0..6 {
            code.push(CHARS[(rng.next_u64() as usize) % CHARS.len()] as char);
        }
        if !rooms.contains_key(&code) {
            return code;
        }
    }
}

fn bearer(headers: &HeaderMap) -> Option<String> {
    let val = headers.get("authorization")?.to_str().ok()?;
    val.strip_prefix("Bearer ").map(|s| s.trim().to_string())
}

fn today_key() -> String {
    chrono::Utc::now().format("%Y-%m-%d").to_string()
}

fn broadcast_room(room: &Room, store: &HubStore) {
    let chat: Vec<&store::ChatMessage> = store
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
            if engine.phase == "finished" || !engine.run_bot_step() {
                break;
            }
        }
        if engine.phase == "finished" && !room.match_saved {
            room.match_saved = true;
            let winner_team = engine
                .winner
                .as_ref()
                .map(|w| w.team.clone())
                .unwrap_or_else(|| "unknown".into());
            let winner_label = engine
                .winner
                .as_ref()
                .map(|w| w.label_vi.clone())
                .unwrap_or_default();
            let players_json: Vec<Value> = engine
                .players
                .iter()
                .map(|ep| {
                    let rp = room.players.iter().find(|p| p.id == ep.id);
                    let won = (winner_team == "law" && (ep.role == "marshal" || ep.role == "deputy"))
                        || (winner_team == "bandit" && ep.role == "bandit")
                        || (winner_team == "drifter" && ep.role == "drifter");
                    json!({
                        "userId": rp.and_then(|x| x.user_id.clone()),
                        "name": ep.name,
                        "isBot": ep.is_bot,
                        "role": ep.role,
                        "character": ep.character.name,
                        "alive": ep.alive,
                        "won": won,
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
                rounds: engine.round_number,
                players: players_json,
                ended_at: chrono::Utc::now().to_rfc3339(),
            });
        }
    }
}

async fn health(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({
        "ok": true,
        "service": "loan-bien-hub-rust",
        "runtime": "rust-axum-tokio",
        "games": st.games.len(),
        "expansions": st.catalog.expansions.len(),
    }))
}

async fn get_games(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({ "ok": true, "games": st.games }))
}

async fn get_catalog(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(st.catalog.to_json_value())
}

async fn get_logs(State(st): State<Arc<AppState>>) -> Json<Value> {
    let logs = st.logs.lock().unwrap().clone();
    Json(json!({ "logs": logs }))
}

async fn get_avatars() -> Json<Value> {
    Json(json!({ "ok": true, "items": default_avatars() }))
}

async fn auth_guest(State(st): State<Arc<AppState>>, body: Option<Json<Value>>) -> Json<Value> {
    let name = body
        .and_then(|b| b.get("displayName").and_then(|v| v.as_str()).map(String::from));
    let (token, account) = st.store.lock().unwrap().create_guest(name);
    st.log("auth", "guest_login", json!({ "user": account["user"]["username"] }));
    Json(json!({ "ok": true, "token": token, "account": account }))
}

async fn auth_google(State(st): State<Arc<AppState>>, Json(body): Json<Value>) -> impl IntoResponse {
    let email = body.get("email").and_then(|v| v.as_str()).unwrap_or("").trim().to_lowercase();
    if email.is_empty() || !email.contains('@') {
        return (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": "Vui lòng nhập Gmail hợp lệ." })));
    }
    let name = body.get("name").and_then(|v| v.as_str()).map(String::from);
    let (token, account) = st.store.lock().unwrap().find_or_create_google(&email, name);
    st.log("auth", "google_login", json!({ "email": email }));
    (StatusCode::OK, Json(json!({ "ok": true, "mode": "local_dev_gmail", "token": token, "account": account })))
}

async fn auth_me(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Chưa đăng nhập." })));
    };
    let Some(account) = st.store.lock().unwrap().user_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    (StatusCode::OK, Json(json!({ "ok": true, "account": account })))
}

async fn auth_logout(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Json<Value> {
    if let Some(token) = bearer(&headers) {
        let mut s = st.store.lock().unwrap();
        s.data.sessions.retain(|x| x.token != token);
        s.save();
    }
    Json(json!({ "ok": true }))
}

async fn update_profile(State(st): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<Value>) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    if let Some(p) = store.data.profiles.iter_mut().find(|p| p.user_id == uid) {
        if let Some(n) = body.get("displayName").and_then(|v| v.as_str()).filter(|s| !s.trim().is_empty()) {
            p.display_name = n.trim().chars().take(40).collect();
        }
        if let Some(b) = body.get("bio").and_then(|v| v.as_str()) {
            p.bio = b.trim().chars().take(200).collect();
        }
        if let Some(a) = body.get("avatarId").and_then(|v| v.as_str()) {
            p.avatar_id = a.to_string();
        }
        if let Some(f) = body.get("frameId") {
            p.frame_id = f.as_str().map(String::from);
        }
        if let Some(h) = body.get("hatId") {
            p.hat_id = h.as_str().map(String::from);
        }
        p.updated_at = chrono::Utc::now().to_rfc3339();
    }
    store.save();
    let account = store.account_bundle(&uid);
    (StatusCode::OK, Json(json!({ "ok": true, "account": account })))
}

async fn update_settings(State(st): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<Value>) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let idx = match store.data.settings.iter().position(|s| s.user_id == uid) {
        Some(i) => i,
        None => {
            store.data.settings.push(UserSettings::default_for(uid.clone()));
            store.data.settings.len() - 1
        }
    };
    let s = &mut store.data.settings[idx];
    if let Some(v) = body.get("masterVolume").and_then(|v| v.as_i64()) { s.master_volume = (v as i32).clamp(0, 100); }
    if let Some(v) = body.get("voiceVolume").and_then(|v| v.as_i64()) { s.voice_volume = (v as i32).clamp(0, 200); }
    if let Some(v) = body.get("sfxEnabled").and_then(|v| v.as_bool()) { s.sfx_enabled = v; }
    if let Some(v) = body.get("uiSoundEnabled").and_then(|v| v.as_bool()) { s.ui_sound_enabled = v; }
    if let Some(v) = body.get("bgmEnabled").and_then(|v| v.as_bool()) { s.bgm_enabled = v; }
    if let Some(v) = body.get("hapticsEnabled").and_then(|v| v.as_bool()) { s.haptics_enabled = v; }
    if let Some(v) = body.get("noiseSuppression").and_then(|v| v.as_str()).filter(|x| ["off", "light", "strong"].contains(x)) {
        s.noise_suppression = v.into();
    }
    if let Some(v) = body.get("micDeviceId").and_then(|v| v.as_str()) { s.mic_device_id = v.into(); }
    let out = s.clone();
    store.save();
    (StatusCode::OK, Json(json!({ "ok": true, "settings": out })))
}

async fn get_rooms(State(st): State<Arc<AppState>>, Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let filter = q.get("status").map(|s| s.as_str()).unwrap_or("all");
    let rooms = st.rooms.lock().unwrap();
    let list: Vec<Value> = rooms
        .values()
        .filter_map(|r| {
            let status = match &r.engine {
                None => "waiting",
                Some(e) if e.phase == "finished" => "finished",
                Some(_) => "playing",
            };
            if filter == "waiting" && (status != "waiting" || r.is_private) { return None; }
            if filter == "playing" && status != "playing" { return None; }
            let host = r.players.iter().find(|p| p.id == r.host_id);
            Some(json!({
                "code": r.code,
                "gameId": r.game_id,
                "hostName": host.map(|h| h.name.as_str()).unwrap_or("Host"),
                "hostUsername": host.map(|h| h.username.as_str()).unwrap_or(""),
                "playerCount": r.players.len(),
                "maxPlayers": if r.enabled_expansions.iter().any(|e| e == "dodge_city") { 8 } else { 7 },
                "spectatorCount": r.spectators.len(),
                "isPrivate": r.is_private,
                "status": status,
                "enabledExpansions": r.enabled_expansions,
            }))
        })
        .collect();
    Json(json!({ "ok": true, "rooms": list }))
}

async fn get_leaderboard(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({ "ok": true, "entries": st.store.lock().unwrap().leaderboard() }))
}

async fn get_world_chat(State(st): State<Arc<AppState>>) -> Json<Value> {
    let store = st.store.lock().unwrap();
    let msgs: Vec<&store::ChatMessage> = store
        .data
        .chat_messages
        .iter()
        .filter(|m| m.scope == "world")
        .rev()
        .take(50)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect();
    Json(json!({ "ok": true, "messages": msgs }))
}

async fn post_world_chat(State(st): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<Value>) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let dname = store.data.profiles.iter().find(|p| p.user_id == uid).map(|p| p.display_name.clone()).unwrap_or_else(|| "Thuyền viên".into());
    let text = body.get("text").and_then(|v| v.as_str()).unwrap_or("");
    let msg = store.add_chat("world", None, Some(uid), dname, text);
    (StatusCode::OK, Json(json!({ "ok": msg.is_some(), "message": msg })))
}

async fn get_daily(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let dk = today_key();
    let claimed = store.data.daily_claims.iter().any(|c| c.user_id == uid && c.date_key == dk);
    let matches_today = store
        .data
        .matches
        .iter()
        .filter(|m| m.ended_at.starts_with(&dk) && m.players.iter().any(|p| p.get("userId").and_then(|v| v.as_str()) == Some(&uid)))
        .count();
    (StatusCode::OK, Json(json!({ "ok": true, "daily": { "dateKey": dk, "claimed": claimed, "matchesToday": matches_today, "rewardCoins": 150 } })))
}

async fn claim_daily(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let dk = today_key();
    if store.data.daily_claims.iter().any(|c| c.user_id == uid && c.date_key == dk) {
        return (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": "Bạn đã nhận thưởng hôm nay rồi." })));
    }
    let (coins, streak) = {
        let Some(u) = store.data.users.iter_mut().find(|u| u.id == uid) else {
            return (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": "Không tìm thấy tài khoản." })));
        };
        u.coins += 150;
        u.streak += 1;
        (u.coins, u.streak)
    };
    store.data.daily_claims.push(DailyClaim {
        user_id: uid,
        date_key: dk,
        reward_coins: 150,
        claimed_at: chrono::Utc::now().to_rfc3339(),
    });
    store.save();
    (StatusCode::OK, Json(json!({ "ok": true, "coins": coins, "streak": streak })))
}

async fn get_matches(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let matches: Vec<&MatchRecord> = store
        .data
        .matches
        .iter()
        .filter(|m| m.players.iter().any(|p| p.get("userId").and_then(|v| v.as_str()) == Some(&uid)))
        .rev()
        .take(10)
        .collect();
    (StatusCode::OK, Json(json!({ "ok": true, "matches": matches })))
}

async fn get_friends(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let enrich = |id: &str| {
        store.data.users.iter().find(|u| u.id == id).map(|u| {
            let p = store.data.profiles.iter().find(|x| x.user_id == id);
            json!({
                "id": u.id, "username": u.username,
                "displayName": p.map(|x| x.display_name.as_str()).unwrap_or(&u.username),
                "level": u.level, "streak": u.streak
            })
        })
    };
    let friends: Vec<Value> = store.data.friendships.iter()
        .filter(|f| f.status == "accepted" && (f.from_user_id == uid || f.to_user_id == uid))
        .filter_map(|f| enrich(if f.from_user_id == uid { &f.to_user_id } else { &f.from_user_id }))
        .collect();
    let incoming: Vec<Value> = store.data.friendships.iter()
        .filter(|f| f.status == "pending" && f.to_user_id == uid)
        .filter_map(|f| enrich(&f.from_user_id).map(|from| json!({ "id": f.id, "from": from, "createdAt": f.created_at })))
        .collect();
    (StatusCode::OK, Json(json!({ "ok": true, "friends": friends, "incoming": incoming })))
}

async fn friend_request(State(st): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<Value>) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let clean = body.get("username").and_then(|v| v.as_str()).unwrap_or("").trim().trim_start_matches('@').to_lowercase();
    let Some(target_id) = store.data.users.iter().find(|u| u.username.to_lowercase() == clean).map(|u| u.id.clone()) else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": format!("Không tìm thấy @{clean}.") })));
    };
    if target_id == uid {
        return (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": "Không thể tự kết bạn." })));
    }
    store.data.friendships.push(Friendship {
        id: Uuid::new_v4().to_string(),
        from_user_id: uid,
        to_user_id: target_id,
        status: "pending".into(),
        created_at: chrono::Utc::now().to_rfc3339(),
    });
    store.save();
    (StatusCode::OK, Json(json!({ "ok": true })))
}

async fn friend_respond(State(st): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<Value>) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else { return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false }))); };
    let mut store = st.store.lock().unwrap();
    let Some(uid) = store.data.sessions.iter().find(|s| s.token == token).map(|s| s.user_id.clone()) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let rid = body.get("requestId").and_then(|v| v.as_str()).unwrap_or("");
    let accept = body.get("accept").and_then(|v| v.as_bool()).unwrap_or(false);
    if let Some(f) = store.data.friendships.iter_mut().find(|f| f.id == rid && f.to_user_id == uid) {
        f.status = if accept { "accepted".into() } else { "declined".into() };
        store.save();
        return (StatusCode::OK, Json(json!({ "ok": true })));
    }
    (StatusCode::BAD_REQUEST, Json(json!({ "ok": false, "error": "Không tìm thấy lời mời." })))
}

async fn ws_handler(ws: WebSocketUpgrade, State(st): State<Arc<AppState>>) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, st))
}

async fn handle_socket(socket: WebSocket, st: Arc<AppState>) {
    let (mut sender, mut receiver) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();

    let writer = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if sender.send(Message::Text(msg)).await.is_err() {
                break;
            }
        }
    });

    let mut current_room: Option<String> = None;
    let mut current_player_id: Option<String> = None;
    let mut is_spectator = false;

    while let Some(Ok(Message::Text(raw))) = receiver.next().await {
        let Ok(msg) = serde_json::from_str::<Value>(&raw) else { continue; };
        let mtype = msg.get("type").and_then(|v| v.as_str()).unwrap_or("");

        match mtype {
            "create_room" => {
                let mut rooms = st.rooms.lock().unwrap();
                let store = st.store.lock().unwrap();
                let code = gen_code(&rooms);
                let user_id = msg.get("userId").and_then(|v| v.as_str()).map(String::from);
                let pid = user_id.clone().unwrap_or_else(|| format!("p_{}", Uuid::new_v4().simple()));
                let room = Room {
                    code: code.clone(),
                    game_id: msg.get("gameId").and_then(|v| v.as_str()).unwrap_or("loan_bien").into(),
                    host_id: pid.clone(),
                    enabled_expansions: vec!["base".into()],
                    is_private: msg.get("isPrivate").and_then(|v| v.as_bool()).unwrap_or(false),
                    allow_spectators: true,
                    spectators_hear_voice: true,
                    players: vec![RoomPlayer {
                        id: pid.clone(),
                        user_id,
                        username: msg.get("username").and_then(|v| v.as_str()).unwrap_or("").into(),
                        name: msg.get("name").and_then(|v| v.as_str()).unwrap_or("Thuyền trưởng").into(),
                        is_bot: false,
                        ready: true,
                        tx: Some(tx.clone()),
                    }],
                    spectators: Vec::new(),
                    engine: None,
                    match_saved: false,
                };
                broadcast_room(&room, &store);
                rooms.insert(code.clone(), room);
                current_room = Some(code);
                current_player_id = Some(pid);
                is_spectator = false;
            }
            "join_room" => {
                let code = msg.get("code").and_then(|v| v.as_str()).unwrap_or("").trim().to_uppercase();
                let mut rooms = st.rooms.lock().unwrap();
                let store = st.store.lock().unwrap();
                let Some(room) = rooms.get_mut(&code) else {
                    let _ = tx.send(json!({ "type": "error", "message": "Không tìm thấy phòng với mã này." }).to_string());
                    continue;
                };
                let user_id = msg.get("userId").and_then(|v| v.as_str()).map(String::from);
                let pid = user_id.clone().unwrap_or_else(|| format!("p_{}", Uuid::new_v4().simple()));
                let name = msg.get("name").and_then(|v| v.as_str()).unwrap_or("Thủy thủ").to_string();
                let max_p = if room.enabled_expansions.iter().any(|e| e == "dodge_city") { 8 } else { 7 };

                if let Some(existing) = room.players.iter_mut().find(|p| p.id == pid) {
                    existing.tx = Some(tx.clone());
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
                    let mut rooms = st.rooms.lock().unwrap();
                    let store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(&code) {
                        if is_spectator {
                            room.spectators.retain(|s| s.id != pid);
                        } else if room.engine.is_none() {
                            room.players.retain(|p| p.id != pid);
                        } else if let Some(p) = room.players.iter_mut().find(|p| p.id == pid) {
                            p.tx = None;
                            p.is_bot = true;
                        }
                        if room.players.iter().all(|p| p.tx.is_none()) && room.spectators.is_empty() {
                            rooms.remove(&code);
                        } else {
                            broadcast_room(room, &store);
                        }
                    }
                }
                let _ = tx.send(json!({ "type": "left_room" }).to_string());
            }
            "toggle_expansion" => {
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let ex = msg.get("expansionId").and_then(|v| v.as_str()).unwrap_or("");
                    if ex.is_empty() || ex == "base" { continue; }
                    let mut rooms = st.rooms.lock().unwrap();
                    let store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(code) {
                        if &room.host_id == pid && room.engine.is_none() {
                            let mut set: HashSet<String> = room.enabled_expansions.drain(..).collect();
                            if !set.remove(ex) { set.insert(ex.to_string()); }
                            set.insert("base".into());
                            room.enabled_expansions = set.into_iter().collect();
                            broadcast_room(room, &store);
                        }
                    }
                }
            }
            "add_bot" => {
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let mut rooms = st.rooms.lock().unwrap();
                    let store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(code) {
                        let max_p = if room.enabled_expansions.iter().any(|e| e == "dodge_city") { 8 } else { 7 };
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
                    let mut rooms = st.rooms.lock().unwrap();
                    let mut store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(code) {
                        if &room.host_id != pid { continue; }
                        while room.players.len() < 4 {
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
                            .map(|p| PlayerInput { id: p.id.clone(), name: p.name.clone(), is_bot: p.is_bot })
                            .collect();
                        match GameEngine::new(&st.catalog, inputs, room.enabled_expansions.clone(), Rng::from_time()) {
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
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let text = msg.get("text").and_then(|v| v.as_str()).unwrap_or("");
                    let mut rooms = st.rooms.lock().unwrap();
                    let mut store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(code) {
                        let sender_name = room
                            .players
                            .iter()
                            .find(|p| &p.id == pid)
                            .map(|p| p.name.clone())
                            .or_else(|| room.spectators.iter().find(|s| &s.id == pid).map(|s| s.name.clone()))
                            .unwrap_or_else(|| "Thuyền viên".into());
                        store.add_chat("room", Some(code.clone()), Some(pid.clone()), sender_name, text);
                        broadcast_room(room, &store);
                    }
                }
            }
            "play_card" | "respond_attack" | "end_turn" => {
                if is_spectator { continue; }
                if let (Some(code), Some(pid)) = (&current_room, &current_player_id) {
                    let mut rooms = st.rooms.lock().unwrap();
                    let mut store = st.store.lock().unwrap();
                    if let Some(room) = rooms.get_mut(code) {
                        let res = if let Some(eng) = &mut room.engine {
                            match mtype {
                                "play_card" => eng.play_card(
                                    pid,
                                    msg.get("cardUid").and_then(|v| v.as_str()).unwrap_or(""),
                                    msg.get("targetId").and_then(|v| v.as_str()),
                                ),
                                "respond_attack" => eng.respond_attack(pid, msg.get("dodgeCardUid").and_then(|v| v.as_str())),
                                _ => eng.end_turn(pid),
                            }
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
        let mut rooms = st.rooms.lock().unwrap();
        let store = st.store.lock().unwrap();
        if let Some(room) = rooms.get_mut(&code) {
            if is_spectator {
                room.spectators.retain(|s| s.id != pid);
            } else if let Some(p) = room.players.iter_mut().find(|p| p.id == pid) {
                p.tx = None;
                if room.engine.is_some() { p.is_bot = true; }
            }
            if room.players.iter().all(|p| p.tx.is_none()) && room.spectators.is_empty() {
                rooms.remove(&code);
            } else {
                broadcast_room(room, &store);
            }
        }
    }
    writer.abort();
}

#[tokio::main]
async fn main() {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let catalog = Catalog::load_from_dir(&root.join("shared/data")).expect("Failed to load shared/data");
    let games = load_game_modules(&root.join("games"));
    let db_path = root.join("server/data/hub_db.json");
    let web_dir = root.join("web-preview");

    let state = Arc::new(AppState {
        catalog,
        games,
        store: Mutex::new(HubStore::load(db_path)),
        rooms: Mutex::new(HashMap::new()),
        logs: Mutex::new(Vec::new()),
    });
    state.log("hub", "rust_server_started", json!({ "port": 8080 }));

    let app = Router::new()
        .route("/health", get(health))
        .route("/api/games", get(get_games))
        .route("/api/catalog", get(get_catalog))
        .route("/api/logs", get(get_logs))
        .route("/api/avatars", get(get_avatars))
        .route("/api/auth/guest", post(auth_guest))
        .route("/api/auth/google", post(auth_google))
        .route("/api/auth/me", get(auth_me))
        .route("/api/auth/logout", post(auth_logout))
        .route("/api/profile", axum::routing::put(update_profile))
        .route("/api/settings", axum::routing::put(update_settings))
        .route("/api/rooms", get(get_rooms))
        .route("/api/leaderboard", get(get_leaderboard))
        .route("/api/chat/world", get(get_world_chat).post(post_world_chat))
        .route("/api/daily", get(get_daily))
        .route("/api/daily/claim", post(claim_daily))
        .route("/api/matches", get(get_matches))
        .route("/api/friends", get(get_friends))
        .route("/api/friends/request", post(friend_request))
        .route("/api/friends/respond", post(friend_respond))
        .route("/ws", get(ws_handler))
        .fallback_service(ServeDir::new(web_dir))
        .layer(CorsLayer::permissive())
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await.expect("bind 8080");
    println!("Loạn Biển RUST Hub running at http://localhost:8080");
    axum::serve(listener, app).await.expect("serve");
}
