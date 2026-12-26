/** Theme "Quán Gỗ". Hình nằm ở assets/platform/hub và assets/platform/icons, khai báo trong tokens.css cạnh file này. */
export default {
  id: 'go',
  nameVi: 'Quán Gỗ',
  noteVi: 'Gỗ óc chó, đồng khắc, ánh đèn ấm.',
  preview: '/assets/platform/themes/go/preview.webp', // ảnh nhỏ trong Cài đặt
  themeColor: '#0e1117',
  swatch: ['#2b1a0e', '#8a5a26', '#f3c86b'],
  icons: null, // null: dùng bộ icon gốc ở assets/platform/icons
  marks: {}, // hình chữ hiệu, nút menu… để trống là dùng bản gốc
  brand: { logo: '/assets/platform/themes/go/brand/logo.webp', small: '/assets/platform/themes/go/brand/logo_small.webp' }, // gỗ óc chó viền đồng. Vẽ bằng tools/themes/brand.py
  studioVars: true, // nhận màu và cỡ chữ từ Studio
};
