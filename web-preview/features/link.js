/**
 * Kết nối với máy chủ: tự nối lại, tự phát hiện đường truyền đã chết và báo cho cả bàn khi người chơi rời tab.
 *
 * Trình duyệt trên điện thoại hay đóng băng trang khi chuyển ứng dụng mà không báo kết nối đã mất, nên lúc quay lại
 * phải hỏi thử một lần thay vì tin vào trạng thái cũ.
 */
const TICK_MS = 3_500;
/** Đang trong bàn hay đang gọi thì dò dày và nối lại gấp; ở sảnh thì thưa cho đỡ tốn pin.
 *  quiet: máy chủ im lặng chừng này mới hỏi · dead: hỏi mà không ai trả lời chừng này thì coi như đứt · dial: chờ bắt tay · gap: khoảng cách dài nhất giữa hai lần thử */
const PACE = { hot: { quiet: 7_000, dead: 9_000, dial: 6_000, gap: 2_500 }, calm: { quiet: 25_000, dead: 10_000, dial: 10_000, gap: 8_000 } };
const WEAK_MS = 3_000; // trả lời chậm hơn chừng này thì báo mạng yếu, chưa cắt vội
const WAKE_MS = 2_500; // vừa quay lại: chỉ chờ ngắn rồi nối lại luôn
const FIRST_WAIT = 300;
const NO_ZIP = 'tb_ws_plain'; // máy này không dùng được kết nối nén

/** Máy tính: trang ẩn chỉ là đổi tab, vẫn nối và vẫn kêu được. Điện thoại ẩn trang thì hệ điều hành sắp cho nó ngủ. */
const DESKTOP = !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) && matchMedia('(hover: hover) and (pointer: fine)').matches;

export function createLink({ url, hello, onOpen, onDown, onMessage, onBinary = () => {}, inHub = () => false, onWeak = () => {}, busy = () => false, hot = () => false }) {
  let ws = null;
  let tries = 0;
  let retry = null;
  let pong = null;
  let slow = null;
  let weak = false;
  let heardAt = 0; // lần cuối nhận được bất cứ tin gì
  let heard = false; // kết nối này đã nhận được tin nào chưa
  let opened = false;
  let zip = true;
  try { zip = sessionStorage.getItem(NO_ZIP) !== '1'; } catch { /* trình duyệt chặn lưu trữ */ }
  const pace = () => (hot() ? PACE.hot : PACE.calm);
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

  function calm() {
    clearTimeout(pong); clearTimeout(slow);
    pong = slow = null;
    if (weak) { weak = false; onWeak(false); }
  }

  function drop() {
    calm();
    const old = ws;
    ws = null;
    if (!old) return;
    old.onopen = old.onclose = old.onmessage = null;
    try { old.close(); } catch { /* đã đóng */ }
  }

  /** Lần đầu gần như ngay lập tức, sau đó giãn dần. Phần ngẫu nhiên để cả sảnh không dồn vào cùng một giây khi máy chủ vừa bật lại. */
  function later() {
    clearTimeout(retry);
    const wait = Math.min(pace().gap, FIRST_WAIT * 2 ** tries);
    tries += 1;
    retry = setTimeout(connect, wait * (0.6 + Math.random() * 0.4));
  }

  function connect() {
    clearTimeout(retry);
    if (ws && ws.readyState <= WebSocket.OPEN) return;
    drop();
    const sock = new WebSocket(`${url()}${zip ? '?z=1' : ''}`); // z=1: nhờ máy chủ nén, tin nhỏ đi khoảng năm lần
    sock.binaryType = 'arraybuffer';
    ws = sock;
    heard = opened = false;
    pong = setTimeout(lost, pace().dial); // mạng chập chờn có thể treo mãi ở bước bắt tay
    sock.onopen = () => {
      calm();
      opened = true;
      heardAt = Date.now();
      send({ type: 'hello', ...hello(), ...out() });
      toldHub = inHub();
      probe(PACE.calm.dead); // bắt tay xong mà không có tiếng trả lời thì vẫn là chưa nối được
      onOpen();
    };
    sock.onclose = lost;
    sock.onmessage = (ev) => {
      calm();
      tries = 0;
      heard = true;
      heardAt = Date.now();
      if (typeof ev.data !== 'string') return onBinary(ev.data);
      const msg = JSON.parse(ev.data);
      if (msg.type !== 'pong') onMessage(msg);
    };
  }

  function lost() {
    // Mở được mà không đọc nổi tin nào: có thể chặng giữa không chịu tin nén, lần sau đi bản thường
    if (opened && !heard && zip) { zip = false; try { sessionStorage.setItem(NO_ZIP, '1'); } catch { /* không lưu được thì chỉ nhớ trong trang này */ } }
    opened = false;
    drop();
    onDown();
    later();
  }

  /** Hỏi máy chủ còn đó không. Có bất kỳ tin nào về trong thời hạn là còn. */
  function probe(limit) {
    if (!isOpen()) return connect();
    if (pong) return;
    send({ type: 'ping' });
    if (limit > WEAK_MS) slow = setTimeout(() => { weak = true; onWeak(true); }, WEAK_MS);
    pong = setTimeout(lost, limit);
  }

  /** Đang không nhìn vào bàn: ẩn trang, hoặc ra sảnh mà vẫn giữ ghế. */
  const out = () => ({ away: document.hidden, hub: inHub(), tab: DESKTOP });
  let toldHub = false;
  function tell() { const { away, ...rest } = out(); toldHub = rest.hub; send({ type: 'away', on: away, ...rest }); }

  function wake() {
    tries = 0;
    probe(WAKE_MS);
  }

  document.addEventListener('visibilitychange', () => {
    tell();
    if (!document.hidden) wake();
  });
  // Rời trang: trình duyệt có thể đóng băng trang này mà vẫn giữ kết nối, làm máy chủ tưởng người chơi còn ngồi đây
  // và không trả ghế cho trang mới. Nên tự đóng; quay lại bằng nút Lùi thì `pageshow` nối lại
  addEventListener('pagehide', () => { clearTimeout(retry); drop(); });
  addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
  addEventListener('online', () => { if (ws) { drop(); onDown(); } tries = 0; connect(); }); // đổi từ wifi sang 4G: đường cũ đã chết, đừng chờ nó
  addEventListener('offline', () => { if (ws) lost(); });
  setInterval(() => { // đang thoại thì ở nền vẫn dò, đứt là nối lại ngay
    if ((document.hidden && !busy()) || !isOpen()) return;
    const p = pace();
    if (Date.now() - heardAt > p.quiet) probe(p.dead);
  }, TICK_MS);

  return {
    connect,
    send,
    sendBinary,
    isOpen,
    /** Người chơi bấm Thử ngay. */
    retryNow: () => { if (isOpen()) return; drop(); tries = 0; connect(); },
    identify: () => send({ type: 'hello', ...hello(), ...out() }),
    /** Gọi sau mỗi lần vẽ màn: vừa ra sảnh hay vừa về bàn thì báo máy chủ, để cả bàn khỏi ngồi chờ. */
    place: () => { if (isOpen() && inHub() !== toldHub) tell(); },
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
