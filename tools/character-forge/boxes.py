"""Hộp bản mở rộng: thay tranh bìa và chữ trên hộp mẫu Cảng Bạc.   python tools/character-forge/boxes.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance, ImageChops

from forge import recolor

ASSETS = Path(__file__).parents[2] / 'web-preview/assets'
LB = ASSETS / 'games/loan-bien'
FONT = 'C:/Windows/Fonts/cambriab.ttf'
S = 3                                                       # dựng ở cỡ gấp ba rồi thu lại cho nét
FRONT = [(176, 156), (731, 109), (731, 927), (176, 960)]    # bốn góc tranh bìa trên hộp mẫu (cỡ x3)
W, H = 560, 820

def warp(src, quad, size):
    w, h = src.size
    A, B = [], []
    for (x, y), (u, v) in zip(quad, [(0, 0), (w, 0), (w, h), (0, h)]):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return src.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(A, float), np.array(B, float)), Image.BICUBIC)

def title(text, size, spacing=0):
    font = ImageFont.truetype(FONT, size)
    box = ImageDraw.Draw(Image.new('L', (9, 9))).multiline_textbbox((0, 0), text, font=font, align='center', spacing=spacing)
    w, h = int(box[2] - box[0]) + 24, int(box[3] - box[1]) + 24
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).multiline_text((12 - box[0], 12 - box[1]), text, font=font, fill=255, align='center', spacing=spacing)
    grad = np.linspace(0, 1, h)[:, None, None]
    face = (np.array([255, 236, 178]) * (1 - grad) + np.array([190, 134, 58]) * grad) * np.ones((h, w, 1))
    out = Image.new('RGBA', (w, h)); dark = m.filter(ImageFilter.MaxFilter(7))
    out.paste((40, 22, 8, 255), (2, 4), dark); out.paste((74, 44, 16, 255), (0, 0), dark)
    out.paste(Image.fromarray(face.astype('uint8')).convert('RGBA'), (0, 0), m)
    return out

def tentacle(cv, pts, r0, r1, base=(58, 92, 84)):
    """Một xúc tu: vệt tròn chạy theo đường cong, sáng ở lưng, giác hút ở bụng."""
    p = np.array(pts, float); n = 420; prev = None
    d = ImageDraw.Draw(cv)
    path = []
    for t in np.linspace(0, 1, n):
        q = p.copy()
        while len(q) > 1: q = q[:-1] * (1 - t) + q[1:] * t
        path.append(q[0])
    path = np.array(path); tang = np.gradient(path, axis=0); tang /= np.linalg.norm(tang, axis=1)[:, None] + 1e-6
    for layer in range(4):
        for i in range(n):
            t = i / n; r = r0 * (1 - t) ** 0.8 + r1; nx, ny = -tang[i][1], tang[i][0]
            k = [1.12, 1.0, 0.66, 0.3][layer]; off = [0, 0, -0.22, -0.46][layer] * r
            c = [(14, 24, 26), tuple(int(b * 0.72) for b in base), base, tuple(min(255, int(b * 1.5 + 22)) for b in base)][layer]
            x, y = path[i][0] + nx * off, path[i][1] + ny * off
            d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], fill=c + (255,))
    step = 0
    for i in range(n):
        t = i / n; r = r0 * (1 - t) ** 0.8 + r1; step += np.linalg.norm(path[i] - path[i - 1]) if i else 0
        if step > r * 0.95 and r > 5:
            step = 0; nx, ny = -tang[i][1], tang[i][0]; x, y = path[i][0] + nx * r * 0.52, path[i][1] + ny * r * 0.52; q = r * 0.3
            d.ellipse([x - q, y - q, x + q, y + q], fill=(196, 160, 138, 255), outline=(74, 52, 50, 255), width=2)
            d.ellipse([x - q * .4, y - q * .4, x + q * .4, y + q * .4], fill=(96, 62, 62, 255))

def scene(path, crop, size=(W, H)):
    im = Image.open(ASSETS / 'platform/hub' / path).convert('RGBA').crop(crop)
    return im.resize(size, Image.LANCZOS)

def bust(cv, name, x, y, size):
    im = Image.open(LB / 'characters' / f'{name}.webp').convert('RGBA').resize((size, size), Image.LANCZOS)
    glow = Image.new('RGBA', im.size, (0, 0, 0, 0)); glow.paste((8, 14, 20, 170), (0, 0), im.getchannel('A').filter(ImageFilter.GaussianBlur(9)))
    cv.alpha_composite(glow, (x, y)); cv.alpha_composite(im, (x, y))

def shade(cv, top=0.55, bottom=0.6):
    a = np.zeros((cv.height, cv.width)); y = np.linspace(0, 1, cv.height)[:, None]
    a = np.maximum(np.clip(1 - y / 0.34, 0, 1) * top, np.clip((y - 0.72) / 0.28, 0, 1) * bottom) * np.ones((1, cv.width))
    cv.alpha_composite(Image.merge('RGBA', [Image.new('L', cv.size, v) for v in (8, 14, 22)] + [Image.fromarray((a * 255).astype('uint8'))]))

def cover_chart():
    cv = scene('hero_loan_bien.webp', (560, 0, 560 + 341, 500))
    bust(cv, 'hc_mai_chart', 104, 250, 430); shade(cv)
    chart = Image.open(ASSETS / 'platform/hub/hero_loan_bien.webp').convert('RGBA').crop((700, 270, 1110, 500)).resize((730, 410), Image.LANCZOS)
    fade = Image.new('L', chart.size, 0); ImageDraw.Draw(fade).rectangle([0, 130, 730, 410], fill=255); fade = fade.filter(ImageFilter.GaussianBlur(46))
    chart.putalpha(ImageChops.multiply(chart.getchannel('A'), fade)); cv.alpha_composite(chart, (0, H - 330), (90, 0, 90 + W, 330))
    return cv

def cover_monsters():
    cv = scene('hero_loan_bien_desktop.webp', (700, 0, 938, 349)); cv = ImageEnhance.Brightness(cv).enhance(1.05)
    tentacle(cv, [(40, 900), (-60, 560), (190, 500), (60, 250), (190, 215)], 46, 5)
    tentacle(cv, [(540, 900), (640, 600), (380, 520), (560, 300), (430, 210)], 50, 5, (66, 84, 100))
    bust(cv, 'sm_ahab', 70, 372, 440)
    tentacle(cv, [(250, 940), (180, 760), (420, 800), (330, 640), (470, 610)], 34, 4)
    shade(cv); return cv

def box(cover, name, short, tint, out):
    im = Image.open(LB / 'expansions/box_dodge_city.webp').convert('RGBA'); size = (im.width * S, im.height * S)
    zone = {'side': [150, 235, 0.15, 1.01, 0.03, 0.8, 0, 1]}
    big = recolor(im, {'zones': zone, 'side': '#%02x%02x%02x' % tint}).resize(size, Image.LANCZOS)
    t = title(name, 78, 4); cover.alpha_composite(t, ((W - t.width) // 2, 48))
    front = warp(cover.convert('RGBA'), FRONT, size)
    m = Image.new('L', size); ImageDraw.Draw(m).polygon(FRONT, fill=255)
    # giữ bốn nẹp góc đồng và khung gỗ của hộp mẫu nằm trên tranh
    a = np.asarray(big.convert('RGB'), float); brass = (a[..., 0] > a[..., 2] * 1.35) & (a[..., 0] > 70)
    keep = np.zeros(brass.shape, bool)
    for poly in ([(145, 140), (265, 130), (145, 275)], [(645, 88), (762, 75), (762, 202)], [(762, 798), (762, 925), (640, 938)], [(145, 882), (265, 995), (145, 1015)]):
        pm = Image.new('L', size); ImageDraw.Draw(pm).polygon(poly, fill=255); keep |= np.asarray(pm) > 0
    m = Image.fromarray(np.where(keep & brass, 0, np.asarray(m)).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))
    big.paste(front, (0, 0), m)
    # cạnh bên và mặt trên: phủ màu mới rồi viết lại tên
    for poly, quad, tsize in (([(27, 262), (134, 296), (134, 862), (29, 812)], [(38, 310), (122, 335), (122, 800), (40, 770)], 60), ([(178, 78), (560, 32), (640, 70), (250, 122)], [(235, 74), (560, 40), (600, 72), (235, 112)], 46)):
        pm = Image.new('L', size); ImageDraw.Draw(pm).polygon(poly, fill=255)
        base = Image.new('RGBA', size, tint + (255,)); tex = big.convert('L').filter(ImageFilter.GaussianBlur(34)).convert('RGBA')
        big.paste(Image.blend(base, tex, 0.22), (0, 0), pm.filter(ImageFilter.GaussianBlur(5)))
        label = title(short, tsize); vertical = tsize == 60
        pad = Image.new('RGBA', (max(label.width, 420), label.height)); pad.alpha_composite(label, ((pad.width - label.width) // 2, 0))
        if vertical: pad = pad.rotate(-90, expand=True)
        w = warp(pad, quad, size); qm = Image.new('L', size); ImageDraw.Draw(qm).polygon(quad, fill=255)
        w.putalpha(ImageChops.multiply(w.getchannel('A'), qm)); big.alpha_composite(w)
    big.putalpha(im.getchannel('A').resize(size, Image.LANCZOS))
    big.resize(im.size, Image.LANCZOS).save(LB / 'expansions' / out, quality=92, method=6)

if __name__ == '__main__':
    box(cover_chart(), 'Hải Đồ\nBí Ẩn', 'Hải Đồ Bí Ẩn', (98, 62, 26), 'box_hidden_chart.webp')
    box(cover_monsters(), 'Thủy Quái\nTrỗi Dậy', 'Thủy Quái', (30, 40, 66), 'box_sea_monsters.webp')
