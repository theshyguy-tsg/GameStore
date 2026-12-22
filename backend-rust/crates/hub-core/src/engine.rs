use crate::protocol::{GameEvent, PlayerInput, PlayerMatchSummary, WinnerInfo};
use serde_json::Value;

/// Giao diện chuẩn cho 1 ván đấu đang chạy (mỗi game trong `games/<slug>/engine` cài đặt trait này).
/// Nhờ trait này, `hub-server` có thể quản lý phòng/WS/bot/replay cho mọi game mà không cần hard-code.
pub trait GameInstance: Send {
    fn game_id(&self) -> &'static str;

    /// Xử lý hành động của người chơi (vd: `play_card`, `respond_attack`, `end_turn`, hoặc action riêng của từng game).
    fn handle_action(
        &mut self,
        player_id: &str,
        action: &str,
        payload: &Value,
    ) -> Result<(), String>;

    /// Cho Bot thực hiện 1 bước nếu đang đến lượt Bot; trả về `false` nếu không có hành động Bot nào.
    fn run_bot_step(&mut self) -> bool;

    /// Đồng bộ trạng thái Bot khi người chơi rớt mạng (true) hoặc reconnect (false).
    fn set_player_bot(&mut self, _player_id: &str, _is_bot: bool) {}

    fn is_finished(&self) -> bool;

    fn winner(&self) -> Option<WinnerInfo>;

    fn round_number(&self) -> i32;

    fn player_summaries(&self) -> Vec<PlayerMatchSummary>;

    /// State công khai gửi tới từng client (ẩn thông tin bí mật dựa theo `viewer_id`; `None` = spectator).
    fn public_state(&self, viewer_id: Option<&str>) -> Value;

    /// Lấy và xả hàng đợi sự kiện animation/replay mới phát sinh sau lần broadcast trước.
    fn drain_events(&mut self) -> Vec<GameEvent>;
}

/// Plugin đăng ký 1 trò chơi vào Sảnh Hub.
pub trait GamePlugin: Send + Sync {
    fn game_id(&self) -> &'static str;

    fn max_players(&self, enabled_expansions: &[String]) -> usize;

    fn min_players_for_auto_bot(&self) -> usize {
        4
    }

    fn catalog_json(&self) -> Value;

    fn create_match(
        &self,
        players: Vec<PlayerInput>,
        enabled_expansions: Vec<String>,
    ) -> Result<Box<dyn GameInstance>, String>;
}
