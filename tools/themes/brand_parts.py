"""Cắt logo thành hình cho màn mở đầu, để trình duyệt chỉ việc di chuyển ảnh có sẵn, không phải cắt hay chỉnh màu từng khung.
   parts.webp  lưới 2x2, mỗi ô là một mảnh nằm đúng chỗ của nó trong khung logo: trái, trên, phải, dưới
   edge.webp   cả logo tô tối, xếp nhiều lớp sau logo để thành bề dày
Chạy lại sau khi đổi logo: python tools/themes/brand_parts.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parents[2] / 'web-preview/assets/platform/themes'
APEX, CUT = (41.3, 50), 11.9  # tâm chữ K và chỗ nét chéo chạm mép phải, tính theo phần trăm khung
CUTS = [
    [(0, 0), (41.3, 0), (41.3, 100), (0, 100)],
    [(41.3, 0), (100, 0), (100, CUT), APEX],
    [APEX, (100, CUT), (100, 100 - CUT)],
    [APEX, (100, 100 - CUT), (100, 100), (41.3, 100)],
]
EDGE = {'sao': (0.72, (1.0, 0.95, 0.82)), 'go': (0.6, (1.1, 0.88, 0.66))}  # độ sáng, tông màu cạnh

for name, (light, tone) in EDGE.items():
    src = Image.open(ROOT / name / 'brand/logo.webp').convert('RGBA')
    w, h = src.size
    sheet = Image.new('RGBA', (w * 2, h * 2))
    for i, poly in enumerate(CUTS):
        mask = Image.new('L', (w * 4, h * 4))
        ImageDraw.Draw(mask).polygon([(x / 100 * w * 4, y / 100 * h * 4) for x, y in poly], fill=255)
        piece = src.copy()
        piece.putalpha(ImageChops.multiply(src.getchannel('A'), mask.resize((w, h), Image.LANCZOS)))
        sheet.paste(piece, (w * (i % 2), h * (i // 2)))
    sheet.save(ROOT / name / 'brand/parts.webp', quality=86, alpha_quality=90, method=6)
    small = src.resize((300, 300), Image.LANCZOS)
    rgb = ImageEnhance.Brightness(small.convert('RGB')).enhance(light)
    rgb = Image.merge('RGB', [c.point(lambda v, k=k: min(255, int(v * k))) for c, k in zip(rgb.split(), tone)])
    rgb.putalpha(small.getchannel('A'))
    rgb.save(ROOT / name / 'brand/edge.webp', quality=80, method=6)
