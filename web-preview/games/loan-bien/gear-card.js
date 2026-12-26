/**
 * Soi một lá trong trận: trang bị trước mặt ai đó, lá trên tay, lá ở chồng bỏ. Cùng khung với bảng thuyền trưởng (seat-card.js):
 * lá bài bên trái, bên phải là tên, công dụng, lúc này dùng được chưa, rồi các trang bị khác của cùng tàu để bấm qua lại.
 * Kiểu dáng: themes/games/loan-bien/seat-card.css
 */
import { esc } from '../../features/page-kit.js?v=20270131w';
import { tidy } from './arena.js?v=20270131w';
import { cardName } from './card/card-content.js?v=20270131w';
import { cardGroup, renderPlayCard } from './card/card-template.js?v=20270131w';

const KIND = { lenh: 'Lệnh', phao: 'Hải pháo', trangbi: 'Trang bị', muu: 'Mưu mẹo' };

/** Lá đang đặt trước mặt: lúc này có tác dụng gì. Trả về [sắc thái, câu]. */
function useOf(card, g, mine) {
  if (card.category === 'delay') return ['wait', 'Xét khi tới lượt của tàu này.'];
  if (card.border === 'green') {
    if (card.placedTurn === g.turnSeq) return ['wait', 'Vừa đặt lượt này, sang lượt sau mới dùng được.'];
    if (card.effect?.kind === 'dodge') return ['on', mine ? 'Sẵn sàng. Khi bị bắn, chạm vào hình lá này để né, dùng xong thì bỏ.' : 'Sẵn sàng né một phát bắn.'];
    if (card.effect) return ['on', mine ? 'Sẵn sàng. Tới lượt bạn, chạm vào hình lá này để dùng, dùng xong thì bỏ.' : 'Sẵn sàng, dùng xong thì bỏ.'];
  }
  return ['on', 'Luôn có tác dụng khi còn đặt trước tàu.'];
}

/** `face`: lá để vẽ (có thể mang màu dùng thay). `iconOf`: hình nhỏ của một trang bị. `sort`: xếp trang bị theo độ quan trọng. */
export function renderGearCard({ card, face = card, g, youId, iconOf, sort = (x) => x }) {
  const owner = g.players.find((p) => p.inPlay.some((c) => c.uid === card.uid));
  const mine = owner?.id === youId;
  const [tone, text] = owner ? useOf(card, g, mine) : [];
  const name = card.nameVi || cardName(card.id);
  return `
    <div class="modal-bg sc-bg" id="lb-card-zoom-modal" role="dialog" aria-modal="true" aria-label="Soi lá ${esc(name)}">
      <div class="sc gz" data-key="gz">
        <div class="sc-lead"><div class="sc-card">${renderPlayCard(face)}</div></div>
        <div class="sc-info">
          <header class="gz-head"><b>${esc(name)}</b><small>${KIND[cardGroup(card)] || 'Lá bài'}${card.category === 'weapon' && card.range ? `, bắn xa ${card.range} hải lý` : ''}</small></header>
          <p class="gz-text">${esc(tidy(String(card.descriptionVi || '').replace(/\s+—\s+/g, ': ')))}</p>
          ${text ? `<p class="gz-use is-${tone}">${esc(text)}</p>` : ''}
          ${owner?.inPlay.length > 1 ? `<h3>${mine ? 'Trang bị của bạn' : `Trang bị của ${esc(owner.name)}`}</h3><div class="gz-row">${sort(owner.inPlay).map((c) => `<button type="button" data-zoom-uid="${esc(c.uid)}" aria-pressed="${c.uid === card.uid}" aria-label="${esc(c.nameVi || cardName(c.id))}"><img src="${iconOf(c.id)}" alt="" /></button>`).join('')}</div>` : ''}
        </div>
        <button type="button" class="pg-x sc-x" aria-label="Đóng">×</button>
      </div>
    </div>`;
}
