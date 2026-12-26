/** Theme "Đêm Sao": bầu trời đêm nhiều sao, khung bo mềm, icon vẽ mới. Màu và khung ở tokens.css, kiểu từng mảng ở style.css. */
const DIR = '/assets/platform/themes/sao';
export default {
  id: 'sao',
  nameVi: 'Đêm Sao',
  noteVi: 'Bầu trời đêm nhiều sao, nhẹ nhàng và tươi hơn.',
  preview: `${DIR}/preview.webp`, // ảnh nhỏ trong Cài đặt
  themeColor: '#0d1030',
  swatch: ['#141842', '#8fa2ff', '#ffd36e'],
  icons: `${DIR}/icons`, // tên file trùng với assets/platform/icons. Thiếu file nào thì ghi vào `iconsKeep` để lấy bản gốc
  iconsKeep: ['android', 'apple'],
  marks: { wordmark: `${DIR}/word/tu_ban.webp`, menu: `${DIR}/ui/menu.webp`, quick: `${DIR}/ui/quick.webp`, gold: `${DIR}/icons/coin.png`, gem: `${DIR}/icons/gem.png`, headings: false }, // headings: false là tên khu viết bằng chữ, không dùng hình chữ
  brand: { logo: `${DIR}/brand/logo.webp`, small: `${DIR}/brand/logo_small.webp` }, // logo sao khế bản vàng, vẽ bằng tools/themes/brand.py
  studioVars: false,
  sky: true, // sao băng (themes/hub/look.js)
};
