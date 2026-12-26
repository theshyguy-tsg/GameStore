"""Đóng gói hai máy quay thưởng: OUT=<thư mục tạm> node tools/render3d/build.mjs machines ; python tools/fx/machines.py <thư mục tạm>"""
import os, sys
from PIL import Image
SRC = sys.argv[1]; OUT = 'web-preview/assets/platform/hub/gacha/'; os.makedirs(OUT, exist_ok=True)
for n in ('kho_bau', 'vua_xuc_xac', 'quay_banh_lai', 'quay_chia_khoa', *(f'nang_{t}_{p}' for t in ('xu', 'rare', 'epic', 'legendary') for p in ('tren', 'duoi'))):
    im = Image.open(f'{SRC}/{n}.webp').convert('RGBA'); w = 768 if im.height > 900 else 256 if 'quay' in n else 200; im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); f = f'{OUT}{"may_" if im.height > 900 else ""}{n}.webp'; im.save(f, quality=88, method=6); print(f.split('/')[-1], round(os.path.getsize(f) / 1024), 'KB')
