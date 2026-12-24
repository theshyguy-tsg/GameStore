/**
 * Kiểm tra loa và mic trong Cài đặt: thử loa, nói rồi nghe lại, xem mạng có nối thẳng được không và đang nghe từng người bằng đường nào.
 * Tiếng thu thử chỉ nằm trong bộ nhớ của trang vài giây rồi bỏ, không gửi đi đâu.
 */
import { button, delegate, esc } from './page-kit.js?v=20270119m';
import { addWorklet, rmsOf } from './voice-relay.js?v=20270119m';

const SAY_MS = 4000;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const LINK = { direct: ['good', 'Nối thẳng'], server: ['good', 'Qua máy chủ'], wait: ['warn', 'Đang nối…'], old: ['bad', 'Họ cần tải lại trang'], '': ['idle', 'Chưa mở mic'] };

export function createVoiceCheck({ voice, nameOf, reload }) {
  const ui = { mic: ['idle', 'Bấm Thử mic rồi nói vài câu.'], spk: ['idle', 'Bấm để nghe ba nốt nhạc.'], net: ['idle', 'Đang xem…'], busy: '', level: 0 };
  let timer = null;

  const rows = () => [...document.querySelectorAll('[data-vc-row]')];
  function paint() {
    const found = rows();
    if (!found.length) { clearInterval(timer); timer = null; return; }
    for (const el of found) {
      const [tone, text] = ui[el.dataset.vcRow];
      el.dataset.tone = tone;
      if (el.lastElementChild.textContent !== text) el.lastElementChild.textContent = text;
    }
    const live = voice.state();
    const level = ui.busy === 'mic' ? ui.level : live.mic ? live.level : 0;
    // Tai người nghe theo nấc, nên thanh đo cũng theo nấc: nói thường thì khoảng nửa thanh
    const at = Math.max(0, Math.min(1, (Math.log10(Math.max(level, 1e-4)) + 3.2) / 2.6));
    document.querySelector('.vc-bar i')?.style.setProperty('--at', at.toFixed(3));
    const list = document.querySelector('.vc-people');
    if (list) {
      const html = voice.stats().map((p) => { const [tone, text] = LINK[p.link]; return `<li data-tone="${tone}"><b>${esc(nameOf(p.id))}</b><span>${text}</span></li>`; }).join('');
      if (list.dataset.now !== html) { list.dataset.now = html; list.innerHTML = html || `<li><span>${live.room ? 'Chưa có ai khác trong kênh thoại.' : 'Vào bàn để xem đang nghe từng người bằng đường nào.'}</span></li>`; }
    }
    for (const b of document.querySelectorAll('[data-vc]')) b.disabled = Boolean(ui.busy);
  }

  async function tryMic() {
    if (ui.busy) return;
    ui.busy = 'mic';
    ui.mic = ['warn', 'Đang mở mic…'];
    paint();
    let stream = null;
    try {
      stream = await voice.grabMic();
      const name = voice.micName(stream);
      reload(); // đã được phép nên giờ mới có tên thiết bị
      const ctx = await voice.listener.open();
      const node = new AudioWorkletNode(ctx, 'lb-take', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
      const blocks = [];
      let peak = 0;
      node.port.onmessage = ({ data }) => { blocks.push(data); ui.level = rmsOf(data); peak = Math.max(peak, ui.level); };
      ctx.createMediaStreamSource(stream).connect(node);
      for (let left = SAY_MS / 1000; left > 0; left -= 1) { ui.mic = ['warn', `${name}: hãy nói, còn ${left} giây`]; await wait(1000); }
      node.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      ui.level = 0;
      if (!blocks.length || peak < 0.0005) ui.mic = ['bad', `${name} không có tiếng. Bật công tắc mic trên tai nghe, hoặc chọn mic khác ở trên.`];
      else {
        ui.mic = ['warn', 'Đang phát lại giọng của bạn…'];
        const all = new Float32Array(blocks.length * blocks[0].length);
        blocks.forEach((b, i) => all.set(b, i * b.length));
        const buf = ctx.createBuffer(1, all.length, 48000);
        buf.copyToChannel(all, 0);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(voice.listener.out);
        src.start();
        await wait(all.length / 48);
        ui.mic = peak < 0.012 ? ['warn', `${name} chạy được nhưng tiếng nhỏ. Hãy để mic gần miệng hơn.`] : ['good', `${name} chạy tốt.`];
      }
    } catch (err) {
      ui.mic = ['bad', err.name === 'NotAllowedError' ? 'Trình duyệt đang chặn mic. Bấm biểu tượng cạnh địa chỉ trang để cho phép.' : err.name === 'NotFoundError' ? 'Không tìm thấy mic trên máy này.' : 'Chưa mở được mic. Có thể ứng dụng khác đang giữ.'];
      stream?.getTracks().forEach((t) => t.stop());
    }
    ui.busy = '';
    ui.level = 0;
    paint();
  }

  async function trySpeaker() {
    if (ui.busy) return;
    ui.busy = 'spk';
    ui.spk = ['warn', 'Đang phát…'];
    paint();
    try {
      const ctx = await voice.listener.open();
      await ctx.resume();
      [523, 659, 784].forEach((hz, i) => {
        const at = ctx.currentTime + 0.05 + i * 0.28;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
        osc.connect(gain).connect(voice.listener.out);
        osc.start(at);
        osc.stop(at + 0.55);
      });
      await wait(1300);
      ui.spk = ['good', 'Đã phát ba nốt. Không nghe thấy thì chọn loa khác ở trên.'];
    } catch { ui.spk = ['bad', 'Trình duyệt chưa cho phát tiếng.']; }
    ui.busy = '';
    paint();
  }

  /** Hỏi hai nơi xem mình ra mạng bằng cổng nào. Mỗi nơi thấy một cổng khác nhau thì máy khác không nối thẳng vào được. */
  async function checkNet() {
    const { ice, skill } = await voice.config();
    const back = skill ? 'tiếng sẽ đi qua máy chủ' : 'trình duyệt này lại không đi qua máy chủ được, hãy dùng Chrome, Edge hoặc Opera';
    if (!voice.supported) { ui.net = [skill ? 'warn' : 'bad', `Trình duyệt không nối thẳng được, ${back}.`]; return paint(); }
    const pc = new RTCPeerConnection({ iceServers: ice.flatMap((s) => [].concat(s.urls).map((urls) => ({ ...s, urls }))) });
    const seen = new Map();
    pc.onicecandidate = ({ candidate: c }) => { if (c?.type === 'srflx') { const k = `${c.relatedAddress}:${c.relatedPort}`; seen.set(k, (seen.get(k) || new Set()).add(`${c.address}:${c.port}`)); } };
    pc.createDataChannel('x');
    await pc.setLocalDescription(await pc.createOffer());
    await wait(2200);
    pc.close();
    const turns = [...seen.values()].some((s) => s.size > 1);
    ui.net = !seen.size ? ['warn', `Mạng chặn nối thẳng, ${back}.`] : turns ? ['warn', `Mạng này khó nối thẳng (thường do VPN, WARP hoặc 4G), ${back} khi cần.`] : ['good', 'Mạng nối thẳng được.'];
    paint();
  }

  delegate('vc', { mic: tryMic, spk: trySpeaker });
  return {
    open() { timer ??= setInterval(paint, 120); checkNet().catch(() => { ui.net = ['warn', 'Chưa xem được mạng.']; paint(); }); },
    render: () => `
      <div class="vc">
        <div class="vc-row"><div data-vc-row="mic" data-tone="${ui.mic[0]}"><b>Mic</b><span>${esc(ui.mic[1])}</span></div>${button('Thử mic', { on: { 'data-vc': 'mic', disabled: Boolean(ui.busy) } })}</div>
        <div class="vc-bar" aria-hidden="true"><i></i></div>
        <div class="vc-row"><div data-vc-row="spk" data-tone="${ui.spk[0]}"><b>Loa</b><span>${esc(ui.spk[1])}</span></div>${button('Thử loa', { on: { 'data-vc': 'spk', disabled: Boolean(ui.busy) } })}</div>
        <div class="vc-row"><div data-vc-row="net" data-tone="${ui.net[0]}"><b>Đường tiếng</b><span>${esc(ui.net[1])}</span></div></div>
        <ul class="vc-people"></ul>
      </div>`,
  };
}
