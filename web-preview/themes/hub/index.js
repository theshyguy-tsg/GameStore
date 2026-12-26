/** Danh sách theme của sảnh. Thêm theme: tạo thư mục cạnh đây theo README.md, rồi thêm một dòng import và một mục vào LOOKS. */
import sao from './sao/theme.js?v=20270131w';
import go from './go/theme.js?v=20270131w';

export const LOOKS = [sao, go];
/** Theme cho người chưa chọn gì và chủ game cũng chưa đặt. Đổi ở đây thì đổi luôn chữ 'sao' trong đoạn script đầu index.html. */
export const DEFAULT = 'sao';
export const BASE = 'go'; // dùng trong phòng chờ và bàn chơi, và là chỗ lấy bù khi theme thiếu biến
