import 'package:flutter/material.dart';
import '../core/game_module.dart';
import '../core/hub_design_tokens.dart';
import '../games/loan_bien/loan_bien_module.dart';

class _PlaceholderGameModule extends HubGameModule {
  @override
  final String id;
  @override
  final String name;
  @override
  final String tagline;
  @override
  final int minPlayers;
  @override
  final int maxPlayers;
  @override
  final Color accentColor;

  _PlaceholderGameModule({
    required this.id,
    required this.name,
    required this.tagline,
    required this.minPlayers,
    required this.maxPlayers,
    required this.accentColor,
  });

  @override
  bool get isPlayable => false;

  @override
  Widget buildTableScreen({
    required BuildContext context,
    required String roomCode,
    required String currentUserId,
    required Map<String, dynamic> gameState,
    required void Function(String actionType, Map<String, dynamic> payload) onAction,
    required VoidCallback onLeaveRoom,
  }) =>
      const Center(child: Text('Sắp ra mắt'));
}

/// Danh sách đăng ký TẤT CẢ game trong Sảnh.
/// Dev khác chỉ cần thêm 1 dòng vào danh sách này để cắm game mới vào Sảnh!
final List<HubGameModule> hubGameRegistry = [
  LoanBienModule(),
  _PlaceholderGameModule(
    id: 'bai_thu',
    name: 'Bài Thú',
    tagline: 'Chiến thuật • Sắp ra mắt',
    minPlayers: 2,
    maxPlayers: 6,
    accentColor: HubDesignTokens.accentTeal,
  ),
  _PlaceholderGameModule(
    id: 'meo_no',
    name: 'Mèo Nổ',
    tagline: 'Giải trí nhanh • Sắp ra mắt',
    minPlayers: 2,
    maxPlayers: 5,
    accentColor: HubDesignTokens.accentCrimson,
  ),
];
