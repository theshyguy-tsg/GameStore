/**
 * Tụ Bàn — Server-Authoritative Per-Game Cosmetic Shop & Skin Service
 *
 * Isolation & Invariants:
 *  1. Auto-discovers per-game catalogs in shared/data/shop/catalog.<game-slug>.json
 *     -> Adding a new game or skin NEVER requires editing backend code.
 *  2. Gold (Xu Vàng) has ONE ledger: hubStore `users.coins`. This file only stores gems, inventory,
 *     equipped loadouts and an audit log
 *     in the shop_users / shop_ledger tables of the shared store (never mixed into gameEngine match state).
 *  3. Formal Economy Invariants:
 *     - wallet[currency] >= 0 always (server checks price from catalog, never client).
 *     - Idempotent ownership: cannot buy default or already-owned skins (409).
 *     - Strict equip validation: item must exist in game catalog, match slot, and be owned/default.
 *     - Tiền và món đồ cùng nằm trong một giao dịch SQLite: không thể trừ tiền mà mất đồ.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hubStore } from '../db/hubStore.js';
import { store } from '../db/store.js';
import { equipKey, itemErrors, normalizeItem } from './catalogSchema.js';

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHARED_SHOP_DIR = path.resolve(__dirname, '../../../shared/data/shop');

const SLUG_ALIASES = {
  loan_bien: 'loan-bien',
  'loan-bien': 'loan-bien',
  ma_soi: 'ma-soi',
  'ma-soi': 'ma-soi',
};

/** Cửa hàng chung của sảnh (nền thẻ hồ sơ…), không thuộc trò nào. */
export const HALL_SHOP = 'tu-ban';

export function normalizeGameSlug(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return SLUG_ALIASES[key] || key.replace(/_/g, '-');
}

export class ShopService {
  constructor({ source = store, catalogDir = SHARED_SHOP_DIR, coins = hubStore } = {}) {
    this.store = source;
    this.coins = coins; // sổ Xu Vàng: getCoins / adjustCoins / hasLedgerRef
    this.catalogDir = catalogDir;
    this.currencies = { currencies: [], rarities: {}, slots: {} };
    this.catalogs = new Map(); // gameSlug -> catalog object
    this.itemIndex = new Map(); // skinId -> item object
    this.reloadCatalogs();
  }

  /** Đọc lại toàn bộ danh mục. File hỏng thì báo lỗi và giữ nguyên bản đang bán. */
  reloadCatalogs() {
    if (!fs.existsSync(this.catalogDir)) return;
    const read = (file) => JSON.parse(fs.readFileSync(path.join(this.catalogDir, file), 'utf8'));
    const files = fs.readdirSync(this.catalogDir);
    const currencies = files.includes('currencies.json') ? read('currencies.json') : this.currencies;
    const catalogs = new Map();
    const itemIndex = new Map();
    for (const file of files) {
      const m = /^catalog\.([a-z0-9-]+)\.json$/i.exec(file);
      if (!m) continue;
      const slug = normalizeGameSlug(m[1]);
      const data = read(file);
      const items = (data.items || []).map((raw) => normalizeItem(raw, slug));
      for (const item of items) {
        const [problem] = itemErrors(item, currencies);
        if (problem || itemIndex.has(item.id)) throw new Error(`${file}, món ${item.id}: ${problem || 'trùng mã'}`);
        itemIndex.set(item.id, item);
      }
      catalogs.set(slug, { ...data, gameId: slug, items });
    }
    Object.assign(this, { currencies, catalogs, itemIndex });
  }

  /** Hồ sơ cửa hàng của một người; chưa có thì trả hồ sơ trống, chỉ lưu khi `create`. */
  _record(userId, create = false) {
    let rec = this.store.db.shopUsers.find((r) => r.userId === userId);
    if (!rec) {
      rec = { userId, wallet: { gem: 0 }, inventory: [], equipped: {}, updatedAt: null };
      if (create) this.store.db.shopUsers.push(rec);
    }
    return rec;
  }

  _logTx(entry) {
    this.store.db.shopLedger.push({ txId: crypto.randomUUID(), ...entry, createdAt: new Date().toISOString() });
    if (this.store.db.shopLedger.length > 5000) this.store.db.shopLedger = this.store.db.shopLedger.slice(-5000);
  }

  _defaultEquippedForGame(slug) {
    const cat = this.catalogs.get(slug);
    const out = {};
    if (!cat) return out;
    for (const item of cat.items) {
      if (item.isDefault) out[equipKey(item)] ??= item.id;
    }
    return out;
  }

  _walletOf(userId, rec) {
    return { gold: this.coins.getCoins(userId), gem: Number(rec?.wallet?.gem || 0) };
  }

  /**
   * Chuyển ví vàng riêng của cửa hàng (bản cũ) về sổ xu chung, chạy lại nhiều lần vẫn an toàn.
   * Thưởng trận khi đó được ghi vào cả hai sổ nên không cộng lần nữa; phần đã tiêu ở cửa hàng thì trừ đi.
   */
  mergeLegacyGold() {
    const moved = [];
    this.store.batch(() => {
      for (const rec of this.store.db.shopUsers) {
        const { userId } = rec;
        if (rec.wallet?.gold === undefined) continue;
        const doubled = this.store.db.shopLedger
          .filter((e) => e.userId === userId && e.type === 'grant' && e.currency === 'gold' && String(e.reason).startsWith('match:'))
          .reduce((sum, e) => sum + e.amount, 0);
        const before = this.coins.getCoins(userId);
        const delta = Math.max(-before, Number(rec.wallet.gold || 0) - doubled);
        if (delta && this.coins.getAccount(userId) && !this.coins.hasLedgerRef(userId, 'merge-shop-gold')) {
          this.coins.adjustCoins(userId, delta, 'Gộp ví cửa hàng vào sổ xu', 'merge-shop-gold');
          moved.push({ userId, delta });
        }
        delete rec.wallet.gold;
      }
    });
    return moved;
  }

  /** Tài khoản Khách gộp vào Gmail: mang theo skin và ngọc (xu do hubStore gộp). */
  mergeUser(fromId, toId) {
    const from = this.store.db.shopUsers.find((r) => r.userId === fromId);
    if (!from || fromId === toId) return;
    const to = this._record(toId, true);
    to.wallet.gem = Number(to.wallet.gem || 0) + Number(from.wallet?.gem || 0);
    to.inventory = [...new Set([...to.inventory, ...(from.inventory || [])])];
    to.equipped = { ...(from.equipped || {}), ...to.equipped };
    this.store.db.shopUsers = this.store.db.shopUsers.filter((r) => r !== from);
    this.store.save();
  }

  listGames() {
    return [...this.catalogs.values()].map((c) => ({
      gameId: c.gameId,
      gameNameVi: c.gameNameVi || c.gameId,
      live: c.items.filter((x) => x.status === 'live' && !x.isDefault).length,
      soon: c.items.filter((x) => x.status === 'soon').length,
    }));
  }

  /** Danh mục người chơi nhìn thấy: không kèm món còn nháp. */
  getCatalog(gameSlug) {
    const cat = this.catalogs.get(normalizeGameSlug(gameSlug));
    if (!cat) return null;
    return { ...cat, items: cat.items.filter((x) => x.status !== 'draft'), meta: this.currencies };
  }

  getUserLoadout(userId, gameSlug = null) {
    const rec = this._record(userId);
    const equipped = {};
    for (const [slug] of this.catalogs) {
      if (gameSlug && slug !== normalizeGameSlug(gameSlug)) continue;
      equipped[slug] = {
        ...this._defaultEquippedForGame(slug),
        ...(rec.equipped?.[slug] || {}),
      };
    }
    return {
      userId,
      wallet: this._walletOf(userId, rec),
      inventory: Array.isArray(rec.inventory) ? [...rec.inventory] : [],
      equipped,
    };
  }

  /** Skin người khác nhìn thấy trong bàn: chỉ những ô đang dùng đồ khác mặc định. */
  publicLoadout(userId, gameSlug) {
    const slug = normalizeGameSlug(gameSlug);
    const mine = this.store.db.shopUsers.find((r) => r.userId === userId)?.equipped?.[slug] || {};
    const base = this._defaultEquippedForGame(slug);
    return Object.fromEntries(Object.entries(mine).filter(([slot, id]) => id !== base[slot]));
  }

  grantCurrency(userId, currency, amount, reason = 'reward') {
    const cur = String(currency || '');
    const amt = Math.floor(Number(amount));
    if (!['gold', 'gem'].includes(cur)) throw Object.assign(new Error('Loại tiền tệ không hợp lệ.'), { status: 400 });
    if (!Number.isFinite(amt) || amt <= 0) throw Object.assign(new Error('Số lượng phải lớn hơn 0.'), { status: 400 });

    if (cur === 'gold') {
      this.coins.adjustCoins(userId, amt, reason);
      return { wallet: this._walletOf(userId, this._record(userId)) };
    }

    const rec = this._record(userId, true);
    rec.wallet[cur] = Number(rec.wallet[cur] || 0) + amt;
    rec.updatedAt = new Date().toISOString();
    this._logTx({ type: 'grant', userId, currency: cur, amount: amt, balanceAfter: rec.wallet[cur], reason });
    this.store.save();
    return { wallet: this._walletOf(userId, rec) };
  }

  purchaseSkin(userId, skinId, currency = 'gold') {
    const item = this.itemIndex.get(skinId);
    if (!item || item.status === 'draft') fail('Không tìm thấy skin trong cửa hàng.', 404);
    if (item.isDefault) fail('Skin mặc định đã có sẵn miễn phí.', 409);
    if (item.status !== 'live') fail('Skin này chưa mở bán.');
    const cur = String(currency || 'gold');
    if (!['gold', 'gem'].includes(cur)) fail('Loại tiền tệ không hợp lệ.');
    const price = item.price[cur];
    if (!price) fail(`Skin này không bán bằng ${cur === 'gold' ? 'xu' : 'kim cương'}.`);

    const rec = this._record(userId, true);
    if (rec.inventory.includes(skinId)) {
      throw Object.assign(new Error('Bạn đã sở hữu skin này rồi.'), { status: 409 });
    }

    const balance = this._walletOf(userId, rec)[cur];
    if (balance < price) {
      throw Object.assign(new Error('Số dư không đủ để mua skin này.'), { status: 402 });
    }

    this.store.batch(() => {
      if (cur === 'gold') this.coins.adjustCoins(userId, -price, `Mua skin: ${item.nameVi || item.name || skinId}`, skinId);
      else rec.wallet[cur] = balance - price;
      rec.inventory.push(skinId);
      rec.updatedAt = new Date().toISOString();
      this._logTx({ type: 'purchase', userId, gameId: item.gameId, skinId, currency: cur, amount: -price, balanceAfter: balance - price });
    });

    return {
      ok: true,
      item,
      wallet: this._walletOf(userId, rec),
      inventory: [...rec.inventory],
    };
  }

  /** Mặc một skin. `skinId` rỗng: tháo ô `slot`, quay về mặc định. */
  equipSkin(userId, gameSlug, slot, skinId) {
    const slug = normalizeGameSlug(gameSlug);
    if (!this.catalogs.has(slug)) fail('Không tìm thấy cửa hàng của game này.', 404);
    const rec = this._record(userId, true);
    let key = String(slot || '');
    if (skinId) {
      const item = this.itemIndex.get(skinId);
      if (!item || item.gameId !== slug) fail('Skin không thuộc game này.', 404);
      if (slot && slot !== item.slot && slot !== equipKey(item)) fail('Skin không đúng loại.');
      if (!item.isDefault && !rec.inventory.includes(skinId)) fail('Bạn chưa sở hữu skin này.', 403);
      key = equipKey(item);
    } else if (!key) fail('Chưa chọn ô cần tháo.');
    const mine = { ...rec.equipped[slug] };
    if (skinId && !this.itemIndex.get(skinId).isDefault) mine[key] = skinId;
    else delete mine[key];
    rec.equipped = { ...rec.equipped, [slug]: mine };
    rec.updatedAt = new Date().toISOString();
    this.store.save();
    return { ok: true, gameId: slug, slot: key, skinId: skinId || null, equipped: { ...this._defaultEquippedForGame(slug), ...mine } };
  }
}

export const shopService = new ShopService();
export default shopService;
