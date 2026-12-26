"""Cắt tờ hình của build.mjs thành từng file webp trong assets/platform/hub/packs. python tools/packs/pack.py <thư mục tạm> [mã gói…]"""
import os, sys, glob
from PIL import Image
T = sys.argv[1]; O = 'web-preview/assets/platform/hub/packs'; K = 1.5; want = sys.argv[2:]
# tên, vị trí trên tờ (x, y, w, h), cỡ xuất, chất lượng
CUT = [('cover_{}', (0, 0, 1600, 500), (1600, 500), 84), ('plate_{}', (0, 510, 1120, 192), (1120, 192), 86), ('card_{}', (0, 712, 720, 456), (720, 456), 85), ('av_{}', (730, 712, 384, 384), (384, 384), 90), ('frame_{}', (1124, 712, 512, 512), (512, 512), 88), ('pop_{}', (0, 1178, 440, 440), (560, 560), 88), ('sp_{}_a', (450, 1178, 160, 160), (128, 128), 88), ('sp_{}_b', (620, 1178, 160, 160), (128, 128), 88), ('sp_{}_c', (790, 1178, 240, 240), (240, 240), 88)]
for p in sorted(glob.glob(f'{T}/goi_*.png')):
    k = os.path.basename(p)[4:-4]
    if want and k not in want: continue
    S = Image.open(p); n = 0; big = []
    for name, (x, y, w, h), size, q in CUT:
        i = S.crop(tuple(round(v * K) for v in (x, y, x + w, y + h))); f = f'{O}/{name.format(k)}.webp'
        i = i.convert('RGB') if name[:4] in ('cove', 'plat', 'card') else i.convert('RGBA')
        i.resize(size, Image.LANCZOS).save(f, quality=q, method=6, alpha_quality=92); b = os.path.getsize(f); n += b
        if b > 250_000: big.append(f)
    print(k, n // 1024, 'KB', big or '')
