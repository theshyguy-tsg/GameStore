"""Vẽ nút thoại và nhật ký (nền tảng) từ hình vector ra PNG trong suốt: python tools/icons/build.py [đường dẫn msedge hoặc chrome]

Biểu tượng trang bị của Loạn Biển dựng 3D ở tools/render3d.
"""
import os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'web-preview', 'assets')
S, D, L, R, G, W, B, E, K, I = '#d3dde6', '#170e07', '#fff4d8', '#e8483f', '#f5c451', '#b06f33', '#6cc3e6', '#52d69a', '#3a4552', '#8fa0b2'

def plate(on, ring):
    return f'<circle cx="32" cy="32" r="30" fill="{on}" stroke="{ring}" stroke-width="3"/>'
def knob(glyph):  # biểu tượng trong nút, không nền
    return f'<g stroke="{D}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round">{glyph}</g>'
MIC = lambda c: f'<rect x="22" y="5" width="20" height="33" rx="10" fill="{c}"/><path d="M14 27c0 24 36 24 36 0" fill="none" stroke="{D}" stroke-width="9"/><path d="M14 27c0 24 36 24 36 0" fill="none" stroke="{c}" stroke-width="5"/><path d="M29 45h6v9h9v6H20v-6h9Z" fill="{c}"/>'
EAR = lambda c: f'<path d="M12 38V31a20 20 0 0 1 40 0v7" fill="none" stroke="{D}" stroke-width="11"/><path d="M12 38V31a20 20 0 0 1 40 0v7" fill="none" stroke="{c}" stroke-width="6"/><rect x="6" y="33" width="15" height="23" rx="6" fill="{c}"/><rect x="43" y="33" width="15" height="23" rx="6" fill="{c}"/>'
OFF = f'<path d="M9 9l46 46" stroke="{D}" stroke-width="13"/><path d="M9 9l46 46" stroke="#ff5a4f" stroke-width="7"/>'
UI = {
    'mic_on': MIC(L), 'mic_off': MIC('#9d9384') + OFF, 'hp_on': EAR(L), 'hp_off': EAR('#9d9384') + OFF,
    'scroll': f'<path d="M14 10h34v44H14Z" fill="{L}"/><path d="M22 20h19M22 28h19M22 36h13" fill="none" stroke="#7a4c1f" stroke-width="4"/><rect x="8" y="6" width="46" height="9" rx="4.500" fill="{G}"/><rect x="8" y="49" width="46" height="9" rx="4.500" fill="{G}"/>',
}

def main():
    names = [('platform/icons', k, 64, knob(g)) for k, g in UI.items()]
    cell, cols = 192, 8
    rows = -(-len(names) // cols)
    html = f'<body style="margin:0;width:{cols*cell}px;display:grid;grid-template-columns:repeat({cols},{cell}px)">' + ''.join(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="{cell}" height="{cell}">{g}</svg>' for *_, g in names)
    tmp = tempfile.mkdtemp()
    page, shot = os.path.join(tmp, 's.html'), os.path.join(tmp, 's.png')
    open(page, 'w', encoding='utf8').write(html)
    exe = sys.argv[1] if len(sys.argv) > 1 else r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
    subprocess.run([exe, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', f'--user-data-dir={tmp}/p', f'--window-size={cols*cell},{rows*cell}', f'--screenshot={shot}', 'file:///' + page.replace('\\', '/')], check=True, capture_output=True, timeout=90)
    sheet = Image.open(shot).convert('RGBA')
    for i, (folder, name, size, _) in enumerate(names):
        x, y = i % cols * cell, i // cols * cell
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        sheet.crop((x, y, x + cell, y + cell)).resize((size, size), Image.LANCZOS).save(os.path.join(OUT, folder, name + '.png'), optimize=True)
    if os.environ.get('SHEET'):
        bg = Image.new('RGBA', sheet.size, '#1e4232'); bg.alpha_composite(sheet); bg.resize((sheet.width // 2, sheet.height // 2)).save(os.environ['SHEET'])
    print(len(names), 'icons')

if __name__ == '__main__':
    main()
