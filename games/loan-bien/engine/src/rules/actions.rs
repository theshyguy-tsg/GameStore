use crate::rules::abilities;
use crate::state::{GameEngine, PendingAttack};
use serde_json::json;

impl GameEngine {
    pub fn start_turn(&mut self) {
        if self.phase == "finished" {
            return;
        }
        if !self.players[self.turn_index].alive {
            self.advance_turn();
            return self.start_turn();
        }
        let seat = self.players[self.turn_index].seat;
        let is_marshal = self.players[self.turn_index].role == "marshal";
        if is_marshal && !self.event_deck.is_empty() {
            let ev = self.event_deck.pop().unwrap();
            let title = ev.get("nameVi").and_then(|v| v.as_str()).unwrap_or("Sự kiện");
            self.push_log(format!("Sự kiện vòng {}: {title}", self.round_number));
            self.emit_event("event_flipped", Some(seat), None, json!({ "event": &ev }));
            self.active_event = Some(ev);
        }

        self.players[self.turn_index].quickdraw_used = 0;
        let draw_count = abilities::turn_draw_count(&self.players[self.turn_index]);
        let pname = self.players[self.turn_index].name.clone();
        for _ in 0..draw_count {
            if let Some(c) = self.draw_one() {
                self.players[self.turn_index].hand.push(c);
            }
        }
        self.phase = "play".into();
        self.push_log(format!("Lượt của {pname} (rút {draw_count} lá)."));
        self.emit_event("turn_start", Some(seat), None, json!({ "drawCount": draw_count }));
    }

    pub fn play_card(
        &mut self,
        player_id: &str,
        card_uid: &str,
        target_id: Option<&str>,
    ) -> Result<(), String> {
        if self.phase != "play" {
            return Err("Không phải pha đánh bài.".into());
        }
        if self.players[self.turn_index].id != player_id {
            return Err("Chưa tới lượt của bạn.".into());
        }
        let idx = self.players[self.turn_index]
            .hand
            .iter()
            .position(|c| c.uid == card_uid)
            .ok_or("Không tìm thấy lá bài trên tay.")?;
        let card = self.players[self.turn_index].hand[idx].clone();
        let pname = self.players[self.turn_index].name.clone();
        let actor_seat = self.players[self.turn_index].seat;

        // Blue / Green cards (equipment, weapons, traps)
        if card.border == "blue" || card.border == "green" {
            if card.id == "stockade" {
                let tid = target_id.ok_or("Cần chọn mục tiêu để giam.")?;
                let ti = self
                    .players
                    .iter()
                    .position(|p| p.id == tid && p.alive)
                    .ok_or("Mục tiêu không hợp lệ.")?;
                if self.players[ti].role == "marshal" {
                    return Err("Không thể nhốt Đô Đốc vào Hầm Giam.".into());
                }
                let card = self.players[self.turn_index].hand.remove(idx);
                let tname = self.players[ti].name.clone();
                let target_seat = self.players[ti].seat;
                self.players[ti].in_play.push(card);
                self.push_log(format!("{pname} nhốt {tname} vào Hầm Giam."));
                self.emit_event("play_card", Some(actor_seat), Some(target_seat), json!({ "cardId": "stockade" }));
                return Ok(());
            }
            let card = self.players[self.turn_index].hand.remove(idx);
            if card.category == "weapon" {
                if let Some(old) = self.players[self.turn_index]
                    .in_play
                    .iter()
                    .position(|c| c.category == "weapon")
                {
                    let old_c = self.players[self.turn_index].in_play.remove(old);
                    self.discard_pile.push(old_c);
                }
            }
            self.push_log(format!("{pname} trang bị {}.", card.name_vi));
            self.emit_event("play_card", Some(actor_seat), Some(actor_seat), json!({ "cardId": card.id }));
            self.players[self.turn_index].in_play.push(card);
            return Ok(());
        }

        // Draw cards
        if card.id == "mail_coach" || card.id == "express_line" {
            let n = if card.id == "express_line" { 3 } else { 2 };
            self.discard_from_hand(self.turn_index, idx);
            for _ in 0..n {
                if let Some(c) = self.draw_one() {
                    self.players[self.turn_index].hand.push(c);
                }
            }
            self.push_log(format!("{pname} dùng {}, rút {n} lá.", card.name_vi));
            self.emit_event("draw_cards", Some(actor_seat), Some(actor_seat), json!({ "count": n, "cardId": card.id }));
            return Ok(());
        }

        // Heal (Rum)
        if card.id == "whiskey" {
            if self.living_count() <= 2 {
                return Err("Rượu Rum vô tác dụng khi chỉ còn 2 tàu.".into());
            }
            if self.players[self.turn_index].hp >= self.players[self.turn_index].max_hp {
                return Err("Máu tàu đang đầy.".into());
            }
            self.discard_from_hand(self.turn_index, idx);
            let heal = abilities::rum_heal_amount(&self.players[self.turn_index]);
            let p = &mut self.players[self.turn_index];
            p.hp = (p.hp + heal).min(p.max_hp);
            self.push_log(format!("{pname} uống Rượu Rum (+{heal} máu)."));
            self.emit_event("heal_rum", Some(actor_seat), Some(actor_seat), json!({ "amount": heal }));
            return Ok(());
        }

        // Global heal (Saloon / Cảng Nghỉ)
        if card.id == "watering_hole" {
            self.discard_from_hand(self.turn_index, idx);
            for p in &mut self.players {
                if p.alive {
                    p.hp = (p.hp + 1).min(p.max_hp);
                }
            }
            self.push_log(format!("{pname} cập Cảng Nghỉ: tất cả tàu hồi 1 máu."));
            self.emit_event("heal_rum", Some(actor_seat), None, json!({ "amount": 1, "global": true }));
            return Ok(());
        }

        // Attack (Khai Hỏa!)
        if card.id == "quickdraw" || card.id == "dc_quickdraw" {
            let p = &self.players[self.turn_index];
            if !self.can_unlimited_quickdraw(p) && p.quickdraw_used >= 1 {
                return Err("Mỗi lượt chỉ được Khai Hỏa! 1 lần.".into());
            }
            let tid = target_id.ok_or("Cần chọn mục tiêu.")?;
            let ti = self
                .players
                .iter()
                .position(|t| t.id == tid && t.alive && t.id != player_id)
                .ok_or("Mục tiêu không hợp lệ.")?;
            let dist = self.get_distance(player_id, tid);
            let range = self.get_attack_range(&self.players[self.turn_index]);
            if dist > range {
                return Err(format!("Ngoài tầm pháo (khoảng cách {dist} hải lý, tầm {range})."));
            }
            let dodges = abilities::dodges_needed_for_attack(&self.players[self.turn_index]);
            let target_seat = self.players[ti].seat;
            let tname = self.players[ti].name.clone();
            self.discard_from_hand(self.turn_index, idx);
            self.players[self.turn_index].quickdraw_used += 1;
            self.pending = Some(PendingAttack {
                kind: "attack".into(),
                attacker_id: player_id.into(),
                target_id: tid.into(),
                dodges_needed: dodges,
            });
            self.phase = "awaiting_response".into();
            self.push_log(format!("{pname} Khai Hỏa! vào {tname}."));
            self.emit_event(
                "attack_fired",
                Some(actor_seat),
                Some(target_seat),
                json!({ "cardId": card.id, "dodgesNeeded": dodges, "timeoutMs": 12000 }),
            );
            return Ok(());
        }

        // AoE attacks (Gatling / Indians!)
        if card.id == "volley_fire" || card.id == "stampede" {
            let need_dodge = card.id == "volley_fire";
            self.discard_from_hand(self.turn_index, idx);
            self.push_log(format!("{pname} kích hoạt {}!", card.name_vi));
            for i in 0..self.players.len() {
                if i == self.turn_index || !self.players[i].alive {
                    continue;
                }
                let def_idx = self.players[i].hand.iter().position(|c| {
                    if need_dodge {
                        c.category == "defense"
                    } else {
                        c.id == "quickdraw" || c.id == "dc_quickdraw"
                    }
                });
                if let Some(di) = def_idx {
                    let c = self.players[i].hand.remove(di);
                    let tname = self.players[i].name.clone();
                    let tseat = self.players[i].seat;
                    self.discard_pile.push(c);
                    self.push_log(format!("{tname} chống đỡ thành công."));
                    self.emit_event("attack_evaded", Some(tseat), Some(actor_seat), json!({ "source": &card.id }));
                } else {
                    self.apply_damage(i, 1, Some(self.turn_index));
                }
            }
            self.check_win();
            return Ok(());
        }

        // Fallback for remaining expansion cards
        self.discard_from_hand(self.turn_index, idx);
        self.push_log(format!("{pname} đánh {}.", card.name_vi));
        self.emit_event("play_card", Some(actor_seat), None, json!({ "cardId": card.id }));
        Ok(())
    }

    pub fn respond_attack(
        &mut self,
        player_id: &str,
        dodge_uid: Option<&str>,
    ) -> Result<(), String> {
        let Some(mut pend) = self.pending.clone() else {
            return Err("Không có đòn tấn công cần phản hồi.".into());
        };
        if self.phase != "awaiting_response" || pend.target_id != player_id {
            return Err("Bạn không phải mục tiêu hiện tại.".into());
        }
        let ti = self
            .players
            .iter()
            .position(|p| p.id == player_id)
            .ok_or("Không tìm thấy mục tiêu.")?;
        let ai = self.players.iter().position(|p| p.id == pend.attacker_id);
        let target_seat = self.players[ti].seat;
        let attacker_seat = ai.map(|idx| self.players[idx].seat);

        if let Some(duid) = dodge_uid {
            let ci = self.players[ti]
                .hand
                .iter()
                .position(|c| c.uid == duid)
                .ok_or("Không tìm thấy lá né.")?;
            let ok = abilities::can_use_card_as_dodge(&self.players[ti], &self.players[ti].hand[ci]);
            if !ok {
                return Err("Lá này không dùng để Bẻ Lái! được.".into());
            }
            self.discard_from_hand(ti, ci);
            pend.dodges_needed -= 1;
            if pend.dodges_needed <= 0 {
                let tname = self.players[ti].name.clone();
                self.push_log(format!("{tname} đã Bẻ Lái! né thành công."));
                self.emit_event("attack_evaded", Some(target_seat), attacker_seat, json!({ "method": "dodge_card" }));
                self.pending = None;
                self.phase = "play".into();
            } else {
                self.pending = Some(pend);
            }
            return Ok(());
        }

        // Check Iron Hull barrel
        let has_barrel = abilities::has_builtin_barrel(&self.players[ti])
            || self.players[ti].in_play.iter().any(|c| c.id == "iron_plate");
        if has_barrel {
            if let Some(chk) = self.draw_one() {
                let heart = chk.suit == "hearts";
                self.discard_pile.push(chk);
                if heart {
                    pend.dodges_needed -= 1;
                    let tname = self.players[ti].name.clone();
                    self.push_log(format!("{tname} kích hoạt Vỏ Tàu Bọc Thép né 1 đòn!"));
                    self.emit_event("attack_evaded", Some(target_seat), attacker_seat, json!({ "method": "barrel" }));
                    if pend.dodges_needed <= 0 {
                        self.pending = None;
                        self.phase = "play".into();
                        return Ok(());
                    }
                }
            }
        }

        self.apply_damage(ti, 1, ai);
        self.pending = None;
        self.phase = "play".into();
        self.check_win();
        Ok(())
    }

    pub fn end_turn(&mut self, player_id: &str) -> Result<(), String> {
        if self.phase != "play" || self.players[self.turn_index].id != player_id {
            return Err("Không thể kết thúc lượt lúc này.".into());
        }
        let limit = abilities::hand_limit(&self.players[self.turn_index]);
        while self.players[self.turn_index].hand.len() > limit {
            if let Some(c) = self.players[self.turn_index].hand.pop() {
                self.discard_pile.push(c);
            }
        }
        self.advance_turn();
        if self.players[self.turn_index].role == "marshal" {
            self.round_number += 1;
        }
        self.start_turn();
        Ok(())
    }
}
