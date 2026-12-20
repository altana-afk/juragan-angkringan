"""Musik & SFX promo (disintesis, tanpa sampel luar selain jangkrik.mp3 dari game)."""
import numpy as np, wave, sys
SR = 48000; DUR = 34.5
N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

def put(sig, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(sig)); s = sig[: j - i] * g
    L[i:j] += s * (1 - max(0, pan)); R[i:j] += s * (1 + min(0, pan))

def env(n, a=0.004, d=1.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def bell(f, dur=1.4, d=0.45):
    n = int(dur * SR); t = np.arange(n) / SR
    # bilah gamelan: parsial tak harmonis
    s = np.sin(2*np.pi*f*t) + 0.45*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/0.15) + 0.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/0.06)
    return s * env(n, 0.002, d) * 0.22

def thump(dur=0.35):
    n = int(dur*SR); t = np.arange(n)/SR
    f = 120*np.exp(-t/0.05)+55
    return np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, 0.002, 0.12) * 0.55

def tak():
    n = int(0.08*SR); return rng.normal(0, 1, n) * env(n, 0.001, 0.015) * 0.18

def coin(t):
    for k, f in enumerate([1975, 2637]): put(bell(f, 0.5, 0.12)*0.8, t + k*0.07, 0.2)

def blip(t, f=880): put(bell(f, 0.4, 0.08)*0.9, t, -0.1)
def chime(t):
    for k, f in enumerate([784, 988, 1175, 1568]): put(bell(f, 1.2, 0.4)*0.7, t + k*0.06)
def boom(t, f0=70):
    n = int(0.9*SR); tt = np.arange(n)/SR
    put(np.sin(2*np.pi*f0*tt*(1-0.3*tt)) * env(n, 0.003, 0.35)*0.7, t)

# skala pelog-ish (D)
P = [293.7, 311.1, 349.2, 392.0, 440.0, 466.2, 523.3]
beat = 0.6
# bagian ramai 0–23.5: pola 8-an
pat = [0, 2, 3, 4, 3, 2, 4, 6, 4, 3, 2, 0, 2, 3, 2, 0]
t = 0.0; k = 0
while t < 23.4:
    if not (3.55 < t < 3.75 or 13.7 < t < 13.95):
        g = 0.55 if t < 3.6 else 0.8
        put(bell(P[pat[k % 16]] * (2 if k % 8 == 7 else 1)), t, 0.3*np.sin(k), g)
        if k % 2 == 0: put(thump(), t, 0, 0.8 if t > 3.6 else 0.5)
        else: put(tak(), t, -0.3)
        if k % 4 == 0: put(bell(P[pat[k % 16]]/2, 2.0, 0.9)*0.7, t)
    t += beat/2; k += 1
# Kardi 23.5–30.5: jarang, lambat
for i, (tt, n) in enumerate([(23.6, 4), (24.8, 3), (26.0, 2), (27.4, 3), (28.6, 0)]):
    put(bell(P[n], 3.0, 1.4)*0.9, tt, 0.2*(-1)**i); put(bell(P[n]/2, 3.0, 1.6)*0.6, tt)
# penutup
for tt, n in [(30.5, 0), (30.5, 3), (30.5, 6)]: put(bell(P[n], 4.0, 1.8)*0.8, tt)
put(thump(0.5), 30.5, 0, 1.0)

# SFX sesuai gambar
for tt in [0.35, 1.25, 2.3, 3.1]: coin(tt)
boom(3.6, 60)                         # ODGJ datang
for tt in np.arange(9.35, 12.7, 0.55): blip(tt, 880)  # ketukan irama
chime(12.8)
boom(13.8, 52)                        # ormas
for i, tt in enumerate(np.arange(18.6, 22.2, 0.6)): blip(tt, 660 + 40*i)
chime(22.3)
for tt in [31.0, 32.0]: coin(tt)

# jangkrik dari game sebagai latar
w = wave.open("audio/jangkrik.wav"); j = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
jj = np.tile(j, int(np.ceil(N/len(j))) + 1)[:N]
gain = np.full(N, 0.18); ts = np.arange(N)/SR
gain[(ts > 23.4)] = 0.45; gain[ts > 30.4] = 0.3
L += jj*gain; R += jj*gain
# fade
fo = int(1.2*SR); fade = np.linspace(1, 0, fo); L[-fo:] *= fade; R[-fo:] *= fade
m = max(np.abs(L).max(), np.abs(R).max()); L /= m/0.85; R /= m/0.85
out = (np.stack([L, R], 1) * 32767).astype(np.int16)
o = wave.open(sys.argv[1], "wb"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes(out.tobytes()); o.close()
print("ok")
