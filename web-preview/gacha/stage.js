/**
 * Màn mở Hộp Bí Ẩn. Chỉ lo phần diễn: nhận kết quả máy chủ đã quyết, không tự quay số.
 *
 *   openBox({ results, tiers, sfx }) -> Promise, xong khi người chơi bấm Xong
 *     results  [{ name, img, tier, isNew, refund }]  1 hoặc 10 món
 *     tiers    { id: { label, color, glow } }, thứ tự từ thường tới hiếm
 *     capsule  bậc của viên nang ('xu', 'rare'...): mở viên nang từ máy quay thay cho hộp gỗ (features/gacha.js)
 *
 *   1. thả    hộp gỗ rơi xuống bàn, chờ người chơi chạm
 *   2. gieo   xúc xắc Tụ Bàn bay tới gõ vào hộp
 *   3. rung   hộp rung ba nhịp, ánh sáng ở khe đổi màu dần lên bậc cao nhất có trong lượt này
 *   4. mở     nắp bật, cột sáng và hạt bay ra, các lá bay lên thành hàng, còn úp
 *   5. lật    chạm từng lá hoặc Lật hết. Lá Truyền Thuyết có màn riêng: tối nền, tia vàng, lật chậm
 *
 * Chạm lúc đang diễn thì đi nhanh gấp ba. Máy bật giảm chuyển động thì hiện thẳng các lá đã lật.
 */
import { isCalm, isEco } from '../motion/level.js?v=20270131w';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PET = '/assets/platform/brand/mascot_king_face.webp?v=20270131w';
const CAP = (tier, part) => `/assets/platform/hub/gacha/nang_${tier}_${part}.webp?v=20270131w`;

/** Hộp 3D bằng CSS: thân năm mặt, nắp năm mặt có bản lề ở mép sau. */
const BOX = `
  <div class="gx-shadow"></div>
  <div class="gx-box"><div class="gx-tilt"><div class="gx-body"><i class="f"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="in"></i></div>
    <div class="gx-glow"></div>
    <div class="gx-lid"><i class="t"><img src="${PET}" alt="" /></i><i class="f"><u></u></i><i class="b"></i><i class="l"></i><i class="r"></i></div></div></div>`;

/** Hạt sáng vẽ trên một canvas phủ màn. Mỗi hạt tự rơi và tắt; không còn hạt thì ngừng vẽ. */
function sparks(canvas) {
  const g = canvas.getContext('2d');
  const k = Math.min(devicePixelRatio || 1, isEco() ? 1 : 2);
  const fit = () => { canvas.width = innerWidth * k; canvas.height = innerHeight * k; };
  fit();
  let list = [];
  let last = 0;
  let id = 0;
  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
    last = now;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.globalCompositeOperation = 'lighter';
    list = list.filter((p) => (p.t += dt) < p.life);
    for (const p of list) {
      p.vy += p.fall * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.t / p.life;
      g.globalAlpha = Math.min(1, a * 1.6) * (p.flick ? 0.55 + 0.45 * Math.sin(p.t * 26 + p.x) : 1);
      g.fillStyle = p.color;
      const r = p.r * (0.35 + 0.65 * a);
      if (p.star) { g.beginPath(); for (let i = 0; i < 8; i += 1) { const q = i % 2 ? r * 0.34 : r * 1.7; g.lineTo(p.x + Math.cos((i * Math.PI) / 4) * q, p.y + Math.sin((i * Math.PI) / 4) * q); } g.fill(); }
      else { g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); }
    }
    id = list.length ? requestAnimationFrame(frame) : 0;
  }
  return {
    burst(x, y, color, { n = 40, speed = 420, up = 0.6, fall = 620, life = 1.1, r = 3.2, spread = Math.PI * 2, star = 0.35, drag = 0.9 } = {}) {
      const many = Math.round(n * (isEco() ? 0.5 : 1));
      for (let i = 0; i < many; i += 1) {
        const a = -Math.PI / 2 + rnd(-spread / 2, spread / 2);
        const s = speed * rnd(0.25, 1);
        list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * up * 0.3, fall, drag, t: 0, life: life * rnd(0.5, 1.1), r: r * rnd(0.5, 1.3), color: Math.random() < 0.3 ? '#fff6d8' : color, star: Math.random() < star, flick: Math.random() < 0.5 });
      }
      if (!id) { last = performance.now(); id = requestAnimationFrame(frame); }
    },
    stop() { cancelAnimationFrame(id); list = []; },
  };
}

export function openBox({ results, tiers, capsule = null, sfx = () => {} }) {
  const noteOf = (r) => (r.gold ? 'Vào ví của bạn' : r.isNew ? 'Món mới' : `Đã có, hoàn ${r.refund} xu`);
  const order = Object.keys(tiers);
  const rank = (r) => order.indexOf(r.tier);
  const best = Math.max(...results.map(rank));
  const top = order.at(-1);
  const calm = isCalm();
  const many = results.length > 1;
  const root = document.createElement('div');
  root.className = `gx ${many ? 'is-many' : ''}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Mở quà');
  root.innerHTML = `
    <div class="gx-room"></div><div class="gx-rays"></div><div class="gx-dim"></div>
    <div class="gx-stand ${capsule ? 'is-cap' : ''}">${capsule ? `<div class="gx-shadow"></div><div class="gx-box"><div class="gx-burst"></div><img class="gx-half is-low" src="${CAP(capsule, 'duoi')}" alt="" /><img class="gx-half is-top" src="${CAP(capsule, 'tren')}" alt="" /></div>` : BOX}<div class="gx-beam"></div></div>
    <img class="gx-die" src="${PET}" alt="" />
    <div class="gx-cards">${results.map((r, i) => `
      <button type="button" class="gx-card" data-i="${i}" data-tier="${esc(r.tier)}" style="--c:${tiers[r.tier].color}" aria-label="Lá ${i + 1}, đang úp">
        <span class="gx-in"><span class="gx-back"><img src="${PET}" alt="" /></span>
          <span class="gx-face"><em>${esc(tiers[r.tier].label)}</em><span class="gx-pic"><img src="${esc(r.img)}" alt="" /></span><b>${esc(r.name)}</b><small>${esc(noteOf(r))}</small></span></span>
      </button>`).join('')}</div>
    <canvas class="gx-fx" aria-hidden="true"></canvas><div class="gx-flash"></div>
    <p class="gx-say" role="status">Chạm để mở</p>
    <div class="gx-foot"><button type="button" class="pg-btn" data-gx="all" hidden>Lật hết</button><button type="button" class="pg-btn is-main" data-gx="done" hidden>Xong</button></div>`;
  document.body.append(root);
  const $ = (q) => root.querySelector(q);
  const fx = sparks($('.gx-fx'));
  const cards = [...root.querySelectorAll('.gx-card')];
  let closed = results.length;
  let speed = 1;
  let phase = 'drop';
  const running = new Set();
  /** Chạy một hoạt ảnh theo tốc độ chung; chạm để đi nhanh thì mọi hoạt ảnh đang chạy cùng tăng tốc. */
  const run = (el, frames, o) => { const a = el.animate(frames, { fill: 'both', ...o }); a.playbackRate = speed; running.add(a); return a.finished.catch(() => {}).then(() => running.delete(a)); };
  const pause = async (ms) => { for (let left = ms; left > 0; left -= 30 * speed) await wait(30); };
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const glow = (i) => { const t = tiers[order[i]]; root.style.setProperty('--glow', t.color); };
  const say = (text) => { $('.gx-say').textContent = text; };

  async function flip(card) {
    if (card.dataset.open) return;
    card.dataset.open = '1';
    const r = results[Number(card.dataset.i)];
    const inner = card.firstElementChild;
    const color = tiers[r.tier].color;
    const [x, y] = centre(card);
    if (r.tier === top && !calm) {
      sfx('legend');
      say('');
      card.classList.add('is-star');
      root.classList.add('is-star');
      glow(order.length - 1);
      await run(card, [{ transform: 'none' }, { transform: `translate(${innerWidth / 2 - x}px, ${innerHeight * 0.44 - y}px) scale(${many ? 1.9 : 1.12})` }], { duration: 520, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
      for (let i = 0; i < 3; i += 1) { fx.burst(innerWidth / 2, innerHeight * 0.44, color, { n: 14, speed: 260 + i * 130, fall: 60, life: 0.8 }); await run(inner, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${(i % 2 ? -1 : 1) * (10 + i * 9)}deg) scale(${1.03 + i * 0.02})` }, { transform: 'rotateY(0deg)' }], { duration: 250 }); }
      fx.burst(innerWidth / 2, innerHeight * 0.44, color, { n: 150, speed: 780, life: 1.9, r: 4.4, star: 0.6 });
      void run($('.gx-flash'), [{ opacity: 0 }, { opacity: 0.6, offset: 0.1 }, { opacity: 0 }], { duration: 460 });
      await run(inner, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(540deg)' }], { duration: 900, easing: 'cubic-bezier(0.15, 0.6, 0.2, 1)' });
      await pause(many ? 900 : 300);
      root.classList.remove('is-star');
      if (many) await run(card, [{ transform: `translate(${innerWidth / 2 - x}px, ${innerHeight * 0.44 - y}px) scale(1.9)` }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
      card.classList.remove('is-star');
    } else {
      sfx(rank(r) ? 'epic' : 'flip');
      if (!calm) fx.burst(x, y, color, { n: rank(r) ? 44 : 16, speed: rank(r) ? 380 : 230, life: 0.8, r: rank(r) ? 3.2 : 2.2 });
      await run(inner, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(100deg) scale(1.07)', offset: 0.5 }, { transform: 'rotateY(180deg)' }], { duration: calm ? 1 : 460, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
    }
    card.setAttribute('aria-label', `${r.name}, ${tiers[r.tier].label}. ${noteOf(r)}`);
    if ((closed -= 1) === 0) finish(); // đếm khi lật xong hẳn, để dòng tổng kết không lộ món cuối
  }
  function finish() {
    phase = 'done';
    const back = results.reduce((n, r) => n + (r.gold || (r.isNew ? 0 : r.refund) || 0), 0);
    const fresh = results.filter((r) => r.isNew).length;
    say([fresh && `${fresh} món mới`, back && `${back.toLocaleString('vi-VN')} xu`].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()));
    $('[data-gx=all]').hidden = true;
    $('[data-gx=done]').hidden = false;
    $('[data-gx=done]').focus({ preventScroll: true });
  }

  async function play() {
    if (phase !== 'idle') return;
    phase = 'play';
    say('');
    const box = $('.gx-box');
    const die = $('.gx-die');
    const [bx, by] = centre($(capsule ? '.gx-box' : '.gx-body .f'));
    const side = Math.min(innerWidth * 0.22, 130);
    Object.assign(die.style, { width: `${side}px`, height: `${side}px`, left: `${bx - side / 2}px`, top: `${by - side / 2}px` });
    if (!capsule) { sfx('throw');
    await run(die, [{ transform: `translate(${-innerWidth * 0.6}px, ${innerHeight * 0.42}px) rotate(-420deg) scale(1.5)`, opacity: 1 }, { transform: 'translate(-60px, -150px) rotate(-90deg) scale(1.1)', opacity: 1, offset: 0.62, easing: 'cubic-bezier(0.6, 0, 1, 0.8)' }, { transform: 'none', opacity: 1 }], { duration: 640, easing: 'cubic-bezier(0.2, 0.6, 0.5, 1)' });
    fx.burst(bx, by, '#f3c86b', { n: 26, speed: 330 });
    void run(die, [{ transform: 'none', opacity: 1 }, { transform: `translate(${innerWidth * 0.2}px, -110px) rotate(200deg)`, opacity: 1, offset: 0.4 }, { transform: `translate(${innerWidth * 0.62}px, ${innerHeight * 0.5}px) rotate(560deg)`, opacity: 0 }], { duration: 760, easing: 'linear' }); }
    // Ba nhịp rung, mỗi nhịp sáng hơn. Màu chỉ lên tới bậc cao nhất thật sự có trong hộp
    for (let i = 0; i < 3; i += 1) {
      glow(Math.min(best, i));
      root.style.setProperty('--lit', String(0.45 + i * 0.28));
      sfx('shake');
      const w = 5 + i * 5;
      if (i && best >= i) fx.burst(bx, by - 60, tiers[order[Math.min(best, i)]].color, { n: 18 + i * 14, speed: 260 + i * 120, spread: 2.2, up: 1.2 });
      await run(box, [0, -1, 1, -0.8, 0.8, -0.4, 0.4, 0].map((q) => ({ transform: `translateX(${q * w}px) rotateZ(${q * (0.8 + i)}deg) scale(${1 + Math.abs(q) * 0.012 * (i + 1)})` })), { duration: 330 + i * 60 });
      await pause(110);
    }
    sfx('open');
    root.classList.add('is-open');
    if (capsule) {
      void run($('.gx-half.is-top'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(34%, -150%) rotate(70deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(60%, -210%) rotate(130deg)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(0.15, 0.7, 0.4, 1)' });
      void run($('.gx-half.is-low'), [{ transform: 'none' }, { transform: 'translateY(10%) scale(1.06, 0.92)', offset: 0.2 }, { transform: 'none' }], { duration: 420 });
    } else void run($('.gx-lid'), [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(128deg)', offset: 0.55 }, { transform: 'rotateX(108deg)' }], { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    void run($('.gx-flash'), [{ opacity: 0 }, { opacity: 0.38 + best * 0.1, offset: 0.12 }, { opacity: 0 }], { duration: 480 });
    fx.burst(bx, by - 90, tiers[order[best]].color, { n: 90 + best * 60, speed: 760, spread: 1.7, up: 1.4, life: 1.7, r: 3.8 });
    await pause(260);
    await reveal([bx, by - 70]);
  }

  async function reveal([x, y]) {
    root.classList.add('has-cards');
    if (!calm) void run($('.gx-stand'), [{ transform: 'none', opacity: 1 }, { transform: `translateY(${innerHeight * 0.34}px) scale(0.6)`, opacity: 0 }], { duration: 760, delay: 200, easing: 'ease-in' });
    await Promise.all(cards.map((c, i) => {
      const [cx, cy] = centre(c);
      if (calm) return null;
      return run(c, [{ transform: `translate(${x - cx}px, ${y - cy}px) scale(0.12) rotate(${rnd(-60, 60)}deg)`, opacity: 0 }, { transform: `translate(${(x - cx) * 0.5 + rnd(-30, 30)}px, ${Math.min(y - cy, 0) - innerHeight * 0.16}px) scale(0.75) rotate(${rnd(-20, 20)}deg)`, opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: i * 75, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' });
    }));
    phase = 'cards';
    speed = 1;
    if (calm) { for (const c of cards) void flip(c); return; }
    say(many ? 'Chạm từng lá để lật' : 'Chạm vào lá để lật');
    $('[data-gx=all]').hidden = !many;
  }

  /** Lật lần lượt, món thường trước, Truyền Thuyết để cuối. */
  async function flipAll() {
    $('[data-gx=all]').hidden = true;
    const rest = cards.filter((c) => !c.dataset.open).sort((a, b) => rank(results[a.dataset.i]) - rank(results[b.dataset.i]));
    for (const c of rest) { const p = flip(c); if (c.dataset.tier === top) await p; else await wait(130); }
  }

  return new Promise((done) => {
    const close = () => { fx.stop(); removeEventListener('keydown', key, true); root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(() => { root.remove(); done(); }); };
    const key = (e) => { if (e.key === 'Escape' && phase === 'done') { e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true);
    root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-gx]')?.dataset.gx;
      if (act === 'done') return close();
      if (act === 'all') return void flipAll();
      if (phase === 'idle') return void play();
      const card = e.target.closest('.gx-card');
      if (phase === 'cards' && card) return void flip(card);
      if (phase === 'play') { speed = 3; for (const a of running) a.updatePlaybackRate(3); }
    });
    glow(0);
    (async () => {
      if (calm) { $('.gx-stand').hidden = true; phase = 'play'; return reveal([0, 0]); }
      if (capsule) { void run($('.gx-room'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); await run($('.gx-stand'), [{ transform: 'scale(0.46) rotate(-14deg)' }, { transform: 'scale(1.1) rotate(4deg)', offset: 0.6 }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }); }
      else await run($('.gx-stand'), [{ transform: `translateY(${-innerHeight}px)` }, { transform: 'none', offset: 0.6, easing: 'ease-out' }, { transform: 'translateY(-26px)', offset: 0.78, easing: 'ease-in' }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' });
      phase = 'idle';
      root.classList.add('is-idle');
      return null;
    })();
  });
}
