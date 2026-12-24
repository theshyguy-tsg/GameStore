/**
 * Loạn Biển — Cầm bài: rê xem, kéo thả để đánh, lá mới bay vào tay, các lá còn lại trượt khép chỗ trống.
 *
 * Mỗi lá có hai lớp. Lớp ngoài (.lb-hand-card) là vùng bấm và đứng yên một chỗ; lớp trong (.hc-body) mới nhấc lên, phóng to.
 * Nhờ vậy lá không bao giờ chạy khỏi con trỏ rồi giật qua giật lại.
 * Không chứa luật: mọi câu hỏi "được không, nhắm ai" hỏi lại app.js qua `hooks`.
 *
 * hooks: { can() → có được cầm bài lúc này không, pick(uid) → chọn lá và trả về ý định { targets, reason, need, respond },
 *          tap(uid) → ngón tay vừa chạm một lá, drop(uid, seatId) → true nếu đã đánh, cancel(),
 *          targetRect?(uid, seatId) → khung đích thay cho chồng bỏ (trang bị bay vào ô trang bị) }
 */
import { Assets } from '../../assets-registry.js?v=20270119m';
import { isCalm as calm } from '../../motion/level.js?v=20270119m';
const HOLD_MOVE = 7;
const TAP_MOVE = 22; // ngón tay run chừng này vẫn là chạm
const TAP_MS = 600;
const cardEl = (uid) => document.querySelector(`.lb-hand-card[data-card="${CSS.escape(uid)}"]`);
const tray = () => document.querySelector('.hand-tray');

export function createHandPlay(hooks) {
  let press = null; // đang nhấn, chưa biết là chạm hay kéo
  let drag = null;
  let swallow = 0;
  let tapped = 0; // ngón tay đã được tính là chạm, cú click trình duyệt gửi theo sau thì bỏ
  const sent = []; // lá của mình đã tự bay khỏi tay, để hiệu ứng trận không cho bay thêm lần nữa

  /* ---------- Kéo thả ---------- */
  function begin(e) {
    const el = cardEl(press.uid);
    const body = el?.querySelector('.hc-body');
    if (!body) return void (press = null);
    const box = body.getBoundingClientRect();
    const intent = hooks.pick(press.uid);
    const ghost = document.createElement('div');
    ghost.className = 'hc-ghost';
    const w = Math.min(150, body.offsetWidth * 1.12);
    ghost.style.width = `${w}px`;
    ghost.append(body.querySelector('.lbk').cloneNode(true));
    document.body.append(ghost);
    const now = cardEl(press.uid); // pick() vẽ lại bàn, nút vẫn là nút cũ nhưng lấy lại cho chắc
    now?.classList.add('is-held');
    document.documentElement.classList.add('is-card-drag');
    const home = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    drag = { uid: press.uid, intent, ghost, home, w, h: w * 4 / 3, x: home.x, y: home.y, tx: e.clientX, ty: e.clientY, rot: 0, scale: 1, seat: null, last: performance.now(), aim: null };
    if (intent.targets) {
      drag.aim = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      drag.aim.setAttribute('class', 'hc-aim');
      drag.aim.innerHTML = '<path class="aim-back"/><path class="aim-line"/><path class="aim-twist"/><g class="aim-mark"><image href="' + Assets.lb.fx('fx_helm.webp') + '" x="-38" y="-38" width="76" height="76"/><circle r="4"/><path d="M0-20v11M0 20v-11M-20 0h11M20 0h-11"/></g>';
      document.body.append(drag.aim);
    }
    press = null;
    drag.frame = requestAnimationFrame(step);
  }

  function step(now) {
    if (!drag) return;
    const d = drag;
    const dt = Math.min(0.05, (now - d.last) / 1000);
    d.last = now;
    const top = tray()?.getBoundingClientRect().top ?? window.innerHeight;
    const over = d.ty < top - 6;
    // Lá cần nhắm thì dừng ở mép khay, mũi tên đi tiếp tới con trỏ
    const goal = d.aim && over ? { x: d.home.x + (d.tx - d.home.x) * 0.12, y: top - d.h * 0.18 } : { x: d.tx, y: d.ty - (d.touch ? d.h * 0.42 : d.h * 0.1) };
    const k = 1 - Math.exp(-dt * 24);
    const px = d.x;
    d.x += (goal.x - d.x) * k;
    d.y += (goal.y - d.y) * k;
    const lean = Math.max(-16, Math.min(16, ((d.x - px) / Math.max(dt, 0.004)) * 0.014));
    d.rot += (lean - d.rot) * (1 - Math.exp(-dt * 14));
    d.scale += ((over ? 1.08 : 1) - d.scale) * k;
    d.ghost.style.transform = `translate3d(${d.x - d.w / 2}px,${d.y - d.h / 2}px,0) rotate(${d.rot.toFixed(2)}deg) scale(${d.scale.toFixed(3)})`;
    d.ghost.classList.toggle('is-ready', over && !d.aim && !d.intent.reason);
    if (d.aim) drawAim(d, over);
    d.frame = requestAnimationFrame(step);
  }

  function drawAim(d, over) {
    const seat = over ? seatAt(d.tx, d.ty) : null;
    const good = seat && d.intent.targets[seat.dataset.seat] === '';
    if (seat !== d.seat) {
      d.seat?.classList.remove('is-aimed');
      if (good) { seat.classList.add('is-aimed'); navigator.vibrate?.(12); }
      d.seat = seat;
    }
    d.aim.classList.toggle('is-on', over);
    d.aim.classList.toggle('is-locked', Boolean(good));
    let to = { x: d.tx, y: d.ty };
    if (good) {
      const r = (seat.querySelector('.cap-plate') || seat).getBoundingClientRect();
      to = { x: r.left + r.width / 2, y: r.top + r.height * 0.42 };
    }
    const from = { x: d.x, y: d.y - d.h * 0.42 };
    const path = `M${from.x} ${from.y}Q${(from.x + to.x) / 2} ${Math.min(from.y, to.y) - Math.abs(to.x - from.x) * 0.12 - 26} ${to.x} ${to.y}`;
    d.aim.children[0].setAttribute('d', path);
    d.aim.children[1].setAttribute('d', path);
    d.aim.children[2].setAttribute('d', path);
    d.aim.children[3].setAttribute('transform', `translate(${to.x} ${to.y})`);
  }

  const seatAt = (x, y) => document.elementsFromPoint(x, y).map((n) => n.closest?.('.cap-seat[data-seat]')).find(Boolean) || null;

  function finish(played, seatId = null) {
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.frame);
    d.seat?.classList.remove('is-aimed');
    d.aim?.remove();
    document.documentElement.classList.remove('is-card-drag');
    const el = cardEl(d.uid);
    if (played) {
      fly(d.ghost, d.uid, hooks.targetRect?.(d.uid, seatId) || null);
      return;
    }
    const back = el?.querySelector('.hc-body')?.getBoundingClientRect();
    const done = () => { d.ghost.remove(); cardEl(d.uid)?.classList.remove('is-held'); };
    if (!back || calm()) return done();
    d.ghost.animate([{ transform: d.ghost.style.transform }, { transform: `translate3d(${back.left + back.width / 2 - d.w / 2}px,${back.top + back.height / 2 - d.h / 2}px,0) scale(${back.width / d.w})` }], { duration: 240, easing: 'cubic-bezier(0.25, 1.1, 0.4, 1)', fill: 'forwards' }).onfinish = done;
  }

  /** Lá rời tay: bay tới ô trang bị (nếu là bài trang bị/giam/bẫy) hoặc tới chồng bỏ giữa bàn. */
  function fly(ghost, uid, goalRect = null) {
    const el = cardEl(uid);
    el?.classList.remove('is-held');
    el?.classList.add('is-leaving');
    sent.push({ id: el?.dataset.cardId, at: Date.now() });
    setTimeout(() => cardEl(uid)?.classList.remove('is-leaving'), 1800); // máy chủ vẫn để lá trên tay thì trả lại chỗ cũ
    const goal = goalRect || (document.getElementById('lb-discard-pile') || document.getElementById('lb-table-oval'))?.getBoundingClientRect();
    if (!goal || calm()) return ghost.remove();
    const w = ghost.offsetWidth;
    const scale = Math.max(0.28, Math.min(1.15, goal.width / w));
    const tx = goal.left + goal.width / 2 - w / 2;
    const ty = goal.top + goal.height / 2 - w * 2 / 3;
    ghost.classList.remove('is-ready');
    ghost.animate([
      { transform: ghost.style.transform, opacity: 1 },
      { transform: `translate3d(${tx}px,${ty}px,0) rotate(0deg) scale(${scale.toFixed(3)})`, opacity: 1, offset: 0.86 },
      { transform: `translate3d(${tx}px,${ty}px,0) rotate(0deg) scale(${(scale * 0.92).toFixed(3)})`, opacity: 0 },
    ], { duration: goalRect ? 380 : 340, easing: 'cubic-bezier(0.3, 0.75, 0.3, 1)', fill: 'forwards' }).onfinish = () => ghost.remove();
  }

  /** Đánh bằng nút bấm hoặc chạm vào tàu: lá cũng rời tay ngay, không đợi máy chủ trả lời. */
  function launch(uid, seatId = null) {
    const el = cardEl(uid);
    const body = el?.querySelector('.hc-body');
    if (!body || el.classList.contains('is-leaving')) return;
    const r = body.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'hc-ghost';
    ghost.style.width = `${body.offsetWidth}px`;
    ghost.append(body.querySelector('.lbk').cloneNode(true));
    ghost.style.transform = `translate3d(${r.left + r.width / 2 - body.offsetWidth / 2}px,${r.top + r.height / 2 - body.offsetHeight / 2}px,0) scale(${r.width / body.offsetWidth})`;
    document.body.append(ghost);
    fly(ghost, uid, hooks.targetRect?.(uid, seatId) || null);
  }

  /** Máy chủ không nhận nước vừa đi: trả lá về tay. */
  function restore() {
    document.querySelectorAll('.lb-hand-card.is-leaving').forEach((el) => el.classList.remove('is-leaving'));
    sent.length = 0;
  }

  /* ---------- Bắt chuột và ngón tay ---------- */
  const slide = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('.lb-hand-card[data-card]') || null;
    document.querySelectorAll('.lb-hand-card.is-peek').forEach((n) => n !== el && n.classList.remove('is-peek'));
    el?.classList.add('is-peek');
    return el;
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.button || drag) return;
    const el = e.target.closest?.('.lb-hand-card[data-card]');
    if (!el || el.classList.contains('is-leaving')) return;
    press = { uid: el.dataset.card, first: el.dataset.card, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, at: Date.now(), touch: e.pointerType !== 'mouse', id: e.pointerId };
    if (press.touch) el.classList.add('is-peek');
  });
  document.addEventListener('pointermove', (e) => {
    if (drag) {
      drag.tx = e.clientX;
      drag.ty = e.clientY;
      return;
    }
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    press.far = Math.max(press.far, Math.hypot(e.clientX - press.x0, e.clientY - press.y0));
    if (Math.hypot(dx, dy) < HOLD_MOVE) return;
    if (press.touch && !(dy < -12 && -dy > Math.abs(dx) * 0.7)) { // vuốt ngang: lướt xem từng lá
      const el = slide(e.clientX, e.clientY);
      if (el && el.dataset.card !== press.uid) Object.assign(press, { uid: el.dataset.card, x: e.clientX, y: e.clientY });
      press.slid = true;
      return;
    }
    if (!hooks.can()) return;
    const touch = press.touch;
    begin(e);
    if (drag) drag.touch = touch;
  });
  const up = (e) => {
    if (press) {
      const p = press;
      press = null;
      if (p.touch) {
        tapped = Date.now();
        const zoomed = document.getElementById('lb-card-zoom-modal'); // giữ lâu đã mở lá ra xem
        if (e.type === 'pointerup' && p.far < TAP_MOVE && Date.now() - p.at < TAP_MS && !zoomed) hooks.tap(p.first);
        tapped = Date.now();
      } else if (p.slid) swallow = Date.now();
      if (e.pointerType !== 'mouse') setTimeout(() => document.querySelectorAll('.lb-hand-card.is-peek').forEach((n) => n.classList.remove('is-peek')), 60);
      return;
    }
    if (!drag) return;
    swallow = Date.now();
    document.querySelectorAll('.lb-hand-card.is-peek').forEach((n) => n.classList.remove('is-peek'));
    const top = tray()?.getBoundingClientRect().top ?? window.innerHeight;
    if (e.type === 'pointercancel' || e.clientY > top - 6) {
      hooks.cancel();
      return finish(false);
    }
    const droppedSeat = seatAt(e.clientX, e.clientY)?.dataset.seat || null;
    finish(hooks.drop(drag.uid, droppedSeat), droppedSeat);
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  // Thả chuột sau khi kéo cũng sinh ra một cú bấm: bỏ qua để lá không bị chọn lại
  document.addEventListener('click', (e) => {
    const onCard = e.target.closest?.('.lb-hand-card, .hand-scroll');
    const echo = onCard && Date.now() - tapped < 700; // đã xử lý ở pointerup
    if (!echo && (Date.now() - swallow > 250 || e.target.closest?.('button'))) return; // nút bấm thì không bao giờ nuốt
    swallow = 0;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  /* ---------- Vẽ lại mà không giật ---------- */
  /** Nhớ chỗ từng lá trước khi vẽ. */
  function before() {
    const cards = document.querySelectorAll('.lb-hand-card[data-card]');
    return cards.length ? new Map([...cards].map((el) => [el.dataset.card, el.getBoundingClientRect().left])) : null;
  }
  /** Sau khi vẽ: lá cũ trượt từ chỗ cũ, lá mới bay vào từ chồng rút. `deal`: chia cả tay bài. */
  function settle(was, deal = false) {
    if (calm()) return;
    const deck = document.getElementById('lb-draw-deck')?.getBoundingClientRect();
    let k = 0;
    document.querySelectorAll('.lb-hand-card[data-card]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const old = deal ? undefined : was?.get(el.dataset.card);
      if (old !== undefined) {
        if (Math.abs(old - r.left) > 1) el.animate([{ transform: `translateX(${old - r.left}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.25, 0.9, 0.3, 1)' });
        return;
      }
      if (!was && !deal) return;
      if (!deck?.width) return;
      const body = el.querySelector('.hc-body');
      const s = Math.min(1, deck.width / (body.offsetWidth || 100));
      body.animate([
        { transform: `translate(${deck.left + deck.width / 2 - r.left - body.offsetWidth / 2}px,${deck.top + deck.height / 2 - r.top - body.offsetHeight / 2}px) scale(${s}) rotate(-10deg)`, opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: 'translate(0,-16px) scale(1.04) rotate(2deg)', opacity: 1, offset: 0.78 },
        { transform: 'translate(0,calc(var(--fan-y) * 1)) rotate(var(--fan-deg))', opacity: 1 },
      ], { duration: 520, delay: k * 95, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'backwards' });
      k += 1;
    });
    if (drag && !cardEl(drag.uid)) finish(false); // lá đang cầm vừa bị lấy mất
  }

  return {
    before, settle, launch, restore,
    dragging: () => Boolean(drag),
    /** Hiệu ứng trận hỏi: lá này của mình đã bay rồi phải không? */
    take(cardId) {
      const i = sent.findIndex((s) => s.id === cardId && Date.now() - s.at < 4000);
      if (i < 0) return false;
      sent.splice(i, 1);
      return true;
    },
  };
}
