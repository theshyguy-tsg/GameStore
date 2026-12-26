/**
 * Loạn Biển — Bảng tổng kết sau trận.
 * Máy chủ gửi `lastMatch` kèm bàn cho tới khi ván mới bắt đầu. Bảng nằm riêng ngoài trang, nên dù chủ phòng đã đưa bàn
 * về phòng chờ thì bảng của mỗi người vẫn mở, tới khi chính người đó bấm "Về phòng chờ". Mở lại được từ phòng chờ.
 * Khi trận vừa kết thúc trước mắt: đợi toàn bộ hoạt cảnh cuối (bắn, nổ, tàu chìm, sương tan) và tối thiểu 3 giây,
 * đồng thời tải trước ảnh & phông chữ trong nền để bảng hiện ra mượt, đủ họa tiết ngay khung hình đầu tiên.
 * Kiểu dáng: themes/games/loan-bien/summary.css
 */
import { patch } from '../../motion/patch.js?v=20270131w';
import { roleName } from './card/card-content.js?v=20270131w';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const TEAM = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' };
const SEEN = 'lb_seen_match';
const MIN_REVEAL_MS = 3000;
const MAX_REVEAL_MS = 8500;
const PRELOAD_CAP_MS = 900;

const COLS = [
  ['sunk', 'Hạ', 'sink'],
  ['dealt', 'Gây', 'shot'],
  ['taken', 'Mất', 'hurt'],
  ['dodged', 'Né', 'dodge'],
  ['healed', 'Hồi', 'heal'],
  ['played', 'Bài', 'cards'],
];
const COL_TIP = {
  sunk: 'Số tàu đánh chìm',
  dealt: 'Máu lấy của tàu khác',
  taken: 'Máu đã mất',
  dodged: 'Số đòn né hoặc đỡ được',
  healed: 'Máu đã hồi',
  played: 'Số lá đã đánh',
};
/** Danh hiệu trong trận: ai đứng đầu cột đó. */
const AWARDS = [
  ['dealt', 'Hỏa lực mạnh nhất'],
  ['dodged', 'Né giỏi nhất'],
  ['taken', 'Chịu đòn nhiều nhất'],
  ['healed', 'Vá tàu khéo nhất'],
];
const UNRANKED = {
  bots: 'Không tính hạng vì chưa đủ người đăng nhập Google trong trận.',
  guest: 'Đăng nhập Google để trận sau có điểm hạng.',
};
const WINNER = {
  law: () => `${roleName('marshal')} và ${roleName('deputy')} giữ được biển`,
  bandit: () => `${roleName('bandit')} chiếm được biển`,
  drifter: () => `${roleName('drifter')} sống sót cuối cùng`,
};
const signed = (n) => (n > 0 ? `+${n}` : String(n));
const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}` : `${s} giây`);
const keyOf = (m) => (m ? (m.id || `${m.roundNumber || 0}:${m.players?.length || 0}:${m.winner?.team || ''}:${m.seconds || 0}`) : '');

/** Dự phòng hiển thị cho các trận cũ chưa có `awards` từ server/DB. */
const LEGACY_AWARDS = [['dealt', 'Hỏa lực mạnh nhất', 'fire'], ['dodged', 'Bóng ma né đòn', 'tide'], ['taken', 'Khiên thép biển cả', 'iron'], ['healed', 'Quân y tài ba', 'verdant']];
function legacyAwardsOf(players) {
  const out = {};
  for (const [key, label, tone] of LEGACY_AWARDS) {
    const best = players.filter((p) => !out[p.id] && (p.tally?.[key] || 0) > 1).sort((a, b) => b.tally[key] - a.tally[key])[0];
    if (best) out[best.id] = [{ id: key, label, desc: '', tone }];
  }
  return out;
}

function awardListOf(p, match, fallback) {
  if (Array.isArray(p.awards)) return p.awards;
  if (Array.isArray(match.awards?.[p.id])) return match.awards[p.id];
  return fallback[p.id] || [];
}

function row(p, idx, { youId, isMvp, awards, score, portraitOf, avatarOf }) {
  const av = avatarOf(p);
  const roleCls = TEAM[p.role] || 'drifter';
  return `
    <li class="mr-row ${p.id === youId ? 'is-me' : ''} ${isMvp ? 'is-mvp' : ''} ${p.alive ? '' : 'is-sunk'}" style="--i:${idx}" data-key="mr-${esc(p.id)}">
      <span class="mr-face">
        <span class="mr-portrait">
          <img src="${esc(portraitOf(p))}" alt="" />
        </span>
        ${isMvp ? '<span class="mr-mvp-crown" title="MVP trận đấu">MVP</span>' : ''}
        ${av ? `<img class="mr-av" src="${esc(av)}" alt="" />` : ''}
      </span>
      <span class="mr-who">
        <span class="mr-name-line">
          <b>${p.id === youId ? 'Bạn' : esc(p.name)}</b>
          ${isMvp ? `<span class="mr-mvp-badge" title="Người xuất sắc nhất trận">★ MVP${score ? ` · ${score}` : ''}</span>` : ''}
        </span>
        <small>${esc(p.character?.name || '')} · ${p.alive ? `còn ${p.hp} máu` : 'đã chìm'}</small>
        ${awards.length ? `<span class="mr-awards">${awards.map((a) => `<em class="is-${esc(a.tone || 'verdant')}" title="${esc(a.desc || a.label)}">${esc(a.label)}</em>`).join('')}</span>` : ''}
      </span>
      <span class="mr-role is-${roleCls}">${esc(roleName(p.role))}</span>
      ${COLS.map(([key, label]) => `<span class="mr-n ${p.tally?.[key] > 0 ? 'is-pos' : ''}" title="${COL_TIP[key]}"><b>${p.tally?.[key] ?? 0}</b><i>${label}</i></span>`).join('')}
    </li>`;
}

export function renderSummary({ match, youId, canReplay, review, progress, portraitOf, avatarOf, icons, waiting }) {
  const team = match.winner?.team;
  const me = match.players.find((p) => p.id === youId) || null;
  const won = !me || TEAM[me.role] === team;
  const title = !me ? 'Kết thúc trận' : won ? 'Chiến thắng' : 'Thất bại';
  const fallback = legacyAwardsOf(match.players);
  const mvpId = match.mvp?.id || null;
  const order = (list) => list.slice().sort((a, b) => ((b.id === mvpId) - (a.id === mvpId)) || b.alive - a.alive || ((b.score || 0) - (a.score || 0)) || (b.tally?.dealt || 0) - (a.tally?.dealt || 0));
  const sides = [
    ['Phe thắng', 'is-side-win', match.players.filter((p) => TEAM[p.role] === team)],
    ['Phe thua', 'is-side-lose', match.players.filter((p) => TEAM[p.role] !== team)],
  ];
  const mvpPlayer = mvpId ? match.players.find((p) => p.id === mvpId) : null;
  const lead = me || mvpPlayer || order(sides[0][2])[0] || match.players[0];
  const reward = me ? match.reward : null;
  const prizes = reward ? [
    [signed(reward.coins), 'Xu Vàng', 'is-coin', icons.coin],
    progress && [`Cấp ${progress.level}`, progress.time, 'is-lvl', icons.time],
    reward.elo !== null && [signed(reward.elo), 'Điểm hạng', reward.elo < 0 ? 'is-down' : 'is-elo', icons.shield],
    reward.bonus > 0 && [`+${reward.bonus}`, 'Thành tựu', 'is-bonus', icons.bonus],
  ].filter(Boolean) : [];
  let rowIdx = 0;

  return `
    <div class="mr ${won ? 'is-win' : 'is-lose'}" data-key="mr" role="dialog" aria-modal="true" aria-label="Tổng kết trận: ${title}">
      <div class="mr-card">
        <button type="button" class="pg-x mr-x" data-mr="back" aria-label="${review ? 'Đóng' : 'Về phòng chờ'}">×</button>
        <div class="mr-surface">
          <header class="mr-head">
            <div class="mr-hero-fx" aria-hidden="true"></div>
            <div class="mr-crest">
              ${won
                ? `<span class="mr-helm-ring" aria-hidden="true"></span><span class="mr-lead-port"><img src="${esc(portraitOf(lead))}" alt="" /></span>`
                : `<img class="mr-lose-emblem" src="${esc(icons.crestLose)}" alt="" />`}
            </div>
            <div class="mr-heading">
              <span class="mr-kicker">${won ? 'Khúc ca thắng lợi' : 'Hồi chuông hạ buồm'}</span>
              <h2 class="mr-title">${title}</h2>
              <p class="mr-verdict">${esc(WINNER[team]?.() || match.winner?.labelVi || '')}</p>
              <small class="mr-meta">
                <span>${match.roundNumber} vòng</span>
                ${match.seconds ? `<span><img src="${esc(icons.time)}" alt="" />${clock(match.seconds)}</span>` : ''}
                ${match.mvp?.name ? `<span class="mr-meta-mvp">★ MVP: <b>${esc(match.mvp.id === youId ? 'Bạn' : match.mvp.name)}</b>${match.mvp.score ? ` (${match.mvp.score}đ)` : ''}</span>` : ''}
              </small>
            </div>
            ${prizes.length ? `
              <ul class="mr-prizes">
                ${prizes.map(([big, label, cls, ico], i) => `
                  <li class="${cls}" style="--i:${i}">
                    ${ico ? `<img class="mr-prize-ico" src="${esc(ico)}" alt="" />` : ''}
                    <b>${esc(big)}</b>
                    <span>${esc(label)}</span>
                  </li>`).join('')}
              </ul>` : ''}
          </header>
          <span class="mr-beam" aria-hidden="true"></span>
          ${me && !reward
            ? '<p class="mr-note">Trận này không được tính thưởng.</p>'
            : reward?.elo === null && UNRANKED[reward.unranked]
              ? `<p class="mr-note">${UNRANKED[reward.unranked]}</p>`
              : ''}
          <div class="mr-body">
            ${sides.filter(([, , list]) => list.length).map(([label, sCls, list]) => `
              <section class="mr-side ${sCls}">
                <h3>
                  <span class="mr-side-label">${label}</span>
                  <span class="mr-cols" aria-hidden="true">
                    ${COLS.map(([k, l, ico]) => `<i title="${COL_TIP[k]}">${icons.cols[ico] ? `<img src="${esc(icons.cols[ico])}" alt="" />` : ''}<span>${l}</span></i>`).join('')}
                  </span>
                </h3>
                <ul>${order(list).map((p) => row(p, rowIdx++, {
                  youId,
                  isMvp: Boolean(mvpId && p.id === mvpId),
                  awards: awardListOf(p, match, fallback),
                  score: p.score ?? match.scores?.[p.id] ?? 0,
                  portraitOf,
                  avatarOf,
                })).join('')}</ul>
              </section>`).join('')}
          </div>
          <footer class="mr-foot">
            <span class="mr-wait">${esc(waiting)}</span>
            ${canReplay ? '<button type="button" class="pg-btn" data-mr="replay">Đánh ván nữa</button>' : ''}
            <button type="button" class="pg-btn is-main" data-mr="back">${review ? 'Đóng' : 'Về phòng chờ'}</button>
          </footer>
        </div>
      </div>
    </div>`;
}

function preloadUrls(urls) {
  const unique = [...new Set(urls.filter(Boolean))];
  const jobs = unique.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(resolve) : resolve());
    img.onerror = resolve;
    img.src = src;
  }));
  if (document.fonts?.ready) jobs.push(document.fonts.ready.catch(() => {}));
  return Promise.race([
    Promise.allSettled(jobs),
    new Promise((resolve) => setTimeout(resolve, PRELOAD_CAP_MS)),
  ]);
}

/** `ctx`: { room(), send(msg), render(), progress(gameId), portraitOf(p), avatarOf(p), icons(), onReveal?(match) } */
export function createMatchSummary(ctx) {
  let seen = localStorage.getItem(SEEN);
  let reopened = false;
  let heldKey = null; // trận vừa kết thúc trước mắt: giữ ẩn cho tới khi hiệu ứng cuối chạy xong + đủ 3 giây
  let revealedKey = null;
  let timer = null;
  let preloadPromise = null;
  let armed = false;

  const icons = () => ctx.icons();

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function warmMatch(m) {
    const ic = icons();
    const urls = [
      ic.heroWin,
      ic.heroLose,
      ic.crestWin,
      ic.crestLose,
      ic.coin,
      ic.time,
      ic.shield,
      ic.bonus,
      ic.frameCabinet,
      ic.beam,
      ic.plate,
      ...Object.values(ic.cols || {}),
      ...m.players.flatMap((p) => [ctx.portraitOf(p), ctx.avatarOf(p)]),
    ];
    return preloadUrls(urls);
  }

  const matchNow = () => {
    const r = ctx.room();
    const m = r?.lastMatch;
    if (!m) return null;
    if (reopened) return m;
    const k = keyOf(m);
    if (k === seen) return null;
    if (heldKey && k === heldKey && revealedKey !== k) return null;
    return r.game?.phase === 'finished' || m.players.some((p) => p.id === r.youId) ? m : null;
  };

  function revealNow(targetKey) {
    clearTimer();
    const m = ctx.room()?.lastMatch;
    if (!m || keyOf(m) !== targetKey) {
      heldKey = null;
      armed = false;
      return;
    }
    const finish = () => {
      const cur = ctx.room()?.lastMatch;
      if (!cur || keyOf(cur) !== targetKey || heldKey !== targetKey) return;
      revealedKey = targetKey;
      heldKey = null;
      armed = false;
      sync();
      ctx.onReveal?.(cur);
    };
    if (preloadPromise) preloadPromise.finally(finish);
    else finish();
  }

  function sync() {
    const m = matchNow();
    let host = document.getElementById('lb-summary');
    if (!m) {
      if (!ctx.room()?.lastMatch && heldKey) {
        clearTimer();
        heldKey = null;
        armed = false;
      }
      return void host?.remove();
    }
    if (!host) {
      host = document.createElement('div');
      host.id = 'lb-summary';
      document.body.append(host);
      host.addEventListener('click', onClick);
    }
    const r = ctx.room();
    const others = r.players.filter((p) => !p.isBot && p.id !== r.youId);
    const back = r.game ? 0 : others.filter((p) => p.online && !p.viewing).length;
    patch(host, renderSummary({
      match: m,
      youId: r.youId,
      review: reopened,
      canReplay: !reopened && r.hostId === r.youId && !others.length,
      progress: ctx.progress(m.gameId),
      portraitOf: ctx.portraitOf,
      avatarOf: ctx.avatarOf,
      icons: icons(),
      waiting: back ? `${back} người đã về phòng chờ` : '',
    }));
  }

  function close() {
    clearTimer();
    const m = ctx.room()?.lastMatch;
    if (m) {
      seen = keyOf(m);
      localStorage.setItem(SEEN, seen);
    }
    heldKey = null;
    armed = false;
    reopened = false;
    document.getElementById('lb-summary')?.remove();
  }

  function onClick(e) {
    const act = e.target.closest('[data-mr]')?.dataset.mr;
    if (!act) return;
    const again = reopened;
    close();
    if (act === 'replay') ctx.send({ type: 'rematch' });
    else if (!again) ctx.send({ type: 'back_to_room' });
    ctx.render();
  }

  return {
    sync,
    /** Gọi ngay khi vừa nhận tin trận kết thúc trước mắt: chặn bảng lại và tải trước toàn bộ họa tiết. */
    justEnded(matchObj) {
      const k = keyOf(matchObj);
      if (!k || k === revealedKey) return;
      clearTimer();
      heldKey = k;
      armed = false;
      preloadPromise = matchObj ? warmMatch(matchObj) : null;
    },
    /** Gọi ngay sau `playFx()` để biết chính xác khi nào toàn bộ hoạt cảnh cuối kết thúc rồi mới đếm giờ mở bảng. */
    scheduleReveal(matchObj, fxRemainingMs = 0) {
      const k = keyOf(matchObj);
      if (!k || heldKey !== k || armed) return;
      armed = true;
      const delay = document.hidden
        ? 0
        : Math.max(MIN_REVEAL_MS, Math.min(MAX_REVEAL_MS, Math.ceil(fxRemainingMs + 500)));
      if (!preloadPromise && matchObj) preloadPromise = warmMatch(matchObj);
      timer = setTimeout(() => revealNow(k), delay);
    },
    /** Đang giữ bảng chờ hoạt cảnh cuối kết thúc hay không. */
    isWaiting: (matchObj) => Boolean(matchObj && heldKey === keyOf(matchObj) && revealedKey !== keyOf(matchObj)),
    reopen() {
      clearTimer();
      heldKey = null;
      armed = false;
      reopened = true;
      sync();
    },
    canReopen: () => Boolean(ctx.room()?.lastMatch),
  };
}
