"""Biển, sương, bọt và vết đạn của Bắn Tàu: python tools/fx/bantau.py <thư mục tạm chứa ảnh tàu> <thư mục ra>
Sóng dựng bằng phổ sóng thật (JONSWAP) rồi biến đổi Fourier, nên lặp được liền mạch mà không thấy đường nối; bọt trắng mọc ở chỗ sóng gập lại."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
def save(a, name, size=None, q=84):
    im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize(size, Image.LANCZOS) if size else im; p = f'{OUT}/{name}.webp'; im.save(p, quality=q, method=6); print(name, im.size, round(os.path.getsize(p) / 1024), 'KB')
def field(n, spec, seed):
    """Trường ngẫu nhiên lặp được có phổ cho trước."""
    r = np.random.default_rng(seed); k = np.fft.fftfreq(n) * n; kx, ky = np.meshgrid(k, k); return (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) * spec(kx, ky), kx, ky
def sea(name, seed, wind, peak, amp, deep, mid, lit, sky, sun, foam, n=1024, out=768):
    w = np.radians(wind)
    def spec(kx, ky):
        k = np.hypot(kx, ky) + 1e-6; c = (kx * np.cos(w) + ky * np.sin(w)) / k; s = np.where(k > .5, k ** -3.2 * np.exp(-1.1 * (peak / k) ** 2), 0); return np.sqrt(s * (0.12 + np.maximum(c, 0) ** 4 + .10 * np.abs(c)) * np.exp(-(k / 105) ** 2))
    H, kx, ky = field(n, spec, seed); k = np.hypot(kx, ky) + 1e-6; ift = lambda a: np.fft.ifft2(a).real * n * n; h = ift(H); sc = amp / h.std(); h *= sc; u = 2 * np.pi / n
    sx, sy = ift(1j * kx * u * H) * sc, ift(1j * ky * u * H) * sc; dx, dy = ift(-1j * kx / k * H) * sc, ift(-1j * ky / k * H) * sc; jx, jy = np.gradient(dx, axis=1), np.gradient(dy, axis=0); J = (1 - 1.15 * jx) * (1 - 1.15 * jy)
    N = np.dstack([-sx, -sy, np.ones_like(sx)]); N /= np.linalg.norm(N, axis=2, keepdims=True); L = np.array(sun, float); L /= np.linalg.norm(L); V = np.array([0, 0, 1.]); Hh = L + V; Hh /= np.linalg.norm(Hh)
    R = 2 * N[..., 2:3] * N - V; fres = .03 + .97 * (1 - np.clip(N[..., 2], 0, 1)) ** 3.2; up = np.clip(R[..., 2], 0, 1); hh = (h - h.min()) / np.ptp(h); diff = np.clip((N * L).sum(2), 0, 1)
    c = np.array(deep, float)[None, None] + (np.array(mid, float) - deep) * (hh ** 1.4)[..., None]; c = c * (.55 + .62 * diff[..., None]) + np.array(lit, float) * (np.clip(hh - .52, 0, 1) ** 1.3 * np.clip(-(N[..., 0] * L[0] + N[..., 1] * L[1]) * 3 + .5, 0, 1))[..., None] * 1.7
    c = c * (1 - fres[..., None]) + np.array(sky, float) * (fres * (1.25 - .5 * up))[..., None] * 1.25; sp = np.clip((N * Hh).sum(2), 0, 1); c += np.array([255, 246, 226.]) * (sp ** 300 * .55 + sp ** 60 * .07)[..., None]
    f = np.clip((foam - J) * 7, 0, 1); tex, *_ = field(n, lambda a, b: (np.hypot(a, b) + 4) ** -1.0, seed + 5); tex = np.fft.ifft2(tex).real; tex = (tex - tex.min()) / np.ptp(tex); f = f * np.clip((tex - .34) * 3.2, 0, 1); soft = np.asarray(Image.fromarray((f * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3)), float) / 255; a = np.clip(f * .75 + soft * .35, 0, .9)[..., None]; c = c * (1 - a) + np.array([232, 242, 243.]) * a
    save(c, name, (out, out), 80); return c
sea('bien_ta', 3, 28, 7, 3.1, (6, 58, 78), (18, 112, 128), (70, 190, 180), (150, 200, 220), (-.45, -.55, .72), .34)
sea('bien_dich', 9, 205, 6, 3.6, (5, 24, 38), (12, 54, 70), (40, 110, 118), (96, 128, 146), (.5, -.5, .62), .20)
# Sương: hai lớp mây lặp được, chỗ dày chỗ mỏng
f, *_ = field(768, lambda a, b: np.where(np.hypot(a, b) > .5, (np.hypot(a, b) + .8) ** -1.75, 0), 21); f = np.fft.ifft2(f).real; f = (f - f.min()) / np.ptp(f); f2, *_ = field(768, lambda a, b: (np.hypot(a, b) + 2) ** -1.5, 33); f2 = np.fft.ifft2(f2).real; f2 = (f2 - f2.min()) / np.ptp(f2); g = np.clip(f * .75 + f2 * .35, 0, 1)
gy, gx = np.gradient(np.asarray(Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float)); lit = np.clip(.62 + (-gx - gy) * .16, .3, 1); col = np.array([118, 138, 152.])[None, None] * (1 - lit[..., None]) + np.array([214, 224, 228.]) * lit[..., None]; al = np.clip((g - .26) * 1.9, 0, 1) * .62 + .30; save(np.dstack([col, np.clip(al, 0, .92) * 255]), 'suong', (512, 512), 70)
def rings(n, seed, radii, col=(240, 248, 248)):
    r = np.random.default_rng(seed); y, x = np.mgrid[0:n, 0:n] - n / 2.; a = np.arctan2(y, x); d = np.hypot(x, y) / (n / 2); al = np.zeros((n, n)); t, *_ = field(n, lambda p, q: (np.hypot(p, q) + 6) ** -1.1, seed); t = np.fft.ifft2(t).real; t = (t - t.min()) / np.ptp(t)
    for rad, wid, st in radii: wob = sum(r.uniform(-.014, .014) * np.sin(m * a + r.uniform(0, 6.3)) for m in (2, 3, 5, 7)); al += np.exp(-((d - rad - wob) / wid) ** 2) * st * np.clip((t - .30) * 3, .12, 1)
    return np.dstack([np.full((n, n), c, float) for c in col] + [np.clip(al, 0, 1) * 255])
save(rings(384, 4, [(.10, .12, .75), (.40, .06, 1.25), (.66, .045, .85), (.86, .035, .4)]), 'vet_truot', (160, 160), 82)
def swirl(n):
    y, x = np.mgrid[0:n, 0:n] - n / 2.; d = np.hypot(x, y) / (n / 2); a = np.arctan2(y, x); t, *_ = field(n, lambda p, q: (np.hypot(p, q) + 5) ** -1.2, 8); t = np.fft.ifft2(t).real; t = (t - t.min()) / np.ptp(t); arm = .5 + .5 * np.cos(3 * a + 9.5 * np.log(d + .08) + 2 * t); fo = np.clip(arm ** 3 * 1.3 * np.clip((t - .2) * 2.2, .1, 1), 0, 1); base = np.array([4, 30, 44.]) * (1 - fo[..., None]) + np.array([206, 234, 236.]) * fo[..., None]; hole = np.clip(d / .22, 0, 1)[..., None]; base = base * hole + np.array([1, 8, 14.]) * (1 - hole); return np.dstack([base, np.clip((1 - d) * 3.2, 0, 1) * (.55 + .4 * fo) * 255])
save(swirl(640), 'xoay_nuoc', (320, 320), 80)
def scorch(n=384):
    y, x = np.mgrid[0:n, 0:n] - n / 2.; a = np.arctan2(y, x); d = np.hypot(x, y) / (n / 2); t, *_ = field(n, lambda p, q: (np.hypot(p, q) + 3) ** -1.4, 14); t = np.fft.ifft2(t).real; t = (t - t.min()) / np.ptp(t); edge = .34 + .08 * np.sin(5 * a + 1) + .06 * np.sin(9 * a + 2) + .16 * (t - .5); hole = np.clip((edge - d) * 14, 0, 1); burn = np.clip((edge + .34 - d) * 2.6, 0, 1) * (.55 + .5 * t); em = np.clip(1 - np.abs(d - edge) / .05, 0, 1) * np.clip((t - .42) * 4, 0, 1); c = np.zeros((n, n, 3)) + (16, 11, 9); c = c * (1 - em[..., None]) + np.array([255, 128, 34.]) * em[..., None]; return np.dstack([c, np.clip(np.maximum(hole * .96, burn * .8) + em, 0, 1) * 255])
save(scorch(), 'lo_chay', (160, 160), 84)
def flames(n=112, k=8):
    r = np.random.default_rng(12); base = np.zeros((n * 6, n)); 
    for i in range(5): g = r.random((max(2, 6 * 3 * 2 ** i), max(2, 3 * 2 ** i))); g = np.vstack([g, g[:max(1, len(g) // 6)]]); base += np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((n, n * 7), Image.BICUBIC), float)[:n * 6] / 255 / 2 ** i
    base = (base - base.min()) / np.ptp(base); y, x = np.mgrid[0:n, 0:n] / (n - 1.); sheet = np.zeros((n, n * k, 4))
    for f in range(k):
        off = int(f / k * n * 2.2); t_ = np.roll(base, -off, 0)[:n]; sway = .05 * np.sin(f / k * 6.283 + y * 5) * (1 - y); cx = np.abs(x - .5 - sway); body = 1.18 - cx * (2.7 + 2.4 * (1 - y)) - (1 - y) * .62 + (t_ - .5) * 1.15 * (1.15 - y * .55); body -= np.clip((y - .84) * 7, 0, 2) + np.clip((.26 - y) * 6, 0, 2); v = np.clip(body, 0, 1.4); a = np.clip(v * 2.6, 0, 1); c = np.zeros((n, n, 3)); stops = [(0, (60, 12, 4)), (.25, (186, 42, 8)), (.5, (246, 118, 18)), (.8, (255, 206, 84)), (1.15, (255, 250, 214))]
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]): m = (v >= p0) & (v <= p1 + 1e-6); w = ((v - p0) / (p1 - p0))[m][:, None]; c[m] = np.array(c0) * (1 - w) + np.array(c1) * w
        c[v > 1.15] = (255, 252, 226); sheet[:, f * n:(f + 1) * n] = np.dstack([c, a * 245])
    return sheet
save(flames(), 'lua', None, 80)
# Tàu: bọt nước quanh thân; bản chìm nằm dưới nước
for nme in ['chien_ham', 'khu_truc', 'thuyen_ngam', 'thuyen_nho', 'soai_ham', 'thuyen_rong', 'phao_thuyen', 'thuyen_buom', 'thuyen_thung']:
    im = Image.open(f'{SRC}/{nme}.webp').convert('RGBA'); w0, h0 = im.size; A = im.getchannel('A'); n = max(w0, h0) + 64; t, *_ = field(n, lambda p, q: (np.hypot(p, q) + 8) ** -1.1, 40); t = np.fft.ifft2(t).real; t = ((t - t.min()) / np.ptp(t))[:h0, :w0]; k = h0 if h0 < w0 else h0 / 2; core = np.asarray(A.filter(ImageFilter.GaussianBlur(k * .018)), float) / 255; wide = np.asarray(A.filter(ImageFilter.GaussianBlur(k * .055)), float) / 255
    foam = np.clip(core * 1.5, 0, 1) * .55 + np.clip(wide * 1.7 - .25, 0, 1) * np.clip((t - .36) * 3.4, 0, 1) * .8; foam = np.clip(foam, 0, .92); fo = Image.fromarray(np.dstack([np.full((h0, w0), c) for c in (232, 243, 244)] + [(foam * 255)]).astype('uint8')); sh = Image.new('RGBA', im.size, (2, 18, 28, 0)); sh.putalpha(Image.fromarray((np.roll(np.roll(wide, int(k * .05), 0), int(k * .035), 1) * 150).astype('uint8'))); out = Image.alpha_composite(sh, fo); out.alpha_composite(im); save(out, nme, (w0 * 3 // 4, h0 * 3 // 4) if w0 > 520 else None, 86)
    a = np.asarray(im, float); g = a[..., :3].mean(2, keepdims=True); rng = np.random.default_rng(5); c = (a[..., :3] * .35 + g * .30) * np.array([.45, .82, .95]) + np.array([4, 30, 40.]); cr = np.clip((t - .30) * 5, 0, 1); al = a[..., 3] * (.40 + .42 * cr); sk = Image.fromarray(np.clip(np.dstack([c, al]), 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.9)); sh2 = np.asarray(sk, float); bub = np.clip((t - .66) * 9, 0, 1) * (np.asarray(A, float) / 255); sh2[..., :3] = sh2[..., :3] * (1 - bub[..., None]) + np.array([214, 236, 238.]) * bub[..., None]; sh2[..., 3] = np.maximum(sh2[..., 3], bub * 190); save(sh2, nme + '_chim', (w0 * 3 // 4, h0 * 3 // 4) if w0 > 520 else None, 76)
for nme, sz in [('da_ngam', 160), ('den_bien', 160), ('thuy_loi', 160)]:
    im = Image.open(f'{SRC}/{nme}.webp').convert('RGBA'); w0, h0 = im.size; A = im.getchannel('A'); t, *_ = field(w0, lambda p, q: (np.hypot(p, q) + 5) ** -1.1, 50); t = np.fft.ifft2(t).real; t = (t - t.min()) / np.ptp(t); wide = np.asarray(A.filter(ImageFilter.GaussianBlur(w0 * .05)), float) / 255; low = np.linspace(0, 1, h0)[:, None] ** .7 if nme == 'den_bien' else 1; foam = np.clip(wide * 1.8 - .1, 0, 1) * np.clip((t - .25) * 2.6, 0, 1) * low * (.0 if nme == 'thuy_loi' else .95); fo = Image.fromarray(np.dstack([np.full((h0, w0), c) for c in (232, 243, 244)] + [foam * 255]).astype('uint8')); fo.alpha_composite(im); save(fo, nme, (sz, sz), 86)
