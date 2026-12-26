import { Assets } from './assets-registry.js?v=20270119m';
import { setGameTheme } from './themes/theme-manager.js?v=20270119m';
import { t, getLocale, setLocale } from './i18n/i18n.js?v=20270119m';
import {
  tableEvents,
  orderPlayersClockwise,
  computeSeatLayout,
  resolveAvatarFrameMeta,
  applyLiveTableLayout,
  observeTableStage,
  disconnectTableStage,
  patchSeatAvatarInDom,
  seatPath,
  midVars,
} from './games/loan-bien/table-engine.js?v=20270119m';
import { describeTurn, linkLabel, renderEventChoice, renderEnvChips, renderPrompt, renderSeat, renderShowcase, renderSunk, renderWeatherBanner, tidy } from './games/loan-bien/arena.js?v=20270120c';
import { canTap, intentMessage, isPicking, isReady, readIntent, suggestedAnswer } from './games/loan-bien/play-intent.js?v=20270119m';
import { createFriends } from './features/friends.js?v=20270119m';
import { createMissions } from './features/missions.js?v=20270119m';
import { createRanking } from './features/ranking.js?v=20270119m';
import { createGuide } from './features/guide.js?v=20270120a';
import { createReadyFx } from './features/ready-fx.js?v=20270120c';
import { createSettings } from './features/settings.js?v=20270119m';
import { createDesk } from './features/desk.js?v=20270119m';
import { createRoomMenu } from './features/room-menu.js?v=20270119m';
import { createInbox } from './features/inbox.js?v=20270119m';
import { createGames } from './features/games.js?v=20270119m';
import { createLobby } from './features/lobby.js?v=20270119m';
import { createPlayerCard } from './features/player-card.js?v=20270119m';
import { POKES, createPokeFx } from './features/poke-fx.js?v=20270120c';
import { guardImages, recover } from './components/image-guard.js?v=20270119m';
import { createNewTable } from './features/new-table.js?v=20270119m';
import { createMiniProfile } from './features/mini-profile.js?v=20270119m';
import { createProfile } from './features/profile.js?v=20270119m';
import { createSignIn, signInPlate } from './features/sign-in.js?v=20270119m';
import { levelIn, playTime, topLevel } from './features/play-level.js?v=20270119m';
import { createWorldChat } from './features/chat.js?v=20270119m';
import { createRoomChat } from './features/room-chat.js?v=20270119m';
import { createLink, createTabCall } from './features/link.js?v=20270119m';
import { createVoice, voiceButtons } from './features/voice.js?v=20270119m';
import { createVoiceCheck } from './features/voice-check.js?v=20270119m';
import { patch } from './motion/patch.js?v=20270119m';
import { isCalm, loadLevel, setLevel } from './motion/level.js?v=20270119m';
import { createDeviceCheck } from './features/device-check.js?v=20270119m';
import { renderNews } from './games/loan-bien/battle-log.js?v=20270119m';
import { renderQuickRules } from './games/loan-bien/quick-rules.js?v=20270119m';
import { bindTopBoard, renderTopBoard } from './games/loan-bien/top-board.js?v=20270120c';
import { renderOpening } from './games/loan-bien/opening.js?v=20270119m';
import { byWeight, statusIcon } from './games/loan-bien/status-icons.js?v=20270119m';
import { createLoanBienGuide } from './games/loan-bien/guide-kit.js?v=20270120a';
import { createShop } from './features/shop.js?v=20270119m';
import { renderSkinPreview } from './games/loan-bien/skin-preview.js?v=20270119m';
import { renderSquareAvatar } from './components/avatar-frame.js?v=20270119m';
import { resolveNameplate } from './components/nameplate-catalog.js?v=20270119m';
import { attachSmoothBoxMotion } from './motion/smooth-motion.js?v=20270119m';
import { LOAN_BIEN_ACTION_TYPES, createActionId } from './games/loan-bien/config.js?v=20270119m';
import {
  captainName, cardName, cardShortName, contentRevision, fetchCardContent, roleCard, roleCards, roleName, roleShortName, setCardContent,
} from './games/loan-bien/card/card-content.js?v=20270119m';
import { handLayout, renderCaptainCard, renderCardBack, renderHandCard, renderPlayCard, renderRoleCard } from './games/loan-bien/card/card-template.js?v=20270120a';
import { combatFxRemainingMs, faceFor, gearBoxOf, drawNow, matchSnapshot, runLoanBienCombatFx, secretMs } from './games/loan-bien/combatFx.js?v=20270120c';
import { liftTop, renderPiles, riffle } from './games/loan-bien/deck.js?v=20270119m';
import { checkLabel, luckCall, luckOf } from './games/loan-bien/luck.js?v=20270120c';
import { createHandPlay } from './games/loan-bien/hand-play.js?v=20270119m';
import { createMatchSummary } from './games/loan-bien/match-summary.js?v=20270120c';
import { fetchSounds, playSound, preloadSounds, setMaster, setSounds } from './games/loan-bien/audio/sounds.js?v=20270119m';
import { fetchTheme, setTheme } from './games/loan-bien/theme/theme-tokens.js?v=20270119m';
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


const roleLabel = (role) => (role === 'hidden' ? 'Ẩn vai' : roleShortName(role));
const ROLE_COLOR = { marshal: '#b88825', deputy: '#1c6354', bandit: '#9e2e2e', drifter: '#593b7e', hidden: '#2a374b' };
const AVATAR_ROLE = { av_navy_01: 'deputy', av_pirate_01: 'bandit', av_navigator_01: 'drifter', av_admiral_01: 'marshal' };
function isCustomAvatar(id) {
  return typeof id === 'string' && (id.startsWith('custom:') || id.startsWith('/assets/uploads/') || id.startsWith('data:image/'));
}
function resolveAvatarSrc(id, fallback = Assets.lb.rolePortrait('marshal')) {
  if (!id) return fallback;
  if (id.startsWith('custom:')) return id.slice(7);
  if (id.startsWith('/assets/') || id.startsWith('data:image/')) return id;
  if (id.startsWith('base_') || id.startsWith('dc_') || id.startsWith('wws_') || id.startsWith('gr_') || id.startsWith('vos_') || id.startsWith('aad_') || id.startsWith('gtr_') || id.startsWith('pro_')) return Assets.lb.character(id);
  return AVATAR_ROLE[id] ? Assets.lb.rolePortrait(AVATAR_ROLE[id]) : fallback;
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
  friends: { friends: [], incoming: [] },
  matches: [],
  worldChat: [],
  sidebarExpanded: localStorage.getItem('lb_sidebar_expanded') === '1',
  dockPanel: null, // mục đang mở của Bảng cá nhân: null | 'friends' | 'inbox' | 'settings'
  readMailIds: JSON.parse(localStorage.getItem('lb_read_mail') || '[]'),
  lobbyChatOpen: false,
  lobbyExpOpen: false,
  lobbyDrawerOpen: false,
  lobbyBottomPop: null, // null | 'players' | 'guide' | 'settings'
  inviteTipVisible: false,
  inviteTipRoom: null,
  snowEnabled: true,
  targetFps: 60,
  nav: 'play', // play | guide | daily | rank | friends | profile | settings
  toast: null,
  wsConnected: false,
  room: null,
  roomMinimized: false,
  selectedCardUid: null,
  showReveal: false,
  opening: null, // phần xem bài đầu trận: { until, totalMs, ready, startedAt, seenAt }
  createModalOpen: false,
  createCfg: { gameId: null, isPrivate: false, enabledExpansions: ['base'], focusedExpId: null }, // features/new-table.js
  inviteFriendsModalOpen: false,
  inviteFriendsTab: 'friends', // 'friends' | 'add'
  incomingRoomInvite: null,
  shopLoadout: { wallet: { gold: 0, gem: 0 }, inventory: [], equipped: {} },
  activeGameId: null,
  maSoiPreviewPhase: 'night',
  tableViewOffset: 0,
  inspectedPlayerId: null,
  weatherBanner: null,
  hubBanners: [],
  boxVariants: {},
  missions: null,
  guides: [],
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
/** Ảnh đại diện của một game: hộp, không có hộp thì bảng tên, cuối cùng là biểu tượng chung. */
const gamePicture = (id) => resolveGameBox(id) || Assets.gameThumb(id) || Assets.icon('play');

/** Chân dung thuyền trưởng, có tính skin mà chủ nhân của tàu đó đang mặc. */
function captainArt(captainId, skins = {}) {
  const item = state.skinIndex?.[skins[`character:${captainId}`]];
  return item?.assetOverrides?.[`character_skin:${captainId}`] ? Assets.versioned(item.assetOverrides[`character_skin:${captainId}`]) : Assets.lb.character(captainId);
}

/** Ví hiển thị ở mọi nơi. Xu Vàng chỉ có một sổ, nằm trong tài khoản. */
function walletOf() {
  return { gold: Number(state.account?.user?.coins || 0), gem: Number(state.shopLoadout?.wallet?.gem || 0) };
}

function setCoins(coins) {
  if (state.account?.user && Number.isFinite(coins)) state.account.user.coins = coins;
}

function applySyncedAccount(account) {
  if (!account) return;
  state.account = account;
  settings.applyAll();
  const s = account.settings || {};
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

/** Máy chủ vừa lên bản mới mà trang này còn bản cũ: ngoài bàn thì tự tải lại, trong bàn thì nhắc rồi đợi rời bàn. */
const BUILD = new URL(import.meta.url).searchParams.get('v');
let nextBuild = '';
function checkBuild(latest) {
  if (!BUILD || latest === BUILD || sessionStorage.getItem('lb_build') === latest) return; // đã tải lại một lần cho bản này rồi thì thôi
  nextBuild = latest;
  if (state.room || hasOpenModal()) notify('Có bản mới. Tải lại trang để dùng, ghế của bạn vẫn giữ.');
  else reloadForBuild();
}
function reloadForBuild() {
  if (!nextBuild) return;
  sessionStorage.setItem('lb_build', nextBuild);
  location.reload();
}

let _tbLastViewKey = '';
let _tbViewChanged = true;

function hasOpenModal() {
  return Boolean(
    state.createModalOpen ||
    state.dockPanel ||
    guide.isZooming() ||
    guide.isBookOpen() ||
    signIn.isOpen() ||
    profile.isOpen() ||
    state.inviteFriendsModalOpen ||
    state.showReveal ||
    state.inspectedPlayerId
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
  host.innerHTML = state.toast ? `<div class="toast">${state.toastArt ? `<img src="${esc(state.toastArt)}" alt="" />` : ''}${esc(state.toast)}</div>` : '';
}

/** `art`: hình nhỏ đứng trước dòng chữ. */
function notify(msg, art = '') {
  state.toast = msg;
  state.toastArt = art;
  syncToastDom();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.toast = null; syncToastDom(); }, 2500);
}

/** Thông báo của trình duyệt, chỉ khi người chơi đã bật và đang ở trang khác. */
function alertUser(title, body) {
  if (!document.hidden || !('Notification' in globalThis) || Notification.permission !== 'granted') return;
  try { new Notification(title, { body, icon: '/assets/platform/brand/platform_mascot_dice.png', tag: title }); } catch { /* Android chỉ cho phép qua service worker */ }
}

/** Đăng nhập xong: nhận thẻ phiên và hồ sơ mới, báo lại cho socket rồi nạp dữ liệu của người này. */
const signIn = createSignIn({
  state, api, render, notify,
  onAccount: async (res) => {
    state.token = res.token;
    localStorage.setItem('lb_token', res.token);
    applySyncedAccount(res.account);
    link.identify();
    await refreshHubData();
  },
});
const isMember = () => signIn.isMember();

let voice = null;
let voiceCheck = null;
let deviceCheck = null;
function roomName(id) { return [...(state.room?.players || []), ...(state.room?.spectators || [])].find((p) => p.id === id)?.name || 'Người xem'; }
const settings = createSettings({
  state, api, render, notify,
  isGuest: isEphemeralGuest,
  seed: { locale: getLocale(), sidebarExpanded: state.sidebarExpanded },
  account: {
    who: () => ({ name: state.account?.profile?.displayName || 'Khách', sub: isEphemeralGuest() ? 'Tài khoản khách, chỉ nằm trên máy này.' : !isMember() ? 'Tài khoản khách, chưa có hạng. Gắn với Google để giữ được dữ liệu.' : `@${state.account.user.username}` }),
    login: () => openAuthPrompt(),
    logout: () => logout(),
  },
  apply: {
    sidebarExpanded: (v) => { state.sidebarExpanded = v; localStorage.setItem('lb_sidebar_expanded', v ? '1' : '0'); },
    masterVolume: (v, byHand) => { setMaster({ volume: v / 100 }); if (byHand) sfx('ui_tap'); },
    sfxEnabled: (v) => setMaster({ on: v }),
    hapticsEnabled: (v) => setMaster({ vibrate: v }),
    targetFps: (v) => { state.targetFps = v; document.documentElement.dataset.fps = String(v); },
    fxLevel: (v, byHand) => { setLevel(v); if (byHand) detectPerfTier(); },
    snowEnabled: (v) => { state.snowEnabled = v; const c = document.getElementById('snow-canvas'); if (c) c.style.display = v ? 'block' : 'none'; },
    locale: (v) => { if (v !== getLocale()) setLocale(v); },
    voiceVolume: () => voice?.retune(),
    speakerDeviceId: () => voice?.retune(),
    micDeviceId: () => voice?.retune(true),
    noiseSuppression: () => voice?.retune(true),
  },
  devices: (kind) => voice.devices(kind),
  check: () => voiceCheck,
  device: () => deviceCheck,
});
/** Tai nghe và mic trong bàn. Tự vào kênh của bàn đang ngồi, rời bàn là ngắt. */
voice = createVoice({ api, notify, send: (m) => link.send(m), sendSound: (b) => link.sendBinary(b), setting: (key) => settings.value(key), onDevices: () => settings.loadDevices(), nameOf: roomName });
deviceCheck = createDeviceCheck({ state, render, api, notify, setLevel: (v) => settings.set('fxLevel', v) });
voiceCheck = createVoiceCheck({ voice, reload: () => settings.loadDevices(), nameOf: roomName });

const missions = createMissions({ state, api, notify, render, sfx, setCoins, isGuest: isEphemeralGuest, openAuth: () => openAuthPrompt() });
/** Kệ trò chơi: sảnh và màn Xếp hạng cùng nhìn vào một trò đang chọn. */
const games = createGames({ state, render, sfx, box: gamePicture, flatBox: (id) => resolveGameBox(id, 'base') || gamePicture(id) });
const ranking = createRanking({ state, api, render, games, avatarSrc: (id) => resolveAvatarSrc(id), isGuest: () => !isMember(), openAuth: () => openAuthPrompt() });
const rulesKit = createLoanBienGuide({ catalog: () => state.catalog, portrait: (kind, id) => (kind === 'role' ? Assets.lb.rolePortrait(id) : Assets.lb.character(id)) });
const guide = createGuide({
  state, api, render,
  gameBox: gamePicture,
  expansionBox: (id) => Assets.lb.expansionBox(id),
  games: { // game nào có dữ liệu lá riêng thì thêm một dòng ở đây
    'loan-bien': rulesKit,
  },
});
/** Màn đang mở tự tải phần của mình. */
const readyFx = createReadyFx({ fxUrl: (file) => Assets.lb.fx(file), tickUrl: Assets.icon('check'), sfx });
const SCREEN_LOAD = { daily: missions.load, rank: ranking.load, guide: guide.load, profile: () => profile.load() };

const friends = createFriends({
  state, api, esc, notify, render, joinRoom, sfx, alertUser,
  avatarSrc: (id) => resolveAvatarSrc(id),
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
});
/** Ảnh người gửi tin: của mình, của người cùng bàn, không có thì theo hồ sơ máy chủ gửi kèm. */
function faceOf(m) {
  const seat = state.room?.players?.find((p) => p.userId && p.userId === m.userId);
  return resolveAvatarSrc(seat?.avatarId || m.avatarId);
}
const inbox = createInbox({ state, render, saveRead: (readMailIds) => persistUiSetting({ readMailIds }) });
const chat = createWorldChat({ state, api, render, notify, icon: Assets.icon, isGuest: isEphemeralGuest, openAuth: () => openAuthPrompt(), faceOf });
/** Chat của bàn đang ngồi, dùng ở phòng chờ và trong trận. */
const roomChat = createRoomChat({ state, render, world: chat, faceOf, icon: Assets.icon, send: (text) => wsSend({ type: 'chat_message', scope: 'room', text }) });
/** Bạn bè, Kênh thế giới, Hòm thư, Cài đặt dùng chung một bảng giữa màn hình. */
const desk = createDesk({
  state, render,
  sections: [
    { id: 'friends', title: 'Bạn bè', icon: 'friends', badge: friends.newCount, body: friends.renderBody },
    { id: 'chat', title: 'Chat', icon: 'world_chat', body: chat.renderBody, open: chat.open },
    { id: 'inbox', title: 'Hòm thư', icon: 'bell', badge: inbox.unread, body: inbox.renderBody },
    { id: 'settings', title: 'Cài đặt', icon: 'gear', body: settings.renderBody, open: settings.open },
  ],
});
/** Sang trang khác khi đang ngồi ở phòng chờ: bàn thu lại, ghế vẫn giữ. */
function leaveForPage(id) {
  Object.assign(state, { nav: id, dockPanel: null, mobileNavOpen: false });
  if (state.room && !state.room.game) state.roomMinimized = true;
  refreshHubData();
}
const roomMenu = createRoomMenu({
  state, render, visit: leaveForPage,
  face: () => renderMyFace(resolveAvatarSrc(state.account.profile.avatarId)),
  level: levelText,
  invites: () => state.friends.incoming?.length || 0,
});
const profile = createProfile({
  state, api, render, notify, games, friends, signIn, walletOf, setCoins, roleLabel,
  logout: () => logout(),
  isGuest: isEphemeralGuest,
  avatarSrc: (id) => resolveAvatarSrc(id),
  isCustom: isCustomAvatar,
  captains: () => (state.catalog?.characters || []).filter((c) => c.expansion === 'base').map((c) => [c.id, captainName(c.id)]),
});
const newTable = createNewTable({ state, render: () => render(), games, createRoom, expansionBox: (id) => Assets.lb.expansionBox(id) });
const mini = createMiniProfile({ state, games, isGuest: isEphemeralGuest });
const pokeArt = (id) => Assets.url(`platform/pokes/poke_${id}.webp`);
const pokeFx = createPokeFx({ url: (name) => Assets.url(`platform/pokes/${name}.webp`), fxUrl: (f) => Assets.url(`games/loan-bien/fx/${f}`) });
const playerCard = createPlayerCard({
  pokeArt,
  miniLook: mini.lookOf,
  state, render, friends, voice, send: wsSend, isGuest: isEphemeralGuest,
  plate: (p) => resolveNameplate(p.nameplateId, p.id === state.room.hostId),
  face: (p, size) => renderSquareAvatar({ src: resolveAvatarSrc(p.avatarId, Assets.lb.rolePortrait(p.isBot ? 'bandit' : 'marshal')), alt: '', frameId: p.frameId, isCustom: isCustomAvatar(p.avatarId), size }),
  editOwn: () => {
    state.roomMinimized = true;
    state.nav = 'profile';
    refreshHubData();
    profile.edit('plate');
  },
});
const lobby = createLobby({
  state, render: () => render(), games, missions, friends, guide, notify,
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
  codeValue: () => state.pendingInviteCode || '',
  follow: (followGames) => { state.account.settings = { ...state.account.settings, followGames }; persistUiSetting({ followGames }); render(); },
});

const shop = createShop({
  state, api, esc, notify, render, walletOf, sfx, icons: ICONS,
  rerender: () => render(),
  gameBox: gamePicture,
  menuIcon: ICONS.menu,
  versioned: (path) => Assets.versioned(path),
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
  previews: { 'loan-bien': renderSkinPreview, 'tu-ban': mini.preview(() => resolveAvatarSrc(state.account?.profile?.avatarId, Assets.lb.rolePortrait('marshal'))) },
  hallArt: Assets.mascot('base'), // game nào có hình xem thử riêng thì thêm một dòng ở đây
  captainLabel: (id) => captainName(id),
});

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...options, headers });
  return res.json();
}

/** Socket luôn đi kèm thẻ phiên. Thiếu bước này thì trận đấu không được tính cho tài khoản. */
const callBack = createTabCall();
let staleWhileHidden = false;
const link = createLink({
  url: () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
  hello: () => (state.token ? { token: state.token } : {}),
  onBinary: (buf) => voice.receiveSound(buf),
  onOpen: () => {
    state.wsConnected = true;
    document.documentElement.classList.remove('is-offline', 'is-restarting');
    voice.relink(); // giữ mic, vào lại kênh thoại khi máy chủ trả lại bàn
    recover(); // hình rớt trong lúc mất kết nối thì lấy lại
    if (!hasOpenModal() && state.room) render();
  },
  onDown: () => {
    if (!state.wsConnected) return;
    state.wsConnected = false;
    document.documentElement.classList.add('is-offline');
    if (!hasOpenModal() && state.room) render();
  },
  onMessage: (msg) => receive(msg),
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !staleWhileHidden) return;
  staleWhileHidden = false;
  render();
});

function receive(msg) {
    if (msg.type === 'error') {
      handPlay.restore();
      return notify(msg.message);
    }
    if (msg.type === 'design_updated') {
      if (msg.app) checkBuild(msg.app);
      if (msg.revision !== contentRevision()) syncDesign();
      return;
    }
    if (msg.type === 'server_restarting') return document.documentElement.classList.add('is-restarting');
    if (msg.type === 'sync') return applySync(msg);
    if (msg.type === 'hub_updated') return void Promise.all([loadHubContent(), missions.load(), ranking.load(), guide.load(true)]).then(renderInHub);
    if (msg.type === 'rank_updated') return void (state.nav === 'rank' && ranking.load().then(renderInHub));
    if (msg.type === 'shop_updated') return void shop.load().then(renderInHub);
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
      if (state.dockPanel === 'chat') return chat.refresh();
      if (hasOpenModal() || state.room?.game) return;
      if (state.nav === 'play') return render();
      return;
    }
    if (msg.type === 'presence_update') {
      state.presence = msg.users || {};
      state.liveOnline = { users: msg.onlineUsers || 0, connections: msg.onlineConnections || 0 };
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
          profile.reload();
        }
      });
      return;
    }
    if (msg.type === 'dm_received') {
      if (msg.message?.toUserId === state.account?.user?.id) {
        notify('Bạn có tin nhắn riêng mới!');
      }
      return;
    }
    if (msg.type === 'room_invite') return friends.receiveInvite(msg);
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
      const poke = POKES.find((x) => x.id === msg.actionId);
      if (!poke) return;
      sfx(`poke_${msg.actionId}`, 'poke_rum');
      notify(`${msg.fromName} ${poke.line} ${msg.targetName}!`, pokeArt(poke.id));
      pokeFx.show(msg);
      return;
    }
    if (msg.type === 'account_updated' && msg.account) {
      applySyncedAccount(msg.account);
      return render();
    }
    if (msg.type.startsWith('voice_')) return void voice.receive(msg);
    if (msg.type === 'left_room') {
      voice.enter(null);
      if (msg.kicked) notify('Bạn đã được chủ phòng mời rời khỏi phòng.');
      state.room = null;
      state.selectedCardUid = null;
      state.opening = null;
      state.showReveal = false;
      roomChat.leave();
      state.pickTarget = null;
      state.discardPick = false;
      state.pickedUids = [];
      state.abilityPick = false;
      state.tableViewOffset = 0;
      state.inspectedPlayerId = null;
      state.weatherBanner = null;
      state.voiceSheet = false;
      state.roomMinimized = false;
      disconnectTableStage();
      reloadForBuild();
      state.inviteTipRoom = null;
      state.inviteTipVisible = false;
      clearTimeout(inviteTipTimer);
      refreshHubData();
      return render();
    }
    if (msg.type === 'room_state' || msg.type === 'game_state') {
      const prevTurnId = state.room?.game?.turnPlayerId || null;
      const prevRoomCode = state.room?.roomCode || null;
      const prevGameSnap = matchSnapshot(state.room);
      const secret = msg.type === 'game_state' && !msg.opening && prevRoomCode === msg.roomCode ? secretMs(prevGameSnap, msg.game) : 0;
      if (msg.type === 'game_state' && msg.game) setTimeout(() => playMatchMoments(prevGameSnap, msg), secret);
      keepSecret(secret, state.room?.game);
      syncClock(msg);
      if (prevRoomCode !== msg.roomCode || state.room?.game?.turnSeq !== msg.game?.turnSeq) clearIntent();
      // Không để bảng giải thích cũ che lựa chọn mới, kể cả khi đến lượt bỏ bài ngoài lượt.
      const prevPending = state.room?.game?.pending;
      const nextPending = msg.game?.pending;
      const newResponse = nextPending && nextPending.targetId === msg.youId &&
        (prevPending?.targetId !== msg.youId || prevPending?.type !== nextPending.type);
      if (!msg.game || prevRoomCode !== msg.roomCode || state.room?.game?.roundNumber !== msg.game.roundNumber ||
          newResponse) {
        state.weatherBanner = null;
      }
      state.room = msg;
      voice.enter(msg.roomCode, msg.youId);
      callToTable(msg);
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
      if (msg.type === 'room_state' && msg.roomCode) {
        showInviteTipOnce(msg.roomCode);
      }
      const wasOpening = Boolean(state.opening);
      readOpening(msg);
      let endedJustNow = false;
      if (msg.game?.phase === 'finished') {
        endedJustNow = Boolean(prevGameSnap && !prevGameSnap.finished && msg.lastMatch);
        if (endedJustNow) summary.justEnded(msg.lastMatch);
        state.showReveal = false;
        state.pickTarget = null;
        state.discardPick = false;
        state.abilityPick = false;
        state.weatherBanner = null;
        refreshAccountAndStats();
      }
      if (document.hidden) {
        if (endedJustNow) summary.scheduleReveal(msg.lastMatch, 0);
        staleWhileHidden = true;
        return; // không ai nhìn thì không vẽ, quay lại vẽ một lần
      }
      dealHand = wasOpening && !state.opening;
      render();
      dealHand = false;
      if (msg.type === 'game_state' && msg.game && !msg.opening) { // chia bài sau khi cả bàn xem xong
        requestAnimationFrame(() => {
          playFx(wasOpening ? null : prevGameSnap, msg);
          if (endedJustNow) summary.scheduleReveal(msg.lastMatch, combatFxRemainingMs());
        });
      } else if (endedJustNow) {
        summary.scheduleReveal(msg.lastMatch, 0);
      }
    }
}

function playFx(prev, room) {
  runLoanBienCombatFx({
    prev,
    next: room.game,
    youId: room.youId,
    roomCode: room.roomCode,
    Assets,
    playFoley: sfx,
    cardOf: (id) => state.catalog?.cards?.find((c) => c.id === id) || null,
    hpNow: (id) => state.room?.game?.players.find((p) => p.id === id)?.hp ?? 0,
    ownCards: handPlay,
  });
}

/** Lá xin quẻ chưa ngửa mặt: bàn vẫn vẽ cảnh ngay trước đó, tới lúc lật xong mới hiện lượt mới, bài mới và máu mới. */
let secretTimer = null;
function keepSecret(ms, before) {
  if (!ms || !before) return;
  state.secret = { game: state.secret?.game || before, until: Date.now() + ms };
  clearTimeout(secretTimer);
  secretTimer = setTimeout(() => {
    state.secret = null;
    if (!state.room?.game || document.hidden) return;
    render();
    requestAnimationFrame(() => state.room?.game && playFx(matchSnapshot(state.room), state.room)); // che lại những gì chưa diễn tới
  }, ms);
}

/** Giờ trên máy người chơi có thể lệch cả phút. Đổi các mốc hết giờ của máy chủ sang giờ máy này. */
function syncClock(msg) {
  if (!msg.now) return;
  const skew = Date.now() - msg.now;
  for (const key of ['turnDeadlineAt', 'responseDeadlineAt']) if (msg[key]) msg[key] += skew;
  if (msg.wait?.until) msg.wait.until += skew;
}

/** Cần mình ra tay mà mình đang ở tab khác: gọi về. */
let calledFor = '';
function callToTable({ game: g, youId, opening }) {
  const mine = g && !g.winner && !opening && (g.phase === 'awaiting_response' ? g.pending?.targetId === youId : g.turnPlayerId === youId);
  if (!mine) { calledFor = ''; return callBack(''); }
  const text = g.phase === 'awaiting_response' ? 'Bạn cần phản hồi!' : 'Đến lượt bạn!';
  callBack(text);
  const key = `${g.roundNumber}:${g.phase}:${g.pending?.type || ''}:${g.turnPlayerId}`;
  if (key !== calledFor) alertUser(text, 'Loạn Biển đang chờ bạn quay lại bàn.');
  calledFor = key;
}

/** Phần xem bài do máy chủ giữ giờ. Giờ máy người chơi có thể lệch nên chỉ dùng số mili giây còn lại. */
function readOpening({ opening, isSpectator }) {
  if (!opening) {
    if (state.opening) state.showReveal = false;
    state.opening = null;
    return;
  }
  const now = Date.now();
  const until = state.opening?.until ?? now + opening.leftMs;
  state.opening = { until, totalMs: opening.totalMs, ready: opening.ready, startedAt: until - opening.totalMs, seenAt: state.opening?.seenAt ?? now };
  if (!isSpectator) state.showReveal = true;
}
setInterval(() => {
  const el = state.opening && document.getElementById('op-left');
  if (el) el.textContent = Math.max(0, Math.ceil((state.opening.until - Date.now()) / 1000));
}, 200);
let _lastActionSig = '';
let _lastActionAt = 0;

function wsSend(payload) {
  if (!link.isOpen()) {
    link.connect();
    handPlay.restore();
    return notify('Đang nối lại với máy chủ, bạn thử lại sau giây lát.');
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
  link.send(out);
}

const pickFriends = (d) => ({ friends: d.friends || [], incoming: d.incoming || [], outgoing: d.outgoing || [] });
/** Vẽ lại sảnh, không đụng tới bàn đang chơi. */
const renderInHub = () => { if (!state.room?.game) render(); };

/** Máy chủ đẩy phần vừa đổi của tài khoản này: hồ sơ, bạn bè, đồ trang bị, trận đấu, thông báo. */
function applySync(msg) {
  if (msg.account && msg.account.user?.id === state.account?.user?.id) applySyncedAccount(msg.account);
  if (msg.friends) {
    friends.noticeRequests(msg.friends);
    state.friends = pickFriends(msg.friends);
  }
  if (msg.missions) state.missions = msg.missions;
  if (msg.loadout) state.shopLoadout = msg.loadout;
  if (msg.matches) state.matches = msg.matches;
  if (msg.notifications) state.notices = msg.notifications;
  renderInHub();
}

/** Nội dung sảnh do Studio soạn: băng rôn, hộp game, tin chung. */
async function loadHubContent() {
  const [ui, bannerRes, boxRes, inbox] = await Promise.all([
    api('/api/config/ui').catch(() => ({})),
    api('/api/config/banners').catch(() => ({})),
    api('/api/config/boxes').catch(() => ({})),
    api('/api/inbox').catch(() => ({})),
  ]);
  state.hubBanners = Array.isArray(bannerRes.slides) ? bannerRes.slides : [];
  state.hubBannerMs = bannerRes.autoPlayMs;
  for (const [key, value] of Object.entries(ui.vars || {})) document.documentElement.style.setProperty(key, value);
  state.guides = ui.guides || [];
  state.boxVariants = boxRes.games || {};
  state.news = inbox.news || [];
  state.notices = inbox.notifications || [];
}

function joinRoom(code) {
  state.roomMinimized = false;
  const { user, profile } = state.account;
  wsSend({ type: 'join_room', code, userId: user.id, username: user.username, name: profile.displayName, avatarId: profile.avatarId });
}

async function refreshHubData() {
  const [roomsRes, wcRes] = await Promise.all([
    api('/api/rooms'),
    api('/api/chat/world'),
    missions.load(),
    state.nav !== 'daily' && SCREEN_LOAD[state.nav]?.(),
  ]);
  state.liveRooms = roomsRes.rooms || [];
  state.worldChat = wcRes.messages || [];
  if (state.token) {
    const [frRes, mRes, loRes] = await Promise.all([
      api('/api/friends'),
      api('/api/matches'),
      api('/api/shop/loadout'),
    ]);
    if (frRes.ok) state.friends = pickFriends(frRes);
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
    profile: { displayName: 'Khách', avatarId: 'admiral', bio: '', level: 1, coins: 0, wins: 0, matches: 0 },
    settings: { masterVolume: 70, sfxEnabled: true, uiSoundEnabled: true, bgmEnabled: true, hapticsEnabled: true, noiseSuppression: 'light', voiceVolume: 80, readMailIds: [] },
  };
}

function isEphemeralGuest() {
  return Boolean(!state.token || state.account?.isEphemeralGuest);
}

const openAuthPrompt = (then = null) => signIn.open(then);

/** Nạp lại CSS do Studio sinh ra. Bản cũ chỉ gỡ khi bản mới đã tải xong nên màn hình không nháy. */
function swapDesignCss(revision) {
  for (const name of ['card.tokens.css', 'theme.tokens.css']) {
    const old = document.querySelector(`link[href*="/${name}"]`);
    if (!old) continue;
    const next = old.cloneNode();
    next.href = `${old.href.split('?')[0]}?r=${revision}`;
    next.onload = () => old.remove();
    next.onerror = () => next.remove();
    old.after(next);
  }
}

/** Tiếng của các mốc trong ván: vào ván, tới lượt mình, kết thúc. */
function playMatchMoments(prev, { game, youId, isSpectator, lastMatch }) {
  if (!prev) preloadSounds();
  if (game.phase === 'finished') {
    if (!prev || prev.finished || isSpectator || summary.isWaiting(lastMatch)) return;
    const role = game.players.find((p) => p.id === youId)?.role;
    const team = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' }[role];
    sfx(team === game.winner?.team ? 'win' : 'lose');
  } else if (game.turnPlayerId === youId && prev?.turnPlayerId !== youId) {
    sfx('turn_start');
  }
}

/** Vẽ lại, nhưng chờ nếu người dùng đang gõ để không làm mất chữ. */
function renderWhenIdle() {
  const el = document.activeElement;
  if (el?.matches?.('input, textarea')) el.addEventListener('blur', () => setTimeout(render, 0), { once: true });
  else render();
}

/** Studio vừa duyệt bản mới: lấy lá, âm thanh, màu, ảnh rồi vẽ lại tại chỗ. */
async function syncDesign() {
  try {
    const [content, catalog, sounds, theme] = await Promise.all([fetchCardContent(), api('/api/catalog'), fetchSounds(), fetchTheme()]);
    if (content.revision === contentRevision()) return;
    setCardContent(content, catalog);
    setSounds(sounds);
    setTheme(theme);
    state.catalog = catalog;
    swapDesignCss(content.revision);
    if (state.room?.game) preloadSounds();
    renderWhenIdle();
  } catch (err) {
    console.warn('Chưa đồng bộ được thiết kế:', err.message);
  }
}

async function bootstrap() {
  const [gamesRes, avRes, catRes, authCfg, cardContent, sounds, theme] = await Promise.all([
    api('/api/games'),
    api('/api/avatars'),
    api('/api/catalog'),
    api('/api/auth/config'),
    fetchCardContent().catch(() => null),
    fetchSounds().catch(() => null),
    fetchTheme().catch(() => null),
    loadHubContent(),
    shop.load(),
  ]);
  state.games = gamesRes.games || [];
  state.avatarItems = avRes.items || [];
  state.catalog = catRes || { cards: [], characters: [], expansions: [] };
  if (cardContent) setCardContent(cardContent, state.catalog);
  if (sounds) setSounds(sounds);
  if (theme) setTheme(theme);
  state.expansions = catRes.expansions || [];
  signIn.setup(authCfg);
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
  link.connect();
  await refreshHubData();
  signIn.offer();
}

async function logout() {
  if (state.room) wsSend({ type: 'leave_room' });
  await api('/api/auth/logout', { method: 'POST' });
  signIn.forget();
  profile.reset();
  state.token = null;
  state.account = null;
  state.room = null;
  voice.enter(null);
  localStorage.removeItem('lb_token');
  link.restart(); // nối lại dưới dạng khách, để socket cũ không còn gắn với tài khoản
  state.nav = 'play';
  render();
}

function renderRail() {
  const { profile } = state.account;
  const avSrc = resolveAvatarSrc(profile.avatarId, Assets.lb.rolePortrait('marshal'));
  const unreadMail = inbox.unread();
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
        <button class="rail-btn ${state.nav === 'guide' ? 'active' : ''}" data-nav="guide">${ICONS.guide}<span>Hướng dẫn</span></button>
        <button class="rail-btn ${state.nav === 'friends' ? 'active' : ''}" data-nav="friends">${ICONS.users}<span>Bạn bè</span>${inviteCount > 0 ? `<span class="rail-badge">${inviteCount}</span>` : ''}</button>
      </nav>
      <div class="rail-bottom">
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'chat' ? 'active' : ''}" data-dock="chat" title="Kênh thế giới">
          ${ICONS.worldChat}
          <span class="rail-bottom-lbl">Chat</span>
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'inbox' ? 'active' : ''}" data-dock="inbox" title="Hòm thư">
          ${ICONS.bell}
          <span class="rail-bottom-lbl">Hòm thư</span>
          ${unreadMail > 0 ? `<span class="rail-badge">${unreadMail}</span>` : ''}
        </button>
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'settings' ? 'active' : ''}" data-dock="settings" title="Cài đặt & tài khoản">
          ${ICONS.gear}
          <span class="rail-bottom-lbl">Cài đặt</span>
        </button>
        <button type="button" class="rail-avatar-corner ${state.nav === 'profile' ? 'active' : ''}" data-nav="profile" aria-label="Hồ sơ của ${esc(profile.displayName || 'bạn')}, cấp ${state.account?.user?.level || 1}">
          ${renderMyFace(avSrc)}
          <span class="rail-bottom-lbl">
            <b>${esc(profile.displayName || 'Hồ sơ')}</b>
            <small>${levelText()}</small>
          </span>
        </button>
      </div>
    </aside>
    <button type="button" class="rail-toggle" id="btn-rail-toggle" data-key="rail-toggle" aria-expanded="${Boolean(state.sidebarExpanded)}" aria-label="${state.sidebarExpanded ? 'Thu gọn thanh bên' : 'Mở rộng thanh bên'}" title="${state.sidebarExpanded ? 'Thu gọn' : 'Mở rộng'}"><i aria-hidden="true"></i></button>
    ${mini.renderCard(avSrc)}
  `;
}

/** Ảnh của mình ở thanh bên và thanh dưới: không khung, chỉ có đèn trạng thái và cấp. Khung đã chọn hiện ở Hồ sơ và phòng chờ. */
function renderMyFace(src) {
  return `<span class="me-face"><img src="${esc(src)}" alt="" /><i class="me-live" aria-hidden="true"></i>${topLevel(state.account) ? `<b class="me-lv">${topLevel(state.account)}</b>` : ''}</span>`;
}
/** Cấp của trò chơi nhiều nhất, "Loạn Biển cấp 3". */
function levelText() {
  const top = state.account?.user?.games?.[0];
  return top ? `${games.nameOf(top.gameId)} cấp ${top.level}` : 'Chưa chơi trò nào';
}

/** Bản mở rộng bật được trong phòng chờ, và tóm tắt đếm từ chính dữ liệu bài. */
const playableExpansions = () => (state.expansions || []).filter((ex) => !ex.required && ex.status === 'ready');
function expansionFacts(ex) {
  const of = (list) => (list || []).filter((x) => x.expansion === ex.id);
  const cards = of(state.catalog?.cards).reduce((n, x) => n + (x.count || 1), 0);
  const captains = of(state.catalog?.characters).length;
  return [cards && `${cards} lá`, captains && `${captains} thuyền trưởng`, ex.features?.includes('event_deck') && `${state.catalog?.events?.[ex.id]?.length || ''} lá sự kiện`, ex.features?.includes('monster_deck') && 'Thủy quái mỗi vòng']
    .filter(Boolean).slice(0, 2).join(', ');
}

/** Danh sách bật/tắt bản mở rộng trong phòng chờ, dùng ở hai nơi. */
const renderExpansionPicker = (r, isHost) => `
  <div class="exp-pick">
    ${playableExpansions().map((ex) => {
      const on = r.enabledExpansions.includes(ex.id);
      return `<button type="button" class="exp-pick-row ${on ? 'is-on' : ''}" role="switch" aria-checked="${on}" ${isHost ? '' : 'disabled'} data-toggle-exp="${ex.id}">
        <img src="${Assets.lb.expansionBox(ex.id)}" alt="" /><span><b>${esc(ex.nameVi)}</b><small>${esc(expansionFacts(ex))}</small></span><i aria-hidden="true"></i></button>`;
    }).join('')}
    ${r.enabledExpansions.includes('high_noon') && r.enabledExpansions.includes('a_fistful_of_cards') ? `
      <label class="lb-turn"><b>Trộn hai bộ · 1 lá kết ngẫu nhiên</b>
        <select data-event-count aria-label="Số lá sự kiện thường" ${isHost ? '' : 'disabled'}>
          ${Array.from({ length: 15 }, (_, i) => i + 12).map((n) =>
            `<option value="${n}" ${n === (r.roomSettings?.mixedEventCount ?? 12) ? 'selected' : ''}>${n} lá thường</option>`).join('')}
        </select>
      </label>` : ''}
  </div>`;

/** Mở một bàn mới. Khách chưa có tài khoản thì chọn cách vào trước. */
function createRoom(isPrivate, enabledExpansions = ['base'], gameId = 'loan_bien') {
  const run = () => {
    state.roomMinimized = false;
    wsSend({
      type: 'create_room', gameId, isPrivate,
      enabledExpansions: Array.isArray(enabledExpansions) && enabledExpansions.length ? enabledExpansions : ['base'],
      userId: state.account.user.id, username: state.account.user.username, name: state.account.profile.displayName,
      avatarId: state.account.profile.avatarId,
    });
  };
  if (isEphemeralGuest()) return openAuthPrompt(run);
  run();
}

function renderMobileBottomNav() {
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, Assets.lb.rolePortrait('marshal'));
  const displayName = profile.displayName || 'Hồ sơ & Avatar';
  const tabs = [
    { id: 'play', label: 'Sảnh', icon: ICONS.play },
    { id: 'rank', label: 'Xếp hạng', icon: ICONS.rank },
    { id: 'shop', label: 'Cửa hàng', icon: ICONS.chest },
    { id: 'guide', label: 'Hướng dẫn', icon: ICONS.guide },
  ];
  return `
    <nav class="tb-mobile-bottom-nav" aria-label="Điều hướng nhanh Tụ Bàn">
      <button type="button" class="tb-tabbar-avatar-corner ${state.nav === 'profile' ? 'active' : ''}" data-nav="profile" aria-label="Hồ sơ ${esc(displayName)}, ${esc(levelText())}">
        ${renderMyFace(avSrc)}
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

/** Thanh trên của sảnh, rồi tới phần chính trong features/lobby.js. */
function renderPlayHome() {
  const news = inbox.unread() + friends.newCount();
  return `
    <header class="tb-hub-topbar">
      <div class="tb-brand-left">
        <button type="button" class="tb-mobile-menu-btn ${news ? 'has-news' : ''}" id="btn-mobile-nav-top" aria-label="${news ? `Mở menu, ${news} tin mới` : 'Mở menu'}">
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
        <input id="join-code-input" placeholder="Nhập mã phòng (6 ký tự)..." maxlength="6" value="${esc(state.pendingInviteCode || '')}" style="text-transform:uppercase" />
        <button type="button" class="tb-btn-emerald" id="btn-join-code">Vào</button>
      </div>

      ${renderWallet()}
    </header>
    ${lobby.renderPage()}
  `;
}

function renderWaitingRoom() {
  const r = state.room;
  const isHost = r.hostId === r.youId;
  const maxP = r.maxPlayers;
  const empties = Math.max(0, maxP - r.players.length);
  const specCount = r.spectators?.length || 0;
  const unreadMail = inbox.unread();
  const inviteCount = state.friends.incoming?.length || 0;
  const seatSprites = [
    Assets.lb.rolePortrait('marshal'),
    Assets.lb.rolePortrait('deputy'),
    Assets.lb.rolePortrait('bandit'),
    Assets.lb.rolePortrait('drifter'),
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
          <button type="button" class="lobby-top-btn ${state.dockPanel === 'settings' ? 'active' : ''}" data-dock="settings" title="Tùy chọn & Cài đặt">
            ${ICONS.more}
          </button>
        </div>
      </header>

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
                ${summary.canReopen() ? '<button type="button" class="pg-btn" id="btn-last-summary">Tổng kết ván trước</button>' : ''}
                <button type="button" class="wr-info" id="btn-room-guide" title="Hướng dẫn chơi" aria-label="Hướng dẫn chơi"></button>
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
                const avSrc = resolveAvatarSrc(pAvatarId, p.isBot ? Assets.lb.rolePortrait('bandit') : Assets.lb.rolePortrait('marshal'));
                const np = resolveNameplate(pNameplateId, isHostRow);
                const bubble = r.chatBubbles?.[p.id];
                return `
                <div class="pirate-seat tb-wr-seat ${np.cls} ${isHostRow ? 'is-host' : ''} ${p.link === 'here' || p.isBot ? '' : 'is-off'}" data-wr-seat="${esc(p.id)}" data-voice-id="${esc(p.id)}">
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
                      ${readyFx.badge(p, isHostRow)}
                      ${bubble ? `<div class="avatar-chat-bubble">${esc(bubble.text)}</div>` : ''}
                    </div>
                    <div class="pirate-seat-info">
                      <div class="pirate-seat-name">
                        <span>${esc(p.name)}</span>
                        ${isMeRow ? '<span class="tb-me-chip">Bạn</span>' : ''}
                        ${p.isBot ? '<span class="pill muted">Bot</span>' : ''}
                      </div>
                      <div class="pirate-seat-sub ${p.link === 'here' ? '' : 'is-off'}">${p.link === 'lost' ? 'Mất mạng, đang giữ chỗ' : p.link === 'away' ? `<img src="${Assets.icon('moon')}" alt="" />Tạm rời, sẽ quay lại` : isHostRow ? 'Chủ phòng' : p.ready ? 'Sẵn sàng' : p.viewing ? 'Đang xem tổng kết' : 'Chưa sẵn sàng'}</div>
                    </div>
                  </button>
                  ${isHostRow
                    ? `<span class="pirate-host-key" title="Chủ phòng">${ICONS.hostKey}</span>`
                    : isHost && state.keyAsk === p.id ? `<div class="wr-key-ask" role="alertdialog" aria-label="Trao chìa khóa"><span>Trao chìa khóa chủ phòng?</span><button type="button" class="pg-btn is-main" data-key-give="${esc(p.id)}">Trao</button><button type="button" class="pg-btn" data-key-ask="">Thôi</button></div>`
                    : `<div class="pirate-seat-actions">
                        ${isHost && !p.isBot && p.link !== 'lost' ? `<button type="button" class="wr-key-btn" data-key-ask="${esc(p.id)}" title="Trao chìa khóa chủ phòng cho ${esc(p.name)}" aria-label="Trao chìa khóa chủ phòng cho ${esc(p.name)}">${ICONS.hostKey}</button>` : ''}
                        ${isHost ? `<button type="button" class="pirate-kick-btn" data-remove-bot="${p.id}" title="${p.isBot ? 'Đuổi Bot' : 'Mời rời phòng'}">${ICONS.close}</button>` : ''}
                      </div>`}
                </div>
                `;
              }).join('')}
              ${Array.from({ length: empties }).map(() => `
                <div class="pirate-seat empty">
                  <span class="wr-empty-label">Ghế trống</span>
                  <button type="button" class="pg-btn" data-open-invite-friends="1">Mời bạn</button>
                  ${isHost ? '<button type="button" class="pg-btn" data-add-bot>Thêm máy</button>' : ''}
                </div>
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
                const minP = r.minPlayers;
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
              <span style="display:inline-flex;align-items:center;gap:8px">${ICONS.chest}<span>Bản mở rộng (${r.enabledExpansions.length - 1}/${playableExpansions().length})</span></span>
              <span class="tb-collapse-btn" aria-hidden="true">
                <img class="tb-collapse-ico ${state.lobbyExpOpen ? 'is-open' : ''}" src="${Assets.collapseChevron()}" width="28" height="28" alt="" />
              </span>
            </button>
            ${state.lobbyExpOpen ? `
              <div class="pirate-exp-drawer">
                ${renderExpansionPicker(r, isHost)}
              </div>
            ` : ''}
          </div>
        </div>

        ${roomChat.renderWaiting()}
      </div>

      ${playerCard()}

      <div class="lobby-bottom-bar">
        <button type="button" class="tb-btn-crimson lobby-leave-btn" id="btn-leave-room">${ICONS.logout}<span>Rời phòng</span></button>
        <div class="lobby-bottom-tools">
          <button type="button" class="lobby-spec-pill ${specCount ? '' : 'is-none'} ${state.lobbyBottomPop === 'players' ? 'active' : ''}" data-lbpop="players" title="Người chơi & Người xem">
            ${ICONS.eye}
            <span>${specCount}</span>
          </button>

          ${voiceButtons('lobby-px-btn')}

          <button type="button" class="lobby-px-btn ${state.lobbyBottomPop === 'settings' ? 'active' : ''}" data-lbpop="settings" title="Cài đặt & Luật chơi">
            ${ICONS.gear}
          </button>

          <button type="button" class="lobby-px-btn chat-btn ${state.lobbyChatOpen ? 'active' : ''}" id="btn-tool-chat" title="Ẩn/hiện khung chat phòng">
            ${ICONS.chat}
            ${roomChat.badge()}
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
                <img class="${isCustomAvatar(p.avatarId) ? 'is-custom-av' : 'pixel-sprite'}" src="${resolveAvatarSrc(p.avatarId, p.isBot ? Assets.lb.rolePortrait('bandit') : Assets.lb.rolePortrait('marshal'))}" width="32" height="32" alt="" />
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
  return `
    <div class="lb-pop" id="lb-pop">
      <div class="pop-head">
        <h3>Bản mở rộng và cài đặt</h3>
        <button type="button" class="pop-close" data-lbpop-close>${ICONS.close}</button>
      </div>
      <div class="pop-body">
        <div class="lb-turn"><b>Thời gian mỗi lượt</b>${isHost
          ? `<div role="group" aria-label="Thời gian mỗi lượt">${(r.turnChoices || []).map((sec) => `<button type="button" data-turn-sec="${sec}" aria-pressed="${sec === r.roomSettings?.turnTimeoutSec}">${sec} giây</button>`).join('')}</div>`
          : `<span>${r.roomSettings?.turnTimeoutSec} giây. Chủ phòng đổi được.</span>`}</div>
        ${renderExpansionPicker(r, isHost)}
        <div class="lb-switches">
          ${[['spectatorsHearVoice', 'Người xem nghe được thoại'], ['spectatorsSpeak', 'Người xem được nói']].map(([k, label]) => `
            <label><span>${label}</span><input type="checkbox" role="switch" class="pg-switch" data-room-set="${k}" ${r.roomSettings?.[k] ? 'checked' : ''} ${isHost ? '' : 'disabled'} /></label>`).join('')}
        </div>
        <button type="button" class="btn btn-ghost btn-full" id="lb-open-global-settings">Mở cài đặt chung</button>
      </div>
    </div>
  `;
}

/** Phát tiếng của một tình huống. Tiếng nào ứng với tình huống nào do Studio quyết định (design/sounds.json). */
function sfx(key, fallback) {
  playSound(key, fallback);
}

// Combat FX & Deck Animations extracted to ./games/loan-bien/combatFx.js

/** Ý định hiện tại của người chơi trên bàn, đọc từ trạng thái giao diện và `options` của máy chủ. */
function tableIntent(g = state.room.game) {
  const me = g.players.find((p) => p.id === state.room.youId) || g.players[0];
  return readIntent(g, me, { cardUid: state.selectedCardUid, ability: state.abilityPick, picked: state.pickedUids, discarding: state.discardPick });
}

function clearIntent() {
  state.selectedCardUid = null;
  state.abilityPick = false;
  state.discardPick = false;
  state.pickedUids = [];
  state.pickTarget = null;
  state.eventMenu = null;
  state.eventPicks = [];
}

/** Gửi nước đang chọn. Lá rời tay ngay lúc bấm; máy chủ từ chối thì lá trở về. */
function sendIntent(targetId = null, choice = {}, launched = false) {
  const it = tableIntent();
  const msg = intentMessage(it, targetId, choice);
  if (it.kind === 'card' && !launched) handPlay.launch(it.card.uid, targetId);
  clearIntent();
  sfx(msg.type === 'use_ability' ? 'heal_confirm' : 'play_confirm');
  wsSend(msg);
}

document.addEventListener('click', (e) => {
  const pick = e.target.closest?.('[data-qr]');
  if (!pick) return;
  state.rulesTab = pick.dataset.qr;
  render();
});

/** Luật xem nhanh theo đúng bàn này: số người, các bản mở rộng đang bật. */
function quickRules(r, count, g = null) {
  const sunk = {};
  for (const p of g?.players || []) if (!p.alive && p.role !== 'hidden') sunk[p.role] = (sunk[p.role] || 0) + 1;
  return renderQuickRules({ guide: rulesKit, enabled: r.enabledExpansions || ['base'], pick: state.rulesTab, count, sunk, art: Assets.lb.rolePortrait, box: Assets.lb.expansionBox });
}

/** Tới việc của người đang vắng: cả bàn chờ, hết giờ chờ thì bỏ phiếu cho máy chơi hộ. */
function renderWait(r) {
  const w = r.wait;
  if (!w || r.game.winner) return '';
  const box = (tone, title, text, actions = '') => `<div class="wait-box is-${tone}" data-key="wait-${tone}" role="status"><img src="${Assets.url(`games/loan-bien/log/${tone === 'me' ? 'horn' : 'time'}.webp`)}" alt="" /><p><b>${title}</b><span>${text}</span></p>${actions ? `<div>${actions}</div>` : ''}</div>`;
  const left = w.until ? `<strong id="wait-left">${Math.max(0, Math.ceil((w.until - Date.now()) / 1000))} giây</strong>` : '';
  if (w.id === r.youId) return box('me', 'Cả bàn đang chờ bạn', 'Bạn để hết giờ hai lần liền. Bấm để chơi tiếp.', '<button type="button" class="dt-btn" id="btn-still-here">Tôi vẫn chơi</button>');
  const name = esc(w.name);
  if (w.phase === 'back') return box('back', `Chờ ${name} quay lại`, `Còn ${left}. Hết giờ thì cả bàn bỏ phiếu cho máy chơi hộ.`);
  const mine = w.votes[r.youId];
  const yes = Object.values(w.votes).filter(Boolean).length;
  const tally = `${yes}/${w.need} phiếu đồng ý. ${mine === false ? `Bạn chọn chờ, đổi ý lúc nào cũng được.` : mine ? 'Đang đợi người khác bỏ phiếu.' : 'Không đủ phiếu thì ván chờ tới khi người này vào lại.'}`;
  return box('vote', `${name} chưa quay lại. Cho máy chơi hộ?`, tally, w.voters.includes(r.youId)
    ? `<button type="button" class="dt-btn" data-absent-vote="1" aria-pressed="${mine === true}">Cho máy chơi</button><button type="button" class="dt-btn ghost" data-absent-vote="0" aria-pressed="${mine === false}">Chờ tiếp</button>` : '');
}

/** Dưới lá trang bị đang soi: lúc này dùng được chưa, và các trang bị khác của cùng tàu để bấm qua lại. */
function gearZoomFoot(card, g, youId) {
  const owner = g.players.find((p) => p.inPlay.some((c) => c.uid === card.uid));
  if (!owner) return '';
  const mine = owner.id === youId;
  let text = 'Luôn có tác dụng khi còn đặt trước tàu.';
  let tone = 'on';
  if (card.category === 'delay') { text = 'Xét khi tới lượt của tàu này.'; tone = 'wait'; }
  else if (card.border === 'green') {
    if (card.placedTurn === g.turnSeq) { text = 'Vừa đặt lượt này. Sang lượt sau mới dùng được.'; tone = 'wait'; }
    else if (card.effect?.kind === 'dodge') text = mine ? 'Sẵn sàng. Khi bị bắn, chạm vào hình lá này để né, dùng xong thì bỏ.' : 'Sẵn sàng né một phát bắn.';
    else if (card.effect) text = mine ? 'Sẵn sàng. Tới lượt bạn, chạm vào hình lá này để dùng, dùng xong thì bỏ.' : 'Sẵn sàng, dùng xong thì bỏ.';
  }
  return `<p class="lb-zoom-state is-${tone}">${esc(text)}</p>${owner.inPlay.length > 1 ? `<div class="lb-zoom-row"><small>${mine ? 'Trang bị của bạn' : `Trang bị của ${esc(owner.name)}`}</small>${byWeight(owner.inPlay).map((c) => `<button type="button" data-zoom-uid="${esc(c.uid)}" class="${c.uid === card.uid ? 'is-on' : ''}" aria-pressed="${c.uid === card.uid}" aria-label="${esc(c.nameVi)}"><img src="${statusIcon(c.id)}" alt="" /></button>`).join('')}</div>` : ''}`;
}

/** Nhắm vào một tàu bằng lá đang chọn. Trả về true nếu đã đánh ngay, false nếu không nhắm được hoặc còn phải chọn thêm. */
function aimAt(seatId, launched = false) {
  const g = state.room.game;
  const it = tableIntent(g);
  const why = it.targets?.[seatId];
  if (why === undefined) return notify('Không nhắm được tàu này.'), false;
  if (why) return notify(`Chưa nhắm được: ${why.charAt(0).toLowerCase()}${why.slice(1)}.`), false;
  const tp = g.players.find((p) => p.id === seatId);
  const choices = (it.opt.pick === 'inPlay' ? 0 : Math.min(1, tp.handCount)) + (it.opt.pick === 'hand' ? 0 : tp.inPlay.length);
  if (it.opt.pick && choices > 1) {
    state.pickTarget = { targetId: seatId };
    render();
    return false;
  }
  const only = it.opt.pick && !tp.handCount ? tp.inPlay[0] : it.opt.pick === 'inPlay' ? tp.inPlay[0] : null;
  sendIntent(seatId, only ? { zone: 'inPlay', cardUid: only.uid } : {}, launched);
  return true;
}

/** Chạm một lá trên tay: chọn hoặc bỏ chọn. Chạm hai lần liền nhau vào cùng một lá: đánh luôn. */
let lastTap = { uid: '', at: 0 };
function tapCard(uid) {
  const g = state.room?.game;
  if (!g || g.winner || state.secret || !['turn', 'respond'].includes(g.options?.mode)) return;
  const twice = lastTap.uid === uid && Date.now() - lastTap.at < 420;
  lastTap = twice ? { uid: '', at: 0 } : { uid, at: Date.now() };
  const it = tableIntent(g);
  if (it.need && uid !== it.card?.uid) { // đang chọn lá bỏ kèm, hoặc lá giữ lại cuối lượt
    lastTap.at = 0;
    const card = g.players.find((p) => p.id === state.room.youId).hand.find((c) => c.uid === uid);
    sfx('card_select');
    if (it.picked.includes(uid)) state.pickedUids = it.picked.filter((x) => x !== uid);
    else if (!canTap(it, card)) return notify('Lá này không dùng để bỏ được.');
    else if (isPicking(it)) state.pickedUids = [...it.picked, uid];
    else return notify(`Đã đủ ${it.need} lá. Chạm lại một lá để đổi.`);
    if (it.kind === 'discard') link.send({ type: 'keep_cards', uids: state.pickedUids }); // hết giờ thì máy chủ giữ đúng các lá này
    return render();
  }
  if (twice) return playNow(uid);
  sfx('card_select');
  if (g.options.mode === 'respond' && !g.options.cards[uid]?.ok) return notify('Lá này không đỡ được đòn đang tới.');
  state.selectedCardUid = state.selectedCardUid === uid ? null : uid;
  state.pickedUids = [];
  render();
}

/** Bấm đúp: làm đúng việc của nút chính. Còn phải nhắm nhiều tàu hoặc bỏ thêm lá thì giữ lá đang chọn và nhắc bước kế. */
function playNow(uid) {
  const g = state.room.game;
  if (PENDING_DIALOGS.includes(g.pending?.type)) return;
  state.selectedCardUid = uid;
  state.pickedUids = [];
  if (g.options.mode === 'respond') return confirmAnswer();
  const it = tableIntent(g);
  if (it.reason) { render(); return notify(it.reason); }
  if (it.targets) {
    const open = Object.keys(it.targets).filter((id) => it.targets[id] === '');
    if (open.length === 1) return void aimAt(open[0]);
    render();
    return notify(open.length ? 'Chạm vào tàu bạn muốn nhắm.' : 'Không có tàu nào nhắm được.');
  }
  if (isReady(it)) return sendIntent();
  render();
  notify(`Chọn thêm ${it.need - it.picked.length} lá để bỏ kèm.`);
}

/** Đưa lá đang chọn ra đỡ đòn. */
function confirmAnswer() {
  const uid = state.selectedCardUid;
  if (!uid) return;
  if (!(state.room.game.options.cards[uid] || state.room.game.options.inPlay?.[uid])?.ok) { state.selectedCardUid = null; render(); return notify('Lá này không đỡ được đòn đang tới.'); }
  state.selectedCardUid = null;
  sfx('defend_confirm');
  handPlay.launch(uid);
  wsSend({ type: 'respond_attack', dodgeCardUid: uid });
}

let dealHand = false; // vừa xem bài xong: chia cả tay bài
function closeWeatherBanner() {
  const kind = state.weatherBanner;
  if (!kind) return;
  state.weatherBanner = null;
  render();
  document.querySelector(`[data-env="${kind}"]`)?.focus({ preventScroll: true });
}

const handPlay = createHandPlay({
  tap: tapCard,
  targetRect(uid, seatId) {
    const g = state.room?.game;
    const kind = g?.options?.cards?.[uid]?.kind;
    if (!['equip', 'jail', 'trap'].includes(kind)) return null;
    const dest = kind === 'equip' ? state.room.youId : seatId;
    return dest ? gearBoxOf(dest) : null;
  },
  can: () => {
    if (state.secret) return false;
    const g = state.room?.game;
    if (!g || g.winner || state.opening || state.discardPick || state.abilityPick || state.pickTarget) return false;
    return g.options?.mode === 'turn' || (g.options?.mode === 'respond' && !PENDING_DIALOGS.includes(g.pending?.type));
  },
  pick(uid) {
    const g = state.room.game;
    if (state.selectedCardUid !== uid) {
      state.pickedUids = [];
      state.selectedCardUid = uid;
      sfx('card_select');
      render();
    }
    if (g.options.mode === 'respond') return { targets: null, respond: true, reason: g.options.cards[uid]?.ok ? '' : 'Lá này không đỡ được đòn đang tới.' };
    const it = tableIntent(g);
    return { targets: it.targets, reason: it.reason, need: it.need };
  },
  drop(uid, seatId) {
    const g = state.room?.game;
    if (!g) return false;
    if (g.options.mode === 'respond') {
      state.selectedCardUid = null;
      if (!g.options.cards[uid]?.ok) return notify('Lá này không đỡ được đòn đang tới.'), render(), false;
      sfx('defend_confirm');
      wsSend({ type: 'respond_attack', dodgeCardUid: uid });
      return true;
    }
    const it = tableIntent(g);
    if (it.reason) return notify(it.reason), clearIntent(), render(), false;
    if (it.targets) return seatId ? aimAt(seatId, true) : false; // thả ra nỉ trống: lá vẫn đang chọn, chạm tàu để nhắm
    if (!isReady(it)) return false; // còn phải chọn lá bỏ kèm
    sendIntent(null, {}, true);
    return true;
  },
  cancel() {
    if (state.room?.game?.options?.mode === 'turn') clearIntent();
    render();
  },
});

const summary = createMatchSummary({
  room: () => state.room,
  send: wsSend,
  render,
  progress: (gameId) => {
    const lv = levelIn(state.account, gameId || 'loan_bien');
    return { level: lv.level, time: playTime(lv.seconds) };
  },
  portraitOf: (p) => (p.character?.id ? captainArt(p.character.id, state.room?.players?.find((x) => x.id === p.id)?.skins || {}) : Assets.lb.rolePortrait(p.role)),
  avatarOf: (p) => (p.isBot || !p.avatarId ? '' : resolveAvatarSrc(p.avatarId)),
  icons: () => ({
    heroWin: Assets.url('games/loan-bien/hud/lb_summary_hero_win.webp'),
    heroLose: Assets.url('games/loan-bien/hud/bg_game_hero_plate.webp'),
    crestWin: Assets.url('games/loan-bien/fx/fx_helm.webp'),
    crestLose: Assets.url('games/loan-bien/hud/lb_summary_crest_lose.webp'),
    frameCabinet: Assets.url('platform/hub/ui_cabinet_frame_9s.webp'),
    beam: Assets.url('platform/hub/ui_cabinet_shelf_beam.webp'),
    plate: Assets.url('platform/hub/buttons/ui_seat_host_plate.webp'),
    coin: Assets.currency('gold'),
    time: Assets.url('games/loan-bien/log/time.webp'),
    shield: Assets.url('games/loan-bien/log/shield.webp'),
    bonus: Assets.url('games/loan-bien/log/coins.webp'),
    cols: {
      sink: Assets.url('games/loan-bien/log/sink.webp'),
      shot: Assets.url('games/loan-bien/log/shot.webp'),
      hurt: Assets.url('games/loan-bien/log/hurt.webp'),
      dodge: Assets.url('games/loan-bien/log/dodge.webp'),
      heal: Assets.url('games/loan-bien/log/heal.webp'),
      cards: Assets.url('games/loan-bien/log/cards.webp'),
    },
  }),
  onReveal: (m) => {
    const r = state.room;
    if (!r || r.isSpectator || document.hidden) return;
    const me = m.players.find((p) => p.id === r.youId);
    if (!me) return;
    const team = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' }[me.role];
    sfx(team === m.winner?.team ? 'win' : 'lose');
  },
});

const PENDING_DIALOGS = ['event_choice', 'trading_post', 'draw_earl', 'draw_carl', 'draw_pedro', 'draw_jesse', 'draw_pat', 'copy_captain', 'save_death'];
const PENDING_ATTACKS = ['attack', 'aoe_dodge', 'aoe_quickdraw', 'duel'];

/** Tự tay rút lá xin quẻ: nút dưới tay bài, chồng rút và hình lá trước tàu đều gọi vào đây. Trả về false nếu không phải lúc rút. */
let luckSentAt = 0;
function drawLuck() {
  const call = state.room?.isSpectator ? null : luckCall(state.room?.game, state.room?.youId);
  if (!call) return false;
  if (Date.now() - luckSentAt < 700) return true; // chạm hai lần liền chỉ tính một
  luckSentAt = Date.now();
  sfx('barrel_check');
  liftTop(document.getElementById('lb-draw-deck'));
  drawNow();
  wsSend({ type: call.send });
  return true;
}

/** Nút "i" ở phòng chờ và trong trận: cùng mở nguyên cuốn hướng dẫn, đánh dấu sẵn các bản mở rộng của bàn. */
function openRoomGuide() {
  state.lobbyBottomPop = null;
  guide.openBook({ gameId: state.room.gameId || 'loan_bien', enabled: state.room.enabledExpansions || [], people: Math.max(5, Math.min(8, state.room.players.length)) });
}

function renderTabletop() {
  const secret = state.secret && Date.now() < state.secret.until ? state.secret.game : null;
  const r = secret ? { ...state.room, game: { ...secret, options: null } } : state.room;
  const g = r.game;
  const me = g.players.find((p) => p.id === r.youId) || g.players[0];
  const isMyTurn = g.turnPlayerId === r.youId && g.phase === 'play' && !r.isSpectator;
  const awaitingDef = g.phase === 'awaiting_response' && g.pending?.targetId === r.youId && !r.isSpectator;
  const pendingType = g.pending?.type || null;
  const lastLog = g.log?.length ? g.log[g.log.length - 1].text : 'Ván đấu bắt đầu';
  const viewOffset = ((state.tableViewOffset || 0) % g.players.length + g.players.length) % g.players.length;
  const ordered = orderPlayersClockwise(g.players, me.id, viewOffset);

  const liveOval = document.getElementById('lb-table-oval'); // vẽ lại đúng kích thước đang hiện để ghế không giật
  const initLayout = computeSeatLayout({
    count: ordered.length,
    stageW: liveOval?.clientWidth || Math.min(1240, window.innerWidth),
    stageH: liveOval?.clientHeight || Math.max(260, window.innerHeight - 330),
  });
  const seatCoords = initLayout.coords;
  const handLay = handLayout(me.hand.length, window.innerWidth, window.innerHeight);

  // Bị tấn công thì chọn sẵn lá đỡ, người chơi chỉ còn một chạm
  const pendKey = awaitingDef ? `${g.turnPlayerId}:${pendingType}:${g.pending.attackerId}:${g.pending.dodgesNeeded}:${g.pending.remaining}:${g.pending.gearUid}:${me.hand.length}` : '';
  if (pendKey !== state._pendKey) {
    state._pendKey = pendKey;
    clearIntent();
    if (awaitingDef) state.selectedCardUid = suggestedAnswer(g, me);
  }
  const it = tableIntent(g);
  const acting = isMyTurn || awaitingDef;
  const call = r.isSpectator || secret ? null : luckCall(g, r.youId); // mình đang phải rút bài vì lá nào
  const targetBlock = (p) => it.targets?.[p.id] ?? null; // null: không phải lúc nhắm, '': nhắm được, chuỗi: lý do
  const skinsOf = (p) => r.players?.find((x) => x.id === p.id)?.skins || {};
  const portraitOf = (p) => (p.character?.id ? captainArt(p.character.id, skinsOf(p)) : Assets.lb.rolePortrait(p.role || 'hidden'));

  // Đường nhắm: từ mình tới các tàu nhắm được, hoặc từ tàu đang tấn công tới tàu phải đỡ
  const coordOf = (id) => seatCoords[ordered.findIndex((p) => p.id === id)];
  const line = (from, to, cls) => {
    const a = coordOf(from);
    const b = coordOf(to);
    return a && b && from !== to ? ['is-under', 'is-cord', 'is-twist'].map((k) => `<path class="lb-range-line ${cls} ${k}" data-from="${esc(from)}" data-to="${esc(to)}" d="${seatPath(a, b)}" />`).join('') : '';
  };
  const isHostile = PENDING_ATTACKS.includes(pendingType);
  const attackerId = pendingType === 'duel' ? g.pending.otherId || g.pending.attackerId : g.pending?.attackerId;
  const lines = g.winner ? '' : g.players.filter((p) => targetBlock(p) === '' && p.id !== me.id).map((p) => line(me.id, p.id, 'is-aim')).join('')
    + (isHostile ? line(attackerId, g.pending.targetId, 'is-attack') : '');
  const rangeLinesHtml = lines ? `<svg class="lb-range-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>` : '';

  const seats = ordered.map((p, i) => {
    const mine = p.id === me.id && !r.isSpectator; // mình luôn ngồi ở hướng 6 giờ
    const rp = r.players?.find((x) => x.id === p.id);
    // Ai cũng thấy mặt thuyền trưởng (kèm skin nếu có). Người thật có thêm ảnh đại diện ở góc khung, kể cả chính mình
    const avatarId = rp && !rp.isBot && (rp.userId || !p.isBot) ? rp.avatarId : null;
    const block = targetBlock(p);
    const reacting = g.phase === 'awaiting_response' && !g.winner;
    let status = null;
    if (block !== null) status = block ? { kind: 'blocked', text: block } : { kind: 'target', text: 'Chạm để nhắm' };
    else if (reacting && g.pending?.targetId === p.id) status = isHostile ? { kind: 'react', text: 'Phải đỡ' } : { kind: 'turn', text: pendingType === 'luck' ? 'Đang rút' : 'Đang chọn' };
    else if (reacting && isHostile && attackerId === p.id) status = { kind: 'attacker', text: 'Tấn công' };
    else if (g.turnPlayerId === p.id && !g.winner) status = { kind: 'turn', text: 'Đang đánh' };
    return renderSeat(p, {
      ...seatCoords[i],
      artSrc: portraitOf(p),
      ...shop.seatLook(skinsOf(p)),
      avatar: avatarId ? { src: resolveAvatarSrc(avatarId), isPixel: !isCustomAvatar(avatarId), cls: resolveAvatarFrameMeta(rp.frameId, 'hidden').cls } : null,
      status,
      presence: rp && !rp.isBot ? rp : null,
      idle: reacting && isHostile && !status && !mine,
      self: mine ? { handLimit: me.handLimit, usable: acting ? g.options?.inPlay : {}, selected: it.kind === 'inPlay' ? it.card.uid : null, call: call?.card } : null,
      statusIcon,
      byWeight,
      bubble: r.chatBubbles?.[p.id]?.text || '',
      Assets,
    });
  }).join('');

  // Lá phóng to giữa bàn: lá mình đang chọn, không thì lá đang tấn công
  const attackCard = isHostile && !g.winner && state.catalog?.cards?.find((x) => x.id === g.pending.cardId);
  const myPick = isMyTurn && (it.kind === 'card' || it.kind === 'inPlay') ? it.card : null;
  const revealed = (face) => ({ ...state.catalog?.cards?.find((c) => c.id === face.id), ...face });
  const jack = g.phase === 'play' && (g.lawReveal || g.jackReveal);
  const thirsty = g.activeEvent?.id === 'hn_thirst';
  const showcaseHtml = myPick
    ? renderShowcase({ faceHtml: renderPlayCard(faceFor(myPick, me)), caption: '', tone: it.reason ? 'warn' : 'mine' })
    : attackCard ? renderShowcase({ faceHtml: renderPlayCard({ ...faceFor(attackCard, g.players.find((p) => p.id === g.pending.attackerId)), suit: null, rank: '' }), caption: '', tone: awaitingDef ? 'danger' : 'wait' })
      : jack ? renderShowcase({ faceHtml: renderPlayCard(revealed(jack)), caption: (g.lawReveal ? 'Luật Hải Tặc' : captainName('base_ace_jack')) + ' · Lá thứ hai', tone: 'wait' }) : '';

  // Chợ Nổi: ai cũng thấy các lá còn lại, người đang chọn chạm một lá để xem to rồi mới lấy
  const pool = pendingType === 'trading_post' && !g.winner ? g.pending.pool || [] : [];
  const poolPick = awaitingDef ? pool.find((c) => c.uid === state.tpPickUid) : null;
  const marketCols = window.innerWidth <= 680 && pool.length > 4 ? Math.ceil(pool.length / 2) : pool.length;
  const marketHtml = pool.length ? `
    <div class="market ${awaitingDef ? 'is-mine' : ''}" data-key="market">
      <div class="market-row" style="--cols:${marketCols}">
        ${pool.map((c, i) => `<button type="button" class="${c.uid === poolPick?.uid ? 'is-picked' : ''}" data-key="mk-${esc(c.uid)}" data-tp-uid="${esc(c.uid)}" style="--i:${i}" aria-pressed="${c.uid === poolPick?.uid}" aria-label="${esc(c.nameVi)}">${renderPlayCard(c)}</button>`).join('')}
      </div>
      ${poolPick ? `<div class="market-view"><div>${renderPlayCard(poolPick)}</div><p><b>${esc(poolPick.nameVi)}</b>${esc(tidy(poolPick.descriptionVi))}</p></div>`
        : `<p class="market-hint">${awaitingDef ? 'Chạm một lá để xem công dụng' : `${esc(g.players.find((p) => p.id === g.pending.targetId)?.name || '')} đang chọn`}</p>`}
    </div>` : '';

  const inspectedPlayer = state.inspectedPlayerId ? g.players.find((x) => x.id === state.inspectedPlayerId) : null;
  const inspectedRoomP = inspectedPlayer ? r.players?.find((x) => x.id === inspectedPlayer.id) : null;
  const inspectedCharSrc = inspectedPlayer ? portraitOf(inspectedPlayer) : '';
  const inspectedAvSrc = inspectedPlayer
    ? resolveAvatarSrc(inspectedRoomP?.avatarId, inspectedPlayer.isBot ? Assets.lb.rolePortrait('bandit') : Assets.lb.rolePortrait('marshal'))
    : '';

  return `
    <div class="table-shell tb-expanded-arena">
      ${renderTopBoard({ g, room: r, open: Boolean(state.tableHeaderOpen), wordmark: Assets.wordmark('loan-bien', getLocale()), icon: Assets.icon, soundOn: settings.value('sfxEnabled'), tab: state.boardTab, who: state.boardWho, rules: () => quickRules(r, g.players.length, g), portraitOf, avatarOf: (p) => resolveAvatarSrc(p.avatarId) })}
      <div class="table-oval${showcaseHtml ? ' has-showcase' : ''}" id="lb-table-oval" data-seat-count="${ordered.length}" data-weather="${esc(g.activeEvent?.id || '')}" data-monster="${esc(g.activeMonster?.id || '')}" style="--stage-h:${liveOval?.clientHeight || 420}px;--seat-scale:${initLayout.seatScale};--deck-y:${initLayout.deckY}%;--deck-scale:${initLayout.deckScale};${Object.entries(midVars(initLayout.mid)).map(([k, v]) => `${k}:${v}`).join(';')}">
        <div class="weather-fx" aria-hidden="true"></div>
        <div class="dial" id="lb-dial" aria-hidden="true">
          <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" />${[45, 135, 225, 315].map((deg) => `<path d="M90 3l18 7-18 7 5-7Z" transform="rotate(${deg} 100 100)" />`).join('')}</svg>
          ${g.winner ? '' : '<i class="dial-hand"></i>'}
        </div>
        ${rangeLinesHtml}
        <div class="env-chips" aria-live="polite" aria-atomic="true">${renderEnvChips(g)}</div>
        ${renderWait(r)}
        ${showcaseHtml}
        ${renderPiles({ deckCount: g.deckCount, discardCount: g.discardCount || 0, last: g.lastDiscard || [], myTurn: isMyTurn, call: Boolean(call) })}
        ${seats}
        ${marketHtml}
      </div>
      ${renderWeatherBanner(g, state.weatherBanner)}
      ${settings.renderVoiceSheet()}
      ${deviceCheck.renderAsk()}
      ${g.winner ? '' : '<button type="button" class="wr-info mt-info" id="btn-table-guide" title="Hướng dẫn chơi" aria-label="Hướng dẫn chơi"></button>'}
      ${state.opening ? '' : guide.renderBook(awaitingDef ? 'Bạn cần phản ứng ngay' : isMyTurn ? 'Tới lượt bạn' : '')}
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
                <div class="char-card-who"><b>${esc(inspectedPlayer.name)}</b><small>${inspectedPlayer.role === 'hidden' ? 'Chưa lộ vai' : roleLabel(inspectedPlayer.role)}</small></div>
              </div>
              <button type="button" class="pg-x" id="btn-char-inspect-close" aria-label="Đóng">×</button>
            </div>
            <div class="char-card-stage">
              <div class="char-card-art-box">
                <img class="pixel-sprite" src="${inspectedCharSrc}" alt="${esc(inspectedPlayer.character?.name || 'Thuyền trưởng')}" />
                <span class="char-card-art-tag">THẺ NHÂN VẬT</span>
              </div>
              <div class="char-card-meta">
                <h4>${esc(inspectedPlayer.character?.name || 'Thuyền trưởng')}</h4>
                <div class="char-card-hp">Máu ${inspectedPlayer.hp}/${inspectedPlayer.maxHp}, trên tay ${inspectedPlayer.handCount} lá</div>
                <div class="char-card-ability">${esc(inspectedPlayer.character?.abilityVi || 'Không có mô tả kỹ năng.')}</div>
              </div>
            </div>
            ${(inspectedPlayer.inPlay || []).length ? `
              <ul class="inspect-gear">
                ${inspectedPlayer.inPlay.map((eq) => `<li><img src="${Assets.lb.cardArt(eq.id)}" alt="" /><span><b>${esc(eq.nameVi || eq.id)}</b>${esc(eq.descriptionVi || '')}</span></li>`).join('')}
              </ul>
            ` : ''}
            <div class="char-card-actions">
              ${inspectedPlayer.isBot || inspectedPlayer.id === r.youId ? '' : voice.muteButton(inspectedPlayer.id)}
              ${r.isSpectator ? `<button type="button" class="pg-btn" id="btn-orbit-to-inspected" data-player-id="${esc(inspectedPlayer.id)}">Xem từ ghế này</button>` : ''}
              <button type="button" class="pg-btn is-main" id="btn-char-inspect-ok">Đóng</button>
            </div>
          </div>
        </div>
      ` : ''}
      ${!secret && (awaitingDef || isMyTurn) ? renderEventChoice(g, me, state.eventMenu, state.eventPicks || [], renderPlayCard) : ''}
      ${awaitingDef && pendingType === 'draw_earl' ? `
        <div class="modal-bg" id="draw-earl-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${esc(captainName('base_lucky_earl'))}: chọn 1 lá</h3>
            <p class="tp-desc">${esc(g.pending.source)} · ${esc(luckOf(g.pending.luckCard).why)} Cả hai lá đều vào chồng bỏ.</p>
            <div class="tp-pool-grid">
              ${g.pending.cards.map((c) => `
                <button type="button" class="tp-card-btn is-card" data-draw-choice="${esc(JSON.stringify({ cardUid: c.uid }))}">
                  ${renderPlayCard(revealed(c))}<b>Chọn ${esc(checkLabel(c))}</b>
                </button>`).join('')}
            </div>
          </div>
        </div>` : ''}
      ${awaitingDef && pendingType === 'draw_carl' ? `
        <div class="modal-bg" id="draw-carl-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${captainName('base_sharp_carl')} · ${g.pending.keepOne ? 'Chọn 1 lá giữ lại' : 'Chọn 1 lá trả lại'}</h3>
            <p class="tp-desc">${g.pending.keepOne ? 'Các lá còn lại trở về đỉnh theo thứ tự cũ.' : 'Hai lá còn lại về tay bạn.'}</p>
            <div class="tp-pool-grid">
              ${(g.pending?.cards || []).map((pc) => `
                <button type="button" class="tp-card-btn is-card" data-carl-return-uid="${pc.uid}" aria-label="${esc(pc.nameVi)}">${renderPlayCard(pc)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'draw_pedro' ? (() => {
        const td = g.pending?.topDiscard;
        return `
        <div class="modal-bg" id="draw-pedro-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${captainName('base_vulture_pedro')}: lấy lá đầu tiên ở đâu?</h3>
            <p class="tp-desc">${thirsty ? 'Cạn Nước Ngọt chỉ cho rút 1 lá.' : 'Lá thứ hai luôn rút từ chồng bài úp.'}</p>
            <div class="tp-pool-grid">
              ${td ? `
                <button type="button" class="tp-card-btn is-card" data-pedro-choice="discard">${renderPlayCard(td)}<b>Nhặt từ chồng bỏ</b></button>
              ` : ''}
              <button type="button" class="tp-card-btn is-card" data-pedro-choice="deck">${renderCardBack()}<b>Rút chồng bài</b></button>
            </div>
          </div>
        </div>`;
      })() : ''}
      ${awaitingDef && pendingType === 'draw_jesse' ? `
        <div class="modal-bg" id="draw-jesse-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${captainName('base_pickpocket_jesse')}: lấy lá đầu tiên ở đâu?</h3>
            <p class="tp-desc">${thirsty ? 'Móc 1 lá hoặc rút 1 lá từ chồng bài.' : 'Móc 1 lá bất kỳ trên tay một tàu, lá thứ hai rút từ chồng bài. Hoặc rút cả 2 lá từ chồng bài.'}</p>
            <div class="copy-list">
              ${(g.pending?.candidates || []).map((cand) => {
                const cp = g.players.find((x) => x.id === cand.id);
                return `<button type="button" class="copy-row" data-jesse-target="${esc(cand.id)}"><img src="${cp ? portraitOf(cp) : Assets.lb.cardArt('deck_back')}" alt="" /><span><b>${esc(cand.name)}</b><small>${cand.handCount} lá trên tay</small></span></button>`;
              }).join('')}
            </div>
            <button type="button" class="dt-btn ghost" id="btn-jesse-from-deck">Rút ${thirsty ? 1 : 2} lá từ chồng bài</button>
          </div>
        </div>
      ` : ''}
      ${awaitingDef && pendingType === 'draw_pat' ? `
        <div class="modal-bg" id="draw-pat-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${captainName('dc_scout_pat')}: lấy 1 lá trước mặt tàu khác</h3>
            <p class="tp-desc">Lấy một lá dưới đây thay cho việc rút bài, hoặc rút ${thirsty ? 1 : 2} lá.</p>
            <div class="tp-pool-grid">
              ${(g.pending?.candidates || []).map((cand) => `
                <button type="button" class="tp-card-btn is-card" data-draw-choice="${esc(JSON.stringify({ cardUid: cand.cardUid }))}">${renderPlayCard(cand.card)}<b>${esc(cand.name)}</b></button>`).join('')}
            </div>
            <button type="button" class="dt-btn ghost" data-draw-choice="{}">Rút ${thirsty ? 1 : 2} lá</button>
          </div>
        </div>` : ''}
      ${awaitingDef && pendingType === 'copy_captain' ? `
        <div class="modal-bg" id="copy-captain-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">${captainName('dc_mirror_vera')}: lượt này dùng kỹ năng của ai?</h3>
            <div class="copy-list">
              ${(g.pending?.candidates || []).map((cand) => `
                <button type="button" class="copy-row" data-draw-choice="${esc(JSON.stringify({ targetId: cand.id }))}">
                  <img src="${captainArt(cand.captainId)}" alt="" />
                  <span><b>${esc(cand.captain)}</b><small>${esc(cand.abilityVi)}</small></span>
                </button>`).join('')}
            </div>
          </div>
        </div>` : ''}
      ${awaitingDef && pendingType === 'save_death' && it.kind !== 'ability' ? (() => {
        const needed = g.pending?.needed || 1;
        const canRum = Boolean(g.pending?.canRum);
        const canSid = Boolean(g.pending?.canSid);
        return `
        <div class="modal-bg" id="save-death-bg">
          <div class="sim-modal-card tp-modal is-dying">
            <h3 class="tp-title">Tàu của bạn sắp chìm!</h3>
            <p class="tp-desc">Hồi thêm <b>${needed} máu</b> ngay bây giờ để ở lại trận.</p>
            <div class="tp-choices">
              ${canRum ? `<button type="button" class="dt-btn primary" id="btn-save-use-rum">Uống ${cardName('whiskey')}, hồi ${me.character?.id === 'dc_brawler_joe' ? 2 : 1} máu</button>` : ''}
              ${canSid ? `<button type="button" class="dt-btn primary" id="btn-save-use-sid">Bỏ 2 lá, hồi 1 máu</button>` : ''}
              <button type="button" class="dt-btn ghost" id="btn-save-accept-death">Chịu chìm tàu</button>
            </div>
          </div>
        </div>`;
      })() : ''}
      ${state.pickTarget ? (() => {
        const tp = g.players.find((x) => x.id === state.pickTarget.targetId);
        if (!tp) return '';
        return `
        <div class="modal-bg" id="pick-target-bg">
          <div class="sim-modal-card tp-modal">
            <h3 class="tp-title">Chọn lá của ${esc(tp.name)}</h3>
            <div class="tp-pool-grid">
              ${tp.handCount > 0 && it.opt?.pick !== 'inPlay' ? `<button type="button" class="tp-card-btn is-card" data-pick-zone="hand">${renderCardBack()}<b>1 trong ${tp.handCount} lá trên tay</b></button>` : ''}
              ${tp.inPlay.map((eq) => `<button type="button" class="tp-card-btn is-card" data-pick-zone="inPlay" data-pick-uid="${esc(eq.uid)}" aria-label="${esc(eq.nameVi)}">${renderPlayCard(eq)}<b>Trước tàu</b></button>`).join('')}
            </div>
            <button type="button" class="dt-btn ghost" id="btn-pick-cancel">Hủy</button>
          </div>
        </div>`;
      })() : ''}
      ${g.winner ? '' : `<div class="mt-dock" data-key="dock">${renderNews(g)}${roomChat.renderTable()}<div class="mt-dock-bar">${voiceButtons('mt-btn')}<button type="button" class="mt-btn" data-rc="toggle" aria-pressed="${roomChat.isOpen()}" aria-label="Chat trong bàn" title="Chat"><img src="${Assets.icon('chat')}" alt="" />${roomChat.badge()}</button></div></div>`}
      ${(() => {
        if (g.winner) return '';
        if (!me.alive && !r.isSpectator) return `<div class="hand-tray is-sunk">${renderSunk(me, g, portraitOf(me))}</div>`;
        const isModalPending = PENDING_DIALOGS.includes(pendingType);
        const picking = isPicking(it) || it.kind === 'discard' || it.kind === 'ability';
        const canUse = (c) => acting && (picking || !isModalPending) && canTap(it, c);
        const turnKey = `${g.roundNumber || 1}:${g.turnPlayerId || ''}:${g.phase || ''}:${g.pending?.targetId || ''}`;
        if (state._watchTurnKey !== turnKey) {
          state._watchTurnKey = turnKey;
          state._localTurnDeadline = r.held || r.wait ? null : Date.now() + (g.phase === 'awaiting_response' ? 15000 : 30000);
        }
        const deadline = r.wait ? null : (g.phase === 'awaiting_response' && r.responseDeadlineAt) || r.turnDeadlineAt || state._localTurnDeadline;
        const timeLeft = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
        const prompt = secret ? { tone: 'warn', title: 'Đang lật bài', sub: 'Chờ lá ngửa mặt.' } : describeTurn({
          g, me, isMyTurn, lastLog, it,
          isSpectator: Boolean(r.isSpectator),
          isMyResponse: awaitingDef,
          canRespond: awaitingDef && [...me.hand, ...me.inPlay].some((c) => (g.options?.cards?.[c.uid] || g.options?.inPlay?.[c.uid])?.ok),
        });
        const actor = r.players?.find((p) => p.id === (g.phase === 'awaiting_response' ? g.pending?.targetId : g.turnPlayerId));
        if (actor && actor.id !== r.youId && !actor.isBot && !actor.auto && linkLabel(actor)) prompt.sub = `${actor.name} ${actor.link === 'lost' ? 'vừa mất mạng' : 'đang tạm rời'}. Bàn chờ họ quay lại.`;
        if (r.isSpectator) return `<div class="hand-tray is-watching">${renderPrompt(prompt)}</div>`;

        // Ba ô cố định: trái là phụ, giữa là chính, phải là kết thúc. Nút không bao giờ đổi chỗ khi trạng thái đổi.
        const btn = (id, label, kind = '', disabled = false) => `<button type="button" class="dt-btn ${kind}" id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`;
        let slots = ['', '', ''];
        if (it.kind === 'ability' || it.kind === 'discard') {
          const full = it.picked.length >= it.need;
          slots = [
            btn('btn-cancel-sel', 'Hủy', 'ghost'),
            it.targets ? '' : btn('btn-confirm-play', it.kind === 'discard' ? (full ? `Giữ ${it.need}, bỏ ${it.drop.length}` : `Giữ ${it.picked.length}/${it.need} lá`) : it.need ? `Dùng ${it.picked.length}/${it.need}` : 'Dùng', '', !full),
            '',
          ];
        } else if (secret) {
          slots = ['', '', '']; // đang lật, chưa ai biết kết quả
        } else if (call?.forced) {
          slots = ['', btn('btn-luck', 'Rút bài', 'is-call'), ''];
        } else if (awaitingDef && !isModalPending) {
          const loss = g.pending.eventId === 'afoc_ricochet' ? 'Bỏ lá bị nhắm' : g.pending.eventId === 'afoc_russian_roulette' ? 'Chịu mất 2 máu' : 'Chịu mất 1 máu';
          const answer = { duel: 'Đáp trả', aoe_quickdraw: 'Đẩy lùi' }[pendingType] || 'Né đòn';
          slots = [
            call ? btn('btn-luck', g.pending.barrelsLeft > 1 ? `Lật vỏ thép (${g.pending.barrelsLeft})` : 'Lật vỏ thép', 'is-call') : '',
            btn('btn-confirm-def', answer, '', !(it.card && it.opt?.ok)),
            btn('btn-take-hit', loss, 'danger'),
          ];
        } else if (awaitingDef && pendingType === 'trading_post') {
          slots = ['', btn('btn-tp-take', 'Lấy lá này', '', !poolPick), ''];
        } else if (isMyTurn) {
          slots = [
            it.card ? btn('btn-cancel-sel', 'Bỏ chọn', 'ghost') : g.options?.event ? btn('btn-event-play', esc(g.activeEvent.nameVi)) : '',
            it.card && !it.targets && !it.reason ? btn('btn-confirm-play', it.need ? `Đánh ${it.picked.length}/${it.need}` : 'Đánh lá này', '', !isReady(it)) : '',
            btn('btn-end-turn', 'Hết lượt', it.card ? 'ghost' : ''),
          ];
        }
        const abilityOpt = (acting || g.options?.mode === 'wait') && (g.options?.abilities || [])[0];
        const ability = abilityOpt ? { ...abilityOpt, on: it.kind === 'ability' } : null;
        return `
      ${r.players?.find((p) => p.id === r.youId)?.auto ? '<div class="mt-auto" data-key="auto"><p><b>Máy đang chơi hộ bạn</b>Cả bàn đã đồng ý lúc bạn vắng.</p><button type="button" class="dt-btn" id="btn-im-back">Tôi chơi tiếp</button></div>' : ''}
      <div class="hand-tray ${isMyTurn ? 'is-my-turn' : awaitingDef ? 'is-under-attack' : ''}">
        <button type="button" class="me-role is-${me.role === 'bandit' ? 'bandit' : me.role === 'drifter' ? 'drifter' : 'law'}" id="btn-my-role" aria-label="Vai của bạn: ${esc(roleName(me.role))}. Chạm để xem mục tiêu" title="Xem vai và mục tiêu"><img src="${Assets.lb.rolePortrait(me.role)}" alt="" /><b>${esc(roleShortName(me.role))}</b></button>
        <div class="tray-head">
          <span class="me-timer ${timeLeft !== null && timeLeft <= 5 ? 'urgent' : ''}" id="tb-watch-timer" title="Thời gian còn lại"><b id="tb-watch-num">${timeLeft === null ? '' : `${timeLeft}s`}</b></span>
          ${renderPrompt(prompt)}
          ${ability ? `<button type="button" class="me-ability ${ability.ok ? 'is-live' : ''} ${ability.on ? 'is-on' : ''}" id="btn-ability" title="${esc(ability.reason || ability.labelVi)}">${esc(ability.labelVi)}</button>` : ''}
        </div>
        <div class="hand-scroll ${handLay.stacked ? 'is-stacked' : ''} ${pool.length ? 'is-resting' : ''}" style="--hand-gap:${handLay.gap};--hand-card-w:${handLay.cardW}px;--hand-step:${handLay.step}px">
          ${me.hand.map((c, idx) => renderHandCard(faceFor(c, me), {
            fan: handLay.fan(idx),
            playable: it.kind !== 'discard' && canUse(c),
            dim: it.kind === 'discard' ? !isPicking(it) && it.drop.includes(c.uid) : acting && (picking || !isModalPending) && !canUse(c) && it.card?.uid !== c.uid,
            discarding: it.kind !== 'discard' && it.picked.includes(c.uid),
            keeping: it.kind === 'discard' && it.picked.includes(c.uid),
            selected: it.card?.uid === c.uid,
            label: handLay.stacked ? cardShortName(c.id) || c.nameVi : '',
            tip: c.descriptionVi || '',
          })).join('') || '<p class="hand-empty">Bạn hết bài trên tay. Đầu lượt sau bạn rút 2 lá.</p>'}
        </div>
        <div class="hand-action-bar">
          ${slots.map((b) => `<div class="act-slot">${b}</div>`).join('')}
        </div>
      </div>`;
      })()}
    </div>
    ${state.zoomedCard ? (() => {
      const zc = state.zoomedCard;
      return `
        <div class="modal-bg lb-zoom-backdrop" id="lb-card-zoom-modal">
          <div class="lb-zoom-shell" role="dialog" aria-modal="true" aria-label="Soi lá bài ${esc(zc.nameVi || zc.id)}">
            <div class="lb-zoom-face">${renderPlayCard(me.hand.some((c) => c.uid === zc.uid) ? faceFor(zc, me) : zc)}</div>
            <p class="lb-zoom-desc">${esc(zc.descriptionVi || '')}</p>
            ${gearZoomFoot(zc, g, r.youId)}
            <div class="lb-zoom-hint">Chạm ra ngoài để đóng · Giữ 0.3s hoặc chuột phải vào lá bất kỳ để soi</div>
          </div>
        </div>
      `;
    })() : ''}
    ${state.showReveal && !r.isSpectator ? (() => {
      const roleKey = ['marshal', 'deputy', 'bandit', 'drifter'].includes(me.role) ? me.role : 'drifter';
      return renderOpening({ me, roleKey, role: roleCard(roleKey), expansions: (r.enabledExpansions || []).filter((id) => id !== 'base').map((id) => state.catalog?.expansions?.find((e) => e.id === id)?.nameVi).filter(Boolean), opening: state.opening, crew: ordered, youId: r.youId, art: portraitOf });
    })() : ''}
  `;
}

const findGameRecord = (gameId) => games.get(gameId);

let portalTransitionBusy = false;

/** Màu và phụ đề trang của một trò, lấy từ game.config.json nên trò mới không cần thêm gì ở đây. */
function getGameVisualMeta(gameId) {
  const g = findGameRecord(gameId);
  const color = g?.accentColor || '#c9963e';
  return {
    glow: `color-mix(in srgb, ${color} 42%, transparent)`,
    border: color,
    mascot: Assets.mascot(g?.slug),
    subtitle: [g?.categoryVi, g && games.size(g)].filter(Boolean).join(' · '),
  };
}

function openGameWithTransition(gameId, sourceEl) {
  if (portalTransitionBusy) return;
  const g = findGameRecord(gameId);
  if (!g) return;
  portalTransitionBusy = true;
  sfx('open_game');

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
              <span>${games.size(g)}</span>
            </div>
            <div class="tb-spec-cell">
              ${isMaSoi ? ICONS.moon : isLoanBien ? ICONS.anchor : ICONS.swords}
              <span>${isLoanBien ? '80 lá chuẩn BANG!' : (isMaSoi ? (state.maSoiPreviewPhase === 'day' ? 'Pha Ngày' : 'Pha Đêm') : 'Chuẩn Tụ Bàn')}</span>
            </div>
          </div>
          <div class="tb-hero-actions">
            ${g.isPlayable
              ? `<button type="button" class="tb-btn-gold" id="btn-game-create-room">${ICONS.swords}<span>TẠO BÀN ${esc(g.name.toUpperCase())}</span></button>
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Luật chơi</span></button>`
              : `<button type="button" class="tb-btn-gold" data-hb="follow" data-id="${esc(g.id)}">${ICONS.bell}<span>${state.account?.settings?.followGames?.includes(g.id) ? 'Đã hẹn báo' : 'Báo tôi khi ra mắt'}</span></button>
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Xem trước luật chơi</span></button>`}
          </div>
        </div>
        <img class="tb-game-hero-mascot" src="${meta.mascot}" alt="Mascot 32-bit" />
      </section>

      <div class="tb-game-detail-grid">
        <section class="tb-panel tb-game-panel-painted">
          <div class="tb-board-head">
            <h3 class="pg-carve">${g.isPlayable ? `Bàn đang mở (${gameRooms.length})` : 'Giới thiệu'}</h3>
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
            <h3 class="pg-carve">Cửa hàng</h3>
            <span class="tb-shop-sub-tag">Ngoại trang riêng</span>
          </div>
          <div class="tb-game-shop-body">
            ${shop.renderShelf(gameId)}
          </div>
        </section>
      </div>
    </div>
  `;
}

/** Góc phải thanh trên: xu và ngọc; chưa có tài khoản Google thì có nút đăng nhập, khách chưa mở tài khoản thì chỉ có nút đó. */
function renderWallet() {
  const { gold = 0, gem = 0 } = walletOf();
  return `
      <div class="tb-wallet-group">
        ${isEphemeralGuest() ? '' : `
          <button type="button" class="tb-wallet-pill" data-nav="shop" aria-label="${Number(gold).toLocaleString('vi-VN')} xu, mở Cửa hàng">${ICONS.coin}<span>${Number(gold).toLocaleString('vi-VN')}</span></button>
          <button type="button" class="tb-wallet-pill" data-nav="shop" aria-label="${Number(gem).toLocaleString('vi-VN')} ngọc, mở Cửa hàng">${ICONS.gem}<span>${Number(gem).toLocaleString('vi-VN')}</span></button>`}
        ${isMember() ? '' : signInPlate(isEphemeralGuest() ? '' : 'is-tight')}
      </div>`;
}

function renderMobileSubTopbar(title) {
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, Assets.lb.rolePortrait('marshal'));
  return `
    <header class="tb-hub-topbar tb-subpage-mobile-bar">
      <div class="tb-brand-left">
        <button type="button" class="tb-mobile-menu-btn" id="btn-mobile-nav-top" aria-label="Mở menu">${ICONS.menu}</button>
        <img class="tb-top-mascot" src="${Assets.mascot('base')}" width="36" height="36" alt="Tụ Bàn" />
        <div class="tb-brand-title-wrap">
          <h1 class="pg-bar-title pg-carve">${esc(title)}</h1>
        </div>
      </div>
      ${renderWallet()}
    </header>
  `;
}

function renderSecondary() {
  if (state.nav === 'game' && state.activeGameId) {
    return renderGamePage(state.activeGameId);
  }
  const subBarTitles = {
    guide: 'Hướng dẫn',
    daily: 'Nhiệm vụ',
    rank: 'Xếp hạng',
    friends: 'Bạn bè',
    profile: 'Hồ sơ',
  };
  const mobileBar = subBarTitles[state.nav] ? renderMobileSubTopbar(subBarTitles[state.nav]) : '';
  const body = renderSecondaryInner();
  return `${mobileBar}${body}`;
}

function renderSecondaryInner() {
  if (state.nav === 'shop') {
    return shop.renderPage();
  }
  if (state.nav === 'guide') return guide.renderPage();
  if (state.nav === 'daily') return missions.renderPage();
  if (state.nav === 'rank') return ranking.renderPage();
  if (state.nav === 'friends') return friends.renderPage();
  if (state.nav === 'profile') return profile.renderPage();
  return '';
}

/** Tin thời gian thực có thể tới lúc người chơi đang gõ: giữ nguyên ô đang gõ, con trỏ và vị trí cuộn. */
function render() {
  const el = document.activeElement;
  const typing = el?.id && el.matches('input:not([type=checkbox]):not([type=radio]), textarea') ? { id: el.id, value: el.value, at: el.selectionStart } : null;
  const SCROLL = '.tb-modal-body, .pop-body, .tk-list, .shop-scroll, .pg-sheet-body, .pf-form, .gm-shelf, .gc-row, .nt-scroll';
  const tops = _tbViewKeyNow() === _tbLastViewKey ? [...document.querySelectorAll(SCROLL)].map((x) => [x.className, x.scrollTop, x.scrollLeft]) : [];
  paint();
  voice.paint();
  for (const [cls, top, left] of tops) if (top || left) { const same = [...document.querySelectorAll(SCROLL)].find((x) => x.className === cls); if (same) { same.scrollTop = top; same.scrollLeft = left; } }
  roomChat.follow();
  if (_tbViewChanged) games.reveal();
  const next = typing && document.getElementById(typing.id);
  if (!next || next === document.activeElement) return;
  next.value = typing.value;
  next.focus({ preventScroll: true });
  try { next.setSelectionRange(typing.at, typing.at); } catch {}
}

function _tbViewKeyNow() {
  if (state.room?.game) return `game_match:${state.room.roomCode}`;
  if (state.room && !state.roomMinimized) return `wait:${state.room.roomCode}`;
  return `hub:${state.nav}:${state.nav === 'shop' ? shop.viewKey() : state.activeGameId || ''}`;
}

let tableBinds = new AbortController();
let cardHold = null; // đang giữ tay trên một lá để soi
function paint() {
  if (!state.account) {
    state.account = createEphemeralGuest();
  }

  const nextViewKey = _tbViewKeyNow();
  _tbViewChanged = nextViewKey !== _tbLastViewKey;
  _tbLastViewKey = nextViewKey;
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

  shop.dressTable(state.room?.game ? state.room.gameId || 'loan-bien' : null);

  if (state.room?.game) {
    syncToastDom();
    const handWas = handPlay.before();
    patch(appEl, renderTabletop());
    handPlay.settle(handWas, dealHand);
    summary.sync();
    tableBinds.abort(); // nút giữ nguyên qua các lần vẽ nên gỡ tay nghe cũ trước khi gắn tay nghe mới
    tableBinds = new AbortController();
    const on = (el, type, fn, opts = {}) => el?.addEventListener(type, fn, { ...opts, signal: tableBinds.signal });
    const ovalEl = document.getElementById('lb-table-oval');
    if (ovalEl) {
      const getTableCtx = () => {
        const curRoom = state.room;
        const curGame = (state.secret && Date.now() < state.secret.until && state.secret.game) || curRoom?.game;
        if (!curGame) return null;
        const curMe = curGame.players.find((p) => p.id === curRoom.youId) || curGame.players[0];
        const ord = orderPlayersClockwise(curGame.players, curMe.id, state.tableViewOffset || 0);
        return { orderedPlayers: ord, turnId: curGame.turnPlayerId, reactId: curGame.phase === 'awaiting_response' ? curGame.pending?.targetId : null };
      };
      observeTableStage(ovalEl, getTableCtx);
    }
    const rotateOrbit = (delta) => {
      const n = state.room?.game?.players?.length || 1;
      state.tableViewOffset = (((state.tableViewOffset || 0) + delta) % n + n) % n;
      tableEvents.emit('perspective_rotated', { viewOffset: state.tableViewOffset });
      render();
    };
    on(document.getElementById('btn-orbit-cw'), 'click', () => rotateOrbit(1));
    on(document.getElementById('btn-orbit-ccw'), 'click', () => rotateOrbit(-1));
    on(document.getElementById('btn-orbit-reset'), 'click', () => {
      state.tableViewOffset = 0;
      tableEvents.emit('perspective_rotated', { viewOffset: 0 });
      render();
    });
    on(document.getElementById('btn-char-inspect-close'), 'click', () => { state.inspectedPlayerId = null; render(); });
    on(document.getElementById('btn-char-inspect-ok'), 'click', () => { state.inspectedPlayerId = null; render(); });
    on(document.getElementById('char-inspect-bg'), 'click', (e) => {
      if (e.target.id === 'char-inspect-bg') { state.inspectedPlayerId = null; render(); }
    });
    on(document.getElementById('btn-orbit-to-inspected'), 'click', (e) => {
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
    on(document.getElementById('btn-copy-table-code'), 'click', () => navigator.clipboard?.writeText(state.room.roomCode).then(() => notify('Đã sao chép mã phòng.'), () => notify(`Mã phòng: ${state.room.roomCode}`)));
    document.querySelectorAll('#btn-im-back, #btn-still-here').forEach((el) => on(el, 'click', () => wsSend({ type: 'im_back' })));
    document.querySelectorAll('[data-absent-vote]').forEach((el) => on(el, 'click', () => { sfx('ui_tap'); wsSend({ type: 'absent_vote', yes: el.dataset.absentVote === '1' }); }));
    on(document.getElementById('lb-card-zoom-modal'), 'click', (e) => {
      const other = e.target.closest?.('[data-zoom-uid]')?.dataset.zoomUid; // xem trang bị khác của cùng một tàu
      state.zoomedCard = (other && state.room?.game?.players.flatMap((p) => p.inPlay).find((c) => c.uid === other)) || null;
      render();
    });
    on(document.getElementById('lb-discard-pile'), 'click', () => {
      const topDc = state.room?.game?.lastDiscard?.[0];
      if (topDc) {
        state.zoomedCard = topDc;
        render();
      }
    });
    document.querySelectorAll('.gear-badge[data-eq-pid]').forEach((eqBtn) => {
      on(eqBtn, 'click', (e) => {
        if (tableIntent().targets && eqBtn.dataset.eqPid !== state.room.youId) return; // đang nhắm: chạm trúng hình trang bị cũng là chạm tàu
        e.stopPropagation();
        const pid = eqBtn.dataset.eqPid;
        const eqUid = eqBtn.dataset.eqUid;
        const owner = state.room?.game?.players?.find((p) => p.id === pid);
        const eqCard = owner?.inPlay?.find((c) => (c.uid || c.id) === eqUid);
        if (eqCard && pid === state.room.youId && luckCall(state.room.game, pid)?.card === eqCard.id && drawLuck()) return;
        if (eqCard && pid === state.room.youId && state.room.game.options?.inPlay?.[eqUid]?.ok) {
          const again = state.selectedCardUid === eqUid;
          clearIntent();
          if (!again) state.selectedCardUid = eqUid;
          return render();
        }
        if (eqCard) {
          state.zoomedCard = eqCard;
          render();
        }
      });
    });
    // Long-press (320ms on mobile) OR Right-Click on any Hand Card -> Card Zoom Inspector
    document.querySelectorAll('.lb-hand-card[data-card]').forEach((cardEl) => {
      const openZoom = () => {
        const uid = cardEl.dataset.card;
        const meNow = state.room?.game?.players?.find((p) => p.id === state.room?.youId);
        const found = meNow?.hand?.find((c) => c.uid === uid);
        if (found) {
          state.zoomedCard = found;
          render();
        }
      };
      on(cardEl, 'contextmenu', (e) => {
        e.preventDefault();
        openZoom();
      });
      on(cardEl, 'touchstart', () => {
        clearTimeout(cardHold);
        cardHold = setTimeout(openZoom, 320);
      }, { passive: true });
      const clearHold = () => clearTimeout(cardHold);
      on(cardEl, 'touchend', clearHold, { passive: true });
      on(cardEl, 'touchmove', clearHold, { passive: true });
      on(cardEl, 'touchcancel', clearHold, { passive: true });
    });
    on(document.getElementById('btn-table-back'), 'click', () => { state.tableHeaderOpen = false; wsSend({ type: 'leave_room' }); });
    on(document.getElementById('lb-draw-deck'), 'click', (e) => {
      if (drawLuck()) return;
      riffle(e.currentTarget);
      sfx('deck_tap');
      const gg = state.room?.game;
      if (gg) notify(`Chồng rút còn ${gg.deckCount} lá · Chồng bỏ ${gg.discardCount || 0} lá`);
    });
    on(document.getElementById('btn-leave-room'), 'click', () => wsSend({ type: 'leave_room' }));
    const toggleFullscreen = () => {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch {}
    };
    on(document.getElementById('btn-fullscreen-toggle'), 'click', toggleFullscreen);
    on(document.getElementById('btn-sound-toggle'), 'click', () => { settings.set('sfxEnabled', !settings.value('sfxEnabled')); sfx('ui_tap'); render(); });
    on(document.getElementById('btn-luck'), 'click', drawLuck);
    on(document.getElementById('btn-peek-role'), 'click', () => { state.tableHeaderOpen = false; state.showReveal = true; render(); });
    const closeReveal = () => { if (state.opening) return wsSend({ type: 'opening_ready' }); state.showReveal = false; render(); };
    on(document.getElementById('btn-reveal-enter'), 'click', (e) => { e.stopPropagation(); closeReveal(); });
    on(document.getElementById('reveal-modal'), 'click', (e) => { if (!state.opening && !e.target.closest('.op-cards, .op-goal')) closeReveal(); });
    const safeSend = wsSend; // wsSend tự bỏ cú bấm đúp cùng một nước, nên không chặn nước khác bấm nhanh ngay sau đó
    document.querySelectorAll('[data-tp-uid]').forEach((b) => on(b, 'click', () => {
      sfx('card_select');
      state.tpPickUid = b.dataset.tpUid;
      render();
    }));
    on(document.getElementById('btn-tp-take'), 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'respond_attack', cardUid: state.tpPickUid });
      state.tpPickUid = null;
    });
    document.querySelectorAll('[data-carl-return-uid]').forEach((b) => on(b, 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'choose_draw', choice: { returnUid: b.dataset.carlReturnUid } });
    }));
    document.querySelectorAll('[data-pedro-choice]').forEach((b) => on(b, 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'choose_draw', choice: { fromDiscard: b.dataset.pedroChoice === 'discard' } });
    }));
    document.querySelectorAll('[data-jesse-target]').forEach((b) => on(b, 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'choose_draw', choice: { targetId: b.dataset.jesseTarget } });
    }));
    on(document.getElementById('btn-jesse-from-deck'), 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'choose_draw', choice: { fromDeck: true } });
    });
    on(document.getElementById('btn-save-use-rum'), 'click', () => {
      sfx('heal_confirm');
      safeSend({ type: 'save_death', action: 'use_rum' });
    });
    on(document.getElementById('btn-save-use-sid'), 'click', () => { state.abilityPick = true; state.pickedUids = []; render(); });
    on(document.getElementById('btn-save-accept-death'), 'click', () => {
      safeSend({ type: 'save_death', action: 'accept_death' });
    });
    document.querySelectorAll('[data-draw-choice]').forEach((b) => on(b, 'click', () => {
      sfx('card_choose');
      safeSend({ type: 'choose_draw', choice: JSON.parse(b.dataset.drawChoice) });
    }));
    on(document.getElementById('btn-table-guide'), 'click', openRoomGuide);
    on(document.getElementById('btn-ability'), 'click', () => {
      const opt = state.room.game.options?.abilities?.[0];
      if (!opt?.ok) return notify(opt?.reason || 'Chưa dùng được kỹ năng này.');
      const on = !state.abilityPick;
      clearIntent();
      state.abilityPick = on;
      render();
    });
    const send = sendIntent;
    on(document.getElementById('btn-pick-cancel'), 'click', () => { state.pickTarget = null; render(); });
    document.querySelectorAll('[data-pick-zone]').forEach((b) => on(b, 'click', () => {
      if (!state.pickTarget) return;
      send(state.pickTarget.targetId, b.dataset.pickZone === 'inPlay' ? { zone: 'inPlay', cardUid: b.dataset.pickUid } : { zone: 'hand' });
    }));
    on(document.getElementById('btn-my-role'), 'click', () => { state.showReveal = true; render(); });
    const openEvent = () => {
      clearIntent();
      state.eventMenu = state.room.game.activeEvent.id;
      render();
    };
    on(document.getElementById('btn-event-play'), 'click', openEvent);
    on(document.getElementById('btn-event-back'), 'click', () => { clearIntent(); render(); });
    document.querySelectorAll('[data-event-pick]').forEach((b) => on(b, 'click', () => {
      const uid = b.dataset.eventPick;
      const picked = state.eventPicks || [];
      state.eventPicks = picked.includes(uid) ? picked.filter((id) => id !== uid) : [...picked, uid];
      sfx('card_select');
      render();
    }));
    document.querySelectorAll('[data-event-send]').forEach((b) => on(b, 'click', () => {
      const msg = JSON.parse(b.dataset.eventSend);
      clearIntent();
      safeSend(msg);
    }));
    on(document.getElementById('btn-end-turn'), 'click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      clearIntent();
      const game = state.room.game;
      if (game.options?.requiredUid) {
        state.selectedCardUid = game.options.requiredUid;
        render();
        return notify('Luật Hải Tặc yêu cầu chơi lá đã công khai.');
      }
      if (me && game.activeEvent?.id === 'afoc_abandoned_mine' && me.hand.length > me.handLimit) return openEvent();
      if (me && me.handLimit > 0 && me.hand.length > me.handLimit) { // giữ 0 lá thì không có gì để chọn
        state.discardPick = true;
        link.send({ type: 'keep_cards', uids: [] }); // chọn lại từ đầu
        return render();
      }
      safeSend({ type: 'end_turn' });
    });
    on(document.getElementById('btn-take-hit'), 'click', () => safeSend({ type: 'respond_attack' }));
    on(document.getElementById('btn-cancel-sel'), 'click', () => { if (state.discardPick) link.send({ type: 'keep_cards', uids: [] }); clearIntent(); render(); });
    on(document.getElementById('btn-confirm-play'), 'click', () => { if (isReady(tableIntent())) send(); });
    on(document.getElementById('btn-confirm-def'), 'click', confirmAnswer);
    document.querySelectorAll('[data-card]').forEach((el) => on(el, 'click', () => tapCard(el.dataset.card)));
    document.querySelectorAll('[data-env]').forEach((el) => on(el, 'click', () => {
      state.weatherBanner = el.dataset.env;
      render();
      document.getElementById('btn-weather-banner-close')?.focus({ preventScroll: true });
    }));
    on(document.getElementById('btn-weather-banner-close'), 'click', closeWeatherBanner);
    on(document.getElementById('btn-weather-banner-ok'), 'click', closeWeatherBanner);
    on(document.getElementById('lb-weather-banner-wrap'), 'click', (e) => {
      if (e.target.id === 'lb-weather-banner-wrap') closeWeatherBanner();
    });
    on(document.getElementById('lb-weather-banner-wrap'), 'keydown', (e) => {
      if (e.key === 'Escape') return closeWeatherBanner();
      if (e.key !== 'Tab') return;
      const close = document.getElementById('btn-weather-banner-close');
      const ok = document.getElementById('btn-weather-banner-ok');
      if (e.shiftKey ? e.target === close : e.target === ok) {
        e.preventDefault();
        (e.shiftKey ? ok : close).focus();
      }
    });
    document.querySelectorAll('[data-seat]').forEach((el) => on(el, 'click', () => {
      const seatId = el.dataset.seat;
      if (tableIntent().targets) return void aimAt(seatId);
      if (seatId === state.room.youId) state.showReveal = true;
      else state.inspectedPlayerId = seatId;
      tableEvents.emit('seat_inspected', { playerId: seatId });
      render();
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
        <b>${esc(state.room.roomCode)}</b>
        <small>${state.room.players?.length || 1}/${state.room.maxPlayers} người</small>
      </div>
      <div class="tb-return-room-actions">
        <button type="button" class="tb-btn-emerald" id="btn-return-room">Quay lại phòng</button>
        <button type="button" class="tb-btn-crimson" id="btn-return-leave">Rời phòng</button>
      </div>
    </div>
  ` : '';
  const playReady = inWaitingRoom ? readyFx.track(state.room) : null;
  if (!inWaitingRoom) guide.closeBook();
  const kept = Object.fromEntries([...appEl.querySelectorAll('[data-keep-scroll]')].map((el) => [el.dataset.keepScroll, el.scrollTop]));
  const content = inWaitingRoom ? renderWaitingRoom() : `${returnRoomBanner}${state.nav === 'play' ? renderPlayHome() : renderSecondary()}`;
  syncToastDom();
  appEl.innerHTML = `
    <div class="hub-layout ${inWaitingRoom ? 'in-pirate-lobby' : ''}">
      ${inWaitingRoom ? '' : renderRail()}
      <main class="main-stage ${inWaitingRoom ? 'pirate-stage' : ''}">${content}</main>
    </div>
    ${inWaitingRoom ? '' : renderMobileBottomNav()}
    ${friends.renderInviteCard()}
    ${roomMenu.renderSheet()}
    ${desk.renderSheet()}
    ${inWaitingRoom ? guide.renderBook() : ''}
    ${guide.renderSheet()}
    ${newTable.renderSheet()}
    ${friends.renderInviteModal()}
    ${shop.renderItem()}
    ${profile.renderSheet()}
    ${signIn.renderSheet()}
    ${deviceCheck.renderAsk()}
  `;
  if (_tbViewChanged || prevScrollY > 0) window.scrollTo(0, prevScrollY); // màn mới luôn mở từ đầu trang
  for (const el of appEl.querySelectorAll('[data-keep-scroll]')) el.scrollTop = kept[el.dataset.keepScroll] || 0;
  playReady?.();
  document.querySelectorAll('[data-open-invite-friends]').forEach((b) => b.addEventListener('click', friends.openInvite));

  document.getElementById('btn-mobile-nav')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); });
  document.getElementById('btn-mobile-nav-top')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); });
  document.getElementById('btn-hero-guide')?.addEventListener('click', () => guide.open('loan_bien'));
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
    if (state.nav === 'guide') state.guideGameId = null;
    if (state.room && !state.room.game) state.roomMinimized = true;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
    refreshHubData();
  }));
  document.querySelectorAll('[data-dock]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    desk.open(b.dataset.dock);
  }));
  document.getElementById('btn-last-summary')?.addEventListener('click', () => summary.reopen());
  document.querySelectorAll('[data-toast]').forEach((b) => b.addEventListener('click', () => notify(b.dataset.toast)));
  const runQuickPlay = () => {
    const gameId = games.current()?.isPlayable ? games.current().id : 'loan_bien';
    const openWaiting = state.liveRooms.find((rm) => rm.gameId === gameId && rm.status === 'waiting' && !rm.isPrivate && rm.playerCount < rm.maxPlayers);
    if (openWaiting) {
      const joinOpen = () => joinRoom(openWaiting.code);
      if (isEphemeralGuest()) return openAuthPrompt(joinOpen);
      return joinOpen();
    }
    createRoom(false, ['base'], gameId);
  };
  document.getElementById('btn-quick-play')?.addEventListener('click', runQuickPlay);
  // Nút trên dòng sự kiện do Studio soạn (banners.json)
  document.querySelectorAll('[data-banner-action]').forEach((b) => b.addEventListener('click', () => {
    const act = b.dataset.bannerAction || '';
    if (act === 'create_public') return newTable.open();
    if (act === 'create_private') return newTable.open(null, true);
    if (act === 'quick_play') return runQuickPlay();
    // new_table:<trò>:<bản mở rộng,...> mở bảng tạo bàn với các bản đó bật sẵn
    if (act.startsWith('new_table:')) { const [, game, exps = ''] = act.split(':'); return newTable.open(game, false, exps.split(',').filter(Boolean)); }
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
      return guide.open(act.split(':')[1] || 'loan_bien');
    }
    if (act === 'open_rank') { state.nav = 'rank'; return refreshHubData(); }
    if (act === 'open_shop') { state.nav = 'shop'; return refreshHubData(); }
    if (act === 'open_profile') { state.nav = 'profile'; return refreshHubData(); }
  }));

  document.getElementById('btn-game-create-room')?.addEventListener('click', () => newTable.open(state.activeGameId));
  document.getElementById('btn-game-empty-create')?.addEventListener('click', () => newTable.open(state.activeGameId));
  document.getElementById('btn-game-back-hub')?.addEventListener('click', () => { state.nav = 'play'; state.activeGameId = null; render(); });
  document.getElementById('btn-game-open-guide')?.addEventListener('click', () => guide.open(state.activeGameId || 'loan_bien'));
  document.getElementById('btn-masoi-phase-toggle')?.addEventListener('click', () => {
    state.maSoiPreviewPhase = state.maSoiPreviewPhase === 'day' ? 'night' : 'day';
    render();
  });

  // 60fps Damped Spring 3D Hover Tilt & Specular Foil Sheen on physical collectible game boxes
  attachSmoothBoxMotion(appEl);

  // Cinematic Portal Transition when clicking any game box or mini-game card
  document.querySelectorAll('[data-open-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameWithTransition(btn.dataset.openGame, btn));
  });
  document.querySelectorAll('[data-launch-game]').forEach((b) => b.addEventListener('click', () => newTable.open(b.dataset.launchGame)));
  const doJoinByInput = (inputId) => {
    const code = (document.getElementById(inputId)?.value || '').trim().toUpperCase();
    if (!code) return notify('Nhập mã phòng 6 ký tự.');
    const run = () => joinRoom(code);
    if (isEphemeralGuest()) return openAuthPrompt(run);
    run();
  };
  document.getElementById('btn-join-code')?.addEventListener('click', () => doJoinByInput('join-code-input'));
  document.getElementById('btn-join-code-m')?.addEventListener('click', () => doJoinByInput('join-code-input-m'));
  document.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => {
    const code = b.dataset.join;
    const run = () => joinRoom(code);
    if (isEphemeralGuest()) return openAuthPrompt(run);
    run();
  }));

  document.getElementById('btn-leave-room')?.addEventListener('click', () => wsSend({ type: 'leave_room' }));
  document.querySelectorAll('[data-add-bot]').forEach((b) => b.addEventListener('click', () => wsSend({ type: 'add_bot' })));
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
  document.querySelectorAll('[data-toggle-exp]').forEach((b) => b.addEventListener('click', () => wsSend({ type: 'toggle_expansion', expansionId: b.dataset.toggleExp, on: b.getAttribute('aria-checked') !== 'true' })));

  document.getElementById('btn-tool-chat')?.addEventListener('click', () => {
    state.lobbyChatOpen = !state.lobbyChatOpen;
    render();
    if (state.lobbyChatOpen) {
      requestAnimationFrame(() => {
        document.getElementById('tb-wr-chat-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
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
  document.querySelectorAll('[data-room-set]').forEach((el) => el.addEventListener('change', () => wsSend({ type: 'update_room_settings', settings: { [el.dataset.roomSet]: el.checked } })));
  document.querySelectorAll('[data-event-count]').forEach((el) => el.addEventListener('change', () => wsSend({ type: 'update_room_settings', settings: { mixedEventCount: Number(el.value) } })));
  document.querySelectorAll('[data-turn-sec]').forEach((el) => el.addEventListener('click', () => wsSend({ type: 'update_room_settings', settings: { turnTimeoutSec: Number(el.dataset.turnSec) } })));
  document.querySelectorAll('[data-key-ask]').forEach((el) => el.addEventListener('click', () => { state.keyAsk = el.dataset.keyAsk || null; render(); }));
  document.querySelectorAll('[data-key-give]').forEach((el) => el.addEventListener('click', () => { state.keyAsk = null; wsSend({ type: 'transfer_host', targetId: el.dataset.keyGive }); render(); }));
  document.getElementById('btn-room-guide')?.addEventListener('click', openRoomGuide);
  document.getElementById('lb-open-global-settings')?.addEventListener('click', () => {
    state.lobbyBottomPop = null;
    desk.open('settings');
  });
  document.getElementById('btn-min-chat')?.addEventListener('click', () => {
    state.lobbyChatOpen = false;
    render();
  });
  document.getElementById('btn-sheet-handle')?.addEventListener('click', () => {
    state.lobbyChatOpen = false;
    render();
  });
  document.getElementById('btn-toggle-exp-panel')?.addEventListener('click', () => {
    state.lobbyExpOpen = !state.lobbyExpOpen;
    render();
  });
  document.getElementById('btn-lobby-menu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.dockPanel = null;
    roomMenu.toggle();
  });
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
  document.querySelectorAll('[data-inspect-room-player]').forEach((b) => b.addEventListener('click', () => {
    state.inspectedRoomPlayerId = b.dataset.inspectRoomPlayer;
    render();
  }));
}

function detectPerfTier() {
  const reduced = isCalm();
  const mem = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
  // Cửa sổ laptop thường chỉ cao 650 tới 700 mà vẫn là máy tính, nên chiều cao chỉ tính khi dùng ngón tay
  const isSmall = window.innerWidth <= 768 || (isTouch && window.innerHeight <= 768);

  let tier = 'high';
  if (reduced) tier = 'eco';
  else if ((mem > 0 && mem <= 2) || (cores > 0 && cores <= 4 && isSmall)) tier = 'eco';
  else if (isSmall || isTouch || (mem > 0 && mem <= 4)) tier = 'balanced';

  document.documentElement.dataset.perf = tier;
  document.documentElement.dataset.device = isSmall ? 'mobile' : 'desktop';
  return { tier, reduced, isSmall };
}

function bakeSeaMotes() {
  const make = (size, drawFn) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    drawFn(g, size / 2, size / 2);
    return c;
  };
  /** Đốm sáng: vàng là tàn đèn lồng trên boong, xanh là lân tinh biển đêm. */
  const glow = (g, c, warm, core) => {
    const rgb = warm ? '255, 186, 92' : '110, 232, 214';
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, warm ? 'rgba(255, 246, 216, 1)' : 'rgba(236, 255, 250, 1)');
    grad.addColorStop(core, `rgba(${rgb}, 0.85)`);
    grad.addColorStop(0.55, `rgba(${rgb}, 0.22)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, c * 2, c * 2);
  };
  const bubble = (g, c, warm) => {
    const rgb = warm ? '255, 226, 170' : '178, 240, 232';
    const grad = g.createRadialGradient(c - 4, c - 5, 1, c, c, c - 2);
    grad.addColorStop(0, `rgba(${rgb}, 0.30)`); grad.addColorStop(0.7, `rgba(${rgb}, 0.05)`); grad.addColorStop(1, `rgba(${rgb}, 0.34)`);
    g.fillStyle = grad; g.beginPath(); g.arc(c, c, c - 2, 0, 7); g.fill();
    g.strokeStyle = `rgba(${rgb}, 0.9)`; g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.arc(c, c, c - 7, 3.5, 4.5); g.stroke();
  };
  return {
    dotCool: make(24, (g, c) => glow(g, c, false, 0.2)), dotWarm: make(24, (g, c) => glow(g, c, true, 0.2)),
    bokehCool: make(48, (g, c) => glow(g, c, false, 0.08)), bokehWarm: make(48, (g, c) => glow(g, c, true, 0.08)),
    bubbleCool: make(40, (g, c) => bubble(g, c, false)), bubbleWarm: make(40, (g, c) => bubble(g, c, true)),
  };
}

function startSeaMotes() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  const perf = detectPerfTier();
  document.documentElement.dataset.perf = perf.tier;
  document.documentElement.dataset.fps = String(state.targetFps || 60);
  const sprites = bakeSeaMotes();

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
  // Xoay máy hay kéo cửa sổ giữa trận: bài trên tay và hàng Chợ Nổi tính lại cỡ
  let resized = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resized);
    resized = setTimeout(() => { if (state.room?.game && !handPlay.dragging()) render(); }, 160);
  }, { passive: true });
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
    const isBubble = layer === 1 && perf.tier !== 'eco' && Math.random() < 0.34;
    const scaleBase = Math.min(1.15, Math.max(0.75, w / 420));
    const r = (layer === 0
      ? 2.4 + Math.random() * 2.2
      : layer === 1
        ? (isBubble ? 3.2 + Math.random() * 3.4 : 4 + Math.random() * 3.2)
        : 9 + Math.random() * 9) * (perf.isSmall ? Math.min(1, scaleBase) : 1);
    return {
      layer,
      isBubble,
      x: Math.random() * w,
      y: scatterY ? Math.random() * h : h + r * 2 + Math.random() * 36, // bay từ mặt nước lên
      r,
      vy: layer === 0 ? 0.25 + Math.random() * 0.35 : layer === 1 ? 0.55 + Math.random() * 0.55 : 0.92 + Math.random() * 0.65,
      swayAmp: layer === 0 ? 0.16 + Math.random() * 0.2 : layer === 1 ? 0.32 + Math.random() * 0.32 : 0.5 + Math.random() * 0.45,
      swayFreq: 0.45 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.016,
      baseAlpha: layer === 0 ? 0.22 + Math.random() * 0.26 : layer === 1 ? 0.5 + Math.random() * 0.35 : 0.24 + Math.random() * 0.22,
      twinkleSpeed: 0.95 + Math.random() * 1.6,
      warm: Math.random() < 0.45,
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
        slowFrames = 0; // chỉ bớt tuyết; laptop tiết kiệm pin chạy 30 hình một giây không phải là máy yếu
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
      f.y -= f.vy * step;
      f.x += (breeze * depthMul + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * step;
      f.rot += f.rotSpeed * step;

      if (f.y < -f.r * 3) Object.assign(f, makeFlake(false));
      else if (f.x > w + f.r * 3) f.x = -f.r * 2;
      else if (f.x < -f.r * 3) f.x = w + f.r * 2;

      const twinkle = 0.78 + 0.22 * Math.sin(t * f.twinkleSpeed + f.phase);
      ctx.globalAlpha = f.baseAlpha * twinkle;
      const d = f.r * 2;

      if (f.isBubble) {
        const sp = f.warm ? sprites.bubbleWarm : sprites.bubbleCool;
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
  if (state.lobbyBottomPop && !e.target.closest('#lb-pop') && !e.target.closest('[data-lbpop]')) {
    state.lobbyBottomPop = null;
    dirty = true;
  }
  if (dirty) render();
});

// Lightweight event-driven 500ms pocket-watch countdown (zero work when hidden or not in match!)
setInterval(() => {
  if (document.hidden || !state.room?.game) return;
  const waitEl = document.getElementById('wait-left');
  if (waitEl && state.room.wait?.until) waitEl.textContent = `${Math.max(0, Math.ceil((state.room.wait.until - Date.now()) / 1000))} giây`;
  const numEl = document.getElementById('tb-watch-num');
  const watchEl = document.getElementById('tb-watch-timer');
  if (!numEl || !watchEl) return;
  const g = state.room?.game;
  if (!g || g.winner) {
    numEl.textContent = '—';
    watchEl.classList.remove('urgent');
    return;
  }
  const deadline = state.room.wait ? null : (g.phase === 'awaiting_response' && state.room?.responseDeadlineAt)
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

document.addEventListener('click', (e) => {
  if (!e.target.closest?.('#btn-rail-toggle')) return;
  settings.set('sidebarExpanded', !state.sidebarExpanded);
  render();
});

bindTopBoard({ isOpen: () => Boolean(state.room?.game && state.tableHeaderOpen), setOpen: (open) => { if (Boolean(state.tableHeaderOpen) === open) return; state.tableHeaderOpen = open; render(); }, setTab: (tab) => { state.boardTab = tab; render(); }, setWho: (id) => { state.boardWho = state.boardWho === id ? null : id; render(); } });
loadLevel();
guardImages();
startSeaMotes();
bootstrap();
