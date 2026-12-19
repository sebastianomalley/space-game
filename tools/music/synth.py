# A small synthesizer for STARHALT's World Pack music. Every sound is made
# here from scratch (no samples), so the music is the project's own.
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100
rng = np.random.default_rng(7)
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):                       # 'F#4' -> 66
    k = NAMES[n[0]] + n.count('#') - n[1:].count('b')
    return 12 * (int(n[-1]) + 1) + k
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def T(n): return np.arange(n, dtype=np.float32) / SR

_cache = {}
def cached(fn):
    def w(*a):
        k = (fn.__name__,) + a
        if k not in _cache: _cache[k] = fn(*a).astype(np.float32)
        return _cache[k]
    return w
def edges(x, a=0.004, r=0.03):
    na, nr = max(1, int(a * SR)), max(1, int(r * SR)); x[:na] *= np.linspace(0, 1, na, dtype=np.float32); x[-nr:] *= np.linspace(1, 0, nr, dtype=np.float32); return x
def stack(f, n, harm, amp, decay, phase=0.0):
    # Harmonics added one by one; the high ones die first, like a closing filter.
    t = T(n); out = np.zeros(n, np.float32)
    for h in range(1, harm + 1):
        if f * h > 15000: break
        a = amp(h)
        if a: out += a * np.sin(2 * np.pi * f * h * t + phase * h) * np.exp(-t * decay * (h - 1) ** 0.8)
    return out
saw = lambda h: 1 / h
sq = lambda h: (1 / h if h % 2 else 0)

@cached
def bass(m, d, bright):
    n = int(d * SR); t = T(n); f = hz(m)
    x = stack(f, n, 26, saw, 2.2 / bright) + stack(f * 1.004, n, 26, saw, 2.2 / bright, 1) * 0.7 + np.sin(2 * np.pi * f * t) * 0.9
    return edges(np.tanh(x * 0.9) * np.exp(-t * 1.1), 0.004, min(0.04, d / 4))
@cached
def pad(m, d, bright):
    n = int((d + 0.5) * SR); f = hz(m); out = np.zeros((n, 2), np.float32); t = T(n)
    for i, (c, p) in enumerate([(-9, .15), (-4, .8), (0, .5), (5, .25), (10, .9)]):
        x = np.zeros(n, np.float32); g = f * 2 ** (c / 1200)
        for h in range(1, 15):
            if g * h > 9000: break
            x += np.sin(2 * np.pi * g * h * t + i * h * 1.7) / h * np.exp(-h / (4.5 * bright)) 
        out[:, 0] += x * (1 - p); out[:, 1] += x * p
    e = np.minimum(1, t / 0.35) * np.minimum(1, (t[-1] - t) / 0.5); return out * e[:, None] * 0.5
@cached
def pluck(m, d, bright):
    n = int((d + 0.25) * SR); t = T(n); f = hz(m)
    return edges((stack(f, n, 18, saw, 5 / bright) * 0.6 + stack(f * 1.006, n, 18, sq, 5 / bright, 2) * 0.6) * np.exp(-t * 6.5), 0.002, 0.05)
@cached
def lead(m, d, bright):
    n = int((d + 0.12) * SR); t = T(n); f = hz(m); vib = 0.0035 * np.minimum(1, np.maximum(0, t - 0.22) / 0.3) * np.sin(2 * np.pi * 5.3 * t)
    out = np.zeros(n, np.float32)
    for c, g in ((-7, .7), (0, 1), (7, .7)):
        ph = 2 * np.pi * np.cumsum(f * 2 ** (c / 1200) * (1 + vib)) / SR
        for h in range(1, 17):
            if f * h > 11000: break
            out += g / h * np.sin(ph * h + c) * np.exp(-h / (7 * bright)) * (1 + 0.7 * np.exp(-t * 9) * (h > 3))
    return edges(out * (0.75 + 0.25 * np.exp(-t * 3)) * 0.55, 0.012, 0.12)
@cached
def bell(m, d, bright):
    n = int((d + 1.6) * SR); t = T(n); f = hz(m)
    return edges(np.sin(2 * np.pi * f * t + 2.2 * bright * np.exp(-t * 3.5) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t * 2.4) + 0.3 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 4), 0.002, 0.2)
@cached
def choir(m, d, bright):           # A soft airy voice for lonely places.
    n = int((d + 0.5) * SR); t = T(n); f = hz(m); ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * 4.6 * t))) / SR
    x = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph + 1) + 0.12 * np.sin(4 * ph)
    return edges(x * 0.5, 0.14, 0.5)
def noise(n): return rng.standard_normal(n).astype(np.float32)
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)
@cached
def kick(p):
    n = int(0.34 * SR); t = T(n); return edges(np.tanh(1.8 * np.sin(2 * np.pi * (p * t + 13 * (1 - np.exp(-t * 34)) * 0.35)) * np.exp(-t * 9)) + 0.25 * band(noise(n), 1500, 6000) * np.exp(-t * 260), 0.001, 0.03)
@cached
def snare(p):
    n = int(0.3 * SR); t = T(n); return edges(band(noise(n), 900, 8500) * (np.exp(-t * 15)) * 0.9 + np.sin(2 * np.pi * p * t) * np.exp(-t * 24) * 0.8, 0.001, 0.04)
@cached
def hat(d):
    n = int(0.22 * SR); t = T(n); return edges(band(noise(n), 6500, 14000) * np.exp(-t * d), 0.001, 0.02)
@cached
def tom(p):
    n = int(0.45 * SR); t = T(n); return edges(np.sin(2 * np.pi * (p * t + 1.6 * (1 - np.exp(-t * 18)))) * np.exp(-t * 8) + 0.15 * band(noise(n), 300, 2500) * np.exp(-t * 40), 0.001, 0.05)
@cached
def clank(p):                      # Struck metal.
    n = int(0.7 * SR); t = T(n); x = sum(np.sin(2 * np.pi * p * r * t + i) * np.exp(-t * (7 + 3 * i)) / (1 + i * 0.5) for i, r in enumerate((1, 1.51, 2.27, 2.91, 4.1, 5.43))); return edges((x * 0.5 + band(noise(n), 2500, 9000) * np.exp(-t * 60) * 0.5), 0.001, 0.1)
@cached
def riser(d):
    n = int(d * SR); t = T(n); x = noise(n); return edges(band(x, 1200, 9000) * (t / d) ** 2.4 * 0.5, 0.01, 0.02)

class Song:
    def __init__(s, bpm, bars):
        s.beat = 60 / bpm; s.bars = bars; s.n = int(round(bars * 4 * s.beat * SR)); s.bus = {}; s.kicks = []
    def add(s, bus, x, beat, gain=1.0, pan=0.0):
        # Anything that rings past the end wraps to the start: a clean loop.
        b = s.bus.setdefault(bus, np.zeros((s.n, 2), np.float32)); i = int(round(beat * s.beat * SR)) % s.n
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
        k = 0
        while k < len(x):
            m = min(len(x) - k, s.n - i); b[i:i + m] += x[k:k + m] * gain; k += m; i = 0
    def kick(s, beat, p=48, g=1.0): s.kicks.append(beat); s.add('drums', kick(p), beat, g)
    def mix(s, levels, lufs=-10.8, verb=2.2, out='x.wav'):
        duck = np.ones(s.n, np.float32); L = int(0.26 * SR); dip = 1 - 0.55 * np.exp(-T(L) * 11) * np.linspace(1, 0, L, dtype=np.float32) ** 0.4
        for b in s.kicks:
            i = int(round(b * s.beat * SR)) % s.n; m = min(L, s.n - i); duck[i:i + m] = np.minimum(duck[i:i + m], dip[:m])
        nv = int(verb * SR); t = T(nv); ir = np.stack([band(noise(nv), 220, 6500), band(noise(nv), 220, 6500)], 1) * np.exp(-t * 6.9 / verb)[:, None]; ir /= np.sqrt((ir ** 2).sum(0))
        dry = np.zeros((s.n, 2), np.float32); wet = dry.copy()
        for name, x in s.bus.items():
            g, rv, dl = levels[name]; x = x * g
            if name in ('pad', 'bass', 'arp', 'choir'): x = x * duck[:, None]
            if dl:                   # Dotted-eighth echoes, side to side.
                d = int(0.75 * s.beat * SR); y = x.copy()
                for i in range(1, 5): e = np.roll(x, d * i, 0) * dl ** i; y += e if i % 2 else e[:, ::-1]
                x = y
            dry += x; wet += x * rv
        w = np.stack([fftconvolve(np.concatenate([wet[-nv:, c], wet[:, c]]), ir[:, c])[nv:nv + s.n] for c in (0, 1)], 1)
        x = dry + w
        x = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), np.concatenate([x[-SR:], x]), axis=0)[SR:]
        # Brighter and clearer, so the tune carries on a phone's small speaker.
        pre = np.concatenate([x[-SR:], x]); x = x + 0.75 * sosfilt(butter(1, 1100, 'high', fs=SR, output='sos'), pre, axis=0)[SR:] + 0.9 * sosfilt(butter(1, 4200, 'high', fs=SR, output='sos'), pre, axis=0)[SR:]
        x /= np.sqrt((x ** 2).mean()); x = np.tanh(x * 0.36) / 0.9
        import soundfile as sf; sf.write(out, x.astype(np.float32), SR, subtype='FLOAT'); return x
