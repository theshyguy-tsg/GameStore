/** API quản trị của Studio (chỉ mở trên máy này): cửa hàng, tin hòm thư, nội dung sảnh, tình hình đang chơi. */
import { getAudience } from './audienceStore.js';
import { checkMissions, dataVersion, deleteItem, getDoc, getLive, getNews, getShop, saveDoc, saveItem, saveNews, saveSkinImage } from './adminStore.js';
import { applyModerationAction, getPlayersOverview } from './moderationStore.js';
import { getVipDesk } from './vipStore.js';

/** Kế hoạch gọi vốn là chuyện nội bộ, không vào git. Máy nào không có thì Studio chạy như thường, chỉ thiếu trang đó. */
const pitch = await import('./pitchStore.js').catch(() => null);

/** Mở từ xa thì không cho xem hay sửa: số tài khoản nhận tiền, khóa SePay, mã đăng nhập Google. */
const HOME_ONLY = new Set(['payment', 'login']);
const watchers = new Set();
let timer = null;
let seen = null;

/** Một nhịp kiểm tra chung cho mọi tab. SQLite tăng data_version khi game ghi, lúc đó mới đọc lại. */
function tick() {
  try {
    const v = dataVersion();
    if (v === seen) return;
    seen = v;
    const msg = `data: ${JSON.stringify(getLive())}\n\n`;
    for (const res of watchers) res.write(msg);
  } catch { seen = null; /* game đang mở lại file, nhịp sau thử tiếp */ }
}

function stream(req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  res.write(`data: ${JSON.stringify(getLive())}\n\n`);
  watchers.add(res);
  timer ??= setInterval(tick, 1000);
  req.on('close', () => {
    watchers.delete(res);
    if (!watchers.size) { clearInterval(timer); timer = null; seen = null; }
  });
}

export async function handleAdmin(req, res, { pathname }, { readBodyJson }) {
  if (!pathname.startsWith('/api/admin/')) return false;
  const [, , , area, slug, act] = pathname.split('/');
  try {
    if (area === 'live' && req.method === 'GET') { stream(req, res); return true; }
    if (area === 'content' && HOME_ONLY.has(slug) && req.headers['x-tuban-xa']) throw new Error('phần này giữ khóa nhận tiền và đăng nhập nên chỉ mở trên máy chủ, tại http://localhost:8081.');
    const body = req.method === 'POST' ? await readBodyJson(req) : null;
    let out;
    if (area === 'vip' && !body) out = getVipDesk();
    else if (area === 'pitch' && pitch) out = body ? pitch.savePitch(body) : pitch.getPitch();
    else if (area === 'news') out = body ? saveNews(body.items) : getNews();
    else if (area === 'content') out = body ? saveDoc(slug, body) : getDoc(slug);
    else if (area === 'missions-check' && !body) out = checkMissions();
    else if (area === 'audience' && !body) out = getAudience({ days: slug });
    else if (area === 'players' && !slug && !body) out = getPlayersOverview();
    else if (area === 'players' && slug === 'action' && body) out = applyModerationAction(body);
    else if (area === 'shop' && !act && !body) out = getShop(slug);
    else if (area === 'shop' && act === 'item' && body) out = { ...saveItem(slug, body.item), ...getShop(slug) };
    else if (area === 'shop' && act === 'delete' && body) { deleteItem(slug, body.id); out = getShop(slug); }
    else if (area === 'shop' && act === 'image' && body) out = saveSkinImage(slug, body);
    else throw new Error('Không có thao tác này.');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: true, ...out }));
  } catch (e) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: e.message }));
  }
  return true;
}
