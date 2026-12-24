"""Vẽ lại thuyền trưởng theo bản thiết kế trong studio/public/concepts/characters.json bằng mô hình tạo ảnh.

  python tools/character-forge/render.py prompt base_crow_sam              # in lời mô tả
  python tools/character-forge/render.py draw base_crow_sam [...] --style <ảnh mẫu đã duyệt>   # cần khóa API, tốn phí theo ảnh
  python tools/character-forge/render.py finish <ảnh.png> <id>             # tách nền một ảnh có sẵn
  python tools/character-forge/render.py apply base_crow_sam [...]         # chép ảnh đã duyệt vào assets của trò

Ảnh nháp nằm ở studio/out/characters/, chỉ lệnh apply mới đụng tới tranh trong trò chơi.
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT / 'studio/public/concepts/characters.json').read_text('utf-8'))
CAST = {c['id']: c for c in SPEC['characters']}
OUT = ROOT / 'studio/out/characters'
ART = ROOT / 'web-preview/assets/games/loan-bien/characters'
ROUTE = ROOT / '.agents/skills/generate2dmedia/scripts/route_media.py'
SIZE = 640

def prompt(c, styled):
    bg = SPEC['background']
    if c.get('key') == 'green':
        bg = bg.replace('magenta #FF00FF', 'green #00FF00')
    ref = 'The attached image is an approved portrait of the same cast: match its rendering style, lighting and framing only, never its character or costume.' if styled else ''
    return '\n\n'.join(x for x in ['Create exactly ONE square image (1024x1024).', SPEC['style'], f"Character: {c['look']}.", ref, SPEC['framing'], SPEC['ban'], bg] if x)

def cut(im, green):
    """Bỏ nền một màu: nền thuần thành trong suốt, viền lẫn màu nền được khử ám."""
    a = np.asarray(im.convert('RGB'), float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b) if green else np.minimum(r, b) - g
    solid = spill > 0.45
    near = np.asarray(Image.fromarray((solid * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    mix = np.where(near & ~solid, np.clip(spill, 0, 1), 0)
    alpha = np.where(solid, 0, 1 - np.clip(mix / 0.9, 0, 1))
    a = a.copy()
    if green: a[..., 1] -= mix
    else: a[..., 0] -= mix; a[..., 2] -= mix
    return Image.fromarray((np.dstack([np.clip(a, 0, 1), alpha]) * 255).round().astype('uint8'))

def finish(src, cid):
    im = cut(Image.open(src), CAST[cid].get('key') == 'green')
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not box: raise SystemExit(f'{src}: không thấy nhân vật trên nền')
    im = im.crop(box)
    k = min(SIZE * 0.98 / im.width, SIZE * 0.98 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    page = Image.new('RGBA', (SIZE, SIZE))
    page.paste(im, ((SIZE - im.width) // 2, SIZE - im.height), im)
    OUT.mkdir(parents=True, exist_ok=True)
    to = OUT / f'{cid}.webp'
    page.save(to, quality=90, method=6)
    print(f'{cid}: {to.relative_to(ROOT)} {to.stat().st_size // 1024} KB')

def draw(cid, style):
    job = OUT / 'jobs' / cid
    if job.exists(): shutil.rmtree(job)
    job.parent.mkdir(parents=True, exist_ok=True)
    text = job.with_suffix('.txt')
    text.write_text(prompt(CAST[cid], bool(style)), 'utf-8')
    cmd = [sys.executable, str(ROUTE), 'image', '--prompt-file', str(text), '--size', '1024x1024', '--out-dir', str(job), '--project-dir', str(ROOT)]
    if style: cmd += ['--reference', str(style)]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    print((r.stdout.strip().splitlines() or [r.stderr.strip()])[-1])
    if r.returncode == 3: raise SystemExit('Chưa có đường tạo ảnh nào. Cần khóa API hoặc một công cụ đã đăng nhập.')
    if r.returncode: raise SystemExit(r.returncode)
    finish(next(job.glob('generated.*')), cid)

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('do', choices=['prompt', 'draw', 'finish', 'apply'])
    p.add_argument('what', nargs='+')
    p.add_argument('--style')
    a = p.parse_args()
    ids = a.what[1:] if a.do == 'finish' else a.what
    if bad := [i for i in ids if i not in CAST]: raise SystemExit(f'Không có trong bản thiết kế: {", ".join(bad)}')
    if a.do == 'finish': finish(a.what[0], ids[0])
    for cid in ids if a.do != 'finish' else []:
        if a.do == 'prompt': print(prompt(CAST[cid], bool(a.style)))
        if a.do == 'draw': draw(cid, a.style)
        if a.do == 'apply': shutil.copy2(OUT / f'{cid}.webp', ART / f'{cid}.webp'); print('đã thay', cid)
