import 'package:flutter/material.dart';
import '../../core/game_module.dart';
import '../../core/hub_design_tokens.dart';

/// Module **Loạn Biển** cắm vào Sảnh chung theo chuẩn `HubGameModule`.
/// Các dev khác có thể làm tương tự cho `BaiThuModule`, `MeoNoModule`, ...
class LoanBienModule extends HubGameModule {
  @override
  String get id => 'loan_bien';

  @override
  String get name => 'Loạn Biển';

  @override
  String get tagline => 'Hải quân vs Hải tặc • Ẩn vai • Thẻ bài';

  @override
  int get minPlayers => 3;

  @override
  int get maxPlayers => 8;

  @override
  Color get accentColor => HubDesignTokens.accentGold;

  @override
  bool get isPlayable => true;

  @override
  Widget buildTableScreen({
    required BuildContext context,
    required String roomCode,
    required String currentUserId,
    required Map<String, dynamic> gameState,
    required void Function(String actionType, Map<String, dynamic> payload) onAction,
    required VoidCallback onLeaveRoom,
  }) {
    return Scaffold(
      backgroundColor: HubDesignTokens.bgDeep,
      appBar: AppBar(
        title: Text('$name • $roomCode'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: onLeaveRoom),
      ),
      body: const Center(
        child: Text(
          'Màn hình bàn chơi Loạn Biển đang chạy qua GameSocketService.',
          style: TextStyle(color: HubDesignTokens.textPrimary),
        ),
      ),
    );
  }
}
