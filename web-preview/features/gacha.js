/**
 * Thẻ Quay thưởng của cửa hàng: hai máy, tỉ lệ công khai, và màn diễn từ lúc vặn tay quay tới lúc viên nang lăn ra.
 * Kết quả do máy chủ quay (server/src/shop/gacha.js); ở đây chỉ diễn. Hình máy: tools/render3d/machines.mjs. Mở viên nang: gacha/stage.js.
 */
import { openBox } from '../gacha/stage.js?v=20270131w';
import { isCalm } from '../motion/level.js?v=20270131w';

const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
const ART = '/assets/platform/hub/gacha/';
const TIER = { xu: { label: 'Xu lẻ', color: '#d3a04e' }, rare: { label: 'Hiếm', color: '#4aa9cc' }, epic: { label: 'Sử Thi', color: '#a875f5' }, legendary: { label: 'Truyền Thuyết', color: '#f3c86b' } };
const ORDER = Object.keys(TIER);
/** Tay quay của từng máy: hình, chỗ gắn (phần trăm theo khung máy), cỡ, tâm xoay. Cửa ra viên nang ở `out`. */
const RIG = {
  kho_bau: { crank: 'quay_banh_lai', at: [50, 66], size: 25, spin: 'wheel', out: [50, 82] },
  vua_xuc_xac: { crank: 'quay_chia_khoa', at: [92, 70], size: 26, spin: 'key', out: [50, 80] },
};
/** Viên nang nằm trong vòm: xếp chồng từ đáy lên, tâm vòm (50, 41.8), đủ để trông đầy mà không tràn ra ngoài. */
const PILE = [[34, 53], [42, 55.5], [50, 56.5], [58, 55.5], [66, 53], [38, 48.5], [46, 50], [54, 50], [62, 48.5], [42, 44], [50, 45], [58, 44], [47, 39.5], [55, 39.5]];
const MIX = ['rare', 'xu', 'epic', 'rare', 'xu', 'legendary', 'rare', 'epic', 'xu', 'rare', 'xu', 'rare', 'epic', 'xu'];

export function createGachaPage({ state, api, esc, notify, render, walletOf, icons, isGuest, openAuth, sfx, itemOf, pictureOf, onWallet }) {
  const ui = { machines: [], busy: false, odds: null, held: null };
  const half = (tier, part) => `${ART}nang_${tier}_${part}.webp?v=${state.assetVersion}`;
  const capsule = (tier) => `<img src="${half(tier, 'duoi')}" alt="" /><img src="${half(tier, 'tren')}" alt="" />`;

  async function load() { const res = await api('/api/gacha').catch(() => ({})); ui.machines = res.machines || []; return res.season || null; }

  function machine(m) {
    const rig = RIG[m.id]; if (!rig) return '';
    const { gold } = walletOf();
    const pull = (n, cost) => `<button type="button" class="sp-btn ${n === 10 ? 'is-main' : ''}" data-gc="pull" data-id="${m.id}" data-n="${n}" ${ui.busy || (!isGuest() && gold < cost) ? 'disabled' : ''}><b>${n} lượt</b><span>${icons.coin}${vnd(cost)}</span></button>`;
    const top = m.odds.find((t) => t.id === 'legendary')?.items.map(itemOf).filter(Boolean).slice(0, 3) || [];
    return `
      <article class="gc-card is-${esc(m.tone)}" data-machine="${m.id}">
        <header><h3>${esc(m.nameVi)}</h3><p>${esc(m.noteVi)}</p></header>
        <div class="gc-rig" data-key="rig-${m.id}">
          <div class="gc-dome">${PILE.map(([x, y], i) => `<i class="gc-cap" style="left:${x}%;top:${y}%;rotate:${(i * 47) % 80 - 40}deg">${capsule(MIX[i])}</i>`).join('')}</div>
          <img class="gc-body" src="${ART}may_${m.id}.webp?v=${state.assetVersion}" width="768" height="960" alt="" />
          <img class="gc-crank" src="${ART}${rig.crank}.webp?v=${state.assetVersion}" alt="" style="left:${rig.at[0]}%;top:${rig.at[1]}%;width:${rig.size}%" />
          <i class="gc-out" style="left:${rig.out[0]}%;top:${rig.out[1]}%"></i>
        </div>
        <ul class="gc-odds" aria-label="Tỉ lệ">${m.odds.map((t) => `<li style="--c:${TIER[t.id].color}"><b>${String(t.percent).replace('.', ',')}%</b><small>${TIER[t.id].label}</small></li>`).join('')}</ul>
        <p class="gc-pity">Còn tối đa <b>${m.pity.epic.left}</b> lượt chắc chắn có Sử Thi trở lên, <b>${m.pity.legendary.left}</b> lượt chắc chắn có Truyền Thuyết.</p>
        <div class="gc-acts">${isGuest() ? '<button type="button" class="sp-btn is-main" data-sp="login">Đăng nhập để quay</button>' : pull(1, m.cost) + pull(10, m.costTen)}</div>
        <button type="button" class="gc-more" data-gc="odds" data-id="${m.id}">${top.length ? `<span>${top.map((x) => `<img src="${esc(pictureOf(x))}" alt="" />`).join('')}</span>` : ''}Xem hết món và tỉ lệ</button>
      </article>`;
  }

  const renderPage = () => (ui.machines.length ? `
    <div class="gc-page">${ui.machines.map(machine).join('')}</div>
    <p class="gc-note">Quay bằng Xu Vàng kiếm được khi chơi, không dùng tiền thật và không đổi ngược ra tiền. Trong mỗi bậc, món bạn chưa có luôn ra trước. Trùng món thì hoàn ${Math.round((ui.machines[0].refund || 0) * 100)}% giá bằng xu.</p>` : '<p class="sp-none">Máy đang bảo trì, bạn ghé lại sau nhé.</p>');

  function renderOdds() {
    const m = ui.machines.find((x) => x.id === ui.odds); if (!m) return '';
    const have = new Set(state.shopLoadout?.inventory || []);
    return `
      <div class="tb-modal-bg sp-over" data-gc-back>
        <div class="sp-detail gc-sheet" role="dialog" aria-modal="true" aria-label="Tỉ lệ ${esc(m.nameVi)}">
          <button type="button" class="tb-modal-x sp-x" data-gc="shut" aria-label="Đóng"></button>
          <h3>${esc(m.nameVi)}</h3>
          <div class="gc-list" data-keep-scroll="gc-list">${m.odds.slice().reverse().map((t) => `
            <section style="--c:${TIER[t.id].color}"><header><b>${TIER[t.id].label}</b><span>${String(t.percent).replace('.', ',')}%</span></header>
              ${t.gold ? `<p>${t.gold[0]} tới ${t.gold[1]} xu, cộng thẳng vào ví.</p>` : `<ul>${t.items.map(itemOf).filter(Boolean).map((x) => `<li class="${have.has(x.id) ? 'is-own' : ''}"><img src="${esc(pictureOf(x))}" alt="" loading="lazy" /><span>${esc(x.nameVi)}<small>${have.has(x.id) ? 'Đã có' : `${String(Math.round((t.percent / t.items.length) * 100) / 100).replace('.', ',')}%`}</small></span></li>`).join('')}</ul>`}</section>`).join('')}</div>
        </div>
      </div>`;
  }

  const spring = 'cubic-bezier(0.3, 0.7, 0.3, 1)';
  /** Vặn tay quay, viên nang xóc trong vòm, một viên lăn ra cửa rồi phóng ra giữa màn. */
  async function show(page, tier) {
    if (isCalm()) return;
    // Trang sảnh có thể vẽ lại bất cứ lúc nào, nên máy diễn trên một bản sao nổi phía trên
    const from = page.querySelector('.gc-rig').getBoundingClientRect(); const big = Math.min(innerWidth * 0.86, innerHeight * 0.62, 470);
    const card = document.createElement('div'); card.className = `gc-ghost ${[...page.classList].find((c) => c.startsWith('is-')) || ''}`;
    card.append(document.createElement('div'), page.querySelector('.gc-rig').cloneNode(true)); card.firstChild.className = 'gc-veil'; document.body.append(card);
    const rig = RIG[page.dataset.machine]; const $ = (q) => card.querySelector(q); const box = $('.gc-rig'); const w = big;
    Object.assign(box.style, { width: `${big}px`, left: `${(innerWidth - big) / 2}px`, top: `${(innerHeight - big * 1.25) / 2}px` });
    const at = `translate(${from.left + from.width / 2 - innerWidth / 2}px, ${from.top + from.height / 2 - innerHeight / 2}px) scale(${from.width / big})`;
    $('.gc-veil').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: 'both' }); sfx('equip');
    await box.animate([{ transform: at }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.15)' }).finished;
    const crank = $('.gc-crank'); const turns = rig.spin === 'wheel' ? [{ rotate: '0deg' }, { rotate: '380deg', offset: 0.45 }, { rotate: '350deg', offset: 0.52 }, { rotate: '1080deg' }] : [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(720deg)' }];
    const spin = crank.animate(turns, { duration: 1500, easing: 'ease-in-out' });
    [0, 260, 520, 780, 1040, 1300].forEach((t, i) => setTimeout(() => sfx(i % 2 ? 'equip' : 'card_place'), t));
    for (const c of card.querySelectorAll('.gc-cap')) { const hop = () => `translate(${(Math.random() - 0.5) * w * 0.17}px, ${-Math.random() * w * 0.26}px) rotate(${(Math.random() - 0.5) * 300}deg)`; c.animate([{ transform: 'none' }, { transform: hop(), offset: 0.2 }, { transform: 'none', offset: 0.36 }, { transform: hop(), offset: 0.54 }, { transform: 'none', offset: 0.7 }, { transform: hop(), offset: 0.84 }, { transform: 'none' }], { duration: 1480 + Math.random() * 160, easing: 'ease-in-out' }); }
    box.animate([0, -1, 1, -1, 1, -0.6, 0.6, 0].map((q) => ({ transform: `translateX(${q * 3}px) rotate(${q * 0.5}deg)` })), { duration: 380, iterations: 4 });
    await spin.finished;
    const out = $('.gc-out'); out.innerHTML = capsule(tier); sfx('card_draw');
    const r = out.getBoundingClientRect(); const dx = innerWidth / 2 - (r.left + r.width / 2); const dy = innerHeight / 2 - (r.top + r.height / 2);
    await out.animate([{ opacity: 1, transform: 'translate(-50%, -50%) scale(0.25) rotate(-160deg)' }, { opacity: 1, transform: `translate(-50%, calc(-50% + ${w * 0.10}px)) scale(1) rotate(20deg)`, offset: 0.34, easing: 'ease-out' }, { opacity: 1, transform: `translate(-50%, calc(-50% + ${w * 0.03}px)) scale(1) rotate(80deg)`, offset: 0.46, easing: 'ease-in' }, { opacity: 1, transform: `translate(-50%, calc(-50% + ${w * 0.10}px)) scale(1.02, 0.96) rotate(120deg)`, offset: 0.58, easing: spring }, { opacity: 1, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(2.4) rotate(360deg)` }], { duration: 1250, easing: 'ease-in' }).finished;
    out.innerHTML = '';
    return () => card.remove(); // màn mở viên nang che kín rồi mới gỡ
  }
  const SOUND = { shake: 'equip', open: 'skill', flip: 'card_draw', epic: 'heal', legend: 'skill', throw: 'card_draw' };

  async function pull(id, n) {
    if (isGuest()) return openAuth();
    if (ui.busy) return undefined;
    ui.busy = true; ui.held = { ...walletOf() }; render(); // giữ số xu cũ trên màn tới khi lật xong, để không lộ kết quả
    try {
      const res = await api('/api/gacha/pull', { method: 'POST', body: JSON.stringify({ machine: id, times: n, opId: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 12)}` }) }).catch(() => ({ error: 'Mất kết nối, bạn thử lại nhé. Nếu đã bị trừ xu thì đồ vẫn nằm trong tủ của bạn.' }));
      if (!res.ok) { notify(res.error || 'Chưa quay được, bạn thử lại nhé.'); return undefined; }
      const best = ORDER[Math.max(...res.results.map((r) => ORDER.indexOf(r.tier)))];
      const card = document.querySelector(`.gc-card[data-machine="${id}"]`);
      const clear = card && await show(card, best);
      setTimeout(() => clear?.(), 340);
      await openBox({ capsule: best, tiers: TIER, sfx: (k) => sfx(SOUND[k] || k), results: res.results.map((r) => { const item = r.id && itemOf(r.id); return r.gold ? { name: `${vnd(r.gold)} xu`, img: '/assets/platform/hub/currencies/currency_gold_coin.webp', tier: r.tier, gold: r.gold } : { name: item?.nameVi || r.id, img: item ? pictureOf(item) : '', tier: r.tier, isNew: r.isNew, refund: r.refund }; }) });
      ui.machines = res.machines; onWallet(res);
    } finally { ui.busy = false; ui.held = null; render(); }
    return undefined;
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-gc]');
    if (el?.dataset.gc === 'pull') return void pull(el.dataset.id, Number(el.dataset.n));
    if (el?.dataset.gc === 'odds') { ui.odds = el.dataset.id; return void render(); }
    if (el?.dataset.gc === 'shut' || e.target.matches('[data-gc-back]')) { ui.odds = null; render(); }
    return undefined;
  });
  return { held: () => ui.held, load, renderPage, renderOdds, demo: show };
}
