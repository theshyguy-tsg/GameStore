/**
 * Nhận tin "tiền đã về" từ SePay (docs.sepay.vn/tich-hop-webhooks.html) rồi tự duyệt đơn nạp.
 *
 *  - Hai đường, cùng đi qua receive(): SePay gọi tới POST /api/pay/sepay, và máy chủ tự hỏi lại SePay khi còn đơn chờ (bù lúc máy tắt hay mất mạng).
 *  - Mỗi giao dịch ghi một dòng trong bank_tx theo mã của SePay, ghi cùng lúc với việc cộng kim cương, nên gửi lại bao nhiêu lần cũng chỉ cộng một lần.
 *  - Chỉ lưu giao dịch có mã đơn (TB…). Chuyển khoản riêng của chủ game đi qua cùng tài khoản thì bỏ qua, không ghi lại.
 *  - Mã bí mật nằm ở shared/data/hub/payment.json trên máy chạy game, không gửi ra máy người chơi và không in vào nhật ký.
 */
import crypto from 'node:crypto';
import { getContent } from '../content/hubContent.js';
import { logger } from '../logger.js';

const LIST_URL = 'https://my.sepay.vn/userapi/transactions/list';
const LOOK_BACK_MS = 3 * 86_400_000; // đơn cũ hơn ba ngày thì thôi hỏi lại
const LIKE_CODE = /TB[A-Z0-9]{5,7}/;
const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();
const squash = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function createSepay({ hub, vip, batch, content = getContent, now = () => Date.now(), fetcher = (...a) => fetch(...a), seen = () => {} }) {
  const db = hub.db; const conf = () => content('payment');
  let last = 0; let busy = false;

  /** Đúng mã bí mật mới nghe. So bằng băm để thời gian trả lời không lộ mã. */
  function trusted(header) {
    const key = conf().sepayKey; const got = String(header || '').match(/^Apikey\s+(\S+)$/i)?.[1];
    return Boolean(key && got) && crypto.timingSafeEqual(digest(key), digest(got));
  }

  /** Một giao dịch. Trả về kết quả: paid, short, again, gone, account, unknown, dup hay skip. */
  function receive(tx) {
    const amount = Math.round(Number(tx.amount)); const id = String(tx.id ?? '').slice(0, 60);
    if (!tx.incoming || !id || !(amount > 0)) return 'skip';
    const text = squash(`${tx.code || ''} ${tx.content || ''}`); const order = db.payOrders.find((o) => text.includes(o.code));
    if (!order && !LIKE_CODE.test(text)) return 'skip';
    const old = db.bankTx.find((t) => t.id === id); if (old && old.amount === amount) return 'dup';
    const mine = squash(conf().account); const right = Boolean(mine) && [tx.account, tx.sub].some((a) => squash(a) === mine);
    const result = !order ? 'unknown' : !right ? 'account' : order.status === 'paid' ? 'again' : !db.users.some((u) => u.id === order.userId) ? 'gone' : amount < order.vnd ? 'short' : 'paid';
    batch(() => {
      if (result === 'paid') vip.approve(order.id, 'sepay'); // hỏng ở đây thì chưa ghi giao dịch, lần gửi lại vẫn được xử lý
      db.bankTx.push({ id: old ? `${id}-${amount}` : id, amount, content: String(tx.content || '').slice(0, 200), ref: String(tx.ref || '').slice(0, 80), at: String(tx.at || ''), seenAt: new Date(now()).toISOString(), orderId: order?.id || null, code: order?.code || null, result });
      hub._save();
    });
    logger.info('sepay', result, { order: order?.code || null, amount });
    return result;
  }

  /** Thân tin SePay gửi tới. */
  function webhook(b) {
    seen(new Date(now()).toISOString());
    return receive({ id: b.id, incoming: b.transferType === 'in', amount: b.transferAmount, account: b.accountNumber, sub: b.subAccount, code: b.code, content: b.content || b.description, ref: b.referenceCode, at: b.transactionDate });
  }

  /** Hỏi SePay các giao dịch gần đây khi còn đơn chờ tiền. Có đơn mới thì mỗi phút một lần, không thì mười phút. */
  async function catchUp({ force = false } = {}) {
    const { sepayToken: token, account } = conf(); if (!token || !account || busy) return 0;
    const open = db.payOrders.filter((o) => ['wait', 'sent', 'expired'].includes(o.status) && now() - Date.parse(o.createdAt) < LOOK_BACK_MS); if (!open.length) return 0;
    const hot = open.some((o) => o.status === 'sent' || now() - Date.parse(o.createdAt) < 3_600_000);
    if (!force && now() - last < (hot ? 55_000 : 600_000)) return 0;
    last = now(); busy = true;
    try {
      const from = new Date(Math.min(...open.map((o) => Date.parse(o.createdAt))) + 7 * 3_600_000).toISOString().slice(0, 10); // ngày giờ Việt Nam
      const res = await fetcher(`${LIST_URL}?${new URLSearchParams({ transaction_date_min: from, limit: '1000' })}`, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(12_000) });
      if (!res.ok) throw new Error(`SePay trả mã ${res.status}`);
      const list = (await res.json()).transactions || []; let paid = 0;
      for (const t of [...list].reverse()) if (receive({ id: t.id, incoming: Number(t.amount_in) > 0, amount: t.amount_in, account: t.account_number, sub: t.sub_account, code: t.code, content: t.transaction_content, ref: t.reference_number, at: t.transaction_date }) === 'paid') paid += 1;
      return paid;
    } catch (err) { logger.info('sepay', 'catch_up_failed', { error: err.message }); return 0; } finally { busy = false; }
  }
  return { trusted, webhook, receive, catchUp };
}
