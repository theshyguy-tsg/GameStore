import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\congk\bang")
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_luxury_64_cards_qa.png")

SIZE = 64
CLEAR = (0, 0, 0, 0)
OUTLINE = (16, 18, 28, 255)  # rich dark-navy selout ink

# Rich multi-stop material ramps (top-left warm key light, cool shadow bounce)
def lerp_col(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)

def ramp(cols, t):
    t = max(0.0, min(1.0, t))
    pos = t * (len(cols) - 1)
    i = min(len(cols) - 2, int(pos))
    return lerp_col(cols[i], cols[i + 1], pos - i)

GOLD = [(255, 248, 200), (255, 218, 102), (218, 158, 42), (146, 94, 18), (88, 52, 10)]
STEEL = [(248, 252, 255), (206, 220, 238), (138, 156, 182), (78, 92, 114), (42, 50, 66)]
WOOD = [(216, 146, 82), (170, 102, 46), (118, 64, 26), (72, 36, 14)]
CRIMSON = [(255, 134, 122), (222, 62, 68), (154, 28, 36), (92, 14, 22)]
SEA = [(216, 250, 255), (102, 216, 246), (34, 144, 194), (16, 76, 118)]
FIRE = [(255, 252, 232), (255, 222, 92), (248, 144, 42), (210, 62, 32)]
RUM = [(255, 236, 158), (240, 174, 58), (186, 102, 26), (112, 48, 12)]
GEM_CYAN = [(232, 255, 255), (104, 236, 255), (28, 152, 198), (14, 78, 118)]
PARCHMENT = [(252, 244, 220), (234, 216, 176), (192, 168, 124)]


def new_img():
    return Image.new("RGBA", (SIZE, SIZE), CLEAR)


def add_selout(im: Image.Image) -> Image.Image:
    """Apply crisp 1px dark selective outline around opaque art."""
    w, h = im.size
    out = im.copy()
    px = im.load()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                best = None
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 180:
                        best = px[nx, ny]
                        break
                if best is not None:
                    # Rich tinted selout: darken neighbor hue slightly toward deep navy
                    opx[x, y] = (
                        int(best[0] * 0.14 + 10),
                        int(best[1] * 0.14 + 12),
                        int(best[2] * 0.18 + 20),
                        255,
                    )
    return out


def shade_poly(im: Image.Image, poly, col_ramp, light_dir=(-0.7, -0.7)):
    """Fill a polygon with smooth directional beveled lighting ramp."""
    mask = Image.new("L", im.size, 0)
    md = ImageDraw.Draw(mask)
    md.polygon(poly, fill=255)
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    min_x, max_x = max(0, int(min(xs))), min(im.width - 1, int(max(xs)))
    min_y, max_y = max(0, int(min(ys))), min(im.height - 1, int(max(ys)))
    mpx = mask.load()
    px = im.load()

    vals = []
    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            if mpx[x, y]:
                vals.append(x * -light_dir[0] + y * -light_dir[1])
    if not vals:
        return
    vmin, vmax = min(vals), max(vals)
    span = max(1.0, vmax - vmin)

    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            if mpx[x, y]:
                t = ((x * -light_dir[0] + y * -light_dir[1]) - vmin) / span
                px[x, y] = ramp(col_ramp, t)


def add_wood_grain(im: Image.Image, box, strength=14):
    x0, y0, x1, y1 = box
    px = im.load()
    for y in range(max(0, y0), min(im.height, y1)):
        for x in range(max(0, x0), min(im.width, x1)):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            wave = math.sin(y * 0.65 + math.sin(x * 0.25) * 1.8)
            delta = int(wave * strength)
            px[x, y] = (
                max(0, min(255, r + delta)),
                max(0, min(255, g + delta // 2)),
                max(0, min(255, b + delta // 3)),
                a,
            )


def draw_spark(d: ImageDraw.ImageDraw, cx, cy, r, col_outer, col_mid, col_core):
    pts = []
    for i in range(8):
        ang = i * math.pi / 4
        rad = r if i % 2 == 0 else r * 0.34
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=col_outer)
    pts2 = []
    for i in range(8):
        ang = i * math.pi / 4
        rad = r * 0.62 if i % 2 == 0 else r * 0.24
        pts2.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts2, fill=col_mid)
    d.ellipse([(cx - 1.5, cy - 1.5), (cx + 1.5, cy + 1.5)], fill=col_core)


def draw_quickdraw_64() -> Image.Image:
    """Luxury engraved pirate flintlock pistol blasting golden fire."""
    im = new_img()
    d = ImageDraw.Draw(im)

    # 1. Curved walnut pistol grip with sculpted wood grain
    grip = [(9, 49), (18, 51), (25, 36), (17, 32), (10, 41)]
    shade_poly(im, grip, WOOD, light_dir=(-0.8, -0.5))
    add_wood_grain(im, (9, 32, 26, 52), strength=10)

    # 2. Ornate brass pommel butt-cap
    pommel = [(7, 48), (11, 45), (20, 49), (18, 54), (11, 54)]
    shade_poly(im, pommel, GOLD)
    d.point((11, 47), fill=(255, 255, 240, 255))

    # 3. Mahogany full fore-stock under barrel
    stock = [(17, 30), (44, 19), (45, 24), (19, 36)]
    shade_poly(im, stock, WOOD, light_dir=(-0.4, -0.9))

    # 4. Trigger & engraved brass trigger guard
    d.arc([(20, 33), (32, 43)], start=10, end=195, fill=ramp(GOLD, 0.35), width=2)
    d.line([(24, 34), (25, 38)], fill=ramp(STEEL, 0.25), width=2)

    # 5. Beveled octagonal Damascus-steel barrel
    barrel_top = [(16, 26), (44, 14), (45, 17), (17, 29)]
    barrel_bot = [(17, 29), (45, 17), (46, 21), (18, 33)]
    shade_poly(im, barrel_top, STEEL[:3], light_dir=(-0.3, -1.0))
    shade_poly(im, barrel_bot, STEEL[1:], light_dir=(-0.3, -1.0))
    # Specular crisp streak along barrel edge
    d.line([(18, 27), (43, 16)], fill=(255, 255, 255, 255))

    # 6. Ornate brass lock-plate, hammer & barrel bands
    lock = [(17, 30), (29, 25), (30, 32), (18, 36)]
    shade_poly(im, lock, GOLD)
    d.line([(22, 27), (19, 21), (22, 19)], fill=ramp(STEEL, 0.2), width=2)  # flintlock cock
    d.line([(33, 19), (35, 27)], fill=ramp(GOLD, 0.25), width=2)  # mid brass band
    d.line([(42, 14), (45, 23)], fill=ramp(GOLD, 0.15), width=3)  # flared muzzle band
    d.line([(43, 14), (46, 22)], fill=ramp(GOLD, 0.55), width=1)
    # Tiny engraved silver rivets
    for rx, ry in [(20, 33), (26, 30), (34, 23), (44, 18)]:
        d.point((rx, ry), fill=(255, 252, 224, 255))

    # 7. Dynamic volumetric muzzle blast & flying ember sparks
    puff_pts = [(46, 17), (53, 8), (52, 15), (60, 14), (54, 19), (60, 25), (51, 22), (52, 29), (47, 21)]
    d.polygon(puff_pts, fill=FIRE[3] + (255,))
    draw_spark(d, 52, 17, 9.5, FIRE[2] + (255,), FIRE[1] + (255,), FIRE[0] + (255,))
    d.point((57, 7), fill=FIRE[1] + (255,))
    d.point((61, 19), fill=FIRE[0] + (255,))
    d.point((56, 29), fill=FIRE[2] + (255,))
    return add_selout(im)


def draw_duel_64() -> Image.Image:
    """Crossed royal naval sabres with curved beveled blades, basket hilts & clash sparks."""
    im = new_img()
    d = ImageDraw.Draw(im)

    def draw_sabre(flip: bool):
        def fx(x):
            return (63 - x) if flip else x

        # Curved swept steel blade (outer bright, inner shade)
        blade_hi = [(fx(12), 11), (fx(18), 11), (fx(39), 34), (fx(42), 40), (fx(36), 40), (fx(16), 19)]
        blade_sh = [(fx(16), 19), (fx(36), 40), (fx(39), 42), (fx(32), 41), (fx(12), 18)]
        shade_poly(im, blade_hi, STEEL[:3], light_dir=(-0.6, -0.8) if not flip else (0.6, -0.8))
        shade_poly(im, blade_sh, STEEL[1:], light_dir=(-0.6, -0.8) if not flip else (0.6, -0.8))
        # Razor edge glint
        d.line([(fx(14), 12), (fx(37), 36)], fill=(255, 255, 255, 255))
        # Crimson-wrapped handle grip
        grip = [(fx(40), 42), (fx(45), 40), (fx(54), 50), (fx(49), 54)]
        shade_poly(im, grip, CRIMSON if not flip else [(124, 232, 214), (46, 168, 154), (24, 98, 92), (14, 54, 52)])
        # Diagonal brass wire wraps on grip
        for step in (0.28, 0.56, 0.82):
            gx = fx(int(42 + 10 * step))
            gy = int(42 + 10 * step)
            d.line([(gx - 2, gy + 2), (gx + 2, gy - 2)], fill=GOLD[1] + (255,))
        # Ornate golden crossguard & curved basket-hilt knuckle bow
        guard = [(fx(32), 44), (fx(46), 34), (fx(49), 37), (fx(35), 48)]
        shade_poly(im, guard, GOLD)
        d.arc([(min(fx(41), fx(53)), 39), (max(fx(41), fx(53)), 53)], start=280 if not flip else 120, end=70 if not flip else 250, fill=GOLD[1] + (255,), width=2)
        # Golden lion-head pommel
        px0, py0 = fx(52), 53
        d.ellipse([(px0 - 4, py0 - 4), (px0 + 4, py0 + 4)], fill=GOLD[2] + (255,))
        d.ellipse([(px0 - 3, py0 - 3), (px0 + 2, py0 + 2)], fill=GOLD[1] + (255,))
        d.point((px0 - 1, py0 - 1), fill=GOLD[0] + (255,))

    draw_sabre(False)
    draw_sabre(True)

    # Central dramatic clash starburst & flying sparks
    draw_spark(d, 31.5, 29, 10, FIRE[2] + (255,), FIRE[1] + (255,), FIRE[0] + (255,))
    for sx, sy in [(22, 18), (41, 17), (19, 34), (44, 33), (31, 13)]:
        d.ellipse([(sx - 1, sy - 1), (sx + 1, sy + 1)], fill=FIRE[1] + (255,))
    return add_selout(im)


def draw_dodge_64() -> Image.Image:
    """Carved mahogany ship's helm with brass hub, cyan gem & splashing ocean wave."""
    im = new_img()
    d = ImageDraw.Draw(im)
    cx, cy = 32, 28

    # 8 Turned wooden spokes & golden grip handles
    for i in range(8):
        ang = i * math.pi / 4
        x1, y1 = cx + math.cos(ang) * 23, cy + math.sin(ang) * 23
        xh, yh = cx + math.cos(ang) * 19, cy + math.sin(ang) * 19
        d.line([(cx, cy), (xh, yh)], fill=WOOD[1] + (255,), width=4)
        d.line([(cx, cy), (xh, yh)], fill=WOOD[0] + (255,), width=1)
        d.ellipse([(x1 - 2.5, y1 - 2.5), (x1 + 2.5, y1 + 2.5)], fill=GOLD[2] + (255,))
        d.ellipse([(x1 - 2, y1 - 2), (x1 + 1, y1 + 1)], fill=GOLD[1] + (255,))
        d.point((x1 - 1, y1 - 1), fill=GOLD[0] + (255,))

    # Beveled outer mahogany ring
    d.ellipse([(cx - 17, cy - 17), (cx + 17, cy + 17)], outline=WOOD[3] + (255,), width=6)
    d.ellipse([(cx - 16, cy - 16), (cx + 16, cy + 16)], outline=WOOD[1] + (255,), width=4)
    d.arc([(cx - 16, cy - 16), (cx + 16, cy + 16)], start=190, end=350, fill=WOOD[0] + (255,), width=2)
    d.ellipse([(cx - 13, cy - 13), (cx + 13, cy + 13)], outline=GOLD[2] + (255,), width=1)

    # Ornate brass center hub + cyan mascot jewel
    d.ellipse([(cx - 8, cy - 8), (cx + 8, cy + 8)], fill=GOLD[3] + (255,))
    d.ellipse([(cx - 7, cy - 7), (cx + 7, cy + 7)], fill=GOLD[1] + (255,))
    d.ellipse([(cx - 4, cy - 4), (cx + 4, cy + 4)], fill=GEM_CYAN[2] + (255,))
    d.ellipse([(cx - 3, cy - 3), (cx + 2, cy + 2)], fill=GEM_CYAN[1] + (255,))
    d.point((cx - 1, cy - 2), fill=GEM_CYAN[0] + (255,))

    # Dynamic curling turquoise ocean splash across bottom
    wave = [(5, 50), (12, 41), (20, 46), (29, 38), (37, 45), (46, 39), (54, 44), (59, 41), (57, 54), (7, 54)]
    shade_poly(im, wave, SEA, light_dir=(-0.2, -1.0))
    d.line([(6, 49), (12, 41), (20, 46), (29, 38), (37, 45), (46, 39), (54, 44), (58, 41)], fill=SEA[0] + (255,), width=2)
    for dx, dy in [(10, 38), (27, 34), (49, 35), (56, 38)]:
        d.ellipse([(dx - 1.5, dy - 1.5), (dx + 1.5, dy + 1.5)], fill=SEA[0] + (255,))
    return add_selout(im)


def draw_whiskey_64() -> Image.Image:
    """Faceted amber pirate rum decanter with wax seal, curved meniscus & embossed label."""
    im = new_img()
    d = ImageDraw.Draw(im)

    # Cork stopper & dripping crimson wax seal
    shade_poly(im, [(26, 7), (37, 7), (36, 15), (27, 15)], WOOD)
    d.polygon([(25, 13), (38, 13), (39, 17), (36, 19), (35, 16), (31, 21), (29, 16), (25, 17)], fill=CRIMSON[1] + (255,))
    d.line([(26, 13), (37, 13)], fill=CRIMSON[0] + (255,))

    # Bottle glass neck
    shade_poly(im, [(26, 16), (37, 16), (38, 25), (25, 25)], STEEL[:3], light_dir=(-1.0, 0.0))
    d.line([(28, 17), (28, 24)], fill=(255, 255, 255, 255), width=2)

    # Heavy faceted decanter shoulders & body filled with glowing amber rum
    body = [(25, 24), (38, 24), (46, 31), (47, 50), (42, 56), (21, 56), (16, 50), (17, 31)]
    shade_poly(im, body, RUM, light_dir=(-0.75, -0.5))
    # Bright golden liquid meniscus line
    d.arc([(18, 26), (45, 34)], start=180, end=0, fill=RUM[0] + (255,), width=2)
    # Curved glass specular reflection streak on left
    d.line([(20, 32), (19, 49)], fill=(255, 255, 248, 255), width=2)
    d.line([(23, 30), (22, 37)], fill=(255, 252, 224, 255))

    # Embossed parchment label with brass border & crimson cross
    lbl = [(20, 36), (43, 36), (43, 49), (20, 49)]
    shade_poly(im, lbl, PARCHMENT, light_dir=(-0.5, -0.8))
    d.rectangle([(20, 36), (43, 49)], outline=GOLD[2] + (255,), width=1)
    d.rectangle([(30, 38), (33, 47)], fill=CRIMSON[1] + (255,))
    d.rectangle([(27, 41), (36, 44)], fill=CRIMSON[1] + (255,))
    d.point((31, 41), fill=CRIMSON[0] + (255,))
    # Solid glass bottom base rim
    d.rectangle([(20, 52), (43, 55)], fill=RUM[3] + (255,))
    d.line([(21, 54), (42, 54)], fill=RUM[2] + (255,))
    return add_selout(im)


def draw_stockade_64() -> Image.Image:
    """Iron-bound oak ship brig window with gleaming cylindrical bars & heavy brass padlock."""
    im = new_img()
    d = ImageDraw.Draw(im)

    # Outer carved oak hatch frame
    shade_poly(im, [(8, 8), (55, 8), (55, 55), (8, 55)], WOOD)
    add_wood_grain(im, (8, 8, 55, 55), strength=10)
    # Recessed dark brig interior cavity
    d.rectangle([(15, 15), (48, 48)], fill=(18, 22, 34, 255))
    d.rectangle([(15, 15), (48, 17)], fill=(10, 12, 20, 255))

    # 3 Heavy cylindrical steel bars with specular ridge
    for bx in (21, 30, 39):
        shade_poly(im, [(bx, 15), (bx + 4, 15), (bx + 4, 48), (bx, 48)], STEEL, light_dir=(-1.0, 0.0))
        d.line([(bx + 1, 16), (bx + 1, 47)], fill=(255, 255, 255, 255))

    # Corner iron brackets + golden studs
    for bx, by in [(8, 8), (47, 8), (8, 47), (47, 47)]:
        d.rectangle([(bx, by), (bx + 8, by + 8)], fill=STEEL[3] + (255,))
        d.point((bx + 2, by + 2), fill=GOLD[1] + (255,))
        d.point((bx + 6, by + 6), fill=STEEL[1] + (255,))

    # Sculpted heavy brass padlock on lower-right bars
    d.arc([(33, 25), (47, 40)], start=180, end=0, fill=STEEL[0] + (255,), width=4)
    d.arc([(34, 26), (46, 39)], start=180, end=0, fill=STEEL[2] + (255,), width=1)
    shade_poly(im, [(31, 35), (49, 35), (49, 51), (31, 51)], GOLD)
    d.rectangle([(31, 35), (49, 51)], outline=GOLD[3] + (255,), width=1)
    d.line([(33, 37), (47, 37)], fill=GOLD[0] + (255,))
    # Crisp keyhole
    d.ellipse([(38, 39), (42, 43)], fill=OUTLINE)
    d.polygon([(39, 42), (41, 42), (42, 48), (38, 48)], fill=OUTLINE)
    return add_selout(im)


def draw_iron_plate_64() -> Image.Image:
    """Royal brushed-steel naval shield with raised golden compass crest & sapphire jewel."""
    im = new_img()
    d = ImageDraw.Draw(im)

    # Outer sculpted gold armor frame
    outer = [(12, 9), (51, 9), (51, 30), (42, 46), (32, 56), (21, 46), (12, 30)]
    shade_poly(im, outer, GOLD, light_dir=(-0.7, -0.7))

    # Brushed steel quartered inner plate
    tl = [(17, 14), (32, 14), (32, 30), (17, 30)]
    tr = [(32, 14), (46, 14), (46, 30), (32, 30)]
    bl = [(17, 30), (32, 30), (32, 50), (24, 42)]
    br = [(32, 30), (46, 30), (39, 42), (32, 50)]
    shade_poly(im, tl, STEEL[:3], light_dir=(-0.8, -0.8))
    shade_poly(im, tr, STEEL[1:4], light_dir=(-0.4, -0.8))
    shade_poly(im, bl, STEEL[1:4], light_dir=(-0.8, -0.4))
    shade_poly(im, br, STEEL[2:], light_dir=(-0.3, -0.3))

    # Diagonal bright specular sheen across upper-left steel
    d.line([(18, 17), (29, 28)], fill=(255, 255, 255, 255), width=2)
    d.line([(22, 15), (30, 23)], fill=(238, 246, 255, 255))

    # Embossed golden rivets around rim
    for rx, ry in [(19, 16), (44, 16), (19, 29), (44, 29), (32, 46)]:
        d.ellipse([(rx - 1.5, ry - 1.5), (rx + 1.5, ry + 1.5)], fill=GOLD[3] + (255,))
        d.point((rx - 1, ry - 1), fill=GOLD[0] + (255,))

    # Raised golden 4-point compass crest + glowing sapphire cabochon
    crest = [(32, 19), (35, 27), (43, 30), (35, 33), (32, 41), (29, 33), (21, 30), (29, 27)]
    shade_poly(im, crest, GOLD)
    d.ellipse([(27, 25), (37, 35)], fill=GEM_CYAN[3] + (255,))
    d.ellipse([(28, 26), (36, 34)], fill=GEM_CYAN[2] + (255,))
    d.ellipse([(29, 27), (33, 31)], fill=GEM_CYAN[1] + (255,))
    d.point((30, 28), fill=GEM_CYAN[0] + (255,))
    return add_selout(im)


LUXURY_6 = {
    "quickdraw": draw_quickdraw_64,
    "duel": draw_duel_64,
    "dodge": draw_dodge_64,
    "whiskey": draw_whiskey_64,
    "stockade": draw_stockade_64,
    "iron_plate": draw_iron_plate_64,
}


def main():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)

    qa = Image.new("RGBA", (6 * 136 + 24, 196), (16, 19, 27, 255))
    dr = ImageDraw.Draw(qa)

    for i, (name, fn) in enumerate(LUXURY_6.items()):
        im = fn()
        im.save(EXPORT_DIR / f"{name}.png")
        im.save(STUDIO_DIR / f"{name}.png")

        x = 18 + i * 136
        dr.rounded_rectangle((x, 12, x + 120, 180), radius=12, fill=(24, 29, 40, 255), outline=(228, 174, 52, 255), width=2)
        dr.rounded_rectangle((x + 12, 34, x + 108, 134), radius=9, fill=(38, 46, 64, 255), outline=(80, 94, 122, 255))
        # Display crisp 64x64 native art centered inside frame!
        qa.paste(im, (x + 28, 52), im)
        dr.text((x + 20, 148), name, fill=(246, 248, 252, 255))
        dr.text((x + 20, 162), "64x64 HQ", fill=(228, 174, 52, 255))

    qa.save(QA_PATH)
    print(f"Rendered {len(LUXURY_6)} luxury 64x64 cards -> {QA_PATH}")


if __name__ == "__main__":
    main()
