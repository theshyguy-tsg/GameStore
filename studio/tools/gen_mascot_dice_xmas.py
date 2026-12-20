"""
Generates the CHRISTMAS EDITION of the v2 Crowned Dice Mascot (64x64 + 768x768 + 12-frame GIF):
  - Keeps the exact beloved bevelled 3D dice face, winking expression & grin
  - Adds a plush tilted red-and-white Santa hat with bouncing fluffy pom-pom
  - Cozy red/pine-green knitted scarf peeking behind the cards
  - Holiday Red/Pine cards with candy/gold accents
  - Animated gentle falling pixel snowflakes!
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_mascot_dice_v2 as base

ROOT = Path(__file__).resolve().parent.parent
BRAND_DIR = ROOT.parent / "docs" / "brand"
FX_DIR = ROOT / "assets" / "effects"
WEB_BRAND = ROOT.parent / "web-preview" / "assets" / "brand"
for d in (BRAND_DIR, FX_DIR, WEB_BRAND):
    d.mkdir(parents=True, exist_ok=True)

RED_HI = (250, 96, 92, 255)
RED = (212, 42, 48, 255)
RED_DK = (138, 22, 30, 255)
GREEN_HI = (94, 214, 134, 255)
GREEN = (36, 138, 78, 255)
GREEN_DK = (18, 86, 48, 255)
WHITE = (252, 250, 246, 255)
WHITE_SH = (212, 220, 232, 255)
SNOW = (224, 244, 255, 255)
GOLD_HI = (254, 228, 138, 255)


def make_xmas_frame(frame=0, total=12):
    img = base.make_dice_mascot(frame, total)
    d = ImageDraw.Draw(img)
    bob = (0, 0, -1, -1, -2, -2, -1, -1, 0, 0, 0, 0)[frame % total]
    y0 = bob

    # Cover top crown area lightly with plush tilted SANTA HAT
    # Fluffy white fur brim sitting across top of dice
    base.box(d, 13, 13 + y0, 44, 18 + y0, WHITE_SH)
    base.box(d, 14, 13 + y0, 43, 16 + y0, WHITE)
    # Red plush hat body arching left
    base.box(d, 15, 7 + y0, 39, 13 + y0, RED)
    base.box(d, 18, 4 + y0, 35, 8 + y0, RED_HI)
    base.box(d, 11, 7 + y0, 18, 12 + y0, RED)
    base.box(d, 8, 9 + y0, 13, 15 + y0, RED_DK)
    # Bouncing fluffy white pom-pom hanging on left!
    pom_dy = (0, 0, 1, 1, 0, -1, -1, 0, 0, 0, 0, 0)[frame % total]
    base.box(d, 4, 13 + y0 + pom_dy, 10, 18 + y0 + pom_dy, WHITE_SH)
    base.box(d, 5, 13 + y0 + pom_dy, 9, 17 + y0 + pom_dy, WHITE)

    # Cozy red-and-green festive scarf behind cards
    base.box(d, 13, 39 + y0, 44, 42 + y0, RED)
    for sx in range(15, 43, 6):
        base.box(d, sx, 39 + y0, sx + 2, 42 + y0, GREEN)
    # Small pine-green card overlay accent (Christmas pair: Red + Pine!)
    base.box(d, 38, 44, 49, 55, GREEN)
    base.box(d, 39, 45, 48, 47, GREEN_HI)
    base.box(d, 42, 48, 45, 51, GOLD_HI)
    base.px(img, 43, 47, WHITE)
    base.px(img, 41, 52, RED_HI)
    base.px(img, 46, 52, RED_HI)

    # Little holly berry sprig pinned on right side of hat brim
    base.box(d, 36, 12 + y0, 40, 14 + y0, GREEN)
    base.px(img, 38, 13 + y0, RED_HI)
    base.px(img, 39, 14 + y0, RED)

    # Crisp falling pixel snowflakes!
    flakes = [(8, 2), (24, 0), (49, 5), (56, 14), (15, 22), (55, 34)]
    for i, (fx, fy0) in enumerate(flakes):
        fy = (fy0 + frame * 5 + i * 3) % 60
        fx_s = fx + ((1 if (frame + i) % 4 < 2 else -1) if i % 2 == 0 else 0)
        if 1 <= fx_s < 63 and 1 <= fy < 63:
            if img.getpixel((fx_s, fy))[3] == 0:
                img.putpixel((fx_s, fy), SNOW if i % 2 == 0 else WHITE)

    return base.outline(img)


def main():
    frames = [make_xmas_frame(i, 12) for i in range(12)]
    still = frames[0]

    still.save(BRAND_DIR / "platform_mascot_dice_xmas_64.png")
    still.resize((768, 768), Image.NEAREST).save(BRAND_DIR / "platform_mascot_dice_xmas_768.png")
    still.save(FX_DIR / "platform_mascot_dice_xmas.png")
    still.save(WEB_BRAND / "platform_mascot_dice_xmas.png")

    for target in (
        BRAND_DIR / "platform_mascot_dice_xmas.gif",
        FX_DIR / "platform_mascot_dice_xmas.gif",
        WEB_BRAND / "platform_mascot_dice_xmas.gif",
    ):
        frames[0].save(target, save_all=True, append_images=frames[1:], duration=110, loop=0, disposal=2)

    if len(sys.argv) > 1:
        out_art = Path(sys.argv[1])
        out_art.parent.mkdir(parents=True, exist_ok=True)
        big_frames = []
        for fr in frames:
            canvas = Image.new("RGBA", (384, 384), (10, 16, 26, 255))
            d = ImageDraw.Draw(canvas)
            d.ellipse([24, 24, 360, 360], fill=(18, 36, 56, 255))
            canvas.alpha_composite(fr.resize((320, 320), Image.NEAREST), (32, 32))
            big_frames.append(canvas.convert("P", palette=Image.ADAPTIVE))
        big_frames[0].save(
            out_art / "platform_mascot_dice_xmas_anim.gif",
            save_all=True,
            append_images=big_frames[1:],
            duration=110,
            loop=0,
            disposal=2,
        )

    print("Saved Christmas Edition mascot logo (still + animated GIF)!")


if __name__ == "__main__":
    main()
