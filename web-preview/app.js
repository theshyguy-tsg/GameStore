const pxIcon = (name, alt = '') => `<img class="pixel-sprite px-icon" src="/assets/icons/${name}.png" width="22" height="22" alt="${alt}" />`;

const ICONS = {
  play: pxIcon('play', 'Chơi'),
  guide: pxIcon('guide', 'Hướng dẫn'),
  daily: pxIcon('daily', 'Daily'),
  rank: pxIcon('rank', 'Xếp hạng'),
  users: pxIcon('friends', 'Kết bạn'),
  user: pxIcon('profile', 'Cá nhân'),
  sliders: pxIcon('gear', 'Cài đặt'),
  target: pxIcon('play', 'Tạo phòng'),
  compass: pxIcon('rank', 'La bàn'),
  chat: pxIcon('chat', 'Chat'),
  bell: pxIcon('bell', 'Hòm thư'),
  gear: pxIcon('gear', 'Cài đặt'),
  expand: pxIcon('expand', 'Mở rộng'),
  logout: pxIcon('logout', 'Đăng xuất'),
  people: pxIcon('people', 'Bạn bè'),
  eye: pxIcon('eye', 'Người xem'),
  hpOn: pxIcon('hp_on', 'Tai nghe bật'),
  hpOff: pxIcon('hp_off', 'Tai nghe tắt'),
  info: pxIcon('info', 'Hướng dẫn'),
  chest: pxIcon('chest', 'Gói mở rộng'),
  close: pxIcon('close', 'Đóng'),
  check: pxIcon('check', 'Xong'),
  menu: pxIcon('menu', 'Menu'),
  more: pxIcon('more', 'Tùy chọn'),
  link: pxIcon('link', 'Sao chép'),
  phone: pxIcon('phone', 'Tải app'),
  anchor: pxIcon('anchor', 'Mỏ neo'),
  crown: pxIcon('crown', 'Chủ phòng'),
  smile: pxIcon('smile', 'Emoji'),
  globe: pxIcon('globe', 'Web'),
  apple: pxIcon('apple', 'iOS'),
  android: pxIcon('android', 'Android'),
  chevron: pxIcon('chevron', 'Mở'),
  worldChat: pxIcon('world_chat', 'Kênh thế giới'),
};

const SYSTEM_INBOX = [
  {
    id: 'evt_xmas_2026',
    group: 'pinned',
    pinned: true,
    icon: 'calendar',
    title: 'Phiên bản đặc biệt Giáng Sinh Loạn Biển',
    preview: 'Giao diện Noel, tuyết rơi 3 lớp và mascot Xúc Xắc Vương Miện đã lên sóng.',
    time: 'Hôm nay',
  },
  {
    id: 'upd_hub_9games',
    group: 'today',
    icon: 'spark',
    title: 'Cập nhật danh mục 9 trò chơi',
    preview: 'Bố cục ô vuông gọn gàng theo 5 nhóm: Ẩn vai, Game bài, Board game, Tiệc vui, Cổ điển.',
    time: 'Hôm nay',
  },
];

function getUnreadMailCount() {
  return SYSTEM_INBOX.filter((m) => !state.readMailIds.includes(m.id)).length;
}

const ROLE_VI = { marshal: 'Đô Đốc', deputy: 'Sĩ Quan', bandit: 'Hải Tặc', drifter: 'Đánh Thuê', hidden: 'Ẩn vai' };
const ROLE_COLOR = { marshal: '#b88825', deputy: '#1c6354', bandit: '#9e2e2e', drifter: '#593b7e', hidden: '#2a374b' };
const ROLE_GOAL = {
  marshal: 'Đánh chìm hết Hải Tặc và Lính Đánh Thuê.',
  deputy: 'Bảo vệ Đô Đốc đến cùng.',
  bandit: 'Đánh chìm chiến hạm của Đô Đốc.',
  drifter: 'Là chiến hạm cuối cùng sống sót.',
};
const ROLE_SPRITE = {
  marshal: '/assets/characters/anim_admiral.gif',
  deputy: '/assets/characters/anim_officer.gif',
  bandit: '/assets/characters/anim_pirate.gif',
  drifter: '/assets/characters/anim_corsair.gif',
  hidden: '/assets/characters/anim_corsair.gif',
};
const AVATAR_SPRITE = {
  av_navy_01: '/assets/characters/anim_officer.gif',
  av_pirate_01: '/assets/characters/anim_pirate.gif',
  av_navigator_01: '/assets/characters/anim_corsair.gif',
  av_admiral_01: '/assets/characters/anim_admiral.gif',
};
function isCustomAvatar(id) {
  return typeof id === 'string' && (id.startsWith('custom:') || id.startsWith('/assets/uploads/') || id.startsWith('data:image/'));
}
function resolveAvatarSrc(id, fallback = '/assets/characters/anim_admiral.gif') {
  if (!id) return fallback;
  if (id.startsWith('custom:')) return id.slice(7);
  if (id.startsWith('/assets/') || id.startsWith('data:image/')) return id;
  if (id.startsWith('base_')) return `/assets/characters/${id}.gif`;
  return AVATAR_SPRITE[id] || fallback;
}
const SUIT_SYM = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };

const appEl = document.getElementById('app');
function esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const state = {
  token: localStorage.getItem('lb_token') || null,
  account: null,
  games: [],
  expansions: [],
  avatarItems: [],
  liveRooms: [],
  leaderboard: [],
  friends: { friends: [], incoming: [] },
  daily: null,
  matches: [],
  worldChat: [],
  worldOpen: false,
  gameFilter: 'all',
  filterMenuOpen: false,
  catalogCat: 'all',
  sidebarExpanded: localStorage.getItem('lb_sidebar_expanded') === '1',
  dockPanel: null, // null | 'friends' | 'inbox' | 'menu'
  friendsTab: 'friends', // 'friends' | 'groups' | 'invites'
  friendSearch: '',
  inboxFilter: 'all', // 'all' | 'unread'
  readMailIds: JSON.parse(localStorage.getItem('lb_read_mail') || '[]'),
  settingsModalOpen: false,
  lobbyChatTab: 'room', // 'room' | 'world'
  lobbyChatOpen: true,
  lobbyEmojiOpen: false,
  lobbyExpOpen: false,
  lobbyDrawerOpen: false,
  lobbyBottomPop: null, // null | 'players' | 'guide' | 'settings'
  voiceMuted: true,
  roomUnreadCount: 0,
  inviteTipVisible: false,
  inviteTipRoom: null,
  invitePref: localStorage.getItem('lb_invite_pref') || 'everyone',
  snowEnabled: localStorage.getItem('lb_snow_enabled') !== '0',
  browserNotif: (typeof Notification !== 'undefined' ? Notification.permission : 'default'),
  nav: 'play', // play | guide | daily | rank | friends | profile | settings
  boardTab: 'waiting', // waiting | playing
  showGmailForm: false,
  toast: null,
  wsConnected: false,
  room: null,
  selectedCardUid: null,
  showReveal: false,
  shownRevealForRoom: null,
  micTesting: false,
  micLevel: 0,
  micDevices: [],
};

function applySyncedAccount(account) {
  if (!account) return;
  state.account = account;
  const s = account.settings || {};
  if (typeof s.invitePref === 'string') {
    state.invitePref = s.invitePref;
    localStorage.setItem('lb_invite_pref', s.invitePref);
  }
  if (typeof s.snowEnabled === 'boolean') {
    state.snowEnabled = s.snowEnabled;
    localStorage.setItem('lb_snow_enabled', s.snowEnabled ? '1' : '0');
    const c = document.getElementById('snow-canvas');
    if (c) c.style.display = s.snowEnabled ? 'block' : 'none';
  }
  if (typeof s.sidebarExpanded === 'boolean') {
    state.sidebarExpanded = s.sidebarExpanded;
    localStorage.setItem('lb_sidebar_expanded', s.sidebarExpanded ? '1' : '0');
  }
  if (Array.isArray(s.readMailIds)) {
    state.readMailIds = s.readMailIds;
    localStorage.setItem('lb_read_mail', JSON.stringify(s.readMailIds));
  }
}

async function persistUiSetting(patch) {
  if (!state.token) return;
  const res = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) });
  if (res.ok && state.account) {
    state.account.settings = res.settings;
  }
}

let ws = null;
let micStream = null;
let micRaf = null;
let toastTimer = null;
let inviteTipTimer = null;

function dismissInviteTip() {
  clearTimeout(inviteTipTimer);
  if (state.inviteTipVisible) {
    state.inviteTipVisible = false;
    render();
  }
}

function showInviteTipOnce(roomCode) {
  if (state.inviteTipRoom === roomCode) return;
  state.inviteTipRoom = roomCode;
  state.inviteTipVisible = true;
  clearTimeout(inviteTipTimer);
  inviteTipTimer = setTimeout(() => {
    state.inviteTipVisible = false;
    render();
  }, 5000);
}

function notify(msg) {
  state.toast = msg;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.toast = null; render(); }, 2500);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...options, headers });
  return res.json();
}

function connectWs() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const tokenQuery = state.token ? `?token=${encodeURIComponent(state.token)}` : '';
  ws = new WebSocket(`${proto}://${location.host}/ws${tokenQuery}`);
  ws.onopen = () => { state.wsConnected = true; render(); };
  ws.onclose = () => { state.wsConnected = false; render(); setTimeout(connectWs, 2500); };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'error') return notify(msg.message);
    if (msg.type === 'rooms_list_update') {
      state.liveRooms = msg.rooms || [];
      return render();
    }
    if (msg.type === 'world_chat_update') {
      state.worldChat = msg.messages || [];
      return render();
    }
    if (msg.type === 'presence_update') {
      state.presence = msg.users || {};
      state.liveOnline = { users: msg.onlineUsers || 0, connections: msg.onlineConnections || 0 };
      if (state.profileTab === 'dashboard' || state.profileTab === 'ops') render();
      return;
    }
    if (msg.type === 'account_sync' && msg.account) {
      if (state.account?.user?.id === msg.account.user?.id) {
        state.account = msg.account;
        render();
      }
      return;
    }
    if (msg.type === 'session_revoked') {
      api('/api/auth/me').then((me) => {
        if (!me.ok) {
          state.token = null;
          state.account = null;
          localStorage.removeItem('lb_token');
          notify('Phiên này đã được đăng xuất từ thiết bị khác.');
          render();
        } else {
          loadDashboardData();
        }
      });
      return;
    }
    if (msg.type === 'dm_received') {
      if (msg.message?.toUserId === state.account?.user?.id) {
        notify('Bạn có tin nhắn riêng mới!');
      }
      if (state.profileTab === 'dashboard') loadDashboardData();
      return;
    }
    if (msg.type === 'room_invite') {
      return notify(`${msg.fromName} mời bạn vào phòng ${msg.roomCode}!`);
    }
    if (msg.type === 'account_updated' && msg.account) {
      applySyncedAccount(msg.account);
      return render();
    }
    if (msg.type === 'left_room') {
      if (msg.kicked) notify('Bạn đã được chủ phòng mời rời khỏi phòng.');
      state.room = null;
      state.selectedCardUid = null;
      state.shownRevealForRoom = null;
      state.inviteTipRoom = null;
      state.inviteTipVisible = false;
      clearTimeout(inviteTipTimer);
      refreshHubData();
      return render();
    }
    if (msg.type === 'room_state' || msg.type === 'game_state') {
      const prevLen = state.room?.chatMessages?.length || 0;
      state.room = msg;
      const nextLen = msg.chatMessages?.length || 0;
      if (msg.type === 'room_state' && !state.lobbyChatOpen && nextLen > prevLen) {
        state.roomUnreadCount += (nextLen - prevLen);
      }
      if (msg.type === 'room_state' && msg.roomCode) {
        showInviteTipOnce(msg.roomCode);
      }
      if (msg.type === 'game_state' && state.shownRevealForRoom !== msg.roomCode && !msg.isSpectator) {
        state.shownRevealForRoom = msg.roomCode;
        state.showReveal = true;
      }
      if (msg.game?.phase === 'finished') refreshAccountAndStats();
      render();
    }
  };
}

function wsSend(payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    connectWs();
    return notify('Đang kết nối lại WebSocket...');
  }
  const body = state.token ? { ...payload, token: state.token } : payload;
  ws.send(JSON.stringify(body));
}

async function refreshHubData() {
  const [roomsRes, lbRes, wcRes] = await Promise.all([
    api('/api/rooms'),
    api('/api/leaderboard'),
    api('/api/chat/world'),
  ]);
  state.liveRooms = roomsRes.rooms || [];
  state.leaderboard = lbRes.entries || [];
  state.worldChat = wcRes.messages || [];
  if (state.token) {
    const [frRes, dRes, mRes] = await Promise.all([api('/api/friends'), api('/api/daily'), api('/api/matches')]);
    if (frRes.ok) state.friends = { friends: frRes.friends || [], incoming: frRes.incoming || [] };
    if (dRes.ok) state.daily = dRes.daily;
    if (mRes.ok) state.matches = mRes.matches || [];
  }
  render();
}

async function refreshAccountAndStats() {
  if (!state.token) return;
  const me = await api('/api/auth/me');
  if (me.ok) applySyncedAccount(me.account);
  await refreshHubData();
}

async function bootstrap() {
  const [gamesRes, avRes, catRes, authCfg] = await Promise.all([
    api('/api/games'),
    api('/api/avatars'),
    api('/api/catalog'),
    api('/api/auth/config'),
  ]);
  state.games = gamesRes.games || [];
  state.avatarItems = avRes.items || [];
  state.catalog = catRes || { cards: [], characters: [], expansions: [] };
  state.expansions = catRes.expansions || [];
  state.googleClientId = authCfg.googleClientId || null;
  if (state.token) {
    const me = await api('/api/auth/me');
    if (me.ok) applySyncedAccount(me.account);
    else { state.token = null; localStorage.removeItem('lb_token'); }
  }
  connectWs();
  await refreshHubData();
}

async function loadDashboardData() {
  if (!state.token) return;
  const res = await api('/api/dashboard');
  if (res.ok) {
    state.dashboard = res.dashboard;
    state.dashboardLive = res.live;
    state.isAdmin = Boolean(res.isAdmin);
    render();
  }
}

async function loadOpsTelemetry() {
  if (!state.token) return;
  const [res, repRes, giftRes] = await Promise.all([
    api('/api/ops/telemetry'),
    api('/api/ops/reports'),
    api('/api/ops/gift'),
  ]);
  if (res.ok) {
    state.opsTelemetry = res.telemetry;
    state.opsReports = repRes.ok ? (repRes.items || []) : [];
    state.opsGifts = giftRes.ok ? (giftRes.items || []) : [];
    state.opsError = null;
  } else {
    state.opsTelemetry = null;
    state.opsError = res.error || 'Chỉ quản trị viên mới xem được mục Hệ thống.';
  }
  render();
}

async function loadShopAndClans() {
  if (!state.token) return;
  const [shopRes, clanRes, myClanRes] = await Promise.all([
    api('/api/shop'),
    api('/api/clans'),
    api('/api/clans/mine'),
  ]);
  if (shopRes.ok) state.shopItems = shopRes.items || [];
  if (clanRes.ok) state.clans = clanRes.items || [];
  if (myClanRes.ok) state.myClan = myClanRes.clan || null;
  render();
}

async function loginGuest() {
  const res = await api('/api/auth/guest', { method: 'POST', body: '{}' });
  if (res.ok) {
    state.token = res.token;
    state.account = res.account;
    localStorage.setItem('lb_token', res.token);
    await refreshHubData();
  }
}

async function loginGoogleIdToken(idToken) {
  const res = await api('/api/auth/google', { method: 'POST', body: JSON.stringify({ idToken }) });
  if (!res.ok) return notify(res.error || 'Xác thực Google thất bại');
  state.token = res.token;
  state.account = res.account;
  localStorage.setItem('lb_token', res.token);
  notify('Đã đăng nhập bằng Google!');
  await refreshHubData();
}

function mountGoogleSignInButton() {
  if (!state.googleClientId) return;
  const wrap = document.getElementById('gsi-btn-wrap');
  if (!wrap) return;
  // Already rendered inside current DOM node — skip re-init
  if (wrap.dataset.gsiMounted === '1') return;

  let attempts = 0;
  const showFallbackNote = (msg) => {
    const note = document.getElementById('gsi-status-note');
    if (note) {
      note.textContent = msg;
      note.style.display = 'block';
    }
  };

  const renderBtn = () => {
    try {
      if (!window.__lbGsiInitialized) {
        window.google.accounts.id.initialize({
          client_id: state.googleClientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (resp) => {
            if (resp?.credential) loginGoogleIdToken(resp.credential);
          },
        });
        window.__lbGsiInitialized = true;
      }
      wrap.innerHTML = '';
      window.google.accounts.id.renderButton(wrap, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'signin_with',
        width: 280,
        locale: 'vi',
      });
      wrap.dataset.gsiMounted = '1';
    } catch {
      showFallbackNote('Không thể hiển thị nút Google (kiểm tra trình chặn quảng cáo hoặc origin OAuth).');
    }
  };

  const tryInit = () => {
    if (window.google?.accounts?.id) {
      renderBtn();
      return;
    }
    attempts += 1;
    if (attempts >= 20) {
      showFallbackNote('Trình duyệt đang chặn Google Sign-In (AdBlocker). Hãy tạm tắt hoặc dùng Chơi ngay (Khách).');
      return;
    }
    setTimeout(tryInit, 150);
  };
  tryInit();
}

async function loginGmail(email, name) {
  const res = await api('/api/auth/google', { method: 'POST', body: JSON.stringify({ email, name }) });
  if (!res.ok) return notify(res.error || 'Lỗi đăng nhập');
  state.token = res.token;
  state.account = res.account;
  state.showGmailForm = false;
  localStorage.setItem('lb_token', res.token);
  await refreshHubData();
}

async function logout() {
  stopMicTest();
  if (state.room) wsSend({ type: 'leave_room' });
  await api('/api/auth/logout', { method: 'POST' });
  state.token = null;
  state.account = null;
  state.room = null;
  localStorage.removeItem('lb_token');
  state.nav = 'play';
  render();
}

async function toggleMicTest() {
  if (state.micTesting) { stopMicTest(); return render(); }
  if (!navigator.mediaDevices?.getUserMedia) return notify('Trình duyệt không hỗ trợ micro.');
  try {
    const ns = state.account?.settings?.noiseSuppression || 'strong';
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: ns !== 'off', autoGainControl: true },
    });
    const devs = await navigator.mediaDevices.enumerateDevices();
    state.micDevices = devs.filter((d) => d.kind === 'audioinput');
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(micStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    state.micTesting = true;
    render();
    const tick = () => {
      if (!state.micTesting) return;
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      state.micLevel = Math.min(100, Math.round(avg * 1.8));
      const fill = document.getElementById('vu-fill');
      if (fill) fill.style.width = `${state.micLevel}%`;
      micRaf = requestAnimationFrame(tick);
    };
    tick();
  } catch {
    notify('Chưa được cấp quyền micro.');
  }
}

function stopMicTest() {
  state.micTesting = false;
  state.micLevel = 0;
  if (micRaf) cancelAnimationFrame(micRaf);
  if (micStream) micStream.getTracks().forEach((t) => t.stop());
  micStream = null;
}

function cardGroupMeta(c) {
  if (c.category === 'weapon') return { cls: 'grp-phao', label: 'PHÁO', color: '#3a82d6', tag: c.unlimitedQuickdraw ? '∞' : (c.range ? `⌖${c.range}` : 'PHÁO') };
  if (c.category === 'delay') return { cls: 'grp-muu', label: 'MƯU', color: '#9b6be8', tag: 'MƯU' };
  if (c.category === 'equipment' || c.border === 'gold') return { cls: 'grp-trangbi', label: 'TRANG BỊ', color: '#e0aa3e', tag: 'BỊ' };
  return { cls: 'grp-lenh', label: 'LỆNH', color: '#d94c4c', tag: 'LỆNH' };
}

function renderLogin() {
  return `
    <div class="login-shell">
      <div class="login-card">
        <div style="text-align:center">
          <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="84" height="84" style="margin:0 auto 6px" alt="Game Hub Logo" />
          <h1 style="font-size:30px;color:var(--gold);font-weight:900">Loạn Biển</h1>
          <p style="font-size:13px;color:var(--muted);margin-top:4px">Sảnh game đa trò chơi • Hải Quân vs Hải Tặc</p>
        </div>
        <img class="pixel-sprite factions-preview" src="/assets/effects/loan_bien_factions_animated.gif" alt="3 phe Loạn Biển" />
        ${state.googleClientId ? `
          <div id="gsi-btn-wrap" style="display:flex;justify-content:center;min-height:44px"></div>
          <div id="gsi-status-note" style="display:none;font-size:11.5px;color:#ffd88a;background:rgba(255,200,80,0.08);border:1px solid rgba(255,200,80,0.28);border-radius:8px;padding:7px 10px;text-align:center;line-height:1.4"></div>
        ` : `
          <button class="btn btn-gold btn-full" id="btn-open-gmail">Đăng nhập bằng Gmail</button>
          ${state.showGmailForm ? `
            <form id="gmail-form" style="display:flex;flex-direction:column;gap:8px">
              <input type="email" id="gmail-email" placeholder="tenban@gmail.com" required />
              <input type="text" id="gmail-name" placeholder="Tên thuyền trưởng hiển thị" />
              <button type="submit" class="btn btn-teal btn-full">Xác nhận đăng nhập</button>
            </form>
          ` : ''}
        `}
        <button class="btn btn-ghost btn-full" id="btn-guest">Chơi ngay (Tài khoản Khách)</button>
      </div>
    </div>
  `;
}

function renderRail() {
  const { profile } = state.account;
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/characters/anim_admiral.gif');
  const unreadMail = getUnreadMailCount();
  const inviteCount = state.friends.incoming?.length || 0;
  return `
    <aside class="rail ${state.sidebarExpanded ? 'expanded' : ''}">
      <div class="rail-logo" id="rail-home" title="Nền tảng Game Hub (Noel Edition)">
        <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="52" height="52" alt="Game Hub Logo" />
        ${state.sidebarExpanded ? `<span class="rail-brand-text">Loạn Biển</span>` : ''}
      </div>
      <nav class="rail-nav">
        <button class="rail-btn ${state.nav === 'play' && !state.room ? 'active' : ''}" data-nav="play">${ICONS.play}<span>Chơi</span></button>
        <button class="rail-btn ${state.nav === 'guide' ? 'active' : ''}" data-nav="guide">${ICONS.guide}<span>Hướng dẫn</span></button>
        <button class="rail-btn ${state.nav === 'daily' ? 'active' : ''}" data-nav="daily">${ICONS.daily}<span>Daily</span></button>
        <button class="rail-btn ${state.nav === 'rank' ? 'active' : ''}" data-nav="rank">${ICONS.rank}<span>Xếp hạng</span></button>
        <button class="rail-btn ${state.nav === 'friends' ? 'active' : ''}" data-nav="friends">${ICONS.users}<span>Kết bạn</span></button>
        <button class="rail-btn ${state.nav === 'profile' ? 'active' : ''}" data-nav="profile">${ICONS.user}<span>Cá nhân</span></button>
      </nav>
      <div class="rail-bottom">
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'friends' ? 'active' : ''}" data-dock="friends" title="Bạn bè & lời mời">
          ${ICONS.people}
          ${inviteCount > 0 ? `<span class="rail-badge">${inviteCount}</span>` : ''}
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'inbox' ? 'active' : ''}" data-dock="inbox" title="Hòm thư">
          ${ICONS.bell}
          ${unreadMail > 0 ? `<span class="rail-badge">${unreadMail}</span>` : ''}
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'menu' ? 'active' : ''}" data-dock="menu" title="Cài đặt & tài khoản">
          ${ICONS.gear}
        </button>
        <div class="rail-avatar" data-nav="profile" title="${esc(profile.displayName)}">
          <img class="pixel-sprite" src="${avSrc}" width="34" height="34" alt="avatar" />
        </div>
      </div>
    </aside>
  `;
}

function renderDockPopovers() {
  if (!state.dockPanel) return '';

  if (state.dockPanel === 'friends') {
    const q = state.friendSearch.trim().toLowerCase();
    const friendsList = (state.friends.friends || []).filter((f) =>
      !q || (f.displayName || f.username || '').toLowerCase().includes(q)
    );
    const incomingList = state.friends.incoming || [];
    return `
      <div class="dock-popover friends-pop" id="dock-popover">
        <div class="pop-tabs">
          <button type="button" class="pop-tab ${state.friendsTab === 'friends' ? 'active' : ''}" data-ftab="friends">Bạn bè</button>
          <button type="button" class="pop-tab ${state.friendsTab === 'groups' ? 'active' : ''}" data-ftab="groups">Nhóm</button>
          <button type="button" class="pop-tab ${state.friendsTab === 'invites' ? 'active' : ''}" data-ftab="invites">Lời mời${incomingList.length ? ` (${incomingList.length})` : ''}</button>
          <button type="button" class="pop-close" data-dock-close title="Đóng">${ICONS.close}</button>
        </div>
        <div class="pop-body">
          <input class="pop-search" id="pop-friend-search" placeholder="Tìm bạn bè" value="${state.friendSearch.replace(/"/g, '&quot;')}" />
          ${state.friendsTab === 'friends' ? (
            friendsList.length === 0
              ? `<div class="pop-empty"><b>Chưa có bạn bè nào</b><span>Chỉ hiển thị bạn bè thật từ Backend. Vào mục Kết bạn để thêm bạn mới.</span><button type="button" class="btn btn-gold btn-sm" id="pop-goto-friends">Tìm & kết bạn</button></div>`
              : friendsList.map((f) => `
                <div class="pop-row">
                  <div class="pop-av">
                    <img class="${isCustomAvatar(f.avatarId) ? 'is-custom-av' : 'pixel-sprite'}" src="${resolveAvatarSrc(f.avatarId, '/assets/characters/anim_officer.gif')}" width="34" height="34" alt="" />
                  </div>
                  <div class="pop-row-meta">
                    <div class="pop-row-name">${esc(f.displayName || f.username)}</div>
                    <div class="pop-row-sub">@${esc(f.username)}</div>
                  </div>
                  <button type="button" class="btn btn-gold btn-sm" data-toast="Tính năng mời nhanh vào phòng đang hoàn thiện">Mời</button>
                </div>
              `).join('')
          ) : state.friendsTab === 'groups' ? `
            <div class="pop-empty"><b>Chưa có nhóm chat</b><span>Tính năng nhóm bạn bè sẽ đồng bộ trực tiếp từ Backend ở bản tiếp theo.</span></div>
          ` : (
            incomingList.length === 0
              ? `<div class="pop-empty"><b>Không có lời mời mới</b><span>Khi có người gửi lời mời kết bạn hoặc mời vào phòng, thông báo sẽ hiện tại đây.</span></div>`
              : incomingList.map((inv) => `
                <div class="pop-row">
                  <div class="pop-av">
                    <img class="pixel-sprite" src="/assets/characters/anim_corsair.gif" width="34" height="34" alt="" />
                  </div>
                  <div class="pop-row-meta">
                    <div class="pop-row-name">${esc(inv.fromName || inv.username || 'Người chơi')}</div>
                    <div class="pop-row-sub">Lời mời kết bạn</div>
                  </div>
                  <button type="button" class="btn btn-teal btn-sm" data-nav="friends">Xem</button>
                </div>
              `).join('')
          )}
        </div>
      </div>
    `;
  }

  if (state.dockPanel === 'inbox') {
    const unreadCount = getUnreadMailCount();
    const list = SYSTEM_INBOX.filter((m) => state.inboxFilter === 'all' || !state.readMailIds.includes(m.id));
    const pinned = list.filter((m) => m.pinned);
    const today = list.filter((m) => !m.pinned);
    const renderMail = (m) => {
      const isRead = state.readMailIds.includes(m.id);
      return `
        <button type="button" class="mail-item ${m.pinned ? 'pinned' : ''} ${isRead ? 'read' : 'unread'}" data-mail-id="${m.id}">
          <div class="mail-ico ${m.icon === 'calendar' ? 'gold' : 'teal'}">
            ${m.icon === 'calendar' ? ICONS.daily : ICONS.sliders}
          </div>
          <div class="mail-meta">
            <div class="mail-top">
              <span class="mail-title">${m.title}</span>
              <span class="mail-time">${m.time}</span>
            </div>
            <div class="mail-preview">${m.preview}</div>
          </div>
        </button>
      `;
    };
    return `
      <div class="dock-popover inbox-pop" id="dock-popover">
        <div class="pop-head">
          <h3>Hòm thư</h3>
          <div class="pop-head-right">
            <button type="button" class="pop-filter-btn" id="inbox-filter-btn">
              ${state.inboxFilter === 'all' ? 'Tất cả' : 'Chưa đọc'} ▾
            </button>
            <button type="button" class="pop-close" data-dock-close title="Đóng">${ICONS.close}</button>
          </div>
        </div>
        <div class="pop-body">
          ${list.length === 0 ? `<div class="pop-empty"><b>Không có thư chưa đọc</b><span>Bạn đã xem toàn bộ thông báo hệ thống.</span></div>` : `
            ${pinned.map(renderMail).join('')}
            ${today.length ? `<div class="mail-group-lbl">Hôm nay</div>${today.map(renderMail).join('')}` : ''}
          `}
        </div>
        <div class="pop-foot">
          <span>${unreadCount} thư chưa đọc</span>
          <button type="button" class="btn-read-all" id="btn-read-all" ${unreadCount === 0 ? 'disabled' : ''}>${ICONS.check} Đọc hết</button>
        </div>
      </div>
    `;
  }

  if (state.dockPanel === 'menu') {
    return `
      <div class="dock-popover menu-pop" id="dock-popover">
        <button type="button" class="menu-item" id="menu-open-settings">${ICONS.gear}<span>Cài đặt chung</span></button>
        <button type="button" class="menu-item" id="menu-toggle-sidebar">${ICONS.expand}<span>${state.sidebarExpanded ? 'Thu gọn sidebar' : 'Mở rộng sidebar'}</span></button>
        <button type="button" class="menu-item danger" id="menu-logout">${ICONS.logout}<span>Đăng xuất</span></button>
      </div>
    `;
  }
  return '';
}

function renderLobbyDrawer() {
  if (!state.lobbyDrawerOpen) return '';
  const { profile, user } = state.account;
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/characters/anim_admiral.gif');
  const items = [
    { id: 'play', label: 'Chơi', icon: ICONS.play },
    { id: 'guide', label: 'Hướng dẫn', icon: ICONS.guide },
    { id: 'daily', label: 'Daily', icon: ICONS.daily },
    { id: 'rank', label: 'Bảng xếp hạng', icon: ICONS.rank },
    { id: 'friends', label: 'Kết bạn', icon: ICONS.users },
    { id: 'profile', label: 'Trang cá nhân', icon: ICONS.user },
  ];
  return `
    <div class="drawer-backdrop" id="drawer-backdrop">
      <aside class="lobby-drawer" id="lobby-drawer">
        <div class="drawer-head">
          <button type="button" class="drawer-close" id="btn-drawer-close" title="Đóng">${ICONS.close}</button>
          <div class="lobby-brand">
            <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="32" height="32" alt="Loạn Biển" />
            <span>Loạn<b>Biển</b></span>
          </div>
        </div>
        <div class="drawer-garland" aria-hidden="true">
          ${['#ff5d64','#ffe07c','#42d18a','#7cc8ff','#ff5d64','#ffe07c','#42d18a','#7cc8ff']
            .map((c, i) => `<span class="garland-bulb" style="background:${c};box-shadow:0 0 8px ${c};animation-delay:${i * 0.16}s"></span>`).join('')}
        </div>
        <nav class="drawer-nav">
          ${items.map((it) => `
            <button type="button" class="drawer-item ${state.nav === it.id ? 'active' : ''}" data-drawer-nav="${it.id}">
              ${it.icon}<span>${it.label}</span>
            </button>
          `).join('')}
          <button type="button" class="drawer-item donate" data-toast="Tính năng Ủng hộ dự án sẽ mở sớm!">
            ${ICONS.daily}<span>Ủng hộ</span>
          </button>
        </nav>
        <div class="drawer-footer">
          <div class="drawer-socials">
            <button type="button" class="drawer-soc-btn" data-toast="Kênh Discord sắp mở" title="Discord">D</button>
            <button type="button" class="drawer-soc-btn" data-toast="Nhóm Messenger sắp mở" title="Messenger">M</button>
            <button type="button" class="drawer-soc-btn" data-toast="Fanpage Facebook sắp mở" title="Facebook">f</button>
          </div>
          <button type="button" class="drawer-app-btn" data-toast="Hỗ trợ Web, iOS & Android (sắp ra mắt)">
            ${ICONS.phone}<b>Tải app</b>
          </button>
          <button type="button" class="drawer-user-card" data-drawer-nav="profile">
            <div class="drawer-user-av">
              <img class="pixel-sprite" src="${avSrc}" width="34" height="34" alt="" />
            </div>
            <div class="drawer-user-meta">
              <div class="drawer-user-name">${esc(profile.displayName)}</div>
              <div class="drawer-user-handle">@${esc(user.username)}</div>
            </div>
          </button>
        </div>
      </aside>
    </div>
  `;
}

function renderSettingsModal() {
  if (!state.settingsModalOpen) return '';
  return `
    <div class="modal-bg" id="settings-modal-bg">
      <div class="settings-modal" id="settings-modal">
        <div class="settings-head">
          <h2>CÀI ĐẶT</h2>
          <button type="button" class="pop-close" id="btn-settings-x" title="Đóng">${ICONS.close}</button>
        </div>
        <div class="settings-row">
          <div class="settings-label">Nhận mời vào phòng</div>
          <select id="set-invite-pref" class="settings-select">
            <option value="everyone" ${state.invitePref === 'everyone' ? 'selected' : ''}>Mọi người</option>
            <option value="friends" ${state.invitePref === 'friends' ? 'selected' : ''}>Chỉ bạn bè</option>
            <option value="none" ${state.invitePref === 'none' ? 'selected' : ''}>Tắt lời mời</option>
          </select>
        </div>
        <div class="settings-sec-title">THÔNG BÁO</div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Thông báo trên trình duyệt</div>
            <div class="settings-desc">Thư mới, tin nhắn, lời mời kết bạn và vào phòng</div>
          </div>
          <button type="button" class="btn btn-indigo btn-sm" id="btn-enable-notif">${state.browserNotif === 'granted' ? 'Đã bật' : 'Bật'}</button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Tuyết rơi</div>
            <div class="settings-desc">Tuyết Giáng Sinh trên sảnh, tự tắt trong phòng chơi</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="tg-snow" ${state.snowEnabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="settings-links">
          <button type="button" class="settings-link" data-toast="Chính sách quyền riêng tư đang được soạn thảo">Chính sách quyền riêng tư</button>
          <button type="button" class="settings-link" data-toast="Điều khoản sử dụng đang được soạn thảo">Điều khoản sử dụng</button>
        </div>
        <button type="button" class="btn btn-ghost btn-full" id="btn-settings-close">Đóng</button>
      </div>
    </div>
  `;
}

const GAME_ICON_MAP = {
  loan_bien: '/assets/games/loan_bien_logo.png',
  ma_soi: '/assets/games/ma_soi.png',
  dao_chinh: '/assets/games/dao_chinh.png',
  bai_thu: '/assets/games/bai_thu.png',
  meo_no: '/assets/games/meo_no.png',
  co_ty_phu: '/assets/games/co_ty_phu.png',
  noi_tu: '/assets/games/noi_tu.png',
  hoa_thanh: '/assets/games/hoa_thanh.png',
  ban_tau: '/assets/games/ban_tau.png',
};

function gameIconHtml(g) {
  const src = GAME_ICON_MAP[g.id];
  if (src) return `<img class="pixel-sprite" src="${src}" width="64" height="64" alt="${g.name}" />`;
  if (g.category === 'hidden_role') return ICONS.user;
  if (g.category === 'card') return ICONS.play;
  if (g.category === 'board') return ICONS.guide;
  if (g.category === 'party') return ICONS.rank;
  return ICONS.compass;
}

function renderCatalogTile(g) {
  const badge = g.isPlayable
    ? `<span class="tile-badge hot">HOT</span>`
    : '';
  const attrs = g.isPlayable
    ? `data-launch-game="${g.id}"`
    : `data-toast="${g.name} — Sắp ra mắt!"`;
  return `
    <button type="button" class="game-tile ${g.isPlayable ? 'playable' : 'soon'}" style="--accent:${g.accentColor || '#efb948'}" ${attrs} title="${g.tagline}">
      <div class="game-tile-box">
        ${badge}
        ${gameIconHtml(g)}
      </div>
      <div class="game-tile-name">${g.name}</div>
      <div class="game-tile-meta">${g.minPlayers}–${g.maxPlayers} người</div>
    </button>
  `;
}

function renderCatalogSection() {
  const cats = [
    { id: 'all', label: 'Tất cả', dot: '#f2646d' },
    { id: 'hidden_role', label: 'Ẩn vai', dot: '#f2646d' },
    { id: 'card', label: 'Game bài', dot: '#efb948' },
    { id: 'board', label: 'Board game', dot: '#4cc989' },
    { id: 'party', label: 'Tiệc vui', dot: '#5ec7f2' },
    { id: 'classic', label: 'Cổ điển', dot: '#b388ff' },
  ];
  const groups = cats
    .filter((c) => c.id !== 'all' && (state.catalogCat === 'all' || state.catalogCat === c.id))
    .map((c) => ({ ...c, items: state.games.filter((g) => g.category === c.id) }))
    .filter((grp) => grp.items.length > 0);
  const totalShown = groups.reduce((s, grp) => s + grp.items.length, 0);

  return `
    <section class="catalog-section">
      <div class="catalog-head">
        <h2>Khám phá trò chơi (${totalShown})</h2>
        <div class="cat-pills">
          ${cats.map((c) => `<button class="cat-pill ${state.catalogCat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>`).join('')}
        </div>
      </div>
      ${groups.map((grp) => `
        <div class="cat-group">
          <div class="cat-group-head">
            <span class="cat-dot" style="background:${grp.dot}"></span>
            <span class="cat-group-title">${grp.label}</span>
            <span class="cat-group-count">${grp.items.length}</span>
            <span class="cat-group-line"></span>
          </div>
          <div class="tile-grid">
            ${grp.items.map(renderCatalogTile).join('')}
          </div>
        </div>
      `).join('')}
    </section>
  `;
}

function renderPlayHome() {
  const waiting = state.liveRooms.filter((r) => r.status === 'waiting' && !r.isPrivate && (state.gameFilter === 'all' || r.gameId === state.gameFilter));
  const playing = state.liveRooms.filter((r) => r.status === 'playing' && (state.gameFilter === 'all' || r.gameId === state.gameFilter));
  const shown = state.boardTab === 'waiting' ? waiting : playing;

  return `
    <div class="hero-wrap">
      <div class="xmas-pill">Giáng Sinh An Lành • Phiên Bản Đặc Biệt</div>
      <h1 class="hero-headline"><span>Loạn Biển</span> mùa Giáng Sinh</h1>

      <div class="ranked-banner" id="btn-create-public">
        <div class="ranked-left">
          <div style="width:26px;height:26px">${ICONS.target}</div>
          <div>
            <h3>Tạo phòng Loạn Biển</h3>
            <p>Ghép người chơi thật hoặc thêm Bot AI</p>
          </div>
        </div>
        <div class="ranked-cast">
          <img class="pixel-sprite" src="/assets/characters/anim_admiral.gif" width="34" height="34" alt="admiral" />
          <img class="pixel-sprite" src="/assets/characters/anim_officer.gif" width="34" height="34" alt="officer" />
          <img class="pixel-sprite" src="/assets/characters/anim_pirate.gif" width="34" height="34" alt="pirate" />
          <img class="pixel-sprite" src="/assets/characters/anim_corsair.gif" width="34" height="34" alt="corsair" />
          <span style="font-size:18px;font-weight:900;margin-left:6px">→</span>
        </div>
      </div>

      <div class="code-bar">
        <input id="join-code-input" placeholder="Mã phòng (6 ký tự)" maxlength="6" style="text-transform:uppercase" />
        <button id="btn-join-code">Vào</button>
      </div>

      <div class="comm-label">Cộng đồng Loạn Biển</div>
      <div class="comm-row">
        <button class="comm-btn" style="background:#5865f2" data-toast="Kênh Discord sắp mở">Discord</button>
        <button class="comm-btn" style="background:linear-gradient(90deg,#9b51e0,#f25c94)" data-toast="Nhóm Messenger sắp mở">Messenger</button>
        <button class="comm-btn" style="background:#1877f2" data-toast="Group cộng đồng sắp mở">Group</button>
        <button class="comm-btn" style="background:#0f5cc0" data-toast="Fanpage chính thức sắp mở">Fanpage</button>
      </div>

      <div class="app-strip">
        <div class="app-strip-left">
          <div class="app-strip-icon">
            <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="32" height="32" alt="Loạn Biển" />
          </div>
          <div>
            <div class="app-strip-title">Tải app <span>Loạn Biển</span></div>
            <div class="app-strip-sub">Đồng bộ tài khoản trên Web, iOS & Android</div>
          </div>
        </div>
        <div class="app-strip-badges">
          <button type="button" class="store-chip web" data-toast="Bạn đang chơi trực tiếp trên Web!">
            ${ICONS.globe}
            <span>Web</span>
          </button>
          <button type="button" class="store-chip" data-toast="Ứng dụng iOS (App Store) sắp ra mắt!">
            ${ICONS.apple}
            <span>iOS</span>
          </button>
          <button type="button" class="store-chip" data-toast="Ứng dụng Android (Google Play) sắp ra mắt!">
            ${ICONS.android}
            <span>Android</span>
          </button>
        </div>
      </div>
    </div>

    <section class="rooms-board">
      <div class="board-top">
        <div class="tabs">
          <div class="tab ${state.boardTab === 'waiting' ? 'active' : ''}" data-btab="waiting">Phòng chờ (${waiting.length})</div>
          <div class="tab ${state.boardTab === 'playing' ? 'active' : ''}" data-btab="playing"><span class="live-dot"></span>Đang diễn ra (${playing.length})</div>
        </div>
        <div class="board-actions">
          <div class="custom-select ${state.filterMenuOpen ? 'open' : ''}" id="game-filter-wrap">
            <button type="button" class="custom-select-btn" id="game-filter-btn">
              <span class="cs-label">
                ${state.gameFilter === 'all'
                  ? `<span class="cs-dot" style="background:var(--gold)"></span>Tất cả game`
                  : (() => {
                      const fg = state.games.find((g) => g.id === state.gameFilter);
                      return `<span class="cs-dot" style="background:${fg?.accentColor || 'var(--gold)'}"></span>${fg?.name || 'Game'}`;
                    })()}
              </span>
              <span class="cs-chev">${ICONS.chevron}</span>
            </button>
            ${state.filterMenuOpen ? `
              <div class="custom-select-menu">
                <button type="button" class="cs-item ${state.gameFilter === 'all' ? 'active' : ''}" data-gfilter="all">
                  <span class="cs-dot" style="background:var(--gold)"></span>
                  <span class="cs-name">Tất cả game</span>
                  ${state.gameFilter === 'all' ? '<span class="cs-check">✓</span>' : ''}
                </button>
                ${state.games.map((g) => `
                  <button type="button" class="cs-item ${state.gameFilter === g.id ? 'active' : ''}" data-gfilter="${g.id}">
                    ${g.id === 'loan_bien'
                      ? `<img class="pixel-sprite cs-mini" src="/assets/games/loan_bien_logo.png" width="18" height="18" alt="" />`
                      : `<span class="cs-dot" style="background:${g.accentColor || '#98bac0'}"></span>`}
                    <span class="cs-name">${g.name}</span>
                    ${g.isPlayable ? '<span class="cs-hot">HOT</span>' : ''}
                    ${state.gameFilter === g.id ? '<span class="cs-check">✓</span>' : ''}
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <button class="btn btn-gold btn-sm" id="btn-create-private">+ Phòng riêng</button>
        </div>
      </div>

      <div class="rooms-grid">
        ${shown.length === 0 ? `
          <div class="empty-state">
            <h4>${state.boardTab === 'waiting' ? 'Chưa có phòng chờ công khai' : 'Chưa có trận đang diễn ra'}</h4>
            <p>Chỉ hiển thị phòng thật từ Backend (0 dữ liệu giả). Bấm nút bên dưới để mở phòng ngay!</p>
            <button class="btn btn-gold btn-sm" id="btn-empty-create">Tạo phòng mở</button>
          </div>
        ` : shown.map((r) => `
          <div class="room-tile">
            <img class="pixel-sprite" src="/assets/games/loan_bien_logo.png" width="38" height="38" alt="Loạn Biển" />
            <div class="meta">
              <div class="t">Loạn Biển <span class="pill">${r.code}</span></div>
              <div class="s">${esc(r.hostName)}</div>
            </div>
            <span style="font-size:12px;color:var(--muted);font-weight:700">${r.playerCount}/${r.maxPlayers}</span>
            <button class="btn ${r.status === 'playing' ? 'btn-ghost' : 'btn-indigo'} btn-sm" data-join="${r.code}">${r.status === 'playing' ? 'Xem' : 'Vào'}</button>
          </div>
        `).join('')}
      </div>
    </section>

    ${renderCatalogSection()}

    <div class="status-footer">
      <span class="ws-dot ${state.wsConnected ? 'on' : ''}"></span>
      <span>${state.wsConnected ? 'Kết nối real-time ổn định' : 'Đang kết nối lại...'} · ${state.games.length} game đã đăng ký · @${esc(state.account.user.username)}</span>
    </div>
  `;
}

function renderWaitingRoom() {
  const r = state.room;
  const isHost = r.hostId === r.youId;
  const maxP = r.enabledExpansions.includes('dodge_city') ? 8 : 7;
  const empties = Math.max(0, maxP - r.players.length);
  const specCount = r.spectators?.length || 0;
  const unreadMail = getUnreadMailCount();
  const inviteCount = state.friends.incoming?.length || 0;
  const roomMsgs = r.chatMessages || [];
  const worldMsgs = state.worldChat || [];
  const activeMsgs = state.lobbyChatTab === 'room' ? roomMsgs : worldMsgs;
  const seatSprites = [
    '/assets/characters/anim_admiral.gif',
    '/assets/characters/anim_officer.gif',
    '/assets/characters/anim_pirate.gif',
    '/assets/characters/anim_corsair.gif',
  ];

  return `
    <div class="pirate-lobby-scene">
      <header class="lobby-topbar">
        <div class="lobby-topbar-left">
          <button type="button" class="lobby-top-btn" id="btn-lobby-menu" title="Mở thanh điều hướng">
            ${ICONS.menu}
          </button>
          <button type="button" class="lobby-brand" id="btn-lobby-home" title="Về sảnh chính">
            <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="32" height="32" alt="Loạn Biển" />
            <span>Loạn<b>Biển</b></span>
          </button>
        </div>
        <div class="lobby-topbar-right">
          <button type="button" class="lobby-top-btn ${state.dockPanel === 'friends' ? 'active' : ''}" data-dock="friends" title="Bạn bè & lời mời">
            ${ICONS.people}
            ${inviteCount > 0 ? `<span class="rail-badge">${inviteCount}</span>` : ''}
          </button>
          <button type="button" class="lobby-top-btn ${state.dockPanel === 'inbox' ? 'active' : ''}" data-dock="inbox" title="Hòm thư">
            ${ICONS.bell}
            ${unreadMail > 0 ? `<span class="rail-badge">${unreadMail}</span>` : ''}
          </button>
          <button type="button" class="lobby-top-btn ${state.dockPanel === 'menu' ? 'active' : ''}" data-dock="menu" title="Tùy chọn & Cài đặt">
            ${ICONS.more}
          </button>
        </div>
      </header>
      <div class="garland-lights lobby-garland" aria-hidden="true">
        ${['#ff5d64','#ffe07c','#42d18a','#7cc8ff','#ff5d64','#ffe07c','#42d18a','#7cc8ff','#ff5d64','#ffe07c','#42d18a','#7cc8ff','#ff5d64','#ffe07c','#42d18a','#7cc8ff']
          .map((c, i) => `<span class="garland-bulb" style="background:${c};box-shadow:0 0 9px ${c};animation-delay:${i * 0.14}s"></span>`).join('')}
      </div>

      <div class="pirate-bg-compass" aria-hidden="true">
        <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.2">
          <circle cx="120" cy="120" r="106" stroke-dasharray="4 6"/>
          <circle cx="120" cy="120" r="88"/>
          <circle cx="120" cy="120" r="18"/>
          <polygon points="120,10 132,108 120,120 108,108" fill="currentColor" opacity="0.22"/>
          <polygon points="120,230 132,132 120,120 108,132" fill="currentColor" opacity="0.14"/>
          <polygon points="10,120 108,108 120,120 108,132" fill="currentColor" opacity="0.14"/>
          <polygon points="230,120 132,108 120,120 132,132" fill="currentColor" opacity="0.14"/>
          <polygon points="44,44 114,106 120,120 106,114" fill="currentColor" opacity="0.09"/>
          <polygon points="196,44 134,114 120,120 126,106" fill="currentColor" opacity="0.09"/>
          <polygon points="44,196 106,126 120,120 114,134" fill="currentColor" opacity="0.09"/>
          <polygon points="196,196 126,134 120,120 134,114" fill="currentColor" opacity="0.09"/>
        </svg>
      </div>
      <div class="pirate-waves" aria-hidden="true">
        <div class="wave-layer wave-back"></div>
        <div class="wave-layer wave-front"></div>
      </div>

      <div class="pirate-center-stack">
        <div class="pirate-room-card">
          <div class="pirate-card-head">
            <div class="pirate-card-title">
              <img class="pixel-sprite" src="/assets/games/loan_bien_logo.png" width="22" height="22" alt="" />
              ${isHost
                ? `<button type="button" class="pirate-privacy-btn" id="btn-toggle-privacy" title="Nhấn để đổi Công khai / Riêng tư">Phòng ${r.roomSettings?.isPrivate ? 'riêng tư' : 'công khai'}</button>`
                : `<span>Phòng ${r.roomSettings?.isPrivate ? 'riêng tư' : 'công khai'}</span>`}
            </div>
            <div class="pirate-card-meta">
              ${isHost ? `<button type="button" class="pirate-invite-btn" id="btn-add-bot">+ Bot AI</button>` : ''}
              <span class="pirate-count">${r.players.length}/${maxP}</span>
            </div>
          </div>

          <div class="pirate-seat-list">
            ${r.players.map((p) => {
              const avSrc = resolveAvatarSrc(p.avatarId, p.isBot ? '/assets/characters/anim_pirate.gif' : '/assets/characters/anim_admiral.gif');
              const bubble = r.chatBubbles?.[p.id];
              return `
              <div class="pirate-seat ${p.id === r.hostId ? 'host' : ''}">
                <div class="pirate-seat-left">
                  <div class="pirate-seat-av">
                    <img class="pixel-sprite" src="${avSrc}" width="30" height="30" alt="" />
                    ${bubble ? `<div class="avatar-chat-bubble">${esc(bubble.text)}</div>` : ''}
                  </div>
                  <div class="pirate-seat-info">
                    <div class="pirate-seat-name">${esc(p.name)} ${p.isBot ? '<span class="pill muted">Bot</span>' : ''}</div>
                    <div class="pirate-seat-sub">${p.id === r.hostId ? 'Thuyền trưởng chủ phòng' : (p.ready ? 'Sẵn sàng ra khơi' : 'Đang chờ')}</div>
                  </div>
                </div>
                ${p.id === r.hostId
                  ? `<span class="pirate-host-key" title="Chủ phòng"><img class="pixel-sprite" src="/assets/icons/host_key.png" width="32" height="32" alt="Chủ phòng" /></span>`
                  : `<div class="pirate-seat-actions">
                      <span class="pill teal">${p.ready ? 'Sẵn sàng' : 'Chờ'}</span>
                      ${isHost ? `<button type="button" class="pirate-kick-btn" data-remove-bot="${p.id}" title="${p.isBot ? 'Đuổi Bot' : 'Mời rời phòng'}">${ICONS.close}</button>` : ''}
                    </div>`}
              </div>
              `;
            }).join('')}
            ${Array.from({ length: empties }).map(() => `
              <div class="pirate-seat empty">
                <div class="pirate-seat-empty-box"></div>
                <span>Chỗ trống</span>
              </div>
            `).join('')}
          </div>

          <div class="pirate-card-foot">
            <div class="pirate-code-wrap">
              <span class="pirate-code-lbl">MÃ</span>
              <button type="button" class="pirate-code-chip" id="btn-copy-code" title="Nhấn để sao chép mã phòng">
                <b>${r.roomCode}</b>
                ${ICONS.link}
              </button>
              ${r.players.length < 2 && state.inviteTipVisible ? `<button type="button" class="pirate-invite-tip" id="btn-dismiss-invite-tip" title="Nhấn để ẩn">Gửi mã mời bạn bè</button>` : ''}
            </div>
            ${isHost
              ? `<button type="button" class="btn btn-gold pirate-start-btn" id="btn-start-game">Bắt đầu</button>`
              : `<button type="button" class="btn ${r.players.find((x) => x.id === r.youId)?.ready ? 'btn-ghost' : 'btn-teal'} pirate-start-btn" id="btn-toggle-ready">${r.players.find((x) => x.id === r.youId)?.ready ? 'Hủy sẵn sàng' : 'Sẵn sàng'}</button>`}
          </div>
        </div>

        <button type="button" class="pirate-exp-toggle" id="btn-toggle-exp-panel">
          <span style="display:inline-flex;align-items:center;gap:7px">${ICONS.chest} Gói mở rộng (${r.enabledExpansions.length}/11)</span>
          <span>${state.lobbyExpOpen ? '▴' : '▾'}</span>
        </button>
        ${state.lobbyExpOpen ? `
          <div class="pirate-exp-drawer">
            <div class="exp-grid">
              ${state.expansions.map((ex) => `<button type="button" class="exp-chip ${r.enabledExpansions.includes(ex.id) ? 'on' : ''}" ${!isHost || ex.required ? 'disabled' : ''} data-toggle-exp="${ex.id}">${ex.nameVi}</button>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      ${state.lobbyChatOpen ? `
        <aside class="lobby-chat-panel">
          <div class="chat-sheet-handle" id="btn-sheet-handle" title="Thu gọn khung chat"><span></span></div>
          <div class="lobby-chat-tabs">
            <button type="button" class="lobby-chat-tab ${state.lobbyChatTab === 'room' ? 'active' : ''}" data-lctab="room">
              ${ICONS.chat}<span>Phòng</span>
            </button>
            <button type="button" class="lobby-chat-tab ${state.lobbyChatTab === 'world' ? 'active' : ''}" data-lctab="world">
              ${ICONS.users}<span>Thế giới</span>
            </button>
            <button type="button" class="lobby-chat-min" id="btn-min-chat" title="Thu gọn chat">▾</button>
          </div>
          <div class="lobby-chat-body" id="lobby-chat-body">
            ${activeMsgs.length === 0
              ? `<div class="lobby-chat-empty">
                  <div class="chat-empty-card">
                    <div class="chat-empty-badge">
                      <img class="pixel-sprite" src="/assets/brand/platform_mascot_dice_xmas.gif" width="44" height="44" alt="Mascot" />
                    </div>
                    <b>${state.lobbyChatTab === 'room' ? 'Chưa có tin nhắn' : 'Kênh thế giới yên ắng'}</b>
                    <span>Gửi lời chào đến thủy thủ đoàn nhé!</span>
                    <div class="chat-quick-row">
                      ${['Chào cả nhà! ⚓', 'Sẵn sàng! 🔥', 'Vào chơi nào!'].map((txt) => `<button type="button" class="chat-quick-chip" data-qchat="${txt}">${txt}</button>`).join('')}
                    </div>
                  </div>
                </div>`
              : activeMsgs.map((m) => {
                  const isSys = (m.displayName || m.name) === 'Hệ thống';
                  return isSys
                    ? `<div class="lobby-chat-sys">${ICONS.anchor} ${esc(m.text)}</div>`
                    : `<div class="lobby-chat-msg"><b>${esc(m.displayName || m.name || 'Thuyền trưởng')}</b><span>${esc(m.text)}</span></div>`;
                }).join('')}
          </div>
          ${state.lobbyEmojiOpen ? `
            <div class="chat-emoji-tray">
              ${['⚓','🏴‍☠️','⚔️','💣','🧭','🎄','❄️','🔥','😂','👍','😎','🤝'].map((em) => `<button type="button" class="chat-em-btn" data-em="${em}">${em}</button>`).join('')}
            </div>
          ` : ''}
          <form id="lobby-chat-form" class="lobby-chat-form">
            <div class="chat-input-wrap">
              <input id="lobby-chat-input" placeholder="${state.lobbyChatTab === 'room' ? 'Nhắn cho phòng...' : 'Nhắn thế giới...'}" maxlength="240" autocomplete="off" />
              <button type="button" class="chat-em-toggle" id="btn-emoji-toggle" title="Biểu tượng cảm xúc">${ICONS.smile}</button>
            </div>
            <button type="submit" class="btn btn-gold chat-send-btn">Gửi</button>
          </form>
        </aside>
      ` : ''}

      <div class="lobby-bottom-bar">
        <div class="lobby-bottom-spacer"></div>
        <button type="button" class="btn btn-danger lobby-leave-btn" id="btn-leave-room">Rời phòng</button>
        <div class="lobby-bottom-tools">
          <button type="button" class="lobby-spec-pill" data-lbpop="players" title="Người xem">
            ${ICONS.eye}
            <span>${specCount}</span>
          </button>

          <button type="button" class="lobby-px-btn ${state.voiceMuted ? 'muted' : 'active'}" id="btn-tool-voice" title="${state.voiceMuted ? 'Bật tai nghe / mic' : 'Tắt tai nghe / mic'}">
            ${state.voiceMuted ? ICONS.hpOff : ICONS.hpOn}
          </button>

          <button type="button" class="lobby-px-btn ${state.lobbyBottomPop === 'players' ? 'active' : ''}" data-lbpop="players" title="Người chơi & Người xem">
            ${ICONS.people}
          </button>

          <button type="button" class="lobby-px-btn ${state.lobbyBottomPop === 'guide' ? 'active' : ''}" data-lbpop="guide" title="Hướng dẫn Loạn Biển">
            ${ICONS.info}
          </button>

          <button type="button" class="lobby-px-btn ${state.lobbyBottomPop === 'settings' ? 'active' : ''}" data-lbpop="settings" title="Cài đặt phòng & Mở rộng">
            ${ICONS.gear}
          </button>

          <button type="button" class="lobby-px-btn chat-btn ${state.lobbyChatOpen ? 'active' : ''}" id="btn-tool-chat" title="Ẩn/hiện khung chat">
            ${ICONS.chat}
            ${!state.lobbyChatOpen && state.roomUnreadCount > 0 ? `<span class="rail-badge">${state.roomUnreadCount > 9 ? '9+' : state.roomUnreadCount}</span>` : ''}
          </button>
        </div>
      </div>

      ${renderLobbyBottomPop()}
    </div>
  `;
}

function renderLobbyBottomPop() {
  if (!state.lobbyBottomPop || !state.room) return '';
  const r = state.room;
  const isHost = r.hostId === r.youId;
  if (state.lobbyBottomPop === 'players') {
    return `
      <div class="lb-pop" id="lb-pop">
        <div class="pop-head">
          <h3>Người chơi (${r.players.length}) · Xem (${r.spectators?.length || 0})</h3>
          <button type="button" class="pop-close" data-lbpop-close>${ICONS.close}</button>
        </div>
        <div class="pop-body">
          ${r.players.map((p) => `
            <div class="pop-row">
              <div class="pop-av">
                <img class="${isCustomAvatar(p.avatarId) ? 'is-custom-av' : 'pixel-sprite'}" src="${resolveAvatarSrc(p.avatarId, p.isBot ? '/assets/characters/anim_pirate.gif' : '/assets/characters/anim_admiral.gif')}" width="32" height="32" alt="" />
              </div>
              <div class="pop-row-meta">
                <div class="pop-row-name" style="display:flex;align-items:center;gap:5px">${esc(p.name)} ${p.id === r.hostId ? ICONS.crown : ''}</div>
                <div class="pop-row-sub">${p.isBot ? 'Bot AI' : 'Người chơi'}</div>
              </div>
              <span class="pill teal">${p.ready ? 'Sẵn sàng' : 'Chờ'}</span>
            </div>
          `).join('')}
          ${(r.spectators || []).length ? `<div class="mail-group-lbl">Người xem</div>` + r.spectators.map((s) => `<div class="pop-row"><div class="pop-row-meta"><div class="pop-row-name">${esc(s.name || 'Khán giả')}</div></div></div>`).join('') : ''}
        </div>
      </div>
    `;
  }
  if (state.lobbyBottomPop === 'guide') {
    return `
      <div class="lb-pop lb-pop-wide" id="lb-pop">
        <div class="pop-head">
          <h3>Hướng dẫn Loạn Biển</h3>
          <button type="button" class="pop-close" data-lbpop-close>${ICONS.close}</button>
        </div>
        <div class="pop-body">
          <div class="guide-roles-row">
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/characters/anim_admiral.gif" width="38" height="38" alt="" /><b>Đô Đốc</b><span>Lộ mặt · Hơn 1 máu</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/characters/anim_officer.gif" width="38" height="38" alt="" /><b>Sĩ Quan</b><span>Bảo vệ Đô Đốc</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/characters/anim_pirate.gif" width="38" height="38" alt="" /><b>Hải Tặc</b><span>Hạ Đô Đốc</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/characters/anim_corsair.gif" width="38" height="38" alt="" /><b>Đánh Thuê</b><span>Sống cuối cùng</span></div>
          </div>
          <div class="pop-empty" style="text-align:left;align-items:flex-start;padding:12px">
            <b>Cơ chế nhanh</b>
            <span>• Mỗi lượt rút 2 lá, đánh Khai Hỏa (1 lần/lượt) và các lá hành động/trang bị.</span>
            <span>• Bị bắn có thể dùng Bẻ Lái để né. Cuối lượt bỏ bài dư bằng số máu hiện tại.</span>
          </div>
        </div>
      </div>
    `;
  }
  return `
    <div class="lb-pop" id="lb-pop">
      <div class="pop-head">
        <h3>Cài đặt & Mở rộng (${r.enabledExpansions.length}/11)</h3>
        <button type="button" class="pop-close" data-lbpop-close>${ICONS.close}</button>
      </div>
      <div class="pop-body">
        <div class="exp-grid">
          ${state.expansions.map((ex) => `<button type="button" class="exp-chip ${r.enabledExpansions.includes(ex.id) ? 'on' : ''}" ${!isHost || ex.required ? 'disabled' : ''} data-toggle-exp="${ex.id}">${ex.nameVi}</button>`).join('')}
        </div>
        <button type="button" class="btn btn-ghost btn-full" id="lb-open-global-settings">Mở cài đặt chung</button>
      </div>
    </div>
  `;
}

function playHubFoley(kind = 'card') {
  if (state.soundOn === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    window._hubAudio = window._hubAudio || new AudioCtx();
    const ctx = window._hubAudio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === 'card') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now); osc.stop(now + 0.07);
    } else if (kind === 'cannon') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now); osc.stop(now + 0.25);
      navigator.vibrate?.(35);
    } else if (kind === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now); osc.stop(now + 0.19);
    }
  } catch {}
}

async function runHubSimulation(players = 6, matches = 30) {
  state.simOpen = true;
  state.simLoading = true;
  render();
  try {
    const res = await fetch(`/api/simulate?players=${players}&matches=${matches}`).then((r) => r.json());
    state.simReport = res.report || null;
  } catch (err) {
    state.simReport = { crashed: 1, invariantsPassed: false, issues: [{ type: 'NET_ERR', detail: String(err) }] };
  }
  state.simLoading = false;
  playHubFoley('chime');
  render();
}

function renderSimModal() {
  if (!state.simOpen) return '';
  const rep = state.simReport;
  return `
    <div class="modal-bg" id="sim-modal-bg">
      <div class="sim-modal-card" id="sim-modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 style="margin:0;color:#ffd866">🧪 Giả Lập Trận Đấu (Kiểm Thử Luật)</h3>
          <button class="btn btn-ghost btn-sm" id="btn-sim-close">Đóng</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
          ${[4, 5, 6, 7, 8].map((pc) => `<button class="btn ${rep?.playerCount === pc ? 'btn-gold' : 'btn-ghost'} btn-sm" data-sim-p="${pc}">${pc} tàu × 30 ván</button>`).join('')}
        </div>
        ${state.simLoading ? `<div style="padding:26px;text-align:center;color:#f3e0b5">Đang chạy mô phỏng 30 ván đấu tự động...</div>` : rep ? `
          <div class="sim-grid">
            <div class="sim-stat"><b>${rep.completed}/${rep.matchesRun}</b><span>Hoàn tất</span></div>
            <div class="sim-stat"><b style="color:${rep.crashed ? '#ff6b72' : '#52e59f'}">${rep.crashed}</b><span>Lỗi crash</span></div>
            <div class="sim-stat"><b style="color:${rep.invariantsPassed ? '#52e59f' : '#ff6b72'}">${rep.invariantsPassed ? 'ĐẠT' : 'LỖI'}</b><span>Luật bất biến</span></div>
            <div class="sim-stat"><b>${rep.avgRounds}</b><span>Vòng TB</span></div>
            <div class="sim-stat"><b>${rep.shuffles}</b><span>Lần xào bài</span></div>
            <div class="sim-stat"><b>${rep.totalChecks}</b><span>Lần xin quẻ</span></div>
          </div>
          <div style="font-size:11.5px;color:#e4dccb;margin-bottom:6px">
            Tỉ lệ thắng — Hải Quân: <b>${rep.winners?.law ?? 0}</b> · Hải Tặc: <b>${rep.winners?.bandit ?? 0}</b> · Đánh Thuê: <b>${rep.winners?.drifter ?? 0}</b> · Treo: <b>${rep.timedOut ?? 0}</b>
          </div>
          ${rep.issues?.length ? `<div style="background:rgba(200,52,52,0.2);border:1px solid #d94c4c;border-radius:8px;padding:8px;font-size:11px">${rep.issues.map((it) => `<div>• <b>${it.type}</b>: ${it.detail}</div>`).join('')}</div>` : `<div style="color:#52e59f;font-size:11.5px;font-weight:800">✅ Không phát hiện lỗi bảo toàn bài, Đô Đốc, hay trùng trang bị!</div>`}
        ` : ''}
      </div>
    </div>
  `;
}

function renderTabletop() {
  const r = state.room;
  const g = r.game;
  const me = g.players.find((p) => p.id === r.youId) || g.players[0];
  const isMyTurn = g.turnPlayerId === r.youId && g.phase === 'play' && !r.isSpectator;
  const awaitingDef = g.phase === 'awaiting_response' && g.pending?.targetId === r.youId && !r.isSpectator;
  const lastLog = g.log?.length ? g.log[g.log.length - 1].text : 'Ván đấu bắt đầu';
  const myIdx = Math.max(0, g.players.findIndex((p) => p.id === me.id));
  const ordered = g.players.map((_, i) => g.players[(myIdx + i) % g.players.length]);

  const seatCoords = ordered.map((_, i) => {
    const angle = Math.PI / 2 + (2 * Math.PI * i) / ordered.length;
    return { x: 50 + 36 * Math.cos(angle), y: 50 + 37 * Math.sin(angle) };
  });
  const rangeLinesHtml = state.selectedCardUid && !r.isSpectator
    ? `<svg class="lb-range-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${ordered.slice(1).map((p, idx) => p.alive ? `<path class="lb-range-line" d="M ${seatCoords[0].x} ${seatCoords[0].y} Q 50 50 ${seatCoords[idx + 1].x} ${seatCoords[idx + 1].y}" />` : '').join('')}
      </svg>`
    : '';
  const discardFan = (g.lastDiscard || []).slice(0, 3);
  const discardHtml = discardFan.length
    ? discardFan.slice().reverse().map((dc, k) => {
        const rot = (k - Math.floor(discardFan.length / 2)) * 8;
        const off = k * 2;
        return `<div class="lb-discard-mini" style="transform:rotate(${rot}deg) translate(${off}px,${-off}px)" title="${dc.nameVi}"><img src="/assets/cards/${String(dc.id).replace(/^dc_/, '')}.png" alt="${dc.nameVi}" onerror="this.style.display='none'" /></div>`;
      }).join('')
    : (g.discardCount ? `<span class="deck-count-pill">${g.discardCount}</span>` : 'BỎ');
  const freshCheck = g.lastCheck && Date.now() - g.lastCheck.at < 2600 ? g.lastCheck : null;

  const aliveOrdered = g.players.filter((p) => p.alive);
  const calcDist = (fromP, toP) => {
    const a = aliveOrdered.findIndex((x) => x.id === fromP.id);
    const b = aliveOrdered.findIndex((x) => x.id === toP.id);
    if (a === -1 || b === -1) return 99;
    const raw = Math.abs(a - b);
    let d = Math.min(raw, aliveOrdered.length - raw);
    for (const c of (fromP.inPlay || [])) d += c.rangeMod || 0;
    for (const c of (toP.inPlay || [])) d += c.defenseMod || 0;
    if (fromP.character?.id === 'base_hawk_rose') d -= 1;
    if (toP.character?.id === 'base_ghost_paul') d += 1;
    return Math.max(1, d);
  };
  const selCard = me.hand.find((c) => c.uid === state.selectedCardUid);
  const myWeaponRange = me.inPlay.find((c) => c.category === 'weapon')?.range || 1;
  const isTargetAllowed = (p) => {
    if (!selCard || !p.alive || p.id === me.id || r.isSpectator) return false;
    if (selCard.id === 'quickdraw' || selCard.id === 'dc_quickdraw') return calcDist(me, p) <= myWeaponRange;
    if (selCard.id === 'snatch') return calcDist(me, p) <= 1 && (p.handCount > 0 || p.inPlay.length > 0);
    if (selCard.id === 'rustle') return p.handCount > 0 || p.inPlay.length > 0;
    if (selCard.id === 'stockade') return p.role !== 'marshal' && !p.inPlay.some((c) => c.id === 'stockade');
    return true;
  };

  const seats = ordered.map((p, i) => {
    const { x, y } = seatCoords[i];
    const targetable = isTargetAllowed(p);
    const rng = p.inPlay.find((c) => c.category === 'weapon')?.range || 1;
    const rp = r.players?.find((x) => x.id === p.id);
    const avSrc = p.character?.id?.startsWith('base_')
      ? `/assets/characters/${p.character.id}.gif`
      : (ROLE_SPRITE[p.role] || resolveAvatarSrc(rp?.avatarId, ROLE_SPRITE.hidden));
    const bubble = r.chatBubbles?.[p.id];
    const sideCls = x <= 50 ? 'side-left' : 'side-right';
    const inPlayCol = (p.inPlay || []).length
      ? `<div class="seat-inplay-col">${p.inPlay.map((eq) => `<span class="seat-eq-badge ${eq.category === 'delay' ? 'trap' : ''}" title="${eq.nameVi || eq.id}"><img src="/assets/cards/${eq.id.replace(/^dc_/, '')}.png" alt="${eq.nameVi || eq.id}" /></span>`).join('')}</div>`
      : '';
    return `
      <div class="oval-seat ${sideCls} ${g.turnPlayerId === p.id ? 'turn' : ''} ${targetable ? 'targetable' : ''} ${p.alive ? '' : 'dead'}" style="left:${x}%;top:${y}%" data-seat="${p.id}">
        ${bubble ? `<div class="avatar-chat-bubble seat-bubble">${esc(bubble.text)}</div>` : ''}
        <div class="stats">▯${p.handCount} · ⌖${rng}</div>
        <div class="seat-avatar-wrap">
          <div class="portrait">
            <img class="pixel-sprite" src="${avSrc}" width="52" height="52" alt="${p.character?.name || p.role}" />
            <div class="role-tag ${p.role === 'marshal' ? 'marshal' : ''}">${p.role === 'marshal' ? 'Đô Đốc' : (p.role !== 'hidden' && !p.alive ? ROLE_VI[p.role] : (p.character?.name || 'Ẩn'))}</div>
          </div>
          ${inPlayCol}
        </div>
        <div class="pname">${p.id === me.id && !r.isSpectator ? `${p.character?.name || 'Bạn'}` : p.name}</div>
        <div class="hp-row">${Array.from({ length: Math.min(p.maxHp, 6) }).map((_, k) => `<img class="hp-plank-pip ${k < p.hp ? 'on' : 'off'}" src="/assets/ui/${k < p.hp ? 'hp_plank_on' : 'hp_plank_off'}.png" width="14" height="14" alt="${k < p.hp ? 'ván nguyên' : 'ván vỡ'}" />`).join('')}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="table-shell">
      <div class="table-head">
        <b>Loạn Biển · V${g.roundNumber} · <span style="color:var(--gold)">${r.roomCode}</span></b>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" id="btn-sim-open" title="Giả lập trận đấu kiểm thử luật">Giả lập</button>
          <button class="btn btn-ghost btn-sm" id="btn-fullscreen-toggle" title="Toàn màn hình (Fullscreen)">⛶</button>
          <button class="btn btn-ghost btn-sm" id="btn-sound-toggle" title="Bật/Tắt âm thanh">${state.soundOn === false ? 'Âm OFF' : 'Âm ON'}</button>
          <button class="btn btn-ghost btn-sm" id="btn-table-zoom" title="Phóng to theo góc thiết bị">${(state.tableZoom || 1) === 1 ? 'Phóng 1×' : `Phóng ${state.tableZoom}×`}</button>
          <button class="btn btn-ghost btn-sm" id="btn-peek-role">Vai</button>
          <button class="btn btn-danger btn-sm" id="btn-leave-room">Rời</button>
        </div>
      </div>
      <div class="table-banner">${g.winner ? `CHIẾN THẮNG: ${g.winner.labelVi}` : lastLog}</div>
      ${freshCheck ? `<div class="lb-fate-overlay"><div class="lb-fate-card ${freshCheck.ok ? 'good' : 'bad'}"><div style="font-size:9.5px;color:#c8b89b;font-weight:800">${freshCheck.source} · ${freshCheck.playerName}</div><div style="font-size:18px;font-weight:900;color:${freshCheck.suit === 'hearts' || freshCheck.suit === 'diamonds' ? '#ff8e88' : '#f5ebd1'}">${freshCheck.rank} ${freshCheck.suit === 'hearts' ? '♥' : freshCheck.suit === 'diamonds' ? '♦' : freshCheck.suit === 'clubs' ? '♣' : '♠'}</div><div style="font-size:11px;font-weight:900;color:${freshCheck.ok ? '#52e59f' : '#ff6b72'}">${freshCheck.ok ? 'THOÁT HIỂM!' : 'TRÚNG ĐÒN'}</div></div></div>` : ''}
      <div class="table-oval" style="transform:scale(${state.tableZoom || 1});transform-origin:center center;transition:transform 180ms ease">
        ${rangeLinesHtml}
        <div class="center-deck">
          <div class="deck-card forged-deck ${g.deckCount <= 0 ? 'is-empty' : ''}">
            ${Array.from({ length: Math.min(4, Math.ceil(g.deckCount / 20)) }).map((_, k) => `<div class="deck-layer" style="transform:translate(${k * 1.5}px, ${k * 2}px)"></div>`).join('')}
            <img class="pixel-sprite" src="/assets/cards/deck_back.png" width="60" height="84" alt="Chồng bài" />
            <span class="deck-count-pill">${g.deckCount}</span>
          </div>
          <div class="discard-slot">${discardHtml}</div>
        </div>
        ${seats}
      </div>
      ${awaitingDef ? `
        <div class="defend-bar">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:12px;font-weight:800">Bạn đang bị Khai Hỏa! Cần <b>${g.pending?.dodgesNeeded || 1}</b> Bẻ Lái! ${r.responseDeadlineAt ? `<b style="color:var(--gold-hi)">(${Math.max(0, Math.ceil((r.responseDeadlineAt - Date.now()) / 1000))}s)</b>` : ''}</span>
            <div style="display:flex;gap:6px">
              ${(g.pending?.barrelsLeft ?? 0) > 0 ? `<button class="btn btn-gold btn-sm" id="btn-barrel-check">Lật Khiên (${g.pending.barrelsLeft})</button>` : ''}
              <button class="btn btn-danger btn-sm" id="btn-take-hit">Nhận 1 máu</button>
            </div>
          </div>
          <div class="defend-timer-track"><div class="defend-timer-fill"></div></div>
        </div>` : ''}
      ${g.winner ? `
        <div class="modal-bg" id="win-modal-bg">
          <div class="sim-modal-card" style="text-align:center">
            <h3 style="margin:0 0 6px;color:#ffd866">🏆 ${g.winner.labelVi}</h3>
            <div style="font-size:11px;color:#c8b89b;margin-bottom:10px">Tổng kết ván đấu · ${g.roundNumber} vòng</div>
            <div style="display:grid;gap:5px;text-align:left;margin-bottom:12px">
              ${g.players.map((pl) => `<div style="display:flex;justify-content:space-between;padding:5px 8px;border-radius:6px;background:rgba(0,0,0,0.34);font-size:11.5px"><span><b>${pl.name}</b> · ${pl.character?.name || ''}</span><span style="color:${pl.alive ? '#52e59f' : '#ff8e88'}">${ROLE_VI[pl.role] || pl.role} (${pl.alive ? `${pl.hp} máu` : 'Chìm'})</span></div>`).join('')}
            </div>
            <button class="btn btn-gold btn-sm" id="btn-win-leave">Về sảnh</button>
          </div>
        </div>
      ` : ''}
      ${state.pickTarget ? (() => {
        const tp = g.players.find((x) => x.id === state.pickTarget.targetId);
        if (!tp) return '';
        return `
        <div class="modal-bg" id="pick-target-bg">
          <div class="sim-modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0;color:#ffd866">Chọn lá của ${esc(tp.name)}</h3>
              <button class="btn btn-ghost btn-sm" id="btn-pick-cancel">Hủy</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${tp.handCount > 0 ? `<button class="btn btn-gold btn-sm" data-pick-zone="hand">🎴 Lấy ngẫu nhiên 1 lá trên tay (${tp.handCount} lá úp)</button>` : ''}
              ${tp.inPlay.map((eq) => `<button class="btn btn-ghost btn-sm" style="justify-content:flex-start;gap:8px" data-pick-zone="inPlay" data-pick-uid="${eq.uid}"><img src="/assets/cards/${String(eq.id).replace(/^dc_/, '')}.png" width="20" height="20" style="image-rendering:pixelated" alt="" /><span>${eq.nameVi || eq.id}</span></button>`).join('')}
            </div>
          </div>
        </div>`;
      })() : ''}
      ${state.discardPick ? (() => {
        const need = Math.max(0, me.hand.length - me.hp);
        const chosen = state.discardChosen || [];
        return `
        <div class="modal-bg" id="discard-pick-bg">
          <div class="sim-modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0;color:#ffd866">Chọn bỏ ${need} lá dư (${chosen.length}/${need})</h3>
              <button class="btn btn-ghost btn-sm" id="btn-discard-cancel">Hủy</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
              ${me.hand.map((c) => {
                const on = chosen.includes(c.uid);
                return `<button class="btn ${on ? 'btn-danger' : 'btn-ghost'} btn-sm" data-disc-uid="${c.uid}">${c.rank}${c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : c.suit === 'clubs' ? '♣' : '♠'} ${c.nameVi}</button>`;
              }).join('')}
            </div>
            <button class="btn btn-gold btn-sm" style="width:100%" id="btn-discard-confirm" ${chosen.length < need ? 'disabled' : ''}>Xác nhận bỏ bài & Hết lượt</button>
          </div>
        </div>`;
      })() : ''}
      ${renderSimModal()}
      <div class="hand-tray">
        ${(() => {
          const TARGET_IDS = ['quickdraw', 'dc_quickdraw', 'rustle', 'snatch', 'stockade', 'duel', 'dc_punch'];
          const selNeedsTarget = selCard && TARGET_IDS.includes(selCard.id);
          const phaseLabel = g.winner
            ? 'Ván đấu kết thúc'
            : awaitingDef
              ? `Chọn Bẻ Lái! (cần ${g.pending?.dodgesNeeded || 1})`
              : isMyTurn
                ? (selNeedsTarget ? `Chọn mục tiêu cho ${selCard.nameVi}` : selCard ? `Bấm [Đánh] ${selCard.nameVi}` : 'Chọn lá để đánh')
                : (r.isSpectator ? 'Đang xem trận đấu' : 'Chờ lượt đối thủ...');
          const timeLeft = awaitingDef && r.responseDeadlineAt ? Math.max(0, Math.ceil((r.responseDeadlineAt - Date.now()) / 1000)) : null;
          return `
          <div class="hand-phase-row">
            <span class="hand-phase-pill">${phaseLabel}</span>
            ${timeLeft !== null ? `<span class="hand-timer-box">${timeLeft}</span>` : ''}
          </div>
          <div class="hand-desc-line">${selCard?.descriptionVi ? `💡 ${selCard.descriptionVi}` : ''}</div>`;
        })()}
        <div class="hand-scroll" style="--hand-gap:${(() => {
          const len = me.hand.length;
          const isMob = window.innerWidth <= 520;
          if (isMob) return len <= 4 ? '6px' : `${Math.max(-44, Math.round((336 - len * 78) / Math.max(1, len - 1)))}px`;
          return len <= 7 ? '8px' : `${Math.max(-34, Math.round((760 - len * 104) / Math.max(1, len - 1)))}px`;
        })()}">
          ${me.hand.map((c, idx) => {
            const artKey = c.id.replace(/^dc_/, '');
            const artSrc = `/assets/cards/${artKey}.png`;
            const gm = cardGroupMeta(c);
            const mid = (me.hand.length - 1) / 2;
            const off = idx - mid;
            const isMob = window.innerWidth <= 520;
            const fanDeg = (off * (isMob ? 2.1 : 1.0)).toFixed(1);
            const fanY = Math.round(Math.abs(off) * Math.abs(off) * (isMob ? 1.5 : 0.65));
            const isRumBlocked = c.id === 'whiskey' && aliveOrdered.length <= 2;
            const isDim = isRumBlocked || (awaitingDef ? c.category !== 'defense' : (isMyTurn && c.category === 'defense'));
            return `
            <div class="lb-card ${gm.cls} ${isDim ? 'is-dim' : ''} ${state.selectedCardUid === c.uid ? 'sel' : ''}" data-card="${c.uid}" data-card-id="${c.id}" title="${isRumBlocked ? 'Còn 2 tàu — Rượu Rum vô hiệu' : (c.descriptionVi || '')}" style="--fan-deg:${fanDeg}deg;--fan-y:${fanY}px">
              <div class="lb-card-corner-ribbon"></div>
              <div class="lb-card-top">
                <div class="suit-rank ${c.suit === 'hearts' || c.suit === 'diamonds' ? 'red' : ''}">
                  <span>${c.rank}</span>
                  ${c.suit ? `<img class="pixel-sprite suit-ico" src="/assets/cards/suit_${c.suit}.png" width="11" height="11" alt="${c.suit}" />` : ''}
                </div>
              </div>
              ${c.range ? `<div class="lb-range-badge">${c.range}</div>` : ''}
              <div class="lb-card-art-frame">
                <img class="pixel-sprite card-art" src="${artSrc}" width="64" height="64" alt="${c.nameVi}" onerror="this.style.display='none'" />
              </div>
              <div class="lb-card-foot">
                <div class="c-name">${c.nameVi}</div>
              </div>
            </div>
            `;
          }).join('')}
        </div>
        ${(() => {
          const TARGET_IDS = ['quickdraw', 'dc_quickdraw', 'rustle', 'snatch', 'stockade', 'duel', 'dc_punch'];
          const selNeedsTarget = selCard && TARGET_IDS.includes(selCard.id);
          const roleAva = ROLE_SPRITE[me.role] || ROLE_SPRITE.hidden;
          const canConfirmPlay = isMyTurn && selCard && !selNeedsTarget;
          const canDefPlay = awaitingDef && selCard && selCard.category === 'defense';
          return `
          <div class="hand-action-bar">
            <button type="button" class="hand-role-mini" id="btn-role-chip" title="Xem lại Vai trò & Thuyền trưởng">
              <img src="${roleAva}" alt="${me.role}" />
              <span>${ROLE_VI[me.role] || 'Ẩn vai'}</span>
            </button>
            <div class="hand-center-btns">
              ${g.winner
                ? `<button type="button" class="dt-btn" id="btn-leave-room-end">Về sảnh</button>`
                : awaitingDef
                  ? `
                    ${(g.pending?.barrelsLeft ?? 0) > 0 ? `<button type="button" class="dt-btn" id="btn-barrel-check">Lật Khiên (${g.pending.barrelsLeft})</button>` : ''}
                    ${canDefPlay ? `<button type="button" class="dt-btn" id="btn-confirm-def">Bẻ Lái!</button>` : ''}
                    <button type="button" class="dt-btn danger" id="btn-take-hit">Nhận 1 máu</button>
                  `
                  : isMyTurn
                    ? `
                      ${canConfirmPlay ? `<button type="button" class="dt-btn" id="btn-confirm-play">Đánh</button>` : ''}
                      ${selNeedsTarget ? `<button type="button" class="dt-btn ghost" id="btn-cancel-sel">Hủy</button>` : ''}
                      ${me.character?.id === 'base_doc_sid' && me.hp < me.maxHp && me.hand.length >= 2 ? `<button type="button" class="dt-btn ghost" id="btn-sid-heal">Vá máu</button>` : ''}
                      <button type="button" class="dt-btn ${canConfirmPlay ? 'ghost' : ''}" id="btn-end-turn">Hết lượt</button>
                    `
                    : `<span style="font-size:11px;color:#b8a88d">${r.isSpectator ? 'ĐANG XEM' : 'Chờ lượt...'}</span>`}
            </div>
            <div class="hand-util-strip">
              <span class="util-ico-btn" title="Khán giả">👁 ${r.spectatorCount || 0}</span>
              <button type="button" class="util-ico-btn" id="btn-util-snd" title="Âm thanh">${state.soundOn === false ? '🔇' : '🔊'}</button>
              <button type="button" class="util-ico-btn" id="btn-util-zoom" title="Phóng to">${state.tableZoom || 1}×</button>
              <button type="button" class="util-ico-btn" id="btn-util-full" title="Toàn màn hình">⛶</button>
              <button type="button" class="util-ico-btn" id="btn-util-sim" title="Giả lập kiểm thử">🧪</button>
            </div>
          </div>`;
        })()}
      </div>
    </div>
    ${state.showReveal ? `
      <div class="modal-bg" id="reveal-modal">
        <div class="reveal-grid">
          <div class="reveal-card" style="background:${ROLE_COLOR[me.role]}">
            <img class="pixel-sprite" src="${ROLE_SPRITE[me.role] || ROLE_SPRITE.hidden}" width="92" height="92" style="margin:0 auto" alt="${me.role}" />
            <h3>${ROLE_VI[me.role] || 'Ẩn vai'}</h3>
            <p style="font-size:12px">${ROLE_GOAL[me.role] || ''}</p>
          </div>
          <div class="reveal-card" style="background:#1c140e">
            <img class="pixel-sprite" src="${me.character?.id?.startsWith('base_') ? `/assets/characters/${me.character.id}.gif` : (ROLE_SPRITE[me.role] || ROLE_SPRITE.hidden)}" width="92" height="92" style="margin:0 auto" alt="${me.character?.name || ''}" />
            <h3>${me.character?.name || 'Thuyền trưởng'}</h3>
            <div style="font-size:11px;color:#f3d280;font-weight:800">${me.maxHp} máu tối đa</div>
            <div style="font-size:11px;color:#e4dccb;line-height:1.35">${me.character?.abilityVi || ''}</div>
          </div>
        </div>
      </div>
    ` : ''}
  `;
}

function renderWorldDock() {
  return `
    <button type="button" class="world-edge-tab" id="world-edge-toggle" title="Kênh thế giới">
      ${ICONS.worldChat}
    </button>
    <div class="world-dock ${state.worldOpen ? 'open' : ''}">
      <div class="world-dock-head" id="world-toggle">
        <span style="display:flex;align-items:center;gap:6px">${ICONS.worldChat} Kênh thế giới (${state.worldChat.length})</span>
        <span>${state.worldOpen ? '▾' : '▴'}</span>
      </div>
      ${state.worldOpen ? `
        <div class="world-dock-body">
          <div class="chat-box">
            ${state.worldChat.length === 0 ? `<div style="color:var(--muted);text-align:center;padding:8px">Chưa có tin nhắn.</div>` : state.worldChat.map((m) => `<div class="chat-msg"><b>${esc(m.displayName)}:</b> ${esc(m.text)}</div>`).join('')}
          </div>
          <form id="world-chat-form" class="input-row">
            <input id="world-chat-input" placeholder="Nhắn thế giới..." maxlength="240" />
            <button class="btn btn-gold btn-sm" type="submit">Gửi</button>
          </form>
        </div>
      ` : ''}
    </div>
  `;
}

function renderSecondary() {
  if (state.nav === 'guide') {
    const gamesList = (typeof HUB_GAMES !== 'undefined' && Array.isArray(HUB_GAMES)) ? HUB_GAMES : (state.games || []);
    const selectedId = state.guideGameId || null;

    if (!selectedId) {
      return `
        <div class="hub-page-shell">
          <div class="hub-hero rank">
            <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
            <div class="hub-hero-copy">
              <span class="hub-kicker">THƯ VIỆN LUẬT CHƠI · ${gamesList.length} TRÒ CHƠI</span>
              <h2>Hướng dẫn trò chơi</h2>
              <p>Chọn một tựa game bên dưới để xem luật chơi chi tiết, bộ bài, kỹ năng nhân vật và mẹo chiến thuật.</p>
            </div>
          </div>
          <div class="guide-catalog-grid">
            ${gamesList.map((gm) => {
              const isLoan = String(gm.id || '').includes('loan');
              const iconSrc = gm.icon ? gm.icon : (gm.id === 'loan_bien' ? '/assets/games/loan_bien_logo.png' : `/assets/games/${gm.id}.png`);
              return `
                <button type="button" class="guide-game-card gg-theme-${esc(gm.id)} ${isLoan ? 'is-ready' : 'is-soon'}" data-guide-game="${esc(gm.id)}">
                  <div class="gg-icon"><img src="${iconSrc}" alt="${esc(gm.name || gm.title || gm.id)}" onerror="this.src='/assets/characters/anim_admiral.gif'" /></div>
                  <div class="gg-meta">
                    <b>${esc(gm.name || gm.title || gm.id)}</b>
                    <small>${esc(gm.subtitle || (isLoan ? '3–8 người · Chuẩn luật BANG!' : 'Đang hoàn thiện nội dung'))}</small>
                  </div>
                  <span class="gg-badge ${isLoan ? 'ready' : ''}">${isLoan ? 'Đầy đủ →' : 'Sắp có'}</span>
                </button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    const isLoanSelected = String(selectedId).includes('loan');
    if (!isLoanSelected) {
      const gm = gamesList.find((x) => x.id === selectedId) || { name: selectedId };
      return `
        <div class="hub-page-shell">
          <div class="prof-card">
            <div class="prof-card-head">
              <button type="button" class="prof-av-pill" id="btn-guide-back">← Quay lại danh sách</button>
              <span>Hướng dẫn</span>
            </div>
            <div class="hub-empty-box">
              <b style="color:#fffaf0;font-size:16px;display:block;margin-bottom:6px">${esc(gm.name || gm.title || selectedId)}</b>
              Cẩm nang chi tiết cho tựa game này đang được biên soạn. Hiện tại hãy xem hướng dẫn đầy đủ của <b>Loạn Biển</b>!
              <div style="margin-top:12px"><button type="button" class="hub-cta-btn" data-guide-game="loan_bien">Xem hướng dẫn Loạn Biển</button></div>
            </div>
          </div>
        </div>
      `;
    }

    const gTab = state.guideTab || 'roles';
    const baseCards = ((state.catalog?.cards) || []).filter((c) => (c.expansion || 'base') === 'base');
    const baseChars = ((state.catalog?.characters) || []).filter((c) => (c.expansion || 'base') === 'base');
    const totalCopies = baseCards.reduce((s, c) => s + (c.count || 1), 0);
    const catLabel = {
      attack: 'Tấn công', defense: 'Phòng thủ', heal: 'Hồi máu', disruption: 'Phá bài',
      steal: 'Cướp bài', utility: 'Tiện ích', aoe: 'Diện rộng', draw: 'Rút bài',
      delay: 'Bẫy', weapon: 'Vũ khí', equipment: 'Trang bị',
    };
    const roleDist = [
      ['4 người', '1 Đô Đốc · 2 Hải Tặc · 1 Đánh Thuê'],
      ['5 người', '1 Đô Đốc · 1 Phó Đô Đốc · 2 Hải Tặc · 1 Đánh Thuê'],
      ['6 người', '1 Đô Đốc · 1 Phó Đô Đốc · 3 Hải Tặc · 1 Đánh Thuê'],
      ['7 người', '1 Đô Đốc · 2 Phó Đô Đốc · 3 Hải Tặc · 1 Đánh Thuê'],
    ];

    return `
      <div class="hub-page-shell">
        <div class="hub-hero daily">
          <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
          <div class="hub-hero-copy">
            <button type="button" class="prof-av-pill" id="btn-guide-back" style="margin-bottom:8px">← Tất cả trò chơi</button>
            <h2>Hướng dẫn Loạn Biển (Chuẩn BANG!)</h2>
            <p>3–8 người chơi · Bộ gốc <b>${baseCards.length} loại (${totalCopies} lá)</b> · <b>${baseChars.length} Thuyền trưởng</b> + mở rộng.</p>
          </div>
          <img class="pixel-sprite" src="/assets/effects/loan_bien_factions_animated.gif" style="height:82px;border-radius:10px;border:1.5px solid rgba(226,184,91,0.5);position:relative;z-index:2" alt="3 phe Loạn Biển" />
        </div>

        <div class="guide-tabs">
          <button type="button" class="guide-tab ${gTab === 'roles' ? 'active' : ''}" data-gtab="roles">3 Phe &amp; Vai trò</button>
          <button type="button" class="guide-tab ${gTab === 'turns' ? 'active' : ''}" data-gtab="turns">Diễn biến lượt &amp; Tầm bắn</button>
          <button type="button" class="guide-tab ${gTab === 'cards' ? 'active' : ''}" data-gtab="cards">22 Lá bộ gốc (${totalCopies} lá)</button>
          <button type="button" class="guide-tab ${gTab === 'captains' ? 'active' : ''}" data-gtab="captains">16 Thuyền trưởng</button>
          <button type="button" class="guide-tab ${gTab === 'tips' ? 'active' : ''}" data-gtab="tips">Luật đặc biệt</button>
          <button type="button" class="guide-tab ${gTab === 'expansions' ? 'active' : ''}" data-gtab="expansions">10 Bản mở rộng</button>
        </div>

        ${gTab === 'roles' ? `
          <div class="guide-factions-grid">
            <div class="guide-faction law">
              <div class="gf-head">
                <div class="gf-avatar"><img src="/assets/characters/anim_admiral.gif" alt="Hải Quân" /></div>
                <div>
                  <div class="gf-title">Hải Quân</div>
                  <span class="gf-badge law">ĐÔ ĐỐC &amp; PHÓ ĐÔ ĐỐC</span>
                </div>
              </div>
              <ul class="gf-list">
                <li><b>Đô Đốc</b> công khai vai từ đầu và được <b>+1 máu tối đa</b>.</li>
                <li><b>Thắng:</b> Đánh chìm toàn bộ <b>Hải Tặc</b> và <b>Đánh Thuê</b>.</li>
              </ul>
            </div>
            <div class="guide-faction bandit">
              <div class="gf-head">
                <div class="gf-avatar"><img src="/assets/characters/anim_pirate.gif" alt="Hải Tặc" /></div>
                <div>
                  <div class="gf-title">Hải Tặc</div>
                  <span class="gf-badge bandit">ẨN VAI · ĐỒNG ĐỘI</span>
                </div>
              </div>
              <ul class="gf-list">
                <li>Hạ 1 Hải Tặc bất kỳ được thưởng <b>rút 3 lá</b>.</li>
                <li><b>Thắng:</b> Đánh chìm tàu của <b>Đô Đốc</b> (kể cả khi chỉ còn 1 Hải Tặc).</li>
              </ul>
            </div>
            <div class="guide-faction drifter">
              <div class="gf-head">
                <div class="gf-avatar"><img src="/assets/characters/anim_corsair.gif" alt="Đánh Thuê" /></div>
                <div>
                  <div class="gf-title">Đánh Thuê</div>
                  <span class="gf-badge drifter">ẨN VAI · SOLO</span>
                </div>
              </div>
              <ul class="gf-list">
                <li>Phải loại hết <b>Hải Tặc</b> &amp; <b>Phó Đô Đốc</b> trước.</li>
                <li><b>Thắng:</b> Tự tay hạ <b>Đô Đốc</b> để là tàu cuối cùng còn lại.</li>
              </ul>
            </div>
          </div>
          <div class="guide-parch-panel">
            <div class="gp-head"><b>Phân bổ vai chuẩn BANG! bản gốc</b><span class="gci-cnt">4–7 người</span></div>
            <div class="gp-rows">
              ${roleDist.map(([n, txt]) => `<div class="gp-row"><span class="gp-key">${n}</span><span class="gp-val">${txt}</span></div>`).join('')}
            </div>
          </div>
        ` : gTab === 'turns' ? `
          <div class="guide-factions-grid">
            <div class="guide-step-card">
              <div class="gf-head">
                <span class="gs-num">1</span>
                <div><div class="gf-title">Rút bài</div><span class="gf-badge law">PHA ĐẦU LƯỢT</span></div>
              </div>
              <p class="gs-desc">Đầu lượt kiểm tra bẫy (<b>Hầm Giam</b>, <b>Mìn Biển</b>) nếu có, sau đó rút <b>2 lá</b> từ chồng bài (một số Thuyền trưởng có kỹ năng rút riêng).</p>
            </div>
            <div class="guide-step-card">
              <div class="gf-head">
                <span class="gs-num">2</span>
                <div><div class="gf-title">Đánh bài</div><span class="gf-badge bandit">PHA HÀNH ĐỘNG</span></div>
              </div>
              <p class="gs-desc">Đánh tuỳ ý số lá nhưng <b>mỗi lượt tối đa 1 lá Khai Hỏa!</b> (trừ khi cầm <b>Katana Liên Hoàn</b> hoặc kỹ năng <b>Willy</b>). Không lắp trùng lá xanh giống tên.</p>
            </div>
            <div class="guide-step-card">
              <div class="gf-head">
                <span class="gs-num">3</span>
                <div><div class="gf-title">Bỏ bài dư</div><span class="gf-badge drifter">PHA KẾT LƯỢT</span></div>
              </div>
              <p class="gs-desc">Cuối lượt, số lá trên tay <b>không được vượt quá máu hiện tại</b>. Nếu dư, chọn bỏ lá thừa trước khi chuyển lượt sang người bên cạnh.</p>
            </div>
          </div>
          <div class="guide-parch-panel">
            <div class="gp-head"><b>Tầm bắn &amp; Khoảng cách giữa các tàu</b><span class="gci-cnt">CỐT LÕI</span></div>
            <div class="gp-rows">
              <div class="gp-row"><span class="gp-key">Khoảng cách gốc</span><span class="gp-val">Đếm theo số ghế ngắn nhất dọc vòng bàn (chỉ tính tàu còn sống, ngồi cạnh = <b>1</b>).</span></div>
              <div class="gp-row"><span class="gp-key">Tầm bắn vũ khí</span><span class="gp-val">Mặc định tầm <b>1</b>. Lắp vũ khí (<b>Pháo Đôi</b> 2 · <b>Đại Bác</b> 3 · <b>Pháo Mũi</b> 4 · <b>Cối Đại Dương</b> 5) để bắn xa hơn.</span></div>
              <div class="gp-row"><span class="gp-key">Buồm / Kính Ngắm</span><span class="gp-val"><b>Buồm Xuôi Gió</b> tăng <b>+1</b> khoảng cách phòng thủ; <b>Kính Viễn Vọng</b> giảm <b>-1</b> khoảng cách khi tấn công.</span></div>
            </div>
          </div>
        ` : gTab === 'cards' ? `
          <div class="guide-cards-grid">
            ${baseCards.map((c) => `
              <div class="guide-card-item">
                <div class="gci-art"><img src="/assets/cards/${esc(c.id)}.png" alt="${esc(c.nameVi)}" onerror="this.style.display='none'" /></div>
                <div class="gci-meta">
                  <div class="gci-top"><b>${esc(c.nameVi)}</b><span class="gci-cnt">×${c.count || 1}</span></div>
                  <span class="gci-cat">${esc(catLabel[c.category] || c.category || '')}</span>
                  <p>${esc(c.descriptionVi || '')}</p>
                </div>
              </div>`).join('')}
          </div>
        ` : gTab === 'captains' ? `
          <div class="guide-chars-grid">
            ${baseChars.map((ch) => {
              const hp = Number(ch.maxHp || ch.hp || 4);
              const isThreeHp = hp === 3;
              return `
              <div class="guide-char-item ${isThreeHp ? 'is-three-hp' : ''}">
                <div class="gch-av"><img src="/assets/characters/${esc(ch.id)}.gif" alt="${esc(ch.name)}" /></div>
                <div class="gch-meta">
                  <div class="gci-top"><b>${esc(ch.name)}</b><span class="gch-hp" title="${hp} tấm ván thân tàu">${Array.from({ length: Math.min(5, hp) }).map(() => `<img class="gch-plank-ico" src="/assets/ui/hp_plank_on.png" alt="ván" />`).join('')}<small>${hp}</small></span></div>
                  <p>${esc(ch.abilityVi || ch.ability || '')}</p>
                  ${isThreeHp ? `<div class="gch-note">⚠ 3 máu gốc · Nếu là <b>Đô Đốc</b> chỉ có <b>4 máu</b> (thay vì 5).</div>` : ''}
                </div>
              </div>`;
            }).join('')}
          </div>
        ` : gTab === 'expansions' ? (() => {
          const allExps = ((state.catalog?.expansions) || []).filter((e) => e.id !== 'base');
          const selExpId = state.guideExpId || null;
          const getCounts = (expId) => {
            const cards = ((state.catalog?.cards) || []).filter((c) => c.expansion === expId);
            const chars = ((state.catalog?.characters) || []).filter((c) => c.expansion === expId);
            const events = Array.isArray(state.catalog?.events?.[expId]) ? state.catalog.events[expId] : [];
            const extraFeats = expId === 'legends' ? (state.catalog?.legends?.feats?.length || 0) : 0;
            const extraLegs = expId === 'legends' ? (state.catalog?.legends?.legendaryCharacters?.length || 0) : 0;
            const extraCars = expId === 'great_train_robbery' ? (state.catalog?.train?.railcars?.length || 0) : 0;
            const extraStations = expId === 'great_train_robbery' ? (state.catalog?.train?.stations?.length || 0) : 0;
            return { cards, chars, events, extraFeats, extraLegs, extraCars, extraStations };
          };

          if (!selExpId) {
            return `
              <div class="guide-parch-panel">
                <div class="gp-head"><b>Tất cả ${allExps.length} bản mở rộng chính thức (chuẩn BANG!)</b><span class="gci-cnt">9 Mở rộng + Promo</span></div>
                <p style="margin:0;font-size:12.6px;color:#3d2410;font-weight:600;line-height:1.45">Nhấp vào từng gói bên dưới để xem toàn bộ lá bài, sự kiện, thuyền trưởng và cơ chế mới.</p>
              </div>
              <div class="guide-cards-grid">
                ${allExps.map((ex) => {
                  const ct = getCounts(ex.id);
                  const badges = [];
                  if (ct.cards.length) badges.push(`${ct.cards.length} lá`);
                  if (ct.chars.length) badges.push(`${ct.chars.length} tướng`);
                  if (ct.events.length) badges.push(`${ct.events.length} sự kiện`);
                  if (ct.extraLegs) badges.push(`${ct.extraLegs} huyền thoại`);
                  if (ct.extraCars) badges.push(`${ct.extraCars} toa hàng`);
                  return `
                    <button type="button" class="guide-exp-card" data-guide-exp="${esc(ex.id)}">
                      <div class="gci-top">
                        <b>${esc(ex.nameVi || ex.name || ex.id)}</b>
                        <span class="gci-cnt">Chi tiết →</span>
                      </div>
                      <span class="gci-cat">${esc(ex.name || ex.id)}</span>
                      <p>${esc(ex.descriptionVi || ex.description || '')}</p>
                      ${badges.length ? `<div class="gex-badges">${badges.map((b) => `<span>${esc(b)}</span>`).join('')}</div>` : ''}
                    </button>`;
                }).join('')}
              </div>
            `;
          }

          const ex = allExps.find((x) => x.id === selExpId) || { id: selExpId, nameVi: selExpId };
          const ct = getCounts(selExpId);
          const legChars = selExpId === 'legends' ? (state.catalog?.legends?.legendaryCharacters || []) : [];
          const feats = selExpId === 'legends' ? (state.catalog?.legends?.feats || []) : [];
          const railcars = selExpId === 'great_train_robbery' ? (state.catalog?.train?.railcars || []) : [];
          const stations = selExpId === 'great_train_robbery' ? (state.catalog?.train?.stations || []) : [];

          return `
            <div class="guide-parch-panel">
              <div class="gp-head">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <button type="button" class="gex-back-btn" id="btn-guide-exp-back">← Tất cả mở rộng</button>
                  <b>${esc(ex.nameVi || ex.name || ex.id)}</b>
                </div>
                <span class="gci-cnt">${esc(ex.name || ex.id)}</span>
              </div>
              <p style="margin:0;font-size:12.8px;color:#3a220e;font-weight:600;line-height:1.5">${esc(ex.descriptionVi || ex.description || '')}</p>
            </div>

            ${ct.chars.length ? `
              <div class="guide-sub-head">Thuyền trưởng mới (${ct.chars.length})</div>
              <div class="guide-chars-grid">
                ${ct.chars.map((ch) => {
                  const hp = Number(ch.maxHp || ch.hp || 4);
                  return `
                  <div class="guide-char-item ${hp === 3 ? 'is-three-hp' : ''}">
                    <div class="gch-av"><img src="/assets/characters/${esc(ch.id)}.gif" alt="${esc(ch.name)}" onerror="this.src='/assets/characters/anim_corsair.gif'" /></div>
                    <div class="gch-meta">
                      <div class="gci-top"><b>${esc(ch.name)}</b><span class="gch-hp">${Array.from({ length: Math.min(5, hp) }).map(() => `<img class="gch-plank-ico" src="/assets/ui/hp_plank_on.png" alt="ván" />`).join('')}<small>${hp}</small></span></div>
                      <p>${esc(ch.abilityVi || ch.ability || '')}</p>
                      ${hp === 3 ? `<div class="gch-note">⚠ 3 máu gốc · Đô Đốc chỉ có <b>4 máu</b>.</div>` : ''}
                    </div>
                  </div>`;
                }).join('')}
              </div>` : ''}

            ${ct.cards.length ? `
              <div class="guide-sub-head">Lá bài mới (${ct.cards.length} loại)</div>
              <div class="guide-cards-grid">
                ${ct.cards.map((c) => {
                  const artKey = String(c.id).replace(/^dc_/, '');
                  return `
                  <div class="guide-card-item">
                    <div class="gci-art"><img src="/assets/cards/${esc(artKey)}.png" alt="${esc(c.nameVi || c.name)}" onerror="this.src='/assets/cards/deck_back.png'" /></div>
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(c.nameVi || c.name)}</b><span class="gci-cnt">×${c.count || 1}</span></div>
                      <span class="gci-cat">${esc(catLabel[c.category] || c.category || c.border || '')}</span>
                      <p>${esc(c.descriptionVi || c.description || '')}</p>
                    </div>
                  </div>`;
                }).join('')}
              </div>` : ''}

            ${ct.events.length ? `
              <div class="guide-sub-head">Sự kiện vòng đấu (${ct.events.length})</div>
              <div class="guide-cards-grid">
                ${ct.events.map((ev) => `
                  <div class="guide-card-item">
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(ev.nameVi || ev.name)}</b><span class="gci-cnt">Sự kiện</span></div>
                      <p style="margin-top:4px">${esc(ev.descriptionVi || ev.description || '')}</p>
                    </div>
                  </div>`).join('')}
              </div>` : ''}

            ${legChars.length ? `
              <div class="guide-sub-head">Phiên bản Huyền Thoại (${legChars.length})</div>
              <div class="guide-cards-grid">
                ${legChars.map((lc) => `
                  <div class="guide-card-item">
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(lc.nameVi || lc.name)}</b><span class="gci-cnt">Huyền thoại</span></div>
                      <p style="margin-top:4px">${esc(lc.abilityVi || lc.descriptionVi || lc.ability || '')}</p>
                    </div>
                  </div>`).join('')}
              </div>` : ''}

            ${feats.length ? `
              <div class="guide-sub-head">Chiến Công — Feats (${feats.length})</div>
              <div class="guide-cards-grid">
                ${feats.map((ft) => `
                  <div class="guide-card-item">
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(ft.nameVi || ft.name)}</b><span class="gci-cnt">Feat</span></div>
                      <p style="margin-top:4px">${esc(ft.descriptionVi || ft.description || '')}</p>
                    </div>
                  </div>`).join('')}
              </div>` : ''}

            ${railcars.length ? `
              <div class="guide-sub-head">Toa hàng / Thuyền chở bạc (${railcars.length})</div>
              <div class="guide-cards-grid">
                ${railcars.map((rc) => `
                  <div class="guide-card-item">
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(rc.nameVi || rc.name)}</b><span class="gci-cnt">Toa hàng</span></div>
                      <p style="margin-top:4px">${esc(rc.descriptionVi || rc.description || '')}</p>
                    </div>
                  </div>`).join('')}
              </div>` : ''}

            ${stations.length ? `
              <div class="guide-sub-head">Cảng dừng (${stations.length})</div>
              <div class="guide-cards-grid">
                ${stations.map((st) => `
                  <div class="guide-card-item">
                    <div class="gci-meta">
                      <div class="gci-top"><b>${esc(st.nameVi || st.name)}</b><span class="gci-cnt">Cảng</span></div>
                      <p style="margin-top:4px">${esc(st.descriptionVi || st.description || '')}</p>
                    </div>
                  </div>`).join('')}
              </div>` : ''}
          `;
        })() : `
          <div class="guide-rules-grid">
            <div class="guide-rule-card is-blue">
              <div class="gr-icon"><img src="/assets/cards/iron_plate.png" alt="Vỏ Tàu Bọc Thép" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Vỏ Tàu Bọc Thép</b><span class="gr-tag blue">PHÒNG THỦ</span></div>
                <p>Khi bị <b>Khai Hỏa!</b>, bắt buộc <b>Lật Khiên (xin quẻ) trước</b> khi dùng <b>Bẻ Lái!</b>. Nếu ra chất <b>Cơ ♥</b> thì né thành công.</p>
              </div>
            </div>
            <div class="guide-rule-card is-green">
              <div class="gr-icon"><img src="/assets/cards/whiskey.png" alt="Rượu Rum" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Rượu Rum (+1 máu)</b><span class="gr-tag green">HỒI MÁU</span></div>
                <p>Dùng trong lượt để hồi máu, hoặc tự cứu ngay khi máu về 0. <b>Vô hiệu hoàn toàn khi chỉ còn 2 tàu sống sót.</b></p>
              </div>
            </div>
            <div class="guide-rule-card is-red">
              <div class="gr-icon"><img src="/assets/cards/powder_keg.png" alt="Mìn Biển" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Mìn Biển (Bẫy nổ)</b><span class="gr-tag red">BẪY NỔ</span></div>
                <p>Đầu lượt lật 1 lá: ra <b>2–9 Bích ♠</b> thì nổ mất <b>3 máu</b> và bỏ mìn; ngược lại chuyền sang tàu kế tiếp bên trái.</p>
              </div>
            </div>
            <div class="guide-rule-card is-purple">
              <div class="gr-icon"><img src="/assets/cards/stockade.png" alt="Hầm Giam" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Hầm Giam</b><span class="gr-tag purple">KHỐNG CHẾ</span></div>
                <p>Đầu lượt lật 1 lá: ra <b>Cơ ♥</b> thì thoát giam; không ra thì <b>mất lượt</b>. Không được đặt lên <b>Đô Đốc</b> và không đặt trùng 2 Hầm Giam.</p>
              </div>
            </div>
            <div class="guide-rule-card is-gold is-wide">
              <div class="gr-icon"><img src="/assets/characters/anim_admiral.gif" alt="Đô Đốc" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Thưởng / Phạt khi hạ mục tiêu</b><span class="gr-tag gold">LUẬT VAI TRÒ</span></div>
                <div class="gr-split">
                  <div><b style="color:#6ef0b3">✓ Hạ Hải Tặc:</b> Bất kỳ ai đánh chìm Hải Tặc đều lập tức thưởng <b>rút 3 lá bài</b>.</div>
                  <div><b style="color:#ff9494">✕ Đô Đốc bắn nhầm Phó:</b> Phải bỏ <b>toàn bộ bài trên tay và mọi trang bị trước mặt</b>.</div>
                </div>
              </div>
            </div>
          </div>
        `}
      </div>
    `;
  }
  if (state.nav === 'daily') {
    const d = state.daily;
    const streak = Number(state.account.user.streak || 0);
    const activeDay = Math.min(7, Math.max(1, ((streak - 1) % 7) + 1));
    const days = [1, 2, 3, 4, 5, 6, 7];
    return `
      <div class="hub-page-shell">
        <div class="hub-hero daily">
          <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
          <div class="hub-hero-copy">
            <span class="hub-kicker">NHẬT KÝ HẢI TRÌNH · RESET 00:00 VN</span>
            <h2>Điểm danh hằng ngày</h2>
            <p>Chuỗi <b>${streak} ngày</b> liên tiếp · Trận hôm nay: <b>${d?.matchesToday || 0}</b> · Thưởng cơ bản <b>+150 vàng</b></p>
          </div>
          <button type="button" class="hub-cta-btn ${d?.claimed ? 'is-done' : ''}" id="btn-claim-daily" ${d?.claimed ? 'disabled' : ''}>
            ${d?.claimed ? '✓ Đã nhận hôm nay' : '✦ Nhận +150 vàng'}
          </button>
        </div>

        <div class="hub-streak-grid">
          ${days.map((day) => {
            const reward = day === 7 ? 300 : 150;
            const isPast = streak > 0 && (day < activeDay || (day === activeDay && d?.claimed));
            const isToday = day === (d?.claimed ? activeDay : (streak % 7) + 1);
            return `
              <div class="hub-streak-tile ${isPast ? 'claimed' : ''} ${isToday && !d?.claimed ? 'today' : ''} ${day === 7 ? 'grand' : ''}">
                <span class="st-day">Ngày ${day}</span>
                <b class="st-coin">+${reward}</b>
                <span class="st-tag">${isPast ? 'Đã nhận' : (isToday && !d?.claimed ? 'Hôm nay' : 'Vàng')}</span>
              </div>`;
          }).join('')}
        </div>

        <div class="prof-card">
          <div class="prof-card-head"><b>Lịch sử trận gần đây</b><span>${state.matches.length} trận</span></div>
          ${state.matches.length === 0
            ? `<div class="hub-empty-box">⚓ Chưa hoàn thành trận nào. Tạo hoặc tham gia phòng để ghi dấu hải trình!</div>`
            : state.matches.map((m) => `
              <div class="hub-hist-row">
                <div>
                  <b>Phòng ${esc(m.roomCode)}</b>
                  <small>${esc(m.winnerLabel || 'Kết thúc')} · ${m.rounds} vòng</small>
                </div>
                <button type="button" class="prof-av-pill active" data-open-replay="${esc(m.id)}">▶ Replay</button>
              </div>`).join('')}
        </div>
      </div>
    `;
  }
  if (state.nav === 'rank') {
    const lb = state.leaderboard || [];
    const top3 = lb.slice(0, 3);
    const rest = lb.slice(3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
    const medalFor = (idx) => idx === 0 ? 'gold' : (idx === 1 ? 'silver' : 'bronze');
    return `
      <div class="hub-page-shell">
        <div class="hub-hero rank">
          <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
          <div class="hub-hero-copy">
            <span class="hub-kicker">VINH DANH THUYỀN TRƯỞNG · REALTIME</span>
            <h2>Bảng xếp hạng thực tế</h2>
            <p>Xếp hạng tự động theo <b>ELO → Số trận thắng → XP</b> · Hiện có <b>${lb.length}</b> thuyền trưởng</p>
          </div>
          <div class="hub-hero-stat">
            <small>CỦA BẠN</small>
            <b>ELO ${state.account.user.elo || 1000}</b>
          </div>
        </div>

        ${top3.length > 0 ? `
          <div class="hub-podium">
            ${podiumOrder.map((u) => {
              const rankIdx = lb.indexOf(u);
              const cls = medalFor(rankIdx);
              return `
                <div class="hub-podium-card ${cls}">
                  <span class="pod-rank">#${rankIdx + 1}</span>
                  <div class="pod-avatar"><img class="${isCustomAvatar(u.avatarId) ? 'is-custom-av' : ''}" src="${resolveAvatarSrc(u.avatarId)}" alt="" /></div>
                  <b class="pod-name">${esc(u.displayName)}</b>
                  <span class="pod-handle">@${esc(u.username)} · Lv.${u.level}</span>
                  <div class="pod-metrics">
                    <span>ELO <b>${u.elo || 1000}</b></span>
                    <span><b>${u.wins}</b> thắng</span>
                  </div>
                </div>`;
            }).join('')}
          </div>
        ` : ''}

        <div class="prof-card">
          <div class="prof-card-head"><b>Thứ hạng toàn máy chủ</b><span>${lb.length} người chơi</span></div>
          ${rest.length === 0 && top3.length === 0
            ? `<div class="hub-empty-box">Chưa có dữ liệu xếp hạng.</div>`
            : (rest.length > 0 ? rest : top3).map((u) => {
                const rank = lb.indexOf(u) + 1;
                const isMe = u.userId === state.account.user.id;
                return `
                  <div class="hub-lb-row ${isMe ? 'is-me' : ''}">
                    <span class="lb-num">#${rank}</span>
                    <img class="lb-av ${isCustomAvatar(u.avatarId) ? 'is-custom-av' : ''}" src="${resolveAvatarSrc(u.avatarId)}" alt="" />
                    <div class="lb-info">
                      <b>${esc(u.displayName)} ${isMe ? '<small class="lb-me-tag">Bạn</small>' : ''}</b>
                      <small>@${esc(u.username)} · Lv.${u.level} · ${u.gamesPlayed} trận</small>
                    </div>
                    <span class="lb-elo">ELO ${u.elo || 1000}</span>
                    <span class="lb-wins">${u.wins} thắng</span>
                  </div>`;
              }).join('')}
        </div>
      </div>
    `;
  }
  if (state.nav === 'friends') {
    const friends = state.friends.friends || [];
    const incoming = state.friends.incoming || [];
    const pLabel = (uid) => {
      const st = state.presence?.[uid];
      if (st === 'in_game') return { cls: 'in_game', txt: 'Đang đấu' };
      if (st === 'in_lobby') return { cls: 'in_lobby', txt: 'Trong sảnh' };
      if (st === 'online') return { cls: 'online', txt: 'Trực tuyến' };
      return { cls: 'offline', txt: 'Ngoại tuyến' };
    };
    return `
      <div class="hub-page-shell">
        <div class="hub-hero friends">
          <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
          <div class="hub-hero-copy">
            <span class="hub-kicker">ĐỒNG ĐỘI &amp; TRẠNG THÁI TRỰC TUYẾN</span>
            <h2>Bạn bè (${friends.length})</h2>
            <p>Theo dõi trạng thái <b>Online / Trong sảnh / Đang đấu</b> realtime và mời nhanh vào phòng chơi.</p>
          </div>
          <div class="hub-hero-stat">
            <small>LỜI MỜI MỚI</small>
            <b>${incoming.length}</b>
          </div>
        </div>

        <div class="prof-card">
          <div class="prof-card-head"><b>Kết bạn theo @username</b><span>Nhập đúng ID người chơi</span></div>
          <form id="friend-form" class="hub-add-friend">
            <div class="prof-handle-input-wrap" style="flex:1">
              <span class="prof-at-prefix">@</span>
              <input id="friend-username" class="prof-input" placeholder="Nhập username (vd: congkhiem3009)" required />
            </div>
            <button class="hub-cta-btn" style="padding:10px 20px" type="submit">+ Gửi lời mời</button>
          </form>
        </div>

        ${incoming.length > 0 ? `
          <div class="prof-card">
            <div class="prof-card-head"><b>Lời mời đang chờ</b><span>${incoming.length}</span></div>
            ${incoming.map((req) => `
              <div class="hub-hist-row">
                <div style="display:flex;align-items:center;gap:10px">
                  <img class="lb-av ${isCustomAvatar(req.from?.avatarId) ? 'is-custom-av' : ''}" src="${resolveAvatarSrc(req.from?.avatarId)}" alt="" />
                  <div><b>${esc(req.from?.displayName || 'Người chơi')}</b><small>@${esc(req.from?.username || '')} · Lv.${req.from?.level || 1}</small></div>
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="prof-av-pill active" data-facc="${esc(req.id)}">Chấp nhận</button>
                  <button type="button" class="prof-av-pill" data-fdec="${esc(req.id)}">Từ chối</button>
                </div>
              </div>`).join('')}
          </div>
        ` : ''}

        <div class="prof-card">
          <div class="prof-card-head"><b>Danh sách bạn bè</b><span>${friends.length} người</span></div>
          ${friends.length === 0
            ? `<div class="hub-empty-box">👥 Chưa có bạn bè nào. Hãy nhập <b>@username</b> ở trên để rủ bạn vào lập băng!</div>`
            : `<div class="hub-friends-grid">
                ${friends.map((f) => {
                  const pr = pLabel(f.id);
                  return `
                    <div class="hub-friend-card">
                      <div class="hf-av-wrap">
                        <img class="${isCustomAvatar(f.avatarId) ? 'is-custom-av' : ''}" src="${resolveAvatarSrc(f.avatarId)}" alt="" />
                        <span class="hf-dot ${pr.cls}"></span>
                      </div>
                      <div class="hf-meta">
                        <b>${esc(f.displayName)}</b>
                        <small>@${esc(f.username)} · Lv.${f.level}</small>
                        <span class="hf-status ${pr.cls}">${pr.txt}</span>
                      </div>
                    </div>`;
                }).join('')}
              </div>`}
        </div>
      </div>
    `;
  }
  if (state.nav === 'profile') {
    const { user, profile } = state.account;
    const bases = state.avatarItems.filter((i) => i.category === 'base_avatar');
    const captainIds = [
      ['base_iron_bart', 'Bart Vỏ Sắt'], ['base_ace_jack', 'Jack Bài Át'],
      ['base_twin_janet', 'Janet Hai Nòng'], ['base_dust_stranger', 'Kẻ Sương Mù'],
      ['base_pickpocket_jesse', 'Jesse Móc Túi'], ['base_ironclad_jules', 'Jules Giáp Thép'],
      ['base_sharp_carl', 'Hoa Tiêu'], ['base_lucky_earl', 'Earl May Mắn'],
      ['base_ghost_paul', 'Paul Tàu Ma'], ['base_vulture_pedro', 'Pedro Nhặt Xác'],
      ['base_hawk_rose', 'Rose Mắt Ưng'], ['base_doc_sid', 'Bác Sĩ Sid'],
      ['base_heavy_slab', 'Slab Pháo Nặng'], ['base_empty_suzy', 'Suzy Tay Trắng'],
      ['base_crow_sam', 'Quạ Đen'], ['base_wild_willy', 'Willy Nổi Loạn'],
    ];
    const resolveAv = (id) => resolveAvatarSrc(id, '/assets/characters/anim_admiral.gif');
    const avIsCustom = isCustomAvatar(profile.avatarId);
    const isGuest = user.authProvider !== 'google';
    const avFilter = state.profAvFilter || 'all';
    const avTypeLabel = avIsCustom
      ? 'Ảnh tải riêng'
      : (profile.avatarId && profile.avatarId.startsWith('base_') ? 'Thuyền trưởng GIF' : 'Vai gốc');
    const customAvId = profile.customAvatarUrl ? `custom:${profile.customAvatarUrl}` : null;
    const pTab = state.profileTab || 'overview';
    const gamesList = (typeof HUB_GAMES !== 'undefined' && Array.isArray(HUB_GAMES)) ? HUB_GAMES : (state.games || []);
    const playedLoanBien = Number(user.gamesPlayed || 0);
    const playedCount = playedLoanBien > 0 ? 1 : 0;
    const friendList = state.friends?.friends || [];
    const totalGames = Math.max(gamesList.length, 9);

    return `
      <div class="prof-shell">
        <div class="prof-banner">
          <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
          <div class="prof-banner-top">
            <div class="prof-id-wrap">
              <div class="prof-avatar-box"><img class="${avIsCustom ? 'is-custom-av' : ''}" src="${resolveAv(profile.avatarId)}" alt="avatar" /></div>
              <div style="min-width:0">
                <h2 class="prof-name">${esc(profile.displayName)}</h2>
                <div class="prof-handle">@${esc(user.username)} · ${user.authProvider === 'google' ? esc(user.email) : 'Tài khoản Khách'}</div>
                <div class="prof-bio">${profile.bio ? esc(profile.bio) : '<span style="color:#a4c0ca;font-style:italic">Chưa có giới thiệu ngắn</span>'}</div>
                <div class="prof-chips">
                  <span class="prof-chip">👥 ${friendList.length} bạn bè</span>
                  <span class="prof-chip gold">Lv.${user.level} · ${user.coins} vàng</span>
                </div>
              </div>
            </div>
            <button type="button" class="prof-edit-btn" id="btn-open-prof-edit">✎ Chỉnh sửa hồ sơ</button>
          </div>
          <div class="prof-tabs">
            <button type="button" class="prof-tab ${pTab === 'overview' ? 'active' : ''}" data-ptab="overview">Tổng quan</button>
            <button type="button" class="prof-tab ${pTab === 'dashboard' ? 'active' : ''}" data-ptab="dashboard">Dashboard</button>
            <button type="button" class="prof-tab ${pTab === 'games' ? 'active' : ''}" data-ptab="games">Games</button>
            <button type="button" class="prof-tab ${pTab === 'friends' ? 'active' : ''}" data-ptab="friends">Bạn bè (${friendList.length})</button>
            <button type="button" class="prof-tab ${pTab === 'shop' ? 'active' : ''}" data-ptab="shop">Cửa hàng &amp; Băng</button>
            <button type="button" class="prof-tab ${pTab === 'ops' ? 'active' : ''}" data-ptab="ops">Hệ thống</button>
          </div>
        </div>

        ${pTab === 'overview' ? `
          <div class="prof-grid">
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Game đã chơi</b><span>${playedCount}/${totalGames}</span></div>
                <div class="prof-games-grid">
                  ${gamesList.map((gm) => {
                    const isPlayed = String(gm.id || '').includes('loan') && playedLoanBien > 0;
                    const iconSrc = gm.icon ? gm.icon : (gm.id === 'loan_bien' ? '/assets/games/loan_bien_logo.png' : `/assets/games/${gm.id}.png`);
                    return `<div class="prof-game-tile ${isPlayed ? '' : 'unplayed'}" title="${gm.name || gm.title || gm.id}"><img src="${iconSrc}" alt="" onerror="this.src='/assets/characters/anim_admiral.gif'" />${isPlayed ? `<span class="prof-game-badge">${playedLoanBien}</span>` : ''}</div>`;
                  }).join('')}
                </div>
              </div>
              <div class="prof-sub-grid">
                <div class="prof-card">
                  <div class="prof-card-head"><b>Xếp hạng</b><span>Loạn Biển</span></div>
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <div><div style="font-size:13px;font-weight:800;color:#f3e6c8">Thắng / Trận</div><div style="font-size:11px;color:#8c98a8">Tỉ lệ: ${playedLoanBien > 0 ? Math.round((user.wins / playedLoanBien) * 100) : 0}%</div></div>
                    <b style="font-size:20px;color:#ffd866">${user.wins}/${playedLoanBien}</b>
                  </div>
                </div>
                <div class="prof-card">
                  <div class="prof-card-head"><b>Bạn bè</b><span>${friendList.length}</span></div>
                  ${friendList.length === 0
                    ? `<div style="font-size:11.5px;color:#8c98a8">Chưa có bạn bè nào.</div>`
                    : friendList.slice(0, 4).map((f) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06)"><span>${esc(f.displayName)}</span><span style="color:#8c98a8">Lv.${f.level}</span></div>`).join('')}
                </div>
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Hoạt động gần nhất</b></div>
                ${playedLoanBien > 0
                  ? `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.04)"><span><b>Loạn Biển</b></span><span style="color:#ffd866">${playedLoanBien} trận</span></div>`
                  : `<div style="font-size:11.5px;color:#8c98a8">Chưa có trận đấu gần đây.</div>`}
              </div>
              <div class="prof-showcase">
                <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
                <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
                <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
                <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
                <div style="font-size:9.5px;font-weight:900;color:#9ec0cc;letter-spacing:0.9px">SHOWCASE</div>
                <div style="font-size:14px;font-weight:900;color:#ffe08a;margin-top:2px">Noel 2026</div>
                <img src="/assets/brand/platform_mascot_dice_xmas.gif" alt="Noel 2026" />
              </div>
            </div>
          </div>
        ` : pTab === 'dashboard' ? (() => {
          const d = state.dashboard;
          const live = state.dashboardLive || { onlineUsers: state.liveOnline?.users || 0, activeRooms: 0, activeGames: 0 };
          if (!d) return `<div class="prof-card"><div style="color:#b7d3dc;font-size:13px">Đang tải dữ liệu thống kê thực tế...</div></div>`;
          const s = d.summary;
          return `
          <div class="dash-kpi-grid">
            <div class="dash-kpi"><span>Thắng / Trận</span><b>${s.wins}/${s.gamesPlayed}</b><small>Tỉ lệ: ${s.winRate}% · ELO <b style="font-size:11px;color:#ffe08a">${s.elo || 1000}</b></small></div>
            <div class="dash-kpi"><span>Cấp độ & XP</span><b>Lv.${s.level}</b><small>${s.xp} XP · Chuỗi ${s.streak}</small></div>
            <div class="dash-kpi"><span>Số dư Vàng</span><b style="color:#ffe08a">${s.coins}</b><small>${d.ledger.length} giao dịch gần nhất</small></div>
            <div class="dash-kpi"><span>Trực tuyến Live</span><b style="color:#52e59f">${live.onlineUsers}</b><small>${live.activeRooms} phòng · ${live.activeGames} trận</small></div>
          </div>
          <div class="prof-grid" style="margin-bottom:14px">
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Nhiệm vụ hôm nay (Reset 00:00 VN)</b><span>${(d.quests || []).filter((q) => q.completed).length}/${(d.quests || []).length}</span></div>
                ${(d.quests || []).map((q) => `
                  <div class="dash-list-row">
                    <div>
                      <b style="color:${q.claimed ? '#9ab9c4' : '#f6efe0'}">${esc(q.title)}</b>
                      <small style="display:block;color:#9ebcc6">Tiến độ: ${q.progress}/${q.target} · +${q.rewardCoins} vàng</small>
                    </div>
                    ${q.claimed
                      ? `<span class="prof-chip" style="padding:3px 8px;font-size:10.5px;color:#52e59f">✓ Đã nhận</span>`
                      : q.completed
                        ? `<button type="button" class="prof-av-pill active" data-claim-quest="${esc(q.id)}">Nhận +${q.rewardCoins}</button>`
                        : `<span style="font-size:11px;color:#8cb0bc">${q.progress}/${q.target}</span>`}
                  </div>`).join('')}
                <form id="gift-redeem-form" style="display:flex;gap:8px;margin-top:12px">
                  <input id="gift-code-input" class="prof-input" style="padding:7px 10px;font-size:12px" placeholder="Nhập mã quà tặng (VD: NOEL2026)" maxlength="24" />
                  <button type="submit" class="prof-av-pill active" style="white-space:nowrap;padding:0 14px">Đổi quà</button>
                </form>
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Thành tựu</b><span>${(d.achievements || []).filter((a) => a.unlocked).length}/${(d.achievements || []).length}</span></div>
                ${(d.achievements || []).map((a) => `
                  <div class="dash-list-row" style="opacity:${a.unlocked ? 1 : 0.52}">
                    <div>
                      <b>${a.unlocked ? '🏆' : '🔒'} ${esc(a.title)}</b>
                      <small style="display:block;color:#9ebcc6">${esc(a.desc)}</small>
                    </div>
                    <span style="color:#ffe08a;font-size:11px;font-weight:800">+${a.rewardCoins}</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>
          <div class="prof-grid">
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Thống kê theo Vai trò</b><span>Dữ liệu thật</span></div>
                ${d.byRole.length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có trận đấu nào.</div>` : d.byRole.map((r) => {
                  const pct = r.played ? Math.round((r.wins / r.played) * 100) : 0;
                  return `<div class="dash-bar-row"><span>${ROLE_VI[r.role] || r.role}</span><div class="dash-bar-track"><div class="dash-bar-fill" style="width:${pct}%"></div></div><b>${r.wins}/${r.played} (${pct}%)</b></div>`;
                }).join('')}
              </div>
              <div class="prof-card">
                <div class="prof-card-head"><b>Biến động Vàng (Wallet Ledger)</b><button type="button" class="prof-av-pill" id="btn-dash-refresh">↻ Làm mới</button></div>
                ${d.ledger.length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có giao dịch vàng.</div>` : d.ledger.slice(0, 8).map((l) => `
                  <div class="dash-list-row">
                    <span>${l.reason}</span>
                    <b style="color:${l.delta >= 0 ? '#52e59f' : '#ff8e88'}">${l.delta >= 0 ? '+' : ''}${l.delta} (còn ${l.balanceAfter})</b>
                  </div>`).join('')}
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Thuyền trưởng hay dùng</b><span>${d.byCaptain.length}</span></div>
                ${d.byCaptain.length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có dữ liệu thuyền trưởng.</div>` : d.byCaptain.map((c) => `
                  <div class="dash-list-row"><span><b>${esc(c.name)}</b></span><span style="color:#ffe08a">${c.wins}/${c.played} thắng</span></div>`).join('')}
              </div>
              <div class="prof-card">
                <div class="prof-card-head"><b>Lịch sử trận &amp; Replay</b><span>${(d.recentMatches || []).length} trận</span></div>
                ${(d.recentMatches || []).length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có trận đấu gần đây.</div>` : (d.recentMatches || []).slice(0, 6).map((m) => `
                  <div class="dash-list-row">
                    <div>
                      <b style="color:${m.won ? '#52e59f' : '#ff8e88'}">${m.won ? 'Thắng' : 'Thua'}</b> · ${esc(ROLE_VI[m.role] || m.role)} · <small style="color:#9ebcc6">V${m.rounds}</small>
                      <small style="display:block;color:#8cb0bc">Phòng ${esc(m.roomCode)}</small>
                    </div>
                    <button type="button" class="prof-av-pill active" data-open-replay="${esc(m.id)}">▶ Replay</button>
                  </div>`).join('')}
              </div>
              <div class="prof-card">
                <div class="prof-card-head"><b>Thiết bị đang đăng nhập</b><button type="button" class="prof-av-pill" id="btn-revoke-others">Đăng xuất khác</button></div>
                ${d.sessions.map((ss) => `
                  <div class="dash-list-row" style="flex-direction:column;align-items:flex-start;gap:2px">
                    <div style="display:flex;justify-content:space-between;width:100%"><b style="color:${ss.isCurrent ? '#52e59f' : '#e6f2f6'}">${ss.isCurrent ? '● Thiết bị này' : 'Thiết bị khác'}</b><small style="color:#9ebcc6">${ss.ip}</small></div>
                    <small style="color:#8cb0bc;font-size:10.5px">${(ss.userAgent || '').slice(0, 56)}</small>
                  </div>`).join('')}
              </div>
            </div>
          </div>`;
        })() : pTab === 'ops' ? (() => {
          if (state.opsError) return `<div class="prof-card"><div style="color:#ffd08a;font-size:13px">🔒 ${esc(state.opsError)}</div></div>`;
          const t = state.opsTelemetry;
          if (!t) return `<div class="prof-card"><div style="color:#b7d3dc;font-size:13px">Đang đọc thông số máy chủ thực tế...</div></div>`;
          const upMin = Math.floor(t.uptimeSec / 60);
          return `
          <div class="dash-kpi-grid">
            <div class="dash-kpi"><span>Kết nối WS</span><b style="color:#52e59f">${t.live.onlineConnections}</b><small>${t.live.onlineUsers} người dùng</small></div>
            <div class="dash-kpi"><span>Bộ nhớ Host</span><b>${t.memoryMB.rss} MB</b><small>Heap ${t.memoryMB.heapUsed} MB · ${t.cpuCount} CPU</small></div>
            <div class="dash-kpi"><span>Ổ đĩa Avatar</span><b>${t.avatarDisk.totalMB} MB</b><small>${t.avatarDisk.fileCount} ảnh đã nén</small></div>
            <div class="dash-kpi"><span>Sao lưu DB</span><b>${t.backups.count} bản</b><small>Chế độ: ${t.databaseMode}</small></div>
          </div>
          <div class="prof-card">
            <div class="prof-card-head">
              <b>Trạng thái hệ thống Host (Live · Uptime ${upMin} phút · Node ${t.nodeVersion})</b>
              <div style="display:flex;gap:6px">
                <button type="button" class="prof-av-pill" id="btn-ops-refresh">↻ Làm mới</button>
                <button type="button" class="prof-av-pill active" id="btn-ops-backup">💾 Sao lưu ngay</button>
              </div>
            </div>
            <div class="dash-kpi-grid" style="margin-bottom:0">
              <div class="dash-mini-stat"><span>Users</span><b>${t.db.users}</b></div>
              <div class="dash-mini-stat"><span>Sessions</span><b>${t.db.activeSessions}</b></div>
              <div class="dash-mini-stat"><span>Matches</span><b>${t.db.matches}</b></div>
              <div class="dash-mini-stat"><span>Ledger</span><b>${t.db.ledgerEntries}</b></div>
            </div>
            <div style="font-size:11.5px;color:#9ebcc6;margin-top:10px">Backup gần nhất: <b style="color:#e6f2f6">${esc(t.backups.latest || 'Chưa có')}</b> · Tự động dọn phiên hết hạn &amp; ảnh mồ côi mỗi 1 giờ · sao lưu mỗi 24 giờ.</div>
          </div>
          <div class="prof-grid" style="margin-top:14px">
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Quản lý Mã Quà Tặng (Gift Codes)</b><span>${(state.opsGifts || []).length} mã</span></div>
                <form id="ops-gift-create-form" style="display:grid;grid-template-columns:1fr 90px 76px auto;gap:6px;margin-bottom:10px">
                  <input id="ops-gift-code" class="prof-input" style="padding:7px 9px;font-size:12px" placeholder="MÃ (VD: NOEL2026)" maxlength="24" />
                  <input id="ops-gift-coins" class="prof-input" style="padding:7px 9px;font-size:12px" type="number" min="10" max="10000" value="200" />
                  <input id="ops-gift-max" class="prof-input" style="padding:7px 9px;font-size:12px" type="number" min="1" max="10000" value="50" />
                  <button type="submit" class="prof-av-pill active" style="padding:0 12px">Tạo</button>
                </form>
                ${(state.opsGifts || []).length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có mã quà tặng nào.</div>` : (state.opsGifts || []).slice(0, 8).map((g) => `
                  <div class="dash-list-row">
                    <span><b style="color:#ffe08a">${esc(g.code)}</b> · +${g.rewardCoins} vàng</span>
                    <small style="color:#9ebcc6">${(g.usedBy || []).length}/${g.maxUses} lượt</small>
                  </div>`).join('')}
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Hàng đợi Báo cáo vi phạm</b><span>${t.db.openReports || 0} đang mở</span></div>
                ${(state.opsReports || []).length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Không có báo cáo nào.</div>` : (state.opsReports || []).slice(0, 8).map((rp) => `
                  <div class="dash-list-row">
                    <div>
                      <b>${esc(rp.reason)}</b> <small style="color:${rp.status === 'open' ? '#ffd08a' : '#9ab9c4'}">(${rp.status})</small>
                      <small style="display:block;color:#9ebcc6">${esc(rp.detail || '—')}</small>
                    </div>
                    ${rp.status === 'open' ? `
                      <div style="display:flex;gap:4px">
                        <button type="button" class="prof-av-pill active" data-resolve-rp="${esc(rp.id)}" data-rp-status="resolved">Xử lý</button>
                        <button type="button" class="prof-av-pill" data-resolve-rp="${esc(rp.id)}" data-rp-status="dismissed">Bỏ qua</button>
                      </div>` : ''}
                  </div>`).join('')}
              </div>
            </div>
          </div>`;
        })() : pTab === 'shop' ? `
          <div class="prof-grid">
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Cửa hàng Mũ &amp; Khung viền</b><span style="color:#ffe08a">🪙 ${user.coins} vàng</span></div>
                ${(state.shopItems || []).length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Đang tải cửa hàng...</div>` : (state.shopItems || []).map((it) => `
                  <div class="dash-list-row">
                    <div style="display:flex;align-items:center;gap:10px">
                      <span style="width:28px;height:28px;border-radius:7px;background:${esc(it.color)};border:1.5px solid #e2b85b;display:inline-block"></span>
                      <div><b>${esc(it.name)}</b><small style="display:block;color:#9ebcc6">${it.category === 'hat' ? 'Mũ' : 'Khung viền'} · ${it.priceCoins} vàng</small></div>
                    </div>
                    ${it.equipped
                      ? `<span class="prof-chip" style="padding:3px 8px;font-size:10.5px;color:#52e59f">✓ Đang đeo</span>`
                      : it.owned
                        ? `<button type="button" class="prof-av-pill active" data-equip-cat="${esc(it.category)}" data-equip-id="${esc(it.id)}">Trang bị</button>`
                        : `<button type="button" class="prof-av-pill" data-buy-item="${esc(it.id)}">Mua ${it.priceCoins}🪙</button>`}
                  </div>`).join('')}
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>Băng Hải Tặc (Clans)</b><span>${(state.clans || []).length} băng</span></div>
                ${state.myClan ? `
                  <div style="margin-bottom:10px;padding:10px;border-radius:8px;background:rgba(226,184,91,0.12);border:1px solid rgba(226,184,91,0.4)">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <b><span style="color:#ffe08a">[${esc(state.myClan.tag)}]</span> ${esc(state.myClan.name)}</b>
                      <button type="button" class="prof-av-pill" id="btn-leave-clan">Rời băng</button>
                    </div>
                    <div style="margin-top:8px">
                      ${state.myClan.members.map((m) => `<div class="dash-list-row"><span>${m.isLeader ? '👑 ' : ''}${esc(m.displayName)}</span><small style="color:#ffe08a">ELO ${m.elo}</small></div>`).join('')}
                    </div>
                  </div>
                ` : `
                  <form id="clan-create-form" style="display:grid;grid-template-columns:1fr 78px auto;gap:6px;margin-bottom:10px">
                    <input id="clan-name" class="prof-input" style="padding:7px 9px;font-size:12px" placeholder="Tên băng mới" maxlength="32" />
                    <input id="clan-tag" class="prof-input" style="padding:7px 9px;font-size:12px" placeholder="TAG" maxlength="5" />
                    <button type="submit" class="prof-av-pill active" style="padding:0 12px">Lập</button>
                  </form>
                `}
                ${(state.clans || []).length === 0 ? `<div style="font-size:12px;color:#9ebcc6">Chưa có băng nào. Hãy là người đầu tiên lập băng!</div>` : (state.clans || []).map((c) => `
                  <div class="dash-list-row">
                    <div><b><span style="color:#ffe08a">[${esc(c.tag)}]</span> ${esc(c.name)}</b><small style="display:block;color:#9ebcc6">Trưởng băng: ${esc(c.leaderName)} · ${c.memberCount}/30 thành viên</small></div>
                    ${!state.myClan ? `<button type="button" class="prof-av-pill active" data-join-clan="${esc(c.id)}">Gia nhập</button>` : ''}
                  </div>`).join('')}
              </div>
            </div>
          </div>
        ` : pTab === 'games' ? `
          <div class="prof-card">
            <div class="prof-card-head"><b>Thống kê theo trò chơi</b></div>
            <div style="display:flex;justify-content:space-between;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04);font-size:12.5px">
              <span><b>Loạn Biển</b> (Chuẩn BANG!)</span>
              <span style="color:#ffd866;font-weight:800">${user.wins} thắng / ${playedLoanBien} trận</span>
            </div>
          </div>
        ` : `
          <div class="prof-card">
            <div class="prof-card-head"><b>Danh sách bạn bè</b><span>${friendList.length}</span></div>
            ${friendList.length === 0
              ? `<div style="font-size:12px;color:#8c98a8">Chưa có bạn bè nào. Hãy vào mục Kết bạn để thêm @username.</div>`
              : friendList.map((f) => `<div style="display:flex;justify-content:space-between;padding:7px 8px;border-radius:7px;background:rgba(255,255,255,0.04);margin-bottom:6px;font-size:12.5px"><span><b>${esc(f.displayName)}</b> <small style="color:#8c98a8">@${esc(f.username)}</small></span><span style="color:#ffd866">Lv.${f.level}</span></div>`).join('')}
          </div>
        `}
      </div>

      ${state.activeReplay ? `
        <div class="modal-bg" id="replay-modal-bg">
          <div class="prof-edit-modal" style="max-width:620px">
            <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
            <div class="prof-edit-head">
              <div>
                <h3 class="prof-edit-title">▶ Replay Phòng ${esc(state.activeReplay.roomCode)}</h3>
                <div class="prof-edit-sub">${esc(state.activeReplay.winnerLabel || 'Kết thúc')} · ${state.activeReplay.rounds} vòng${state.activeReplay.mvp ? ` · MVP: ${esc(state.activeReplay.mvp.name)}` : ''}</div>
              </div>
              <button type="button" class="prof-edit-close" id="btn-close-replay">✕</button>
            </div>
            <div style="max-height:320px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
              ${(state.activeReplay.events || []).length === 0
                ? `<div style="color:#9ebcc6;font-size:12.5px">Trận đấu này diễn ra trước khi bật ghi nhật ký Replay.</div>`
                : state.activeReplay.events.map((ev, idx) => `<div class="dash-list-row" style="font-size:12px"><span style="color:#ffe08a;font-weight:800">#${idx + 1}</span><span style="flex:1;margin-left:8px">${esc(ev.text || ev.message || JSON.stringify(ev))}</span></div>`).join('')}
            </div>
          </div>
        </div>
      ` : ''}
      ${state.profEditOpen ? `
        <div class="modal-bg" id="prof-edit-bg">
          <div class="prof-edit-modal">
            <img class="prof-corner tl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/ui/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/ui/prof_corner.png" alt="" />
            <div class="prof-edit-head">
              <div>
                <h3 class="prof-edit-title">✎ Chỉnh sửa hồ sơ</h3>
                <div class="prof-edit-sub">Cập nhật tên, giới thiệu và tải ảnh đại diện dùng riêng</div>
              </div>
              <button type="button" class="prof-edit-close" id="btn-close-prof-edit" title="Đóng">✕</button>
            </div>
            <div class="prof-edit-body">
              <div class="prof-edit-left">
                <div class="prof-preview-card">
                  <div class="prof-preview-frame">
                    <img class="prof-preview-img ${avIsCustom ? 'is-custom-av' : ''}" src="${resolveAv(profile.avatarId)}" alt="Xem trước avatar" />
                  </div>
                  <div class="prof-preview-meta">
                    <span class="prof-preview-badge">${avTypeLabel}</span>
                    ${isGuest
                      ? `<button type="button" class="prof-upload-btn is-locked" id="btn-upload-avatar-locked">🔒 Tải ảnh riêng</button>`
                      : `<button type="button" class="prof-upload-btn" id="btn-upload-avatar">⬆ Tải ảnh riêng</button>
                         <input type="file" id="prof-av-file" accept="image/png,image/jpeg,image/gif,image/webp" hidden />`}
                    <div id="prof-upload-warn" class="prof-upload-hint" style="display:none;color:#ffd08a"></div>
                  </div>
                </div>
                <form id="profile-form" class="prof-edit-form">
                  <label class="prof-field-label" for="prof-name">Tên hiển thị</label>
                  <input id="prof-name" class="prof-input" value="${esc(profile.displayName)}" maxlength="40" placeholder="Nhập tên hiển thị" />
                  <label class="prof-field-label" for="prof-username">ID người dùng (@handle) ${isGuest ? '<span style="color:#ffd08a;font-size:10.5px">· Cần Gmail</span>' : ''}</label>
                  <div class="prof-handle-input-wrap ${isGuest ? 'is-locked' : ''}">
                    <span class="prof-at-prefix">@</span>
                    <input id="prof-username" class="prof-input" value="${esc(user.username)}" maxlength="24" placeholder="vd: congkhiem3009" ${isGuest ? 'disabled title="Đăng nhập Gmail để đổi ID"' : ''} />
                  </div>
                  <label class="prof-field-label" for="prof-bio">Giới thiệu ngắn</label>
                  <textarea id="prof-bio" class="prof-textarea" rows="3" maxlength="200" placeholder="Ví dụ: Thuyền trưởng chuyên săn hải tặc...">${esc(profile.bio || '')}</textarea>
                  <button class="prof-save-btn" type="submit">✓ Lưu hồ sơ</button>
                </form>
                <button type="button" class="prof-logout-btn" id="btn-logout">Đăng xuất tài khoản</button>
              </div>
              <div class="prof-edit-right">
                <div class="prof-av-head">
                  <span>Bộ sưu tập Avatar</span>
                  <div class="prof-av-filters">
                    <button type="button" class="prof-av-pill ${avFilter === 'all' ? 'active' : ''}" data-avf="all">Tất cả</button>
                    <button type="button" class="prof-av-pill ${avFilter === 'base' ? 'active' : ''}" data-avf="base">Vai (4)</button>
                    <button type="button" class="prof-av-pill ${avFilter === 'captains' ? 'active' : ''}" data-avf="captains">Thuyền trưởng (16)</button>
                  </div>
                </div>
                <div class="prof-av-grid-wide">
                  ${customAvId && avFilter === 'all' ? `
                    <div class="prof-av-opt is-custom-opt ${profile.avatarId === customAvId ? 'selected' : ''}" data-av="${customAvId}">
                      <img class="is-custom-av" src="${profile.customAvatarUrl}" alt="Ảnh của bạn" />
                      <span>Ảnh của bạn</span>
                    </div>
                  ` : ''}
                  ${(avFilter === 'all' || avFilter === 'base') ? bases.map((i) => `<div class="prof-av-opt ${profile.avatarId === i.id ? 'selected' : ''}" data-av="${i.id}"><img src="${AVATAR_SPRITE[i.id]}" alt="${i.name}" /><span>${i.name}</span></div>`).join('') : ''}
                  ${(avFilter === 'all' || avFilter === 'captains') ? captainIds.map(([cid, cname]) => `<div class="prof-av-opt ${profile.avatarId === cid ? 'selected' : ''}" data-av="${cid}"><img src="/assets/characters/${cid}.gif" alt="${cname}" /><span>${cname}</span></div>`).join('') : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }
  const s = state.account.settings;
  return `
    <div class="panel-wide">
      <div class="panel-title">Âm thanh & Mic</div>
      <div class="setting-row"><span>Âm lượng tổng</span><div class="stepper"><button id="vol-d">-</button><b>${s.masterVolume}%</b><button id="vol-u">+</button></div></div>
      <div class="setting-row"><span>Tiếng game</span><label class="switch"><input type="checkbox" data-tg="sfxEnabled" ${s.sfxEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
      <div class="setting-row"><span>UI</span><label class="switch"><input type="checkbox" data-tg="uiSoundEnabled" ${s.uiSoundEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
      <div class="setting-row"><span>Nhạc nền</span><label class="switch"><input type="checkbox" data-tg="bgmEnabled" ${s.bgmEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
      <div class="setting-row"><span>Rung</span><label class="switch"><input type="checkbox" data-tg="hapticsEnabled" ${s.hapticsEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
      <div class="setting-row"><span>Lọc ồn</span><select id="ns-sel" style="width:120px"><option value="off" ${s.noiseSuppression === 'off' ? 'selected' : ''}>Tắt</option><option value="light" ${s.noiseSuppression === 'light' ? 'selected' : ''}>Nhẹ</option><option value="strong" ${s.noiseSuppression === 'strong' ? 'selected' : ''}>Mạnh</option></select></div>
      <div class="setting-row"><span>Thử micro</span><div style="display:flex;align-items:center;gap:8px;width:210px"><div class="vu-bar"><div class="vu-fill" id="vu-fill" style="width:${state.micLevel}%"></div></div><button class="btn ${state.micTesting ? 'btn-danger' : 'btn-ghost'} btn-sm" id="btn-mic-test">${state.micTesting ? 'Dừng' : 'Thử'}</button></div></div>
      <div class="setting-row"><span>Âm lượng thoại</span><div class="stepper"><button id="vv-d">-</button><b>${s.voiceVolume}%</b><button id="vv-u">+</button></div></div>
    </div>
  `;
}

function render() {
  if (!state.account) {
    appEl.innerHTML = `${state.toast ? `<div class="toast">${state.toast}</div>` : ''}${renderLogin()}`;
    document.getElementById('btn-open-gmail')?.addEventListener('click', () => { state.showGmailForm = !state.showGmailForm; render(); });
    document.getElementById('btn-guest')?.addEventListener('click', loginGuest);
    document.getElementById('gmail-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      loginGmail(document.getElementById('gmail-email').value, document.getElementById('gmail-name').value);
    });
    mountGoogleSignInButton();
    return;
  }

  if (state.room?.game) {
    appEl.innerHTML = `${state.toast ? `<div class="toast">${state.toast}</div>` : ''}${renderTabletop()}`;
    document.getElementById('btn-leave-room')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
    document.getElementById('btn-leave-room-end')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
    const toggleFullscreen = () => {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch {}
    };
    document.getElementById('btn-fullscreen-toggle')?.addEventListener('click', toggleFullscreen);
    document.getElementById('btn-util-full')?.addEventListener('click', toggleFullscreen);
    document.getElementById('btn-sim-open')?.addEventListener('click', () => runHubSimulation(6, 30));
    document.getElementById('btn-sim-close')?.addEventListener('click', () => { state.simOpen = false; render(); });
    document.getElementById('sim-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'sim-modal-bg') { state.simOpen = false; render(); } });
    document.querySelectorAll('[data-sim-p]').forEach((b) => b.addEventListener('click', () => runHubSimulation(Number(b.dataset.simP), 30)));
    document.getElementById('btn-sound-toggle')?.addEventListener('click', () => { state.soundOn = state.soundOn === false ? true : false; playHubFoley('card'); render(); });
    document.getElementById('btn-barrel-check')?.addEventListener('click', () => { playHubFoley('chime'); wsSend({ type: 'barrel_check' }); });
    document.getElementById('btn-table-zoom')?.addEventListener('click', () => {
      const steps = [1, 1.15, 1.3];
      const cur = state.tableZoom || 1;
      state.tableZoom = steps[(steps.indexOf(cur) + 1) % steps.length];
      render();
    });
    document.getElementById('btn-peek-role')?.addEventListener('click', () => { state.showReveal = true; render(); });
    document.getElementById('btn-role-chip')?.addEventListener('click', () => { state.showReveal = true; render(); });
    document.getElementById('reveal-modal')?.addEventListener('click', () => { state.showReveal = false; render(); });
    const safeSend = (payload) => {
      if (state.isSubmitting) return;
      state.isSubmitting = true;
      wsSend(payload);
      setTimeout(() => { state.isSubmitting = false; }, 320);
    };
    document.getElementById('btn-win-leave')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
    document.getElementById('btn-sid-heal')?.addEventListener('click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      if (!me || me.hand.length < 2) return;
      playHubFoley('chime');
      safeSend({ type: 'use_sid_heal', uid1: me.hand[0].uid, uid2: me.hand[1].uid });
    });
    document.getElementById('btn-pick-cancel')?.addEventListener('click', () => { state.pickTarget = null; render(); });
    document.querySelectorAll('[data-pick-zone]').forEach((b) => b.addEventListener('click', () => {
      const pt = state.pickTarget;
      if (!pt) return;
      const choice = b.dataset.pickZone === 'inPlay'
        ? { zone: 'inPlay', cardUid: b.dataset.pickUid }
        : { zone: 'hand' };
      state.pickTarget = null;
      state.selectedCardUid = null;
      playHubFoley('cannon');
      safeSend({ type: 'play_card', cardUid: pt.cardUid, targetId: pt.targetId, choice });
    }));
    document.getElementById('btn-discard-cancel')?.addEventListener('click', () => { state.discardPick = false; state.discardChosen = []; render(); });
    document.querySelectorAll('[data-disc-uid]').forEach((b) => b.addEventListener('click', () => {
      const uid = b.dataset.discUid;
      const cur = new Set(state.discardChosen || []);
      if (cur.has(uid)) cur.delete(uid); else cur.add(uid);
      state.discardChosen = [...cur];
      render();
    }));
    document.getElementById('btn-discard-confirm')?.addEventListener('click', () => {
      const chosen = state.discardChosen || [];
      state.discardPick = false;
      state.discardChosen = [];
      state.selectedCardUid = null;
      safeSend({ type: 'end_turn', discardUids: chosen });
    });
    document.getElementById('btn-end-turn')?.addEventListener('click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      if (me && me.hand.length > me.hp) {
        state.discardPick = true;
        state.discardChosen = [];
        render();
        return;
      }
      state.selectedCardUid = null;
      safeSend({ type: 'end_turn' });
    });
    document.getElementById('btn-take-hit')?.addEventListener('click', () => safeSend({ type: 'respond_attack' }));
    document.getElementById('btn-util-snd')?.addEventListener('click', () => { state.soundOn = state.soundOn === false ? true : false; playHubFoley('card'); render(); });
    document.getElementById('btn-util-zoom')?.addEventListener('click', () => {
      const steps = [1, 1.15, 1.3];
      const cur = state.tableZoom || 1;
      state.tableZoom = steps[(steps.indexOf(cur) + 1) % steps.length];
      render();
    });
    document.getElementById('btn-util-sim')?.addEventListener('click', () => runHubSimulation(6, 30));
    document.getElementById('btn-cancel-sel')?.addEventListener('click', () => { state.selectedCardUid = null; render(); });
    document.getElementById('btn-confirm-play')?.addEventListener('click', () => {
      if (!state.selectedCardUid) return;
      const uid = state.selectedCardUid;
      state.selectedCardUid = null;
      playHubFoley('cannon');
      safeSend({ type: 'play_card', cardUid: uid });
    });
    document.getElementById('btn-confirm-def')?.addEventListener('click', () => {
      if (!state.selectedCardUid) return;
      const uid = state.selectedCardUid;
      state.selectedCardUid = null;
      playHubFoley('chime');
      safeSend({ type: 'respond_attack', dodgeCardUid: uid });
    });
    document.querySelectorAll('[data-card]').forEach((el) => el.addEventListener('click', () => {
      const uid = el.dataset.card;
      const g = state.room.game;
      playHubFoley('card');
      if (g.phase === 'awaiting_response' && g.pending?.targetId === state.room.youId) {
        state.selectedCardUid = state.selectedCardUid === uid ? null : uid;
        render();
        return;
      }
      if (g.turnPlayerId !== state.room.youId) return;
      state.selectedCardUid = state.selectedCardUid === uid ? null : uid;
      render();
    }));
    document.querySelectorAll('[data-seat]').forEach((el) => el.addEventListener('click', () => {
      if (!state.selectedCardUid) return;
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      const sel = me?.hand.find((c) => c.uid === state.selectedCardUid);
      const tp = state.room.game.players.find((p) => p.id === el.dataset.seat);
      if (sel && tp && (sel.id === 'rustle' || sel.id === 'snatch') && (tp.inPlay?.length > 0 || tp.handCount > 0)) {
        state.pickTarget = { cardUid: state.selectedCardUid, targetId: tp.id };
        render();
        return;
      }
      playHubFoley('cannon');
      safeSend({ type: 'play_card', cardUid: state.selectedCardUid, targetId: el.dataset.seat });
      state.selectedCardUid = null;
    }));
    return;
  }

  const inWaitingRoom = Boolean(state.room && !state.room.game);
  const content = state.room ? renderWaitingRoom() : (state.nav === 'play' ? renderPlayHome() : renderSecondary());
  appEl.innerHTML = `
    ${inWaitingRoom ? '' : `
      <div class="garland-lights" aria-hidden="true">
        ${['#d83a44','#f0c45c','#2e9b64','#d9f3ff','#d83a44','#f0c45c','#2e9b64','#d9f3ff','#d83a44','#f0c45c','#2e9b64','#d9f3ff']
          .map((c, i) => `<span class="garland-bulb" style="background:${c};box-shadow:0 0 8px ${c};animation-delay:${i * 0.18}s"></span>`).join('')}
      </div>
    `}
    ${state.toast ? `<div class="toast">${state.toast}</div>` : ''}
    <div class="hub-layout ${inWaitingRoom ? 'in-pirate-lobby' : ''}">
      ${inWaitingRoom ? '' : renderRail()}
      <main class="main-stage ${inWaitingRoom ? 'pirate-stage' : ''}">${content}</main>
    </div>
    ${inWaitingRoom ? '' : renderWorldDock()}
    ${renderDockPopovers()}
    ${renderLobbyDrawer()}
    ${renderSettingsModal()}
  `;

  document.getElementById('rail-home')?.addEventListener('click', () => { state.nav = 'play'; state.room = null; state.dockPanel = null; render(); });
  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => { state.nav = b.dataset.nav; state.dockPanel = null; refreshHubData(); }));
  document.querySelectorAll('[data-dock]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = b.dataset.dock;
    state.dockPanel = state.dockPanel === next ? null : next;
    render();
  }));
  document.querySelectorAll('[data-dock-close]').forEach((b) => b.addEventListener('click', () => { state.dockPanel = null; render(); }));
  document.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => { state.friendsTab = b.dataset.ftab; render(); }));
  document.getElementById('pop-friend-search')?.addEventListener('input', (e) => {
    state.friendSearch = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const next = document.getElementById('pop-friend-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
  document.getElementById('pop-goto-friends')?.addEventListener('click', () => { state.dockPanel = null; state.nav = 'friends'; refreshHubData(); });
  document.getElementById('inbox-filter-btn')?.addEventListener('click', () => {
    state.inboxFilter = state.inboxFilter === 'all' ? 'unread' : 'all';
    render();
  });
  document.querySelectorAll('[data-mail-id]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.mailId;
    if (!state.readMailIds.includes(id)) {
      state.readMailIds = [...state.readMailIds, id];
      localStorage.setItem('lb_read_mail', JSON.stringify(state.readMailIds));
      persistUiSetting({ readMailIds: state.readMailIds });
    }
    notify('Đã mở thông báo');
  }));
  document.getElementById('btn-read-all')?.addEventListener('click', () => {
    state.readMailIds = SYSTEM_INBOX.map((m) => m.id);
    localStorage.setItem('lb_read_mail', JSON.stringify(state.readMailIds));
    persistUiSetting({ readMailIds: state.readMailIds });
    notify('Đã đánh dấu đọc hết thư');
  });
  document.getElementById('menu-open-settings')?.addEventListener('click', () => {
    state.dockPanel = null;
    state.settingsModalOpen = true;
    render();
  });
  document.getElementById('menu-toggle-sidebar')?.addEventListener('click', () => {
    state.sidebarExpanded = !state.sidebarExpanded;
    localStorage.setItem('lb_sidebar_expanded', state.sidebarExpanded ? '1' : '0');
    persistUiSetting({ sidebarExpanded: state.sidebarExpanded });
    state.dockPanel = null;
    render();
  });
  document.getElementById('menu-logout')?.addEventListener('click', () => { state.dockPanel = null; logout(); });
  document.getElementById('btn-settings-x')?.addEventListener('click', () => { state.settingsModalOpen = false; render(); });
  document.getElementById('btn-settings-close')?.addEventListener('click', () => { state.settingsModalOpen = false; render(); });
  document.getElementById('settings-modal-bg')?.addEventListener('click', (e) => {
    if (e.target.id === 'settings-modal-bg') { state.settingsModalOpen = false; render(); }
  });
  document.getElementById('set-invite-pref')?.addEventListener('change', (e) => {
    state.invitePref = e.target.value;
    localStorage.setItem('lb_invite_pref', state.invitePref);
    persistUiSetting({ invitePref: state.invitePref });
    notify('Đã lưu cài đặt nhận lời mời');
  });
  document.getElementById('btn-enable-notif')?.addEventListener('click', async () => {
    if (typeof Notification === 'undefined') return notify('Trình duyệt không hỗ trợ thông báo.');
    const perm = await Notification.requestPermission();
    state.browserNotif = perm;
    notify(perm === 'granted' ? 'Đã bật thông báo trình duyệt!' : 'Bạn đã từ chối quyền thông báo.');
  });
  document.getElementById('tg-snow')?.addEventListener('change', (e) => {
    state.snowEnabled = e.target.checked;
    localStorage.setItem('lb_snow_enabled', state.snowEnabled ? '1' : '0');
    persistUiSetting({ snowEnabled: state.snowEnabled });
    const c = document.getElementById('snow-canvas');
    if (c) c.style.display = state.snowEnabled ? 'block' : 'none';
    notify(state.snowEnabled ? 'Đã bật tuyết rơi' : 'Đã tắt tuyết rơi');
  });
  document.querySelectorAll('[data-btab]').forEach((b) => b.addEventListener('click', () => { state.boardTab = b.dataset.btab; render(); }));
  document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.catalogCat = b.dataset.cat; render(); }));
  document.querySelectorAll('[data-toast]').forEach((b) => b.addEventListener('click', () => notify(b.dataset.toast)));
  document.getElementById('game-filter-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.filterMenuOpen = !state.filterMenuOpen;
    render();
  });
  document.querySelectorAll('[data-gfilter]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    state.gameFilter = b.dataset.gfilter;
    state.filterMenuOpen = false;
    render();
  }));
  document.getElementById('world-toggle')?.addEventListener('click', () => { state.worldOpen = !state.worldOpen; render(); });
  document.getElementById('world-edge-toggle')?.addEventListener('click', () => { state.worldOpen = !state.worldOpen; render(); });

  const createRoom = (isPrivate) => wsSend({
    type: 'create_room', gameId: 'loan_bien', isPrivate,
    userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName,
    avatarId: state.account.profile.avatarId,
  });
  document.getElementById('btn-create-public')?.addEventListener('click', () => createRoom(false));
  document.getElementById('btn-create-private')?.addEventListener('click', () => createRoom(true));
  document.getElementById('btn-empty-create')?.addEventListener('click', () => createRoom(false));
  document.querySelectorAll('[data-launch-game]').forEach((b) => b.addEventListener('click', () => createRoom(false)));
  document.getElementById('btn-join-code')?.addEventListener('click', () => {
    const code = document.getElementById('join-code-input').value.trim().toUpperCase();
    if (!code) return notify('Nhập mã phòng 6 ký tự.');
    wsSend({ type: 'join_room', code, userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName, avatarId: state.account.profile.avatarId });
  });
  document.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => {
    wsSend({ type: 'join_room', code: b.dataset.join, userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName, avatarId: state.account.profile.avatarId });
  }));

  document.getElementById('btn-leave-room')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
  document.getElementById('btn-add-bot')?.addEventListener('click', () => wsSend({ type: 'add_bot' }));
  document.getElementById('btn-toggle-ready')?.addEventListener('click', () => wsSend({ type: 'toggle_ready' }));
  document.getElementById('btn-toggle-privacy')?.addEventListener('click', () => wsSend({ type: 'toggle_privacy' }));
  document.querySelectorAll('[data-remove-bot]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    wsSend({ type: 'kick_player', targetId: b.dataset.removeBot });
  }));
  document.getElementById('btn-start-game')?.addEventListener('click', () => wsSend({ type: 'start_game' }));
  document.getElementById('btn-copy-code')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(state.room.roomCode);
    state.inviteTipVisible = false;
    clearTimeout(inviteTipTimer);
    notify(`Đã sao chép ${state.room.roomCode}`);
  });
  document.getElementById('btn-dismiss-invite-tip')?.addEventListener('click', dismissInviteTip);
  document.querySelectorAll('[data-toggle-exp]').forEach((b) => b.addEventListener('click', () => wsSend({ type: 'toggle_expansion', expansionId: b.dataset.toggleExp })));

  document.getElementById('world-chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('world-chat-input');
    if (!input.value.trim()) return;
    await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text: input.value.trim() }) });
    input.value = '';
    await refreshHubData();
  });
  document.getElementById('room-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('room-chat-input');
    if (!input.value.trim()) return;
    wsSend({ type: 'chat_message', scope: 'room', text: input.value.trim() });
    input.value = '';
  });
  document.querySelectorAll('[data-lctab]').forEach((b) => b.addEventListener('click', () => {
    state.lobbyChatTab = b.dataset.lctab;
    render();
  }));
  document.getElementById('btn-tool-chat')?.addEventListener('click', () => {
    state.lobbyChatOpen = !state.lobbyChatOpen;
    if (state.lobbyChatOpen) state.roomUnreadCount = 0;
    render();
  });
  document.getElementById('btn-tool-voice')?.addEventListener('click', () => {
    state.voiceMuted = !state.voiceMuted;
    notify(state.voiceMuted ? 'Đã tắt mic & tai nghe' : 'Đã bật mic & tai nghe');
  });
  document.querySelectorAll('[data-lbpop]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = b.dataset.lbpop;
    state.lobbyBottomPop = state.lobbyBottomPop === next ? null : next;
    render();
  }));
  document.querySelectorAll('[data-lbpop-close]').forEach((b) => b.addEventListener('click', () => {
    state.lobbyBottomPop = null;
    render();
  }));
  document.getElementById('lb-open-global-settings')?.addEventListener('click', () => {
    state.lobbyBottomPop = null;
    state.settingsModalOpen = true;
    render();
  });
  document.getElementById('btn-min-chat')?.addEventListener('click', () => {
    state.lobbyChatOpen = false;
    render();
  });
  document.getElementById('btn-sheet-handle')?.addEventListener('click', () => {
    state.lobbyChatOpen = false;
    render();
  });
  document.getElementById('btn-emoji-toggle')?.addEventListener('click', () => {
    state.lobbyEmojiOpen = !state.lobbyEmojiOpen;
    render();
  });
  document.querySelectorAll('[data-em]').forEach((b) => b.addEventListener('click', () => {
    const input = document.getElementById('lobby-chat-input');
    if (input) {
      input.value = `${input.value}${b.dataset.em}`;
      input.focus();
    }
  }));
  document.querySelectorAll('[data-qchat]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.qchat;
    if (state.lobbyChatTab === 'room') {
      wsSend({ type: 'chat_message', scope: 'room', text });
    } else {
      await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text }) });
      await refreshHubData();
    }
  }));
  document.getElementById('btn-toggle-exp-panel')?.addEventListener('click', () => {
    state.lobbyExpOpen = !state.lobbyExpOpen;
    render();
  });
  document.getElementById('btn-lobby-menu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.dockPanel = null;
    state.lobbyDrawerOpen = !state.lobbyDrawerOpen;
    render();
  });
  document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
    state.lobbyDrawerOpen = false;
    render();
  });
  document.getElementById('drawer-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'drawer-backdrop') {
      state.lobbyDrawerOpen = false;
      render();
    }
  });
  document.querySelectorAll('[data-drawer-nav]').forEach((b) => b.addEventListener('click', () => {
    const target = b.dataset.drawerNav;
    state.lobbyDrawerOpen = false;
    if (state.room && target !== state.nav) {
      wsSend({ type: 'leave_room' });
    }
    state.nav = target;
    refreshHubData();
  }));
  document.getElementById('btn-lobby-home')?.addEventListener('click', () => {
    wsSend({ type: 'leave_room' });
  });
  document.getElementById('btn-tool-exp')?.addEventListener('click', () => {
    state.lobbyExpOpen = !state.lobbyExpOpen;
    render();
  });
  document.getElementById('lobby-chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('lobby-chat-input');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    if (state.lobbyChatTab === 'room') {
      wsSend({ type: 'chat_message', scope: 'room', text });
    } else {
      await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text }) });
      await refreshHubData();
    }
  });

  document.getElementById('btn-claim-daily')?.addEventListener('click', async () => {
    const res = await api('/api/daily/claim', { method: 'POST' });
    if (res.error) return notify(res.error);
    notify('Đã nhận +150 vàng!');
    await refreshAccountAndStats();
  });
  document.getElementById('friend-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await api('/api/friends/request', { method: 'POST', body: JSON.stringify({ username: document.getElementById('friend-username').value }) });
    if (res.error) return notify(res.error);
    notify('Đã gửi lời mời kết bạn!');
    await refreshHubData();
  });
  document.querySelectorAll('[data-guide-game]').forEach((b) => b.addEventListener('click', () => {
    state.guideGameId = b.dataset.guideGame;
    state.guideTab = 'roles';
    render();
  }));
  document.getElementById('btn-guide-back')?.addEventListener('click', () => {
    state.guideGameId = null;
    render();
  });
  document.querySelectorAll('[data-gtab]').forEach((b) => b.addEventListener('click', () => {
    state.guideTab = b.dataset.gtab;
    if (b.dataset.gtab !== 'expansions') state.guideExpId = null;
    render();
  }));
  document.querySelectorAll('[data-guide-exp]').forEach((b) => b.addEventListener('click', () => {
    state.guideExpId = b.dataset.guideExp;
    render();
  }));
  document.getElementById('btn-guide-exp-back')?.addEventListener('click', () => {
    state.guideExpId = null;
    render();
  });
  document.querySelectorAll('[data-ptab]').forEach((b) => b.addEventListener('click', () => {
    state.profileTab = b.dataset.ptab;
    render();
    if (state.profileTab === 'dashboard') loadDashboardData();
    if (state.profileTab === 'shop') loadShopAndClans();
    if (state.profileTab === 'ops') loadOpsTelemetry();
  }));
  document.querySelectorAll('[data-buy-item]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api('/api/shop/buy', { method: 'POST', body: JSON.stringify({ itemId: b.dataset.buyItem }) });
    if (res.ok) { notify(`Đã mua ${res.item.name}!`); loadShopAndClans(); }
    else notify(res.error || 'Mua thất bại.');
  }));
  document.querySelectorAll('[data-equip-id]').forEach((b) => b.addEventListener('click', async () => {
    const key = b.dataset.equipCat === 'hat' ? 'hatId' : 'frameId';
    const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify({ [key]: b.dataset.equipId }) });
    if (res.ok) { state.account = res.account; notify('Đã trang bị vật phẩm!'); loadShopAndClans(); }
    else notify(res.error || 'Không trang bị được.');
  }));
  document.getElementById('clan-create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await api('/api/clans/create', { method: 'POST', body: JSON.stringify({ name: document.getElementById('clan-name').value, tag: document.getElementById('clan-tag').value }) });
    if (res.ok) { notify(`Đã lập băng [${res.clan.tag}] ${res.clan.name}!`); loadShopAndClans(); }
    else notify(res.error || 'Không lập được băng.');
  });
  document.querySelectorAll('[data-join-clan]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api('/api/clans/join', { method: 'POST', body: JSON.stringify({ clanId: b.dataset.joinClan }) });
    if (res.ok) { notify(`Đã gia nhập băng [${res.clan.tag}]!`); loadShopAndClans(); }
    else notify(res.error || 'Gia nhập thất bại.');
  }));
  document.getElementById('btn-leave-clan')?.addEventListener('click', async () => {
    const res = await api('/api/clans/leave', { method: 'POST' });
    if (res.ok) { notify('Đã rời băng.'); loadShopAndClans(); }
    else notify(res.error || 'Không rời được băng.');
  });
  document.getElementById('btn-dash-refresh')?.addEventListener('click', loadDashboardData);
  document.querySelectorAll('[data-open-replay]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api(`/api/matches/${b.dataset.openReplay}/replay`);
    if (res.ok) { state.activeReplay = res.replay; render(); }
    else notify(res.error || 'Không tải được Replay.');
  }));
  document.getElementById('btn-close-replay')?.addEventListener('click', () => { state.activeReplay = null; render(); });
  document.getElementById('replay-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'replay-modal-bg') { state.activeReplay = null; render(); } });
  document.getElementById('btn-ops-refresh')?.addEventListener('click', loadOpsTelemetry);
  document.getElementById('btn-revoke-others')?.addEventListener('click', async () => {
    const res = await api('/api/sessions/revoke-others', { method: 'POST' });
    if (res.ok) { notify(`Đã đăng xuất ${res.removed} thiết bị khác.`); loadDashboardData(); }
    else notify(res.error || 'Không thể đăng xuất thiết bị khác.');
  });
  document.getElementById('btn-ops-backup')?.addEventListener('click', async () => {
    const res = await api('/api/ops/backup', { method: 'POST' });
    if (res.ok) { notify(`Đã tạo bản sao lưu ${res.backup.filename}`); loadOpsTelemetry(); }
    else notify(res.error || 'Sao lưu thất bại.');
  });
  document.querySelectorAll('[data-claim-quest]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api('/api/quests/claim', { method: 'POST', body: JSON.stringify({ questId: b.dataset.claimQuest }) });
    if (res.ok) { notify(`Đã nhận +${res.rewardCoins} vàng!`); loadDashboardData(); }
    else notify(res.error || 'Chưa nhận được thưởng.');
  }));
  document.getElementById('gift-redeem-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = document.getElementById('gift-code-input');
    const code = inp?.value?.trim();
    if (!code) return;
    const res = await api('/api/gift/redeem', { method: 'POST', body: JSON.stringify({ code }) });
    if (res.ok) { notify(`Đổi mã ${res.code} thành công (+${res.rewardCoins} vàng)!`); inp.value = ''; loadDashboardData(); }
    else notify(res.error || 'Mã quà tặng không hợp lệ.');
  });
  document.getElementById('ops-gift-create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('ops-gift-code')?.value?.trim();
    const rewardCoins = Number(document.getElementById('ops-gift-coins')?.value || 200);
    const maxUses = Number(document.getElementById('ops-gift-max')?.value || 50);
    const res = await api('/api/ops/gift/create', { method: 'POST', body: JSON.stringify({ code, rewardCoins, maxUses }) });
    if (res.ok) { notify(`Đã tạo mã ${res.giftCode.code} (+${res.giftCode.rewardCoins} vàng)`); loadOpsTelemetry(); }
    else notify(res.error || 'Không tạo được mã quà tặng.');
  });
  document.querySelectorAll('[data-resolve-rp]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api('/api/ops/reports/resolve', { method: 'POST', body: JSON.stringify({ reportId: b.dataset.resolveRp, status: b.dataset.rpStatus }) });
    if (res.ok) { notify('Đã cập nhật trạng thái báo cáo.'); loadOpsTelemetry(); }
    else notify(res.error || 'Cập nhật thất bại.');
  }));
  document.getElementById('btn-open-prof-edit')?.addEventListener('click', () => { state.profEditOpen = true; render(); });
  document.getElementById('btn-close-prof-edit')?.addEventListener('click', () => { state.profEditOpen = false; render(); });
  document.getElementById('prof-edit-bg')?.addEventListener('click', (e) => { if (e.target.id === 'prof-edit-bg') { state.profEditOpen = false; render(); } });
  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      displayName: document.getElementById('prof-name').value,
      bio: document.getElementById('prof-bio').value,
    };
    const uEl = document.getElementById('prof-username');
    if (uEl && !uEl.disabled) payload.username = uEl.value;
    const res = await api('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.ok) { state.account = res.account; state.profEditOpen = false; notify('Đã lưu hồ sơ'); render(); }
    else notify(res.error || 'Không lưu được hồ sơ.');
  });
  document.querySelectorAll('[data-av]').forEach((el) => el.addEventListener('click', async () => {
    const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify({ avatarId: el.dataset.av }) });
    if (res.ok) { state.account = res.account; notify('Đã đổi avatar!'); render(); }
  }));
  document.querySelectorAll('[data-avf]').forEach((b) => b.addEventListener('click', () => {
    state.profAvFilter = b.dataset.avf;
    render();
  }));
  document.getElementById('btn-upload-avatar-locked')?.addEventListener('click', () => {
    const msg = 'Tài khoản Khách không thể tải ảnh riêng. Hãy đăng nhập Gmail để mở khóa.';
    const w = document.getElementById('prof-upload-warn');
    if (w) { w.textContent = msg; w.style.display = 'block'; }
    notify(msg);
  });
  document.getElementById('btn-upload-avatar')?.addEventListener('click', () => {
    document.getElementById('prof-av-file')?.click();
  });
  document.getElementById('prof-av-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const showWarn = (msg) => {
      const w = document.getElementById('prof-upload-warn');
      if (w) { w.textContent = msg; w.style.display = 'block'; }
      notify(msg);
    };
    if (!/^image\/(png|jpeg|jpg|gif|webp)$/i.test(file.type)) {
      e.target.value = '';
      return showWarn('Chỉ hỗ trợ PNG, JPG, GIF, WEBP · Tối đa 2 MB.');
    }
    const fmtSize = (bytes) => bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

    const btn = document.getElementById('btn-upload-avatar');
    if (btn) { btn.disabled = true; btn.textContent = 'Đang nén ảnh...'; }

    const uploadDataUrl = async (dataUrl, origBytes, outBytes) => {
      if (btn) btn.textContent = 'Đang tải lên...';
      const res = await api('/api/profile/avatar', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });
      if (res.ok && res.account) {
        state.account = res.account;
        const msg = outBytes < origBytes
          ? `Đã nén ${fmtSize(origBytes)} → ${fmtSize(outBytes)} & lưu avatar!`
          : `Đã lưu avatar (${fmtSize(outBytes)})!`;
        notify(msg);
        render();
      } else {
        showWarn(res.error || 'Tải ảnh thất bại.');
        if (btn) { btn.disabled = false; btn.textContent = '⬆ Tải ảnh riêng'; }
      }
    };

    // Keep GIF untouched so animation frames are preserved
    if (/^image\/gif$/i.test(file.type)) {
      if (file.size > 2 * 1024 * 1024) {
        e.target.value = '';
        if (btn) { btn.disabled = false; btn.textContent = '⬆ Tải ảnh riêng'; }
        return showWarn('Ảnh GIF vượt quá 2 MB.');
      }
      const reader = new FileReader();
      reader.onload = () => uploadDataUrl(reader.result, file.size, file.size);
      reader.onerror = () => {
        if (btn) { btn.disabled = false; btn.textContent = '⬆ Tải ảnh riêng'; }
        notify('Không đọc được tệp ảnh.');
      };
      reader.readAsDataURL(file);
      return;
    }

    // Compress PNG/JPG/WEBP client-side to 256×256 WebP (~15–35 KB) before upload
    try {
      const imgUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });
      URL.revokeObjectURL(imgUrl);

      const TARGET = 256;
      const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
      const sx = Math.floor(((img.naturalWidth || img.width) - side) / 2);
      const sy = Math.floor(((img.naturalHeight || img.height) - side) / 2);
      const canvas = document.createElement('canvas');
      canvas.width = TARGET;
      canvas.height = TARGET;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET, TARGET);

      // Step down quality if still > 80 KB
      let q = 0.82;
      let dataUrl = canvas.toDataURL('image/webp', q);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }
      const b64Bytes = (u) => Math.round((u.split(',')[1]?.length || 0) * 0.75);
      while (b64Bytes(dataUrl) > 80 * 1024 && q > 0.45) {
        q -= 0.1;
        dataUrl = dataUrl.startsWith('data:image/webp')
          ? canvas.toDataURL('image/webp', q)
          : canvas.toDataURL('image/jpeg', q);
      }
      await uploadDataUrl(dataUrl, file.size, b64Bytes(dataUrl));
    } catch {
      if (btn) { btn.disabled = false; btn.textContent = '⬆ Tải ảnh riêng'; }
      showWarn('Không nén được ảnh này. Hãy thử PNG, JPG hoặc WEBP khác.');
    }
  });
  document.getElementById('btn-logout')?.addEventListener('click', logout);

  const saveS = async (patch) => {
    const res = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) });
    if (res.ok) { state.account.settings = res.settings; render(); }
  };
  document.getElementById('vol-d')?.addEventListener('click', () => saveS({ masterVolume: state.account.settings.masterVolume - 10 }));
  document.getElementById('vol-u')?.addEventListener('click', () => saveS({ masterVolume: state.account.settings.masterVolume + 10 }));
  document.getElementById('vv-d')?.addEventListener('click', () => saveS({ voiceVolume: state.account.settings.voiceVolume - 10 }));
  document.getElementById('vv-u')?.addEventListener('click', () => saveS({ voiceVolume: state.account.settings.voiceVolume + 10 }));
  document.querySelectorAll('[data-tg]').forEach((el) => el.addEventListener('change', () => saveS({ [el.dataset.tg]: el.checked })));
  document.getElementById('ns-sel')?.addEventListener('change', (e) => saveS({ noiseSuppression: e.target.value }));
  document.getElementById('btn-mic-test')?.addEventListener('click', toggleMicTest);
}

function startSnowfall() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  let targetWind = 0, wind = 0;
  window.addEventListener('pointermove', (e) => {
    targetWind = ((e.clientX / Math.max(w, 1)) - 0.5) * 1.1;
  }, { passive: true });

  const makeFlake = (scatterY = true) => {
    const roll = Math.random();
    // 3 parallax depth layers: 0 = far mist, 1 = mid crystal/glow, 2 = near soft bokeh
    const layer = roll < 0.54 ? 0 : roll < 0.87 ? 1 : 2;
    const isCrystal = layer === 1 && Math.random() < 0.34;
    const r = layer === 0
      ? 1.0 + Math.random() * 1.4
      : layer === 1
        ? (isCrystal ? 3.8 + Math.random() * 2.6 : 2.0 + Math.random() * 1.8)
        : 4.5 + Math.random() * 4.2;
    return {
      layer,
      isCrystal,
      x: Math.random() * w,
      y: scatterY ? Math.random() * h : -r * 2 - Math.random() * 40,
      r,
      vy: layer === 0 ? 0.25 + Math.random() * 0.35 : layer === 1 ? 0.55 + Math.random() * 0.55 : 0.95 + Math.random() * 0.7,
      swayAmp: layer === 0 ? 0.16 + Math.random() * 0.2 : layer === 1 ? 0.35 + Math.random() * 0.35 : 0.55 + Math.random() * 0.5,
      swayFreq: 0.45 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      baseAlpha: layer === 0 ? 0.22 + Math.random() * 0.28 : layer === 1 ? 0.52 + Math.random() * 0.36 : 0.24 + Math.random() * 0.24,
      twinkleSpeed: 1.0 + Math.random() * 1.8,
      warm: Math.random() < 0.2,
    };
  };

  const count = Math.min(125, Math.max(70, Math.floor((w * h) / 14000)));
  const flakes = Array.from({ length: count }, () => makeFlake(true));

  const drawCrystal = (x, y, r, rot, alpha, warm) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = warm
      ? `rgba(255, 248, 224, ${alpha})`
      : `rgba(224, 245, 255, ${alpha})`;
    ctx.lineWidth = Math.max(0.85, r * 0.18);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      const b = r * 0.58;
      const t = r * 0.26;
      ctx.beginPath();
      ctx.moveTo(b, 0); ctx.lineTo(b + t, -t);
      ctx.moveTo(b, 0); ctx.lineTo(b + t, t);
      ctx.moveTo(-b, 0); ctx.lineTo(-b - t, -t);
      ctx.moveTo(-b, 0); ctx.lineTo(-b - t, t);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  };

  let last = performance.now();
  let t = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const speedScale = reduceMotion ? 0.25 : 1;
    wind += (targetWind - wind) * Math.min(1, dt * 2.2);
    const breeze = Math.sin(t * 0.22) * 0.35 + Math.sin(t * 0.51) * 0.14 + wind;

    ctx.clearRect(0, 0, w, h);
    if (!state.snowEnabled || state.room?.game) {
      requestAnimationFrame(tick);
      return;
    }
    for (const f of flakes) {
      const depthMul = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.9 : 1.35;
      const step = dt * 60 * speedScale;
      f.y += f.vy * step;
      f.x += (breeze * depthMul + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * step;
      f.rot += f.rotSpeed * step;

      if (f.y > h + f.r * 3) {
        Object.assign(f, makeFlake(false));
      } else if (f.x > w + f.r * 3) {
        f.x = -f.r * 2;
      } else if (f.x < -f.r * 3) {
        f.x = w + f.r * 2;
      }

      const twinkle = 0.78 + 0.22 * Math.sin(t * f.twinkleSpeed + f.phase);
      const alpha = f.baseAlpha * twinkle;

      if (f.isCrystal) {
        drawCrystal(f.x, f.y, f.r, f.rot, alpha, f.warm);
      } else if (f.layer === 2) {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        if (f.warm) {
          g.addColorStop(0, `rgba(255, 250, 232, ${alpha})`);
          g.addColorStop(0.5, `rgba(235, 246, 255, ${alpha * 0.45})`);
          g.addColorStop(1, 'rgba(210, 238, 255, 0)');
        } else {
          g.addColorStop(0, `rgba(244, 251, 255, ${alpha})`);
          g.addColorStop(0.45, `rgba(205, 236, 255, ${alpha * 0.42})`);
          g.addColorStop(1, 'rgba(180, 224, 255, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = f.warm
          ? `rgba(255, 248, 226, ${alpha})`
          : `rgba(232, 247, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

document.addEventListener('click', (e) => {
  let dirty = false;
  if (state.filterMenuOpen && !e.target.closest('#game-filter-wrap')) {
    state.filterMenuOpen = false;
    dirty = true;
  }
  if (state.dockPanel && !e.target.closest('#dock-popover') && !e.target.closest('[data-dock]') && !e.target.closest('#btn-lobby-menu')) {
    state.dockPanel = null;
    dirty = true;
  }
  if (state.lobbyBottomPop && !e.target.closest('#lb-pop') && !e.target.closest('[data-lbpop]')) {
    state.lobbyBottomPop = null;
    dirty = true;
  }
  if (dirty) render();
});

startSnowfall();
bootstrap();
