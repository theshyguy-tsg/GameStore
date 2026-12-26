"""Hộp Tắc Kè trên kệ sảnh: vẽ ba mặt phẳng rồi uốn phối cảnh.  python tools/fx/tacke_box.py <ảnh chữ nền trong>
Chữ dựng từ phông Baloo 2 (giấy phép mở OFL) bằng trình duyệt, xem docs/games/TAC_KE.md."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = 'web-preview/assets/games/tac-ke'; OUT = 'web-preview/assets/platform/hub/boxes/tac-ke'; INK = (30, 18, 12)
import os; os.makedirs(OUT, exist_ok=True)
name = Image.open(sys.argv[1]).convert('RGBA'); name = name.crop(name.getbbox()); load = lambda n: Image.open(f'{R}/{n}.webp').convert('RGBA')
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def drop(cv, im, x, y, s=12):
    a = Image.new('L', cv.size); a.paste(im.getchannel('A'), (x + 6, y + s)); a = a.filter(ImageFilter.GaussianBlur(s * .8)).point(lambda v: int(v * .6)); cv.paste(Image.new('RGB', cv.size, INK), (0, 0), a); cv.paste(im, (x, y), im)
def bamboo(cv, t=26):
    w, h = cv.size; y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); al = np.where(np.minimum(x, w - 1 - x) < np.minimum(y, h - 1 - y), y, x); p = np.clip(1 - abs(e - t / 2) / (t / 2), 0, 1)[..., None]; c = np.array([140, 100, 40]) * (1 - p) + np.array([242, 216, 146]) * p; c[abs(al % 150 - 75) < 3.5] *= .6
    a = np.asarray(cv, float).copy(); m = e < t; a[m] = c[m]; a[(e >= t) & (e < t + 5)] = INK; return Image.fromarray(a.astype('uint8'))
W, H, D, T = 620, 900, 210, 210
leaf = load('nen_la').convert('RGB').resize((1500, 1125)); g = np.asarray(leaf.crop((440, 112, 440 + W, 112 + H)), float) * 1.55; front = Image.fromarray(np.clip(g, 0, 255).astype('uint8'))
y, x = np.mgrid[0:H, 0:W]; r = np.hypot(x - W / 2, y - 500); ray = (np.floor((np.arctan2(y - 500, x - W / 2) + np.pi) / (np.pi / 14)) % 2); sun = np.where(ray[..., None] > 0, np.array([250, 196, 84.]), np.array([240, 164, 52.])); k = np.clip(1 - (r - 262) / 3, 0, 1)[..., None]; a = np.asarray(front, float); a = a * (1 - k) + sun * (1.08 - .30 * (r / 262)[..., None]) * k; ln = np.clip(1 - abs(r - 263) / 4, 0, 1)[..., None]; front = Image.fromarray(np.clip(a * (1 - ln) + np.array(INK) * ln, 0, 255).astype('uint8'))
for i, (c, an) in enumerate([('cards/ot_7', 24), ('cards/xoai_quay', 8), ('cards/la_4', -8), ('cards/nuoc_hai', -24)]): im = fit(load(c), 172).rotate(an, expand=True, resample=Image.BICUBIC); drop(front, im, [44, 156, 268, 356][i], [650, 622, 622, 650][i])
drop(front, fit(load('con_mau'), 480), 74, 296, 14); n = fit(name, 500); drop(front, n, (W - n.width) // 2, 66, 9); front = bamboo(front)
side = Image.fromarray(np.clip(np.asarray(leaf.crop((900, 100, 900 + D, 100 + H)), float) * 1.1, 0, 255).astype('uint8')); v = fit(name, 560).rotate(-90, expand=True); drop(side, v, (D - v.width) // 2, (H - v.height) // 2, 6); side = bamboo(side)
top = Image.fromarray(np.clip(np.asarray(leaf.crop((300, 600, 300 + W, 600 + T)), float) * 1.8, 0, 255).astype('uint8')); n2 = fit(name, 380); drop(top, n2, (W - n2.width) // 2, (T - n2.height) // 2, 6); top = bamboo(top)
def warp(im, q, size, shade):
    """Đưa cả mặt phẳng vào tứ giác q (trái trên, phải trên, phải dưới, trái dưới)."""
    w, h = im.size; src = [(0, 0), (w, 0), (w, h), (0, h)]; A = []; B = []
    for (X, Y), (u, v) in zip(q, src): A += [[X, Y, 1, 0, 0, 0, -u * X, -u * Y], [0, 0, 0, X, Y, 1, -v * X, -v * Y]]; B += [u, v]
    c = np.linalg.solve(np.array(A, float), np.array(B, float)); im = Image.fromarray(np.clip(np.asarray(im, float) * shade, 0, 255).astype('uint8')).convert('RGBA'); return im.transform(size, Image.PERSPECTIVE, c, Image.BICUBIC)
Z = 4; S = (257 * Z, 340 * Z); P = lambda *l: [(x * Z, y * Z) for x, y in l]; box = Image.new('RGBA', S)
box.alpha_composite(warp(side, P((4, 24), (46, 41), (46, 336), (9, 306)), S, .62)); box.alpha_composite(warp(top, P((4, 24), (196, 5), (251, 20), (46, 41)), S, 1.12)); box.alpha_composite(warp(front, P((46, 41), (251, 20), (249, 316), (46, 336)), S, 1.0))
d = ImageDraw.Draw(box); [d.line(P(a, b), fill=INK + (255,), width=7) for a, b in [((46, 41), (46, 336)), ((46, 41), (251, 20)), ((46, 41), (4, 24))]]
box = box.resize((257, 340), Image.LANCZOS); box.save(f'{OUT}/box_base.webp', quality=90, method=6); print(round(os.path.getsize(f'{OUT}/box_base.webp') / 1024), 'KB'); front.resize((465, 675), Image.LANCZOS).save(sys.argv[1].replace('ten.png', '_mat.png'))
