import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_FRAME_BYTES = 64 * 1024;   // 64 KB per WS frame
const MAX_BUFFER_BYTES = 256 * 1024; // 256 KB max buffered/reassembled payload
const MAX_VOICE_BACKLOG = 24 * 1024; // máy nhận đang nghẽn thì bỏ gói tiếng, tiếng tới trễ không còn ích gì
const MAX_BACKLOG_BYTES = 2 * 1024 * 1024; // máy nhận quá chậm: cắt để nó nối lại, không để tin dồn đầy bộ nhớ

class WsClient extends EventEmitter {
  constructor(socket) {
    super();
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.fragmentBytes = 0;
    this.closed = false;
    this.lastSeen = Date.now(); // mọi gói tin tới, kể cả pong, đều là dấu hiệu còn sống
    socket.setNoDelay(true);

    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('close', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  _handleClose() {
    if (this.closed) return;
    this.closed = true;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.fragmentBytes = 0;
    this.emit('close');
  }

  _abortTooLarge() {
    try {
      // Close code 1009: Message Too Big
      const closePayload = Buffer.alloc(2);
      closePayload.writeUInt16BE(1009, 0);
      this._sendFrame(0x8, closePayload);
    } catch {
      // ignore
    }
    this.socket.destroy();
    this._handleClose();
  }

  _onData(chunk) {
    if (this.closed) return;
    this.lastSeen = Date.now();
    if (this.buffer.length + chunk.length > MAX_BUFFER_BYTES) {
      this._abortTooLarge();
      return;
    }
    this.buffer = Buffer.concat([this.buffer, chunk]);

    while (this.buffer.length >= 2) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buffer.length < 4) return;
        payloadLen = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buffer.length < 10) return;
        const bigLen = this.buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_FRAME_BYTES)) {
          this._abortTooLarge();
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > MAX_FRAME_BYTES) {
        this._abortTooLarge();
        return;
      }

      const maskLen = masked ? 4 : 0;
      if (this.buffer.length < offset + maskLen + payloadLen) return;

      const mask = masked ? this.buffer.subarray(offset, offset + 4) : null;
      offset += maskLen;
      const payload = Buffer.from(this.buffer.subarray(offset, offset + payloadLen));
      this.buffer = this.buffer.subarray(offset + payloadLen);

      if (masked && mask) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= mask[i % 4];
        }
      }

      if (opcode === 0x8) {
        this.close();
        return;
      }
      if (opcode === 0x9) {
        this._sendFrame(0x0a, payload);
        continue;
      }
      if (opcode === 0x0a) {
        continue; // pong
      }

      if (opcode === 0x2 && fin) { // gói tiếng nói
        this.emit('binary', payload);
        continue;
      }

      if (opcode === 0x1 || opcode === 0x0) {
        if (!fin) {
          this.fragmentBytes += payload.length;
          if (this.fragmentBytes > MAX_BUFFER_BYTES) {
            this._abortTooLarge();
            return;
          }
          this.fragments.push(payload);
          continue;
        }
        let fullPayload = payload;
        if (this.fragments.length > 0) {
          this.fragments.push(payload);
          fullPayload = Buffer.concat(this.fragments);
          this.fragments = [];
          this.fragmentBytes = 0;
        }
        this.emit('message', fullPayload.toString('utf8'));
      }
    }
  }

  _sendFrame(opcode, data) {
    if (this.closed || this.socket.destroyed) return;
    if (this.socket.writableLength > MAX_BACKLOG_BYTES) return this.terminate();
    const payload = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    let header;
    if (payload.length < 126) {
      header = Buffer.from([0x80 | opcode, payload.length]);
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    this.socket.write(Buffer.concat([header, payload]));
  }

  sendJson(obj) {
    this._sendFrame(0x1, JSON.stringify(obj));
  }

  /** Gói tiếng nói: đến trễ thì thà bỏ còn hơn xếp hàng. */
  sendBinary(buf) {
    if (this.socket.writableLength > MAX_VOICE_BACKLOG) return;
    this._sendFrame(0x2, buf);
  }

  close() {
    if (this.closed) return;
    try {
      this._sendFrame(0x8, Buffer.alloc(0));
      this.socket.end();
    } catch {
      // ignore
    }
    this._handleClose();
  }

  ping() {
    this._sendFrame(0x9, Buffer.alloc(0));
  }

  /** Bỏ hẳn một kết nối không còn trả lời. */
  terminate() {
    this.socket.destroy();
    this._handleClose();
  }
}

export function attachWebSocket(server, onConnection) {
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) {
      socket.destroy();
      return;
    }
    const accept = crypto.createHash('sha1').update(key + WS_MAGIC).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n')
    );
    const client = new WsClient(socket);
    onConnection(client, req);
  });
}

/**
 * Nhịp tim: cứ 20 giây hỏi một lần, 50 giây không thấy trả lời thì coi như đã mất.
 * Điện thoại tắt màn hình hay ra khỏi vùng phủ sóng thường không báo đóng, thiếu bước này bàn chơi tưởng người đó vẫn còn.
 */
export function keepAlive(clients, { everyMs = 20_000, deadMs = 50_000 } = {}) {
  const timer = setInterval(() => {
    for (const c of [...clients()]) {
      if (Date.now() - c.lastSeen > deadMs) c.terminate();
      else c.ping();
    }
  }, everyMs);
  timer.unref();
  return timer;
}
