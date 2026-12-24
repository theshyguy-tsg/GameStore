/**
 * API bản nháp và duyệt của Studio 8081: lá bài, âm thanh, màu và ảnh bàn chơi Loạn Biển.
 * studio/server.js gọi handleDesign() trước, trả về true nghĩa là đã xử lý xong.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  approve, deleteSoundFile, discardDraft, draftArtFile, draftImageFile, getCatalog, getDesign, saveDraftArt, saveDraftColor,
  saveDraftImage, saveDraftLayout, saveDraftSound, saveDraftText, saveSoundFile, soundFile, writeAtomic,
} from './designStore.js';
import { samplePlay } from './samplePlay.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REVIEWS_FILE = path.join(HERE, 'specs', 'asset_reviews.json');
const GAME_PORT = Number(process.env.GAME_PORT || 8080);

function readReviews() {
  try {
    return JSON.parse(fs.readFileSync(REVIEWS_FILE, 'utf8')).reviews || {};
  } catch {
    return {};
  }
}

/** Đánh dấu "Cần sửa" kèm ghi chú, hoặc bỏ đánh dấu (status = reset). */
function saveReview({ filename, status, note }) {
  if (!/^(card|captain|role)_[a-z0-9_]{1,60}\.webp$/.test(filename || '')) throw new Error('Không có lá này trong bộ.');
  if (!['rejected', 'reset'].includes(status)) throw new Error('Trạng thái không hợp lệ.');
  const reviews = readReviews();
  if (status === 'reset') delete reviews[filename];
  else reviews[filename] = { status, note: String(note || '').trim().slice(0, 300), updatedAt: new Date().toISOString() };
  writeAtomic(REVIEWS_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), reviews }, null, 2));
  return { reviews };
}

const ACTIONS = {
  draft: (b) => saveDraftText(b.kind, b.id, b.fields),
  'draft-layout': (b) => saveDraftLayout(b.layout),
  art: (b) => saveDraftArt(b.kind, b.id, b.dataUrl),
  sound: (b) => saveDraftSound(b.key, b.entry),
  'sound-file': (b) => ({ file: saveSoundFile(b.name, b.dataUrl) }),
  'delete-sound-file': (b) => deleteSoundFile(b.file),
  color: (b) => saveDraftColor(b.family, b.hex),
  image: (b) => saveDraftImage(b.slot, b.dataUrl),
  discard: (b) => discardDraft(b),
  approve: (b) => ({ revision: approve(b) }),
};

/** File nháp mà trình duyệt cần xem hoặc nghe trước khi duyệt. */
const DRAFT_FILES = { '/draft-art/': draftArtFile, '/studio-audio/': soundFile };
const GAME_ART = '/assets/games/loan-bien/';
const TYPE = { '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };

export async function handleDesign(req, res, { pathname, searchParams }, { readBodyJson, serveStaticFile, webDir }) {
  // Đường dẫn cũ của Card Studio, nay là một khu trong Studio
  if (['/card-studio', '/card-studio/', '/card-review.html'].includes(pathname)) {
    const card = searchParams.get('card');
    res.writeHead(302, { Location: `/#/loan-bien/la-bai${/^[a-z0-9_]+$/.test(card || '') ? `/${card}` : ''}` });
    res.end();
    return true;
  }
  // File thật của game, để khung xem trước dùng đúng code và CSS đang chạy
  if (pathname.startsWith('/game/')) return serveStaticFile(res, webDir, pathname.slice('/game/'.length));

  if (pathname.startsWith(GAME_ART)) {
    const file = draftImageFile(pathname.slice(GAME_ART.length), searchParams.get('r'));
    if (!file) return false; // không phải ảnh nháp: studio/server.js đưa ảnh trong kho
    res.setHeader('Content-Type', TYPE[path.extname(file)]);
    res.end(fs.readFileSync(file));
    return true;
  }

  const prefix = Object.keys(DRAFT_FILES).find((p) => pathname.startsWith(p));
  if (prefix) {
    const file = DRAFT_FILES[prefix](pathname);
    if (!file) return false;
    res.setHeader('Content-Type', TYPE[path.extname(file)]);
    res.end(fs.readFileSync(file));
    return true;
  }

  if (pathname !== '/api/design' && !pathname.startsWith('/api/design/')) return false;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (pathname === '/api/design/sample-play' && req.method === 'GET') {
      res.end(await samplePlay(Number(searchParams.get('players'))));
      return true;
    }
    let out;
    if (pathname === '/api/design' && req.method === 'GET') {
      out = { gamePort: GAME_PORT, reviews: readReviews(), ...getCatalog(), ...getDesign() };
    } else if (pathname === '/api/design/review' && req.method === 'POST') {
      out = saveReview(await readBodyJson(req));
    } else {
      const name = pathname.slice('/api/design/'.length);
      if (req.method !== 'POST' || !Object.hasOwn(ACTIONS, name)) throw new Error('Không có thao tác này.');
      const extra = ACTIONS[name](await readBodyJson(req));
      out = { ...getDesign(), ...extra };
    }
    res.end(JSON.stringify({ ok: true, ...out }));
  } catch (e) {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, error: e.message }));
  }
  return true;
}
