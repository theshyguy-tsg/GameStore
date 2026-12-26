/**
 * Tụ Bàn — Dynamic Per-Game Theme Manager
 * Tự động gắn data-game-theme="<slug>" lên <html> và nạp CSS riêng của từng game
 * (loạn biển, ma sói, bài thú...) mà không làm lẫn style giữa các game.
 */

import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';
import { applyGameSkins, clearActiveSkins } from './skin-engine.js?v=20270131w';

export const GAME_THEMES = {
  'loan-bien': {
    id: 'loan-bien',
    name: 'Loạn Biển',
    themeColor: '#1a120b',
    stylesheets: [
      '/themes/games/loan-bien/theme.css',
      '/themes/games/loan-bien/tabletop.css',
    ],
  },
  'ma-soi': {
    id: 'ma-soi',
    name: 'Ma Sói',
    themeColor: '#0b1020',
    stylesheets: [
      '/themes/games/ma-soi/theme.css',
      '/themes/games/ma-soi/tabletop.css',
    ],
  },
  'co-caro': {
    id: 'co-caro',
    name: 'Cờ Caro',
    themeColor: '#1b130b',
    stylesheets: [
      '/themes/games/co-caro/theme.css',
    ],
  },
  'ban-tau': {
    id: 'ban-tau',
    name: 'Bắn Tàu',
    themeColor: '#0a1a24',
    stylesheets: [
      '/themes/games/ban-tau/theme.css',
    ],
  },
  'tac-ke': {
    id: 'tac-ke',
    name: 'Tắc Kè',
    themeColor: '#0c211d',
    stylesheets: [
      '/themes/games/tac-ke/theme.css',
    ],
  },
};

const SLUG_ALIASES = {
  loan_bien: 'loan-bien',
  'loan-bien': 'loan-bien',
  ma_soi: 'ma-soi',
  'ma-soi': 'ma-soi',
  co_caro: 'co-caro',
  'co-caro': 'co-caro',
  ban_tau: 'ban-tau',
  'ban-tau': 'ban-tau',
  tac_ke: 'tac-ke',
  'tac-ke': 'tac-ke',
};

const loadedLinks = new Map();

function ensureStylesheet(href) {
  if (loadedLinks.has(href)) return loadedLinks.get(href);
  const existing = document.querySelector(`link[data-theme-href="${href}"]`);
  if (existing) {
    loadedLinks.set(href, existing);
    return existing;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${href}?v=${ASSET_VERSION}`;
  link.dataset.themeHref = href;
  document.head.appendChild(link);
  loadedLinks.set(href, link);
  return link;
}

/**
 * Kích hoạt bộ theme riêng cho game (hoặc 'platform' khi ở Sảnh Tụ Bàn).
 * @param {string} gameKey - 'platform' | 'loan_bien' | 'loan-bien' | 'ma_soi' | 'ma-soi'
 * @param {{ phase?: string }} [opts] - Ví dụ { phase: 'night' | 'day' } cho Ma Sói
 */
export function setGameTheme(gameKey = 'platform', opts = {}) {
  const root = document.documentElement;
  const slug = SLUG_ALIASES[gameKey] || (GAME_THEMES[gameKey] ? gameKey : 'platform');

  if (slug === 'platform') {
    clearActiveSkins(root);
    root.removeAttribute('data-game-theme');
    root.removeAttribute('data-game-phase');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#0e1117');
    return 'platform';
  }

  const cfg = GAME_THEMES[slug];
  if (cfg) {
    for (const sheet of cfg.stylesheets) ensureStylesheet(sheet);
    root.setAttribute('data-game-theme', slug);
    if (opts.phase) root.setAttribute('data-game-phase', opts.phase);
    else root.removeAttribute('data-game-phase');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && cfg.themeColor) meta.setAttribute('content', cfg.themeColor);
  }
  return slug;
}

export { applyGameSkins, clearActiveSkins };
export default { GAME_THEMES, setGameTheme, applyGameSkins, clearActiveSkins };
