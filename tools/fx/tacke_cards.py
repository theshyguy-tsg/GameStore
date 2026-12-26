"""Ghép bộ lá bài Tắc Kè từ các khối đã dựng:
  OUT=<thư mục tạm> SIZE=640 SPP=20 node tools/render3d/build.mjs tacke
  python tools/fx/tacke_cards.py <thư mục tạm>
Mỗi lá 280 x 392: nền in họa tiết chìm của chất, viền tre, dáng chất ở giữa, số ở giữa và hai góc. Góc trái trên luôn đọc được khi xếp quạt."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; ROOT = 'web-preview/assets/games/tac-ke'; OUT = f'{ROOT}/cards'; ONLY = sys.argv[2] if len(sys.argv) > 2 else None; os.makedirs(OUT, exist_ok=True)
if not ONLY: # mỗi chất một tiến trình cho nhanh
    import subprocess; sys.exit(max(p.wait() for p in [subprocess.Popen([sys.executable, __file__, SRC, k]) for k in ('ot', 'xoai', 'la', 'nuoc', 'khac')]))
W, H, Z = 280, 392, 2  # vẽ gấp đôi rồi thu lại
w, h = W * Z, H * Z; rng = np.random.default_rng(7)
SUIT = {'ot': ((150, 26, 30), (206, 54, 42)), 'xoai': ((196, 112, 18), (240, 170, 44)), 'la': ((22, 88, 52), (58, 142, 72)), 'nuoc': ((16, 66, 122), (42, 124, 186))}
INK = (30, 18, 12)
_c = {}
def art(n):
    if n not in _c:
        im = Image.open(f'{SRC}/{n}.webp').convert('RGBA'); _c[n] = im.crop(im.getbbox())
    return _c[n]
def fit(im, bw, bh): k = min(bw / im.width, bh / im.height); return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
def noise(sx, sy, k=4):
    out = np.zeros((h, w))
    for i in range(k):
        g = rng.random((max(2, sy * 2 ** i), max(2, sx * 2 ** i))); out += np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255 / 2 ** i
    return (out - out.min()) / (out.max() - out.min())
def rounded(r, inset=0):
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).rounded_rectangle([inset, inset, w - 1 - inset, h - 1 - inset], r, fill=255); return m
def drop(cv, im, cx, cy, sh=9, a=0.5):
    """Dán khối kèm bóng đổ mềm."""
    x, y = round(cx - im.width / 2), round(cy - im.height / 2); s = Image.new('L', (w, h)); s.paste(im.getchannel('A'), (x + sh // 2, y + sh)); s = s.filter(ImageFilter.GaussianBlur(sh * 0.7)).point(lambda v: int(v * a))
    cv.paste(Image.new('RGB', (w, h), INK), (0, 0), s); cv.paste(im, (x, y), im)
def base(c0, c1, motif=None):
    """Mặt sơn: chuyển sáng từ trên trái, vết cọ xiên, họa tiết in chìm xếp so le."""
    y, x = np.mgrid[0:h, 0:w]; t = np.clip(1.05 - np.hypot((x - w * .38) / w, (y - h * .30) / h) * 1.05 + (noise(4, 26) - .5) * .34 + (noise(60, 6) - .5) * .12, 0, 1)[..., None]
    a = np.array(c0) * (1 - t) + np.array(c1) * t
    if motif is not None:
        m = np.zeros((h, w)); ms = fit(motif.rotate(18, expand=True, resample=Image.BICUBIC), 78, 78); al = ms.getchannel('A'); inner = al.filter(ImageFilter.MinFilter(9)); ring = np.asarray(al, float) - np.asarray(inner, float) * 0.55
        for r in range(-1, 9):
            for q in range(-1, 7):
                X, Y = q * 104 + (r % 2) * 52 - 10, r * 98 - 20; sx, sy = max(0, -X), max(0, -Y); ex, ey = min(ms.width, w - X), min(ms.height, h - Y)
                if ex > sx and ey > sy: m[Y + sy:Y + ey, X + sx:X + ex] = np.maximum(m[Y + sy:Y + ey, X + sx:X + ex], ring[sy:ey, sx:ex])
        m = (m / 255 * (0.10 + 0.14 * noise(10, 14)))[..., None]; a = a * (1 - m) + np.array([255, 240, 200]) * m
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def frame(cv, tint):
    """Viền tre: thanh sáng có mắt tre, nét mực hai bên."""
    y, x = np.mgrid[0:h, 0:w]; edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); n = noise(6, 40)
    along = np.where(np.minimum(x, w - 1 - x) < np.minimum(y, h - 1 - y), y, x); knot = np.abs((along % 131) - 65) < 3.2
    prof = np.clip(1 - np.abs(edge - 13) / 13, 0, 1); col = np.array([150, 112, 48])[None, None] * (1 - prof[..., None]) + np.array([240, 216, 146])[None, None] * prof[..., None]; col = col * (0.86 + 0.24 * n[..., None]); col[knot] = col[knot] * 0.62
    outer, inner = np.asarray(rounded(40), float) / 255, np.asarray(rounded(24, 25), float) / 255; img = np.asarray(cv, float); ring = (1 - inner)[..., None]; img = img * (1 - ring) + col * ring
    gl = np.asarray(rounded(24, 25).filter(ImageFilter.GaussianBlur(13)), float) / 255; sh = np.clip(inner * (1 - gl) * 1.1, 0, .55)[..., None]; img = img * (1 - sh) + np.array(tint) * 0.35 * sh
    im = Image.fromarray(np.clip(img, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); d.rounded_rectangle([25, 25, w - 26, h - 26], 24, outline=INK, width=4); d.rounded_rectangle([0, 0, w - 1, h - 1], 40, outline=INK, width=5)
    im = im.convert('RGBA'); im.putalpha(rounded(40)); return im
def plain(im):
    """Dáng chất một màu kem viền mực, để đọc được trên nền cùng màu."""
    a = im.getchannel('A'); n = Image.new('RGBA', im.size, (250, 240, 204, 255)); n.putalpha(a.filter(ImageFilter.MinFilter(3))); e = Image.new('RGBA', (im.width + 10, im.height + 10)); b = Image.new('L', e.size); b.paste(a, (5, 5)); e.paste(Image.new('RGBA', e.size, INK + (255,)), (0, 0), b.filter(ImageFilter.MaxFilter(7))); e.alpha_composite(n, (5, 5)); return e
def corners(cv, big, small=None):
    """Số và dáng chất nhỏ ở góc trái trên, xoay ngược ở góc phải dưới."""
    lay = Image.new('RGBA', (w, h)); g = fit(big, 112, 116); s = Image.new('L', (w, h)); x, y = 90 - g.width // 2, 98 - g.height // 2
    s.paste(g.getchannel('A'), (x + 2, y + 6)); lay.paste(Image.new('RGBA', (w, h), INK + (255,)), (0, 0), s.filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * .6))); lay.alpha_composite(g, (x, y))
    if small is not None: k = plain(fit(small, 52, 56)); lay.alpha_composite(k, (90 - k.width // 2, 200 - k.height // 2))
    cv = cv.convert('RGBA'); cv.alpha_composite(lay); cv.alpha_composite(lay.rotate(180)); return cv.convert('RGB')
def save(im, name, q=86):
    im = im.resize((W, H), Image.LANCZOS); p = f'{OUT}/{name}.webp'; im.save(p, quality=q, method=6); return os.path.getsize(p)
def ghost(im, a): im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: int(v * a))); return im
total = 0
def quad(names):
    """Nền bốn màu: bốn cánh chéo quanh tâm, cho lá đổi màu."""
    y, x = np.mgrid[0:h, 0:w]; a = np.arctan2((y - h / 2) / h, (x - w / 2) / w) + 0.10 * np.sin(np.hypot(x - w / 2, y - h / 2) / 38); k = (np.floor((a + np.pi * 1.25) / (np.pi / 2)).astype(int)) % 4; out = np.zeros((h, w, 3)); line = np.zeros((h, w), bool)
    for i, c in enumerate(names): b = np.asarray(base(*SUIT[c], motif=art(c)), float); out[k == i] = b[k == i]
    line[:, 1:] |= k[:, 1:] != k[:, :-1]; line[1:] |= k[1:] != k[:-1]; ln = np.asarray(Image.fromarray((line * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)), float)[..., None] / 255
    return Image.fromarray((out * (1 - ln) + np.array(INK) * ln).astype('uint8'))
for c, (c0, c1) in SUIT.items():
    if ONLY != c: continue
    ground = base(c0, c1, art(c))
    for k in [str(i) for i in range(10)] + ['mat', 'quay', 'hai', 'mua', 'qua']:
        cv = ground.copy(); em = art(c)
        if k.isdigit():
            drop(cv, fit(em, 392, 500), w / 2, h / 2, 14, .55); drop(cv, fit(art(f'so_{k}'), 236, 292), w / 2, h / 2 + (16 if c in ('nuoc', 'xoai') else 0), 10, .75); cv = corners(cv, art(f'so_{k}'), em)
        else:
            glyph = {'mat': 'mat', 'quay': 'quay', 'hai': 'hai', 'mua': 'mua', 'qua': 'qua'}[k]; drop(cv, ghost(fit(em, 430, 560), .34), w / 2, h / 2, 1, 0); drop(cv, fit(art(glyph), 352, 372), w / 2, h / 2, 14, .6)
            if k == 'hai': drop(cv, fit(art('cong_2'), 250, 180), w / 2, h / 2, 10, .8)
            cv = corners(cv, art('cong_2') if k == 'hai' else art(glyph), em)
        total += save(frame(cv, c0), f'{c}_{k}')
if ONLY != 'khac': sys.exit(0)
order = ['ot', 'xoai', 'la', 'nuoc']
for k, pic in {'doi': 'con_mau', 'bon': 'con_luoi', 'khien': 'khien', 'bao': 'bao'}.items():
    cv = quad(order) if k != 'khien' else base((36, 60, 40), (92, 130, 78), art('la')); y, x = np.mgrid[0:h, 0:w]
    disc = Image.new('L', (w, h)); ImageDraw.Draw(disc).ellipse([w / 2 - 206, h / 2 - 206, w / 2 + 206, h / 2 + 206], fill=255); dk = base((40, 28, 22), (92, 66, 44)); sh = disc.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .6)); cv.paste(Image.new('RGB', (w, h), INK), (0, 8), sh); cv.paste(dk, (0, 0), disc)
    ImageDraw.Draw(cv).ellipse([w / 2 - 206, h / 2 - 206, w / 2 + 206, h / 2 + 206], outline=(226, 196, 122), width=8); ImageDraw.Draw(cv).ellipse([w / 2 - 212, h / 2 - 212, w / 2 + 212, h / 2 + 212], outline=INK, width=5)
    drop(cv, fit(art(pic), 440 if k in ('doi', 'bon') else 330, 340), w / 2, h / 2 - (4 if k != 'bon' else 26), 14, .6)
    if k == 'bon': drop(cv, fit(art('bon'), 230, 150), w / 2, h / 2 + 150, 10, .7)
    cv = corners(cv, art('cong_4') if k == 'bon' else art({'doi': 'con_mau', 'khien': 'khien', 'bao': 'bao'}[k])); total += save(frame(cv, (40, 28, 22)), k)
# Mặt lưng: con tắc kè cuộn mình trên nền lá rừng
cv = base((14, 46, 40), (30, 86, 68), art('la')); drop(cv, ghost(fit(art('la'), 520, 640), .55), w / 2, h / 2, 4, .4); disc = Image.new('L', (w, h)); ImageDraw.Draw(disc).ellipse([w / 2 - 190, h / 2 - 190, w / 2 + 190, h / 2 + 190], fill=255); cv.paste(base((150, 96, 26), (236, 184, 82)), (0, 0), disc); ImageDraw.Draw(cv).ellipse([w / 2 - 194, h / 2 - 194, w / 2 + 194, h / 2 + 194], outline=INK, width=6)
drop(cv, fit(art('con'), 420, 360), w / 2, h / 2, 12, .55); total += save(frame(cv, (14, 46, 40)), 'lung')
# Hình rời: bốn chất để chọn màu, con tắc kè cho phòng chờ và bàn chơi
for n, side in {**dict.fromkeys(order, 160), 'con': 420, 'con_ot': 420, 'con_xoai': 420, 'con_nuoc': 420, 'con_mau': 420, 'con_ngu': 420, 'con_luoi': 420}.items():
    im = art(n); k = side / max(im.size); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f"{ROOT}/{'con_la' if n == 'con' else n}.webp", quality=88, method=6)  # con.* là tên Windows cấm
