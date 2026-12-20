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
BUILD_DIR = ROOT / "studio" / "out" / "cards_exp"
EXPORT_DIR = ROOT / "web-preview" / "assets" / "cards"
STUDIO_DIR = ROOT / "studio" / "public" / "assets" / "cards"

PALETTE = {
    "k": "#0d1017",
    "w": "#f4f6fa",
    "s": "#cfd6e3",
    "d": "#8e99ad",
    "n": "#495469",
    "g": "#f4c95d",
    "y": "#dfa232",
    "b": "#996515",
    "r": "#e8565d",
    "c": "#b82d36",
    "m": "#781920",
    "e": "#52d198",
    "t": "#2b8f64",
    "f": "#18593d",
    "a": "#5ee3ff",
    "q": "#2799b8",
    "u": "#175e78",
    "o": "#b06a38",
    "h": "#6e3b17",
    "p": "#9b6be8",
    "v": "#5e36a3",
}

EXP_CARDS = {
    # === Dodge City (Cảng Bạc) ===
    "dc_punch": [
        "....ooww......",
        "...oowwoohh...",
        "..oowwooooh...",
        "..ooohhhh.....",
        "ssddoohhrgg...",
        "nnssdd..rwy...",
        "nnssdd..rgg...",
        "qqaaqqaaqqaa..",
        "uuqquuqquuqq..",
    ],
    "dc_springfield": [
        ".....aagg.....",
        "wwwwwwwssdd...",
        "nnnnnnssddd...",
        "..ggyyooohh...",
        "..bb..hh..hh..",
        "...aaqqa......",
        "..qqaaqqaa....",
    ],
    "dc_derringer": [
        "......rgg.....",
        "..ssww.wy.....",
        "..nndd........",
        "..oonn........",
        "..hh..........",
        "..............",
    ],
    "dc_knife": [
        "..........ww..",
        ".........wws..",
        "........wwss..",
        ".......wwsd...",
        "......ssdd....",
        "....ggsd......",
        "...oogb.......",
        "..hh..........",
    ],
    "dc_pepperbox": [
        "........rgg...",
        "..sswwsswwy...",
        "..nnddnndd....",
        "..sswwssww....",
        "..ggggggyy....",
        "..oohhhbbb....",
        "..hh..........",
    ],
    "dc_buffalo_bill": [
        "...........ww.",
        "..........wws.",
        "....wwwwssdd..",
        "..oooyyddn....",
        ".hhggbb.......",
        ".qqaaqqaaqqaa.",
        ".uuqquuqquuqq.",
    ],
    "dc_sidestep": [
        "......gg......",
        "..oowwwggoo...",
        ".oo..aay..oo..",
        "....qqaaqq....",
        "...uuqqaaqq...",
        "..uu.aaqq..uu.",
        ".....qqaa.....",
    ],
    "dc_bible": [
        "..ggwwwwwwgg..",
        "..gwwwwwwwss..",
        "..gwqaaqwwss..",
        "..gwwqqwwwss..",
        "..gwwwwwwwdd..",
        "..gwwwwwwwdd..",
        "..ysssssssdd..",
        "..bbbbbbbbbb..",
    ],
    "dc_sombrero": [
        ".....rrrr.....",
        "....rcrrcc....",
        "...ggyyyybb...",
        ".ggwwggggyybb.",
        "ooyyyyyyybbhhh",
        "hhhhbbbbbbhhhh",
        "..............",
    ],
    "dc_iron_shield": [
        "..ooooyyoooo..",
        ".oowwoyyoohho.",
        ".oossgyysshho.",
        ".oossgyysshho.",
        ".hhssgyysshho.",
        ".hhoobbbbohhh.",
        "..hhbbbbbbhh..",
    ],
    "dc_ten_gallon": [
        "...rrggyyrr...",
        "..ggyyyyyybb..",
        ".rrccggggccmm.",
        ".rrccwwyyccmm.",
        "rrcccssddcccmm",
        "mmmcccccccccmm",
        "..............",
    ],
    "dc_brawl": [
        "..rr......gg..",
        ".rwr..ww..gyg.",
        "..rr.wggw.yy..",
        "....oooyyy....",
        "...oohhhbbb...",
        "..hh......hh..",
    ],
    "dc_can_can": [
        "......rr......",
        ".....rwwr.....",
        "....rrggyy....",
        "...rrccggyy...",
        "......gg......",
        "......yy......",
        "..aa..bb..aa..",
        ".qqaaqqaaqqaa.",
    ],
    "dc_tequila": [
        ".....rgg......",
        ".....oow......",
        "....rroow.....",
        "...ccrrwwm....",
        "...rrggwwc....",
        "...rrggyyc....",
        "...ccyyyyc....",
        "...mmbbbbm....",
    ],
    "dc_canteen": [
        ".....oow......",
        "...oowwoohh...",
        "..ooyyggyyhh..",
        "..ooaqqqaaoh..",
        "..ooaqwwqaoh..",
        "..hhqqaaqqhh..",
        "...hhbbbhhh...",
    ],
    "dc_rag_time": [
        "...ppvvvvpp...",
        "..ppwwppwwvv..",
        "..ppggppggvv..",
        "...ssddddss...",
        "..gg.yy..bb...",
        ".uuqqaaqqaaqq.",
        "..uuuqqqaaquu.",
    ],
    "dc_conestoga": [
        "....ww..ss....",
        "...www..sss...",
        "..oowwoossso..",
        ".ggooyyyyoobb.",
        ".hhoobbbbohhh.",
        "qqaaqqaaqqaaqq",
        "uuqquuqquuqquu",
    ],
    "dc_hideout": [
        "..wwwwssssdd..",
        ".wwwwwwwwssdd.",
        "wwsswwssssddnn",
        "ssddwwaassddnn",
        "ssddddssddddnn",
        ".dd..nnnn..dd.",
    ],
    "dc_silver_plate": [
        "......ww......",
        ".....wggw.....",
        "....ssyydd....",
        "...ssgwwgdd...",
        "..ss..aa..dd..",
        ".ss.qqaaqq.dd.",
        "ggggyyyyyybbbb",
    ],
    "dc_howitzer": [
        "......rgg.....",
        "ssww..rwy.....",
        "ssssss.rg.....",
        "ddddnnn.......",
        ".ggyybb.......",
        ".oohhhhssdd...",
        ".hh..hhnnss...",
    ],
    "dc_pony_express": [
        "......gg......",
        ".....wwyy.....",
        "...wwwwssdd...",
        "..ww.rgg.ss...",
        "..ooyyyyyoo...",
        ".qqaaqqaaqqaa.",
        ".uuqquuqquuqq.",
    ],
    # === Valley of Shadows (Vực Sâu Đen) ===
    "vos_aim": [
        "....rrgg......",
        "..rr..ww..rr..",
        ".rr...gg...rr.",
        "rwwgggrrgggwwr",
        ".rr...gg...rr.",
        "..rr..yy..rr..",
        "....rrbb......",
    ],
    "vos_fanning": [
        "........rgg...",
        "ssww....rwy...",
        "nndd..rgg.....",
        "ssww..rwy.....",
        "nndd....rgg...",
        "oohh....rwy...",
        "..............",
    ],
    "vos_backfire": [
        "...rgg..aaw...",
        "..rwy...qqa...",
        ".rr...sswwdd..",
        "..rr.qqaaqqu..",
        "...rr...gg....",
        "........yy....",
    ],
    "vos_escape": [
        "..wwwwssssdd..",
        ".wwsswwwwssdd.",
        "wwssww..ssddnn",
        ".ss..oo..dd...",
        "....ooww......",
        "..qqaaqqaaqq..",
        ".uuqquuqquuqq.",
    ],
    "vos_saved": [
        "..rrwwwwrrww..",
        ".rrccwwrrccww.",
        "rr..oo..oo..rr",
        "ww.oowwoohh.ww",
        "cc..hhhhhh..cc",
        ".qqaaqqaaqqaa.",
        ".uuqquuqquuqq.",
    ],
    "vos_bandidos": [
        "..nn..pp..nn..",
        ".nppn.vv.nppn.",
        "..nn..ww..nn..",
        "qqqqggyyggqqqq",
        "aaqqaaqqaaqqaa",
        "uuqquuqquuqquu",
    ],
    "vos_last_call": [
        ".....ooww.....",
        "....ggyybb....",
        "...ooaqqaoo...",
        "...oowqqaoh...",
        "...hhbbbhhh...",
        "..rrggyybbmm..",
        "...hhbbbhhh...",
    ],
    "vos_poker": [
        ".wwwwww..gg...",
        ".wrrwws.gwwg..",
        ".wcrwws.gyyg..",
        ".wrrwws.bbbb..",
        ".wwssdd..ss...",
        ".dddddd..dd...",
    ],
    "vos_tornado": [
        ".wwwwwssssddd.",
        "..wwwwsssddd..",
        "...qqaassdd...",
        "....aaqqdd....",
        ".....qqaa.....",
        "....uuqqaa....",
        "...uu..qq.....",
    ],
    "vos_bounty": [
        "..rrwwwwrrcc..",
        ".rrccwwrrccmm.",
        "rrcccssddccmmm",
        "...rrwwrrcc...",
        "...ggyybbbb...",
        "....hh..hh....",
    ],
    "vos_rattlesnake": [
        "....eeettt....",
        "...eewttttf...",
        "..eet..ftttf..",
        "..eet.oowwff..",
        "...eetooohf...",
        "....eehhff....",
        "...hhbbbhh....",
    ],
    "vos_ghost": [
        ".....aaww.....",
        "....aaawwq....",
        "...aakakwwq...",
        "...aaaaqwwq...",
        "..qqaaqqaaqq..",
        ".uuqqaaqqaquu.",
        ".uu..uu..uu...",
    ],
    "vos_lemat": [
        "wwwwwwwwwss...",
        "ssdddddssdd...",
        "ggyyyyybbnn...",
        ".oohhhh..nn...",
        ".hh..hh.......",
    ],
    "vos_shotgun": [
        "........rgg...",
        "ssssssww.wy...",
        "ddddnnn..rg...",
        ".oohhhhh......",
        ".hh..hh.......",
    ],
    # === Expansion representative decks ===
    "gr_shop_sample": [
        "..ggyyyyyybb..",
        ".gwooyooyoobb.",
        ".gggggggggggb.",
        ".goopkegkooob.",
        ".ppopkeakoppb.",
        ".ppppbgybpppb.",
        "..ppbbbbbbpp..",
    ],
    "aad_dangerous_orange": [
        "..ggyyyyyybb..",
        ".yrrrrrrrrrry.",
        ".yrwwrrggrrcy.",
        ".yrrwwwwrrccy.",
        ".yrrcrrccrcmy.",
        ".yccmmmmmmccy.",
        "..bbbbbbbbbb..",
    ],
    "aad_new_brown": [
        "..ggooyyyobb..",
        ".goowwoohhoob.",
        ".gooogwggooob.",
        ".googyygoooob.",
        ".hooyyyyyoohh.",
        ".hhbbbbbbbbhh.",
    ],
    "gtr_cards": [
        "....sswwss....",
        "...wwwwwwss...",
        "..ssggggssdd..",
        ".sswwyywwssdd.",
        ".nnssbbbbssnn.",
        ".qqaaqqaaqqaa.",
        ".uuqquuqquuqq.",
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
    for name, rows in EXP_CARDS.items():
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

    # Build QA contact sheet (8x5 grid)
    names = list(EXP_CARDS.keys())
    cols = 8
    rows_cnt = (len(names) + cols - 1) // cols
    im = Image.new("RGBA", (cols * 92, rows_cnt * 88), (18, 21, 29, 255))
    dr = ImageDraw.Draw(im)
    for i, n in enumerate(names):
        pic = Image.open(EXPORT_DIR / f"{n}.png").resize((48, 48), Image.NEAREST)
        x, y = (i % cols) * 92 + 22, (i // cols) * 88 + 10
        dr.rounded_rectangle((x - 6, y - 4, x + 54, y + 52), radius=5, fill=(28, 33, 45, 255), outline=(92, 102, 124, 255))
        im.paste(pic, (x, y), pic)
        dr.text((x - 10, y + 56), n[:12], fill=(235, 240, 248, 255))
    qa_path = Path(r"C:\Users\congk\.gemini\antigravity\brain\8edff018-dc60-41b1-be19-33f861360ef8\forged_exp_cards_qa.png")
    im.save(qa_path)
    print(f"Rendered {len(names)} expansion cards via agent-sprite-forge!")


if __name__ == "__main__":
    main()
