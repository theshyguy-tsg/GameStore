import { Assets } from './assets-registry.js?v=20261222q';
import { setGameTheme } from './themes/theme-manager.js?v=20261222q';
import { t, getLocale, setLocale } from './i18n/i18n.js?v=20261222q';
import {
  tableEvents,
  orderPlayersClockwise,
  computeClockwiseSeatLayout,
  resolveAvatarFrameMeta,
  applyLiveTableLayout,
  observeTableStage,
  disconnectTableStage,
  patchSeatAvatarInDom,
} from './games/loan-bien/table-engine.js?v=20261222r';
import { renderSquareAvatar } from './components/avatar-frame.js?v=20261222t';
import { NAMEPLATE_CATALOG, ROOM_POKE_ACTIONS, resolveNameplate } from './components/nameplate-catalog.js?v=20261223o';
import { attachSmoothBoxMotion } from './motion/smooth-motion.js?v=20261222t';
import { LOAN_BIEN_ACTION_TYPES, createActionId } from './games/loan-bien/config.js?v=20261224j';
import { runLoanBienCombatFx } from './games/loan-bien/combatFx.js?v=20261224j';
const pxIcon = (name, alt = '') => `<img class="px-icon ico-32" src="${Assets.icon(name)}" width="22" height="22" alt="${alt}" />`;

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
  menu: `<img class="tb-menu-wood-ico" src="${Assets.menuButton()}" width="38" height="38" alt="Menu" />`,
  more: pxIcon('more', 'Tùy chọn'),
  link: pxIcon('link', 'Sao chép'),
  phone: pxIcon('phone', 'Tải app'),
  anchor: pxIcon('anchor', 'Mỏ neo'),
  crown: pxIcon('crown', 'Chủ phòng'),
  smile: pxIcon('smile', 'Emoji'),
  globe: pxIcon('globe', 'Công khai'),
  lock: pxIcon('lock', 'Riêng tư'),
  coin: `<img class="tb-currency-ico" src="${Assets.currency('gold')}" width="22" height="22" alt="Xu Vàng Tụ Bàn" />`,
  gem: `<img class="tb-currency-ico tb-currency-sapphire" src="${Assets.currency('sapphire')}" width="22" height="22" alt="Kim Cương Sapphire" />`,
  swords: pxIcon('swords', 'Tạo bàn'),
  hostKey: pxIcon('host_key', 'Chủ phòng'),
  fire: pxIcon('fire', 'Nổi bật'),
  moon: pxIcon('moon', 'Pha đêm'),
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
  marshal: '/assets/games/loan-bien/roles/role_marshal.webp',
  deputy: '/assets/games/loan-bien/roles/role_deputy.webp',
  bandit: '/assets/games/loan-bien/roles/role_bandit.webp',
  drifter: '/assets/games/loan-bien/roles/role_drifter.webp',
  hidden: '/assets/games/loan-bien/roles/role_drifter.webp',
};
const AVATAR_SPRITE = {
  av_navy_01: '/assets/games/loan-bien/roles/role_deputy.webp',
  av_pirate_01: '/assets/games/loan-bien/roles/role_bandit.webp',
  av_navigator_01: '/assets/games/loan-bien/roles/role_drifter.webp',
  av_admiral_01: '/assets/games/loan-bien/roles/role_marshal.webp',
};
function isCustomAvatar(id) {
  return typeof id === 'string' && (id.startsWith('custom:') || id.startsWith('/assets/uploads/') || id.startsWith('data:image/'));
}
function resolveAvatarSrc(id, fallback = '/assets/games/loan-bien/roles/role_marshal.webp') {
  if (!id) return fallback;
  if (id.startsWith('custom:')) return id.slice(7);
  if (id.startsWith('/assets/') || id.startsWith('data:image/')) return id;
  if (id.startsWith('base_') || id.startsWith('dc_') || id.startsWith('wws_') || id.startsWith('gr_') || id.startsWith('vos_') || id.startsWith('aad_') || id.startsWith('gtr_') || id.startsWith('pro_')) return Assets.lb.character(id);
  return AVATAR_SPRITE[id] || fallback;
}
const SUIT_SYM = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
function renderSuitSvg(suit) {
  if (suit === 'hearts') {
    return `<svg class="lb-suit-svg is-red" viewBox="0 0 16 16" aria-label="Cơ"><path fill="currentColor" d="M8 14.2S2 10.3 2 5.7C2 3.5 3.6 2 5.5 2c1.2 0 2.1.6 2.5 1.5C8.4 2.6 9.3 2 10.5 2 12.4 2 14 3.5 14 5.7c0 4.6-6 8.5-6 8.5z"/></svg>`;
  }
  if (suit === 'diamonds') {
    return `<svg class="lb-suit-svg is-red" viewBox="0 0 16 16" aria-label="Rô"><path fill="currentColor" d="M8 1.5L13.6 8 8 14.5 2.4 8 8 1.5z"/></svg>`;
  }
  if (suit === 'clubs') {
    return `<svg class="lb-suit-svg is-dark" viewBox="0 0 16 16" aria-label="Tép"><path fill="currentColor" d="M8 2a2.7 2.7 0 0 0-1.6 4.86A2.7 2.7 0 1 0 5.9 11.4c.58 0 1.12-.19 1.56-.51L6.4 14h3.2l-1.06-3.11c.44.32.98.51 1.56.51a2.7 2.7 0 1 0-.5-4.54A2.7 2.7 0 0 0 8 2z"/></svg>`;
  }
  if (suit === 'spades') {
    return `<svg class="lb-suit-svg is-dark" viewBox="0 0 16 16" aria-label="Bích"><path fill="currentColor" d="M8 1.6S2.2 6.2 2.2 9.5c0 1.8 1.3 3 2.9 3 1 0 1.8-.45 2.35-1.15L6.4 14.3h3.2l-1.05-2.95c.55.7 1.35 1.15 2.35 1.15 1.6 0 2.9-1.2 2.9-3C13.8 6.2 8 1.6 8 1.6z"/></svg>`;
  }
  return '';
}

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
  snowEnabled: localStorage.getItem('lb_snow_enabled') === '1',
  targetFps: (() => { const v = Number(localStorage.getItem('tb_target_fps')); return [60, 90, 120].includes(v) ? v : 60; })(),
  detectedHz: null,
  browserNotif: (typeof Notification !== 'undefined' ? Notification.permission : 'default'),
  nav: 'play', // play | guide | daily | rank | friends | profile | settings
  boardTab: 'waiting', // waiting | playing
  showGmailForm: false,
  toast: null,
  wsConnected: false,
  room: null,
  roomMinimized: false,
  selectedCardUid: null,
  showReveal: false,
  shownRevealForRoom: null,
  micTesting: false,
  micLevel: 0,
  micDevices: [],
  createModalOpen: false,
  createCfg: { gameId: 'loan_bien', isPrivate: false, maxPlayers: 5, autoBot: false, enabledExpansions: ['base'], expExpanded: false },
  inviteFriendsModalOpen: false,
  inviteFriendsTab: 'friends', // 'friends' | 'add'
  inviteSearchQuery: '',
  inviteSearchResults: [],
  incomingRoomInvite: null,
  pendingAutoBots: 0,
  shopGame: 'loan-bien',
  shopCatalog: null,
  shopLoadout: { wallet: { gold: 0, gem: 0 }, inventory: [], equipped: {} },
  activeGameId: null,
  maSoiPreviewPhase: 'night',
  tableViewOffset: 0,
  inspectedPlayerId: null,
  hubBanners: [],
  hubBannerIdx: 0,
  hubBannerAutoPlayMs: 10000,
  boxVariants: {},
  pendingInviteCode: '',
};

function resolveGameBox(gameId, forceVariant = null) {
  const cfg = state.boxVariants?.[gameId];
  const allBoxGames = ['loan_bien', 'ma_soi', 'bai_thu', 'dao_chinh', 'meo_no', 'co_ty_phu', 'ban_tau'];
  const fallbackVariant = gameId === 'loan_bien' ? 'hot' : (allBoxGames.includes(gameId) ? 'soon' : 'base');
  const variant = forceVariant || cfg?.activeVariant || fallbackVariant;
  const avail = cfg?.availableVariants || (gameId === 'loan_bien' ? ['base', 'hot', 'new', 'soon'] : ['base', 'soon']);
  return Assets.gameBox(gameId, variant, avail);
}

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
  if ([60, 90, 120].includes(Number(s.targetFps))) {
    state.targetFps = Number(s.targetFps);
    localStorage.setItem('tb_target_fps', String(state.targetFps));
    document.documentElement.dataset.fps = String(state.targetFps);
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
  }, 10000);
}

let _tbLastViewKey = '';
let _tbViewChanged = true;
let _tbLastCreateOpen = false;
let _tbCreateModalAnim = false;

function hasOpenModal() {
  return Boolean(
    state.createModalOpen ||
    state.settingsModalOpen ||
    state.authPromptOpen ||
    state.profEditOpen ||
    state.inviteFriendsOpen ||
    state.showReveal ||
    state.inspectedPlayerId ||
    state.simOpen
  );
}

function syncToastDom() {
  let host = document.getElementById('tb-toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'tb-toast-host';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  host.innerHTML = state.toast ? `<div class="toast">${esc(state.toast)}</div>` : '';
}

function syncGarlandDom(visible) {
  let host = document.getElementById('tb-garland-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'tb-garland-host';
    host.className = 'garland-lights';
    host.setAttribute('aria-hidden', 'true');
    host.innerHTML = ['#d83a44','#f0c45c','#2e9b64','#d9f3ff','#d83a44','#f0c45c','#2e9b64','#d9f3ff','#d83a44','#f0c45c','#2e9b64','#d9f3ff']
      .map((c, i) => `<span class="garland-bulb" style="background:${c};box-shadow:0 0 8px ${c};animation-delay:${i * 0.18}s"></span>`).join('');
    document.body.appendChild(host);
  }
  host.style.display = visible ? '' : 'none';
}

function notify(msg) {
  state.toast = msg;
  syncToastDom();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.toast = null; syncToastDom(); }, 2500);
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
  ws = new WebSocket(`${proto}://${location.host}/ws`);
  ws.onopen = () => {
    state.wsConnected = true;
    if (!hasOpenModal() && state.room) render();
  };
  ws.onclose = () => {
    state.wsConnected = false;
    if (!hasOpenModal() && state.room) render();
    setTimeout(connectWs, 2500);
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'error') return notify(msg.message);
    if (msg.type === 'rooms_list_update') {
      const nextRooms = msg.rooms || [];
      const prevSig = JSON.stringify((state.liveRooms || []).map((r) => `${r.code}:${r.playerCount}:${r.status}:${r.isPrivate}`));
      const nextSig = JSON.stringify(nextRooms.map((r) => `${r.code}:${r.playerCount}:${r.status}:${r.isPrivate}`));
      state.liveRooms = nextRooms;
      if (prevSig === nextSig || hasOpenModal() || state.room?.game) return;
      if (state.nav === 'play' || state.nav === 'game') return render();
      return;
    }
    if (msg.type === 'world_chat_update') {
      const nextMsgs = msg.messages || [];
      const prevLen = (state.worldChat || []).length;
      const prevLast = prevLen ? state.worldChat[prevLen - 1]?.id || state.worldChat[prevLen - 1]?.ts : null;
      const nextLast = nextMsgs.length ? nextMsgs[nextMsgs.length - 1]?.id || nextMsgs[nextMsgs.length - 1]?.ts : null;
      state.worldChat = nextMsgs;
      if (prevLen === nextMsgs.length && prevLast === nextLast) return;
      if (hasOpenModal() || state.room?.game) return;
      if (state.worldOpen || state.nav === 'play') return render();
      return;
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
    if (msg.type === 'player_avatar_updated') {
      if (state.room && (!msg.roomCode || state.room.roomCode === msg.roomCode)) {
        const rp = state.room.players?.find((p) => p.id === msg.playerId || (msg.userId && p.userId === msg.userId));
        if (rp) {
          if (msg.avatarId) rp.avatarId = msg.avatarId;
          if (msg.frameId) rp.frameId = msg.frameId;
          if (msg.nameplateId) rp.nameplateId = msg.nameplateId;
          if (msg.name) rp.name = msg.name;
        }
        const gp = state.room.game?.players?.find((p) => p.id === msg.playerId);
        if (gp && msg.name) gp.name = msg.name;
      }
      tableEvents.emit('player_avatar_updated', msg);
      if (state.room?.game) {
        patchSeatAvatarInDom(msg, resolveAvatarSrc, isCustomAvatar);
      } else if (state.room) {
        render();
      }
      return;
    }
    if (msg.type === 'room_interaction') {
      const actMeta = ROOM_POKE_ACTIONS.find((a) => a.id === msg.actionId);
      try { playHubFoley(actMeta?.sfx || 'chime'); } catch {}
      notify(`${msg.emoji} ${msg.fromName} ${msg.labelVi} ${msg.targetName}!`);
      const seatEl = document.querySelector(`[data-wr-seat="${CSS.escape(msg.targetId)}"]`);
      if (seatEl) {
        seatEl.classList.remove('tb-seat-poked');
        void seatEl.offsetWidth;
        seatEl.classList.add('tb-seat-poked');
        const burst = document.createElement('div');
        burst.className = 'tb-poke-burst';
        burst.innerHTML = `<span class="tb-poke-em">${msg.emoji}</span><span class="tb-poke-lbl">${esc(msg.fromName)}</span>`;
        seatEl.appendChild(burst);
        setTimeout(() => {
          burst.remove();
          seatEl.classList.remove('tb-seat-poked');
        }, 1600);
      }
      return;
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
      state.showReveal = false;
      state.pickTarget = null;
      state.discardPick = false;
      state.discardChosen = [];
      state.sidHealPick = false;
      state.sidHealChosen = [];
      state.tableMenuOpen = false;
      state.tableViewOffset = 0;
      state.inspectedPlayerId = null;
      state.roomMinimized = false;
      disconnectTableStage();
      state.inviteTipRoom = null;
      state.inviteTipVisible = false;
      clearTimeout(inviteTipTimer);
      refreshHubData();
      return render();
    }
    if (msg.type === 'room_invite') {
      state.incomingRoomInvite = msg;
      notify(`${msg.fromName || 'Bạn bè'} mời bạn vào bàn ${msg.roomCode}!`);
      return render();
    }
    if (msg.type === 'room_state' || msg.type === 'game_state') {
      const prevLen = state.room?.chatMessages?.length || 0;
      const prevTurnId = state.room?.game?.turnPlayerId || null;
      const prevRoomCode = state.room?.roomCode || null;
      const prevGameSnap = state.room?.game ? {
        roomCode: state.room.roomCode,
        deckCount: Number(state.room.game.deckCount ?? 0),
        discardCount: Number(state.room.game.discardCount ?? 0),
        topDiscardUid: state.room.game.lastDiscard?.[0]?.uid || state.room.game.lastDiscard?.[0]?.id || null,
        turnPlayerId: state.room.game.turnPlayerId || null,
        pendingTargetId: state.room.game.pending?.targetId || null,
        lastLogText: state.room.game.log?.length ? state.room.game.log[state.room.game.log.length - 1].text : '',
        lastSkillId: state.room.game.lastSkillTrigger?.id || null,
        hpMap: Object.fromEntries((state.room.game.players || []).map((p) => [p.id, p.hp])),
      } : null;
      state.room = msg;
      if (msg.type === 'game_state' || (msg.roomCode && msg.roomCode !== prevRoomCode)) {
        state.roomMinimized = false;
      }
      if (msg.type === 'game_state' && msg.game?.turnPlayerId && msg.game.turnPlayerId !== prevTurnId) {
        tableEvents.emit('turn_changed', {
          prevTurnId,
          turnPlayerId: msg.game.turnPlayerId,
          turnDirection: msg.game.turnDirection || 1,
          roundNumber: msg.game.roundNumber,
        });
      }
      tableEvents.emit('game_state_synced', msg);
      const nextLen = msg.chatMessages?.length || 0;
      if (msg.type === 'room_state' && !state.lobbyChatOpen && nextLen > prevLen) {
        state.roomUnreadCount += (nextLen - prevLen);
      }
      if (msg.type === 'room_state' && msg.roomCode) {
        showInviteTipOnce(msg.roomCode);
        if (state.pendingAutoBots > 0 && msg.hostId === msg.youId && (msg.players?.length || 0) === 1) {
          const toAdd = Math.min(6, state.pendingAutoBots);
          state.pendingAutoBots = 0;
          for (let i = 0; i < toAdd; i += 1) {
            setTimeout(() => wsSend({ type: 'add_bot' }), 120 * (i + 1));
          }
        }
      }
      if (msg.type === 'game_state' && state.shownRevealForRoom !== msg.roomCode && !msg.isSpectator) {
        state.shownRevealForRoom = msg.roomCode;
        state.showReveal = true;
      }
      if (msg.game?.phase === 'finished') {
        state.showReveal = false;
        state.pickTarget = null;
        state.discardPick = false;
        state.sidHealPick = false;
        refreshAccountAndStats();
      }
      render();
      if (msg.type === 'game_state' && msg.game) {
        requestAnimationFrame(() => runLoanBienCombatFx({
          prev: prevGameSnap,
          next: msg.game,
          youId: msg.youId,
          roomCode: msg.roomCode,
          Assets,
          playFoley: playHubFoley,
        }));
      }
    }
  };
}

let _lastActionSig = '';
let _lastActionAt = 0;

function wsSend(payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    connectWs();
    return notify('Đang kết nối lại WebSocket...');
  }
  let out = payload;
  if (payload && LOAN_BIEN_ACTION_TYPES.has(payload.type)) {
    const sig = JSON.stringify({ t: payload.type, c: payload.cardUid || null, tg: payload.targetId || null });
    const now = Date.now();
    if (sig === _lastActionSig && now - _lastActionAt < 220) return; // debounce rapid double-tap
    _lastActionSig = sig;
    _lastActionAt = now;
    out = payload.actionId ? payload : { ...payload, actionId: createActionId(payload.type) };
  }
  ws.send(JSON.stringify(out));
}

async function refreshHubData() {
  const [roomsRes, lbRes, wcRes, shopCatRes] = await Promise.all([
    api('/api/rooms'),
    api('/api/leaderboard'),
    api('/api/chat/world'),
    api(`/api/shop/catalog?game=${encodeURIComponent(state.shopGame || 'loan-bien')}`),
  ]);
  state.liveRooms = roomsRes.rooms || [];
  state.leaderboard = lbRes.entries || [];
  state.worldChat = wcRes.messages || [];
  if (shopCatRes?.ok) state.shopCatalog = shopCatRes.catalog;
  if (state.token) {
    const [frRes, dRes, mRes, loRes] = await Promise.all([
      api('/api/friends'),
      api('/api/daily'),
      api('/api/matches'),
      api('/api/shop/loadout'),
    ]);
    if (frRes.ok) state.friends = { friends: frRes.friends || [], incoming: frRes.incoming || [] };
    if (dRes.ok) state.daily = dRes.daily;
    if (mRes.ok) state.matches = mRes.matches || [];
    if (loRes?.ok && loRes.loadout) state.shopLoadout = loRes.loadout;
  }
  render();
}

async function refreshAccountAndStats() {
  if (!state.token) return;
  const me = await api('/api/auth/me');
  if (me.ok) applySyncedAccount(me.account);
  await refreshHubData();
}

function createEphemeralGuest() {
  return {
    isEphemeralGuest: true,
    user: { id: 'ephemeral_guest', username: 'khach_vang_lai', email: '', authProvider: 'guest' },
    profile: { displayName: 'Khách', avatarId: 'admiral', bio: '', level: 1, coins: 0, wins: 0, matches: 0, elo: 1000 },
    settings: { masterVolume: 70, sfxEnabled: true, uiSoundEnabled: true, bgmEnabled: true, hapticsEnabled: true, noiseSuppression: 'light', voiceVolume: 80, readMailIds: [] },
  };
}

function isEphemeralGuest() {
  return Boolean(!state.token || state.account?.isEphemeralGuest);
}

function openAuthPrompt(pendingAction = null) {
  state.pendingAuthAction = pendingAction;
  state.authPromptOpen = true;
  render();
  mountGoogleSignInButton();
}

let hubBannerTimer = null;

function getHubBannerSlides() {
  const fallbackSlides = [
    {
      id: 'loan_bien_flagship',
      gameId: 'loan_bien',
      badge: 'HOT',
      useHotSeal: true,
      kicker: 'HẢI CHIẾN ẨN VAI · 80 LÁ CHUẨN BANG!',
      title: 'LOẠN BIỂN',
      wordmarkGame: 'loan-bien',
      desc: 'Đô Đốc · Sĩ Quan · Hải Tặc · Đánh Thuê — 16 thuyền trưởng chuẩn gốc, ghép người chơi thật hoặc luyện với Bot AI tức thì.',
      bgImage: Assets.heroBanner('loan-bien'),
      videoUrl: null,
      mascotVariant: 'loan-bien',
      accentColor: '#f1c15a',
      primaryCta: { label: t('hero.cta'), action: 'create_public', icon: 'swords' },
      secondaryCta: { label: t('hero.rules'), action: 'open_guide:loan_bien', icon: 'guide' },
    },
    {
      id: 'ma_soi_spotlight',
      gameId: 'ma_soi',
      badge: 'SẮP RA MẮT',
      useHotSeal: false,
      kicker: 'LÀNG ĐÊM ẨN VAI · PHIÊN BẢN TỤ BÀN',
      title: 'MA SÓI',
      wordmarkGame: 'ma-soi',
      desc: 'Trăng máu lên đỉnh, Sói ẩn giữa Dân Làng — Tiên Tri, Phù Thủy, Bảo Vệ & Thợ Săn đấu trí tâm lý từng đêm trăng.',
      bgImage: Assets.heroBanner('ma-soi'),
      videoUrl: null,
      mascotVariant: 'ma-soi',
      accentColor: '#9eb4d6',
      primaryCta: { label: 'KHÁM PHÁ MA SÓI', action: 'open_game:ma_soi', icon: 'play' },
      secondaryCta: { label: t('hero.rules'), action: 'open_guide:ma_soi', icon: 'guide' },
    },
  ];
  const slides = (state.hubBanners && state.hubBanners.length) ? state.hubBanners : fallbackSlides;
  const slideIdx = ((state.hubBannerIdx || 0) % slides.length + slides.length) % slides.length;
  const activeSlide = slides[slideIdx] || fallbackSlides[0];
  return { slides, slideIdx, activeSlide };
}

function renderHubBannerInner(animate = false) {
  const { slides, slideIdx, activeSlide } = getHubBannerSlides();
  const slideBgUrl = activeSlide.bgImage || Assets.heroBanner(activeSlide.wordmarkGame || 'loan-bien');
  const slideDesktopBgUrl = activeSlide.bgImageDesktop || (activeSlide.wordmarkGame ? Assets.heroBannerDesktop(activeSlide.wordmarkGame) : slideBgUrl);
  const slideBgStyle = activeSlide.accentColor ? `border-color: ${esc(activeSlide.accentColor)};` : '';
  const slideDurationMs = Math.max(4000, Number(activeSlide.durationMs || state.hubBannerAutoPlayMs) || 10000);

  // Zero-hardcode badge resolver (supports custom badgeImage, badgeType, or legacy badge text)
  const bType = String(activeSlide.badgeType || '').toLowerCase();
  const badgeUpper = String(activeSlide.badge || '').trim().toUpperCase();
  let badgeHtml = '';
  if (activeSlide.badgeImage) {
    badgeHtml = `<img class="tb-hero-ribbon-badge" src="${esc(activeSlide.badgeImage)}" alt="${esc(activeSlide.badge || 'Event')}" />`;
  } else if (bType === 'hot' || activeSlide.useHotSeal || badgeUpper === 'HOT') {
    badgeHtml = `<img class="tb-wax-hot-img" src="${Assets.hotBadge()}" alt="HOT" />`;
  } else if (bType === 'coming_soon' || badgeUpper.includes('SẮP') || badgeUpper.includes('SOON')) {
    badgeHtml = `<img class="tb-hero-ribbon-badge is-soon" src="${Assets.comingSoonBadge()}" alt="${esc(activeSlide.badge || 'SẮP RA MẮT')}" />`;
  } else if (bType === 'new' || badgeUpper === 'MỚI' || badgeUpper === 'NEW') {
    badgeHtml = `<img class="tb-hero-ribbon-badge is-new" src="${Assets.newBadge()}" alt="${esc(activeSlide.badge || 'MỚI')}" />`;
  } else if (bType !== 'none' && activeSlide.badge) {
    badgeHtml = `<span class="tb-wax-hot">${esc(activeSlide.badge)}</span>`;
  }

  // Zero-hardcode wordmark & mascot resolver (for future events without editing app.js)
  const wordmarkSrc = activeSlide.wordmarkImage
    || (activeSlide.wordmarkGame ? Assets.wordmark(activeSlide.wordmarkGame, getLocale()) : null);
  const mascotSrc = activeSlide.mascotImage !== undefined && activeSlide.mascotImage !== null
    ? activeSlide.mascotImage
    : (activeSlide.mascotVariant ? Assets.mascot(activeSlide.mascotVariant) : null);

  const animCls = animate ? ' tb-anim-enter' : '';
  return `
    <div class="tb-hero-cabinet-shell" style="--banner-ms:${slideDurationMs}ms">
      <section class="tb-hero-spotlight${animCls}" style="${slideBgStyle}" data-banner-id="${esc(activeSlide.id)}" data-banner-type="${esc(activeSlide.type || 'game_spotlight')}">
        <div class="tb-hero-media-layer" aria-hidden="true">
          ${activeSlide.videoUrl
            ? `<video class="tb-hero-bg-video" autoplay loop muted playsinline poster="${esc(slideDesktopBgUrl)}"><source src="${esc(activeSlide.videoUrl)}" type="video/mp4" /></video>`
            : `<picture class="tb-hero-picture"><source media="(min-width: 761px)" srcset="${esc(slideDesktopBgUrl)}" /><img class="tb-hero-bg-img" src="${esc(slideBgUrl)}" alt="" /></picture>`}
          <div class="tb-hero-scrim"></div>
          <div class="tb-hero-fx"></div>
        </div>
        ${badgeHtml}
        <div class="tb-hero-copy${animCls}">
          ${activeSlide.kicker ? `<span class="tb-hero-kicker">${esc(activeSlide.kicker)}</span>` : ''}
          ${wordmarkSrc
            ? `<img class="tb-hero-wordmark-img" src="${esc(wordmarkSrc)}" alt="${esc(activeSlide.title)}" />`
            : `<h1 class="tb-hero-title">${esc(activeSlide.title || 'LOẠN BIỂN')}</h1>`}
          ${activeSlide.desc ? `<p class="tb-hero-desc">${esc(activeSlide.desc)}</p>` : ''}
          <div class="tb-hero-actions">
            ${activeSlide.primaryCta ? `
              <button type="button" class="tb-btn-gold" data-banner-action="${esc(activeSlide.primaryCta.action)}">
                ${ICONS[activeSlide.primaryCta.icon] || ICONS.swords}<span>${esc(activeSlide.primaryCta.label)}</span>
              </button>
            ` : ''}
            ${activeSlide.secondaryCta ? `
              <button type="button" class="tb-btn-brass-ghost" data-banner-action="${esc(activeSlide.secondaryCta.action)}">
                ${ICONS[activeSlide.secondaryCta.icon] || ICONS.guide}<span>${esc(activeSlide.secondaryCta.label)}</span>
              </button>
            ` : ''}
          </div>
        </div>
        ${mascotSrc ? `<img class="tb-hero-mascot" src="${esc(mascotSrc)}" width="92" height="92" alt="${esc(activeSlide.title || 'Mascot')}" />` : ''}
      </section>
      <div class="tb-hero-wood-sill" aria-label="Thanh gỗ điều hướng banner sự kiện">
        ${slides.length > 1 ? `
          <div class="tb-wood-dots" role="tablist" aria-label="Chọn banner sự kiện">
            ${slides.map((sl, idx) => `
              <button type="button" role="tab" aria-selected="${idx === slideIdx ? 'true' : 'false'}" class="tb-wood-dot ${idx === slideIdx ? 'active' : ''}" data-banner-dot="${idx}" title="${esc(sl.title || `Banner ${idx + 1}`)}">
                <span class="tb-wood-dot-fill" aria-hidden="true"></span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

let _hubBannerHandlers = null;
let _hubBannerPaused = false;

function patchHubBannerInDom() {
  const wrap = document.getElementById('tb-hub-banner-wrap');
  if (!wrap) return;
  wrap.innerHTML = renderHubBannerInner(true);
  if (typeof _hubBannerHandlers === 'function') _hubBannerHandlers(wrap);
}

function startHubBannerAutoPlay() {
  clearTimeout(hubBannerTimer);
  const { slides, activeSlide } = getHubBannerSlides();
  if ((slides?.length || 0) <= 1) return;
  const ms = Math.max(4000, Number(activeSlide?.durationMs || state.hubBannerAutoPlayMs) || 10000);
  hubBannerTimer = setTimeout(() => {
    if (!_hubBannerPaused && !state.room && state.nav === 'play' && !hasOpenModal()) {
      state.hubBannerIdx = ((state.hubBannerIdx || 0) + 1) % slides.length;
      patchHubBannerInDom();
    }
    startHubBannerAutoPlay();
  }, ms);
}

async function bootstrap() {
  const [gamesRes, avRes, catRes, authCfg, bannerRes, boxRes] = await Promise.all([
    api('/api/games'),
    api('/api/avatars'),
    api('/api/catalog'),
    api('/api/auth/config'),
    api('/api/config/banners').catch(() => ({ ok: false, slides: [] })),
    api('/api/config/boxes').catch(() => ({ ok: false, games: {} })),
  ]);
  state.games = gamesRes.games || [];
  state.avatarItems = avRes.items || [];
  state.catalog = catRes || { cards: [], characters: [], expansions: [] };
  state.expansions = catRes.expansions || [];
  state.googleClientId = authCfg.googleClientId || null;
  state.hubBanners = Array.isArray(bannerRes?.slides) ? bannerRes.slides : [];
  state.hubBannerAutoPlayMs = Number(bannerRes?.autoPlayMs) || 10000;
  state.boxVariants = boxRes?.games || {};
  try {
    const qp = new URLSearchParams(location.search);
    const inv = (qp.get('join') || '').trim().toUpperCase().slice(0, 6);
    if (inv) state.pendingInviteCode = inv;
  } catch {}
  if (state.token) {
    const me = await api('/api/auth/me');
    if (me.ok) applySyncedAccount(me.account);
    else { state.token = null; localStorage.removeItem('lb_token'); }
  }
  if (!state.account) {
    // Open straight into Tụ Bàn Sảnh as ephemeral local guest (0 zombie rows in hub_db.json!)
    state.account = createEphemeralGuest();
  }
  connectWs();
  startHubBannerAutoPlay();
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
    state.authPromptOpen = false;
    localStorage.setItem('lb_token', res.token);
    const act = state.pendingAuthAction;
    state.pendingAuthAction = null;
    await refreshHubData();
    if (typeof act === 'function') act();
  }
}

async function loginGoogleIdToken(idToken) {
  const res = await api('/api/auth/google', { method: 'POST', body: JSON.stringify({ idToken }) });
  if (!res.ok) return notify(res.error || 'Xác thực Google thất bại');
  state.token = res.token;
  state.account = res.account;
  state.authPromptOpen = false;
  localStorage.setItem('lb_token', res.token);
  notify('Đã đăng nhập bằng Google!');
  const act = state.pendingAuthAction;
  state.pendingAuthAction = null;
  await refreshHubData();
  if (typeof act === 'function') act();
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

function renderAuthPromptModal() {
  if (!state.authPromptOpen) return '';
  return `
    <div class="auth-prompt-bg" id="auth-prompt-bg">
      <div class="auth-prompt-card" role="dialog" aria-modal="true" aria-label="Đăng nhập Tụ Bàn">
        <button type="button" class="auth-prompt-close" id="btn-auth-close" aria-label="Đóng">${ICONS.close}</button>
        <img src="${Assets.mascot('base')}" width="64" height="64" style="margin:0 auto 4px" alt="Tụ Bàn" />
        <h2 class="auth-prompt-title">Đăng nhập Tụ Bàn</h2>
        <p class="auth-prompt-sub">Lưu tiến trình, ELO, bạn bè & tải ảnh đại diện riêng khi chơi cùng cộng đồng.</p>
        ${state.googleClientId ? `
          <div id="gsi-btn-wrap" style="display:flex;justify-content:center;min-height:44px;margin:4px 0"></div>
          <div id="gsi-status-note" style="display:none;font-size:11.5px;color:#f3d286;background:rgba(168,131,70,0.14);border:1px solid rgba(168,131,70,0.4);border-radius:8px;padding:7px 10px;text-align:center"></div>
        ` : ''}
        <button type="button" class="tb-btn-gold btn-full" id="btn-guest">${ICONS.swords}<span>Chơi thử nhanh (Khách)</span></button>
        <button type="button" class="tb-btn-brass-ghost btn-full" id="btn-auth-later">Để sau · Tiếp tục xem sảnh</button>
      </div>
    </div>
  `;
}

function renderRail() {
  const { profile } = state.account;
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
  const unreadMail = getUnreadMailCount();
  const inviteCount = state.friends.incoming?.length || 0;
  return `
    ${state.mobileNavOpen ? `<div class="mobile-nav-backdrop" id="mobile-nav-backdrop"></div>` : ''}
    <button type="button" class="mobile-nav-trigger" id="btn-mobile-nav" aria-label="Mở menu điều hướng" title="Menu">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
        <line x1="4" y1="7" x2="20" y2="7"></line>
        <line x1="4" y1="12" x2="20" y2="12"></line>
        <line x1="4" y1="17" x2="20" y2="17"></line>
      </svg>
    </button>
    <aside class="rail ${state.sidebarExpanded ? 'expanded' : ''} ${state.mobileNavOpen ? 'mobile-open' : ''}">
      <div class="rail-header-row">
        <div class="rail-logo" id="rail-home" title="Tụ Bàn — Kho Board Game">
          <div class="tb-mascot-crest">
            <img src="${Assets.mascot('base')}" width="40" height="40" alt="Tụ Bàn Mascot 32-bit" />
          </div>
          <img class="rail-brand-wordmark mobile-show-brand" src="${Assets.brand('wordmark_tu_ban_vi.webp')}" alt="Tụ Bàn" />
        </div>
        <button type="button" class="mobile-drawer-close" id="btn-mobile-nav-close" aria-label="Đóng menu" title="Đóng menu"></button>
      </div>
      <nav class="rail-nav">
        <button class="rail-btn ${state.nav === 'play' && !state.room ? 'active' : ''}" data-nav="play">${ICONS.play}<span>Sảnh</span></button>
        <button class="rail-btn ${state.nav === 'shop' ? 'active' : ''}" data-nav="shop">${ICONS.chest}<span>Cửa Hàng</span></button>
        <button class="rail-btn ${state.nav === 'daily' ? 'active' : ''}" data-nav="daily">${ICONS.daily}<span>Nhiệm vụ</span></button>
        <button class="rail-btn ${state.nav === 'rank' ? 'active' : ''}" data-nav="rank">${ICONS.rank}<span>Xếp hạng</span></button>
        <button class="rail-btn ${state.nav === 'guide' ? 'active' : ''}" data-nav="guide">${ICONS.guide}<span>Luật chơi</span></button>
        <button class="rail-btn ${state.nav === 'friends' ? 'active' : ''}" data-nav="friends">${ICONS.users}<span>Bạn bè</span></button>
      </nav>
      <div class="rail-bottom">
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'friends' ? 'active' : ''}" data-dock="friends" title="Bạn bè & lời mời">
          ${ICONS.people}
          <span class="rail-bottom-lbl">Lời mời</span>
          ${inviteCount > 0 ? `<span class="rail-badge">${inviteCount}</span>` : ''}
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'inbox' ? 'active' : ''}" data-dock="inbox" title="Hòm thư">
          ${ICONS.bell}
          <span class="rail-bottom-lbl">Hòm thư</span>
          ${unreadMail > 0 ? `<span class="rail-badge">${unreadMail}</span>` : ''}
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'menu' ? 'active' : ''}" data-dock="menu" title="Cài đặt & tài khoản">
          ${ICONS.gear}
          <span class="rail-bottom-lbl">Cài đặt</span>
        </button>
        <button type="button" class="rail-avatar-corner ${state.nav === 'profile' ? 'active' : ''}" data-nav="profile" title="${esc(profile.displayName || 'Hồ sơ')} · Lv.${state.account?.user?.level || 1}">
          <span class="tb-av-medallion-wrap">
            ${renderSquareAvatar({
              src: avSrc,
              alt: profile.displayName || 'Avatar',
              frameId: profile.frameId,
              isCustom: isCustomAvatar(profile.avatarId),
              size: 52,
            })}
            <span class="tb-av-online-dot" aria-hidden="true"></span>
            <span class="tb-av-lvl-badge">Lv.${state.account?.user?.level || 1}</span>
          </span>
          <span class="rail-bottom-lbl">
            <b>${esc(profile.displayName || 'Hồ sơ')}</b>
            <small>Lv.${state.account?.user?.level || 1}</small>
          </span>
        </button>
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
                    <img class="${isCustomAvatar(f.avatarId) ? 'is-custom-av' : 'pixel-sprite'}" src="${resolveAvatarSrc(f.avatarId, '/assets/games/loan-bien/roles/role_deputy.webp')}" width="34" height="34" alt="" />
                  </div>
                  <div class="pop-row-meta">
                    <div class="pop-row-name">${f.displayName || f.username}</div>
                    <div class="pop-row-sub">@${f.username}</div>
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
                    <img class="pixel-sprite" src="/assets/games/loan-bien/roles/role_drifter.webp" width="34" height="34" alt="" />
                  </div>
                  <div class="pop-row-meta">
                    <div class="pop-row-name">${inv.fromName || inv.username || 'Người chơi'}</div>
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
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
  const items = [
    { id: 'play', label: 'Sảnh Tụ Bàn', icon: ICONS.play },
    { id: 'shop', label: 'Cửa Hàng', icon: ICONS.chest },
    { id: 'daily', label: 'Nhiệm vụ', icon: ICONS.daily },
    { id: 'rank', label: 'Xếp hạng', icon: ICONS.rank },
    { id: 'guide', label: 'Luật chơi', icon: ICONS.guide },
    { id: 'friends', label: 'Bạn bè', icon: ICONS.users },
    { id: 'profile', label: 'Hồ sơ', icon: ICONS.user },
  ];
  return `
    <div class="drawer-backdrop" id="drawer-backdrop">
      <aside class="lobby-drawer" id="lobby-drawer">
        <div class="drawer-head">
          <button type="button" class="drawer-close" id="btn-drawer-close" title="Đóng">${ICONS.close}</button>
          <div class="lobby-brand">
            <img src="${Assets.mascot('base')}" width="34" height="34" alt="Tụ Bàn" />
            <span>Tụ<b>Bàn</b></span>
          </div>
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
              <div class="drawer-user-name">${profile.displayName}</div>
              <div class="drawer-user-handle">@${user.username}</div>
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
          <div class="settings-label">Ngôn ngữ giao diện</div>
          <select id="set-locale" class="settings-select">
            <option value="vi" ${getLocale() === 'vi' ? 'selected' : ''}>Tiếng Việt</option>
            <option value="en" ${getLocale() === 'en' ? 'selected' : ''}>English (Preview)</option>
          </select>
        </div>
        <div class="settings-row">
          <div class="settings-label">Nhận mời vào phòng</div>
          <select id="set-invite-pref" class="settings-select">
            <option value="everyone" ${state.invitePref === 'everyone' ? 'selected' : ''}>Mọi người</option>
            <option value="friends" ${state.invitePref === 'friends' ? 'selected' : ''}>Chỉ bạn bè</option>
            <option value="none" ${state.invitePref === 'none' ? 'selected' : ''}>Tắt lời mời</option>
          </select>
        </div>
        <div class="settings-sec-title">HIỆU NĂNG &amp; TỐC ĐỘ KHUNG HÌNH</div>
        <div class="settings-fps-block">
          <div class="settings-fps-head">
            <div class="settings-label">Mức FPS mục tiêu (tối thiểu 60 FPS)</div>
            ${state.detectedHz ? `<span class="settings-hz-pill">Màn hình ~${state.detectedHz}Hz</span>` : ''}
          </div>
          <div class="settings-fps-grid" role="radiogroup" aria-label="Chọn tốc độ khung hình FPS">
            ${[
              { fps: 60, sub: 'Tiêu chuẩn · Mát máy' },
              { fps: 90, sub: 'Mượt cao · 90Hz' },
              { fps: 120, sub: 'Siêu mượt · 120Hz' },
            ].map((opt) => `
              <button type="button" class="tb-fps-opt ${state.targetFps === opt.fps ? 'active' : ''}" data-set-fps="${opt.fps}" role="radio" aria-checked="${state.targetFps === opt.fps}">
                <b>${opt.fps} FPS</b>
                <span>${opt.sub}</span>
              </button>
            `).join('')}
          </div>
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

function gameIconHtml(g) {
  const src = Assets.gameBox(g.id) || Assets.gamePlaque(g.id) || Assets.gameThumb(g.id);
  if (src) return `<img src="${src}" width="64" height="64" style="object-fit:contain" alt="${g.name}" />`;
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

const EXPANSION_SHORT_META = {
  base: { shortName: 'Bộ Gốc', badge: '80 lá · 16 tướng', tag: 'Bắt buộc' },
  high_noon: { shortName: 'Thời Tiết Biển', badge: '13 sự kiện', tag: 'Sự kiện' },
  dodge_city: { shortName: 'Cảng Bạc', badge: '3–8 người · +40 lá', tag: '8 Người' },
  a_fistful_of_cards: { shortName: 'Sương Mù Định Mệnh', badge: '15 sự kiện', tag: 'Sự kiện' },
  wild_west_show: { shortName: 'Hội Chợ Cảng Đen', badge: '10 sự kiện · 8 tướng', tag: 'Hỗn loạn' },
  gold_rush: { shortName: 'Đảo Kho Báu', badge: 'Vàng · 24 trang bị', tag: 'Kho báu' },
  valley_of_shadows: { shortName: 'Vực Sâu Đen', badge: '16 phục kích · 8 tướng', tag: 'Phục kích' },
  armed_and_dangerous: { shortName: 'Nạp Pháo Sẵn Sàng', badge: '32 thuốc súng · 13 lá', tag: 'Hỏa lực' },
  great_train_robbery: { shortName: 'Cướp Đoàn Thuyền Bạc', badge: '16 tàu bạc · 13 cảng', tag: 'Đoàn tàu' },
  legends: { shortName: 'Huyền Thoại Đại Dương', badge: '16 Huyền thoại · Feat', tag: 'Huyền thoại' },
  promo: { shortName: 'Thuyền Trưởng Truy Nã', badge: '5 tướng sưu tập', tag: 'Promo' },
};

function renderCreateTableModal() {
  if (!state.createModalOpen) return '';
  const cfg = state.createCfg;
  const selExps = Array.isArray(cfg.enabledExpansions) && cfg.enabledExpansions.length ? cfg.enabledExpansions : ['base'];
  const extraCount = selExps.filter((id) => id !== 'base').length;
  const hasDodge = selExps.includes('dodge_city');
  const optionalExps = (state.expansions || []).filter((ex) => !ex.required && ex.id !== 'base');
  const activeFocusId = cfg.focusedExpId && optionalExps.some((e) => e.id === cfg.focusedExpId)
    ? cfg.focusedExpId
    : (selExps.find((id) => id !== 'base') || 'base');
  const focusExp = (state.expansions || []).find((e) => e.id === activeFocusId) || {
    nameVi: 'Loạn Biển (Bộ gốc)',
    descriptionVi: 'Bộ bài gốc hải chiến: 4 vai trò ẩn, 16 thuyền trưởng và 80 lá bài chuẩn BANG!.',
  };

  return `
    <div class="tb-modal-bg" id="create-modal-bg">
      <div class="tb-create-modal${_tbCreateModalAnim ? ' tb-anim-enter' : ''}" role="dialog" aria-modal="true" aria-label="Tạo bàn Loạn Biển">
        <div class="tb-modal-head tb-create-head">
          <div class="tb-create-head-title-wrap">
            <span class="tb-create-head-crest" aria-hidden="true">${ICONS.anchor}</span>
            <h3 class="tb-create-title">TẠO BÀN MỚI</h3>
          </div>
          <button type="button" class="tb-modal-x tb-modal-x-ornate" id="btn-create-modal-x" aria-label="Đóng hộp thoại">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
              <path d="M6 6L18 18M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div class="tb-modal-body tb-create-body">
          <div class="tb-create-game-banner">
            <div class="tb-create-game-box-wrap">
              <img src="${Assets.gameBox('loan_bien', 'base')}" alt="Loạn Biển" />
            </div>
            <div class="tb-create-game-meta">
              <span class="tb-create-game-kicker">BÀN CHƠI RIÊNG · CHUẨN LUẬT GỐC</span>
              <div class="tb-create-game-title-row">
                <strong class="tb-create-game-name">LOẠN BIỂN</strong>
                <span class="tb-create-cap-badge ${hasDodge ? 'is-expanded' : ''}" id="tb-create-cap-badge">
                  ${hasDodge ? 'Sảnh 8 ghế (+1 · Cảng Bạc)' : 'Sảnh 7 ghế · Bộ gốc'}
                </span>
              </div>
              <p class="tb-create-game-sub">Mặc định sảnh 7 chỗ (từ 4 người bắt đầu) · Bật Cảng Bạc tự cộng thêm ô thứ 8</p>
            </div>
          </div>

          <div class="tb-create-section">
            <div class="tb-field-head-row">
              <span class="tb-field-lbl">Chế độ phòng</span>
              <span class="tb-field-hint" id="tb-priv-hint">${cfg.isPrivate ? 'Chỉ vào bằng mã 6 ký tự' : 'Hiển thị trên Sảnh Tụ Bàn'}</span>
            </div>
            <div class="tb-sliding-track tb-gold-track" id="tb-priv-track" style="--cols:2;--idx:${cfg.isPrivate ? 1 : 0}">
              <span class="tb-sliding-pill tb-gold-pill" aria-hidden="true"></span>
              <button type="button" class="tb-seg-btn ${!cfg.isPrivate ? 'active' : ''}" data-pick-priv="0">${ICONS.globe}<span>Công khai</span></button>
              <button type="button" class="tb-seg-btn ${cfg.isPrivate ? 'active' : ''}" data-pick-priv="1">${ICONS.lock}<span>Riêng tư</span></button>
            </div>
          </div>

          <div class="tb-exp-box tb-exp-showcase">
            <div class="tb-exp-box-head">
              <div>
                <span class="tb-field-lbl">BỘ BÀI &amp; ${optionalExps.length} HỘP MỞ RỘNG</span>
                <span class="tb-exp-sub-hint">Chạm hộp 3D để ghép thêm · Bật Cảng Bạc để mở ô người chơi thứ 8</span>
              </div>
              <span class="tb-exp-summary-pill" id="tb-create-exp-summary">${extraCount > 0 ? `Gốc + ${extraCount} mở rộng` : 'Chuẩn gốc (80 lá)'}</span>
            </div>
            <div class="tb-exp-mode-row">
              <button type="button" class="tb-exp-toggle-chip ${extraCount === 0 ? 'active' : ''}" id="btn-create-exp-base">Chỉ bản gốc (80 lá)</button>
              <button type="button" class="tb-exp-toggle-chip ${extraCount === optionalExps.length && optionalExps.length > 0 ? 'active' : ''}" id="btn-create-exp-all">
                ${extraCount === optionalExps.length && optionalExps.length > 0 ? '✓ Đã chọn tất cả' : `Bật tất cả (${optionalExps.length})`}
              </button>
            </div>
            <div class="tb-exp-gallery" id="tb-create-exp-list">
              <div class="tb-exp-card is-base locked" title="Bộ gốc Loạn Biển (luôn bật)">
                <span class="tb-exp-card-check">✓</span>
                <span class="tb-exp-card-tag is-base">BỘ GỐC</span>
                <div class="tb-exp-card-art">
                  <img src="${Assets.gameBox('loan_bien', 'base')}" alt="Loạn Biển Bộ Gốc" loading="eager" />
                </div>
                <strong class="tb-exp-card-name">Loạn Biển</strong>
                <small class="tb-exp-card-meta">7 ghế · 80 lá</small>
              </div>
              ${optionalExps.map((ex) => {
                const on = selExps.includes(ex.id);
                const meta = EXPANSION_SHORT_META[ex.id] || { shortName: ex.nameVi, badge: `${ex.year || ''}`, tag: 'Mở rộng' };
                const is8p = ex.id === 'dodge_city';
                return `
                  <button type="button" class="tb-exp-card ${on ? 'active' : ''} ${is8p ? 'is-8p' : ''}" data-create-exp="${ex.id}" title="${esc(ex.descriptionVi || ex.nameVi)}">
                    <span class="tb-exp-card-check">${on ? '✓' : '+'}</span>
                    <span class="tb-exp-card-tag ${is8p ? 'is-gold' : ''}">${esc(meta.tag)}</span>
                    <div class="tb-exp-card-art">
                      <img src="${Assets.lb.expansionBox(ex.id)}" alt="${esc(meta.shortName)}" loading="lazy" />
                    </div>
                    <strong class="tb-exp-card-name">${esc(meta.shortName)}</strong>
                    <small class="tb-exp-card-meta">${esc(meta.badge)}</small>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="tb-exp-detail-bar" id="tb-create-exp-detail">
              <strong>${esc(focusExp.nameVi)}:</strong>
              <span>${esc(focusExp.descriptionVi || '')}</span>
            </div>
          </div>
        </div>

        <div class="tb-modal-foot tb-create-foot">
          <button type="button" class="tb-btn-gold tb-btn-create-confirm" id="btn-confirm-create-table">MỞ BÀN NGAY</button>
        </div>
      </div>
    </div>
  `;
}

function renderMobileBottomNav() {
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
  const level = state.account?.user?.level || 1;
  const displayName = profile.displayName || 'Hồ sơ & Avatar';
  const tabs = [
    { id: 'play', label: 'Sảnh', icon: ICONS.play },
    { id: 'rank', label: 'Xếp hạng', icon: ICONS.rank },
    { id: 'shop', label: 'Cửa hàng', icon: ICONS.chest },
    { id: 'guide', label: 'Luật chơi', icon: ICONS.guide },
  ];
  return `
    <nav class="tb-mobile-bottom-nav" aria-label="Điều hướng nhanh Tụ Bàn">
      <button type="button" class="tb-tabbar-avatar-corner ${state.nav === 'profile' ? 'active' : ''}" data-nav="profile" aria-label="Hồ sơ ${esc(displayName)} — Cấp ${level}" title="${esc(displayName)} · Lv.${level}">
        <span class="tb-av-medallion-wrap">
          ${renderSquareAvatar({
            src: avSrc,
            alt: displayName,
            frameId: profile.frameId,
            isCustom: isCustomAvatar(profile.avatarId),
            size: 58,
          })}
          <span class="tb-av-online-dot" aria-hidden="true"></span>
          <span class="tb-av-lvl-badge">Lv.${level}</span>
        </span>
      </button>
      <div class="tb-tabbar-tabs">
        ${tabs.map((tb) => `
          <button type="button" class="tb-mbn-btn ${state.nav === tb.id ? 'active' : ''}" data-nav="${tb.id}">
            ${tb.icon}
            <span>${tb.label}</span>
          </button>
        `).join('')}
      </div>
    </nav>
  `;
}

function renderPlayHome() {
  const waiting = state.liveRooms.filter((r) => r.status === 'waiting' && !r.isPrivate && (state.gameFilter === 'all' || r.gameId === state.gameFilter));
  const playing = state.liveRooms.filter((r) => r.status === 'playing' && (state.gameFilter === 'all' || r.gameId === state.gameFilter));
  const shown = state.boardTab === 'waiting' ? waiting : playing;
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
  const wallet = state.shopLoadout?.wallet || { gold: 0, gem: 0 };

  const invVal = esc(state.pendingInviteCode || '');

  const cats = [
    { id: 'all', label: 'Tất cả' },
    { id: 'hidden_role', label: 'Ẩn vai' },
    { id: 'card', label: 'Game bài' },
    { id: 'board', label: 'Board game' },
    { id: 'party', label: 'Tiệc vui' },
    { id: 'classic', label: 'Cổ điển' },
  ];

  const baseGames = Array.isArray(state.games) ? [...state.games] : [];
  if (!baseGames.some((g) => g.id === 'co_caro')) {
    baseGames.push({
      id: 'co_caro',
      slug: 'co-caro',
      name: 'Cờ Caro / XO',
      category: 'classic',
      minPlayers: 2,
      maxPlayers: 2,
      isPlayable: false,
      tagline: 'Đấu trí 5 ô liên tiếp cổ điển trên bàn gỗ Tụ Bàn — nhanh gọn, kịch tính từng nước cờ.',
    });
  }
  const allGames = baseGames;
  const filteredGames = state.catalogCat === 'all' ? allGames : allGames.filter((g) => g.category === state.catalogCat);
  const tier1Ids = ['loan_bien', 'ma_soi', 'bai_thu', 'dao_chinh', 'meo_no', 'co_ty_phu', 'ban_tau'];
  const tier2Ids = ['hoa_thanh', 'noi_tu', 'co_caro'];
  const tier1Boxes = tier1Ids
    .map((id) => filteredGames.find((g) => g.id === id))
    .filter(Boolean);
  const tier2Plaques = tier2Ids
    .map((id) => filteredGames.find((g) => g.id === id))
    .filter(Boolean);
  const recentWorld = (state.worldChat || []).slice(-18);

  return `
    <header class="tb-hub-topbar">
      <div class="tb-brand-left">
        <button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">
          ${ICONS.menu}
        </button>
        <div class="tb-brand-title-wrap">
          ${Assets.wordmark('tu-ban', getLocale())
            ? `<img class="tb-wordmark-img" src="${Assets.wordmark('tu-ban', getLocale())}" alt="${esc(t('brand.name'))}" />`
            : `<span class="tb-brand-wordmark txt-carved-wood">${esc(t('brand.name'))}</span>`}
          <span class="tb-brand-sub">${esc(t('brand.sub'))}</span>
        </div>
      </div>

      <div class="tb-code-strip">
        <input id="join-code-input" placeholder="Nhập mã phòng (6 ký tự)..." maxlength="6" value="${invVal}" style="text-transform:uppercase" />
        <button type="button" class="tb-btn-emerald" id="btn-join-code">Vào</button>
      </div>

      <div class="tb-wallet-group">
        <button type="button" class="tb-wallet-pill" data-nav="shop" title="Mở Cửa Hàng Skin">
          ${ICONS.coin}<span>${Number(wallet.gold || 0).toLocaleString('vi-VN')}</span>
        </button>
        <button type="button" class="tb-wallet-pill" data-nav="shop" title="Ngọc Tụ Bàn · Mở Cửa Hàng">
          ${ICONS.gem}<span>${Number(wallet.gem || 0).toLocaleString('vi-VN')}</span>
        </button>
      </div>
    </header>

    <div class="tb-hub-grid">
      <div class="tb-hub-main">
        <div class="tb-banner-wrap" id="tb-hub-banner-wrap">
          ${renderHubBannerInner(_tbViewChanged)}
        </div>

        <section class="tb-quick-strip" aria-label="Thao tác nhanh Sảnh Tụ Bàn">
          <button type="button" class="tb-quick-card is-primary" id="btn-quick-play">
            <span class="tb-quick-ico">${ICONS.swords}</span>
            <span class="tb-quick-copy">
              <b>Chơi Nhanh</b>
              <small>${waiting.length > 0 ? `Vào ngay ${waiting.length} phòng mở` : 'Mở bàn Loạn Biển + Bot AI'}</small>
            </span>
          </button>
          <button type="button" class="tb-quick-card" id="btn-quick-private">
            <span class="tb-quick-ico">${ICONS.lock}</span>
            <span class="tb-quick-copy">
              <b>Phòng Riêng</b>
              <small>Tạo mã 6 ký tự mời bạn</small>
            </span>
          </button>
          <button type="button" class="tb-quick-card" data-nav="rank">
            <span class="tb-quick-ico">${ICONS.rank}</span>
            <span class="tb-quick-copy">
              <b>Xếp Hạng</b>
              <small>Đua top mùa Loạn Biển</small>
            </span>
          </button>
          <button type="button" class="tb-quick-card" data-nav="shop">
            <span class="tb-quick-ico">${ICONS.chest}</span>
            <span class="tb-quick-copy">
              <b>Cửa Hàng</b>
              <small>Skin bàn · Khung 2D · Bài</small>
            </span>
          </button>
        </section>

        <div class="tb-code-strip tb-mobile-code-strip">
          <input id="join-code-input-m" placeholder="Nhập mã phòng 6 ký tự..." maxlength="6" value="${invVal}" style="text-transform:uppercase" />
          <button type="button" class="tb-btn-emerald" id="btn-join-code-m">Vào</button>
        </div>

        <section class="tb-shelf-section">
          <div class="tb-shelf-head">
            <div class="tb-shelf-title-wrap">
              ${Assets.wordmark('kho-game', getLocale())
                ? `<img class="tb-shelf-title-img" src="${Assets.wordmark('kho-game', getLocale())}" alt="KHO GAME TỤ BÀN" />`
                : `<h2 class="tb-shelf-heading">KHO GAME <span>TỤ BÀN</span></h2>`}
              <span class="tb-count-pill" title="Tự động cập nhật theo danh mục & kho game">
                <b>${filteredGames.length}</b>
                <small>${state.catalogCat === 'all' ? 'trò chơi' : `/ ${allGames.length}`}</small>
              </span>
            </div>
            <div class="tb-cat-pills" id="tb-cat-pills">
              ${cats.map((c) => `<button type="button" class="tb-cat-pill ${state.catalogCat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>`).join('')}
            </div>
          </div>

          <div class="tb-cabinet-wrap">
            ${tier1Boxes.length > 0 ? `
              <div class="tb-tier-block">
                <div class="tb-tier-head">
                  <div class="tb-tier-label">
                    ${Assets.wordmark('tu-hop', getLocale())
                      ? `<img class="tb-tier-title-img" src="${Assets.wordmark('tu-hop', getLocale())}" alt="TỦ HỘP BOARD GAME" />`
                      : `<span>TỦ HỘP BOARD GAME</span>`}
                    <span class="tb-tier-count-badge"><b>${tier1Boxes.length}</b><em>HỘP 3D</em></span>
                  </div>
                </div>
                <div class="tb-cabinet-scroll" id="shelf-tier1">
                  ${tier1Boxes.map((g, idx) => `
                    <button type="button" class="tb-box-item ${_tbViewChanged ? 'tb-anim-enter ' : ''}${g.isPlayable ? 'is-playable' : 'is-soon'}" data-game-id="${g.id}" data-open-game="${g.id}" style="--stagger-i:${idx}" title="${esc(g.tagline || g.name)}">
                      <div class="tb-box-art-wrap">
                        <img src="${resolveGameBox(g.id)}" alt="${esc(g.name)}" />
                        <div class="tb-box-sheen" aria-hidden="true"></div>
                      </div>
                      <span class="tb-box-ground-shadow" aria-hidden="true"></span>
                      <span class="tb-box-cta-hint">${g.isPlayable ? 'Vào game →' : 'Khám phá →'}</span>
                    </button>
                  `).join('')}
                </div>
                <div class="tb-cabinet-shelf-beam" aria-hidden="true"></div>
              </div>
            ` : ''}

            ${tier2Plaques.length > 0 ? `
              <div class="tb-tier-block ${tier1Boxes.length > 0 ? 'tb-tier2-panel' : ''}">
                <div class="tb-tier-head">
                  <div class="tb-tier-label">
                    ${Assets.wordmark('goc-giai-tri', getLocale())
                      ? `<img class="tb-tier-title-img" src="${Assets.wordmark('goc-giai-tri', getLocale())}" alt="GÓC GIẢI TRÍ & CỜ BÀN" />`
                      : `<span>GÓC GIẢI TRÍ &amp; CỜ BÀN</span>`}
                    <span class="tb-tier-count-badge"><b>${tier2Plaques.length}</b><em>TRÒ CHƠI</em></span>
                  </div>
                </div>
                <div class="tb-cabinet-scroll" id="shelf-tier2">
                  ${tier2Plaques.map((g) => `
                    <button type="button" class="tb-plaque-item" data-game-id="${g.id}" data-open-game="${g.id}" title="${esc(g.tagline || g.name)}">
                      <img src="${Assets.gamePlaque(g.id)}" alt="${esc(g.name)}" />
                      <span class="tb-box-cta-hint">${g.minPlayers}–${g.maxPlayers} người · Khám phá →</span>
                    </button>
                  `).join('')}
                </div>
                <div class="tb-cabinet-shelf-beam" aria-hidden="true"></div>
              </div>
            ` : ''}

            ${(tier1Boxes.length === 0 && tier2Plaques.length === 0) ? `
              <div class="tb-tier-empty">Chưa có trò chơi nào trong danh mục này.</div>
            ` : ''}
          </div>
        </section>
      </div>

      <aside class="tb-hub-side">
        <section class="tb-panel">
          <div class="tb-board-head">
            <h3>BÀN ĐANG MỞ</h3>
            <button type="button" class="tb-btn-gold" style="padding:6px 12px;font-size:12px" id="btn-create-private">+ Tạo phòng</button>
          </div>
          <div class="tb-board-tabs">
            <div class="tb-sliding-track" style="--cols:2;--idx:${state.boardTab === 'playing' ? 1 : 0}">
              <span class="tb-sliding-pill" aria-hidden="true"></span>
              <button type="button" class="tb-board-tab ${state.boardTab === 'waiting' ? 'active' : ''}" data-btab="waiting">Phòng chờ (${waiting.length})</button>
              <button type="button" class="tb-board-tab ${state.boardTab === 'playing' ? 'active' : ''}" data-btab="playing">Đang đấu (${playing.length})</button>
            </div>
          </div>
          <div class="tb-room-list">
            ${shown.length === 0 ? `
              <div class="tb-empty-rooms">
                <div class="tb-empty-crest" aria-hidden="true">${ICONS.swords}</div>
                <h4>${state.boardTab === 'waiting' ? 'Chưa có phòng chờ công khai' : 'Chưa có trận đang diễn ra'}</h4>
                <p>Chỉ hiển thị phòng thật từ máy chủ (0 dữ liệu giả). Mở bàn mới để mời bạn bè hoặc đấu Bot AI ngay!</p>
                <button type="button" class="tb-btn-gold tb-empty-cta" id="btn-empty-create">${ICONS.swords}<span>Tạo bàn mở</span></button>
              </div>
            ` : shown.map((r) => `
              <div class="tb-room-row">
                <img src="${Assets.gameBox(r.gameId || 'loan_bien') || Assets.gameBox('loan_bien')}" alt="Loạn Biển" style="width:42px;height:42px;object-fit:contain" />
                <div class="tb-room-info">
                  <div class="tb-room-name">${esc(r.hostName)} · Loạn Biển</div>
                  <div class="tb-room-sub">
                    <span class="tb-room-code">${esc(r.code)}</span>
                    <span style="display:inline-flex;align-items:center;gap:4px">${ICONS.users}${r.playerCount}/${r.maxPlayers}</span>
                  </div>
                </div>
                <button type="button" class="tb-btn-emerald" style="padding:6px 12px;font-size:12px" data-join="${esc(r.code)}">${r.status === 'playing' ? 'Xem' : 'Vào'}</button>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="tb-panel tb-world-panel">
          <div class="tb-board-head">
            <h3 class="tb-world-title">${ICONS.worldChat}<span>KÊNH THẾ GIỚI</span><em class="tb-world-count">${(state.worldChat || []).length}</em></h3>
            <span class="tb-world-live-pill"><i class="tb-live-dot" aria-hidden="true"></i>Quán rượu</span>
          </div>
          <div class="tb-world-msgs" id="hub-world-msgs">
            ${recentWorld.length === 0
              ? `<div class="tb-world-empty">
                  <div class="tb-world-empty-ico" aria-hidden="true">${ICONS.chat}</div>
                  <b>Quán rượu đang yên ắng</b>
                  <span>Gửi lời chào đến các thuyền trưởng Tụ Bàn nhé!</span>
                </div>`
              : recentWorld.map((m) => `<div class="tb-world-msg"><b>${esc(m.displayName || 'Khách')}:</b>${esc(m.text)}</div>`).join('')}
          </div>
          <form class="tb-world-form" id="hub-world-chat-form">
            <input id="hub-world-chat-input" placeholder="Nhắn trên kênh thế giới..." maxlength="180" autocomplete="off" />
            <button type="submit" class="tb-world-send" title="Gửi tin nhắn" aria-label="Gửi tin nhắn">➤</button>
          </form>
        </section>
      </aside>
    </div>

    <div class="tb-mobile-cta-dock">
      <button type="button" class="tb-btn-gold" id="btn-mobile-create">${ICONS.swords}<span>TẠO BÀN CHƠI</span></button>
      <button type="button" class="tb-mobile-chat-btn" id="btn-mobile-world-chat" title="Kênh thế giới" aria-label="Mở chat thế giới">
        ${ICONS.chat}
      </button>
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
    '/assets/games/loan-bien/roles/role_marshal.webp',
    '/assets/games/loan-bien/roles/role_deputy.webp',
    '/assets/games/loan-bien/roles/role_bandit.webp',
    '/assets/games/loan-bien/roles/role_drifter.webp',
  ];

  return `
    <div class="pirate-lobby-scene">
      <header class="lobby-topbar">
        <div class="lobby-topbar-left">
          <button type="button" class="lobby-top-btn" id="btn-lobby-menu" title="Mở thanh điều hướng">
            ${ICONS.menu}
          </button>
          <button type="button" class="lobby-brand" id="btn-lobby-home" title="Về sảnh chính">
            <img class="tb-lobby-mascot" src="${Assets.mascot('loan-bien')}" width="32" height="32" alt="Loạn Biển" />
            ${Assets.wordmark('loan-bien', getLocale())
              ? `<img class="tb-lobby-wordmark-img" src="${Assets.wordmark('loan-bien', getLocale())}" alt="LOẠN BIỂN" />`
              : `<span>Loạn<b>Biển</b></span>`}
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

      <div class="tb-wr-stage">
        <div class="tb-wr-main">
          <div class="pirate-room-card">
            <div class="pirate-card-head">
              <div class="pirate-card-title">
                <img src="${Assets.gameBox('loan_bien')}" width="28" height="28" style="object-fit:contain" alt="Loạn Biển" />
                ${isHost
                  ? `<button type="button" class="pirate-privacy-btn" id="btn-toggle-privacy" title="Nhấn để đổi Công khai / Riêng tư">Phòng ${r.roomSettings?.isPrivate ? 'riêng tư' : 'công khai'}</button>`
                  : `<span style="font-weight:800;color:#f5e2b8">Phòng ${r.roomSettings?.isPrivate ? 'riêng tư' : 'công khai'}</span>`}
              </div>
              <div class="pirate-card-meta">
                ${isHost ? `<button type="button" class="pirate-invite-btn" id="btn-add-bot">+ Bot AI</button>` : ''}
                <span class="pirate-count">${r.players.length}/${maxP}</span>
              </div>
            </div>

            <div class="pirate-seat-list">
              ${r.players.map((p) => {
                const isMeRow = p.id === r.youId;
                const isHostRow = p.id === r.hostId;
                const pAvatarId = isMeRow ? (state.account?.profile?.avatarId || p.avatarId) : p.avatarId;
                const pFrameId = isMeRow ? (state.account?.profile?.frameId || p.frameId) : p.frameId;
                const pNameplateId = isMeRow ? (state.account?.profile?.nameplateId || p.nameplateId) : p.nameplateId;
                const avSrc = resolveAvatarSrc(pAvatarId, p.isBot ? '/assets/games/loan-bien/roles/role_bandit.webp' : '/assets/games/loan-bien/roles/role_marshal.webp');
                const np = resolveNameplate(pNameplateId, isHostRow);
                const bubble = r.chatBubbles?.[p.id];
                return `
                <div class="pirate-seat tb-wr-seat ${np.cls} ${isHostRow ? 'is-host' : ''}" data-wr-seat="${esc(p.id)}">
                  <button type="button" class="pirate-seat-left tb-seat-inspect-btn" data-inspect-room-player="${esc(p.id)}" title="Chạm để xem hồ sơ hoặc tương tác với ${esc(p.name)}">
                    <div class="pirate-seat-av tb-wr-av-wrap">
                      ${renderSquareAvatar({
                        src: avSrc,
                        alt: p.name,
                        frameId: pFrameId,
                        isCustom: isCustomAvatar(pAvatarId),
                        size: 52,
                        extraClass: 'wr-sq-av',
                      })}
                      ${bubble ? `<div class="avatar-chat-bubble">${esc(bubble.text)}</div>` : ''}
                    </div>
                    <div class="pirate-seat-info">
                      <div class="pirate-seat-name">
                        <span>${esc(p.name)}</span>
                        ${isMeRow ? '<span class="tb-me-chip">Bạn</span>' : ''}
                        ${p.isBot ? '<span class="pill muted">Bot</span>' : ''}
                      </div>
                      <div class="pirate-seat-sub">${isHostRow ? 'Thuyền trưởng chủ phòng' : (p.ready ? 'Sẵn sàng ra khơi' : 'Đang chờ')} · <span class="tb-seat-tap-hint">Chạm xem hồ sơ</span></div>
                    </div>
                  </button>
                  ${isHostRow
                    ? `<span class="pirate-host-key" title="Chủ phòng">${ICONS.hostKey}</span>`
                    : `<div class="pirate-seat-actions">
                        <span class="pill teal">${p.ready ? 'Sẵn sàng' : 'Chờ'}</span>
                        ${isHost ? `<button type="button" class="pirate-kick-btn" data-remove-bot="${p.id}" title="${p.isBot ? 'Đuổi Bot' : 'Mời rời phòng'}">${ICONS.close}</button>` : ''}
                      </div>`}
                </div>
                `;
              }).join('')}
              ${Array.from({ length: empties }).map(() => `
                <button type="button" class="pirate-seat empty" data-open-invite-friends="1" title="Nhấn để mời bạn bè vào bàn">
                  <span class="pirate-seat-plus-wrap">
                    <img class="pirate-seat-plus-ico" src="${Assets.plusInvite()}" width="34" height="34" alt="Mời bạn bè" />
                    <span class="pirate-seat-empty-copy">
                      <b>Chỗ trống</b>
                      <small>Chạm để mời bạn bè</small>
                    </span>
                  </span>
                  <span class="pirate-seat-invite-tag">+ Mời bạn</span>
                </button>
              `).join('')}
            </div>

            <div class="pirate-card-foot">
              <div class="pirate-code-wrap">
                <span class="pirate-code-lbl">MÃ PHÒNG</span>
                <button type="button" class="pirate-code-chip" id="btn-copy-code" title="Nhấn để sao chép mã phòng">
                  <b>${r.roomCode}</b>
                  ${ICONS.link}
                </button>
                ${r.players.length < 2 && state.inviteTipVisible ? `<button type="button" class="pirate-invite-tip" id="btn-dismiss-invite-tip" title="Nhấn để ẩn">Gửi mã mời bạn bè</button>` : ''}
              </div>
              ${(() => {
                const minP = r.enabledExpansions.includes('dodge_city') ? 3 : 4;
                const missing = Math.max(0, minP - r.players.length);
                const unreadyHumans = r.players.filter((p) => !p.isBot && p.id !== r.hostId && !p.ready).length;
                if (!isHost) {
                  const meReady = r.players.find((x) => x.id === r.youId)?.ready;
                  return `<button type="button" class="btn ${meReady ? 'btn-ghost' : 'btn-teal'} pirate-start-btn" id="btn-toggle-ready">${meReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}</button>`;
                }
                if (missing > 0) {
                  return `<button type="button" class="btn btn-ghost pirate-start-btn is-locked" id="btn-start-game" title="Cần tối thiểu ${minP} người (mời bạn hoặc thêm Bot AI)">Cần thêm ${missing} người (${r.players.length}/${minP})</button>`;
                }
                if (unreadyHumans > 0) {
                  return `<button type="button" class="btn btn-ghost pirate-start-btn is-locked" id="btn-start-game" title="Chờ tất cả người chơi bấm Sẵn sàng">Chờ ${unreadyHumans} người sẵn sàng</button>`;
                }
                return `<button type="button" class="btn btn-gold pirate-start-btn" id="btn-start-game">Bắt đầu (${r.players.length} người)</button>`;
              })()}
            </div>
          </div>

          <div class="pirate-exp-wrap">
            <button type="button" class="pirate-exp-toggle" id="btn-toggle-exp-panel">
              <span style="display:inline-flex;align-items:center;gap:8px">${ICONS.chest}<span>Gói mở rộng (${r.enabledExpansions.length}/${Math.max(11, state.expansions.length)})</span></span>
              <span class="tb-collapse-btn" aria-hidden="true">
                <img class="tb-collapse-ico ${state.lobbyExpOpen ? 'is-open' : ''}" src="${Assets.collapseChevron()}" width="28" height="28" alt="" />
              </span>
            </button>
            ${state.lobbyExpOpen ? `
              <div class="pirate-exp-drawer">
                <div class="exp-grid">
                  ${state.expansions.map((ex) => `<button type="button" class="exp-chip ${r.enabledExpansions.includes(ex.id) ? 'on' : ''}" ${!isHost || ex.required ? 'disabled' : ''} data-toggle-exp="${ex.id}">${ex.nameVi}</button>`).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <aside class="tb-wr-chat-panel ${state.lobbyChatOpen ? '' : 'is-collapsed-mobile'}" id="tb-wr-chat-panel" aria-label="Khung chat phòng chờ">
          <div class="lobby-chat-tabs">
            <button type="button" class="lobby-chat-tab ${state.lobbyChatTab === 'room' ? 'active' : ''}" data-lctab="room">
              ${ICONS.chat}<span>Chat Phòng (${roomMsgs.length})</span>
            </button>
            <button type="button" class="lobby-chat-tab ${state.lobbyChatTab === 'world' ? 'active' : ''}" data-lctab="world">
              ${ICONS.users}<span>Thế giới</span>
            </button>
            <button type="button" class="tb-collapse-btn lobby-chat-min" id="btn-min-chat" title="Thu gọn khung chat" aria-label="Thu gọn khung chat">
              <img class="tb-collapse-ico ${state.lobbyChatOpen ? 'is-open' : ''}" src="${Assets.collapseChevron()}" width="28" height="28" alt="" />
            </button>
          </div>
          <div class="lobby-chat-body" id="lobby-chat-body">
            ${activeMsgs.length === 0
              ? `<div class="tb-wr-chat-empty">
                  <img class="tb-wr-chat-mascot" src="${Assets.mascot('loan-bien')}" width="44" height="44" alt="Mascot" />
                  <b>${state.lobbyChatTab === 'room' ? 'Khung chat phòng sẵn sàng' : 'Kênh thế giới yên ắng'}</b>
                  <span>Gửi lời chào hoặc bàn chiến thuật cùng thủy thủ đoàn!</span>
                  <div class="chat-quick-row">
                    ${['Chào cả nhà! ⚓', 'Sẵn sàng! 🔥', 'Thêm Bot đi!'].map((txt) => `<button type="button" class="chat-quick-chip" data-qchat="${txt}">${txt}</button>`).join('')}
                  </div>
                </div>`
              : activeMsgs.map((m) => {
                  const isSys = (m.displayName || m.name) === 'Hệ thống';
                  return isSys
                    ? `<div class="lobby-chat-sys">${ICONS.anchor} ${esc(m.text)}</div>`
                    : `<div class="lobby-chat-msg"><b>${esc(m.displayName || m.name || 'Thuyền trưởng')}:</b><span>${esc(m.text)}</span></div>`;
                }).join('')}
          </div>
          ${state.lobbyEmojiOpen ? `
            <div class="chat-emoji-tray">
              ${['⚓','🏴‍☠️','⚔️','💣','🧭','🔥','😂','👍','😎','🤝','🎯','🃏'].map((em) => `<button type="button" class="chat-em-btn" data-em="${em}">${em}</button>`).join('')}
            </div>
          ` : ''}
          <form id="lobby-chat-form" class="lobby-chat-form">
            <div class="chat-input-wrap">
              <input id="lobby-chat-input" placeholder="${state.lobbyChatTab === 'room' ? 'Nhắn trong phòng chờ...' : 'Nhắn kênh thế giới...'}" maxlength="240" autocomplete="off" />
              <button type="button" class="chat-em-toggle" id="btn-emoji-toggle" title="Biểu tượng cảm xúc">${ICONS.smile}</button>
            </div>
            <button type="submit" class="tb-wr-chat-send">Gửi</button>
          </form>
        </aside>
      </div>

      ${(() => {
        const ip = state.inspectedRoomPlayerId ? r.players.find((x) => x.id === state.inspectedRoomPlayerId) : null;
        if (!ip) return '';
        const isSelf = ip.id === r.youId;
        const isHostTarget = ip.id === r.hostId;
        const ipAv = isSelf ? (state.account?.profile?.avatarId || ip.avatarId) : ip.avatarId;
        const ipFr = isSelf ? (state.account?.profile?.frameId || ip.frameId) : ip.frameId;
        const ipNp = resolveNameplate(isSelf ? (state.account?.profile?.nameplateId || ip.nameplateId) : ip.nameplateId, isHostTarget);
        const ipAvSrc = resolveAvatarSrc(ipAv, ip.isBot ? '/assets/games/loan-bien/roles/role_bandit.webp' : '/assets/games/loan-bien/roles/role_marshal.webp');
        const alreadyFriend = Boolean(ip.userId && (state.friends?.friends || []).some((f) => f.userId === ip.userId || f.id === ip.userId));
        const wins = ip.stats?.wins ?? 0;
        const matches = ip.stats?.matches ?? 0;
        const wr = matches > 0 ? `${Math.round((wins / matches) * 100)}%` : '—';
        return `
        <div class="modal-bg" id="room-player-modal-bg">
          <div class="tb-player-card-modal ${ipNp.cls}" role="dialog" aria-modal="true" aria-label="Hồ sơ người chơi">
            <div class="tb-pcm-banner">
              <div class="tb-pcm-av">
                ${renderSquareAvatar({
                  src: ipAvSrc,
                  alt: ip.name,
                  frameId: ipFr,
                  isCustom: isCustomAvatar(ipAv),
                  size: 80,
                })}
              </div>
              <div class="tb-pcm-meta">
                <h3>${esc(ip.name)} ${ip.isBot ? '<span class="pill muted">Bot AI</span>' : ''}</h3>
                <div class="tb-pcm-sub">${ip.username ? `@${esc(ip.username)}` : (isHostTarget ? 'Chủ phòng' : 'Thuyền viên')} · ${esc(ipNp.nameVi)}</div>
                <div class="tb-pcm-stats">
                  <span>🏆 Thắng: <b>${wins}</b></span>
                  <span>⚓ Trận: <b>${matches}</b></span>
                  <span>🎯 Tỉ lệ: <b>${wr}</b></span>
                </div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm tb-pcm-close" id="btn-room-player-close" aria-label="Đóng">×</button>
            </div>
            ${ip.bio ? `<div class="tb-pcm-bio">“${esc(ip.bio)}”</div>` : ''}
            ${!isSelf ? `
              <div class="tb-pcm-section-lbl">Tương tác chọc ghẹo trong phòng</div>
              <div class="tb-pcm-poke-grid">
                ${ROOM_POKE_ACTIONS.map((act) => `
                  <button type="button" class="tb-poke-btn" data-room-poke="${act.id}" data-poke-target="${esc(ip.id)}">
                    <span class="em">${act.emoji}</span>
                    <span>${act.label}</span>
                  </button>
                `).join('')}
              </div>
            ` : `
              <div class="tb-pcm-self-note">Đây là thẻ hồ sơ của bạn. Bạn có thể đổi <b>Khung Avatar 2D</b> & <b>Khung Biển Tên</b> trong mục <b>Hồ sơ</b>!</div>
            `}
            <div class="tb-pcm-foot">
              ${!isSelf && !ip.isBot && ip.username && !alreadyFriend && !isEphemeralGuest()
                ? `<button type="button" class="btn btn-gold btn-sm" id="btn-pcm-add-friend" data-add-uname="${esc(ip.username)}">🤝 Kết bạn</button>`
                : ''}
              ${isSelf
                ? `<button type="button" class="btn btn-gold btn-sm" id="btn-pcm-edit-own">✨ Đổi khung & Biển tên</button>`
                : ''}
              ${isHost && !isSelf
                ? `<button type="button" class="btn btn-danger btn-sm" id="btn-pcm-kick" data-kick-id="${esc(ip.id)}">🚫 Mời rời phòng</button>`
                : ''}
              <button type="button" class="btn btn-ghost btn-sm" id="btn-room-player-ok">Đóng</button>
            </div>
          </div>
        </div>`;
      })()}

      <div class="lobby-bottom-bar">
        <button type="button" class="tb-btn-crimson lobby-leave-btn" id="btn-leave-room">${ICONS.logout}<span>Rời phòng</span></button>
        <div class="lobby-bottom-tools">
          <button type="button" class="lobby-spec-pill ${state.lobbyBottomPop === 'players' ? 'active' : ''}" data-lbpop="players" title="Người chơi & Người xem">
            ${ICONS.eye}
            <span>${specCount}</span>
          </button>

          <button type="button" class="lobby-px-btn ${state.voiceMuted ? 'muted' : 'active'}" id="btn-tool-voice" title="${state.voiceMuted ? 'Bật tai nghe / mic' : 'Tắt tai nghe / mic'}">
            ${state.voiceMuted ? ICONS.hpOff : ICONS.hpOn}
          </button>

          <button type="button" class="lobby-px-btn ${state.lobbyBottomPop === 'settings' ? 'active' : ''}" data-lbpop="settings" title="Cài đặt & Luật chơi">
            ${ICONS.gear}
          </button>

          <button type="button" class="lobby-px-btn chat-btn ${state.lobbyChatOpen ? 'active' : ''}" id="btn-tool-chat" title="Ẩn/hiện khung chat phòng">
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
                <img class="${isCustomAvatar(p.avatarId) ? 'is-custom-av' : 'pixel-sprite'}" src="${resolveAvatarSrc(p.avatarId, p.isBot ? '/assets/games/loan-bien/roles/role_bandit.webp' : '/assets/games/loan-bien/roles/role_marshal.webp')}" width="32" height="32" alt="" />
              </div>
              <div class="pop-row-meta">
                <div class="pop-row-name" style="display:flex;align-items:center;gap:5px">${p.name} ${p.id === r.hostId ? ICONS.crown : ''}</div>
                <div class="pop-row-sub">${p.isBot ? 'Bot AI' : 'Người chơi'}</div>
              </div>
              <span class="pill teal">${p.ready ? 'Sẵn sàng' : 'Chờ'}</span>
            </div>
          `).join('')}
          ${(r.spectators || []).length ? `<div class="mail-group-lbl">Người xem</div>` + r.spectators.map((s) => `<div class="pop-row"><div class="pop-row-meta"><div class="pop-row-name">${s.name || 'Khán giả'}</div></div></div>`).join('') : ''}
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
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/games/loan-bien/roles/role_marshal.webp" width="38" height="38" alt="" /><b>Đô Đốc</b><span>Lộ mặt · Hơn 1 máu</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/games/loan-bien/roles/role_deputy.webp" width="38" height="38" alt="" /><b>Sĩ Quan</b><span>Bảo vệ Đô Đốc</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/games/loan-bien/roles/role_bandit.webp" width="38" height="38" alt="" /><b>Hải Tặc</b><span>Hạ Đô Đốc</span></div>
            <div class="guide-role-box"><img class="pixel-sprite" src="/assets/games/loan-bien/roles/role_drifter.webp" width="38" height="38" alt="" /><b>Đánh Thuê</b><span>Sống cuối cùng</span></div>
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

function isQuickdrawCardUi(me, card) {
  if (!card) return false;
  if (card.id === 'quickdraw' || card.id === 'dc_quickdraw') return true;
  return me?.character?.id === 'base_twin_janet' && card.category === 'defense';
}

function canRespondWithCardUi(me, pending, card) {
  if (!card || !pending) return false;
  if (pending.type === 'duel' || pending.type === 'aoe_quickdraw') {
    return isQuickdrawCardUi(me, card);
  }
  if (pending.type === 'attack' || pending.type === 'aoe_dodge') {
    if (card.category === 'defense') return true;
    if (me?.character?.id === 'base_twin_janet' && (card.id === 'quickdraw' || card.id === 'dc_quickdraw')) return true;
    if (me?.character?.id === 'dc_mirage_elena') return true;
  }
  return false;
}

function cardNeedsTargetUi(me, card) {
  if (!card) return false;
  const TARGET_IDS = ['quickdraw', 'dc_quickdraw', 'rustle', 'snatch', 'stockade', 'duel', 'dc_punch'];
  return TARGET_IDS.includes(card.id) || isQuickdrawCardUi(me, card);
}

// Combat FX & Deck Animations extracted to ./games/loan-bien/combatFx.js

function renderTabletop() {
  const r = state.room;
  const g = r.game;
  const me = g.players.find((p) => p.id === r.youId) || g.players[0];
  const isMyTurn = g.turnPlayerId === r.youId && g.phase === 'play' && !r.isSpectator;
  const awaitingDef = g.phase === 'awaiting_response' && g.pending?.targetId === r.youId && !r.isSpectator;
  const pendingType = g.pending?.type || null;
  const lastLog = g.log?.length ? g.log[g.log.length - 1].text : 'Ván đấu bắt đầu';
  const viewOffset = ((state.tableViewOffset || 0) % g.players.length + g.players.length) % g.players.length;
  const ordered = orderPlayersClockwise(g.players, me.id, viewOffset);

  // Compute mathematically safe clockwise 6-o'clock coordinates (refined live by ResizeObserver)
  const initLayout = computeClockwiseSeatLayout({
    count: ordered.length,
    stageW: Math.min(1040, window.innerWidth - 40),
    stageH: Math.max(260, Math.round(window.innerHeight * 0.52)),
  });
  const seatCoords = initLayout.coords;
  const discardFan = (g.lastDiscard || []).slice(0, 3);
  const discardHtml = discardFan.length
    ? discardFan.slice().reverse().map((dc, k, arr) => {
        const isTop = k === arr.length - 1;
        const depth = arr.length - 1 - k;
        const oy = depth * 2;
        if (!isTop) {
          return `<div class="lb-discard-under-layer" style="transform:translate3d(0,${oy}px,0)" aria-hidden="true"></div>`;
        }
        const gm = cardGroupMeta(dc);
        const isRedSuit = dc.suit === 'hearts' || dc.suit === 'diamonds';
        return `
          <div class="lb-discard-full-card lb-card-linen ${gm.cls} is-top" title="${esc(dc.nameVi || dc.id)}">
            <div class="lb-discard-top-row">
              <span class="lb-discard-rank ${isRedSuit ? 'red' : ''}">${esc(dc.rank || '')}${dc.suit ? renderSuitSvg(dc.suit) : ''}</span>
            </div>
            <div class="lb-discard-art-box">
              <img src="${Assets.lb.cardArt(dc.id)}" alt="${esc(dc.nameVi || dc.id)}" onerror="this.style.display='none'" />
            </div>
            <div class="lb-discard-name">${esc(dc.nameVi || dc.id)}</div>
          </div>
        `;
      }).join('')
    : `<span class="lb-discard-empty-lbl">BỎ BÀI</span>`;
  const stackLayers = g.deckCount > 0 ? Math.min(7, Math.max(1, Math.ceil(g.deckCount / 12))) : 0;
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
  const selNeedsTarget = isMyTurn && cardNeedsTargetUi(me, selCard);
  const myWeaponRange = me.inPlay.find((c) => c.category === 'weapon')?.range || 1;
  const isTargetAllowed = (p) => {
    if (!isMyTurn || !selCard || !selNeedsTarget || !p.alive || p.id === me.id || r.isSpectator) return false;
    if (isQuickdrawCardUi(me, selCard)) return calcDist(me, p) <= myWeaponRange;
    if (selCard.id === 'dc_punch') return calcDist(me, p) <= 1;
    if (selCard.id === 'snatch') return calcDist(me, p) <= 1 && (p.handCount > 0 || p.inPlay.length > 0);
    if (selCard.id === 'rustle') return p.handCount > 0 || p.inPlay.length > 0;
    if (selCard.id === 'stockade') return p.role !== 'marshal' && !p.inPlay.some((c) => c.id === 'stockade');
    return true;
  };

  const myOrderedIdx = Math.max(0, ordered.findIndex((p) => p.id === me.id));
  const myOriginCoord = seatCoords[myOrderedIdx] || seatCoords[0];

  // #18: Only draw aiming arcs to legally targetable opponents from MY current seat position!
  const rangeLinesHtml = selNeedsTarget && !r.isSpectator
    ? `<svg class="lb-range-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${ordered.map((p, idx) => (p.id !== me.id && isTargetAllowed(p)) ? `<path class="lb-range-line" d="M ${myOriginCoord.x} ${myOriginCoord.y} Q 50 ${initLayout.cy.toFixed(1)} ${seatCoords[idx].x} ${seatCoords[idx].y}" />` : '').join('')}
      </svg>`
    : '';

  const seats = ordered.map((p, i) => {
    const { x, y } = seatCoords[i];
    const targetable = isTargetAllowed(p);
    const rng = p.inPlay.find((c) => c.category === 'weapon')?.range || 1;
    const rp = r.players?.find((x) => x.id === p.id);
    // E5-00: Seat ALWAYS renders real-time Player Avatar + 2D Frame (Character Art lives inside Character Cards only!)
    const playerAvId = rp?.avatarId || (p.id === me.id ? state.account?.profile?.avatarId : null);
    const avSrc = resolveAvatarSrc(
      playerAvId,
      p.isBot ? '/assets/games/loan-bien/roles/role_bandit.webp' : '/assets/games/loan-bien/roles/role_marshal.webp',
    );
    const avCustom = isCustomAvatar(playerAvId);
    const frameMeta = resolveAvatarFrameMeta(rp?.frameId, p.role);
    const bubble = r.chatBubbles?.[p.id];
    const sideCls = x < 48 ? 'side-left' : (x > 52 ? 'side-right' : '');
    const isMeSeat = p.id === me.id && !r.isSpectator;
    const inPlayCol = (p.inPlay || []).length
      ? `<div class="seat-inplay-col">${p.inPlay.map((eq) => {
          const eqCls = eq.category === 'delay' ? 'trap' : (eq.category === 'weapon' ? 'is-weapon' : 'is-blue');
          return `<button type="button" class="seat-eq-badge ${eqCls}" data-eq-pid="${p.id}" data-eq-uid="${eq.uid || eq.id}" title="${esc(eq.nameVi || eq.id)} · Chạm để xem"><img src="${Assets.lb.cardArt(eq.id)}" alt="${esc(eq.nameVi || eq.id)}" /></button>`;
        }).join('')}</div>`
      : '';
    const roleTagText = p.role === 'marshal'
      ? 'Đô Đốc'
      : (p.role !== 'hidden' && !p.alive ? ROLE_VI[p.role] : (p.character?.name || 'Ẩn'));
    const isTurnSeat = g.turnPlayerId === p.id && !g.winner;
    const isReactSeat = g.phase === 'awaiting_response' && g.pending?.targetId === p.id && !g.winner;
    const distFromMe = targetable ? calcDist(me, p) : null;
    return `
      <div class="oval-seat ${sideCls} ${i === 0 ? 'slot-six' : ''} ${isMeSeat ? 'is-me' : ''} ${isTurnSeat ? 'turn' : ''} ${isReactSeat ? 'is-reacting' : ''} ${targetable ? 'targetable' : ''} ${p.alive ? '' : 'dead'}" style="left:${x}%;top:${y}%" data-seat="${p.id}" data-slot="${i}" title="Chạm để xem Thẻ Nhân Vật · ${esc(p.character?.name || '')}">
        ${bubble ? `<div class="avatar-chat-bubble seat-bubble">${bubble.text}</div>` : ''}
        ${isReactSeat
          ? `<span class="lb-turn-pill is-react">🛡 PHẢN ĐÒN</span>`
          : isTurnSeat
            ? `<span class="lb-turn-pill">⚔ ĐANG ĐÁNH</span>`
            : ''}
        <div class="stats seat-stats-hud" aria-label="${p.handCount} lá trên tay, tầm ngắm ${rng}">
          <span class="seat-stat-chip is-cards" title="Số lá bài trên tay">
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="2" y="3" width="7.5" height="10.5" rx="1.4" fill="currentColor" opacity="0.55"/><rect x="5.5" y="1.8" width="8" height="11" rx="1.5" fill="currentColor" stroke="#180e06" stroke-width="0.8"/></svg>
            <b>${p.handCount}</b>
          </span>
          <span class="seat-stat-sep" aria-hidden="true"></span>
          <span class="seat-stat-chip is-range" title="Tầm ngắm ${rng} hải lý">
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.5"/><line x1="8" y1="1.2" x2="8" y2="3.8"/><line x1="8" y1="12.2" x2="8" y2="14.8"/><line x1="1.2" y1="8" x2="3.8" y2="8"/><line x1="12.2" y1="8" x2="14.8" y2="8"/></svg>
            <b>+${rng}</b>
          </span>
        </div>
        <div class="seat-avatar-wrap">
          ${isTurnSeat ? `<span class="lb-turn-halo" aria-hidden="true"></span>` : ''}
          <div class="portrait">
            ${renderSquareAvatar({
              src: avSrc,
              alt: p.name,
              frameId: rp?.frameId || (p.id === me.id ? state.account?.profile?.frameId : null),
              role: p.role,
              isCustom: avCustom,
              extraClass: 'seat-sq-av',
              imgAttr: 'data-seat-av',
              badgeHtml: `<div class="role-tag ${p.role === 'marshal' ? 'marshal' : ''}">${esc(roleTagText)}</div>`,
            })}
            ${targetable ? `<div class="lb-target-reticle" aria-hidden="true"><span>🎯 ${distFromMe} HL</span></div>` : ''}
          </div>
          ${inPlayCol}
        </div>
        <div class="pname">${esc(isMeSeat ? `${p.name} (Bạn)` : p.name)}</div>
        <div class="hp-row">${Array.from({ length: Math.min(p.maxHp, 6) }).map((_, k) => `<img class="hp-plank-pip ${k < p.hp ? 'on' : 'off'}" src="${Assets.lb.hpPlank(k < p.hp)}" width="20" height="15" alt="${k < p.hp ? 'ván nguyên' : 'ván vỡ'}" />`).join('')}</div>
      </div>
    `;
  }).join('');

  const inspectedPlayer = state.inspectedPlayerId ? g.players.find((x) => x.id === state.inspectedPlayerId) : null;
  const inspectedRoomP = inspectedPlayer ? r.players?.find((x) => x.id === inspectedPlayer.id) : null;
  const inspectedCharSrc = inspectedPlayer?.character?.id
    ? Assets.lb.character(inspectedPlayer.character.id)
    : (ROLE_SPRITE[inspectedPlayer?.role] || ROLE_SPRITE.hidden);
  const inspectedAvSrc = inspectedPlayer
    ? resolveAvatarSrc(inspectedRoomP?.avatarId, inspectedPlayer.isBot ? '/assets/games/loan-bien/roles/role_bandit.webp' : '/assets/games/loan-bien/roles/role_marshal.webp')
    : '';

  return `
    <div class="table-shell tb-expanded-arena">
      <div class="tb-table-top-dock ${state.tableHeaderOpen ? 'is-open' : ''}" id="tb-table-top-dock">
        <div class="tb-header-drawer" id="tb-table-header-drawer" aria-hidden="${state.tableHeaderOpen ? 'false' : 'true'}">
          <div class="tb-hd-row tb-hd-primary">
            <button type="button" class="tb-hd-btn is-danger" id="btn-table-back" title="Rời bàn">‹ Rời bàn</button>
            <div class="tb-hd-brand">
              ${Assets.wordmark('loan-bien', getLocale())
                ? `<img class="tb-table-wordmark-img" src="${Assets.wordmark('loan-bien', getLocale())}" alt="LOẠN BIỂN" />`
                : '<strong>LOẠN BIỂN</strong>'}
              <span class="tb-hd-meta">Ván ${g.roundNumber} · Phòng <b>${esc(r.roomCode)}</b> · 👁 ${r.spectatorCount || 0}</span>
            </div>
            <button type="button" class="tb-hd-btn" id="btn-table-header-close" aria-label="Thu gọn thanh điều khiển">▴ Ẩn</button>
          </div>
          <div class="tb-hd-row tb-hd-orbit-row">
            <span class="tb-hd-lbl">Góc nhìn bàn:</span>
            <div class="tb-orbit-controls" aria-label="Xoay góc nhìn theo chiều kim đồng hồ">
              <button type="button" class="tb-orbit-btn" id="btn-orbit-ccw" title="Xoay ngược chiều">⟲ Trái</button>
              <button type="button" class="tb-orbit-btn ${viewOffset !== 0 ? 'is-rotated' : ''}" id="btn-orbit-reset" title="Đưa góc nhìn của bạn về hướng 6 giờ">${viewOffset === 0 ? '⚓ 6h' : '⚓ Về 6h'}</button>
              <button type="button" class="tb-orbit-btn" id="btn-orbit-cw" title="Xoay theo chiều kim đồng hồ">Phải ⟳</button>
            </div>
          </div>
          <div class="tb-hd-row tb-hd-tools">
            <button type="button" class="tb-hd-chip is-gold" id="btn-peek-role">🎭 Vai &amp; Tướng</button>
            <button type="button" class="tb-hd-chip" id="btn-sound-toggle">${state.soundOn === false ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}</button>
            <button type="button" class="tb-hd-chip" id="btn-table-zoom">🔍 ${(state.tableZoom || 1)}×</button>
            <button type="button" class="tb-hd-chip" id="btn-fullscreen-toggle">⛶ Toàn màn</button>
            <button type="button" class="tb-hd-chip" id="btn-sim-open">🧪 Giả lập</button>
          </div>
        </div>
        <button type="button" class="tb-header-pull-tab" id="btn-table-header-toggle" aria-expanded="${state.tableHeaderOpen ? 'true' : 'false'}" title="Kéo xuống để mở thanh điều khiển trận đấu">
          <span class="tb-pull-dot" aria-hidden="true"></span>
          <span class="tb-pull-label">LOẠN BIỂN · ${esc(r.roomCode)}</span>
          <span class="tb-pull-chev" aria-hidden="true">▾</span>
        </button>
      </div>
      ${freshCheck ? `<div class="lb-fate-overlay"><div class="lb-fate-card ${freshCheck.ok ? 'good' : 'bad'}"><div style="font-size:9.5px;color:#c8b89b;font-weight:800">${freshCheck.source} · ${freshCheck.playerName}</div><div style="font-size:18px;font-weight:900;color:${freshCheck.suit === 'hearts' || freshCheck.suit === 'diamonds' ? '#ff8e88' : '#f5ebd1'}">${freshCheck.rank} ${freshCheck.suit === 'hearts' ? '♥' : freshCheck.suit === 'diamonds' ? '♦' : freshCheck.suit === 'clubs' ? '♣' : '♠'}</div><div style="font-size:11px;font-weight:900;color:${freshCheck.ok ? '#52e59f' : '#ff6b72'}">${freshCheck.ok ? 'THOÁT HIỂM!' : 'TRÚNG ĐÒN'}</div></div></div>` : ''}
      <div class="table-oval" id="lb-table-oval" data-seat-count="${ordered.length}" style="--seat-scale:${initLayout.seatScale};transform:scale(${state.tableZoom || 1});transform-origin:center center;transition:transform 180ms ease">
        <button type="button" class="table-banner tb-floating-log ${state.battleLogOpen ? 'is-open' : ''}" id="btn-toggle-battle-log" title="Chạm để xem Nhật ký 12 nước đi gần nhất">
          <span class="tb-log-txt">${esc(g.winner ? `CHIẾN THẮNG: ${g.winner.labelVi}` : lastLog)}</span>
          <span class="tb-log-chev" aria-hidden="true">${state.battleLogOpen ? '▴' : '▾'}</span>
        </button>
        ${state.battleLogOpen ? `
          <div class="lb-battle-log-popover" id="lb-battle-log-popover" role="region" aria-label="Nhật ký trận đấu">
            <div class="lb-blog-head">
              <b>📜 Nhật ký chiến đấu</b>
              <span>${(g.log || []).length} sự kiện</span>
            </div>
            <div class="lb-blog-list">
              ${(g.log || []).slice(-12).reverse().map((item, idx) => `
                <div class="lb-blog-row ${idx === 0 ? 'is-latest' : ''}">
                  <span class="lb-blog-dot"></span>
                  <span>${esc(item.text || '')}</span>
                </div>
              `).join('') || '<div class="lb-blog-empty">Chưa có sự kiện nào.</div>'}
            </div>
          </div>
        ` : ''}
        <div class="lb-clockwise-ring" aria-hidden="true">
          <svg viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="52" stroke="rgba(242, 207, 108, 0.36)" stroke-width="1.4" stroke-dasharray="10 8" />
            <path d="M 60 4 L 68 9 L 60 14 Z" fill="rgba(242, 207, 108, 0.72)" />
            <path d="M 60 116 L 52 111 L 60 106 Z" fill="rgba(242, 207, 108, 0.72)" />
          </svg>
        </div>
        ${rangeLinesHtml}
        <div class="center-deck lb-deck-stage">
          <button type="button" class="deck-card forged-deck lb-deck-3d ${g.deckCount <= 0 ? 'is-empty' : ''} ${isMyTurn ? 'is-my-turn' : ''}" id="lb-draw-deck" title="Chồng bài rút (${g.deckCount} lá) · Chạm để xào nhẹ">
            <img class="lb-tray-underlay" src="${Assets.lb.discardTray()}" alt="" aria-hidden="true" />
            <div class="lb-deck-stack" style="--stack-h:${stackLayers}">
              ${Array.from({ length: stackLayers }).map((_, k) => `
                <div class="deck-layer" style="--layer-i:${k};transform:translate3d(${(k * -0.9).toFixed(1)}px, ${(k * -1.7).toFixed(1)}px, 0)"></div>
              `).join('')}
              <div class="lb-shuffle-half left" aria-hidden="true"><img src="${Assets.lb.cardArt('deck_back')}" alt="" /></div>
              <div class="lb-shuffle-half right" aria-hidden="true"><img src="${Assets.lb.cardArt('deck_back')}" alt="" /></div>
              <div class="lb-shuffle-ring" aria-hidden="true"></div>
              <div class="lb-deck-top-card" style="--top-x:${(stackLayers * -0.9).toFixed(1)}px;--top-y:${(stackLayers * -1.7).toFixed(1)}px">
                <img src="${Assets.lb.cardArt('deck_back')}" alt="Chồng bài rút" />
                <span class="lb-deck-sheen" aria-hidden="true"></span>
              </div>
            </div>
            <span class="deck-count-medallion" id="lb-deck-count-badge" aria-label="Còn ${g.deckCount} lá bài">
              <img src="${Assets.lb.counterMedallion()}" alt="" aria-hidden="true" />
              <b>${g.deckCount}</b>
            </span>
          </button>

          <div class="discard-slot lb-discard-tray ${g.discardCount > 0 ? 'has-cards' : ''}" id="lb-discard-pile" title="Chồng bài bỏ (${g.discardCount || 0} lá)">
            <img class="lb-tray-underlay" src="${Assets.lb.discardTray()}" alt="" aria-hidden="true" />
            <div class="lb-discard-ripple" aria-hidden="true"></div>
            <div class="lb-discard-cards">${discardHtml}</div>
            ${(g.discardCount || 0) > 0 ? `
              <span class="deck-count-medallion is-discard" aria-label="Đã bỏ ${g.discardCount} lá">
                <img src="${Assets.lb.counterMedallion()}" alt="" aria-hidden="true" />
                <b>${g.discardCount}</b>
              </span>
            ` : ''}
          </div>
        </div>
        ${seats}
      </div>
      ${inspectedPlayer ? `
        <div class="modal-bg" id="char-inspect-bg">
          <div class="char-card-modal" role="dialog" aria-modal="true" aria-label="Thẻ Nhân Vật">
            <div class="char-card-head">
              <div class="char-card-player-row">
                <div class="char-card-player-av">
                  ${renderSquareAvatar({
                    src: inspectedAvSrc,
                    alt: inspectedPlayer.name,
                    frameId: inspectedRoomP?.frameId,
                    role: inspectedPlayer.role,
                    isCustom: isCustomAvatar(inspectedRoomP?.avatarId),
                    size: 48,
                  })}
                </div>
                <div>
                  <div style="font-weight:800;font-size:13.5px;color:#fff2cf">${esc(inspectedPlayer.name)}</div>
                  <div style="font-size:11px;color:#b8a789">${inspectedPlayer.role === 'hidden' ? 'Vai trò ẩn' : (ROLE_VI[inspectedPlayer.role] || inspectedPlayer.role)} · Ghế #${(inspectedPlayer.seat ?? 0) + 1}</div>
                </div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-char-inspect-close">×</button>
            </div>
            <div class="char-card-stage">
              <div class="char-card-art-box">
                <img class="pixel-sprite" src="${inspectedCharSrc}" alt="${esc(inspectedPlayer.character?.name || 'Thuyền trưởng')}" />
                <span class="char-card-art-tag">THẺ NHÂN VẬT</span>
              </div>
              <div class="char-card-meta">
                <h4>${esc(inspectedPlayer.character?.name || 'Thuyền trưởng')}</h4>
                <div style="font-size:11.5px;color:#f3c86b;font-weight:800">Máu: ${inspectedPlayer.hp}/${inspectedPlayer.maxHp} · Trên tay: ${inspectedPlayer.handCount} lá</div>
                <div class="char-card-ability">${esc(inspectedPlayer.character?.abilityVi || 'Không có mô tả kỹ năng.')}</div>
              </div>
            </div>
            ${(inspectedPlayer.inPlay || []).length ? `
              <div style="margin-bottom:12px;font-size:11.5px;color:#d8caa8">
                <b>Trang bị trước mặt:</b> ${inspectedPlayer.inPlay.map((eq) => esc(eq.nameVi || eq.id)).join(' · ')}
              </div>
            ` : ''}
            <div class="char-card-actions">
              <button type="button" class="btn btn-ghost btn-sm" id="btn-orbit-to-inspected" data-player-id="${esc(inspectedPlayer.id)}">↻ Xoay về góc 6h của ghế này</button>
              <button type="button" class="btn btn-gold btn-sm" id="btn-char-inspect-ok">Đóng</button>
            </div>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'trading_post' ? `
        <div class="modal-bg" id="trading-post-bg">
          <div class="sim-modal-card tp-modal">
            <h3 style="margin:0 0 4px;color:#f6cf6c">⚓ Chợ Nổi — Chọn 1 lá bài</h3>
            <div style="font-size:11.5px;color:#d6c096;margin-bottom:10px">Chạm vào 1 lá bên dưới để lấy về tay</div>
            <div class="tp-pool-grid">
              ${(g.pending?.pool || []).map((pc) => `
                <button type="button" class="tp-card-btn" data-tp-uid="${pc.uid}">
                  <img class="lb-32-art" src="${Assets.lb.cardArt(pc.id)}" width="48" height="48" alt="${pc.nameVi}" onerror="this.style.display='none'" />
                  <b>${pc.nameVi}</b>
                  <small>${pc.rank || ''}${pc.suit === 'hearts' ? '♥' : pc.suit === 'diamonds' ? '♦' : pc.suit === 'clubs' ? '♣' : pc.suit === 'spades' ? '♠' : ''}</small>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'draw_carl' ? `
        <div class="modal-bg" id="draw-carl-bg">
          <div class="sim-modal-card tp-modal">
            <h3 style="margin:0 0 4px;color:#f6cf6c">🧭 Carl Hoa Tiêu — Chọn 1 lá trả lên đỉnh</h3>
            <div style="font-size:11.5px;color:#d6c096;margin-bottom:10px">Bạn giữ 2 lá còn lại về tay. Chạm lá muốn trả lại chồng rút:</div>
            <div class="tp-pool-grid">
              ${(g.pending?.cards || []).map((pc) => `
                <button type="button" class="tp-card-btn" data-carl-return-uid="${pc.uid}">
                  <img class="lb-32-art" src="${Assets.lb.cardArt(pc.id)}" width="48" height="48" alt="${esc(pc.nameVi)}" onerror="this.style.display='none'" />
                  <b>${esc(pc.nameVi)}</b>
                  <small>${pc.rank || ''}${pc.suit === 'hearts' ? '♥' : pc.suit === 'diamonds' ? '♦' : pc.suit === 'clubs' ? '♣' : pc.suit === 'spades' ? '♠' : ''}</small>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'draw_pedro' ? (() => {
        const td = g.pending?.topDiscard;
        const suitSym = td?.suit === 'hearts' ? '♥' : td?.suit === 'diamonds' ? '♦' : td?.suit === 'clubs' ? '♣' : td?.suit === 'spades' ? '♠' : '';
        return `
        <div class="modal-bg" id="draw-pedro-bg">
          <div class="sim-modal-card tp-modal">
            <h3 style="margin:0 0 4px;color:#f6cf6c">🪝 Pedro Nhặt Xác — Chọn nguồn lá đầu tiên</h3>
            <div style="font-size:11.5px;color:#d6c096;margin-bottom:10px">Lá thứ 2 luôn rút từ chồng bài úp:</div>
            <div class="tp-pool-grid">
              ${td ? `
                <button type="button" class="tp-card-btn" data-pedro-choice="discard">
                  <img class="lb-32-art" src="${Assets.lb.cardArt(td.id)}" width="48" height="48" alt="${esc(td.nameVi)}" onerror="this.style.display='none'" />
                  <b>Nhặt: ${esc(td.nameVi)}</b>
                  <small>${td.rank || ''}${suitSym} (Chồng bỏ)</small>
                </button>
              ` : ''}
              <button type="button" class="tp-card-btn" data-pedro-choice="deck">
                <img class="lb-32-art" src="${Assets.lb.cardArt('deck_back')}" width="48" height="48" alt="Chồng rút" />
                <b>Rút chồng bài</b>
                <small>2 lá úp bình thường</small>
              </button>
            </div>
          </div>
        </div>`;
      })() : ''}
      ${awaitingDef && pendingType === 'draw_jesse' ? `
        <div class="modal-bg" id="draw-jesse-bg">
          <div class="sim-modal-card tp-modal">
            <h3 style="margin:0 0 4px;color:#f6cf6c">🎭 Jesse Móc Túi — Chọn tàu rút lá đầu tiên</h3>
            <div style="font-size:11.5px;color:#d6c096;margin-bottom:10px">Móc ngẫu nhiên 1 lá trên tay đối thủ (+ 1 lá từ chồng bài) hoặc rút 2 lá từ chồng bài:</div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${(g.pending?.candidates || []).map((cand) => `
                <button type="button" class="btn btn-gold btn-sm" data-jesse-target="${esc(cand.id)}">🎴 Móc 1 lá của ${esc(cand.name)} (${cand.handCount} lá trên tay)</button>
              `).join('')}
              <button type="button" class="btn btn-ghost btn-sm" id="btn-jesse-from-deck">🂠 Rút 2 lá từ chồng bài</button>
            </div>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'save_death' && !state.sidHealPick ? (() => {
        const needed = g.pending?.needed || 1;
        const canRum = Boolean(g.pending?.canRum);
        const canSid = Boolean(g.pending?.canSid);
        return `
        <div class="modal-bg" id="save-death-bg">
          <div class="sim-modal-card" style="text-align:center">
            <h3 style="margin:0 0 6px;color:#ff847c">⚠️ Chiến hạm sắp chìm!</h3>
            <div style="font-size:12px;color:#f0dec0;margin-bottom:12px">Bạn cần hồi thêm <b>${needed} máu</b> ngay lúc này để sống sót:</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${canRum ? `<button type="button" class="btn btn-gold btn-sm" id="btn-save-use-rum">🍺 Uống Rượu Rum (+${me.character?.id === 'dc_brawler_joe' ? 2 : 1} máu)</button>` : ''}
              ${canSid ? `<button type="button" class="btn btn-gold btn-sm" id="btn-save-use-sid">💊 Bác Sĩ Sid (bỏ 2 lá hồi +1 máu)</button>` : ''}
              <button type="button" class="btn btn-danger btn-sm" id="btn-save-accept-death">☠️ Chấp nhận chìm tàu</button>
            </div>
          </div>
        </div>`;
      })() : ''}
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
              <h3 style="margin:0;color:#ffd866">Chọn lá của ${tp.name}</h3>
              <button class="btn btn-ghost btn-sm" id="btn-pick-cancel">Hủy</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${tp.handCount > 0 ? `<button class="btn btn-gold btn-sm" data-pick-zone="hand">🎴 Lấy ngẫu nhiên 1 lá trên tay (${tp.handCount} lá úp)</button>` : ''}
              ${tp.inPlay.map((eq) => `<button class="btn btn-ghost btn-sm" style="justify-content:flex-start;gap:8px" data-pick-zone="inPlay" data-pick-uid="${eq.uid}"><img src="${Assets.lb.cardArt(eq.id)}" width="24" height="24" style="border-radius:4px;object-fit:cover" alt="" /><span>${eq.nameVi || eq.id}</span></button>`).join('')}
            </div>
          </div>
        </div>`;
      })() : ''}
      ${state.sidHealPick ? (() => {
        const chosen = state.sidHealChosen || [];
        return `
        <div class="modal-bg" id="sid-heal-bg">
          <div class="sim-modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0;color:#ffd866">💊 Bác Sĩ Sid — Chọn 2 lá bỏ để hồi 1 máu (${chosen.length}/2)</h3>
              <button class="btn btn-ghost btn-sm" id="btn-sid-cancel">Hủy</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
              ${me.hand.map((c) => {
                const on = chosen.includes(c.uid);
                return `<button class="btn ${on ? 'btn-danger' : 'btn-ghost'} btn-sm" data-sid-uid="${c.uid}">${c.rank}${c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : c.suit === 'clubs' ? '♣' : '♠'} ${c.nameVi}</button>`;
              }).join('')}
            </div>
            <button class="btn btn-gold btn-sm" style="width:100%" id="btn-sid-confirm" ${chosen.length !== 2 ? 'disabled' : ''}>Xác nhận bỏ 2 lá (+1 máu)</button>
          </div>
        </div>`;
      })() : ''}
      ${renderSimModal()}
      <div class="hand-tray">
        ${(() => {
          const pendingName = g.pending?.targetId ? (g.players.find((x) => x.id === g.pending.targetId)?.name || '') : '';
          const handLimitNow = me.character?.id === 'dc_hoarder_sean' ? 10 : (me.hp || 0);
          const discardNeedNow = Math.max(0, me.hand.length - handLimitNow);
          const discardChosenNow = (state.discardChosen || []).filter((uid) => me.hand.some((c) => c.uid === uid));
          if (state.discardPick && (!isMyTurn || discardNeedNow <= 0)) {
            state.discardPick = false;
            state.discardChosen = [];
          }
          const phaseLabel = g.winner
            ? 'Ván đấu kết thúc'
            : state.discardPick
              ? `Chọn ${discardNeedNow} lá trên tay để bỏ (${discardChosenNow.length}/${discardNeedNow})`
              : awaitingDef
                ? (pendingType === 'trading_post'
                  ? '⚓ Chợ Nổi: Chọn 1 lá bài'
                  : pendingType === 'draw_carl'
                    ? '🧭 Carl Hoa Tiêu: Chọn 1 lá trả lên đỉnh'
                    : pendingType === 'draw_pedro'
                      ? '🪝 Pedro: Chọn nhặt chồng bỏ hay chồng bài'
                      : pendingType === 'draw_jesse'
                        ? '🎭 Jesse: Chọn tàu móc bài hay chồng bài'
                        : pendingType === 'save_death'
                          ? `⚠️ Sắp chìm! Cần hồi ${g.pending?.needed || 1} máu`
                          : pendingType === 'duel'
                            ? '⚔️ Đơn Đấu! Đánh Khai Hỏa! hoặc nhận 1 máu'
                            : pendingType === 'aoe_quickdraw'
                              ? '🐙 Kraken! Đánh Khai Hỏa! hoặc nhận 1 máu'
                              : `Chọn Bẻ Lái! (cần ${g.pending?.dodgesNeeded || 1})`)
                : g.phase === 'awaiting_response' && pendingType === 'trading_post'
                  ? `⚓ Chợ Nổi: Chờ ${pendingName} chọn...`
                  : g.phase === 'awaiting_response' && (pendingType === 'draw_carl' || pendingType === 'draw_pedro' || pendingType === 'draw_jesse')
                    ? `🎴 Chờ ${pendingName} chọn rút bài...`
                    : g.phase === 'awaiting_response' && pendingType === 'save_death'
                      ? `⚠️ Chờ ${pendingName} tự cứu...`
                      : isMyTurn
                        ? (selNeedsTarget ? `Chọn mục tiêu cho ${selCard.nameVi}` : selCard ? `Bấm [Đánh] ${selCard.nameVi}` : 'Chọn lá để đánh')
                        : (r.isSpectator ? 'Đang xem trận đấu' : 'Chờ lượt đối thủ...');
          const activeTurnKey = `${g.roundNumber || 1}:${g.turnPlayerId || ''}:${g.phase || ''}:${g.pending?.targetId || ''}`;
          if (state._watchTurnKey !== activeTurnKey) {
            state._watchTurnKey = activeTurnKey;
            state._localTurnDeadline = Date.now() + (g.phase === 'awaiting_response' ? 15000 : 30000);
          }
          const activeDeadline = (g.phase === 'awaiting_response' && r.responseDeadlineAt)
            ? r.responseDeadlineAt
            : (r.turnDeadlineAt || state._localTurnDeadline);
          const timeLeft = !g.winner && activeDeadline
            ? Math.max(0, Math.ceil((activeDeadline - Date.now()) / 1000))
            : null;
          const roleAva = ROLE_SPRITE[me.role] || ROLE_SPRITE.hidden;
          const isUrgent = timeLeft !== null && timeLeft <= 5;
          return `
          <div class="tb-divider-bar tb-footer-hud">
            <button type="button" class="tb-role-emblem" id="btn-role-chip" title="Xem lại Vai trò &amp; Thuyền trưởng" aria-label="Xem Vai trò &amp; Thuyền trưởng">
              <img src="${roleAva}" alt="${me.role}" />
              <span class="tb-role-mini-tag">VAI</span>
            </button>
            <div class="tb-phase-pill" id="tb-phase-pill">
              <span>${phaseLabel}</span>
            </div>
            <span class="tb-watch-timer ${isUrgent ? 'urgent' : ''}" id="tb-watch-timer" title="Thời gian phản hồi">
              <span class="tb-watch-crown"></span>
              <b id="tb-watch-num">${timeLeft !== null ? timeLeft : '—'}</b>
            </span>
          </div>
          ${selCard?.descriptionVi ? `<div class="hand-desc-line">✦ ${esc(selCard.descriptionVi)}</div>` : ''}`;
        })()}
        <div class="hand-scroll" style="--hand-gap:${(() => {
          const len = me.hand.length;
          const isMob = window.innerWidth <= 520;
          if (isMob) return len <= 4 ? '8px' : `${Math.max(-34, Math.round((340 - len * 88) / Math.max(1, len - 1)))}px`;
          return len <= 7 ? '10px' : `${Math.max(-30, Math.round((780 - len * 108) / Math.max(1, len - 1)))}px`;
        })()}">
          ${me.hand.map((c, idx) => {
            const artSrc = Assets.lb.cardArt(c.id);
            const gm = cardGroupMeta(c);
            const mid = (me.hand.length - 1) / 2;
            const off = idx - mid;
            const isMob = window.innerWidth <= 520;
            const fanDeg = (off * (isMob ? 1.6 : 0.85)).toFixed(1);
            const fanY = Math.round(Math.abs(off) * Math.abs(off) * (isMob ? 1.1 : 0.55));
            const isRumBlocked = c.id === 'whiskey' && aliveOrdered.length <= 2;
            const isFullHpHeal = (c.id === 'whiskey' || c.id === 'vos_last_call' || c.id === 'dc_canteen') && me.hp >= me.maxHp;
            const isPlayTurnDim = isMyTurn && (isRumBlocked || isFullHpHeal || (c.category === 'defense' && !isQuickdrawCardUi(me, c)));
            const isModalPending = ['trading_post', 'draw_carl', 'draw_pedro', 'draw_jesse', 'save_death'].includes(pendingType);
            const isDefDim = awaitingDef && !isModalPending && !canRespondWithCardUi(me, g.pending, c);
            const isDim = isRumBlocked || isFullHpHeal || isDefDim || isPlayTurnDim;
            const isDiscardMarked = state.discardPick && (state.discardChosen || []).includes(c.uid);
            const isPlayableNow = !state.discardPick && (isMyTurn || (awaitingDef && !isModalPending)) && !isDim;
            const cardTip = isRumBlocked ? 'Còn 2 tàu — Rượu Rum vô hiệu' : (isFullHpHeal ? 'Máu đang đầy' : (c.descriptionVi || ''));
            const catPill = c.category === 'weapon' ? 'PHÁO' : (c.border === 'blue' ? 'TRANG BỊ' : (c.category === 'defense' ? 'NÉ ĐÒN' : (c.category === 'heal' ? 'HỒI MÁU' : 'LỆNH')));
            return `
            <div class="lb-card lb-card-32 lb-card-linen ${gm.cls} ${isPlayableNow ? 'is-playable' : ''} ${isDiscardMarked ? 'is-discard-sel' : ''} ${!state.discardPick && state.selectedCardUid === c.uid ? 'sel' : ''}" data-card="${c.uid}" data-card-id="${c.id}" title="${cardTip}" style="--fan-deg:${fanDeg}deg;--fan-y:${fanY}px">
              ${isDiscardMarked ? `<span class="lb-discard-check-badge">✕ BỎ</span>` : ''}
              <div class="lb-card-top">
                <div class="suit-rank ${c.suit === 'hearts' || c.suit === 'diamonds' ? 'red' : ''}">
                  <span class="lb-rank-txt">${c.rank}</span>
                  ${renderSuitSvg(c.suit)}
                </div>
                ${c.range ? `<div class="lb-range-badge" title="Tầm bắn ${c.range} hải lý"><svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.5"/><line x1="8" y1="1.2" x2="8" y2="4"/><line x1="8" y1="12" x2="8" y2="14.8"/><line x1="1.2" y1="8" x2="4" y2="8"/><line x1="12" y1="8" x2="14.8" y2="8"/></svg>${c.range}</div>` : ''}
              </div>
              <div class="lb-card-art-frame">
                <img class="card-art" src="${artSrc}" alt="${esc(c.nameVi)}" onerror="this.style.display='none'" />
              </div>
              <div class="lb-card-foot">
                <div class="c-name">${esc(c.nameVi)}</div>
              </div>
            </div>
            `;
          }).join('')}
        </div>
        ${(() => {
          const isModalPending = ['trading_post', 'draw_carl', 'draw_pedro', 'draw_jesse', 'save_death'].includes(pendingType);
          const canSidHealNow = !r.isSpectator && !g.winner && me.alive && me.character?.id === 'base_doc_sid' && me.hp < me.maxHp && me.hand.length >= 2;
          const selBlockedHeal = selCard && ((selCard.id === 'whiskey' && aliveOrdered.length <= 2) || ((selCard.id === 'whiskey' || selCard.id === 'vos_last_call' || selCard.id === 'dc_canteen') && me.hp >= me.maxHp));
          const selBlockedDef = selCard && selCard.category === 'defense' && !isQuickdrawCardUi(me, selCard);
          const canConfirmPlay = isMyTurn && selCard && !selNeedsTarget && !selBlockedHeal && !selBlockedDef;
          const canDefPlay = awaitingDef && !isModalPending && canRespondWithCardUi(me, g.pending, selCard);
          const defBtnLabel = pendingType === 'duel' ? 'Đáp trả!' : pendingType === 'aoe_quickdraw' ? 'Đẩy lùi!' : 'Bẻ Lái!';
          const modalHintLabel = pendingType === 'save_death'
            ? '⚠️ Chọn cách tự cứu ở bảng phía trên'
            : pendingType === 'trading_post'
              ? '⚓ Chọn 1 lá ở bảng Chợ Nổi phía trên'
              : '🎴 Chọn rút bài ở bảng phía trên';
          return `
          <div class="hand-action-bar tb-action-clean">
            <div class="hand-center-btns">
              ${g.winner
                ? `<button type="button" class="dt-btn" id="btn-leave-room-end">Về sảnh</button>`
                : awaitingDef && isModalPending
                  ? `<span style="font-size:12px;color:#f3e5ab;font-weight:800">${modalHintLabel}</span>`
                  : awaitingDef
                    ? `
                      ${(g.pending?.barrelsLeft ?? 0) > 0 && (pendingType === 'attack' || pendingType === 'aoe_dodge') ? `<button type="button" class="dt-btn" id="btn-barrel-check">Lật Khiên (${g.pending.barrelsLeft})</button>` : ''}
                      ${canDefPlay ? `<button type="button" class="dt-btn" id="btn-confirm-def">${defBtnLabel}</button>` : ''}
                      ${canSidHealNow ? `<button type="button" class="dt-btn ghost" id="btn-sid-heal">💊 Vá máu</button>` : ''}
                      <button type="button" class="dt-btn danger" id="btn-take-hit">Nhận 1 máu</button>
                    `
                    : isMyTurn && state.discardPick
                      ? (() => {
                        const lim = me.character?.id === 'dc_hoarder_sean' ? 10 : (me.hp || 0);
                        const need = Math.max(0, me.hand.length - lim);
                        const picked = (state.discardChosen || []).filter((uid) => me.hand.some((c) => c.uid === uid));
                        return `
                          <button type="button" class="dt-btn danger" id="btn-discard-confirm" ${picked.length < need ? 'disabled' : ''}>Bỏ (${picked.length}/${need}) &amp; Hết lượt</button>
                          <button type="button" class="dt-btn ghost" id="btn-discard-cancel">Hủy</button>
                        `;
                      })()
                    : isMyTurn
                      ? `
                        ${canConfirmPlay ? `<button type="button" class="dt-btn" id="btn-confirm-play">Đánh</button>` : ''}
                        ${selNeedsTarget ? `<button type="button" class="dt-btn ghost" id="btn-cancel-sel">Hủy</button>` : ''}
                        ${canSidHealNow ? `<button type="button" class="dt-btn ghost" id="btn-sid-heal">💊 Vá máu</button>` : ''}
                        <button type="button" class="dt-btn ${canConfirmPlay ? 'ghost' : ''}" id="btn-end-turn">Hết lượt</button>
                      `
                      : `
                        ${canSidHealNow ? `<button type="button" class="dt-btn ghost" id="btn-sid-heal">💊 Vá máu</button>` : ''}
                        <span style="font-size:11px;color:#b8a88d">${r.isSpectator ? 'ĐANG XEM' : 'Chờ lượt...'}</span>
                      `}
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
    ${state.zoomedCard ? (() => {
      const zc = state.zoomedCard;
      const isRed = zc.suit === 'hearts' || zc.suit === 'diamonds';
      const catLabel = zc.category === 'weapon' ? 'PHÁO HẠM' : (zc.border === 'blue' ? 'TRANG BỊ' : (zc.category === 'defense' ? 'NÉ ĐÒN' : (zc.category === 'heal' ? 'HỒI MÁU' : 'LÁ LỆNH')));
      return `
        <div class="modal-bg lb-zoom-backdrop" id="lb-card-zoom-modal">
          <div class="lb-zoom-shell" role="dialog" aria-modal="true" aria-label="Soi lá bài ${esc(zc.nameVi || zc.id)}">
            <div class="lb-zoom-card">
              <div class="lb-zoom-top">
                <span class="lb-zoom-suit ${isRed ? 'red' : ''}">${esc(zc.rank || '')}${zc.suit ? renderSuitSvg(zc.suit) : ''}</span>
                <span class="lb-zoom-cat">${catLabel}</span>
                ${zc.range ? `<span class="lb-zoom-range">🎯 Tầm ${zc.range}</span>` : ''}
              </div>
              <div class="lb-zoom-art">
                <img src="${Assets.lb.cardArt(zc.id)}" alt="${esc(zc.nameVi || zc.id)}" />
              </div>
              <h3 class="lb-zoom-title">${esc(zc.nameVi || zc.id)}</h3>
              <p class="lb-zoom-desc">${esc(zc.descriptionVi || 'Lá bài chiến thuật chuẩn gốc Loạn Biển.')}</p>
            </div>
            <div class="lb-zoom-hint">Chạm ra ngoài để đóng · Giữ 0.3s hoặc chuột phải vào lá bất kỳ để soi</div>
          </div>
        </div>
      `;
    })() : ''}
    ${state.showReveal ? (() => {
      const roleKey = ['marshal', 'deputy', 'bandit', 'drifter'].includes(me.role) ? me.role : 'drifter';
      const roleSpec = {
        marshal: { crest: '★ HOÀNG KIM HẢI QUÂN', ribbon: 'CÔNG KHAI · +1 MÁU TỐI ĐA', title: 'Đô Đốc', goal: ROLE_GOAL.marshal },
        deputy:  { crest: '⚓ HỘ TỐNG CHIẾN HẠM', ribbon: 'ẨN VAI · ĐỒNG MINH ĐÔ ĐỐC', title: 'Sĩ Quan', goal: ROLE_GOAL.deputy },
        drifter: { crest: '⚔ ĐỘC HÀNH ĐẠI DƯƠNG', ribbon: 'ẨN VAI · ĐỘC LẬP TÁC CHIẾN', title: 'Lính Đánh Thuê', goal: ROLE_GOAL.drifter },
        bandit:  { crest: '☠ TRUY NÃ HẢI TẶC', ribbon: 'ẨN VAI · TRUY SÁT ĐÔ ĐỐC', title: 'Hải Tặc', goal: ROLE_GOAL.bandit },
      }[roleKey];
      const charImg = me.character?.id ? Assets.lb.character(me.character.id) : Assets.lb.rolePortrait(roleKey);
      const hpPlanks = Array.from({ length: Math.min(6, me.maxHp || 4) })
        .map(() => `<img src="${Assets.lb.hpPlank(true)}" alt="ván" />`).join('');
      return `
      <div class="modal-bg lb-reveal-backdrop" id="reveal-modal">
        <div class="lb-reveal-stage">
          <div class="lb-reveal-kicker">⚓ BÀI KHỞI TRẬN LOẠN BIỂN</div>
          <div class="lb-reveal-grid" id="lb-reveal-grid">
            <article class="lb-card-frame role-${roleKey}" data-reveal-card="role" tabindex="0" role="button" aria-label="Phóng to lá vai trò ${roleSpec.title}">
              <span class="lb-card-foil" aria-hidden="true"></span>
              <div class="lb-card-crest-bar">${roleSpec.crest}</div>
              <div class="lb-card-portrait-stage">
                <img class="lb-card-portrait-img" src="${Assets.lb.rolePortrait(roleKey)}" alt="${roleSpec.title}" />
              </div>
              <h3 class="lb-card-title">${roleSpec.title}</h3>
              <div class="lb-card-sub-ribbon">${roleSpec.ribbon}</div>
              <div class="lb-card-scroll-desc">${roleSpec.goal}</div>
              <span class="lb-card-zoom-hint">Chạm lá để phóng to</span>
            </article>

            <article class="lb-card-frame is-captain-card" data-reveal-card="captain" tabindex="0" role="button" aria-label="Phóng to thẻ thuyền trưởng ${esc(me.character?.name || '')}">
              <span class="lb-card-foil" aria-hidden="true"></span>
              <div class="lb-card-crest-bar">🧭 THẺ THUYỀN TRƯỞNG</div>
              <div class="lb-card-portrait-stage">
                <img class="lb-card-portrait-img" src="${charImg}" alt="${esc(me.character?.name || 'Thuyền trưởng')}" />
              </div>
              <h3 class="lb-card-title">${esc(me.character?.name || 'Thuyền trưởng')}</h3>
              <div class="lb-card-sub-ribbon">
                <span class="lb-card-hp-planks">${hpPlanks}</span>
                <span>${me.maxHp} máu${roleKey === 'marshal' ? ' (+1)' : ''}</span>
              </div>
              <div class="lb-card-scroll-desc">${esc(me.character?.abilityVi || '')}</div>
              <span class="lb-card-zoom-hint">Chạm lá để phóng to</span>
            </article>
          </div>
          <div class="lb-reveal-cta-row">
            <button type="button" class="tb-btn-gold" id="btn-reveal-enter">VÀO TRẬN CHIẾN</button>
            <span class="lb-reveal-tap-note">Chạm từng lá để phóng to soi chi tiết · Chạm nút hoặc nền ngoài để bắt đầu</span>
          </div>
        </div>
      </div>`;
    })() : ''}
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
            ${state.worldChat.length === 0 ? `<div style="color:var(--muted);text-align:center;padding:8px">Chưa có tin nhắn.</div>` : state.worldChat.map((m) => `<div class="chat-msg"><b>${m.displayName}:</b> ${m.text}</div>`).join('')}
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

let portalTransitionBusy = false;

function getGameVisualMeta(gameId) {
  const map = {
    loan_bien: { glow: 'rgba(243, 198, 94, 0.42)', border: '#c99b44', mascot: Assets.mascot('loan-bien'), subtitle: 'HẢI CHIẾN ẨN VAI · 80 LÁ CHUẨN BANG!' },
    ma_soi:    { glow: 'rgba(122, 166, 245, 0.42)', border: '#5c77b8', mascot: Assets.mascot('ma-soi'), subtitle: 'LÀNG ĐÊM TRĂNG BẠC · SUY LUẬN ẨN VAI' },
    bai_thu:   { glow: 'rgba(62, 196, 138, 0.40)', border: '#3e9e75', mascot: Assets.mascot('base'), subtitle: 'CHIẾN THUẬT THẦN THÚ · CỜ BÀI ĐẤU TRÍ' },
    dao_chinh: { glow: 'rgba(218, 72, 86, 0.40)', border: '#b8424d', mascot: Assets.mascot('base'), subtitle: 'MƯU LƯỢC HOÀNG TỘC · ĐỌC TÂM ĐỐI THỦ' },
    meo_no:    { glow: 'rgba(245, 132, 62, 0.42)', border: '#d46b28', mascot: Assets.mascot('base'), subtitle: 'PHÁ BÀI KỊCH TÍNH · NÉ MÈO NỔ PHÚT CHÓT' },
    co_ty_phu: { glow: 'rgba(66, 196, 126, 0.40)', border: '#3a9e66', mascot: Assets.mascot('base'), subtitle: 'ĐỔ XÚC XẮC THÂU TÓM ĐỊA ỐC BÀN CỜ' },
    ban_tau:   { glow: 'rgba(72, 174, 232, 0.42)', border: '#3d8cc4', mascot: Assets.mascot('loan-bien'), subtitle: 'HẢI QUÂN DÀN TRẬN · OANH TẠC TỌA ĐỘ' },
    hoa_thanh: { glow: 'rgba(232, 146, 214, 0.40)', border: '#b86ca8', mascot: Assets.mascot('base'), subtitle: 'VẼ NHANH ĐOÁN Ý · TIỆC VUI SÁNG TẠO' },
    noi_tu:    { glow: 'rgba(242, 192, 92, 0.40)', border: '#c4963e', mascot: Assets.mascot('base'), subtitle: 'PHẢN XẠ TỪ VỰNG · ĐẤU TRÍ TIẾNG VIỆT' },
    co_caro:   { glow: 'rgba(220, 178, 102, 0.40)', border: '#b88c42', mascot: Assets.mascot('base'), subtitle: 'ĐẤU TRÍ 5 Ô LIÊN TIẾP · CỔ ĐIỂN TỤ BÀN' },
  };
  return map[gameId] || { glow: 'rgba(223, 169, 63, 0.34)', border: '#9e7a3e', mascot: Assets.mascot('base'), subtitle: 'KHO BOARD GAME TỤ BÀN' };
}

function findGameRecord(gameId) {
  const found = (state.games || []).find((x) => x.id === gameId);
  if (found) return found;
  if (gameId === 'co_caro') {
    return {
      id: 'co_caro',
      slug: 'co-caro',
      name: 'Cờ Caro / XO',
      category: 'classic',
      minPlayers: 2,
      maxPlayers: 2,
      isPlayable: false,
      tagline: 'Đấu trí 5 ô liên tiếp cổ điển trên bàn gỗ Tụ Bàn — nhanh gọn, kịch tính từng nước cờ.',
    };
  }
  return null;
}

function openGameWithTransition(gameId, sourceEl) {
  if (portalTransitionBusy) return;
  const g = findGameRecord(gameId);
  if (!g) return;
  portalTransitionBusy = true;
  try { playHubFoley('card'); } catch {}

  const meta = getGameVisualMeta(gameId);
  const boxSrc = Assets.gameBox(gameId) || Assets.gamePlaque(gameId) || Assets.gameThumb(gameId);
  const imgEl = sourceEl?.querySelector('img');
  const rect = (imgEl || sourceEl)?.getBoundingClientRect();

  const overlay = document.createElement('div');
  overlay.className = 'tb-portal-overlay';
  overlay.style.setProperty('--portal-glow', meta.glow);
  overlay.innerHTML = `
    <div class="tb-portal-center-badge">
      <div class="tb-portal-title">${esc(g.name.toUpperCase())}</div>
      <div class="tb-portal-sub">${esc(meta.subtitle)}</div>
    </div>
  `;
  document.body.appendChild(overlay);

  const fly = document.createElement('img');
  fly.src = boxSrc;
  fly.alt = g.name;
  fly.className = 'tb-portal-fly-box';
  fly.style.setProperty('--portal-glow', meta.glow);

  const startW = rect ? Math.max(84, rect.width) : 130;
  const startH = rect ? Math.max(84, rect.height) : 170;
  const startX = rect ? rect.left : (window.innerWidth - startW) / 2;
  const startY = rect ? rect.top : (window.innerHeight - startH) / 2;

  fly.style.left = `${startX}px`;
  fly.style.top = `${startY}px`;
  fly.style.width = `${startW}px`;
  fly.style.height = `${startH}px`;
  fly.style.transform = 'translate3d(0, 0, 0) scale(1)';
  document.body.appendChild(fly);

  // Trigger GPU portal flight toward viewport center
  requestAnimationFrame(() => {
    overlay.classList.add('phase-in');
    const targetCx = window.innerWidth / 2;
    const targetCy = window.innerHeight / 2 - 36;
    const curCx = startX + startW / 2;
    const curCy = startY + startH / 2;
    const dx = targetCx - curCx;
    const dy = targetCy - curCy;
    const targetScale = Math.min(1.65, Math.max(1.18, 210 / startH));
    fly.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${targetScale})`;
  });

  // Switch into dedicated Game Page right at transition apex
  setTimeout(() => {
    state.activeGameId = gameId;
    state.nav = 'game';
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
    fly.style.opacity = '0';
    overlay.classList.remove('phase-in');
    overlay.classList.add('phase-out');
    setTimeout(() => {
      overlay.remove();
      fly.remove();
      portalTransitionBusy = false;
    }, 300);
  }, 390);
}

function renderGamePage(gameId) {
  const g = findGameRecord(gameId) || { id: gameId, name: 'Trò chơi', minPlayers: 4, maxPlayers: 7, isPlayable: false };
  const meta = getGameVisualMeta(gameId);
  const boxSrc = resolveGameBox(gameId) || Assets.gameBox(gameId) || Assets.gamePlaque(gameId) || Assets.gameThumb(gameId);
  const gameRooms = (state.liveRooms || []).filter((r) => r.gameId === gameId && !r.isPrivate);
  const isMaSoi = gameId === 'ma_soi';
  const isLoanBien = gameId === 'loan_bien';
  const isBaiThu = gameId === 'bai_thu';
  const shopSlug = isMaSoi ? 'ma-soi' : 'loan-bien';

  const shopPreviews = isMaSoi
    ? [
        { name: 'Bàn Đêm Trăng Máu', rarity: 'Sử Thi', cls: 'epic', price: '120 💎', img: '/assets/platform/hub/boxes/ma-soi/box_base.webp' },
        { name: 'Khung Đô Đốc 2D', rarity: 'Truyền Thuyết', cls: 'legendary', price: 'Khung 2D', img: '/assets/platform/hub/frames/av_frame_admiral.webp' },
        { name: 'Khung Đồng Cổ 2D', rarity: 'Hiếm', cls: 'rare', price: 'Miễn phí', img: '/assets/platform/hub/frames/av_frame_brass.webp' },
      ]
    : [
        { name: 'Bàn Đáy Biển Kraken', rarity: 'Sử Thi', cls: 'epic', price: '2.500 🪙', img: '/assets/games/loan-bien/table/table_arena_master.webp' },
        { name: 'Khung Hải Pháo', rarity: 'Hiếm', cls: 'rare', price: 'Trang bị', img: '/assets/games/loan-bien/cards/frames/card_frame_phao.webp' },
        { name: 'Khung Đô Đốc 2D', rarity: 'Truyền Thuyết', cls: 'legendary', price: 'Khung 2D', img: '/assets/platform/hub/frames/av_frame_admiral.webp' },
      ];

  return `
    <div class="tb-game-page${_tbViewChanged ? ' tb-anim-enter' : ''}">
      <header class="tb-hub-topbar tb-game-topbar">
        <div class="tb-brand-left tb-game-bar-left">
          <button type="button" class="tb-btn-brass-ghost tb-game-back-btn" id="btn-game-back-hub">‹ Sảnh</button>
          <div class="tb-game-header-center">
            <span class="tb-game-header-title">${esc(g.name.toUpperCase())}</span>
            <span class="tb-game-header-sub">${esc(meta.subtitle)}</span>
          </div>
        </div>
        ${isMaSoi ? `
          <div class="tb-wallet-group tb-game-bar-actions">
            <button type="button" class="tb-btn-brass-ghost tb-game-action-btn" id="btn-masoi-phase-toggle">
              ${state.maSoiPreviewPhase === 'day' ? '🌙 Pha Đêm' : '☀️ Pha Ngày'}
            </button>
          </div>
        ` : ''}
      </header>

      <section class="tb-game-hero-card ${isLoanBien ? 'has-painted-hero' : ''}" style="--gp-glow:${meta.glow};--gp-border:${meta.border}">
        <div class="tb-game-hero-box-stage">
          <img class="tb-game-hero-box" src="${boxSrc}" alt="${esc(g.name)}" />
        </div>
        <div class="tb-game-hero-meta">
          ${isLoanBien && Assets.wordmark('loan-bien', getLocale())
            ? `<img class="tb-hero-wordmark-img tb-game-wordmark-center" src="${Assets.wordmark('loan-bien', getLocale())}" alt="${esc(g.name)}" />`
            : `<h1 class="txt-engraved-gold">${esc(g.name)}</h1>`}
          <p class="tb-game-hero-tagline">${esc(g.tagline || 'Tựa board game độc quyền trong hệ sinh thái Tụ Bàn với giao diện & bộ skin thiết kế riêng.')}</p>
          <div class="tb-game-spec-bar" aria-label="Thông số trò chơi">
            <div class="tb-spec-cell ${g.isPlayable ? 'is-live' : ''}">
              ${g.isPlayable ? ICONS.fire : ICONS.gear}
              <span>${g.isPlayable ? 'Đang mở' : 'Sắp ra mắt'}</span>
            </div>
            <div class="tb-spec-cell">
              ${ICONS.users}
              <span>${g.minPlayers || 4}–${g.maxPlayers || 7} người</span>
            </div>
            <div class="tb-spec-cell">
              ${isMaSoi ? ICONS.moon : ICONS.anchor}
              <span>${isLoanBien ? '80 lá chuẩn BANG!' : (isMaSoi ? (state.maSoiPreviewPhase === 'day' ? 'Pha Ngày' : 'Pha Đêm') : 'Chuẩn Tụ Bàn')}</span>
            </div>
          </div>
          <div class="tb-hero-actions">
            ${g.isPlayable
              ? `<button type="button" class="tb-btn-gold" id="btn-game-create-room">${ICONS.swords}<span>TẠO BÀN ${esc(g.name.toUpperCase())}</span></button>
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Luật chơi & Thuyền trưởng</span></button>`
              : `<button type="button" class="tb-btn-gold" data-toast="Đã đăng ký nhận thông báo ngay khi ${esc(g.name)} mở cửa!">${ICONS.bell}<span>Nhận thông báo ra mắt</span></button>
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Xem trước luật chơi</span></button>`}
          </div>
        </div>
        <img class="tb-game-hero-mascot" src="${meta.mascot}" alt="Mascot 32-bit" />
      </section>

      <div class="tb-game-detail-grid">
        <section class="tb-panel tb-game-panel-painted">
          <div class="tb-board-head">
            <h3>${g.isPlayable ? `BÀN ${esc(g.name.toUpperCase())} ĐANG MỞ (${gameRooms.length})` : `GIỚI THIỆU & PHONG CÁCH ${esc(g.name.toUpperCase())}`}</h3>
          </div>
          <div class="tb-room-list" style="max-height:none">
            ${g.isPlayable ? (
              gameRooms.length === 0
                ? `<div class="tb-empty-rooms">
                    <h4>Chưa có bàn ${esc(g.name)} công khai</h4>
                    <p>Mở bàn mới ngay để mời bạn bè qua mã phòng hoặc ghép Bot AI luyện tay!</p>
                    <button type="button" class="tb-btn-gold" style="padding:8px 18px;font-size:13px" id="btn-game-empty-create">${ICONS.swords}<span>Mở bàn ngay</span></button>
                  </div>`
                : gameRooms.map((r) => `
                  <div class="tb-room-row">
                    <img src="${Assets.gameBox(gameId, 'base') || '/assets/platform/hub/games/loan_bien_logo.png'}" alt="${esc(g.name)}" style="width:42px;height:42px;object-fit:contain" />
                    <div class="tb-room-info">
                      <div class="tb-room-name">${esc(r.hostName)} · ${esc(g.name)}</div>
                      <div class="tb-room-sub"><span class="tb-room-code">${esc(r.code)}</span><span>${ICONS.users} ${r.playerCount}/${r.maxPlayers}</span></div>
                    </div>
                    <button type="button" class="tb-btn-emerald" style="padding:6px 12px;font-size:12px" data-join="${esc(r.code)}">${r.status === 'playing' ? 'Xem' : 'Vào'}</button>
                  </div>
                `).join('')
            ) : (
              isBaiThu
                ? `<div style="display:flex;gap:14px;align-items:center;padding:8px">
                    <img src="/assets/games/bai-thu/thin_portrait.webp" alt="Bài Thú — Thìn" style="width:96px;border-radius:10px;border:1.5px solid #4ba87e" />
                    <div>
                      <b style="color:#f4e2b8;font-size:14px">Bộ Thần Thú 12 Địa Chi (Đang rèn asset 2D)</b>
                      <p style="margin:6px 0 0;font-size:12.5px;color:#b8c8dc;line-height:1.45">Sử dụng bộ theme và lá bài thiết kế riêng biệt hoàn toàn trong hệ sinh thái Tụ Bàn.</p>
                    </div>
                  </div>`
                : `<div class="tb-empty-rooms">
                    <h4>${isMaSoi ? 'Bộ Theme Đêm / Ngày & Shop Skin Ma Sói đã sẵn sàng!' : `${esc(g.name)} đang trong lộ trình phát triển`}</h4>
                    <p>${isMaSoi ? 'Bạn có thể bấm nút "Pha Ngày / Đêm" ở góc trên phải hoặc khám phá Cửa Hàng Skin Ma Sói ngay bên dưới.' : 'Game sẽ có bộ theme, bàn đấu và cửa hàng skin riêng biệt ngay khi ra mắt.'}</p>
                  </div>`
            )}
          </div>
        </section>

        <section class="tb-panel tb-game-panel-painted tb-game-shop-panel">
          <div class="tb-board-head">
            <h3>CỬA HÀNG SKIN ${esc(g.name.toUpperCase())}</h3>
            <span class="tb-shop-sub-tag">Ngoại trang riêng</span>
          </div>
          <div class="tb-game-shop-body">
            <div class="tb-game-shop-grid">
              ${shopPreviews.map((sp) => `
                <button type="button" class="tb-shop-mini-card" data-open-game-shop="${shopSlug}">
                  <span class="tb-shop-mini-rarity ${sp.cls}">${sp.rarity}</span>
                  <div class="tb-shop-mini-thumb">
                    <img src="${sp.img}" alt="${esc(sp.name)}" />
                  </div>
                  <div class="tb-shop-mini-name">${esc(sp.name)}</div>
                  <div class="tb-shop-mini-price">${sp.price}</div>
                </button>
              `).join('')}
            </div>
            <button type="button" class="tb-btn-gold tb-game-shop-cta" id="btn-game-open-shop" data-target-shop="${shopSlug}">
              ${ICONS.chest}<span>Vào Cửa Hàng ${esc(g.name)} →</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderMobileSubTopbar(title, sub = 'TỤ BÀN') {
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
  const wallet = state.shopLoadout?.wallet || { gold: 0, gem: 0 };
  return `
    <header class="tb-hub-topbar tb-subpage-mobile-bar">
      <div class="tb-brand-left">
        <button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">${ICONS.menu}</button>
        <img class="tb-top-mascot" src="${Assets.mascot('base')}" width="36" height="36" alt="Tụ Bàn" />
        <div class="tb-brand-title-wrap">
          <span class="tb-brand-wordmark" style="font-size:17px">${esc(title)}</span>
          <span class="tb-brand-sub">${esc(sub)}</span>
        </div>
      </div>
      <div class="tb-wallet-group">
        <button type="button" class="tb-wallet-pill" data-nav="shop" title="Cửa Hàng">${ICONS.coin}<span>${Number(wallet.gold || 0).toLocaleString('vi-VN')}</span></button>
        <button type="button" class="tb-wallet-pill" data-nav="shop" title="Ngọc Tụ Bàn">${ICONS.gem}<span>${Number(wallet.gem || 0).toLocaleString('vi-VN')}</span></button>
      </div>
    </header>
  `;
}

function renderSecondary() {
  if (state.nav === 'game' && state.activeGameId) {
    return renderGamePage(state.activeGameId);
  }
  const subBarTitles = {
    guide: 'LUẬT CHƠI',
    daily: 'NHIỆM VỤ',
    rank: 'XẾP HẠNG',
    friends: 'BẠN BÈ',
    profile: 'HỒ SƠ',
  };
  const mobileBar = subBarTitles[state.nav] ? renderMobileSubTopbar(subBarTitles[state.nav]) : '';
  const body = renderSecondaryInner();
  return `${mobileBar}${body}`;
}

function renderSecondaryInner() {
  if (state.nav === 'shop') {
    const wallet = state.shopLoadout?.wallet || { gold: 0, gem: 0 };
    const shopBoxes = [
      { id: 'loan_bien', name: 'Loạn Biển', tag: 'Skin Bàn · Khung Bài · Ván HP' },
      { id: 'ma_soi', name: 'Ma Sói', tag: 'Skin Làng Đêm · Thẻ Vai Trò' },
      { id: 'bai_thu', name: 'Bài Thú', tag: 'Skin Cuộn Ngọc · Thần Thú' },
      { id: 'dao_chinh', name: 'Đảo Chính', tag: 'Skin Hoàng Cung · Ấn Triện' },
    ];
    return `
      <div class="hub-page-shell">
        <header class="tb-hub-topbar" style="margin-bottom:0">
          <div class="tb-brand-left">
            <button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">${ICONS.menu}</button>
            <img class="tb-top-mascot" src="${Assets.mascot('base')}" width="36" height="36" alt="Tụ Bàn" />
            <div class="tb-brand-title-wrap">
              <span class="tb-brand-wordmark txt-carved-wood" style="font-size:18px">${esc(t('shop.title'))}</span>
              <span class="tb-brand-sub">${esc(t('shop.sub'))}</span>
            </div>
          </div>
          <div class="tb-wallet-group">
            <span class="tb-wallet-pill">${ICONS.coin}<span>${Number(wallet.gold || 0).toLocaleString('vi-VN')}</span></span>
            <span class="tb-wallet-pill">${ICONS.gem}<span>${Number(wallet.gem || 0).toLocaleString('vi-VN')}</span></span>
          </div>
        </header>

        <section class="tb-shop-vault" aria-label="Cửa hàng Tụ Bàn đang tạm khóa">
          <div class="tb-shop-boxes-bg" aria-hidden="true">
            ${shopBoxes.map((b) => `
              <div class="tb-shop-box-slot">
                <img src="${Assets.gameBox(b.id)}" alt="${esc(b.name)}" />
                <span>${esc(b.name)}</span>
              </div>
            `).join('')}
          </div>

          <div class="tb-shop-chain-overlay" aria-hidden="true">
            <img class="tb-shop-chain-img" src="${Assets.shopChains()}" alt="" />
          </div>

          <div class="tb-shop-seal-card">
            <span class="tb-shop-seal-badge">${ICONS.lock}<span>${esc(t('shop.locked.badge'))}</span></span>
            <h3>${esc(t('shop.locked.title'))}</h3>
            <p>${esc(t('shop.locked.desc'))}</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px">
              <button type="button" class="tb-btn-gold" id="btn-shop-back-play">${ICONS.swords}<span>Tập trung chơi Loạn Biển</span></button>
              <button type="button" class="tb-btn-brass-ghost" data-nav="play">← Về Sảnh</button>
            </div>
          </div>
        </section>
      </div>
    `;
  }
  if (state.nav === 'guide') {
    const gamesList = (typeof HUB_GAMES !== 'undefined' && Array.isArray(HUB_GAMES)) ? HUB_GAMES : (state.games || []);
    const selectedId = state.guideGameId || null;

    if (!selectedId) {
      return `
        <div class="hub-page-shell">
          <div class="hub-hero rank">
            <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
            <div class="hub-hero-copy">
              <span class="hub-kicker">THƯ VIỆN LUẬT CHƠI · ${gamesList.length} TRÒ CHƠI</span>
              <h2>Hướng dẫn trò chơi</h2>
              <p>Chọn một tựa game bên dưới để xem luật chơi chi tiết, bộ bài, kỹ năng nhân vật và mẹo chiến thuật.</p>
            </div>
          </div>
          <div class="guide-catalog-grid">
            ${gamesList.map((gm) => {
              const isLoan = String(gm.id || '').includes('loan');
              const iconSrc = Assets.gameBox(gm.id) || Assets.gamePlaque(gm.id) || gm.icon || Assets.gameThumb(gm.id);
              return `
                <button type="button" class="guide-game-card gg-theme-${esc(gm.id)} ${isLoan ? 'is-ready' : 'is-soon'}" data-guide-game="${esc(gm.id)}">
                  <div class="gg-icon"><img src="${iconSrc}" alt="${esc(gm.name || gm.title || gm.id)}" onerror="this.src='/assets/games/loan-bien/roles/role_marshal.webp'" /></div>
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
    const gCardFilter = state.guideCardFilter || 'all';
    const baseCards = ((state.catalog?.cards) || []).filter((c) => (c.expansion || 'base') === 'base');
    const baseChars = ((state.catalog?.characters) || []).filter((c) => (c.expansion || 'base') === 'base');
    const totalCopies = baseCards.reduce((s, c) => s + (c.count || 1), 0);
    const catLabel = {
      attack: 'Tấn công', defense: 'Phòng thủ', heal: 'Hồi máu', disruption: 'Phá bài',
      steal: 'Cướp bài', utility: 'Tiện ích', aoe: 'Diện rộng', draw: 'Rút bài',
      delay: 'Bẫy', weapon: 'Vũ khí', equipment: 'Trang bị',
    };
    const grpLabel = { lenh: 'LỆNH', phao: 'PHÁO', trang_bi: 'TRANG BỊ', muu: 'MƯU' };
    const frameByGrp = {
      lenh: '/assets/games/loan-bien/cards/frames/card_frame_lenh.webp?v=20261224c',
      phao: '/assets/games/loan-bien/cards/frames/card_frame_phao.webp?v=20261224c',
      trang_bi: '/assets/games/loan-bien/cards/frames/card_frame_trangbi.webp?v=20261224c',
      muu: '/assets/games/loan-bien/cards/frames/card_frame_muu.webp?v=20261224c',
    };
    const captainFrameUrl = '/assets/games/loan-bien/cards/frames/card_frame_captain.webp?v=20261224c';
    const roleFrameUrl = '/assets/games/loan-bien/cards/frames/card_frame_role.webp?v=20261224c';
    const guideBannerUrl = '/assets/platform/guides/guide_banner_loan_bien.webp?v=20261224c';
    const sampleSuit = {
      quickdraw: { rk: 'A', st: '♠', red: false },
      dodge: { rk: '10', st: '♣', red: false },
      whiskey: { rk: '7', st: '♥', red: true },
      duel: { rk: 'Q', st: '♦', red: true },
      powder_keg: { rk: '2', st: '♥', red: true },
      iron_plate: { rk: 'Q', st: '♠', red: false },
    };
    const renderPhysPlayingCard = (c) => {
      const grp = c.group || (c.category === 'weapon' ? 'phao' : c.border === 'blue' ? 'trang_bi' : 'lenh');
      const rs = sampleSuit[c.id] || { rk: c.range ? `${c.range}` : 'K', st: grp === 'muu' ? '♠' : '♦', red: grp !== 'muu' };
      return `
        <div class="lbg-phys-card grp-${grp}" style="background-image:url('${frameByGrp[grp] || frameByGrp.lenh}')">
          <div class="lbg-phys-rs ${rs.red ? 'red' : ''}"><span>${rs.rk}</span><small>${rs.st}</small></div>
          <div class="lbg-phys-art"><img src="${Assets.lb.cardArt(c.id)}" alt="${esc(c.nameVi || c.name)}" onerror="this.style.display='none'" /></div>
          <div class="lbg-phys-title">${esc(c.nameVi || c.name)}</div>
        </div>`;
    };
    const renderCaptainLinenCard = (ch, isButton = true) => {
      const hp = Number(ch.maxHp || ch.hp || 4);
      const tag = isButton ? 'button' : 'div';
      const attrs = isButton ? `type="button" data-guide-zoom-type="captain" data-guide-zoom-id="${esc(ch.id)}"` : '';
      return `
        <${tag} class="lbg-linen-cap-card" ${attrs} style="background-image:url('${captainFrameUrl}')">
          <span class="lbg-cap-hp-bar" title="${hp} máu gốc">
            ${Array.from({ length: Math.min(5, hp) }).map(() => `<img src="/assets/games/loan-bien/hud/hp_plank_on.png" alt="ván" />`).join('')}
            <b>${hp}${hp === 3 ? ' ★' : ''}</b>
          </span>
          <div class="lbg-cap-portrait"><img src="${Assets.lb.character(ch.id)}" alt="${esc(ch.name)}" /></div>
          <div class="lbg-cap-ribbon">${esc(ch.name)}</div>
          <div class="lbg-cap-ability">${esc(ch.abilityVi || ch.ability || '')}</div>
        </${tag}>`;
    };
    const roleSpecs = [
      {
        id: 'marshal', name: 'Đô Đốc', badge: 'CÔNG KHAI · +1 MÁU', cls: 'law',
        img: '/assets/games/loan-bien/roles/role_marshal.webp',
        short: 'Lộ vai từ đầu (+1 máu). Thắng khi đánh chìm toàn bộ Hải Tặc & Đánh Thuê.',
        full: 'Đô Đốc lộ diện ngay từ đầu, đi lượt 1 và nhận +1 máu tối đa (tướng 3 máu thành 4 máu, tướng 4 máu thành 5 máu). Nếu Đô Đốc tự tay hạ Sĩ Quan sẽ bị phạt bỏ toàn bộ bài trên tay và trang bị trước mặt.',
      },
      {
        id: 'deputy', name: 'Sĩ Quan', badge: 'ẨN VAI · HẢI QUÂN', cls: 'law',
        img: '/assets/games/loan-bien/roles/role_deputy.webp',
        short: 'Bảo vệ Đô Đốc từ trong bóng tối. Cùng phe Hải Quân thắng khi diệt sạch địch.',
        full: 'Sĩ Quan (Phó Đô Đốc) hỗ trợ Đô Đốc từ trong bóng tối. Dù Sĩ Quan đã bị đánh chìm, vẫn giành chiến thắng chung nếu Đô Đốc sống sót và loại sạch Hải Tặc cùng Lính Đánh Thuê.',
      },
      {
        id: 'bandit', name: 'Hải Tặc', badge: 'ẨN VAI · TRUY SÁT', cls: 'bandit',
        img: '/assets/games/loan-bien/roles/role_bandit.webp',
        short: 'Đánh chìm chiến hạm của Đô Đốc! Ai hạ Hải Tặc đều được thưởng rút 3 lá.',
        full: 'Băng Hải Tặc phối hợp hạ gục Đô Đốc càng nhanh càng tốt. Bất kỳ người chơi nào (kể cả Hải Tặc khác) kết liễu 1 Hải Tặc đều lập tức được rút thưởng 3 lá bài.',
      },
      {
        id: 'drifter', name: 'Lính Đánh Thuê', badge: 'ẨN VAI · ĐỘC HÀNH', cls: 'drifter',
        img: '/assets/games/loan-bien/roles/role_drifter.webp',
        short: 'Loại hết Hải Tặc & Sĩ Quan trước, rồi tự tay hạ Đô Đốc để sống sót cuối cùng.',
        full: 'Vai trò cân não nhất của Loạn Biển: vừa phải bảo vệ Đô Đốc không chết quá sớm trước Hải Tặc, vừa phải âm thầm dọn sạch cả 2 phe để đấu tay đôi kết liễu Đô Đốc ở cuối trận.',
      },
    ];
    const renderRoleLinenCard = (rl, isButton = true) => {
      const tag = isButton ? 'button' : 'div';
      const attrs = isButton ? `type="button" data-guide-zoom-type="role" data-guide-zoom-id="${esc(rl.id)}"` : '';
      return `
        <${tag} class="lbg-linen-role-card" ${attrs} style="background-image:url('${roleFrameUrl}')">
          <span class="lbg-role-tag ${rl.cls}">${rl.badge}</span>
          <div class="lbg-role-portrait"><img src="${rl.img}" alt="${rl.name}" /></div>
          <div class="lbg-role-ribbon">${rl.name}</div>
          <div class="lbg-role-desc-box">${rl.short}</div>
        </${tag}>`;
    };
    const roleDist = [
      ['4 người', '1 Đô Đốc · 2 Hải Tặc · 1 Lính Đánh Thuê'],
      ['5 người', '1 Đô Đốc · 1 Sĩ Quan · 2 Hải Tặc · 1 Lính Đánh Thuê'],
      ['6 người', '1 Đô Đốc · 1 Sĩ Quan · 3 Hải Tặc · 1 Lính Đánh Thuê'],
      ['7 người', '1 Đô Đốc · 2 Sĩ Quan · 3 Hải Tặc · 1 Lính Đánh Thuê'],
      ['8 người (Cảng Bạc)', '1 Đô Đốc · 2 Sĩ Quan · 3 Hải Tặc · 2 Lính Đánh Thuê'],
    ];
    const filteredBaseCards = baseCards.filter((c) => gCardFilter === 'all' || c.group === gCardFilter);

    const zoomModalHtml = (() => {
      const z = state.guideZoomItem;
      if (!z) return '';
      let cardHtml = '', title = '', desc = '';
      if (z.type === 'role') {
        const rl = roleSpecs.find((x) => x.id === z.id);
        if (!rl) return '';
        cardHtml = renderRoleLinenCard(rl, false);
        title = rl.name;
        desc = rl.full;
      } else if (z.type === 'captain') {
        const ch = (state.catalog?.characters || []).find((x) => x.id === z.id);
        if (!ch) return '';
        const hp = Number(ch.maxHp || ch.hp || 4);
        cardHtml = renderCaptainLinenCard(ch, false);
        title = `${ch.name} (${hp} máu gốc)`;
        desc = `${ch.abilityVi || ch.ability || ''}${hp === 3 ? ' — Lưu ý: Tướng 3 máu gốc nếu làm Đô Đốc sẽ có 4 máu tối đa.' : ''}`;
      } else if (z.type === 'card') {
        const c = (state.catalog?.cards || []).find((x) => x.id === z.id);
        if (!c) return '';
        cardHtml = renderPhysPlayingCard(c);
        title = `${c.nameVi || c.name} (×${c.count || 1})`;
        desc = c.effectVi || c.descriptionVi || '';
      }
      return `
        <div class="modal-bg" id="lbg-zoom-bg">
          <div class="lbg-zoom-modal" role="dialog" aria-modal="true" aria-label="Phóng to lá bài">
            <div class="lbg-zoom-card-wrap">${cardHtml}</div>
            <h3 class="lbg-section-title" style="margin:0;justify-content:center">${esc(title)}</h3>
            <p class="lbg-zoom-desc">${esc(desc)}</p>
            <button type="button" class="btn btn-gold" id="btn-lbg-zoom-close" style="min-width:140px">Đóng</button>
          </div>
        </div>`;
    })();

    return `
      <div class="hub-page-shell lbg-shell">
        <section class="lbg-hero" style="--lbg-hero-bg:url('${guideBannerUrl}')">
          <div class="lbg-hero-inner">
            <button type="button" class="lbg-back-btn" id="btn-guide-back">‹ Tất cả trò chơi</button>
            <img class="lbg-wordmark-img" src="/assets/platform/guides/guide_wordmark_camnang.webp?v=20261224f" alt="CẨM NANG LOẠN BIỂN" />
            <p class="lbg-hero-sub">Hải chiến ẩn vai chiến thuật đại dương. Chạm trực tiếp vào bất kỳ <b>Lá bài</b>, <b>Thuyền trưởng</b> hay <b>Vai trò</b> nào bên dưới để phóng to soi chi tiết.</p>
          </div>
        </section>

        <div class="lbg-tabs-wrap">
          <div class="lbg-tabs" role="tablist" aria-label="Danh mục cẩm nang Loạn Biển">
            <button type="button" class="lbg-tab ${gTab === 'roles' ? 'active' : ''}" data-gtab="roles">
              <img class="lbg-tab-ico" src="/assets/games/loan-bien/roles/role_marshal.webp" alt="" />
              <span>4 Vai Trò &amp; 3 Phe</span>
            </button>
            <button type="button" class="lbg-tab ${gTab === 'cards' ? 'active' : ''}" data-gtab="cards">
              <img class="lbg-tab-ico" src="${Assets.lb.cardArt('quickdraw')}" alt="" />
              <span>Bộ 80 Lá Bài</span>
            </button>
            <button type="button" class="lbg-tab ${gTab === 'captains' ? 'active' : ''}" data-gtab="captains">
              <img class="lbg-tab-ico" src="${Assets.lb.character('base_sharp_carl')}" alt="" />
              <span>16 Thuyền Trưởng</span>
            </button>
            <button type="button" class="lbg-tab ${gTab === 'turns' ? 'active' : ''}" data-gtab="turns">
              <img class="lbg-tab-ico" src="${Assets.lb.cardArt('duel')}" alt="" />
              <span>Vòng Lượt &amp; Tầm Bắn</span>
            </button>
            <button type="button" class="lbg-tab ${gTab === 'tips' ? 'active' : ''}" data-gtab="tips">
              <img class="lbg-tab-ico" src="${Assets.lb.cardArt('iron_plate')}" alt="" />
              <span>Luật Vàng</span>
            </button>
            <button type="button" class="lbg-tab ${gTab === 'expansions' ? 'active' : ''}" data-gtab="expansions">
              <img class="lbg-tab-ico" src="/assets/platform/hub/boxes/loan-bien/box_base.webp" alt="" />
              <span>10 Mở Rộng</span>
            </button>
          </div>
        </div>

        ${gTab === 'roles' ? `
          <div>
            <div class="lbg-section-plaque"><h2 class="lbg-section-title">4 Lá Vai Trò &amp; Điều Kiện Thắng</h2></div>
            <div class="lbg-roles-grid">
              ${roleSpecs.map((rl) => renderRoleLinenCard(rl, true)).join('')}
            </div>
          </div>
          <div class="lbg-table-panel">
            <h3>Bảng Phân Bổ Vai Trò (4–8 Người)</h3>
            ${roleDist.map(([n, txt]) => `<div class="lbg-parch-row"><b>${n}</b><span>${txt}</span></div>`).join('')}
          </div>
        ` : gTab === 'turns' ? `
          <div>
            <div class="lbg-section-plaque"><h2 class="lbg-section-title">3 Bước Trong Mỗi Lượt Đi</h2></div>
            <div class="lbg-steps-grid">
              <div class="lbg-step-card">
                <div class="lbg-step-head"><span class="lbg-step-num">1</span><div><b>Rút Bài Đầu Lượt</b><small>PHA 1 · RÚT 2 LÁ</small></div></div>
                <p>Kiểm tra bẫy trước mặt nếu có (<b>Mìn Biển</b> trước, rồi đến <b>Hầm Giam</b>). Sau đó rút <b>2 lá</b> từ chồng bài — các thuyền trưởng như <b>Carl, Pedro, Jesse, Jack</b> kích hoạt kỹ năng rút riêng ngay cả ở lượt 1.</p>
              </div>
              <div class="lbg-step-card">
                <div class="lbg-step-head"><span class="lbg-step-num">2</span><div><b>Đánh Bài &amp; Bắn Tầm</b><small>PHA 2 · HÀNH ĐỘNG</small></div></div>
                <p>Đánh bao nhiêu lá tùy thích nhưng <b>mỗi lượt tối đa 1 lá Khai Hỏa!</b> (trừ khi lắp <b>Katana Liên Hoàn</b> hoặc cầm tướng <b>Willy Điên Loạn</b>). Không lắp 2 lá trang bị xanh trùng tên.</p>
              </div>
              <div class="lbg-step-card">
                <div class="lbg-step-head"><span class="lbg-step-num">3</span><div><b>Bỏ Bài Dư Cuối Lượt</b><small>PHA 3 · GIỚI HẠN TAY</small></div></div>
                <p>Cuối lượt, số lá trên tay <b>không được vượt quá số máu hiện tại</b>. Nếu dư, bạn tự chọn bỏ các lá thừa trước khi chuyển lượt theo chiều kim đồng hồ.</p>
              </div>
            </div>
          </div>
          <div class="lbg-table-panel">
            <h3>Tầm Bắn &amp; Khoảng Cách Hải Lý</h3>
            <div class="lbg-parch-row"><b>Khoảng cách gốc</b><span>Đếm số ghế ngắn nhất dọc vòng bàn theo các tàu còn sống (ngồi kề bên trái/phải = <b>1 hải lý</b>).</span></div>
            <div class="lbg-parch-row"><b>Tầm bắn Pháo</b><span>Mặc định tầm <b>1</b>. Lắp <b>Pháo Đôi</b> (⌖2), <b>Đại Bác 12-Pounder</b> (⌖3), <b>Pháo Mũi Tàu</b> (⌖4), <b>Cối Đại Dương</b> (⌖5) để bắn xa hơn. Mỗi tàu chỉ lắp 1 khẩu pháo.</span></div>
            <div class="lbg-parch-row"><b>Kính &amp; Buồm</b><span><b>Kính Viễn Vọng</b> giảm <b>-1</b> khoảng cách khi bạn ngắm bắn; <b>Buồm Xuôi Gió</b> tăng <b>+1</b> khoảng cách khiến địch khó với tới bạn hơn.</span></div>
          </div>
        ` : gTab === 'cards' ? `
          <div>
            <div class="lbg-section-plaque"><h2 class="lbg-section-title">Bộ Bài 80 Lá Giấy Cotton &amp; Mực Tay (${filteredBaseCards.length}/${baseCards.length})</h2></div>
            <div class="lbg-filter-row">
              <button type="button" class="lbg-filter-chip ${gCardFilter === 'all' ? 'active' : ''}" data-gcard-filter="all">Tất cả (${baseCards.length})</button>
              <button type="button" class="lbg-filter-chip ${gCardFilter === 'lenh' ? 'active' : ''}" data-gcard-filter="lenh">LỆNH</button>
              <button type="button" class="lbg-filter-chip ${gCardFilter === 'phao' ? 'active' : ''}" data-gcard-filter="phao">PHÁO (Tầm 1–5)</button>
              <button type="button" class="lbg-filter-chip ${gCardFilter === 'trang_bi' ? 'active' : ''}" data-gcard-filter="trang_bi">TRANG BỊ</button>
              <button type="button" class="lbg-filter-chip ${gCardFilter === 'muu' ? 'active' : ''}" data-gcard-filter="muu">MƯU / BẪY</button>
            </div>
            <div class="lbg-cards-grid">
              ${filteredBaseCards.map((c) => `
                <button type="button" class="lbg-card-row" data-guide-zoom-type="card" data-guide-zoom-id="${esc(c.id)}">
                  ${renderPhysPlayingCard(c)}
                  <div class="lbg-card-info">
                    <div class="lbg-card-info-head">
                      <b>${esc(c.nameVi)}</b>
                      <span class="lbg-qty-pill">×${c.count || 1}</span>
                    </div>
                    <div class="lbg-card-badges">
                      <span class="lbg-grp-tag ${esc(c.group || 'lenh')}">${esc(grpLabel[c.group] || 'LỆNH')}</span>
                      ${c.range ? `<span class="lbg-grp-tag phao">TẦM ⌖${c.range}</span>` : ''}
                      <span class="lbg-cat-pill">${esc(catLabel[c.category] || c.category || '')}</span>
                    </div>
                    <p>${esc(c.descriptionVi || '')}</p>
                    <span class="lbg-zoom-hint">✦ Chạm để phóng to lá bài</span>
                  </div>
                </button>`).join('')}
            </div>
          </div>
        ` : gTab === 'captains' ? `
          <div>
            <div class="lbg-section-plaque"><h2 class="lbg-section-title">16 Thẻ Thuyền Trưởng Bộ Gốc</h2></div>
            <div class="lbg-captains-grid">
              ${baseChars.map((ch) => renderCaptainLinenCard(ch, true)).join('')}
            </div>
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
              <div class="lbg-table-panel">
                <h3>Tất Cả ${allExps.length} Bản Mở Rộng Chính Thức</h3>
                <p style="margin:0;font-size:15px;color:#3a1d0b;font-weight:600;line-height:1.5">Chạm vào từng gói bên dưới để xem toàn bộ lá bài, sự kiện, thuyền trưởng và cơ chế mới.</p>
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
                    <div class="gch-av"><img src="${Assets.lb.character(ch.id)}" alt="${esc(ch.name)}" /></div>
                    <div class="gch-meta">
                      <div class="gci-top"><b>${esc(ch.name)}</b><span class="gch-hp">${Array.from({ length: Math.min(5, hp) }).map(() => `<img class="gch-plank-ico" src="/assets/games/loan-bien/hud/hp_plank_on.png" alt="ván" />`).join('')}<small>${hp}</small></span></div>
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
                    <div class="gci-art"><img src="${Assets.lb.cardArt(c.id)}" alt="${esc(c.nameVi || c.name)}" /></div>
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
              <div class="gr-icon"><img src="${Assets.lb.cardArt('iron_plate')}" alt="Vỏ Tàu Bọc Thép" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Vỏ Tàu Bọc Thép</b><span class="gr-tag blue">PHÒNG THỦ</span></div>
                <p>Khi bị <b>Khai Hỏa!</b>, bắt buộc <b>Lật Khiên (xin quẻ) trước</b> khi dùng <b>Bẻ Lái!</b>. Nếu ra chất <b>Cơ ♥</b> thì né thành công.</p>
              </div>
            </div>
            <div class="guide-rule-card is-green">
              <div class="gr-icon"><img src="${Assets.lb.cardArt('whiskey')}" alt="Rượu Rum" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Rượu Rum (+1 máu)</b><span class="gr-tag green">HỒI MÁU</span></div>
                <p>Dùng trong lượt để hồi máu, hoặc tự cứu ngay khi máu về 0. <b>Vô hiệu hoàn toàn khi chỉ còn 2 tàu sống sót.</b></p>
              </div>
            </div>
            <div class="guide-rule-card is-red">
              <div class="gr-icon"><img src="${Assets.lb.cardArt('powder_keg')}" alt="Mìn Biển" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Mìn Biển (Bẫy nổ)</b><span class="gr-tag red">BẪY NỔ</span></div>
                <p>Đầu lượt lật 1 lá: ra <b>2–9 Bích ♠</b> thì nổ mất <b>3 máu</b> và bỏ mìn; ngược lại chuyền sang tàu kế tiếp bên trái.</p>
              </div>
            </div>
            <div class="guide-rule-card is-purple">
              <div class="gr-icon"><img src="${Assets.lb.cardArt('stockade')}" alt="Hầm Giam" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Hầm Giam</b><span class="gr-tag purple">KHỐNG CHẾ</span></div>
                <p>Đầu lượt lật 1 lá: ra <b>Cơ ♥</b> thì thoát giam; không ra thì <b>mất lượt</b>. Không được đặt lên <b>Đô Đốc</b> và không đặt trùng 2 Hầm Giam.</p>
              </div>
            </div>
            <div class="guide-rule-card is-gold is-wide">
              <div class="gr-icon"><img src="/assets/games/loan-bien/roles/role_marshal.webp" alt="Đô Đốc" /></div>
              <div class="gr-body">
                <div class="gr-head"><b>Thưởng / Phạt khi hạ mục tiêu</b><span class="gr-tag gold">LUẬT VAI TRÒ</span></div>
                <div class="gr-split">
                  <div><b style="color:#6ef0b3">✓ Hạ Hải Tặc:</b> Bất kỳ ai đánh chìm Hải Tặc đều lập tức thưởng <b>rút 3 lá bài</b>.</div>
                  <div><b style="color:#ff9494">✕ Đô Đốc bắn nhầm Sĩ Quan:</b> Phải bỏ <b>toàn bộ bài trên tay và mọi trang bị trước mặt</b> (riêng Sĩ Quan chủ động Đơn Đấu rồi thua thì Đô Đốc không bị phạt).</div>
                </div>
              </div>
            </div>
          </div>
        `}
        ${zoomModalHtml}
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
          <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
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
          <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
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
          <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
          <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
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
    const resolveAv = (id) => resolveAvatarSrc(id, '/assets/games/loan-bien/roles/role_marshal.webp');
    const avIsCustom = isCustomAvatar(profile.avatarId);
    const isGuest = user.authProvider !== 'google';
    const avFilter = state.profAvFilter || 'all';
    const avTypeLabel = avIsCustom
      ? 'Ảnh tải riêng'
      : (profile.avatarId && profile.avatarId.startsWith('base_') ? 'Thuyền trưởng GIF' : 'Vai gốc');
    const customAvId = profile.customAvatarUrl ? `custom:${profile.customAvatarUrl}` : null;
    const pTab = state.profileTab || 'overview';
    const gamesList = (typeof HUB_GAMES !== 'undefined' && Array.isArray(HUB_GAMES)) ? HUB_GAMES : (state.games || []);
    const playedLoanBien = Number(user?.gamesPlayed ?? 0);
    const safeWins = Number(user?.wins ?? 0);
    const safeLevel = Number(user?.level ?? 1);
    const safeCoins = Number(state.shopLoadout?.wallet?.gold ?? user?.coins ?? 0);
    const safeGems = Number(state.shopLoadout?.wallet?.gem ?? 0);
    const winRate = playedLoanBien > 0 ? Math.round((safeWins / playedLoanBien) * 100) : 0;
    const playedCount = playedLoanBien > 0 ? 1 : 0;
    const friendList = state.friends?.friends || [];
    const totalGames = Math.max(gamesList.length, 10);

    return `
      <div class="prof-shell">
        <div class="prof-banner">
          <div class="prof-banner-top">
            <div class="prof-id-wrap">
              <div class="prof-avatar-box is-sq-host">
                <span class="tb-av-medallion-wrap prof-av-pedestal">
                  ${renderSquareAvatar({
                    src: resolveAv(profile.avatarId),
                    alt: profile.displayName || 'Avatar',
                    frameId: profile.frameId,
                    isCustom: avIsCustom,
                    size: 104,
                  })}
                  <span class="tb-av-online-dot" aria-hidden="true"></span>
                  <span class="tb-av-lvl-badge">Lv.${safeLevel}</span>
                </span>
              </div>
              <div class="prof-id-copy">
                <h2 class="prof-name">${esc(profile.displayName || 'Thuyền trưởng')}</h2>
                <div class="prof-handle">@${esc(user?.username || 'khach_vang_lai')} · ${user?.authProvider === 'google' ? esc(user.email) : 'Tài khoản Khách'}</div>
                <div class="prof-bio">${profile.bio ? esc(profile.bio) : '<span class="prof-bio-empty">Chưa có giới thiệu ngắn</span>'}</div>
                <div class="prof-chips">
                  <span class="prof-chip">${ICONS.users}<span>${friendList.length} bạn bè</span></span>
                  <span class="prof-chip gold"><img class="tb-cur-ico" src="${Assets.url('platform/hub/currencies/currency_gold_coin.webp')}" alt="Xu Vàng" /><span>${safeCoins.toLocaleString('vi-VN')} Xu</span></span>
                  <span class="prof-chip gem"><img class="tb-cur-ico" src="${Assets.url('platform/hub/currencies/currency_sapphire_diamond.webp')}" alt="Kim Cương" /><span>${safeGems.toLocaleString('vi-VN')}</span></span>
                </div>
              </div>
            </div>
            <button type="button" class="tb-btn-gold prof-edit-btn" id="btn-open-prof-edit">✎ Chỉnh sửa hồ sơ</button>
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
                <div class="prof-card-head"><b>${ICONS.play}<span>Game đã chơi</span></b><span class="prof-head-pill">${playedCount}/${totalGames}</span></div>
                <div class="prof-card-body">
                  <div class="prof-games-grid">
                    ${gamesList.map((gm) => {
                      const isPlayed = String(gm.id || '').includes('loan') && playedLoanBien > 0;
                      const iconSrc = Assets.gameBox(gm.id) || Assets.gamePlaque(gm.id) || gm.icon || Assets.gameThumb(gm.id);
                      return `<div class="prof-game-tile ${isPlayed ? 'is-played' : 'unplayed'}" title="${esc(gm.name || gm.title || gm.id)}"><img src="${iconSrc}" alt="${esc(gm.name || gm.id)}" onerror="this.src='/assets/games/loan-bien/roles/role_marshal.webp'" />${isPlayed ? `<span class="prof-game-badge">${playedLoanBien}</span>` : ''}</div>`;
                    }).join('')}
                  </div>
                </div>
              </div>
              <div class="prof-sub-grid">
                <div class="prof-card">
                  <div class="prof-card-head"><b>${ICONS.rank}<span>Xếp hạng</span></b><span class="prof-head-pill">Loạn Biển</span></div>
                  <div class="prof-card-body">
                    <div class="prof-rank-stat">
                      <div>
                        <div class="prof-stat-label">Thắng / Trận</div>
                        <div class="prof-stat-sub">Tỉ lệ thắng: <b>${winRate}%</b></div>
                      </div>
                      <b class="prof-stat-big">${safeWins}<span>/${playedLoanBien}</span></b>
                    </div>
                  </div>
                </div>
                <div class="prof-card">
                  <div class="prof-card-head"><b>${ICONS.users}<span>Bạn bè</span></b><span class="prof-head-pill">${friendList.length}</span></div>
                  <div class="prof-card-body">
                    ${friendList.length === 0
                      ? `<div class="prof-muted-empty">Chưa có bạn bè nào. Kết bạn tại Sảnh hoặc Phòng chờ để rủ tụ bàn nhanh!</div>`
                      : friendList.slice(0, 4).map((f) => `<div class="prof-friend-mini-row"><span>${esc(f.displayName)}</span><span class="prof-friend-lvl">Lv.${Number(f.level ?? 1)}</span></div>`).join('')}
                  </div>
                </div>
              </div>
            </div>
            <div class="prof-col">
              <div class="prof-card">
                <div class="prof-card-head"><b>${ICONS.daily}<span>Hoạt động gần nhất</span></b></div>
                <div class="prof-card-body">
                  ${playedLoanBien > 0
                    ? `<div class="prof-activity-row"><span><b>Loạn Biển</b> · Hải chiến ẩn vai</span><span class="prof-activity-val">${playedLoanBien} trận</span></div>`
                    : `<div class="prof-muted-empty">Chưa có trận đấu gần đây. Vào Loạn Biển mở trận đầu tiên nhé!</div>`}
                </div>
              </div>
              <div class="prof-showcase">
                <div class="prof-showcase-ribbon">SHOWCASE</div>
                <div class="prof-showcase-title">Noel 2026</div>
                <div class="prof-showcase-stage">
                  <img src="${Assets.brand('platform_mascot_dice_xmas.gif')}" alt="Noel 2026" />
                </div>
                <div class="prof-showcase-cap">Huy hiệu Mascot Mùa Lễ Hội</div>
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
              : friendList.map((f) => `<div style="display:flex;justify-content:space-between;padding:7px 8px;border-radius:7px;background:rgba(255,255,255,0.04);margin-bottom:6px;font-size:12.5px"><span><b>${f.displayName}</b> <small style="color:#8c98a8">@${f.username}</small></span><span style="color:#ffd866">Lv.${f.level}</span></div>`).join('')}
          </div>
        `}
      </div>

      ${state.activeReplay ? `
        <div class="modal-bg" id="replay-modal-bg">
          <div class="prof-edit-modal" style="max-width:620px">
            <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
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
            <img class="prof-corner tl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner tr" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner bl" src="/assets/platform/hub/prof_corner.png" alt="" />
            <img class="prof-corner br" src="/assets/platform/hub/prof_corner.png" alt="" />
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
                  <div class="prof-preview-frame is-sq-host">
                    ${renderSquareAvatar({
                      src: resolveAv(profile.avatarId),
                      alt: 'Xem trước avatar',
                      frameId: profile.frameId,
                      isCustom: avIsCustom,
                      size: 102,
                    })}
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
                  ${(avFilter === 'all' || avFilter === 'captains') ? captainIds.map(([cid, cname]) => `<div class="prof-av-opt ${profile.avatarId === cid ? 'selected' : ''}" data-av="${cid}"><img src="${Assets.lb.character(cid)}" alt="${cname}" /><span>${cname}</span></div>`).join('') : ''}
                </div>
                <div class="prof-av-head" style="margin-top:14px">
                  <span>Khung Avatar Vuông 2D</span>
                </div>
                <div class="prof-frame-picker">
                  ${[
                    { id: 'frame_default', name: 'Đồng Cổ Điển' },
                    { id: 'frame_admiral', name: 'Đô Đốc' },
                    { id: 'frame_pirate', name: 'Hải Tặc Đỏ' },
                    { id: 'frame_kraken', name: 'Kraken' },
                  ].map((fr) => `
                    <button type="button" class="prof-frame-opt ${(profile.frameId || 'frame_default') === fr.id || (fr.id === 'frame_default' && profile.frameId === 'fr_brass_helm') || (fr.id === 'frame_admiral' && profile.frameId === 'fr_teal_wave') ? 'selected' : ''}" data-frame-pick="${fr.id}">
                      ${renderSquareAvatar({
                        src: resolveAv(profile.avatarId),
                        alt: fr.name,
                        frameId: fr.id,
                        isCustom: avIsCustom,
                        size: 52,
                      })}
                      <span>${fr.name}</span>
                    </button>
                  `).join('')}
                </div>
                <div class="prof-av-head" style="margin-top:14px">
                  <span>Khung Biển Tên Phòng Chờ (Viền hàng ghế riêng)</span>
                </div>
                <div class="prof-np-picker">
                  ${NAMEPLATE_CATALOG.map((np) => `
                    <button type="button" class="prof-np-opt ${np.cls} ${(profile.nameplateId || 'np_default') === np.id ? 'selected' : ''}" data-np-pick="${np.id}">
                      <b>${esc(np.nameVi)}</b>
                      <small>${esc(np.descVi)}</small>
                    </button>
                  `).join('')}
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

function renderInviteFriendsModal() {
  if (!state.inviteFriendsModalOpen) return '';
  const friends = state.friends?.friends || [];
  const incoming = state.friends?.incoming || [];
  const outgoing = state.friends?.outgoing || [];
  const isGuest = isEphemeralGuest();
  const roomCode = state.room?.roomCode || '';
  const inRoomIds = new Set((state.room?.players || []).map((p) => p.id));
  const searchRes = state.inviteSearchResults || [];

  return `
    <div class="tb-modal-bg" id="invite-friends-bg">
      <div class="tb-create-modal tb-friends-invite-modal" role="dialog" aria-modal="true" aria-label="Danh sách bạn bè & Mời vào phòng">
        <div class="tb-modal-head">
          <h3>MỜI BẠN BÈ VÀO BÀN</h3>
          <button type="button" class="tb-modal-x" id="btn-invite-friends-x" aria-label="Đóng">×</button>
        </div>
        <div class="tb-modal-body">
          ${isGuest ? `
            <div class="tb-invite-empty">
              <b>Đăng nhập để dùng danh sách bạn bè</b>
              <p>Tài khoản vãng lai chưa lưu danh sách bạn bè trên hệ thống. Đăng nhập tài khoản để kết bạn và mời bạn bè vào bàn tức thì!</p>
              <button type="button" class="tb-btn-gold" id="btn-invite-open-login">Đăng nhập / Kết bạn</button>
            </div>
          ` : `
            <div class="tb-sliding-track" style="--cols:2;--idx:${state.inviteFriendsTab === 'add' ? 1 : 0}">
              <span class="tb-sliding-pill" aria-hidden="true"></span>
              <button type="button" class="tb-seg-btn ${state.inviteFriendsTab !== 'add' ? 'active' : ''}" data-invtab="friends">Bạn bè (${friends.length})</button>
              <button type="button" class="tb-seg-btn ${state.inviteFriendsTab === 'add' ? 'active' : ''}" data-invtab="add">Kết bạn${incoming.length > 0 ? ` (${incoming.length})` : ''}</button>
            </div>

            ${state.inviteFriendsTab !== 'add' ? `
              ${friends.length === 0 ? `
                <div class="tb-invite-empty">
                  <img src="${Assets.mascot('loan-bien')}" width="54" height="54" alt="" />
                  <b>Chưa có bạn bè nào</b>
                  <p>Hãy kết bạn bằng @username để mời bạn bè vào bàn Loạn Biển chỉ với 1 chạm!</p>
                  <button type="button" class="tb-btn-gold" id="btn-empty-add-friend">Kết bạn</button>
                </div>
              ` : `
                <div class="tb-invite-list">
                  ${friends.map((fr) => {
                    const pres = state.presence?.[fr.id] || 'offline';
                    const alreadyIn = inRoomIds.has(fr.id);
                    const avSrc = resolveAvatarSrc(fr.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp');
                    return `
                      <div class="tb-invite-row">
                        <div class="tb-invite-user">
                          <div class="tb-invite-av">
                            <img src="${avSrc}" width="36" height="36" alt="" />
                            <span class="tb-pres-dot ${pres}"></span>
                          </div>
                          <div class="tb-invite-meta">
                            <b>${esc(fr.displayName || fr.username)}</b>
                            <small>@${esc(fr.username)} · ${pres === 'online' ? 'Trực tuyến' : pres === 'in_lobby' ? 'Trong phòng' : pres === 'in_game' ? 'Đang đấu' : 'Ngoại tuyến'}</small>
                          </div>
                        </div>
                        ${alreadyIn
                          ? `<span class="pill teal">Trong bàn</span>`
                          : `<button type="button" class="tb-btn-emerald tb-invite-send-btn" data-invite-friend="${esc(fr.id)}" data-invite-name="${esc(fr.displayName || fr.username)}">Mời</button>`}
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            ` : `
              <form class="tb-invite-search-form" id="invite-friend-add-form">
                <input id="invite-friend-input" value="${esc(state.inviteSearchQuery || '')}" placeholder="Nhập @username hoặc tên để tìm & kết bạn..." maxlength="40" autocomplete="off" />
                <button type="submit" class="tb-btn-emerald">Kết bạn</button>
              </form>

              ${searchRes.length > 0 ? `
                <div class="tb-invite-subhead">Kết quả tìm kiếm (${searchRes.length})</div>
                <div class="tb-invite-list">
                  ${searchRes.map((u) => `
                    <div class="tb-invite-row">
                      <div class="tb-invite-user">
                        <div class="tb-invite-av"><img src="${resolveAvatarSrc(u.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp')}" width="34" height="34" alt="" /></div>
                        <div class="tb-invite-meta">
                          <b>${esc(u.displayName)}</b>
                          <small>@${esc(u.username)} · Lv.${u.level || 1}</small>
                        </div>
                      </div>
                      ${u.relation === 'friend'
                        ? `<button type="button" class="tb-btn-emerald tb-invite-send-btn" data-invite-friend="${esc(u.id)}" data-invite-name="${esc(u.displayName)}">Mời</button>`
                        : u.relation === 'pending_out'
                          ? `<span class="pill muted">Đã gửi</span>`
                          : `<button type="button" class="tb-btn-gold tb-invite-send-btn" data-quick-add-friend="${esc(u.username)}">Kết bạn</button>`}
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${incoming.length > 0 ? `
                <div class="tb-invite-subhead">Lời mời kết bạn đến (${incoming.length})</div>
                <div class="tb-invite-list">
                  ${incoming.map((req) => `
                    <div class="tb-invite-row">
                      <div class="tb-invite-user">
                        <div class="tb-invite-av"><img src="${resolveAvatarSrc(req.from?.avatarId, '/assets/games/loan-bien/roles/role_marshal.webp')}" width="34" height="34" alt="" /></div>
                        <div class="tb-invite-meta">
                          <b>${esc(req.from?.displayName || req.from?.username)}</b>
                          <small>@${esc(req.from?.username || '')}</small>
                        </div>
                      </div>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="tb-btn-emerald tb-invite-send-btn" data-inv-accept="${esc(req.id)}">Nhận</button>
                        <button type="button" class="tb-btn-crimson tb-invite-send-btn" data-inv-decline="${esc(req.id)}">Hủy</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${outgoing.length > 0 ? `
                <div class="tb-invite-subhead">Đã gửi lời mời (${outgoing.length})</div>
                <div class="tb-invite-list">
                  ${outgoing.map((req) => `
                    <div class="tb-invite-row">
                      <div class="tb-invite-user">
                        <div class="tb-invite-meta">
                          <b>${esc(req.to?.displayName || req.to?.username)}</b>
                          <small>@${esc(req.to?.username || '')} · Chờ phản hồi</small>
                        </div>
                      </div>
                      <span class="pill muted">Đang chờ</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            `}
          `}
        </div>
        ${roomCode ? `
          <div class="tb-modal-foot" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:12px;color:#b8cbe0">Hoặc gửi mã: <b style="color:#ffe296">${esc(roomCode)}</b></span>
            <button type="button" class="tb-btn-brass-ghost" style="padding:3px 12px;font-size:12px" id="btn-invite-copy-code">Sao chép mã</button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function render() {
  if (!state.account) {
    state.account = createEphemeralGuest();
  }

  const nextViewKey = state.room?.game
    ? `game_match:${state.room.roomCode}`
    : (state.room && !state.room.game && !state.roomMinimized)
      ? `wait:${state.room.roomCode}`
      : `hub:${state.nav}:${state.activeGameId || ''}`;
  _tbViewChanged = nextViewKey !== _tbLastViewKey;
  _tbLastViewKey = nextViewKey;
  _tbCreateModalAnim = Boolean(state.createModalOpen && !_tbLastCreateOpen);
  _tbLastCreateOpen = Boolean(state.createModalOpen);
  const prevScrollY = _tbViewChanged ? 0 : (window.scrollY || document.documentElement.scrollTop || 0);

  // Activate isolated per-game theme (loan-bien, ma-soi, or platform hub)
  if (state.room?.game) {
    setGameTheme(state.room.gameId || 'loan-bien', { phase: state.room.game?.phase });
  } else if (state.room) {
    setGameTheme(state.room.gameId || 'loan-bien');
  } else if (state.nav === 'game' && state.activeGameId === 'ma_soi') {
    setGameTheme('ma-soi', { phase: state.maSoiPreviewPhase });
  } else if (state.nav === 'game' && state.activeGameId === 'loan_bien') {
    setGameTheme('loan-bien');
  } else {
    setGameTheme('platform');
  }

  if (state.room?.game) {
    syncGarlandDom(false);
    syncToastDom();
    appEl.innerHTML = `${renderTabletop()}`;
    const ovalEl = document.getElementById('lb-table-oval');
    if (ovalEl) {
      const getTableCtx = () => {
        const curRoom = state.room;
        const curGame = curRoom?.game;
        if (!curGame) return null;
        const curMe = curGame.players.find((p) => p.id === curRoom.youId) || curGame.players[0];
        const ord = orderPlayersClockwise(curGame.players, curMe.id, state.tableViewOffset || 0);
        const tIds = new Set([...ovalEl.querySelectorAll('.oval-seat.targetable')].map((el) => el.dataset.seat));
        return { orderedPlayers: ord, targetableIds: tIds, isSpectator: Boolean(curRoom.isSpectator) };
      };
      observeTableStage(ovalEl, getTableCtx);
    }
    const rotateOrbit = (delta) => {
      const n = state.room?.game?.players?.length || 1;
      state.tableViewOffset = (((state.tableViewOffset || 0) + delta) % n + n) % n;
      tableEvents.emit('perspective_rotated', { viewOffset: state.tableViewOffset });
      render();
    };
    document.getElementById('btn-orbit-cw')?.addEventListener('click', () => rotateOrbit(1));
    document.getElementById('btn-orbit-ccw')?.addEventListener('click', () => rotateOrbit(-1));
    document.getElementById('btn-orbit-reset')?.addEventListener('click', () => {
      state.tableViewOffset = 0;
      tableEvents.emit('perspective_rotated', { viewOffset: 0 });
      render();
    });
    document.getElementById('btn-char-inspect-close')?.addEventListener('click', () => { state.inspectedPlayerId = null; render(); });
    document.getElementById('btn-char-inspect-ok')?.addEventListener('click', () => { state.inspectedPlayerId = null; render(); });
    document.getElementById('char-inspect-bg')?.addEventListener('click', (e) => {
      if (e.target.id === 'char-inspect-bg') { state.inspectedPlayerId = null; render(); }
    });
    document.getElementById('btn-orbit-to-inspected')?.addEventListener('click', (e) => {
      const targetId = e.currentTarget.dataset.playerId;
      const gNow = state.room?.game;
      if (gNow && targetId) {
        const canonical = orderPlayersClockwise(gNow.players, state.room.youId, 0);
        const relIdx = canonical.findIndex((p) => p.id === targetId);
        if (relIdx >= 0) {
          state.tableViewOffset = relIdx;
          tableEvents.emit('perspective_rotated', { viewOffset: relIdx, targetId });
        }
      }
      state.inspectedPlayerId = null;
      render();
    });
    const setTableHeaderOpen = (open) => {
      state.tableHeaderOpen = Boolean(open);
      const dock = document.getElementById('tb-table-top-dock');
      const btn = document.getElementById('btn-table-header-toggle');
      const drawer = document.getElementById('tb-table-header-drawer');
      if (dock) dock.classList.toggle('is-open', state.tableHeaderOpen);
      if (btn) btn.setAttribute('aria-expanded', state.tableHeaderOpen ? 'true' : 'false');
      if (drawer) drawer.setAttribute('aria-hidden', state.tableHeaderOpen ? 'false' : 'true');
    };
    document.getElementById('btn-table-header-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      setTableHeaderOpen(!state.tableHeaderOpen);
    });
    document.getElementById('btn-table-header-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      setTableHeaderOpen(false);
    });
    document.getElementById('lb-table-oval')?.addEventListener('click', (e) => {
      if (state.tableHeaderOpen && !e.target.closest('#tb-table-top-dock')) setTableHeaderOpen(false);
      if (state.battleLogOpen && !e.target.closest('#btn-toggle-battle-log') && !e.target.closest('#lb-battle-log-popover')) {
        state.battleLogOpen = false;
        render();
      }
    });
    document.getElementById('btn-toggle-battle-log')?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.battleLogOpen = !state.battleLogOpen;
      render();
    });
    document.getElementById('lb-card-zoom-modal')?.addEventListener('click', () => {
      state.zoomedCard = null;
      render();
    });
    document.getElementById('lb-discard-pile')?.addEventListener('click', () => {
      const topDc = state.room?.game?.lastDiscard?.[0];
      if (topDc) {
        state.zoomedCard = topDc;
        render();
      }
    });
    document.querySelectorAll('.seat-eq-badge[data-eq-pid]').forEach((eqBtn) => {
      eqBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = eqBtn.dataset.eqPid;
        const eqUid = eqBtn.dataset.eqUid;
        const owner = state.room?.game?.players?.find((p) => p.id === pid);
        const eqCard = owner?.inPlay?.find((c) => (c.uid || c.id) === eqUid);
        if (eqCard) {
          state.zoomedCard = eqCard;
          render();
        }
      });
    });
    // Long-press (320ms on mobile) OR Right-Click on any Hand Card -> Card Zoom Inspector
    document.querySelectorAll('.hand-scroll .lb-card[data-card]').forEach((cardEl) => {
      const openZoom = () => {
        const uid = cardEl.dataset.card;
        const meNow = state.room?.game?.players?.find((p) => p.id === state.room?.youId);
        const found = meNow?.hand?.find((c) => c.uid === uid);
        if (found) {
          state.zoomedCard = found;
          render();
        }
      };
      cardEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openZoom();
      });
      let holdTimer = null;
      cardEl.addEventListener('touchstart', () => {
        holdTimer = setTimeout(openZoom, 320);
      }, { passive: true });
      const clearHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
      cardEl.addEventListener('touchend', clearHold, { passive: true });
      cardEl.addEventListener('touchmove', clearHold, { passive: true });
      cardEl.addEventListener('touchcancel', clearHold, { passive: true });
    });
    document.getElementById('btn-table-back')?.addEventListener('click', () => { state.tableHeaderOpen = false; state.tableMenuOpen = false; wsSend({ type: 'leave_room' }); });
    document.getElementById('lb-draw-deck')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      btn.classList.remove('is-shuffling');
      void btn.offsetWidth;
      btn.classList.add('is-shuffling');
      try { playHubFoley('card'); } catch {}
      const gg = state.room?.game;
      if (gg) notify(`Chồng rút còn ${gg.deckCount} lá · Chồng bỏ ${gg.discardCount || 0} lá`);
      setTimeout(() => btn.classList.remove('is-shuffling'), 880);
    });
    document.getElementById('btn-table-nav')?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.tableMenuOpen = !state.tableMenuOpen;
      render();
    });
    document.getElementById('btn-leave-room')?.addEventListener('click', () => { state.tableMenuOpen = false; wsSend({ type: 'leave_room' }); });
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
    const closeReveal = () => { state.showReveal = false; render(); };
    document.getElementById('btn-reveal-enter')?.addEventListener('click', (e) => { e.stopPropagation(); closeReveal(); });
    document.getElementById('reveal-modal')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-reveal-card]');
      if (card) {
        e.stopPropagation();
        const grid = document.getElementById('lb-reveal-grid');
        const wasZoomed = card.classList.contains('is-zoomed');
        grid?.querySelectorAll('[data-reveal-card]').forEach((el) => el.classList.remove('is-zoomed'));
        if (!wasZoomed) {
          card.classList.add('is-zoomed');
          grid?.classList.add('has-zoom');
          playHubFoley('card');
        } else {
          grid?.classList.remove('has-zoom');
        }
        return;
      }
      if (e.target.id === 'reveal-modal' || e.target.closest('.lb-reveal-kicker')) {
        closeReveal();
      }
    });
    const safeSend = (payload) => {
      if (state.isSubmitting) return;
      state.isSubmitting = true;
      wsSend(payload);
      setTimeout(() => { state.isSubmitting = false; }, 320);
    };
    document.getElementById('btn-win-leave')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
    document.querySelectorAll('[data-tp-uid]').forEach((b) => b.addEventListener('click', () => {
      playHubFoley('card');
      safeSend({ type: 'respond_attack', cardUid: b.dataset.tpUid });
    }));
    document.querySelectorAll('[data-carl-return-uid]').forEach((b) => b.addEventListener('click', () => {
      playHubFoley('card');
      safeSend({ type: 'choose_draw', choice: { returnUid: b.dataset.carlReturnUid } });
    }));
    document.querySelectorAll('[data-pedro-choice]').forEach((b) => b.addEventListener('click', () => {
      playHubFoley('card');
      safeSend({ type: 'choose_draw', choice: { fromDiscard: b.dataset.pedroChoice === 'discard' } });
    }));
    document.querySelectorAll('[data-jesse-target]').forEach((b) => b.addEventListener('click', () => {
      playHubFoley('card');
      safeSend({ type: 'choose_draw', choice: { targetId: b.dataset.jesseTarget } });
    }));
    document.getElementById('btn-jesse-from-deck')?.addEventListener('click', () => {
      playHubFoley('card');
      safeSend({ type: 'choose_draw', choice: { fromDeck: true } });
    });
    document.getElementById('btn-save-use-rum')?.addEventListener('click', () => {
      playHubFoley('chime');
      safeSend({ type: 'save_death', action: 'use_rum' });
    });
    document.getElementById('btn-save-use-sid')?.addEventListener('click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      if (!me || me.hand.length < 2) return;
      state.sidHealPick = true;
      state.sidHealChosen = [];
      render();
    });
    document.getElementById('btn-save-accept-death')?.addEventListener('click', () => {
      safeSend({ type: 'save_death', action: 'accept_death' });
    });
    document.getElementById('btn-sid-heal')?.addEventListener('click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      if (!me || me.hand.length < 2) return;
      state.sidHealPick = true;
      state.sidHealChosen = [];
      render();
    });
    document.getElementById('btn-sid-cancel')?.addEventListener('click', () => { state.sidHealPick = false; state.sidHealChosen = []; render(); });
    document.querySelectorAll('[data-sid-uid]').forEach((b) => b.addEventListener('click', () => {
      const uid = b.dataset.sidUid;
      const cur = new Set(state.sidHealChosen || []);
      if (cur.has(uid)) cur.delete(uid);
      else if (cur.size < 2) cur.add(uid);
      state.sidHealChosen = [...cur];
      render();
    }));
    document.getElementById('btn-sid-confirm')?.addEventListener('click', () => {
      const chosen = state.sidHealChosen || [];
      if (chosen.length !== 2) return;
      state.sidHealPick = false;
      state.sidHealChosen = [];
      state.selectedCardUid = null;
      playHubFoley('chime');
      safeSend({ type: 'use_sid_heal', uid1: chosen[0], uid2: chosen[1] });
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
      const handLimit = me?.character?.id === 'dc_hoarder_sean' ? 10 : (me?.hp || 0);
      if (me && me.hand.length > handLimit) {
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
      // Inline Multi-Select Discard Mode directly on Hand Cards!
      if (state.discardPick && g.turnPlayerId === state.room.youId && g.phase === 'play') {
        const me = g.players.find((p) => p.id === state.room.youId);
        const handLimit = me?.character?.id === 'dc_hoarder_sean' ? 10 : (me?.hp || 0);
        const need = Math.max(0, (me?.hand?.length || 0) - handLimit);
        const cur = new Set(state.discardChosen || []);
        if (cur.has(uid)) {
          cur.delete(uid);
        } else if (cur.size < need) {
          cur.add(uid);
        } else {
          notify(`Đã chọn đủ ${need} lá cần bỏ — bấm "Bỏ & Hết lượt" hoặc bỏ chọn 1 lá.`);
        }
        state.discardChosen = [...cur];
        render();
        return;
      }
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
      const g = state.room.game;
      const seatId = el.dataset.seat;
      const me = g.players.find((p) => p.id === state.room.youId);
      const sel = state.selectedCardUid ? me?.hand.find((c) => c.uid === state.selectedCardUid) : null;
      const canTargetNow = Boolean(
        sel &&
        g.phase === 'play' &&
        g.turnPlayerId === state.room.youId &&
        !state.room.isSpectator &&
        cardNeedsTargetUi(me, sel),
      );
      if (!canTargetNow) {
        state.inspectedPlayerId = seatId;
        tableEvents.emit('seat_inspected', { playerId: seatId });
        render();
        return;
      }
      const tp = g.players.find((p) => p.id === seatId);
      if (!tp) return;
      if (!el.classList.contains('targetable')) {
        return notify('Mục tiêu không hợp lệ hoặc ngoài tầm bắn!');
      }
      if ((sel.id === 'rustle' || sel.id === 'snatch') && (tp.inPlay?.length > 0 || tp.handCount > 0)) {
        state.pickTarget = { cardUid: state.selectedCardUid, targetId: tp.id };
        render();
        return;
      }
      playHubFoley('cannon');
      safeSend({ type: 'play_card', cardUid: state.selectedCardUid, targetId: seatId });
      state.selectedCardUid = null;
    }));
    return;
  }

  disconnectTableStage();

  const inWaitingRoom = Boolean(state.room && !state.room.game && !state.roomMinimized);
  const hasMinimizedRoom = Boolean(state.room && !state.room.game && state.roomMinimized);
  const returnRoomBanner = hasMinimizedRoom ? `
    <div class="tb-return-room-bar">
      <div class="tb-return-room-info">
        ${ICONS.anchor}
        <span>Đang ở phòng chờ</span>
        <span class="tb-return-room-code">${esc(state.room.roomCode)}</span>
        <small style="color:#a4bbd4">(${state.room.players?.length || 1}/${state.room.enabledExpansions?.includes('dodge_city') ? 8 : 7})</small>
      </div>
      <div class="tb-return-room-actions">
        <button type="button" class="tb-btn-emerald" id="btn-return-room">Quay lại phòng</button>
        <button type="button" class="tb-btn-crimson" id="btn-return-leave">Rời phòng</button>
      </div>
    </div>
  ` : '';
  const content = inWaitingRoom ? renderWaitingRoom() : `${returnRoomBanner}${state.nav === 'play' ? renderPlayHome() : renderSecondary()}`;
  syncGarlandDom(!inWaitingRoom);
  syncToastDom();
  appEl.innerHTML = `
    <div class="hub-layout ${inWaitingRoom ? 'in-pirate-lobby' : ''} ${!inWaitingRoom && state.nav === 'play' ? 'tb-hide-floating-world' : ''}">
      ${inWaitingRoom ? '' : renderRail()}
      <main class="main-stage ${inWaitingRoom ? 'pirate-stage' : ''}">${content}</main>
    </div>
    ${inWaitingRoom ? '' : renderWorldDock()}
    ${inWaitingRoom ? '' : renderMobileBottomNav()}
    ${state.incomingRoomInvite ? `
      <div class="tb-room-invite-toast">
        <span>⚓ <b>${esc(state.incomingRoomInvite.fromName)}</b> mời bạn vào bàn <b>${esc(state.incomingRoomInvite.roomCode)}</b></span>
        <div style="display:flex;gap:6px">
          <button type="button" class="tb-btn-emerald" style="padding:2px 10px;font-size:11.5px" id="btn-accept-room-invite">Vào ngay</button>
          <button type="button" class="tb-btn-crimson" style="padding:2px 9px;font-size:11.5px" id="btn-dismiss-room-invite">Đóng</button>
        </div>
      </div>
    ` : ''}
    ${renderDockPopovers()}
    ${renderLobbyDrawer()}
    ${renderSettingsModal()}
    ${renderCreateTableModal()}
    ${renderInviteFriendsModal()}
    ${renderAuthPromptModal()}
  `;
  if (!_tbViewChanged && prevScrollY > 0) {
    window.scrollTo(0, prevScrollY);
  }
  document.getElementById('btn-auth-close')?.addEventListener('click', () => { state.authPromptOpen = false; state.pendingAuthAction = null; render(); });
  document.getElementById('btn-accept-room-invite')?.addEventListener('click', () => {
    const code = state.incomingRoomInvite?.roomCode;
    state.incomingRoomInvite = null;
    if (code) {
      state.roomMinimized = false;
      wsSend({ type: 'join_room', code, userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName, avatarId: state.account.profile.avatarId });
    }
    render();
  });
  document.getElementById('btn-dismiss-room-invite')?.addEventListener('click', () => { state.incomingRoomInvite = null; render(); });
  document.querySelectorAll('[data-open-invite-friends]').forEach((b) => b.addEventListener('click', async () => {
    state.inviteFriendsModalOpen = true;
    state.inviteFriendsTab = 'friends';
    if (!isEphemeralGuest()) {
      const fRes = await api('/api/friends').catch(() => null);
      if (fRes?.ok) state.friends = { friends: fRes.friends || [], incoming: fRes.incoming || [], outgoing: fRes.outgoing || [] };
    }
    render();
  }));
  document.getElementById('btn-invite-friends-x')?.addEventListener('click', () => { state.inviteFriendsModalOpen = false; render(); });
  document.getElementById('invite-friends-bg')?.addEventListener('click', (e) => { if (e.target.id === 'invite-friends-bg') { state.inviteFriendsModalOpen = false; render(); } });
  document.getElementById('btn-invite-open-login')?.addEventListener('click', () => { state.inviteFriendsModalOpen = false; openAuthPrompt(); });
  document.getElementById('btn-empty-add-friend')?.addEventListener('click', async () => {
    state.inviteFriendsTab = 'add';
    const res = await api('/api/friends/search?q=').catch(() => null);
    if (res?.ok) state.inviteSearchResults = res.users || [];
    render();
    document.getElementById('invite-friend-input')?.focus();
  });
  document.querySelectorAll('[data-invtab]').forEach((b) => b.addEventListener('click', async () => {
    state.inviteFriendsTab = b.dataset.invtab;
    if (state.inviteFriendsTab === 'add' && !isEphemeralGuest()) {
      const res = await api(`/api/friends/search?q=${encodeURIComponent(state.inviteSearchQuery || '')}`).catch(() => null);
      if (res?.ok) state.inviteSearchResults = res.users || [];
    }
    render();
  }));
  document.getElementById('invite-friend-input')?.addEventListener('input', async (e) => {
    state.inviteSearchQuery = e.target.value;
    const res = await api(`/api/friends/search?q=${encodeURIComponent(state.inviteSearchQuery || '')}`).catch(() => null);
    if (res?.ok) {
      state.inviteSearchResults = res.users || [];
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('invite-friend-input');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    }
  });
  document.getElementById('invite-friend-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = (document.getElementById('invite-friend-input')?.value || '').trim();
    if (!q) return notify('Nhập @username người muốn kết bạn.');
    const res = await api('/api/friends/request', { method: 'POST', body: JSON.stringify({ username: q }) });
    if (res.error) return notify(res.error);
    notify(`Đã gửi lời mời kết bạn tới @${q.replace(/^@/, '')}!`);
    state.inviteSearchQuery = '';
    const fRes = await api('/api/friends').catch(() => null);
    if (fRes?.ok) state.friends = { friends: fRes.friends || [], incoming: fRes.incoming || [], outgoing: fRes.outgoing || [] };
    const sRes = await api('/api/friends/search?q=').catch(() => null);
    if (sRes?.ok) state.inviteSearchResults = sRes.users || [];
    render();
  });
  document.querySelectorAll('[data-quick-add-friend]').forEach((b) => b.addEventListener('click', async () => {
    const uname = b.dataset.quickAddFriend;
    const res = await api('/api/friends/request', { method: 'POST', body: JSON.stringify({ username: uname }) });
    if (res.error) return notify(res.error);
    notify(`Đã gửi lời mời kết bạn tới @${uname}!`);
    const fRes = await api('/api/friends').catch(() => null);
    if (fRes?.ok) state.friends = { friends: fRes.friends || [], incoming: fRes.incoming || [], outgoing: fRes.outgoing || [] };
    const sRes = await api(`/api/friends/search?q=${encodeURIComponent(state.inviteSearchQuery || '')}`).catch(() => null);
    if (sRes?.ok) state.inviteSearchResults = sRes.users || [];
    render();
  }));
  document.querySelectorAll('[data-invite-friend]').forEach((b) => b.addEventListener('click', async () => {
    const targetUserId = b.dataset.inviteFriend;
    const name = b.dataset.inviteName || 'bạn bè';
    const roomCode = state.room?.roomCode;
    if (!roomCode) return;
    const res = await api('/api/rooms/invite', { method: 'POST', body: JSON.stringify({ targetUserId, roomCode }) });
    if (res.error) return notify(res.error);
    notify(`Đã gửi lời mời vào bàn ${roomCode} tới ${name}!`);
  }));
  document.querySelectorAll('[data-inv-accept]').forEach((b) => b.addEventListener('click', async () => {
    await api('/api/friends/respond', { method: 'POST', body: JSON.stringify({ requestId: b.dataset.invAccept, accept: true }) });
    const fRes = await api('/api/friends').catch(() => null);
    if (fRes?.ok) state.friends = { friends: fRes.friends || [], incoming: fRes.incoming || [], outgoing: fRes.outgoing || [] };
    notify('Đã chấp nhận lời mời kết bạn!');
    render();
  }));
  document.querySelectorAll('[data-inv-decline]').forEach((b) => b.addEventListener('click', async () => {
    await api('/api/friends/respond', { method: 'POST', body: JSON.stringify({ requestId: b.dataset.invDecline, accept: false }) });
    const fRes = await api('/api/friends').catch(() => null);
    if (fRes?.ok) state.friends = { friends: fRes.friends || [], incoming: fRes.incoming || [], outgoing: fRes.outgoing || [] };
    notify('Đã từ chối lời mời kết bạn.');
    render();
  }));
  document.getElementById('btn-invite-copy-code')?.addEventListener('click', () => {
    if (state.room?.roomCode) {
      navigator.clipboard?.writeText(state.room.roomCode);
      notify(`Đã sao chép mã ${state.room.roomCode}`);
    }
  });
  document.getElementById('btn-auth-later')?.addEventListener('click', () => { state.authPromptOpen = false; state.pendingAuthAction = null; render(); });
  document.getElementById('auth-prompt-bg')?.addEventListener('click', (e) => { if (e.target.id === 'auth-prompt-bg') { state.authPromptOpen = false; state.pendingAuthAction = null; render(); } });
  document.getElementById('btn-guest')?.addEventListener('click', loginGuest);
  if (state.authPromptOpen) mountGoogleSignInButton();

  document.getElementById('btn-mobile-nav')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); });
  document.getElementById('btn-mobile-nav-top')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); });
  document.getElementById('btn-hero-guide')?.addEventListener('click', () => { state.nav = 'guide'; state.guideGameId = 'loan_bien'; render(); });
  document.getElementById('btn-mobile-world-chat')?.addEventListener('click', () => { state.worldOpen = !state.worldOpen; render(); });
  document.querySelectorAll('[data-shop-game]').forEach((b) => b.addEventListener('click', () => {
    state.shopGame = b.dataset.shopGame;
    refreshHubData();
  }));
  document.querySelectorAll('[data-equip-skin]').forEach((b) => b.addEventListener('click', async () => {
    if (isEphemeralGuest()) return openAuthPrompt();
    const res = await api('/api/shop/equip', {
      method: 'POST',
      body: JSON.stringify({ gameId: state.shopGame, slot: b.dataset.equipSlot, skinId: b.dataset.equipSkin }),
    });
    if (res.ok) {
      notify('Đã trang bị skin thành công!');
      refreshHubData();
    } else {
      notify(res.error || 'Không thể trang bị skin.');
    }
  }));
  document.getElementById('btn-mobile-nav-close')?.addEventListener('click', () => { state.mobileNavOpen = false; render(); });
  document.getElementById('mobile-nav-backdrop')?.addEventListener('click', () => { state.mobileNavOpen = false; render(); });
  document.getElementById('rail-home')?.addEventListener('click', () => {
    state.nav = 'play';
    if (state.room && !state.room.game) state.roomMinimized = true;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
  });
  document.getElementById('btn-return-room')?.addEventListener('click', () => {
    state.roomMinimized = false;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
  });
  document.getElementById('btn-return-leave')?.addEventListener('click', () => {
    state.roomMinimized = false;
    wsSend({ type: 'leave_room' });
  });
  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
    state.nav = b.dataset.nav;
    if (state.room && !state.room.game) state.roomMinimized = true;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    refreshHubData();
  }));
  document.querySelectorAll('[data-dock]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = b.dataset.dock;
    state.dockPanel = state.dockPanel === next ? null : next;
    state.mobileNavOpen = false;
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
  document.getElementById('btn-shop-back-play')?.addEventListener('click', () => { state.nav = 'play'; openCreateModal(false); });
  document.getElementById('set-locale')?.addEventListener('change', (e) => {
    setLocale(e.target.value);
    notify(e.target.value === 'en' ? 'Switched language to English (Preview)' : 'Đã chuyển ngôn ngữ sang Tiếng Việt');
    render();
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
  document.querySelectorAll('[data-set-fps]').forEach((btn) => btn.addEventListener('click', () => {
    const fps = Number(btn.dataset.setFps);
    if (![60, 90, 120].includes(fps)) return;
    state.targetFps = fps;
    localStorage.setItem('tb_target_fps', String(fps));
    document.documentElement.dataset.fps = String(fps);
    persistUiSetting({ targetFps: fps });
    playHubFoley('card');
    notify(`Đã đặt mục tiêu khung hình: ${fps} FPS`);
    render();
  }));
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

  const createRoom = (isPrivate, autoBots = 0, enabledExpansions = ['base']) => {
    const run = () => {
      state.pendingAutoBots = Math.max(0, Number(autoBots) || 0);
      state.roomMinimized = false;
      wsSend({
        type: 'create_room', gameId: 'loan_bien', isPrivate,
        enabledExpansions: Array.isArray(enabledExpansions) && enabledExpansions.length ? enabledExpansions : ['base'],
        userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName,
        avatarId: state.account.profile.avatarId,
      });
    };
    if (isEphemeralGuest()) return openAuthPrompt(run);
    run();
  };
  const openCreateModal = (isPrivate = false) => {
    state.createCfg = {
      ...state.createCfg,
      isPrivate,
      enabledExpansions: Array.isArray(state.createCfg.enabledExpansions) && state.createCfg.enabledExpansions.length
        ? state.createCfg.enabledExpansions
        : ['base'],
    };
    state.createModalOpen = true;
    render();
  };
  const runQuickPlay = () => {
    const openWaiting = state.liveRooms.find((rm) => rm.status === 'waiting' && !rm.isPrivate && rm.playerCount < rm.maxPlayers);
    if (openWaiting) {
      const joinOpen = () => wsSend({
        type: 'join_room',
        code: openWaiting.code,
        userId: state.account.user.id,
        username: state.account.user.username,
        name: state.account.profile.displayName,
        avatarId: state.account.profile.avatarId,
      });
      if (isEphemeralGuest()) return openAuthPrompt(joinOpen);
      return joinOpen();
    }
    createRoom(false, 0, ['base']);
  };
  document.getElementById('btn-quick-play')?.addEventListener('click', runQuickPlay);
  document.getElementById('btn-quick-private')?.addEventListener('click', () => openCreateModal(true));
  const bindBannerControls = (root = document) => {
    const goBanner = (delta) => {
      const { slides } = getHubBannerSlides();
      const len = slides.length || 1;
      state.hubBannerIdx = (((state.hubBannerIdx || 0) + delta) % len + len) % len;
      patchHubBannerInDom();
      startHubBannerAutoPlay();
    };
    root.querySelectorAll('[data-banner-dot]').forEach((b) => b.addEventListener('click', () => {
      state.hubBannerIdx = Number(b.dataset.bannerDot) || 0;
      patchHubBannerInDom();
      startHubBannerAutoPlay();
    }));
    const shell = root.querySelector('.tb-hero-cabinet-shell');
    if (shell) {
      shell.addEventListener('mouseenter', () => { _hubBannerPaused = true; shell.classList.add('is-paused'); });
      shell.addEventListener('mouseleave', () => { _hubBannerPaused = false; shell.classList.remove('is-paused'); });
      let swipeX = 0;
      shell.addEventListener('touchstart', (e) => { swipeX = e.touches?.[0]?.clientX || 0; }, { passive: true });
      shell.addEventListener('touchend', (e) => {
        if (!swipeX) return;
        const dx = (e.changedTouches?.[0]?.clientX || 0) - swipeX;
        swipeX = 0;
        if (Math.abs(dx) > 48) goBanner(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    root.querySelectorAll('[data-banner-action]').forEach((b) => b.addEventListener('click', () => {
      const act = b.dataset.bannerAction || '';
      if (act === 'create_public') return openCreateModal(false);
      if (act === 'create_private') return openCreateModal(true);
      if (act === 'quick_play') return runQuickPlay();
      if (act.startsWith('open_url:')) {
        const targetUrl = act.slice('open_url:'.length);
        if (/^https?:\/\//i.test(targetUrl)) window.open(targetUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      if (act.startsWith('open_game:')) {
        const targetGame = act.split(':')[1] || 'loan_bien';
        return openGameWithTransition(targetGame, b);
      }
      if (act === 'open_guide' || act.startsWith('open_guide:')) {
        state.nav = 'guide';
        state.guideGameId = act.includes(':') ? (act.split(':')[1] || 'loan_bien') : 'loan_bien';
        return render();
      }
      if (act === 'open_rank') { state.nav = 'rank'; return refreshHubData(); }
      if (act === 'open_shop') { state.nav = 'shop'; return refreshHubData(); }
      if (act === 'open_profile') { state.nav = 'profile'; return refreshHubData(); }
    }));
  };
  _hubBannerHandlers = bindBannerControls;
  bindBannerControls(document.getElementById('tb-hub-banner-wrap') || document);

  document.getElementById('btn-create-public')?.addEventListener('click', () => openCreateModal(false));
  document.getElementById('btn-mobile-create')?.addEventListener('click', () => openCreateModal(false));
  document.getElementById('btn-create-private')?.addEventListener('click', () => openCreateModal(true));
  document.getElementById('btn-empty-create')?.addEventListener('click', () => openCreateModal(false));
  document.getElementById('btn-game-create-room')?.addEventListener('click', () => openCreateModal(false));
  document.getElementById('btn-game-empty-create')?.addEventListener('click', () => openCreateModal(false));
  document.getElementById('btn-game-back-hub')?.addEventListener('click', () => { state.nav = 'play'; state.activeGameId = null; render(); });
  document.getElementById('btn-game-open-guide')?.addEventListener('click', () => { state.nav = 'guide'; state.guideGameId = state.activeGameId || 'loan_bien'; render(); });
  document.getElementById('btn-game-open-shop')?.addEventListener('click', (e) => {
    state.shopGame = e.currentTarget.dataset.targetShop || 'loan-bien';
    state.nav = 'shop';
    refreshHubData();
  });
  document.querySelectorAll('[data-open-game-shop]').forEach((b) => b.addEventListener('click', () => {
    state.shopGame = b.dataset.openGameShop || 'loan-bien';
    state.nav = 'shop';
    refreshHubData();
  }));
  document.getElementById('btn-masoi-phase-toggle')?.addEventListener('click', () => {
    state.maSoiPreviewPhase = state.maSoiPreviewPhase === 'day' ? 'night' : 'day';
    render();
  });

  // 60fps Damped Spring 3D Hover Tilt & Specular Foil Sheen on physical collectible game boxes
  attachSmoothBoxMotion(appEl);

  // Smooth Mouse Drag-to-Scroll (Desktop) + Unblocked Inertial Swipe (Mobile) on Shelves & Category Pills
  ['shelf-tier1', 'shelf-tier2', 'tb-cat-pills'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    let isDown = false;
    let startX = 0;
    let startLeft = 0;
    let dragged = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      isDown = true;
      dragged = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    });
    const onMove = (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) > 5) {
        dragged = true;
        el.classList.add('is-dragging');
      }
      if (dragged) {
        el.scrollLeft = startLeft - dx;
      }
    };
    const onUp = () => {
      if (!isDown) return;
      isDown = false;
      if (dragged) {
        setTimeout(() => el.classList.remove('is-dragging'), 40);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    el.addEventListener('click', (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    }, true);
  });

  // Cinematic Portal Transition when clicking any game box or mini-game card
  document.querySelectorAll('[data-open-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameWithTransition(btn.dataset.openGame, btn));
  });
  document.querySelectorAll('[data-launch-game]').forEach((b) => b.addEventListener('click', () => openCreateModal(false)));
  document.getElementById('btn-create-modal-x')?.addEventListener('click', () => { state.createModalOpen = false; render(); });
  document.getElementById('create-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'create-modal-bg') { state.createModalOpen = false; render(); } });
  // Zero-Lag In-Place DOM Patcher for Create Table Modal (60fps buoyant gold sliding pill, zero flicker!)
  const patchCreateModalUi = () => {
    const cfg = state.createCfg;
    const selExps = Array.isArray(cfg.enabledExpansions) && cfg.enabledExpansions.length ? cfg.enabledExpansions : ['base'];
    const optionalExps = (state.expansions || []).filter((ex) => !ex.required && ex.id !== 'base');
    const optionalTotal = optionalExps.length;
    const extraCount = selExps.filter((id) => id !== 'base').length;
    const hasDodge = selExps.includes('dodge_city');

    const capBadge = document.getElementById('tb-create-cap-badge');
    if (capBadge) {
      capBadge.classList.toggle('is-expanded', hasDodge);
      capBadge.textContent = hasDodge ? 'Sảnh 8 ghế (+1 · Cảng Bạc)' : 'Sảnh 7 ghế · Bộ gốc';
    }

    const privHint = document.getElementById('tb-priv-hint');
    if (privHint) privHint.textContent = cfg.isPrivate ? 'Chỉ vào bằng mã 6 ký tự' : 'Hiển thị trên Sảnh Tụ Bàn';

    const privTrack = document.getElementById('tb-priv-track');
    if (privTrack) {
      privTrack.style.setProperty('--idx', cfg.isPrivate ? '1' : '0');
      privTrack.querySelectorAll('[data-pick-priv]').forEach((el) => {
        el.classList.toggle('active', (el.dataset.pickPriv === '1') === Boolean(cfg.isPrivate));
      });
    }

    const sumEl = document.getElementById('tb-create-exp-summary');
    if (sumEl) sumEl.textContent = extraCount > 0 ? `Gốc + ${extraCount} mở rộng` : 'Chuẩn gốc (80 lá)';
    document.getElementById('btn-create-exp-base')?.classList.toggle('active', extraCount === 0);
    const allBtn = document.getElementById('btn-create-exp-all');
    if (allBtn) {
      const allOn = optionalTotal > 0 && extraCount === optionalTotal;
      allBtn.classList.toggle('active', allOn);
      allBtn.textContent = allOn ? '✓ Đã chọn tất cả' : `Bật tất cả (${optionalTotal})`;
    }
    const listEl = document.getElementById('tb-create-exp-list');
    if (listEl) {
      listEl.querySelectorAll('[data-create-exp]').forEach((card) => {
        const eid = card.dataset.createExp;
        const on = selExps.includes(eid);
        card.classList.toggle('active', on);
        const chk = card.querySelector('.tb-exp-card-check');
        if (chk) chk.textContent = on ? '✓' : '+';
      });
    }
    const detailEl = document.getElementById('tb-create-exp-detail');
    if (detailEl) {
      const focusId = cfg.focusedExpId || selExps.find((id) => id !== 'base') || 'base';
      const ex = (state.expansions || []).find((x) => x.id === focusId) || {
        nameVi: 'Loạn Biển (Bộ gốc)',
        descriptionVi: 'Bộ bài gốc hải chiến: 4 vai trò ẩn, 16 thuyền trưởng và 80 lá bài chuẩn BANG!.',
      };
      detailEl.innerHTML = `<strong>${esc(ex.nameVi)}:</strong> <span>${esc(ex.descriptionVi || '')}</span>`;
    }
  };

  document.querySelectorAll('[data-pick-priv]').forEach((b) => b.addEventListener('click', () => {
    state.createCfg.isPrivate = b.dataset.pickPriv === '1';
    patchCreateModalUi();
  }));
  document.getElementById('btn-create-exp-base')?.addEventListener('click', () => {
    state.createCfg.enabledExpansions = ['base'];
    state.createCfg.focusedExpId = 'base';
    patchCreateModalUi();
  });
  document.getElementById('btn-create-exp-all')?.addEventListener('click', () => {
    const optionalExps = (state.expansions || []).filter((ex) => !ex.required && ex.id !== 'base');
    const curExtra = (state.createCfg.enabledExpansions || ['base']).filter((id) => id !== 'base').length;
    if (curExtra === optionalExps.length) {
      state.createCfg.enabledExpansions = ['base'];
      state.createCfg.focusedExpId = 'base';
    } else {
      state.createCfg.enabledExpansions = ['base', ...optionalExps.map((e) => e.id)];
      state.createCfg.focusedExpId = 'dodge_city';
    }
    patchCreateModalUi();
  });
  document.querySelectorAll('[data-create-exp]').forEach((card) => card.addEventListener('click', () => {
    const eid = card.dataset.createExp;
    const set = new Set(Array.isArray(state.createCfg.enabledExpansions) ? state.createCfg.enabledExpansions : ['base']);
    set.add('base');
    if (set.has(eid)) set.delete(eid);
    else set.add(eid);
    state.createCfg.enabledExpansions = [...set];
    state.createCfg.focusedExpId = eid;
    patchCreateModalUi();
  }));
  document.getElementById('btn-confirm-create-table')?.addEventListener('click', () => {
    const cfg = state.createCfg;
    state.createModalOpen = false;
    createRoom(cfg.isPrivate, 0, cfg.enabledExpansions || ['base']);
  });
  const doJoinByInput = (inputId) => {
    const code = (document.getElementById(inputId)?.value || '').trim().toUpperCase();
    if (!code) return notify('Nhập mã phòng 6 ký tự.');
    const run = () => wsSend({ type: 'join_room', code, userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName, avatarId: state.account.profile.avatarId });
    if (isEphemeralGuest()) return openAuthPrompt(run);
    run();
  };
  document.getElementById('btn-join-code')?.addEventListener('click', () => doJoinByInput('join-code-input'));
  document.getElementById('btn-join-code-m')?.addEventListener('click', () => doJoinByInput('join-code-input-m'));
  document.getElementById('hub-world-chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('hub-world-chat-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    if (isEphemeralGuest()) return openAuthPrompt();
    await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text }) });
    input.value = '';
    await refreshHubData();
  });
  document.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => {
    const code = b.dataset.join;
    const run = () => wsSend({ type: 'join_room', code, userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName, avatarId: state.account.profile.avatarId });
    if (isEphemeralGuest()) return openAuthPrompt(run);
    run();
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
    if (state.lobbyChatOpen) {
      requestAnimationFrame(() => {
        document.getElementById('tb-wr-chat-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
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
    const target = b.dataset.drawerNav || 'play';
    state.lobbyDrawerOpen = false;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    state.nav = target;
    if (state.room && !state.room.game) {
      state.roomMinimized = true;
    }
    refreshHubData();
  }));
  document.getElementById('btn-lobby-home')?.addEventListener('click', () => {
    state.lobbyDrawerOpen = false;
    state.dockPanel = null;
    state.nav = 'play';
    if (state.room && !state.room.game) {
      state.roomMinimized = true;
      return refreshHubData();
    }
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
  document.querySelectorAll('[data-gcard-filter]').forEach((b) => b.addEventListener('click', () => {
    state.guideCardFilter = b.dataset.gcardFilter;
    render();
  }));
  document.querySelectorAll('[data-guide-zoom-type]').forEach((b) => b.addEventListener('click', () => {
    state.guideZoomItem = { type: b.dataset.guideZoomType, id: b.dataset.guideZoomId };
    render();
  }));
  document.getElementById('btn-lbg-zoom-close')?.addEventListener('click', () => { state.guideZoomItem = null; render(); });
  document.getElementById('lbg-zoom-bg')?.addEventListener('click', (e) => {
    if (e.target.id === 'lbg-zoom-bg') { state.guideZoomItem = null; render(); }
  });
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
  document.querySelectorAll('[data-inspect-room-player]').forEach((b) => b.addEventListener('click', () => {
    state.inspectedRoomPlayerId = b.dataset.inspectRoomPlayer;
    render();
  }));
  document.getElementById('btn-room-player-close')?.addEventListener('click', () => { state.inspectedRoomPlayerId = null; render(); });
  document.getElementById('btn-room-player-ok')?.addEventListener('click', () => { state.inspectedRoomPlayerId = null; render(); });
  document.getElementById('room-player-modal-bg')?.addEventListener('click', (e) => {
    if (e.target.id === 'room-player-modal-bg') { state.inspectedRoomPlayerId = null; render(); }
  });
  document.querySelectorAll('[data-room-poke]').forEach((b) => b.addEventListener('click', () => {
    const actionId = b.dataset.roomPoke;
    const targetId = b.dataset.pokeTarget;
    state.inspectedRoomPlayerId = null;
    wsSend({ type: 'room_interact', targetId, actionId });
    render();
  }));
  document.getElementById('btn-pcm-add-friend')?.addEventListener('click', async (e) => {
    const uname = e.currentTarget.dataset.addUname;
    if (!uname) return;
    const res = await api('/api/friends/request', { method: 'POST', body: JSON.stringify({ username: uname }) });
    if (res.ok) notify(`Đã gửi lời mời kết bạn tới @${uname}!`);
    else notify(res.error || 'Không gửi được lời mời kết bạn.');
  });
  document.getElementById('btn-pcm-kick')?.addEventListener('click', (e) => {
    const tid = e.currentTarget.dataset.kickId;
    state.inspectedRoomPlayerId = null;
    if (tid) wsSend({ type: 'kick_player', targetId: tid });
    render();
  });
  document.getElementById('btn-pcm-edit-own')?.addEventListener('click', () => {
    state.inspectedRoomPlayerId = null;
    state.roomMinimized = true;
    state.nav = 'profile';
    state.profEditOpen = true;
    refreshHubData();
  });
  document.querySelectorAll('[data-frame-pick]').forEach((el) => el.addEventListener('click', async () => {
    const frameId = el.dataset.framePick;
    if (isEphemeralGuest()) {
      if (state.account?.profile) state.account.profile.frameId = frameId;
      notify('Đã xem trước khung vuông 2D!');
      return render();
    }
    const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify({ frameId }) });
    if (res.ok) { state.account = res.account; notify('Đã đổi khung avatar 2D!'); render(); }
    else notify(res.error || 'Không thể đổi khung này.');
  }));
  document.querySelectorAll('[data-np-pick]').forEach((el) => el.addEventListener('click', async () => {
    const nameplateId = el.dataset.npPick;
    if (isEphemeralGuest()) {
      if (state.account?.profile) state.account.profile.nameplateId = nameplateId;
      notify('Đã xem trước khung biển tên!');
      return render();
    }
    const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify({ nameplateId }) });
    if (res.ok) { state.account = res.account; notify('Đã đổi khung biển tên phòng chờ!'); render(); }
    else notify(res.error || 'Không thể đổi khung biển tên.');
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

      const TARGET = 384;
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

      // Step down quality if still > 120 KB (Retina 3x crisp WebP)
      let q = 0.88;
      let dataUrl = canvas.toDataURL('image/webp', q);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }
      const b64Bytes = (u) => Math.round((u.split(',')[1]?.length || 0) * 0.75);
      while (b64Bytes(dataUrl) > 120 * 1024 && q > 0.5) {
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

function detectPerfTier() {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const mem = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  const isSmall = Math.min(window.innerWidth, window.innerHeight) <= 768;
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

  let tier = 'high';
  if (reduced) tier = 'eco';
  else if ((mem > 0 && mem <= 2) || (cores > 0 && cores <= 4 && isSmall)) tier = 'eco';
  else if (isSmall || isTouch || (mem > 0 && mem <= 4)) tier = 'balanced';

  document.documentElement.dataset.perf = tier;
  document.documentElement.dataset.device = isSmall ? 'mobile' : 'desktop';
  return { tier, reduced, isSmall };
}

function bakeSnowSprites() {
  const make = (size, drawFn) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    drawFn(g, size / 2, size / 2);
    return c;
  };
  const drawBokeh = (g, cx, cy, warm) => {
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, cx);
    if (warm) {
      grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
      grad.addColorStop(0.45, 'rgba(235, 246, 255, 0.48)');
      grad.addColorStop(1, 'rgba(210, 238, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(244, 251, 255, 1)');
      grad.addColorStop(0.45, 'rgba(205, 236, 255, 0.45)');
      grad.addColorStop(1, 'rgba(180, 224, 255, 0)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, cx * 2, cy * 2);
  };
  const drawCrystalSprite = (g, cx, cy, warm) => {
    const r = cx - 2;
    g.translate(cx, cy);
    g.strokeStyle = warm ? 'rgba(255, 248, 224, 1)' : 'rgba(224, 245, 255, 1)';
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-r, 0); g.lineTo(r, 0);
      const b = r * 0.56, tip = r * 0.28;
      g.moveTo(b, 0); g.lineTo(b + tip, -tip);
      g.moveTo(b, 0); g.lineTo(b + tip, tip);
      g.moveTo(-b, 0); g.lineTo(-b - tip, -tip);
      g.moveTo(-b, 0); g.lineTo(-b - tip, tip);
      g.stroke();
      g.rotate(Math.PI / 3);
    }
  };
  return {
    dotCool: make(16, (g, cx, cy) => { g.fillStyle = 'rgba(232,247,255,1)'; g.beginPath(); g.arc(cx, cy, cx - 1, 0, Math.PI * 2); g.fill(); }),
    dotWarm: make(16, (g, cx, cy) => { g.fillStyle = 'rgba(255,248,226,1)'; g.beginPath(); g.arc(cx, cy, cx - 1, 0, Math.PI * 2); g.fill(); }),
    bokehCool: make(32, (g, cx, cy) => drawBokeh(g, cx, cy, false)),
    bokehWarm: make(32, (g, cx, cy) => drawBokeh(g, cx, cy, true)),
    crystalCool: make(32, (g, cx, cy) => drawCrystalSprite(g, cx, cy, false)),
    crystalWarm: make(32, (g, cx, cy) => drawCrystalSprite(g, cx, cy, true)),
  };
}

function startSnowfall() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  const perf = detectPerfTier();
  document.documentElement.dataset.perf = perf.tier;
  document.documentElement.dataset.fps = String(state.targetFps || 60);
  // One-shot lightweight display refresh rate probe (12 frames, zero ongoing cost)
  (() => {
    let frames = 0, t0 = 0;
    const probe = (ts) => {
      if (!t0) t0 = ts;
      frames++;
      if (frames < 14) {
        requestAnimationFrame(probe);
      } else {
        const hz = Math.round((frames - 1) * 1000 / Math.max(1, ts - t0));
        state.detectedHz = hz >= 105 ? 120 : hz >= 78 ? 90 : 60;
      }
    };
    requestAnimationFrame(probe);
  })();
  const sprites = bakeSnowSprites();

  let w = 0, h = 0, dpr = 1;
  const dprCap = perf.tier === 'eco' ? 1 : perf.tier === 'balanced' ? 1.25 : 1.75;
  const syncViewport = () => {
    dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    w = window.visualViewport?.width || window.innerWidth;
    h = window.visualViewport?.height || window.innerHeight;
    document.documentElement.style.setProperty('--app-dvh', `${h * 0.01}px`);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  syncViewport();
  window.addEventListener('resize', syncViewport, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(syncViewport, 120), { passive: true });

  let targetWind = 0, wind = 0;
  if (!perf.isSmall) {
    window.addEventListener('pointermove', (e) => {
      targetWind = ((e.clientX / Math.max(w, 1)) - 0.5) * 1.1;
    }, { passive: true });
  }

  const makeFlake = (scatterY = true) => {
    const roll = Math.random();
    const layer = roll < 0.54 ? 0 : roll < 0.87 ? 1 : 2;
    const isCrystal = layer === 1 && perf.tier !== 'eco' && Math.random() < 0.34;
    const scaleBase = Math.min(1.15, Math.max(0.75, w / 420));
    const r = (layer === 0
      ? 1.1 + Math.random() * 1.4
      : layer === 1
        ? (isCrystal ? 3.8 + Math.random() * 2.4 : 2.1 + Math.random() * 1.6)
        : 4.5 + Math.random() * 3.8) * (perf.isSmall ? Math.min(1, scaleBase) : 1);
    return {
      layer,
      isCrystal,
      x: Math.random() * w,
      y: scatterY ? Math.random() * h : -r * 2 - Math.random() * 36,
      r,
      vy: layer === 0 ? 0.25 + Math.random() * 0.35 : layer === 1 ? 0.55 + Math.random() * 0.55 : 0.92 + Math.random() * 0.65,
      swayAmp: layer === 0 ? 0.16 + Math.random() * 0.2 : layer === 1 ? 0.32 + Math.random() * 0.32 : 0.5 + Math.random() * 0.45,
      swayFreq: 0.45 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.016,
      baseAlpha: layer === 0 ? 0.22 + Math.random() * 0.26 : layer === 1 ? 0.5 + Math.random() * 0.35 : 0.24 + Math.random() * 0.22,
      twinkleSpeed: 0.95 + Math.random() * 1.6,
      warm: Math.random() < 0.2,
    };
  };

  // Adaptive particle budget per device tier (fluid area scaling, zero jank on budget phones)
  const baseCount = perf.tier === 'eco'
    ? (perf.reduced ? 0 : Math.min(20, Math.max(10, Math.floor((w * h) / 36000))))
    : perf.tier === 'balanced'
      ? Math.min(36, Math.max(20, Math.floor((w * h) / 22000)))
      : Math.min(92, Math.max(48, Math.floor((w * h) / 16000)));
  let activeCount = baseCount;
  const flakes = Array.from({ length: baseCount }, () => makeFlake(true));

  // Battery & VRAM saver: shrink canvas to 1x1 when paused in-match; honor user 60/90/120 FPS target in lobby
  let slowFrames = 0;
  let last = performance.now();
  let lastDraw = 0;
  let t = 0;
  let wasCleared = false;
  let rafId = 0;
  const getMinFrameGap = () => {
    const fps = state.targetFps || 60;
    if (fps >= 120) return 0;     // Uncapped native 120Hz+
    if (fps >= 90) return 10.6;   // 90 FPS target
    return 15.8;                  // Minimum 60 FPS floor
  };

  const tick = (now) => {
    rafId = 0;
    if (document.hidden) return;

    if (!state.snowEnabled || state.room?.game || activeCount === 0) {
      if (!wasCleared) {
        ctx.clearRect(0, 0, w, h);
        // Free GPU canvas VRAM completely while inside an active match!
        canvas.width = 1;
        canvas.height = 1;
        wasCleared = true;
      }
      setTimeout(() => { if (!rafId && !document.hidden) rafId = requestAnimationFrame(tick); }, 1200);
      return;
    }
    if (wasCleared) {
      syncViewport();
      wasCleared = false;
    }

    const gap = getMinFrameGap();
    if (gap > 0 && now - lastDraw < gap) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    lastDraw = now;
    const rawMs = now - last;
    last = now;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));

    if (rawMs > 26 && rawMs < 200) {
      slowFrames++;
      if (slowFrames > 45 && activeCount > 12) {
        activeCount = Math.max(12, Math.floor(activeCount * 0.65));
        document.documentElement.dataset.perf = 'eco';
        slowFrames = 0;
      }
    } else if (slowFrames > 0) {
      slowFrames = Math.max(0, slowFrames - 1);
    }

    t += dt;
    const speedScale = perf.reduced ? 0.25 : 1;
    wind += (targetWind - wind) * Math.min(1, dt * 2.2);
    const breeze = Math.sin(t * 0.22) * 0.35 + Math.sin(t * 0.51) * 0.14 + wind;

    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < activeCount; i++) {
      const f = flakes[i];
      const depthMul = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.9 : 1.35;
      const step = dt * 60 * speedScale;
      f.y += f.vy * step;
      f.x += (breeze * depthMul + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * step;
      f.rot += f.rotSpeed * step;

      if (f.y > h + f.r * 3) Object.assign(f, makeFlake(false));
      else if (f.x > w + f.r * 3) f.x = -f.r * 2;
      else if (f.x < -f.r * 3) f.x = w + f.r * 2;

      const twinkle = 0.78 + 0.22 * Math.sin(t * f.twinkleSpeed + f.phase);
      ctx.globalAlpha = f.baseAlpha * twinkle;
      const d = f.r * 2;

      if (f.isCrystal) {
        const sp = f.warm ? sprites.crystalWarm : sprites.crystalCool;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sp, -f.r, -f.r, d, d);
        ctx.restore();
      } else if (f.layer === 2) {
        const sp = f.warm ? sprites.bokehWarm : sprites.bokehCool;
        ctx.drawImage(sp, f.x - f.r, f.y - f.r, d, d);
      } else {
        const sp = f.warm ? sprites.dotWarm : sprites.dotCool;
        ctx.drawImage(sp, f.x - f.r, f.y - f.r, d, d);
      }
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(tick);
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  });

  rafId = requestAnimationFrame(tick);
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
  if (state.tableMenuOpen && !e.target.closest('#table-nav-pop') && !e.target.closest('#btn-table-nav')) {
    state.tableMenuOpen = false;
    dirty = true;
  }
  if (dirty) render();
});

// Lightweight event-driven 500ms pocket-watch countdown (zero work when hidden or not in match!)
setInterval(() => {
  if (document.hidden || !state.room?.game) return;
  const numEl = document.getElementById('tb-watch-num');
  const watchEl = document.getElementById('tb-watch-timer');
  if (!numEl || !watchEl) return;
  const g = state.room?.game;
  if (!g || g.winner) {
    numEl.textContent = '—';
    watchEl.classList.remove('urgent');
    return;
  }
  const deadline = (g.phase === 'awaiting_response' && state.room?.responseDeadlineAt)
    ? state.room.responseDeadlineAt
    : (state.room?.turnDeadlineAt || state._localTurnDeadline);
  if (deadline) {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    numEl.textContent = `${left}s`;
    watchEl.classList.toggle('urgent', left <= 5);
  } else {
    numEl.textContent = '—';
    watchEl.classList.remove('urgent');
  }
}, 500);

startSnowfall();
bootstrap();
