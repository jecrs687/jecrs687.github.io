// The renderer, the camera and the quality levels.
"use strict";
const $ = id => document.getElementById(id);
let calm = OPT.still; // less motion: from the settings, which start from what the device asks for
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ---------- picture ----------
const canvas = $("stage");
let gl;
try {
  gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  worldFail("This browser can't show 3D graphics, so the world can't open here. The website works without it.");
  throw e;
}
const oops = text => {
  const o = $("oops");
  o.hidden = !text;
  o.firstElementChild.textContent = text;
};
canvas.addEventListener("webglcontextlost", e => {
  e.preventDefault();
  gl.lost = true;
  store.save();
  gl.lostT = setTimeout(() => oops("The picture was cleared to save memory. Your progress is safe."), 1200);
});
canvas.addEventListener("webglcontextrestored", () => {
  gl.lost = false;
  clearTimeout(gl.lostT);
  oops("");
});
gl.outputEncoding = THREE.sRGBEncoding;
gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.toneMappingExposure = 0.88;
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFSoftShadowMap;
gl.shadowMap.autoUpdate = false;
{
  // soft shadows for half the price: only at the edge of a shadow are all sixteen looks needed. A radius of 0 means no shadows, without building the shaders again
  const C = THREE.ShaderChunk,
    k = "shadowmap_pars_fragment",
    i = C[k].indexOf("shadow = (", C[k].indexOf("TYPE_PCF_SOFT )")),
    at = (x, y) => `texture2DCompare(shadowMap, uv + texelSize * vec2(${x}., ${y}.), shadowCoord.z)`;
  C[k] = (
    C[k].slice(0, i) +
    `float few = ${[[0, 0], [1, 0], [0, 1], [1, 1], [-1, -1], [2, -1], [-1, 2], [2, 2]]
      .map(q => at(...q))
      .join(" + ")}; if (few < .5) return 0.; if (few > 7.5) return 1.;\n` +
    C[k].slice(i)
  ).replace("float shadow = 1.0;", "float shadow = 1.0; if (shadowRadius == 0.) return shadow;");
  // The sun has two shadow maps (engine/lights.js): a sharp one around Emma and a wide one of what never moves. The wide
  // one takes over at the rim of the sharp one. Its light is black, so the loop over the lights has nothing to do for it.
  C[k] =
    C[k].slice(0, C[k].lastIndexOf("#endif")) +
    `#if NUM_DIR_LIGHT_SHADOWS > 1
    float sunShadow() {
      vec2 near = abs(vDirectionalShadowCoord[0].xy - .5), far = abs(vDirectionalShadowCoord[1].xy - .5);
      float close = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
      float wide = smoothstep(.42, .49, max(near.x, near.y));
      if (wide == 0. || max(far.x, far.y) > .5) return close;
      return close * mix(1., getShadow(directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1]), wide);
    }
    #endif
  #endif`;
  const sunLight = "directionalLight = directionalLights[ i ];\n\t\tgetDirectionalLightInfo( directionalLight, geometry, directLight );",
    lights = C.lights_fragment_begin,
    from = lights.indexOf(sunLight),
    to = lights.indexOf("RE_Direct(", from);
  C.lights_fragment_begin =
    lights.slice(0, from) +
    sunLight +
    `
    #if defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
      if (receiveShadow) directLight.color *= sunShadow();
    #endif
    #if UNROLLED_LOOP_INDEX != 1 || NUM_DIR_LIGHT_SHADOWS < 2
      ` +
    lights.slice(to).replace(";", ";\n    #endif");
  // Haze never hides a thing completely: beyond the last chunk the far view goes on in the same tint. Around Malta the
  // air is clear: uAir holds how far one sees, where the far city ends and where the detailed city hands over to it.
  C.fog_pars_fragment += "\n#ifdef USE_FOG\n  uniform vec3 uAir;\n#endif";
  C.fog_fragment = `
    #ifdef USE_FOG
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * .74;
      if (uAir.x > 0.) {
        float range = vFogDepth;
        #ifdef LAMBERT
          range = length((vViewPosition * mat3(viewMatrix)).xz);   // level distance: a roof straight below a flyer stays clear
          #ifndef AFLOAT   // ships stay in sight beyond the detailed city (malta/transit/ships.js)
          if (range > uAir.z * (.98 + .02 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))))) discard;
          #endif
        #endif
        fogFactor = 1. - exp(-max(0., range - 25.) / uAir.x);
      }
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
    #endif`;
}
const cam = new THREE.PerspectiveCamera(46, 1, 0.1, 420),
  hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1),
  key = new THREE.DirectionalLight(0xffffff, 2),
  wideKey = new THREE.DirectionalLight(0x000000, 1), // no light of its own: it holds the wide shadow map of the sun
  fill = new THREE.DirectionalLight(0xffffff, 0.5);
// Both stand far up towards the sun, so that tall buildings and a low sun keep their whole shadows.
const SUN_AWAY = 170,
  WIDE = 90; // half the side of the wide map, in metres
key.castShadow = wideKey.castShadow = true;
key.shadow.bias = wideKey.shadow.bias = -0.0002;
key.shadow.normalBias = 0.02;
wideKey.shadow.normalBias = 0.09;
wideKey.shadow.autoUpdate = false;
scene.add(hemi, key, key.target, wideKey, wideKey.target, fill);
scene.fog = new THREE.Fog(0xffffff, 40, 100);
scene.matrixAutoUpdate = false; // the scene never moves, so what stands still in it needs no sums
const RIG = new THREE.Group();
RIG.add(EMMA.root);
scene.add(RIG);

// quality: starts at a level that suits the device and steps down by itself when frames take too long
const LEVELS = [
  { px: 1.4, near: 46, far: 150, map: 2048, half: 20 },
  { px: 1.35, near: 38, far: 118, map: 1536, half: 16 },
  { px: 1.25, near: 34, far: 104, map: 1024, half: 13 },
  { px: 1.05, near: 30, far: 90, map: 1024, half: 11 },
  { px: 0.9, near: 26, far: 78, map: 768, half: 9 },
  { px: 0.75, near: 24, far: 66, map: 0, half: 9 },
];
const HOME = LOW ? 1 : 0,
  SHOWN = [90, 78, 50, 40, 25, 8];
let level = chosenLevel(); // SHOWN: where each automatic level stands on the quality slider
// What the quality slider switches on, from light to heavy: [from this percentage, key, name].
const TECHNIQUES = [
  [10, "shadows", "Sun shadows"], [15, "daylight", "Light between buildings"], [20, "traffic", "Traffic"],
  [45, "detail", "Fine surfaces"], [48, "interior", "Real interiors"], [55, "film", "Film colour and glow"],
  [62, "ao", "Contact shadows"], [68, "mirror", "Reflections"], [73, "shafts", "Sunbeams"], [76, "blur", "Motion blur"],
  [85, "fine", "Sharp shadows"], [96, "super", "Extra resolution"],
];
const REACH = LOW ? { far: 185, near: 58 } : { far: 230, near: 80 }; // the end of the distance slider
const sightOf = u =>
  u < 50
    ? { far: lerp(40, 150, u / 50), near: lerp(18, 46, u / 50) }
    : { far: lerp(150, REACH.far, u / 50 - 1), near: lerp(46, REACH.near, u / 50 - 1) };
const cityOf = u => (u < 50 ? lerp(450, 2500, u / 50) : 2500 * ((LOW ? 6000 : 14000) / 2500) ** (u / 50 - 1)); // how far the simple far city goes: at the end of the slider, all of Malta
// PICTURE: the picture as it is drawn now. Automatic follows the level; else the slider decides about every technique by itself.
const PICTURE = {};
function plan() {
  const L = LEVELS[level],
    q = OPT.q,
    film = level < 2 && !(LOW && level);
  if (OPT.quality === "auto")
    Object.assign(PICTURE, {
      px: L.px,
      map: L.map,
      half: L.half,
      shadows: L.map > 0,
      daylight: true,
      traffic: [1, 1, 0.8, 0.6, 0.4, 0.25][level],
      detail: level < 3,
      interior: level < 3,
      film,
      ao: film,
      mirror: film,
      shafts: film && !LOW,
      blur: film,
      fine: L.map > 2000,
      super: false,
      air: LOW || level ? 3 : 2,
      dust: level,
      grass: level < 2 ? 1 : level < 4 ? 2 : 3,
      every: level > 2 ? 3 : LOW ? 2 : 1,
      people: 1,
      budget: LOW ? 1.6e6 : 3.7e6,
    });
  else {
    for (const [from, k] of TECHNIQUES) PICTURE[k] = q >= from;
    const [map, half] =
      q < 10
        ? [0, 9]
        : q < 30
          ? [768, 9]
          : q < 45
            ? [1024, 11]
            : q < 65
              ? [1024, 13]
              : q < 85
                ? [1536, 16]
                : q < 96 || LOW
                  ? [2048, 20]
                  : [4096, 24];
    Object.assign(PICTURE, {
      px: q < 50 ? lerp(0.6, 1.25, q / 50) : q < 96 ? lerp(1.25, 1.4, (q - 50) / 45) : 2,
      map,
      half,
      air: q < 85 || LOW ? 3 : 2,
      dust: q < 25 ? 4 : q < 60 ? 2 : 0,
      grass: q < 40 ? 3 : q < 70 ? 2 : 1,
      every: q < 45 ? 3 : LOW ? 2 : 1,
      people: q < 20 ? 0.4 : q < 45 ? 0.7 : 1,
      traffic: q < 20 ? 0 : clamp(q / 80, 0.3, 1),
      budget: LOW ? (q < 96 ? 1.6e6 : 2.4e6) : q < 96 ? 3.7e6 : 8.3e6,
    });
  }
  const own = OPT.sight >= 0;
  Object.assign(PICTURE, own ? sightOf(OPT.sight) : { far: L.far, near: L.near });
  PICTURE.q = OPT.quality === "auto" ? SHOWN[level] : q;
  PICTURE.sight = own ? OPT.sight : Math.round((L.far - 40) / 2.2); // what the sliders show
  PICTURE.city = cityOf(PICTURE.sight);
  PICTURE.clear = clamp(PICTURE.city * 0.85, 900, 11000); // clear: the distance over which the air takes most of the colour
}
plan();
function setLevel(n) {
  level = clamp(n, 0, LEVELS.length - 1);
  plan();
  RN = PICTURE.near;
  RF = PICTURE.far;
  scene.fog.near = RF * 0.42;
  scene.fog.far = RF * 0.96;
  MAT_SIGN.uniforms.fogNear.value = scene.fog.near;
  MAT_SIGN.uniforms.fogFar.value = sea.material.uniforms.fogFar.value = scene.fog.far;
  shadowMap(key, PICTURE.map, PICTURE.half, SUN_AWAY + 40);
  shadowMap(wideKey, PICTURE.map && (LOW || PICTURE.map < 1024 ? 1024 : 2048), WIDE, SUN_AWAY + 130);
  resize();
}
function shadowMap({ shadow }, size, half, far) {
  shadow.radius = size ? 2.5 : 0;
  if (!size) return;
  shadow.mapSize.set(size, size);
  shadow.map?.dispose();
  shadow.map = null;
  shadow.needsUpdate = true;
  Object.assign(shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far });
  shadow.camera.updateProjectionMatrix();
}
let VW = 1,
  VH = 1; // the size of the picture on screen; follows turning the phone
function resize() {
  VW = canvas.clientWidth || innerWidth;
  VH = canvas.clientHeight || innerHeight;
  // Bound the colour and depth attachments on high-DPI and ultrawide screens.
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, PICTURE.px, Math.sqrt(PICTURE.budget / (VW * VH))));
  gl.setSize(VW, VH, false);
  cam.aspect = VW / VH;
  if (typeof islandLight !== "undefined") islandLight.resize();
  cam.fov = cam.aspect > 1.9 ? 42 : cam.aspect < 0.7 ? 52 : 46;
  cam.updateProjectionMatrix(); // sideways phones are very wide: a tighter lens keeps Emma big and draws less
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
else addEventListener("resize", resize);
const pace = { sum: 0, n: 0, rest: 0, slow: 0, good: 0, top: 0, fine: 21, probe: 0, asked: false };
function governor(ms) {
  // judges once a second; one long frame alone counts little
  if (OPT.quality !== "auto" || ms > 250 || pace.rest-- > 0) return;
  pace.sum += Math.min(ms, 60);
  pace.n++;
  if (pace.sum < 1000) return;
  const avg = pace.sum / pace.n;
  pace.sum = pace.n = 0;
  pace.slow = avg > pace.fine ? pace.slow + (avg > 28 ? 2 : 1) : 0;
  pace.good = avg < 17.8 ? pace.good + 1 : 0;
  const go = n => {
    pace.slow = pace.good = 0;
    pace.rest = 12;
    setLevel(n);
    try {
      localStorage.setItem("emma-level", level);
    } catch {
      /* it learns again next time */
    }
  };
  if (pace.slow >= 2 && level < LEVELS.length - 1) {
    if (!pace.asked && avg > 28 && avg < 38) {
      pace.asked = true;
      pace.slow = 0;
      pace.probe = 5;
      return;
    } // a phone saving power shows 30 pictures a second, however light they are: look first, then judge
    if (pace.tried) pace.top = level + 1;
    pace.tried = false;
    go(level + (avg > 30 ? 2 : 1));
  } else if (pace.good > 25 && level > Math.max(pace.top, HOME)) {
    pace.tried = true;
    go(level - 1);
  } // steady for half a minute: try one step nicer again
}
function idlePace(times) {
  // how often the screen asks for a picture while nothing is drawn
  const mid = [...times].sort((a, b) => a - b)[times.length >> 1];
  pace.fine = mid > 29 && mid < 40 ? 38 : 21;
  return pace.fine > 30;
}
function chosenLevel() {
  let l = NaN;
  try {
    l = parseInt(localStorage.getItem("emma-level"));
  } catch {
    /* none */
  }
  if (OPT.quality === "high" || OPT.quality === "low") {
    OPT.q = OPT.quality === "low" ? 25 : LOW ? 80 : 90;
    if (OPT.quality === "low") OPT.sight = 18;
    OPT.quality = "own";
  }
  return clamp(l >= 0 ? l : HOME, HOME, LEVELS.length - 1);
}
