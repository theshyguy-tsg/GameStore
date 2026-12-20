"""
Creates large, bold, frameless 64x64 pixel-art MASCOT brand logos (scaled cleanly to 768x768)
for the LOẠN BIỂN Game Hub platform — combining:
  - Playful, iconic floating mascot silhouette (NO square box!)
  - Ocean & Pirate/Navy identity (tricorn hat, golden anchor, sea wave crest)
  - Card-game & Hidden-role bluffing identity (hand holding fanned playing cards in front of face!)
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BRAND_DIR = ROOT.parent / "docs" / "brand"
FX_DIR = ROOT / "assets" / "effects"
BRAND_DIR.mkdir(parents=True, exist_ok=True)
FX_DIR.mkdir(parents=True, exist_ok=True)

OUTLINE = (10, 12, 18, 255)
NAVY_DK = (16, 28, 52, 255)
NAVY = (28, 52, 92, 255)
NAVY_HI = (54, 92, 148, 255)
GOLD_DK = (164, 114, 28, 255)
GOLD = (232, 182, 66, 255)
GOLD_HI = (254, 228, 138, 255)
RED_DK = (138, 28, 36, 255)
RED = (208, 54, 56, 255)
RED_HI = (246, 98, 92, 255)
WHITE = (248, 245, 236, 255)
WHITE_SH = (202, 208, 218, 255)
SKIN_DK = (196, 146, 112, 255)
SKIN = (236, 192, 156, 255)
SKIN_HI = (250, 220, 192, 255)
TEAL_DK = (22, 116, 112, 255)
TEAL = (48, 178, 168, 255)
TEAL_HI = (134, 236, 226, 255)
CYAN = (72, 224, 238, 255)
CYAN_HI = (204, 254, 255, 255)
BLK = (26, 24, 34, 255)
BLK_HI = (62, 58, 74, 255)


def px(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), c)


def box(d, x1, y1, x2, y2, c):
    d.rectangle([x1, y1, x2, y2], fill=c)


def thick_outline(img, color=OUTLINE):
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


def make_mascot_bluff_captain():
    """
    Mascot 1: Bold Tricorn Captain peeking above 2 fanned playing cards held in hand!
    - Sweeping crimson plume + navy-gold tricorn hat
    - Mysterious smooth shadowed mask/face peeking with 1 sharp glowing cyan/gold eye
    - Hand holding 2 crisp fanned cards (Heart/Red card & Anchor/Gold card)
    - Stylized teal pixel ocean wave splash at base
    """
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Crimson sweeping feather plume at top-left (giving iconic asymmetric silhouette like Đấu Trí!)
    box(d, 10, 6, 20, 12, RED)
    box(d, 12, 5, 19, 8, RED_HI)
    box(d, 7, 10, 14, 16, RED_DK)
    box(d, 6, 15, 10, 20, RED)
    box(d, 5, 19, 8, 22, WHITE)  # crisp bright tip

    # Big bold Tricorn Captain Hat
    box(d, 14, 10, 48, 17, NAVY)
    box(d, 18, 7, 44, 11, NAVY_HI)
    box(d, 22, 6, 40, 7, NAVY_HI)
    # Turned-up angled brim
    box(d, 9, 15, 54, 21, NAVY_DK)
    box(d, 11, 17, 52, 20, NAVY)
    # Thick gleaming gold trim band
    box(d, 11, 19, 52, 21, GOLD)
    box(d, 13, 19, 50, 19, GOLD_HI)
    # Center golden anchor badge
    box(d, 29, 11, 34, 17, GOLD_DK)
    box(d, 30, 12, 33, 16, GOLD_HI)
    px(img, 31, 12, WHITE)
    px(img, 32, 16, GOLD_DK)

    # Sleek mystery face / smooth white-silver mask (bluffing vibe!)
    box(d, 19, 22, 44, 38, WHITE_SH)
    box(d, 22, 22, 43, 35, WHITE)
    box(d, 19, 22, 44, 24, (148, 156, 172, 255))  # hat brim shadow
    # One piercing mischievous cyan eye peeking right over the card!
    box(d, 34, 25, 40, 28, BLK)
    box(d, 35, 25, 39, 27, CYAN)
    px(img, 36, 25, CYAN_HI)
    # Left eyebrow / smirked mysterious side (partially shadowed)
    box(d, 23, 25, 29, 27, BLK_HI)
    box(d, 24, 26, 28, 27, BLK)

    # FANNED PLAYING CARD #1 (Back Crimson Card tilted left)
    box(d, 14, 29, 29, 49, RED_DK)
    box(d, 15, 30, 28, 48, RED)
    box(d, 16, 31, 27, 47, WHITE)
    box(d, 17, 32, 26, 46, RED)
    box(d, 18, 33, 25, 45, RED_HI)
    # Tiny crisp diamond/spade emblem
    box(d, 20, 37, 23, 40, GOLD_HI)
    px(img, 21, 36, WHITE)
    px(img, 22, 41, WHITE)

    # FANNED PLAYING CARD #2 (Front White/Gold Ace-of-Sea Card!)
    box(d, 26, 29, 44, 51, GOLD_DK)
    box(d, 27, 30, 43, 50, GOLD)
    box(d, 28, 31, 42, 49, WHITE)
    # Corner red heart/compass rank
    px(img, 30, 33, RED)
    px(img, 31, 33, RED)
    box(d, 30, 34, 31, 35, RED)
    # Big crisp teal/navy anchor icon on front card
    box(d, 34, 36, 36, 44, NAVY)
    box(d, 32, 38, 38, 39, NAVY)
    box(d, 31, 43, 39, 45, TEAL_DK)
    box(d, 32, 44, 38, 45, TEAL)
    px(img, 35, 35, GOLD)

    # Expressive hand gripping bottom of fanned cards (big bold mascot fingers like Đấu Trí!)
    box(d, 11, 37, 17, 54, SKIN)
    box(d, 11, 37, 13, 54, SKIN_DK)
    box(d, 15, 34, 19, 43, SKIN_HI)  # raised index finger touching card edge!
    box(d, 14, 42, 23, 45, SKIN_HI)  # curled middle finger
    box(d, 14, 46, 22, 49, SKIN)     # ring finger
    box(d, 14, 50, 20, 53, SKIN_DK)  # pinky
    # Dark cuff sleeve
    box(d, 9, 51, 21, 56, NAVY_DK)
    box(d, 10, 51, 20, 52, GOLD)

    # Crisp stylized ocean wave splash curling underneath!
    for x in range(8, 56):
        wy = 55 + (0 if (x // 5) % 2 == 0 else -1)
        box(d, x, wy, x, 58, TEAL)
        px(img, x, wy, TEAL_HI)
    box(d, 12, 58, 51, 60, TEAL_DK)
    # Tiny bright sea-foam sparkles
    px(img, 6, 53, WHITE)
    px(img, 56, 51, WHITE)
    px(img, 50, 23, GOLD_HI)
    px(img, 52, 22, WHITE)

    return thick_outline(img)


def make_mascot_ace_skull():
    """
    Mascot 2: Bold Golden-Crown Sea-Skull behind 2 fanned cards on ocean wave!
    """
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Flaming crimson & gold pirate bandana top
    box(d, 16, 8, 47, 18, RED)
    box(d, 18, 7, 45, 11, RED_HI)
    box(d, 13, 14, 50, 19, GOLD)
    box(d, 15, 14, 48, 15, GOLD_HI)
    # Knotted scarf tails
    box(d, 48, 13, 55, 18, RED_DK)
    box(d, 52, 17, 57, 23, RED)

    # Bold white pirate skull
    box(d, 20, 18, 43, 35, WHITE)
    box(d, 20, 18, 23, 34, WHITE_SH)
    box(d, 24, 34, 39, 39, WHITE)
    # Mischievous dark eye sockets with gleaming teal/gold spark
    box(d, 23, 23, 29, 29, BLK)
    box(d, 34, 23, 40, 29, BLK)
    box(d, 26, 25, 28, 27, CYAN)
    px(img, 27, 25, CYAN_HI)
    box(d, 35, 25, 37, 27, GOLD_HI)
    # Nose & grin
    box(d, 30, 30, 33, 33, BLK)
    box(d, 26, 35, 37, 36, BLK)
    for tx in (27, 30, 33, 36):
        box(d, tx, 35, tx + 1, 36, WHITE)

    # Crossed golden cards fanned symmetrically underneath
    box(d, 12, 36, 30, 54, RED_DK)
    box(d, 13, 37, 29, 53, WHITE)
    box(d, 15, 39, 27, 51, RED)
    box(d, 19, 43, 23, 47, GOLD_HI)

    box(d, 33, 36, 51, 54, GOLD_DK)
    box(d, 34, 37, 50, 53, WHITE)
    box(d, 36, 39, 48, 51, NAVY)
    box(d, 40, 42, 44, 48, TEAL_HI)

    # Ocean wave crest cradling base
    for x in range(8, 56):
        wy = 54 + (0 if (x // 4) % 2 == 0 else -1)
        box(d, x, wy, x, 58, TEAL)
        px(img, x, wy, TEAL_HI)
    box(d, 12, 58, 51, 60, TEAL_DK)
    px(img, 10, 24, GOLD_HI)
    px(img, 54, 30, WHITE)

    return thick_outline(img)


def load_font(size, bold=True):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def render_showcase(m1, m2):
    W, H = 1280, 680
    sheet = Image.new("RGBA", (W, H), (10, 16, 26, 255))
    d = ImageDraw.Draw(sheet)

    tf = load_font(36, True)
    sf = load_font(18, False)
    lf = load_font(24, True)
    df = load_font(17, False)

    t = "LOẠN BIỂN — Logo Mascot Pixel Khổ Lớn (Biển Cả + Chơi Bài)"
    d.text(((W - d.textlength(t, font=tf)) / 2, 26), t, font=tf, fill=GOLD_HI)
    s = "Không đóng khung vuông • Nổi bật trên thanh trái Sảnh, màn hình Đăng nhập & Icon App Store / Play"
    d.text(((W - d.textlength(s, font=sf)) / 2, 74), s, font=sf, fill=(160, 180, 206, 255))

    items = [
        (m1, "Mascot 1: Thuyền Trưởng Đấu Trí", "Tay cầm 2 lá bài xòe + mắt cyan lấp ló + sóng biển"),
        (m2, "Mascot 2: Đầu Lâu Át Biển", "Khăn đỏ vàng + 2 lá bài chéo + ngọn sóng ngọc"),
    ]
    cw = 420
    gap = 90
    sx = (W - (cw * 2 + gap)) // 2

    for i, (img, label, desc) in enumerate(items):
        x = sx + i * (cw + gap)
        y = 128
        # Subtle starry glow behind floating mascot (NO hard frame)
        d.ellipse([x + 30, y + 30, x + cw - 30, y + cw - 30], fill=(18, 38, 62, 255))
        sheet.alpha_composite(img.resize((cw, cw), Image.NEAREST), (x, y))
        lw = d.textlength(label, font=lf)
        d.text((x + (cw - lw) / 2, y + cw + 14), label, font=lf, fill=WHITE)
        dw = d.textlength(desc, font=df)
        d.text((x + (cw - dw) / 2, y + cw + 46), desc, font=df, fill=(162, 182, 206, 255))

    return sheet


def main():
    m1 = make_mascot_bluff_captain()
    m2 = make_mascot_ace_skull()

    # Save 64x64 crisp originals + 768x768 large versions
    for name, img in (
        ("mascot_bluff_captain_64.png", m1),
        ("mascot_ace_skull_64.png", m2),
    ):
        img.save(BRAND_DIR / name)
        img.save(FX_DIR / name)
    m1.resize((768, 768), Image.NEAREST).save(BRAND_DIR / "mascot_bluff_captain_768.png")
    m2.resize((768, 768), Image.NEAREST).save(BRAND_DIR / "mascot_ace_skull_768.png")

    sheet = render_showcase(m1, m2)
    sheet.save(BRAND_DIR / "loan_bien_mascot_logos.png")
    sheet.save(FX_DIR / "loan_bien_mascot_logos.png")
    print("Saved mascot logos & showcase!")

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(extra)


if __name__ == "__main__":
    main()
