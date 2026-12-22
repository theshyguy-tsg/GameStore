/**
 * Tụ Bàn — Central Asset Registry (Single Source of Truth)
 * Mọi đường dẫn hình ảnh trong JS đều đi qua module này để dễ đổi theme,
 * tối ưu định dạng (.webp/.png/.gif) và cập nhật cache-bust tại 1 chỗ duy nhất.
 */

import { resolveSkinnedAsset } from './themes/skin-engine.js';

export const ASSET_VERSION = '20261224c';

const withVer = (p) => `${p}${p.includes('?') ? '&' : '?'}v=${ASSET_VERSION}`;

export const Assets = {
  version: ASSET_VERSION,

  url(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    return withVer(`/assets/${clean}`);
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
    if (key === 'loan-bien' || key === 'loan_bien') return withVer('/assets/games/loan-bien/hud/wordmark_loan_bien_vi.webp');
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
      return withVer(`/assets/games/loan-bien/table/${file}`);
    },
    discardTray() {
      return withVer('/assets/games/loan-bien/table/discard_tray_base.webp');
    },
    counterMedallion() {
      return withVer('/assets/games/loan-bien/table/deck_counter_medallion.webp');
    },
    cardFrame(kind) {
      return withVer(`/assets/games/loan-bien/cards/frames/card_frame_${kind}.webp`);
    },
    cardArt(cardId) {
      const clean = String(cardId || 'deck_back').replace(/\.(png|webp|gif)$/i, '').replace(/^dc_/, '');
      if (clean === 'deck_back') {
        return resolveSkinnedAsset('card_back', withVer('/assets/games/loan-bien/cards/art/deck_back.webp'));
      }
      const renderedCards = new Set([
        'quickdraw', 'dodge', 'whiskey', 'rustle', 'snatch', 'duel', 'trading_post',
        'stampede', 'mail_coach', 'volley_fire', 'watering_hole', 'express_line',
        'stockade', 'frontier_six', 'iron_plate', 'twin_iron', 'brass_spyglass',
        'powder_keg', 'saddle_horse', 'long_repeater', 'cavalry_carbine', 'buffalo_rifle',
      ]);
      if (renderedCards.has(clean)) {
        return withVer(`/assets/games/loan-bien/cards/art/${clean}.webp`);
      }
      const expFallback = {
        canteen: 'whiskey', tequila: 'whiskey', last_call: 'whiskey',
        bible: 'dodge', iron_shield: 'iron_plate', silver_plate: 'iron_plate', sombrero: 'dodge', ten_gallon: 'dodge', sidestep: 'dodge', hideout: 'saddle_horse', escape: 'dodge', saved: 'dodge',
        punch: 'quickdraw', springfield: 'long_repeater', buffalo_bill: 'buffalo_rifle', derringer: 'quickdraw', knife: 'duel', pepperbox: 'frontier_six', howitzer: 'volley_fire',
        brawl: 'rustle', can_can: 'rustle', conestoga: 'snatch', rag_time: 'snatch', pony_express: 'express_line',
        vos_aim: 'quickdraw', vos_backfire: 'dodge', vos_bandidos: 'stampede', vos_bounty: 'snatch', vos_escape: 'dodge',
        vos_fanning: 'twin_iron', vos_ghost: 'powder_keg', vos_last_call: 'whiskey', vos_lemat: 'frontier_six',
        vos_poker: 'trading_post', vos_rattlesnake: 'powder_keg', vos_saved: 'dodge', vos_shotgun: 'cavalry_carbine', vos_tornado: 'stampede',
        aad_dangerous_orange: 'powder_keg', aad_new_brown: 'quickdraw', gr_shop_sample: 'trading_post', gtr_cards: 'express_line',
      };
      const mapped = expFallback[clean] || expFallback[String(cardId || '').replace(/\.(png|webp)$/i, '')] || 'quickdraw';
      return withVer(`/assets/games/loan-bien/cards/art/${mapped}.webp`);
    },
    rolePortrait(roleKey) {
      const map = {
        marshal: 'role_marshal.webp',
        admiral: 'role_marshal.webp',
        deputy: 'role_deputy.webp',
        officer: 'role_deputy.webp',
        bandit: 'role_bandit.webp',
        pirate: 'role_bandit.webp',
        drifter: 'role_drifter.webp',
        corsair: 'role_drifter.webp',
        hidden: 'role_drifter.webp',
      };
      const file = map[String(roleKey || 'marshal')] || 'role_marshal.webp';
      return withVer(`/assets/games/loan-bien/roles/${file}`);
    },
    character(charId, opts = {}) {
      const raw = String(charId || '').replace(/\.(gif|png|webp)$/i, '');
      const renderedBase = new Set([
        'base_iron_bart', 'base_ace_jack', 'base_twin_janet', 'base_dust_stranger',
        'base_pickpocket_jesse', 'base_ironclad_jules', 'base_sharp_carl', 'base_lucky_earl',
        'base_ghost_paul', 'base_vulture_pedro', 'base_hawk_rose', 'base_doc_sid',
        'base_heavy_slab', 'base_empty_suzy', 'base_crow_sam', 'base_wild_willy',
      ]);
      let fallback;
      if (renderedBase.has(raw)) {
        fallback = withVer(`/assets/games/loan-bien/characters/${raw}.webp`);
      } else {
        const expFallbacks = {
          dc_: 'role_deputy',
          wws_: 'role_bandit',
          gr_: 'role_marshal',
          vos_: 'role_drifter',
          aad_: 'role_bandit',
          gtr_: 'role_marshal',
          pro_: 'role_drifter',
        };
        const matchedPrefix = Object.keys(expFallbacks).find((pf) => raw.startsWith(pf));
        fallback = Assets.lb.rolePortrait(matchedPrefix ? expFallbacks[matchedPrefix] : 'marshal');
      }
      const slotKey = opts.skinSlot || `character_skin:${raw}`;
      return resolveSkinnedAsset(slotKey, fallback);
    },
    hpPlank(active = true) {
      const key = active ? 'hp_plank_on' : 'hp_plank_off';
      const fallback = withVer(`/assets/games/loan-bien/hud/${key}.png`);
      return resolveSkinnedAsset(key, fallback);
    },
    fx(file) {
      return withVer(`/assets/games/loan-bien/fx/${file}`);
    },
    expansionBox(expId) {
      const id = String(expId || 'base');
      if (id === 'base') return Assets.gameBox('loan_bien', 'base');
      return withVer(`/assets/games/loan-bien/expansions/box_${id}.webp`);
    },
  },
};

export default Assets;
