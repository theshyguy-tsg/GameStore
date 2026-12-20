import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"c:\Users\congk\bang")
RENDER_SCRIPT = ROOT / "tools" / "agent-sprite-forge" / "skills" / "codeart2d" / "scripts" / "render_pixelspec.py"
SPEC_DIR = ROOT / "studio" / "specs" / "games"
BUILD_DIR = ROOT / "studio" / "out" / "games"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "games"

PALETTE = {
    "k": "#0d1017",
    "w": "#f4f6fa",
    "s": "#cfd6e3",
    "d": "#8e99ad",
    "n": "#495469",
    "g": "#f4c95d",
    "y": "#dfa232",
    "b": "#996515",
    "r": "#e35259",
    "c": "#b82d36",
    "m": "#781920",
    "e": "#52d198",
    "t": "#2b8f64",
    "f": "#18593d",
    "a": "#5ee3ff",
    "q": "#2799b8",
    "u": "#175e78",
    "p": "#9b6be8",
    "v": "#5e36a3",
    "o": "#b06a38",
    "h": "#703e1c",
}

GAMES = {
    "ma_soi": [
        ".dd........dd.",
        ".dnd..gg..dnd.",
        ".dndnggggndnd.",
        "..ddddggdddd..",
        "..dnrdnndrnd..",
        "..dndddddnnd..",
        "..nndwnnwddn..",
        "...nddddddn...",
        "...nnwkkwnn...",
        "....nnwwnn....",
    ],
    "dao_chinh": [
        "..gg..gg..gg..",
        "..gggggggggg..",
        "..ppppvvppvv..",
        "..ppvpppppvv..",
        "..ppvvggvvpp..",
        "..sswwwwwwss..",
        "..sskwkwkwss..",
        "...sswwwwss...",
        "..rrrccccmmm..",
        "..rrrccccmmm..",
    ],
    "bai_thu": [
        "..wwwwwwww....",
        "..wrrwwwssss..",
        "..wcrwwswwww..",
        "..wwwggswggw..",
        "..wwwgyswgyw..",
        "..wrrwwswqqw..",
        "..wcrwwswuqw..",
        "..wwwwwwssss..",
        "...sssssdddd..",
        "..............",
    ],
    "meo_no": [
        "....g..g......",
        "...grrrg......",
        ".....nn..nn...",
        "...nnssnnssn..",
        "...nsssnsssn..",
        "...nswknwkwn..",
        "...nsrrrrssn..",
        "...nsddwwssn..",
        "....ndddddn...",
        ".....nnnnn....",
    ],
    "co_ty_phu": [
        "....wwwwww....",
        "...wkwkwkww...",
        "...wwwwwwww...",
        "...wsskwkss...",
        ".rrssssssgg...",
        "rrrccccgggyyg.",
        "rrcccmcgwgbyb.",
        "ccmmmccgggyyg.",
        "mmmmmm..bbbb..",
        "..............",
    ],
    "noi_tu": [
        "wwwwwww.......",
        "wknnnkw.......",
        "wknknkw.......",
        "wknknkw.......",
        "ssssssyyyyyyy.",
        "......ygbbbyy.",
        "......ygkgyyy.",
        "......ygkgyyb.",
        "......ygkgyyb.",
        "......bbbbbbb.",
    ],
    "hoa_thanh": [
        "wwwwwwwwwwww..",
        "waaaaqaaaaqw..",
        "waaqqggqqqaw..",
        "waaqqggqqqaw..",
        "weeeetteeetw..",
        "weeeeeeeeetw..",
        "wffffffffttw..".replace(".", "w") if False else "wffffffffftw..",
        "ssssssssssssrr",
        "ddddddddddccyy",
        "..........mmbb",
    ],
    "ban_tau": [
        "......rr......",
        "......nn......",
        "....ssnnss....",
        "...ssnnnnss...",
        "..ssddddddss..",
        ".ssddddddddss.",
        "qqaaaaaaaaaaqq",
        "uuqqqqaaqqqquu",
        "uuuqqquuqqquuu",
        "..............",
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
        "layers": [{"name": "icon", "origin": [ox, oy], "rows": rows}],
    }


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    for name, rows in GAMES.items():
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

    # Build QA contact sheet
    names = list(GAMES.keys())
    im = Image.new("RGBA", (4 * 96, 2 * 96), (18, 21, 29, 255))
    dr = ImageDraw.Draw(im)
    for i, n in enumerate(names):
        pic = Image.open(EXPORT_DIR / f"{n}.png").resize((64, 64), Image.NEAREST)
        x, y = (i % 4) * 96 + 16, (i // 4) * 96 + 8
        im.paste(pic, (x, y), pic)
        dr.text((x + 2, y + 68), n, fill=(235, 240, 248, 255))
    qa_path = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_games_qa.png")
    im.save(qa_path)
    print(f"Rendered 8 game icons via agent-sprite-forge: {', '.join(names)}")


if __name__ == "__main__":
    main()
