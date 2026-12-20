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
BUILD_DIR = ROOT / "studio" / "out" / "cards"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"

PALETTE = {
    "k": "#0d1017",  # crisp dark ink outline
    "w": "#f4f6fa",  # bright ivory highlight
    "s": "#cfd6e3",  # steel / silver light
    "d": "#8e99ad",  # steel shadow
    "n": "#495469",  # iron dark
    "g": "#f4c95d",  # gold bright
    "y": "#dfa232",  # brass midtone
    "b": "#996515",  # bronze dark
    "r": "#e8565d",  # red bright / flame
    "c": "#b82d36",  # crimson midtone
    "m": "#781920",  # dark maroon
    "e": "#52d198",  # emerald bright
    "t": "#2b8f64",  # pine midtone
    "f": "#18593d",  # dark green
    "a": "#5ee3ff",  # cyan bright / sea
    "q": "#2799b8",  # ocean midtone
    "u": "#175e78",  # deep sea
    "o": "#b06a38",  # wood bright
    "h": "#6e3b17",  # wood dark
    "p": "#9b6be8",  # purple bright
    "v": "#5e36a3",  # purple dark
}

# 22 distinct 14x12 pixel arts rendered on 16x16 canvas with 1px solid outline
BASE_CARDS = {
    # Attack
    "quickdraw": [
        ".........rg...",
        "........rwrg..",
        ".......rgyyr..",
        "sswwwww.rg....",
        "nnssssww......",
        "nndddnnn......",
        "oodnnn........",
        "hhon..........",
        "hh............",
        "..............",
    ],
    "duel": [
        ".ww........ww.",
        "..ww......ww..",
        "...ww....ww...",
        "....ss..ss....",
        ".....g..g.....",
        "....ggssgg....",
        "...gg.ww.gg...",
        "..oo..ww..oo..",
        "..hh......hh..",
        "..............",
    ],
    # Defense
    "dodge": [
        ".....gg.......",
        "..ooggwggoo...",
        "...ooggwggoo..",
        "..oo.ooy..oo..",
        "ggggooyyoo.gg.",
        "...oooo.ooo...",
        "..qqaaqqaaqq..",
        ".uuqqqaaqquuu.",
        "..uu......uu..",
        "..............",
    ],
    # Heal
    "whiskey": [
        ".....ooww.....",
        ".....ooss.....",
        ".....oooh.....",
        "....ggyybb....",
        "...ggoohhbb...",
        "...ooyyggoo...",
        "...ooyyygoo...",
        "...hhbbbhhh...",
        "...ggyybbbb...",
        "....hhbbhh....",
    ],
    "watering_hole": [
        ".....rrww.....",
        "....rrccww....",
        "...ggyyyybb...",
        "...oowwoohh...",
        "...oowwwwhh...",
        "qqqqoohhhhqqqq",
        "aaqqaaqqaaqqaa",
        "uuqquuqquuqquu",
        "..............",
    ],
    # Disruption & Steal
    "rustle": [
        "......rr......",
        "....rryyrr....",
        "..rrwwggwwrr..",
        "..rrooyyoorr..",
        "...ooohhooo...",
        "..hhhoohhohh..",
        "..hhoooohhhh..",
        "...mmhhhhmm...",
        "..............",
    ],
    "snatch": [
        "......ss......",
        ".....ssww.....",
        "......dd......",
        "......dd......",
        "......dd..gg..",
        "..ss..dd..yy..",
        "..ss..dd..bb..",
        "...ssddd..bb..",
        "....ssss..gg..",
        "..............",
    ],
    # Utility & Draw
    "trading_post": [
        "..rrwwrrwwrr..",
        "..ccssccsscc..",
        "..oooyyyoooh..",
        "..oogwggoohh..",
        "..oogyygoohh..",
        "..oooyyyoooh..",
        "qqqqaqqqaaqqqq",
        "uuqquuqquuqquu",
        "..............",
    ],
    "mail_coach": [
        "......ww......",
        ".....wwwss....",
        "....wwwwwss...",
        ".....ooo......",
        ".oowwoowwoohh.",
        "..oooggyyooo..",
        "...hhhhhhhh...",
        "qqaaqqaaqqaaqq",
        "uuqquuqquuqquu",
    ],
    "express_line": [
        "....gg..gg....",
        "...www..www...",
        "..wwwwsswwww..",
        "...ooo..ooo...",
        ".ggooggwooggg.",
        "..yyooyyooyy..",
        ".qqaaqqaaqqaa.",
        "uuqquuqquuqquu",
    ],
    # AoE
    "stampede": [
        "....ppppvv....",
        "..ppwwppwwvv..",
        "..ppkappkavv..",
        "..ppppppppvv..",
        ".vv.pp..pp.vv.",
        "vv.qqaaqqa..vv",
        "aaqqaaqqaaqqaa",
        "uuqquuqquuqquu",
    ],
    "volley_fire": [
        ".......rgg....",
        "ssww...rwy....",
        "nndd...rgg....",
        "ssww...rgg....",
        "nndd...rwy....",
        "ssww...rgg....",
        "nndd..........",
        "oohh..ooohh...",
        "..............",
    ],
    # Delay
    "stockade": [
        ".ss.ss.ss.ss..",
        ".dd.dd.dd.dd..",
        ".ssssssssssss.",
        ".dd.dd.dd.dd..",
        ".dd.dd.dd.dd..",
        ".ssssssssssss.",
        ".dd.dd.dd.dd..",
        ".dd.dd.dd.dd..",
        ".nn.nn.nn.nn..",
    ],
    "powder_keg": [
        "......rgg.....",
        ".....ywwg.....",
        "....y.........",
        "...nnnnnn.....",
        "..nnwwssnn....",
        "..nnssddnn....",
        "..nnsrrdnn....",
        "..nnndddnn....",
        "...nnnnnn.....",
    ],
    # Weapons
    "frontier_six": [
        "...sswwssww...",
        "..nnssnnssdd..",
        "..nnssnnssdd..",
        "..oooyyyoooh..",
        "..hhbbbbhhhh..",
        "...hh...hh....",
        "..............",
    ],
    "twin_iron": [
        "....gg..gg....",
        "..sswwsswwss..",
        "..nnssnnssdd..",
        "..ggggggggyy..",
        "..nnddnndddd..",
        "..ooohhoohhh..",
        "..............",
    ],
    "long_repeater": [
        "wwwwwwwwwwss..",
        "ssssssssssdd..",
        "ddddddddnnnn..",
        ".oohhoo.ggyy..",
        ".hh..hh.bbbb..",
        "..............",
    ],
    "cavalry_carbine": [
        "......wwwwss..",
        "....wwwwssdd..",
        "..oooyyydddd..",
        "..hhggbb..nn..",
        "..hhbb....nn..",
        "..............",
    ],
    "buffalo_rifle": [
        "....rgg.......",
        "...rwy........",
        "..nnnnwwssdd..",
        ".nnnnnssdddd..",
        ".ggyybbbnn....",
        ".oohhhhhhh....",
        ".hh.....hh....",
    ],
    # Equipment
    "iron_plate": [
        "..sswwwwssdd..",
        ".sswssssssddd.",
        ".ssgwwssggddd.",
        ".ssgssssggddd.",
        "..ssdddddddd..",
        "...ssddddnn...",
        "....ssddnn....",
        ".....nnnn.....",
    ],
    "brass_spyglass": [
        "..........gg..",
        "........ggyy..",
        "......ggyyaa..",
        "....ggyyqqaq..",
        "..ggyybb..uu..",
        "ggyybb........",
        "ybbb..........",
        "..............",
    ],
    "saddle_horse": [
        "......ww......",
        ".....wwws.....",
        "....wwwwws....",
        "...wwwwwwss...",
        "..wwwwwwwwss..",
        "..ssssssssdd..",
        "......oo......",
        "..oooohhhhh...",
        "..hh......hh..",
    ],
}


def build_spec(name: str, rows: list[str]) -> dict:
    w = max(len(r) for r in rows)
    h = len(rows)
    ox = max(1, (16 - w) // 2)
    oy = max(1, (16 - h) // 2)
    return {
        "schema": "codeart2d.pixelspec.v1",
        "name": name,
        "canvas": [16, 16],
        "anchor_px": [8, 15],
        "palette": PALETTE,
        "outline": {"mode": "solid", "color": "k"},
        "layers": [{"name": "art", "origin": [ox, oy], "rows": rows}],
    }


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    STUDIO_DIR.mkdir(parents=True, exist_ok=True)
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    for name, rows in BASE_CARDS.items():
        spec_path = SPEC_DIR / f"{name}.pixelspec.json"
        spec_path.write_text(json.dumps(build_spec(name, rows), indent=2), encoding="utf-8")
        out_dir = BUILD_DIR / name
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

    # Build QA contact sheet (6x4 grid)
    names = list(BASE_CARDS.keys())
    cols = 6
    rows_cnt = (len(names) + cols - 1) // cols
    im = Image.new("RGBA", (cols * 100, rows_cnt * 96), (18, 21, 29, 255))
    dr = ImageDraw.Draw(im)
    for i, n in enumerate(names):
        pic = Image.open(EXPORT_DIR / f"{n}.png").resize((56, 56), Image.NEAREST)
        x, y = (i % cols) * 100 + 22, (i // cols) * 96 + 10
        dr.rounded_rectangle((x - 8, y - 4, x + 64, y + 60), radius=6, fill=(28, 33, 45, 255), outline=(92, 102, 124, 255))
        im.paste(pic, (x, y), pic)
        dr.text((x - 10, y + 64), n[:13], fill=(235, 240, 248, 255))
    qa_path = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_base_cards_qa.png")
    im.save(qa_path)
    print(f"Rendered {len(names)} base cards via agent-sprite-forge!")


if __name__ == "__main__":
    main()
