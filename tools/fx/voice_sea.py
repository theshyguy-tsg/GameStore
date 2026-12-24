"""Chất liệu cho sóng nói (web-preview/features/voice-wave.js): mặt nước và bọt, liền mạch theo chiều ngang.
  python tools/fx/voice_sea.py        ghi vào web-preview/assets/platform/voice/ (OUT= để xem thử)"""
import os
import numpy as np
from PIL import Image
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web-preview/assets/platform/voice'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
def field(h, w, fx, fy, spread=.55):
    """Nhiễu tuần hoàn: lọc nhiễu trắng quanh một tần số bằng FFT nên ghép ngang dọc đều liền."""
    y, x = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None] * w; r = np.hypot(x / fx, y / fy) + 1e-9
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((h, w))) * np.exp(-(np.log(r) / spread) ** 2)).real; return a / a.std()
def ramp(t, stops):
    p, c = zip(*stops); c = np.array(c, float); return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)
def save(rgb, a, name):
    im = Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype('uint8')); im.save(f'{OUT}/{name}.webp', quality=86, method=6); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
# Mặt nước: vân nắng lọc qua sóng (đường mảnh sáng), mảng đậm nhạt, sóng con nằm ngang
H, W = 192, 768
warp = field(H, W, 5, 3) * 7; yy, xx = np.mgrid[0:H, 0:W]
def bend(a, k=1.): return a[(yy + warp * k).astype(int) % H, (xx + np.roll(warp, 40, 1) * k).astype(int) % W]
c1 = np.exp(-np.abs(bend(field(H, W, 15, 9))) * 5.2); c2 = np.exp(-np.abs(bend(field(H, W, 27, 15), .7)) * 6.5); caus = np.clip(c1 * .75 + c2 * .55 + c1 * c2 * .9, 0, 1.6)
body = field(H, W, 4, 3) * .5 + field(H, W, 11, 16) * .32; rip = field(H, W, 20, 46) * .5
t = .36 + .10 * body + .07 * rip + .42 * caus ** 1.5
rgb = ramp(np.clip(t, 0, 1), [(0, (2, 30, 34)), (.28, (4, 74, 66)), (.5, (16, 140, 108)), (.72, (64, 214, 158)), (.88, (170, 252, 214)), (1, (244, 255, 250))])
save(rgb, np.clip(.62 + .38 * t, 0, 1), 'sea_tile')
# Bọt: mạng bong bóng dày ở mép trên, rách dần xuống dưới
H, W = 64, 512; yy, xx = np.mgrid[0:H, 0:W]; pts = np.column_stack([rng.random(420) * W, rng.random(420) ** 1.5 * H * 1.05]); rad = 1.6 + rng.random(420) ** 2 * 6.5
d1 = np.full((H, W), 1e9); cell = np.zeros((H, W))
for (px, py), r in zip(pts, rad):
    dx = np.abs(xx - px); dx = np.minimum(dx, W - dx); d = np.hypot(dx, yy - py); ring = np.exp(-((d - r) / 1.05) ** 2) * .95 + np.clip(1 - d / r, 0, 1) * .16; cell = np.maximum(cell, ring); hl = np.hypot(np.minimum(np.abs(xx - px + r * .35), W - np.abs(xx - px + r * .35)), yy - py + r * .4); cell = np.maximum(cell, np.exp(-(hl / (r * .26 + .5)) ** 2))
depth = yy / H; n = field(H, W, 14, 4) * .16; dens = np.clip(1.25 - (depth + n) * 1.75, 0, 1); solid = np.clip(1.15 - (depth + n) * 5.2, 0, 1)
a = np.clip(cell * dens * 1.15 + solid * (.75 + .25 * cell), 0, 1); shade = .80 + .20 * cell; rgb = np.dstack([232 * shade + 14, 250 * shade + 5, 240 * shade + 10]); save(rgb, a, 'foam_tile')
