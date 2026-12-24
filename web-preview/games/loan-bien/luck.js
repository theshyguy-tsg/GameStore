/**
 * Loạn Biển — Xin quẻ: lá hay thủy quái bắt lật một lá rồi mới biết số phận. Một chỗ giữ lời nhắc, lời báo và hoạt cảnh của mọi lá.
 *  - Luật ở server/src/gameEngine.js (`_askLuck`, `drawLuck`, `useBarrelCheck`): người chơi tự bấm rút, hết giờ thì rút hộ.
 *  - `luckCall` cho biết lúc này mình có phải rút không và vì lá nào: chồng bài, hình trang bị và nút đều sáng theo.
 *  - `luckDraw` diễn: lá bay từ chồng rút tới cạnh tàu của người đó, rung hồi hộp, lật ngửa, đóng dấu kết quả rồi rơi vào chồng bỏ.
 * Thêm lá mới: thêm một dòng ở LUCK.
 */
import { renderCardBack, renderPlayCard } from './card/card-template.js?v=20270128a';
import { embers, flash, fxHome, play, ring, sparks, streaks } from './fx/fx-stage.js?v=20270128a';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SUIT = { hearts: '♥\uFE0E', diamonds: '♦\uFE0E', clubs: '♣\uFE0E', spades: '♠\uFE0E' };
const RED = ['hearts', 'diamonds'];

/**
 * ask: việc phải làm (đứng sau tên lá), why: ra lá nào thì sao, need: điều kiện ghi dưới lá bài.
 * say: [chữ nổi khi ra lá tốt, khi ra lá xấu]; null khi việc xảy ra ngay sau đó đã có chữ riêng.
 * prop: hình diễn quanh tàu trong lúc chờ (fx-sea.js `stake`).
 */
const LUCK = {
  stockade: { ask: 'rút 1 lá để thoát', why: 'Ra ♥ thì thoát và chơi tiếp, không thì mất lượt.', need: 'Cần ♥', say: [null, null] },
  powder_keg: { ask: 'rút 1 lá', why: 'Ra ♠ từ 2 tới 9 thì nổ, mất 3 máu. Lá khác thì mìn trôi sang tàu kế.', need: 'Tránh ♠ 2 tới 9', say: [null, null], prop: 'mine' },
  sm_bait: { ask: 'rút 1 lá để gỡ', why: 'Ra ♥ thì thoát, không thì mất 1 máu.', need: 'Cần ♥', say: ['Gỡ được rồi!', 'Cắn câu!'], prop: 'hook' },
  hc_compass: { ask: 'rút 1 lá', why: 'Ra lá đỏ thì lượt này được rút thêm 1 lá.', need: 'Cần ♥ hoặc ♦', say: ['Thêm 1 lá!', 'Không thêm lá'] },
  iron_plate: { ask: 'lật 1 lá', why: 'Ra ♥ thì đỡ được đòn.', need: 'Cần ♥', say: [null, 'Không đỡ được'] },
  mo_kraken: { ask: 'rút 1 lá', why: 'Ra ♠ thì bị cuốn mất 1 lá trước mặt.', need: 'Tránh ♠', say: ['Thoát rồi!', null], prop: 'sea' },
  mo_whale: { ask: 'rút 1 lá', why: 'Ra ♠ thì mất 1 máu.', need: 'Tránh ♠', say: ['Thoát rồi!', null], prop: 'sea' },
  mo_siren: { ask: 'rút 1 lá', why: 'Ra ♥ thì hồi 1 máu, ra ♠ thì lượt này không bắn được.', need: 'Tránh ♠', say: ['Tỉnh táo!', null], prop: 'sea' },
  mo_dragon: { ask: 'rút 1 lá', why: 'Ra ♠ hoặc ♣ thì mất 1 máu.', need: 'Cần ♥ hoặc ♦', say: ['Thoát rồi!', null], prop: 'sea' },
  base_ace_jack: { need: 'Lá thứ hai: đỏ thì được thêm', say: ['Lá đỏ!', 'Lá đen'] },
  dice: { need: 'Cần ♥ hoặc ♦', say: ['Trúng rồi!', 'Trượt rồi!'] },
};
const COMMON = { ask: 'rút 1 lá', why: '', need: '', say: ['Ổn rồi!', 'Xui rồi!'] };
export const luckOf = (id) => LUCK[id] || COMMON;

/** Lá này có phải lá tốt cho việc đang xin quẻ không. Mìn Biển chỉ nổ với Bích từ 2 tới 9 nên xét riêng. */
export const goodFlip = (c, id, good) => (id === 'powder_keg' ? !(c.suit === 'spades' && /^[2-9]$/.test(c.rank)) : (good || ['hearts']).includes(c.suit));

/** Mình đang phải (hoặc được) rút vì lá nào. null: không phải lúc rút. */
export function luckCall(g, youId) {
  const p = g?.phase === 'awaiting_response' && g.pending?.targetId === youId ? g.pending : null;
  if (!p) return null;
  if (p.pair) return null; // đã lật hai lá: chọn trên bảng (draw-panel.js)
  if (p.type === 'luck') return { card: p.luckCard, source: p.source, send: 'draw_luck', forced: true };
  if (p.type === 'draw_start' || (p.type === 'claim' && p.kind === 'draw')) return { card: null, source: '', send: 'choose_draw', forced: true, text: `Rút ${p.n} lá` };
  if (p.barrelsLeft > 0 && ['attack', 'aoe_dodge'].includes(p.type)) return { card: 'iron_plate', source: '', send: 'barrel_check', forced: false };
  return null;
}

const chip = (rank, suit) => `<em class="${RED.includes(suit) ? 'is-red' : ''}">${esc(rank)}${SUIT[suit] || ''}</em>`;
const LAND = 0.21; const TURN = [0.37, 0.50]; const LEAVE = 0.85;
export const REVEAL = TURN[1]; // tới phần này của hoạt cảnh thì mặt lá đã ngửa

/**
 * `cards`: [{ card, rank, suit, chosen }], thường một lá; Earl lật hai lá và giữ lá tốt hơn.
 * `deck`, `discard`, `plate`: khung chồng rút, chồng bỏ, ảnh thuyền trưởng. `calm`: máy giảm chuyển động thì chỉ hiện tại chỗ.
 */
export function luckDraw({ e, cards, deck, discard, plate, calm, sfx, onLift, onReveal }) {
  const phone = Math.min(innerWidth, innerHeight) < 500 || innerWidth <= 680;
  const W = phone ? Math.min(82, Math.max(64, innerHeight * 0.17)) : 122;
  const H = (W * 4) / 3;
  const c = { x: plate.left + plate.width / 2, y: plate.top + plate.height / 2 };
  const side = c.x > innerWidth * 0.58 ? -1 : 1; // luôn nằm phía trong bàn
  const wide = W * (cards.length > 1 ? 2.16 : 1);
  const spot = {
    x: Math.max(wide / 2 + 8, Math.min(innerWidth - wide / 2 - 8, c.x + side * (plate.width / 2 + wide / 2 + 12))),
    y: Math.max(H / 2 + 12, Math.min(innerHeight - H / 2 - 46, c.y)),
  };
  const ms = e.ms;
  const root = document.createElement('div');
  root.className = `luck ${e.ok ? 'is-good' : 'is-bad'}`;
  root.setAttribute('role', 'status');
  root.setAttribute('aria-label', `${e.source || ''}: ${e.rank}${SUIT[e.suit] || ''}`);
  root.style.setProperty('--w', `${W}px`);
  root.innerHTML = `${cards.map((k) => `<div class="lk-card ${k.chosen ? '' : 'is-spare'}"><div class="lk-turn"><div class="fly-face">${renderPlayCard({ ...k.card, rank: k.rank, suit: k.suit })}</div><div class="fly-back">${renderCardBack()}</div></div></div>`).join('')}
    <div class="lk-tag" style="left:${spot.x}px;top:${spot.y + H / 2 + 5}px"><span class="lk-need">${esc(luckOf(e.card).need || e.source)}</span><span class="lk-got">${chip(e.rank, e.suit)}${e.origSuit ? `<small>${esc(e.weather || 'Thời tiết')} đổi từ ${SUIT[e.origSuit]}</small>` : ''}</span></div>`;
  fxHome().appendChild(root);

  const at = (x, y, k, r = 0) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${k})`;
  const opt = { duration: ms, fill: 'both', easing: 'linear' };
  const from = { x: deck.left + deck.width / 2, y: deck.top + deck.height / 2 };
  const to = { x: discard.left + discard.width / 2, y: discard.top + discard.height / 2 };
  onLift?.();
  sfx('card_draw');
  root.querySelectorAll('.lk-card').forEach((el, i) => {
    const x = spot.x + (cards.length > 1 ? (i - 0.5) * W * 1.12 : 0);
    const mine = cards[i].chosen;
    const lag = i * 0.035;
    if (calm) el.animate([{ transform: at(x, spot.y, 1), opacity: 0 }, { transform: at(x, spot.y, 1), opacity: 1, offset: 0.08 }, { transform: at(x, spot.y, 1), opacity: 1, offset: 0.92 }, { transform: at(x, spot.y, 1), opacity: 0 }], opt);
    else el.animate([
      { transform: at(from.x, from.y, (deck.width / W) * 0.92, -5), opacity: 0 },
      { transform: at(from.x, from.y - 14, (deck.width / W) * 0.96, -5), opacity: 1, offset: 0.02 + lag, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)' },
      { transform: at((from.x + x) / 2, Math.min(from.y, spot.y) - 46, 0.94, side * 9), opacity: 1, offset: LAND * 0.55 + lag, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
      { transform: at(x, spot.y, 1), opacity: 1, offset: LAND + lag },
      { transform: at(x, spot.y, 1), opacity: 1, offset: TURN[0] },
      { transform: at(x, spot.y - 10, mine ? 1.2 : 1.06), opacity: 1, offset: (TURN[0] + TURN[1]) / 2, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' }, // nhấc lên để lật
      { transform: at(x, spot.y, mine ? 1.04 : 0.86), opacity: mine ? 1 : 0.62, offset: TURN[1], easing: 'cubic-bezier(0.2, 1.6, 0.4, 1)' }, // đập xuống
      { transform: at(x, spot.y, mine ? 1 : 0.84), opacity: mine ? 1 : 0.62, offset: TURN[1] + 0.06 },
      { transform: at(x, spot.y, mine ? 1 : 0.84), opacity: mine ? 1 : 0.62, offset: LEAVE, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
      { transform: at(to.x, to.y, (discard.width / W) * 0.9, 4), opacity: 1, offset: 0.985 },
      { transform: at(to.x, to.y, (discard.width / W) * 0.9, 4), opacity: 0 },
    ], opt);
    const spin = [{ transform: 'rotateY(180deg)' }];
    if (!calm) for (let k = 0; k <= 8; k += 1) spin.push({ transform: `rotateY(180deg) rotateZ(${k % 2 ? 2.4 : -2.4}deg)`, offset: LAND + 0.05 + (TURN[0] - LAND - 0.06) * (k / 8) }); // rung hồi hộp
    spin.push({ transform: 'rotateY(180deg)', offset: TURN[0], easing: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { transform: 'rotateY(0deg)', offset: TURN[1] }, { transform: 'rotateY(0deg)' });
    el.querySelector('.lk-turn').animate(spin, opt);
  });
  const fade = (el, a, b) => el.animate([{ opacity: 0 }, { opacity: 0, offset: a }, { opacity: 1, offset: a + 0.05 }, { opacity: 1, offset: b - 0.05 }, { opacity: 0, offset: b }, { opacity: 0 }], opt);
  fade(root.querySelector('.lk-need'), LAND, TURN[1]);
  fade(root.querySelector('.lk-got'), TURN[1] - 0.03, LEAVE + 0.04).onfinish = () => root.remove();

  setTimeout(() => {
    if (!root.isConnected || document.hidden) return;
    sfx(e.ok ? 'heal' : 'hit');
    onReveal?.();
    if (calm) return;
    const p = { x: spot.x + (cards.length > 1 ? (cards.findIndex((k) => k.chosen) - 0.5) * W * 1.12 : 0), y: spot.y };
    if (e.ok) {
      flash({ ...p, r: W * 1.7, ms: 520, color: '70,235,165', alpha: 0.8 });
      ring({ ...p, r: W * 1.2, ms: 520, width: 7, color: '150,255,205' });
      streaks({ ...p, r: W * 1.35, n: 14, tone: 'verdant' });
      embers({ ...p, r: W * 0.8, n: 16, tone: 'verdant', rise: 60 });
    } else {
      flash({ ...p, r: W * 1.6, ms: 520, color: '255,70,46', alpha: 0.75 });
      ring({ ...p, r: W * 1.1, ms: 460, width: 7, color: '255,120,90' });
      sparks({ ...p, n: 20, speed: 330, ms: 560, hot: '255,196,150', cold: '214,32,24' });
      play('smoke', { x: p.x, y: p.y + H * 0.3, size: W * 1.9, ms: 1200, rise: 34, alpha: 0.75, grow: 0.5 });
    }
  }, ms * TURN[1]);
  return ms;
}
