"""
Generates 3 universal, frameless 64x64 pixel-art PLATFORM logos (768x768 exported)
for the entire Multi-Game Hub (covering Loạn Biển, Bài Thú, Mèo Nổ, Ma Sói, board & card games).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BRAND_DIR = ROOT.parent / "docs" / "brand"
FX_DIR = ROOT / "assets" / "effects"
BRAND_DIR.mkdir(parents=True, exist_ok=True)
FX_DIR.mkdir(parents=True, exist_ok=True)

OUT = (10, 12, 20, 255)
NAVY_DK = (18, 28, 50, 255)
NAVY = (32, 52, 90, 255)
NAVY_HI = (60, 96, 152, 255)
GOLD_DK = (166, 114, 28, 255)
GOLD = (232, 182, 68, 255)
GOLD_HI = (254, 230, 142, 255)
RED_DK = (138, 30, 38, 255)
RED = (214, 58, 60, 255)
RED_HI = (248, 106, 98, 255)
TEAL_DK = (22, 118, 112, 255)
TEAL = (48, 184, 174, 255)
TEAL_HI = (140, 240, 230, 255)
PUR_DK = (62, 34, 96, 255)
PUR = (118, 68, 172, 255)
PUR_HI = (176, 122, 230, 255)
WHITE = (248, 246, 238, 255)
WHITE_SH = (204, 210, 222, 255)
CYAN = (82, 228, 242, 255)
BLK = (26, 26, 36, 255)


def px(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), c)


def box(d, x1, y1, x2, y2, c):
    d.rectangle([x1, y1, x2, y2], fill=c)


def outline(img, color=OUT):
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


def make_dice_card_mascot():
    """Platform 1: Cheeky Golden-Crowned Dice Mascot with bright eyes & fanned cards!"""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Tilted tiny royal gold crown on top-left
    box(d, 15, 10, 32, 16, GOLD)
    box(d, 15, 7, 18, 11, GOLD_HI)
    box(d, 22, 5, 25, 11, GOLD_HI)
    box(d, 29, 7, 32, 11, GOLD_HI)
    box(d, 16, 14, 31, 16, GOLD_DK)
    px(img, 23, 12, RED_HI)

    # Bold rounded white/cream 3D dice head
    box(d, 15, 16, 48, 43, WHITE)
    box(d, 15, 16, 19, 43, WHITE_SH)
    box(d, 15, 39, 48, 43, WHITE_SH)
    # Right side shaded facet (gives 3D cube pop!)
    box(d, 44, 19, 50, 40, (176, 186, 204, 255))
    box(d, 46, 24, 48, 26, NAVY)
    box(d, 46, 33, 48, 35, NAVY)

    # Mischievous expressive eyes + playful wink!
    box(d, 22, 24, 27, 30, BLK)
    box(d, 23, 25, 25, 27, CYAN)
    px(img, 23, 25, WHITE)
    # Right eye winking chevron
    box(d, 34, 26, 39, 28, BLK)
    box(d, 35, 25, 38, 26, BLK)
    # Cheeky grin + tiny blush
    box(d, 29, 32, 34, 34, RED)
    box(d, 20, 31, 22, 32, RED_HI)
    box(d, 38, 31, 40, 32, RED_HI)

    # Fanned mini cards at bottom (Red & Teal -> universal board/card game!)
    box(d, 12, 40, 29, 56, RED_DK)
    box(d, 13, 41, 28, 55, WHITE)
    box(d, 15, 43, 26, 53, RED)
    box(d, 19, 46, 22, 49, GOLD_HI)

    box(d, 34, 40, 51, 56, TEAL_DK)
    box(d, 35, 41, 50, 55, WHITE)
    box(d, 37, 43, 48, 53, TEAL)
    box(d, 41, 46, 44, 49, GOLD_HI)

    # Floating bright star sparks
    box(d, 51, 10, 53, 12, GOLD_HI)
    px(img, 52, 8, WHITE)
    px(img, 52, 14, WHITE)
    px(img, 50, 11, WHITE)
    px(img, 54, 11, WHITE)
    px(img, 9, 25, CYAN)

    return outline(img)


def make_jester_trickster():
    """Platform 2: Iconic Dual-Color Trickster Jester Cap winking above fanned cards!"""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Left horn (Crimson) + golden bell
    box(d, 10, 11, 26, 22, RED)
    box(d, 12, 9, 24, 14, RED_HI)
    box(d, 6, 13, 12, 20, RED_DK)
    box(d, 5, 19, 10, 24, GOLD)
    px(img, 6, 20, GOLD_HI)

    # Right horn (Purple/Navy) + golden bell
    box(d, 37, 11, 53, 22, PUR)
    box(d, 39, 9, 51, 14, PUR_HI)
    box(d, 51, 13, 57, 20, PUR_DK)
    box(d, 53, 19, 58, 24, GOLD)
    px(img, 54, 20, GOLD_HI)

    # Cap base band
    box(d, 18, 17, 45, 24, NAVY)
    box(d, 18, 22, 45, 25, GOLD)
    box(d, 20, 22, 43, 23, GOLD_HI)
    # Center star gem
    box(d, 29, 16, 34, 21, GOLD_HI)
    px(img, 31, 18, TEAL_HI)

    # Sleek mysterious face peeking above cards
    box(d, 19, 25, 44, 41, WHITE)
    box(d, 19, 25, 44, 27, WHITE_SH)
    # Two expressive sparkling eyes
    box(d, 24, 30, 28, 34, BLK)
    px(img, 25, 31, CYAN)
    box(d, 35, 30, 39, 34, BLK)
    px(img, 36, 31, GOLD_HI)

    # 3 fanned playing cards across front
    box(d, 11, 39, 26, 56, NAVY_DK)
    box(d, 12, 40, 25, 55, WHITE)
    box(d, 14, 42, 23, 53, NAVY_HI)

    box(d, 24, 37, 40, 56, GOLD_DK)
    box(d, 25, 38, 39, 55, WHITE)
    box(d, 29, 43, 35, 49, GOLD)
    px(img, 32, 45, RED_HI)

    box(d, 38, 39, 53, 56, TEAL_DK)
    box(d, 39, 40, 52, 55, WHITE)
    box(d, 41, 42, 50, 53, TEAL)

    px(img, 8, 31, GOLD_HI)
    px(img, 55, 31, CYAN)

    return outline(img)


def make_crown_table_emblem():
    """Platform 3: Bold Tilted Golden Crown + Sparking Dice + Ace Card (Timeless Hub Icon)"""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Grand golden pixel crown
    box(d, 14, 16, 49, 28, GOLD)
    box(d, 14, 25, 49, 29, GOLD_DK)
    box(d, 14, 10, 20, 17, GOLD_HI)
    box(d, 28, 7, 35, 17, GOLD_HI)
    box(d, 43, 10, 49, 17, GOLD_HI)
    # Gemstones
    box(d, 16, 20, 19, 23, TEAL_HI)
    box(d, 30, 19, 33, 23, RED_HI)
    box(d, 44, 20, 47, 23, PUR_HI)

    # Bold crossed pair of fanned game cards + dice in center!
    box(d, 11, 30, 31, 55, RED_DK)
    box(d, 12, 31, 30, 54, WHITE)
    box(d, 14, 33, 28, 52, RED)
    box(d, 18, 39, 24, 45, GOLD_HI)

    box(d, 33, 30, 53, 55, NAVY_DK)
    box(d, 34, 31, 52, 54, WHITE)
    box(d, 36, 33, 50, 52, NAVY)
    box(d, 40, 39, 46, 45, CYAN)

    # Glossy floating pixel dice front-center
    box(d, 24, 40, 40, 56, WHITE)
    box(d, 24, 52, 40, 56, WHITE_SH)
    for px_x, px_y in ((27, 43), (35, 43), (31, 47), (27, 51), (35, 51)):
        box(d, px_x, px_y, px_x + 2, px_y + 2, BLK)

    # Sparkle accents
    box(d, 8, 12, 10, 14, GOLD_HI)
    px(img, 9, 10, WHITE)
    px(img, 55, 16, CYAN)

    return outline(img)


def load_font(size, bold=True):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def render_sheet(p1, p2, p3):
    W, H = 1320, 620
    sheet = Image.new("RGBA", (W, H), (10, 16, 26, 255))
    d = ImageDraw.Draw(sheet)

    tf = load_font(34, True)
    sf = load_font(18, False)
    lf = load_font(22, True)
    df = load_font(15, False)

    t = "3 Đề Xuất Logo Tổng Quát Cho Cả Nền Tảng Game Hub"
    d.text(((W - d.textlength(t, font=tf)) / 2, 24), t, font=tf, fill=GOLD_HI)
    s = "Bao quát Loạn Biển • Bài Thú • Mèo Nổ • Ma Sói • Mọi board game & game bài sau này"
    d.text(((W - d.textlength(s, font=sf)) / 2, 72), s, font=sf, fill=(160, 180, 206, 255))

    items = [
        (p1, "Mẫu 1: Xúc Xắc Vương Miện", "Tinh nghịch, nháy mắt, cầm 2 lá bài"),
        (p2, "Mẫu 2: Mũ Hề Đấu Trí", "Gợi ẩn vai, lừa kèo, bài & tiệc vui"),
        (p3, "Mẫu 3: Vương Miện Bàn Chơi", "Kinh điển, sang trọng, dễ nhớ mọi game"),
    ]
    cw = 350
    gap = 64
    sx = (W - (cw * 3 + gap * 2)) // 2

    for i, (img, label, desc) in enumerate(items):
        x = sx + i * (cw + gap)
        y = 132
        d.ellipse([x + 25, y + 25, x + cw - 25, y + cw - 25], fill=(18, 34, 58, 255))
        sheet.alpha_composite(img.resize((cw, cw), Image.NEAREST), (x, y))
        lw = d.textlength(label, font=lf)
        d.text((x + (cw - lw) / 2, y + cw + 14), label, font=lf, fill=WHITE)
        dw = d.textlength(desc, font=df)
        d.text((x + (cw - dw) / 2, y + cw + 46), desc, font=df, fill=(162, 182, 206, 255))

    return sheet


def main():
    p1 = make_dice_card_mascot()
    p2 = make_jester_trickster()
    p3 = make_crown_table_emblem()

    for name, img in (
        ("platform_logo_1_dice.png", p1),
        ("platform_logo_2_jester.png", p2),
        ("platform_logo_3_crown.png", p3),
    ):
        img.save(BRAND_DIR / name)
        img.save(FX_DIR / name)
        img.resize((768, 768), Image.NEAREST).save(BRAND_DIR / name.replace(".png", "_768.png"))

    sheet = render_sheet(p1, p2, p3)
    sheet.save(BRAND_DIR / "platform_hub_logos.png")
    sheet.save(FX_DIR / "platform_hub_logos.png")
    print("Saved 3 universal platform logos!")

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(extra)


if __name__ == "__main__":
    main()
