"""Ghép biểu tượng từ khối 3D (tools/render3d/ui.mjs) và các tấm hiệu ứng có sẵn, để cùng chất gỗ, đồng, lửa, khói với phần còn lại.

  RAW=<thư mục ui> python tools/fx/icons.py [tên...]     (OUT=<thư mục> để xem thử, không đè ảnh thật)
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, '../../web-preview/assets'); LB = f'{A}/games/loan-bien'; RAW, OUT = os.environ.get('RAW', ''), os.environ.get('OUT')
raw = lambda n: Image.open(f'{RAW}/{n}.webp').convert('RGBA')
def frame(name, i, cols, w):
    im = Image.open(f'{LB}/fx/fx_{name}.webp').convert('RGBA'); return im.crop((i % cols * w, i // cols * w, i % cols * w + w, i // cols * w + w))
def tight(im): return im.crop(im.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox())
def fit(im, size): k = size / max(im.size); return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
def put(base, im, cx, cy, clip=None):
    lay = Image.new('RGBA', base.size); lay.paste(im, (round(cx - im.width / 2), round(cy - im.height / 2)))
    if clip is not None: lay.putalpha(ImageChops.multiply(lay.getchannel('A'), clip))
    return Image.alpha_composite(base, lay)
def shadow(base, im, cx, cy, dx=3, dy=5, r=4, a=.55, clip=None):
    s = Image.new('RGBA', im.size, (0, 0, 0, 255)); s.putalpha(im.getchannel('A').point(lambda v: round(v * a))); big = Image.new('RGBA', (im.width + 40, im.height + 40)); big.paste(s, (20, 20)); return put(base, big.filter(ImageFilter.GaussianBlur(r)), cx + dx, cy + dy, clip)
def grade(im, lo, mid, hi, power=1.):
    a = np.asarray(im).astype(float); t = (a[..., :3].mean(2) / 255) ** power; lo, mid, hi = (np.array(c, float) for c in (lo, mid, hi)); t = t[..., None]; c = np.where(t < .5, lo + (mid - lo) * t * 2, mid + (hi - mid) * (t * 2 - 1)); return Image.fromarray(np.dstack([c, a[..., 3]]).clip(0, 255).astype('uint8'))
def fade(im, k): im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: min(255, round(v * k)))); return im
def ink(im, r=1, colour=(38, 20, 10)):
    """Viền nâu sẫm quanh hình như bộ biểu tượng vẽ tay."""
    al = im.getchannel('A'); g = al
    for _ in range(r): g = g.filter(ImageFilter.MaxFilter(3))
    o = Image.new('RGBA', im.size, colour + (255,)); o.putalpha(g.filter(ImageFilter.GaussianBlur(.45))); return Image.alpha_composite(o, im)
def small(im, size=64, pad=3, warm=1.12):
    im = fit(ImageEnhance.Contrast(ImageEnhance.Color(tight(im)).enhance(1.15)).enhance(warm), size - pad * 2).filter(ImageFilter.UnsharpMask(1, 70, 2)); c = Image.new('RGBA', (size, size)); c.paste(im, ((size - im.width) // 2, (size - im.height) // 2)); return ink(c, 1)
def off(im):
    """Bản tắt: ngả xám, tối đi, thêm thanh chéo sơn đỏ viền nâu."""
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.25)).enhance(.62); s = 4; b = Image.new('RGBA', (64 * s, 64 * s)); d = ImageDraw.Draw(b)
    def bar(w, col, o=0): d.line([(9 * s + o, 9 * s - o), (55 * s + o, 55 * s - o)], fill=col, width=round(w * s)); [d.ellipse([x * s + o - w * s / 2, x * s - o - w * s / 2, x * s + o + w * s / 2, x * s - o + w * s / 2], fill=col) for x in (9, 55)]
    bar(10.5, (44, 10, 8, 255)); bar(7.6, (188, 26, 34, 255)); bar(2.2, (244, 112, 96, 255), 5); return Image.alpha_composite(im, b.resize((64, 64), Image.LANCZOS))
inside = lambda plate, cut=11: ImageChops.lighter(Image.new('L', plate.size, 0), plate.getchannel('A').filter(ImageFilter.MinFilter(cut * 2 + 1))).filter(ImageFilter.GaussianBlur(1))

def tentacle(size=256):
    """Uốn xúc tu của hiệu ứng Kraken thành vòng cuộn."""
    src = np.asarray(Image.open(f'{LB}/fx/fx_tentacle.webp').convert('RGBA')).astype(float); H, L = src.shape[:2]; pts = []; x, y, a = size * .30, size * .97, math.radians(-100)
    n = 900
    for i in range(n):
        t = i / n; pts.append((x, y, a)); a += (.0008 if t < .28 else .0062 + .012 * ((t - .28) / .72) ** 2) * 1.12; st = size * 2.05 / n * (1 - .45 * t); x += math.cos(a) * st; y += math.sin(a) * st
    out = np.zeros((size, size, 4)); hw = size * .2
    for i, (x, y, a) in enumerate(pts):
        col = src[:, min(L - 1, round(i / n * (L - 4)) + 2)]
        for v in np.linspace(-1, 1, 260):
            c = col[round((v * .5 + .5) * (H - 1))]
            if c[3] < 90: continue
            px, py = round(x - math.sin(a) * v * hw), round(y + math.cos(a) * v * hw)
            if 0 <= px < size and 0 <= py < size: out[py, px] = c
    im = Image.fromarray(out.astype('uint8')); return Image.alpha_composite(im.filter(ImageFilter.MedianFilter(3)), im)
def ghostly(im): return grade(im, (4, 34, 40), (52, 138, 132), (206, 255, 238), .8)

def kraken(): return ('games/loan-bien/log/kraken.webp', ink(fit(tentacle(), 128).filter(ImageFilter.UnsharpMask(1, 60, 2)), 1, (6, 24, 28)))
def shot():
    b = Image.new('RGBA', (256, 256)); f = tight(frame('blast', 9, 5, 224)).rotate(-20, expand=True, resample=Image.BICUBIC); b = put(b, fade(fit(tight(frame('smoke', 6, 4, 176)), 150), 1.3), 70, 62); b = put(b, f.resize((190, 176), Image.LANCZOS), 104, 100); ball = fit(grade(raw('ball'), (8, 9, 12), (66, 72, 82), (214, 224, 232), 1.25), 142); return ('games/loan-bien/log/shot.webp', put(shadow(b, ball, 168, 170), ball, 168, 170).resize((128, 128), Image.LANCZOS))
def sink():
    b = Image.new('RGBA', (256, 256)); s = fit(tight(raw('ship')), 208).rotate(24, expand=True, resample=Image.BICUBIC); b = put(b, s, 136, 112); w = np.zeros((256, 256, 4)); yy, xx = np.mgrid[0:256, 0:256]; top = 176 + 7 * np.sin(xx / 15.) + 3 * np.sin(xx / 6.3 + 1); d = yy - top; ed = np.clip(1.06 - np.hypot((xx - 128) / 124., (yy - 176) / 70.), 0, 1) * 9
    t = np.clip(d / 64, 0, 1)[..., None]; rip = np.clip(np.sin(d / 5.2 + np.sin(xx / 17.) * 1.6) - .55, 0, 1)[..., None]; w[..., :3] = np.array([44., 134., 156.]) * (1 - t) + np.array([8., 40., 62.]) * t + rip * 78 + np.exp(-(d / 3.) ** 2)[..., None] * 130; w[..., 3] = np.clip(d + 1, 0, 1) * np.clip(ed, 0, 1) * 250
    b = put(b, Image.fromarray(w.clip(0, 255).astype('uint8')), 128, 128); b = put(b, fit(tight(frame('splash', 4, 4, 208)), 74), 66, 156); return ('games/loan-bien/log/sink.webp', put(b, fit(tight(frame('splash', 5, 4, 208)), 84), 184, 158).resize((128, 128), Image.LANCZOS))
def cloud(size, lo=(22, 32, 50), mid=(92, 110, 136), hi=(226, 236, 246)):
    c = Image.new('RGBA', (300, 200)); a = tight(frame('smoke', 6, 4, 176)); b = tight(frame('smoke', 5, 4, 176))
    for im, s, x, y in ((a, 150, 82, 112), (b, 160, 222, 110), (a.transpose(Image.FLIP_LEFT_RIGHT), 170, 150, 82), (b, 130, 128, 124), (a, 120, 190, 126)): c = put(c, fade(fit(im, s), 2.6), x, y)
    return fit(tight(grade(c, lo, mid, hi, .92)), size)
def storm():
    b = Image.new('RGBA', (256, 256)); z = fit(tight(raw('bolt')), 164); b = put(b, fade(Image.new('RGBA', (150, 170), (255, 190, 70, 255)), 0), 1, 1); g = Image.new('RGBA', (256, 256)); g = put(g, grade(z, (255, 150, 30), (255, 170, 50), (255, 200, 90)), 134, 168).filter(ImageFilter.GaussianBlur(13)); b = Image.alpha_composite(b, fade(g, .8)); b = put(b, z, 134, 168); return ('games/loan-bien/log/storm.webp', put(b, cloud(244), 128, 84).resize((128, 128), Image.LANCZOS))
def plated(name, build, plate='plate3'):
    p = raw(plate); clip = inside(p); return (f'games/loan-bien/status/{name}.webp', build(p, clip))
def hideout():
    def b(p, clip):
        s = grade(fit(tight(raw('ship')), 168), (16, 26, 40), (82, 98, 116), (190, 204, 214), .9); p = put(shadow(p, s, 128, 112, clip=clip), s, 128, 112)
        for f, w, x, y, k in ((6, 130, 70, 168, 2.), (5, 140, 182, 170, 2.), (7, 150, 128, 190, 2.2), (6, 120, 128, 160, 1.4), (7, 100, 190, 96, 1.), (6, 96, 66, 104, 1.)): p = put(p, fade(grade(fit(tight(frame('smoke', f, 4, 176)), w), (70, 92, 112), (176, 194, 206), (244, 249, 250), .72), k), x, y, clip)
        return p
    return plated('dc_hideout', b, 'plate2')
def ghost():
    def b(p, clip):
        s = ghostly(fit(tight(raw('ship')), 178)); g = Image.new('RGBA', (256, 256)); g = put(g, grade(s, (60, 230, 200), (60, 230, 200), (60, 230, 200)), 128, 118).filter(ImageFilter.GaussianBlur(10)); p = Image.alpha_composite(p, fade(put(Image.new('RGBA', (256, 256)), g, 128, 128, clip), .75)); p = put(p, s, 128, 118)
        for f, w, x, y, k in ((6, 130, 78, 186, 2.), (5, 130, 176, 188, 2.), (7, 110, 128, 200, 2.)): p = put(p, fade(ghostly(fit(tight(frame('smoke', f, 4, 176)), w)), k), x, y, clip)
        return p
    return plated('vos_ghost', b, 'plate2')
def hat():
    def b(p, clip):
        im = Image.open(f'{LB}/roles/role_marshal.webp').convert('RGBA').resize((1280, 1280), Image.LANCZOS); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in [(150, 5), (250, 5), (300, 30), (370, 34), (396, 30), (430, 60), (462, 130), (452, 146), (425, 160), (398, 162), (368, 150), (335, 144), (300, 150), (268, 172), (240, 184), (205, 176), (155, 150), (156, 130), (222, 84), (160, 34)]], fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel('A'), m.filter(ImageFilter.GaussianBlur(2)))); h = ImageEnhance.Brightness(fit(tight(im), 196)).enhance(1.16); return put(shadow(p, h, 128, 128, 4, 9, 5, .7), h, 128, 126)
    return plated('dc_sombrero', b)
def flare():
    def b(p, clip):
        g = tight(raw('gun')); g = fit(g, 158); x, y = 146, 158; p = put(shadow(p, g, x, y, clip=clip), g, x, y, clip); f = fit(tight(frame('blast', 7, 5, 224)), 138); glow = put(Image.new('RGBA', (256, 256)), Image.new('RGBA', (90, 90), (255, 180, 70, 255)), 100, 84).filter(ImageFilter.GaussianBlur(24)); p = Image.alpha_composite(p, fade(put(Image.new('RGBA', (256, 256)), glow, 128, 128, clip), .7)); return put(p, f, 100, 82, clip)
    return plated('dc_can_can', b)
def mic_on(): return ('platform/icons/mic_on.png', small(raw('mic')))
def mic_off(): return ('platform/icons/mic_off.png', off(small(raw('mic'))))
def hp_on(): return ('platform/icons/hp_on.png', small(raw('headset')))
def hp_off(): return ('platform/icons/hp_off.png', off(small(raw('headset'))))
def chevron(): return ('platform/icons/chevron.png', small(raw('chevron')))
def world_chat():
    c = tight(Image.open(f'{A}/platform/icons/chat.png').convert('RGBA')); a = fit(c, 44); b = fit(c.transpose(Image.FLIP_LEFT_RIGHT), 42); b = grade(b, (52, 26, 10), (206, 142, 56), (255, 214, 122)); im = Image.new('RGBA', (64, 64)); im = put(im, b, 41, 23); return ('platform/icons/world_chat.png', put(shadow(im, a, 24, 40, 1, 1, 1.5, .8), a, 24, 40))
def info_seal(): return ('platform/icons/info_seal.webp', fit(tight(raw('seal')), 128))
def emblem():
    r = fit(tight(raw('rose')), 344).filter(ImageFilter.UnsharpMask(1.5, 60, 2)); r = grade(r, (30, 24, 12), (124, 98, 50), (206, 172, 100), .9); im = Image.new('RGBA', (360, 360)); im = shadow(im, r, 180, 180, 0, 1, 2, .8); return ('games/loan-bien/table/inlaid_mascot_emblem.png', fade(put(im, r, 180, 180), .62))
def hand():
    im = fit(tight(raw('hand')), 156); c = Image.new('RGBA', (160, 160)); return ('games/loan-bien/hud/turn_hand.webp', ink(put(c, ImageEnhance.Brightness(im).enhance(1.12), 80, 80), 1, (6, 20, 34)))
def pearl():
    im = Image.open(f'{RAW}/sm_black_pearl.webp').convert('RGBA'); a = np.asarray(im).astype(float); yy, xx = np.mgrid[0:256, 0:256]; u, v = (xx - 128) / 35.5, (yy - 127) / 35.5; r = np.hypot(u, v); z = np.sqrt(np.clip(1 - r * r, 0, 1)); m = np.clip((1 - r) * 18, 0, 1)[..., None]
    light = np.clip(-u * .45 - v * .65 + z * .6, 0, 1)[..., None]; sheen = np.clip(.5 + .5 * np.sin(z * 5.2 + u * 1.4)[..., None] * np.array([.55, .9, 1.]), 0, 1); c = np.array([16., 18., 28.]) + light * np.array([58., 72., 96.]) + sheen * np.array([26., 42., 50.]) * z[..., None] + (np.clip(v - .35, 0, 1) * z)[..., None] * np.array([120., 84., 52.]) + np.exp(-(((u + .34) / .2) ** 2 + ((v + .42) / .14) ** 2))[..., None] * 190
    a[..., :3] = a[..., :3] * (1 - m) + c * m; return ('games/loan-bien/status/sm_black_pearl.webp', Image.fromarray(a.clip(0, 255).astype('uint8')))
def poke(name, size, pad=4):
    """Đồ trêu nhau: vật ném và vết để lại, viền nâu sẫm như bộ biểu tượng."""
    def job():
        im = fit(ImageEnhance.Contrast(tight(raw(name))).enhance(1.06), size - pad * 2).filter(ImageFilter.UnsharpMask(1, 45, 2)); c = Image.new('RGBA', (size, size)); return (f'platform/pokes/{name}.webp', ink(put(c, im, size / 2, size / 2), 1 if size < 200 else 2))
    job.__name__ = name; return job
POKES = [poke(n, 176) for n in ('poke_tomato', 'poke_egg', 'poke_rum', 'poke_rose', 'poke_cannon', 'poke_cheer', 'poke_slipper', 'poke_fish')] + [poke('splat_tomato', 256), poke('splat_egg', 256), poke('bit_shell', 112), poke('bit_petal', 72)]
JOBS = {f.__name__: f for f in (kraken, shot, sink, storm, hideout, ghost, hat, flare, mic_on, mic_off, hp_on, hp_off, chevron, world_chat, info_seal, emblem, hand, pearl, *POKES)}
if __name__ == '__main__':
    for n in sys.argv[1:] or JOBS:
        rel, im = JOBS[n](); f = os.path.join(OUT, os.path.basename(rel)) if OUT else os.path.join(A, rel); im.save(f, **(dict(quality=90, method=6) if f.endswith('.webp') else dict(optimize=True))); print(rel, im.size, os.path.getsize(f) // 1024, 'KB')
