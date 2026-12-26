/**
 * Quản lý Người chơi & Kiểm duyệt — đồng bộ 100% hệ thiết kế Tụ Bàn Studio 8081.
 * Gồm: KPI trực tiếp, lưu lượng 3 tiền tệ (Xu Vàng, Kim Cương, Sapphire),
 * danh sách lọc/tìm theo tên hoặc IP, Inspector xử lý 4 mức phạt & Audit Log bất biến.
 */
import { BASE, api, esc, fold, on, toast } from '../lib/core.js';

export const name = 'players';

const num = (n) => Number(n || 0).toLocaleString('vi-VN');
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
};
const fmtRemain = (expiresAt) => {
  if (!expiresAt) return 'Vĩnh viễn';
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'Đã hết hạn';
  const hours = Math.floor(ms / 3600_000);
  if (hours >= 24) return `Còn ${Math.ceil(hours / 24)} ngày`;
  if (hours >= 1) return `Còn ${hours} giờ`;
  return `Còn ${Math.max(1, Math.ceil(ms / 60_000))} phút`;
};

/** Lệnh đã vào game chưa. Game trả lời trong khoảng 4 giây; chờ lâu hơn là máy chủ game đang tắt. */
const orderState = (s) => (s === 'ok' ? '<span class="pm-badge is-ok">Game đã nhận</span>' : s === 'wait' ? '<span class="pm-badge is-warn">Chờ game nhận</span>' : `<span class="tag" title="${esc(s)}">Không làm được</span> <small class="meta">${esc(s)}</small>`);
const CURRENCY = { gold: 'Xu Vàng', gem: 'Kim Cương', sapphire: 'Sapphire' };
function deviceOf(ua = '') {
  const app = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone hoặc iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'máy Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return [app, os].filter(Boolean).join(' trên ') || 'Chưa ghi nhận';
}

const DURATION_OPTS = [
  ['30m', '30 phút'],
  ['1h', '1 giờ'],
  ['6h', '6 giờ'],
  ['24h', '24 giờ'],
  ['3d', '3 ngày'],
  ['7d', '7 ngày'],
  ['30d', '30 ngày'],
  ['perm', 'Vĩnh viễn'],
];

const REASON_PRESETS = [
  'Nghi vấn gian lận / dùng tool',
  'Thông đồng / bơm bài cùng IP',
  'Lời lẽ thô tục / xúc phạm',
  'AFK / cố tình phá bàn',
  'Lạm dụng lỗi / bug kinh tế',
];

const ui = {
  tab: 'players', // 'players' | 'bans' | 'audit'
  search: '',
  filter: 'all', // 'all' | 'online' | 'google' | 'guest' | 'unfinished' | 'warned' | 'banned'
  selectedId: null,
};

export function mount(el) {
  el.innerHTML = `
    <section class="pm-main">
      <dl class="stats pm-kpis" data-ref="kpis"></dl>
      <div class="pm-econ-grid" data-ref="econ"></div>

      <div class="bar pm-nav-bar">
        <div class="seg" data-ref="tabs">
          <button type="button" data-tab="players" aria-pressed="true">Người chơi</button>
          <button type="button" data-tab="bans" aria-pressed="false">IP & TK đang cấm</button>
          <button type="button" data-tab="audit" aria-pressed="false">Nhật ký kiểm duyệt</button>
        </div>
        <button type="button" class="btn" data-act="add-ip-ban">+ Chặn IP thủ công</button>
        <button type="button" class="btn quiet" data-act="refresh">Làm mới</button>
      </div>

      <div data-ref="panel-players">
        <div class="bar pm-filter-bar">
          <input type="search" data-ref="search" placeholder="Tìm tên, @username, email hoặc IP" aria-label="Tìm người chơi" />
          <select data-ref="filter" aria-label="Lọc trạng thái">
            <option value="all">Tất cả người chơi</option>
            <option value="online">Đang ở bàn</option>
            <option value="google">Tài khoản Google</option>
            <option value="guest">Khách (Guest)</option>
            <option value="unfinished">Chưa chọn tên xong</option>
            <option value="warned">Đã bị nhắc nhở / khóa chat</option>
            <option value="banned">Đang bị cấm</option>
          </select>
          <span class="count" data-ref="count" role="status"></span>
        </div>
        <div class="pm-table-wrap" data-ref="table"></div>
      </div>

      <div data-ref="panel-bans" hidden></div>
      <div data-ref="panel-audit" hidden></div>
    </section>

    <aside class="inspector" data-ref="inspector" aria-label="Hồ sơ & Xử lý người chơi"></aside>

    <dialog id="pm-dialog" class="pm-dialog">
      <form method="dialog" data-ref="dialog-form">
        <h2 data-ref="dlg-title"></h2>
        <p data-ref="dlg-sub"></p>
        <div data-ref="dlg-body" class="pm-dlg-body"></div>
        <div class="dialog-actions">
          <button type="button" class="btn" data-act="dlg-cancel">Hủy</button>
          <button type="submit" class="btn primary" data-ref="dlg-ok">Xác nhận</button>
        </div>
      </form>
    </dialog>`;

  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));
  const dialog = el.querySelector('#pm-dialog');
  let data = { kpis: {}, economy: { gold: {}, gem: {}, sapphire: {} }, players: [], ipBans: [], auditLogs: [] };
  let pendingSubmit = null;
  let gone = false;

  const selectedPlayer = () => data.players.find((p) => p.id === ui.selectedId) || data.players[0] || null;

  function filteredPlayers() {
    const q = fold(ui.search.trim());
    return data.players.filter((p) => {
      if (ui.filter === 'online' && !p.online) return false;
      if (ui.filter === 'google' && p.guest) return false;
      if (ui.filter === 'guest' && !p.guest) return false;
      if (ui.filter === 'unfinished' && !p.setup) return false;
      if (ui.filter === 'warned' && !p.warningCount && !p.activeMute) return false;
      if (ui.filter === 'banned' && !p.activeBan) return false;
      if (!q) return true;
      return [p.name, p.username, p.email, p.lastIp, p.id, ...p.oldHandles].some((v) => fold(v).includes(q));
    });
  }

  function renderTop() {
    const k = data.kpis || {};
    ref.kpis.innerHTML = [
      ['Đang ở bàn', k.online, 'ok'],
      ['Tổng tài khoản', k.totalAccounts, ''],
      ['Mới hôm nay', k.newToday, k.newToday ? 'ok' : ''],
      ['Chưa chọn tên', k.unfinished, k.unfinished ? 'wait' : ''],
      ['Google', k.google, ''],
      ['Khách', k.guests, ''],
      ['Đang cấm TK', k.banned, k.banned ? 'fix' : ''],
      ['IP đang chặn', k.ipBans, k.ipBans ? 'fix' : ''],
      ['Nhắc nhở', k.warningsTotal, k.warningsTotal ? 'wait' : ''],
    ].map(([label, val, cls]) => `<div><dt>${label}</dt><dd class="${cls}">${num(val)}</dd></div>`).join('');

    const ec = data.economy || { gold: {}, gem: {}, sapphire: {} };
    ref.econ.innerHTML = [
      ['Xu Vàng Tụ Bàn', 'gold', ec.gold || {}],
      ['Kim Cương', 'gem', ec.gem || {}],
      ['Sapphire', 'sapphire', ec.sapphire || {}],
    ].map(([label, cls, info]) => `
      <div class="pm-econ-card is-${cls}">
        <div class="pm-econ-head"><strong>${label}</strong><small>Lưu hành toàn server</small></div>
        <div class="pm-econ-val">${num(info.circulating)}</div>
        <div class="pm-econ-flow">
          <span class="ok">+${num(info.issuedToday)} hôm nay</span>
          <span class="fix">-${num(info.spentToday)} tiêu</span>
        </div>
      </div>`).join('');
  }

  function renderPlayersTable() {
    const list = filteredPlayers();
    ref.count.textContent = `${list.length} người chơi`;
    if (!list.length) {
      ref.table.innerHTML = '<p class="empty">Không có người chơi nào khớp bộ lọc.</p>';
      return;
    }
    const sel = selectedPlayer();
    ref.table.innerHTML = `
      <table class="pm-table">
        <thead><tr><th>Người chơi</th><th>Trạng thái</th><th>Cấp · Thắng</th><th>Xu / KC / Saph</th><th>IP gần nhất</th><th>Vào cuối</th></tr></thead>
        <tbody>${list.map((p) => {
          const stateBadge = p.activeBan
            ? '<span class="tag">Đang cấm</span>'
            : p.activeMute
              ? '<span class="pm-badge is-warn">Khóa chat</span>'
              : p.online
                ? `<span class="pm-badge is-ok">Ở bàn${p.roomCode ? ` ${esc(p.roomCode)}` : ''}</span>`
                : p.setup ? `<span class="pm-badge is-warn">${p.setup === 'rename' ? 'Chờ đặt lại tên' : 'Chưa chọn tên'}</span>` : '<span class="dim">Không ở bàn</span>';
          const ipWarn = p.sharedIpCount > 1 ? ` <span class="pm-badge is-warn" title="${p.sharedIpCount} nick dùng chung IP">×${p.sharedIpCount}</span>` : '';
          return `<tr class="${sel?.id === p.id ? 'is-selected' : ''}" data-pick="${esc(p.id)}">
            <td><b>${esc(p.name)}</b>${p.isOwner ? ' <span class="pm-badge is-gold">Chủ</span>' : ''}<br><small class="meta">@${esc(p.username)}${p.guest ? ' · Khách' : ' · Google'}</small></td>
            <td>${stateBadge}</td>
            <td>Lv.${p.level} · ${p.wins}/${p.games}</td>
            <td class="pm-num">${num(p.coins)} <span class="dim">/</span> ${num(p.gem)} <span class="dim">/</span> ${num(p.sapphire)}</td>
            <td><code>${esc(p.lastIp || '—')}</code>${ipWarn}</td>
            <td><small class="meta">${fmtDate(p.lastLoginAt)}</small></td>
          </tr>`;
        }).join('')}</tbody>
      </table>`;
  }

  function renderBansPanel() {
    const bannedUsers = data.players.filter((p) => p.activeBan || p.activeMute);
    const activeIps = data.ipBans || [];
    ref['panel-bans'].innerHTML = `
      <h3>Tài khoản đang bị cấm / khóa chat (${bannedUsers.length})</h3>
      ${bannedUsers.length ? `<table class="pm-table">
        <thead><tr><th>Tài khoản</th><th>Mức phạt</th><th>Lý do</th><th>Hết hạn</th><th></th></tr></thead>
        <tbody>${bannedUsers.map((p) => {
          const isBan = Boolean(p.activeBan);
          const entry = p.activeBan || p.activeMute;
          return `<tr>
            <td><b>${esc(p.name)}</b><br><small class="meta">@${esc(p.username)}</small></td>
            <td>${isBan ? '<span class="tag">Cấm TK</span>' : '<span class="pm-badge is-warn">Khóa chat</span>'}</td>
            <td>${esc(entry.reason)}</td>
            <td><small>${fmtRemain(entry.expiresAt)}</small></td>
            <td><button type="button" class="btn quiet" data-act="${isBan ? 'quick-unban' : 'quick-unmute'}" data-uid="${esc(p.id)}" data-uname="${esc(p.username)}">Gỡ</button></td>
          </tr>`;
        }).join('')}</tbody>
      </table>` : '<p class="empty">Không có tài khoản nào đang bị khóa.</p>'}

      <h3>Danh sách IP đang bị chặn (${activeIps.filter((x) => x.isActive).length} đang hiệu lực)</h3>
      ${activeIps.length ? `<table class="pm-table">
        <thead><tr><th>Địa chỉ IP</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${activeIps.map((b) => `<tr>
          <td><code>${esc(b.ip)}</code></td>
          <td>${esc(b.reason)}</td>
          <td>${b.isActive ? `<span class="tag">${fmtRemain(b.expiresAt)}</span>` : '<span class="dim">Đã gỡ</span>'}</td>
          <td>${b.isActive ? `<button type="button" class="btn quiet" data-act="quick-unban-ip" data-banid="${esc(b.id)}">Gỡ IP</button>` : ''}</td>
        </tr>`).join('')}</tbody>
      </table>` : '<p class="empty">Chưa có địa chỉ IP nào bị chặn.</p>'}`;
  }

  function renderAuditPanel() {
    const logs = data.auditLogs || [];
    ref['panel-audit'].innerHTML = logs.length ? `
      <p class="meta">Sổ nhật ký bất biến (append-only) — không thể xóa để tiện đối chiếu khiếu nại.</p>
      <table class="pm-table">
        <thead><tr><th>Thời gian</th><th>Hành động</th><th>Mục tiêu</th><th>Lý do & Chi tiết</th></tr></thead>
        <tbody>${logs.map((l) => `<tr>
          <td><small class="meta">${fmtDate(l.createdAt)}</small></td>
          <td><b>${esc(l.action)}</b></td>
          <td><code>${esc(l.target)}</code></td>
          <td>${esc(l.reason)}${l.detail ? ` <small class="meta">(${esc(l.detail)})</small>` : ''}</td>
        </tr>`).join('')}</tbody>
      </table>` : '<p class="empty">Chưa có thao tác kiểm duyệt nào.</p>';
  }

  function renderInspector() {
    const p = selectedPlayer();
    if (!p) {
      ref.inspector.innerHTML = '<p class="empty">Chọn một người chơi để xem hồ sơ và xử lý.</p>';
      return;
    }
    if (ui.selectedId !== p.id) ui.selectedId = p.id;
    const trustCls = p.trustScore >= 80 ? 'ok' : (p.trustScore >= 50 ? 'wait' : 'fix');
    ref.inspector.innerHTML = `
      <div class="pm-ins-head">
        <div>
          <h2>${esc(p.name)}</h2>
          <p class="meta">@${esc(p.username)} · ${p.guest ? 'Khách' : 'Google'}${p.isOwner ? ' · Chủ sở hữu' : ''}</p>
        </div>
        <span class="pm-trust is-${trustCls}" title="Điểm uy tín"><b>${p.trustScore}</b><small>Uy tín</small></span>
      </div>

      ${p.activeBan ? `<div class="pm-alert is-danger"><b>Đang cấm tài khoản</b> — ${fmtRemain(p.activeBan.expiresAt)}<br><small>${esc(p.activeBan.reason)}</small></div>` : ''}
      ${p.activeMute ? `<div class="pm-alert is-warn"><b>Đang khóa chat</b> — ${fmtRemain(p.activeMute.expiresAt)}<br><small>${esc(p.activeMute.reason)}</small></div>` : ''}

      <fieldset>
        <legend>Tài khoản</legend>
        <dl class="pm-kv">
          <dt>Tạo lúc</dt><dd>${fmtDate(p.createdAt)}</dd>
          <dt>Bước tạo người chơi</dt><dd>${p.setup === 'rename' ? 'Đang chờ đặt lại tên' : p.setup ? 'Chưa chọn tên' : 'Đã xong'}</dd>
          ${p.guest ? '' : `<dt>Gmail</dt><dd>${esc(p.email)}${p.verified ? ' <span class="pm-badge is-ok">Đã xác minh</span>' : ''}</dd>`}
          ${p.oldHandles.length ? `<dt>Tên @ cũ</dt><dd>${p.oldHandles.map((h) => `@${esc(h)}`).join(', ')}</dd>` : ''}
          <dt>Máy gần nhất</dt><dd>${esc(deviceOf(p.agent))}</dd>
        </dl>
      </fieldset>

      <fieldset>
        <legend>Mạng & Tài sản</legend>
        <dl class="pm-kv">
          <dt>IP gần nhất</dt><dd><code>${esc(p.lastIp || 'Chưa ghi nhận')}</code>${p.sharedIpCount > 1 ? ` <span class="pm-badge is-warn">×${p.sharedIpCount} nick</span>` : ''}</dd>
          <dt>Trình độ</dt><dd>Lv.${p.level} · ${p.wins} thắng / ${p.games} trận</dd>
          <dt>Kho skin</dt><dd>${p.skinCount} vật phẩm</dd>
          <dt>Xu Vàng</dt><dd><b>${num(p.coins)}</b></dd>
          <dt>Kim Cương</dt><dd><b>${num(p.gem)}</b></dd>
          <dt>Sapphire</dt><dd><b>${num(p.sapphire)}</b></dd>
        </dl>
      </fieldset>

      <fieldset>
        <legend>Xử lý vi phạm</legend>
        <div class="pm-action-grid">
          <button type="button" class="btn" data-act="warn" ${p.isOwner ? 'disabled' : ''}>Nhắc nhở</button>
          <button type="button" class="btn" data-act="${p.activeMute ? 'unmute' : 'mute'}" ${p.isOwner ? 'disabled' : ''}>${p.activeMute ? 'Mở chat' : 'Khóa chat'}</button>
          <button type="button" class="btn pm-btn-danger" data-act="${p.activeBan ? 'unban' : 'ban'}" ${p.isOwner ? 'disabled' : ''}>${p.activeBan ? 'Gỡ cấm TK' : 'Cấm tài khoản'}</button>
          <button type="button" class="btn pm-btn-danger" data-act="ban-ip" ${p.isOwner ? 'disabled' : ''}>Cấm IP</button>
        </div>
        <div class="row-actions">
          <button type="button" class="btn" data-act="adjust">Cộng / trừ tiền tệ</button>
          <button type="button" class="btn" data-act="rename" ${p.isOwner ? 'disabled' : ''}>Yêu cầu đặt lại tên</button>
        </div>
        ${p.adjusts.length || p.rename ? `<ul class="pm-warn-list">${p.rename ? `<li><span>Đặt lại tên ${orderState(p.rename.state)}</span><small class="meta">${fmtDate(p.rename.createdAt)}</small></li>` : ''}${p.adjusts.map((a) => `<li><span>${a.delta > 0 ? '+' : ''}${num(a.delta)} ${CURRENCY[a.currency]} ${orderState(a.state)}</span><small class="meta">${fmtDate(a.createdAt)}</small></li>`).join('')}</ul>` : ''}
      </fieldset>

      <fieldset>
        <legend>Ghi chú nội bộ Admin</legend>
        <textarea data-ref="note-input" rows="3" placeholder="Chỉ Admin thấy ghi chú này...">${esc(p.note)}</textarea>
        <div class="row-actions">
          <button type="button" class="btn" data-act="save-note">Lưu ghi chú</button>
        </div>
      </fieldset>

      ${p.warnings.length ? `<h3>Lịch sử nhắc nhở (${p.warningCount})</h3><ul class="pm-warn-list">${p.warnings.map((w) => `<li><span>${esc(w.reason)}</span><small class="meta">${fmtDate(w.createdAt)}</small></li>`).join('')}</ul>` : ''}`;
  }

  function renderAll() {
    renderTop();
    ref['panel-players'].hidden = ui.tab !== 'players';
    ref['panel-bans'].hidden = ui.tab !== 'bans';
    ref['panel-audit'].hidden = ui.tab !== 'audit';
    ref.tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === ui.tab)));
    if (ui.tab === 'players') renderPlayersTable();
    else if (ui.tab === 'bans') renderBansPanel();
    else renderAuditPanel();
    renderInspector();
  }

  async function refresh() {
    try {
      const next = await api('/api/admin/players');
      if (gone) return;
      data = next;
      const typing = document.activeElement?.matches?.('[data-ref="note-input"]') ? { text: document.activeElement.value, at: document.activeElement.selectionStart } : null;
      renderAll();
      const box = typing && el.querySelector('[data-ref="note-input"]'); // đang gõ ghi chú mà có dữ liệu mới thì giữ nguyên chữ
      if (box) { box.value = typing.text; box.focus(); box.setSelectionRange(typing.at, typing.at); }
    } catch (e) {
      toast(`Không tải được dữ liệu người chơi: ${e.message}`, true);
    }
  }

  async function submitAction(payload, okMsg) {
    try {
      data = await api('/api/admin/players/action', payload);
      renderAll();
      toast(okMsg);
    } catch (e) {
      toast(e.message, true);
    }
  }

  function openModal({ title, sub = '', html, okLabel = 'Xác nhận', onConfirm }) {
    ref['dlg-title'].textContent = title;
    ref['dlg-sub'].textContent = sub;
    ref['dlg-body'].innerHTML = html;
    ref['dlg-ok'].textContent = okLabel;
    pendingSubmit = onConfirm;
    dialog.showModal();
  }

  const reasonHtml = () => `
    <label class="text-field"><span>Lý do (bắt buộc)</span>
      <input type="text" name="reason" list="pm-reasons" required placeholder="Nhập lý do xử lý..." />
      <datalist id="pm-reasons">${REASON_PRESETS.map((r) => `<option value="${esc(r)}"></option>`).join('')}</datalist>
    </label>`;
  const durationHtml = (def = '24h') => `
    <label class="text-field"><span>Thời hạn</span>
      <select name="duration">${DURATION_OPTS.map(([v, l]) => `<option value="${v}" ${v === def ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </label>`;

  const actions = {
    refresh,
    'dlg-cancel': () => dialog.close(),
    warn() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: `Nhắc nhở @${p.username}`,
        sub: 'Gửi cảnh báo vào hồ sơ & trừ 10 điểm uy tín.',
        html: reasonHtml(),
        okLabel: 'Gửi nhắc nhở',
        onConfirm: (fd) => submitAction({ action: 'warn', userId: p.id, username: p.username, reason: fd.get('reason') }, `Đã nhắc nhở @${p.username}`),
      });
    },
    rename() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: `Yêu cầu @${p.username} đặt lại tên`,
        sub: `Tên "${p.name}" bị gỡ ngay và thay bằng tên tạm. Lần tới mở game, người này phải chọn tên khác.`,
        html: reasonHtml(),
        okLabel: 'Gỡ tên này',
        onConfirm: (fd) => submitAction({ action: 'rename', userId: p.id, reason: fd.get('reason') }, `Đã gửi yêu cầu đặt lại tên tới @${p.username}`),
      });
    },
    mute() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: `Khóa chat @${p.username}`,
        sub: 'Chặn gửi tin nhắn Sảnh/Phòng và tạm tắt mic thoại.',
        html: durationHtml('24h') + reasonHtml(),
        okLabel: 'Khóa chat',
        onConfirm: (fd) => submitAction({ action: 'mute', userId: p.id, username: p.username, duration: fd.get('duration'), reason: fd.get('reason') }, `Đã khóa chat @${p.username}`),
      });
    },
    unmute: () => { const p = selectedPlayer(); if (p) submitAction({ action: 'unmute', userId: p.id, username: p.username }, `Đã mở khóa chat @${p.username}`); },
    ban() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: `Cấm tài khoản @${p.username}`,
        sub: 'Người này bị mời ra khỏi bàn ngay, và không vào lại được cho đến khi hết hạn. Xu, cấp và bạn bè vẫn giữ.',
        html: durationHtml('7d') + reasonHtml(),
        okLabel: 'Xác nhận cấm',
        onConfirm: (fd) => submitAction({ action: 'ban', userId: p.id, username: p.username, duration: fd.get('duration'), reason: fd.get('reason') }, `Đã cấm tài khoản @${p.username}`),
      });
    },
    unban: () => { const p = selectedPlayer(); if (p) submitAction({ action: 'unban', userId: p.id, username: p.username }, `Đã gỡ cấm @${p.username}`); },
    'ban-ip'() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: 'Chặn địa chỉ IP',
        sub: p.sharedIpCount > 1 ? `Lưu ý: có ${p.sharedIpCount} tài khoản dùng chung IP này (có thể là quán net / 4G).` : 'Chặn đăng nhập & tạo tài khoản mới từ IP này.',
        html: `<label class="text-field"><span>Địa chỉ IP</span><input type="text" name="ip" value="${esc(p.lastIp)}" required placeholder="VD: 113.161.x.x" /></label>${durationHtml('7d')}${reasonHtml()}`,
        okLabel: 'Chặn IP',
        onConfirm: (fd) => submitAction({ action: 'ban_ip', ip: fd.get('ip'), duration: fd.get('duration'), reason: fd.get('reason') }, `Đã chặn IP ${fd.get('ip')}`),
      });
    },
    'add-ip-ban'() {
      openModal({
        title: 'Chặn IP thủ công',
        sub: 'Nhập địa chỉ IP cần chặn truy cập vào Tụ Bàn.',
        html: `<label class="text-field"><span>Địa chỉ IP</span><input type="text" name="ip" required placeholder="VD: 113.161.x.x" /></label>${durationHtml('7d')}${reasonHtml()}`,
        okLabel: 'Chặn IP',
        onConfirm: (fd) => submitAction({ action: 'ban_ip', ip: fd.get('ip'), duration: fd.get('duration'), reason: fd.get('reason') }, `Đã chặn IP ${fd.get('ip')}`),
      });
    },
    adjust() {
      const p = selectedPlayer(); if (!p) return;
      openModal({
        title: `Điều chỉnh ví @${p.username}`,
        sub: 'Nhập số dương để cộng, số âm để trừ. Tự ghi sổ nhật ký bất biến.',
        html: `
          <label class="text-field"><span>Loại tiền tệ</span>
            <select name="currency"><option value="gold">Xu Vàng Tụ Bàn</option><option value="gem">Kim Cương</option><option value="sapphire">Sapphire</option></select>
          </label>
          <label class="text-field"><span>Số lượng (+/-)</span><input type="number" name="delta" required placeholder="VD: 500 hoặc -200" /></label>
          ${reasonHtml()}`,
        okLabel: 'Ghi sổ điều chỉnh',
        onConfirm: (fd) => submitAction({ action: 'adjust_currency', userId: p.id, username: p.username, currency: fd.get('currency'), delta: Number(fd.get('delta')), reason: fd.get('reason') }, `Đã ghi sổ điều chỉnh ví @${p.username}`),
      });
    },
    'save-note'() {
      const p = selectedPlayer(); if (!p) return;
      const val = el.querySelector('[data-ref="note-input"]')?.value || '';
      submitAction({ action: 'note', userId: p.id, username: p.username, note: val }, 'Đã lưu ghi chú nội bộ');
    },
    'quick-unban': (btn) => submitAction({ action: 'unban', userId: btn.dataset.uid, username: btn.dataset.uname }, `Đã gỡ cấm @${btn.dataset.uname}`),
    'quick-unmute': (btn) => submitAction({ action: 'unmute', userId: btn.dataset.uid, username: btn.dataset.uname }, `Đã mở khóa chat @${btn.dataset.uname}`),
    'quick-unban-ip': (btn) => submitAction({ action: 'unban_ip', banId: btn.dataset.banid }, 'Đã gỡ chặn IP'),
  };

  ref['dialog-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const fn = pendingSubmit;
    const fd = new FormData(ref['dialog-form']);
    dialog.close();
    if (fn) await fn(fd);
  });

  on(el, 'click', '[data-act]', (btn) => actions[btn.dataset.act]?.(btn));
  on(ref.tabs, 'click', '[data-tab]', (btn) => { ui.tab = btn.dataset.tab; renderAll(); });
  on(el, 'click', 'tr[data-pick]', (tr) => { ui.selectedId = tr.dataset.pick; renderPlayersTable(); renderInspector(); });
  ref.search.addEventListener('input', () => { ui.search = ref.search.value; renderPlayersTable(); });
  ref.filter.addEventListener('change', () => { ui.filter = ref.filter.value; renderPlayersTable(); });

  // Game ghi dữ liệu là trang này tự lấy bản mới, không phải bấm Làm mới
  const source = new EventSource(`${BASE}/api/admin/live`);
  let soon = 0;
  source.onmessage = () => { clearTimeout(soon); soon = setTimeout(refresh, 250); };
  refresh();
  return { destroy: () => { gone = true; clearTimeout(soon); source.close(); } };
}
