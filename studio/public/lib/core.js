/** Tiện ích dùng chung cho mọi khu trong Studio. */
/** Mở từ xa thì Studio nằm dưới /studio/ của game (server/src/studioGate.js); mở trên máy này thì ở gốc. */
export const BASE = window.location.pathname.startsWith('/studio/') ? '/studio' : '';
export const $ = (id) => document.getElementById(id);
export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const clone = (v) => JSON.parse(JSON.stringify(v));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** So chữ không phân biệt hoa thường và dấu: gõ "ruou" vẫn ra "Rượu Rum". */
export const fold = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();

export function toast(text, isError = false) {
  const el = $('toast');
  el.textContent = text;
  el.className = `toast is-on${isError ? ' is-error' : ''}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('is-on'), isError ? 6000 : 2600);
}

export async function api(path, body) {
  const res = await fetch(BASE + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Studio không phản hồi đúng');
  return json;
}

export const readFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('không đọc được file'));
  reader.readAsDataURL(file);
});

export function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files[0] || null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
export const IMAGE_TYPES = 'image/png,image/jpeg,image/webp';

/** Nghe sự kiện cho mọi phần tử khớp `selector` bên trong `root`, kể cả phần vẽ lại sau này. */
export function on(root, type, selector, fn) {
  root.addEventListener(type, (e) => {
    const el = e.target.closest?.(selector);
    if (el && root.contains(el)) fn(el, e);
  });
}

/** Đọc tên ô nhập cho người dùng trình đọc màn hình: lấy chữ của nhãn đứng cùng khối. */
export function nameFields(root) {
  for (const box of root.querySelectorAll('.text-field, .field')) {
    const text = box.querySelector('label, span')?.textContent.trim();
    for (const x of box.querySelectorAll('input, select, textarea')) if (text && !x.labels?.length && !x.getAttribute('aria-label')) x.setAttribute('aria-label', text);
  }
}

/** Chờ iframe xem trước nạp xong CSS của game rồi trả về API của nó. */
export async function whenStageReady(frame, name) {
  while (frame.isConnected && !(frame.contentWindow?.stageReady && frame.contentWindow[name])) await new Promise((r) => { setTimeout(r, 40); });
  return frame.contentWindow?.[name];
}
