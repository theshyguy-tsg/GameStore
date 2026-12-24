/** Kho ảnh của các game đang phát triển (chưa có luồng nháp và duyệt như Loạn Biển). */
import { IMAGE_TYPES, api, esc, on, pickFile, readFile, toast } from '../lib/core.js';

export const name = 'files';
export const SECTIONS = [
  { id: '', label: 'Tranh lá bài', bucket: 'cards_art' },
  { id: 'khung-la', label: 'Khung lá', bucket: 'cards_frames' },
  { id: 'nhan-vat', label: 'Nhân vật', bucket: 'characters' },
  { id: 'vai-tro', label: 'Vai trò', bucket: 'roles' },
  { id: 'ban-choi', label: 'Bàn chơi', bucket: 'table' },
  { id: 'nut', label: 'Nút và chữ', bucket: 'hud' },
  { id: 'hieu-ung', label: 'Hiệu ứng', bucket: 'fx' },
];

export function mount(el, params) {
  let ws = null;
  let section = SECTIONS.find((s) => s.id === params.bucket);

  function render() {
    const list = ws.buckets[section.bucket];
    el.innerHTML = `
      <div class="bar"><p>${list.length ? `${list.length} ảnh` : ''}</p>
        ${ws.game.hasTheme && ws.game.hasAssetFolder ? '' : '<button type="button" class="btn" id="btn-scaffold">Tạo thư mục và theme mẫu</button>'}
        <button type="button" class="btn primary" data-upload="">Tải ảnh lên</button></div>
      ${list.length ? `<div class="tiles">${list.map((f) => `
        <figure class="tile"><img src="${esc(f.url)}" alt="" loading="lazy" />
          <figcaption><strong>${esc(f.stem)}</strong><small class="${f.overBudget ? 'fix' : ''}">${f.sizeKb} KB${f.overBudget ? ', quá 250 KB' : ''}</small></figcaption>
          <button type="button" class="btn" data-upload="${esc(f.name)}">Thay ảnh</button></figure>`).join('')}</div>`
        : `<div class="empty"><strong>Chưa có ảnh nào</strong><p>Ảnh tải lên được lưu vào <code>web-preview/assets/games/${esc(ws.game.slug)}/</code>. Nên dùng WebP dưới 250 KB.</p></div>`}`;
  }
  async function load() {
    ws = await api(`/api/studio/game/${params.slug}`);
    render();
  }
  on(el, 'click', '[data-upload]', async (b) => {
    const file = await pickFile(`${IMAGE_TYPES},image/gif,image/svg+xml`);
    if (!file) return;
    try {
      const res = await api(`/api/studio/game/${params.slug}/upload`, { bucket: section.bucket, filename: b.dataset.upload || file.name, dataUrl: await readFile(file) });
      toast(`Đã lưu ${res.filename}, ${res.sizeKb} KB`);
      await load();
    } catch (e) {
      toast(`Chưa tải lên được: ${e.message}`, true);
    }
  });
  on(el, 'click', '#btn-scaffold', async () => {
    try {
      const res = await api(`/api/studio/game/${params.slug}/scaffold`, {});
      toast(`Đã tạo ${res.created.length} mục`);
      await load();
    } catch (e) {
      toast(`Chưa tạo được: ${e.message}`, true);
    }
  });
  load().catch((e) => { el.innerHTML = `<p class="empty">Không đọc được kho ảnh: ${esc(e.message)}</p>`; });
  return {
    update(next) {
      section = SECTIONS.find((s) => s.id === next.bucket);
      if (ws) render();
    },
  };
}
