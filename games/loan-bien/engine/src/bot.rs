use crate::rules::abilities;
use crate::state::GameEngine;

impl GameEngine {
    pub fn run_bot_step(&mut self) -> bool {
        if self.phase == "finished" {
            return false;
        }
        if self.phase == "awaiting_response" {
            let Some(pend) = &self.pending else {
                return false;
            };
            let Some(ti) = self.players.iter().position(|p| p.id == pend.target_id) else {
                return false;
            };
            if !self.players[ti].is_bot {
                return false;
            }
            let tid = self.players[ti].id.clone();
            let dodge = self.players[ti]
                .hand
                .iter()
                .find(|c| abilities::can_use_card_as_dodge(&self.players[ti], c))
                .map(|c| c.uid.clone());
            let _ = self.respond_attack(&tid, dodge.as_deref());
            return true;
        }

        let ti = self.turn_index;
        if !self.players[ti].is_bot || self.phase != "play" {
            return false;
        }
        let pid = self.players[ti].id.clone();

        if let Some(uid) = self.players[ti]
            .hand
            .iter()
            .find(|c| c.border == "blue" && c.id != "stockade" && c.id != "powder_keg")
            .map(|c| c.uid.clone())
        {
            let _ = self.play_card(&pid, &uid, None);
            return true;
        }
        if let Some(uid) = self.players[ti]
            .hand
            .iter()
            .find(|c| c.id == "mail_coach" || c.id == "express_line")
            .map(|c| c.uid.clone())
        {
            let _ = self.play_card(&pid, &uid, None);
            return true;
        }
        if self.players[ti].hp < self.players[ti].max_hp && self.living_count() > 2 {
            if let Some(uid) = self.players[ti]
                .hand
                .iter()
                .find(|c| c.id == "whiskey")
                .map(|c| c.uid.clone())
            {
                let _ = self.play_card(&pid, &uid, None);
                return true;
            }
        }
        if self.can_unlimited_quickdraw(&self.players[ti]) || self.players[ti].quickdraw_used < 1 {
            if let Some(uid) = self.players[ti]
                .hand
                .iter()
                .find(|c| c.id == "quickdraw" || c.id == "dc_quickdraw")
                .map(|c| c.uid.clone())
            {
                let range = self.get_attack_range(&self.players[ti]);
                let target = self
                    .players
                    .iter()
                    .find(|t| t.alive && t.id != pid && self.get_distance(&pid, &t.id) <= range)
                    .map(|t| t.id.clone());
                if let Some(tid) = target {
                    let _ = self.play_card(&pid, &uid, Some(&tid));
                    return true;
                }
            }
        }
        let _ = self.end_turn(&pid);
        true
    }
}
