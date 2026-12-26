/**
 * Loạn Biển — Các khối hiển thị của bàn chơi: ghế quanh bàn, dòng hướng dẫn, lúc bị loại, màn kết thúc.
 * Chỉ nhận dữ liệu và trả về HTML, không giữ trạng thái. Kiểu dáng: themes/games/loan-bien/arena.css
 */
import { checkLabel, luckOf } from './luck.js?v=20270120c';
import { captainName, cardName, roleName, roleShortName } from './card/card-content.js?v=20270119m';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** Tên lá có sẵn dấu than (Khai Hỏa!, Bẻ Lái!), nên bỏ dấu câu dư ngay sau nó. */
export const tidy = (text) => String(text ?? '').replace(/([!?])[.:]/g, '$1');
/** Dòng nhật ký để đọc trong khay: bỏ biểu tượng emoji và dấu than lặp. */
const plain = (text) => tidy(text).replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/!{2,}/g, '!').trim();
const ROLE_TEAM = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' };
const MAX_PIPS = 6;

const ICON_HAND = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="7.5" height="10.5" rx="1.4" fill="currentColor" opacity=".55"/><rect x="5.5" y="1.8" width="8" height="11" rx="1.5" fill="currentColor"/></svg>';
const ICON_RANGE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.5"/><path d="M8 1.2v2.6M8 12.2v2.6M1.2 8h2.6M12.2 8h2.6"/></svg>';

function hpPips(p, Assets, hpOn = null) {
  return `<span class="hp-pips" role="img" aria-label="Máu ${p.hp} trên ${p.maxHp}">${Array.from({ length: Math.min(p.maxHp, MAX_PIPS) }, (_, i) => `<img data-on="${i < p.hp ? 1 : 0}" src="${esc(i < p.hp && hpOn ? hpOn : Assets.lb.hpPlank(i < p.hp))}" alt="" />`).join('')}</span>`;
}

/** Lá đang đặt trước tàu: mỗi lá một hình riêng, vũ khí ghi thêm tầm bắn. */
function gear(p, { statusIcon, byWeight, usable = {}, selected = null, call = null }) {
  if (!p.inPlay?.length) return '';
  return `<span class="gear ${p.inPlay.length > 3 ? 'is-many' : ''}" style="--n:${p.inPlay.length}">${byWeight(p.inPlay).map((c) => {
    const live = usable?.[c.uid]?.ok ? 'is-live' : '';
    const label = `${c.nameVi || c.id}${c.descriptionVi ? `: ${c.descriptionVi}` : ''}`;
    return `<button type="button" class="gear-badge ${c.category === 'delay' ? 'is-trap' : ''} ${live} ${selected === c.uid ? 'is-sel' : ''} ${call === c.id ? 'is-call' : ''}" data-eq-pid="${esc(p.id)}" data-eq-uid="${esc(c.uid || c.id)}" title="${esc(label)}" aria-label="${esc(label)}"><img src="${esc(statusIcon(c.id))}" alt="" />${c.category === 'weapon' && c.range ? `<b>${c.range}</b>` : ''}</button>`;
  }).join('')}</span>`;
}

/**
 * Một ghế trên mặt bàn, từ trên xuống: số bài và tầm, chân dung có tên thuyền trưởng, tên người, máu. Trang bị xếp cột ở phía trong bàn.
 * Kiểu dáng: themes/games/loan-bien/seats.css
 * `status`: { kind: 'turn' | 'react' | 'attacker' | 'target' | 'blocked', text } hoặc null.
 * `self`: { handLimit, usable, selected } khi ghế này là của người đang xem, luôn ở hướng 6 giờ.
 * `avatar`: { src, cls, isPixel } ảnh đại diện của người chơi thật, nằm ở góc khung; mặt thuyền trưởng luôn được giữ nguyên.
 * Lúc nhắm bắn, dòng tên chỉ ghi khoảng cách; các lúc khác ghi tên kèm việc đang làm.
 */
/** Người ngồi ghế này đang không nhìn vào bàn: hình và chữ cho cả bàn cùng thấy. `link`, `auto` do máy chủ gửi. */
const NO_SIGNAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 9a14 14 0 0 1 19 0M6 12.800a9 9 0 0 1 12 0M9.300 16.300a4.200 4.200 0 0 1 5.400 0" /><path class="is-cut" d="M4 21 20 3" /></svg>';
export function linkLabel({ link = 'here', auto = false } = {}) {
  if (auto) return 'Máy chơi hộ';
  return { away: 'Tạm rời', lost: 'Mất mạng' }[link] || '';
}

export function renderSeat(p, { x, y, artSrc, avatar = null, status = null, presence = null, idle = false, bubble = '', seatStyle = '', hpOn = null, self = null, statusIcon, byWeight, Assets }) {
  const isMarshal = p.role === 'marshal';
  const showRole = Boolean(self) || isMarshal || p.role !== 'hidden';
  const aiming = status?.kind === 'target' || status?.kind === 'blocked';
  const over = self && p.hand.length > self.handLimit;
  const cls = ['cap-seat', isMarshal && 'is-marshal', x > 50.5 && 'is-right', self && 'is-me', status && `is-${status.kind}`, status?.kind === 'target' && 'targetable', !p.alive && 'is-dead', idle && 'is-idle'].filter(Boolean).join(' ');
  const gone = p.alive && !self ? linkLabel(presence || {}) : '';
  return `
    <div class="${cls}${gone ? ' is-gone' : ''}" data-seat="${esc(p.id)}" data-voice-id="${esc(p.id)}" ${hpOn ? `data-hp-on="${esc(hpOn)}"` : ''} role="button" tabindex="0" style="left:${x}%;top:${y}%" aria-label="${esc(`${p.name}, ${p.character?.name || 'thuyền trưởng'}, ${p.hp}/${p.maxHp} máu, ${p.handCount} lá`)}">
      ${bubble ? `<div class="cap-bubble">${esc(bubble)}</div>` : ''}
      <span class="cap-stats">
        <span class="cap-chip is-hand ${over ? 'is-over' : ''}">${ICON_HAND}<b>${self ? `${p.hand.length}/${self.handLimit}` : p.handCount}</b></span>
        <span class="cap-chip is-range">${ICON_RANGE}<b>${p.range}</b></span>
      </span>
      <div class="cap-plate portrait ${seatStyle ? 'has-skin' : ''}" style="${esc(seatStyle)}">
        <div class="cap-art">
          <img src="${esc(artSrc)}" alt="" />
          ${p.ghost ? '<span class="cap-sunk">TÀU MA</span>' : p.alive ? '' : '<span class="cap-sunk">ĐÃ CHÌM</span>'}
          ${gone ? `<span class="cap-gone is-${presence.link}">${presence.link === 'lost' ? NO_SIGNAL : `<img src="${Assets.icon('moon')}" alt="" />`}<b>${gone}</b></span>` : ''}
        </div>
        ${showRole ? `<span class="cap-role is-${ROLE_TEAM[p.role]}${isMarshal ? ' is-marshal' : ''}">${isMarshal ? `<img class="cap-role-ico" src="${esc(Assets.icon('crown'))}" alt="" />` : ''}${esc(roleName(p.role))}</span>` : ''}
        ${status && !aiming ? `<b class="cap-name cap-status">${esc(status.text)}</b>` : `<span class="cap-name">${esc(p.character?.name || 'Ẩn')}</span>`}
        ${avatar ? `<span class="cap-av ${avatar.cls}"><img data-seat-av class="${avatar.isPixel ? 'is-pixel' : ''}" src="${esc(avatar.src)}" alt="" /></span>` : ''}
      </div>
      <span class="cap-head">
        ${aiming ? '' : `<span class="cap-player">${self ? 'Bạn' : esc(p.name)}</span>`}
        ${aiming ? `<b class="cap-status">${esc(status.text)}</b>` : ''}
      </span>
      ${hpPips(p, Assets, hpOn)}
      <span class="cap-gear">${gear(p, { statusIcon, byWeight, ...self })}</span>
    </div>`;
}

/** Nói rõ ai đang làm gì với ai và mình cần làm gì. Trả về { tone, title, sub }. `it` là ý định đang chọn (play-intent.js). */
export function describeTurn({ g, me, isSpectator, isMyTurn, isMyResponse, it, canRespond, lastLog }) {
  const nameOf = (id) => g.players.find((p) => p.id === id)?.name || 'Đối thủ';
  const pend = g.pending;
  const shot = cardName('quickdraw');
  const dodge = cardName('dodge');
  const left = it.need - it.picked.length;

  if (it.kind === 'discard') {
    const drop = me.hand.length - it.need;
    return left
      ? { tone: 'warn', title: `Chọn ${it.need} lá giữ lại (${it.picked.length}/${it.need})`, sub: `${drop} lá không chọn sẽ bị bỏ.` }
      : { tone: 'warn', title: `Giữ ${it.need} lá, bỏ ${drop} lá?`, sub: 'Chạm lại một lá đã chọn nếu muốn đổi.' };
  }
  if (it.kind === 'ability') {
    if (left > 0) return { tone: 'turn', title: `${it.opt.labelVi}: chọn thêm ${left} lá${it.opt.border ? ' viền xanh' : ''}`, sub: me.character.abilityVi };
    return { tone: 'turn', title: it.targets ? `${it.opt.labelVi}: chạm tàu muốn nhắm` : `${it.opt.labelVi}?`, sub: me.character.abilityVi };
  }
  if (isMyResponse) {
    const attacker = nameOf(pend.type === 'duel' ? pend.otherId || pend.attackerId : pend.attackerId);
    const answer = (card, verb) => (canRespond
      ? `Đánh ${card} để ${verb}, hoặc chịu mất 1 máu.`
      : `Bạn không có ${card} trên tay.${pend.barrelsLeft > 0 ? ' Thử lật vỏ thép trước.' : ''}`);
    if (pend.eventId === 'afoc_ricochet') return { tone: 'danger', title: 'Đạn Lạc nhắm ' + pend.gearName, sub: 'Chỉ Bẻ Lái! giữ được lá này. Bỏ lá không mất máu.' };
    if (pend.eventId === 'afoc_russian_roulette') return { tone: 'danger', title: 'Vượt Đá Ngầm', sub: 'Né để chuyển sang người kế tiếp. Nếu không, mất 2 máu.' };
    if (pend.eventId === 'afoc_final') return { tone: 'danger', title: 'Biển Động Thành Bão · Còn ' + pend.remaining + ' phát', sub: 'Né riêng từng phát hoặc mất 1 máu.' };
    if (pend.eventId === 'afoc_sniper') return { tone: 'danger', title: attacker + ' dùng Pháo Kép', sub: 'Cần né thêm ' + pend.dodgesNeeded + ' lần. Thiếu thì mất 1 máu.' };
    switch (pend.type) {
      case 'event_choice': return { tone: 'turn', title: g.activeEvent.nameVi, sub: 'Chọn cách xử lý sự kiện.' };
      case 'luck': return { tone: 'warn', title: `${pend.source}: ${luckOf(pend.luckCard).ask}`, sub: luckOf(pend.luckCard).why };
      case 'attack': return { tone: 'danger', title: `${attacker} bắn bạn!`, sub: pend.dodgesNeeded > 1 ? `Cần ${pend.dodgesNeeded} lá ${dodge} để né hết, hoặc chịu mất 1 máu.` : answer(dodge, 'né') };
      case 'aoe_dodge': return { tone: 'danger', title: `${attacker} nã pháo cả bàn!`, sub: answer(dodge, 'né') };
      case 'aoe_quickdraw': return { tone: 'danger', title: `${cardName('stampede').replace(/!$/, '')} tấn công bạn!`, sub: answer(shot, 'đẩy lùi') };
      case 'duel': return { tone: 'danger', title: `${attacker} ra ${cardName('duel')} với bạn!`, sub: answer(shot, 'đáp trả') };
      case 'save_death': return { tone: 'danger', title: 'Tàu của bạn sắp chìm!', sub: `Cần hồi ${pend.needed || 1} máu ngay để sống sót.` };
      case 'trading_post': return { tone: 'turn', title: `${cardName('trading_post')}: chọn 1 lá`, sub: 'Chạm một lá để xem, rồi bấm Lấy lá này.' };
      case 'draw_earl': return { tone: 'turn', title: 'Chọn một lá xin quẻ', sub: luckOf(pend.luckCard).why };
      case 'draw_carl': return { tone: 'turn', title: captainName('base_sharp_carl'), sub: pend.keepOne ? 'Chọn 1 lá giữ lại.' : 'Chọn 1 lá trả lên đỉnh chồng bài.' };
      case 'draw_pedro': return { tone: 'turn', title: captainName('base_vulture_pedro'), sub: 'Chọn rút từ chồng bỏ hay chồng bài.' };
      case 'draw_jesse': return { tone: 'turn', title: captainName('base_pickpocket_jesse'), sub: 'Chọn nơi rút lá đầu tiên.' };
      case 'draw_pat': return { tone: 'turn', title: captainName('dc_scout_pat'), sub: 'Chọn lấy một lá trước mặt tàu khác hoặc rút 2 lá.' };
      case 'copy_captain': return { tone: 'turn', title: captainName('dc_mirror_vera'), sub: 'Chọn thuyền trưởng để sao chép kỹ năng.' };
      default: return { tone: 'danger', title: 'Đến lượt bạn phản hồi', sub: '' };
    }
  }
  if (isMyTurn) {
    const c = it.card;
    if (!c && g.options?.requiredUid) return { tone: 'warn', title: 'Luật Hải Tặc · ' + g.lawReveal.nameVi, sub: 'Phải đánh lá đã công khai nếu còn chơi được trước khi hết lượt.' };
    if (!c) return { tone: 'turn', title: 'Lượt của bạn', sub: 'Kéo lá viền vàng lên bàn, hoặc chạm để xem rồi đánh.' };
    if (it.reason) return { tone: 'warn', title: tidy(`${c.nameVi}: chưa dùng được`), sub: it.reason };
    if (left > 0) return { tone: 'turn', title: tidy(`${c.nameVi}: chọn ${left} lá bỏ kèm`), sub: tidy(c.descriptionVi) };
    return { tone: 'turn', title: it.targets ? tidy(`${c.nameVi}: chọn tàu muốn nhắm`) : `Đánh ${c.nameVi.replace(/!$/, '')}?`, sub: tidy(c.descriptionVi) };
  }
  if (g.phase === 'awaiting_response' && pend) {
    const target = nameOf(pend.targetId);
    if (pend.eventId) return { tone: 'wait', title: g.activeEvent.nameVi, sub: target + ' đang xử lý sự kiện.' };
    if (pend.type === 'draw_earl') {
      return { tone: 'wait', title: `${target} đang chọn lá xin quẻ`, sub: pend.cards.map((c) => c.nameVi + ' ' + checkLabel(c)).join(' · ') };
    }
    const attacker = nameOf(pend.attackerId);
    const mine = pend.attackerId === me?.id && !isSpectator;
    const who = mine ? 'Bạn' : attacker;
    const titles = {
      attack: `${who} bắn ${target}`,
      aoe_dodge: `${who} nã pháo cả bàn`,
      aoe_quickdraw: `${cardName('stampede').replace(/!$/, '')} tấn công cả bàn`,
      duel: `${cardName('duel')}: ${target} phải đáp trả`,
      save_death: `Tàu của ${target} sắp chìm`,
      trading_post: `${cardName('trading_post')}: ${target} đang chọn`,
      luck: `${target} sắp rút bài`,
    };
    return { tone: 'wait', title: titles[pend.type] || `${target} đang rút bài`, sub: pend.type === 'trading_post' ? 'Sắp tới lượt bạn chọn.' : pend.type === 'luck' ? `${pend.source}. ${luckOf(pend.luckCard).why}` : `Chờ ${target} phản hồi.` };
  }
  return { tone: 'wait', title: `Lượt của ${nameOf(g.turnPlayerId)}`, sub: plain(lastLog) };
}

export const renderPrompt = ({ tone, title, sub }) => `
  <div class="turn-prompt is-${tone}" role="status">
    <b>${esc(title)}</b>
    ${sub ? `<span>${esc(sub)}</span>` : ''}
  </div>`;

/** Mỗi chồng có một nút hai dòng. Chỉ hiển thị luật khi người chơi mở chi tiết. */
function environment(g, kind) {
  return kind === 'monster'
    ? { label: 'Thủy quái', icon: 'kraken', cur: g.activeMonster, next: g.nextMonster }
    : { label: 'Sự kiện', icon: 'storm', cur: g.activeEvent, next: g.nextEvent };
}

export function renderEnvChips(g) {
  return ['weather', 'monster'].map((kind) => {
    const { label, icon, cur, next } = environment(g, kind);
    if (!cur && !next) return '';
    const now = cur?.nameVi || 'Chưa lật';
    const later = next?.nameVi || 'Lá cuối';
    return `
      <button type="button" class="env-chip is-${kind}" data-env="${kind}"
        aria-haspopup="dialog" aria-label="${esc(label + ' hiện tại, ' + now + (next ? '. Kế tiếp, ' + later : '. Lá cuối') + '. Xem chi tiết')}">
        <img class="env-ico" src="/assets/games/loan-bien/log/${icon}.webp" alt="" />
        <span class="env-copy" data-key="${kind}-${esc(cur?.id || 'start')}">
          <b>${esc(now)}</b>
          <small>${next ? 'Tiếp · ' : ''}${esc(later)}</small>
        </span>
      </button>`;
  }).join('');
}

export function renderWeatherBanner(g, kind) {
  if (!kind) return '';
  const { label, cur, next } = environment(g, kind);
  if (!cur && !next) return '';
  return `
    <div class="weather-banner-wrap" id="lb-weather-banner-wrap">
      <div class="weather-banner" role="dialog" aria-modal="true" aria-labelledby="wb-label">
        <div class="wb-head">
          <span id="wb-label">${label} · Vòng ${Number(g.roundNumber || 1)}</span>
          <button type="button" class="wb-close" id="btn-weather-banner-close" aria-label="Đóng">×</button>
        </div>
        <div class="wb-body">
          <div class="wb-section is-${kind}">
            <div class="wb-current">
              <span class="wb-tag">${cur?.final ? 'Lá cuối · Đến hết ván' : 'Hiện tại'}</span>
              <b class="wb-title">${esc(cur?.nameVi || 'Chưa lật lá đầu tiên')}</b>
              <p class="wb-desc">${esc(cur?.descriptionVi || 'Lá đầu tiên có hiệu lực từ đầu lượt Đô Đốc ở vòng 2.')}</p>
            </div>
            ${next ? `<div class="wb-next">
              <span class="wb-next-tag">Tiếp theo${next.final ? ' · Lá cuối' : ''}</span>
              <b>${esc(next.nameVi)}</b>
              <p>${esc(next.descriptionVi)}</p>
            </div>` : ''}
          </div>
        </div>
        <div class="wb-foot"><button type="button" class="dt-btn ghost" id="btn-weather-banner-ok">Đã rõ</button></div>
      </div>
    </div>`;
}

/** Lá đang được nói tới, phóng to giữa bàn: lá mình vừa chọn hoặc lá đang tấn công. */
export const renderShowcase = ({ faceHtml, caption, tone }) => `
  <div class="showcase is-${tone}" aria-hidden="true">
    <div class="showcase-face">${faceHtml}</div>
    ${caption ? `<b>${esc(caption)}</b>` : ''}
  </div>`;

/** Khay khi tàu của mình đã chìm mà trận chưa xong: bảng tưởng niệm ô cửa tàu đồng thau cổ điển. */
export function renderSunk(me, g, portrait) {
  const canStillWin = ROLE_TEAM[me.role] !== 'drifter';
  const canReturn = ['hn_ghost_town', 'afoc_dead_man'].includes(g.activeEvent?.id) ||
    (g.eventRemaining > 1 && g.enabledExpansions?.some((id) => ['high_noon', 'a_fistful_of_cards'].includes(id)));
  const humansLeft = g.players.some((p) => p.alive && !p.isBot);
  return `
    <div class="sunk">
      <div class="sunk-crest">
        <span class="sunk-porthole"><img src="${esc(portrait)}" alt="" /></span>
        <img class="sunk-emblem" src="/assets/games/loan-bien/log/sink.webp" alt="" aria-hidden="true" />
      </div>
      <div class="sunk-text">
        <h3 class="sunk-title">Tàu của bạn đã chìm</h3>
        <p class="sunk-sub"><b class="sunk-role is-${ROLE_TEAM[me.role]}">${esc(roleName(me.role))}</b><span>${canReturn ? 'Sự kiện có thể đưa tàu đã chìm trở lại bàn.' : canStillWin ? 'Phe bạn vẫn còn cơ hội chiến thắng.' : 'Trận này bạn không thể thắng nữa.'}</span></p>
        <small class="sunk-hint">${humansLeft ? 'Ở lại theo dõi tới hết trận để nhận thưởng.' : 'Chỉ còn máy đánh với nhau (nhanh gấp đôi). Ở lại tới hết trận để nhận thưởng.'}</small>
      </div>
      <button type="button" class="pg-btn is-danger sunk-leave-btn" id="btn-leave-room">Rời trận, bỏ thưởng</button>
    </div>`;
}

// Lựa chọn sự kiện đầu lượt, đổi bài và hai hành động trả phí trong lượt.
export function renderEventChoice(g, me, menu, picked, renderCard) {
  const pending = g.pending?.type === 'event_choice' && g.pending.targetId === me.id ? g.pending : null;
  const opt = g.options?.event;
  const id = pending?.eventId || menu;
  if (!id || id !== g.activeEvent?.id || (!pending && g.options?.mode !== 'turn')) return '';
  const send = (label, payload, disabled = false) =>
    `<button type="button" class="dt-btn" data-event-send="${esc(JSON.stringify(payload))}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
  const choice = (label, args) => send(label, { type: 'choose_draw', choice: { eventId: id, ...args } });
  const piece = (c, label, attr) =>
    `<button type="button" class="tp-card-btn is-card${picked.includes(c.uid) ? ' is-picked' : ''}" ${attr}>${renderCard(c)}<b>${esc(label)}</b></button>`;
  const targets = (ids) => g.players.filter((p) => ids.includes(p.id));
  let hint = g.activeEvent.descriptionVi;
  let cards = [];
  let buttons = [];
  switch (id) {
    case 'hn_daltons':
      cards = me.inPlay.filter((c) => c.border === 'blue').map((c) =>
        piece(c, 'Bỏ ' + c.nameVi, `data-draw-choice="${esc(JSON.stringify({ eventId: id, cardUid: c.uid }))}"`));
      break;
    case 'afoc_blood_brothers':
      buttons = targets(pending.targets).map((t) => choice(t.name + ' · ' + t.hp + '/' + t.maxHp, { targetId: t.id }));
      buttons.push(choice('Không tặng', {}));
      break;
    case 'afoc_hard_liquor':
      buttons = [choice(me.hp < me.maxHp ? 'Hồi 1 máu' : 'Bỏ pha rút (đầy máu)', { heal: true }), choice('Rút bài', { heal: false })];
      break;
    case 'afoc_peote':
      if (pending.last) hint = 'Đã nhận ' + pending.last.nameVi + ' ' + checkLabel(pending.last) + '. Đoán tiếp màu lá kế.';
      buttons = [choice('Đỏ ♥ ♦', { color: 'red' }), choice('Đen ♠ ♣', { color: 'black' })];
      break;
    case 'afoc_ranch':
    case 'afoc_abandoned_mine':
    case 'afoc_sniper':
    case 'afoc_ricochet': {
      const mine = id === 'afoc_abandoned_mine';
      const ranch = id === 'afoc_ranch';
      if (!mine && !ranch && !opt) return '';
      const pool = me.hand.filter((c) => mine || ranch || opt.uids.includes(c.uid));
      const uids = picked.filter((uid) => pool.some((c) => c.uid === uid));
      const limit = mine ? me.hand.length - me.handLimit : ranch ? pool.length : opt.cost;
      if (mine) hint = 'Chọn ' + limit + ' lá dư theo thứ tự. Lá số 1 sẽ được rút trước.';
      if (ranch) hint = 'Chọn các lá muốn đổi rồi xác nhận một lần.';
      cards = pool.map((c) => {
        const pos = uids.indexOf(c.uid);
        const label = pos >= 0 ? (mine ? 'Thứ ' + (pos + 1) : 'Đã chọn') : c.nameVi;
        return piece(c, label, `data-event-pick="${esc(c.uid)}" aria-pressed="${pos >= 0}" ${pos < 0 && uids.length >= limit ? 'disabled' : ''}`);
      });
      if (mine) buttons.push(send('Đặt úp ' + uids.length + '/' + limit, { type: 'end_turn', discardUids: uids }, uids.length !== limit));
      else if (ranch) buttons.push(choice(uids.length ? 'Đổi ' + uids.length + ' lá' : 'Giữ nguyên', { uids }));
      else if (uids.length === limit) {
        for (const t of targets(opt.targets)) {
          const action = { type: 'event_action', eventId: id, uids, targetId: t.id };
          if (id === 'afoc_sniper') buttons.push(send('Bắn ' + t.name, action));
          else for (const c of t.inPlay) buttons.push(send(t.name + ' · ' + c.nameVi, { ...action, cardUid: c.uid }));
        }
      } else hint += ' Chọn ' + limit + ' lá để hiện mục tiêu.';
      break;
    }
    default: return '';
  }
  return `<div class="modal-bg" id="lb-event-choice">
    <div class="sim-modal-card tp-modal" role="dialog" aria-modal="true" aria-labelledby="lb-event-name" style="max-height:85dvh;overflow-y:auto">
      <h3 class="tp-title" id="lb-event-name">${esc(g.activeEvent.nameVi)}</h3>
      <p class="tp-desc">${esc(hint)}</p>
      <div class="tp-pool-grid">${cards.join('')}</div>
      <div class="tp-pool-grid" style="margin-top:14px">${buttons.join('')}
        ${pending ? '' : '<button type="button" class="dt-btn ghost" id="btn-event-back">Quay lại</button>'}
      </div>
    </div>
  </div>`;
}
