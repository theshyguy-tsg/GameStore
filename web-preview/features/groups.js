/**
 * Nhóm chat và hội, thẻ "Nhóm & hội" trong mục Chat của Bảng cá nhân.
 * Bên trái là danh sách kênh, bên phải là khung chat, danh sách người, hoặc bảng lập nhóm, lập hội.
 * Dữ liệu ở `state.groups` do máy chủ đẩy (`sync`), tin mới tới bằng `group_message`. Kênh chat vẽ bằng talk-hub.js, gọi thoại ở calls.js.
 */
import { avatar, button, delegate, empty, esc, icon } from './page-kit.js?v=20270131w';
import { followTalk, stamp } from './talk.js?v=20270131w';

const CLAN_MAX = 30;

export function createGroups({ state, api, render, notify, talk, calls, avatarSrc, isGuest, openAuth, sfx, alertUser, isShown }) {
  const ui = { at: null, pane: 'chat', picked: new Set(), name: '', find: '', tag: '', clans: null, busy: false, sure: null };
  const threads = {}; // kênh -> tin nhắn đang giữ
  const list = () => state.groups || [];
  const of = (channel) => list().find((g) => g.channel === channel) || null;
  const me = () => state.account?.user?.id || '';
  const friends = () => state.friends?.friends || [];
  const on = (id) => (state.presence?.[id] && state.presence[id] !== 'offline' ? 'online' : 'offline');
  const unread = () => list().reduce((n, g) => n + g.unread, 0);

  const kind = (name) => talk.add(name, (id) => {
    const channel = `${name}:${id}`;
    const g = of(channel);
    return {
      messages: threads[channel] || [], page: 60, history: channel,
      send: (text) => send(channel, text),
      placeholder: `Nhắn vào ${g?.name || 'nhóm'}`,
      hello: 'Chưa có tin nào. Bạn mở lời trước nhé.',
    };
  });
  kind('group');
  kind('clan');

  const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
  async function send(channel, text) {
    const res = await post('/api/groups/send', { channel, text });
    if (res.error) notify(res.error);
    return Boolean(res.ok);
  }
  async function load() {
    if (isGuest()) { state.groups = []; return; }
    const res = await api('/api/groups').catch(() => ({}));
    if (Array.isArray(res.items)) state.groups = res.items;
  }
  async function open(channel) {
    Object.assign(ui, { at: channel, pane: 'chat', sure: null });
    render();
    const res = await api(`/api/groups/messages?channel=${encodeURIComponent(channel)}`).catch(() => ({}));
    if (Array.isArray(res.messages)) threads[channel] = res.messages;
    const g = of(channel);
    if (g) g.unread = 0;
    if (ui.at === channel) { render(); talk.jump(channel, 'desk'); }
  }
  const isOpen = (channel) => isShown() && ui.at === channel && ui.pane === 'chat';

  function receive({ channel, message }) {
    const box = threads[channel];
    if (box && !box.some((m) => m.id === message.id)) { box.push(message); if (box.length > 100) box.shift(); }
    const g = of(channel);
    if (!g) return;
    Object.assign(g, { lastMessage: message });
    state.groups = [g, ...list().filter((x) => x !== g)];
    if (message.userId && message.userId !== me()) {
      if (isOpen(channel)) post('/api/groups/read', { channel });
      else if (!(state.friends?.blocked || []).some((u) => u.id === message.userId)) {
        g.unread += 1;
        sfx?.('dm', 'ui_tap');
        if (!state.room?.game || state.roomMinimized) notify(`${g.name}, ${message.displayName}: ${message.text.slice(0, 48)}`);
        alertUser?.(g.name, `${message.displayName}: ${message.text.slice(0, 100)}`);
      }
    }
    render();
    if (isOpen(channel)) followTalk();
  }

  /** Làm một việc rồi vẽ lại. `done(res)` chạy khi thành công. */
  async function act(path, body, done) {
    if (ui.busy) return;
    ui.busy = true;
    const res = await post(path, body);
    ui.busy = false;
    ui.sure = null;
    if (res.error || !res.ok) notify(res.error || 'Chưa làm được, thử lại nhé.');
    else { if (Array.isArray(res.items)) state.groups = res.items; await done?.(res); }
    render();
  }
  const groupId = () => ui.at.split(':')[1];
  const show = (pane) => { Object.assign(ui, { pane, picked: new Set(), name: '', find: '', tag: '', sure: null }); render(); };
  /** Việc khó làm lại thì bấm lần đầu chỉ hỏi, bấm lần nữa mới làm. */
  const sure = (key, run) => (ui.sure === key ? run() : (ui.sure = key, render()));
  const gone = () => { ui.at = null; ui.pane = 'chat'; };

  delegate('gp', {
    pick: (el) => open(el.dataset.id),
    back: () => { if (ui.pane === 'chat') ui.at = null; ui.pane = 'chat'; ui.sure = null; render(); },
    'new-group': () => { ui.at = null; show('new-group'); },
    'new-clan': async () => { ui.at = null; show('new-clan'); const res = await api('/api/clans').catch(() => ({})); ui.clans = res.items || []; render(); },
    people: () => show(ui.pane === 'people' ? 'chat' : 'people'),
    add: () => show('add'),
    find: (el) => { ui.find = el.value; render(); },
    name: (el) => { ui.name = el.value; },
    tag: (el) => { ui.tag = el.value; },
    check: (el) => { const { id } = el.dataset; ui.picked[ui.picked.has(id) ? 'delete' : 'add'](id); render(); },
    create: () => act('/api/groups/create', { name: ui.name, memberIds: [...ui.picked] }, (r) => open(r.channel)),
    'create-clan': () => act('/api/clans/create', { name: ui.name, tag: ui.tag }, async (r) => { await load(); return open(`clan:${r.clan.id}`); }),
    'join-clan': (el) => join(el.dataset.id),
    'add-now': () => (ui.at.startsWith('clan:')
      ? act('/api/clans/invite', { userId: [...ui.picked][0] }, (r) => { notify(`Đã gửi thư mời ${r.name} vào hội.`); show('people'); })
      : act('/api/groups/add', { groupId: groupId(), memberIds: [...ui.picked] }, () => show('people'))),
    rename: () => act('/api/groups/rename', { groupId: groupId(), name: ui.name }, () => show('people')),
    kick: (el) => sure(`kick:${el.dataset.id}`, () => (ui.at.startsWith('clan:') ? act('/api/clans/kick', { userId: el.dataset.id }, load) : act('/api/groups/kick', { groupId: groupId(), userId: el.dataset.id }))),
    leave: () => sure('leave', () => (ui.at.startsWith('clan:') ? act('/api/clans/leave', {}, async () => { gone(); await load(); }) : act('/api/groups/leave', { groupId: groupId() }, gone))),
    unsure: () => { ui.sure = null; render(); },
  });
  const join = (id) => act('/api/clans/join', { clanId: id }, async (r) => { await load(); notify(`Đã vào hội ${r.clan.name}.`); return open(`clan:${id}`); });

  /* ---------- Vẽ ---------- */
  const stack = (g) => `<span class="gp-stack" data-n="${Math.min(3, g.members.length)}">${g.members.slice(0, 3).map((m) => `<img src="${esc(avatarSrc(m.avatarId))}" alt="" />`).join('')}</span>`;
  const mark = (g) => (g.kind === 'clan' ? `<span class="gp-flag">${icon('anchor', 26)}<em>${esc(g.tag)}</em></span>` : stack(g));
  function line(g) {
    const m = g.lastMessage;
    const talking = calls.countIn(g.channel);
    const text = talking ? `${talking} người đang gọi` : m ? `${m.userId ? `${m.userId === me() ? 'Bạn' : m.displayName}: ` : ''}${m.text}` : 'Chưa có tin nào';
    return `
      <button type="button" class="dm-item ${ui.at === g.channel ? 'is-on' : ''} ${g.unread ? 'has-unread' : ''} ${talking ? 'is-calling' : ''}" data-gp="pick" data-id="${esc(g.channel)}">
        ${mark(g)}<span class="dm-item-text"><b>${esc(g.name)}</b><small>${esc(text)}</small></span>
        <span class="dm-item-meta">${m ? `<time>${esc(stamp(m.createdAt))}</time>` : ''}${g.unread ? `<i>${g.unread > 99 ? '99+' : g.unread}</i>` : ''}</span>
      </button>`;
  }
  const head = (title, sub, acts = '') => `<div class="dm-thread-head"><button type="button" class="dm-back" data-gp="back" aria-label="Quay lại">‹</button><p class="gp-title"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</p>${acts ? `<div class="dm-head-acts">${acts}</div>` : ''}</div>`;
  const ask = (key, label, yes, data = {}) => (ui.sure === key
    ? `${button(yes, { kind: 'danger', on: data })}${button('Hủy', { kind: 'chip', on: { 'data-gp': 'unsure' } })}`
    : button(label, { kind: 'chip', on: data }));

  function chat(g) {
    const onNow = g.members.filter((m) => on(m.id) === 'online').length;
    return `<div class="dm-thread-col has-strip">
      ${head(g.name, `${g.members.length} người, ${onNow} đang có mặt`, `${calls.callButton(g.channel, g.members.length < 2 ? 'Cần ít nhất hai người' : '')}${button('Thành viên', { kind: 'chip', on: { 'data-gp': 'people' } })}`)}
      <div>${calls.strip(g.channel)}</div>
      ${threads[g.channel] ? talk.view(g.channel, 'desk') : '<p class="pg-wait">Đang tải tin nhắn…</p>'}
    </div>`;
  }
  function people(g) {
    const boss = g.ownerId === me();
    const clan = g.kind === 'clan';
    const title = clan ? 'Trưởng hội' : 'Trưởng nhóm';
    const rows = [...g.members].sort((a, b) => Number(b.id === g.ownerId) - Number(a.id === g.ownerId) || on(b.id).localeCompare(on(a.id))).map((m) => `
      <li>${avatar(avatarSrc(m.avatarId), { size: 40, status: on(m.id), id: m.id })}<button type="button" class="gp-name" data-peek="${esc(m.id)}" data-name="${esc(m.displayName)}" data-avatar="${esc(m.avatarId)}"><b>${esc(m.displayName)}${m.id === me() ? ' (bạn)' : ''}</b><small>${m.id === g.ownerId ? title : on(m.id) === 'online' ? 'Đang có mặt' : 'Ngoại tuyến'}</small></button>
        ${boss && m.id !== me() ? `<span class="gp-acts">${ask(`kick:${m.id}`, 'Mời ra', 'Mời ra thật?', { 'data-gp': 'kick', 'data-id': m.id })}</span>` : ''}</li>`).join('');
    return `<div class="dm-thread-col gp-pane">
      ${head(clan ? `[${g.tag}] ${g.name}` : g.name, `${g.members.length}/${g.max} người`, g.members.length < g.max ? button(clan ? 'Mời bạn' : 'Thêm người', { kind: 'chip', on: { 'data-gp': 'add' } }) : '')}
      <div class="gp-scroll">
        ${boss && !clan ? `<div class="gp-field"><input class="pg-input" id="gp-rename" data-gp="name" maxlength="32" placeholder="Đổi tên nhóm" value="${esc(ui.name)}" aria-label="Tên nhóm mới" />${button('Lưu tên', { kind: 'chip', on: { 'data-gp': 'rename' } })}</div>` : ''}
        <ul class="gp-people">${rows}</ul>
        <div class="gp-foot">${ask('leave', clan ? 'Rời hội' : 'Rời nhóm', clan ? 'Rời hội thật?' : 'Rời nhóm thật?', { 'data-gp': 'leave' })}</div>
      </div></div>`;
  }
  /** Danh sách bạn để đánh dấu. `one`: chỉ chọn một người. */
  function chooser(skip = [], one = false) {
    const q = ui.find.trim().toLowerCase();
    const all = friends().filter((f) => !skip.includes(f.id));
    const rows = all.filter((f) => !q || f.displayName.toLowerCase().includes(q) || f.username.toLowerCase().includes(q)).sort((a, b) => on(b.id).localeCompare(on(a.id)));
    if (!all.length) return empty({ ico: 'friends', title: friends().length ? 'Bạn bè đều đã ở đây' : 'Chưa có bạn bè', text: friends().length ? '' : 'Kết bạn ở mục Bạn bè trước, rồi rủ nhau vào nhóm.' });
    return `<input class="pg-input" type="search" id="gp-find" data-gp="find" value="${esc(ui.find)}" placeholder="Tìm trong bạn bè" aria-label="Tìm trong bạn bè" autocomplete="off" />
      <div class="gp-pick" role="${one ? 'radiogroup' : 'group'}" aria-label="Chọn bạn">${rows.map((f) => `<button type="button" role="${one ? 'radio' : 'checkbox'}" aria-checked="${ui.picked.has(f.id)}" data-gp="${one ? 'one' : 'check'}" data-id="${esc(f.id)}">${avatar(avatarSrc(f.avatarId), { size: 38, status: on(f.id) })}<b>${esc(f.displayName)}</b><i></i></button>`).join('') || `<p class="pg-hint">Không có ai khớp với “${esc(ui.find)}”.</p>`}</div>`;
  }
  delegate('gp', { one: (el) => { ui.picked = new Set([el.dataset.id]); render(); } });

  const newGroup = () => `<div class="dm-thread-col gp-pane">${head('Lập nhóm', 'Tối đa 16 người, cả nhóm gọi thoại được cùng lúc')}
    <div class="gp-scroll"><label class="gp-label" for="gp-name">Tên nhóm</label><input class="pg-input" id="gp-name" data-gp="name" maxlength="32" value="${esc(ui.name)}" placeholder="Bỏ trống thì lấy tên mọi người" autocomplete="off" />
      <span class="gp-label">Thành viên</span>${chooser()}</div>
    <div class="gp-bar"><span>${ui.picked.size ? `Đã chọn ${ui.picked.size} người` : 'Chọn ít nhất một người'}</span>${button('Lập nhóm', { kind: 'main', on: { 'data-gp': 'create', disabled: !ui.picked.size } })}</div></div>`;
  const addTo = (g) => { const clan = g.kind === 'clan'; return `<div class="dm-thread-col gp-pane">${head(clan ? 'Mời vào hội' : 'Thêm người', clan ? 'Người được mời nhận một lá thư có nút Vào hội' : g.name)}
    <div class="gp-scroll">${chooser(g.members.map((m) => m.id), clan)}</div>
    <div class="gp-bar"><span>${ui.picked.size ? `Đã chọn ${ui.picked.size} người` : ''}</span>${button(clan ? 'Gửi thư mời' : 'Thêm vào nhóm', { kind: 'main', on: { 'data-gp': 'add-now', disabled: !ui.picked.size } })}</div></div>`; };
  function newClan() {
    const rows = (ui.clans || []).map((c) => `<li><span class="gp-flag">${icon('anchor', 26)}<em>${esc(c.tag)}</em></span><span class="gp-name"><b>${esc(c.name)}</b><small>Trưởng hội ${esc(c.leaderName)}, ${c.memberCount}/${CLAN_MAX} người</small></span>${c.memberCount < CLAN_MAX ? button('Vào hội', { kind: 'chip', on: { 'data-gp': 'join-clan', 'data-id': c.id } }) : '<span class="pg-note">Đã đầy</span>'}</li>`).join('');
    return `<div class="dm-thread-col gp-pane">${head('Hội chơi', 'Mỗi người ở một hội, tối đa 30 người, tên hội hiện ở hồ sơ')}
      <div class="gp-scroll"><span class="gp-label">Lập hội mới</span>
        <div class="gp-field"><input class="pg-input" id="gp-clan" data-gp="name" maxlength="32" value="${esc(ui.name)}" placeholder="Tên hội, từ 3 ký tự" aria-label="Tên hội" autocomplete="off" /><input class="pg-input gp-tag" id="gp-tag" data-gp="tag" maxlength="5" value="${esc(ui.tag)}" placeholder="Ký hiệu" aria-label="Ký hiệu hội, 2 đến 5 chữ" autocomplete="off" />${button('Lập hội', { kind: 'main', on: { 'data-gp': 'create-clan' } })}</div>
        <span class="gp-label">Hội đang có</span>${ui.clans ? rows ? `<ul class="gp-people">${rows}</ul>` : '<p class="pg-hint">Chưa có hội nào. Bạn lập hội đầu tiên nhé.</p>' : '<p class="pg-wait">Đang tải các hội…</p>'}</div></div>`;
  }

  function renderBody() {
    if (isGuest()) return empty({ ico: 'people', title: 'Lập nhóm, lập hội', text: 'Đăng nhập để lập nhóm với bạn bè, vào hội và gọi thoại cùng nhau.', actions: button('Đăng nhập', { kind: 'main', on: { 'data-dm': 'login' } }) });
    const all = list();
    const g = of(ui.at);
    if (ui.at && !g) gone();
    const clan = all.filter((x) => x.kind === 'clan');
    const groups = all.filter((x) => x.kind === 'group');
    const pane = ui.pane === 'new-group' ? newGroup() : ui.pane === 'new-clan' ? newClan() : !g ? '' : ui.pane === 'people' ? people(g) : ui.pane === 'add' ? addTo(g) : chat(g);
    return `<div class="dm-shell ${pane ? 'has-peer' : ''}">
      <div class="dm-list-col">
        <div class="gp-new">${button('Lập nhóm', { kind: 'main', on: { 'data-gp': 'new-group' } })}${clan.length ? '' : button('Lập hội', { kind: 'chip', on: { 'data-gp': 'new-clan' } })}</div>
        ${clan.length ? `<div class="dm-group-lbl">Hội của bạn</div>${clan.map(line).join('')}` : ''}
        ${groups.length ? `<div class="dm-group-lbl">Nhóm</div>${groups.map(line).join('')}` : ''}
        ${all.length ? '' : '<p class="pg-hint gp-none">Bạn chưa ở nhóm hay hội nào. Lập một nhóm rồi rủ bạn bè vào nhé.</p>'}
      </div>
      ${pane || `<div class="dm-empty-thread">${empty({ ico: 'people', title: 'Chọn một nhóm', text: 'Nhắn tin và gọi thoại với cả nhóm, kể cả khi mỗi người một bàn.' })}</div>`}
    </div>`;
  }

  return { load, open, receive, renderBody, unread, join, nameOf: (channel) => of(channel)?.name || 'Nhóm', reset: () => { gone(); state.groups = []; for (const k of Object.keys(threads)) delete threads[k]; } };
}
