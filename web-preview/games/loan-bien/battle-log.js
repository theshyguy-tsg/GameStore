/**
 * Nhật ký trận: dòng tin mới nhất ở góc bàn, và cả sổ nhật ký trong bảng kéo.
 * Máy chủ gửi `game.log` là danh sách { ts, text, by }, `by` là người đang có lượt lúc ghi.
 * Ở đây chọn hình cho từng việc, tô đậm tên người và gom theo từng lượt.
 */
import { esc } from '../../features/page-kit.js?v=20270119m';
import { Assets } from '../../assets-registry.js?v=20270119m';
import { gearNamed } from './status-icons.js?v=20270119m';

const LEAD = /^(\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u;
const SUIT = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
const TURN = /^Lượt của (.+?) \((.*)\)\.$/;
export const markIcon = (name) => Assets.url(`games/loan-bien/log/${name}.webp`);

/** Việc gì thì hình đó, xét từ trên xuống. Chữ của máy chủ ở server/src/gameEngine.js và server/src/rules/effects.js. */
const KINDS = [
  ['horn', /^Ván đấu bắt đầu/],
  ['coins', /💎|xúc xắc/],
  ['sink', /☠|bị đánh chìm|tự chìm|sắp chìm/],
  ['time', /⏱|Hết giờ/],
  ['duel', /⚔|thách .+ với/],
  ['kraken', /🐙|🦈|gọi .+ mọi tàu|gọi .+!$|dụ cá mập/],
  ['hurt', /mất \d+ máu|\(-\d+ máu\)|liều mất/],
  ['heal', /🍺|💊|🐋|hồi \d+ máu|\+\d+ máu|tự cứu|còn 1 máu/],
  ['dodge', /đã né|né được|đỡ \d+ đòn|lật trượt|dùng [^,:]+\.$|dùng .+ và rút/],
  ['coins', /💰|🏆|kho báu|nhận thưởng|bán \d+/],
  ['steal', /👻|giật|cướp|cuốn mất|lấy \d+ lá của|rút trộm|buộc .+ bỏ|đổi hết bài|kéo mất|thu gom|bỏ toàn bộ/],
  ['shot', /đánh .+ vào|để bắn|bắn trúng|bắn nhầm|phóng /],
  ['cards', /🔄|⚡|🧭|🪝|🎭|🪞|🍀|⚓|rút|vớt|chọn|chồng b/],
  ['cards', /mọi tàu khác bỏ/],
  ['storm', /^[^:]+: |đánh vào tàu|cập bến|mê tiếng hát/],
];
const NOTE = /\s*\((?:còn )?(-?\d+)\s*\/\s*(\d+)\)/;

export function readLog(item, names = []) {
  const text = item.text || '';
  const kind = KINDS.find(([, re]) => re.test(text))?.[0] || '';
  const plain = text.replace(LEAD, '').replace(/(spades|hearts|diamonds|clubs)\b/g, (s) => SUIT[s]).replace(/!\./g, '!').replace(' — ', ', ');
  const turn = plain.match(TURN);
  const left = turn ? null : plain.match(NOTE);
  const tone = kind === 'sink' || kind === 'hurt' || /thua/.test(plain) ? 'hurt' : ['heal', 'dodge'].includes(kind) && !/trượt/.test(plain) ? 'safe' : '';
  const say = left ? plain.replace(NOTE, '') : plain;
  const html = names.reduce((out, n) => out.split(esc(n)).join(`<b>${esc(n)}</b>`), esc(say));
  // Đặt, nhốt, nổ một lá có hình riêng thì dùng luôn hình đó để khớp với mặt bàn
  const gear = !['hurt', 'sink', 'heal', 'steal'].includes(kind) || /phát nổ/.test(plain) ? gearNamed(plain) : null;
  return { turn, tone, kind, plain, html, left: left ? `${left[1]}/${left[2]}` : '', pic: gear || (kind ? markIcon(kind) : '') };
}
const namesIn = (g) => [...new Set(g.players.map((p) => p.name))].filter(Boolean).sort((a, b) => b.length - a.length).filter((n, i, all) => !all.slice(0, i).some((x) => x.includes(n)));
const picture = (e) => (e.pic ? `<img src="${esc(e.pic)}" alt="" />` : '<i></i>');

export function renderNews(g) {
  const last = g.log?.at(-1);
  if (!last) return '';
  const e = readLog(last, namesIn(g));
  return `<p class="mt-news is-${e.tone || 'plain'}" data-key="news-${last.ts}-${last.text.length}" role="status">${picture(e)}<span>${e.html}${e.left ? ` (còn ${e.left})` : ''}</span></p>`;
}

/** Lượt mới nhất nằm trên, trong mỗi lượt đọc xuôi từ trên xuống. `who`: chỉ giữ việc có người này. */
export function renderLogTurns(g, { who = null, portraitOf }) {
  const names = namesIn(g);
  const count = {};
  const groups = [];
  for (const item of g.log || []) {
    const n = (count[item.ts] = (count[item.ts] || 0) + 1);
    const e = { ...readLog(item, names), key: `log-${item.ts}-${n}` };
    if (e.turn || !groups.length) groups.push({ key: e.key, turn: e.turn, by: e.turn ? g.players.find((p) => p.id === item.by) || g.players.find((p) => p.name === e.turn[1]) : null, rows: [] });
    if (!e.turn) groups.at(-1).rows.push(e);
  }
  const target = who && g.players.find((p) => p.id === who);
  const live = groups.at(-1);
  const shown = groups.map((t) => (target ? { ...t, rows: t.rows.filter((e) => e.plain.includes(target.name)) } : t)).filter((t) => !target || t.rows.length || t.by?.id === target.id);
  if (!shown.length) return `<p class="lt-none">${target ? `Chưa có việc nào của ${esc(target.name)} trong các lượt gần đây.` : 'Trận vừa bắt đầu, chưa có gì để ghi.'}</p>`;
  return shown.reverse().map((t) => `
    <section class="lt" data-key="turn-${t.key}">
      <header>${t.by ? `<img src="${esc(portraitOf(t.by))}" alt="" /><b>${esc(t.by.name)}</b>` : '<b>Mở màn</b>'}<small>${t.turn ? esc(t.turn[2]) : ''}</small>${live.key === t.key && !g.winner ? '<em>Đang diễn ra</em>' : ''}</header>
      ${t.rows.length ? `<ol>${t.rows.map((e) => `<li class="is-${e.tone || 'plain'}" data-key="${e.key}">${picture(e)}<span>${e.html}</span>${e.left ? `<small>còn ${e.left}</small>` : ''}</li>`).join('')}</ol>` : ''}
    </section>`).join('');
}
