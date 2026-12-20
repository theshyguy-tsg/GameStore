import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_iconic_characters as base

ROOT = Path(r"c:\Users\congk\bang")
OUT_DIRS = [
    ROOT / "studio" / "assets" / "characters",
    ROOT / "studio" / "public" / "assets" / "characters",
    ROOT / "web-preview" / "assets" / "characters",
]
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_16_animated_captains_qa.png")

N_FRAMES = 12
FRAME_MS = 120

INK = (12, 16, 26, 255)
WHITE = (252, 252, 248, 255)
GOLD_DK = (154, 104, 24, 255)
GOLD = (226, 174, 58, 255)
GOLD_HI = (252, 224, 128, 255)
GOLD_SP = (255, 248, 210, 255)
STEEL_DK = (62, 74, 92, 255)
STEEL = (132, 150, 174, 255)
STEEL_HI = (212, 228, 244, 255)
RED_DK = (130, 28, 34, 255)
RED = (198, 48, 54, 255)
RED_HI = (242, 98, 92, 255)
NAVY_DK = (14, 28, 54, 255)
NAVY = (26, 54, 96, 255)
NAVY_HI = (56, 98, 154, 255)
DARK_DK = (22, 24, 34, 255)
DARK = (44, 48, 64, 255)
DARK_HI = (78, 84, 104, 255)
TEAL_DK = (18, 68, 74, 255)
TEAL = (34, 128, 134, 255)
TEAL_HI = (94, 206, 208, 255)
PUR_DK = (54, 26, 86, 255)
PUR = (98, 52, 146, 255)
PUR_HI = (168, 112, 224, 255)
GREEN_DK = (22, 68, 38, 255)
GREEN = (42, 128, 68, 255)
GREEN_HI = (104, 202, 124, 255)
BROWN_DK = (66, 38, 18, 255)
BROWN = (118, 70, 36, 255)
BROWN_HI = (176, 114, 62, 255)
CYAN = (72, 222, 232, 255)
CYAN_HI = (204, 254, 255, 255)

SKIN_LIGHT = ((248, 212, 180, 255), (228, 178, 140, 255), (188, 134, 98, 255))
SKIN_TAN = ((232, 184, 140, 255), (196, 140, 96, 255), (148, 98, 62, 255))
SKIN_PALE = ((232, 238, 246, 255), (192, 202, 218, 255), (138, 152, 172, 255))
SKIN_GHOST = ((216, 252, 252, 255), (136, 216, 224, 255), (72, 146, 166, 255))


def draw_captain_still(
    *,
    skin=SKIN_LIGHT,
    coat=(NAVY_DK, NAVY, NAVY_HI),
    trim=(GOLD_DK, GOLD, GOLD_HI),
    hat="tricorn",
    hat_c=(DARK_DK, DARK, DARK_HI),
    hair=BROWN,
    beard=None,
    mustache=False,
    eyepatch=False,
    monocle=False,
    scar=False,
    bandana=None,
    female=False,
    plume=None,
    sash=None,
    ghost=False,
    prop=None,
):
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    s_hi, s_mid, s_sh = skin
    c_dk, c_mid, c_hi = coat
    t_dk, t_mid, t_hi = trim
    h_dk, h_mid, h_hi = hat_c

    # Body coat (same iconic 48x48 blocky silhouette as anim_admiral.gif!)
    d.rectangle([10, 32, 37, 44], fill=c_mid)
    d.rectangle([10, 32, 13, 44], fill=c_dk)
    d.rectangle([34, 32, 37, 44], fill=c_dk)
    d.rectangle([19, 32, 28, 44], fill=WHITE)
    if sash:
        for i in range(12):
            d.rectangle([17 + i, 33 + i, 19 + i, 34 + i], fill=sash)
    # Shoulder epaulettes with fringe
    d.rectangle([7, 30, 14, 33], fill=t_mid)
    d.rectangle([7, 30, 14, 30], fill=t_hi)
    d.rectangle([33, 30, 40, 33], fill=t_mid)
    d.rectangle([33, 30, 40, 30], fill=t_hi)
    for fx in (7, 9, 11, 13, 33, 35, 37, 39):
        d.point((fx, 34), fill=t_dk)
    # Coat gold buttons
    for by in (35, 38, 41):
        d.rectangle([16, by, 17, by + 1], fill=t_hi)
        d.rectangle([30, by, 31, by + 1], fill=t_hi)

    # Back hair (longer for female captains)
    if female:
        d.rectangle([13, 18, 34, 33], fill=hair)
    else:
        d.rectangle([14, 18, 33, 27], fill=hair)

    # Blocky expressive head
    d.rectangle([16, 17, 31, 30], fill=s_mid)
    d.rectangle([16, 17, 31, 18], fill=s_sh)
    d.rectangle([17, 29, 30, 31], fill=s_mid)
    # Rosy cheek hints
    d.rectangle([16, 25, 17, 26], fill=s_sh)
    d.rectangle([30, 25, 31, 26], fill=s_sh)

    # Bandana
    if bandana:
        d.rectangle([14, 15, 33, 18], fill=bandana)
        d.rectangle([33, 17, 37, 20], fill=bandana)
        d.rectangle([35, 20, 38, 22], fill=bandana)

    # Eyes (clean 3x3 expressive style matching Admiral)
    d.rectangle([18, 21, 20, 23], fill=INK)
    d.rectangle([27, 21, 29, 23], fill=INK)
    d.point((18, 21), fill=WHITE)
    d.point((27, 21), fill=WHITE)
    # Eyebrows
    d.rectangle([17, 19, 21, 19], fill=hair)
    d.rectangle([26, 19, 30, 19], fill=hair)

    if eyepatch:
        d.line([(16, 18), (31, 25)], fill=INK, width=1)
        d.rectangle([17, 20, 22, 24], fill=DARK_DK)
    if monocle:
        d.rectangle([25, 20, 30, 24], outline=GOLD_HI, width=1)
        d.rectangle([26, 21, 29, 23], fill=(168, 234, 255, 150))
        d.rectangle([27, 21, 28, 23], fill=INK)
        d.line([(30, 24), (31, 31)], fill=GOLD, width=1)
    if scar:
        d.line([(18, 19), (20, 28)], fill=RED, width=1)

    # Facial hair / mouth
    if beard == "full":
        d.rectangle([15, 25, 32, 33], fill=hair)
        d.rectangle([17, 33, 30, 35], fill=hair)
        d.rectangle([21, 26, 26, 27], fill=s_hi)
    elif beard == "goatee":
        d.rectangle([21, 27, 26, 32], fill=hair)
    else:
        d.rectangle([22, 27, 25, 27], fill=RED_DK if female else s_sh)
    if mustache:
        d.rectangle([17, 25, 30, 26], fill=hair)
        d.point((16, 26), fill=hair)
        d.point((31, 26), fill=hair)

    # Hats (tall expressive silhouettes matching Admiral/Officer/Pirate!)
    if hat == "bicorn":
        d.rectangle([7, 13, 40, 17], fill=h_dk)
        d.rectangle([11, 9, 36, 13], fill=h_mid)
        d.rectangle([17, 7, 30, 9], fill=h_hi)
        d.rectangle([9, 15, 38, 16], fill=t_mid)
        d.rectangle([22, 10, 25, 13], fill=t_hi)
    elif hat == "tricorn":
        d.rectangle([8, 14, 39, 17], fill=h_dk)
        d.rectangle([12, 10, 35, 14], fill=h_mid)
        d.rectangle([18, 7, 29, 10], fill=h_hi)
        d.rectangle([9, 15, 38, 15], fill=t_hi)
        d.rectangle([22, 11, 25, 13], fill=t_hi)
    elif hat == "tophat":
        d.rectangle([10, 15, 37, 17], fill=h_dk)
        d.rectangle([15, 5, 32, 15], fill=h_mid)
        d.rectangle([15, 5, 18, 15], fill=h_hi)
        d.rectangle([15, 13, 32, 14], fill=t_mid)
    elif hat == "helmet":
        d.rectangle([14, 9, 33, 18], fill=STEEL)
        d.rectangle([16, 7, 31, 9], fill=STEEL_HI)
        d.rectangle([22, 7, 25, 17], fill=t_hi)
        d.rectangle([13, 15, 34, 17], fill=STEEL_DK)
    elif hat == "cap":
        d.rectangle([14, 9, 33, 15], fill=h_mid)
        d.rectangle([12, 14, 35, 17], fill=h_dk)
        d.rectangle([22, 11, 25, 13], fill=t_hi)
    elif hat == "hood":
        d.rectangle([12, 8, 35, 18], fill=h_mid)
        d.rectangle([11, 12, 15, 29], fill=h_dk)
        d.rectangle([32, 12, 36, 29], fill=h_dk)
        d.rectangle([16, 6, 31, 8], fill=h_hi)
    elif hat == "hair_only":
        d.rectangle([14, 10, 33, 17], fill=hair)
        d.rectangle([16, 8, 31, 10], fill=hair)

    if plume:
        d.rectangle([31, 4, 36, 10], fill=plume)
        d.rectangle([34, 3, 38, 8], fill=WHITE)

    # Signature props in foreground hands
    if prop == "shield":
        d.rectangle([34, 24, 42, 34], fill=STEEL)
        d.rectangle([35, 25, 41, 33], fill=STEEL_HI)
        d.rectangle([37, 28, 39, 30], fill=CYAN)
    elif prop == "card":
        d.rectangle([35, 21, 42, 31], fill=WHITE)
        d.rectangle([37, 24, 40, 27], fill=RED)
    elif prop == "pistols":
        d.rectangle([4, 25, 11, 28], fill=STEEL)
        d.rectangle([5, 28, 8, 32], fill=BROWN)
        d.rectangle([36, 25, 43, 28], fill=STEEL)
        d.rectangle([39, 28, 42, 32], fill=BROWN)
    elif prop == "coin":
        d.rectangle([35, 25, 41, 31], fill=GOLD)
        d.rectangle([36, 26, 40, 30], fill=GOLD_HI)
    elif prop == "spyglass":
        d.rectangle([33, 22, 41, 26], fill=GOLD)
        d.rectangle([39, 21, 43, 27], fill=CYAN)
    elif prop == "cross":
        d.rectangle([37, 22, 40, 32], fill=RED)
        d.rectangle([34, 25, 43, 28], fill=RED)
    elif prop == "crow":
        d.rectangle([4, 21, 12, 28], fill=DARK_DK)
        d.rectangle([6, 19, 10, 22], fill=DARK)
        d.point((9, 20), fill=GOLD_HI)
    elif prop == "cannon":
        d.rectangle([33, 23, 44, 29], fill=STEEL_DK)
        d.rectangle([34, 24, 42, 26], fill=STEEL_HI)
    elif prop == "smoke":
        d.rectangle([4, 27, 9, 30], fill=SKIN_PALE[1])
        d.rectangle([38, 25, 43, 28], fill=SKIN_PALE[1])

    return base.outline(im, INK)


def make_frames(still, spec, seed=0):
    frames = []
    blink_f = 7 + (seed % 4)
    prop = spec.get("prop")
    skin_mid = spec.get("skin", SKIN_LIGHT)[1]
    eyepatch = spec.get("eyepatch", False)
    monocle = spec.get("monocle", False)
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        im.alpha_composite(still, (0, dy))
        d = ImageDraw.Draw(im)

        # Blink
        if f == blink_f:
            if not eyepatch:
                d.rectangle([18, 21 + dy, 20, 23 + dy], fill=skin_mid)
                d.rectangle([18, 22 + dy, 20, 22 + dy], fill=INK)
            if not monocle:
                d.rectangle([27, 21 + dy, 29, 23 + dy], fill=skin_mid)
                d.rectangle([27, 22 + dy, 29, 22 + dy], fill=INK)

        # Animated signature sparkle/motion per prop!
        if prop in ("shield", "coin", "card", "spyglass", "cross"):
            if f in (2, 3, 8, 9):
                sx = 38 + (1 if f in (3, 9) else 0)
                sy = 23 + dy - (1 if f in (3, 9) else 0)
                d.point((sx, sy), fill=WHITE)
                d.point((sx - 1, sy + 1), fill=GOLD_SP)
                d.point((sx + 1, sy + 1), fill=GOLD_SP)
                d.point((sx, sy + 2), fill=GOLD_SP)
        elif prop == "pistols" or prop == "cannon":
            if f % 4 in (1, 2):
                py = 21 + dy - (f % 3)
                d.rectangle([40, py, 42, py + 1], fill=(228, 234, 244, 220))
                if f % 4 == 1:
                    d.point((43, 25 + dy), fill=GOLD_HI)
        elif prop == "crow":
            if f in (4, 5, 6):
                d.rectangle([5, 18 + dy, 10, 21 + dy], fill=DARK_HI)
                d.point((8, 19 + dy), fill=GOLD_HI)
        elif prop == "smoke":
            sy = 24 - (f % 5) * 2 + dy
            if 2 <= sy < 44:
                d.rectangle([5 + (f % 2), sy, 7 + (f % 2), sy + 1], fill=(210, 224, 238, 190))
                d.rectangle([39 - (f % 2), sy - 2, 41 - (f % 2), sy - 1], fill=(210, 224, 238, 190))

        # Ghost aura pulse for Paul Tàu Ma
        if spec.get("ghost"):
            sy = 26 - (f % 6) * 2 + dy
            d.point((9, sy), fill=CYAN_HI)
            d.point((38, sy - 1), fill=CYAN)

        frames.append(im)
    return frames


def save_gif(frames, path):
    frames[0].save(
        path,
        save_all=True,
        append_images=frames[1:],
        duration=FRAME_MS,
        loop=0,
        disposal=2,
    )


CAPTAINS = [
    ("base_iron_bart", dict(skin=SKIN_TAN, coat=(DARK_DK, DARK, DARK_HI), trim=(STEEL_DK, STEEL, STEEL_HI), hat="helmet", beard="goatee", prop="shield")),
    ("base_ace_jack", dict(skin=SKIN_LIGHT, coat=(RED_DK, RED, RED_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="tophat", hair=DARK_DK, mustache=True, prop="card")),
    ("base_twin_janet", dict(skin=SKIN_LIGHT, coat=(NAVY_DK, NAVY, NAVY_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="tricorn", hair=(186, 68, 42, 255), female=True, plume=RED_HI, prop="pistols")),
    ("base_dust_stranger", dict(skin=SKIN_PALE, coat=(DARK_DK, DARK, DARK_HI), trim=(STEEL_DK, STEEL, STEEL_HI), hat="hood", hair=DARK_DK, eyepatch=True, prop="smoke")),
    ("base_pickpocket_jesse", dict(skin=SKIN_TAN, coat=(TEAL_DK, TEAL, TEAL_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="cap", hat_c=(TEAL_DK, TEAL, TEAL_HI), scar=True, prop="coin")),
    ("base_ironclad_jules", dict(skin=SKIN_LIGHT, coat=(NAVY_DK, NAVY, NAVY_HI), trim=(STEEL_DK, STEEL, STEEL_HI), hat="helmet", hair=(224, 228, 236, 255), beard="full", prop="shield")),
    ("base_sharp_carl", dict(skin=SKIN_LIGHT, coat=(NAVY_DK, NAVY, NAVY_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="bicorn", hat_c=(NAVY_DK, NAVY, NAVY_HI), hair=(228, 192, 92, 255), monocle=True, prop="spyglass")),
    ("base_lucky_earl", dict(skin=SKIN_LIGHT, coat=(GREEN_DK, GREEN, GREEN_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="tricorn", hat_c=(GREEN_DK, GREEN, GREEN_HI), hair=(228, 192, 92, 255), mustache=True, prop="coin")),
    ("base_ghost_paul", dict(skin=SKIN_GHOST, coat=(TEAL_DK, TEAL, TEAL_HI), trim=(TEAL, CYAN, CYAN_HI), hat="tricorn", hair=CYAN_HI, ghost=True, prop="card")),
    ("base_vulture_pedro", dict(skin=SKIN_TAN, coat=(BROWN_DK, BROWN, BROWN_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="cap", hat_c=(BROWN_DK, BROWN, BROWN_HI), hair=DARK_DK, beard="goatee", eyepatch=True, prop="crow")),
    ("base_hawk_rose", dict(skin=SKIN_LIGHT, coat=(RED_DK, RED, RED_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="hair_only", hair=DARK_DK, female=True, prop="spyglass")),
    ("base_doc_sid", dict(skin=SKIN_PALE, coat=((174, 182, 196, 255), (226, 232, 240, 255), WHITE), trim=(RED_DK, RED, RED_HI), hat="tophat", hat_c=(NAVY_DK, NAVY, NAVY_HI), hair=(218, 222, 232, 255), monocle=True, mustache=True, prop="cross")),
    ("base_heavy_slab", dict(skin=SKIN_TAN, coat=(DARK_DK, DARK, DARK_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="bicorn", hair=(186, 68, 42, 255), beard="full", scar=True, sash=RED, prop="cannon")),
    ("base_empty_suzy", dict(skin=SKIN_LIGHT, coat=(PUR_DK, PUR, PUR_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="tricorn", hat_c=(PUR_DK, PUR, PUR_HI), hair=(238, 202, 108, 255), female=True, prop="card")),
    ("base_crow_sam", dict(skin=SKIN_PALE, coat=(DARK_DK, DARK, DARK_HI), trim=(PUR_DK, PUR, PUR_HI), hat="hood", hair=DARK_DK, prop="crow")),
    ("base_wild_willy", dict(skin=SKIN_TAN, coat=(RED_DK, RED, RED_HI), trim=(GOLD_DK, GOLD, GOLD_HI), hat="hair_only", hair=(186, 68, 42, 255), bandana=RED_HI, beard="goatee", scar=True, prop="pistols")),
]


def main():
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
    QA_PATH.parent.mkdir(parents=True, exist_ok=True)

    cols, rows = 4, 4
    cell = 112
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (18, 24, 34, 255))
    sd = ImageDraw.Draw(sheet)

    for idx, (cid, spec) in enumerate(CAPTAINS):
        still = draw_captain_still(**spec)
        frames = make_frames(still, spec, seed=idx)
        for out_dir in OUT_DIRS:
            save_gif(frames, out_dir / f"{cid}.gif")

        cx = (idx % cols) * cell
        cy = (idx // cols) * cell
        sd.rectangle([cx + 4, cy + 4, cx + cell - 4, cy + cell - 4], fill=(26, 36, 50, 255), outline=(198, 148, 66, 255), width=2)
        up = frames[4].resize((68, 68), Image.NEAREST)
        sheet.alpha_composite(up, (cx + (cell - 68) // 2, cy + 12))
        sd.text((cx + 10, cy + cell - 20), cid.replace("base_", ""), fill=(243, 224, 181, 255))
        print(f"OK {cid}.gif (48x48, {N_FRAMES}f @ {FRAME_MS}ms)")

    sheet.save(QA_PATH)
    print(f"QA_SHEET={QA_PATH}")


if __name__ == "__main__":
    main()
