"""
Creates expressive, alive multi-frame animated pixel GIFs (12 frames, 48x48 base)
for ALL 4 LOẠN BIỂN characters + an animated 3-faction showcase panel GIF!

Effects per character:
  - Admiral:  breathing rise, feather plume sway, eye blink, monocle glint sweep, baton spark
  - Officer:  breathing rise, eye blink, gleaming glint racing up the sabre blade, cap crest sparkle
  - Pirate:   breathing rise, eye blink, parrot bobbing on shoulder, rising pistol smoke, earring twinkle
  - Corsair:  breathing sway, pulsing glowing cyan eye, fluttering tattered scarf, floating compass sparks
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# Reuse base generators from gen_iconic_characters.py
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_iconic_characters as base

ROOT = Path(__file__).resolve().parent.parent
CHAR_DIR = ROOT / "assets" / "characters"
FX_DIR = ROOT / "assets" / "effects"
CHAR_DIR.mkdir(parents=True, exist_ok=True)
FX_DIR.mkdir(parents=True, exist_ok=True)

N_FRAMES = 12
FRAME_MS = 120

WHITE = (255, 255, 255, 255)
GOLD_SP = (255, 248, 210, 255)
SKIN = (228, 178, 140, 255)
CYAN = (72, 222, 232, 255)
CYAN_HI = (204, 254, 255, 255)
SMOKE_HI = (232, 236, 244, 255)
SMOKE_MD = (176, 184, 198, 255)
PUR = (94, 52, 138, 255)
PUR_HI = (162, 108, 216, 255)


def shift_body(img, dy):
    """Shifts sprite cleanly by dy pixels to create crisp 1px breathing motion."""
    if dy == 0:
        return img.copy()
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.alpha_composite(img, (0, dy))
    return out


def admiral_frames():
    still = base.make_admiral_v2()
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (3, 4, 5, 6, 7) else 0
        im = shift_body(still, dy)
        d = ImageDraw.Draw(im)

        # Eye blink (left eye) on frame 9
        if f == 9:
            d.rectangle([18, 22 + dy, 20, 24 + dy], fill=SKIN)
            d.rectangle([18, 23 + dy, 20, 23 + dy], fill=(28, 24, 26, 255))

        # Monocle glint sweep
        if f in (1, 2, 3):
            gx = 26 + (f - 1) * 2
            d.point((gx, 22 + dy), fill=WHITE)
            d.point((gx + 1, 23 + dy), fill=GOLD_SP)

        # Feather plume sway highlight
        if f in (4, 5, 6):
            d.rectangle([38, 4 + dy, 41, 6 + dy], fill=(244, 96, 92, 255))
            d.point((41, 3 + dy), fill=WHITE)

        # Anchor baton spark twinkle
        if f in (6, 7):
            d.point((10, 22 + dy), fill=GOLD_SP)
            d.point((9, 23 + dy), fill=WHITE)
            d.point((11, 23 + dy), fill=WHITE)
            d.point((10, 24 + dy), fill=GOLD_SP)

        frames.append(im)
    return frames


def officer_frames():
    still = base.make_officer_v2()
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6) else 0
        im = shift_body(still, dy)
        d = ImageDraw.Draw(im)

        # Confident eye blink on frame 10
        if f == 10:
            d.rectangle([18, 23 + dy, 21, 25 + dy], fill=SKIN)
            d.rectangle([26, 23 + dy, 29, 25 + dy], fill=SKIN)
            d.rectangle([18, 24 + dy, 21, 24 + dy], fill=(22, 32, 54, 255))
            d.rectangle([26, 24 + dy, 29, 24 + dy], fill=(22, 32, 54, 255))

        # Gleaming light racing up the naval sabre blade!
        if 0 <= f <= 7:
            by = 28 - f * 2 + dy
            bx = 41 - ((by - 12 - dy) // 5)
            d.point((bx, by), fill=WHITE)
            d.point((bx + 1, by), fill=WHITE)
            d.point((bx, by - 1), fill=GOLD_SP)

        # Blade tip star glint
        if f in (7, 8):
            d.point((42, 9 + dy), fill=WHITE)
            d.point((40, 10 + dy), fill=GOLD_SP)
            d.point((44, 10 + dy), fill=GOLD_SP)
            d.point((42, 11 + dy), fill=GOLD_SP)

        # Cap crest & aiguillette shimmer
        if f in (3, 4):
            d.point((23, 7 + dy), fill=WHITE)
            d.point((24, 39 + dy), fill=WHITE)

        frames.append(im)
    return frames


def pirate_frames():
    still = base.make_pirate_v2()
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (4, 5, 6, 7, 8) else 0
        im = shift_body(still, dy)
        d = ImageDraw.Draw(im)

        # Right eye blink on frame 8
        if f == 8:
            d.rectangle([26, 22 + dy, 29, 25 + dy], fill=SKIN)
            d.rectangle([26, 23 + dy, 29, 23 + dy], fill=(22, 18, 24, 255))

        # Parrot bobbing wing beat highlight on shoulder
        if f % 4 in (0, 1):
            d.rectangle([6, 21 + dy, 10, 22 + dy], fill=(134, 244, 148, 255))
        else:
            d.rectangle([4, 23 + dy, 6, 24 + dy], fill=(252, 228, 120, 255))
            d.point((9, 22 + dy), fill=(52, 198, 92, 255))

        # Rising animated smoke puffs from flintlock pistol!
        s_off = f % 6
        sy1 = 22 - s_off * 2 + dy
        sx1 = 41 + (1 if s_off % 2 else 0)
        if 1 <= sy1 < 46:
            d.rectangle([sx1, sy1, min(46, sx1 + 2), min(46, sy1 + 2)], fill=SMOKE_HI)
        sy2 = 24 - ((f + 3) % 6) * 2 + dy
        sx2 = 40 + (2 if f % 2 else 0)
        if 1 <= sy2 < 46:
            d.rectangle([sx2, sy2, min(46, sx2 + 1), min(46, sy2 + 1)], fill=SMOKE_MD)

        # Earring twinkle
        if f in (2, 3):
            d.point((12, 26 + dy), fill=GOLD_SP)
            d.point((13, 25 + dy), fill=WHITE)

        frames.append(im)
    return frames


def corsair_frames():
    still = base.make_corsair_v2()
    frames = []
    for f in range(N_FRAMES):
        dy = -1 if f in (2, 3, 4, 5, 6, 7) else 0
        im = shift_body(still, dy)
        d = ImageDraw.Draw(im)

        # Pulsing glowing cyan eye + trailing aura
        pulse = f in (1, 2, 3, 7, 8, 9)
        if pulse:
            d.rectangle([25, 20 + dy, 30, 21 + dy], fill=CYAN_HI)
            d.point((24, 20 + dy), fill=CYAN)
            d.point((31, 20 + dy), fill=CYAN)
        else:
            d.rectangle([26, 20 + dy, 29, 21 + dy], fill=CYAN)

        # Wind-swept fluttering purple scarf animation
        wave = (0, -1, -2, -1, 0, 1)[f % 6]
        d.rectangle([1, 27 + dy + wave, 5, 30 + dy + wave], fill=PUR)
        d.rectangle([2, 28 + dy + wave, 4, 29 + dy + wave], fill=PUR_HI)

        # Cursed compass pulsing & floating magic sparks
        if f % 3 == 0:
            d.rectangle([34, 31 + dy, 38, 35 + dy], fill=CYAN_HI)
        sy = 27 - (f % 6) * 2 + dy
        sx = 35 + (f % 3)
        if 1 <= sy < 46:
            d.point((sx, sy), fill=CYAN_HI)
            if f % 2 == 0:
                d.point((sx + 1, sy), fill=CYAN)

        frames.append(im)
    return frames


def save_gif(frames, path, bg=None):
    prepared = []
    for fr in frames:
        if bg is not None:
            canvas = Image.new("RGBA", fr.size, bg)
            canvas.alpha_composite(fr)
            prepared.append(canvas.convert("P", palette=Image.ADAPTIVE))
        else:
            prepared.append(fr)
    prepared[0].save(
        path,
        save_all=True,
        append_images=prepared[1:],
        duration=FRAME_MS,
        loop=0,
        disposal=2,
    )
    print(f"Saved animated GIF: {path}")


def main():
    af = admiral_frames()
    of = officer_frames()
    pf = pirate_frames()
    cf = corsair_frames()

    for name, frs in (
        ("anim_admiral.gif", af),
        ("anim_officer.gif", of),
        ("anim_pirate.gif", pf),
        ("anim_corsair.gif", cf),
    ):
        save_gif(frs, CHAR_DIR / name)

    panel_frames = [base.render_panel(af[i], of[i], pf[i], cf[i]) for i in range(N_FRAMES)]
    panel_gif = FX_DIR / "loan_bien_factions_animated.gif"
    save_gif(panel_frames, panel_gif, bg=(7, 16, 28, 255))

    if len(sys.argv) > 1:
        extra = Path(sys.argv[1])
        extra.parent.mkdir(parents=True, exist_ok=True)
        save_gif(panel_frames, extra, bg=(7, 16, 28, 255))


if __name__ == "__main__":
    main()
