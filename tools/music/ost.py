"""The whole DEFENDER soundtrack. Every track is built on the same theme
(score.THEME), dressed for its world, and gets more intense world by world."""
import sys, random
sys.path.insert(0, '/home/claude/music2')
from score import *
import batch1

def stretch(mel, k): return [(d, b * k) for d, b in mel]
def syncopate(mel):
    """A rhythmic variation of the theme: push some long notes early."""
    out = []
    for d, b in mel:
        if b >= 2: out += [(d, b - 0.5), (d, 0.5)]
        elif b == 1 and random.random() < 0.3: out += [(d, 0.75), (d, 0.25)]
        else: out.append((d, b))
    return out

# Each world: tempo, key, scale, instruments, groove.
WORLDS = {
    1: dict(bpm=112, root=62, scale=MAJOR, prog=[0, 4, 5, 3], arp=81, lead=81, lead2=11, pad=89, bass=33, strings=48, brass=62,
            kit='pop', gtr=None, arpPat='up', drive=False, room=0.16),
    2: dict(bpm=120, root=64, scale=MINOR, prog=[0, 5, 2, 6], arp=None, lead=29, lead2=81, pad=49, bass=34, strings=48, brass=61,
            kit='rock', gtr=30, arpPat=None, drive=True, room=0.14),
    3: dict(bpm=124, root=60, scale=MINOR, prog=[0, 5, 3, 4], arp=45, lead=61, lead2=60, pad=52, bass=39, strings=48, brass=57,
            kit='epic', gtr=None, arpPat='ostinato', drive=False, room=0.22),
    4: dict(bpm=128, root=66, scale=MINOR, prog=[0, 5, 6, 4], arp=8, lead=14, lead2=11, pad=88, bass=38, strings=49, brass=62,
            kit='tight', gtr=None, arpPat='up16', drive=False, room=0.26),
    5: dict(bpm=132, root=59, scale=MINOR, prog=[0, 3, 5, 4], arp=84, lead=52, lead2=81, pad=95, bass=39, strings=49, brass=62,
            kit='electro', gtr=None, arpPat='pulse', drive=False, room=0.24),
    6: dict(bpm=136, root=62, scale=HARM, prog=[0, 5, 3, 4], arp=48, lead=61, lead2=52, pad=91, bass=38, strings=48, brass=57,
            kit='heavy', gtr=30, arpPat='ostinato', drive=True, room=0.18),
}

def drums(s, dr, kit, b, fill=False, half=False, crash=False):
    if crash: s.n(dr, b, 2, CRASH, 105)
    if half:
        s.n(dr, b, .5, KICK, 95); s.n(dr, b + 2, .5, SNARE, 85)
        for k in range(4): s.n(dr, b + k, .25, HAT, 55)
        return
    if kit in ('pop', 'tight'):
        kicks = [0, 2, 2.5]; hats = HAT if kit == 'pop' else RIDE
    elif kit == 'rock':
        kicks = [0, 1.5, 2, 2.5]; hats = HAT
    elif kit == 'epic':
        kicks = [0, 1.5, 2]; hats = None
        s.n(dr, b + 3.5, .25, TOM_L, 80); s.n(dr, b + 3.75, .25, TOM_L, 90)
    elif kit == 'electro':
        kicks = [0, 1, 2, 3]; hats = OHAT
    else:  # heavy
        kicks = [0, .5, 1.5, 2, 2.5, 3.5]; hats = RIDE
    for k in kicks: s.n(dr, b + k, .25, KICK, 108)
    s.n(dr, b + 1, .5, CLAP if kit == 'electro' else SNARE, 100); s.n(dr, b + 3, .5, CLAP if kit == 'electro' else SNARE, 105)
    if hats:
        offs = [k * .5 + (.5 if kit == 'electro' else 0) for k in range(8 if kit != 'electro' else 4)] if kit == 'electro' else [k * .5 for k in range(8)]
        if kit == 'electro': offs = [.5, 1.5, 2.5, 3.5]
        for k, o in enumerate(offs): s.n(dr, b + o, .25, hats, 60 + (k % 2 == 0) * 12)
    if fill:
        for k, t in enumerate([SNARE, TOM_H, TOM_H, TOM_M, TOM_M, TOM_L, TOM_L, SNARE]): s.n(dr, b + 2 + k * .25, .25, t, 90 + k * 3)

def arp_bar(s, part, pat, b, c, root, scale, vel=62, up=0):
    t = triad(c, root + up, scale, (7,))
    if pat == 'up':
        seq = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 1]; step = .25
    elif pat == 'up16':
        seq = [0, 1, 2, 3] * 4; step = .25
    elif pat == 'ostinato':
        seq = [0, 0, 1, 0, 2, 0, 1, 0]; step = .5
    else:  # pulse
        seq = [0, 2, 0, 3, 0, 2, 0, 1]; step = .5
    for k, i in enumerate(seq):
        s.n(part, b + k * step, step * 0.9, t[i] + (12 if pat == 'up16' and k >= 8 else 0), vel + (10 if k % 4 == 0 else 0))

def world_track(w, variant, out):
    cfg = WORLDS[w]; random.seed(w * 10 + variant)
    R, sc = cfg['root'], cfg['scale']
    s = Song(cfg['bpm'], 44)
    pad = s.part('pad', cfg['pad'], vol=72, rev=90, cho=40)
    bass = s.part('bass', cfg['bass'], vol=105, rev=10)
    lead = s.part('lead', cfg['lead'] if variant == 0 else cfg['lead2'], vol=104, rev=55, cho=20)
    lead2 = s.part('lead2', cfg['lead2'] if variant == 0 else cfg['lead'], vol=82, pan=85, rev=70)
    strg = s.part('strings', cfg['strings'], vol=80, rev=70)
    brass = s.part('brass', cfg['brass'], vol=88, pan=45, rev=55)
    arp = s.part('arp', cfg['arp'], vol=76, pan=40, rev=50, cho=30) if cfg['arp'] is not None else None
    gtr = s.part('gtr', cfg['gtr'], vol=78, pan=30, rev=20) if cfg['gtr'] else None
    gtr2 = s.part('gtr2', cfg['gtr'], vol=74, pan=98, rev=20) if cfg['gtr'] else None
    timp = s.part('timp', 47, vol=100, rev=50) if cfg['kit'] in ('epic', 'heavy') else None
    dr = s.part('drums', 0, vol=100, rev=30, drums=True)
    B3, B2 = R - 12, R - 24
    prog = cfg['prog'] if variant == 0 else cfg['prog'][2:] + cfg['prog'][:2]
    theme = THEME if variant == 0 else syncopate(THEME)

    def bed(b, c, arpvel=60, up=0, bassvel=95, chug=True):
        if arp: arp_bar(s, arp, cfg['arpPat'], b, c, R, sc, arpvel, up)
        s.chord(pad, b, 4, triad(c, B3, sc), 58)
        r = pitch(c, B2, sc)
        if cfg['drive']:
            for k in range(8): s.n(bass, b + k * .5, .45, r, bassvel - (k % 2) * 12)
        else:
            for k, off in enumerate([0, 0, 12, 0, 0, 0, 12, 7]): s.n(bass, b + k * .5, .45, r + off, bassvel - (k % 2) * 10)
        if gtr and chug:
            for k in range(8):
                for g in (gtr, gtr2): s.chord(g, b + k * .5, .4, [r + 12, r + 19, r + 24], 78 + (k % 2 == 0) * 14)
        if timp and (b // 4) % 2 == 0: s.n(timp, b, 1, r, 90)

    b = 0
    # Intro (4 bars): texture only, building.
    for i in range(4):
        c = prog[i % 4]
        if arp: arp_bar(s, arp, cfg['arpPat'], b, c, R, sc, 45 + i * 6)
        s.chord(pad, b, 4, triad(c, B3, sc), 55 + i * 3)
        s.chord(strg, b, 4, triad(c, B3, sc), 40 + i * 8)
        if i == 3:
            for k in range(8): s.n(dr, b + k * .5, .25, SNARE, 40 + k * 8)
        b += 4
    # A (8 bars): the groove, with a counter-line.
    for i in range(8):
        c = prog[i % 4]
        bed(b, c, chug=(i >= 4 or variant == 1)); drums(s, dr, cfg['kit'], b, fill=(i == 7), crash=(i == 0))
        s.n(lead2, b, 1.5, pitch(c + 4, R + 12, sc), 58); s.n(lead2, b + 2, 1.5, pitch(c + 2, R + 12, sc), 52)
        b += 4
    # B (8 bars): the DEFENDER theme.
    s.melody(lead, b, theme, R, sc, vel=100)
    for i, c in enumerate(THEME_CHORDS):
        bed(b, c); drums(s, dr, cfg['kit'], b, fill=(i == 7), crash=(i == 0))
        b += 4
    # C (8 bars): breakdown.
    brk = [5, 3, 0, 4, 5, 3, 1, 4]
    s.melody(lead2, b, THEME[:10], R + 12, sc, vel=66)
    for i, c in enumerate(brk):
        if arp: arp_bar(s, arp, cfg['arpPat'], b, c, R, sc, 46)
        s.chord(strg, b, 4, triad(c, B3, sc), 68); s.n(bass, b, 4, pitch(c, B2, sc), 80)
        drums(s, dr, cfg['kit'], b, half=True)
        if i == 7:
            for k in range(8): s.n(dr, b + k * .5, .25, SNARE, 50 + k * 8)
        b += 4
    # D (8 bars): the theme again, bigger (brass and strings join).
    s.melody(lead, b, theme, R, sc, vel=106)
    s.melody(brass, b, THEME, R - 12, sc, vel=84)
    s.melody(strg, b, THEME, R + 12, sc, vel=62)
    for i, c in enumerate(THEME_CHORDS):
        bed(b, c, 58, 12 if i % 2 else 0, 102); drums(s, dr, cfg['kit'], b, fill=(i == 7), crash=(i % 4 == 0))
        b += 4
    # Outro (8 bars): the groove settles back toward the intro, so it loops.
    for i in range(8):
        c = prog[i % 4]
        bed(b, c, 56 - i * 2, chug=i < 4)
        if i < 6: drums(s, dr, cfg['kit'], b, fill=(i == 5))
        else: s.n(dr, b, .5, KICK, 80)
        b += 4
    return s.render(out, room=cfg['room'])

BOSSES = {
    2: dict(name='comet', bpm=142, root=64, lead=61, choir=52, gtr=30, sb=38, extra=None),
    3: dict(name='twins', bpm=144, root=60, lead=61, choir=52, gtr=None, sb=39, extra=56),   # Trumpet duel.
    4: dict(name='ring', bpm=146, root=66, lead=57, choir=52, gtr=30, sb=38, extra=14),      # Tubular bells.
    5: dict(name='queen', bpm=150, root=59, lead=61, choir=53, gtr=30, sb=39, extra=84),
}

def boss_track(cfg, out, final=False):
    random.seed(len(cfg['name']) * 7)
    R = cfg['root']; sc = HARM; B2, B3 = R - 24, R - 12
    s = Song(cfg['bpm'], 40)
    sb = s.part('synthbass', cfg['sb'], vol=105, rev=10)
    gtr = s.part('guitar', cfg['gtr'] or 30, vol=82 if cfg['gtr'] else 0, pan=35, rev=20)
    gtr2 = s.part('guitar2', cfg['gtr'] or 30, vol=78 if cfg['gtr'] else 0, pan=93, rev=20)
    stac = s.part('strings', 48, vol=85, rev=40)
    brass = s.part('brass', cfg['lead'], vol=105, rev=50)
    choir = s.part('choir', cfg['choir'], vol=92, rev=80)
    timp = s.part('timpani', 47, vol=112, rev=40)
    hit = s.part('hits', 55, vol=88, rev=60)
    extra = s.part('extra', cfg['extra'] or 0, vol=85 if cfg['extra'] else 0, pan=80, rev=60)
    organ = s.part('organ', 19, vol=78 if final else 0, rev=90)   # Church organ, final boss only.
    dr = s.part('drums', 0, vol=106, rev=25, drums=True)
    prog = [0, 5, 6, 0] if not final else [0, 5, 3, 4]
    def drive(b, c, vel=100, chug=True):
        r = pitch(c, B2, sc)
        for k in range(16): s.n(sb, b + k * .25, .22, r + (12 if k in (6, 14) else 0), vel - (k % 2) * 15)
        if chug:
            for k in range(8):
                for g in (gtr, gtr2): s.chord(g, b + k * .5, .4, [r + 12, r + 19, r + 24], 80 + (k % 2 == 0) * 15)
        st = triad(c, R, sc)
        for k in range(8): s.n(stac, b + k * .5, .2, st[k % 3] + (12 if k >= 4 else 0), 76)
        if final: s.chord(organ, b, 4, triad(c, B3, sc), 70)
    def beat(b, fill=False, big=False):
        for k in ((0, .5, .75, 1.5, 2, 2.5, 2.75, 3.5) if final or cfg['bpm'] >= 146 else (0, .75, 1.5, 2, 2.75, 3.5)): s.n(dr, b + k, .25, KICK, 112)
        s.n(dr, b + 1, .5, SNARE, 112); s.n(dr, b + 3, .5, SNARE, 116)
        for k in range(8): s.n(dr, b + k * .5, .25, RIDE if big else HAT, 72)
        if fill:
            for k, t in enumerate([SNARE, SNARE, TOM_H, TOM_H, TOM_M, TOM_M, TOM_L, TOM_L]): s.n(dr, b + 2 + k * .25, .25, t, 100 + k)
    # Intro (4 bars).
    for i in range(4):
        b = i * 4; c = prog[i]; st = triad(c, R, sc)
        for k in range(8): s.n(stac, b + k * .5, .2, st[k % 3], 60 + i * 8)
        s.n(timp, b, 1, pitch(c, B2, sc), 95)
        for k in range(4): s.n(timp, b + 3 + k * .25, .25, B2, 60 + k * 10)
        if final: s.chord(organ, b, 4, triad(c, B3, sc), 60 + i * 8)
    for k in range(4): s.chord(hit, 12 + k, .5, triad(prog[3], B3, sc), 92)
    # Drive (8 bars), with the world's signature instrument answering.
    for i in range(8):
        b = 16 + i * 4; c = prog[i % 4]
        drive(b, c, chug=bool(cfg['gtr'])); beat(b, fill=(i == 7))
        if i % 4 == 0: s.n(dr, b, 2, CRASH, 112)
        s.chord(brass, b, .5, triad(c, B3, sc), 100); s.chord(brass, b + 1.5, .5, triad(c, B3, sc), 90)
        if cfg['extra']: s.melody(extra, b + 2, [(4, .5), (3, .5), (2, .5), (1, .5)], R, sc, shift=c, vel=80)
    # The theme, broad and menacing (16 bars).
    big = stretch(THEME, 2)
    s.melody(brass, 48, big, R, sc, vel=112)
    s.melody(choir, 48, big, R - 12, sc, vel=90)
    if cfg['extra'] and cfg['name'] == 'twins':
        s.melody(extra, 52, big[:-2], R + 7, sc, vel=78)   # The second twin answers, offset.
    for i, c in enumerate(THEME_CHORDS):
        for half in range(2):
            b = 48 + i * 8 + half * 4
            drive(b, c, chug=bool(cfg['gtr'])); beat(b, fill=(half == 1 and i % 2 == 1), big=True)
            if half == 0: s.n(dr, b, 2, CRASH, 108); s.n(timp, b, 1, pitch(c, B2, sc), 112)
    # Climax and turnaround (12 bars).
    for i in range(12):
        b = 112 + i * 4; c = [0, 5, 6, 4][i % 4]
        drive(b, c, chug=bool(cfg['gtr']) and i < 10); beat(b, fill=(i in (3, 7, 11)))
        s.chord(hit, b, .5, triad(c, B3, sc), 96); s.chord(hit, b + 2.5, .5, triad(c, B3, sc), 86)
        s.chord(choir, b, 4, triad(c, R - 12, sc), 72 + i * 2)
        if i % 4 == 0: s.n(dr, b, 2, CRASH, 112)
    s.melody(brass, 128, THEME[14:], R, sc, vel=110)
    if final: s.melody(organ, 128, THEME[14:], R, sc, vel=90)
    return s.render(out, room=0.14, bright=1.0)

def victory(out):
    """The ending: the theme as a full triumphant anthem, then a key change."""
    random.seed(99)
    R = 62; sc = MAJOR
    s = Song(100, 36)
    brass = s.part('brass', 61, vol=110, rev=70)
    horn = s.part('horn', 60, vol=100, pan=40, rev=70)
    tpt = s.part('trumpet', 56, vol=100, pan=85, rev=70)
    strg = s.part('strings', 48, vol=95, rev=80)
    choir = s.part('choir', 52, vol=90, rev=100)
    timp = s.part('timp', 47, vol=110, rev=60)
    bass = s.part('bass', 43, vol=100, rev=40)   # Contrabass.
    bell = s.part('bells', 14, vol=80, pan=90, rev=90)
    harp = s.part('harp', 46, vol=78, pan=30, rev=80)
    dr = s.part('drums', 0, vol=95, rev=60, drums=True)
    def bar(b, c, root, big=True):
        s.chord(strg, b, 4, triad(c, root - 12, sc), 78)
        s.n(bass, b, 4, pitch(c, root - 24, sc), 90)
        if big:
            s.chord(choir, b, 4, triad(c, root - 12, sc), 82)
            s.chord(horn, b, 3.8, [pitch(c + 2, root - 12, sc), pitch(c + 4, root - 12, sc)], 76)
        s.n(timp, b, 1, pitch(c, root - 24, sc), 100); s.n(timp, b + 2.5, .5, pitch(c, root - 24, sc), 75)
        s.n(dr, b + 1, .25, SNARE, 70); s.n(dr, b + 3, .25, SNARE, 80); s.n(dr, b + 3.5, .25, SNARE, 60)
        t = triad(c, root, sc, (7,))
        for k in range(8): s.n(harp, b + k * .5, 1, t[[0, 1, 2, 3, 2, 1, 2, 1][k]], 55)
    # Fanfare (4 bars): trumpets call the opening of the theme.
    fan = [(0, .5), (0, .5), (4, 1), (4, 1.5), (3, .25), (2, .25), (4, 4)]
    s.melody(tpt, 0, fan, R, sc, vel=110); s.melody(brass, 0, fan, R - 12, sc, vel=100)
    for k in range(16): s.n(timp, 4 + k * .25, .25, R - 24, 40 + k * 4)
    s.n(dr, 0, 3, CRASH, 110)
    for i, c in enumerate([0, 0, 3, 4]): s.chord(strg, i * 4, 4, triad(c, R - 12, sc), 70)
    # The theme, full (8 bars).
    s.n(dr, 16, 3, CRASH, 115)
    s.melody(brass, 16, THEME, R, sc, vel=112); s.melody(tpt, 16, THEME, R + 12, sc, vel=86)
    for i, c in enumerate(THEME_CHORDS): bar(16 + i * 4, c, R)
    # Key change up a step: the theme once more, bigger, with bells (8 bars).
    R2 = R + 2
    s.n(dr, 48, 3, CRASH, 120)
    s.melody(brass, 48, THEME, R2, sc, vel=118); s.melody(tpt, 48, THEME, R2 + 12, sc, vel=95)
    s.melody(bell, 48, THEME, R2 + 12, sc, vel=70)
    for i, c in enumerate(THEME_CHORDS): bar(48 + i * 4, c, R2)
    # Big held ending, then settling (16 bars), which loops back into the fanfare.
    s.n(dr, 80, 4, CRASH, 120)
    for k in range(32): s.n(timp, 80 + k * .25, .25, R2 - 24, 60 + (k % 4 == 0) * 40)
    for i, c in enumerate([0, 0, 3, 0, 5, 3, 4, 4, 0, 3, 0, 4, 0, 3, 4, 4]):
        b = 80 + i * 4; root = R2 if i < 4 else R
        s.chord(strg, b, 4, triad(c, root - 12, sc), 80 - i * 2)
        s.chord(choir, b, 4, triad(c, root - 12, sc), 80 - i * 3)
        s.n(bass, b, 4, pitch(c, root - 24, sc), 80)
        t = triad(c, root, sc, (7,))
        for k in range(8): s.n(harp, b + k * .5, 1, t[[0, 1, 2, 3, 2, 1, 2, 1][k]], 50)
    s.chord(brass, 80, 8, triad(0, R2 - 12, sc, (7,)), 105)
    s.melody(horn, 96, THEME[:7], R, sc, vel=80)
    s.melody(bell, 112, THEME[14:21], R + 12, sc, vel=64)
    return s.render(out, room=0.3)

if __name__ == '__main__':
    OUT = sys.argv[1]
    jobs = sys.argv[2:]
    for j in jobs:
        if j.startswith('w'):
            w, v = int(j[1]), 'ab'.index(j[2])
            t = world_track(w, v, f'{OUT}/world{w}{"ab"[v]}.mp3')
        elif j.startswith('b'):
            cfg = BOSSES[int(j[1])]; t = boss_track(cfg, f'{OUT}/boss_{cfg["name"]}.mp3')
        elif j == 'final':
            t = boss_track(dict(name='darkstar', bpm=152, root=62, lead=61, choir=52, gtr=30, sb=38, extra=None), f'{OUT}/boss_darkstar.mp3', final=True)
        elif j == 'victory':
            t = victory(f'{OUT}/victory.mp3')
        print(j, round(t, 1), 's', flush=True)
