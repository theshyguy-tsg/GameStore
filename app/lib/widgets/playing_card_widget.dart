import 'package:flutter/material.dart';
import '../models/game_models.dart';
import '../theme/west_theme.dart';

class PlayingCardWidget extends StatelessWidget {
  final CardModel card;
  final bool selected;
  final VoidCallback? onTap;

  const PlayingCardWidget({
    super.key,
    required this.card,
    this.selected = false,
    this.onTap,
  });

  String _suitSymbol(String suit) {
    switch (suit) {
      case 'hearts':
        return '♥';
      case 'diamonds':
        return '♦';
      case 'clubs':
        return '♣';
      case 'spades':
        return '♠';
      default:
        return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final borderColor = WestTheme.cardBorderColor(card.border);
    final isRed = card.suit == 'hearts' || card.suit == 'diamonds';

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        width: 128,
        padding: const EdgeInsets.all(8),
        transform: Matrix4.translationValues(0, selected ? -10 : 0, 0),
        decoration: BoxDecoration(
          color: WestTheme.parchment,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected ? WestTheme.brass : borderColor,
            width: selected ? 4 : 3,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: selected ? 0.55 : 0.35),
              blurRadius: selected ? 12 : 6,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  card.rank,
                  style: TextStyle(
                    color: isRed ? WestTheme.crimson : Colors.black87,
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                  ),
                ),
                Text(
                  _suitSymbol(card.suit),
                  style: TextStyle(
                    color: isRed ? WestTheme.crimson : Colors.black87,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              card.nameVi,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Color(0xFF23180F),
                fontWeight: FontWeight.w800,
                fontSize: 13,
              ),
            ),
            const Spacer(),
            Text(
              card.descriptionVi,
              maxLines: 4,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Color(0xFF4A3728),
                fontSize: 10.5,
                height: 1.2,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
