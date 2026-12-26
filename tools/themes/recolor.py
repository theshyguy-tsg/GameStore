"""Đổi các màu nâu, đồng, xám xanh viết cứng trong CSS chung sang tông của một theme, thành file recolor.css riêng của theme đó.
   python tools/themes/recolor.py sao
Chạy lại mỗi khi sửa CSS chung. Không đụng tới file gốc, nên theme gỗ giữ nguyên. Tông của từng theme khai báo ở TONES."""
import colorsys, re, sys

TONES = {'sao': {'night': 236 / 360, 'line': (178, 188, 255), 'ink': 236 / 360}}
FILES = ['styles.css', 'themes/hub.redesign.css', 'themes/platform.unified.css', 'themes/pages.css', 'themes/room-menu.css', 'themes/talk.css', 'themes/social.css', 'themes/messenger.css', 'themes/transitions.css', 'themes/lobby.css', 'themes/profile.css', 'themes/sign-in.css', 'themes/new-table.css', 'themes/rail.css', 'themes/me.css', 'themes/features.css', 'themes/typography.tokens.css']
SKIP = re.compile(r'pirate-|\.wr-|tb-wr-|\.lb-|\.op-|\.cap-|\.gr-|\.cr-|is-paper|\.table-|hud|\.fx-|data-game-theme|\.net-bar|^\s*(from|to|\d+%)|\.gc-art|\.podium|\.eb-|\.bt-|boot|\.si-google|snow|\.tx-')
MONEY = re.compile(r'coin|gem|wallet|price|vip|reward|tier|rk-no|rk-tier|\.is-gold') # tiền và hạng giữ màu vàng
COLOR = re.compile(r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+(?:\s*[,/]\s*[\d.]+%?)?\s*\)')

def parse(s):
    if s[0] == '#':
        h = s[1:]; h = ''.join(c * 2 for c in h) if len(h) == 3 else h
        return [int(h[i:i + 2], 16) for i in (0, 2, 4)], (int(h[6:8], 16) / 255 if len(h) == 8 else 1)
    n = re.findall(r'[\d.]+%?', s); a = n[3] if len(n) > 3 else '1'
    return [float(x) for x in n[:3]], (float(a[:-1]) / 100 if a.endswith('%') else float(a))
def out(rgb, a): r, g, b = (max(0, min(255, round(v))) for v in rgb); return f'#{r:02x}{g:02x}{b:02x}' if a >= .999 else f'rgb({r} {g} {b} / {a:.2f})'
def change(s, prop, tone):
    rgb, a = parse(s); h, sat, v = colorsys.rgb_to_hsv(*[c / 255 for c in rgb]); hsv = lambda *q: out([c * 255 for c in colorsys.hsv_to_rgb(*q)], a); line = re.match(r'border|outline|box-shadow', prop); text = prop in ('color', '-webkit-text-fill-color', 'caret-color')
    if sat < .10 or a == 0: return s
    if 10 / 360 <= h <= 60 / 360:
        if v >= .78 and sat >= .33: # vàng: chữ và điểm nhấn giữ, nét mảnh mờ thì thành ánh trăng
            if text and a > .62: return 'var(--sao-mark)' # chữ vàng thành tím nhạt; vàng chỉ để cho nút chính, đang chọn và tiền
            return s if text or a > .62 and not line else out(tone['line'], a * .5) if a <= .75 else (hsv(tone['night'], .5, .70) if line and v < .9 else s)
        if v >= .72: return hsv(tone['ink'], sat * .28, min(1, v + .04)) # kem
        if text: return hsv(tone['ink'], .20, min(.92, v + .14))
        if v >= .34: return hsv(tone['night'], .56, v * .92)
        return hsv(tone['night'], .64, v * .8 + .13)
    if 195 / 360 <= h <= 232 / 360 and v < .36 and sat > .18: return hsv(tone['night'], .64, v * .8 + .12)
    return s

def blocks(t): # tách thành (tiền tố, thân) ở tầng ngoài cùng
    i, start, n = 0, 0, len(t)
    while i < n:
        if t[i] == ';' and '{' not in t[start:i]: start = i + 1
        if t[i] == '{':
            depth, j = 1, i + 1
            while j < n and depth: depth += {'{': 1, '}': -1}.get(t[j], 0); j += 1
            yield t[start:i].strip(), t[i + 1:j - 1]; i = start = j; continue
        i += 1
def walk(t, tone, root, indent=''):
    res = []
    for sel, body in blocks(t):
        if sel.startswith('@'):
            if sel.startswith(('@media', '@container', '@supports')):
                inner = walk(body, tone, root, indent + '  ')
                if inner: res.append(f'{indent}{sel} {{\n' + '\n'.join(inner) + f'\n{indent}}}')
            continue
        keep = [s.strip() for s in re.split(r',(?![^()]*\))', sel) if s.strip() and not SKIP.search(s)]
        if not keep or any(s.startswith(':root') or s == 'html' for s in keep): continue
        decl = []
        for d in re.split(r';(?![^()]*\))', body):
            if ':' not in d or '{' in d: continue
            prop, val = (x.strip() for x in d.split(':', 1))
            if prop.startswith('--') or 'url(' in val and 'data:' in val: continue
            new = COLOR.sub(lambda m: change(m[0], prop, tone), val)
            if prop == 'color' and not all(MONEY.search(s) for s in keep): new = new.replace('var(--pg-accent)', 'var(--sao-mark)')
            if MONEY.search(sel) and prop in ('color', '-webkit-text-fill-color'): new = val
            if new != val: decl.append(f'{prop}: {new}')
        if any(d.startswith('background:') for d in decl) and re.search(r'background-clip:\s*text', body): # viết lại background là mất phần tô trong nét chữ, nên phải kèm lại
            decl += ['-webkit-background-clip: text', 'background-clip: text']
        if decl: res.append(f"{indent}{', '.join(f'{root} {s}' if not s.startswith(('body', '.is-')) else f'{root}{s}' if s.startswith('.is-') and s.split()[0] in ('.is-offline', '.is-restarting') else f'{root} {s}' for s in keep)} {{ {'; '.join(decl)}; }}")
    return res

if __name__ == '__main__':
    name = sys.argv[1]; css = []; root = f":where(:root[data-hub='{name}'])" # :where để không nặng ký hơn bản gốc, nếu không trạng thái bật, chọn, rê chuột sẽ bị đè
    for f in FILES:
        t = re.sub(r'/\*.*?\*/', '', open(f'web-preview/{f}', encoding='utf8').read(), flags=re.S); r = walk(t, TONES[name], root)
        if r: css.append(f'/* {f} */'); css += r
    p = f'web-preview/themes/hub/{name}/recolor.css'; open(p, 'w', encoding='utf8', newline='\n').write(f'/* Tự sinh bởi tools/themes/recolor.py {name}. Đừng sửa tay, chỗ nào cần khác thì viết ở style.css. */\n' + '\n'.join(css) + '\n'); print(p, len(css), 'luật')
