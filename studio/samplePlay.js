/**
 * Dữ liệu cho khung xem trước Bàn chơi: một phòng mẫu do chính luật và máy chủ của game sinh ra.
 *
 * Chạy trong một tiến trình con mỗi lần cần, với cơ sở dữ liệu nằm trong bộ nhớ: luôn theo mã game mới nhất,
 * không đụng tới tài khoản hay phòng thật. Số ngẫu nhiên có hạt giống cố định nên cùng số người luôn ra cùng một ván.
 */
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const CREW = [
  ['Hải Âu', 'base_wild_willy'], ['Sóng Bạc', 'av_navigator_01'], ['Mắt Bão', 'av_pirate_01'], ['Cá Ngừ', 'base_doc_sid'],
  ['San Hô', 'av_admiral_01'], ['Gió Mùa', 'base_hawk_rose'], ['Neo Sắt', 'av_navy_01'], ['Sao Biển', 'base_ace_jack'],
];
export const SAMPLE_SIZES = [4, 5, 6, 7, 8];

/** Trả về chuỗi JSON { ok, account, games, catalog, ui, shop, scenes }. */
export function samplePlay(players) {
  const n = SAMPLE_SIZES.includes(players) ? players : 7;
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [SELF, String(n)], { env: { ...process.env, TUBAN_DB: ':memory:' }, maxBuffer: 32 * 1024 * 1024, timeout: 20_000, windowsHide: true }, (err, out, stderr) => {
      if (err) reject(new Error(`Không dựng được bàn mẫu: ${String(stderr || err.message).trim().split('\n').at(-1)}`));
      else resolve(out);
    });
  });
}

async function build(count) {
  const { loadCatalog } = await import('../server/src/dataLoader.js');
  const { loadGameModules } = await import('../server/src/gameRegistry.js');
  const { RoomManager } = await import('../server/src/roomManager.js');
  const { runBotStep } = await import('../server/src/botAI.js');
  const { hubStore } = await import('../server/src/db/hubStore.js');
  const { shopService } = await import('../server/src/shop/shopService.js');
  const { getContent } = await import('../server/src/content/hubContent.js');
  const { cssVarsOf } = await import('../server/src/content/hubSchema.js');

  const catalog = loadCatalog();
  const accounts = CREW.slice(0, count).map(([name, avatarId]) => {
    const { user } = hubStore.findOrCreateGuest(name).account;
    hubStore.updateProfile(user.id, { avatarId });
    return { user, name, avatarId };
  });

  /** Ngồi vào một bàn mới. Ai cũng có kết nối giả để bàn không coi là vắng. */
  function seat() {
    const rooms = new RoomManager(catalog);
    const crew = accounts.map(({ user, name, avatarId }) => ({
      id: user.id, who: { userId: user.id, name, avatarId }, last: null, userId: user.id, lastSeen: Date.now(), closed: false,
      sendJson(m) { if (m.type === 'room_state' || m.type === 'game_state') this.last = m; },
      ping() {}, terminate() {},
    }));
    crew.forEach((c) => rooms.registerClient(c));
    const [me, ...others] = crew;
    const { code } = rooms.createRoom(me, { ...me.who, enabledExpansions: count > 7 ? ['base', 'dodge_city'] : ['base'] });
    return { rooms, me, others, room: rooms.rooms.get(code) };
  }
  const shot = ({ rooms, room, me }) => { rooms.broadcast(room); return structuredClone(me.last); };

  /** Phòng chờ: còn trống một ghế, một người chưa sẵn sàng, một người đang rời tab. */
  function waiting() {
    const t = seat();
    t.others.slice(0, Math.max(2, count - 2)).forEach((c, i) => {
      t.rooms.joinRoom(c, t.room.code, c.who);
      if (i !== 1) t.rooms.toggleReady(c);
    });
    t.rooms.setAway(t.others[0], true);
    return shot(t);
  }

  /** Chơi bằng máy tới khi `until` đúng. Không đúng trong ván này thì trả về null để thử ván khác. */
  function play(until) {
    const t = seat();
    t.others.forEach((c) => { t.rooms.joinRoom(c, t.room.code, c.who); t.rooms.toggleReady(c); });
    const started = t.rooms.startGame(t.me);
    if (started.error) throw new Error(started.error);
    const opening = shot(t);
    for (const c of [t.me, ...t.others]) t.rooms.handleAction(c, { type: 'opening_ready' });
    const { engine } = t.room;
    for (let step = 0; step < 1500; step += 1) {
      if (until(engine, engine.players.find((p) => p.id === t.me.id))) return { ...t, opening };
      if (engine.phase === 'finished') return null;
      for (const p of engine.players) p.isBot = true;
      if (!runBotStep(engine) && engine.phase === 'play') engine.endTurn(engine.currentPlayer.id);
      for (const p of engine.players) p.isBot = false;
    }
    return null;
  }
  function find(until) {
    for (let game = 0; game < 400; game += 1) {
      const t = play(until);
      if (t) return t;
    }
    throw new Error('không tìm được ván mẫu phù hợp');
  }

  const busy = (e) => e.roundNumber >= 2 && e.players.every((p) => p.alive) && e.players.filter((p) => p.inPlay.length).length >= Math.ceil(count / 2);
  const turn = find((e, me) => busy(e) && e.phase === 'play' && e.currentPlayer.id === me.id && me.hand.length >= 4 && me.hp >= 2);
  turn.rooms.setAway(turn.others[1], true);
  const shotAt = find((e, me) => busy(e) && e.phase === 'awaiting_response' && e.pending?.targetId === me.id && e.pending.type === 'attack' && me.hand.length >= 3);
  const over = find((e) => e.phase === 'finished' && e.roundNumber >= 3);
  over.rooms._persistIfFinished(over.room);

  const account = hubStore.getAccount(accounts[0].user.id);
  return {
    ok: true,
    account: { ...account, settings: { ...account.settings, masterVolume: 0, sfxEnabled: false, uiSoundEnabled: false, bgmEnabled: false, hapticsEnabled: false } },
    games: loadGameModules(),
    catalog,
    ui: cssVarsOf('ui', getContent('ui')),
    shop: Object.fromEntries(shopService.listGames().map((g) => [g.gameId, { game: g, catalog: shopService.getCatalog(g.gameId) }])),
    scenes: { waiting: waiting(), opening: turn.opening, turn: shot(turn), response: shot(shotAt), over: shot(over) },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  let seed = 20261224;
  Math.random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const data = await build(Number(process.argv[2]) || 7);
  process.stdout.write(JSON.stringify(data), () => process.exit(0));
}
