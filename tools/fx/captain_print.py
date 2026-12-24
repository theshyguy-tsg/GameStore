"""Thuyền trưởng kiểu áp phích khắc gỗ: bốn màu mực, mảng phẳng, nét đục.   python tools/fx/captain_print.py <file ra.png>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw
K = 2; N = 1024 * K
NAVY, CREAM, RED, GOLD = (19, 33, 44), (238, 222, 186), (171, 40, 30), (217, 148, 46)
im = Image.new('RGB', (N, N), RED); d = ImageDraw.Draw(im); rng = np.random.default_rng(4)
def bez(pts, n=22):
    """Đường cong mượt qua các điểm (Catmull-Rom, khép kín)."""
    P = np.array(pts, float); out = []
    for i in range(len(P)):
        a, b, c, e = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3))
    return out
S = lambda p: [(x * K, y * K) for x, y in p]
def poly(p, c): d.polygon(S(p), fill=c)
def blob(p, c, edge=None, w=9):
    q = bez(p)
    if edge: d.line(S(q + q[:2]), fill=edge, width=int(w * 2 * K), joint='curve'); [d.ellipse([(x - w) * K, (y - w) * K, (x + w) * K, (y + w) * K], fill=edge) for x, y in q[::3]]
    poly(q, c)
def disc(x, y, r, c): d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=c)
def cut(a, b, w, c=CREAM, bend=0.):
    """Một nhát đục: nhọn hai đầu, phình ở giữa."""
    a, b = np.array(a, float), np.array(b, float); v = b - a; L = np.hypot(*v) or 1; nrm = np.array([-v[1], v[0]]) / L; m = (a + b) / 2 + nrm * bend * L; t = np.linspace(0, 1, 18)[:, None]
    q = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t ** 2 * b; tan = np.gradient(q, axis=0); nn = np.stack([-tan[:, 1], tan[:, 0]], 1) / np.maximum(np.hypot(tan[:, 0], tan[:, 1]), 1e-6)[:, None]; hw = (w / 2 * np.sin(np.pi * t[:, 0] ** .8) ** .8)[:, None]
    poly([tuple(x) for x in np.concatenate([q + nn * hw, (q - nn * hw)[::-1]])], c)
mir = lambda p: [(1024 - x, y) for x, y in p]

# Nền: tia đục, khiên làm hào quang
for i in range(72):
    a = i / 72 * 2 * math.pi + .02; r0 = 408 + (i % 2) * 34; r1 = 800 - (i % 3) * 60; cut((512 + math.cos(a) * r0, 400 + math.sin(a) * r0), (512 + math.cos(a) * r1, 400 + math.sin(a) * r1), 13 if i % 2 else 21, GOLD if i % 2 else CREAM)
disc(512, 400, 392, CREAM); disc(512, 400, 380, NAVY); disc(512, 400, 318, CREAM); disc(512, 400, 309, GOLD)
for i in range(18):
    a = (i + .5) / 18 * 2 * math.pi; x, y = 512 + math.cos(a) * 349, 400 + math.sin(a) * 349; disc(x, y, 14, CREAM); disc(x + 3, y + 3, 9, GOLD); b = i / 18 * 2 * math.pi; cut((512 + math.cos(b - .07) * 334, 400 + math.sin(b - .07) * 334), (512 + math.cos(b + .07) * 334, 400 + math.sin(b + .07) * 334), 7)
for x in range(-5, 6):
    X = 512 + x * 56; h = math.sqrt(max(0, 305 ** 2 - (x * 56) ** 2)); cut((X, 400 - h), (X, 400 + h), 8, NAVY)
    for _ in range(5): y = 400 + rng.uniform(-h, h) * .85; cut((X + 28 + rng.uniform(-12, 12), y), (X + 28 + rng.uniform(-12, 12), y + rng.uniform(40, 90)), 4.5, NAVY)

# Áo khoác, ve áo, ngực
blob([(512, 640), (668, 668), (820, 716), (930, 800), (985, 930), (1010, 1070), (14, 1070), (39, 930), (94, 800), (204, 716), (356, 668)], NAVY, CREAM)
blob([(420, 650), (604, 650), (628, 760), (566, 900), (512, 1010), (458, 900), (396, 760)], CREAM)
for s in (1, -1):
    m = (lambda p: p) if s < 0 else mir
    blob(m([(402, 628), (352, 664), (300, 770), (356, 806), (330, 852), (498, 1080), (512, 1000), (430, 820)]), RED, CREAM, 6)
    for i in range(7): y = 700 + i * 48; cut(m([(352 + i * 14, y)])[0], m([(398 + i * 13, y + 40)])[0], 7, NAVY)
    for i in range(3): x, y = m([(300 + i * 34, 880 + i * 62)])[0]; disc(x, y, 17, CREAM); disc(x, y, 12, GOLD)
for i in range(7): cut((585 - i * 6, 730 + i * 30), (532, 748 + i * 32), 9, NAVY, .1)
for i in range(5): cut((470 + i * 4, 800 + i * 34), (500, 812 + i * 34), 5, NAVY)
# Nếp áo bên phải
for i in range(13): cut((700 + i * 19, 770 + i * 9), (690 + i * 25, 1040), 8 + (i % 3) * 3, CREAM if i % 2 else GOLD, -.05)
# Dây da chéo
poly([(296, 716), (362, 690), (770, 1024), (660, 1024)], NAVY); poly([(304, 722), (356, 702), (746, 1024), (676, 1024)], GOLD)
for i in range(9): x, y = 340 + i * 42, 728 + i * 35; cut((x - 13, y + 12), (x + 13, y - 12), 6, NAVY)

# Giáp vai ba tấm
for j in (2, 1, 0):
    cx, cy, rx, ry = 196 - j * 16, 806 + j * 66, 176 - j * 14, 118 - j * 6; a = np.linspace(math.pi * 1.02, math.pi * 1.98, 30); top = [(cx + rx * math.cos(t) * math.cos(-.22) - ry * math.sin(t) * math.sin(-.22), cy + rx * math.cos(t) * math.sin(-.22) + ry * math.sin(t) * math.cos(-.22)) for t in a]; low = [(x + (cx - x) * .02, y + 50) for x, y in (top[-1], top[-8], top[-15], top[7], top[0])]; low = [(top[-1][0] + 6, top[-1][1] + 34), (cx + 60, cy + 40), (cx, cy + 54), (cx - 70, cy + 56), (top[0][0] - 4, top[0][1] + 34)]
    big = [(cx + (x - cx) * 1.06, cy + (y - cy) * 1.10 + 2) for x, y in top + low]; poly(big, NAVY); poly(top + low, CREAM)
    for i in range(7): t = math.pi * (1.60 + i * .048); r = .97 - .02 * (i % 2); cut((cx + rx * r * math.cos(t), cy + ry * r * math.sin(t)), (cx + rx * (.52 - .03 * (i % 3)) * math.cos(t) + 14, cy + 26), 11, NAVY)
    for i in range(5): t = math.pi * (1.10 + i * .2); x, y = cx + rx * .86 * math.cos(t), cy + ry * .80 * math.sin(t) + 16; disc(x, y, 11, NAVY); disc(x - 2, y - 2, 6, GOLD)
z = [(96, 772), (150, 742), (172, 782), (232, 728), (262, 758), (312, 716)]
for w, c in ((24, NAVY), (12, RED)): d.line(S(z), fill=c, width=w * K, joint='curve')
cut((150, 742), (128, 700), 12, RED); cut((232, 728), (238, 786), 12, RED)

# Cổ và mặt: nửa sáng, nửa chìm
blob([(430, 540), (594, 540), (606, 690), (512, 740), (418, 690)], NAVY)
blob([(512, 214), (620, 232), (664, 330), (656, 450), (610, 560), (512, 620), (414, 560), (368, 450), (360, 330), (404, 232)], CREAM, NAVY, 10)
for s in (1, -1): m = (lambda p: p) if s < 0 else mir; blob(m([(362, 356), (330, 344), (322, 400), (344, 452), (372, 448)]), CREAM if s < 0 else NAVY, NAVY if s < 0 else CREAM, 5)
blob([(530, 236), (622, 232), (662, 330), (655, 450), (610, 560), (520, 610), (540, 520), (556, 470), (540, 430), (560, 380), (536, 330)], NAVY)
for i in range(9): y = 318 + i * 17; cut((566 + abs(i - 4) * 5, y), (640 - abs(i - 5) * 3, y + 13), 6)
disc(330, 470, 13, NAVY); disc(330, 470, 8, GOLD)
# Mắt, mày, mũi, sẹo
blob([(398, 372), (436, 352), (486, 374), (482, 392), (440, 400), (406, 392)], NAVY); blob([(410, 377), (438, 364), (474, 379), (440, 391)], CREAM); disc(446, 378, 11, NAVY); disc(449, 374, 3.6, CREAM)
blob([(552, 374), (598, 352), (630, 372), (620, 392), (584, 400), (556, 391)], CREAM); disc(586, 378, 12, NAVY); disc(589, 374, 4, CREAM)
poly([(382, 336), (400, 306), (500, 348), (492, 374), (440, 350)], NAVY); poly([(642, 332), (624, 302), (524, 346), (534, 374), (584, 348)], CREAM); poly([(634, 326), (622, 311), (536, 349), (540, 364), (584, 341)], NAVY)
poly([(506, 372), (520, 372), (548, 470), (566, 486), (548, 506), (512, 510), (520, 486)], NAVY); cut((486, 390), (470, 476), 8, NAVY, .1); blob([(468, 478), (486, 470), (512, 500), (498, 512), (474, 500)], NAVY); cut((478, 490), (504, 500), 8)
for i, (x, y) in enumerate(((398, 418), (392, 434), (396, 450), (406, 466))): cut((x, y), (x + 46 - i * 7, y + 12), 7, NAVY)
d.line(S([(428, 296), (412, 340), (420, 400), (402, 470)]), fill=RED, width=9 * K, joint='curve'); [cut((x - 14, y - 3), (x + 14, y + 3), 6, RED) for x, y in ((424, 312), (417, 420), (410, 448))]

# Khăn đầu
for a, b in (((672, 262), (800, 372)), ((668, 272), (742, 440))):
    q = [a, (a[0] + 50, a[1] - 14), (b[0] + 12, b[1] - 46), b, (b[0] - 44, b[1] - 30), (a[0] - 4, a[1] + 40)]; blob(q, RED, CREAM, 7); cut((a[0] + 22, a[1] + 14), (b[0] - 20, b[1] - 32), 9, NAVY, .12)
blob([(352, 306), (346, 220), (392, 128), (512, 84), (632, 128), (678, 220), (672, 306), (600, 268), (512, 258), (424, 268)], RED, CREAM, 8)
for i in range(11):
    x = 372 + i * 28; cut((x, 236 - 4 * (5 - abs(i - 5))), (512 + (x - 512) * .42, 108 + abs(i - 5) * 5), 9 if x < 512 else 14, CREAM if x < 512 else NAVY, .10 * (1 if x < 512 else -1))
blob([(348, 312), (352, 256), (430, 230), (512, 222), (594, 230), (672, 256), (676, 312), (600, 276), (512, 266), (424, 276)], NAVY, CREAM, 5)
for i in range(9): t = i / 8 * 2 - 1; disc(512 + t * 144, 246 + 26 * t * t, 7, GOLD)
blob([(664, 236), (704, 232), (714, 274), (682, 298), (658, 280)], RED, CREAM, 6); cut((674, 254), (700, 276), 8, NAVY)

# Râu: khối tối viền đục, nét chảy xuống, ba bím
beard = [(366, 432), (398, 500), (450, 536), (512, 528), (574, 536), (626, 500), (658, 432), (672, 540), (640, 660), (584, 742), (512, 768), (440, 742), (384, 660), (352, 540)]
for i, (x, y0, n) in enumerate(((512, 742, 5), (434, 712, 4), (590, 712, 4))):
    for j in range(n): s = 34 - j * 3.4; blob([(x - s, y0 + j * 36), (x, y0 - 16 + j * 36), (x + s, y0 + j * 36), (x, y0 + 32 + j * 36)], NAVY, CREAM, 5); cut((x - s * .55, y0 - 2 + j * 36), (x + s * .1, y0 + 20 + j * 36), 6)
    y = y0 + n * 36 - 4; poly([(x - 22, y - 9), (x + 22, y - 9), (x + 22, y + 12), (x - 22, y + 12)], CREAM); poly([(x - 18, y - 5), (x + 18, y - 5), (x + 18, y + 8), (x - 18, y + 8)], GOLD); blob([(x - 15, y + 14), (x + 15, y + 14), (x + 6, y + 44), (x, y + 60), (x - 6, y + 44)], NAVY, CREAM, 4)
blob(beard, NAVY, CREAM, 8)
for i in range(17): # nét râu chảy theo khối, dày ở bên sáng, thưa dần sang bên tối
    t = i / 16 * 2 - 1; lit = 1 if t < .15 else .55
    x0, x1 = 512 + t * 148, 512 + t * 92; y0 = 600 - 62 * abs(t) + (i % 2) * 14; y1 = 742 - 120 * t * t - (i % 3) * 12
    cut((x0, y0), (x1, y1), 6.5 * lit, CREAM, .10 * t)
    if i % 2: cut((x0 + 9 * (1 if t < 0 else -1), y0 + 60), (x1 + 10 * (1 if t < 0 else -1), y1 + 4), 4 * lit, CREAM, .10 * t)
blob([(452, 560), (512, 548), (572, 560), (548, 582), (476, 582)], CREAM); d.line(S([(462, 566), (512, 562), (562, 566)]), fill=NAVY, width=4 * K); [cut((x, 556), (x, 580), 4, NAVY) for x in (482, 502, 522, 542)]
for s in (1, -1): m = (lambda p: p) if s < 0 else mir; blob(m([(514, 512), (470, 506), (412, 528), (352, 500), (322, 462), (330, 526), (380, 568), (450, 566), (514, 544)]), NAVY, CREAM, 6); [cut(m([(500 - i * 27, 520 + (i % 2) * 7)])[0], m([(452 - i * 27, 546 - i * 5)])[0], 7) for i in range(5)]

# Sóng hai góc dưới
for k, (y, c) in enumerate(((968, GOLD), (996, NAVY))):
    p = [(0, 1030)]; [p.append((x, y + 18 * math.sin(x / 38 + k * 1.7) + 30 * math.exp(-((x - 512) / 210) ** 2))) for x in range(0, 1025, 8)]; p.append((1024, 1030)); d.line(S(p[1:-1]), fill=CREAM, width=9 * K, joint='curve'); poly(p, c)

# Mực in: mép sờn, chỗ thiếu mực, lệch lớp nhẹ
a = np.asarray(im).astype(float)
def noise(n): return np.asarray(Image.fromarray((rng.random((n, n)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)).astype(float) / 255
yy, xx = np.mgrid[0:N, 0:N]; ox, oy = (noise(150) - .5) * 2.4 * K, (noise(150) - .5) * 2.4 * K; a = a[np.clip(yy + oy, 0, N - 1).astype(int), np.clip(xx + ox, 0, N - 1).astype(int)]
miss = np.clip((noise(620) * .6 + noise(150) * .5 - .86) / .05, 0, 1) * .75; grain = (noise(900) - .5) * 14 + (noise(40) - .5) * 12; a = a * (1 - miss[..., None]) + np.array(CREAM) * miss[..., None] + grain[..., None]
Image.fromarray(a.clip(0, 255).astype('uint8')).resize((1024, 1024), Image.LANCZOS).save(sys.argv[1])
