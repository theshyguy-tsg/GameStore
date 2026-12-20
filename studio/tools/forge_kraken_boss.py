"""Forge an epic, menacing 64x64 sea-boss Kraken sprite (stampede.png)."""
import math
import os
import shutil
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards\stampede.png"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards\stampede.png"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\kraken_boss_qa.png"

S = 64
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
px = img.load()


def put(x, y, c):
    if 0 <= x < S and 0 <= y < S:
        px[x, y] = c


# Palette — Abyssal Royal Crimson-Violet, Glowing Amber Eyes, Roaring Sapphire Maelstrom
OUT = (16, 8, 22, 255)
K_HI = (224, 92, 118, 255)
K_MID = (168, 42, 76, 255)
K_SH = (108, 22, 52, 255)
K_DK = (58, 12, 34, 255)

SUCKER_HI = (255, 222, 206, 255)
SUCKER = (226, 152, 146, 255)

EYE_CORE = (255, 252, 198, 255)
EYE_GOLD = (255, 196, 52, 255)
EYE_ORANGE = (232, 108, 24, 255)

BIO_HI = (146, 252, 246, 255)
BIO = (58, 206, 212, 255)

SEA_FOAM = (236, 252, 255, 255)
SEA_HI = (104, 210, 244, 255)
SEA = (34, 118, 178, 255)
SEA_SH = (18, 66, 118, 255)
SEA_DK = (10, 36, 74, 255)


def sample_bezier(p0, p1, p2, steps=28):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1 - t
        x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
        y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
        pts.append((x, y, t))
    return pts


def draw_smooth_tentacle(p0, p1, p2, r_start, r_end, sucker_side=1):
    pts = sample_bezier(p0, p1, p2, steps=42)
    # 1. Outer dark ink pass
    for x, y, t in pts:
        r = r_start + (r_end - r_start) * t + 1.15
        d.ellipse((x - r, y - r, x + r, y + r), fill=OUT)
    # 2. Dark underside pass
    for x, y, t in pts:
        r = r_start + (r_end - r_start) * t
        d.ellipse((x - r, y - r, x + r, y + r), fill=K_SH)
    # 3. Main crimson-violet body pass (shifted slightly upward/inward)
    for x, y, t in pts:
        r = max(0.8, (r_start + (r_end - r_start) * t) * 0.78)
        d.ellipse((x - r, y - r - 0.5, x + r, y + r - 0.5), fill=K_MID)
    # 4. Crisp top specular highlight ridge
    for x, y, t in pts:
        if t < 0.85:
            r = max(0.5, (r_start + (r_end - r_start) * t) * 0.32)
            d.ellipse((x - r - 0.6 * sucker_side, y - r - 1.1, x + r - 0.6 * sucker_side, y + r - 1.1), fill=K_HI)
    # 5. Crisp ivory-pink suction cups along inner curve
    for idx in range(5, len(pts) - 5, 7):
        x, y, t = pts[idx]
        x2, y2, _ = pts[min(len(pts) - 1, idx + 1)]
        dx, dy = x2 - x, y2 - y
        ln = max(0.001, math.hypot(dx, dy))
        nx, ny = -dy / ln * sucker_side, dx / ln * sucker_side
        sr = max(1.0, (r_start + (r_end - r_start) * t) * 0.42)
        cx, cy = x + nx * (r_start * (1 - t * 0.62) * 0.62), y + ny * (r_start * (1 - t * 0.62) * 0.62)
        d.ellipse((cx - sr, cy - sr, cx + sr, cy + sr), fill=SUCKER, outline=OUT)
        put(int(cx), int(cy), SUCKER_HI)


# === 1. Subtle Bioluminescent Abyssal Back Glow ===
d.ellipse((14, 14, 50, 48), fill=(116, 26, 68, 52))

# === 2. Rear Sweeping Tentacles (Framing left & right symmetrically!) ===
draw_smooth_tentacle((22, 42), (3, 30), (14, 7), 4.6, 1.3, sucker_side=1)
draw_smooth_tentacle((42, 42), (61, 30), (50, 7), 4.6, 1.3, sucker_side=-1)

# === 3. Massive Armored Kraken Head / Mantle (Completely Clear Center!) ===
# Outer conical/crowned mantle silhouette
head_pts = [
    (32, 8), (38, 13), (42, 22), (43, 33), (41, 44),
    (23, 44), (21, 33), (22, 22), (26, 13),
]
d.polygon(head_pts, fill=K_SH, outline=OUT)
# Upper-left rounded bright mantle body
d.polygon([(32, 10), (37, 15), (40, 24), (39, 38), (24, 38), (23, 24), (27, 14)], fill=K_MID)
d.polygon([(31, 11), (34, 16), (34, 28), (25, 29), (25, 22), (28, 15)], fill=K_HI)
# Crown-like side fin crests (classic legendary Kraken silhouette!)
d.polygon([(24, 21), (18, 16), (22, 29)], fill=K_MID, outline=OUT)
d.polygon([(40, 21), (46, 16), (42, 29)], fill=K_SH, outline=OUT)
d.line((19, 17, 23, 24), fill=K_HI, width=1)
d.line((45, 17, 41, 24), fill=K_MID, width=1)

# Bioluminescent cyan runes/markings on forehead mantle
for mx, my, c in [(32, 15, BIO_HI), (32, 17, BIO), (32, 19, BIO), (29, 20, BIO), (35, 20, BIO), (32, 22, BIO_HI)]:
    put(mx, my, c)

# === 4. Fierce Slanted Predator Eyes & Heavy Brow Plates ===
# Heavy menacing brow V-ridge
d.line((23, 26, 31, 30), fill=OUT, width=3)
d.line((41, 26, 33, 30), fill=OUT, width=3)
d.line((24, 25, 31, 29), fill=K_HI, width=1)
d.line((40, 25, 33, 29), fill=K_HI, width=1)

# Left menacing golden glowing eye
d.polygon([(24, 29), (30, 31), (29, 35), (24, 34)], fill=EYE_ORANGE, outline=OUT)
d.line((25, 31, 29, 32), fill=EYE_GOLD, width=2)
put(27, 32, EYE_CORE)
put(26, 31, OUT)  # vertical predator slit pupil edge

# Right menacing golden glowing eye
d.polygon([(40, 29), (34, 31), (35, 35), (40, 34)], fill=EYE_ORANGE, outline=OUT)
d.line((39, 31, 35, 32), fill=EYE_GOLD, width=2)
put(37, 32, EYE_CORE)
put(38, 31, OUT)

# Fierce hooked dark beak / jaws right beneath eyes
d.polygon([(29, 37), (35, 37), (32, 43)], fill=K_DK, outline=OUT)
d.line((30, 37, 32, 41), fill=OUT, width=1)
d.point((31, 38), fill=SUCKER_HI)
d.point((33, 38), fill=SUCKER_HI)

# === 5. Front Reaching Coiled Tentacles (Action-packed!) ===
draw_smooth_tentacle((22, 44), (10, 44), (15, 29), 3.6, 1.2, sucker_side=-1)
draw_smooth_tentacle((42, 44), (54, 44), (49, 29), 3.6, 1.2, sucker_side=1)

# === 6. Curved Roaring Sapphire Maelstrom Waves & Flying Foam ===
for y in range(42, 58):
    for x in range(3, 61):
        nx = (x - 32) / 28.0
        arch = math.sin(x * 0.38) * 1.4 - (nx * nx) * 2.8
        wave_top = 44.5 + arch
        if y < wave_top:
            continue
        # Taper underside smoothly like a swirling vortex pool
        half_w = 29 - max(0, (y - 47)) * 1.9
        if abs(x - 32) > half_w:
            continue
        if y <= wave_top + 1.5:
            put(x, y, SEA_FOAM if (x % 3 != 1) else SEA_HI)
        elif y <= wave_top + 3.4:
            put(x, y, SEA_HI if ((x + y) % 4 != 0) else SEA)
        elif y <= 50:
            put(x, y, SEA if ((x * 2 + y) % 5 != 0) else SEA_SH)
        elif y <= 53:
            put(x, y, SEA_SH)
        else:
            put(x, y, SEA_DK)

# Dynamic white crashing spray & droplets on sides
for sx, sy in [(6, 39), (9, 36), (18, 41), (46, 41), (55, 36), (58, 39), (12, 33), (52, 33)]:
    put(sx, sy, SEA_FOAM)
for sx, sy in [(7, 40), (57, 40), (26, 43), (38, 43)]:
    put(sx, sy, SEA_HI)

# Save production copies & 4x QA preview
os.makedirs(os.path.dirname(OUT_WEB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_STUDIO), exist_ok=True)
img.save(OUT_WEB)
shutil.copy2(OUT_WEB, OUT_STUDIO)

qa = Image.new("RGBA", (S * 4, S * 4), (16, 32, 48, 255))
qa.alpha_composite(img.resize((S * 4, S * 4), Image.NEAREST))
qa.save(QA_PATH)
print("Forged epic Kraken boss stampede.png + QA preview.")
