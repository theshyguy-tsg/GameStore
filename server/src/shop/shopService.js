/**
 * Tụ Bàn — Server-Authoritative Per-Game Cosmetic Shop & Skin Service
 *
 * Isolation & Invariants:
 *  1. Auto-discovers per-game catalogs in shared/data/shop/catalog.<game-slug>.json
 *     -> Adding a new game or skin NEVER requires editing backend code.
 *  2. Stores player wallet, inventory, equipped loadouts, and immutable audit ledger
 *     in isolated server/data/shop_db.json (never mixed into gameEngine match state).
 *  3. Formal Economy Invariants:
 *     - wallet[currency] >= 0 always (server checks price from catalog, never client).
 *     - Idempotent ownership: cannot buy default or already-owned skins (409).
 *     - Strict equip validation: item must exist in game catalog, match slot, and be owned/default.
 *     - Atomic file write (.tmp + rename) prevents partial corruption.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHARED_SHOP_DIR = path.resolve(__dirname, '../../../shared/data/shop');
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/shop_db.json');

const SLUG_ALIASES = {
  loan_bien: 'loan-bien',
  'loan-bien': 'loan-bien',
  ma_soi: 'ma-soi',
  'ma-soi': 'ma-soi',
};

export function normalizeGameSlug(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return SLUG_ALIASES[key] || key.replace(/_/g, '-');
}

export class ShopService {
  constructor({ dbPath = DEFAULT_DB_PATH, catalogDir = SHARED_SHOP_DIR } = {}) {
    this.dbPath = dbPath;
    this.catalogDir = catalogDir;
    this.currencies = { currencies: [], rarities: {}, slots: {} };
    this.catalogs = new Map(); // gameSlug -> catalog object
    this.itemIndex = new Map(); // skinId -> item object
    this.reloadCatalogs();
  }

  reloadCatalogs() {
    this.catalogs.clear();
    this.itemIndex.clear();
    if (!fs.existsSync(this.catalogDir)) return;

    const curFile = path.join(this.catalogDir, 'currencies.json');
    if (fs.existsSync(curFile)) {
      this.currencies = JSON.parse(fs.readFileSync(curFile, 'utf8'));
    }

    for (const file of fs.readdirSync(this.catalogDir)) {
      const m = /^catalog\.([a-z0-9-]+)\.json$/i.exec(file);
      if (!m) continue;
      const slug = normalizeGameSlug(m[1]);
      const data = JSON.parse(fs.readFileSync(path.join(this.catalogDir, file), 'utf8'));
      const items = Array.isArray(data.items) ? data.items : [];
      this.catalogs.set(slug, { ...data, gameId: slug, items });
      for (const item of items) {
        this.itemIndex.set(item.id, { ...item, gameId: slug });
      }
    }
  }

  _readDb() {
    try {
      if (!fs.existsSync(this.dbPath)) {
        return { version: 1, updatedAt: null, users: {}, ledger: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
      return {
        version: 1,
        updatedAt: parsed?.updatedAt || null,
        users: parsed?.users && typeof parsed.users === 'object' ? parsed.users : {},
        ledger: Array.isArray(parsed?.ledger) ? parsed.ledger : [],
      };
    } catch {
      return { version: 1, updatedAt: null, users: {}, ledger: [] };
    }
  }

  _writeDb(db) {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    db.updatedAt = new Date().toISOString();
    const tmp = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, this.dbPath);
  }

  _defaultEquippedForGame(slug) {
    const cat = this.catalogs.get(slug);
    const out = {};
    if (!cat) return out;
    for (const item of cat.items) {
      if (item.isDefault && !out[item.slot]) {
        out[item.slot] = item.id;
      }
    }
    return out;
  }

  _ensureUserRecord(db, userId) {
    if (!db.users[userId]) {
      db.users[userId] = {
        wallet: { gold: 0, gem: 0 },
        inventory: [],
        equipped: {},
        updatedAt: new Date().toISOString(),
      };
    }
    const rec = db.users[userId];
    if (!rec.wallet) rec.wallet = { gold: 0, gem: 0 };
    if (!Array.isArray(rec.inventory)) rec.inventory = [];
    if (!rec.equipped || typeof rec.equipped !== 'object') rec.equipped = {};
    return rec;
  }

  listGames() {
    return Array.from(this.catalogs.values()).map((c) => ({
      gameId: c.gameId,
      gameNameVi: c.gameNameVi || c.gameId,
      slots: c.slots || [],
      itemCount: c.items.length,
    }));
  }

  getCatalog(gameSlug) {
    const slug = normalizeGameSlug(gameSlug);
    const cat = this.catalogs.get(slug);
    if (!cat) return null;
    return {
      ...cat,
      meta: this.currencies,
    };
  }

  getUserLoadout(userId, gameSlug = null) {
    const db = this._readDb();
    const rec = db.users[userId] || { wallet: { gold: 0, gem: 0 }, inventory: [], equipped: {} };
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
      wallet: { gold: Number(rec.wallet?.gold || 0), gem: Number(rec.wallet?.gem || 0) },
      inventory: Array.isArray(rec.inventory) ? [...rec.inventory] : [],
      equipped,
    };
  }

  grantCurrency(userId, currency, amount, reason = 'reward') {
    const cur = String(currency || '');
    const amt = Math.floor(Number(amount));
    if (!['gold', 'gem'].includes(cur)) throw Object.assign(new Error('Loại tiền tệ không hợp lệ.'), { status: 400 });
    if (!Number.isFinite(amt) || amt <= 0) throw Object.assign(new Error('Số lượng phải lớn hơn 0.'), { status: 400 });

    const db = this._readDb();
    const rec = this._ensureUserRecord(db, userId);
    rec.wallet[cur] = Number(rec.wallet[cur] || 0) + amt;
    rec.updatedAt = new Date().toISOString();
    db.ledger.push({
      txId: crypto.randomUUID(),
      type: 'grant',
      userId,
      currency: cur,
      amount: amt,
      balanceAfter: rec.wallet[cur],
      reason,
      createdAt: rec.updatedAt,
    });
    if (db.ledger.length > 5000) db.ledger = db.ledger.slice(-5000);
    this._writeDb(db);
    return { wallet: { ...rec.wallet } };
  }

  purchaseSkin(userId, skinId, currency = 'gold') {
    const item = this.itemIndex.get(skinId);
    if (!item) throw Object.assign(new Error('Không tìm thấy skin trong cửa hàng.'), { status: 404 });
    if (item.available === false) throw Object.assign(new Error('Skin này chưa mở bán.'), { status: 400 });
    if (item.isDefault) throw Object.assign(new Error('Skin mặc định đã có sẵn miễn phí.'), { status: 409 });

    const cur = String(currency || 'gold');
    if (!['gold', 'gem'].includes(cur)) throw Object.assign(new Error('Loại tiền tệ không hợp lệ.'), { status: 400 });

    const price = Number(item.price?.[cur] || 0);
    if (price <= 0) throw Object.assign(new Error(`Skin này không hỗ trợ mua bằng ${cur}.`), { status: 400 });

    const db = this._readDb();
    const rec = this._ensureUserRecord(db, userId);
    if (rec.inventory.includes(skinId)) {
      throw Object.assign(new Error('Bạn đã sở hữu skin này rồi.'), { status: 409 });
    }

    const balance = Number(rec.wallet[cur] || 0);
    if (balance < price) {
      throw Object.assign(new Error('Số dư không đủ để mua skin này.'), { status: 402 });
    }

    rec.wallet[cur] = balance - price;
    rec.inventory.push(skinId);
    rec.updatedAt = new Date().toISOString();
    db.ledger.push({
      txId: crypto.randomUUID(),
      type: 'purchase',
      userId,
      gameId: item.gameId,
      skinId,
      currency: cur,
      amount: -price,
      balanceAfter: rec.wallet[cur],
      createdAt: rec.updatedAt,
    });
    if (db.ledger.length > 5000) db.ledger = db.ledger.slice(-5000);
    this._writeDb(db);

    return {
      ok: true,
      item,
      wallet: { ...rec.wallet },
      inventory: [...rec.inventory],
    };
  }

  equipSkin(userId, gameSlug, slot, skinId) {
    const slug = normalizeGameSlug(gameSlug);
    const cat = this.catalogs.get(slug);
    if (!cat) throw Object.assign(new Error('Không tìm thấy cửa hàng của game này.'), { status: 404 });

    const item = cat.items.find((x) => x.id === skinId);
    if (!item) throw Object.assign(new Error('Skin không thuộc game này.'), { status: 404 });
    if (slot && item.slot !== slot) throw Object.assign(new Error('Skin không đúng vị trí trang bị (slot).'), { status: 400 });

    const db = this._readDb();
    const rec = this._ensureUserRecord(db, userId);
    if (!item.isDefault && !rec.inventory.includes(skinId)) {
      throw Object.assign(new Error('Bạn chưa sở hữu skin này.'), { status: 403 });
    }

    if (!rec.equipped[slug]) rec.equipped[slug] = this._defaultEquippedForGame(slug);
    rec.equipped[slug][item.slot] = item.id;
    rec.updatedAt = new Date().toISOString();
    this._writeDb(db);

    return {
      ok: true,
      gameId: slug,
      slot: item.slot,
      skinId: item.id,
      equipped: { ...this._defaultEquippedForGame(slug), ...rec.equipped[slug] },
    };
  }
}

export const shopService = new ShopService();
export default shopService;
