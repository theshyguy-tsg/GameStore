/**
 * Bấm vào ghế người khác trong trận: hiện lá thuyền trưởng của họ, phía trên là thẻ tên nhỏ.
 * Bấm thẻ tên thì mở hồ sơ (features/player-card.js) để kết bạn, thích, tắt tiếng, báo cáo. Bấm ra ngoài lá bài là đóng.
 * Kiểu dáng: themes/games/loan-bien/seat-card.css
 */
import { esc } from '../../features/page-kit.js?v=20270131w';
import { cardName } from './card/card-content.js?v=20270131w';
import { renderCaptainCard, renderPlayCard } from './card/card-template.js?v=20270131w';

/**
 * `player`: người trong ván. `face`: HTML chân dung. `seat`: người đó trong phòng (để biết avatar). `myRange`: tầm bắn của người xem.
 * Không ghi vai: vai ẩn thì không ai được biết, còn Đô Đốc đã có tấm biển đội mũ trên ghế.
 */
export function renderSeatCard({ player, seat, face, hpArt, myRange = 0, watch = false, voiceRow = '', pokes = [] }) {
  const { name, character, hp, maxHp, handCount, inPlay = [], isBot, range, distance } = player;
  const who = `${face}<span><b>${esc(name)}</b><small>${isBot ? 'Máy chơi' : 'Xem hồ sơ'}</small></span>`;
  const tag = isBot
    ? `<div class="sc-tag">${who}</div>`
    : `<button type="button" class="sc-tag" data-peek="${esc(player.id)}" data-scope="game" data-name="${esc(name)}" data-avatar="${esc(seat?.avatarId || '')}" aria-label="Xem hồ sơ của ${esc(name)}">${who}<i aria-hidden="true"></i></button>`;
  const near = distance ? distance <= myRange : null;
  const facts = [
    ['Trên tay', `${handCount} lá`],
    ['Tầm bắn', `${range} hải lý`],
    distance ? ['Cách bạn', `${distance} hải lý`, near ? 'Bạn bắn tới' : 'Ngoài tầm bắn của bạn', near ? 'is-near' : 'is-far'] : null,
  ].filter(Boolean);
  return `
    <div class="modal-bg sc-bg" id="char-inspect-bg" role="dialog" aria-modal="true" aria-label="Lá thuyền trưởng của ${esc(name)}">
      <div class="sc" data-key="sc-${esc(player.id)}">
        <div class="sc-lead">${tag}<div class="sc-card">${renderCaptainCard(character || { id: '', name: 'Thuyền trưởng' })}</div></div>
        <div class="sc-info">
          <div class="sc-hp" role="img" aria-label="Còn ${hp} trên ${maxHp} máu"><span>${Array.from({ length: maxHp }, (_, i) => `<img src="${esc(hpArt(i < hp))}" alt="" />`).join('')}</span><b>${hp}/${maxHp}</b></div>
          <dl class="sc-facts">${facts.map(([k, v, note, cls = '']) => `<div class="${cls}"><dt>${k}</dt><dd>${v}</dd>${note ? `<small>${note}</small>` : ''}</div>`).join('')}</dl>
          ${voiceRow ? `<div class="sc-voice">${voiceRow}</div>` : ''}
          <p class="sc-skill"><b>Kỹ năng</b>${esc(character?.abilityVi || '')}</p>
          ${inPlay.length ? `<h3>Đang đặt trước mặt</h3><ul class="sc-gear">${inPlay.map((c) => `<li>${renderPlayCard(c)}<span><b>${esc(c.nameVi || cardName(c.id))}</b><small>${esc(c.descriptionVi || '')}</small></span></li>`).join('')}</ul>` : '<p class="sc-none">Chưa đặt lá nào trước mặt.</p>'}
          ${watch ? `<button type="button" class="pg-btn" id="btn-orbit-to-inspected" data-player-id="${esc(player.id)}">Xem từ ghế này</button>` : ''}
          ${pokes.length ? `<div class="sc-pokes"><b>Trêu</b>${pokes.map((x) => `<button type="button" data-throw="${esc(x.id)}" aria-label="${esc(x.label)}" title="${esc(x.label)}"><img src="${esc(x.src)}" alt="" /></button>`).join('')}</div>` : ''}
        </div>
        <button type="button" class="pg-x sc-x" id="btn-char-inspect-close" aria-label="Đóng">×</button>
      </div>
    </div>`;
}
