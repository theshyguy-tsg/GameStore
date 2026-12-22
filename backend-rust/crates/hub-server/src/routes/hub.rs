use crate::state::{bearer, today_key, AppState};
use crate::store::{default_avatars, DailyClaim, MatchRecord};
use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Arc;

pub fn router() -> Router<Arc<AppState>> {
    Router::new()
        .route("/health", get(health))
        .route("/api/games", get(get_games))
        .route("/api/catalog", get(get_default_catalog))
        .route("/api/games/:game_id/catalog", get(get_game_catalog))
        .route("/api/logs", get(get_logs))
        .route("/api/avatars", get(get_avatars))
        .route("/api/rooms", get(get_rooms))
        .route("/api/leaderboard", get(get_leaderboard))
        .route("/api/daily", get(get_daily))
        .route("/api/daily/claim", post(claim_daily))
        .route("/api/matches", get(get_matches))
}

async fn health(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({
        "ok": true,
        "service": "loan-bien-hub-rust",
        "runtime": "rust-axum-tokio",
        "games": st.games.len(),
        "plugins": st.plugins.keys().collect::<Vec<_>>(),
    }))
}

async fn get_games(State(st): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({ "ok": true, "games": st.games }))
}

async fn get_default_catalog(State(st): State<Arc<AppState>>) -> Json<Value> {
    let val = st
        .plugins
        .get("loan_bien")
        .map(|p| p.catalog_json())
        .unwrap_or(Value::Null);
    Json(val)
}

async fn get_game_catalog(
    State(st): State<Arc<AppState>>,
    Path(game_id): Path<String>,
) -> impl IntoResponse {
    match st.plugins.get(&game_id) {
        Some(plugin) => (StatusCode::OK, Json(plugin.catalog_json())),
        None => (
            StatusCode::NOT_FOUND,
            Json(json!({ "ok": false, "error": format!("Game plugin '{game_id}' chưa sẵn sàng.") })),
        ),
    }
}

async fn get_logs(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Cần đăng nhập." })));
    };
    let is_admin = {
        let store = st.lock_store();
        store
            .user_id_by_token(&token)
            .map(|uid| store.is_admin_user(&uid))
            .unwrap_or(false)
    };
    if !is_admin {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "ok": false, "error": "Chỉ quản trị viên mới được xem logs." })),
        );
    }
    let logs = st.lock_logs().clone();
    (StatusCode::OK, Json(json!({ "logs": logs })))
}

async fn get_avatars() -> Json<Value> {
    Json(json!({ "ok": true, "items": default_avatars() }))
}

async fn get_rooms(
    State(st): State<Arc<AppState>>,
    Query(q): Query<HashMap<String, String>>,
) -> Json<Value> {
    let filter = q.get("status").map(|s| s.as_str()).unwrap_or("all");
    let rooms = st.lock_rooms();
    let list: Vec<Value> = rooms
        .values()
        .filter_map(|r| {
            let status = match &r.engine {
                None => "waiting",
                Some(e) if e.is_finished() => "finished",
                Some(_) => "playing",
            };
            if filter == "waiting" && (status != "waiting" || r.is_private) {
                return None;
            }
            if filter == "playing" && status != "playing" {
                return None;
            }
            let host = r.players.iter().find(|p| p.id == r.host_id);
            Some(json!({
                "code": r.code,
                "gameId": r.game_id,
                "hostName": host.map(|h| h.name.as_str()).unwrap_or("Host"),
                "hostUsername": host.map(|h| h.username.as_str()).unwrap_or(""),
                "playerCount": r.players.len(),
                "maxPlayers": st.max_players_for(&r.game_id, &r.enabled_expansions),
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
    Json(json!({ "ok": true, "entries": st.lock_store().leaderboard() }))
}

async fn get_daily(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let dk = today_key();
    let claimed = store
        .data
        .daily_claims
        .iter()
        .any(|c| c.user_id == uid && c.date_key == dk);
    let matches_today = store
        .data
        .matches
        .iter()
        .filter(|m| {
            m.ended_at.starts_with(&dk)
                && m.players
                    .iter()
                    .any(|p| p.get("userId").and_then(|v| v.as_str()) == Some(&uid))
        })
        .count();
    (
        StatusCode::OK,
        Json(json!({ "ok": true, "daily": { "dateKey": dk, "claimed": claimed, "matchesToday": matches_today, "rewardCoins": 150 } })),
    )
}

async fn claim_daily(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let mut store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let dk = today_key();
    if store
        .data
        .daily_claims
        .iter()
        .any(|c| c.user_id == uid && c.date_key == dk)
    {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "ok": false, "error": "Bạn đã nhận thưởng hôm nay rồi." })),
        );
    }
    let (coins, streak) = {
        let Some(u) = store.data.users.iter_mut().find(|u| u.id == uid) else {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "ok": false, "error": "Không tìm thấy tài khoản." })),
            );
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
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let matches: Vec<&MatchRecord> = store
        .data
        .matches
        .iter()
        .filter(|m| {
            m.players
                .iter()
                .any(|p| p.get("userId").and_then(|v| v.as_str()) == Some(&uid))
        })
        .rev()
        .take(10)
        .collect();
    (StatusCode::OK, Json(json!({ "ok": true, "matches": matches })))
}
