import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(r"c:\Users\congk\bang")
RENDER_SCRIPT = ROOT / "tools" / "agent-sprite-forge" / "skills" / "codeart2d" / "scripts" / "render_pixelspec.py"
SPEC_DIR = ROOT / "studio" / "specs" / "icons"
BUILD_DIR = ROOT / "studio" / "out" / "icons"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "icons"

PALETTE = {
    "k": "#0d1017",  # crisp dark ink outline
    "w": "#f4f6fa",  # pure ivory highlight (mascot body)
    "s": "#cfd6e3",  # soft silver midtone
    "d": "#8e99ad",  # cool slate shadow
    "n": "#495469",  # deep slate metal
    "g": "#f4c95d",  # bright gold highlight
    "y": "#dfa232",  # warm brass midtone
    "b": "#996515",  # bronze gold shadow
    "r": "#e35259",  # crimson highlight
    "c": "#b82d36",  # deep cranberry
    "m": "#781920",  # dark maroon shadow
    "e": "#52d198",  # bright pine emerald
    "t": "#2b8f64",  # deep pine green
    "f": "#18593d",  # dark forest shadow
    "a": "#5ee3ff",  # mascot cyan eye
    "q": "#2799b8",  # ocean teal midtone
    "u": "#175e78",  # deep sea shadow
    "o": "#9e5c2c",  # warm chest wood
    "p": "#693714",  # dark chest wood
}

# Each grid is 14x14 centered inside a 16x16 canvas so the 1px solid outline fits cleanly.
ICONS = {
    "play": [
        "....g....g....",
        "...ggg..ggg...",
        "....gbyybg....",
        ".rrrrryyrrrrr.",
        ".rrrrrgyrrrrr.",
        "..ccccggcccc..",
        "..ccccyycccc..",
        "..ccccyycccc..",
        "..ccccyycccc..",
        "..ccccbbcccc..",
        "..mmmmbbmmmm..",
        "..............",
    ],
    "guide": [
        "......gg......",
        "......yy......",
        ".....eewt.....",
        "....eeewtt....",
        ".....ewtf.....",
        "...eerrwttt...",
        "..eeeeewtttf..",
        "....eeegft....",
        "..eeeewttgtt..",
        ".eeeeeewttttf.",
        ".....oopp.....",
        ".....oopp.....",
    ],
    "daily": [
        "......rr......",
        ".....gcyg.....",
        "....ggggyy....",
        "...ggwggyyy...",
        "...ggwggyyy...",
        "...gggggyyb...",
        "..ggwggggyyb..",
        "..ggggggyybb..",
        ".gggggggyybbb.",
        ".yyyyyybbbbbb.",
        ".....gbyb.....",
        "......bb......",
    ],
    "rank": [
        "......gg......",
        "......gy......",
        ".....gwgy.....",
        ".....ggyy.....",
        ".gggwgggyyybb.",
        "..gggwggyybb..",
        "...ggggyybb...",
        "....gggyyb....",
        "...gggyyybb...",
        "...ggb..ybb...",
        "..ggb....ybb..",
        "..gb......bb..",
    ],
    "friends": [
        "....eeettt....",
        "..eeetrrtett..",
        ".eeewt..tettf.",
        ".eet......ttf.",
        ".ett..rr..ttf.",
        ".rtt..cc..ttr.",
        ".ctt......tfc.",
        "..ettf..fttf..",
        "..eerrgyrrff..",
        "...ffrggcff...",
        ".....rcbm.....",
        "....rm..cm....",
    ],
    "profile": [
        "..gg..gg..gg..",
        "..gg..gy..gy..",
        "..yyygyybyyb..",
        "..wwwwwwwwss..",
        "..wwkkwwkkss..",
        "..wwkawkdsss..",
        "..wwkkwwddss..",
        "..wrrwwwwrrs..",
        "..wwwwrrwwss..",
        "..wsssssssdd..",
        "...sssdddds...",
        "..............",
    ],
    "people": [
        "...www........",
        "..wwwww.......",
        "..wwsss..www..",
        "...sss..wwwww.",
        ".wwwww..wwsss.",
        "wwwwsss..sss..",
        "wwsssk.wwwwww.",
        "ssssskwwwwwwww",
        "......wwwssssw",
        "......ssssssss",
        "..............",
        "..............",
    ],
    "bell": [
        "......ss......",
        ".....wwss.....",
        "....wwwsss....",
        "...wwwwwssd...",
        "...wwwwwssd...",
        "...wwwwwsdd...",
        "..wwwwwwssdd..",
        "..wwwwwwsddd..",
        ".wwwwwwssdddd.",
        ".ssssssssdddd.",
        ".....gybb.....",
        "......bb......",
    ],
    "gear": [
        ".....www......",
        "..ww.www.ww...",
        ".wwwwwwwwwww..",
        "..wwwkkkwww...",
        "wwwwk...kwwww.",
        "wwwwk...kwwww.",
        "wwsswkkkwwsss.",
        "..ssswkwsss...",
        ".ss.sssss.ss..",
        "..s..sss..s...",
        ".....sss......",
        "..............",
    ],
    "eye": [
        "....wwwwww....",
        "..wwwwwwwwww..",
        ".wwwwkkkkwwww.",
        "wwwwkkwwkkwwww",
        "wwwwkkwakkwwww",
        ".ssswwwwwwsss.",
        "..ssssssssss..",
        "....ssssss....",
    ],
    "hp_on": [
        "....wwwwww....",
        "..wwwwwwwwww..",
        ".wwwss..sswww.",
        ".wws......sww.",
        "eeew......weee",
        "eeww......wwee",
        "eetw......wtee",
        "eets......stee",
        ".ttt......ttt.",
    ],
    "hp_off": [
        "r...wwwwww....",
        ".rwwwwwwwwww..",
        ".wwrss..sswww.",
        ".wws.r....sww.",
        "wwws..r...swww",
        "wwss...r..ssww",
        "wwss....r.ssww",
        "ssss.....rssss",
        "..........r...",
    ],
    "info": [
        "...wwwwww...",
        "..wwwwwwww..",
        ".wwwwkkwwww.",
        "wwwwwkkwwwww",
        "wwwwwwwwwwww",
        "wwwwwkkwwwww",
        "ssssskksssss",
        "ssssskksssss",
        "ssssskksssss",
        ".sssskkssss.",
        "..ssssssss..",
        "...ssssss...",
    ],
    "chat": [
        ".wwwwwwwwwwww.",
        "wwwwwwwwwwwwww",
        "wwwwwwwwwwwwww",
        "wwkkwwkkwwkkww",
        "wwkkwwkkwwkkww",
        "ssssssssssssss",
        "ssssssssssssss",
        "..ssskksssss..",
        "..sss.........",
        "..ss..........",
    ],
    "chest": [
        ".goooooooogoo.",
        ".gyooyooyyyob.",
        ".gggggggggggb.",
        ".goopkegkooob.",
        ".ppopkeakoppb.",
        ".ppopbgyboppb.",
        ".ppppboobpppp.",
        ".pppppbbppppp.",
        "..............",
    ],
    "host_key": [
        ".ggg..........",
        "gwaag.........",
        "gaqggyyyyyyygg",
        "gqqgyyggggggyy",
        ".ggy..bb..b.bb",
        "..........b.bb",
        "..............",
    ],
    "expand": [
        ".ww...ww......",
        "..ww...ww.....",
        "...ww...ww....",
        "....ww...ww...",
        "...ss...ss....",
        "..ss...ss.....",
        ".ss...ss......",
    ],
    "logout": [
        ".wwwwww.......",
        ".wssssw..rr...",
        ".ws...w...rr..",
        ".ws..rrrrrrr..",
        ".ws..ccccccc..",
        ".ws...w...cc..",
        ".wssssw..cc...",
        ".dddddd.......",
    ],
    "close": [
        ".ww....ww.",
        "wwww..wwww",
        ".wwwwwwww.",
        "..wwwwww..",
        "..sswwss..",
        ".ssw..wss.",
        "sss....sss",
        ".ss....ss.",
    ],
    "check": [
        ".........ee.",
        "........eee.",
        ".......eee..",
        ".ee...eee...",
        "eee..eee....",
        ".eee.et.....",
        "..eett......",
        "...tt.......",
    ],
    "menu": [
        "wwwwwwwwwwww",
        "ssssssssssss",
        "............",
        "wwwwwwwwwwww",
        "ssssssssssss",
        "............",
        "wwwwwwwwwwww",
        "ssssssssssss",
    ],
    "more": [
        "............",
        "............",
        ".ww..ww..ww.",
        ".ww..ww..ww.",
        ".ss..ss..ss.",
        "............",
        "............",
    ],
    "link": [
        "...wwww.....",
        "..ww..ww....",
        "..ww.sssss..",
        "..ss.ss.ss..",
        "..ss.ss.ss..",
        ".....ss.ss..",
        "....sssss...",
    ],
    "phone": [
        "..wwwwww..",
        "..waaaaw..",
        "..waqqaw..",
        "..waqqaw..",
        "..wqggqw..",
        "..wqqqqw..",
        "..wsswsw..",
        "..dddddd..",
    ],
    "anchor": [
        "....gg....",
        "...gwwg...",
        "....yy....",
        ".gggggggg.",
        "....yy....",
        ".y..yy..y.",
        ".yy.yy.yy.",
        "..ygyygy..",
        "...bbbb...",
    ],
    "crown": [
        "g...gg...g",
        "gw..gw..wg",
        "ggg.gg.ggg",
        "gggygggygg",
        "ggraaaargg",
        "yyyyyyyyyy",
        "bbbbbbbbbb",
    ],
    "smile": [
        "..gggggg..",
        ".ggwwgggg.",
        "ggkggggkgg",
        "ggkggggkgg",
        "gggggggggg",
        "ggkggggkgg",
        ".ygkkkkgy.",
        "..bbbbbb..",
    ],
    "globe": [
        "..qqaaqq..",
        ".qaeeeeaq.",
        "qaeqqqqeaq",
        "qaaqqqqaaq",
        "qaeqqqeeaq",
        "uaeeeeqeaa",
        ".ueqqqeau.",
        "..uuuuuu..",
    ],
    "apple": [
        ".....ee...",
        "....et....",
        "..wwwwss..",
        ".wwwwwwss.",
        ".wwwwwws..",
        ".wwwwwss..",
        "..ssssdd..",
        "..ss..dd..",
    ],
    "android": [
        ".e.....e..",
        "..eeeee...",
        ".ewwewwe..",
        ".eeeeeee..",
        "eteeeeeete",
        "etttttttte",
        "etttttttte",
        "..ff..ff..",
    ],
    "chevron": [
        "ww......ww",
        "www....www",
        ".www..www.",
        "..sswwss..",
        "...ssss...",
        "....ss....",
    ],
    "world_chat": [
        ".ggggggg......",
        "ggggggggg.....",
        "gbbbbbbgg.....",
        "ggggwwwwwwwww.",
        "gbbgwwwwwwwwww",
        ".ggywwkwwkwwkw",
        ".gb.wwwwwwwwww",
        "....ssssssssss",
        "....ssssskksss",
        ".........sss..",
    ],
}


def build_spec(name: str, rows: list[str]) -> dict:
    # Center rows inside 16x16 canvas with at least 1px border for outline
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
        "layers": [
            {
                "name": "icon",
                "origin": [ox, oy],
                "rows": rows,
            }
        ],
    }


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    rendered = []

    for name, rows in ICONS.items():
        spec_path = SPEC_DIR / f"{name}.pixelspec.json"
        spec_path.write_text(json.dumps(build_spec(name, rows), indent=2), encoding="utf-8")
        out_dir = BUILD_DIR / name
        cmd = [
            sys.executable,
            str(RENDER_SCRIPT),
            "--spec",
            str(spec_path),
            "--output-dir",
            str(out_dir),
            "--preview-scale",
            "4",
        ]
        res = subprocess.run(cmd, env=env, capture_output=True, text=True)
        if res.returncode != 0:
            print(f"FAIL {name}: {res.stderr.strip() or res.stdout.strip()}")
            sys.exit(1)
        src_png = out_dir / "frames" / f"{name}.png"
        if not src_png.exists():
            # fallback search for rendered png
            matches = list(out_dir.rglob(f"{name}.png"))
            if not matches:
                print(f"FAIL {name}: rendered png not found in {out_dir}")
                sys.exit(1)
            src_png = matches[0]
        dst_png = EXPORT_DIR / f"{name}.png"
        shutil.copy2(src_png, dst_png)
        rendered.append(name)

    print(f"Rendered {len(rendered)} icons via agent-sprite-forge: {', '.join(rendered)}")


if __name__ == "__main__":
    main()
