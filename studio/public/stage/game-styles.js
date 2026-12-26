/** Nạp đúng danh sách CSS trong index.html của game, để khung xem trước giống hệt những gì người chơi thấy. */
import { BASE } from '../lib/core.js';
export async function loadGameStyles(...ownStyles) {
  const html = await fetch(`${BASE}/game/index.html`).then((r) => r.text());
  const doc = new DOMParser().parseFromString(html, 'text/html');
  await Promise.all([...doc.querySelectorAll('link[rel="stylesheet"]')].map((src) => new Promise((done) => {
    const href = src.getAttribute('href');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href.startsWith('/') ? `${BASE}/game${href}` : href;
    if (src.dataset.themeHref) link.dataset.themeHref = src.dataset.themeHref; // để game nhận ra file đã nạp, không nạp lần hai
    link.onload = done;
    link.onerror = done;
    document.head.append(link);
  })));
  document.head.append(...ownStyles);
}
