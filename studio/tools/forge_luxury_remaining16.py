import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).parent))
from forge_luxury_cards import (
    SIZE,
    GOLD,
    STEEL,
    WOOD,
    CRIMSON,
    SEA,
    FIRE,
    RUM,
    GEM_CYAN,
    PARCHMENT,
    new_img,
    add_selout,
    shade_poly,
    add_wood_grain,
    draw_spark,
    ramp,
)

ROOT = Path(r"c:\Users\congk\bang")
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_luxury_remaining16_qa.png")

TEAL_SAIL = [(248, 244, 232), (222, 212, 188), (176, 162, 136), (118, 108, 92)]
KRAKEN = [(255, 132, 152), (206, 52, 86), (132, 24, 58), (68, 12, 34)]
IRON = [(178, 190, 206), (118, 128, 144), (66, 74, 88), (34, 38, 48)]
ROPE = [(228, 192, 130), (186, 142, 82), (134, 94, 48), (86, 56, 26)]
GREEN = [(176, 248, 192), (76, 204, 122), (34, 138, 76), (18, 78, 44)]


def draw_rustle_64():
    """Boarding axe splitting a bound oak plank."""
    im = new_img()
    # Cracked wooden plank behind
    shade_poly(im, [(10, 34), (30, 30), (28, 46), (12, 50)], WOOD)
    shade_poly(im, [(36, 28), (54, 26), (52, 42), (34, 46)], WOOD)
    add_wood_grain(im, (10, 26, 54, 52), 14)
    d = ImageDraw.Draw(im)
    # Dark split crack between planks
    d.line([(29, 31), (34, 38), (31, 46)], fill=(38, 18, 10, 255), width=2)
    # Axe oak handle diagonal
    shade_poly(im, [(16, 54), (21, 56), (48, 18), (43, 15)], WOOD)
    add_wood_grain(im, (16, 15, 48, 56), 10)
    # Brass grip collar
    shade_poly(im, [(17, 50), (22, 53), (26, 48), (21, 45)], GOLD)
    # Curved steel axe head
    shade_poly(im, [(28, 12), (46, 14), (49, 25), (38, 34), (24, 28), (21, 18)], STEEL, (-0.8, -0.6))
    # Bright sharp edge
    d.line([(21, 19), (25, 29), (37, 34)], fill=(248, 252, 255, 255), width=2)
    # Gold stud on axe cheek
    shade_poly(im, [(38, 17), (43, 18), (43, 22), (38, 22)], GOLD)
    draw_spark(d, 26, 30, 5, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_snatch_64():
    """Iron grappling hook with coiled hemp rope."""
    im = new_img()
    d = ImageDraw.Draw(im)
    # Coiled rope at bottom
    for dy, w in ((48, 18), (44, 16), (40, 14)):
        d.ellipse([32 - w, dy - 4, 32 + w, dy + 4], fill=ROPE[2], outline=ROPE[3], width=1)
        d.arc([32 - w + 1, dy - 3, 32 + w - 1, dy + 3], 190, 350, fill=ROPE[0], width=1)
    # Main vertical steel shank
    shade_poly(im, [(30, 14), (34, 14), (35, 39), (29, 39)], STEEL)
    # Top brass shackle ring
    d.ellipse([26, 6, 38, 17], outline=GOLD[1], width=3)
    d.arc([27, 7, 37, 16], 180, 310, fill=GOLD[0], width=1)
    # 3 grappling curved prongs
    shade_poly(im, [(30, 34), (18, 34), (11, 26), (14, 18), (18, 22), (16, 28), (22, 31), (30, 30)], STEEL)
    shade_poly(im, [(34, 34), (46, 34), (53, 26), (50, 18), (46, 22), (48, 28), (42, 31), (34, 30)], STEEL)
    shade_poly(im, [(29, 36), (35, 36), (33, 46), (31, 46)], IRON)
    draw_spark(d, 14, 19, 3, GEM_CYAN[2], GEM_CYAN[1], GEM_CYAN[0])
    draw_spark(d, 50, 19, 3, GEM_CYAN[2], GEM_CYAN[1], GEM_CYAN[0])
    return add_selout(im)


def draw_trading_post_64():
    """Open brass-trimmed treasure chest brimming with gold coins."""
    im = new_img()
    # Open lid behind
    shade_poly(im, [(12, 16), (52, 16), (54, 29), (10, 29)], WOOD)
    add_wood_grain(im, (10, 16, 54, 29), 12)
    shade_poly(im, [(12, 15), (52, 15), (52, 19), (12, 19)], GOLD)
    shade_poly(im, [(10, 26), (54, 26), (54, 29), (10, 29)], GOLD)
    # Mound of gold coins + gems
    d = ImageDraw.Draw(im)
    d.ellipse([15, 22, 49, 36], fill=GOLD[2])
    for cx, cy in ((22, 26), (29, 24), (36, 25), (42, 27), (25, 29), (33, 28), (39, 30), (19, 30)):
        d.ellipse([cx - 4, cy - 3, cx + 4, cy + 3], fill=GOLD[1], outline=GOLD[3])
        d.point((cx - 1, cy - 1), fill=GOLD[0])
    # Cyan gem center
    shade_poly(im, [(32, 20), (37, 25), (32, 30), (27, 25)], GEM_CYAN)
    # Lower wooden chest box
    shade_poly(im, [(10, 31), (54, 31), (52, 52), (12, 52)], WOOD)
    add_wood_grain(im, (10, 31, 54, 52), 14)
    # Brass vertical straps & lock plate
    shade_poly(im, [(10, 31), (54, 31), (54, 35), (10, 35)], GOLD)
    shade_poly(im, [(12, 48), (52, 48), (52, 52), (12, 52)], GOLD)
    shade_poly(im, [(16, 31), (20, 31), (20, 52), (16, 52)], GOLD)
    shade_poly(im, [(44, 31), (48, 31), (48, 52), (44, 52)], GOLD)
    shade_poly(im, [(28, 30), (36, 30), (36, 40), (28, 40)], GOLD)
    d.rectangle([31, 33, 33, 37], fill=(42, 24, 10, 255))
    draw_spark(d, 32, 18, 4, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_stampede_64():
    """Rising Kraken crimson tentacles bursting from dark sea foam."""
    im = new_img()
    # Tentacle left
    shade_poly(im, [(12, 46), (10, 28), (15, 16), (22, 14), (20, 22), (17, 30), (22, 46)], KRAKEN)
    # Tentacle center tallest
    shade_poly(im, [(26, 48), (24, 24), (30, 8), (40, 10), (42, 18), (35, 16), (33, 26), (38, 48)], KRAKEN)
    # Tentacle right
    shade_poly(im, [(42, 46), (44, 30), (52, 20), (55, 28), (48, 36), (50, 46)], KRAKEN)
    d = ImageDraw.Draw(im)
    # Pale suction cups along tentacles
    for cx, cy in ((14, 24), (15, 32), (17, 40), (29, 16), (28, 25), (30, 35), (49, 28), (47, 36)):
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 198, 206, 255), outline=(92, 18, 38, 255))
    # Swirling sea foam base
    shade_poly(im, [(6, 48), (16, 41), (26, 45), (38, 40), (50, 44), (58, 48), (56, 55), (8, 55)], SEA)
    d.arc([12, 42, 28, 52], 190, 340, fill=SEA[0], width=2)
    d.arc([32, 41, 50, 52], 190, 340, fill=SEA[0], width=2)
    draw_spark(d, 38, 12, 3, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_mail_coach_64():
    """Supply crate with rolled parchment scrolls and crimson wax seal."""
    im = new_img()
    # Wooden supply crate
    shade_poly(im, [(12, 26), (52, 26), (52, 54), (12, 54)], WOOD)
    add_wood_grain(im, (12, 26, 52, 54), 12)
    # Brass corner brackets
    for x, y in ((12, 26), (44, 26), (12, 46), (44, 46)):
        shade_poly(im, [(x, y), (x + 8, y), (x + 8, y + 8), (x, y + 8)], GOLD)
    # Diagonal wood cross brace
    shade_poly(im, [(18, 50), (24, 50), (46, 30), (40, 30)], WOOD)
    # Two rolled parchment scrolls sticking out top
    shade_poly(im, [(18, 10), (30, 10), (30, 30), (18, 30)], PARCHMENT)
    shade_poly(im, [(33, 14), (45, 14), (45, 30), (33, 30)], PARCHMENT)
    d = ImageDraw.Draw(im)
    d.ellipse([18, 8, 30, 14], fill=PARCHMENT[2], outline=PARCHMENT[1])
    d.ellipse([33, 12, 45, 18], fill=PARCHMENT[2], outline=PARCHMENT[1])
    # Red ribbon & wax seal on front
    shade_poly(im, [(27, 26), (37, 26), (37, 46), (27, 46)], CRIMSON)
    d.ellipse([26, 34, 38, 46], fill=CRIMSON[1], outline=CRIMSON[3])
    d.ellipse([28, 36, 35, 43], fill=CRIMSON[0])
    draw_spark(d, 32, 39, 3, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_volley_fire_64():
    """Triple broadside bronze cannon salvo with blazing muzzle flashes."""
    im = new_img()
    d = ImageDraw.Draw(im)
    for i, (ox, oy) in enumerate(((10, 12), (8, 28), (10, 44))):
        # Cannon barrel
        shade_poly(im, [(ox, oy), (ox + 26, oy - 2), (ox + 26, oy + 10), (ox, oy + 8)], STEEL, (-0.5, -0.8))
        # Brass muzzle band & breech ring
        shade_poly(im, [(ox + 22, oy - 3), (ox + 27, oy - 3), (ox + 27, oy + 11), (ox + 22, oy + 11)], GOLD)
        shade_poly(im, [(ox + 2, oy - 1), (ox + 6, oy - 1), (ox + 6, oy + 9), (ox + 2, oy + 9)], GOLD)
        # Blazing muzzle flash
        fx, fy = ox + 34, oy + 4
        shade_poly(im, [(fx - 6, fy), (fx + 4, fy - 7), (fx + 14, fy), (fx + 4, fy + 7)], FIRE)
        draw_spark(d, fx + 8, fy, 4, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_watering_hole_64():
    """Warm brass harbor lantern glowing above calm sea waves."""
    im = new_img()
    d = ImageDraw.Draw(im)
    # Top hanging ring
    d.ellipse([26, 4, 38, 15], outline=GOLD[1], width=3)
    # Lantern peaked brass hood
    shade_poly(im, [(18, 21), (32, 11), (46, 21)], GOLD)
    shade_poly(im, [(16, 21), (48, 21), (48, 25), (16, 25)], GOLD)
    # Warm glowing glass chamber
    shade_poly(im, [(20, 25), (44, 25), (42, 43), (22, 43)], FIRE, (0, -1))
    # Brass lantern ribs
    shade_poly(im, [(20, 25), (23, 25), (24, 43), (21, 43)], GOLD)
    shade_poly(im, [(41, 25), (44, 25), (43, 43), (40, 43)], GOLD)
    shade_poly(im, [(31, 25), (33, 25), (33, 43), (31, 43)], GOLD)
    # Base plinth
    shade_poly(im, [(17, 43), (47, 43), (45, 48), (19, 48)], GOLD)
    # Calm glowing harbor wave below
    shade_poly(im, [(10, 50), (24, 47), (40, 47), (54, 50), (50, 55), (14, 55)], SEA)
    # Healing heart gleam inside lantern
    draw_spark(d, 32, 34, 5, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_express_line_64():
    """Royal galleon with billowing cream sails and crimson pennant."""
    im = new_img()
    # Calm sea trough
    shade_poly(im, [(6, 46), (20, 44), (44, 44), (58, 46), (54, 54), (10, 54)], SEA)
    # Wooden hull
    shade_poly(im, [(12, 36), (52, 36), (48, 47), (16, 47)], WOOD)
    add_wood_grain(im, (12, 36, 52, 47), 10)
    # Gold gunwale trim
    shade_poly(im, [(12, 36), (52, 36), (52, 39), (12, 39)], GOLD)
    # Main mast
    shade_poly(im, [(30, 8), (34, 8), (34, 38), (30, 38)], WOOD)
    # Two billowing sails
    shade_poly(im, [(18, 18), (46, 18), (50, 33), (14, 33)], TEAL_SAIL, (-0.8, -0.5))
    shade_poly(im, [(23, 10), (41, 10), (43, 18), (21, 18)], TEAL_SAIL, (-0.8, -0.5))
    # Royal red cross emblem on main sail
    d = ImageDraw.Draw(im)
    d.rectangle([30, 21, 34, 30], fill=CRIMSON[1])
    d.rectangle([27, 24, 37, 27], fill=CRIMSON[1])
    # Streaming crimson pennant
    shade_poly(im, [(33, 6), (48, 8), (44, 11), (48, 13), (33, 12)], CRIMSON)
    draw_spark(d, 48, 39, 3, GOLD[2], GOLD[1], GOLD[0])
    return add_selout(im)


def draw_frontier_six_64():
    """Twin-barrel naval deck cannon on oak carriage (Range 2)."""
    im = new_img()
    # Two parallel barrels angled slightly up-right
    shade_poly(im, [(14, 24), (50, 14), (52, 21), (16, 31)], STEEL, (-0.5, -0.9))
    shade_poly(im, [(18, 32), (54, 22), (56, 29), (20, 39)], STEEL, (-0.5, -0.9))
    # Brass reinforcement bands
    shade_poly(im, [(45, 13), (50, 12), (53, 22), (48, 23)], GOLD)
    shade_poly(im, [(49, 21), (54, 20), (57, 30), (52, 31)], GOLD)
    # Wooden carriage & wheel
    shade_poly(im, [(12, 34), (40, 34), (42, 46), (10, 46)], WOOD)
    add_wood_grain(im, (10, 34, 42, 46), 12)
    d = ImageDraw.Draw(im)
    for cx in (18, 36):
        d.ellipse([cx - 8, 40, cx + 8, 56], fill=WOOD[2], outline=GOLD[2], width=2)
        d.ellipse([cx - 3, 45, cx + 3, 51], fill=GOLD[1])
    draw_spark(d, 55, 18, 3, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_twin_iron_64():
    """Rotary brass-and-steel swivel Gatling gun with crank."""
    im = new_img()
    # 3 rotary steel barrels
    for oy in (20, 26, 32):
        shade_poly(im, [(20, oy), (56, oy), (56, oy + 4), (20, oy + 4)], STEEL, (-0.3, -1))
    # Heavy brass muzzle collar & breech drum
    shade_poly(im, [(48, 18), (53, 18), (53, 38), (48, 38)], GOLD)
    shade_poly(im, [(18, 17), (32, 17), (32, 39), (18, 39)], GOLD)
    # Steel feed hopper on top
    shade_poly(im, [(21, 9), (29, 9), (29, 18), (21, 18)], IRON)
    # Brass tripod pedestal
    shade_poly(im, [(25, 39), (31, 39), (31, 49), (25, 49)], GOLD)
    shade_poly(im, [(14, 54), (26, 46), (30, 46), (18, 54)], WOOD)
    shade_poly(im, [(38, 54), (30, 46), (26, 46), (34, 54)], WOOD)
    # Side crank
    d = ImageDraw.Draw(im)
    d.line([(18, 28), (10, 28), (10, 36)], fill=GOLD[1], width=3)
    draw_spark(d, 57, 28, 4, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_brass_spyglass_64():
    """Telescoping antique brass spyglass with glowing cyan lens."""
    im = new_img()
    # 3 telescoping segments diagonal
    shade_poly(im, [(10, 44), (24, 34), (30, 41), (16, 51)], GOLD)
    shade_poly(im, [(22, 33), (38, 21), (45, 30), (29, 42)], GOLD)
    # Leather wrapped mid grip
    shade_poly(im, [(25, 31), (35, 23), (42, 32), (32, 40)], WOOD)
    add_wood_grain(im, (25, 23, 42, 40), 10)
    # Large front brass bell
    shade_poly(im, [(36, 19), (50, 9), (58, 20), (44, 30)], GOLD)
    # Cyan crystal lens
    d = ImageDraw.Draw(im)
    d.ellipse([44, 10, 58, 24], fill=GEM_CYAN[1], outline=GOLD[0], width=2)
    d.arc([46, 12, 56, 22], 190, 300, fill=GEM_CYAN[0], width=2)
    draw_spark(d, 52, 16, 4, GEM_CYAN[2], GEM_CYAN[1], GEM_CYAN[0])
    return add_selout(im)


def draw_powder_keg_64():
    """Spiked cast-iron naval sea mine with glowing red fuse spark."""
    im = new_img()
    d = ImageDraw.Draw(im)
    # 8 spiked horns radiating around mine
    for k in range(8):
        ang = k * math.pi / 4
        x0, y0 = 32 + math.cos(ang) * 14, 34 + math.sin(ang) * 14
        x1, y1 = 32 + math.cos(ang) * 24, 34 + math.sin(ang) * 24
        px, py = -math.sin(ang) * 3.5, math.cos(ang) * 3.5
        shade_poly(im, [(x0 - px, y0 - py), (x0 + px, y0 + py), (x1, y1)], GOLD if k % 2 else IRON)
    # Round cast-iron body
    d.ellipse([16, 18, 48, 50], fill=IRON[2], outline=IRON[3], width=2)
    d.ellipse([19, 21, 41, 43], fill=IRON[1])
    d.ellipse([22, 23, 33, 33], fill=IRON[0])
    # Center brass ring + crimson warning jewel
    d.ellipse([26, 28, 38, 40], fill=GOLD[2], outline=GOLD[3])
    d.ellipse([29, 31, 35, 37], fill=CRIMSON[0])
    # Top burning fuse spark
    draw_spark(d, 32, 11, 5, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_saddle_horse_64():
    """Billowing square sail on oak yardarm with crisp ocean wind swirls."""
    im = new_img()
    # Oak mast & yardarm
    shade_poly(im, [(30, 8), (34, 8), (34, 54), (30, 54)], WOOD)
    shade_poly(im, [(10, 14), (54, 14), (54, 18), (10, 18)], WOOD)
    # Billowing cream sail
    shade_poly(im, [(14, 18), (50, 18), (55, 34), (48, 46), (18, 44), (22, 32)], TEAL_SAIL, (-0.8, -0.4))
    # Subtle gold stripe across sail
    shade_poly(im, [(20, 31), (53, 31), (52, 35), (19, 35)], GOLD)
    # Wind swirls
    d = ImageDraw.Draw(im)
    d.arc([6, 24, 24, 34], 160, 350, fill=SEA[0], width=2)
    d.arc([4, 34, 20, 44], 150, 330, fill=SEA[1], width=2)
    d.arc([38, 44, 58, 54], 180, 355, fill=SEA[0], width=2)
    return add_selout(im)


def draw_long_repeater_64():
    """Heavy long-barrel royal 12-pounder cannon with brass bands."""
    im = new_img()
    # Long tapered steel barrel
    shade_poly(im, [(10, 30), (54, 16), (56, 24), (12, 41)], STEEL, (-0.5, -0.9))
    # 3 antique brass bands
    for pts in (
        [(18, 28), (22, 26), (25, 36), (21, 38)],
        [(33, 23), (37, 21), (40, 31), (36, 33)],
        [(49, 17), (54, 15), (57, 25), (52, 27)],
    ):
        shade_poly(im, pts, GOLD)
    # Oak carriage & spoke wheel
    shade_poly(im, [(10, 38), (38, 38), (40, 48), (8, 48)], WOOD)
    add_wood_grain(im, (8, 38, 40, 48), 12)
    d = ImageDraw.Draw(im)
    d.ellipse([14, 38, 34, 58], fill=WOOD[2], outline=GOLD[1], width=3)
    d.ellipse([21, 45, 27, 51], fill=GOLD[0])
    d.line([(24, 39), (24, 57)], fill=GOLD[2], width=1)
    d.line([(15, 48), (33, 48)], fill=GOLD[2], width=1)
    # Royal red recoil rope ring
    d.ellipse([7, 33, 13, 39], fill=CRIMSON[1], outline=GOLD[1])
    draw_spark(d, 56, 19, 3, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_cavalry_carbine_64():
    """Sleek bronze-and-gold bow culverin cannon."""
    im = new_img()
    # Sleek bronze barrel
    shade_poly(im, [(10, 32), (56, 18), (58, 23), (12, 40)], GOLD, (-0.5, -0.9))
    # Dark steel flared muzzle
    shade_poly(im, [(50, 19), (56, 17), (59, 24), (53, 26)], IRON)
    # Carved wooden ship bow stock below
    shade_poly(im, [(8, 38), (36, 38), (44, 48), (12, 50)], WOOD)
    add_wood_grain(im, (8, 38, 44, 50), 14)
    # Crimson royal sash accent
    shade_poly(im, [(16, 40), (30, 40), (32, 46), (14, 46)], CRIMSON)
    d = ImageDraw.Draw(im)
    d.ellipse([20, 41, 26, 45], fill=GOLD[0])
    draw_spark(d, 57, 19, 4, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


def draw_buffalo_rifle_64():
    """Massive stubby brass-hooped sea mortar with glowing shell (Range 5)."""
    im = new_img()
    # Heavy tilted mortar drum
    shade_poly(im, [(16, 36), (40, 12), (54, 26), (30, 50)], IRON, (-0.7, -0.7))
    # Two heavy antique brass hoops
    shade_poly(im, [(20, 31), (41, 10), (45, 14), (24, 35)], GOLD)
    shade_poly(im, [(28, 39), (49, 18), (53, 22), (32, 43)], GOLD)
    # Oak stepped carriage bed
    shade_poly(im, [(10, 44), (48, 44), (52, 54), (8, 54)], WOOD)
    add_wood_grain(im, (8, 44, 52, 54), 14)
    # Big glowing cannonball peeking out muzzle
    d = ImageDraw.Draw(im)
    d.ellipse([38, 8, 54, 24], fill=IRON[1], outline=IRON[3], width=2)
    d.ellipse([41, 11, 47, 17], fill=IRON[0])
    # Huge dramatic fuse spark
    draw_spark(d, 52, 9, 5, FIRE[2], FIRE[1], FIRE[0])
    return add_selout(im)


JOBS = [
    ("rustle", draw_rustle_64),
    ("snatch", draw_snatch_64),
    ("trading_post", draw_trading_post_64),
    ("stampede", draw_stampede_64),
    ("mail_coach", draw_mail_coach_64),
    ("volley_fire", draw_volley_fire_64),
    ("watering_hole", draw_watering_hole_64),
    ("express_line", draw_express_line_64),
    ("frontier_six", draw_frontier_six_64),
    ("twin_iron", draw_twin_iron_64),
    ("brass_spyglass", draw_brass_spyglass_64),
    ("powder_keg", draw_powder_keg_64),
    ("saddle_horse", draw_saddle_horse_64),
    ("long_repeater", draw_long_repeater_64),
    ("cavalry_carbine", draw_cavalry_carbine_64),
    ("buffalo_rifle", draw_buffalo_rifle_64),
]


def main():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    cols, rows = 4, 4
    cell = 112
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (30, 18, 12, 255))
    sd = ImageDraw.Draw(sheet)

    for idx, (cid, fn) in enumerate(JOBS):
        im = fn()
        im.save(EXPORT_DIR / f"{cid}.png")
        im.save(STUDIO_DIR / f"{cid}.png")

        cx = (idx % cols) * cell
        cy = (idx // cols) * cell
        sd.rectangle([cx + 4, cy + 4, cx + cell - 4, cy + cell - 4], fill=(42, 26, 17, 255), outline=(198, 148, 66, 255), width=2)
        up = im.resize((SIZE, SIZE), Image.NEAREST)
        sheet.alpha_composite(up, (cx + (cell - SIZE) // 2, cy + 14))
        sd.text((cx + 10, cy + cell - 20), cid, fill=(243, 224, 181, 255))
        print(f"OK {cid} ({SIZE}x{SIZE})")

    sheet.save(QA_PATH)
    print(f"QA_SHEET={QA_PATH}")


if __name__ == "__main__":
    main()
