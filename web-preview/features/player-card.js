/**
 * Thẻ của một người chơi, chỉ có một loại cho cả Tụ Bàn. Mở theo hai cách:
 *   - bấm vào ghế ở phòng chờ: `open(mã ghế)`
 *   - bấm vào bất kỳ ảnh hay tên nào có `data-peek="<mã người>"` (chat, danh sách…). Kèm `data-name`, `data-avatar` để có hình ngay trong lúc tải.
 * Mở từ kênh thế giới hay tin riêng thì hiện tổng quan mọi trò; mở từ ghế hay chat trong bàn (`data-scope="game"`) thì hiện thống kê của đúng trò đó.
 * Số liệu từ GET /api/users/:id/summary, tự tải lại khi máy chủ báo `user_summary_updated`.
 * Nút nào hiện là tùy người đó đang ở đâu: cùng phòng chờ thì trêu, trao chìa khóa; có tài khoản thì kết bạn, nhắn tin, chặn.
 * Từ trên xuống: dải màu có số bạn và lượt thích, chân dung, lời giới thiệu, cấp và giờ chơi, Kết bạn và Thích, hàng ô việc phụ, thống kê bấm mới mở.
 * Kiểu dáng ở themes/profile.css (.pc-*).
 */
import { vipTag } from './vip-tag.js?v=20270131w';
import { POKES } from './poke-fx.js?v=20270131w';
import { attrs, button, delegate, esc, facts, icon, num, sheet } from './page-kit.js?v=20270131w';
import { playTime } from './play-level.js?v=20270131w';

const FRESH_MS = 30_000;
const REPORT_REASONS = [
  'Gian lận / Phá trận',
  'Ngôn từ không phù hợp',
  'Spam / Quảng cáo',
  'Tên / Ảnh phản cảm',
];
const PLACE = { in_lobby: 'Đang chờ ở bàn', in_game: 'Đang trong trận', online: 'Đang trực tuyến', offline: 'Ngoại tuyến' };

/** face(player, size) vẽ chân dung; send(msg) gửi lên máy chủ; editOwn() mở phần sửa hồ sơ; message(id) mở tin nhắn riêng. */
export function createPlayerCard({ state, api, notify, render, friends, voice, games, captainName, roleLabel, isGuest, face, plate, send, editOwn, message, miniLook, popOf = () => '', play = () => {}, pokeArt }) {
  const cards = new Map(); // mã người và phạm vi -> { at, data }
  const ui = { id: null, hint: null, game: null, loading: false, sure: false, reportOpen: false, reportReason: REPORT_REASONS[0], reportDetail: '', reportBusy: false, stats: false, liking: false };
  const seatOf = (id) => state.room?.players?.find((p) => p.id === id || (p.userId && p.userId === id));
  const myId = () => state.account?.user?.id;
  const isMe = (id, seat) => id === myId() || Boolean(seat && seat.id === state.room.youId);

  const keyOf = (id) => `${id}|${ui.game || ''}`;
  const userOf = () => { const seat = seatOf(ui.id); return seat ? (seat.isBot ? null : seat.userId) : ui.id; };
  async function load({ fresh = false } = {}) {
    const id = userOf();
    const key = keyOf(id);
    if (!id || (!fresh && Date.now() - (cards.get(key)?.at || 0) < FRESH_MS)) return;
    ui.loading = !cards.has(key);
    if (ui.loading) render();
    const qs = ui.game ? `scope=game&game=${encodeURIComponent(ui.game)}` : 'scope=world';
    const res = await api(`/api/users/${encodeURIComponent(id)}/summary?${qs}`).catch(() => ({}));
    if (res.summary) cards.set(key, { at: Date.now(), data: res.summary });
    if (userOf() !== id || keyOf(id) !== key) return; // đã mở thẻ người khác
    ui.loading = false;
    render();
  }
  /** `scope`: 'game' là xem theo trò đang ngồi, còn lại là tổng quan mọi trò. */
  function open(id, { hint = null, scope = 'game' } = {}) {
    if (!id) return;
    Object.assign(ui, { id, hint, game: scope === 'game' && state.room ? state.room.gameId || 'loan_bien' : null, loading: false, sure: false, reportOpen: false, reportDetail: '', stats: false });
    render();
    void load();
  }
  const close = () => { ui.id = null; render(); };
  const act = (msg) => { send({ targetId: seatOf(ui.id)?.id, ...msg }); close(); };

  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-peek]');
    if (el) open(el.dataset.peek, { hint: { name: el.dataset.name, avatarId: el.dataset.avatar }, scope: el.dataset.scope || 'world' });
  });
  delegate('pc', {
    close,
    poke: (el) => act({ type: 'room_interact', actionId: el.dataset.id }),
    kick: () => { const seat = seatOf(ui.id); if (!seat || seat.isBot) return act({ type: 'kick_player' }); Object.assign(state, { kickAsk: seat.id, keyAsk: null }); return close(); }, // người thật: hỏi lại trên hàng ghế
    key: () => { state.keyAsk = seatOf(ui.id)?.id; state.kickAsk = null; close(); }, // hỏi lại ngay trên hàng ghế của người đó
    edit: () => { ui.id = null; editOwn(); },
    dm: (el) => { ui.id = null; message(el.dataset.id); },
    join: (el) => { ui.id = null; friends.join(el.dataset.id); },
    sure: () => { ui.sure = true; render(); },
    unsure: () => { ui.sure = false; render(); },
    stats: () => { ui.stats = !ui.stats; render(); },
    like: async () => {
      const id = userOf();
      const user = cards.get(keyOf(id))?.data.user;
      if (!user || ui.liking) return;
      ui.liking = true;
      const before = { liked: user.liked, likes: user.likes };
      Object.assign(user, { liked: !user.liked, likes: user.likes + (user.liked ? -1 : 1) }); // đổi ngay trên màn, máy chủ từ chối thì trả lại
      render();
      const res = await api('/api/users/like', { method: 'POST', body: JSON.stringify({ userId: id, on: user.liked }) }).catch(() => ({}));
      if (res.ok) user.likes = res.likes; else { Object.assign(user, before); notify?.(res.error || 'Chưa thích được, thử lại nhé.'); }
      ui.liking = false;
      render();
    },
    'report-toggle': () => { ui.reportOpen = !ui.reportOpen; render(); document.querySelector('.pc-report-box')?.scrollIntoView({ block: 'nearest' }); },
    'report-reason': (el) => { ui.reportReason = el.dataset.reason || REPORT_REASONS[0]; render(); },
    'report-detail': (el) => { ui.reportDetail = el.value; },
    'report-send': async () => {
      const uid = userOf();
      if (!uid || ui.reportBusy) return;
      ui.reportBusy = true;
      render();
      const res = await api('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: uid, reason: ui.reportReason, detail: ui.reportDetail.trim().slice(0, 300) }),
      }).catch(() => ({}));
      ui.reportBusy = false;
      if (res?.ok && !res.error) {
        ui.reportOpen = false;
        ui.reportDetail = '';
        notify?.('Đã gửi báo cáo cho quản trị viên.');
      } else {
        notify?.(res?.error || 'Chưa gửi được tố cáo, thử lại nhé.');
      }
      render();
    },
  });

  /** Gộp mọi nguồn đang biết: lời gợi ý từ chỗ bấm, hồ sơ máy chủ, hồ sơ của mình, ghế trong bàn. Nguồn sau đè nguồn trước. */
  function person() {
    const seat = seatOf(ui.id);
    const id = seat ? seat.userId : ui.id;
    const summary = cards.get(keyOf(id))?.data;
    const card = summary && { ...summary.user, skins: summary.skins };
    const own = id && id === myId() ? { ...state.account.profile, name: state.account.profile.displayName, username: isGuest() ? '' : state.account.user.username, stats: { wins: state.account.user.wins, matches: state.account.user.gamesPlayed }, top: state.account.user.games?.[0] } : null;
    const solid = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    return { ...solid(ui.hint), ...solid(card), ...(card && { name: card.displayName }), ...solid(own), ...solid(seat), id: seat?.id || id, userId: card || own || seat?.userId ? id : null, seat, hasAccount: Boolean(card), summary };
  }

  const tile = (ico, label, on, cls = '') => `<button type="button" class="pc-tile ${cls}" ${attrs(on)}>${icon(ico, 28)}<span>${esc(label)}</span></button>`;
  /** `main`: hai nút lớn. `tiles`: ô việc phụ có hình. */
  function buttons(p, mine) {
    if (mine) return { main: state.room?.game || isGuest() ? '' : button('Sửa hồ sơ', { kind: 'main', on: { 'data-pc': 'edit' } }), tiles: '' };
    const waiting = Boolean(p.seat) && !state.room.game;
    const host = waiting && state.room.hostId === state.room.youId;
    const main = [];
    const tiles = [];
    const social = p.hasAccount && !p.isBot && !isGuest();
    const rel = social ? friends.relationOf(p.userId) : '';
    if (social) {
      const spot = friends.placeOf(p.userId);
      if (rel === 'friend' && spot?.roomCode && !state.room && spot.playerCount < spot.maxPlayers) main.push(button('Vào bàn', { kind: 'main', on: { 'data-pc': 'join', 'data-id': spot.roomCode } }));
      else if (rel === 'friend') main.push(button('Nhắn tin', { kind: 'main', on: { 'data-pc': 'dm', 'data-id': p.userId } }));
      if (rel === 'none') main.push(button('', { kind: 'main', html: `${icon('friends', 24)}<span>Kết bạn</span>`, on: { 'data-fr': 'request', 'data-id': p.username } }));
      if (rel === 'incoming') main.push(button('Nhận lời kết bạn', { kind: 'main', on: { 'data-fr': 'accept', 'data-id': friends.requestFrom(p.userId) } }));
      if (rel === 'outgoing') main.push(button('Đã gửi lời mời', { on: { disabled: true } }));
      if (rel === 'blocked') main.push(button('Bỏ chặn', { on: { 'data-fr': 'unblock', 'data-id': p.userId } }));
      else main.push(button('', { html: `${icon(p.liked ? 'heart' : 'heart_off', 24)}<span>${p.liked ? 'Đã thích' : 'Thích'}</span>`, on: { 'data-pc': 'like', 'aria-pressed': String(Boolean(p.liked)) } }));
    }
    if (p.seat && !p.isBot) tiles.push(voice.muteButton(p.seat.id, { cls: 'pc-tile', art: icon('hp_off', 28) }));
    if (host && !p.isBot && p.link !== 'lost') tiles.push(tile('crown', 'Trao chìa khóa', { 'data-pc': 'key' }));
    if (host) tiles.push(tile('logout', 'Mời rời phòng', { 'data-pc': 'kick' }));
    if (social && rel !== 'blocked') {
      if (rel !== 'friend' || !main.join('').includes('data-pc="dm"')) tiles.push(tile('chat', 'Nhắn tin', { 'data-pc': 'dm', 'data-id': p.userId }));
      if (state.room && !state.room.game && !p.seat) tiles.push(tile('play', 'Mời vào bàn', { 'data-fr': 'invite', 'data-id': p.userId }));
      tiles.push(tile('lock', 'Chặn', { 'data-pc': 'sure' }));
      tiles.push(tile('flag', 'Báo cáo', { 'data-pc': 'report-toggle', 'aria-expanded': String(ui.reportOpen) }));
    }
    const ask = ui.sure && rel !== 'blocked' ? `<div class="pc-ask"><p>Chặn ${esc(p.name)}? Hai bạn sẽ không nhắn tin, mời hay nghe thấy nhau nữa.</p>${button('Chặn', { kind: 'danger', on: { 'data-fr': 'block-yes', 'data-id': p.userId } })}${button('Hủy', { on: { 'data-pc': 'unsure' } })}</div>` : '';
    return { main: main.join(''), tiles: ask || (tiles.length ? `<div class="pc-tiles">${tiles.join('')}</div>` : '') };
  }

  const gameLabel = (gid) => games.nameOf(gid);
  const charLabel = (c, gid) => (gid === 'loan_bien' && captainName ? (captainName(c.characterId) || c.name) : c.name);

  function renderWorldStats(s) {
    const t = s.total || {};
    const list = (s.games || []).slice(0, 5);
    return `
      <div class="pc-stats is-world">
        <div class="pc-sec-head"><b>Tổng quan Tụ Bàn</b><small>Kênh thế giới</small></div>
        <div class="pc-kpis">
          <div><b>${num(t.gamesPlayed || 0)}</b><small>Trận</small></div>
          <div><b>${t.winRate || 0}%</b><small>Tỷ lệ thắng</small></div>
          <div><b>${playTime(t.totalSeconds || 0)}</b><small>Giờ chơi</small></div>
          <div><b>${t.gamesCount || 0}</b><small>Trò đã chơi</small></div>
        </div>
        ${list.length ? `<div class="pc-games">${list.map((g) => `
          <div class="pc-game-row">
            <span class="pc-game-name">${esc(gameLabel(g.gameId))} <em>cấp ${g.level || 0}</em></span>
            <span class="pc-game-meta">${num(g.matches || 0)} trận, thắng ${g.winRate || 0}%, ${playTime(g.seconds || 0)}</span>
          </div>`).join('')}</div>` : '<p class="pc-empty">Chưa có lịch sử trận đấu nào.</p>'}
      </div>`;
  }

  function renderGameStats(s) {
    const g = s.gameStats;
    if (!g) return '';
    const gName = gameLabel(g.gameId);
    const roles = g.roles || [];
    const chars = g.characters || [];
    const awards = g.topAwards || [];
    return `
      <div class="pc-stats is-game">
        <div class="pc-sec-head"><b>Thống kê ${esc(gName)}</b><small>Cấp ${g.level || 0}${g.elo != null ? `, ${g.elo} điểm` : ''}</small></div>
        <div class="pc-kpis">
          <div><b>${num(g.matches || 0)}</b><small>Trận</small></div>
          <div><b>${g.winRate || 0}%</b><small>Thắng</small></div>
          <div class="is-mvp"><b>${num(g.mvpCount || 0)}</b><small>MVP</small></div>
          <div><b>${playTime(g.seconds || 0)}</b><small>Giờ chơi</small></div>
        </div>
        ${awards.length ? `<div class="pc-awards">${awards.map((a) => `<em>${esc(a.label)} <b>×${a.count}</b></em>`).join('')}</div>` : ''}
        ${roles.length ? `<div class="pc-bars">${roles.map((r) => `
          <div class="pc-bar-row">
            <span>${esc(roleLabel(r.role))}</span>
            <i><em style="width:${r.winRate}%"></em></i>
            <small>${r.wins}/${r.matches} (${r.winRate}%)</small>
          </div>`).join('')}</div>` : ''}
        ${chars.length ? `
          <div class="pc-sub-title">${g.gameId === 'loan_bien' ? 'Thuyền trưởng hay dùng' : 'Nhân vật hay dùng'}</div>
          <div class="pc-chars">${chars.slice(0, 4).map((c) => `
            <div class="pc-char-row">
              <b>${esc(charLabel(c, g.gameId))}</b>
              <small>${c.wins}/${c.matches} trận, ${c.winRate}%</small>
            </div>`).join('')}</div>` : (!g.matches ? `<p class="pc-empty">Chưa có trận ${esc(gName)} nào được lưu.</p>` : '')}
      </div>`;
  }

  function renderReportBox() {
    if (!ui.reportOpen) return '';
    return `
      <div class="pc-report-box">
        <div class="pc-report-title">Chọn lý do tố cáo</div>
        <div class="pc-report-reasons">${REPORT_REASONS.map((r) => `<button type="button" class="${ui.reportReason === r ? 'is-on' : ''}" data-pc="report-reason" data-reason="${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <input type="text" class="pg-input" maxlength="200" placeholder="Ghi chú thêm (không bắt buộc)" value="${esc(ui.reportDetail)}" data-pc="report-detail" />
        <div class="pc-report-acts">
          ${button('Hủy', { kind: 'quiet', on: { 'data-pc': 'report-toggle' } })}
          ${button(ui.reportBusy ? 'Đang gửi...' : 'Gửi tố cáo', { kind: 'danger', on: { 'data-pc': 'report-send', disabled: ui.reportBusy } })}
        </div>
      </div>`;
  }

  function renderSheet() {
    if (!ui.id) return '';
    const p = person();
    const mine = isMe(p.userId || p.id, p.seat);
    const spot = !mine && friends.relationOf(p.userId) === 'friend' ? friends.placeOf(p.userId) : null;
    const isStranger = !p.isBot && !p.hasAccount && !mine;
    const cover = miniLook((mine && state.shopLoadout?.equipped?.['tu-ban']?.profile_cover) || p.skins?.profile_cover);
    const worn = { ...p.skins, ...(mine && state.shopLoadout?.equipped?.['tu-ban']) }; // đồ của mình thì lấy ngay trên máy, khỏi chờ tải
    const look = miniLook(worn.mini_profile); // nền và khung thẻ mua trong cửa hàng của sảnh
    const scene = String(worn.profile_cover || '').replace('_cover_', '_scene_'); const hasScene = scene !== worn.profile_cover && Boolean(state.skinIndex?.[scene]); // ảnh bìa có cảnh cùng bộ thì cho cảnh chạy trên bìa
    const np = plate(p); const wave = state.skinIndex?.[worn.voice_wave]; const dressed = np.id !== 'np_default' && !p.isBot;
    if (hasScene || (dressed && wave)) requestAnimationFrame(play);
    const s = p.summary;
    const acts = buttons(p, mine);
    const canReport = p.hasAccount && !mine && !isGuest();
    const stats = !s ? (ui.loading ? '<p class="pc-empty">Đang tải số liệu…</p>' : '') : s.gameStats ? renderGameStats(s) : s.total ? renderWorldStats(s) : '';
    // Cấp của trò đang ngồi; xem ở ngoài bàn thì lấy trò chơi nhiều giờ nhất
    const lv = s?.games?.length ? s.games.find((g) => g.gameId === (ui.game || s.gameId)) || [...s.games].sort((a, b) => b.seconds - a.seconds)[0] : null;
    const hours = lv ? `${(lv.seconds / 3600).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ` : '';
    const tags = [p.isBot ? 'Máy chơi' : p.username ? `@${p.username}` : isStranger && 'Khách chưa đăng nhập', p.seat && p.seat.id === state.room.hostId && 'chủ phòng'].filter(Boolean).join(', ');
    return sheet({
      title: mine ? 'Thẻ của bạn' : `Hồ sơ của ${p.name || 'người chơi'}`, close: { 'data-pc': 'close' }, cls: `pc ${look ? 'has-look' : ''}`, style: `--np:${np.accent};${look}`,
      body: `
        <div class="pc-top ${cover ? 'has-cover' : look ? 'has-art' : ''}" style="${esc(cover)}">
          <div class="pc-band">${hasScene ? `<canvas data-hall="${esc(scene)}" aria-hidden="true"></canvas>` : ''}${s ? `<span title="Bạn bè">${icon('friends', 24)}<b>${num(p.friendCount || 0)}</b></span><span title="Lượt thích">${icon('heart', 22)}<b>${num(p.likes || 0)}</b></span>` : ''}</div>
          ${popOf(worn.profile_effect)}
          <div class="pc-face">${face(p, 92)}</div>
          <div class="pc-name ${dressed ? `is-plate ${np.cls}` : ''}" ${np.image ? `style="${esc(`--np-img:${np.image}`)}"` : ''}>${dressed && wave ? `<canvas data-wave="${esc(JSON.stringify({ kind: wave.fx?.kind, colors: [wave.cssVars?.['--vw-1'], wave.cssVars?.['--vw-2']] }))}" aria-hidden="true"></canvas>` : ''}<h4>${esc(p.name || 'Người chơi')}${vipTag(p.userId)}</h4><p>${esc(tags)}</p></div>
        </div>
        ${spot ? facts([['friends', `${PLACE[spot.status] || PLACE.offline}${spot.roomCode ? ` ${spot.roomCode}` : ''}`]]) : ''}
        ${p.bio ? `<blockquote class="pc-bio">${esc(p.bio)}</blockquote>` : ''}
        ${lv ? `<div class="pc-level"><b>Cấp ${lv.level}</b><span class="pg-bar" role="progressbar" aria-label="Tiến độ lên cấp ${lv.level + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((lv.into / lv.need) * 100)}"><i style="width:${Math.min(100, (lv.into / lv.need) * 100)}%"></i></span><small>${hours}</small><em>${esc(gameLabel(lv.gameId))}</em></div>` : ''}
        ${acts.main ? `<div class="pc-main">${acts.main}</div>` : ''}
        ${acts.tiles}
        ${canReport ? renderReportBox() : ''}
        ${mine || !p.seat ? '' : `<h4>Trêu một cái</h4><div class="pc-pokes">${POKES.map((a) => `<button type="button" data-pc="poke" data-id="${a.id}"><img src="${esc(pokeArt(a.id))}" alt="" />${esc(a.label)}</button>`).join('')}</div>`}
        ${stats ? `<button type="button" class="pc-more-btn" data-pc="stats" aria-expanded="${ui.stats}">${s?.gameStats ? `Thống kê ${esc(gameLabel(s.gameStats.gameId))}` : 'Thống kê'}</button>${ui.stats ? stats : ''}` : ''}`,
    });
  }

  return { open, renderSheet, isOpen: () => Boolean(ui.id), leave: () => { ui.id = null; },
    onSummaryUpdate: (ids = []) => { for (const k of cards.keys()) if (ids.includes(k.split('|')[0])) cards.get(k).at = 0; if (ui.id && ids.includes(userOf())) void load({ fresh: true }); } };
}
