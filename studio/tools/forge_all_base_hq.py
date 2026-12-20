import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\congk\bang")
RENDER_SCRIPT = ROOT / "tools" / "agent-sprite-forge" / "skills" / "codeart2d" / "scripts" / "render_pixelspec.py"
SPEC_DIR = ROOT / "studio" / "specs" / "cards_hq"
BUILD_DIR = ROOT / "studio" / "out" / "cards_hq"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"
QA_PATH = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_all_22_base_hq_qa.png")

INK = (13, 16, 23, 255)
CLEAR = (0, 0, 0, 0)

# Unified crisp maritime PixelSpec palette (palette-exact for agent-sprite-forge)
PALETTE_MAP = {
    "k": (13, 16, 23),      # dark ink outline
    "w": (244, 246, 250),   # pure ivory / bright highlight
    "s": (186, 200, 218),   # steel light
    "d": (118, 132, 154),   # steel mid
    "n": (62, 72, 92),      # iron dark
    "g": (255, 224, 114),   # bright gold
    "y": (228, 172, 50),    # brass mid
    "b": (152, 100, 20),    # bronze dark
    "r": (236, 78, 82),     # bright crimson / fire red
    "c": (182, 42, 50),     # deep red
    "m": (116, 22, 30),     # maroon shadow
    "f": (255, 198, 70),    # flame yellow
    "x": (242, 122, 42),    # flame orange
    "e": (86, 216, 152),    # bright emerald
    "t": (42, 146, 100),    # pine green
    "a": (140, 232, 255),   # bright sea cyan
    "q": (48, 166, 212),    # ocean mid
    "u": (24, 96, 138),     # deep ocean
    "o": (192, 122, 62),    # wood light
    "h": (140, 78, 34),     # wood mid
    "j": (88, 46, 18),      # wood dark
    "p": (168, 112, 238),   # kraken purple light
    "v": (106, 56, 176),    # kraken purple dark
    "l": (244, 232, 202),   # parchment cream
}
PALETTE_HEX = {k: f"#{v[0]:02x}{v[1]:02x}{v[2]:02x}" for k, v in PALETTE_MAP.items()}

W = PALETTE_MAP["w"] + (255,)
S = PALETTE_MAP["s"] + (255,)
D = PALETTE_MAP["d"] + (255,)
N = PALETTE_MAP["n"] + (255,)
G = PALETTE_MAP["g"] + (255,)
Y = PALETTE_MAP["y"] + (255,)
B = PALETTE_MAP["b"] + (255,)
R = PALETTE_MAP["r"] + (255,)
C = PALETTE_MAP["c"] + (255,)
M = PALETTE_MAP["m"] + (255,)
F = PALETTE_MAP["f"] + (255,)
X = PALETTE_MAP["x"] + (255,)
E = PALETTE_MAP["e"] + (255,)
T = PALETTE_MAP["t"] + (255,)
A = PALETTE_MAP["a"] + (255,)
Q = PALETTE_MAP["q"] + (255,)
U = PALETTE_MAP["u"] + (255,)
O = PALETTE_MAP["o"] + (255,)
H = PALETTE_MAP["h"] + (255,)
J = PALETTE_MAP["j"] + (255,)
P = PALETTE_MAP["p"] + (255,)
V = PALETTE_MAP["v"] + (255,)
L = PALETTE_MAP["l"] + (255,)


def new_canvas():
    return Image.new("RGBA", (32, 32), CLEAR)


def nearest_key(rgb):
    best_k, best_d = "k", 1e9
    for k, prgb in PALETTE_MAP.items():
        if k == "k":
            continue
        dist = (rgb[0] - prgb[0]) ** 2 + (rgb[1] - prgb[1]) ** 2 + (rgb[2] - prgb[2]) ** 2
        if dist < best_d:
            best_d, best_k = dist, k
    return best_k


def image_to_segments(im: Image.Image) -> list[str]:
    """Convert RGBA 32x32 image into PixelSpec run-length segments, stripping outline so PixelSpec applies crisp 1px outline."""
    im = im.resize((32, 32), Image.NEAREST)
    px = im.load()
    segs = []
    for y in range(32):
        row_chars = []
        for x in range(32):
            r, g, b, a = px[x, y]
            if a < 128 or (r < 28 and g < 32 and b < 42):
                row_chars.append(".")
            else:
                row_chars.append(nearest_key((r, g, b)))
        # Keep inside 1px margin for solid outline
        row_chars[0] = "."
        row_chars[31] = "."
        if y == 0 or y == 31:
            row_chars = ["."] * 32
        # RLE encode
        out = []
        i = 0
        while i < 32:
            ch = row_chars[i]
            j = i + 1
            while j < 32 and row_chars[j] == ch:
                j += 1
            cnt = j - i
            out.append(f"{cnt}{ch}" if cnt > 1 else ch)
            i = j
        segs.append("".join(out))
    return segs


# --- 16 NEW HQ 32x32 BASE CARDS ---

def draw_duel():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Left crossed cutlass
    d.polygon([(5, 6), (9, 5), (21, 20), (18, 22)], fill=S)
    d.line([(6, 6), (19, 21)], fill=W)
    d.line([(9, 6), (21, 20)], fill=D)
    # Right crossed cutlass
    d.polygon([(26, 6), (22, 5), (10, 20), (13, 22)], fill=S)
    d.line([(25, 6), (12, 21)], fill=W)
    d.line([(22, 6), (10, 20)], fill=D)
    # Gold crossguards
    d.line([(16, 23), (24, 17)], fill=Y, width=3)
    d.line([(15, 23), (7, 17)], fill=Y, width=3)
    d.point((20, 20), fill=G); d.point((11, 20), fill=G)
    # Wood grips & gold pommels
    d.line([(20, 21), (25, 26)], fill=H, width=3)
    d.line([(11, 21), (6, 26)], fill=H, width=3)
    d.ellipse([(24, 24), (27, 27)], fill=G)
    d.ellipse([(4, 24), (7, 27)], fill=G)
    # Clash spark right at center
    d.polygon([(16, 10), (17, 13), (20, 14), (17, 15), (16, 18), (15, 15), (12, 14), (15, 13)], fill=F)
    d.rectangle([(15, 13), (16, 14)], fill=W)
    return im


def draw_watering_hole():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Calm glowing ocean horizon
    d.rectangle([(3, 21), (28, 27)], fill=U)
    d.rectangle([(3, 21), (28, 24)], fill=Q)
    d.line([(5, 21), (11, 21)], fill=A); d.line([(18, 21), (26, 21)], fill=A)
    # Warm stone harbor pier
    d.polygon([(5, 22), (26, 22), (24, 16), (7, 16)], fill=O)
    d.rectangle([(7, 16), (24, 18)], fill=L)
    # Cozy harbor tavern roof + glowing windows
    d.rectangle([(9, 10), (22, 17)], fill=L)
    d.polygon([(7, 11), (16, 4), (25, 11)], fill=C)
    d.polygon([(7, 11), (16, 4), (16, 11)], fill=R)
    d.rectangle([(11, 12), (14, 15)], fill=G)
    d.rectangle([(17, 12), (20, 15)], fill=G)
    # Little golden heart / heal sparkle overhead
    d.polygon([(16, 9), (14, 7), (15, 6), (16, 7), (17, 6), (18, 7)], fill=E)
    return im


def draw_volley_fire():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # 3 stacked naval cannon barrels firing simultaneously
    for cy in (7, 15, 23):
        d.rectangle([(4, cy), (18, cy + 4)], fill=N)
        d.rectangle([(4, cy), (18, cy + 2)], fill=D)
        d.line([(4, cy), (18, cy)], fill=S)
        d.rectangle([(17, cy - 1), (19, cy + 5)], fill=Y)
        # Golden muzzle flash
        d.polygon([(20, cy + 2), (25, cy - 2), (24, cy + 1), (28, cy + 2), (24, cy + 3), (25, cy + 6)], fill=X)
        d.rectangle([(21, cy + 1), (24, cy + 3)], fill=F)
        d.point((22, cy + 2), fill=W)
    return im


def draw_stampede():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Kraken / Sea monster dome head
    d.ellipse([(9, 5), (22, 19)], fill=V)
    d.ellipse([(10, 5), (20, 16)], fill=P)
    d.rectangle([(12, 7), (15, 9)], fill=W)
    # Glowing fierce cyan eyes
    d.rectangle([(12, 13), (14, 15)], fill=A)
    d.rectangle([(18, 13), (20, 15)], fill=A)
    d.point((13, 14), fill=W); d.point((19, 14), fill=W)
    # Thrashing tentacles
    for pts in [
        [(9, 17), (5, 13), (4, 21)],
        [(11, 18), (8, 22), (6, 26)],
        [(22, 17), (26, 13), (27, 21)],
        [(20, 18), (23, 22), (25, 26)],
    ]:
        d.line(pts, fill=V, width=3)
        d.line(pts[:2], fill=P, width=2)
    # Ocean waves base
    d.polygon([(3, 25), (9, 22), (16, 25), (23, 22), (28, 25), (28, 28), (3, 28)], fill=U)
    d.line([(4, 24), (9, 22), (16, 24), (23, 22), (27, 24)], fill=A, width=2)
    return im


def draw_snatch():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Grappling rope dropping down
    d.line([(13, 4), (13, 14)], fill=Y, width=2)
    d.line([(12, 4), (12, 14)], fill=B)
    # Heavy steel grappling hook
    d.arc([(6, 12), (20, 26)], start=0, end=190, fill=S, width=3)
    d.line([(6, 18), (9, 14)], fill=W, width=2)  # sharp left barb
    d.line([(19, 14), (22, 17)], fill=W, width=2)  # right barb
    d.point((13, 13), fill=G)
    # Shiny stolen gold coin pouch caught by hook
    d.ellipse([(17, 17), (27, 27)], fill=B)
    d.ellipse([(18, 17), (26, 25)], fill=Y)
    d.rectangle([(20, 19), (22, 21)], fill=G)
    d.line([(21, 15), (23, 17)], fill=W)
    return im


def draw_rustle():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Torn / sabotaged wooden plank with bold explosion sparks
    d.polygon([(4, 22), (26, 14), (27, 19), (5, 27)], fill=H)
    d.line([(4, 22), (26, 14)], fill=O)
    d.line([(5, 27), (27, 19)], fill=J)
    # Diagonal glowing crimson shatter / fire blast
    d.polygon([(15, 4), (19, 11), (27, 9), (21, 16), (25, 23), (17, 19), (12, 26), (12, 18), (5, 14), (12, 12)], fill=C)
    d.polygon([(15, 7), (18, 12), (23, 11), (19, 16), (21, 20), (16, 17), (13, 21), (13, 16), (9, 14), (13, 13)], fill=X)
    d.ellipse([(13, 12), (18, 17)], fill=F)
    d.point((15, 14), fill=W)
    return im


def draw_trading_post():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Striped red/cream market awning
    for i, x in enumerate(range(5, 25, 4)):
        col = R if i % 2 == 0 else L
        d.rectangle([(x, 8), (x + 3, 13)], fill=col)
    d.line([(5, 8), (26, 8)], fill=G, width=2)
    # Floating wooden barge base
    d.rectangle([(6, 14), (25, 21)], fill=H)
    d.rectangle([(6, 14), (25, 16)], fill=O)
    # Gold crate / scale goods displayed on counter
    d.rectangle([(9, 14), (14, 19)], fill=Y)
    d.line([(9, 14), (14, 14)], fill=G)
    d.rectangle([(18, 15), (22, 19)], fill=E)
    d.point((19, 16), fill=W)
    # Ocean waves underneath
    d.polygon([(3, 22), (9, 20), (16, 23), (23, 20), (28, 22), (28, 27), (3, 27)], fill=Q)
    d.line([(4, 22), (9, 20), (16, 22), (23, 20), (27, 22)], fill=A)
    return im


def draw_mail_coach():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Mast
    d.line([(15, 4), (15, 20)], fill=J, width=2)
    # Crisp billowing white sail
    d.polygon([(16, 5), (25, 10), (24, 18), (16, 17)], fill=W)
    d.polygon([(16, 13), (24, 14), (24, 18), (16, 17)], fill=S)
    # Small blue flag on mast
    d.polygon([(15, 4), (9, 6), (15, 8)], fill=Q)
    # Wooden hull
    d.polygon([(5, 19), (26, 19), (23, 24), (8, 24)], fill=H)
    d.line([(5, 19), (26, 19)], fill=O, width=2)
    # Two gold cargo seals (draw 2 cards!)
    d.rectangle([(11, 20), (14, 22)], fill=G)
    d.rectangle([(17, 20), (20, 22)], fill=G)
    # Ocean wave
    d.rectangle([(3, 24), (28, 27)], fill=Q)
    d.line([(4, 24), (10, 23), (18, 25), (27, 23)], fill=A)
    return im


def draw_express_line():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Twin golden-trimmed royal convoy masts & sails
    for mx in (11, 21):
        d.line([(mx, 5), (mx, 19)], fill=Y, width=2)
        d.polygon([(mx + 1, 6), (mx + 7, 10), (mx + 6, 17), (mx + 1, 16)], fill=L)
        d.line([(mx + 1, 15), (mx + 6, 16)], fill=S)
        d.polygon([(mx, 5), (mx - 4, 7), (mx, 8)], fill=R)
    # Royal golden ship hull
    d.polygon([(4, 19), (28, 19), (24, 24), (7, 24)], fill=B)
    d.line([(4, 19), (28, 19)], fill=G, width=2)
    # 3 bright diamond gems / cargo (draw 3!)
    for gx in (10, 15, 20):
        d.rectangle([(gx, 20), (gx + 2, 22)], fill=G)
        d.point((gx, 20), fill=W)
    d.rectangle([(3, 24), (28, 27)], fill=Q)
    d.line([(4, 24), (12, 23), (20, 25), (28, 23)], fill=A)
    return im


def draw_frontier_six():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Double-barrel brass-banded cannon (Tầm 2)
    d.polygon([(5, 11), (22, 9), (22, 14), (5, 15)], fill=S)
    d.polygon([(5, 15), (22, 13), (22, 18), (5, 19)], fill=D)
    d.line([(5, 11), (22, 9)], fill=W)
    d.rectangle([(21, 9), (23, 18)], fill=Y)
    d.rectangle([(10, 10), (12, 19)], fill=G)
    # Wooden carriage & wheel
    d.polygon([(7, 19), (19, 19), (17, 25), (6, 25)], fill=H)
    d.ellipse([(11, 20), (18, 27)], fill=J)
    d.ellipse([(13, 22), (16, 25)], fill=G)
    # Muzzle spark
    d.polygon([(24, 13), (28, 10), (27, 13), (29, 15), (26, 15), (27, 18)], fill=F)
    return im


def draw_long_repeater():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Long 12-pounder heavy deck cannon (Tầm 3)
    d.polygon([(4, 11), (27, 12), (27, 18), (4, 20)], fill=D)
    d.polygon([(4, 11), (27, 12), (27, 14), (4, 15)], fill=S)
    d.line([(4, 11), (27, 12)], fill=W)
    for rx in (10, 18):
        d.line([(rx, 11), (rx, 19)], fill=Y, width=2)
    d.ellipse([(3, 13), (6, 18)], fill=N)
    # Sturdy wheeled gun carriage
    d.polygon([(8, 20), (20, 20), (19, 25), (7, 25)], fill=H)
    d.ellipse([(8, 21), (14, 27)], fill=O)
    d.ellipse([(16, 21), (22, 27)], fill=O)
    d.point((11, 24), fill=G); d.point((19, 24), fill=G)
    return im


def draw_cavalry_carbine():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Sleek long-range brass culverin rifle (Tầm 4)
    d.polygon([(4, 22), (11, 16), (13, 19), (7, 25)], fill=H)
    d.line([(4, 22), (11, 16)], fill=O)
    d.polygon([(11, 15), (27, 7), (28, 10), (12, 18)], fill=S)
    d.line([(11, 15), (27, 7)], fill=W)
    d.line([(17, 12), (18, 15)], fill=G, width=2)
    # Brass scope mount
    d.line([(13, 12), (19, 9)], fill=Y, width=2)
    d.point((20, 8), fill=A)
    return im


def draw_buffalo_rifle():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Massive naval Leviathan mortar angled up (Tầm 5)
    d.polygon([(9, 20), (20, 8), (27, 14), (16, 26)], fill=N)
    d.polygon([(9, 20), (20, 8), (23, 10), (12, 22)], fill=D)
    d.ellipse([(20, 8), (27, 14)], fill=S)
    d.ellipse([(22, 9), (25, 12)], fill=INK)
    # Gold collar ring
    d.line([(15, 14), (21, 20)], fill=G, width=2)
    # Heavy wooden base
    d.rectangle([(6, 22), (22, 27)], fill=H)
    d.line([(6, 22), (22, 22)], fill=O, width=2)
    # Sky arc sparkle showing long range
    d.point((26, 6), fill=F); d.point((28, 9), fill=W)
    return im


def draw_twin_iron():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Rapid rotary gatling / swivel cannon (Tầm 1, Unlimited Fire!)
    d.rectangle([(6, 10), (22, 13)], fill=S)
    d.rectangle([(6, 14), (22, 17)], fill=D)
    d.rectangle([(6, 18), (22, 21)], fill=S)
    d.rectangle([(12, 9), (14, 22)], fill=G)
    d.rectangle([(21, 9), (23, 22)], fill=Y)
    # Crank handle + swivel tripod
    d.line([(6, 15), (4, 15), (4, 19)], fill=G, width=2)
    d.line([(14, 22), (14, 27)], fill=N, width=3)
    d.line([(9, 27), (19, 27)], fill=J, width=2)
    # Rapid muzzle sparks
    for sy in (11, 15, 19):
        d.polygon([(24, sy), (28, sy - 1), (26, sy), (29, sy + 1), (25, sy + 2)], fill=F)
    return im


def draw_saddle_horse():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Billowing white tailwind sail + golden wind ribbons (+1 distance)
    d.line([(13, 4), (13, 26)], fill=H, width=2)
    d.polygon([(14, 5), (25, 9), (24, 21), (14, 20)], fill=W)
    d.polygon([(14, 14), (24, 15), (24, 21), (14, 20)], fill=S)
    # Cyan wind gusts pushing from left to right
    d.line([(4, 9), (10, 9)], fill=A, width=2)
    d.line([(5, 14), (11, 14)], fill=Q, width=2)
    d.line([(3, 19), (9, 19)], fill=A, width=2)
    d.line([(9, 26), (17, 26)], fill=Y, width=2)
    return im


def draw_brass_spyglass():
    im = new_canvas(); d = ImageDraw.Draw(im)
    # Collapsible gleaming brass pirate spyglass (-1 range!)
    d.polygon([(4, 23), (11, 17), (14, 20), (7, 26)], fill=B)
    d.line([(5, 22), (11, 17)], fill=Y)
    d.polygon([(11, 16), (19, 10), (22, 14), (14, 20)], fill=Y)
    d.line([(11, 16), (19, 10)], fill=G)
    d.polygon([(19, 9), (25, 5), (28, 10), (22, 14)], fill=G)
    # Bright cyan crystal lens
    d.ellipse([(22, 6), (27, 11)], fill=Q)
    d.ellipse([(23, 7), (26, 10)], fill=A)
    d.point((24, 7), fill=W)
    return im


NEW_16 = {
    "duel": draw_duel,
    "watering_hole": draw_watering_hole,
    "volley_fire": draw_volley_fire,
    "stampede": draw_stampede,
    "snatch": draw_snatch,
    "rustle": draw_rustle,
    "trading_post": draw_trading_post,
    "mail_coach": draw_mail_coach,
    "express_line": draw_express_line,
    "frontier_six": draw_frontier_six,
    "long_repeater": draw_long_repeater,
    "cavalry_carbine": draw_cavalry_carbine,
    "buffalo_rifle": draw_buffalo_rifle,
    "twin_iron": draw_twin_iron,
    "saddle_horse": draw_saddle_horse,
    "brass_spyglass": draw_brass_spyglass,
}

# Import the 6 already-crafted HQ drawings from forge_cards_hq.py
sys.path.insert(0, str(ROOT / "studio" / "tools"))
from forge_cards_hq import HQ_CARDS as EXISTING_6

ALL_22 = {**EXISTING_6, **NEW_16}


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    for name, fn in ALL_22.items():
        im = fn()
        spec = {
            "schema": "codeart2d.pixelspec.v1",
            "name": name,
            "canvas": [32, 32],
            "anchor_px": [16, 31],
            "palette": PALETTE_HEX,
            "outline": {"mode": "solid", "color": "k"},
            "layers": [{"name": "art", "origin": [0, 0], "segments": image_to_segments(im)}],
        }
        spec_path = SPEC_DIR / f"{name}.pixelspec.json"
        spec_path.write_text(json.dumps(spec, indent=2), encoding="utf-8")

        out_dir = BUILD_DIR / name
        res = subprocess.run(
            [sys.executable, str(RENDER_SCRIPT), "--spec", str(spec_path), "--output-dir", str(out_dir), "--preview-scale", "2"],
            env=env,
            capture_output=True,
            text=True,
        )
        if res.returncode not in (0, 4):
            print(f"FAIL {name}: {res.stderr.strip() or res.stdout.strip()}")
            sys.exit(1)
        if res.returncode == 4:
            print(f"QA_WARN {name}: {res.stderr.strip()}")
        src = next(out_dir.rglob(f"{name}.png"))
        shutil.copy2(src, EXPORT_DIR / f"{name}.png")
        shutil.copy2(src, STUDIO_DIR / f"{name}.png")

    # Build 6x4 QA contact sheet
    names = list(ALL_22.keys())
    cols = 6
    rows_cnt = (len(names) + cols - 1) // cols
    qa = Image.new("RGBA", (cols * 116 + 16, rows_cnt * 144 + 16), (18, 21, 29, 255))
    dr = ImageDraw.Draw(qa)
    for i, name in enumerate(names):
        pic = Image.open(EXPORT_DIR / f"{name}.png").resize((64, 64), Image.NEAREST)
        x = 16 + (i % cols) * 116
        y = 14 + (i // cols) * 144
        dr.rounded_rectangle((x, y, x + 100, y + 128), radius=9, fill=(24, 28, 38, 255), outline=(212, 162, 60, 255), width=2)
        dr.rounded_rectangle((x + 12, y + 14, x + 88, y + 88), radius=7, fill=(38, 46, 62, 255), outline=(72, 84, 108, 255))
        qa.paste(pic, (x + 18, y + 19), pic)
        dr.text((x + 10, y + 100), name[:13], fill=(244, 246, 250, 255))
    qa.save(QA_PATH)
    print(f"Rendered ALL {len(names)}/22 HQ 32x32 base cards via agent-sprite-forge -> {QA_PATH}")


if __name__ == "__main__":
    main()
