"""Hai bản nhạc nền dễ nghe cho sảnh và bàn chơi, mỗi bản đúng một phút, 4/4. Giai điệu viết mới, không theo bài nào có sẵn.
  python tools/music/nhac_de_nghe.py <thư mục ra> quan_ven_bien|gio_ben_cang|valse_ben_cang
quan_ven_bien: Sol trưởng, 96 phách, đàn gỗ, ukulele, kalimba, lục lạc khẽ. Vui, ấm, nhẹ.
  Đây là bản được chọn: còn xuất thêm hai file lặp cho game (lop_sanh, lop_tran). Vào trận thì lớp trận to dần lên trên lớp sảnh.
valse_ben_cang: Fa trưởng, 3/4, 108 phách, đàn gỗ bập bùng một hai ba, hộp nhạc và sáo. Đung đưa, mơ màng.
gio_ben_cang: ngũ cung Đô, 80 phách, đàn tranh, sáo trúc, đàn gỗ. Thư thả, có chất Việt.
"""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loan_bien_theme as lb
from loan_bien_theme import SR, midi, put, low, spec, lp, hp, env, pluck
out, WHICH = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(7); lb.parts.clear(); LOOP = 60.0
CH = {'G': ('G', 'B', 'D'), 'D': ('D', 'F#', 'A'), 'Em': ('E', 'G', 'B'), 'C': ('C', 'E', 'G'), 'Am': ('A', 'C', 'E'), 'F': ('F', 'A', 'C'), 'Dm': ('D', 'F', 'A')}
def setup(bars, sig): lb.E8 = LOOP / bars / 8; lb.BAR = lb.E8 * 6; lb.N = int((LOOP + 3) * SR); lb.SIG[:] = sig
def check(name, harm, seq): # nốt ở phách 1 và 3 phải nằm trong hợp âm, câu phải tròn ô nhịp
    t = 0
    for n, l in seq:
        if t % 4 == 0: assert n[:-1] in CH[harm.split()[t // 8]], (name, t // 8 + 1, n)
        t += l
    assert t == 8 * len(harm.split()), (name, t)
def sing(part, bar, seq, vel, up=0):
    t = bar * 8
    for n, l in seq: put(part, t, l, midi(n) + up, vel * (1.06 if t % 8 == 0 else 1 if t % 4 == 0 else .86)); t += l
def tones(c, floor): return sorted(low(x, floor) for x in CH[c])
def shaker(s): n = int(.12 * SR); t = np.arange(n) / SR; return spec(rng.normal(0, 1, n), lambda q: hp(4500, 2)(q) * lp(9500, 1)(q)) * np.minimum(1, t / .018) * np.exp(-t / .03)
def kick(): n = int(.4 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(56 + 40 * np.exp(-t / .02)) / SR) * np.exp(-t / .10) * np.minimum(1, t / .003)
def kalimba(f, v): n = int(1.8 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) * np.exp(-t / .55) + .22 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .22) + .12 * v * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / .035)) * np.minimum(1, t / .002)
def sao(f, s): # sáo trúc: vào nốt hơi luyến từ dưới lên, ngân rung nhẹ ở cuối nốt
    n = int((s + .35) * SR); t = np.arange(n) / SR; ph = np.cumsum(f * (1 - .022 * np.exp(-t / .045) + .006 * np.clip((t - .28) / .4, 0, 1) * np.sin(2 * np.pi * 5 * t))) / SR
    x = np.sin(2 * np.pi * ph) + .24 * np.sin(4 * np.pi * ph) + .09 * np.sin(6 * np.pi * ph); air = spec(rng.normal(0, 1, n), lambda q: hp(f, 1)(q) * lp(5000, 1)(q)) * .07; return (x + air) * env(n, .05, .09, s)
def tranh(f, s, v): # đàn tranh: dây sáng, nốt dài thì nhấn rung
    x = pluck(f, 2.6, 5200, .988, .12); n = len(x); t = np.arange(n) / SR; d = (.0045 if s > .9 else .0012) * np.clip((t - .16) / .2, 0, 1) * np.sin(2 * np.pi * 5.4 * t); return np.interp(np.cumsum(1 + d) - 1, np.arange(n), x)
if WHICH == 'quan_ven_bien':
    setup(24, [4, 2, 1, 0]); H = {'A1': 'G D Em C G D C D', 'B': 'Em C G D Em C D D', 'A2': 'G D Em C G D C G'}; FORM = ['A1', 'B', 'A2']
    head = [('B4', 2), ('D5', 2), ('G5', 3), ('F#5', 1), ('A5', 3), ('F#5', 1), ('D5', 4), ('E5', 2), ('G5', 2), ('B5', 3), ('A5', 1), ('G5', 3), ('E5', 1), ('G5', 4), ('B5', 2), ('A5', 1), ('G5', 1), ('D5', 4), ('F#5', 2), ('G5', 2), ('A5', 4)]
    T = {'A1': head + [('G5', 2), ('E5', 2), ('C5', 2), ('D5', 1), ('E5', 1), ('D5', 3), ('E5', 1), ('F#5', 4)], 'A2': head + [('G5', 2), ('E5', 2), ('E5', 2), ('F#5', 2), ('G5', 8)],
         'B': [('G5', 3), ('F#5', 1), ('E5', 4), ('E5', 2), ('G5', 2), ('C6', 4), ('B5', 3), ('A5', 1), ('G5', 4), ('A5', 4), ('F#5', 4), ('G5', 2), ('A5', 2), ('B5', 4), ('C6', 2), ('B5', 1), ('A5', 1), ('G5', 4), ('A5', 3), ('G5', 1), ('F#5', 4), ('D5', 8)]}
    for k in H: check(k, H[k], T[k])
    harm = ' '.join(H[k] for k in FORM).split()
    for b, c in enumerate(harm):
        t = b * 8; g = tones(c, 50); g += [g[0] + 12]; u = tones(c, 62); r = low(CH[c][0]); last = b == 23
        put('bass', t, 4, r, .66); last or put('bass', t + 4, 3, low(CH[c][2]) if b % 2 else r, .5); last or b % 4 != 3 or put('bass', t + 7, 1, low(CH[c][1]), .36)
        for k, i, v in ((0, 0, .5), (2, 1, .36), (3, 2, .34), (4, 3, .44), (5, 2, .30), (6, 1, .36), (7, 2, .28)): (last and k > 4) or put('guitar', t + k, 4, g[i], v)
        if b >= 4 and not last:
            for k, v in ((2, .42), (5, .30), (6, .42)): [put('uke', t + k + j * .09, 1, m, v) for j, m in enumerate(u)]
        if b >= 8 and not last: [put('shaker', t + k, 1, 60, .5 if k % 4 == 2 else .26) for k in range(8)]; put('kick', t, 1, 36, .5); put('kick', t + 5, 1, 36, .28)
    sing('kalimba', 0, T['A1'], .62); sing('sao', 8, T['B'], .6); sing('kalimba', 16, T['A2'], .62); sing('sao', 16, T['A2'], .20)
    # ---------- Lớp trận: trống hộp, lục lạc nhịp 2 và 4, dây búng đều, bè hòa âm thấp hơn giai điệu một nốt hợp âm ----------
    for b, c in enumerate(harm):
        t = b * 8; g = tones(c, 55); g += [g[0] + 12]
        for k, v in ((0, .62), (3, .34), (4, .5), (7, .28)) if b % 4 != 3 else ((0, .62), (3, .34), (4, .46), (5, .30), (6, .40), (7, .46)): put('cajon', t + k, 1, 45, v)
        for k in (2, 6): put('snap', t + k, 1, 60, .5)
        for k, i in enumerate((0, 2, 1, 2, 3, 2, 1, 2)): put('pluck', t + k, 1, g[i], .46 if k % 4 == 0 else .30)
    for n, k in enumerate(FORM):
        t = n * 64
        for nt, l in T[k]:
            m = midi(nt); c = harm[t // 8]; under = max(x for x in range(m - 9, m - 2) if x % 12 in {lb.NAMES[y] for y in CH[c]})
            if l >= 2: put('mando', t, l, under, .46)
            t += l
elif WHICH == 'valse_ben_cang':
    BARS = 36; setup(BARS, [3, 2, -1, 0]); lb.E8 = LOOP / BARS / 6; lb.BAR = lb.E8 * 6; CH.update({'Bb': ('Bb', 'D', 'F'), 'Gm': ('G', 'Bb', 'D'), 'A': ('A', 'C#', 'E')})
    H = {'A1': 'F Dm Bb C F Dm Gm C', 'A2': 'F Dm Bb C F Bb C F', 'B': 'Dm A Bb F Gm Dm C C', 'out': 'Bb F C F'}; FORM = ['A1', 'A2', 'B', 'A2', 'out']; harm = ' '.join(H[k] for k in FORM).split(); assert len(harm) == BARS
    head = [('C5', 2), ('F5', 2), ('A5', 2), ('A5', 4), ('F5', 2), ('D5', 2), ('F5', 2), ('Bb5', 2), ('G5', 4), ('E5', 2)]
    T = {'A1': head + [('A5', 3), ('G5', 1), ('F5', 2), ('D5', 4), ('F5', 2), ('G5', 2), ('Bb5', 2), ('A5', 2), ('G5', 6)], 'A2': head + [('F5', 2), ('A5', 2), ('C6', 2), ('Bb5', 3), ('A5', 1), ('G5', 2), ('E5', 2), ('G5', 2), ('E5', 2), ('F5', 6)],
         'B': [('D5', 2), ('E5', 2), ('F5', 2), ('E5', 4), ('C#5', 2), ('D5', 2), ('F5', 2), ('D5', 2), ('C5', 6), ('Bb4', 2), ('D5', 2), ('G5', 2), ('F5', 4), ('D5', 2), ('E5', 3), ('F5', 1), ('G5', 2), ('G5', 6)],
         'out': [('D5', 2), ('F5', 2), ('Bb5', 2), ('A5', 4), ('F5', 2), ('E5', 2), ('G5', 2), ('E5', 2), ('F5', 6)]}
    def waltz(part, bar, seq, vel, up=0): # phách một nhấn nhẹ, hai và ba nhả ra
        t = bar * 6
        for n, l in seq: put(part, t, l, midi(n) + up, vel * (1.08 if t % 6 == 0 else .88)); t += l
    for k, seq in T.items(): # nốt ở đầu ô và nốt dài phải nằm trong hợp âm
        t = 0
        for n, l in seq:
            if t % 6 == 0 or l >= 4: assert n[:-1] in CH[H[k].split()[t // 6]], (k, t // 6 + 1, n)
            t += l
        assert t == 6 * len(H[k].split()), (k, t)
    for b, c in enumerate(harm):
        t = b * 6; g = tones(c, 53); last = b == BARS - 1
        put('bass', t, 5, low(CH[c][0] if b % 2 == 0 or last else CH[c][2]) if c != 'A' else low('A'), .70)
        if last: [put('guitar', t + j * .3, 6, m, .42) for j, m in enumerate(g + [g[0] + 12])]; continue
        for k, v in ((2, .34), (4, .28)): [put('guitar', t + k + j * .05, 1.6, m, v) for j, m in enumerate(g)] # bùm chát chát
        if b >= 8: put('shaker', t + 2, 1, 60, .34); put('shaker', t + 4, 1, 60, .26)
        if 8 <= b < 32: put('kick', t, 1, 36, .32)
        if b >= 16: [put('uke', t + k, 1, g[i] + 12, .30) for k, i in ((1, 0), (3, 1), (5, 2))]
    waltz('kalimba', 0, T['A1'], .62); waltz('kalimba', 8, T['A2'], .56); waltz('sao', 8, T['A2'], .30); waltz('sao', 16, T['B'], .56); waltz('kalimba', 24, T['A2'], .62); waltz('sao', 24, T['A2'], .40); waltz('kalimba', 32, T['out'], .56); waltz('sao', 32, T['out'], .32)
    for b, seq in ((19, ('F5', 'A5', 'C6')), (23, ('E5', 'G5', 'Bb5'))): [put('kalimba', b * 6 + 2 + i * 1.33, 2, n, .34) for i, n in enumerate(seq)] # câu đáp ở chỗ sáo ngân
else:
    setup(20, [4, 2, 0, 0]); H = {'in': 'C F C G', 'A1': 'C Am F C Dm Am F G', 'A2': 'C Am F C Dm G F C'}
    head = [('E5', 3), ('D5', 1), ('C5', 4), ('A4', 2), ('C5', 2), ('E5', 4), ('A5', 3), ('C6', 1), ('A5', 4), ('G5', 4), ('E5', 4), ('D5', 2), ('E5', 2), ('A5', 4)]
    T = {'A1': head + [('E5', 3), ('D5', 1), ('C5', 4), ('A4', 2), ('D5', 2), ('C5', 4), ('D5', 8)], 'A2': head + [('G5', 3), ('E5', 1), ('D5', 4), ('C5', 2), ('D5', 2), ('A4', 4), ('C5', 8)]}
    for k in T: check(k, H[k], T[k])
    harm = ' '.join(H.values()).split(); FIVE = [midi(n) for n in ('C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6')]
    for b, c in enumerate(harm):
        t = b * 8; g = tones(c, 48); g += [g[0] + 12, g[1] + 12]; last = b == 19
        put('bass', t, 6, low(CH[c][0]), .6); last or put('bass', t + 4, 4, low(CH[c][2]), .36)
        for k, i, v in [(0, 0, .48), (1, 1, .30), (2, 2, .36), (3, 3, .34), (4, 4, .42), (5, 3, .30), (6, 2, .34), (7, 1, .26)]: (last and k > 4) or put('guitar', t + k, 4, g[i], v)
        if b >= 12 and not last: put('kick', t, 1, 36, .34); [put('shaker', t + k, 1, 60, .30) for k in (2, 6)]
    for b in (0, 12): [put('tranh', b * 8 + i * .28, 2, m, .30 + i * .02) for i, m in enumerate(FIVE[2:])] # vuốt dây mở câu
    for t, n, l in ((12, 'G5', 2), (14, 'A5', 2), (16, 'E5', 4), (20, 'D5', 2), (22, 'C5', 2), (24, 'D5', 6)): put('tranh', t, l, n, .52)
    sing('tranh', 4, T['A1'], .62); sing('sao', 12, T['A2'], .56); sing('tranh', 12, T['A2'], .30, -12)
    for b in (7, 11, 15): [put('tranh', b * 8 + 4 + i * .5, 1, n, .28) for i, n in enumerate(('G5', 'A5', 'C6', 'A5'))] # câu đáp ở chỗ giai điệu nghỉ
def cajon(v): n = int(.35 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(88 + 46 * np.exp(-t / .018)) / SR) * np.exp(-t / .085) * np.minimum(1, t / .002) + spec(rng.normal(0, 1, n), lp(1400, 1)) * np.exp(-t / .012) * .5
def snap(): n = int(.16 * SR); t = np.arange(n) / SR; return spec(rng.normal(0, 1, n), lambda q: hp(1500, 1)(q) * lp(6500, 1)(q)) * np.exp(-t / .028) * np.minimum(1, t / .002)
lb.PROG.update({'pluck': 45, 'mando': 25}); lb.DRUM.update({'cajon': 64, 'snap': 39})
lb.PLAY.clear(); lb.PLAY.update({'cajon': (lambda f, s, v: cajon(v), -.05, .50, .16, 2), 'snap': (lambda f, s, v: snap(), .28, .12, .22, 2), 'pluck': (lambda f, s, v: pluck(f, .8, 2400, .94, .2), .30, .34, .26, 2), 'mando': (lambda f, s, v: pluck(f, 1.4, 3400, .975, .16), -.32, .34, .30, 2),
  'guitar': (lambda f, s, v: pluck(f, 2.6, 2100, .986, .26), -.24, .62, .30, 1), 'bass': (lambda f, s, v: pluck(f, 2.2, 800, .975), .04, 1.0, .18, 1), 'uke': (lambda f, s, v: pluck(f, .7, 3000, .95, .30), .34, .17, .26, 1),
  'kalimba': (lambda f, s, v: kalimba(f, v), .08, .46, .38, 1), 'sao': (lambda f, s, v: sao(f, s * .95), -.06, .125 if WHICH == 'gio_ben_cang' else .22, .46, 1), 'tranh': (lambda f, s, v: tranh(f, s, v), .14, .62, .40, 1), 'shaker': (lambda f, s, v: shaker(s), .36, .16, .16, 1), 'kick': (lambda f, s, v: kick(), 0, .42, .10, 1)})
if WHICH == 'quan_ven_bien':
    # Bản êm: phần đệm (đàn gỗ, bass, ukulele) lùi xuống khoảng 4 dB và bớt tiếng lách cách. Kalimba và sáo gần như sóng thuần,
    # chồng lên nhau nghe như organ chói, nên vào nốt mềm hơn, bớt hài, và nốt càng cao thì càng nhỏ lại.
    def mellow(f, p): return min(1., (587 / f) ** p)
    def kalimba_em(f): n = int(1.8 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) * np.exp(-t / .46) + .13 * np.sin(4 * np.pi * f * t) * np.exp(-t / .18) + .05 * np.sin(6 * np.pi * f * t) * np.exp(-t / .025)) * (1 - np.exp(-t / .004)) * mellow(f, .55)
    def sao_em(f, s): return spec(sao(f, s), lp(1.25 * f, 1.5)) * (1 - np.exp(-np.arange(int((s + .35) * SR)) / SR / .06)) * mellow(f, .8)
    lb.PLAY.update({'guitar': (lambda f, s, v: pluck(f, 2.6, 1300, .986, .26), -.24, .36, .30, 1), 'bass': (lambda f, s, v: pluck(f, 2.2, 380, .972), .04, .62, .16, 1), 'uke': (lambda f, s, v: pluck(f, .7, 1900, .95, .30), .34, .10, .28, 1),
      'kalimba': (lambda f, s, v: kalimba_em(f), .08, .48, .42, 1), 'sao': (lambda f, s, v: sao_em(f, s * .95), -.06, .22, .52, 1)})
os.makedirs(out, exist_ok=True); lb.write_midi(f'{out}/{WHICH}.mid'); lay = lb.render(); x = lay[1]
if WHICH == 'quan_ven_bien':
    L = int(LOOP * SR); PAD = SR // 2
    # k giữ cố định: hạ bè nào là bè đó nhỏ đi thật, không bị kéo to lại cho đầy
    def loop(y): z = y[:, :L].copy(); z[:, :y.shape[1] - L] += y[:, L:]; return z # đuôi vang chảy về đầu vòng
    hall, add = loop(lay[1]), loop(lay[2]); add = np.repeat(add.mean(0, keepdims=True), 2, 0); add *= .68 * np.sqrt((hall ** 2).mean() / (add ** 2).mean()); k = .97; lim = lambda y: np.where(np.abs(y) > .8, np.sign(y) * (.8 + .15 * np.tanh((np.abs(y) - .8) / .15)), y)
    for nm, y, rate, ac in (('sanh', hall, '72k', '2'), ('tran', add, '56k', '1')): # thừa nửa giây hai đầu: bộ nén có lệch vài mili giây thì vòng lặp vẫn khít
        y = lim(y * k); f = f'{out}/lop_{nm}'; lb.write(f'{f}.wav', np.concatenate([y[:, -PAD:], y, y[:, :PAD]], 1)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{f}.wav', '-ac', ac, '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', f'{f}.m4a'], check=True)
    r = lambda y: round(float(20 * np.log10(np.sqrt((y * k) ** 2).mean() + 1e-9)), 1); print('sảnh', r(hall), 'dB · trận', r(hall + add), 'dB')
    go = np.clip((np.arange(L) / SR - 30) / 2.5, 0, 1); demo = lim((hall + add * go) * k) * np.clip((60 - np.arange(L) / SR) / 1.5, 0, 1); lb.write(f'{out}/nghe_thu_sanh_vao_tran.wav', demo); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{out}/nghe_thu_sanh_vao_tran.wav', '-c:a', 'libmp3lame', '-b:a', '192k', f'{out}/nghe_thu_sanh_vao_tran.mp3'], check=True)
t = np.arange(lb.N) / SR; x *= np.clip((62.8 - t) / 2.6, 0, 1); x /= np.percentile(np.abs(x), 99.9); x = np.tanh(x * .8) * .78
lb.write(f'{out}/{WHICH}.wav', x); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{out}/{WHICH}.wav', '-c:a', 'libmp3lame', '-b:a', '192k', f'{out}/{WHICH}.mp3'], check=True)
print(WHICH, 'từng 10 giây:', [round(float(20 * np.log10(np.sqrt((x[:, i * 10 * SR:(i + 1) * 10 * SR] ** 2).mean()))), 1) for i in range(6)], 'dB')
