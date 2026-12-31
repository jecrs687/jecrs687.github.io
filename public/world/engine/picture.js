// Display effects for the island. The film and the React app have separate renderers.
"use strict";
const islandLight = (() => {
  // A small floating-point panorama with a peach horizon, a blue sky and a warm sun.
  // Prefilter once so the character's cloth, hair and glasses sample different lobes.
  let probe;
  function lightProbe() {
    if (!gl.capabilities.isWebGL2 || !gl.extensions.has("EXT_color_buffer_float") || LOW) return;
    const w = 256, h = w / 2, pixels = new Uint16Array(w * h * 4);
    const sun = new THREE.Vector3(...PLACES[0].env.sun).normalize();
    const dir = new THREE.Vector3(), tint = new THREE.Color();
    const sand = new THREE.Color("#8d7063"), horizon = new THREE.Color("#ffd5ae"), blue = new THREE.Color("#91baf8");
    for (let y = 0; y < h; y++) {
      const lat = ((y + .5) / h - .5) * Math.PI;
      for (let x = 0; x < w; x++) {
        const lon = ((x + .5) / w - .5) * TAU;
        dir.set(Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat));
        tint.copy(horizon).lerp(dir.y < 0 ? sand : blue, smooth(0, .5, Math.abs(dir.y)));
        const glint = 14 * Math.pow(Math.max(0, dir.dot(sun)), 220);
        const i = (y * w + x) * 4;
        pixels[i] = THREE.DataUtils.toHalfFloat(tint.r + glint);
        pixels[i + 1] = THREE.DataUtils.toHalfFloat(tint.g + glint * .8);
        pixels[i + 2] = THREE.DataUtils.toHalfFloat(tint.b + glint * .6);
        pixels[i + 3] = THREE.DataUtils.toHalfFloat(1);
      }
    }
    const image = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    image.mapping = THREE.EquirectangularReflectionMapping;
    image.needsUpdate = true;
    const pmrem = new THREE.PMREMGenerator(gl);
    probe = pmrem.fromEquirectangular(image);
    scene.environment = probe.texture;
    pmrem.dispose();
    image.dispose();
  }

  // Each 4x4 patch of grit has two opposing slopes (RG) and a roughness range (B).
  // Generate BC1 blocks directly on S3TC hardware, with plain texels elsewhere.
  function grit() {
    const size = 128, random = mulberry32(247), compressed = gl.extensions.has("WEBGL_compressed_texture_s3tc");
    const data = new Uint8Array(size * size * (compressed ? .5 : 4));
    const rgb565 = (r, g, b) => (r >> 3) << 11 | (g >> 2) << 5 | (b >> 3);
    let k = 0;
    for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4) {
      const a = (random() - .5) * Math.PI, dx = 10 + 102 * Math.cos(a), dz = 112 * Math.sin(a);
      if (compressed) {
        for (const sign of [1, -1]) {
          const end = rgb565(128 + sign * dx, 128 + sign * dz, 128 + sign * 96);
          data[k++] = end & 255;
          data[k++] = end >> 8;
        }
        for (let row = 0; row < 4; row++) data[k++] = random() * 256;
      } else {
        for (let j = 0; j < 16; j++) {
          const f = random() * 2 - 1, i = ((y + (j >> 2)) * size + x + j % 4) * 4;
          data.set([128 + f * dx, 128 + f * dz, 128 + f * 96, 255], i);
        }
      }
    }
    const tex = compressed
      ? new THREE.CompressedTexture([{ data, width: size, height: size }], size, size, THREE.RGB_S3TC_DXT1_Format)
      : new THREE.DataTexture(data, size, size);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // The island's custom sky, water, signs and particles already write display colours.
  // r149 otherwise encodes built-in materials only when drawing straight to the canvas.
  THREE.ShaderChunk.encodings_fragment = "gl_FragColor = LinearTosRGB(gl_FragColor);";
  // AgX (Troy Sobotka), fitted by Benjamin Wrensch. Bright colours roll off to
  // white as they do on film. The best levels keep real brightness until the
  // last pass (a negative exposure says so); the others apply the curve here.
  const film = `
    vec3 filmCurve(vec3 v) {
      v = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * v;
      v = clamp((log2(max(v, 1e-6)) + 12.47393) / 16.5, 0., 1.);
      vec3 a = v * v, b = a * a;
      v = 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232;
      float l = dot(v, vec3(.2126, .7152, .0722));
      v = pow(max(v, 0.), vec3(FILM_CONTRAST)); l = pow(max(l, 0.), FILM_CONTRAST); v = l + (v - l) * FILM_COLOUR;
      v = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * v;
      return clamp(pow(max(v, 0.), vec3(2.2)), 0., 1.);
    }`.replaceAll("FILM_CONTRAST", "1.66").replaceAll("FILM_COLOUR", "1.14");
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment
    .replace("vec3 CustomToneMapping( vec3 color ) { return color; }", film + `
    vec3 CustomToneMapping(vec3 color) { return toneMappingExposure < 0. ? color * -toneMappingExposure : filmCurve(color * toneMappingExposure * 2.1); }`);
  gl.toneMapping = THREE.CustomToneMapping;
  U.uGrain = { value: grit() };
  lightProbe();
  canvas.addEventListener("webglcontextrestored", () => {
    probe?.dispose();
    scene.environment = null;
    lightProbe();
  });

  const screen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new THREE.PlaneGeometry(2, 2);
  const uniforms = {
    frame: { value: null }, depth: { value: null }, bright: { value: null },
    pixel: { value: new THREE.Vector2() }, focus: { value: 0 }, night: U.uNight,
    invProj: { value: cam.projectionMatrixInverse }, viewToLight: { value: new THREE.Matrix4() },
    lightDir: { value: new THREE.Vector3() }, sunDepth: { value: null }, shafts: { value: 0 }, corners: { value: 1 },
    air: { value: null }, sunTint: U.uSunCol, airSize: { value: new THREE.Vector2() },
    reprojection: { value: new THREE.Matrix4() }, shutter: { value: 0 },
    clip: { value: new THREE.Vector2(cam.near, cam.far) },
    seen: { value: null }, rate: { value: .03 }, aim: { value: new THREE.Vector2(.25, 1.9) }, tick: { value: 0 }, along: { value: new THREE.Vector2() }, airIn: { value: null },
    gleam: { value: null }, gleams: { value: 0 }, proj: { value: cam.projectionMatrix }, zenith: { value: new THREE.Vector3() },
  };
  function pass(fragmentShader) {
    const material = new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 at; uniform vec2 pixel; uniform sampler2D frame;\n' + fragmentShader,
    });
    return new THREE.Mesh(plane, material);
  }

  // Blur down and back up again, so light spreads the way it does in a lens.
  const lin = "vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }\n";
  const highlights = pass(lin + `
    vec3 pick(vec2 offset) { return min(lin(texture2D(frame, at + pixel * offset).rgb), vec3(14.)); }
    void main() {
      gl_FragColor = vec4(.25 * (pick(vec2(-1.)) + pick(vec2(1.)) + pick(vec2(-1., 1.)) + pick(vec2(1., -1.))), 1.);
    }`);
  // The eye adapts: an average of the picture, weighted to its middle.
  const adapt = pass(`
    uniform sampler2D bright, seen; uniform float rate;
    void main() {
      float s = 0., w = 0.;
      for (int i = 0; i < 25; i++) {
        vec2 q = vec2(mod(float(i), 5.), floor(float(i) / 5.)) / 5. + .1; float k = 1.25 - length(q - .5);
        s += k * log(max(.004, dot(texture2D(bright, q, 5.).rgb, vec3(.2126, .7152, .0722)))); w += k;
      }
      float now = exp(s / w), old = texture2D(seen, vec2(.5)).r;
      gl_FragColor = vec4(old > 0. ? mix(old, now, rate) : now);
    }`);
  const soften = pass(`
    uniform vec2 along; uniform sampler2D airIn;
    void main() {
      vec4 c = texture2D(airIn, at); vec3 s = vec3(c.rg, 1.);
      // Follow the slope of the surface: distant ground is not an edge.
      float ahead = texture2D(airIn, at + along).b - c.b, behind = c.b - texture2D(airIn, at - along).b, lean = abs(ahead) < abs(behind) ? ahead : behind;
      for (int i = -3; i <= 3; i++) {
        if (i == 0) continue;
        vec4 q = texture2D(airIn, at + along * float(i));
        s += vec3(q.rg, 1.) * exp(-float(i * i) * .12) * max(0., 1. - abs(q.b - c.b - lean * float(i)) / (.002 + c.b * .02));
      }
      gl_FragColor = vec4(s.xy / s.z, c.b, 1.);
    }`);
  const airPass = pass(islandOptics.atmosphere);
  const gleamPass = pass(islandOptics.gleam);
  const finish = pass(film + lin + `
    uniform sampler2D air, bright, depth, seen, gleam;
    uniform float gleams, shutter, night, focus, tick;
    uniform vec2 aim;
    uniform vec3 sunTint;
    uniform vec2 clip;
    uniform mat4 reprojection;
    vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float speck(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      float z = texture2D(depth, at).r;
      float metres = clip.x * clip.y / (clip.y - z * (clip.y - clip.x));
      vec3 c = texture2D(frame, at).rgb;
      // Sharpen against the four neighbours, less where they already differ. Far away, where railings are thinner than a
      // pixel, it would only make them flicker.
      vec3 n = texture2D(frame, at + vec2(0., pixel.y)).rgb, s = texture2D(frame, at - vec2(0., pixel.y)).rgb;
      vec3 e = texture2D(frame, at + vec2(pixel.x, 0.)).rgb, w = texture2D(frame, at - vec2(pixel.x, 0.)).rgb;
      vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
      vec3 k = sqrt(clamp(min(lo, 2. - min(hi, 2.)) / max(hi, 1e-3), 0., 1.)) * -.105 * (1. - smoothstep(25., 60., metres));
      vec3 sharp = clamp((c + (n + s + e + w) * k) / (1. + 4. * k), lo, hi);
      // Reproject static scenery through the previous camera. Limit exposure and
      // reject samples on the foreground side of a depth discontinuity.
      if (shutter > 0. && metres > focus + .35) {
        vec4 prev = reprojection * vec4(at * 2. - 1., z * 2. - 1., 1.);
        vec2 velocity = (prev.xy / max(.01, prev.w) * .5 + .5 - at) * shutter;
        float len = length(velocity / pixel);
        velocity *= min(1., 5. / max(.01, len));
        vec3 trail = vec3(0.);
        for (int i = 0; i < 4; i++) {
          vec2 uv = at + velocity * (.25 * float(i + 1));
          trail += mix(c, texture2D(frame, uv).rgb, step(z - .002, texture2D(depth, uv).r));
        }
        sharp = mix(sharp, trail * .25, .38 * smoothstep(.45, 3., len));
      }
      // How much of this pixel is open sky. Along an edge it is part sky and part land or sea, as its colour tells.
      float open = step(.99999, z);
      vec2 up = vec2(0., pixel.y);
      if (z > .9999 && texture2D(depth, at + up).r > .99999 && texture2D(depth, at - up).r <= .99999)
        open = clamp(dot(c - s, n - s) / max(dot(n - s, n - s), 1e-5), 0., 1.);
      c = lin(sharp);
      vec2 shade = texture2D(air, at).rg;
      float luma = dot(c, vec3(.2126, .7152, .0722));
      c *= mix(min(shade.x, 1.), 1., clamp(luma * .5, 0., .6) + .4 * step(.99999, z));
      c += sunTint * sunTint * shade.y * .1 * (1. - night);
      if (gleams > 0.) {
        // Joints and dull stones swallow the light, polished ones return it.
        vec2 r = pixel * 2.5;
        vec3 lying = texture2D(gleam, at + r).rgb + texture2D(gleam, at - r).rgb;
        r.y = -r.y;
        lying += texture2D(gleam, at + r).rgb + texture2D(gleam, at - r).rgb;
        c += lying * gleams * clamp(.55 + 12. * luma, .55, 1.6);
      }
      // A polariser: the open sky keeps its blue, clouds stay white.
      if (open > 0.) c *= mix(vec3(1.), mix(vec3(1.62, 1.6, 1.68), vec3(.92, 1.24, 1.72),
        clamp((c.b - c.r) / max(c.b, .01) * 1.3, 0., 1.) * (1. - night) + night * .5), open);
      vec3 glow = vec3(0.);
      glow += texture2D(bright, at, 1.).rgb * .3 + texture2D(bright, at, 3.).rgb * .3 + texture2D(bright, at, 4.5).rgb * .24 + texture2D(bright, at, 6.).rgb * .16;
      c = mix(c, glow, mix(.035, .13, night));
      float eye = texture2D(seen, vec2(.5)).r;
      c *= clamp(pow(aim.x / max(eye, .004), .62), .55, aim.y) * 2.1;
      // The eye sees little colour in the dark. Without this a dark sky or a blue car turns into pure blue.
      luma = dot(c, vec3(.2126, .7152, .0722));
      c = mix(c, luma * vec3(.9, 1., 1.3), night * .6 * (1. - smoothstep(.03, .1, luma)));
      vec2 lens = at - .5;
      c *= 1. - .5 * dot(lens, lens);
      c = enc(filmCurve(c));
      luma = dot(c, vec3(.3, .6, .1));
      c += (1. - luma) * (1. - luma) * vec3(-.004, .001, .012) + luma * luma * (1. - night) * vec3(.01, .004, -.01);
      c += (speck(gl_FragCoord.xy + mod(tick, 61.) * 5.588) - .5) * .014 * (1.2 - luma);
      gl_FragColor = vec4(c, 1.);
    }`);

  let picture, bloom, air, haze, eyes, wet, lastFrame = 0, fresh = true;
  const prev = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  ON.put.push(() => { lastFrame = 0; fresh = true; });
  function resize() {
    const { width: w, height: h } = canvas;
    lastFrame = 0;
    if (!PICTURE.film || !gl.capabilities.isWebGL2 || !w || !h) {
      picture?.dispose();
      bloom?.dispose();
      air?.dispose();
      haze?.dispose();
      wet?.dispose();
      wet = uniforms.gleam.value = null;
      eyes?.forEach(t => t.dispose());
      air = uniforms.air.value = null;
      islandOptics.resize(0, 0);
      picture = bloom = uniforms.frame.value = uniforms.depth.value = uniforms.bright.value = null;
      return;
    }
    const bw = Math.ceil(w / 4), bh = Math.ceil(h / 4);
    if (!picture) {
      const real = gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float");
      const type = real ? THREE.HalfFloatType : THREE.UnsignedByteType, linear = { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      picture = new THREE.WebGLRenderTarget(w, h, { type, samples: LOW || gl.getPixelRatio() > 1.2 ? 2 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
      bloom = new THREE.WebGLRenderTarget(bw, bh, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      air = new THREE.WebGLRenderTarget(1, 1, linear);
      haze = new THREE.WebGLRenderTarget(1, 1, linear);
      eyes = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
      fresh = true;
      uniforms.air.value = air.texture;
      uniforms.frame.value = picture.texture;
      uniforms.depth.value = picture.depthTexture;
      uniforms.bright.value = bloom.texture;
    }
    picture.setSize(w, h);
    bloom.setSize(bw, bh);
    const scale = PICTURE.air;
    air.setSize(Math.ceil(w / scale), Math.ceil(h / scale));
    haze.setSize(air.width, air.height);
    uniforms.airSize.value.set(air.width, air.height);
    islandOptics.resize(PICTURE.mirror ? w : 0, PICTURE.mirror ? h : 0);
    uniforms.pixel.value.set(1 / w, 1 / h);
  }

  // Stone that a million soles have polished: the setts of Paceville, the flagstones of Valletta and of Mdina.
  const POLISHED = [[40600, 19560, 260], [42830, 22330, 560], [32830, 23730, 260]];
  const polished = p => POLISHED.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r);
  // Light lying on that paving at night, on computers that also have the mirror. Asphalt and rough stone are dry and dull.
  function streaks(run) {
    const night = U.uNight.value;
    uniforms.gleams.value = PICTURE.mirror && !LOW && !room && night > .45 && polished(RIG.position) ? .36 * (night - .45) : 0;
    if (!uniforms.gleams.value) return;
    // Linear filtering is the default of a render target.
    wet ??= new THREE.WebGLRenderTarget(1, 1, { type: picture.texture.type, depthBuffer: false });
    wet.setSize(air.width, air.height);
    uniforms.zenith.value.setFromMatrixColumn(cam.matrixWorldInverse, 1);
    uniforms.gleam.value = null;
    run(gleamPass, wet);
    uniforms.gleam.value = wet.texture;
  }

  // Haze ends in the colour of the sky above the horizon, as the last pass shows it (its polariser). Otherwise a band lies
  // between the far sea and the sky. It is mixed in after the colours are coded for the screen.
  const lightened = (v, grey, blue, t) => (v * lerp(grey, blue, t)) ** (1 / 2.2);
  function matchHaze(night) {
    const from = sky.material.uniforms.haze.value, to = scene.fog.color.copy(from);
    if (picture) {
      const r = from.r ** 2.2, g = from.g ** 2.2, b = from.b ** 2.2;
      const blue = clamp(((b - r) / Math.max(b, .01)) * 1.3, 0, 1) * (1 - night) + night * .5;
      to.setRGB(lightened(r, 1.62, .92, blue), lightened(g, 1.6, 1.24, blue), lightened(b, 1.68, 1.72, blue));
    }
    MAT_SIGN.uniforms.fogColor.value.copy(to);
  }

  // Only cull for the primary camera. Hidden geometry may still be in the mirror.
  function primary() {
    islandVisibility.cull(cam);
    try { gl.render(scene, cam); } finally { islandVisibility.restore(); }
  }
  gl.info.autoReset = false;
  function draw() {
    gl.info.reset();
    U.uDetail.value = PICTURE.detail ? 1 : 0;
    const p = RIG.position;
    U.uWake.value.set(p.x, p.z, !calm && p.y < .2 ? smooth(0, 4, speed) : 0);
    bits.visible = !calm && !room && RIG.position.x<8000;
    bits.geometry.setDrawRange(0, Math.ceil(bits.geometry.attributes.position.count / (1 + PICTURE.dust * .5)));
    U.uShadowReach.value = PICTURE.map ? WIDE : 0;
    islandDaylight.draw();
    if (U.uAir.value.x > 0) matchHaze(U.uNight.value);
    if (!picture) {
      // Without an eye that adapts, Maltese stone gets its exposure here.
      const plain = gl.toneMappingExposure;
      if (U.uAir.value.x > 0) gl.toneMappingExposure *= lerp(.9, 1, U.uNight.value);
      primary();
      gl.toneMappingExposure = plain;
      return;
    }
    const exposure = gl.toneMappingExposure;
    gl.toneMappingExposure = -exposure;
    cam.updateMatrixWorld();
    islandOptics.reflectScene();
    const dark = U.uNight.value, inMalta = U.uAir.value.x > 0;
    // How bright a street is shown, and how far the eye opens for it. Maltese stone is pale by day and must not burn out,
    // and its nights stay dark.
    uniforms.aim.value.set(lerp(inMalta ? .4 : .25, .085, dark), inMalta ? lerp(1.18, 2.4, dark) : 1.9);
    uniforms.clip.value.set(cam.near,cam.far); uniforms.focus.value = calm ? cam.far : view.now;
    gl.setRenderTarget(picture);
    primary();
    const now = performance.now(), elapsed = now - lastFrame;
    inverse.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    uniforms.reprojection.value.multiplyMatrices(prev, inverse);
    uniforms.shutter.value = PICTURE.blur && !calm && lastFrame && elapsed < 85 ? Math.min(.62, 8 / Math.max(1, elapsed)) : 0;
    prev.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    lastFrame = now;
    uniforms.lightDir.value.copy(U.uSun.value).transformDirection(cam.matrixWorldInverse);
    uniforms.viewToLight.value.multiplyMatrices(key.shadow.matrix, cam.matrixWorld);
    uniforms.sunDepth.value = key.shadow.map?.texture || null;
    uniforms.shafts.value = key.shadow.map && PICTURE.map && PICTURE.shafts ? 1 - U.uNight.value : 0;
    uniforms.corners.value = PICTURE.ao ? 1 : 0;
    gl.toneMappingExposure = exposure;
    const run = (mesh, target) => { gl.setRenderTarget(target); gl.render(mesh, screen); };
    run(airPass, air);
    uniforms.airIn.value = air.texture; uniforms.along.value.set(1 / air.width, 0); run(soften, haze);
    uniforms.airIn.value = haze.texture; uniforms.along.value.set(0, 1 / air.height); uniforms.air.value = null; run(soften, air);
    uniforms.air.value = air.texture;
    run(highlights, bloom);
    streaks(run);
    uniforms.seen.value = eyes[0].texture; uniforms.rate.value = fresh ? 1 : Math.min(1, elapsed * .0016); fresh = false;
    run(adapt, eyes[1]); eyes.reverse();
    uniforms.seen.value = eyes[0].texture; uniforms.tick.value++;
    run(finish, null);
  }
  return { resize, draw };
})();
