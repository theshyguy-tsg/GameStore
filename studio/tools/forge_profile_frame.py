"""
Renders bespoke tactile nautical material textures for the Hub Profile page:
  1. web-preview/assets/ui/prof_corner.png      — 24x24 brushed-brass corner bracket with rivets (for 4 corners)
  2. web-preview/assets/ui/prof_banner_tex.png  — 256x128 deep ocean-slate sailcloth + faint brass compass rose weave
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(r"c:\Users\congk\bang\web-preview\assets\ui")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def make_corner():
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Beveled antique brushed brass L-bracket
    brass_hi = (242, 206, 118, 255)
    brass = (196, 148, 62, 255)
    brass_dk = (118, 82, 28, 255)
    ink = (18, 24, 30, 255)
    # Outer dark outline
    d.polygon([(0, 0), (22, 0), (22, 6), (6, 6), (6, 22), (0, 22)], fill=ink)
    # Main brass plate
    d.polygon([(1, 1), (20, 1), (20, 5), (5, 5), (5, 20), (1, 20)], fill=brass)
    # Top-left warm specular bevel
    d.line([(1, 1), (20, 1)], fill=brass_hi, width=1)
    d.line([(1, 1), (1, 20)], fill=brass_hi, width=1)
    # Inner bottom-right shadow bevel
    d.line([(5, 5), (20, 5)], fill=brass_dk, width=1)
    d.line([(5, 5), (5, 20)], fill=brass_dk, width=1)
    # 3 raised brass rivets
    for rx, ry in ((3, 3), (15, 3), (3, 15)):
        d.point((rx, ry), fill=brass_hi)
        d.point((rx + 1, ry + 1), fill=brass_dk)
    im.save(OUT_DIR / "prof_corner.png")
    print("OK prof_corner.png")


def make_banner_tex():
    w, h = 256, 128
    im = Image.new("RGBA", (w, h), (18, 42, 52, 255))
    px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        for x in range(w):
            # Subtle woven linen / sailcloth grain + gentle horizon gradient
            weave = ((x % 4 == 0) * 3) - ((y % 4 == 0) * 2)
            # Soft diagonal sea-glass sheen from top-left
            sheen = int(max(0, 1.0 - (x / w * 0.65 + y / h * 0.7)) * 18)
            r = max(0, min(255, int(18 + t * 8 + sheen + weave)))
            g = max(0, min(255, int(44 + t * 10 + sheen + weave)))
            b = max(0, min(255, int(56 + t * 14 + sheen + weave)))
            px[x, y] = (r, g, b, 255)
    # Faint engraved brass compass rose watermark on the right side
    d = ImageDraw.Draw(im)
    cx, cy = 204, 64
    ring_col = (196, 158, 86, 36)
    d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], outline=ring_col, width=1)
    d.ellipse([cx - 36, cy - 36, cx + 36, cy + 36], outline=ring_col, width=1)
    for k in range(8):
        ang = k * math.pi / 4
        r_len = 52 if k % 2 == 0 else 32
        x1 = int(cx + math.cos(ang) * r_len)
        y1 = int(cy + math.sin(ang) * r_len)
        d.line([(cx, cy), (x1, y1)], fill=ring_col, width=1)
    im.save(OUT_DIR / "prof_banner_tex.png")
    print("OK prof_banner_tex.png")


if __name__ == "__main__":
    make_corner()
    make_banner_tex()
