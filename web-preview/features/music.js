/**
 * Nhạc nền Tụ Bàn: một bài lặp mãi, gồm hai lớp chạy cùng nhịp.
 * Lớp sảnh luôn phát. Vào trận thì lớp trận to dần lên trên, hết trận lại lặng đi, nhạc không ngắt.
 * Trình duyệt chỉ cho phát sau lần chạm đầu tiên. Ẩn trang thì nhạc nghỉ. Đang mở mic thì nhạc nhỏ lại để nghe rõ nhau.
 */
const SEAM = 0.42; // điểm nối vòng. File thừa nửa giây ở hai đầu nên nối ở đâu cũng khít, chỗ này là lúc nhạc lặng nhất
const LOOP = 60;
const RATE = 32000; // đủ cho bài này, và nhẹ bộ nhớ hơn mức mặc định
const FADE = 1.1; // hằng số thời gian: nghe đủ lớp sau khoảng 3 giây
const LEVEL = 0.18; // nhạc luôn nằm sâu dưới tiếng bài và giọng nói
const IN_MATCH = 0.42; // trong trận hai lớp cùng phát nên phải hạ xuống, nếu không sẽ to gấp đôi ở sảnh

export function createMusic({ url, inMatch, talking, mute = () => false }) {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  const mode = { on: true, volume: 0.5 };
  const layers = {}; // tên lớp -> { gain }
  let ctx = null;
  let out = null;
  let startedAt = 0; // giờ của ctx khi bài bắt đầu, để lớp vào sau vẫn đúng nhịp
  let touched = false;
  let retryAfter = 0; // tải hỏng thì nghỉ một lúc rồi mới thử lại
  let last = '';

  const wanted = () => mode.on && !mute() && mode.volume > 0 && touched && !document.hidden;
  const glide = (param, v, time = FADE) => { param.cancelScheduledValues(ctx.currentTime); param.setTargetAtTime(v, ctx.currentTime, time); };

  function open() {
    if (ctx) return;
    try { ctx = new Ctor({ sampleRate: RATE }); } catch { ctx = new Ctor(); }
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
  }

  async function addLayer(name) {
    if (layers[name]) return;
    const layer = { gain: ctx.createGain(), ready: false };
    layers[name] = layer;
    layer.gain.gain.value = 0;
    layer.gain.connect(out);
    try {
      const res = await fetch(url(name));
      if (!res.ok) throw new Error(`mã ${res.status}`);
      const src = ctx.createBufferSource();
      src.buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      Object.assign(src, { loop: true, loopStart: SEAM, loopEnd: SEAM + LOOP });
      src.connect(layer.gain);
      const at = ctx.currentTime + 0.08;
      if (!startedAt) startedAt = at;
      src.start(at, SEAM + ((at - startedAt) % LOOP));
      layer.ready = true;
      follow();
    } catch (err) {
      delete layers[name]; // lần vẽ sau thử lại
      retryAfter = Date.now() + 30_000;
      console.warn('Không phát được nhạc nền:', err.message);
    }
  }
  /** Gọi sau mỗi lần vẽ. Chỉ làm việc khi tình hình đổi. */
  function follow() {
    if (!Ctor) return;
    if (!wanted()) {
      last = '';
      if (ctx?.state === 'running') ctx.suspend().catch(() => {});
      return;
    }
    open();
    if (ctx.state === 'suspended') { last = ''; ctx.resume().catch(() => {}); }
    const match = inMatch();
    if (Date.now() > retryAfter) {
      addLayer('sanh');
      if (match) addLayer('tran');
    }
    const now = [match, talking(), mode.volume, layers.sanh?.ready, layers.tran?.ready].join();
    if (now === last) return;
    last = now;
    glide(out.gain, mode.volume * LEVEL * (match ? IN_MATCH : 1) * (talking() ? 0.35 : 1), 0.5);
    if (layers.sanh) glide(layers.sanh.gain.gain, 1, 0.8);
    if (layers.tran) glide(layers.tran.gain.gain, match ? 1 : 0);
  }

  const wake = () => { touched = true; follow(); };
  for (const type of ['pointerup', 'keydown', 'touchend']) addEventListener(type, wake, { passive: true, capture: true });
  document.addEventListener('visibilitychange', follow);

  return {
    follow,
    set(patch) { Object.assign(mode, patch); follow(); },
    /** Dùng khi kiểm thử. */
    peek: () => ({ on: wanted(), state: ctx?.state || 'chưa mở', rate: ctx?.sampleRate, at: ctx && startedAt ? (ctx.currentTime - startedAt) % LOOP : 0, out: out?.gain.value || 0, sanh: layers.sanh?.gain.gain.value ?? null, tran: layers.tran?.gain.gain.value ?? null, ctx, tap: out }),
  };
}
