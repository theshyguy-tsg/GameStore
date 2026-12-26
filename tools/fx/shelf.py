"""Ảnh trên kệ cửa hàng của sảnh: nền tối đặt dưới khung hình chụp từ chính hiệu ứng đang chạy (canvas data-hall, data-wave).
  python tools/fx/shelf.py <thư mục chứa tb_scene_*.png, tb_wave_*.png>"""
import glob, os, sys
from PIL import Image, ImageDraw
A = 'web-preview/assets/platform/hub/'; O = A + 'shelf/'; os.makedirs(O, exist_ok=True)
def ground(w, h, a=(38, 56, 74), b=(12, 16, 24)):
    g = Image.new('RGB', (w, h)); d = ImageDraw.Draw(g)
    for y in range(h): t = y / h; d.line([(0, y), (w, y)], fill=tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3)))
    return g
for f in glob.glob(sys.argv[1] + '/tb_*.png'):
    n = os.path.basename(f)[3:-4]
    if n == 'scene_season': continue
    im = Image.open(f).convert('RGBA'); im = im.resize((420, round(im.height * 420 / im.width)), Image.LANCZOS); g = ground(*im.size); g.paste(im, (0, 0), im); g.save(O + n + '.webp', quality=86)
g = ground(420, 120, (60, 82, 104), (18, 26, 38)); ImageDraw.Draw(g).rounded_rectangle([4, 4, 415, 115], 14, outline=(142, 168, 198), width=4); g.save(O + 'plate.webp', quality=86)
fr = Image.open(A + 'frames/av_frame_admiral.webp').convert('RGBA').resize((300, 300), Image.LANCZOS)
def framed(path, out, top=0):
    q = Image.open(path).convert('RGB')
    if top: q = q.crop((0, 0, top, top)) # phóng góc trên cho thấy dây đèn
    s = min(q.size); q = q.crop(((q.width - s) // 2, (q.height - s) // 2, (q.width + s) // 2, (q.height + s) // 2)).resize((240, 240), Image.LANCZOS); g = Image.new('RGBA', (320, 320), (0, 0, 0, 0)); g.paste(q, (40, 40)); g.alpha_composite(fr, (10, 10)); g.save(O + out, quality=88)
framed(A + 'mini/mini_night_sea.webp', 'profile.webp'); framed(O + 'scene_noel.webp', 'hall.webp', 130); framed(O + 'wave_aurora.webp', 'voice.webp'); print(sorted(os.listdir(O)))
