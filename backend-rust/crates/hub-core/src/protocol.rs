use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Dữ liệu người chơi đầu vào khi Hub khởi tạo một ván game bất kỳ.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerInput {
    pub id: String,
    pub name: String,
    pub is_bot: bool,
}

/// Kết quả đội/người chiến thắng chung cho mọi game trong Hub.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WinnerInfo {
    pub team: String,
    pub label_vi: String,
}

/// Tóm tắt kết quả từng người chơi để Hub lưu lịch sử trận đấu & tính ELO/XP.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerMatchSummary {
    pub player_id: String,
    pub name: String,
    pub is_bot: bool,
    pub role: String,
    pub character: String,
    pub alive: bool,
    pub won: bool,
}

/// Sự kiện chuẩn hóa cho Animation, Replay & Match Logs (theo PROJECT_MASTER_PLAN §5.2).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameEvent {
    pub seq_no: u64,
    pub round_no: i32,
    pub event_type: String,
    pub actor_seat: Option<usize>,
    pub target_seat: Option<usize>,
    pub payload: Value,
    pub ts: i64,
}

/// Envelope log hệ thống dùng chung cho mọi service.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEnvelope {
    pub ts: String,
    pub level: String,
    pub service: String,
    pub action: String,
    pub metadata: Value,
}
