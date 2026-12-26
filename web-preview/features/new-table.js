/**
 * Bảng "Tạo bàn mới". Dùng cho mọi trò: trò nào có danh sách bản mở rộng thì hiện thêm cột chọn bản mở rộng.
 *
 * Bản mở rộng đọc từ expansions.json. `ready` thì bật tắt được; `soon` là bản chưa viết xong luật, vẫn bày ra để biết
 * sắp có gì nhưng không bật được (máy chủ cũng từ chối). Đổi một bản sang `ready` là nó tự chuyển lên nhóm chơi được.
 * Lựa chọn nằm ở `state.createCfg` nên đóng bảng rồi mở lại vẫn còn. Kiểu dáng ở themes/new-table.css (.nt-*).
 */
import { button, delegate, esc, facts, icon, sheet } from './page-kit.js?v=20270131w';

const BASE = 'base';
const MODES = [
  { id: 'public', ico: 'globe', title: 'Công khai', sub: 'Hiện ở sảnh, ai cũng vào được' },
  { id: 'private', ico: 'lock', title: 'Riêng tư', sub: 'Chỉ vào bằng mã phòng' },
];

export function createNewTable({ state, render, games, expansionBox, createRoom }) {
  const cfg = () => state.createCfg;
  const game = () => games.get(cfg().gameId) || games.current();
  /** Danh mục bài hiện chỉ có của Loạn Biển; trò khác thêm sau thì trả về danh mục của trò đó ở đây. */
  const catalog = () => (game()?.id === 'loan_bien' ? { ...state.catalog, expansions: state.expansions || [] } : { expansions: [] });
  const extras = () => catalog().expansions.filter((x) => !x.required);
  const ready = () => extras().filter((x) => x.status === 'ready');
  const chosen = () => ready().filter((x) => (cfg().enabledExpansions || []).includes(x.id));
  const setChosen = (ids) => { cfg().enabledExpansions = [BASE, ...ids]; };
  const shortName = (x) => x.nameVi.replace(/\s*\(.*\)$/, '');
  const count = (list, ids, each = () => 1) => (list || []).filter((x) => ids.includes(x.expansion)).reduce((n, x) => n + each(x), 0);
  const cardsIn = (ids) => count(catalog().cards, ids, (x) => x.count || 1);
  const captainsIn = (ids) => count(catalog().characters, ids);

  /** Một dòng ngắn nói bản này thêm gì, đếm từ chính dữ liệu bài. */
  function adds(x) {
    const [cards, captains] = [cardsIn([x.id]), captainsIn([x.id])];
    return [cards && `${cards} lá`, captains && `${captains} thuyền trưởng`, x.features?.includes('event_deck') && 'Thời tiết mỗi vòng'].filter(Boolean).slice(0, 2).join(', ');
  }
  /** Số người theo các bản đang bật: chỉ bản có ghế thứ 8 mới nới bàn. */
  function seats() {
    const base = catalog().expansions.find((x) => x.required);
    if (!base) return games.size(game());
    const wide = chosen().find((x) => x.features?.includes('8_players'));
    const { minPlayers, maxPlayers } = wide || base;
    return `${minPlayers} đến ${maxPlayers} người`;
  }

  delegate('nt', {
    close: () => { state.createModalOpen = false; render(); },
    game: (el) => { cfg().gameId = el.dataset.id; cfg().focusedExpId = null; render(); },
    mode: (el) => { cfg().isPrivate = el.dataset.id === 'private'; render(); },
    exp: (el) => {
      const { id } = el.dataset;
      cfg().focusedExpId = id;
      if (ready().some((x) => x.id === id)) {
        const on = chosen().map((x) => x.id);
        setChosen(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
      }
      render();
    },
    all: () => { setChosen(chosen().length === ready().length ? [] : ready().map((x) => x.id)); render(); },
    start: () => { state.createModalOpen = false; createRoom(Boolean(cfg().isPrivate), [BASE, ...chosen().map((x) => x.id)], game().id); },
  });

  function open(gameId = null, isPrivate = false, withExps = null) {
    const g = games.get(gameId);
    state.createCfg = { ...state.createCfg, isPrivate, focusedExpId: null, gameId: g?.isPlayable ? g.id : games.list().find((x) => x.isPlayable)?.id };
    if (withExps) setChosen(ready().map((x) => x.id).filter((id) => withExps.includes(id)));
    state.createModalOpen = true;
    render();
  }

  const box = (x) => {
    const live = x.status === 'ready';
    const on = live && chosen().includes(x);
    return `
      <button type="button" class="nt-box ${live ? '' : 'is-soon'}" data-nt="exp" data-id="${esc(x.id)}" ${live ? `aria-pressed="${on}"` : ''} title="${esc(x.descriptionVi || '')}">
        <span><img src="${esc(expansionBox(x.id))}" alt="" />${on ? `<i>${icon('check', 24)}</i>` : ''}</span>
        <b>${esc(shortName(x))}</b>${live ? `<small>${esc(adds(x))}</small>` : ''}
      </button>`;
  };

  function expansionColumn() {
    const [live, soon] = [ready(), extras().filter((x) => x.status !== 'ready')];
    if (!live.length && !soon.length) return '';
    const about = extras().find((x) => x.id === cfg().focusedExpId);
    return `
      <section class="nt-exps">
        <header><h4>Bản mở rộng</h4>${live.length ? button(chosen().length === live.length ? 'Bỏ hết' : 'Bật hết', { kind: 'chip', on: { 'data-nt': 'all' } }) : ''}</header>
        <div class="nt-scroll">
          <div class="nt-grid">${live.map(box).join('')}</div>
          ${soon.length ? `<h5>Sắp có, ${soon.length} bản</h5><div class="nt-grid">${soon.map(box).join('')}</div>` : ''}
        </div>
        <p class="nt-about" aria-live="polite">${about ? `<b>${esc(shortName(about))}.</b> ${esc(about.descriptionVi || '')}` : 'Bấm vào một hộp để ghép vào bàn và xem hộp đó có gì.'}</p>
      </section>`;
  }

  function renderSheet() {
    const g = state.createModalOpen && game();
    if (!g) return '';
    const picks = games.list().filter((x) => x.isPlayable);
    const ids = [BASE, ...chosen().map((x) => x.id)];
    const [cards, captains] = [cardsIn(ids), captainsIn(ids)];
    const mode = cfg().isPrivate ? 'private' : 'public';
    const column = expansionColumn();
    return sheet({
      title: 'Tạo bàn mới',
      close: { 'data-nt': 'close' },
      cls: `nt ${column ? '' : 'is-plain'}`,
      body: `
        <section class="nt-side" style="${games.tint(g)}">
          ${picks.length > 1 ? `<div class="nt-picks" role="radiogroup" aria-label="Chọn trò">${picks.map((x) => `<button type="button" role="radio" aria-checked="${x.id === g.id}" data-nt="game" data-id="${esc(x.id)}"><img src="${esc(games.flatBox(x.id))}" alt="" /><span>${esc(x.name)}</span></button>`).join('')}</div>` : ''}
          <div class="nt-game">
            <img src="${esc(games.flatBox(g.id))}" alt="" />
            <div><h4 class="pg-carve">${esc(g.name)}</h4>${facts([['people', seats()], ['scroll', cards ? `${cards} lá bài` : ''], ['crown', captains ? `${captains} thuyền trưởng` : '']])}</div>
          </div>
          <div class="nt-modes" role="radiogroup" aria-label="Ai vào được bàn">
            ${MODES.map((m) => `<button type="button" role="radio" aria-checked="${m.id === mode}" data-nt="mode" data-id="${m.id}">${icon(m.ico, 34)}<span><b>${m.title}</b><small>${m.sub}</small></span></button>`).join('')}
          </div>
        </section>
        ${column}`,
      foot: `<p>${column ? (chosen().length ? ['Bản gốc', ...chosen().map(shortName)].map(esc).join(', ') : 'Chỉ bản gốc') : esc(g.tagline || '')}</p>${button('Mở bàn', { kind: 'main', on: { 'data-nt': 'start' } })}`,
    });
  }

  return { open, renderSheet };
}
