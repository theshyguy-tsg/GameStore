"""Forge royal-tier 64x64 pixel-art sprites — Batch A (9 cards):
quickdraw, dodge, whiskey, snatch, duel, trading_post, stampede (Kraken), mail_coach, watering_hole
"""
import os
import shutil
import math
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\cards_royal_rest_a_qa.png"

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
SEA_SH = (20, 70, 118, 255)
SEA_DK = (12, 42, 82, 255)
IVORY_HI = (255, 250, 232, 255)
IVORY = (240, 224, 188, 255)
IVORY_SH = (196, 174, 132, 255)
TEAL_HI = (116, 234, 216, 255)
TEAL = (44, 168, 158, 255)
TEAL_SH = (22, 98, 96, 255)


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


# 1. QUICKDRAW — Khai Hỏa! (Royal flintlock pistol + blast)
def forge_quickdraw():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Smoke behind muzzle
    d.ellipse((44, 10, 58, 26), fill=(110, 120, 138, 200))
    d.ellipse((46, 12, 57, 23), fill=(176, 186, 204, 215))
    # Curved mahogany pistol grip
    d.polygon([(12, 48), (18, 52), (26, 36), (22, 29), (14, 38)], fill=WOOD, outline=OUT)
    d.line((15, 39, 22, 31), fill=WOOD_HI, width=1)
    d.line((17, 50, 25, 36), fill=WOOD_DK, width=1)
    # Gilded lion pommel cap
    d.ellipse((9, 46, 19, 56), fill=GOLD, outline=OUT)
    px[13, 49] = GOLD_HI; px[14, 49] = GOLD_HI
    # Brass trigger guard
    d.arc((22, 29, 34, 41), start=10, end=170, fill=GOLD, width=2)
    d.line((28, 30, 27, 36), fill=GOLD_HI, width=1)
    # Heavy steel + gold-inlaid barrel (angled slightly up-right)
    d.polygon([(20, 27), (44, 19), (46, 25), (22, 34)], fill=STEEL, outline=OUT)
    d.line((22, 28, 43, 21), fill=STEEL_HI, width=1)
    d.line((23, 32, 45, 24), fill=STEEL_DK, width=1)
    # Double gold barrel bands & flintlock mechanism
    d.line((31, 24, 33, 30), fill=GOLD, width=2)
    d.line((42, 20, 44, 26), fill=GOLD, width=2)
    d.polygon([(22, 23), (29, 21), (30, 26), (23, 28)], fill=GOLD, outline=OUT)
    px[25, 23] = GOLD_HI
    # Fiery muzzle blast cone
    d.polygon([(45, 20), (59, 10), (56, 21), (61, 29), (46, 25)], fill=FIRE_SH, outline=OUT)
    d.polygon([(46, 21), (55, 14), (54, 21), (57, 26), (46, 24)], fill=FIRE)
    d.polygon([(46, 21), (53, 18), (53, 23), (47, 23)], fill=FIRE_HI)
    d.line((46, 22, 52, 20), fill=FIRE_CORE, width=1)
    spark(px, 54, 12, GOLD_HI)
    spark(px, 58, 33, FIRE_HI)
    return img


# 2. DODGE — Bẻ Lái! (Gilded helm wheel + swirling wind/wave arcs)
def forge_dodge():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    cx, cy = 32, 32
    # Sweeping dynamic wind/dodge arcs behind wheel
    d.arc((4, 8, 56, 56), start=125, end=230, fill=TEAL_HI, width=3)
    d.arc((8, 12, 52, 52), start=130, end=220, fill=SEA_FOAM, width=1)
    d.arc((8, 8, 60, 56), start=-50, end=50, fill=TEAL_HI, width=3)
    d.arc((12, 12, 56, 52), start=-45, end=42, fill=SEA_FOAM, width=1)
    # 8 wooden spokes extending out as turned handles
    for k in range(8):
        ang = k * math.pi / 4 + 0.2
        x1 = cx + math.cos(ang) * 26
        y1 = cy + math.sin(ang) * 26
        x0 = cx + math.cos(ang) * 5
        y0 = cy + math.sin(ang) * 5
        d.line((x0, y0, x1, y1), fill=OUT, width=5)
        d.line((x0, y0, x1, y1), fill=WOOD_HI if k in (5, 6, 7) else WOOD, width=3)
        hx = int(cx + math.cos(ang) * 24)
        hy = int(cy + math.sin(ang) * 24)
        d.ellipse((hx - 3, hy - 3, hx + 3, hy + 3), fill=GOLD, outline=OUT)
        px[hx - 1, hy - 1] = GOLD_HI
    # Outer mahogany & brass wheel rim
    d.ellipse((cx - 19, cy - 19, cx + 19, cy + 19), outline=OUT, width=8)
    d.ellipse((cx - 18, cy - 18, cx + 18, cy + 18), outline=WOOD, width=6)
    d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), outline=GOLD, width=2)
    # Central brass hub with sapphire jewel
    d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=GOLD, outline=OUT)
    d.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=SEA_HI, outline=GOLD_DK)
    px[cx - 1, cy - 1] = (255, 255, 255, 255)
    spark(px, 12, 18, SEA_FOAM)
    spark(px, 53, 44, GOLD_HI)
    return img


# 3. WHISKEY — Rượu Rum (Royal ruby-amber rum bottle + anchor label)
def forge_whiskey():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Soft warm amber glow behind bottle
    d.ellipse((14, 18, 50, 56), fill=(214, 128, 38, 65))
    # Bottle neck
    d.rectangle((27, 10, 37, 24), fill=(92, 48, 24, 255), outline=OUT)
    # Crimson wax seal & cork
    d.rectangle((26, 6, 38, 12), fill=RED, outline=OUT)
    d.line((27, 7, 37, 7), fill=RED_HI, width=1)
    d.rectangle((26, 12, 38, 14), fill=GOLD, outline=OUT)
    d.polygon([(26, 12), (24, 17), (27, 15)], fill=RED)
    d.polygon([(38, 12), (40, 18), (37, 15)], fill=RED_SH)
    # Rounded royal bottle body
    d.rounded_rectangle((18, 22, 46, 56), radius=7, fill=(138, 52, 22, 255), outline=OUT, width=1)
    # Inner glowing amber rum fill
    d.rounded_rectangle((20, 26, 44, 54), radius=5, fill=(212, 108, 30, 255))
    d.rectangle((21, 27, 25, 52), fill=(248, 168, 64, 255))
    d.line((22, 28, 22, 50), fill=GOLD_HI, width=1)
    # Right shadow depth
    d.rectangle((39, 26, 43, 52), fill=(96, 30, 14, 255))
    # Ornate parchment & gold label
    d.rectangle((22, 33, 42, 48), fill=IVORY, outline=GOLD_SH)
    d.line((23, 34, 41, 34), fill=IVORY_HI, width=1)
    d.line((22, 33, 42, 33), fill=GOLD, width=1)
    d.line((22, 48, 42, 48), fill=GOLD, width=1)
    # Tiny crimson-gold anchor/cross emblem on label
    d.line((32, 36, 32, 45), fill=GOLD_DK, width=2)
    d.line((28, 39, 36, 39), fill=GOLD_DK, width=2)
    d.arc((27, 40, 37, 46), start=15, end=165, fill=RED, width=2)
    px[32, 36] = GOLD_HI
    # Bottle rim sparkle
    spark(px, 21, 25, (255, 255, 240, 255))
    spark(px, 49, 20, GOLD_HI)
    return img


# 4. SNATCH — Móc Câu Cướp (Forged 3-prong grappling hook + coiled rope)
def forge_snatch():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Thick coiled hemp rope trailing bottom-left
    d.arc((6, 34, 34, 58), start=30, end=270, fill=OUT, width=6)
    d.arc((6, 34, 34, 58), start=30, end=270, fill=(192, 152, 86, 255), width=4)
    d.arc((8, 36, 32, 56), start=45, end=240, fill=(236, 200, 126, 255), width=1)
    # Diagonal taut rope to hook ring
    d.line((22, 46, 36, 34), fill=OUT, width=5)
    d.line((22, 46, 36, 34), fill=(214, 174, 102, 255), width=3)
    # Brass shackle ring
    d.ellipse((19, 43, 29, 53), outline=OUT, width=4)
    d.ellipse((20, 44, 28, 52), outline=GOLD, width=2)
    # Central iron hook shaft
    d.line((26, 44, 48, 16), fill=OUT, width=6)
    d.line((26, 44, 48, 16), fill=STEEL, width=4)
    d.line((26, 43, 47, 16), fill=STEEL_HI, width=1)
    # Sweeping forged left & right barbed prongs
    d.polygon([(46, 18), (34, 11), (26, 20), (32, 19), (37, 15), (44, 22)], fill=STEEL, outline=OUT)
    d.line((34, 12, 27, 19), fill=STEEL_HI, width=1)
    d.polygon([(46, 19), (53, 31), (44, 39), (45, 33), (49, 28), (42, 21)], fill=STEEL, outline=OUT)
    d.line((52, 31, 45, 38), fill=STEEL_HI, width=1)
    # Center spear tip pointing upper-right
    d.polygon([(43, 17), (56, 7), (49, 21)], fill=STEEL_HI, outline=OUT)
    d.line((46, 19, 54, 9), fill=STEEL_SH, width=1)
    # Gold collar ring
    d.ellipse((42, 15, 50, 23), fill=GOLD, outline=OUT)
    px[45, 17] = GOLD_HI
    spark(px, 55, 8, (255, 255, 245, 255))
    spark(px, 28, 18, STEEL_HI)
    return img


# 5. DUEL — Đơn Đấu Mạn Tàu (Crossed royal cutlasses + clash spark)
def forge_duel():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Blade 1 (bottom-left hilt -> upper-right tip)
    d.polygon([(18, 42), (52, 8), (55, 12), (24, 46)], fill=STEEL, outline=OUT)
    d.line((20, 41, 51, 9), fill=STEEL_HI, width=2)
    d.line((24, 45, 54, 12), fill=STEEL_SH, width=1)
    # Blade 2 (bottom-right hilt -> upper-left tip)
    d.polygon([(46, 42), (12, 8), (9, 12), (40, 46)], fill=STEEL, outline=OUT)
    d.line((44, 41, 13, 9), fill=STEEL_HI, width=2)
    d.line((40, 45, 10, 12), fill=STEEL_SH, width=1)
    # Golden royal basket guards & hilts
    for hx, hy, side in [(16, 48, -1), (48, 48, 1)]:
        d.line((hx, hy, hx + side * 6, hy + 6), fill=OUT, width=6)
        d.line((hx, hy, hx + side * 6, hy + 6), fill=RED, width=4)
        d.ellipse((hx + side * 5 - 4, hy + 5 - 4, hx + side * 5 + 4, hy + 5 + 4), fill=GOLD, outline=OUT)
        d.ellipse((hx - side * 2 - 7, hy - 6, hx - side * 2 + 7, hy + 4), fill=GOLD, outline=OUT)
        px[hx - side * 2, hy - 2] = RED_HI
        px[hx - side * 2 - 2, hy - 4] = GOLD_HI
    # Huge bright clash starburst right at center (32, 26)
    cx, cy = 32, 26
    for ang_deg in range(0, 360, 45):
        ang = math.radians(ang_deg)
        rad = 10 if ang_deg % 90 == 0 else 6
        d.line((cx, cy, cx + math.cos(ang) * rad, cy + math.sin(ang) * rad), fill=FIRE_HI, width=2)
    d.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=FIRE_CORE)
    spark(px, 51, 10, STEEL_HI)
    spark(px, 13, 10, STEEL_HI)
    return img


# 6. TRADING POST — Chợ Nổi (Gilded treasure crate, crimson awning, gold coins)
def forge_trading_post():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Stall poles
    d.rectangle((10, 20, 14, 52), fill=WOOD_SH, outline=OUT)
    d.rectangle((50, 20, 54, 52), fill=WOOD_SH, outline=OUT)
    # Striped royal crimson & ivory market awning
    for i in range(6):
        x0 = 6 + i * 9
        col = RED if i % 2 == 0 else IVORY
        hi = RED_HI if i % 2 == 0 else IVORY_HI
        d.polygon([(x0, 18), (x0 + 9, 18), (x0 + 10, 25), (x0 - 1, 25)], fill=col, outline=OUT)
        d.line((x0 + 1, 19, x0 + 8, 19), fill=hi, width=1)
        d.chord((x0 - 1, 21, x0 + 10, 29), start=0, end=180, fill=col, outline=OUT)
    # Roof gold finial
    d.polygon([(32, 8), (37, 15), (27, 15)], fill=GOLD, outline=OUT)
    px[32, 10] = GOLD_HI
    # Wooden counter / market crate front
    d.rectangle((8, 36, 56, 54), fill=WOOD, outline=OUT)
    d.line((9, 37, 55, 37), fill=WOOD_HI, width=2)
    d.line((9, 44, 55, 44), fill=WOOD_DK, width=1)
    d.line((9, 53, 55, 53), fill=WOOD_DK, width=1)
    # Brass counter corners
    for cx in (8, 52):
        d.rectangle((cx, 36, cx + 4, 54), fill=GOLD_SH, outline=OUT)
        px[cx + 1, 38] = GOLD_HI
    # Gleaming gold coins, ruby & parchment scroll on counter!
    for gx, gy in [(19, 34), (24, 32), (29, 34), (22, 30), (26, 31)]:
        d.ellipse((gx - 3, gy - 3, gx + 3, gy + 3), fill=GOLD, outline=OUT)
        px[gx - 1, gy - 1] = GOLD_HI
    # Ruby gem chest item
    d.polygon([(40, 29), (46, 31), (46, 35), (38, 35), (36, 31)], fill=RED_HI, outline=OUT)
    px[40, 31] = (255, 220, 220, 255)
    # Brass balance crest on crate center
    d.ellipse((28, 41, 36, 49), fill=GOLD, outline=OUT)
    px[31, 43] = GOLD_HI
    spark(px, 24, 28, GOLD_HI)
    return img


# 7. STAMPEDE — Kraken Khuấy Động! (Menacing tentacles + glowing eye in maelstrom)
def forge_stampede():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    PURPLE_HI = (196, 86, 134, 255)
    PURPLE = (142, 38, 86, 255)
    PURPLE_SH = (76, 18, 52, 255)
    # Dark kraken dome peeking from center sea
    d.ellipse((20, 28, 44, 52), fill=PURPLE_SH, outline=OUT)
    d.ellipse((22, 30, 42, 48), fill=PURPLE)
    # Menacing glowing golden kraken eyes
    d.ellipse((25, 36, 31, 42), fill=GOLD_HI, outline=OUT)
    d.ellipse((33, 36, 39, 42), fill=GOLD_HI, outline=OUT)
    d.line((28, 37, 28, 41), fill=OUT, width=1)
    d.line((36, 37, 36, 41), fill=OUT, width=1)

    # 3 dramatic curling tentacles bursting out!
    def draw_tentacle(pts, base_w):
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 2)
            w = max(2, int(base_w * (1 - t * 0.72)))
            x0, y0 = pts[i]; x1, y1 = pts[i + 1]
            d.line((x0, y0, x1, y1), fill=OUT, width=w + 2)
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 2)
            w = max(2, int(base_w * (1 - t * 0.72)))
            x0, y0 = pts[i]; x1, y1 = pts[i + 1]
            d.line((x0, y0, x1, y1), fill=PURPLE if t < 0.65 else PURPLE_HI, width=w)
            if i % 2 == 1 and w >= 3:
                d.ellipse((x0 - 1, y0 - 1, x0 + 2, y0 + 2), fill=GOLD_HI, outline=OUT)

    draw_tentacle([(22, 46), (13, 38), (9, 26), (14, 15), (22, 12)], 8)
    draw_tentacle([(42, 46), (51, 36), (55, 22), (49, 10), (40, 8)], 9)
    draw_tentacle([(32, 34), (29, 22), (34, 11), (30, 5)], 6)

    # Roaring sapphire maelstrom waves across bottom
    for y in range(44, 57):
        for x in range(4, 60):
            edge = abs(x - 32)
            if y == 44 and edge < 24 and (x % 5 < 3):
                px[x, y] = SEA_FOAM
            elif y in (45, 46) and edge < 27:
                px[x, y] = SEA_FOAM if (x + y) % 7 == 0 else SEA_HI
            elif y in (47, 48, 49) and edge < 28:
                px[x, y] = SEA if (x % 6 < 4) else SEA_HI
            elif y in (50, 51, 52) and edge < 26:
                px[x, y] = SEA_SH
            elif y >= 53 and edge < 20:
                px[x, y] = SEA_DK
    spark(px, 49, 11, GOLD_HI)
    spark(px, 14, 15, (255, 232, 238, 255))
    return img


# 8. MAIL COACH — Thuyền Tiếp Tế (Supply skiff with strapped crates & sail)
def forge_mail_coach():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Mast + billowing cream/teal supply sail
    d.rectangle((22, 10, 25, 42), fill=WOOD_DK, outline=OUT)
    d.polygon([(25, 13), (45, 17), (47, 34), (25, 32)], fill=IVORY, outline=OUT)
    d.line((27, 15, 43, 18), fill=IVORY_HI, width=2)
    d.line((26, 22, 46, 25), fill=TEAL, width=3)
    d.line((26, 25, 46, 28), fill=TEAL_HI, width=1)
    # Pennant
    d.polygon([(22, 10), (12, 12), (22, 15)], fill=GOLD, outline=OUT)
    px[22, 9] = GOLD_HI
    # Stacked supply crate & strapped barrel on deck
    d.rectangle((28, 33, 41, 43), fill=WOOD_HI, outline=OUT)
    d.line((29, 34, 40, 42), fill=WOOD_DK, width=1)
    d.rectangle((28, 33, 41, 35), fill=GOLD_SH)
    d.rounded_rectangle((42, 34, 51, 43), radius=2, fill=WOOD, outline=OUT)
    d.line((42, 36, 51, 36), fill=STEEL, width=1)
    d.line((42, 41, 51, 41), fill=STEEL, width=1)
    # Sturdy skiff hull
    d.polygon([(8, 40), (56, 40), (50, 50), (14, 50)], fill=WOOD, outline=OUT)
    d.line((10, 41, 54, 41), fill=GOLD, width=2)
    d.line((14, 48, 50, 48), fill=WOOD_DK, width=2)
    # Water waves
    for x in range(8, 56):
        px[x, 50] = SEA_FOAM if (x // 4) % 2 == 0 else SEA_HI
        px[x, 51] = SEA_HI if (x % 5 < 3) else SEA
        if 12 <= x <= 52:
            px[x, 52] = SEA
        if 16 <= x <= 48:
            px[x, 53] = SEA_SH
    spark(px, 47, 15, GOLD_HI)
    return img


# 9. WATERING HOLE — Cảng Nghỉ (Harbor pier, glowing brass lantern, emerald palm)
def forge_watering_hole():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Glowing lantern warm halo
    d.ellipse((14, 16, 40, 42), fill=(255, 224, 118, 70))
    # Emerald palm tree on right side
    d.line((46, 46, 43, 22), fill=OUT, width=7)
    d.line((46, 46, 43, 22), fill=WOOD, width=5)
    for ex, ey in [(29, 18), (34, 12), (48, 12), (56, 19), (53, 28)]:
        d.line((43, 22, ex, ey), fill=OUT, width=6)
        d.line((43, 22, ex, ey), fill=(52, 182, 116, 255), width=4)
        d.line((43, 21, ex, ey - 1), fill=(116, 234, 154, 255), width=1)
    # Wooden pier deck & pilings
    d.rectangle((6, 40, 56, 47), fill=WOOD, outline=OUT)
    d.line((7, 41, 55, 41), fill=WOOD_HI, width=2)
    for px_i in (12, 28, 44):
        d.rectangle((px_i, 46, px_i + 5, 56), fill=WOOD_SH, outline=OUT)
    # Hanging brass harbor lantern post
    d.rectangle((16, 16, 20, 42), fill=WOOD_DK, outline=OUT)
    d.line((18, 16, 29, 16), fill=GOLD, width=3)
    d.rectangle((24, 21, 32, 33), fill=GOLD, outline=OUT)
    d.rectangle((26, 23, 30, 31), fill=FIRE_CORE)
    px[28, 27] = (255, 255, 255, 255)
    # Calm turquoise cove waves with golden reflection
    for y in range(49, 57):
        for x in range(4, 60):
            edge = abs(x - 32)
            if edge < 28 - (y - 49) * 2:
                if y == 49 and (x % 4 < 2):
                    px[x, y] = SEA_FOAM
                elif 24 <= x <= 32 and y <= 53:
                    px[x, y] = GOLD_HI if (x + y) % 2 == 0 else SEA_HI
                elif y <= 52:
                    px[x, y] = SEA_HI if y == 50 else SEA
                else:
                    px[x, y] = SEA_SH
    spark(px, 28, 19, GOLD_HI)
    return img


cards_a = [
    ("quickdraw.png", forge_quickdraw()),
    ("dodge.png", forge_dodge()),
    ("whiskey.png", forge_whiskey()),
    ("snatch.png", forge_snatch()),
    ("duel.png", forge_duel()),
    ("trading_post.png", forge_trading_post()),
    ("stampede.png", forge_stampede()),
    ("mail_coach.png", forge_mail_coach()),
    ("watering_hole.png", forge_watering_hole()),
]

for fname, im in cards_a:
    save_card(im, fname)

# 3x3 QA contact sheet (4x zoom per cell)
cell = S * 3
pad = 12
sheet = Image.new("RGBA", (cell * 3 + pad * 4, cell * 3 + pad * 4), (14, 28, 38, 255))
for idx, (_, im) in enumerate(cards_a):
    r, c = divmod(idx, 3)
    up = im.resize((cell, cell), Image.NEAREST)
    sheet.alpha_composite(up, (pad + c * (cell + pad), pad + r * (cell + pad)))
sheet.save(QA_PATH)
print("Forged Batch A (9 cards) + QA sheet.")
