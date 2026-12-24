"""Ghép ảnh nền khu "Bàn đang mở" và các nền thẻ hồ sơ mini từ tranh có sẵn trong dự án. Chạy ở thư mục gốc, cần Pillow và numpy."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

A = Path(__file__).resolve().parents[2] / 'web-preview/assets'
HUB = A / 'platform/hub'

def save(im, path, q=86):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.convert('RGB').save(path, 'WEBP', quality=q, method=6)
    print(path.relative_to(A), im.size, path.stat().st_size // 1024, 'KB')

def warp(src, quad, size):
    """Đặt ảnh `src` vào bốn góc `quad` (trên trái, trên phải, dưới phải, dưới trái)."""
    w, h = src.size
    rows, rhs = [], []
    for (X, Y), (x, y) in zip(quad, [(0, 0), (w, 0), (w, h), (0, h)]):
        rows += [[X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]]
        rhs += [x, y]
    return src.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(rows, float), np.array(rhs, float)), Image.BICUBIC)

def glow(size, box, color, blur):
    im = Image.new('RGBA', size, (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse(box, fill=color)
    return im.filter(ImageFilter.GaussianBlur(blur))

def table_scene():
    W, H = 1400, 900
    room = Image.open(HUB / 'profile_banner_tavern_luxury.webp').convert('RGB')
    room = room.crop((520, 0, 1344, 530)).resize((W, 900), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2)).convert('RGBA')
    room.alpha_composite(Image.new('RGBA', (W, H), (8, 13, 24, 70)))
    top = Image.open(A / 'games/loan-bien/table/table_arena_master.webp').convert('RGBA').rotate(90, expand=True)
    quad = [(190, 520), (1210, 520), (1560, 1010), (-160, 1010)]
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shade).polygon([(150, 512), (1250, 512), (1600, 1010), (-200, 1010)], fill=(0, 0, 0, 215))
    room.alpha_composite(shade.filter(ImageFilter.GaussianBlur(26)))
    room.alpha_composite(warp(top, quad, (W, H)))
    room.alpha_composite(glow((W, H), (330, 560, 1070, 860), (255, 214, 130, 62), 70))
    edge = Image.new('L', (W, H), 0)
    ImageDraw.Draw(edge).ellipse((-160, -190, W + 160, H + 210), fill=255)
    dark = Image.new('RGBA', (W, H), (9, 13, 22, 255))
    dark.putalpha(edge.filter(ImageFilter.GaussianBlur(120)).point(lambda v: int((255 - v) * 0.9)))
    room.alpha_composite(dark)
    save(room, HUB / 'scene_game_table.webp')

def minis():
    for name, src, box in [
        ('mini_tavern', 'profile_banner_tavern_luxury.webp', (650, 40, 1344, 480)),
        ('mini_night_sea', 'hero_loan_bien_desktop.webp', (640, 0, 1190, 349)),
        ('mini_moon_village', 'hero_ma_soi_desktop.webp', (560, 0, 1110, 349)),
        ('mini_misty_hall', 'hub_bg_desktop.webp', (260, 0, 1084, 522)),
    ]:
        im = Image.open(HUB / src).convert('RGB').crop(box)
        save(im.resize((720, 456), Image.LANCZOS), HUB / f'mini/{name}.webp', 88)

table_scene()
minis()
