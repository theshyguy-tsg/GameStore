"""
Phiên 4/4 — Final flagship 48x48 animated pixel-art GIFs for Loạn Biển base captains:
  1. base_heavy_slab — Slab Pháo Nặng (burly cannon master w/ shoulder naval cannon, blast & embers)
  2. base_empty_suzy — Suzy Tay Trắng (alluring blonde violet-corset lady w/ fanning fate cards & sparkles)
  3. base_crow_sam   — Sam Nhặt Xác (gothic raven-mantled mystic w/ flapping crow & violet feathers)
  4. base_wild_willy — Willy Nổi Loạn (fiery bandana rebel w/ ammo bandolier, twin flares & rebel sparks)
Matches approved faction sprites (48x48, transparent bg, thick #0a0e18 outline, 12f @ 120ms).
"""
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_iconic_characters as base

ROOT = Path(r"c:\Users\congk\bang")
OUT_DIRS = [
    ROOT / "studio" / "assets" / "characters",
    ROOT / "studio" / "public" / "assets" / "characters",
    ROOT / "web-preview" / "assets" / "characters",
]
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\batch4_4_captains_qa.png")

N_FRAMES = 12
FRAME_MS = 120

INK = (10, 14, 24, 255)
WHITE = (255, 254, 248, 255)
GOLD_DK = (128, 80, 16, 255)
GOLD = (224, 168, 48, 255)
GOLD_HI = (252, 226, 126, 255)
GOLD_SP = (255, 252, 220, 255)
STEEL_DK = (42, 54, 72, 255)
STEEL = (112, 132, 158, 255)
STEEL_HI = (198, 220, 240, 255)
STEEL_SP = (244, 252, 255, 255)
RED_DK = (112, 18, 28, 255)
RED = (196, 40, 52, 255)
RED_HI = (246, 98, 88, 255)
ORANGE = (248, 142, 42, 255)
NAVY_DK = (12, 24, 48, 255)
NAVY = (26, 54, 98, 255)
BROWN_DK = (54, 28, 14, 255)
BROWN = (112, 66, 34, 255)
BROWN_HI = (168, 106, 58, 255)
DARK_DK = (16, 18, 28, 255)
DARK = (38, 42, 58, 255)
DARK_HI = (78, 84, 110, 255)
PUR_0 = (42, 18, 76, 255)
PUR_1 = (98, 46, 168, 255)
PUR_2 = (168, 108, 244, 255)
PUR_3 = (232, 206, 255, 255)
CYAN_HI = (206, 254, 255, 255)
SKIN_TAN = ((236, 190, 146, 255), (198, 142, 98, 255), (146, 96, 58, 255))
SKIN_L = ((250, 216, 184, 255), (230, 180, 142, 255), (186, 132, 96, 255))
SKIN_PALE = ((232, 238, 246, 255), (192, 202, 218, 255), (138, 152, 172, 255))


def save_gif(frames, path):
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, disposal=2)


# 1) Slab Pháo Nặng — burly crimson-bearded cannon master w/ shoulder bronze cannon, blast & embers
def build_slab():
    s_hi, s_mid, s_sh = SKIN_TAN
    AUB_DK = (108, 34, 18, 255)
    AUB = (176, 62, 32, 255)
    AUB_HI = (224, 106, 56, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        recoil = -1 if f in (2, 3) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Heavy wide leather greatcoat & brass-studded shoulders
        d.polygon([(5, 29 + dy), (35, 29 + dy), (38, 44 + dy), (3, 44 + dy)], fill=DARK_DK)
        d.polygon([(8, 29 + dy), (32, 29 + dy), (34, 44 + dy), (6, 44 + dy)], fill=DARK)
        # Bold diagonal scarlet sash & heavy brass cannonball belt
        d.line([(9, 30 + dy), (29, 43 + dy)], fill=RED, width=4)
        d.line([(9, 30 + dy), (29, 43 + dy)], fill=RED_HI, width=1)
        d.rectangle([7, 39 + dy, 33, 43 + dy], fill=BROWN_DK)
        d.rectangle([18, 38 + dy, 23, 43 + dy], fill=GOLD_HI)
        # Armored brass shoulder guards
        d.rectangle([4, 28 + dy, 12, 33 + dy], fill=GOLD)
        d.rectangle([4, 28 + dy, 12, 29 + dy], fill=GOLD_HI)

        # Rugged scarred face + fiery braided full beard
        d.polygon([(12, 16 + dy), (28, 16 + dy), (28, 28 + dy), (22, 31 + dy), (16, 31 + dy), (12, 28 + dy)], fill=s_mid)
        d.line([(14, 19 + dy), (17, 25 + dy)], fill=RED_HI, width=1)
        d.rectangle([14, 19 + dy, 18, 20 + dy], fill=AUB_DK)
        d.rectangle([22, 19 + dy, 26, 20 + dy], fill=AUB_DK)
        if f == 10:
            d.line([(15, 22 + dy), (18, 22 + dy)], fill=INK, width=1)
            d.line([(22, 22 + dy), (25, 22 + dy)], fill=INK, width=1)
        else:
            d.rectangle([15, 21 + dy, 17, 23 + dy], fill=INK)
            d.rectangle([23, 21 + dy, 25, 23 + dy], fill=INK)
            d.point((15, 21 + dy), fill=GOLD_SP)
            d.point((23, 21 + dy), fill=GOLD_SP)
        # Grand thick braided auburn beard w/ brass rings
        d.polygon([(11, 25 + dy), (29, 25 + dy), (27, 36 + dy), (20, 39 + dy), (13, 36 + dy)], fill=AUB)
        d.rectangle([13, 25 + dy, 27, 28 + dy], fill=AUB_HI)
        d.line([(15, 30 + dy), (18, 36 + dy)], fill=AUB_DK, width=1)
        d.line([(25, 30 + dy), (22, 36 + dy)], fill=AUB_DK, width=1)
        d.rectangle([18, 34 + dy, 22, 36 + dy], fill=GOLD_HI)
        d.line([(17, 26 + dy), (23, 26 + dy)], fill=WHITE, width=1)

        # Iron-banded massive bicorn captain hat w/ crimson feather plume
        d.polygon([(3, 16 + dy), (20, 6 + dy), (35, 16 + dy), (32, 18 + dy), (6, 18 + dy)], fill=DARK_DK)
        d.polygon([(8, 14 + dy), (20, 8 + dy), (30, 14 + dy)], fill=DARK_HI)
        d.line([(5, 16 + dy), (20, 7 + dy), (33, 16 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([18, 10 + dy, 22, 13 + dy], fill=GOLD_HI)
        d.polygon([(27, 9 + dy), (32, 2 + dy), (36, 4 + dy), (30, 10 + dy)], fill=RED_HI)

        # Heavy shoulder-mounted steel & brass naval cannon (recoils on shot!)
        cx0 = 28 + recoil
        d.polygon([(cx0, 22 + dy), (cx0 + 16, 19 + dy), (cx0 + 17, 28 + dy), (cx0, 31 + dy)], fill=STEEL_DK)
        d.polygon([(cx0 + 1, 23 + dy), (cx0 + 15, 20 + dy), (cx0 + 16, 25 + dy), (cx0 + 1, 28 + dy)], fill=STEEL)
        d.line([(cx0 + 2, 23 + dy), (cx0 + 14, 21 + dy)], fill=STEEL_HI, width=1)
        d.rectangle([cx0 + 13, 19 + dy, cx0 + 16, 28 + dy], fill=GOLD_HI)
        d.rectangle([cx0 + 3, 22 + dy, cx0 + 6, 30 + dy], fill=GOLD)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Dramatic cannon muzzle blast (f2, f3) + billowing smoke (f4..f7)!
        if f in (2, 3):
            od.polygon([(44, 18 + dy), (47, 13 + dy), (47, 30 + dy), (44, 25 + dy)], fill=GOLD_HI)
            od.polygon([(44, 20 + dy), (47, 18 + dy), (47, 26 + dy), (44, 24 + dy)], fill=WHITE)
            od.point((46, 15 + dy), fill=RED_HI)
            od.point((46, 28 + dy), fill=ORANGE)
        if 4 <= f <= 8:
            sy = 20 - (f - 4) * 2 + dy
            sx = 41 + (f - 4) % 3
            od.rectangle([sx, sy, min(46, sx + 5), sy + 3], fill=(224, 232, 244, 220))
            od.point((sx + 1, sy - 1), fill=WHITE)
        # Rising fiery embers
        for k, ex0 in enumerate((6, 11, 39)):
            ey = 38 - (f * 3 + k * 7) % 26
            od.point((ex0 + (f % 2), ey), fill=GOLD_SP if (f + k) % 2 == 0 else ORANGE)
        frames.append(out)
    return frames


# 2) Suzy Tay Trắng — alluring platinum-blonde violet-corset lady w/ fanning fate cards & star aura
def build_suzy():
    s_hi, s_mid, s_sh = SKIN_L
    BL_DK = (176, 128, 44, 255)
    BL = (238, 198, 98, 255)
    BL_HI = (255, 240, 178, 255)
    LIP = (218, 52, 92, 255)
    LIP_HI = (255, 136, 168, 255)
    BLUSH = (248, 152, 166, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        sway = 1 if f in (2, 3, 4, 5) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Flowing voluminous platinum-blonde wavy hair
        d.polygon([(8, 13 + dy), (32, 13 + dy), (34 + sway, 33 + dy), (30, 42 + dy), (10, 42 + dy), (6 + sway, 32 + dy)], fill=BL_DK)
        d.polygon([(10, 15 + dy), (30, 15 + dy), (32 + sway, 31 + dy), (10, 39 + dy), (8 + sway, 29 + dy)], fill=BL)
        d.line([(10, 17 + dy), (8 + sway, 29 + dy)], fill=BL_HI, width=1)
        d.line([(30, 17 + dy), (31 + sway, 29 + dy)], fill=BL_HI, width=1)

        # Off-shoulder cream blouse + fitted laced royal-purple corset
        d.polygon([(12, 30 + dy), (28, 30 + dy), (27, 35 + dy), (13, 35 + dy)], fill=s_mid)
        d.line([(17, 31 + dy), (23, 31 + dy)], fill=s_sh, width=1)
        d.polygon([(10, 33 + dy), (30, 33 + dy), (29, 37 + dy), (11, 37 + dy)], fill=WHITE)
        d.line([(11, 33 + dy), (29, 33 + dy)], fill=GOLD_HI, width=1)
        # Royal-purple corset waist w/ golden criss-cross lacing
        d.polygon([(13, 36 + dy), (27, 36 + dy), (26, 44 + dy), (14, 44 + dy)], fill=PUR_1)
        d.polygon([(13, 36 + dy), (16, 36 + dy), (16, 44 + dy), (14, 44 + dy)], fill=PUR_2)
        d.polygon([(24, 36 + dy), (27, 36 + dy), (26, 44 + dy), (24, 44 + dy)], fill=PUR_0)
        d.line([(18, 36 + dy), (22, 42 + dy)], fill=GOLD_HI, width=1)
        d.line([(22, 36 + dy), (18, 42 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([19, 42 + dy, 21, 44 + dy], fill=GOLD_HI)

        # Slender oval feminine face + hoop earrings + winged lashes
        d.rectangle([17, 27 + dy, 23, 30 + dy], fill=s_sh)
        d.polygon([(13, 16 + dy), (26, 16 + dy), (26, 24 + dy), (22, 29 + dy), (17, 29 + dy), (13, 24 + dy)], fill=s_mid)
        d.rectangle([18, 27 + dy, 21, 28 + dy], fill=s_hi)
        # Side-swept blonde bang
        d.polygon([(11, 15 + dy), (24, 14 + dy), (17, 20 + dy), (11, 20 + dy)], fill=BL)
        d.ellipse([10, 23 + dy, 12, 26 + dy], outline=GOLD_HI, width=1)
        d.ellipse([27, 23 + dy, 29, 26 + dy], outline=GOLD_HI, width=1)
        d.rectangle([14, 24 + dy, 15, 25 + dy], fill=BLUSH)
        d.rectangle([24, 24 + dy, 25, 25 + dy], fill=BLUSH)
        d.rectangle([15, 20 + dy, 17, 23 + dy], fill=INK)
        d.point((15, 20 + dy), fill=WHITE)
        d.point((16, 22 + dy), fill=PUR_2)
        d.line([(13, 19 + dy), (18, 19 + dy)], fill=INK, width=1)
        if f in (8, 9):
            d.line([(21, 22 + dy), (25, 22 + dy)], fill=INK, width=1)
        else:
            d.rectangle([22, 20 + dy, 24, 23 + dy], fill=INK)
            d.point((22, 20 + dy), fill=WHITE)
            d.point((23, 22 + dy), fill=PUR_2)
            d.line([(21, 19 + dy), (26, 19 + dy)], fill=INK, width=1)
        d.rectangle([18, 26 + dy, 21, 27 + dy], fill=LIP)
        d.point((19, 26 + dy), fill=LIP_HI)

        # Tilted royal-violet captain tricorn w/ gold rim & white feather plume
        d.polygon([(4, 16 + dy), (34, 11 + dy), (35, 14 + dy), (5, 19 + dy)], fill=PUR_0)
        d.polygon([(9, 12 + dy), (29, 7 + dy), (31, 12 + dy), (10, 15 + dy)], fill=PUR_1)
        d.line([(6, 16 + dy), (34, 11 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([19, 10 + dy, 22, 12 + dy], fill=GOLD_HI)
        d.polygon([(27, 8 + dy), (33, 1 + dy), (38, 4 + dy), (31, 9 + dy)], fill=WHITE)
        d.point((33, 3 + dy), fill=PUR_2)

        # Levitating golden-violet fate cards shimmering on right ("empty hand -> draw!")
        cy = 24 + dy + [0, -1, -2, -2, -1, 0, 1, 1, 0, -1, 0, 0][f]
        d.rectangle([34, cy - 5, 41, cy + 5], fill=WHITE)
        d.rectangle([36, cy - 2, 39, cy + 2], fill=PUR_2)
        d.rectangle([38, cy - 8, 44, cy + 2], fill=GOLD_HI)
        d.rectangle([39, cy - 7, 43, cy + 1], fill=PUR_1)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Orbiting violet-gold destiny sparkles around Suzy
        for k, (sx, sy) in enumerate([(6, 11), (42, 11), (5, 34), (43, 35), (22, 4)]):
            if (f + k * 2) % 4 in (0, 1):
                col = GOLD_SP if k % 2 == 0 else PUR_3
                od.point((sx, sy + dy), fill=WHITE)
                od.point((sx - 1, sy + dy), fill=col)
                od.point((sx + 1, sy + dy), fill=col)
        frames.append(out)
    return frames


# 3) Sam Nhặt Xác — fresh iconic redesign (crimson-gold Boa-inspired empress silhouette + LARGE standout
#    iridescent blue-violet Raven perched prominently on her outstretched gloved hand!)
def build_sam():
    s_hi, s_mid, s_sh = SKIN_L
    HAIR_0 = (16, 12, 26, 255)
    HAIR_1 = (38, 28, 56, 255)
    HAIR_2 = (92, 74, 134, 255)
    GOWN_0 = (96, 16, 36, 255)
    GOWN_1 = (176, 30, 62, 255)
    GOWN_2 = (228, 74, 102, 255)
    CROW_0 = (20, 22, 42, 255)
    CROW_1 = (46, 54, 98, 255)
    CROW_2 = (108, 126, 206, 255)
    CROW_HI = (182, 198, 255, 255)
    LIP = (212, 34, 72, 255)
    LIP_HI = (255, 138, 168, 255)
    BLUSH = (248, 152, 168, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        wing_open = f in (1, 2, 3, 4, 8, 9)
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Shift empress slightly LEFT (center x=17) to give the giant standout crow full open stage on RIGHT!
        # Subtle golden-rose halo behind head (high contrast against dark ocean bg!)
        d.arc([7, 4 + dy, 28, 25 + dy], start=190, end=350, fill=GOLD_HI, width=1)

        # Flowing silky jet-black hair swept back off shoulders
        d.polygon([(5, 13 + dy), (27, 13 + dy), (30, 35 + dy), (26, 44 + dy), (4, 44 + dy), (2, 31 + dy)], fill=HAIR_0)
        d.polygon([(7, 15 + dy), (25, 15 + dy), (27, 32 + dy), (7, 40 + dy), (4, 29 + dy)], fill=HAIR_1)
        d.line([(6, 17 + dy), (4, 30 + dy)], fill=HAIR_2, width=1)

        # Regal crimson & gold Boa-inspired high-slit corset gown + ivory fur trim
        # Bare graceful shoulders & sculpted décolletage
        d.polygon([(9, 29 + dy), (25, 29 + dy), (24, 37 + dy), (10, 37 + dy)], fill=s_mid)
        d.line([(13, 30 + dy), (21, 30 + dy)], fill=s_sh, width=1)
        d.ellipse([11, 32 + dy, 17, 37 + dy], fill=s_hi)
        d.ellipse([17, 32 + dy, 23, 37 + dy], fill=s_hi)
        d.line([(17, 34 + dy), (17, 37 + dy)], fill=s_sh, width=1)

        # Sculpted crimson sweetheart corset bodice w/ gold filigree
        d.polygon([(8, 35 + dy), (13, 33 + dy), (17, 36 + dy), (21, 33 + dy), (26, 35 + dy), (24, 44 + dy), (10, 44 + dy)], fill=GOWN_1)
        d.polygon([(8, 35 + dy), (13, 33 + dy), (15, 40 + dy), (10, 44 + dy)], fill=GOWN_2)
        d.polygon([(21, 33 + dy), (26, 35 + dy), (24, 44 + dy), (19, 40 + dy)], fill=GOWN_0)
        d.line([(8, 35 + dy), (13, 33 + dy), (17, 36 + dy), (21, 33 + dy), (26, 35 + dy)], fill=GOLD_HI, width=1)
        # Gold waist belt & dangling ruby-gold jewel
        d.rectangle([10, 42 + dy, 24, 44 + dy], fill=GOLD)
        d.point((17, 38 + dy), fill=GOLD_HI)
        d.point((17, 40 + dy), fill=CYAN_HI if f % 4 in (0, 1) else GOLD_SP)
        # White plush feather trim framing LEFT shoulder
        d.polygon([(2, 31 + dy), (9, 29 + dy), (10, 35 + dy), (3, 37 + dy)], fill=WHITE)
        d.line([(3, 36 + dy), (9, 34 + dy)], fill=STEEL_HI, width=1)

        # Outstretched dark-velvet gloved arm extending RIGHT as the crow's grand perch!
        d.polygon([(24, 33 + dy), (39, 31 + dy), (40, 34 + dy), (24, 37 + dy)], fill=DARK_DK)
        d.line([(25, 33 + dy), (39, 31 + dy)], fill=GOLD_HI, width=1)

        # Slender neck & porcelain oval face (poised chin tilted slightly!)
        d.rectangle([14, 26 + dy, 19, 30 + dy], fill=s_sh)
        d.polygon([(11, 15 + dy), (23, 15 + dy), (23, 22 + dy), (19, 27 + dy), (15, 27 + dy), (11, 22 + dy)], fill=s_mid)
        d.rectangle([16, 25 + dy, 18, 26 + dy], fill=s_hi)
        # Center-part glossy black hime-cut locks
        d.polygon([(8, 15 + dy), (14, 11 + dy), (17, 15 + dy), (11, 20 + dy), (8, 26 + dy)], fill=HAIR_0)
        d.polygon([(26, 15 + dy), (20, 11 + dy), (17, 15 + dy), (23, 20 + dy), (26, 26 + dy)], fill=HAIR_0)
        d.line([(12, 12 + dy), (10, 18 + dy)], fill=HAIR_2, width=1)
        # Gold snake/drop earrings!
        d.line([(8, 22 + dy), (8, 26 + dy)], fill=GOLD_HI, width=1)
        d.line([(26, 22 + dy), (26, 26 + dy)], fill=GOLD_HI, width=1)
        # Sultry winged eyes + playful wink (f8,9) + glossy red smirk
        d.rectangle([12, 22 + dy, 13, 23 + dy], fill=BLUSH)
        d.rectangle([21, 22 + dy, 22, 23 + dy], fill=BLUSH)
        d.rectangle([13, 19 + dy, 15, 21 + dy], fill=INK)
        d.point((13, 19 + dy), fill=WHITE)
        d.line([(10, 18 + dy), (15, 18 + dy)], fill=INK, width=1)
        if f in (8, 9):
            d.line([(19, 20 + dy), (23, 20 + dy)], fill=INK, width=1)
        else:
            d.rectangle([19, 19 + dy, 21, 21 + dy], fill=INK)
            d.point((19, 19 + dy), fill=WHITE)
            d.line([(19, 18 + dy), (24, 18 + dy)], fill=INK, width=1)
        d.rectangle([15, 24 + dy, 19, 25 + dy], fill=LIP)
        d.point((16, 24 + dy), fill=LIP_HI)

        # Ornate gold hair-comb crown w/ crimson gem
        d.polygon([(12, 12 + dy), (17, 7 + dy), (22, 12 + dy)], fill=GOLD_HI)
        d.point((17, 10 + dy), fill=GOWN_2)

        # === GIANT STANDOUT IRIDESCENT RAVEN perched clearly in OPEN SPACE on right arm! ===
        rx, ry = 35, 20 + dy
        # Long sleek blue-violet tail feathers angling down-right
        d.polygon([(rx + 2, ry + 7), (rx + 9, ry + 15), (rx + 5, ry + 16), (rx, ry + 9)], fill=CROW_1)
        # Articulated wide flapping iridescent wings!
        if wing_open:
            d.polygon([(rx - 2, ry + 2), (rx - 9, ry - 9), (rx + 2, ry - 5), (rx + 4, ry + 2)], fill=CROW_1)
            d.polygon([(rx + 3, ry + 2), (rx + 12, ry - 10), (rx + 10, ry + 2), (rx + 4, ry + 6)], fill=CROW_2)
            d.line([(rx - 8, ry - 8), (rx + 1, ry - 4)], fill=CROW_HI, width=1)
            d.line([(rx + 11, ry - 9), (rx + 9, ry + 1)], fill=CROW_HI, width=1)
        else:
            d.polygon([(rx - 1, ry + 3), (rx - 5, ry - 1), (rx + 5, ry), (rx + 7, ry + 8), (rx, ry + 9)], fill=CROW_1)
            d.line([(rx - 4, ry - 1), (rx + 5, ry + 1)], fill=CROW_HI, width=1)
        # Plump raven torso w/ bright sheen
        d.ellipse([rx - 3, ry + 1, rx + 5, ry + 10], fill=CROW_0)
        d.ellipse([rx - 1, ry + 2, rx + 4, ry + 7], fill=CROW_1)
        d.point((rx + 1, ry + 3), fill=CROW_HI)
        # Sharp proud raven head facing LEFT toward the empress!
        d.ellipse([rx - 4, ry - 4, rx + 3, ry + 3], fill=CROW_1)
        d.point((rx - 1, ry - 1), fill=GOLD_SP)  # bright glowing amber eye!
        d.polygon([(rx - 4, ry - 1), (rx - 9, ry), (rx - 4, ry + 2)], fill=GOLD_HI)  # bold golden curved beak!
        # Golden claws gripping gloved arm
        d.line([(rx - 1, ry + 10), (rx + 3, ry + 10)], fill=GOLD_HI, width=1)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Crisp floating iridescent raven feathers & gold glints
        for k, (fx0, fy0) in enumerate([(3, 9), (44, 15), (32, 41)]):
            fy = (fy0 + f * 2) % 42 + 2
            fx = max(1, min(45, fx0 + ((f + k) % 3 - 1)))
            od.rectangle([fx, fy, fx + 2, fy + 1], fill=CROW_HI if k % 2 == 0 else PUR_2)
        if f in (2, 3, 8, 9):
            od.point((17, 6 + dy), fill=WHITE)
            od.point((rx - 2, ry - 2), fill=GOLD_SP)
        frames.append(out)
    return frames


# 4) Willy Nổi Loạn — fiery red-bandana pirate rebel w/ ammo bandolier, twin flares & rebel sparks
def build_willy():
    s_hi, s_mid, s_sh = SKIN_TAN
    FIRE_0 = (168, 42, 18, 255)
    FIRE_1 = (232, 86, 28, 255)
    FIRE_2 = (255, 168, 56, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        wave = 1 if f % 4 in (1, 2) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Open sleeveless crimson rebel coat over tanned chest + X-bandolier!
        d.polygon([(8, 30 + dy), (36, 30 + dy), (39, 44 + dy), (6, 44 + dy)], fill=RED_DK)
        d.polygon([(11, 30 + dy), (33, 30 + dy), (35, 44 + dy), (9, 44 + dy)], fill=RED)
        d.rectangle([18, 30 + dy, 26, 44 + dy], fill=s_mid)
        # Crossed golden bullet/powder bandoliers!
        d.line([(12, 30 + dy), (32, 43 + dy)], fill=BROWN_DK, width=2)
        d.line([(32, 30 + dy), (12, 43 + dy)], fill=BROWN_DK, width=2)
        for bx, by in ((15, 32), (19, 35), (25, 35), (29, 32), (22, 37)):
            d.point((bx, by + dy), fill=GOLD_HI)
        # Spiked brass rebel wrist/shoulder guards
        d.rectangle([6, 29 + dy, 12, 33 + dy], fill=GOLD)
        d.rectangle([32, 29 + dy, 38, 33 + dy], fill=GOLD)

        # Wild spiky flame-orange hair flaring outward
        d.polygon([(10, 19 + dy), (13, 6 + dy), (19, 10 + dy), (22, 4 + dy), (26, 10 + dy), (32, 6 + dy), (34, 19 + dy)], fill=FIRE_1)
        d.polygon([(14, 13 + dy), (22, 6 + dy), (29, 13 + dy)], fill=FIRE_2)

        # Fierce tanned face + cheek scar + wild grin + goatee
        d.polygon([(15, 16 + dy), (29, 16 + dy), (29, 28 + dy), (22, 31 + dy), (15, 28 + dy)], fill=s_mid)
        d.line([(16, 19 + dy), (19, 25 + dy)], fill=RED_HI, width=1)
        if f == 9:
            d.line([(17, 21 + dy), (20, 21 + dy)], fill=INK, width=1)
            d.line([(24, 21 + dy), (27, 21 + dy)], fill=INK, width=1)
        else:
            d.rectangle([17, 20 + dy, 19, 23 + dy], fill=INK)
            d.rectangle([25, 20 + dy, 27, 23 + dy], fill=INK)
            d.point((17, 20 + dy), fill=WHITE)
            d.point((25, 20 + dy), fill=WHITE)
        d.rectangle([16, 19 + dy, 20, 19 + dy], fill=FIRE_0)
        d.rectangle([24, 19 + dy, 28, 19 + dy], fill=FIRE_0)
        d.rectangle([19, 26 + dy, 25, 27 + dy], fill=WHITE)  # fierce wide grin
        d.rectangle([20, 28 + dy, 24, 31 + dy], fill=FIRE_0)  # goatee

        # Iconic crimson rebel bandana wrapped low w/ fluttering tails flying right!
        d.rectangle([13, 14 + dy, 31, 17 + dy], fill=RED_HI)
        d.line([(14, 15 + dy), (30, 15 + dy)], fill=GOLD_HI, width=1)
        d.polygon([(31, 14 + dy), (40, 12 + dy + wave), (39, 16 + dy + wave), (31, 17 + dy)], fill=RED_HI)
        d.polygon([(31, 16 + dy), (38, 19 + dy + wave), (36, 22 + dy + wave), (30, 18 + dy)], fill=RED)

        # Raised twin flintlocks blazing wildly left & right!
        d.rectangle([2, 24 + dy, 11, 27 + dy], fill=STEEL_HI)
        d.rectangle([4, 27 + dy, 7, 32 + dy], fill=BROWN)
        d.rectangle([34, 24 + dy, 43, 27 + dy], fill=STEEL_HI)
        d.rectangle([38, 27 + dy, 41, 32 + dy], fill=BROWN)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Rapid wild dual muzzle flashes & crackling fire-sparks!
        if f in (1, 5, 9):
            od.rectangle([0, 22 + dy, 3, 28 + dy], fill=GOLD_HI)
            od.rectangle([1, 24 + dy, 2, 26 + dy], fill=WHITE)
        if f in (3, 7, 11):
            od.rectangle([43, 22 + dy, 46, 28 + dy], fill=GOLD_HI)
            od.rectangle([44, 24 + dy, 45, 26 + dy], fill=WHITE)
        for k, sx0 in enumerate((7, 17, 30, 42)):
            sy = 37 - (f * 4 + k * 6) % 30
            od.point((sx0 + (f % 2), sy), fill=GOLD_SP if (f + k) % 2 == 0 else ORANGE)
        frames.append(out)
    return frames


def main():
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    jobs = [
        ("base_heavy_slab", "Slab Pháo Nặng", build_slab()),
        ("base_empty_suzy", "Suzy Tay Trắng", build_suzy()),
        ("base_crow_sam", "Sam Nhặt Xác", build_sam()),
        ("base_wild_willy", "Willy Nổi Loạn", build_willy()),
    ]

    cell = 112
    sheet = Image.new("RGBA", (4 * cell, 4 * cell), (16, 22, 32, 255))
    sd = ImageDraw.Draw(sheet)

    for col, (cid, name_vi, frames) in enumerate(jobs):
        for out_dir in OUT_DIRS:
            save_gif(frames, out_dir / f"{cid}.gif")
        for row, fidx in enumerate((0, 3, 6, 9)):
            cx = col * cell
            cy = row * cell
            sd.rectangle([cx + 4, cy + 4, cx + cell - 4, cy + cell - 4], fill=(24, 34, 48, 255), outline=(198, 148, 66, 255), width=2)
            up = frames[fidx].resize((80, 80), Image.NEAREST)
            sheet.alpha_composite(up, (cx + 16, cy + 10))
            sd.text((cx + 6, cy + cell - 18), f"{cid.replace('base_', '')[:12]} f{fidx}", fill=(243, 224, 181, 255))
        print(f"OK {cid}.gif ({name_vi}, {N_FRAMES}f @ {FRAME_MS}ms)")

    sheet.save(QA_PATH)
    print(f"QA_SHEET={QA_PATH}")


if __name__ == "__main__":
    main()
