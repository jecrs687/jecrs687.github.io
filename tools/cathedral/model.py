"""St John's Co-Cathedral and its square, modelled from public-domain (CC0) reference photography.
The church follows the photograph. The flanking buildings, planting and furniture are typical of Valletta, not surveyed."""
from shapes import *

# Classical profiles as (out, up), bottom to top
CORNICE = [(0, 0), (.05, 0), (.05, .16), (.1, .2), (.1, .38), (.14, .4), (.22, .47), (.27, .56), (.27, .6), (.5, .62), (.5, .78), (.54, .79), (.57, .86), (.63, .92), (.64, 1.0), (.6, 1.02), (0, 1.1)]
STRING = [(0, 0), (.05, .01), (.05, .1), (.12, .16), (.2, .18), (.2, .28), (.23, .3), (.23, .35), (0, .4)]
ARCHI = [(0, 0), (.04, 0), (.04, .16), (.07, .17), (.07, .34), (.1, .36), (.1, .42), (0, .44)]
BASE = [(.16, 0), (.16, .42), (.12, .46), (.12, .55), (.05, .62), (0, .66)]
CAP = [(0, 0), (.03, .02), (.03, .07), (0, .09), (0, .2), (.04, .22), (.12, .3), (.12, .4), (.15, .41), (.15, .48), (0, .5)]
sc = lambda p, k, j=None: [(a * k, b * (j or k)) for a, b in p]
ARCHIVOLT = [(0, 0), (0, .1), (.05, .12), (.05, .16), (.2, .16), (.22, .2), (.34, .2), (.38, .26), (.44, .26), (.46, .2), (.46, 0)]


def baluster(x, y, z, h=.82, mat="trim"):
    k = h / .82
    lathe([(.1, 0), (.1, .06), (.06, .08), (.055, .12), (.1, .24), (.105, .31), (.05, .46), (.045, .5), (.07, .53), (.05, .56), (.055, .62), (.085, .68), (.1, .74), (.1, .82)] if h < 2 else [], 10, x, y, z, mat)


def balustrade(x0, x1, y, z, n, h=.82, ends=True):
    box(x1 - x0, .13, .34, (x0 + x1) / 2, y, z, "trim")
    for i in range(n): baluster(x0 + (x1 - x0) * (i + 1) / (n + 1), y + .13, z, h)
    box(x1 - x0 + .1, .16, .38, (x0 + x1) / 2, y + .13 + h, z, "trim")
    if ends:
        for x in (x0, x1): box(.42, h + .13, .42, x, y, z, "trim")


def bell(x, y, z, r):
    k = r
    lathe([(0, .25 * k), (.86 * k, .06 * k), (1.0 * k, 0), (.99 * k, .1 * k), (.84 * k, .3 * k), (.68 * k, .7 * k), (.6 * k, 1.1 * k), (.56 * k, 1.36 * k), (.44 * k, 1.56 * k), (.18 * k, 1.66 * k), (0, 1.68 * k)], 24, x, y, z, "bronze")
    for h, a in ((.34, .85), (1.2, .605), (1.28, .595)): lathe([(a * k, h * k), (a * k + .03 * k, h * k + .02 * k), (a * k, h * k + .05 * k)], 24, x, y, z, "bronze")
    box(.16 * k, .3 * k, .5 * k, x, y + 1.64 * k, z, "bronze", "vc", .02)
    ball(.14 * k, x, y - .08 * k, z, "iron", n=8)


def vane(x, y, z):
    ball(.27, x, y + .3, z, "lead", n=12); lathe([(.12, 0), (.2, .06), (.08, .16)], 10, x, y - .06, z, "lead"); lathe([(.1, .5), (.16, .58), (.06, .72), (.03, .8)], 10, x, y, z, "lead")
    tube([(x, y + .7, z), (x, y + 2.35, z)], .025, "iron", n=5)
    for a in (0, PI / 2):
        dx, dz = math.cos(a + .5), math.sin(a + .5); tube([(x - .55 * dx, y + 1.45, z - .55 * dz), (x + .55 * dx, y + 1.45, z + .55 * dz)], .017, "iron", n=4)
        for s in (-1, 1): ball(.05, x + s * .55 * dx, y + 1.45, z + s * .55 * dz, "iron", n=5)
    with at(x, y + 1.85, z, .9): box(.72, .16, .012, .1, 0, 0, "iron", "vc", 0); box(.18, .3, .012, -.42, -.07, 0, "iron", "vc", 0)


def window(x, y, w, h, z, bars=(3, 5), arch=False, frame="woodframe"):
    """Glazing with a timber frame and bars, set at depth z."""
    if arch:
        r = w / 2; o = arched(x, y, r, h - r); put([(a, b, z) for a, b in o], [list(range(len(o)))], "glass", "vc")
        archmould(x, y + h - r, r - .08, [(0, 0), (0, .06), (.09, .06)], z, frame, "vc", n=12, foot=h - r)
    else:
        put([(a, b, z) for a, b in rect(x - w / 2, y, x + w / 2, y + h)], [[0, 1, 2, 3]], "glass", "vc")
    for s in (-1, 1): box(.08, h - (w / 2 if arch else 0), .07, x + s * (w / 2 - .04), y, z + .035, frame, "vc", 0)
    box(w, .09, .08, x, y, z + .04, frame, "vc", 0)
    if not arch: box(w, .08, .07, x, y + h - .08, z + .035, frame, "vc", 0)
    for i in range(1, bars[0]): box(.035 if i * 2 != bars[0] else .1, h - .08, .05, x - w / 2 + w * i / bars[0], y, z + .03, frame, "vc", 0)
    for i in range(1, bars[1]): box(w - .06, .035, .05, x, y + h * i / bars[1], z + .03, frame, "vc", 0)


def grille(x, y, w, h, z, nx=4, ny=5):
    for i in range(1, nx): tube([(x - w / 2 + w * i / nx, y, z), (x - w / 2 + w * i / nx, y + h, z)], .014, "iron", n=4)
    for i in range(1, ny): tube([(x - w / 2, y + h * i / ny, z), (x + w / 2, y + h * i / ny, z)], .014, "iron", n=4)


def dial(x, y, r, z, k):
    """k: which picture on the dial sheet (0 hours, 1 days of the month, 2 days of the week)."""
    n, rings = 48, (.02, .35, .62, .8, .9, 1.0)       # rings, because light is stored per corner and the rim sits in shade
    v = [(x + r * q * math.cos(TAU * i / n), y + r * q * math.sin(TAU * i / n), z) for q in rings for i in range(n)]; U = [((k + .5 + .5 * q * math.cos(TAU * i / n)) / 3, .5 + .5 * q * math.sin(TAU * i / n)) for q in rings for i in range(n)]
    fs = [list(range(n))] + [[j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n] for j in range(len(rings) - 1) for i in range(n)]; put(v, fs, "dial", "vc", 1, [[U[a] for a in f] for f in fs])
    archmould(x, y, r, [(-.03, 0), (-.02, .07), (.05, .1), (.12, .1), (.16, .05), (.17, -.06)], z, "dialring" if k == 0 else "trim", "vc", 0, TAU, 48)
    for a, l, w in (((-.52, .78, .075), (1.62, .56, .1)) if k == 0 else ((2.75, .74, .07),) if k == 1 else ((1.1, .74, .07),)):
        with at(x, y, z + .06):
            d, q = Vector((math.sin(a), math.cos(a), 0)), Vector((math.cos(a), -math.sin(a), 0)); P = [d * r * l, d * r * l * .55 + q * w * r * .8, d * r * .1 + q * w * r * .5, d * -r * .28 + q * w * r, d * -r * .28 - q * w * r, d * r * .1 - q * w * r * .5, d * r * l * .55 - q * w * r * .8]
            put([tuple(p) for p in P], [list(range(7))[::-1]], "iron", "vc")
    ball(.07 * r, x, y, z + .06, "iron", n=8)


def nave():
    pil = [(-11.75, 1.5), (-7.35, 1.55), (7.35, 1.55), (11.75, 1.5)]; path = lambda k=1, o=0: [(x, z + o) for x, z in ressaut(-13.2, 13.2, pil, .26 * k)]
    door = arched(0, .8, 2.05, 4.35, 28); lun = [(3.62 * math.cos(PI * i / 32), 14.35 + 3.62 * math.sin(PI * i / 32)) for i in range(33)]
    niches = [arched(s * 9.55, 3.3, 1.18, 5.0, 18) for s in (-1, 1)]; sq = [rect(s * 11.0 - .28, 16.4, s * 11.0 + .28, 17.0) for s in (-1, 1)]
    plate(rect(-13.2, 0, 13.2, 20.2), [door, lun] + niches + sq, -.55, 0, "wall")
    # door leaf, deep in its arch
    with at(0, 0, -.55):
        plate(rect(-3, .3, 3, 9), [door], -.75, 0, "trim"); put([(x, y, -.7) for x, y in door], [list(range(len(door)))], "wood")
        for s in (-1, 1):
            for j in range(4):
                box(.72, .92, .07, s * .52, 1.05 + j * 1.1, -.68, "wood", "vc", .03); box(.72, .92, .07, s * 1.42, 1.05 + j * 1.1, -.68, "wood", "vc", .03)
            ball(.075, s * .16, 2.15, -.56, "brass", n=8); archmould(s * .16, 2.0, .07, [(0, 0), (.012, .012), (.024, 0)], -.55, "brass", "vc", PI, TAU, 10)
        box(.1, 6.2, .1, 0, .8, -.66, "wood", "vc"); box(4.1, .16, .12, 0, 5.2, -.66, "wood", "vc")
    for s in (-1, 1): box(.56, .62, .2, s * 11.0, 16.38, -.5, "dark", "vc", 0)
    # niches: half round with a quarter-sphere head
    for s in (-1, 1):
        x = s * 9.55; r = 1.18; n = 14; sect = [(-math.cos(PI * i / n) * r, -math.sin(PI * i / n) * .85 * r) for i in range(n + 1)]
        strip([[(x + a, 3.3 + h, b) for h in (0, 1.2, 2.6, 3.9, 5.0)] for a, b in sect], "trim")
        strip([[(x + a * math.cos(PI / 2 * j / 8), 8.3 + r * math.sin(PI / 2 * j / 8), b * math.cos(PI / 2 * j / 8)) for j in range(9)] for a, b in sect], "trim")
        put([(x + a, 3.3, b) for a, b in sect], [list(range(n + 1))[::-1]], "trim")
        archmould(x, 8.3, 1.2, sc(ARCHIVOLT, .72), 0, "trim", n=22)
        for t in (-1, 1):
            box(.32, 4.86, .13, x + t * 1.37, 3.3, .06, "trim"); mould([(x + t * 1.37 - .19, .1), (x + t * 1.37 + .19, .1)], sc(CAP, .5, .7), 8.02, "trim"); box(.4, .34, .16, x + t * 1.37, 8.0, .06, "trim")
        box(3.2, .24, .3, x, 3.08, .1, "trim")
    # pilasters
    for c, w in pil: box(w, 12.0, .3, c, .8, .11, "wall", bevel=.025); box(w, 4.55, .3, c, 14.65, .11, "wall", bevel=.025)
    mould(path(), sc(BASE, 1.25), 0, "wall"); mould(path(), sc(CAP, .8), 12.35, "trim"); mould(path(), sc(CORNICE, 1.0), 12.95, "trim"); mould(path(), [(.12, 0), (.12, .5), (.05, .56), (0, .58)], 14.05, "trim")
    mould(path(), sc(CAP, .7), 18.35, "trim"); mould(path(), sc(CORNICE, .95), 18.95, "trim")
    # wall shoulders above the cornice and the pediment
    box(26.4, .55, 1.2, 0, 20.0, -.6, "trim")
    ap = 23.75; plate([(-8.3, 20.0), (8.3, 20.0), (0, ap + .45)], [], -.8, .12, "wall", rim=True)
    for s in (-1, 1):
        a, b = Vector((s * 8.35, 20.05, 0)), Vector((0, ap + .12, 0)); d = (b - a).normalized(); up = Vector((-d.y, d.x, 0)) * s; up = up if up.y > 0 else -up
        rows = [[tuple(p + up * (u * .72) + Vector((0, 0, .1 + o * 1.05))) for o, u in CORNICE] for p in (a, b)]
        strip(rows if s < 0 else rows[::-1], "trim"); strip([[tuple(p + up * .79 + Vector((0, 0, z))) for z in (.1, -.8)] for p in ((a, b) if s < 0 else (b, a))], "trim")
    # lunette over the balcony: recessed field, great archivolt, framed window with a shell
    put([(x, y, -.55) for x, y in lun], [list(range(33))], "wall")
    archmould(0, 14.35, 3.62, sc(ARCHIVOLT, 1.5, 1.3), 0, "trim", n=40); archmould(0, 14.35, 3.05, [(0, 0), (.0, .12), (.12, .16), (.2, .16), (.24, .06), (.24, 0)], -.55, "trim", n=36)
    with at(0, 0, -.5):
        for s in (-1, 1): box(.34, 2.55, .22, s * 1.22, 13.75, .08, "trim"); box(.2, 2.3, .14, s * 1.55, 13.75, .05, "trim")
        window(0, 13.75, 2.12, 2.4, .02, (4, 5)); box(2.95, .24, .3, 0, 16.2, .12, "trim")
        for s in (-1, 1):                              # broken, curling pediment
            pts = [(s * (1.85 - 1.2 * t), 16.45 + .55 * math.sin(t * PI * .55), .16) for t in [i / 10 for i in range(11)]]; tube(pts, .13, "trim", n=8, r2=.1); ball(.17, s * .64, 16.98, .18, "trim", n=10)
        N = 11; rows = []                              # the scallop
        for i in range(N * 4 + 1):
            a = PI * (.06 + .88 * i / (N * 4)); w = .5 + .5 * math.cos(TAU * i / 4); rows.append([(math.cos(a) * r * (1 - .05 * (1 - w)), 16.42 + math.sin(a) * r * 1.02 * (1 - .05 * (1 - w)), .16 + .2 * math.sin(PI * min(1, r / .62) * .75) + .035 * w * r) for r in (.02, .14, .28, .42, .53, .6)])
        strip(rows, "trim", "vc", flip=True); ball(.1, 0, 16.42, .3, "trim", n=8)
    portal()
    # flagpole and the eight-pointed cross at the apex
    tube([(0, ap + .5, -.2), (0, ap + 9.6, -.2)], .075, "whitepaint", n=8, r2=.045); ball(.12, 0, ap + 9.65, -.2, "brass", n=8); tube([(.13, ap + 1, -.2), (.09, ap + 9.4, -.2)], .008, "iron", n=3)
    for i in range(4):
        with at(0, ap + 1.15, .12):
            a = i * PI / 2; R = lambda x, y: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)); P = [R(0, 0), R(-.24, .62), R(0, .5), R(.24, .62)]
            for zz, o in ((.03, 1), (-.03, -1)): put([(x, y, zz) for x, y in P], [[0, 3, 2][::o], [0, 2, 1][::o]], "iron", "vc")
    box(26.4, .4, 34, 0, 19.4, -17.6, "roof", bevel=0, imp=.3)


def portal():
    archmould(0, 5.15, 2.05, sc(ARCHIVOLT, 1.35, 1.2), 0, "white", n=36)
    for s in (-1, 1):
        x = s * 2.4
        box(.66, 4.1, .24, x, .8, .1, "white"); mould([(x - .33, -.05), (x - .33, .22), (x + .33, .22), (x + .33, -.05)], sc(CAP, .7, .75), 4.8, "white"); box(.62, .34, .2, x, 4.84, .1, "white")
        X = s * 4.02
        box(1.55, .5, 1.55, X, .78, 1.3, "white", bevel=.03); box(1.4, .28, 1.4, X, 1.28, 1.3, "white", bevel=.03)
        lathe([(.66, 0), (.7, .08), (.7, .16), (.62, .24), (.57, .3), (.56, .4), (.565, 1.6), (.56, 3), (.535, 4.6), (.5, 6.0), (.49, 6.3), (.53, 6.34), (.53, 6.42), (.49, 6.46), (.49, 6.7), (.53, 6.74), (.66, 6.92), (.68, 7.0)], 40, X, 1.55, 1.3, "white", "lm")
        box(1.42, .24, 1.42, X, 8.54, 1.3, "white", bevel=.02)
        sq = lambda h: [(X - h, 1.3 - 1.3), (X - h, 1.3 + h), (X + h, 1.3 + h), (X + h, 0)]
        box(1.12, 1.55, 1.86, X, 8.78, .93, "white", bevel=.015); mould(sq(.56), sc(ARCHI, .9, .75), 8.8, "white"); mould(sq(.56), sc(CORNICE, .5, .55), 9.75, "white")
        # scrolled brackets under the balcony
        b = s * 1.28; rows = []
        for t in range(17): a = t / 16; rows.append((9.95 - 1.35 * a, .95 * (1 - a) ** 1.6 + .16 + .1 * math.sin(a * PI * 2)))
        for q in (-1, 1): put([(b + q * .3, y, z) for y, z in rows] + [(b + q * .3, y, 0) for y, z in rows], [([i, i + 17, i + 18, i + 1] if q > 0 else [i + 1, i + 18, i + 17, i]) for i in range(16)], "white", "vc")
        strip([[(b - .3, y, z), (b + .3, y, z)] for y, z in rows[::-1]], "white", "vc", flip=True)
        for q in (-.18, 0, .18): tube([(b + q, y, z + .01) for y, z in rows], .045, "white", n=5)
    for x in (-2.62, 0, 2.62):                         # three coats of arms
        with at(x, 9.15, .02):
            lathe([(.001, .13), (.18, .12), (.32, .06), (.38, 0)], 20, 0, 0, 0, "white") if False else None
            rows = [[(.36 * r * math.cos(a) * (1 + .03 * math.sin(7 * a)), .5 * r * math.sin(a), .16 * (1 - r * r) + .03 * math.sin(9 * r) * (r > .2)) for r in (0.02, .25, .5, .7, .85, 1)] for a in [TAU * i / 24 for i in range(25)]]; strip(rows, "white", "vc", flip=True)
            for i in range(18): a = TAU * i / 18; ball(.09 + .03 * math.sin(i * 2.4), .46 * math.cos(a), .62 * math.sin(a), .05, "white", n=6)
            box(.34, .16, .16, 0, .66, .06, "white", "vc", .03); [ball(.05, q * .12, .87, .08, "white", n=6) for q in (-1, 0, 1)]
    for x in (-2.55, 2.55): box(1.02, .56, .05, x, 7.86, .03, "white", "vc", .008)
    path = [(-5.05, 0), (-5.05, 2.05), (5.05, 2.05), (5.05, 0)]
    mould(path, [(0, 0), (.06, 0), (.06, .14), (.14, .22), (.14, .28), (.42, .32), (.42, .5), (.5, .58), (.52, .68), (.46, .72)], 10.2, "trim")
    box(11.0, .1, 2.5, 0, 10.86, 1.28, "trim"); put([(-5.05, 10.2, 0), (5.05, 10.2, 0), (5.05, 10.2, 2.05), (-5.05, 10.2, 2.05)], [[0, 1, 2, 3]], "white")
    box(10.6, 2.0, .5, 0, 10.9, .1, "wall", bevel=0)
    # the balustrade stands clear of the slab
    with at(0, 0, 0):
        y, z = 12.1, 2.1
    balustrade(-4.95, -.0, 10.96, 2.12, 9); balustrade(0, 4.95, 10.96, 2.12, 9)
    for s in (-1, 1):
        with at(s * 4.95, 0, 1.06, PI / 2): balustrade(-1.0, 1.0, 10.96, 0, 4, ends=False)
    # steps
    for j in range(5): box(14.4 - j * .8, .165, 4.5 - j * .56, 0, j * .16, (4.5 - j * .56) / 2 - .1, "steps", bevel=.022)


def tower(s):
    cx, hw, zf, zb = s * 17.35, 4.35, 2.2, -6.5; cz = (zf + zb) / 2; p = .22; w = 1.45
    def ring(o=0):                                     # plan with the corners stepped forward
        f = ressaut(cx - hw, cx + hw, [(cx - hw + w / 2, w), (cx + hw - w / 2, w)], p, zf); d = zf - zb; out = [(x, z) for x, z in f]
        out[0] = (cx - hw - p, zf + p); out[-1] = (cx + hw + p, zf + p); q = []
        for k in range(4):
            a = k * PI / 2; hx, hz = (hw, d / 2) if k % 2 == 0 else (d / 2, hw)
            side = [(-hx - p, hz + p), (-hx + w, hz + p), (-hx + w, hz), (hx - w, hz), (hx - w, hz + p)]
            for u, v in side: q.append((cx + u * math.cos(a) + v * math.sin(a), cz + u * -math.sin(a) + v * math.cos(a)))
        return q
    def faces(y0, y1, holes, mat="wall", inner=.9):    # holes: per side, front/right/back/left
        for k in range(4):
            a = k * PI / 2; hx, hz = (hw, (zf - zb) / 2) if k % 2 == 0 else ((zf - zb) / 2, hw); h = holes[k] if holes else []
            if k == 2 and y1 < 23: continue
            with at(cx, 0, cz, a):
                plate(rect(-hx, y0, hx, y1), h, hz - inner, hz, mat, back=bool(h) and y0 > 22, imp=1 if k != 2 else .4)
                for t in (-1, 1): box(w, y1 - y0, p + .05, t * (hx - w / 2 + p / 2), y0, hz + p / 2 - .02, mat, bevel=.025, imp=1 if k != 2 else .4)
    small = arched(cx, 15.15, .42, 1.25, 12); up = arched(cx, 18.05, .74, 1.75, 16)
    low = arched
    L = lambda o: [(x - cx, y) for x, y in o]
    faces(0, 13.2, [[rect(-.35, 1.7, .35, 2.2)], [], [], []], inner=.4); faces(13.2, 22.9, [[L(small)] + ([L(up)] if s < 0 else []), [], [], []], inner=.5)
    box(.8, .6, .1, cx, 1.65, zf - .4, "dark", "vc", 0)
    window(cx, 15.15, .84, 1.67, zf - .45, (2, 4), True); grille(cx, 15.15, .84, 1.6, zf - .25, 4, 6)
    if s < 0:
        window(cx, 18.05, 1.48, 2.49, zf - .4, (2, 5), True); archmould(cx, 19.8, .74, [(0, 0), (0, .06), (.2, .08), (.26, .08), (.28, 0)], zf, "trim", n=16, foot=1.75); box(2.5, .2, .34, cx, 17.85, zf + .1, "trim")
    else:
        dial(cx, 18.75, 1.72, zf + .06, 0); dial(cx - 1.72, 16.5, .98, zf + .05, 1); dial(cx + 1.72, 16.5, .98, zf + .05, 2)
    R = ring()
    mould(R, sc(BASE, 1.3), 0, "wall", closed=True); mould(R, sc(ARCHI, .8), 12.35, "trim", closed=True); mould(R, sc(CORNICE, 1.05), 12.9, "trim", closed=True); mould(R, [(.12, 0), (.12, .55), (.05, .62), (0, .64)], 14.05, "wall", closed=True)
    mould(R, sc(CAP, .8), 20.3, "trim", closed=True); mould(R, sc(ARCHI, .9), 20.85, "trim", closed=True); mould(R, sc(CORNICE, 1.35, 1.25), 21.5, "trim", closed=True)
    for a, b in ((-1, 1), (1, 1), (-1, -1), (1, -1)):  # lion heads at the corners
        with at(cx + a * (hw + 1.0), 22.45, cz + b * ((zf - zb) / 2 + 1.0), math.atan2(a, b)):
            ball(.24, 0, .06, 0, "trim", n=10); ball(.15, 0, 0, .2, "trim", n=8); ball(.31, 0, .06, -.09, "trim", n=9)
            for t in (-1, 1): ball(.07, t * .17, .25, .02, "trim", n=6)
    # belfry
    op = [arched(0, 24.35, 1.12, 3.1, 20)]; faces(22.7, 29.3, [op, op, op, op])
    mould(R, [(.1, 0), (.1, .5), (.04, .56), (0, .58)], 22.75, "trim", closed=True); mould(R, sc(CAP, .7), 28.6, "trim", closed=True); mould(R, sc(CORNICE, 1.1, 1.0), 29.1, "trim", closed=True)
    box(2 * hw - 1.7, .3, zf - zb - 1.7, cx, 23.4, cz, "wall", bevel=0); box(2 * hw, .4, zf - zb, cx, 29.2, cz, "roof", bevel=0)
    for k in range(4):
        hz = (zf - zb) / 2 if k % 2 == 0 else hw
        with at(cx, 0, cz, k * PI / 2):
            archmould(0, 27.45, 1.14, sc(ARCHIVOLT, .85), hz, "trim", n=22, foot=0); box(3.4, .22, .36, 0, 24.12, hz + .1, "trim")
            for t in (-1, 1): box(.3, 3.0, .12, t * 1.3, 24.35, hz + .05, "trim"); mould([(t * 1.32 - .26, hz - .1), (t * 1.32 - .26, hz + .1), (t * 1.32 + .26, hz + .1), (t * 1.32 + .26, hz - .1)], sc(CAP, .7, .62), 27.2, "trim"); box(.5, .28, .22, t * 1.32, 27.22, hz, "trim")
            tube([(-1.3, 27.25, hz - .7), (1.3, 27.25, hz - .7)], .07, "iron")
            if k != 2: bell(0, 25.35, hz - .7, .92)
    top = 30.1
    if s < 0:
        for k in range(4):
            hx, hz = (hw, (zf - zb) / 2) if k % 2 == 0 else ((zf - zb) / 2, hw)
            with at(cx, 0, cz, k * PI / 2):
                box(2 * hx - 3.4, .28, .5, 0, top, hz - .2, "trim"); [baluster(-hx + 2.1 + (2 * hx - 4.2) * i / 11, top + .28, hz - .2, .82) for i in range(12)]; box(2 * hx - 3.2, .26, .56, 0, top + 1.1, hz - .2, "trim")
                for t in (-1, 1): box(1.85, 1.4, .62, t * (hx - .8), top, hz - .2, "wall", bevel=.03); box(2.0, .2, .76, t * (hx - .8), top + 1.38, hz - .2, "trim")
        put([(cx + a * 2.0, top, cz + b * 2.0) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(cx + a * .16, 35.6, cz + b * .16) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], "whitepaint"); vane(cx, 35.65, cz)
    else:
        for t in (-1, 1): box(2.35, .95, .7, cx + t * (hw - 1.1), top, zf - .25, "wall", bevel=.03); box(2.5, .2, .86, cx + t * (hw - 1.1), top + .93, zf - .25, "trim")
        for t in (-1, 1):                              # bell gable: two piers with scrolled flanks
            X = cx + t * 1.62; box(1.0, 3.1, .8, X, top + .3, zf - .25, "wall", bevel=.03); mould([(X - .5, zf - .65), (X - .5, zf + .15), (X + .5, zf + .15), (X + .5, zf - .65)], sc(CAP, .8, .7), top + 3.2, "trim"); box(1.2, .2, 1.0, X, top + 3.5, zf - .25, "trim"); ball(.24, X, top + 3.95, zf - .25, "trim", n=12)
            out = [(X + t * .5, top + 1.1), (X + t * 1.35, top + 1.1), (X + t * 1.3, top + 1.35), (X + t * .98, top + 1.6), (X + t * .78, top + 2.0), (X + t * .7, top + 2.5), (X + t * .62, top + 2.9), (X + t * .5, top + 3.0)]
            plate(out if t > 0 else out[::-1], [], zf - .55, zf + .02, "trim", rim=True, back=True); ball(.2, X + t * 1.18, top + 1.3, zf + .02, "trim", n=10)
        tube([(cx - 1.4, top + 3.0, zf - .25), (cx + 1.4, top + 3.0, zf - .25)], .06, "iron"); tube([(cx - 1.4, top + 1.3, zf - .25), (cx + 1.4, top + 1.3, zf - .25)], .05, "iron")
        bell(cx, top + 1.65, zf - .25, .74); bell(cx - .5, top + .35, zf - .25, .42); bell(cx + .52, top + .35, zf - .25, .46)
        put([(cx + a * 1.7, top, cz - .6 + b * 1.7) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(cx, 34.6, cz - .6)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], "whitepaint"); vane(cx - 1.62, top + 4.1, zf - .25)


# ---------- the houses around the square ----------
def shutter(x, y, w, h, z, mat, turn=0):
    with at(x, y, z, turn):
        s = -1 if w < 0 else 1; W = abs(w); c = s * W / 2
        for u in (.035, W - .035): box(.07, h, .045, s * u, 0, 0, mat, "vc", 0)
        for v in (0, h / 2 - .04, h - .08): box(W, .08, .045, c, v, 0, mat, "vc", 0)
        for i in range(int(h / .11)):
            if abs(i * .11 + .1 - h / 2) > .06 and .08 < i * .11 + .06 < h - .1: box(W - .12, .075, .014, c, i * .11 + .04, 0, mat, "vc", 0, rx=-.6)


def gallarija(x, y, z, mat, w=2.3, h=2.75, d=.85):
    """The closed timber balcony of Malta, on stone brackets."""
    for u in (-.36, .36):
        rows = [(-.02 - 1.0 * t, (d + .1) * (1 - t) ** 1.7 + .02) for t in [i / 8 for i in range(9)]]
        for q in (-1, 1): put([(x + u * w + q * .11, y + a, z + b) for a, b in rows] + [(x + u * w + q * .11, y + a, z) for a, b in rows], [([i, i + 9, i + 10, i + 1] if q > 0 else [i + 1, i + 10, i + 9, i]) for i in range(8)], "trim", "vc")
        strip([[(x + u * w - .11, y + a, z + b), (x + u * w + .11, y + a, z + b)] for a, b in rows[::-1]], "trim", "vc", flip=True)
    box(w + .24, .16, d + .16, x, y, z + d / 2 + .02, "trim"); y += .16
    box(w, .95, d, x, y, z + d / 2, mat, "vc", .012); box(w + .1, .09, d + .08, x, y + .95, z + d / 2 + .02, mat, "vc", .01); box(w + .2, .14, d + .16, x, y + h, z + d / 2 + .04, mat, "vc", .02); box(w + .06, .22, d + .03, x, y + h - .22, z + d / 2 + .01, mat, "vc", .01)
    put([(x - w / 2 + .03, y + .95, z), (x - w / 2 + .03, y + .95, z + d - .04), (x + w / 2 - .03, y + .95, z + d - .04), (x + w / 2 - .03, y + .95, z)] + [(x - w / 2 + .03, y + h - .2, z), (x - w / 2 + .03, y + h - .2, z + d - .04), (x + w / 2 - .03, y + h - .2, z + d - .04), (x + w / 2 - .03, y + h - .2, z)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]], "glass", "vc")
    n = 4
    for i in range(n + 1): box(.08, h - 1.05, .08, x - w / 2 + .04 + (w - .08) * i / n, y + 1.0, z + d - .04, mat, "vc", 0)
    for i in range(n): box(w / n - .16, .62, .03, x - w / 2 + w * (i + .5) / n, y + .16, z + d + .005, mat, "vc", .012); box(w / n - .06, .04, .05, x - w / 2 + w * (i + .5) / n, y + 1.85, z + d - .04, mat, "vc", 0)
    for s in (-1, 1): box(.08, h - 1.05, .08, x + s * (w / 2 - .04), y + 1.0, z + d / 2, mat, "vc", 0); box(.03, .62, d - .2, x + s * (w / 2 + .005), y + .16, z + d / 2, mat, "vc", .012); box(.06, .04, d, x + s * (w / 2 - .03), y + 1.85, z + d / 2, mat, "vc", 0)


def balcony(x, y, z, w=2.2):
    box(w, .15, .95, x, y, z + .47, "trim")
    for u in (-.36, .36): box(.2, .5, .7, x + u * w, y - .5, z + .33, "trim", bevel=.05)
    pts = [(x - w / 2 + .05, z + .02), (x - w / 2 + .05, z + .88), (x + w / 2 - .05, z + .88), (x + w / 2 - .05, z + .02)]
    for h in (.24, 1.15): tube([(a, y + h, b) for a, b in pts], .02 if h > 1 else .012, "iron", n=4)
    n = 17
    for i in range(n): u = x - w / 2 + .05 + (w - .1) * i / (n - 1); tube([(u, y + .15, z + .88), (u, y + .55, z + .93 if i % 2 else z + .88), (u, y + 1.15, z + .88)], .009, "iron", n=3)
    for s in (-1, 1):
        for i in range(1, 7): tube([(x + s * (w / 2 - .05), y + .15, z + .88 * i / 7), (x + s * (w / 2 - .05), y + 1.15, z + .88 * i / 7)], .009, "iron", n=3)


def lantern(x, y, z, k=1.0):
    """Six-sided iron lantern hanging or standing at its foot."""
    lathe([(.1 * k, 0), (.2 * k, .5 * k)], 6, x, y, z, "lampglass")
    lathe([(.06 * k, -.1 * k), (.12 * k, -.02 * k), (.12 * k, .02 * k)], 6, x, y, z, "iron"); lathe([(.24 * k, .48 * k), (.25 * k, .53 * k), (.1 * k, .7 * k), (.05 * k, .74 * k), (.05 * k, .8 * k), (.001, .88 * k)], 6, x, y, z, "iron")
    for i in range(6): a = TAU * i / 6; tube([(x + .1 * k * math.sin(a), y, z + .1 * k * math.cos(a)), (x + .2 * k * math.sin(a), y + .5 * k, z + .2 * k * math.cos(a))], .011 * k, "iron", n=3)


def house(L, storeys, seed, imp=.5, arcade=False, depth=9, ground=4.3):
    """A stone-built house along x from 0 to L, facing +z."""
    R = random.Random(seed); sh = 3.75; H = ground + storeys * sh; n = max(2, round(L / 3.9)); step = L / n
    ho, ops = [], []
    for i in range(n):
        x = step * (i + .5)
        if arcade: ho.append(arched(x, 0.02, 1.42, 2.25, 16))
        else: ops.append((i, x, R.choice(["door", "shop", "shop", "win"]))); k = ops[-1][2]; ho.append(rect(x - (1.35 if k == "shop" else .62), .02 if k != "win" else 1.1, x + (1.35 if k == "shop" else .62), 3.0))
        for j in range(storeys): y = ground + j * sh; ho.append(rect(x - .58, y + (.12 if (i + j + seed) % 3 == 0 else .75), x + .58, y + 2.7))
    zr = -3.4 if arcade else -.32
    plate(rect(0, 0, L, H), ho, -.34, 0, "wall", imp=imp)
    col = R.choice(["green", "green", "red", "blue"])
    if arcade:                                         # the covered walk behind the arches
        put([(0, 0.02, -3.4), (L, 0.02, -3.4), (L, ground, -3.4), (0, ground, -3.4)], [[0, 1, 2, 3]], "plaster", imp=imp); put([(0, 3.95, -3.4), (L, 3.95, -3.4), (L, 3.95, -.3), (0, 3.95, -.3)], [[0, 1, 2, 3]], "plaster", imp=imp)
        for x0 in (0, L): put([(x0, 0, -3.4), (x0, 0, -.3), (x0, 4, -.3), (x0, 4, -3.4)], [[0, 1, 2, 3], [3, 2, 1, 0]], "plaster", imp=imp)
        put([(0, 0, -.34), (L, 0, -.34), (L, 4, -.34), (0, 4, -.34)], [], "wall")
        for i in range(n):
            x = step * (i + .5); archmould(x, 2.27, 1.44, sc(ARCHIVOLT, .5), 0, "trim", n=18, imp=imp); box(2.7, 2.7, .1, x, .02, -3.35, R.choice(["green", "wood", "blue"]), "vc", 0); put([(x - 1.2, .75, -3.28), (x + 1.2, .75, -3.28), (x + 1.2, 2.5, -3.28), (x - 1.2, 2.5, -3.28)], [[0, 1, 2, 3]], "glass", "vc")
            for t in (-1, 1): box(step - 2.84 + .12, .2, .5, x + t * step / 2, 2.16, -.1, "trim", imp=imp) if 0 < x + t * step / 2 < L and t > 0 else None
    for i, x, k in ops:
        if k == "shop":
            put([(x - 1.35, .45, -.3), (x + 1.35, .45, -.3), (x + 1.35, 2.5, -.3), (x - 1.35, 2.5, -.3)], [[0, 1, 2, 3]], "glass", "vc"); box(2.7, .45, .2, x, 0, -.24, col, "vc", .01); box(2.7, .5, .22, x, 2.5, -.22, col, "vc", .01)
            for u in (-1.31, -.45, .45, 1.31): box(.08, 2.1, .1, x + u, .4, -.26, col, "vc", 0)
        elif k == "door":
            box(1.24, 2.98, .08, x, .02, -.3, col, "vc", 0)
            for u in (-.3, .3): [box(.42, .78, .04, x + u, .2 + .92 * q, -.25, col, "vc", .012) for q in range(3)]
            ball(.045, x + .08, 1.35, -.2, "brass", n=6)
        else: window(x, 1.1, 1.24, 1.9, -.28, (2, 4), frame=col); grille(x, 1.1, 1.24, 1.9, -.06, 6, 5)
        box((2.9 if k == "shop" else 1.6), .2, .16, x, 3.05, .06, "trim", imp=imp)
    for i in range(n):
        x = step * (i + .5)
        for j in range(storeys):
            y = ground + j * sh; tall = (i + j + seed) % 3 == 0; y0 = y + (.12 if tall else .75); h = y + 2.7 - y0
            for t in (-1, 1): box(.17, h + .05, .08, x + t * .67, y0, .03, "trim", imp=imp, bevel=.01)
            box(1.75, .2, .14, x, y0 + h, .05, "trim", imp=imp); mould([(x - .9, 0), (x + .9, 0)], sc(STRING, .7), y0 + h + .18, "trim", imp=imp)
            r = R.random()
            if tall and r < .62: gallarija(x, y - .1, 0, R.choice([col, col, "green", "red"])); continue
            window(x, y0, 1.16, h, -.27, (2, 4 if h < 2.3 else 5), frame="whitepaint")
            if tall: balcony(x, y - .1, 0)
            else: box(1.6, .13, .3, x, y0 - .13, .08, "trim", imp=imp)
            if r < .75: turn = R.choice([0, 0, .25, 1.2]); shutter(x - .58, y0, -.57, h, .03, col, turn) if False else shutter(x - .58, y0, .57 if turn == 0 else -.57, h, -.12 if turn == 0 else .05, col, 0 if turn == 0 else -turn * .3); shutter(x + .58, y0, -.57 if turn == 0 else .57, h, -.12 if turn == 0 else .05, col, 0 if turn == 0 else turn * .3) if r < .5 or turn else None
    mould([(0, 0), (L, 0)], sc(STRING, .9), ground - .3, "trim", imp=imp); mould([(0, 0), (L, 0)], sc(CORNICE, .8), H - .3, "trim", imp=imp); mould([(0, 0), (L, 0)], sc(BASE, .6, .9), 0, "wall", imp=imp) if not arcade else None
    box(L, .95, .3, L / 2, H + .5, -.2, "wall", imp=imp, bevel=.02); box(L + .06, .12, .42, L / 2, H + 1.43, -.2, "trim", imp=imp)
    box(L, .3, depth, L / 2, H - .1, -depth / 2 - .1, "roof", bevel=0, imp=.25)
    for x0, o in ((0, 1), (L, -1)): put([(x0, 0, -depth), (x0, 0, 0), (x0, H + .5, 0), (x0, H + .5, -depth)], [[0, 1, 2, 3][::o]], "wall", imp=imp)
    put([(0, 0, -depth), (L, 0, -depth), (L, H, -depth), (0, H, -depth)], [[3, 2, 1, 0]], "wall", imp=.15)
    # what collects on a real facade
    for _ in range(int(L / 7)): x = step * R.randint(1, n - 1); tube([(x, .1, .09), (x, H - .4, .09)], .05, R.choice(["whitepaint", "iron", "trim"]), n=7); [tube([(x - .07, y, .02), (x, y, .16), (x + .07, y, .02)], .012, "iron", n=3) for y in (1, 4, 7, 10) if y < H]
    for _ in range(int(L / 5)): x = step * R.randint(1, n - 1) + R.uniform(-.3, .3); y = ground + sh * R.randint(0, storeys - 1) + .3; box(.82, .58, .3, x + .4, y, .2, "whitepaint", "vc", .03); archmould(x + .3, y + .29, .2, [(0, 0), (.02, .01), (.03, 0)], .36, "iron", "vc", 0, TAU, 14); tube([(x + .7, y, .1), (x + .75, y - 1.2, .04), (x + .75, y - 2, .04)], .012, "whitepaint", n=4)
    for j in range(storeys): tube(sag((0, ground + j * sh - .42, .1), (L * .5, ground + j * sh - .38, .1), .05, 8) + sag((L * .5, ground + j * sh - .38, .1), (L, ground + j * sh - .4, .1), .06, 8), .013, "cable", n=4)
    for _ in range(int(L / 9)): x = R.uniform(1, L - 1); z = -R.uniform(1.5, 5); box(1.1, 1.1, 1.1, x, H + .1, z, "whitepaint", "vc", .06) if R.random() < .6 else None; tube([(x + 1, H, z), (x + 1, H + 3, z)], .02, "iron", n=4); [tube([(x + 1 - .5, H + 2.3 + .2 * q, z), (x + 1 + .5, H + 2.3 + .2 * q, z)], .008, "iron", n=3) for q in range(4)]


def tree(x, z, h, r, seed):
    """Clipped ficus: a trunk, limbs and a crown of leaf cards."""
    R = random.Random(seed); y0 = .5
    box(1.7, .55, 1.7, x, 0, z, "trim", bevel=.04); box(1.86, .1, 1.86, x, .55, z, "trim", bevel=.03); box(1.45, .06, 1.45, x, .605, z, "soil", "vc", 0)
    trunk = [(x, y0, z), (x + .05, 1.2, z + .03), (x - .04, 2.0, z), (x, h - r * .9, z)]; tube(trunk, .16, "bark", n=9, r2=.1); c = Vector((x, h, z))
    for i in range(9): a = TAU * i / 9 + R.random(); d = Vector((math.cos(a) * r * .75, R.uniform(-.2, .6) * r, math.sin(a) * r * .75)); tube([trunk[-1], tuple(c + d * .45), tuple(c + d)], .06, "bark", n=5, r2=.012)
    N = int(430 * r * r)
    for i in range(N):
        a, u = R.random() * TAU, R.uniform(-.85, 1); s = math.sqrt(1 - u * u); d = Vector((math.cos(a) * s, u * .86, math.sin(a) * s)); lump = 1 + .09 * math.sin(a * 3 + seed) + .07 * math.sin(a * 5 + u * 6); p = c + d * r * lump * (R.random() ** .22)
        k = R.uniform(.24, .4); nrm = (d + Vector((R.uniform(-.7, .7), R.uniform(-.3, .8), R.uniform(-.7, .7)))).normalized(); t = nrm.cross(Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); b = nrm.cross(t); q = R.randrange(4); U, V = q % 2 * .5, q // 2 * .5
        put([tuple(p - t * k - b * k), tuple(p + t * k - b * k), tuple(p + t * k + b * k), tuple(p - t * k + b * k)], [[0, 1, 2, 3]], "leaf", "vc", 1, [[(U + .01, V + .01), (U + .49, V + .01), (U + .49, V + .49), (U + .01, V + .49)]])


def parasol(x, z, r=1.55, turn=0):
    with at(x, 0, z, turn):
        tube([(0, 0, 0), (0, 2.75, 0)], .03, "wood", n=8); lathe([(.34, 0), (.34, .07), (.08, .1), (.05, .35)], 16, 0, 0, 0, "iron"); n = 8
        top, rim = [(0, 2.85, 0)], [(r * math.cos(TAU * i / n), 2.22, r * math.sin(TAU * i / n)) for i in range(n)]
        for i in range(n):
            a, b = Vector(rim[i]), Vector(rim[(i + 1) % n]); T = Vector((0, 2.85, 0)); K = 5; rows = []
            for j in range(K + 1): t = j / K; p, q = T.lerp(a, t), T.lerp(b, t); rows.append([tuple(p.lerp(q, u / 4) - Vector((0, .13 * math.sin(PI * u / 4) * t + .05 * math.sin(PI * t), 0))) for u in range(5)])
            strip(rows, "canvas", "vc"); strip([[tuple(p) for p in rows[-1]], [(p[0] * 1.005, p[1] - .2, p[2] * 1.005) for p in rows[-1]]], "canvas", "vc"); tube([(0, 2.8, 0), tuple(a)], .012, "wood", n=4)


def pigeon(x, y, z, a, peck=0):
    with at(x, y, z, a):
        ball(.075, 0, .13, 0, "pigeon", n=8, sz=1.75, sy=.95); ball(.04, 0, .235 - .16 * peck, .12 + .05 * peck, "pigeondark", n=7); tube([(0, .16, .08), (0, .22 - .13 * peck, .115 + .04 * peck)], .035, "pigeondark", n=6)
        tube([(0, .235 - .16 * peck, .155 + .05 * peck), (0, .225 - .18 * peck, .185 + .05 * peck)], .008, "iron", n=4, r2=.003); box(.075, .012, .14, 0, .125, -.17, "pigeondark", "vc", 0, rx=.12)
        for s in (-1, 1): ball(.05, s * .05, .14, -.02, "pigeon", n=6, sx=.5, sz=2.3); tube([(s * .025, .07, 0), (s * .028, 0, .005)], .005, "redleg", n=3)


def square():
    N = 40                                             # paving with a slight fall to a drain across the square, and old slabs that have settled
    X, Z = [-46 + 92 * i / 92 for i in range(93)], [-7 + 60 * j / 60 for j in range(61)]
    hgt = lambda x, z: -.012 * min(9, abs(z - 12)) * 0 - .05 * math.exp(-((z - 11.5) / 1.6) ** 2) + .012 * math.sin(x * .9 + 1.3 * math.sin(z * .6)) + .01 * math.sin(z * 1.3 + x * .35)
    strip([[(x, hgt(x, z), z) for z in Z[::-1]] for x in X], "paving", imp=.95)
    for i in range(46): box(.94, .03, .3, -45 + i * 2.0, -.074, 11.5, "iron", "vc", 0) if i % 6 == 3 else None
    H = [(-24, 4.5, PI / 2, 38.5, 3, 11, True), (24, 4.5, -PI / 2, 38.5, 3, 7, True), (30, 47, PI, 60, 3, 5, False), (-46, 1.5, 0, 19.5, 3, 3, False), (26.5, 1.5, 0, 19.5, 2, 8, False)]
    for x, z, ry, L, st, seed, arc in H:
        with at(x, 0, z if ry != PI / 2 else z + L, ry): house(L, st, seed, .55 if arc else .4, arc)
    for s in (-1, 1):                                  # triple iron lamps, and the chain in front of the steps
        u = s * 11.4; z = 6.2; lathe([(.36, 0), (.36, .1), (.24, .2), (.2, .5), (.13, .62), (.1, .9), (.07, 1.1), (.06, 2.9), (.09, 2.95), (.06, 3.05), (.05, 3.6)], 14, u, 0, z, "iron"); lantern(u, 3.75, z, 1.05)
        for d in (-1, 1): tube([(u, 3.0, z), (u + d * .25, 2.95, z), (u + d * .55, 3.1, z), (u + d * .62, 3.3, z)], .025, "iron", n=6); tube([(u, 3.3, z), (u + d * .2, 3.45, z), (u + d * .34, 3.32, z), (u + d * .26, 3.2, z)], .014, "iron", n=5); lantern(u + d * .62, 3.35, z, .95)
        for j in range(4):
            x = s * (5.4 + j * 2.35); lathe([(.2, 0), (.2, .12), (.16, .16), (.14, .7), (.17, .74), (.17, .8), (.12, .9), (.001, .96)], 14, x, 0, 5.4, "trim", "lm")
            if j < 3: tube(sag((x, .74, 5.4), (x + s * 2.35, .74, 5.4), .22, 14), .02, "iron", n=5)
    for x, z, h, r, k in ((-17.8, 14.5, 3.7, 1.75, 1), (-18.2, 21, 3.9, 1.9, 2), (-17.6, 28, 3.6, 1.7, 3), (18.2, 27.5, 3.8, 1.85, 4)): tree(x, z, h, r, k)
    for x, z, a in ((16.6, 13.2, .2), (17.4, 17.2, .5), (14.2, 16.0, .9), (18.6, 21.0, .1)): parasol(x, z, 1.55, a)
    for s in (-1, 1):                                  # lamps on iron brackets between the arches
        for z in (9.2, 20.8, 32.4):
            X = s * 24; q = -s; tube([(X, 4.6, z), (X + q * .9, 4.75, z)], .022, "iron", n=6); tube([(X, 4.1, z), (X + q * .35, 4.25, z), (X + q * .6, 4.7, z)], .015, "iron", n=5); lantern(X + q * .85, 3.86, z, 1.0)
    for z in (6.5, 24.5): tube(sag((-24, 11.8, z), (24, 11.4, z + 1.2), .9, 26), .014, "cable", n=4)
    R = random.Random(4)
    for i in range(26): a = R.random() * TAU; d = R.random() ** .6 * 3.2; pigeon(-6.5 + math.cos(a) * d, .01, 13 + math.sin(a) * d * .8, R.random() * TAU, 1 if R.random() < .4 else 0)
    for x, y, z in ((-9.9, 14.05, .42), (-9.5, 14.05, .4), (5.1, 20.0, .5), (12.4, 14.05, .5), (-15.4, 23.0, 3.0), (18.0, 23.0, 3.0), (18.5, 23.0, 3.05), (2.1, 12.05, 2.12), (-3.2, 12.05, 2.12)): pigeon(x, y, z, R.uniform(-1, 1))


def everything():
    nave(); tower(-1); tower(1); square()
    # the body of the church behind the facade, so that light and shadow behave
    box(.5, 20, 34, -13.2, 0, -17.6, "wall", bevel=0, imp=.3); box(.5, 20, 34, 13.2, 0, -17.6, "wall", bevel=0, imp=.3)


def game():
    """The church and the furniture of its square for the game. The houses around are plain blocks on the footprints of the
    game's own street plan: they shade the church and reflect light, but are not exported."""
    nave(); tower(-1); tower(1)
    box(.5, 20, 34, -13.2, 0, -17.6, "wall", "oc", 0); box(.5, 20, 34, 13.2, 0, -17.6, "wall", "oc", 0)
    for x0, x1, z0, z1, h in ((-60, -21.8, -30, .5, 15), (21.8, 36, -30, .5, 15), (-60, -11, 19.5, 41, 17), (-60, 1, 41, 70, 17), (19.5, 60, 21.5, 70, 15), (5.5, 19.5, 44, 70, 16)):
        box(x1 - x0, h, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, "wall", "oc", 0)
    box(160, .2, 140, 0, -.22, 30, "paving", "oc", 0)
    for s in (-1, 1):
        u = s * 11.4; z = 6.2; lathe([(.36, 0), (.36, .1), (.24, .2), (.2, .5), (.13, .62), (.1, .9), (.07, 1.1), (.06, 2.9), (.09, 2.95), (.06, 3.05), (.05, 3.6)], 14, u, 0, z, "iron"); lantern(u, 3.75, z, 1.05)
        for d in (-1, 1): tube([(u, 3.0, z), (u + d * .25, 2.95, z), (u + d * .55, 3.1, z), (u + d * .62, 3.3, z)], .025, "iron", n=6); tube([(u, 3.3, z), (u + d * .2, 3.45, z), (u + d * .34, 3.32, z), (u + d * .26, 3.2, z)], .014, "iron", n=5); lantern(u + d * .62, 3.33, z, .8)
        for j in range(4):
            x = s * (5.4 + j * 2.35); lathe([(.2, 0), (.2, .12), (.16, .16), (.14, .7), (.17, .74), (.17, .8), (.12, .9), (.001, .96)], 14, x, 0, 5.4, "trim", "lm")
            if j < 3: tube(sag((x, .74, 5.4), (x + s * 2.35, .74, 5.4), .22, 14), .02, "iron", n=5)
    for x, z, h, r, k in GAME_TREES: tree(x, z, h, r, k)
    for x, z, a in GAME_TABLES: parasol(x, z, 1.55, a)


GAME_TREES = ((-17.8, 14.5, 3.7, 1.75, 1), (-13.4, 16.4, 3.9, 1.8, 2), (19.8, 11.4, 3.8, 1.8, 4))
GAME_TABLES = ((14.6, 13.6, .2), (18.0, 16.4, .5), (14.4, 17.6, .9), (17.6, 20.0, .1))
GAME_PROPS = {"outdoor_table_chair_set_01": [(x, z, a * 3 + .4) for x, z, a in GAME_TABLES], "metal_trash_can": [(-12.6, 9.3, .3)], "standing_chalkboard_01": [(11.9, 12.2, -.5)]}
