/**
 * Kệ trò chơi dùng chung của sảnh và màn Xếp hạng: chọn hộp nào thì cả màn nói về trò đó.
 *
 * Trò mới tự lên kệ khi có games/<slug>/game.config.json (tên, câu giới thiệu, số người, `accentColor`) và ảnh hộp.
 * Tranh sân khấu lấy từ băng rôn `game_spotlight` của trò trong banners.json; chưa có thì dùng màu của trò.
 */
import { Assets } from '../assets-registry.js?v=20270128a';
import { getLocale } from '../i18n/i18n.js?v=20270128a';
import { delegate, esc, pill } from './page-kit.js?v=20270128a';

const LOCAL = 'tb_hub_game';

export function createGames({ state, render, sfx, box, flatBox }) {
  let chosen = localStorage.getItem(LOCAL);
  const isPlaque = (g) => g.category === 'party' || /plaque_/.test(flatBox(g.id));
  /** Trò chơi được đứng trước, rồi các hộp, rồi các bảng gỗ. */
  const list = () => [...(state.games || [])].sort((a, b) => Number(b.isPlayable) - Number(a.isPlayable) || Number(isPlaque(a)) - Number(isPlaque(b)));
  const get = (id) => (state.games || []).find((g) => g.id === id) || null;
  const nameOf = (id) => get(id)?.name || 'Trò chơi';
  const spotlight = (id) => (state.hubBanners || []).find((s) => s.type === 'game_spotlight' && s.gameId === id) || null;
  /** Chưa chọn lần nào thì lấy trò Studio đang ưu tiên, sau đó là trò đầu kệ. */
  const current = () => get(chosen) || get((state.hubBanners || []).find((s) => s.type === 'game_spotlight')?.gameId) || list()[0] || null;
  const listeners = [];

  delegate('gm', {
    pick: (el) => {
      if (el.dataset.id === current()?.id) return;
      chosen = el.dataset.id;
      localStorage.setItem(LOCAL, chosen);
      sfx('ui_tap');
      render();
      listeners.forEach((fn) => fn(chosen));
    },
  });

  // Mở trang của một trò thì sảnh cũng chuyển sang trò đó.
  document.addEventListener('click', (e) => {
    const id = e.target.closest?.('.gc [data-open-game]')?.dataset.openGame;
    if (id) { chosen = id; localStorage.setItem(LOCAL, id); }
  });

  // Chuột kéo ngang được kệ. Kéo xong thì cú thả tay không tính là bấm chọn hộp.
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const el = e.pointerType === 'mouse' && e.button === 0 && e.target.closest?.('.gm-shelf, .gc-row');
    drag = el ? { el, x: e.clientX, left: el.scrollLeft, moved: false } : null;
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || !(e.buttons & 1)) return;
    drag.moved ||= Math.abs(e.clientX - drag.x) > 5;
    if (drag.moved) drag.el.scrollLeft = drag.left - (e.clientX - drag.x);
  });
  document.addEventListener('click', (e) => { if (drag?.moved && e.target.closest?.('.gm-shelf, .gc-row')) { e.stopPropagation(); e.preventDefault(); } drag = null; }, true);

  const shelf = () => {
    const now = current()?.id;
    return `<div class="gm-shelf" role="group" aria-label="Chọn trò chơi">${list().map((g) => `
      <button type="button" class="${g.isPlayable ? '' : 'is-soon'}" data-gm="pick" data-id="${esc(g.id)}" aria-pressed="${g.id === now}">
        <img src="${esc(flatBox(g.id))}" alt="" draggable="false" loading="lazy" decoding="async" /><span>${esc(g.name)}</span><small>${g.isPlayable ? 'Chơi được' : 'Sắp có'}</small>
      </button>`).join('')}</div>`;
  };

  const wordmark = (key, text, cls) => {
    const src = Assets.wordmark(key, getLocale());
    return src ? `<img class="${cls}" src="${src}" alt="${esc(text)}" decoding="async" />` : `<span class="pg-carve">${esc(text)}</span>`;
  };
  /** Ảnh hộp có quầng sáng theo màu của trò và một vệt sáng quét qua khi rê chuột vào. Vệt sáng cắt đúng theo hình hộp. */
  const glowArt = (src) => `<span class="gc-art" style="--box:url('${esc(src)}')"><img src="${esc(src)}" alt="" draggable="false" loading="lazy" decoding="async" /></span>`;
  /** Một tầng tủ: bảng tên khắc, thẻ đếm, đồ đứng trên thanh kệ. */
  const tier = ({ key, text, unit, items, img, cls = '' }) => (items.length ? `
    <section class="gc-tier ${cls}">
      <h3>${wordmark(key, text, 'gc-name')}${pill(items.length, unit)}</h3>
      <div class="gc-row">${items.map((g) => `
        <button type="button" class="${g.isPlayable ? 'is-open' : ''}" data-open-game="${esc(g.id)}" title="${esc(g.tagline || g.name)}" style="${tint(g)}">
          ${glowArt(img(g.id))}<b>${esc(g.name)}</b><small>${g.isPlayable ? 'Vào game' : size(g)}</small>
        </button>`).join('')}</div>
      <i class="gc-beam" aria-hidden="true"></i>
    </section>` : '');
  /** Tủ của Tụ Bàn: hộp board game một tầng, trò giải trí và cờ bàn một tầng. Trò mới tự vào đúng tầng theo ảnh của nó. */
  const cupboard = () => {
    const all = list();
    return `
      <section class="gc" aria-label="Kho game Tụ Bàn">
        <h2>${wordmark('kho-game', 'Kho game Tụ Bàn', 'gc-title')}${pill(all.length, 'trò chơi')}</h2>
        <div class="pg-cab">
          ${tier({ key: 'tu-hop', text: 'Tủ hộp board game', unit: 'hộp', items: all.filter((g) => !isPlaque(g)), img: box })}
          ${tier({ key: 'goc-giai-tri', text: 'Góc giải trí & cờ bàn', unit: 'trò chơi', items: all.filter(isPlaque), img: flatBox, cls: 'is-plaques' })}
        </div>
      </section>`;
  };
  /** Màu của trò đang chọn, đặt ở thẻ bao ngoài cùng của màn. */
  const tint = (g = current()) => (g?.accentColor ? `--game:${esc(g.accentColor)}` : '');

  /** Mới vào màn: kéo kệ tới trò đang chọn. */
  function reveal() {
    const el = document.querySelector('.gm-shelf');
    const at = el?.querySelector('[aria-pressed="true"]');
    if (at) el.scrollLeft = at.offsetLeft - (el.clientWidth - at.offsetWidth) / 2;
  }

  const size = (g) => (g.minPlayers === g.maxPlayers ? `${g.minPlayers} người` : `${g.minPlayers} đến ${g.maxPlayers} người`);

  return { reveal, size, glowArt, list, get, nameOf, spotlight, current, shelf, cupboard, tint, box, flatBox, onPick: (fn) => listeners.push(fn) };
}
