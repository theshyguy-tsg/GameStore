"""Xuất chữ "Đăng nhập" ra web-preview/assets/platform/brand/wordmark_dang_nhap_vi.webp. Chạy ở thư mục gốc dự án, cần Edge và Pillow."""
import os, subprocess, tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'web-preview/assets/platform/brand/wordmark_dang_nhap_vi.webp'
EDGE = Path(os.environ.get('ProgramFiles(x86)', 'C:/Program Files (x86)')) / 'Microsoft/Edge/Application/msedge.exe'
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    shot = Path(tmp) / 'shot.png'
    subprocess.run([str(EDGE), '--headless=new', '--disable-gpu', f'--user-data-dir={tmp}/p', '--default-background-color=00000000', '--hide-scrollbars', '--window-size=1800,520',
                    '--virtual-time-budget=9000', f'--screenshot={shot}', (HERE / 'wordmark_dang_nhap.html').as_uri()], check=True, timeout=60, capture_output=True)
    im = Image.open(shot).convert('RGBA')
im = im.crop(im.getchannel('A').getbbox())
im = im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
im.save(OUT, 'WEBP', quality=90, method=6)
print(OUT.name, im.size, OUT.stat().st_size // 1024, 'KB')
