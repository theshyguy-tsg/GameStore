"""
Phiên 3/4 (v2 — major creative upgrade):
  1. base_ghost_paul    — Paul Tàu Ma (violet+cyan spectral captain w/ floating mini-ghosts!)
  2. base_vulture_pedro — Pedro Nhặt Xác (weathered scavenger w/ flapping shoulder vulture & hook)
  3. base_hawk_rose     — Rose Mắt Ưng (alluring kimono-corsair swordswoman w/ SAKURA slash & petals!)
  4. base_doc_sid       — Bác Sĩ Sid (complete redesign: charismatic dark-crimson surgeon w/ stethoscope & glowing elixir!)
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
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\batch3_4_captains_qa.png")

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
BROWN_DK = (54, 28, 14, 255)
BROWN = (112, 66, 34, 255)
BROWN_HI = (168, 106, 58, 255)
DARK_DK = (18, 20, 30, 255)
DARK = (38, 42, 58, 255)
DARK_HI = (74, 80, 104, 255)
CYAN = (68, 226, 238, 255)
CYAN_HI = (206, 254, 255, 255)
GREEN = (44, 198, 114, 255)
GREEN_HI = (158, 252, 192, 255)
PUR_0 = (36, 16, 68, 255)
PUR_1 = (88, 42, 154, 255)
PUR_2 = (162, 102, 240, 255)
PUR_3 = (228, 198, 255, 255)
PINK_0 = (198, 58, 108, 255)
PINK_1 = (246, 128, 168, 255)
PINK_2 = (255, 198, 220, 255)
SKIN_TAN = ((236, 190, 146, 255), (198, 142, 98, 255), (146, 96, 58, 255))
SKIN_L = ((250, 216, 184, 255), (230, 180, 142, 255), (186, 132, 96, 255))


def save_gif(frames, path):
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, disposal=2)


# 1) Paul Tàu Ma — spectral VIOLET + CYAN phantom captain w/ 2 drifting little ghosts!
def build_paul():
    G0 = (16, 42, 62, 255)
    G1 = (32, 92, 122, 255)
    G2 = (82, 186, 206, 255)
    G3 = (182, 244, 250, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = [0, -1, -2, -2, -1, 0, 1, 1, 0, -1, -1, 0][f]
        sway = 1 if f in (2, 3, 4, 5) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Flowing tattered phantom coat blending spectral violet & teal ectoplasm
        d.polygon([(11, 28 + dy), (32, 28 + dy), (35, 40 + dy), (28, 44 + dy), (21, 39 + dy), (14, 44 + dy), (8, 40 + dy)], fill=PUR_1)
        d.polygon([(13, 29 + dy), (30, 29 + dy), (27, 39 + dy), (16, 39 + dy)], fill=G1)
        d.line([(11, 29 + dy), (8, 39 + dy)], fill=PUR_3, width=1)
        d.line([(32, 29 + dy), (35, 39 + dy)], fill=CYAN_HI, width=1)
        d.rectangle([19, 30 + dy, 24, 37 + dy], fill=PUR_3)
        d.rectangle([8, 27 + dy, 14, 30 + dy], fill=PUR_2)
        d.rectangle([29, 27 + dy, 35, 30 + dy], fill=CYAN_HI)

        # Ghostly pale skull-captain face w/ haunting violet-cyan glowing eyes
        d.polygon([(15, 16 + dy), (28, 16 + dy), (28, 26 + dy), (24, 29 + dy), (19, 29 + dy), (15, 26 + dy)], fill=G3)
        d.rectangle([15, 16 + dy, 28, 17 + dy], fill=PUR_2)
        d.rectangle([17, 20 + dy, 20, 23 + dy], fill=PUR_0)
        d.rectangle([23, 20 + dy, 26, 23 + dy], fill=PUR_0)
        eye_col = WHITE if f % 4 in (0, 1) else PUR_3
        d.point((18, 21 + dy), fill=eye_col)
        d.point((24, 21 + dy), fill=CYAN_HI)
        d.line([(17, 26 + dy), (26, 26 + dy)], fill=PUR_0, width=1)
        for bx in (18, 21, 24):
            d.point((bx, 27 + dy), fill=PUR_0)

        # Tattered violet-rimmed phantom tricorn w/ trailing spirit ribbon
        d.polygon([(6, 16 + dy), (35, 12 + dy), (36, 16 + dy), (7, 19 + dy)], fill=PUR_0)
        d.polygon([(11, 12 + dy), (29, 7 + dy), (32, 13 + dy), (12, 16 + dy)], fill=PUR_1)
        d.line([(8, 16 + dy), (35, 12 + dy)], fill=PUR_3, width=1)
        d.rectangle([20, 10 + dy, 23, 13 + dy], fill=CYAN_HI)
        d.polygon([(31, 10 + dy), (39, 6 + dy + sway), (37, 12 + dy + sway)], fill=PUR_2)

        # Swinging violet-cyan soul lantern
        lx = 39 + sway
        ly = 23 + dy
        d.line([(33, 28 + dy), (lx, ly)], fill=G3, width=1)
        d.rectangle([lx - 3, ly, lx + 3, ly + 8], fill=PUR_0)
        d.rectangle([lx - 2, ly + 1, lx + 2, ly + 7], fill=PUR_2 if f % 2 == 0 else CYAN)
        d.rectangle([lx - 1, ly + 3, lx + 1, ly + 5], fill=WHITE)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # 2 cute/spooky miniature floating ghosts orbiting Paul!
        g1y = 11 + int(round(math.sin(f * math.pi / 6) * 3))
        g1x = 5 + (1 if f in (3, 4, 5, 6) else 0)
        od.polygon([(g1x, g1y), (g1x + 5, g1y), (g1x + 6, g1y + 6), (g1x + 3, g1y + 4), (g1x, g1y + 6)], fill=PUR_3)
        od.point((g1x + 1, g1y + 2), fill=PUR_0)
        od.point((g1x + 4, g1y + 2), fill=PUR_0)

        g2y = 33 + int(round(math.cos(f * math.pi / 6) * 3))
        g2x = 40 - (1 if f in (2, 3, 4, 5) else 0)
        od.polygon([(g2x, g2y), (g2x + 5, g2y), (g2x + 6, g2y + 6), (g2x + 3, g2y + 4), (g2x, g2y + 6)], fill=CYAN_HI)
        od.point((g2x + 1, g2y + 2), fill=PUR_0)
        od.point((g2x + 4, g2y + 2), fill=PUR_0)

        # Rising violet & cyan ectoplasm specks
        for k in range(4):
            wx = [8, 16, 28, 37][k] + ((f + k) % 3 - 1)
            wy = 43 - (f * 3 + k * 7) % 28
            od.point((wx, wy), fill=PUR_3 if k % 2 == 0 else CYAN_HI)
        frames.append(out)
    return frames


# 2) Pedro Nhặt Xác — unchanged bold scavenger w/ flapping shoulder vulture
def build_pedro():
    s_hi, s_mid, s_sh = SKIN_TAN
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        flap = f in (2, 3, 4, 8, 9)
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.polygon([(7, 30 + dy), (37, 30 + dy), (40, 44 + dy), (5, 44 + dy)], fill=BROWN_DK)
        d.polygon([(11, 30 + dy), (33, 30 + dy), (35, 42 + dy), (9, 42 + dy)], fill=BROWN)
        d.line([(12, 31 + dy), (32, 31 + dy)], fill=BROWN_HI, width=1)
        d.line([(12, 31 + dy), (33, 42 + dy)], fill=GOLD, width=1)
        d.line([(32, 31 + dy), (11, 42 + dy)], fill=BROWN_DK, width=1)
        d.rectangle([20, 35 + dy, 25, 39 + dy], fill=GOLD_HI)
        for tx in (8, 16, 26, 35):
            d.rectangle([tx, 43 + dy, tx + 2, 45 + dy], fill=BROWN_DK)
        d.polygon([(16, 17 + dy), (30, 17 + dy), (30, 29 + dy), (23, 32 + dy), (16, 29 + dy)], fill=s_mid)
        d.rectangle([16, 17 + dy, 30, 18 + dy], fill=s_sh)
        d.line([(16, 18 + dy), (30, 24 + dy)], fill=INK, width=1)
        d.rectangle([17, 20 + dy, 22, 24 + dy], fill=DARK_DK)
        if f == 10:
            d.line([(25, 22 + dy), (28, 22 + dy)], fill=INK, width=1)
        else:
            d.rectangle([25, 20 + dy, 28, 23 + dy], fill=INK)
            d.point((25, 20 + dy), fill=GOLD_SP)
        d.polygon([(16, 26 + dy), (30, 26 + dy), (28, 32 + dy), (18, 32 + dy)], fill=DARK_DK)
        d.line([(21, 27 + dy), (26, 27 + dy)], fill=WHITE, width=1)
        d.polygon([(6, 16 + dy), (38, 14 + dy), (39, 17 + dy), (7, 19 + dy)], fill=BROWN_DK)
        d.polygon([(13, 14 + dy), (16, 7 + dy), (30, 7 + dy), (33, 14 + dy)], fill=BROWN)
        d.rectangle([14, 12 + dy, 32, 14 + dy], fill=GOLD)
        d.rectangle([25, 8 + dy, 29, 11 + dy], fill=BROWN_HI)
        d.rectangle([34, 24 + dy, 38, 31 + dy], fill=BROWN)
        d.polygon([(38, 22 + dy), (43, 22 + dy), (44, 26 + dy), (40, 28 + dy), (41, 25 + dy)], fill=STEEL_HI)
        bx, by = 7, 23 + dy
        if flap:
            d.polygon([(bx - 4, by - 4), (bx + 2, by + 1), (bx + 1, by + 4), (bx - 5, by)], fill=DARK_HI)
        d.rectangle([bx - 1, by, bx + 6, by + 6], fill=DARK_DK)
        d.rectangle([bx + 1, by - 3, bx + 6, by + 1], fill=DARK)
        d.point((bx + 5, by - 2), fill=GOLD_HI)
        d.rectangle([bx + 6, by - 1, bx + 8, by], fill=BROWN_HI)
        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        if f in (1, 2, 6, 7):
            od.point((42, 19 + dy), fill=GOLD_SP)
            od.point((44, 20 + dy), fill=GOLD_HI)
        frames.append(out)
    return frames


# 3) Rose Mắt Ưng — alluring raven-haired samurai-corsair swordswoman w/ SAKURA slash & floating petals!
def build_rose():
    s_hi, s_mid, s_sh = SKIN_L
    HAIR_DK = (18, 12, 30, 255)
    HAIR = (42, 28, 62, 255)
    HAIR_HI = (118, 86, 152, 255)
    LIP = (224, 52, 84, 255)
    LIP_HI = (255, 134, 158, 255)
    BLUSH = (248, 152, 166, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        sway = 1 if f in (2, 3, 4, 5) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Silky sweeping raven-violet hair cascading past waist
        d.polygon([(8, 12 + dy), (29, 12 + dy), (31, 35 + dy), (26, 43 + dy), (9, 43 + dy), (4 + sway, 30 + dy)], fill=HAIR_DK)
        d.polygon([(10, 14 + dy), (28, 14 + dy), (29, 34 + dy), (10, 39 + dy), (6 + sway, 28 + dy)], fill=HAIR)
        d.line([(9, 16 + dy), (6 + sway, 27 + dy), (9, 37 + dy)], fill=HAIR_HI, width=1)

        # Alluring fitted off-shoulder crimson kimono-corset w/ gold obi sash
        d.polygon([(12, 29 + dy), (27, 29 + dy), (26, 34 + dy), (13, 34 + dy)], fill=s_mid)
        d.line([(17, 30 + dy), (22, 30 + dy)], fill=s_sh, width=1)
        d.polygon([(11, 33 + dy), (28, 33 + dy), (27, 44 + dy), (12, 44 + dy)], fill=RED_DK)
        d.polygon([(12, 33 + dy), (27, 33 + dy), (26, 41 + dy), (13, 41 + dy)], fill=RED)
        # Elegant diagonal gold-trimmed kimono lapel
        d.line([(13, 33 + dy), (22, 40 + dy)], fill=PINK_2, width=1)
        d.line([(26, 33 + dy), (17, 40 + dy)], fill=GOLD_HI, width=1)
        # Fitted gold & dark-rose obi waist sash
        d.rectangle([12, 40 + dy, 27, 44 + dy], fill=GOLD)
        d.rectangle([13, 41 + dy, 26, 42 + dy], fill=GOLD_HI)
        d.rectangle([18, 40 + dy, 21, 44 + dy], fill=PINK_0)

        # Slender oval feminine face + rosy cheeks + sultry winged lashes
        d.rectangle([16, 26 + dy, 22, 30 + dy], fill=s_sh)
        d.polygon([(12, 15 + dy), (25, 15 + dy), (25, 24 + dy), (21, 28 + dy), (16, 28 + dy), (12, 24 + dy)], fill=s_mid)
        d.rectangle([18, 26 + dy, 20, 27 + dy], fill=s_hi)
        # Flowing diagonal bangs + ornate sakura blossom hair pin!
        d.polygon([(10, 14 + dy), (26, 13 + dy), (18, 19 + dy), (10, 19 + dy)], fill=HAIR)
        d.rectangle([23, 10 + dy, 28, 14 + dy], fill=PINK_1)
        d.point((25, 12 + dy), fill=GOLD_HI)
        d.point((23, 10 + dy), fill=PINK_2)
        d.point((27, 14 + dy), fill=PINK_2)
        d.ellipse([10, 23 + dy, 12, 25 + dy], outline=GOLD_HI, width=1)  # gold earring

        # Rosy blush + winged dark eyes (+ alluring wink f8,9)
        d.rectangle([13, 23 + dy, 14, 24 + dy], fill=BLUSH)
        d.rectangle([23, 23 + dy, 24, 24 + dy], fill=BLUSH)
        d.rectangle([14, 19 + dy, 16, 22 + dy], fill=INK)
        d.point((14, 19 + dy), fill=WHITE)
        d.point((15, 21 + dy), fill=PINK_1)
        d.line([(12, 18 + dy), (17, 18 + dy)], fill=INK, width=1)
        if f in (8, 9):
            d.line([(20, 21 + dy), (24, 21 + dy)], fill=INK, width=1)
        else:
            d.rectangle([21, 19 + dy, 23, 22 + dy], fill=INK)
            d.point((21, 19 + dy), fill=WHITE)
            d.point((22, 21 + dy), fill=PINK_1)
            d.line([(20, 18 + dy), (25, 18 + dy)], fill=INK, width=1)
        d.rectangle([17, 25 + dy, 20, 26 + dy], fill=LIP)
        d.point((18, 25 + dy), fill=LIP_HI)

        # Sleek curved Sakura Katana swept diagonally up-right!
        d.line([(22, 38 + dy), (27, 33 + dy)], fill=PINK_0, width=2)  # wrapped hilt
        d.rectangle([25, 31 + dy, 29, 34 + dy], fill=GOLD_HI)        # ornate tsuba guard
        d.line([(27, 31 + dy), (44, 11 + dy)], fill=STEEL_HI, width=2)
        d.line([(28, 30 + dy), (44, 12 + dy)], fill=PINK_2, width=1)  # sakura-tinted edge

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Dramatic animated SAKURA SLASH ARC sweeping across the katana (f1..f6)!
        if f in (1, 2, 3, 4, 5, 6):
            od.arc([20, 8 + dy, 46, 36 + dy], start=280 - f * 12, end=355, fill=PINK_1, width=2)
            od.arc([22, 10 + dy, 44, 34 + dy], start=295 - f * 12, end=350, fill=WHITE, width=1)
        # Floating cherry-blossom petals drifting across the whole sprite!
        petals = [(5, 9), (41, 7), (35, 32), (8, 37), (43, 21)]
        for k, (px0, py0) in enumerate(petals):
            px = (px0 - f * 2 + k * 5) % 44 + 2
            py = (py0 + f * 2 + k * 3) % 42 + 2
            od.rectangle([px, py, px + 1, py + 1], fill=PINK_2 if k % 2 == 0 else PINK_1)
            if (f + k) % 3 == 0:
                od.point((px + 1, py), fill=WHITE)
        frames.append(out)
    return frames


# 4) Bác Sĩ Sid — COMPLETE REDESIGN: charismatic dark-crimson Plague-Alchemist Ship Surgeon
#    w/ wide leather surgeon hat, stylish silver-streaked hair, gold stethoscope & glowing elixir vial!
def build_sid():
    s_hi, s_mid, s_sh = SKIN_L
    COAT_0 = (44, 16, 26, 255)
    COAT_1 = (98, 28, 42, 255)
    COAT_2 = (146, 48, 64, 255)
    SILV = (212, 222, 236, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Sweeping high-collared dark-crimson surgeon trench coat
        d.polygon([(6, 29 + dy), (35, 29 + dy), (38, 44 + dy), (3, 44 + dy)], fill=COAT_0)
        d.polygon([(9, 29 + dy), (32, 29 + dy), (34, 44 + dy), (7, 44 + dy)], fill=COAT_1)
        d.line([(10, 30 + dy), (8, 43 + dy)], fill=COAT_2, width=1)
        # Crisp cream waistcoat & ruby bowtie
        d.rectangle([17, 30 + dy, 25, 44 + dy], fill=WHITE)
        d.rectangle([19, 31 + dy, 23, 33 + dy], fill=RED_HI)
        # Brass-and-slate stethoscope draped around neck!
        d.line([(14, 30 + dy), (15, 38 + dy), (20, 41 + dy)], fill=GOLD_HI, width=1)
        d.line([(27, 30 + dy), (26, 38 + dy), (21, 41 + dy)], fill=GOLD_HI, width=1)
        d.ellipse([19, 39 + dy, 23, 43 + dy], fill=CYAN_HI, outline=GOLD_HI)
        # Tall upturned collar framing chin
        d.polygon([(11, 27 + dy), (16, 29 + dy), (14, 33 + dy), (9, 30 + dy)], fill=COAT_2)
        d.polygon([(30, 27 + dy), (25, 29 + dy), (27, 33 + dy), (32, 30 + dy)], fill=COAT_2)

        # Handsome sharp face + dashing silver-streaked hair + golden eyes + subtle goatee
        d.polygon([(13, 16 + dy), (29, 16 + dy), (28, 28 + dy), (22, 30 + dy), (19, 30 + dy), (13, 27 + dy)], fill=s_mid)
        # Silver-streaked dark hair sweeping down left temple
        d.polygon([(11, 15 + dy), (29, 15 + dy), (19, 20 + dy), (11, 23 + dy)], fill=DARK_DK)
        d.line([(13, 16 + dy), (12, 22 + dy)], fill=SILV, width=1)
        if f == 10:
            d.line([(15, 22 + dy), (18, 22 + dy)], fill=INK, width=1)
            d.line([(23, 22 + dy), (26, 22 + dy)], fill=INK, width=1)
        else:
            d.rectangle([16, 21 + dy, 18, 23 + dy], fill=INK)
            d.point((16, 21 + dy), fill=GOLD_SP)
            d.rectangle([23, 21 + dy, 25, 23 + dy], fill=INK)
            d.point((23, 21 + dy), fill=GOLD_SP)
        # Sharp goatee & confident slight smirk
        d.rectangle([19, 27 + dy, 23, 29 + dy], fill=DARK_DK)
        d.line([(19, 26 + dy), (24, 25 + dy)], fill=s_sh, width=1)

        # Stylish wide-brimmed dark leather surgeon hat w/ glowing emerald-gold medical band
        d.polygon([(4, 15 + dy), (37, 13 + dy), (38, 16 + dy), (5, 18 + dy)], fill=DARK_DK)
        d.polygon([(11, 14 + dy), (15, 6 + dy), (28, 6 + dy), (31, 14 + dy)], fill=DARK)
        d.rectangle([12, 12 + dy, 30, 14 + dy], fill=COAT_2)
        # Gold emblem badge w/ luminous emerald medical cross
        d.rectangle([18, 7 + dy, 24, 12 + dy], fill=GOLD_HI)
        d.rectangle([20, 8 + dy, 22, 11 + dy], fill=GREEN)
        d.rectangle([19, 9 + dy, 23, 10 + dy], fill=GREEN_HI)

        # Glowing emerald-cyan heart-elixir flask raised right!
        d.rectangle([38, 21 + dy, 41, 24 + dy], fill=GOLD_HI)
        d.rectangle([37, 24 + dy, 42, 26 + dy], fill=WHITE)
        d.ellipse([34, 25 + dy, 45, 36 + dy], fill=GREEN, outline=WHITE)
        d.ellipse([36, 27 + dy, 43, 33 + dy], fill=CYAN_HI if f % 4 in (0, 1) else GREEN_HI)
        d.point((38, 28 + dy), fill=WHITE)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Rising golden-emerald healing "+" particles above elixir!
        for k in range(3):
            cy = 21 - (f * 2 + k * 6) % 16 + dy
            cx = [36, 42, 39][k]
            col = GREEN_HI if k % 2 == 0 else GOLD_SP
            if 2 <= cy < 44:
                od.point((cx, cy), fill=col)
                od.point((cx - 1, cy), fill=col)
                od.point((cx + 1, cy), fill=col)
                od.point((cx, cy - 1), fill=col)
                od.point((cx, cy + 1), fill=col)
        frames.append(out)
    return frames


def main():
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    jobs = [
        ("base_ghost_paul", "Paul Tàu Ma", build_paul()),
        ("base_vulture_pedro", "Pedro Nhặt Xác", build_pedro()),
        ("base_hawk_rose", "Rose Mắt Ưng", build_rose()),
        ("base_doc_sid", "Bác Sĩ Sid", build_sid()),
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
