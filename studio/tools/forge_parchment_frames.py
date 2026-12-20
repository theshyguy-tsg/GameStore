"""Forge authentic aged, crinkled pirate treasure-map parchment texture for Guide cards."""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

OUT_PATH = r"c:\Users\congk\bang\web-preview\assets\ui\parchment_card_tex.png"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\parchment_card_qa.png"

W, H = 440, 168
rng = random.Random(1718)

# 1. Base antique paper tone with smooth multi-scale mottling (coffee/salt stains)
coarse = Image.new("L", (22, 9))
cpx = coarse.load()
for y in range(9):
    for x in range(22):
        cpx[x, y] = rng.randint(105, 195)
mottle = coarse.resize((W, H), Image.BICUBIC)
mpx = mottle.load()

img = Image.new("RGBA", (W, H))
px = img.load()

# Warm parchment gradient: light cream center -> aged amber -> burnt umber edges
for y in range(H):
    ny = (y / (H - 1)) * 2 - 1  # -1..1
    for x in range(W):
        nx = (x / (W - 1)) * 2 - 1
        edge = max(abs(nx) ** 2.4, abs(ny) ** 2.1)
        corner = (abs(nx) * abs(ny)) ** 1.25 * 0.45
        vig = min(1.0, edge * 0.85 + corner)
        m = (mpx[x, y] - 150) / 100.0  # -0.45..+0.45
        grain = rng.randint(-6, 6)

        # Base warm parchment cream (234, 210, 168) -> toasted edge (156, 110, 62)
        r = 232 - vig * 78 + m * 22 + grain
        g = 206 - vig * 96 + m * 20 + grain
        b = 158 - vig * 98 + m * 16 + grain

        # Occasional tiny aged ink/foxing speck
        if rng.random() < 0.0018:
            r -= 48; g -= 46; b -= 38

        px[x, y] = (
            max(0, min(255, int(r))),
            max(0, min(255, int(g))),
            max(0, min(255, int(b))),
            255,
        )

# 2. Crinkled paper fold lines (giấy nhàu — shadow + warm highlight pairs)
overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(overlay)

creases = [
    [(0, 48), (110, 43), (220, 52), (340, 44), (W, 50)],
    [(0, 122), (140, 118), (270, 126), (W, 119)],
    [(126, 0), (132, 62), (122, 118), (130, H)],
    [(314, 0), (308, 70), (318, 124), (312, H)],
    # Edge tear notches (like authentic pirate map photo!)
    [(58, 0), (62, 16)],
    [(210, 0), (206, 12)],
    [(372, H), (368, H - 14)],
    [(92, H), (98, H - 13)],
]
for pts in creases:
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]; x1, y1 = pts[i + 1]
        d.line((x0, y0, x1, y1), fill=(72, 42, 18, 52), width=2)
        d.line((x0 + 1, y0 + 2, x1 + 1, y1 + 2), fill=(255, 244, 214, 62), width=1)

# 3. Subtle sepia hand-drawn compass rose watermark (bottom-right)
cx, cy, r_out = W - 56, H - 46, 38
ink_wm = (86, 52, 24, 38)
d.ellipse((cx - r_out, cy - r_out, cx + r_out, cy + r_out), outline=ink_wm, width=2)
d.ellipse((cx - r_out + 6, cy - r_out + 6, cx + r_out - 6, cy + r_out - 6), outline=ink_wm, width=1)
for k in range(8):
    ang = k * math.pi / 4
    rad = r_out - (2 if k % 2 == 0 else 10)
    tip = (cx + math.cos(ang) * rad, cy + math.sin(ang) * rad)
    p1 = (cx + math.cos(ang + 0.3) * 8, cy + math.sin(ang + 0.3) * 8)
    p2 = (cx + math.cos(ang - 0.3) * 8, cy + math.sin(ang - 0.3) * 8)
    d.polygon([tip, p1, (cx, cy), p2], fill=ink_wm if k % 2 == 0 else None, outline=ink_wm)

# 4. Hand-inked inner double border line
d.rounded_rectangle((5, 5, W - 6, H - 6), radius=7, outline=(74, 42, 18, 120), width=2)
d.rounded_rectangle((9, 9, W - 10, H - 10), radius=5, outline=(96, 58, 26, 65), width=1)

# 5. Deep dark edge tear strokes around outer rim
d.rectangle((0, 0, W - 1, H - 1), outline=(58, 32, 14, 195), width=2)

# Composite with subtle paper softness on creases
overlay_soft = overlay.filter(ImageFilter.GaussianBlur(radius=0.4))
out = Image.alpha_composite(img, overlay_soft)

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
out.save(OUT_PATH)
out.save(QA_PATH)
print("Forged parchment_card_tex.png + QA preview.")
