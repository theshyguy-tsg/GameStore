/**
 * Loạn Biển — Zero-Skip WAAPI Combat FX & Deck Animation Engine
 * Uses Web Animations API (GPU Compositor Thread) with calm, readable durations
 * and a strict concurrent DOM node cap (<= 6) for low-RAM / battery-saving mobile play.
 */

const MAX_FX_NODES = 6;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function canSpawnFx() {
  return document.querySelectorAll('.lb-fly-card, .lb-projectile-shot, .lb-float-pop').length < MAX_FX_NODES;
}

export function spawnFlyingCard({ fromRect, toRect, imgSrc, isPlay = false, delayMs = 0, spinDeg = 12, onLaunch = null }) {
  if (!fromRect || !toRect || document.hidden || !canSpawnFx()) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const w = Math.max(48, Math.min(68, fromRect.width || 58));
  const h = Math.round(w * 1.42);
  const sx = fromRect.left + (fromRect.width - w) / 2;
  const sy = fromRect.top + (fromRect.height - h) / 2;
  const dx = (toRect.left + (toRect.width - w) / 2) - sx;
  const dy = (toRect.top + (toRect.height - h) / 2) - sy;
  const duration = isPlay ? 680 : 620;

  const launch = () => {
    if (document.hidden || !canSpawnFx()) return;
    const el = document.createElement('div');
    el.className = `lb-fly-card ${isPlay ? 'is-play' : 'is-draw'}`;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.innerHTML = `<img src="${imgSrc}" alt="" decoding="async" />`;
    document.body.appendChild(el);
    if (typeof onLaunch === 'function') {
      try { onLaunch(); } catch {}
    }
    if (typeof el.animate === 'function') {
      const anim = el.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', opacity: 0.98 },
          { transform: `translate3d(${(dx * 0.55).toFixed(1)}px, ${(dy * 0.55 - 18).toFixed(1)}px, 0) scale(1.04) rotate(${(spinDeg * 0.5).toFixed(1)}deg)`, opacity: 1, offset: 0.52 },
          { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${isPlay ? 0.95 : 0.78}) rotate(${spinDeg}deg)`, opacity: isPlay ? 0.2 : 0 },
        ],
        { duration, easing: 'cubic-bezier(0.22, 0.88, 0.32, 1)', fill: 'forwards' },
      );
      anim.onfinish = () => el.remove();
      anim.oncancel = () => el.remove();
    } else {
      el.style.setProperty('--fly-dx', `${dx.toFixed(1)}px`);
      el.style.setProperty('--fly-dy', `${dy.toFixed(1)}px`);
      el.style.setProperty('--fly-rot', `${spinDeg}deg`);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-flying')));
      setTimeout(() => el.remove(), duration + 80);
    }
  };

  if (delayMs > 0) setTimeout(launch, delayMs);
  else launch();
}

export function runLoanBienCombatFx({ prev, next, youId, roomCode, Assets, playFoley }) {
  if (document.hidden) return;
  const deckEl = document.getElementById('lb-draw-deck');
  const discardEl = document.getElementById('lb-discard-pile');
  const countBadge = document.getElementById('lb-deck-count-badge');
  if (!deckEl || !discardEl || !next) return;
  const deckRect = deckEl.getBoundingClientRect();
  const discardRect = discardEl.getBoundingClientRect();
  if (!deckRect.width || !discardRect.width) return;

  const isEco = document.documentElement.dataset.perf === 'eco' || window.innerWidth <= 760;
  const onCardSfx = () => { try { playFoley?.('card'); } catch {} };

  // 1. Initial Match Deal Fan (capped on eco devices to keep RAM/GPU smooth)
  if (!prev || prev.roomCode !== roomCode) {
    const seats = [...document.querySelectorAll('.oval-seat[data-seat]')];
    const dealCap = isEco ? 4 : 8;
    seats.slice(0, dealCap).forEach((seatEl, idx) => {
      spawnFlyingCard({
        fromRect: deckRect,
        toRect: seatEl.getBoundingClientRect(),
        imgSrc: Assets.lb.cardArt('deck_back'),
        isPlay: false,
        delayMs: idx * 110,
        spinDeg: (idx % 2 === 0 ? 1 : -1) * 12,
        onLaunch: onCardSfx,
      });
    });
    deckEl.classList.add('is-drawing');
    setTimeout(() => deckEl.classList.remove('is-drawing'), 750);
    return;
  }

  const nextDeck = Number(next.deckCount ?? 0);
  const nextDiscard = Number(next.discardCount ?? 0);
  const topDiscard = next.lastDiscard?.[0] || null;
  const nextTopUid = topDiscard?.uid || topDiscard?.id || null;

  // 2. Deck Reshuffle
  if (nextDeck > prev.deckCount + 3) {
    deckEl.classList.remove('is-shuffling');
    void deckEl.offsetWidth;
    deckEl.classList.add('is-shuffling');
    countBadge?.classList.add('is-pop');
    setTimeout(() => {
      deckEl.classList.remove('is-shuffling');
      countBadge?.classList.remove('is-pop');
    }, 980);
  }

  // 3. Card Draw Flight (max 2 flying cards on eco devices for crisp readability)
  if (prev.deckCount > nextDeck) {
    const drawn = Math.min(isEco ? 2 : 3, prev.deckCount - nextDeck);
    const drawerId = next.turnPlayerId || prev.turnPlayerId;
    const isMeDrawing = drawerId === youId;
    const targetEl = isMeDrawing
      ? (document.querySelector('.hand-scroll') || document.querySelector(`[data-seat="${drawerId}"]`))
      : document.querySelector(`[data-seat="${drawerId}"]`);
    const targetRect = targetEl?.getBoundingClientRect();
    deckEl.classList.remove('is-drawing');
    void deckEl.offsetWidth;
    deckEl.classList.add('is-drawing');
    countBadge?.classList.add('is-pop');
    for (let i = 0; i < drawn; i += 1) {
      spawnFlyingCard({
        fromRect: deckRect,
        toRect: targetRect || discardRect,
        imgSrc: Assets.lb.cardArt('deck_back'),
        isPlay: false,
        delayMs: i * 140,
        spinDeg: isMeDrawing ? (i % 2 === 0 ? -8 : 8) : (i % 2 === 0 ? 12 : -12),
        onLaunch: onCardSfx,
      });
    }
    setTimeout(() => {
      deckEl.classList.remove('is-drawing');
      countBadge?.classList.remove('is-pop');
    }, 680 + drawn * 140);
  }

  // 4. Card Play / Straight Discard Landing (smooth 680ms arc)
  if ((nextTopUid && nextTopUid !== prev.topDiscardUid) || nextDiscard > prev.discardCount) {
    const actorId = prev.turnPlayerId || next.turnPlayerId;
    const fromEl = actorId === youId
      ? (document.querySelector('.hand-scroll') || document.querySelector(`[data-seat="${actorId}"]`))
      : document.querySelector(`[data-seat="${actorId}"]`);
    const fromRect = fromEl?.getBoundingClientRect();
    if (fromRect && topDiscard?.id) {
      spawnFlyingCard({
        fromRect,
        toRect: discardRect,
        imgSrc: Assets.lb.cardArt(topDiscard.id),
        isPlay: true,
        delayMs: 0,
        spinDeg: 0,
        onLaunch: onCardSfx,
      });
    }
    discardEl.classList.remove('is-landing');
    void discardEl.offsetWidth;
    discardEl.classList.add('is-landing');
    setTimeout(() => discardEl.classList.remove('is-landing'), 720);
  }

  // 5. Combat Juice: Smooth WAAPI Projectile (540ms), Hit Shake, Floating Damage/Heal & Naval Shield Dodge
  if (prev.hpMap && Array.isArray(next.players)) {
    const nextLogText = next.log?.length ? next.log[next.log.length - 1].text : '';
    const attackerId = prev.turnPlayerId || next.turnPlayerId;
    const attackerEl = attackerId ? document.querySelector(`.oval-seat[data-seat="${attackerId}"]`) : null;
    const attackerRect = attackerEl?.getBoundingClientRect();

    const spawnFloatText = (seatEl, text, cls) => {
      if (!seatEl || !canSpawnFx()) return;
      const rect = seatEl.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = `lb-float-pop ${cls}`;
      el.textContent = text;
      el.style.left = `${rect.left + rect.width * 0.5}px`;
      el.style.top = `${rect.top + rect.height * 0.25}px`;
      document.body.appendChild(el);
      if (typeof el.animate === 'function') {
        const anim = el.animate(
          [
            { transform: 'translate(-50%, 0) scale(0.8)', opacity: 0.95 },
            { transform: 'translate(-50%, -26px) scale(1.06)', opacity: 1, offset: 0.35 },
            { transform: 'translate(-50%, -50px) scale(1)', opacity: 0 },
          ],
          { duration: 1350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' },
        );
        anim.onfinish = () => el.remove();
        anim.oncancel = () => el.remove();
      } else {
        requestAnimationFrame(() => el.classList.add('is-rising'));
        setTimeout(() => el.remove(), 1350);
      }
    };

    const spawnProjectile = (fromRect, toRect) => {
      if (!fromRect || !toRect || !canSpawnFx()) return;
      const sx = fromRect.left + fromRect.width * 0.5;
      const sy = fromRect.top + fromRect.height * 0.5;
      const tx = toRect.left + toRect.width * 0.5;
      const ty = toRect.top + toRect.height * 0.5;
      const angle = Math.atan2(ty - sy, tx - sx) * (180 / Math.PI);
      const proj = document.createElement('div');
      proj.className = 'lb-projectile-shot';
      proj.style.left = `${sx}px`;
      proj.style.top = `${sy}px`;
      document.body.appendChild(proj);
      if (typeof proj.animate === 'function') {
        const anim = proj.animate(
          [
            { transform: `translate3d(0, 0, 0) rotate(${angle.toFixed(1)}deg) scale(0.85)`, opacity: 1 },
            { transform: `translate3d(${(tx - sx).toFixed(1)}px, ${(ty - sy).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg) scale(1.1)`, opacity: 0.35 },
          ],
          { duration: 540, easing: 'cubic-bezier(0.22, 0.82, 0.36, 1)', fill: 'forwards' },
        );
        anim.onfinish = () => proj.remove();
        anim.oncancel = () => proj.remove();
      } else {
        proj.style.setProperty('--shot-dx', `${(tx - sx).toFixed(1)}px`);
        proj.style.setProperty('--shot-dy', `${(ty - sy).toFixed(1)}px`);
        proj.style.setProperty('--shot-ang', `${angle.toFixed(1)}deg`);
        requestAnimationFrame(() => proj.classList.add('is-firing'));
        setTimeout(() => proj.remove(), 580);
      }
    };

    for (const p of next.players) {
      const oldHp = prev.hpMap[p.id];
      if (typeof oldHp !== 'number') continue;
      const seatEl = document.querySelector(`.oval-seat[data-seat="${p.id}"]`);
      if (!seatEl) continue;
      if (p.hp < oldHp) {
        const diff = oldHp - p.hp;
        if (attackerRect && attackerId !== p.id) {
          spawnProjectile(attackerRect, seatEl.getBoundingClientRect());
        }
        seatEl.classList.remove('is-hit-shake');
        void seatEl.offsetWidth;
        seatEl.classList.add('is-hit-shake');
        spawnFloatText(seatEl, `-${diff} ♥`, 'is-dmg');
        setTimeout(() => seatEl.classList.remove('is-hit-shake'), 680);
      } else if (p.hp > oldHp) {
        const diff = p.hp - oldHp;
        spawnFloatText(seatEl, `+${diff} ♥`, 'is-heal');
      }
    }

    if (nextLogText && nextLogText !== prev.lastLogText && /né thành công|Bẻ Lái|Thùng Gỗ.*thoát|Vỏ Tàu Bọc Thép đỡ/i.test(nextLogText)) {
      const defId = prev.pendingTargetId || next.pending?.targetId;
      const defSeat = defId ? document.querySelector(`.oval-seat[data-seat="${defId}"]`) : null;
      if (defSeat) {
        if (attackerRect && attackerId !== defId) {
          spawnProjectile(attackerRect, defSeat.getBoundingClientRect());
        }
        defSeat.classList.remove('is-dodge-flash');
        void defSeat.offsetWidth;
        defSeat.classList.add('is-dodge-flash');
        spawnFloatText(defSeat, '🛡 NÉ ĐÒN!', 'is-dodge');
        setTimeout(() => defSeat.classList.remove('is-dodge-flash'), 800);
      }
    }
  }

  // 6. Data-Driven Captain Skill Trigger Pop-Up (2.4s clear readable display)
  const sk = next.lastSkillTrigger;
  if (sk && sk.id && sk.id !== prev.lastSkillId && Date.now() - (sk.at || 0) < 4500) {
    const skSeat = document.querySelector(`.oval-seat[data-seat="${sk.playerId}"]`);
    if (skSeat) {
      const rect = skSeat.getBoundingClientRect();
      const banner = document.createElement('div');
      banner.className = `lb-skill-trigger-toast is-${sk.kind || 'passive'}`;
      banner.innerHTML = `<b>⚡ ${escapeHtml(sk.characterName || 'Kỹ năng')}</b><span>${escapeHtml(sk.titleVi || '')}</span>`;
      banner.style.left = `${rect.left + rect.width * 0.5}px`;
      banner.style.top = `${Math.max(54, rect.top - 10)}px`;
      document.body.appendChild(banner);
      requestAnimationFrame(() => banner.classList.add('is-shown'));
      setTimeout(() => banner.classList.remove('is-shown'), 2100);
      setTimeout(() => banner.remove(), 2500);
    }
  }
}
