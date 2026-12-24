"""Xưởng nhân vật: từ bộ tranh gốc trong assets, tẩy viền hồng (phông chroma) và phối ra diện mạo cho từng thuyền trưởng.

  python tools/character-forge/forge.py clean     # tẩy viền hồng của tranh gốc
  python tools/character-forge/forge.py build     # dựng mọi diện mạo trong looks.json
  python tools/character-forge/forge.py sheet OUT # tờ xem nhanh

looks.json: { "<id>": { "from": "<tranh gốc>", "flip": bool, "<mảng trong ZONES hoặc white>": "#màu đích", "tone": số, "out": "characters|skins" } }
Mỗi khóa màu thay một mảng vải; da, tóc và đồ kim loại giữ nguyên.
"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
ART = ROOT / 'web-preview/assets/games/loan-bien'

def load(name):
    if '/' in name:
        return Image.open(ART / name).convert('RGBA')
    for sub in ('characters', 'roles'):
        p = ART / sub / f'{name}.webp'
        if p.exists():
            return Image.open(p).convert('RGBA')
    raise SystemExit(f'Không có tranh {name}')

def to_hsv(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    safe = np.where(d == 0, 1, d)
    h = np.select([mx == r, mx == g], [(g - b) / safe % 6, (b - r) / safe + 2], (r - g) / safe + 4) * 60
    return np.where(d == 0, 0, h), np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx)), mx

def to_rgb(h, s, v):
    c = v * s
    x = c * (1 - np.abs(h / 60 % 2 - 1))
    z = np.zeros_like(h)
    k = (h // 60).astype(int) % 6
    r = np.choose(k, [c, x, z, z, x, c]); g = np.choose(k, [x, c, c, x, z, z]); b = np.choose(k, [z, z, x, c, c, x])
    return np.stack([r, g, b], -1) + (v - c)[..., None]

def clean(im):
    """Bỏ phông hồng: điểm hồng thuần thành trong suốt, điểm lẫn hồng ở mép được khử ám màu."""
    a = np.asarray(im, float) / 255
    rgb, al = a[..., :3].copy(), a[..., 3].copy()
    spill = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]          # độ "hồng" của điểm ảnh
    solid = spill > 0.42
    al[solid] = 0
    edge = np.asarray(Image.fromarray((solid * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9)), float) / 255 > 0
    hot = (spill > 0.06) & ~solid & (edge | (al < 0.98) | (spill > 0.2))
    al[hot] *= np.clip(1 - (spill[hot] - 0.06) / 0.36, 0, 1)
    fix = np.where(hot, spill, 0)
    rgb[..., 0] -= fix; rgb[..., 2] -= fix * 0.9
    return Image.fromarray((np.dstack([np.clip(rgb, 0, 1), al]) * 255).round().astype('uint8'))

# Mảng màu: góc màu từ, đến, độ đậm từ, đến, độ sáng từ, đến, chiều cao từ, đến (0 là đỉnh đầu)
ZONES = {
    'blue': (198, 250, 0.22, 1.01, 0.05, 1.01, 0, 1),
    'teal': (150, 198, 0.2, 1.01, 0.06, 1.01, 0, 1),
    'green': (95, 165, 0.25, 1.01, 0.05, 0.62, 0, 1),
    'red': (345, 375, 0.55, 1.01, 0.12, 1.01, 0, 1),
    'olive': (45, 95, 0.12, 0.6, 0.12, 0.6, 0, 0.36),
    'scarf': (30, 52, 0.55, 1.01, 0.5, 1.01, 0, 0.32),
    'hair': (4, 26, 0.62, 1.01, 0.12, 1.01, 0, 0.62),
    'brown': (12, 46, 0.3, 1.01, 0.08, 0.5, 0.4, 1),
    'gray': (0, 360, 0, 0.32, 0.05, 0.46, 0.3, 1),
}

def soft(mask):
    return np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8)), float) / 255

def recolor(im, look):
    a = np.asarray(im, float) / 255
    rgb, al = a[..., :3], a[..., 3]
    h, s, v = to_hsv(rgb)
    out = rgb.copy()
    def paint(mask, target, keep_white=False):
        nonlocal out
        th, ts, tv = to_hsv(np.array([[[int(target[i:i + 2], 16) / 255 for i in (1, 3, 5)]]]))
        if keep_white:                                                  # vải trắng: nhuộm nhẹ theo độ sáng gốc
            new = v[..., None] * np.array([int(target[i:i + 2], 16) / 255 for i in (1, 3, 5)]) * 1.08
        else:
            ref = np.median(v[mask > 0.5]) if (mask > 0.5).any() else 0.4
            nv = np.clip(v * (0.45 + 0.55 * tv[0, 0] / max(ref, 0.12)), 0, 1)
            new = to_rgb(np.full_like(h, th[0, 0]), np.clip(ts[0, 0] * (0.55 + 0.6 * s), 0, 1), nv)
        out = out * (1 - mask[..., None]) + np.clip(new, 0, 1) * mask[..., None]
    yy = np.linspace(0, 1, h.shape[0])[:, None]
    zones = {**ZONES, **{k: tuple(v) for k, v in look.get('zones', {}).items()}}
    for key, (lo, hi, smin, smax, vmin, vmax, top, bottom) in zones.items():
        if key in look:
            hh = np.where(h < lo - 180, h + 360, h) if hi > 360 else h
            paint(soft((hh >= lo) & (hh <= hi) & (s >= smin) & (s <= smax) & (v >= vmin) & (v <= vmax) & (yy >= top) & (yy <= bottom) & (al > 0.05)), look[key])
    if 'white' in look:
        paint(soft((s < 0.3) & (v > 0.42) & (yy > look.get('whiteFrom', 0.42)) & (al > 0.05)), look['white'], True)
    if 'tone' in look:
        out = np.clip(out * look['tone'], 0, 1)
    res = Image.fromarray((np.dstack([np.clip(out, 0, 1), al]) * 255).round().astype('uint8'))
    return res.transpose(Image.FLIP_LEFT_RIGHT) if look.get('flip') else res

def build_one(cid, look):
    out = ART / look.get('out', 'characters') / f"{cid}.{look.get('ext', 'webp')}"
    out.parent.mkdir(exist_ok=True)
    im = recolor(load(look['from']), look)
    im.save(out, quality=88, method=4) if out.suffix == '.webp' else im.save(out, optimize=True)

def sheet(files, out, cols=9, size=150):
    rows = -(-len(files) // cols)
    W = Image.new('RGB', (cols * size, rows * (size + 14)), (32, 58, 78))
    from PIL import ImageDraw
    d = ImageDraw.Draw(W)
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGBA').resize((size, size), Image.LANCZOS)
        x, y = i % cols * size, i // cols * (size + 14)
        W.paste(im, (x, y), im); d.text((x + 3, y + size), f.stem, fill='white')
    W.save(out)

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'clean':
        for sub in ('characters', 'roles'):
            for p in sorted((ART / sub).glob('*.webp')):
                clean(Image.open(p).convert('RGBA')).save(p, quality=92, method=6)
    elif cmd == 'build':
        looks = json.loads((HERE / 'looks.json').read_text('utf8'))
        only = set(sys.argv[2:])                                         # build id1 id2: chỉ dựng vài người
        jobs = [(k, v) for k, v in looks.items() if not only or k in only]
        with Pool(4) as pool:
            pool.starmap(build_one, jobs)
        print(f'{len(jobs)} portraits')
    elif cmd == 'sheet':
        sheet([p for sub in sys.argv[3:] or ['characters', 'roles'] for p in sorted((ART / sub).glob('*.webp'))], sys.argv[2])
