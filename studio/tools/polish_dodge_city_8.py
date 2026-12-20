"""
Upgraded flagship 48x48 animated pixel-art GIFs for Cảng Bạc (Dodge City) — 8 captains:
  Matches exact polish_batch4.py craft: NO boxy inner outlines, single outer #0a0e18 outline pass,
  3-tone shading, expressive blinking/winking faces, bold silhouettes, iconic props, 12f @ 120ms.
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
QA_A = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\dc_batch1_upgrade_qa.png")
QA_B = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\dc_batch2_upgrade_qa.png")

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
RED_DK = (112, 18, 28, 255)
RED = (196, 40, 52, 255)
RED_HI = (246, 98, 88, 255)
NAVY_DK = (12, 24, 48, 255)
NAVY = (28, 56, 102, 255)
NAVY_HI = (64, 104, 168, 255)
DARK_DK = (18, 20, 30, 255)
DARK = (42, 46, 64, 255)
DARK_HI = (82, 88, 114, 255)
BROWN_DK = (54, 28, 14, 255)
BROWN = (112, 66, 34, 255)
BROWN_HI = (168, 106, 58, 255)
CYAN = (76, 224, 236, 255)
CYAN_HI = (206, 254, 255, 255)
PUR_0 = (42, 18, 76, 255)
PUR_1 = (102, 48, 172, 255)
PUR_2 = (174, 118, 246, 255)
PUR_3 = (236, 212, 255, 255)
GRN_DK = (16, 62, 42, 255)
GRN = (32, 124, 78, 255)
GRN_HI = (92, 202, 134, 255)
SKIN_L = ((250, 218, 188, 255), (230, 182, 146, 255), (186, 132, 98, 255))
SKIN_T = ((236, 190, 146, 255), (198, 142, 98, 255), (148, 96, 58, 255))
SKIN_P = ((234, 240, 248, 255), (194, 204, 220, 255), (138, 152, 172, 255))


def save_gif(frames, name):
    for od in OUT_DIRS:
        od.mkdir(parents=True, exist_ok=True)
    p0 = OUT_DIRS[0] / name
    frames[0].save(p0, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, disposal=2)
    for od in OUT_DIRS[1:]:
        (od / name).write_bytes(p0.read_bytes())


def draw_eyes(d, x_l, x_r, y, wink=False, blink=False):
    if blink:
        d.line([(x_l, y + 1), (x_l + 2, y + 1)], fill=INK, width=1)
        d.line([(x_r, y + 1), (x_r + 2, y + 1)], fill=INK, width=1)
        return
    d.rectangle([x_l, y, x_l + 2, y + 2], fill=INK)
    d.point((x_l + 1, y), fill=WHITE)
    if wink:
        d.line([(x_r, y + 1), (x_r + 2, y + 1)], fill=INK, width=1)
    else:
        d.rectangle([x_r, y, x_r + 2, y + 2], fill=INK)
        d.point((x_r + 1, y), fill=WHITE)


# 1) dc_canyon_kid — Thiếu Niên San Hô (energetic coral-haired reef surfer, glowing trident/shell, bubbles)
def build_canyon_kid():
    s_hi, s_mid, s_sh = SKIN_T
    CORAL_DK = (158, 42, 42, 255)
    CORAL = (232, 86, 76, 255)
    CORAL_HI = (255, 162, 142, 255)
    TEAL_DK = (16, 78, 92, 255)
    TEAL = (36, 152, 168, 255)
    TEAL_HI = (106, 224, 232, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Flowing white reef scarf tail waving on left
        sw = 1 if f % 6 < 3 else -1
        d.polygon([(14, 30 + dy), (6, 33 + sw + dy), (8, 39 + sw + dy), (15, 36 + dy)], fill=WHITE)
        d.line([(8, 35 + sw + dy), (14, 33 + dy)], fill=TEAL_HI, width=1)

        # Athletic teal reef vest & bronze pauldrons
        d.polygon([(12, 30 + dy), (30, 30 + dy), (32, 44 + dy), (10, 44 + dy)], fill=TEAL_DK)
        d.polygon([(14, 30 + dy), (28, 30 + dy), (30, 44 + dy), (12, 44 + dy)], fill=TEAL)
        d.polygon([(18, 30 + dy), (24, 30 + dy), (21, 39 + dy)], fill=s_mid)
        # Coral shoulder wrap + gold belt buckle
        d.rectangle([10, 29 + dy, 32, 32 + dy], fill=CORAL)
        d.rectangle([11, 29 + dy, 31, 30 + dy], fill=CORAL_HI)
        d.rectangle([11, 40 + dy, 31, 43 + dy], fill=BROWN_DK)
        d.rectangle([19, 39 + dy, 23, 43 + dy], fill=GOLD_HI)
        # Glowing turquoise seashell amulet
        d.ellipse([18, 32 + dy, 24, 38 + dy], fill=CYAN)
        d.point((20, 34 + dy), fill=WHITE)

        # Sculpted chin & cheerful face
        d.polygon([(14, 16 + dy), (28, 16 + dy), (27, 27 + dy), (23, 30 + dy), (19, 30 + dy), (15, 27 + dy)], fill=s_mid)
        d.polygon([(15, 17 + dy), (26, 17 + dy), (25, 26 + dy), (16, 26 + dy)], fill=s_hi)
        # Cheek blush & confident grin
        d.point((15, 24 + dy), fill=(242, 132, 126, 255))
        d.point((26, 24 + dy), fill=(242, 132, 126, 255))
        d.line([(16, 19 + dy), (19, 19 + dy)], fill=CORAL_DK, width=1)
        d.line([(23, 19 + dy), (26, 19 + dy)], fill=CORAL_DK, width=1)
        draw_eyes(d, 16, 23, 21 + dy, wink=(f in (8, 9)))
        d.line([(19, 26 + dy), (23, 26 + dy)], fill=WHITE, width=2)

        # Wild coral-spiked hair + white forehead bandana
        d.polygon([(12, 19 + dy), (11, 11 + dy), (16, 13 + dy), (19, 5 + dy), (23, 10 + dy), (27, 6 + dy), (29, 12 + dy), (32, 9 + dy), (30, 19 + dy)], fill=CORAL)
        d.polygon([(14, 14 + dy), (19, 7 + dy), (22, 12 + dy), (27, 8 + dy), (28, 13 + dy)], fill=CORAL_HI)
        d.rectangle([13, 14 + dy, 29, 17 + dy], fill=WHITE)
        d.line([(14, 16 + dy), (28, 16 + dy)], fill=TEAL_HI, width=1)

        # Raised gleaming coral trident on right!
        tx = 35
        ty = 11 + (-1 if f in (3, 4, 5) else 0)
        d.line([(tx, 43 + dy), (tx, ty + 6)], fill=GOLD_DK, width=3)
        d.line([(tx, 43 + dy), (tx, ty + 6)], fill=GOLD, width=1)
        d.line([(tx - 4, ty + 8), (tx + 4, ty + 8)], fill=GOLD_HI, width=2)
        d.line([(tx - 4, ty + 8), (tx - 4, ty + 2)], fill=CYAN_HI, width=2)
        d.line([(tx, ty + 8), (tx, ty)], fill=CYAN_HI, width=2)
        d.line([(tx + 4, ty + 8), (tx + 4, ty + 2)], fill=CYAN_HI, width=2)

        # Floating bubbles & diamond glint
        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        for i, bx in enumerate((6, 42, 40)):
            by = 40 - ((f * 3 + i * 11) % 30)
            od.ellipse([bx - 2, by - 2, bx + 2, by + 2], outline=CYAN_HI)
            od.point((bx - 1, by - 1), fill=WHITE)
        frames.append(out)
    return frames


# 2) dc_bella_dusk — Bella Hoàng Hôn (glamorous sunset corsair empress w/ flowing crimson hair & dusk fan)
def build_bella_dusk():
    s_hi, s_mid, s_sh = SKIN_L
    HAIR_DK = (96, 22, 34, 255)
    HAIR = (178, 46, 56, 255)
    HAIR_HI = (238, 118, 86, 255)
    VEL_DK = (62, 16, 44, 255)
    VEL = (128, 32, 74, 255)
    VEL_HI = (196, 68, 108, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        sw = 1 if f in (2, 3, 4, 5) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Lush cascading sunset-crimson hair behind shoulders
        d.polygon([(9 - sw, 14 + dy), (32 + sw, 14 + dy), (34 + sw, 41 + dy), (7 - sw, 41 + dy)], fill=HAIR_DK)
        d.polygon([(11 - sw, 14 + dy), (30 + sw, 14 + dy), (31 + sw, 39 + dy), (10 - sw, 39 + dy)], fill=HAIR)
        d.line([(12, 17 + dy), (10, 35 + dy)], fill=HAIR_HI, width=2)

        # Sculpted feminine hourglass corset & gold waist sash
        d.polygon([(12, 31 + dy), (29, 31 + dy), (28, 44 + dy), (13, 44 + dy)], fill=VEL_DK)
        d.polygon([(14, 31 + dy), (27, 31 + dy), (26, 44 + dy), (15, 44 + dy)], fill=VEL)
        d.polygon([(14, 28 + dy), (27, 28 + dy), (26, 33 + dy), (15, 33 + dy)], fill=s_hi)
        d.polygon([(16, 31 + dy), (25, 31 + dy), (24, 36 + dy), (17, 36 + dy)], fill=s_mid)
        # Gold lacing on corset
        d.line([(17, 35 + dy), (24, 41 + dy)], fill=GOLD_HI, width=1)
        d.line([(24, 35 + dy), (17, 41 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([14, 41 + dy, 27, 44 + dy], fill=GOLD)
        # Off-shoulder velvet sleeves
        d.ellipse([9, 30 + dy, 15, 36 + dy], fill=VEL_HI)
        d.ellipse([26, 30 + dy, 32, 36 + dy], fill=VEL_HI)

        # Delicate face, winged lashes, ruby lips
        d.polygon([(14, 15 + dy), (27, 15 + dy), (26, 26 + dy), (22, 29 + dy), (19, 29 + dy), (15, 26 + dy)], fill=s_mid)
        d.polygon([(15, 16 + dy), (26, 16 + dy), (25, 25 + dy), (16, 25 + dy)], fill=s_hi)
        d.point((15, 23 + dy), fill=(246, 134, 148, 255))
        d.point((26, 23 + dy), fill=(246, 134, 148, 255))
        d.line([(16, 18 + dy), (19, 18 + dy)], fill=HAIR_DK, width=1)
        d.line([(22, 18 + dy), (25, 18 + dy)], fill=HAIR_DK, width=1)
        draw_eyes(d, 16, 22, 20 + dy, wink=(f in (9, 10)))
        d.rectangle([19, 25 + dy, 22, 26 + dy], fill=RED_HI)

        # Swept glamorous sunset hat with huge glowing golden plume!
        d.polygon([(5, 15 + dy), (24, 9 + dy), (37, 12 + dy), (34, 16 + dy), (7, 18 + dy)], fill=VEL_DK)
        d.polygon([(11, 13 + dy), (14, 6 + dy), (27, 4 + dy), (31, 11 + dy)], fill=VEL)
        d.line([(10, 14 + dy), (33, 11 + dy)], fill=GOLD_HI, width=2)
        # Sunset feather plume waving right
        d.polygon([(26, 9 + dy), (35, 3 + sw + dy), (40, 6 + sw + dy), (32, 11 + dy)], fill=RED_HI)
        d.line([(28, 8 + dy), (37, 4 + sw + dy)], fill=GOLD_HI, width=2)

        # Held glowing dusk solar fan / blade on right
        fx, fy = 36, 28 + dy
        d.pieslice([fx - 9, fy - 9, fx + 9, fy + 9], start=210, end=330, fill=GOLD)
        d.pieslice([fx - 7, fy - 7, fx + 7, fy + 7], start=215, end=325, fill=RED_HI)
        d.line([(fx - 5, fy - 4), (fx + 4, fy - 6)], fill=GOLD_SP, width=1)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        for i, ex in enumerate((5, 42, 39)):
            ey = 38 - ((f * 2 + i * 11) % 30)
            od.point((ex, ey), fill=(255, 198, 96, 255))
            if (f + i) % 3 == 0:
                od.point((ex + 1, ey), fill=GOLD_SP)
        frames.append(out)
    return frames


# 3) dc_blank_bill — Bill Sẹo Biển (grizzled eyepatch sea-wolf, navy greatcoat, billowing mist & cutlass)
def build_blank_bill():
    s_hi, s_mid, s_sh = SKIN_T
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Broad navy greatcoat w/ torn collar & brass buckles
        d.polygon([(8, 29 + dy), (34, 29 + dy), (36, 44 + dy), (6, 44 + dy)], fill=NAVY_DK)
        d.polygon([(11, 29 + dy), (31, 29 + dy), (33, 44 + dy), (9, 44 + dy)], fill=NAVY)
        d.polygon([(17, 29 + dy), (25, 29 + dy), (21, 40 + dy)], fill=(196, 186, 162, 255))
        d.rectangle([8, 28 + dy, 15, 32 + dy], fill=GOLD)
        d.rectangle([27, 28 + dy, 34, 32 + dy], fill=GOLD)
        d.rectangle([10, 40 + dy, 32, 43 + dy], fill=BROWN_DK)
        d.rectangle([19, 39 + dy, 23, 43 + dy], fill=GOLD_HI)

        # Rugged scarred face & iron-gray forked beard
        d.polygon([(14, 15 + dy), (28, 15 + dy), (28, 27 + dy), (23, 30 + dy), (19, 30 + dy), (14, 27 + dy)], fill=s_mid)
        d.polygon([(15, 16 + dy), (27, 16 + dy), (26, 25 + dy), (16, 25 + dy)], fill=s_hi)
        # Diagonal crimson scar across right cheek
        d.line([(24, 16 + dy), (27, 25 + dy)], fill=RED_HI, width=1)
        # Heavy leather eyepatch left eye
        d.line([(14, 18 + dy), (28, 22 + dy)], fill=INK, width=1)
        d.rectangle([15, 19 + dy, 20, 23 + dy], fill=INK)
        d.rectangle([23, 19 + dy, 25, 22 + dy], fill=INK)
        d.point((24, 19 + dy), fill=WHITE)
        # Forked sea-wolf beard
        d.polygon([(15, 25 + dy), (27, 25 + dy), (26, 31 + dy), (21, 29 + dy), (16, 31 + dy)], fill=STEEL_DK)
        d.line([(18, 26 + dy), (24, 26 + dy)], fill=STEEL, width=1)

        # Tall battered tricorn hat w/ skull pin & gold rim
        d.polygon([(6, 16 + dy), (21, 5 + dy), (36, 16 + dy), (31, 18 + dy), (11, 18 + dy)], fill=DARK_DK)
        d.polygon([(10, 15 + dy), (21, 7 + dy), (32, 15 + dy)], fill=NAVY)
        d.line([(8, 15 + dy), (34, 15 + dy)], fill=GOLD_HI, width=2)
        d.rectangle([19, 10 + dy, 23, 13 + dy], fill=WHITE)

        # Raised gleaming cutlass on right
        d.line([(36, 38 + dy), (41, 15 + dy)], fill=STEEL_HI, width=3)
        d.line([(37, 38 + dy), (42, 16 + dy)], fill=STEEL, width=1)
        d.rectangle([33, 36 + dy, 40, 39 + dy], fill=GOLD_HI)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Rolling ghostly sea mist along bottom
        for i, mx in enumerate((6, 15, 27, 38)):
            my = 42 - ((f + i * 2) % 4)
            od.ellipse([mx - 5, my - 2, mx + 5, my + 2], fill=(182, 224, 238, 125))
        frames.append(out)
    return frames


# 4) dc_gambler_chuck — Chuck Liều Mạng (dashing emerald gambler, top hat w/ Ace, levitating gold coin)
def build_gambler_chuck():
    s_hi, s_mid, s_sh = SKIN_L
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Sharp emerald gambler coat + crimson waistcoat + gold chain
        d.polygon([(10, 30 + dy), (32, 30 + dy), (34, 44 + dy), (8, 44 + dy)], fill=GRN_DK)
        d.polygon([(12, 30 + dy), (30, 30 + dy), (32, 44 + dy), (10, 44 + dy)], fill=GRN)
        d.polygon([(17, 30 + dy), (25, 30 + dy), (24, 43 + dy), (18, 43 + dy)], fill=RED)
        d.polygon([(19, 30 + dy), (23, 30 + dy), (21, 35 + dy)], fill=WHITE)
        d.line([(17, 36 + dy), (25, 39 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([9, 29 + dy, 14, 32 + dy], fill=GOLD)
        d.rectangle([28, 29 + dy, 33, 32 + dy], fill=GOLD)

        # Dashing face, sly brows, smirk
        d.polygon([(14, 16 + dy), (28, 16 + dy), (27, 27 + dy), (23, 30 + dy), (19, 30 + dy), (15, 27 + dy)], fill=s_mid)
        d.polygon([(15, 17 + dy), (27, 17 + dy), (26, 26 + dy), (16, 26 + dy)], fill=s_hi)
        d.line([(15, 19 + dy), (19, 18 + dy)], fill=BROWN_DK, width=1)
        d.line([(23, 18 + dy), (27, 19 + dy)], fill=BROWN_DK, width=1)
        draw_eyes(d, 16, 23, 20 + dy, wink=(f in (9, 10)))
        d.line([(19, 26 + dy), (24, 24 + dy)], fill=BROWN_DK, width=1)

        # Tall tilted gambler top hat w/ Ace of Hearts card tucked in band!
        d.polygon([(7, 16 + dy), (34, 14 + dy), (34, 17 + dy), (7, 19 + dy)], fill=DARK_DK)
        d.polygon([(12, 16 + dy), (14, 5 + dy), (29, 4 + dy), (29, 15 + dy)], fill=DARK)
        d.line([(13, 14 + dy), (29, 13 + dy)], fill=RED_HI, width=2)
        d.rectangle([24, 6 + dy, 29, 12 + dy], fill=WHITE)
        d.point((26, 8 + dy), fill=RED_HI); d.point((27, 9 + dy), fill=RED_HI)

        # Hand raising spinning golden coin & glowing crimson spark!
        cy = 24 + int(math.sin(f / N_FRAMES * 2 * math.pi) * 4)
        cw = max(1, int(abs(math.cos(f / N_FRAMES * 4 * math.pi)) * 4))
        d.rectangle([33, 30 + dy, 41, 36 + dy], fill=s_mid)
        d.ellipse([38 - cw, cy - 4, 38 + cw, cy + 4], fill=GOLD)
        d.ellipse([38 - max(1, cw - 1), cy - 3, 38 + max(1, cw - 1), cy + 1], fill=GOLD_HI)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        if f % 3 == 0:
            od.point((38, cy - 6), fill=GOLD_SP)
            od.point((37, cy - 5), fill=GOLD_HI)
            od.point((39, cy - 5), fill=GOLD_HI)
        frames.append(out)
    return frames


# 5) dc_doc_holiday — Bác Sĩ Móc Sắt (aristocratic pale surgeon, gleaming silver hook & green vapor)
def build_doc_holiday():
    s_hi, s_mid, s_sh = SKIN_P
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Aristocratic dark charcoal coat + crimson cravat
        d.polygon([(11, 29 + dy), (33, 29 + dy), (35, 44 + dy), (9, 44 + dy)], fill=DARK_DK)
        d.polygon([(13, 29 + dy), (31, 29 + dy), (33, 44 + dy), (11, 44 + dy)], fill=DARK)
        d.polygon([(19, 29 + dy), (25, 29 + dy), (22, 39 + dy)], fill=RED)
        d.line([(22, 30 + dy), (22, 38 + dy)], fill=RED_HI, width=1)
        d.rectangle([20, 32 + dy, 24, 34 + dy], fill=GOLD_HI)
        # High coat collar
        d.polygon([(12, 26 + dy), (18, 29 + dy), (13, 32 + dy)], fill=DARK_HI)
        d.polygon([(32, 26 + dy), (26, 29 + dy), (31, 32 + dy)], fill=DARK_HI)

        # Pale sculpted sharp face + cool mustache
        d.polygon([(16, 15 + dy), (28, 15 + dy), (27, 26 + dy), (23, 29 + dy), (20, 29 + dy), (16, 26 + dy)], fill=s_mid)
        d.polygon([(17, 16 + dy), (27, 16 + dy), (26, 25 + dy), (18, 25 + dy)], fill=s_hi)
        draw_eyes(d, 18, 24, 20 + dy, blink=(f == 10))
        d.line([(18, 25 + dy), (26, 25 + dy)], fill=DARK_DK, width=1)

        # Swept raven-black aristocrat hair
        d.polygon([(14, 18 + dy), (14, 10 + dy), (22, 7 + dy), (30, 10 + dy), (30, 17 + dy), (26, 13 + dy), (17, 15 + dy)], fill=DARK_DK)
        d.line([(16, 10 + dy), (25, 9 + dy)], fill=STEEL, width=2)

        # Raised gleaming forged-iron hook hand on left!
        hy = 23 + (-1 if f in (2, 3, 4) else 0)
        d.rectangle([5, 31 + dy, 12, 35 + dy], fill=GOLD)
        d.arc([3, hy - 5, 13, hy + 8], start=100, end=330, fill=STEEL_HI, width=3)
        d.point((10, hy - 4), fill=WHITE)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Rising emerald alchemist smoke puffs right
        for i in range(3):
            wy = 36 - ((f * 2 + i * 9) % 24)
            wx = 38 + int(math.sin(f * 0.6 + i) * 2)
            od.ellipse([wx - 2, wy - 2, wx + 2, wy + 2], fill=(92, 232, 162, 175))
        frames.append(out)
    return frames


# 6) dc_mirage_elena — Elena Ảo Ảnh (ethereal violet-silver sorceress w/ glowing mirage orbs)
def build_mirage_elena():
    s_hi, s_mid, s_sh = SKIN_L
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        sw = 1 if f in (2, 3, 4, 5) else -1
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Flowing luminous silver-lavender hair
        d.polygon([(11 + sw, 11 + dy), (35 - sw, 11 + dy), (38 - sw, 42 + dy), (8 + sw, 42 + dy)], fill=PUR_1)
        d.polygon([(13 + sw, 11 + dy), (33 - sw, 11 + dy), (35 - sw, 40 + dy), (11 + sw, 40 + dy)], fill=PUR_2)
        d.line([(14, 14 + dy), (12, 35 + dy)], fill=PUR_3, width=2)

        # Royal twilight silk dress & glowing cyan gem sash
        d.polygon([(14, 30 + dy), (32, 30 + dy), (30, 44 + dy), (16, 44 + dy)], fill=PUR_0)
        d.polygon([(16, 30 + dy), (30, 30 + dy), (28, 44 + dy), (18, 44 + dy)], fill=NAVY)
        d.polygon([(17, 28 + dy), (29, 28 + dy), (27, 33 + dy), (19, 33 + dy)], fill=s_hi)
        d.polygon([(20, 33 + dy), (26, 33 + dy), (23, 39 + dy)], fill=CYAN)
        d.point((23, 34 + dy), fill=CYAN_HI)
        d.rectangle([16, 41 + dy, 30, 44 + dy], fill=GOLD_HI)

        # Graceful glowing face & crescent silver tiara
        d.polygon([(16, 15 + dy), (30, 15 + dy), (29, 26 + dy), (24, 29 + dy), (21, 29 + dy), (17, 26 + dy)], fill=s_mid)
        d.polygon([(17, 16 + dy), (29, 16 + dy), (28, 25 + dy), (18, 25 + dy)], fill=s_hi)
        d.point((17, 23 + dy), fill=(242, 144, 188, 255))
        d.point((29, 23 + dy), fill=(242, 144, 188, 255))
        draw_eyes(d, 18, 25, 20 + dy, blink=(f == 10))
        d.rectangle([22, 25 + dy, 24, 26 + dy], fill=(228, 86, 128, 255))
        # Crescent moon crown
        d.arc([16, 4 + dy, 30, 16 + dy], start=185, end=355, fill=CYAN_HI, width=2)
        d.ellipse([22, 6 + dy, 24, 9 + dy], fill=WHITE)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Orbiting mirage cyan/violet crystal sparkles
        for k in range(3):
            ang = f / N_FRAMES * 2 * math.pi + k * 2 * math.pi / 3
            ox = int(24 + math.cos(ang) * 18)
            oy = int(25 + math.sin(ang) * 10)
            od.point((ox, oy), fill=WHITE)
            od.point((ox - 1, oy), fill=CYAN)
            od.point((ox + 1, oy), fill=CYAN)
            od.point((ox, oy - 1), fill=CYAN_HI)
            od.point((ox, oy + 1), fill=CYAN_HI)
        frames.append(out)
    return frames


# 7) dc_gravedigger_greg — Greg Trục Vớt (broad hooded brass diver/salvager, swaying lantern)
def build_gravedigger_greg():
    s_hi, s_mid, s_sh = SKIN_T
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Heavy weathered salvage coat + brass diving collar ring
        d.polygon([(7, 29 + dy), (33, 29 + dy), (35, 44 + dy), (5, 44 + dy)], fill=BROWN_DK)
        d.polygon([(9, 29 + dy), (31, 29 + dy), (33, 44 + dy), (7, 44 + dy)], fill=BROWN)
        d.line([(11, 30 + dy), (11, 43 + dy)], fill=BROWN_HI, width=2)
        d.rectangle([10, 26 + dy, 30, 31 + dy], fill=GOLD)
        d.line([(11, 27 + dy), (29, 27 + dy)], fill=GOLD_HI, width=1)
        d.rectangle([8, 39 + dy, 32, 43 + dy], fill=DARK_DK)
        d.rectangle([18, 38 + dy, 23, 43 + dy], fill=GOLD_HI)

        # Shadowed rugged face inside deep rounded brass-trimmed hood
        d.ellipse([10, 7 + dy, 30, 28 + dy], fill=DARK_DK)
        d.ellipse([12, 9 + dy, 28, 26 + dy], fill=BROWN_DK)
        d.polygon([(14, 16 + dy), (26, 16 + dy), (25, 26 + dy), (15, 26 + dy)], fill=s_mid)
        d.polygon([(15, 17 + dy), (25, 17 + dy), (24, 24 + dy), (16, 24 + dy)], fill=s_sh)
        # Glowing warm determined eyes under hood shadow
        d.rectangle([16, 20 + dy, 18, 22 + dy], fill=GOLD_HI)
        d.rectangle([22, 20 + dy, 24, 22 + dy], fill=GOLD_HI)
        # Small brass hood rim clasp
        d.rectangle([18, 8 + dy, 22, 11 + dy], fill=GOLD_HI)

        # Raised arm holding swaying golden salvage lantern!
        lx = 39 + int(math.sin(f / N_FRAMES * 2 * math.pi) * 2)
        ly = 23 + dy
        d.line([(31, 30 + dy), (lx, ly - 5)], fill=BROWN_HI, width=2)
        d.rectangle([lx - 4, ly - 4, lx + 4, ly + 6], fill=GOLD)
        d.rectangle([lx - 2, ly - 1, lx + 2, ly + 3], fill=GOLD_SP)
        d.rectangle([lx - 5, ly - 5, lx + 5, ly - 3], fill=GOLD_DK)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        od.ellipse([lx - 7, ly - 6, lx + 7, ly + 8], outline=(255, 224, 112, 120))
        frames.append(out)
    return frames


# 8) dc_tracker_herb — Herb Săn Xác (menacing crimson-stained scavenger wielding a phóng lợn!)
def build_tracker_herb():
    s_hi, s_mid, s_sh = SKIN_T
    BLOOD_DK = (104, 14, 22, 255)
    BLOOD = (176, 22, 32, 255)
    BLOOD_HI = (232, 46, 56, 255)
    CLOAK_DK = (22, 26, 30, 255)
    CLOAK = (44, 52, 50, 255)
    CLOAK_HI = (78, 90, 84, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        thrust = -1 if f in (3, 4, 5) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Dark tattered hunter greatcoat & blood-flecked rugged leather bandolier
        d.polygon([(6, 29 + dy), (32, 29 + dy), (34, 44 + dy), (4, 44 + dy)], fill=CLOAK_DK)
        d.polygon([(9, 29 + dy), (29, 29 + dy), (31, 44 + dy), (7, 44 + dy)], fill=CLOAK)
        d.line([(10, 30 + dy), (10, 42 + dy)], fill=CLOAK_HI, width=1)
        # Heavy leather diagonal strap + subtle crimson stains on coat
        d.line([(11, 30 + dy), (28, 43 + dy)], fill=BROWN_DK, width=3)
        d.line([(11, 30 + dy), (28, 43 + dy)], fill=BROWN_HI, width=1)
        for bx, by, bc in [(13, 38, BLOOD), (15, 39, BLOOD_HI), (24, 34, BLOOD_DK), (25, 35, BLOOD), (11, 41, BLOOD_HI)]:
            d.point((bx, by + dy), fill=bc)
        # Rough jagged fur shoulder mantle (dark gray-brown)
        d.polygon([(6, 27 + dy), (32, 27 + dy), (34, 32 + dy), (27, 34 + dy), (21, 32 + dy), (14, 34 + dy), (5, 32 + dy)], fill=(96, 82, 72, 255))
        d.line([(8, 28 + dy), (30, 28 + dy)], fill=(148, 128, 112, 255), width=2)
        d.point((9, 31 + dy), fill=BLOOD)
        d.point((28, 32 + dy), fill=BLOOD_HI)

        # Gritty shadowed face + jagged scar + fierce predator stare
        d.polygon([(12, 15 + dy), (26, 15 + dy), (25, 26 + dy), (21, 29 + dy), (17, 29 + dy), (13, 26 + dy)], fill=s_mid)
        d.polygon([(13, 16 + dy), (25, 16 + dy), (24, 24 + dy), (14, 24 + dy)], fill=s_hi)
        # Dark eye shadow cast by low hat brim
        d.rectangle([12, 15 + dy, 26, 18 + dy], fill=(122, 82, 58, 255))
        # Jagged vertical scar + faint crimson smudge
        d.line([(15, 16 + dy), (16, 26 + dy)], fill=BLOOD_DK, width=1)
        d.point((16, 21 + dy), fill=BLOOD_HI)
        # Angry slanted brows
        d.line([(13, 18 + dy), (18, 20 + dy)], fill=INK, width=2)
        d.line([(25, 18 + dy), (20, 20 + dy)], fill=INK, width=2)
        # Left glowing crimson predator eye + right brass targeting monocle
        d.rectangle([14, 20 + dy, 17, 22 + dy], fill=INK)
        d.point((15, 21 + dy), fill=BLOOD_HI)
        d.rectangle([21, 20 + dy, 23, 22 + dy], fill=INK)
        d.point((22, 20 + dy), fill=GOLD_SP)
        d.ellipse([19, 18 + dy, 26, 25 + dy], outline=GOLD, width=1)
        # Menacing dark jaw stubble & crooked smirk
        d.line([(16, 26 + dy), (23, 25 + dy)], fill=INK, width=1)
        d.point((23, 24 + dy), fill=BLOOD_DK)

        # Low menacing dark battered hunter hat (angled sharply down!)
        d.polygon([(4, 17 + dy), (19, 12 + dy), (33, 15 + dy), (30, 18 + dy), (7, 19 + dy)], fill=DARK_DK)
        d.polygon([(9, 15 + dy), (16, 6 + dy), (25, 7 + dy), (28, 15 + dy)], fill=(48, 38, 36, 255))
        d.line([(8, 15 + dy), (28, 14 + dy)], fill=BLOOD, width=2)
        d.line([(9, 14 + dy), (27, 13 + dy)], fill=BLOOD_HI, width=1)

        # === Iconic "PHÓNG LỢN" (long steel pipe pole + oversized sharp knife blade lashed on top!) ===
        px_base = 35
        # Long dark iron pipe shaft
        d.line([(px_base, 44 + dy), (px_base + 2, 20 + thrust + dy)], fill=STEEL_DK, width=3)
        d.line([(px_base, 44 + dy), (px_base + 2, 20 + thrust + dy)], fill=STEEL, width=1)
        # Crimson-stained tape/cloth lashings wrapping blade to pole
        d.rectangle([px_base, 19 + thrust + dy, px_base + 5, 24 + thrust + dy], fill=BROWN_DK)
        d.line([(px_base, 20 + thrust + dy), (px_base + 5, 22 + thrust + dy)], fill=BLOOD, width=1)
        d.line([(px_base, 23 + thrust + dy), (px_base + 5, 21 + thrust + dy)], fill=RED_HI, width=1)
        # Big wicked wide tapered steel blade (phóng lợn!)
        blade = [
            (px_base + 1, 20 + thrust + dy),
            (px_base + 6, 20 + thrust + dy),
            (px_base + 6, 10 + thrust + dy),
            (px_base + 2, 3 + thrust + dy),
            (px_base + 0, 12 + thrust + dy),
        ]
        d.polygon(blade, fill=STEEL, outline=STEEL_DK)
        # Razor bright cutting edge on left side
        d.line([(px_base + 2, 4 + thrust + dy), (px_base + 1, 13 + thrust + dy), (px_base + 1, 19 + thrust + dy)], fill=WHITE, width=1)
        # Dramatic crimson blood streaks running down the blade!
        d.polygon([(px_base + 2, 4 + thrust + dy), (px_base + 5, 11 + thrust + dy), (px_base + 3, 15 + thrust + dy), (px_base + 1, 11 + thrust + dy)], fill=BLOOD)
        d.line([(px_base + 3, 6 + thrust + dy), (px_base + 4, 12 + thrust + dy)], fill=BLOOD_HI, width=1)
        d.point((px_base + 5, 17 + thrust + dy), fill=BLOOD_DK)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Animated falling blood droplets from the phóng lợn blade tip!
        drip_y = 21 + thrust + dy + ((f * 2) % 14)
        od.rectangle([px_base - 1, drip_y, px_base, drip_y + 1], fill=BLOOD_HI)
        if f % 4 < 2:
            od.point((px_base + 7, 15 + thrust + dy + (f % 6)), fill=BLOOD)
        # Dark drifting crimson mist wisps
        for i, mx in enumerate((5, 9)):
            my = 38 - ((f * 2 + i * 10) % 22)
            od.point((mx, my), fill=BLOOD_HI if i == 0 else BLOOD)
        frames.append(out)
    return frames


def make_qa_sheet(entries, out_path):
    cell = 64
    pad = 8
    cols, rows = 4, 4  # 4 captains x 4 keyframes (f0, f3, f6, f9)
    sheet = Image.new("RGBA", (cols * cell + (cols + 1) * pad, rows * cell + (rows + 1) * pad), (16, 26, 38, 255))
    d = ImageDraw.Draw(sheet)
    for c_idx, (label, frs) in enumerate(entries):
        for r_idx, fi in enumerate((0, 3, 6, 9)):
            x0 = pad + c_idx * (cell + pad)
            y0 = pad + r_idx * (cell + pad)
            d.rectangle([x0 - 1, y0 - 1, x0 + cell, y0 + cell], outline=(212, 168, 72, 180))
            sheet.alpha_composite(frs[fi], (x0 + 8, y0 + 4))
            d.text((x0 + 3, y0 + cell - 12), f"{label} f{fi}", fill=(242, 232, 208, 255))
    sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(out_path)


all_caps = [
    ("canyon_kid", "dc_canyon_kid.gif", build_canyon_kid()),
    ("bella_dusk", "dc_bella_dusk.gif", build_bella_dusk()),
    ("blank_bill", "dc_blank_bill.gif", build_blank_bill()),
    ("gambler_ck", "dc_gambler_chuck.gif", build_gambler_chuck()),
    ("doc_hook", "dc_doc_holiday.gif", build_doc_holiday()),
    ("elena_mir", "dc_mirage_elena.gif", build_mirage_elena()),
    ("greg_salv", "dc_gravedigger_greg.gif", build_gravedigger_greg()),
    ("herb_scav", "dc_tracker_herb.gif", build_tracker_herb()),
]

for _, fname, frs in all_caps:
    save_gif(frs, fname)

make_qa_sheet([(lbl, frs) for lbl, _, frs in all_caps[:4]], QA_A)
make_qa_sheet([(lbl, frs) for lbl, _, frs in all_caps[4:]], QA_B)
print("Upgraded all 8 Dodge City captain GIFs to Batch-4 flagship quality!")
