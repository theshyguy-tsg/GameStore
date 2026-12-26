"""Chất liệu bàn Tắc Kè: mẹt tre, nền lá chuối, khung tre và nút tre chín mảnh.  python tools/fx/tacke_table.py"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = 'web-preview/assets/games/tac-ke'; rng = np.random.default_rng(11); INK = np.array([30, 18, 12.])
def noise(h, w, sy, sx, k=4):
    out = np.zeros((h, w))
    for i in range(k): out += np.asarray(Image.fromarray((rng.random((max(2, sy * 2 ** i), max(2, sx * 2 ** i))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255 / 2 ** i
    return (out - out.min()) / (out.max() - out.min())
def mix(a, b, t): return np.array(a, float) * (1 - t[..., None]) + np.array(b, float) * t[..., None]
def save(a, name, size=None, q=86):
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize(size, Image.LANCZOS) if size else im; im.save(f'{ROOT}/{name}.webp', quality=q, method=6); print(name, im.size, round(os.path.getsize(f'{ROOT}/{name}.webp') / 1024), 'KB')
def tray():
    n = 1280; y, x = np.mgrid[0:n, 0:n] - n / 2.; r = np.hypot(x, y); ang = np.arctan2(y, x)
    u, v = (x + y) / 1.4142, (x - y) / 1.4142; s = 34.; iu, iv = np.floor(u / s), np.floor(v / s); fu, fv = u / s - iu - .5, v / s - iv - .5
    over = ((iu + iv) % 4 < 2); across = np.where(over, fv, fu); along = np.where(over, fu + (iu + iv) % 2 - .5, fv + (iv - iu) % 2 - .5); h = np.clip(1 - (np.abs(across) * 2) ** 4, 0, 1) * np.clip(1 - .55 * np.abs(along) ** 2, 0, 1)
    strand = noise(n, n, 90, 90, 3); per = rng.random(4096); tone = per[(np.where(over, iv * 37, iu * 53 + 700).astype(int)) % 4096]
    c = mix((104, 70, 28), (224, 190, 116), np.clip(h * .84 + .16 * strand, 0, 1)) * (0.84 + .22 * tone)[..., None] * (0.90 + .2 * noise(n, n, 5, 5))[..., None]
    c *= np.clip(1.10 - .42 * (r / (n * .5)) ** 3, .3, 1.2)[..., None]; c *= np.clip(1.0 + .10 * (-(x + y) / n), .7, 1.2)[..., None]
    R0, R1 = 548., 622.; ring = (r > R0) & (r < R1); t = (r - R0) / (R1 - R0); prof = np.clip(np.sin(np.clip((t * 2) % 1., 0, 1) * np.pi), 0, 1); grain = noise(n, n, 8, 8, 5); light = .80 + .26 * np.cos(ang + 2.36)
    rim = mix((118, 80, 30), (242, 212, 136), np.clip(prof * .9 + .1 * grain, 0, 1)) * light[..., None]
    tie = np.abs(((ang / (2 * np.pi) * 22) % 1) - .5) < .035; rim[tie] = mix((120, 34, 22), (206, 74, 44), prof)[tie] * light[..., None][tie]
    c[ring] = rim[ring]; sh = np.clip((r - (R0 - 46)) / 46, 0, 1) * (r <= R0); c = c * (1 - .5 * sh[..., None])
    line = np.maximum.reduce([np.clip(1 - np.abs(r - q) / 3.2, 0, 1) for q in (R0, (R0 + R1) / 2, R1)]); c = c * (1 - line[..., None]) + INK * line[..., None]
    a = np.clip(R1 + 2 - r, 0, 1) * 255; save(np.dstack([c, a]), 'met_tre', (680, 680), 84)
def ground():
    w, h = 1600, 1200; y, x = np.mgrid[0:h, 0:w].astype(float); c = np.zeros((h, w, 3)) + (9, 30, 27); leaves = [(260, 1010, -38, 1.0), (1330, 180, 148, 1.05), (1420, 1040, -140, .95), (150, 170, 40, .92), (820, 1210, -92, .9), (790, -20, 88, .9)]
    for i, (cx, cy, a, k) in enumerate(leaves):
        t = np.radians(a); u = ((x - cx) * np.cos(t) + (y - cy) * np.sin(t)) / k; v = (-(x - cx) * np.sin(t) + (y - cy) * np.cos(t)) / k; L, B = 620., 205.; q = np.clip(np.abs(u) / L, 0, 1); half = B * np.sqrt(np.clip(1 - q ** 2.4, 0, 1)); d = np.abs(v) - half
        rib = (u * .9 + np.abs(v) * -.55); f = (rib / 26.) % 1; vein = np.clip(1 - np.abs(f - .5) * 9, 0, 1); fold = .5 + .5 * np.cos((f - .5) * 2 * np.pi); m = np.clip(-d / 3, 0, 1); sh = np.clip(1 - np.clip(d, 0, 60) / 60, 0, 1) * (d > 0); c *= (1 - .5 * sh[..., None])
        base = mix((13, 52, 40), (34, 92, 60), np.clip(.30 + .30 * fold + .32 * (v < 0) + .34 * (noise(h, w, 5, 7) - .5), 0, 1)); base = base * (1 - .22 * vein[..., None]) + np.array([70, 128, 80]) * .22 * vein[..., None]; mid = np.clip(1 - np.abs(v) / 7, 0, 1)[..., None]; base = base * (1 - mid * .7) + np.array([112, 156, 92]) * mid * .7
        edge = np.clip(1 - np.abs(d) / 3.4, 0, 1)[..., None]; base = base * (1 - edge) + INK * edge; c = c * (1 - m[..., None]) + base * m[..., None]
    g = np.exp(-(((x - w / 2) / (w * .42)) ** 2 + ((y - h * .47) / (h * .46)) ** 2)); c = c * (.40 + .34 * g)[..., None] + np.array([16, 44, 38]) * .34; save(c * (.95 + .1 * noise(h, w, 40, 50))[..., None], 'nen_la', q=78)
def slab(name, lo, hi, w=240, h=132, rad=34, node=True, body=None):
    """Thanh tre hoặc khung tre, vẽ gấp ba rồi thu lại."""
    Z = 3; W, H = w * Z, h * Z; im = Image.new('L', (W, H)); ImageDraw.Draw(im).rounded_rectangle([3, 3, W - 4, H - 4], rad, fill=255); a = np.asarray(im, float) / 255; y, x = np.mgrid[0:H, 0:W].astype(float); g = noise(H, W, 26, 4)
    if body is None:
        v = np.clip(np.sin((y / H) ** .82 * np.pi), 0, 1); c = mix(lo, hi, np.clip(v * .86 + .22 * (g - .5) + .10, 0, 1)); c = c * (1 + .10 * np.clip(1 - np.abs(y / H - .22) * 9, 0, 1))[..., None]
        if node:
            for nx in (62, W - 62): k = np.clip(1 - np.abs(x - nx - 3 * np.sin(y / H * 3.14)) / 5, 0, 1)[..., None]; c = c * (1 - .55 * k)
    else:
        e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); prof = np.clip(1 - np.abs(e - 20) / 20, 0, 1); al = np.where(np.minimum(x, W - 1 - x) < np.minimum(y, H - 1 - y), y, x); ring = mix(lo, hi, np.clip(prof * .9 + .18 * (g - .5), 0, 1)); inn = np.array(body, float) * (.92 + .16 * noise(H, W, 6, 8))[..., None]; inner = Image.new('L', (W, H)); ImageDraw.Draw(inner).rounded_rectangle([38, 38, W - 39, H - 39], rad - 12, fill=255); i = np.asarray(inner, float)[..., None] / 255
        gl = np.asarray(inner.filter(ImageFilter.GaussianBlur(16)), float)[..., None] / 255; c = ring * (1 - i) + inn * (.55 + .45 * np.clip(gl * 1.6 - .6, 0, 1)) * i; ln = Image.new('L', (W, H)); ImageDraw.Draw(ln).rounded_rectangle([38, 38, W - 39, H - 39], rad - 12, outline=255, width=6); l = np.asarray(ln, float)[..., None] / 255; c = c * (1 - l) + INK * l
    ln = Image.new('L', (W, H)); ImageDraw.Draw(ln).rounded_rectangle([3, 3, W - 4, H - 4], rad, outline=255, width=7); l = np.asarray(ln, float)[..., None] / 255; c = c * (1 - l) + INK * l; save(np.dstack([c, a * 255]), name, (w, h), 90)
tray(); ground()
slab('nut_tre', (150, 108, 44), (250, 226, 160)); slab('nut_la', (22, 84, 48), (110, 186, 92)); slab('nut_ot', (134, 22, 24), (234, 92, 62)); slab('nut_xoai', (184, 96, 14), (255, 208, 92))
slab('khung_tre', (140, 100, 40), (242, 214, 142), 192, 192, 66, body=(20, 62, 50))
