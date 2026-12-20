use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

/// Cấu hình độc lập của từng game trong `games/<slug>/game.config.json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameConfig {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub tagline: String,
    pub branch: String,
    pub min_players: usize,
    pub max_players: usize,
    pub accent_color: String,
    pub is_playable: bool,
    pub version: String,
    pub expansions_count: usize,
    #[serde(default)]
    pub features: Vec<String>,
}

/// Envelope log chuẩn hóa dùng chung cho mọi game (replay + animation + audit).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEnvelope {
    pub ts: String,
    pub level: String,
    pub service: String,
    pub action: String,
    pub metadata: serde_json::Value,
}

/// Tự động nạp danh sách tất cả game từ thư mục `games/*/game.config.json`.
pub fn load_game_modules(games_dir: &Path) -> Vec<GameConfig> {
    let mut modules = Vec::new();
    let Ok(entries) = fs::read_dir(games_dir) else {
        return modules;
    };
    for entry in entries.flatten() {
        if !entry.path().is_dir() {
            continue;
        }
        let cfg_path = entry.path().join("game.config.json");
        if let Ok(raw) = fs::read_to_string(cfg_path) {
            if let Ok(cfg) = serde_json::from_str::<GameConfig>(&raw) {
                modules.push(cfg);
            }
        }
    }
    modules.sort_by(|a, b| b.is_playable.cmp(&a.is_playable));
    modules
}
