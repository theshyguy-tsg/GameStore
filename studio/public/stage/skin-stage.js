/** Khung xem thử skin: dùng đúng hàm vẽ và CSS mà cửa hàng của game đang dùng. */
import { BASE } from '../lib/core.js';
import { fetchCardContent, setCardContent } from '../game/games/loan-bien/card/card-content.js';
import { renderSkinPreview } from '../game/games/loan-bien/skin-preview.js';
import { loadGameStyles } from './game-styles.js';

const css = document.createElement('style');
css.textContent = `
  html, body { height: 100% !important; min-height: 0 !important; margin: 0 !important; overflow: hidden !important; background: #0e1117 !important; }
  html::before, html::after, body::before, body::after { display: none !important; }
  #stage, .sp-stage { height: 100vh !important; }`;
const [content, catalog] = await Promise.all([fetchCardContent(`${BASE}/game`), fetch(`${BASE}/api/design`).then((r) => r.json())]);
setCardContent(content, { cards: catalog.cards || [], characters: catalog.characters || [] });
await loadGameStyles(css);
window.skinStage = { show(item) { document.getElementById('stage').innerHTML = `<div class="sp-stage is-${item.slot}">${renderSkinPreview(item)}</div>`; } };
window.stageReady = true;
