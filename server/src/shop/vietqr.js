/** Nội dung mã VietQR (chuẩn EMVCo, dịch vụ chuyển nhanh tới số tài khoản). Dựng ngay trên máy chủ, không gọi dịch vụ ngoài. */
const tlv = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`;
/** CRC-16/CCITT-FALSE, tính trên cả chuỗi kèm đầu "6304". */
export function crc16(text) { let c = 0xffff; for (const b of Buffer.from(text, 'utf8')) { c ^= b << 8; for (let i = 0; i < 8; i += 1) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); }
export function payText({ bin, account, amount, memo }) {
  const to = tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA'));
  const body = `${tlv('00', '01')}${tlv('01', '12')}${to}${tlv('53', '704')}${tlv('54', String(amount))}${tlv('58', 'VN')}${tlv('62', tlv('08', memo))}6304`;
  return body + crc16(body);
}
