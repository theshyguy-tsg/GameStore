"""
Phiên 1/4 — Flagship hand-crafted 48x48 animated pixel-art GIFs for Loạn Biển:
  1. base_iron_bart     — Bart Vỏ Sắt
  2. base_ace_jack      — Jack Bài Át
  3. base_twin_janet    — Janet Hai Nòng
  4. base_dust_stranger — Gringa Đạo Chích
Matches approved faction sprites (48x48, transparent bg, thick #0c101a outline, 12f @ 120ms).
"""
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
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\batch1_4_captains_qa.png")

N_FRAMES = 12
FRAME_MS = 120

INK = (12, 16, 26, 255)
WHITE = (255, 254, 248, 255)
GOLD_DK = (138, 88, 18, 255)
GOLD = (224, 168, 48, 255)
GOLD_HI = (252, 226, 126, 255)
GOLD_SP = (255, 250, 214, 255)
STEEL_DK = (48, 60, 78, 255)
STEEL = (116, 134, 158, 255)
STEEL_HI = (196, 216, 236, 255)
STEEL_SP = (242, 250, 255, 255)
RED_DK = (118, 22, 30, 255)
RED = (192, 42, 50, 255)
RED_HI = (242, 92, 86, 255)
NAVY_DK = (14, 26, 52, 255)
NAVY = (26, 52, 96, 255)
NAVY_HI = (56, 96, 154, 255)
DARK_DK = (20, 22, 32, 255)
DARK = (42, 46, 62, 255)
DARK_HI = (78, 86, 108, 255)
BROWN_DK = (58, 32, 16, 255)
BROWN = (112, 64, 32, 255)
BROWN_HI = (172, 106, 56, 255)
CYAN = (72, 224, 234, 255)
CYAN_HI = (208, 254, 255, 255)
SKIN_TAN = ((236, 190, 146, 255), (200, 144, 100, 255), (152, 102, 64, 255))
SKIN_L = ((250, 214, 182, 255), (230, 180, 142, 255), (188, 134, 98, 255))
SKIN_PALE = ((226, 236, 246, 255), (184, 198, 214, 255), (128, 146, 166, 255))


def save_gif(frames, path):
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, disposal=2)


def shift(im, dy, dx=0):
    if dy == 0 and dx == 0:
        return im.copy()
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.alpha_composite(im, (dx, dy))
    return out


# 1) Bart Vỏ Sắt — ironclad titan w/ crested steel helm, forge embers & flashing riveted anchor shield
def build_bart():
    s_hi, s_mid, s_sh = SKIN_TAN
    EMBER_1 = (255, 138, 42, 255)
    EMBER_2 = (255, 224, 112, 255)
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Crimson short cape peeking behind shoulders
    d.polygon([(7, 32), (38, 32), (40, 44), (5, 44)], fill=RED_DK)
    # Heavy layered riveted steel cuirass
    d.rectangle([9, 31, 35, 44], fill=STEEL_DK)
    d.rectangle([11, 31, 33, 42], fill=STEEL)
    d.rectangle([14, 32, 30, 35], fill=STEEL_HI)
    d.rectangle([16, 32, 28, 33], fill=STEEL_SP)
    # Crossed leather war-harness & ornate brass belt buckle
    for i in range(11):
        d.rectangle([11 + i * 2, 31 + i, 13 + i * 2, 32 + i], fill=BROWN_DK)
    d.rectangle([10, 40, 34, 43], fill=BROWN_DK)
    d.rectangle([19, 38, 25, 43], fill=GOLD)
    d.rectangle([20, 39, 24, 42], fill=GOLD_HI)
    # Bulky spiked iron pauldrons w/ gold rivets
    d.polygon([(5, 30), (13, 28), (14, 36), (6, 36)], fill=STEEL)
    d.rectangle([5, 29, 13, 30], fill=STEEL_HI)
    d.polygon([(6, 29), (8, 25), (10, 29)], fill=GOLD_HI)  # shoulder spike
    d.point((8, 33), fill=GOLD_HI)
    d.point((12, 33), fill=GOLD_HI)
    d.polygon([(31, 28), (38, 30), (37, 36), (30, 36)], fill=STEEL)
    d.rectangle([31, 29, 38, 30], fill=STEEL_HI)
    d.polygon([(33, 29), (35, 25), (37, 29)], fill=GOLD_HI)
    # Rugged face, scar & thick braided iron-captain beard
    d.rectangle([15, 17, 30, 30], fill=s_mid)
    d.rectangle([15, 17, 30, 18], fill=s_sh)
    d.line([(24, 21), (27, 26)], fill=RED_HI, width=1)
    d.rectangle([17, 19, 21, 20], fill=BROWN_DK)
    d.rectangle([25, 19, 29, 20], fill=BROWN_DK)
    d.rectangle([18, 21, 20, 23], fill=INK)
    d.rectangle([26, 21, 28, 23], fill=INK)
    d.point((18, 21), fill=STEEL_SP)
    d.point((26, 21), fill=STEEL_SP)
    d.rectangle([16, 26, 29, 32], fill=BROWN_DK)
    d.rectangle([18, 27, 27, 30], fill=BROWN)
    d.rectangle([21, 30, 24, 32], fill=GOLD)  # beard brass ring
    # Towering crested iron helm w/ sweeping crimson plume
    d.polygon([(20, 6), (25, 2), (31, 4), (29, 8), (22, 8)], fill=RED)
    d.line([(22, 4), (29, 4)], fill=RED_HI, width=1)
    d.rectangle([13, 10, 32, 18], fill=STEEL)
    d.rectangle([15, 7, 30, 10], fill=STEEL_HI)
    d.rectangle([18, 5, 27, 7], fill=STEEL_SP)
    d.rectangle([21, 5, 24, 17], fill=GOLD)
    d.rectangle([22, 5, 23, 16], fill=GOLD_HI)
    d.rectangle([12, 15, 33, 18], fill=STEEL_DK)
    for rx in (14, 18, 27, 31):
        d.point((rx, 16), fill=GOLD_HI)
    # Ornate riveted iron shield w/ brass cross & glowing cyan gem
    d.polygon([(34, 21), (44, 21), (45, 30), (39, 38), (33, 30)], fill=STEEL_DK)
    d.polygon([(35, 22), (43, 22), (44, 29), (39, 36), (34, 29)], fill=STEEL)
    d.rectangle([36, 23, 42, 28], fill=STEEL_HI)
    d.rectangle([38, 22, 40, 35], fill=GOLD)
    d.rectangle([34, 27, 44, 29], fill=GOLD)
    d.rectangle([38, 27, 40, 29], fill=CYAN_HI)
    still = base.outline(im, INK)

    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        fr = shift(still, dy)
        fd = ImageDraw.Draw(fr)
        if f == 9:
            fd.rectangle([18, 21 + dy, 20, 23 + dy], fill=s_mid)
            fd.rectangle([18, 22 + dy, 20, 22 + dy], fill=INK)
            fd.rectangle([26, 21 + dy, 28, 23 + dy], fill=s_mid)
            fd.rectangle([26, 22 + dy, 28, 22 + dy], fill=INK)
        # Plume sway highlight
        if f in (2, 3, 4, 8, 9):
            fd.point((31, 3 + dy), fill=RED_HI)
            fd.point((32, 4 + dy), fill=WHITE)
        # Diagonal glint racing down riveted shield
        if 1 <= f <= 6:
            gx = 35 + (f - 1)
            gy = 23 + (f - 1) + dy
            fd.line([(gx, gy), (gx + 1, gy + 1)], fill=STEEL_SP, width=1)
        # Rising warm forge embers around armored shoulders
        for k, ex0 in enumerate((7, 42, 13)):
            ey = (38 - (f * 3 + k * 8) % 30)
            ex = ex0 + ((f + k) % 3 - 1)
            fd.point((ex, ey), fill=EMBER_2 if (f + k) % 2 == 0 else EMBER_1)
        if f % 4 in (0, 1):
            fd.rectangle([38, 27 + dy, 40, 29 + dy], fill=WHITE)
        frames.append(fr)
    return frames


# 2) Jack Bài Át — dashing gambler w/ gold-trimmed cloak, flipping Ace card & orbiting FIREFLIES (đom đóm)
def build_jack():
    s_hi, s_mid, s_sh = SKIN_L
    FF_CORE = (255, 255, 214, 255)
    FF_GLOW = (198, 246, 98, 255)
    FF_SOFT = (118, 198, 72, 195)
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Dark velvet flowing cape collar peeking wide behind shoulders
    d.polygon([(5, 32), (39, 32), (41, 44), (3, 44)], fill=DARK_DK)
    d.line([(6, 33), (3, 43)], fill=GOLD, width=1)
    # Burgundy frock coat + ornate gold lapels + crisp ruffled shirt + ruby cravat
    d.rectangle([9, 32, 36, 44], fill=RED)
    d.rectangle([9, 32, 12, 44], fill=RED_DK)
    d.rectangle([33, 32, 36, 44], fill=RED_DK)
    d.rectangle([18, 32, 27, 44], fill=WHITE)
    d.rectangle([21, 33, 24, 37], fill=GOLD_HI)
    d.rectangle([22, 34, 23, 36], fill=RED_HI)
    d.line([(16, 32), (19, 39)], fill=GOLD_HI, width=1)
    d.line([(29, 32), (26, 39)], fill=GOLD_HI, width=1)
    for by in (36, 40, 43):
        d.point((15, by), fill=GOLD_HI)
        d.point((30, by), fill=GOLD_HI)
    # Gold epaulettes
    d.rectangle([7, 30, 13, 33], fill=GOLD)
    d.rectangle([7, 30, 13, 30], fill=GOLD_HI)
    d.rectangle([32, 30, 38, 33], fill=GOLD)
    d.rectangle([32, 30, 38, 30], fill=GOLD_HI)
    # Face + side hair + sharp eyes + sly handlebar mustache
    d.rectangle([14, 18, 31, 29], fill=DARK_DK)
    d.rectangle([16, 17, 29, 31], fill=s_mid)
    d.rectangle([16, 17, 29, 18], fill=s_sh)
    d.rectangle([18, 21, 20, 23], fill=INK)
    d.rectangle([25, 21, 27, 23], fill=INK)
    d.point((18, 21), fill=WHITE)
    d.point((25, 21), fill=WHITE)
    d.rectangle([17, 19, 20, 19], fill=DARK_DK)
    d.rectangle([25, 19, 28, 19], fill=DARK_DK)
    d.rectangle([17, 25, 28, 26], fill=DARK_DK)
    d.point((16, 24), fill=DARK_DK)
    d.point((29, 24), fill=DARK_DK)
    d.rectangle([21, 27, 25, 27], fill=RED_DK)
    # Tall velvet top hat w/ gold-rimmed crimson band, glowing jewel & tucked Ace
    d.rectangle([10, 15, 35, 17], fill=DARK_DK)
    d.rectangle([14, 5, 31, 15], fill=DARK)
    d.rectangle([14, 5, 17, 15], fill=DARK_HI)
    d.rectangle([14, 13, 31, 14], fill=RED_HI)
    d.rectangle([14, 12, 31, 12], fill=GOLD)
    d.rectangle([21, 12, 24, 14], fill=GOLD_HI)
    d.point((22, 13), fill=CYAN_HI)
    d.rectangle([26, 7, 31, 13], fill=WHITE)
    d.point((28, 9), fill=RED)
    d.point((28, 10), fill=RED)
    d.point((29, 10), fill=RED)
    # Hand holding raised Ace
    d.rectangle([34, 29, 38, 32], fill=s_mid)
    still = base.outline(im, INK)

    # Smooth looping orbits for 5 glowing fireflies (đom đóm)
    fireflies = [
        [(6, 12), (7, 10), (9, 9), (10, 11), (9, 14), (7, 16), (5, 18), (4, 17), (3, 15), (4, 13), (5, 11), (6, 11)],
        [(40, 8), (41, 10), (42, 12), (40, 14), (38, 13), (37, 11), (36, 9), (37, 7), (39, 6), (41, 6), (42, 7), (41, 8)],
        [(5, 34), (4, 32), (4, 29), (6, 27), (8, 28), (9, 30), (8, 33), (7, 35), (5, 36), (4, 36), (3, 35), (4, 34)],
        [(42, 35), (43, 33), (44, 30), (43, 28), (41, 27), (40, 29), (41, 31), (42, 33), (43, 35), (42, 37), (41, 37), (41, 36)],
        [(20, 3), (22, 2), (24, 2), (26, 3), (27, 4), (25, 5), (23, 5), (21, 4), (19, 4), (18, 3), (19, 2), (20, 2)],
    ]

    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        fr = shift(still, dy)
        fd = ImageDraw.Draw(fr)
        if f == 10:
            fd.rectangle([18, 21 + dy, 20, 23 + dy], fill=s_mid)
            fd.rectangle([25, 21 + dy, 27, 23 + dy], fill=s_mid)
            fd.rectangle([18, 22 + dy, 20, 22 + dy], fill=INK)
            fd.rectangle([25, 22 + dy, 27, 22 + dy], fill=INK)
        # Flipping Ace of Diamonds
        cw = [9, 7, 5, 3, 5, 7, 9, 9, 9, 9, 9, 9][f]
        cx = 39
        cy = 23 + dy - (1 if f in (2, 3, 4) else 0)
        x0, x1 = cx - cw // 2, cx + cw // 2
        if x1 > x0:
            is_back = f == 3
            fd.rectangle([x0 - 1, cy - 6, x1 + 1, cy + 6], fill=INK)
            fd.rectangle([x0, cy - 5, x1, cy + 5], fill=RED if is_back else WHITE)
            if not is_back and cw >= 5:
                fd.rectangle([cx - 1, cy - 2, cx + 1, cy + 2], fill=RED)
                fd.point((cx, cy - 3), fill=RED)
                fd.point((cx, cy + 3), fill=RED)
        if f in (6, 7):
            fd.point((cx + 4, cy - 6), fill=GOLD_SP)
            fd.point((cx + 3, cy - 5), fill=WHITE)
            fd.point((cx + 5, cy - 5), fill=WHITE)
        # Glowing orbiting fireflies (đom đóm) w/ pulsing halo!
        for i, path in enumerate(fireflies):
            fx, fy = path[f]
            bright = (f + i * 2) % 4 in (0, 1)
            if bright:
                for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    fd.point((fx + ox, fy + oy), fill=FF_GLOW)
                fd.point((fx, fy), fill=FF_CORE)
            else:
                fd.point((fx, fy), fill=FF_SOFT)
        frames.append(fr)
    return frames


# 3) Janet Hai Nòng — fierce, stylish, unmistakably feminine pirate duelist w/ wavy auburn hair,
#    winged lashes, crimson corset over off-shoulder blouse, hoop earrings & twin smoking flintlocks
def build_janet():
    s_hi, s_mid, s_sh = SKIN_L
    HAIR_DK = (116, 26, 18, 255)
    HAIR = (192, 58, 34, 255)
    HAIR_HI = (244, 126, 72, 255)
    LIP = (214, 48, 66, 255)
    LIP_HI = (250, 118, 128, 255)
    CORSET_DK = (102, 20, 32, 255)
    CORSET = (168, 34, 52, 255)
    CORSET_HI = (218, 68, 82, 255)
    BLUSH = (244, 152, 148, 255)

    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # Flowing voluminous wavy auburn hair cascading down past shoulders
    d.polygon([(11, 14), (36, 14), (39, 32), (37, 42), (32, 39), (15, 39), (10, 42), (8, 32)], fill=HAIR_DK)
    d.polygon([(12, 16), (35, 16), (37, 30), (35, 39), (12, 39), (10, 30)], fill=HAIR)
    # Soft glossy hair highlights curving along waves
    d.line([(13, 18), (11, 28), (13, 36)], fill=HAIR_HI, width=1)
    d.line([(34, 18), (36, 28), (34, 36)], fill=HAIR_HI, width=1)

    # Slender feminine torso: off-shoulder ruffled cream blouse + fitted laced crimson corset
    # Bare shoulders / collarbone hint
    d.polygon([(14, 31), (33, 31), (32, 36), (15, 36)], fill=s_mid)
    d.line([(19, 32), (28, 32)], fill=s_sh, width=1)  # soft collarbone line
    # Ruffled off-shoulder cream blouse
    d.polygon([(12, 33), (35, 33), (34, 38), (13, 38)], fill=WHITE)
    d.line([(13, 33), (34, 33)], fill=GOLD_HI, width=1)
    # Fitted waist-cinched crimson corset w/ gold front lacing
    d.polygon([(15, 36), (32, 36), (30, 44), (17, 44)], fill=CORSET)
    d.polygon([(15, 36), (19, 36), (20, 44), (17, 44)], fill=CORSET_HI)
    d.polygon([(28, 36), (32, 36), (30, 44), (27, 44)], fill=CORSET_DK)
    d.line([(21, 36), (26, 42)], fill=GOLD_HI, width=1)
    d.line([(26, 36), (21, 42)], fill=GOLD_HI, width=1)
    d.rectangle([16, 42, 31, 44], fill=BROWN_DK)  # slim waist belt
    d.rectangle([22, 41, 25, 44], fill=GOLD_HI)   # dainty gold buckle

    # Delicate tapered neck + slender oval face (NOT a wide blocky square!)
    d.rectangle([21, 29, 26, 32], fill=s_sh)
    d.polygon([(17, 17), (30, 17), (30, 25), (27, 29), (20, 29), (17, 25)], fill=s_mid)
    d.rectangle([17, 17, 30, 18], fill=s_sh)
    d.rectangle([22, 27, 25, 29], fill=s_hi)  # soft chin highlight
    # Side-swept auburn bang draping diagonally across forehead
    d.polygon([(14, 16), (26, 15), (19, 21), (14, 22)], fill=HAIR)
    d.line([(16, 17), (22, 16)], fill=HAIR_HI, width=1)

    # Gold hoop earrings gleaming beneath hair
    d.ellipse([14, 24, 16, 27], outline=GOLD_HI, width=1)
    d.ellipse([31, 24, 33, 27], outline=GOLD_HI, width=1)

    # Rosy blush cheeks
    d.rectangle([18, 24, 19, 25], fill=BLUSH)
    d.rectangle([28, 24, 29, 25], fill=BLUSH)

    # Expressive almond eyes w/ winged eyeliner & lifted lashes
    d.rectangle([19, 21, 21, 23], fill=INK)
    d.rectangle([26, 21, 28, 23], fill=INK)
    d.point((19, 21), fill=WHITE)
    d.point((26, 21), fill=WHITE)
    d.line([(17, 20), (21, 20)], fill=INK, width=1)  # left winged lash
    d.line([(26, 20), (30, 20)], fill=INK, width=1)  # right winged lash
    d.point((18, 19), fill=HAIR_DK)  # arched brow
    d.point((29, 19), fill=HAIR_DK)

    # Full crimson lips w/ subtle gloss smirk
    d.rectangle([22, 26, 25, 27], fill=LIP)
    d.point((23, 26), fill=LIP_HI)
    d.point((26, 25), fill=LIP)

    # Rakishly tilted navy-gold captain tricorn w/ sweeping crimson-white feather plumes
    d.polygon([(6, 16), (39, 11), (40, 15), (7, 19)], fill=NAVY_DK)
    d.polygon([(11, 12), (34, 8), (35, 13), (11, 16)], fill=NAVY)
    d.line([(8, 16), (39, 11)], fill=GOLD_HI, width=1)
    d.rectangle([22, 10, 25, 12], fill=GOLD_HI)
    d.polygon([(31, 8), (36, 1), (42, 3), (38, 8)], fill=RED_HI)
    d.polygon([(35, 3), (43, 1), (43, 6), (37, 7)], fill=WHITE)

    # Slimmer ornate brass-and-steel twin flintlocks
    d.rectangle([3, 25, 11, 27], fill=STEEL)
    d.rectangle([4, 25, 10, 25], fill=STEEL_HI)
    d.rectangle([8, 25, 9, 27], fill=GOLD_HI)
    d.rectangle([4, 27, 6, 32], fill=BROWN)
    d.rectangle([36, 25, 44, 27], fill=STEEL)
    d.rectangle([37, 25, 43, 25], fill=STEEL_HI)
    d.rectangle([38, 25, 39, 27], fill=GOLD_HI)
    d.rectangle([41, 27, 43, 32], fill=BROWN)
    still = base.outline(im, INK)

    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        dx = 1 if f == 2 else (-1 if f == 7 else 0)
        fr = shift(still, dy, dx)
        fd = ImageDraw.Draw(fr)
        # Playful wink on f=8,9!
        if f in (8, 9):
            fd.rectangle([26 + dx, 21 + dy, 28 + dx, 23 + dy], fill=s_mid)
            fd.line([(26 + dx, 22 + dy), (29 + dx, 22 + dy)], fill=INK, width=1)
        # Earring glint twinkle
        if f in (4, 5, 10):
            fd.point((15 + dx, 26 + dy), fill=WHITE)
            fd.point((32 + dx, 26 + dy), fill=WHITE)
        # Alternating blazing muzzle flashes
        if f == 2:
            fd.rectangle([0, 23 + dy, 4, 28 + dy], fill=GOLD_HI)
            fd.rectangle([1, 24 + dy, 3, 27 + dy], fill=WHITE)
            fd.point((0, 22 + dy), fill=RED_HI)
        if f == 7:
            fd.rectangle([43, 23 + dy, 47, 28 + dy], fill=GOLD_HI)
            fd.rectangle([44, 24 + dy, 46, 27 + dy], fill=WHITE)
            fd.point((47, 22 + dy), fill=RED_HI)
        # Rising smoke wisps
        if 3 <= f <= 6:
            sy = 21 - (f - 3) * 2 + dy
            fd.rectangle([1, sy, 4, sy + 2], fill=(230, 238, 248, 220))
            fd.point((2, sy - 1), fill=WHITE)
        if 8 <= f <= 11:
            sy = 21 - (f - 8) * 2 + dy
            fd.rectangle([43, sy, 46, sy + 2], fill=(230, 238, 248, 220))
            fd.point((45, sy - 1), fill=WHITE)
        if f in (4, 5):
            fd.point((42, 2 + dy), fill=GOLD_SP)
        frames.append(fr)
    return frames


# 4) Gringa Đạo Chích — mysterious hooded phantom corsair radiating billowing layered sea-mist
def build_stranger():
    CLOAK_0 = (12, 18, 28, 255)
    CLOAK_1 = (22, 34, 50, 255)
    CLOAK_2 = (38, 58, 82, 255)
    CLOAK_3 = (66, 98, 128, 255)
    RIM = (108, 186, 206, 255)
    MIST_DK = (96, 134, 158, 210)
    MIST_MD = (146, 186, 210, 225)
    MIST_HI = (204, 232, 246, 235)
    MIST_SP = (238, 250, 255, 245)

    def make_body(f):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        dy = -1 if f in (3, 4, 5, 6, 7, 8) else 0
        sway = 1 if f in (2, 3, 4, 5) else (-1 if f in (8, 9, 10) else 0)

        # Wide tattered phantom cloak (NOT a flat box — tapered shoulders + flowing skirt!)
        d.polygon([(14, 24 + dy), (33, 24 + dy), (40, 41 + dy), (7, 41 + dy)], fill=CLOAK_1)
        d.polygon([(17, 25 + dy), (30, 25 + dy), (35, 39 + dy), (12, 39 + dy)], fill=CLOAK_2)
        # Vertical cloak fold highlights
        d.line([(16, 27 + dy), (13, 39 + dy)], fill=CLOAK_3, width=1)
        d.line([(31, 27 + dy), (34, 39 + dy)], fill=CLOAK_0, width=1)
        # Tattered scalloped hem fading into mist
        for tx, h in ((8, 44), (13, 43), (19, 44), (25, 43), (31, 44), (36, 43)):
            d.rectangle([tx, 40 + dy, tx + 3, h + dy], fill=CLOAK_0)
        # Subtle cyan moonlight rim-light along hood & left shoulder
        d.line([(10, 29 + dy), (15, 24 + dy)], fill=RIM, width=1)

        # Pointed mysterious hood sloping dramatically to a tail
        d.polygon([(13, 24 + dy), (15, 11 + dy), (24 + sway, 4 + dy), (32, 11 + dy), (34, 24 + dy)], fill=CLOAK_1)
        d.polygon([(16, 12 + dy), (24 + sway, 5 + dy), (29, 12 + dy), (21, 14 + dy)], fill=CLOAK_2)
        d.line([(15, 12 + dy), (23 + sway, 5 + dy)], fill=RIM, width=1)
        # Deep shadowed face recess under hood overhang
        d.polygon([(16, 14 + dy), (31, 14 + dy), (30, 26 + dy), (17, 26 + dy)], fill=CLOAK_0)
        d.rectangle([14, 13 + dy, 33, 15 + dy], fill=CLOAK_3)  # hood brow fold

        # High wrapped weathered scarf covering lower face
        d.rectangle([15, 22 + dy, 32, 27 + dy], fill=CLOAK_2)
        d.rectangle([16, 22 + dy, 31, 23 + dy], fill=CLOAK_3)
        d.line([(17, 25 + dy), (30, 25 + dy)], fill=CLOAK_1, width=1)
        # Fluttering scarf tail drifting right in wind
        tail_y = 24 + dy + (1 if f % 4 in (1, 2) else 0)
        d.polygon([(31, 23 + dy), (38, tail_y), (40, tail_y + 3), (32, 27 + dy)], fill=CLOAK_3)
        d.line([(33, 23 + dy), (38, tail_y)], fill=RIM, width=1)

        # Ornate silver-cyan compass clasp on chest
        d.rectangle([21, 28 + dy, 26, 33 + dy], fill=STEEL)
        d.rectangle([22, 29 + dy, 25, 32 + dy], fill=CLOAK_1)
        d.rectangle([23, 30 + dy, 24, 31 + dy], fill=CYAN_HI if f % 4 in (0, 1) else CYAN)

        # Single haunting glowing eye beneath hood (+ shadowy glint trail)
        d.rectangle([18, 17 + dy, 21, 19 + dy], fill=(8, 10, 16, 255))  # hidden left eye
        eye_hi = f % 6 in (0, 1, 2)
        d.rectangle([25, 17 + dy, 29, 19 + dy], fill=CYAN)
        d.rectangle([26, 18 + dy, 28, 18 + dy], fill=WHITE)
        if eye_hi:
            d.point((24, 18 + dy), fill=CYAN)
            d.point((30, 18 + dy), fill=CYAN_HI)
            d.point((27, 16 + dy), fill=CYAN)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Billowing layered sea-mist clouds swirling around cloak & base (drawn AFTER outline so it glows outward!)
        # Bottom mist bed undulating smoothly across 12 frames
        for i in range(6):
            bx = 5 + ((i * 7 + f * 2) % 36)
            by = 41 + (1 if (i + f) % 3 == 0 else 0)
            col = MIST_HI if i % 2 == 0 else MIST_MD
            od.rectangle([bx, by, min(46, bx + 6), by + 2], fill=col)
            od.rectangle([bx + 1, by - 1, min(45, bx + 4), by - 1], fill=MIST_SP if i % 3 == 0 else MIST_MD)
        # Rising mist plumes radiating left & right from shoulders
        p1x = max(1, 3 + (f % 5) - 2)
        p1y = 33 - (f % 6) * 2
        od.rectangle([p1x, p1y, p1x + 5, p1y + 2], fill=MIST_MD)
        od.rectangle([p1x + 1, p1y - 1, p1x + 3, p1y], fill=MIST_HI)
        p2x = min(41, 38 - (f % 5) + 2)
        p2y = 31 - ((f + 3) % 6) * 2
        od.rectangle([p2x, p2y, p2x + 5, p2y + 2], fill=MIST_DK)
        od.rectangle([p2x + 1, p2y - 1, p2x + 4, p2y], fill=MIST_HI)
        # Soft floating mist specks drifting upward
        for k in range(3):
            sx = [7, 23, 41][k] + ((f + k) % 3 - 1)
            sy = (36 - (f * 3 + k * 9) % 28)
            od.point((sx, sy), fill=MIST_SP if k == 0 else CYAN_HI)
            if (f + k) % 2 == 0:
                od.point((sx + 1, sy), fill=MIST_HI)
        return out

    return [make_body(f) for f in range(N_FRAMES)]


def main():
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    jobs = [
        ("base_iron_bart", "Bart Vỏ Sắt", build_bart()),
        ("base_ace_jack", "Jack Bài Át", build_jack()),
        ("base_twin_janet", "Janet Hai Nòng", build_janet()),
        ("base_dust_stranger", "Gringa Đạo Chích", build_stranger()),
    ]

    # 4 columns (captains) x 4 rows (keyframes f=0, 3, 6, 9) so user can inspect both silhouette AND animation motion!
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
            sd.text((cx + 8, cy + cell - 18), f"{cid.replace('base_', '')} f{fidx}", fill=(243, 224, 181, 255))
        print(f"OK {cid}.gif ({name_vi}, {N_FRAMES}f @ {FRAME_MS}ms)")

    sheet.save(QA_PATH)
    print(f"QA_SHEET={QA_PATH}")


if __name__ == "__main__":
    main()
