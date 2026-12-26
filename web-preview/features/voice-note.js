/**
 * Ghi âm trong tin nhắn riêng: bấm micro để ghi, bấm Gửi là đi, thùng rác là bỏ. Nghe lại ngay trong bong bóng, bấm vào sóng để tua.
 * Tiếng được nén ngay trên máy người gửi (Opus một kênh 16 kbps, khoảng 120 KB cho một phút) rồi mới tải lên. Hình sóng là 36 con số gửi kèm tin,
 * nên mở khung chat không phải tải tiếng về; chỉ khi bấm nghe mới tải, một lần rồi giữ trên máy. Phía máy chủ: server/src/storage/voiceNotes.js.
 */
import { attrs, delegate, esc } from './page-kit.js?v=20270131w';

const MAX = 60; // giây
const BARS = 36;
const FORMATS = [['audio/webm;codecs=opus', 16_000], ['audio/ogg;codecs=opus', 16_000], ['audio/mp4;codecs=mp4a.40.2', 24_000], ['audio/mp4', 24_000]];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const format = () => FORMATS.find(([type]) => window.MediaRecorder?.isTypeSupported?.(type));

export function createVoiceNotes({ token, openMic, micError, notify, render, onSent }) {
  let rec = null; // lần ghi đang chạy: { peer, media, stream, ctx, levels, start, timer, phase }
  const play = { id: null, audio: null, loading: false };
  const sounds = new Map(); // mã đoạn -> địa chỉ trên máy
  const expired = new Set();

  /* ---------- Ghi ---------- */
  const seconds = () => (rec.end || performance.now()) / 1000 - rec.start / 1000;
  function release(r) {
    clearInterval(r.timer);
    r.stream?.getTracks().forEach((t) => t.stop());
    r.ctx?.close().catch(() => {});
  }
  function cancel() {
    if (!rec) return;
    const r = rec;
    rec = null;
    if (r.media?.state === 'recording') { r.media.onstop = null; r.media.stop(); }
    release(r);
    render();
  }

  async function start(peer) {
    if (rec) return;
    stopSound();
    const kind = format();
    if (!kind) return notify('Trình duyệt này chưa ghi âm được. Hãy cập nhật trình duyệt nhé.');
    const mine = rec = { peer, phase: 'opening', levels: [], start: performance.now() };
    render();
    let stream;
    try { stream = await openMic(); } catch (err) {
      if (rec === mine) { rec = null; render(); }
      return notify(micError(err));
    }
    if (rec !== mine) return void stream.getTracks().forEach((t) => t.stop()); // bấm bỏ trong lúc chờ cho phép mic
    const ctx = new AudioContext();
    const meter = ctx.createAnalyser();
    meter.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(meter);
    const media = new MediaRecorder(stream, { mimeType: kind[0], audioBitsPerSecond: kind[1] });
    const parts = [];
    media.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    media.start();
    const buf = new Float32Array(meter.fftSize);
    let lost = 0;
    Object.assign(mine, { stream, ctx, media, parts, start: performance.now(), phase: 'on' });
    stream.getAudioTracks()[0].addEventListener('ended', () => hold(mine)); // rút tai nghe giữa chừng: giữ phần đã ghi
    mine.timer = setInterval(() => {
      const box = document.querySelector('.vn-rec');
      lost = box ? 0 : lost + 1;
      if (lost > 8) return cancel(); // đã rời khung chat này thì thả mic
      meter.getFloatTimeDomainData(buf);
      mine.levels.push(Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length));
      paintRec(box);
      if (seconds() >= MAX) hold(mine);
    }, 80);
    render();
  }
  /** Dừng ghi nhưng chưa gửi: hết một phút hoặc mic bị rút. */
  function hold(r) {
    if (rec !== r || r.phase !== 'on') return;
    r.end = performance.now();
    r.phase = 'held';
    r.done = new Promise((ok) => { r.media.onstop = ok; });
    if (r.media.state === 'recording') r.media.stop();
    release(r);
    render();
  }
  /** Gộp mọi mức âm đã đo thành 36 cột, mỗi cột một chữ số 0 tới f. */
  function shape(levels) {
    const peaks = Array.from({ length: BARS }, (_, i) => {
      const part = levels.slice(Math.floor((i * levels.length) / BARS), Math.max(Math.floor(((i + 1) * levels.length) / BARS), Math.floor((i * levels.length) / BARS) + 1));
      return Math.max(0, ...part);
    });
    const top = Math.max(0.02, ...peaks);
    return peaks.map((p) => Math.round(Math.sqrt(p / top) * 15).toString(16)).join('');
  }
  async function send() {
    const r = rec;
    if (!r || !['on', 'held'].includes(r.phase)) return;
    hold(r);
    const secs = Math.min(MAX, Math.round(seconds()));
    if (seconds() < 0.8) { notify('Đoạn ghi quá ngắn.'); return cancel(); }
    r.phase = 'sending';
    render();
    await Promise.race([r.done, new Promise((ok) => setTimeout(ok, 1500))]);
    const blob = new Blob(r.parts, { type: r.media.mimeType });
    const query = new URLSearchParams({ to: r.peer, secs: Math.max(1, secs), wave: shape(r.levels) });
    const res = await fetch(`/api/dm/voice?${query}`, { method: 'POST', body: blob, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': blob.type.split(';')[0] || 'audio/webm' } }).then((x) => x.json()).catch(() => ({}));
    if (rec !== r) return;
    if (!res.message) { r.phase = 'held'; notify(res.error || 'Chưa gửi được, bấm Gửi để thử lại.'); return render(); }
    sounds.set(res.message.note, URL.createObjectURL(blob)); // nghe lại tin của mình thì khỏi tải về
    rec = null;
    onSent(r.peer, res.message);
  }

  /* ---------- Nghe ---------- */
  function paintPlay() {
    document.querySelectorAll('.vn').forEach((el) => {
      const on = el.dataset.id === play.id;
      const a = on && !play.loading ? play.audio : null;
      const total = Number(el.dataset.secs);
      const at = a ? Math.min(1, a.currentTime / total) : 0;
      el.classList.toggle('is-on', Boolean(a && !a.paused));
      el.classList.toggle('is-busy', on && play.loading);
      el.style.setProperty('--p', at);
      el.querySelector('em').textContent = clock(a ? Math.min(total, a.currentTime) : total);
      el.querySelector('button').setAttribute('aria-label', a && !a.paused ? 'Tạm dừng' : 'Nghe đoạn ghi âm');
    });
  }
  function stopSound() {
    play.audio?.pause();
    Object.assign(play, { id: null, audio: null, loading: false });
    paintPlay();
  }
  async function listen(id, from = null) {
    if (play.id === id && play.audio) {
      if (from !== null) play.audio.currentTime = from;
      if (from === null && !play.audio.paused) play.audio.pause(); else play.audio.play().catch(() => {});
      return;
    }
    stopSound();
    const audio = new Audio();
    Object.assign(play, { id, audio, loading: true });
    paintPlay();
    if (!sounds.has(id)) {
      const res = await fetch(`/api/dm/voice/${id}`, { headers: { Authorization: `Bearer ${token()}` } }).catch(() => null);
      if (res?.ok) sounds.set(id, URL.createObjectURL(await res.blob()));
      else {
        if (res?.status === 410) { expired.add(id); render(); }
        if (play.id === id) stopSound();
        return notify(res ? (await res.json().catch(() => ({}))).error || 'Chưa tải được đoạn này.' : 'Mất mạng, chưa tải được đoạn này.');
      }
    }
    if (play.audio !== audio) return;
    audio.src = sounds.get(id);
    play.loading = false;
    const beat = () => { if (play.audio !== audio) return; paintPlay(); if (!audio.paused) requestAnimationFrame(beat); };
    audio.onplay = beat;
    audio.onpause = paintPlay;
    audio.onended = () => { if (play.audio === audio) stopSound(); };
    audio.onerror = () => { if (play.audio === audio) { stopSound(); notify('Máy này chưa nghe được đoạn ghi âm đó. Hãy cập nhật trình duyệt nhé.'); } };
    if (from !== null) audio.currentTime = from;
    audio.play().catch(() => {});
  }

  delegate('vn', {
    start: (el) => start(el.dataset.id),
    cancel,
    send,
    play: (el) => listen(el.closest('.vn').dataset.id),
    seek: (el, e) => {
      const box = el.closest('.vn');
      const r = el.getBoundingClientRect();
      listen(box.dataset.id, Math.max(0, Math.min(0.98, (e.clientX - r.left) / r.width)) * Number(box.dataset.secs));
    },
  });

  /* ---------- Vẽ ---------- */
  function paintRec(box) {
    if (!box || !rec) return;
    box.querySelector('time').textContent = clock(Math.min(MAX, seconds()));
    const last = rec.levels.slice(-BARS);
    box.querySelectorAll('.vn-live i').forEach((bar, i) => { bar.style.setProperty('--h', Math.min(1, Math.sqrt((last[i - BARS + last.length] || 0) * 6))); });
    box.style.setProperty('--p', Math.min(1, seconds() / MAX));
  }
  const bars = (heights) => heights.map((h, i) => `<i style="--h:${h};--i:${i / BARS}"></i>`).join('');

  return {
    supported: Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia),
    stop: () => { cancel(); stopSound(); },
    /** Nút micro ở ô gõ. */
    button: (peer) => `<button type="button" class="tk-mic" ${attrs({ 'data-vn': 'start', 'data-id': peer })} aria-label="Ghi âm"><img src="/assets/platform/icons/mic_on.png" alt="" /></button>`,
    /** Khay ghi thay chỗ ô gõ khi đang ghi cho người này. */
    panel(peer) {
      if (rec?.peer !== peer) return '';
      const { phase } = rec;
      const say = { opening: 'Đang mở micro…', on: '', held: seconds() >= MAX ? 'Đã đủ một phút' : 'Đã dừng ghi', sending: 'Đang gửi…' }[phase];
      const last = rec.levels.slice(-BARS);
      return `<div class="vn-rec is-${phase}" style="--p:${phase === 'opening' ? 0 : Math.min(1, seconds() / MAX)}" role="group" aria-label="Đang ghi âm">
        <button type="button" class="vn-bin" data-vn="cancel" aria-label="Bỏ đoạn này"></button>
        <span class="vn-live"><b aria-hidden="true"></b><time>${clock(phase === 'opening' ? 0 : Math.min(MAX, seconds()))}</time><span>${bars(Array.from({ length: BARS }, (_, i) => Math.min(1, Math.sqrt((last[i - BARS + last.length] || 0) * 6)).toFixed(2)))}</span>${say ? `<small>${say}</small>` : ''}</span>
        <button type="button" class="tk-send" data-vn="send" ${['on', 'held'].includes(phase) ? '' : 'disabled'}>Gửi</button>
      </div>`;
    },
    /** Đoạn ghi âm trong bong bóng tin. */
    bubble({ note, secs, wave }) {
      if (expired.has(note)) return `<span class="vn is-gone" data-id="" data-secs="${Number(secs)}"><small>Đoạn ghi âm đã hết hạn</small></span>`;
      const heights = [...String(wave || '').replace(/[^0-9a-f]/g, '').padEnd(BARS, '3').slice(0, BARS)].map((c) => (parseInt(c, 16) / 15).toFixed(2));
      const on = play.id === note && play.audio && !play.loading;
      return `<span class="vn ${on && !play.audio.paused ? 'is-on' : ''}" style="--p:${on ? Math.min(1, play.audio.currentTime / secs) : 0}" data-id="${esc(note)}" data-secs="${Number(secs)}">
        <button type="button" data-vn="play" aria-label="Nghe đoạn ghi âm"></button><span class="vn-bars" data-vn="seek">${bars(heights)}</span><em>${clock(on ? play.audio.currentTime : secs)}</em></span>`;
    },
  };
}
