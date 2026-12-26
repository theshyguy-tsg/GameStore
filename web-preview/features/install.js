/**
 * Cài Tụ Bàn lên máy như một ứng dụng (PWA). Hồ sơ ứng dụng ở app.webmanifest, phần chạy nền ở sw.js.
 *  - Chrome, Edge, Samsung… báo `beforeinstallprompt`: bấm Cài là hiện bảng hỏi của máy.
 *  - Trình duyệt Android khác không tự hỏi được (Opera, Mi…): nút Cài đặt mở thẳng Chrome tại trang này, kèm ?cai=1 để Chrome hiện sẵn bảng cài. Dưới đó là cách làm tại chỗ, đúng nút của từng trình duyệt.
 *  - Trang phải chạy https thì máy mới cho cài, index.html tự chuyển.
 *  - iPhone không cho trang tự hỏi: chỉ từng bước bằng hình. Trong Zalo, Facebook thì chỉ cách mở ra trình duyệt trước.
 *  - Lời mời ở sảnh hiện trên điện thoại và máy tính cài được, đứng ngay đầu trang; bấm × là thôi 7 ngày và còn một dòng nhỏ ở cuối sảnh. Lúc nào cũng cài được ở Cài đặt.
 */
import { button, delegate, esc, sheet } from './page-kit.js?v=20270131w';
import { Assets } from '../assets-registry.js?v=20270131w';

const HIDE = 'tb_install_hide';
const DAYS = 7; // bấm × thì thôi nhắc chừng này ngày
const VER = new URL(import.meta.url).searchParams.get('v') || '1';
const ua = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/.test(ua);
const IN_APP = /FBAN|FBAV|FB_IAB|Zalo|Instagram|Messenger|TikTok|musical_ly|Line\//i.test(ua);
/** Trình duyệt Android và chỗ nút trình đơn của nó. Chrome để cuối vì trình duyệt nào cũng tự nhận là Chrome. */
const O_MENU = ['ring', 'Bấm nút <b>O</b> ở góc dưới bên phải, hoặc dấu ba chấm cạnh ô địa chỉ.'];
const LINES = ['lines', 'Bấm nút <b>ba gạch</b> ở thanh dưới.'];
const DOTS = ['dotsUp', 'Bấm dấu <b>ba chấm</b> ở góc trên bên phải.'];
const [BROWSER, MENU] = [
  [/OPR\/|OPX\/|OPT\//, 'Opera', O_MENU], [/SamsungBrowser/, 'Samsung Internet', LINES], [/MiuiBrowser/, 'Mi Browser', LINES], [/EdgA/, 'Edge', LINES], [/Firefox/, 'Firefox', DOTS],
  [/Chrome\//, 'Chrome', DOTS], [/./, 'trình duyệt', ['dotsUp', 'Bấm nút <b>trình đơn</b> của trình duyệt (ba chấm hoặc ba gạch).']],
].find(([re]) => re.test(ua))?.slice(1) || ['trình duyệt', DOTS];
/** Địa chỉ mở thẳng Chrome trên Android. Máy không có Chrome thì ở lại trang này. */
const inChrome = () => {
  const here = `${location.host}/?cai=1`;
  return `intent://${here}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(`https://${here}`)};end`;
};
/** Nút Chia sẻ nằm đâu trên iPhone: Safari ở giữa thanh dưới, Chrome và Edge ở góc phải thanh trên. iPad thì đều ở trên. */
const SHARE_AT = !IOS || IN_APP ? '' : /CriOS|EdgiOS|FxiOS/.test(ua) || !/iPhone|iPod/.test(ua) ? 'top' : 'bottom';
const DEVICE = /iPad/.test(ua) || (IOS && !/iPhone|iPod/.test(ua)) ? 'iPad' : IOS ? 'iPhone' : ANDROID ? 'điện thoại' : 'máy tính';
/** Đang mở từ biểu tượng trên máy, không phải trong tab trình duyệt. */
export const isApp = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;

let ask = null; // sự kiện hỏi cài của trình duyệt, tới sớm nên phải nghe ngay khi nạp file
let changed = () => {};
let asked = () => {};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; asked(); changed(); });
/** Trình duyệt báo cài được sau khi trang xong một lúc: bấm sớm quá thì đợi thêm chút rồi mới chỉ cách khác. */
const ready = (ms) => (ask ? Promise.resolve() : new Promise((done) => { asked = done; setTimeout(done, ms); }));

const PIC = {
  share: '<path d="M12 15V3.5M8 7l4-3.8L16 7M8 10.5H5.5v10h13v-10H16" />',
  add: '<rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M12 8v8M8 12h8" />',
  dots: '<circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" />',
  dotsUp: '<circle cx="12" cy="5" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="12" cy="19" r="1.2" />',
  lines: '<path d="M5 7h14M5 12h14M5 17h14" />',
  ring: '<ellipse cx="12" cy="12" rx="8.5" ry="9" /><ellipse cx="12" cy="12" rx="4" ry="6.2" />',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5" />',
  link: '<path d="M9 9h10v11H9zM15 6V4H5v11h2" />',
};
const pic = (name) => `<i class="ins-pic" aria-hidden="true"><svg viewBox="0 0 24 24">${PIC[name]}</svg></i>`;
const step = (name, text) => `<li>${pic(name)}<span>${text}</span></li>`;

export function createInstall({ render, notify, isGuest }) {
  const at = new URL(location.href);
  const sent = at.searchParams.has('cai'); // từ trình duyệt khác chuyển sang để cài
  if (sent) { at.searchParams.delete('cai'); history.replaceState(history.state, '', at); }
  const ui = { open: sent, busy: false, steps: !sent };
  let done = false;
  changed = render;
  addEventListener('appinstalled', () => { ask = null; done = true; ui.open = false; notify('Đã cài Tụ Bàn. Tìm biểu tượng ngôi sao vàng trên máy nhé.'); render(); });

  const installed = () => done || isApp();
  /** Máy tính không báo sự kiện thì trình duyệt đó không cài được, khỏi mời. */
  const possible = () => !installed() && Boolean(ask || IOS || ANDROID);

  async function go() {
    if (ui.busy) return;
    if (IN_APP || IOS) { ui.open = true; return render(); }
    ui.busy = true;
    if (!ask && isSecureContext) { render(); await ready(2500); }
    if (!ask) { ui.busy = false; ui.open = true; ui.steps = true; return render(); }
    const e = ask;
    ask = null; // mỗi sự kiện chỉ hỏi được một lần
    e.prompt();
    const { outcome } = await e.userChoice.catch(() => ({}));
    ui.busy = false;
    ui.open = false;
    if (outcome === 'dismissed') hide();
    render();
  }
  const hide = () => localStorage.setItem(HIDE, String(Date.now() + DAYS * 86_400_000));
  delegate('ins', {
    go: () => void go(),
    close: () => { ui.open = false; render(); },
    hide: () => { hide(); render(); },
    copy: () => { navigator.clipboard?.writeText(location.origin).then(() => notify('Đã sao chép địa chỉ.'), () => notify(location.host)); },
  });

  /** Lời mời ở đầu sảnh. */
  const muted = () => Number(localStorage.getItem(HIDE) || 0) > Date.now();
  function renderCard() {
    if (!possible() || muted()) return '';
    return `
      <section class="ins-card" data-key="ins-card" aria-label="Cài Tụ Bàn">
        <img src="${Assets.brand('icon_app_192.png')}" width="52" height="52" alt="" />
        <p><b>Cài Tụ Bàn lên ${DEVICE}</b><small>${IN_APP ? 'Mở bằng trình duyệt rồi cài, mất chừng nửa phút' : IOS ? 'Ba bước, có hình chỉ từng nút' : 'Mở một chạm, chơi toàn màn hình'}</small></p>
        ${button(IOS || IN_APP ? 'Xem cách cài' : ui.busy ? 'Đang mở…' : 'Cài đặt', { kind: 'main', on: { 'data-ins': 'go' } })}
        <button type="button" class="ins-x" data-ins="hide" aria-label="Để sau">×</button>
      </section>`;
  }
  /** Đã bấm × thì còn dòng này ở cuối sảnh, để lúc đổi ý vẫn tìm thấy. */
  const renderLine = () => (possible() && muted() ? `<p class="ins-line">${button(`Cài Tụ Bàn lên ${DEVICE}`, { kind: 'chip', on: { 'data-ins': 'go' } })}</p>` : '');

  /** Chỉ từng bước, cho máy không tự hỏi được. */
  function renderSheet() {
    if (!ui.open || installed()) return '';
    const steps = IN_APP ? [
      step(IOS ? 'dots' : 'dotsUp', `Bấm dấu ba chấm ở góc màn hình, chọn <b>Mở bằng trình duyệt</b>${IOS ? ' hoặc <b>Mở trong Safari</b>' : ''}.`),
      step('link', `Không thấy thì sao chép địa chỉ rồi dán vào ${IOS ? 'Safari' : 'Chrome'}.`),
      step('check', 'Vào lại Tụ Bàn ở đó và bấm <b>Cài</b>.'),
    ] : IOS ? [
      step('share', `Bấm nút <b>Chia sẻ</b> ${SHARE_AT === 'top' ? 'ở góc trên bên phải' : 'ở giữa thanh dưới'}. Không thấy thì bấm dấu ba chấm trước.`),
      step('add', 'Vuốt bảng vừa hiện lên, chọn <b>Thêm vào MH chính</b>.'),
      step('check', 'Bấm <b>Thêm</b>. Ngôi sao Tụ Bàn sẽ nằm trên màn hình chính.'),
    ] : [
      step(...MENU),
      step('add', 'Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>. Không thấy thì tìm trong mục <b>Thêm vào</b> hay <b>Chia sẻ</b>.'),
      step('check', 'Bấm <b>Cài đặt</b> hoặc <b>Thêm</b> để xác nhận.'),
    ];
    const title = IN_APP ? 'Mở bằng trình duyệt trước' : 'Cài Tụ Bàn lên máy';
    const head = `<div class="ins-top"><img src="${Assets.brand('icon_app_192.png')}" width="64" height="64" alt="" /><p>Mở một chạm từ màn hình chính, chơi toàn màn hình.</p></div>`;
    // Đã có quyền hỏi, hoặc vừa được chuyển sang Chrome: một nút là đủ
    if (!IN_APP && !IOS && (ask || !ui.steps)) return sheet({ title, close: { 'data-ins': 'close' }, cls: 'ins', body: head, foot: button(ui.busy ? 'Đang mở…' : 'Cài đặt', { kind: 'main', on: { 'data-ins': 'go' } }) });
    const other = ANDROID && !IN_APP && BROWSER !== 'Chrome';
    if (other) return sheet({
      title, close: { 'data-ins': 'close' }, cls: 'ins',
      body: `${head}<a class="pg-btn is-main ins-chrome" href="${esc(inChrome())}">Cài đặt bằng Chrome</a>${isGuest() ? '<p class="ins-note">Chrome là chỗ riêng nên tài khoản khách không đi theo. Hãy đăng nhập trước để giữ xu và bạn bè.</p>' : ''}<h4 class="ins-or">Hoặc làm ngay trong ${esc(BROWSER)}</h4><ol class="ins-steps">${steps.join('')}</ol>`,
    });
    const note = ANDROID && !IN_APP ? 'Máy đã có Tụ Bàn thì Chrome không hỏi cài nữa. Muốn đổi sang biểu tượng mới thì xóa biểu tượng cũ trước.' : !IOS || IN_APP ? '' : isGuest()
      ? 'Trên iPhone, bản cài là một chỗ riêng nên tài khoản khách không đi theo. Hãy đăng nhập Google trước để giữ xu và bạn bè.'
      : 'Lần đầu mở bản cài, bạn đăng nhập lại một lần.';
    return sheet({
      title, close: { 'data-ins': 'close' }, cls: `ins ${SHARE_AT ? `is-${SHARE_AT}` : ''}`,
      body: `${SHARE_AT ? `<i class="ins-here" aria-hidden="true">${pic('share')}<svg viewBox="0 0 24 24"><path d="M12 3v16M5.500 13 12 19.500 18.500 13" /></svg></i>` : ''}<ol class="ins-steps">${steps.join('')}</ol>${note ? `<p class="ins-note">${esc(note)}</p>` : ''}`,
      foot: `${IN_APP ? button('Sao chép địa chỉ', { on: { 'data-ins': 'copy' } }) : ''}${button('Đã hiểu', { kind: 'main', on: { 'data-ins': 'close' } })}`,
    });
  }

  return { possible, renderCard, renderLine, renderSheet, go };
}

/** Bật phần chạy nền sau khi trang đã vào xong, để không tranh đường tải với game. */
export function startWorker() {
  if (!('serviceWorker' in navigator)) return;
  const go = () => navigator.serviceWorker.register(`/sw.js?v=${VER}`, { scope: '/' }).catch(() => {});
  if (document.readyState === 'complete') setTimeout(go, 2500); else addEventListener('load', () => setTimeout(go, 2500), { once: true });
}

/**
 * Nút Quay lại và thao tác vuốt mép của điện thoại lùi từng lớp trong Tụ Bàn, như một ứng dụng, thay vì rời khỏi trang.
 * Mỗi lần chạm thì chuẩn bị sẵn vài mốc lịch sử (trình duyệt bỏ qua mốc không đi kèm cú chạm). Lùi một mốc là gọi `step()` một lần.
 * `step()`: lùi một lớp, trả về false nếu đang ở sảnh và không còn gì để lùi. Khi đó bấm thêm lần nữa mới rời trang.
 */
const DEPTH = 4;
export function guardBack(step, notify) {
  if (!IOS && !ANDROID) return;
  let at = history.state?.tb || 0;
  let skip = false;
  const refill = () => { while (at < DEPTH) { at += 1; history.pushState({ tb: at }, ''); } };
  document.addEventListener('click', refill, true);
  addEventListener('popstate', (e) => {
    at = e.state?.tb || 0;
    if (skip) { skip = false; return; }
    if (step()) return;
    if (at) { skip = true; history.go(-at); } // hết lớp để lùi: về đúng mốc đầu, lần sau là rời trang thật
    notify('Quay lại lần nữa để thoát Tụ Bàn.');
  });
}
