from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\congk\bang")
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_hq_cards_qa.png")

INK = (13, 16, 23, 255)
CLEAR = (0, 0, 0, 0)

# Rich maritime palette (clean value ramps, high contrast like character sprites)
WOOD_HI = (196, 126, 68, 255)
WOOD_MD = (146, 84, 38, 255)
WOOD_DK = (92, 50, 22, 255)

GOLD_HI = (255, 228, 122, 255)
GOLD_MD = (228, 174, 52, 255)
GOLD_DK = (154, 102, 22, 255)

STEEL_HI = (232, 240, 250, 255)
STEEL_MD = (164, 178, 198, 255)
STEEL_DK = (92, 104, 124, 255)
STEEL_DP = (50, 58, 74, 255)

RED_HI = (255, 118, 108, 255)
RED_MD = (220, 62, 68, 255)
RED_DK = (136, 28, 36, 255)

FIRE_W = (255, 250, 224, 255)
FIRE_Y = (255, 212, 74, 255)
FIRE_O = (242, 122, 42, 255)

SEA_HI = (168, 238, 255, 255)
SEA_MD = (62, 176, 218, 255)
SEA_DK = (26, 104, 148, 255)

RUM_HI = (242, 178, 76, 255)
RUM_MD = (188, 108, 34, 255)
RUM_DK = (118, 56, 18, 255)
GLASS_HI = (236, 248, 255, 255)
GLASS_MD = (144, 192, 214, 255)
LABEL = (244, 234, 206, 255)


def new_canvas():
    return Image.new("RGBA", (32, 32), CLEAR)


def add_outline(im: Image.Image, color=INK) -> Image.Image:
    w, h = im.size
    out = im.copy()
    px = im.load()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 0:
                        opx[x, y] = color
                        break
    return out


def draw_quickdraw() -> Image.Image:
    """Flintlock pirate pistol angled up-right firing a bright muzzle blast."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    # Grip (curved warm wood)
    d.polygon([(5, 25), (9, 25), (12, 18), (8, 17)], fill=WOOD_MD)
    d.line([(6, 24), (9, 18)], fill=WOOD_HI)
    d.line([(9, 25), (12, 19)], fill=WOOD_DK)
    d.rectangle([(4, 24), (9, 26)], fill=GOLD_MD)  # brass pommel
    d.point((5, 24), fill=GOLD_HI)
    # Lock mechanism & trigger guard
    d.rectangle([(9, 15), (14, 18)], fill=GOLD_MD)
    d.line([(9, 15), (14, 15)], fill=GOLD_HI)
    d.polygon([(11, 19), (14, 19), (14, 21), (12, 21)], fill=GOLD_DK)
    # Wooden stock under barrel
    d.polygon([(10, 14), (21, 11), (21, 14), (10, 17)], fill=WOOD_MD)
    d.line([(10, 17), (21, 14)], fill=WOOD_DK)
    # Steel barrel angled up-right
    d.polygon([(8, 12), (22, 8), (23, 11), (9, 15)], fill=STEEL_MD)
    d.line([(8, 12), (22, 8)], fill=STEEL_HI)
    d.line([(9, 15), (23, 11)], fill=STEEL_DK)
    # Flared brass muzzle band
    d.line([(21, 8), (22, 12)], fill=GOLD_HI)
    d.line([(22, 8), (23, 12)], fill=GOLD_DK)
    # Bright muzzle blast (star + sparks)
    d.polygon([(23, 9), (28, 4), (27, 8), (30, 9), (26, 11), (29, 14), (24, 12)], fill=FIRE_O)
    d.polygon([(23, 9), (27, 6), (26, 9), (28, 10), (25, 11), (24, 10)], fill=FIRE_Y)
    d.rectangle([(24, 8), (26, 10)], fill=FIRE_W)
    d.point((29, 5), fill=FIRE_Y)
    d.point((29, 13), fill=FIRE_Y)
    return add_outline(im)


def draw_dodge() -> Image.Image:
    """Crisp wooden pirate ship helm wheel riding a sparkling ocean wave."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    cx, cy = 16, 14
    # 8 radial spokes extending past rim as handles
    handles = [
        (0, -11), (0, 11), (-11, 0), (11, 0),
        (-8, -8), (8, -8), (-8, 8), (8, 8),
    ]
    for dx, dy in handles:
        d.line([(cx, cy), (cx + dx, cy + dy)], fill=WOOD_MD, width=2)
        d.point((cx + dx, cy + dy), fill=GOLD_HI)
    # Outer wooden ring
    d.ellipse([(cx - 8, cy - 8), (cx + 8, cy + 8)], outline=WOOD_HI, width=2)
    d.arc([(cx - 8, cy - 8), (cx + 8, cy + 8)], start=20, end=200, fill=WOOD_DK, width=2)
    d.ellipse([(cx - 6, cy - 6), (cx + 6, cy + 6)], outline=GOLD_MD, width=1)
    # Center brass hub
    d.ellipse([(cx - 3, cy - 3), (cx + 3, cy + 3)], fill=GOLD_MD)
    d.rectangle([(cx - 1, cy - 2), (cx, cy - 1)], fill=GOLD_HI)
    d.point((cx + 2, cy + 2), fill=GOLD_DK)
    # Sparkling wave splash along bottom (evading motion!)
    d.polygon([(3, 25), (8, 21), (13, 24), (19, 20), (24, 24), (29, 21), (28, 27), (4, 27)], fill=SEA_DK)
    d.polygon([(4, 24), (8, 20), (13, 23), (19, 19), (24, 23), (28, 21), (28, 25), (4, 25)], fill=SEA_MD)
    d.line([(5, 22), (8, 20), (10, 21)], fill=SEA_HI)
    d.line([(16, 21), (19, 19), (21, 20)], fill=SEA_HI)
    d.line([(25, 22), (28, 21)], fill=SEA_HI)
    return add_outline(im)


def draw_whiskey() -> Image.Image:
    """Classic pirate rum bottle with cork, amber liquid, parchment label & glint."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    # Cork stopper
    d.rectangle([(13, 3), (18, 6)], fill=WOOD_MD)
    d.line([(13, 3), (17, 3)], fill=WOOD_HI)
    # Neck
    d.rectangle([(13, 7), (18, 12)], fill=GLASS_MD)
    d.line([(14, 7), (14, 12)], fill=GLASS_HI)
    # Bottle rim ring
    d.rectangle([(12, 6), (19, 7)], fill=GLASS_HI)
    # Rounded bottle shoulders & body
    d.polygon([(13, 11), (19, 11), (23, 15), (23, 26), (20, 28), (11, 28), (9, 26), (9, 15)], fill=RUM_MD)
    # Bright amber highlight left, dark shade right
    d.polygon([(11, 15), (14, 13), (14, 26), (11, 26)], fill=RUM_HI)
    d.polygon([(19, 13), (22, 15), (22, 26), (19, 27)], fill=RUM_DK)
    # Glass shoulder reflection
    d.line([(11, 15), (13, 13)], fill=GLASS_HI)
    d.rectangle([(11, 17), (11, 20)], fill=GLASS_HI)
    # Parchment label band with red '+' heal emblem
    d.rectangle([(10, 18), (21, 24)], fill=LABEL)
    d.line([(10, 24), (21, 24)], fill=(208, 192, 156, 255))
    d.rectangle([(15, 19), (16, 23)], fill=RED_MD)
    d.rectangle([(14, 20), (17, 22)], fill=RED_MD)
    d.point((15, 20), fill=RED_HI)
    # Bottom glass base
    d.rectangle([(10, 26), (21, 27)], fill=RUM_DK)
    return add_outline(im)


def draw_stockade() -> Image.Image:
    """Wooden ship brig window with steel vertical bars and big golden padlock."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    # Outer sturdy wood frame
    d.rectangle([(4, 4), (27, 27)], fill=WOOD_MD)
    d.line([(4, 4), (27, 4)], fill=WOOD_HI)
    d.line([(4, 4), (4, 27)], fill=WOOD_HI)
    d.line([(4, 27), (27, 27)], fill=WOOD_DK)
    d.line([(27, 4), (27, 27)], fill=WOOD_DK)
    # Dark interior window cavity
    d.rectangle([(7, 7), (24, 24)], fill=(22, 26, 38, 255))
    # 3 Thick steel vertical bars
    for bx in (10, 15, 20):
        d.rectangle([(bx, 7), (bx + 2, 24)], fill=STEEL_MD)
        d.line([(bx, 7), (bx, 24)], fill=STEEL_HI)
        d.line([(bx + 2, 7), (bx + 2, 24)], fill=STEEL_DK)
    # Brass corner rivets
    for rx, ry in [(5, 5), (26, 5), (5, 26), (26, 26)]:
        d.point((rx, ry), fill=GOLD_HI)
    # Prominent golden padlock on lower right
    d.arc([(17, 13), (24, 20)], start=180, end=0, fill=STEEL_HI, width=2)
    d.rectangle([(16, 17), (25, 25)], fill=GOLD_MD)
    d.line([(16, 17), (25, 17)], fill=GOLD_HI)
    d.line([(16, 17), (16, 25)], fill=GOLD_HI)
    d.line([(16, 25), (25, 25)], fill=GOLD_DK)
    d.line([(25, 17), (25, 25)], fill=GOLD_DK)
    # Keyhole
    d.rectangle([(20, 19), (21, 21)], fill=INK)
    d.rectangle([(20, 22), (21, 23)], fill=INK)
    return add_outline(im)


def draw_powder_keg() -> Image.Image:
    """Naval iron sea-mine with chunky spikes, red glowing core, and spark fuse."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    cx, cy = 15, 17
    # 6 Bold radial iron spikes
    spikes = [
        [(14, 5), (16, 5), (17, 9), (13, 9)],       # top
        [(14, 29), (16, 29), (17, 25), (13, 25)],   # bottom
        [(3, 16), (3, 18), (7, 19), (7, 15)],       # left
        [(27, 16), (27, 18), (23, 19), (23, 15)],   # right
        [(6, 8), (8, 6), (11, 10), (9, 12)],        # top-left
        [(24, 26), (22, 28), (19, 24), (21, 22)],   # bottom-right
    ]
    for poly in spikes:
        d.polygon(poly, fill=STEEL_DK)
        d.point(poly[0], fill=STEEL_HI)
    # Burning spark fuse curving top-right
    d.line([(18, 9), (21, 6), (24, 7)], fill=WOOD_HI, width=1)
    d.polygon([(24, 3), (26, 6), (29, 5), (26, 8), (27, 11), (24, 9), (22, 10), (23, 7)], fill=FIRE_O)
    d.rectangle([(24, 6), (26, 8)], fill=FIRE_Y)
    d.point((25, 7), fill=FIRE_W)
    # Heavy rounded naval mine sphere
    d.ellipse([(cx - 8, cy - 8), (cx + 8, cy + 8)], fill=STEEL_DP)
    d.ellipse([(cx - 7, cy - 7), (cx + 6, cy + 6)], fill=STEEL_DK)
    d.ellipse([(cx - 6, cy - 6), (cx + 2, cy + 2)], fill=STEEL_MD)
    # Specular metal highlight
    d.rectangle([(cx - 5, cy - 5), (cx - 3, cy - 3)], fill=STEEL_HI)
    # Rivet band
    for rx, ry in [(10, 17), (20, 17), (15, 12), (15, 22)]:
        d.point((rx, ry), fill=STEEL_HI)
    # Glowing crimson warning core lens
    d.ellipse([(cx - 2, cy - 2), (cx + 2, cy + 2)], fill=RED_DK)
    d.ellipse([(cx - 1, cy - 1), (cx + 1, cy + 1)], fill=RED_MD)
    d.point((cx - 1, cy - 1), fill=RED_HI)
    return add_outline(im)


def draw_iron_plate() -> Image.Image:
    """Riveted brushed-steel naval shield with gleaming golden trim & boss."""
    im = new_canvas()
    d = ImageDraw.Draw(im)
    # Outer heater shield golden border
    outer = [(6, 5), (25, 5), (25, 16), (20, 24), (16, 28), (11, 24), (6, 16)]
    d.polygon(outer, fill=GOLD_MD)
    d.line([(6, 5), (25, 5)], fill=GOLD_HI)
    d.line([(6, 5), (6, 16)], fill=GOLD_HI)
    d.line([(25, 16), (16, 28)], fill=GOLD_DK)
    # Inner steel armor plate (split light/shadow vertically for strong 3D depth)
    inner_l = [(9, 8), (16, 8), (16, 25), (12, 22), (9, 15)]
    inner_r = [(16, 8), (22, 8), (22, 15), (19, 22), (16, 25)]
    d.polygon(inner_l, fill=STEEL_HI)
    d.polygon(inner_r, fill=STEEL_MD)
    # Diagonal sheen across upper-left
    d.line([(10, 10), (14, 14)], fill=(255, 255, 255, 255))
    # Lower steel shadow crease
    d.line([(16, 8), (16, 25)], fill=STEEL_DK)
    # Corner rivets
    for rx, ry in [(10, 9), (21, 9), (10, 15), (21, 15), (15, 23)]:
        d.point((rx, ry), fill=INK)
    # Central golden diamond emblem
    d.polygon([(16, 11), (19, 15), (16, 19), (13, 15)], fill=GOLD_MD)
    d.polygon([(16, 12), (18, 15), (16, 15)], fill=GOLD_HI)
    d.point((16, 15), fill=SEA_HI)
    return add_outline(im)


HQ_CARDS = {
    "quickdraw": draw_quickdraw,
    "dodge": draw_dodge,
    "whiskey": draw_whiskey,
    "stockade": draw_stockade,
    "powder_keg": draw_powder_keg,
    "iron_plate": draw_iron_plate,
}


def main():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)

    qa = Image.new("RGBA", (6 * 118 + 20, 162), (18, 21, 29, 255))
    dr = ImageDraw.Draw(qa)

    for i, (name, fn) in enumerate(HQ_CARDS.items()):
        im = fn()
        im.save(EXPORT_DIR / f"{name}.png")
        im.save(STUDIO_DIR / f"{name}.png")

        # Preview card tile at 2x integer scale (64x64)
        x = 16 + i * 118
        dr.rounded_rectangle((x, 12, x + 104, 148), radius=10, fill=(24, 28, 38, 255), outline=(223, 169, 63, 255), width=2)
        dr.rounded_rectangle((x + 12, 34, x + 92, 114), radius=8, fill=(36, 44, 60, 255), outline=(70, 82, 108, 255))
        pic = im.resize((64, 64), Image.NEAREST)
        qa.paste(pic, (x + 20, 42), pic)
        dr.text((x + 14, 124), name, fill=(244, 246, 250, 255))

    qa.save(QA_PATH)
    print(f"Rendered {len(HQ_CARDS)} HQ 32x32 card arts -> {QA_PATH}")


if __name__ == "__main__":
    main()
