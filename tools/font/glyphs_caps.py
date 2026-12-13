# Starhalt Sans: an original display font drawn from scratch for STARHALT.
# (c) 2026 A Digital Media Studio LLC. Every glyph is built from simple shapes
# in this file; no outside font was used or traced.
from shapely.geometry import box, Point, Polygon, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

T = 124          # stroke
R = 150          # outer corner radius
CAP = 700

def rr(x0, y0, x1, y1, r, corners='tl tr br bl'):
    """Box with chosen corners rounded (tl tr br bl)."""
    p = box(x0, y0, x1, y1)
    r = max(1, min(r, (x1 - x0) / 2, (y1 - y0) / 2))
    spots = {'tl': (x0, y1 - r, x0 + r, y1, (x0 + r, y1 - r)), 'tr': (x1 - r, y1 - r, x1, y1, (x1 - r, y1 - r)),
             'br': (x1 - r, y0, x1, y0 + r, (x1 - r, y0 + r)), 'bl': (x0, y0, x0 + r, y0 + r, (x0 + r, y0 + r))}
    for c in corners.split():
        a, b, c2, d, ctr = spots[c]
        sq = box(a, b, c2, d)
        p = p.difference(sq).union(Point(ctr).buffer(r, 48).intersection(sq))
    return p

def frame(x0, y0, x1, y1, corners='tl tr br bl', r=None):
    r = R if r is None else r
    return rr(x0, y0, x1, y1, r, corners).difference(rr(x0 + T, y0 + T, x1 - T, y1 - T, max(r - T, 34), corners))

def para(a, b, c, d):  # quad from 4 points
    return Polygon([a, b, c, d])

def glyph(ch, H, W):
    m = H / 2; t = T; d = 1.32 * t
    top, bot = H - t, t
    G = None
    if ch == 'A':
        G = rr(0, 0, W, H, R, 'tl tr').difference(rr(t, -5, W - t, H - t, R - t, 'tl tr')).union(box(0, H * 0.36, W, H * 0.36 + t))
    elif ch == 'B':
        G = unary_union([frame(0, m - t / 2, W * 0.93, H, 'tr br'), frame(0, 0, W, m + t / 2, 'tr br')])
    elif ch == 'C':
        G = frame(0, 0, W, H).difference(box(W * 0.52, t, W + 5, H - t))
    elif ch == 'D':
        G = frame(0, 0, W, H, 'tr br', R * 1.35)
    elif ch in 'EF':
        G = rr(0, 0, W, H, R, 'tl bl').difference(box(t, m + t / 2, W + 5, H - t)).difference(box(W * 0.84, m - t / 2 - 1, W + 5, m + t / 2 + 1))
        G = G.difference(box(t, t, W + 5, m - t / 2)) if ch == 'E' else G.difference(box(t, -5, W + 5, m - t / 2))
    elif ch == 'G':
        G = frame(0, 0, W, H).difference(box(W * 0.5, m + t / 2, W + 5, H - t)).union(box(W * 0.46, m - t / 2, W, m + t / 2))
    elif ch == 'H':
        G = unary_union([box(0, 0, t, H), box(W - t, 0, W, H), box(0, m - t / 2, W, m + t / 2)])
    elif ch == 'I':
        G = box(0, 0, t, H)
    elif ch == 'J':
        G = frame(0, 0, W, H + R + 50, 'bl br').intersection(box(0, 0, W, H)).difference(box(-5, H * 0.42, t + 1, H + 5))
    elif ch == 'K':
        G = unary_union([box(0, 0, t, H), para((t * 0.5, m - t * 0.6), (t * 0.5 + d, m - t * 0.6), (W, H), (W - d, H)),
                         para((t * 0.5, m + t * 0.6), (t * 0.5 + d, m + t * 0.6), (W, 0), (W - d, 0))]).intersection(box(0, 0, W, H))
    elif ch == 'L':
        G = rr(0, 0, W, H, R, 'bl').difference(box(t, t, W + 5, H + 5))
    elif ch == 'M':
        G = unary_union([box(0, 0, t, H), box(W - t, 0, W, H), para((0, H), (d, H), (W / 2 + d / 2, H * 0.28), (W / 2 - d / 2, H * 0.28)),
                         para((W - d, H), (W, H), (W / 2 + d / 2, H * 0.28), (W / 2 - d / 2, H * 0.28))]).intersection(rr(0, 0, W, H, R * 0.8, 'tl tr'))
    elif ch == 'N':
        G = unary_union([box(0, 0, t, H), box(W - t, 0, W, H), para((0, H), (d, H), (W, 0), (W - d, 0))]).intersection(rr(0, 0, W, H, R * 0.8, 'tl br'))
    elif ch in 'O0':
        G = frame(0, 0, W, H)
        if ch == '0': G = G.union(para((W * 0.62, H * 0.66), (W * 0.62 + t * 0.9, H * 0.66), (W * 0.38 + t * 0.9, H * 0.34), (W * 0.38, H * 0.34)))
    elif ch == 'P':
        G = unary_union([box(0, 0, t, H), frame(0, H * 0.4, W, H, 'tr br')])
    elif ch == 'Q':
        G = frame(0, 0, W, H).union(para((W * 0.56, H * 0.34), (W * 0.56 + d, H * 0.34), (W + t * 0.35, -t * 0.55), (W + t * 0.35 - d, -t * 0.55)))
    elif ch == 'R':
        G = unary_union([box(0, 0, t, H), frame(0, H * 0.4, W, H, 'tr br'), para((W * 0.38, H * 0.4 + t), (W * 0.38 + d, H * 0.4 + t), (W, 0), (W - d, 0))]).intersection(box(0, 0, W, H))
    elif ch in 'S5':
        G = unary_union([box(0, top, W, H), box(0, m - t / 2, t, H), box(0, m - t / 2, W, m + t / 2), box(W - t, 0, W, m + t / 2), box(0, 0, W, t)])
        G = G.intersection(rr(0, 0, W, H, R, 'tl br' if ch == 'S' else 'br bl'))
        if ch == 'S': G = G.intersection(rr(0, 0, W, H, R * 0.5, 'tr bl'))
    elif ch == 'T':
        G = unary_union([box(0, top, W, H), box(W / 2 - t / 2, 0, W / 2 + t / 2, H)])
    elif ch == 'U':
        G = frame(0, 0, W, H + R + 50, 'bl br').intersection(box(0, 0, W, H))
    elif ch == 'V':
        G = unary_union([para((0, H), (d, H), (W / 2 + d / 2, 0), (W / 2 - d / 2, 0)), para((W - d, H), (W, H), (W / 2 + d / 2, 0), (W / 2 - d / 2, 0))])
    elif ch == 'W':
        G = unary_union([box(0, 0, t, H), box(W - t, 0, W, H), para((0, 0), (d, 0), (W / 2 + d / 2, H * 0.72), (W / 2 - d / 2, H * 0.72)),
                         para((W - d, 0), (W, 0), (W / 2 + d / 2, H * 0.72), (W / 2 - d / 2, H * 0.72))]).intersection(rr(0, 0, W, H, R * 0.8, 'bl br'))
    elif ch == 'X':
        G = unary_union([para((0, H), (d, H), (W, 0), (W - d, 0)), para((W - d, H), (W, H), (d, 0), (0, 0))])
    elif ch == 'Y':
        G = unary_union([para((0, H), (d, H), (W / 2 + d / 2, H * 0.45), (W / 2 - d / 2, H * 0.45)), para((W - d, H), (W, H), (W / 2 + d / 2, H * 0.45), (W / 2 - d / 2, H * 0.45)),
                         box(W / 2 - t / 2, 0, W / 2 + t / 2, H * 0.47)])
    elif ch == 'Z':
        G = unary_union([box(0, top, W, H), box(0, 0, W, t), para((W - d, top), (W, top), (d, bot), (0, bot))])
    elif ch == '1':
        G = unary_union([box(W - t, 0, W, H), para((W * 0.05, H - t * 1.1), (W - t, H), (W - t, H - t * 1.3), (W * 0.05, H - t * 2.3))]).intersection(box(0, 0, W, H))
    elif ch == '2':
        G = unary_union([box(0, top, W, H), box(W - t, m - t / 2, W, H), box(0, m - t / 2, W, m + t / 2), box(0, 0, t, m + t / 2), box(0, 0, W, t)]).intersection(rr(0, 0, W, H, R, 'tr bl'))
    elif ch == '3':
        G = unary_union([box(0, top, W, H), box(W - t, 0, W, H), box(W * 0.22, m - t / 2, W, m + t / 2), box(0, 0, W, t)]).intersection(rr(0, 0, W, H, R, 'tr br'))
    elif ch == '4':
        G = unary_union([box(0, H * 0.36, t, H), box(0, H * 0.36, W, H * 0.36 + t), box(W * 0.66, 0, W * 0.66 + t, H)])
    elif ch == '6':
        G = unary_union([box(0, 0, t, H), box(0, top, W, H), frame(0, 0, W, m + t / 2, 'bl br')]).intersection(rr(0, 0, W, H, R, 'tl'))
    elif ch == '7':
        G = unary_union([box(0, top, W, H), para((W - d, top), (W, top), (W * 0.3 + d, 0), (W * 0.3, 0))]).intersection(rr(0, 0, W, H, R * 0.6, 'tr'))
    elif ch == '8':
        G = unary_union([frame(W * 0.04, m - t / 2, W * 0.96, H), frame(0, 0, W, m + t / 2)])
    elif ch == '9':
        G = unary_union([box(W - t, 0, W, H), box(0, 0, W, t), frame(0, m - t / 2, W, H, 'tl tr')]).intersection(rr(0, 0, W, H, R, 'br'))
    elif ch == '.':
        G = rr(0, 0, t, t, 26)
    elif ch == ',':
        G = unary_union([rr(0, 0, t, t, 26), para((t * 0.2, 0), (t, 0), (t * 0.5, -t * 0.8), (-t * 0.2, -t * 0.8))])
    elif ch == '!':
        G = unary_union([box(0, t * 1.6, t, H), rr(0, 0, t, t, 26)])
    elif ch == '?':
        G = unary_union([box(0, top, W, H), box(W - t, m - t / 2, W, H), box(W * 0.36, m - t / 2, W, m + t / 2), box(W * 0.36, t * 1.6, W * 0.36 + t, m), rr(W * 0.36, 0, W * 0.36 + t, t, 26)]).intersection(rr(0, 0, W, H, R, 'tr'))
    elif ch == ':':
        G = unary_union([rr(0, 0, t, t, 26), rr(0, H * 0.5, t, H * 0.5 + t, 26)])
    elif ch == '-':
        G = box(0, H * 0.42, W, H * 0.42 + t * 0.9)
    elif ch == "'":
        G = box(0, H * 0.68, t * 0.8, H)
    elif ch == '"':
        G = unary_union([box(0, H * 0.68, t * 0.8, H), box(t * 1.6, H * 0.68, t * 2.4, H)])
    elif ch == '+':
        G = unary_union([box(0, H * 0.42, W, H * 0.42 + t * 0.9), box(W / 2 - t * 0.45, H * 0.18, W / 2 + t * 0.45, H * 0.8)])
    elif ch == '/':
        G = para((W - d * 0.9, H), (W, H), (d * 0.9, 0), (0, 0))
    elif ch == '(':
        G = frame(0, -60, W * 2.2, H + 60, 'tl bl', 220).intersection(box(0, -60, W, H + 60))
    elif ch == ')':
        G = frame(-W * 1.2, -60, W, H + 60, 'tr br', 220).intersection(box(0, -60, W, H + 60))
    elif ch == '%':
        s = t * 0.75
        G = unary_union([rr(0, H * 0.58, W * 0.42, H, 60).difference(box(s, H * 0.58 + s, W * 0.42 - s, H - s)),
                         rr(W * 0.58, 0, W, H * 0.42, 60).difference(box(W * 0.58 + s, s, W - s, H * 0.42 - s)),
                         para((W - d * 0.8, H), (W, H), (d * 0.8, 0), (0, 0))])
    elif ch == '#':
        s = t * 0.75
        G = unary_union([box(W * 0.22, 0, W * 0.22 + s, H), box(W * 0.62, 0, W * 0.62 + s, H), box(0, H * 0.28, W, H * 0.28 + s), box(0, H * 0.62, W, H * 0.62 + s)])
    elif ch == '·':
        G = rr(0, H * 0.42, t, H * 0.42 + t, 26)
    elif ch == '&':
        G = unary_union([frame(W * 0.06, H * 0.45, W * 0.78, H, 'tl tr', 110), frame(0, 0, W * 0.86, H * 0.55 + t / 2, 'tl bl br', 130),
                         box(W * 0.62, H * 0.22, W, H * 0.22 + t)]).difference(box(W * 0.25, H * 0.45 + t, W * 0.78 - t, H * 0.55 - t / 2 + t))
    return G

