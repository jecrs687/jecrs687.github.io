"""Repairs the original Emma and writes public/film/emma.bin.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 --python tools/emma/build.py -- [output.bin]
    python3 tools/pack-world.py          # the island reads its copy of emma.bin from public/world/world.pack

The original model (read from git, commit SOURCE) is a soup of loose triangles with a blurry painted texture: it cracks, tears
at the elbows, has mitten hands and glasses without temples. This keeps its shape and its hair, and rebuilds what is broken:
the soup is wrapped into one closed surface (dilate, fill, erode on a distance grid), cut into head, T-shirt, trousers and
shoes, and thinned into facets. Arms, hands and glasses are modelled anew on the original's measurements.
The hair keeps its dark facets. The light grey ones, which were scalp in the old texture, take the colour of their neighbours,
and a closed dark layer just under the shards leaves no gap to look through.
The joints are the ones the poses and props in public/film/emma.js were made for: keep BONES. Units are metres; Emma stands on
y = 0 and looks along +z. The face and the capybara are painted at run time on the "face" and "print" parts.
"""
import json, os, struct, subprocess, sys, tempfile
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "public/film/emma.bin"
V = lambda *a: np.array(a, dtype=np.float64)
rng = np.random.default_rng(687)

# ---------- skeleton ----------
BONES = [("body", None, (0, 0, 0)), ("hips", "body", (0, .3594, -.0238)), ("chest", "hips", (0, .44272, -.0238)), ("neck", "chest", (0, .59745, -.0238)), ("head", "neck", (0, .65101, 0))]
for k, s in (("L", -1), ("R", 1)):
    BONES += [("shoulder." + k, "chest", (s * .17854, .54984, -.03571)), ("elbow." + k, "shoulder." + k, (s * .24757, .44867, -.03571)), ("hand." + k, "elbow." + k, (s * .31184, .35345, -.03571)),
              ("thigh." + k, "hips", (s * .07141, .32964, -.0238)), ("knee." + k, "thigh." + k, (s * .0857, .18681, -.01785)), ("foot." + k, "knee." + k, (s * .10117, .05589, 0))]
BI = {b[0]: i for i, b in enumerate(BONES)}
J = {b[0]: V(*b[2]) for b in BONES}

# ---------- distance fields; p is an (..., 3) array ----------
length = lambda v: np.sqrt((v * v).sum(-1))
clip01 = lambda v: np.clip(v, 0, 1)
def step(a, b, x): t = clip01((x - a) / (b - a)); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def rot(axis, a):
    c, s = np.cos(a), np.sin(a)
    return {"x": V((1, 0, 0), (0, c, -s), (0, s, c)), "y": V((c, 0, s), (0, 1, 0), (-s, 0, c)), "z": V((c, -s, 0), (s, c, 0), (0, 0, 1))}[axis]
def ell(p, c, r, R=None):
    q = p - V(*c)
    if R is not None: q = q @ R
    r = V(*r); k0 = length(q / r); k1 = length(q / (r * r)); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
def cone(p, a, b, ra, rb):      # a capsule whose radius goes from ra to rb
    a, b = V(*a), V(*b); d = b - a; t = clip01(((p - a) @ d) / (d @ d)); return length(p - a - t[..., None] * d) - (ra + (rb - ra) * t)
def rbox(p, c, h, r, R=None):
    q = p - V(*c)
    if R is not None: q = q @ R
    q = np.abs(q) - (V(*h) - r); return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r

# ---------- meshing ----------
class Grid:
    def __init__(self, lo, hi, h, fn):
        self.lo, self.h = V(*lo), h
        n = np.ceil((V(*hi) - self.lo) / h).astype(int) + 1
        ax = [self.lo[i] + h * np.arange(n[i]) for i in range(3)]
        self.v = fn(np.stack(np.meshgrid(*ax, indexing="ij"), -1))
    def at(self, p):
        q = (p - self.lo) / self.h; i = np.clip(np.floor(q).astype(int), 0, np.array(self.v.shape) - 2); f = clip01(q - i); o = 0
        for c in np.ndindex(2, 2, 2):
            o = o + self.v[i[:, 0] + c[0], i[:, 1] + c[1], i[:, 2] + c[2]] * np.prod([f[:, k] if c[k] else 1 - f[:, k] for k in range(3)], 0)
        return o
    def grad(self, p, e=None):
        e = e or self.h; g = np.stack([self.at(p + d) - self.at(p - d) for d in np.eye(3) * e], -1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def surface_nets(g):
    v, s = g.v, g.v < 0; n = np.array(v.shape); total, count = np.zeros((*(n - 1), 3)), np.zeros(n - 1)
    corners = list(np.ndindex(2, 2, 2)); cut = lambda c: tuple(slice(c[k], n[k] - 1 + c[k]) for k in range(3))
    for a in corners:
        for k in range(3):
            if a[k]: continue
            b = tuple(1 if j == k else a[j] for j in range(3)); va, vb = v[cut(a)], v[cut(b)]; m = (va < 0) != (vb < 0)
            t = np.where(m, va / np.where(m, va - vb, 1), 0)
            for j in range(3): total[..., j] += m * (a[j] + (t if j == k else 0))
            count += m
    on = count > 0; idx = -np.ones(n - 1, int); idx[on] = np.arange(on.sum()); cells = np.argwhere(on); pts = g.lo + g.h * (cells + total[on] / count[on][:, None]); quads = []
    for k in range(3):
        a, b = (k + 1) % 3, (k + 2) % 3; lo = [slice(None)] * 3; hi = [slice(None)] * 3; lo[k], hi[k] = slice(0, -1), slice(1, None)
        s0, s1 = s[tuple(lo)], s[tuple(hi)]; e = np.argwhere(s0 != s1); e = e[(e[:, a] > 0) & (e[:, b] > 0) & (e[:, a] < n[a] - 1) & (e[:, b] < n[b] - 1)]
        c = [e.copy() for _ in range(4)]; c[1][:, a] -= 1; c[2][:, a] -= 1; c[2][:, b] -= 1; c[3][:, b] -= 1
        q = np.stack([idx[tuple(x.T)] for x in c], 1); flip = ~s0[tuple(e.T)]; q[flip] = q[flip][:, ::-1]; quads.append(q)
    return pts, np.concatenate(quads)

def decimate(pts, faces, ratio):
    me = bpy.data.meshes.new("m"); me.from_pydata(pts.tolist(), [], faces.tolist()); ob = bpy.data.objects.new("m", me); bpy.context.collection.objects.link(ob)
    if ratio < 1: m = ob.modifiers.new("d", "DECIMATE"); m.ratio = ratio; m.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    p = np.empty(len(ev.vertices) * 3); ev.vertices.foreach_get("co", p); t = np.empty(len(ev.loop_triangles) * 3, int); ev.loop_triangles.foreach_get("vertices", t)
    bpy.data.objects.remove(ob); return p.reshape(-1, 3), t.reshape(-1, 3)

rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def mixc(a, b, t): return a + (b - a) * np.asarray(t)[..., None]
PARTS = {}
def add(part, p, n, c, w, t, uv=None):
    """w: {bone: weight array}. Keeps the four strongest bones of each vertex."""
    W = np.zeros((len(p), len(BONES)))
    for b, x in w.items(): W[:, BI[b]] += x
    si = np.argsort(-W, 1)[:, :4]; sw = np.take_along_axis(W, si, 1); sw /= sw.sum(1, keepdims=True); si[sw < 1e-4] = 0
    PARTS.setdefault(part, []).append(dict(p=p, n=n, c=np.broadcast_to(c, p.shape), si=si, sw=sw, t=t, uv=uv))
def sculpt(part, fn, lo, hi, h, tris, color, weights, shade=None, ao=(.035, .5), smooth=None):
    g = Grid(lo, hi, h, fn); pts, quads = surface_nets(g); p, t = decimate(pts, quads, min(1, tris / (2 * len(quads))))
    for _ in range(3): p = p - g.at(p)[:, None] * g.grad(p)
    n = g.grad(p, smooth or h * .8); c = color(p, n) if callable(color) else np.broadcast_to(rgb(color), p.shape).copy()
    a = np.ones(len(p))
    for f in [g] + (shade or []):                     # soft contact shadows, baked into the colour
        for d in (ao[0] * .4, ao[0]): a = np.minimum(a, 1 - ao[1] * clip01(1 - (f.at(p + n * d) if f is not g else g.at(p + n * d)) / d))
    c = c * (a[:, None] ** V(.85, 1, 1.05)); add(part, p, n, c, weights(p), t); print(f"  {part}: {len(p)} verts, {len(t)} tris"); return g, p, n, t
def tube(part, path, radius, color, weights, seg=8):  # a swept tube with rounded ends
    path = np.asarray(path, float); r = np.broadcast_to(radius, len(path)).astype(float); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    path = np.concatenate([[path[0] - T[0] * r[0] * .7], path, [path[-1] + T[-1] * r[-1] * .7]]); r = np.concatenate([[r[0] * .35], r, [r[-1] * .35]]); T = np.concatenate([T[:1], T, T[-1:]])
    up = V(0, 1, 0) if abs(T[0][1]) < .9 else V(0, 0, 1); P, N = [], []
    for c, d, q in zip(path, T, r):
        u = np.cross(d, up); u /= np.linalg.norm(u); w = np.cross(u, d); up = w; A = np.arange(seg) * 2 * np.pi / seg; m = np.cos(A)[:, None] * u + np.sin(A)[:, None] * w; P.append(c + m * q); N.append(m)
    n = len(path); f = []
    for i in range(n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; f += [(a, a + seg, b), (b, a + seg, b + seg)]
    P, N = np.concatenate(P), np.concatenate(N); N[:seg] = N[:seg] * .4 - T[0]; N[-seg:] = N[-seg:] * .4 + T[-1]; N /= np.linalg.norm(N, axis=1, keepdims=True)
    for e, d in ((0, -1), (n - 1, 1)):
        P = np.concatenate([P, [path[e]]]); N = np.concatenate([N, [T[e] * d]]); k = len(P) - 1
        for j in range(seg): a, b = e * seg + j, e * seg + (j + 1) % seg; f.append((a, b, k) if d < 0 else (b, a, k))
    f = np.array(f); fn = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); bad = (fn * N[f].mean(1)).sum(1) < 0; f[bad] = f[bad][:, ::-1]
    add(part, P, N, np.broadcast_to(rgb(color), P.shape).copy(), weights(P), f)

only = lambda b: (lambda p: {b: np.ones(len(p))})

# ---------- the original ----------
SOURCE = "8643760"
git = lambda f: subprocess.check_output(["git", "show", f"{SOURCE}:public/film/{f}"])
raw = git("emma.bin"); size = struct.unpack("<I", raw[:4])[0]; OLD, BASE = json.loads(raw[4:4 + size]), 4 + size
with tempfile.TemporaryDirectory() as d:
    f = os.path.join(d, "emma.jpg"); open(f, "wb").write(git("emma.jpg")); im = bpy.data.images.load(f); tw, th = im.size; px = np.empty(tw * th * 4, "f4"); im.pixels.foreach_get(px)
TEX = px.reshape(th, tw, 4)[::-1, :, :3] * 255                          # first row = top of the picture
def arr(e, k, t, n): return np.frombuffer(raw, t, e[k][1], BASE + e[k][0]).reshape(-1, n)
def original(name):
    e = OLD["parts"][name]; lo, hi = V(*e["min"]), V(*e["max"]); return e, lo + (arr(e, "pos", "<i2", 3).astype(float) + 32768) / 65535 * (hi - lo), arr(e, "idx", "<u2", 3).astype(int)
def texel(uv): return TEX[np.clip(((1 - uv[:, 1]) * th).astype(int), 0, th - 1), np.clip((uv[:, 0] * tw).astype(int), 0, tw - 1)]
_e, BP, BT = original("body"); BUV = arr(_e, "uv", "<u2", 2) / 65535
BC = np.mean([texel((BUV[BT] * V(*w)[None, :, None]).sum(1)) for w in ((1/3, 1/3, 1/3), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7))], 0); BM = BP[BT].mean(1)

def wrap(P, T, lo, hi, h, r, fill=None, blur=2):
    """One closed surface around loose triangles: grow by r (closing every gap under 2r), fill the inside, shrink back by r."""
    lo = V(*lo); n = np.ceil((V(*hi) - lo) / h).astype(int) + 1; near = np.zeros(n, bool); tri = P[T]
    m = max(2, int(np.ceil(np.linalg.norm(tri - np.roll(tri, 1, 1), axis=2).max() / h)))
    big = np.linalg.norm(tri - np.roll(tri, 1, 1), axis=2).max(1)
    for lim, k in ((.012, int(.012 / h) + 2), (9, m)):
        S = tri[(big <= lim) & (big > (.012 if lim > 1 else -1))]
        for a in range(k + 1):
            for b in range(k + 1 - a):
                q = np.round(((S * V(a, b, k - a - b)[None, :, None]).sum(1) / k - lo) / h).astype(int); q = q[((q >= 0) & (q < n)).all(1)]; near[tuple(q.T)] = True
    def grow(x):
        y = x.copy()
        for a in range(3):
            u = np.moveaxis(x, a, 0); v = np.moveaxis(y, a, 0); v[1:] |= u[:-1]; v[:-1] |= u[1:]
        return y
    for _ in range(int(r / h * 1.8) + 2): near = grow(near)
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    def dist(tree, mask):
        d = np.full(mask.shape, 9.); d[mask] = [tree.find_nearest(q)[3] for q in G[mask].tolist()]; return d
    d = dist(BVHTree.FromPolygons(P.tolist(), T.tolist()), near)
    if fill is not None: d = np.minimum(d, np.maximum(fill(G), 0))
    free = d > r; out = np.zeros(n, bool); out[0] = out[-1] = out[:, 0] = out[:, -1] = out[:, :, 0] = out[:, :, -1] = True; out &= free
    while True:
        nxt = grow(out) & free
        if (nxt == out).all(): break
        out = nxt
    f = np.where(out, np.minimum(d - r, h * 2), -np.abs(np.minimum(d, r * 2) - r) - 1e-5); g = Grid.__new__(Grid); g.lo, g.h, g.v = lo, h, f; p, q = surface_nets(g)
    band = np.abs(f) < 1; dd = dist(BVHTree.FromPolygons(p.tolist(), q.tolist()), band); f = np.where(out, dd, -dd) + r
    for _ in range(blur):
        for a in range(3): u = np.moveaxis(f, a, 0); u[1:-1] = (u[:-2] + 2 * u[1:-1] + u[2:]) / 4
    g.v = f; return lambda q: g.at(q.reshape(-1, 3)).reshape(q.shape[:-1])
_tree = BVHTree.FromPolygons(BP.tolist(), BT.tolist())
def painted(p):                                                       # the original's own colour at the nearest point
    out = []
    for q in p.tolist():
        c, _, i, _ = _tree.find_nearest(q); A, B, C = BP[BT[i]]; a, b, v = B - A, C - A, V(*c) - A; aa, ab, bb, va, vb = a @ a, a @ b, b @ b, v @ a, v @ b; k = max(aa * bb - ab * ab, 1e-18); s, t = (bb * va - ab * vb) / k, (aa * vb - ab * va) / k; out.append((1 - s - t) * BUV[BT[i, 0]] + s * BUV[BT[i, 1]] + t * BUV[BT[i, 2]])
    return texel(np.array(out))

# ---------- head: the original face and ears, closed at the top and back where only hair used to be ----------
SKIN, FLUSH = rgb("#d09a78"), rgb("#c97f68")
dark, blue = BC.max(1) < 70, BC[:, 2] > BC[:, 0] + 14
iris = np.minimum(length((BM - V(-.083, .834, 0))[:, :2]), length((BM - V(.088, .838, 0))[:, :2])) < .036
face_t = BT[(BM[:, 1] > .635) & (BM[:, 1] < 1.0) & ~blue & (~dark | (iris & (BM[:, 2] < .215))) & (BM[:, 2] > -.1) & (np.abs(BM[:, 0]) < .214)]
SKULL = V(0, .915, -.02)
print("head"); _head = wrap(BP, face_t, (-.33, .58, -.3), (.33, 1.18, .3), .0052, .0125, fill=lambda p: smin(ell(p, SKULL, (.212, .205, .2)), ell(p, (0, .79, .035), (.165, .125, .145)), .05), blur=9)
def face(p): return smin(_head(p), cone(p, (0, .8, .196), (0, .777, .214), .009, .0165), .022)
def HEAD(p):                                                           # with ears where the original had flat flaps
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); R = rot("y", -.5) @ rot("z", -.14)
    d = smax(ell(q, (.238, .812, -.02), (.021, .06, .042), R), -ell(q, (.262, .817, -.004), (.014, .038, .023), R), .013); return smin(face(p), d, .014)
def head_color(p, n):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    c = mixc(np.broadcast_to(SKIN, p.shape), FLUSH, .3 * np.exp(-(((x - .125) / .045) ** 2 + ((y - .745) / .03) ** 2)) * (z > .05)); return mixc(c, FLUSH, .25 * np.exp(-((x / .035) ** 2 + ((y - .775) / .022) ** 2)) * (z > .18) + .25 * step(.225, .27, x))
neck = lambda p: cone(p, (0, .55, -.022), (0, .72, -.012), .062, .056)
neck_w = lambda p: (lambda a, b: {"chest": 1 - a, "neck": a * (1 - b), "head": a * b})(step(.56, .61, p[:, 1]), step(.61, .68, p[:, 1]))
_, hp, hn, ht = sculpt("skin", HEAD, (-.32, .6, -.28), (.32, 1.16, .29), .0052, 3000, head_color, only("head"), ao=(.02, .1), smooth=.011)
sculpt("skin", neck, (-.09, .47, -.11), (.09, .8, .08), .008, 200, lambda p, n: mixc(np.broadcast_to(SKIN, p.shape), rgb("#b0765a"), .5 * step(.6, .66, p[:, 1])), neck_w, ao=(.02, .1))
FACE = dict(x0=-.2, y0=.64, size=.4)                                   # what the page paints on: the front of the head again, a hair's breadth out
ok = (hn[:, 2] > .1) & (hp[:, 2] > .02) & (np.abs(hp[:, 0]) < .199) & (hp[:, 1] < 1.03); tri = ht[ok[ht].all(1)]; used, inv = np.unique(tri, return_inverse=True)
fp = hp[used] + hn[used] * .0014; add("face", fp, hn[used], np.full(fp.shape, 255.), only("head")(fp), inv.reshape(-1, 3), uv=np.stack([(fp[:, 0] - FACE["x0"]) / FACE["size"], (fp[:, 1] - FACE["y0"]) / FACE["size"]], 1))

# ---------- hair: the original shards, their cracks pulled shut, over a dark closed layer of the same shape ----------
_e, P, Tr = original("hair"); C = arr(_e, "col", "u1", 3).astype(float)
def weld(P, T, tol):                                                   # corners closer than tol become one point
    u, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); root = np.arange(len(u)); from mathutils import kdtree; k = kdtree.KDTree(len(u)); [k.insert(q, i) for i, q in enumerate(u.tolist())]; k.balance()
    done = np.zeros(len(u), bool)
    for i in range(len(u)):
        if done[i]: continue
        near = [j for _, j, _ in k.find_range(u[i].tolist(), tol) if not done[j]]; done[near] = True; root[near] = i; u[i] = u[near].mean(0)
    return u[root[inv]]
Q = weld(P, Tr, .0055); tri = Q[Tr]; col = C[Tr].mean(1)
n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = np.linalg.norm(n, axis=1) / 2; edge = np.linalg.norm(tri - np.roll(tri, 1, 1), axis=2).max(1); thin = 2 * area / np.maximum(edge, 1e-9)
_, inv = np.unique(np.round(tri.reshape(-1, 3), 5), axis=0, return_inverse=True); vt = inv.reshape(-1, 3); lab = np.arange(vt.max() + 1)
while True:                                                            # islands of touching facets
    m = lab[vt].min(1); new = lab.copy(); np.minimum.at(new, vt.ravel(), np.repeat(m, 3))
    if (new == lab).all(): break
    lab = new
island = np.bincount(lab[vt[:, 0]], area, len(lab))[lab[vt[:, 0]]]; mid = tri.mean(1); beside = (mid[:, 2] > .0) & (mid[:, 1] < .885)
keep = (area > 6e-6) & (thin > .0022) & (island > np.where(beside, .004, 2.5e-4)) & ~((mid[:, 1] < .885) & ((HEAD(mid) < .006) | ((mid[:, 2] > .035) & (np.abs(mid[:, 0]) > .15)))); print("  hair: kept", keep.sum(), "of", len(Tr), "facets"); tri, n, col = tri[keep], n[keep], col[keep]
n /= np.linalg.norm(n, axis=1, keepdims=True); mid = tri.mean(1)
def nearest(at, k):                                                   # for each point: its k nearest neighbours among the points at
    from mathutils import kdtree; t = kdtree.KDTree(len(at)); [t.insert(q, i) for i, q in enumerate(at.tolist())]; t.balance(); return lambda p: np.array([[i for _, i, _ in t.find_n(q, k)] for q in p.tolist()])
def linear(c): c = c / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
grey = linear(col) @ V(.2126, .7152, .0722) > .03                     # light squares left by the old painted texture: they take the tone of the dark facets around them
col[grey] = col[~grey][nearest(mid[~grey], 6)(mid[grey])].mean(1); print("  hair:", grey.sum(), "grey facets darkened")

# the shape of the hair as seen from the middle of the head: how far out it reaches in every direction
print("hair"); HAIR = wrap(P, Tr, (-.36, .6, -.37), (.36, 1.27, .34), .0065, .013, blur=1); CORE = V(0, .93, -.02)
def reach(fn, u):                                                     # from outside inwards, the first point inside fn
    r = np.arange(.40, .1, -.002); q = np.stack([fn(CORE + u * x) for x in r]) < 0; return np.where(q.any(0), r[q.argmax(0)], 0)
def scalp(u): az = np.abs(np.arctan2(u[:, 0], u[:, 2])); q = CORE + u * reach(HEAD, u)[:, None]; return q[:, 1] > np.interp(az, [0, .6, 1., 1.3, 1.7, 2., 2.4, 3.15], [.987, .977, .94, .9, .895, .8, .705, .69])
i = np.arange(16000) + .5; y = 1 - i / 8000; a = i * np.pi * (1 + 5 ** .5); ALL = np.stack([np.sqrt(1 - y * y) * np.cos(a), y, np.sqrt(1 - y * y) * np.sin(a)], 1)
near = nearest(ALL, 37)(ALL)                                          # a round patch of directions, about 6 cm wide on the hair
out, skull = reach(HAIR, ALL), reach(HEAD, ALL); hairy = (out > skull + .004) | scalp(ALL); out = np.maximum(out, skull)
closed = out[near].max(1)[near].min(1)                                # dents and cracks narrower than the patch are filled
inside = hairy[near].mean(1) > .97; inner = np.where(inside, closed[near[:, :19]].min(1) - .004, reach(face, ALL) - .012)
most = np.where(inside, closed[near].mean(1) + .012, 9)               # the fringe and the ends keep their length

# shards that stick out like loose paper are pulled in to the others, and all of them face outwards
def pulled(p):
    d = p - CORE; r = length(d); u = d / r[:, None]; return CORE + u * np.minimum(r, most[nearest(ALL, 1)(u)[:, 0]])[:, None]
far = length(tri.reshape(-1, 3) - pulled(tri.reshape(-1, 3))) > 0; print("  hair:", far.sum(), "of", len(far), "corners pulled in"); tri = pulled(tri.reshape(-1, 3)).reshape(-1, 3, 3)
n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); mid = tri.mean(1); inward = (n * (mid - CORE)).sum(1) < 0; tri[inward], n[inward] = tri[inward][:, ::-1], -n[inward]
add("hair", tri.reshape(-1, 3), np.repeat(n, 3, 0), np.repeat(col, 3, 0), only("head")(tri.reshape(-1, 3)), np.arange(len(tri) * 3).reshape(-1, 3))

# under them one closed dark layer: a faceted ball drawn in to just below the shards, so a crack shows hair and never skin or sky
def ball(f):
    g = (1 + 5 ** .5) / 2; c = np.array([(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)], float)
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    P, T = [], []
    for a, b, d in faces:
        at = {}
        for i in range(f + 1):
            for j in range(f + 1 - i): at[i, j] = len(P); P.append((c[a] * (f - i - j) + c[b] * i + c[d] * j) / f)
        for i in range(f):
            for j in range(f - i):
                T.append((at[i, j], at[i + 1, j], at[i, j + 1]))
                if i + j < f - 1: T.append((at[i + 1, j], at[i + 1, j + 1], at[i, j + 1]))
    P = np.array(P); P /= np.linalg.norm(P, axis=1, keepdims=True); u, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); return u, inv.ravel()[np.array(T)]
u, t = ball(12); own = np.random.default_rng(12); u += own.normal(size=u.shape) * .018; u /= np.linalg.norm(u, axis=1, keepdims=True); i = nearest(ALL, 1)(u)[:, 0]; p = CORE + u * inner[i][:, None]
t = t[inside[i][t].any(1)]; tri = p[t]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True); tone = own.random(len(t))[:, None]; print("  hair:", len(t), "facets in the closed layer")
add("hair", tri.reshape(-1, 3), np.repeat(n, 3, 0), np.repeat(rgb("#15161a") + (rgb("#2b2b30") - rgb("#15161a")) * tone, 3, 0), only("head")(tri.reshape(-1, 3)), np.arange(len(t) * 3).reshape(-1, 3))

# ---------- glasses: the original round black frame, with temples that reach the ears; and the thick black brows ----------
print("glasses"); INK = "#121214"
def front(x, y, lift):                                                 # the first point of the face seen from the front, plus lift
    z = np.linspace(.3, .05, 126); d = HEAD(np.stack([np.full(126, x), np.full(126, y), z], 1)); return V(x, y, z[np.argmax(d < 0)] + lift)
for s in (-1, 1):
    A = np.linspace(0, 2 * np.pi, 29); ring = np.stack([s * .098 + .0605 * np.cos(A), .8215 + .0605 * np.sin(A), .2305 - .11 * np.abs(s * .098 + .0605 * np.cos(A))], 1); tube("gloss", ring, .0082, INK, only("head"), 8)
    e = V(s * .156, .848, .2135); hinge = V(s * .19, .848, .188); tube("gloss", [e, (e + hinge) / 2 + V(0, 0, .004), hinge], .0095, INK, only("head"), 8)
    side = [hinge]
    for z, y in zip(np.linspace(.15, -.025, 7), (.849, .851, .854, .858, .863, .868, .872)):   # the temple rests on the side of the head and hooks over the ear
        x = np.linspace(.33, .1, 116); d = face(np.stack([s * x, np.full(116, y), np.full(116, z)], 1)); side.append(V(s * max(.19, x[np.argmax(d < 0)] + .005), y, z))
    side.append(side[-1] + V(0, -.02, -.035)); tube("gloss", side, .0062, INK, only("head"), 8)
tube("gloss", [V(-.041, .842, .2235), V(-.02, .85, .2285), V(0, .8525, .2305), V(.02, .85, .2285), V(.041, .842, .2235)], .0078, INK, only("head"), 8)

# ---------- arms and hands ----------
AHEAD, SLEEVE, HEM = V(0, 0, .02), .049, .349
def arm_w(k):
    S, E, H = J["shoulder." + k], J["elbow." + k], J["hand." + k]; u, w = (E - S) / length(E - S), (H - E) / length(H - E)
    def f(p): a = step(-.028, .028, (p - E) @ (u + w) / 2); b = step(-.042, .016, (p - H) @ w); return {"shoulder." + k: 1 - a, "elbow." + k: a * (1 - b), "hand." + k: a * b}
    return f
print("arms")
for k, s in (("L", -1), ("R", 1)):
    S, E, H = J["shoulder." + k], J["elbow." + k], J["hand." + k]; d = (H - E) / length(H - E); z = V(0, 0, 1); side = np.cross(z, d) * s   # d: down the arm, z: toward the thumb, side: back of the hand
    palm = H + d * .036; Rm = np.stack([d, z, side], 1)
    fingers = [(palm + d * .018 + z * o, palm + d * (.018 + l) + z * o * 1.55 - side * .012, r) for o, l, r in ((.0255, .045, .0098), (.0088, .052, .0102), (-.0088, .048, .0099), (-.0255, .037, .009))]
    thumb = (H + d * .018 + z * .02, H + d * .046 + z * .056 - side * .008, .0106)
    def limb(p, S=S, E=E, H=H, d=d, palm=palm, Rm=Rm, fingers=fingers, thumb=thumb):
        o = smin(cone(p, S, E, .037, .0355), cone(p, E, H, .0365, .0265), .02); o = smin(o, ell(p, palm, (.032, .036, .0195), Rm), .02)
        for a, b, r in fingers: o = smin(o, cone(p, a, b, r, r * .88), .0035)
        return smax(smin(o, cone(p, *thumb[:2], thumb[2] * 1.15, thumb[2] * .9), .012), SLEEVE - .03 - (p - S) @ ((E - S) / length(E - S)), .004)
    pts = np.array([S, E, H, H + d * .12, thumb[1]]); lo, hi = pts.min(0) - .055, pts.max(0) + .055
    def arm_color(p, n, H=H, d=d): return mixc(np.broadcast_to(SKIN, p.shape), FLUSH, .22 * step(.05, .085, (p - H) @ d))
    sculpt("skin", lambda p, f=limb: f(p - AHEAD), lo + AHEAD, hi + AHEAD, .0036, 1150, arm_color, arm_w(k), ao=(.012, .3))

# ---------- clothes: the original outline, closed, then cut at the hem, the sleeves and the ankles ----------
print("clothes"); CLOTHES = wrap(BP, BT[BM[:, 1] < .66], (-.37, -.03, -.17), (.37, .7, .19), .005, .009, blur=2, fill=lambda p: np.minimum(ell(p, (0, .64, -.02), (.11, .05, .1)), cone(p, (0, .42, -.02), (0, .6, -.02), .07, .06)))   # the fill plugs the open neck
def torso(p):
    t = clip01((p[..., 1] - .34) / .25); w = .15 + .014 * np.sin(t * 3.1); q = p - V(0, .47, -.02); q = q / np.stack([w / .15, np.ones_like(t), np.ones_like(t)], -1)
    d = rbox(q, (0, 0, 0), (.15, .142, .104), .085); return smin(d, cone(p, (-.115, .562, -.03), (.115, .562, -.03), .05, .05), .05)
def past(p, k): S, E = J["shoulder." + k], J["elbow." + k]; return (p - S) @ ((E - S) / length(E - S)) - SLEEVE   # how far beyond the end of the sleeve
def armside(p, s): return s * p[..., 0] > .145 + .13 * np.maximum(0, .466 - p[..., 1])      # the sleeve, not the side of the shirt
TEE, TEE_D = rgb("#20375f"), rgb("#172746")
def tee(p):
    d = smax(CLOTHES(p), HEM - p[..., 1], .006)
    for k, s in (("L", -1), ("R", 1)):
        S, E = J["shoulder." + k], J["elbow." + k]; u = (E - S) / length(E - S); mine = armside(p, s); cut = smax(smin(d, cone(p - AHEAD, S, E, .053, .056), .02), past(p, k), .005); cut = smax(cut, -smax(cone(p - AHEAD, S, E + u * .06, .044, .046), -past(p, k) - .022, .004), .004); d = np.where(mine, cut, d)
    return smax(smax(d, p[..., 1] - .622, .01), -cone(p, (0, .6, -.02), (0, .8, -.01), .066, .09), .006)
def tee_w(p):
    w, rest = {}, np.ones(len(p))
    for k in "LR":
        S, E = J["shoulder." + k], J["elbow." + k]; u = (E - S) / length(E - S); a = step(-.03, .032, torso(p) - cone(p, S, E, .055, .062)) * step(-.03, .05, (p - S) @ u) * (np.sign(p[:, 0]) == np.sign(S[0])); w["shoulder." + k] = a; rest = rest - a
    c = step(.36, .47, p[:, 1]); w["chest"] = rest * c; w["hips"] = rest * (1 - c); return w
def tee_color(p, n):
    hem = step(HEM + .012, HEM + .009, p[:, 1])
    for k, s in (("L", -1), ("R", 1)): hem = np.maximum(hem, step(-.012, -.009, past(p, k)) * armside(p, s))
    return mixc(np.broadcast_to(TEE, p.shape), TEE_D, .6 * hem)
TG, tp, tn, tt = sculpt("cloth", tee, (-.33, .3, -.15), (.33, .66, .17), .005, 1300, tee_color, tee_w, ao=(.025, .4))
A = np.linspace(0, 2 * np.pi, 41); tube("cloth", np.stack([.0665 * np.cos(A), .607 - .012 * np.sin(A), -.019 + .0665 * np.sin(A)], 1), .0075, "#172746", only("chest"))
ok = (tn[:, 2] > .3) & (np.abs(tp[:, 0]) < .13) & (tp[:, 1] > HEM + .012) & (tp[:, 1] < .6); tri = tt[ok[tt].all(1)]; used, inv = np.unique(tri, return_inverse=True); pp = tp[used] + tn[used] * .0012
PRINT = dict(x0=-.106, y0=.362, size=.212); add("print", pp, tn[used], np.full(pp.shape, 255.), tee_w(pp), inv.reshape(-1, 3), uv=np.stack([(pp[:, 0] - PRINT["x0"]) / PRINT["size"], (pp[:, 1] - PRINT["y0"]) / PRINT["size"]], 1))
def trousers_w(p):
    y = p[:, 1]; t = step(.375, .285, y); r = step(-.022, .022, p[:, 0]); w = {"hips": 1 - t}
    for k, s in (("L", 1 - r), ("R", r)):
        T, K = J["thigh." + k], J["knee." + k]; u = (K - T) / length(K - T); a = step(-.036, .036, (p - K) @ u); w["thigh." + k] = t * s * (1 - a); w["knee." + k] = t * s * a
    return w
ANKLE = .066
def legs(p): return smax(smax(CLOTHES(p) + .003 * step(HEM - .012, HEM + .004, p[..., 1]), p[..., 1] - .372, .008), ANKLE - .012 - p[..., 1], .006) + np.where(np.abs(p[..., 0]) > .19, .05, 0)
def soft(p, c, r, k=24):                                              # average the paint over a small ball: no speckles
    d = rng.normal(size=(k, 3)); d *= (r * rng.random(k) ** .33 / np.linalg.norm(d, axis=1))[:, None]; return np.mean([c(p + q) for q in d], 0)
sculpt("cloth", legs, (-.2, .03, -.15), (.2, .4, .15), .005, 1000, lambda p, n: np.clip(soft(p, painted, .02), 20, 62) * V(1, 1, 1.06), trousers_w, ao=(.03, .4))
print("shoes")
for k, s in (("L", -1), ("R", 1)):
    shoe = lambda p, s=s: smax(CLOTHES(p), p[..., 1] - ANKLE - .012, .008) + np.where(s * p[..., 0] < .002, .05, 0)
    def shoe_color(p, n):
        c = np.clip(soft(p, painted, .009, 16).mean(1), 40, 190)[:, None]; return mixc(np.broadcast_to(c, p.shape) * V(.98, 1, 1.03), rgb("#cfd0cc"), .85 * step(.027, .022, p[:, 1]))
    x = sorted((s * .0, s * .2)); sculpt("cloth", shoe, (x[0], -.03, -.13), (x[1], .1, .18), .0042, 620, shoe_color, only("foot." + k), ao=(.012, .3))

# ---------- pack: [u32 header length][JSON header][typed arrays] ----------
head, blob = {"bones": [dict(name=n, parent=q, pos=list(map(float, p))) for n, q, p in BONES], "parts": {}, "height": 1.22, "face": [0, .7998, .238], "faceUV": FACE}, bytearray()
def put(a): 
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size)]
for name, L in PARTS.items():
    o = np.cumsum([0] + [len(x["p"]) for x in L]); cat = lambda k: np.concatenate([x[k] for x in L]); p = cat("p"); lo, hi = p.min(0), p.max(0); hi = np.maximum(hi, lo + 1e-5); idx = np.concatenate([x["t"] + b for x, b in zip(L, o)])
    sw = np.floor(cat("sw") * 255).astype(int); sw[:, 0] += 255 - sw.sum(1); n = cat("n"); n = n / np.linalg.norm(n, axis=1, keepdims=True); big = len(p) > 65535
    e = dict(count=len(p), min=lo.tolist(), max=hi.tolist(), pos=put((np.round((p - lo) / (hi - lo) * 65535) - 32768).astype("<i2")), nrm=put(np.round(n * 127).astype("i1")), col=put(np.clip(np.round(cat("c")), 0, 255).astype("u1")), si=put(cat("si").astype("u1")), sw=put(sw.astype("u1")), idx=put(idx.astype("<u4" if big else "<u2").ravel()), idx32=big)
    if L[0]["uv"] is not None: e["uv"] = put(np.round(clip01(cat("uv")) * 65535).astype("<u2"))
    head["parts"][name] = e
h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
open(OUT, "wb").write(struct.pack("<I", len(h)) + h + blob)
print("wrote", OUT, len(blob) // 1024, "KB,", sum(e["count"] for e in head["parts"].values()), "verts,", sum(e["idx"][1] for e in head["parts"].values()) // 3, "tris; top", max(e["max"][1] for e in head["parts"].values()))
