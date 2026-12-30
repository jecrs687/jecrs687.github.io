// Emma's world: walking, camera, light, everything that moves, and the few buttons on top. Needs engine.js and places.js.
"use strict";
const $ = id => document.getElementById(id);
let calm = OPT.still;                                 // less motion: from the settings, which start from what the device asks for
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ---------- picture ----------
const canvas = $("stage"); let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch (e) { worldFail("This browser can't show 3D graphics, so the world can't open here. The website works without it."); throw e; }
const oops = text => { const o = $("oops"); o.hidden = !text; o.firstElementChild.textContent = text; };
canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); gl.lost = true; if (typeof store === "object") store.save(); gl.lostT = setTimeout(() => oops("The picture was cleared to save memory. Your progress is safe."), 1200); });
canvas.addEventListener("webglcontextrestored", () => { gl.lost = false; clearTimeout(gl.lostT); oops(""); });
gl.outputEncoding = THREE.sRGBEncoding; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = .88; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
{ // soft shadows for half the price: only at the edge of a shadow are all sixteen looks needed. A radius of 0 means no shadows, without building the shaders again
  const C = THREE.ShaderChunk, k = "shadowmap_pars_fragment", i = C[k].indexOf("shadow = (", C[k].indexOf("TYPE_PCF_SOFT )")), at = (x, y) => `texture2DCompare(shadowMap, uv + texelSize * vec2(${x}., ${y}.), shadowCoord.z)`;
  C[k] = (C[k].slice(0, i) + `float few = ${[[0, 0], [1, 0], [0, 1], [1, 1], [-1, -1], [2, -1], [-1, 2], [2, 2]].map(q => at(...q)).join(" + ")}; if (few < .5) return 0.; if (few > 7.5) return 1.;\n` + C[k].slice(i)).replace("float shadow = 1.0;", "float shadow = 1.0; if (shadowRadius == 0.) return shadow;");
  C.fog_fragment = C.fog_fragment.replace("smoothstep( fogNear, fogFar, vFogDepth )", "smoothstep(fogNear, fogFar, vFogDepth) * .74");   // haze never hides a thing completely: beyond the last chunk the far view goes on in the same tint
}
const cam = new THREE.PerspectiveCamera(46, 1, .1, 420), hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1), key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.DirectionalLight(0xffffff, .5);
key.castShadow = true; key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 2.5; scene.add(hemi, key, key.target, fill); scene.fog = new THREE.Fog(0xffffff, 40, 100); scene.matrixAutoUpdate = false;   // the scene never moves, so what stands still in it needs no sums
const RIG = new THREE.Group(); RIG.add(EMMA.root); scene.add(RIG);

// quality: starts at a level that suits the device and steps down by itself when frames take too long
const LEVELS = [{ px: 1.4, near: 46, far: 150, map: 2048, half: 20 }, { px: 1.35, near: 38, far: 118, map: 1536, half: 16 }, { px: 1.25, near: 34, far: 104, map: 1024, half: 13 }, { px: 1.05, near: 30, far: 90, map: 1024, half: 11 }, { px: .9, near: 26, far: 78, map: 768, half: 9 }, { px: .75, near: 24, far: 66, map: 0, half: 9 }];
const HOME = LOW ? 1 : 0, SHOWN = [90, 78, 50, 40, 25, 8]; let level = chosenLevel();   // SHOWN: where each automatic level stands on the quality slider
// What the quality slider switches on, from light to heavy: [from this percentage, key, name].
const TECHNIQUES = [[10, "shadows", "Sun shadows"], [15, "daylight", "Light between buildings"], [20, "traffic", "Traffic"], [45, "detail", "Fine surfaces"], [48, "interior", "Real interiors"], [55, "film", "Film colour and glow"], [62, "ao", "Contact shadows"], [68, "mirror", "Reflections"], [73, "shafts", "Sunbeams"], [76, "blur", "Motion blur"], [85, "fine", "Sharp shadows"], [96, "super", "Extra resolution"]];
const REACH = LOW ? { far: 185, near: 58 } : { far: 230, near: 80 };   // the end of the distance slider
const sightOf = u => u < 50 ? { far: lerp(40, 150, u / 50), near: lerp(18, 46, u / 50) } : { far: lerp(150, REACH.far, u / 50 - 1), near: lerp(46, REACH.near, u / 50 - 1) };
// PICTURE: the picture as it is drawn now. Automatic follows the level; else the slider decides about every technique by itself.
const PICTURE = {};
function plan() {
  const L = LEVELS[level], q = OPT.q, film = level < 2 && !(LOW && level);
  if (OPT.quality === "auto") Object.assign(PICTURE, { px: L.px, map: L.map, half: L.half, shadows: L.map > 0, daylight: true, traffic: [1, 1, .8, .6, .4, .25][level], detail: level < 3, interior: level < 3, film, ao: film, mirror: film, shafts: film && !LOW, blur: film, fine: L.map > 2000, super: false, air: LOW || level ? 3 : 2, dust: level, grass: level < 2 ? 1 : level < 4 ? 2 : 3, every: level > 2 ? 3 : LOW ? 2 : 1, people: 1, budget: LOW ? 1.6e6 : 3.7e6 });
  else {
    for (const [from, k] of TECHNIQUES) PICTURE[k] = q >= from;
    const [map, half] = q < 10 ? [0, 9] : q < 30 ? [768, 9] : q < 45 ? [1024, 11] : q < 65 ? [1024, 13] : q < 85 ? [1536, 16] : q < 96 || LOW ? [2048, 20] : [4096, 24];
    Object.assign(PICTURE, { px: q < 50 ? lerp(.6, 1.25, q / 50) : q < 96 ? lerp(1.25, 1.4, (q - 50) / 45) : 2, map, half, air: q < 85 || LOW ? 3 : 2, dust: q < 25 ? 4 : q < 60 ? 2 : 0, grass: q < 40 ? 3 : q < 70 ? 2 : 1, every: q < 45 ? 3 : LOW ? 2 : 1, people: q < 20 ? .4 : q < 45 ? .7 : 1, traffic: q < 20 ? 0 : clamp(q / 80, .3, 1), budget: LOW ? (q < 96 ? 1.6e6 : 2.4e6) : q < 96 ? 3.7e6 : 8.3e6 });
  }
  const own = OPT.sight >= 0; Object.assign(PICTURE, own ? sightOf(OPT.sight) : { far: L.far, near: L.near });
  PICTURE.q = OPT.quality === "auto" ? SHOWN[level] : q; PICTURE.sight = own ? OPT.sight : Math.round((L.far - 40) / 2.2);   // what the sliders show
}
plan();
function setLevel(n) {
  level = clamp(n, 0, LEVELS.length - 1); plan(); RN = PICTURE.near; RF = PICTURE.far; scene.fog.near = RF * .42; scene.fog.far = RF * .96; MAT_SIGN.uniforms.fogNear.value = scene.fog.near; MAT_SIGN.uniforms.fogFar.value = sea.material.uniforms.fogFar.value = scene.fog.far;
  key.shadow.radius = PICTURE.map ? 2.5 : 0; if (PICTURE.map) { key.shadow.mapSize.set(PICTURE.map, PICTURE.map); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } Object.assign(key.shadow.camera, { left: -PICTURE.half, right: PICTURE.half, top: PICTURE.half, bottom: -PICTURE.half, near: 1, far: 70 }); key.shadow.camera.updateProjectionMatrix(); } resize();
}
let VW = 1, VH = 1;                                  // the size of the picture on screen; follows turning the phone
function resize() {
  VW = canvas.clientWidth || innerWidth; VH = canvas.clientHeight || innerHeight;
  // Bound the colour and depth attachments on high-DPI and ultrawide screens.
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, PICTURE.px, Math.sqrt(PICTURE.budget / (VW * VH))));
  gl.setSize(VW, VH, false); cam.aspect = VW / VH;
  if (typeof islandLight !== "undefined") islandLight.resize();
  cam.fov = cam.aspect > 1.9 ? 42 : cam.aspect < .7 ? 52 : 46; cam.updateProjectionMatrix();   // sideways phones are very wide: a tighter lens keeps Emma big and draws less
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else addEventListener("resize", resize);
const pace = { sum: 0, n: 0, rest: 0, slow: 0, good: 0, top: 0, fine: 21, probe: 0, asked: false };
function governor(ms) {                              // judges once a second; one long frame alone counts little
  if (OPT.quality !== "auto" || ms > 250 || pace.rest-- > 0) return; pace.sum += Math.min(ms, 60); pace.n++; if (pace.sum < 1000) return; const avg = pace.avg = pace.sum / pace.n; pace.sum = pace.n = 0; pace.slow = avg > pace.fine ? pace.slow + (avg > 28 ? 2 : 1) : 0; pace.good = avg < 17.8 ? pace.good + 1 : 0;
  const go = n => { pace.slow = pace.good = 0; pace.rest = 12; setLevel(n); try { localStorage.setItem("emma-level", level); } catch { /* it learns again next time */ } };
  if (pace.slow >= 2 && level < LEVELS.length - 1) {
    if (!pace.asked && avg > 28 && avg < 38) { pace.asked = true; pace.slow = 0; pace.probe = 5; return; }   // a phone saving power shows 30 pictures a second, however light they are: look first, then judge
    if (pace.tried) pace.top = level + 1; pace.tried = false; go(level + (avg > 30 ? 2 : 1));
  } else if (pace.good > 25 && level > Math.max(pace.top, HOME)) { pace.tried = true; go(level - 1); }   // steady for half a minute: try one step nicer again
}
function idlePace(times) {                           // how often the screen asks for a picture while nothing is drawn
  const mid = [...times].sort((a, b) => a - b)[times.length >> 1]; pace.fine = mid > 29 && mid < 40 ? 38 : 21; return pace.fine > 30;
}
function chosenLevel() { let l = NaN; try { l = parseInt(localStorage.getItem("emma-level")); } catch { /* none */ } if (OPT.quality === "high" || OPT.quality === "low") { OPT.q = OPT.quality === "low" ? 25 : LOW ? 80 : 90; if (OPT.quality === "low") OPT.sight = 18; OPT.quality = "own"; } return clamp(l >= 0 ? l : HOME, HOME, LEVELS.length - 1); }

// ---------- sky and light: a blend of the places nearby, so walking turns sunrise into noon into night ----------
const NUM = ["night", "day"], HEX = ["top", "low", "haze", "deep", "shallow", "cloud", "bits"], env = {};
const flat = e => { const o = {}; for (const k of NUM) o[k] = [e[k]]; for (const k of HEX) o[k] = rgbOf(e[k]); o.hs = rgbOf(e.hemi[0]); o.hg = rgbOf(e.hemi[1]); o.hi = [e.hemi[2]]; o.kc = rgbOf(e.key[0]); o.ki = [e.key[1]]; o.fc = rgbOf(e.fill[0]); o.fi = [e.fill[1]]; o.sun = e.sun; return o; };
const ENVS = PLACES.map(p => flat(p.env)), OPEN = flat(COUNTRY), PARTY = flat({ top: "#0f1238", low: "#7a3a70", haze: "#3a2a5e", hemi: ["#9a94e8", "#7a5670", .62], key: ["#b0acff", .5], fill: ["#ffb070", .4], sun: [.4, .6, .5], night: 1, day: .45, deep: "#1a1f55", shallow: "#4a4f8a", cloud: "#8a5a88", bits: "#ffd08a" }), lit3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255, THREE.SRGBColorSpace), raw3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255);
const lightAt = [1e9, 0];                            // the light follows Emma a second late, so a fast ride or flight never flips the sky
function light(x, z) {
  const L = lightAt, late = Math.hypot(x - L[0], z - L[1]) < 45 ? .06 : 1; x = L[0] += (x - L[0]) * late; z = L[1] += (z - L[1]) * late;
  const w = PLACES.map(p => 1 - smooth(-16, 32, rectDist(x, z, p)));
  if (x > 8000) w[2] = .86 * (1 - smooth(20,125,Math.min(Math.hypot(x-malta.beggars[0],z-malta.beggars[1]),Math.hypot(x-40546,z-19504)*.52)));
  if (x > 8000) w[2] *= smooth(49,96,Math.hypot(x-maltaSites.mercury[0],z-maltaSites.mercury[1]));
  // The lower, open steps share Bay Street daylight. The covered end
  // above the cross passage blends back into the club lighting.
  if (x > 8000) w[2] *= smooth(46,77,Math.hypot(x-40501,z-19480));
  const rest = Math.max(0, 1 - w.reduce((a, b) => a + b, 0)), sum = rest + w.reduce((a, b) => a + b, 0);
  for (const k in OPEN) { const v = OPEN[k].map(n => n * rest / sum); ENVS.forEach((e, i) => { if (w[i]) e[k].forEach((n, j) => { v[j] += n * w[i] / sum; }); }); const f = (FESTA.night || 0) * w[0]; env[k] = f ? v.map((n, j) => lerp(n, PARTY[k][j], f)) : v; }
  gl.toneMappingExposure=.88;
  if(x>8000) {
    const day=1-env.night[0];
    // Afternoon sun over the bus terminal. Blend the direction across
    // Floriana so shadow maps and the sky stay aligned on approach.
    const plaza=1-smooth(100,480,Math.hypot(x-42316.3,z-22686.4));
    gl.toneMappingExposure-=.49*day*(1-smooth(55,178,Math.hypot(x-42316.3,z-22686.4)));
    env.sun=env.sun.map((v,i)=>lerp(v,lerp([.44,.86,.38][i],[-.46,.56,.704][i],plaza),day));
    // The light stored with St John's was traced for this afternoon sun.
    const square=day*(1-smooth(70,190,Math.hypot(x-stJohns.at[0],z-stJohns.at[2])));
    if(square>0) env.sun=env.sun.map((v,i)=>lerp(v,stJohns.SUN[i],square));
    const grove=day*(1-smooth(95,315,Math.hypot(x-36893,z-21652)));
    if(grove>0) env.sun=env.sun.map((v,i)=>lerp(v,[.637,.747,-.195][i],grove));
  }
  U.uNight.value = env.night[0]; U.uDay.value = env.day[0]; raw3(U.uSkyTop.value, env.top); raw3(U.uSkyLow.value, env.low); raw3(sky.material.uniforms.haze.value, env.haze); raw3(MAT_SIGN.uniforms.fogColor.value, env.haze); raw3(U.uDeep.value, env.deep); raw3(U.uShallow.value, env.shallow); raw3(U.uSunCol.value, env.kc.map(v => v * lerp(1, .8, env.night[0]))); U.uSun.value.set(...env.sun).normalize();
  for (const m of probeMaterials) m.envMapIntensity = .32 * U.uDay.value;
  lit3(scene.fog.color, env.haze); lit3(hemi.color, env.hs); lit3(hemi.groundColor, env.hg); hemi.intensity = env.hi[0] * .67; lit3(key.color, env.kc); key.intensity = env.ki[0]; lit3(fill.color, env.fc); fill.intensity = env.fi[0] * .49; raw3(U.uCloudTint.value, env.cloud);
  if(x>8000) {
    const day=1-env.night[0];
    // Sunlit limestone returns warm light into the narrow lanes.
    hemi.groundColor.r=lerp(hemi.groundColor.r,.59,day);
    hemi.groundColor.g=lerp(hemi.groundColor.g,.49,day);
    hemi.groundColor.b=lerp(hemi.groundColor.b,.41,day);
    hemi.color.r=lerp(hemi.color.r,.65,day*.65);
    hemi.color.g=lerp(hemi.color.g,.79,day*.65);
    hemi.color.b=lerp(hemi.color.b,1,day*.65);
    hemi.intensity*=1+.24*day;
    key.intensity*=1+.55*day;
    fill.intensity*=1+.24*day;
  }
}
// the whole island from afar, in one drawing: hills, houses and landmarks as plain shapes. It fades in where the last chunks end
ON.setup.push(() => {
  const b = new Builder(), S = 8, nx = Math.ceil(BOUND.w / S), nz = Math.ceil(BOUND.d / S), at = []; b.room((nx + 1) * (nz + 1), nx * nz * 6);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = BOUND.x0 + i * S, z = BOUND.z0 + j * S, h = groundH(x, z), sand = h < .5; at.push(h); b.v(x, h - .8, z, ...(sand ? [214, 196, 150] : grassAt(x, z))); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [a, a + nx + 1, a + 1, a + nx + 2]; if (Math.max(...q.map(k => at[k])) < -.6) continue; b.t(q[0], q[1], q[2]); b.t(q[2], q[1], q[3]); }
  for (const [x, z, ry, y, w, d, h, c] of SKYLINE) b.box(w - .3, h, d - .3, c, x, y, z, { ry, shade: 1 });
  const red = "#ff4a3a", sail = "#fff3df", glow = 255; b.box(6, 27, 6, red, 147, 1, -11, { tx: .3, tz: .3, glow }); b.box(7, .8, 7, "#ffd23f", 147, 10.2, -11, { glow }); b.box(5, .8, 5, "#ffd23f", 147, 18.6, -11, { glow }); b.cyl(.5, .1, 9, 5, red, 147, 28, -11, { glow });   // glow here means: a landmark, less hidden by the haze
  b.cyl(1.9, 1.3, 11, 7, sail, -58, groundH(-58, 63), 63, { glow }); b.cyl(2, .2, 3, 7, red, -58, groundH(-58, 63) + 11, 63, { glow }); b.blob(3.4, 3.8, 3.4, "#e8604f", BALLOON.x, BALLOON.top, BALLOON.z, { rough: .02, glow });
  b.blob(4, 4.6, 4, red, -152, 26, -22.6, { rough: .02, glow }); b.cyl(4.1, 4.1, 1.6, 8, "#ffd23f", -152, 25.6, -22.6, { glow }); b.box(4.4, .5, 4.4, "#c98d4a", -152, 19, -22.6);
  const far = new THREE.Mesh(b.geometry(), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, haze: MAT_SIGN.uniforms.fogColor, fogFar: MAT_SIGN.uniforms.fogFar }, extensions: { derivatives: true },
    vertexShader: `attribute vec4 col; varying vec3 vC, vW; varying float vS; void main(){ vC = col.rgb; vS = col.a; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 haze, uSun; uniform float fogFar, uDay, uNight; varying vec3 vC, vW; varying float vS; void main(){ float d = distance(vW, cameraPosition), a = smoothstep(fogFar * .74, fogFar * .94, d); if (a < .01) discard; vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), c = vC * (.62 + .5 * max(dot(n, uSun), 0.)) * mix(uDay, .8, uNight * .5);
      vec2 w = vec2(vW.x + vW.z, vW.y) * vec2(.7, .54); c += vec3(1., .72, .4) * uNight * step(abs(n.y), .5) * step(5., vW.y) * step(.45, fract(w.x)) * step(.45, fract(w.y)) * step(.55, fract(sin(dot(floor(w), vec2(12.9, 78.2))) * 437.5));
      gl_FragColor = vec4(mix(c, haze, .68 - .22 * vS + .12 * smoothstep(fogFar, 320., d)), a); }` })); far.frustumCulled = far.matrixAutoUpdate = false; far.renderOrder = -6; scene.add(far);
});
const LAMP = { value: new THREE.Color() };           // the lamps around Emma, as one colour
function lampAt(x, y, z, out) { const c = cellAt(x, z); let r = 0, g = 0, b = 0; if (c) for (const l of c.lamps) { const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2, R = l.r * l.r; if (d < R) { const f = (1 - d / R) ** 2 / 255; r += l.c[0] * f; g += l.c[1] * f; b += l.c[2] * f; } } out[0] = Math.min(1, r); out[1] = Math.min(1, g); out[2] = Math.min(1, b); return out; }
const probeMaterials = new Set();
function lampLight(m) {
  if (m.isMeshStandardMaterial) probeMaterials.add(m);
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.uLamp = LAMP; s.fragmentShader = "uniform vec3 uLamp;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLamp;"); }; const k = m.type + Math.random(); m.customProgramCacheKey = () => k; }

// things that would hide Emma from the camera get a soft hole; only the chunks in between use this material
const MAT_HOLE = worldMaterial(function hole(s) { s.uniforms.uHole = uHole; s.uniforms.uFeet = uFeet; s.fragmentShader = "uniform vec4 uHole; uniform float uFeet;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + "if (cameraPosition.y - dot(vec3(viewMatrix[1]), vViewPosition) > uFeet) {" + HOLE("vViewPosition.z") + "}"); });

// ---------- people: one mesh drawn many times, legs and arms swung by the graphics card ----------
const MAXP = 48;
function makePeople(guest = null) {
  const costume = GUEST_LOOK[guest?.id], capacity = guest ? 1 : MAXP;
  // One rig for the whole crowd. Store a colour source, swing direction, joint
  // and optional wardrobe piece per vertex. Each instance picks its own outfit.
  const b = new Builder(), part = [], W = "#ffffff", cream = "#fff2d1", ink = "#241b2b";
  const skin = 0, shirt = 1, pants = 2, hair = 3, fixed = 4;
  const torso = 0, leg = 1, shin = 2, arm = 3, wrist = 4, head = 5, eyes = 6;
  const style = guest && people.styles[guest.id];
  const add = (kind, joint, fn, swing = 0, piece = 0) => {
    if (guest && piece) {
      if (!style) return;
      const [cut, outfit, glasses] = style;
      if (piece !== (cut === 3 ? 9 : cut + 1) && piece !== 4 + outfit && !(piece === 8 && glasses)) return;
    }
    const first = b.n;
    fn();
    for (let i = first; i < b.n; i++) part.push(kind, swing, joint, piece);
  };
  for (const s of [-1, 1]) {
    const x = s * .076, hand = s * .195;
    add(pants, leg, () => b.box(.125, .225, .144, W, x, .247, 0, { tx: 1.06 }), s);
    add(pants, shin, () => b.box(.108, .19, .118, W, x, .08, 0, { tx: 1.15, tz: 1.15 }), s);
    add(fixed, shin, () => {
      b.box(.133, .029, .215, cream, x, 0, .035);
      b.box(.13, .076, .21, costume?.shoes || (guest ? guest.pants : "#342e41"), x, .029, .035, { tx: .88, tz: .75 });
      b.box(.069, .014, .046, cream, x, .086, .082);
      b.box(.104, .023, .02, cream, x, .029, .129, { tx: .88 });
      if (guest) {
        const accent = costume?.cuff || guest.shirt;
        b.box(.041, .051, .017, accent, x, .043, -.057);
        for (const z of [.069, .092]) b.box(.063, .007, .009, ink, x, .1, z);
        b.beam([x + s * .064, .047, .022], [x + s * .061, .075, .062], .009, accent);
      }
    }, s);
    if (guest && !["diana", "samuel"].includes(guest.id)) {
      add(pants, shin, () => b.box(.12, .031, .132, "#cfccd9", x, .11, 0), s);
      add(pants, leg, () => b.beam([x + s * .064, .26, .017], [x + s * .067, .437, .017], .005, "#b3acbe"), s);
    }
    const sleeve = guest?.id === "olivia" && s < 0 ? skin : shirt;
    add(sleeve, arm, () => b.box(.104, .158, .142, W, hand, .625, 0, { tx: .91, tz: .84 }), -s);
    if (!costume || costume.cuff) add(fixed, arm, () => b.box(.106, .025, .144, costume?.cuff || cream, hand, .625, 0), -s);
    add(costume?.long ? shirt : skin, wrist, () => {
      if (costume?.long) b.box(.095, .145, .125, W, hand, .492, 0);
      else b.box(.073, .145, .083, W, hand, .492, 0);
    }, -s);
    add(skin, wrist, () => {
      b.box(.085, .085, .095, W, hand, .438, .012, { tx: .94 });
      b.box(.034, .049, .048, W, hand - s * .031, .46, .052);
    }, -s);
  }
  add(pants, torso, () => b.box(.28, .12, .18, W, 0, .425, 0));
  add(shirt, torso, () => b.box(.316, .32, .218, W, 0, .504, 0, { tx: .96, tz: .88 }));
  add(skin, torso, () => b.cyl(.082, .072, .092, 8, W, 0, .822, 0));
  add(fixed, torso, () => b.cyl(.1, .095, .022, 10, costume?.cuff || guest?.shirt || cream, 0, .814, 0));

  // Styles 4–7 are the shirt pocket, café apron, sports jersey and satchel.
  add(fixed, torso, () => b.box(.081, .075, .014, cream, -.082, .664, .105), 0, 4);
  add(pants, torso, () => {
    b.box(.32, .196, .018, W, 0, .445, .116);
    b.box(.184, .137, .018, W, 0, .631, .105);
    for (const s of [-1, 1]) b.beam([s * .075, .744, .105], [s * .11, .82, .077], .014, W);
  }, 0, 5);
  add(fixed, torso, () => b.box(.166, .056, .01, cream, 0, .55, .126), 0, 5);
  add(fixed, torso, () => b.box(.316, .057, .213, cream, 0, .666, 0), 0, 6);
  add(fixed, torso, () => {
    b.beam([.13, .816, .095], [-.128, .511, .125], .016, "#834728");
    b.beam([.13, .816, -.095], [-.128, .511, -.115], .016, "#834728");
    b.box(.174, .137, .081, "#914522", -.11, .455, .135);
    b.box(.184, .065, .09, "#d27a37", -.11, .534, .14);
    b.box(.032, .039, .009, "#ffd56e", -.11, .512, .187);
  }, 0, 7);

  add(skin, head, () => {
    b.blob(.19, .195, .184, W, 0, 1.055, .012, { rough: 0 });
    b.box(.039, .035, .046, W, 0, 1.008, .189, { tx: .68 });
    for (const s of [-1, 1]) {
      b.box(.05, .078, .068, W, s * .18, .99, .022, { tx: .83 });
      b.pane(.024, .044, "#d69385", s * .185, 1.006, .057);
      b.box(.041, .02, .012, "#ffa69c", s * .111, .985, .158, { ry: s * .58 });
    }
  });
  for (const s of [-1, 1]) {
    add(fixed, eyes, () => {
      b.box(.043, .054, .025, ink, s * .071, 1.024, .182, { tx: .87 });
      b.pane(.03, .017, costume?.iris || "#71402c", s * .071, 1.027, .196);
      b.pane(.02, .026, "#191520", s * .071, 1.038, .197);
      if (costume?.lips) b.beam([s * .085, 1.07, .19], [s * .101, 1.08, .184], .005, ink);
      b.pane(.013, .014, W, s * .071 - .007, 1.056, .198);
    });
    add(hair, head, () => b.beam([s * .043, 1.109, .18], [s * .098, 1.104, .157], .008, W));
    add(fixed, head, () => b.beam([0, .955, .173], [s * .04, .967, .171], .008, costume?.lips || "#58232c"));
    add(fixed, head, () => {
      for (const y of [1.006, 1.093]) b.beam([s * .017, y, .205], [s * .128, y, .186], .007, ink);
      for (const [x, z] of [[.017, .205], [.128, .186]]) b.beam([s * x, 1.001, z], [s * x, 1.098, z], .007, ink);
      b.beam([s * .127, 1.068, .186], [s * .194, 1.063, .024], .006, ink);
    }, 0, 8);
  }
  add(fixed, head, () => b.beam([-.019, 1.063, .205], [.019, 1.063, .205], .006, ink), 0, 8);
  if (guest?.id !== "keith") add(hair, head, () => {
    b.blob(.205, .157, .2, W, 0, 1.146, -.032, { rough: .074 });
    b.blob(.193, .185, .119, W, 0, 1.047, -.11, { rough: .06 });
    for (const s of [-1, 1]) b.box(.047, .118, .11, W, s * .162, 1.059, .047);
  });
  add(hair, head, () => b.beam([-.12, 1.127, .119], [.096, 1.185, .1], .049, W), 0, 1);
  add(hair, head, () => b.blob(.107, .107, .108, W, 0, 1.305, -.1, { rough: .09 }), 0, 2);
  add(fixed, head, () => b.cyl(.1, .095, .034, 9, "#ffcb4f", 0, 1.25, -.1), 0, 2);
  add(shirt, head, () => {
    b.cyl(.219, .16, .134, 12, W, 0, 1.173, -.013);
    b.box(.314, .026, .175, W, 0, 1.168, .182);
  }, 0, 3);
  add(fixed, head, () => {
    b.box(.066, .059, .03, cream, 0, 1.205, .177);
    b.box(.028, .026, .01, "#e5643b", 0, 1.221, .196);
    b.cyl(.025, .022, .021, 6, cream, 0, 1.307, -.013);
  }, 0, 3);
  add(hair, head, () => {
    b.box(.392, .263, .182, W, 0, .879, -.111, { tx: .94 });
    for (const s of [-1, 1]) b.box(.061, .26, .146, W, s * .175, .9, .049, { tx: .89 });
  }, 0, 9);
  if (guest) (costume ? dressGuest : dressResident)(b, guest, (joint, fn, swing) => add(fixed, joint, fn, swing), { head, torso, leg, shin, arm, wrist });
  const g = new THREE.InstancedBufferGeometry().copy(b.geometry());
  g.deleteAttribute("lit");
  g.setAttribute("part", new THREE.BufferAttribute(Float32Array.from(part), 4));
  const inst = {};
  for (const k of ["iSkin", "iShirt", "iPants", "iHair", "iLamp", "iWalk"]) {
    // Put pose and wardrobe in the colour attributes' spare channels to fit WebGL's vertex attribute limit.
    const size = k === "iWalk" ? 3 : 4;
    inst[k] = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size);
    g.setAttribute(k, inst[k]);
  }
  const m = guest ? people.mesh.material : new THREE.MeshLambertMaterial({ flatShading: true });
  if (!guest) m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader = `attribute vec4 col, part;
      attribute vec4 iSkin, iShirt, iPants, iHair;
      attribute vec4 iLamp;
      attribute vec3 iWalk;
      varying vec3 vP, vLa;
      mat2 hinge(float a) { float c = cos(a), q = sin(a); return mat2(c, q, -q, c); }
    ` + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);")
      .replace("#include <begin_vertex>", `
        vec3 transformed = position;
        vec3 iPose = vec3(iSkin.w, iShirt.w, iPants.w);
        vec3 iStyle = vec3(mod(iHair.w, 4.), mod(floor(iHair.w / 4.), 4.), floor(iHair.w / 16.));
        vP = pow(col.rgb, vec3(2.2)) * (part.x < .5 ? iSkin.rgb : part.x < 1.5 ? iShirt.rgb : part.x < 2.5 ? iPants.rgb : part.x < 3.5 ? iHair.rgb : vec3(1.));
        vLa = iLamp.rgb;
        float joint = part.z, piece = part.w;
        // Collapse unused accessories to a single point in the body.
        bool showPiece = piece == 0. || piece == 4. + iStyle.y ||
          (piece == 8. && iStyle.z > .5) || piece == (iStyle.x == 3. ? 9. : iStyle.x + 1.);
        // Negative stride selects a seated hip with the shin bent back
        // from the knee. Preserve the same rig, head motion and gestures.
        bool seated = iWalk.y < 0.;
        float swing = sin(iWalk.x) * part.y * max(0.,iWalk.y);
        float lift = cos(iWalk.x) * part.y * iWalk.y;
        if (!showPiece) {
          transformed = vec3(0., .6, 0.);
        } else if (joint >= 5.) {
          if (joint == 6.) transformed.y = 1.05 + (transformed.y - 1.05) * iPose.y;
          transformed.xz = hinge(-iPose.x) * transformed.xz;
        } else if (joint >= 3.) {
          float wave = part.y < 0. ? iWalk.z : iLamp.w;
          if (joint == 4.) transformed.yz = vec2(.63, 0.) + hinge(-.15 - .26 * abs(swing) - wave * .5) * (transformed.yz - vec2(.63, 0.));
          float a = mix(seated ? -.52 : .56 * swing, -2.25, wave);
          transformed.yz = vec2(.775, 0.) + hinge(a) * (transformed.yz - vec2(.775, 0.));
          vec2 shoulder = vec2(-part.y * .195, .775);
          transformed.xy = shoulder + hinge(part.y * (.35 - .17 * sin(iWalk.x * 1.6)) * wave) * (transformed.xy - shoulder);
        } else if (joint > 0.) {
          if (joint == 2.) transformed.yz = vec2(.26, 0.) + hinge(seated ? 1.47 : .54 * max(0., -lift)) * (transformed.yz - vec2(.26, 0.));
          transformed.yz = vec2(.46, 0.) + hinge(seated ? -1.51 : .6 * swing) * (transformed.yz - vec2(.46, 0.));
        }
        transformed.y += iPose.z * smoothstep(.45, .82, position.y) + abs(cos(iWalk.x)) * .02 * max(0.,iWalk.y);
      `);
    s.fragmentShader = "uniform float uNight; varying vec3 vP, vLa;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vP;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vLa * uNight * 1.8;");
  };
  const mesh = new THREE.InstancedMesh(g, m, capacity);
  // Each close-up mesh has one instance. Three r149 tests the geometry's
  // sphere, so track that one instance for both the main and mirror cameras.
  mesh.frustumCulled = !!guest;
  if (guest) g.boundingSphere = new THREE.Sphere();
  mesh.count = 0;
  scene.add(mesh);
  return { mesh, inst, who: [] };
}
const people = makePeople();
// Hair (fringe, bun, cap, bob), outfit (pocket, apron, jersey, bag), glasses.
people.styles = {
  tome: [0, 1, 1], nico: [2, 3, 0], ivo: [0, 3, 0],
  dudu: [2, 2, 0], zeca: [0, 2, 0], pina: [1, 0, 1], mino: [2, 2, 1],
  rosa: [1, 1, 0], ada: [3, 0, 1], theo: [0, 0, 1], kenji: [2, 2, 0],
  hana: [3, 2, 0], mika: [3, 3, 0],
};
ON.put.push(() => { for (const w of WALKERS) w.nap = 0; });
const lin = h => rgbOf(h).map(v => SRGB_LUT[Math.round(v)]), any = (a, r) => lin(a[Math.floor(r() * a.length)]);
const route = pts => { const L = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return L; };
function along(o, s) { const T = o.len[o.len.length - 1]; s = ((s % T) + T) % T; let i = 0; while (o.len[i + 1] < s) i++; const a = o.pts[i], b = o.pts[(i + 1) % o.pts.length], u = (s - o.len[i]) / (o.len[i + 1] - o.len[i] || 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])]; }
function castPeople() {
  const r = mulberry32(77); WALKERS.forEach((w, i) => { const look = [any(["#f0c8a0", "#c98d5e", "#8a5a3a", "#e8b48a", "#5f3d28"], r), any(["#e0604f", "#3f8fc4", "#f0b83a", "#5fae6a", "#c96fa8", "#f4efe0", "#7a6fd0", "#2f4f7a"], r), any(["#33415e", "#5a4a3f", "#7a8aa0", "#2f2f38", "#a8835a"], r), any(["#2a1a14", "#5a3520", "#c99a4a", "#1c1c22", "#8a3f24", "#b8b4b0"], r)], size = r(), F = Object.values(FRIENDS).find(F => F.w === w); w.look = F ? [F.skin, F.shirt, F.pants, F.hair].map(lin) : w.look || look; w.v = .75 + r() * .4; w.p = r() * 6; w.go = 0; w.wave = 0; w.side = (r() - .5) * 1.1; w.s = w.s || (size < .18 && !F && !w.keeper && !w.dance ? .72 + size * .5 : .92 + size * .22); if (w.pts) { w.len = route(w.pts); w.d = w.from * w.len[w.len.length - 1]; } w.w = i;
    // Keep the original random stream for routes, skin tones and pace.
    w.style = people.styles[F?.id] || w.style || [Math.floor(hash2(i, 31) * 4), w.keeper ? 2 : [0, 2, 3][Math.floor(hash2(i, 43) * 3)], +(hash2(i, 57) < .22)];
    if (F) {
      w.friend = F.id;
      const costume = GUEST_LOOK[F.id];
      w.s = F.scale || w.s;
      w.width = costume?.width || 1;
      w.style = costume?.style || w.style;
      w.detailRange = costume ? 22 : LOW ? 7 : 13;
      w.detail = makePeople(F);
      w.gestureTime = w.right = w.left = 0;
    }
    w.phase = hash2(i, 72) * TAU;
    w.glance = 0;
  });
  maltaPeople.init();
  people.details=new Set([...WALKERS,...maltaPeople.fixed].map(w=>w.detail).filter(Boolean));
  // Reserve space for friends and performers even on a crowded night at the festa.
  const priority = w => w.friend ? 2 : w.dance ? 1 : 0;
  people.order = [...WALKERS].sort((a, b) => priority(b) - priority(a));
}
function uploadPeople(batch, count) {
  batch.mesh.count = count;
  batch.mesh.instanceMatrix.needsUpdate = true;
  for (const k in batch.inst) batch.inst[k].needsUpdate = true;
}
const mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), UP = V3(0, 1, 0), tmp = V3(0, 0, 0), siz = V3(1, 1, 1), lampC = [0, 0, 0];
let talker = null, talkT = 0;
function movePeople(dt, t) {
  const p = RIG.position, waving = action && action.label === "Wave";
  let count = 0, near = null, best = 3.2;
  footShadows.count = 0;
  const show = dance.on || melody.on || song.on || fete.on, cx = cam.position.x - p.x, cz = cam.position.z - p.z;   // nobody walks through the picture during a dance, a song or the festa
  const inMalta=p.x>8000;
  for(const batch of people.details) batch.mesh.count=0;
  for (const w of inMalta ? maltaPeople.select() : people.order) {
    if (w.nap > 0) { w.nap -= dt; if (w.pts) w.d += w.v * w.dir * dt; continue; }
    let x, z, ry; if (w.still) [x, z, ry] = w.still; else { [x, z, ry] = along(w, w.d); if (w.dir < 0) ry += Math.PI; x += Math.cos(ry) * w.side; z -= Math.sin(ry) * w.side; }
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > RF * .55) { w.nap = Math.min(1, (d - RF * .55) / 30); if (w.pts) w.d += w.v * w.dir * dt; continue; } if (show && !w.friend && d < 9 && dx * cx + dz * cz < 0) { w.nap = .3; continue; } if (count >= MAXP) break;
    const ahead = d < 1.5 && Math.abs(turnTo(ry, Math.atan2(dx, dz))) < 1.1, go = !w.still && !(TALK.on && talk.who.walker===w) && !ahead && !(talker === w && talkT > 0 && d < 2.2) ? 1 : 0; w.go += (go - w.go) * ease(6, dt); if (w.pts) w.d += w.v * w.dir * w.go * dt; w.p += dt * (w.go * w.v * 8 + (w.wave > .1 ? 5 : 0));
    if (d < 2.6 && w.go < .5 && !w.keeper) ry = Math.atan2(dx, dz); w.ry = w.ry === undefined ? ry : w.ry + turnTo(w.ry, ry) * ease(7, dt); w.wave += ((waving && d < 7 || fete.on && fete.step !== "speech" ? 1 : 0) - w.wave) * ease(6, dt);
    const dancing=w.night && !calm && !TALK.on && !OPT.still;
    const beat=t*6.28+w.phase;
    const y = w.seated ? groundH(x,z)+.806-.394*w.s : floorAt(x, z, (w.y ?? groundH(x, z)) + .3); w.y = y; w.x = x; w.z = z;
    mtx.compose(tmp.set(x, y + (w.up || 0) + (dancing ? .085*Math.abs(Math.sin(beat)) : 0) + (fete.on && fete.step !== "speech" && !calm ? Math.abs(Math.sin(t * 6.4 + w.p * .1)) * .09 : 0), z), quat.setFromAxisAngle(UP, w.ry+(dancing ? .26*Math.sin(beat) : 0)), siz.set(w.s * (w.width || 1), w.s, w.s * (w.width || 1)));
    // Keep the view through crowds clear on narrow screens.
    if(inMalta && (!w.friend || TALK.on) && !(TALK.on && talk.who.walker===w)) {
      const fraction=-(dx*cx+dz*cz)/Math.max(.01,cx*cx+cz*cz);
      const sightY=lerp(p.y+1.04,cam.position.y,fraction);
      if((cam.position.y<y+2.15 && Math.hypot(cx+dx,cz+dz)<1.12) ||
          (fraction>.08 && fraction<1 && sightY<y+2.05*w.s &&
           Math.hypot(dx+fraction*cx,dz+fraction*cz)<.72)) continue;
    }
    const batch = w.detail && d < w.detailRange ? w.detail : people, I = batch.inst, n = batch === people ? count++ : 0;
    batch.mesh.setMatrixAt(n, mtx);
    if (batch !== people) {
      const sphere = batch.mesh.geometry.boundingSphere;
      sphere.center.set(0, .72, 0).applyMatrix4(mtx);
      sphere.radius = 1.05 * Math.max(siz.x, siz.y); // allow for hats, waves and swinging feet
    }
    batch.who[n] = w;
    if (d < (w.seated ? 40 : 22) && !w.up && footShadows.count < MAXP) {
      if(w.seated) {
        mtx.scale(tmp.set(1.41,1,1.65));
        mtx.setPosition(x-.2*Math.sin(w.ry),y+.394*w.s+.014,z-.2*Math.cos(w.ry));
      } else mtx.setPosition(x, y + .028, z);
      footShadows.setMatrixAt(footShadows.count++, mtx);
    }
    const style = w.style;
    I.iHair.setXYZW(n, ...w.look[3], style[0] + 4 * style[1] + 16 * style[2]);
    let openness = 1, breath = 0;
    // Only nearby walkers glance at Emma. Blink and breathe on individual clocks.
    if (calm || d > 14) {
      w.glance = 0;
    } else {
      const angle = turnTo(w.ry, Math.atan2(dx, dz));
      const attention = (1 - smooth(2.8, 5.5, d)) * (1 - smooth(1.25, 2.05, Math.abs(angle)));
      const gaze = lerp(.12 * Math.sin(t * .88 + w.phase), clamp(angle, -.52, .52), attention);
      w.glance += (gaze - w.glance) * ease(8, dt);
      const blink = (t + w.phase) % (3.4 + w.phase * .19);
      openness = .14 + .86 * smooth(0, .095, Math.abs(blink - .1));
      breath = .009 * Math.sin(t * 2.4 + w.phase);
    }
    I.iSkin.setXYZW(n, ...w.look[0], w.glance);
    I.iShirt.setXYZW(n, ...w.look[1], openness);
    I.iPants.setXYZW(n, ...w.look[2], breath);
    if (w.detail) {
      const speaking = !calm && d < 9 && TALK.on && talk.who.name === FRIENDS[w.friend].name;
      gestureGuest(w, speaking, dt);
    }
    const light = lampAt(x, y + .8, z, lampC);
    I.iLamp.setXYZW(n, light[0], light[1], light[2], dancing ? .48+.42*Math.sin(beat) : w.left || 0);
    I.iWalk.setXYZ(n, dancing ? beat : w.p, w.seated ? -1 : dancing ? .43 : w.go*.75, Math.max(w.wave,dancing ? .6-.34*Math.sin(beat) : w.right || 0));
    if (batch !== people) uploadPeople(batch, 1);
    if ((w.words || w.friend) && d < best && Math.abs(y-p.y)<1.6) {
      // Prefer the person in front of Emma when two talk ranges overlap.
      const facing=(dx*cx+dz*cz)/Math.max(.01,d*Math.hypot(cx,cz));
      const rank=inMalta ? d+.8*(1-clamp(facing,-1,1)) : d;
      if(rank<best && (!inMalta || maltaPeople.canTalk(w))) { best=rank; near=w; }
    }
  }
  uploadPeople(people, count);
  footShadows.instanceMatrix.needsUpdate = true;
  people.local=inMalta ? near : null;
  talkT -= dt; if (near && near !== talker && talkT < 1.2 && walked > 4 && !race.on && !TALK.on && !fete.on) { talker = near; talkT = 3.4; $("say").textContent = near.person ? near.words[0] : near.friend ? `${FRIENDS[near.friend].name}: ${QUESTS.callers.has(near.friend) ? "Emma! Got a minute?" : "Oi, Emma!"}` : near.words[(near.said = ((near.said ?? near.w) + 1) % near.words.length)]; } else if (!near && talkT < -.5) talker = null;
  const say = $("say"), on = talker && talkT > 0 && Math.hypot(talker.x - p.x, talker.z - p.z) < 4; if (on) { tmp.set(talker.x, talker.y + 1.5, talker.z).project(cam); const half = say.offsetWidth / 2 + 12; say.style.transform = `translate(${clamp((tmp.x + 1) / 2 * VW, half, VW - half)}px, ${clamp((1 - tmp.y) / 2 * VH, 110, VH * .56)}px) translate(-50%, -100%)`; } say.classList.toggle("on", !!on && tmp.z < 1);
}

// ---------- traffic, animals, the ball (the train is in town2.js) ----------
const solidGeo = {}, once = (k, fn) => solidGeo[k] || (solidGeo[k] = (() => { const b = new Builder(); fn(b); return b.geometry(); })()), movers = [];
const mover = (geo, x, z, r, tick) => movers.push({ geo, x, z, r, tick, mesh: null });   // exists only while Emma is near
function castThings() {
  for (const c of CARS) { c.len = route(c.pts); c.d = c.from * c.len[c.len.length - 1]; c.now = c.v; mover(() => once(c.model, b => b.model(model(c.model), 0, 0, 0)), 0, 0, 95, (m, dt) => { let v = c.v; const [x, z] = along(c, c.d), [fx, fz] = along(c, c.d + 3.2), [gx, gz] = along(c, c.d + 1.6), long = c.model === "bus" ? 5.2 : 2.6, p = RIG.position; if (Math.min(Math.hypot(p.x - fx, p.z - fz), Math.hypot(p.x - gx, p.z - gz)) < 1.7) v = 0; for (const o of CARS) if (o !== c && o.pts === c.pts) { const T = c.len[c.len.length - 1], gap = ((o.d - c.d) % T + T) % T; if (gap < long + 2.4) v = Math.min(v, gap < long + 1 ? 0 : o.now); } for (const w of WALKERS) if (w.x !== undefined && Math.hypot(w.x - gx, w.z - gz) < 1.3) v = 0; c.now += (v - c.now) * ease(v < c.now ? 7 : 1.6, dt); c.d += c.now * dt; const [bx, bz] = along(c, c.d - long * .3), [ax, az] = along(c, c.d + long * .3); c.x = x; c.z = z; c.ry = Math.atan2(ax - bx, az - bz); m.position.set(x, 1.03, z); m.rotation.y = c.ry - Math.PI / 2; }); }
  for (const d of DUCKS) mover(() => once("duck", b => b.model(model("duck"), 0, 0, 0)), d.x, d.z, 45, (m, dt, t) => { const a = d.p + t * d.w; m.position.set(d.x + Math.cos(a) * d.r, d.y + Math.sin(t * 2 + d.p) * .012, d.z + Math.sin(a) * d.r); m.rotation.y = -a + (d.w > 0 ? 0 : Math.PI); });
  for (const [x, z, ry, s] of CAPYS) mover(() => once("capy", b => drawCapy(b)), x, z, 45, (m, dt, t) => { m.visible = !(SAVE.friend && x === CAPYS[0][0]) && !(action && action.props && action.props.includes("capy") && Math.hypot(x - RIG.position.x, z - RIG.position.z) < 2.4); m.position.set(x, groundH(x, z), z); m.rotation.y = ry + Math.sin(t * .3 + x) * .12; m.scale.set(s, s * (1 + .025 * Math.sin(t * 2.2 + x)), s); });
  for (let i = 0; i < 6; i++) { const cx = [-58, -40, 20, 70, 76, -100][i], cz = [66, 72, 74, -56, -44, 60][i]; mover(() => once("gull", b => b.model(model("seagull_flying"), 0, 0, 0)), cx, cz, 80, (m, dt, t) => { const a = t * .28 + i * 1.7; m.position.set(cx + Math.cos(a) * 9, 8 + i % 3 * 1.6 + Math.sin(t * .8 + i) * .5, cz + Math.sin(a) * 9); m.rotation.set(0, -a, .22 + Math.sin(t * 3 + i) * .08); }); }
  mover(() => once("ball", islandFootball), -112, -8, 60, (m, dt) => { roll(dt); m.position.set(ball.x, ball.y + .16, ball.z); m.rotation.x += ball.vz * dt * 6; m.rotation.z -= ball.vx * dt * 6; });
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
  const p = RIG.position; for (const o of movers) { const far = o.r === 95 ? rectDist(p.x, p.z, PLACES[1]) > 40 : Math.hypot(o.x - p.x, o.z - p.z) > o.r + 15; if (far) { if (o.mesh) { scene.remove(o.mesh); o.mesh = null; } continue; } if (!o.mesh) { const g = o.geo(); o.mesh = new THREE.Mesh(g, MAT); o.mesh.castShadow = o.mesh.receiveShadow = true; scene.add(o.mesh); } o.tick(o.mesh, dt, t); }
  if (!movers.some(o => o.mesh)) for (const k in solidGeo) { solidGeo[k].dispose(); delete solidGeo[k]; }
}
const bits = (() => {                                 // pollen, petals, sparks: a small box of drifting dots that travels with Emma
  const N = LOW ? 70 : 130, r = mulberry32(3), P = Float32Array.from({ length: N * 3 }, () => r()), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, at: { value: V3(0, 0, 0) }, tint: { value: new THREE.Color() }, px: { value: 1 } }, vertexShader: `uniform float uTime, px; uniform vec3 at; varying float vA; void main(){ vec3 b = vec3(22., 7., 22.), q = position * b + vec3(uTime * .35, -uTime * .28, sin(uTime * .3 + position.x * 40.) * .8); q = mod(q - at, b) - b * .5; vA = 1. - smoothstep(7., 11., length(q.xz)); q += at + vec3(0., 2.6, 0.); vec4 p = viewMatrix * vec4(q, 1.); gl_PointSize = min(9. * px, 26. * px / -p.z) * (.6 + .4 * position.y); gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform vec3 tint; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c * vec2(1., 1.5)); if (d > .5) discard; gl_FragColor = vec4(tint, .8 * vA); }` })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m;
})();
const shade = new THREE.Mesh(new THREE.CircleGeometry(.34, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0a18, map: softDot("rgba(255,255,255,.8)"), transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false })); scene.add(shade);
const footShadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(.72, .54).rotateX(-Math.PI / 2), shade.material, MAXP);
footShadows.frustumCulled = false;
footShadows.count = 0;
scene.add(footShadows);

// ---------- the words on top ----------
let here = null, toldT = 0, shownT = 0;
function tell(s) { $("toast").textContent = s; $("toast").classList.add("on"); toldT = 2.6; }
function arrive(P) {
  here = P; $("name").textContent = P.name; $("line").textContent = P.line; const f = P.fact, box = $("fact"); box.replaceChildren(); const h = document.createElement("h2"); h.textContent = f.title; box.append(h);
  if (f.chips) { const ul = document.createElement("ul"); ul.className = "chips"; f.chips.forEach(c => { const li = document.createElement("li"); li.textContent = c; ul.append(li); }); box.append(ul); } if (f.bars) { const dl = document.createElement("dl"); f.bars.forEach(([n, v]) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = n; dd.innerHTML = `<i style="width:${v}%"></i><span>${v}%</span>`; dl.append(dt, dd); }); box.append(dl); }
  $("place").hidden = false; fold(VH < 480 || VW < 700); clearTimeout(arrive.t); arrive.t = setTimeout(() => fold(true), VW < 700 ? 5500 : 9000); try { history.replaceState({worldStop:P.id}, "", "#" + P.id); } catch (e) { /* the address just stays as it was */ }
}
const fold = f => { $("place").classList.toggle("folded", f); $("more").setAttribute("aria-expanded", !f); }; $("more").onclick = () => { clearTimeout(arrive.t); fold(!$("place").classList.contains("folded")); };
function words(dt) { const p = RIG.position, P = PLACES.find(q => rectDist(p.x, p.z, q) < -3); if (P && P !== here) arrive(P); toldT -= dt; if (toldT < 0) $("toast").classList.remove("on"); if ((walked > 5 || (shownT += dt) > 14) && !words.gone) { words.gone = true; $("help").classList.add("gone"); } }

// ---------- the map: lies on its side on an upright phone, so it is twice as big there ----------
const chart = { tall: false, pic: null, el: document.querySelector(".chart"), stars: [] };
const onMap = (x, z) => { const u = (x - BOUND.x0) / BOUND.w * 100, v = (z - BOUND.z0) / BOUND.d * 100; return chart.tall ? [100 - v, u] : [u, v]; };
const putPin = (e, x, z) => { const [l, t] = onMap(x, z); e.style.left = l + "%"; e.style.top = t + "%"; return e; };
const tag = (name, cls, text) => { const e = document.createElement(name); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const SPOTS = [["Festa", -112, 26], ["Lookout", -152, -16], ["Lighthouse", -58, 66], ["Pier", 71, -50], ["Shrine", 158, 9], ["Neon tower", 150, -32]];
function paintMap() {                                // the island once, from the picture the ground uses, with every house on it
  const c = chart.pic = document.createElement("canvas"), T = U.uSplat.value.image, w = c.width = T.width, h = c.height = T.height, g = c.getContext("2d"), I = g.createImageData(w, h), a = T.data, mix = (p, q, u) => p.map((v, i) => lerp(v, q[i], u));
  for (let i = 0; i < w * h; i++) { const d = (a[i * 4 + 1] / 255 - .5) * 40, x = BOUND.x0 + (i % w) / w * BOUND.w, G = grassAt(x, 0); let q = d < -1 ? mix([88, 178, 200], [52, 136, 172], smooth(2, 14, -d)) : d < 1.5 ? [232, 214, 164] : G.map(v => v * 1.12); if (d > -1 && a[i * 4] > 127) q = a[i * 4 + 2] < 60 ? [214, 176, 124] : a[i * 4 + 2] < 190 ? [206, 200, 188] : [92, 84, 120]; I.data.set([q[0], q[1], q[2], 255], i * 4); } g.putImageData(I, 0, 0);
  const X = x => (x - BOUND.x0) / BOUND.w * w, Z = z => (z - BOUND.z0) / BOUND.d * h, seen = new Set(); for (const c of CELLS.values()) for (const s of c.solids) { if (s.r || seen.has(s) || s.w * s.d < 3.5 || !s.cam) continue; seen.add(s); g.save(); g.translate(X(s.x), Z(s.z)); g.rotate(-Math.atan2(s.s, s.c)); g.fillStyle = s.x > 60 ? "#ffcf7a" : s.x < -60 ? "#c4613a" : "#f4f0e6"; g.fillRect(-s.w * w / BOUND.w, -s.d * h / BOUND.d, s.w * 2 * w / BOUND.w, s.d * 2 * h / BOUND.d); g.restore(); }
}
function drawMap() {
  if (!chart.pic) paintMap();
  const tall = chart.tall = innerHeight > innerWidth && innerWidth < 700, c = $("mapPic"), p = chart.pic, g = c.getContext("2d"), pins = $("pins"); chart.el.classList.toggle("tall", tall); [c.width, c.height] = tall ? [p.height, p.width] : [p.width, p.height]; if (tall) { g.translate(p.height, 0); g.rotate(Math.PI / 2); } g.drawImage(p, 0, 0); pins.replaceChildren();
  for (const [name, x, z] of SPOTS) pins.append(putPin(tag("span", "spot", name), x, z));
}
function openMap(layer) {
  if (open() || !ready || quest.on || fete.on) return;
  held.clear();
  $("map").showModal();
  journeys.show(layer);
}
addEventListener("resize", () => { if ($("map").open) journeys.resize(); });
$("mapBtn").onclick = () => openMap(); $("mapClose").onclick = () => $("map").close(); $("map").onclick = e => { if (e.target === $("map")) $("map").close(); };
const frameDone = () => new Promise(r => requestAnimationFrame(r));
async function settle(x, z, tick) { let first = 0; for (let i = 0; i < 900; i++) { const left = stream(x, z, 26); first = Math.max(first, left); if (tick) tick(first ? 1 - left / first : 1); if (!left && i > 1) break; await frameDone(); } }
async function travel(P) {
  $("map").close();
  if (busy) return;
  busy = true; held.clear(); $("fade").classList.add("on");
  try {
    await new Promise(r => setTimeout(r, calm ? 0 : 320));
    put0(P);
    await settle(P.at[0], P.at[1]);
    arrive(P);
  } finally {
    busy = false;
    $("fade").classList.remove("on");
  }
}
function put0(P) { stopRace(); journeys.activate(P); const [x, z, a] = P.at; const terrain = groundH(x,z);
  RIG.position.set(x, x > 8000 ? mercury.open(x,z) ? floorAt(x,z,terrain+1.2) : spinola.here(x,z) ? floorAt(x,z,terrain+2.2) : maltaStreets.arrivalY(x,z,terrain) : terrain, z);
  rotY = heading = a; view.az = a + Math.PI; view.el = P.el ?? (P.id === "vesuvio" ? .44 : P.id === "beggars" ? -.012 : x > 700 ? .12 : .24); vy = 0; speed = 0; flying = false; act(null); light(x, z); trail.length = 0; swimming = false; if (DRIVE.now) DRIVE.leave(); gather(); for (const f of ON.put) f(P); camera(0, true); talker = null; }
