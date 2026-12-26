/**
 * Loạn Biển — Các khối hiển thị của bàn chơi: ghế quanh bàn, dòng hướng dẫn, lúc bị loại, màn kết thúc.
 * Chỉ nhận dữ liệu và trả về HTML, không giữ trạng thái. Kiểu dáng: themes/games/loan-bien/arena.css
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { luckOf } from './luck.js?v=20270131w';
import { captainName, cardName, roleName, roleShortName } from './card/card-content.js?v=20270131w';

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

/** Tên thuyền trưởng ở ghế xếp hai tầng: tên gọi nhỏ ở trên, biệt danh to ở dưới ("Bart" / "Vỏ Sắt"), nên tên nào cũng vừa khung. */
function captainPlate(name) {
  const [first, ...rest] = String(name || 'Ẩn').split(' '); const nick = rest.join(' ');
  return `<span class="cap-name ${nick ? 'is-two' : ''} ${nick.length > 9 ? 'is-long' : ''}">${nick ? `<small>${esc(first)}</small>` : ''}${esc(nick || first)}</span>`;
}

export function renderSeat(p, { x, y, artSrc, avatar = null, status = null, presence = null, idle = false, seatStyle = '', hpOn = null, self = null, statusIcon, byWeight, Assets }) {
  const isMarshal = p.role === 'marshal';
  // Đô Đốc công khai nên ai cũng thấy. Vai của chính mình thì tùy Cài đặt: `self.secret` là đang úp (role-peek.js)
  const showRole = (isMarshal && p.alive) || (Boolean(self) && !(self.secret && p.alive)) || (!p.alive && p.role !== 'hidden');
  const aiming = status?.kind === 'target' || status?.kind === 'blocked';
  const over = self && p.hand.length > self.handLimit;
  const jailed = p.alive && p.inPlay.some((c) => c.id === 'stockade');
  const cls = ['cap-seat', isMarshal && 'is-marshal', jailed && 'is-jailed', x > 50.5 && 'is-right', self && 'is-me', status && `is-${status.kind}`, status?.kind === 'target' && 'targetable', !p.alive && 'is-dead', idle && 'is-idle'].filter(Boolean).join(' ');
  const gone = p.alive && !self ? linkLabel(presence || {}) : '';
  return `
    <div class="${cls}${gone ? ' is-gone' : ''}" data-seat="${esc(p.id)}" data-voice-id="${esc(p.id)}" ${hpOn ? `data-hp-on="${esc(hpOn)}"` : ''} role="button" tabindex="0" style="left:${x}%;top:${y}%" aria-label="${esc(`${p.name}, ${p.character?.name || 'thuyền trưởng'}, ${p.hp}/${p.maxHp} máu, ${p.handCount} lá${jailed ? ', đang bị nhốt' : ''}`)}">
      <span class="cap-stats">
        <span class="cap-chip is-hand ${over ? 'is-over' : ''}">${ICON_HAND}<b>${self ? `${p.hand.length}/${self.handLimit}` : p.handCount}</b></span>
        <span class="cap-chip is-range">${ICON_RANGE}<b>${p.range}</b></span>
      </span>
      <div class="cap-plate portrait ${seatStyle ? 'has-skin' : ''}" style="${esc(seatStyle)}">
        <div class="cap-art">
          <img src="${esc(artSrc)}" alt="" />
          ${p.alive ? '' : '<span class="cap-sunk">ĐÃ CHÌM</span>'}
          ${gone ? `<span class="cap-gone is-${presence.link}">${presence.link === 'lost' ? NO_SIGNAL : `<img src="${Assets.icon('moon')}" alt="" />`}<b>${gone}</b></span>` : ''}
        </div>
        ${jailed ? '<i class="cap-bars" aria-hidden="true"></i>' : ''}
        ${showRole ? `<span class="cap-role is-${ROLE_TEAM[p.role]}">${isMarshal ? '<i class="cap-crest" aria-hidden="true"></i>' : ''}${esc(roleName(p.role))}</span>` : ''}
        ${status && !aiming ? `<b class="cap-name cap-status ${status.text.length > 8 ? 'is-long' : ''}">${esc(status.text)}</b>` : captainPlate(p.character?.name)}
        ${avatar ? `<span class="cap-av ${avatar.cls}"><img data-seat-av class="${avatar.isPixel ? 'is-pixel' : ''}" src="${esc(avatar.src)}" alt="" /></span>` : ''}
      </div>
      <span class="cap-head">
        ${aiming ? '' : `<span class="cap-player"><span class="cap-nick">${self ? 'Bạn' : esc(p.name)}</span>${vipTag(p.id, { small: true })}</span>`}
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
    switch (pend.type) {
      case 'luck': return { tone: 'warn', title: `${pend.source}: ${luckOf(pend.luckCard).ask}`, sub: luckOf(pend.luckCard).why };
      case 'attack': return { tone: 'danger', title: `${attacker} bắn bạn!`, sub: pend.dodgesNeeded > 1 ? `Cần ${pend.dodgesNeeded} lá ${dodge} để né hết, hoặc chịu mất 1 máu.` : answer(dodge, 'né') };
      case 'aoe_dodge': return { tone: 'danger', title: `${attacker} nã pháo cả bàn!`, sub: answer(dodge, 'né') };
      case 'aoe_quickdraw': return { tone: 'danger', title: `${cardName('stampede').replace(/!$/, '')} tấn công bạn!`, sub: answer(shot, 'đẩy lùi') };
      case 'duel': return { tone: 'danger', title: `${attacker} ra ${cardName('duel')} với bạn!`, sub: answer(shot, 'đáp trả') };
      case 'save_death': return { tone: 'danger', title: 'Tàu của bạn sắp chìm!', sub: `Cần hồi ${pend.needed || 1} máu ngay để sống sót.` };
      case 'trading_post': return { tone: 'turn', title: `${cardName('trading_post')}: chọn 1 lá`, sub: 'Chạm một lá để xem, rồi bấm Lấy lá này.' };
      case 'draw_start': return { tone: 'turn', title: `${captainName(pend.skill)}: rút ${pend.n} lá`, sub: me.character.abilityVi };
      case 'claim': return { tone: 'turn', title: pend.kind === 'draw' ? `${pend.skill ? captainName(pend.skill) : 'Phần thưởng'}: rút ${pend.n} lá` : captainName(pend.skill), sub: pend.label };
      case 'draw_carl': return { tone: 'turn', title: captainName('base_sharp_carl'), sub: 'Chọn 1 lá trả lên đỉnh chồng bài.' };
      case 'draw_pedro': return { tone: 'turn', title: captainName('base_vulture_pedro'), sub: 'Chọn rút từ chồng bỏ hay chồng bài.' };
      case 'draw_jesse': return { tone: 'turn', title: captainName('base_pickpocket_jesse'), sub: 'Chọn nơi rút lá đầu tiên.' };
      case 'draw_pat': return { tone: 'turn', title: captainName('dc_scout_pat'), sub: 'Chọn lấy một lá trước mặt tàu khác hoặc rút 2 lá.' };
      case 'copy_captain': return { tone: 'turn', title: captainName('dc_mirror_vera'), sub: 'Chọn thuyền trưởng để sao chép kỹ năng.' };
      default: return { tone: 'danger', title: 'Đến lượt bạn phản hồi', sub: '' };
    }
  }
  if (isMyTurn) {
    const c = it.card;
    if (!c) return { tone: 'turn', title: 'Lượt của bạn', sub: 'Kéo lá viền vàng lên bàn, hoặc chạm để xem rồi đánh.' };
    if (it.reason) return { tone: 'warn', title: tidy(`${c.nameVi}: chưa dùng được`), sub: it.reason };
    if (left > 0) return { tone: 'turn', title: tidy(`${c.nameVi}: chọn ${left} lá bỏ kèm`), sub: tidy(c.descriptionVi) };
    return { tone: 'turn', title: it.targets ? tidy(`${c.nameVi}: chọn tàu muốn nhắm`) : `Đánh ${c.nameVi.replace(/!$/, '')}?`, sub: tidy(c.descriptionVi) };
  }
  if (g.phase === 'awaiting_response' && pend) {
    const target = nameOf(pend.targetId);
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
      claim: `${target} đang lấy bài`,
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

/** Thời tiết và thủy quái (neo góc trên trái bàn, không che ghế người chơi). Chạm để mở bảng giải thích giữa bàn. */
export function renderEnvChips(g) {
  const groups = [];
  if (g.activeEvent || g.nextEvent) {
    const cur = g.activeEvent;
    const nxt = g.nextEvent;
    groups.push(`
      <div class="env-group is-weather">
        <button type="button" class="env-chip is-weather${cur ? '' : ' is-idle'}" data-env="weather" title="${esc(cur ? `${cur.nameVi}: ${cur.descriptionVi}` : 'Chưa lật thời tiết — bắt đầu từ vòng 2')}">
          <img class="env-ico" src="/assets/games/loan-bien/log/storm.webp" alt="" aria-hidden="true" />
          <span class="env-copy">
            <small>Thời tiết</small>
            <b>${esc(cur ? cur.nameVi : 'Chưa lật (vòng 2)')}</b>
          </span>
        </button>
        ${nxt ? `<button type="button" class="env-chip is-next is-weather" data-env="next-weather" title="Kế tiếp: ${esc(nxt.nameVi)} — ${esc(nxt.descriptionVi || '')}"><small>Tiếp:</small><b>${esc(nxt.nameVi)}</b></button>` : ''}
      </div>`);
  }
  if (g.activeMonster || g.nextMonster) {
    const cur = g.activeMonster;
    const nxt = g.nextMonster;
    groups.push(`
      <div class="env-group is-monster">
        <button type="button" class="env-chip is-monster${cur ? '' : ' is-idle'}" data-env="monster" title="${esc(cur ? `${cur.nameVi}: ${cur.descriptionVi}` : 'Chưa xuất hiện thủy quái — bắt đầu từ vòng 2')}">
          <img class="env-ico" src="/assets/games/loan-bien/log/kraken.webp" alt="" aria-hidden="true" />
          <span class="env-copy">
            <small>Thủy quái</small>
            <b>${esc(cur ? cur.nameVi : 'Chưa lật (vòng 2)')}</b>
          </span>
        </button>
        ${nxt ? `<button type="button" class="env-chip is-next is-monster" data-env="next-monster" title="Kế tiếp: ${esc(nxt.nameVi)} — ${esc(nxt.descriptionVi || '')}"><small>Tiếp:</small><b>${esc(nxt.nameVi)}</b></button>` : ''}
      </div>`);
  }
  return groups.join('');
}

/** Bảng giải thích Thời tiết / Thủy quái nổi rõ giữa bàn cho mọi người cùng biết (hiện tại + lá tiếp theo). */
export function renderWeatherBanner(g, banner) {
  if (!banner) return '';
  const hasWeather = Boolean(g.activeEvent || g.nextEvent);
  const hasMonster = Boolean(g.activeMonster || g.nextMonster);
  if (!hasWeather && !hasMonster) return '';
  const sections = [];
  const buildSection = ({ kind, label, cur, nxt, remaining, isFocused }) => {
    const badge = cur?.final ? 'Lá cuối · Ở lại hết trận' : `Vòng ${g.roundNumber || 1}`;
    const nxtMeta = nxt?.final ? 'Lá cuối cùng trong chồng' : remaining > 0 ? `Còn ${remaining} lá trong chồng` : '';
    return `
      <div class="wb-section is-${kind}${isFocused ? ' is-focused' : ''}">
        <div class="wb-current">
          <span class="wb-tag">${esc(label)} · ${esc(badge)}</span>
          <b class="wb-title">${esc(cur ? cur.nameVi : 'Chưa lật lá đầu tiên')}</b>
          <p class="wb-desc">${esc(cur ? cur.descriptionVi : 'Lá đầu tiên sẽ tự lật vào đầu lượt Đô Đốc ở vòng 2. Mọi người đều biết trước lá tiếp theo ở bên dưới.')}</p>
        </div>
        <div class="wb-next">
          <span class="wb-next-tag">TIẾP THEO${nxtMeta ? ` · ${esc(nxtMeta)}` : ''}</span>
          ${nxt ? `<b>${esc(nxt.nameVi)}</b><p>${esc(nxt.descriptionVi || '')}</p>` : '<p class="wb-none">Không còn lá tiếp theo — lá hiện tại giữ hiệu lực tới hết trận.</p>'}
        </div>
      </div>`;
  };
  if (hasWeather) {
    sections.push(buildSection({
      kind: 'weather',
      label: 'THỜI TIẾT HIỆN TẠI',
      cur: g.activeEvent,
      nxt: g.nextEvent,
      remaining: Number(g.eventRemaining ?? 0),
      isFocused: banner.focus === 'weather' || banner.focus === 'next-weather',
    }));
  }
  if (hasMonster) {
    sections.push(buildSection({
      kind: 'monster',
      label: 'THỦY QUÁI HIỆN TẠI',
      cur: g.activeMonster,
      nxt: g.nextMonster,
      remaining: Number(g.monsterRemaining ?? 0),
      isFocused: banner.focus === 'monster' || banner.focus === 'next-monster',
    }));
  }
  const pinned = Boolean(banner.pinned);
  const remainMs = Math.max(0, (banner.ms || 7500) - (Date.now() - (banner.at || Date.now())));
  return `
    <div class="weather-banner-wrap${pinned ? ' is-pinned' : ''}" id="lb-weather-banner-wrap" data-key="weather-banner-${esc(banner.id)}">
      <div class="weather-banner" role="dialog" aria-modal="${pinned ? 'true' : 'false'}" aria-label="Thông báo thời tiết giữa bàn">
        <div class="wb-head">
          <span>${esc(banner.heading || 'Thông báo hải trình')}</span>
          <button type="button" class="wb-close" id="btn-weather-banner-close" aria-label="Đóng thông báo">×</button>
        </div>
        <div class="wb-body">${sections.join('')}</div>
        ${pinned ? '<div class="wb-foot"><button type="button" class="dt-btn ghost" id="btn-weather-banner-ok">Đã rõ</button></div>' : `<div class="wb-progress"><i style="animation-duration:${Math.max(1200, remainMs)}ms"></i></div>`}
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
  const humansLeft = g.players.some((p) => p.alive && !p.isBot);
  return `
    <div class="sunk">
      <div class="sunk-crest">
        <span class="sunk-porthole"><img src="${esc(portrait)}" alt="" /></span>
        <img class="sunk-emblem" src="/assets/games/loan-bien/log/sink.webp" alt="" aria-hidden="true" />
      </div>
      <div class="sunk-text">
        <h3 class="sunk-title">Tàu của bạn đã chìm</h3>
        <p class="sunk-sub"><b class="sunk-role is-${ROLE_TEAM[me.role]}">${esc(roleName(me.role))}</b><span>${canStillWin ? 'Phe bạn vẫn còn cơ hội chiến thắng.' : 'Trận này bạn không thể thắng nữa.'}</span></p>
        <small class="sunk-hint">${humansLeft ? 'Ở lại theo dõi tới hết trận để nhận thưởng.' : 'Chỉ còn máy đánh với nhau (nhanh gấp đôi). Ở lại tới hết trận để nhận thưởng.'}</small>
      </div>
      <button type="button" class="pg-btn is-danger sunk-leave-btn" id="btn-leave-room">Rời trận, bỏ thưởng</button>
    </div>`;
}
