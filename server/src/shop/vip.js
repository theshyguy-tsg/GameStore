/**
 * VIP và đơn nạp Kim Cương Sapphire, dùng chung cho mọi trò.
 *
 *  - Nạp 1.000đ được 1 điểm VIP. Đủ điểm thì lên bậc, không bao giờ tụt. Bậc và gói sửa ở Studio (shared/data/hub/vip.json).
 *  - Quyền lợi chỉ là diện mạo và xu. Không có gì làm đổi cơ hội thắng trong trận.
 *  - Kim cương nạp được chỉ mua thẳng món trong cửa hàng. Không đổi ra xu và không quay thưởng được: quay thưởng bằng tiền thật là việc phải xin phép riêng.
 *  - Tiền về tài khoản ngân hàng của chủ game (shared/data/hub/payment.json, chỉ nằm trên máy chủ này). Người chơi chuyển khoản kèm mã đơn, chủ game đối chiếu
 *    rồi bấm Duyệt ở Studio, hoặc nối SePay để tiền về là tự duyệt (sepay.js). Duyệt chạy qua moderation.js nên mỗi đơn chỉ được cộng đúng một lần, kể cả khi bấm hai lần hay máy chủ bật lại giữa chừng.
 */
import crypto from 'node:crypto';
import { getContent } from '../content/hubContent.js';
import { HALL_SHOP } from './shopService.js';
import { vnToday } from './gacha.js';
import { payText } from './vietqr.js';

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const POINT_VND = 1000;
const HOLD_MS = 24 * 3600_000; // đơn chưa báo chuyển khoản thì tự hết hạn sau một ngày
const MAX_OPEN = 3;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ I, O, 0, 1 cho khỏi gõ nhầm

export function createVip({ hub, shop, content = getContent, now = () => Date.now(), onPaid = () => {} }) {
  const db = hub.db; const conf = () => content('vip');
  const userOf = (id) => db.users.find((u) => u.id === id);
  const bank = () => { const p = content('payment'); return p.open === 'on' && p.bin && p.account && p.holder ? p : null; };
  /** Có nối SePay thì tiền về là tự cộng, không phải chờ duyệt tay. */
  const autoOn = () => { const p = bank(); return Boolean(p && (p.sepayKey || p.sepayToken)); };
  const levelByPoints = (n) => conf().levels.filter((l) => n >= l.need).length;
  /** Bậc VIP của một người: theo điểm nạp, hoặc bậc chủ game tặng nếu cao hơn. */
  function levelOf(userId) { const u = userOf(userId); return u ? Math.min(conf().levels.length, Math.max(levelByPoints(u.vipPoints || 0), u.vipGift || 0)) : 0; }
  const perkOf = (userId) => conf().levels[levelOf(userId) - 1] || null;
  /** Mọi người đang có VIP: { mã người: bậc }. Máy người chơi dùng bảng này để gắn huy hiệu ở mọi chỗ hiện tên. */
  const roster = () => Object.fromEntries(db.users.filter((u) => u.vipPoints || u.vipGift).map((u) => [u.id, levelOf(u.id)]).filter(([, n]) => n));

  function sweep() { for (const o of db.payOrders) if (o.status === 'wait' && now() - Date.parse(o.createdAt) > HOLD_MS) o.status = 'expired'; }
  const view = (o) => ({ id: o.id, code: o.code, vnd: o.vnd, gem: o.gem, points: o.points, status: o.status, createdAt: o.createdAt, note: o.note || '' });
  function status(userId) {
    const { levels, packs } = conf(); const u = userId ? userOf(userId) : null; const points = u?.vipPoints || 0; const level = u ? levelOf(userId) : 0;
    sweep();
    return { levels, packs, open: Boolean(bank()), auto: autoOn(), level, points, daily: { coins: levels[level - 1]?.daily || 0, ready: Boolean(level) && u?.vipDay !== vnToday(now()) }, orders: u ? db.payOrders.filter((o) => o.userId === userId).slice(-8).reverse().map(view) : [] };
  }

  /** Thông tin chuyển khoản của một đơn, kèm nội dung mã VietQR để máy người chơi tự vẽ, không gửi số tài khoản qua trang nào khác. */
  function payInfo(o) { const b = bank(); return b && { bankName: b.bankName, account: b.account, holder: b.holder, amount: o.vnd, memo: o.code, qr: payText({ bin: b.bin, account: b.account, amount: o.vnd, memo: o.code }) }; }

  function order(userId, packId) {
    if (!bank()) fail('Cổng nạp chưa mở, bạn quay lại sau nhé.', 503);
    const u = userOf(userId); if (!u) fail('Không tìm thấy tài khoản.', 404);
    if (!u.email) fail('Đăng nhập Google trước khi nạp, để không mất đồ khi đổi máy.', 403);
    const pack = conf().packs.find((p) => p.id === packId); if (!pack) fail('Không tìm thấy gói này.', 404);
    sweep();
    const open = db.payOrders.filter((o) => o.userId === userId && (o.status === 'wait' || o.status === 'sent'));
    let mine = open.find((o) => o.packId === packId && o.status === 'wait' && o.vnd === pack.vnd);
    if (!mine) {
      if (open.length >= MAX_OPEN) fail('Bạn đang có ba đơn chưa xong. Chờ duyệt hoặc hủy bớt nhé.', 429);
      let code; do { code = `TB${Array.from({ length: 6 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')}`; } while (db.payOrders.some((o) => o.code === code));
      mine = { id: crypto.randomUUID(), code, userId, packId, vnd: pack.vnd, gem: pack.gem + pack.extra, points: Math.floor(pack.vnd / POINT_VND), status: 'wait', createdAt: new Date(now()).toISOString() };
      db.payOrders.push(mine); hub._save();
    }
    return { ok: true, order: view(mine), pay: payInfo(mine) };
  }
  const mineOf = (userId, id) => db.payOrders.find((o) => o.id === id && o.userId === userId) || fail('Không tìm thấy đơn này.', 404);
  function show(userId, id) { const o = mineOf(userId, id); return { ok: true, order: view(o), pay: o.status === 'wait' || o.status === 'sent' ? payInfo(o) : null }; }
  /** Người chơi báo đã chuyển hoặc hủy. Báo đã chuyển chỉ đổi trạng thái, không cộng gì. */
  function mark(userId, id, act) {
    const o = mineOf(userId, id);
    if (act === 'sent' && o.status === 'wait') { o.status = 'sent'; o.sentAt = new Date(now()).toISOString(); } else if (act === 'cancel' && o.status === 'wait') o.status = 'cancelled'; else fail('Đơn này không đổi được nữa.', 409);
    hub._save();
    return { ok: true, order: view(o) };
  }

  /** Chủ game đã thấy tiền về. Đơn đã cộng rồi thì báo lỗi chứ không cộng thêm. */
  function approve(id, by = 'owner') {
    const o = db.payOrders.find((x) => x.id === id); if (!o) fail('Không tìm thấy đơn này.', 404);
    if (o.status === 'paid') fail('Đơn này đã cộng rồi.', 409);
    const u = userOf(o.userId); if (!u) fail('Tài khoản của đơn này không còn.', 404);
    const before = levelOf(o.userId);
    shop.adjustGem(o.userId, o.gem, `Nạp gói ${o.vnd.toLocaleString('vi-VN')}đ, đơn ${o.code}`, `nap:${o.id}`);
    u.vipPoints = (u.vipPoints || 0) + o.points; o.status = 'paid'; o.paidBy = by; o.note = ''; o.paidAt = new Date(now()).toISOString();
    const after = levelOf(o.userId);
    hub.addNotification(o.userId, { kind: 'gift', title: `Đã nhận ${o.gem.toLocaleString('vi-VN')} Kim Cương Sapphire`, body: `Đơn ${o.code} đã nhận đủ tiền.${after > before ? ` Bạn lên VIP ${after}.` : ''}` });
    hub._save(); onPaid(o.userId);
  }
  function reject(id, note = '') {
    const o = db.payOrders.find((x) => x.id === id); if (!o) fail('Không tìm thấy đơn này.', 404);
    if (o.status === 'paid') fail('Đơn này đã cộng rồi, không từ chối được.', 409);
    o.status = 'refused'; o.note = String(note).slice(0, 160);
    hub.addNotification(o.userId, { kind: 'system', title: `Đơn nạp ${o.code} chưa được duyệt`, body: o.note || 'Chưa thấy tiền về. Nếu bạn đã chuyển, nhắn cho người quản lý kèm mã đơn.' });
    hub._save(); onPaid(o.userId);
  }
  /** Tặng hoặc gỡ bậc VIP (0 là gỡ phần tặng, bậc theo điểm nạp vẫn giữ). */
  function grant(userId, level) {
    const u = userOf(userId); if (!u) fail('Không tìm thấy tài khoản.', 404);
    const n = Math.max(0, Math.min(conf().levels.length, Math.floor(Number(level) || 0)));
    if (n) u.vipGift = n; else delete u.vipGift;
    hub.addNotification(userId, n ? { kind: 'gift', title: `Bạn được tặng VIP ${n}`, body: 'Mở Cửa hàng, bấm vào số kim cương để xem quyền lợi.' } : { kind: 'system', title: 'VIP được tặng đã hết hạn', body: '' });
    hub._save(); onPaid(userId);
  }
  function daily(userId) {
    const u = userOf(userId); const p = perkOf(userId); if (!u || !p) fail('Quà này dành cho người có VIP.', 403);
    const day = vnToday(now()); if (u.vipDay === day) fail('Hôm nay bạn đã nhận quà VIP rồi.', 409);
    u.vipDay = day; hub.adjustCoins(userId, p.daily, `Quà VIP ${levelOf(userId)} mỗi ngày`, `vip:${day}`);
    return { ok: true, coins: p.daily, wallet: shop._walletOf(userId, shop._record(userId)), vip: status(userId) };
  }
  /** Xu thưởng thêm sau trận, phần trăm. */
  const bonusOf = (userId) => perkOf(userId)?.bonus || 0;
  /** Món trong cửa hàng có `vip: n` là quà của bậc đó: đủ bậc thì dùng được, không bán. */
  const wears = (userId, item) => levelOf(userId) >= item.vip;
  return { levelOf, bonusOf, roster, status, order, show, mark, approve, reject, grant, daily, wears, bankOpen: () => Boolean(bank()), HALL_SHOP };
}
