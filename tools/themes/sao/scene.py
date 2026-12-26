"""Cảnh nền của theme Đêm Sao: trời đêm có dải ngân hà, đồi nối đồi, và nhóm bạn quây quanh bàn cờ bên ngọn đèn. Vẽ hoàn toàn bằng công thức, không dùng ảnh có sẵn.
   python tools/themes/sao/scene.py   ->  web-preview/assets/platform/themes/sao/scene/*.webp"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = 'web-preview/assets/platform/themes/sao/scene'
def hexa(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def noise(w, h, cell, rng):
    gw, gh = int(w / cell) + 3, int(h / cell) + 3
    return np.asarray(Image.fromarray(rng.random((gh, gw)).astype('float32')).resize((int(gw * cell), int(gh * cell)), Image.BICUBIC))[:h, :w]
def fbm(w, h, cell, rng, octaves=5): return sum(noise(w, h, max(2, cell / 2 ** i), rng) * .5 ** i for i in range(octaves)) / sum(.5 ** i for i in range(octaves))
def ridge(w, rng, base, amp, rough): # đường sống đồi
    x = np.arange(w); y = np.zeros(w)
    for k in range(1, 7): y += np.sin(x / w * 2 * np.pi * k * rough + rng.random() * 9) * amp / k ** 1.35
    return base + y

def paint(name, w, h, seed, horizon, table, scale=1., stars=1., glow=.92, quality=82, scene=True, bright=1.):
    rng = np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w].astype('float32'); v = yy / (h * horizon)
    stops = [(0, '#0a0d2b'), (.35, '#151a4a'), (.66, '#2b2a6c'), (.86, '#524186'), (1.02, '#8d5a92'), (1.12, '#c9808f')]
    img = np.zeros((h, w, 3)); at = np.clip(v, 0, 1.12)
    for c in range(3): img[..., c] = np.interp(at, [s[0] for s in stops], [hexa(s[1])[c] for s in stops])
    # dải ngân hà: vệt chéo, lòng có mây bụi
    d = ((xx - w * .60) * .80 + (yy - h * .22) * .62 * (w / h) ** .3) / (.17 * max(w, h) * .8); cloud = fbm(w, h, 260 * scale, rng); fine = fbm(w, h, 70 * scale, rng)
    band = np.exp(-(d + (cloud - .5) * 1.5) ** 2) * np.clip(1.15 - v, 0, 1); dust = np.clip((fine - .47) * 4.2, 0, 1) * np.exp(-(d * 2.1 + (cloud - .5) * 2) ** 2)
    for col, k in (('#8f8cff', .34), ('#f2a7d4', .16)): img += (band * np.clip(cloud * 1.5 - (.25 if k > .2 else .45), 0, 1) * k)[..., None] * hexa(col)
    img *= (1 - .42 * dust * np.clip(1 - v, 0, 1))[..., None]
    # sao: nhiều sao li ti, ít sao to; dày hơn trong dải ngân hà
    n = int(w * h / 420 * stars / scale ** 1.2); X, Y = rng.integers(0, w, n * 3), rng.integers(0, int(h * horizon), n * 3); keep = rng.random(n * 3) < (.22 + .9 * band[Y, X]) * np.clip(1.1 - Y / (h * horizon), 0, 1); X, Y = X[keep], Y[keep]
    lum = rng.pareto(2.3, len(X)) * .36 + .24; tint = np.array([hexa(c) for c in ('#ffffff', '#cfd8ff', '#ffe9c2', '#ffd1e4')])[rng.choice(4, len(X), p=[.46, .30, .17, .07])]
    lay = np.zeros((h, w, 3)); np.add.at(lay, (Y, X), tint * np.clip(lum, 0, 1.5)[:, None] * 1.1); big = np.argsort(-lum)[:int(26 * stars)]
    soft = Image.fromarray((np.clip(lay, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.55 * scale)); img += lay * .5 + np.asarray(soft) / 255 * 1.5
    sp = Image.new('RGB', (w, h)); dr = ImageDraw.Draw(sp)
    for i in big: # sao lớn có bốn tia
        x, y = X[i], Y[i]; r = (1.5 + 6.2 * (1 - list(big).index(i) / len(big)) ** 2.2) * scale; c = tuple(int(255 * q) for q in tint[i])
        dr.polygon([(x, y - r * 2.1), (x + r * .26, y - r * .26), (x + r * 2.1, y), (x + r * .26, y + r * .26), (x, y + r * 2.1), (x - r * .26, y + r * .26), (x - r * 2.1, y), (x - r * .26, y - r * .26)], fill=c)
    img += np.asarray(sp.filter(ImageFilter.GaussianBlur(.6 * scale))) / 255 * .9 + np.asarray(sp.filter(ImageFilter.GaussianBlur(7 * scale))) / 255 * 1.1
    if scene:
        cols = ['#5a4688', '#3b356f', '#262858', '#171a40', '#0c0f2a']; bases = [0, .045, .11, .19, .285]
        for k, (c, b) in enumerate(zip(cols, bases)):
            y0 = ridge(w, rng, h * (horizon + b * (1 - horizon) * 3.1), h * (.020 + .010 * k) * (1 if w > h else .8), .55 + .16 * k); m = np.clip(yy - y0[None, :], 0, 1); depth = np.clip((yy - y0[None, :]) / (h * .16), 0, 1)
            body = hexa(c) * (1.06 - .34 * depth[..., None]) + (np.exp(-np.clip(yy - y0[None, :], 0, None) / (5 * scale)) * .10)[..., None] * hexa('#ffc7b8') * (1 if k < 3 else .5)
            img = img * (1 - m[..., None]) + body * m[..., None]
            if k in (1, 2, 3): # cây tròn và cây thông trên sống đồi
                tr = Image.new('L', (w * 2, h * 2)); td = ImageDraw.Draw(tr); cnt = int(w / (58 - 9 * k) / scale)
                for x in np.sort(rng.integers(0, w, cnt)):
                    if fbm_line(x, w, seed + k) < .5: continue
                    s = (7 + 6.5 * k) * scale * rng.uniform(.7, 1.35); y = y0[x] + 3 * scale
                    if rng.random() < .45:
                        for q in range(3): td.polygon([(2 * (x - s * (.42 - q * .09)), 2 * (y - s * .42 * q)), (2 * (x + s * (.42 - q * .09)), 2 * (y - s * .42 * q)), (2 * x, 2 * (y - s * (1.0 + .42 * q)))], fill=255)
                    else: td.ellipse([2 * (x - s * .5), 2 * (y - s * 1.35), 2 * (x + s * .5), 2 * (y - s * .22)], fill=255); td.rectangle([2 * x - s * .12, 2 * (y - s * .4), 2 * x + s * .12, 2 * y], fill=255)
                a = np.asarray(tr.resize((w, h), Image.LANCZOS)) / 255.; img = img * (1 - a[..., None]) + hexa(c) * .90 * a[..., None]
            if k == 1: # nhà trong thung lũng, cửa sổ vàng
                li = Image.new('RGB', (w, h)); ld = ImageDraw.Draw(li)
                for _ in range(int(34 * w / 1920 / scale ** .5) + 8):
                    x = int(np.clip(rng.normal(w * .34, w * .16), 0, w - 1)); y = y0[x] + rng.uniform(6, 34) * scale; r = rng.uniform(.8, 1.7) * scale; ld.ellipse([x - r, y - r, x + r, y + r], fill=(255, 208, 128))
                img += np.asarray(li) / 255 * .95 + np.asarray(li.filter(ImageFilter.GaussianBlur(5 * scale))) / 255 * 1.5
            if k < 3: fog = np.exp(-((yy - y0[None, :] - h * .055) / (h * .04)) ** 2) * (.18 - .045 * k); img = img * (1 - fog[..., None]) + hexa('#a78bc9') * fog[..., None]
        if table: friends(img, w, h, *table, scale)
    img *= bright; vig = 1 - (1 - glow) * (((xx / w - .5) * 2) ** 2 + ((yy / h - .45) * 1.6) ** 2); img = np.clip(img * vig[..., None], 0, 1); img = img + (rng.random((h, w, 1)) - .5) / 128
    os.makedirs(OUT, exist_ok=True); im = Image.fromarray((np.clip(img, 0, 1) * 255).astype('uint8')); f = f'{OUT}/{name}.webp'; im.save(f, quality=quality, method=6); print(name, im.size, os.path.getsize(f) // 1024, 'KB')

def fbm_line(x, w, seed): return .5 + .5 * np.sin(x / w * 23 + seed) * np.sin(x / w * 7.1 + seed * 2)

def friends(img, w, h, fx, fy, size, scale):
    """Bốn người ngồi quanh bàn thấp, đèn lồng treo cành cây, nhìn ngược sáng. Tọa độ theo đơn vị: 1 là chiều cao một người ngồi."""
    q = 3; u = size * h; W, H = int(u * 11), int(u * 7); ox, oy = int(w * fx - W / 2), int(h * fy - H * .86)
    dark = Image.new('L', (W * q, H * q)); D = ImageDraw.Draw(dark); P = lambda x, y: ((W / 2 + x * u) * q, (H * .86 + y * u) * q)
    def blob(x, y, rx, ry): a, b = P(x - rx, y - ry), P(x + rx, y + ry); D.ellipse([*a, *b], fill=255)
    def poly(*pts): D.polygon([P(*p) for p in pts], fill=255)
    def limb(a, b, r): D.line([P(*a), P(*b)], fill=255, width=int(r * 2 * u * q)); [blob(*c, r, r) for c in (a, b)]
    poly(*[(-5.5 + .1 * i, .07 + .062 * (abs(-5.5 + .1 * i - .4) ** 1.75)) for i in range(111)], (5.5, 3), (-5.5, 3)) # gò đất thoải dần sang hai bên
    def person(x, look, hair, lean=0.):
        blob(x, -.06, .33, .20); poly((x - .23, 0), (x + .23, 0), (x + .17 + lean, -.60), (x - .17 + lean, -.60)); blob(x + lean, -.56, .19, .14); limb((x + .13 * look + lean, -.52), (x + .40 * look, -.27), .055); limb((x + .40 * look, -.27), (x + .56 * look, -.36), .045); limb((x + .1 * look, .02), (x + .42 * look, .05), .10)
        hx, hy = x + lean * 1.3 + .02 * look, -.86; blob(hx, hy, .155, .175)
        if hair == 'bun': blob(hx - .07 * look, hy - .20, .075, .075); blob(hx - .02 * look, hy - .04, .165, .165)
        if hair == 'long': blob(hx - .07 * look, hy + .10, .13, .26); blob(hx, hy - .04, .17, .165)
        if hair == 'cap': blob(hx, hy - .07, .165, .13); poly((hx, hy - .08), (hx + .27 * look, hy - .05), (hx + .27 * look, hy - .01), (hx, hy - .01))
        if hair == 'spike': [poly((hx - .15 + .075 * i, hy - .08), (hx - .06 + .075 * i, hy - .08), (hx - .13 + .085 * i, hy - .28 + .02 * abs(i - 2))) for i in range(4)]
    person(-1.22, 1, 'cap', .05); person(-.60, 1, 'bun', .02); person(.62, -1, 'long', -.02); person(1.24, -1, 'spike', -.05)
    poly((-.62, -.24), (.62, -.24), (.66, -.17), (-.66, -.17)); [poly((s * .5, -.2), (s * .42, -.2), (s * .50, .12), (s * .56, .12)) for s in (-1, 1)]
    [poly((x, -.24), (x + .07, -.24), (x + .07, -.24 - k), (x, -.24 - k)) for x, k in ((-.22, .10), (-.12, .15), (.16, .08))]; blob(.02, -.275, .05, .035) # quân cờ
    trunk = [(1.98, .30), (2.30, .30), (2.22, -.9), (2.12, -1.9), (2.02, -1.9), (2.02, -.9)]; poly(*trunk); limb((2.08, -1.75), (1.05, -2.12), .045); limb((1.05, -2.12), (.10, -2.02), .028); limb((2.1, -1.6), (2.72, -2.2), .05)
    r = np.random.default_rng(5)
    for cx, cy, sx, sy, n in ((2.15, -2.45, 1.0, .55, 60), (1.1, -2.38, .8, .28, 40), (2.95, -2.1, .5, .4, 26)):
        for _ in range(n): blob(cx + r.normal(0, sx * .45), cy + r.normal(0, sy * .45), r.uniform(.12, .26), r.uniform(.10, .2))
    D.line([P(.10, -2.02), P(.10, -1.62)], fill=255, width=int(.018 * u * q)); a = np.asarray(dark.resize((W, H), Image.LANCZOS)) / 255.
    x0, y0, x1, y1 = max(0, ox), max(0, oy), min(w, ox + W), min(h, oy + H); sl = (slice(y0, y1), slice(x0, x1)); a = a[y0 - oy:y1 - oy, x0 - ox:x1 - ox, None]
    yy, xx = np.mgrid[y0:y1, x0:x1]; lx, ly = ox + W / 2 + .10 * u, oy + H * .86 - 1.42 * u; dist = np.hypot(xx - lx, (yy - ly) * 1.02) / u
    light = np.exp(-(dist / 1.0) ** 2) * .60 + np.exp(-(dist / 1.9) ** 2) * .30; reg = img[sl]; reg += light[..., None] * hexa('#ffb45e') * .95
    rim = np.clip(a - np.roll(a, int(.035 * u), 0) * .0 - np.roll(np.roll(a, int(.030 * u), 0), 0, 1), 0, 1) # mép hướng về đèn hắt sáng
    reg[:] = reg * (1 - a) + (hexa('#0a0b22') + hexa('#ff9a4a') * .10 * np.exp(-(dist / 1.3) ** 2)[..., None]) * a + rim * np.exp(-(dist / 1.5) ** 2)[..., None] * hexa('#ffcf87') * .85
    body = np.clip(1 - np.hypot((xx - lx) / (.17 * u), (yy - ly) / (.21 * u)), 0, 1); reg += np.clip(body * 6, 0, 1)[..., None] * hexa('#ffc266') * .8 + (body ** .7)[..., None] * hexa('#fff1c4') * .8; img[sl] = reg

if __name__ == '__main__':
    import sys
    draft = len(sys.argv) > 1
    paint('bg_desktop', 1920, 1080, 11, .70, (.80, .955, .088), 1.0)
    paint('bg_mobile', 900, 1600, 23, .74, (.52, .945, .060), 1.0)
    paint('page_a', 1344, 420, 37, .80, None, .9)
    paint('page_b', 1344, 420, 52, .80, None, .9)
    paint('page_c', 1344, 420, 74, .74, (.80, .93, .135), .9)
    paint('table', 1400, 900, 64, .60, None, 1.0) # hộp game bày phía trước nên không vẽ nhóm bạn
