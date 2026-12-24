"""Vẽ vài biểu tượng nhỏ cùng nét với bộ có sẵn: viền nâu sẫm, thân bóng, ánh vàng. python tools/icons/small_icons.py  -> web-preview/assets/platform/icons/*.png"""
import numpy as np
from PIL import Image, ImageFilter
N = 768; OUT = 96; yy, xx = np.mgrid[0:N, 0:N]; X = (xx - N / 2) / (N / 2); Y = (N / 2 - yy) / (N / 2)
def mask(m, blur=1.2): return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur)), float) / 255
def grow(m, px): return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(px)), float) / 255 > .06
def shade(m, dark, mid, lite, depth=46):
    """Phồng lên từ mép vào giữa, sáng từ góc trên trái."""
    h = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(depth)), float) / 255; gy, gx = np.gradient(h); nz = 1 / np.sqrt(1 + (gx * 170) ** 2 + (gy * 170) ** 2); lam = np.clip((gx * 170 * .55 + gy * 170 * .7) * nz + nz * .62, 0, 1.3)[..., None]
    c = np.where(lam < .6, dark + (mid - dark) * (lam / .6), mid + (lite - mid) * ((lam - .6) / .7)); return c + 70 * np.clip(lam - 1.02, 0, 1)
C = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
def layer(img, m, col): a = mask(m)[..., None]; img[..., :3] = img[..., :3] * (1 - a) + col * a; img[..., 3:] = np.maximum(img[..., 3:], a)
def save(name, img): out = Image.fromarray(np.dstack([np.clip(img[..., :3], 0, 255), img[..., 3] * 255]).astype('uint8'), 'RGBA').resize((OUT, OUT), Image.LANCZOS); out.save(f'web-preview/assets/platform/icons/{name}.png', optimize=True)
new = lambda: np.zeros((N, N, 4))
x, y = X / .74, (Y + .06) / .74; heart = (x ** 2 + (y * 1.08 - .62 * np.sqrt(np.abs(x))) ** 2) < .92
for name, d, m, l in (('heart', '7a0f18', 'dc3340', 'ff9a8e'), ('heart_off', '3a3026', '7a6a54', 'b7a584')):
    im = new(); layer(im, grow(heart, 34), C('2a130a')); layer(im, grow(heart, 17), shade(grow(heart, 17), C('6b430f'), C('d99a34'), C('ffe39a'), 18)); layer(im, heart, shade(heart, C(d), C(m), C(l))); save(name, im)
pole = (np.abs(X + .56) < .062) & (np.abs(Y) < .84); knob = (X + .56) ** 2 + (Y - .84) ** 2 < .0125; wave = .07 * np.sin((X + .5) * 5.2); flag = (X > -.52) & (X < .72 - .22 * (1 - np.abs((Y - .38 - wave) / .38))) & (np.abs(Y - .38 - wave) < .38)
im = new(); layer(im, grow(pole | knob | flag, 30), C('2a130a')); layer(im, flag, shade(flag, C('7a0f18'), C('d23a3a'), C('ff9d86'), 40) * (.90 + .16 * np.sin((X + .5) * 5.2 + 1))[..., None]); layer(im, pole | knob, shade(pole | knob, C('6b430f'), C('d99a34'), C('ffe39a'), 14)); save('flag', im)
