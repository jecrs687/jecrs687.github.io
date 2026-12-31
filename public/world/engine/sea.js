// Sky, sea and clouds.
"use strict";

// ---------- the waves: one description for the water, for what floats on it and for Emma ----------
// Each swell: how fast its phase turns per metre east and south, and its height in metres. In deep water the speed
// follows from the length, w = sqrt(9.81 k); `way` is the direction it runs in.
const SEA_Y = -0.42,
  SWELLS = [[0.32, 0, 0.09, 1], [0.13, 0.41, 0.08, -1]].map(([x, z, height, way]) => ({
    x,
    z,
    height,
    w: +(way * Math.sqrt(9.81 * Math.hypot(x, z))).toFixed(3),
  }));
const waveAt = (x, z) => {
  const t = U.uTime.value;
  let h = 0;
  for (const s of SWELLS) h += s.height * Math.sin(x * s.x + z * s.z + t * s.w);
  return h * U.uSwell.value;
};
// The height of the water at a point, exactly as it is drawn: flat triangles between the corners of the sheet.
const SEA_CELL = LOW ? 6 : 4;
function seaAt(x, z) {
  const i = Math.floor(x / SEA_CELL),
    j = Math.floor(z / SEA_CELL),
    u = x / SEA_CELL - i,
    v = z / SEA_CELL - j,
    far = u + v < 1 ? 0 : 1,
    corner = waveAt((i + far) * SEA_CELL, (j + far) * SEA_CELL),
    east = waveAt((i + 1) * SEA_CELL, j * SEA_CELL) - corner,
    south = waveAt(i * SEA_CELL, (j + 1) * SEA_CELL) - corner;
  return SEA_Y + corner + (far ? (1 - v) * east + (1 - u) * south : u * east + v * south);
}
const WAVES = (() => {
  const phase = s => `p.x * ${s.x.toFixed(3)} + p.y * ${s.z.toFixed(3)} + uTime * ${s.w.toFixed(3)}`,
    slope = s => `vec2(${(s.height * s.x).toFixed(5)}, ${(s.height * s.z).toFixed(5)}) * cos(${phase(s)})`;
  return `uniform float uSwell;
  float seaWave(vec2 p) { return uSwell * (${SWELLS.map(s => `${s.height.toFixed(3)} * sin(${phase(s)})`).join(" + ")}); }
  // The same as seaAt, above SEA_Y.
  float seaSheet(vec2 p) {
    vec2 q = p / ${SEA_CELL}., cell = floor(q), f = q - cell;
    float far = step(1., f.x + f.y), corner = seaWave((cell + far) * ${SEA_CELL}.);
    float east = seaWave((cell + vec2(1., 0.)) * ${SEA_CELL}.) - corner;
    float south = seaWave((cell + vec2(0., 1.)) * ${SEA_CELL}.) - corner;
    return corner + dot(mix(f.xy, 1. - f.yx, far), vec2(east, south));
  }
  vec2 seaSlope(vec2 p) { return uSwell * (${SWELLS.map(slope).join(" + ")}); }\n`;
})();

// What moves in the wind and on the water. The last byte of `lit` says how: up to 200 leaves and grass, 201 to 212 a
// flag from the pole to its free end, 213 to 224 the same on a boat, 225 to 255 a boat with the distance from its keel
// in steps of 10 cm (240 is the keel).
const KEEL = 240;
const MOTION = `
  vec3 windAndWater(vec3 p, float mark) {
    float byte = floor(mark * 255. + .5);
    if (byte > 224.) {
      // A boat follows the swell and rolls about its keel in its own time, more on the open sea.
      float roll = (.022 + .03 * uSwell) * sin(uTime * 2.1 + p.x * .11 + p.z * .13) * (.7 + .3 * sin(uTime * .37 + p.x * .05));
      return vec3(0., seaSheet(p.xz) + roll * (byte - ${KEEL}.) * .1, 0.);
    }
    if (byte > 200.) {
      // Folds run down the cloth and grow towards the free end. All flags stream along +x, so they swing in z.
      float aboard = step(212.5, byte), u = (byte - 201. - 12. * aboard) / 11., gust = .75 + .25 * sin(uTime * .7 + p.x * .02);
      float fold = 7.5 * u - 9.5 * uTime + p.y * .3 + p.z;
      float along = -.07 * (1. + cos(2. * fold)), rise = .035 * sin(fold * .5) - .1 * (1. - gust);
      float across = .17 * sin(fold) + .06 * sin(1.7 * fold + 1.);
      return u * gust * vec3(along, rise, across) + vec3(0., aboard * seaSheet(p.xz), 0.);
    }
    float sway = mark * mark;
    return sway * vec3(sin(uTime * 1.5 + p.x * .5 + p.z * .3) * .16, 0., cos(uTime * 1.2 + p.z * .5) * .1);
  }\n`;

// ---------- sky, sea, clouds ----------
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(320, 24, 14),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { ...U, haze: { value: new THREE.Color() } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: landscape.skyShader,
  }),
);
sky.renderOrder = 10;
sky.frustumCulled = false;
scene.add(sky); // after everything solid: only the sky that shows is painted
{
  const m = (ground.mesh = new THREE.Mesh(ground.g, MAT_GROUND));
  m.receiveShadow = true;
  m.frustumCulled = m.matrixAutoUpdate = false;
  m.renderOrder = 1;
  scene.add(m);
}
const sea = new THREE.Mesh(
  new THREE.PlaneGeometry(480, 480, 480 / SEA_CELL, 480 / SEA_CELL).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uCoast: { value: null },
      uTile: { value: new THREE.Vector2() },
      limited: { value: 1 },
      fogColor: MAT_SIGN.uniforms.fogColor,
      fogNear: MAT_SIGN.uniforms.fogNear,
      fogFar: { value: 200 },
    },
    extensions: { derivatives: true },
    // vTile: the place for the ripples, counted from a nearby point. Forty kilometres from the origin a float only knows
    // whole 4 mm, which draws a weave on the water at Emma's feet.
    vertexShader:
      `uniform float uTime; uniform vec2 uTile; varying vec3 vW; varying vec2 vTile; varying float vD;\n` + WAVES +
      `void main(){
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz; p.y += seaWave(p.xz); vW = p; vTile = position.xz + uTile;
        vec4 m = viewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `
  #include <packing>
  uniform mat4 projectionMatrix, uMirrorVP, uLightVP;
  uniform sampler2D uBottom, uMirror, uWave, uSplat, uLightMap, uCoast;
  uniform vec2 uPixel;
  uniform float uRefract, uWaterMirror, uHasShadow, uDetail, uNight;
  uniform vec3 uWake, uDeep, uShallow, uSkyLow, uSkyTop, uSun, uSunCol, fogColor, uAir;
  uniform float fogNear, fogFar, uTime, uDay, limited;
  uniform vec4 uBox;
  varying vec3 vW;
  varying vec2 vTile;
  varying float vD;
  ${WAVES}
  ${landscape.clouds}
  ${landscape.rings}
  float sunVisibility() {
    if (uHasShadow < .5) return 1.;
    vec3 q = (uLightVP * vec4(vW, 1.)).xyz;
    vec3 edge = min(q, 1. - q);
    float blend = smoothstep(.0, .1, min(min(edge.x, edge.y), edge.z));
    float lit = step(q.z - .00034, unpackRGBAToDepth(texture2D(uLightMap, q.xy)));
    return mix(1., lit, blend);
  }
  // x: metres from the waterline, negative at sea. y: 1 on a sand beach, 0 at rocks and quays.
  // The map of Malta keeps both in a picture of its own, the island in the green of its ground map.
  vec2 shoreAt(vec2 p) {
    vec2 q = clamp((p - uBox.xy) / uBox.zw, 0., 1.), rim = min(q, 1. - q) * uBox.zw;
    vec2 shore = vec2((texture2D(uSplat, q).g - .5) * 40., 1.);
    if (uBox.x > 8000.) {
      shore = texture2D(uCoast, q).rg;
      shore.x = (shore.x - .5) * 40. + mix(.62, 2.8, shore.y);
    }
    return vec2(mix(-20., shore.x, smoothstep(0., 13., min(rim.x, rim.y))), shore.y);
  }
  // The sky that a wave reflects, by its height above the horizon.
  vec3 skyAt(float y) {
    vec3 c = mix(fogColor, uSkyTop, smoothstep(-.1, .75, y));
    if (uBox.x < 8000.) return c;
    vec3 clear = mix(vec3(.8, .87, .95), vec3(.07, .285, .666), sqrt(clamp(y, 0., 1.)));
    clear = mix(clear, vec3(dot(clear, vec3(.3, .55, .15))) * vec3(.93, .97, 1.) * (.82 - .2 * uWeather.z), smoothstep(.2, .95, uWeather.x));
    return mix(c, clear * uDay, .8 * (1. - uNight));
  }

  void main() {
    vec2 shore = shoreAt(vW.xz);
    float land = shore.x;
    bool malta = uBox.x > 8000.;
    vec3 v = normalize(cameraPosition - vW);
    // Two long ripples drift across each other, with short ones on top of them near the eye.
    vec3 wind = texture2D(uWave, vTile * vec2(.094, .16) + vec2(.051, .081) * uTime).rgb - .5;
    vec3 swell = texture2D(uWave, vTile.yx * vec2(.047, .032) - vec2(.036, .015) * uTime).rgb - .5;
    vec2 tilt = -seaSlope(vW.xz) + .29 * wind.xy + .24 * swell.yx;
    vec2 delta = vW.xz - uWake.xy;
    float dist = length(delta);
    float wake = uWake.z * (1. - smoothstep(.4, 3., dist)) * sin(dist * 11. - uTime * 6.);
    float close = 1. - smoothstep(16., 55., vD);
    if (close > 0.) {
      vec2 chop = texture2D(uWave, vTile * vec2(.32, .5) + vec2(-.13, .17) * uTime).rg - .5;
      tilt += (.27 * chop + .19 * wake * delta / max(.01, dist)) * close;
      if (uDetail > .5) {
        vec2 fine = texture2D(uWave, vTile.yx * vec2(.83, 1.27) - vec2(.29, .21) * uTime).yx - .5;
        tilt += .13 * fine * (1. - smoothstep(5., 17., vD));
      }
    }
    if (uWeather.z > .01 && vD < 30.) tilt += .16 * uWeather.z * rainRings(vTile, uTime) * (1. - smoothstep(9., 30., vD));
    // Far off, waves are smaller than a pixel: they only show as a rougher, darker mirror.
    float blurred = smoothstep(70., 700., vD), rough = mix(.05, .15, smoothstep(8., 110., vD));
    tilt *= 1. - .82 * blurred;
    vec3 n = normalize(vec3(tilt.x, 1., tilt.y));
    vec3 mirror = reflect(-v, n);
    float fr = .02 + .98 * pow(1. - clamp(dot(n, v), 0., 1.), 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5));
    float direct = sunVisibility() * (malta ? cloudShade(vW.xz) : 1.);
    float bed = (malta ? 0. : .64) - land * (malta ? mix(.68, .15, shore.y) : .29);   // metres of water over the ground
    float offshore = sqrt(1. - smoothstep(-14., .3, land + 2.5 * swell.x));
    vec3 c = mix(uShallow * vec3(.39, .69, .68), uDeep * vec3(.35, .58, .69), offshore);
    // The colour of water is daylight that comes back out of it. Under the moon next to nothing does: what shows is the sky.
    float light = malta ? uDay * (1. - .8 * uNight) : uDay;
    if (malta) {
      // Clear water over pale limestone and sand: red goes within a metre, green within five, then the open sea is blue.
      vec3 ground = mix(vec3(.36, .37, .29), vec3(.72, .63, .47), shore.y) * light;
      c = mix(vec3(.13, .39, .42), vec3(.085, .235, .345), 1. - exp(min(0., land) * .13)) * light;
      c = mix(c, ground, .8 * exp(-max(.05, bed) * vec3(1.5, .62, .5)));
    }
    // Below a closed sky the sea is grey and green.\n    if (malta) c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.8, 1.02, 1.04), .62 * uWeather.x) * (1. - .22 * uWeather.x);\n    c *= .65 + (.19 + .47 * max(dot(n, uSun), 0.)) * direct;
    // Close by one looks through the surface at what was drawn below it.
    if (uRefract > .5 && land > -14.5 && vD < 38.) {
      vec3 bent = refract(-v, n, 1. / 1.333);
      float thickness = clamp(bed, .08, 3.2);
      vec3 hit = vW + bent * thickness / max(.35, -bent.y);
      vec4 clip = projectionMatrix * viewMatrix * vec4(hit, 1.);
      vec2 screen = gl_FragCoord.xy * uPixel;
      vec2 uv = screen + clamp(clip.xy / clip.w * .5 + .5 - screen, vec2(-.044), vec2(.044));
      vec4 bottom = texture2D(uBottom, clamp(uv, .001, .999));
      // The bent ray may meet a hull or a wall above the water, which would show as its ghost. Straight on there is always water.
      if (bottom.a > .5) bottom = texture2D(uBottom, screen);
      // The ground is only built to some 15 m from the shore.
      float shoal = (1. - smoothstep(.1, 2.6, thickness)) * (1. - smoothstep(20., 38., vD)) * smoothstep(-14.5, -8., land);
      vec3 transmitted = bottom.rgb * exp(-thickness * vec3(.94, .43, .29));
      c = mix(c, transmitted + c * .26, (malta ? .8 : .69) * shoal);
    }
    vec3 skyLight = skyAt(mirror.y + .3 * blurred * rough);
    if (uWaterMirror > .5) {
      vec4 proj = uMirrorVP * vec4(vW.x, -.42, vW.z, 1.);
      vec2 uv = proj.xy / max(.01, proj.w) * .5 + .5;
      uv += (mat3(viewMatrix) * vec3(tilt.x, 0., tilt.y)).xy * .19;
      vec2 edge = min(uv, 1. - uv);
      vec3 reflected = texture2D(uMirror, clamp(uv, .001, .999)).rgb;
      skyLight = mix(skyLight, reflected, smoothstep(0., .07, min(edge.x, edge.y)));
    }
    if (malta) {
      float pale = 1. - smoothstep(32., 105., length((vW.xz - vec2(25640., 9480.)) * vec2(1., .55)));
      c = mix(c, vec3(.09, .78, .78) * (.8 + .33 * swell.z) * light, .74 * pale);
      // Light adds up before it is coded for the screen, or steep views show no sky at all.
      c = sqrt(mix(c * c, skyLight * skyLight, fr));
    } else c = mix(c, skyLight, .17 + .77 * sqrt(fr));
    // The sun on the ripples: sharp sparks close by, a soft path towards the horizon.
    float spark = max(dot(mirror, uSun), 0.);
    c += uSunCol * direct * (.12 * pow(spark, 32.) + 1.45 * pow(spark, mix(520., 160., blurred))) * uDay;
    // Foam: a thin broken line where the water ends. It is wide on a beach and hardly there in a still harbour.
    float lace = smoothstep(.07, .46, wind.b * .42 + abs(wind.x) + abs(swell.x));
    float front = land + mix(.2, .75, shore.y) * sin(uTime * 1.15 + vW.z * .51) + .88 * swell.y + .56 * wind.x;
    float line = 1. - smoothstep(.15, mix(.75, 1.56, shore.y), abs(front - .19));
    float foam = line * (.24 + .76 * lace) * mix(uSwell * uSwell, 1., shore.y);
    if (malta && shore.y > .01) {
      // The last waves before the sand break, roll in and leave their lace behind.
      float roll = fract(land / 5.2 - uTime * .17 + .5 * sin(vW.x * .06 + vW.z * .043) + .5 * swell.y);
      float crest = smoothstep(.5, .96, roll) * (1. - smoothstep(.96, 1., roll));
      foam += .8 * crest * lace * smoothstep(-12., -3., land) * (1. - smoothstep(-.4, .9, land)) * shore.y * (.3 + .7 * uSwell);
    }
    foam += .32 * smoothstep(.52, .86, wake) * lace;
    c = mix(c, vec3(.88, .94, .93) * (.43 + .57 * direct) * light, min(1., foam));
    float veil = smoothstep(fogNear * .84, fogFar, vD);
    // Around Malta malta/far-city.js goes on with the sea where this sheet ends.
    if (uAir.x > 0.) {
      if (limited > .5 && (length(vW.xz - cameraPosition.xz) > uAir.z || land > 14.)) discard;
      veil = max(1. - exp(-max(0., vD - 25.) / uAir.x), smoothstep(.72 * uAir.y, uAir.y, vD));
    }
    gl_FragColor = vec4(mix(c, fogColor, veil), 1.);
  }
  `,
  }),
);
sea.position.y = SEA_Y;
sea.frustumCulled = false;
sea.renderOrder = 2;
scene.add(sea);

// ---------- the sheet of water follows Emma, and the land around decides how high the swell is ----------
const FETCH = { rays: new Float32Array(24), next: 0, reach: 900, x: 1e9, z: 0 };
// Metres of water in one direction, from the nearest shore to the far one.
function openWater(x, z, angle) {
  const dx = Math.cos(angle), dz = Math.sin(angle);
  let r = 0, from = -1;
  while (r < FETCH.reach) {
    const d = landDist(x + dx * r, z + dz * r);
    if (d < 0 && from < 0) from = r;
    if (d >= 0 && (from >= 0 || r > 60)) break;
    r += Math.max(4, Math.abs(d) * 0.9);
  }
  return from < 0 ? 0 : Math.min(r, FETCH.reach) - from;
}
function followSea(p) {
  sea.position.x = Math.round(p.x / SEA_CELL) * SEA_CELL;
  sea.position.z = Math.round(p.z / SEA_CELL) * SEA_CELL;
  // Every scale of the ripples repeats after 1000 m.
  sea.material.uniforms.uTile.value.set(sea.position.x % 1000, sea.position.z % 1000);
  // One direction a frame, and all of them after a journey. Waves grow with the root of the open water before them.
  const { rays } = FETCH, all = Math.hypot(p.x - FETCH.x, p.z - FETCH.z) > 60;
  for (let i = all ? rays.length : 1; i--; ) {
    const k = (FETCH.next = (FETCH.next + 1) % rays.length);
    rays[k] = Math.sqrt(openWater(p.x, p.z, (k / rays.length) * TAU) / FETCH.reach);
  }
  FETCH.x = p.x;
  FETCH.z = p.z;
  let sum = 0;
  for (const r of rays) sum += r;
  U.uSwell.value = lerp(0.2, 1, smooth(0.08, 0.5, sum / rays.length));
}
