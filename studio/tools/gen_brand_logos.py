"""
Generates 3 crisp, original brand logo concepts (512x512 App Icons + horizontal lockup sheet)
for the LOẠN BIỂN Game Hub platform (Web / App Store / Google Play):
  - Concept A: Golden Compass Wheel & Anchor (Classic Premium)
  - Concept B: Shield Crest with Crossed Swords & Star (Competitive / Esports)
  - Concept C: Crisp Pixel Maritime Crest (Modern Retro-Clean matching the Hub sprites)
"""
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BRAND_DIR = ROOT.parent / "docs" / "brand"
FX_DIR = ROOT / "assets" / "effects"
BRAND_DIR.mkdir(parents=True, exist_ok=True)
FX_DIR.mkdir(parents=True, exist_ok=True)

NAVY_DARK = (9, 20, 36, 255)
NAVY_MID = (18, 42, 72, 255)
NAVY_LIGHT = (34, 72, 118, 255)
GOLD_DK = (168, 118, 30, 255)
GOLD = (232, 184, 72, 255)
GOLD_HI = (254, 228, 140, 255)
TEAL = (46, 168, 154, 255)
CRIMSON = (214, 70, 70, 255)
WHITE = (246, 240, 226, 255)


def load_font(size, bold=True):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def rounded_bg(size=512, r=104):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([12, 12, size - 13, size - 13], radius=r, fill=NAVY_DARK, outline=GOLD, width=10)
    d.rounded_rectangle([30, 30, size - 31, size - 31], radius=r - 16, fill=NAVY_MID, outline=(232, 184, 72, 85), width=3)
    return img


def make_concept_a():
    """Concept A: Golden Ship-Wheel Compass & Anchor"""
    S = 512
    img = rounded_bg(S)
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, S // 2 - 8

    # Subtle glowing inner circle
    d.ellipse([cx - 150, cy - 150, cx + 150, cy + 150], fill=(14, 34, 60, 255), outline=(46, 168, 154, 150), width=5)

    # Ship wheel spokes (8)
    for i in range(8):
        ang = math.radians(i * 45)
        x1 = cx + math.cos(ang) * 116
        y1 = cy + math.sin(ang) * 116
        x2 = cx + math.cos(ang) * 188
        y2 = cy + math.sin(ang) * 188
        d.line([(x1, y1), (x2, y2)], fill=GOLD_DK, width=22)
        d.line([(x1, y1), (x2, y2)], fill=GOLD, width=14)
        # Round handle knobs
        kx = cx + math.cos(ang) * 190
        ky = cy + math.sin(ang) * 190
        d.ellipse([kx - 14, ky - 14, kx + 14, ky + 14], fill=GOLD_HI, outline=GOLD_DK, width=3)

    # Wheel outer ring
    d.ellipse([cx - 142, cy - 142, cx + 142, cy + 142], outline=GOLD_DK, width=28)
    d.ellipse([cx - 142, cy - 142, cx + 142, cy + 142], outline=GOLD, width=18)
    d.ellipse([cx - 142, cy - 142, cx + 142, cy + 142], outline=GOLD_HI, width=4)

    # Bold Anchor in center
    d.ellipse([cx - 26, cy - 108, cx + 26, cy - 56], outline=GOLD_HI, width=12)
    d.line([(cx, cy - 56), (cx, cy + 90)], fill=GOLD_HI, width=20)
    d.line([(cx - 58, cy - 28), (cx + 58, cy - 28)], fill=GOLD_HI, width=16)
    d.arc([cx - 88, cy - 4, cx + 88, cy + 106], start=10, end=170, fill=GOLD_HI, width=22)
    # Fluke arrow tips
    d.polygon([(cx - 98, cy + 28), (cx - 64, cy + 32), (cx - 82, cy + 72)], fill=GOLD_HI)
    d.polygon([(cx + 98, cy + 28), (cx + 64, cy + 32), (cx + 82, cy + 72)], fill=GOLD_HI)

    # Teal stylized wave bar across bottom
    wave_y = cy + 132
    d.arc([cx - 145, wave_y - 26, cx - 35, wave_y + 26], start=190, end=350, fill=TEAL, width=12)
    d.arc([cx - 55, wave_y - 26, cx + 55, wave_y + 26], start=190, end=350, fill=TEAL, width=12)
    d.arc([cx + 35, wave_y - 26, cx + 145, wave_y + 26], start=190, end=350, fill=TEAL, width=12)
    return img


def make_concept_b():
    """Concept B: Esports Crest Shield with Crossed Blades & North Star"""
    S = 512
    img = rounded_bg(S)
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, S // 2

    # Diagonal crossed swords behind shield
    d.line([(92, 92), (420, 420)], fill=(210, 224, 240, 255), width=26)
    d.line([(420, 92), (92, 420)], fill=(210, 224, 240, 255), width=26)
    d.line([(92, 92), (420, 420)], fill=WHITE, width=10)
    d.line([(420, 92), (92, 420)], fill=WHITE, width=10)
    # Gold hilts
    d.ellipse([72, 392, 124, 444], fill=GOLD_HI, outline=GOLD_DK, width=5)
    d.ellipse([388, 392, 440, 444], fill=GOLD_HI, outline=GOLD_DK, width=5)

    # Outer shield
    shield_outer = [(cx, 66), (398, 120), (376, 308), (cx, 444), (136, 308), (114, 120)]
    d.polygon(shield_outer, fill=GOLD, outline=GOLD_HI, width=6)

    # Inner shield split (Navy left vs Crimson right -> Navy vs Pirates!)
    shield_left = [(cx, 88), (136, 134), (154, 298), (cx, 418)]
    shield_right = [(cx, 88), (376, 134), (358, 298), (cx, 418)]
    d.polygon(shield_left, fill=NAVY_LIGHT)
    d.polygon(shield_right, fill=CRIMSON)
    d.line([(cx, 88), (cx, 418)], fill=GOLD_HI, width=8)

    # Bold 4-point Compass Star center
    star = [
        (cx, cy - 108), (cx + 28, cy - 28),
        (cx + 108, cy), (cx + 28, cy + 28),
        (cx, cy + 108), (cx - 28, cy + 28),
        (cx - 108, cy), (cx - 28, cy - 28),
    ]
    d.polygon(star, fill=GOLD_HI, outline=NAVY_DARK, width=6)
    d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=NAVY_DARK, outline=GOLD_HI, width=6)
    return img


def make_concept_c():
    """Concept C: Crisp 32x32 Pixel-Art Emblem scaled up to 512x512 (nearest-neighbor)"""
    p = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(p)
    # Rounded pixel frame
    d.rectangle([2, 1, 29, 30], fill=NAVY_DARK)
    d.rectangle([1, 2, 30, 29], fill=NAVY_DARK)
    d.rectangle([2, 2, 29, 29], fill=NAVY_MID)
    # Gold border pixels
    for x in range(3, 29):
        p.putpixel((x, 1), GOLD)
        p.putpixel((x, 30), GOLD)
    for y in range(3, 29):
        p.putpixel((1, y), GOLD)
        p.putpixel((30, y), GOLD)
    for cx, cy in ((2, 2), (29, 2), (2, 29), (29, 29)):
        p.putpixel((cx, cy), GOLD_HI)

    # Crimson pennant flag top-right
    d.rectangle([16, 6, 25, 11], fill=CRIMSON)
    d.rectangle([18, 7, 23, 8], fill=(242, 102, 96, 255))
    d.rectangle([15, 5, 16, 17], fill=GOLD_HI)

    # Crisp pixel boat hull (gold-trimmed dark oak + teal wave)
    d.rectangle([6, 17, 25, 19], fill=GOLD)
    d.rectangle([7, 19, 24, 21], fill=(104, 62, 32, 255))
    d.rectangle([9, 21, 22, 22], fill=(72, 42, 22, 255))
    # Big crisp white triangular sail
    for i in range(9):
        d.rectangle([15 - i // 2, 8 + i, 15, 8 + i], fill=WHITE)
        d.rectangle([17, 10 + i // 2, 22 - i // 3, 10 + i // 2], fill=(224, 230, 240, 255))
    # Teal pixel wave crest
    for x in range(4, 28):
        wy = 24 + (0 if (x // 3) % 2 == 0 else 1)
        d.rectangle([x, wy, x, 26], fill=TEAL)
        p.putpixel((x, wy), (122, 226, 214, 255))
    # Sparkle
    p.putpixel((7, 7), GOLD_HI)
    p.putpixel((24, 15), GOLD_HI)

    return p.resize((512, 512), Image.NEAREST)


def make_showcase(a, b, c):
    W, H = 1280, 560
    sheet = Image.new("RGBA", (W, H), (8, 16, 28, 255))
    d = ImageDraw.Draw(sheet)

    title_f = load_font(34, bold=True)
    sub_f = load_font(18, bold=False)
    label_f = load_font(22, bold=True)
    desc_f = load_font(16, bold=False)

    t = "LOẠN BIỂN — 3 Đề Xuất Logo Thương Hiệu"
    d.text(((W - d.textlength(t, font=title_f)) / 2, 28), t, font=title_f, fill=GOLD_HI)
    s = "Dùng chung cho Web Favicon • App Store (iOS) • Google Play (Android) • Thanh trái Sảnh Game"
    d.text(((W - d.textlength(s, font=sub_f)) / 2, 74), s, font=sub_f, fill=(160, 180, 206, 255))

    items = [
        (a, "Concept A: Bánh Lái & Mỏ Neo", "Sang trọng, cổ điển, chuẩn App Store"),
        (b, "Concept B: Khiên Hải Chiến", "Chia 2 phe Xanh/Đỏ, đậm chất đối kháng"),
        (c, "Concept C: Huy Hiệu Pixel 32×32", "Đồng bộ 100% nhân vật Pixel của Sảnh"),
    ]
    cw = 340
    gap = 56
    start_x = (W - (cw * 3 + gap * 2)) // 2

    for i, (img, label, desc) in enumerate(items):
        x = start_x + i * (cw + gap)
        y = 128
        sheet.alpha_composite(img.resize((cw, cw), Image.NEAREST if i == 2 else Image.LANCZOS), (x, y))
        lw = d.textlength(label, font=label_f)
        d.text((x + (cw - lw) / 2, y + cw + 18), label, font=label_f, fill=WHITE)
        dw = d.textlength(desc, font=desc_f)
        d.text((x + (cw - dw) / 2, y + cw + 48), desc, font=desc_f, fill=(154, 174, 200, 255))

    return sheet


def main():
    a = make_concept_a()
    b = make_concept_b()
    c = make_concept_c()

    for name, img in (
        ("logo_concept_a_wheel.png", a),
        ("logo_concept_b_shield.png", b),
        ("logo_concept_c_pixel.png", c),
    ):
        img.save(BRAND_DIR / name)
        img.save(FX_DIR / name)
        print(f"Saved {BRAND_DIR / name}")

    sheet = make_showcase(a, b, c)
    sheet_path = BRAND_DIR / "loan_bien_logo_concepts.png"
    sheet.save(sheet_path)
    sheet.save(FX_DIR / "loan_bien_logo_concepts.png")
    print(f"Saved {sheet_path}")

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(extra)


if __name__ == "__main__":
    main()
