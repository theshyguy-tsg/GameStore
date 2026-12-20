import 'package:flutter/material.dart';

class WestTheme {
  static const Color saloonDark = Color(0xFF1A120B);
  static const Color leather = Color(0xFF3C2A21);
  static const Color leatherLight = Color(0xFF563B2D);
  static const Color brass = Color(0xFFD4A017);
  static const Color parchment = Color(0xFFF3E5C8);
  static const Color crimson = Color(0xFFB03028);
  static const Color steelBlue = Color(0xFF2E6F9E);
  static const Color sageGreen = Color(0xFF3D7A4F);
  static const Color emberOrange = Color(0xFFC85A17);

  static ThemeData darkTheme() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: saloonDark,
      colorScheme: const ColorScheme.dark(
        primary: brass,
        secondary: emberOrange,
        surface: leather,
        error: crimson,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF241811),
        foregroundColor: brass,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: leather,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: brass.withValues(alpha: 0.35)),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: brass,
          foregroundColor: saloonDark,
          textStyle: const TextStyle(fontWeight: FontWeight.bold),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
    );
  }

  static Color cardBorderColor(String border) {
    switch (border) {
      case 'blue':
        return steelBlue;
      case 'green':
        return sageGreen;
      case 'orange':
        return emberOrange;
      case 'gold':
        return brass;
      default:
        return const Color(0xFF8C5E3C);
    }
  }
}
