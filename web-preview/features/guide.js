/**
 * Hướng dẫn trò chơi. Chữ và thứ tự các chương nằm ở shared/data/hub/guide.<game>.json (Studio sửa được).
 *
 * Mỗi khối trong chương có một `type`; BLOCKS bên dưới là cách vẽ từng loại. Chữ có thể gọi tên lá, thuyền trưởng
 * hay vai bằng {card:id}, {captain:id}, {role:id}: đổi tên trong Studio là hướng dẫn đổi theo. Bọc **hai dấu sao** để tô nổi điều quan trọng.
 * Kiểu dáng từng khối nằm ở themes/guide-read.css.
 * Phần riêng của một game (cách vẽ lá, dữ liệu lá) được truyền vào qua `games[slug]`, nên game khác dùng lại được nguyên màn này.
 */
import { attrs, boxItem, button, cabinet, delegate, empty, esc, icon, num, page, panel, sheet, tabs } from './page-kit.js?v=20270131w';

const slugOf = (id) => String(id || '').replace(/_/g, '-');
const EXP_CHAPTER = 'mo-rong';
const fold = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();

export function createGuide({ state, api, render, games, gameBox, expansionBox }) {
  let book = null; // đang mở trong phòng chờ: { enabled: [mã bản mở rộng], back: game đang xem trước đó }
  const ui = { chapter: '', people: 5, range: { gun: 1, scope: false, sail: false, sunk: new Set() }, card: { q: '', group: 'all', exp: 'base' }, captainExp: 'base', exp: null, expPart: 0, zoom: null, openSel: null, openSelUp: false };
  const closeSel = (shouldRender = false) => {
    if (!ui.openSel) return;
    ui.openSel = null;
    ui.openSelUp = false;
    if (shouldRender) render();
  };
  document.addEventListener('click', (e) => {
    if (ui.openSel && !e.target.closest?.('.gd-select')) closeSel(true);
  });
  document.addEventListener('keydown', (e) => {
    if (!ui.openSel) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const id = ui.openSel;
      closeSel(true);
      requestAnimationFrame(() => document.getElementById(id)?.focus());
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const opts = [...document.querySelectorAll(`#gd-menu-${ui.openSel} .st-sel-opt`)];
      if (!opts.length) return;
      e.preventDefault();
      const idx = opts.indexOf(document.activeElement);
      const next = e.key === 'ArrowDown' ? (idx < 0 ? 0 : (idx + 1) % opts.length) : (idx <= 0 ? opts.length - 1 : idx - 1);
      opts[next].focus();
    }
  }, true);
  const docs = {};
  const slug = () => slugOf(state.guideGameId);
  const kit = () => games[slug()];

  async function load(force = false) {
    const id = slug();
    if (!id || !state.guides?.includes(id) || (docs[id] && !force)) return;
    const res = await api(`/api/guide?game=${id}`).catch(() => ({}));
    if (res.ok) docs[id] = res.guide;
  }
  /** Mở thẳng một game từ sảnh, hoặc về thư viện khi bỏ trống. */
  function open(gameId = null) {
    state.nav = 'guide';
    state.guideGameId = gameId;
    Object.assign(ui, { chapter: '', exp: null, zoom: null });
    load().then(render);
  }

  /* ---------- Chữ có gọi tên lá ---------- */
  const REF = /\{(card|captain|role):([a-z0-9_]+)\}/g;
  const mark = (html) => html.replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
  const plain = (text) => mark(esc(text)).replace(REF, (_, kind, id) => esc(kit().name(kind, id)));
  const rich = (text) => mark(esc(text)).replace(REF, (_, kind, id) => `<button type="button" class="gd-ref" ${attrs({ 'data-gd': 'zoom', 'data-kind': kind, 'data-id': id })}>${esc(kit().name(kind, id))}</button>`).replace(/(<button[^>]*>[^<]*<\/button>)([.,:;?])/g, '<span class="gd-keep">$1$2</span>'); // dấu câu đi liền tên lá, không rớt xuống đầu dòng

  /* ---------- Từng loại khối ---------- */
  /** Hình của một ý: trò không có lá thì lấy hình của bộ hình riêng, trò có lá thì là chính lá đó, bấm vào xem to. */
  const figure = (id) => {
    if (!id) return '';
    if (kit().figure) { const art = kit().figure(id); return art && `<span class="gd-fig">${art}</span>`; }
    const card = kit().find('card', id);
    return card ? `<button type="button" class="gd-thumb" ${attrs({ 'data-gd': 'zoom', 'data-kind': 'card', 'data-id': id, 'aria-label': kit().name('card', id) })}>${kit().render('card', card)}</button>` : '';
  };
  const isWide = (html) => /class="gd-fig"><svg/.test(html) || (html.match(/<img/g) || []).length > 1 || Number(/--fw:(\d+)/.exec(html)?.[1] || 0) > 3;
  const heading = (b) => (b.title ? `<h3 class="gd-h">${plain(b.title)}</h3>` : '');
  const tile = (kind, item) => `<button type="button" class="gd-tile" ${attrs({ 'data-gd': 'zoom', 'data-kind': kind, 'data-id': item.id, 'aria-label': kit().name(kind, item.id) })}>${kit().render(kind, item)}</button>`;
  const expSelect = (id, value, kind, act) => {
    const has = kit().expansions().filter((e) => kit().all(kind).some((x) => x.expansion === e.id));
    const list = [...has.map((e) => [e.id, e.nameVi]), ['all', 'Tất cả các bộ']];
    const current = list.find(([eid]) => eid === value) || list[0];
    const isOpen = ui.openSel === id;
    const menuId = `gd-menu-${id}`;
    const menu = isOpen
      ? `<ul class="st-sel-menu ${ui.openSelUp ? 'is-up' : ''}" id="${menuId}" role="listbox" aria-label="Bộ bài">
          ${list.map(([eid, label]) => {
            const selected = eid === value;
            return `<li role="presentation"><button type="button" class="st-sel-opt ${selected ? 'is-selected' : ''}" role="option" aria-selected="${selected}" ${attrs({ 'data-gd': 'selPick', 'data-act': act, 'data-id': eid, 'data-sel': id })}><span class="st-sel-opt-label">${esc(label)}</span>${selected ? '<span class="st-sel-tick" aria-hidden="true">✓</span>' : ''}</button></li>`;
          }).join('')}
        </ul>`
      : '';
    return `<div class="st-select gd-select ${isOpen ? 'is-open' : ''}">
      <button type="button" class="st-sel-btn" role="combobox" aria-haspopup="listbox" aria-expanded="${isOpen}" ${attrs({ id, 'aria-controls': isOpen ? menuId : false, 'data-gd': 'selToggle', 'data-sel': id })}>
        <span class="st-sel-val">${esc(current?.[1] || '')}</span>
        <span class="st-sel-chev" aria-hidden="true"></span>
      </button>
      ${menu}
    </div>`;
  };
  const inExp = (list, exp) => list.filter((x) => exp === 'all' || x.expansion === exp);
  /** Danh sách lá đang hiện, cũng là thứ tự khi bấm Trước / Sau ở hộp xem lá. */
  const shownCards = () => {
    const q = fold(ui.card.q.trim());
    return inExp(kit().all('card'), ui.card.exp).filter((c) => (ui.card.group === 'all' || kit().groupOf(c) === ui.card.group) && (!q || fold(`${kit().name('card', c.id)} ${c.descriptionVi}`).includes(q)));
  };
  const shownList = (kind) => (kind === 'card' ? shownCards() : kind === 'captain' ? inExp(kit().all('captain'), ui.captainExp) : kit().all(kind));

  const BLOCKS = {
    /** Ba ô to đầu chương: mục tiêu, điều phải nhớ, khi nào xong. */
    goal: (b) => `${heading(b)}<ul class="gd-goal gd-cols" data-n="${b.items.length}">${b.items.map((it) => `<li><b>${plain(it.title)}</b><p>${rich(it.text)}</p></li>`).join('')}</ul>`,

    /** Danh sách ý. Có hình thì hình nằm trái chữ, hình dài (nhiều lá, dải biển) thì nằm trên; cả khối theo một kiểu cho thẳng hàng. */
    facts(b) {
      const art = b.items.map((it) => figure(it.card)); const wide = art.some((x) => x && isWide(x)); const any = art.some(Boolean);
      return `${heading(b)}<ul class="gd-facts gd-cols ${wide ? 'is-wide' : any ? 'is-slim' : 'is-text'}" data-n="${b.items.length}">${b.items.map((it, i) => `<li>${art[i]}<div><b>${plain(it.title)}</b><p>${rich(it.text)}</p></div></li>`).join('')}</ul>`;
    },

    steps(b) {
      const art = b.items.map((it) => figure(it.card));
      return `${heading(b)}<ol class="gd-steps gd-cols ${art.some(Boolean) ? 'has-art' : ''}" data-n="${b.items.length}">${b.items.map((it, i) => `<li>${art[i]}<div><span>${i + 1}</span><b>${plain(it.title)}</b><p>${rich(it.text)}</p></div></li>`).join('')}</ol>`;
    },

    /** Đi từng bước một ví dụ, các bước nối nhau thành một đường dọc. */
    walk: (b) => `${heading(b)}<ol class="gd-walk">${b.items.map((it, i) => `<li><span>${i + 1}</span><div><b>${plain(it.title)}</b><p>${rich(it.text)}</p></div>${figure(it.card)}</li>`).join('')}</ol>`,

    /** Bảng tra hai cột. */
    table: (b) => `${heading(b)}<dl class="gd-look">${b.items.map((it) => `<div><dt>${rich(it.title)}</dt><dd>${rich(it.text)}</dd></div>`).join('')}</dl>`,

    /** Ô nhắc: điều phải nhớ, mẹo, hoặc chỗ hay nhầm. */
    note: (b) => `<aside class="gd-note is-${b.tone || 'nho'}"><h3>${plain(b.title || { nho: 'Nhớ', meo: 'Mẹo', nham: 'Hay nhầm' }[b.tone || 'nho'])}</h3><ul>${b.items.map((it) => `<li><b>${plain(it.title)}</b> ${rich(it.text)}</li>`).join('')}</ul></aside>`,

    roles(b) {
      const split = kit().roleSplit();
      const counts = Object.keys(split).map(Number).filter((n) => n >= 4);
      const seats = split[ui.people] || [];
      return `${heading(b)}
        <div class="gd-roles">${kit().all('role').map((r) => `<div>${tile('role', r)}<p>${esc(r.short)}</p></div>`).join('')}</div>
        ${panel({
          title: 'Chia vai theo số người',
          body: `${tabs(counts.map((n) => [n, String(n)]), ui.people, (n) => ({ 'data-gd': 'people', 'data-id': n }), { label: 'Số người', cls: 'is-compact' })}
            <ul class="gd-split">${kit().all('role').filter((r) => seats.includes(r.id)).map((r) => { const n = seats.filter((x) => x === r.id).length; return `<li><span>${`<img src="${esc(kit().portrait('role', r.id))}" alt="" loading="lazy" decoding="async" />`.repeat(n)}</span><b>${n} ${esc(r.name)}</b></li>`; }).join('')}</ul>`,
        })}`;
    },

    range(b) {
      const r = ui.range;
      const guns = [[1, 'Pháo thường'], ...kit().guns().filter((g) => g.range > 1).map((g) => [g.range, kit().shortName(g.id)])];
      const captains = kit().all('captain').filter((c) => c.expansion === 'base').slice(0, 7);
      const alive = captains.map((_, i) => i).filter((i) => !r.sunk.has(i));
      const seats = captains.map((c, i) => {
        const a = Math.PI / 2 + (i / captains.length) * Math.PI * 2;
        const gap = Math.abs(alive.indexOf(i) - alive.indexOf(0));
        const far = Math.max(1, Math.min(gap, alive.length - gap) - (r.scope ? 1 : 0) + (r.sail ? 1 : 0));
        const cls = i === 0 ? 'is-you' : r.sunk.has(i) ? 'is-sunk' : far <= r.gun ? 'is-in' : 'is-out';
        const text = i === 0 ? 'Bạn' : r.sunk.has(i) ? 'Chìm' : `Cách ${far}`;
        return `<button type="button" class="${cls}" style="left:${50 + Math.cos(a) * 40}%;top:${50 + Math.sin(a) * 38}%" ${attrs({ 'data-gd': 'sink', 'data-id': i, disabled: i === 0, 'aria-label': i === 0 ? 'Bạn' : `Tàu ${i}: ${text}${cls === 'is-in' ? ', trong tầm' : ''}` })}><img src="${esc(kit().portrait('captain', c.id))}" alt="" loading="lazy" decoding="async" /><b>${text}</b></button>`;
      });
      const hit = seats.filter((s) => s.includes('class="is-in"')).length;
      const toggle = (key, label) => `<label class="gd-toggle"><span>${esc(label)}</span><input type="checkbox" role="switch" class="pg-switch" id="gd-${key}" ${attrs({ 'data-gd': 'toggle', 'data-id': key, checked: r[key] })} /></label>`;
      return `${heading(b)}
        <div class="gd-range">
          <div class="gd-table"><p><b>${hit}</b>tàu trong tầm</p>${seats.join('')}</div>
          <div class="gd-controls">
            <small>Pháo của bạn</small>
            <div class="gd-guns">${guns.map(([n, label]) => `<button type="button" aria-pressed="${r.gun === n}" ${attrs({ 'data-gd': 'gun', 'data-id': n })}><b>${n}</b><span>${esc(label)}</span></button>`).join('')}</div>
            ${toggle('scope', `Bạn có ${kit().name('card', 'brass_spyglass')}`)}
            ${toggle('sail', `Các tàu kia có ${kit().name('card', 'saddle_horse')}`)}
            <p class="pg-hint">Chạm vào một tàu để đánh chìm, xem bàn hẹp lại thế nào.</p>
          </div>
        </div>`;
    },

    cards(b) {
      const list = shownCards();
      return `${heading(b)}
        <div class="gd-tools">
          <input type="search" id="gd-search" class="pg-input" data-gd="search" placeholder="Tìm tên lá hoặc công dụng" value="${esc(ui.card.q)}" autocomplete="off" aria-label="Tìm lá bài" />
          ${expSelect('gd-card-exp', ui.card.exp, 'card', 'cardExp')}
          ${tabs([['all', 'Tất cả'], ...kit().groups()], ui.card.group, (id) => ({ 'data-gd': 'group', 'data-id': id }), { label: 'Loại lá' })}
        </div>
        ${list.length ? `<div class="gd-grid">${list.map((c) => tile('card', c)).join('')}</div>` : empty({ ico: 'eye', title: 'Không có lá nào khớp', text: 'Thử từ khác hoặc chọn tất cả các bộ.' })}`;
    },

    captains: (b) => `${heading(b)}
      <div class="gd-tools">${expSelect('gd-cap-exp', ui.captainExp, 'captain', 'captainExp')}</div>
      <div class="gd-grid">${shownList('captain').map((c) => tile('captain', c)).join('')}</div>`,

    expansions(b) {
      const list = kit().expansions().filter((e) => e.id !== 'base');
      const cur = list.find((e) => e.id === ui.exp);
      const box = (e) => `<img src="${esc(expansionBox(e.id))}" alt="" loading="lazy" />`;
      const tag = (e) => (book?.enabled.includes(e.id)
        ? '<em class="gd-on">Đang bật ở bàn này</em>'
        : e.status === 'ready' ? '<em class="gd-ready">Đang mở</em>' : '<em class="gd-soon">Sắp ra mắt</em>');
      if (!cur) {
        return `${heading(b)}<div class="gd-boxes">${list.map((e) => `<button type="button" class="${e.status === 'ready' ? 'is-ready' : 'is-soon'}" ${attrs({ 'data-gd': 'exp', 'data-id': e.id })}>${box(e)}<span><b>${esc(e.nameVi)}</b>${tag(e)}<small>${esc(kit().contents(e.id).map((g) => `${g.items.length} ${g.unit}`).join(' · '))}</small></span></button>`).join('')}</div>`;
      }
      // Mỗi bản chia thành các mục, một thanh ngang dính ở trên để nhảy mục; hàng hộp phía trên để đổi sang bản khác mà không phải quay lại
      const parts = [
        cur.howTo?.length && { title: 'Cách chơi', body: `<ol class="gd-steps is-exp">${cur.howTo.map((t, i) => `<li><span>${i + 1}</span><div><p>${esc(t)}</p></div></li>`).join('')}</ol>` },
        ...kit().contents(cur.id).filter((g) => g.items.length).map((g) => ({
          title: g.title.replace(/ mới$/, ''), n: g.items.length,
          body: g.kind
            ? `<div class="gd-grid${g.kind === 'event' ? ' is-events' : ''}">${g.items.map((x) => tile(g.kind, x)).join('')}</div>`
            : `<ul class="gd-facts is-text">${g.items.map((x) => `<li><div><b>${esc(x.title)}</b><p>${esc(x.text)}</p></div></li>`).join('')}</ul>`,
        })),
      ].filter(Boolean);
      const at = Math.min(ui.expPart, Math.max(0, parts.length - 1));
      const shelfOf = [...list].sort((a, b) => Number(b.status === 'ready') - Number(a.status === 'ready'));
      return `
        <nav class="gd-exp-strip" aria-label="Chọn bản mở rộng">
          <button type="button" class="is-all" data-gd="exp" data-id="">Tất cả</button>
          ${shelfOf.map((e) => `<button type="button" class="${e.status === 'ready' ? '' : 'is-soon'}" ${attrs({ 'data-gd': 'exp', 'data-id': e.id, 'aria-current': e === cur ? 'true' : null, title: e.nameVi })}>${box(e)}<span>${esc(e.nameVi.replace(/\s*\(.*\)$/, ''))}</span></button>`).join('')}
        </nav>
        <div class="gd-exp">
          <div class="gd-exp-hero">
            ${box(cur)}
            <span>
              <div class="gd-exp-badges">${tag(cur)}<small>${esc(cur.minPlayers || 4)}–${esc(cur.maxPlayers || 8)} người</small>${cur.year ? `<small>Bản ${esc(cur.year)}</small>` : ''}</div>
              <h3>${esc(cur.nameVi)}</h3>
              <p>${esc(cur.descriptionVi)}</p>
            </span>
          </div>
        </div>
        ${parts.length ? `<div class="gd-parts" role="tablist" aria-label="Các mục của bản này">${parts.map((x, i) => `<button type="button" role="tab" ${attrs({ 'data-gd': 'expPart', 'data-id': i, 'aria-selected': String(i === at) })}>${esc(x.title)}${x.n ? `<i>${x.n}</i>` : ''}</button>`).join('')}</div>
        <div class="gd-part" role="tabpanel">${parts[at].body}</div>` : '<p class="pg-hint">Bản này đang được soạn luật.</p>'}`;
    },
  };

  /* ---------- Hộp xem một lá ---------- */
  function siblings({ kind, id }) {
    const exp = ui.chapter === 'mo-rong' && ui.exp;
    const list = exp ? kit().all(kind).filter((x) => x.expansion === exp) : shownList(kind);
    const at = list.findIndex((x) => x.id === id);
    return at < 0 ? [] : [list[at - 1], list[at + 1]];
  }
  function renderSheet() {
    if (state.nav !== 'guide' || !ui.zoom || !kit()) return '';
    const { kind, id } = ui.zoom;
    const item = kit().find(kind, id);
    if (!item) return '';
    const [prev, next] = siblings(ui.zoom);
    const step = (x, label) => button(label, { on: { 'data-gd': 'zoom', 'data-kind': kind, 'data-id': x?.id, disabled: !x } });
    const { text, facts } = kit().describe(kind, item);
    return sheet({
      title: kit().name(kind, id),
      close: { 'data-gd': 'close' },
      cls: 'gd-zoom',
      body: `<div class="gd-zoom-card">${kit().render(kind, item)}</div><div class="gd-zoom-text"><p>${esc(text)}</p>${facts.length ? `<ul>${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${prev || next ? `<div class="gd-zoom-nav">${step(prev, 'Lá trước')}${step(next, 'Lá sau')}</div>` : ''}</div>`,
    });
  }

  /* ---------- Trang ---------- */
  const shelf = (title, list, more) => (list.length ? panel({ title, count: list.length, unit: 'trò chơi', body: `<div class="pg-shelf">${list.map((g) => boxItem({ img: gameBox(g.id), name: g.name, on: { 'data-gd': 'game', 'data-id': g.id }, ...more(g) })).join('')}</div>` }) : '');
  function renderLibrary() {
    const ready = (g) => state.guides?.includes(slugOf(g.id)) && games[slugOf(g.id)];
    const list = [...(state.games || [])].sort((a, b) => Number(Boolean(ready(b))) - Number(Boolean(ready(a))));
    return page({
      name: 'Hướng dẫn trò chơi',
      art: 'guide',
      lead: 'Chọn một trò để xem luật, lá bài và nhân vật.',
      body: cabinet([
        shelf('Đọc được ngay', list.filter(ready), (g) => ({ big: true, sub: g.tagline || '', cta: 'Đọc hướng dẫn →' })),
        shelf('Đang soạn', list.filter((g) => !ready(g)), () => ({ off: true })),
      ]),
    });
  }

  function renderPage() {
    if (!state.guideGameId || !kit()) return renderLibrary();
    const doc = docs[slug()];
    const back = { label: 'Tất cả trò chơi', on: { 'data-gd': 'library' } };
    if (!doc || (!kit().plain && !kit().all('card').length)) return page({ name: 'Hướng dẫn', art: 'guide', back, body: '<p class="pg-wait">Đang mở hướng dẫn…</p>' });
    return page({
      name: doc.title,
      art: 'guide',
      back,
      lead: esc(doc.summary),
      aside: `<span class="pg-stat"><small>Người chơi</small><b>${esc(doc.players)}</b></span><span class="pg-stat"><small>Thời gian</small><b>${esc(doc.minutes)}</b></span>`,
      body: renderChapters(doc),
    });
  }

  /** Mục lục và chương đang đọc: dùng chung cho màn Hướng dẫn và cuốn sách mở trong phòng chờ. */
  function renderChapters(doc) {
    const at = Math.max(0, doc.chapters.findIndex((c) => c.id === ui.chapter)); const chapter = doc.chapters[at];
    const turn = (c, label, cls) => (c ? `<button type="button" class="${cls}" ${attrs({ 'data-gd': 'chapter', 'data-id': c.id })}><small>${label}</small><b>${plain(c.title)}</b></button>` : '<span></span>');
    return `
        <div class="gd-layout">
          <nav class="gd-nav" aria-label="Các chương">${doc.chapters.map((c, i) => `<button type="button" ${attrs({ 'data-gd': 'chapter', 'data-id': c.id, 'aria-current': c === chapter ? 'page' : null })}><i>${i + 1}</i>${plain(c.title)}</button>`).join('')}</nav>
          <article class="gd-article pg-cab" id="gd-article">
            <h2 class="pg-carve">${plain(chapter.title)}</h2>
            ${chapter.lead ? `<p class="gd-lead">${rich(chapter.lead)}</p>` : ''}
            ${chapter.blocks.map((b) => `<section class="gd-block is-${b.type}">${BLOCKS[b.type]?.(b) || ''}</section>`).join('')}
            <footer class="gd-turn">${turn(doc.chapters[at - 1], 'Chương trước', 'is-prev')}${turn(doc.chapters[at + 1], 'Đọc tiếp', 'is-next')}</footer>
          </article>
        </div>`;
  }

  /* ---------- Cuốn sách mở ngay trong phòng chờ và trong trận ---------- */
  function openBook({ gameId, enabled, people }) {
    book = { enabled: enabled.filter((id) => id !== 'base'), back: state.guideGameId };
    state.guideGameId = gameId;
    Object.assign(ui, { chapter: '', exp: null, zoom: null, people });
    load().then(render);
    render();
  }
  function closeBook() {
    if (!book) return;
    state.guideGameId = book.back;
    book = null;
    ui.zoom = null;
  }
  /** `alert`: việc đang chờ người đọc trong trận (tới lượt, bị bắn), bấm vào là đóng sách. */
  function renderBook(alert = '') {
    if (!book) return '';
    const doc = docs[slug()];
    const on = book.enabled.map((id) => kit().expansions().find((e) => e.id === id)).filter(Boolean);
    return `
      <div class="pg-sheet-bg gd-book-bg" data-gd="bookClose" data-sheet-bg>
        <section class="pg-sheet gd-book ${kit()?.figure ? `is-${kit().look || 'paper'}` : ''}" role="dialog" aria-modal="true" aria-label="Hướng dẫn">
          <header class="gd-book-head">
            <img src="${esc(gameBox(state.guideGameId))}" alt="" />
            <div><h2>${esc(doc?.title || 'Hướng dẫn')}</h2><p>${on.length ? 'Bàn này đang bật:' : kit().plain ? esc(doc?.summary || '') : 'Bàn này chơi bộ gốc, chưa bật bản mở rộng.'}</p></div>
            ${on.length ? `<div class="gd-book-exps">${on.map((e) => `<button type="button" ${attrs({ 'data-gd': 'bookExp', 'data-id': e.id, 'aria-pressed': String(ui.exp === e.id) })}><img src="${esc(expansionBox(e.id))}" alt="" />${esc(e.nameVi.replace(/\s*\(.*\)$/, ''))}</button>`).join('')}</div>` : ''}
            <button type="button" class="pg-x" data-gd="bookClose" aria-label="Đóng">×</button>
          </header>
          ${alert ? `<button type="button" class="gd-book-alert" data-gd="bookQuit">${esc(alert)}<span>Đóng sách</span></button>` : ''}
          <div class="gd-book-body" data-keep-scroll="gd-book">${doc && (kit().plain || kit().all('card').length) ? renderChapters(doc) : '<p class="pg-wait">Đang mở hướng dẫn…</p>'}</div>
        </section>
      </div>`;
  }

  /** Đổi chương khi đã cuộn sâu thì đưa về đầu chương mới. */
  function toTop() {
    const inner = document.querySelector('.gd-book-body');
    if (inner) inner.scrollTop = 0;
    const nav = document.querySelector('.gd-layout');
    const edge = innerWidth <= 760 ? 68 : 8; // điện thoại có thanh gỗ dính ở trên
    const top = nav?.getBoundingClientRect().top;
    if (!inner && top < edge) window.scrollTo({ top: top + window.scrollY - edge });
    const cur = document.querySelector('.gd-nav [aria-current]');
    cur?.parentElement.scrollTo({ left: cur.offsetLeft - 60 });
  }

  /** Thanh ngang dài hơn màn hình thì kéo mục đang chọn vào giữa. */
  function showCurrent() {
    for (const el of document.querySelectorAll('.gd-exp-strip [aria-current], .gd-parts [aria-selected="true"]')) el.parentElement.scrollTo({ left: el.offsetLeft - (el.parentElement.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }

  delegate('gd', {
    game: (el) => { open(el.dataset.id); render(); window.scrollTo(0, 0); },
    library: () => { state.guideGameId = null; render(); window.scrollTo(0, 0); },
    chapter: (el) => { ui.chapter = el.dataset.id; ui.exp = null; render(); toTop(); },
    people: (el) => { ui.people = Number(el.dataset.id); render(); },
    gun: (el) => { ui.range.gun = Number(el.dataset.id); render(); },
    toggle: (el) => { ui.range[el.dataset.id] = el.checked; render(); },
    sink: (el) => { const i = Number(el.dataset.id); if (!ui.range.sunk.delete(i)) ui.range.sunk.add(i); render(); },
    search: (el) => { ui.card.q = el.value; render(); },
    group: (el) => { ui.card.group = el.dataset.id; render(); },
    cardExp: (el) => { ui.card.exp = el.value; render(); },
    captainExp: (el) => { ui.captainExp = el.value; render(); },
    selToggle: (el) => {
      const id = el.dataset.sel;
      if (ui.openSel === id) { closeSel(true); return; }
      const rect = el.getBoundingClientRect();
      const host = el.closest('.gd-book-body') || document.documentElement;
      const hostRect = host === document.documentElement ? { top: 0, bottom: window.innerHeight } : host.getBoundingClientRect();
      const spaceBelow = Math.min(window.innerHeight, hostRect.bottom) - rect.bottom;
      const spaceAbove = rect.top - Math.max(0, hostRect.top);
      ui.openSel = id;
      ui.openSelUp = spaceBelow < 240 && spaceAbove > spaceBelow;
      render();
      requestAnimationFrame(() => document.getElementById(`gd-menu-${id}`)?.querySelector('.st-sel-opt[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
    },
    selPick: (el) => {
      const act = el.dataset.act;
      const selId = el.dataset.sel;
      const val = el.dataset.id;
      if (act === 'cardExp') ui.card.exp = val;
      else if (act === 'captainExp') ui.captainExp = val;
      closeSel(false);
      render();
      requestAnimationFrame(() => document.getElementById(selId)?.focus());
    },
    exp: (el) => { ui.exp = el.dataset.id || null; ui.expPart = 0; render(); toTop(); showCurrent(); },
    expPart: (el) => { // nội dung mục mới bắt đầu ngay dưới thanh mục, thanh vẫn đứng yên một chỗ
      ui.expPart = Number(el.dataset.id);
      render();
      const inner = document.querySelector('.gd-book-body');
      const lift = (document.querySelector('.gd-part')?.getBoundingClientRect().top ?? 0) - (document.querySelector('.gd-parts')?.getBoundingClientRect().bottom ?? 0) - 12;
      if (lift < 0) { if (inner) inner.scrollTop += lift; else window.scrollBy(0, lift); }
      showCurrent();
    },
    zoom: (el) => { ui.zoom = { kind: el.dataset.kind, id: el.dataset.id }; render(); },
    bookExp: (el) => { ui.chapter = EXP_CHAPTER; ui.exp = el.dataset.id; ui.expPart = 0; render(); toTop(); showCurrent(); },
    bookClose: () => { if (ui.zoom) ui.zoom = null; else closeBook(); render(); },
    bookQuit: () => { closeBook(); render(); },
    close: () => { ui.zoom = null; render(); },
  });

  return { load, open, openBook, closeBook, renderBook, isBookOpen: () => Boolean(book), renderPage, renderSheet, isZooming: () => Boolean(ui.zoom) };
}
