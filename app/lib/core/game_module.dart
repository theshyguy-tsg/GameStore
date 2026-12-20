import 'package:flutter/material.dart';

/// Metadata của một gói mở rộng / chế độ chơi thuộc 1 game.
class HubGameExpansion {
  final String id;
  final String name;
  final String description;
  final bool required;

  const HubGameExpansion({
    required this.id,
    required this.name,
    required this.description,
    this.required = false,
  });
}

/// Abstract class dùng chung cho MỌI game cắm vào Sảnh.
/// Ví dụ:
/// - `class LoanBienModule extends HubGameModule`
/// - `class BaiThuModule extends HubGameModule`
/// - `class MeoNoModule extends HubGameModule`
abstract class HubGameModule {
  /// Định danh duy nhất khớp với bảng `games.id` trong PostgreSQL.
  String get id;

  /// Tên hiển thị trên Sảnh.
  String get name;

  /// Mô tả ngắn (1 dòng) trên thẻ game ở Sảnh.
  String get tagline;

  /// Số người chơi tối thiểu / tối đa.
  int get minPlayers;
  int get maxPlayers;

  /// Màu nhấn riêng của game (vẫn nằm trong hệ Dark Slate của Sảnh).
  Color get accentColor;

  /// Icon/sprite đại diện (Pixel 48x48 hoặc 64x64).
  String? get pixelIconAsset => null;

  /// Danh sách bản mở rộng / chế độ chơi (nếu có).
  List<HubGameExpansion> get expansions => const [];

  /// Game đã sẵn sàng chơi chưa (false = hiện "Sắp ra mắt" trên Sảnh).
  bool get isPlayable => true;

  /// Render màn hình bàn chơi riêng của từng game bên trong khung của Sảnh.
  Widget buildTableScreen({
    required BuildContext context,
    required String roomCode,
    required String currentUserId,
    required Map<String, dynamic> gameState,
    required void Function(String actionType, Map<String, dynamic> payload) onAction,
    required VoidCallback onLeaveRoom,
  });

  /// Tùy chọn: render widget cấu hình riêng trong phòng chờ (vd: chọn mở rộng).
  Widget? buildRoomOptionsWidget({
    required BuildContext context,
    required bool isHost,
    required Set<String> enabledExpansions,
    required void Function(String expansionId) onToggleExpansion,
  }) =>
      null;
}
