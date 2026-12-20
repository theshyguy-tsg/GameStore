import 'package:flutter/material.dart';
import '../../models/game_models.dart';
import '../loan_bien_theme.dart';

/// Popup mở màn 2 thẻ song song (giống Loạn Triều):
/// Trái: Vai bí mật + mục tiêu · Phải: Thuyền trưởng + máu + kỹ năng.
class LbRoleRevealDialog extends StatelessWidget {
  final PlayerModel me;

  const LbRoleRevealDialog({super.key, required this.me});

  static Future<void> show(BuildContext context, PlayerModel me) {
    return showDialog(
      context: context,
      barrierColor: Colors.black.withValues(alpha: 0.72),
      builder: (_) => LbRoleRevealDialog(me: me),
    );
  }

  @override
  Widget build(BuildContext context) {
    final roleColor = LoanBienTheme.roleColor(me.role);
    final roleLabel = LoanBienTheme.roleLabel(me.role);
    final roleGoal = LoanBienTheme.roleGoal(me.role);

    return GestureDetector(
      onTap: () => Navigator.of(context).pop(),
      child: Material(
        color: Colors.transparent,
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    // Thẻ vai trò
                    Expanded(
                      child: Container(
                        height: 300,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: roleColor,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: LoanBienTheme.brass, width: 2.5),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 84,
                              height: 84,
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.25),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: Colors.white24),
                              ),
                              child: const Icon(Icons.sailing, size: 48, color: LoanBienTheme.parchment),
                            ),
                            const SizedBox(height: 18),
                            Text(
                              roleLabel,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 22,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              roleGoal,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                height: 1.35,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    // Thẻ thuyền trưởng
                    Expanded(
                      child: Container(
                        height: 300,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFF1F2B3D),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: LoanBienTheme.brass, width: 2.5),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 84,
                              height: 84,
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.25),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: LoanBienTheme.brass.withValues(alpha: 0.5)),
                              ),
                              child: const Icon(Icons.person, size: 48, color: LoanBienTheme.brass),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              me.characterName,
                              textAlign: TextAlign.center,
                              maxLines: 2,
                              style: const TextStyle(
                                color: LoanBienTheme.parchment,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: List.generate(
                                me.maxHp,
                                (_) => const Padding(
                                  padding: EdgeInsets.symmetric(horizontal: 2),
                                  child: Icon(Icons.shield, size: 15, color: LoanBienTheme.brass),
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                              decoration: BoxDecoration(
                                color: LoanBienTheme.tagAction.withValues(alpha: 0.85),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Text(
                                'Kỹ năng',
                                style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              me.characterAbility,
                              textAlign: TextAlign.center,
                              maxLines: 4,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: LoanBienTheme.parchment,
                                fontSize: 11.5,
                                height: 1.3,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                const Text(
                  'Chạm bất kỳ đâu để đóng',
                  style: TextStyle(color: Colors.white70, fontSize: 12),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
