"""Loạn Biển: bản phác nhạc nền một phút, 6/8 giọng Rê thứ, chia ba tầng chồng lên nhau theo diễn biến trận.
  python tools/music/loan_bien_theme.py <thư mục ra>
Giai điệu viết mới cho game. Tiếng nhạc cụ do code tính ra (dây gảy, dây kéo, đàn xếp, kèn đồng, trống) rồi cho vang trong phòng hòa nhạc,
chỉ để nghe ý tưởng. Bản dùng thật: mở loan_bien_theme.mid trong MuseScore rồi xuất bằng dàn nhạc thu âm thật.
Ba tầng: 1 dò xét (dây gảy, đàn hạc, đàn xếp) · 2 giao tranh (dây kéo dồn, vĩ cầm, trống con) · 3 quyết đấu (kèn đồng, trống định âm, chũm chọe)
"""
import os, struct, subprocess, sys, wave
import numpy as np
SR = 44100; BAR = 60 / 64; E8 = BAR / 6; BARS = 64; TAIL = 3.0; N = int((BARS * BAR + TAIL) * SR); rng = np.random.default_rng(1720)
NAMES = {n: i for i, n in enumerate(('C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'))}
midi = lambda s: NAMES[s[:-1]] + 12 * (int(s[-1]) + 1); hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- Bản nhạc ----------
CH = {'Dm': ('D', 'F', 'A'), 'Bb': ('Bb', 'D', 'F'), 'C': ('C', 'E', 'G'), 'Gm': ('G', 'Bb', 'D'), 'F': ('F', 'A', 'C'), 'A7': ('A', 'C#', 'E'), 'A': ('A', 'C#', 'E')}
CYC_A = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Gm', 'A7', 'A7']; CYC_B = ['Dm', 'F', 'C', 'Gm', 'Bb', 'Dm', 'Gm', 'A7']
HARM = CYC_A * 4 + CYC_B * 3 + ['Bb', 'C', 'Dm', 'Gm', 'Bb', 'Gm', 'A7', 'Dm']; assert len(HARM) == BARS
# (nốt, số móc đơn). Hai chủ đề, mỗi chủ đề 8 ô nhịp
THEME_A = [('A4', 2), ('D5', 1), ('F5', 2), ('E5', 1), ('D5', 3), ('A4', 3), ('Bb4', 2), ('D5', 1), ('G5', 2), ('F5', 1), ('E5', 4), ('C5', 2), ('F5', 2), ('E5', 1), ('D5', 2), ('A4', 1), ('Bb4', 1), ('C5', 1), ('D5', 1), ('G4', 3), ('A4', 2), ('C#5', 1), ('E5', 2), ('G5', 1), ('F5', 1), ('E5', 1), ('C#5', 1), ('A4', 3)]
THEME_B = [('D4', 4), ('A4', 2), ('C5', 3), ('A4', 3), ('G4', 4), ('E4', 2), ('Bb4', 3), ('D5', 3), ('F5', 4), ('D5', 2), ('A4', 3), ('D5', 1), ('E5', 1), ('F5', 1), ('G5', 2), ('F5', 1), ('D5', 3), ('C#5', 3), ('E5', 3)]
CLOSE = [('F5', 3), ('D5', 3), ('G5', 2), ('F5', 1), ('D5', 3), ('E5', 1), ('F5', 1), ('E5', 1), ('C#5', 1), ('A4', 1), ('C#5', 1), ('D5', 5)]
# Bè vĩ cầm lượn trên chủ đề B, bám đúng vòng hợp âm của nó
RUN = [('A5', 2), ('F5', 1), ('D5', 1), ('E5', 1), ('F5', 1), ('A5', 2), ('G5', 1), ('F5', 1), ('G5', 1), ('A5', 1), ('G5', 2), ('E5', 1), ('C5', 1), ('D5', 1), ('E5', 1), ('D5', 2), ('G5', 1), ('Bb5', 1), ('A5', 1), ('G5', 1), ('F5', 2), ('D5', 1), ('Bb4', 1), ('C5', 1), ('D5', 1), ('F5', 2), ('E5', 1), ('D5', 1), ('E5', 1), ('F5', 1), ('G5', 2), ('A5', 1), ('Bb5', 1), ('A5', 1), ('G5', 1), ('A5', 1), ('G5', 1), ('E5', 1), ('C#5', 1), ('E5', 1), ('A5', 1)]
P1, P2, P3 = 0, 16, 32 # ô nhịp mỗi tầng bắt đầu
parts = {} # bè -> [(lúc bắt đầu tính bằng móc đơn, độ dài, cao độ midi, lực 0..1)]
def put(part, at, ln, note, vel): parts.setdefault(part, []).append((at, ln, midi(note) if isinstance(note, str) else note, vel))
def tune(part, bar, seq, vel=.8, up=0):
    t = bar * 6
    for n, l in seq: put(part, t, l, midi(n) + up, vel * (1.08 if t % 6 == 0 else .96 if t % 3 == 0 else .86)); t += l
def low(root, floor=38): m = NAMES[root] + 24; return m + 12 * int(np.ceil((floor - m) / 12))
for b, c in enumerate(HARM):
    r, t3, t5 = (NAMES[x] for x in CH[c]); base = low(CH[c][0]); t = b * 6; grow = min(1, .55 + b / 90); last = b >= BARS - 1
    tones = [low(x, 50) for x in CH[c]]; arp = sorted(tones); arp = arp + [arp[0] + 12, arp[1] + 12, arp[2] + 12]
    if not last:
        for k, m, v in ((0, base, .9), (3, base + (7 if c != 'A7' else 7) if b % 2 else base, .66), (5, base, .42)): put('pizz', t + k, 1.6, m, v * grow)
        for k, i in enumerate((0, 2, 3, 4, 3, 2) if b % 2 == 0 else (0, 1, 2, 3, 2, 1)): put('harp', t + k, 3, arp[i], (.66 if k in (0, 3) else .42) * (1 if b < P2 else .8))
        if b >= 4: [put('accordion', t, 5.7, m + 12, .30 if b < 8 else .38) for m in sorted(tones)]
    if P2 <= b < BARS - 1: # dây kéo dồn dập, nhấn 1 và 4
        for k in range(12): m = (base + 24 if k % 6 != 4 else base + 24 + 7) if k % 2 == 0 else tones[(k // 2) % 3] + 12; put('spiccato', t + k / 2, .42, m, (.92 if k in (0, 6) else .62 if k % 2 == 0 else .44) * min(1, .7 + (b - P2) / 40))
        for k in (0, 3): put('cello', t + k, .8, base + 12, .8)
    if P2 + 2 <= b < BARS - 1:
        for k, v in ((0, .8), (2, .34), (3, .62), (4, .30), (5, .42)) if b % 4 != 3 else ((0, .8), (1, .4), (2, .5), (3, .7), (3.5, .45), (4, .55), (4.5, .5), (5, .72), (5.5, .62)): put('snare', t + k, .5, 60, v * .9)
    if b >= P3:
        put('timpani', t, 2, low(CH[c][0], 38), .95); 
        if b % 2 or b > P3 + 8: put('timpani', t + 3, 1.5, low(CH[c][0], 38), .62); put('timpani', t + 5, 1, low(CH[c][2], 38), .5)
        put('taiko', t, 2, 36, .9 if b % 2 == 0 else .6); put('taiko', t + 3, 2, 36, .55); put('taiko', t + 4.5, 1, 36, .4)
        if (b - P3) % 8 == 0 or b == BARS - 1: put('crash', t, 8, 60, .9)
        [put('trombone', t, 2.7, m, .62) or put('trombone', t + 3, 2.5, m, .5) for m in sorted(tones)[:3]] if b < BARS - 1 else None
for k in (0,): tune('fiddle', 8, [(n, l) for n, l in THEME_A], .0) # ô 9 tới 16 để trống cho đàn xếp hát thầm
parts.pop('fiddle'); tune('lead1', 8, THEME_A, .55); tune('fiddle', 16, THEME_A, .82); tune('fiddle', 24, THEME_A, .92, 0); tune('viola', 24, [(n, l) for n, l in THEME_A], .5, -12)
tune('horn', 32, THEME_B, .86); tune('horn', 40, THEME_B, .95); tune('trumpet', 40, THEME_B, .62, 0); tune('fiddle', 40, RUN, .62)
tune('horn', 48, THEME_B, 1.); tune('trumpet', 48, THEME_B, .85, 12); tune('fiddle', 48, RUN, .85, 12); tune('horn', 56, [('F4', 3), ('Bb4', 3), ('G4', 3), ('C5', 3), ('A4', 3), ('D5', 3), ('Bb4', 3), ('G4', 3)], 1.); tune('trumpet', 56, [('D5', 3), ('F5', 3), ('E5', 3), ('G5', 3), ('F5', 3), ('A5', 3), ('G5', 2), ('F5', 1), ('D5', 3)], .85)
tune('horn', 60, CLOSE, 1.); tune('trumpet', 60, CLOSE, .85, 0); tune('fiddle', 60, CLOSE, .85, 12)
for m in ('D2', 'D3', 'A3', 'D4', 'F4'): put('trombone', (BARS - 1) * 6, 5.4, m, .85)
for m in ('D2', 'D3'): put('cello', (BARS - 1) * 6, 5.4, m, .9)
for i in range(16): put('timpani', (BARS - 2) * 6 + 3 + i * .1875, .4, 'A2', .28 + i * .03)

# Tự soát: nốt dài hay nốt rơi vào phách mạnh phải nằm trong hợp âm của ô đó, mỗi chủ đề phải tròn ô nhịp
for seq in (THEME_A, THEME_B, RUN, CLOSE[:-1] + [('D5', 6)]): assert sum(l for _, l in seq) % 6 == 0, sum(l for _, l in seq)
off = [(nm, at // 6 + 1, m) for nm in ('lead1', 'fiddle', 'horn', 'trumpet') for at, ln, m, v in parts[nm] if (at % 3 == 0 and ln >= 2) and m % 12 not in {NAMES[x] for x in CH[HARM[int(at // 6)]]} | ({7} if HARM[int(at // 6)] == 'A7' else set())]
print('nốt chính lệch hợp âm:', off or 'không')

# ---------- Nhạc cụ ----------
def spec(x, f): X = np.fft.rfft(x); return np.fft.irfft(X * f(np.fft.rfftfreq(len(x), 1 / SR)), len(x))
def lp(fc, o=2): return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o))
def hp(fc, o=2): return lambda f: (f / fc) ** o / np.sqrt(1 + (f / fc) ** (2 * o))
def bumps(*b): return lambda f: 1 + sum(g * np.exp(-((f - c) / w) ** 2) for c, w, g in b)
def env(n, a, r, hold): t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); q = t - hold; return e * np.where(q > 0, np.exp(-np.maximum(q, 0) / r), 1)
def pluck(f, sec, bright, decay, pos=.18):
    """Dây gảy: một xung nhiễu chạy vòng trong dây, mỗi vòng mất dần tiếng cao."""
    n = int(sec * SR); P = SR / f; L = int(P); ex = rng.uniform(-1, 1, L); ex = ex - np.roll(ex, int(L * pos)); k = np.fft.rfftfreq(L, 1 / SR); ex = np.fft.irfft(np.fft.rfft(ex) * lp(bright, 1)(k), L); ex -= ex.mean(); laps = n // L + 2; H = np.fft.rfft(ex); w = 2 * np.pi * np.arange(len(H)) / L; g = np.abs(np.cos(w / 2)) ** .55 * decay ** (1 / f * 110)
    out = np.concatenate([np.fft.irfft(H * g ** i, L) for i in range(laps)]); x = np.interp(np.arange(n) * (L / P), np.arange(len(out)), out); return x / (np.abs(x).max() + 1e-9)
def saw(ph, f, top=9000): # răng cưa không chói: cộng các hài tới giới hạn
    K = int(min(40, top / f)); s = np.zeros_like(ph)
    for h in range(1, K + 1): s += np.sin(2 * np.pi * h * ph) / h
    return s
BODY = bumps((280, 70, 1.6), (460, 90, 1.2), (760, 160, .7), (1250, 300, .5), (2900, 700, .8))
def bowed(f, sec, a, r, players, vib=.0, bright=5200, noise=.05, spread=9):
    n = int((sec + r * 5) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for p in range(players): det = 2 ** (rng.normal(0, spread) / 1200); rate = rng.uniform(5.2, 6.3); v = vib * np.clip((t - .12) / .25, 0, 1) * np.sin(2 * np.pi * (rate * t + rng.random())); drift = .0012 * np.sin(2 * np.pi * (rng.uniform(.4, 1.1) * t + rng.random())); ph = np.cumsum(f * det * (1 + v + drift)) / SR + rng.random(); late = int(rng.uniform(0, .010) * SR); s = saw(ph, f); x[late:] += s[:n - late]
    x /= players ** .7; bow = spec(rng.normal(0, 1, n), lambda q: hp(1800, 1)(q) * lp(6500, 1)(q)) * noise * (1 + 5 * np.exp(-t / .03)); return spec((x + bow), lambda q: lp(bright, 1.4)(q) * hp(f * .7, 1)(q) * BODY(q)) * env(n, a, r, sec)
def reed(f, sec):
    n = int((sec + .3) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for c in (-9, 0, 11): ph = np.cumsum(f * 2 ** (c / 1200) * (1 + .0015 * np.sin(2 * np.pi * 4.6 * t))) / SR; x += sum(np.sin(2 * np.pi * h * ph + h) * a for h, a in ((1, .8), (2, .75), (3, .55), (4, .5), (5, .34), (6, .26), (7, .2), (8, .14), (10, .08))) 
    return spec(x, lambda q: lp(3400, 1.3)(q) * bumps((620, 200, .8), (1700, 400, .6))(q)) * env(n, .07, .09, sec) * (1 + .10 * np.sin(2 * np.pi * 2.1 * t))
def brass(f, sec, vel, players=4, a=.045, dark=1.):
    """Kèn đồng: thổi mạnh thì tiếng mở ra, nên số hài vang theo từng lúc của hơi thổi."""
    n = int((sec + .35) * SR); t = np.arange(n) / SR; e = env(n, a, .085, sec); blow = e * (.80 + .28 * np.exp(-t / .10)) * (.72 + .28 * np.clip(t / .5, 0, 1)); x = np.zeros(n)
    for p in range(players):
        det = 2 ** (rng.normal(0, 5) / 1200); sc = -.018 * np.exp(-t / .028); vib = .0028 * np.clip((t - .3) / .4, 0, 1) * np.sin(2 * np.pi * (5.1 * t + rng.random())); ph = np.cumsum(f * det * (1 + sc + vib)) / SR + rng.random(); cut = (350 + 3600 * dark * vel * blow ** 1.7)
        for h in range(1, int(min(26, 9500 / f)) + 1): x += np.sin(2 * np.pi * h * ph) / h ** .55 / (1 + (h * f / cut) ** 3.2)
    return spec(x / players ** .75, lambda q: bumps((520, 180, .5), (1200, 350, .6), (2300, 500, .35))(q) * hp(90, 1)(q)) * blow
def timp(f, sec, vel): n = int(1.9 * SR); t = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * r * (1 + .012 * np.exp(-t / .04)) * t + i) * np.exp(-t / d) for i, (r, a, d) in enumerate(((1, 1, .62), (1.5, .62, .44), (1.99, .40, .32), (2.44, .24, .22), (2.9, .14, .16)))); hit = spec(rng.normal(0, 1, n), lp(900, 1)) * np.exp(-t / .018) * 2.6; return (x + hit) * np.minimum(1, t / .002)
def taiko(vel): n = int(1.5 * SR); t = np.arange(n) / SR; f = 58 + 46 * np.exp(-t / .045); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .34) * 1.25 + spec(rng.normal(0, 1, n), lambda q: lp(1500, 1)(q) * hp(120, 1)(q)) * np.exp(-t / .035) * 1.5
def snare(vel): n = int(.32 * SR); t = np.arange(n) / SR; return .55 * np.sin(2 * np.pi * (188 + 40 * np.exp(-t / .01)) * t) * np.exp(-t / .055) + spec(rng.normal(0, 1, n), lambda q: hp(1300, 1)(q) * lp(8200, 1)(q)) * (np.exp(-t / .075) * .9 + .5 * np.exp(-t / .012))
def crash(): n = int(3.2 * SR); t = np.arange(n) / SR; x = spec(rng.normal(0, 1, n), lambda q: hp(2600, 1.2)(q) * lp(12500, 1)(q)); m = sum(np.sin(2 * np.pi * f * t + f) for f in (3170, 4210, 5330, 6470, 7890)) * .10; return (x + m) * (np.exp(-t / .75) * .8 + .5 * np.exp(-t / .05))
PLAY = { # hàm dựng tiếng, chỗ ngồi trái phải (-1..1), độ lớn, phần vang, tầng
  'pizz': (lambda f, s, v: pluck(f, 1.1, 1500 + 1500 * v, .952), .32, .80, .30, 1), 'harp': (lambda f, s, v: pluck(f, 2.2, 3600, .986, .33), -.42, .42, .42, 1),
  'accordion': (lambda f, s, v: reed(f, s), .18, .050, .34, 1), 'lead1': (lambda f, s, v: reed(f, s * .94) + .5 * reed(f * 2, s * .94), .10, .135, .40, 1),
  'spiccato': (lambda f, s, v: bowed(f, .055, .006, .040, 7, 0, 3600 + 2600 * v, .16, 11), -.28, .30, .34, 2), 'cello': (lambda f, s, v: bowed(f, max(.10, s - .1), .012, .09, 5, .003, 2600, .08, 8), .36, .30, .30, 2),
  'fiddle': (lambda f, s, v: bowed(f, s * .93, .028, .055, 3, .0062, 6200, .05, 6), -.12, .30, .36, 2), 'viola': (lambda f, s, v: bowed(f, s * .92, .035, .07, 4, .005, 3800, .05, 8), .08, .24, .36, 2), 'snare': (lambda f, s, v: snare(v), .12, .30, .32, 2),
  'horn': (lambda f, s, v: brass(f, s * .92, v, 5, .050, .85), -.22, .25, .44, 3), 'trumpet': (lambda f, s, v: brass(f, s * .90, v, 3, .028, 1.35), .24, .125, .40, 3), 'trombone': (lambda f, s, v: brass(f, s * .9, v, 3, .04, .9), .34, .115, .38, 3),
  'timpani': (lambda f, s, v: timp(f, s, v), .05, .27, .36, 3), 'taiko': (lambda f, s, v: taiko(v), 0, .25, .30, 3), 'crash': (lambda f, s, v: crash(), -.2, .20, .30, 3) }
def room():
    """Độ vang phòng hòa nhạc: vài tiếng dội đầu, rồi đuôi mờ dần, tiếng cao tắt nhanh hơn tiếng trầm."""
    n = int(2.6 * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        x = sum(spec(rng.normal(0, 1, n), lambda q, a=a, b=b: (hp(a, 2)(q) if a else 1) * lp(b, 2)(q)) * np.exp(-t / d) * g for a, b, d, g in ((0, 400, .62, .9), (400, 2500, .50, 1.), (2500, 9000, .26, .8))); x *= np.clip((t - .018) / .03, 0, 1)
        for d, g in ((.013, .7), (.021, .55), (.031, .48), (.043, .36), (.058, .3)): x[int((d + .003 * ch * rng.random()) * SR)] += g * 9
        out.append(x / np.sqrt((x ** 2).sum()))
    return out
IR = room()
def conv(x, h): L = 1 << int(np.ceil(np.log2(len(x) + len(h)))); return np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(h, L), L)[:len(x)]
def render():
    lay = {1: np.zeros((2, N)), 2: np.zeros((2, N)), 3: np.zeros((2, N))}
    for name, notes in parts.items():
        make, pan, gain, wet, layer = PLAY[name]; dry = np.zeros(N); cache = {}
        for at, ln, m, v in notes:
            key = (m, round(ln, 2), round(v, 1)) if name in ('spiccato', 'harp', 'pizz') else None; take = rng.integers(3)
            x = cache.get((key, take)) if key else None
            if x is None: x = make(hz(m), ln * E8, v); cache[(key, take)] = x
            i = int((at * E8 + rng.normal(0, .0035) * (at > 0)) * SR); i = max(0, i); j = min(N, i + len(x)); dry[i:j] += x[:j - i] * v ** 1.25 * rng.uniform(.94, 1.06)
        dry *= gain; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); lay[layer] += np.stack([dry * l * (1 - wet * .35), dry * r * (1 - wet * .35)]) + np.stack([conv(dry, IR[0]), conv(dry, IR[1])]) * wet * 1.15; print(name, len(notes), 'nốt', flush=True)
    return lay
def write(path, x): a = (np.clip(x.T, -1, 1) * 32767).astype('<i2'); w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes()); w.close()
PROG = {'pizz': 45, 'harp': 46, 'accordion': 21, 'lead1': 21, 'spiccato': 48, 'cello': 42, 'fiddle': 40, 'viola': 41, 'horn': 60, 'trumpet': 56, 'trombone': 57, 'timpani': 47, 'taiko': 116,
        'guitar': 24, 'bass': 32, 'whistle': 78, 'squeeze': 21, 'violin': 40, 'strings': 48, 'lilt': 45, 'uke': 24, 'kalimba': 108, 'tranh': 107, 'sao': 73}
DRUM = {'snare': 38, 'crash': 49, 'shaker': 70, 'kick': 36}; SIG = [6, 3, -1, 1] # tử số, mẫu số (mũ của 2), số dấu hóa, thứ hay trưởng
def write_midi(path):
    """File nốt cho MuseScore: mỗi nhạc cụ một bè, tên và tiếng General MIDI có sẵn."""
    T = 480; e8 = T // 2; prog = PROG; title = {'lead1': 'accordion solo'}
    def vlq(n):
        b = [n & 127]; n >>= 7
        while n: b.append(128 | (n & 127)); n >>= 7
        return bytes(b[::-1])
    def pack(ev):
        ev.sort(key=lambda e: (e[0], e[1])); t = 0; d = b''
        for at, _, raw in ev: d += vlq(at - t) + raw; t = at
        d += b'\x00\xff\x2f\x00'; return b'MTrk' + struct.pack('>I', len(d)) + d
    us = int(BAR / 3 * 1e6); trk = [pack([(0, 0, b'\xff\x03' + vlq(16) + b'Loan Bien Theme '), (0, 0, b'\xff\x51\x03' + struct.pack('>I', us)[1:]), (0, 0, b'\xff\x58\x04' + bytes([SIG[0], SIG[1], 0x24, 8])), (0, 0, b'\xff\x59\x02' + bytes([SIG[2] & 255, SIG[3]]))])]; ch = 0
    for name, notes in parts.items():
        drum = name in DRUM; c = 9 if drum else ch; nm = title.get(name, name).encode(); ev = [(0, 0, b'\xff\x03' + vlq(len(nm)) + nm)]
        if not drum: ev.append((0, 1, bytes([0xC0 | c, prog[name]]))); ch += 1; ch += ch == 9
        for at, ln, m, v in notes: k = DRUM.get(name, m); a = round(at * e8); b = max(a + 20, round((at + ln * .96) * e8)); ev += [(a, 3, bytes([0x90 | c, k, int(30 + 90 * min(1, v))])), (b, 2, bytes([0x80 | c, k, 0]))]
        trk.append(pack(ev))
    open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 1, len(trk), T) + b''.join(trk))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); write_midi(f'{out}/loan_bien_theme.mid'); lay = render(); mix = lay[1] + lay[2] + lay[3]; k = 1 / np.percentile(np.abs(mix), 99.7); soft = lambda x: np.tanh(x * k * .95)
    end = np.clip((N / SR - np.arange(N) / SR) / 1.2, 0, 1); write(f'{out}/loan_bien_demo.wav', soft(mix) * .92 * end)
    for i, nm in ((1, 'phase1_do_xet'), (2, 'phase2_giao_tranh'), (3, 'phase3_quyet_dau')): write(f'{out}/{nm}.wav', soft(lay[i]) * .92 * end)
    for f in os.listdir(out):
        if f.endswith('.wav'): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{out}/{f}', '-c:a', 'libmp3lame', '-b:a', '192k', f'{out}/{f[:-4]}.mp3'])
    for i, a, b in (('mở đầu', 0, 15), ('giữa', 15, 30), ('cao trào', 30, 58)): s = (soft(mix) * .92)[:, int(a * SR):int(b * SR)]; print(i, 'RMS', round(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), 1), 'dB, đỉnh', round(float(np.abs(s).max()), 2))
