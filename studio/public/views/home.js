/** Kệ game: chọn hộp để vào khu thiết kế của game đó. */
import { $, api, esc, toast } from '../lib/core.js';

export const name = 'home';

export function mount(el, _params, ctx) {
  const games = ctx.games();
  const [flagship, ...others] = [...games].sort((a, b) => Number(b.slug === 'loan-bien') - Number(a.slug === 'loan-bien'));
  el.innerHTML = `
    <a class="flagship" href="#/${esc(flagship.slug)}">
      <img src="${esc(flagship.boxArt)}" alt="" />
      <div>
        <h2>${esc(flagship.name)}</h2>
        <p>${esc(flagship.tagline)}</p>
        <span class="btn primary">Vào khu thiết kế</span>
      </div>
    </a>
    <h2 class="shelf-title">Các game khác</h2>
    <div class="shelf">
      ${others.map((g) => `
        <a href="#/${esc(g.slug)}">
          ${g.boxArt ? `<img src="${esc(g.boxArt)}" alt="" loading="lazy" />` : '<span class="no-box"></span>'}
          <strong>${esc(g.name)}</strong>
          <small>${g.totalAssets ? `${g.totalAssets} ảnh trong kho` : 'Chưa có ảnh'}</small>
        </a>`).join('')}
    </div>`;

  const audit = document.createElement('button');
  audit.type = 'button';
  audit.className = 'btn quiet';
  audit.textContent = 'Kiểm tra kho asset';
  audit.addEventListener('click', async () => {
    audit.disabled = true;
    try {
      const { output } = await api('/api/studio/audit', {});
      $('audit-title').textContent = /\[(?:WARN|ERR)\]/.test(output) ? 'Kho asset có chỗ cần sửa' : 'Kho asset không có lỗi';
      $('audit-output').textContent = output;
      $('audit-dialog').showModal();
    } catch (e) {
      toast(`Chưa kiểm tra được: ${e.message}`, true);
    }
    audit.disabled = false;
  });
  $('view-actions').append(audit);
}
