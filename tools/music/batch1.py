import sys, random
sys.path.insert(0, '/home/claude/music2')
from score import *
OUT = sys.argv[1]
random.seed(7)
D4, D3, D2 = 62, 50, 38

def stretch(mel, k): return [(d, b * k) for d, b in mel]

# ---------------------------------------------------------------- Title
def title():
    s = Song(84, 32)
    pad = s.part('pad', 89, vol=80, rev=90, cho=40)
    strg = s.part('strings', 49, vol=95, rev=80)
    harp = s.part('harp', 46, vol=78, pan=40, rev=80)
    choir = s.part('choir', 52, vol=80, rev=100)
    horn = s.part('horn', 60, vol=110, pan=70, rev=70)
    brass = s.part('brass', 61, vol=95, rev=70)
    cel = s.part('celesta', 8, vol=80, pan=90, rev=100)
    timp = s.part('timpani', 47, vol=105, rev=60)
    bass = s.part('bass', 48, vol=85, rev=50)
    dr = s.part('drums', 0, vol=90, rev=60, drums=True)
    sc = MINOR
    intro = [0, 5, 2, 6]   # Dm Bb F C
    for i in range(8):
        b = i * 4; c = intro[i // 2]
        s.chord(pad, b, 4, triad(c, D3, sc), 70)
        if i >= 2: s.chord(strg, b, 4, triad(c, D3, sc), 60 + i * 4)
        s.n(bass, b, 4, pitch(c, D2, sc), 70)
        tri = triad(c, D4, sc, (7,))
        for k in range(8): s.n(harp, b + k * 0.5, 1.5, tri[[0, 1, 2, 3, 2, 1, 2, 1][k]], 55 + (k % 2) * 8)
        if i >= 4: s.chord(choir, b, 4, [pitch(c, D4, sc), pitch(c + 4, D4, sc)], 50 + (i - 4) * 8)
    for k in range(16): s.n(timp, 28 + k * 0.25, 0.25, D2, 30 + k * 5)   # Roll into the theme.
    s.n(dr, 31.5, 0.5, SPLASH, 50)
    # Theme in minor on horn.
    s.melody(horn, 32, THEME, D4, HARM, vel=92)
    for i, c in enumerate(THEME_CHORDS):
        b = 32 + i * 4
        s.chord(strg, b, 4, triad(c, D3, HARM), 72)
        s.chord(pad, b, 4, triad(c, D3, HARM), 60)
        s.n(bass, b, 4, pitch(c, D2, HARM), 80)
        s.n(timp, b, 1, pitch(c, D2, HARM), 70)
        tri = triad(c, D4, HARM, (7,))
        for k in range(8): s.n(harp, b + k * 0.5, 1.2, tri[[0, 1, 2, 3, 2, 1, 2, 1][k]], 50)
    # Theme in major, big: brass, strings up an octave, choir.
    s.n(dr, 64, 3, CRASH, 90)
    s.melody(brass, 64, THEME, D4, MAJOR, vel=100)
    s.melody(strg, 64, THEME, D4, MAJOR, octave=1, vel=78)
    for i, c in enumerate(THEME_CHORDS):
        b = 64 + i * 4
        s.chord(choir, b, 4, triad(c, D4 - 12, MAJOR), 75)
        s.chord(pad, b, 4, triad(c, D3, MAJOR), 64)
        s.n(bass, b, 4, pitch(c, D2, MAJOR), 90)
        s.n(timp, b, 1, pitch(c, D2, MAJOR), 95); s.n(timp, b + 2.5, 0.5, pitch(c, D2, MAJOR), 70)
        s.chord(horn, b, 3.8, [pitch(c + 2, D4 - 12, MAJOR), pitch(c + 4, D4 - 12, MAJOR)], 70)
    # Wind down, back to minor so it loops into the intro.
    for i, c in enumerate([0, 5, 2, 6, 0, 5, 6, 6]):
        b = 96 + i * 4
        s.chord(pad, b, 4, triad(c, D3, sc), 66 - i * 2)
        s.chord(strg, b, 4, triad(c, D3, sc), 58 - i * 3)
        s.n(bass, b, 4, pitch(c, D2, sc), 62)
        tri = triad(c, D4, sc, (7,))
        for k in range(8): s.n(harp, b + k * 0.5, 1.5, tri[[0, 1, 2, 3, 2, 1, 2, 1][k]], 50)
    s.melody(cel, 96, THEME[:7], D4 + 12, MINOR, vel=70)
    s.melody(cel, 112, THEME[14:21], D4 + 12, MINOR, vel=62)
    return s.render(f'{OUT}/title.mp3', room=0.28)

# ---------------------------------------------------------------- World 1
def world1():
    s = Song(112, 40)
    arp = s.part('arp', 81, vol=78, pan=50, rev=50, cho=30)
    pad = s.part('pad', 89, vol=75, rev=80, cho=50)
    bass = s.part('bass', 33, vol=105, rev=10)
    lead = s.part('lead', 81, vol=100, pan=64, rev=50, cho=20)
    bell = s.part('bell', 11, vol=78, pan=85, rev=70)
    brass = s.part('brass', 62, vol=88, pan=40, rev=50)
    strg = s.part('strings', 48, vol=80, rev=70)
    dr = s.part('drums', 0, vol=100, rev=30, drums=True)
    sc = MAJOR
    def arp_bar(b, c, vel=62, oct_=0):
        t = triad(c, D4 + oct_, sc, (7,))
        pat = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 1]
        for k in range(16): s.n(arp, b + k * 0.25, 0.22, t[pat[k]], vel + (12 if k % 4 == 0 else 0))
    def beat(b, full=True, fill=False):
        s.n(dr, b, .5, KICK, 105); s.n(dr, b + 2, .5, KICK, 100)
        if full: s.n(dr, b + 2.5, .5, KICK, 80)
        s.n(dr, b + 1, .5, SNARE, 95); s.n(dr, b + 3, .5, SNARE, 100)
        for k in range(8): s.n(dr, b + k * .5, .25, HAT, 60 + (k % 2 == 0) * 15)
        if fill:
            for k, t in enumerate([TOM_H, TOM_H, TOM_M, TOM_M, TOM_L, TOM_L]): s.n(dr, b + 2.5 + k * 0.25, .25, t, 90)
    def bass_bar(b, c, vel=95):
        r = pitch(c, D2, sc)
        for k, off in enumerate([0, 0, 12, 0, 0, 0, 12, 7]): s.n(bass, b + k * .5, .45, r + off, vel - (k % 2) * 10)
    prog = [0, 4, 5, 3]
    # Intro: arp and pad.
    for i in range(4):
        c = prog[i]; b = i * 4
        arp_bar(b, c, 50 + i * 5); s.chord(pad, b, 4, triad(c, D3, sc), 60)
    s.n(dr, 15, 1, OHAT, 60)
    # A: the groove, with a light bell counter-line.
    for i in range(8):
        c = prog[i % 4]; b = 16 + i * 4
        arp_bar(b, c); s.chord(pad, b, 4, triad(c, D3, sc), 60); bass_bar(b, c); beat(b, fill=(i == 7))
        s.n(bell, b, 1.5, pitch(c + 4, D4 + 12, sc), 60); s.n(bell, b + 2, 1.5, pitch(c + 2, D4 + 12, sc), 52)
    s.n(dr, 16, 2, CRASH, 90)
    # B: the DEFENDER theme on the lead.
    s.n(dr, 48, 2, CRASH, 95)
    s.melody(lead, 48, THEME, D4, sc, vel=100)
    for i, c in enumerate(THEME_CHORDS):
        b = 48 + i * 4
        arp_bar(b, c, 55); s.chord(pad, b, 4, triad(c, D3, sc), 62); bass_bar(b, c); beat(b, fill=(i == 7))
    # C: breakdown, strings and half-time drums.
    for i, c in enumerate([5, 3, 0, 4, 5, 3, 1, 4]):
        b = 80 + i * 4
        arp_bar(b, c, 48); s.chord(strg, b, 4, triad(c, D3, sc), 70); s.n(bass, b, 4, pitch(c, D2, sc), 85)
        s.n(dr, b, .5, KICK, 95); s.n(dr, b + 2, .5, SNARE, 85)
        for k in range(4): s.n(dr, b + k, .25, HAT, 55)
        if i == 7:
            for k in range(8): s.n(dr, b + k * .5, .25, SNARE, 50 + k * 8)
    s.melody(bell, 80, THEME[:10], D4 + 12, sc, vel=66)
    # D: the theme again, bigger, with brass.
    s.n(dr, 112, 2, CRASH, 110)
    s.melody(lead, 112, THEME, D4, sc, vel=104)
    s.melody(brass, 112, THEME, D4 - 12, sc, vel=82)
    for i, c in enumerate(THEME_CHORDS):
        b = 112 + i * 4
        arp_bar(b, c, 58, 12 if i % 2 else 0); s.chord(strg, b, 4, triad(c, D3, sc), 75); bass_bar(b, c, 100); beat(b, fill=(i == 7))
    # Outro: back to the arp so it loops.
    for i in range(4):
        c = prog[i]; b = 144 + i * 4
        arp_bar(b, c, 60 - i * 3); s.chord(pad, b, 4, triad(c, D3, sc), 60)
        s.n(dr, b, .5, KICK, 80); s.n(dr, b + 2, .5, KICK, 70)
    return s.render(f'{OUT}/world1.mp3', room=0.16)

# ---------------------------------------------------------------- Boss: the Storm
def boss_storm():
    s = Song(138, 40)
    sb = s.part('synthbass', 38, vol=105, rev=10)
    gtr = s.part('guitar', 30, vol=82, pan=35, rev=20)
    gtr2 = s.part('guitar2', 30, vol=78, pan=93, rev=20)
    stac = s.part('strings', 48, vol=85, rev=40)
    brass = s.part('brass', 61, vol=105, rev=50)
    choir = s.part('choir', 52, vol=90, rev=80)
    timp = s.part('timpani', 47, vol=110, rev=40)
    hit = s.part('hits', 55, vol=90, rev=60)   # Orchestra hit.
    dr = s.part('drums', 0, vol=105, rev=25, drums=True)
    sc = HARM
    def drive(b, c, vel=100, gtr_on=True):
        r = pitch(c, D2, sc)
        for k in range(16): s.n(sb, b + k * .25, .22, r + (12 if k in (6, 14) else 0), vel - (k % 2) * 15)
        if gtr_on:
            for k in range(8):
                for g, pan_off in ((gtr, 0), (gtr2, 0)):
                    s.chord(g, b + k * .5, .4, [r + 12, r + 19, r + 24], 80 + (k % 2 == 0) * 15)
        st = triad(c, D4, sc)
        for k in range(8): s.n(stac, b + k * .5, .2, st[k % 3] + (12 if k >= 4 else 0), 75)
    def beat(b, fill=False, big=False):
        for k in (0, .75, 1.5, 2, 2.75, 3.5): s.n(dr, b + k, .25, KICK, 110)
        s.n(dr, b + 1, .5, SNARE, 110); s.n(dr, b + 3, .5, SNARE, 115)
        for k in range(8): s.n(dr, b + k * .5, .25, RIDE if big else HAT, 70)
        if fill:
            for k, t in enumerate([SNARE, SNARE, TOM_H, TOM_H, TOM_M, TOM_M, TOM_L, TOM_L]): s.n(dr, b + 2 + k * .25, .25, t, 100 + k)
    prog = [0, 5, 6, 0]   # Dm Bb C Dm
    # Intro: timpani and strings build (4 bars).
    for i in range(4):
        b = i * 4; c = prog[i]
        st = triad(c, D4, sc)
        for k in range(8): s.n(stac, b + k * .5, .2, st[k % 3], 60 + i * 8)
        s.n(timp, b, 1, pitch(c, D2, sc), 90)
        for k in range(4): s.n(timp, b + 3 + k * .25, .25, D2, 60 + k * 10)
    for k in range(4): s.chord(hit, 12 + k, .5, triad(prog[3], D3, sc), 90)
    # Drive (8 bars).
    for i in range(8):
        b = 16 + i * 4; c = prog[i % 4]
        drive(b, c); beat(b, fill=(i == 7))
        if i % 4 == 0: s.n(dr, b, 2, CRASH, 110)
        s.chord(brass, b, .5, triad(c, D3, sc), 100); s.chord(brass, b + 1.5, .5, triad(c, D3, sc), 90)
    # The theme, dark and broad: brass + choir at half speed (16 bars).
    big = stretch(THEME, 2)
    s.melody(brass, 48, big, D4, sc, vel=110)
    s.melody(choir, 48, big, D4 - 12, sc, vel=85)
    for i, c in enumerate(THEME_CHORDS):
        for half in range(2):
            b = 48 + i * 8 + half * 4
            drive(b, c, gtr_on=True); beat(b, fill=(half == 1 and i % 2 == 1), big=True)
            if half == 0: s.n(dr, b, 2, CRASH, 105); s.n(timp, b, 1, pitch(c, D2, sc), 110)
    # Climax and turnaround (12 bars): stabs and rising.
    for i in range(12):
        b = 112 + i * 4; c = [0, 5, 6, 4][i % 4]
        drive(b, c, gtr_on=i < 10); beat(b, fill=(i in (3, 7, 11)))
        s.chord(hit, b, .5, triad(c, D3, sc), 95); s.chord(hit, b + 2.5, .5, triad(c, D3, sc), 85)
        s.chord(choir, b, 4, triad(c, D4 - 12, sc), 70 + i * 2)
        if i % 4 == 0: s.n(dr, b, 2, CRASH, 110)
    s.melody(brass, 128, THEME[14:], D4, sc, vel=108)
    return s.render(f'{OUT}/boss_storm.mp3', room=0.12, bright=1.0, start_beats=16)

if __name__ == '__main__':
    which = sys.argv[2:] or ['title', 'world1', 'boss']
    for w in which:
        t = {'title': title, 'world1': world1, 'boss': boss_storm}[w]()
        print(w, round(t, 1), 's')
