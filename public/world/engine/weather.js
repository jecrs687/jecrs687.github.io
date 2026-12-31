// The weather of Malta: shadows of passing clouds, grey hours, rain, and streets that stay wet for a while after it.
// Most of the time it is fair. The player can also pick the weather in the options.
"use strict";
const WEATHER = (() => {
  // cover: how much of the sky is closed; shade: how dark the shadow of a cloud is; rain: how many drops fall.
  const KINDS = {
    fair: { cover: 0.04, shade: 0.42, rain: 0 },
    clouds: { cover: 0.42, shade: 0.72, rain: 0 },
    grey: { cover: 0.88, shade: 0.3, rain: 0 },
    rain: { cover: 1, shade: 0, rain: 1 },
  };
  // How the hours pass on their own: [weather, seconds], over and over. A visit starts in the sun.
  const DAYS = [
    ["fair", 260], ["clouds", 110], ["fair", 170], ["clouds", 60], ["grey", 40], ["rain", 115], ["grey", 30], ["clouds", 70],
    ["fair", 320], ["clouds", 140], ["fair", 150], ["grey", 90], ["clouds", 50],
  ];
  const WET = 16, // seconds of rain until everything is wet
    DRY = 150; // seconds until the last puddle is gone
  const now = { ...KINDS.fair, wet: 0 };
  let turn = 0,
    left = DAYS[0][1],
    kind = "fair";

  U.uClouds.value = cloudMap();

  // Soft patches in a picture that repeats: three layers of smooth noise, stretched to the full range.
  function cloudMap() {
    const size = 64,
      data = new Uint8Array(size * size * 4),
      random = mulberry32(91),
      sum = new Float32Array(size * size);
    for (const [cells, strength] of [[4, 0.55], [8, 0.3], [16, 0.15]]) {
      const at = Float32Array.from({ length: cells * cells }, random),
        value = (i, j) => at[(j % cells) * cells + (i % cells)];
      for (let k = 0; k < sum.length; k++) {
        const x = ((k % size) / size) * cells,
          y = (Math.floor(k / size) / size) * cells,
          i = Math.floor(x),
          j = Math.floor(y),
          u = smooth(0, 1, x - i),
          v = smooth(0, 1, y - j);
        sum[k] += strength * lerp(lerp(value(i, j), value(i + 1, j), u), lerp(value(i, j + 1), value(i + 1, j + 1), u), v);
      }
    }
    const low = Math.min(...sum),
      high = Math.max(...sum);
    sum.forEach((v, k) => data.fill(Math.round((255 * (v - low)) / (high - low)), 4 * k, 4 * k + 4));
    const map = new THREE.DataTexture(data, size, size);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }
  // ---------- rain ----------
  // Streaks in a box around the camera. A drop keeps its place in the street while the camera moves, and leaves the box
  // on one side only to come back on the other. Nothing falls below a roof.
  const DROPS = LOW ? 1500 : 5200,
    BOX = [26, 15, 26];
  const rain = (() => {
    const g = new THREE.BufferGeometry(),
      seed = new Float32Array(DROPS * 16),
      corner = new Float32Array(DROPS * 8),
      index = [],
      random = mulberry32(12);
    for (let d = 0; d < DROPS; d++) {
      const own = [random(), random(), random(), d / DROPS];
      for (let c = 0; c < 4; c++) {
        seed.set(own, (d * 4 + c) * 4);
        corner.set([c % 2 ? 1 : -1, c >> 1], (d * 4 + c) * 2);
      }
      index.push(4 * d, 4 * d + 1, 4 * d + 2, 4 * d + 1, 4 * d + 3, 4 * d + 2);
    }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DROPS * 12), 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    g.setAttribute("corner", new THREE.BufferAttribute(corner, 2));
    g.setIndex(index);
    const material = new THREE.ShaderMaterial({
      uniforms: { ...U, thin: { value: 0.0016 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec4 seed; attribute vec2 corner;
        uniform float uTime, thin; uniform vec4 uWeather, uBox; uniform sampler2D uRoofs;
        varying float vLight; varying vec2 vAt;
        void main() {
          vec3 box = vec3(${BOX.map(v => v.toFixed(1)).join(", ")}), fall = vec3(1.7, -8.8, .8) * (.86 + .28 * fract(seed.x * 37.));
          vec3 head = cameraPosition + mod(seed.xyz * box + fall * uTime - cameraPosition, box) - box * .5;
          vec3 tail = head - fall * .055;
          vec4 a = projectionMatrix * viewMatrix * vec4(head, 1.), b = projectionMatrix * viewMatrix * vec4(tail, 1.);
          float roof = texture2D(uRoofs, (head.xz - uBox.xy) / uBox.z).r * 318.75, away = length(head - cameraPosition);
          vLight = step(seed.w, uWeather.z) * step(roof, head.y) * smoothstep(1., 2.6, away) * (1. - smoothstep(9., 13., away));
          vAt = vec2(corner.x, corner.y);
          vec4 p = mix(a, b, corner.y);
          vec2 way = b.xy / max(b.w, .01) - a.xy / max(a.w, .01);
          p.xy += normalize(vec2(-way.y, way.x) + .00001) * corner.x * max(.005, thin * p.w);
          gl_Position = vLight < .01 || a.w < .2 || b.w < .2 ? vec4(2., 2., 2., 1.) : p;
        }`,
      fragmentShader: `
        uniform float uNight; varying float vLight; varying vec2 vAt;
        void main() {
          vec3 light = mix(vec3(.62, .68, .74), vec3(.13, .15, .2), uNight);
          gl_FragColor = vec4(light, vLight * (1. - vAt.x * vAt.x) * (.26 - .16 * vAt.y));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false;
    mesh.renderOrder = 6;
    scene.add(mesh);
    return mesh;
  })();
  // ---------- the hours pass ----------
  function step(dt) {
    dt = Math.min(dt, 0.1);
    const here = RIG.position.x > 8000,
      own = KINDS[OPT.weather];
    if (own) kind = OPT.weather;
    else if (here && (left -= dt) < 0) {
      turn = (turn + 1) % DAYS.length;
      [kind, left] = DAYS[turn];
    } else kind = DAYS[turn][0];
    const next = KINDS[kind],
      slow = 1 - Math.exp(-dt / (own ? 2.5 : 14));
    for (const k of ["cover", "shade"]) now[k] += (next[k] - now[k]) * slow;
    // Rain needs a closed sky first.
    now.rain += ((now.cover > 0.8 ? next.rain : 0) - now.rain) * (1 - Math.exp(-dt / 3));
    now.wet = clamp(now.wet + (now.rain > 0.1 ? (now.rain * dt) / WET : -(dt * (1.3 - now.cover)) / DRY), 0, 1);
    const on = here ? 1 : 0;
    U.uWeather.value.set(now.cover * on, now.wet * on, now.rain * on, now.shade * on);
    U.uDrift.value.x += dt * 7.5;
    U.uDrift.value.y += dt * 3.1;
    rain.visible = here && !room && now.rain > 0.02;
    if (rain.visible) SFX.rain(now.rain);
  }
  // Called at the end of light(): below a closed sky the sun is gone, and the light is even and grey.
  function dim() {
    const c = U.uWeather.value.x ** 1.6;
    if (c < 0.001) return;
    const day = 1 - U.uNight.value,
      grey = (colour, to, share) => {
        const v = 0.3 * colour.r + 0.55 * colour.g + 0.15 * colour.b;
        colour.lerp(tone.setRGB(v * to[0], v * to[1], v * to[2]), c * share);
      };
    const wetAir = U.uWeather.value.z, dull = 1 - 0.3 * wetAir;
    key.intensity *= 1 - 0.95 * c;
    fill.intensity *= 1 - 0.8 * c;
    hemi.intensity *= 1 + 0.6 * c * day;
    grey(hemi.color, [0.95, 1, 1.05], 0.75);
    U.uSunCol.value.multiplyScalar(1 - 0.94 * c);
    for (const colour of [sky.material.uniforms.haze.value, scene.fog.color]) grey(colour, [0.84 * dull, 0.88 * dull, 0.92 * dull], 0.85);
    for (const colour of [U.uSkyTop.value, U.uSkyLow.value]) grey(colour, [0.92 * dull, 0.97 * dull, 1.02 * dull], 0.85);
    grey(U.uDeep.value, [0.8, 0.98, 1.05], 0.5);
    grey(U.uShallow.value, [0.85, 1, 1.04], 0.5);
  }
  const tone = new THREE.Color();
  ON.draw.push(dt => step(dt));
  return {
    KINDS: Object.keys(KINDS),
    now,
    dim,
    // How far one sees through the rain, as a share of a clear day.
    clear: () => (1 - 0.78 * U.uWeather.value.z) * (1 - 0.25 * U.uWeather.value.x),
    // For tests and for the console: the weather at once, without waiting for the clouds.
    set(name, wet = name === "rain" ? 1 : 0) {
      OPT.weather = name;
      Object.assign(now, KINDS[name], { wet });
      step(0);
    },
  };
})();
