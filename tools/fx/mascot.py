"""Ghép các khung bạch tuộc (tools/render3d/build.mjs mascot) thành ảnh dùng trong game.
  python tools/fx/mascot.py <thư mục khung> [tên...]
Mỗi bản ra: mascot_octo_<tên>.webp (cử động, 176 px), mascot_octo_<tên>_still.webp (đứng yên, 320 px),
mascot_octo_<tên>_face.webp (mặt, cử động, 112 px). Bản base ra thêm biểu tượng trang và biểu tượng khi lưu ra màn hình điện thoại.
"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter
RAW = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web-preview/assets/platform/brand')
def frames(name):
    """Cắt mọi khung theo cùng một ô vuông để hình không nhảy."""
    ims = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'{RAW}/{name}_[0-9][0-9].webp'))]; assert len(ims) == 12, (name, len(ims))
    boxes = [im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox() for im in ims]; l, t, r, b = min(x[0] for x in boxes), min(x[1] for x in boxes), max(x[2] for x in boxes), max(x[3] for x in boxes)
    side = max(r - l, b - t) + 8; x, y = (l + r - side) // 2, (t + b - side) // 2
    return [im.crop((x, y, x + side, y + side)) for im in ims]
def size(f): return f'{os.path.getsize(f) // 1024} KB'
def moving(ims, px, name, q):
    f = f'{OUT}/mascot_octo_{name}.webp'; s = [im.resize((px, px), Image.LANCZOS) for im in ims]; s[0].save(f, save_all=True, append_images=s[1:], duration=110, loop=0, quality=q, method=4); print(name, size(f))
for name in sys.argv[2:] or ('base', 'loan_bien', 'ma_soi', 'co_caro', 'xmas'):
    full, face = frames(name), frames(f'{name}_face')
    moving(full, 176, name, 72); moving(face, 112, f'{name}_face', 74); f = f'{OUT}/mascot_octo_{name}_still.webp'; full[0].resize((320, 320), Image.LANCZOS).save(f, quality=90, method=6); print(name, 'still', size(f))
    if name == 'base':
        face[0].resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)).save(f'{OUT}/icon_octo.png', optimize=True)
        a = Image.new('RGB', (180, 180), (20, 34, 48)); g = Image.new('L', (180, 180)); ImageDraw.Draw(g).ellipse([10, 4, 170, 164], fill=150); a = Image.composite(Image.new('RGB', a.size, (46, 78, 92)), a, g.filter(ImageFilter.GaussianBlur(30))); m = face[0].resize((160, 160), Image.LANCZOS); a.paste(m, (10, 11), m); a.save(f'{OUT}/icon_octo_home.webp', quality=92)
