"""Mesh helpers for the cathedral square. Axes are the game's: x right, y up, z towards the viewer, in metres.
Everything is collected in two soups: "lm" (large faces, lit from a baked light map) and "vc" (small parts, lit per vertex)."""
import math, random
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

PI, TAU = math.pi, math.tau
rnd = random.Random(687)
B = lambda x, y, z: (x, -z, y)                         # game axes to Blender axes
MATS = []                                              # material names, in order of use


class Soup:
    def __init__(self): self.v, self.f, self.m, self.imp, self.uv = [], [], [], [], []
    def add(self, verts, faces, mat, imp=1., uvs=None):
        if mat not in MATS: MATS.append(mat)
        k, n = MATS.index(mat), len(self.v)
        self.v += verts
        for i, f in enumerate(faces):
            self.f.append([n + a for a in f]); self.m.append(k); self.imp.append(imp)
            self.uv.append(uvs[i] if uvs else None)


SOUP = {"lm": Soup(), "vc": Soup(), "oc": Soup()}      # "oc" only blocks and reflects light while baking
STACK = [Matrix.Identity(4)]                           # current placement, in game axes


class at:
    """with at(x, y, z, turn): everything inside is placed there. turn is in radians around y."""
    def __init__(self, x=0, y=0, z=0, ry=0, s=1): self.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Scale(s, 4)
    def __enter__(self): STACK.append(STACK[-1] @ self.M)
    def __exit__(self, *a): STACK.pop()


def put(verts, faces, mat, cls="lm", imp=1., uvs=None):
    M = STACK[-1]
    SOUP[cls].add([B(*(M @ Vector(v))) for v in verts], faces, mat, imp, uvs)


def box(w, h, d, x, y, z, mat, cls="lm", bevel=.018, imp=1., rx=0, ry=0, rz=0, taper=1.):
    """x and z are the centre, y is the foot."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        t = taper if v.co.y > 0 else 1
        v.co = Vector((v.co.x * w * t, v.co.y * h, v.co.z * d * t))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, w * .3, h * .3, d * .3), segments=2 if bevel > .01 else 1, profile=.6, affect="EDGES")
    R = Matrix.Translation((x, y + h / 2, z)) @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(rz, 4, "Z")
    bm.verts.index_update()
    put([tuple(R @ v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat, cls, imp); bm.free()


def plate(outer, holes, z0, z1, mat, cls="lm", imp=1., rim=False, back=False, reveal=None):
    """A wall panel facing +z at z1. Holes are lined back to z0."""
    loops = [outer] + holes; flat = [Vector((x, y, 0)) for l in loops for x, y in l]
    tris = tessellate_polygon([[Vector((x, y, 0)) for x, y in l] for l in loops])
    fix = []
    for a, b, c in tris:
        n = (flat[b] - flat[a]).cross(flat[c] - flat[a]).z
        if abs(n) > 1e-9: fix.append([a, b, c] if n > 0 else [a, c, b])
    put([(p.x, p.y, z1) for p in flat], fix, mat, cls, imp)
    if back: put([(p.x, p.y, z0) for p in flat], [f[::-1] for f in fix], mat, cls, imp)
    for k, l in enumerate(loops):
        if k == 0 and not rim: continue
        n = len(l); area = sum(l[i][0] * l[(i + 1) % n][1] - l[(i + 1) % n][0] * l[i][1] for i in range(n))
        v = [(x, y, z1) for x, y in l] + [(x, y, z0) for x, y in l]; fs = []
        for i in range(n):
            j = (i + 1) % n; q = [i, i + n, j + n, j]
            if (area > 0) != (k == 0): q = q[::-1]
            fs.append(q)
        put(v, fs, reveal if (reveal and k) else mat, cls, imp)


rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def arched(x, y, r, h, n=20):
    """Outline of an opening with a round head: x centre, y foot, r half width, h height of the straight sides."""
    return [(x - r, y), (x + r, y)] + [(x + r * math.cos(PI * i / n), y + h + r * math.sin(PI * i / n)) for i in range(n + 1)]
circle = lambda x, y, r, n=32: [(x + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n)) for i in range(n)]


def strip(rows, mat, cls="lm", imp=1., closed=False, flip=False):
    """Skin between rows of points."""
    n = len(rows[0]); v = [p for r in rows for p in r]; fs = []; k = len(rows)
    for j in range(k if closed else k - 1):
        for i in range(n - 1):
            a, b = j * n + i, ((j + 1) % k) * n + i; q = [a, b, b + 1, a + 1]
            P = [Vector(v[t]) for t in q]
            if ((P[2] - P[0]).cross(P[3] - P[1])).length < 1e-10: continue
            fs.append(q[::-1] if flip else q)
    put(v, fs, mat, cls, imp)


def mould(path, prof, y, mat, cls="lm", closed=False, imp=1.):
    """Sweeps a profile [(out, up)] along a plan path [(x, z)] with mitred corners. Out is to the right of travel along +x: +z."""
    n = len(path); rows = []
    for i in range(n):
        p = Vector(path[i]); d = []
        for a, b in ((i - 1, i), (i, i + 1)):
            if closed or (a >= 0 and b < n):
                e = Vector(path[b % n]) - Vector(path[a % n]); e.normalize(); d.append(Vector((-e.y, e.x)))
        m = d[0] if len(d) == 1 else (d[0] + d[1]) / max(.2, 1 + d[0].dot(d[1]))
        rows.append([(p.x + m.x * o, y + u, p.y + m.y * o) for o, u in prof])
    strip(rows, mat, cls, imp, closed)


def archmould(x, y, r, prof, z, mat, cls="lm", a0=0, a1=PI, n=28, foot=0, imp=1.):
    """Sweeps a profile [(outwards from r, forwards from z)] around an arch, with straight feet of length foot."""
    rows = []
    pts = [(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    ray = lambda a, dy=0: [(x + math.cos(a) * (r + o), y + math.sin(a) * (r + o) + dy, z + f) for o, f in prof]
    if foot: rows.append(ray(a0, -foot))
    rows += [ray(a) for a in pts]
    if foot: rows.append(ray(a1, -foot))
    strip(rows, mat, cls, imp, flip=True)


def lathe(prof, n, x, y, z, mat, cls="vc", imp=1., sx=1, sz=1, a0=0, a1=TAU):
    """prof: [(radius, height)] from the bottom up."""
    full = abs(a1 - a0 - TAU) < 1e-6; k = n if full else n + 1
    rows = [[(x + sx * r * math.sin(a0 + (a1 - a0) * i / n), y + h, z + sz * r * math.cos(a0 + (a1 - a0) * i / n)) for r, h in prof] for i in range(k)]
    strip(rows, mat, cls, imp, closed=full)


def tube(pts, r, mat, cls="vc", n=6, r2=None):
    P = [Vector(p) for p in pts]; rows = []; up = Vector((0, 1, 0))
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(up if abs(d.y) < .95 else Vector((1, 0, 0))).normalized(); t = s.cross(d); q = r if r2 is None else r + (r2 - r) * i / (len(P) - 1)
        rows.append([tuple(p + q * (math.cos(TAU * k / n) * s + math.sin(TAU * k / n) * t)) for k in range(n + 1)])
    strip(rows, mat, cls)


def ball(r, x, y, z, mat, cls="vc", n=12, sx=1, sy=1, sz=1):
    lathe([(max(1e-4, r * math.sin(PI * i / (n // 2 + 2))), -sy * r * math.cos(PI * i / (n // 2 + 2))) for i in range(n // 2 + 3)], n, x, y, z, mat, cls, sx=sx, sz=sz)


sag = lambda a, b, drop, n=10: [tuple(Vector(a).lerp(Vector(b), i / n) - Vector((0, drop * 4 * (i / n) * (1 - i / n), 0))) for i in range(n + 1)]


def ressaut(x0, x1, pils, out, z=0):
    """Plan path along x that steps forward around pilasters [(centre, width)]."""
    p = [(x0, z)]
    for c, w in sorted(pils):
        a, b = max(x0, c - w / 2), min(x1, c + w / 2)
        if a <= x0 + 1e-6: p = [(x0, z + out)]
        else: p += [(a, z), (a, z + out)]
        if b >= x1 - 1e-6: p += [(x1, z + out)]; return p
        p += [(b, z + out), (b, z)]
    return p + [(x1, z)]
