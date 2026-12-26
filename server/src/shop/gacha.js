/**
 * Máy quay thưởng và lịch quà mùa lễ. Cấu hình: shared/data/shop/gacha.json và shared/data/hub/season.json.
 *
 *  - Chỉ quay bằng Xu Vàng kiếm được trong trò chơi, không có đường nạp tiền thật. Trước khi mở bán bằng tiền thật phải xem docs/BAN_QUYEN_VA_PHAP_LY.md.
 *  - Máy chủ quay bằng crypto, máy người chơi chỉ nhận kết quả. Tỉ lệ gửi kèm để hiện công khai.
 *  - Trong một bậc, món chưa có luôn ra trước. Có đủ cả bậc rồi mới ra món trùng, khi đó hoàn lại một phần giá bằng xu.
 *  - Bảo hiểm: đủ `pity.epic` lượt liền không có Sử Thi thì lượt đó chắc chắn từ Sử Thi, đủ `pity.legendary` thì chắc chắn Truyền Thuyết.
 *  - `opId` do máy người chơi gửi: gửi lại vì rớt mạng thì nhận đúng kết quả cũ, không trừ tiền lần nữa.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHARED = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../shared/data');
const read = (file) => JSON.parse(fs.readFileSync(path.join(SHARED, file), 'utf8'));
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const TIERS = ['xu', 'rare', 'epic', 'legendary'];
/** Ngày theo giờ Việt Nam, dạng 2027-01-31. */
export const vnToday = (now = Date.now()) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10);

export function createGacha({ shop, random = (n) => crypto.randomInt(n), today = vnToday, config = read('shop/gacha.json'), season = read('hub/season.json') }) {
  const machineOf = (id) => config.machines.find((m) => m.id === id) || fail('Không tìm thấy máy này.', 404);
  const poolOf = (m) => (shop.catalogs.get(m.game)?.items || []).filter((x) => x.status === 'live' && !x.isDefault && !x.free && !x.vip && x.gacha !== false && !shop.isOver(x));
  const stateOf = (rec, id) => rec.gacha?.[id] || { epic: 0, legendary: 0, total: 0 };

  /** Bậc nào hết sạch món (vì kệ chưa có) thì trọng số dồn xuống bậc dưới, nên tỉ lệ gửi ra luôn là tỉ lệ thật. */
  function tiersOf(m, pool) {
    const out = m.tiers.map((t) => ({ ...t }));
    for (let i = out.length - 1; i > 0; i -= 1) if (!pool.some((x) => x.rarity === out[i].id)) { out[i - 1].weight += out[i].weight; out[i].weight = 0; }
    return out;
  }

  function list(userId = null) {
    const rec = userId ? shop._record(userId) : {};
    return config.machines.map((m) => {
      const pool = poolOf(m); const tiers = tiersOf(m, pool); const sum = tiers.reduce((n, t) => n + t.weight, 0); const s = stateOf(rec, m.id);
      return {
        id: m.id, nameVi: m.nameVi, noteVi: m.noteVi, game: m.game, tone: m.tone, cost: m.cost, costTen: m.costTen, refund: config.refund,
        odds: tiers.filter((t) => t.weight).map((t) => ({ id: t.id, percent: Math.round((t.weight / sum) * 10000) / 100, gold: t.gold || null, items: t.id === 'xu' ? [] : pool.filter((x) => x.rarity === t.id).map((x) => x.id) })),
        pity: Object.fromEntries(Object.entries(m.pity).map(([k, n]) => [k, { every: n, left: Math.max(1, n - s[k]) }])), total: s.total,
      };
    });
  }

  function rollTier(m, tiers, s) {
    if (s.legendary + 1 >= m.pity.legendary && tiers.find((t) => t.id === 'legendary')?.weight) return 'legendary';
    const from = s.epic + 1 >= m.pity.epic ? tiers.filter((t) => TIERS.indexOf(t.id) >= 2 && t.weight) : tiers;
    const live = from.length ? from : tiers;
    let k = random(live.reduce((n, t) => n + t.weight, 0));
    for (const t of live) { if (k < t.weight) return t.id; k -= t.weight; }
    return live[0].id;
  }

  function pull(userId, machineId, times, opId) {
    const m = machineOf(machineId);
    const n = Number(times) === 10 ? 10 : 1;
    if (!/^[\w-]{8,64}$/.test(opId || '')) fail('Thiếu mã lượt quay.');
    const rec = shop._record(userId, true);
    if (rec.gachaLast?.opId === opId) return { ...rec.gachaLast.out, wallet: shop._walletOf(userId, rec), inventory: [...rec.inventory], machines: list(userId) };
    const cost = n === 10 ? m.costTen : m.cost;
    const pool = poolOf(m); const tiers = tiersOf(m, pool);
    if (shop.coins.getCoins(userId) < cost) fail('Bạn chưa đủ xu để quay.', 402);
    const results = []; const s = { ...stateOf(rec, m.id) };
    shop.store.batch(() => {
      shop.coins.adjustCoins(userId, -cost, `Quay ${m.nameVi}${n > 1 ? ` ${n} lượt` : ''}`, opId);
      let back = 0;
      for (let i = 0; i < n; i += 1) {
        const tier = rollTier(m, tiers, s);
        s.total += 1; s.epic = TIERS.indexOf(tier) >= 2 ? 0 : s.epic + 1; s.legendary = tier === 'legendary' ? 0 : s.legendary + 1;
        if (tier === 'xu') { const [a, b] = m.tiers.find((t) => t.id === 'xu').gold; const gold = a + random(Math.floor((b - a) / 10) + 1) * 10; back += gold; results.push({ tier, gold }); continue; }
        const inTier = pool.filter((x) => x.rarity === tier); const fresh = inTier.filter((x) => !rec.inventory.includes(x.id)); const from = fresh.length ? fresh : inTier;
        const item = from[random(from.length)];
        if (fresh.length) { rec.inventory.push(item.id); results.push({ tier, id: item.id, isNew: true }); shop._logTx({ type: 'gacha', userId, gameId: item.gameId, skinId: item.id, machine: m.id, refId: opId }); } else { const refund = Math.round((item.price.gold * config.refund) / 10) * 10; back += refund; results.push({ tier, id: item.id, isNew: false, refund }); }
      }
      if (back) shop.coins.adjustCoins(userId, back, `Xu từ ${m.nameVi}`, `${opId}:xu`);
      rec.gacha = { ...rec.gacha, [m.id]: s };
      rec.gachaLast = { opId, out: { ok: true, machine: m.id, results } };
      rec.updatedAt = new Date().toISOString();
      shop.store.save();
    });
    return { ok: true, machine: m.id, results, wallet: shop._walletOf(userId, rec), inventory: [...rec.inventory], machines: list(userId) };
  }

  /* ---------- Lịch quà mùa lễ ---------- */
  const seasonOn = () => season.from <= today() && today() <= season.to;
  function seasonOf(userId = null) {
    if (!seasonOn()) return null;
    const days = (userId && shop._record(userId).season?.[season.id]) || [];
    return { id: season.id, nameVi: season.nameVi, noteVi: season.noteVi, to: season.to, pack: season.pack, more: season.more, opened: days.length, canOpen: Boolean(userId) && days.length < season.gifts.length && !days.includes(today()), gifts: season.gifts };
  }
  function openGift(userId) {
    if (!seasonOn()) fail('Mùa lễ đã khép lại, hẹn bạn năm sau.');
    const rec = shop._record(userId, true); const days = rec.season?.[season.id] || [];
    if (days.includes(today())) fail('Hôm nay bạn đã mở quà rồi, mai ghé lại nhé.', 409);
    if (days.length >= season.gifts.length) fail('Bạn đã mở hết các ô quà.', 409);
    const gift = season.gifts[days.length]; const item = gift.item ? shop.itemIndex.get(gift.item) : null; let gold = gift.gold || 0; let isNew = false;
    shop.store.batch(() => {
      if (item && !rec.inventory.includes(item.id)) { rec.inventory.push(item.id); isNew = true; shop._logTx({ type: 'gift', userId, gameId: item.gameId, skinId: item.id, refId: `${season.id}:${days.length + 1}` }); } else if (item) gold = Math.round((item.price.gold * 0.5) / 10) * 10; // đã mua trước thì đổi thành nửa giá bằng xu
      if (gold) shop.coins.adjustCoins(userId, gold, `Quà ${season.nameVi}, ô ${days.length + 1}`, `${season.id}:${days.length + 1}`);
      rec.season = { ...rec.season, [season.id]: [...days, today()] };
      rec.updatedAt = new Date().toISOString();
      shop.store.save();
    });
    return { ok: true, gift: { gold, id: item?.id || null, isNew }, wallet: shop._walletOf(userId, rec), inventory: [...rec.inventory], season: seasonOf(userId) };
  }
  return { list, pull, seasonOf, openGift };
}
