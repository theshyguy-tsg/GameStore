"""Loạn Biển: bản mẫu một phút êm, du dương. Đàn đệm rải làm nền, dàn dây và kèn ấm hòa phía sau. 6/8 chậm, Rê thứ sáng dần sang Fa trưởng.
  python tools/music/loan_bien_du_duong.py <thư mục ra>
Dùng lại nhạc cụ của loan_bien_theme.py. Tiếng do code tính, chỉ để nghe ý tưởng; giai điệu viết mới.
0:00 đàn đệm · 0:06 sáo hát · 0:18 vĩ cầm và dàn dây vào · 0:30 dàn hòa tấu · 0:54 đàn đệm kết
"""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loan_bien_theme as lb
from loan_bien_theme import SR, midi, put, tune, low, spec, lp, hp, env, pluck, bowed, reed, brass
BARS = 40; LOOP = 60.0; lb.BAR = LOOP / BARS; lb.E8 = lb.BAR / 6; lb.N = int((LOOP + 3) * SR); lb.parts.clear(); rng = np.random.default_rng(88)
CH = {'Dm': ('D', 'F', 'A'), 'Bb': ('Bb', 'D', 'F'), 'F': ('F', 'A', 'C'), 'C': ('C', 'E', 'G'), 'Gm': ('G', 'Bb', 'D'), 'A': ('A', 'C#', 'E')}
H = {'in': 'Dm Bb F C', 'A1': 'Dm Bb F C Dm Gm A A', 'A2': 'Dm Bb F C Gm Dm A Dm', 'B': 'F C Dm Bb F Gm A Dm', 'out': 'Bb C Dm Dm'}
TUNE = {'A1': [('D5', 3), ('F5', 2), ('E5', 1), ('D5', 4), ('F5', 2), ('A5', 3), ('F5', 2), ('G5', 1), ('G5', 4), ('E5', 2), ('F5', 2), ('E5', 1), ('D5', 3), ('Bb5', 3), ('G5', 3), ('A5', 2), ('G5', 1), ('E5', 3), ('C#5', 3), ('E5', 3)],
        'A2': [('D5', 3), ('F5', 2), ('E5', 1), ('D5', 4), ('F5', 2), ('A5', 3), ('C6', 2), ('A5', 1), ('G5', 4), ('E5', 2), ('Bb5', 2), ('A5', 1), ('G5', 3), ('F5', 2), ('E5', 1), ('D5', 3), ('E5', 2), ('F5', 1), ('E5', 2), ('C#5', 1), ('D5', 6)],
        'B': [('C5', 2), ('F5', 1), ('A5', 3), ('G5', 4), ('E5', 2), ('F5', 2), ('A5', 1), ('D6', 3), ('Bb5', 4), ('F5', 2), ('A5', 3), ('C6', 2), ('A5', 1), ('Bb5', 3), ('G5', 3), ('A5', 2), ('G5', 1), ('E5', 2), ('C#5', 1), ('D5', 6)]}
FORM = [('in', 0), ('A1', 4), ('A2', 12), ('B', 20), ('A2', 28), ('out', 36)]; HARM = ' '.join(H[k] for k, _ in FORM).split(); assert len(HARM) == BARS
for k, s in TUNE.items(): # nốt dài ở phách mạnh phải nằm trong hợp âm
    t = 0
    for n, l in s:
        if t % 3 == 0 and l >= 2: assert n[:-1] in CH[H[k].split()[t // 6]], (k, t // 6 + 1, n)
        t += l
    assert t == 48, (k, t)
# ---------- Đàn đệm ----------
for b, c in enumerate(HARM):
    t = b * 6; up = sorted(low(x, 50) for x in CH[c]); up += [up[0] + 12, up[1] + 12]; root = low(CH[c][0]); calm = .85 if 20 <= b < 36 else 1
    if b == BARS - 1: [put('guitar', t + i * .35, 6, m, .5) for i, m in enumerate([up[0], up[1], up[2], up[3]])]; put('bass', t, 6, root, .6); continue
    put('bass', t, 5, root, .62)
    if b % 2: put('bass', t + 3, 2.6, low(CH[c][2]), .36)
    for k, i, v in ((0, 0, .52), (1, 2, .34), (2, 3, .40), (3, 4, .48), (4, 3, .34), (5, 2, .32)): put('guitar', t + k, 4, up[i], v * calm)
# ---------- Giai điệu ----------
tune('whistle', 4, TUNE['A1'], .60); tune('violin', 12, TUNE['A2'], .62); tune('squeeze', 12, TUNE['A2'], .26, -12)
tune('violin', 20, TUNE['B'], .70); tune('whistle', 20, TUNE['B'], .30); tune('violin', 28, TUNE['A2'], .70); tune('squeeze', 28, TUNE['A2'], .34, -12)
tune('whistle', 36, [('D5', 3), ('F5', 3), ('E5', 3), ('G5', 2), ('E5', 1), ('D5', 6)], .5)
# ---------- Dàn hòa tấu: dây nền, bè xen giữa của cello, kèn ấm, trống định âm rất khẽ ----------
mid = 57
for b, c in enumerate(HARM):
    t = b * 6; grow = np.interp(b, [10, 14, 20, 26, 35, 38], [0, .5, .7, 1, 1, .45]); tones = sorted(low(x, 55) for x in CH[c])
    if b < 11: continue
    for m in tones: put('strings', t, 6, m, .5 * grow)
    if b < 39:
        opts = [m for m in range(50, 65) if m % 12 in {lb.NAMES[x] for x in CH[c]} and m != mid]; a = min(opts, key=lambda m: abs(m - mid)); z = min((m for m in opts if m != a), key=lambda m: abs(m - a)); mid = z
        put('cello', t, 3, a, .6 * grow); put('cello', t + 3, 3, z, .5 * grow)
    if 20 <= b < 38:
        put('horn', t, 5.6, tones[0], .55 * grow); put('horn', t, 5.6, tones[2], .48 * grow)
        put('timpani', t, 2, low(CH[c][0], 38), .40 * grow)
        if b % 2: put('timpani', t + 5, 1, low(CH[c][2], 38), .22 * grow)
    if 20 <= b < 36: [put('lilt', t + k, .6, tones[i] + 12, v * grow) for k, i, v in ((0, 0, .5), (2, 1, .32), (3, 2, .44), (5, 1, .34))]
# ---------- Nhạc cụ ----------
def whistle(f, s):
    n = int((s + .35) * SR); t = np.arange(n) / SR; ph = np.cumsum(f * (1 + .0045 * np.clip((t - .2) / .35, 0, 1) * np.sin(2 * np.pi * 5 * t))) / SR
    x = np.sin(2 * np.pi * ph) + .13 * np.sin(4 * np.pi * ph) + .04 * np.sin(6 * np.pi * ph); air = spec(rng.normal(0, 1, n), lambda q: hp(f * 1.2, 1)(q) * lp(6000, 1)(q)) * .045; return (x + air) * env(n, .055, .09, s)
lb.PLAY.clear(); lb.PLAY.update({
  'guitar': (lambda f, s, v: pluck(f, 2.6, 2300, .988, .26), -.26, 1.0, .34, 1), 'bass': (lambda f, s, v: pluck(f, 2.4, 900, .978), .06, .80, .24, 1),
  'whistle': (lambda f, s, v: whistle(f, s * .97), -.08, .20, .55, 1), 'squeeze': (lambda f, s, v: reed(f, s * .97), .20, .15, .42, 1),
  'violin': (lambda f, s, v: bowed(f, s * .98, .06, .10, 3, .0055, 3900, .03, 5), -.18, .25, .52, 1),
  'strings': (lambda f, s, v: bowed(f, s, .45, .28, 6, .0035, 2300, .03, 9), -.34, .15, .60, 2), 'cello': (lambda f, s, v: bowed(f, s, .10, .16, 3, .0045, 1900, .03, 6), .34, .20, .48, 2),
  'horn': (lambda f, s, v: brass(f, s * .95, .42, 3, .20, .5), .18, .165, .60, 2), 'timpani': (lambda f, s, v: lb.timp(f, s, v), .04, .25, .46, 2), 'lilt': (lambda f, s, v: bowed(f, .10, .015, .06, 5, 0, 2800, .07, 9), .26, .14, .46, 2)})
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); lb.write_midi(f'{out}/loan_bien_du_duong.mid'); lay = lb.render(); t = np.arange(lb.N) / SR; end = np.clip((62.5 - t) / 2.5, 0, 1); soft, orch = lay[1] * end, lay[2] * end; k = .78 / np.abs(soft + orch).max()
    for nm, x in (('loan_bien_du_duong', soft + orch), ('rieng_dan_dem_va_giai_dieu', soft), ('rieng_dan_hoa_tau', orch)):
        lb.write(f'{out}/{nm}.wav', x * k); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{out}/{nm}.wav', '-c:a', 'libmp3lame', '-b:a', '192k', f'{out}/{nm}.mp3'], check=True)
    for nm, a, b in (('đàn đệm', 0, 6), ('sáo', 6, 18), ('dây vào', 18, 30), ('hòa tấu', 30, 54), ('kết', 54, 61)):
        r = lambda x: 20 * np.log10(np.sqrt((x[:, int(a * SR):int(b * SR)] ** 2).mean()) * k + 1e-9); print(f'{nm}: cả bài {r(soft + orch):.1f} dB, lớp đàn {r(soft):.1f}, lớp hòa tấu {r(orch):.1f}')
