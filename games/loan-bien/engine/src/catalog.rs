use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

pub const SUITS: [&str; 4] = ["hearts", "diamonds", "clubs", "spades"];
pub const RANKS: [&str; 13] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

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
