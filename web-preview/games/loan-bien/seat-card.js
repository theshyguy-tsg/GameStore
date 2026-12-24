/**
 * Bấm vào ghế người khác trong trận: hiện lá thuyền trưởng của họ, phía trên là thẻ tên nhỏ.
 * Bấm thẻ tên thì mở hồ sơ (features/player-card.js) để kết bạn, thích, tắt tiếng, báo cáo. Bấm ra ngoài lá bài là đóng.
 * Kiểu dáng: themes/games/loan-bien/seat-card.css
 */
import { esc } from '../../features/page-kit.js?v=20270128a';
import { cardName } from './card/card-content.js?v=20270128a';
import { renderCaptainCard, renderPlayCard } from './card/card-template.js?v=20270128a';

/** `player`: người trong ván. `face`: HTML chân dung. `seat`: người đó trong phòng (để biết avatar). `role`: chữ về vai. */
export function renderSeatCard({ player, seat, face, role, hpArt, watch = false }) {
  const { name, character, hp, maxHp, handCount, inPlay = [], isBot } = player;
  const who = `${face}<span><b>${esc(name)}</b><small>${esc(role)}</small></span>`;
  const tag = isBot
    ? `<div class="sc-tag">${who}</div>`
    : `<button type="button" class="sc-tag" data-peek="${esc(player.id)}" data-scope="game" data-name="${esc(name)}" data-avatar="${esc(seat?.avatarId || '')}" aria-label="Xem hồ sơ của ${esc(name)}">${who}<i aria-hidden="true"></i></button>`;
  return `
    <div class="modal-bg sc-bg" id="char-inspect-bg" role="dialog" aria-modal="true" aria-label="Lá thuyền trưởng của ${esc(name)}">
      <div class="sc" data-key="sc-${esc(player.id)}">
        ${tag}
        <div class="sc-card">${renderCaptainCard(character || { id: '', name: 'Thuyền trưởng' })}</div>
        <div class="sc-state"><span class="sc-hp" aria-label="Còn ${hp} trên ${maxHp} máu">${Array.from({ length: maxHp }, (_, i) => `<img src="${esc(hpArt(i < hp))}" alt="" />`).join('')}</span><span>${handCount} lá trên tay</span></div>
        ${inPlay.length ? `<ul class="sc-gear">${inPlay.map((c) => `<li>${renderPlayCard(c)}<span><b>${esc(c.nameVi || cardName(c.id))}</b><small>${esc(c.descriptionVi || '')}</small></span></li>`).join('')}</ul>` : ''}
        ${watch ? `<button type="button" class="pg-btn" id="btn-orbit-to-inspected" data-player-id="${esc(player.id)}">Xem từ ghế này</button>` : ''}
      </div>
      <button type="button" class="pg-x sc-x" id="btn-char-inspect-close" aria-label="Đóng">×</button>
    </div>`;
}
