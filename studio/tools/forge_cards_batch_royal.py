"""Forge royal-tier 64x64 pixel-art icons matching express_line.png quality:
- rustle.png       (Phá Hoại — naval boarding axe cleaving a ship plank)
- volley_fire.png  (Loạt Pháo Mạn — ship broadside 3 cannons triple blast)
- stockade.png     (Hầm Giam — riveted iron-barred ship brig with heavy brass padlock)
"""
import os
import shutil
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\cards_royal_batch1_qa.png"

S = 64
OUT = (16, 11, 20, 255)
GOLD_HI = (255, 240, 158, 255)
GOLD = (232, 184, 62, 255)
GOLD_SH = (164, 114, 24, 255)
GOLD_DK = (98, 64, 12, 255)

WOOD_HI = (164, 98, 48, 255)
WOOD = (120, 66, 30, 255)
WOOD_SH = (76, 38, 18, 255)
WOOD_DK = (46, 22, 11, 255)

STEEL_HI = (236, 244, 252, 255)
STEEL = (170, 186, 206, 255)
STEEL_SH = (104, 118, 138, 255)
STEEL_DK = (58, 68, 86, 255)

RED_HI = (238, 82, 72, 255)
RED = (182, 36, 42, 255)
RED_SH = (112, 18, 26, 255)

FIRE_CORE = (255, 252, 222, 255)
FIRE_HI = (255, 214, 86, 255)
FIRE = (242, 128, 34, 255)
FIRE_SH = (188, 56, 28, 255)

SMOKE_HI = (206, 214, 226, 220)
SMOKE = (138, 148, 166, 210)
SMOKE_SH = (84, 92, 110, 190)


def save_card(img, name):
    os.makedirs(OUT_WEB, exist_ok=True)
    os.makedirs(OUT_STUDIO, exist_ok=True)
    p = os.path.join(OUT_WEB, name)
    img.save(p)
    shutil.copy2(p, os.path.join(OUT_STUDIO, name))


# ============================================================
# 1. RUSTLE — Phá Hoại (Naval Boarding Axe cleaving plank)
# ============================================================
def forge_rustle():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()

    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S:
            px[x, y] = c

    # Background shattered oak ship plank (tilted slightly across lower half)
    plank_l = [(5, 36), (31, 39), (28, 45), (30, 50), (26, 54), (6, 50)]
    plank_r = [(35, 38), (58, 34), (59, 48), (34, 52), (37, 46), (33, 42)]
    d.polygon(plank_l, fill=WOOD, outline=OUT)
    d.polygon(plank_r, fill=WOOD, outline=OUT)
    # Wood grain highlights & bottom shading
    d.line((7, 38, 29, 40), fill=WOOD_HI, width=1)
    d.line((36, 40, 56, 36), fill=WOOD_HI, width=1)
    d.line((7, 48, 25, 52), fill=WOOD_SH, width=2)
    d.line((35, 50, 57, 46), fill=WOOD_SH, width=2)
    # Brass plank rivets
    for rx, ry in [(10, 41), (10, 47), (53, 39), (53, 45)]:
        put(rx, ry, GOLD_HI)
        put(rx + 1, ry, GOLD_SH)
        put(rx, ry + 1, GOLD_SH)
    # Splintered bright crack edges
    for x, y in [(29, 40), (30, 42), (28, 45), (30, 49), (34, 40), (33, 43), (35, 47)]:
        put(x, y, (206, 146, 86, 255))

    # Axe wooden shaft (diagonal bottom-left to upper-right)
    shaft = [(18, 54), (24, 58), (47, 22), (41, 18)]
    d.polygon(shaft, fill=WOOD, outline=OUT)
    d.line((20, 53, 42, 19), fill=WOOD_HI, width=1)
    d.line((23, 56, 45, 22), fill=WOOD_DK, width=1)
    # Crimson leather grip wraps
    for t in (0.14, 0.24, 0.34, 0.44):
        gx = int(20 + (43 - 20) * t)
        gy = int(55 + (20 - 55) * t)
        d.line((gx - 3, gy - 2, gx + 3, gy + 2), fill=RED_SH, width=2)
        put(gx - 1, gy - 1, RED_HI)
    # Gilded pommel cap
    d.ellipse((15, 52, 23, 60), fill=GOLD, outline=OUT)
    put(18, 54, GOLD_HI)
    put(19, 54, GOLD_HI)
    put(20, 58, GOLD_SH)

    # Heavy ornate boarding axe head (double-beveled crescent blade + back spike)
    blade = [(25, 11), (18, 17), (15, 27), (18, 37), (27, 42), (33, 35), (39, 25), (35, 16)]
    d.polygon(blade, fill=STEEL, outline=OUT)
    # Razor gleaming crescent outer edge
    d.arc((15, 11, 39, 43), start=112, end=248, fill=STEEL_HI, width=2)
    d.line((18, 18, 16, 27), fill=STEEL_HI, width=2)
    d.line((16, 27, 19, 36), fill=STEEL_HI, width=2)
    # Deep steel bevel shadow inside head
    d.polygon([(27, 19), (33, 19), (36, 26), (31, 34), (25, 31)], fill=STEEL_SH)
    # Gold collar / crown emblem riveted to axe cheek
    d.polygon([(35, 15), (44, 10), (49, 14), (42, 23), (36, 20)], fill=GOLD, outline=OUT)
    d.line((37, 16, 44, 12), fill=GOLD_HI, width=1)
    # Sharp back armor-piercing spike
    spike = [(44, 13), (55, 11), (47, 20)]
    d.polygon(spike, fill=STEEL_HI, outline=OUT)
    d.line((47, 18, 54, 12), fill=STEEL_SH, width=1)
    # Ruby rivet on gold collar
    put(41, 16, RED_HI)
    put(42, 16, RED)

    # Flying wood splinters around impact
    splinters = [
        [(30, 32), (35, 28), (33, 33)],
        [(23, 50), (18, 56), (25, 53)],
        [(39, 46), (44, 52), (38, 49)],
        [(28, 35), (24, 39), (30, 38)],
    ]
    for sp in splinters:
        d.polygon(sp, fill=WOOD_HI, outline=OUT)

    # Crisp golden impact slash spark at blade-plank contact
    sx, sy = 31, 41
    for dx in range(-5, 6):
        put(sx + dx, sy, GOLD_HI if abs(dx) < 3 else FIRE_HI)
    for dy in range(-5, 6):
        put(sx, sy + dy, GOLD_HI if abs(dy) < 3 else FIRE_HI)
    put(sx, sy, FIRE_CORE)
    put(sx - 2, sy - 2, GOLD_HI)
    put(sx + 2, sy + 2, GOLD_HI)

    # Subtle blade glint sparkle top-left
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, 0), (1, 0), (0, -1), (0, 1)]:
        put(17 + dx, 18 + dy, (255, 255, 240, 255) if abs(dx) + abs(dy) == 1 else STEEL_HI)
    put(17, 18, (255, 255, 255, 255))
    return img


# ============================================================
# 2. VOLLEY FIRE — Loạt Pháo Mạn (Triple Broadside Blast)
# ============================================================
def forge_volley():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()

    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S:
            px[x, y] = c

    # Heavy wooden ship broadside wall (left column x=4..18)
    d.rectangle((3, 5, 18, 58), fill=WOOD, outline=OUT)
    # Plank seams & highlights
    for py in range(10, 56, 6):
        d.line((4, py, 17, py), fill=WOOD_DK, width=1)
        d.line((4, py + 1, 17, py + 1), fill=WOOD_HI, width=1)
    # Gilded top & bottom rail trims
    d.rectangle((3, 5, 18, 8), fill=GOLD, outline=OUT)
    d.line((4, 6, 17, 6), fill=GOLD_HI, width=1)
    d.rectangle((3, 55, 18, 58), fill=GOLD_SH, outline=OUT)
    # Brass wall rivets
    for ry in (14, 31, 48):
        put(6, ry, GOLD_HI)
        put(7, ry, GOLD_SH)

    # 3 Broadside Gunports & Heavy Iron/Brass Cannons firing staggered right!
    cannons = [
        (15, 27, 46),  # top cannon
        (31, 31, 52),  # middle cannon (longest blast)
        (47, 26, 44),  # bottom cannon
    ]
    for cy, muzzle_x, blast_x in cannons:
        # Crimson-trimmed open gunport recess
        d.rectangle((8, cy - 5, 18, cy + 5), fill=RED_SH, outline=OUT)
        d.line((9, cy - 4, 17, cy - 4), fill=RED_HI, width=1)
        d.line((9, cy + 4, 17, cy + 4), fill=RED, width=1)
        d.rectangle((10, cy - 3, 17, cy + 3), fill=(18, 12, 16, 255))

        # Smoke puffs behind blast
        d.ellipse((muzzle_x + 2, cy - 8, muzzle_x + 14, cy + 8), fill=SMOKE_SH)
        d.ellipse((muzzle_x + 4, cy - 7, muzzle_x + 13, cy + 6), fill=SMOKE)
        d.ellipse((muzzle_x + 6, cy - 6, muzzle_x + 12, cy + 3), fill=SMOKE_HI)

        # Heavy tapered cannon barrel (steel + double brass bands)
        d.polygon([(12, cy - 4), (muzzle_x, cy - 3), (muzzle_x, cy + 3), (12, cy + 4)], fill=STEEL_SH, outline=OUT)
        d.line((13, cy - 2, muzzle_x - 1, cy - 2), fill=STEEL_HI, width=1)
        d.line((13, cy - 1, muzzle_x - 1, cy - 1), fill=STEEL, width=1)
        d.line((13, cy + 2, muzzle_x - 1, cy + 2), fill=STEEL_DK, width=1)
        # Double brass reinforcement rings + flared muzzle rim
        for rx in (19, muzzle_x - 2):
            d.rectangle((rx, cy - 4, rx + 1, cy + 4), fill=GOLD, outline=OUT)
            put(rx, cy - 3, GOLD_HI)
            put(rx, cy + 3, GOLD_DK)

        # Fiery muzzle blast cone (3-layer crimson -> orange -> white-hot core)
        outer = [(muzzle_x + 1, cy - 2), (blast_x - 6, cy - 8), (blast_x, cy), (blast_x - 6, cy + 8), (muzzle_x + 1, cy + 2)]
        d.polygon(outer, fill=FIRE_SH, outline=OUT)
        mid = [(muzzle_x + 2, cy - 2), (blast_x - 8, cy - 5), (blast_x - 3, cy), (blast_x - 8, cy + 5), (muzzle_x + 2, cy + 2)]
        d.polygon(mid, fill=FIRE)
        core = [(muzzle_x + 2, cy - 1), (blast_x - 11, cy - 3), (blast_x - 7, cy), (blast_x - 11, cy + 3), (muzzle_x + 2, cy + 1)]
        d.polygon(core, fill=FIRE_HI)
        d.line((muzzle_x + 2, cy, blast_x - 10, cy), fill=FIRE_CORE, width=1)

        # Flying glowing cannonball + sparks ahead of blast!
        bx = min(60, blast_x + 5)
        d.ellipse((bx - 3, cy - 3, bx + 3, cy + 3), fill=STEEL_DK, outline=OUT)
        put(bx - 1, cy - 1, STEEL_HI)
        put(bx - 2, cy, FIRE_HI)
        # Flying embers
        put(blast_x + 2, cy - 5, GOLD_HI)
        put(blast_x + 1, cy + 5, FIRE_HI)

    return img


# ============================================================
# 3. STOCKADE — Hầm Giam (Iron-barred brig + brass padlock)
# ============================================================
def forge_stockade():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()

    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S:
            px[x, y] = c

    # Deep dark dungeon interior with subtle cold cyan depth gradient
    for y in range(10, 54):
        for x in range(10, 54):
            dist = abs(x - 32) + abs(y - 28)
            if dist < 14:
                put(x, y, (28, 48, 62, 255))
            elif dist < 24:
                put(x, y, (18, 28, 38, 255))
            else:
                put(x, y, (10, 14, 22, 255))

    # Faint stone wall masonry inside bottom
    for sy in (18, 28, 38, 48):
        d.line((10, sy, 54, sy), fill=(26, 36, 48, 255), width=1)

    # Heavy hanging chain & iron shackle in upper-left background
    for cy in range(13, 25, 3):
        d.rectangle((19, cy, 21, cy + 2), outline=STEEL_DK)
    d.arc((16, 23, 24, 31), start=0, end=360, fill=STEEL_SH, width=2)

    # Thick forged-iron vertical bars (with bevel highlights & rivets)
    for bx in (18, 27, 36, 45):
        d.rectangle((bx - 2, 10, bx + 2, 54), fill=STEEL_SH, outline=OUT)
        d.line((bx - 1, 11, bx - 1, 53), fill=STEEL_HI, width=1)
        d.line((bx, 11, bx, 53), fill=STEEL, width=1)
        d.line((bx + 1, 11, bx + 1, 53), fill=STEEL_DK, width=1)

    # Horizontal iron crossbar across upper middle
    d.rectangle((9, 25, 55, 29), fill=STEEL_SH, outline=OUT)
    d.line((10, 26, 54, 26), fill=STEEL_HI, width=1)
    d.line((10, 28, 54, 28), fill=STEEL_DK, width=1)
    for rx in (18, 27, 36, 45):
        put(rx, 27, GOLD_HI)
        put(rx, 28, GOLD_SH)

    # Massive Oak & Iron-cornered Ship Brig Outer Frame
    d.rectangle((5, 5, 58, 12), fill=WOOD, outline=OUT)
    d.line((6, 6, 57, 6), fill=WOOD_HI, width=1)
    d.line((6, 11, 57, 11), fill=WOOD_DK, width=1)

    d.rectangle((5, 52, 58, 59), fill=WOOD, outline=OUT)
    d.line((6, 53, 57, 53), fill=WOOD_HI, width=1)
    d.line((6, 58, 57, 58), fill=WOOD_DK, width=1)

    d.rectangle((5, 5, 12, 59), fill=WOOD, outline=OUT)
    d.line((6, 6, 6, 58), fill=WOOD_HI, width=1)
    d.line((11, 6, 11, 58), fill=WOOD_DK, width=1)

    d.rectangle((51, 5, 58, 59), fill=WOOD, outline=OUT)
    d.line((52, 6, 52, 58), fill=WOOD_HI, width=1)
    d.line((57, 6, 57, 58), fill=WOOD_DK, width=1)

    # Brushed Brass / Steel Corner Brackets with Rivets
    corners = [(4, 4), (50, 4), (4, 50), (50, 50)]
    for cx, cy in corners:
        d.rectangle((cx, cy, cx + 9, cy + 9), fill=STEEL_SH, outline=OUT)
        d.line((cx + 1, cy + 1, cx + 8, cy + 1), fill=STEEL_HI, width=1)
        d.line((cx + 1, cy + 1, cx + 1, cy + 8), fill=STEEL_HI, width=1)
        put(cx + 3, cy + 3, GOLD_HI)
        put(cx + 6, cy + 3, GOLD)
        put(cx + 3, cy + 6, GOLD)
        put(cx + 6, cy + 6, GOLD_SH)

    # Heavy Royal Brass Padlock front & center (overlapping iron bars!)
    # Shackle arch
    d.arc((27, 29, 43, 45), start=180, end=360, fill=OUT, width=6)
    d.arc((28, 30, 42, 44), start=180, end=360, fill=STEEL_HI, width=3)
    d.arc((29, 31, 41, 43), start=180, end=360, fill=STEEL, width=2)
    # Lock body
    d.rounded_rectangle((24, 38, 46, 56), radius=3, fill=GOLD, outline=OUT, width=1)
    d.line((25, 39, 45, 39), fill=GOLD_HI, width=1)
    d.line((25, 40, 25, 54), fill=GOLD_HI, width=1)
    d.line((25, 54, 45, 54), fill=GOLD_DK, width=2)
    d.line((44, 40, 44, 54), fill=GOLD_SH, width=2)
    # Ornamental corner rivets on padlock
    for lx, ly in [(27, 41), (42, 41), (27, 52), (42, 52)]:
        put(lx, ly, GOLD_DK)
    # Deep keyhole
    d.ellipse((32, 42, 38, 48), fill=OUT)
    d.polygon([(34, 46), (36, 46), (37, 52), (33, 52)], fill=OUT)
    # Ruby jewel crest gleam above keyhole
    put(35, 40, RED_HI)
    # Gleaming gold sparkle top-left of lock
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, 0), (1, 0), (0, -1), (0, 1)]:
        put(27 + dx, 39 + dy, GOLD_HI)
    put(27, 39, (255, 255, 240, 255))

    return img


r_img = forge_rustle()
v_img = forge_volley()
s_img = forge_stockade()

save_card(r_img, "rustle.png")
save_card(v_img, "volley_fire.png")
save_card(s_img, "stockade.png")

# Build 4x side-by-side QA contact sheet
sheet = Image.new("RGBA", (S * 4 * 3 + 48, S * 4 + 48), (14, 28, 38, 255))
for idx, im in enumerate((r_img, v_img, s_img)):
    up = im.resize((S * 4, S * 4), Image.NEAREST)
    sheet.alpha_composite(up, (16 + idx * (S * 4 + 8), 24))
sheet.save(QA_PATH)
print("Forged rustle.png, volley_fire.png, stockade.png + QA sheet.")
