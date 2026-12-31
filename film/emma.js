// Emma: the 3D character, its poses and the props it uses. Shared by the film (index.html + film.js) and the
// playground (emma.html). A classic script: load three.js first, then this, then the page's own script.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, to, k) => v + (to - v) * k;
// phones and low-memory devices get a lighter film
const LOW = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600 || (navigator.deviceMemory || 8) <= 4;
if (LOW) document.documentElement.classList.add("low");
THREE.ColorManagement.legacyMode = false;
const TAU = Math.PI * 2;
const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- textures ----
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function softDot(color) {
  return canvasTex(128, 128, (x, W) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, W); });
}

// ---- geometry helpers ----
let SEED = 1;
function jitter(geo, amount, seed = SEED++) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  const p = geo.attributes.position, rnd = mulberry32(seed), cache = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let o = cache.get(k); if (!o) cache.set(k, (o = [(rnd() - .5) * amount, (rnd() - .5) * amount, (rnd() - .5) * amount]));
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
  }
  geo.computeVertexNormals(); return geo;
}
function deform(geo, fn) { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
function mk(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
function ring(R, tb, m, seg = 32, arc = TAU) { const o = new THREE.Mesh(new THREE.TorusGeometry(R, tb, 8, seg, arc), m); o.castShadow = true; return o; }
function bar(a, b, r, m, seg = 8) {
  const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, .5, 0);
  const o = new THREE.Mesh(g, m); o.position.copy(a); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); o.castShadow = true; return o;
}
// ---- binary packs exported from Blender: [u32 header length][JSON header][typed arrays] ----
function readPack(buf) { const n = new DataView(buf).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base: 4 + n }; }
const typed = (buf, base, [off, len], T) => new T(buf, base + off, len);
function dequant(buf, base, e) {   // int16 positions over the part's bounding box -> float32
  const q = typed(buf, base, e.pos, Int16Array), out = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const k = i % 3; out[i] = e.min[k] + (q[i] + 32768) / 65535 * (e.max[k] - e.min[k]); }
  return out;
}
const SRGB_LUT = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const linearColors = u8 => Float32Array.from(u8, c => SRGB_LUT[c]);
const fetchBin = url => fetch(url).then(r => { if (!r.ok) throw new Error(url + " " + r.status); return r.arrayBuffer(); });

// ---------- Emma in 3D: the faceted model repaired by tools/emma/build.py, skinned to a small skeleton ----------
// emma.bin carries the joints and one skinned part per material: skin, hair, cloth and gloss (glasses) in plain vertex
// colours, and two decals painted here on canvases: the face and the capybara on the T-shirt. Bones rest unrotated — only
// the shoulders and hips turn to lie along the model's A-pose — so the pose functions below drive them with plain Euler
// angles, as pure functions of time.
const EMMA = { root: new THREE.Group(), rig: null, height: 1.22 };
// skin is shaded smooth and soft, with a touch of warm glow so its shadows stay gentle; everything else keeps its flat-cut facets
function softSkin(m) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.24, .16, .13);`);
  };
  return m;
}
// the original face, repainted sharp: big dark eyes, thick black brows and a small closed mouth. Drawn flat in metres
// (x to the viewer's right, y up) and projected onto the front of the head
const LASH = "#1a1210";
function paintOval(g, x, y, a, b, c, q = 0) { g.beginPath(); g.ellipse(x, y, a, b, q, 0, TAU); g.fillStyle = c; g.fill(); }
function paintCurve(g, w, c, x, y, ...q) { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < q.length; i += 4) g.quadraticCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3]); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
function paintShape(g, c, x, y, ...q) { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < q.length; i += 4) g.quadraticCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3]); g.fillStyle = c; g.fill(); }
// row: 0 open, 1 half closed, 2 closed, 3 squeezed shut with joy. A closed eye is only its lashes: the skin is underneath
function paintEyes(g, row) {
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * .087, .832); g.scale(s, 1);      // +x is toward the ear
    const lids = () => { g.beginPath(); g.moveTo(-.036, -.006); g.quadraticCurveTo(-.024, .033, .004, .033); g.quadraticCurveTo(.033, .031, .039, -.002); g.quadraticCurveTo(.026, -.03, .001, -.0305); g.quadraticCurveTo(-.026, -.029, -.036, -.006); };
    if (row > 1) { row > 2 ? paintCurve(g, .006, LASH, -.036, -.013, -.02, .016, .002, .017, .026, .016, .039, -.011) : paintCurve(g, .0056, LASH, -.037, -.007, -.02, -.0195, .002, -.02, .026, -.0185, .0415, -.004); g.restore(); continue; }
    const top = row ? .011 : .033;                             // the upper lid
    if (row) { g.save(); g.beginPath(); g.moveTo(-.037, -.005); g.quadraticCurveTo(-.024, top, .004, top); g.quadraticCurveTo(.033, top - .002, .0415, -.001); g.lineTo(.05, -.05); g.lineTo(-.05, -.05); g.clip(); }
    lids(); g.fillStyle = "#fbf1e8"; g.fill(); g.save(); g.clip();
    paintOval(g, 0, .002, .0275, .0295, "#17100d"); paintOval(g, 0, -.007, .0225, .0185, "#4a2f22"); paintOval(g, 0, -.013, .016, .0105, "#74503a"); paintOval(g, 0, .003, .0155, .0175, "#0d0908");
    paintOval(g, s * .0095, .0145, .0068, .0074, "#fff"); paintOval(g, -s * .0095, -.0115, .0032, .0032, "rgba(255,255,255,.75)");
    g.fillStyle = "rgba(50,28,20,.22)"; g.fillRect(-.05, .021, .1, .02); g.restore();
    if (row) g.restore();
    paintCurve(g, .0052, LASH, -.037, -.005, -.024, top, .004, top, .033, top - .002, .0415, -.001); paintCurve(g, .0015, "rgba(120,70,52,.5)", -.028, -.019, -.014, -.0305, .001, -.0305, .02, -.03, .034, -.012);
    g.restore();
  }
}
// cell: 0 closed, 1 a little open, 2 a smile
function paintMouth(g, cell) {
  if (cell === 1) {
    paintShape(g, "#5b2a26", -.031, .7155, 0, .7115, .031, .7155, .015, .7045, 0, .7045, -.015, .7045, -.031, .7155);
    paintShape(g, "#d98d80", -.028, .7125, 0, .7015, .028, .7125, .015, .6965, 0, .6965, -.015, .6965, -.028, .7125);
    paintShape(g, "#c4746a", -.034, .716, -.012, .7275, 0, .7235, .012, .7275, .034, .716, 0, .711, -.034, .716);
    paintCurve(g, .0018, "#8a453d", -.036, .717, -.03, .7145, -.02, .7142, 0, .7118, .02, .7142, .03, .7145, .036, .717);
    return;
  }
  if (cell === 2) {
    paintShape(g, "#c4746a", -.037, .7195, -.012, .7275, 0, .7225, .012, .7275, .037, .7195, 0, .708, -.037, .7195);
    paintShape(g, "#d98d80", -.034, .7175, 0, .7065, .034, .7175, .018, .6995, 0, .6995, -.018, .6995, -.034, .7175);
    paintCurve(g, .0022, "#8a453d", -.043, .7245, -.035, .7165, -.02, .7128, 0, .7088, .02, .7128, .035, .7165, .043, .7245);
    return;
  }
  g.beginPath(); g.moveTo(-.034, .716); g.quadraticCurveTo(-.012, .7275, 0, .7235); g.quadraticCurveTo(.012, .7275, .034, .716); g.quadraticCurveTo(0, .711, -.034, .716); g.fillStyle = "#c4746a"; g.fill();
  g.beginPath(); g.moveTo(-.031, .7155); g.quadraticCurveTo(0, .711, .031, .7155); g.quadraticCurveTo(.016, .7015, 0, .7015); g.quadraticCurveTo(-.016, .7015, -.031, .7155); g.fillStyle = "#d98d80"; g.fill();
  paintCurve(g, .0021, "#8a453d", -.037, .7185, -.03, .7145, -.02, .7142, 0, .7118, .02, .7142, .03, .7145, .037, .7185);
}
// A face that moves: the eyes in four rows and the mouth in three cells on one small sheet, as sharp as the painted face.
// The material picks a row and a cell and lifts the brows; emma/face.js of the game decides which.
function liveFace(m, { x0, y0, size }) {
  const k = (LOW ? 768 : 1280) / size, W = .32, H = .37;     // metres on the face: rows of .32 x .08, cells of .107 x .05
  const sheet = canvasTex(Math.round(W * k), Math.round(H * k), g => {
    const at = (x, y, w, h, px, py) => { g.setTransform(k, 0, 0, -k, (px - x) * k, (py + y + h) * k); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = g.lineJoin = "round"; };
    for (let i = 0; i < 4; i++) { g.save(); at(-.16, .794, W, .08, 0, i * .08); paintEyes(g, i); g.restore(); }
    for (let i = 0; i < 3; i++) { g.save(); at(-W / 6, .692, W / 3, .05, i * W / 3, .32); paintMouth(g, i); g.restore(); }
  });
  const face = { sheet: { value: sheet }, eyes: { value: 0 }, mouth: { value: 0 }, brow: { value: 0 } };
  m.onBeforeCompile = sh => {
    sh.uniforms.uSheet = face.sheet; sh.uniforms.uEyes = face.eyes; sh.uniforms.uMouth = face.mouth; sh.uniforms.uBrow = face.brow;
    sh.fragmentShader = "uniform sampler2D uSheet;\nuniform float uEyes, uMouth, uBrow;\n" + sh.fragmentShader.replace("#include <map_fragment>", `
      vec2 fp = vUv * ${size.toFixed(4)} + vec2(${x0.toFixed(4)}, ${y0.toFixed(4)});
      vec4 look = texture2D(map, vUv - vec2(0., uBrow * smoothstep(.87, .883, fp.y) / ${size.toFixed(4)}));
      vec4 eyes = texture2D(uSheet, vec2((fp.x + .16) / .32, 1. - (.874 - fp.y + uEyes * .08) / .37));
      vec4 lips = texture2D(uSheet, vec2((fp.x + (uMouth + .5) * .32 / 3.) / .32, 1. - (1.062 - fp.y) / .37));
      if (abs(fp.x) < .158 && fp.y > .796 && fp.y < .872) look = eyes;
      if (abs(fp.x) < .052 && fp.y > .694 && fp.y < .740) look = lips;
      diffuseColor *= look;`);
  };
  return face;
}
// live: brows and nose only; the eyes and the mouth come from the sheet of liveFace
function facePaint({ x0, y0, size }, live) {
  const N = LOW ? 768 : 1280, k = N / size;
  return canvasTex(N, N, g => {
    g.setTransform(k, 0, 0, -k, -x0 * k, (y0 + size) * k); g.lineCap = g.lineJoin = "round";
    if (!live) { paintEyes(g, 0); paintMouth(g, 0); }
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * .078, .897); g.scale(s, 1);
      g.beginPath(); g.moveTo(-.042, -.008); g.quadraticCurveTo(-.045, .006, -.032, .0095); g.quadraticCurveTo(.004, .0165, .034, .004); g.quadraticCurveTo(.044, -.001, .046, -.0095); g.quadraticCurveTo(.024, -.001, .002, -.0025); g.quadraticCurveTo(-.022, -.0035, -.042, -.008); g.fillStyle = "#17120f"; g.fill(); g.lineWidth = .002; g.strokeStyle = "#17120f"; g.stroke(); g.restore();
      paintOval(g, s * .011, .7655, .0056, .0028, "rgba(120,62,46,.6)", s * .3);
    }
  });
}
// the T-shirt print: a capybara with a yuzu on its head
function capyPrint() {
  return canvasTex(512, 512, x => {
    const blob = (X, Y, a, b, q, c) => { x.beginPath(); x.ellipse(X, Y, a, b, q, 0, TAU); x.fillStyle = c; x.fill(); };
    const body = (grow, c) => {
      blob(292, 308, 138 + grow, 98 + grow, 0, c); blob(182, 224, 82 + grow, 66 + grow, -.12, c); blob(126, 244, 50 + grow, 47 + grow, 0, c); blob(214, 166, 19 + grow, 21 + grow, .3, c); blob(170, 160, 17 + grow, 19 + grow, -.1, c); blob(222, 270, 74 + grow, 70 + grow, 0, c);
      for (const X of [212, 262, 338, 384]) { x.beginPath(); x.roundRect(X - 21 - grow, 350 - grow, 42 + 2 * grow, 76 + 2 * grow, 18 + grow); x.fillStyle = c; x.fill(); } blob(196, 122, 41 + grow, 37 + grow, 0, c);
    };
    body(13, "#fff4dc"); body(0, "#b9793f");
    for (const X of [262, 338]) { x.beginPath(); x.roundRect(X - 21, 372, 42, 54, 16); x.fillStyle = "#965d2d"; x.fill(); }
    blob(308, 330, 104, 60, 0, "#c98a4d"); blob(112, 250, 34, 34, 0, "#8a5530"); blob(214, 166, 10, 12, .3, "#7a4826"); blob(98, 236, 7, 5, .4, "#2a160c"); blob(168, 206, 10, 12, 0, "#22120a"); blob(171, 202, 3.5, 3.5, 0, "#fff");
    x.lineWidth = 6; x.lineCap = "round"; x.strokeStyle = "#4a2914"; x.beginPath(); x.moveTo(98, 268); x.quadraticCurveTo(120, 280, 142, 264); x.stroke();
    blob(196, 122, 41, 37, 0, "#ffc629"); blob(184, 110, 13, 9, -.5, "#ffe587"); x.beginPath(); x.moveTo(198, 88); x.quadraticCurveTo(222, 58, 248, 74); x.quadraticCurveTo(230, 98, 198, 88); x.fillStyle = "#4e9a3d"; x.fill();
  });
}
async function loadEmma(E, file, live) {              // file: emma.bin when it is already here, or a promise of it; live: a face that moves
  const buf = (await file) || await fetchBin("/film/emma.bin?v=4");
  const { head: H, base } = readPack(buf), B = {}, skel = new THREE.Group();
  for (const b of H.bones) B[b.name] = new THREE.Bone();
  skel.add(B.body);
  for (const b of H.bones) {
    if (!b.parent) continue;
    const o = B[b.name], wp = V3(...b.pos);
    B[b.parent].add(o); skel.updateMatrixWorld(true);
    o.position.copy(B[b.parent].worldToLocal(wp.clone()));
    const child = H.bones.find(c => c.parent === b.name);
    if (/^(shoulder|thigh)/.test(b.name)) { const d = V3(...child.pos).sub(wp); o.rotation.z = Math.atan2(d.x, -d.y); }
  }
  skel.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(H.bones.map(b => B[b.name]));
  const cut = o => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, ...o }), decal = (map, o) => new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o });
  const mats = {
    skin: softSkin(cut({ roughness: .9, flatShading: false })), hair: cut({ roughness: .8, side: THREE.DoubleSide }), cloth: cut({ roughness: .9 }), gloss: cut({ roughness: .35, flatShading: false }),
    face: decal(facePaint(H.faceUV, live)), print: decal(capyPrint(), { flatShading: true }),
  };
  if (live) E.face = liveFace(mats.face, H.faceUV);
  for (const [name, e] of Object.entries(H.parts)) {
    const g = new THREE.BufferGeometry(), solid = !mats[name].transparent;
    g.setAttribute("position", new THREE.BufferAttribute(dequant(buf, base, e), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(typed(buf, base, e.nrm, Int8Array), 3, true));
    if (e.uv) g.setAttribute("uv", new THREE.BufferAttribute(typed(buf, base, e.uv, Uint16Array), 2, true));
    if (solid) g.setAttribute("color", new THREE.BufferAttribute(linearColors(typed(buf, base, e.col, Uint8Array)), 3));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(typed(buf, base, e.si, Uint8Array), 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(typed(buf, base, e.sw, Uint8Array), 4, true));
    g.setIndex(new THREE.BufferAttribute(typed(buf, base, e.idx, e.idx32 ? Uint32Array : Uint16Array), 1));
    const m = new THREE.SkinnedMesh(g, mats[name]);
    m.castShadow = solid; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = solid ? 0 : 1;
    skel.add(m); m.bind(skeleton);
  }
  const F = new THREE.Object3D(); F.position.copy(B.head.worldToLocal(V3(...H.face))); B.head.add(F);   // the face, for the reaction cam
  const none = () => new THREE.Object3D();
  const arm = (k, s) => ({ shoulder: B["shoulder." + k], elbow: B["elbow." + k], hand: B["hand." + k], fingers: [], thumb: none(), s });
  const leg = (k, s) => ({ thigh: B["thigh." + k], knee: B["knee." + k], foot: B["foot." + k], rest: B["thigh." + k].rotation.z, s });
  B.body.userData.base = 0;
  E.rig = { body: B.body, hips: B.hips, chest: B.chest, tee: none(), neck: B.neck, head: B.head, F, arms: { L: arm("L", -1), R: arm("R", 1) }, legs: { L: leg("L", -1), R: leg("R", 1) } };
  E.height = H.height;
  E.root.add(skel);
}

// ---------- the prop kit: faceted, hand-painted low-poly models built in Blender (props.bin) ----------
// each model is one geometry with two groups: lit faces and glowing faces (lamps, screens, windows)
const KIT = {};
const KIT_MATS = [new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
async function loadKit() {
  const buf = await fetchBin("/film/props.bin"), { head, base } = readPack(buf);
  for (const [name, e] of Object.entries(head)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(dequant(buf, base, e), 3));
    g.setAttribute("color", new THREE.BufferAttribute(linearColors(typed(buf, base, e.col, Uint8Array)), 3));
    const lit = e.idx ? typed(buf, base, e.idx, Uint16Array) : [], hot = e.gidx ? typed(buf, base, e.gidx, Uint16Array) : [];
    const idx = new Uint16Array(lit.length + hot.length); idx.set(lit); idx.set(hot, lit.length);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.addGroup(0, lit.length, 0); if (hot.length) g.addGroup(lit.length, hot.length, 1);
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    KIT[name] = g;
  }
}
// place a kit model: kit(group, "palm_a", x, z, { ry, s, y, cast })
function kit(g, name, x = 0, z = 0, { ry = 0, s = 1, y = 0, cast } = {}) {
  const geo = KIT[name];
  if (!geo) { console.warn("kit: no model", name); return G(g, x, y, z); }
  const o = new THREE.Mesh(geo, KIT_MATS);
  o.position.set(x, y, z); o.rotation.y = ry; if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s);
  o.castShadow = cast ?? (z > -7 && Math.abs(x) < 9); o.receiveShadow = true; g.add(o); return o;
}
// many copies of one small model in one draw call: list of [x, z, ry, s]
function kitMany(g, name, list, cast = false) {
  const geo = KIT[name]; if (!geo || !list.length) return null;
  const im = new THREE.InstancedMesh(geo, KIT_MATS, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, z, ry = 0, s = 1, y = 0], i) => im.setMatrixAt(i, m4.compose(V3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), V3(s, s, s))));
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im;
}

// ---- poses: pure functions of time + scroll state ----
function blinkAt(t) { const ph = t % 3.6, b = ph < .16 ? 1 - Math.abs(ph - .08) / .08 : 0; const ph2 = (t + .35) % 7.7; return Math.max(b, ph2 < .16 ? 1 - Math.abs(ph2 - .08) / .08 : 0); }
const talkEnv = t => clamp(.35 + .65 * Math.abs(Math.sin(t * 11)) * (.6 + .4 * Math.sin(t * 3.3)), 0, 1);
const ARM = side => ({ sx: .05, sz: side * .24, ex: -.2, ez: 0, hy: 0, curl: .35, thumb: .9 });
function basePose(t, calm) {
  const k = calm ? 0 : 1;
  return {
    rotY: 0, bob: 0, y: 0,
    hipRoll: .03 * Math.sin(t * .9) * k, lean: .015 * Math.sin(t * 1.3) * k, twist: .03 * Math.sin(t * .7) * k, breathe: Math.sin(t * 2.3) * k,
    headX: .03 * Math.sin(t * .8) * k, headY: .07 * Math.sin(t * .45) * k, headZ: .03 * Math.sin(t * .6) * k,
    arms: { L: ARM(-1), R: ARM(1) },
    legs: { L: { hx: 0, kx: 0, hz: -.035, hy: -.12 }, R: { hx: 0, kx: 0, hz: .035, hy: .12 } },
    blink: blinkAt(t), eyes: "open", mouth: 0, mouthO: 0, grin: 0, smile: .7, wide: 0, brow: 0,
  };
}
function addWalk(P, ph, w) {
  if (w <= 0) return;
  const sn = Math.sin(ph);
  P.legs.L.hx += -.55 * sn * w; P.legs.R.hx += .55 * sn * w;
  P.legs.L.kx += w * .85 * Math.max(0, Math.sin(ph + 1.3)); P.legs.R.kx += w * .85 * Math.max(0, Math.sin(ph + Math.PI + 1.3));
  P.legs.L.hy *= 1 - w; P.legs.R.hy *= 1 - w;
  P.arms.L.sx += .55 * sn * w; P.arms.R.sx += -.55 * sn * w;
  P.arms.L.ex += -.3 * w; P.arms.R.ex += -.3 * w;
  P.bob += w * (.03 * Math.abs(Math.cos(ph)) - .03);
  P.hipRoll += .05 * sn * w; P.twist += .08 * sn * w; P.lean += .06 * w;
}
const mixArm = (A, to, a) => { for (const k in to) A[k] = lerp(A[k], to[k], a); };
function addWave(P, t, a, side) { // one arm up, open palm to camera
  if (a <= 0) return;
  const s = side === "R" ? 1 : -1;
  mixArm(P.arms[side], { sx: -.3, sz: s * 2.3, ex: -.4, ez: s * (-.15 + .4 * Math.sin(t * 10)), hy: s * 1.4, curl: 0, thumb: .3 }, a); // beside the hair, never in it
  P.headZ += -s * .1 * a; P.smile = Math.max(P.smile, a); P.brow += .4 * a; P.hipRoll += s * .04 * a;
}
function addHips(P, a) { // hands on hips, chest out
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: .15, sz: -1.1, ez: 1.72, ex: -.2, curl: 1.1, thumb: 1.2 }, a);
  mixArm(P.arms.R, { sx: .15, sz: 1.1, ez: -1.72, ex: -.2, curl: 1.1, thumb: 1.2 }, a);
  P.lean += -.05 * a; P.headX += -.04 * a; P.smile = Math.max(P.smile, a);
}
function addCheek(P, a, side) { // hand to cheek with a big open smile
  if (a <= 0) return;
  const s = side === "R" ? 1 : -1;
  mixArm(P.arms[side], { sx: -.35, sz: s * .5, ex: -2.25, ez: -s * .25, hy: s * .6, curl: .15, thumb: .4 }, a);
  P.headZ += s * .14 * a; P.grin = Math.max(P.grin, a); P.wide = Math.max(P.wide, .4 * a); P.brow += .6 * a;
}
function addJoy(P, t, a) { // both arms up, eyes squeezed shut, big grin
  if (a <= 0) return;
  const bounce = Math.max(0, Math.sin(t * 7));
  mixArm(P.arms.L, { sx: -.15, sz: -2.3, ex: -.35, ez: -.25 * Math.sin(t * 7), hy: -1.4, curl: 0, thumb: .3 }, a);
  mixArm(P.arms.R, { sx: -.15, sz: 2.3, ex: -.35, ez: .25 * Math.sin(t * 7 + 1), hy: 1.4, curl: 0, thumb: .3 }, a);
  P.y += .025 * bounce * a; P.eyes = a > .5 ? "happy" : P.eyes; P.grin = Math.max(P.grin, a); P.headX += -.06 * a; P.headZ += .05 * Math.sin(t * 3.5) * a;
}
function addTalk(P, t, a, side) {
  if (a <= 0) return;
  const s = side === "R" ? 1 : -1, g = .5 + .5 * Math.sin(t * 2.6);
  P.mouth = Math.max(P.mouth, talkEnv(t) * a); P.brow += .3 * a * Math.max(0, Math.sin(t * 2.7)); P.headX += .05 * a * Math.sin(t * 5.3);
  mixArm(P.arms[side], { sx: -.95 - .2 * g, sz: s * (.3 + .15 * g), ex: -1.1 + .2 * g, ez: -s * .3, hy: s * .9, curl: .12, thumb: .3 }, a);
}

function applyPose(C, P) {
  const { root, rig } = C;
  root.rotation.y = P.rotY;
  rig.body.position.y = rig.body.userData.base + P.y + P.bob;
  rig.hips.rotation.set(0, P.twist * .4, P.hipRoll);
  rig.chest.rotation.set(P.lean, -P.twist, -P.hipRoll * .7);
  rig.tee.scale.set(1 + .012 * P.breathe, 1 + .008 * P.breathe, 1 + .02 * P.breathe);
  rig.head.rotation.set(P.headX - P.lean * .5, P.headY, P.headZ + P.hipRoll * .4);
  for (const k of ["L", "R"]) {
    const A = rig.arms[k], p = P.arms[k];
    A.shoulder.rotation.set(p.sx, 0, p.sz - A.s * .012 * P.breathe);
    A.elbow.rotation.set(p.ex, 0, p.ez);
    A.hand.rotation.set(0, p.hy, 0);
    for (const [i, f] of A.fingers.entries()) { f.base.rotation.z = -A.s * p.curl * (.9 + i * .06); f.tip.rotation.z = -A.s * p.curl * 1.1; }
    A.thumb.rotation.x = p.thumb;
    const L = rig.legs[k], q = P.legs[k];
    L.thigh.rotation.set(q.hx, q.hy, q.hz); L.knee.rotation.x = q.kx; L.foot.rotation.set(-(q.hx + q.kx) * .6, 0, 0);
  }
  if (!rig.eyes) return;               // the painted model has no face parts; see liveFace
  const b = clamp(P.blink, 0, 1), happy = P.eyes === "happy";
  for (const e of rig.eyes) {
    const u = e.userData;
    u.happy.visible = happy; u.eyeParts.forEach(o => (o.visible = !happy));
    u.lid.rotation.x = happy ? .6 : -1.12 - .3 * P.wide + (1.7 + .3 * P.wide) * b;
    e.scale.set(1 + .1 * P.wide, 1.1 * (1 + .1 * P.wide), 1);
  }
  for (const br of rig.brows) br.position.y = .014 * clamp(P.brow, 0, 1.5);
  const m = rig.mouth, open = Math.max(P.mouth, P.mouthO, P.grin);
  m.smile.visible = open < .18; m.smile.scale.set(.85 + .3 * clamp(P.smile, 0, 1), 1, 1);
  m.open.visible = m.tongue.visible = open >= .18; m.teeth.visible = P.grin > .3;
  m.open.scale.set(P.grin > .3 ? 1.25 : P.mouthO > P.mouth ? .75 : 1.05, .25 + .65 * open, .45);
}

// ten blocks: each scene owns its sky, set, ground and the thing Emma does there
// ---------- props: things Emma interacts with, built in the same faceted diorama style ----------
const PM = {};
const pmat = (key, color, o = {}) => PM[key] || (PM[key] = new THREE.MeshPhysicalMaterial({ color, roughness: .55, specularIntensity: .25, flatShading: true, ...o }));
const box = (w, h, d, m, x = 0, y = 0, z = 0) => mk(jitter(new THREE.BoxGeometry(w, h, d, 1, 1, 1), Math.min(w, h, d) * .06), m, x, y, z);
const egg = (sx, sy, sz, m, x = 0, y = 0, z = 0, detail = 2) => mk(deform(jitter(new THREE.IcosahedronGeometry(1, detail), .05), v => v.multiply(V3(sx, sy, sz))), m, x, y, z);
const easeBack = u => { const c = 1.7; u = clamp(u, 0, 1); return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };

// standing desk with a laptop (seen from behind — a capybara sticker on the lid), a mug that steams, a little plant
function buildDesk() {
  const g = new THREE.Group(), wood = pmat("wood", 0xb9844f), metal = pmat("metal", 0x2b2d33, { roughness: .4 }), lid = pmat("lid", 0xc9ccd3, { roughness: .35, specularIntensity: .5 });
  g.add(box(.6, .028, .3, wood, 0, .555, 0));
  for (const sx of [-1, 1]) { g.add(box(.03, .54, .03, metal, sx * .26, .28, 0)); g.add(box(.03, .02, .26, metal, sx * .26, .02, 0)); }
  const lap = G(g, -.02, .57, .02);
  lap.add(box(.28, .012, .19, lid));
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(.24, .1), new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (x, W, H) => { x.fillStyle = "#30333a"; x.fillRect(0, 0, W, H); x.fillStyle = "#4a4e57"; for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) x.fillRect(4 + c * 10, 4 + r * 14, 8, 11); }) }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, .0065, -.02); lap.add(keys);
  const hinge = G(lap, 0, .006, .09); hinge.rotation.x = .32;      // lid opens toward Emma; we see its back
  const screen = box(.28, .19, .008, lid, 0, .095, 0); hinge.add(screen);
  const sticker = new THREE.Mesh(new THREE.CircleGeometry(.035, 24), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (x, W) => { x.fillStyle = "#f6efe2"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.fillStyle = "#9a6a43"; x.beginPath(); x.ellipse(70, 72, 40, 28, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(38, 58, 22, 20, 0, 0, TAU); x.fill(); x.fillStyle = "#f5b335"; x.beginPath(); x.arc(42, 34, 12, 0, TAU); x.fill(); x.fillStyle = "#2a1a12"; x.fillRect(30, 54, 6, 3); }), roughness: .5 }));
  sticker.position.set(.04, .1, .0045); hinge.add(sticker);
  const glow = new THREE.PointLight(0x9fd8ff, 0, .8, 2); glow.position.set(0, .1, -.12); hinge.add(glow);
  // mug + steam
  const mugM = pmat("mug", 0xf1e9dc);
  const mug = G(g, .2, .57, -.04); mug.add(mk(jitter(new THREE.CylinderGeometry(.032, .028, .07, 12), .002), mugM, 0, .035, 0));
  const handle = ring(.018, .006, mugM, 12); handle.position.set(.035, .038, 0); handle.rotation.y = Math.PI / 2; mug.add(handle);
  mug.add(mk(new THREE.CylinderGeometry(.028, .028, .004, 12), pmat("coffee", 0x4a2c1c), 0, .066, 0));
  const steam = [0, 1, 2].map(i => { const s = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false })); mug.add(s); return s; });
  // succulent
  const pot = G(g, -.22, .57, -.06); pot.add(mk(jitter(new THREE.CylinderGeometry(.03, .024, .045, 8), .002), pmat("pot", 0xc46a3f), 0, .022, 0));
  for (let i = 0; i < 6; i++) { const l = egg(.012, .03, .008, pmat("leaf", 0x5c9a48), 0, .06, 0, 1); l.rotation.set(Math.cos(i) * .5, i, Math.sin(i * 1.7) * .6); pot.add(l); }
  // a floating code window above the desk, facing the audience, typing itself
  const cc = document.createElement("canvas"); cc.width = 512; cc.height = 300;
  const codeTex = new THREE.CanvasTexture(cc); codeTex.encoding = THREE.sRGBEncoding;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(.5, .293), new THREE.MeshBasicMaterial({ map: codeTex, transparent: true, depthWrite: false }));
  panel.scale.setScalar(1.45); panel.position.set(-.8, 1.12, -.25); panel.rotation.y = .3; g.add(panel);
  const CODE = [["#c792ea", "const emma = new Developer({"], ["#c3e88d", '  name: "Emma", city: "Swieqi",'], ["#c3e88d", '  stack: ["Next.js", "Node", ".NET"],'], ["#f78c6c", '  loves: ["karaoke", "capybaras"],'], ["#c792ea", "});"], ["#89ddff", "emma.ship();  // again"]];
  let lastChars = -1;
  const drawCode = n => {
    const x = cc.getContext("2d"); x.clearRect(0, 0, 512, 300);
    x.fillStyle = "rgba(20,22,32,.92)"; x.beginPath(); x.roundRect(4, 4, 504, 292, 18); x.fill();
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(28 + i * 20, 26, 6, 0, TAU); x.fill(); });
    x.font = "20px 'IBM Plex Mono', monospace"; let left = n, y = 72;
    for (const [col, txt] of CODE) { const s = txt.slice(0, Math.max(0, left)); x.fillStyle = col; x.fillText(s, 24, y); left -= txt.length; if (left < 0) { x.fillStyle = "#ffcc66"; x.fillRect(24 + x.measureText(s).width + 2, y - 18, 10, 22); break; } y += 36; }
    codeTex.needsUpdate = true;
  };
  const total = CODE.reduce((s, [, l]) => s + l.length, 0);
  g.userData.update = (t, a) => {
    const n = Math.floor(((t * 14) % (total + 40)));
    if (n !== lastChars) { drawCode(n); lastChars = n; }
    glow.intensity = 1.6 * a;
    steam.forEach((s, i) => { const k = (t * .5 + i / 3) % 1; s.position.set(Math.sin(t * 2 + i) * .01, .08 + k * .12, 0); s.scale.setScalar(.6 + k); s.material.opacity = .35 * (1 - k) * a; });
  };
  return g;
}

// acoustic guitar: two bouts, sound hole, bridge, neck, headstock with pegs, six strings
function buildGuitar() {
  const g = new THREE.Group(), top = pmat("gtop", 0xd8a05c), side = pmat("gside", 0x7a4526), neck = pmat("gneck", 0x4a2d1c), metal = pmat("gstr", 0xe8e2d0, { roughness: .2, specularIntensity: .8 });
  g.add(egg(.115, .12, .04, top, 0, 0, 0));
  g.add(egg(.088, .088, .038, top, 0, .14, 0));
  const rim = egg(.119, .124, .03, side, 0, 0, -.012); g.add(rim); g.add(egg(.092, .092, .03, side, 0, .14, -.012));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.03, 24), pmat("ghole", 0x1a0f08)); hole.position.set(0, .08, .041); g.add(hole);
  const rosette = ring(.034, .003, pmat("gros", 0x2a1a10), 24); rosette.position.set(0, .08, .041); g.add(rosette);
  g.add(box(.07, .012, .008, neck, 0, -.05, .042));
  g.add(box(.03, .28, .02, neck, 0, .33, .01));
  for (let i = 0; i < 8; i++) g.add(box(.031, .002, .021, metal, 0, .22 + i * .03, .012));
  g.add(box(.045, .07, .018, neck, 0, .5, .008));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(mk(new THREE.CylinderGeometry(.004, .004, .02, 6), metal, s * .028, .48 + i * .018, .008).rotateZ(Math.PI / 2));
  for (let i = 0; i < 6; i++) g.add(box(.0016, .52, .002, metal, -.0125 + i * .005, .22, .044));
  return g;
}

// handheld microphone: grip, gold band, faceted mesh head
function buildMic() {
  const g = new THREE.Group();
  const grip = mk(jitter(new THREE.CylinderGeometry(.013, .01, .12, 10), .001), pmat("micgrip", 0x1e1f24, { roughness: .35 })); grip.rotation.x = Math.PI / 2; g.add(grip);
  const band = ring(.014, .004, pmat("micband", 0xd9b35a, { roughness: .25, metalness: .8 }), 14); band.position.z = .06; g.add(band);
  g.add(mk(new THREE.IcosahedronGeometry(.026, 1), pmat("michead", 0xb8bcc6, { roughness: .3, metalness: .7 }), 0, 0, .085));
  return g;
}

// an open book (two covers, page blocks, one page that flips) and Japanese/Korean flashcards orbiting
function buildBook() {
  const g = new THREE.Group(), cover = pmat("cover", 0xb0413e), paper = pmat("paper", 0xf6efe0, { roughness: .9 });
  for (const s of [-1, 1]) {
    const half = G(g, 0, 0, 0); half.rotation.y = -s * .38;
    half.add(box(.13, .18, .006, cover, s * .066, 0, -.004));
    half.add(box(.122, .17, .014, paper, s * .062, 0, .006));
  }
  const pageT = canvasTex(128, 180, (x, W, H) => { x.fillStyle = "#f6efe0"; x.fillRect(0, 0, W, H); x.fillStyle = "rgba(60,40,30,.5)"; for (let i = 0; i < 14; i++) x.fillRect(12, 16 + i * 11, 70 + (i * 37) % 34, 3); x.font = "28px serif"; x.fillStyle = "#b0413e"; x.fillText("猫", 84, 50); });
  const flipper = G(g, 0, 0, .014);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(.12, .168), new THREE.MeshStandardMaterial({ map: pageT, side: THREE.DoubleSide, roughness: .9 }));
  page.position.x = .06; flipper.add(page);
  g.userData.update = (t, a) => { const k = (t * .35) % 1; flipper.rotation.y = -.38 + Math.PI * .76 * smooth(.6, .95, k); page.position.z = .002 + .01 * Math.sin(Math.PI * smooth(.6, .95, k)); };
  return g;
}
function buildCards() {
  const g = new THREE.Group();
  const card = (glyph, col) => new THREE.Mesh(new THREE.PlaneGeometry(.11, .14), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(160, 200, (x, W, H) => {
    x.fillStyle = "#fffaf0"; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 16); x.fill(); x.strokeStyle = col; x.lineWidth = 6; x.stroke();
    x.fillStyle = col; x.font = "96px 'Zen Kaku Gothic New', 'Hiragino Sans', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(glyph, W / 2, H / 2 + 6);
  }) }));
  const cards = [["あ", "#d9534f"], ["한", "#2f6fb0"], ["猫", "#3f8f5a"], ["글", "#8a4fb0"]].map(([gl, c]) => { const m = card(gl, c); g.add(m); return m; });
  g.userData.update = (t, a) => cards.forEach((m, i) => {
    const ang = t * .6 + i * TAU / cards.length;
    m.position.set(Math.cos(ang) * .42, 1.05 + Math.sin(t * 1.3 + i) * .05, Math.sin(ang) * .3 + .05);
    m.rotation.y = Math.sin(ang) * .3; m.rotation.z = Math.sin(t + i) * .12;
    m.material.opacity = a;
  });
  return g;
}

// a capybara sidekick: barrel body, blocky head, blunt snout, little ears, content closed eyes, a yuzu on its head
function buildCapy() {
  const g = new THREE.Group(), fur = pmat("capy", 0x9a6a43), dark = pmat("capyDark", 0x6b4529), light = pmat("capyLight", 0xb98a5e), ink = pmat("capyInk", 0x1e140e, { roughness: .3 });
  const body = G(g, 0, 0, 0);
  body.add(egg(.17, .13, .24, fur, 0, .2, -.02));
  for (const [x, z] of [[-.09, .12], [.09, .12], [-.09, -.14], [.09, -.14]]) body.add(egg(.035, .06, .04, dark, x, .07, z, 1));
  const head = G(body, 0, .27, .2); head.rotation.x = .25;
  head.add(egg(.09, .085, .12, fur, 0, 0, 0));
  head.add(egg(.075, .065, .06, light, 0, -.015, .1));
  for (const s of [-1, 1]) {
    head.add(egg(.008, .012, .006, ink, s * .022, .01, .158, 1));                       // nostrils
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.012, .003, 6, 12, Math.PI), ink); eye.position.set(s * .062, .03, .07); eye.rotation.set(0, s * .9, Math.PI); head.add(eye);
    const ear = egg(.018, .016, .01, dark, s * .055, .075, -.04, 1); head.add(ear); ear.userData.s = s;
  }
  const yz = G(head, .005, .1, -.01);
  yz.add(egg(.042, .038, .042, pmat("yuzu", 0xf5b335, { roughness: .45 }), 0, .03, 0));
  const leaf = egg(.02, .006, .012, pmat("leaf", 0x5c9a48), .02, .07, 0, 1); leaf.rotation.z = -.5; yz.add(leaf);
  g.userData.update = (t, a) => {
    body.scale.y = 1 + .02 * Math.sin(t * 2.2);
    head.rotation.x = .25 + .06 * Math.sin(t * .9);
    head.children.forEach(c => { if (c.userData.s) c.rotation.z = c.userData.s * (.2 + .25 * Math.max(0, Math.sin(t * 3)) ** 8); });
    yz.rotation.z = .08 * Math.sin(t * 1.4);
  };
  return g;
}

// floating music notes for the guitar and the karaoke
function buildNotes() {
  const g = new THREE.Group(), ink = pmat("note", 0x1d1b22, { roughness: .3, specularIntensity: .6 });
  const notes = Array.from({ length: 6 }, (_, i) => {
    const n = new THREE.Group();
    n.add(egg(.026, .02, .014, ink, 0, 0, 0, 1)); n.add(box(.006, .08, .006, ink, .022, .04, 0));
    if (i % 2) n.add(box(.04, .012, .006, ink, .04, .078, 0)); else { const f = box(.022, .006, .006, ink, .032, .07, 0); f.rotation.z = -.6; n.add(f); }
    g.add(n); return n;
  });
  g.userData.update = (t, a) => notes.forEach((n, i) => {
    const k = (t * .28 + i / notes.length) % 1;
    n.position.set(-.35 + (i % 3) * .3 + Math.sin(t * 2 + i) * .06, .7 + k * .7, .1 + (i % 2) * .1);
    n.rotation.z = Math.sin(t * 2 + i) * .3; n.scale.setScalar(a * Math.sin(Math.PI * k) * 1.2);
  });
  return g;
}

// karaoke spotlight: a soft cone from above
function buildSpot() {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.8, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  cone.position.y = .95; g.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(.45, 32), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .005; g.add(pool);
  g.userData.update = (t, a) => { cone.material.opacity = .1 * a; pool.material.opacity = .18 * a; };
  return g;
}


// rolling suitcase: hard shell with ribs, telescoping handle, wheels, travel stickers (Brazil, Italy, Malta, a capybara)
function buildSuitcase() {
  const g = new THREE.Group(), shell = pmat("case", 0xd9693f, { roughness: .4, specularIntensity: .45 }), dark = pmat("caseDark", 0x2b2d33, { roughness: .4 });
  g.add(mk(deform(jitter(new THREE.BoxGeometry(.3, .44, .16, 3, 4, 2), .004), v => { const k = .02; v.x *= 1 - k * (v.y / .22) ** 2; }), shell, 0, .26, 0));
  for (let i = 0; i < 4; i++) g.add(box(.008, .4, .17, pmat("caseRib", 0xc45a32), -.105 + i * .07, .26, 0));
  for (const s of [-1, 1]) for (const z of [-.05, .05]) { const w = mk(new THREE.CylinderGeometry(.022, .022, .02, 12), dark, s * .11, .022, z); w.rotation.z = Math.PI / 2; g.add(w); }
  for (const s of [-1, 1]) g.add(box(.012, .3, .012, dark, s * .07, .62, -.05));
  g.add(box(.17, .025, .03, dark, 0, .775, -.05));
  const sticker = (draw, x, y, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, draw), roughness: .5 })); m.position.set(x, y, .082); g.add(m); };
  sticker((x, W) => { x.fillStyle = "#1f9b4a"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.fillStyle = "#f7d038"; x.beginPath(); x.moveTo(64, 14); x.lineTo(118, 64); x.lineTo(64, 114); x.lineTo(10, 64); x.fill(); x.fillStyle = "#2b4a9a"; x.beginPath(); x.arc(64, 64, 26, 0, TAU); x.fill(); }, -.07, .36, .045);
  sticker((x, W) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.save(); x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.clip(); x.fillStyle = "#1f9b4a"; x.fillRect(0, 0, 43, 128); x.fillStyle = "#d9433a"; x.fillRect(85, 0, 43, 128); x.restore(); }, .07, .4, .04);
  sticker((x, W) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.save(); x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.clip(); x.fillStyle = "#cf2a36"; x.fillRect(64, 0, 64, 128); x.restore(); x.fillStyle = "#aaa"; x.fillRect(16, 20, 18, 18); }, .06, .18, .038);
  sticker((x, W) => { x.fillStyle = "#f6efe2"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.fillStyle = "#9a6a43"; x.beginPath(); x.ellipse(70, 72, 40, 28, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(38, 58, 22, 20, 0, 0, TAU); x.fill(); x.fillStyle = "#f5b335"; x.beginPath(); x.arc(42, 34, 12, 0, TAU); x.fill(); }, -.06, .16, .042);
  return g;
}

// grand piano, seen side-on: curved case, lid propped open, keyboard facing Emma, three legs, pedals, a score
function buildPiano() {
  const g = new THREE.Group(), lac = pmat("pianoLac", 0x141112, { roughness: .22, specularIntensity: .9, clearcoat: 1, clearcoatRoughness: .08 }), gold = pmat("gold", 0xd9b35a, { roughness: .3, metalness: .7 }), inner = pmat("pianoInner", 0xb98a4a, { roughness: .5 });
  // top-view outline of the case: keyboard edge at y = 0, straight bass side, curved treble side, rounded tail
  const outline = new THREE.Shape();
  outline.moveTo(-.3, 0); outline.lineTo(.3, 0); outline.lineTo(.3, .32); outline.bezierCurveTo(.3, .55, -.02, .5, -.08, .82); outline.quadraticCurveTo(-.12, .98, -.3, .96); outline.lineTo(-.3, 0);
  const caseG = new THREE.ExtrudeGeometry(outline, { depth: .17, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 24 });
  caseG.rotateX(Math.PI / 2); caseG.translate(0, .66, 0);                      // shape y -> +z (away from the keys), extrusion goes down
  g.add(mk(caseG, lac));
  const soundboard = new THREE.Mesh(new THREE.ShapeGeometry(outline, 24).rotateX(Math.PI / 2), inner); soundboard.position.y = .64; soundboard.scale.set(.94, 1, .94); g.add(soundboard);
  for (let k = 0; k < 14; k++) g.add(box(.004, .004, .7 - k * .02, gold, -.24 + k * .035, .646, .38));     // strings
  const lid = G(g, -.3, .667, 0); lid.rotation.z = .62;                         // hinged on the bass side, propped open
  const lidG = new THREE.ExtrudeGeometry(outline, { depth: .012, bevelEnabled: false, curveSegments: 24 }); lidG.rotateX(Math.PI / 2); lidG.translate(.3, .012, 0);
  lid.add(mk(lidG, lac));
  g.add(bar(V3(.28, .66, .32), V3(.3 - Math.cos(.62) * 0 + .02, .66 + .36, .32), .006, gold));             // lid prop stick
  for (const [x, z] of [[-.25, .06], [.25, .06], [-.22, .86]]) g.add(mk(jitter(new THREE.CylinderGeometry(.03, .022, .49, 8), .002), lac, x, .245, z));
  g.add(box(.62, .05, .1, lac, 0, .565, -.05));                                 // key bed
  const keysTex = canvasTex(512, 64, (x, W, H) => { x.fillStyle = "#f8f5ec"; x.fillRect(0, 0, W, H); x.fillStyle = "#c9c4b8"; for (let i = 0; i <= 36; i++) x.fillRect(i * W / 36, 0, 1.5, H); x.fillStyle = "#16120f"; for (let i = 0; i < 36; i++) { if ([0, 1, 3, 4, 5].includes(i % 7)) x.fillRect((i + 1) * W / 36 - 5, 0, 10, H * .6); } });
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(.58, .09), new THREE.MeshStandardMaterial({ map: keysTex, roughness: .4 })); keys.rotation.x = -Math.PI / 2; keys.rotation.z = Math.PI; keys.position.set(0, .592, -.06); g.add(keys);
  for (const s of [-1, 1]) g.add(box(.025, .06, .11, lac, s * .3, .59, -.05));
  const score = new THREE.Mesh(new THREE.PlaneGeometry(.26, .15), new THREE.MeshStandardMaterial({ map: canvasTex(256, 150, (x, W, H) => { x.fillStyle = "#f6efe0"; x.fillRect(0, 0, W, H); x.strokeStyle = "#555"; for (let s = 0; s < 3; s++) for (let l = 0; l < 5; l++) { x.beginPath(); x.moveTo(10, 18 + s * 44 + l * 6); x.lineTo(W - 10, 18 + s * 44 + l * 6); x.stroke(); } x.fillStyle = "#222"; for (let n = 0; n < 24; n++) { x.beginPath(); x.ellipse(20 + n * 10, 18 + (n % 3) * 44 + (n * 7) % 24, 3.5, 2.6, -.4, 0, TAU); x.fill(); } }), side: THREE.DoubleSide }));
  score.position.set(0, .74, .02); score.rotation.set(.25, Math.PI, 0); g.add(score);
  g.add(box(.3, .01, .03, lac, 0, .67, .0));
  const lyre = G(g, 0, .1, .02); lyre.add(box(.06, .16, .02, lac, 0, .08, 0)); for (const s of [-1, 0, 1]) lyre.add(box(.018, .008, .03, gold, s * .022, .0, -.01));
  const lamp = new THREE.PointLight(0xffc880, 0, 1.2, 2); lamp.position.set(0, 1.0, .3); g.add(lamp);
  g.userData.update = (t, a) => { lamp.intensity = 1.1 * a; };
  return g;
}

// park bench: slatted seat and back, cast-iron sides
function buildBench() {
  const g = new THREE.Group(), wood = pmat("benchWood", 0x9a6a3c), iron = pmat("iron", 0x2a2d33, { roughness: .4 });
  for (let k = 0; k < 4; k++) g.add(box(.9, .022, .055, wood, 0, .245, -.04 - k * .065));
  for (let k = 0; k < 3; k++) { const s = box(.9, .055, .02, wood, 0, .34 + k * .075, -.27); s.rotation.x = -.18; g.add(s); }
  for (const s of [-1, 1]) { g.add(box(.03, .25, .26, iron, s * .4, .12, -.12)); g.add(box(.03, .3, .03, iron, s * .4, .4, -.27)); g.add(box(.03, .03, .22, iron, s * .4, .33, -.12)); }
  return g;
}

// Claude: a little orange spark with a friendly face, floating at Emma's side from the AI lab onward
function buildClaude() {
  const g = new THREE.Group(), body = G(g), orange = pmat("claude", 0xd97757, { roughness: .45, specularIntensity: .4 }), face = pmat("claudeFace", 0xf4ece2, { roughness: .6 }), ink = pmat("claudeInk", 0x2a1c16, { roughness: .3 });
  const rays = G(body);
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * TAU + (k % 2) * .06, len = .085 + (k % 3) * .012;
    const ray = mk(jitter(new THREE.CapsuleGeometry(.018, len, 4, 8), .002), orange); ray.position.set(Math.cos(a) * (len / 2 + .045), Math.sin(a) * (len / 2 + .045), 0); ray.rotation.z = a - Math.PI / 2; ray.scale.z = .7; rays.add(ray);
  }
  rays.add(mk(new THREE.SphereGeometry(.062, 24, 16), orange));
  const disc = mk(new THREE.SphereGeometry(.05, 24, 16), face, 0, 0, .03); disc.scale.z = .45; body.add(disc);
  const eyes = [-1, 1].map(s => { const e = mk(new THREE.SphereGeometry(.009, 10, 8), ink, s * .017, .008, .052); e.scale.y = 1.3; body.add(e); return e; });
  const smileM = new THREE.Mesh(new THREE.TorusGeometry(.012, .0028, 6, 14, Math.PI), ink); smileM.rotation.z = Math.PI; smileM.position.set(0, -.012, .053); body.add(smileM);
  for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.CircleGeometry(.008, 12), new THREE.MeshBasicMaterial({ color: 0xf2a08a, transparent: true, opacity: .7 })); ch.position.set(s * .03, -.006, .053); body.add(ch); }
  const halo = new THREE.Mesh(new THREE.CircleGeometry(.2, 32), new THREE.MeshBasicMaterial({ map: softDot("rgba(255,170,120,1)"), transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.z = -.03; body.add(halo);
  const sparkles = [0, 1, 2].map(i => { const s = mk(new THREE.OctahedronGeometry(.012), pmat("spark", 0xffd2a0, { emissive: 0xffa060, emissiveIntensity: .6 })); body.add(s); return s; });
  g.userData.update = (t, a) => {
    rays.rotation.z = t * .5; body.position.y = Math.sin(t * 2.1) * .03; body.rotation.z = Math.sin(t * 1.3) * .08;
    const blink = (t % 4) < .12; eyes.forEach(e => (e.scale.y = blink ? .2 : 1.3));
    sparkles.forEach((s, i) => { const k = (t * .6 + i / 3) % 1; s.position.set(Math.cos(i * 2.1 + t) * .13, -.05 + k * .25, .02); s.scale.setScalar(Math.sin(k * Math.PI) * 1.2); s.rotation.y = t * 3; });
  };
  return g;
}

// compact camera held up to the face, with a flash that fires every few seconds
function buildCamera() {
  const g = new THREE.Group(), body = pmat("camBody", 0xe8e2d6, { roughness: .4 }), dark = pmat("camDark", 0x22242a, { roughness: .35 });
  g.add(box(.15, .09, .05, body));
  g.add(box(.15, .03, .052, dark, 0, -.03, 0));
  const lens = mk(new THREE.CylinderGeometry(.03, .034, .04, 20), dark, 0, 0, .04); lens.rotation.x = Math.PI / 2; g.add(lens);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.022, 20), new THREE.MeshPhysicalMaterial({ color: 0x3a5a8a, roughness: .05, clearcoat: 1 })); glass.position.z = .061; g.add(glass);
  g.add(box(.03, .015, .01, dark, -.05, .052, 0));
  const flashM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2 });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(.03, .016), flashM); flash.position.set(.045, .03, .027); g.add(flash);
  const burst = new THREE.Mesh(new THREE.CircleGeometry(.25, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); burst.position.set(.045, .03, .05); g.add(burst);
  const light = new THREE.PointLight(0xffffff, 0, 2, 2); light.position.set(0, 0, .2); g.add(light);
  g.userData.update = (t, a) => { const k = (t % 3.2), f = k < .12 ? 1 - k / .12 : 0; burst.material.opacity = f * .8 * a; burst.scale.setScalar(.5 + f); light.intensity = 6 * f * a; flashM.opacity = .2 + .8 * f; };
  return g;
}

// striped popcorn bucket, heaped, with a few kernels hopping out
function buildPopcorn() {
  const g = new THREE.Group();
  const stripes = new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (x, W, H) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? "#f6efe2" : "#d9433a"; x.fillRect(i * W / 16, 0, W / 16 + 1, H); } x.fillStyle = "#f2c14e"; x.fillRect(0, 22, W, 20); x.fillStyle = "#d9433a"; x.font = "bold 16px sans-serif"; x.fillText("POPCORN  POPCORN  POPCORN", 6, 38); }), roughness: .6, side: THREE.DoubleSide });
  g.add(mk(new THREE.CylinderGeometry(.075, .055, .15, 18, 1, true), stripes, 0, .075, 0));
  g.add(mk(new THREE.CircleGeometry(.055, 18).rotateX(-Math.PI / 2), pmat("bucketBase", 0xd9433a), 0, .002, 0));
  const kern = pmat("kernel", 0xfff4d6, { roughness: .8 }), r = mulberry32(8);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * .065; g.add(egg(.016 + r() * .006, .013, .015, kern, Math.cos(a) * d, .15 + r() * .03 + (.065 - d) * .4, Math.sin(a) * d, 1)); }
  const pops = [0, 1, 2].map(() => { const k = egg(.015, .013, .014, kern, 0, .2, 0, 1); g.add(k); return k; });
  g.userData.update = (t, a) => pops.forEach((k, i) => { const u = (t * .7 + i / 3) % 1; k.position.set(Math.sin(i * 2.1) * .04 * u, .17 + Math.sin(u * Math.PI) * .12, Math.cos(i * 2.1) * .04 * u); k.rotation.set(u * 6, u * 4, 0); k.visible = a > .5; });
  return g;
}

// ---- more interaction poses ----
function addPull(P, t, a) {   // a hand on the suitcase handle, the other on the hip
  if (a <= 0) return;
  mixArm(P.arms.R, { sx: -.05, sz: .42, ex: -.12, ez: 0, hy: 0, curl: 1.15, thumb: 1.2 }, a);
  mixArm(P.arms.L, { sx: .15, sz: -1.1, ez: 1.72, ex: -.2, curl: 1.1, thumb: 1.2 }, a);
  P.headZ += .06 * a; P.smile = Math.max(P.smile, 1); P.headY += -.15 * a;
}
function addPiano(P, t, a) {  // both hands on the keys, wider than typing, swaying with the music
  if (a <= 0) return;
  const run = Math.sin(t * 2.2);
  mixArm(P.arms.L, { sx: -1.0, sz: -.28 - .1 * run, ex: -.7, ez: .35, hy: .2, curl: .3 + .4 * Math.max(0, Math.sin(t * 9)), thumb: .6 }, a);
  mixArm(P.arms.R, { sx: -1.0, sz: .28 - .1 * run, ex: -.7, ez: -.35, hy: -.2, curl: .3 + .4 * Math.max(0, Math.sin(t * 9 + 2)), thumb: .6 }, a);
  P.headX += .14 * a; P.headZ += .1 * Math.sin(t * 1.1) * a; P.hipRoll += .04 * Math.sin(t * 1.1) * a;
  P.eyes = a > .5 && Math.sin(t * .6) > -.3 ? "happy" : P.eyes; P.smile = Math.max(P.smile, 1);
}
function addPopcorn(P, t, a) { // bucket in one arm, the other hand going from bucket to mouth
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: -.75, sz: -.2, ex: -1.25, ez: .65, hy: .5, curl: .9, thumb: .9 }, a);
  const e = Math.max(0, Math.sin(t * 1.6)) ** 2;
  mixArm(P.arms.R, { sx: lerp(-.7, -1.05, e), sz: lerp(.25, .3, e), ex: lerp(-1.0, -2.15, e), ez: lerp(-.45, -.55, e), hy: -.4, curl: .7, thumb: .6 }, a);
  P.mouthO = Math.max(P.mouthO, e > .7 ? (e - .7) * 3 * a : 0); P.wide = Math.max(P.wide, .3 * a); P.headX += -.04 * a;
}


function addSit(P, a) {       // sitting on the bench: thighs forward, shins down, hips lowered onto the seat
  if (a <= 0) return;
  for (const k of ["L", "R"]) { const L = P.legs[k]; L.hx = lerp(L.hx, -1.45, a); L.kx = lerp(L.kx, 1.45, a); L.hz = lerp(L.hz, (k === "L" ? -1 : 1) * .12, a); L.hy = lerp(L.hy, 0, a); }
  P.y -= .155 * a; P.lean += .04 * a;
}
function addSelfie(P, t, a) { // camera out at arm's length, a peace sign by the cheek, a big smile
  if (a <= 0) return;
  mixArm(P.arms.R, { sx: -1.2, sz: 1.05, ex: -.55, ez: -.2, hy: .6, curl: 1.0, thumb: 1.1 }, a);
  mixArm(P.arms.L, { sx: -.55, sz: -.35, ex: -2.15, ez: .5, hy: -1.2, curl: .2, thumb: 1.2 }, a);
  P.headZ += -.16 * a; P.headY += .25 * a; P.grin = Math.max(P.grin, a * (Math.sin(t * .8) > -.2 ? 1 : 0)); P.eyes = a > .5 && Math.sin(t * .8) > .5 ? "happy" : P.eyes;
}
function addPair(P, t, a) {   // pair-programming: turned toward Claude, explaining with one hand
  if (a <= 0) return;
  const g = .5 + .5 * Math.sin(t * 2.4);
  mixArm(P.arms.L, { sx: -.9 - .2 * g, sz: -.45, ex: -1.0, ez: .3, hy: -.9, curl: .1, thumb: .3 }, a);
  mixArm(P.arms.R, { sx: .05, sz: .95, ez: -2.0, ex: -.2, curl: 1.1, thumb: 1.2 }, a);
  P.headY += -.45 * a; P.headX += -.06 * a; P.mouth = Math.max(P.mouth, talkEnv(t) * a * (Math.sin(t * .9) > 0 ? 1 : .2)); P.brow += .3 * a;
}

// ---- interaction poses ----
function addType(P, t, a) {   // typing at the standing desk, glancing at the screen
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: -1.0, sz: -.1, ex: -.75, ez: .2, hy: .2, curl: .35 + .35 * Math.max(0, Math.sin(t * 13)), thumb: .6 }, a);
  mixArm(P.arms.R, { sx: -1.0, sz: .1, ex: -.75, ez: -.2, hy: -.2, curl: .35 + .35 * Math.max(0, Math.sin(t * 13 + 1.9)), thumb: .6 }, a);
  P.headX += .2 * a; P.headY += .06 * Math.sin(t * .8) * a; P.smile = Math.max(P.smile, .6);
}
function addGuitar(P, t, a) { // left hand on the neck, right hand strumming over the sound hole
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: -1.25, sz: -.55, ex: -1.25, ez: .55, hy: -.7, curl: .8, thumb: .9 }, a);
  mixArm(P.arms.R, { sx: -.55, sz: .2, ex: -1.05, ez: -.7 + .22 * Math.sin(t * 9), hy: .3, curl: .45, thumb: .8 }, a);
  P.headZ += .12 * Math.sin(t * 1.6) * a; P.headX += .08 * a; P.hipRoll += .03 * Math.sin(t * 1.6) * a;
  P.eyes = a > .5 && Math.sin(t * .7) > .2 ? "happy" : P.eyes; P.smile = Math.max(P.smile, 1);
}
function addSing(P, t, a) {   // mic to the mouth, other arm out wide, swaying
  if (a <= 0) return;
  mixArm(P.arms.R, { sx: -1.15, sz: .35, ex: -1.75, ez: -.45, hy: .4, curl: 1.15, thumb: 1.2 }, a);
  mixArm(P.arms.L, { sx: -.3, sz: -1.55 - .2 * Math.sin(t * 2.5), ex: -.35, ez: .1, hy: -1.4, curl: 0, thumb: .3 }, a);
  P.mouth = Math.max(P.mouth, (.45 + .55 * talkEnv(t * .8)) * a); P.headX += -.1 * a; P.hipRoll += .06 * Math.sin(t * 3) * a; P.twist += .08 * Math.sin(t * 1.5) * a;
  P.eyes = a > .5 && Math.sin(t * 1.1) > 0 ? "happy" : P.eyes; P.brow += .4 * a;
}
function addRead(P, t, a) {   // holding the book open, eyes down, a little nod
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: -.95, sz: -.15, ex: -1.15, ez: .55, hy: .9, curl: .55, thumb: .4 }, a);
  mixArm(P.arms.R, { sx: -.95, sz: .15, ex: -1.15, ez: -.55, hy: -.9, curl: .55, thumb: .4 }, a);
  P.headX += (.22 + .03 * Math.sin(t * 1.2)) * a; P.brow += .25 * a;
}
function addPet(P, t, a) {    // reaching down to pet the capybara's head
  if (a <= 0) return;
  mixArm(P.arms.L, { sx: -1.15 + .14 * Math.sin(t * 4), sz: -.05, ex: -.15, ez: .1, hy: -1.2, curl: .1, thumb: .4 }, a);
  P.headX += .2 * a; P.lean += .08 * a; P.eyes = a > .5 ? "happy" : P.eyes; P.smile = Math.max(P.smile, 1);
}

function buildProps(E) {
  const world = new THREE.Group();   // follows Emma's position and scale, but not his turn
  const desk = buildDesk(); desk.position.set(0, 0, .3); world.add(desk);
  const cards = buildCards(); cards.scale.setScalar(1.4); cards.position.y = -.42; world.add(cards);
  const capy = buildCapy(); capy.scale.setScalar(1.5); capy.position.set(.56, 0, .24); capy.rotation.y = -Math.PI / 2 - .25; world.add(capy);
  const notes = buildNotes(); world.add(notes);
  const spot = buildSpot(); world.add(spot);
  const guitar = buildGuitar(); guitar.scale.setScalar(1.3); guitar.position.set(.05, .04, .21); guitar.rotation.set(-.1, -.12, .95); E.rig.chest.add(guitar);
  const book = buildBook(); book.scale.setScalar(1.25); book.position.set(0, .16, .28); book.rotation.x = -.75; E.rig.chest.add(book);
  const mic = buildMic(); mic.scale.setScalar(1.7); mic.position.set(0, -.06, .02); mic.rotation.x = -.35; E.rig.arms.R.hand.add(mic);
  const suitcase = buildSuitcase(); suitcase.position.set(.3, 0, .06); suitcase.rotation.y = -.35; world.add(suitcase);
  const piano = buildPiano(); piano.position.set(.34, 0, -.12); piano.rotation.y = Math.PI / 2; world.add(piano);
  const bench = buildBench(); bench.position.set(0, 0, .02); world.add(bench);
  const claude = buildClaude(); claude.scale.setScalar(1.25); world.add(claude);
  const camera = buildCamera(); camera.position.set(0, -.07, .02); E.rig.arms.R.hand.add(camera);
  const popcorn = buildPopcorn(); popcorn.position.set(-.06, .02, .24); E.rig.chest.add(popcorn);
  const all = { desk, cards, capy, notes, spot, guitar, book, mic, suitcase, piano, camera, popcorn, bench, claude };
  for (const o of Object.values(all)) { o.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } }); o.userData.base = o.scale.x; o.visible = false; }
  return { world, all, amt: Object.fromEntries(Object.keys(all).map(k => [k, 0])) };
}
// pop each prop in with a little overshoot when its scene settles, shrink it away when Emma walks on
function updateProps(PR, want, t) {
  for (const [k, o] of Object.entries(PR.all)) {
    PR.amt[k] = approach(PR.amt[k], want.has(k) ? 1 : 0, .1);
    const a = PR.amt[k];
    o.visible = a > .01;
    if (!o.visible) continue;
    o.scale.setScalar(o.userData.base * Math.max(.001, easeBack(a)));
    if (o.userData.update) o.userData.update(t, a);
  }
}

