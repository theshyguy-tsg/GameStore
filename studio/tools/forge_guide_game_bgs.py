"""Forge 8 bespoke themed card backgrounds for the Guide catalog (9 total w/ parchment for loan_bien)."""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = r"c:\Users\congk\bang\web-preview\assets\ui"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\guide_game_bgs_qa.png"
W, H = 360, 112
os.makedirs(OUT_DIR, exist_ok=True)


def base_grad(c0, c1, noise=5, seed=1):
    rng = random.Random(seed)
    im = Image.new("RGBA", (W, H))
    px = im.load()
    for y in range(H):
        t = y / max(1, H - 1)
        for x in range(W):
            s = x / max(1, W - 1)
            v = min(1.0, t * 0.65 + s * 0.35)
            j = rng.randint(-noise, noise)
            px[x, y] = (
                max(0, min(255, int(c0[0] + (c1[0] - c0[0]) * v + j))),
                max(0, min(255, int(c0[1] + (c1[1] - c0[1]) * v + j))),
                max(0, min(255, int(c0[2] + (c1[2] - c0[2]) * v + j))),
                255,
            )
    return im


def finalize(im, ov, border_col, out_name):
    d = ImageDraw.Draw(ov)
    d.rounded_rectangle((3, 3, W - 4, H - 4), radius=7, outline=border_col, width=2)
    out = Image.alpha_composite(im, ov)
    out.save(os.path.join(OUT_DIR, out_name))
    return out


# 1. BAI THU — Jungle Emerald Botanical & Paw/Leaf Motif
im_bt = base_grad((38, 86, 56), (20, 48, 34), noise=6, seed=2)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
for lx, ly, r in [(W - 42, 34, 28), (W - 76, 86, 22), (W - 18, 88, 18)]:
    d.ellipse((lx - r, ly - r // 2, lx + r, ly + r // 2), fill=(116, 198, 122, 36), outline=(168, 232, 148, 55))
# Subtle golden paw print bottom-right
px_, py_ = W - 54, H - 36
d.ellipse((px_ - 9, py_ - 7, px_ + 9, py_ + 7), fill=(238, 206, 122, 52))
for tx, ty in [(-10, -10), (-3, -13), (5, -13), (11, -9)]:
    d.ellipse((px_ + tx - 3, py_ + ty - 4, px_ + tx + 3, py_ + ty + 4), fill=(238, 206, 122, 52))
bt = finalize(im_bt, ov, (142, 204, 124, 110), "guide_bg_bai_thu.png")

# 2. BAN TAU — Naval Radar Sonar Grid
im_bnt = base_grad((16, 48, 68), (8, 26, 42), noise=3, seed=3)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
for gx in range(0, W, 24):
    d.line((gx, 0, gx, H), fill=(76, 198, 232, 24), width=1)
for gy in range(0, H, 24):
    d.line((0, gy, W, gy), fill=(76, 198, 232, 24), width=1)
cx, cy = W - 64, H // 2
for rr in (18, 34, 50):
    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=(96, 224, 248, 72), width=1)
d.line((cx - 56, cy, cx + 56, cy), fill=(96, 224, 248, 56), width=1)
d.line((cx, cy - 52, cx, cy + 52), fill=(96, 224, 248, 56), width=1)
d.pieslice((cx - 50, cy - 50, cx + 50, cy + 50), start=300, end=355, fill=(96, 232, 214, 38))
d.ellipse((cx + 16, cy - 18, cx + 22, cy - 12), fill=(255, 112, 112, 190))
bnt = finalize(im_bnt, ov, (86, 198, 232, 115), "guide_bg_ban_tau.png")

# 3. CO TY PHU — Classic Royal Felt Board & Gold Trim
im_ctp = base_grad((28, 92, 68), (16, 54, 42), noise=5, seed=4)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
# Subtle diagonal diamond felt stitch
for x in range(-H, W + H, 28):
    d.line((x, 0, x + H, H), fill=(242, 206, 118, 22), width=1)
    d.line((x + H, 0, x, H), fill=(242, 206, 118, 16), width=1)
# Golden coin / dice silhouette right
d.ellipse((W - 86, 20, W - 26, 80), outline=(244, 202, 92, 72), width=2)
d.rounded_rectangle((W - 56, 44, W - 18, 82), radius=5, fill=(244, 202, 92, 30), outline=(255, 226, 134, 80))
ctp = finalize(im_ctp, ov, (236, 194, 92, 130), "guide_bg_co_ty_phu.png")

# 4. DAO CHINH — Imperial Crimson Velvet & Baroque Gold
im_dc = base_grad((86, 24, 38), (44, 12, 22), noise=5, seed=5)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
for x in range(0, W + 32, 32):
    for y in range(0, H + 32, 32):
        d.polygon([(x, y - 10), (x + 10, y), (x, y + 10), (x - 10, y)], outline=(238, 192, 98, 28))
# Royal crown watermark right
ccx, ccy = W - 56, H // 2 + 4
crown = [(ccx - 24, ccy + 14), (ccx - 28, ccy - 10), (ccx - 10, ccy + 2),
         (ccx, ccy - 18), (ccx + 10, ccy + 2), (ccx + 28, ccy - 10), (ccx + 24, ccy + 14)]
d.polygon(crown, fill=(238, 192, 98, 42), outline=(255, 220, 128, 92))
dc = finalize(im_dc, ov, (226, 178, 88, 125), "guide_bg_dao_chinh.png")

# 5. HOA THANH — Warm Artist Canvas & Soft Pastel Wash
im_ht = base_grad((238, 228, 212), (212, 198, 182), noise=5, seed=6)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
# Subtle canvas weave
for y in range(0, H, 6):
    d.line((0, y, W, y), fill=(160, 140, 120, 14), width=1)
# Soft watercolor pastel splashes right side
d.ellipse((W - 120, 10, W - 40, 88), fill=(116, 198, 224, 62))
d.ellipse((W - 86, 26, W - 12, 100), fill=(242, 148, 168, 56))
d.ellipse((W - 64, 4, W - 4, 62), fill=(246, 206, 104, 62))
ov = ov.filter(ImageFilter.GaussianBlur(radius=3))
ht = finalize(im_ht, ov, (124, 96, 76, 130), "guide_bg_hoa_thanh.png")

# 6. MA SOI — Moonlit Gothic Indigo Forest
im_ms = base_grad((30, 32, 62), (14, 16, 34), noise=4, seed=7)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
# Glowing pale full moon top-right
mx, my = W - 56, 36
d.ellipse((mx - 34, my - 34, mx + 34, my + 34), fill=(196, 214, 248, 34))
d.ellipse((mx - 20, my - 20, mx + 20, my + 20), fill=(224, 234, 255, 88))
# Dark pine silhouettes along bottom right
for px_t, h_t in [(W - 110, 40), (W - 86, 52), (W - 62, 34), (W - 38, 48), (W - 14, 42)]:
    d.polygon([(px_t - 14, H), (px_t, H - h_t), (px_t + 14, H)], fill=(8, 10, 22, 170))
# Faint twinkling stars
rng = random.Random(77)
for _ in range(16):
    sx, sy = rng.randint(120, W - 10), rng.randint(8, H - 30)
    d.point((sx, sy), fill=(232, 240, 255, 165))
ms = finalize(im_ms, ov, (132, 146, 206, 115), "guide_bg_ma_soi.png")

# 7. MEO NO — Volcanic Ember Blast Charcoal-Crimson
im_mn = base_grad((84, 34, 24), (36, 14, 16), noise=6, seed=8)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
# Subtle diagonal hazard stripes on right
for x in range(W - 110, W + 40, 22):
    d.polygon([(x, 0), (x + 10, 0), (x - 24, H), (x - 34, H)], fill=(246, 152, 48, 28))
# Glowing explosion burst
ex, ey = W - 48, H // 2
d.ellipse((ex - 40, ey - 40, ex + 40, ey + 40), fill=(255, 118, 42, 45))
d.ellipse((ex - 20, ey - 20, ex + 20, ey + 20), fill=(255, 206, 78, 52))
rng = random.Random(88)
for _ in range(14):
    sx, sy = rng.randint(W - 150, W - 8), rng.randint(8, H - 8)
    d.ellipse((sx, sy, sx + 2, sy + 2), fill=(255, 212, 102, 160))
mn = finalize(im_mn, ov, (242, 142, 58, 130), "guide_bg_meo_no.png")

# 8. NOI TU — Vintage Ruled Notebook Paper
im_nt = base_grad((236, 228, 204), (214, 202, 174), noise=4, seed=9)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
# Subtle blue-teal ruled lines
for gy in range(22, H, 16):
    d.line((8, gy, W - 8, gy), fill=(76, 128, 168, 46), width=1)
# Red margin line on left
d.line((76, 4, 76, H - 4), fill=(196, 76, 76, 62), width=1)
# Decorative wooden letter tile silhouettes on right
for tx, ty, ch in [(W - 76, 24, "A"), (W - 44, 48, "B")]:
    d.rounded_rectangle((tx, ty, tx + 28, ty + 28), radius=4, fill=(194, 148, 86, 82), outline=(120, 78, 36, 100))
nt = finalize(im_nt, ov, (124, 96, 64, 130), "guide_bg_noi_tu.png")

# Build 3x3 QA preview (using existing parchment for loan_bien)
parch = Image.open(os.path.join(OUT_DIR, "parchment_card_tex.png")).convert("RGBA").resize((W, H), Image.LANCZOS)
items = [parch, bt, bnt, ctp, dc, ht, ms, mn, nt]
pad = 10
sheet = Image.new("RGBA", (W * 3 + pad * 4, H * 3 + pad * 4), (10, 18, 26, 255))
for idx, tile in enumerate(items):
    r, c = divmod(idx, 3)
    sheet.alpha_composite(tile, (pad + c * (W + pad), pad + r * (H + pad)))
sheet.save(QA_PATH)
print("Forged 8 bespoke guide card backgrounds + 3x3 QA sheet.")
