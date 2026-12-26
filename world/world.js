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
{ // soft shadows for half the price: only at the edge of a shadow are all sixteen looks needed. A radius of 0 means no shadows, without building the shaders again
  const C = THREE.ShaderChunk, k = "shadowmap_pars_fragment", i = C[k].indexOf("shadow = (", C[k].indexOf("TYPE_PCF_SOFT )")), at = (x, y) => `texture2DCompare(shadowMap, uv + texelSize * vec2(${x}., ${y}.), shadowCoord.z)`;
  C[k] = (C[k].slice(0, i) + `float few = ${[[0, 0], [1, 0], [0, 1], [1, 1], [-1, -1], [2, -1], [-1, 2], [2, 2]].map(q => at(...q)).join(" + ")}; if (few < .5) return 0.; if (few > 7.5) return 1.;\n` + C[k].slice(i)).replace("float shadow = 1.0;", "float shadow = 1.0; if (shadowRadius == 0.) return shadow;");
}
const cam = new THREE.PerspectiveCamera(46, 1, .1, 420), hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1), key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.DirectionalLight(0xffffff, .5);
key.castShadow = true; key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 2.5; scene.add(hemi, key, key.target, fill); scene.fog = new THREE.Fog(0xffffff, 40, 100); scene.matrixAutoUpdate = false;   // the scene never moves, so what stands still in it needs no sums
const RIG = new THREE.Group(); RIG.add(EMMA.root); scene.add(RIG);

// quality: starts at a level that suits the device and steps down by itself when frames take too long
const LEVELS = [{ px: 2, near: 46, far: 150, map: 2048, half: 20 }, { px: 1.5, near: 38, far: 118, map: 1536, half: 16 }, { px: 1.25, near: 34, far: 104, map: 1024, half: 13 }, { px: 1.05, near: 30, far: 90, map: 1024, half: 11 }, { px: .9, near: 26, far: 78, map: 768, half: 9 }, { px: .75, near: 24, far: 66, map: 0, half: 9 }];
let level = LOW ? 1 : 0;
function setLevel(n) {
  level = clamp(n, 0, LEVELS.length - 1); const L = LEVELS[level]; RN = L.near; RF = L.far; scene.fog.near = RF * .42; scene.fog.far = RF * .96; MAT_SIGN.uniforms.fogNear.value = scene.fog.near; MAT_SIGN.uniforms.fogFar.value = sea.material.uniforms.fogFar.value = scene.fog.far;
  key.shadow.radius = L.map ? 2.5 : 0; if (L.map) { key.shadow.mapSize.set(L.map, L.map); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } Object.assign(key.shadow.camera, { left: -L.half, right: L.half, top: L.half, bottom: -L.half, near: 1, far: 70 }); key.shadow.camera.updateProjectionMatrix(); } resize();
}
let VW = 1, VH = 1;                                  // the size of the picture on screen; follows turning the phone
function resize() {
  VW = canvas.clientWidth || innerWidth; VH = canvas.clientHeight || innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level].px)); gl.setSize(VW, VH, false); cam.aspect = VW / VH;
  cam.fov = cam.aspect > 1.9 ? 42 : cam.aspect < .7 ? 52 : 46; cam.updateProjectionMatrix();   // sideways phones are very wide: a tighter lens keeps Emma big and draws less
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else addEventListener("resize", resize);
const pace = { sum: 0, n: 0, rest: 0, slow: 0, good: 0, top: 0, fine: 21, first: 0, from: 0 };
function governor(ms) {                              // judges once a second; one long frame alone counts little
  if (ms > 250 || pace.rest-- > 0) return; pace.sum += Math.min(ms, 60); pace.n++; if (pace.sum < 1000) return; const avg = pace.avg = pace.sum / pace.n; pace.sum = pace.n = 0; pace.slow = avg > pace.fine ? pace.slow + (avg > 28 ? 2 : 1) : 0; pace.good = avg < 17.8 ? pace.good + 1 : 0; if (pace.good) { pace.first = 0; pace.fine = 21; }
  const go = n => { pace.slow = pace.good = 0; pace.rest = 12; setLevel(n); };
  if (pace.slow >= 2 && level < LEVELS.length - 1) {
    if (pace.tried) pace.top = level + 1; pace.tried = false; if (!pace.first) { pace.first = avg; pace.from = level; }
    if (level >= pace.from + 3 && avg > pace.first * .92) { pace.fine = pace.first * 1.15; pace.first = 0; go(pace.from + 1); }   // three steps changed nothing, so it's the screen that is slow (a phone saving power): keep the better picture
    else go(level + 1);
  } else if (pace.good > 25 && level > Math.max(pace.top, LOW ? 1 : 0)) { pace.tried = true; go(level - 1); }   // steady for half a minute: try one step nicer again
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
function lampAt(x, y, z, out) { const c = cellAt(x, z); let r = 0, g = 0, b = 0; if (c) for (const l of c.lamps) { const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2, R = l.r * l.r; if (d < R) { const f = (1 - d / R) ** 2 / 255; r += l.c[0] * f; g += l.c[1] * f; b += l.c[2] * f; } } out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b); return out; }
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
people.who = []; ON.put.push(() => { for (const w of WALKERS) w.nap = 0; });
const lin = h => rgbOf(h).map(v => SRGB_LUT[Math.round(v)]), any = (a, r) => lin(a[Math.floor(r() * a.length)]);
const route = pts => { const L = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return L; };
function along(o, s) { const T = o.len[o.len.length - 1]; s = ((s % T) + T) % T; let i = 0; while (o.len[i + 1] < s) i++; const a = o.pts[i], b = o.pts[(i + 1) % o.pts.length], u = (s - o.len[i]) / (o.len[i + 1] - o.len[i] || 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])]; }
function castPeople() {
  const r = mulberry32(77); WALKERS.forEach((w, i) => { w.look = [any(["#f0c8a0", "#c98d5e", "#8a5a3a", "#e8b48a", "#5f3d28"], r), any(["#e0604f", "#3f8fc4", "#f0b83a", "#5fae6a", "#c96fa8", "#f4efe0", "#7a6fd0", "#2f4f7a"], r), any(["#33415e", "#5a4a3f", "#7a8aa0", "#2f2f38", "#a8835a"], r), any(["#2a1a14", "#5a3520", "#c99a4a", "#1c1c22", "#8a3f24", "#b8b4b0"], r)]; w.v = .75 + r() * .4; w.p = r() * 6; w.go = 0; w.wave = 0; w.side = (r() - .5) * 1.1; w.s = .96 + r() * .16; if (w.pts) { w.len = route(w.pts); w.d = w.from * w.len[w.len.length - 1]; } w.w = i; });
}
const mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), UP = V3(0, 1, 0), tmp = V3(0, 0, 0), siz = V3(1, 1, 1), lampC = [0, 0, 0];
let talker = null, talkT = 0;
function movePeople(dt, t) {
  const p = RIG.position, waving = action && action.label === "Wave", I = people.inst, walk = I.iWalk.array; let n = 0, near = null, best = 2.5, fresh = false;
  for (const w of WALKERS) {
    if (w.nap > 0) { w.nap -= dt; if (w.pts) w.d += w.v * w.dir * dt; continue; }
    let x, z, ry; if (w.still) [x, z, ry] = w.still; else { [x, z, ry] = along(w, w.d); if (w.dir < 0) ry += Math.PI; x += Math.cos(ry) * w.side; z -= Math.sin(ry) * w.side; }
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > RF * .55) { w.nap = Math.min(1, (d - RF * .55) / 30); if (w.pts) w.d += w.v * w.dir * dt; continue; } if (n >= MAXP) break;
    const ahead = d < 1.5 && Math.abs(turnTo(ry, Math.atan2(dx, dz))) < 1.1, go = !w.still && !ahead && !(talker === w && talkT > 0 && d < 2.2) ? 1 : 0; w.go += (go - w.go) * ease(6, dt); if (w.pts) w.d += w.v * w.dir * w.go * dt; w.p += dt * (w.go * w.v * 8 + (w.wave > .1 ? 5 : 0));
    if (d < 2.6 && w.go < .5 && !w.keeper) ry = Math.atan2(dx, dz); w.ry = w.ry === undefined ? ry : w.ry + turnTo(w.ry, ry) * ease(7, dt); w.wave += ((waving && d < 7 ? 1 : 0) - w.wave) * ease(6, dt);
    const y = floorAt(x, z, (w.y ?? groundH(x, z)) + .3); w.y = y; w.x = x; w.z = z; mtx.compose(tmp.set(x, y + (w.up || 0), z), quat.setFromAxisAngle(UP, w.ry), siz.setScalar(w.s)); people.mesh.setMatrixAt(n, mtx);
    if (people.who[n] !== w) { people.who[n] = w; fresh = true; I.iSkin.array.set(w.look[0], n * 3); I.iShirt.array.set(w.look[1], n * 3); I.iPants.array.set(w.look[2], n * 3); I.iHair.array.set(w.look[3], n * 3); } I.iLamp.array.set(lampAt(x, y + .8, z, lampC), n * 3); walk[n * 3] = w.p; walk[n * 3 + 1] = w.go * .75; walk[n * 3 + 2] = w.wave; n++;
    if (w.words && d < best && Math.abs(y - p.y) < 1.6) { best = d; near = w; }
  }
  people.mesh.count = n; people.mesh.instanceMatrix.needsUpdate = I.iLamp.needsUpdate = I.iWalk.needsUpdate = true; if (fresh) I.iSkin.needsUpdate = I.iShirt.needsUpdate = I.iPants.needsUpdate = I.iHair.needsUpdate = true;
  talkT -= dt; if (near && near !== talker && talkT < 1.2 && speed < 3.5 && walked > 4 && !race.on) { talker = near; talkT = 4.2; $("say").textContent = near.words[Math.floor(Math.random() * near.words.length)]; } else if (!near && talkT < -.5) talker = null;
  const say = $("say"), on = talker && talkT > 0 && Math.hypot(talker.x - p.x, talker.z - p.z) < 4; if (on) { tmp.set(talker.x, talker.y + 1.5, talker.z).project(cam); say.style.transform = `translate(${(tmp.x + 1) / 2 * VW}px, ${(1 - tmp.y) / 2 * VH}px) translate(-50%, -100%)`; } say.classList.toggle("on", !!on && tmp.z < 1);
}

// ---------- traffic, animals, the ball (the train is in town2.js) ----------
const solidGeo = {}, once = (k, fn) => solidGeo[k] || (solidGeo[k] = (() => { const b = new Builder(); fn(b); return b.geometry(); })()), movers = [];
const mover = (geo, x, z, r, tick) => movers.push({ geo, x, z, r, tick, mesh: null });   // exists only while Emma is near
function castThings() {
  for (const c of CARS) { c.len = route(c.pts); c.d = c.from * c.len[c.len.length - 1]; c.now = c.v; mover(() => once(c.model, b => b.model(model(c.model), 0, 0, 0)), 0, 0, 95, (m, dt) => { let v = c.v; const [x, z] = along(c, c.d), [fx, fz] = along(c, c.d + 3.2), [gx, gz] = along(c, c.d + 1.6), long = c.model === "bus" ? 5.2 : 2.6, p = RIG.position; if (Math.min(Math.hypot(p.x - fx, p.z - fz), Math.hypot(p.x - gx, p.z - gz)) < 1.7) v = 0; for (const o of CARS) if (o !== c && o.pts === c.pts) { const T = c.len[c.len.length - 1], gap = ((o.d - c.d) % T + T) % T; if (gap < long + 2.4) v = Math.min(v, gap < long + 1 ? 0 : o.now); } for (const w of WALKERS) if (w.x !== undefined && Math.hypot(w.x - gx, w.z - gz) < 1.3) v = 0; c.now += (v - c.now) * ease(v < c.now ? 7 : 1.6, dt); c.d += c.now * dt; const [bx, bz] = along(c, c.d - long * .3), [ax, az] = along(c, c.d + long * .3); c.x = x; c.z = z; c.ry = Math.atan2(ax - bx, az - bz); m.position.set(x, 1.03, z); m.rotation.y = c.ry - Math.PI / 2; }); }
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

// ---------- the words on top ----------
let here = null, toldT = 0, shownT = 0;
function tell(s) { $("toast").textContent = s; $("toast").classList.add("on"); toldT = 2.6; }
function arrive(P) {
  here = P; $("name").textContent = P.name; $("line").textContent = P.line; const f = P.fact, box = $("fact"); box.replaceChildren(); const h = document.createElement("h2"); h.textContent = f.title; box.append(h);
  if (f.chips) { const ul = document.createElement("ul"); ul.className = "chips"; f.chips.forEach(c => { const li = document.createElement("li"); li.textContent = c; ul.append(li); }); box.append(ul); } if (f.bars) { const dl = document.createElement("dl"); f.bars.forEach(([n, v]) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = n; dd.innerHTML = `<i style="width:${v}%"></i><span>${v}%</span>`; dl.append(dt, dd); }); box.append(dl); }
  $("place").hidden = false; fold(VH < 480 || VW < 700); clearTimeout(arrive.t); arrive.t = setTimeout(() => fold(true), VW < 700 ? 5500 : 9000); try { history.replaceState(null, "", "#" + P.id); } catch (e) { /* the address just stays as it was */ }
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
function put0(P) { stopRace(); const [x, z, a] = P.at; RIG.position.set(x, groundH(x, z), z); rotY = heading = a; view.az = a + Math.PI; view.el = .24; speed = 0; flying = false; act(null); light(x, z); trail.length = 0; swimming = false; if (DRIVE.now) DRIVE.leave(); gather(); for (const f of ON.put) f(P); camera(0, true); talker = null; }
