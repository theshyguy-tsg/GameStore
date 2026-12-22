use crate::store::HubStore;
use axum::http::HeaderMap;
use hub_core::{GameConfig, GameInstance, GamePlugin, LogEnvelope};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::{Arc, Mutex, MutexGuard};
use tokio::sync::mpsc;

pub type Tx = mpsc::UnboundedSender<String>;

pub struct RoomPlayer {
    pub id: String,
    pub user_id: Option<String>,
    pub username: String,
    pub name: String,
    pub is_bot: bool,
    pub ready: bool,
    pub tx: Option<Tx>,
}

pub struct RoomSpectator {
    pub id: String,
    pub name: String,
    pub tx: Tx,
}

pub struct Room {
    pub code: String,
    pub game_id: String,
    pub host_id: String,
    pub enabled_expansions: Vec<String>,
    pub is_private: bool,
    pub allow_spectators: bool,
    pub spectators_hear_voice: bool,
    pub players: Vec<RoomPlayer>,
    pub spectators: Vec<RoomSpectator>,
    pub engine: Option<Box<dyn GameInstance>>,
    pub match_saved: bool,
}

pub struct AppState {
    pub games: Vec<GameConfig>,
    pub plugins: HashMap<String, Arc<dyn GamePlugin>>,
    pub store: Mutex<HubStore>,
    pub rooms: Mutex<HashMap<String, Room>>,
    pub logs: Mutex<Vec<LogEnvelope>>,
}

impl AppState {
    pub fn lock_store(&self) -> MutexGuard<'_, HubStore> {
        self.store.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn lock_rooms(&self) -> MutexGuard<'_, HashMap<String, Room>> {
        self.rooms.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn lock_logs(&self) -> MutexGuard<'_, Vec<LogEnvelope>> {
        self.logs.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn is_production() -> bool {
        matches!(
            std::env::var("APP_ENV")
                .or_else(|_| std::env::var("NODE_ENV"))
                .unwrap_or_default()
                .to_lowercase()
                .as_str(),
            "production" | "prod"
        )
    }

    pub fn log(&self, service: &str, action: &str, metadata: Value) {
        let mut logs = self.lock_logs();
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

    pub fn max_players_for(&self, game_id: &str, enabled_expansions: &[String]) -> usize {
        if let Some(plugin) = self.plugins.get(game_id) {
            return plugin.max_players(enabled_expansions);
        }
        self.games
            .iter()
            .find(|g| g.id == game_id)
            .map(|g| g.max_players)
            .unwrap_or(7)
    }

    pub fn min_players_for_auto_bot(&self, game_id: &str) -> usize {
        self.plugins
            .get(game_id)
            .map(|p| p.min_players_for_auto_bot())
            .unwrap_or(4)
    }
}

pub fn gen_room_code(rooms: &HashMap<String, Room>) -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut seed = chrono::Utc::now().timestamp_nanos_opt().unwrap_or(123456789) as u64 ^ 0xA5A5_5A5A_1234_5678;
    let mut next = || {
        seed ^= seed >> 12;
        seed ^= seed << 25;
        seed ^= seed >> 27;
        seed.wrapping_mul(0x2545_F491_4F6C_DD1D)
    };
    loop {
        let mut code = String::with_capacity(6);
        for _ in 0..6 {
            code.push(CHARS[(next() as usize) % CHARS.len()] as char);
        }
        if !rooms.contains_key(&code) {
            return code;
        }
    }
}

pub fn bearer(headers: &HeaderMap) -> Option<String> {
    let val = headers.get("authorization")?.to_str().ok()?;
    val.strip_prefix("Bearer ").map(|s| s.trim().to_string())
}

pub fn today_key() -> String {
    chrono::Utc::now().format("%Y-%m-%d").to_string()
}
