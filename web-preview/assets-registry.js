/**
 * Tụ Bàn — Central Asset Registry (Single Source of Truth)
 * Mọi đường dẫn hình ảnh trong JS đều đi qua module này để dễ đổi theme,
 * tối ưu định dạng (.webp/.png/.gif) và cập nhật cache-bust tại 1 chỗ duy nhất.
 */

import { resolveSkinnedAsset } from './themes/skin-engine.js?v=20270127a';
import { artPath } from './games/loan-bien/card/card-content.js?v=20270127a';
import { themeImage } from './games/loan-bien/theme/theme-tokens.js?v=20270127a';

export const ASSET_VERSION = '20270127a';

let ecoPaths = new Set();
let ecoPromise = null;

/** Bật bộ ảnh nhẹ cho máy yếu (`data-perf="eco"`), chế độ Nhẹ (`data-fx="lite"`), hoặc chế độ Tiết kiệm dữ liệu. */
export function useEcoAssets() {
  if (typeof document === 'undefined') return false;
  const { dataset } = document.documentElement;
  return dataset.perf === 'eco' || dataset.fx === 'lite' || Boolean(navigator.connection?.saveData);
}

/** Tải danh sách ảnh nhẹ đã sinh sẵn (`eco-manifest.json`) để không bao giờ yêu cầu file thiếu (0% 404). */
export function loadEcoManifest() {
  if (ecoPromise) return ecoPromise;
  ecoPromise = fetch(`/assets/eco-manifest.json?v=${ASSET_VERSION}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (Array.isArray(data?.paths)) ecoPaths = new Set(data.paths);
      return ecoPaths;
    })
    .catch(() => ecoPaths);
  return ecoPromise;
}

const ecoRoute = (rawPath) => {
  if (!useEcoAssets() || ecoPaths.size === 0) return rawPath;
  const clean = String(rawPath || '');
  const qIdx = clean.indexOf('?');
  const base = qIdx >= 0 ? clean.slice(0, qIdx) : clean;
  if (!ecoPaths.has(base)) return rawPath;
  const query = qIdx >= 0 ? clean.slice(qIdx) : '';
  return `${base.replace(/^\/assets\//, '/assets/eco/')}${query}`;
};

const withVer = (p) => {
  const routed = ecoRoute(p);
  return `${routed}${routed.includes('?') ? '&' : '?'}v=${ASSET_VERSION}`;
};

const withVerFull = (p) => `${p}${p.includes('?') ? '&' : '?'}v=${ASSET_VERSION}`;

export const Assets = {
  /** Nhạc nền: lớp 'sanh' và lớp 'tran', cùng nhịp cùng độ dài. */
  music(layer) {
    return withVer(`/assets/platform/audio/quan_ven_bien_${layer}.m4a`);
  },
  version: ASSET_VERSION,

  /** Luôn trả về ảnh gốc độ phân giải cao (dùng khi phóng to lá bài/nhân vật). */
  full(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    return withVerFull(`/assets/${clean}`);
  },

  url(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    return withVer(`/assets/${clean}`);
  },

  /** Đường dẫn đầy đủ lấy từ danh mục (skin trong cửa hàng), chỉ thêm số phiên bản. */
  versioned(path) {
    return withVer(path);
  },

  brand(file = 'platform_mascot_dice.gif') {
    return withVer(`/assets/platform/brand/${file}`);
  },

  mascot(variant = 'base', animated = true) {
    const ext = animated ? 'gif' : 'png';
    const map = {
      base: `platform_mascot_dice.${ext}`,
      xmas: `platform_mascot_dice_xmas.${ext}`,
      'loan-bien': `mascot_loan_bien.${ext}`,
      loan_bien: `mascot_loan_bien.${ext}`,
      'ma-soi': `mascot_ma_soi.${ext}`,
      ma_soi: `mascot_ma_soi.${ext}`,
    };
    return withVer(`/assets/platform/brand/${map[variant] || map.base}`);
  },

  gameBox(gameKey, variant = 'base', availableVariants = null) {
    const slugs = {
      loan_bien: 'loan-bien',
      'loan-bien': 'loan-bien',
      ma_soi: 'ma-soi',
      'ma-soi': 'ma-soi',
      bai_thu: 'bai-thu',
      'bai-thu': 'bai-thu',
      dao_chinh: 'dao-chinh',
      'dao-chinh': 'dao-chinh',
      meo_no: 'meo-no',
      'meo-no': 'meo-no',
      co_ty_phu: 'co-ty-phu',
      'co-ty-phu': 'co-ty-phu',
      ban_tau: 'ban-tau',
      'ban-tau': 'ban-tau',
    };
    const slug = slugs[gameKey];
    if (!slug) return null;
    const want = ['base', 'hot', 'new', 'soon'].includes(variant) ? variant : 'base';
    const resolved = Array.isArray(availableVariants) && !availableVariants.includes(want) ? 'base' : want;
    return withVer(`/assets/platform/hub/boxes/${slug}/box_${resolved}.webp`);
  },

  gamePlaque(gameKey) {
    const plaques = {
      hoa_thanh: 'plaque_hoa_thanh.webp',
      noi_tu: 'plaque_noi_tu.webp',
      co_caro: 'plaque_co_caro.webp',
    };
    if (plaques[gameKey]) return withVer(`/assets/platform/hub/plaques/${plaques[gameKey]}`);
    return null;
  },

  wordmark(key, locale = 'vi') {
    if (locale !== 'vi') return null;
    if (key === 'tu-ban') return withVer('/assets/platform/brand/wordmark_tu_ban_vi.webp');
    if (key === 'loan-bien' || key === 'loan_bien') return withVer(themeImage('hud/wordmark_loan_bien_vi.webp'));
    if (key === 'ma-soi' || key === 'ma_soi') return withVer('/assets/games/ma-soi/hud/wordmark_ma_soi_vi.webp');
    if (key === 'kho-game') return withVer('/assets/platform/hub/header_kho_game_tu_ban_vi.webp');
    if (key === 'tu-hop') return withVer('/assets/platform/hub/header_tu_hop_board_game_vi.webp');
    if (key === 'goc-giai-tri') return withVer('/assets/platform/hub/header_goc_giai_tri_co_ban_vi.webp');
    return null;
  },

  hotBadge() {
    return withVer('/assets/platform/hub/ui_badge_hot.webp');
  },

  comingSoonBadge() {
    return withVer('/assets/platform/hub/ui_badge_coming_soon.webp');
  },

  newBadge() {
    return withVer('/assets/platform/hub/ui_badge_new.webp');
  },

  heroBannerDesktop(gameKey) {
    if (gameKey === 'ma_soi' || gameKey === 'ma-soi') return withVer('/assets/platform/hub/hero_ma_soi_desktop.webp');
    return withVer('/assets/platform/hub/hero_loan_bien_desktop.webp');
  },

  currency(kind = 'gold') {
    const file = (kind === 'gem' || kind === 'sapphire' || kind === 'diamond')
      ? 'currency_sapphire_diamond.webp'
      : 'currency_gold_coin.webp';
    return withVer(`/assets/platform/hub/currencies/${file}`);
  },

  menuButton() {
    return withVer('/assets/platform/hub/buttons/ui_btn_menu_wood.webp');
  },

  collapseChevron() {
    return withVer('/assets/platform/hub/buttons/ui_btn_collapse_chevron.webp');
  },

  plusInvite() {
    return withVer('/assets/platform/hub/buttons/ui_btn_plus_invite.webp');
  },

  woodBeam() {
    return withVer('/assets/platform/hub/buttons/ui_bar_wood_beam.webp');
  },

  seatHostPlate() {
    return withVer('/assets/platform/hub/buttons/ui_seat_host_plate.webp');
  },

  heroBanner(gameKey) {
    if (gameKey === 'ma_soi' || gameKey === 'ma-soi') return withVer('/assets/platform/hub/hero_ma_soi.webp');
    return withVer('/assets/platform/hub/hero_loan_bien.webp');
  },

  shopChains() {
    return withVer('/assets/platform/hub/ui_shop_chains.webp');
  },

  icon(name) {
    return withVer(`/assets/platform/icons/${name}.png`);
  },

  hub(file) {
    return withVer(`/assets/platform/hub/${file}`);
  },

  gameThumb(gameKey) {
    const box = this.gameBox(gameKey);
    if (box) return box;
    const plaque = this.gamePlaque(gameKey);
    if (plaque) return plaque;
    const file = gameKey === 'loan_bien' ? 'loan_bien_logo.png' : `${gameKey}.png`;
    return withVer(`/assets/platform/hub/games/${file}`);
  },

  guideBg(gameKey) {
    return withVer(`/assets/platform/guides/guide_bg_${gameKey}.webp`);
  },

  game(gameSlug, subPath) {
    const clean = String(subPath || '').replace(/^\/+/, '');
    return withVer(`/assets/games/${gameSlug}/${clean}`);
  },

  // Loạn Biển (flagship game inside Tụ Bàn)
  lb: {
    table(file) {
      return withVer(themeImage(`table/${file}`));
    },
    discardTray() {
      return withVer(themeImage('table/discard_tray_base.webp'));
    },
    counterMedallion() {
      return withVer(themeImage('table/deck_counter_medallion.webp'));
    },
    cardFrame(kind) {
      return withVer(themeImage(`cards/frames/card_frame_${kind}.webp`));
    },
    /** Tranh lá, vai trò, thuyền trưởng lấy theo bản đã duyệt trong Card Studio (card-content.json). */
    cardArt(cardId) {
      const id = String(cardId || 'deck_back');
      if (id === 'deck_back') return resolveSkinnedAsset('card_back', withVer(artPath('back', 'deck_back')));
      return withVer(artPath('play', id));
    },
    rolePortrait(roleKey) {
      const alias = { admiral: 'marshal', officer: 'deputy', pirate: 'bandit', corsair: 'drifter', hidden: 'drifter' };
      return withVer(artPath('role', alias[roleKey] || roleKey || 'marshal'));
    },
    character(charId, opts = {}) {
      const id = String(charId || '').replace(/\.(gif|png|webp)$/i, '');
      const packPortraits = {
        medieval: new Set(['base_ace_jack', 'base_dust_stranger']),
        dark_gothic: new Set(['base_crow_sam', 'base_pickpocket_jesse']),
      };
      const pack = String(
        opts.skinPack
        || (typeof document !== 'undefined'
          ? (document.documentElement.dataset.lbCaptainPack || getComputedStyle(document.documentElement).getPropertyValue('--lbk-captain-pack').trim().replace(/['"]/g, ''))
          : '')
      ).toLowerCase();
      let baseUrl = withVer(artPath('captain', id));
      if (pack && pack !== 'default' && packPortraits[pack]?.has(id)) {
        baseUrl = pack === 'medieval'
          ? withVer(`/assets/games/loan-bien/characters/medieval/${id}.webp`)
          : withVer(`/assets/games/loan-bien/skins/${pack}/characters/${id}.webp`);
      }
      return resolveSkinnedAsset(opts.skinSlot || `character_skin:${id}`, baseUrl);
    },
    hpPlank(active = true) {
      const key = active ? 'hp_plank_on' : 'hp_plank_off';
      const fallback = withVer(themeImage(`hud/${key}.png`));
      return resolveSkinnedAsset(key, fallback);
    },
    fx(file) {
      return withVer(`/assets/games/loan-bien/fx/${file}`);
    },
    expansionBox(expId) {
      const id = String(expId || 'base');
      if (id === 'base') return Assets.gameBox('loan_bien', 'base');
      return withVer(themeImage(`expansions/box_${id}.webp`));
    },
  },
};

export default Assets;
