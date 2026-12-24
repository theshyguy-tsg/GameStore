/**
 * Loạn Biển — Chồng rút và chồng bỏ giữa bàn: khối 3D dày mỏng theo số lá, cùng các chuyển động nhấc lá, xào bài.
 * Kiểu dáng: themes/games/loan-bien/deck.css
 */
import { isCalm as calm } from '../../motion/level.js?v=20270128a';
import { Assets } from '../../assets-registry.js?v=20270128a';
import { renderCardBack, renderPlayCard } from './card/card-template.js?v=20270128a';

const SIDES = '<i class="pile-tray"></i><i class="pile-side is-left"></i><i class="pile-side is-right"></i><i class="pile-side is-front"></i>';
const thick = (n) => (n > 0 ? 2.5 + Math.min(100, n) * 0.36 : 0).toFixed(1);
const count = (n, id = '') => `<span class="pile-count" ${id ? `id="${id}"` : ''} aria-hidden="true"><img src="${Assets.lb.counterMedallion()}" alt="" /><b>${n}</b></span>`;
/** Lá nằm lệch dưới lá trên cùng của chồng bỏ, lệch theo mã lá nên vẽ lại không đổi chỗ. */
const skew = (uid, i) => {
  const h = [...String(uid)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
  return `--i:${i};--lz:${(h % 15) - 7}deg;--lx:${(h % 7) - 3}px`;
};

export function renderPiles({ deckCount, discardCount, last = [], myTurn, call = false }) {
  return `
    <div class="piles">
      <button type="button" class="pile is-draw ${myTurn ? 'is-turn' : ''} ${call ? 'is-call' : ''}" id="lb-draw-deck" title="${call ? 'Chạm để rút' : 'Chồng rút'}" aria-label="${call ? 'Rút 1 lá' : `Chồng rút còn ${deckCount} lá`}">
        ${deckCount > 0 ? `<span class="pile-block" style="--t:${thick(deckCount)}px">${SIDES}<span class="pile-top">${renderCardBack()}</span></span>` : '<span class="pile-slot"><i class="pile-tray"></i><em>Hết bài</em></span>'}
        ${count(deckCount, 'lb-deck-count-badge')}${call ? '<em class="pile-call">Rút</em>' : ''}
      </button>
      <div class="pile is-discard" id="lb-discard-pile" title="Chồng bỏ" aria-label="Chồng bỏ có ${discardCount} lá">
        ${last[0] ? `<span class="pile-block" style="--t:${thick(discardCount)}px">${SIDES}
          ${last.slice(1, 3).reverse().map((c, k, arr) => `<i class="pile-loose" style="${skew(c.uid, arr.length - k)}"></i>`).join('')}
          <span class="pile-top">${renderPlayCard(last[0])}</span></span>${count(discardCount)}` : '<span class="pile-slot"><i class="pile-tray"></i><em>Chồng bỏ</em></span>'}
      </div>
    </div>`;
}

/** Lá trên cùng nhấc khỏi chồng ngay lúc có lá bay đi. */
export function liftTop(pile) {
  const block = pile?.querySelector('.pile-block');
  if (!block || calm() || pile.classList.contains('is-riffling')) return;
  const leaf = document.createElement('span');
  leaf.className = 'pile-leaf';
  leaf.dataset.fx = '1';
  leaf.innerHTML = renderCardBack();
  block.append(leaf);
  const t = getComputedStyle(block).getPropertyValue('--t');
  leaf.animate([
    { transform: `translateZ(${t}) rotateX(0deg)`, opacity: 1 },
    { transform: `translateZ(calc(${t} + 26px)) translateY(-10px) rotateX(-16deg)`, opacity: 1, offset: 0.5 },
    { transform: `translateZ(calc(${t} + 56px)) translateY(-22px) rotateX(-30deg)`, opacity: 0 },
  ], { duration: 260, easing: 'cubic-bezier(0.3, 0.6, 0.4, 1)' }).onfinish = () => leaf.remove();
}

/** Xào kiểu cài răng lược: tách hai tệp, từng lá hai bên rơi xen kẽ rồi gõ cho bằng. */
export function riffle(pile, { rounds = 1 } = {}) {
  const block = pile?.querySelector('.pile-block');
  if (!block || calm() || document.hidden || pile.classList.contains('is-riffling')) return;
  const N = 16;
  const t = parseFloat(getComputedStyle(block).getPropertyValue('--t')) || 10;
  const gap = Math.max(1.6, t / N);
  const w = block.offsetWidth;
  const ms = 980;
  pile.classList.add('is-riffling');
  const leaves = Array.from({ length: N }, (_, i) => {
    const leaf = document.createElement('span');
    leaf.className = 'pile-leaf';
    leaf.dataset.fx = '1';
    leaf.innerHTML = renderCardBack();
    block.append(leaf);
    const left = i < N / 2;
    const k = left ? i * 2 : (i - N / 2) * 2 + 1; // thứ tự sau khi cài vào nhau
    const dir = left ? -1 : 1;
    const own = (left ? i : i - N / 2) * gap;
    const drop = 0.34 + (k / N) * 0.36;
    const apart = `translate3d(${dir * w * 0.62}px, ${dir * 3}px, ${own + 16}px) rotateZ(${dir * 9}deg) rotateY(${dir * -13}deg)`;
    leaf.animate([
      { transform: `translate3d(0,0,${i * gap}px)`, easing: 'cubic-bezier(0.3, 0.8, 0.3, 1)' },
      { transform: apart, offset: 0.26 },
      { transform: apart, offset: drop, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
      { transform: `translate3d(${dir * w * 0.2}px, 0, ${k * gap + 24}px) rotateZ(${dir * 4}deg) rotateY(${dir * 9}deg)`, offset: drop + 0.08 },
      { transform: `translate3d(${dir * w * 0.09}px, ${dir * 2}px, ${k * gap}px) rotateZ(${dir * 2}deg)`, offset: drop + 0.15 },
      { transform: `translate3d(${dir * w * 0.09}px, ${dir * 2}px, ${k * gap}px) rotateZ(${dir * 2}deg)`, offset: 0.88, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' },
      { transform: `translate3d(0, 0, ${k * gap}px)` },
    ], { duration: ms, iterations: rounds, fill: 'forwards' });
    return leaf;
  });
  setTimeout(() => {
    pile.classList.remove('is-riffling');
    leaves.forEach((l) => l.remove());
  }, ms * rounds);
}
