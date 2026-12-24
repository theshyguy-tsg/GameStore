"""
Tụ Bàn — Image Optimizer & Eco Variant Generator (Priority 2)
Usage: python scripts/optimize-assets.py

1. Converts oversized PNG (> 128px) `games/loan-bien/table/inlaid_mascot_emblem.png` -> `.webp`
   and `games/loan-bien/fx/loan_bien_factions_animated.gif` -> animated `.webp` (if strictly smaller).
2. Builds non-destructive lightweight copies under `web-preview/assets/eco/<rel-path>` for weak/eco
   devices and Save-Data browsers:
   - `games/loan-bien/cards/art/*.webp` (max 256px, q=76)
   - `games/loan-bien/characters/*.webp` (max 256px, q=76, excludes sprites/)
   - `games/loan-bien/skins/*.webp` (max 256px, q=76)
   - `games/loan-bien/fx/fx_*.webp` (50% dimensions, q=78 — 4x less decoded VRAM!)
   - `platform/hub/banners/*.webp` (max 800px, q=76)
3. Writes `web-preview/assets/eco-manifest.json` listing only variants that are >= 20% smaller,
   so `assets-registry.js` never requests a missing file (0% 404).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "web-preview" / "assets"
ECO_ROOT = ASSETS / "eco"
ECO_MANIFEST = ASSETS / "eco-manifest.json"


def convert_heavy_originals() -> dict[str, str]:
    report: dict[str, str] = {}

    emblem_png = ASSETS / "games" / "loan-bien" / "table" / "inlaid_mascot_emblem.png"
    emblem_webp = emblem_png.with_suffix(".webp")
    if emblem_png.exists():
        before = emblem_png.stat().st_size
        with Image.open(emblem_png) as im:
            im.save(emblem_webp, "WEBP", quality=84, method=6)
        after = emblem_webp.stat().st_size
        emblem_png.unlink()
        report["inlaid_mascot_emblem"] = f"{before/1024:.1f} KB PNG -> {after/1024:.1f} KB WebP (-{(1-after/before)*100:.0f}%)"

    factions_gif = ASSETS / "games" / "loan-bien" / "fx" / "loan_bien_factions_animated.gif"
    factions_webp = factions_gif.with_suffix(".webp")
    if factions_gif.exists():
        before = factions_gif.stat().st_size
        with Image.open(factions_gif) as im:
            frames = [f.convert("RGBA") for f in ImageSequence.Iterator(im)]
            durations = [f.info.get("duration", im.info.get("duration", 100)) for f in ImageSequence.Iterator(im)]
            loop = im.info.get("loop", 0)
            frames[0].save(
                factions_webp,
                "WEBP",
                save_all=True,
                append_images=frames[1:],
                duration=durations,
                loop=loop,
                quality=76,
                method=6,
            )
        after = factions_webp.stat().st_size
        if after < before:
            factions_gif.unlink()
            report["loan_bien_factions_animated"] = f"{before/1024:.1f} KB GIF -> {after/1024:.1f} KB WebP (-{(1-after/before)*100:.0f}%)"
        else:
            factions_webp.unlink(missing_ok=True)
            report["loan_bien_factions_animated"] = f"kept GIF ({before/1024:.1f} KB, WebP was {after/1024:.1f} KB)"

    return report


def resize_to_box(im: Image.Image, max_side: int | None, scale: float | None) -> Image.Image:
    w, h = im.size
    if scale is not None:
        nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    elif max_side is not None and max(w, h) > max_side:
        ratio = max_side / max(w, h)
        nw, nh = max(1, round(w * ratio)), max(1, round(h * ratio))
    else:
        return im
    return im.resize((nw, nh), Image.Resampling.LANCZOS)


def build_eco_variants() -> tuple[list[str], int, int]:
    rules = [
        ("games/loan-bien/cards/art", "*.webp", 256, None, 76),
        ("games/loan-bien/characters", "*.webp", 256, None, 76),
        ("games/loan-bien/skins", "*.webp", 256, None, 76),
        ("games/loan-bien/fx", "fx_*.webp", None, 0.5, 78),
        ("platform/hub/banners", "*.webp", 800, None, 76),
    ]
    saved_entries: list[str] = []
    orig_total = 0
    eco_total = 0
    vram_orig = 0
    vram_eco = 0

    for rel_dir, pattern, max_side, scale, quality in rules:
        src_dir = ASSETS / rel_dir
        if not src_dir.exists():
            continue
        for src in sorted(src_dir.glob(pattern)):
            if not src.is_file():
                continue
            rel = src.relative_to(ASSETS).as_posix()
            # Keep lossless FX alpha & resize cleanly
            dst = ECO_ROOT / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            before_bytes = src.stat().st_size
            with Image.open(src) as im:
                if getattr(im, "is_animated", False):
                    continue
                ow, oh = im.size
                has_alpha = im.mode in ("RGBA", "LA") or ("transparency" in im.info)
                work = im.convert("RGBA" if has_alpha else "RGB")
                resized = resize_to_box(work, max_side=max_side, scale=scale)
                nw, nh = resized.size
                if (nw, nh) == (ow, oh) and before_bytes < 18 * 1024:
                    continue
                resized.save(dst, "WEBP", quality=quality, method=6)
            after_bytes = dst.stat().st_size
            if after_bytes <= before_bytes * 0.80:
                saved_entries.append(f"/assets/{rel}")
                orig_total += before_bytes
                eco_total += after_bytes
                vram_orig += ow * oh * 4
                vram_eco += nw * nh * 4
            else:
                dst.unlink(missing_ok=True)

    payload = {
        "version": 1,
        "count": len(saved_entries),
        "origKB": round(orig_total / 1024, 1),
        "ecoKB": round(eco_total / 1024, 1),
        "savedKB": round((orig_total - eco_total) / 1024, 1),
        "vramOrigMB": round(vram_orig / (1024 * 1024), 2),
        "vramEcoMB": round(vram_eco / (1024 * 1024), 2),
        "paths": saved_entries,
    }
    ECO_MANIFEST.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return saved_entries, orig_total, eco_total


def main() -> int:
    conv = convert_heavy_originals()
    entries, orig_b, eco_b = build_eco_variants()
    print("=== Heavy Original Conversions ===")
    for k, v in conv.items():
        print(f"  {k}: {v}")
    saved_pct = (1 - eco_b / orig_b) * 100 if orig_b else 0.0
    print("=== Eco Variants Built ===")
    print(f"  Files: {len(entries)}")
    print(f"  Original subtotal: {orig_b/1024:.1f} KB")
    print(f"  Eco subtotal:      {eco_b/1024:.1f} KB (-{saved_pct:.1f}%)")
    print(f"  Manifest:          {ECO_MANIFEST.relative_to(ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
