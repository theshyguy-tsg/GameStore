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
    GEM_CYAN,
    PARCHMENT,
    new_img,
    add_selout,
    shade_poly,
    draw_spark,
)

ROOT = Path(r"c:\Users\congk\bang")
EXPORT_DIR = ROOT / "web-preview" / "assets" / "characters"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "characters"
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_16_base_captains_qa.png")

SKIN_LIGHT = [(255, 224, 194), (236, 188, 146), (196, 142, 98), (146, 98, 62)]
SKIN_TAN = [(232, 184, 140), (198, 142, 96), (154, 102, 64), (108, 68, 40)]
SKIN_PALE = [(234, 240, 244), (192, 206, 218), (138, 158, 178), (88, 108, 128)]
SKIN_GHOST = [(210, 248, 250), (140, 214, 224), (82, 154, 174), (42, 92, 114)]
NAVY = [(108, 138, 178), (58, 86, 126), (32, 48, 78), (18, 26, 44)]
DARK = [(92, 96, 112), (56, 58, 72), (32, 34, 44), (18, 18, 26)]
TEAL = [(146, 232, 224), (62, 168, 162), (28, 108, 108), (16, 62, 68)]
PURPLE = [(196, 154, 248), (132, 82, 194), (78, 42, 126), (44, 22, 74)]
GREEN = [(164, 232, 168), (74, 168, 92), (36, 108, 56), (18, 62, 34)]
BROWN_H = [(152, 104, 62), (108, 68, 36), (68, 40, 20), (42, 24, 12)]
RED_H = [(240, 122, 84), (192, 64, 42), (128, 34, 24), (78, 18, 12)]
BLOND = [(255, 242, 184), (232, 192, 98), (182, 134, 54), (122, 82, 28)]
WHITE_H = [(252, 252, 255), (218, 224, 234), (162, 172, 190), (108, 118, 138)]


def draw_bust(
    *,
    skin=SKIN_LIGHT,
    coat=NAVY,
    trim=GOLD,
    hat="tricorn",
    hat_col=DARK,
    hair=BROWN_H,
    beard=None,
    mustache=False,
    eyepatch=False,
    monocle=False,
    scar=False,
    bandana=None,
    prop=None,
    bg_tint=(30, 42, 58),
    aura=None,
    female=False,
):
    im = new_img()
    d = ImageDraw.Draw(im)

    # Subtle rounded vignette badge background (matches crisp square seat frame)
    d.rounded_rectangle([3, 3, 60, 60], radius=10, fill=bg_tint + (255,), outline=trim[2], width=2)
    # Soft upper key highlight inside badge
    for r in range(22, 4, -3):
        c = tuple(min(255, bg_tint[i] + (24 - r) * 1) for i in range(3)) + (255,)
        d.ellipse([32 - r, 24 - r, 32 + r, 24 + r], fill=c)

    if aura:
        for dx, dy in ((-16, 18), (16, 18), (-18, 34), (18, 34)):
            draw_spark(d, 32 + dx, dy, 4, aura[2], aura[1], aura[0])

    # Coat / shoulders
    shade_poly(im, [(10, 60), (14, 43), (26, 39), (38, 39), (50, 43), (54, 60)], coat)
    # Inner shirt V-neck
    shade_poly(im, [(26, 40), (38, 40), (34, 54), (30, 54)], PARCHMENT)
    # Shoulder epaulettes / trim
    shade_poly(im, [(12, 43), (23, 40), (22, 46), (11, 48)], trim)
    shade_poly(im, [(41, 40), (52, 43), (53, 48), (42, 46)], trim)
    # Coat center buttons
    for by in (47, 53):
        d.ellipse([26, by, 28, by + 2], fill=trim[0])
        d.ellipse([36, by, 38, by + 2], fill=trim[0])

    # Neck
    shade_poly(im, [(28, 34), (36, 34), (36, 42), (28, 42)], skin)

    # Hair back (longer if female)
    if female:
        shade_poly(im, [(18, 22), (46, 22), (48, 45), (16, 45)], hair)
    else:
        shade_poly(im, [(20, 21), (44, 21), (44, 34), (20, 34)], hair)

    # Head face
    face_poly = [(22, 20), (42, 20), (42, 34), (37, 39), (27, 39), (22, 34)]
    shade_poly(im, face_poly, skin, (-0.7, -0.6))

    # Bandana under hat
    if bandana:
        shade_poly(im, [(20, 17), (44, 17), (43, 24), (21, 24)], bandana)
        shade_poly(im, [(42, 21), (50, 25), (46, 29), (41, 25)], bandana)

    # Eyes
    d.rectangle([26, 26, 29, 29], fill=(22, 20, 26, 255))
    d.rectangle([35, 26, 38, 29], fill=(22, 20, 26, 255))
    d.point((27, 27), fill=(255, 255, 255, 255))
    d.point((36, 27), fill=(255, 255, 255, 255))
    if female:
        d.line([(25, 25), (29, 25)], fill=hair[3], width=1)
        d.line([(35, 25), (39, 25)], fill=hair[3], width=1)
    else:
        d.line([(25, 24), (30, 24)], fill=hair[2], width=1)
        d.line([(34, 24), (39, 24)], fill=hair[2], width=1)

    # Eyepatch / Monocle / Scar
    if eyepatch:
        d.line([(22, 21), (42, 29)], fill=(18, 18, 24, 255), width=2)
        d.rectangle([25, 25, 31, 31], fill=(22, 22, 30, 255))
    if monocle:
        d.ellipse([33, 24, 41, 32], outline=GOLD[0], width=1)
        d.ellipse([34, 25, 40, 31], fill=(160, 232, 255, 110))
        d.line([(41, 29), (42, 42)], fill=GOLD[1], width=1)
    if scar:
        d.line([(24, 22), (28, 35)], fill=(186, 56, 60, 255), width=1)

    # Mouth / Mustache / Beard
    if beard == "full":
        shade_poly(im, [(21, 31), (43, 31), (40, 44), (32, 46), (24, 44)], hair)
        d.line([(28, 34), (36, 34)], fill=(255, 236, 214, 255), width=1)
    elif beard == "goatee":
        shade_poly(im, [(28, 34), (36, 34), (34, 42), (30, 42)], hair)
    else:
        d.line([(29, 34), (35, 34)], fill=(138, 62, 54, 255), width=1)
    if mustache:
        shade_poly(im, [(24, 31), (32, 30), (40, 31), (38, 34), (32, 32), (26, 34)], hair)

    # Hat styles
    if hat == "tricorn":
        shade_poly(im, [(10, 20), (32, 6), (54, 20), (46, 22), (18, 22)], hat_col)
        shade_poly(im, [(14, 19), (32, 10), (50, 19)], hat_col)
        d.line([(12, 20), (32, 7), (52, 20)], fill=trim[1], width=2)
        d.ellipse([29, 12, 35, 18], fill=trim[0])
    elif hat == "bicorn":
        shade_poly(im, [(8, 21), (20, 8), (44, 8), (56, 21), (44, 23), (20, 23)], hat_col)
        d.line([(10, 20), (20, 9), (44, 9), (54, 20)], fill=trim[0], width=2)
        d.rectangle([29, 12, 35, 18], fill=CRIMSON[1])
    elif hat == "helmet":
        shade_poly(im, [(18, 23), (21, 9), (43, 9), (46, 23)], STEEL)
        shade_poly(im, [(29, 9), (35, 9), (35, 22), (29, 22)], trim)
        d.rectangle([18, 19, 46, 23], fill=STEEL[1])
    elif hat == "hood":
        shade_poly(im, [(14, 34), (16, 10), (32, 5), (48, 10), (50, 34), (43, 21), (21, 21)], hat_col)
    elif hat == "cap":
        shade_poly(im, [(18, 20), (22, 10), (42, 10), (46, 20)], hat_col)
        shade_poly(im, [(16, 19), (48, 19), (46, 23), (18, 23)], DARK)
        d.rectangle([29, 13, 35, 17], fill=trim[0])
    elif hat == "hair_only":
        shade_poly(im, [(18, 22), (24, 10), (40, 10), (46, 22), (40, 18), (24, 18)], hair)
    elif hat == "tophat":
        shade_poly(im, [(20, 18), (22, 4), (42, 4), (44, 18)], hat_col)
        shade_poly(im, [(13, 18), (51, 18), (50, 22), (14, 22)], hat_col)
        shade_poly(im, [(21, 14), (43, 14), (43, 18), (21, 18)], trim)

    # Signature small prop in foreground corner
    if prop == "shield":
        shade_poly(im, [(44, 38), (56, 38), (55, 50), (50, 56), (45, 50)], STEEL)
        d.ellipse([48, 43, 52, 47], fill=GEM_CYAN[0])
    elif prop == "card":
        d.rectangle([45, 36, 56, 52], fill=PARCHMENT[0], outline=CRIMSON[1], width=1)
        d.ellipse([48, 41, 53, 46], fill=CRIMSON[1])
    elif prop == "pistols":
        shade_poly(im, [(6, 44), (16, 40), (18, 44), (8, 48)], STEEL)
        shade_poly(im, [(58, 44), (48, 40), (46, 44), (56, 48)], STEEL)
    elif prop == "coin":
        d.ellipse([44, 40, 56, 52], fill=GOLD[1], outline=GOLD[3], width=1)
        d.point((48, 44), fill=GOLD[0])
    elif prop == "spyglass":
        shade_poly(im, [(42, 48), (55, 36), (58, 40), (45, 52)], GOLD)
        d.ellipse([52, 35, 58, 41], fill=GEM_CYAN[0])
    elif prop == "cross":
        d.rectangle([47, 38, 53, 54], fill=CRIMSON[1])
        d.rectangle([43, 43, 57, 49], fill=CRIMSON[1])
    elif prop == "crow":
        shade_poly(im, [(6, 38), (16, 32), (22, 38), (18, 46), (8, 46)], DARK)
        d.point((15, 36), fill=GOLD[0])
    elif prop == "cannon":
        shade_poly(im, [(42, 42), (58, 38), (59, 46), (43, 50)], STEEL)
        draw_spark(d, 58, 41, 3, FIRE[2], FIRE[1], FIRE[0])
    elif prop == "smoke":
        d.ellipse([4, 44, 18, 56], fill=(164, 184, 200, 210))
        d.ellipse([46, 44, 60, 56], fill=(164, 184, 200, 210))

    return add_selout(im)


CAPTAINS = [
    ("base_iron_bart", "Bart Vỏ Sắt", dict(skin=SKIN_TAN, coat=DARK, trim=STEEL, hat="helmet", hat_col=STEEL, hair=BROWN_H, beard="goatee", prop="shield", bg_tint=(38, 46, 58))),
    ("base_ace_jack", "Jack Bài Át", dict(skin=SKIN_LIGHT, coat=CRIMSON, trim=GOLD, hat="tophat", hat_col=DARK, hair=DARK, mustache=True, prop="card", bg_tint=(58, 28, 32))),
    ("base_twin_janet", "Janet Hai Nòng", dict(skin=SKIN_LIGHT, coat=NAVY, trim=GOLD, hat="tricorn", hat_col=DARK, hair=RED_H, female=True, prop="pistols", bg_tint=(36, 34, 58))),
    ("base_dust_stranger", "Gringa Đạo Chích", dict(skin=SKIN_PALE, coat=DARK, trim=STEEL, hat="hood", hat_col=DARK, hair=DARK, eyepatch=True, prop="smoke", bg_tint=(30, 38, 44))),
    ("base_pickpocket_jesse", "Jesse Hai Ngón", dict(skin=SKIN_TAN, coat=TEAL, trim=GOLD, hat="cap", hat_col=TEAL, hair=BROWN_H, scar=True, prop="coin", bg_tint=(24, 52, 54))),
    ("base_ironclad_jules", "Jules Giáp Thép", dict(skin=SKIN_LIGHT, coat=NAVY, trim=STEEL, hat="helmet", hat_col=STEEL, hair=WHITE_H, beard="full", prop="shield", bg_tint=(28, 42, 62))),
    ("base_sharp_carl", "Carl Hoa Tiêu", dict(skin=SKIN_LIGHT, coat=NAVY, trim=GOLD, hat="bicorn", hat_col=NAVY, hair=BLOND, monocle=True, prop="spyglass", bg_tint=(26, 48, 66))),
    ("base_lucky_earl", "Earl May Mắn", dict(skin=SKIN_LIGHT, coat=GREEN, trim=GOLD, hat="tricorn", hat_col=GREEN, hair=BLOND, mustache=True, prop="coin", bg_tint=(26, 52, 38))),
    ("base_ghost_paul", "Paul Tàu Ma", dict(skin=SKIN_GHOST, coat=TEAL, trim=GEM_CYAN, hat="tricorn", hat_col=DARK, hair=WHITE_H, aura=GEM_CYAN, bg_tint=(18, 42, 52))),
    ("base_vulture_pedro", "Pedro Bốc Mộ", dict(skin=SKIN_TAN, coat=BROWN_H, trim=GOLD, hat="cap", hat_col=BROWN_H, hair=DARK, beard="goatee", eyepatch=True, prop="crow", bg_tint=(48, 34, 24))),
    ("base_hawk_rose", "Rose Mắt Ưng", dict(skin=SKIN_LIGHT, coat=CRIMSON, trim=GOLD, hat="hair_only", hair=DARK, female=True, prop="spyglass", bg_tint=(56, 26, 36))),
    ("base_doc_sid", "Bác Sĩ Sid", dict(skin=SKIN_PALE, coat=WHITE_H, trim=CRIMSON, hat="tophat", hat_col=NAVY, hair=WHITE_H, monocle=True, mustache=True, prop="cross", bg_tint=(42, 36, 44))),
    ("base_heavy_slab", "Slab Pháo Nặng", dict(skin=SKIN_TAN, coat=DARK, trim=GOLD, hat="bicorn", hat_col=DARK, hair=RED_H, beard="full", scar=True, prop="cannon", bg_tint=(52, 30, 22))),
    ("base_empty_suzy", "Suzy Tay Trắng", dict(skin=SKIN_LIGHT, coat=PURPLE, trim=GOLD, hat="tricorn", hat_col=PURPLE, hair=BLOND, female=True, prop="card", bg_tint=(44, 28, 58))),
    ("base_crow_sam", "Sam Nhặt Xác", dict(skin=SKIN_PALE, coat=DARK, trim=PURPLE, hat="hood", hat_col=DARK, hair=DARK, prop="crow", bg_tint=(32, 26, 44))),
    ("base_wild_willy", "Willy Nổi Loạn", dict(skin=SKIN_TAN, coat=CRIMSON, trim=GOLD, hat="hair_only", hair=RED_H, bandana=CRIMSON, beard="goatee", scar=True, prop="pistols", bg_tint=(58, 24, 22))),
]


def main():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    cols, rows = 4, 4
    cell = 112
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (22, 16, 12, 255))
    sd = ImageDraw.Draw(sheet)

    for idx, (cid, name_vi, kw) in enumerate(CAPTAINS):
        im = draw_bust(**kw)
        im.save(EXPORT_DIR / f"{cid}.png")
        im.save(STUDIO_DIR / f"{cid}.png")

        cx = (idx % cols) * cell
        cy = (idx // cols) * cell
        sd.rectangle([cx + 4, cy + 4, cx + cell - 4, cy + cell - 4], fill=(34, 24, 18, 255), outline=(198, 148, 66, 255), width=2)
        sheet.alpha_composite(im, (cx + (cell - SIZE) // 2, cy + 14))
        sd.text((cx + 10, cy + cell - 20), cid.replace("base_", ""), fill=(243, 224, 181, 255))
        print(f"OK {cid} ({name_vi})")

    sheet.save(QA_PATH)
    print(f"QA_SHEET={QA_PATH}")


if __name__ == "__main__":
    main()
