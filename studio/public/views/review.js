/** Chờ duyệt: mọi thay đổi chưa vào game, gom từ tất cả các khu. */
import { esc, on } from '../lib/core.js';
import { approve, discard, pendingChanges, soundState, subscribe } from '../lib/design.js';
import { playEntry } from '../game/games/loan-bien/audio/sounds.js';

export const name = 'review';
const AREAS = [
  ['la-bai', 'Lá bài'], ['vai-tro', 'Lá vai trò'], ['mat-lung', 'Mặt lưng'], ['la-nhan-vat', 'Nhân vật'], ['ban-choi', 'Màu và ảnh bàn chơi'], ['am-thanh', 'Âm thanh'],
];

export function mount(el) {
  let shown = [];
  const icon = (c) => {
    if (c.thumb) return `<img src="${esc(c.thumb)}" alt="" />`;
    if (c.swatch) return `<span class="swatch" style="background:${esc(c.swatch)}"></span>`;
    return c.sound ? `<button type="button" class="play" data-play="${esc(c.sound)}" aria-label="Nghe thử"></button>` : '<span class="swatch is-layout"></span>';
  };
  function render() {
    shown = pendingChanges();
    el.innerHTML = shown.length
      ? AREAS.filter(([area]) => shown.some((c) => c.area === area)).map(([area, label]) => `
        <section class="review-group"><h2>${label}</h2><ul class="review-list">
          ${shown.map((c, i) => (c.area !== area ? '' : `
            <li>${icon(c)}
              <a href="#/loan-bien/${esc(c.route)}"><strong>${esc(c.label)}</strong><small>${esc(c.what)}</small></a>
              ${c.rejected ? '<span class="tag is-fix">Cần sửa</span>' : ''}
              <button type="button" class="btn quiet" data-discard="${i}">Bỏ nháp</button>
              <button type="button" class="btn" data-approve="${i}">Duyệt</button>
            </li>`)).join('')}
        </ul></section>`).join('')
      : `<div class="empty"><strong>Không có gì chờ duyệt</strong><p>Thay đổi ở bất kỳ khu nào sẽ hiện ở đây trước khi vào game.</p></div>`;
  }
  on(el, 'click', '[data-approve]', (b) => approve([shown[b.dataset.approve]]));
  on(el, 'click', '[data-discard]', (b) => discard([shown[b.dataset.discard]]));
  on(el, 'click', '[data-play]', (b) => playEntry(soundState(b.dataset.play).entry, { late: true }));
  render();
  const stop = subscribe((type) => { if (type !== 'save' && type !== 'link') render(); });
  return { destroy: stop };
}
