import 'package:flutter/material.dart';

/// Bảng màu chuẩn **Loạn Biển** theo bố cục màn hình dọc tham khảo từ Loạn Triều:
/// Nền đại dương xanh đêm + khung bài tối viền vàng đồng + dải ruy-băng phân loại góc phải.
class LoanBienTheme {
  static const Color oceanTable = Color(0xFF0E2236);
  static const Color oceanTableDark = Color(0xFF081420);
  static const Color cardSurface = Color(0xFF131922);
  static const Color cardBorder = Color(0xFFD8A948);

  static const Color brass = Color(0xFFE6B84F);
  static const Color parchment = Color(0xFFF5E6C4);
  static const Color parchmentInk = Color(0xFF2B1E12);

  // Dải ruy-băng phân loại lá bài (góc trên phải)
  static const Color tagAction = Color(0xFFD64545);    // LỆNH (đỏ)
  static const Color tagWeapon = Color(0xFF3A82D6);    // PHÁO (xanh dương)
  static const Color tagEquip = Color(0xFFD89E2A);     // VẬT (vàng)
  static const Color tagTrap = Color(0xFF8C52C7);      // BẪY (tím)
  static const Color tagGreen = Color(0xFF3E9C67);     // CẢNG BẠC (xanh lá)
  static const Color tagHazard = Color(0xFFE06D2F);    // NẠP PHÁO (cam)

  // Màu vai trò
  static Color roleColor(String role) {
    switch (role) {
      case 'marshal':
        return const Color(0xFFD9A441); // Đô Đốc - vàng đồng
      case 'deputy':
        return const Color(0xFF1F6E5F); // Sĩ Quan - xanh ngọc đậm
      case 'bandit':
        return const Color(0xFFB33232); // Hải Tặc - đỏ thẫm
      case 'drifter':
        return const Color(0xFF5D3F87); // Lính Đánh Thuê - tím
      default:
        return const Color(0xFF334155);
    }
  }

  static String roleLabel(String role) {
    switch (role) {
      case 'marshal':
        return 'Đô Đốc';
      case 'deputy':
        return 'Sĩ Quan';
      case 'bandit':
        return 'Hải Tặc';
      case 'drifter':
        return 'Đánh Thuê';
      default:
        return 'Ẩn vai';
    }
  }

  static String roleGoal(String role) {
    switch (role) {
      case 'marshal':
        return 'Đánh chìm hết Hải Tặc & Đánh Thuê.';
      case 'deputy':
        return 'Bảo vệ Đô Đốc đến cùng.';
      case 'bandit':
        return 'Đánh chìm chiến hạm của Đô Đốc.';
      case 'drifter':
        return 'Là chiến hạm cuối cùng sống sót.';
      default:
        return 'Quan sát cách đánh để đoán phe.';
    }
  }

  static Color cardRibbonColor(String category, String border) {
    if (border == 'green') return tagGreen;
    if (border == 'orange') return tagHazard;
    if (category == 'weapon') return tagWeapon;
    if (category == 'equipment' || category == 'shop_equipment') return tagEquip;
    if (category == 'delay') return tagTrap;
    return tagAction;
  }

  static IconData cardIcon(String id, String category) {
    if (id.contains('quickdraw')) return Icons.gps_fixed;
    if (id.contains('dodge')) return Icons.shield;
    if (id.contains('whiskey')) return Icons.local_bar;
    if (id.contains('watering_hole')) return Icons.anchor;
    if (id.contains('rustle') || id.contains('snatch')) return Icons.visibility_off;
    if (id.contains('duel')) return Icons.compare_arrows;
    if (id.contains('stockade')) return Icons.lock;
    if (id.contains('powder_keg')) return Icons.warning_amber;
    if (id.contains('spyglass')) return Icons.remove_red_eye;
    if (id.contains('horse')) return Icons.sailing;
    if (category == 'weapon') return Icons.adjust;
    if (category == 'draw') return Icons.layers;
    if (category == 'aoe') return Icons.local_fire_department;
    return Icons.style;
  }
}
