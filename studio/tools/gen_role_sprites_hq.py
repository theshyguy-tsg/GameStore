"""
High-craft 64x64 genuine 1x pixel-art role portraits for Loạn Biển.
Multi-tone shading, metallic brass/gold speculars, fabric folds,
warm rim light, expressive eyes, and clean 1px dark silhouette outlines
(matching Đấu Trí / Loạn Triều portrait quality).
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "characters"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def new_img(size=64):
    return Image.new("RGBA", (size, size), (0, 0, 0, 0))


def px(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), c)


def box(d, x1, y1, x2, y2, c):
    d.rectangle([x1, y1, x2, y2], fill=c)


def apply_outline(img, color=(12, 16, 26, 255)):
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


def make_admiral_hq():
    img = new_img(64)
    d = ImageDraw.Draw(img)

    # Rich multi-tone palette
    navy_dk = (14, 28, 52, 255)
    navy_md = (24, 48, 86, 255)
    navy_hi = (44, 78, 130, 255)
    navy_rim = (86, 128, 178, 255)

    gold_dk = (158, 110, 28, 255)
    gold_md = (218, 166, 56, 255)
    gold_hi = (250, 214, 112, 255)
    gold_sp = (255, 244, 198, 255)

    skin_dk = (186, 132, 98, 255)
    skin_md = (224, 174, 138, 255)
    skin_hi = (244, 206, 176, 255)

    beard_dk = (148, 152, 162, 255)
    beard_md = (198, 200, 208, 255)
    beard_hi = (238, 238, 242, 255)

    white_dk = (192, 196, 206, 255)
    white_hi = (246, 244, 238, 255)
    eye = (16, 20, 30, 255)
    red = (176, 48, 48, 255)

    # Bicorne hat (sculpted curve)
    box(d, 10, 18, 53, 22, navy_dk)
    box(d, 12, 14, 51, 18, navy_md)
    box(d, 16, 10, 47, 14, navy_md)
    box(d, 20, 8, 43, 10, navy_hi)
    box(d, 22, 8, 41, 8, navy_rim)
    # Side gold trim folds
    box(d, 11, 20, 52, 21, gold_md)
    box(d, 12, 20, 51, 20, gold_hi)
    box(d, 9, 17, 11, 22, gold_dk)
    box(d, 52, 17, 54, 22, gold_dk)
    px(img, 10, 18, gold_sp)
    px(img, 53, 18, gold_sp)
    # Center cockade & anchor emblem
    box(d, 28, 10, 35, 17, gold_dk)
    box(d, 29, 11, 34, 16, gold_md)
    box(d, 30, 12, 33, 15, gold_hi)
    box(d, 31, 11, 32, 15, gold_sp)
    box(d, 29, 15, 34, 16, red)

    # Face with strong lighting & brow shadow
    box(d, 21, 22, 42, 38, skin_md)
    box(d, 21, 22, 42, 24, skin_dk)  # hat shadow
    box(d, 20, 27, 21, 32, skin_dk)  # left ear
    box(d, 42, 27, 43, 32, skin_md)  # right ear
    box(d, 25, 25, 38, 26, skin_hi)  # cheek/forehead light
    # Bushy silver brows
    box(d, 23, 25, 28, 26, beard_md)
    box(d, 35, 25, 40, 26, beard_md)
    box(d, 24, 25, 27, 25, beard_hi)
    box(d, 36, 25, 39, 25, beard_hi)
    # Expressive eyes + catchlights
    box(d, 25, 27, 27, 29, white_hi)
    box(d, 36, 27, 38, 29, white_hi)
    box(d, 26, 27, 27, 29, eye)
    box(d, 37, 27, 38, 29, eye)
    px(img, 26, 27, white_hi)
    px(img, 37, 27, white_hi)
    # Nose bridge & highlight
    box(d, 30, 27, 33, 31, skin_dk)
    box(d, 31, 28, 32, 30, skin_hi)

    # Sculpted silver beard & mustache
    box(d, 20, 32, 43, 39, beard_md)
    box(d, 22, 39, 41, 42, beard_dk)
    box(d, 25, 42, 38, 43, beard_dk)
    box(d, 24, 33, 39, 34, beard_hi)  # mustache
    box(d, 28, 35, 35, 36, skin_dk)   # mouth shade
    box(d, 23, 36, 40, 38, beard_hi)  # chin highlight

    # Admiral coat + white vest + brass trim + medals
    box(d, 11, 42, 52, 59, navy_md)
    box(d, 11, 42, 16, 59, navy_dk)
    box(d, 47, 42, 52, 59, navy_dk)
    box(d, 13, 44, 15, 58, navy_hi)
    box(d, 48, 44, 50, 58, navy_hi)
    # White inner shirt & cravat
    box(d, 25, 43, 38, 59, white_dk)
    box(d, 27, 43, 36, 59, white_hi)
    box(d, 29, 43, 34, 49, navy_hi)
    box(d, 30, 44, 33, 47, gold_hi)  # pin
    # Lapels & gold piping
    box(d, 22, 43, 25, 59, gold_md)
    box(d, 38, 43, 41, 59, gold_md)
    box(d, 23, 43, 24, 59, gold_hi)
    box(d, 39, 43, 40, 59, gold_hi)
    # Double-breasted brass buttons
    for y in (47, 51, 55):
        box(d, 20, y, 21, y + 1, gold_hi)
        box(d, 42, y, 43, y + 1, gold_hi)
        px(img, 20, y, gold_sp)
        px(img, 42, y, gold_sp)
    # Grand fringed epaulets
    for x0 in (9, 43):
        box(d, x0, 40, x0 + 11, 44, gold_dk)
        box(d, x0 + 1, 40, x0 + 10, 43, gold_md)
        box(d, x0 + 2, 40, x0 + 9, 41, gold_hi)
        px(img, x0 + 3, 40, gold_sp)
        for fx in range(x0, x0 + 12, 2):
            box(d, fx, 44, fx, 46, gold_md)
    # Chest medal ribbons
    box(d, 15, 48, 20, 50, red)
    box(d, 16, 48, 17, 50, white_hi)
    box(d, 18, 48, 19, 50, gold_hi)

    return apply_outline(img)


def make_officer_hq():
    img = new_img(64)
    d = ImageDraw.Draw(img)

    white_dk = (196, 204, 216, 255)
    white_md = (232, 236, 242, 255)
    white_hi = (250, 252, 255, 255)
    teal_dk = (18, 66, 66, 255)
    teal_md = (30, 108, 102, 255)
    teal_hi = (58, 152, 142, 255)
    navy_dk = (14, 28, 52, 255)
    gold_dk = (162, 114, 30, 255)
    gold_md = (224, 172, 58, 255)
    gold_hi = (252, 224, 130, 255)
    skin_dk = (188, 138, 106, 255)
    skin_md = (232, 184, 148, 255)
    skin_hi = (248, 214, 184, 255)
    hair_dk = (48, 34, 24, 255)
    hair_md = (78, 56, 38, 255)
    eye = (18, 24, 36, 255)

    # Peaked Naval Officer Cap
    box(d, 17, 10, 46, 17, white_md)
    box(d, 19, 8, 44, 10, white_hi)
    box(d, 17, 15, 46, 17, white_dk)
    box(d, 17, 17, 46, 20, navy_dk)
    box(d, 18, 20, 45, 22, (10, 18, 30, 255))  # shiny visor
    box(d, 22, 20, 41, 20, (54, 78, 108, 255))  # visor sheen
    # Gold crest emblem
    box(d, 29, 10, 34, 15, gold_dk)
    box(d, 30, 11, 33, 14, gold_md)
    px(img, 31, 11, gold_hi)
    box(d, 18, 18, 45, 18, gold_md)

    # Hair & crisp face
    box(d, 19, 22, 22, 31, hair_dk)
    box(d, 41, 22, 44, 31, hair_dk)
    box(d, 20, 23, 21, 29, hair_md)
    box(d, 42, 23, 43, 29, hair_md)
    box(d, 21, 22, 42, 39, skin_md)
    box(d, 21, 22, 42, 24, skin_dk)
    box(d, 24, 26, 39, 34, skin_hi)
    # Brows & eyes
    box(d, 24, 26, 28, 27, hair_dk)
    box(d, 35, 26, 39, 27, hair_dk)
    box(d, 25, 28, 28, 31, white_hi)
    box(d, 35, 28, 38, 31, white_hi)
    box(d, 26, 28, 28, 31, eye)
    box(d, 36, 28, 38, 31, eye)
    px(img, 26, 28, white_hi)
    px(img, 36, 28, white_hi)
    box(d, 31, 30, 32, 33, skin_dk)
    box(d, 28, 35, 35, 36, (164, 102, 82, 255))

    # Teal Naval Officer Coat
    box(d, 13, 41, 50, 59, teal_md)
    box(d, 13, 41, 18, 59, teal_dk)
    box(d, 45, 41, 50, 59, teal_dk)
    box(d, 15, 42, 48, 44, teal_hi)
    # White collar + navy tie
    box(d, 24, 39, 39, 44, white_hi)
    box(d, 29, 41, 34, 52, navy_dk)
    box(d, 30, 42, 33, 44, gold_hi)
    # Epaulet stripes
    for x0 in (12, 45):
        box(d, x0, 40, x0 + 6, 43, navy_dk)
        box(d, x0 + 1, 41, x0 + 5, 41, gold_hi)
    # Medals & brass buttons
    box(d, 18, 47, 23, 49, gold_md)
    box(d, 19, 47, 20, 49, (210, 54, 54, 255))
    box(d, 21, 47, 22, 49, white_hi)
    for y in (49, 54):
        box(d, 31, y, 32, y + 1, gold_hi)

    return apply_outline(img)


def make_pirate_hq():
    img = new_img(64)
    d = ImageDraw.Draw(img)

    blk_dk = (18, 16, 22, 255)
    blk_md = (36, 32, 42, 255)
    blk_hi = (64, 56, 70, 255)
    red_dk = (118, 24, 28, 255)
    red_md = (176, 42, 44, 255)
    red_hi = (224, 74, 68, 255)
    gold_dk = (156, 108, 28, 255)
    gold_md = (218, 168, 56, 255)
    gold_hi = (252, 224, 130, 255)
    skin_dk = (176, 122, 88, 255)
    skin_md = (216, 164, 124, 255)
    skin_hi = (238, 194, 156, 255)
    hair_dk = (28, 20, 18, 255)
    hair_md = (56, 38, 32, 255)
    white = (242, 238, 226, 255)

    # Weathered Tricorn Hat
    box(d, 8, 15, 55, 20, blk_dk)
    box(d, 13, 10, 50, 16, blk_md)
    box(d, 20, 7, 43, 11, blk_md)
    box(d, 22, 7, 41, 8, blk_hi)
    box(d, 10, 16, 53, 16, blk_hi)  # leather edge sheen
    # Skull emblem
    box(d, 29, 10, 34, 14, white)
    px(img, 30, 12, blk_dk)
    px(img, 33, 12, blk_dk)
    box(d, 30, 14, 33, 15, white)

    # Crimson bandana
    box(d, 19, 20, 44, 23, red_md)
    box(d, 21, 20, 42, 21, red_hi)
    box(d, 44, 21, 48, 26, red_dk)  # knot tail

    # Face + Eyepatch + Gold Earring
    box(d, 21, 23, 42, 39, skin_md)
    box(d, 21, 23, 42, 25, skin_dk)
    box(d, 26, 27, 39, 32, skin_hi)
    # Eyepatch strap + patch
    box(d, 20, 25, 43, 26, blk_dk)
    box(d, 23, 26, 29, 31, blk_dk)
    box(d, 24, 27, 28, 30, blk_md)
    px(img, 24, 27, blk_hi)
    # Gleaming right eye
    box(d, 35, 27, 39, 30, white)
    box(d, 36, 27, 38, 30, blk_dk)
    px(img, 36, 27, white)
    # Braided dark beard & smirk
    box(d, 19, 33, 44, 42, hair_dk)
    box(d, 21, 34, 42, 39, hair_md)
    box(d, 27, 42, 36, 44, hair_dk)
    box(d, 28, 35, 35, 36, white)  # roguish grin
    # Gold hoop earring
    box(d, 18, 30, 19, 34, gold_md)
    px(img, 18, 31, gold_hi)

    # Crimson Pirate Coat + heavy leather cross-belt
    box(d, 10, 41, 53, 59, red_md)
    box(d, 10, 41, 16, 59, red_dk)
    box(d, 47, 41, 53, 59, red_dk)
    box(d, 14, 42, 49, 44, red_hi)
    box(d, 25, 42, 38, 59, white)
    # Cross belt with brass buckle
    for i in range(18):
        box(d, 15 + i, 42 + i, 18 + i, 44 + i, blk_md)
    box(d, 26, 50, 34, 56, gold_dk)
    box(d, 27, 51, 33, 55, gold_md)
    box(d, 28, 52, 32, 54, blk_dk)
    px(img, 28, 51, gold_hi)

    return apply_outline(img)


def make_corsair_hq():
    img = new_img(64)
    d = ImageDraw.Draw(img)

    pur_dk = (48, 28, 72, 255)
    pur_md = (86, 52, 124, 255)
    pur_hi = (130, 86, 178, 255)
    slt_dk = (28, 34, 48, 255)
    slt_md = (48, 58, 78, 255)
    slt_hi = (82, 98, 126, 255)
    gold_dk = (156, 108, 28, 255)
    gold_md = (220, 170, 58, 255)
    gold_hi = (252, 224, 130, 255)
    skin_dk = (182, 132, 100, 255)
    skin_md = (224, 178, 142, 255)
    cyan_md = (48, 188, 200, 255)
    cyan_hi = (168, 248, 252, 255)

    # Hooded Corsair hat with brass trim
    box(d, 11, 14, 52, 20, slt_dk)
    box(d, 14, 9, 49, 15, pur_md)
    box(d, 18, 6, 45, 10, pur_hi)
    box(d, 15, 16, 48, 17, gold_md)
    box(d, 22, 16, 41, 16, gold_hi)

    # Upper face + intense glowing cyan eyes
    box(d, 21, 20, 42, 31, skin_md)
    box(d, 21, 20, 42, 23, skin_dk)
    box(d, 24, 25, 29, 27, cyan_md)
    box(d, 34, 25, 39, 27, cyan_md)
    box(d, 26, 25, 28, 26, cyan_hi)
    box(d, 36, 25, 38, 26, cyan_hi)

    # Layered purple scarf covering lower face
    box(d, 18, 29, 45, 42, pur_dk)
    box(d, 20, 30, 43, 39, pur_md)
    box(d, 21, 32, 42, 34, pur_hi)
    box(d, 22, 37, 41, 38, pur_hi)

    # Weathered cloak & brass compass clasp
    box(d, 9, 41, 54, 59, slt_dk)
    box(d, 12, 41, 51, 59, slt_md)
    box(d, 14, 42, 49, 48, pur_md)
    box(d, 18, 42, 45, 44, pur_hi)
    box(d, 13, 44, 15, 58, slt_hi)
    box(d, 48, 44, 50, 58, slt_hi)
    # Cross strap + compass clasp
    for i in range(17):
        box(d, 16 + i, 42 + i, 19 + i, 44 + i, gold_dk)
        px(img, 17 + i, 42 + i, gold_md)
    box(d, 28, 46, 35, 53, gold_dk)
    box(d, 29, 47, 34, 52, gold_md)
    box(d, 30, 48, 33, 51, cyan_md)
    px(img, 31, 48, cyan_hi)

    return apply_outline(img)


def main():
    sprites = {
        "role_admiral_64.png": make_admiral_hq(),
        "role_officer_64.png": make_officer_hq(),
        "role_pirate_64.png": make_pirate_hq(),
        "role_corsair_64.png": make_corsair_hq(),
    }
    for name, img in sprites.items():
        path = OUT_DIR / name
        img.save(path)
        print(f"Saved {path} ({img.size[0]}x{img.size[1]})")


if __name__ == "__main__":
    main()
