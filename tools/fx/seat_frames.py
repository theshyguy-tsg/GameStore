"""Khung ghế Đô Đốc và song sắt Hầm Giam, ghép từ chính các mảnh gỗ, đồng, thép vẽ tay đang dùng trong giao diện nên cùng một chất.
  python tools/fx/seat_frames.py     ghi vào web-preview/assets/games/loan-bien/seat/
"""
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web-preview/assets'); HUB, LB = f'{ROOT}/platform/hub', f'{ROOT}/games/loan-bien'; OUT = os.environ.get('OUT') or f'{LB}/seat'; os.makedirs(OUT, exist_ok=True)
load = lambda p: Image.open(p).convert('RGBA')
INK = (22, 11, 5)
def arr(im): return np.asarray(im).astype(float)
def img(a): return Image.fromarray(a.clip(0, 255).astype('uint8'))
def save(im, name, q=92): im.save(f'{OUT}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
def brassness(a):
    """0..1: chỗ nào là đồng (vàng, sáng), chỗ nào là gỗ (nâu đỏ, tối)."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; return np.clip((g / np.maximum(r, 1) - .555) / .07, 0, 1) * np.clip((r - 82) / 40, 0, 1)
def lacquer(im, tint=(150, 24, 27), k=1.02):
    """Gỗ thành gỗ sơn mài đỏ, vẫn thấy vân; phần đồng giữ nguyên và ấm lên một chút."""
    a = arr(im); m = brassness(a)[..., None]; m = np.asarray(Image.fromarray((m[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(float)[..., None] / 255
    l = (a[..., :3] @ np.array([.35, .5, .15]))[..., None] / 100; red = np.array(tint, float) * np.clip(l * k, 0, 1.35) ** 1.12; brass = a[..., :3] * np.array([1.13, 1.07, .92]); a[..., :3] = red * (1 - m) + brass * m; return img(a)
def tile(tex, w, h): return tex.resize((w, h), Image.LANCZOS)
def bar(tex, w, h, upright=True, dark=.34):
    """Thanh thép tròn: vân lấy từ tấm thép của nút, sáng ở một phần ba bên trái, tối dần về hai mép, viền mực."""
    a = arr(tile(tex, w, h)); n = w if upright else h; t = (np.arange(n) + .5) / n; prof = dark + 1.25 * np.exp(-((t - .33) / .24) ** 2) + .20 * np.exp(-((t - .86) / .10) ** 2); prof = prof[None, :, None] if upright else prof[:, None, None]; a[..., :3] = a[..., :3] * prof * 1.12; a[..., 3] = 255; im = img(a); d = ImageDraw.Draw(im)
    if upright: d.rectangle([0, 0, 1, h], fill=INK); d.rectangle([w - 2, 0, w, h], fill=INK)
    else: d.rectangle([0, 0, w, 1], fill=INK); d.rectangle([0, h - 2, w, h], fill=INK)
    return im
def shadow(base, im, at, blur=5, off=(2, 5), k=.75):
    s = Image.new('RGBA', base.size); m = Image.new('L', base.size); m.paste(im.getchannel('A'), (at[0] + off[0], at[1] + off[1])); m = m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * k)); s.paste((6, 4, 3, 255), (0, 0), m); s.putalpha(m); base.alpha_composite(s); base.alpha_composite(im, at)

steel = load(f'{HUB}/buttons/btn_action_slate_steel.webp').crop((60, 46, 450, 142)); plate = load(f'{HUB}/ui_frame_hero_9s.webp'); cabinet = load(f'{HUB}/ui_cabinet_frame_9s.webp').resize((560, 560), Image.LANCZOS); medal = load(f'{LB}/table/deck_counter_medallion.webp'); tray = load(f'{LB}/table/discard_tray_base.webp'); crown = load(f'{ROOT}/platform/icons/crown.png'); name = load(f'{HUB}/buttons/ui_seat_host_plate.webp')

# Đô Đốc: khung tủ của sảnh, gỗ sơn mài đỏ son, góc đồng chạm giữ nguyên
save(lacquer(cabinet), 'marshal_frame')
# Huy hiệu: mặt số la bàn của chồng bài, nền đỏ, vương miện của game đặt vào giữa
m = medal.resize((240, 240), Image.LANCZOS); a = arr(m); yy, xx = np.mgrid[0:240, 0:240]; r = np.hypot(xx - 120, yy - 120); blue = (a[..., 2] > a[..., 0] * .95) & (r > 80) & (r < 112); core = np.clip((64 - r) / 3, 0, 1)[..., None]
lum = (a[..., :3].mean(2) / 60)[..., None]; a[..., :3] = np.where(blue[..., None], np.array([150., 24., 26.]) * np.clip(lum * 1.1, .4, 1.4), a[..., :3]); a[..., :3] = a[..., :3] * (1 - core) + np.array([122., 16., 20.]) * (1.15 - .55 * (r / 64)[..., None] ** 2).clip(.3, 1.2) * core; m = img(a); c = crown.resize((172, 172), Image.LANCZOS); W = Image.new('RGBA', (240, 262)); W.alpha_composite(m, (0, 22)); shadow(W, c, (34, 22), 6, (0, 7), .8); save(W, 'marshal_crest')
# Biển chức danh: biển tên gỗ của ghế, ruột đỏ son
a = arr(name); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; inner = (xx > 46) & (xx < w - 46) & (yy > 42) & (yy < h - 40); b = brassness(a); sat = a[..., :3].max(2) - a[..., :3].min(2); flat = inner & (sat < 46) & (b < .5); k = np.asarray(Image.fromarray((flat * 255).astype('uint8')).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255; lum = a[..., :3].mean(2, keepdims=True) / 60; a[..., :3] = a[..., :3] * (1 - k) + np.array([158., 22., 26.]) * lum.clip(.5, 1.35) * k; save(img(a), 'marshal_plate')

# Hầm Giam: khung gỗ sồi ám khói góc đồng của game, năm chấn song thép, hai đai thép, ổ khóa đồng chạm
W, H = 440, 380; J = Image.new('RGBA', (W, H)); f = plate.resize((W, H), Image.LANCZOS); fa = arr(f); bm = brassness(fa)[..., None]; g = fa[..., :3] @ np.array([.35, .5, .15]); fa[..., :3] = (fa[..., :3] * .35 + np.stack([g * .52, g * .55, g * .62], -1) * .65) * (1 - bm) + fa[..., :3] * 1.05 * bm; f = img(fa)
for i in range(5): shadow(J, bar(steel.crop((i * 60, 0, i * 60 + 90, 96)), 27, H - 60), (int(54 + i * (W - 108 - 27) / 4), 30), 6, (6, 6))
rivet = plate.crop((22, 22, 40, 40)).resize((20, 20), Image.LANCZOS); rm = Image.new('L', (20, 20)); ImageDraw.Draw(rm).ellipse([2, 2, 17, 17], fill=255); rm = rm.filter(ImageFilter.GaussianBlur(.6))
def stud(x, y):
    d = Image.new('RGBA', (20, 20)); q = ImageDraw.Draw(d); q.ellipse([1, 1, 18, 18], fill=INK); q.ellipse([3, 3, 16, 16], fill=(150, 112, 58)); q.ellipse([4, 4, 12, 12], fill=(226, 188, 116)); q.ellipse([6, 5, 9, 8], fill=(255, 238, 190)); J.alpha_composite(d.filter(ImageFilter.GaussianBlur(.5)), (x - 10, y - 10))
for y in (104, 250):
    shadow(J, bar(steel, W - 60, 27, False, .5), (30, y), 5, (3, 7))
    for i in range(5): stud(int(54 + i * (W - 108 - 27) / 4) + 13, y + 13)
shadow(J, f, (0, 0), 5, (0, 4), .5)
# ổ khóa: mặt đồng cắt từ khay chồng bỏ, quai thép
L = Image.new('RGBA', (110, 132)); d = ImageDraw.Draw(L); sh = Image.new('L', L.size); q = ImageDraw.Draw(sh); q.arc([25, 4, 84, 84], 180, 360, fill=255, width=15); q.rectangle([25, 42, 39, 66], fill=255); q.rectangle([70, 42, 84, 66], fill=255); st = steel.resize(L.size); sa = arr(st); xx = np.mgrid[0:132, 0:110][1]; sa[..., :3] *= (1.5 - .9 * (np.abs(((xx - 25) % 45) - 5) / 20).clip(0, 1))[..., None]; st = img(sa); out = sh.filter(ImageFilter.MaxFilter(5)); L.paste(INK + (255,), (0, 0), out); L.paste(st, (0, 0), sh)
body = tray.crop((0, 0, 260, 60)).resize((190, 44), Image.LANCZOS); face = Image.new('RGBA', (98, 76)); top = tray.crop((0, 0, 98, 27)); bot = tray.crop((162, 350, 260, 377)); midb = tray.crop((2, 90, 24, 200)).rotate(90, expand=True).resize((98, 34), Image.LANCZOS)
fa = arr(load(f'{HUB}/buttons/btn_action_start_gold.webp').crop((52, 34, 460, 160)).resize((98, 76), Image.LANCZOS)); fa[..., :3] *= np.array([.80, .74, .62]); face = img(fa); mk = Image.new('L', (98, 76)); ImageDraw.Draw(mk).rounded_rectangle([0, 0, 97, 75], 12, fill=255); L.paste(INK + (255,), (4, 53), mk.resize((102, 79))); L.paste(face, (6, 54), mk); d.rounded_rectangle([12, 60, 97, 123], 8, outline=(92, 58, 20), width=2); d.rounded_rectangle([14, 62, 95, 121], 7, outline=(250, 214, 140), width=1)
for x, y in ((20, 68), (89, 68), (20, 115), (89, 115)): d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=INK); d.ellipse([x - 3, y - 3, x + 2, y + 2], fill=(236, 200, 128))
d.ellipse([46, 76, 63, 93], fill=INK); d.polygon([(51, 88), (58, 88), (62, 111), (47, 111)], fill=INK)
shadow(J, L, (W // 2 - 55, 196), 7, (3, 8), .85); save(J, 'jail_bars', 90)
for old in ('marshal_crown', 'marshal_sabres'):
    p = f'{OUT}/{old}.webp'
    if os.path.exists(p): os.remove(p)
