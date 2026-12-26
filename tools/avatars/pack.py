"""Cắt tờ avatar của draw.mjs thành từng file. python tools/avatars/pack.py <thư mục tạm>"""
import json, os, sys
from PIL import Image
T = sys.argv[1]; O = 'web-preview/assets/platform/avatars'; os.makedirs(O, exist_ok=True); S = Image.open(f'{T}/av.png').convert('RGB'); total = 0
for i, n in enumerate(json.load(open(f'{T}/av.json', encoding='utf8'))):
    x, y = i % 7 * 320, i // 7 * 320; f = f'{O}/{n}.webp'; S.crop((x, y, x + 320, y + 320)).resize((256, 256), Image.LANCZOS).save(f, quality=90, method=6); total += os.path.getsize(f)
print('tổng', total // 1024, 'KB')
