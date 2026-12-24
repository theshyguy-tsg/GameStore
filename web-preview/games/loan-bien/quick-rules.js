/**
 * Loạn Biển — Luật xem nhanh: số vai trong bàn, các bước chính, và phần riêng của từng bản mở rộng đang bật.
 * Dùng chung cho phòng chờ và bảng kéo trong trận. Lời văn nằm ở `howTo` trong shared/data/expansions.json.
 */
import { esc } from '../../features/page-kit.js?v=20270119m';
import { roleName } from './card/card-content.js?v=20270119m';

const ORDER = ['marshal', 'deputy', 'bandit', 'drifter'];
const GOAL = {
  marshal: () => 'Đánh chìm mọi kẻ địch',
  deputy: () => `Giữ ${roleName('marshal')} sống`,
  bandit: () => `Đánh chìm ${roleName('marshal')}`,
  drifter: () => 'Sống cuối cùng',
};

/** Bàn này có mấy người mỗi vai. `sunk`: { vai: số tàu đã chìm và lộ vai }. */
export function renderRoleCount({ guide, count, sunk = {}, art }) {
  const split = guide.roleSplit()[count];
  if (!split) return '';
  return `<ul class="qr-roles" aria-label="Số vai khi chơi ${count} người">${ORDER.map((id) => {
    const n = split.filter((r) => r === id).length;
    return n ? `<li class="is-${id}"><img src="${esc(art(id))}" alt="" /><b>${n}</b><span><strong>${esc(roleName(id))}</strong><small>${esc(sunk[id] ? `đã chìm ${sunk[id]}` : GOAL[id]())}</small></span></li>` : '';
  }).join('')}</ul>`;
}

const steps = (exp) => `<ol class="qr-steps">${(exp?.howTo || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;

/** Nút chọn phần: luật chung rồi tới từng bản mở rộng đang bật. */
function tabs(list, on) {
  return list.length < 2 ? '' : `<div class="qr-tabs" role="group" aria-label="Phần hướng dẫn">${list.map((e) => `<button type="button" data-qr="${esc(e.id)}" aria-pressed="${e.id === on.id}">${esc(e.id === 'base' ? 'Luật chung' : e.nameVi.replace(/\s*\(.*\)$/, ''))}</button>`).join('')}</div>`;
}

/** `enabled`: mã các bản đang bật · `pick`: phần đang xem · `box(id)`: hình hộp. */
export function renderQuickRules({ guide, enabled, pick, count, sunk, art, box }) {
  const list = guide.expansions().filter((e) => e.id === 'base' || enabled.includes(e.id));
  const on = list.find((e) => e.id === pick) || list[0];
  if (!on) return '';
  const base = on.id === 'base';
  const groups = base ? [] : guide.contents(on.id);
  return `
    <div class="qr" data-key="qr-${esc(on.id)}">
      ${tabs(list, on)}
      ${base ? renderRoleCount({ guide, count, sunk, art }) : `<div class="qr-head"><img src="${esc(box(on.id))}" alt="" /><p><b>${esc(on.nameVi)}</b>${esc(on.descriptionVi)}</p></div>`}
      ${steps(on)}
      ${groups.map((g) => `<details class="qr-more" data-key="qr-${esc(on.id)}-${esc(g.unit)}"><summary>${esc(g.title)}<i>${g.items.length}</i></summary><dl>${g.items.map((x) => `<dt>${esc(x.title || x.nameVi || x.name)}</dt><dd>${esc(x.text ?? x.abilityVi ?? x.descriptionVi ?? '')}</dd>`).join('')}</dl></details>`).join('')}
    </div>`;
}
