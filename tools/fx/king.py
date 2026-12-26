"""Đóng gói hình Vua Xúc Xắc và viên ngọc của nút chọn nhanh, sau khi dựng bằng:
  OUT=<thư mục tạm> SIZE=1280 SPP=24 node tools/render3d/build.mjs king
  python tools/fx/king.py <thư mục tạm> [ngoc|vua]"""
import sys
from PIL import Image
SRC, WHAT = sys.argv[1], (sys.argv[2:] or ['ngoc', 'vua'])
BRAND, HUB = 'web-preview/assets/platform/brand/', 'web-preview/assets/platform/hub/'
def save(im, out, side, q=88):
    im = im.resize((side, round(side * im.height / im.width)), Image.LANCZOS); im.save(out, quality=q, method=6)
    import os; print(out, im.size, round(os.path.getsize(out) / 1024), 'KB')
if 'ngoc' in WHAT:
    im = Image.open(f'{SRC}/ngoc.webp').convert('RGBA'); save(im.crop(im.getbbox()), HUB + 'buttons/quick_gem.webp', 192, 90)
if 'vua' in WHAT:
    for n in ('dung', 'chop', 'nhay', 'mokhoa', 'chao'): save(Image.open(f'{SRC}/{n}.webp').convert('RGBA'), BRAND + f'mascot_king_{n}.webp', 560)
    im = Image.open(f'{SRC}/dau.webp').convert('RGBA'); x0, y0, x1, y1 = im.getbbox(); n = max(x1 - x0, y1 - y0) + 8; sq = Image.new('RGBA', (n, n)); sq.alpha_composite(im.crop((x0, y0, x1, y1)), ((n - x1 + x0) // 2, n - (y1 - y0) - 4)); save(sq, BRAND + 'mascot_king_face.webp', 192, 90)
