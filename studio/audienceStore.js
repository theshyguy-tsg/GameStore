/**
 * Số liệu người dùng cho Studio: ai vào, vào giờ nào, chơi trò gì bao lâu, có quay lại không. Chỉ đọc.
 * Nguồn là bảng user_days và traffic_hours do game ghi (server/src/progression.js, traffic.js). Không trả email.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playLevel } from '../server/src/progression.js';
import { withDb } from './adminStore.js';

const GAMES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../games');
const DAY = 86_400_000;
const vnDay = (at) => new Date(new Date(at).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
const gameNames = () => new Map(fs.readdirSync(GAMES_DIR).flatMap((d) => {
  const file = path.join(GAMES_DIR, d, 'game.config.json');
  if (!fs.existsSync(file)) return [];
  const g = JSON.parse(fs.readFileSync(file, 'utf8'));
  return [[g.id, g.name]];
}));
const hasTable = (db, name) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));

export function getAudience({ days = 30 } = {}) {
  const span = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  const report = withDb((db) => {
    const rows = (table, where = '', ...args) => (hasTable(db, table) ? db.prepare(`SELECT data FROM ${table} ${where}`).all(...args).map((r) => JSON.parse(r.data)) : []);
    const now = Date.now();
    const list = Array.from({ length: span }, (_, i) => vnDay(now - (span - 1 - i) * DAY));
    const [first, today] = [list[0], list.at(-1)];
    const users = rows('users');
    const names = new Map(rows('profiles').map((p) => [p.userId, p.displayName]));
    const all = rows('user_days', 'ORDER BY day');
    const inRange = all.filter((d) => d.day >= first);
    const titles = gameNames();
    const since = all[0]?.day || null;
    const measured = list.filter((d) => since && d >= since).length;

    const byDay = Map.groupBy(inRange, (d) => d.day);
    const newBy = Map.groupBy(users, (u) => vnDay(u.createdAt));
    const playedIn = (d) => Object.values(d.games).reduce((n, g) => n + g.seconds, 0);
    const activeSince = (n) => new Set(all.filter((d) => d.day > vnDay(now - n * DAY)).map((d) => d.userId)).size;

    const peaks = rows('traffic_hours', 'WHERE hour >= ?', first);
    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      average: measured ? inRange.filter((d) => d.hours.includes(h)).length / measured : 0,
      peak: Math.max(0, ...peaks.filter((p) => Number(p.hour.slice(11)) === h).map((p) => p.users)),
    }));

    const games = new Map();
    const people = new Map();
    for (const d of inRange) {
      for (const [gameId, g] of Object.entries(d.games)) {
        const t = games.get(gameId) || { gameId, name: titles.get(gameId) || gameId, seconds: 0, matches: 0, players: new Set() };
        t.seconds += g.seconds;
        t.matches += g.matches;
        t.players.add(d.userId);
        games.set(gameId, t);
      }
      const p = people.get(d.userId) || { seconds: 0, online: 0, days: 0, matches: 0 };
      p.seconds += playedIn(d);
      p.online += d.online;
      p.days += 1;
      p.matches += Object.values(d.games).reduce((n, g) => n + g.matches, 0);
      people.set(d.userId, p);
    }

    /** Trong số người mở tài khoản đủ `n` ngày trước, bao nhiêu người có mặt đúng ngày thứ `n`. */
    const seen = new Set(all.map((d) => `${d.userId}|${d.day}`));
    const backAfter = (n) => {
      const cohort = users.filter((u) => { const d = vnDay(u.createdAt); return since && d >= since && d >= first && d <= vnDay(now - n * DAY); });
      return { of: cohort.length, back: cohort.filter((u) => seen.has(`${u.id}|${vnDay(Date.parse(u.createdAt) + n * DAY)}`)).length };
    };

    const google = users.filter((u) => u.authProvider === 'google');
    return {
      days: span, since, today,
      accounts: { google: google.length, verified: google.filter((u) => u.verifiedAt).length, guest: users.length - google.length },
      active: { today: byDay.get(today)?.length || 0, week: activeSince(7), month: activeSince(30) },
      totals: { seconds: Math.round(inRange.reduce((n, d) => n + playedIn(d), 0)), matches: [...games.values()].reduce((n, g) => n + g.matches, 0), created: users.filter((u) => vnDay(u.createdAt) >= first).length },
      retention: { day1: backAfter(1), day7: backAfter(7) },
      series: list.map((day) => {
        const d = byDay.get(day) || [];
        return { day, google: d.filter((x) => !x.guest).length, guest: d.filter((x) => x.guest).length, created: newBy.get(day)?.length || 0, seconds: Math.round(d.reduce((n, x) => n + playedIn(x), 0)) };
      }),
      hours,
      games: [...games.values()].map((g) => ({ ...g, seconds: Math.round(g.seconds), players: g.players.size })).sort((a, b) => b.seconds - a.seconds),
      top: users.filter((u) => people.has(u.id)).map((u) => {
        const levels = Object.entries(u.play || {}).map(([id, s]) => ({ name: titles.get(id) || id, seconds: Math.round(s), level: playLevel(s).level })).sort((a, b) => b.seconds - a.seconds);
        return { name: names.get(u.id) || u.username, username: u.username, guest: u.authProvider !== 'google', ...people.get(u.id), seconds: Math.round(people.get(u.id).seconds), total: levels.reduce((n, l) => n + l.seconds, 0), levels };
      }).sort((a, b) => b.seconds - a.seconds || b.online - a.online).slice(0, 20),
    };
  });
  return report ? { report } : { empty: true };
}
