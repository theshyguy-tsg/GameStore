"""Đóng gói hình của năm gói họa tiết vào web-preview/assets/platform/hub/packs/, sau khi dựng bằng:
  OUT=<thư mục tạm> node tools/render3d/build.mjs packs ; OUT=<thư mục tạm> node tools/render3d/build.mjs packscenes
  python tools/fx/packs.py <thư mục tạm>"""
import os, sys
from PIL import Image
SRC = sys.argv[1]; OUT = 'web-preview/assets/platform/hub/packs/'; os.makedirs(OUT, exist_ok=True); total = 0
def save(im, name, q=88):
    global total; im.save(OUT + name, quality=q, method=6); k = os.path.getsize(OUT + name) / 1024; total += k
    if k > 240: print('NẶNG', name, round(k))
for p in ('thong', 'ho', 'sen', 'trang', 'rong', 'long'):
    save(Image.open(f'{SRC}/av_{p}.webp').convert('RGBA').resize((384, 384), Image.LANCZOS), f'av_{p}.webp', 90)
    save(Image.open(f'{SRC}/mini_{p}.webp').convert('RGBA'), f'frame_{p}.webp', 88)
    for k, q in (('card', 84), ('cover', 82), ('plate', 84)): save(Image.open(f'{SRC}/{p}_{k}.webp').convert('RGB'), f'{k}_{p}.webp', q)
    for k in 'abc': save(Image.open(f'{SRC}/sp_{p}_{k}.webp').convert('RGBA').resize((160, 160) if k == 'c' else (96, 96), Image.LANCZOS), f'sp_{p}_{k}.webp', 90)
for i in range(1, 7): save(Image.open(f'{SRC}/sp_vip_{i}.webp').convert('RGBA').resize((112, 112), Image.LANCZOS), f'vip_{i}.webp', 90)
for k in ('ice', 'skull', 'coin'): save(Image.open(f'{SRC}/sp_lb_{k}.webp').convert('RGBA').resize((96, 96), Image.LANCZOS), f'sp_lb_{k}.webp', 90)
print(round(total), 'KB tất cả')
