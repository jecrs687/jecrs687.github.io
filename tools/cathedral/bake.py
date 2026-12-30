"""Light baking and export for build.py. Everything is written in linear light, then packed into 8 bits for the browser."""
import gzip, json, math, os, subprocess
import bpy
import numpy as np

EMAX = 14.                                             # brightest stored irradiance; the stored value is its square root


def run(G):
    say, LM, VC, sun, world, OUT, SRC, SUN, SUN_E, MATS, TINT, LOOK, PROP = (G[k] for k in "say LM VC sun world OUT SRC SUN SUN_E MATS TINT LOOK PROP".split()); image, pixels, cycles = G["image"], G["pixels"], G["cycles"]
    q = float(G["ARGS"][1]) if len(G["ARGS"]) > 1 else 1.; os.makedirs(OUT, exist_ok=True); sc = cycles(64); sc.cycles.use_denoising = False; sc.render.bake.margin = 6; sc.render.bake.margin_type = "EXTEND"; sc.render.bake.use_clear = True
    for m in bpy.data.materials:                       # only matte light is stored; shine is added while playing
        if m.node_tree and "Principled BSDF" in m.node_tree.nodes:
            b = m.node_tree.nodes["Principled BSDF"]
            for k in ("Metallic", "Specular IOR Level"):
                for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
                b.inputs[k].default_value = 0
            for l in list(b.inputs["Normal"].links): m.node_tree.links.remove(l)
    unwrap(LM, G["SOUP"]["lm"], say)
    W = world.node_tree.nodes["Background"].inputs[1]

    def aim(img):
        for m in LM.data.materials:
            N = m.node_tree.nodes; t = N.get("target") or N.new("ShaderNodeTexImage"); t.name = "target"; t.image = img; N.active = t; [setattr(n, "select", False) for n in N]; t.select = True
    def select(o): [x.select_set(False) for x in bpy.data.objects]; o.select_set(True); bpy.context.view_layer.objects.active = o
    def light(s, w): sun.hide_render = not s; W.default_value = w
    def bake(o, size, spp, kind, filt=None):
        sc.cycles.samples = max(1, int(spp)); select(o); kw = dict(type=kind); kw.update(pass_filter=filt) if filt else None
        if o is LM:
            im = image("bake", np.zeros((size, size, 3), np.float32)); aim(im); LM.data.uv_layers.active = LM.data.uv_layers["lm"]; bpy.ops.object.bake(**kw); a = pixels(im)[..., :3].copy(); bpy.data.images.remove(im); return a
        me = o.data; c = me.color_attributes.get("bake") or me.color_attributes.new("bake", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color = c; bpy.ops.object.bake(target="VERTEX_COLORS", **kw); a = np.empty(len(c.data) * 4, np.float32); c.data.foreach_get("color", a); return a.reshape(-1, 4)[:, :3].copy()

    big, small = (4096, 2048) if q >= .5 else (2048, 1024); out = {}
    for key, o in (("lm", LM), ("vc", VC)):
        if key == "vc":                                # leaf cards are baked at their corners, where the picture is see-through: make them evenly half solid instead
            for m in VC.data.materials:
                if m.name.split(".")[0] != "leaf": continue
                for n in m.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED": [m.node_tree.links.remove(l) for k in ("Alpha", "Base Color") for l in list(n.inputs[k].links)]; n.inputs["Alpha"].default_value = .5; n.inputs["Base Color"].default_value = (.06, .12, .03, 1)
        light(False, 1); skyl = bake(o, small, 768 * q, "DIFFUSE", {"DIRECT"}); say(key, "sky light")
        light(True, 1); ind = bake(o, small, 1536 * q, "DIFFUSE", {"INDIRECT"}); say(key, "bounced light")
        light(True, 0); d = bake(o, big, 96 * q, "DIFFUSE", {"DIRECT"}); n = bake(o, big, 1, "NORMAL") * 2 - 1; say(key, "sun")
        s = np.array([SUN[0], -SUN[2], SUN[1]]); cos = (n * s).sum(-1); lit = d.mean(-1) * math.pi / float((SUN_E).mean()); vis = np.where(cos > .04, lit / np.maximum(cos, .04), 0); out[key] = (np.maximum(skyl + ind, 0) * math.pi, np.clip(vis, 0, 1))
        say(key, "irradiance mean", out[key][0].mean((0, 1) if key == "lm" else 0), "p99", np.percentile(out[key][0], 99), "sunlit share", float((out[key][1] > .5).mean()))
    E, vis = out["vc"]; st = np.empty(len(VC.data.polygons), np.int32); VC.data.polygons.foreach_get("loop_total", st); at = np.concatenate([[0], np.cumsum(st)[:-1]])
    lum = E.mean(-1); top = np.repeat(np.maximum.reduceat(lum, at), st); low = lum < .4 * top                # corners buried in a neighbour would drag black into the face
    good = np.where(low, 0, 1.); cnt = np.repeat(np.maximum(np.add.reduceat(good, at), 1), st); mean = np.stack([np.repeat(np.add.reduceat(E[:, c] * good, at), st) / cnt for c in range(3)], 1); mv = np.repeat(np.add.reduceat(vis * good, at), st) / cnt
    out["vc"] = (np.where(low[:, None], mean * .55, E), np.where(lum < .1 * top, mv, vis)); say("vc corners freed", int(low.sum()))
    # where dirt gathers: crevices, and the wall under a ledge
    keep = list(LM.data.materials); m = bpy.data.materials.new("dirt"); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); e, o = N.new("ShaderNodeEmission"), N.new("ShaderNodeOutputMaterial"); K.new(e.outputs[0], o.inputs[0]); c = N.new("ShaderNodeCombineColor"); K.new(c.outputs[0], e.inputs[0])
    a = N.new("ShaderNodeAmbientOcclusion"); a.samples = 16; a.inputs["Distance"].default_value = .4; K.new(a.outputs["AO"], c.inputs[0]); up = N.new("ShaderNodeAmbientOcclusion"); up.samples = 16; up.inputs["Distance"].default_value = 2.2; v = N.new("ShaderNodeCombineXYZ"); v.inputs[2].default_value = 1; g = N.new("ShaderNodeNewGeometry"); mx = N.new("ShaderNodeVectorMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = (.45,) * 3; K.new(g.outputs["Normal"], mx.inputs[0]); K.new(v.outputs[0], mx.inputs[2]); K.new(mx.outputs[0], up.inputs["Normal"]); K.new(up.outputs["AO"], c.inputs[1]); lip = N.new("ShaderNodeAmbientOcclusion"); lip.samples = 16; lip.inputs["Distance"].default_value = .2; K.new(mx.outputs[0], lip.inputs["Normal"]); K.new(lip.outputs["AO"], c.inputs[2])   # and the top lip of a ledge, where rain feeds a black crust
    for i in range(len(keep)): LM.data.materials[i] = m
    dirt = bake(LM, small, 64 * q, "EMIT"); say("dirt", dirt.mean((0, 1)))
    for i, k in enumerate(keep): LM.data.materials[i] = k

    E, vis = out["lm"]; 
    save(OUT + "/light", np.sqrt(np.clip(E / EMAX, 0, 1)), 93); save(OUT + "/sun", np.dstack([vis] * 3), 85); save(OUT + "/dirt", np.dstack([dirt[..., 0], 1 - dirt[..., 1], 1 - dirt[..., 2]]), 88)
    sky(G, OUT); textures(OUT, SRC, LOOK, MATS, PROP, G); geometry(OUT, LM, VC, out["vc"], MATS, TINT, LOOK, SUN, SUN_E, say)
    for f in sorted(os.listdir(OUT)): print("%8.0f KB  %s" % (os.path.getsize(OUT + "/" + f) / 1e3, f))


def unwrap(LM, soup, say):
    me = LM.data; bpy.context.view_layer.objects.active = LM; LM.select_set(True); l = me.uv_layers.new(name="lm"); me.uv_layers.active = l
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
    l = me.uv_layers["lm"]; uv = np.empty(len(me.loops) * 2, np.float32); l.data.foreach_get("uv", uv); st = np.array([p.loop_total for p in me.polygons]); imp = np.empty(len(st), np.float32); me.attributes["imp"].data.foreach_get("value", imp)
    l.data.foreach_set("uv", (uv.reshape(-1, 2) * np.repeat(imp, st)[:, None]).astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=.0012, shape_method="CONCAVE" if False else "AABB"); bpy.ops.object.mode_set(mode="OBJECT"); say("unwrapped")


def save(path, a, quality, full=None, half=True):
    """a: bottom row first, 0..1. Writes path.webp and a half-size path-s.webp for phones."""
    im = bpy.data.images.new("out", a.shape[1], a.shape[0], alpha=a.shape[2] == 4); im.colorspace_settings.name = "Non-Color"; b = a if a.shape[2] == 4 else np.dstack([a, np.ones(a.shape[:2])]); im.pixels.foreach_set(np.clip(b, 0, 1).astype(np.float32).ravel()); im.filepath_raw = path + ".png"; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); webp(path + ".png", path, quality, a.shape[1], half); os.remove(path + ".png")


def webp(src, path, quality, w, half=True):
    exe = "/opt/homebrew/bin/cwebp"; cmd = [exe, "-quiet", "-m", "6", "-sharp_yuv", "-q", str(quality)]
    subprocess.run(cmd + [src, "-o", path + ".webp"], check=True)
    if half: subprocess.run(cmd + ["-resize", str(w // 2), "0", src, "-o", path + "-s.webp"], check=True)


def sky(G, OUT):
    a = G["sky"](False); h = a.shape[0]; a = a[int(h * .46875):]; t = a / (1 + a)   # only from just under the horizon up
    rng = np.random.default_rng(1); t = t + rng.normal(0, .0012, t.shape[:2])[..., None]   # a breath of noise hides the steps of 8 bits
    save(OUT + "/sky", np.sqrt(np.clip(t, 0, 1)), 95)


def textures(OUT, SRC, LOOK, MATS, PROP, G):
    done = set()
    for m in MATS:
        src = LOOK[m][0] if m in LOOK else None
        if src and src not in done:
            done.add(src)
            for a, b, q in (("Diffuse", "c", 84), ("nor_gl", "n", 86), ("arm", "r", 80)): im = bpy.data.images.load(f"{SRC}/{src}/{a}.jpg", check_existing=True); webp(f"{SRC}/{src}/{a}.jpg", f"{OUT}/{src}-{b}", q, im.size[0])
    for m, mat in PROP.items():
        if m == "bronze": continue
        for n in mat.node_tree.nodes:
            if n.type != "TEX_IMAGE" or not n.image or n.name == "target": continue
            f = os.path.basename(n.image.filepath or n.image.name); k = "c" if "diff" in f or "col" in f else "n" if "nor" in f else "r" if "arm" in f or "rough" in f else None
            if k:
                p = bpy.path.abspath(n.image.filepath_raw or n.image.filepath)
                if not os.path.exists(p): p = next((os.path.join(d, x) for d, _, fs in os.walk(SRC) for x in fs if x.startswith(os.path.splitext(f)[0])), None)
                if p: webp(p, f"{OUT}/{m[5:]}-{k}", 80, n.image.size[0])
                else: print("no file for", m, f)
    LC = G["LC"]; a = LC.copy(); a[..., :3] = np.sqrt(a[..., :3]); save(OUT + "/leaf", a, 88, half=False)


def geometry(OUT, LM, VC, light, MATS, TINT, LOOK, SUN, SUN_E, say):
    """One binary: for each soup, quantized vertices and indices sorted by material."""
    head = {"sun": SUN.tolist(), "sunE": SUN_E.tolist(), "emax": EMAX, "parts": [], "looks": {m: dict(src=LOOK[m][0], size=LOOK[m][1], rough=LOOK[m][3], metal=LOOK[m][4], tint=TINT[m], mean=LOOK[m][2]) if m in LOOK else dict(src=m[5:], tint=[1, 1, 1]) for m in MATS}}; blob = bytearray()
    def put(a):
        """Differences between neighbours, one byte plane after another: gzip then finds the repetition."""
        off = len(blob); a = np.ascontiguousarray(a); u = a.view({1: np.uint8, 2: np.uint16, 4: np.uint32}[a.itemsize]); d = u.copy(); d[1:] = u[1:] - u[:-1]; b = d.T.ravel().view(np.uint8).reshape(-1, a.itemsize).T
        blob.extend(b.tobytes()); blob.extend(b"\0" * (-len(blob) % 4)); return off
    for key, o in (("lm", LM), ("vc", VC)):
        me = o.data; me.calc_loop_triangles(); n = len(me.loops); get = lambda c, k, w, t=np.float32: (lambda a: (c.foreach_get(k, a), a)[1])(np.empty(len(c) * w, t)).reshape(-1, w)
        co = get(me.vertices, "co", 3); vi = get(me.loops, "vertex_index", 1, np.int32)[:, 0]; no = get(me.corner_normals, "vector", 3); uv = get(me.uv_layers["uv"].data, "uv", 2); tri = get(me.loop_triangles, "loops", 3, np.int32); tm = get(me.loop_triangles, "material_index", 1, np.int32)[:, 0]
        p = co[vi]; p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); lo, hi = p.min(0), p.max(0)
        P = np.round((p - lo) / (hi - lo) * 65535).astype(np.uint16); NN = np.round(no * 127).astype(np.int8); UV = uv.astype(np.float32)
        if key == "lm": X = np.round(np.clip(get(me.uv_layers["lm"].data, "uv", 2), 0, 1) * 65535).astype(np.uint16)
        else: E, vis = light; X = np.concatenate([np.round(np.sqrt(np.clip(E / EMAX, 0, 1)) * 255), np.round(vis * 255)[:, None]], 1).astype(np.uint8)
        # dearly repeated textures only need their fraction, so shift each triangle's uv near zero for half precision
        mat8 = np.zeros((n, 1), np.uint8); mat8[tri.ravel(), 0] = np.repeat(tm, 3)
        rec = np.concatenate([P.view(np.uint8).reshape(n, -1), NN.view(np.uint8).reshape(n, -1), np.round(UV * 4096).astype(np.int32).view(np.uint8).reshape(n, -1), mat8, X.view(np.uint8).reshape(n, -1)], 1); rec = np.ascontiguousarray(rec); _, first, inv = np.unique(rec.view(np.dtype((np.void, rec.shape[1])))[:, 0], return_index=True, return_inverse=True)
        order = np.argsort(tm, kind="stable"); I = inv.reshape(-1)[tri[order]].astype(np.uint32)
        seen, remap = np.unique(I.ravel(), return_index=True)[1], np.empty(len(first), np.uint32); s = I.ravel()[np.sort(seen)]; remap[s] = np.arange(len(s)); I = remap[I]; F = first[s]   # vertices in order of first use: better cache and compression
        PP = np.concatenate([P[F]], 1); NP = NN[F]; groups = []; tms = tm[order]; QUV = np.zeros((len(F), 2), np.int16)
        for i, m in enumerate(me.materials):
            w = np.nonzero(tms == i)[0]
            if len(w): own = mat8[F, 0] == i; k = max(1e-3, float(np.abs(UV[F][own]).max())) / 32767; QUV[own] = np.round(UV[F][own] / k); groups.append(dict(mat=next(k_ for k_ in MATS if m is _mat(k_, m)), start=int(w[0]) * 3, count=len(w) * 3, uv=k))
        head["parts"].append(dict(key=key, lo=lo.tolist(), hi=hi.tolist(), n=len(F), pos=put(PP), nor=put(NP), uv=put(QUV), ext=put(X[F]), idx=put(I.reshape(-1, 3)), ni=int(I.size), groups=groups)); say(key, len(F), "vertices out,", I.shape[0], "triangles")
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); raw = len(j).to_bytes(4, "little") + j + bytes(blob)
    with open(OUT + "/square.bin.gz", "wb") as f: f.write(gzip.compress(raw, 9, mtime=0))


NAMES = {}
def _mat(k, m): return m if NAMES.setdefault(m.name, m.name) in (k,) or (k.startswith("prop:") and k[5:] == m.name.split(".")[0]) else None
