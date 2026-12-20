"""Forge royal 64x64 Katana Liên Hoàn sprite (twin_iron.png)."""
import math
import os
import shutil
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards\twin_iron.png"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards\twin_iron.png"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\katana_twin_iron_qa.png"

S = 64
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
px = img.load()

OUT = (16, 11, 20, 255)
GOLD_HI = (255, 240, 158, 255)
GOLD = (232, 184, 62, 255)
GOLD_SH = (164, 114, 24, 255)
STEEL_HI = (244, 250, 255, 255)
STEEL = (178, 196, 218, 255)
STEEL_SH = (98, 116, 140, 255)
RED_HI = (236, 76, 86, 255)
RED = (178, 32, 46, 255)
RED_SH = (108, 18, 28, 255)
CYAN_HI = (188, 248, 255, 255)
CYAN = (76, 208, 232, 255)
CYAN_SH = (34, 122, 158, 255)
PINK = (255, 168, 198, 255)


def put(x, y, c):
    if 0 <= x < S and 0 <= y < S:
        px[x, y] = c


def spark(sx, sy, c=GOLD_HI):
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, 0), (1, 0), (0, -1), (0, 1)]:
        put(sx + dx, sy + dy, c)
    put(sx, sy, (255, 255, 250, 255))


# === 1. Triple Rapid-Combo Slash Arcs (chém liên hoàn!) ===
d.arc((4, 6, 56, 52), start=200, end=330, fill=CYAN_SH, width=6)
d.arc((6, 8, 54, 50), start=205, end=325, fill=CYAN, width=4)
d.arc((8, 10, 52, 48), start=212, end=318, fill=CYAN_HI, width=2)

# Second overlapping golden slash crescent (combo echo!)
d.arc((12, 14, 60, 60), start=195, end=305, fill=GOLD_SH, width=4)
d.arc((14, 16, 58, 58), start=202, end=298, fill=GOLD_HI, width=2)

# Third crisp speed trail line
d.arc((8, 2, 62, 54), start=235, end=315, fill=(255, 255, 255, 210), width=1)

# === 2. Curved Katana Blade (slightly arched, razor-sharp) ===
blade_outer = [
    (22, 39), (30, 32), (39, 23), (47, 14), (54, 7),
    (56, 8), (51, 17), (43, 27), (34, 36), (26, 43),
]
d.polygon(blade_outer, fill=STEEL, outline=OUT)

# Gleaming white-silver cutting edge (hamon wave) along top-left curve
hamon = [(23, 38), (31, 31), (40, 22), (48, 13), (54, 8)]
for i in range(len(hamon) - 1):
    d.line((hamon[i], hamon[i + 1]), fill=STEEL_HI, width=2)

# Dark spine shadow along lower-right curve
spine = [(26, 42), (34, 35), (43, 26), (50, 16)]
for i in range(len(spine) - 1):
    d.line((spine[i], spine[i + 1]), fill=STEEL_SH, width=1)

# Golden habaki (blade collar just above guard)
d.polygon([(21, 38), (25, 34), (29, 38), (25, 42)], fill=GOLD, outline=OUT)
put(25, 37, GOLD_HI)

# === 3. Ornate Golden Tsuba (Handguard) ===
d.ellipse((15, 35, 31, 51), fill=GOLD, outline=OUT)
d.ellipse((18, 38, 28, 48), fill=GOLD_SH, outline=GOLD_HI)
put(22, 41, RED_HI)
put(23, 41, RED)

# === 4. Crimson Diamond-Wrapped Tsuka (Handle) & Gilded Pommel ===
d.polygon([(8, 52), (18, 42), (23, 47), (13, 57)], fill=RED, outline=OUT)
d.line((10, 51, 18, 43), fill=RED_HI, width=1)
d.line((13, 56, 22, 47), fill=RED_SH, width=1)
# Gold diamond ito wraps
for wx, wy in [(13, 50), (16, 47), (19, 44)]:
    put(wx, wy, GOLD_HI)
    put(wx + 1, wy + 1, GOLD)

# Gilded kashira (pommel cap)
d.ellipse((6, 51, 14, 59), fill=GOLD, outline=OUT)
put(9, 53, GOLD_HI)

# === 5. Floating Sakura Petals & Steel Clash Sparkles ===
for px_s, py_s in [(14, 24), (48, 34), (36, 9)]:
    put(px_s, py_s, PINK)
    put(px_s + 1, py_s, PINK)
    put(px_s, py_s + 1, (255, 220, 232, 255))

spark(54, 7, (255, 255, 250, 255))
spark(40, 14, CYAN_HI)
spark(28, 20, GOLD_HI)

os.makedirs(os.path.dirname(OUT_WEB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_STUDIO), exist_ok=True)
img.save(OUT_WEB)
shutil.copy2(OUT_WEB, OUT_STUDIO)

qa = Image.new("RGBA", (S * 4, S * 4), (14, 28, 38, 255))
qa.alpha_composite(img.resize((S * 4, S * 4), Image.NEAREST))
qa.save(QA_PATH)
print("Forged royal Katana twin_iron.png + QA preview.")
