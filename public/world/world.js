// Emma's world: walking, camera, light, everything that moves, and the few buttons on top. Needs engine.js and places.js.
"use strict";
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ---------- picture ----------
const canvas = $("stage"); let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch (e) { worldFail("This browser can't show 3D graphics, so the world can't open here."); throw e; }
gl.outputEncoding = THREE.sRGBEncoding; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
const cam = new THREE.PerspectiveCamera(46, 1, .1, 420), hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1), key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.DirectionalLight(0xffffff, .5);
key.castShadow = true; key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 2.5; scene.add(hemi, key, key.target, fill); scene.fog = new THREE.Fog(0xffffff, 40, 100);
const RIG = new THREE.Group(); RIG.add(EMMA.root); scene.add(RIG);

// quality: starts at a level that suits the device and steps down by itself when frames take too long
const LEVELS = [{ px: 2, near: 46, far: 150, map: 2048, half: 20 }, { px: 1.5, near: 38, far: 118, map: 1536, half: 16 }, { px: 1.25, near: 34, far: 104, map: 1024, half: 13 }, { px: 1.05, near: 30, far: 90, map: 1024, half: 11 }, { px: .9, near: 26, far: 78, map: 1024, half: 9 }, { px: .75, near: 24, far: 66, map: 0, half: 9 }];
let level = LOW ? 1 : 0;
function setLevel(n) {
  level = clamp(n, 0, LEVELS.length - 1); const L = LEVELS[level]; RN = L.near; RF = L.far; scene.fog.near = RF * .42; scene.fog.far = RF * .96; MAT_SIGN.uniforms.fogNear.value = scene.fog.near; MAT_SIGN.uniforms.fogFar.value = sea.material.uniforms.fogFar.value = scene.fog.far;
  key.castShadow = L.map > 0; if (L.map) { key.shadow.mapSize.set(L.map, L.map); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } Object.assign(key.shadow.camera, { left: -L.half, right: L.half, top: L.half, bottom: -L.half, near: 1, far: 70 }); key.shadow.camera.updateProjectionMatrix(); } resize();
}
let VW = 1, VH = 1;                                  // the size of the picture on screen; follows turning the phone
function resize() {
  VW = canvas.clientWidth || innerWidth; VH = canvas.clientHeight || innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level].px)); gl.setSize(VW, VH, false); cam.aspect = VW / VH;
  cam.fov = cam.aspect > 1.9 ? 42 : cam.aspect < .7 ? 52 : 46; cam.updateProjectionMatrix();   // sideways phones are very wide: a tighter lens keeps Emma big and draws less
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else addEventListener("resize", resize);
const pace = { sum: 0, n: 0, slow: 0, good: 0, top: 0 };
function governor(ms) {
  if (ms > 250) return; pace.sum += ms; if (++pace.n < 75) return; const avg = pace.sum / pace.n; pace.sum = pace.n = 0; pace.avg = avg; pace.slow = avg > 22 ? pace.slow + 1 : 0; pace.good = avg < 17.6 ? pace.good + 1 : 0;
  if (pace.slow >= 2 && level < LEVELS.length - 1) { if (pace.tried) pace.top = level + 1; pace.tried = false; pace.slow = pace.good = 0; setLevel(level + 1); }
  else if (pace.good > 20 && level > Math.max(pace.top, LOW ? 1 : 0)) { pace.good = 0; pace.tried = true; setLevel(level - 1); }   // steady for half a minute: try one step nicer again
}

// ---------- sky and light: a blend of the places nearby, so walking turns sunrise into noon into night ----------
const NUM = ["night", "day"], HEX = ["top", "low", "haze", "deep", "shallow", "cloud", "bits"], env = {};
const flat = e => { const o = {}; for (const k of NUM) o[k] = [e[k]]; for (const k of HEX) o[k] = rgbOf(e[k]); o.hs = rgbOf(e.hemi[0]); o.hg = rgbOf(e.hemi[1]); o.hi = [e.hemi[2]]; o.kc = rgbOf(e.key[0]); o.ki = [e.key[1]]; o.fc = rgbOf(e.fill[0]); o.fi = [e.fill[1]]; o.sun = e.sun; return o; };
const ENVS = PLACES.map(p => flat(p.env)), OPEN = flat(COUNTRY), lit3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255, THREE.SRGBColorSpace), raw3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255);
function light(x, z) {
  const w = PLACES.map(p => 1 - smooth(2, 30, rectDist(x, z, p))), rest = Math.max(0, 1 - w.reduce((a, b) => a + b, 0)), sum = rest + w.reduce((a, b) => a + b, 0);
  for (const k in OPEN) { const v = OPEN[k].map(n => n * rest / sum); ENVS.forEach((e, i) => { if (w[i]) e[k].forEach((n, j) => { v[j] += n * w[i] / sum; }); }); env[k] = v; }
  U.uNight.value = env.night[0]; U.uDay.value = env.day[0]; raw3(U.uSkyTop.value, env.top); raw3(U.uSkyLow.value, env.low); raw3(sky.material.uniforms.haze.value, env.haze); raw3(MAT_SIGN.uniforms.fogColor.value, env.haze); raw3(U.uDeep.value, env.deep); raw3(U.uShallow.value, env.shallow); raw3(U.uSunCol.value, env.kc.map(v => v * lerp(1, .8, env.night[0]))); U.uSun.value.set(...env.sun).normalize();
  lit3(scene.fog.color, env.haze); lit3(hemi.color, env.hs); lit3(hemi.groundColor, env.hg); hemi.intensity = env.hi[0]; lit3(key.color, env.kc); key.intensity = env.ki[0]; lit3(fill.color, env.fc); fill.intensity = env.fi[0]; lit3(clouds.material.color, env.cloud); lit3(clouds.material.emissive, env.cloud.map(v => v * .55));
}
const LAMP = { value: new THREE.Color() };           // the lamps around Emma, as one colour
function lampAt(x, y, z, out) { const c = CELLS.get(keyOf(x, z)); let r = 0, g = 0, b = 0; if (c) for (const l of c.lamps) { const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2, R = l.r * l.r; if (d < R) { const f = (1 - d / R) ** 2 / 255; r += l.c[0] * f; g += l.c[1] * f; b += l.c[2] * f; } } out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b); return out; }
function lampLight(m) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.uLamp = LAMP; s.fragmentShader = "uniform vec3 uLamp;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLamp;"); }; const k = m.type + Math.random(); m.customProgramCacheKey = () => k; }

// things that would hide Emma from the camera get a soft hole; only the chunks in between use this material
const MAT_HOLE = worldMaterial(function hole(s) { s.uniforms.uHole = uHole; s.fragmentShader = "uniform vec4 uHole;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + HOLE("vViewPosition.z")); });

// ---------- people: one mesh drawn many times, legs and arms swung by the graphics card ----------
const MAXP = 48, people = (() => {
  const b = new Builder(), part = [], add = (kind, swing, pivot, arm, fn) => { const n = b.n; fn(); for (let i = n; i < b.n; i++) part.push(kind, swing, pivot, arm); }, W = "#ffffff";
  for (const s of [-1, 1]) { add(2, s, .46, 0, () => b.box(.12, .38, .13, W, s * .075, .08, 0)); add(4, s, .46, 0, () => b.box(.13, .09, .2, W, s * .075, 0, .03)); add(1, -s, .78, 1, () => b.box(.085, .2, .1, W, s * .2, .6, 0)); add(0, -s, .78, 1, () => b.box(.07, .17, .08, W, s * .2, .44, 0)); }
  add(2, 0, 0, 0, () => b.box(.28, .12, .18, W, 0, .43, 0)); add(1, 0, 0, 0, () => b.box(.36, .32, .22, W, 0, .52, 0, { tx: .82, tz: .85 })); add(0, 0, 0, 0, () => { b.box(.09, .08, .09, W, 0, .83, 0); b.blob(.185, .19, .18, W, 0, 1.05, .01, { rough: .02 }); b.box(.05, .05, .05, W, 0, 1.0, .185); });
  add(3, 0, 0, 0, () => { b.blob(.205, .17, .2, W, 0, 1.13, -.035, { rough: .16 }); b.blob(.19, .2, .11, W, 0, 1.03, -.12, { rough: .16 }); }); for (const s of [-1, 1]) add(4, 0, 0, 0, () => b.box(.028, .045, .02, W, s * .07, 1.04, .175));
  const g = new THREE.InstancedBufferGeometry().copy(b.geometry()); g.deleteAttribute("lit"); g.setAttribute("part", new THREE.BufferAttribute(Float32Array.from(part), 4));
  const inst = {}; for (const k of ["iSkin", "iShirt", "iPants", "iHair", "iLamp", "iWalk"]) g.setAttribute(k, (inst[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)));
  const m = new THREE.MeshLambertMaterial({ flatShading: true }); m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight; s.vertexShader = "attribute vec4 col, part; attribute vec3 iSkin, iShirt, iPants, iHair, iLamp, iWalk; varying vec3 vP, vLa;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);").replace("#include <begin_vertex>", `vec3 transformed = position; vP = pow(col.rgb, vec3(2.2)) * (part.x < .5 ? iSkin : part.x < 1.5 ? iShirt : part.x < 2.5 ? iPants : part.x < 3.5 ? iHair : vec3(.02)); vLa = iLamp;
      float an = sin(iWalk.x) * iWalk.y * part.y * (part.w > .5 ? .8 : 1.); if (part.w > .5 && part.y < 0.) an = mix(an, -2.7 + sin(iWalk.x * 1.6) * .25, iWalk.z); float ca = cos(an), sa = sin(an), py = transformed.y - part.z; if (part.y != 0.) { transformed.y = part.z + py * ca - transformed.z * sa; transformed.z = py * sa + transformed.z * ca; } transformed.y += abs(cos(iWalk.x)) * .025 * iWalk.y;`);
    s.fragmentShader = "uniform float uNight; varying vec3 vP, vLa;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vP;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vLa * uNight * 1.8;");
  };
  const mesh = new THREE.InstancedMesh(g, m, MAXP); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); return { mesh, inst };
})();
const lin = h => rgbOf(h).map(v => SRGB_LUT[Math.round(v)]), any = (a, r) => lin(a[Math.floor(r() * a.length)]);
const route = pts => { const L = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return L; };
function along(o, s) { const T = o.len[o.len.length - 1]; s = ((s % T) + T) % T; let i = 0; while (o.len[i + 1] < s) i++; const a = o.pts[i], b = o.pts[(i + 1) % o.pts.length], u = (s - o.len[i]) / (o.len[i + 1] - o.len[i] || 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])]; }
function castPeople() {
  const r = mulberry32(77); WALKERS.forEach((w, i) => { w.look = [any(["#f0c8a0", "#c98d5e", "#8a5a3a", "#e8b48a", "#5f3d28"], r), any(["#e0604f", "#3f8fc4", "#f0b83a", "#5fae6a", "#c96fa8", "#f4efe0", "#7a6fd0", "#2f4f7a"], r), any(["#33415e", "#5a4a3f", "#7a8aa0", "#2f2f38", "#a8835a"], r), any(["#2a1a14", "#5a3520", "#c99a4a", "#1c1c22", "#8a3f24", "#b8b4b0"], r)]; w.v = .75 + r() * .4; w.p = r() * 6; w.go = 0; w.wave = 0; w.side = (r() - .5) * 1.1; w.s = .96 + r() * .16; if (w.pts) { w.len = route(w.pts); w.d = w.from * w.len[w.len.length - 1]; } w.w = i; });
}
const mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), UP = V3(0, 1, 0), tmp = V3(0, 0, 0), siz = V3(1, 1, 1), lampC = [0, 0, 0];
let talker = null, talkT = 0;
function movePeople(dt, t) {
  const p = RIG.position, waving = action && action.label === "Wave"; let n = 0, near = null, best = 2.5;
  for (const w of WALKERS) {
    let x, z, ry; if (w.still) [x, z, ry] = w.still; else { [x, z, ry] = along(w, w.d); if (w.dir < 0) ry += Math.PI; x += Math.cos(ry) * w.side; z -= Math.sin(ry) * w.side; }
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > RF * .55) { if (w.pts) w.d += w.v * w.dir * dt; continue; } if (n >= MAXP) break;
    const ahead = d < 1.5 && Math.abs(turnTo(ry, Math.atan2(dx, dz))) < 1.1, go = !w.still && !ahead && !(talker === w && talkT > 0 && d < 2.2) ? 1 : 0; w.go += (go - w.go) * ease(6, dt); if (w.pts) w.d += w.v * w.dir * w.go * dt; w.p += dt * (w.go * w.v * 8 + (w.wave > .1 ? 5 : 0));
    if (d < 2.6 && w.go < .5 && !w.keeper) ry = Math.atan2(dx, dz); w.ry = w.ry === undefined ? ry : w.ry + turnTo(w.ry, ry) * ease(7, dt); w.wave += ((waving && d < 7 ? 1 : 0) - w.wave) * ease(6, dt);
    const y = floorAt(x, z, (w.y ?? groundH(x, z)) + .3); w.y = y; w.x = x; w.z = z; mtx.compose(tmp.set(x, y, z), quat.setFromAxisAngle(UP, w.ry), siz.setScalar(w.s)); people.mesh.setMatrixAt(n, mtx);
    ["iSkin", "iShirt", "iPants", "iHair"].forEach((k, i) => people.inst[k].array.set(w.look[i], n * 3)); people.inst.iLamp.array.set(lampAt(x, y + .8, z, lampC), n * 3); people.inst.iWalk.array.set([w.p, w.go * .75, w.wave], n * 3); n++;
    if (w.words && d < best) { best = d; near = w; }
  }
  people.mesh.count = n; people.mesh.instanceMatrix.needsUpdate = true; for (const k in people.inst) people.inst[k].needsUpdate = true;
  talkT -= dt; if (near && near !== talker && talkT < 1.2) { talker = near; talkT = 4.2; $("say").textContent = near.words[Math.floor(Math.random() * near.words.length)]; } else if (!near && talkT < -.5) talker = null;
  const say = $("say"), on = talker && talkT > 0 && Math.hypot(talker.x - p.x, talker.z - p.z) < 4; if (on) { tmp.set(talker.x, talker.y + 1.5, talker.z).project(cam); say.style.transform = `translate(${(tmp.x + 1) / 2 * VW}px, ${(1 - tmp.y) / 2 * VH}px) translate(-50%, -100%)`; } say.classList.toggle("on", !!on && tmp.z < 1);
}

// ---------- traffic, the train, animals, the ball ----------
const solidGeo = {}, once = (k, fn) => solidGeo[k] || (solidGeo[k] = (() => { const b = new Builder(); fn(b); return b.geometry(); })()), movers = [];
const mover = (geo, x, z, r, tick) => movers.push({ geo, x, z, r, tick, mesh: null });   // exists only while Emma is near
function castThings() {
  for (const c of CARS) { c.len = route(c.pts); c.d = c.from * c.len[c.len.length - 1]; c.now = c.v; mover(() => once(c.model, b => b.model(model(c.model), 0, 0, 0)), 0, 0, 95, (m, dt) => { let v = c.v; const [x, z] = along(c, c.d), [fx, fz] = along(c, c.d + 3.2), [gx, gz] = along(c, c.d + 1.6), long = c.model === "bus" ? 5.2 : 2.6, p = RIG.position; if (Math.min(Math.hypot(p.x - fx, p.z - fz), Math.hypot(p.x - gx, p.z - gz)) < 1.7) v = 0; for (const o of CARS) if (o !== c && o.pts === c.pts) { const T = c.len[c.len.length - 1], gap = ((o.d - c.d) % T + T) % T; if (gap < long + 2.4) v = Math.min(v, gap < long + 1 ? 0 : o.now); } for (const w of WALKERS) if (w.x !== undefined && Math.hypot(w.x - gx, w.z - gz) < 1.3) v = 0; c.now += (v - c.now) * ease(v < c.now ? 7 : 1.6, dt); c.d += c.now * dt; const [bx, bz] = along(c, c.d - long * .3), [ax, az] = along(c, c.d + long * .3); c.x = x; c.z = z; c.ry = Math.atan2(ax - bx, az - bz); m.position.set(x, 1.03, z); m.rotation.y = c.ry - Math.PI / 2; }); }
  mover(() => once("train", b => { for (let i = 0; i < 4; i++) { const x = i * 7.3; b.box(7, 2.1, 2, "#dfe6ee", x, .3, 0); b.box(7.02, .3, 2.03, "#3fae6a", x, .75, 0); b.box(6.8, .3, 1.7, "#a9b2c0", x, 2.4, 0); b.box(6, .3, 1.5, "#2a2d36", x, 0, 0); for (const s of [-1, 1]) for (let j = 0; j < 6; j++) b.pane(.82, .75, "#ffe9b0", x - 2.75 + j * 1.1, 1.25, s * 1.02, { ry: s > 0 ? 0 : Math.PI, glow: NIGHT }); } b.pane(1.5, .8, "#fff6d8", 25.42, 1.2, 0, { ry: Math.PI / 2, glow: ALWAYS }); }), 119, -19.6, 90, (m, dt, t) => { const u = (t * 13) % 210; m.position.set(28 + u, 5, -19.6); m.visible = u < 160; });
  for (const d of DUCKS) mover(() => once("duck", b => b.model(model("duck"), 0, 0, 0)), d.x, d.z, 45, (m, dt, t) => { const a = d.p + t * d.w; m.position.set(d.x + Math.cos(a) * d.r, d.y + Math.sin(t * 2 + d.p) * .012, d.z + Math.sin(a) * d.r); m.rotation.y = -a + (d.w > 0 ? 0 : Math.PI); });
  for (const [x, z, ry, s] of CAPYS) mover(() => once("capy", b => drawCapy(b)), x, z, 45, (m, dt, t) => { m.visible = !(SAVE.friend && x === CAPYS[0][0]) && !(action && action.props && action.props.includes("capy") && Math.hypot(x - RIG.position.x, z - RIG.position.z) < 2.4); m.position.set(x, groundH(x, z), z); m.rotation.y = ry + Math.sin(t * .3 + x) * .12; m.scale.set(s, s * (1 + .025 * Math.sin(t * 2.2 + x)), s); });
  for (let i = 0; i < 6; i++) { const cx = [-58, -40, 20, 70, 76, -100][i], cz = [66, 72, 74, -56, -44, 60][i]; mover(() => once("gull", b => b.model(model("seagull_flying"), 0, 0, 0)), cx, cz, 80, (m, dt, t) => { const a = t * .28 + i * 1.7; m.position.set(cx + Math.cos(a) * 9, 8 + i % 3 * 1.6 + Math.sin(t * .8 + i) * .5, cz + Math.sin(a) * 9); m.rotation.set(0, -a, .22 + Math.sin(t * 3 + i) * .08); }); }
  mover(() => once("ball", b => b.blob(.16, .16, .16, "#ffffff", 0, 0, 0, { rough: 0 })), -112, -8, 60, (m, dt) => { roll(dt); m.position.set(ball.x, ball.y + .16, ball.z); m.rotation.x += ball.vz * dt * 6; m.rotation.z -= ball.vx * dt * 6; });
}
const ball = { x: -112, z: -8, y: 1.6, vx: 0, vz: 0, vy: 0 };
function roll(dt) {
  const p = RIG.position, dx = ball.x - p.x, dz = ball.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < .46 && Math.abs(ball.y - p.y) < .8) { const k = Math.max(1, speed * 1.45); if (speed > 1) SFX.kick(); ball.vx = dx / d * k; ball.vz = dz / d * k; ball.vy = speed > 2.4 ? 2.4 : .7; ball.x = p.x + dx / d * .47; ball.z = p.z + dz / d * .47; }
  ball.x += ball.vx * dt; ball.z += ball.vz * dt; ball.vy -= 9.8 * dt; ball.y += ball.vy * dt; const g = floorAt(ball.x, ball.z, ball.y); if (ball.y <= g) { ball.y = g; ball.vy = ball.vy < -1 ? -ball.vy * .5 : 0; const f = 1 - ease(.9, dt); ball.vx *= f; ball.vz *= f; }
  const q = { x: ball.x, z: ball.z }; pushOut(q, ball.y, .16); if (Math.abs(q.x - ball.x) > .002) ball.vx *= -.6; if (Math.abs(q.z - ball.z) > .002) ball.vz *= -.6; ball.x = q.x; ball.z = q.z;
  if (Math.abs(ball.z + 8) < 2.1 && Math.abs(ball.x + 112) > 10.1 && Math.abs(ball.x + 112) < 11.5) { scored(); home(); } else if (Math.hypot(ball.x + 112, ball.z + 8) > 26) home();
}
const home = () => Object.assign(ball, { x: -112, z: -8, y: 3, vx: 0, vz: 0, vy: 0 });
function moveThings(dt, t) {
  const p = RIG.position; for (const o of movers) { const far = o.r === 95 ? rectDist(p.x, p.z, PLACES[1]) > 40 : Math.hypot(o.x - p.x, o.z - p.z) > o.r + 15; if (far) { if (o.mesh) { scene.remove(o.mesh); o.mesh = null; } continue; } if (!o.mesh) { const g = o.geo(); o.mesh = new THREE.Mesh(g, MAT); o.mesh.castShadow = true; scene.add(o.mesh); } o.tick(o.mesh, dt, t); }
  if (!movers.some(o => o.mesh)) for (const k in solidGeo) { solidGeo[k].dispose(); delete solidGeo[k]; }
}
const bits = (() => {                                 // pollen, petals, sparks: a small box of drifting dots that travels with Emma
  const N = LOW ? 70 : 130, r = mulberry32(3), P = Float32Array.from({ length: N * 3 }, () => r()), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, at: { value: V3(0, 0, 0) }, tint: { value: new THREE.Color() }, px: { value: 1 } }, vertexShader: `uniform float uTime, px; uniform vec3 at; varying float vA; void main(){ vec3 b = vec3(22., 7., 22.), q = position * b + vec3(uTime * .35, -uTime * .28, sin(uTime * .3 + position.x * 40.) * .8); q = mod(q - at, b) - b * .5; vA = 1. - smoothstep(7., 11., length(q.xz)); q += at + vec3(0., 2.6, 0.); vec4 p = viewMatrix * vec4(q, 1.); gl_PointSize = min(9. * px, 26. * px / -p.z) * (.6 + .4 * position.y); gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform vec3 tint; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c * vec2(1., 1.5)); if (d > .5) discard; gl_FragColor = vec4(tint, .8 * vA); }` })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m;
})();
const shade = new THREE.Mesh(new THREE.CircleGeometry(.34, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0a18, map: softDot("rgba(255,255,255,.8)"), transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false })); scene.add(shade);

// ---------- walking ----------
const held = new Set(), stick = { x: 0, y: 0 }, KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
let ready = false, busy = false, shift = false, rotY = 0, heading = 0, speed = 0, phase = 0, walkW = 0, vy = 0, flying = false, air = 0, squash = 0, room = null, walked = 0, PROPS = null, action = null;
const WAVE = { label: "Wave", yaw: 0, pose: (P, t, a) => addWave(P, t, a, "R") }; let spotNow = null;
const open = () => busy || dance.on || $("map").open || $("goals").open;
addEventListener("keydown", e => { if (!ready || open() || e.ctrlKey || e.metaKey || e.altKey) return; const onBtn = e.target.closest("button, a"); if (KEYS[e.code]) { held.add(KEYS[e.code]); e.preventDefault(); } else if (e.code === "Space" && !onBtn) { e.preventDefault(); if (!e.repeat) jump(); } else if ((e.code === "KeyE" || (e.code === "Enter" && !onBtn)) && !e.repeat) doIt(); else if (e.code === "KeyM" && !e.repeat) openMap(); else if (e.code === "KeyR" && !e.repeat) toggleRide(); else if (e.code === "KeyG" && !e.repeat) openGoals(); });
addEventListener("keyup", e => { if (KEYS[e.code]) held.delete(KEYS[e.code]); }); for (const n of ["keydown", "keyup"]) addEventListener(n, e => { shift = e.shiftKey; }); addEventListener("blur", () => { held.clear(); shift = false; });
addEventListener("click", e => { const b = e.target.closest("button"); if (b && e.detail) b.blur(); });
$("jump").onclick = () => jump(); $("do").onclick = () => doIt();
function jump() { if (flying || !ready || open()) return; act(null); vy = riding ? 4.9 : 3.7; flying = true; SFX.jump(); }
function act(A) { action = A; if (A) { if (A !== WAVE) fold(true); if (PROPS) PROPS.world.rotation.y = facing(); heading = facing() + A.yaw; } label(); }
function doIt() { if (!ready || open()) return; if (action) return act(null); const h = spotNow || WAVE; if (h.run) { h.run(); spotNow = null; return label(); } if (riding && h !== WAVE) { if (swimming) return; toggleRide(); } act(h); if (h.photo) photo(h); }
function label() { const s = action ? (action === WAVE ? "Wave" : "Stop") : (spotNow || WAVE).label; if ($("doText").textContent !== s) $("doText").textContent = s; $("do").classList.toggle("hot", !!spotNow && !action); }
{ // the stick appears wherever the left thumb lands
  const zone = $("zone"), el = $("stick"), nub = el.firstElementChild; let id = null, x0 = 0, y0 = 0; const R = 46;
  const set = e => { let x = (e.clientX - x0) / R, y = (e.clientY - y0) / R; const m = Math.hypot(x, y); if (m > 1.5) { x0 += (x - x / m * 1.5) * R; y0 += (y - y / m * 1.5) * R; at(); } const k = Math.max(1, m); stick.x = x / k; stick.y = y / k; nub.style.transform = `translate(${stick.x * 38}px, ${stick.y * 38}px)`; }, at = () => { el.style.transform = `translate(${x0 - home0[0]}px, ${y0 - home0[1]}px)`; }; let home0 = [0, 0];
  zone.onpointerdown = e => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); el.style.transform = ""; const r = el.getBoundingClientRect(); home0 = [r.left + r.width / 2, r.top + r.height / 2]; x0 = clamp(e.clientX, r.width * .4, VW); y0 = clamp(e.clientY, 0, VH - r.height * .4); at(); el.classList.add("on"); set(e); };
  zone.onpointermove = e => { if (e.pointerId === id) set(e); }; zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; nub.style.transform = el.style.transform = ""; el.classList.remove("on"); };
}
const view = { swing: 0, az: 0, el: .24, d: 4.6, now: 4.6, x: 0, y: 0, z: 0, touched: 0 }, fingers = new Map(), zoom = k => { view.d = clamp(view.d * k, 2.2, 11); };
const facing = () => view.az + view.swing;      // where the camera really is, after sliding round a wall
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add("turning"); };
canvas.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY]; view.touched = performance.now(); if (fingers.size === 1) { const k = e.pointerType === "touch" ? .0085 : .006; view.az -= (now[0] - was[0]) * k; view.el = clamp(view.el + (now[1] - was[1]) * k * .7, -.12, 1.15); } else { const o = [...fingers].find(([k]) => k !== e.pointerId)[1], len = p => Math.hypot(p[0] - o[0], p[1] - o[1]); zoom(len(was) / Math.max(1, len(now))); } fingers.set(e.pointerId, now); };
canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); if (!fingers.size) canvas.classList.remove("turning"); };
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const dry = (x, z, y) => floorAt(x, z, y) > -.32 || (riding && landDist(x, z) > -40 && x > BOUND.x0 + 8 && x < BOUND.x0 + BOUND.w - 8 && z > BOUND.z0 + 4 && z < BOUND.z0 + BOUND.d - 4);
function move(dt) {
  let x = stick.x, y = stick.y; if (held.size) { x = held.has("right") - held.has("left"); y = held.has("down") - held.has("up"); } if (open() || (race.on && race.t < 0)) x = y = 0;
  const push = Math.min(1, Math.hypot(x, y)), go = push > .12, run = held.size ? shift : push > .9; if (go) { if (action) act(null); const c = Math.cos(facing()), s = Math.sin(facing()); heading = Math.atan2(x * c + y * s, -x * s + y * c); }
  const top = (riding ? 7 : 4.6) * (swimming ? .62 : 1) * (boost > 0 ? 1.55 : 1); speed += ((go ? (run ? top : (riding ? 3.2 : 2) * (held.size ? 1 : Math.max(.45, push))) : 0) - speed) * ease(9, dt); rotY += turnTo(rotY, heading) * ease(11, dt); const p = RIG.position;
  if (speed > .01) {
    const n = Math.max(1, Math.ceil(speed * dt / .12)); for (let i = 0; i < n; i++) { const q = { x: p.x + Math.sin(rotY) * speed * dt / n, z: p.z + Math.cos(rotY) * speed * dt / n }; const wide = riding ? .32 : .24; pushOut(q, p.y, wide); pushOut(q, p.y, wide); for (const c of CARS) if (c.x !== undefined) for (const s of c.model === "bus" ? [-1.9, 0, 1.9] : [-.65, .65]) { const cx = c.x + Math.sin(c.ry) * s, cz = c.z + Math.cos(c.ry) * s, d = Math.hypot(q.x - cx, q.z - cz) || 1, r = (c.model === "bus" ? 1.2 : .85) + .24; if (d < r) { q.x = cx + (q.x - cx) / d * r; q.z = cz + (q.z - cz) / d * r; } }
      if (dry(q.x, q.z, p.y)) { walked += Math.hypot(q.x - p.x, q.z - p.z); p.x = q.x; p.z = q.z; } else if (dry(q.x, p.z, p.y)) p.x = q.x; else if (dry(p.x, q.z, p.y)) p.z = q.z; }
    if (go && !fingers.size && performance.now() - view.touched > 900) { const d = turnTo(view.az, rotY + Math.PI); if (Math.abs(d) < 2.5) view.az += d * ease(held.size ? .8 : 1.05, dt); }   // the camera drifts round behind Emma
  }
  let fl = floorAt(p.x, p.z, p.y); const wet = riding && fl < SWIM + .1; if (wet) fl = SWIM; if (wet !== swimming) { swimming = wet; if (wet) SFX.splash(); } if (!flying && fl < p.y - .34) { flying = true; vy = 0; } if (flying) { vy -= 9.8 * dt; p.y += vy * dt; if (p.y <= fl && vy <= 0) { p.y = fl; flying = false; vy = 0; squash = 1; (swimming ? SFX.splash : SFX.land)(); } } else p.y += (fl - p.y) * ease(18, dt);
  const fast = clamp((speed - 1.6) / 2.6, 0, 1); walkW = clamp(speed / 1.2, 0, 1) * (1 + .55 * fast); phase += speed * dt * lerp(7.2, 4.6, fast); air += ((flying ? 1 : 0) - air) * ease(14, dt); squash *= 1 - ease(9, dt);
  room = null; for (const r of ROOMS) { const dx = p.x - r.x, dz = p.z - r.z; if (Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) room = r; }
  let hot = null, near = 9; if (!flying) for (const h of HOT) { const d = Math.hypot(p.x - h.x, p.z - h.z) / h.r - (h.run ? .6 : 0); if (d < (h.run ? .4 : 1) && d < near && (!h.when || h.when())) { hot = h; near = d; } } if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.05 && Math.abs(ball.y - p.y) < .8) hot = KICK; if (hot !== spotNow) { spotNow = hot; label(); }
}
const ACTS = [WAVE, DANCE];
function pose(t, dt) {
  const P = basePose(t, calm); addWalk(P, phase, walkW * (1 - air) * (1 - rideW)); for (const A of ACTS) { A.a = (A.a || 0) + ((A === action ? 1 : 0) - (A.a || 0)) * ease(7, dt); if (A.a > .002) A.pose(P, t, A.a); }
  if (air > .01 && !riding) { mixArm(P.arms.L, { sx: -.3, sz: -1.5, ex: -.5, ez: 0 }, air); mixArm(P.arms.R, { sx: -.3, sz: 1.5, ex: -.5, ez: 0 }, air); } const bend = (air * .35 + squash * .4) * (1 - rideW); for (const k of ["L", "R"]) { P.legs[k].hx -= bend; P.legs[k].kx += 2 * bend; } P.y -= squash * .025; addRide(P, rideW, t); P.rotY = rotY; applyPose(EMMA, P);
  if (PROPS) { const used = action && action.props || []; if (used.length || PROPS.busy) { updateProps(PROPS, new Set(used), t); PROPS.busy = Object.values(PROPS.all).some(o => o.visible); if (PROPS.all.camera.visible) { RIG.updateMatrixWorld(true); PROPS.all.camera.lookAt(EMMA.rig.F.getWorldPosition(tmp)); } } }
}
let holed = [];
function camera(dt, snap) {
  const p = RIG.position, k = snap ? 1 : ease(9, dt); view.x += (p.x - view.x) * k; view.z += (p.z - view.z) * k; view.y += (p.y - view.y) * (snap ? 1 : ease(6, dt));
  const h = .92 + rideW * .42, tall = cam.aspect < 1 ? 1.22 : 1, want = room ? Math.min(view.d, 2.9) : view.d * tall, el = room ? clamp(view.el, 0, .5) : view.el, c = Math.cos(el), dy = Math.sin(el);
  const reach = az => { const dx = Math.sin(az) * c, dz = Math.cos(az) * c; for (let s = .3; s <= want; s += .14) { const y = view.y + h + dy * s; if (blocked(view.x + dx * s, y, view.z + dz * s) || (room && y > room.top - .2)) return Math.max(.7, s - .28); } return want; };
  let turn = 0; const need = Math.min(want, 1.9), side = view.swing < 0 ? -1 : 1; if (reach(view.az) < need) { let best = reach(view.az); for (let i = 1; i < 14 && best < need; i++) { const a = Math.ceil(i / 2) * .24 * (i % 2 ? side : -side), r = reach(view.az + a); if (r > best + .1) { best = r; turn = a; } } }   // a wall right behind Emma: slide round to the nearest open side
  view.swing += (turn - view.swing) * (snap ? 1 : ease(7, dt)); const az = view.az + view.swing, dx = Math.sin(az) * c, dz = Math.cos(az) * c; let d = reach(az);
  view.now += (d - view.now) * (snap || d < view.now ? (snap ? 1 : ease(16, dt)) : ease(4, dt)); d = view.now; const X = view.x + dx * d, Z = view.z + dz * d, Y = Math.max(view.y + h + dy * d, groundH(X, Z) + .3, -.05); cam.position.set(X, Y, Z); cam.lookAt(view.x, view.y + h + .12 * Math.min(1, d / 4), view.z); { const side = dance.on && VW > 700 ? .12 : 0, up = dance.on && VW <= 700 ? .22 : 0; view.ox = (view.ox || 0) + (side - (view.ox || 0)) * k; view.oy = (view.oy || 0) + (up - (view.oy || 0)) * k; if (view.ox + view.oy > .002) cam.setViewOffset(VW, VH, view.ox * VW, view.oy * VH, VW, VH); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); } cam.updateMatrixWorld();
  EMMA.root.visible = d > .85; tmp.set(p.x, p.y + .7, p.z).project(cam); const px = gl.getPixelRatio(), H = VH * px; uHole.value.set((tmp.x + 1) / 2 * VW * px, (tmp.y + 1) / 2 * H, H * clamp(1.5 / d, .16, .6) , d - .75);
  const near = new Set(); if (!room) for (let i = 0; i < 4; i++) { const u = .25 + i * .25, a = lerp(p.x, X, u), b = lerp(p.z, Z, u); for (const [i, j] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { const c = CHUNKS.get(keyOf(a + i, b + j)); if (c && c.near && c.near[0]) near.add(c.near[0]); } } for (const m of holed) if (!near.has(m) && m.material === MAT_HOLE) m.material = MAT; holed = [...near].filter(m => m.material === MAT || m.material === MAT_HOLE); for (const m of holed) m.material = MAT_HOLE;
}

// ---------- the words on top ----------
let here = null, toldT = 0, shownT = 0;
function tell(s) { $("toast").textContent = s; $("toast").classList.add("on"); toldT = 2.6; }
function arrive(P) {
  here = P; $("name").textContent = P.name; $("line").textContent = P.line; const f = P.fact, box = $("fact"); box.replaceChildren(); const h = document.createElement("h2"); h.textContent = f.title; box.append(h);
  if (f.chips) { const ul = document.createElement("ul"); ul.className = "chips"; f.chips.forEach(c => { const li = document.createElement("li"); li.textContent = c; ul.append(li); }); box.append(ul); } if (f.bars) { const dl = document.createElement("dl"); f.bars.forEach(([n, v]) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = n; dd.innerHTML = `<i style="width:${v}%"></i><span>${v}%</span>`; dl.append(dt, dd); }); box.append(dl); }
  $("place").hidden = false; fold(VH < 480); clearTimeout(arrive.t); arrive.t = setTimeout(() => fold(true), VW < 700 ? 5500 : 9000); try { history.replaceState(null, "", "#" + P.id); } catch (e) { /* the address just stays as it was */ }
}
const fold = f => { $("place").classList.toggle("folded", f); $("more").setAttribute("aria-expanded", !f); }; $("more").onclick = () => { clearTimeout(arrive.t); fold(!$("place").classList.contains("folded")); };
function words(dt) { const p = RIG.position, P = PLACES.find(q => rectDist(p.x, p.z, q) < -3); if (P && P !== here) arrive(P); toldT -= dt; if (toldT < 0) $("toast").classList.remove("on"); if ((walked > 5 || (shownT += dt) > 14) && !words.gone) { words.gone = true; $("help").classList.add("gone"); } }

// ---------- the map ----------
function drawMap() {
  const c = $("mapPic"), T = U.uSplat.value.image, w = c.width = T.width, h = c.height = T.height, g = c.getContext("2d"), I = g.createImageData(w, h), a = T.data, mix = (p, q, u) => p.map((v, i) => lerp(v, q[i], u));
  for (let i = 0; i < w * h; i++) { const d = (a[i * 4 + 1] / 255 - .5) * 40, x = BOUND.x0 + (i % w) / w * BOUND.w, G = grassAt(x, 0); let q = d < -1 ? mix([88, 178, 200], [52, 136, 172], smooth(2, 14, -d)) : d < 1.5 ? [232, 214, 164] : G.map(v => v * 1.12); if (d > -1 && a[i * 4] > 127) q = a[i * 4 + 2] < 60 ? [214, 176, 124] : a[i * 4 + 2] < 190 ? [206, 200, 188] : [92, 84, 120]; I.data.set([q[0], q[1], q[2], 255], i * 4); } g.putImageData(I, 0, 0);
  const X = x => (x - BOUND.x0) / BOUND.w * w, Z = z => (z - BOUND.z0) / BOUND.d * h, seen = new Set(); for (const c of CELLS.values()) for (const s of c.solids) { if (s.r || seen.has(s) || s.w * s.d < 3.5 || !s.cam) continue; seen.add(s); g.save(); g.translate(X(s.x), Z(s.z)); g.rotate(-Math.atan2(s.s, s.c)); g.fillStyle = s.x > 60 ? "#ffcf7a" : s.x < -60 ? "#c4613a" : "#f4f0e6"; g.fillRect(-s.w * w / BOUND.w, -s.d * h / BOUND.d, s.w * 2 * w / BOUND.w, s.d * 2 * h / BOUND.d); g.restore(); }
  for (const P of PLACES) { const b = document.createElement("button"); b.className = "pin"; b.style.left = (P.x - BOUND.x0) / BOUND.w * 100 + "%"; b.style.top = (P.z - BOUND.z0) / BOUND.d * 100 + "%"; b.textContent = P.name; b.onclick = () => travel(P); $("pins").append(b); }
}
function openMap() { if (open() || !ready) return; if (!drawMap.done) { drawMap.done = true; drawMap(); } const p = RIG.position, m = $("me"); m.style.left = (p.x - BOUND.x0) / BOUND.w * 100 + "%"; m.style.top = (p.z - BOUND.z0) / BOUND.d * 100 + "%"; { const g = tracked(), q = g && g.at(p), a = $("aim"); a.hidden = !q; if (q) { a.style.left = (q[0] - BOUND.x0) / BOUND.w * 100 + "%"; a.style.top = (q[1] - BOUND.z0) / BOUND.d * 100 + "%"; } } held.clear(); $("map").showModal(); }
$("mapBtn").onclick = openMap; $("mapClose").onclick = () => $("map").close(); $("map").onclick = e => { if (e.target === $("map")) $("map").close(); };
const frameDone = () => new Promise(r => requestAnimationFrame(r));
async function settle(x, z, tick) { let first = 0; for (let i = 0; i < 900; i++) { const left = stream(x, z, 26); first = Math.max(first, left); if (tick) tick(first ? 1 - left / first : 1); if (!left && i > 1) break; await frameDone(); } }
async function travel(P) {
  $("map").close(); if (busy) return; busy = true; held.clear(); $("fade").classList.add("on"); await new Promise(r => setTimeout(r, calm ? 0 : 320)); put0(P); await settle(P.at[0], P.at[1]); busy = false; $("fade").classList.remove("on"); arrive(P);
}
function put0(P) { stopRace(); const [x, z, a] = P.at; RIG.position.set(x, groundH(x, z), z); rotY = heading = a; view.az = a + Math.PI; view.el = .24; speed = 0; flying = false; act(null); light(x, z); trail.length = 0; swimming = false; gather(); camera(0, true); talker = null; }

// ---------- every frame ----------
let before = 0, ticks = 0;
function step(t, dt) {
  U.uTime.value = calm ? t * .3 : t; const p = RIG.position; if (!busy) { move(dt); stream(p.x, p.z, LOW ? 3 : 4, Math.sin(rotY) * speed / 3, Math.cos(rotY) * speed / 3); } light(p.x, p.z); lampAt(p.x, p.y + .8, p.z, lampC); LAMP.value.setRGB(lampC[0] + .1, lampC[1] + .09, lampC[2] + .12).multiplyScalar(U.uNight.value * 1.7);
  pose(t, dt); camera(dt); movePeople(dt, t); moveThings(dt, t); gameStep(dt, t); words(dt); const s = U.uSun.value, snap = 2 * LEVELS[level].half / (LEVELS[level].map || 1024) * 8, sx = Math.round((p.x - Math.sin(view.az) * 4) / snap) * snap, sz = Math.round((p.z - Math.cos(view.az) * 4) / snap) * snap; key.target.position.set(sx, p.y, sz); key.position.set(sx + s.x * 34, p.y + s.y * 34, sz + s.z * 34); fill.position.set(p.x - s.x * 10, p.y + 5, p.z - s.z * 10); fill.target = RIG;
  sky.position.copy(cam.position); clouds.position.set(p.x, 0, p.z); clouds.rotation.y = t * .004; sea.position.x = Math.round(p.x / SEA_CELL) * SEA_CELL; sea.position.z = Math.round(p.z / SEA_CELL) * SEA_CELL;
  const b = bits.material.uniforms; b.at.value.copy(p); raw3(b.tint.value, env.bits); b.px.value = gl.getPixelRatio(); const fl = floorAt(p.x, p.z, p.y); shade.position.set(p.x, fl + .045, p.z); shade.scale.setScalar(clamp(1 - (p.y - fl) * .4, .3, 1) * (1 + rideW)); shade.visible = !swimming;
  gl.shadowMap.needsUpdate = key.castShadow && (!LOW || ++ticks % 2 === 0); gl.render(scene, cam); takeShot();
}
function frame(now) { requestAnimationFrame(frame); const ms = now - before * 1000; before = now / 1000; if (document.hidden) return; if (!busy) governor(ms); step(now / 1000, Math.min(.05, ms / 1000 || .016)); }

// ---------- opening ----------
(async () => {
  const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load("40px 'Dela Gothic One'", "Emma " + GLYPHS), document.fonts.load("700 20px 'Zen Kaku Gothic New'", "Emma")]).catch(() => {}), new Promise(r => setTimeout(r, 3500))]) : null;
  worldLoad(.04, "Fetching the island"); await Promise.all([loadPack("/film/props.bin", u => worldLoad(.04 + .46 * u, "Fetching the island")), loadEmma(EMMA)]); await fonts;
  worldLoad(.55, "Drawing the coastline"); await frameDone(); await frameDone(); buildPlaces(); paintSplat(); castPeople(); castThings(); worldLoad(.62, "Waking Emma up"); await frameDone();
  const seen = new Set(); EMMA.root.traverse(o => { if (o.material && !seen.has(o.material)) { seen.add(o.material); lampLight(o.material); } }); PROPS = buildProps(EMMA); RIG.add(PROPS.world); for (const h of HOT) if (h.pose) ACTS.push(h); store.load(); gameSetup();
  setLevel(level); const start = PLACES.find(p => "#" + p.id === location.hash) || PLACES[0]; put0(start); await settle(start.at[0], start.at[1], u => worldLoad(.62 + .33 * u, "Planting trees and painting houses")); gl.compile(scene, cam); worldLoad(1, "Ready");
  ready = true; label(); before = performance.now() / 1000; requestAnimationFrame(frame); await frameDone(); await frameDone(); worldReady(); arrive(start); act(WAVE); setTimeout(() => { if (action === WAVE) act(null); }, 2800);
})().catch(e => { console.error(e); worldFail("The world could not load. Check your connection and reload."); });
