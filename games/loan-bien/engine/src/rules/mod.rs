pub mod abilities;
pub mod actions;

use crate::state::{GameEngine, PlayerState};
use hub_core::WinnerInfo;
use serde_json::json;

impl GameEngine {
    pub fn living_count(&self) -> usize {
        self.players.iter().filter(|p| p.alive).count()
    }

    pub fn get_distance(&self, from_id: &str, to_id: &str) -> i32 {
        let alive: Vec<&PlayerState> = self.players.iter().filter(|p| p.alive).collect();
        let Some(a) = alive.iter().position(|p| p.id == from_id) else {
            return 99;
        };
        let Some(b) = alive.iter().position(|p| p.id == to_id) else {
            return 99;
        };
        let raw = a.abs_diff(b);
        let mut dist = raw.min(alive.len() - raw) as i32;

        for c in &alive[a].in_play {
            dist += c.range_mod;
        }
        for c in &alive[b].in_play {
            dist += c.defense_mod;
        }
        dist += abilities::attack_distance_mod(alive[a]);
        dist += abilities::defense_distance_mod(alive[b]);
        dist.max(1)
    }

    pub fn get_attack_range(&self, p: &PlayerState) -> i32 {
        p.in_play
            .iter()
            .find(|c| c.category == "weapon")
            .and_then(|c| c.range)
            .unwrap_or(1)
    }

    pub fn can_unlimited_quickdraw(&self, p: &PlayerState) -> bool {
        abilities::has_unlimited_quickdraw(p)
            || p.in_play.iter().any(|c| c.unlimited_quickdraw)
    }

    pub(crate) fn apply_damage(&mut self, ti: usize, amount: i32, attacker: Option<usize>) {
        self.players[ti].hp -= amount;
        let tname = self.players[ti].name.clone();
        let hp_left = self.players[ti].hp.max(0);
        let max_hp = self.players[ti].max_hp;
        let target_seat = self.players[ti].seat;
        let actor_seat = attacker.map(|ai| self.players[ai].seat);

        self.push_log(format!("{tname} mất {amount} máu ({hp_left}/{max_hp})."));
        self.emit_event(
            "damage_taken",
            actor_seat,
            Some(target_seat),
            json!({ "amount": amount, "hpLeft": hp_left, "maxHp": max_hp }),
        );

        if self.players[ti].hp > 0 && abilities::draws_on_damage(&self.players[ti]) {
            for _ in 0..amount {
                if let Some(c) = self.draw_one() {
                    self.players[ti].hand.push(c);
                }
            }
        }

        while self.players[ti].hp <= 0 && self.living_count() > 2 {
            if let Some(wi) = self.players[ti].hand.iter().position(|c| c.id == "whiskey") {
                self.discard_from_hand(ti, wi);
                self.players[ti].hp += 1;
                self.push_log(format!("{tname} kịp uống Rượu Rum tự cứu!"));
                self.emit_event("heal_rum", Some(target_seat), Some(target_seat), json!({ "amount": 1, "rescue": true }));
            } else {
                break;
            }
        }

        if self.players[ti].hp <= 0 {
            self.players[ti].hp = 0;
            self.players[ti].alive = false;
            let role = self.players[ti].role.clone();
            let hand = std::mem::take(&mut self.players[ti].hand);
            let in_play = std::mem::take(&mut self.players[ti].in_play);
            self.discard_pile.extend(hand);
            self.discard_pile.extend(in_play);
            self.push_log(format!("Chiến hạm {tname} đã chìm! (Vai: {role})"));
            self.emit_event(
                "player_sunk",
                actor_seat,
                Some(target_seat),
                json!({ "role": &role }),
            );

            if let Some(ai) = attacker {
                if self.players[ai].alive {
                    if role == "bandit" {
                        for _ in 0..3 {
                            if let Some(c) = self.draw_one() {
                                self.players[ai].hand.push(c);
                            }
                        }
                        let aname = self.players[ai].name.clone();
                        self.push_log(format!("{aname} nhận thưởng 3 lá vì đánh chìm Hải Tặc."));
                    } else if role == "deputy" && self.players[ai].role == "marshal" {
                        let ah = std::mem::take(&mut self.players[ai].hand);
                        let ap = std::mem::take(&mut self.players[ai].in_play);
                        self.discard_pile.extend(ah);
                        self.discard_pile.extend(ap);
                        let aname = self.players[ai].name.clone();
                        self.push_log(format!("Đô Đốc {aname} bắn nhầm Sĩ Quan — bỏ toàn bộ bài!"));
                    }
                }
            }
        }
    }

    pub(crate) fn discard_from_hand(&mut self, pi: usize, idx: usize) {
        let c = self.players[pi].hand.remove(idx);
        self.discard_pile.push(c);
        if self.players[pi].hand.is_empty() && abilities::draws_on_empty_hand(&self.players[pi]) {
            if let Some(d) = self.draw_one() {
                self.players[pi].hand.push(d);
            }
        }
    }

    pub(crate) fn advance_turn(&mut self) {
        for offset in 1..=self.players.len() {
            let idx = (self.turn_index + offset) % self.players.len();
            if self.players[idx].alive {
                self.turn_index = idx;
                return;
            }
        }
    }

    pub(crate) fn check_win(&mut self) {
        let alive: Vec<&PlayerState> = self.players.iter().filter(|p| p.alive).collect();
        let marshal_alive = alive.iter().any(|p| p.role == "marshal");
        let bandits_alive = alive.iter().any(|p| p.role == "bandit");
        let drifters_alive = alive.iter().any(|p| p.role == "drifter");

        if !marshal_alive {
            self.phase = "finished".into();
            let winner = if alive.len() == 1 && alive[0].role == "drifter" {
                WinnerInfo {
                    team: "drifter".into(),
                    label_vi: "Lính Đánh Thuê chiến thắng!".into(),
                }
            } else {
                WinnerInfo {
                    team: "bandit".into(),
                    label_vi: "Hải Tặc chiến thắng!".into(),
                }
            };
            self.push_log(winner.label_vi.clone());
            self.emit_event(
                "match_finished",
                None,
                None,
                json!({ "team": &winner.team, "labelVi": &winner.label_vi }),
            );
            self.winner = Some(winner);
        } else if !bandits_alive && !drifters_alive {
            self.phase = "finished".into();
            let winner = WinnerInfo {
                team: "law".into(),
                label_vi: "Đô Đốc & Sĩ Quan Hải Quân chiến thắng!".into(),
            };
            self.push_log(winner.label_vi.clone());
            self.emit_event(
                "match_finished",
                None,
                None,
                json!({ "team": &winner.team, "labelVi": &winner.label_vi }),
            );
            self.winner = Some(winner);
        }
    }
}
