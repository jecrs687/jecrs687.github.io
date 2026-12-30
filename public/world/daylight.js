// Daylight between the buildings of Malta. A height map of the 400 m around the
// player gives every wall and street its share of open sky, the shade of distant
// roofs and the warm light that sunlit stone sends back. Built once per arrival.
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
  const shadowless = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  shadowless.onBeforeCompile = s => { s.vertexShader = "attribute vec4 col;\n" + s.vertexShader.replace("#include <clipping_planes_vertex>", "#include <clipping_planes_vertex>\n  float tag = floor(col.a * 255. + .5); if (tag >= 33. && tag <= 36.) gl_Position = vec4(2., 2., 2., 1.);"); };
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
      gl_FragColor = vec4(lit * step(texture2D(uRoofs, at).r * 318.75, y), 0., 0., 1.);
    }`);

  function survey(x, z, reach) {
    if (CELLS !== reach / 2) size(reach / 2);
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const k = 4 * (j * CELLS + i);
      floors[k] = half(groundH(x + 4 * i - reach + 2, z + 4 * j - reach + 2));
      floors[k + 3] = half(1);
    }
    floor.needsUpdate = stale = true;
  }
  function draw() {
    const here = U.uBox.value.x > 8000 && U.uRoofs.value;
    U.uDaylight.value = here && PICTURE.daylight ? 1 : 0;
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
    gl.setRenderTarget(back);
    U.uOpenSky.value = open.texture; U.uBounce.value = warm.texture;
    lastSun.copy(U.uSun.value); stale = false;
  }

  const lib = `
    uniform sampler2D uOpenSky, uBounce, uFloor, uRoofs; uniform float uDaylight, uShadowReach, uNight; uniform vec4 uBox; uniform vec3 uSun;
    vec3 dayEye() { return -viewMatrix[3].xyz * mat3(viewMatrix); }
    // x: open sky, y: sunlight sent back by the street, z: sun past the reach of the shadow map
    vec3 daylightAt(vec3 p, vec3 n, float away) {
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
      float far = uShadowReach > 0. ? smoothstep(uShadowReach * .7, uShadowReach * .98, away) : 1.;
      if (far > 0. && uNight < .9 && dot(n, uSun) > 0.) {
        vec3 from = p + n * .9;
        for (int k = 1; k <= ${LOW ? 7 : 12}; k++) {
          float t = float(k), rise = ${LOW ? "t * t * .62 + t * .4" : "t * t * .2 + t * .45"};
          sun = min(sun, 1. - smoothstep(.1, 1.5, texture2D(uRoofs, (from.xz + uSun.xz * rise / max(.2, uSun.y) - uBox.xy) / uBox.z).r * 318.75 - from.y - rise));
        }
      }
      return mix(vec3(1., 0., 1.), vec3(max(sky, .06), back, mix(1., sun, far)), inside);
    }
  `;
  // Applies to any lit material. The first directional light is the sun, the second a sky fill.
  function light(s) {
    Object.assign(s.uniforms, U);
    const has = name => new RegExp("uniform[^;]*\\b" + name + "\\b").test(s.fragmentShader);
    const own = lib.replace(/uniform (\w+) ([^;]+);/g, (_, type, names) => {
      const rest = names.split(",").map(n => n.trim()).filter(n => !has(n));
      return rest.length ? `uniform ${type} ${rest.join(", ")};` : "";
    });
    s.fragmentShader = s.fragmentShader.replace("void main() {", own + "\nvoid main() {")
      .replace("#include <lights_fragment_begin>", `
        vec3 dayN = inverseTransformDirection(normal, viewMatrix), day = daylightAt(dayEye() - vViewPosition * mat3(viewMatrix), dayN, length(vViewPosition));
        ` + THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, geometry, directLight );", `getDirectionalLightInfo( directionalLight, geometry, directLight );
        #if UNROLLED_LOOP_INDEX == 0
          directLight.color *= day.z;
        #else
          directLight.color *= day.x;
        #endif`))
      .replace("#include <lights_fragment_maps>", `
        #include <lights_fragment_maps>
        irradiance *= mix(1., day.x, .94);
        #if NUM_DIR_LIGHTS > 0
          // Narrow streets see less sky and more wall: the sunlit upper floors light them.
          irradiance += directionalLights[0].color * vec3(.3, .247, .185) * (day.y + .3 * (1. - day.x)) * max(.2, uSun.y) * (1. - uNight);
        #endif`);
  }
  return { survey, draw, light, shadowless };
})();
