/**
 * Loạn Biển — Bảng chọn lá khi rút bài: kỹ năng nào phải nhìn hay chọn lá thì đều mở cùng một bảng này.
 *
 * Một bảng gồm: đầu bảng (chân dung, tên thuyền trưởng, việc phải làm), khay lá, hàng nút. `BOARDS` nói mỗi kiểu chờ của máy chủ
 * có những ô nào; thêm kỹ năng mới thì thêm một dòng. Chỉ cần rút từ chồng bài thì không mở bảng: nút Rút ở khay và chồng bài sáng lên
 * (luck.js `luckCall`). Kiểu dáng: themes/games/loan-bien/draw.css. Lá bay về tay: draw-fx.js.
 */
import { renderCardBack, renderPlayCard } from './card/card-template.js?v=20270128a';
import { goodFlip, luckOf } from './luck.js?v=20270128a';
import { captainName, cardName } from './card/card-content.js?v=20270128a';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (v) => esc(JSON.stringify(v));

/** Một ô lá. `send`: gửi ngay khi chạm. `pick`: chạm để đánh dấu, bấm nút dưới mới gửi. */
const face = (card, { label = '', tone = '', send = null, pick = null, picked = false } = {}) => {
  const tag = send || pick ? 'button type="button"' : 'div';
  return `<${tag} class="dp-slot ${tone} ${picked ? 'is-picked' : ''}" data-uid="${esc(card.uid || '')}" ${send ? `data-dp-send="${json(send)}"` : ''} ${pick ? `data-dp-pick="${esc(pick)}" aria-pressed="${picked}"` : ''} aria-label="${esc(`${card.nameVi || cardName(card.id)}${label ? `, ${label}` : ''}`)}">
    <span class="dp-face">${renderPlayCard(card)}</span>${label ? `<b class="dp-plate">${esc(label)}</b>` : ''}</${tag.split(' ')[0]}>`;
};
/** Xấp bài úp xòe quạt; mỗi lá bấm được riêng khi có `send`. */
const fan = (n, { label = '', send = null, art = '' } = {}) => {
  const shown = Math.min(n, 6);
  const one = (i) => `<${send ? 'button type="button"' : 'span'} class="dp-back" style="--k:${(i - (shown - 1) / 2).toFixed(1)}" ${send ? `data-dp-send="${json(send)}" aria-label="Lấy lá thứ ${i + 1}"` : ''}>${renderCardBack()}</${send ? 'button' : 'span'}>`;
  return `<div class="dp-hand">${art ? `<img src="${esc(art)}" alt="" />` : ''}<span class="dp-fan" style="--n:${shown}">${Array.from({ length: shown }, (_, i) => one(i)).join('')}</span><b class="dp-plate">${esc(label)}</b></div>`;
};
const wide = (label, send, kind = '') => `<button type="button" class="dt-btn ${kind}" data-dp-send="${json(send)}">${esc(label)}</button>`;

const BOARDS = {
  pair(p) {
    const id = p.type === 'luck' ? p.luckCard : 'iron_plate';
    return {
      who: 'base_lucky_earl', text: `Hai lá đã lật cho ${p.type === 'luck' ? p.source : cardName('iron_plate')}. Chọn lá bạn muốn tính. ${luckOf(id).need}.`,
      slots: p.pair.map((c, i) => { const ok = goodFlip(c, id, p.good); return face(c, { label: ok ? 'Lá này tốt' : 'Lá này xấu', tone: ok ? 'is-good' : 'is-bad', send: { pick: i } }); }),
    };
  },
  claim(p, { art }) {
    if (p.kind === 'steal') return { who: p.skill, text: `${p.label} Chạm một lá úp để lấy${p.n > 1 ? `, được ${p.n} lá` : ''}.`, slots: [fan(p.from.handCount, { label: `Tay của ${p.from.name}`, send: {}, art: art(p.from.id) })] };
    if (p.kind === 'gear') return { who: p.skill, text: `${p.label} Chọn 1 lá trước mặt họ để lấy.`, slots: p.cards.map((c) => face(c, { label: 'Lấy lá này', send: { cardUid: c.uid } })) };
    return { who: p.skill, text: `${p.label} Toàn bộ bài của họ thuộc về bạn.`, slots: (p.cards || []).map((c) => face(c)), foot: wide(`Nhặt ${p.n} lá`, {}) };
  },
  draw_carl: (p, { pick }) => ({
    who: 'base_sharp_carl', text: 'Chọn 1 lá trả lên đỉnh chồng bài, hai lá kia về tay bạn.',
    slots: p.cards.map((c) => face(c, { label: !pick ? 'Chạm để trả' : pick === c.uid ? 'Trả lại' : 'Giữ', tone: !pick ? '' : pick === c.uid ? 'is-bad' : 'is-good', pick: c.uid, picked: pick === c.uid })),
    foot: pick && p.cards.some((c) => c.uid === pick) ? wide('Giữ 2 lá này', { returnUid: pick }) : '<button type="button" class="dt-btn" disabled>Chọn 1 lá để trả</button>',
  }),
  draw_pedro: (p) => ({
    who: 'base_vulture_pedro', text: 'Lấy lá đầu tiên ở đâu? Lá thứ hai luôn rút từ chồng bài.',
    slots: [p.topDiscard && face(p.topDiscard, { label: 'Nhặt ở chồng bỏ', send: { fromDiscard: true } }), `<button type="button" class="dp-slot is-deck" data-dp-send="${json({ fromDiscard: false })}"><span class="dp-face">${renderCardBack()}</span><b class="dp-plate">Rút 2 lá mới</b></button>`].filter(Boolean),
  }),
  draw_jesse: (p, { art }) => ({
    who: 'base_pickpocket_jesse', text: 'Chạm một lá úp trên tay tàu khác để móc, rồi rút thêm 1 lá.', cls: 'is-hands',
    slots: p.candidates.map((c) => fan(c.handCount, { label: `${c.name}, ${c.handCount} lá`, send: { targetId: c.id }, art: art(c.id) })),
    foot: wide('Không móc, rút 2 lá', { fromDeck: true }, 'ghost'),
  }),
  draw_pat: (p) => ({
    who: 'dc_scout_pat', text: 'Lấy 1 lá trước mặt tàu khác thay cho việc rút bài.',
    slots: p.candidates.map((c) => face(c.card, { label: c.name, send: { cardUid: c.cardUid } })), foot: wide('Không lấy, rút 2 lá', {}, 'ghost'),
  }),
};

const kindOf = (p) => (!p ? null : p.pair ? 'pair' : p.type === 'claim' ? (p.kind === 'draw' ? null : 'claim') : BOARDS[p.type] ? p.type : null);
/** Người chơi này đang phải chọn lá trên bảng không. */
export const needsBoard = (g, youId) => g?.phase === 'awaiting_response' && g.pending?.targetId === youId && Boolean(kindOf(g.pending));

/** `art(id)`: chân dung của một ghế. `pick`: lá đang đánh dấu. `wait`: chờ diễn xong việc trước rồi bảng mới hiện (mili giây). */
export function renderDrawPanel({ g, art, captainArt, pick = null, wait = 0 }) {
  const b = BOARDS[kindOf(g.pending)](g.pending, { art, pick });
  return `
    <div class="modal-bg dp-bg" data-key="dp-${esc(g.pending.claimId || g.pending.type)}" style="--wait:${wait}ms">
      <section class="sim-modal-card tp-modal dp" style="--n:${Math.max(2, Math.min(b.slots.length, 5))}" role="dialog" aria-label="${esc(captainName(b.who))}">
        <header class="dp-head"><img src="${esc(captainArt(b.who))}" alt="" /><p><b class="tp-title">${esc(captainName(b.who))}</b><span>${esc(b.text)}</span></p></header>
        <div class="dp-tray ${b.cls || ''}" style="--n:${Math.min(b.slots.length, 5)}">${b.slots.join('')}</div>
        ${b.foot ? `<div class="dp-foot">${b.foot}</div>` : ''}
      </section>
    </div>`;
}
