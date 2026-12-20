"""Render 3 bespoke maritime textured banner frames for Hub Daily, Leaderboard, and Friends pages."""
import math
import os
import random
from PIL import Image, ImageDraw

OUT_DIR = r"c:\Users\congk\bang\web-preview\assets\ui"
os.makedirs(OUT_DIR, exist_ok=True)
W, H = 960, 180


def draw_sailcloth_base(draw, img, c_top, c_bot, stripe_alpha=10, seed=42):
    rng = random.Random(seed)
    px = img.load()
    for y in range(H):
        t = y / max(1, H - 1)
        r = int(c_top[0] + (c_bot[0] - c_top[0]) * t)
        g = int(c_top[1] + (c_bot[1] - c_top[1]) * t)
        b = int(c_top[2] + (c_bot[2] - c_top[2]) * t)
        for x in range(W):
            weave = (stripe_alpha if (x % 6 == 0) else 0) + (stripe_alpha // 2 if (y % 6 == 0) else 0)
            jitter = rng.randint(-3, 3)
            px[x, y] = (
                max(0, min(255, r + weave + jitter)),
                max(0, min(255, g + weave + jitter)),
                max(0, min(255, b + weave + jitter)),
                255,
            )


def draw_nautical_waves(overlay, color, y_base, amp=8, freq=0.018):
    d = ImageDraw.Draw(overlay)
    pts = [(x, y_base + math.sin(x * freq) * amp) for x in range(0, W + 4, 8)]
    pts += [(W, H), (0, H)]
    d.polygon(pts, fill=color)


def draw_compass_ring(overlay, cx, cy, r_outer, color):
    d = ImageDraw.Draw(overlay)
    d.ellipse((cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer), outline=color, width=2)
    d.ellipse((cx - r_outer + 14, cy - r_outer + 14, cx + r_outer - 14, cy + r_outer - 14), outline=color, width=1)
    for k in range(16):
        ang = k * math.pi / 8
        inner = r_outer - (18 if k % 2 == 0 else 10)
        d.line(
            (cx + math.cos(ang) * inner, cy + math.sin(ang) * inner,
             cx + math.cos(ang) * r_outer, cy + math.sin(ang) * r_outer),
            fill=color, width=2 if k % 4 == 0 else 1,
        )
    for ang in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        tip = (cx + math.cos(ang) * (r_outer - 4), cy + math.sin(ang) * (r_outer - 4))
        p1 = (cx + math.cos(ang + 0.25) * 14, cy + math.sin(ang + 0.25) * 14)
        p2 = (cx + math.cos(ang - 0.25) * 14, cy + math.sin(ang - 0.25) * 14)
        d.polygon([tip, p1, (cx, cy), p2], outline=color)


def draw_brass_trim(overlay, border_col):
    d = ImageDraw.Draw(overlay)
    d.line((0, 1, W, 1), fill=border_col, width=2)
    d.line((0, H - 2, W, H - 2), fill=border_col, width=2)
    # Subtle brass rivets along top & bottom edges
    for x in range(44, W - 30, 110):
        d.ellipse((x - 2, 6, x + 2, 10), fill=(238, 200, 106, 95))
        d.ellipse((x - 2, H - 11, x + 2, H - 7), fill=(238, 200, 106, 75))


# 1. DAILY — Warm Lantern Gold & Deep Ocean Teal
img_d = Image.new("RGBA", (W, H))
draw_sailcloth_base(None, img_d, (27, 56, 68), (15, 34, 44), stripe_alpha=4, seed=11)
ov_d = Image.new("RGBA", (W, H), (0, 0, 0, 0))
draw_nautical_waves(ov_d, (226, 184, 91, 18), H - 34, amp=9, freq=0.015)
draw_nautical_waves(ov_d, (255, 224, 138, 12), H - 18, amp=6, freq=0.024)
# Sunburst / lantern rays on right side
dd = ImageDraw.Draw(ov_d)
cx, cy = W - 150, H // 2
for r in (96, 68, 42):
    dd.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(242, 200, 104, 42), width=2)
for k in range(12):
    ang = k * math.pi / 6
    dd.line((cx + math.cos(ang) * 44, cy + math.sin(ang) * 44,
             cx + math.cos(ang) * 115, cy + math.sin(ang) * 115),
            fill=(242, 200, 104, 34), width=2)
# Stylized brass coin emblem
dd.ellipse((cx - 24, cy - 24, cx + 24, cy + 24), fill=(214, 166, 68, 65), outline=(250, 218, 128, 120), width=2)
dd.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), outline=(250, 218, 128, 85), width=1)
draw_brass_trim(ov_d, (218, 176, 86, 110))
Image.alpha_composite(img_d, ov_d).save(os.path.join(OUT_DIR, "hub_frame_daily.png"))


# 2. LEADERBOARD — Regal Midnight Navy & Antique Gold Laurel/Compass
img_r = Image.new("RGBA", (W, H))
draw_sailcloth_base(None, img_r, (20, 42, 62), (10, 24, 38), stripe_alpha=4, seed=22)
ov_r = Image.new("RGBA", (W, H), (0, 0, 0, 0))
draw_compass_ring(ov_r, W - 160, H // 2 + 6, 86, (232, 192, 96, 56))
draw_nautical_waves(ov_r, (124, 180, 214, 16), H - 28, amp=7, freq=0.017)
# Subtle crown/chevron emblem right side
dr = ImageDraw.Draw(ov_r)
ccx, ccy = W - 160, H // 2 + 6
crown = [(ccx - 22, ccy + 12), (ccx - 26, ccy - 10), (ccx - 10, ccy + 2),
         (ccx, ccy - 16), (ccx + 10, ccy + 2), (ccx + 26, ccy - 10), (ccx + 22, ccy + 12)]
dr.polygon(crown, fill=(238, 196, 98, 52), outline=(252, 222, 134, 118))
draw_brass_trim(ov_r, (226, 184, 91, 120))
Image.alpha_composite(img_r, ov_r).save(os.path.join(OUT_DIR, "hub_frame_rank.png"))


# 3. FRIENDS — Seafoam Slate & Twin Compass Rings
img_f = Image.new("RGBA", (W, H))
draw_sailcloth_base(None, img_f, (20, 52, 58), (11, 30, 36), stripe_alpha=4, seed=33)
ov_f = Image.new("RGBA", (W, H), (0, 0, 0, 0))
draw_compass_ring(ov_f, W - 190, H // 2 + 4, 60, (112, 214, 206, 48))
draw_compass_ring(ov_f, W - 115, H // 2 - 4, 48, (232, 194, 102, 46))
draw_nautical_waves(ov_f, (92, 198, 192, 18), H - 26, amp=8, freq=0.016)
draw_brass_trim(ov_f, (130, 206, 198, 95))
Image.alpha_composite(img_f, ov_f).save(os.path.join(OUT_DIR, "hub_frame_friends.png"))

print("Generated: hub_frame_daily.png, hub_frame_rank.png, hub_frame_friends.png")
