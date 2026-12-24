/** Đọc yêu cầu HTTP: thân JSON, mã phiên, và lỗi có kèm mã trạng thái. */
export function readJsonBody(req, maxBytes = 100_000) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw) || {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function extractToken(req) {
  const auth = req.headers.authorization || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
}

/** Dừng ngay và trả lỗi cho người gọi: `throw fail(404, 'Không tìm thấy.')`. */
export const fail = (status, message, extra) => Object.assign(new Error(message), { status, extra });
