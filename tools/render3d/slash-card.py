"""Tranh lá Khai Hỏa! khi đang cầm Katana Liên Hoàn: lấy đúng thanh kiếm phía trên trong tranh lá Katana, đặt lên giấy cũ,
thêm vệt chém bằng nét mực. Chạy: python tools/render3d/slash-card.py  (cần Pillow, numpy)"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web-preview/assets/games/loan-bien/cards/art/')
src = Image.open(ART + 'twin_iron.webp').convert('RGB')
Z = 2
W = 512 * Z
# 1. Tách thanh kiếm nằm trên (chuôi trái dưới, mũi phải trên)
poly = [(404, 62), (409, 88), (398, 126), (376, 168), (339, 210), (300, 251), (253, 292), (205, 334), (198, 352), (200, 378), (186, 385), (170, 376), (84, 450), (66, 455), (52, 440), (56, 424), (140, 346), (136, 332), (146, 320), (162, 322), (180, 326), (222, 284), (270, 238), (314, 186), (350, 136), (380, 92)]
m = Image.new('L', (W, W), 0); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in poly], fill=255)
big = src.resize((W, W), Image.LANCZOS)
rgb = np.asarray(big).astype(float)
# phần giấy lọt trong đường viền: loang từ mép vào tới nét mực thì bỏ
lum = rgb.mean(axis=2); sat = rgb.max(axis=2) - rgb.min(axis=2)
paper = Image.fromarray(((lum > 196) * 255).astype('uint8'))
work = Image.new('L', (W, W), 255); work.paste(paper, (0, 0)); work = Image.composite(work, Image.new('L', (W, W), 255), m)
ImageDraw.floodfill(work, (0, 0), 128)
keep = Image.fromarray(((np.asarray(work) != 128) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))
sword = big.convert('RGBA'); sword.putalpha(keep)
# 2. Giấy: lấy từ tranh Khai Hỏa! gốc, xóa khẩu súng bằng chính nền giấy bốn góc
paper = np.asarray(src.resize((W, W), Image.LANCZOS).filter(ImageFilter.GaussianBlur(40))).astype(float)
rng = np.random.default_rng(4); yy, xx = np.mgrid[0:W, 0:W] / W
base = np.stack([np.full((W, W), v) for v in (236., 222., 192.)], 2)
edge = np.clip((np.hypot(xx - .5, yy - .5) - .34) * 2.3, 0, 1)[..., None]
grain = np.asarray(Image.fromarray((rng.random((256, 256)) * 255).astype('uint8')).resize((W, W), Image.BICUBIC)).astype(float)[..., None] / 255 - .5
stain = np.asarray(Image.fromarray((rng.random((7, 7)) * 255).astype('uint8')).resize((W, W), Image.BICUBIC)).astype(float)[..., None] / 255
bg = base * (1 - edge * .24) - np.array([16., 30., 52.]) * np.clip(stain - .5, 0, 1) * 1.2 + grain * 9
out = Image.fromarray(np.clip(bg, 0, 255).astype('uint8')).convert('RGBA')
# 3. Luồng khí: vành trăng khuyết mực loãng xanh thép, mép ngoài đậm, trong tan dần thành vệt gió
def wave(cx, cy, r, thick, a0, a1, tint, strength, seed):
    n = np.random.default_rng(seed); dx, dy = xx * 512 - cx, yy * 512 - cy
    rad = np.hypot(dx, dy); t = (np.degrees(np.arctan2(dy, dx)) - a0) / (a1 - a0); ok = (t > 0) & (t < 1)
    width = thick * np.sin(np.pi * np.clip(t, 0, 1)) ** .75 + .01
    k = (r + 2.2 * np.sin(t * 40) * np.sin(t * 9) - rad) / width # 0 ở mép ngoài, 1 ở mép trong
    rows = n.random(64); streak = np.interp(np.clip(k, 0, 1) * 63, np.arange(64), rows) * .55 + .45 * np.interp((t * 5 + k * 9) % 32, np.arange(33), np.resize(n.random(32), 33))
    body = np.where(ok & (k > 0) & (k < 1), (1 - k) ** 1.15 * (.45 + .75 * streak), 0)
    ink = np.where(ok, np.exp(-((k * width) / 1.5) ** 2) * np.sin(np.pi * np.clip(t, 0, 1)) ** .4, 0)
    fine = np.where(ok & (k > .1) & (k < 1.0), (np.abs(np.sin(k * 23)) > .985) * (streak > .5) * .7, 0)
    a = np.clip(body * strength, 0, 1)[..., None]; line = np.clip(ink * .92 + fine * .6, 0, 1)[..., None]
    return a, line, np.array(tint, float)
img = np.asarray(out.convert('RGB')).astype(float)
for args in [(150, 330, 326, 112, -92, 24, (96, 150, 170), .95, 3), (150, 330, 352, 22, -70, 2, (120, 165, 180), .7, 8), (150, 330, 196, 34, -84, -4, (130, 170, 180), .55, 5)]:
    a, line, tint = wave(*args); img = img * (1 - a) + tint * a; img = img * (1 - line) + np.array([44., 46., 48.]) * line
out = Image.fromarray(np.clip(img, 0, 255).astype('uint8')).convert('RGBA')
sw = sword.rotate(-4, Image.BICUBIC, center=(W * .4, W * .6)).crop((60, 60, W, W)).resize((int((W - 60) * 1.06), int((W - 60) * 1.06)), Image.LANCZOS)
out.alpha_composite(sw.crop((0, 0, W, W)), (0, 0))
dst = sys.argv[1] if len(sys.argv) > 1 else ART + 'quickdraw_katana.webp'
out.convert('RGB').resize((512, 512), Image.LANCZOS).save(dst, quality=88, method=6)
print(dst, os.path.getsize(dst) // 1024, 'KB')
