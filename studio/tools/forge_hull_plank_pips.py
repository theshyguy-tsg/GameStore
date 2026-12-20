"""Forge 16x16 pixel-art ship Hull Plank HP pips (full & broken/empty)."""
import os
import shutil
from PIL import Image

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\ui"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\ui"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\hp_plank_pips_qa.png"

S = 16
OUT = (20, 12, 8, 255)
WOOD_HI = (206, 134, 68, 255)
WOOD = (156, 88, 36, 255)
WOOD_MID = (128, 68, 28, 255)
WOOD_SH = (84, 42, 18, 255)
GOLD_HI = (255, 240, 152, 255)
GOLD = (224, 172, 52, 255)
GOLD_SH = (146, 98, 22, 255)

# Off/broken plank palette
OFF_OUT = (28, 20, 18, 210)
OFF_FILL = (64, 48, 40, 190)
OFF_SH = (40, 28, 24, 210)
OFF_CRACK = (22, 14, 12, 230)
OFF_RIV = (106, 88, 68, 200)


def make_plank_on():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()
    # Thick horizontal ship hull plank with notched oak ends (y=3..12, x=1..14)
    for y in range(3, 13):
        for x in range(1, 15):
            if y in (3, 12) or x in (1, 14):
                px[x, y] = OUT
            elif y == 4:
                px[x, y] = WOOD_HI
            elif y == 5:
                px[x, y] = WOOD_HI if x in (4, 5, 8, 9, 10) else WOOD
            elif y == 7:
                # Subtle horizontal wood grain line
                px[x, y] = WOOD_SH if x in (4, 5, 6, 10, 11) else WOOD
            elif y == 9:
                px[x, y] = WOOD_MID if x % 3 != 0 else WOOD_SH
            elif y == 11:
                px[x, y] = WOOD_SH
            else:
                px[x, y] = WOOD
    # End brass strapping bands (x=2, x=13) + glowing rivets
    for y in range(4, 12):
        px[2, y] = GOLD_SH if y > 9 else (GOLD_HI if y == 4 else GOLD)
        px[13, y] = GOLD_SH if y > 9 else (GOLD_HI if y == 4 else GOLD)
    # 4 crisp corner brass rivets
    for rx, ry in [(4, 5), (4, 10), (11, 5), (11, 10)]:
        px[rx, ry] = GOLD_HI if ry == 5 else GOLD
    return img


def make_plank_off():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()
    for y in range(3, 13):
        for x in range(1, 15):
            # Jagged broken gap down middle (x=7..8)
            if (x == 7 and y in (3, 4, 5, 11, 12)) or (x == 8 and y in (3, 4, 9, 10, 11, 12)):
                continue
            if y in (3, 12) or x in (1, 14):
                px[x, y] = OFF_OUT
            elif (x == 6 and y in (4, 5)) or (x == 7 and y in (6, 7, 8, 9)) or (x == 8 and y in (5, 6, 7, 8)):
                px[x, y] = OFF_CRACK
            elif y >= 10:
                px[x, y] = OFF_SH
            else:
                px[x, y] = OFF_FILL
    # Dim tarnished rivets
    for rx, ry in [(3, 5), (3, 10), (12, 5), (12, 10)]:
        px[rx, ry] = OFF_RIV
    return img


on_img = make_plank_on()
off_img = make_plank_off()

os.makedirs(OUT_WEB, exist_ok=True)
os.makedirs(OUT_STUDIO, exist_ok=True)
for name, im in [("hp_plank_on.png", on_img), ("hp_plank_off.png", off_img)]:
    p = os.path.join(OUT_WEB, name)
    im.save(p)
    shutil.copy2(p, os.path.join(OUT_STUDIO, name))

# 6x QA preview on parchment + dark slate
qa = Image.new("RGBA", (S * 6 * 2 + 48, S * 6 + 32), (214, 182, 132, 255))
qa.alpha_composite(on_img.resize((S * 6, S * 6), Image.NEAREST), (16, 16))
qa.alpha_composite(off_img.resize((S * 6, S * 6), Image.NEAREST), (16 + S * 6 + 16, 16))
qa.save(QA_PATH)
print("Forged hp_plank_on.png, hp_plank_off.png + QA preview.")
