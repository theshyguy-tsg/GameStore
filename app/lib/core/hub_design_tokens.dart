import 'package:flutter/material.dart';

/// Token thiết kế dùng chung cho TOÀN BỘ Sảnh Game & mọi game con
/// (Loạn Biển, Bài Thú, Mèo Nổ, ...).
/// Định hướng: Modern Retro-Clean (bố cục thoáng v2 + sprite/avatar Pixel 48/64px).
class HubDesignTokens {
  // Bảng màu gốc (Dark Slate Navy)
  static const Color bgDeep = Color(0xFF0E1726);
  static const Color surfaceCard = Color(0xFF182438);
  static const Color surfaceElevated = Color(0xFF21314A);
  static const Color borderSubtle = Color(0xFF2C3E58);

  static const Color textPrimary = Color(0xFFF1E7D0);
  static const Color textMuted = Color(0xFF9FB0C7);

  static const Color accentGold = Color(0xFFD9A441);
  static const Color accentTeal = Color(0xFF2A9D8F);
  static const Color accentCrimson = Color(0xFFD14949);

  // Quy chuẩn lưới Pixel Art cho Avatar & Sprite
  static const double avatarGridSize = 64.0;
  static const double iconGridSize = 24.0;
  static const FilterQuality pixelFilter = FilterQuality.none;

  // Bo góc & khoảng cách tối giản chuẩn v2
  static const double radiusSm = 8.0;
  static const double radiusMd = 12.0;
  static const double radiusLg = 16.0;
  static const double spaceSm = 8.0;
  static const double spaceMd = 16.0;
  static const double spaceLg = 24.0;

  static BoxDecoration panelDecoration({
    Color? accentBorder,
    bool elevated = false,
  }) {
    return BoxDecoration(
      color: elevated ? surfaceElevated : surfaceCard,
      borderRadius: BorderRadius.circular(radiusMd),
      border: Border.all(
        color: accentBorder ?? borderSubtle,
        width: accentBorder != null ? 2.0 : 1.0,
      ),
    );
  }
}
