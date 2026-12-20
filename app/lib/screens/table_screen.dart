import 'package:flutter/material.dart';
import '../models/game_models.dart';
import '../services/game_socket_service.dart';
import '../theme/west_theme.dart';
import '../widgets/playing_card_widget.dart';

class TableScreen extends StatefulWidget {
  final GameSocketService socket;

  const TableScreen({super.key, required this.socket});

  @override
  State<TableScreen> createState() => _TableScreenState();
}

class _TableScreenState extends State<TableScreen> {
  String? _selectedCardUid;

  @override
  Widget build(BuildContext context) {
    final s = widget.socket;
    final game = s.gameState!;
    final me = game.players.firstWhere(
      (p) => p.id == s.youId,
      orElse: () => game.players.first,
    );
    final isMyTurn = game.turnPlayerId == s.youId && game.phase == 'play';
    final awaitingMyDefense = game.phase == 'awaiting_response' &&
        game.pending?['targetId'] == s.youId;

    return Scaffold(
      appBar: AppBar(
        title: Text('Vòng ${game.roundNumber} • Phòng ${s.roomCode ?? ""}'),
        actions: [
          if (isMyTurn)
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: ElevatedButton(
                onPressed: s.endTurn,
                child: const Text('Kết Thúc Lượt'),
              ),
            ),
        ],
      ),
      body: Column(
        children: [
          if (game.activeEvent != null)
            Container(
              width: double.infinity,
              color: WestTheme.emberOrange.withValues(alpha: 0.25),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Text(
                'Sự kiện: ${game.activeEvent!['nameVi']} — ${game.activeEvent!['descriptionVi']}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
            ),
          if (game.activeStation != null)
            Container(
              width: double.infinity,
              color: WestTheme.steelBlue.withValues(alpha: 0.2),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              child: Text(
                'Ga tàu: ${game.activeStation!['name']} (${game.activeStation!['costVi']})',
              ),
            ),
          if (game.winner != null)
            Container(
              width: double.infinity,
              color: WestTheme.brass.withValues(alpha: 0.25),
              padding: const EdgeInsets.all(14),
              child: Text(
                '🏆 ${game.winner!['labelVi']}',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: WestTheme.brass),
              ),
            ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: [
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: game.players.map((p) => _playerSeatCard(p, game, me)).toList(),
                ),
                const SizedBox(height: 12),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: game.log.reversed
                          .take(5)
                          .map((line) => Text('• $line', style: const TextStyle(fontSize: 12)))
                          .toList(),
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (awaitingMyDefense)
            Container(
              color: WestTheme.crimson.withValues(alpha: 0.35),
              padding: const EdgeInsets.all(10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text('Bạn đang bị bắn! Chọn lá Né hoặc chịu sát thương.'),
                  const SizedBox(width: 12),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: WestTheme.crimson, foregroundColor: Colors.white),
                    onPressed: () => s.respondAttack(),
                    child: const Text('Nhận 1 Sát Thương'),
                  ),
                ],
              ),
            ),
          Container(
            height: 196,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            color: const Color(0xFF241811),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Tay bài của bạn (${me.characterName} • Vai trò: ${me.role} • Máu: ${me.hp}/${me.maxHp})',
                  style: const TextStyle(color: WestTheme.brass, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: me.hand.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (_, idx) {
                      final card = me.hand[idx];
                      return PlayingCardWidget(
                        card: card,
                        selected: _selectedCardUid == card.uid,
                        onTap: () {
                          if (awaitingMyDefense) {
                            s.respondAttack(dodgeCardUid: card.uid);
                            return;
                          }
                          if (!isMyTurn) return;
                          if (card.id == 'quickdraw' ||
                              card.id == 'dc_quickdraw' ||
                              card.id == 'rustle' ||
                              card.id == 'snatch' ||
                              card.id == 'stockade') {
                            setState(() => _selectedCardUid = card.uid);
                          } else {
                            s.playCard(card.uid);
                            setState(() => _selectedCardUid = null);
                          }
                        },
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _playerSeatCard(PlayerModel p, GameStateModel game, PlayerModel me) {
    final isTurn = game.turnPlayerId == p.id;
    final canTarget = _selectedCardUid != null && p.alive && p.id != me.id;

    return InkWell(
      onTap: canTarget
          ? () {
              widget.socket.playCard(_selectedCardUid!, targetId: p.id);
              setState(() => _selectedCardUid = null);
            }
          : null,
      child: Container(
        width: 220,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: p.alive ? WestTheme.leather : WestTheme.saloonDark,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: canTarget
                ? WestTheme.crimson
                : isTurn
                    ? WestTheme.brass
                    : Colors.white24,
            width: (canTarget || isTurn) ? 2.5 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    '${p.name}${p.id == me.id ? " (Bạn)" : ""}',
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
                Text(
                  p.role.toUpperCase(),
                  style: const TextStyle(fontSize: 10, color: WestTheme.brass),
                ),
              ],
            ),
            Text(p.characterName, style: const TextStyle(fontSize: 12, color: Colors.white70)),
            const SizedBox(height: 6),
            Text(
              p.alive ? '❤️ ${p.hp}/${p.maxHp}  •  🃏 ${p.handCount}' : '☠️ Đã bị loại',
              style: const TextStyle(fontSize: 12),
            ),
            if (p.inPlay.isNotEmpty) ...[
              const SizedBox(height: 6),
              Wrap(
                spacing: 4,
                runSpacing: 4,
                children: p.inPlay
                    .map(
                      (c) => Chip(
                        visualDensity: VisualDensity.compact,
                        label: Text(c.nameVi, style: const TextStyle(fontSize: 10)),
                      ),
                    )
                    .toList(),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
