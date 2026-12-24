/**
 * Biểu đồ cột và thanh ngang cho các trang số liệu. Mỗi cột tự có ô chú thích khi rê chuột hoặc bấm Tab tới,
 * và mỗi biểu đồ kèm bảng số, nên không con số nào chỉ nằm trong màu hay trong ô chú thích.
 */
import { esc } from './core.js';

export const num = (n) => Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
export const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/** Mốc trục đẹp: 0, một nửa và đỉnh, đỉnh luôn không nhỏ hơn giá trị lớn nhất. */
function ticks(max) {
  if (max <= 0) return [0, 1];
  const unit = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * unit).find((v) => v >= max);
  return top / 2 >= 1 || max < 1 ? [0, top / 2, top] : [0, top];
}

const readout = (title, lines) => esc(JSON.stringify({ title, lines }));

/** `series`: [{ key, label, color }]. `points`: [{ label, tick, values: { key: số }, more? }]. Nhiều chuỗi thì xếp chồng. */
export function columns({ title, note = '', series, points, unit = '', head, rows }) {
  const total = (p) => series.reduce((n, s) => n + (p.values[s.key] || 0), 0);
  const scale = ticks(Math.max(0, ...points.map(total)));
  const top = scale.at(-1);
  return `
    <figure class="viz">
      <figcaption><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ''}
        ${series.length > 1 ? `<span class="viz-legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}</span>` : ''}</figcaption>
      <div class="viz-plot">
        <div class="viz-axis" aria-hidden="true">${[...scale].reverse().map((v) => `<span style="bottom:${(v / top) * 100}%">${num(v)}</span>`).join('')}</div>
        <div class="viz-cols">
          ${scale.map((v) => `<hr style="bottom:${(v / top) * 100}%" />`).join('')}
          ${points.map((p) => `
            <div class="viz-col" tabindex="0" data-viz="${readout(p.label, [...series.map((s) => [s.color, `${num(p.values[s.key])}${unit}`, s.label]), ...(p.more || []).map(([v, l]) => ['', v, l])])}">
              <span class="viz-stack">${[...series].reverse().filter((s) => p.values[s.key] > 0).map((s) => `<i style="height:${(p.values[s.key] / top) * 100}%;background:${s.color}"></i>`).join('')}</span>
              <small>${esc(p.tick ?? '')}</small>
            </div>`).join('')}
        </div>
      </div>
      <details><summary>Xem bảng số</summary>${table(head, rows)}</details>
    </figure>`;
}

/** Thanh ngang, một chuỗi, số ghi ở đầu thanh. `items`: [{ label, value, text, more }]. */
export function bars({ title, note = '', color, items, head, rows }) {
  const top = Math.max(1, ...items.map((x) => x.value));
  return `
    <figure class="viz">
      <figcaption><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ''}</figcaption>
      <div class="viz-bars">${items.map((x) => `
        <div class="viz-bar" tabindex="0" data-viz="${readout(x.label, [[color, x.text, ''], ...(x.more || []).map(([v, l]) => ['', v, l])])}">
          <span>${esc(x.label)}</span><span class="viz-track"><i style="width:${(x.value / top) * 100}%;background:${color}"></i><b>${esc(x.text)}</b></span>
        </div>`).join('')}</div>
      <details><summary>Xem bảng số</summary>${table(head, rows)}</details>
    </figure>`;
}

/** Ô chú thích dùng chung cho cả trang. Chữ đưa vào bằng textContent. Trả về hàm gỡ. */
export function tooltips(root) {
  const tip = document.createElement('div');
  tip.className = 'viz-tip';
  tip.hidden = true;
  document.body.append(tip);
  const show = (e) => {
    const mark = e.target.closest?.('[data-viz]');
    if (!mark) { tip.hidden = true; return; }
    const { title, lines } = JSON.parse(mark.dataset.viz);
    const line = ([color, value, label]) => {
      const row = document.createElement('div');
      const key = document.createElement('i');
      if (color) key.style.background = color;
      const strong = document.createElement('b');
      strong.textContent = value;
      const small = document.createElement('span');
      small.textContent = label;
      row.append(key, strong, small);
      return row;
    };
    const head = document.createElement('small');
    head.textContent = title;
    tip.replaceChildren(head, ...lines.map(line));
    tip.hidden = false;
    const box = mark.getBoundingClientRect();
    const x = e.type === 'pointermove' ? e.clientX : box.left + box.width / 2;
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2))}px`;
    tip.style.top = `${Math.max(8, (e.type === 'pointermove' ? e.clientY : box.top) - tip.offsetHeight - 14)}px`;
  };
  const hide = () => { tip.hidden = true; };
  root.addEventListener('pointermove', show);
  root.addEventListener('focusin', show);
  root.addEventListener('pointerleave', hide);
  root.addEventListener('focusout', hide);
  return () => tip.remove();
}
