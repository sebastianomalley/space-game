# The World Pack soundtrack: a theme for each of Worlds 7-12 and a track for
# each of their bosses. Run:  python3 songs.py OUTDIR [name ...]
import sys, subprocess, os
from synth import *

CH = {'': (0, 4, 7), 'm': (0, 3, 7), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), 'm9': (0, 3, 7, 10, 14), '9': (0, 4, 7, 14)}
def chord(s):                                   # 'F#m7' -> root 0-11 and notes
    k = 2 if len(s) > 1 and s[1] in '#b' else 1; return midi(s[:k] + '0') % 12, CH[s[k:]]
def tune(s): return [[(None if p.split(':')[0] == 'r' else midi(p.split(':')[0]), float(p.split(':')[1])) for p in b.split()] for b in s.split('|')]
def voice(root, iv, lo): return sorted((root + i - lo) % 12 + lo for i in iv)
def low(root, lo=28): return (root - lo) % 12 + lo

def play(s, bus, fn, mel, bar, gain, bright=1.0, up=0, pan=0.0, hold=0.94):
    for i, notes in enumerate(mel):
        b = (bar + i) * 4
        for m, d in notes:
            if m is not None: s.add(bus, fn(m + up, round(d * hold * s.beat, 4), bright), b, gain, pan)
            b += d

BASS = {'eighth': [(i * 0.5, 0.46, 12 if i % 4 == 3 else 0) for i in range(8)], 'pulse': [(i * 0.25, 0.22, 12 if i % 4 == 2 else 0) for i in range(16)],
        'gallop': [(b + o, d, u) for b in range(4) for o, d, u in ((0, .44, 0), (.5, .22, 0), (.75, .22, 12))], 'slow': [(0, 2.4, 0), (2.5, .45, 0), (3, .9, 7)],
        'drag': [(0, .7, 0), (.75, .7, 0), (1.5, .45, 12), (2, .7, 0), (2.75, .7, 0), (3.5, .45, 7)]}
ARP = {'up': [0, 1, 2, 3, 2, 1, 2, 3], 'signal': [0, 2, 3, 0, 2, 3, 0, 2], 'fall': [3, 2, 1, 0, 3, 2, 1, 2], 'desert': [0, 2, 1, 2, 3, 2, 1, 0]}
def drums(s, bar, style, full, fill):
    b = bar * 4
    if style == 'half': ks, sn = (0, 2.75) if full else (0,), (2,)
    elif style == 'tribal': ks, sn = (0, 1.5, 2, 3.5) if full else (0, 2), (1, 3) if full else ()
    elif style == 'air': ks, sn = (0, 2, 2.5) if full else (0, 2), (1, 3) if full else ()
    else: ks, sn = (0, 1, 2, 3), (1, 3) if full else ()
    for k in ks: s.kick(b + k, 46 if style != 'half' else 42, 0.95)
    for k in sn: s.add('snare', snare(190), b + k, 0.62)
    for i in range(8 if style in ('half', 'air') else 16):
        st = 0.5 if style in ('half', 'air') else 0.25; off = (i * st) % 1
        s.add('hats', hat(14 if off == 0.5 and full else 45), b + i * st, 0.30 if off == 0.5 else 0.14 if off == 0 else 0.10, 0.25 if i % 2 else -0.25)
    if style == 'tribal':
        for k, p in ((0.5, 96), (0.75, 96), (1.75, 130), (2.5, 82), (3, 110), (3.25, 110)): s.add('perc', tom(p), b + k, 0.5 if full else 0.34, (p - 100) / 60)
    if style == 'metal':
        for k, p in ((1.5, 420), (2.75, 560), (3.5, 420)): s.add('perc', clank(p), b + k, 0.26 if full else 0.16, 0.5 if p > 500 else -0.5)
    if style == 'pick':
        for k in (0.75, 1.5, 2.75, 3.25): s.add('perc', clank(760), b + k, 0.17, 0.4)
        if full: s.add('perc', clank(240), b + 3, 0.34, -0.3)
    if fill:
        for i, p in enumerate((150, 150, 125, 125, 100, 100, 80, 80)): s.add('perc', tom(p), b + 2 + i * 0.25, 0.45 + i * 0.05, (4 - i) / 6)

MIX = {'drums': (.72, .02, 0), 'snare': (.95, .22, 0), 'hats': (1.0, .05, 0), 'perc': (.85, .2, 0), 'bass': (.34, .02, 0), 'pad': (.27, .35, 0), 'arp': (.46, .25, .42), 'lead': (.66, .25, .28), 'bell': (.5, .45, .38), 'choir': (.6, .6, .2), 'fx': (.5, .4, 0)}

# bpm, 8 chords, bass, arp, drums, voice for the tune, tune A, tune B
W = {
 'world7': (108, 'D9 D9 E E Bm9 Bm7 Gmaj7 A', 'slow', 'up', 'air', 'bell',
  'A4:2 F#4:1 E4:1|D4:3 r:1|B4:2 G#4:1 F#4:1|E4:3 r:1|D5:2 C#5:1 B4:1|F#4:3 A4:1|B4:2 D5:1 B4:1|A4:4', 'F#5:3 E5:1|A4:4|G#4:1.5 B4:1.5 E5:1|B4:4|D5:3 C#5:1|B4:2 F#4:2|G4:1.5 B4:1.5 D5:1|C#5:4'),
 'world8': (120, 'Cm Cm7 Ab Bb Cm Cm7 Fm G', 'pulse', 'fall', 'metal', 'lead',
  'C4:.5 C4:.5 Eb4:1 G4:1.5 F4:.5|Eb4:1 D4:1 C4:2|Ab4:1.5 G4:.5 Eb4:2|F4:1 D4:1 Bb3:2|C4:.5 C4:.5 Eb4:1 G4:1.5 Bb4:.5|C5:1 Bb4:1 G4:2|Ab4:1 G4:1 F4:1 C4:1|D4:1 G4:3', 'G4:2 C5:2|Eb5:1.5 D5:.5 C5:2|C5:2 Ab4:2|D5:1 C5:1 Bb4:2|Eb5:2 D5:1 C5:1|G4:4|F4:1 Ab4:1 C5:1 D5:1|B4:4'),
 'world9': (100, 'Em9 Em Cmaj7 Cmaj7 Am9 Am F B', 'slow', 'fall', 'half', 'choir',
  'B4:3 A4:1|G4:2 E4:2|E4:3 G4:1|B4:4|C5:3 B4:1|A4:2 E4:2|F4:2 A4:2|D#4:4', 'E5:3 D5:1|B4:4|G4:2 B4:2|E5:4|C5:2 E5:2|D5:1 C5:1 A4:2|A4:1 C5:1 F5:2|D#5:2 B4:2'),
 'world10': (128, 'Fm Fm7 Db Eb Fm Fm7 Bbm C', 'gallop', 'up', 'pick', 'lead',
  'F4:.75 F4:.75 Ab4:.5 C5:1 Bb4:1|Ab4:1 F4:1 Eb4:1 F4:1|Db5:1.5 C5:.5 Ab4:2|Bb4:1 G4:1 Eb4:2|F4:.75 F4:.75 Ab4:.5 C5:1 Eb5:1|F5:2 Eb5:1 C5:1|Db5:1 Bb4:1 F4:2|G4:1 E4:1 C5:2', 'C5:2 F5:2|Eb5:1 C5:1 Ab4:2|F5:2 Db5:1 Ab4:1|G4:2 Bb4:2|Ab4:1.5 C5:1.5 F5:1|Eb5:2 C5:2|Db5:1 F5:1 Bb4:2|C5:1 E5:3'),
 'world11': (116, 'D Eb D Cm Gm Eb Cm D', 'drag', 'desert', 'tribal', 'lead',
  'D4:1 F#4:.5 G4:.5 A4:2|Bb4:1 A4:.5 G4:.5 Eb4:2|F#4:1 G4:.5 A4:.5 D5:2|C5:1 Bb4:.5 C5:.5 G4:2|Bb4:1.5 A4:.5 G4:2|Eb5:1 D5:.5 C5:.5 Bb4:2|C5:1 Bb4:.5 G4:.5 Eb4:2|F#4:1 A4:1 D4:2', 'A4:2 D5:2|Eb5:1.5 D5:.5 Bb4:2|A4:1 F#4:1 D4:2|Eb4:1 G4:1 C5:2|D5:2 Bb4:1 G4:1|G4:2 Bb4:2|C5:1 Eb5:1 D5:1 C5:1|A4:4'),
 'world12': (126, 'A9 E F#m7 Dmaj7 A E Dmaj7 E', 'eighth', 'signal', 'four', 'lead',
  'A4:1 C#5:1 E5:2|B4:1 E5:1 G#4:2|A4:1 C#5:1 F#5:2|D5:1 F#5:1 A4:2|E5:1.5 C#5:1.5 A4:1|B4:1 G#4:1 E4:2|F#4:1 A4:1 D5:2|E5:2 B4:2', 'E5:3 C#5:1|B4:2 E5:2|F#5:3 E5:1|D5:2 A4:2|C#5:1 E5:1 A5:2|G#5:2 E5:2|F#5:1 E5:1 D5:1 F#5:1|E5:4'),
}
def world(name, out):
    bpm, ch, bs, ar, dr, who, A, B = W[name]; ch = [chord(x) for x in ch.split()]; A, B = tune(A), tune(B); s = Song(bpm, 64); V = {'lead': lead, 'bell': bell, 'choir': choir}[who]
    up = 12 if who == 'bell' else 0
    for bar in range(64):
        sec, i = divmod(bar, 8); root, iv = ch[i]; b = bar * 4; vo = voice(root, iv, 55)
        quiet = sec == 4
        for j, m in enumerate(vo): s.add('pad', pad(m, round(4 * s.beat, 4), 1.35 if sec in (2, 3, 6, 7) else 0.9), b, 1.0, 0)
        four = (vo + [v + 12 for v in vo])[:4]; pat = ARP[ar]
        if sec not in (4,) or i >= 4:
            for k in range(16 if dr != 'half' else 8):
                st = 0.25 if dr != 'half' else 0.5; m = four[pat[k % 8]] + (12 if k >= 8 and k % 8 < 4 else 0)
                s.add('arp', pluck(m, round(st * s.beat * 1.4, 4), 0.8 + 0.5 * (sec % 4) / 3 + (0.3 if k % 4 == 0 else 0)), b + k * st, 0.9 if k % 4 == 0 else 0.6, 0.45 if k % 2 else -0.45)
        if sec and not quiet:
            for at, d, u in BASS[bs]: s.add('bass', bass(low(root) + u, round(d * s.beat, 4), 1.0 if sec in (1, 5) else 1.7), b + at)
            drums(s, bar, dr, sec in (2, 3, 6, 7), i == 7 and sec in (1, 3, 5))
        elif quiet or not sec: s.add('bass', bass(low(root), round(3.8 * s.beat, 4), 0.6), b, 0.9)
        if not sec and i >= 4:
            for k in range(8): s.add('hats', hat(45), b + k * 0.5, 0.2, 0.25 if k % 2 else -0.25)
            s.kick(b, 46, 0.7)
    play(s, who, V, A, 16, 1.0, 1.2, up); play(s, who, V, A, 24, 1.0, 1.4, up)
    play(s, 'bell', bell, [[(m, d) for m, d in n if d >= 1] and [(m, d) for m, d in n] for n in A], 24, 0.5, 0.8, 12 if who != 'bell' else 0, 0.3)
    play(s, 'bell' if who != 'choir' else 'choir', bell if who != 'choir' else choir, B, 32, 0.85, 0.7, 0)
    play(s, who, V, B, 48, 1.0, 1.4, up); play(s, who, V, A, 56, 1.0, 1.5, up); play(s, 'choir', choir, B, 48, 0.4, 1.0, 0 if who != 'choir' else -12, -0.3)
    for at in (2, 6): s.add('fx', riser(round(8 * s.beat, 4)), at * 32 - 8, 0.6)
    for at in (2, 4, 6): s.add('fx', hat(3), at * 32, 1.0)
    s.mix(MIX, out=out)

# bpm, 4 chords, bass, drums, riff (one bar of 16 steps, in scale notes over the root), tune (8 bars)
X = {
 'kite': (140, 'Bm G Em F#', 'pulse', 'four', 'F#5:.5 B4:.5 D5:.5 F#5:.5 E5:1 D5:1|D5:.5 B4:.5 G4:1 B4:2|G5:.5 E5:.5 B4:1 G4:1 E5:1|F#5:1 C#5:1 A#4:2|B5:1.5 F#5:.5 D5:2|D5:1 G5:1 B4:2|E5:.5 G5:.5 B5:1 G5:2|A#5:1 F#5:3'),
 'dockmaster': (144, 'Cm Ab Fm G', 'gallop', 'metal', 'C5:.5 C5:.5 r:.5 C5:.5 Eb5:1 D5:1|C5:.5 Ab4:.5 Eb5:1 C5:2|F5:.5 F5:.5 r:.5 F5:.5 Ab5:1 G5:1|G5:1 D5:1 B4:2|G5:1.5 Eb5:.5 C5:2|Ab5:1 G5:.5 Eb5:.5 C5:2|F5:1 C5:1 Ab4:1 C5:1|D5:1 B4:1 G5:2'),
 'undertaker': (136, 'Em C Am B', 'gallop', 'four', 'E5:2 B4:1 G4:1|C5:2 G4:2|A4:1 C5:1 E5:2|D#5:2 B4:2|G5:1.5 F#5:.5 E5:2|E5:1 G5:1 C5:2|A5:2 E5:1 C5:1|B4:1 D#5:1 F#5:2'),
 'borer': (150, 'Fm Db Bbm C', 'gallop', 'pick', 'F5:.5 r:.5 F5:.5 Ab5:.5 G5:.5 F5:.5 C5:1|Db5:.5 r:.5 Db5:.5 F5:.5 Ab5:2|Bb4:.5 r:.5 Bb4:.5 Db5:.5 F5:2|E5:1 G5:1 C5:2|C6:1 Ab5:1 F5:2|Ab5:1 F5:1 Db5:2|F5:.5 Db5:.5 Bb4:1 Db5:2|G5:1 E5:1 C5:2'),
 'walker': (146, 'D Eb Cm D', 'pulse', 'tribal', 'D5:.5 Eb5:.5 F#5:1 D5:.5 C5:.5 A4:1|Bb4:.5 Eb5:.5 G5:1 Eb5:2|C5:.5 D5:.5 Eb5:1 C5:1 G4:1|A4:1 F#4:1 D5:2|A5:1.5 G5:.5 F#5:1 D5:1|G5:1 Eb5:1 Bb4:2|Eb5:.5 D5:.5 C5:1 G5:2|F#5:2 D5:2'),
 'conductor': (152, 'F#m D Bm C#', 'pulse', 'four', 'F#5:1 A5:1 C#5:2|D5:1 F#5:1 A4:2|B4:1 D5:1 F#5:2|E#5:1 C#5:1 G#4:2|C#6:1.5 A5:.5 F#5:2|A5:1 F#5:1 D5:2|F#5:.5 D5:.5 B4:1 F#5:1 D5:1|G#5:1 E#5:1 C#5:2'),
}
def boss(name, out):
    bpm, ch, bs, dr, A = X[name]; ch = [chord(x) for x in ch.split()]; A = tune(A); s = Song(bpm, 36)
    for bar in range(36):
        root, iv = ch[bar % 4]; b = bar * 4; vo = voice(root, iv, 53); full = 4 <= bar < 20 or bar >= 24
        for m in vo: s.add('pad', pad(m, round(4 * s.beat, 4), 1.5), b)
        for at, d, u in BASS[bs]: s.add('bass', bass(low(root) + u, round(d * s.beat, 4), 2.2 if full else 1.1), b + at)
        if 20 <= bar < 24:
            for k in (0, 1.5, 3): s.kick(b + k, 44); s.add('perc', tom(80), b + k + 0.5, 0.6)
            if bar >= 22:
                for k in range(16): s.add('snare', snare(200), b + k * 0.25, 0.12 + 0.35 * (k + 16 * (bar - 22)) / 32)
        else: drums(s, bar, dr, full, bar in (3, 11, 19, 35))
        if full:                                # Low brassy stabs answer the tune.
            for at, d in ((0, .4), (.75, .3), (1.5, .4), (2.5, .4), (3.25, .3)):
                for m in vo[:3]: s.add('stab', lead(m - 0, round(d * s.beat, 4), 0.9), b + at, 0.5)
        four = (vo + [v + 12 for v in vo])[:4]
        for k in range(16): s.add('arp', pluck(four[ARP['up'][k % 8]] + 12, round(s.beat * .35, 4), 1.1), b + k * .25, 0.8 if k % 4 == 0 else 0.45, 0.5 if k % 2 else -0.5)
    play(s, 'lead', lead, A, 4, 1.0, 1.5); play(s, 'lead', lead, A, 12, 1.0, 1.7); play(s, 'lead', lead, A, 24, 1.0, 1.7); play(s, 'bell', bell, A, 12, 0.6, 1.0, 12, 0.2); play(s, 'bell', bell, A, 24, 0.6, 1.0, 0, 0.2); play(s, 'lead', lead, A[4:], 32, 1.0, 1.7)
    s.add('fx', riser(round(8 * s.beat, 4)), 22 * 4, 0.8)
    for at in (4, 12, 24): s.add('fx', hat(3), at * 4, 1.1)
    s.mix({**MIX, 'stab': (.26, .2, 0), 'arp': (.3, .2, .35), 'lead': (.66, .2, .22), 'bass': (.36, .02, 0)}, verb=1.5, out=out)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or [*W, *X]:
        import synth; synth._cache.clear()
        wav = f'{out}/{name}.wav'; (world if name in W else boss)(name, wav); mp3 = f"{out}/{name if name in W else 'boss_' + name}.mp3"
        # Same loudness as the original soundtrack, no clipping, whole file loops.
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; lufs = float(r.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', f'volume={-10.7 - lufs}dB,alimiter=limit=0.89:attack=2:release=40:level=0', '-c:a', 'libmp3lame', '-b:a', '128k', mp3], check=True); os.remove(wav); print(name, round(lufs, 1), flush=True)
