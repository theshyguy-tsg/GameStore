"""Forge an ornate royal 64x64 brass maritime spyglass (brass_spyglass.png)."""
import os
import shutil
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards\brass_spyglass.png"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards\brass_spyglass.png"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\spyglass_royal_qa.png"

S = 64
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
px = img.load()

OUT = (16, 11, 20, 255)
GOLD_HI = (255, 242, 168, 255)
GOLD = (234, 184, 58, 255)
GOLD_MID = (196, 144, 38, 255)
GOLD_SH = (146, 98, 20, 255)
GOLD_DK = (92, 58, 12, 255)

LEATHER_HI = (176, 94, 52, 255)
LEATHER = (132, 62, 32, 255)
LEATHER_SH = (84, 36, 18, 255)
LEATHER_DK = (52, 22, 12, 255)

LENS_WHITE = (242, 252, 255, 255)
LENS_HI = (138, 232, 255, 255)
LENS = (48, 164, 224, 255)
LENS_SH = (22, 92, 152, 255)
LENS_DK = (10, 46, 92, 255)


def put(x, y, c):
    if 0 <= x < S and 0 <= y < S:
        px[x, y] = c


def spark(sx, sy, c=GOLD_HI):
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, 0), (1, 0), (0, -1), (0, 1)]:
        put(sx + dx, sy + dy, c)
    put(sx, sy, (255, 255, 252, 255))


# Subtle cyan optical glow halo around front lens
d.ellipse((34, 4, 62, 32), fill=(72, 208, 248, 48))

# === 1. Rear Brass Eyepiece Draw-Tube (bottom-left) ===
# Eyepiece flared rim
d.polygon([(7, 46), (11, 42), (20, 51), (16, 55)], fill=GOLD_SH, outline=OUT)
d.line((9, 45, 17, 53), fill=GOLD_HI, width=1)
d.ellipse((6, 46, 16, 56), fill=GOLD_DK, outline=OUT)
d.ellipse((8, 48, 14, 54), fill=(26, 44, 62, 255))
put(10, 50, LENS_HI)

# Narrow rear brass tube
d.polygon([(12, 43), (23, 33), (30, 41), (19, 51)], fill=GOLD, outline=OUT)
d.line((14, 42, 23, 34), fill=GOLD_HI, width=2)
d.line((19, 49, 29, 40), fill=GOLD_SH, width=2)

# Flanged collar ring 1
d.polygon([(19, 34), (24, 30), (33, 40), (28, 44)], fill=GOLD_MID, outline=OUT)
d.line((20, 34, 24, 31), fill=GOLD_HI, width=2)
d.line((28, 43, 32, 39), fill=GOLD_DK, width=1)

# === 2. Rich Stitched Leather & Mahogany Mid-Barrel ===
d.polygon([(22, 32), (37, 19), (47, 31), (32, 44)], fill=LEATHER, outline=OUT)
d.line((24, 31, 37, 20), fill=LEATHER_HI, width=2)
d.line((26, 33, 38, 23), fill=LEATHER_HI, width=1)
d.line((31, 42, 45, 30), fill=LEATHER_SH, width=2)
d.line((32, 43, 46, 31), fill=LEATHER_DK, width=1)
# Fine golden brass stitched bandings across leather grip
for bx, by in [(29, 30), (34, 25)]:
    d.line((bx - 2, by - 3, bx + 5, by + 5), fill=GOLD_SH, width=1)
    put(bx, by, GOLD_HI)
    put(bx + 2, by + 2, GOLD_HI)

# Heavy engraved brass collar ring 2 (mid-to-front transition)
d.polygon([(33, 21), (39, 16), (50, 29), (44, 34)], fill=GOLD, outline=OUT)
d.line((34, 21, 39, 17), fill=GOLD_HI, width=2)
d.line((44, 33, 49, 28), fill=GOLD_DK, width=2)
put(38, 21, GOLD_HI)
put(43, 27, GOLD_SH)

# === 3. Large Royal Flared Objective Bell (top-right) ===
d.polygon([(37, 17), (47, 8), (59, 22), (49, 31)], fill=GOLD, outline=OUT)
d.line((39, 17, 48, 9), fill=GOLD_HI, width=2)
d.line((41, 19, 49, 12), fill=GOLD_HI, width=1)
d.line((48, 29, 58, 21), fill=GOLD_SH, width=2)
d.line((49, 30, 58, 22), fill=GOLD_DK, width=1)

# Tiny decorative brass bezel rivets on objective bell
for rx, ry in [(43, 18), (47, 23), (51, 27)]:
    put(rx, ry, GOLD_DK)

# === 4. Dramatic Multi-Layered Sapphire Optical Lens ===
d.ellipse((42, 6, 61, 25), fill=GOLD_SH, outline=OUT)
d.ellipse((44, 8, 59, 23), fill=LENS_DK, outline=OUT)
d.ellipse((46, 10, 57, 21), fill=LENS_SH)
d.ellipse((47, 11, 56, 20), fill=LENS)
# Bright optical inner pool
d.ellipse((48, 12, 54, 18), fill=LENS_HI)
# Crisp crosshair target tick inside lens (signals "range -1 / lock-on"!)
d.line((51, 9, 51, 12), fill=LENS_WHITE, width=1)
d.line((51, 19, 51, 22), fill=LENS_WHITE, width=1)
d.line((45, 15, 48, 15), fill=LENS_WHITE, width=1)
d.line((55, 15, 58, 15), fill=LENS_WHITE, width=1)
# Curved glass reflection glint
d.arc((46, 9, 57, 20), start=195, end=275, fill=LENS_WHITE, width=2)
put(49, 12, (255, 255, 255, 255))

# === 5. Crisp Optical Sparkles ===
spark(57, 9, LENS_WHITE)
spark(34, 13, GOLD_HI)
spark(14, 34, GOLD_HI)

os.makedirs(os.path.dirname(OUT_WEB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_STUDIO), exist_ok=True)
img.save(OUT_WEB)
shutil.copy2(OUT_WEB, OUT_STUDIO)

qa = Image.new("RGBA", (S * 4, S * 4), (24, 16, 11, 255))
qa.alpha_composite(img.resize((S * 4, S * 4), Image.NEAREST))
qa.save(QA_PATH)
print("Forged upgraded brass_spyglass.png + QA preview.")
