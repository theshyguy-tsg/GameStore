/**
 * Tụ Bàn — Unified Square Avatar + 2D Frame Component (Single Source of Truth)
 *
 * Geometric Alignment Contract:
 *  - Every 2D square frame asset is normalized to 256×256 RGBA WebP with an exact
 *    centered transparent square cutout covering 12%..88% (76% × 76%).
 *  - The inner avatar well sits at `inset: 10.5%` (under the frame at z-index: 1)
 *    while the 2D frame overlays at `inset: 0` (z-index: 2), guaranteeing ZERO gaps,
 *    ZERO corner bleed, and pixel-flush alignment across all sizes (44px → 140px).
 */

import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';

const withVer = (p) => `${p}?v=${ASSET_VERSION}`;

export const SQUARE_AVATAR_FRAMES = {
  frame_default: {
    id: 'frame_default',
    nameVi: 'Khung Đồng Cổ Điển',
    cls: 'av-sq-brass',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_brass.webp'),
  },
  fr_brass_helm: {
    id: 'fr_brass_helm',
    nameVi: 'Khung Bánh Lái Đồng',
    cls: 'av-sq-brass',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_brass.webp'),
  },
  frame_admiral: {
    id: 'frame_admiral',
    nameVi: 'Khung Đô Đốc Hoàng Gia',
    cls: 'av-sq-admiral',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_admiral.webp'),
  },
  fr_teal_wave: {
    id: 'fr_teal_wave',
    nameVi: 'Khung Sóng Ngọc Hoàng Gia',
    cls: 'av-sq-admiral',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_admiral.webp'),
  },
  frame_pirate: {
    id: 'frame_pirate',
    nameVi: 'Khung Hải Tặc Đỏ',
    cls: 'av-sq-pirate',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_brass.webp'),
  },
  frame_kraken: {
    id: 'frame_kraken',
    nameVi: 'Khung Đáy Biển Kraken',
    cls: 'av-sq-kraken',
    imgUrl: withVer('/assets/platform/hub/frames/av_frame_admiral.webp'),
  },
};

/** Khung thêm từ Studio: món `avatar_frame` trong cửa hàng của sảnh, hình ở assetOverrides.frame. */
export function addFrames(items) {
  for (const x of items) if (!SQUARE_AVATAR_FRAMES[x.id]) SQUARE_AVATAR_FRAMES[x.id] = { id: x.id, nameVi: x.nameVi, cls: `av-sq-shop${x.cssVars?.['--av-out'] ? ' is-out' : ''}${x.cssVars?.['--av-round'] ? ' is-round' : ''}`, imgUrl: withVer(x.assetOverrides.frame || x.previewImage) };
}

export function resolveSquareFrame(frameId, role = 'hidden') {
  if (frameId && SQUARE_AVATAR_FRAMES[frameId]) return SQUARE_AVATAR_FRAMES[frameId];
  if (role === 'marshal') return SQUARE_AVATAR_FRAMES.frame_admiral;
  return SQUARE_AVATAR_FRAMES.frame_default;
}

function escAttr(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Renders a synchronized wider Square Avatar + matching 2D Square Frame.
 */
export function renderSquareAvatar({
  src,
  alt = 'Avatar',
  frameId = 'frame_default',
  role = 'hidden',
  isCustom = false,
  size = null,
  extraClass = '',
  imgAttr = '',
  badgeHtml = '',
} = {}) {
  const frame = resolveSquareFrame(frameId, role);
  const sizeStyle = size ? `style="--av-size:${typeof size === 'number' ? `${size}px` : size}"` : '';
  return `
    <span class="av-sq-box ${frame.cls} ${extraClass}" ${sizeStyle} data-frame-id="${escAttr(frame.id)}">
      <span class="av-sq-well">
        <img ${imgAttr} class="av-sq-img ${isCustom ? 'is-custom-av' : 'pixel-sprite'}" src="${escAttr(src)}" alt="${escAttr(alt)}" />
      </span>
      <img class="av-sq-frame-art" src="${escAttr(frame.imgUrl)}" alt="" aria-hidden="true" />
      ${badgeHtml}
    </span>
  `;
}

export default {
  SQUARE_AVATAR_FRAMES,
  resolveSquareFrame,
  renderSquareAvatar,
};
