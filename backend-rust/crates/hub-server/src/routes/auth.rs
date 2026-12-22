use crate::state::{bearer, AppState};
use crate::store::{default_avatars, UserSettings};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post, put},
    Json, Router,
};
use serde_json::{json, Value};
use std::sync::Arc;

pub fn router() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/auth/guest", post(auth_guest))
        .route("/api/auth/google", post(auth_google))
        .route("/api/auth/me", get(auth_me))
        .route("/api/auth/logout", post(auth_logout))
        .route("/api/profile", put(update_profile))
        .route("/api/settings", put(update_settings))
}

async fn auth_guest(State(st): State<Arc<AppState>>, body: Option<Json<Value>>) -> Json<Value> {
    let name = body.and_then(|b| b.get("displayName").and_then(|v| v.as_str()).map(String::from));
    let (token, account) = st.lock_store().create_guest(name);
    st.log("auth", "guest_login", json!({ "user": account["user"]["username"] }));
    Json(json!({ "ok": true, "token": token, "account": account }))
}

async fn auth_google(State(st): State<Arc<AppState>>, Json(body): Json<Value>) -> impl IntoResponse {
    if AppState::is_production() {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "ok": false, "error": "Chế độ local_dev_gmail bị tắt trên production; cần xác thực Google OAuth idToken." })),
        );
    }
    let email = body
        .get("email")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_lowercase();
    if email.is_empty() || !email.contains('@') {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "ok": false, "error": "Vui lòng nhập Gmail hợp lệ." })),
        );
    }
    let name = body.get("name").and_then(|v| v.as_str()).map(String::from);
    let (token, account) = st.lock_store().find_or_create_google(&email, name);
    st.log("auth", "google_login", json!({ "email": email }));
    (
        StatusCode::OK,
        Json(json!({ "ok": true, "mode": "local_dev_gmail", "token": token, "account": account })),
    )
}

async fn auth_me(State(st): State<Arc<AppState>>, headers: HeaderMap) -> impl IntoResponse {
    let Some(token) = bearer(&headers) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Chưa đăng nhập." })));
    };
    let Some(account) = st.lock_store().user_by_token(&token) else {
        return (StatusCode::UNAUTHORIZED, Json(json!({ "ok": false, "error": "Phiên hết hạn." })));
    };
    (StatusCode::OK, Json(json!({ "ok": true, "account": account })))
}

async fn auth_logout(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Json<Value> {
    if let Some(token) = bearer(&headers) {
        let mut s = st.lock_store();
        s.data.sessions.retain(|x| x.token != token);
        s.save();
    }
    Json(json!({ "ok": true }))
}

async fn update_profile(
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
    let catalog = default_avatars();
    if let Some(f) = body.get("frameId").and_then(|v| v.as_str()) {
        let allowed = catalog.iter().any(|i| i.category == "frame" && i.id == f && (i.is_default || i.price_coins <= 0));
        if !allowed {
            return (StatusCode::FORBIDDEN, Json(json!({ "ok": false, "error": "Bạn chưa sở hữu khung này." })));
        }
    }
    if let Some(h) = body.get("hatId").and_then(|v| v.as_str()) {
        let allowed = catalog.iter().any(|i| i.category == "hat" && i.id == h && (i.is_default || i.price_coins <= 0));
        if !allowed {
            return (StatusCode::FORBIDDEN, Json(json!({ "ok": false, "error": "Bạn chưa sở hữu mũ này." })));
        }
    }
    if let Some(p) = store.data.profiles.iter_mut().find(|p| p.user_id == uid) {
        if let Some(n) = body
            .get("displayName")
            .and_then(|v| v.as_str())
            .filter(|s| !s.trim().is_empty())
        {
            p.display_name = n.trim().chars().take(40).collect();
        }
        if let Some(b) = body.get("bio").and_then(|v| v.as_str()) {
            p.bio = b.trim().chars().take(200).collect();
        }
        if let Some(a) = body.get("avatarId").and_then(|v| v.as_str()) {
            let valid_static = catalog.iter().any(|i| i.category == "base_avatar" && i.id == a);
            let valid_custom = a.starts_with("custom:/assets/uploads/avatars/");
            if valid_static || valid_custom {
                p.avatar_id = a.to_string();
            }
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

async fn update_settings(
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
    let idx = match store.data.settings.iter().position(|s| s.user_id == uid) {
        Some(i) => i,
        None => {
            store.data.settings.push(UserSettings::default_for(uid.clone()));
            store.data.settings.len() - 1
        }
    };
    let s = &mut store.data.settings[idx];
    if let Some(v) = body.get("masterVolume").and_then(|v| v.as_i64()) {
        s.master_volume = (v as i32).clamp(0, 100);
    }
    if let Some(v) = body.get("voiceVolume").and_then(|v| v.as_i64()) {
        s.voice_volume = (v as i32).clamp(0, 200);
    }
    if let Some(v) = body.get("sfxEnabled").and_then(|v| v.as_bool()) {
        s.sfx_enabled = v;
    }
    if let Some(v) = body.get("uiSoundEnabled").and_then(|v| v.as_bool()) {
        s.ui_sound_enabled = v;
    }
    if let Some(v) = body.get("bgmEnabled").and_then(|v| v.as_bool()) {
        s.bgm_enabled = v;
    }
    if let Some(v) = body.get("hapticsEnabled").and_then(|v| v.as_bool()) {
        s.haptics_enabled = v;
    }
    if let Some(v) = body
        .get("noiseSuppression")
        .and_then(|v| v.as_str())
        .filter(|x| ["off", "light", "strong"].contains(x))
    {
        s.noise_suppression = v.into();
    }
    if let Some(v) = body.get("micDeviceId").and_then(|v| v.as_str()) {
        s.mic_device_id = v.into();
    }
    let out = s.clone();
    store.save();
    (StatusCode::OK, Json(json!({ "ok": true, "settings": out })))
}
