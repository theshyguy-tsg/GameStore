use crate::state::{bearer, AppState};
use crate::store::{ChatMessage, Friendship};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use std::sync::Arc;
use uuid::Uuid;

pub fn router() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/chat/world", get(get_world_chat).post(post_world_chat))
        .route("/api/friends", get(get_friends))
        .route("/api/friends/request", post(friend_request))
        .route("/api/friends/respond", post(friend_respond))
}

async fn get_world_chat(State(st): State<Arc<AppState>>) -> Json<Value> {
    let store = st.lock_store();
    let msgs: Vec<&ChatMessage> = store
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

async fn post_world_chat(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let mut store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let dname = store
        .data
        .profiles
        .iter()
        .find(|p| p.user_id == uid)
        .map(|p| p.display_name.clone())
        .unwrap_or_else(|| "Thuyền viên".into());
    let text = body.get("text").and_then(|v| v.as_str()).unwrap_or("");
    let msg = store.add_chat("world", None, Some(uid), dname, text);
    (StatusCode::OK, Json(json!({ "ok": msg.is_some(), "message": msg })))
}

async fn get_friends(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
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
    let friends: Vec<Value> = store
        .data
        .friendships
        .iter()
        .filter(|f| f.status == "accepted" && (f.from_user_id == uid || f.to_user_id == uid))
        .filter_map(|f| enrich(if f.from_user_id == uid { &f.to_user_id } else { &f.from_user_id }))
        .collect();
    let incoming: Vec<Value> = store
        .data
        .friendships
        .iter()
        .filter(|f| f.status == "pending" && f.to_user_id == uid)
        .filter_map(|f| enrich(&f.from_user_id).map(|from| json!({ "id": f.id, "from": from, "createdAt": f.created_at })))
        .collect();
    (StatusCode::OK, Json(json!({ "ok": true, "friends": friends, "incoming": incoming })))
}

async fn friend_request(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let mut store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let clean = body
        .get("username")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .trim_start_matches('@')
        .to_lowercase();
    let Some(target_id) = store
        .data
        .users
        .iter()
        .find(|u| u.username.to_lowercase() == clean)
        .map(|u| u.id.clone())
    else {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "ok": false, "error": format!("Không tìm thấy @{clean}.") })),
        );
    };
    if target_id == uid {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "ok": false, "error": "Không thể tự kết bạn." })),
        );
    }
    let already_exists = store.data.friendships.iter().any(|f| {
        (f.status == "pending" || f.status == "accepted")
            && ((f.from_user_id == uid && f.to_user_id == target_id)
                || (f.from_user_id == target_id && f.to_user_id == uid))
    });
    if already_exists {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "ok": false, "error": "Đã gửi lời mời hoặc đã là bạn bè." })),
        );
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

async fn friend_respond(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false })));
    };
    let mut store = st.lock_store();
    let Some(uid) = store.user_id_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    let rid = body.get("requestId").and_then(|v| v.as_str()).unwrap_or("");
    let accept = body.get("accept").and_then(|v| v.as_bool()).unwrap_or(false);
    if let Some(f) = store
        .data
        .friendships
        .iter_mut()
        .find(|f| f.id == rid && f.to_user_id == uid)
    {
        f.status = if accept { "accepted".into() } else { "declined".into() };
        store.save();
        return (StatusCode::OK, Json(json!({ "ok": true })));
    }
    (
        StatusCode::BAD_REQUEST,
        Json(json!({ "ok": false, "error": "Không tìm thấy lời mời." })),
    )
}
