import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\congk\bang")
RENDER_SCRIPT = ROOT / "tools" / "agent-sprite-forge" / "skills" / "codeart2d" / "scripts" / "render_pixelspec.py"
SPEC_DIR = ROOT / "studio" / "specs" / "cards"
BUILD_DIR = ROOT / "studio" / "out" / "deck"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"

PALETTE = {
    "k": "#0d1017",  # crisp dark ink
    "w": "#f4f6fa",  # pure ivory shine
    "s": "#cfd6e3",  # silver / paper edge light
    "d": "#8e99ad",  # paper edge shade
    "g": "#f4c95d",  # bright gold
    "y": "#dfa232",  # brass midtone
    "b": "#996515",  # bronze dark
    "r": "#e8565d",  # bright crimson / hearts / diamonds
    "c": "#b82d36",  # deep crimson
    "n": "#142a40",  # deep navy ocean
    "q": "#1e4b6e",  # royal ocean midtone
    "a": "#3988ad",  # sheen ocean highlight
    "u": "#0d1c2b",  # dark navy shadow
    "p": "#e6d3a7",  # warm parchment paper edge
    "t": "#b59d6b",  # shaded parchment paper edge
}

# Build a crisp 32x44 3D stacked ocean-gold card deck back
def build_deck_rows() -> list[str]:
    W, H = 30, 42
    grid = [["." for _ in range(W)] for _ in range(H)]

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            grid[y][x] = ch

    # Bottom 5 stacked card edges (3D thickness)
    for y in range(36, 41):
        ch = "p" if y % 2 == 0 else "t"
        for x in range(1, 27):
            put(x, y, ch)
        put(0, y, "k")
        put(27, y, "k")
    for x in range(1, 27):
        put(x, 41, "k")

    # Right 3D shadow edge
    for y in range(2, 41):
        put(27, y, "t" if y % 2 == 0 else "b")
        put(28, y, "k")

    # Top face card (0..26, 0..35)
    for x in range(1, 27):
        put(x, 0, "k")
        put(x, 35, "k")
    for y in range(1, 35):
        put(0, y, "k")
        put(26, y, "k")

    # Outer gold frame
    for x in range(1, 26):
        put(x, 1, "g")
        put(x, 2, "y")
        put(x, 33, "y")
        put(x, 34, "b")
    for y in range(2, 34):
        put(1, y, "g")
        put(2, y, "y")
        put(24, y, "y")
        put(25, y, "b")

    # Inner ocean-navy field with diagonal sheen
    for y in range(3, 33):
        for x in range(3, 24):
            diag = x + y
            if diag < 18:
                put(x, y, "a")
            elif diag < 26:
                put(x, y, "q")
            elif diag < 38:
                put(x, y, "n")
            else:
                put(x, y, "u")

    # Inner hairline gold border
    for x in range(5, 22):
        put(x, 4, "y")
        put(x, 31, "b")
    for y in range(4, 32):
        put(5, y, "y")
        put(21, y, "b")

    # 4 Brass corner studs
    for sx, sy in [(4, 3), (22, 3), (4, 32), (22, 32)]:
        put(sx, sy, "g")

    # Central golden compass-rose medallion (centered at 13, 16)
    cx, cy = 13, 16
    for y in range(cy - 6, cy + 7):
        for x in range(cx - 6, cx + 7):
            dist2 = (x - cx) ** 2 + (y - cy) ** 2
            if 24 <= dist2 <= 38:
                put(x, y, "g" if (x + y < cx + cy) else ("y" if (x <= cx) else "b"))
            elif dist2 < 24:
                put(x, y, "u" if dist2 > 14 else "n")

    # Crisp 4-point compass star inside medallion
    star_pts = [
        (0, -5, "w"), (0, -4, "g"), (0, -3, "g"), (0, -2, "g"), (0, -1, "g"),
        (0, 1, "y"), (0, 2, "y"), (0, 3, "b"), (0, 4, "b"), (0, 5, "b"),
        (-5, 0, "g"), (-4, 0, "g"), (-3, 0, "g"), (-2, 0, "g"), (-1, 0, "g"),
        (1, 0, "y"), (2, 0, "y"), (3, 0, "b"), (4, 0, "b"), (5, 0, "b"),
        (-1, -1, "g"), (1, -1, "g"), (-1, 1, "y"), (1, 1, "b"),
        (0, 0, "w"),
    ]
    for dx, dy, ch in star_pts:
        put(cx + dx, cy + dy, ch)

    return ["".join(r) for r in grid]


SUITS = {
    "suit_hearts": [
        ".rr.rr.",
        "rwrrrrc",
        "rrrrrrc",
        ".rrrcc.",
        "..rcc..",
        "...c...",
    ],
    "suit_diamonds": [
        "...r...",
        "..rwr..",
        ".rrrrc.",
        "rrrrrcc",
        ".rrrcc.",
        "..rcc..",
        "...c...",
    ],
    "suit_clubs": [
        "..www..",
        "..wss..",
        "wwsssww",
        "wwsssss",
        ".sssss.",
        "...s...",
        "..sss..",
    ],
    "suit_spades": [
        "...w...",
        "..www..",
        ".wwsss.",
        "wwwssss",
        "wwsssss",
        "..sss..",
        ".sssss.",
    ],
}


def render_spec(name: str, canvas: list[int], rows: list[str], outline_mode: str = "none"):
    w = max(len(r) for r in rows)
    h = len(rows)
    ox = (canvas[0] - w) // 2
    oy = (canvas[1] - h) // 2
    spec = {
        "schema": "codeart2d.pixelspec.v1",
        "name": name,
        "canvas": canvas,
        "anchor_px": [canvas[0] // 2, canvas[1] - 1],
        "palette": PALETTE,
        "outline": {"mode": outline_mode, "color": "k"},
        "layers": [{"name": "art", "origin": [ox, oy], "rows": rows}],
    }
    spec_path = SPEC_DIR / f"{name}.pixelspec.json"
    spec_path.write_text(json.dumps(spec, indent=2), encoding="utf-8")
    out_dir = BUILD_DIR / name
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    res = subprocess.run(
        [sys.executable, str(RENDER_SCRIPT), "--spec", str(spec_path), "--output-dir", str(out_dir), "--preview-scale", "4"],
        env=env,
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        print(f"FAIL {name}: {res.stderr.strip() or res.stdout.strip()}")
        sys.exit(1)
    src = next(out_dir.rglob(f"{name}.png"))
    shutil.copy2(src, EXPORT_DIR / f"{name}.png")
    shutil.copy2(src, STUDIO_DIR / f"{name}.png")


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)

    render_spec("deck_back", [30, 42], build_deck_rows(), outline_mode="none")
    for sname, srows in SUITS.items():
        render_spec(sname, [9, 9], srows, outline_mode="solid")

    # Build QA image
    qa = Image.new("RGBA", (380, 220), (20, 24, 34, 255))
    dr = ImageDraw.Draw(qa)
    deck = Image.open(EXPORT_DIR / "deck_back.png").resize((120, 168), Image.NEAREST)
    qa.paste(deck, (24, 22), deck)
    dr.text((34, 196), "deck_back (30x42)", fill=(235, 240, 248, 255))

    for i, sname in enumerate(SUITS.keys()):
        sim = Image.open(EXPORT_DIR / f"{sname}.png").resize((45, 45), Image.NEAREST)
        x = 180 + (i % 2) * 90
        y = 32 + (i // 2) * 86
        qa.paste(sim, (x, y), sim)
        dr.text((x - 10, y + 52), sname.replace("suit_", ""), fill=(235, 240, 248, 255))

    qa.save(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_deck_and_suits_qa.png")
    print("Rendered deck_back.png + 4 pixel suits via agent-sprite-forge!")


if __name__ == "__main__":
    main()
