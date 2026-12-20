from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "characters"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def new_canvas(size=48):
    return Image.new("RGBA", (size, size), (0, 0, 0, 0))


def rect(d, x1, y1, x2, y2, color):
    d.rectangle([x1, y1, x2, y2], fill=color)


def outline(img, color=(15, 20, 30, 255)):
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


def make_admiral():
    img = new_canvas(48)
    d = ImageDraw.Draw(img)
    navy = (22, 48, 84, 255)
    navy_hi = (38, 72, 120, 255)
    gold = (230, 184, 79, 255)
    gold_hi = (252, 224, 130, 255)
    skin = (238, 194, 158, 255)
    skin_sh = (210, 160, 126, 255)
    white = (242, 240, 232, 255)
    beard = (218, 214, 206, 255)
    eye = (20, 26, 36, 255)

    # Bicorne Admiral Hat
    rect(d, 11, 10, 36, 16, navy)
    rect(d, 14, 7, 33, 10, navy_hi)
    rect(d, 12, 14, 35, 15, gold)
    rect(d, 21, 8, 26, 12, gold)
    rect(d, 22, 9, 25, 11, gold_hi)
    rect(d, 10, 13, 11, 16, gold)
    rect(d, 36, 13, 37, 16, gold)

    # Face & white beard
    rect(d, 16, 16, 31, 29, skin)
    rect(d, 16, 16, 31, 17, skin_sh)
    rect(d, 19, 20, 20, 22, eye)
    rect(d, 27, 20, 28, 22, eye)
    rect(d, 18, 20, 18, 20, white)
    rect(d, 26, 20, 26, 20, white)
    # Mustache & beard
    rect(d, 16, 24, 31, 30, beard)
    rect(d, 18, 28, 29, 31, beard)
    rect(d, 21, 25, 26, 26, skin_sh)

    # Coat + gold epaulets
    rect(d, 10, 31, 37, 44, navy)
    rect(d, 19, 31, 28, 44, white)
    rect(d, 22, 31, 25, 44, navy_hi)
    rect(d, 17, 32, 18, 43, gold)
    rect(d, 29, 32, 30, 43, gold)
    # Epaulets
    rect(d, 8, 30, 14, 33, gold)
    rect(d, 33, 30, 39, 33, gold)
    rect(d, 9, 31, 13, 31, gold_hi)
    rect(d, 34, 31, 38, 31, gold_hi)
    # Buttons
    for y in (34, 38, 42):
        rect(d, 20, y, 21, y + 1, gold)
        rect(d, 26, y, 27, y + 1, gold)

    return outline(img)


def make_officer():
    img = new_canvas(48)
    d = ImageDraw.Draw(img)
    teal = (30, 108, 100, 255)
    teal_hi = (52, 146, 136, 255)
    navy = (20, 46, 78, 255)
    gold = (230, 184, 79, 255)
    skin = (236, 192, 152, 255)
    white = (242, 244, 246, 255)
    hair = (68, 48, 34, 255)
    eye = (20, 26, 36, 255)

    # Peaked Naval Cap
    rect(d, 14, 8, 33, 13, white)
    rect(d, 15, 7, 32, 8, white)
    rect(d, 14, 13, 33, 15, navy)
    rect(d, 15, 16, 32, 17, (12, 24, 42, 255))
    rect(d, 22, 9, 25, 12, gold)

    # Hair & Face
    rect(d, 15, 17, 17, 23, hair)
    rect(d, 30, 17, 32, 23, hair)
    rect(d, 16, 17, 31, 29, skin)
    rect(d, 19, 21, 21, 23, eye)
    rect(d, 26, 21, 28, 23, eye)
    rect(d, 19, 21, 19, 21, white)
    rect(d, 26, 21, 26, 21, white)
    rect(d, 22, 26, 25, 26, (170, 110, 90, 255))

    # Uniform
    rect(d, 11, 30, 36, 44, teal)
    rect(d, 13, 30, 34, 33, teal_hi)
    rect(d, 19, 30, 28, 36, white)
    rect(d, 22, 30, 25, 39, navy)
    rect(d, 10, 30, 13, 32, gold)
    rect(d, 34, 30, 37, 32, gold)
    rect(d, 15, 36, 18, 38, gold)

    return outline(img)


def make_pirate():
    img = new_canvas(48)
    d = ImageDraw.Draw(img)
    black = (28, 26, 34, 255)
    crimson = (170, 46, 46, 255)
    crimson_hi = (212, 74, 68, 255)
    gold = (224, 176, 70, 255)
    skin = (224, 172, 134, 255)
    hair = (42, 30, 24, 255)
    white = (242, 238, 228, 255)

    # Tricorn Hat
    rect(d, 9, 12, 38, 16, black)
    rect(d, 13, 8, 34, 12, black)
    rect(d, 17, 6, 30, 8, black)
    rect(d, 22, 10, 25, 13, white)  # mini skull
    rect(d, 23, 14, 24, 14, white)

    # Red bandana
    rect(d, 15, 16, 32, 18, crimson_hi)

    # Face + Eyepatch + Beard
    rect(d, 16, 18, 31, 29, skin)
    # Eyepatch on left eye
    rect(d, 15, 19, 32, 20, black)
    rect(d, 18, 20, 22, 23, black)
    # Right eye
    rect(d, 27, 21, 28, 23, black)
    rect(d, 27, 21, 27, 21, white)
    # Beard
    rect(d, 16, 25, 31, 31, hair)
    rect(d, 19, 31, 28, 32, hair)
    rect(d, 21, 27, 26, 27, white)  # smirk

    # Coat + Belt
    rect(d, 10, 31, 37, 44, crimson)
    rect(d, 19, 32, 28, 44, white)
    rect(d, 11, 39, 36, 42, black)
    rect(d, 21, 39, 26, 42, gold)
    # Gold earring
    rect(d, 14, 24, 15, 25, gold)

    return outline(img)


def make_corsair():
    img = new_canvas(48)
    d = ImageDraw.Draw(img)
    purple = (92, 58, 126, 255)
    purple_hi = (128, 86, 170, 255)
    slate = (46, 54, 72, 255)
    gold = (224, 176, 70, 255)
    skin = (232, 188, 152, 255)
    cyan = (78, 208, 214, 255)

    # Hooded hat / scarf
    rect(d, 12, 8, 35, 15, purple)
    rect(d, 15, 6, 32, 8, purple_hi)
    rect(d, 10, 14, 37, 16, slate)
    rect(d, 14, 15, 33, 15, gold)

    # Face + Mysterious mask
    rect(d, 16, 17, 31, 24, skin)
    # Glowing eyes
    rect(d, 19, 20, 21, 21, cyan)
    rect(d, 26, 20, 28, 21, cyan)
    # Lower face scarf
    rect(d, 15, 23, 32, 30, purple)
    rect(d, 16, 25, 31, 27, purple_hi)

    # Cloak & Cross-strap
    rect(d, 9, 30, 38, 44, slate)
    rect(d, 12, 30, 35, 35, purple)
    for i in range(12):
        rect(d, 14 + i, 31 + i, 16 + i, 32 + i, gold)
    rect(d, 21, 35, 26, 39, purple_hi)

    return outline(img)


def main():
    sprites = {
        "role_admiral.png": make_admiral(),
        "role_officer.png": make_officer(),
        "role_pirate.png": make_pirate(),
        "role_corsair.png": make_corsair(),
    }
    for name, img in sprites.items():
        path = OUT_DIR / name
        img.save(path)
        print(f"Saved {path} ({img.size[0]}x{img.size[1]})")


if __name__ == "__main__":
    main()
