/**
 * Màn xem bài. Đầu trận cả bàn cùng xem vai và thuyền trưởng trong vài giây, máy chủ giữ giờ (`opening`),
 * nên không ai đi trước được. Hết giờ hoặc mọi người đã bấm Sẵn sàng thì màn tự đóng.
 * Trong trận, bấm vào tàu của mình để xem lại; lúc đó không có đồng hồ.
 */
import { roleName } from './card/card-content.js?v=20270131w';
import { renderCaptainCard, renderCardBack, renderRoleCard } from './card/card-template.js?v=20270131w';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const RING = 2 * Math.PI * 27;

/** Việc phải làm để thắng, mỗi vai một câu. */
export const GOAL = {
  marshal: () => `Đánh chìm mọi ${roleName('bandit')} và ${roleName('drifter')}.`,
  deputy: () => `Giữ ${roleName('marshal')} sống tới cuối và hạ phe còn lại.`,
  bandit: () => `Đánh chìm ${roleName('marshal')}.`,
  drifter: () => `Độc hành (không cùng phe ai, kể cả ${roleName('drifter')} khác): là tàu cuối cùng còn nổi, ${roleName('marshal')} chìm sau cùng.`,
};

/**
 * `secret`: xem lại trong trận mà vai đang úp, giữ vào lá mới lật (role-peek.js).
 * `opening`: { until, totalMs, ready } lúc đầu trận, null khi xem lại. `crew`: người chơi theo chiều kim đồng hồ, mình đứng đầu.
 */
export function renderOpening({ me, role, roleKey, opening, crew, youId, art, expansions = [], secret = false }) {
  const captain = me.character || {};
  const left = opening ? Math.max(0, opening.until - Date.now()) : 0;
  const ready = opening?.ready.includes(youId);
  const first = crew.find((p) => p.role === 'marshal');
  return `
    <div class="op ${opening ? 'is-start' : ''}" id="reveal-modal" data-key="opening" role="dialog" aria-modal="true" aria-label="${opening ? 'Xem bài đầu trận' : 'Bài của bạn'}">
      <div class="op-stage">
        <header class="op-head">
          ${opening ? `
            <span class="op-clock" aria-hidden="true">
              <svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" /><circle class="op-ring" cx="30" cy="30" r="27" style="stroke-dasharray:${RING.toFixed(1)};--ring:${RING.toFixed(1)};animation-duration:${opening.totalMs}ms;animation-delay:${opening.startedAt - opening.seenAt}ms" /></svg>
              <b id="op-left">${Math.ceil(left / 1000)}</b>
            </span>` : '<img class="op-anchor" src="/assets/platform/icons/anchor.png" alt="" />'}
          <div><h2>${opening ? 'Nhổ neo' : 'Bài của bạn'}</h2><p>${opening ? `Cả bàn cùng xem bài. ${first ? `${first.id === youId ? 'Bạn' : esc(first.name)} đi trước.` : ''}` : roleKey === 'marshal' && !secret ? 'Ai cũng biết bạn là Đô Đốc.' : 'Chỉ bạn biết vai này, đừng để lộ.'}</p></div>
        </header>
        <div class="op-cards">
          ${secret ? `<article data-key="role" class="rp" data-role-hold tabindex="0" role="button" aria-label="Chạm để xem vai"><div class="rp-down">${renderCardBack()}<b>Chạm để xem vai</b></div><div class="rp-up">${renderRoleCard(role)}</div></article>` : `<article data-key="role">${renderRoleCard(role)}</article>`}
          <article data-key="captain">${renderCaptainCard(captain)}</article>
        </div>
        <div class="op-goal"><b>${secret ? 'Vai đang úp, giữ vào lá để xem.' : `${esc(role.name)}: ${esc(GOAL[roleKey]?.() || '')}`}</b><span>${esc(captain.abilityVi || '')}${roleKey === 'marshal' ? ` Bạn có ${me.maxHp} máu, đã cộng 1.` : ''}</span></div>
        ${opening && expansions.length ? `<p class="op-exp">Đang bật: <b>${expansions.map(esc).join(', ')}</b></p>` : ''}
        ${opening ? `
          <ol class="op-crew">${crew.map((p) => `
            <li data-key="crew-${esc(p.id)}" class="${p.isBot || opening.ready.includes(p.id) ? 'is-ready' : ''} ${p.id === youId ? 'is-me' : ''}">
              <img src="${esc(art(p))}" alt="" /><span>${p.id === youId ? 'Bạn' : esc(p.name)}</span>
            </li>`).join('')}</ol>` : ''}
        <button type="button" class="pg-btn is-main op-go" id="btn-reveal-enter" ${ready ? 'disabled' : ''}>${opening ? (ready ? 'Chờ cả bàn' : 'Sẵn sàng') : 'Về bàn'}</button>
      </div>
    </div>`;
}
