"""Forge 8 bespoke animated 48x48 (12-frame @ 115ms) captain GIFs for Cảng Bạc (Dodge City).
Exports to web-preview/assets/characters, studio/public/assets/characters, and studio/assets/characters.
"""
import math
import os
import shutil
from PIL import Image, ImageDraw

OUT_DIRS = [
    r"c:\Users\congk\bang\web-preview\assets\characters",
    r"c:\Users\congk\bang\studio\public\assets\characters",
    r"c:\Users\congk\bang\studio\assets\characters",
]
for od in OUT_DIRS:
    os.makedirs(od, exist_ok=True)

QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\dodge_city_8_captains_qa.png"

S = 48
FRAMES = 12
OUT = (16, 10, 20, 255)
GOLD_HI = (255, 240, 158, 255)
GOLD = (232, 184, 62, 255)
GOLD_SH = (156, 108, 24, 255)


def put(px, x, y, c):
    xi, yi = int(round(x)), int(round(y))
    if 0 <= xi < S and 0 <= yi < S:
        px[xi, yi] = c


def spark(px, cx, cy, col, col_core=(255, 255, 248, 255)):
    put(px, cx, cy, col_core)
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        put(px, cx + dx, cy + dy, col)


def save_gif(frames, name):
    # Save directly into first dir, copy to others
    p0 = os.path.join(OUT_DIRS[0], name)
    frames[0].save(
        p0, save_all=True, append_images=frames[1:],
        duration=115, loop=0, disposal=2, optimize=False,
    )
    for od in OUT_DIRS[1:]:
        shutil.copy2(p0, os.path.join(od, name))


def base_bust(d, px, bob, skin, skin_sh, coat, coat_hi, coat_sh, accent, eye_l=True, eye_r=True, cheek=None):
    # Shoulders & torso (y=29+bob .. 43+bob)
    d.rounded_rectangle((13, 30 + bob, 35, 44), radius=4, fill=coat, outline=OUT)
    d.line((15, 31 + bob, 33, 31 + bob), fill=coat_hi, width=2)
    d.line((32, 32 + bob, 34, 42), fill=coat_sh, width=2)
    # Center V-vest / lapel accent
    d.polygon([(20, 30 + bob), (28, 30 + bob), (24, 40 + bob)], fill=accent, outline=OUT)
    # Epaulettes
    d.rectangle((12, 29 + bob, 17, 32 + bob), fill=GOLD, outline=OUT)
    d.rectangle((31, 29 + bob, 36, 32 + bob), fill=GOLD, outline=OUT)
    put(px, 13, 30 + bob, GOLD_HI); put(px, 32, 30 + bob, GOLD_HI)
    # Neck
    d.rectangle((21, 26 + bob, 27, 31 + bob), fill=skin_sh)
    # Head
    d.rounded_rectangle((16, 13 + bob, 32, 28 + bob), radius=4, fill=skin, outline=OUT)
    d.line((17, 26 + bob, 31, 26 + bob), fill=skin_sh, width=1)
    # Crisp pixel eyes
    if eye_l:
        d.rectangle((19, 19 + bob, 21, 22 + bob), fill=OUT)
        put(px, 20, 19 + bob, (255, 255, 255, 255))
    if eye_r:
        d.rectangle((27, 19 + bob, 29, 22 + bob), fill=OUT)
        put(px, 28, 19 + bob, (255, 255, 255, 255))
    if cheek:
        put(px, 18, 23 + bob, cheek); put(px, 30, 23 + bob, cheek)


# 1. dc_canyon_kid — Thiếu Niên San Hô (coral hair, teal reef amulet, rising bubbles)
def forge_canyon_kid():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (242, 198, 162, 255), (206, 152, 118, 255),
                  (36, 128, 142, 255), (76, 196, 206, 255), (20, 72, 86, 255),
                  (246, 112, 92, 255), cheek=(246, 156, 146, 255))
        # Coral spiky hair + white reef bandana
        d.polygon([(14, 17 + bob), (15, 9 + bob), (20, 12 + bob), (24, 6 + bob), (28, 11 + bob), (33, 8 + bob), (34, 17 + bob)],
                  fill=(238, 98, 86, 255), outline=OUT)
        d.line((17, 11 + bob, 25, 8 + bob), fill=(255, 166, 148, 255), width=2)
        d.rectangle((15, 14 + bob, 33, 16 + bob), fill=(244, 248, 252, 255), outline=OUT)
        # Smiling mouth
        d.line((22, 25 + bob, 26, 25 + bob), fill=(168, 72, 62, 255), width=1)
        # Glowing turquoise seashell amulet
        d.ellipse((21, 32 + bob, 27, 38 + bob), fill=(96, 244, 232, 255), outline=OUT)
        put(px, 23, 34 + bob, (255, 255, 255, 255))
        # Floating coral bubbles
        for i, bx in enumerate((9, 39, 12)):
            by = (38 - ((f * 3 + i * 11) % 30))
            d.ellipse((bx - 2, by - 2, bx + 2, by + 2), outline=(146, 248, 252, 220))
            put(px, bx - 1, by - 1, (255, 255, 255, 255))
        spark(px, 38 + int(math.sin(t) * 2), 14 + int(math.cos(t) * 2), (126, 252, 242, 255))
        frames.append(im)
    return frames


# 2. dc_bella_dusk — Bella Hoàng Hôn (crimson sunset empress, wide hat, dusk embers)
def forge_bella_dusk():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        # Flowing amber-crimson hair behind shoulders
        sw = int(math.sin(t) * 1.5)
        d.polygon([(12 + sw, 18 + bob), (36 - sw, 18 + bob), (38 + sw, 39), (10 + sw, 39)],
                  fill=(182, 54, 48, 255), outline=OUT)
        base_bust(d, px, bob, (248, 206, 178, 255), (212, 160, 132, 255),
                  (98, 26, 56, 255), (176, 56, 86, 255), (56, 14, 34, 255),
                  (246, 196, 98, 255), cheek=(244, 138, 142, 255))
        # Ruby lips
        d.line((22, 25 + bob, 26, 25 + bob), fill=(214, 42, 68, 255), width=1)
        # Sunset wide-brim pirate hat + gold sun crest
        d.ellipse((9, 10 + bob, 39, 18 + bob), fill=(112, 26, 58, 255), outline=OUT)
        d.rounded_rectangle((16, 6 + bob, 32, 14 + bob), radius=3, fill=(146, 36, 72, 255), outline=OUT)
        d.line((17, 13 + bob, 31, 13 + bob), fill=GOLD, width=2)
        put(px, 24, 9 + bob, GOLD_HI); put(px, 23, 10 + bob, GOLD); put(px, 25, 10 + bob, GOLD)
        # Drifting sunset embers
        for i, ex in enumerate((8, 40, 36)):
            ey = 36 - ((f * 2 + i * 10) % 28)
            spark(px, ex + (1 if (f + i) % 2 == 0 else 0), ey, (255, 168, 66, 255))
        frames.append(im)
    return frames


# 3. dc_blank_bill — Bill Sẹo Biển (eyepatch, glowing scar, rising sea mist)
def forge_blank_bill():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (218, 174, 140, 255), (176, 128, 98, 255),
                  (28, 46, 76, 255), (62, 92, 136, 255), (16, 26, 46, 255),
                  (196, 186, 162, 255), eye_l=False, eye_r=True)
        # Eyepatch + diagonal scar
        d.line((16, 17 + bob, 32, 21 + bob), fill=OUT, width=1)
        d.rounded_rectangle((17, 18 + bob, 23, 23 + bob), radius=1, fill=OUT)
        d.line((26, 15 + bob, 30, 25 + bob), fill=(214, 72, 72, 255), width=1)
        # Tattered dark sea-wolf beard
        d.polygon([(17, 25 + bob), (31, 25 + bob), (28, 31 + bob), (20, 31 + bob)], fill=(68, 74, 88, 255), outline=OUT)
        # Tricorn naval veteran hat
        d.polygon([(10, 15 + bob), (24, 6 + bob), (38, 15 + bob)], fill=(24, 38, 64, 255), outline=OUT)
        d.line((12, 14 + bob, 36, 14 + bob), fill=GOLD, width=2)
        # Rising icy sea mist puffs
        for i, mx in enumerate((8, 16, 32, 40)):
            my = 41 - ((f + i * 3) % 6)
            d.ellipse((mx - 4, my - 2, mx + 4, my + 2), fill=(186, 224, 238, 140))
        frames.append(im)
    return frames


# 4. dc_gambler_chuck — Chuck Liều Mạng (emerald coat, top hat w/ card, levitating gold coin)
def forge_gambler_chuck():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (240, 194, 158, 255), (202, 150, 118, 255),
                  (24, 96, 68, 255), (56, 156, 112, 255), (14, 58, 42, 255),
                  (244, 240, 228, 255))
        # Red bowtie
        d.polygon([(20, 31 + bob), (24, 33 + bob), (20, 35 + bob)], fill=(208, 42, 52, 255))
        d.polygon([(28, 31 + bob), (24, 33 + bob), (28, 35 + bob)], fill=(208, 42, 52, 255))
        # Confident smirk
        d.line((22, 25 + bob, 27, 24 + bob), fill=(142, 76, 56, 255), width=1)
        # Tall gambler top hat + ace card tucked in band!
        d.rectangle((12, 13 + bob, 36, 15 + bob), fill=(28, 26, 36, 255), outline=OUT)
        d.rectangle((16, 4 + bob, 32, 13 + bob), fill=(36, 34, 48, 255), outline=OUT)
        d.line((17, 12 + bob, 31, 12 + bob), fill=(208, 42, 52, 255), width=2)
        d.rectangle((27, 6 + bob, 31, 11 + bob), fill=(252, 248, 236, 255), outline=OUT)
        put(px, 29, 8 + bob, (214, 38, 48, 255))
        # Levitating spinning gold coin on right side
        cx, cy = 40, 24 + int(math.sin(t) * 4)
        w = max(1, int(abs(math.cos(t * 2)) * 3.5))
        d.ellipse((cx - w, cy - 3, cx + w, cy + 3), fill=GOLD, outline=OUT)
        put(px, cx, cy - 1, GOLD_HI)
        if f % 4 < 2:
            spark(px, cx, cy - 6, GOLD_HI)
        frames.append(im)
    return frames


# 5. dc_doc_holiday — Bác Sĩ Móc Sắt (gentleman surgeon, iron hook, green mist)
def forge_doc_holiday():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (226, 220, 224, 255), (176, 168, 180, 255),
                  (42, 42, 56, 255), (84, 86, 108, 255), (22, 22, 32, 255),
                  (158, 34, 52, 255))
        # Sleek slicked dark hair
        d.rounded_rectangle((15, 9 + bob, 33, 17 + bob), radius=3, fill=(28, 24, 36, 255), outline=OUT)
        d.line((17, 11 + bob, 27, 11 + bob), fill=(72, 66, 92, 255), width=2)
        # Gleaming silver-iron hook raised on left
        hx, hy = 9, 26 + int(math.sin(t) * 2)
        d.arc((hx - 3, hy - 6, hx + 6, hy + 4), start=110, end=340, fill=OUT, width=4)
        d.arc((hx - 3, hy - 6, hx + 6, hy + 4), start=110, end=340, fill=(224, 236, 248, 255), width=2)
        d.rectangle((hx, hy + 3, hx + 5, hy + 9), fill=GOLD, outline=OUT)
        # Emerald apothecary smoke wisp rising on right
        for i in range(3):
            wy = 34 - ((f * 2 + i * 8) % 22)
            wx = 39 + int(math.sin(t + i) * 2)
            d.ellipse((wx - 2, wy - 2, wx + 2, wy + 2), fill=(96, 236, 162, 160))
        frames.append(im)
    return frames


# 6. dc_mirage_elena — Elena Ảo Ảnh (silver-lilac sorceress, orbiting cyan sparkles)
def forge_mirage_elena():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        # Flowing silver-lilac hair
        sw = int(math.sin(t) * 2)
        d.polygon([(13 + sw, 14 + bob), (35 - sw, 14 + bob), (39 - sw, 40), (9 + sw, 40)],
                  fill=(178, 162, 224, 255), outline=OUT)
        base_bust(d, px, bob, (246, 224, 226, 255), (208, 178, 192, 255),
                  (56, 48, 118, 255), (108, 96, 188, 255), (30, 24, 72, 255),
                  (98, 228, 232, 255), cheek=(238, 152, 188, 255))
        # Crescent moon silver tiara
        d.arc((18, 6 + bob, 30, 15 + bob), start=180, end=360, fill=(146, 248, 255, 255), width=2)
        put(px, 24, 9 + bob, (255, 255, 255, 255))
        # Orbiting mirage sparkles
        for k in range(3):
            ang = t + k * 2 * math.pi / 3
            ox = 24 + math.cos(ang) * 16
            oy = 26 + math.sin(ang) * 9
            spark(px, ox, oy, (128, 248, 255, 255))
        frames.append(im)
    return frames


# 7. dc_gravedigger_greg — Greg Trục Vớt (brass salvage hood, swaying lantern)
def forge_gravedigger_greg():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (206, 168, 138, 255), (162, 122, 94, 255),
                  (76, 62, 48, 255), (128, 102, 74, 255), (42, 34, 26, 255),
                  (202, 148, 52, 255))
        # Heavy hooded salvage cowl + brass collar ring
        d.rounded_rectangle((14, 9 + bob, 34, 20 + bob), radius=5, fill=(68, 56, 42, 255), outline=OUT)
        d.line((15, 26 + bob, 33, 26 + bob), fill=GOLD, width=2)
        # Swaying glowing salvage lantern right side
        lx = 40 + int(math.sin(t) * 2)
        ly = 27 + bob
        d.ellipse((lx - 6, ly - 5, lx + 6, ly + 7), fill=(255, 218, 92, 70))
        d.rectangle((lx - 3, ly - 2, lx + 3, ly + 5), fill=GOLD, outline=OUT)
        d.rectangle((lx - 2, ly, lx + 2, ly + 3), fill=(255, 250, 198, 255))
        d.line((34, 30 + bob, lx, ly - 2), fill=OUT, width=1)
        # Rising ghost-green salvage wisp
        wy = 38 - ((f * 2) % 24)
        spark(px, 9, wy, (108, 232, 152, 255))
        frames.append(im)
    return frames


# 8. dc_tracker_herb — Herb Săn Xác (fur cloak, brass monocle, teal gull glint)
def forge_tracker_herb():
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES * 2 * math.pi
        bob = 0 if math.sin(t) >= 0 else 1
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); px = im.load()
        base_bust(d, px, bob, (232, 186, 148, 255), (192, 142, 108, 255),
                  (52, 68, 56, 255), (92, 124, 96, 255), (28, 38, 32, 255),
                  (196, 154, 78, 255))
        # Plush fur storm collar
        d.rounded_rectangle((12, 27 + bob, 36, 33 + bob), radius=3, fill=(142, 124, 104, 255), outline=OUT)
        # Hunter leather cap
        d.polygon([(13, 16 + bob), (24, 7 + bob), (35, 16 + bob)], fill=(86, 56, 34, 255), outline=OUT)
        d.line((15, 15 + bob, 33, 15 + bob), fill=(176, 128, 72, 255), width=2)
        # Glowing brass targeting monocle over right eye
        d.ellipse((25, 17 + bob, 32, 24 + bob), outline=GOLD, width=2)
        put(px, 28, 20 + bob, (116, 244, 252, 255))
        # Tiny animated sea-gull/arrow glint orbiting high left
        gx = 10 + int(math.cos(t) * 3)
        gy = 12 + int(math.sin(t * 2) * 2)
        d.line((gx - 3, gy, gx, gy - 2), fill=(186, 244, 255, 255), width=1)
        d.line((gx, gy - 2, gx + 3, gy), fill=(186, 244, 255, 255), width=1)
        spark(px, 38, 16 + int(math.sin(t) * 2), (126, 244, 252, 255))
        frames.append(im)
    return frames


roster = [
    ("dc_canyon_kid.gif", forge_canyon_kid()),
    ("dc_bella_dusk.gif", forge_bella_dusk()),
    ("dc_blank_bill.gif", forge_blank_bill()),
    ("dc_gambler_chuck.gif", forge_gambler_chuck()),
    ("dc_doc_holiday.gif", forge_doc_holiday()),
    ("dc_mirage_elena.gif", forge_mirage_elena()),
    ("dc_gravedigger_greg.gif", forge_gravedigger_greg()),
    ("dc_tracker_herb.gif", forge_tracker_herb()),
]

for fname, frs in roster:
    save_gif(frs, fname)

# 4x2 QA contact sheet (first frame @ 3x zoom)
cell = S * 3
pad = 12
sheet = Image.new("RGBA", (cell * 4 + pad * 5, cell * 2 + pad * 3), (18, 30, 42, 255))
for idx, (_, frs) in enumerate(roster):
    r, c = divmod(idx, 4)
    up = frs[0].resize((cell, cell), Image.NEAREST)
    sheet.alpha_composite(up, (pad + c * (cell + pad), pad + r * (cell + pad)))
sheet.save(QA_PATH)
print("Forged 8 animated Dodge City captain GIFs + 4x2 QA sheet.")
