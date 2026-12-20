"""Forge a luxury 64x64 royal pixel-art icon for Đoàn Thuyền Hoàng Gia (express_line.png)."""
import os
import shutil
from PIL import Image, ImageDraw

OUT_WEB = r"c:\Users\congk\bang\web-preview\assets\cards\express_line.png"
OUT_STUDIO = r"c:\Users\congk\bang\studio\public\assets\cards\express_line.png"
QA_PATH = r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\express_line_royal_qa.png"

S = 64
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
px = img.load()


def put(x, y, col):
    if 0 <= x < S and 0 <= y < S:
        px[x, y] = col


def rect(x0, y0, x1, y1, col):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(x, y, col)


def hline(x0, x1, y, col):
    for x in range(x0, x1 + 1):
        put(x, y, col)


def vline(x, y0, y1, col):
    for y in range(y0, y1 + 1):
        put(x, y, col)


# Palette — Royal Crimson, Imperial Gold, Mahogany, Sapphire Sea, Warm Ivory
OUT = (18, 12, 22, 255)
GOLD_HI = (255, 240, 158, 255)
GOLD = (232, 184, 62, 255)
GOLD_SH = (164, 114, 24, 255)
GOLD_DK = (108, 70, 14, 255)

WOOD_HI = (158, 94, 46, 255)
WOOD = (118, 64, 28, 255)
WOOD_SH = (76, 38, 18, 255)
WOOD_DK = (48, 22, 12, 255)

RED_HI = (224, 68, 82, 255)
RED = (176, 32, 48, 255)
RED_SH = (116, 18, 32, 255)

IVORY_HI = (255, 250, 232, 255)
IVORY = (242, 228, 194, 255)
IVORY_SH = (204, 182, 140, 255)
IVORY_DK = (156, 134, 98, 255)

NAVY_HI = (78, 124, 192, 255)
NAVY = (42, 72, 134, 255)
NAVY_SH = (24, 42, 86, 255)

SEA_HI = (118, 214, 246, 255)
SEA_FOAM = (232, 250, 255, 255)
SEA = (38, 122, 178, 255)
SEA_SH = (22, 76, 126, 255)
SEA_DK = (12, 42, 82, 255)

WIN_GLOW = (255, 228, 118, 255)

# Keep silhouette ultra-clean & iconic at 46×46 and 64×64
# (no clipped edge slivers behind the main galleon hull)

# === 2. Main Royal Flagship Masts & Rigging ===
# Foremast (right-center) & Mainmast (center) & Mizzenmast (left)
vline(19, 17, 42, WOOD_DK)
vline(20, 17, 42, WOOD)
vline(34, 6, 44, WOOD_DK)
vline(35, 6, 44, WOOD_HI)
vline(48, 14, 44, WOOD_DK)
vline(49, 14, 44, WOOD)

# Subtle rigging diagonal lines
d = ImageDraw.Draw(img)
d.line((34, 8, 14, 34), fill=(96, 72, 54, 190), width=1)
d.line((36, 8, 56, 36), fill=(96, 72, 54, 190), width=1)
d.line((49, 16, 61, 41), fill=(96, 72, 54, 180), width=1)

# === 3. Royal Crimson Pennants & Navy Streamers ===
# Main mast huge gilded royal pennant (flying left)
for x in range(21, 34):
    yo = 0 if x > 28 else (1 if x > 24 else 2)
    put(x, 6 + yo, GOLD_HI if x > 31 else RED_HI)
    put(x, 7 + yo, RED)
    put(x, 8 + yo, RED_SH)
put(20, 9, RED_SH)
put(34, 5, GOLD_HI)
put(35, 5, GOLD)
put(34, 4, GOLD_HI)

# Mizzen pennant (royal blue & gold tip)
hline(12, 19, 17, NAVY_HI)
hline(11, 19, 18, NAVY)
put(19, 16, GOLD_HI)

# Fore pennant (crimson)
hline(41, 48, 14, RED_HI)
hline(40, 48, 15, RED)
put(48, 13, GOLD_HI)

# === 4. Ornate Billowing Sails ===
def draw_sail(cx, y0, y1, half_w_top, half_w_bot, is_royal_main=False):
    h = y1 - y0
    for y in range(y0, y1 + 1):
        t = (y - y0) / max(1, h)
        bulge = 2 if 0.25 < t < 0.8 else (1 if 0.1 < t < 0.92 else 0)
        hw_l = int(half_w_top + (half_w_bot - half_w_top) * t) - 1
        hw_r = int(half_w_top + (half_w_bot - half_w_top) * t) + bulge
        x0, x1 = cx - hw_l, cx + hw_r
        put(x0 - 1, y, OUT)
        put(x1 + 1, y, OUT)
        for x in range(x0, x1 + 1):
            frac = (x - x0) / max(1, x1 - x0)
            if y == y0 or y == y1:
                put(x, y, GOLD_SH if is_royal_main else IVORY_DK)
            elif frac < 0.22:
                put(x, y, IVORY_DK)
            elif frac < 0.55:
                put(x, y, IVORY)
            elif frac < 0.86:
                put(x, y, IVORY_HI)
            else:
                put(x, y, IVORY_SH)
        # Subtle royal crimson border stripes on main sail
        if is_royal_main and (y == y0 + 1 or y == y1 - 1):
            hline(x0 + 1, x1 - 1, y, RED)
    # Yardarm
    hline(cx - half_w_top - 2, cx + half_w_top + 2, y0 - 1, WOOD_DK)
    hline(cx - half_w_top - 1, cx + half_w_top + 1, y0 - 1, GOLD_SH if is_royal_main else WOOD_HI)


# Mizzen sail (left, behind stern)
draw_sail(20, 22, 33, 4, 5, is_royal_main=False)
# Royal blue stripe on mizzen
hline(16, 25, 27, NAVY)
hline(16, 25, 28, NAVY_HI)

# Fore topsail & mainsail (right)
draw_sail(48, 19, 27, 4, 5, is_royal_main=False)
hline(45, 53, 23, NAVY)
draw_sail(48, 30, 39, 5, 7, is_royal_main=False)
hline(44, 54, 34, RED)
hline(44, 54, 35, RED_SH)

# Main Topgallant Sail (high center)
draw_sail(35, 11, 19, 5, 6, is_royal_main=False)
hline(31, 40, 15, RED_HI)
hline(31, 40, 16, RED)

# Grand Royal Mainsail (centerpiece with GOLDEN CROWN emblem!)
draw_sail(35, 22, 38, 8, 10, is_royal_main=True)

# Draw crisp Royal Gold Crown on the main sail (centered around x=35, y=30)
crown_pts = [
    # Base band
    (30, 33), (31, 33), (32, 33), (33, 33), (34, 33), (35, 33), (36, 33), (37, 33), (38, 33), (39, 33), (40, 33),
    (30, 32), (31, 32), (32, 32), (33, 32), (34, 32), (35, 32), (36, 32), (37, 32), (38, 32), (39, 32), (40, 32),
    # Mid body
    (30, 31), (31, 31), (32, 31), (33, 31), (34, 31), (35, 31), (36, 31), (37, 31), (38, 31), (39, 31), (40, 31),
    (30, 30), (31, 30), (33, 30), (34, 30), (35, 30), (36, 30), (37, 30), (39, 30), (40, 30),
    # 3 spikes
    (29, 29), (30, 29), (34, 29), (35, 29), (36, 29), (40, 29), (41, 29),
    (29, 28), (35, 28), (41, 28),
    (35, 27),
]
# Crimson shadow backdrop for contrast
for x, y in crown_pts:
    put(x, y + 1, RED_SH)
for x, y in crown_pts:
    if y <= 28:
        put(x, y, GOLD_HI)
    elif y == 33:
        put(x, y, GOLD_SH)
    else:
        put(x, y, GOLD)
# Ruby jewel center on crown band
put(35, 31, RED_HI)
put(32, 32, NAVY_HI)
put(38, 32, NAVY_HI)

# === 5. Grand Mahogany & Gilded Galleon Hull ===
# High ornate stern castle (left)
for y in range(34, 42):
    x_l = 10 + max(0, (36 - y))
    x_r = 25
    put(x_l - 1, y, OUT)
    put(x_r + 1, y, OUT)
    for x in range(x_l, x_r + 1):
        if y == 34:
            put(x, y, GOLD_HI)
        elif y == 35:
            put(x, y, RED)
        elif y in (37, 38) and x in (13, 14, 17, 18, 21, 22):
            put(x, y, WIN_GLOW)
        elif y == 39:
            put(x, y, GOLD)
        else:
            put(x, y, WOOD_HI if x > 18 else WOOD)
# Royal Stern Lanterns (gold glowing)
rect(9, 31, 11, 33, GOLD_SH)
put(10, 32, WIN_GLOW)
put(10, 30, GOLD_HI)

# Bowsprit (diagonal gilded spear jutting right)
for i in range(11):
    put(53 + i, 40 - (i // 2), GOLD_SH if i > 7 else WOOD_HI)
    put(53 + i, 39 - (i // 2), GOLD_HI if i > 8 else GOLD)
# Small jib sail tip
d.polygon([(52, 30), (61, 35), (52, 39)], fill=IVORY, outline=IVORY_DK)

# Main lower hull with curved prow & gold trim
for y in range(41, 51):
    t = (y - 41) / 9
    x_l = int(11 + t * 5)
    x_r = int(56 - t * 6)
    put(x_l - 1, y, OUT)
    put(x_r + 1, y, OUT)
    for x in range(x_l, x_r + 1):
        if y == 41:
            put(x, y, GOLD_HI)
        elif y == 42:
            put(x, y, NAVY)
        elif y == 43:
            put(x, y, GOLD)
        elif y == 45 and x in (20, 24, 28, 32, 36, 40, 44, 48):
            put(x, y, OUT)
            put(x + 1, y, GOLD_SH)
        elif y == 47:
            put(x, y, GOLD_SH)
        elif y <= 46:
            put(x, y, WOOD_HI if x > 36 else WOOD)
        else:
            put(x, y, WOOD_SH if y < 50 else WOOD_DK)
hline(16, 50, 51, OUT)

# Golden figurehead gleam at prow
rect(54, 41, 56, 43, GOLD_HI)
put(57, 41, GOLD_HI)
put(57, 42, GOLD)

# === 6. Crisp Royal Blue Sea Waves & White Foam ===
for y in range(50, 58):
    for x in range(4, 60):
        # Taper wave pad left/right nicely
        edge = abs(x - 32)
        if y == 50 and edge < 23:
            if (x // 4) % 2 == 0:
                put(x, y, SEA_FOAM)
            else:
                put(x, y, SEA_HI)
        elif y == 51 and edge < 26:
            put(x, y, SEA_HI if (x + y) % 5 < 2 else SEA)
        elif y == 52 and edge < 27:
            put(x, y, SEA_FOAM if (x % 9 == 0) else SEA)
        elif y == 53 and edge < 26:
            put(x, y, SEA if (x % 6 < 4) else SEA_SH)
        elif y == 54 and edge < 24:
            put(x, y, SEA_SH)
        elif y == 55 and edge < 20:
            put(x, y, SEA_DK)
        elif y == 56 and edge < 14:
            put(x, y, SEA_DK)

# === 7. Golden Royal Sparkles ===
def sparkle(sx, sy, col=GOLD_HI):
    put(sx, sy, (255, 255, 240, 255))
    put(sx - 1, sy, col)
    put(sx + 1, sy, col)
    put(sx, sy - 1, col)
    put(sx, sy + 1, col)

sparkle(15, 11)
sparkle(52, 9)
sparkle(58, 25, (255, 248, 200, 255))
sparkle(6, 29, GOLD)

# Save production copies & 4x QA preview
os.makedirs(os.path.dirname(OUT_WEB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_STUDIO), exist_ok=True)
img.save(OUT_WEB)
shutil.copy2(OUT_WEB, OUT_STUDIO)

qa = Image.new("RGBA", (S * 4, S * 4), (16, 30, 42, 255))
qa.alpha_composite(img.resize((S * 4, S * 4), Image.NEAREST))
qa.save(QA_PATH)
print("Saved royal express_line.png to web-preview, studio, and QA preview.")
