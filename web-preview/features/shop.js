/**
 * Cửa hàng skin: kệ game → kệ của một game (bàn, nhân vật, lá bài, khung) → một món.
 *
 * Mọi thứ hiện ra đều đọc từ danh mục máy chủ gửi (`/api/shop/catalog`), kể cả tên các mục.
 * Studio đổi danh mục thì máy chủ báo `shop_updated` và trang này tự tải lại.
 * Skin đang mặc nằm ở `state.shopLoadout.equipped[game]`; skin nhân vật có một ô riêng cho mỗi thuyền trưởng.
 */
import { boxItem, cabinet, panel } from './page-kit.js?v=20270127a';
import { applyGameSkins, clearActiveSkins } from '../themes/skin-engine.js?v=20270127a';

const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
const slugOf = (gameId) => String(gameId || '').replace(/_/g, '-');
const equipKey = (item) => (item.slot === 'character' ? `character:${item.characterId}` : item.slot);
/** Những loại hiện theo từng người chơi. Không áp lên cả trang, nếu không đồ của mình sẽ mặc lên người khác. */
const PER_PLAYER = new Set(['character', 'seat_frame', 'hp_icon']);

export function createShop({ state, api, esc, notify, render, rerender, walletOf, icons, gameBox, menuIcon, versioned, isGuest, openAuth, sfx, previews, captainLabel, hallArt }) {
  const ui = { game: null, cat: null, itemId: null, confirm: null, busy: false };
  let appliedSig = '';
  state.shopCatalogs = {};
  state.shopGames = [];
  state.skinIndex = {};

  async function load() {
    const { games = [] } = await api('/api/shop/games').catch(() => ({}));
    const packs = await Promise.all(games.map((g) => api(`/api/shop/catalog?game=${encodeURIComponent(g.gameId)}`).catch(() => ({}))));
    state.shopGames = games;
    state.shopCatalogs = Object.fromEntries(packs.filter((p) => p.ok).map((p) => [p.catalog.gameId, p.catalog]));
    state.skinIndex = Object.fromEntries(Object.values(state.shopCatalogs).flatMap((c) => c.items).map((x) => [x.id, x]));
    appliedSig = '';
  }

  const catalog = () => state.shopCatalogs[ui.game];
  const equipped = (game) => state.shopLoadout?.equipped?.[game] || {};
  const owns = (item) => item.isDefault || (state.shopLoadout?.inventory || []).includes(item.id);
  const isOn = (item) => {
    const cur = equipped(item.gameId)[equipKey(item)];
    return cur ? cur === item.id : item.isDefault;
  };

  /** Skin mà một người đang mặc, đổi thành thứ ghế và thanh máu dùng được. */
  function seatLook(skins = {}) {
    const seat = state.skinIndex[skins.seat_frame];
    const hp = state.skinIndex[skins.hp_icon]?.assetOverrides?.hp_plank_on;
    return {
      seatStyle: seat ? Object.entries(seat.cssVars).map(([k, v]) => `${k}:${v}`).join(';') : '',
      hpOn: hp ? versioned(hp) : null,
    };
  }

  /** Mặc skin bàn, lưng bài, khung lá của mình lên bàn chơi. Ngoài bàn chơi thì tháo ra. */
  function dressTable(gameId) {
    const slug = gameId ? slugOf(gameId) : null;
    const mine = Object.fromEntries(Object.entries(slug ? equipped(slug) : {}).filter(([k]) => !PER_PLAYER.has(k.split(':')[0])));
    const sig = slug ? JSON.stringify([slug, mine, Object.keys(state.skinIndex).length]) : '';
    if (sig === appliedSig) return;
    appliedSig = sig;
    if (slug) applyGameSkins(slug, mine, state.shopCatalogs[slug]?.items || []);
    else clearActiveSkins();
  }

  const preview = (item) => (previews[item.gameId] ? previews[item.gameId](item) : `<div class="sp-pv"><img src="${esc(versioned(item.previewImage))}" alt="" loading="lazy" decoding="async" /></div>`);
  const rarity = (item) => catalog()?.meta?.rarities?.[item.rarity] || { labelVi: '', color: '#9aa6be' };
  const priceTags = (item) => ['gold', 'gem'].filter((c) => item.price[c]).map((c) => `<span class="sp-price">${c === 'gold' ? icons.coin : icons.gem}${vnd(item.price[c])}</span>`).join('');

  function stateTag(item) {
    if (isOn(item)) return '<span class="sp-tag is-on">Đang dùng</span>';
    if (owns(item)) return '<span class="sp-tag is-own">Đã có</span>';
    if (item.status === 'soon') return '<span class="sp-tag">Sắp bán</span>';
    return priceTags(item);
  }

  const itemCard = (item) => `
    <button type="button" class="sp-item ${isOn(item) ? 'is-on' : ''}" data-sp="item" data-id="${esc(item.id)}" style="--rar:${esc(rarity(item).color)}">
      ${preview(item)}
      <span class="sp-item-name">${esc(item.nameVi)}</span>
      <span class="sp-item-foot">${stateTag(item)}</span>
    </button>`;

  const header = (title, back = false) => {
    const w = walletOf();
    return `
      <header class="sp-head">
        ${back ? '<button type="button" class="sp-back" data-sp="home" aria-label="Về kệ game"></button>' : `<button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">${menuIcon}</button>`}
        <div class="sp-title"><h2 class="pg-carve">${esc(title)}</h2>${back ? '<small>Cửa hàng</small>' : ''}</div>
        <span class="sp-wallet"><span>${icons.coin}${vnd(w.gold)}</span><span>${icons.gem}${vnd(w.gem)}</span></span>
      </header>`;
  };

  function renderHome() {
    const shops = new Map(state.shopGames.map((g) => [g.gameId, g]));
    const games = (state.games || []).map((g) => ({ ...g, slug: slugOf(g.id), shop: shops.get(slugOf(g.id)) }))
      .sort((a, b) => (b.shop?.live || 0) - (a.shop?.live || 0) || (b.shop?.soon || 0) - (a.shop?.soon || 0));
    const shelf = (title, list, more) => (list.length ? panel({ title, count: list.length, unit: 'trò chơi', body: `<div class="pg-shelf">${list.map((g) => boxItem({ img: gameBox(g.id), name: g.name, off: !g.shop, on: { 'data-sp': 'game', 'data-id': g.slug }, ...more(g) })).join('')}</div>` }) : '');
    // Cửa hàng không thuộc trò nào là của cả sảnh, đứng đầu tiên
    const halls = state.shopGames.filter((g) => !games.some((x) => x.slug === g.gameId) && g.live);
    const [selling, waiting] = [games.filter((g) => g.shop?.live), games.filter((g) => !g.shop?.live)];
    return `
      <div class="hub-page-shell pg sp-page">
        ${header('Cửa hàng')}
        ${cabinet([
          halls.length ? panel({ title: 'Dùng cho mọi trò', body: `<div class="pg-shelf">${halls.map((g) => boxItem({ img: hallArt, name: 'Thẻ hồ sơ', big: true, sub: `${g.live} nền cho thẻ hiện khi rê chuột vào ảnh của bạn`, cta: 'Vào xem →', on: { 'data-sp': 'game', 'data-id': g.gameId } })).join('')}</div>` }) : '',
          shelf('Đang bán', selling, (g) => ({ big: true, sub: `${g.shop.live} món: bàn, nhân vật, lưng bài và khung ghế`, cta: 'Vào xem →' })),
          shelf('Sắp mở', waiting, (g) => (g.shop?.soon ? { sub: `${g.shop.soon} món sắp bán`, cta: 'Xem trước →' } : {})),
        ])}
      </div>`;
  }

  function renderGame() {
    const cat = catalog();
    const cats = (cat.meta.categories || []).filter((c) => cat.items.some((x) => c.slots.includes(x.slot)));
    const active = cats.find((c) => c.id === ui.cat) || cats[0];
    return `
      <div class="hub-page-shell pg sp-page">
        ${header(cat.gameNameVi, true)}
        ${cats.length > 1 ? `<nav class="sp-tabs" role="tablist" aria-label="Loại skin">
          ${cats.map((c) => `<button type="button" role="tab" aria-selected="${c === active}" class="${c === active ? 'is-on' : ''}" data-sp="cat" data-id="${esc(c.id)}">${esc(c.labelVi)}</button>`).join('')}
        </nav>` : ''}
        ${cabinet((active?.slots || []).map((slot) => {
          const items = cat.items.filter((x) => x.slot === slot);
          const info = cat.meta.slots[slot] || {};
          return items.length ? panel({
            title: info.labelVi || slot,
            count: items.length,
            unit: 'món',
            body: `<p class="pg-hint">${esc(info.descriptionVi || '')}</p><div class="sp-grid is-${esc(slot)}">${items.map(itemCard).join('')}</div>`,
          }) : '';
        }))}
      </div>`;
  }

  /** Nút của một món: mỗi trạng thái chỉ có một việc để làm. */
  function itemActions(item) {
    const act = (name, id, label, kind = 'is-main', off = false) => `<button type="button" class="pg-btn ${kind}" data-sp="${name}" data-id="${esc(id)}" ${off || ui.busy ? 'disabled' : ''}>${label}</button>`;
    if (isOn(item)) return item.isDefault ? '<span class="sp-note">Đây là món mặc định đang dùng.</span>' : act('take-off', item.id, 'Bỏ dùng', '');
    if (owns(item)) return act('wear', item.id, 'Dùng');
    if (item.status === 'soon') return '<span class="sp-note">Món này sắp mở bán.</span>';
    if (isGuest()) return act('login', '', 'Đăng nhập để mua');
    const w = walletOf();
    return ['gold', 'gem'].filter((c) => item.price[c]).map((c) => {
      const unit = c === 'gold' ? 'xu' : 'kim cương';
      const lack = item.price[c] - w[c];
      if (lack > 0) return act('buy', `${c}|${item.id}`, `Thiếu ${vnd(lack)} ${unit}`, '', true);
      const sure = ui.confirm === `${c}|${item.id}`;
      return act('buy', `${c}|${item.id}`, sure ? `Chắc chắn mua ${vnd(item.price[c])} ${unit}?` : `Mua ${vnd(item.price[c])} ${unit}`, sure ? 'is-main is-sure' : 'is-main');
    }).join('');
  }

  function renderItem() {
    const item = state.skinIndex[ui.itemId];
    if (!item || state.nav !== 'shop') return '';
    const r = rarity(item);
    const who = item.slot === 'mini_profile' ? 'Hiện ở thẻ hồ sơ của bạn. Người khác thấy khi mở thẻ của bạn trong phòng chờ.' : item.slot === 'character' ? `Hiện khi bạn cầm ${captainLabel(item.characterId)}. Cả bàn đều thấy.` : ['seat_frame', 'hp_icon'].includes(item.slot) ? 'Cả bàn đều thấy trên ghế của bạn.' : 'Chỉ đổi trên màn hình của bạn.';
    return `
      <div class="tb-modal-bg" data-sp-backdrop>
        <div class="tb-create-modal sp-detail" role="dialog" aria-modal="true" aria-label="${esc(item.nameVi)}" style="--rar:${esc(r.color)}">
          <button type="button" class="tb-modal-x" data-sp="close" aria-label="Đóng">×</button>
          <div class="sp-stage is-${esc(item.slot)}">${preview(item)}</div>
          <div class="sp-detail-text">
            <small>${esc(r.labelVi)}</small>
            <h3>${esc(item.nameVi)}</h3>
            <p>${esc(item.descriptionVi || '')}</p>
            <p class="sp-note">${esc(who)}</p>
          </div>
          <div class="sp-acts">${itemActions(item)}</div>
        </div>
      </div>`;
  }

  const renderPage = () => (ui.game && catalog() ? renderGame() : renderHome());

  /** Vài món bán chạy cho trang của một game. */
  function renderShelf(gameId) {
    const slug = slugOf(gameId);
    const items = (state.shopCatalogs[slug]?.items || []).filter((x) => !x.isDefault);
    const pick = ['character', 'table', 'card_back', 'seat_frame'].map((slot) => items.filter((x) => x.slot === slot).at(-1)).filter(Boolean).slice(0, 3);
    if (!pick.length) return '<p class="fr-empty">Game này chưa có skin.</p>';
    return `
      <div class="sp-grid is-mini">${pick.map((x) => { const keep = ui.game; ui.game = slug; const html = itemCard(x); ui.game = keep; return html; }).join('')}</div>
      <button type="button" class="tb-btn-gold tb-game-shop-cta" data-sp="game" data-id="${esc(slug)}">${icons.chest}<span>Vào cửa hàng</span></button>`;
  }

  async function send(path, body) {
    if (ui.busy) return null;
    ui.busy = true;
    try {
      const res = await api(path, { method: 'POST', body: JSON.stringify(body) }).catch(() => ({ ok: false, error: 'Mất kết nối, bạn thử lại nhé.' }));
      if (!res.ok) { notify(res.error || 'Chưa làm được, bạn thử lại nhé.'); return null; }
      return res;
    } finally { ui.busy = false; }
  }

  async function equip(item, skinId, message) {
    if (isGuest()) return openAuth();
    const res = await send('/api/shop/equip', { gameId: item.gameId, slot: equipKey(item), skinId });
    if (res) {
      state.shopLoadout = { ...state.shopLoadout, equipped: { ...state.shopLoadout.equipped, [res.gameId]: res.equipped } };
      sfx?.('ui_click');
      notify(message);
    }
    rerender();
  }

  const actions = {
    home: () => { ui.game = null; render(); },
    game: (id) => { state.nav = 'shop'; ui.game = id; ui.cat = null; ui.itemId = null; render(); window.scrollTo(0, 0); },
    cat: (id) => { ui.cat = id; render(); },
    item: (id) => {
      const item = state.skinIndex[id];
      if (!item) return;
      Object.assign(ui, { game: item.gameId, itemId: id, confirm: null });
      if (state.nav !== 'shop') { state.nav = 'shop'; ui.cat = catalog().meta.categories.find((c) => c.slots.includes(item.slot))?.id || null; }
      render();
    },
    close: () => { ui.itemId = null; ui.confirm = null; render(); },
    login: () => openAuth(),
    wear: (id) => { const item = state.skinIndex[id]; return equip(item, item.isDefault ? null : id, `Đang dùng ${item.nameVi}.`); },
    'take-off': (id) => equip(state.skinIndex[id], null, 'Đã quay về mặc định.'),
    buy: async (key) => {
      if (ui.confirm !== key) { ui.confirm = key; return render(); }
      ui.confirm = null;
      const [currency, skinId] = key.split('|');
      const res = await send('/api/shop/purchase', { skinId, currency });
      if (!res) return render();
      state.shopLoadout = { ...state.shopLoadout, wallet: res.wallet, inventory: res.inventory };
      if (state.account?.user) state.account.user.coins = res.wallet.gold;
      await equip(res.item, skinId, `Đã mua và mặc ${res.item.nameVi}.`);
    },
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-nav="shop"]')) Object.assign(ui, { game: null, itemId: null });
  }, true);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sp]');
    if (el) return void actions[el.dataset.sp]?.(el.dataset.id);
    if (e.target.matches('[data-sp-backdrop]')) actions.close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.itemId) actions.close(); });

  return { load, renderPage, renderItem, renderShelf, dressTable, seatLook, openGame: (id) => actions.game(slugOf(id)), viewKey: () => `${ui.game || ''}:${ui.cat || ''}` };
}
