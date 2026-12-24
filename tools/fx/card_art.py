"""Tranh lá cho Cảng Bạc, Vực Sâu Đen và Ngọc Trai Đen, cùng nét mực và màu nước với bộ tranh gốc.

  RAW=<thư mục ảnh khối> python tools/fx/card_art.py [tên lá...]     ghi vào web-preview/assets/games/loan-bien/cards/art/ (OUT= để xem thử)
Phần lớn được ghép lại từ chính các tranh gốc (súng, kiếm, tàu, thùng, mũ áo). Vài món không có sẵn thì lấy khối 3D
(OUT=<RAW> node tools/render3d/build.mjs items ...) rồi khắc lại thành nét mực gạch bóng.
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
LB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web-preview/assets/games/loan-bien')
ART, OUT, RAW = f'{LB}/cards/art', os.environ.get('OUT') or f'{LB}/cards/art', os.environ.get('RAW', '')
W = 1024 # làm ở cỡ gấp đôi, xuất 512
INK = np.array([44., 33., 24.])

def soft(a, r):
    if r < 1: return a.astype(float)
    n = 2 * r + 1; pad = ((r, r), (r, r)) + ((0, 0),) * (a.ndim - 2); c = np.pad(np.pad(a.astype(float), pad, 'edge'), ((1, 0), (1, 0)) + ((0, 0),) * (a.ndim - 2)).cumsum(0).cumsum(1)
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)
def gauss(a, r): return soft(soft(soft(a, r), r), r)
def noise(rng, n, w=W, h=None):
    return np.asarray(Image.fromarray((rng.random((n, n)) * 255).astype('uint8')).resize((w, h or w), Image.BICUBIC)).astype(float) / 255
def fbm(rng, n=4, oct=5): return sum(noise(rng, n * 2 ** i) / 2 ** i for i in range(oct)) / 1.94
yy, xx = np.mgrid[0:W, 0:W] / W

def paper(rng, wash=(176, 160, 128), at=(.5, .62, .44, .26), power=.55):
    """Giấy cũ, mép ngả nâu, một vệt màu nước loang dưới món đồ, mép vệt đậm hơn như màu khô."""
    base = np.ones((W, W, 3)) * np.array([244., 236., 217.]); edge = np.clip((np.maximum(abs(xx - .5), abs(yy - .5)) - .33) * 2.6, 0, 1)
    base -= np.array([14., 22., 38.]) * (edge * (.5 + .7 * fbm(rng, 5)))[..., None]; base += (noise(rng, 512)[..., None] - .5) * 7 + (noise(rng, 110)[..., None] - .5) * 4
    x, y, w, h = at; d = 1 - np.hypot((xx - x) / w, (yy - y) / h) + (fbm(rng, 7) - .5) * 1.1; body = np.clip(d * 3.2, 0, 1); dry = np.exp(-((d - .06) / .035) ** 2) * .35
    k = (body * (.45 + .4 * fbm(rng, 9)) + dry)[..., None] * power
    return base * (1 - k) + np.array(wash, float) * k

def art(name, size=W):
    """Tranh gốc chia cho màu giấy: phần giấy thành 1, chỉ còn mực và màu. Nhân lên giấy mới là liền nét."""
    im = np.asarray(Image.open(f'{ART}/{name}.webp').convert('RGB').resize((W, W), Image.LANCZOS)).astype(float)
    return im

def lift(im, tone=None):
    ref = np.array(tone or np.percentile(im.reshape(-1, 3), 88, axis=0)); k = im / ref; g = k.min(2, keepdims=True); white = np.clip((g - .90) / .08, 0, 1)
    return np.clip(k * (1 - white) + white, 0, 1.06)

def mask(poly, feather=3, size=(W, W)):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in poly], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(feather))).astype(float) / 255

def move(a, angle=0, scale=1.0, src=(256, 256), dst=(256, 256), flip=False, fill=1.0, squeeze=1.0):
    """Xoay, phóng quanh điểm src (toạ độ tranh 512) rồi đặt vào dst."""
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle)); fx = -1 if flip else 1
    # đích -> nguồn
    A = np.array([[c * fx / scale, s * fx / scale], [-s / (scale * squeeze), c / (scale * squeeze)]]); d = np.array(dst) * 2.; o = np.array(src) * 2. - A @ d
    out = []
    for i in range(a.shape[2] if a.ndim == 3 else 1):
        ch = a[..., i] if a.ndim == 3 else a
        out.append(np.asarray(Image.fromarray(ch.astype('float32'), 'F').transform((W, W), Image.AFFINE, (A[0, 0], A[0, 1], o[0], A[1, 0], A[1, 1], o[1]), Image.BICUBIC, fillcolor=fill)))
    return np.stack(out, -1) if a.ndim == 3 else out[0]

def cut(name, poly, feather=3, tone=None):
    """Cắt một món khỏi tranh gốc: trả về (lớp mực, mặt nạ đục)."""
    m = mask(poly, feather); k = lift(art(name), tone); return k * m[..., None] + (1 - m[..., None]), m

def lay(page, piece, m=None, opaque=0.0, **mv):
    """Đặt món lên giấy. opaque: che phần đã vẽ bên dưới bằng màu giấy trước khi nhân nét."""
    k = move(piece, fill=1.0, **mv) if mv else piece
    if m is not None and opaque:
        mm = (move(m, fill=0.0, **mv) if mv else m)[..., None] * opaque; page = page * (1 - mm) + np.array([242., 233., 213.]) * mm
    return page * k

def tint(k, colour, amount=.6):
    g = k.mean(2, keepdims=True); c = np.array(colour) / 255.; shade = c + (1 - c) * g ** .9; return k * (1 - amount) + shade * g ** .35 * amount

def lines(page, segs, width=3.2, alpha=.9, ink=INK):
    """Nét bút: segs là danh sách đường gấp khúc (toạ độ 512), đầu thon."""
    im = Image.new('L', (W * 2, W * 2), 0); d = ImageDraw.Draw(im)
    for s in segs:
        n = len(s)
        for i in range(n - 1):
            t = (i + .5) / (n - 1); w = max(1, round(width * 2 * (.35 + .65 * math.sin(math.pi * t) ** .6))); d.line([(s[i][0] * 4, s[i][1] * 4), (s[i + 1][0] * 4, s[i + 1][1] * 4)], fill=255, width=w)
            d.ellipse([s[i][0] * 4 - w / 2, s[i][1] * 4 - w / 2, s[i][0] * 4 + w / 2, s[i][1] * 4 + w / 2], fill=255)
    a = np.asarray(im.resize((W, W), Image.LANCZOS)).astype(float)[..., None] / 255 * alpha; return page * (1 - a) + np.array(ink, float) * a

def wash(page, rng, colour, poly, power=.7, feather=10):
    m = mask(poly, feather); d = np.clip(m * 1.5 + (fbm(rng, 10) - .5) * .7 - .25, 0, 1); k = (np.clip(d * 2.4, 0, 1) * (.55 + .5 * fbm(rng, 14)) + np.exp(-((d - .12) / .06) ** 2) * .3 * (m > .02))[..., None] * power
    return page * (1 - k) + page * np.array(colour, float) / 244 * k

def engrave(name, crop=None, size=360, sat=.62, tone=(1.02, .97, .86), gamma=.82, hatch=1.0):
    """Khắc lại khối 3D thành tranh: màu nước nhạt, nét viền to nhỏ, gạch bóng theo chiều sáng. Trả về (lớp nhân, mặt nạ) cỡ W."""
    im = Image.open(f'{RAW}/{name}.webp').convert('RGBA'); im = im.crop(crop) if crop else im; im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    k = size * 2 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); lay_ = Image.new('RGBA', (W, W)); lay_.paste(im, ((W - im.width) // 2, (W - im.height) // 2))
    a = np.asarray(lay_).astype(float); al = np.clip(gauss(a[..., 3] / 255, 1) * 1.4 - .2, 0, 1); rgb = np.where(a[..., 3:] > 30, a[..., :3], 215.); rng = np.random.default_rng(len(name) * 7 + 3)
    smooth = gauss(rgb, 3); lum = smooth.mean(2) / 255; fine = rgb.mean(2) / 255; lo, hi = np.percentile(lum[al > .8], [3, 96]); t = np.clip((lum - lo) / (hi - lo), 0, 1) ** gamma
    g = smooth.mean(2, keepdims=True); hue = np.clip((g + (smooth - g) * sat) / np.maximum(g, 12), .5, 1.7); body = (.36 + .62 * t)[..., None] * hue * np.array(tone); body *= 1 + (fbm(rng, 24)[..., None] - .5) * .34 # màu loang không đều
    def edge(v, r): v = gauss(v, r); return np.hypot(np.roll(v, -2, 1) - np.roll(v, 2, 1), np.roll(v, -2, 0) - np.roll(v, 2, 0))
    press = .55 + .75 * fbm(rng, 18); outer = np.clip(edge(al, 1) * 2.4, 0, 1) * press * 1.25; dog = np.clip((gauss(fine, 5) - gauss(fine, 1)) * 13 - .42, 0, 1) * press; inner = np.clip(edge(lum, 2) * 5.2 - .42, 0, 1) * .8 * press
    wob = fbm(rng, 6) * 26; s1 = np.sin((xx * .62 + yy * .78) * W / 2.15 + wob); s2 = np.sin((xx * .86 - yy * .5) * W / 2.3 + wob); h = np.clip((s1 - .35 - t * 2.3 + .45) * 2.4, 0, 1) * (t < .62) + np.clip((s2 - .45 - t * 4.2 + .5) * 2.4, 0, 1) * (t < .26)
    ink = np.clip(outer + np.maximum(dog, inner) * (al > .5) + h * .62 * hatch * (al > .6), 0, .95)[..., None]; body = np.clip(body, 0, 1.04) * (1 - ink) + INK / 244 * ink
    m = np.maximum(al, np.clip(outer, 0, 1)); return body * m[..., None] + (1 - m[..., None]), al

def ship_fog(page, rng, bands, colour=(236, 238, 230), power=.94):
    """Những dải sương quấn ngang: đục ở giữa, tan ở mép, viền xanh xám như màu nước."""
    n = fbm(rng, 5); n2 = fbm(rng, 9)
    for y, h, p in bands:
        d = 1 - abs(yy - y - (n - .5) * .16) / h + (n2 - .5) * 1.0; d *= np.clip(1.25 - abs(xx - .5) * 2.1, 0, 1) ** .5; k = np.clip(d * 1.9, 0, 1) * p * power; rim = np.exp(-((d - .05) / .05) ** 2) * .30 * p
        page = page * (1 - k[..., None]) + np.array(colour, float) * k[..., None]; page = page * (1 - rim[..., None]) + np.array([128., 148., 152.]) * rim[..., None]
    return page

def curl(cx, cy, r, turns=1.4, start=0., flip=1, n=40): return [(cx + flip * r * (1 - i / n * .86) * math.cos(start + turns * 6.283 * i / n), cy + r * .62 * (1 - i / n * .86) * math.sin(start + turns * 6.283 * i / n)) for i in range(n)]
def wave(x0, x1, y, amp, n=50, ph=0.): return [(x0 + (x1 - x0) * i / n, y + amp * math.sin(i / n * 7 + ph) * math.sin(math.pi * i / n)) for i in range(n + 1)]

# ---------- Súng: thân lấy từ lá Khai Hỏa!, xoay cho nòng nằm ngang rồi thay nòng ----------
def pistol_parts():
    im = Image.fromarray(art('quickdraw').astype('uint8')).rotate(-26, expand=False, center=(W * .5, W * .5), fillcolor=(236, 226, 204), resample=Image.BICUBIC, translate=(94, 0)); return np.asarray(im).astype(float)
# toạ độ lưới là của ảnh xoay mở khung (686); ảnh làm việc dời ngang 40, dọc 87
GX, GY = 40, 87
G = lambda pts: [(x - GX, y - GY) for x, y in pts]
STOCK = [(50, 380), (100, 305), (160, 290), (160, 218), (215, 218), (250, 262), (270, 225), (310, 225), (306, 285), (400, 286), (400, 352), (350, 362), (292, 372), (292, 412), (240, 424), (190, 400), (165, 420), (172, 480), (120, 498), (48, 460)]
MOUTH = [(300, 280), (520, 288), (526, 291), (531, 301), (534, 314), (537, 324), (545, 328), (546, 333), (541, 337), (300, 366)]
def gun(kind):
    k = lift(pistol_parts(), (238, 229, 208)); clean = mask(G(MOUTH), 1); ms = mask(G(STOCK), 2); body = k * ms[..., None] + (1 - ms[..., None]); m = ms.copy()
    def put(src, x, y, w, h, taper=None):
        """Chép một khúc nòng (x0, x1, y0, y1) sang chỗ mới, co giãn cho vừa."""
        nonlocal body, m
        x0, x1, y0, y1 = src; at = np.s_[(y0 - GY) * 2:(y1 - GY) * 2, (x0 - GX) * 2:(x1 - GX) * 2]; size = (round(w * 2), round(h * 2)); fit = lambda a: np.asarray(Image.fromarray(a.astype('float32'), 'F').resize(size, Image.BICUBIC)).astype(float)
        part = np.stack([fit(k[at][..., i]) for i in range(3)], -1); mk = np.clip(fit(clean[at]), 0, 1); v, u = np.mgrid[0:size[1], 0:size[0]]; mk = mk * np.clip(u / 6, 0, 1)
        if taper: mk = mk * gauss(taper(v / size[1], u / size[0]), 1)
        X, Y = round((x - GX) * 2), round((y - GY) * 2); to = np.s_[Y:Y + size[1], X:X + size[0]]; body[to] = body[to] * (1 - mk[..., None]) + part * mk[..., None]; m[to] = np.maximum(m[to], mk)
    steel, mouth, fore, band = (372, 500, 291, 312), (506, 547, 285, 340), (392, 490, 310, 352), (452, 484, 312, 346)
    if kind == 'short': put(fore, 392, 310, 52, 42); put(steel, 372, 291, 74, 21); put(mouth, 440, 285, 38, 54)
    if kind == 'twin': put(steel, 330, 319, 178, 24); put(mouth, 500, 311, 30, 40); put(steel, 340, 290, 178, 24); put(mouth, 510, 282, 30, 40)
    if kind == 'many':
        for y, x1, h in ((338, 484, 17), (322, 494, 18), (305, 500, 19), (288, 496, 18)): put(steel, 344, y, x1 - 344, h); put(mouth, x1 - 5, y - 5, 22, h + 11)
        for x in (372, 446): put(band, x, 284, 20, 76)
    if kind == 'flare': put(fore, 392, 312, 54, 40); put(steel, 340, 289, 104, 25); put(steel, 434, 262, 84, 80, lambda v, u: (abs(v - .5) < .17 + .33 * u ** 1.7).astype(float)); put(mouth, 506, 250, 36, 104)
    return body, m

def ballpiece():
    k = lift(art('iron_plate'), (238, 229, 208)); m = mask([(450.4 + 61.5 * math.cos(t), 136.4 + 45.6 * math.sin(t)) for t in np.linspace(0, 6.283, 90)], 1); return move(k * m[..., None] + 1 - m[..., None], src=(450.4, 136.4), dst=(256, 256), squeeze=1.34), move(m, src=(450.4, 136.4), dst=(256, 256), squeeze=1.34, fill=0.)
def caskpiece():
    """Thùng của lá Cảng Nghỉ, bỏ hai cốc bia và vẽ lại mặt thùng."""
    im = art('watering_hole'); ring = lambda rx, ry: [(228.6 + rx * math.cos(t), 267 + ry * math.sin(t)) for t in np.linspace(0, 6.283, 90)]; lid = mask(ring(49, 9.6), 1)[..., None]; n = fbm(np.random.default_rng(4), 12)[..., None]
    im = im * (1 - lid) + (np.array([176., 134., 92.]) + (n - .5) * 60 - np.clip(268 - yy * 512, 0, 12)[..., None] * 3) * lid; up = mask(ring(53, 13.4), 1) * (yy * 512 < 267); rim = up[..., None] * (1 - lid); im = im * (1 - rim) + np.array([190., 150., 106.]) * rim
    im = lines(im, [ring(49, 9.6)], 1.6); im = lines(im, [ring(53, 13.4)[45:]], 2.2); im = lines(im, [[(x, 267 - 9.4 * (1 - ((x - 228.6) / 49) ** 2) ** .5), (x + 1, 267), (x, 267 + 9.4 * (1 - ((x - 228.6) / 49) ** 2) ** .5)] for x in (194, 211, 228, 246, 263)], 1.2, .8)
    m = np.maximum(mask([(175, 267), (172.5, 285), (169.5, 310), (169, 345), (172, 375), (179, 396), (195, 403), (230, 408), (262, 405), (279, 397), (285.5, 375), (288.5, 345), (288.5, 310), (286, 288), (282, 267)], 1), mask(ring(53.6, 14), 1)); k = lift(im); return k * m[..., None] + 1 - m[..., None], m

# ---------- Từng lá ----------
def derringer(r):
    p = paper(r); b, m = gun('short'); return lay(p, b, m, angle=-24, scale=1.08, src=(228, 268), dst=(256, 262))
def lemat(r):
    p = paper(r); b, m = gun('twin'); return lay(p, b, m, angle=-24, scale=.94, src=(256, 262), dst=(256, 262))
def pepperbox(r):
    p = paper(r); b, m = gun('many'); return lay(p, b, m, angle=-24, scale=.98, src=(242, 262), dst=(254, 262))
def shotgun(r):
    p = paper(r); b, m = gun('flare'); p = lay(p, b, m, angle=-24, scale=.9, src=(256, 262), dst=(240, 276)); ball, bm = ballpiece()
    for x, y, s in ((440, 98, .17), (468, 132, .14), (424, 66, .12), (478, 84, .16), (456, 48, .11), (492, 112, .10)): p = lay(p, ball, bm, 1, scale=s, src=(256, 256), dst=(x - 6, y + 22))
    return lines(p, [[(400 + i * 9, 146 - i * 7 + j * 13) for i in range(5)] for j in range(-1, 3)], 1.3, .6)
def knife(r):
    p = paper(r, at=(.5, .7, .46, .2)); k, m = cut('duel', [(62, 418), (78, 392), (120, 368), (128, 306), (150, 306), (150, 330), (182, 340), (240, 282), (252, 262), (300, 206), (372, 108), (398, 70), (404, 96), (392, 140), (346, 208), (292, 262), (262, 292), (204, 356), (206, 384), (182, 388), (176, 420), (140, 436), (70, 434)], 2)
    for d in (0, 5): p = p * (1 - .05 * gauss(move(m, angle=-14, scale=1.12, src=(236, 256), dst=(268 + d, 282 + d), fill=0.), 12)[..., None])
    return lay(p, k, m, 1, angle=-14, scale=1.12, src=(236, 256), dst=(262, 262))
def howitzer(r):
    p = paper(r, at=(.5, .66, .46, .24)); ball, bm = ballpiece()
    a, b = (134, 176), (374, 338); pts = [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * 216 + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * 330 + t * t * b[1]) for t in np.linspace(0, 1, 200)]
    acc, links = 0, []
    for q0, q1 in zip(pts, pts[1:]):
        acc += math.dist(q0, q1)
        if acc > 17.5: acc = 0; links.append((q1, math.atan2(q1[1] - q0[1], q1[0] - q0[0])))
    im = Image.new('RGBA', (W * 2, W * 2)); d = ImageDraw.Draw(im)
    for side in (1, 0):
        for i, ((x, y), an) in enumerate(links):
            if i % 2 != side: continue
            rx, ry = (15.5, 4.2) if side else (15.5, 9.5); e = lambda k, f: [(x * 4 + (math.cos(u) * rx * k * math.cos(an) - math.sin(u) * ry * f * math.sin(an)) * 4, y * 4 + (math.cos(u) * rx * k * math.sin(an) + math.sin(u) * ry * f * math.cos(an)) * 4) for u in np.linspace(0, 6.283, 40)]
            d.line(e(1, 1), fill=(38, 30, 24, 255), width=26); d.line(e(1, 1), fill=(118, 116, 112, 255), width=15); d.line(e(1.02, 1.05)[20:32], fill=(206, 200, 184, 255), width=6); d.line(e(.98, .95)[2:12], fill=(62, 56, 52, 255), width=6)
    im = np.asarray(im.resize((W, W), Image.LANCZOS)).astype(float); al = im[..., 3:] / 255; p = p * (1 - .22 * gauss(np.roll(al[..., 0], (16, 10), (0, 1)), 8)[..., None]); p = p * (1 - al) + im[..., :3] * al
    for (x, y), s in ((a, 1.12), (b, 1.3)): p = p * (1 - .3 * gauss(move(bm, scale=s, src=(256, 256), dst=(x + 9, y + 15), fill=0.), 10)[..., None]); p = lay(p, ball, bm, 1, scale=s, src=(256, 256), dst=(x, y))
    return p
def harpoon(r):
    p = paper(r, power=.1); k = lift(art('cavalry_carbine')); m = mask([(24, 24), (488, 24), (488, 488), (24, 488)], 16)[..., None]; k = k * m + 1 - m; p = lay(p, k, scale=1.0, src=(256, 256), dst=(226, 272)); a = (366, 176); u = (math.cos(math.radians(-13)), math.sin(math.radians(-13))); v = (-u[1], u[0])
    P = lambda s, t: (a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t)
    def fill(poly, col): nonlocal p; m = mask(poly, 1)[..., None]; p = p * (1 - m) + np.array(col, float) * m
    fill([P(2, -4), P(78, -3.4), P(78, 3.4), P(2, 4)], (158, 116, 74)); fill([P(2, 1), P(78, 1), P(78, 3.4), P(2, 4)], (118, 82, 52)); fill([P(74, -5), P(86, -4), P(86, 4), P(74, 5)], (120, 118, 114)); fill([P(84, -3), P(112, -2.4), P(112, 2.4), P(84, 3)], (142, 142, 140))
    fill([P(104, -13), P(142, 0), P(104, 13), P(113, 0)], (176, 176, 172)); fill([P(113, 0), P(142, 0), P(104, 13)], (112, 112, 112))
    p = lines(p, [[P(2, -4), P(40, -3.8), P(78, -3.4)], [P(2, 4), P(40, 3.8), P(78, 3.4)], [P(74, -5), P(86, -4), P(86, 4), P(74, 5), P(74, -5)], [P(84, -3), P(112, -2.4)], [P(84, 3), P(112, 2.4)], [P(104, -13), P(142, 0), P(104, 13), P(113, 0), P(104, -13)], [P(113, 0), P(130, 0), P(142, 0)]], 2.4)
    rope = [P(80 - i * 2.1, 5 + 34 * math.sin(i / 40 * math.pi) ** .8 + 5 * math.sin(i * .5)) for i in range(41)]; p = lines(p, [rope], 5.2, .95); p = lines(p, [rope], 2.6, .95, (190, 154, 100)); return lines(p, [[P(120 + j * 7, -26 + j * 4 + i * 1.2 - 8), P(140 + j * 7 + i, -30 + j * 4 - 8)] for j in range(3) for i in (0,)] + [[P(118 + j * 8, 26 + j * 2), P(140 + j * 8, 24 + j * 2)] for j in range(3)], 1.2, .6)
def canteen(r):
    p = paper(r, (120, 166, 184), (.5, .74, .42, .2), .85); k, m = caskpiece(); p = lay(p, k, m, 1, scale=1.95, src=(230, 336), dst=(256, 262))
    drop = lambda cx, cy, s: [(cx + s * math.sin(t) * math.sin(t / 2) ** 1.5 * .82, cy - s * math.cos(t)) for t in np.linspace(0, 6.283, 48)]
    for cx, cy, s in ((256, 268, 46), (398, 330, 17), (424, 372, 11), (112, 352, 14)):
        q = drop(cx, cy, s); m1 = mask(q, 2)[..., None]; g = np.clip((yy * 512 - cy + s) / (2 * s), 0, 1)[..., None]; p = p * (1 - m1 * .93) + (np.array([214., 236., 240.]) * (1 - g) + np.array([74., 142., 172.]) * g) * m1 * .93; p = lines(p, [q], 2.8 if s > 30 else 1.8); p = lines(p, [[(cx - s * .42 + math.cos(t) * s * .1, cy + s * .1 + t * s * .16) for t in np.linspace(0, 3, 12)]], 3 if s > 30 else 1.4, .9, (250, 253, 250))
    return p
def barge(r):
    flat = np.ones((W, W, 3)) * np.array([242., 233., 213.]); full = lift(art('mail_coach')); m = mask([(98, 330), (130, 318), (205, 330), (250, 340), (322, 336), (352, 300), (380, 322), (344, 352), (470, 352), (480, 476), (40, 476), (40, 352), (102, 352)], 5)[..., None]; at = dict(src=(230, 400), dst=(256, 356)); p = lay(flat, full * m + 1 - m, scale=1.12, **at); cask, cm = caskpiece()
    q, qm = cut('hc_chest', [(150, 262), (150, 190), (178, 120), (300, 90), (372, 130), (402, 180), (402, 240), (396, 330), (230, 372), (152, 330)], 2)
    for piece, pm, s, src, dst in ((cask, cm, .52, (229, 408), (164, 288)), (cask, cm, .56, (229, 408), (328, 290)), (q, qm, .46, (276, 330), (248, 278))): p = lay(p, piece, pm, 1, scale=s, src=src, dst=dst)
    hull = mask([(98, 338), (190, 352), (322, 350), (352, 330), (344, 402), (120, 402)], 3)[..., None]; p = lay(p, full * hull + 1 - hull, hull[..., 0], 1, scale=1.12, **at); return lay(paper(r, (118, 160, 172), (.5, .7, .44, .2), .5), p / flat, scale=1.0, src=(256, 270), dst=(244, 256))
def mail(r):
    p = paper(r, (150, 176, 180), (.42, .66, .42, .2), .4); k = lift(art('hc_swap')); m = mask([(20, 40), (490, 40), (490, 480), (20, 480)], 14); p = lay(p, k * m[..., None] + 1 - m[..., None], scale=.82, src=(256, 256), dst=(208, 212))
    c, a = (344, 356), math.radians(-9); T = lambda x, y: (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a)); box = [T(-118, -72), T(118, -72), T(118, 72), T(-118, 72)]
    sh = mask([(x + 9, y + 12) for x, y in box], 12)[..., None]; p = p * (1 - sh * .42); mp = art('hc_map_piece'); m = mask(box, 1)[..., None]; tex = gauss(move(mp, scale=1.5, src=(250, 300), dst=c, fill=225.), 16); p = p * (1 - m) + np.clip(tex * .25 + np.array([240., 224., 188.]) * .75 + (fbm(r, 20)[..., None] - .5) * 26, 0, 255) * m
    lo = mask([T(-118, 72), T(0, -6), T(118, 72)], 1)[..., None]; p = p * (1 - lo * .1); flap = mask([T(-118, -72), T(118, -72), T(6, 22), T(-6, 22)], 1)[..., None]; fs = mask([T(-114, -62), T(114, -62), T(6, 32), T(-6, 32)], 7)[..., None]; p = p * (1 - fs * (1 - flap) * .34)
    p = lines(p, [box + box[:1]], 3.4); p = lines(p, [[T(-118, -72), T(-60, -24), T(-6, 22), T(6, 22), T(60, -24), T(118, -72)]], 3); p = lines(p, [[T(-118, 72), T(-70, 38), T(-24, 8)], [T(118, 72), T(70, 38), T(24, 8)]], 2.2); p = lines(p, [[T(-112 + i * 7, -66 + i * 5.6), T(-100 + i * 7, -66 + i * 5.6 - 4)] for i in range(12)] + [[T(112 - i * 7, 66 - i * 4.4), T(112 - i * 7, 48 - i * 4.4)] for i in range(9)], 1.3, .6)
    seal = np.asarray(Image.open(f'{LB}/../../platform/hub/ui_badge_hot.webp').convert('RGBA')).astype(float) if os.path.exists(f'{LB}/../../platform/hub/ui_badge_hot.webp') else None; ring = [T(math.cos(t) * (27 + 2.4 * math.sin(t * 7) + 1.6 * math.sin(t * 11 + 1)), 20 + math.sin(t) * (27 + 2.4 * math.sin(t * 7))) for t in np.linspace(0, 6.283, 70)]
    s = mask([(x + 3, y + 5) for x, y in ring], 5)[..., None]; p = p * (1 - s * .5); s = mask(ring, 1)[..., None]; cx, cy = T(0, 20); lit = np.clip(.62 - ((xx * 512 - cx) * .45 + (yy * 512 - cy) * .7) / 60, 0, 1)[..., None]; p = p * (1 - s) + (np.array([122., 26., 30.]) * (1 - lit) + np.array([206., 62., 56.]) * lit) * s
    circ = lambda R: [T(math.cos(t) * R, 20 + math.sin(t) * R) for t in np.linspace(0, 6.283, 50)]; p = lines(p, [ring], 2.6); p = lines(p, [circ(18)], 2, .7, (92, 16, 20)); return lines(p, [[T(0, 9), T(0, 20), T(0, 32)], [T(-6, 14), T(0, 14), T(6, 14)], [T(-10, 23), T(-7, 30), T(0, 33), T(7, 30), T(10, 23)]], 2.6, .85, (92, 16, 20))
def portrait(name):
    im = Image.open(f'{LB}/roles/{name}.webp').convert('RGBA').resize((W, W), Image.LANCZOS); a = np.asarray(im).astype(float); return a[..., :3], np.clip(gauss(a[..., 3] / 255, 1) * 1.3 - .15, 0, 1)
def paint2ink(rgb, al, sat=.56, lift_=1.0):
    """Ảnh sơn của thẻ vai chuyển thành màu nước nhạt có nét mực."""
    r = np.random.default_rng(5); rgb = gauss(rgb, 2); al = np.clip(gauss(al, 2) * 1.5 - .25, 0, 1); s = gauss(rgb, 2); lum = s.mean(2) / 255; g = s.mean(2, keepdims=True); t = np.clip(lum * 1.55 * lift_ + .16, 0, 1) ** .72; hue = np.clip((g + (s - g) * sat) / np.maximum(g, 14), .45, 1.75); body = np.clip(t[..., None] * hue * np.array([1.02, .98, .9]), 0, 1.03) * (1 + (fbm(r, 24)[..., None] - .5) * .24)
    f = rgb.mean(2) / 255; dog = np.clip((gauss(f, 5) - gauss(f, 1)) * 16 - .45, 0, 1); e = np.hypot(np.roll(al, -3, 1) - np.roll(al, 3, 1), np.roll(al, -3, 0) - np.roll(al, 3, 0)); wob = fbm(r, 6) * 22; h = np.clip((np.sin((xx * .6 + yy * .8) * W / 2.2 + wob) - .2 - lum * 6) * 2, 0, 1) * (lum < .2) * .45
    ink = np.clip(dog + np.clip(e * 1.3, 0, 1) * (.7 + .5 * fbm(r, 18)) + h * al, 0, .94)[..., None]; body = body * (1 - ink) + INK / 244 * ink; return body * al[..., None] + 1 - al[..., None]
K = 512 / 640
def hat(r):
    p = paper(r, at=(.52, .72, .4, .13)); rgb, al = portrait('role_marshal'); al = al * mask([(x * K, y * K) for x, y in [(150, 5), (250, 5), (300, 30), (370, 34), (396, 30), (430, 60), (462, 130), (452, 146), (425, 160), (398, 162), (368, 150), (335, 144), (300, 150), (268, 172), (240, 184), (205, 176), (155, 150), (156, 130), (222, 84), (160, 34)]], 2); k = paint2ink(rgb, al, lift_=1.15)
    p = p * (1 - .3 * gauss(move(al, scale=1.62, src=(250, 76), dst=(268, 262), fill=0., squeeze=.9), 14)[..., None]); return lay(p, k, al, 1, scale=1.62, src=(247, 78), dst=(256, 246))
def coat(r):
    p = paper(r, at=(.5, .6, .46, .34), power=.4); rgb, al = portrait('role_marshal'); fade = np.clip((1 - yy) * 7 - .3 + (fbm(r, 8) - .5) * .9, 0, 1); k = paint2ink(rgb, al * fade, lift_=1.15); return lay(p, k, al * fade, 1, scale=1.0, src=(256, 270), dst=(256, 262))
def shield(r):
    p = paper(r); k, m = engrave('dc_iron_shield', size=372, gamma=.9, sat=.36, tone=(.97, .9, .8)); p = p * (1 - .34 * gauss(np.roll(m, (26, 16), (0, 1)), 12)[..., None]); p = lay(p, k, m, 1); b, bm = ballpiece(); p = lines(p, [[(300 + math.cos(t) * a, 214 + math.sin(t) * a) for a in (R, R * 1.5, R * 2)] for t, R in ((-.5, 34), (-.1, 38), (.35, 34), (-1.1, 34), (-1.8, 32), (1.0, 32), (1.8, 30), (2.6, 30), (-2.5, 30))], 2.6, .85); return lay(p, b, bm, 1, scale=.62, src=(256, 256), dst=(312, 206))
def over_map(r, name, size, dst=(256, 250), **kw):
    p = paper(r, power=.35); mp = lift(art('hc_map_piece')); p = lay(p, np.clip(mp * .5 + .5, 0, 1.02), scale=1.12, src=(256, 250), dst=(256, 268)); k, m = engrave(name, size=size, **kw); k, m = move(k, dst=dst), move(m, dst=dst, fill=0.); p = p * (1 - .42 * gauss(np.roll(m, (22, 14), (0, 1)), 11)[..., None]); return lay(p, k, m, 1)
def bible(r): return over_map(r, 'dc_bible', 330, gamma=.75)
def sextant(r): return over_map(r, 'dc_silver_plate', 350, gamma=.85, sat=.6)
def barnacle(r):
    p = paper(r, (118, 160, 172), (.5, .7, .48, .26), .8); k, m = engrave('vos_rattlesnake', size=400, gamma=.95, sat=.38, tone=(1., .95, .87)); p = p * (1 - .32 * gauss(np.roll(m, (24, 12), (0, 1)), 12)[..., None]); return lay(p, k, m, 1)
def pearl(r):
    p = paper(r, (118, 160, 172), (.5, .7, .46, .2), .8); k, m = engrave('sm_black_pearl', size=380, gamma=.95, sat=.45); p = p * (1 - .34 * gauss(np.roll(m, (22, 10), (0, 1)), 12)[..., None]); p = lay(p, k, m, 1); b, bm = ballpiece(); return lay(p, tint(b, (52, 66, 84), .45), bm, 1, scale=1.1, src=(256, 256), dst=(255, 254))
def flare(r):
    p = paper(r, (150, 140, 122), (.42, .8, .34, .13), .6); c = (318, 150); rad = np.hypot(xx * 512 - c[0], yy * 512 - c[1]); ang = np.arctan2(yy * 512 - c[1], xx * 512 - c[0]); g = np.clip(1 - rad / (150 + 34 * (fbm(r, 9) - .5) * 2), 0, 1)[..., None]
    p = p * (1 - g * .75) + np.array([246., 178., 84.]) * g * .75; spike = 62 + 42 * np.abs(np.cos(ang * 4.5 + .3)) ** 5 + 24 * np.abs(np.cos(ang * 9 + 1)) ** 7; s = np.clip((spike - rad) / 8, 0, 1)[..., None]; p = p * (1 - s) + (np.array([255., 226., 128.]) * np.clip(rad / 60, 0, 1)[..., None] + np.array([255., 252., 232.]) * (1 - np.clip(rad / 60, 0, 1)[..., None])) * s
    e = [(c[0] + math.cos(t) * q, c[1] + math.sin(t) * q) for t in np.linspace(-math.pi, math.pi, 400) for q in (62 + 42 * abs(math.cos(t * 4.5 + .3)) ** 5 + 24 * abs(math.cos(t * 9 + 1)) ** 7,)]; p = lines(p, [e], 1.8, .85, (150, 74, 26)); rr = np.random.default_rng(3); p = lines(p, [[(c[0] + math.cos(t) * a, c[1] + math.sin(t) * a) for a in (R, R + L * .5, R + L)] for t, R, L in zip(rr.uniform(0, 6.283, 30), rr.uniform(108, 140, 30), rr.uniform(10, 40, 30))], 1.7, .75)
    b, m = gun('short'); return lay(p, b, m, 1, angle=-62, scale=.76, src=(400, 228), dst=(308, 186))
def ghost(r):
    p = paper(r, (112, 168, 152), (.5, .5, .5, .4), .5); k = lift(art('express_line')); m = mask([(30, 30), (352, 30), (352, 270), (365, 330), (500, 345), (500, 490), (30, 490)], 9); k = k * m[..., None] + 1 - m[..., None]; g = k.mean(2, keepdims=True); t = np.clip(g, 0, 1); col = np.array([18., 58., 60.]) * (1 - t) + np.array([206., 244., 224.]) * t; col = col / np.array([226., 240., 226.]); k = np.where(g > .97, 1., col * .9 + k * .1); p = lay(p, k, scale=1.1, src=(236, 270), dst=(256, 262))
    p = ship_fog(p, r, [(.80, .10, .95), (.62, .045, .55), (.30, .035, .4)], (222, 240, 230)); return lines(p, [curl(112, 386, 26), curl(396, 372, 30, flip=-1), wave(70, 250, 404, 6), wave(270, 440, 412, 6, ph=2), curl(330, 420, 18, start=1)], 1.6, .5, (44, 92, 88))
def fog(r):
    p = paper(r, (150, 172, 178), (.5, .52, .5, .4), .5); k = lift(art('hc_swap')); m = mask([(20, 30), (492, 30), (492, 490), (20, 490)], 14); k = k * m[..., None] + 1 - m[..., None]; p = lay(p, 1 - (1 - k) * .8, flip=True, scale=1.0, src=(256, 256), dst=(256, 246))
    p = ship_fog(p, r, [(.74, .13, 1.), (.50, .06, .9), (.27, .045, .72)]); return lines(p, [curl(96, 372, 34), curl(418, 388, 36, flip=-1), curl(404, 246, 26, flip=-1), curl(110, 254, 24), curl(250, 398, 28, start=1.), curl(150, 138, 18), wave(60, 300, 412, 7), wave(210, 460, 350, 7, ph=1.4), wave(100, 330, 270, 6, ph=2.2), wave(180, 420, 150, 5, ph=.6)], 1.9, .62, (84, 104, 110))
def bounty(r):
    p = paper(r, (150, 172, 178), (.5, .52, .46, .34), .35); k = lift(art('saddle_horse')); sail = mask([(136, 168), (250, 178), (372, 194), (392, 236), (396, 290), (380, 352), (330, 338), (260, 326), (160, 366), (176, 300), (160, 230)], 5)[..., None]; dark = np.clip(k.mean(2, keepdims=True), 0, 1) ** 1.6; k = k * (1 - sail) + (np.array([.13, .12, .12]) + dark * np.array([.24, .22, .21])) * sail; p = lay(p, k, scale=1.08, src=(258, 262), dst=(256, 262))
    im = Image.open(f'{RAW}/vos_bounty.webp').convert('RGBA'); w = im.width; q, m = engrave('vos_bounty', crop=(round(w * .42), round(w * .22), round(w * .84), round(w * .62)), size=190, hatch=.5); src = np.asarray(im.crop((round(w * .42), round(w * .22), round(w * .84), round(w * .62)))).astype(float)
    # hộp sọ trắng: chỉ giữ phần sáng của khối 3D
    lum = gauss(np.clip(q.mean(2), 0, 1), 1); keep = np.clip((lum - .55) * 7, 0, 1) * m; sk = np.array([238., 226., 200.]) * np.clip(lum, 0, 1)[..., None] ** .8; mv = dict(angle=4, scale=1.0, src=(256, 256), dst=(284, 272)); a = move(keep, fill=0., **mv)[..., None]; return p * (1 - a) + move(sk, fill=0., **mv) * a
CARDS = {'dc_derringer': derringer, 'vos_lemat': lemat, 'dc_pepperbox': pepperbox, 'vos_shotgun': shotgun, 'dc_knife': knife, 'dc_howitzer': howitzer, 'dc_buffalo_bill': harpoon, 'dc_canteen': canteen, 'dc_conestoga': barge, 'dc_pony_express': mail, 'dc_sombrero': hat, 'dc_ten_gallon': coat, 'dc_iron_shield': shield, 'dc_bible': bible, 'dc_silver_plate': sextant, 'vos_rattlesnake': barnacle, 'sm_black_pearl': pearl, 'dc_can_can': flare, 'vos_ghost': ghost, 'dc_hideout': fog, 'vos_bounty': bounty}
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore')
    for n in sys.argv[1:] or CARDS:
        img = np.clip(CARDS[n](np.random.default_rng(sum(map(ord, n)))), 0, 255).astype('uint8'); Image.fromarray(img).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=88, method=6); print(n, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')
