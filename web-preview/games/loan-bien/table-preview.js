/**
 * Bàn chơi thu nhỏ trong Cài đặt: đúng tỉ lệ màn hình của máy này, dùng chính hai hàm xếp ghế và xếp bài của trận thật (computeSeatLayout, handLayout),
 * nên thấy ở đây thế nào thì vào trận gần đúng như vậy. Mọi kích thước tính bằng px của màn thật rồi đổi sang cqw. Kiểu dáng: themes/games/loan-bien/table-preview.css
 */
import { esc } from '../../features/page-kit.js?v=20270131w';
import { handLayout, renderCardBack, renderPlayCard } from './card/card-template.js?v=20270131w';
import { SEAT_SIZE, computeSeatLayout, screenScale } from './table-engine.js?v=20270131w';

const HAND = ['quickdraw', 'dodge', 'whiskey', 'rustle', 'duel'];

/** `hand`: cỡ bài 0,7 tới 1,3 · `align`: left, center, right · `count`: số người · `portraits`: ảnh thuyền trưởng · `cardOf`: tra lá theo mã. */
export function renderTablePreview({ hand = 1, align = 'center', count = 5, portraits = [], cardOf }) {
  const W = Math.max(320, innerWidth); const H = Math.max(320, innerHeight); const phone = W <= 680; const low = !phone && H <= 500; const k = screenScale(W, H);
  const lay = handLayout(HAND.length, W, H, k, hand); const cardH = (lay.cardW * 4) / 3;
  const trayH = Math.round(cardH + (phone ? 148 : low ? 24 : 40)); const stageH = H - trayH; // phần khay ngoài lá bài, đo từ trận thật
  const t = computeSeatLayout({ count, stageW: W, stageH }); const S = phone ? SEAT_SIZE.phone : SEAT_SIZE.wide; const u = (px) => `${((px / W) * 100).toFixed(3)}cqw`;
  const sw = S.w * t.seatScale; const art = (phone ? 60 : 84) * t.seatScale; const deckW = S.deckW * t.deckScale; const pile = deckW * 0.44;
  const seats = t.coords.map((c, i) => `<span class="tp-seat ${i ? '' : 'is-me'}" data-key="tp-${i}" style="left:${c.x}%;top:${c.y}%;width:${u(sw)}"><img src="${esc(portraits[i % portraits.length] || '')}" alt="" style="height:${u(art)}" /><i style="height:${u(art * 0.23)}"></i><em>${'<b></b>'.repeat(4)}</em></span>`).join('');
  const side = phone ? 10 : Math.max(16, (W - 1500 * k) / 2); const from = phone ? side : low ? side + 70 : side + 104 * k; const to = phone ? side : low ? side + 340 : side + 420 * k;
  const cards = HAND.map((id, i) => `<span data-key="tp-c${i}" style="width:${u(lay.cardW)};margin-left:${i ? u(lay.step - lay.cardW) : 0};rotate:${lay.fan(i).deg}deg">${renderPlayCard(cardOf?.(id) || { id })}</span>`).join('');
  return `
    <figure class="tp ${phone ? 'is-phone' : ''}" style="--w:${W};--h:${H}" role="img" aria-label="Bàn chơi xem trước, cỡ bài ${Math.round(hand * 100)}%">
      <div class="tp-screen">
        <div class="tp-felt" style="height:${u(stageH)}">
          <span class="tp-deck" style="top:${t.deckY}%;gap:${u(deckW * 0.04)}"><span style="width:${u(pile)}">${renderCardBack()}</span><span class="is-drop" style="width:${u(pile)};height:${u((pile * 4) / 3)}"></span></span>
          ${seats}
        </div>
        <div class="tp-tray is-${align}" style="height:${u(trayH)};padding:0 ${u(to)} ${u(phone ? 24 : 10)} ${u(from)}">
          ${phone ? `<i class="tp-say" style="left:${u(60)};right:${u(12)};top:${u(18)};height:${u(52)}"></i>` : `<i class="tp-say" style="right:${u(side)};width:${u(low ? 300 : 390 * k)};top:22%;height:56%"></i>`}
          <div class="tp-hand">${cards}</div>
        </div>
      </div>
    </figure>`;
}
