/**
 * Hòm thư: tin chung do Studio soạn (`state.news`) và thư riêng của tài khoản (`state.notices`).
 * Bên trái là danh sách theo ngày, bên phải là lá thư đang đọc: người gửi, giờ gửi, nội dung, bảng chi tiết và nút làm ngay.
 *
 * Mỗi loại thư là một dòng trong KINDS. Thêm loại mới: máy chủ gọi `addNotification(id, { kind, title, body, data })`,
 * rồi thêm một dòng ở đây với `facts(data)` (các hàng chi tiết) và `acts(data)` (nút bấm). Loại lạ vẫn đọc được bình thường.
 * Kiểu dáng: themes/social.css
 */
import { attrs, button, coins, delegate, empty, esc, icon, num } from './page-kit.js?v=20270131w';

const LOCAL = 'lb_read_mail';
const TABS = [['all', 'Tất cả'], ['people', 'Bạn bè'], ['gift', 'Quà và đồ'], ['news', 'Tin chung'], ['account', 'Tài khoản']];

export function createInbox({ state, api, render, notify, saveRead, avatarSrc, friends, groups, calls, openDm, joinRoom, gameName }) {
  const ui = { id: null, tab: 'all', sure: false };
  const nav = (id, label) => button(label, { kind: 'main', on: { 'data-nav': id } });
  const talkTo = (d) => (d?.from && friends.isFriend(d.from.id) ? `${button('Nhắn tin', { kind: 'main', on: { 'data-ib': 'dm', 'data-id': d.from.id } })}${calls.callButton(`dm:${d.from.id}`)}` : '');
  const money = (d) => [['Số vàng', d.coins ? coins(Math.abs(d.coins), d.coins > 0 ? '+' : '−') : ''], ['Còn trong ví', d.balance != null ? coins(d.balance) : '']];

  const KINDS = {
    friend_request: {
      ico: 'friends', tab: 'people',
      acts: (d) => {
        const rel = d.from && friends.relationOf(d.from.id);
        if (rel === 'incoming') { const id = friends.requestFrom(d.from.id); return `${button('Đồng ý', { kind: 'main', on: { 'data-fr': 'accept', 'data-id': id } })}${button('Từ chối', { on: { 'data-fr': 'decline', 'data-id': id } })}`; }
        return rel === 'friend' ? `<p class="lt-done">Hai bạn đã là bạn bè.</p>${talkTo(d)}` : d.from ? '<p class="lt-done">Lời mời này đã được trả lời.</p>' : nav('friends', 'Mở Bạn bè');
      },
    },
    friend_accepted: { ico: 'friends', tab: 'people', acts: talkTo },
    dm: { ico: 'chat', tab: 'people', facts: (d) => [['Số tin mới', d.count > 1 ? num(d.count) : '']], acts: talkTo },
    call: { ico: 'phone', tab: 'people', facts: (d) => [['Số lần gọi', num(d.count || 1)]], acts: talkTo },
    invite: {
      ico: 'swords', tab: 'people',
      facts: (d) => [['Trò chơi', gameName(d.gameId)], ['Mã bàn', d.roomCode], ['Số người lúc mời', d.players]],
      acts: (d) => (d.roomCode ? button('Vào bàn', { kind: 'main', on: { 'data-ib': 'room', 'data-id': d.roomCode } }) : ''),
    },
    group: { ico: 'people', tab: 'people', facts: (d) => [['Nhóm', d.name], ['Số người', num(d.members)]], acts: (d) => (inChannel(d.channel) ? button('Mở nhóm', { kind: 'main', on: { 'data-ib': 'channel', 'data-id': d.channel } }) : '<p class="lt-done">Bạn không còn ở nhóm này.</p>') },
    clan_invite: {
      ico: 'anchor', tab: 'people',
      facts: (d) => [['Hội', `[${d.tag}] ${d.name}`], ['Số người', `${d.members}/30`]],
      acts: (d) => {
        const mine = (state.groups || []).find((g) => g.kind === 'clan');
        return !mine ? button('Vào hội', { kind: 'main', on: { 'data-ib': 'clan', 'data-id': d.clanId } }) : mine.id === d.clanId ? button('Mở chat của hội', { kind: 'main', on: { 'data-ib': 'channel', 'data-id': mine.channel } }) : `<p class="lt-done">Bạn đang ở hội ${esc(mine.name)}. Rời hội đó trước khi vào hội mới.</p>`;
      },
    },
    gift: { ico: 'chest', tab: 'gift', facts: (d) => [['Mã quà', d.code], ...money(d)], acts: () => nav('shop', 'Mở cửa hàng') },
    shop: { ico: 'chest', tab: 'gift', facts: (d) => [['Vật phẩm', d.item], ...money(d)], acts: () => nav('shop', 'Mở cửa hàng') },
    achievement: { ico: 'rank', tab: 'gift', facts: (d) => [['Thành tựu', d.achievement], ...money(d)], acts: () => nav('daily', 'Xem thành tựu') },
    level: { ico: 'rank', tab: 'gift', facts: (d) => [['Trò chơi', gameName(d.gameId)], ['Cấp mới', d.level], ['Đã chơi', d.hours ? `${num(d.hours)} giờ` : '']], acts: () => nav('daily', 'Xem nhiệm vụ') },
    launch: { ico: 'play', tab: 'news', facts: (d) => [['Trò chơi', d.name]], acts: () => nav('play', 'Mở sảnh') },
    security: { ico: 'lock', tab: 'account', acts: () => nav('profile', 'Xem tài khoản') },
    warning: { ico: 'info', tab: 'account' },
    news: { ico: 'daily', tab: 'news' },
    system: { ico: 'bell', tab: 'account' },
  };
  const kindOf = (m) => KINDS[m.kind] || KINDS.system;
  const inChannel = (channel) => (state.groups || []).some((g) => g.channel === channel);

  /* ---------- Danh sách ---------- */
  const seen = (id) => state.readMailIds.includes(id);
  const items = () => [
    ...(state.notices || []).map((n) => ({ id: n.id, kind: n.kind, title: n.title, text: n.body, at: n.createdAt, data: n.data || {}, own: true, read: n.read || seen(n.id) })),
    ...(state.news || []).map((n) => ({ id: n.id, kind: 'news', title: n.title, text: n.body || n.preview, at: n.date, data: {}, own: false, read: seen(n.id) })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const unread = () => items().filter((m) => !m.read).length;

  const midnight = (at) => new Date(at).setHours(0, 0, 0, 0);
  const ago = (at) => Math.round((midnight(Date.now()) - midnight(at)) / 86_400_000);
  const dayOf = (at) => { const n = ago(at); return n <= 0 ? 'Hôm nay' : n === 1 ? 'Hôm qua' : n < 7 ? 'Trong tuần' : 'Trước đó'; };
  const clock = (at) => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const dated = (m) => String(m.at).length > 10; // tin chung chỉ ghi ngày, không ghi giờ
  const short = (m) => (ago(m.at) <= 0 && dated(m) ? clock(m.at) : `${new Date(m.at).getDate()}/${new Date(m.at).getMonth() + 1}`);
  const full = (m) => `${new Date(m.at).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}${dated(m) ? `, ${clock(m.at)}` : ''}`;

  const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) }).catch(() => ({}));
  function mark(list) {
    const fresh = list.filter((m) => !m.read);
    if (!fresh.length) return;
    const own = fresh.filter((m) => m.own).map((m) => m.id);
    for (const n of state.notices || []) if (own.includes(n.id)) n.read = true;
    if (own.length) post('/api/notifications/read', { ids: own });
    const news = fresh.filter((m) => !m.own).map((m) => m.id);
    if (!news.length) return;
    state.readMailIds = [...new Set([...state.readMailIds, ...news])];
    localStorage.setItem(LOCAL, JSON.stringify(state.readMailIds));
    saveRead(state.readMailIds);
  }
  async function drop(body) {
    const res = await post('/api/notifications/delete', body);
    if (!Array.isArray(res.items)) return notify('Chưa xóa được, thử lại nhé.');
    state.notices = res.items;
    render();
  }

  delegate('ib', {
    open: (el) => { ui.id = el.dataset.id; ui.sure = false; mark(items().filter((m) => m.id === ui.id)); render(); document.querySelector('.lt-page')?.scrollTo(0, 0); },
    back: () => { ui.id = null; render(); },
    tab: (el) => { Object.assign(ui, { tab: el.dataset.id, id: null, sure: false }); render(); },
    all: () => { mark(items()); render(); },
    drop: () => { const { id } = ui; ui.id = null; return drop({ ids: [id] }); },
    clean: () => { if (!ui.sure) { ui.sure = true; return render(); } Object.assign(ui, { sure: false, id: null }); return drop({ read: true }); },
    dm: (el) => openDm(el.dataset.id),
    channel: (el) => openChannel(el.dataset.id),
    clan: (el) => { openChannel(null); return groups.join(el.dataset.id); },
    room: (el) => { state.dockPanel = null; joinRoom(el.dataset.id); },
  });
  let openChannel = () => {};

  const face = (m, size) => (m.data.from ? `<img class="lt-face" src="${esc(avatarSrc(m.data.from.avatarId))}" alt="" />` : icon(kindOf(m).ico, size));
  const line = (m) => `
    <button type="button" class="lt-item ${m.read ? '' : 'is-new'}" ${attrs({ 'data-ib': 'open', 'data-id': m.id, 'aria-current': m.id === ui.id })}>
      <span class="lt-ico">${face(m, 32)}</span><span class="lt-text"><b>${esc(m.title)}</b><small>${esc(m.text)}</small></span><time>${esc(short(m))}</time>
    </button>`;

  /** Lá thư: tem ở góc là loại thư, dấu bưu điện là ngày gửi. */
  function letter(m) {
    const k = kindOf(m);
    const rows = (k.facts?.(m.data) || []).filter(([, v]) => v !== '' && v != null).map(([name, v]) => `<div><dt>${esc(name)}</dt><dd>${String(v).startsWith('<span class="pg-coins"') ? v : esc(v)}</dd></div>`).join('');
    const { from } = m.data;
    const acts = k.acts?.(m.data) || '';
    return `
      <article class="lt-page" data-key="${esc(m.id)}">
        <div class="lt-tools"><button type="button" class="dm-back" data-ib="back" aria-label="Quay lại danh sách thư">‹</button><span></span>${m.own ? button('Xóa thư', { kind: 'chip', on: { 'data-ib': 'drop' } }) : ''}</div>
        <div class="lt-paper">
          <span class="lt-stamp">${icon(k.ico, 44)}</span><span class="lt-mark" aria-hidden="true"><b>${new Date(m.at).getDate()}</b>${new Date(m.at).getMonth() + 1}.${new Date(m.at).getFullYear()}</span>
          <p class="lt-from">${from ? `<button type="button" ${attrs({ 'data-peek': from.id, 'data-name': from.displayName, 'data-avatar': from.avatarId })}><img src="${esc(avatarSrc(from.avatarId))}" alt="" /><span><small>Người gửi</small><b>${esc(from.displayName)}</b></span></button>` : `<span><small>Người gửi</small><b>${m.own ? 'Tụ Bàn' : 'Ban điều hành Tụ Bàn'}</b></span>`}</p>
          <h4>${esc(m.title)}</h4>
          <time>${esc(full(m))}</time>
          <div class="lt-body">${String(m.text || '').split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
          ${rows ? `<dl>${rows}</dl>` : ''}
        </div>
        ${acts ? `<div class="lt-acts">${acts}</div>` : ''}
      </article>`;
  }

  function renderBody() {
    const every = items();
    if (!every.length) return empty({ ico: 'bell', title: 'Chưa có thư nào', text: 'Lời mời, quà, tin cập nhật và thông báo của bạn sẽ nằm ở đây.' });
    const list = ui.tab === 'all' ? every : every.filter((m) => kindOf(m).tab === ui.tab);
    const cur = every.find((m) => m.id === ui.id) || null;
    const n = unread();
    const read = every.some((m) => m.own && m.read);
    let day = '';
    const rows = list.map((m) => { const d = dayOf(m.at); const cap = d === day ? '' : `<div class="dm-group-lbl">${d}</div>`; day = d; return cap + line(m); }).join('');
    return `
      <div class="lt-wrap ${cur ? 'has-letter' : ''}">
        <div class="lt-tabs" role="tablist" aria-label="Loại thư">${TABS.map(([id, label]) => { const c = every.filter((m) => !m.read && (id === 'all' || kindOf(m).tab === id)).length; return `<button type="button" role="tab" data-ib="tab" data-id="${id}" aria-selected="${ui.tab === id}">${label}${c ? `<i>${c}</i>` : ''}</button>`; }).join('')}</div>
        <div class="lt-list"><div class="lt-top"><span class="pg-hint">${n ? `${n} thư chưa đọc` : 'Bạn đã đọc hết thư'}</span>${n ? button('Đọc hết', { kind: 'chip', on: { 'data-ib': 'all' } }) : read ? button(ui.sure ? 'Xóa thật?' : 'Xóa thư đã đọc', { kind: ui.sure ? 'danger' : 'chip', on: { 'data-ib': 'clean' } }) : ''}</div>
          <div class="lt-rows">${rows || '<p class="pg-hint">Không có thư nào ở mục này.</p>'}</div></div>
        ${cur ? letter(cur) : `<div class="lt-none">${empty({ ico: 'daily', title: 'Chọn một lá thư', text: 'Nội dung đầy đủ và nút làm ngay hiện ở đây.' })}</div>`}
      </div>`;
  }
  return { unread, renderBody, onChannel: (fn) => { openChannel = fn; } };
}
