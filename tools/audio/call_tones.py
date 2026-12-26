"""Chuông gọi của Tụ Bàn, tự soạn và tổng hợp bằng công thức, không dùng mẫu âm thanh của ai. python tools/audio/call_tones.py (cần ffmpeg)"""
import os, subprocess, tempfile, wave
import numpy as np
R = 44100; OUT = 'web-preview/assets/platform/audio'
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def bell(f, dur=1.3, v=1.): # tiếng gõ gỗ ấm pha chút chuông gió
    t = np.arange(int(R * dur)) / R; return v * (np.sin(2 * np.pi * f * t) * np.exp(-t * 5.2) + .34 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 15) + .16 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 7) + .05 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 34)) * np.minimum(1, t / .003)
def song(notes, length):
    x = np.zeros(int(R * length))
    for at, n, v in notes: s = bell(hz(n), v=v); i = int(at * R); s = s[:len(x) - i]; x[i:i + len(s)] += s
    d = int(.19 * R); e = x.copy(); e[d:] += .22 * x[:-d]; e[2 * d:] += .08 * x[:-2 * d]; return e
def tone(f, dur, v): t = np.arange(int(R * dur)) / R; return v * (np.sin(2 * np.pi * f * t) + .18 * np.sin(2 * np.pi * f * 2 * t)) * np.minimum(1, np.minimum(t / .03, (dur - t) / .06))
def save(name, x, peak=.8):
    x = x / np.abs(x).max() * peak; f = tempfile.mktemp('.wav')
    with wave.open(f, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', f'{OUT}/{name}.m4a'], check=True); os.remove(f); print(name, round(len(x) / R, 2), 'giây', os.path.getsize(f'{OUT}/{name}.m4a') // 1024, 'KB')
b = .15
save('call_ring', song([(0, 74, .9), (b, 78, .8), (2 * b, 81, .85), (4 * b, 86, 1), (6 * b, 83, .75), (7 * b, 81, .8), (1.5, 76, .85), (1.5 + b, 79, .8), (1.5 + 2 * b, 83, .85), (1.5 + 4 * b, 88, 1), (1.5 + 6 * b, 86, .7), (1.5 + 7 * b, 81, .8)], 4.2))
save('call_wait', np.concatenate([tone(425, 1.0, .5), np.zeros(int(R * 2.6))]), .34)
save('call_on', song([(0, 79, .7), (.09, 86, .9)], .7), .5)
save('call_off', song([(0, 81, .8), (.11, 74, .8)], .7), .45)
