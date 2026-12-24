/**
 * Máy này có đang hiện đủ đồ họa không.
 *  - Máy bật "Giảm chuyển động" thì hỏi một lần: xem đủ hiệu ứng hay giữ nhẹ.
 *  - Cài đặt, mục Kiểm tra đồ họa: đọc những gì ảnh hưởng tới hình và hiệu ứng, bấm Gửi thì mới gửi cho chủ game.
 */
import { button, delegate, esc, sheet } from './page-kit.js?v=20270127a';
import { isCalm, isEco, systemCalm } from '../motion/level.js?v=20270127a';

const ASKED = 'lb_calm_asked';
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

function browser() {
  const ua = navigator.userAgent;
  const brand = navigator.userAgentData?.brands?.map((b) => `${b.brand} ${b.version}`).filter((b) => !/Not.?A.?Brand|Chromium/i.test(b)).join(', ');
  const os = /Mac OS/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : 'máy khác';
  return `${brand || (/coc_coc/i.exec(ua) ? 'Cốc Cốc' : /(Firefox|Edg|OPR|Chrome|Version)\/[\d.]+/.exec(ua)?.[0]) || 'trình duyệt lạ'} trên ${os}`;
}
function gpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    return gl ? gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'không có';
  } catch { return 'không rõ'; }
}
async function frames() {
  let n = 0;
  const t0 = performance.now();
  while (performance.now() - t0 < 900) { await Promise.race([new Promise(requestAnimationFrame), wait(120)]); n += 1; }
  return Math.round(n / 0.9);
}
/** Hình trong CSS không tải được. Hình tốt đã nằm trong bộ nhớ đệm nên không tốn lượt tải. */
async function brokenCss() {
  const urls = [...new Set(performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'css' && /\.(webp|png)(\?|$)/.test(e.name)).map((e) => e.name))];
  const bad = await Promise.all(urls.map((u) => new Promise((r) => { const i = new Image(); i.onload = () => r(''); i.onerror = () => r(u); i.src = u; setTimeout(() => r(''), 6000); })));
  return { total: urls.length, bad: bad.filter(Boolean).map((u) => u.split('/').pop().split('?')[0]) };
}

export async function readDevice() {
  const css = await brokenCss();
  const imgs = [...document.images].filter((i) => i.getAttribute('src'));
  const name = gpu();
  return {
    browser: browser(),
    screen: `${innerWidth}x${innerHeight}, độ nét ${devicePixelRatio}, thu phóng ${Math.round((outerWidth / innerWidth) * 100) || 100}%`,
    motion: systemCalm() ? 'đang bật' : 'tắt',
    level: document.documentElement.dataset.fx || 'auto',
    tier: document.documentElement.dataset.perf || '',
    calm: isCalm(),
    eco: isEco(),
    gpu: name,
    software: /swiftshader|software|llvmpipe|basic render|không có/i.test(name),
    fps: await frames(),
    badImages: imgs.filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute('src').split('/').pop().split('?')[0]).slice(0, 12),
    images: imgs.length,
    badCss: css.bad.slice(0, 12),
    css: css.total,
    build: new URL(import.meta.url).searchParams.get('v'),
  };
}

export function createDeviceCheck({ state, render, api, notify, setLevel }) {
  let found = null;
  let busy = '';
  const shouldAsk = () => {
    if (state.account?.settings?.calmAsked) return false;
    return systemCalm() && !localStorage.getItem(ASKED) && (document.documentElement.dataset.fx || 'auto') === 'auto';
  };
  const answer = (level) => {
    localStorage.setItem(ASKED, '1');
    if (state.account?.user && state.account.user.authProvider !== 'guest') {
      state.account.settings = { ...state.account.settings, calmAsked: true };
      api('/api/settings', { method: 'PUT', body: JSON.stringify({ calmAsked: true }) }).catch(() => {});
    }
    setLevel(level);
    render();
  };

  delegate('dv', {
    full: () => { answer('full'); location.reload(); }, // tuyết và nền sảnh chỉ dựng lúc mở trang
    lite: () => answer('auto'),
    read: async () => { busy = 'read'; render(); found = await readDevice(); busy = ''; render(); },
    send: async () => {
      busy = 'send'; render();
      const res = await api('/api/device-report', { method: 'POST', body: JSON.stringify(found) }).catch(() => ({}));
      busy = '';
      notify(res.ok ? `Đã gửi. Mã báo cáo: ${res.code}` : 'Chưa gửi được, thử lại nhé.');
      if (res.ok) found.code = res.code;
      render();
    },
  });

  function verdict(d) {
    if (d.badImages.length + d.badCss.length) return ['bad', `Thiếu ${d.badImages.length + d.badCss.length} hình. Game đang tự tải lại.`];
    if (d.calm) return ['bad', 'Máy bật Giảm chuyển động nên game bỏ hiệu ứng. Chọn Đầy đủ ở mục Hiệu ứng.'];
    if (d.software) return ['bad', 'Trình duyệt đang tắt tăng tốc phần cứng. Bật lại trong cài đặt trình duyệt, mục Hệ thống.'];
    if (d.eco) return ['warn', 'Đang ở mức nhẹ nên ít hạt hơn.'];
    return ['good', 'Hình và hiệu ứng đang hiện đủ.'];
  }

  return {
    /** Hộp hỏi một lần, chỉ hiện với máy bật "Giảm chuyển động". */
    renderAsk: () => (shouldAsk() && !state.opening ? sheet({
      title: 'Xem đủ hiệu ứng?', close: { 'data-dv': 'lite' }, cls: 'dv-ask',
      body: '<p>Máy của bạn đang bật <b>Giảm chuyển động</b>, nên game bỏ hết lửa, khói, Kraken và tuyết. Bạn có muốn xem đủ trong game này không? Cài đặt của máy vẫn giữ nguyên.</p>',
      foot: button('Xem đủ hiệu ứng', { kind: 'main', on: { 'data-dv': 'full' } }) + button('Giữ nhẹ', { on: { 'data-dv': 'lite' } }),
    }) : ''),
    renderRow() {
      const [tone, text] = found ? verdict(found) : ['idle', 'Xem máy này có thiếu hình hay hiệu ứng không.'];
      const lines = found ? [['Trình duyệt', found.browser], ['Màn hình', found.screen], ['Giảm chuyển động', found.motion], ['Card đồ họa', found.gpu], ['Tốc độ', `${found.fps} hình một giây`], ['Hình lỗi', [...found.badImages, ...found.badCss].join(', ') || `không có, đã xem ${found.images + found.css} hình`]] : [];
      return `<div class="vc dv">
        <div class="vc-row"><div data-tone="${tone}"><b>Kiểm tra đồ họa</b><span>${esc(text)}</span></div>${button(busy === 'read' ? 'Đang xem' : 'Kiểm tra', { on: { 'data-dv': 'read', disabled: Boolean(busy) } })}</div>
        ${found ? `<dl>${lines.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="vc-row"><div><span>${found.code ? `Đã gửi, mã ${esc(found.code)}.` : 'Gửi những dòng trên cho chủ game để tìm lỗi.'}</span></div>${button('Gửi', { on: { 'data-dv': 'send', disabled: Boolean(busy || found.code) } })}</div>` : ''}
      </div>`;
    },
  };
}
