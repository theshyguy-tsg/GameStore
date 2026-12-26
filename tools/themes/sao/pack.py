"""Cắt tờ hình của art.mjs thành từng file cho theme Đêm Sao. python tools/themes/sao/pack.py <thư mục tạm>"""
import json, os, sys
from PIL import Image
T = sys.argv[1]; A = 'web-preview/assets/platform/themes/sao'; S = Image.open(f'{T}/sheet.png').convert('RGBA'); J = json.load(open(f'{T}/sheet.json', encoding='utf8')); big = 0
SIZE = {'close': (192, 192), 'menu': (192, 192), 'quick': (192, 192), 'rail_open': (126, 258), 'rail_shut': (126, 258)}
for d in ('icons', 'ui', 'word'): os.makedirs(f'{A}/{d}', exist_ok=True)
for i, n in enumerate(J['icons']):
    x, y = i % 8 * 200, i // 8 * 200; f = f'{A}/icons/{n}.png'; S.crop((x, y, x + 192, y + 192)).resize((96, 96), Image.LANCZOS).save(f, optimize=True); big = max(big, os.path.getsize(f))
for i, n in enumerate(J['ui']):
    x, y = i % 7 * 220, 1300 + i // 7 * 270; w, h = SIZE.get(n, (200, 200)); S.crop((x, y, x + w, y + h)).save(f'{A}/ui/{n}.webp', lossless=True)
w = S.crop((0, 1860, 1020, 2220)); w.crop(w.getbbox()).resize((round((w.getbbox()[2] - w.getbbox()[0]) * .6), round((w.getbbox()[3] - w.getbbox()[1]) * .6)), Image.LANCZOS).save(f'{A}/word/tu_ban.webp', quality=92)
print('icon nặng nhất', big, 'byte')
