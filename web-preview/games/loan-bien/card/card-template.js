/**
 * Loạn Biển — Mẫu lá bài dùng chung (bài trên tay, chồng bỏ, soi bài, cẩm nang, Card Studio).
 * Mọi nơi cần vẽ lá bài đều gọi các hàm ở đây. Kiểu dáng nằm ở
 * themes/games/loan-bien/card.css, thông số bố cục ở card-layout.js.
 */

import { Assets } from '../../../assets-registry.js?v=20270131w';

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const SUITS = {
  hearts: { labelVi: 'Cơ', red: true, d: 'M8 14.2S2 10.3 2 5.7C2 3.5 3.6 2 5.5 2c1.2 0 2.1.6 2.5 1.5C8.4 2.6 9.3 2 10.5 2 12.4 2 14 3.5 14 5.7c0 4.6-6 8.5-6 8.5z' },
  diamonds: { labelVi: 'Rô', red: true, d: 'M8 1.5L13.6 8 8 14.5 2.4 8 8 1.5z' },
  clubs: { labelVi: 'Tép', red: false, d: 'M8 2a2.7 2.7 0 0 0-1.6 4.86A2.7 2.7 0 1 0 5.9 11.4c.58 0 1.12-.19 1.56-.51L6.4 14h3.2l-1.06-3.11c.44.32.98.51 1.56.51a2.7 2.7 0 1 0-.5-4.54A2.7 2.7 0 0 0 8 2z' },
  spades: { labelVi: 'Bích', red: false, d: 'M8 1.6S2.2 6.2 2.2 9.5c0 1.8 1.3 3 2.9 3 1 0 1.8-.45 2.35-1.15L6.4 14.3h3.2l-1.05-2.95c.55.7 1.35 1.15 2.35 1.15 1.6 0 2.9-1.2 2.9-3C13.8 6.2 8 1.6 8 1.6z' },
};

export const GROUP_LABEL = { lenh: 'LỆNH', phao: 'PHÁO', trangbi: 'TRANG BỊ', muu: 'MƯU' };

/** Nhóm khung của lá. Lá mở rộng chưa khai báo `group` thì suy ra từ `category`. */
export function cardGroup(card) {
  const declared = String(card.group || '').replace('_', '');
  if (GROUP_LABEL[declared]) return declared;
  if (card.category === 'weapon') return 'phao';
  if (card.category === 'delay') return 'muu';
  if (card.category === 'equipment' || card.border === 'gold') return 'trangbi';
  return 'lenh';
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Độ dài dòng dài nhất khi ngắt tên thành tối đa 2 dòng cân nhất. */
function twoLineLength(name) {
  const words = name.split(/\s+/);
  let best = name.length;
  for (let i = 1; i < words.length; i++) {
    best = Math.min(best, Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length));
  }
  return best;
}

/** Hệ số thu chữ để tên dài vẫn nằm gọn trong ruy-băng (1 = giữ nguyên cỡ). */
function nameFit(name) {
  const oneLine = clamp(13 / name.length, 0.5, 1);
  const small = name.length <= 11 ? 1 : clamp(10 / twoLineLength(name), 0.56, 0.88);
  return `--fit-large:${oneLine.toFixed(3)};--fit-small:${small.toFixed(3)}`;
}

const textFit = (text) => `--fit-text:${clamp(Math.sqrt(74 / Math.max(1, text.length)), 0.7, 1).toFixed(3)}`;

function suitSvg(suit) {
  const s = SUITS[suit];
  return s ? `<svg class="lbk-suit" viewBox="0 0 16 16" role="img" aria-label="${s.labelVi}"><path fill="currentColor" d="${s.d}"/></svg>` : '';
}

const RANGE_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.4"/><path d="M8 1.2V4M8 12v2.8M1.2 8H4M12 8h2.8"/></svg>';

const STAMP_SVG = `
  <svg class="lbk-stamp-svg is-notched" viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true">
    <path class="fill" d="M8 2H112Q112 7 118 7V19Q112 19 112 24H8Q8 19 2 19V7Q8 7 8 2Z"/>
    <path class="line" d="M11 5H109Q109 9 114 9V17Q109 17 109 21H11Q11 17 6 17V9Q11 9 11 5Z"/>
  </svg>
  <svg class="lbk-stamp-svg is-double" viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true">
    <rect class="fill" x="2" y="2" width="116" height="22" rx="2"/>
    <rect class="line" x="5" y="5" width="110" height="16" rx="1"/>
  </svg>`;

/**
 * Lá thường. `card` là lá thật đang chơi (có rank/suit) hoặc định nghĩa trong cards.json
 * (khi đó lấy số/chất của bản in đầu tiên). Lá mở rộng chưa có số/chất thì để trống góc.
 */
export function renderPlayCard(card) {
  const group = cardGroup(card);
  const name = card.nameVi || card.name || card.id;
  const print = card.rank ? card : (card.instances?.[0] || {});
  const range = card.range ? `<span class="lbk-range" title="Tầm bắn ${esc(card.range)}">${RANGE_SVG}${esc(card.range)}</span>` : '';
  return `
    <div class="lbk lbk-play grp-${group}">
      <div class="lbk-face" style="${nameFit(name)}">
        <div class="lbk-art" data-part="art"><img src="${Assets.lb.cardArt(card.faceId || card.id)}" alt="" draggable="false" loading="lazy" decoding="async" /></div>
        <div class="lbk-rank ${SUITS[print.suit]?.red ? 'is-red' : ''}" data-part="rank"><span>${esc(print.rank || '')}</span>${suitSvg(print.suit)}</div>
        <div class="lbk-stamp" data-part="stamp">${STAMP_SVG}<span class="lbk-stamp-label">${GROUP_LABEL[group]}</span>${range}</div>
        <div class="lbk-name" data-part="name"><span>${esc(name)}</span></div>
      </div>
    </div>`;
}

export function renderCaptainCard(captain) {
  const hp = Number(captain.maxHp || captain.hp || 4);
  const ability = captain.abilityVi || captain.ability || '';
  const plank = `<img src="${Assets.lb.hpPlank(true)}" alt="" />`;
  return `
    <div class="lbk lbk-captain" data-captain-id="${esc(captain.id)}">
      <div class="lbk-face" style="${nameFit(captain.name)};${textFit(ability)}">
        <div class="lbk-portrait" data-part="portrait"><img src="${Assets.lb.character(captain.id)}" alt="" draggable="false" loading="lazy" decoding="async" /></div>
        <div class="lbk-tag" data-part="tag" title="${hp} máu gốc">${plank.repeat(Math.min(5, hp))}<b>${hp}</b></div>
        <div class="lbk-name" data-part="name"><span>${esc(captain.name)}</span></div>
        <div class="lbk-text" data-part="text"><span>${esc(ability)}</span></div>
      </div>
    </div>`;
}

/** `role` lấy từ roleCard() trong card-content.js */
export function renderRoleCard(role) {
  return `
    <div class="lbk lbk-role">
      <div class="lbk-face" style="${nameFit(role.name)};${textFit(role.short)}">
        <div class="lbk-portrait" data-part="portrait"><img src="${Assets.lb.rolePortrait(role.id)}" alt="" draggable="false" loading="lazy" decoding="async" /></div>
        <div class="lbk-tag is-${role.cls}" data-part="tag">${esc(role.badge)}</div>
        <div class="lbk-name" data-part="name"><span>${esc(role.name)}</span></div>
        <div class="lbk-text" data-part="text"><span>${esc(role.short)}</span></div>
      </div>
    </div>`;
}

export function renderCardBack() {
  return `<div class="lbk lbk-back"><div class="lbk-face"><img src="${Assets.lb.cardArt('deck_back')}" alt="Mặt lưng" draggable="false" loading="lazy" decoding="async" /></div></div>`;
}

/** Lá Thời Tiết / Thủy Quái / Sự Kiện: dùng đúng khung đồng-gỗ và giấy da của bộ gốc. */
export function renderEventCard(ev) {
  const deck = ev.deck || 'high_noon';
  const isMonster = deck === 'sea_monsters';
  const isChaos = deck === 'wild_west_show';
  const isFog = deck === 'a_fistful_of_cards';
  const frame = isMonster ? 'phao' : isChaos ? 'trangbi' : 'muu';
  const badge = ev.final ? 'LÁ CUỐI' : isMonster ? 'THỦY QUÁI' : isChaos ? 'BIẾN CỐ' : isFog ? 'SƯƠNG MÙ' : 'THỜI TIẾT';
  const emblem = isMonster ? 'kraken' : isChaos ? 'horn' : 'storm';
  const name = ev.nameVi || ev.name || ev.id;
  const desc = ev.descriptionVi || ev.description || '';
  return `
    <div class="lbk lbk-event grp-${frame}${ev.final ? ' is-final' : ''}${isMonster ? ' is-monster' : ''}">
      <div class="lbk-face" style="${nameFit(name)};${textFit(desc)}">
        <span class="lbk-ev-badge">${badge}</span>
        <div class="lbk-ev-crest" aria-hidden="true"><img src="${Assets.url(`games/loan-bien/log/${emblem}.webp`)}" alt="" draggable="false" /></div>
        <div class="lbk-ev-name"><span>${esc(name)}</span></div>
        <div class="lbk-ev-text"><span>${esc(desc)}</span></div>
      </div>
    </div>`;
}

/** Độ xòe và độ chồng của bài trên tay, theo số lá và bề rộng màn hình. */
/** `size`: cỡ lá người chơi chọn trong Cài đặt, 1 là bình thường. */
export function handLayout(count, viewportWidth, viewportHeight = 900, k = 1, size = 1) {
  const mobile = viewportWidth <= 680;
  const n = Math.max(1, count);
  // Màn rộng: bài bên trái, lời nhắc và nút bấm bên phải (xem .hand-tray ở match.css)
  const low = !mobile && viewportHeight <= 500; // điện thoại xoay ngang
  const wide = viewportWidth >= 1000;
  const room = low ? viewportWidth - 424 : wide ? Math.min(viewportWidth, 1500 * k) - 566 * k : viewportWidth - (mobile ? 20 : 48);
  const full = low ? 68 * size : mobile ? (viewportHeight < 740 ? 78 : viewportHeight < 820 ? 88 : 96) * size : (viewportHeight < 860 ? 110 : 132) * k * size;
  const gap = mobile ? 6 : 10 * k;
  const fit = (room - gap * (n - 1)) / n;
  // Vừa thì xếp rời để đọc trọn lá. Không vừa thì xếp chồng và ghi tên lá ở dưới phần còn thấy.
  const stacked = fit < full * 0.86;
  const cardW = Math.floor(stacked ? full : Math.min(full, fit));
  const step = stacked ? (room - cardW) / (n - 1) : cardW + gap;
  return {
    cardW,
    stacked,
    step: Math.floor(step),
    gap: `${Math.floor(step) - cardW}px`,
    fan(index) {
      const off = index - (n - 1) / 2;
      return stacked ? { deg: 0, y: 0 } : { deg: (off * 0.9).toFixed(1), y: Math.round(off * off * 0.8) };
    },
  };
}

/** Một lá trên tay: lớp ngoài là vùng bấm đứng yên, .hc-body bên trong mới nhấc lên và phóng to (xem hand-play.js). */
export function renderHandCard(card, { fan = { deg: 0, y: 0 }, playable = false, selected = false, discarding = false, keeping = false, dim = false, label = '', tip = '' } = {}) {
  const cls = ['lb-hand-card', dim && 'is-dim', playable && 'is-playable', selected && 'sel', discarding && 'is-discard-sel', keeping && 'is-keep-sel'].filter(Boolean).join(' ');
  return `
    <div class="${cls}" data-card="${esc(card.uid)}" data-card-id="${esc(card.id)}" role="button" tabindex="0" aria-label="${esc(`${card.nameVi || card.id}. ${tip}`)}" style="--fan-deg:${fan.deg}deg;--fan-y:${fan.y}px">
      <div class="hc-body">
        ${tip ? `<span class="hc-tip">${esc(tip)}</span>` : ''}
        ${renderPlayCard(card)}
        ${discarding ? '<span class="lb-discard-check-badge">Bỏ</span>' : keeping ? '<span class="lb-discard-check-badge is-keep">Giữ</span>' : ''}
      </div>
      ${label ? `<span class="lb-hand-label">${esc(label)}</span>` : ''}
    </div>`;
}
