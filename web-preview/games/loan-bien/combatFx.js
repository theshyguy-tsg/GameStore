/**
 * Loạn Biển — Kịch bản hiệu ứng trong trận.
 * Máy chủ gửi danh sách việc vừa xảy ra (`game.fx`: ai đánh lá gì, ai trúng, ai né, ai chìm), ở đây chỉ diễn lại đúng thứ tự.
 * Mỗi việc diễn đúng `e.ms` mili giây (server/src/rules/pace.js) và xếp hàng qua nhiều tin liên tiếp, nên không việc nào bị bỏ qua.
 * Máu, trạng thái chìm trên ghế được giữ như cũ tới lúc đạn chạm tới nơi. Hình vẽ: fx/fx-stage.js · thông số: fx/fx-config.js
 */
import { renderCardBack, renderPlayCard } from './card/card-template.js?v=20270131w';
import { drawToSeat } from './draw-fx.js?v=20270131w';
import { liftTop, riffle } from './deck.js?v=20270131w';
import { FLIGHT_MS, FREEZE_MS, HEAVY_RANGE, SHOTS, WEAPON_SHOTS, WINDUP_MS } from './fx/fx-config.js?v=20270131w';
import { REVEAL, luckDraw, luckOf } from './luck.js?v=20270131w';
import { captainCall, mend, mineDrift, mineFuse, seaBurst, shipSink, stake } from './fx/fx-sea.js?v=20270131w';
import { quip } from './quips.js?v=20270131w';
import { axeChop, bleed, cage, hookPull, krakenAt, krakenClear, krakenHurt, krakenLeave, krakenRise, krakenUp, slashCut, slashWave, textDrops, whip } from './fx/fx-props.js?v=20270131w';
import { activeFxRemainingMs, burst, clearFx, embers, extraImage, flash, freeze, fxHome, gather, isCalm, isEco, motes, play, preloadFx, ring, scatter, shoot, withSkin, sparks, splinters, stamp, streaks } from './fx/fx-stage.js?v=20270131w';
import { statusIcon } from './status-icons.js?v=20270131w';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const seatOf = (id) => (id ? document.querySelector(`.cap-seat[data-seat="${CSS.escape(id)}"]`) : null);
const plateOf = (id) => seatOf(id)?.querySelector('.cap-plate') || seatOf(id);
const boxOf = (id) => plateOf(id)?.getBoundingClientRect() || null;
const mid = (r, fx = 0.5, fy = 0.42) => ({ x: r.left + r.width * fx, y: r.top + r.height * fy });
let match = 0; // đổi khi sang trận khác: hẹn giờ của trận cũ tự bỏ
const after = (ms, fn) => { const m = match; if (ms > 0) setTimeout(() => m === match && fn(), ms); else fn(); };
const MAX_CARDS = 14;

/** Khung cột trang bị của một ghế; khi ghế chưa có trang bị thì trả về vị trí ô đầu tiên sát mạn khung ảnh. */
export function gearBoxOf(id) {
  const seat = seatOf(id);
  if (!seat) return null;
  const gear = seat.querySelector('.cap-gear');
  const gr = gear?.getBoundingClientRect();
  if (gr && gr.width >= 10 && gr.height >= 10) return gr;
  const plate = seat.querySelector('.cap-plate') || seat;
  const pr = plate.getBoundingClientRect();
  if (!pr.width) return null;
  const size = Math.max(26, Math.min(54, Math.round(pr.height * 0.42)));
  const right = seat.classList.contains('is-right');
  const left = right ? pr.left - 4 - size : pr.right + 4;
  return { left, top: pr.top, right: left + size, bottom: pr.top + size, width: size, height: size };
}

function pulseGear(id) {
  const el = seatOf(id)?.querySelector('.cap-gear');
  if (!el?.animate || isCalm()) return;
  el.animate([
    { transform: 'scale(1)', filter: 'brightness(1)' },
    { transform: 'scale(1.18)', filter: 'brightness(1.45) drop-shadow(0 0 10px rgba(243,200,107,0.9))', offset: 0.35 },
    { transform: 'scale(1)', filter: 'brightness(1)' },
  ], { duration: 420, easing: 'cubic-bezier(0.22, 1.35, 0.36, 1)' });
}

/** Điều cần nhớ của lần vẽ trước để biết lần này có gì mới. */
export function matchSnapshot(room) {
  const g = room?.game;
  if (!g) return null;
  return {
    roomCode: room.roomCode,
    fxSeq: g.fx?.at(-1)?.n || 0,
    deckCount: Number(g.deckCount ?? 0),
    turnPlayerId: g.turnPlayerId || null,
    activeEventId: g.activeEvent?.id || null,
    activeMonsterId: g.activeMonster?.id || null,
    lastSkillId: g.lastSkillTrigger?.id || null,
    hands: Object.fromEntries((g.players || []).map((p) => [p.id, p.handCount])),
    finished: g.phase === 'finished',
  };
}

/** Lá bài bay từ khung này sang khung kia. `flip`: rời tay úp mặt rồi lật ngửa giữa đường. */
export function flyCard({ from, to, card = null, delay = 0, ms = 920, flip = false, fade = true, lift = 34, endScale = null, onLaunch = null, onLand = null }) {
  if (!from?.width || !to?.width || document.hidden || isCalm()) return void onLand?.();
  after(delay, () => {
    if (document.querySelectorAll('.lb-fly-card').length >= MAX_CARDS) return void onLand?.();
    const w = Math.max(58, Math.min(150, Math.max(to.width * 0.62, 64)));
    const h = w * 4 / 3;
    const a = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    const b = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
    const el = document.createElement('div');
    el.className = 'lb-fly-card';
    el.style.cssText = `left:${a.x - w / 2}px;top:${a.y - h / 2}px;width:${w}px;height:${h}px`;
    el.innerHTML = `<div class="fly-body">${card ? `<div class="fly-face">${renderPlayCard(card)}</div>` : ''}${!card || flip ? `<div class="fly-back">${renderCardBack()}</div>` : ''}</div>`;
    fxHome().appendChild(el);
    onLaunch?.();
    const start = Math.min(1, from.width / w) * 0.86;
    const finishScale = endScale ?? (card ? 1 : 0.7);
    const lean = Math.max(-14, Math.min(14, (b.x - a.x) * 0.03));
    el.animate([
      { transform: `translate3d(0,0,0) scale(${start}) rotate(${-lean}deg)`, opacity: 1 },
      { transform: `translate3d(${(b.x - a.x) * 0.52}px,${(b.y - a.y) * 0.52 - lift}px,0) scale(1.06) rotate(${lean * 0.6}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate3d(${b.x - a.x}px,${b.y - a.y}px,0) scale(${finishScale}) rotate(0deg)`, opacity: fade ? 0.15 : 1 },
    ], { duration: ms, easing: 'cubic-bezier(0.3, 0.7, 0.25, 1)', fill: 'forwards' }).onfinish = () => { el.remove(); onLand?.(); };
    if (flip && card) {
      el.firstElementChild.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.18 }, { transform: 'rotateY(0deg)', offset: 0.62 }, { transform: 'rotateY(0deg)' }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    }
  });
}

/** Chữ bằng chất lỏng: mỗi chữ cái một mảnh để nhún lệch nhịp và có viền riêng (combat.css .is-liquid). */
const letters = (text) => [...String(text).normalize('NFC')].map((ch, i) => (ch === ' ' ? '<i class="sp"></i>' : `<i data-t="${esc(ch)}" style="--i:${i}">${esc(ch)}</i>`)).join('');
/** Loại chữ nào văng giọt và giọt màu gì. Các loại khác là chữ kim loại, không có giọt. */
const LIQUID = { taunt: 'tide', dmg: 'blood', heal: 'verdant' };

/** Chữ nổi ở một điểm bất kỳ, dùng ngoài trận (đá khỏi phòng). */
export const sayAt = ({ x, y, text, kind = 'dmg' }) => floatText({ left: x - 1, top: y, width: 2, height: 2 }, text, kind);

function floatText(id, text, kind, delay = 0) {
  after(delay, () => {
    const r = typeof id === 'object' ? id : boxOf(id);
    if (!r) return;
    const el = document.createElement('div');
    const wet = LIQUID[kind];
    el.className = `lb-float-pop is-liquid is-${kind}`;
    el.innerHTML = letters(text);
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top + r.height * 0.3}px`;
    fxHome().appendChild(el);
    const half = el.offsetWidth / 2 + 8;
    el.style.left = `${Math.max(half, Math.min(window.innerWidth - half, r.left + r.width / 2))}px`; // ghế sát mép thì chữ không tràn ra ngoài
    if (wet && !isCalm()) {
      const h = el.offsetHeight;
      const at = { x: r.left + r.width / 2, y: r.top + r.height * 0.3 };
      if (kind === 'taunt') play('splash', { x: at.x, y: at.y - h * 0.9, size: el.offsetWidth * 0.95, ms: 760, delay: 60, alpha: 0.75 });
      textDrops({ x: at.x, y: at.y - h * 0.2, w: el.offsetWidth, kind: wet, delay: 150, rise: h * 0.5 });
    }
    el.animate([
      { transform: 'translate(-50%,-10%) scale(0.5)', opacity: 0 },
      { transform: 'translate(-50%,-60%) scale(1.22)', opacity: 1, offset: 0.13 },
      { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: 0.24 },
      { transform: 'translate(-50%,-120%) scale(1)', opacity: 1, offset: 0.74 },
      { transform: 'translate(-50%,-170%) scale(0.96)', opacity: 0 },
    ], { duration: isCalm() ? 1400 : 2100, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' }).onfinish = () => el.remove();
  });
}

/** Rung một phần tử theo hướng đạn tới. */
function jolt(el, dx, dy, power) {
  if (!el?.animate || isCalm()) return;
  const n = Math.hypot(dx, dy) || 1;
  const x = (dx / n) * power;
  const y = (dy / n) * power;
  el.animate([
    { transform: 'translate(0,0)' },
    { transform: `translate(${x}px,${y}px) rotate(${x * 0.18}deg)`, offset: 0.12 },
    { transform: `translate(${-x * 0.55}px,${-y * 0.55}px) rotate(${-x * 0.12}deg)`, offset: 0.34 },
    { transform: `translate(${x * 0.28}px,${y * 0.28}px)`, offset: 0.58 },
    { transform: 'translate(0,0)' },
  ], { duration: 700, easing: 'ease-out' });
}

function mark(id, cls, ms, delay = 0) {
  after(delay, () => {
    const el = seatOf(id);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  });
}

/* ---------- Giữ máu như cũ tới lúc trúng đòn ---------- */
const held = new Map(); // id -> số máu đang giấu
function paintHp(id, hp, Assets) {
  const pips = [...(seatOf(id)?.querySelectorAll('.hp-pips img') || [])];
  const on = pips.find((i) => i.dataset.on === '1')?.getAttribute('src') || seatOf(id)?.dataset.hpOn || Assets.lb.hpPlank(true);
  pips.forEach((img, i) => img.setAttribute('src', i < hp ? on : Assets.lb.hpPlank(false)));
}
function hold(id, amount, hpNow, Assets) {
  held.set(id, (held.get(id) || 0) + amount);
  paintHp(id, hpNow(id) + held.get(id), Assets);
}
function release(id, amount, hpNow, Assets) {
  const left = Math.max(0, (held.get(id) || 0) - amount);
  if (left) held.set(id, left);
  else held.delete(id);
  paintHp(id, hpNow(id) + left, Assets);
}

/* ---------- Xin quẻ ---------- */
const stakes = new Map(); // người -> vật đang treo quanh tàu trong lúc chờ rút bài (luck.js `prop`)
function holdStake(id, cardId) {
  const kind = luckOf(cardId).prop;
  if (!kind || isCalm() || stakes.has(id)) return;
  stakes.set(id, stake({ kind, at: () => boxOf(id) }));
}
function dropStake(id) { stakes.get(id)?.release(); return stakes.delete(id); }
const dropStakes = () => { for (const id of [...stakes.keys()]) dropStake(id); };

/* ---------- Các đòn ---------- */
function impact(kind, at, dir) {
  const big = kind === 'ball' || kind === 'boom';
  burst({ x: at.x, y: at.y, k: big ? 1 : kind === 'heavy' ? 0.8 : 0.62, dir: big ? null : dir + Math.PI });
  splinters({ x: at.x, y: at.y, n: big ? 13 : 7, speed: big ? 460 : 340, dir: dir + Math.PI });
}

function muzzleAt(kind, a, angle, delay) {
  const big = kind === 'ball' || kind === 'heavy';
  const w = big ? 250 : 190;
  const tip = { x: a.x + Math.cos(angle) * w * 0.46, y: a.y + Math.sin(angle) * w * 0.46 };
  play('muzzle', { ...tip, size: w, ms: 230, delay, rot: angle });
  play('muzzle', { ...tip, size: w * 0.86, ms: 170, delay, rot: angle, glow: true, alpha: 0.7 });
  for (const s of [-1, 1]) play('smoke', { x: a.x + Math.cos(angle + s * 0.5) * 34, y: a.y + Math.sin(angle + s * 0.5) * 34, size: big ? 150 : 104, ms: 1150, delay: delay + 50, rise: 30, alpha: 0.7, grow: 0.6, rot: s });
  flash({ x: a.x, y: a.y, r: big ? 230 : 170, ms: 240, delay });
  streaks({ x: a.x, y: a.y, r: big ? 130 : 95, n: 8, dir: angle, ms: 170, delay });
  sparks({ x: a.x, y: a.y, n: big ? 20 : 14, speed: 560, dir: angle, spread: 0.8, ms: 380, delay });
  embers({ x: tip.x, y: tip.y, r: 30, n: 6, delay: delay + 60, rise: 60 });
}

/** Mép ngoài của ghế theo hướng nhắm, để đạn ra từ mạn tàu chứ không từ giữa mặt. */
function muzzlePoint(r, angle) {
  const c = mid(r, 0.5, 0.5);
  return { x: c.x + Math.cos(angle) * r.width * 0.44, y: c.y + Math.sin(angle) * r.height * 0.4 };
}

/** Thanh kiếm hay khẩu súng đang cầm có đổi mặt lá này không (Katana đổi tranh Khai Hỏa!). */
export function faceFor(card, player) {
  if (!card) return card;
  const face = (player?.inPlay || []).map((c) => WEAPON_SHOTS[c.id]?.art?.[card.id]).find(Boolean);
  return face ? { ...card, faceId: face } : card;
}

let busyUntil = 0; // đang diễn tới lúc nào
let tailUntil = 0; // mốc hiệu ứng cuối cùng (tàu chìm, khói, chữ bay, lá bay) tắt hẳn
let lastPending = null;
const sinking = new Set();
const markTail = (ms) => { if (ms > 0) tailUntil = Math.max(tailUntil, Date.now() + ms); };

/** Thời gian còn lại (ms) cho tới khi toàn bộ hoạt cảnh chiến đấu và tàu chìm diễn xong. */
export function combatFxRemainingMs() {
  if (document.hidden) return 0;
  const now = Date.now();
  return Math.max(0, busyUntil - now, tailUntil - now, activeFxRemainingMs());
}

const MAX_SECRET = 4500;
/** Việc mới phải chờ những việc đang diễn bao lâu. Lá xin quẻ do chính mình vừa bấm rút thì diễn ngay, bấm là phải thấy. */
let drewMyself = 0;
export const drawNow = () => { drewMyself = Date.now(); };
function queueLeft(next, prev) {
  const first = (next.fx || []).find((e) => e.n > prev.fxSeq);
  if (['check', 'show'].includes(first?.k) && Date.now() - drewMyself < 3000) return 0;
  const waiting = busyUntil - Date.now();
  return waiting > 0 && waiting < 15000 ? waiting : 0;
}

/** Bao lâu nữa thì lá xin quẻ vừa rút mới ngửa mặt (0: không có lá nào). Trước lúc đó bàn giữ cảnh cũ để không lộ kết quả. */
export function secretMs(prev, next) {
  if (!prev || document.hidden || !next?.fx) return 0;
  let at = queueLeft(next, prev);
  for (const e of next.fx) {
    if (e.n <= prev.fxSeq) continue;
    if (e.k === 'check' || e.k === 'show') return Math.min(MAX_SECRET, at + e.ms * REVEAL + 140); // hàng đợi quá dài thì thà lộ sớm còn hơn để bàn đứng hình
    at += e.ms || 0;
  }
  return 0;
}

/** Diễn những việc mới kể từ lần vẽ trước. `ownCards`: số lá của mình đã tự bay khỏi tay (hand-play.js). */
export function runLoanBienCombatFx({ prev, next, youId, roomCode, Assets, playFoley, cardOf, hpNow, ownCards, skinOf = () => null }) {
  preloadFx((file) => Assets.lb.fx(file));
  if (document.hidden || !next) { busyUntil = 0; tailUntil = 0; return; }
  const deckEl = document.getElementById('lb-draw-deck');
  const discardEl = document.getElementById('lb-discard-pile');
  if (!deckEl || !discardEl) return;
  const deck = deckEl.getBoundingClientRect();
  const discard = discardEl.getBoundingClientRect();
  if (!deck.width) return;
  const sfx = (key, fallback) => playFoley?.(key, fallback);
  const eco = isEco();

  // Vào trận: chia bài cho từng tàu
  if (!prev || prev.roomCode !== roomCode) {
    match += 1;
    clearFx();
    krakenClear();
    stakes.clear();
    held.clear();
    sinking.clear();
    tailUntil = 0;
    lastPending = next.pending?.cardId || null;
    // Chia từng vòng quanh bàn, bài của mình tự bay vào tay (hand-play.js)
    const others = next.players.filter((p) => p.id !== youId);
    const rounds = eco ? 1 : 3;
    for (let round = 0; round < rounds; round += 1) others.forEach((p, i) => {
      const k = round * others.length + i;
      flyCard({ from: deck, to: boxOf(p.id), delay: k * 110, ms: 780, lift: 22, onLaunch: () => { liftTop(deckEl); if (k % 2 === 0) sfx('card_draw'); } });
    });
    busyUntil = Date.now() + rounds * others.length * 110 + 500;
    return;
  }

  // Bàn vừa vẽ lại trong lúc còn đang diễn: che lại máu và tàu chưa kịp chìm
  for (const [id, hp] of held) paintHp(id, hpNow(id) + hp, Assets);
  for (const id of sinking) seatOf(id)?.classList.add('fx-alive');

  const events = (next.fx || []).filter((e) => e.n > prev.fxSeq);
  const playerOf = (id) => next.players.find((p) => p.id === id);
  const oval = document.getElementById('lb-table-oval');
  const arena = oval.getBoundingClientRect();
  const heart = { x: arena.left + arena.width / 2, y: deck.top + deck.height / 2 };
  const styleOf = (e) => {
    if (SHOTS[e.card]) return SHOTS[e.card];
    const shooter = playerOf(e.from);
    const blade = cardOf?.(e.card)?.border === 'brown' && (shooter?.inPlay || []).map((c) => WEAPON_SHOTS[c.id]?.kind).find(Boolean);
    return blade || ((shooter?.range || 1) >= HEAVY_RANGE ? 'heavy' : 'bullet');
  };
  const wake = (delay) => {
    if (krakenUp() || isCalm()) return;
    after(delay, () => {
      sfx('play:stampede', 'hit');
      const size = Math.min(arena.width * 0.5, arena.height * 0.44, 320);
      // Khoảng trống giữa bàn: từ tâm tới mép ghế (kể cả cột trang bị) gần nhất ở ngang chỗ con quái
      const free = [...oval.querySelectorAll('.cap-seat')].flatMap((el) => [el, ...el.querySelectorAll('.gear-badge')]).map((el) => el.getBoundingClientRect())
        .filter((b) => b.width && b.bottom > heart.y - size * 0.25 && b.top < heart.y + size * 0.2)
        .reduce((d, b) => Math.min(d, b.right < heart.x ? heart.x - b.right : b.left > heart.x ? b.left - heart.x : d), arena.width / 2);
      krakenRise({ x: heart.x, y: heart.y - size * 0.12, size, rest: Math.max(0.36, Math.min(1, (free - 4) / (size * 1.12))) });
      jolt(oval, 0, 1, 7);
    });
  };
  const waiting = queueLeft(next, prev);
  let at = waiting; // thời điểm bắt đầu việc kế tiếp

  let calm = at; // lúc việc cuối cùng của Kraken diễn xong
  for (const e of events) {
    if (calm < 0) calm = at;
    if (e.card === 'stampede') calm = -1;
    const span = e.ms || 600;
    if (e.k === 'toss' && e.by && e.by !== e.from) { // bị người khác phá mất một lá
      const from = boxOf(e.by); const to = boxOf(e.from);
      if (isCalm() || !from || !to) flyCard({ from: to, to: discard, card: cardOf?.(e.card), delay: at, ms: 800, onLaunch: () => sfx('card_play') });
      else after(at, () => chopCard(e, { from, to, discard, card: cardOf?.(e.card), ms: span, sfx }));
      at += span;
      continue;
    }
    if (e.k === 'play' || e.k === 'toss') {
      const mine = e.from === youId;
      const already = mine && ownCards?.take(e.card);
      const placed = ['equip', 'jail', 'trap'].includes(e.kind);
      const targetId = e.to || e.from;
      const kraken = e.k === 'play' && e.card === 'stampede';
      const caged = e.k === 'play' && e.kind === 'jail';
      if (already) {
        sfx(`play:${e.card}`, placed ? 'equip' : 'card_play');
        if (placed) after(240, () => pulseGear(targetId));
      }
      else {
        const show = !placed && e.k === 'play' && at < 400 && document.querySelector('.showcase-face')?.getBoundingClientRect();
        const to = placed ? gearBoxOf(targetId) || boxOf(targetId) : show || discard;
        const who = mine ? document.querySelector('.hand-scroll')?.getBoundingClientRect() || boxOf(e.from) : boxOf(e.from);
        if (show) { // lá lớn giữa bàn chỉ hiện khi lá bài bay tới nơi
          const el = document.querySelector('.showcase');
          el.classList.add('is-arriving');
          setTimeout(() => el.classList.remove('is-arriving'), at + 760);
        }
        flyCard({ from: who, to, card: faceFor(cardOf?.(e.card), playerOf(e.from)), flip: !mine, delay: at, ms: e.k === 'play' ? 900 : 700, fade: !show, endScale: placed ? 0.52 : null, onLaunch: () => sfx(`play:${e.card}`, placed ? 'equip' : 'card_play'), onLand: placed ? () => pulseGear(targetId) : null });
        if (!show && !placed) {
          after(at + 560, () => {
            discardEl.classList.remove('is-landing');
            void discardEl.offsetWidth;
            discardEl.classList.add('is-landing');
            setTimeout(() => discardEl.classList.remove('is-landing'), 720);
          });
        }
      }
      if (kraken) wake(at + (already ? 0 : 420));
      if (caged) {
        const lag = already ? 0 : 620;
        after(at + lag, () => { const r = boxOf(e.to); if (r && !isCalm()) cage(r, { mode: 'drop', ms: 1900 }); });
        after(at + lag + 440, () => { sfx('equip'); jolt(plateOf(e.to), 0, 1, 12); floatText(e.to, quip('jail', e.n), 'jail'); });
        mark(e.to, 'is-jailing', at + lag + 430); // song sắt quanh ghế chỉ đóng lại khi lồng đã sập xuống
      }
      at += already && !kraken && !caged ? 160 : span;
      continue;
    }
    if (e.k === 'show') { // lá vừa rút phải lật cho cả bàn xem
      after(at, () => {
        const plate = boxOf(e.to);
        const deckNow = document.getElementById('lb-draw-deck')?.getBoundingClientRect();
        if (plate && deckNow) luckDraw({ e: { ...e, card: 'base_ace_jack' }, cards: [{ card: cardOf?.(e.card), rank: e.rank, suit: e.suit, chosen: true }], deck: deckNow, discard: plate, plate, calm: isCalm(), sfx, onLift: () => liftTop(deckEl) });
      });
      floatText(e.to, luckOf('base_ace_jack').say[e.ok ? 0 : 1], e.ok ? 'dodge' : 'jail', at + span * REVEAL + 120);
      at += span;
      continue;
    }
    if (e.k === 'check') {
      const own = ['stockade', 'powder_keg'].includes(e.card); // lồng và mìn còn diễn tiếp ở việc ngay sau
      after(at, () => {
        const plate = boxOf(e.to);
        const deckNow = document.getElementById('lb-draw-deck')?.getBoundingClientRect();
        const discardNow = document.getElementById('lb-discard-pile')?.getBoundingClientRect();
        if (!plate || !deckNow || !discardNow) return;
        if (e.to) holdStake(e.to, e.card);
        const cards = [{ card: cardOf?.(e.drawn), rank: e.rank, suit: e.suit, chosen: true }];
        if (e.alt && cardOf?.(e.alt.id)) cards.push({ card: cardOf(e.alt.id), rank: e.alt.rank, suit: e.alt.suit, chosen: false });
        luckDraw({ e, cards, deck: deckNow, discard: discardNow, plate, calm: isCalm(), sfx, onLift: () => liftTop(deckEl), onReveal: () => jolt(plateOf(e.to), 0, 1, e.ok ? 3 : 8) });
      });
      const word = luckOf(e.card).say[e.ok ? 0 : 1];
      if (word) floatText(e.to, word, e.ok ? 'dodge' : 'jail', at + span * REVEAL + 120);
      if (!own) after(at + span * 0.9, () => dropStake(e.to));
      at += span;
      continue;
    }
    if (e.k === 'jail') {
      after(at, () => {
        const r = boxOf(e.to);
        dropStake(e.to);
        const landed = true; // song sắt đã đóng quanh ghế từ lúc bị nhốt
        if (r && !isCalm()) cage(r, { mode: e.ok ? 'free' : 'stay', ms: span + 200, landed });
        sfx(e.ok ? 'heal' : 'equip');
      });
      floatText(e.to, quip(e.ok ? 'free' : 'stay', e.n), e.ok ? 'dodge' : 'jail', at + 220);
      at += span;
      continue;
    }
    if (e.k === 'reveal') { // chữ do bảng thời tiết giữa bàn lo (arena.js renderWeatherBanner)
      after(at, () => sfx(e.kind === 'monster' ? 'hit' : 'skill'));
      at += span;
      continue;
    }
    if (e.k === 'omen') {
      floatText(e.to, e.text, 'jail', at);
      at += span;
      continue;
    }
    if (e.k === 'pass') {
      after(at, () => {
        const a = boxOf(e.from);
        const b = boxOf(e.to);
        if (!a || !b) return;
        sfx('equip');
        dropStake(e.from);
        if (isCalm()) return void flyCard({ from: a, to: b, card: cardOf?.(e.card), ms: span });
        mineDrift(mid(a), mid(b), { ms: span + 350, size: Math.max(62, a.width * 0.86), onLand: () => jolt(plateOf(e.to), 0, 1, 7) });
      });
      floatText(e.to, 'Mìn trôi tới!', 'jail', at + span * 0.9);
      at += span;
      continue;
    }
    if (e.k === 'grab') { // quái vật thò xúc tu lấy bài
      const r = boxOf(e.to);
      if (!r) continue;
      const to = mid(r);
      after(at, () => {
        if (isCalm()) return;
        whip({ x: to.x + (to.x < heart.x ? 1 : -1) * Math.min(220, arena.width * 0.32), y: arena.bottom - 10 }, to, { ms: span, strike: 0.42, onHit: () => { sfx('hit'); jolt(plateOf(e.to), 0, 1, 10); } });
      });
      flyCard({ from: r, to: discard, card: cardOf?.(e.card), delay: at + span * 0.45, ms: 900 });
      floatText(e.to, 'Bị cuốn mất 1 lá', 'jail', at + span * 0.42);
      at += span;
      continue;
    }
    if (e.k === 'take') {
      const from = boxOf(e.from);
      const to = boxOf(e.to);
      if (e.kind === 'swap' || isCalm() || !from || !to) {
        flyCard({ from, to: e.to === youId ? document.querySelector('.hand-scroll')?.getBoundingClientRect() : to, delay: at, ms: 1000, onLaunch: () => sfx('card_draw') });
      } else after(at, () => hookCard(e, { from, to, card: cardOf?.(e.card), ms: span, sfx }));
      at += span;
      continue;
    }
    if (e.k === 'heal') {
      const r = boxOf(e.to);
      if (!r) continue;
      const c = mid(r, 0.5, 0.75);
      after(at, () => {
        sfx('heal');
        if (!isCalm()) {
          const pips = [...(seatOf(e.to)?.querySelectorAll('.hp-pips > *') || [])].map((el) => el.getBoundingClientRect()).filter((q) => q.width);
          const hp = hpNow(e.to);
          const fixed = pips.slice(Math.max(0, hp - e.amount), hp); // đúng những vạch vừa đầy lại
          const spots = (fixed.length ? fixed : [{ left: c.x - 14, top: r.bottom - 14, width: 28, height: 20 }]).map((q) => ({ x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width }));
          mend({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, slots: spots });
        }
        floatText(e.to, quip('heal', e.n, e.amount), 'heal');
      });
      mark(e.to, 'is-healed', 1600, at);
      at += span;
      continue;
    }
    if (e.k === 'boom') {
      const r = boxOf(e.to);
      if (r) after(at, () => {
        const c = mid(r);
        const size = Math.max(62, r.width * 0.86);
        dropStake(e.to);
        const wait = isCalm() ? 0 : mineFuse({ ...c, size });
        after(wait, () => { impact('boom', c, -Math.PI / 2); jolt(oval, 0, 1, 7); if (!isCalm()) seaBurst({ ...c, size }); });
      });
      at += Math.min(span, 260); // máu rơi ngay trong tiếng nổ
      continue;
    }
    if (e.k === 'sink') {
      const id = e.to;
      const seat = seatOf(id);
      if (!seat) continue;
      seat.classList.add('fx-alive');
      sinking.add(id);
      markTail(at + 160 + (isCalm() ? 450 : 2550)); // chờ shipSink (2300ms) + sương mờ tàn hẳn
      after(at + 160, () => {
        sinking.delete(id);
        seatOf(id)?.classList.remove('fx-alive');
        const r = boxOf(id);
        if (!r) return;
        const c = mid(r, 0.5, 0.9);
        impact('heavy', mid(r), -Math.PI / 2);
        if (!isCalm()) {
          shipSink({ x: c.x, y: mid(r).y, size: Math.max(120, Math.min(250, r.width * 1.75)) });
          plateOf(id)?.animate([
            { transform: 'none' }, { transform: 'rotate(-7deg) translateY(4px)', offset: 0.25 },
            { transform: 'rotate(5deg) translateY(16px)', offset: 0.6 }, { transform: 'none' },
          ], { duration: 1500, easing: 'ease-in-out' });
        }
      });
      at += span;
      continue;
    }
    if (!['hit', 'dodge', 'clash'].includes(e.k)) continue;

    const target = boxOf(e.to);
    if (!target) continue;
    const source = e.from && e.from !== e.to ? boxOf(e.from) : null;
    const kind = e.k === 'clash' ? 'bullet' : styleOf(e);
    const t0 = at;
    const goal = mid(target);
    const angle = source ? Math.atan2(goal.y - mid(source, 0.5, 0.5).y, goal.x - mid(source, 0.5, 0.5).x) : -Math.PI / 2;
    let fly = 0;
    const look = source ? skinOf(e.from) : null; // món khai hỏa của người bắn
    if (look) extraImage(look.art);
    if (e.k === 'hit') hold(e.to, e.amount, hpNow, Assets);

    // Né: đạn sượt qua mép tàu rồi rơi xuống nước. Trúng hoặc khiên đỡ: đạn tới đúng mặt tàu.
    const miss = e.k === 'dodge' && e.by === 'card';
    const side = goal.x < window.innerWidth / 2 ? 1 : -1;
    const end = miss ? { x: goal.x + side * target.width * 0.86, y: Math.min(window.innerHeight - 40, target.bottom - 6) } : goal;
    if (kind === 'whip') { // Kraken quất xúc tu vào người không đỡ được
      if (!krakenUp()) wake(t0);
      fly = isCalm() ? 0 : FLIGHT_MS.whip;
      if (fly) after(t0, () => {
        const c = krakenAt() || heart;
        const s = Math.sign(goal.x - c.x) || 1;
        const out = (c.size || 200) * 0.6; // mọc từ mặt nước bên hông, không che mặt con quái
        whip({ x: c.x + s * Math.min(out, Math.max(30, Math.abs(goal.x - c.x) * 0.7)), y: c.y + (c.size || 120) * 0.44 }, goal, { ms: 1650, strike: fly / 1650 });
      });
    } else if (source) {
      const from = muzzlePoint(source, Math.atan2(end.y - (source.top + source.height / 2), end.x - (source.left + source.width / 2)));
      const a2 = Math.atan2(end.y - from.y, end.x - from.x);
      fly = FLIGHT_MS[kind] + Math.min(180, Math.hypot(end.x - from.x, end.y - from.y) * 0.18);
      if (isCalm()) fly = 0;
      else if (kind === 'slash') {
        gather({ ...from, r: target.width * 0.7, ms: WINDUP_MS, delay: t0, tone: 'tide' });
        slashWave(from, end, { ms: fly, delay: t0 + WINDUP_MS, size: Math.max(52, target.width * 0.66) });
        after(t0 + WINDUP_MS, () => { sfx('slash', 'card_play'); jolt(plateOf(e.from), Math.cos(a2), Math.sin(a2), 9); });
        fly += 60 + WINDUP_MS;
      } else {
        withSkin(look, () => {
          gather({ ...from, r: target.width * 0.6, ms: WINDUP_MS, delay: t0 });
          muzzleAt(kind, from, a2, t0 + WINDUP_MS);
          shoot(kind, from, end, { ms: fly, delay: t0 + WINDUP_MS + 30, size: kind === 'ball' ? 40 : kind === 'heavy' ? 30 : 23 });
        });
        after(t0 + WINDUP_MS, () => { sfx('shot', 'card_play'); jolt(plateOf(e.from), -Math.cos(a2), -Math.sin(a2), kind === 'bullet' ? 7 : 12); });
        fly += WINDUP_MS;
      }
    }

    const blown = events.some((x) => x.k === 'boom' && x.to === e.to);
    after(t0 + 30 + fly, () => {
      if (e.k === 'hit') {
        release(e.to, e.amount, hpNow, Assets);
        sfx('hit');
        if (isCalm()) { /* chỉ báo số máu */ } else if (kind === 'slash') slashCut({ x: goal.x, y: goal.y, size: target.width * 0.62, angle: angle + 1.1 });
        else if (kind === 'whip') {
          burst({ x: goal.x, y: goal.y, k: 0.82, tone: 'tide' });
          splinters({ x: goal.x, y: goal.y, n: 13, speed: 420, dir: -Math.PI / 2 });
          play('splash', { x: goal.x, y: goal.y - 24, size: target.width * 2.1, ms: 820 });
        } else if (source || !blown) withSkin(look, () => impact(kind, goal, angle));
        jolt(plateOf(e.to), Math.cos(angle), Math.sin(angle), kind === 'bullet' ? 10 : 15);
        if (kind !== 'bullet') jolt(oval, Math.cos(angle), Math.sin(angle), 5);
        if (!isCalm()) bleed({ x: goal.x, y: goal.y, size: target.width, at: () => boxOf(e.to), dir: angle, amount: look ? 0.35 : e.amount, seed: e.n });
        if (look && !isCalm()) scatter(look.art, { x: goal.x, y: goal.y, r: target.width * 0.9, n: kind === 'bullet' ? 14 : 20 });
        floatText(e.to, quip('hit', e.n, e.amount), 'dmg');
        if (e.to === youId) hurtEdge();
      } else if (e.k === 'dodge' && miss) {
        sfx('dodge');
        if (!isCalm()) {
          play('splash', { x: end.x, y: end.y - 40, size: 150, ms: 820 });
          ring({ x: end.x, y: end.y, r: 62, color: '150,225,245', squash: 0.34, ms: 620 });
        }
        floatText(e.to, quip('dodge', e.n), 'taunt');
      } else if (e.k === 'dodge') {
        sfx('dodge');
        if (e.by === 'plate') stamp(extraImage(statusIcon('iron_plate')), { x: goal.x, y: goal.y, size: target.width * 0.86 });
        flash({ x: goal.x, y: goal.y, r: target.width * 1.3, ms: 260, color: '120,205,255' });
        streaks({ x: goal.x, y: goal.y, r: target.width * 1.05, n: 13, tone: 'tide', dir: angle + Math.PI });
        ring({ x: goal.x, y: goal.y, r: target.width * 0.8, color: '140,215,255', ms: 460, width: 7 });
        embers({ x: goal.x, y: goal.y, r: target.width * 0.5, n: 8, tone: 'tide', rise: 50 });
        freeze(FREEZE_MS);
        sparks({ x: goal.x, y: goal.y, n: 28, speed: 520, dir: angle + Math.PI, spread: 1.9 });
        if (kind === 'whip') krakenHurt();
        floatText(e.to, quip(e.by === 'plate' ? 'plate' : 'push', e.n), 'dodge');
      } else {
        burst({ x: goal.x, y: goal.y, k: 0.42 });
      }
    });
    if (miss && !isCalm()) { // tàu bẻ lái né sang phía ngược lại đúng lúc đạn tới, rồi lắc lư trêu
      after(t0 + Math.max(0, fly - 260), () => plateOf(e.to)?.animate([
        { transform: 'none' }, { transform: `translateX(${-side * 22}px) rotate(${-side * 7}deg)`, offset: 0.24 },
        { transform: `translateX(${-side * 16}px) rotate(${-side * 3}deg)`, offset: 0.42 }, { transform: 'rotate(5deg)', offset: 0.56 }, { transform: 'rotate(-5deg)', offset: 0.68 },
        { transform: 'rotate(4deg)', offset: 0.8 }, { transform: 'rotate(-2deg)', offset: 0.9 }, { transform: 'none' },
      ], { duration: 1500, easing: 'ease-in-out' }));
    }
    mark(e.to, e.k === 'hit' ? 'is-hit' : 'is-dodge-flash', 1000, t0 + fly);
    at += Math.max(span, fly + 200);
  }

  // Kraken lặn xuống khi cả bàn đã đỡ xong
  const pend = next.pending?.cardId || null;
  if (pend === 'stampede') { if (!krakenUp() && !events.length) wake(at); } else if (lastPending === 'stampede' || krakenUp() || events.some((e) => e.card === 'stampede')) after((calm < 0 ? at : calm) + 150, krakenLeave);
  lastPending = pend;
  const luck = next.pending?.type === 'luck' ? next.pending : null;
  if (luck) after(at, () => holdStake(luck.targetId, luck.luckCard));
  else if (!events.length && waiting <= 0) dropStakes();
  busyUntil = Date.now() + at;
  if (events.length) markTail(at + (isCalm() ? 350 : 950));

  // Rút bài: ai có thêm bao nhiêu lá thì bấy nhiêu lá bay từ chồng bài tới người đó (bài của mình tự bay vào tay)
  let drew = false;
  for (const p of next.players) {
    const spent = events.filter((e) => (e.k === 'toss' || (e.k === 'play' && !e.inPlay)) && e.from === p.id && !e.by).length;
    const taken = events.filter((e) => e.k === 'take' && e.to === p.id).length - events.filter((e) => e.k === 'take' && e.from === p.id).length;
    const gain = Math.min(eco ? 2 : 3, (p.handCount ?? 0) - (prev.hands[p.id] ?? 0) + spent - taken);
    if (gain <= 0 || next.deckCount >= prev.deckCount) continue;
    drew = true;
    if (p.id === youId) continue;
    for (let i = 0; i < gain && !isCalm(); i += 1) drawToSeat({ from: deck, to: boxOf(p.id), chip: seatOf(p.id)?.querySelector('.cap-chip.is-hand'), delay: at + i * 200, onStart: () => { liftTop(deckEl); sfx('card_draw'); } });
  }
  const badge = document.getElementById('lb-deck-count-badge');
  const pop = (delay) => after(delay, () => {
    badge?.classList.add('is-pop');
    setTimeout(() => badge?.classList.remove('is-pop'), 340);
  });
  if (next.deckCount > prev.deckCount + 3) { // chồng rút cạn: gom chồng bỏ về rồi xào
    for (let i = 0; i < (eco ? 3 : 7); i += 1) flyCard({ from: discard, to: deck, delay: at + i * 90, ms: 700, lift: 46, fade: false });
    after(at + 800, () => { sfx('shuffle'); riffle(deckEl, { rounds: 2 }); });
    pop(at + 800);
  } else if (drew) pop(at);

  // Kỹ năng thuyền trưởng vừa kích hoạt
  const sk = next.lastSkillTrigger;
  if (sk?.id && sk.id !== prev.lastSkillId) {
    after(at, () => {
      const r = seatOf(sk.playerId)?.getBoundingClientRect();
      if (!r) return;
      sfx(`captain:${sk.characterId}`, 'skill');
      const face = boxOf(sk.playerId);
      if (face && !isCalm()) captainCall({ ...mid(face), w: face.width });
      const el = document.createElement('div');
      el.className = `lb-skill-trigger-toast is-${sk.kind || 'passive'}`;
      el.innerHTML = `<b>${esc(sk.characterName || 'Kỹ năng')}</b><span>${esc(sk.titleVi || '')}</span>`;
      el.style.left = `${Math.max(90, Math.min(window.innerWidth - 90, r.left + r.width / 2))}px`;
      const c = mid(face || r);
      const clear = (face || r).width * 0.98; // nửa bề ngang vành bánh lái
      const below = c.y - clear < 92;
      if (below) el.classList.add('is-below');
      el.style.top = `${below ? c.y + clear : c.y - clear}px`;
      fxHome().appendChild(el);
      requestAnimationFrame(() => el.classList.add('is-shown'));
      setTimeout(() => el.classList.remove('is-shown'), 2100);
      setTimeout(() => el.remove(), 2500);
    });
  }
}

/** Quăng móc câu sang tàu kia, lá bài mắc vào móc rồi bị kéo về. Lá đang để ngửa thì thấy rõ mặt. */
function hookCard(e, { from, to, card, ms, sfx }) {
  const a = mid(to, 0.5, 0.45);
  const b = mid(from, 0.5, 0.5);
  const w = Math.max(54, Math.min(92, from.width * 0.66));
  let el = null;
  sfx('card_play');
  hookPull(a, b, {
    ms, size: Math.max(56, Math.min(92, from.width * 0.72)),
    onCatch() {
      sfx('hit');
      jolt(plateOf(e.from), a.x - b.x, a.y - b.y, 12);
      floatText(e.from, quip('steal', e.n), 'jail');
      sparks({ x: b.x, y: b.y, n: 12, speed: 320 });
      el = document.createElement('div');
      el.className = 'lb-fly-card';
      el.style.cssText = `left:${-w / 2}px;top:${-w * 0.2}px;width:${w}px;height:${w * 4 / 3}px`;
      el.innerHTML = `<div class="fly-body"><div class="fly-face">${card ? renderPlayCard(card) : renderCardBack()}</div></div>`;
      el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`;
      fxHome().appendChild(el);
      setTimeout(() => el?.remove(), ms + 400);
    },
    onMove(x, y, k) { if (el) el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.sin(k * 16) * 9 * k}deg)`; },
    onDone() { el?.remove(); el = null; sfx('card_draw'); },
  });
}

/** Lá Phá Hoại: rìu bổ vỡ thùng, lá bị phá bay lên, chẻ làm đôi rồi hai nửa rơi về chồng bỏ. */
function chopCard(e, { from, to, discard, card, ms, sfx }) {
  const a = mid(from, 0.5, 0.45); const b = mid(to, 0.5, 0.52); const w = Math.max(56, Math.min(96, to.width * 0.68)); const h = (w * 4) / 3;
  axeChop(a, b, {
    ms, size: Math.max(70, Math.min(124, to.width * 0.86)),
    onLand: () => { sfx('equip'); jolt(plateOf(e.from), 0, 1, 4); },
    onHit() {
      sfx('play:rustle', 'hit'); jolt(plateOf(e.from), b.x - a.x, 60, 13); floatText(e.from, quip('chop', e.n), 'jail', 420);
      const goal = { x: discard.left + discard.width / 2 - b.x, y: discard.top + discard.height / 2 - b.y }; const face = card ? renderPlayCard(card) : renderCardBack(); const rest = ms * 0.5 + 260;
      for (const s of [-1, 1]) {
        const el = document.createElement('div'); el.className = 'lb-fly-card';
        el.style.cssText = `left:${b.x - w / 2}px;top:${b.y - h / 2}px;width:${w}px;height:${h}px;clip-path:${s < 0 ? 'polygon(0 0,58% 0,46% 26%,56% 50%,43% 76%,50% 100%,0 100%)' : 'polygon(58% 0,100% 0,100% 100%,50% 100%,43% 76%,56% 50%,46% 26%)'}`;
        el.innerHTML = `<div class="fly-body"><div class="fly-face">${face}</div></div>`; fxHome().appendChild(el);
        const at = (x, y, r, k = 1) => `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${k})`;
        el.animate([{ transform: at(0, 0, 0, 0.5), opacity: 0 }, { transform: at(0, -h * 0.62, 0, 1.12), opacity: 1, offset: 0.22, easing: 'cubic-bezier(0.3,0,0.6,1)' }, { transform: at(s * w * 0.09, -h * 0.66, s * 5, 1.12), opacity: 1, offset: 0.46 }, { transform: at(goal.x * 0.45 + s * w * 0.5, goal.y * 0.45 - h * 0.2, s * 38, 0.95), opacity: 1, offset: 0.74 }, { transform: at(goal.x + s * w * 0.12, goal.y, s * 12, 0.8), opacity: 0 }], { duration: rest, fill: 'both' }).onfinish = () => el.remove();
      }
    },
  });
}

/** Mép màn hình lóe đỏ khi chính mình trúng đòn. */
function hurtEdge() {
  const el = document.createElement('div');
  el.className = 'lb-hurt-edge';
  fxHome().appendChild(el);
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' }).onfinish = () => el.remove();
  navigator.vibrate?.(60);
}

