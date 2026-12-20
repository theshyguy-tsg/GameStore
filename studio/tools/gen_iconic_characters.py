"""
Iconic, high-personality 48x48 genuine 1x pixel-art characters for LOẠN BIỂN:
  - Admiral: feathered bicorne, monocle + chain, scarlet sash, silver handlebar mustache, golden baton
  - Officer: angled peaked cap, swept hair, confident smirk, high collar, glowing brass lantern
  - Pirate: macaw-feathered tricorn, tiny green/red parrot on shoulder, beaded beard, scar, smoking flintlock
  - Corsair: shadowed wide hat, one glowing cyan eye, wind-swept tattered scarf, glowing cursed compass
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
CHAR_DIR = ROOT / "assets" / "characters"
FX_DIR = ROOT / "assets" / "effects"
CHAR_DIR.mkdir(parents=True, exist_ok=True)
FX_DIR.mkdir(parents=True, exist_ok=True)


def px(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), c)


def box(d, x1, y1, x2, y2, c):
    d.rectangle([x1, y1, x2, y2], fill=c)


def outline(img, color=(12, 16, 26, 255)):
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                        dst[x, y] = color
                        break
    return out


SKIN_HI = (248, 212, 180, 255)
SKIN = (228, 178, 140, 255)
SKIN_SH = (188, 134, 98, 255)
CHEEK = (232, 142, 136, 255)
EYE = (18, 20, 28, 255)
WHITE = (246, 244, 236, 255)
WHITE_SH = (196, 200, 210, 255)
GOLD_DK = (154, 104, 24, 255)
GOLD = (226, 174, 58, 255)
GOLD_HI = (252, 224, 128, 255)
GOLD_SP = (255, 248, 210, 255)


def make_admiral_v2():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    navy_dk = (14, 28, 54, 255)
    navy = (24, 50, 92, 255)
    navy_hi = (48, 86, 142, 255)
    red_dk = (130, 28, 34, 255)
    red = (196, 46, 52, 255)
    red_hi = (236, 86, 82, 255)
    beard_dk = (156, 160, 170, 255)
    beard = (214, 216, 224, 255)
    beard_hi = (244, 244, 248, 255)
    glass = (168, 228, 246, 255)

    # Sweeping crimson & white plume feather on top-right
    box(d, 28, 2, 36, 6, WHITE)
    box(d, 33, 3, 39, 8, WHITE_SH)
    box(d, 30, 4, 38, 9, red)
    box(d, 32, 3, 36, 6, red_hi)
    box(d, 37, 7, 41, 11, red_dk)

    # Grand bicorne hat
    box(d, 6, 12, 41, 17, navy_dk)
    box(d, 9, 9, 38, 13, navy)
    box(d, 14, 6, 33, 9, navy_hi)
    box(d, 7, 15, 40, 16, GOLD)
    box(d, 9, 15, 38, 15, GOLD_HI)
    box(d, 21, 8, 26, 13, GOLD_DK)
    box(d, 22, 9, 25, 12, GOLD_HI)
    px(img, 23, 9, GOLD_SP)

    # Stern head
    box(d, 15, 17, 32, 30, SKIN)
    box(d, 15, 17, 32, 19, SKIN_SH)
    box(d, 18, 20, 29, 22, SKIN_HI)
    # Bushy silver brows
    box(d, 17, 20, 21, 21, beard_hi)
    box(d, 26, 20, 30, 21, beard_hi)
    # Left fierce eye
    box(d, 18, 22, 20, 24, EYE)
    px(img, 18, 22, WHITE)
    # Right golden MONOCLE + chain
    box(d, 25, 21, 31, 26, GOLD_HI)
    box(d, 26, 22, 30, 25, glass)
    box(d, 27, 22, 28, 24, EYE)
    px(img, 29, 22, WHITE)
    for cy in range(26, 35, 2):
        px(img, 32, cy, GOLD)
        px(img, 31, cy + 1, GOLD_DK)

    # Handlebar silver mustache & royal beard
    box(d, 13, 26, 34, 28, beard_hi)
    box(d, 12, 25, 14, 27, beard)  # curled left tip
    box(d, 33, 25, 35, 27, beard)  # curled right tip
    box(d, 17, 28, 30, 32, beard)
    box(d, 19, 32, 28, 34, beard_dk)

    # Navy dress coat + scarlet diagonal sash + fringed epaulets
    box(d, 7, 33, 40, 45, navy)
    box(d, 7, 33, 12, 45, navy_dk)
    box(d, 35, 33, 40, 45, navy_dk)
    box(d, 18, 33, 29, 45, WHITE)
    # Scarlet sash
    for i in range(13):
        box(d, 16 + i, 33 + i, 19 + i, 34 + i, red)
        px(img, 17 + i, 33 + i, red_hi)
    # Gold lapel buttons
    for y in (36, 40, 43):
        px(img, 16, y, GOLD_HI)
        px(img, 31, y, GOLD_HI)
    # Huge fringed epaulets
    for x0 in (5, 34):
        box(d, x0, 31, x0 + 8, 34, GOLD)
        box(d, x0 + 1, 31, x0 + 7, 32, GOLD_HI)
        for fx in range(x0, x0 + 9, 2):
            px(img, fx, 35, GOLD_DK)
    # Golden anchor baton held on left hand
    box(d, 9, 26, 11, 39, GOLD_DK)
    box(d, 10, 26, 10, 39, GOLD_HI)
    box(d, 7, 25, 13, 27, GOLD)
    px(img, 10, 23, GOLD_SP)
    box(d, 8, 37, 12, 39, SKIN)

    return outline(img)


def make_officer_v2():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    teal_dk = (12, 48, 56, 255)
    teal = (22, 86, 94, 255)
    teal_hi = (52, 138, 146, 255)
    navy_dk = (12, 24, 48, 255)
    navy = (22, 44, 82, 255)
    red = (196, 46, 52, 255)
    red_hi = (238, 86, 82, 255)
    hair_dk = (22, 32, 54, 255)
    hair = (44, 64, 102, 255)
    steel_dk = (124, 140, 162, 255)
    steel = (192, 208, 226, 255)
    steel_hi = (248, 252, 255, 255)

    # Tall regal peaked naval officer cap with golden laurel emblem
    box(d, 10, 8, 37, 13, WHITE)
    box(d, 12, 5, 35, 8, WHITE)
    box(d, 15, 4, 32, 5, WHITE)
    box(d, 10, 12, 37, 14, WHITE_SH)
    box(d, 11, 14, 36, 16, navy_dk)
    box(d, 12, 15, 35, 15, GOLD)          # gold cap band
    box(d, 12, 16, 35, 18, (8, 14, 24, 255))  # glossy visor
    box(d, 16, 16, 31, 16, (88, 120, 160, 255))
    # Winged golden crest
    box(d, 18, 7, 29, 11, GOLD_DK)
    box(d, 19, 8, 28, 10, GOLD)
    box(d, 21, 6, 26, 12, GOLD_HI)
    px(img, 23, 8, GOLD_SP)
    px(img, 24, 8, GOLD_SP)

    # Swept noble dark-blue hair framing the face
    box(d, 12, 17, 16, 26, hair_dk)
    box(d, 31, 17, 35, 25, hair_dk)
    box(d, 13, 18, 21, 21, hair)
    # Sharp expressive face + determined noble brow + smirk
    box(d, 15, 18, 32, 30, SKIN)
    box(d, 15, 18, 32, 19, SKIN_SH)
    box(d, 18, 22, 29, 26, SKIN_HI)
    box(d, 17, 21, 21, 22, hair_dk)
    box(d, 26, 21, 30, 22, hair_dk)
    box(d, 18, 23, 21, 25, EYE)
    box(d, 26, 23, 29, 25, EYE)
    px(img, 19, 23, WHITE)
    px(img, 27, 23, WHITE)
    # Confident smirk
    box(d, 21, 27, 26, 27, SKIN_SH)
    px(img, 27, 26, SKIN_SH)
    box(d, 16, 26, 17, 26, CHEEK)
    box(d, 30, 26, 31, 26, CHEEK)

    # High crimson-trimmed upturned naval collar
    box(d, 14, 29, 33, 34, navy)
    box(d, 14, 29, 33, 30, GOLD_HI)
    box(d, 16, 31, 31, 33, red)
    box(d, 17, 31, 30, 31, red_hi)
    box(d, 21, 31, 26, 35, WHITE)
    box(d, 23, 31, 24, 38, GOLD_HI)

    # Elite double-breasted Prussian-teal & navy officer coat
    box(d, 8, 32, 39, 45, teal)
    box(d, 8, 32, 13, 45, teal_dk)
    box(d, 34, 32, 39, 45, teal_dk)
    box(d, 18, 33, 29, 45, navy)
    box(d, 19, 33, 28, 45, teal_hi)
    # Heavy golden aiguillette (braided officer cord across chest)
    for i in range(9):
        px(img, 15 + i, 33 + (i // 2), GOLD_HI)
        px(img, 15 + i, 35 + (i // 2), GOLD_DK)
    box(d, 23, 38, 25, 42, GOLD_HI)  # hanging golden tassels
    px(img, 24, 42, GOLD_SP)
    # Double-breasted gleaming buttons
    for y in (36, 40, 43):
        px(img, 17, y, GOLD_HI)
        px(img, 30, y, GOLD_HI)
    # Triple medal rack on left chest
    box(d, 13, 37, 15, 39, red_hi)
    box(d, 15, 37, 16, 39, WHITE)
    box(d, 16, 37, 17, 39, GOLD_HI)
    # Bold fringed gold shoulder boards
    for x0 in (6, 34):
        box(d, x0, 31, x0 + 7, 34, GOLD_DK)
        box(d, x0 + 1, 31, x0 + 6, 33, GOLD)
        box(d, x0 + 1, 31, x0 + 6, 31, GOLD_HI)
        for fx in range(x0, x0 + 8, 2):
            px(img, fx, 34, GOLD_SP)

    # Drawn gleaming steel naval sabre with golden basket hilt!
    for i in range(18):
        bx = 41 - (i // 5)
        by = 12 + i
        px(img, bx, by, steel_hi)
        px(img, bx + 1, by, steel)
        px(img, bx - 1, by, steel_dk)
    # Bright glint spark on blade tip
    px(img, 42, 11, steel_hi)
    px(img, 41, 10, GOLD_SP)
    # Golden basket hilt + gloved hand
    box(d, 35, 29, 43, 32, GOLD_DK)
    box(d, 36, 30, 42, 31, GOLD_HI)
    box(d, 37, 32, 41, 35, WHITE)  # crisp white officer glove

    return outline(img)


def make_pirate_v2():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    blk_dk = (16, 14, 20, 255)
    blk = (34, 30, 42, 255)
    blk_hi = (68, 60, 78, 255)
    red_dk = (122, 24, 28, 255)
    red = (196, 44, 44, 255)
    red_hi = (238, 84, 76, 255)
    hair_dk = (28, 20, 18, 255)
    hair = (52, 36, 28, 255)
    parrot_g = (52, 198, 92, 255)
    parrot_gh = (118, 236, 134, 255)
    steel = (176, 190, 206, 255)
    steel_hi = (234, 240, 246, 255)
    smoke = (210, 214, 224, 255)

    # Scarlet macaw feather bursting out of hat
    box(d, 32, 2, 38, 10, red)
    box(d, 34, 3, 39, 8, red_hi)
    box(d, 36, 4, 40, 6, GOLD_HI)

    # Huge asymmetrical battered tricorn hat
    box(d, 4, 11, 43, 16, blk_dk)
    box(d, 8, 7, 39, 12, blk)
    box(d, 15, 5, 32, 8, blk_hi)
    # Bright skull & crossbones emblem
    box(d, 21, 7, 26, 11, WHITE)
    px(img, 22, 9, blk_dk)
    px(img, 25, 9, blk_dk)
    box(d, 22, 11, 25, 12, WHITE)

    # Crimson bandana with knotted tails
    box(d, 14, 16, 33, 19, red)
    box(d, 16, 16, 31, 17, red_hi)
    box(d, 33, 17, 38, 22, red_dk)

    # Face + eyepatch + scar + gold earring + wicked grin
    box(d, 15, 19, 32, 31, SKIN)
    box(d, 15, 19, 32, 21, SKIN_SH)
    # Eyepatch
    box(d, 14, 20, 33, 21, blk_dk)
    box(d, 17, 21, 22, 25, blk_dk)
    px(img, 18, 22, blk_hi)
    # Gleaming eye + vertical cheek scar
    box(d, 26, 22, 29, 25, WHITE)
    box(d, 27, 22, 29, 25, blk_dk)
    px(img, 27, 22, WHITE)
    box(d, 28, 25, 29, 28, (186, 86, 78, 255))
    # Braided black beard with gold beads
    box(d, 14, 27, 33, 33, hair_dk)
    box(d, 16, 28, 31, 31, hair)
    box(d, 19, 33, 28, 36, hair_dk)
    box(d, 20, 34, 21, 35, GOLD_HI)  # beard bead 1
    box(d, 26, 34, 27, 35, GOLD_HI)  # beard bead 2
    box(d, 21, 29, 26, 30, WHITE)    # toothy grin
    # Big gold hoop earring
    box(d, 13, 24, 14, 28, GOLD)
    px(img, 13, 25, GOLD_SP)

    # Crimson pirate coat + leather crossbelt
    box(d, 7, 32, 40, 45, red_dk)
    box(d, 11, 32, 36, 45, red)
    box(d, 19, 32, 28, 45, WHITE)
    box(d, 8, 40, 39, 43, blk_dk)
    box(d, 21, 40, 26, 43, GOLD_HI)

    # TINY PARROT perched on left shoulder!
    box(d, 5, 22, 11, 28, parrot_g)
    box(d, 6, 22, 10, 24, parrot_gh)
    box(d, 4, 24, 6, 25, GOLD_HI)  # beak
    px(img, 7, 23, blk_dk)         # eye
    box(d, 8, 27, 12, 31, red_hi)  # tail feather

    # Smoking flintlock pistol raised on right
    box(d, 36, 33, 39, 36, SKIN)
    box(d, 37, 26, 41, 34, steel)
    px(img, 38, 26, steel_hi)
    box(d, 36, 31, 42, 33, GOLD_DK)
    # Smoke puff
    box(d, 39, 21, 42, 24, smoke)
    px(img, 42, 19, WHITE)

    return outline(img)


def make_corsair_v2():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pur_dk = (44, 24, 70, 255)
    pur = (94, 52, 138, 255)
    pur_hi = (154, 98, 208, 255)
    slt_dk = (20, 24, 34, 255)
    slt = (42, 50, 68, 255)
    cyan_dk = (22, 128, 142, 255)
    cyan = (72, 222, 232, 255)
    cyan_hi = (196, 252, 255, 255)

    # Wide shadowy hat casting darkness over face
    box(d, 6, 12, 41, 16, slt_dk)
    box(d, 10, 7, 37, 13, pur_dk)
    box(d, 15, 5, 32, 8, pur)
    box(d, 11, 13, 36, 14, GOLD_DK)
    box(d, 18, 13, 29, 13, GOLD_HI)

    # Shadowed face + ONE piercing glowing cyan eye!
    box(d, 16, 16, 31, 25, (32, 28, 42, 255))  # deep hat shadow
    box(d, 17, 20, 22, 23, slt_dk)             # hidden eye side
    # Piercing glowing cyan right eye
    box(d, 25, 20, 30, 22, cyan_dk)
    box(d, 26, 20, 29, 21, cyan)
    px(img, 27, 20, cyan_hi)
    # Tiny cyan spark glint beside eye
    px(img, 32, 19, cyan)

    # High popped collar & wind-swept tattered purple scarf
    box(d, 11, 24, 36, 33, pur_dk)
    box(d, 14, 25, 33, 31, pur)
    box(d, 16, 27, 31, 28, pur_hi)
    # Wind-swept scarf tails flying left
    box(d, 4, 26, 12, 30, pur)
    box(d, 2, 28, 7, 32, pur_hi)
    px(img, 1, 31, pur_dk)

    # Mysterious cloak + leather bandolier
    box(d, 7, 32, 40, 45, slt_dk)
    box(d, 10, 32, 37, 45, slt)
    box(d, 13, 32, 34, 37, pur_dk)
    for i in range(13):
        box(d, 14 + i, 33 + i, 16 + i, 34 + i, GOLD_DK)
        px(img, 15 + i, 33 + i, GOLD)

    # Holding glowing cursed compass on right
    box(d, 31, 28, 41, 38, GOLD_DK)
    box(d, 32, 29, 40, 37, GOLD_HI)
    box(d, 33, 30, 39, 36, cyan_dk)
    box(d, 34, 31, 38, 35, cyan)
    px(img, 36, 32, cyan_hi)
    px(img, 36, 26, cyan_hi)  # floating magic spark

    return outline(img)


def load_font(size, bold=False):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def render_panel(admiral, officer, pirate, corsair):
    W, H = 980, 360
    panel = Image.new("RGBA", (W, H), (7, 16, 28, 255))
    d = ImageDraw.Draw(panel)
    d.rounded_rectangle([8, 8, W - 9, H - 9], radius=16, fill=(10, 22, 38, 255), outline=(228, 180, 75, 220), width=3)

    cards = [
        {
            "title": "Hải Quân",
            "title_color": (242, 194, 78, 255),
            "border": (236, 188, 76, 255),
            "tint": (24, 36, 52, 255),
            "goal": "Đánh chìm hết Hải Tặc\nvà Đánh Thuê",
            "sprites": [admiral, officer],
        },
        {
            "title": "Hải Tặc",
            "title_color": (240, 96, 86, 255),
            "border": (224, 78, 74, 255),
            "tint": (40, 22, 34, 255),
            "goal": "Đánh chìm tàu của\nĐô Đốc",
            "sprites": [pirate],
        },
        {
            "title": "Đánh Thuê",
            "title_color": (182, 132, 238, 255),
            "border": (152, 98, 212, 255),
            "tint": (30, 22, 48, 255),
            "goal": "Là chiến hạm cuối cùng\ncòn lại",
            "sprites": [corsair],
        },
    ]

    pad, gap = 24, 18
    cw = (W - pad * 2 - gap * 2) // 3
    ch = H - pad * 2
    font_title = load_font(28, bold=True)
    font_body = load_font(20, bold=True)

    for i, c in enumerate(cards):
        x1 = pad + i * (cw + gap)
        y1 = pad
        x2, y2 = x1 + cw, y1 + ch
        d.rounded_rectangle([x1, y1, x2, y2], radius=14, fill=c["tint"], outline=c["border"], width=2)

        scale = 3
        sw = 48 * scale
        cx = (x1 + x2) // 2
        if len(c["sprites"]) == 2:
            # Overlap slightly tighter so both 48x48 heroes look dynamic side-by-side
            panel.alpha_composite(c["sprites"][0].resize((sw, sw), Image.NEAREST), (cx - sw + 10, y1 + 18))
            panel.alpha_composite(c["sprites"][1].resize((sw, sw), Image.NEAREST), (cx - 10, y1 + 18))
        else:
            panel.alpha_composite(c["sprites"][0].resize((sw, sw), Image.NEAREST), (cx - sw // 2, y1 + 18))

        tw = d.textlength(c["title"], font=font_title)
        d.text((cx - tw / 2, y1 + 170), c["title"], font=font_title, fill=c["title_color"])
        for li, line in enumerate(c["goal"].split("\n")):
            lw = d.textlength(line, font=font_body)
            d.text((cx - lw / 2, y1 + 216 + li * 28), line, font=font_body, fill=(244, 238, 224, 255))

    return panel


def main():
    a, o, p, c = make_admiral_v2(), make_officer_v2(), make_pirate_v2(), make_corsair_v2()
    for name, img in (
        ("iconic_admiral_48.png", a),
        ("iconic_officer_48.png", o),
        ("iconic_pirate_48.png", p),
        ("iconic_corsair_48.png", c),
    ):
        img.save(CHAR_DIR / name)
        print(f"Saved {CHAR_DIR / name}")

    panel = render_panel(a, o, p, c)
    panel.save(FX_DIR / "loan_bien_factions_v2.png")
    print(f"Saved {FX_DIR / 'loan_bien_factions_v2.png'}")

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        panel.save(extra)


if __name__ == "__main__":
    main()
