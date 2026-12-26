/**
 * Đưa tiếng mic qua bộ xử lý giọng (`lb-voice` trong voice-worklet.js). Trả về đường tiếng đã xử lý; phần xử lý vừa ngừng vì bất cứ lý do gì
 * (trang ở nền, có cuộc gọi tới, máy đuối) thì tự đổi về tiếng gốc, nên không bao giờ mất tiếng vì nó.
 */
import { addWorklet } from './voice-relay.js?v=20270131w';

/** Tên bộ xử lý và cách chỉnh. `tune` trả về { noise: 0 tới 1, boost }; cả hai tắt thì tiếng gốc được gửi thẳng. */
const live = ({ noise, boost }) => noise > 0 || boost;
/** Chạy lại một đoạn đã thu qua đúng bộ xử lý ấy, để nghe thử từng mức mà không phải nói lại. */
export async function polishClip(samples, tune) {
  if (!live(tune)) return samples;
  const off = new OfflineAudioContext(1, samples.length, 48000); await addWorklet(off);
  const buf = off.createBuffer(1, samples.length, 48000); buf.copyToChannel(samples, 0);
  const src = off.createBufferSource(); src.buffer = buf; src.connect(new AudioWorkletNode(off, 'lb-voice', { outputChannelCount: [1], processorOptions: tune })).connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0);
}

export function createPolish(stream, { onSwap = () => {}, tune = () => ({ noise: 0.7, boost: true }) } = {}) {
  const on = () => live(tune());
  const raw = stream.getAudioTracks()[0]; const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  // Phần này không phát ra loa, nên không gắn vào loa nào: gắn thì tai nghe rớt hay đổi chế độ là mic rè hoặc đứng theo
  let ctx; for (const o of [{ sampleRate: 48000, latencyHint: 'interactive', sinkId: { type: 'none' } }, { sampleRate: 48000, latencyHint: 'interactive' }, {}]) { try { ctx = new AC(o); break; } catch { /* thử cách đơn giản hơn */ } }
  let source; try { source = ctx.createMediaStreamSource(stream); } catch { ctx.close().catch(() => {}); ctx = new AC(); source = ctx.createMediaStreamSource(stream); } // Firefox không cho lệch tần số với mic
  let node = null; let out = null; let shut = false; let using = raw; let wake = null;
  const good = () => Boolean(out && on() && ctx.state === 'running');
  function pick() { const next = good() ? out.stream.getAudioTracks()[0] : raw; if (next === using) return; using = next; onSwap(next); }
  function revive() { // 'interrupted' là kiểu ngắt riêng của iPhone, không chỉ có 'suspended'
    if (shut) return; pick(); clearTimeout(wake);
    if (ctx.state !== 'running' && ctx.state !== 'closed') { ctx.resume().then(pick, () => {}); wake = setTimeout(revive, 1200); }
  }
  ctx.addEventListener('statechange', revive);
  const ready = addWorklet(ctx).then(() => {
    if (shut) return;
    node = new AudioWorkletNode(ctx, 'lb-voice', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: tune() });
    out = ctx.createMediaStreamDestination(); out.channelCount = 1; source.connect(node); node.connect(out);
    out.stream.getAudioTracks()[0].contentHint = 'speech'; revive();
  }).catch(() => {});
  return {
    ctx, source, ready, revive, pick,
    /** Mức vừa đổi: áp dụng ngay, không phải mở lại mic. */
    retune() { node?.port.postMessage(tune()); pick(); },
    /** Đường tiếng nên gửi đi lúc này. */
    get track() { return using; },
    /** Nút để nối thêm phần khác (gửi qua máy chủ): tiếng đã xử lý nếu có. */
    get tap() { return on() && node ? node : source; },
    close() { shut = true; clearTimeout(wake); ctx.removeEventListener('statechange', revive); node?.port.postMessage('stop'); ctx.close().catch(() => {}); },
  };
}
