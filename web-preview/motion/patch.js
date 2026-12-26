/**
 * Vẽ lại mà không dựng lại: so bản HTML mới với bản đã vẽ lần trước rồi chỉ sửa chỗ khác nhau.
 *
 * Nhờ vậy khi có tin mới từ máy chủ thì hiệu ứng đang chạy, chuột đang rê, chỗ đang cuộn vẫn nguyên.
 * Phần tử được nhận ra qua `data-key`, `id`, `data-seat`, `data-card`, `data-eq-uid`; không có thì theo thẻ và lớp đầu tiên.
 * Lớp, thuộc tính và phần tử do hiệu ứng thêm vào sau khi vẽ (rung, tia lửa, dấu mic) không bị đụng tới.
 */
const drawn = new WeakMap(); // nút trên trang -> { tên thuộc tính: giá trị } của lần vẽ trước, hoặc chữ

const keyOf = (n) => (n.nodeType !== 1 ? null : n.dataset?.key || n.id || n.dataset?.seat || n.dataset?.card || n.dataset?.eqUid || null);
const words = (v) => (v || '').split(/\s+/).filter(Boolean);
/** Loại của một nút. Nút đang hiện thì tính theo bản đã vẽ (`was`), không theo lớp do hiệu ứng thêm vào. */
function sortOf(n, was) {
  if (n.nodeType !== 1) return `#${n.nodeType}`;
  const key = keyOf(n);
  return key ? `${n.localName}|${key}` : `${n.localName}.${words(was ? was.class : n.getAttribute('class'))[0] || ''}`;
}

function remember(node) {
  drawn.set(node, node.nodeType === 1 ? Object.fromEntries([...node.attributes].map((a) => [a.name, a.value])) : node.nodeValue);
  if (node.nodeType === 1) node.childNodes.forEach(remember);
}

function sync(live, next) {
  const was = drawn.get(live);
  if (live.nodeType !== 1) {
    if (was !== next.nodeValue) live.nodeValue = next.nodeValue;
    drawn.set(live, next.nodeValue);
    return;
  }
  const now = Object.fromEntries([...next.attributes].map((a) => [a.name, a.value]));
  for (const [name, value] of Object.entries(now)) {
    if (was[name] === value) continue;
    if (name === 'class') {
      const keep = new Set(words(value));
      live.classList.remove(...words(was.class).filter((c) => !keep.has(c)));
      live.classList.add(...keep);
    } else live.setAttribute(name, value);
    if (name === 'checked') live.checked = true;
  }
  for (const name of Object.keys(was)) if (!(name in now)) { live.removeAttribute(name); if (name === 'checked') live.checked = false; }
  drawn.set(live, now);
  const only = next.childNodes.length === 1 && next.firstChild.nodeType === 3 ? next.firstChild.nodeValue : null;
  if (only !== null && !live.firstElementChild) { // chữ có thể đã được đồng hồ ghi đè, nên so với chữ đang hiện
    if (live.textContent !== only) live.textContent = only;
    live.childNodes.forEach(remember);
  } else children(live, next);
}

function children(live, next) {
  const pool = new Map();
  for (const n of live.childNodes) {
    if (!drawn.has(n)) continue;
    const k = sortOf(n, drawn.get(n));
    if (!pool.has(k)) pool.set(k, []);
    pool.get(k).push(n);
  }
  const pairs = [...next.childNodes].map((n) => [n, pool.get(sortOf(n))?.shift()]);
  // Bỏ nút thừa trước: nếu để sau thì các nút đứng sau nó phải gỡ ra gắn lại, hiệu ứng của chúng chạy lại từ đầu
  for (const list of pool.values()) list.forEach((n) => n.remove());
  let at = [...live.childNodes].find((n) => drawn.has(n)) || null;
  const after = (n) => { let x = n.nextSibling; while (x && !drawn.has(x)) x = x.nextSibling; return x; };
  for (const [n, same] of pairs) {
    if (same) {
      if (same === at) at = after(at);
      else live.insertBefore(same, at);
      sync(same, n);
    } else {
      remember(n);
      live.insertBefore(n, at);
    }
  }
}

/** Đưa `root` về đúng bản `html`. Lần đầu hoặc sau khi trang khác vẽ đè thì dựng mới. */
export function patch(root, html) {
  const box = document.createElement('template');
  box.innerHTML = html;
  if (![...root.childNodes].some((n) => drawn.has(n))) root.textContent = '';
  children(root, box.content);
}
