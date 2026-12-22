/**
 * Tụ Bàn — 60fps GPU-Composited Spring Motion Engine
 *
 * Replaces jittery raw pointermove / abrupt :hover transform snaps with
 * damped spring interpolation (`requestAnimationFrame` with automatic idle sleep)
 * driving pure GPU-composited transforms (`translate3d`, `rotateX/Y`, `scale`) and opacity.
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const boxStates = new WeakMap();
let activeBoxes = new Set();
let rafId = null;

function stepBoxes() {
  let anyMoving = false;
  for (const box of [...activeBoxes]) {
    if (!box.isConnected) {
      activeBoxes.delete(box);
      continue;
    }
    const st = boxStates.get(box);
    if (!st) {
      activeBoxes.delete(box);
      continue;
    }

    // Damped spring easing (velvet feel on both hover-in and release)
    const k = st.hovering ? 0.16 : 0.11;
    st.rx += (st.tRx - st.rx) * k;
    st.ry += (st.tRy - st.ry) * k;
    st.lift += (st.tLift - st.lift) * k;
    st.scale += (st.tScale - st.scale) * k;
    st.mx += (st.tMx - st.mx) * 0.18;
    st.my += (st.tMy - st.my) * 0.18;
    st.sheen += (st.tSheen - st.sheen) * 0.14;

    const wrap = box.querySelector('.tb-box-art-wrap');
    if (wrap) {
      wrap.style.transform = `perspective(760px) translate3d(0, ${st.lift.toFixed(2)}px, 0) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.scale.toFixed(4)})`;
    }
    const sheenEl = box.querySelector('.tb-box-sheen');
    if (sheenEl) {
      sheenEl.style.opacity = st.sheen.toFixed(3);
      sheenEl.style.setProperty('--mx', `${st.mx.toFixed(1)}%`);
      sheenEl.style.setProperty('--my', `${st.my.toFixed(1)}%`);
    }
    const shadowEl = box.querySelector('.tb-box-ground-shadow');
    if (shadowEl) {
      const sScale = Math.max(0.76, 1 + st.lift * 0.015);
      const sOp = Math.max(0.32, 0.72 + st.lift * 0.022);
      shadowEl.style.transform = `translate3d(${(-st.ry * 0.45).toFixed(1)}px, 0, 0) scale(${sScale.toFixed(3)})`;
      shadowEl.style.opacity = sOp.toFixed(3);
    }

    const done =
      Math.abs(st.tRx - st.rx) < 0.04 &&
      Math.abs(st.tRy - st.ry) < 0.04 &&
      Math.abs(st.tLift - st.lift) < 0.04 &&
      Math.abs(st.tScale - st.scale) < 0.0006 &&
      Math.abs(st.tSheen - st.sheen) < 0.005;

    if (done) {
      st.rx = st.tRx;
      st.ry = st.tRy;
      st.lift = st.tLift;
      st.scale = st.tScale;
      st.sheen = st.tSheen;
      if (!st.hovering) {
        if (wrap) wrap.style.transform = 'perspective(760px) translate3d(0, 0px, 0) rotateX(0deg) rotateY(0deg) scale(1)';
        if (sheenEl) sheenEl.style.opacity = '0';
        if (shadowEl) {
          shadowEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
          shadowEl.style.opacity = '0.72';
        }
        activeBoxes.delete(box);
      } else {
        anyMoving = true;
      }
    } else {
      anyMoving = true;
    }
  }

  if (anyMoving && activeBoxes.size > 0) {
    rafId = requestAnimationFrame(stepBoxes);
  } else {
    rafId = null;
  }
}

function wakeLoop(box) {
  activeBoxes.add(box);
  if (!rafId) rafId = requestAnimationFrame(stepBoxes);
}

/**
 * Attaches buttery spring-lerped 3D tilt, lift, specular foil sheen, and dynamic shadow
 * to all `.tb-box-item` cards inside the current DOM.
 */
export function attachSmoothBoxMotion(root = document) {
  if (prefersReducedMotion()) return;
  const boxes = root.querySelectorAll('.tb-box-item');
  boxes.forEach((box) => {
    if (box.dataset.smoothBound === '1') return;
    box.dataset.smoothBound = '1';

    const st = {
      hovering: false,
      rx: 0, ry: 0, lift: 0, scale: 1, mx: 50, my: 50, sheen: 0,
      tRx: 0, tRy: 0, tLift: 0, tScale: 1, tMx: 50, tMy: 50, tSheen: 0,
    };
    boxStates.set(box, st);

    box.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      st.hovering = true;
      st.tLift = -11;
      st.tScale = 1.055;
      st.tSheen = 0.92;
      wakeLoop(box);
    });

    box.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const py = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
      st.hovering = true;
      st.tRx = (0.5 - py) * 14;
      st.tRy = (px - 0.5) * 18;
      st.tLift = -12;
      st.tScale = 1.06;
      st.tMx = px * 100;
      st.tMy = py * 100;
      st.tSheen = 0.95;
      wakeLoop(box);
    });

    const reset = () => {
      st.hovering = false;
      st.tRx = 0;
      st.tRy = 0;
      st.tLift = 0;
      st.tScale = 1;
      st.tMx = 50;
      st.tMy = 50;
      st.tSheen = 0;
      wakeLoop(box);
    };

    box.addEventListener('pointerleave', reset);
    box.addEventListener('pointercancel', reset);

    // Tactile press-in feedback (works cleanly on both mouse & touch)
    box.addEventListener('pointerdown', () => {
      st.tLift = -3;
      st.tScale = 0.975;
      wakeLoop(box);
    });
    box.addEventListener('pointerup', () => {
      if (st.hovering) {
        st.tLift = -11;
        st.tScale = 1.055;
      } else {
        st.tLift = 0;
        st.tScale = 1;
      }
      wakeLoop(box);
    });
  });
}

export default { attachSmoothBoxMotion };
