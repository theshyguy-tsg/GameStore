import 'package:flutter/material.dart';
import '../loan_bien_theme.dart';

/// Bottom sheet **HƯỚNG DẪN LOẠN BIỂN** thiết kế thẻ giấy kem + số thứ tự đỏ (giống Loạn Triều).
class LbGuideSheet extends StatelessWidget {
  const LbGuideSheet({super.key});

  static Future<void> show(BuildContext context) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF141B26),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (_) => const FractionallySizedBox(
        heightFactor: 0.88,
        child: LbGuideSheet(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        const SizedBox(height: 10),
        Container(
          width: 44,
          height: 4,
          decoration: BoxDecoration(
            color: Colors.white24,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const Padding(
          padding: EdgeInsets.all(14),
          child: Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'HƯỚNG DẪN LOẠN BIỂN',
              style: TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.0,
              ),
            ),
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 24),
            children: [
              _headerBanner(),
              const SizedBox(height: 12),
              _stepCard(
                1,
                'Ba phe, vai giấu kín',
                'Đô Đốc (lộ mặt) & Sĩ Quan Hải Quân: đánh chìm hết Hải Tặc và Lính Đánh Thuê.\n'
                    'Hải Tặc: đánh chìm chiến hạm Đô Đốc.\n'
                    'Lính Đánh Thuê: là tàu sống sót cuối cùng trên biển.',
              ),
              _stepCard(
                2,
                'Máu tàu là sinh mạng',
                'Mỗi thuyền trưởng có 3–4 máu (Đô Đốc +1 máu). Hết máu là chìm tàu & lộ vai. Cuối lượt giữ tối đa số lá bằng máu còn lại.',
              ),
              _stepCard(
                3,
                'Lượt của bạn',
                'Rút 2 lá → Đánh bài (tối đa 1 phát Khai Hỏa! mỗi lượt) → Bỏ lá thừa → Hết lượt.',
              ),
              _stepCard(
                4,
                'Khai Hỏa! và Bẻ Lái!',
                'Chỉ bắn được tàu trong tầm pháo. Tàu bị nhắm có 12 giây để đánh Bẻ Lái!, nếu không mất 1 máu.',
              ),
              _stepCard(
                5,
                'Tầm pháo (hải lý)',
                'Tính bằng số ghế gần nhất giữa 2 tàu (tàu đã chìm không tính). Không có pháo thì tầm mặc định là 1.',
              ),
              _stepCard(
                6,
                'Lật kiểm tra (Xin quẻ biển)',
                'Vỏ Tàu Bọc Thép (Cơ = né) · Hầm Giam (Cơ = thoát) · Mìn Biển (Bích 2–9 = nổ 3 máu).',
              ),
              _stepCard(
                7,
                'Chìm tàu & Đơn đấu',
                'Hạ được Hải Tặc: thưởng +3 lá. Đô Đốc bắn nhầm Sĩ Quan: bỏ hết bài. Chỉ còn Đô Đốc & Lính Đánh Thuê: bước vào Đơn Đấu.',
              ),
              const SizedBox(height: 8),
              _categoryBox('LỆNH', LoanBienTheme.tagAction, 'Đánh ra có tác dụng ngay: Khai Hỏa!, Bẻ Lái!, Rượu Rum, Cảng Nghỉ, Loạt Pháo Mạn, Quái Vật Biển!, Đơn Đấu, Phá Hoại, Móc Câu Cướp, Chợ Nổi.'),
              _categoryBox('PHÁO', LoanBienTheme.tagWeapon, 'Lắp trước mặt tăng tầm pháo (chỉ giữ 1): Pháo Đôi (2), Đại Bác 12-Pounder (3), Pháo Mũi Tàu (4), Cối Đại Dương (5), Pháo Xoay Liên Thanh (1, bắn vô hạn).'),
              _categoryBox('VẬT', LoanBienTheme.tagEquip, 'Trang bị giữ trước mặt: Vỏ Tàu Bọc Thép, Buồm Xuôi Gió (+1 thủ), Kính Viễn Vọng (-1 công).'),
              _categoryBox('BẪY', LoanBienTheme.tagTrap, 'Gài trước mặt tàu khác/mình: Hầm Giam, Mìn Biển.'),
            ],
          ),
        ),
      ],
    );
  }

  Widget _headerBanner() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: LoanBienTheme.oceanTable,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: LoanBienTheme.brass, width: 1.5),
      ),
      child: const Column(
        children: [
          Text(
            'Loạn Biển',
            style: TextStyle(color: LoanBienTheme.brass, fontSize: 26, fontWeight: FontWeight.w900),
          ),
          SizedBox(height: 6),
          Text(
            'Mỗi thuyền trưởng giữ 1 vai bí mật giữa đại dương. Phối hợp hoặc phản bội để phe mình trụ lại cuối cùng.',
            textAlign: TextAlign.center,
            style: TextStyle(color: LoanBienTheme.parchment, fontSize: 13, height: 1.35),
          ),
          SizedBox(height: 8),
          Chip(
            backgroundColor: LoanBienTheme.brass,
            label: Text(
              '3–8 người chơi • Bộ gốc + 9 mở rộng',
              style: TextStyle(color: LoanBienTheme.oceanTableDark, fontWeight: FontWeight.bold, fontSize: 11.5),
            ),
          ),
        ],
      ),
    );
  }

  Widget _stepCard(int number, String title, String body) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: LoanBienTheme.parchment,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: LoanBienTheme.brass.withValues(alpha: 0.7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 24,
                height: 24,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: LoanBienTheme.tagAction,
                  borderRadius: BorderRadius.circular(5),
                ),
                child: Text(
                  '$number',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    color: LoanBienTheme.parchmentInk,
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            body,
            style: const TextStyle(color: LoanBienTheme.parchmentInk, fontSize: 12.5, height: 1.35),
          ),
        ],
      ),
    );
  }

  Widget _categoryBox(String tag, Color color, String desc) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: LoanBienTheme.oceanTableDark,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withValues(alpha: 0.6)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(4)),
            child: Text(tag, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 11)),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(desc, style: const TextStyle(color: LoanBienTheme.parchment, fontSize: 12, height: 1.3)),
          ),
        ],
      ),
    );
  }
}
