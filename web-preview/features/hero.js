/**
 * Băng rôn chính của sảnh: sân khấu của trò đang chọn và các sự kiện, tự chuyển theo thanh sáng.
 *
 * Sự kiện đọc từ shared/data/hub/banners.json: `type: "event"`, `placement: "hero"`. Thêm, tắt, hẹn giờ một băng rôn chỉ sửa file đó:
 *   bgImage (rộng, máy tính), bgImageMobile (điện thoại, bỏ trống thì dùng bgImage), focus (chỗ cần giữ khi ảnh bị cắt), align (left | center | right: chữ nằm bên nào), tone (gold | ivory | silver: màu chữ tên),
 *   accentColor, kicker, title, desc, primaryCta, secondaryCta, durationMs, startAt, endAt, priority (cao hơn sân khấu thì đứng trước).
 * Đổi băng rôn chỉ đổi lớp CSS, không vẽ lại cả màn. Màn vẽ lại vì việc khác thì phần này đứng nguyên (motion/patch.js) nên thanh sáng chạy tiếp.
 */
import { isCalm } from '../motion/level.js?v=20270131w';
import { button, delegate, esc } from './page-kit.js?v=20270131w';

const STAGE = 'stage';
const ALIGN = ['left', 'center', 'right'];

export function createHero({ state, games, stage }) {
  let now = null; // id băng rôn đang hiện
  const seen = new Set(); // ảnh nào từng hiện hoặc sắp hiện thì mới tải

  /** Sân khấu của trò và các sự kiện đang chạy, xếp theo độ ưu tiên. */
  function slides(g) {
    const events = (state.hubBanners || []).filter((s) => s.type === 'event' && s.placement === 'hero');
    return [{ id: STAGE, title: g.name, priority: games.spotlight(g.id)?.priority ?? 0, durationMs: games.spotlight(g.id)?.durationMs, stage: true }, ...events]
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));
  }

  const cta = (c, kind) => (c?.label ? button(c.label, { kind, on: { 'data-banner-action': c.action } }) : '');
  /** Tranh nền: điện thoại lấy bản vẽ riêng. Chưa tới lượt thì chỉ ghi địa chỉ, load() mới tải. */
  const scene = (s, ready) => `<picture>${s.bgImageMobile ? `<source media="(max-width: 760px)" ${ready ? 'srcset' : 'data-srcset'}="${esc(s.bgImageMobile)}" />` : ''}<img class="hb-scene" ${ready ? 'src' : 'data-src'}="${esc(s.bgImage)}" alt="" style="--focus:${esc(s.focus || '50% 50%')}" /></picture>`;
  const event = (s) => `
    <section class="hb-stage hb-event is-${ALIGN.includes(s.align) ? s.align : 'left'}" aria-label="${esc(s.title)}">
      ${s.bgImage ? scene(s, seen.has(s.id)) : ''}
      <div class="hb-copy">
        ${s.kicker ? `<strong>${esc(s.kicker)}</strong>` : ''}
        <h2 class="pg-carve">${esc(s.title)}</h2>
        <p>${esc(s.desc || '')}</p>
        <div class="hb-acts">${cta(s.primaryCta, 'main')}${cta(s.secondaryCta, 'chip')}</div>
      </div>
    </section>`;
  const look = (s) => [s.accentColor && `--game:${s.accentColor}`, ['ivory', 'silver'].includes(s.tone) && `--pg-carve:var(--mat-title-${s.tone})`].filter(Boolean).join(';');

  function render(g) {
    const list = slides(g);
    const kept = list.find((s) => s.id === now);
    const on = kept || list[0];
    now = on.id;
    const at = list.indexOf(on);
    seen.add(on.id).add(list[(at + 1) % list.length].id);
    if (list.length === 1) return stage(g);
    return `
      <div class="hr" role="region" aria-roledescription="băng chuyền" aria-label="Nổi bật ở sảnh">
        <div class="hr-slides">${list.map((s) => `<div class="hr-slide ${s === on ? 'is-on' : ''}" data-slide="${esc(s.id)}" ${s === on ? '' : 'inert'} style="${esc(s.stage ? '' : look(s))}">${s.stage ? stage(g) : event(s)}</div>`).join('')}</div>
        <div class="hr-bars" role="group" aria-label="Chọn băng rôn">${list.map((s) => `
          <button type="button" class="${s === on ? 'is-on' : ''}" data-hr="go" data-id="${esc(s.id)}" aria-pressed="${s === on}" style="--run:${s.durationMs || state.hubBannerMs || 9000}ms;--ran:0ms">
            <i><u></u></i><s></s><span>${esc(s.title)}</span>
          </button>`).join('')}</div>
      </div>`;
  }

  const load = (el) => { const wide = el?.querySelector('[data-srcset]'); if (wide) { wide.srcset = wide.dataset.srcset; delete wide.dataset.srcset; } const img = el?.querySelector('[data-src]'); if (img) { img.src = img.dataset.src; delete img.dataset.src; seen.add(el.dataset.slide); } };
  function go(id) {
    const all = [...document.querySelectorAll('.hr-slide')];
    const at = all.findIndex((x) => x.dataset.slide === id);
    if (at < 0) return;
    now = id;
    load(all[at]); load(all[(at + 1) % all.length]);
    all.forEach((x, i) => { x.classList.toggle('is-on', i === at); x.inert = i !== at; });
    document.querySelectorAll('.hr-bars button').forEach((b, i) => { b.classList.remove('is-on', 'is-full'); b.style.setProperty('--ran', '0ms'); if (i === at) { void b.offsetWidth; b.classList.add('is-on'); } b.setAttribute('aria-pressed', String(i === at)); });
  }
  const step = (by) => {
    const ids = [...document.querySelectorAll('.hr-slide')].map((x) => x.dataset.slide);
    if (ids.length > 1) go(ids[(ids.indexOf(now) + by + ids.length) % ids.length]);
  };

  delegate('hr', { go: (el) => go(el.dataset.id) });
  // Thanh đầy: loé sáng rồi sang băng rôn kế tiếp.
  document.addEventListener('animationend', (e) => {
    if (e.target.tagName !== 'U' || isCalm()) return;
    const bar = e.target.closest('.hr-bars .is-on');
    if (!bar) return;
    bar.classList.add('is-full');
    const from = now;
    setTimeout(() => { if (now === from) step(1); }, 320);
  });
  // Vuốt ngang trên điện thoại.
  let touch = null;
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; touch = e.target.closest?.('.hr-slides') ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches[0], dx = t.clientX - touch.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(t.clientY - touch.y) * 1.5) step(dx < 0 ? 1 : -1);
    touch = null;
  }, { passive: true });
  // Chọn trò khác trên kệ thì quay về sân khấu của trò đó.
  games.onPick(() => { now = STAGE; });

  return { render, go };
}
