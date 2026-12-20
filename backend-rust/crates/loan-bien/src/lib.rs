use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::Path;

const SUITS: [&str; 4] = ["hearts", "diamonds", "clubs", "spades"];
const RANKS: [&str; 13] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/// PRNG nhẹ (xorshift64*) tránh kéo thêm crate ngoài, chạy cực nhanh.
#[derive(Debug, Clone)]
pub struct Rng(u64);

impl Rng {
    pub fn from_seed(seed: u64) -> Self {
        Self(if seed == 0 { 0x9E37_79B9_7F4A_7C15 } else { seed })
    }

    pub fn from_time() -> Self {
        let nanos = chrono::Utc::now().timestamp_nanos_opt().unwrap_or(123456789) as u64;
        Self::from_seed(nanos ^ 0xA5A5_5A5A_1234_5678)
    }

    pub fn next_u64(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(0x2545_F491_4F6C_DD1D)
    }

    pub fn shuffle<T>(&mut self, slice: &mut [T]) {
        for i in (1..slice.len()).rev() {
            let j = (self.next_u64() as usize) % (i + 1);
            slice.swap(i, j);
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Catalog {
    pub expansions: Vec<serde_json::Value>,
    pub roles: RolesFile,
    pub characters: Vec<CharacterDef>,
    pub cards: Vec<CardDef>,
    pub events: EventsFile,
    pub train: TrainFile,
    pub legends: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RolesFile {
    pub roles: Vec<RoleMeta>,
    #[serde(rename = "distributionByPlayerCount")]
    pub distribution_by_player_count: HashMap<String, Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoleMeta {
    pub id: String,
    pub name: String,
    #[serde(rename = "nameVi")]
    pub name_vi: String,
    #[serde(rename = "bonusHp")]
    pub bonus_hp: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CharacterDef {
    pub id: String,
    pub expansion: String,
    pub name: String,
    #[serde(rename = "maxHp")]
    pub max_hp: i32,
    #[serde(rename = "abilityVi")]
    pub ability_vi: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CardDef {
    pub id: String,
    pub expansion: String,
    pub name: String,
    #[serde(rename = "nameVi")]
    pub name_vi: String,
    pub border: String,
    pub category: String,
    #[serde(default = "default_one")]
    pub count: usize,
    pub range: Option<i32>,
    #[serde(rename = "rangeMod", default)]
    pub range_mod: i32,
    #[serde(rename = "defenseMod", default)]
    pub defense_mod: i32,
    #[serde(rename = "unlimitedQuickdraw", default)]
    pub unlimited_quickdraw: bool,
    #[serde(rename = "descriptionVi")]
    pub description_vi: String,
}

fn default_one() -> usize {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EventsFile {
    pub high_noon: Vec<serde_json::Value>,
    pub a_fistful_of_cards: Vec<serde_json::Value>,
    pub wild_west_show: Vec<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrainFile {
    pub railcars: Vec<serde_json::Value>,
    pub stations: Vec<serde_json::Value>,
}

impl Catalog {
    pub fn load_from_dir(data_dir: &Path) -> Result<Self, String> {
        let read = |name: &str| -> Result<serde_json::Value, String> {
            let p = data_dir.join(name);
            let s = fs::read_to_string(&p).map_err(|e| format!("Lỗi đọc {}: {e}", p.display()))?;
            serde_json::from_str(&s).map_err(|e| format!("Lỗi JSON {name}: {e}"))
        };
        Ok(Self {
            expansions: serde_json::from_value(read("expansions.json")?).map_err(|e| e.to_string())?,
            roles: serde_json::from_value(read("roles.json")?).map_err(|e| e.to_string())?,
            characters: serde_json::from_value(read("characters.json")?).map_err(|e| e.to_string())?,
            cards: serde_json::from_value(read("cards.json")?).map_err(|e| e.to_string())?,
            events: serde_json::from_value(read("events.json")?).map_err(|e| e.to_string())?,
            train: serde_json::from_value(read("train.json")?).map_err(|e| e.to_string())?,
            legends: read("legends.json")?,
        })
    }

    pub fn to_json_value(&self) -> serde_json::Value {
        serde_json::to_value(self).unwrap_or(serde_json::Value::Null)
    }
}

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
pub struct PlayerInput {
    pub id: String,
    pub name: String,
    pub is_bot: bool,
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

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WinnerInfo {
    pub team: String,
    pub label_vi: String,
}

pub struct GameEngine {
    pub rng: Rng,
    pub enabled_expansions: HashSet<String>,
    pub phase: String, // "play" | "awaiting_response" | "finished"
    pub pending: Option<PendingAttack>,
    pub winner: Option<WinnerInfo>,
    pub round_number: i32,
    pub active_event: Option<serde_json::Value>,
    pub active_station: Option<serde_json::Value>,
    pub active_railcars: Vec<serde_json::Value>,
    pub event_deck: Vec<serde_json::Value>,
    pub deck: Vec<CardInstance>,
    pub discard_pile: Vec<CardInstance>,
    pub players: Vec<PlayerState>,
    pub turn_index: usize,
    pub log: Vec<LogLine>,
    uid_counter: u64,
}

impl GameEngine {
    pub fn new(catalog: &Catalog, raw_players: Vec<PlayerInput>, expansions: Vec<String>, mut rng: Rng) -> Result<Self, String> {
        let mut enabled: HashSet<String> = expansions.into_iter().collect();
        enabled.insert("base".to_string());

        let count_key = raw_players.len().to_string();
        let dist = catalog
            .roles
            .distribution_by_player_count
            .get(&count_key)
            .ok_or_else(|| format!("Số người chơi không hợp lệ: {} (hỗ trợ 3–8).", raw_players.len()))?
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
            uid_counter: 1,
        };

        // Build deck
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
                gold: if engine.enabled_expansions.contains("gold_rush") { 2 } else { 0 },
                fame: if engine.enabled_expansions.contains("legends") { 1 } else { 0 },
                is_legend: false,
            });
        }

        // Expansion decks
        if engine.enabled_expansions.contains("high_noon") {
            engine.event_deck.extend(catalog.events.high_noon.clone());
        }
        if engine.enabled_expansions.contains("a_fistful_of_cards") {
            engine.event_deck.extend(catalog.events.a_fistful_of_cards.clone());
        }
        if engine.enabled_expansions.contains("wild_west_show") {
            engine.event_deck.extend(catalog.events.wild_west_show.clone());
        }
        engine.rng.shuffle(&mut engine.event_deck);

        if engine.enabled_expansions.contains("great_train_robbery") {
            let mut stations = catalog.train.stations.clone();
            let mut railcars = catalog.train.railcars.clone();
            engine.rng.shuffle(&mut stations);
            engine.rng.shuffle(&mut railcars);
            engine.active_station = stations.into_iter().next();
            engine.active_railcars = railcars.into_iter().take(3).collect();
        }

        engine.turn_index = engine.players.iter().position(|p| p.role == "marshal").unwrap_or(0);
        engine.push_log(format!(
            "Ván đấu bắt đầu! ({} chiến hạm, {} gói nội dung).",
            engine.players.len(),
            engine.enabled_expansions.len()
        ));
        engine.start_turn();
        Ok(engine)
    }

    fn push_log(&mut self, text: String) {
        self.log.push(LogLine {
            ts: chrono::Utc::now().timestamp_millis(),
            text,
        });
        if self.log.len() > 60 {
            self.log.remove(0);
        }
    }

    fn draw_one(&mut self) -> Option<CardInstance> {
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

    pub fn living_count(&self) -> usize {
        self.players.iter().filter(|p| p.alive).count()
    }

    pub fn get_distance(&self, from_id: &str, to_id: &str) -> i32 {
        let alive: Vec<&PlayerState> = self.players.iter().filter(|p| p.alive).collect();
        let Some(a) = alive.iter().position(|p| p.id == from_id) else { return 99; };
        let Some(b) = alive.iter().position(|p| p.id == to_id) else { return 99; };
        let raw = a.abs_diff(b);
        let mut dist = raw.min(alive.len() - raw) as i32;
        for c in &alive[a].in_play {
            dist += c.range_mod;
        }
        for c in &alive[b].in_play {
            dist += c.defense_mod;
        }
        if alive[a].character.id == "base_hawk_rose" {
            dist -= 1;
        }
        if alive[b].character.id == "base_ghost_paul" {
            dist += 1;
        }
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
        p.character.id == "base_wild_willy" || p.in_play.iter().any(|c| c.unlimited_quickdraw)
    }

    pub fn start_turn(&mut self) {
        if self.phase == "finished" {
            return;
        }
        if !self.players[self.turn_index].alive {
            self.advance_turn();
            return self.start_turn();
        }
        let is_marshal = self.players[self.turn_index].role == "marshal";
        if is_marshal && !self.event_deck.is_empty() {
            let ev = self.event_deck.pop().unwrap();
            let title = ev.get("nameVi").and_then(|v| v.as_str()).unwrap_or("Sự kiện");
            self.push_log(format!("Sự kiện vòng {}: {}", self.round_number, title));
            self.active_event = Some(ev);
        }
        self.players[self.turn_index].quickdraw_used = 0;

        let draw_count = if self.players[self.turn_index].character.id == "dc_nimble_pete" { 3 } else { 2 };
        let pname = self.players[self.turn_index].name.clone();
        for _ in 0..draw_count {
            if let Some(c) = self.draw_one() {
                self.players[self.turn_index].hand.push(c);
            }
        }
        self.phase = "play".into();
        self.push_log(format!("Lượt của {} (rút {} lá).", pname, draw_count));
    }

    pub fn play_card(&mut self, player_id: &str, card_uid: &str, target_id: Option<&str>) -> Result<(), String> {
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

        if card.border == "blue" || card.border == "green" {
            if card.id == "stockade" {
                let tid = target_id.ok_or("Cần chọn mục tiêu để giam.")?;
                let ti = self.players.iter().position(|p| p.id == tid && p.alive).ok_or("Mục tiêu không hợp lệ.")?;
                if self.players[ti].role == "marshal" {
                    return Err("Không thể nhốt Đô Đốc vào Hầm Giam.".into());
                }
                let card = self.players[self.turn_index].hand.remove(idx);
                let tname = self.players[ti].name.clone();
                self.players[ti].in_play.push(card);
                self.push_log(format!("{} nhốt {} vào Hầm Giam.", pname, tname));
                return Ok(());
            }
            let card = self.players[self.turn_index].hand.remove(idx);
            if card.category == "weapon" {
                if let Some(old) = self.players[self.turn_index].in_play.iter().position(|c| c.category == "weapon") {
                    let old_c = self.players[self.turn_index].in_play.remove(old);
                    self.discard_pile.push(old_c);
                }
            }
            self.push_log(format!("{} trang bị {}.", pname, card.name_vi));
            self.players[self.turn_index].in_play.push(card);
            return Ok(());
        }

        if card.id == "mail_coach" || card.id == "express_line" {
            let n = if card.id == "express_line" { 3 } else { 2 };
            self.discard_from_hand(self.turn_index, idx);
            for _ in 0..n {
                if let Some(c) = self.draw_one() {
                    self.players[self.turn_index].hand.push(c);
                }
            }
            self.push_log(format!("{} dùng {}, rút {} lá.", pname, card.name_vi, n));
            return Ok(());
        }

        if card.id == "whiskey" {
            if self.living_count() <= 2 {
                return Err("Rượu Rum vô tác dụng khi chỉ còn 2 tàu.".into());
            }
            if self.players[self.turn_index].hp >= self.players[self.turn_index].max_hp {
                return Err("Máu tàu đang đầy.".into());
            }
            self.discard_from_hand(self.turn_index, idx);
            let heal = if self.players[self.turn_index].character.id == "dc_brawler_joe" { 2 } else { 1 };
            let p = &mut self.players[self.turn_index];
            p.hp = (p.hp + heal).min(p.max_hp);
            self.push_log(format!("{} uống Rượu Rum (+{} máu).", pname, heal));
            return Ok(());
        }

        if card.id == "watering_hole" {
            self.discard_from_hand(self.turn_index, idx);
            for p in &mut self.players {
                if p.alive {
                    p.hp = (p.hp + 1).min(p.max_hp);
                }
            }
            self.push_log(format!("{} cập Cảng Nghỉ: tất cả tàu hồi 1 máu.", pname));
            return Ok(());
        }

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
            let dodges = if self.players[self.turn_index].character.id == "base_heavy_slab" { 2 } else { 1 };
            self.discard_from_hand(self.turn_index, idx);
            self.players[self.turn_index].quickdraw_used += 1;
            let tname = self.players[ti].name.clone();
            self.pending = Some(PendingAttack {
                kind: "attack".into(),
                attacker_id: player_id.into(),
                target_id: tid.into(),
                dodges_needed: dodges,
            });
            self.phase = "awaiting_response".into();
            self.push_log(format!("{} Khai Hỏa! vào {}.", pname, tname));
            return Ok(());
        }

        if card.id == "volley_fire" || card.id == "stampede" {
            let need_dodge = card.id == "volley_fire";
            self.discard_from_hand(self.turn_index, idx);
            self.push_log(format!("{} kích hoạt {}!", pname, card.name_vi));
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
                    self.discard_pile.push(c);
                    self.push_log(format!("{} chống đỡ thành công.", tname));
                } else {
                    self.apply_damage(i, 1, Some(self.turn_index));
                }
            }
            self.check_win();
            return Ok(());
        }

        // Default fallback for expansion cards
        self.discard_from_hand(self.turn_index, idx);
        self.push_log(format!("{} đánh {}.", pname, card.name_vi));
        Ok(())
    }

    pub fn respond_attack(&mut self, player_id: &str, dodge_uid: Option<&str>) -> Result<(), String> {
        let Some(mut pend) = self.pending.clone() else {
            return Err("Không có đòn tấn công cần phản hồi.".into());
        };
        if self.phase != "awaiting_response" || pend.target_id != player_id {
            return Err("Bạn không phải mục tiêu hiện tại.".into());
        }
        let ti = self.players.iter().position(|p| p.id == player_id).ok_or("Không tìm thấy mục tiêu.")?;
        let ai = self.players.iter().position(|p| p.id == pend.attacker_id);

        if let Some(duid) = dodge_uid {
            let ci = self.players[ti]
                .hand
                .iter()
                .position(|c| c.uid == duid)
                .ok_or("Không tìm thấy lá né.")?;
            let ch_id = self.players[ti].character.id.clone();
            let card = &self.players[ti].hand[ci];
            let ok = card.category == "defense"
                || (ch_id == "base_twin_janet" && card.category == "attack")
                || ch_id == "dc_mirage_elena";
            if !ok {
                return Err("Lá này không dùng để Bẻ Lái! được.".into());
            }
            self.discard_from_hand(ti, ci);
            pend.dodges_needed -= 1;
            if pend.dodges_needed <= 0 {
                let tname = self.players[ti].name.clone();
                self.push_log(format!("{} đã Bẻ Lái! né thành công.", tname));
                self.pending = None;
                self.phase = "play".into();
            } else {
                self.pending = Some(pend);
            }
            return Ok(());
        }

        // Check Iron Hull barrel
        let has_barrel = self.players[ti].character.id == "base_ironclad_jules"
            || self.players[ti].in_play.iter().any(|c| c.id == "iron_plate");
        if has_barrel {
            if let Some(chk) = self.draw_one() {
                let heart = chk.suit == "hearts";
                self.discard_pile.push(chk);
                if heart {
                    pend.dodges_needed -= 1;
                    let tname = self.players[ti].name.clone();
                    self.push_log(format!("{} kích hoạt Vỏ Tàu Bọc Thép né 1 đòn!", tname));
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
        let limit = if self.players[self.turn_index].character.id == "dc_hoarder_sean" {
            10
        } else {
            self.players[self.turn_index].hp.max(0) as usize
        };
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

    pub fn run_bot_step(&mut self) -> bool {
        if self.phase == "finished" {
            return false;
        }
        if self.phase == "awaiting_response" {
            let Some(pend) = &self.pending else { return false; };
            let Some(ti) = self.players.iter().position(|p| p.id == pend.target_id) else { return false; };
            if !self.players[ti].is_bot {
                return false;
            }
            let tid = self.players[ti].id.clone();
            let ch_id = self.players[ti].character.id.clone();
            let dodge = self.players[ti].hand.iter().find(|c| {
                c.category == "defense"
                    || (ch_id == "base_twin_janet" && c.category == "attack")
                    || ch_id == "dc_mirage_elena"
            }).map(|c| c.uid.clone());
            let _ = self.respond_attack(&tid, dodge.as_deref());
            return true;
        }

        let ti = self.turn_index;
        if !self.players[ti].is_bot || self.phase != "play" {
            return false;
        }
        let pid = self.players[ti].id.clone();

        if let Some(uid) = self.players[ti].hand.iter().find(|c| c.border == "blue" && c.id != "stockade" && c.id != "powder_keg").map(|c| c.uid.clone()) {
            let _ = self.play_card(&pid, &uid, None);
            return true;
        }
        if let Some(uid) = self.players[ti].hand.iter().find(|c| c.id == "mail_coach" || c.id == "express_line").map(|c| c.uid.clone()) {
            let _ = self.play_card(&pid, &uid, None);
            return true;
        }
        if self.players[ti].hp < self.players[ti].max_hp && self.living_count() > 2 {
            if let Some(uid) = self.players[ti].hand.iter().find(|c| c.id == "whiskey").map(|c| c.uid.clone()) {
                let _ = self.play_card(&pid, &uid, None);
                return true;
            }
        }
        if self.can_unlimited_quickdraw(&self.players[ti]) || self.players[ti].quickdraw_used < 1 {
            if let Some(uid) = self.players[ti].hand.iter().find(|c| c.id == "quickdraw" || c.id == "dc_quickdraw").map(|c| c.uid.clone()) {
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

    fn apply_damage(&mut self, ti: usize, amount: i32, attacker: Option<usize>) {
        self.players[ti].hp -= amount;
        let tname = self.players[ti].name.clone();
        let hp_left = self.players[ti].hp.max(0);
        let max_hp = self.players[ti].max_hp;
        self.push_log(format!("{} mất {} máu ({}/{}).", tname, amount, hp_left, max_hp));

        if self.players[ti].hp > 0 && self.players[ti].character.id == "base_iron_bart" {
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
                self.push_log(format!("{} kịp uống Rượu Rum tự cứu!", tname));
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
            self.push_log(format!("Chiến hạm {} đã chìm! (Vai: {})", tname, role));

            if let Some(ai) = attacker {
                if self.players[ai].alive {
                    if role == "bandit" {
                        for _ in 0..3 {
                            if let Some(c) = self.draw_one() {
                                self.players[ai].hand.push(c);
                            }
                        }
                        let aname = self.players[ai].name.clone();
                        self.push_log(format!("{} nhận thưởng 3 lá vì đánh chìm Hải Tặc.", aname));
                    } else if role == "deputy" && self.players[ai].role == "marshal" {
                        let ah = std::mem::take(&mut self.players[ai].hand);
                        let ap = std::mem::take(&mut self.players[ai].in_play);
                        self.discard_pile.extend(ah);
                        self.discard_pile.extend(ap);
                        let aname = self.players[ai].name.clone();
                        self.push_log(format!("Đô Đốc {} bắn nhầm Sĩ Quan — bỏ toàn bộ bài!", aname));
                    }
                }
            }
        }
    }

    fn discard_from_hand(&mut self, pi: usize, idx: usize) {
        let c = self.players[pi].hand.remove(idx);
        self.discard_pile.push(c);
        if self.players[pi].hand.is_empty() && self.players[pi].character.id == "base_empty_suzy" {
            if let Some(d) = self.draw_one() {
                self.players[pi].hand.push(d);
            }
        }
    }

    fn advance_turn(&mut self) {
        for offset in 1..=self.players.len() {
            let idx = (self.turn_index + offset) % self.players.len();
            if self.players[idx].alive {
                self.turn_index = idx;
                return;
            }
        }
    }

    fn check_win(&mut self) {
        let alive: Vec<&PlayerState> = self.players.iter().filter(|p| p.alive).collect();
        let marshal_alive = alive.iter().any(|p| p.role == "marshal");
        let bandits_alive = alive.iter().any(|p| p.role == "bandit");
        let drifters_alive = alive.iter().any(|p| p.role == "drifter");

        if !marshal_alive {
            self.phase = "finished".into();
            if alive.len() == 1 && alive[0].role == "drifter" {
                self.winner = Some(WinnerInfo {
                    team: "drifter".into(),
                    label_vi: "Lính Đánh Thuê chiến thắng!".into(),
                });
            } else {
                self.winner = Some(WinnerInfo {
                    team: "bandit".into(),
                    label_vi: "Hải Tặc chiến thắng!".into(),
                });
            }
            self.push_log(self.winner.as_ref().unwrap().label_vi.clone());
        } else if !bandits_alive && !drifters_alive {
            self.phase = "finished".into();
            self.winner = Some(WinnerInfo {
                team: "law".into(),
                label_vi: "Đô Đốc & Sĩ Quan Hải Quân chiến thắng!".into(),
            });
            self.push_log(self.winner.as_ref().unwrap().label_vi.clone());
        }
    }

    pub fn public_state(&self, viewer_id: Option<&str>) -> serde_json::Value {
        let players: Vec<serde_json::Value> = self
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
                    serde_json::json!([])
                };
                serde_json::json!({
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

        serde_json::json!({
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn simulate_six_bots_all_expansions() {
        let data_dir = Path::new("../../../shared/data");
        let catalog = Catalog::load_from_dir(data_dir).expect("load catalog");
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
        while engine.phase != "finished" && steps < 1000 {
            if !engine.run_bot_step() {
                break;
            }
            steps += 1;
        }
        assert_eq!(engine.phase, "finished", "Game did not finish in {steps} steps");
        assert!(engine.winner.is_some());
    }
}
