/**
 * Khung xem trước lá bài (chạy trong iframe): dùng CSS và hàm vẽ lá của chính game,
 * nên những gì thấy ở đây là những gì người chơi thấy.
 */
import { setCardContent } from '../game/games/loan-bien/card/card-content.js';
import { layoutToCss } from '../game/games/loan-bien/card/card-layout.js';
import {
  handLayout, renderCaptainCard, renderCardBack, renderHandCard, renderPlayCard, renderRoleCard,
} from '../game/games/loan-bien/card/card-template.js';
import { hydrateCaptainSprites } from '../game/games/loan-bien/card/sprite-player.js';
import { loadGameStyles } from './game-styles.js';

const STAGE_CSS = `
  html, body { height: auto !important; min-height: 100% !important; margin: 0 !important; overflow: auto !important; background: #1e4232 !important; }
  body { position: static !important; display: block !important; }
  html::before, html::after, body::before, body::after { display: none !important; }
  #stage { position: relative; z-index: 1; box-sizing: border-box; min-height: 100vh; display: grid; place-content: safe center; padding: 28px 20px; }
  .sizes { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: center; gap: 28px; }
  .sizes figure { margin: 0; }
  .sizes figcaption, .sheet figcaption { margin-top: 10px; text-align: center; font: 500 12px/1.4 'Be Vietnam Pro', sans-serif; color: #cfe0d6; }
  .sizes .lbk, .sheet .lbk { filter: drop-shadow(0 8px 14px rgba(0,0,0,.5)); }
  .desc { max-width: 420px; margin: 22px auto 0; text-align: center; font: 400 14px/1.55 'Be Vietnam Pro', sans-serif; color: #eef4ee; }
  .column { display: grid; gap: 22px; justify-items: center; }
  .sheet { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
  .sheet figure { margin: 0; cursor: pointer; }
  .sizes [data-part] { cursor: grab; touch-action: none; }
  .sizes [data-part]:hover, .sizes [data-part].is-picked { outline: 1.5px dashed #c81e2b; outline-offset: 1px; }
  .is-dragging, .is-dragging * { cursor: grabbing !important; }
  #stage.is-hand { display: flex; flex-direction: column; justify-content: flex-end; padding: 0; }
  #stage.is-hand .table-shell { flex: none !important; width: 100% !important; height: auto !important; min-height: 0 !important; background: none !important; }
`;

const stage = document.getElementById('stage');
const liveCss = document.createElement('style');

const themeCss = document.createElement('style');

const renderers = { play: renderPlayCard, captain: renderCaptainCard, role: renderRoleCard, back: renderCardBack };
const figure = (width, html, caption, attrs = '') => `<figure style="width:${width}px" ${attrs}>${html}<figcaption>${caption}</figcaption></figure>`;

function viewSingle({ kind, item }) {
  const card = renderers[kind](item);
  if (kind === 'captain' || kind === 'role') {
    return `<div class="sizes">${figure(280, card, 'Trong Cẩm nang, 280px')}</div>`;
  }
  return `<div class="sizes">
    ${figure(264, card, 'Khi soi lá, 264px')}
    <div class="column">
      ${figure(132, card, 'Trên tay, máy tính')}
      ${figure(92, card, 'Trên tay, điện thoại')}
    </div>
  </div>${item.descriptionVi ? `<p class="desc">${item.descriptionVi}</p>` : ''}`;
}

function viewHand({ hand, selectedUid }) {
  const lay = handLayout(hand.length, window.innerWidth, window.innerHeight);
  return `<div class="table-shell tb-expanded-arena"><div class="hand-tray"><div class="hand-scroll ${lay.stacked ? 'is-stacked' : ''}" style="--hand-gap:${lay.gap};--hand-card-w:${lay.cardW}px;--hand-step:${lay.step}px">
    ${hand.map((card, i) => renderHandCard(card, { fan: lay.fan(i), playable: i % 2 === 0, selected: card.uid === selectedUid, label: lay.stacked ? card.nameVi.replace(/\s*\(.*\)$/, '') : '' })).join('')}
  </div></div></div>`;
}

function viewSheet({ kind, items, tier }) {
  const width = kind === 'play' && tier === 'small' ? 118 : 220;
  return `<div class="sheet">${items.map((it) => figure(width, renderers[kind](it), '', `data-pick="${it.id}"`)).join('')}</div>`;
}

let current = {};
const api = {
  show(next) {
    current = { ...current, ...next };
    stage.classList.toggle('is-hand', current.view === 'hand');
    stage.innerHTML = { single: viewSingle, hand: viewHand, sheet: viewSheet }[current.view](current);
    hydrateCaptainSprites(stage);
  },
  setLayout(layout) {
    liveCss.textContent = layoutToCss(layout);
  },
  /** Màu và khung lá nháp của khu Bàn chơi. */
  setTheme(css) {
    themeCss.textContent = css;
  },
  /** Nội dung (chữ, tranh) mà các hàm vẽ lá trong khung này sẽ dùng. */
  setContent: setCardContent,
  onPick: () => {},
  onDrag: () => {},
};
window.cardStage = api;

stage.addEventListener('click', (e) => {
  const sheetCard = e.target.closest('[data-pick]');
  if (sheetCard) return api.onPick(sheetCard.dataset.pick);
  const handCard = e.target.closest('.lb-hand-card');
  if (handCard) {
    const uid = handCard.dataset.card;
    api.show({ selectedUid: current.selectedUid === uid ? null : uid });
  }
  return undefined;
});

// Kéo trực tiếp từng phần trên lá
stage.addEventListener('pointerdown', (e) => {
  const part = e.target.closest('.sizes [data-part]');
  if (!part || e.button !== 0) return;
  e.preventDefault();
  const card = part.closest('.lbk').getBoundingClientRect();
  const info = { part: part.dataset.part, width: card.width };
  const from = { x: e.clientX, y: e.clientY };
  stage.querySelectorAll('.is-picked').forEach((el) => el.classList.remove('is-picked'));
  part.classList.add('is-picked');
  stage.classList.add('is-dragging');
  stage.setPointerCapture(e.pointerId);
  api.onDrag('start', info);
  const move = (ev) => api.onDrag('move', {
    ...info,
    dx: ((ev.clientX - from.x) / card.width) * 100,
    dy: ((ev.clientY - from.y) / card.height) * 100,
  });
  const end = () => {
    stage.removeEventListener('pointermove', move);
    stage.removeEventListener('pointerup', end);
    stage.removeEventListener('pointercancel', end);
    stage.classList.remove('is-dragging');
    api.onDrag('end', info);
  };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
});

const own = document.createElement('style');
own.textContent = STAGE_CSS;
await loadGameStyles(themeCss, liveCss, own);
window.stageReady = true;
