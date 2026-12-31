// Sky and light: a blend of the places nearby.
"use strict";

// ---------- sky and light: a blend of the places nearby, so walking turns sunrise into noon into night ----------
const NUM = ["night", "day"],
  HEX = ["top", "low", "haze", "deep", "shallow", "cloud", "bits"],
  env = {};
const flat = e => {
  const o = {};
  for (const k of NUM) o[k] = [e[k]];
  for (const k of HEX) o[k] = rgbOf(e[k]);
  o.hs = rgbOf(e.hemi[0]);
  o.hg = rgbOf(e.hemi[1]);
  o.hi = [e.hemi[2]];
  o.kc = rgbOf(e.key[0]);
  o.ki = [e.key[1]];
  o.fc = rgbOf(e.fill[0]);
  o.fi = [e.fill[1]];
  o.sun = e.sun;
  return o;
};
const ENVS = PLACES.map(p => flat(p.env)),
  OPEN = flat(COUNTRY),
  PARTY = flat({
    top: "#0f1238",
    low: "#7a3a70",
    haze: "#3a2a5e",
    hemi: ["#9a94e8", "#7a5670", 0.62],
    key: ["#b0acff", 0.5],
    fill: ["#ffb070", 0.4],
    sun: [0.4, 0.6, 0.5],
    night: 1,
    day: 0.45,
    deep: "#1a1f55",
    shallow: "#4a4f8a",
    cloud: "#8a5a88",
    bits: "#ffd08a",
  }),
  // What Malta keeps of the night light of sky and moon, and of its blue; more on phones, which people also look at in
  // daylight. The third number is the glow of the lit towns in the air: low in the sky, and warm.
  NIGHTFALL = [
    ["hi", LOW ? 0.5 : 0.25], ["ki", 0.11], ["fi", 0.3], ["hs", 1, 0.45], ["kc", 1, 0.4], ["fc", 1, 0.5],
    ["top", 0.55, 0.45], ["low", 0.55, 0.3, 0.7], ["haze", 0.55, 0.3, 1], ["cloud", 0.5, 0.35, 0.6],
  ],
  TOWNGLOW = [1.3, 1.02, 0.78],
  lit3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255, THREE.SRGBColorSpace),
  raw3 = (c, v) => c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255);
let ownSun = 1; // 1: the sun stands where Malta's streets look best, 0: where the chosen time of day has it (emma/effects.js moves it)
const lightAt = [1e9, 0]; // the light follows Emma a second late, so a fast ride or flight never flips the sky
function light(x, z) {
  const L = lightAt,
    late = Math.hypot(x - L[0], z - L[1]) < 45 ? 0.06 : 1;
  x = L[0] += (x - L[0]) * late;
  z = L[1] += (z - L[1]) * late;
  const w = PLACES.map(p => 1 - smooth(-16, 32, rectDist(x, z, p)));
  if (x > 8000)
    w[2] =
      0.86 *
      (1 -
        smooth(
          20,
          125,
          Math.min(Math.hypot(x - malta.beggars[0], z - malta.beggars[1]), Math.hypot(x - 40546, z - 19504) * 0.52),
        ));
  if (x > 8000) w[2] *= smooth(49, 96, Math.hypot(x - maltaSites.mercury[0], z - maltaSites.mercury[1]));
  // The lower, open steps share Bay Street daylight. The covered end
  // above the cross passage blends back into the club lighting.
  if (x > 8000) w[2] *= smooth(46, 77, Math.hypot(x - 40501, z - 19480));
  if (MOOD.night && x > 8000) w[2] = lerp(w[2], 1, MOOD.night);
  const rest = Math.max(0, 1 - w.reduce((a, b) => a + b, 0)),
    sum = rest + w.reduce((a, b) => a + b, 0);
  for (const k in OPEN) {
    const v = OPEN[k].map(n => (n * rest) / sum);
    ENVS.forEach((e, i) => {
      if (w[i])
        e[k].forEach((n, j) => {
          v[j] += (n * w[i]) / sum;
        });
    });
    const f = (FESTA.night || 0) * w[0];
    env[k] = f ? v.map((n, j) => lerp(n, PARTY[k][j], f)) : v;
  }
  if (x > 8000) {
    const day = (1 - env.night[0]) * ownSun;
    // Afternoon sun over the bus terminal. Blend the direction across
    // Floriana so shadow maps and the sky stay aligned on approach.
    const plaza = 1 - smooth(100, 480, Math.hypot(x - 42316.3, z - 22686.4));
    env.sun = env.sun.map((v, i) => lerp(v, lerp([0.44, 0.86, 0.38][i], [-0.46, 0.56, 0.704][i], plaza), day));
    // The light stored with St John's was traced for this afternoon sun.
    const square = day * (1 - smooth(70, 190, Math.hypot(x - stJohns.at[0], z - stJohns.at[2])));
    if (square > 0) env.sun = env.sun.map((v, i) => lerp(v, stJohns.SUN[i], square));
    const grove = day * (1 - smooth(95, 315, Math.hypot(x - 36893, z - 21652)));
    if (grove > 0) env.sun = env.sun.map((v, i) => lerp(v, [0.637, 0.747, -0.195][i], grove));
  }
  if (x > 8000) {
    // At night the lamps of Malta carry the picture: sky and moon only show the shapes.
    // The film step also turns the dark navy (engine/picture.js). Without it the sky keeps more blue of its own.
    const dark = env.night[0], own = PICTURE.film ? 0 : 0.45;
    for (const [k, share, kept = 1, town = 0] of NIGHTFALL) {
      const v = env[k], grey = kept < 1 ? 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2] : 0;
      const colour = lerp(kept, 1, own), glow = town * (1 - own);
      for (let i = 0; i < v.length; i++)
        v[i] = lerp(v[i], share * lerp(grey * lerp(1, TOWNGLOW[i], glow), v[i], colour), dark);
    }
  }
  U.uNight.value = env.night[0];
  MAT_HALO.visible = env.night[0] > 0; // by day the glow of the lamps would be drawn in black
  U.uDay.value = env.day[0];
  raw3(U.uSkyTop.value, env.top);
  raw3(U.uSkyLow.value, env.low);
  raw3(sky.material.uniforms.haze.value, env.haze);
  raw3(MAT_SIGN.uniforms.fogColor.value, env.haze);
  raw3(U.uDeep.value, env.deep);
  raw3(U.uShallow.value, env.shallow);
  raw3(
    U.uSunCol.value,
    env.kc.map(v => v * lerp(1, 0.8, env.night[0])),
  );
  U.uSun.value.set(...env.sun).normalize();
  for (const m of probeMaterials) m.envMapIntensity = 0.32 * U.uDay.value;
  lit3(scene.fog.color, env.haze);
  lit3(hemi.color, env.hs);
  lit3(hemi.groundColor, env.hg);
  hemi.intensity = env.hi[0] * 0.67;
  lit3(key.color, env.kc);
  key.intensity = env.ki[0];
  lit3(fill.color, env.fc);
  fill.intensity = env.fi[0] * 0.49;
  raw3(U.uCloudTint.value, env.cloud);
  if (x > 8000) {
    const day = 1 - env.night[0];
    // Sunlit limestone returns warm light into the narrow lanes.
    hemi.groundColor.r = lerp(hemi.groundColor.r, 0.59, day);
    hemi.groundColor.g = lerp(hemi.groundColor.g, 0.49, day);
    hemi.groundColor.b = lerp(hemi.groundColor.b, 0.41, day);
    hemi.color.r = lerp(hemi.color.r, 0.65, day * 0.65);
    hemi.color.g = lerp(hemi.color.g, 0.79, day * 0.65);
    hemi.color.b = lerp(hemi.color.b, 1, day * 0.65);
    hemi.intensity *= 1 + 0.24 * day;
    key.intensity *= 1 + 0.55 * day;
    fill.intensity *= 1 + 0.24 * day;
    WEATHER.dim();
  }
}
// the whole island from afar, in one drawing: hills, houses and landmarks as plain shapes. It fades in where the last chunks end
ON.setup.push(() => {
  const b = new Builder(),
    S = 8,
    nx = Math.ceil(BOUND.w / S),
    nz = Math.ceil(BOUND.d / S),
    at = [];
  b.room((nx + 1) * (nz + 1), nx * nz * 6);
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = BOUND.x0 + i * S,
        z = BOUND.z0 + j * S,
        h = groundH(x, z),
        sand = h < 0.5;
      at.push(h);
      b.v(x, h - 0.8, z, ...(sand ? [214, 196, 150] : grassAt(x, z)));
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        q = [a, a + nx + 1, a + 1, a + nx + 2];
      if (Math.max(...q.map(k => at[k])) < -0.6) continue;
      b.t(q[0], q[1], q[2]);
      b.t(q[2], q[1], q[3]);
    }
  for (const [x, z, ry, y, w, d, h, c] of SKYLINE) b.box(w - 0.3, h, d - 0.3, c, x, y, z, { ry, shade: 1 });
  const red = "#ff4a3a",
    sail = "#fff3df",
    glow = 255;
  b.box(6, 27, 6, red, 147, 1, -11, { tx: 0.3, tz: 0.3, glow });
  b.box(7, 0.8, 7, "#ffd23f", 147, 10.2, -11, { glow });
  b.box(5, 0.8, 5, "#ffd23f", 147, 18.6, -11, { glow });
  b.cyl(0.5, 0.1, 9, 5, red, 147, 28, -11, { glow }); // glow here means: a landmark, less hidden by the haze
  b.cyl(1.9, 1.3, 11, 7, sail, -58, groundH(-58, 63), 63, { glow });
  b.cyl(2, 0.2, 3, 7, red, -58, groundH(-58, 63) + 11, 63, { glow });
  b.blob(3.4, 3.8, 3.4, "#e8604f", BALLOON.x, BALLOON.top, BALLOON.z, { rough: 0.02, glow });
  b.blob(4, 4.6, 4, red, -152, 26, -22.6, { rough: 0.02, glow });
  b.cyl(4.1, 4.1, 1.6, 8, "#ffd23f", -152, 25.6, -22.6, { glow });
  b.box(4.4, 0.5, 4.4, "#c98d4a", -152, 19, -22.6);
  const far = new THREE.Mesh(
    b.geometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { ...U, haze: MAT_SIGN.uniforms.fogColor, fogFar: MAT_SIGN.uniforms.fogFar },
      extensions: { derivatives: true },
      vertexShader: `attribute vec4 col; varying vec3 vC, vW; varying float vS; void main(){ vC = col.rgb; vS = col.a; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform vec3 haze, uSun; uniform float fogFar, uDay, uNight; varying vec3 vC, vW; varying float vS; void main(){ float d = distance(vW, cameraPosition), a = smoothstep(fogFar * .74, fogFar * .94, d); if (a < .01) discard; vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), c = vC * (.62 + .5 * max(dot(n, uSun), 0.)) * mix(uDay, .8, uNight * .5);
      vec2 w = vec2(vW.x + vW.z, vW.y) * vec2(.7, .54); c += vec3(1., .72, .4) * uNight * step(abs(n.y), .5) * step(5., vW.y) * step(.45, fract(w.x)) * step(.45, fract(w.y)) * step(.55, fract(sin(dot(floor(w), vec2(12.9, 78.2))) * 437.5));
      gl_FragColor = vec4(mix(c, haze, .68 - .22 * vS + .12 * smoothstep(fogFar, 320., d)), a); }`,
    }),
  );
  far.frustumCulled = far.matrixAutoUpdate = false;
  far.renderOrder = -6;
  scene.add(far);
});
// ---------- the sun's two shadow maps: a sharp one around Emma, drawn all the time, and a wide one of what never moves ----------
const SUNWARD = V3(0, 1, 0), // towards the sun, and the two axes of a shadow map
  SUNRIGHT = V3(1, 0, 0),
  SUNUP = V3(0, 0, 1),
  sunAt = V3(0, 0, 0);
function turnSun() {
  if (SUNWARD.distanceToSquared(U.uSun.value) < 1e-9) return;
  SUNWARD.copy(U.uSun.value);
  SUNRIGHT.set(0, 1, 0).cross(SUNWARD).normalize();
  SUNUP.copy(SUNWARD).cross(SUNRIGHT);
}
// Points a light at (x, y, z). Its map moves by whole texels, so the edges of shadows hold still while Emma walks.
function aimSun(light, x, y, z) {
  const { camera, mapSize } = light.shadow,
    texel = (2 * camera.right) / mapSize.x;
  sunAt.set(x, y, z);
  for (const axis of [SUNRIGHT, SUNUP]) {
    const a = sunAt.dot(axis);
    sunAt.addScaledVector(axis, Math.round(a / texel) * texel - a);
  }
  light.target.position.copy(sunAt);
  light.position.copy(sunAt).addScaledVector(SUNWARD, SUN_AWAY);
}
const wideMap = { x: 1e9, z: 0, sun: V3(0, 0, 0), built: -1, rest: 0, swapped: [] };
// Is the wide map out of date? After a few metres, a change of the sun, or when new streets were built.
function wideDue(p, dt) {
  wideMap.rest -= dt;
  return (
    wideKey.shadow.needsUpdate ||
    Math.hypot(p.x - wideMap.x, p.z - wideMap.z) > 8 ||
    wideMap.sun.distanceToSquared(SUNWARD) > 1e-4 ||
    (wideMap.rest < 0 && wideMap.built !== STATS.built)
  );
}
// Aims both maps and says which one is drawn in this frame. They take turns, so no frame has to draw the town twice.
function sunShadows(p, dt) {
  turnSun();
  aimSun(key, p.x - Math.sin(view.az) * 4, p.y, p.z - Math.cos(view.az) * 4);
  const sharp = ticks % PICTURE.every === 0,
    wide = PICTURE.map > 0 && key.shadow.map && !(sharp && PICTURE.every > 1) && wideDue(p, dt);
  gl.shadowMap.needsUpdate = PICTURE.map > 0 && (sharp || wide);
  key.shadow.autoUpdate = !wide;
  wideKey.shadow.needsUpdate = wide;
  if (!wide) return;
  aimSun(wideKey, p.x, p.y, p.z);
  wideMap.x = p.x;
  wideMap.z = p.z;
  wideMap.sun.copy(SUNWARD);
  wideMap.built = STATS.built;
  wideMap.rest = 0.5;
}
// While the wide map is drawn only what stands still casts (userData.still); otherwise people and cars would leave their shadows behind.
function stillCasts() {
  if (wideKey.shadow.needsUpdate) scene.traverse(swapCast);
}
function swapCast(o) {
  if (!o.isMesh || o.castShadow === !!o.userData.still) return;
  o.castShadow = !o.castShadow;
  wideMap.swapped.push(o);
}
function allCast() {
  for (const o of wideMap.swapped) o.castShadow = !o.castShadow;
  wideMap.swapped.length = 0;
}
const LAMP = { value: new THREE.Color() }; // the lamps around Emma, as one colour
function lampAt(x, y, z, out) {
  const c = cellAt(x, z),
    street = x > 8000 ? 1 : 0; // the glow of a Maltese street, so that people between two lamps keep their faces
  let r = 0.14 * street,
    g = 0.12 * street,
    b = 0.1 * street;
  if (c)
    for (const l of c.lamps) {
      const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2,
        R = l.r * l.r;
      if (d < R) {
        const f = (1 - d / R) ** 2 / 255;
        r += l.c[0] * f;
        g += l.c[1] * f;
        b += l.c[2] * f;
      }
    }
  out[0] = Math.min(1, r);
  out[1] = Math.min(1, g);
  out[2] = Math.min(1, b);
  return out;
}
const probeMaterials = new Set();
function lampLight(m) {
  if (m.isMeshStandardMaterial) probeMaterials.add(m);
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    s.uniforms.uLamp = LAMP;
    s.fragmentShader =
      "uniform vec3 uLamp;\n" +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLamp;",
      );
  };
  const k = m.type + Math.random();
  m.customProgramCacheKey = () => k;
}

// things that would hide Emma from the camera get a soft hole; only the chunks in between use this material
const MAT_HOLE = worldMaterial(function hole(s) {
  s.uniforms.uHole = uHole;
  s.uniforms.uFeet = uFeet;
  s.fragmentShader =
    "uniform vec4 uHole; uniform float uFeet;\n" +
    s.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      "#include <clipping_planes_fragment>\n" +
        // built ground that rises behind him, like a rock shelf, stays closed as well
        "vec3 upward = vec3(viewMatrix[1]); float overFeet = sceneEye().y - dot(upward, vViewPosition) - uFeet;\n" +
        "if (overFeet > .9 * step(.75, dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), upward))) {" +
        HOLE("vViewPosition.z") +
        "}",
    );
});
