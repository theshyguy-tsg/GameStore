import 'package:flutter/material.dart';
import '../../models/game_models.dart';
import 'loan_bien_theme.dart';

/// Lá bài dọc theo đúng bố cục Loạn Triều:
/// Góc trên trái: số + chất · Góc trên phải: ruy-băng phân loại · Giữa: icon · Dưới: tên Việt.
class LbCardWidget extends StatelessWidget {
  final CardModel card;
  final bool selected;
  final VoidCallback? onTap;
  final double width;
  final double height;

  const LbCardWidget({
    super.key,
    required this.card,
    this.selected = false,
    this.onTap,
    this.width = 88,
    this.height = 122,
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
    final ribbonColor = LoanBienTheme.cardRibbonColor(card.category, card.border);
    final isRed = card.suit == 'hearts' || card.suit == 'diamonds';

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 140),
        width: width,
        height: height,
        transform: Matrix4.translationValues(0, selected ? -10 : 0, 0),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: LoanBienTheme.cardSurface,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: selected ? Colors.white : LoanBienTheme.cardBorder,
            width: selected ? 2.5 : 1.8,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: selected ? 0.65 : 0.4),
              blurRadius: selected ? 10 : 5,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Stack(
          children: [
            // Dải ruy-băng tam giác góc trên phải (giống hệt Loạn Triều)
            Positioned(
              top: 0,
              right: 0,
              child: CustomPaint(
                size: const Size(22, 22),
                painter: _CornerRibbonPainter(ribbonColor),
              ),
            ),
            // Số & chất góc trên trái
            Positioned(
              top: 4,
              left: 5,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    card.rank,
                    style: const TextStyle(
                      color: Colors.white70,
                      fontWeight: FontWeight.bold,
                      fontSize: 11,
                      height: 1.0,
                    ),
                  ),
                  Text(
                    _suitSymbol(card.suit),
                    style: TextStyle(
                      color: isRed ? const Color(0xFFFF6B6B) : Colors.white70,
                      fontSize: 11,
                      height: 1.0,
                    ),
                  ),
                ],
              ),
            ),
            // Icon + Tên lá bài ở giữa/dưới
            Padding(
              padding: const EdgeInsets.fromLTRB(5, 18, 5, 6),
              child: Column(
                children: [
                  Expanded(
                    child: Center(
                      child: Icon(
                        LoanBienTheme.cardIcon(card.id, card.category),
                        size: 30,
                        color: ribbonColor.withValues(alpha: 0.95),
                      ),
                    ),
                  ),
                  Text(
                    card.nameVi,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: LoanBienTheme.parchment,
                      fontWeight: FontWeight.w700,
                      fontSize: 10.5,
                      height: 1.15,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CornerRibbonPainter extends CustomPainter {
  final Color color;
  _CornerRibbonPainter(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height)
      ..close();
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _CornerRibbonPainter oldDelegate) =>
      oldDelegate.color != color;
}
