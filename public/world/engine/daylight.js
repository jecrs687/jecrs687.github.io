// Daylight between the buildings of Malta. A height map of the 400 m around the
// player gives every wall and street its share of open sky, the shade of distant
// roofs and the warm light that sunlit stone sends back. Built with every new map.
"use strict";
const islandDaylight = (() => {
  let CELLS = 100;
  const half = THREE.DataUtils.toHalfFloat;
  let floors, floor;
  function size(n) {
    CELLS = n; floor?.dispose(); floors = new Uint16Array(n * n * 4); floor = new THREE.DataTexture(floors, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
    floor.minFilter = floor.magFilter = THREE.LinearFilter; if (U.uFloor) U.uFloor.value = floor;
    open?.dispose(); warm?.dispose(); open = warm = U.uOpenSky && (U.uOpenSky.value = U.uBounce.value = null);
  }
  let open, warm, stale = false;
  size(100);
  U.uFloor = { value: floor };
  U.uOpenSky = { value: null };
  U.uBounce = { value: null };
  U.uDaylight = { value: 0 };
  U.uLeaves = { value: null };
  // Leaf sprays are cutouts. The solid heart of each crown casts its shadow.
  // Boats, flags and trees move here exactly as they do in the picture.
  const shadowless = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  shadowless.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.uniforms.uSwell = U.uSwell;
    s.vertexShader = "attribute vec4 col, lit; uniform float uTime;\n" + WAVES + MOTION + s.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        if (lit.a > 0.) transformed += windAndWater((modelMatrix * vec4(position, 1.)).xyz, lit.a) / max(.00001, length(modelMatrix[0].xyz));`)
      .replace("#include <clipping_planes_vertex>", `#include <clipping_planes_vertex>
        float tag = floor(col.a * 255. + .5); if (tag > 16. && tag < 21. || tag > 32. && tag < 37. || tag > 47. && tag < 52.) gl_Position = vec4(2., 2., 2., 1.);`);
  };
  const lastSun = new THREE.Vector3();

  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = body => new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "varying vec2 at; uniform sampler2D uRoofs, uFloor; uniform vec3 uSun; uniform vec4 uBox;\n" + body,
  });
  // Openness 0.5, 5, 12 and 24 m above the street: how high the roofs rise in
  // twelve directions, weighted as a level surface would receive the light.
  const openPass = pass(`
    void main() {
      vec4 height = texture2D(uFloor, at).r + vec4(.5, 5., 12., 24.), sum = vec4(0.);
      float own = texture2D(uRoofs, at).r * 318.75;
      for (int i = 0; i < 12; i++) {
        float a = (float(i) + .5) * .5235988, d = .9; vec2 dir = vec2(cos(a), sin(a)) / uBox.z; vec4 rise = vec4(0.);
        for (int k = 0; k < 8; k++) { rise = max(rise, (texture2D(uRoofs, at + dir * d).r * 318.75 - height) / d); d = d * 1.62 + .35; }
        sum += 1. / (1. + rise * rise);
      }
      gl_FragColor = sum / 12. * step(own, height);
    }`);
  // Sunlight reaching the street. Its coarser mip levels serve as a wide blur.
  const warmPass = pass(`
    void main() {
      float y = texture2D(uFloor, at).r + .2, lit = 1.;
      for (int k = 1; k <= 14; k++) { float h = float(k * k) * .16 + float(k) * .3; lit = min(lit, 1. - smoothstep(0., 1., texture2D(uRoofs, at + uSun.xz * h / (uBox.z * max(.2, uSun.y))).r * 318.75 - y - h)); }
      gl_FragColor = vec4(lit * step(texture2D(uRoofs, at).r * 318.75, y), 0., 0., 0.);
    }`);

  // ---------- street lamps ----------
  // The map of the sunlit street has three free channels. Each lamp draws a round pool into them, less what stands in its way.
  const pools = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...U, side: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 tint; uniform vec4 uBox; uniform float side; varying vec4 vTint; varying vec3 vLamp;
      void main() { vTint = tint; vLamp = position; gl_Position = vec4(position.xz / uBox.z * 2. - 1., 0., 1.); gl_PointSize = 2. * tint.a / uBox.z * side; }`,
    fragmentShader: `uniform sampler2D uRoofs, uFloor; uniform vec4 uBox; uniform float side; varying vec4 vTint; varying vec3 vLamp;
      void main() {
        vec2 st = gl_FragCoord.xy / side, way = st * uBox.z - vLamp.xz;
        float y = texture2D(uFloor, st).r + .8, up = vLamp.y - y, d = (dot(way, way) + up * up) / (vTint.a * vTint.a), lit = 1.;
        if (d >= 1.) discard;
        for (int i = 1; i < 6; i++) {
          float t = float(i) / 7., roof = texture2D(uRoofs, (vLamp.xz + way * t) / uBox.z).r * 318.75;
          lit = min(lit, 1. - smoothstep(-.5, .5, roof - mix(vLamp.y, y, t)));
        }
        gl_FragColor = vec4(0., vTint.rgb * (1. - d) * (1. - d) * lit);
      }`,
  }));
  pools.frustumCulled = false;
  const glows = new THREE.Mesh(new THREE.BufferGeometry(), MAT_HALO);
  glows.renderOrder = 5;
  glows.visible = glows.matrixAutoUpdate = false;
  scene.add(glows);
  // Lamps of the streets around the player. malta/atlas.js draws the next map while the lamps of the old one still burn:
  // those that it plans wait in `coming`.
  let street = new Set(), coming = [];
  const planLamps = () => { coming = []; };
  function streetLamp(x, y, z, look) {
    coming.push({ x, y, z, look });
  }
  // Will a lamp stand within r metres? Pools of light need dark between them.
  function lampNear(x, z, r) {
    const near = o => Math.hypot(o.x - x, o.z - z) < r;
    let found = coming.some(near);
    cellsOver(x, z, r, c => { found ||= c.lamps.some(o => o.halo && !street.has(o) && near(o)); });
    return found;
  }
  function switchLamps() {
    const cells = new Set();
    for (const o of street) cellsOver(o.x, o.z, o.r, c => cells.add(c));
    for (const c of cells) c.lamps = c.lamps.filter(o => !street.has(o));
    street = new Set(coming.map(({ x, y, z, look }) => W3D.streetLamp(x, y, z, look)));
    coming = [];
  }
  function gatherLamps(x, z, reach) {
    const near = new Set();
    cellsOver(x, z, reach, c => { for (const o of c.lamps) if (o.halo) near.add(o); });
    const at = [], tint = [], shine = [];
    for (const { x: a, y, z: b, r, c, halo, twin } of near) {
      at.push(a - x + reach, y, b - z + reach);
      tint.push(c[0] / 255, c[1] / 255, c[2] / 255, r);
      if (!twin) shine.push([a - x, y, b - z, halo, c, .55, 1]);
      else for (const s of [-1, 1]) shine.push([a - x + s * twin[0], y + twin[1], b - z + s * twin[2], halo * .7, c, .55, 1]);
    }
    pools.geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    pools.geometry.setAttribute("tint", new THREE.Float32BufferAttribute(tint, 4));
    glows.geometry.dispose();
    glows.geometry = haloShape(shine);
    glows.position.set(x, 0, z);
    glows.updateMatrix();
    glows.updateMatrixWorld();
  }

  function survey(x, z, reach) {
    if (CELLS !== reach / 2) size(reach / 2);
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const k = 4 * (j * CELLS + i);
      floors[k] = half(groundH(x + 4 * i - reach + 2, z + 4 * j - reach + 2));
      floors[k + 3] = half(1);
    }
    floor.needsUpdate = stale = true;
    pools.geometry.dispose();
    gatherLamps(x, z, reach);
  }
  function draw() {
    const here = U.uBox.value.x > 8000 && U.uRoofs.value;
    U.uDaylight.value = here && PICTURE.daylight ? 1 : 0;
    glows.visible = !!here && U.uNight.value > .02;
    if (!here || !(stale || lastSun.distanceToSquared(U.uSun.value) > 2e-4)) return;
    if (!open) {
      const make = (n, mips) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
      const n = Math.round(CELLS * (LOW ? 2.56 : 5.12)); open = make(n, false); warm = make(n >> 1, true);
    }
    const back = gl.getRenderTarget();
    U.uOpenSky.value = U.uBounce.value = null;
    for (const [material, target] of stale ? [[openPass, open], [warmPass, warm]] : [[warmPass, warm]]) {
      plane.material = material; gl.setRenderTarget(target); gl.render(plane, flat);
    }
    pools.material.uniforms.side.value = warm.width;
    gl.autoClear = false; gl.render(pools, flat); gl.autoClear = true;
    gl.setRenderTarget(back);
    U.uOpenSky.value = open.texture; U.uBounce.value = warm.texture;
    lastSun.copy(U.uSun.value); stale = false;
  }

  const lib = `
    uniform sampler2D uOpenSky, uBounce, uFloor, uRoofs; uniform float uDaylight, uNight; uniform vec4 uBox; uniform vec3 uSun;
    vec3 dayEye() { return -viewMatrix[3].xyz * mat3(viewMatrix); }
    // x: open sky, y: sunlight sent back by the street, z: sun where the shadow maps end (beyond is 1 there)
    vec3 daylightAt(vec3 p, vec3 n, float beyond) {
      vec2 st = (p.xz - uBox.xy) / uBox.z, rim = min(st, 1. - st); float inside = uDaylight * smoothstep(0., .04, min(rim.x, rim.y));
      if (inside < .001) return vec3(1., 0., 1.);
      vec2 out_ = st + n.xz * (1. - abs(n.y)) * 1.5 / uBox.z;
      float roof = texture2D(uRoofs, st).r * 318.75, h = max(0., p.y - texture2D(uFloor, out_).r);
      vec4 o = texture2D(uOpenSky, out_);
      float sky = h < 5. ? mix(o.x, o.y, clamp((h - .5) / 4.5, 0., 1.)) : h < 12. ? mix(o.y, o.z, (h - 5.) / 7.) : mix(o.z, o.w, clamp((h - 12.) / 12., 0., 1.));
      sky = mix(clamp(sky * 1.9, 0., 1.), sky, smoothstep(.3, .8, n.y));
      sky = mix(sky, 1., max(smoothstep(.4, .8, n.y) * smoothstep(2.2, .6, abs(roof - p.y)), smoothstep(24., 44., h)));
      #if __VERSION__ >= 300
        float back = textureLod(uBounce, out_, 3.4).r;
      #else
        float back = texture2D(uBounce, out_).r;
      #endif
      // The temple shelters are translucent: the whole fabric glows overhead.
      float tent = max(max(1. - smoothstep(27., 33., distance(p.xz, vec2(36343., 30229.))), 1. - smoothstep(37., 44., distance(p.xz, vec2(35825., 30338.)))), 1. - smoothstep(38., 46., distance(p.xz, vec2(42652., 25621.))));
      sky = max(sky, tent * .74); back = max(back, tent * (.95 + .5 * n.y));
      back *= (1. - .82 * smoothstep(.1, .9, n.y)) * exp(-h * .055);
      float sun = 1.;
      if (beyond > 0. && uNight < .9 && dot(n, uSun) > 0.) {
        vec3 from = p + n * .9;
        for (int k = 1; k <= ${LOW ? 7 : 12}; k++) {
          float t = float(k), rise = ${LOW ? "t * t * .62 + t * .4" : "t * t * .2 + t * .45"};
          sun = min(sun, 1. - smoothstep(.1, 1.5, texture2D(uRoofs, (from.xz + uSun.xz * rise / max(.2, uSun.y) - uBox.xy) / uBox.z).r * 318.75 - from.y - rise));
        }
      }
      return mix(vec3(1., 0., 1.), vec3(max(sky, .06), back, mix(1., sun, beyond)), inside);
    }
  `;
  const lampLib = `
    // Street lamps light the ground and the lower walls. Upper floors only get what the street sends back, roofs next to nothing.
    vec3 lampsAt(vec3 p, vec3 n) {
      if (uNight * uDaylight < .02) return vec3(0.);
      vec2 st = (p.xz + n.xz * (1. - abs(n.y)) * 1.2 - uBox.xy) / uBox.z, rim = min(st, 1. - st);
      float h = p.y - texture2D(uFloor, st).r, up = max(0., n.y), roof = smoothstep(.4, .8, n.y) * smoothstep(2.2, 3.6, h);
      #if __VERSION__ >= 300
        vec3 pool = textureLod(uBounce, st, 0.).gba, around = textureLod(uBounce, st, 3.4).gba;
      #else
        vec3 pool = texture2D(uBounce, st).gba, around = pool * .3;
      #endif
      pool *= (.55 + .45 * up - .4 * max(0., -n.y)) * (1. - smoothstep(3.5, 9., h));
      return (pool + around * 1.7 * exp(-max(0., h) * .07)) * (1. - .93 * roof) * uNight * smoothstep(0., .04, min(rim.x, rim.y));
    }
  `;
  // Applies to any lit material. The first directional light is the sun, the second a sky fill.
  function light(s) {
    Object.assign(s.uniforms, U);
    const has = name => new RegExp("uniform[^;]*\\b" + name + "\\b").test(s.fragmentShader);
    const own = (lib + lampLib + "uniform vec4 uWeather; varying float vCloud;\n").replace(/uniform (\w+) ([^;]+);/g, (_, type, names) => {
      const rest = names.split(",").map(n => n.trim()).filter(n => !has(n));
      return rest.length ? `uniform ${type} ${rest.join(", ")};` : "";
    });
    // Clouds are large and soft: their shadow is worked out at the corners of the triangles.
    s.vertexShader = "varying float vCloud;\n" + landscape.clouds + "\n" + s.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 below = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        below = instanceMatrix * below;
      #endif
      vCloud = cloudShade((modelMatrix * below).xz);`);
    s.fragmentShader = s.fragmentShader.replace("void main() {", own + "\nvoid main() {")
      .replace("#include <lights_fragment_begin>", `
        float unmapped = 1.;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
          vec2 mapped = abs(vDirectionalShadowCoord[1].xy - .5);
          if (receiveShadow && directionalLightShadows[1].shadowRadius > 0.) unmapped = smoothstep(.45, .5, max(mapped.x, mapped.y));
        #endif
        vec3 dayN = inverseTransformDirection(normal, viewMatrix), day = daylightAt(dayEye() - vViewPosition * mat3(viewMatrix), dayN, unmapped);
        ` + THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, geometry, directLight );", `getDirectionalLightInfo( directionalLight, geometry, directLight );
        #if UNROLLED_LOOP_INDEX == 0
          directLight.color *= day.z * vCloud;
        #else
          directLight.color *= day.x;
        #endif`))
      .replace("#include <lights_fragment_maps>", `
        #include <lights_fragment_maps>
        irradiance *= mix(1., day.x, .94);
        #if NUM_DIR_LIGHTS > 0
          // Narrow streets see less sky and more wall: the sunlit upper floors light them.
          irradiance += vCloud * directionalLights[0].color * vec3(.3, .247, .185) * (day.y + .3 * (1. - day.x)) * max(.2, uSun.y) * (1. - uNight);
        #endif
        irradiance += lampsAt(dayEye() - vViewPosition * mat3(viewMatrix), dayN) * 1.35 * PI;`);
  }
  return { survey, draw, light, shadowless, lampLib, streetLamp, planLamps, switchLamps, lampNear };
})();
