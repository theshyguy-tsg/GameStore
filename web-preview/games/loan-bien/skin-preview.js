/**
 * Loạn Biển — Hình xem thử của từng loại skin, dựng bằng đúng lá bài, ghế và ván máu của bàn chơi.
 * Cửa hàng (8080) và Studio (8081) dùng chung, nên người bán và người mua thấy một hình như nhau.
 */
import { Assets } from '../../assets-registry.js?v=20270131w';
import { captainName, cardName } from './card/card-content.js?v=20270131w';
import { renderPlayCard } from './card/card-template.js?v=20270131w';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const cssOf = (item) => esc(Object.entries(item.cssVars || {}).map(([k, v]) => `${k}:${v}`).join(';'));
const SAMPLE_CARD = { id: 'quickdraw', category: 'attack', group: 'lenh', suit: 'hearts', rank: 'A' };
const SAMPLE_CAPTAIN = 'base_hawk_rose';

const plate = (item) => `
  <div class="cap-plate ${Object.keys(item.cssVars || {}).length ? 'has-skin' : ''}" style="${cssOf(item)}">
    <div class="cap-art"><img src="${esc(Assets.lb.character(SAMPLE_CAPTAIN))}" alt="" /></div>
    <span class="cap-name">${esc(captainName(SAMPLE_CAPTAIN))}</span>
  </div>`;

/** `item` là một món trong danh mục, `card` là lá mẫu (tùy chọn) để xem khung lá. */
export function renderSkinPreview(item, { card = SAMPLE_CARD } = {}) {
  const img = esc(Assets.versioned(item.previewImage));
  switch (item.slot) {
    case 'card_frame': return `<div class="sp-pv is-frame" style="${cssOf(item)}">${renderPlayCard({ nameVi: cardName(card.id), ...card })}</div>`;
    case 'seat_frame': return `<div class="sp-pv is-seat">${plate(item)}</div>`;
    case 'hp_icon': return `<div class="sp-pv is-hp">${[1, 2, 3, 4].map(() => `<img src="${img}" alt="" />`).join('')}<img src="${esc(Assets.lb.hpPlank(false))}" alt="" /></div>`;
    case 'character': return `<div class="sp-pv is-character"><img src="${img}" alt="" /></div>`;
    case 'card_back': return `<div class="sp-pv is-back"><img src="${img}" alt="" /></div>`;
    case 'fx': return `<div class="sp-pv is-fx" style="${cssOf(item)}"><img class="fx-gun" src="${esc(Assets.lb.fx('fx_cannonball.webp'))}" alt="" /><i class="fx-boom"></i>${item.assetOverrides?.fx_bit ? Array.from({ length: 9 }, (_, i) => `<img class="fx-bit" style="--i:${i}" src="${img}" alt="" />`).join('') : ''}</div>`;
    default: return `<div class="sp-pv is-${esc(item.slot)}"><img src="${img}" alt="" /></div>`;
  }
}
