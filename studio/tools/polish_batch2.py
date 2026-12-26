"""
Phiên 2/4 (v2 — bold creative silhouettes & signature animated VFX):
  1. base_pickpocket_jesse — asymmetric scarf rogue w/ grappling hook & trailing gold coin arc
  2. base_ironclad_jules   — winged steel fortress paladin w/ barrier wave & braided silver beard
  3. base_sharp_carl       — sweeping celestial navigator w/ rotating compass halo & spyglass beam
  4. base_lucky_earl       — emerald fur-collar gambler w/ levitating gold coin/die & fortune rain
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
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\batch2_4_captains_qa.png")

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
NAVY_DK = (12, 24, 48, 255)
NAVY = (26, 54, 98, 255)
NAVY_HI = (60, 108, 168, 255)
TEAL_DK = (12, 52, 60, 255)
TEAL = (28, 122, 132, 255)
TEAL_HI = (86, 208, 212, 255)
GREEN_DK = (16, 58, 30, 255)
GREEN = (36, 136, 70, 255)
GREEN_HI = (108, 222, 130, 255)
GREEN_SP = (210, 255, 188, 255)
BROWN_DK = (54, 28, 14, 255)
BROWN = (110, 62, 30, 255)
CYAN = (68, 226, 238, 255)
CYAN_HI = (206, 254, 255, 255)
SKIN_TAN = ((236, 190, 146, 255), (198, 142, 98, 255), (146, 96, 58, 255))
SKIN_L = ((250, 216, 184, 255), (230, 180, 142, 255), (186, 132, 96, 255))


def save_gif(frames, path):
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, disposal=2)


# 1) Jesse Hai Ngón — dynamic rogue thief w/ wind-whipped crimson scarf, hooked dagger & gold coin arc
def build_jesse():
    s_hi, s_mid, s_sh = SKIN_TAN
    frames = []
    coin_arc = [
        (39, 25), (38, 18), (37, 12), (38, 8), (40, 10), (41, 15),
        (40, 21), (39, 25), (39, 25), (39, 25), (39, 25), (39, 25),
    ]
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        wave = 1 if f % 4 in (1, 2) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Asymmetric sweeping rogue cloak flared wide left
        d.polygon([(12, 28 + dy), (33, 28 + dy), (37, 44 + dy), (5, 44 + dy)], fill=TEAL_DK)
        d.polygon([(14, 30 + dy), (31, 30 + dy), (33, 43 + dy), (11, 43 + dy)], fill=TEAL)
        d.line([(13, 30 + dy), (8, 43 + dy)], fill=TEAL_HI, width=1)
        # Crossed leather bandolier + dangling loot pouch
        d.line([(14, 30 + dy), (31, 42 + dy)], fill=BROWN_DK, width=2)
        d.rectangle([20, 36 + dy, 24, 40 + dy], fill=GOLD_HI)
        d.rectangle([8, 37 + dy, 13, 43 + dy], fill=BROWN)
        d.rectangle([9, 36 + dy, 12, 38 + dy], fill=GOLD)  # bulging gold coin pouch

        # Whipping crimson rogue scarf tail flying dramatically left!
        d.polygon([(13, 26 + dy), (5, 29 + dy + wave), (2, 35 + dy + wave), (11, 33 + dy)], fill=RED)
        d.line([(12, 27 + dy), (4, 30 + dy + wave)], fill=RED_HI, width=1)
        d.polygon([(14, 26 + dy), (30, 26 + dy), (29, 31 + dy), (15, 31 + dy)], fill=RED_DK)
        d.line([(15, 27 + dy), (29, 27 + dy)], fill=RED_HI, width=1)

        # Sly angled face under bandana + scar + gold hoop earring
        d.polygon([(15, 16 + dy), (29, 16 + dy), (29, 25 + dy), (24, 28 + dy), (17, 27 + dy), (15, 23 + dy)], fill=s_mid)
        d.line([(17, 19 + dy), (19, 25 + dy)], fill=RED_HI, width=1)
        # Gold earring
        d.point((14, 23 + dy), fill=GOLD_HI)
        # Sharp eyes (wink on f=8,9)
        d.rectangle([17, 20 + dy, 19, 22 + dy], fill=INK)
        d.point((17, 20 + dy), fill=WHITE)
        if f in (8, 9):
            d.line([(24, 21 + dy), (27, 21 + dy)], fill=INK, width=1)
        else:
            d.rectangle([24, 20 + dy, 26, 22 + dy], fill=INK)
            d.point((24, 20 + dy), fill=WHITE)
        d.line([(20, 25 + dy), (25, 24 + dy)], fill=WHITE, width=1)

        # Steeply cocked dark-teal thief tricorn + crimson band + swept feather
        d.polygon([(7, 16 + dy), (34, 10 + dy), (36, 13 + dy), (8, 19 + dy)], fill=TEAL_DK)
        d.polygon([(12, 12 + dy), (29, 7 + dy), (31, 12 + dy), (13, 15 + dy)], fill=TEAL)
        d.line([(9, 16 + dy), (34, 10 + dy)], fill=GOLD_HI, width=1)
        d.polygon([(27, 8 + dy), (33, 2 + dy), (35, 5 + dy), (29, 9 + dy)], fill=RED_HI)

        # Left hand gripping gleaming curved grappling hook dagger
        d.rectangle([3, 22 + dy, 7, 26 + dy], fill=STEEL_HI)
        d.line([(3, 22 + dy), (6, 18 + dy)], fill=STEEL_SP, width=1)
        d.rectangle([6, 25 + dy, 8, 29 + dy], fill=BROWN)

        # Right tossing hand
        d.rectangle([33, 28 + dy, 37, 31 + dy], fill=s_mid)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Tossed spinning gold doubloon + glowing trail sparks!
        cx, cy = coin_arc[f]
        cw = [6, 4, 2, 2, 4, 6, 6, 6, 6, 6, 6, 6][f]
        x0, x1 = cx - cw // 2, cx + cw // 2
        od.rectangle([x0 - 1, cy - 3, x1 + 1, cy + 3], fill=INK)
        od.rectangle([x0, cy - 2, x1, cy + 2], fill=GOLD_HI if f % 2 == 0 else GOLD)
        if cw >= 4:
            od.point((cx, cy - 1), fill=GOLD_SP)
        # Golden trail behind tossed coin
        if 1 <= f <= 6:
            px, py = coin_arc[f - 1]
            od.point((px, py), fill=GOLD_SP)
            od.point((px - 1, py + 1), fill=GOLD_HI)
        frames.append(out)
    return frames


# 2) Jules Giáp Thép — towering winged ironclad paladin w/ giant Barrel-heart tower shield & barrier wave
def build_jules():
    s_hi, s_mid, s_sh = SKIN_L
    BEARD_DK = (132, 148, 168, 255)
    BEARD = (206, 218, 232, 255)
    BEARD_HI = (248, 252, 255, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Royal navy cape spilling wide behind fortress shoulders
        d.polygon([(3, 30 + dy), (37, 30 + dy), (39, 44 + dy), (2, 44 + dy)], fill=NAVY_DK)
        # Massive curved gilded-steel shoulder pauldrons
        d.polygon([(3, 27 + dy), (14, 24 + dy), (15, 36 + dy), (4, 36 + dy)], fill=STEEL)
        d.line([(4, 27 + dy), (14, 24 + dy)], fill=GOLD_HI, width=2)
        d.polygon([(28, 24 + dy), (37, 27 + dy), (36, 36 + dy), (28, 36 + dy)], fill=STEEL)
        # Steel chest cuirass + radiant gold sun emblem
        d.polygon([(11, 29 + dy), (31, 29 + dy), (30, 44 + dy), (12, 44 + dy)], fill=NAVY)
        d.rectangle([13, 31 + dy, 29, 41 + dy], fill=STEEL_DK)
        d.rectangle([15, 32 + dy, 27, 35 + dy], fill=STEEL_HI)
        d.rectangle([19, 34 + dy, 23, 39 + dy], fill=GOLD_HI)

        # Noble face + grand braided silver beard w/ gold rings
        d.rectangle([15, 16 + dy, 28, 27 + dy], fill=s_mid)
        if f == 10:
            d.line([(16, 20 + dy), (19, 20 + dy)], fill=INK, width=1)
            d.line([(24, 20 + dy), (27, 20 + dy)], fill=INK, width=1)
        else:
            d.rectangle([17, 19 + dy, 19, 21 + dy], fill=INK)
            d.rectangle([24, 19 + dy, 26, 21 + dy], fill=INK)
            d.point((17, 19 + dy), fill=WHITE)
            d.point((24, 19 + dy), fill=WHITE)
        d.polygon([(13, 23 + dy), (30, 23 + dy), (28, 35 + dy), (22, 39 + dy), (15, 35 + dy)], fill=BEARD)
        d.rectangle([15, 23 + dy, 28, 26 + dy], fill=BEARD_HI)
        d.line([(17, 28 + dy), (20, 36 + dy)], fill=BEARD_DK, width=1)
        d.line([(26, 28 + dy), (23, 36 + dy)], fill=BEARD_DK, width=1)
        d.rectangle([20, 34 + dy, 23, 36 + dy], fill=GOLD_HI)  # gold beard clasp

        # Tall heroic winged admiral helm!
        d.polygon([(13, 17 + dy), (14, 7 + dy), (21, 3 + dy), (29, 7 + dy), (30, 17 + dy)], fill=STEEL)
        d.polygon([(16, 8 + dy), (21, 4 + dy), (26, 8 + dy)], fill=STEEL_SP)
        d.rectangle([20, 4 + dy, 23, 16 + dy], fill=GOLD_HI)
        # Dramatic swept white angel-wings on BOTH sides of helm
        d.polygon([(5, 10 + dy), (10, 4 + dy), (14, 13 + dy), (8, 16 + dy)], fill=WHITE)
        d.line([(6, 11 + dy), (10, 6 + dy)], fill=CYAN_HI, width=1)
        d.polygon([(38, 10 + dy), (33, 4 + dy), (29, 13 + dy), (35, 16 + dy)], fill=WHITE)
        d.line([(37, 11 + dy), (33, 6 + dy)], fill=CYAN_HI, width=1)

        # Towering ornate Iron-Plate Tower Shield w/ glowing crimson Heart!
        d.polygon([(31, 18 + dy), (45, 18 + dy), (46, 33 + dy), (38, 43 + dy), (30, 33 + dy)], fill=STEEL_DK)
        d.polygon([(32, 19 + dy), (44, 19 + dy), (45, 32 + dy), (38, 41 + dy), (31, 32 + dy)], fill=STEEL)
        d.rectangle([34, 20 + dy, 42, 26 + dy], fill=STEEL_HI)
        d.line([(38, 19 + dy), (38, 40 + dy)], fill=GOLD_HI, width=1)
        d.line([(32, 29 + dy), (44, 29 + dy)], fill=GOLD_HI, width=1)
        # Glowing ruby heart emblem
        d.rectangle([36, 26 + dy, 40, 31 + dy], fill=RED_HI)
        d.point((35, 27 + dy), fill=RED_HI)
        d.point((41, 27 + dy), fill=RED_HI)
        d.point((38, 32 + dy), fill=RED)
        if f % 4 in (0, 1):
            d.point((37, 27 + dy), fill=WHITE)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        # Sweeping cyan barrier energy wave rising up the tower shield!
        wy = 41 - (f * 3) % 24 + dy
        if 19 <= wy <= 41:
            od.line([(32, wy), (44, wy)], fill=CYAN_HI, width=1)
            od.point((31, wy - 1), fill=CYAN)
            od.point((45, wy - 1), fill=CYAN)
        # Wing apex shimmer
        if f in (5, 6):
            od.point((22, 2 + dy), fill=GOLD_SP)
            od.point((10, 3 + dy), fill=WHITE)
        frames.append(out)
    return frames


# 3) Hoa Tiêu (Nữ) — vibrant wavy orange-haired female navigator w/ striped top, wrist compass & spyglass flare
def build_carl():
    s_hi, s_mid, s_sh = SKIN_L
    OR_DK = (156, 56, 18, 255)
    OR = (232, 112, 34, 255)
    OR_HI = (255, 174, 88, 255)
    LIP = (218, 62, 74, 255)
    BLUSH = (246, 152, 146, 255)
    SKY = (64, 178, 232, 255)
    SKY_DK = (28, 108, 168, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        sway = 1 if f in (3, 4, 5, 6) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Orbiting golden compass-star sparkles behind navigator
        ang = f * (math.pi / 6)
        for k in range(4):
            a = ang + k * (math.pi / 2)
            ox = int(round(20 + math.cos(a) * 16))
            oy = int(round(17 + dy + math.sin(a) * 12))
            if 1 <= ox < 47 and 1 <= oy < 47:
                d.point((ox, oy), fill=GOLD_SP if k % 2 == 0 else CYAN_HI)

        # Long lush wavy tangerine-orange hair cascading down past shoulders!
        d.polygon([(9, 13 + dy), (32, 13 + dy), (35 + sway, 32 + dy), (32 + sway, 43 + dy), (27, 40 + dy), (12, 40 + dy), (7 + sway, 43 + dy), (6, 30 + dy)], fill=OR_DK)
        d.polygon([(10, 14 + dy), (31, 14 + dy), (33 + sway, 30 + dy), (30 + sway, 40 + dy), (10, 40 + dy), (8, 28 + dy)], fill=OR)
        d.line([(11, 16 + dy), (9, 28 + dy), (10, 37 + dy)], fill=OR_HI, width=1)
        d.line([(30, 16 + dy), (32 + sway, 27 + dy), (30 + sway, 36 + dy)], fill=OR_HI, width=1)

        # Slender feminine shoulders & breezy sea-blue striped top
        d.polygon([(13, 30 + dy), (29, 30 + dy), (28, 35 + dy), (14, 35 + dy)], fill=s_mid)
        d.line([(18, 31 + dy), (24, 31 + dy)], fill=s_sh, width=1)
        d.polygon([(12, 33 + dy), (30, 33 + dy), (29, 44 + dy), (13, 44 + dy)], fill=WHITE)
        for sy in (35, 39, 42):
            d.rectangle([13, sy + dy, 29, sy + 1 + dy], fill=SKY)
        d.rectangle([13, 42 + dy, 29, 44 + dy], fill=NAVY)
        d.rectangle([19, 41 + dy, 23, 44 + dy], fill=GOLD_HI)
        d.line([(18, 32 + dy), (24, 32 + dy)], fill=GOLD_HI, width=1)
        d.point((21, 33 + dy), fill=CYAN_HI)

        # Wrist-compass (Log Pose vibe!) on left wrist
        d.rectangle([7, 32 + dy, 12, 37 + dy], fill=s_mid)
        d.rectangle([6, 33 + dy, 11, 36 + dy], fill=GOLD_HI)
        d.rectangle([7, 34 + dy, 10, 35 + dy], fill=CYAN_HI if f % 4 in (0, 1) else CYAN)

        # Delicate neck & tapered oval feminine face
        d.rectangle([18, 28 + dy, 24, 31 + dy], fill=s_sh)
        d.polygon([(14, 16 + dy), (28, 16 + dy), (28, 24 + dy), (24, 29 + dy), (18, 29 + dy), (14, 24 + dy)], fill=s_mid)
        d.rectangle([19, 27 + dy, 23, 28 + dy], fill=s_hi)
        # Lush rounded orange hair crown + sweeping diagonal bangs
        d.polygon([(11, 16 + dy), (15, 9 + dy), (27, 9 + dy), (31, 16 + dy)], fill=OR)
        d.line([(15, 10 + dy), (25, 10 + dy)], fill=OR_HI, width=1)
        d.polygon([(12, 15 + dy), (24, 14 + dy), (17, 20 + dy), (12, 20 + dy)], fill=OR)
        # Sky-blue navigator headband w/ little gold star clip
        d.rectangle([14, 12 + dy, 27, 13 + dy], fill=SKY_DK)
        d.rectangle([15, 12 + dy, 26, 12 + dy], fill=CYAN_HI)
        d.rectangle([23, 10 + dy, 26, 13 + dy], fill=GOLD_HI)

        # Gold hoop earrings + rosy blush
        d.ellipse([11, 23 + dy, 13, 26 + dy], outline=GOLD_HI, width=1)
        d.ellipse([29, 23 + dy, 31, 26 + dy], outline=GOLD_HI, width=1)
        d.rectangle([15, 24 + dy, 16, 25 + dy], fill=BLUSH)
        d.rectangle([26, 24 + dy, 27, 25 + dy], fill=BLUSH)

        # Bright expressive amber eyes w/ winged lashes (+ playful wink f8,9!)
        d.rectangle([16, 20 + dy, 18, 23 + dy], fill=INK)
        d.point((16, 20 + dy), fill=WHITE)
        d.point((17, 22 + dy), fill=OR_HI)
        d.line([(14, 19 + dy), (19, 19 + dy)], fill=INK, width=1)
        if f in (8, 9):
            d.line([(23, 22 + dy), (27, 22 + dy)], fill=INK, width=1)
        else:
            d.rectangle([24, 20 + dy, 26, 23 + dy], fill=INK)
            d.point((24, 20 + dy), fill=WHITE)
            d.point((25, 22 + dy), fill=OR_HI)
            d.line([(23, 19 + dy), (28, 19 + dy)], fill=INK, width=1)
        d.line([(19, 26 + dy), (23, 26 + dy)], fill=LIP, width=1)
        d.point((24, 25 + dy), fill=LIP)

        # Ornate brass-and-cyan telescoping spyglass
        d.rectangle([30, 23 + dy, 35, 27 + dy], fill=GOLD)
        d.rectangle([35, 22 + dy, 41, 28 + dy], fill=BROWN)
        d.rectangle([41, 21 + dy, 45, 29 + dy], fill=GOLD_HI)
        d.rectangle([44, 22 + dy, 46, 28 + dy], fill=CYAN)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)
        if f in (2, 3, 4, 5):
            od.polygon([(45, 23 + dy), (47, 19 + dy), (47, 31 + dy), (45, 27 + dy)], fill=CYAN_HI)
            od.point((46, 25 + dy), fill=WHITE)
        if f in (4, 5, 10):
            od.point((12 + sway, 25 + dy), fill=WHITE)
            od.point((25, 10 + dy), fill=WHITE)
        frames.append(out)
    return frames


# 4) Earl May Mắn — gilded emerald fur-collar gambler w/ clover top hat, levitating gold coin & fortune rain
def build_earl():
    s_hi, s_mid, s_sh = SKIN_L
    BLOND = (232, 188, 86, 255)
    BLOND_HI = (254, 236, 156, 255)
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        # Flared emerald-and-gold brocade greatcoat
        d.polygon([(5, 31 + dy), (36, 31 + dy), (39, 44 + dy), (2, 44 + dy)], fill=GREEN_DK)
        d.polygon([(8, 31 + dy), (33, 31 + dy), (35, 44 + dy), (6, 44 + dy)], fill=GREEN)
        d.line([(9, 32 + dy), (7, 43 + dy)], fill=GOLD_HI, width=1)
        d.line([(32, 32 + dy), (34, 43 + dy)], fill=GOLD_HI, width=1)
        # Plush cream-white fur shoulder collar (rich royal gambler silhouette!)
        d.polygon([(6, 29 + dy), (35, 29 + dy), (34, 34 + dy), (7, 34 + dy)], fill=WHITE)
        d.line([(8, 33 + dy), (33, 33 + dy)], fill=GOLD, width=1)
        # Emerald silk cravat w/ golden clover gem
        d.rectangle([18, 33 + dy, 24, 44 + dy], fill=WHITE)
        d.rectangle([19, 34 + dy, 23, 38 + dy], fill=GREEN_HI)
        d.point((21, 36 + dy), fill=GOLD_SP)

        # Warm jovial face + grand golden handlebar mustache + dazzling smile
        d.rectangle([14, 17 + dy, 28, 29 + dy], fill=BLOND)
        d.polygon([(15, 16 + dy), (27, 16 + dy), (27, 27 + dy), (23, 29 + dy), (19, 29 + dy), (15, 27 + dy)], fill=s_mid)
        if f == 8:
            d.line([(16, 21 + dy), (19, 21 + dy)], fill=INK, width=1)
            d.line([(23, 21 + dy), (26, 21 + dy)], fill=INK, width=1)
        else:
            d.rectangle([17, 20 + dy, 19, 22 + dy], fill=INK)
            d.rectangle([23, 20 + dy, 25, 22 + dy], fill=INK)
            d.point((17, 20 + dy), fill=WHITE)
            d.point((23, 20 + dy), fill=WHITE)
        d.rectangle([16, 24 + dy, 26, 25 + dy], fill=BLOND_HI)
        d.point((15, 23 + dy), fill=BLOND_HI)
        d.point((27, 23 + dy), fill=BLOND_HI)
        d.line([(19, 26 + dy), (24, 26 + dy)], fill=WHITE, width=1)

        # Tall gilded emerald velvet top hat w/ glowing 4-leaf clover pin & sweeping gold feather
        d.polygon([(7, 16 + dy), (35, 16 + dy), (33, 13 + dy), (9, 13 + dy)], fill=GREEN_DK)
        d.polygon([(12, 14 + dy), (14, 4 + dy), (28, 4 + dy), (30, 14 + dy)], fill=GREEN)
        d.rectangle([13, 12 + dy, 29, 14 + dy], fill=GOLD_HI)
        # Bright glowing 4-leaf clover emblem
        d.point((21, 7 + dy), fill=GREEN_SP)
        d.point((20, 8 + dy), fill=GREEN_HI)
        d.point((22, 8 + dy), fill=GREEN_HI)
        d.point((21, 9 + dy), fill=GREEN_HI)
        d.polygon([(27, 7 + dy), (33, 2 + dy), (36, 4 + dy), (30, 9 + dy)], fill=GOLD_HI)

        out = base.outline(im, INK)
        od = ImageDraw.Draw(out)

        # Levitating golden lucky die bobbing beside right shoulder!
        die_y = 22 + dy + [0, -1, -2, -2, -1, 0, 1, 2, 2, 1, 0, 0][f]
        od.rectangle([34, die_y, 44, die_y + 10], fill=INK)
        od.rectangle([35, die_y + 1, 43, die_y + 9], fill=GOLD_HI)
        od.rectangle([36, die_y + 2, 42, die_y + 8], fill=GOLD)
        # Die pips (shifts between 6 & lucky 1-star!)
        for px, py in ((37, die_y + 3), (41, die_y + 3), (39, die_y + 5), (37, die_y + 7), (41, die_y + 7)):
            od.point((px, py), fill=WHITE if f % 2 == 0 else GREEN_SP)

        # Cascading emerald-gold fortune stars raining around Earl!
        for k, sx0 in enumerate((5, 9, 39, 43, 16, 30)):
            sy = (4 + (f * 4 + k * 7) % 38)
            col = GREEN_SP if k % 2 == 0 else GOLD_SP
            od.point((sx0, sy), fill=WHITE)
            if (f + k) % 3 == 0:
                od.point((sx0 - 1, sy), fill=col)
                od.point((sx0 + 1, sy), fill=col)
                od.point((sx0, sy - 1), fill=col)
                od.point((sx0, sy + 1), fill=col)
        frames.append(out)
    return frames


def main():
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    jobs = [
        ("base_pickpocket_jesse", "Jesse Hai Ngón", build_jesse()),
        ("base_ironclad_jules", "Jules Giáp Thép", build_jules()),
        ("base_sharp_carl", "Carl Hoa Tiêu", build_carl()),
        ("base_lucky_earl", "Earl May Mắn", build_earl()),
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
