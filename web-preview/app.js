import { Assets, loadEcoManifest } from './assets-registry.js?v=20270131w';
import { chooseLook, chosen as chosenLook, initLook, look, markUrl, setHouseLook, setPlace, setStudioVars } from './themes/hub/look.js?v=20270131w';
import { LOOKS } from './themes/hub/index.js?v=20270131w';
import { setGameTheme } from './themes/theme-manager.js?v=20270131w';
import { createCaroTable } from './games/co-caro/table.js?v=20270131w';
import { createTacKeTable } from './games/tac-ke/table.js?v=20270131w';
import { tacKeFigure } from './games/tac-ke/figures.js?v=20270131w';
import { createBanTauTable } from './games/ban-tau/table.js?v=20270131w';
import { banTauFigure } from './games/ban-tau/figures.js?v=20270131w';
import { boardArt } from './games/co-caro/pen.js?v=20270131w';
import { t, getLocale, setLocale } from './i18n/i18n.js?v=20270131w';
import {
  tableEvents,
  orderPlayersClockwise,
  computeSeatLayout,
  screenScale,
  setTableSize,
  resolveAvatarFrameMeta,
  applyLiveTableLayout,
  observeTableStage,
  disconnectTableStage,
  patchSeatAvatarInDom,
  seatPath,
  midVars,
} from './games/loan-bien/table-engine.js?v=20270131w';
import { describeTurn, linkLabel, renderEnvChips, renderPrompt, renderSeat, renderShowcase, renderSunk, renderWeatherBanner, tidy } from './games/loan-bien/arena.js?v=20270131w';
import { canTap, intentMessage, isPicking, isReady, readIntent, suggestedAnswer } from './games/loan-bien/play-intent.js?v=20270131w';
import { createFriends } from './features/friends.js?v=20270131w';
import { createDm } from './features/dm.js?v=20270131w';
import { createPush } from './features/push.js?v=20270131w';
import { createEdgeBar } from './features/edge-bar.js?v=20270131w';
import { createMissions } from './features/missions.js?v=20270131w';
import { createRanking } from './features/ranking.js?v=20270131w';
import { createGuide } from './features/guide.js?v=20270131w';
import { createReadyFx } from './features/ready-fx.js?v=20270131w';
import { button, choices, delegate, sheet } from './features/page-kit.js?v=20270131w';
import { createCalls } from './features/calls.js?v=20270131w';
import { createGroups } from './features/groups.js?v=20270131w';
import { createKickFx } from './features/kick-fx.js?v=20270131w';
import { createMusic } from './features/music.js?v=20270131w';
import { createSettings } from './features/settings.js?v=20270131w';
import { createDesk } from './features/desk.js?v=20270131w';
import { createRoomMenu } from './features/room-menu.js?v=20270131w';
import { createRoomSettings } from './features/room-settings.js?v=20270131w';
import { setupDragScroll } from './motion/drag-scroll.js?v=20270131w';
import { createInbox } from './features/inbox.js?v=20270131w';
import { createGames } from './features/games.js?v=20270131w';
import { createLobby } from './features/lobby.js?v=20270131w';
import { createPlayerCard } from './features/player-card.js?v=20270131w';
import { POKES, createPokeFx, pokeImage } from './features/poke-fx.js?v=20270131w';
import { guardImages, recover } from './components/image-guard.js?v=20270131w';
import { createSolo } from './features/solo.js?v=20270131w';
import { createNewTable } from './features/new-table.js?v=20270131w';
import { createMiniProfile } from './features/mini-profile.js?v=20270131w';
import { createProfile } from './features/profile.js?v=20270131w';
import { bootDone, bootFail, bootLoads } from './motion/boot.js?v=20270131w';
import { createSignIn, signInPlate } from './features/sign-in.js?v=20270131w';
import { levelIn, playTime, topLevel } from './features/play-level.js?v=20270131w';
import * as scenes from './transitions/index.js?v=20270131w';
import { createTalkHub } from './features/talk-hub.js?v=20270131w';
import { createWorldChat } from './features/chat.js?v=20270131w';
import { createRoomChat } from './features/room-chat.js?v=20270131w';
import { createLink, createTabCall } from './features/link.js?v=20270131w';
import { createNetBar } from './features/net-bar.js?v=20270131w';
import { createResend } from './features/resend.js?v=20270131w';
import { createVoice, voiceButtons } from './features/voice.js?v=20270131w';
import { createVoiceKeep } from './features/voice-keep.js?v=20270131w';
import { createVoiceCheck } from './features/voice-check.js?v=20270131w';
import { patch } from './motion/patch.js?v=20270131w';
import { followMatch, isSaving, setSaver, startSaver } from './motion/saver.js?v=20270131w';
import { isCalm, loadLevel, setLevel } from './motion/level.js?v=20270131w';
import { startCalmLoops } from './motion/calm-loops.js?v=20270131w';
import { createInstall, guardBack, isApp, startWorker } from './features/install.js?v=20270131w';
import { createDeviceCheck } from './features/device-check.js?v=20270131w';
import { createHallFx } from './features/hall-fx.js?v=20270131w';
import { renderNews } from './games/loan-bien/battle-log.js?v=20270131w';
import { renderQuickRules } from './games/loan-bien/quick-rules.js?v=20270131w';
import { bindTopBoard, renderTopBoard } from './games/loan-bien/top-board.js?v=20270131w';
import { GOAL, renderOpening } from './games/loan-bien/opening.js?v=20270131w';
import { bindRolePeek } from './games/loan-bien/role-peek.js?v=20270131w';
import { byWeight, statusIcon } from './games/loan-bien/status-icons.js?v=20270131w';
import { createLoanBienGuide } from './games/loan-bien/guide-kit.js?v=20270131w';
import { createShop } from './features/shop.js?v=20270131w';
import { setSeats, vipTag } from './features/vip-tag.js?v=20270131w';
import { renderSkinPreview } from './games/loan-bien/skin-preview.js?v=20270131w';
import { createSay } from './features/say.js?v=20270131w';
import { setLookOf } from './features/skin-tag.js?v=20270131w';
import { addFrames, renderSquareAvatar } from './components/avatar-frame.js?v=20270131w';
import { addNameplates, plateStyle, resolveNameplate } from './components/nameplate-catalog.js?v=20270131w';
import { attachSmoothBoxMotion } from './motion/smooth-motion.js?v=20270131w';
import { LOAN_BIEN_ACTION_TYPES, createActionId } from './games/loan-bien/config.js?v=20270131w';
import {
  captainName, cardName, cardShortName, contentRevision, fetchCardContent, roleCard, roleCards, roleName, roleShortName, setCardContent,
} from './games/loan-bien/card/card-content.js?v=20270131w';
import { handLayout, renderCaptainCard, renderCardBack, renderHandCard, renderPlayCard, renderRoleCard } from './games/loan-bien/card/card-template.js?v=20270131w';
import { combatFxRemainingMs, sayAt, faceFor, gearBoxOf, drawNow, matchSnapshot, runLoanBienCombatFx, secretMs } from './games/loan-bien/combatFx.js?v=20270131w';
import { liftTop, renderPiles, riffle } from './games/loan-bien/deck.js?v=20270131w';
import { luckCall } from './games/loan-bien/luck.js?v=20270131w';
import { renderGearCard } from './games/loan-bien/gear-card.js?v=20270131w';
import { renderSeatCard } from './games/loan-bien/seat-card.js?v=20270131w';
import { renderTablePreview } from './games/loan-bien/table-preview.js?v=20270131w';
import { needsBoard, renderDrawPanel } from './games/loan-bien/draw-panel.js?v=20270131w';
import { rememberFrom } from './games/loan-bien/draw-fx.js?v=20270131w';
import { createHandPlay } from './games/loan-bien/hand-play.js?v=20270131w';
import { createMatchSummary } from './games/loan-bien/match-summary.js?v=20270131w';
import { playEntry, fetchSounds, playSound, preloadSounds, setMaster, setSounds } from './games/loan-bien/audio/sounds.js?v=20270131w';
import { fetchTheme, setTheme } from './games/loan-bien/theme/theme-tokens.js?v=20270131w';
const pxIcon = (name, alt = '') => `<img class="px-icon ico-32" src="${Assets.icon(name)}" width="22" height="22" alt="${alt}" />`;

const makeIcons = () => ({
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
  shop: pxIcon('shop', 'Cửa hàng'),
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
});
/** Icon theo theme đang hiện: đổi theme hay vào phòng là lấy bộ khác. */
const iconSets = {};
const ICONS = new Proxy({}, { get: (_, key) => (iconSets[look().id] ??= makeIcons())[key] });


const roleLabel = (role) => (role === 'hidden' ? 'Ẩn vai' : roleShortName(role));
const ROLE_COLOR = { marshal: '#b88825', deputy: '#1c6354', bandit: '#9e2e2e', drifter: '#593b7e', hidden: '#2a374b' };
const AVATAR_ROLE = { av_navy_01: 'deputy', av_pirate_01: 'bandit', av_navigator_01: 'drifter', av_admiral_01: 'marshal' };
/** Avatar mặc định đời mới: shared/data/hub/avatars.json, hình ở assets/platform/avatars. */
const isCastAvatar = (id) => typeof id === 'string' && !AVATAR_ROLE[id] && /^av_[a-z]+(_\d)?$/.test(id);
/** Tranh đầy khung (ảnh tải lên, avatar đời mới), khác với hình điểm ảnh của thuyền trưởng. */
function isCustomAvatar(id) {
  return typeof id === 'string' && (isCastAvatar(id) || id.startsWith('custom:') || id.startsWith('/assets/uploads/') || id.startsWith('data:image/'));
}
function resolveAvatarSrc(id, fallback = Assets.lb.rolePortrait('marshal')) {
  if (!id) return fallback;
  if (id.startsWith('custom:')) return id.slice(7);
  if (id.startsWith('/assets/') || id.startsWith('data:image/')) return id;
  if (id.startsWith('base_') || id.startsWith('dc_') || id.startsWith('wws_') || id.startsWith('gr_') || id.startsWith('vos_') || id.startsWith('aad_') || id.startsWith('gtr_') || id.startsWith('pro_')) return Assets.lb.character(id);
  if (isCastAvatar(id)) return Assets.url(`platform/avatars/${id}.webp`);
  return AVATAR_ROLE[id] ? Assets.lb.rolePortrait(AVATAR_ROLE[id]) : fallback;
}

const appEl = document.getElementById('app');
function esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const getGuestId = () => {
  try {
    let g = localStorage.getItem('lb_guest_id') || '';
    if (!/^g_[a-f0-9]{12,32}$/.test(g)) {
      const buf = new Uint8Array(8);
      crypto.getRandomValues(buf);
      g = `g_${[...buf].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
      localStorage.setItem('lb_guest_id', g);
    }
    return g;
  } catch { return ''; }
};
const GUEST_ID = getGuestId();

const state = {
  token: localStorage.getItem('lb_token') || null,
  account: null,
  games: [],
  expansions: [],
  avatarItems: [],
  liveRooms: [],
  liveOnline: { total: 0, users: 0, guests: 0, connections: 0, activeRooms: 0, publicRooms: 0, privateRooms: 0, activeGames: 0 },
  friends: { friends: [], incoming: [] },
  dm: { conversations: [], threads: {} },
  matches: [],
  worldChat: [],
  sidebarExpanded: localStorage.getItem('lb_sidebar_expanded') === '1',
  dockPanel: null, // mục đang mở của Bảng cá nhân: null | 'friends' | 'inbox' | 'settings'
  readMailIds: JSON.parse(localStorage.getItem('lb_read_mail') || '[]'),
  lobbyChatOpen: innerWidth > 900 && localStorage.getItem('tb_room_chat') !== '0', // máy tính mở sẵn, điện thoại thì bấm mới mở
  lobbyExpOpen: false,
  lobbyDrawerOpen: false,
  lobbyBottomPop: null, // null | 'players'
  inviteTipVisible: false,
  inviteTipRoom: null,
  targetFps: 60,
  nav: 'play', // play | guide | daily | rank | friends | profile | settings
  toast: null,
  wsConnected: false,
  room: null,
  roomMinimized: false,
  leaveConfirmOpen: false,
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
  const fallbackVariant = gameId === 'loan_bien' ? 'hot' : gameId === 'ban_tau' ? 'base' : (allBoxGames.includes(gameId) ? 'soon' : 'base');
  const variant = forceVariant || cfg?.activeVariant || fallbackVariant;
  const avail = cfg?.availableVariants || (gameId === 'loan_bien' ? ['base', 'hot', 'new', 'soon'] : allBoxGames.includes(gameId) ? ['base', 'soon'] : ['base']);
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
    state.createModalOpen || solo.isOpen() ||
    state.dockPanel ||
    guide.isZooming() ||
    guide.isBookOpen() ||
    signIn.isOpen() ||
    profile.isOpen() ||
    state.inviteFriendsModalOpen ||
    state.showReveal ||
    state.inspectedPlayerId ||
    playerCard.isOpen()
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
function alertUser(title, body, { tag = title, channel = '' } = {}) {
  if (!document.hidden || !('Notification' in globalThis) || Notification.permission !== 'granted') return;
  const what = { body, icon: Assets.brand('icon_app_192.png'), tag, data: { channel } }; // cùng nhãn với bản máy chủ đẩy tới (sw.js) nên không hiện hai lần
  if (push.isOn()) return; // máy chủ đã đẩy thông báo tới máy này rồi
  try { new Notification(title, what); } catch { navigator.serviceWorker?.getRegistration().then((r) => r?.showNotification(title, what)).catch(() => {}); } // Android chỉ cho phép qua phần chạy nền
}

/** Đăng nhập xong: nhận thẻ phiên và hồ sơ mới, báo lại cho socket rồi nạp dữ liệu của người này. */
const signIn = createSignIn({
  state, api, render, notify,
  avatarSrc: (id) => resolveAvatarSrc(id),
  restore: () => restoreSession(),
  onAccount: async (res) => {
    state.token = res.token;
    localStorage.setItem('lb_token', res.token);
    applySyncedAccount(res.account);
    link.identify();
    await refreshHubData();
  },
});
const isMember = () => signIn.isMember();
/** Thông báo đẩy của máy này: tin nhắn, cuộc gọi, lời mời. */
const push = createPush({ api, render: () => render(), notify, isGuest: isEphemeralGuest, meId: () => state.account?.user?.id || '' });

let voice = null;
let voiceCheck = null;
let deviceCheck = null;
function roomName(id) { return [...(state.room?.players || []), ...(state.room?.spectators || [])].find((p) => p.id === id)?.name || 'Người xem'; }
/** Nền sống của sảnh và phòng chờ. Vào trận thì nghỉ. */
const hall = createHallFx({ canvas: document.getElementById('snow-canvas'), busy: () => Boolean(state.room && (state.room.game || (!state.roomMinimized && TABLES[state.room.gameId]?.renderRoom))) || Boolean(state.skinIndex && shop.quiet()), itemOf: (id) => state.skinIndex?.[id], trying: () => (state.skinIndex ? shop.trying() : null) }); // trò có phòng chờ riêng thì không treo đồ của sảnh lên trên
/** Nhạc nền chung cho sảnh và bàn chơi. */
const music = createMusic({ url: (layer) => Assets.music(layer), inMatch: () => Boolean(state.room?.game && state.room.game.phase !== 'finished' && !state.roomMinimized), talking: () => Boolean(voice?.state().mic), mute: isSaving });
const PREVIEW_CREW = ['base_hawk_rose', 'base_iron_bart', 'base_ace_jack', 'base_crow_sam', 'base_ghost_paul', 'base_doc_sid', 'base_lucky_earl', 'base_twin_janet']; // mặt mẫu trong bàn thu nhỏ của Cài đặt
const settings = createSettings({
  state, api, render, notify,
  isGuest: isEphemeralGuest,
  seed: { locale: getLocale(), sidebarExpanded: state.sidebarExpanded },
  account: {
    who: () => ({ name: state.account?.profile?.displayName || 'Khách', sub: isEphemeralGuest() ? 'Tài khoản khách, chỉ nằm trên máy này.' : !isMember() ? 'Tài khoản khách, chưa có hạng. Gắn với Google để giữ được dữ liệu.' : `@${state.account.user.username}` }),
    login: () => openAuthPrompt(),
    logout: () => mini.askLogout(),
  },
  apply: {
    sidebarExpanded: (v) => { state.sidebarExpanded = v; localStorage.setItem('lb_sidebar_expanded', v ? '1' : '0'); },
    masterVolume: (v, byHand) => { setMaster({ volume: v / 100 }); if (byHand) sfx('ui_tap'); },
    sfxEnabled: (v) => setMaster({ on: v }),
    hapticsEnabled: (v) => setMaster({ vibrate: v }),
    bgmEnabled: (v) => music.set({ on: v }),
    bgmVolume: (v) => music.set({ volume: v / 100 }),
    targetFps: (v) => { state.targetFps = v; document.documentElement.dataset.fps = String(v); },
    saver: (v) => setSaver(v),
    tableSize: (v) => setTableSize(v / 100),
    handAlign: (v) => { document.documentElement.dataset.handAlign = v; },
    fxLevel: (v, byHand) => { setLevel(v); if (byHand) detectPerfTier(); },
    hallFx: (v) => hall.set({ kind: v, mine: settings.isSet('hallFx') }),
    hallAmount: (v) => hall.set({ amount: v }),
    hallSpeed: (v) => hall.set({ speed: v }),
    locale: (v) => { if (v !== getLocale()) setLocale(v); },
    voiceVolume: () => voice?.retune(),
    speakerDeviceId: () => voice?.retune(),
    micDeviceId: () => voice?.retune(true),
    noiseLevel: () => voice?.retone(),
    micPolish: () => voice?.retone(),
  },
  devices: (kind) => voice.devices(kind),
  check: () => voiceCheck,
  device: () => deviceCheck,
  hall: () => hall,
  looks: { list: LOOKS, now: () => chosenLook().id, pick: (id) => chooseLook(id) },
  scenes: () => shop.choices('tu-ban', 'hall_scene').filter((x) => x.owned).map((x) => [x.id, x.nameVi]),
  canInstall: () => install.possible(),
  table: () => renderTablePreview({ hand: settings.value('handSize') / 100, align: settings.value('handAlign'), count: state.room?.game?.players?.length || 5, portraits: PREVIEW_CREW.map((id) => captainArt(id, {})), cardOf: (id) => state.catalog?.cards?.find((c) => c.id === id) }),
  people: () => (state.room ? [...state.room.players.filter((p) => !p.isBot), ...(state.room.spectators || [])].filter((p) => p.id !== state.room.youId).map((p) => voice.personRow(p.id, p.name, resolveAvatarSrc(p.avatarId))).join('') : ''),
  inMatch: () => Boolean(state.room?.game) && state.room.gameId === 'loan_bien' && !state.roomMinimized,
  onLive: () => { Object.assign(state, { sizeBar: true, dockPanel: null }); render(); },
  push: () => push,
  onScene: (id) => { if (id !== 'off' && !isEphemeralGuest()) void shop.equip(id); },
});
/** Lời vừa nói cạnh ghế, ở phòng chờ và trong trận của mọi trò. */
const say = createSay({ getRoom: () => (state.room && !state.roomMinimized ? state.room : null) });
/** Thanh chỉnh cỡ bàn nằm ngay trên bàn chơi Loạn Biển. */
delegate('sz', { done: () => { state.sizeBar = false; render(); }, reset: () => { settings.set('tableSize', 100); settings.set('handSize', 100); render(); } });
/** Tai nghe và mic trong bàn. Tự vào kênh của bàn đang ngồi, rời bàn là ngắt. */
voice = createVoice({ api, notify, send: (m) => link.send(m), sendSound: (b) => link.sendBinary(b), setting: (key) => settings.value(key), onDevices: () => settings.loadDevices(), nameOf: roomName, onChange: () => { music.follow(); onVoice(); }, onMic: () => keep?.askNote(), styleOf: waveOf, personOf: (id) => state.room?.players?.find((p) => p.id === id)?.userId || id });
/** Thoại chạy tiếp khi ra sảnh (thanh ở calls.js) và khi thoát ra ngoài (voice-keep.js). */
let keep = null;
function onVoice() { if (!keep) return; calls.paint(); keep.sync(); }
/** Kiểu sóng giọng nói mà một người trong bàn đang dùng. Chưa chọn thì là sóng biển. */
function waveOf(id) {
  const item = state.skinIndex?.[[...(state.room?.players || []), ...(state.room?.spectators || [])].find((p) => p.id === id)?.skins?.voice_wave];
  return item?.fx ? { kind: item.fx.kind, colors: [item.cssVars['--vw-1'], item.cssVars['--vw-2']] } : null;
}
deviceCheck = createDeviceCheck({ state, render, api, notify, setLevel: (v) => settings.set('fxLevel', v) });
voiceCheck = createVoiceCheck({ voice, reload: () => settings.loadDevices(), nameOf: roomName });

const missions = createMissions({ state, api, notify, render, sfx, setCoins, isGuest: isEphemeralGuest, openAuth: () => openAuthPrompt() });
/** Kệ trò chơi: sảnh và màn Xếp hạng cùng nhìn vào một trò đang chọn. */
const games = createGames({ state, render, sfx, box: gamePicture, flatBox: (id) => resolveGameBox(id, 'base') || gamePicture(id) });
const ranking = createRanking({ state, api, render, games, avatarSrc: (id) => resolveAvatarSrc(id), isGuest: () => !isMember(), openAuth: () => openAuthPrompt() });
const rulesKit = createLoanBienGuide({ catalog: () => state.catalog, portrait: (kind, id) => (kind === 'role' ? Assets.lb.rolePortrait(id) : Assets.lb.character(id)) });
/** Trò không có lá bài, thuyền trưởng hay bản mở rộng: hướng dẫn chỉ có chữ và hình. */
const plainGuideKit = { plain: true, all: () => [], expansions: () => [], name: (_, id) => id, shortName: (id) => id, roleSplit: () => ({}), guns: () => [], find: () => null, render: () => '', portrait: () => '', figure: boardArt };
const guide = createGuide({
  state, api, render,
  gameBox: gamePicture,
  expansionBox: (id) => Assets.lb.expansionBox(id),
  games: { // game nào có dữ liệu lá riêng thì thêm một dòng ở đây
    'loan-bien': rulesKit,
    'co-caro': plainGuideKit,
    'tac-ke': { ...plainGuideKit, look: 'leaf', figure: tacKeFigure },
    'ban-tau': { ...plainGuideKit, look: 'sea', figure: banTauFigure },
  },
});
/** Màn đang mở tự tải phần của mình. */
const readyFx = createReadyFx({ fxUrl: (file) => Assets.lb.fx(file), tickUrl: Assets.icon('check'), sfx });
const kickFx = createKickFx({ fxUrl: (file) => Assets.lb.fx(file), bootUrl: Assets.url('games/loan-bien/seat/boot.webp'), sfx, say: sayAt });
const SCREEN_LOAD = { daily: missions.load, rank: ranking.load, guide: guide.load, profile: () => profile.load() };

let pendingPlayWithId = null;
function playWithFriend(friendId) {
  if (!friendId) return;
  if (state.room && !state.room.game) {
    api('/api/rooms/invite', { method: 'POST', body: JSON.stringify({ roomCode: state.room.roomCode, targetUserId: friendId }) })
      .then((res) => notify(res.error || (res.online ? `Đã mời ${res.invitedName} vào bàn ${state.room.roomCode}.` : `Đã gửi lời mời tới ${res.invitedName}.`)))
      .catch(() => notify('Chưa gửi được lời mời.'));
    return;
  }
  pendingPlayWithId = friendId;
  createRoom(true, ['base'], games.current()?.isPlayable ? games.current().id : 'loan_bien');
}

/** Trạm trò chuyện: kênh thế giới, chat bàn, tin nhắn riêng đều đăng ký vào đây (features/talk-hub.js). */
const talk = createTalkHub({
  api, render, notify, faceOf, icon: Assets.icon,
  me: () => [state.account?.user?.id, state.room?.youId].filter(Boolean),
  isBlocked: (id) => (state.friends?.blocked || []).some((u) => u.id === id),
});
/** Mở khung chat của một kênh: `dm:<người>`, `group:<id>`, `clan:<id>`. Không có kênh thì chỉ mở thẻ Nhóm và hội. */
function openChannel(channel) {
  if (channel?.startsWith('dm:')) return dm.open(channel.slice(3));
  dm.setTab('group');
  desk.open('chat');
  return channel && groups.open(channel);
}
/** Gọi thoại trong tin riêng, nhóm, hội (features/calls.js). Bàn chơi và cuộc gọi dùng chung một kênh thoại, `calls.tune` quyết định đang nghe bên nào. */
const calls = createCalls({
  ringVolume: () => settings.value('masterVolume') / 100, ringVibrate: () => settings.value('hapticsEnabled') !== false,
  state, render: () => render(), notify, sfx, alertUser,
  send: (m) => link.send(m),
  voice: () => voice,
  avatarSrc: (id) => resolveAvatarSrc(id),
  meId: () => state.account?.user?.id || '',
  titleOf: (channel) => (channel.startsWith('dm:') ? (state.friends?.friends || []).find((f) => f.id === channel.slice(3))?.displayName || 'Cuộc gọi' : groups.nameOf(channel)),
  openChat: openChannel,
  tableName: (id) => games.nameOf(id),
  pairTone: (channel) => (channel.startsWith('dm:') ? dm.toneOf(channel.slice(3)) : ''),
  faceIdOf: (id) => dm.faceIdOf(id),
  backToTable: () => { Object.assign(state, { roomMinimized: false, dockPanel: null, mobileNavOpen: false }); render(); },
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
});
const groups = createGroups({
  state, api, render, notify, talk, calls, sfx, alertUser,
  avatarSrc: (id) => resolveAvatarSrc(id),
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
  isShown: () => state.dockPanel === 'chat' && dm.getTab() === 'group',
});
const dm = createDm({
  wsSend: (m) => link.send(m), pushCard: () => push.renderCard(), onSeen: (tag) => push.clear(tag),
  voice,
  calls, onTab: (tab) => { if (tab === 'group') groups.load().then(render); },
  state, talk, api, render, notify, sfx, alertUser,
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
  avatarSrc: (id) => resolveAvatarSrc(id),
  joinRoom,
  playWith: playWithFriend,
  onOpenChat: () => desk.open('chat'),
});

const friends = createFriends({
  state, api, esc, notify, render, joinRoom, sfx, alertUser,
  avatarSrc: (id) => resolveAvatarSrc(id),
  isGuest: isEphemeralGuest,
  openAuth: () => openAuthPrompt(),
  onMessage: (id) => dm.open(id),
  onPlayWith: playWithFriend,
});
/** Ảnh người gửi tin: của mình, của người cùng bàn, không có thì theo hồ sơ máy chủ gửi kèm. */
function faceOf(m) {
  const seat = state.room?.players?.find((p) => m.userId && (p.userId === m.userId || p.id === m.userId));
  return resolveAvatarSrc(seat?.avatarId || m.avatarId);
}
const inbox = createInbox({
  state, api, render, notify, friends, groups, calls, joinRoom,
  avatarSrc: (id) => resolveAvatarSrc(id),
  openDm: (id) => dm.open(id),
  gameName: (id) => (id ? games.nameOf(id) : ''),
  saveRead: (readMailIds) => persistUiSetting({ readMailIds }),
});
inbox.onChannel(openChannel);
const chat = createWorldChat({ state, api, render, notify, isGuest: isEphemeralGuest, openAuth: () => openAuthPrompt(), talk, dm, groups });
/** Chat của bàn đang ngồi, dùng ở phòng chờ và trong trận. */
const roomChat = createRoomChat({ state, render, talk, faceOf, send: (text) => wsSend({ type: 'chat_message', scope: 'room', text }) });
/** Bạn bè, Kênh thế giới + Tin nhắn riêng, Hòm thư, Cài đặt dùng chung một bảng giữa màn hình. */
/** Khung chat chiếm cả màn hình: điện thoại thì mặc định, máy tính thì bấm nút. Máy nhớ lựa chọn. */
let chatFull = (localStorage.getItem('tb_chat_full') ?? (Math.min(innerWidth, innerHeight) <= 560 ? '1' : '0')) === '1';
delegate('ms', { size: () => { chatFull = !chatFull; localStorage.setItem('tb_chat_full', chatFull ? '1' : '0'); render(); } });
const desk = createDesk({
  state, render,
  sections: [
    { id: 'friends', title: 'Bạn bè', icon: 'friends', badge: friends.newCount, body: friends.renderBody },
    { id: 'chat', title: 'Chat', icon: 'world_chat', badge: () => dm.unreadCount() + groups.unread(), body: chat.renderBody, open: chat.open, full: () => chatFull,
      tools: () => `<button type="button" class="ms-size" data-ms="size" aria-pressed="${chatFull}" aria-label="${chatFull ? 'Thu nhỏ khung chat' : 'Mở toàn màn hình'}" title="${chatFull ? 'Thu nhỏ' : 'Toàn màn hình'}"></button>` },
    { id: 'inbox', title: 'Hòm thư', icon: 'bell', badge: inbox.unread, body: inbox.renderBody },
    { id: 'settings', title: 'Cài đặt', icon: 'gear', body: settings.renderBody, open: settings.open, subs: settings.subs },
  ],
});
/** Sang trang khác khi đang ngồi ở phòng chờ: bàn thu lại, ghế vẫn giữ. */
function leaveForPage(id) {
  Object.assign(state, { nav: id, dockPanel: null, mobileNavOpen: false });
  if (state.room && !state.room.game) state.roomMinimized = true;
  refreshHubData();
}
const roomSettings = createRoomSettings({
  state, render, wsSend, settings,
  expansions: () => ({ on: state.room.enabledExpansions.length - 1, total: playableExpansions().length }),
  openExpansions: () => { state.lobbyExpOpen = true; render(); document.querySelector('.pirate-exp-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); },
  openAll: () => desk.open('settings'),
});
const roomMenu = createRoomMenu({
  state, render, visit: leaveForPage,
  face: () => renderMyFace(resolveAvatarSrc(state.account.profile.avatarId)),
  level: levelText,
  invites: () => state.friends.incoming?.length || 0,
});
const profile = createProfile({
  state, api, render, notify, games, friends, signIn, walletOf, setCoins, roleLabel,
  logout: () => mini.askLogout(),
  isGuest: isEphemeralGuest,
  avatarSrc: (id) => resolveAvatarSrc(id),
  cover: () => mini.lookOf(state.shopLoadout?.equipped?.['tu-ban']?.profile_cover),

  isCustom: isCustomAvatar,
  captains: () => (state.catalog?.characters || []).filter((c) => c.expansion === 'base').map((c) => [c.id, captainName(c.id)]),
  looks: Object.assign((slot) => shop.choices('tu-ban', slot), { open: (id) => shop.openLook(id) }),
});
/**
 * Bàn chơi của các trò cắm thêm: { renderTable(), receive(ván trước, phòng), reject(), renderRoom()? }. Có renderRoom thì phòng chờ mang dáng của trò, không thì dùng phòng chờ chung. Chat, thoại, rời bàn, bỏ phiếu chờ là phần chung.
 * Loạn Biển vẽ bằng renderTabletop() bên dưới.
 */
const tableKit = {
  state, render: () => render(), send: (m) => wsSend(m), sfx: (...a) => sfx(...a),
  seatFace: (p) => renderSquareAvatar({ src: resolveAvatarSrc(p.avatarId, Assets.lb.rolePortrait(p.isBot ? 'bandit' : 'marshal')), alt: '', frameId: p.frameId, isCustom: isCustomAvatar(p.avatarId), size: 44 }),
  /** Biển tên đang dùng, thành dải màu ở mép nhãn vở. Chưa chọn thì không tô. */
  plate: (p) => { const np = resolveNameplate(p.nameplateId); return p.isBot || np.id === 'np_default' ? '' : plateStyle(np); },
  leave: () => requestLeaveRoom(),
  openGuide: () => openRoomGuide(),
  waitBox: (r) => renderWait(r),
  dock: () => `${roomChat.renderTable()}${voiceButtons('lobby-px-btn')}<button type="button" class="lobby-px-btn" data-rc="toggle" aria-pressed="${roomChat.isOpen()}" aria-label="Chat trong bàn" title="Chat">${ICONS.chat}${roomChat.badge()}</button>`,
  sheets: () => `${settings.renderVoiceSheet()}${deviceCheck.renderAsk()}${guide.renderBook('')}${desk.renderSheet()}${playerCard.renderSheet()}${renderLeaveConfirm()}`,
  room: { // phòng chờ mang dáng của trò
    chat: () => roomChat.renderWaiting(), chatBadge: () => roomChat.badge(), voice: () => voiceButtons('lobby-px-btn'), icons: ICONS, pop: () => renderLobbyBottomPop(),
    friends: () => (state.friends.incoming?.length || 0) + inbox.unread(), canReopen: () => summary.canReopen(),
  },
};
const TABLES = { co_caro: createCaroTable(tableKit), tac_ke: createTacKeTable(tableKit), ban_tau: createBanTauTable({ ...tableKit, fxUrl: (file) => Assets.lb.fx(file) }) };
const tableOf = (room = state.room) => (room?.game && TABLES[room.gameId]) || null;
const solo = createSolo({ render: () => render(), games, createRoom: (...a) => createRoom(...a) });
const newTable = createNewTable({ state, render: () => render(), games, createRoom, expansionBox: (id) => Assets.lb.expansionBox(id) });
const mini = createMiniProfile({ state, games, isGuest: isEphemeralGuest, isSavedGuest: () => signIn.isSavedGuest(), logout: () => logout(), render: () => render(),
  face: (size, o = {}) => { const p = state.account?.profile || {}; return renderSquareAvatar({ src: resolveAvatarSrc(p.avatarId, Assets.lb.rolePortrait('marshal')), alt: '', frameId: o.frameId || p.frameId, isCustom: isCustomAvatar(p.avatarId), size }); },
  plate: (id) => plateStyle(resolveNameplate(id || state.account?.profile?.nameplateId)),
  isCustom: (id) => (/^np-shop/.test(resolveNameplate(id).cls) ? resolveNameplate(id).cls : '') });
const pokeArt = (id) => Assets.url(`platform/pokes/${pokeImage(id)}.webp`);
const pokeFx = createPokeFx({ url: (name) => Assets.url(`platform/pokes/${name}.webp`), fxUrl: (f) => Assets.url(`games/loan-bien/fx/${f}`) });
const playerCard = createPlayerCard({
  pokeArt,
  miniLook: mini.lookOf, popOf: mini.popOf, play: () => { hall.preview(); voice.demoWaves(); },
  state, api, notify, render, friends, voice, games, captainName, roleLabel, message: (id) => dm.open(id), send: wsSend, isGuest: isEphemeralGuest,
  plate: (p) => resolveNameplate(p.nameplateId, Boolean(p.seat) && p.id === state.room.hostId),
  face: (p, size) => renderSquareAvatar({ src: resolveAvatarSrc(p.avatarId, Assets.lb.rolePortrait(p.isBot ? 'bandit' : 'marshal')), alt: '', frameId: p.frameId, isCustom: isCustomAvatar(p.avatarId), size }),
  editOwn: () => {
    state.roomMinimized = true;
    state.nav = 'profile';
    refreshHubData();
    profile.edit('plate');
  },
});
const install = createInstall({ render: () => render(), notify, isGuest: () => !signIn.isMember() });
const lobby = createLobby({
  install, findRooms: (o) => findRooms(o), openNewTable: () => newTable.open(),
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
  stage: mini.stage(),
  previews: { 'loan-bien': renderSkinPreview, 'tu-ban': mini.preview(() => resolveAvatarSrc(state.account?.profile?.avatarId, Assets.lb.rolePortrait('marshal'))) },
  /** Danh mục vừa tải: nạp khung, biển tên mới và vẽ lại cảnh sảnh. */
  onLoad: (packs) => {
    const items = packs['tu-ban']?.items || [];
    addFrames(items.filter((x) => x.slot === 'avatar_frame'));
    addNameplates(items.filter((x) => x.slot === 'nameplate'));
    settings.applyAll();
  },
  wearing: (item) => (item.slot === 'hall_scene' ? settings.value('hallFx') : undefined),
  onWear: (item, id) => { if (item.slot === 'hall_scene') settings.set('hallFx', id || 'tb_scene_season'); },
  afterRender: () => { hall.look(); if (document.querySelector('canvas[data-hall]')) hall.preview(); if (document.querySelector('canvas[data-wave]')) voice.demoWaves(); },
  captainLabel: (id) => captainName(id),
});

const API_NAPS = [500, 1500, 3500]; // mạng chớp thì đọc lại sau chừng này
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const reading = !options.method || options.method === 'GET'; // chỉ việc đọc mới tự thử lại; gửi hai lần một lệnh mua hay một tin nhắn là hỏng
  for (let i = 0; ; i += 1) {
    try {
      const res = await fetch(path, { ...options, headers, signal: options.signal || (reading ? AbortSignal.timeout(12_000) : undefined) });
      if (!/json/.test(res.headers.get('content-type') || '')) throw new Error('Máy chủ chưa trả lời.'); // trang báo lỗi của Cloudflare khi đường hầm đứt
      const out = await res.json();
      if (!res.ok && out && typeof out === 'object') out.status = res.status; // để biết hết phiên (401) khác với máy chủ đang bận
      return out;
    } catch (err) {
      if (!reading || i >= API_NAPS.length || options.signal?.aborted) throw err;
      await new Promise((r) => setTimeout(r, API_NAPS[i]));
    }
  }
}

/** Socket luôn đi kèm thẻ phiên. Thiếu bước này thì trận đấu không được tính cho tài khoản. */
const callBack = createTabCall();
let staleWhileHidden = false;
keep = createVoiceKeep({ voice: () => voice, where: () => calls.where(), force: localStorage.getItem('tb_voice_keep') === '1' });
const netBar = createNetBar({ retry: () => link.retryNow() });
const resend = createResend({ send: (m) => link.send(m), notify, restore: () => { handPlay.restore(); tableOf()?.reject(); } });
const link = createLink({
  hot: () => Boolean(state.room) || Boolean(keep?.busy()),
  onWeak: (on) => netBar.weak(on),
  url: () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
  hello: () => (state.token ? { token: state.token } : GUEST_ID ? { guestId: GUEST_ID } : {}),
  onBinary: (buf) => voice.receiveSound(buf),
  inHub: () => Boolean(state.room && state.roomMinimized),
  busy: () => Boolean(keep?.busy()),
  onOpen: () => {
    state.wsConnected = true;
    netBar.up();
    document.documentElement.classList.remove('is-offline', 'is-restarting');
    voice.relink(); // giữ mic, vào lại kênh thoại khi máy chủ trả lại bàn
    calls.relink();
    if (state.token && state.account?.isEphemeralGuest) void restoreSession().then((res) => { if (res.ok) void refreshHubData(); });
    recover(); // hình rớt trong lúc mất kết nối thì lấy lại
    if (!hasOpenModal() && state.room) render();
  },
  onDown: () => {
    if (!state.wsConnected) return;
    state.wsConnected = false;
    netBar.down();
    resend.down();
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
      resend.refused();
      handPlay.restore();
      tableOf()?.reject();
      return notify(msg.message);
    }
    if (msg.type === 'design_updated') {
      if (msg.app) checkBuild(msg.app);
      if (msg.revision !== contentRevision()) syncDesign();
      return;
    }
    if (msg.type === 'server_restarting') { netBar.restarting(); return document.documentElement.classList.add('is-restarting'); }
    if (msg.type === 'sync') return applySync(msg);
    if (msg.type === 'hub_updated') return void Promise.all([loadHubContent(), missions.load(), ranking.load(), guide.load(true), shop.vipChanged()]).then(renderInHub);
    if (msg.type === 'rank_updated') return void (state.nav === 'rank' && ranking.load().then(renderInHub));
    if (msg.type === 'shop_updated') return void shop.load().then(renderInHub);
    if (msg.type === 'vip_updated') return void shop.vipChanged();
    if (msg.type === 'look_updated') { setLookOf(msg.userId, msg.look); return void renderInHub(); }
    if (msg.type === 'rooms_list_update') {
      const nextRooms = msg.rooms || [];
      const keyOf = (r) => r.publicId || r.code || r.hostName;
      const prevSig = JSON.stringify((state.liveRooms || []).map((r) => `${keyOf(r)}:${r.playerCount}:${r.status}:${r.isPrivate}:${r.viewerSeat || ''}`));
      const nextSig = JSON.stringify(nextRooms.map((r) => `${keyOf(r)}:${r.playerCount}:${r.status}:${r.isPrivate}:${r.viewerSeat || ''}`));
      state.liveRooms = nextRooms;
      state.roomStats = statsOf(msg);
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
      if (chat.refresh()) return;
      if (hasOpenModal() || state.room?.game) return;
      if (state.nav === 'play') return render();
      return;
    }
    if (msg.type === 'presence_update') {
      state.presence = msg.users || {};
      const users = Number(msg.onlineUsers || 0);
      const guests = Number(msg.onlineGuests || 0);
      const connections = Number(msg.onlineConnections || 0);
      const total = Number(msg.onlineTotal ?? (users + guests || connections));
      state.liveOnline = {
        total,
        users,
        guests,
        connections,
        activeRooms: Number(msg.activeRooms || 0),
        publicRooms: Number(msg.publicRooms || 0),
        privateRooms: Number(msg.privateRooms || 0),
        activeGames: Number(msg.activeGames || 0),
      };
      syncLiveOnlineDom();
      return;
    }
    if (msg.type === 'account_sync' && msg.account) {
      if (state.account?.user?.id === msg.account.user?.id) {
        state.account = msg.account;
        render();
      }
      return;
    }
    if (msg.type === 'account_blocked') {
      state.room = null;
      state.account = createEphemeralGuest(); // thẻ phiên vẫn giữ: hết hạn khóa là vào lại được, khách không mất tài khoản
      return signIn.showBar(msg.bar);
    }
    if (msg.type === 'session_revoked') {
      api('/api/auth/me').then((me) => {
        if (me.status === 401) {
          state.token = null;
          state.account = createEphemeralGuest();
          localStorage.removeItem('lb_token');
          notify('Phiên này đã được đăng xuất từ thiết bị khác.');
          render();
        } else if (me.ok) {
          profile.reload();
        }
      }).catch(() => {});
      return;
    }
    if (msg.type === 'user_summary_updated') return void playerCard.onSummaryUpdate(msg.userIds);
    if (msg.type === 'dm_received') {
      dm.receive(msg);
      return;
    }
    if (['dm_typing', 'dm_seen', 'dm_pair'].includes(msg.type)) return dm.signal(msg);
    if (msg.type === 'group_message') return groups.receive(msg);
    if (msg.type.startsWith('call_')) return calls.receive(msg);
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
      if (state.room?.game && !state.roomMinimized) {
        patchSeatAvatarInDom(msg, resolveAvatarSrc, isCustomAvatar);
      } else if (state.room) {
        render();
      }
      return;
    }
    if (msg.type === 'room_interaction') {
      const poke = POKES.find((x) => x.id === msg.actionId);
      if (!poke) return;
      const playing = Boolean(state.room?.game); // trong trận: chỉ diễn, không bật thêm dòng báo, và tắt được ở Cài đặt
      if (state.roomMinimized || (playing && settings.value('pokeShow') === false)) return;
      sfx(`poke_${msg.actionId}`, 'poke_rum');
      if (!playing) notify(`${msg.fromName} ${poke.line} ${msg.targetName}!`, pokeArt(poke.id));
      pokeFx.show(msg);
      return;
    }
    if (msg.type === 'account_updated' && msg.account) {
      applySyncedAccount(msg.account);
      return render();
    }
    if (msg.type.startsWith('voice_')) return void voice.receive(msg);
    if (msg.type === 'room_kick') return kickFx.note(msg);
    if (msg.type === 'left_room') {
      if (msg.kicked) notify('Bạn đã được chủ phòng mời rời khỏi phòng.');
      else if (msg.moved) notify('Trận này vừa được mở tiếp ở máy khác của bạn.');
      if (state.room) askedBack.add(state.room.roomCode); // vừa tự bấm thoát thì chỉ để dải nhắc, không bật hộp hỏi
      state.room = null;
      calls.tune();
      state.selectedCardUid = null;
      state.opening = null;
      state.showReveal = false;
      roomChat.leave();
      playerCard.leave();
      state.pickTarget = null;
      state.discardPick = false;
      state.pickedUids = [];
      state.abilityPick = false;
      state.tableViewOffset = 0;
      state.inspectedPlayerId = null;
      state.weatherBanner = null;
      state.voiceSheet = false;
      clearTimeout(weatherBannerTimer);
      weatherBannerTimer = null;
      state.roomMinimized = false;
      state.leaveConfirmOpen = false;
      disconnectTableStage();
      reloadForBuild();
      state.inviteTipRoom = null;
      state.inviteTipVisible = false;
      clearTimeout(inviteTipTimer);
      refreshHubData();
      return render();
    }
    if (msg.type === 'room_state' || msg.type === 'game_state') {
      resend.onState(msg);
      if (TABLES[msg.gameId] && (msg.game || tableOf())) return receiveTable(msg);
      setSeats(msg.players);
      const prevTurnId = state.room?.game?.turnPlayerId || null;
      const prevRoomCode = state.room?.roomCode || null;
      const prevGameSnap = matchSnapshot(state.room);
      const secret = msg.type === 'game_state' && !msg.opening && prevRoomCode === msg.roomCode ? secretMs(prevGameSnap, msg.game) : 0;
      if (msg.type === 'game_state' && msg.game) setTimeout(() => state.roomMinimized || playMatchMoments(prevGameSnap, msg), secret);
      keepSecret(secret, state.room?.game);
      syncClock(msg);
      const hadGame = Boolean(state.room?.game);
      if (msg.game && !hadGame) state.dockPanel = null; // vào trận thì bảng đang mở ở phòng chờ đóng lại
      state.room = msg;
      calls.tune();
      callToTable(msg);
      // Trận vừa bắt đầu hay vừa vào bàn khác thì đưa vào bàn. Đang giữ ghế ở sảnh thì để yên, tới lượt đã có callToTable gọi
      if ((msg.type === 'game_state' && !hadGame) || (msg.roomCode && msg.roomCode !== prevRoomCode)) state.roomMinimized = false;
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
        if (pendingPlayWithId && !msg.game) {
          const targetId = pendingPlayWithId;
          pendingPlayWithId = null;
          api('/api/rooms/invite', { method: 'POST', body: JSON.stringify({ roomCode: msg.roomCode, targetUserId: targetId }) })
            .then((res) => notify(res.error || (res.online ? `Đã tạo phòng riêng & mời ${res.invitedName}!` : `Đã tạo phòng riêng & gửi lời mời tới ${res.invitedName}.`)))
            .catch(() => notify('Đã tạo phòng nhưng chưa gửi được lời mời.'));
        }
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
        clearTimeout(weatherBannerTimer);
        weatherBannerTimer = null;
        refreshAccountAndStats();
      }
      const evChanged = Boolean(msg.game?.activeEvent?.id && msg.game.activeEvent.id !== prevGameSnap?.activeEventId);
      const moChanged = Boolean(msg.game?.activeMonster?.id && msg.game.activeMonster.id !== prevGameSnap?.activeMonsterId);
      if (msg.type === 'game_state' && msg.game && !msg.opening && msg.game.phase !== 'finished' && (evChanged || moChanged)) {
        if (!state.weatherBanner?.pinned) {
          const focus = evChanged ? 'weather' : 'monster';
          const heading = evChanged && moChanged
            ? `Thời tiết & Thủy quái · Vòng ${msg.game.roundNumber || 1}`
            : evChanged
              ? `Thời tiết mới · Vòng ${msg.game.roundNumber || 1}`
              : `Thủy quái mới · Vòng ${msg.game.roundNumber || 1}`;
          showWeatherBanner(msg.game, { pinned: false, focus, heading });
        }
      }
      if (document.hidden) {
        if (endedJustNow) summary.scheduleReveal(msg.lastMatch, 0);
        staleWhileHidden = true;
        return; // không ai nhìn thì không vẽ, quay lại vẽ một lần
      }
      if (enterUntil > Date.now() && !msg.game && msg.roomCode !== prevRoomCode) return void enterRoom(msg);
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

/** Trạng thái phòng của trò cắm thêm: cùng cách giữ bàn, gọi về, đưa vào bàn như Loạn Biển, phần diễn thì trò tự lo. */
function receiveTable(msg) {
  setSeats(msg.players);
  const was = state.room;
  const table = TABLES[msg.gameId];
  syncClock(msg);
  if (msg.game && !was?.game) state.dockPanel = null;
  state.room = msg;
  if (msg.game) table.receive(was?.roomCode === msg.roomCode ? was.game : null, msg);
  calls.tune();
  callToTable(msg);
  if ((msg.game && !was?.game) || msg.roomCode !== was?.roomCode) state.roomMinimized = false;
  if (msg.game?.phase === 'finished' && was?.game?.phase === 'play') refreshAccountAndStats();
  if (document.hidden) { staleWhileHidden = true; return; }
  if (enterUntil > Date.now() && msg.roomCode !== was?.roomCode) return void enterRoom(msg);
  render();
}

function playFx(prev, room) {
  if (state.roomMinimized) return; // đang ở sảnh thì không diễn đòn của bàn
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
    skinOf: (id) => { const x = state.skinIndex?.[state.room?.players.find((p) => p.id === id)?.skins?.fx]; return x && !x.isDefault ? { tint: x.cssVars['--fx-tint'], art: x.assetOverrides.fx_bit } : null; },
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
  if (key !== calledFor) {
    alertUser(text, `${findGameRecord(state.room?.gameId)?.name || 'Bàn chơi'} đang chờ bạn quay lại.`);
    if (document.hidden || state.roomMinimized) playEntry({ source: 'preset', preset: 'bell', volume: 1, pitch: 1 }); // chuông gọi về, riêng với tiếng tới lượt trong bàn
    if (!document.hidden && state.roomMinimized) navigator.vibrate?.(120); // đang ở sảnh: chỉ chuông và rung, dải ở đầu trang tự đổi chữ, không bật thêm bảng
  }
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

const RESEND = new Set([...LOAN_BIEN_ACTION_TYPES, 'caro_place', 'tk_play', 'tk_draw', 'tk_pass', 'bt_fire', 'bt_skill']); // nước đi được giữ lại khi rớt mạng (features/resend.js)
function wsSend(payload) {
  const open = link.isOpen();
  if (!open) {
    link.retryNow();
    if (!RESEND.has(payload?.type) || !state.room?.game) { handPlay.restore(); return notify('Đang nối lại với máy chủ, bạn thử lại sau giây lát.'); }
  }
  let out = payload;
  if (payload && LOAN_BIEN_ACTION_TYPES.has(payload.type)) {
    const sig = JSON.stringify({ t: payload.type, c: payload.cardUid || null, tg: payload.targetId || null });
    const now = Date.now();
    if (sig === _lastActionSig && now - _lastActionAt < 220) return; // debounce rapid double-tap
    _lastActionSig = sig;
    _lastActionAt = now;
    out = payload.actionId ? payload : { ...payload, actionId: createActionId(payload.type) };
  } else if (payload && RESEND.has(payload.type)) out = { ...payload, actionId: createActionId(payload.type) };
  if (RESEND.has(out?.type) && state.room?.game) resend.keep(out, state.room, { offline: !open });
  if (open) link.send(out);
}

const pickFriends = (d) => ({ friends: d.friends || [], incoming: d.incoming || [], outgoing: d.outgoing || [], recent: d.recent || [], blocked: d.blocked || [] });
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
  if (msg.groups) state.groups = msg.groups;
  if (msg.loadout) state.shopLoadout = msg.loadout;
  if (msg.matches) state.matches = msg.matches;
  if (msg.notifications) state.notices = msg.notifications;
  if (playerCard.isOpen()) render(); // thẻ hồ sơ mở cả trong trận, bấm Kết bạn hay Chặn thì nút phải đổi ngay
  else renderInHub();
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
  setStudioVars(ui.vars);
  setHouseLook(ui.look);
  state.guides = ui.guides || [];
  state.boxVariants = boxRes.games || {};
  state.news = inbox.news || [];
  state.notices = inbox.notifications || [];
}

function joinRoom(code) {
  expectRoom(state.liveRooms?.find((x) => x.code === code)?.gameId);
  state.roomMinimized = false;
  state.leaveConfirmOpen = false;
  const { user, profile } = state.account;
  wsSend({
    type: 'join_room',
    code,
    userId: user.id,
    guestId: isEphemeralGuest() ? GUEST_ID : undefined,
    username: user.username,
    name: profile.displayName,
    avatarId: profile.avatarId,
  });
}

function syncLiveOnlineDom() {
  const o = state.liveOnline || {};
  const total = Number(o.total ?? o.users ?? 0);
  const title = `${total} đang online (${o.users || 0} thành viên · ${o.guests || 0} khách · ${o.activeRooms || 0} bàn)`;
  document.querySelectorAll('[data-live-online]').forEach((el) => { el.textContent = String(total); });
  document.querySelectorAll('[data-live-online-label]').forEach((el) => { el.textContent = `${total} đang online`; });
  document.querySelectorAll('[data-live-online-pill]').forEach((el) => { el.setAttribute('title', title); });
}

/** Cả sảnh có bao nhiêu bàn. `liveRooms` chỉ là trang đầu, máy chủ chọn sẵn những bàn hợp với mình. */
const statsOf = (x) => ({ total: Number(x.total ?? x.rooms?.length ?? 0), kinds: x.kinds || {}, locked: Number(x.locked || 0), open: Number(x.open || 0) });
/** Lọc, tìm và xem thêm bàn. Khách thì gửi mã khách để thấy đúng ghế của mình. */
const findRooms = (o) => api(`/api/rooms?${new URLSearchParams({ ...(!state.token && GUEST_ID ? { guestId: GUEST_ID } : {}), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)) })}`);
/** Bàn của một trò, cho trang của trò đó. Trang đầu của sảnh có thể thiếu nên hỏi riêng khi số bàn của trò thay đổi. */
let gameRoomsAt = { id: '', key: '', rooms: null };
function roomsOf(gameId) {
  const near = (state.liveRooms || []).filter((r) => r.gameId === gameId); const want = state.roomStats?.kinds?.[gameId] || near.length;
  if (want <= near.length) return near;
  const key = `${gameId}:${JSON.stringify(state.roomStats)}`;
  if (gameRoomsAt.key !== key) { gameRoomsAt = { id: gameId, key, rooms: gameRoomsAt.id === gameId ? gameRoomsAt.rooms : null }; findRooms({ game: gameId, limit: 30 }).then((x) => { if (gameRoomsAt.key === key) { gameRoomsAt.rooms = x.rooms; if (state.nav === 'game') render(); } }, () => {}); }
  return gameRoomsAt.rooms || near;
}
async function refreshHubData() {
  const roomsUrl = !state.token && GUEST_ID ? `/api/rooms?guestId=${encodeURIComponent(GUEST_ID)}` : '/api/rooms';
  const [roomsRes, wcRes] = await Promise.all([
    api(roomsUrl),
    api('/api/chat/world'),
    missions.load(),
    state.nav !== 'daily' && SCREEN_LOAD[state.nav]?.(),
  ]);
  state.liveRooms = roomsRes.rooms || [];
  state.roomStats = statsOf(roomsRes);
  if (roomsRes.online) {
    state.liveOnline = {
      total: Number(roomsRes.online.onlineTotal || 0),
      users: Number(roomsRes.online.onlineUsers || 0),
      guests: Number(roomsRes.online.onlineGuests || 0),
      connections: Number(roomsRes.online.onlineConnections || 0),
      activeRooms: Number(roomsRes.online.activeRooms || 0),
      publicRooms: Number(roomsRes.online.publicRooms || 0),
      privateRooms: Number(roomsRes.online.privateRooms || 0),
      activeGames: Number(roomsRes.online.activeGames || 0),
    };
  }
  state.worldChat = wcRes.messages || [];
  if (state.token) {
    const [frRes, mRes, loRes] = await Promise.all([
      api('/api/friends'),
      api('/api/matches'),
      api('/api/shop/loadout'),
      dm.loadConversations(),
      groups.load(),
    ]);
    if (frRes.ok) state.friends = pickFriends(frRes);
    if (mRes.ok) state.matches = mRes.matches || [];
    if (loRes?.ok && loRes.loadout) state.shopLoadout = loRes.loadout;
    push.sync();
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

const openAuthPrompt = (then = null, why = '') => signIn.open(then, why);
/** Chưa có tài khoản, hoặc có rồi mà chưa chọn tên xong: phải qua bảng đăng nhập trước khi vào bàn. */
const mustSignIn = () => isEphemeralGuest() || signIn.pending();

/**
 * Nhận lại tài khoản từ thẻ phiên đã lưu. Chỉ bỏ thẻ khi máy chủ nói phiên đã hết (401): mất mạng hay máy chủ đang khởi động lại
 * thì giữ, vì tài khoản khách chỉ có thẻ này để vào lại.
 */
async function restoreSession() {
  const me = await api('/api/auth/me').catch(() => ({ offline: true }));
  if (me.ok) applySyncedAccount(me.account);
  else if (me.status === 401) {
    state.token = null;
    localStorage.removeItem('lb_token');
  }
  return me;
}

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
  const [gamesRes, avRes, catRes, authCfg, cardContent, sounds, theme] = await Promise.all(bootLoads([
    api('/api/games'),
    api('/api/avatars'),
    api('/api/catalog'),
    api('/api/auth/config'),
    fetchCardContent().catch(() => null),
    fetchSounds().catch(() => null),
    fetchTheme().catch(() => null),
    loadEcoManifest(),
    loadHubContent(),
    shop.load(),
  ]));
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
  const back = state.token ? await restoreSession() : null;
  if (!state.account) {
    // Open straight into Tụ Bàn Sảnh as ephemeral local guest (0 zombie rows in hub_db.json!)
    state.account = createEphemeralGuest();
  }
  link.connect();
  await refreshHubData();
  void bootDone();
  if (back?.bar) signIn.showBar(back.bar);
  else if (signIn.pending()) signIn.open();
  else if (back?.status === 401) notify('Phiên đăng nhập đã hết hạn. Đăng nhập lại để chơi tiếp nhé.');
  else signIn.offer();
}

async function logout() {
  if (state.room) wsSend({ type: 'leave_room' });
  await push.forget(); // phải gỡ trước khi mất phiên, nếu không máy này vẫn nhận tin của tài khoản vừa thoát
  await api('/api/auth/logout', { method: 'POST' });
  signIn.forget();
  profile.reset();
  state.token = null;
  state.account = createEphemeralGuest();
  state.room = null;
  state.dm = { conversations: [], threads: {} };
  groups.reset();
  calls.reset();
  calls.tune();
  localStorage.removeItem('lb_token');
  link.restart(); // nối lại dưới dạng khách, để socket cũ không còn gắn với tài khoản
  state.nav = 'play';
  render();
}

function renderRail() {
  const { profile } = state.account;
  const avSrc = resolveAvatarSrc(profile.avatarId, Assets.lb.rolePortrait('marshal'));
  const unreadMail = inbox.unread();
  const unreadDm = dm.unreadCount() + groups.unread();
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
            <img src="${Assets.brandMark()}" width="54" height="54" alt="" />
          </div>
          <img class="rail-brand-wordmark mobile-show-brand" src="${Assets.wordmark('tu-ban')}" alt="Tụ Bàn" />
        </div>
        <button type="button" class="mobile-drawer-close" id="btn-mobile-nav-close" aria-label="Đóng menu" title="Đóng menu"></button>
      </div>
      <nav class="rail-nav">
        <button class="rail-btn ${state.nav === 'play' && !state.room ? 'active' : ''}" data-nav="play">${ICONS.play}<span>Sảnh</span></button>
        <button class="rail-btn ${state.nav === 'shop' ? 'active' : ''}" data-nav="shop">${ICONS.shop}<span>Cửa Hàng</span></button>
        <button class="rail-btn ${state.nav === 'daily' ? 'active' : ''}" data-nav="daily">${ICONS.daily}<span>Nhiệm vụ</span></button>
        <button class="rail-btn ${state.nav === 'rank' ? 'active' : ''}" data-nav="rank">${ICONS.rank}<span>Xếp hạng</span></button>
        <button class="rail-btn ${state.nav === 'guide' ? 'active' : ''}" data-nav="guide">${ICONS.guide}<span>Hướng dẫn</span></button>
        <button class="rail-btn ${state.nav === 'friends' ? 'active' : ''}" data-nav="friends">${ICONS.users}<span>Bạn bè</span>${inviteCount > 0 ? `<span class="rail-badge">${inviteCount}</span>` : ''}</button>
      </nav>
      <div class="rail-bottom">
        <button type="button" class="rail-icon-btn ${state.dockPanel === 'chat' ? 'active' : ''}" data-dock="chat" title="Chat & Tin nhắn riêng">
          ${ICONS.worldChat}
          <span class="rail-bottom-lbl">Chat</span>
          ${unreadDm > 0 ? `<span class="rail-badge">${unreadDm > 99 ? '99+' : unreadDm}</span>` : ''}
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
  return [cards && `${cards} lá`, captains && `${captains} thuyền trưởng`, ex.features?.includes('event_deck') && 'Thời tiết mỗi vòng', ex.features?.includes('monster_deck') && 'Thủy quái mỗi vòng']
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
  </div>`;

/** Mở một bàn mới. Khách chưa có tài khoản thì chọn cách vào trước. */
/** `solo`: vào thẳng ván đấu với máy, dùng cho trò có `features: ['solo']`. */
function createRoom(isPrivate, enabledExpansions = ['base'], gameId = 'loan_bien', { solo = false, options } = {}) {
  const run = () => {
    expectRoom(gameId);
    state.roomMinimized = false;
    state.leaveConfirmOpen = false;
    wsSend({
      type: 'create_room', gameId, isPrivate, solo, options,
      enabledExpansions: Array.isArray(enabledExpansions) && enabledExpansions.length ? enabledExpansions : ['base'],
      userId: state.account.user.id,
      guestId: isEphemeralGuest() ? GUEST_ID : undefined,
      username: state.account.user.username, name: state.account.profile.displayName,
      avatarId: state.account.profile.avatarId,
    });
  };
  if (mustSignIn()) return openAuthPrompt(run, 'Vào xong là bàn của bạn được lập ngay.');
  run();
}

function renderMobileBottomNav() {
  const profile = state.account?.profile || {};
  const avSrc = resolveAvatarSrc(profile.avatarId, Assets.lb.rolePortrait('marshal'));
  const displayName = profile.displayName || 'Hồ sơ & Avatar';
  const tabs = [
    { id: 'play', label: 'Sảnh', icon: ICONS.play },
    { id: 'rank', label: 'Xếp hạng', icon: ICONS.rank },
    { id: 'shop', label: 'Cửa hàng', icon: ICONS.shop },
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
  const news = inbox.unread() + friends.newCount() + dm.unreadCount() + groups.unread();
  const o = state.liveOnline || {};
  const onlineTotal = Number(o.total ?? o.users ?? 0);
  const onlineTip = `${onlineTotal} đang online (${o.users || 0} thành viên · ${o.guests || 0} khách · ${o.activeRooms || 0} bàn)`;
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
        <span class="tb-online-plate" data-live-online-pill title="${esc(onlineTip)}"><i class="ht-gem" aria-hidden="true"></i><span data-live-online-label>${onlineTotal} đang online</span></span>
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

/** Mở, đóng khung chat ở phòng chờ. Nhớ lựa chọn trên máy này. */
function setRoomChat(open) {
  state.lobbyChatOpen = open;
  localStorage.setItem('tb_room_chat', open ? '1' : '0');
  render();
  if (open) requestAnimationFrame(() => document.getElementById('tb-wr-chat-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
}

function renderWaitingRoom() {
  const r = state.room;
  if (TABLES[r.gameId]?.renderRoom) return TABLES[r.gameId].renderRoom();
  const isHost = r.hostId === r.youId;
  const maxP = r.maxPlayers;
  const rec = findGameRecord(r.gameId || 'loan_bien');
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
            <img class="tb-lobby-mascot" src="${Assets.brandMark()}" width="40" height="40" alt="" />
            ${Assets.wordmark(rec?.slug, getLocale())
              ? `<img class="tb-lobby-wordmark-img" src="${Assets.wordmark(rec.slug, getLocale())}" alt="${esc(rec.name)}" />`
              : `<span class="pg-carve">${esc(rec?.name || '')}</span>`}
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

      <div class="tb-wr-stage ${state.lobbyChatOpen ? '' : 'is-alone'}">
        <div class="tb-wr-main">
          <div class="pirate-room-card">
            <div class="pirate-card-head">
              <div class="pirate-card-title">
                <img src="${esc(games.flatBox(r.gameId || 'loan_bien'))}" width="28" height="28" style="object-fit:contain" alt="" />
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
                return `
                <div class="pirate-seat tb-wr-seat ${np.cls} ${isHostRow ? 'is-host' : ''} ${p.link === 'here' || p.isBot ? '' : 'is-off'}" data-key="wr-${esc(p.id)}" data-wr-seat="${esc(p.id)}" data-voice-id="${esc(p.id)}" style="${esc(plateStyle(np))}">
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
                    </div>
                    <div class="pirate-seat-info">
                      <div class="pirate-seat-name">
                        <span>${esc(p.name)}</span>${vipTag(p.userId)}
                        ${isMeRow ? '<span class="tb-me-chip">Bạn</span>' : ''}
                        ${p.isBot ? '<span class="pill muted">Bot</span>' : ''}
                      </div>
                      <div class="pirate-seat-sub ${p.link === 'here' ? '' : 'is-off'}">${p.link === 'lost' ? 'Mất mạng, đang giữ chỗ' : p.link === 'away' ? `<img src="${Assets.icon('moon')}" alt="" />${p.hub ? 'Đang ở sảnh' : 'Đang ở ngoài'}, ${voice.live().others.includes(p.id) ? 'vẫn nghe được' : 'sẽ quay lại'}` : isHostRow ? 'Chủ phòng' : p.ready ? 'Sẵn sàng' : p.viewing ? 'Đang xem tổng kết' : 'Chưa sẵn sàng'}</div>
                    </div>
                  </button>
                  ${isHostRow
                    ? `<span class="pirate-host-key" title="Chủ phòng">${ICONS.hostKey}</span>`
                    : isHost && state.keyAsk === p.id ? `<div class="wr-key-ask" role="alertdialog" aria-label="Trao chìa khóa"><span>Trao chìa khóa chủ phòng?</span><button type="button" class="pg-btn is-main" data-key-give="${esc(p.id)}">Trao</button><button type="button" class="pg-btn" data-key-ask="">Thôi</button></div>`
                    : isHost && state.kickAsk === p.id ? `<div class="wr-key-ask" role="alertdialog" aria-label="Mời rời phòng"><span>Mời ${esc(p.name)} ra khỏi phòng?</span><button type="button" class="pg-btn is-danger" data-kick-yes="${esc(p.id)}">Mời ra</button><button type="button" class="pg-btn" data-kick-no>Thôi</button></div>`
                    : `<div class="pirate-seat-actions">
                        ${isHost && !p.isBot && p.link !== 'lost' ? `<button type="button" class="wr-key-btn" data-key-ask="${esc(p.id)}" title="Trao chìa khóa chủ phòng cho ${esc(p.name)}" aria-label="Trao chìa khóa chủ phòng cho ${esc(p.name)}">${ICONS.hostKey}</button>` : ''}
                        ${isHost ? `<button type="button" class="pirate-kick-btn" data-remove-bot="${esc(p.id)}" title="${p.isBot ? 'Bớt máy này' : 'Mời rời phòng'}" aria-label="${p.isBot ? 'Bớt' : 'Mời rời phòng:'} ${esc(p.name)}">${ICONS.close}</button>` : ''}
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

          ${roomSettings.renderOptions()}
          ${r.hasExpansions === false ? '' : `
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
          `}
        </div>

        ${roomChat.renderWaiting()}
      </div>

      <div class="lobby-bottom-bar">
        <button type="button" class="tb-btn-crimson lobby-leave-btn" id="btn-leave-room">${ICONS.logout}<span>Rời phòng</span></button>
        <div class="lobby-bottom-tools">
          <button type="button" class="lobby-spec-pill ${specCount ? '' : 'is-none'} ${state.lobbyBottomPop === 'players' ? 'active' : ''}" data-lbpop="players" title="Người chơi & Người xem">
            ${ICONS.eye}
            <span>${specCount}</span>
          </button>

          ${voiceButtons('lobby-px-btn')}

          <button type="button" class="lobby-px-btn ${roomSettings.isOpen() ? 'active' : ''}" data-rs="open" title="Cài đặt" aria-label="Cài đặt">
            ${ICONS.gear}
          </button>

          <button type="button" class="lobby-px-btn chat-btn ${state.lobbyChatOpen ? 'active' : ''}" id="btn-tool-chat" aria-pressed="${state.lobbyChatOpen}" title="${state.lobbyChatOpen ? 'Ẩn khung chat' : 'Mở khung chat'}">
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
  return '';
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

/**
 * Có người vắng lúc tới việc của họ. Ở Loạn Biển những người còn lại KHÔNG thấy bảng nào: ghế người đó ghi "Tạm rời", khay bài đếm giờ, hết giờ máy đi hộ.
 * Chỉ chính người đang bị chờ mới thấy một tờ nhắc nhỏ ở góc. Trò hai người thì đối thủ cần chọn nhận thắng nên vẫn có ô hỏi.
 */
function renderWait(r) {
  const w = r.wait;
  if (r.game.winner) return '';
  const left = w?.until ? `<strong id="wait-left">${Math.max(0, Math.ceil((w.until - Date.now()) / 1000))} giây</strong>` : '';
  if (r.absent !== 'forfeit') {
    const note = (title, text, id, label) => `<div class="me-note" data-key="me-note" role="status"><p><b>${title}</b>${text}</p><button type="button" class="dt-btn" id="${id}">${label}</button></div>`;
    if (w?.id === r.youId) return note('Cả bàn đang chờ bạn', `Còn ${left} là máy đi hộ.`, 'btn-still-here', 'Tôi vẫn chơi');
    return r.players?.find((p) => p.id === r.youId)?.auto ? note('Máy đang chơi hộ bạn', 'Bạn vắng quá 20 giây.', 'btn-im-back', 'Tôi chơi tiếp') : '';
  }
  if (!w) return '';
  const box = (tone, title, text, actions = '') => `<div class="wait-box is-${tone}" data-key="wait-${tone}" role="status"><p><b>${title}</b><span>${text}</span></p>${actions ? `<div>${actions}</div>` : ''}</div>`;
  if (w.id === r.youId) return box('me', 'Đối thủ đang chờ bạn', `Bạn để hết giờ hai lần liền. Còn ${left}.`, '<button type="button" class="dt-btn" id="btn-still-here">Tôi vẫn chơi</button>');
  const name = esc(w.name);
  if (w.phase === 'back') return box('back', `Chờ ${name} quay lại`, `Còn ${left}. Hết giờ thì bạn được chọn thắng luôn hoặc chờ tiếp.`);
  return box('vote', `${name} chưa quay lại`, 'Bạn nhận thắng ván này, hoặc chờ thêm bao lâu cũng được.', w.voters.includes(r.youId) ? '<button type="button" class="dt-btn" data-absent-vote="1">Nhận thắng</button>' : '');
}

function bindWait(on) {
  document.querySelectorAll('#btn-im-back, #btn-still-here').forEach((el) => on(el, 'click', () => wsSend({ type: 'im_back' })));
  document.querySelectorAll('[data-absent-vote]').forEach((el) => on(el, 'click', () => { sfx('ui_tap'); wsSend({ type: 'absent_vote', yes: el.dataset.absentVote === '1' }); }));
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
let weatherBannerTimer = null;
function closeWeatherBanner() {
  clearTimeout(weatherBannerTimer);
  weatherBannerTimer = null;
  if (!state.weatherBanner) return;
  state.weatherBanner = null;
  render();
}
function showWeatherBanner(g, { pinned = false, focus = 'weather', heading = '' } = {}) {
  if (!g || (!g.activeEvent && !g.nextEvent && !g.activeMonster && !g.nextMonster)) return;
  clearTimeout(weatherBannerTimer);
  weatherBannerTimer = null;
  const ms = 7500;
  const autoHeading = heading || (focus.includes('monster') ? `Thủy quái · Vòng ${g.roundNumber || 1}` : `Thời tiết · Vòng ${g.roundNumber || 1}`);
  state.weatherBanner = { id: `${Date.now()}`, pinned, focus, heading: autoHeading, at: Date.now(), ms };
  if (!pinned) {
    weatherBannerTimer = setTimeout(() => {
      if (state.weatherBanner && !state.weatherBanner.pinned) {
        state.weatherBanner = null;
        weatherBannerTimer = null;
        if (state.room?.game) render();
      }
    }, ms);
  }
}

const handPlay = createHandPlay({
  tap: tapCard,
  drew: (fromDeck) => { sfx('card_draw'); if (fromDeck) liftTop(document.getElementById('lb-draw-deck')); },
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

const PENDING_DIALOGS = ['trading_post', 'draw_start', 'claim', 'draw_carl', 'draw_pedro', 'draw_jesse', 'draw_pat', 'copy_captain', 'save_death'];
/** Bảng chọn lá chờ đòn đang diễn xong rồi mới hiện. Tính một lần cho mỗi lần chờ, vẽ lại không bắt chờ lại. */
let boardSeen = { key: '', wait: 0 };
function boardWait(p) {
  const key = `${p.type}:${p.claimId || ''}:${p.pair?.map((c) => c.uid).join() || ''}:${state.room.game.turnSeq}`;
  if (boardSeen.key !== key) boardSeen = { key, wait: Math.min(2600, Math.round(combatFxRemainingMs())) };
  return boardSeen.wait;
}
const PENDING_ATTACKS = ['attack', 'aoe_dodge', 'aoe_quickdraw', 'duel'];

/** Tự tay rút lá xin quẻ: nút dưới tay bài, chồng rút và hình lá trước tàu đều gọi vào đây. Trả về false nếu không phải lúc rút. */
let luckSentAt = 0;
let luckSentFor = '';
function drawLuck() {
  const call = state.room?.isSpectator ? null : luckCall(state.room?.game, state.room?.youId);
  if (!call) return false;
  const p = state.room.game.pending;
  const what = `${p.type}:${p.claimId || p.luckCard || ''}:${p.barrelsLeft ?? ''}:${p.targetId}:${state.room.game.turnSeq}`;
  if (what === luckSentFor && Date.now() - luckSentAt < 700) return true; // chạm hai lần liền cho cùng một việc chỉ tính một
  luckSentFor = what;
  luckSentAt = Date.now();
  sfx('barrel_check');
  liftTop(document.getElementById('lb-draw-deck'));
  drawNow();
  wsSend(call.send === 'choose_draw' ? { type: 'choose_draw', choice: {} } : { type: call.send });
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
  const handLay = handLayout(me.hand.length, window.innerWidth, window.innerHeight, screenScale(window.innerWidth, window.innerHeight), settings.value('handSize') / 100);

  // Bị tấn công thì chọn sẵn lá đỡ, người chơi chỉ còn một chạm
  const pendKey = awaitingDef ? `${g.turnPlayerId}:${pendingType}:${g.pending.attackerId}:${g.pending.dodgesNeeded}:${me.hand.length}` : '';
  if (pendKey !== state._pendKey) {
    state._pendKey = pendKey;
    clearIntent();
    if (awaitingDef) state.selectedCardUid = suggestedAnswer(g, me);
  }
  const hideRole = me.role !== 'marshal' && !r.isSpectator && settings.value('hideRole'); // Đô Đốc công khai nên không cần úp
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
    else if (reacting && g.pending?.targetId === p.id) status = isHostile ? { kind: 'react', text: 'Phải đỡ' } : { kind: 'turn', text: ['luck', 'draw_start', 'claim'].includes(pendingType) ? 'Đang rút' : 'Đang chọn' };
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
      self: mine ? { secret: hideRole, handLimit: me.handLimit, usable: acting ? g.options?.inPlay : {}, selected: it.kind === 'inPlay' ? it.card.uid : null, call: call?.card } : null,
      statusIcon,
      byWeight,
      Assets,
    });
  }).join('');

  // Lá phóng to giữa bàn: lá mình đang chọn, không thì lá đang tấn công
  const attackCard = isHostile && !g.winner && state.catalog?.cards?.find((x) => x.id === g.pending.cardId);
  const myPick = isMyTurn && (it.kind === 'card' || it.kind === 'inPlay') ? it.card : null;
  const showcaseHtml = myPick
    ? renderShowcase({ faceHtml: renderPlayCard(faceFor(myPick, me)), caption: '', tone: it.reason ? 'warn' : 'mine' })
    : attackCard ? renderShowcase({ faceHtml: renderPlayCard({ ...faceFor(attackCard, g.players.find((p) => p.id === g.pending.attackerId)), suit: null, rank: '' }), caption: '', tone: awaitingDef ? 'danger' : 'wait' }) : '';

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
  const inspectedAvSrc = inspectedPlayer
    ? resolveAvatarSrc(inspectedRoomP?.avatarId, inspectedPlayer.isBot ? Assets.lb.rolePortrait('bandit') : Assets.lb.rolePortrait('marshal'))
    : '';

  return `
    <div class="table-shell tb-expanded-arena">
      ${renderTopBoard({ g, room: r, open: Boolean(state.tableHeaderOpen), icon: Assets.icon, soundOn: settings.value('sfxEnabled'), tab: state.boardTab, who: state.boardWho, rules: () => quickRules(r, g.players.length, g), portraitOf, avatarOf: (p) => resolveAvatarSrc(p.avatarId) })}
      <div class="table-oval${showcaseHtml ? ' has-showcase' : ''}" id="lb-table-oval" data-seat-count="${ordered.length}" data-weather="${esc(g.activeEvent?.id || '')}" data-monster="${esc(g.activeMonster?.id || '')}" style="--stage-h:${liveOval?.clientHeight || 420}px;--seat-scale:${initLayout.seatScale};--deck-y:${initLayout.deckY}%;--deck-scale:${initLayout.deckScale};${Object.entries(midVars(initLayout.mid)).map(([k, v]) => `${k}:${v}`).join(';')}">
        <div class="weather-fx" aria-hidden="true"></div>
        <div class="dial ${g.turnDirection === -1 ? 'is-reverse' : ''}" id="lb-dial" aria-hidden="true">
          <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" />${[45, 135, 225, 315].map((deg) => `<path d="M90 3l18 7-18 7 5-7Z" transform="rotate(${deg} 100 100)" />`).join('')}</svg>
          ${g.winner ? '' : '<i class="dial-hand"></i>'}
        </div>
        ${rangeLinesHtml}
        <div class="env-chips">${renderEnvChips(g)}</div>
        ${renderWait(r)}
        ${showcaseHtml}
        ${renderPiles({ deckCount: g.deckCount, discardCount: g.discardCount || 0, last: g.lastDiscard || [], myTurn: isMyTurn, call: Boolean(call) })}
        ${seats}
        ${marketHtml}
      </div>
      ${state.sizeBar && !g.winner ? `<section class="mt-size st-wrap" data-key="mt-size" aria-label="Chỉnh cỡ bàn chơi">${settings.renderWide('tableSize')}${settings.renderWide('handSize')}<footer>${button('Về mức 100%', { kind: 'chip', on: { 'data-sz': 'reset' } })}${button('Xong', { kind: 'main', on: { 'data-sz': 'done' } })}</footer></section>` : ''}
      ${renderWeatherBanner(g, state.weatherBanner)}
      ${settings.renderVoiceSheet()}
      ${deviceCheck.renderAsk()}
      ${g.winner ? '' : `<button type="button" class="mt-gear" id="btn-match-settings" title="Cài đặt" aria-label="Cài đặt"><img src="${Assets.icon('gear')}" alt="" /></button>`}
      ${g.winner ? '' : '<button type="button" class="wr-info mt-info" id="btn-table-guide" title="Hướng dẫn chơi" aria-label="Hướng dẫn chơi"></button>'}
      ${state.opening ? '' : guide.renderBook(awaitingDef ? 'Bạn cần phản ứng ngay' : isMyTurn ? 'Tới lượt bạn' : '')}
      ${inspectedPlayer ? renderSeatCard({
        player: inspectedPlayer,
        seat: inspectedRoomP,
        face: renderSquareAvatar({ src: inspectedAvSrc, alt: '', frameId: inspectedRoomP?.frameId, isCustom: isCustomAvatar(inspectedRoomP?.avatarId), size: 42 }),
        myRange: r.isSpectator ? 0 : me?.range || 0,
        hpArt: (on) => Assets.lb.hpPlank(on),
        watch: r.isSpectator,
        voiceRow: inspectedPlayer.isBot || inspectedPlayer.id === r.youId ? '' : voice.personRow(inspectedPlayer.id, inspectedPlayer.name),
        pokes: inspectedPlayer.id === r.youId ? [] : POKES.map((x) => ({ ...x, src: pokeArt(x.id) })),
      }) : ''}
      ${!secret && !r.isSpectator && needsBoard(g, r.youId) ? renderDrawPanel({ g, art: (id) => { const x = g.players.find((q) => q.id === id); return x ? portraitOf(x) : ''; }, captainArt, pick: state.dpPick, wait: boardWait(g.pending) }) : ''}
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
      ${desk.renderSheet()}
      ${playerCard.renderSheet()}
      ${renderLeaveConfirm()}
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
        const deadline = r.wait ? r.wait.until : (g.phase === 'awaiting_response' && r.responseDeadlineAt) || r.turnDeadlineAt || state._localTurnDeadline;
        const timeLeft = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
        const prompt = secret ? { tone: 'warn', title: 'Đang lật bài', sub: 'Chờ lá ngửa mặt.' } : describeTurn({
          g, me, isMyTurn, lastLog, it,
          isSpectator: Boolean(r.isSpectator),
          isMyResponse: awaitingDef,
          canRespond: awaitingDef && [...me.hand, ...me.inPlay].some((c) => (g.options?.cards?.[c.uid] || g.options?.inPlay?.[c.uid])?.ok),
        });
        const actor = r.players?.find((p) => p.id === (g.phase === 'awaiting_response' ? g.pending?.targetId : g.turnPlayerId));
        if (actor && actor.id !== r.youId && !actor.isBot && !actor.auto && linkLabel(actor)) prompt.sub = `${actor.name} ${actor.link === 'lost' ? 'mất mạng' : 'đang vắng'}, hết giờ thì máy đi hộ.`;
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
          slots = ['', btn('btn-luck', call.text || 'Rút bài', 'is-call'), ''];
        } else if (awaitingDef && !isModalPending) {
          const answer = { duel: 'Đáp trả', aoe_quickdraw: 'Đẩy lùi' }[pendingType] || 'Né đòn';
          slots = [
            call ? btn('btn-luck', g.pending.barrelsLeft > 1 ? `Lật vỏ thép (${g.pending.barrelsLeft})` : 'Lật vỏ thép', 'is-call') : '',
            btn('btn-confirm-def', answer, '', !(it.card && it.opt?.ok)),
            btn('btn-take-hit', 'Chịu mất 1 máu', 'danger'),
          ];
        } else if (awaitingDef && pendingType === 'trading_post') {
          slots = ['', btn('btn-tp-take', 'Lấy lá này', '', !poolPick), ''];
        } else if (isMyTurn) {
          slots = [
            it.card ? btn('btn-cancel-sel', 'Bỏ chọn', 'ghost') : '',
            it.card && !it.targets && !it.reason ? btn('btn-confirm-play', it.need ? `Đánh ${it.picked.length}/${it.need}` : 'Đánh lá này', '', !isReady(it)) : '',
            btn('btn-end-turn', 'Hết lượt', it.card ? 'ghost' : ''),
          ];
        }
        const abilityOpt = (acting || g.options?.mode === 'wait') && (g.options?.abilities || [])[0];
        const ability = abilityOpt ? { ...abilityOpt, on: it.kind === 'ability' } : null;
        return `
      <div class="hand-tray ${isMyTurn ? 'is-my-turn' : awaitingDef ? 'is-under-attack' : ''}">
        ${hideRole ? `<button type="button" class="me-role is-secret is-${me.role === 'bandit' ? 'bandit' : me.role === 'drifter' ? 'drifter' : 'law'} lk" data-role-hold aria-label="Vai của bạn đang giấu trong mặt dây chuyền. Chạm để xem" title="Chạm để xem vai">
          <span class="lk-box"><i class="lk-glow"></i><img class="lk-case" src="${Assets.url('games/loan-bien/hud/locket_case.webp')}" alt="" /><img class="lk-face" src="${Assets.lb.rolePortrait(me.role)}" alt="" /><i class="lk-spark"></i><span class="lk-lid"><img src="${Assets.url('games/loan-bien/hud/locket_lid.webp')}" alt="" /><img src="${Assets.url('games/loan-bien/hud/locket_back.webp')}" alt="" /></span></span>
          <b class="lk-hint">Xem vai</b><b class="lk-role">${esc(roleShortName(me.role))}</b><em>${esc(GOAL[me.role]?.() || '')}</em>
        </button>` : `<button type="button" class="me-role is-${me.role === 'bandit' ? 'bandit' : me.role === 'drifter' ? 'drifter' : 'law'}" id="btn-my-role" aria-label="Vai của bạn: ${esc(roleName(me.role))}. Chạm để xem mục tiêu" title="Xem vai và mục tiêu"><img src="${Assets.lb.rolePortrait(me.role)}" alt="" /><b>${esc(roleShortName(me.role))}</b></button>`}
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
    ${state.zoomedCard ? renderGearCard({ card: state.zoomedCard, face: me.hand.some((c) => c.uid === state.zoomedCard.uid) ? faceFor(state.zoomedCard, me) : state.zoomedCard, g, youId: r.youId, iconOf: statusIcon, sort: byWeight }) : ''}
    ${state.showReveal && !r.isSpectator ? (() => {
      const roleKey = ['marshal', 'deputy', 'bandit', 'drifter'].includes(me.role) ? me.role : 'drifter';
      return renderOpening({ me, roleKey, role: roleCard(roleKey), expansions: (r.enabledExpansions || []).filter((id) => id !== 'base').map((id) => state.catalog?.expansions?.find((e) => e.id === id)?.nameVi).filter(Boolean), opening: state.opening, secret: !state.opening && hideRole && me.alive, crew: ordered, youId: r.youId, art: portraitOf });
    })() : ''}
  `;
}

const findGameRecord = (gameId) => games.get(gameId);


/** Màu và phụ đề trang của một trò, lấy từ game.config.json nên trò mới không cần thêm gì ở đây. */
function getGameVisualMeta(gameId) {
  const g = findGameRecord(gameId);
  const color = g?.accentColor || '#c9963e';
  return {
    glow: `color-mix(in srgb, ${color} 42%, transparent)`,
    border: color,
    subtitle: [g?.categoryVi, g && games.size(g)].filter(Boolean).join(' · '),
  };
}

/** Bấm vào hộp game: cảnh riêng của trò (transitions/scenes/<slug>.js) phủ màn hình, hộp bay vào giữa rồi đáp xuống trang của trò. */
function openGameWithTransition(gameId, sourceEl) {
  const g = findGameRecord(gameId);
  if (!g || scenes.isPlaying()) return;
  sfx('open_game');
  const img = sourceEl?.querySelector?.('img');
  scenes.play({
    slug: g.slug,
    tint: g.accentColor,
    title: Assets.wordmark(g.slug, getLocale()) ? { img: Assets.wordmark(g.slug, getLocale()) } : g.name,
    sub: getGameVisualMeta(gameId).subtitle,
    box: { src: Assets.gameBox(gameId) || Assets.gamePlaque(gameId) || Assets.gameThumb(gameId), from: img?.getBoundingClientRect(), land: () => document.querySelector('.tb-game-hero-box') },
    swap() {
      state.activeGameId = gameId;
      state.nav = 'game';
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
  });
}
/** Rê chuột hay chạm vào hộp nào thì dựng sẵn cảnh của trò đó, lúc bấm là chạy ngay. */
document.addEventListener('pointerover', (e) => {
  const id = e.target.closest?.('[data-open-game]')?.dataset.openGame;
  if (id) scenes.prepare(findGameRecord(id)?.slug);
}, { passive: true });

/** Vừa bấm lập bàn, vào bàn: lần nhận phòng kế tiếp được diễn cảnh vào phòng. Tải lại trang hay nối lại mạng thì không diễn. */
let enterUntil = 0;
function expectRoom(gameId) {
  enterUntil = Date.now() + 12_000;
  scenes.prepare(findGameRecord(gameId || 'loan_bien')?.slug, 'room');
}
function enterRoom(msg) {
  enterUntil = 0;
  sfx('open_game');
  scenes.play({ slug: findGameRecord(msg.gameId || 'loan_bien')?.slug, moment: 'room', swap: render });
}

function renderGamePage(gameId) {
  const g = findGameRecord(gameId) || { id: gameId, name: 'Trò chơi', minPlayers: 4, maxPlayers: 7, isPlayable: false };
  const meta = getGameVisualMeta(gameId);
  const boxSrc = resolveGameBox(gameId) || Assets.gameBox(gameId) || Assets.gamePlaque(gameId) || Assets.gameThumb(gameId);
  const gameRooms = roomsOf(gameId);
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
              <span>${g.id === 'co_caro' ? 'Bàn 15 x 15' : g.id === 'tac_ke' ? '108 lá, thêm Bão Nhiệt Đới' : g.id === 'ban_tau' ? 'Sáu thuyền trưởng' : isLoanBien ? '80 lá bài gốc' : (isMaSoi ? (state.maSoiPreviewPhase === 'day' ? 'Pha Ngày' : 'Pha Đêm') : 'Chuẩn Tụ Bàn')}</span>
            </div>
          </div>
          <div class="tb-hero-actions">
            ${g.isPlayable
              ? `<button type="button" class="tb-btn-gold" id="btn-game-create-room">${ICONS.swords}<span>TẠO BÀN ${esc(g.name.toUpperCase())}</span></button>${g.solo ? `<button type="button" class="tb-btn-brass-ghost" data-solo="open" data-id="${esc(g.id)}">${ICONS.swords}<span>Đấu với máy</span></button>` : ''}
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Luật chơi</span></button>`
              : `<button type="button" class="tb-btn-gold" data-hb="follow" data-id="${esc(g.id)}">${ICONS.bell}<span>${state.account?.settings?.followGames?.includes(g.id) ? 'Đã hẹn báo' : 'Báo tôi khi ra mắt'}</span></button>
                 <button type="button" class="tb-btn-brass-ghost" id="btn-game-open-guide">${ICONS.guide}<span>Xem trước luật chơi</span></button>`}
          </div>
        </div>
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
                    <h4>Chưa có bàn ${esc(g.name)} nào đang mở</h4>
                    <p>Mở bàn mới ngay để mời bạn bè qua mã phòng hoặc ghép Bot AI luyện tay!</p>
                    <button type="button" class="tb-btn-gold" style="padding:8px 18px;font-size:13px" id="btn-game-empty-create">${ICONS.swords}<span>Mở bàn ngay</span></button>
                  </div>`
                : gameRooms.map((r) => {
                  const isPriv = Boolean(r.isPrivate);
                  const canJoin = Boolean(r.code) && (!isPriv || r.canRejoin);
                  return `
                  <div class="tb-room-row ${isPriv ? 'is-private' : 'is-public'}">
                    <img src="${Assets.gameBox(gameId, 'base') || '/assets/platform/hub/games/loan_bien_logo.png'}" alt="${esc(g.name)}" style="width:42px;height:42px;object-fit:contain" />
                    <div class="tb-room-info">
                      <div class="tb-room-name-row">
                        <div class="tb-room-name">${esc(r.hostName)} · ${esc(g.name)}</div>
                        <span class="ht-tag ${isPriv ? 'is-private' : 'is-public'}"><img src="${Assets.icon(isPriv ? 'lock' : 'globe')}" width="12" height="12" alt="" />${isPriv ? 'Riêng tư' : 'Công khai'}</span>
                      </div>
                      <div class="tb-room-sub">${!isPriv && r.code ? `<span class="tb-room-code">${esc(r.code)}</span>` : '<span>Cần mã mời</span>'}<span>${ICONS.users} ${r.playerCount}/${r.maxPlayers}</span></div>
                    </div>
                    ${canJoin
                      ? `<button type="button" class="tb-btn-emerald" style="padding:6px 12px;font-size:12px" data-join="${esc(r.code)}">${r.canRejoin ? 'Về bàn' : (r.status === 'playing' ? 'Xem' : 'Vào')}</button>`
                      : `<button type="button" class="tb-btn-brass-ghost" style="padding:6px 12px;font-size:12px" data-nav="play" data-focus-code="1">Nhập mã</button>`}
                  </div>`;
                }).join('')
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
          <button type="button" class="tb-wallet-pill" data-sp="vip" aria-label="${Number(gem).toLocaleString('vi-VN')} kim cương, mở VIP và nạp">${ICONS.gem}<span>${Number(gem).toLocaleString('vi-VN')}</span></button>`}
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
        <img class="tb-top-mascot" src="${Assets.brandMark()}" width="36" height="36" alt="Tụ Bàn" />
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
const followStrips = setupDragScroll();
let onPaint = () => {}; // việc làm sau mỗi lần vẽ của các phần nằm ngoài khung app, gán ở cuối file
function render() {
  if (scenes.isCovering()) return; // cảnh chuyển đang phủ dần: chờ kín màn rồi mới vẽ màn mới
  const el = document.activeElement;
  const typing = el?.id && el.matches('input:not([type=checkbox]):not([type=radio]), textarea') ? { id: el.id, value: el.value, at: el.selectionStart } : null;
  const SCROLL = '.tb-modal-body, .pop-body, .tk-list, .shop-scroll, .pg-sheet-body, .pf-form, .gm-shelf, .gc-row, .nt-scroll';
  const tops = _tbViewKeyNow() === _tbLastViewKey ? [...document.querySelectorAll(SCROLL)].map((x) => [x.className, x.scrollTop, x.scrollLeft]) : [];
  paint();
  followStrips();
  calls.paint();
  voice.paint();
  music.follow();
  onPaint();
  for (const [cls, top, left] of tops) if (top || left) { const same = [...document.querySelectorAll(SCROLL)].find((x) => x.className === cls); if (same) { same.scrollTop = top; same.scrollLeft = left; } }
  roomChat.follow();
  if (_tbViewChanged) games.reveal();
  const next = typing && document.getElementById(typing.id);
  if (!next || next === document.activeElement) return;
  next.value = typing.value;
  next.focus({ preventScroll: true });
  try { next.setSelectionRange(typing.at, typing.at); } catch {}
}

/* ---------- Trận của mình vẫn đang chạy mà máy này chưa ngồi vào: vừa thoát, hoặc đang mở ở máy khác ---------- */
const askedBack = new Set(); // bàn đã hỏi rồi thì không bật hộp hỏi nữa, dải nhắc vẫn còn
const myOpenSeat = () => (state.room ? null : (state.liveRooms || []).filter((r) => r.code && ['active', 'rejoin'].includes(r.viewerSeat) && ['waiting', 'playing'].includes(r.status)).at(-1) || null);
function renderBackBanner() {
  const r = myOpenSeat();
  if (!r) return '';
  const playing = r.status === 'playing';
  return `
    <div class="tb-return-room-bar is-back">
      <div class="tb-return-room-info">${ICONS.anchor}<span>${playing ? 'Trận chưa xong, vẫn vào lại được' : 'Bạn còn ghế ở phòng chờ'}</span><b>${esc(games.nameOf(r.gameId || 'loan_bien'))}</b><small>${r.viewerSeat === 'active' ? 'Đang mở ở máy khác' : `Mã ${esc(r.code)}`}</small></div>
      <div class="tb-return-room-actions"><button type="button" class="tb-btn-emerald" data-join="${esc(r.code)}">${r.viewerSeat === 'active' ? 'Chơi ở đây' : playing ? 'Vào lại trận' : 'Vào lại'}</button></div>
    </div>`;
}
/** Mở app mà còn trận dở: hỏi một lần cho mỗi bàn. */
function renderBackSheet() {
  const r = myOpenSeat();
  if (!r || r.status !== 'playing' || askedBack.has(r.code) || state.dockPanel || signIn.isOpen?.()) return '';
  const away = r.viewerSeat === 'active';
  return sheet({
    title: 'Trận đang chơi dở',
    close: { 'data-back': 'later', 'data-id': r.code },
    cls: 'lv',
    body: choices([
      { art: Assets.choice('seat'), title: away ? 'Chơi tiếp ở máy này' : 'Vào lại trận', text: away ? `Trận ${games.nameOf(r.gameId)} đang mở ở máy khác của bạn. Vào đây thì máy kia tự rời bàn.` : `Trận ${games.nameOf(r.gameId)} vẫn đang chạy, ghế của bạn còn nguyên.`, tone: 'main', on: { 'data-back': 'go', 'data-id': r.code } },
      { art: Assets.choice('door'), title: 'Để sau', text: 'Dải nhắc ở đầu trang vẫn còn, bấm vào lại lúc nào cũng được khi trận chưa xong.', on: { 'data-back': 'later', 'data-id': r.code } },
    ]),
  });
}
delegate('back', {
  go: (el) => { askedBack.add(el.dataset.id); joinRoom(el.dataset.id); },
  later: (el) => { askedBack.add(el.dataset.id); render(); },
});

function requestLeaveRoom() {
  if (!state.room) return;
  state.leaveConfirmOpen = true;
  render();
}

/** Hỏi trước khi rời bàn. Mỗi cách rời là một hàng ghi rõ chuyện gì xảy ra với ghế của mình. */
function renderLeaveConfirm() {
  if (!state.leaveConfirmOpen || !state.room) return '';
  const r = state.room;
  const inGame = Boolean(r.game && r.game.phase !== 'finished');
  const others = r.players.filter((p) => !p.isBot && p.id !== r.youId).length + (r.spectators?.length || 0);
  // Đã bấm đúng nút Thoát thì chỉ hỏi lại một câu, không bắt chọn lần nữa
  const quit = state.leaveConfirmOpen === 'quit' && !r.isSpectator;
  const lose = inGame ? 'Máy đánh thay ghế của bạn. Trận chưa xong thì vẫn vào lại được từ danh sách phòng.'
    : r.hostId !== r.youId ? 'Bỏ ghế này. Muốn quay lại phải vào phòng từ đầu.'
      : others ? 'Bỏ ghế này. Người khác trong phòng lên làm chủ phòng.' : 'Bỏ ghế này. Không còn ai nên phòng sẽ đóng.';
  if (quit) return sheet({
    title: inGame ? 'Thoát trận?' : 'Thoát phòng?',
    close: { 'data-leave': 'stay' },
    cls: 'lv is-quit',
    body: `<p class="lv-say"><img src="${Assets.choice('door')}" alt="" /><span>${esc(lose)}</span></p>`,
    foot: button('Ở lại', { on: { 'data-leave': 'stay' } }) + button(inGame ? 'Thoát trận' : 'Thoát phòng', { kind: 'danger', on: { 'data-leave': 'go' } }),
  });
  return sheet({
    title: r.isSpectator ? 'Thôi xem bàn này?' : inGame ? 'Bạn muốn ra đâu?' : 'Rời phòng chờ?',
    close: { 'data-leave': 'stay' },
    cls: 'lv',
    body: choices(r.isSpectator
      ? [{ art: Assets.choice('door'), title: 'Thôi xem', text: `Rời bàn ${r.roomCode}. Người đang chơi không bị ảnh hưởng.`, tone: 'danger', on: { 'data-leave': 'go' } }]
      : [
        state.roomMinimized ? { art: Assets.choice('seat'), title: inGame ? 'Chơi tiếp' : 'Quay lại phòng', text: `Ghế ở phòng ${r.roomCode} vẫn đang giữ cho bạn.`, tone: 'main', on: { 'data-leave': 'back' } }
          : { art: Assets.choice('seat'), title: 'Về sảnh, giữ ghế', text: inGame ? 'Ghế vẫn là của bạn. Tới lượt thì bạn được gọi về, quá 20 giây thì máy đi hộ tới khi bạn quay lại.' : `Ghế ở phòng ${r.roomCode} vẫn là của bạn. Bấm Chơi tiếp để quay lại.`, tone: 'main', on: { 'data-leave': 'minimize' } },
        { art: Assets.choice('door'), title: inGame ? 'Thoát trận' : 'Thoát phòng', text: lose, tone: 'danger', on: { 'data-leave': 'go' } },
      ]),
    foot: button(state.roomMinimized ? 'Để sau' : 'Ở lại', { on: { 'data-leave': 'stay' } }),
  });
}
delegate('leave', {
  stay: () => { state.leaveConfirmOpen = false; render(); },
  quit: () => { state.tableHeaderOpen = false; state.leaveConfirmOpen = 'quit'; render(); },
  minimize: () => {
    Object.assign(state, { leaveConfirmOpen: false, tableHeaderOpen: false, roomMinimized: true, nav: 'play', dockPanel: null, mobileNavOpen: false });
    render();
    refreshHubData();
  },
  back: () => { Object.assign(state, { leaveConfirmOpen: false, roomMinimized: false, dockPanel: null, mobileNavOpen: false }); render(); },
  go: () => {
    Object.assign(state, { leaveConfirmOpen: false, tableHeaderOpen: false, roomMinimized: false });
    wsSend({ type: 'leave_room' });
  },
});

function _tbViewKeyNow() {
  if (state.room?.game && !state.roomMinimized) return `game_match:${state.room.roomCode}`;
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

  setPlace({ room: state.room && !state.roomMinimized });
  link.place();
  // Activate isolated per-game theme (loan-bien, ma-soi, or platform hub)
  if (state.room?.game && !state.roomMinimized) {
    setGameTheme(state.room.gameId || 'loan-bien', { phase: state.room.game?.phase });
  } else if (state.room) {
    setGameTheme(state.room.gameId || 'loan-bien');
  } else if (state.nav === 'game' && state.activeGameId === 'ma_soi') {
    setGameTheme('ma-soi', { phase: state.maSoiPreviewPhase });
  } else if (state.nav === 'game' && state.activeGameId === 'loan_bien') {
    setGameTheme('loan-bien');
  } else if (state.nav === 'game' && ['co_caro', 'tac_ke', 'ban_tau'].includes(state.activeGameId)) {
    setGameTheme(state.activeGameId);
  } else {
    setGameTheme('platform');
  }

  shop.dressTable(state.room?.game ? state.room.gameId || 'loan-bien' : null);

  if (tableOf() && !state.roomMinimized) {
    syncToastDom();
    patch(appEl, tableOf().renderTable());
    tableOf().settle();
    say.sync();
    tableBinds.abort();
    tableBinds = new AbortController();
    bindWait((el, type, fn) => el.addEventListener(type, fn, { signal: tableBinds.signal }));
    for (const b of appEl.querySelectorAll('[data-inspect-room-player]')) b.addEventListener('click', () => playerCard.open(b.dataset.inspectRoomPlayer), { signal: tableBinds.signal });
    return void roomChat.follow();
  }
  if (state.room?.game && !state.roomMinimized) {
    syncToastDom();
    const handWas = handPlay.before();
    patch(appEl, renderTabletop());
    handPlay.settle(handWas, dealHand);
    summary.sync();
    say.sync();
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
    on(document.getElementById('char-inspect-bg'), 'click', (e) => {
      const poke = e.target.closest?.('[data-throw]');
      if (poke) { wsSend({ type: 'room_interact', actionId: poke.dataset.throw, targetId: state.inspectedPlayerId }); state.inspectedPlayerId = null; return render(); }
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
    bindWait(on);
    on(document.getElementById('lb-card-zoom-modal'), 'click', (e) => {
      const other = e.target.closest?.('[data-zoom-uid]')?.dataset.zoomUid; // xem trang bị khác của cùng một tàu
      if (!other && e.target.closest?.('.sc') && !e.target.closest('.sc-x')) return; // chạm vào trong bảng thì giữ nguyên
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
    for (const id of ['btn-match-settings', 'btn-table-settings']) on(document.getElementById(id), 'click', (e) => { e.stopPropagation(); state.tableHeaderOpen = false; if (id === 'btn-match-settings') settings.show('display'); desk.open('settings'); });
    on(document.getElementById('lb-draw-deck'), 'click', (e) => {
      if (drawLuck()) return;
      riffle(e.currentTarget);
      sfx('deck_tap');
      const gg = state.room?.game;
      if (gg) notify(`Chồng rút còn ${gg.deckCount} lá · Chồng bỏ ${gg.discardCount || 0} lá`);
    });
    on(document.getElementById('btn-leave-room'), 'click', requestLeaveRoom);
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
    document.querySelectorAll('[data-dp-pick]').forEach((b) => on(b, 'click', () => {
      sfx('card_select');
      state.dpPick = state.dpPick === b.dataset.dpPick ? null : b.dataset.dpPick;
      render();
    }));
    document.querySelectorAll('[data-dp-send]').forEach((b) => on(b, 'click', () => {
      const choice = JSON.parse(b.dataset.dpSend);
      const p = state.room.game.pending;
      sfx('card_choose');
      rememberFrom(b);
      state.dpPick = null;
      if (p.pair) { drawNow(); return safeSend({ type: p.type === 'luck' ? 'draw_luck' : 'barrel_check', ...choice }); }
      safeSend({ type: 'choose_draw', choice });
    }));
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
    on(document.getElementById('btn-end-turn'), 'click', () => {
      const me = state.room.game.players.find((p) => p.id === state.room.youId);
      clearIntent();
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
      const gNow = state.room?.game;
      if (!gNow) return;
      const focus = el.dataset.env;
      showWeatherBanner(gNow, {
        pinned: true,
        focus,
        heading: focus.includes('monster') ? 'Thông tin Thủy quái' : 'Thông tin Thời tiết',
      });
      render();
    }));
    on(document.getElementById('btn-weather-banner-close'), 'click', closeWeatherBanner);
    on(document.getElementById('btn-weather-banner-ok'), 'click', closeWeatherBanner);
    on(document.getElementById('lb-weather-banner-wrap'), 'click', (e) => {
      if (e.target.id === 'lb-weather-banner-wrap' && state.weatherBanner?.pinned) closeWeatherBanner();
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
  const hasMinimizedRoom = Boolean(state.room && state.roomMinimized);
  const minInGame = Boolean(state.room?.game && state.room.game.phase !== 'finished');
  const returnRoomBanner = hasMinimizedRoom ? `
    <div class="tb-return-room-bar">
      <div class="tb-return-room-info">
        ${ICONS.anchor}
        <span>${minInGame ? 'Trận đang diễn ra' : 'Đang ở phòng chờ'}</span>
        <b>${esc(state.room.roomCode)}</b>
        <small>${state.room.players?.length || 1}/${state.room.maxPlayers} người</small>
      </div>
      <div class="tb-return-room-actions">
        <button type="button" class="tb-btn-emerald" id="btn-return-room">${minInGame ? (calledFor ? 'Đến lượt bạn' : 'Chơi tiếp') : 'Quay lại phòng'}</button>
        <button type="button" class="tb-btn-crimson" id="btn-return-leave" data-leave="quit">${minInGame ? 'Thoát trận' : 'Thoát phòng'}</button>
      </div>
    </div>
  ` : '';
  const playReady = inWaitingRoom ? readyFx.track(state.room) : null;
  if (!inWaitingRoom) guide.closeBook();
  const kept = Object.fromEntries([...appEl.querySelectorAll('[data-keep-scroll]')].map((el) => [el.dataset.keepScroll, el.scrollTop]));
  const content = inWaitingRoom ? renderWaitingRoom() : `${returnRoomBanner || renderBackBanner()}${state.nav === 'play' ? renderPlayHome() : renderSecondary()}`;
  syncToastDom();
  // Phòng chờ được vẽ lại mỗi khi có người vào, sẵn sàng hay nhắn tin: chỉ sửa chỗ khác nhau, nên khung chat, ô đang gõ và hiệu ứng đứng yên
  const page = `
    <div class="hub-layout ${inWaitingRoom ? 'in-pirate-lobby' : ''}">
      ${inWaitingRoom ? '' : renderRail()}
      <main class="main-stage ${inWaitingRoom ? 'pirate-stage' : ''}" data-key="main-${inWaitingRoom ? 'room' : `${state.nav}-${state.nav === 'game' ? state.activeGameId : ''}`}">${content}</main>
    </div>
    ${inWaitingRoom ? '' : renderMobileBottomNav()}
    ${friends.renderInviteCard()}
    ${roomMenu.renderSheet()}
    ${roomSettings.renderSheet()}
    ${desk.renderSheet()}
    ${ranking.renderSheet()}
    ${playerCard.renderSheet()}
    ${inWaitingRoom ? guide.renderBook() : ''}
    ${guide.renderSheet()}
    ${newTable.renderSheet()}${solo.renderSheet()}
    ${friends.renderInviteModal()}
    ${shop.renderItem()}
    ${profile.renderSheet()}
    ${signIn.renderSheet()}${mini.renderConfirm()}
    ${deviceCheck.renderAsk()}
    ${install.renderSheet()}
    ${renderLeaveConfirm() || renderBackSheet()}
  `;
  // Mọi màn đều chỉ sửa chỗ khác nhau: gạt một nút hay mở một món thì phần còn lại của trang đứng yên, không giật. Đổi màn thì `data-key` của main khác nên dựng mới
  patch(appEl, page);
  say.sync();
  tableBinds.abort(); // nút ở phòng chờ giữ nguyên qua các lần vẽ nên gỡ tay nghe cũ trước khi gắn tay nghe mới
  tableBinds = new AbortController();
  const { signal } = tableBinds;
  if (_tbViewChanged || prevScrollY > 0) window.scrollTo(0, prevScrollY); // màn mới luôn mở từ đầu trang
  for (const el of appEl.querySelectorAll('[data-keep-scroll]')) el.scrollTop = kept[el.dataset.keepScroll] || 0;
  playReady?.();
  kickFx.flush();
  document.querySelectorAll('[data-open-invite-friends]').forEach((b) => b.addEventListener('click', friends.openInvite, { signal }));

  document.getElementById('btn-mobile-nav')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); }, { signal });
  document.getElementById('btn-mobile-nav-top')?.addEventListener('click', () => { state.mobileNavOpen = !state.mobileNavOpen; render(); }, { signal });
  document.getElementById('btn-hero-guide')?.addEventListener('click', () => guide.open('loan_bien'), { signal });
  document.getElementById('btn-mobile-nav-close')?.addEventListener('click', () => { state.mobileNavOpen = false; render(); }, { signal });
  document.getElementById('mobile-nav-backdrop')?.addEventListener('click', () => { state.mobileNavOpen = false; render(); }, { signal });
  document.getElementById('rail-home')?.addEventListener('click', () => {
    state.nav = 'play';
    if (state.room && !state.room.game) state.roomMinimized = true;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
  }, { signal });
  document.getElementById('btn-return-room')?.addEventListener('click', () => {
    state.roomMinimized = false;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
  }, { signal });
  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
    state.nav = b.dataset.nav;
    if (state.nav === 'guide') state.guideGameId = null;
    if (state.room && !state.room.game) state.roomMinimized = true;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
    refreshHubData();
    if (b.dataset.focusCode) {
      requestAnimationFrame(() => {
        const mob = document.getElementById('join-code-input-m');
        const desk = document.getElementById('join-code-input');
        const el = (mob && mob.offsetParent !== null) ? mob : (desk || mob);
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); el.classList.add('is-code-pulse'); setTimeout(() => el.classList.remove('is-code-pulse'), 1400); }
      });
    }
  }, { signal }));
  document.querySelectorAll('[data-dock]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    desk.open(b.dataset.dock);
  }, { signal }));
  document.getElementById('btn-last-summary')?.addEventListener('click', () => summary.reopen(), { signal });
  document.querySelectorAll('[data-toast]').forEach((b) => b.addEventListener('click', () => notify(b.dataset.toast), { signal }));
  const runQuickPlay = async () => {
    const gameId = games.current()?.isPlayable ? games.current().id : 'loan_bien';
    const { rooms = [] } = await findRooms({ game: gameId, kind: 'open', limit: 1 }).catch(() => ({})); // hỏi máy chủ vì trang đầu của sảnh có thể không có bàn của trò này
    const openWaiting = rooms[0];
    if (openWaiting) {
      const joinOpen = () => joinRoom(openWaiting.code);
      if (mustSignIn()) return openAuthPrompt(joinOpen, 'Vào xong là bạn ngồi vào bàn ngay.');
      return joinOpen();
    }
    createRoom(false, ['base'], gameId);
  };
  document.getElementById('btn-quick-play')?.addEventListener('click', runQuickPlay, { signal });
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
  }), { signal });

  document.getElementById('btn-game-create-room')?.addEventListener('click', () => newTable.open(state.activeGameId), { signal });
  document.getElementById('btn-game-empty-create')?.addEventListener('click', () => newTable.open(state.activeGameId), { signal });
  document.getElementById('btn-game-back-hub')?.addEventListener('click', () => { state.nav = 'play'; state.activeGameId = null; render(); }, { signal });
  document.getElementById('btn-game-open-guide')?.addEventListener('click', () => guide.open(state.activeGameId || 'loan_bien'), { signal });
  document.getElementById('btn-masoi-phase-toggle')?.addEventListener('click', () => {
    state.maSoiPreviewPhase = state.maSoiPreviewPhase === 'day' ? 'night' : 'day';
    render();
  }, { signal });

  // 60fps Damped Spring 3D Hover Tilt & Specular Foil Sheen on physical collectible game boxes
  attachSmoothBoxMotion(appEl);

  // Cinematic Portal Transition when clicking any game box or mini-game card
  document.querySelectorAll('[data-open-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameWithTransition(btn.dataset.openGame, btn), { signal });
  });
  document.querySelectorAll('[data-launch-game]').forEach((b) => b.addEventListener('click', () => newTable.open(b.dataset.launchGame), { signal }));
  const doJoinByInput = (inputId) => {
    const code = (document.getElementById(inputId)?.value || '').trim().toUpperCase();
    if (!code) return notify('Nhập mã phòng 6 ký tự.');
    const run = () => joinRoom(code);
    if (mustSignIn()) return openAuthPrompt(run, `Vào xong là bạn ngồi vào bàn ${code} ngay.`);
    run();
  };
  document.getElementById('btn-join-code')?.addEventListener('click', () => doJoinByInput('join-code-input'), { signal });
  document.getElementById('btn-join-code-m')?.addEventListener('click', () => doJoinByInput('join-code-input-m'), { signal });
  document.querySelectorAll('[data-return-room]').forEach((b) => b.addEventListener('click', () => {
    state.roomMinimized = false;
    state.dockPanel = null;
    state.mobileNavOpen = false;
    render();
  }, { signal }));
  document.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => {
    const code = b.dataset.join;
    const seat = b.dataset.seatState;
    const run = () => joinRoom(code);
    if (seat === 'rejoin' || seat === 'active') return run();
    if (mustSignIn()) return openAuthPrompt(run, 'Vào xong là bạn ngồi vào bàn ngay.');
    run();
  }, { signal }));

  document.getElementById('btn-leave-room')?.addEventListener('click', requestLeaveRoom, { signal });
  document.querySelectorAll('[data-add-bot]').forEach((b) => b.addEventListener('click', () => wsSend({ type: 'add_bot' }), { signal }));
  document.getElementById('btn-toggle-ready')?.addEventListener('click', () => wsSend({ type: 'toggle_ready' }), { signal });
  document.getElementById('btn-toggle-privacy')?.addEventListener('click', () => wsSend({ type: 'toggle_privacy' }), { signal });
  document.querySelectorAll('[data-remove-bot]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    // Máy thì bớt luôn, thêm lại chỉ một chạm. Người thật thì hỏi lại, vì chạm nhầm là họ mất chỗ
    const it = state.room?.players.find((p) => p.id === b.dataset.removeBot);
    if (it && !it.isBot) { Object.assign(state, { kickAsk: it.id, keyAsk: null }); return render(); }
    return wsSend({ type: 'kick_player', targetId: b.dataset.removeBot });
  }, { signal }));
  document.querySelectorAll('[data-kick-yes]').forEach((b) => b.addEventListener('click', () => { state.kickAsk = null; wsSend({ type: 'kick_player', targetId: b.dataset.kickYes }); }, { signal }));
  document.querySelectorAll('[data-kick-no]').forEach((b) => b.addEventListener('click', () => { state.kickAsk = null; render(); }, { signal }));
  document.getElementById('btn-start-game')?.addEventListener('click', () => wsSend({ type: 'start_game' }), { signal });
  document.getElementById('btn-copy-code')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(state.room.roomCode);
    state.inviteTipVisible = false;
    clearTimeout(inviteTipTimer);
    notify(`Đã sao chép ${state.room.roomCode}`);
  }, { signal });
  document.getElementById('btn-dismiss-invite-tip')?.addEventListener('click', dismissInviteTip, { signal });
  document.querySelectorAll('[data-toggle-exp]').forEach((b) => b.addEventListener('click', () => wsSend({ type: 'toggle_expansion', expansionId: b.dataset.toggleExp, on: b.getAttribute('aria-checked') !== 'true' }), { signal }));

  document.getElementById('btn-tool-chat')?.addEventListener('click', () => {
    setRoomChat(!state.lobbyChatOpen);
  }, { signal });
  document.querySelectorAll('[data-lbpop]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = b.dataset.lbpop;
    state.lobbyBottomPop = state.lobbyBottomPop === next ? null : next;
    render();
  }, { signal }));
  document.querySelectorAll('[data-lbpop-close]').forEach((b) => b.addEventListener('click', () => {
    state.lobbyBottomPop = null;
    render();
  }, { signal }));
  document.querySelectorAll('[data-key-ask]').forEach((el) => el.addEventListener('click', () => { state.keyAsk = el.dataset.keyAsk || null; state.kickAsk = null; render(); }, { signal }));
  document.querySelectorAll('[data-key-give]').forEach((el) => el.addEventListener('click', () => { state.keyAsk = null; wsSend({ type: 'transfer_host', targetId: el.dataset.keyGive }); render(); }, { signal }));
  document.getElementById('btn-room-guide')?.addEventListener('click', openRoomGuide, { signal });
  document.getElementById('btn-min-chat')?.addEventListener('click', () => setRoomChat(false), { signal });
  document.getElementById('btn-toggle-exp-panel')?.addEventListener('click', () => {
    state.lobbyExpOpen = !state.lobbyExpOpen;
    render();
  }, { signal });
  document.getElementById('btn-lobby-menu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.dockPanel = null;
    roomMenu.toggle();
  }, { signal });
  document.getElementById('btn-lobby-home')?.addEventListener('click', () => {
    state.lobbyDrawerOpen = false;
    state.dockPanel = null;
    state.nav = 'play';
    state.roomMinimized = true;
    render();
    refreshHubData();
  }, { signal });
  document.getElementById('btn-tool-exp')?.addEventListener('click', () => {
    state.lobbyExpOpen = !state.lobbyExpOpen;
    render();
  }, { signal });
  document.querySelectorAll('[data-inspect-room-player]').forEach((b) => b.addEventListener('click', () => playerCard.open(b.dataset.inspectRoomPlayer), { signal }));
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

/** Theo cỡ màn hình thật: chiều cao trừ thanh địa chỉ của điện thoại, và tính lại bàn chơi khi xoay máy. */
function watchViewport() {
  const size = () => document.documentElement.style.setProperty('--ui-k', screenScale(innerWidth, innerHeight).toFixed(3));
  size();
  addEventListener('resize', size);
  const measure = () => document.documentElement.style.setProperty('--app-dvh', `${(window.visualViewport?.height || window.innerHeight) * 0.01}px`);
  detectPerfTier();
  document.documentElement.dataset.fps = String(state.targetFps || 60);
  measure();
  let resized = 0;
  window.addEventListener('resize', () => {
    measure();
    clearTimeout(resized);
    resized = setTimeout(() => { if (state.room?.game && !handPlay.dragging()) render(); }, 160);
  }, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(measure, 120), { passive: true });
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
  if (document.hidden || !state.room?.game || !state.wsConnected) return; // mất mạng thì đồng hồ đứng yên, giờ thật do máy chủ giữ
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
  const deadline = state.room.wait ? state.room.wait.until : (g.phase === 'awaiting_response' && state.room?.responseDeadlineAt)
    ? state.room.responseDeadlineAt
    : (state.room?.turnDeadlineAt || state._localTurnDeadline);
  if (deadline) {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (numEl.textContent !== `${left}s`) numEl.textContent = `${left}s`; // ghi lại đúng chữ cũ cũng bắt trình duyệt dàn trang lại
    if (watchEl.classList.contains('urgent') !== left <= 5) watchEl.classList.toggle('urgent', left <= 5);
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

bindRolePeek({
  open: () => { playEntry({ source: 'preset', preset: 'clang', volume: 0.32, pitch: 1.7 }); if (settings.value('hapticsEnabled') !== false) navigator.vibrate?.([14, 40, 22]); },
  shut: () => { playEntry({ source: 'preset', preset: 'card', volume: 0.7, pitch: 0.7 }); if (settings.value('hapticsEnabled') !== false) navigator.vibrate?.(10); },
});
bindTopBoard({ isOpen: () => Boolean(state.room?.game && state.tableHeaderOpen), setOpen: (open) => { if (Boolean(state.tableHeaderOpen) === open) return; state.tableHeaderOpen = open; render(); }, setTab: (tab) => { state.boardTab = tab; render(); }, setWho: (id) => { state.boardWho = state.boardWho === id ? null : id; render(); } });
loadLevel();
guardImages();
watchViewport();
bootstrap().catch((err) => {
  console.error('Chưa mở được trang:', err);
  bootFail();
});

/** Lùi một lớp cho nút Quay lại của điện thoại: đóng thứ nằm trên cùng, lùi trang con, rời bàn thì hỏi, trang khác thì về sảnh. */
const SHUT = '#edge-bar.is-open .eb-x, #call-room:not([hidden]) .cv-small, [data-sheet-bg] .pg-x, .tb-modal-x, #char-inspect-bg .pg-x, .mr-x, .pop-close, .mt-side .tk-x, #tb-wr-chat-panel:not(.is-shut) .tk-x, #btn-mobile-nav-close, .modal-bg .pg-x';
function stepBack() {
  /** Đang thật sự nằm trong màn hình: ngăn kéo đóng vẫn có kích thước nhưng ở ngoài mép. */
  const seen = (sel) => [...document.querySelectorAll(sel)].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && getComputedStyle(b).visibility !== 'hidden'; });
  const inner = seen('.dk-sheet .dm-back').at(-1); // đang đọc một cuộc chat trong bảng: về danh sách trước
  const top = inner || seen(SHUT).sort((a, b) => layerOf(a) - layerOf(b)).at(-1);
  if (top) { top.click(); return true; }
  if (state.mobileNavOpen) { state.mobileNavOpen = false; render(); return true; }
  if (state.leaveConfirmOpen) { state.leaveConfirmOpen = false; render(); return true; }
  if (state.room && !state.roomMinimized) { requestLeaveRoom(); return true; }
  const up = seen('.sp-back, #btn-game-back-hub, .hub-page-shell .dm-back').at(-1);
  if (up) { up.click(); return true; }
  if (state.nav === 'play' && !state.activeGameId) return false;
  Object.assign(state, { nav: 'play', activeGameId: null, dockPanel: null });
  render();
  return true;
}
/** Lớp nào nằm trên: lấy z-index lớn nhất trên đường từ phần tử ra ngoài. */
function layerOf(el) { let z = 0; for (let e = el; e && e !== document.body; e = e.parentElement) z = Math.max(z, Number(getComputedStyle(e).zIndex) || 0); return z; }
startWorker();
guardBack(stepBack, notify);

/** Nút lối tắt nổi trên điện thoại. */
const edge = createEdgeBar({
  sfx, face: () => markUrl('quick', Assets.url('platform/hub/buttons/quick_gem.webp')),
  on: () => Boolean(state.account) && !isEphemeralGuest() && !state.opening,
  where: () => (!state.room || state.roomMinimized ? 'hub' : state.room.game ? 'match' : TABLES[state.room.gameId] ? 'paper' : 'wait'),
  items: () => {
    const heads = dm.recent(3);
    const rest = dm.unreadCount() - heads.reduce((n, p) => n + p.unread, 0);
    return [
      { id: 'dm', icon: 'chat', label: 'Tin nhắn', badge: Math.max(0, rest), run: () => { desk.open('chat'); void dm.open(); } },
      ...heads.map((p) => ({ id: `dm:${p.id}`, img: resolveAvatarSrc(p.avatarId), dot: p.presence?.status || 'offline', label: p.displayName, badge: p.unread, run: () => openChannel(`dm:${p.id}`) })),
      { id: 'group', icon: 'people', label: 'Nhóm', badge: groups.unread(), run: () => { dm.setTab('group'); desk.open('chat'); } },
      { line: true },
      { id: 'friends', icon: 'friends', label: 'Bạn bè', badge: friends.newCount(), quiet: true, run: () => desk.open('friends') },
      { id: 'inbox', icon: 'bell', label: 'Hòm thư', badge: inbox.unread(), quiet: true, run: () => desk.open('inbox') },
      { id: 'settings', icon: 'gear', label: 'Cài đặt', run: () => desk.open('settings') },
      state.room && state.roomMinimized ? { id: 'back', icon: 'play', label: 'Về bàn', run: () => { state.roomMinimized = false; render(); } } : null,
    ];
  },
});
/** Điện thoại: vào trận thì ẩn thanh địa chỉ cho bàn rộng hơn. Trình duyệt chỉ cho phép ngay lúc chạm, nên đi theo nút bắt đầu và nút xem bài xong. */
let fullByMatch = false;
document.addEventListener('click', (e) => {
  if (!e.target.closest?.('#btn-start-game, #btn-reveal-enter') || !state.room || !document.fullscreenEnabled || document.fullscreenElement) return;
  if (!settings.value('matchFull') || !matchMedia('(pointer: coarse)').matches || isApp()) return;
  Promise.resolve(document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => { fullByMatch = true; }, () => {});
}, true);
initLook({ changed: () => render(), rest: isSaving });
startCalmLoops();
startSaver((on) => { music.follow(); if (on && settings.value('saver') === 'auto') notify('Pin yếu nên Tụ Bàn chuyển sang tiết kiệm pin. Đổi trong Cài đặt.'); });
onPaint = () => {
  edge.paint();
  followMatch(Boolean(state.room?.game && state.room.game.phase !== 'finished' && !state.room.isSpectator));
  if (fullByMatch && (!state.room || state.roomMinimized)) { fullByMatch = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
};
edge.paint();

/** Chạm vào thông báo: mở đúng cuộc trò chuyện, bấm Nghe thì vào luôn cuộc gọi. */
function fromNote({ channel, answer }) {
  if (!/^(dm|group|clan):[\w-]+$/.test(channel || '')) return;
  if (answer) calls.answerSoon(channel);
  if (state.room?.game && !state.roomMinimized) return; // đang trong trận thì chuông và thanh gọi đã đủ
  if (!answer) openChannel(channel);
}
navigator.serviceWorker?.addEventListener('message', ({ data }) => { if (data?.type === 'chat') fromNote(data); });
{
  const q = new URLSearchParams(location.search);
  if (q.get('chat')) {
    const go = { channel: q.get('chat'), answer: q.get('nghe') === '1' };
    history.replaceState(history.state, '', location.pathname);
    const wait = setInterval(() => { if (state.account && !isEphemeralGuest()) { clearInterval(wait); fromNote(go); } }, 300);
    setTimeout(() => clearInterval(wait), 20_000);
  }
}
