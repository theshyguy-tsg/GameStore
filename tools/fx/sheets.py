"""Tấm hình hiệu ứng đánh nhau của Loạn Biển: lửa, khói, nước, nhát chém, Kraken, lồng, móc. Mọi tấm dùng chung một chất.

  python tools/fx/sheets.py [tên...]        vẽ lại (bỏ tên = vẽ hết), ghi vào web-preview/assets/games/loan-bien/fx/
Năng lượng (lửa, nước, khí kiếm) là nhiễu cuộn qua dải màu nóng/lạnh, mép rách và tan dần.
Vật thể (Kraken, lồng, móc) dựng khối bằng tools/render3d rồi `grade` sơn lại: bỏ bóng nhựa, đưa về dải màu của lửa hoặc nước,
viền sáng cùng hướng với đạn gang. Cần ảnh khối cỡ gấp đôi trong thư mục RAW:  OUT=<RAW> BIG=2 node tools/render3d/build.mjs fx
"""
import numpy as np, os, sys
from PIL import Image, ImageFilter
OUT = os.environ.get('OUT', 'web-preview/assets/games/loan-bien/fx/').rstrip('/') + '/'
RAW = os.environ.get('RAW', '').rstrip('/') + '/'

def smooth(t): return t * t * t * (t * (t * 6 - 15) + 10)

class Noise3:
    """Nhieu gradient 3 chieu, du min de ra khoi va lua."""
    def __init__(s, seed):
        r = np.random.default_rng(seed)
        s.p = np.concatenate([r.permutation(256)] * 3)
        g = r.normal(size=(256, 3)); s.g = g / np.linalg.norm(g, axis=1, keepdims=True)
    def __call__(s, x, y, z):
        xi, yi, zi = np.floor(x).astype(int), np.floor(y).astype(int), np.floor(z).astype(int)
        xf, yf, zf = x - xi, y - yi, z - zi
        xi &= 255; yi &= 255; zi &= 255
        u, v, w = smooth(xf), smooth(yf), smooth(zf)
        out = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    g = s.g[s.p[s.p[s.p[xi + dx] + yi + dy] + zi + dz]]
                    d = g[..., 0] * (xf - dx) + g[..., 1] * (yf - dy) + g[..., 2] * (zf - dz)
                    out = out + d * (u if dx else 1 - u) * (v if dy else 1 - v) * (w if dz else 1 - w)
        return out

def fbm(n, x, y, z, oct=5):
    a, f, s = 1.0, 1.0, 0
    for _ in range(oct):
        s = s + a * n(x * f, y * f, z * f + 11.3 * f); a *= .52; f *= 2.03
    return s

def ramp(t, stops):
    t = np.clip(t, 0, 1); xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][c] for s in stops]) for c in range(3)], -1)

FIRE = [(0, (26, 18, 16)), (.16, (58, 36, 28)), (.3, (128, 42, 16)), (.46, (226, 84, 18)), (.62, (255, 156, 38)), (.78, (255, 220, 112)), (1, (255, 252, 232))]
TIDE = [(0, (6, 16, 34)), (.16, (10, 40, 78)), (.32, (14, 84, 142)), (.5, (28, 152, 214)), (.66, (104, 214, 246)), (.82, (208, 246, 255)), (1, (255, 255, 255))]
ABYSS = [(0, (3, 9, 16)), (.22, (6, 26, 38)), (.42, (10, 58, 72)), (.6, (24, 112, 124)), (.78, (92, 190, 196)), (1, (222, 255, 250))]
VERDANT = [(0, (2, 16, 12)), (.18, (4, 52, 36)), (.36, (10, 122, 80)), (.54, (38, 204, 142)), (.72, (128, 250, 196)), (.88, (222, 255, 240)), (1, (255, 255, 255))]
FORGE = [(0, (12, 11, 14)), (.25, (32, 33, 40)), (.5, (72, 76, 88)), (.72, (138, 142, 152)), (.88, (216, 208, 192)), (1, (255, 248, 226))]

def grid(size, w=None):
    w = w or size
    y, x = np.mgrid[0:size, 0:w].astype(float)
    return (x - (w - 1) / 2) / (size / 2), (y - (size - 1) / 2) / (size / 2)

def light(h, lx=-.55, ly=-.7, k=3.2):
    gy, gx = np.gradient(h); n = 1 / np.sqrt(gx * gx * 900 + gy * gy * 900 + 1)
    return np.clip(.62 + k * -(gx * lx + gy * ly) * 9 * n, .25, 1.5)

import warnings; warnings.filterwarnings('ignore', category=DeprecationWarning)
def sheet(frames, cols, name, q=84):
    h, w = frames[0].shape[:2]; rows = -(-len(frames) // cols)
    im = np.zeros((rows * h, cols * w, 4), np.uint8)
    for i, f in enumerate(frames):
        im[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = np.clip(f, 0, 255).astype(np.uint8)
    p = OUT + name; Image.fromarray(im, 'RGBA').save(p, 'WEBP', quality=q, alpha_quality=88, method=6)
    print(name, im.shape[1], 'x', im.shape[0], os.path.getsize(p) // 1024, 'KB')

def rgba(rgb, a): return np.concatenate([rgb, np.clip(a, 0, 1)[..., None] * 255], -1)

def blast(S=224, N=20, hot=FIRE, name='fx_blast.webp', ash=(120, 104, 92)):
    x, y = grid(S); n, n2 = Noise3(3), Noise3(9); fr = []
    r = np.hypot(x, y); ang = np.arctan2(y, x)
    lobes = .10 * np.sin(ang * 5 + .6) + .07 * np.sin(ang * 9 + 2)
    for i in range(N):
        t = i / (N - 1); e = 1 - (1 - t) ** 3.2
        R = .26 + .54 * e
        yy = y + .16 * t * t
        wx = fbm(n2, x * 1.8 + 5, yy * 1.8, t * 1.2, 3) * .24; wy = fbm(n2, x * 1.8, yy * 1.8 + 9, t * 1.2, 3) * .24
        rr = np.hypot(x + wx, yy + wy) / R
        d = fbm(n, (x + wx) * 3.1 / (.55 + e), (yy + wy) * 3.1 / (.55 + e), t * 1.7, 5)
        dens = 1.12 - rr + lobes * (1 - t) + d * (.75 + .5 * t)
        body = np.clip(dens * (2.6 - 1.5 * t), 0, 1)
        heat = np.clip(dens * (1.55 - 1.05 * t) + (1 - t) * .62 - .42 * t - t * .3 + d * .3, 0, 1) * (1 - t) ** .28
        col = ramp(heat, hot)
        soft = np.asarray(Image.fromarray(np.clip(dens * 120, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 120
        lit = light(soft, k=.9)
        cool = np.clip(1 - heat * 2.4, 0, 1)[..., None]
        col = col * (1 - cool) + (np.array(ash) * lit[..., None]) * cool
        a = body * np.clip((1 - t) * 2.1, 0, 1) ** .9 * np.clip((1.02 - r) * 9, 0, 1)
        fr.append(rgba(col, a))
    sheet(fr, 5, name, 78)

def smoke(S=176, N=16, tint=(222, 208, 186), name='fx_smoke.webp'):
    x, y = grid(S); n, n2 = Noise3(21), Noise3(22); fr = []; r = np.hypot(x, y)
    for i in range(N):
        t = i / (N - 1); e = 1 - (1 - t) ** 2.4; R = .3 + .5 * e
        wx = fbm(n2, x * 1.6 + 3, y * 1.6, t, 3) * .36; wy = fbm(n2, x * 1.6, y * 1.6 + 7, t, 3) * .36
        d = fbm(n, (x + wx) * 2.5, (y + wy) * 2.5 + t * .6, t * 1.3, 5)
        dens = 1.05 - np.hypot(x + wx, y + wy) / R + d * (.7 + .7 * t)
        soft = np.asarray(Image.fromarray(np.clip(dens * 120, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))) / 120
        lit = light(soft, k=1.3)
        col = np.array(tint) * np.clip(lit, .36, 1.14)[..., None]
        a = np.clip(dens * 1.7, 0, 1) * (1 - t) ** 1.15 * .92 * np.clip((1.02 - r) * 8, 0, 1)
        fr.append(rgba(col, a))
    sheet(fr, 4, name, 76)

def muzzle(H=144, W=288, N=8):
    """Lua dau nong, phut sang phai, goc o mep trai giua."""
    y, x = np.mgrid[0:H, 0:W].astype(float); u = x / W; v = (y - H / 2) / (H / 2); n = Noise3(31); fr = []
    for i in range(N):
        t = i / (N - 1); L = .34 + .62 * (1 - (1 - t) ** 3)
        w = (.12 + .5 * np.sin(np.clip(u / L, 0, 1) * np.pi) ** .8 * (1 - .35 * u)) * (.7 + .5 * t)
        d = fbm(n, u * 6 - t * 5, v * 2.6, t * 2, 5)
        spikes = .22 * np.abs(np.sin(np.arctan2(v, u + .05) * 7))
        dens = 1 - np.abs(v) / (w + 1e-3) - np.clip((u - L + spikes * .5) * 5, 0, 9) + d * (.55 + .8 * t)
        heat = np.clip(dens * 1.2 + .52 - t * .95 - u * .22, 0, 1)
        a = np.clip(dens * 3, 0, 1) * np.clip((1 - t) * 1.9, 0, 1) * np.clip(u * 26, 0, 1) * np.clip((1 - np.abs(v)) * 8, 0, 1) * np.clip((1 - u) * 12, 0, 1)
        fr.append(rgba(ramp(heat, FIRE), a))
    sheet(fr, 2, 'fx_muzzle.webp', 82)

def splash(S=208, N=16):
    """Dan roi xuong nuoc: vanh nuoc dung len roi do xuong, kem giot ban."""
    r = np.random.default_rng(5); fr = []; H = S * 2
    M = 420; th = r.uniform(0, 2 * np.pi, M); out = r.normal(.30, .10, M); up = np.abs(r.normal(1.15, .42, M)); size = r.gamma(2.2, 1.25, M) + 1.3
    col = np.concatenate([np.zeros(90), np.ones(M - 90)]); up[:90] = r.uniform(.9, 2.05, 90); out[:90] = r.normal(0, .055, 90)
    yy, xx = np.mgrid[0:H, 0:H].astype(float); base = H * .80
    for i in range(N):
        t = (i + .6) / N; field = np.zeros((H, H))
        for trail in range(5):
            tt = max(0, t - trail * .018)
            px = H / 2 + np.cos(th) * (out * tt * 1.15 + .05) * H * .95; pz = np.sin(th) * (out * tt + .05) * H * .22
            h = up * tt - 1.55 * tt * tt; py = base + pz - np.maximum(h, 0) * H * .92; alive = h > 0
            for k in range(M):
                if not alive[k]: continue
                s = size[k] * (1.35 - trail * .17) * (1 - .3 * t) * H / 416; R = int(s * 3) + 1; cx, cy = px[k], py[k]
                x0, x1, y0, y1 = max(0, int(cx) - R), min(H, int(cx) + R + 1), max(0, int(cy) - R), min(H, int(cy) + R + 1)
                if x0 >= x1 or y0 >= y1: continue
                field[y0:y1, x0:x1] += np.exp(-((xx[y0:y1, x0:x1] - cx) ** 2 + (yy[y0:y1, x0:x1] - cy) ** 2) / (s * s * 1.1)) * .8
        rr = np.hypot((xx - H / 2) / 1, (yy - base) / .3) / H; ring = np.exp(-((rr - .10 - .32 * t) / (.018 + .02 * t)) ** 2) * (1 - t) * 1.1
        pool = np.clip(1 - rr / (.10 + .30 * t), 0, 1) * (1 - t) * .8
        f = field; thick = np.log1p(f * 1.1); soft = np.asarray(Image.fromarray(np.clip(thick * 70, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 70.
        gy, gx = np.gradient(soft); foam = fbm(Noise3(88), xx / H * 13, yy / H * 6 + t * 5, .3 + t, 5)
        lit = np.clip(.46 - (gx * .5 + gy * .8) * 7 + foam * .75 + np.clip(.9 - thick, 0, 1) * .5, 0, 1)
        shade = np.clip(thick / 1.7, 0, 1)[..., None]
        c = ramp(lit, [(0, (22, 74, 98)), (.35, (64, 146, 174)), (.65, (160, 218, 232)), (1, (252, 255, 255))])
        a = np.clip((f - .16) * 3.2, 0, 1) * (.95 - .35 * shade[..., 0] * (t > .6)) * np.clip((1 - t) * 3.2, 0, 1)
        w = np.clip(ring + pool, 0, 1) * .8; tot = np.clip(a + w * (1 - a), 0, 1)
        c = (c * a[..., None] + np.array([206, 240, 246]) * (w * (1 - a))[..., None]) / np.maximum(tot, 1e-3)[..., None]
        im = Image.fromarray(np.clip(rgba(c, tot), 0, 255).astype(np.uint8), 'RGBA').resize((S, S), Image.LANCZOS)
        fr.append(np.asarray(im).astype(float))
    sheet(fr, 4, 'fx_splash.webp', 80)

def ball(S=128):
    """Dan gang: khoi cau den co vet duc va anh lua hat o mep."""
    K = 4; x, y = grid(S * K); r = np.hypot(x, y) / .9; z = np.sqrt(np.clip(1 - r * r, 0, 1)); n = Noise3(41)
    bump = fbm(n, x * 3.2, y * 3.2, z * 3.2, 5); gy, gx = np.gradient(bump)
    nx, ny, nz = x / .9 - gx * 14, y / .9 - gy * 14, z; m = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6; nx, ny, nz = nx / m, ny / m, nz / m
    dif = np.clip(nx * -.5 + ny * -.65 + nz * .58, 0, 1); spec = np.clip(nx * -.36 + ny * -.5 + nz * .79, 0, 1) ** 26
    rim = np.clip(1 - z, 0, 1) ** 2.4 * np.clip(nx * .6 + ny * .6 + .35, 0, 1)
    c = np.array([70, 74, 84]) * (.16 + dif * 1.15)[..., None] + np.array([255, 244, 220]) * (spec * .85)[..., None] + np.array([255, 128, 40]) * (rim * .95)[..., None]
    c = c * (1 + bump[..., None] * .35)
    a = np.clip((1 - r) * S * K * .22, 0, 1)
    im = Image.fromarray(np.clip(rgba(c, a), 0, 255).astype(np.uint8), 'RGBA').resize((S, S), Image.LANCZOS)
    im.save(OUT + 'fx_cannonball.webp', 'WEBP', quality=92, method=6); print('cannonball', os.path.getsize(OUT + 'fx_cannonball.webp') // 1024, 'KB')

def bullet(H=64, W=256):
    """Dan chi nong do, duoi lua keo dai ve ben trai. Dau dan o ben phai."""
    K = 3; h, w = H * K, W * K; y, x = np.mgrid[0:h, 0:w].astype(float); u = x / w; v = (y - h / 2) / (h / 2); n = Noise3(51)
    head = .90; d = fbm(n, u * 9, v * 2.2, .4, 4)
    tail = np.clip(u / head, 0, 1); wd = .05 + .34 * tail ** 2.2
    core = np.exp(-(v / wd) ** 2 * 1.6) * tail ** 1.8 * (u < head + .03) * (1 + d * .8 * (1 - tail))
    glow = np.exp(-(v / (wd * 2.3)) ** 2) * tail ** 2.6 * np.clip((1 - u) * 14, 0, 1) * .5
    e = np.clip(core + glow, 0, 1); col = ramp(np.clip(.34 + core * .66, 0, 1), FIRE); a = np.clip(e * 1.15, 0, 1)
    bx, by = (x - head * w) / (h * .27), (y - h / 2) / (h * .27); bx = np.where(bx > 0, bx / 1.35, bx); br = np.hypot(bx, by); bz = np.sqrt(np.clip(1 - br * br, 0, 1))
    li = np.clip(-bx * .35 - by * .6 + bz * .7, 0, 1); sp = np.clip(-bx * .25 - by * .48 + bz * .84, 0, 1) ** 18
    b = np.array([150, 120, 98]) * (.35 + li * .95)[..., None] + np.array([255, 240, 210]) * sp[..., None] + np.array([255, 130, 40]) * (np.clip(-bx, 0, 1) * .75)[..., None]
    m = np.clip((1 - br) * h * .12, 0, 1); col = col * (1 - m[..., None]) + b * m[..., None]; a = np.maximum(a, m)
    im = Image.fromarray(np.clip(rgba(col, a), 0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
    im.save(OUT + 'fx_bullet.webp', 'WEBP', quality=92, method=6); print('bullet', os.path.getsize(OUT + 'fx_bullet.webp') // 1024, 'KB')

def splinters(S=96, N=8):
    fr = []; K = 4
    for i in range(N):
        r = np.random.default_rng(60 + i); h = S * K; y, x = np.mgrid[0:h, 0:h].astype(float); u = (x / h - .5) * 2; v = (y / h - .5) * 2
        L = r.uniform(.62, .92); w0 = r.uniform(.10, .24); sk = r.uniform(-.25, .25); n = Noise3(70 + i)
        s = np.clip((u + L) / (2 * L), 0, 1); jag = fbm(n, u * 9, v * 1.5, .2, 4) * .10
        up = w0 * np.sin(np.clip(s, 0, 1) * np.pi) ** r.uniform(.35, .8) + jag; vv = v - sk * u
        inside = np.minimum(up - vv, up * r.uniform(.6, 1) + vv); a = np.clip(inside * h * .12, 0, 1) * (np.abs(u) < L)
        grain = fbm(n, u * 1.6, vv * 26, .7, 4); lit = np.clip(.72 - vv / (w0 + .01) * .34 + grain * .55, .22, 1.35)
        c = np.array([164, 104, 56]) * lit[..., None]; edge = np.clip(1 - inside * h * .02, 0, 1)[..., None]; c = c * (1 - edge * .5) + np.array([232, 188, 128]) * edge * .5 * (vv < 0)[..., None] + c * edge * .1
        im = Image.fromarray(np.clip(rgba(c, a), 0, 255).astype(np.uint8), 'RGBA').resize((S, S), Image.LANCZOS); fr.append(np.asarray(im).astype(float))
    sheet(fr, 4, 'fx_splinter.webp', 88)


def slash(S=256, N=8):
    """Luồng khí kiếm: trăng khuyết bay sang phải, lưng trắng rực, đuôi rách thành tia kéo về bên trái."""
    x, y = grid(S); n, n2 = Noise3(61), Noise3(62); fr = []
    for i in range(N):
        t = i / N
        wob = fbm(n2, x * 1.5, y * 1.9, t * 2.2, 3) * .05
        r = np.hypot((x + .52 + wob) / 1.0, y / 1.02); ang = np.arctan2(y, x + .52)
        reach = 1.12 - np.abs(ang) / 1.02 # 0 ở hai mũi nhọn
        edge = .98 + .012 * np.sin(ang * 9 + t * 6.28)
        inside = edge - r
        tip = np.clip(reach, 0, 1)
        # tia rách: nhiễu kéo dài theo hướng bay
        rag = fbm(n, x * 1.1 + t * 3.4, y * 9.5, t * 1.1, 5)
        length = (.16 + 1.02 * tip ** 1.4) * (1 + rag * 1.15)
        body = np.clip(1 - inside / np.maximum(length, .02), 0, 1) * (inside > 0)
        core = np.exp(-(inside / (.016 + .085 * tip)) ** 2) * (tip > 0)
        halo = np.exp(-np.maximum(-inside, 0) / .035) * (inside <= 0) * tip * .55
        heat = np.clip(core * 1.05 + body ** 1.7 * .74 + rag * .16 * body, 0, 1)
        a = np.clip(core * 1.3 + body ** 1.25 * (.72 + rag * .5) + halo, 0, 1) * np.clip(tip * 3.2, 0, 1)
        a = a * np.clip((1 - np.abs(x)) * 14, 0, 1) * np.clip((1 - np.abs(y)) * 14, 0, 1)
        fr.append(rgba(ramp(np.clip(heat + halo * .4, 0, 1), TIDE), a))
    sheet(fr, 4, 'fx_slash.webp', 84)

def cut(H=192, W=384, N=10):
    """Vết chém: rạch sáng cực nhanh, phình ra rồi vỡ thành tia tan dần."""
    y, x = np.mgrid[0:H, 0:W].astype(float); u = (x - W / 2) / (W / 2); v = (y - H / 2) / (H / 2); n = Noise3(71); fr = []
    for i in range(N):
        t = i / (N - 1); open_ = np.clip((t + .16) * 4.2, 0, 1)
        span = np.clip(1 - ((u + 1) / 2 - .5 * open_) ** 2 / (.5 * open_) ** 2, 0, 1)
        bow = v - .10 * (u ** 2) + .05
        w = span ** .8 * (.10 + .40 * np.sin(min(1, t * 2.6) * np.pi * .62)) * (1 - t * .55)
        rag = fbm(n, u * 2.2 + t * 1.2, bow * 7.5 / (1 + t), t * 2, 5)
        d = 1 - np.abs(bow) / np.maximum(w * (1 + rag * 1.5 * (.3 + t)), .004)
        core = np.exp(-(bow / (.03 + .075 * (1 - t) * span)) ** 2) * span * (1 - t) ** .6
        heat = np.clip(core * 1.1 + np.clip(d, 0, 1) * (.86 - .55 * t) + rag * .22, 0, 1)
        shred = np.clip(1.1 - t * 1.5 + rag * 1.5, 0, 1)
        a = np.clip(core + np.clip(d * 1.8, 0, 1) * shred, 0, 1) * np.clip((1 - t) * 2.4, 0, 1) * np.clip((1 - np.abs(u)) * 9, 0, 1) * np.clip((1 - np.abs(v)) * 9, 0, 1)
        fr.append(rgba(ramp(heat, TIDE), a))
    sheet(fr, 2, 'fx_cut.webp', 84)

def aura(S=224, N=20):
    """Quầng khí xanh bốc quanh ảnh đại diện: rỗng giữa, lưỡi khí liếm lên trên rồi lắng."""
    x, y = grid(S); n, n2 = Noise3(91), Noise3(92); fr = []
    for i in range(N):
        t = i / (N - 1); e = 1 - (1 - min(1, t * 2.6)) ** 3
        up = np.clip(.35 - y, 0, 1.4)
        wx = fbm(n2, x * 2.0, y * 1.5 + t * 2.6, t, 3) * .20 * (.4 + up)
        d = fbm(n, (x + wx) * 3.0, y * 1.9 + t * 4.2, t * 1.3, 5)
        box_ = np.maximum(np.abs(x + wx) * 1.02, np.abs(y + .02) * 1.02) * .55 + np.hypot(x + wx, y) * .45 # vuông bo như khung ảnh
        R = .30 + .16 * e
        out = box_ - R - up * .10 * e
        lick = (.13 + .30 * up) * (.45 + .75 * e)
        body = np.clip(1 - np.abs(out) / np.maximum(lick * (1 + d * 1.5), .02), 0, 1) * np.clip((out + .10) * 22, 0, 1)
        flat = np.maximum(np.abs(x), np.abs(y)) * .55 + np.hypot(x, y) * .45 - R
        rim = np.exp(-(flat / .017) ** 2) * (1 - t) ** .8 * .8
        heat = np.clip(body ** 1.35 * (.86 - .42 * t) + rim * .8 + d * .26 * body, 0, 1)
        a = np.clip(body * 1.25 + rim, 0, 1) * np.clip(t * 9 + .3, 0, 1) * np.clip((1 - t) * 1.9, 0, 1) * np.clip((1 - np.hypot(x * .96, y * .96)) * 6, 0, 1)
        fr.append(rgba(ramp(heat, VERDANT), a))
    sheet(fr, 5, 'fx_aura.webp', 82)

def box(a, k):
    p = np.pad(a, ((k + 1, k), (k + 1, k)) + ((0, 0),) * (a.ndim - 2), 'edge').cumsum(0).cumsum(1); m = 2 * k + 1
    return (p[m:, m:] - p[:-m, m:] - p[m:, :-m] + p[:-m, :-m]) / (m * m)

def brush(c, k):
    """Lọc Kuwahara: gom thành mảng cọ, giữ mép sắc."""
    lum = c.mean(-1); m, m2 = box(c, k), box(lum * lum, k); v = m2 - box(lum, k) ** 2; best = np.full(lum.shape, 1e9); out = c.copy()
    for sy in (-k, k):
        for sx in (-k, k):
            vv = np.roll(v, (sy, sx), (0, 1)); mm = np.roll(m, (sy, sx), (0, 1)); w = vv < best; best[w] = vv[w]; out[w] = mm[w]
    return out

def blur(a, k):
    for _ in range(3): a = box(a, k)
    return a

def grade(name, hot, rim, warm, k=3, gamma=1.0, keep=None, zone=(0, 0, 1, 1), melt=0, q=88):
    """Sơn lại một khối 3D: mảng cọ, dải màu của hiệu ứng, viền sáng lạnh phía trên và hắt màu phía dưới."""
    src = np.asarray(Image.open(f'{RAW}fx_{name}.webp').convert('RGBA')).astype(float); a = src[..., 3] / 255; h, w = a.shape
    c = src[..., :3] * a[..., None]; soft = np.maximum(blur(a, 2), 1e-3); c = np.where(a[..., None] > .02, src[..., :3], blur(c, 2) / soft[..., None])
    c = brush(c, k); c = (c + 2 * box(c, 2)) / 3 if k > 1 else box(c, 1); lum = c @ np.array([.3, .55, .15]) / 255
    lo, hi = np.percentile(lum[a > .9], [2, 97.5]); t = np.clip((lum - lo) / (hi - lo), 0, 1) ** gamma
    t = np.clip(t + (lum - blur(lum, 6)) * (1.6 if k > 1 else .5), 0, 1); col = ramp(t * .86, hot) # giữ nét, chặn trắng bóng
    gy, gx = np.gradient(blur(a, 7)); m = np.hypot(gx, gy) + 1e-6; nx, ny = -gx / m, -gy / m
    band = np.clip(1 - np.clip((blur(a, 5) - .5) * 2.1, 0, 1), 0, 1) * a
    up = np.clip(-ny * .85 - nx * .45 + .1, 0, 1) * band; down = np.clip(ny * .7 + nx * .65 - .05, 0, 1) * band
    n = Noise3(83); y, x = np.mgrid[0:h, 0:w] / h; tex = fbm(n, x * 7, y * 7, x * 0 + .3, 4)
    col = col * (1 + tex[..., None] * .5) + np.array(rim) * (up ** 1.5 * (1 + tex))[..., None] + np.array(warm) * (down ** 1.6)[..., None]
    y0, x0 = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
    if keep is not None: # mắt vàng, ổ khóa: giữ màu riêng, cho rực lên theo dải lửa
        r, g, b = c[..., 0], c[..., 1], c[..., 2]; k2 = np.clip((r - b - keep) / 30, 0, 1) * np.clip((g - .55 * r) / 25, 0, 1) * a * ((x0 > zone[0]) & (y0 > zone[1]) & (x0 < zone[2]) & (y0 < zone[3])); k2 = np.clip(blur(k2, 1) * 1.3, 0, 1)[..., None]
        col = col * (1 - k2) + ramp(.34 + t * .62, FIRE) * k2
        ys, xs = np.nonzero(k2[..., 0] > .6); print(name, 'mắt/khóa', [(round(xs[s].mean() / w, 3), round(ys[s].mean() / h, 3)) for s in (xs < w / 2, xs >= w / 2) if s.any()])
    if melt: a = a * np.clip((1 - y - melt * (1 + tex * 2.2)) / .10 + .5, 0, 1) # chân tan vào nước
    im = Image.fromarray(np.clip(rgba(col, a), 0, 255).astype(np.uint8), 'RGBA').resize((w // 2, h // 2), Image.LANCZOS)
    im.save(OUT + f'fx_{name}.webp', 'WEBP', quality=q, method=6); print(name, w // 2, 'x', h // 2, os.path.getsize(OUT + f'fx_{name}.webp') // 1024, 'KB')

def flesh(name, size, eyes=False, melt=0, q=90):
    """Kraken: giữ màu của khối 3D (da xanh đá, giác bám cam đất như tranh lá Kraken Khuấy Động!), chỉ thêm tương phản, viền sáng lạnh, hắt nước phía dưới và nét mực quanh hình."""
    src = np.asarray(Image.open(f'{RAW}fx_{name}.webp').convert('RGBA')).astype(float); a = src[..., 3] / 255; h, w = a.shape
    solid = np.maximum(blur(a, 2), 1e-3); c = np.where(a[..., None] > .5, src[..., :3], blur(src[..., :3] * a[..., None], 2) / solid[..., None])
    c = box(c, 1); lum = c @ np.array([.3, .55, .15]); local = lum - blur(lum, 14); c = c * (1 + local[..., None] / 210); c = c + (c - blur(c, 2)) * .5
    t = np.clip(c / 255, 0, 1); t = t ** 1.02; t = t + .16 * np.sin((t - .5) * np.pi * 1.6) * t * (1 - t) * 4 * .5; grey = t.mean(2, keepdims=True); t = grey + (t - grey) * 1.12; col = np.clip(t, 0, 1.05) * 255
    gy, gx = np.gradient(blur(a, 6)); m = np.hypot(gx, gy) + 1e-6; nx, ny = -gx / m, -gy / m; band = np.clip(1 - np.clip((blur(a, 5) - .5) * 2.0, 0, 1), 0, 1) * a
    up = np.clip(-ny * .8 - nx * .5 + .05, 0, 1) * band; down = np.clip(ny * .8 + nx * .5 - .1, 0, 1) * band
    col = col + np.array([84., 170., 176.]) * (up ** 1.4)[..., None] * .85 + np.array([20., 96., 112.]) * (down ** 1.5)[..., None] * .8
    y, x = np.mgrid[0:h, 0:w] / h
    if melt: n = Noise3(83); tex = fbm(n, x * 7, y * 7, x * 0 + .3, 4); a = a * np.clip((1 - y - melt * (1 + tex * 2.2)) / .12 + .5, 0, 1); col = col * (1 - np.clip((y - .62) / .38, 0, 1) * .45)[..., None] + np.array([6., 44., 56.]) * (np.clip((y - .62) / .38, 0, 1) * .5)[..., None]
    wide = np.clip(blur(a, 2) * 3.2, 0, 1); ink = np.array([5., 14., 18.]); k = np.clip(a, 0, 1)[..., None]; col = col * k + ink * (1 - k)
    im = Image.fromarray(np.clip(rgba(col, np.maximum(a, wide * .9)), 0, 255).astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)
    im.save(OUT + f'fx_{name}.webp', 'WEBP', quality=q, method=6); print(name, size, os.path.getsize(OUT + f'fx_{name}.webp') // 1024, 'KB')
    if eyes: r, g, b = src[..., 0], src[..., 1], src[..., 2]; ys, xs = np.nonzero((r > 180) & (b < 110) & (r - b > 110) & (y > .3) & (y < .7)); print('mắt', [(round(xs[s].mean() / w - .5, 3), round(ys[s].mean() / h - .5, 3)) for s in (xs < w / 2, xs >= w / 2) if s.any()])

def hurt():
    """Mép màn hình lúc mình trúng đòn: máu loang từ ngoài vào, tia văng lấm tấm. Cắt 9 mảnh, lát 170."""
    N = 512; n = Noise3(41); y, x = np.mgrid[0:N, 0:N] / N; ex, ey = np.minimum(x, 1 - x), np.minimum(y, 1 - y); d = -np.log(np.exp(-ex * 14) + np.exp(-ey * 14)) / 14
    big = fbm(n, x * 5, y * 5, x * 0 + .2, 5); fine = fbm(n, x * 22, y * 22, x * 0 + 3.1, 4); reach = .015 + .15 * big + .05 * fine
    body = np.clip((reach - d) / .035, 0, 1); haze = np.clip(1 - d / .27, 0, 1) ** 2.2 * .55
    rng = np.random.default_rng(5); spots = np.zeros((N, N))
    for _ in range(150):
        side = rng.integers(4); u, v = rng.random(), rng.random() ** 1.6 * .26 + .05; px, py = [(u, v), (u, 1 - v), (v, u), (1 - v, u)][side]; r = rng.uniform(.0015, .009) * (1.2 - v * 2.6)
        if r > 0: spots = np.maximum(spots, np.clip((r - np.hypot(x - px, y - py)) / .0018 + .5, 0, 1))
    t = np.clip(.22 + .5 * np.clip((reach - d) / .16, 0, 1) + .5 * fine, 0, 1); col = ramp(t, [(0, (34, 1, 4)), (.45, (96, 5, 11)), (.8, (160, 16, 20)), (1, (214, 52, 42))])
    a = np.clip(np.maximum(np.maximum(body * .86, spots * .9), haze), 0, 1)
    Image.fromarray(np.clip(rgba(col, a), 0, 255).astype(np.uint8), 'RGBA').save(OUT + 'fx_hurt_edge.webp', 'WEBP', quality=82, method=6); print('hurt', os.path.getsize(OUT + 'fx_hurt_edge.webp') // 1024, 'KB')

SHEETS = {
    'hurt': hurt,
    'blast': blast, 'smoke': smoke, 'muzzle': muzzle, 'splash': splash, 'ball': ball, 'bullet': bullet, 'splinter': splinters,
    'blast_tide': lambda: blast(hot=TIDE, name='fx_blast_tide.webp', ash=(74, 116, 138)),
    'mist': lambda: smoke(tint=(66, 128, 142), name='fx_mist.webp'), 'slash': slash, 'cut': cut, 'aura': aura,
    'kraken': lambda: flesh('kraken', (640, 560), eyes=True, melt=.04),
    'tentacle': lambda: flesh('tentacle', (1024, 208)),
    'mine': lambda: flesh('mine', (320, 320)), 'wreck': lambda: flesh('wreck', (512, 448)), 'helm': lambda: flesh('helm', (448, 448)), 'plank': lambda: flesh('plank', (96, 64)),
    'cage': lambda: grade('cage', FORGE, (150, 170, 190), (255, 128, 40), k=1, gamma=1.15, keep=70),
    'hook': lambda: grade('hook', FORGE, (150, 170, 190), (255, 128, 40), k=1, gamma=1.3),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[1:] or SHEETS: SHEETS[name]()
