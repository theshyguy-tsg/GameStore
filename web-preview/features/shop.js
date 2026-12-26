/**
 * Cửa hàng: ba thẻ Sự kiện, Dùng chung, Theo trò. Một món mở ra trong khung xem riêng.
 *
 * Mọi thứ hiện ra đều đọc từ danh mục máy chủ gửi (`/api/shop/catalog`), kể cả tên các mục. Sự kiện và món mới: `/api/shop/front`
 * (shared/data/hub/shopfront.json). Studio đổi danh mục thì máy chủ báo `shop_updated` và trang này tự tải lại.
 * Skin đang mặc nằm ở `state.shopLoadout.equipped[game]`; skin nhân vật có một ô riêng cho mỗi thuyền trưởng.
 * Kiểu dáng: themes/shop.css, một bộ họa tiết chung cho mọi trò nên không dùng gỗ hay hình của riêng trò nào.
 * Thêm một thẻ (ví dụ rương quà): một dòng trong TABS và một hàm vẽ trong `pages`.
 */
import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';
import { createGachaPage } from './gacha.js?v=20270131w';
import { createVip } from './vip.js?v=20270131w';
import { createSeason } from './season.js?v=20270131w';
import { applyGameSkins, clearActiveSkins } from '../themes/skin-engine.js?v=20270131w';

const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
const slugOf = (gameId) => String(gameId || '').replace(/_/g, '-');
const equipKey = (item) => (item.slot === 'character' ? `character:${item.characterId}` : item.slot);
/** Những loại hiện theo từng người chơi. Không áp lên cả trang, nếu không đồ của mình sẽ mặc lên người khác. */
const HALL = 'tu-ban'; // cửa hàng không thuộc trò nào
const TABS = [['event', 'Sự kiện'], ['gacha', 'Quay quà'], ['common', 'Dùng chung'], ['game', 'Theo trò']];
const PER_PLAYER = new Set(['character', 'seat_frame', 'hp_icon']);

export function createShop({ state, api, esc, notify, render, rerender, walletOf, icons, gameBox, menuIcon, versioned, isGuest, openAuth, sfx, stage = null, previews, captainLabel, onLoad = () => {}, onWear = () => {}, wearing = () => undefined, afterRender = () => {} }) {
  const ui = { tab: 'event', game: null, cat: null, mine: false, pfilter: 'all', itemId: null, confirm: null, busy: false, whole: false, more: false };
  let appliedSig = '';
  state.shopCatalogs = {};
  state.shopGames = [];
  state.skinIndex = {};
  let front = { events: [], fresh: [] };
  state.assetVersion = ASSET_VERSION;
  const itemOf = (id) => state.skinIndex[id];
  /** Hình nhỏ đại diện một món, dùng cho danh sách và lá bài quay thưởng. */
  const pictureOf = (item) => versioned(item.previewImage);
  /** Máy chủ vừa đổi ví và tủ đồ (quay thưởng, quà mùa lễ, mua gói). */
  function onWallet(res) {
    state.shopLoadout = { ...state.shopLoadout, wallet: res.wallet, inventory: res.inventory || state.shopLoadout?.inventory || [] };
    if (state.account?.user && res.wallet) state.account.user.coins = res.wallet.gold;
  }
  const gacha = createGachaPage({ state, api, esc, notify, render: () => render(), walletOf, icons, isGuest, openAuth, sfx, itemOf, pictureOf, onWallet });
  const vip = createVip({ state, api, esc, notify, render: () => render(), icons, isGuest, openAuth, sfx, onWallet, itemsOf: () => state.shopCatalogs[HALL]?.items || [], preview: (x) => preview(x) });
  const season = createSeason({ api, esc, notify, render: () => render(), icons, isGuest, openAuth, sfx, itemOf, pictureOf, onWallet });

  async function load() {
    const [{ games = [] }, news] = await Promise.all([api('/api/shop/games').catch(() => ({})), api('/api/shop/front').catch(() => ({}))]);
    front = { events: news.events || [], fresh: news.fresh || [] };
    vip.load().then(() => render());
    gacha.load().then((now) => { season.set(now); if (state.nav === 'shop') render(); });
    const packs = await Promise.all(games.map((g) => api(`/api/shop/catalog?game=${encodeURIComponent(g.gameId)}`).catch(() => ({}))));
    state.shopGames = games;
    state.shopCatalogs = Object.fromEntries(packs.filter((p) => p.ok).map((p) => [p.catalog.gameId, p.catalog]));
    state.skinIndex = Object.fromEntries(Object.values(state.shopCatalogs).flatMap((c) => c.items).map((x) => [x.id, x]));
    appliedSig = '';
    onLoad(state.shopCatalogs);
  }

  const catalog = () => state.shopCatalogs[ui.game];
  const equipped = (game) => state.shopLoadout?.equipped?.[game] || {};
  const owns = (item) => item.isDefault || item.free || (item.vip && vip.level() >= item.vip) || (state.shopLoadout?.inventory || []).includes(item.id);
  const isOn = (item) => {
    const cur = wearing(item) ?? equipped(item.gameId)[equipKey(item)];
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
  const rarity = (item) => state.shopCatalogs[item.gameId]?.meta?.rarities?.[item.rarity] || { labelVi: '', color: '#9aa6be' };
  const priceTags = (item) => ['gold', 'gem'].filter((c) => item.price[c]).map((c) => `<span class="sp-price">${c === 'gold' ? icons.coin : icons.gem}${vnd(item.price[c])}</span>`).join('');

  function stateTag(item) {
    if (isOn(item)) return '<span class="sp-tag is-on">Đang dùng</span>';
    if (item.vip) return `<span class="sp-tag is-own">Quà VIP ${item.vip}</span>`;
    if (owns(item)) return `<span class="sp-tag is-own">${item.free || item.isDefault ? 'Miễn phí' : 'Đã có'}</span>`;
    if (item.over) return '<span class="sp-tag">Hết mùa</span>';
    if (item.status === 'soon') return '<span class="sp-tag">Sắp bán</span>';
    return priceTags(item);
  }

  const itemCard = (item) => `
    <button type="button" class="sp-item is-${esc(item.slot)} ${isOn(item) ? 'is-on' : ''}" data-sp="item" data-id="${esc(item.id)}" data-rarity="${esc(item.rarity)}" style="--rar:${esc(rarity(item).color)}">
      <span class="sp-show">${preview(item)}</span>
      <span class="sp-item-name">${esc(item.nameVi)}</span>
      <span class="sp-item-foot">${stateTag(item)}</span>
    </button>`;

  const catsOf = (cat) => (cat?.meta?.categories || []).filter((c) => cat.items.some((x) => c.slots.includes(x.slot)));
  const slotName = (item) => state.shopCatalogs[item.gameId]?.meta?.slots?.[item.slot]?.labelVi || '';
  const find = (ids) => ids.map((id) => state.skinIndex[id]).filter(Boolean);
  const countOf = (slug) => (state.shopCatalogs[slug]?.items || []).filter((x) => !x.isDefault).length;
  const section = ({ title, note = '', body, cls = '' }) => `<section class="sp-sec ${cls}"><header><h3>${esc(title)}</h3>${note ? `<p>${esc(note)}</p>` : ''}</header>${body}</section>`;
  const strip = (items) => `<div class="sp-strip" data-keep-scroll="${esc(items[0]?.id || '')}">${items.map(itemCard).join('')}</div>`;

  /* ---------- Gói: một bộ họa tiết đồng bộ ---------- */
  const packs = () => state.shopCatalogs[HALL]?.packs || [];
  const packOf = (item) => packs().find((p) => p.items.includes(item.id));
  /** Giá gói với người này: chỉ tính món chưa có. Máy chủ tính lại y hệt lúc mua. */
  function packPrice(pack) {
    const rest = find(pack.items).filter((x) => x.status === 'live' && !owns(x));
    const full = rest.reduce((n, x) => n + x.price.gold, 0);
    const gold = Math.round((full * (100 - (rest.length > 1 ? pack.off : 0))) / 1000) * 10;
    return { rest, full, gold, gem: Math.round(gold / 20) }; // 20 xu bằng 1 kim cương, như máy chủ (GOLD_PER_GEM)
  }
  const until = (d) => (d ? `Tới hết ${Number(d.slice(8))}/${Number(d.slice(5, 7))}` : '');
  function packCard(pack) {
    const items = find(pack.items); const { rest, full, gold } = packPrice(pack);
    const haveCount = items.filter((x) => owns(x)).length;
    const by = (slot) => items.find((x) => x.slot === slot);
    const badge = rest.length && gold < full ? `<span class="sp-pack-off">-${pack.off}%</span>` : !rest.length ? '<span class="sp-pack-done">Đủ bộ</span>' : '';
    const prog = haveCount && rest.length ? `<span class="sp-pack-prog">${haveCount}/${items.length}</span>` : '';
    return `
      <button type="button" class="sp-pack is-${esc(pack.tone)} ${!rest.length ? 'is-done' : ''}" data-sp="item" data-id="${esc(pack.items[0])}" data-whole="1" style="--cover:url('${esc(pictureOf(by('profile_cover')))}')">
        <span class="sp-pack-art">${preview(by('avatar_frame'))}</span>
        ${badge || prog ? `<span class="sp-pack-badges">${prog}${badge}</span>` : ''}
        <span class="sp-pack-text"><b>${esc(pack.nameVi)}</b><small>${items.length} món đồng bộ${pack.until ? ` · ${until(pack.until)}` : ''}</small><em>${rest.length ? `${icons.coin}${vnd(gold)}${gold < full ? `<s>${vnd(full)}</s>` : ''}` : 'Đã sở hữu đủ bộ'}</em></span>
      </button>`;
  }

  /** Đầu trang: tên, ví, và thanh ba thẻ đi theo khi cuộn. */
  function header() {
    const w = gacha.held() || walletOf();
    return `
      <header class="sp-head">
        <button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">${menuIcon}</button>
        <h2>Cửa hàng</h2>
        <span class="sp-wallet"><span title="Xu vàng">${icons.coin}${vnd(w.gold)}</span><button type="button" data-sp="vip" title="VIP và nạp kim cương" aria-label="${vnd(w.gem)} kim cương, mở VIP và nạp">${icons.gem}${vnd(w.gem)}<i aria-hidden="true">+</i></button></span>
      </header>
      <nav class="sp-tabs ${TABS.some(([id]) => id === ui.tab) ? '' : 'is-off'}" role="tablist" aria-label="Các phần của cửa hàng" style="--at:${TABS.findIndex(([id]) => id === ui.tab)}">
        ${TABS.map(([id, name]) => `<button type="button" role="tab" aria-selected="${ui.tab === id}" data-sp="tab" data-id="${id}">${name}</button>`).join('')}
      </nav>`;
  }

  /** Tấm sự kiện: lời giới thiệu bên trái, ba món xòe như quạt bên phải. */
  function eventCard(e) {
    const items = find(e.items).slice(0, 3);
    return `
      <article class="sp-event is-${esc(e.tone)}">
        <div class="sp-event-text"><small>${esc(e.kicker)}</small><h3>${esc(e.title)}</h3><p>${esc(e.note)}</p><button type="button" class="sp-btn is-main" data-sp="event" data-id="${esc(e.id)}">Xem bộ này</button></div>
        <div class="sp-fan" data-n="${items.length}">${items.map((x) => `<button type="button" class="is-${esc(x.slot)}" data-sp="item" data-id="${esc(x.id)}" aria-label="${esc(x.nameVi)}">${preview(x)}<span>${esc(x.nameVi)}</span></button>`).join('')}</div>
      </article>`;
  }

  let soon = 0;
  function later() { if (soon) return; soon = setTimeout(() => { (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => { soon = 0; ui.more = true; if (state.nav === 'shop') render(); }, { timeout: 700 }); }, 180); }
  function renderEvents() {
    const events = front.events.filter((e) => find(e.items).length && !(season.packId() && e.id === 'dem_noel'));
    const fresh = find(front.fresh).filter((x) => !owns(x));
    const { gold } = walletOf();
    const fits = Object.values(state.skinIndex).filter((x) => !owns(x) && x.status === 'live' && x.price.gold && x.price.gold <= gold && !front.fresh.includes(x.id)).sort((a, b) => b.price.gold - a.price.gold).slice(0, 10);
    const doors = [
      ...catsOf(state.shopCatalogs[HALL]).map((c) => ({ game: HALL, cat: c.id, name: c.labelVi, note: c.descriptionVi, item: state.shopCatalogs[HALL].items.filter((x) => c.slots.includes(x.slot) && !x.isDefault).at(-1) })),
      ...gamesOnSale().map((g) => ({ game: g.slug, name: g.name, note: `${countOf(g.slug)} món riêng của trò`, box: gameBox(g.id) })),
    ];
    const allPacks = packs().filter((p) => p.id !== season.packId());
    const shownPacks = allPacks.filter((p) => {
      if (ui.pfilter === 'need') return packPrice(p).rest.length > 0;
      if (ui.pfilter === 'done') return packPrice(p).rest.length === 0;
      return true;
    });
    const packBar = allPacks.length > 6 ? `<div class="sp-pbar" role="tablist" aria-label="Lọc gói họa tiết">${[['all', `Tất cả (${allPacks.length})`], ['need', 'Chưa đủ bộ'], ['done', 'Đã đủ bộ']].map(([k, lb]) => `<button type="button" role="tab" aria-selected="${ui.pfilter === k}" data-sp="pfilter" data-id="${k}">${lb}</button>`).join('')}</div>` : '';
    // Vừa bước vào thì vẽ phần đầu cho hiện ngay, các kệ phía dưới vẽ sau một nhịp: điện thoại không bị khựng
    if (!ui.more) later();
    return `
      ${season.render(packs().find((p) => p.id === season.packId()), { find, owns, preview, packPrice, vnd })}
      ${allPacks.length ? section({ title: 'Gói họa tiết', note: 'Mua cả bộ đồng bộ rẻ hơn tới 20%. Món nào đã có tự động trừ tiền.', body: `${packBar}${shownPacks.length ? `<div class="sp-packs">${shownPacks.map(packCard).join('')}</div>` : '<p class="sp-none">Chưa có gói nào ở mục này.</p>'}` }) : ''}
${ui.more ? `
      ${vip.band()}
      ${events.length ? `<div class="sp-events" data-keep-scroll="sp-events">${events.map(eventCard).join('')}</div>` : ''}
      ${fresh.length ? section({ title: 'Mới lên kệ', body: strip(fresh) }) : ''}
      ${fits.length ? section({ title: 'Vừa túi xu của bạn', note: `Bạn đang có ${vnd(gold)} xu.`, body: strip(fits) }) : ''}
      ${section({ title: 'Đi thẳng tới kệ', body: `<div class="sp-doors">${doors.map((d) => `<button type="button" class="sp-door" data-sp="game" data-id="${esc(d.game)}" ${d.cat ? `data-cat="${esc(d.cat)}"` : ''}><span class="sp-door-art ${d.box ? 'is-box' : ''}">${d.box ? `<img src="${esc(d.box)}" alt="" />` : d.item ? preview(d.item) : ''}</span><span><b>${esc(d.name)}</b><small>${esc(d.note)}</small></span></button>`).join('')}</div>` })}` : '<div class="sp-soon" aria-hidden="true"></div>'}`;
  }

  const gamesOnSale = () => { const live = new Map(state.shopGames.map((g) => [g.gameId, g])); return (state.games || []).map((g) => ({ ...g, slug: slugOf(g.id), shop: live.get(slugOf(g.id)) })).filter((g) => g.shop?.live); };

  /** Các kệ của một cửa hàng: hàng nút chọn loại, công tắc chỉ xem đồ đã có, rồi từng kệ. */
  function renderShelves() {
    const cat = catalog();
    if (!cat) return '<p class="sp-none">Kệ này chưa mở.</p>';
    const cats = catsOf(cat);
    const active = cats.find((c) => c.id === ui.cat) || cats[0];
    const seen = (x) => !ui.mine || owns(x);
    const shelves = (active?.slots || []).map((slot) => {
      const items = cat.items.filter((x) => x.slot === slot && seen(x));
      const info = cat.meta.slots[slot] || {};
      return items.length ? section({ title: info.labelVi || slot, note: info.descriptionVi || '', body: `<div class="sp-grid is-${esc(slot)}">${items.map(itemCard).join('')}</div>` }) : '';
    }).join('');
    return `
      <div class="sp-bar">
        <div class="sp-chips" role="tablist" aria-label="Loại đồ" data-keep-scroll="sp-chips">${cats.map((c) => `<button type="button" role="tab" aria-selected="${c === active}" data-sp="cat" data-id="${esc(c.id)}">${esc(c.labelVi)}</button>`).join('')}</div>
        <button type="button" class="sp-mine" data-sp="mine" aria-pressed="${ui.mine}">Đồ của tôi</button>
      </div>
      ${shelves || '<p class="sp-none">Bạn chưa có món nào ở kệ này.</p>'}`;
  }

  function renderGames() {
    const list = gamesOnSale();
    return `
      ${list.length > 1 ? `<div class="sp-games" role="radiogroup" aria-label="Chọn trò">${list.map((g) => `<button type="button" role="radio" aria-checked="${g.slug === ui.game}" data-sp="game" data-id="${esc(g.slug)}"><img src="${esc(gameBox(g.id))}" alt="" /><span><b>${esc(g.name)}</b><small>${countOf(g.slug)} món</small></span></button>`).join('')}</div>`
    : list.map((g) => `<div class="sp-games is-one"><img src="${esc(gameBox(g.id))}" alt="" /><span><b>${esc(g.name)}</b><small>${countOf(g.slug)} món chỉ dùng trong trò này. Trò khác mở kệ thì sẽ hiện thêm ở đây.</small></span></div>`).join('')}
      ${renderShelves()}`;
  }

  /** Nút của một món: mỗi trạng thái chỉ có một việc để làm. */
  function itemActions(item) {
    const act = (name, id, label, kind = 'is-main', off = false) => `<button type="button" class="sp-btn ${kind}" data-sp="${name}" data-id="${esc(id)}" ${off || ui.busy ? 'disabled' : ''}>${label}</button>`;
    if (isOn(item)) return item.isDefault ? '<span class="sp-note">Đây là món mặc định đang dùng.</span>' : act('take-off', item.id, 'Bỏ dùng', '');
    if (owns(item)) return act('wear', item.id, 'Dùng');
    if (item.vip) return act('vip', '', `Quà của VIP ${item.vip}, xem VIP`);
    if (item.over) return '<span class="sp-note">Món này chỉ bán trong mùa lễ, hẹn bạn mùa sau.</span>';
    if (item.status === 'soon') return '<span class="sp-note">Món này sắp mở bán.</span>';
    if (isGuest()) return act('login', '', 'Đăng nhập để mua');
    return payRow('buy', item.id, item.price);
  }
  /** Trả tiền: mỗi loại tiền một nút, chỉ có hình đồng tiền và con số. Bấm xong đổi thành một nút xác nhận, tránh lỡ tay. */
  function payRow(name, id, price) {
    const w = walletOf(); const coin = (c) => (c === 'gem' ? icons.gem : icons.coin); const unit = (c) => (c === 'gem' ? 'kim cương' : 'xu');
    const asked = ui.confirm?.endsWith(`|${id}`) ? ui.confirm.split('|')[0] : '';
    if (asked) return `<div class="sp-pay is-ask"><button type="button" class="sp-btn" data-sp="cancel">Thôi</button><button type="button" class="sp-btn is-main is-sure" data-sp="${name}" data-id="${esc(ui.confirm)}" ${ui.busy ? 'disabled' : ''}>Xác nhận ${coin(asked)}${vnd(price[asked])}</button></div>`;
    return `<div class="sp-pay">${['gold', 'gem'].filter((c) => price[c]).map((c, i) => { const lack = price[c] - w[c]; return `<button type="button" class="sp-btn ${i ? '' : 'is-main'}" data-sp="${name}" data-id="${esc(`${c}|${id}`)}" ${lack > 0 || ui.busy ? 'disabled' : ''} aria-label="Mua ${vnd(price[c])} ${unit(c)}${lack > 0 ? `, còn thiếu ${vnd(lack)}` : ''}">${coin(c)}<b>${vnd(price[c])}</b>${lack > 0 ? `<small>thiếu ${vnd(lack)}</small>` : ''}</button>`; }).join('')}</div>`;
  }

  /** Khung xem thử hai bên: trái là món và giá, phải là chính bạn đang mặc nó (thẻ hồ sơ, hàng ghế phòng chờ, tin nhắn). */
  function renderTryOn(item) {
    const pack = packOf(item); const r = rarity(item); const items = pack ? find(pack.items) : [item]; const slot = state.shopCatalogs[HALL].meta.slots[item.slot];
    const wear = Object.fromEntries((ui.whole ? items : [item]).map((x) => [x.slot, x.id]));
    const cover = pack && pictureOf(items.find((x) => x.slot === 'profile_cover'));
    const price = pack && packPrice(pack); const all = Boolean(pack && ui.whole);
    const canPack = pack && price.rest.length > 0 && !(price.rest.length === 1 && price.rest[0] === item) && !isGuest();
    const pay = !all ? itemActions(item) : canPack ? payRow('pack', pack.id, price) : price.rest.length ? itemActions(item) : '<span class="sp-note">Bạn đã có đủ bộ này.</span>';
    const aim = (id, on, label, note = '') => `<button type="button" role="radio" aria-checked="${on}" data-sp="aim" data-id="${id}">${label}${note ? `<em>${note}</em>` : ''}</button>`;
    const stageLabel = all ? `Thử trọn bộ ${items.length} món · ${pack.nameVi}` : `Đang thử: ${slot?.labelVi || item.nameVi}`;
    return `
      <div class="tb-modal-bg sp-over" data-sp-backdrop>
        <div class="sp-detail is-try is-${esc(pack?.tone || 'sapphire')}" role="dialog" aria-modal="true" aria-label="${esc(item.nameVi)}" style="--rar:${esc(r.color)}">
          <button type="button" class="tb-modal-x sp-x" data-sp="close" aria-label="Đóng"></button>
          <div class="sp-live" data-key="live-${esc(all ? pack.id : item.id)}" style="${cover ? `--cover:url('${esc(cover)}')` : ''}">${stage(wear)}<span class="sp-live-pill">${esc(stageLabel)}</span></div>
          <div class="sp-side">
            <div class="sp-big is-${esc(item.slot)}" data-key="big-${esc(item.id)}">${preview(item)}</div>
            <div class="sp-detail-text">
              <small><i>${esc(r.labelVi)}</i>${all ? `${items.length} món đồng bộ` : esc(slot?.labelVi || '')}${item.until ? `<u>${until(item.until)}</u>` : ''}</small>
              <h3>${esc(all ? pack.nameVi : item.nameVi)}</h3>
              <p>${esc(all ? pack.descriptionVi || 'Mua cả gói rẻ hơn, mua xong mặc luôn cả bộ.' : item.descriptionVi || '')}</p>
            </div>
            ${pack ? `<div class="sp-thumbs"><div role="tablist" aria-label="Các món trong gói ${esc(pack.nameVi)}">${items.map((x) => `<button type="button" role="tab" aria-selected="${all || x.id === item.id}" class="is-${esc(x.slot)} ${owns(x) ? 'is-own' : ''}" data-sp="peek" data-id="${esc(x.id)}" style="${x.cssVars?.['--vw-1'] ? `--vw-1:${esc(x.cssVars['--vw-1'])};--vw-2:${esc(x.cssVars['--vw-2'] || x.cssVars['--vw-1'])}` : ''}" title="${esc(x.nameVi)}" aria-label="${esc(x.nameVi)}">${preview(x)}</button>`).join('')}</div></div>
            <div class="sp-aim" role="radiogroup" aria-label="Mua gì">${aim('item', !all, 'Món này')}${aim('pack', all, 'Cả gói', price.gold < price.full ? `giảm ${pack.off}%` : '')}</div>` : ''}
            <p class="sp-note">${esc(all ? 'Mua xong tự động mặc đủ cả bộ lên hồ sơ và sảnh.' : slot?.whoVi || '')}</p>
            <div class="sp-acts">${pay}</div>
          </div>
        </div>
      </div>`;
  }

  function renderItem() {
    const item = state.skinIndex[ui.itemId];
    if (state.nav !== 'shop') return '';
    if (!item) return vip.renderSheet() || gacha.renderOdds();
    if (stage && item.gameId === HALL) return renderTryOn(item);
    const r = rarity(item);
    const slot = state.shopCatalogs[item.gameId]?.meta?.slots?.[item.slot];
    const who = slot?.whoVi ? slot.whoVi : item.slot === 'character' ? `Hiện khi bạn cầm ${captainLabel(item.characterId)}. Cả bàn đều thấy.` : ['seat_frame', 'hp_icon'].includes(item.slot) ? 'Cả bàn đều thấy trên ghế của bạn.' : 'Chỉ đổi trên màn hình của bạn.';
    return `
      <div class="tb-modal-bg sp-over" data-sp-backdrop>
        <div class="sp-detail" role="dialog" aria-modal="true" aria-label="${esc(item.nameVi)}" style="--rar:${esc(r.color)}">
          <button type="button" class="tb-modal-x sp-x" data-sp="close" aria-label="Đóng"></button>
          <div class="sp-stage is-${esc(item.slot)}">${preview(item)}</div>
          <div class="sp-detail-text">
            <small><i>${esc(r.labelVi)}</i>${esc(slotName(item))}</small>
            <h3>${esc(item.nameVi)}</h3>
            <p>${esc(item.descriptionVi || '')}</p>
            <p class="sp-note">${esc(who)}</p>
          </div>
          <div class="sp-acts">${itemActions(item)}</div>
        </div>
      </div>`;
  }

  const pages = { event: renderEvents, gacha: gacha.renderPage, vip: vip.renderPage, common: renderShelves, game: renderGames };
  function renderPage() {
    ui.game = ui.tab === 'common' ? HALL : ui.tab === 'game' && (!ui.game || ui.game === HALL) ? gamesOnSale()[0]?.slug || null : ui.game;
    return `<div class="hub-page-shell sp-page ${ui.itemId && innerWidth <= 760 ? 'is-rest' : ''}">${header()}<div class="sp-body" data-key="sp-${ui.tab}">${pages[ui.tab]()}</div></div>`;
  }

  /** Vài món bán chạy cho trang của một game. */
  function renderShelf(gameId) {
    const slug = slugOf(gameId);
    const items = (state.shopCatalogs[slug]?.items || []).filter((x) => !x.isDefault);
    const pick = ['character', 'table', 'card_back', 'seat_frame'].map((slot) => items.filter((x) => x.slot === slot).at(-1)).filter(Boolean).slice(0, 3);
    if (!pick.length) return '<p class="fr-empty">Game này chưa có skin.</p>';
    return `
      <div class="sp-grid is-mini">${pick.map((x) => { return itemCard(x); }).join('')}</div>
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
      if (res.look && state.account?.profile) Object.assign(state.account.profile, res.look);
      onWear(item, skinId);
      sfx?.('ui_click');
      if (message) notify(message);
    }
    rerender();
  }

  const actions = {
    tab: (id) => { Object.assign(ui, { tab: id, cat: null, mine: false }); render(); },
    game: (id, el) => { state.nav = 'shop'; Object.assign(ui, { tab: id === HALL ? 'common' : 'game', game: id, cat: el?.dataset.cat || null, mine: false, itemId: null }); render(); window.scrollTo(0, 0); },
    mine: () => { ui.mine = !ui.mine; render(); },
    pfilter: (id) => { ui.pfilter = id; render(); },
    /** Mở kệ có món đầu tiên của sự kiện. */
    event: (id) => { const item = find(front.events.find((e) => e.id === id)?.items || [])[0]; if (item) actions.game(item.gameId, { dataset: { cat: catsOf(state.shopCatalogs[item.gameId]).find((c) => c.slots.includes(item.slot))?.id } }); },
    cat: (id) => { ui.cat = id; render(); },
    item: (id, el) => {
      const item = state.skinIndex[id];
      if (!item) return undefined;
      Object.assign(ui, { itemId: id, confirm: null, whole: Boolean(el?.dataset?.whole && packOf(item)) });
      if (state.nav !== 'shop') { state.nav = 'shop'; Object.assign(ui, { tab: item.gameId === HALL ? 'common' : 'game', game: item.gameId, cat: catsOf(state.shopCatalogs[item.gameId]).find((c) => c.slots.includes(item.slot))?.id || null }); }
      render();
    },
    close: () => { ui.itemId = null; ui.confirm = null; ui.whole = false; render(); },
    /** Đổi món trong khung xem thử: giữ nguyên khung, không cuộn lại. */
    peek: (id) => { Object.assign(ui, { itemId: id, confirm: null, whole: false }); sfx?.('ui_click'); render(); },
    /** Mua món này hay cả gói: khung xem thử mặc theo đúng lựa chọn. */
    aim: (id) => { Object.assign(ui, { whole: id === 'pack', confirm: null }); sfx?.('ui_click'); render(); },
    cancel: () => { ui.confirm = null; render(); },
    vip: () => { state.nav = 'shop'; Object.assign(ui, { tab: 'vip', itemId: null, confirm: null, whole: false }); render(); window.scrollTo(0, 0); },
    pack: async (key) => {
      if (ui.confirm !== key) { ui.confirm = key; return render(); }
      ui.confirm = null;
      const [currency, id] = key.split('|');
      const res = await send('/api/shop/pack', { packId: id, currency });
      if (!res) return render();
      onWallet(res);
      const got = find(res.got);
      for (const item of find(packs().find((p) => p.id === id).items)) if (owns(item) && !isOn(item)) await equip(item, item.id, null); // mặc luôn cả bộ, kể cả món đã có từ trước
      ui.whole = true;
      notify(`Đã mua ${got.length} món và mặc lên cho bạn.`);
      return render();
    },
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
    if (e.target.closest('[data-nav="shop"]')) Object.assign(ui, { tab: 'event', game: null, itemId: null, mine: false });
  }, true);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sp]');
    if (el) return void actions[el.dataset.sp]?.(el.dataset.id, el);
    if (e.target.matches('[data-sp-backdrop]')) actions.close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.itemId) actions.close(); });

  /** Các món của một loại, để Hồ sơ và Cài đặt cho chọn cùng danh sách với cửa hàng. */
  const choices = (game, slot) => (state.shopCatalogs[game]?.items || []).filter((x) => x.slot === slot).map((x) => ({ ...x, owned: owns(x) }));

  /** Cảnh sảnh xem ngay trong khung thử, không cần phủ cả màn. */
  const trying = () => (!stage && state.nav === 'shop' && state.skinIndex[ui.itemId]?.slot === 'hall_scene' ? ui.itemId : null);
  /** Trong cửa hàng thì cảnh sảnh của mình nghỉ, chỉ bay khi đang thử một cảnh. */
  const quiet = () => state.nav === 'shop' && !trying();
  /** Mở đúng món từ màn khác; không có mã thì mở kệ Hồ sơ. */
  const openLook = (id) => (id && state.skinIndex[id] ? actions.item(id) : actions.game('tu-ban', { dataset: { cat: 'profile' } }));

  return { vipChanged: vip.changed, openVip: () => actions.vip(), load, choices, openLook, trying, quiet, equip: (id) => actions.wear(id), renderPage: () => { queueMicrotask(afterRender); return renderPage(); }, renderItem, renderShelf, dressTable, seatLook, openGame: (id) => actions.game(slugOf(id)), viewKey: () => `${ui.tab}:${ui.game || ''}:${ui.cat || ''}` };
}
