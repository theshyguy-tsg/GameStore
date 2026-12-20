import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../models/game_models.dart';
import '../../services/game_socket_service.dart';
import 'loan_bien_theme.dart';
import 'widgets/lb_card_widget.dart';
import 'widgets/lb_guide_sheet.dart';
import 'widgets/lb_role_reveal_dialog.dart';

/// Bàn chơi màn hình dọc **Loạn Biển** bố cục theo tham khảo *Loạn Triều*:
/// - Thanh trên gọn (< Loạn Biển | Hướng dẫn ? | Thêm)
/// - Banner trạng thái hành động trên cùng
/// - Vòng ghế oval quanh chồng bài giữa bàn (số bài, tầm pháo, vai trò, máu)
/// - Góc dưới trái: thẻ vai trò bí mật (chạm để mở xem)
/// - Hàng bài dọc đáy màn hình + nút Kết thúc lượt / Bẻ Lái! + Voice/Chat
class LoanBienTableScreen extends StatefulWidget {
  final GameSocketService socket;

  const LoanBienTableScreen({super.key, required this.socket});

  @override
  State<LoanBienTableScreen> createState() => _LoanBienTableScreenState();
}

class _LoanBienTableScreenState extends State<LoanBienTableScreen> {
  String? _selectedCardUid;
  bool _shownIntro = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_shownIntro && widget.socket.gameState != null) {
      _shownIntro = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final game = widget.socket.gameState;
        if (game == null || !mounted) return;
        final me = _findMe(game);
        LbRoleRevealDialog.show(context, me);
      });
    }
  }

  PlayerModel _findMe(GameStateModel game) => game.players.firstWhere(
        (p) => p.id == widget.socket.youId,
        orElse: () => game.players.first,
      );

  @override
  Widget build(BuildContext context) {
    final s = widget.socket;
    final game = s.gameState!;
    final me = _findMe(game);
    final isMyTurn = game.turnPlayerId == s.youId && game.phase == 'play';
    final awaitingMyDefense =
        game.phase == 'awaiting_response' && game.pending?['targetId'] == s.youId;
    final lastLog = game.log.isNotEmpty ? game.log.last : 'Mọi người đang xem vai';

    return Scaffold(
      backgroundColor: LoanBienTheme.oceanTableDark,
      appBar: AppBar(
        backgroundColor: const Color(0xFF0A1624),
        foregroundColor: LoanBienTheme.parchment,
        title: Text(
          'Loạn Biển • V${game.roundNumber}',
          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
        ),
        actions: [
          IconButton(
            tooltip: 'Hướng dẫn',
            icon: const Icon(Icons.menu_book_outlined, color: LoanBienTheme.brass),
            onPressed: () => LbGuideSheet.show(context),
          ),
          IconButton(
            tooltip: 'Xem vai & kỹ năng',
            icon: const Icon(Icons.badge_outlined, color: LoanBienTheme.brass),
            onPressed: () => LbRoleRevealDialog.show(context, me),
          ),
        ],
      ),
      body: Column(
        children: [
          // Vùng bàn chơi oval đại dương
          Expanded(
            child: Container(
              width: double.infinity,
              decoration: const BoxDecoration(
                gradient: RadialGradient(
                  center: Alignment(0, -0.08),
                  radius: 0.95,
                  colors: [
                    Color(0xFF153252),
                    LoanBienTheme.oceanTable,
                    LoanBienTheme.oceanTableDark,
                  ],
                ),
              ),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  return Stack(
                    children: [
                      // Banner hành động trên đỉnh bàn
                      Positioned(
                        top: 10,
                        left: 16,
                        right: 16,
                        child: Center(
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.5),
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(color: LoanBienTheme.brass.withValues(alpha: 0.35)),
                            ),
                            child: Text(
                              game.winner != null
                                  ? '🏆 ${game.winner!['labelVi']}'
                                  : lastLog,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: LoanBienTheme.parchment,
                                fontSize: 12.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ),
                      // Chồng bài rút + ô bỏ bài ở giữa bàn
                      Center(
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _drawPileWidget(game),
                            const SizedBox(width: 12),
                            _discardSlotWidget(),
                          ],
                        ),
                      ),
                      // Ghế người chơi xếp vòng oval
                      ..._buildOvalSeats(constraints, game, me),
                    ],
                  );
                },
              ),
            ),
          ),

          // Dải cảnh báo khi bị Khai Hỏa!
          if (awaitingMyDefense)
            Container(
              width: double.infinity,
              color: LoanBienTheme.tagAction.withValues(alpha: 0.28),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                children: [
                  const Expanded(
                    child: Text(
                      '💥 Bạn đang bị Khai Hỏa! Chọn Bẻ Lái! hoặc nhận sát thương.',
                      style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: LoanBienTheme.tagAction,
                      foregroundColor: Colors.white,
                      visualDensity: VisualDensity.compact,
                    ),
                    onPressed: () => s.respondAttack(),
                    child: const Text('Nhận 1 máu'),
                  ),
                ],
              ),
            ),

          // Khu tay bài phía dưới (giống màn hình Loạn Triều)
          Container(
            color: const Color(0xFF0A141F),
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Hàng trên tay bài: chip vai trò bí mật + nút Hết lượt
                Row(
                  children: [
                    InkWell(
                      onTap: () => LbRoleRevealDialog.show(context, me),
                      borderRadius: BorderRadius.circular(6),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: LoanBienTheme.roleColor(me.role),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: LoanBienTheme.brass),
                        ),
                        child: Text(
                          '${LoanBienTheme.roleLabel(me.role)} • ${me.hp}/${me.maxHp}🛡',
                          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                    const Spacer(),
                    if (isMyTurn)
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: LoanBienTheme.brass,
                          foregroundColor: LoanBienTheme.oceanTableDark,
                          visualDensity: VisualDensity.compact,
                        ),
                        onPressed: () {
                          s.endTurn();
                          setState(() => _selectedCardUid = null);
                        },
                        child: const Text('Hết lượt', style: TextStyle(fontWeight: FontWeight.w800)),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                // Hàng lá bài dọc trên tay
                SizedBox(
                  height: 126,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: me.hand.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, idx) {
                      final card = me.hand[idx];
                      return LbCardWidget(
                        card: card,
                        selected: _selectedCardUid == card.uid,
                        onTap: () {
                          if (awaitingMyDefense) {
                            s.respondAttack(dodgeCardUid: card.uid);
                            return;
                          }
                          if (!isMyTurn) return;
                          final needsTarget = card.id == 'quickdraw' ||
                              card.id == 'dc_quickdraw' ||
                              card.id == 'rustle' ||
                              card.id == 'snatch' ||
                              card.id == 'stockade';
                          if (needsTarget) {
                            setState(() => _selectedCardUid =
                                _selectedCardUid == card.uid ? null : card.uid);
                          } else {
                            s.playCard(card.uid);
                            setState(() => _selectedCardUid = null);
                          }
                        },
                      );
                    },
                  ),
                ),
                // Thanh nhỏ voice & chat góc dưới phải
                const SizedBox(height: 6),
                Row(
                  children: [
                    if (game.activeEvent != null)
                      Expanded(
                        child: Text(
                          '🌊 ${game.activeEvent!['nameVi']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white60, fontSize: 11),
                        ),
                      )
                    else
                      const Spacer(),
                    const Icon(Icons.mic_off_outlined, size: 19, color: Colors.white54),
                    const SizedBox(width: 14),
                    const Icon(Icons.chat_bubble_outline, size: 19, color: Colors.white54),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _drawPileWidget(GameStateModel game) {
    return Container(
      width: 64,
      height: 92,
      decoration: BoxDecoration(
        color: const Color(0xFF1E3A5F),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: LoanBienTheme.brass, width: 2),
        boxShadow: const [BoxShadow(color: Colors.black45, blurRadius: 8, offset: Offset(0, 4))],
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.explore, color: LoanBienTheme.brass, size: 28),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(
              color: Colors.black87,
              borderRadius: BorderRadius.circular(4),
            ),
            child: Text(
              '${game.roundNumber}',
              style: const TextStyle(color: LoanBienTheme.brass, fontSize: 11, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  Widget _discardSlotWidget() {
    return Container(
      width: 64,
      height: 92,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.white24, width: 1.5),
      ),
      alignment: Alignment.center,
      child: const Text('BỎ', style: TextStyle(color: Colors.white24, fontSize: 11, fontWeight: FontWeight.bold)),
    );
  }

  List<Widget> _buildOvalSeats(BoxConstraints c, GameStateModel game, PlayerModel me) {
    final w = c.maxWidth;
    final h = c.maxHeight;
    final cx = w / 2;
    final cy = h / 2 + 12;
    final rx = math.max(96.0, w * 0.36);
    final ry = math.max(108.0, h * 0.36);

    final ordered = <PlayerModel>[];
    final myIdx = game.players.indexWhere((p) => p.id == me.id);
    final start = myIdx >= 0 ? myIdx : 0;
    for (int i = 0; i < game.players.length; i++) {
      ordered.add(game.players[(start + i) % game.players.length]);
    }

    return List.generate(ordered.length, (i) {
      final p = ordered[i];
      // Người chơi hiện tại (i == 0) ở đáy (pi/2)
      final angle = math.pi / 2 + (2 * math.pi * i / ordered.length);
      final x = cx + rx * math.cos(angle) - 48;
      final y = cy + ry * math.sin(angle) - 48;
      return Positioned(
        left: x.clamp(4.0, math.max(4.0, w - 100.0)),
        top: y.clamp(44.0, math.max(44.0, h - 102.0)),
        child: _seatNode(p, game, me),
      );
    });
  }

  Widget _seatNode(PlayerModel p, GameStateModel game, PlayerModel me) {
    final isTurn = game.turnPlayerId == p.id;
    final canTarget = _selectedCardUid != null && p.alive && p.id != me.id;
    final weapon = p.inPlay.where((c) => c.category == 'weapon').toList();
    final range = weapon.isNotEmpty ? 2 : 1;

    return InkWell(
      onTap: canTarget
          ? () {
              widget.socket.playCard(_selectedCardUid!, targetId: p.id);
              setState(() => _selectedCardUid = null);
            }
          : null,
      borderRadius: BorderRadius.circular(10),
      child: SizedBox(
        width: 96,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Hàng chỉ số nhỏ trên avatar (số lá + tầm pháo)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  '▯${p.handCount}',
                  style: const TextStyle(color: Colors.white70, fontSize: 10, fontWeight: FontWeight.bold),
                ),
                const SizedBox(width: 6),
                Text(
                  '⌖$range',
                  style: const TextStyle(color: LoanBienTheme.brass, fontSize: 10, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 2),
            // Ô avatar vuông viền theo trạng thái
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: p.alive ? const Color(0xFF1F3047) : Colors.black45,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: canTarget
                      ? LoanBienTheme.tagAction
                      : isTurn
                          ? LoanBienTheme.brass
                          : Colors.white30,
                  width: (canTarget || isTurn) ? 2.5 : 1.2,
                ),
              ),
              child: Icon(
                p.alive
                    ? (p.role == 'marshal' ? Icons.anchor : Icons.person)
                    : Icons.close,
                color: p.alive ? LoanBienTheme.parchment : Colors.white38,
                size: 28,
              ),
            ),
            // Nhãn vai trò / nhân vật
            Container(
              margin: const EdgeInsets.only(top: 2),
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: BoxDecoration(
                color: p.role == 'marshal'
                    ? LoanBienTheme.brass
                    : Colors.black.withValues(alpha: 0.72),
                borderRadius: BorderRadius.circular(4),
              ),
              child: Text(
                p.role == 'marshal' ? 'Đô Đốc' : p.characterName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: p.role == 'marshal' ? LoanBienTheme.oceanTableDark : LoanBienTheme.parchment,
                  fontSize: 9.5,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            Text(
              p.id == me.id ? 'Bạn' : p.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w600),
            ),
            // Thanh máu hình khiên vàng giống Loạn Triều
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                math.min(p.maxHp, 6),
                (idx) => Icon(
                  Icons.shield,
                  size: 10,
                  color: idx < p.hp ? LoanBienTheme.brass : Colors.white24,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
