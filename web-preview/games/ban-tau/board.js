/**
 * Một vùng biển: nước, tàu, đá, đèn, vết đạn, lửa và sương. Chỉ vẽ, không nghe thao tác (table.js nghe trên lớp .bt-pad).
 * Mọi thứ đặt theo tọa độ ô bằng biến --x --y --w --h nên khung to hay nhỏ đều đúng chỗ.
 */
import { attrs, esc } from '../../features/page-kit.js?v=20270131w';
import { PROP, SEA, shipUrl } from './art.js?v=20270131w';
import { SHAPES, boxOf, keyOf, turned } from './geo.js?v=20270131w';
import { t } from './text/index.js?v=20270131w';

const at = (x, y, w = 1, h = 1) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
/** Một con tàu. Ảnh luôn vẽ theo chiều gốc rồi xoay quanh tâm của khung sau khi xoay. */
export function shipArt(mode, s, { cls = '', on = {} } = {}) {
  const shape = SHAPES[mode][s.id]; const [w, h] = boxOf(shape); const [tw, th] = boxOf(turned(shape, s.rot));
  return `<img class="bt-ship ${s.sunk ? 'is-sunk' : ''} ${cls}" data-key="ship-${s.id}" src="${shipUrl(s.id, s.sunk)}" alt="${esc(t(`ship.${s.id}`))}" draggable="false" style="${at(s.x, s.y, w, h)};--tw:${tw};--th:${th};--rot:${(s.rot || 0) * 90}deg" ${attrs(on)} />`;
}

/**
 * `side`: 'own' | 'foe'. `shots`: những phát đã bắn vào vùng này. `aim`: các ô đang nhắm. `fog`: có phủ sương không. `fresh`: phát vừa bắn, chờ đạn rơi mới hiện.
 */
export function board(g, { side, ships, shots = {}, jars = [], swirl = null, ghosts = [], claimed = [], aim = [], focus = null, picked = null, fog = false, pad = false, title = '', extra = '', cls = '' }) {
  const n = g.size; const sunk = new Set((ships || []).filter((s) => s.sunk).flatMap((s) => s.cells.map(([x, y]) => keyOf(x, y))));
  const marks = Object.entries(shots).map(([k, s]) => { const [x, y] = k.split(',').map(Number); return { k, x, y, ...s }; });
  const ticks = Array.from({ length: n }, (_, i) => i); const wet = new Set(marks.map((m) => m.k));
  return `
    <section class="bt-sea is-${side} ${cls}" data-key="sea-${side}" data-side="${side}" style="--n:${n}" aria-label="${esc(title)}">
      <div class="bt-abc" aria-hidden="true">${ticks.map((i) => `<i>${String.fromCharCode(65 + i)}</i>`).join('')}</div><div class="bt-123" aria-hidden="true">${ticks.map((i) => `<i>${i + 1}</i>`).join('')}</div>
      <div class="bt-water" data-key="water" style="background-image:url('${SEA[side]}')">
        ${(g.reefs || []).map(([x, y]) => `<img class="bt-prop is-reef" src="${PROP.reef}" alt="" style="${at(x, y)};--r:${(x * 7 + y * 13) % 4 * 90}deg" />`).join('')}
        ${(ships || []).filter((s) => s.cells).map((s) => shipArt(g.modeId, s, { cls: picked === s.id ? 'is-picked' : '' })).join('')}
        ${(ships || []).filter((s) => s.cells && s.armor > 0 && !s.sunk).map((s) => `<i class="bt-clad" data-key="clad-${s.id}" style="${at(s.cells[0][0], s.cells[0][1])}">${s.armor}</i>`).join('')}
        ${swirl ? `<img class="bt-prop is-swirl" data-key="swirl" src="${PROP.swirl}" alt="" style="${at(swirl.x, swirl.y, 2, 2)}" />` : ''}
        ${jars.map((j) => `<img class="bt-prop is-jar ${j.triggered ? 'is-spent' : ''}" data-key="jar-${j.x}-${j.y}" src="${PROP.jar}" alt="" style="${at(j.x, j.y)}" />`).join('')}
        ${marks.map((m) => (m.result === 'miss' ? `<img class="bt-prop is-miss" data-key="m-${m.k}" src="${PROP.miss}" alt="" style="${at(m.x, m.y)}" />`
    : m.result === 'armor' ? `<i class="bt-dent" data-key="m-${m.k}" style="${at(m.x, m.y)}"></i>`
      : `<span class="bt-burn ${sunk.has(m.k) ? 'is-out' : ''}" data-key="m-${m.k}" style="${at(m.x, m.y)};--d:${(m.x * 5 + m.y * 3) % 8}"><img src="${PROP.burn}" alt="" /><i></i></span>`)).join('')}
        ${fog ? `<div class="bt-fogs" data-key="fogs" aria-hidden="true">${ticks.flatMap((y) => ticks.map((x) => { const k = keyOf(x, y); return `<i class="${wet.has(k) || sunk.has(k) || (g.reefs || []).some(([a, b]) => a === x && b === y) ? 'is-clear' : ''}" style="${at(x, y)}"></i>`; })).join('')}</div>` : ''}
        ${(g.beacons || []).map(([x, y]) => `<img class="bt-prop is-beacon ${claimed.includes(keyOf(x, y)) ? 'is-off' : ''}" data-key="beacon-${x}-${y}" src="${PROP.beacon}" alt="" style="${at(x, y)}" />`).join('')}
        ${ghosts.filter((h) => !wet.has(keyOf(h.x, h.y))).map((h) => `<i class="bt-ghost" data-key="g-${h.x}-${h.y}" style="${at(h.x, h.y)}"></i>`).join('')}
        <div class="bt-lines" aria-hidden="true"></div>
        ${aim.map(([x, y], i) => `<i class="bt-aim" data-key="aim-${i}" style="${at(x, y)}"></i>`).join('')}
        ${focus ? `<b class="bt-cross" data-key="cross" style="${at(focus[0], focus[1])}" aria-hidden="true"></b>` : ''}
        ${extra}
        ${pad ? `<div class="bt-pad" data-key="pad" data-side="${side}" tabindex="0" role="application" aria-label="${esc(t('sea.pad', { n }))}"></div>` : ''}
      </div>
    </section>`;
}
