"""Builds the photoreal test of St John's square.

  Blender -b --factory-startup --python-exit-code 1 --python tools/cathedral/build.py -- preview out.png [samples]
  Blender -b --factory-startup --python-exit-code 1 --python tools/cathedral/build.py -- bake [quality 0..1]
  Blender -b --factory-startup --python-exit-code 1 --python tools/cathedral/build.py -- game [quality 0..1] [folder]

preview renders the reference photo's view in Cycles. bake calculates the light and writes experiments/cathedral/assets.
game does the same for the church alone, in the light and street plan of the game; tools/cathedral/pack-game.sh keeps the files the game loads.
Sources are CC0 files from polyhaven.com in experiments/cathedral/source."""
import sys, os, json, gzip, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from shapes import *
import model

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SRC, OUT = ROOT + "/experiments/cathedral/source", ROOT + "/experiments/cathedral/assets"
ARGS = sys.argv[sys.argv.index("--") + 1:]
GAME = ARGS[0] == "game"; GAME_OUT = ROOT + "/public/world/malta/stjohns"
SUN = np.array([.359, .66, .661] if GAME else [-.53, .7415, .41]); SUN /= np.linalg.norm(SUN)          # towards the sun, game axes; as in the reference photo
SUN_E = np.array([4.75, 4.45, 3.85])                                    # irradiance measured from the sky photograph, slightly warmed
t0 = time.time(); say = lambda *a: print("[%5.1f]" % (time.time() - t0), *a, flush=True)

# name: (source, metres per tile, tint, roughness, metal) - or a plain colour (linear) when there is no source
LOOK = {
    "wall": ("sandstone_blocks_08", 2.2, (.69, .61, .49), .9, 0), "trim": ("beige_wall_002", 2.0, (.69, .615, .505), .88, 0), "steps": ("beige_wall_002", 2.0, (.50, .42, .31), .7, 0),
    "white": ("beige_wall_002", 2.4, (.82, .79, .72), .8, 0), "plaster": ("beige_wall_002", 3.0, (.62, .52, .36), .95, 0), "paving": ("rectangular_paving", 3.2, (.47, .43, .37), .62, 0),
    "wood": ("dark_paneled_wood", 1.4, None, .5, 0), "bronze": ("green_metal_rust", 1.0, (.10, .19, .145), .62, .25), "green": ("green_metal_rust", 1.6, (.022, .085, .045), .5, 0),
    "red": ("green_metal_rust", 1.6, (.17, .022, .018), .5, 0), "blue": ("green_metal_rust", 1.6, (.03, .075, .16), .5, 0), "whitepaint": ("green_metal_rust", 2.0, (.68, .67, .62), .55, 0),
    "roof": (None, 1, (.42, .37, .3), .95, 0), "dark": (None, 1, (.012, .011, .01), .9, 0), "iron": (None, 1, (.018, .018, .019), .48, .6), "lead": (None, 1, (.07, .075, .08), .5, .5),
    "brass": (None, 1, (.55, .38, .14), .3, 1), "glass": (None, 1, (.018, .022, .026), .06, 0), "woodframe": (None, 1, (.055, .022, .014), .55, 0), "dial": (None, 1, (.8, .79, .75), .4, 0),
    "dialring": (None, 1, (.16, .09, .05), .5, 0), "lampglass": (None, 1, (.6, .57, .48), .2, 0), "leaf": (None, 1, (.045, .1, .022), .45, 0), "bark": (None, 1, (.16, .13, .1), .9, 0), "soil": (None, 1, (.05, .035, .025), 1, 0),
    "canvas": (None, 1, (.72, .66, .54), .85, 0), "cable": (None, 1, (.03, .03, .03), .6, 0), "pigeon": (None, 1, (.2, .21, .24), .7, 0), "pigeondark": (None, 1, (.055, .065, .08), .5, 0), "redleg": (None, 1, (.35, .08, .06), .6, 0),
}


def pixels(img): a = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(img.size[1], img.size[0], 4)
def image(name, a, flt=True):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=flt, alpha=True)
    if flt: im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], -1).astype(np.float32).ravel() if a.shape[2] == 3 else a.astype(np.float32).ravel()); im.update(); return im


def sky(half=True):
    """The photographed sky without its sun, turned so the sun was where SUN points. Returned in three.js layout, bottom row first."""
    im = bpy.data.images.load(SRC + "/sky.hdr"); a = pixels(im)[..., :3].copy(); h, w = a.shape[:2]; bpy.data.images.remove(im)
    if half: a = a.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3)); h, w = a.shape[:2]
    l = a.mean(-1); j, i = np.unravel_index(l.argmax(), l.shape)
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot(yy - j, (xx - i) * np.cos((j / h - .5) * PI)) * 1024 / h; ring = (r > 14) & (r < 22); a = np.minimum(a, 14.); hot = r < 15; a[hot] = np.median(a[ring], 0)
    u = math.atan2(SUN[2], SUN[0]) / TAU + .5; return np.roll(a, int(round(u * w - i)), 1)


def leaves(n=512):
    """Four twigs of glossy ficus leaves: colour with alpha, drawn leaf by leaf."""
    rng = np.random.default_rng(5); C = np.zeros((n, n, 4), np.float32); C[..., :3] = (.045, .09, .025); h = n // 2; yy, xx = np.mgrid[0:h, 0:h] / h - .5
    for q in range(4):
        tile = C[(q // 2) * h:(q // 2 + 1) * h, (q % 2) * h:(q % 2 + 1) * h]
        for i in range(17):
            a = i * 2.4 + rng.random() * .5; d = .06 + .25 * (1 - i / 17) + .02 * rng.random(); L, W = .15 + .03 * rng.random(), .052 + .012 * rng.random(); cx, cy = math.cos(a) * d, math.sin(a) * d; b = a + rng.normal(0, .35)
            u, v = (xx - cx) * math.cos(b) + (yy - cy) * math.sin(b), -(xx - cx) * math.sin(b) + (yy - cy) * math.cos(b); t = np.clip((u + L) / (2 * L), 0, 1); w = W * np.sin(PI * t ** .85) ** .8; m = (np.abs(u) < L) & (np.abs(v) < w)
            g = rng.uniform(.75, 1.35); col = np.array([.05, .115, .024]) * g + np.array([.03, .03, 0]) * (rng.random() < .2); shade = 1 + .5 * (v / np.maximum(w, 1e-4)) * (1 if rng.random() < .5 else -1) * .5; rib = np.exp(-(v / .0035) ** 2) * .5
            c = col[None, None] * shade[..., None] + rib[..., None] * np.array([.07, .1, .03]); tile[m, :3] = c[m]; tile[m, 3] = 1
        s = np.hypot(xx, yy) < .012; tile[s] = (.1, .08, .04, 1)
    return C


def materials():
    done = {}
    for name in MATS:
        if name in done or name.startswith("prop:"): continue
        src, size, tint, rough, metal = LOOK[name]; m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; b.inputs["Metallic"].default_value = metal
        if src:
            t = N.new("ShaderNodeTexImage"); path = f"{SRC}/{src}/Diffuse.jpg"; t.image = bpy.data.images.load(path, check_existing=True); uv = N.new("ShaderNodeUVMap"); uv.uv_map = "uv"; K.new(uv.outputs[0], t.inputs[0])
            if tint:                                   # move the scan's average to the colour wanted, keep its variation
                a = pixels(t.image)[::8, ::8, :3]; lin = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); k = np.array(tint) / lin.mean((0, 1)); TINT[name] = [float(x) for x in k]
                mix = N.new("ShaderNodeVectorMath"); mix.operation = "MULTIPLY"; mix.inputs[1].default_value = k; K.new(t.outputs[0], mix.inputs[0]); K.new(mix.outputs[0], b.inputs["Base Color"])
            else: TINT[name] = [1, 1, 1]; K.new(t.outputs[0], b.inputs["Base Color"])
            n = N.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{SRC}/{src}/nor_gl.jpg", check_existing=True); n.image.colorspace_settings.name = "Non-Color"; q = N.new("ShaderNodeNormalMap"); q.uv_map = "uv"; K.new(uv.outputs[0], n.inputs[0]); K.new(n.outputs[0], q.inputs["Color"]); K.new(q.outputs[0], b.inputs["Normal"]) if MODE == "preview" else None
            b.inputs["Roughness"].default_value = rough
        else: TINT[name] = [float(x) for x in tint]; b.inputs["Base Color"].default_value = (*tint, 1); b.inputs["Roughness"].default_value = rough
        if name == "leaf":
            t = N.new("ShaderNodeTexImage"); t.image = LEAF; K.new(t.outputs["Color"], b.inputs["Base Color"]); K.new(t.outputs["Alpha"], b.inputs["Alpha"]); uv = N.new("ShaderNodeUVMap"); uv.uv_map = "uv"; K.new(uv.outputs[0], t.inputs[0])
        done[name] = m
    return done
TINT, PROP = {}, {}


def props():
    """Scanned CC0 props, each with its own texture. Joined into the vertex-lit soup as ordinary faces."""
    P = {"outdoor_table_chair_set_01": [(16.6, 13.2, .4), (17.4, 17.2, 1.4), (14.2, 16.0, 2.2), (18.6, 21.0, 3.0)], "metal_trash_can": [(-12.6, 9.3, .3)], "water_manhole_cover": [(3.4, 15.2, .4), (-9, 24, 1.2)], "standing_chalkboard_01": [(12.6, 12.0, -.35)], "marble_bust_01": [(0, .16, 0)]}
    if GAME: P = model.GAME_PROPS
    for name, where in P.items():
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{SRC}/{name}/{name}.gltf"); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update()
        parts = []; clean = lambda n: "prop:" + n.split(".")[0] if name != "marble_bust_01" else "bronze"
        for o in new:
            if o.type != "MESH": continue
            me = o.data; W = o.matrix_world; uvl = me.uv_layers[0].data; parts.append(([W @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons], [[tuple(uvl[i].uv) for i in p.loop_indices] for p in me.polygons], np.array([p.material_index for p in me.polygons]), [clean(q.name) for q in me.materials]))
            for q in me.materials: TINT[clean(q.name)] = TINT.get(clean(q.name), [1, 1, 1]); q.use_fake_user = True; PROP.setdefault(clean(q.name), q)
        lo = min(v.z for p in parts for v in p[0])
        for a, b, c in where:
            for V, F, U, I, Q in parts:
                if name == "marble_bust_01":
                    with at(a, 20.3, b + .5, 0, 5.0): put([(v.x, v.z - lo, -v.y) for v in V], F, "bronze", "vc")
                else:
                    with at(a, .0 if "manhole" not in name else -.035, b, c): 
                        for q, mat in enumerate(Q): pick = np.nonzero(I == q)[0]; put([(v.x, v.z - lo, -v.y) for v in V], [F[i] for i in pick], mat, "vc", 1, [U[i] for i in pick])
        for o in new: bpy.data.objects.remove(o)


def mesh(key, mats):
    S = SOUP[key]; me = bpy.data.meshes.new(key); me.from_pydata(S.v, [], S.f); used = sorted(set(S.m)); slot = {m: i for i, m in enumerate(used)}
    for m in used: me.materials.append(mats[MATS[m]])
    me.polygons.foreach_set("material_index", [slot[m] for m in S.m]); me.polygons.foreach_set("use_smooth", [True] * len(S.f))
    nv = len(me.loops); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); li = np.empty(nv, np.int32); me.loops.foreach_get("vertex_index", li)
    no = np.empty(len(S.f) * 3); me.polygons.foreach_get("normal", no); no = no.reshape(-1, 3); st = np.array([len(f) for f in S.f]); pf = np.repeat(np.arange(len(S.f)), st); n = np.abs(no[pf]); p = co[li]; ax = n.argmax(1)
    size = np.array([(LOOK[MATS[m]][1] if MATS[m] in LOOK else 1) for m in S.m])[pf]; sg = np.sign(np.take_along_axis(no[pf], ax[:, None], 1))[:, 0]
    # box mapping in metres, Blender axes: x right, y away, z up
    uv = np.where((ax == 0)[:, None], np.stack([p[:, 1] * sg, p[:, 2]], 1), np.where((ax == 1)[:, None], np.stack([-p[:, 0] * sg, p[:, 2]], 1), p[:, :2])) / size[:, None]
    k = 0
    for f, u in zip(S.f, S.uv):
        if u: uv[k:k + len(f)] = u
        k += len(f)
    l = me.uv_layers.new(name="uv"); l.data.foreach_set("uv", uv.astype(np.float32).ravel()); at_ = me.attributes.new("imp", "FLOAT", "FACE"); at_.data.foreach_set("value", S.imp); me.validate(clean_customdata=False); me.set_sharp_from_angle(angle=math.radians(38))
    o = bpy.data.objects.new(key, me); bpy.context.collection.objects.link(o); say(key, len(me.vertices), "vertices", sum(len(p.vertices) - 2 for p in me.polygons), "triangles"); return o


def light(sun=True, world=True):
    sc = bpy.context.scene; W = bpy.data.worlds.new("sky"); sc.world = W; W.use_nodes = True; N, K = W.node_tree.nodes, W.node_tree.links; e = N.new("ShaderNodeTexEnvironment"); e.image = image("skyimg", np.roll(SKY, SKY.shape[1] // 2, 1)); K.new(e.outputs[0], N["Background"].inputs[0]); N["Background"].inputs[1].default_value = 1
    L = bpy.data.lights.new("sun", "SUN"); L.angle = math.radians(.6); L.energy = float(SUN_E.max()); L.color = tuple(SUN_E / SUN_E.max()); o = bpy.data.objects.new("sun", L); bpy.context.collection.objects.link(o); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(B(*SUN)).to_track_quat("Z", "Y"); return o, W


def cycles(samples):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    sc.cycles.device = "GPU"; sc.cycles.samples = samples; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 8; return sc


MODE = ARGS[0]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
SKY = sky(); LC = leaves(); LEAF = image("leafimg", np.dstack([np.where(LC[..., :3] <= .0031308, LC[..., :3] * 12.92, 1.055 * np.maximum(LC[..., :3], 1e-6) ** (1 / 2.4) - .055), LC[..., 3]]), False)
(model.game if GAME else model.everything)(); say("modelled"); props(); mats = materials()
for m in MATS:
    if m.startswith("prop:"): mats[m] = PROP[m]
LM, VC = mesh("lm", mats), mesh("vc", mats); sun, world = light()
if GAME: mesh("oc", mats); OUT = ARGS[2] if len(ARGS) > 2 else GAME_OUT

if MODE == "preview":
    sc = cycles(int(ARGS[2]) if len(ARGS) > 2 else 48); c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = 1440, 960
    eye, look, lens = {"ref": ((-.6, 1.7, 33), (-.3, 16.5, 0), 24), "wide": ((3, 1.9, 40), (0, 11, 0), 20), "portal": ((-7, 1.7, 13), (0, 7.5, 0), 26), "side": ((9, 1.7, 30), (-22, 6, 14), 22)}[ARGS[3] if len(ARGS) > 3 else "ref"]
    o.location = B(*eye); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(B(*look)) - Vector(B(*eye))).to_track_quat("-Z", "Y"); c.lens = lens
    sc.view_settings.view_transform = "AgX"; sc.view_settings.exposure = -.9; sc.cycles.use_denoising = True; sc.render.filepath = os.path.abspath(ARGS[1]); bpy.ops.render.render(write_still=True); say("rendered")
elif MODE == "sky":
    import bake; bake.sky(globals(), OUT)
else:
    import bake; bake.run(globals())
