use crate::catalog::{Catalog, CharacterDef, RANKS, SUITS};
use crate::expansions;
use crate::rng::Rng;
use hub_core::{GameEvent, PlayerInput, PlayerMatchSummary, WinnerInfo};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashSet;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CardInstance {
    pub uid: String,
    pub id: String,
    pub name: String,
    pub name_vi: String,
    pub border: String,
    pub category: String,
    pub range: Option<i32>,
    pub range_mod: i32,
    pub defense_mod: i32,
    pub unlimited_quickdraw: bool,
    pub description_vi: String,
    pub suit: String,
    pub rank: String,
    pub loads: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerState {
    pub id: String,
    pub name: String,
    pub is_bot: bool,
    pub seat: usize,
    pub role: String,
    pub character: CharacterDef,
    pub hp: i32,
    pub max_hp: i32,
    pub alive: bool,
    pub hand: Vec<CardInstance>,
    pub in_play: Vec<CardInstance>,
    pub quickdraw_used: i32,
    pub gold: i32,
    pub fame: i32,
    pub is_legend: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PendingAttack {
    pub kind: String,
    pub attacker_id: String,
    pub target_id: String,
    pub dodges_needed: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogLine {
    pub ts: i64,
    pub text: String,
}

pub struct GameEngine {
    pub rng: Rng,
    pub enabled_expansions: HashSet<String>,
    pub phase: String, // "play" | "awaiting_response" | "finished"
    pub pending: Option<PendingAttack>,
    pub winner: Option<WinnerInfo>,
    pub round_number: i32,
    pub active_event: Option<Value>,
    pub active_station: Option<Value>,
    pub active_railcars: Vec<Value>,
    pub event_deck: Vec<Value>,
    pub deck: Vec<CardInstance>,
    pub discard_pile: Vec<CardInstance>,
    pub players: Vec<PlayerState>,
    pub turn_index: usize,
    pub log: Vec<LogLine>,
    pub(crate) events: Vec<GameEvent>,
    event_seq: u64,
    uid_counter: u64,
}

impl GameEngine {
    pub fn new(
        catalog: &Catalog,
        raw_players: Vec<PlayerInput>,
        expansions_list: Vec<String>,
        mut rng: Rng,
    ) -> Result<Self, String> {
        let mut enabled: HashSet<String> = expansions_list.into_iter().collect();
        enabled.insert("base".to_string());

        let count_key = raw_players.len().to_string();
        let dist = catalog
            .roles
            .distribution_by_player_count
            .get(&count_key)
            .ok_or_else(|| {
                format!(
                    "Số người chơi không hợp lệ: {} (hỗ trợ 3–8).",
                    raw_players.len()
                )
            })?
            .clone();

        let mut engine = Self {
            rng: Rng::from_seed(rng.next_u64()),
            enabled_expansions: enabled,
            phase: "play".into(),
            pending: None,
            winner: None,
            round_number: 1,
            active_event: None,
            active_station: None,
            active_railcars: Vec::new(),
            event_deck: Vec::new(),
            deck: Vec::new(),
            discard_pile: Vec::new(),
            players: Vec::new(),
            turn_index: 0,
            log: Vec::new(),
            events: Vec::new(),
            event_seq: 0,
            uid_counter: 1,
        };

        // Build playing deck
        let mut suit_idx = 0usize;
        for def in &catalog.cards {
            if !engine.enabled_expansions.contains(&def.expansion) {
                continue;
            }
            if def.category == "shop_equipment" || def.category == "load_card" {
                continue;
            }
            for _ in 0..def.count {
                let uid = format!("c_{}", engine.uid_counter);
                engine.uid_counter += 1;
                engine.deck.push(CardInstance {
                    uid,
                    id: def.id.clone(),
                    name: def.name.clone(),
                    name_vi: def.name_vi.clone(),
                    border: def.border.clone(),
                    category: def.category.clone(),
                    range: def.range,
                    range_mod: def.range_mod,
                    defense_mod: def.defense_mod,
                    unlimited_quickdraw: def.unlimited_quickdraw,
                    description_vi: def.description_vi.clone(),
                    suit: SUITS[suit_idx % SUITS.len()].to_string(),
                    rank: RANKS[suit_idx % RANKS.len()].to_string(),
                    loads: 0,
                });
                suit_idx += 1;
            }
        }
        engine.rng.shuffle(&mut engine.deck);

        // Setup players
        let mut roles = dist;
        engine.rng.shuffle(&mut roles);
        let mut chars: Vec<CharacterDef> = catalog
            .characters
            .iter()
            .filter(|c| engine.enabled_expansions.contains(&c.expansion))
            .cloned()
            .collect();
        engine.rng.shuffle(&mut chars);

        let start_gold = expansions::initial_gold(&engine.enabled_expansions);
        let start_fame = expansions::initial_fame(&engine.enabled_expansions);

        for (idx, p) in raw_players.into_iter().enumerate() {
            let role = roles[idx].clone();
            let ch = chars[idx % chars.len()].clone();
            let bonus = catalog
                .roles
                .roles
                .iter()
                .find(|r| r.id == role)
                .map(|r| r.bonus_hp)
                .unwrap_or(0);
            let max_hp = ch.max_hp + bonus;
            let mut hand = Vec::new();
            for _ in 0..max_hp {
                if let Some(c) = engine.draw_one() {
                    hand.push(c);
                }
            }
            engine.players.push(PlayerState {
                id: p.id,
                name: p.name,
                is_bot: p.is_bot,
                seat: idx,
                role,
                character: ch,
                hp: max_hp,
                max_hp,
                alive: true,
                hand,
                in_play: Vec::new(),
                quickdraw_used: 0,
                gold: start_gold,
                fame: start_fame,
                is_legend: false,
            });
        }

        // Expansion decks
        expansions::setup_expansion_decks(&mut engine, catalog);

        engine.turn_index = engine
            .players
            .iter()
            .position(|p| p.role == "marshal")
            .unwrap_or(0);
        engine.push_log(format!(
            "Ván đấu bắt đầu! ({} chiến hạm, {} gói nội dung).",
            engine.players.len(),
            engine.enabled_expansions.len()
        ));
        engine.start_turn();
        Ok(engine)
    }

    pub(crate) fn push_log(&mut self, text: String) {
        self.log.push(LogLine {
            ts: chrono::Utc::now().timestamp_millis(),
            text,
        });
        if self.log.len() > 60 {
            self.log.remove(0);
        }
    }

    pub(crate) fn emit_event(
        &mut self,
        event_type: &str,
        actor_seat: Option<usize>,
        target_seat: Option<usize>,
        payload: Value,
    ) {
        self.event_seq += 1;
        self.events.push(GameEvent {
            seq_no: self.event_seq,
            round_no: self.round_number,
            event_type: event_type.to_string(),
            actor_seat,
            target_seat,
            payload,
            ts: chrono::Utc::now().timestamp_millis(),
        });
        if self.events.len() > 100 {
            self.events.remove(0);
        }
    }

    pub fn drain_events(&mut self) -> Vec<GameEvent> {
        std::mem::take(&mut self.events)
    }

    pub(crate) fn draw_one(&mut self) -> Option<CardInstance> {
        if self.deck.is_empty() {
            if self.discard_pile.is_empty() {
                return None;
            }
            self.deck = std::mem::take(&mut self.discard_pile);
            self.rng.shuffle(&mut self.deck);
            self.push_log("Chồng bài hết — đã xáo lại chồng bài bỏ.".into());
        }
        self.deck.pop()
    }

    pub fn player_summaries(&self) -> Vec<PlayerMatchSummary> {
        let winner_team = self
            .winner
            .as_ref()
            .map(|w| w.team.as_str())
            .unwrap_or("unknown");
        self.players
            .iter()
            .map(|ep| {
                let won = (winner_team == "law" && (ep.role == "marshal" || ep.role == "deputy"))
                    || (winner_team == "bandit" && ep.role == "bandit")
                    || (winner_team == "drifter" && ep.role == "drifter");
                PlayerMatchSummary {
                    player_id: ep.id.clone(),
                    name: ep.name.clone(),
                    is_bot: ep.is_bot,
                    role: ep.role.clone(),
                    character: ep.character.name.clone(),
                    alive: ep.alive,
                    won,
                }
            })
            .collect()
    }

    pub fn public_state(&self, viewer_id: Option<&str>) -> Value {
        let players: Vec<Value> = self
            .players
            .iter()
            .map(|p| {
                let reveal = !p.alive
                    || p.role == "marshal"
                    || viewer_id == Some(p.id.as_str())
                    || self.phase == "finished";
                let hand = if viewer_id == Some(p.id.as_str()) {
                    serde_json::to_value(&p.hand).unwrap_or_default()
                } else {
                    json!([])
                };
                json!({
                    "id": p.id,
                    "name": p.name,
                    "isBot": p.is_bot,
                    "seat": p.seat,
                    "role": if reveal { &p.role } else { "hidden" },
                    "character": p.character,
                    "hp": p.hp,
                    "maxHp": p.max_hp,
                    "alive": p.alive,
                    "handCount": p.hand.len(),
                    "hand": hand,
                    "inPlay": p.in_play,
                    "gold": p.gold,
                    "fame": p.fame,
                    "isLegend": p.is_legend,
                })
            })
            .collect();

        json!({
            "phase": self.phase,
            "roundNumber": self.round_number,
            "turnPlayerId": self.players.get(self.turn_index).map(|p| &p.id),
            "pending": self.pending,
            "winner": self.winner,
            "enabledExpansions": self.enabled_expansions.iter().collect::<Vec<_>>(),
            "activeEvent": self.active_event,
            "activeStation": self.active_station,
            "activeRailcars": self.active_railcars,
            "deckCount": self.deck.len(),
            "discardCount": self.discard_pile.len(),
            "log": self.log.iter().rev().take(15).rev().collect::<Vec<_>>(),
            "players": players,
        })
    }
}
