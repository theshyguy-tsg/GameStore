"""
Creates a brand-new 3-faction showcase panel for LOẠN BIỂN inspired by the clean
3-card layout (Hải Quân | Hải Tặc | Đánh Thuê), using warm, charming 32x32 chibi
pixel busts with soft 3-tone shading and tiny signature props.
Outputs:
  - Individual 32x32 sprites in studio/assets/characters/chibi_*.png
  - Full rendered panel in studio/assets/effects/loan_bien_factions_panel.png
  - Also copies preview to artifact directory if passed via CLI arg.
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


def r(d, x1, y1, x2, y2, c):
    d.rectangle([x1, y1, x2, y2], fill=c)


def light_outline(img, c=(18, 22, 32, 255)):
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
                        dst[x, y] = c
                        break
    return out


# Palette tuned for warm charming chibi pixel art
SKIN_HI = (248, 212, 180, 255)
SKIN = (232, 184, 146, 255)
SKIN_SH = (198, 144, 110, 255)
CHEEK = (236, 152, 144, 255)
EYE = (28, 24, 26, 255)
WHITE = (245, 242, 232, 255)


def make_chibi_admiral():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    navy_dk = (18, 36, 66, 255)
    navy = (30, 58, 102, 255)
    navy_hi = (52, 88, 140, 255)
    gold_dk = (170, 118, 30, 255)
    gold = (232, 182, 68, 255)
    gold_hi = (252, 226, 134, 255)
    beard_dk = (168, 168, 176, 255)
    beard = (224, 224, 230, 255)

    # Bicorne admiral hat
    r(d, 5, 7, 26, 11, navy)
    r(d, 8, 5, 23, 7, navy_hi)
    r(d, 6, 10, 25, 11, gold)
    r(d, 14, 6, 17, 9, gold_hi)
    px(img, 15, 7, gold_dk)

    # Chibi head
    r(d, 9, 12, 22, 20, SKIN)
    r(d, 9, 12, 22, 13, SKIN_SH)
    r(d, 8, 15, 9, 17, SKIN_SH)
    r(d, 22, 15, 23, 17, SKIN)
    # Rosy cheeks
    r(d, 10, 17, 11, 17, CHEEK)
    r(d, 20, 17, 21, 17, CHEEK)
    # Stern brows & crisp eyes
    r(d, 11, 14, 13, 14, beard_dk)
    r(d, 18, 14, 20, 14, beard_dk)
    r(d, 12, 15, 12, 16, EYE)
    r(d, 19, 15, 19, 16, EYE)
    # Neat mustache & chin beard
    r(d, 12, 18, 19, 19, beard)
    r(d, 13, 20, 18, 21, beard_dk)
    r(d, 14, 18, 17, 18, SKIN_SH)

    # Navy coat + gold epaulets + anchor badge
    r(d, 6, 21, 25, 29, navy)
    r(d, 6, 21, 9, 29, navy_dk)
    r(d, 22, 21, 25, 29, navy_dk)
    r(d, 12, 21, 19, 29, WHITE)
    r(d, 14, 21, 17, 26, gold)
    r(d, 15, 22, 16, 25, gold_hi)
    # Epaulets
    r(d, 5, 20, 9, 22, gold)
    r(d, 22, 20, 26, 22, gold)
    r(d, 6, 20, 8, 20, gold_hi)
    r(d, 23, 20, 25, 20, gold_hi)
    # Holding spyglass prop on right hand
    r(d, 23, 25, 25, 27, SKIN)
    r(d, 24, 22, 26, 26, gold_dk)
    px(img, 25, 23, gold_hi)

    return light_outline(img)


def make_chibi_officer():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    teal_dk = (20, 72, 68, 255)
    teal = (36, 122, 112, 255)
    teal_hi = (68, 166, 152, 255)
    navy = (22, 42, 74, 255)
    gold = (232, 182, 68, 255)
    gold_hi = (252, 226, 134, 255)
    hair = (72, 52, 38, 255)

    # White naval peaked cap
    r(d, 9, 5, 22, 9, WHITE)
    r(d, 10, 4, 21, 5, WHITE)
    r(d, 9, 9, 22, 11, navy)
    r(d, 14, 6, 17, 8, gold)
    px(img, 15, 6, gold_hi)

    # Side hair & head
    r(d, 8, 11, 10, 17, hair)
    r(d, 21, 11, 23, 17, hair)
    r(d, 10, 11, 21, 20, SKIN)
    r(d, 10, 11, 21, 12, SKIN_SH)
    r(d, 11, 17, 12, 17, CHEEK)
    r(d, 19, 17, 20, 17, CHEEK)
    r(d, 12, 15, 13, 16, EYE)
    r(d, 18, 15, 19, 16, EYE)
    px(img, 12, 15, WHITE)
    px(img, 18, 15, WHITE)
    r(d, 14, 18, 17, 18, SKIN_SH)

    # Teal officer coat + scroll prop
    r(d, 6, 21, 25, 29, teal)
    r(d, 6, 21, 9, 29, teal_dk)
    r(d, 22, 21, 25, 29, teal_dk)
    r(d, 9, 21, 22, 22, teal_hi)
    r(d, 12, 21, 19, 26, WHITE)
    r(d, 14, 21, 17, 27, navy)
    r(d, 15, 22, 16, 23, gold_hi)
    # Holding white naval order scroll in front
    r(d, 13, 24, 18, 29, WHITE)
    r(d, 14, 25, 17, 25, (190, 180, 160, 255))
    r(d, 14, 27, 17, 27, (190, 180, 160, 255))

    return light_outline(img)


def make_chibi_pirate():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    blk_dk = (20, 18, 24, 255)
    blk = (40, 36, 46, 255)
    blk_hi = (72, 64, 78, 255)
    red_dk = (128, 28, 32, 255)
    red = (192, 48, 48, 255)
    red_hi = (232, 84, 76, 255)
    gold = (232, 182, 68, 255)
    steel = (176, 188, 202, 255)
    steel_hi = (230, 236, 244, 255)

    # Wide tricorn hat
    r(d, 4, 8, 27, 11, blk)
    r(d, 8, 5, 23, 8, blk_hi)
    r(d, 14, 6, 17, 8, WHITE)  # tiny skull
    px(img, 14, 7, blk_dk)
    px(img, 17, 7, blk_dk)

    # Red bandana
    r(d, 9, 11, 22, 13, red)
    r(d, 10, 11, 21, 12, red_hi)

    # Head + eyepatch + roguish smile + dark beard
    r(d, 9, 13, 22, 20, SKIN)
    r(d, 9, 13, 22, 14, SKIN_SH)
    # Eyepatch
    r(d, 9, 14, 22, 14, blk_dk)
    r(d, 11, 15, 14, 17, blk_dk)
    # Visible eye
    r(d, 18, 15, 19, 16, EYE)
    px(img, 18, 15, WHITE)
    # Scarf/beard mask
    r(d, 9, 18, 22, 21, blk_dk)
    r(d, 11, 19, 20, 20, blk)
    # Gold hoop earring
    px(img, 8, 17, gold)

    # Dark crimson pirate coat + belt
    r(d, 6, 21, 25, 29, red_dk)
    r(d, 9, 21, 22, 29, red)
    r(d, 13, 21, 18, 29, WHITE)
    r(d, 7, 26, 24, 28, blk_dk)
    r(d, 14, 26, 17, 28, gold)

    # Holding flintlock pistol / cutlass on right
    r(d, 23, 24, 25, 26, SKIN)
    r(d, 25, 18, 26, 24, steel)
    px(img, 26, 18, steel_hi)
    r(d, 24, 24, 27, 25, gold)

    return light_outline(img)


def make_chibi_corsair():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pur_dk = (56, 34, 86, 255)
    pur = (108, 66, 154, 255)
    pur_hi = (162, 112, 212, 255)
    slt_dk = (28, 34, 48, 255)
    gold_dk = (166, 116, 30, 255)
    gold = (232, 182, 68, 255)
    gold_hi = (252, 226, 134, 255)
    cyan = (96, 224, 232, 255)

    # Hooded tricorn purple hat
    r(d, 8, 5, 23, 9, slt_dk)
    r(d, 7, 9, 24, 11, pur)
    r(d, 9, 10, 22, 10, pur_hi)

    # Head with sly shadow
    r(d, 9, 11, 22, 20, SKIN)
    r(d, 9, 11, 22, 13, SKIN_SH)
    r(d, 10, 17, 11, 17, CHEEK)
    r(d, 20, 17, 21, 17, CHEEK)
    # Sharp teal eyes
    r(d, 11, 15, 13, 16, EYE)
    r(d, 18, 15, 20, 16, EYE)
    px(img, 12, 15, cyan)
    px(img, 19, 15, cyan)
    # Smirk
    r(d, 13, 18, 18, 19, SKIN_SH)

    # Purple cloak
    r(d, 5, 21, 26, 29, pur_dk)
    r(d, 7, 21, 24, 29, pur)
    r(d, 10, 21, 21, 23, pur_hi)
    # Collar + gold pendant
    r(d, 13, 21, 18, 25, gold_dk)
    r(d, 14, 22, 17, 24, gold)

    # Holding golden compass / fan-like chart on right
    r(d, 18, 21, 24, 27, gold_dk)
    r(d, 19, 22, 23, 26, gold_hi)
    r(d, 20, 23, 22, 25, cyan)
    px(img, 21, 24, WHITE)

    return light_outline(img)


def load_font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def draw_centered_text(d, cx, y, text, font, fill, max_width):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        test = (cur + " " + w).strip()
        if d.textlength(test, font=font) <= max_width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    line_h = font.size + 6
    for i, line in enumerate(lines):
        tw = d.textlength(line, font=font)
        d.text((cx - tw / 2, y + i * line_h), line, font=font, fill=fill)


def render_panel(admiral, officer, pirate, corsair):
    W, H = 960, 340
    bg_outer = (8, 18, 32, 255)
    card_bg = (14, 26, 44, 255)
    panel = Image.new("RGBA", (W, H), bg_outer)
    d = ImageDraw.Draw(panel)

    # Outer crisp brass border
    d.rounded_rectangle([8, 8, W - 9, H - 9], radius=16, fill=(10, 22, 38, 255), outline=(228, 180, 75, 220), width=3)

    cards = [
        {
            "title": "Hải Quân",
            "title_color": (236, 188, 76, 255),
            "border": (236, 188, 76, 255),
            "tint": (28, 36, 48, 255),
            "goal": "Đánh chìm hết Hải Tặc\nvà Đánh Thuê",
            "sprites": [admiral, officer],
        },
        {
            "title": "Hải Tặc",
            "title_color": (234, 94, 86, 255),
            "border": (224, 78, 74, 255),
            "tint": (38, 22, 32, 255),
            "goal": "Đánh chìm tàu của\nĐô Đốc",
            "sprites": [pirate],
        },
        {
            "title": "Đánh Thuê",
            "title_color": (176, 128, 232, 255),
            "border": (152, 98, 212, 255),
            "tint": (30, 22, 46, 255),
            "goal": "Là chiến hạm cuối cùng\ncòn lại",
            "sprites": [corsair],
        },
    ]

    pad = 26
    gap = 18
    cw = (W - pad * 2 - gap * 2) // 3
    ch = H - pad * 2

    font_title = load_font(28, bold=True)
    font_body = load_font(21, bold=True)

    for i, c in enumerate(cards):
        x1 = pad + i * (cw + gap)
        y1 = pad
        x2 = x1 + cw
        y2 = y1 + ch
        d.rounded_rectangle([x1, y1, x2, y2], radius=14, fill=c["tint"], outline=c["border"], width=2)

        # Paste crisp nearest-neighbor 3x scaled chibi pixel busts
        scale = 3
        sw, sh = 32 * scale, 32 * scale
        cx = (x1 + x2) // 2
        if len(c["sprites"]) == 2:
            gap_s = 12
            sx1 = cx - sw - gap_s // 2
            sx2 = cx + gap_s // 2
            panel.alpha_composite(c["sprites"][0].resize((sw, sh), Image.NEAREST), (sx1, y1 + 32))
            panel.alpha_composite(c["sprites"][1].resize((sw, sh), Image.NEAREST), (sx2, y1 + 32))
        else:
            panel.alpha_composite(c["sprites"][0].resize((sw, sh), Image.NEAREST), (cx - sw // 2, y1 + 32))

        # Title
        tw = d.textlength(c["title"], font=font_title)
        d.text((cx - tw / 2, y1 + 146), c["title"], font=font_title, fill=c["title_color"])

        # Goal lines
        for li, line in enumerate(c["goal"].split("\n")):
            lw = d.textlength(line, font=font_body)
            d.text((cx - lw / 2, y1 + 194 + li * 30), line, font=font_body, fill=(244, 238, 224, 255))

    return panel


def main():
    admiral = make_chibi_admiral()
    officer = make_chibi_officer()
    pirate = make_chibi_pirate()
    corsair = make_chibi_corsair()

    for name, img in (
        ("chibi_admiral_32.png", admiral),
        ("chibi_officer_32.png", officer),
        ("chibi_pirate_32.png", pirate),
        ("chibi_corsair_32.png", corsair),
    ):
        img.save(CHAR_DIR / name)
        print(f"Saved {CHAR_DIR / name}")

    panel = render_panel(admiral, officer, pirate, corsair)
    panel_path = FX_DIR / "loan_bien_factions_panel.png"
    panel.save(panel_path)
    print(f"Saved {panel_path}")

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        panel.save(extra)
        print(f"Copied to {extra}")


if __name__ == "__main__":
    main()
