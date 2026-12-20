"""
Upgraded v2 Crowned Dice Mascot (Xúc Xắc Vương Miện) for the entire Game Hub platform:
  - Bevelled, rounded 3D dice cube with shaded right facet & crisp pips
  - Rich tilted golden crown with ruby/teal/purple gems & inner velvet band
  - Much more expressive face: glossy left eye w/ dual catchlights, curved wink, playful grin, rosy cheeks
  - Gloved hands gripping 2 dynamic cards (Crimson + Teal) with gold emblems
  - Alive 12-frame animated GIF (floating bob, wink pulse, twinkling stars, crown glint!)
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BRAND_DIR = ROOT.parent / "docs" / "brand"
FX_DIR = ROOT / "assets" / "effects"
WEB_BRAND = ROOT.parent / "web-preview" / "assets" / "brand"
for d in (BRAND_DIR, FX_DIR, WEB_BRAND):
    d.mkdir(parents=True, exist_ok=True)

OUT = (12, 14, 24, 255)
W_HI = (255, 254, 250, 255)
W_MD = (244, 242, 234, 255)
W_SH = (206, 214, 228, 255)
SIDE_MD = (162, 176, 198, 255)
SIDE_DK = (124, 140, 166, 255)

GOLD_SP = (255, 250, 214, 255)
GOLD_HI = (254, 224, 124, 255)
GOLD = (232, 178, 60, 255)
GOLD_DK = (164, 112, 26, 255)

RED_HI = (250, 110, 102, 255)
RED = (214, 54, 58, 255)
RED_DK = (138, 28, 36, 255)

TEAL_HI = (138, 242, 232, 255)
TEAL = (44, 178, 168, 255)
TEAL_DK = (18, 110, 106, 255)

PUR_HI = (196, 142, 246, 255)
NAVY = (26, 40, 66, 255)
EYE = (22, 22, 34, 255)
CYAN = (84, 230, 246, 255)
CYAN_HI = (208, 254, 255, 255)
BLUSH = (248, 142, 142, 255)
MOUTH = (168, 42, 52, 255)
TONGUE = (240, 110, 112, 255)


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


def make_dice_mascot(frame=0, total=12):
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Gentle floating bob (0 -> -1 -> -2 -> -1 -> 0)
    bob = (0, 0, -1, -1, -2, -2, -1, -1, 0, 0, 0, 0)[frame % total]
    y0 = bob

    # ---- ROUNDED 3D BEVELLED DICE BODY ----
    # Front face (rounded corners)
    box(d, 14, 18 + y0, 44, 44 + y0, W_MD)
    box(d, 16, 16 + y0, 42, 46 + y0, W_MD)
    # Top-left bright bevel highlight
    box(d, 16, 16 + y0, 41, 18 + y0, W_HI)
    box(d, 14, 19 + y0, 16, 42 + y0, W_HI)
    # Soft bottom & inner-left shade
    box(d, 16, 43 + y0, 42, 46 + y0, W_SH)
    box(d, 14, 41 + y0, 17, 44 + y0, W_SH)
    # Top 3D facet sliver
    box(d, 18, 15 + y0, 45, 17 + y0, W_HI)
    # Right 3D shaded facet with 3 diagonal crisp pips
    box(d, 43, 18 + y0, 50, 42 + y0, SIDE_MD)
    box(d, 44, 17 + y0, 49, 18 + y0, W_SH)
    box(d, 44, 42 + y0, 49, 44 + y0, SIDE_DK)
    box(d, 48, 20 + y0, 51, 41 + y0, SIDE_DK)
    for px_x, px_y in ((45, 22), (46, 30), (47, 37)):
        box(d, px_x, px_y + y0, px_x + 1, px_y + 2 + y0, NAVY)

    # ---- RICH TILTED ROYAL GOLD CROWN ----
    # Inner red velvet cushion
    box(d, 16, 11 + y0, 31, 15 + y0, RED_DK)
    # Crown base band
    box(d, 13, 12 + y0, 34, 17 + y0, GOLD)
    box(d, 14, 16 + y0, 33, 17 + y0, GOLD_DK)
    box(d, 14, 12 + y0, 33, 13 + y0, GOLD_HI)
    # 3 sculpted crown peaks + round pearl tips
    box(d, 13, 7 + y0, 17, 12 + y0, GOLD_HI)
    box(d, 12, 6 + y0, 14, 8 + y0, GOLD_SP)
    box(d, 22, 4 + y0, 26, 12 + y0, GOLD_HI)
    box(d, 23, 3 + y0, 25, 5 + y0, GOLD_SP)
    box(d, 30, 7 + y0, 34, 12 + y0, GOLD_HI)
    box(d, 32, 6 + y0, 34, 8 + y0, GOLD_SP)
    # 3 vibrant jewels (Teal, Ruby, Purple)
    box(d, 15, 13 + y0, 17, 15 + y0, TEAL_HI)
    box(d, 23, 12 + y0, 25, 15 + y0, RED_HI)
    box(d, 30, 13 + y0, 32, 15 + y0, PUR_HI)
    if frame in (2, 3, 4):
        px(img, 24, 12 + y0, W_HI)
        px(img, 24, 3 + y0, W_HI)

    # ---- SUPER EXPRESSIVE, CHARMING FACE ----
    # Left glossy big eye with dual catchlights
    box(d, 19, 24 + y0, 25, 32 + y0, EYE)
    box(d, 20, 23 + y0, 24, 33 + y0, EYE)
    box(d, 20, 25 + y0, 22, 27 + y0, CYAN)
    px(img, 20, 25 + y0, W_HI)
    px(img, 21, 26 + y0, CYAN_HI)
    px(img, 23, 30 + y0, W_HI)  # secondary tiny sparkle

    # Right eye: playful curved wink (pulses slightly!)
    wink_shift = 0 if frame in (0, 1, 2, 3, 4, 5, 6, 7) else 1
    box(d, 32, 28 + y0 + wink_shift, 38, 29 + y0 + wink_shift, EYE)
    box(d, 33, 26 + y0 + wink_shift, 37, 27 + y0 + wink_shift, EYE)
    px(img, 31, 29 + y0 + wink_shift, EYE)
    px(img, 39, 29 + y0 + wink_shift, EYE)

    # Rosy coral cheeks
    box(d, 17, 33 + y0, 20, 34 + y0, BLUSH)
    box(d, 37, 33 + y0, 40, 34 + y0, BLUSH)

    # Happy mischievous open grin + tongue
    box(d, 25, 34 + y0, 32, 38 + y0, MOUTH)
    box(d, 26, 38 + y0, 31, 39 + y0, MOUTH)
    box(d, 26, 34 + y0, 31, 35 + y0, W_HI)    # crisp teeth gleam
    box(d, 27, 37 + y0, 30, 38 + y0, TONGUE)  # cute tongue

    # ---- TWO DYNAMIC FANNED CARDS (Crimson + Teal) ----
    # Left Crimson card (subtle corner shadow)
    box(d, 9, 41, 26, 58, RED_DK)
    box(d, 10, 42, 25, 57, W_HI)
    box(d, 12, 44, 23, 55, RED)
    box(d, 13, 45, 22, 47, RED_HI)
    # Mini gold diamond emblem
    box(d, 16, 48, 19, 51, GOLD_HI)
    px(img, 17, 47, W_HI)
    px(img, 18, 52, W_HI)

    # Right Teal card (slightly overlapping, bright sparkle!)
    box(d, 35, 41, 52, 58, TEAL_DK)
    box(d, 36, 42, 51, 57, W_HI)
    box(d, 38, 44, 49, 55, TEAL)
    box(d, 39, 45, 48, 47, TEAL_HI)
    # Mini gold star emblem
    box(d, 42, 48, 45, 51, GOLD_HI)
    px(img, 43, 47, GOLD_SP)
    px(img, 43, 52, GOLD_SP)

    # Cute tiny cream gloved thumbs gripping the cards!
    box(d, 24, 46, 28, 51, W_HI)
    box(d, 25, 50, 28, 51, W_SH)
    box(d, 33, 46, 37, 51, W_HI)
    box(d, 33, 50, 36, 51, W_SH)

    # ---- TWINKLING STAR SPARKS ----
    big_spark = frame % 6 in (0, 1, 2)
    if big_spark:
        box(d, 52, 10, 54, 12, GOLD_HI)
        px(img, 53, 8, W_HI)
        px(img, 53, 14, W_HI)
        px(img, 50, 11, W_HI)
        px(img, 56, 11, W_HI)
    else:
        px(img, 53, 11, GOLD_HI)
        px(img, 53, 9, GOLD)
        px(img, 53, 13, GOLD)

    if frame % 6 in (3, 4, 5):
        box(d, 7, 25, 9, 27, CYAN)
        px(img, 8, 24, CYAN_HI)
        px(img, 8, 28, CYAN_HI)
        px(img, 6, 26, CYAN_HI)
        px(img, 10, 26, CYAN_HI)
    else:
        px(img, 8, 26, CYAN)

    return outline(img)


def load_font(size, bold=True):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def make_compare_sheet(v1_64, v2_64):
    W, H = 1040, 560
    sheet = Image.new("RGBA", (W, H), (10, 16, 26, 255))
    d = ImageDraw.Draw(sheet)
    tf = load_font(30, True)
    lf = load_font(22, True)
    df = load_font(15, False)

    t = "Mascot Nền Tảng — So Sánh Bản Cũ (v1) vs Cải Tiến (v2)"
    d.text(((W - d.textlength(t, font=tf)) / 2, 24), t, font=tf, fill=GOLD_HI)

    items = [
        (v1_64, "Bản v1 (Cũ)", "Khối vuông phẳng, ít biểu cảm"),
        (v2_64, "Bản v2 (Cải tiến)", "Bo góc 3D • mắt 2 tia sáng • miệng cười • găng cầm bài"),
    ]
    cw = 360
    gap = 90
    sx = (W - (cw * 2 + gap)) // 2

    for i, (img, label, desc) in enumerate(items):
        x = sx + i * (cw + gap)
        y = 100
        d.ellipse([x + 20, y + 20, x + cw - 20, y + cw - 20], fill=(18, 34, 58, 255))
        sheet.alpha_composite(img.resize((cw, cw), Image.NEAREST), (x, y))
        lw = d.textlength(label, font=lf)
        d.text((x + (cw - lw) / 2, y + cw + 14), label, font=lf, fill=GOLD_HI if i == 1 else W_MD)
        dw = d.textlength(desc, font=df)
        d.text((x + (cw - dw) / 2, y + cw + 46), desc, font=df, fill=(162, 182, 206, 255))

    return sheet


def main():
    frames = [make_dice_mascot(i, 12) for i in range(12)]
    still = frames[0]

    # Save 64x64 crisp + 768x768 large still
    still.save(BRAND_DIR / "platform_mascot_dice_v2_64.png")
    still.resize((768, 768), Image.NEAREST).save(BRAND_DIR / "platform_mascot_dice_v2_768.png")
    still.save(FX_DIR / "platform_mascot_dice_v2.png")
    still.save(WEB_BRAND / "platform_mascot_dice.png")

    # Save animated GIF (64x64 + 384x384 preview)
    gif_64 = BRAND_DIR / "platform_mascot_dice_v2.gif"
    frames[0].save(gif_64, save_all=True, append_images=frames[1:], duration=110, loop=0, disposal=2)
    frames[0].save(FX_DIR / "platform_mascot_dice_v2.gif", save_all=True, append_images=frames[1:], duration=110, loop=0, disposal=2)
    frames[0].save(WEB_BRAND / "platform_mascot_dice.gif", save_all=True, append_images=frames[1:], duration=110, loop=0, disposal=2)

    big_frames = []
    for fr in frames:
        canvas = Image.new("RGBA", (384, 384), (10, 16, 26, 255))
        d = ImageDraw.Draw(canvas)
        d.ellipse([24, 24, 360, 360], fill=(18, 34, 58, 255))
        canvas.alpha_composite(fr.resize((320, 320), Image.NEAREST), (32, 32))
        big_frames.append(canvas.convert("P", palette=Image.ADAPTIVE))

    if len(sys.argv) > 1:
        out_art = Path(sys.argv[1])
        out_art.parent.mkdir(parents=True, exist_ok=True)
        big_frames[0].save(out_art / "platform_mascot_dice_v2_anim.gif", save_all=True, append_images=big_frames[1:], duration=110, loop=0, disposal=2)

        v1_path = BRAND_DIR / "platform_logo_1_dice.png"
        if v1_path.exists():
            v1 = Image.open(v1_path).convert("RGBA")
            cmp_sheet = make_compare_sheet(v1, still)
            cmp_sheet.save(out_art / "platform_mascot_dice_compare.png")
            cmp_sheet.save(BRAND_DIR / "platform_mascot_dice_compare.png")

    print("Saved v2 Crowned Dice Mascot (still + animated GIF)!")


if __name__ == "__main__":
    main()
