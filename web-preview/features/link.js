/**
 * Kết nối với máy chủ: tự nối lại, tự phát hiện đường truyền đã chết và báo cho cả bàn khi người chơi rời tab.
 *
 * Trình duyệt trên điện thoại hay đóng băng trang khi chuyển ứng dụng mà không báo kết nối đã mất, nên lúc quay lại
 * phải hỏi thử một lần thay vì tin vào trạng thái cũ.
 */
const PING_MS = 25_000;
const PONG_MS = 6_000; // chờ trả lời khi đang mở trang
const WAKE_MS = 2_000; // vừa quay lại: chỉ chờ ngắn rồi nối lại luôn
const FIRST_WAIT = 400;
const MAX_WAIT = 12_000;

export function createLink({ url, hello, onOpen, onDown, onMessage, onBinary = () => {} }) {
  let ws = null;
  let tries = 0;
  let retry = null;
  let pong = null;
  const isOpen = () => ws?.readyState === WebSocket.OPEN;

  function send(payload) {
    if (!isOpen()) return false;
    ws.send(JSON.stringify(payload));
    return true;
  }

  /** Gói tiếng nói: đường lên đang nghẽn thì bỏ, tiếng tới trễ không còn ích gì. */
  function sendBinary(bytes) {
    if (isOpen() && ws.bufferedAmount < 12_000) ws.send(bytes);
  }

  function drop() {
    clearTimeout(pong);
    pong = null;
    const old = ws;
    ws = null;
    if (!old) return;
    old.onopen = old.onclose = old.onmessage = null;
    try { old.close(); } catch { /* đã đóng */ }
  }

  /** Lần đầu gần như ngay lập tức, sau đó giãn dần. Phần ngẫu nhiên để cả sảnh không dồn vào cùng một giây khi máy chủ vừa bật lại. */
  function later() {
    clearTimeout(retry);
    const wait = Math.min(MAX_WAIT, FIRST_WAIT * 2 ** tries);
    tries += 1;
    retry = setTimeout(connect, wait * (0.6 + Math.random() * 0.4));
  }

  function connect() {
    clearTimeout(retry);
    if (ws && ws.readyState <= WebSocket.OPEN) return;
    drop();
    const sock = new WebSocket(url());
    sock.binaryType = 'arraybuffer';
    ws = sock;
    pong = setTimeout(lost, 10_000); // mạng chập chờn có thể treo mãi ở bước bắt tay
    sock.onopen = () => {
      clearTimeout(pong);
      pong = null;
      tries = 0;
      send({ type: 'hello', ...hello(), away: document.hidden });
      onOpen();
    };
    sock.onclose = lost;
    sock.onmessage = (ev) => {
      clearTimeout(pong);
      pong = null;
      if (typeof ev.data !== 'string') return onBinary(ev.data);
      const msg = JSON.parse(ev.data);
      if (msg.type !== 'pong') onMessage(msg);
    };
  }

  function lost() {
    drop();
    onDown();
    later();
  }

  /** Hỏi máy chủ còn đó không. Có bất kỳ tin nào về trong thời hạn là còn. */
  function probe(limit) {
    if (!isOpen()) return connect();
    if (pong) return;
    send({ type: 'ping' });
    pong = setTimeout(lost, limit);
  }

  function wake() {
    tries = 0;
    probe(WAKE_MS);
  }

  document.addEventListener('visibilitychange', () => {
    send({ type: 'away', on: document.hidden });
    if (!document.hidden) wake();
  });
  addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
  addEventListener('online', () => { drop(); tries = 0; connect(); });
  addEventListener('offline', () => { if (ws) lost(); });
  setInterval(() => { if (!document.hidden) probe(PONG_MS); }, PING_MS);

  return {
    connect,
    send,
    sendBinary,
    isOpen,
    identify: () => send({ type: 'hello', ...hello(), away: document.hidden }),
    /** Đóng rồi nối lại từ đầu, dùng khi đổi tài khoản. */
    restart: () => { drop(); tries = 0; onDown(); later(); },
  };
}

/** Đến lượt mà đang ở tab khác: tên tab nhấp nháy cho tới khi quay lại. */
export function createTabCall() {
  const plain = document.title;
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; document.title = plain; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stop(); });
  return (text) => {
    if (!text) return void (timer && stop());
    if (!document.hidden || timer) return;
    let on = true;
    document.title = text;
    timer = setInterval(() => { on = !on; document.title = on ? text : plain; }, 1200);
  };
}
