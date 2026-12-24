"""Ba tranh lá vẽ riêng: La Bàn Vàng, Mảnh Hải Đồ, Ngọc Trai Đen.   python tools/character-forge/props.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from forge import ART, ROOT

SIZE = 512
paper = lambda: Image.open(ART / 'cards/art/duel.webp').convert('RGBA').crop((0, 0, 512, 60)).resize((SIZE, SIZE)).filter(ImageFilter.GaussianBlur(16))

def drop(cv, im, x, y, blur=12):
    sh = Image.new('RGBA', cv.size, (0, 0, 0, 0)); sh.paste((70, 48, 26, 120), (x + 8, y + 14), im.getchannel('A')); cv.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur))); cv.alpha_composite(im, (x, y))

def compass():
    back = Image.open(ART / 'cards/art/deck_back.webp').convert('RGBA'); c = back.crop((130, 220, 410, 500)).resize((320, 320), Image.LANCZOS)
    m = Image.new('L', c.size, 0); ImageDraw.Draw(m).ellipse([26, 26, 294, 294], fill=255); c.putalpha(m)
    case = Image.new('RGBA', (360, 360)); d = ImageDraw.Draw(case)
    for i in range(46):
        k = i / 45; d.ellipse([i, i, 359 - i, 359 - i], fill=(int(96 + 130 * np.sin(k * 3.1)), int(62 + 110 * np.sin(k * 3.1)), int(20 + 60 * np.sin(k * 3.1)), 255))
    d.ellipse([0, 0, 359, 359], outline=(52, 32, 12, 255), width=4); case.alpha_composite(c, (20, 20)); d.ellipse([44, 44, 315, 315], outline=(52, 32, 12, 255), width=4)
    cv = paper(); ring = Image.new('RGBA', (90, 90)); ImageDraw.Draw(ring).ellipse([6, 6, 84, 84], outline=(150, 106, 40, 255), width=13); ImageDraw.Draw(ring).ellipse([6, 6, 84, 84], outline=(60, 38, 14, 255), width=3)
    drop(cv, ring, 211, 24); drop(cv, case, 76, 92); return cv

def chart():
    src = Image.open(ROOT / 'web-preview/assets/platform/hub/hero_loan_bien.webp').convert('RGBA').crop((740, 320, 950, 490)).resize((420, 340), Image.LANCZOS)
    rng = np.random.default_rng(4); pts = []
    for (x0, y0), (x1, y1) in zip([(14, 20), (404, 12), (408, 326), (12, 330)], [(404, 12), (408, 326), (12, 330), (14, 20)]):
        for t in np.linspace(0, 1, 15)[:-1]: pts.append((x0 + (x1 - x0) * t + rng.normal(0, 5), y0 + (y1 - y0) * t + rng.normal(0, 5)))
    m = Image.new('L', src.size, 0); ImageDraw.Draw(m).polygon(pts, fill=255); src.putalpha(m); ImageDraw.Draw(src).line(pts + pts[:1], fill=(92, 58, 26, 255), width=4)
    cv = paper(); r = src.rotate(7, expand=True, resample=Image.BICUBIC); drop(cv, r, (SIZE - r.width) // 2, (SIZE - r.height) // 2); return cv

def pearl():
    cv = paper(); shell = Image.new('RGBA', (400, 260)); d = ImageDraw.Draw(shell)
    for i in range(9):
        a = np.pi * (i + 0.5) / 9; x = 200 - 190 * np.cos(a); y = 236 - 205 * np.sin(a)
        d.polygon([(200, 240), (200 - 190 * np.cos(a - 0.19), 236 - 205 * np.sin(a - 0.19)), (x, y - 14), (200 - 190 * np.cos(a + 0.19), 236 - 205 * np.sin(a + 0.19))], fill=(214 - i % 2 * 26, 196 - i % 2 * 26, 170 - i % 2 * 22, 255), outline=(84, 60, 40, 255), width=3)
    d.ellipse([20, 196, 380, 258], fill=(188, 166, 138, 255), outline=(84, 60, 40, 255), width=4); drop(cv, shell, 56, 168)
    n = 190; y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1; r2 = x * x + y * y; z = np.sqrt(np.clip(1 - r2, 0, 1))
    lit = np.clip(-0.5 * x - 0.62 * y + 0.6 * z, 0, 1); rim = np.clip(1 - z, 0, 1) ** 2
    rgb = np.stack([26 + 70 * lit + 60 * rim, 26 + 78 * lit + 44 * rim, 44 + 104 * lit + 90 * rim], -1) + (lit ** 26)[..., None] * 190
    p = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip((1 - r2) * 60, 0, 1) * 255]).astype('uint8')); drop(cv, p, 161, 200); return cv

for name, fn in (('hc_compass', compass), ('hc_map_piece', chart), ('sm_black_pearl', pearl)):
    fn().convert('RGB').save(ART / 'cards/art' / f'{name}.webp', quality=88, method=6)
