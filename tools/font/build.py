# Builds Starhalt Sans (Regular and Bold) from the shapes in glyphs_caps.py
# plus the lowercase and extra symbols below.
# Run from this folder: python3 build.py   (needs shapely and fonttools)
# Output: ../../assets/fonts/StarhaltSans-Regular.ttf / -Bold.ttf (+ .woff2)
from shapely.geometry import box, Polygon
from shapely.ops import unary_union
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from shapely.geometry.polygon import orient
import glyphs_caps as gc
from glyphs_caps import rr, para

CAP, X, DESC = 700, 510, -210
OUT = '../../assets/fonts/'


def frame(x0, y0, x1, y1, corners='tl tr br bl', r=None):
    return gc.frame(x0, y0, x1, y1, corners, r)


def lower(ch, W):
    """Lowercase letters, drawn with the same strokes and corners as the capitals."""
    t, R = gc.T, gc.R * 0.78
    d = 1.32 * t
    m = X / 2
    G = None
    if ch == 'a':
        # Square right side with a short tail, so it never reads as an o.
        G = unary_union([frame(0, 0, W - t * 0.35, X, 'tl bl', R), box(W - t * 1.35, 0, W - t * 0.35, X),
                         rr(W - t * 1.35, 0, W, t, 20, 'tr')])
    elif ch == 'b':
        G = unary_union([box(0, 0, t, CAP), frame(0, 0, W, X, 'tr br', R)])
    elif ch == 'c':
        G = frame(0, 0, W, X, r=R).difference(box(W * 0.55, t, W + 5, X - t))
    elif ch == 'd':
        G = unary_union([box(W - t, 0, W, CAP), frame(0, 0, W, X, 'tl bl', R)])
    elif ch == 'e':
        G = frame(0, 0, W, X, r=R).difference(box(W * 0.55, t, W + 5, m - t * 0.45)).union(box(0, m - t * 0.45, W, m + t * 0.55))
    elif ch == 'f':
        G = unary_union([rr(W * 0.12, 0, W, CAP, R, 'tl').difference(box(W * 0.12 + t, -5, W + 5, CAP - t)),
                         box(0, X - t, W * 0.86, X)])
    elif ch == 'g':
        G = unary_union([frame(0, 0, W, X, 'tl bl', R), box(W - t, DESC + t, W, X),
                         rr(0, DESC, W, DESC + t * 2.2, R * 0.9, 'br bl').difference(box(-5, DESC + t, W - t, DESC + t * 3))])
    elif ch == 'h':
        G = unary_union([box(0, 0, t, CAP), frame(0, -R - 40, W, X, 'tl tr', R).intersection(box(0, 0, W, X))])
    elif ch == 'i':
        G = unary_union([box(0, 0, t, X), rr(0, X + t * 0.7, t, X + t * 1.7, 26)])
    elif ch == 'j':
        G = unary_union([rr(-W + t, DESC, t, X, R * 0.9, 'br').difference(box(-W - 5, DESC + t, 0, X + 5)).intersection(box(-W * 0.55, DESC, t, X)),
                         rr(0, X + t * 0.7, t, X + t * 1.7, 26)])
    elif ch == 'k':
        G = unary_union([box(0, 0, t, CAP), para((t * 0.5, m * 0.9 - t * 0.6), (t * 0.5 + d, m * 0.9 - t * 0.6), (W, X), (W - d, X)),
                         para((W * 0.38, m * 0.9 + t * 0.2), (W * 0.38 + d, m * 0.9 + t * 0.2), (W, 0), (W - d, 0))]).intersection(box(0, 0, W, CAP))
    elif ch == 'l':
        G = box(0, 0, t, CAP)
    elif ch == 'm':
        half = W / 2 + t / 2
        G = unary_union([box(0, 0, t, X), frame(0, -R - 40, half, X, 'tl tr', R * 0.8).intersection(box(0, 0, half, X)),
                         frame(half - t, -R - 40, W, X, 'tl tr', R * 0.8).intersection(box(half - t, 0, W, X))])
    elif ch == 'n':
        G = unary_union([box(0, 0, t, X), frame(0, -R - 40, W, X, 'tl tr', R).intersection(box(0, 0, W, X))])
    elif ch == 'o':
        G = frame(0, 0, W, X, r=R)
    elif ch == 'p':
        G = unary_union([box(0, DESC, t, X), frame(0, 0, W, X, 'tr br', R)])
    elif ch == 'q':
        G = unary_union([box(W - t, DESC, W, X), frame(0, 0, W, X, 'tl bl', R)])
    elif ch == 'r':
        G = unary_union([box(0, 0, t, X), frame(0, -R - 40, W, X, 'tl tr', R).intersection(box(0, X - R * 0.9, W, X))])
    elif ch == 's':
        G = unary_union([box(0, X - t, W, X), box(0, m - t / 2, t, X), box(0, m - t / 2, W, m + t / 2), box(W - t, 0, W, m + t / 2), box(0, 0, W, t)])
        G = G.intersection(rr(0, 0, W, X, R, 'tl br')).intersection(rr(0, 0, W, X, R * 0.5, 'tr bl'))
    elif ch == 't':
        G = unary_union([rr(W * 0.2, 0, W, X + t * 1.4, R, 'bl').difference(box(W * 0.2 + t, t, W + 5, X + t * 2)),
                         box(0, X - t, W * 0.86, X)])
    elif ch == 'u':
        G = unary_union([box(W - t, 0, W, X), frame(0, 0, W, X + R + 40, 'bl br', R).intersection(box(0, 0, W, X))])
    elif ch == 'v':
        G = unary_union([para((0, X), (d, X), (W / 2 + d / 2, 0), (W / 2 - d / 2, 0)), para((W - d, X), (W, X), (W / 2 + d / 2, 0), (W / 2 - d / 2, 0))])
    elif ch == 'w':
        G = unary_union([box(0, 0, t, X), box(W - t, 0, W, X), para((0, 0), (d, 0), (W / 2 + d / 2, X * 0.72), (W / 2 - d / 2, X * 0.72)),
                         para((W - d, 0), (W, 0), (W / 2 + d / 2, X * 0.72), (W / 2 - d / 2, X * 0.72))]).intersection(rr(0, 0, W, X, R * 0.8, 'bl br'))
    elif ch == 'x':
        G = unary_union([para((0, X), (d, X), (W, 0), (W - d, 0)), para((W - d, X), (W, X), (d, 0), (0, 0))])
    elif ch == 'y':
        G = unary_union([box(W - t, DESC + t, W, X), frame(0, 0, W, X + R + 40, 'bl br', R).intersection(box(0, 0, W, X)),
                         rr(0, DESC, W, DESC + t * 2.2, R * 0.9, 'br bl').difference(box(-5, DESC + t, W - t, DESC + t * 3))])
    elif ch == 'z':
        G = unary_union([box(0, X - t, W, X), box(0, 0, W, t), para((W - d, X - t), (W, X - t), (d, t), (0, t))])
    return G


def extra(ch, W):
    """Symbols the original draft didn't have."""
    t, H = gc.T, CAP
    if ch == ';':
        return unary_union([rr(0, H * 0.5, t, H * 0.5 + t, 26), rr(0, 0, t, t, 26), para((t * 0.2, 0), (t, 0), (t * 0.5, -t * 0.8), (-t * 0.2, -t * 0.8))])
    if ch == '=':
        return unary_union([box(0, H * 0.24, W, H * 0.24 + t * 0.85), box(0, H * 0.54, W, H * 0.54 + t * 0.85)])
    if ch == '*':
        s = t * 0.7
        return unary_union([box(W / 2 - s / 2, H * 0.4, W / 2 + s / 2, H), para((0, H * 0.82), (s, H * 0.9), (W, H * 0.58), (W - s, H * 0.5)),
                            para((W - s, H * 0.9), (W, H * 0.82), (s, H * 0.5), (0, H * 0.58))]).intersection(box(0, H * 0.4, W, H))
    if ch == '<':
        return unary_union([para((W, H * 0.8), (W, H * 0.8 - t * 1.2), (0, H * 0.45 - t * 0.6), (0, H * 0.45 + t * 0.6)),
                            para((W, H * 0.1), (W, H * 0.1 + t * 1.2), (0, H * 0.45 + t * 0.6), (0, H * 0.45 - t * 0.6))])
    if ch == '>':
        return unary_union([para((0, H * 0.8), (0, H * 0.8 - t * 1.2), (W, H * 0.45 - t * 0.6), (W, H * 0.45 + t * 0.6)),
                            para((0, H * 0.1), (0, H * 0.1 + t * 1.2), (W, H * 0.45 + t * 0.6), (W, H * 0.45 - t * 0.6))])
    if ch == '$':
        return unary_union([gc.glyph('S', H * 0.84, W).buffer(0).intersection(box(0, 0, W, H)), box(W / 2 - t * 0.4, -t * 0.6, W / 2 + t * 0.4, H * 0.84 + t * 0.6)])
    if ch == '×':
        s = t * 0.9
        return unary_union([para((0, H * 0.7), (s, H * 0.7), (W, H * 0.1), (W - s, H * 0.1)), para((W - s, H * 0.7), (W, H * 0.7), (s, H * 0.1), (0, H * 0.1))])
    if ch == '[':
        return unary_union([box(0, -60, t, H + 60), box(0, H + 60 - t, W, H + 60), box(0, -60, W, -60 + t)])
    if ch == ']':
        return unary_union([box(W - t, -60, W, H + 60), box(0, H + 60 - t, W, H + 60), box(0, -60, W, -60 + t)])
    if ch == '_':
        return box(0, -120, W, -120 + t * 0.8)
    if ch == '@':
        return unary_union([frame(0, -40, W, H, r=gc.R * 1.2).difference(box(W * 0.6, -45, W + 5, H * 0.3)),
                            frame(W * 0.27, H * 0.22, W * 0.73, H * 0.62, r=60).union(box(W * 0.73 - t, H * 0.3 - t, W, H * 0.62)).intersection(box(0, H * 0.22, W, H * 0.62))])
    return None


CAPW = dict(A=700, B=680, C=680, D=700, E=620, F=600, G=700, H=680, J=600, K=680, L=590, M=860, N=720, O=720, P=660, Q=720,
            R=680, S=660, T=660, U=690, V=760, W=900, X=720, Y=720, Z=660, **{'0': 620, '1': 340, '2': 600, '3': 600, '4': 620, '5': 600,
            '6': 610, '7': 590, '8': 620, '9': 610, '?': 560, '-': 400, '+': 520, '/': 420, '(': 230, ')': 230, '%': 640, '#': 620, '&': 700})
LOWW = dict(a=560, b=560, c=540, d=560, e=550, f=400, g=560, h=550, j=300, k=520, m=820, n=550, o=560, p=560, q=560, r=400,
            s=520, t=400, u=550, v=580, w=800, x=560, y=560, z=520)
EXW = {';': 0, '=': 500, '*': 460, '<': 480, '>': 480, '$': 600, '×': 480, '[': 260, ']': 260, '_': 560}
NAMES = {'.': 'period', ',': 'comma', '!': 'exclam', '?': 'question', ':': 'colon', '-': 'hyphen', "'": 'quotesingle', '"': 'quotedbl',
         '+': 'plus', '/': 'slash', '(': 'parenleft', ')': 'parenright', '%': 'percent', '#': 'numbersign', '·': 'periodcentered', '&': 'ampersand',
         ';': 'semicolon', '=': 'equal', '*': 'asterisk', '<': 'less', '>': 'greater', '$': 'dollar', '×': 'multiply', '[': 'bracketleft',
         ']': 'bracketright', '_': 'underscore', '@': 'at'}
DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']


def gname(c):
    return DIGITS[int(c)] if c.isdigit() else NAMES.get(c, c)


def to_glyph(geom, dx):
    pen = TTGlyphPen(None)
    polys = [geom] if isinstance(geom, Polygon) else list(getattr(geom, 'geoms', []))
    for p in polys:
        if not isinstance(p, Polygon) or p.is_empty:
            continue
        p = orient(p.simplify(0.6), sign=-1.0)
        for ring in [p.exterior] + list(p.interiors):
            pts = [(round(x + dx), round(y)) for x, y in list(ring.coords)[:-1]]
            pts = [pt for i, pt in enumerate(pts) if pt != pts[i - 1]]
            if len(pts) < 3:
                continue
            pen.moveTo(pts[0])
            for pt in pts[1:]:
                pen.lineTo(pt)
            pen.closePath()
    return pen.glyph()


def build(style, stroke, radius, sb, track):
    gc.T, gc.R = stroke, radius
    t = stroke
    widths = dict(CAPW)
    widths.update({'I': t, '.': t, ',': t, '!': t, ':': t, "'": int(t * 0.8), '"': int(t * 2.4), '·': t})
    shapes, adv = {}, {}
    for c, w in widths.items():
        shapes[gname(c)] = gc.glyph(c, CAP, w); adv[gname(c)] = w
    for c, w in LOWW.items():
        w = {'i': t, 'l': t}.get(c, w)
        shapes[c] = lower(c, w); adv[c] = w
    for c in 'il':
        shapes[c] = lower(c, t); adv[c] = t
    for c, w in EXW.items():
        w = t if c == ';' else w
        shapes[gname(c)] = extra(c, w); adv[gname(c)] = w
    order = ['.notdef', 'space'] + list(shapes)
    glyphs = {'.notdef': to_glyph(box(0, 0, 400, 700).difference(box(60, 60, 340, 640)), sb), 'space': TTGlyphPen(None).glyph()}
    metrics = {'.notdef': (400 + 2 * sb, sb), 'space': (int(300 + t * 0.6), 0)}
    cmap = {32: 'space', 0xA0: 'space'}
    for n, g in shapes.items():
        glyphs[n] = to_glyph(g, sb)
        # j hangs left of its box, so give it a little less left room.
        metrics[n] = (int(adv[n] + 2 * sb + track), sb)
    for c in list(widths) + list(LOWW) + ['i', 'l'] + list(EXW):
        cmap[ord(c)] = gname(c)
    for src, dst in [('’', "'"), ('‘', "'"), ('–', '-'), ('—', '-'), ('“', '"'), ('”', '"'), ('•', '·')]:
        cmap[ord(src)] = gname(dst)
    fam = 'Starhalt Sans'
    ps = 'StarhaltSans-' + style
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-240)
    fb.setupNameTable({'familyName': fam, 'styleName': style,
                       'copyright': '(c) 2026 A Digital Media Studio LLC. Original design. All rights reserved.',
                       'uniqueFontIdentifier': ps + ' 1.0', 'fullName': fam + ' ' + style, 'psName': ps, 'version': 'Version 1.000',
                       'manufacturer': 'A Digital Media Studio LLC', 'designer': 'A Digital Media Studio LLC'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-240, sTypoLineGap=0, usWinAscent=960, usWinDescent=260, sCapHeight=CAP, sxHeight=X,
                usWeightClass=700 if style == 'Bold' else 400, fsSelection=0x20 if style == 'Bold' else 0x40, fsType=0)
    if style == 'Bold':
        fb.font['head'].macStyle = 1
    fb.setupPost()
    path = OUT + ps + '.ttf'
    fb.save(path)
    f = TTFont(path); f.flavor = 'woff2'; f.save(OUT + ps + '.woff2')
    print('built', ps, len(order), 'glyphs')


build('Regular', stroke=100, radius=140, sb=58, track=0)
build('Bold', stroke=150, radius=165, sb=62, track=6)
