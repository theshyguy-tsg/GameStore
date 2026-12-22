//! Hook khởi tạo & quy tắc theo từng bản mở rộng (9 bản mở rộng + Promo).
//! Khi triển khai chi tiết từng bản (vd: `dodge_city.rs`, `gold_rush.rs`, `train.rs`, `legends.rs`),
//! chỉ cần thêm submodule trong thư mục `expansions/` mà không phình file lõi.

use crate::catalog::Catalog;
use crate::state::GameEngine;
use std::collections::HashSet;

pub fn max_players_for_expansions(enabled: &[String]) -> usize {
    if enabled.iter().any(|e| e == "dodge_city") {
        8
    } else {
        7
    }
}

pub fn initial_gold(enabled: &HashSet<String>) -> i32 {
    if enabled.contains("gold_rush") { 2 } else { 0 }
}

pub fn initial_fame(enabled: &HashSet<String>) -> i32 {
    if enabled.contains("legends") { 1 } else { 0 }
}

pub fn setup_expansion_decks(engine: &mut GameEngine, catalog: &Catalog) {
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
}
