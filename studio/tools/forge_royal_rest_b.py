"""Forge royal-tier 64x64 pixel-art sprites — Batch B (9 cards):
iron_plate, powder_keg, saddle_horse, brass_spyglass, frontier_six, twin_iron, long_repeater, cavalry_carbine, buffalo_rifle
"""
import os
import shutil
import math
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\cards_royal_rest_b_qa.png"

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
SEA_HI = (118, 214, 246, 255)
SEA_FOAM = (232, 250, 255, 255)
SEA = (38, 122, 178, 255)
TEAL_HI = (116, 234, 216, 255)
TEAL = (44, 168, 158, 255)
IVORY_HI = (255, 250, 232, 255)
IVORY = (240, 224, 188, 255)
IVORY_SH = (196, 174, 132, 255)


def save_card(img, name):
    p = os.path.join(OUT_WEB, name)
    img.save(p)
    shutil.copy2(p, os.path.join(OUT_STUDIO, name))


def spark(px, sx, sy, c=GOLD_HI):
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, 0), (1, 0), (0, -1), (0, 1)]:
        if 0 <= sx + dx < S and 0 <= sy + dy < S:
            px[sx + dx, sy + dy] = c
    if 0 <= sx < S and 0 <= sy < S:
        px[sx, sy] = (255, 255, 245, 255)


# 1. IRON PLATE — Vỏ Tàu Bọc Thép (Royal riveted steel & brass shield)
def forge_iron_plate():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    outer = [(12, 10), (32, 5), (52, 10), (50, 34), (42, 48), (32, 57), (22, 48), (14, 34)]
    inner = [(16, 14), (32, 9), (48, 14), (46, 33), (39, 45), (32, 52), (25, 45), (18, 33)]
    d.polygon(outer, fill=GOLD, outline=OUT)
    d.polygon(inner, fill=STEEL_SH, outline=OUT)
    # Left bevel bright steel plate
    d.polygon([(17, 15), (32, 10), (32, 51), (26, 44), (19, 33)], fill=STEEL)
    d.line((18, 16, 31, 11), fill=STEEL_HI, width=2)
    # Steel rivets along rim
    for rx, ry in [(18, 18), (46, 18), (19, 32), (45, 32), (26, 44), (38, 44), (32, 12)]:
        px[rx, ry] = GOLD_HI
    # Crossed brass reinforcement ribs + glowing sapphire core
    d.rectangle((30, 11, 34, 50), fill=GOLD, outline=OUT)
    d.rectangle((18, 28, 46, 32), fill=GOLD, outline=OUT)
    d.ellipse((24, 22, 40, 38), fill=GOLD, outline=OUT)
    d.ellipse((27, 25, 37, 35), fill=SEA_HI, outline=GOLD_DK)
    px[30, 28] = (255, 255, 255, 255)
    spark(px, 19, 15, (255, 255, 245, 255))
    return img


# 2. POWDER KEG — Mìn Biển (Spiked iron sea mine + sizzling fuse)
def forge_powder_keg():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    cx, cy = 32, 36
    # 8 heavy forged iron spikes radiating from mine
    for k in range(8):
        ang = k * math.pi / 4
        x0 = cx + math.cos(ang) * 14
        y0 = cy + math.sin(ang) * 14
        x1 = cx + math.cos(ang) * 24
        y1 = cy + math.sin(ang) * 24
        d.line((x0, y0, x1, y1), fill=OUT, width=7)
        d.line((x0, y0, x1, y1), fill=STEEL, width=4)
        px[int(x1), int(y1)] = RED_HI
    # Iron sphere body
    d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=STEEL_DK, outline=OUT)
    d.ellipse((cx - 14, cy - 15, cx + 12, cy + 11), fill=STEEL_SH)
    d.arc((cx - 13, cy - 13, cx + 11, cy + 11), start=190, end=275, fill=STEEL_HI, width=2)
    # Brass equator ring & glowing crimson danger eye
    d.rectangle((cx - 16, cy - 2, cx + 16, cy + 3), fill=GOLD, outline=OUT)
    d.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), fill=RED_SH, outline=OUT)
    d.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=RED_HI)
    px[cx - 1, cy - 1] = FIRE_CORE
    # Sizzling fuse top
    d.arc((30, 6, 48, 26), start=180, end=290, fill=(216, 178, 108, 255), width=3)
    d.ellipse((41, 4, 51, 14), fill=FIRE_SH)
    d.ellipse((43, 6, 49, 12), fill=FIRE_HI)
    px[46, 9] = FIRE_CORE
    spark(px, 46, 9, GOLD_HI)
    return img


# 3. SADDLE HORSE — Buồm Xuôi Gió (Billowing royal sail + wind ribbons)
def forge_saddle_horse():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Dynamic swirling wind lines
    d.arc((4, 10, 44, 34), start=170, end=310, fill=TEAL_HI, width=2)
    d.arc((2, 24, 36, 46), start=160, end=290, fill=SEA_FOAM, width=2)
    d.arc((10, 38, 42, 56), start=180, end=310, fill=TEAL_HI, width=2)
    # Mast & yardarm
    d.rectangle((22, 6, 26, 56), fill=WOOD, outline=OUT)
    d.line((23, 7, 23, 55), fill=WOOD_HI, width=1)
    d.line((20, 10, 48, 10), fill=GOLD, width=3)
    # Huge billowing wind-filled sail
    sail = [(26, 11), (46, 11), (56, 26), (52, 42), (38, 50), (26, 46)]
    d.polygon(sail, fill=IVORY, outline=OUT)
    d.polygon([(38, 12), (45, 12), (55, 26), (51, 41), (41, 45)], fill=IVORY_HI)
    d.polygon([(26, 12), (34, 12), (34, 46), (26, 45)], fill=IVORY_SH)
    # Royal teal & gold stripes
    d.line((27, 25, 54, 25), fill=TEAL, width=4)
    d.line((27, 25, 54, 25), fill=TEAL_HI, width=1)
    d.line((27, 36, 52, 36), fill=GOLD, width=3)
    # Flowing top gold pennant
    d.polygon([(26, 6), (44, 4), (39, 8), (44, 10), (26, 9)], fill=RED, outline=OUT)
    px[24, 5] = GOLD_HI
    spark(px, 53, 18, SEA_FOAM)
    return img


# 4. BRASS SPYGLASS — Kính Viễn Vọng (Engraved brass telescope + sapphire lens)
def forge_brass_spyglass():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # 3 telescoping segments (diagonal bottom-left -> top-right)
    # Small eyepiece
    d.polygon([(10, 49), (22, 38), (26, 43), (14, 54)], fill=GOLD_SH, outline=OUT)
    d.line((12, 49, 22, 39), fill=GOLD_HI, width=1)
    # Mid leather-wrapped mahogany barrel
    d.polygon([(20, 38), (34, 25), (41, 33), (27, 46)], fill=WOOD, outline=OUT)
    d.line((22, 38, 34, 26), fill=WOOD_HI, width=2)
    # Gold collar ring 1
    d.line((21, 37, 28, 45), fill=GOLD, width=4)
    # Large brass front tube
    d.polygon([(32, 24), (48, 10), (57, 20), (41, 35)], fill=GOLD, outline=OUT)
    d.line((34, 24, 48, 11), fill=GOLD_HI, width=2)
    d.line((41, 33, 55, 20), fill=GOLD_DK, width=2)
    # Sapphire crystal front lens
    d.ellipse((45, 8, 59, 22), fill=SEA_HI, outline=OUT)
    d.ellipse((48, 11, 56, 19), fill=SEA)
    d.arc((47, 10, 57, 20), start=190, end=280, fill=(255, 255, 255, 255), width=2)
    spark(px, 53, 12, (255, 255, 255, 255))
    spark(px, 34, 16, GOLD_HI)
    return img


# 5. FRONTIER SIX — Pháo Đôi (Tầm 2) (Twin brass deck guns firing)
def forge_frontier_six():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Twin barrels stacked/offset
    for by in (20, 34):
        d.polygon([(12, by - 4), (46, by - 2), (46, by + 6), (12, by + 8)], fill=STEEL_SH, outline=OUT)
        d.line((13, by - 2, 45, by), fill=STEEL_HI, width=1)
        d.rectangle((22, by - 3, 25, by + 7), fill=GOLD, outline=OUT)
        d.rectangle((42, by - 3, 46, by + 6), fill=GOLD, outline=OUT)
        # Double blast sparks
        d.polygon([(47, by), (58, by - 4), (55, by + 2), (58, by + 7), (47, by + 4)], fill=FIRE, outline=OUT)
        d.line((47, by + 2, 54, by + 2), fill=FIRE_CORE, width=1)
    # Wooden naval carriage + brass wheel
    d.rectangle((10, 40, 42, 50), fill=WOOD, outline=OUT)
    d.line((11, 41, 41, 41), fill=WOOD_HI, width=1)
    d.ellipse((14, 46, 26, 58), fill=WOOD_DK, outline=OUT)
    d.ellipse((18, 50, 22, 54), fill=GOLD)
    d.ellipse((30, 46, 42, 58), fill=WOOD_DK, outline=OUT)
    d.ellipse((34, 50, 38, 54), fill=GOLD)
    spark(px, 56, 15, GOLD_HI)
    return img


# 6. TWIN IRON — Pháo Xoay Liên Thanh (Brass revolving Gatling/swivel gun)
def forge_twin_iron():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Heavy iron tripod mount
    d.line((28, 36, 16, 56), fill=OUT, width=6); d.line((28, 36, 16, 56), fill=STEEL_SH, width=3)
    d.line((28, 36, 42, 56), fill=OUT, width=6); d.line((28, 36, 42, 56), fill=STEEL_SH, width=3)
    d.line((28, 36, 29, 54), fill=OUT, width=5); d.line((28, 36, 29, 54), fill=STEEL, width=2)
    # Brass receiver drum & ammo hopper
    d.rounded_rectangle((10, 20, 29, 36), radius=3, fill=GOLD, outline=OUT)
    d.line((11, 21, 28, 21), fill=GOLD_HI, width=1)
    d.ellipse((23, 24, 33, 34), fill=STEEL_SH, outline=OUT)
    # 4 rapid-fire parallel rotating barrels
    for by in (19, 23, 27, 31):
        d.rectangle((28, by, 49, by + 3), fill=STEEL, outline=OUT)
        d.line((29, by + 1, 48, by + 1), fill=STEEL_HI, width=1)
    # Gold muzzle clamp ring
    d.rectangle((45, 18, 49, 35), fill=GOLD, outline=OUT)
    # Rapid-fire golden muzzle burst
    d.polygon([(50, 20), (62, 14), (58, 24), (62, 34), (50, 32)], fill=FIRE_HI, outline=OUT)
    d.polygon([(50, 22), (57, 20), (57, 30), (50, 29)], fill=FIRE_CORE)
    # Ejected bright brass casings flying down-left
    for sx, sy in [(18, 12), (24, 10), (13, 15)]:
        d.rectangle((sx, sy, sx + 3, sy + 2), fill=GOLD_HI)
        px[sx + 2, sy + 2] = GOLD_SH
    return img


# 7. LONG REPEATER — Đại Bác 12-Pounder (Long ornate royal cannon + ammo)
def forge_long_repeater():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Long gleaming tapered cannon barrel
    d.polygon([(8, 24), (52, 19), (54, 27), (8, 36)], fill=STEEL_SH, outline=OUT)
    d.line((10, 26, 51, 21), fill=STEEL_HI, width=2)
    d.line((10, 29, 52, 24), fill=STEEL, width=2)
    # 3 gilded reinforcement bands + cascabel knob
    d.ellipse((3, 26, 11, 34), fill=GOLD, outline=OUT)
    for rx, ry0, ry1 in [(20, 22, 34), (36, 20, 30), (50, 18, 28)]:
        d.rectangle((rx, ry0, rx + 3, ry1), fill=GOLD, outline=OUT)
        px[rx + 1, ry0 + 1] = GOLD_HI
    # Heavy oak naval carriage
    d.polygon([(12, 34), (42, 34), (44, 46), (10, 46)], fill=WOOD, outline=OUT)
    d.line((13, 35, 41, 35), fill=WOOD_HI, width=1)
    # Iron-rimmed wheels
    for wx in (16, 36):
        d.ellipse((wx - 7, 42, wx + 7, 56), fill=WOOD_SH, outline=OUT)
        d.ellipse((wx - 6, 43, wx + 6, 55), outline=GOLD, width=2)
        d.ellipse((wx - 2, 47, wx + 2, 51), fill=GOLD_HI)
    # Pyramid of 3 iron cannonballs right
    for bx, by in [(49, 51), (55, 51), (52, 46)]:
        d.ellipse((bx - 3, by - 3, bx + 3, by + 3), fill=STEEL_DK, outline=OUT)
        px[bx - 1, by - 1] = STEEL_HI
    spark(px, 54, 18, GOLD_HI)
    return img


# 8. CAVALRY CARBINE — Pháo Mũi Tàu (Bronze bow-chaser over gilded prow)
def forge_cavalry_carbine():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Gilded ship prow / bow rail below
    d.polygon([(6, 38), (58, 44), (50, 56), (6, 56)], fill=WOOD, outline=OUT)
    d.line((8, 39, 56, 45), fill=GOLD, width=3)
    d.line((8, 39, 56, 45), fill=GOLD_HI, width=1)
    # Long sleek bronze/gold bow-chaser cannon angled forward
    d.polygon([(8, 28), (56, 15), (58, 22), (10, 38)], fill=GOLD_SH, outline=OUT)
    d.line((10, 29, 55, 16), fill=GOLD_HI, width=2)
    d.line((11, 33, 56, 19), fill=GOLD, width=2)
    # Steel reinforcement rings & flared muzzle
    for rx, ry0, ry1 in [(22, 24, 34), (40, 19, 28), (54, 14, 24)]:
        d.line((rx, ry0, rx + 2, ry1), fill=STEEL_HI, width=3)
    # Golden crest swivel mount
    d.rectangle((22, 33, 30, 44), fill=STEEL_SH, outline=OUT)
    px[26, 36] = GOLD_HI
    # Targeting sight glint far right
    spark(px, 58, 16, (255, 255, 245, 255))
    spark(px, 46, 11, SEA_HI)
    return img


# 9. BUFFALO RIFLE — Cối Đại Dương (Tầm 5) (Colossal angled ocean mortar)
def forge_buffalo_rifle():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Reinforced oak mortar bed
    d.polygon([(6, 42), (46, 42), (50, 54), (4, 54)], fill=WOOD, outline=OUT)
    d.line((8, 43, 45, 43), fill=WOOD_HI, width=2)
    d.rectangle((6, 51, 49, 55), fill=GOLD_SH, outline=OUT)
    # Colossal fat iron-and-gold mortar tilted up-right at 45°
    mortar = [(12, 38), (34, 16), (48, 30), (26, 48)]
    d.polygon(mortar, fill=STEEL_DK, outline=OUT)
    d.polygon([(14, 36), (34, 18), (40, 24), (20, 42)], fill=STEEL_SH)
    d.line((15, 35, 33, 19), fill=STEEL_HI, width=2)
    # Massive gold barrel collar & muzzle mouth
    d.line((30, 17, 46, 33), fill=GOLD, width=5)
    d.line((32, 18, 45, 31), fill=GOLD_HI, width=2)
    # Huge blazing skyward mortar shell eruption!
    d.polygon([(38, 18), (52, 4), (58, 10), (46, 26)], fill=FIRE_SH, outline=OUT)
    d.polygon([(40, 18), (50, 7), (54, 12), (44, 24)], fill=FIRE)
    d.polygon([(41, 18), (47, 11), (50, 14), (43, 21)], fill=FIRE_HI)
    px[45, 16] = FIRE_CORE
    # Huge glowing shell arc sparkle
    d.ellipse((51, 4, 59, 12), fill=STEEL_DK, outline=OUT)
    px[54, 6] = STEEL_HI
    spark(px, 55, 8, GOLD_HI)
    spark(px, 24, 15, FIRE_HI)
    return img


cards_b = [
    ("iron_plate.png", forge_iron_plate()),
    ("powder_keg.png", forge_powder_keg()),
    ("saddle_horse.png", forge_saddle_horse()),
    ("brass_spyglass.png", forge_brass_spyglass()),
    ("frontier_six.png", forge_frontier_six()),
    ("twin_iron.png", forge_twin_iron()),
    ("long_repeater.png", forge_long_repeater()),
    ("cavalry_carbine.png", forge_cavalry_carbine()),
    ("buffalo_rifle.png", forge_buffalo_rifle()),
]

for fname, im in cards_b:
    save_card(im, fname)

# 3x3 QA contact sheet (3x zoom per cell)
cell = S * 3
pad = 12
sheet = Image.new("RGBA", (cell * 3 + pad * 4, cell * 3 + pad * 4), (14, 28, 38, 255))
for idx, (_, im) in enumerate(cards_b):
    r, c = divmod(idx, 3)
    up = im.resize((cell, cell), Image.NEAREST)
    sheet.alpha_composite(up, (pad + c * (cell + pad), pad + r * (cell + pad)))
sheet.save(QA_PATH)
print("Forged Batch B (9 cards) + QA sheet.")
