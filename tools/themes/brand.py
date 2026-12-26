"""Logo sao khế chữ K của Khesta: hình cho từng theme sảnh và bộ biểu tượng khi cài Tụ Bàn lên máy.
  python tools/themes/brand.py
Bản vàng vẽ bằng tọa độ ở dưới, bản gỗ óc chó lấy từ logo_go.webp cạnh file này.
Hai bản cùng khung 187 đơn vị, nên bốn mảnh cắt trong themes/hub/<mã>/intro.css dùng chung số."""
import os
from PIL import Image, ImageDraw, ImageEnhance
BRAND = 'web-preview/assets/platform/brand/'; THEME = 'web-preview/assets/platform/themes/'; SRC = 'tools/themes/logo_go.webp'
STAR = [(78, 0), (32.36, -23.51), (24.1, -74.18), (-12.36, -38.04), (-63.1, -45.85), (-40, 0), (-63.1, 45.85), (-12.36, 38.04), (24.1, 74.18), (32.36, 23.51)]
CUT, HALF = -16.4, 93.5

def shape(n):
    """Mặt nạ của logo, vẽ gấp bốn rồi thu lại cho mịn."""
    N = n * 4; k = N / (2 * HALF); at = lambda x, y: ((x + HALF) * k, (y + HALF) * k)
    m = Image.new('L', (N, N)); d = ImageDraw.Draw(m); p = [at(x - 4, y) for x, y in STAR]; d.polygon(p, fill=255)
    for a, b in zip(p, p[1:] + p[:1]):
        d.line([a, b], fill=255, width=round(20 * k))
        d.ellipse([a[0] - 10 * k, a[1] - 10 * k, a[0] + 10 * k, a[1] + 10 * k], fill=255)
    d.line([at(CUT, -99), at(CUT, 99)], fill=0, width=round(10 * k))
    v = Image.new('L', (N, N)); e = ImageDraw.Draw(v)
    for s in (-1, 1): e.line([at(CUT - 8, s * -5.17), at(98.6, s * 74.4)], fill=255, width=round(10 * k))
    e.rectangle([0, 0, at(CUT, 0)[0], N], fill=0); m.paste(0, mask=v)
    return m.resize((n, n), Image.LANCZOS)

def ramp(n, stops, down=False):
    """Dải màu chéo, hoặc từ trên xuống."""
    g = Image.new('RGB', (n, n)); px = g.load()
    for y in range(n):
        for x in range(n):
            t = y / n if down else min(1, max(0, ((x + y) / (2 * n) - .05) / .9)); i = min(int(t * (len(stops) - 1)), len(stops) - 2); f = t * (len(stops) - 1) - i
            px[x, y] = tuple(round(a + (b - a) * f) for a, b in zip(stops[i], stops[i + 1]))
    return g

def gold(n):
    g = ramp(n, [(255, 226, 154), (233, 169, 58)]).convert('RGBA'); g.putalpha(shape(n)); return g

def wood(n):
    m = Image.open(SRC).convert('RGBA'); c, r = m.width / 2, 360  # khung 720 đúng bằng 187 đơn vị
    return m.crop((round(c - r), round(c - r), round(c + r), round(c + r))).resize((n, n), Image.LANCZOS)

def icon(n, size, out, colors=0):
    g = ramp(n, [(47, 53, 128), (26, 31, 85), (13, 16, 48)], True).convert('RGBA'); s = gold(round(n * size)); at = ((n - s.width) // 2 + round(n * .012), (n - s.height) // 2)
    g.alpha_composite(s, at)
    g = g.convert('RGB'); (g.quantize(colors, dither=Image.Dither.FLOYDSTEINBERG) if colors else g).save(BRAND + out, optimize=True)

for name, draw in (('sao', gold), ('go', wood)):
    draw(560).save(f'{THEME}{name}/brand/logo.webp', quality=86, method=6); s = draw(144)
    if name == 'go': a = s.getchannel('A'); s = ImageEnhance.Contrast(ImageEnhance.Brightness(s.convert('RGB')).enhance(1.55)).enhance(1.08); s.putalpha(a)  # bản nhỏ nằm trên thanh gỗ tối, sáng lên cho dễ thấy
    s.save(f'{THEME}{name}/brand/logo_small.webp', quality=90, method=6)
icon(512, .74, 'icon_app_512.png', 128); icon(192, .74, 'icon_app_192.png', 200); icon(512, .56, 'icon_app_maskable.png', 128); icon(180, .76, 'icon_app_ios.png', 200)
gold(96).save(BRAND + 'icon_tab.png', optimize=True)
badge = Image.new('RGBA', (96, 96), (255, 255, 255, 0)); badge.putalpha(shape(96)); badge.save(BRAND + 'icon_push_badge.png', optimize=True)
for f in [BRAND + f for f in ('icon_app_512.png', 'icon_app_192.png', 'icon_app_maskable.png', 'icon_app_ios.png', 'icon_tab.png', 'icon_push_badge.png')] + [f'{THEME}{t}/brand/{f}.webp' for t in ('sao', 'go') for f in ('logo', 'logo_small')]: print(os.path.getsize(f), f)
# Hồ sơ ứng dụng ghi mã nội dung của từng biểu tượng: chỉ khi hình đổi thì địa chỉ mới đổi, và đó là lúc duy nhất Chrome mời người đã cài đổi biểu tượng
import hashlib, re
MANIFEST = 'web-preview/app.webmanifest'
page = open(MANIFEST, encoding='utf8').read()
page = re.sub(r'(/assets/platform/brand/(icon_app_\w+\.png))\?h=\w+', lambda m: f"{m[1]}?h={hashlib.md5(open(BRAND + m[2], 'rb').read()).hexdigest()[:8]}", page)
open(MANIFEST, 'w', encoding='utf8', newline='').write(page)
