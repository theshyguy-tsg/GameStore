//! Điểm tập trung toàn bộ kỹ năng thuyền trưởng (Base + 9 mở rộng + Promo).
//! Thay vì rải `if character.id == ...` khắp engine, mọi hook năng lực được quản lý tại đây.

use crate::state::{CardInstance, PlayerState};

/// Điều chỉnh khoảng cách khi thuyền trưởng này tấn công người khác (vd: Rose -1).
pub fn attack_distance_mod(attacker: &PlayerState) -> i32 {
    match attacker.character.id.as_str() {
        "base_hawk_rose" => -1,
        _ => 0,
    }
}

/// Điều chỉnh khoảng cách khi người khác ngắm vào thuyền trưởng này (vd: Paul +1).
pub fn defense_distance_mod(defender: &PlayerState) -> i32 {
    match defender.character.id.as_str() {
        "base_ghost_paul" => 1,
        _ => 0,
    }
}

/// Có được Khai Hỏa! không giới hạn mỗi lượt hay không (vd: Willy).
pub fn has_unlimited_quickdraw(player: &PlayerState) -> bool {
    matches!(player.character.id.as_str(), "base_wild_willy")
}

/// Số lá rút đầu lượt (mặc định 2; Nimble Pete = 3).
pub fn turn_draw_count(player: &PlayerState) -> usize {
    match player.character.id.as_str() {
        "dc_nimble_pete" => 3,
        _ => 2,
    }
}

/// Số máu hồi khi uống Rượu Rum (mặc định 1; Brawler Joe = 2).
pub fn rum_heal_amount(player: &PlayerState) -> i32 {
    match player.character.id.as_str() {
        "dc_brawler_joe" => 2,
        _ => 1,
    }
}

/// Số lá Bẻ Lái! cần để né đòn Khai Hỏa! của thuyền trưởng này (mặc định 1; Heavy Slab = 2).
pub fn dodges_needed_for_attack(attacker: &PlayerState) -> i32 {
    match attacker.character.id.as_str() {
        "base_heavy_slab" => 2,
        _ => 1,
    }
}

/// Kiểm tra lá bài có thể dùng để Bẻ Lái! hay không (Janet dùng bài công làm thủ, Elena dùng mọi lá).
pub fn can_use_card_as_dodge(defender: &PlayerState, card: &CardInstance) -> bool {
    if card.category == "defense" {
        return true;
    }
    match defender.character.id.as_str() {
        "base_twin_janet" => card.category == "attack",
        "dc_mirage_elena" => true,
        _ => false,
    }
}

/// Có sẵn nội tại Vỏ Tàu Bọc Thép (lật kiểm tra Cơ khi bị bắn) hay không.
pub fn has_builtin_barrel(defender: &PlayerState) -> bool {
    matches!(defender.character.id.as_str(), "base_ironclad_jules")
}

/// Giới hạn bài trên tay khi kết thúc lượt (mặc định = HP hiện tại; Hoarder Sean = 10).
pub fn hand_limit(player: &PlayerState) -> usize {
    match player.character.id.as_str() {
        "dc_hoarder_sean" => 10,
        _ => player.hp.max(0) as usize,
    }
}

/// Rút 1 lá cho mỗi điểm sát thương gánh phải (Iron Bart).
pub fn draws_on_damage(player: &PlayerState) -> bool {
    matches!(player.character.id.as_str(), "base_iron_bart")
}

/// Rút ngay 1 lá khi đánh hết bài trên tay (Empty Suzy).
pub fn draws_on_empty_hand(player: &PlayerState) -> bool {
    matches!(player.character.id.as_str(), "base_empty_suzy")
}
