"""Bộ biểu tượng khi cài Tụ Bàn lên máy (app.webmanifest): đầu Vua Xúc Xắc trên nền gỗ có viền đồng. Dựng trước bằng
  OUT=<thư mục tạm> SIZE=1280 SPP=24 node tools/render3d/build.mjs king dau
  python tools/fx/app_icons.py <thư mục tạm>"""
import sys
from PIL import Image, ImageDraw
D = 'web-preview/assets/platform/brand/'
dice = Image.open(sys.argv[1] + '/dau.webp').convert('RGBA'); dice = dice.crop(dice.getbbox())
def ground(n):
    g = Image.new('RGB', (n, n)); d = ImageDraw.Draw(g); c = n / 2
    for i in range(24, 0, -1):  # ánh đèn chia bậc, ít màu nên file nhẹ
        t = i / 24; r = n * .75 * t; k = tuple(int(a + (b - a) * t ** .8) for a, b in zip((150, 88, 34), (38, 21, 11))); d.ellipse([c - r, c * .92 - r, c + r, c * .92 + r], fill=k)
    return g
COLORS = {512: 72, 192: 200, 180: 200} # ảnh dưới 30 KB
def icon(n, zoom, out, ring=False):
    g = Image.new('RGB', (n, n), (38, 21, 11)); g.paste(ground(n)); d = ImageDraw.Draw(g)
    if ring:
        for inset, w, k in ((.035, .018, (94, 58, 24)), (.045, .010, (226, 178, 92))): d.rounded_rectangle([n * inset, n * inset, n * (1 - inset), n * (1 - inset)], n * .16, outline=k, width=round(n * w))
    s = n * zoom / dice.height; q = dice.resize((round(dice.width * s), round(dice.height * s)), Image.LANCZOS)
    x, y = (n - q.width) // 2, round((n - q.height) * .5); sh = Image.new('RGBA', g.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([x + q.width * .1, y + q.height * .90, x + q.width * .9, y + q.height * 1.05], fill=(10, 5, 2, 150)); g = Image.alpha_composite(g.convert('RGBA'), sh); g.alpha_composite(q, (x, y)); g.convert('RGB').quantize(COLORS[n], method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).save(D + out, optimize=True)
icon(512, .80, 'icon_app_512.png', True); icon(192, .80, 'icon_app_192.png', True); icon(512, .60, 'icon_app_maskable.png'); icon(180, .84, 'icon_app_ios.png')
m = max(dice.size); tab = Image.new('RGBA', (m, m)); tab.alpha_composite(dice, ((m - dice.width) // 2, (m - dice.height) // 2)); tab.resize((96, 96), Image.LANCZOS).save(D + 'icon_tab.png', optimize=True)
import os
for f in ('icon_tab.png', 'icon_app_512.png', 'icon_app_192.png', 'icon_app_maskable.png', 'icon_app_ios.png'): print(f, os.path.getsize(D + f))
