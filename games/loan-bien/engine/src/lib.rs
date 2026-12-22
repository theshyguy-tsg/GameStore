pub mod bot;
pub mod catalog;
pub mod expansions;
pub mod rng;
pub mod rules;
pub mod state;

pub use catalog::{CardDef, Catalog, CharacterDef, EventsFile, RoleMeta, RolesFile, TrainFile};
pub use hub_core::{GameEvent, GameInstance, GamePlugin, PlayerInput, PlayerMatchSummary, WinnerInfo};
pub use rng::Rng;
pub use state::{CardInstance, GameEngine, LogLine, PendingAttack, PlayerState};

use serde_json::Value;
use std::path::Path;

/// Cài đặt chuẩn `hub_core::GameInstance` để `hub-server` vận hành Loạn Biển qua trait chung.
impl GameInstance for GameEngine {
    fn game_id(&self) -> &'static str {
        "loan_bien"
    }

    fn handle_action(
        &mut self,
        player_id: &str,
        action: &str,
        payload: &Value,
    ) -> Result<(), String> {
        match action {
            "play_card" => self.play_card(
                player_id,
                payload.get("cardUid").and_then(|v| v.as_str()).unwrap_or(""),
                payload.get("targetId").and_then(|v| v.as_str()),
            ),
            "respond_attack" => self.respond_attack(
                player_id,
                payload.get("dodgeCardUid").and_then(|v| v.as_str()),
            ),
            "end_turn" => self.end_turn(player_id),
            other => Err(format!("Hành động không hỗ trợ trong Loạn Biển: {other}")),
        }
    }

    fn run_bot_step(&mut self) -> bool {
        GameEngine::run_bot_step(self)
    }

    fn set_player_bot(&mut self, player_id: &str, is_bot: bool) {
        if let Some(p) = self.players.iter_mut().find(|p| p.id == player_id) {
            p.is_bot = is_bot;
        }
    }

    fn is_finished(&self) -> bool {
        self.phase == "finished"
    }

    fn winner(&self) -> Option<WinnerInfo> {
        self.winner.clone()
    }

    fn round_number(&self) -> i32 {
        self.round_number
    }

    fn player_summaries(&self) -> Vec<PlayerMatchSummary> {
        GameEngine::player_summaries(self)
    }

    fn public_state(&self, viewer_id: Option<&str>) -> Value {
        GameEngine::public_state(self, viewer_id)
    }

    fn drain_events(&mut self) -> Vec<GameEvent> {
        GameEngine::drain_events(self)
    }
}

/// Plugin đăng ký Loạn Biển vào Sảnh Hub.
pub struct LoanBienPlugin {
    pub catalog: Catalog,
}

impl LoanBienPlugin {
    pub fn load_from_dir(data_dir: &Path) -> Result<Self, String> {
        Ok(Self {
            catalog: Catalog::load_from_dir(data_dir)?,
        })
    }
}

impl GamePlugin for LoanBienPlugin {
    fn game_id(&self) -> &'static str {
        "loan_bien"
    }

    fn max_players(&self, enabled_expansions: &[String]) -> usize {
        expansions::max_players_for_expansions(enabled_expansions)
    }

    fn catalog_json(&self) -> Value {
        self.catalog.to_json_value()
    }

    fn create_match(
        &self,
        players: Vec<PlayerInput>,
        enabled_expansions: Vec<String>,
    ) -> Result<Box<dyn GameInstance>, String> {
        let engine = GameEngine::new(&self.catalog, players, enabled_expansions, Rng::from_time())?;
        Ok(Box::new(engine))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn simulate_six_bots_all_expansions() {
        let data_dir = Path::new("../data");
        let catalog = Catalog::load_from_dir(data_dir).expect("load catalog from games/loan-bien/data");
        let players: Vec<PlayerInput> = (1..=6)
            .map(|i| PlayerInput {
                id: format!("bot_{i}"),
                name: format!("Máy {i}"),
                is_bot: true,
            })
            .collect();
        let exps: Vec<String> = catalog
            .expansions
            .iter()
            .filter_map(|e| e.get("id").and_then(|v| v.as_str()).map(String::from))
            .collect();
        let mut engine = GameEngine::new(&catalog, players, exps, Rng::from_seed(42)).expect("new engine");
        let mut steps = 0;
        while !engine.is_finished() && steps < 1000 {
            if !engine.run_bot_step() {
                break;
            }
            steps += 1;
        }
        assert!(engine.is_finished(), "Game did not finish in {steps} steps");
        assert!(engine.winner().is_some());
        assert!(!engine.drain_events().is_empty(), "Expected structured GameEvents");
    }
}
