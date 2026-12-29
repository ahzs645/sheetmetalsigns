"""Draw the lettering of the ministry's newer guide signs and write src/guide.ts.

The ministry prints Clearview, a licensed typeface that cannot be bundled. These letters are our
own drawing: rounds, stems and cuts placed from measurements of the ministry's catalogue artwork
(cap height 100, stroke, letter widths, terminals). Letters the artwork does not show follow the
ones it does; SEEN lists which is which. scripts/overlay.mjs reports how close the result is.

    python -m venv .venv && .venv/bin/pip install skia-pathops && .venv/bin/python scripts/guide.py
"""
from pathlib import Path
import json

import pathops

X, OVER, ASC, DESC = 81, 1.2, 107.5, -31
SEEN = set("ABCDEHMPRW" "acdefghilmnoprstvxy")
# Cut: position between the narrow and the wide drawing.
CUTS = {"narrow": 0.0, "middle": 0.5, "wide": 1.0, "extra": 1.32}


class Cut:
    def __init__(self, t):
        self.t = t
        self.s = self(12, 18)      # upright strokes
        self.h = self(11, 13.8)    # level strokes

    def __call__(self, narrow, wide):
        return narrow + (wide - narrow) * self.t


def poly(*points):
    p = pathops.Path()
    pen = p.getPen()
    pen.moveTo(points[0])
    for q in points[1:]:
        pen.lineTo(q)
    pen.closePath()
    return p


def box(x0, y0, x1, y1):
    return poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def oval(x0, y0, x1, y1, t=.62, flat=0):
    """A squared round. `flat` keeps that much of each side straight."""
    p = pathops.Path()
    pen = p.getPen()
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    a, b = (x1 - x0) / 2 * t, ((y1 - y0) / 2 - flat) * t
    lo, hi = cy - flat, cy + flat
    pen.moveTo((x0, lo))
    pen.curveTo((x0, lo - b), (cx - a, y0), (cx, y0))
    pen.curveTo((cx + a, y0), (x1, lo - b), (x1, lo))
    pen.lineTo((x1, hi))
    pen.curveTo((x1, hi + b), (cx + a, y1), (cx, y1))
    pen.curveTo((cx - a, y1), (x0, hi + b), (x0, hi))
    pen.closePath()
    return p


def dee(x0, y0, x1, y1, r, t=.6):
    """Square at the left, round at the right."""
    p = pathops.Path()
    pen = p.getPen()
    cy = (y0 + y1) / 2
    pen.moveTo((x0, y0))
    pen.lineTo((x1 - r, y0))
    pen.curveTo((x1 - r + r * t, y0), (x1, cy - (cy - y0) * t), (x1, cy))
    pen.curveTo((x1, cy + (y1 - cy) * t), (x1 - r + r * t, y1), (x1 - r, y1))
    pen.lineTo((x0, y1))
    pen.closePath()
    return p


def join(*paths):
    out = pathops.Path()
    parts = [pathops.Path(p) for p in paths]
    for part in parts:  # mirrored parts wind the other way and would cancel
        part.simplify(fix_winding=True)
    pathops.union(parts, out.getPen())
    return out


def shape(*parts):
    """A closed outline from points and curves; a curve is a list of three points."""
    p = pathops.Path()
    pen = p.getPen()
    pen.moveTo(parts[0])
    for q in parts[1:]:
        if isinstance(q, list):
            pen.curveTo(*q)
        else:
            pen.lineTo(q)
    pen.closePath()
    return p


def jaw(c, x0, x1, xi, tip, inner, h=None):
    """The open end of c and e: a stroke along the baseline from x0, cut from (x1, tip) to (xi, inner)."""
    lo, hi, d = -OVER, (h or c.h) - OVER, x1 - x0
    return shape((x0, lo), [(x0 + d * .42, lo), (x0 + d * .72, tip - 5), (x1, tip)], (xi, inner),
                 [(x0 + (xi - x0) * .75, hi + (inner - hi) * .35), (x0 + (xi - x0) * .4, hi), (x0, hi)])


def cut(a, *paths):
    return pathops.op(a, join(*paths), pathops.PathOp.DIFFERENCE)


def keep(a, b):
    return pathops.op(a, b, pathops.PathOp.INTERSECTION)


def move(path, dx, dy=0):
    return path.transform(1, 0, 0, 1, dx, dy)


def ring(c, x0, y0, x1, y1, t=.62, s=None, h=None):
    s, h = s or c.s, h or c.h
    return cut(oval(x0, y0, x1, y1, t), oval(x0 + s, y0 + h, x1 - s, y1 - h, t))


def turn(path, w, height):
    """Half a turn, inside a letter `w` wide."""
    return path.transform(-1, 0, 0, -1, w, height)


def diagonal(x0, y0, x1, y1, width):
    """A stroke with level ends; the ends are `width` along the level, x is its left edge."""
    return poly((x0, y0), (x0 + width, y0), (x1 + width, y1), (x1, y1))


# Capitals ---------------------------------------------------------------------------------------
def A(c):
    w, foot, top, neck = c(52, 83.2), c(13, 18.2), c(13.5, 22), c(76.5, 82)
    mid, bar = w / 2, c(23.5, 22.5)
    counter = poly((foot, 0), (w - foot, 0), (mid + .6, neck), (mid - .6, neck))
    outer = poly((0, 0), (w, 0), (mid + top / 2, 100), (mid - top / 2, 100))
    return cut(outer, cut(counter, box(0, bar, w, bar + c(13, 15.2)))), w, 'diag', 'diag'


def B(c):
    w = c(46.2, 69.3)
    m, r = 50.8, w * .46
    top = cut(dee(0, m - c.h / 2, w * .945, 100, r), dee(c.s, m + c.h / 2, w * .945 - c.s - .8, 100 - c.h - .8, r * .62))
    low = cut(dee(0, 0, w, m + c.h / 2, r), dee(c.s, c.h, w - c.s - .8, m - c.h / 2, r * .62))
    body = join(top, low)
    return cut(body, poly((-1, 101), (w * .4, 101), (w * .4, 100), (0, 97.5), (-1, 97.5))), w, 'stem', 'round'


def C(c):
    w, full = c(47.4, 70), c(54, 80)
    ends = jaw(c, full / 2, w, w * .885, 10.5, c(23, 26.5), c.h + .8)
    body = cut(ring(c, 0, -OVER, full, 100 + OVER, .68, c.s + .6, c.h + .8), box(full / 2, -9, 99, 110))
    return join(body, ends, ends.transform(1, 0, 0, -1, 0, 100)), w, 'round', 'open'


def D(c):
    w = c(47.5, 72.3)
    r = w * .52
    return cut(dee(0, 0, w, 100, r, .56), dee(c.s, c.h + 1.2, w - c.s - .4, 100 - c.h - .8, r * .92, .56)), w, 'stem', 'round'


def E(c, foot=True, w=None):
    w, s, h = w or c(40, 58), c(12.4, 17.8), c(12, 15.2)
    parts = [box(0, 0, s, 100), box(0, 100 - h, w, 100), box(0, 43.2, w * .93, 43.2 + h)]
    return join(*parts, *([box(0, 0, w, h)] if foot else [])), w, 'stem', 'open'


def F(c):
    return E(c, False, c(38.5, 56))


def G(c):
    w, full, h = c(48.5, 71), c(53, 78), c.h
    mid, bar, low, hi = full / 2, 50, -OVER, c.h - OVER
    top = jaw(c, mid, w * .97, w * .86, 8.5, c(21, 24.5)).transform(1, 0, 0, -1, 0, 100)
    body = cut(ring(c, 0, -OVER, full, 100 + OVER, .68), box(mid, -9, 99, 110))
    foot = shape((mid, low), [(mid + w * .22, low), (w * .92, 2.5), (w, 7)], (w, bar), (w * .57, bar), (w * .57, bar - h),
                 (w - c.s, bar - h), (w - c.s, 15.5), [(w - c.s - 3, 13.6), (mid + w * .1, hi), (mid, hi)])
    return join(body, top, foot), w, 'round', 'stem'


def H(c):
    w, s = c(47, 69.2), c(12.4, 17.8)
    return join(box(0, 0, s, 100), box(w - s, 0, w, 100), box(0, 43.3, w, 43.3 + c(12.5, 18))), w, 'stem', 'stem'


def I(c):
    return box(0, 0, c(12.4, 19), 100), c(12.4, 19), 'stem', 'stem'


def J(c):
    w, s, h = c(32, 47), c.s, c.h
    return shape((w, 100), (w, 27), [(w, 8), (w * .74, -OVER), (w * .4, -OVER)], [(w * .24, -OVER), (w * .1, .5), (0, 4)],
                 (w * .07, 4 + h), [(w * .15, h + 1), (w * .25, h - OVER), (w * .34, h - OVER)],
                 [(w - s - 2, h - OVER), (w - s, 17), (w - s, 27)], (w - s, 100)), w, 'open', 'stem'


def arms(c, w, e, top, spring):
    """The arm and leg of K and k: one line rising from the stem, the leg hung from it."""
    s = c.s - 1
    rise = (top - spring) / (w - e - 1.5 - s)
    line = lambda x: top - rise * (w - 1.5 - x)
    knee = w * .6
    drop = line(knee) / (w - knee)
    inner = (line(knee) + drop * (knee - e) - top + rise * (w - 1.5)) / (rise + drop)
    return poly((s, spring), (w - e - 1.5, top), (w - 1.5, top), (knee, line(knee)), (w, 0), (w - e, 0),
                (inner, line(inner)), (s, line(s)))


def K(c):
    w = c(47, 68)
    return join(arms(c, w, c(14.5, 22), 100, 53), box(0, 0, c.s, 100)), w, 'stem', 'diag'


def L(c):
    w = c(38, 55)
    return join(box(0, 0, c.s, 100), box(0, 0, w, c(12, 16))), w, 'stem', 'open'


def M(c):
    w, s = c(55.8, 82), c.s + c(.6, 1)
    mid = w / 2
    return cut(box(0, 0, w, 100), poly((s * 1.12, 101), (w - s * 1.12, 101), (mid, 61)),
               poly((s, -1), (s, 72), (mid, 32), (w - s, 72), (w - s, -1))), w, 'stem', 'stem'


def N(c):
    w, s = c(48, 70), c.s
    return cut(box(0, 0, w, 100), poly((s * 1.2, 101), (w - s, 101), (w - s, 32)),
               poly((w - s * 1.2, -1), (s, -1), (s, 68))), w, 'stem', 'stem'


def O(c):
    w = c(50, 76)
    return ring(c, 0, -OVER, w, 100 + OVER, .62), w, 'round', 'round'


def P(c):
    w, low = c(43.9, 67), 36.7
    r = w * .47
    body = join(box(0, 0, c.s, 60), cut(dee(0, low, w, 100, r),
                dee(c.s + .5, low + c.h + 1, w - c.s - .6, 100 - c.h - .8, r * .6)))
    return cut(body, poly((-1, 101), (w * .4, 101), (w * .4, 100), (0, 98), (-1, 98))), w, 'stem', 'bowl'


def Q(c):
    path, w, *_ = O(c)
    return join(path, diagonal(w * .8, -13, w * .62, 9, c(13, 20))), w, 'round', 'round'


def R(c):
    w, bowl, e = c(45, 66.5), c(44.5, 65.8), c(12.7, 19.4)
    r, low = bowl * .47, 38.5
    head = cut(dee(0, low, bowl, 100, r), dee(c.s, low + c.h + 1, bowl - c.s - 1.2, 100 - c.h - 1, r * .62))
    body = join(box(0, 0, c.s, 60), head, diagonal(w - e, 0, w * .515, 44, e))
    return cut(body, poly((-1, 101), (w * .4, 101), (w * .4, 100), (0, 98), (-1, 98))), w, 'stem', 'diag'


def ess(c, w, top, d):
    """Two opposed hooks sharing a spine. `d` lets the lower bowl stand a little larger."""
    h, s = c.h, c.s
    p = pathops.Path()
    pen = p.getPen()
    m, k = top * .505, top / 100
    lo, hi = -OVER, top + OVER
    pen.moveTo((w * .955, top * .945))
    pen.curveTo((w * .82, top * .985), (w * .70, hi), (w * .545, hi))
    pen.curveTo((w * .20, hi), (w * d, top * .90), (w * d, top * .735))
    pen.curveTo((w * d, top * .58), (w * .22, top * .50), (w * .46, m - h * .72 + 1))
    pen.curveTo((w * .64, top * .375), (w - s, top * .34), (w - s, top * .245))
    pen.curveTo((w - s, top * .155), (w * .60, lo + h), (w * .43, lo + h))
    pen.curveTo((w * .28, lo + h), (w * .17, h + 2.5 * k), (w * .075, h + 7.5 * k))
    pen.lineTo((0, 8.5 * k))
    pen.curveTo((w * .12, 2.2 * k), (w * .27, lo), (w * .45, lo))
    pen.curveTo((w * .80, lo), (w, top * .10), (w, top * .27))
    pen.curveTo((w, top * .43), (w * .80, top * .515), (w * .55, m + h * .72 - 1))
    pen.curveTo((w * .37, top * .645), (w * d + s, top * .67), (w * d + s, top * .755))
    pen.curveTo((w * d + s, top * .84), (w * .42, hi - h), (w * .55, hi - h))
    pen.curveTo((w * .68, hi - h), (w * .78, top - h - 1), (w * .88, top - h - 4 * k))
    pen.closePath()
    return p


def S(c):
    w = c(44, 66)
    return ess(c, w, 100, .035), w, 'open', 'round'


def T(c):
    w = c(43, 63)
    return join(box(0, 100 - c(12, 16), w, 100), box((w - c.s) / 2, 0, (w + c.s) / 2, 100)), w, 'arm', 'arm'


def U(c):
    w = c(47.5, 69)
    return join(keep(ring(c, 0, -OVER, w, 70, .6), box(0, -9, w, 34)), box(0, 33, c.s, 100), box(w - c.s, 33, w, 100)), w, 'stem', 'stem'


def V(c):
    w, arm, foot = c(51, 78), c(13, 18.4), c(13.5, 22)
    return cut(poly((0, 100), (w, 100), (w / 2 + foot / 2, 0), (w / 2 - foot / 2, 0)),
               poly((arm, 101), (w - arm, 101), (w / 2 + .6, 18), (w / 2 - .6, 18))), w, 'diag', 'diag'


def double(w, height, notch, apex, arm=.146):
    """W and w: two feet and a middle that reaches the top."""
    at = lambda *points: poly(*[(x * w, y) for x, y in points])
    left = [(arm, height + .1), (.451, height + .1), (.268, apex), (.258, apex)]
    return cut(at((0, height), (1, height), (.828, 0), (.654, 0), (.5, notch), (.346, 0), (.172, 0)),
               at(*left), at(*[(1 - x, y) for x, y in left]))


def W(c):
    w = c(80, 108)
    return double(w, 100, 63, 22), w, 'diag', 'diag'


def X_(c, height=100, w=None):
    w, k = w or c(49, 74), height / X
    at = lambda *points: poly(*[(x * w, y * k) for x, y in points])
    return at((0, 0), (.275, 0), (.5, 30), (.722, 0), (1, 0), (.675, 41.5), (.985, X), (.645, X), (.5, 54.5), (.36, X),
              (.015, X), (.325, 41.5)), w, 'diag', 'diag'


def Y(c):
    w, e = c(48, 71), c(13, 20)
    stem = (w - c.s) / 2
    return join(box(stem, 0, stem + c.s, 46), diagonal(stem - (e - c.s) / 2, 40, 0, 100, e),
                diagonal(stem - (e - c.s) / 2, 40, w - e, 100, e)), w, 'diag', 'diag'


def Z(c, height=100, w=None):
    w, h, e = w or c(42, 61), c(12, 15.2) if height == 100 else c.h, c(14.5, 22)
    return poly((w * .04, height), (w * .98, height), (w * .98, height - h * .95), (e * .98, h), (w, h), (w, 0), (0, 0),
                (0, h * .95), (w * .98 - e, height - h), (w * .04, height - h)), w, 'open', 'open'


# Small letters ----------------------------------------------------------------------------------
def a(c):
    w, right = c(46, 67), c(43.6, 62.7)
    s, at = c.s, lambda x, y: (x * right, y)
    inner, left = right - s, s / right
    top, low = c(51.5, 53), c(40.5, 41)
    floor = c.h - OVER - .8
    bowl = cut(shape((inner + 1, top), [at(.36, top - 1), at(0, top - 6), at(0, 22)], [at(0, 7), at(.13, -1.5), at(.36, -1.5)],
                     [at(.53, -1.5), at(.66, 3), (inner + 1, 10)]),
               shape((inner + 2, low), [at(.46, low - 1.5), (s, low - 4), (s, 23)], [(s, 14), at(left + .07, floor), at(left + .18, floor)],
                     [at(left + .29, floor), (inner - 3, floor + 3), (inner, 19)], (inner + 2, 21)))
    under = X + OVER - c.h
    arch = shape(at(.066, 75.5), [at(.23, 80), at(.38, X + OVER), at(.54, X + OVER)], [at(.86, X + OVER), at(1, 74), at(1, 56)],
                 (right, 50), (inner, 50), (inner, 56), [(inner, 65), at(1 - left - .06, under), at(.5, under)],
                 [at(.36, under), at(.22, under - 2.5), at(.12, under - 6)])
    tail = poly((inner, 14), (inner + s * .14, 5), (w - c(7, 9.5), -1), (w, c(7, 8.5)), (right, 14))
    return join(bowl, arch, box(inner, 13, right, 53), tail), w, 'round', 'tail'


def bowl(c, w):
    """The round of d and its turned relatives, open to a stem on the right."""
    return keep(ring(c, 0, -OVER, w + c(.4, .8), X + OVER, .68), box(0, -5, w - c.s * .6, 90))


def d(c, top=ASC):
    w = c(44.2, 66)
    notch = poly((w - c.s - 1, -2), (w - c.s + c(1, 1.6), -2), (w - c.s + c(.6, 1.2), 9), (w - c.s - 1, 13))
    return join(cut(bowl(c, w), notch), box(w - c.s + c(.6, 1.2), 0, w, 20), box(w - c.s, 10, w, top)), w, 'round', 'stem'


def b(c):
    path, w, *_ = d(c)
    return path.transform(-1, 0, 0, 1, w, 0), w, 'stem', 'round'


def p(c):
    path, w, *_ = d(c, X - DESC)
    return turn(path, w, X), w, 'stem', 'round'


def q(c):
    path, w, *_ = p(c)
    return path.transform(-1, 0, 0, 1, w, 0), w, 'round', 'stem'


def c_(c):
    w, full = c(40.4, 59), c(47, 69)
    ends = jaw(c, full / 2, w, w * .85, 5.5, c(16.5, 20))
    body = cut(ring(c, 0, -OVER, full, X + OVER, .68), box(full / 2, -9, 99, 110))
    return join(body, ends, ends.transform(1, 0, 0, -1, 0, X)), w, 'round', 'open'


def e(c):
    w = c(45, 67.2)
    bar, thick = 35.3, c(10.4, 12)
    body = cut(ring(c, 0, -OVER, w, X + OVER, .66), box(w / 2, -9, 99, bar))
    return join(body, jaw(c, w / 2, w * .945, w * .86, 5.5, c(15.5, 18.5)), box(c.s * .5, bar, w - .2, bar + thick)), w, 'round', 'round'


def f(c):
    w, x = c(29.5, 43), c(7.1, 10)
    hook = cut(oval(x, 62, x + (w - x) * 1.75, 108.2, .7), oval(x + c.s, 62, x + (w - x) * 1.75 - c.s, 108.2 - c.h, .6))
    hook = keep(hook, box(0, 85, w, 120))
    return join(hook, box(x, 0, x + c.s, 86), box(0, 68, w, X - .8)), w, 'arm', 'arm'


def g(c):
    w = c(44.2, 66)
    path = turn(d(c, 60)[0], w, X)
    path = path.transform(-1, 0, 0, 1, w, 0)
    hook = keep(ring(c, -w * .05, -32, w, 22, .62), box(-9, -40, w, -5))
    hook = cut(hook, poly((-20, -40), (w * .06, -28.5), (w * .115, -14), (w * .3, -14), (w * .3, 5), (-20, 5)))
    return join(path, hook, box(w - c.s, -6, w, 24)), w, 'round', 'stem'


def arch(c, x, w):
    """A shoulder springing from the stem at x."""
    far = keep(ring(c, x - c(.2, .6), 20, x + w, X + OVER, .69), box(x + c.s * .6, 50, x + w, 90))
    return join(far, box(x + w - c.s, 0, x + w, 51))


def notched(c, x, top):
    trim = c(.6, 1.3)
    return join(box(x, 0, x + c.s, top - 10), box(x, 0, x + c.s - trim, top))


def n(c):
    w = c(42.7, 63.2)
    shoulder = cut(arch(c, 0, w), poly((-1, 90), (c.s + c(.6, 1.2), 90), (c.s + c(.6, 1.2), X - 9), (c.s - .5, X - 13), (-1, 60)))
    return join(notched(c, 0, X), shoulder), w, 'stem', 'stem'


def h(c):
    w = c(42.7, 63.2)
    return join(box(0, 0, c.s, ASC), arch(c, 0, w)), w, 'stem', 'stem'


def m(c):
    w = c(71.2, 104)
    step = (w - c.s) / 2
    gap = lambda x: poly((x - 1, 90), (x + c.s + c(.6, 1.2), 90), (x + c.s + c(.6, 1.2), X - 9), (x + c.s - .5, X - 13), (x - 1, 60))
    one = cut(arch(c, 0, step + c.s), gap(0))
    two = cut(arch(c, step, step + c.s), gap(step))
    return join(notched(c, 0, X), one, two), w, 'stem', 'stem'


def i(c):
    w = c(15.4, 22.2)
    x = (w - c.s) / 2
    return join(box(x, 0, x + c.s, X - .3), oval(0, c(92, 91), w, 110.8, .56)), w, 'dot', 'dot'


def j(c):
    w, dot = c(24, 34), c(15.4, 22.2)
    x, h = w - (dot + c.s) / 2, c.h
    stem = shape((x, X - .3), (x + c.s, X - .3), (x + c.s, -9), [(x + c.s, -25), (x + c.s * .3, -31.6), (0, -31.3)],
                 (0, -31.3 + h), [(x * .7, -31.3 + h), (x, -18), (x, -8)])
    return join(stem, oval(w - dot, c(92, 91), w, 110.8, .56)), w, 'open', 'dot'


def k(c):
    w = c(43, 64)
    return join(box(0, 0, c.s, ASC), arms(c, w, c(14, 21.5), X, 41)), w, 'stem', 'diag'


def l(c):
    w = c(18.9, 29.3)
    foot = cut(oval(0, -OVER, w * 2.05, 36, .74), oval(c.s, c.h - OVER + .6, w * 2.05 - c.s, 35.4 - c.h, .7))
    foot = keep(foot, box(0, -5, w, 17))
    return join(foot, box(0, 16, c.s, ASC)), w, 'stem', 'foot'


def o(c):
    w = c(47, 70.3)
    return ring(c, 0, -OVER, w, X + OVER, .62), w, 'round', 'round'


def r(c):
    w, x = c(27.6, 41.8), c.s
    # The arm leaves the stem low and ends on an upright cut.
    arm = pathops.Path()
    pen = arm.getPen()
    pen.moveTo((x - 1, 50))
    pen.lineTo((x, 50))
    pen.curveTo((x + 1, 63), (x + (w - x) * .45, X - c.h), (w, X - c.h))
    pen.lineTo((w, X + OVER))
    pen.curveTo((x + (w - x) * .62, X + OVER), (x + (w - x) * .30, X - 3), (x + c(1.6, 1.5), X - 9))
    pen.lineTo((x - 1, X - 14))
    pen.closePath()
    return join(notched(c, 0, X), arm), w, 'stem', 'arm'


def s(c):
    w = c(39.8, 58)
    return ess(c, w, X, .035), w, 'open', 'round'


def t(c):
    w, x = c(30.2, 43.7), c(7.8, 10.5)
    foot = cut(oval(x, -OVER + .4, x + (w - x) * 2, 40, .74), oval(x + c.s, c.h - .3, x + (w - x) * 2 - c.s, 39.5 - c.h, .7))
    foot = keep(foot, box(0, -5, w, 19))
    return join(foot, box(x, 18, x + c.s, 101.7), box(0, X - 1.2 - c(11.8, 14), w, X - 1.2)), w, 'arm', 'foot'


def u(c):
    w = c(42.7, 63.2)
    path = turn(n(c)[0], w, X)
    return path, w, 'stem', 'stem'


def v(c):
    w, arm, foot = c(43, 68.6), c(11.5, 18.7), c(12.6, 21)
    return cut(poly((0, X), (w, X), (w / 2 + foot / 2, 0), (w / 2 - foot / 2, 0)),
               poly((arm, X + .1), (w - arm, X + .1), (w / 2 + .6, 15.5), (w / 2 - .6, 15.5))), w, 'diag', 'diag'


def w(c):
    w = c(66, 95)
    return double(w, X, 50, 19, .15), w, 'diag', 'diag'


def x(c):
    return X_(c, X, c(44, 68))


def y(c):
    w = c(42, 65)
    at = lambda x, y: (x * w, y)
    return shape(at(0, X), at(.245, X), at(.485, 20), at(.525, 20), at(.765, X), at(1, X), at(.61, -6),
                 [at(.545, -22), at(.42, -31.8), at(.09, -31.3)], at(.09, -20.2),
                 [at(.29, -20.2), at(.335, -17), at(.37, -8)], [at(.387, -5), at(.385, -2), at(.37, 0)]), w, 'diag', 'diag'


def z(c):
    return Z(c, X, c(38, 57))


# Figures and marks --------------------------------------------------------------------------------
def zero(c):
    w = c(47, 71)
    return ring(c, 0, -OVER, w, 100 + OVER, .62), w, 'round', 'round'


def one(c):
    w = c(24, 37)
    return join(box(w - c.s, 0, w, 100), poly((0, 78), (w - c.s, 100), (w - 1, 100), (w - 1, 100 - c.h), (w - c.s, 86), (c(3, 5), 67))), w, 'open', 'stem'


def two(c):
    w, h, hi = c(44, 64), c.h, 100 + OVER - c.h
    at, r = lambda x, y: (x * w, y), .97 - c.s / c(44, 64)
    return shape(at(.03, 90), [at(.16, 97), at(.30, 101.2), at(.46, 101.2)], [at(.8, 101.2), at(.97, 90), at(.97, 71)],
                 [at(.97, 52), at(.74, 37), at(.40, h)], at(1, h), at(1, 0), at(0, 0), at(0, h * .95),
                 [at(.44, 40), at(r, 55), at(r, 70)], [at(r, 81), at(.6, hi), at(.44, hi)],
                 [at(.32, hi), at(.2, hi - 2), at(.1, hi - 6.5)]), w, 'open', 'open'


def three(c):
    w, h, hi, lo = c(43, 63), c.h, 100 + OVER - c.h, c.h - OVER
    at, s, m = lambda x, y: (x * w, y), c.s / c(43, 63), 52 - c.h / 2
    return shape(at(.04, 90), [at(.15, 97), at(.28, 101.2), at(.44, 101.2)], [at(.78, 101.2), at(.94, 92), at(.94, 76)],
                 [at(.94, 63), at(.85, 55.5), at(.72, 52.5)], [at(.88, 49.5), at(1, 41), at(1, 27)],
                 [at(1, 8), at(.8, -OVER), at(.43, -OVER)], [at(.27, -OVER), at(.12, 1.5), at(0, 6)], at(.06, 6 + h),
                 [at(.17, lo + 3), at(.3, lo), at(.42, lo)], [at(.6, lo), at(1 - s, 17), at(1 - s, 27)],
                 [at(1 - s, 40), at(.58, m), at(.42, m)], at(.27, m), at(.27, m + h), at(.42, m + h),
                 [at(.56, m + h), at(.94 - s, 64), at(.94 - s, 75)], [at(.94 - s, 84), at(.58, hi), at(.43, hi)],
                 [at(.31, hi), at(.2, hi - 2), at(.1, hi - 6.5)]), w, 'open', 'round'


def four(c):
    w, h, s = c(48, 71), c.h, c.s
    x = w * .87 - s
    return cut(poly((x - s * .22, 100), (x + s, 100), (x + s, 21 + h), (w, 21 + h), (w, 21), (x + s, 21), (x + s, 0), (x, 0),
                    (x, 21), (0, 21), (0, 21 + h)), poly((s * .98, 21 + h), (x, 21 + h), (x, 83))), w, 'diag', 'open'


def five(c):
    w, h, lo = c(43, 63), c.h, c.h - OVER
    at, s, up = lambda x, y: (x * w, y), c.s / c(43, 63), .1 + c.s * .88 / c(43, 63)
    return shape(at(.1, 100), at(.93, 100), at(.93, 100 - h), at(up, 100 - h), at(up, 62),
                 [at(up + .06, 63), at(up + .1, 63.5), at(.5, 63.5)], [at(.82, 63.5), at(1, 51), at(1, 32)],
                 [at(1, 11), at(.78, -OVER), at(.42, -OVER)], [at(.27, -OVER), at(.12, 1.5), at(0, 6)], at(.06, 6 + h),
                 [at(.17, lo + 3), at(.3, lo), at(.41, lo)], [at(.63, lo), at(1 - s, 18), at(1 - s, 31)],
                 [at(1 - s, 44), at(.62, 63.5 - h), at(.44, 63.5 - h)], [at(.31, 63.5 - h), at(.2, 48.5), at(.1, 46)]), w, 'open', 'round'


def six(c):
    w, h, hi = c(46, 67), c.h, 100 + OVER - c.h
    at, s = lambda x, y: (x * w, y), c.s / c(46, 67)
    back = shape(at(0, 28), at(0, 44), [at(0, 80), at(.22, 101.2), at(.63, 101.2)], [at(.74, 101.2), at(.84, 99.6), at(.93, 97)],
                 at(.87, 97 - h), [at(.8, hi - .5), at(.71, hi), at(.64, hi)], [at(.36, hi), at(s, 74), at(s, 44)], at(s, 28))
    return join(ring(c, 0, -OVER, w, 63, .62), back), w, 'round', 'round'


def seven(c):
    w, e = c(42, 64), c(13.5, 21)
    return keep(join(box(0, 100 - c.h, w, 100), diagonal(w * .14, 0, w - e, 100 - c.h * .5, e)), box(0, 0, w, 100)), w, 'arm', 'arm'


def eight(c):
    w, m = c(46, 70), 53
    return join(ring(c, w * .035, m - c.h / 2, w * .965, 100 + OVER, .62), ring(c, 0, -OVER, w, m + c.h / 2, .62)), w, 'round', 'round'


def nine(c):
    path, w, *_ = six(c)
    return turn(path, w, 100), w, 'round', 'round'


def dot(c):
    side = c(13.5, 20)
    return box(0, 0, side, side * .95), side, 'stem', 'stem'


def comma(c):
    side = c(13.5, 20)
    return join(box(0, 0, side, side * .95), poly((side * .35, 1), (side, 1), (side * .55, -15), (0, -15))), side, 'stem', 'stem'


def quote(c):
    side = c(12.5, 18.5)
    return poly((0, 104), (side, 104), (side * .72, 70), (side * .14, 70)), side, 'stem', 'stem'


def hyphen(c):
    w = c(24, 36)
    return box(0, 34, w, 34 + c.h), w, 'stem', 'stem'


def slash(c):
    w, e = c(38, 56), c(11.5, 17)
    return diagonal(0, -6, w - e, 106, e), w, 'diag', 'diag'


def ampersand(c):
    w, h, hi, lo = c(54, 80), c.h * .95, 100 + OVER - c.h, c.h - OVER
    at, e = lambda x, y: (x * w, y), c(15, 23) / c(54, 80)
    top = ring(c, w * .13, 50, w * .67, 100 + OVER, .62, c.s * .9, h)
    low = shape(at(.36, 60), [at(.12, 50), at(0, 41), at(0, 25)], [at(0, 8), at(.14, -OVER), at(.36, -OVER)],
                [at(.66, -OVER), at(.86, 16), at(.92, 47)], at(.92 - e * .8, 47), [at(.68, 26), at(.54, lo), at(.38, lo)],
                [at(.27, lo), at(e * .85, 16), at(e * .85, 26)], [at(e * .85, 36), at(.36, 43), at(.5, 51)])
    return join(top, low, diagonal(w * (1 - e), 0, w * .17, 66, w * e * .95)), w, 'round', 'diag'


DRAW = {ch: globals()[ch] for ch in "ABCDEFGHIJKLMNOPQRSTUVWYZabdefghijklmnopqrstuvwxyz"}
DRAW |= {"X": X_, "c": c_, "0": zero, "1": one, "2": two, "3": three, "4": four, "5": five, "6": six, "7": seven,
         "8": eight, "9": nine, ".": dot, ",": comma, "'": quote, "-": hyphen, "/": slash, "&": ampersand}

# Clear space beside each kind of edge, narrow and wide: the least-squares fit to the artwork's letter gaps.
SIDES = {"stem": (11.9, 16.4), "round": (8.7, 10.2), "open": (5, 12), "bowl": (4.5, 8), "diag": (6.6, 5.2),
         "arm": (6.4, 6.2), "tail": (9.8, 7.5), "foot": (7.7, 7.4), "dot": (7.7, 14.4)}
SPACE = (26, 38)


def outline(path):
    """SVG path, y down from the cap line, one decimal."""
    path.simplify(fix_winding=True)
    out, n = [], lambda v: f"{round(v, 1) + 0:g}"
    for op, points in path.segments:
        if op == "closePath" or op == "endPath":
            out.append("Z")
            continue
        letter = {"moveTo": "M", "lineTo": "L", "curveTo": "C", "qCurveTo": "Q"}[op]
        if op == "qCurveTo":
            assert len(points) == 2
        out.append(letter + " ".join(f"{n(x)} {n(100 - y)}" for x, y in points))
    return "".join(out)


def alphabet(t):
    c = Cut(t)
    result = {" ": [round(c(*SPACE), 1), ""]}
    for ch, draw in DRAW.items():
        path, width, left, right = draw(c)
        before, after = c(*SIDES[left]), c(*SIDES[right])
        result[ch] = [round(before + width + after, 1), outline(move(path, before))]
    return dict(sorted(result.items()))


if __name__ == "__main__":
    Path("src/guide.ts").write_text(
        "// Generated by scripts/guide.py: our own drawing of guide-sign lettering, after the ministry's artwork.\n"
        "// Advance and outline of each character. Capitals are 100 units high; y runs down from the cap line.\n"
        "export const capital = 100\n"
        "export const guide: Record<'narrow' | 'middle' | 'wide' | 'extra', Record<string, [advance: number, outline: string]>> = {\n"
        + "".join(f"  {name}: {{\n" + "".join(f"    {json.dumps(ch)}: {json.dumps(v)},\n" for ch, v in alphabet(t).items())
                  + "  },\n" for name, t in CUTS.items())
        + "}\n")
