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
    lightDir: { value: new THREE.Vector3() }, sunDepth: { value: null }, shafts: { value: 0 },
    air: { value: null }, sunTint: U.uSunCol, airSize: { value: new THREE.Vector2() },
    reprojection: { value: new THREE.Matrix4() }, shutter: { value: 0 },
    clip: { value: new THREE.Vector2(cam.near, cam.far) },
  };
  function pass(fragmentShader) {
    const material = new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 at; uniform vec2 pixel; uniform sampler2D frame;\n' + fragmentShader,
    });
    return new THREE.Mesh(plane, material);
  }

  // Select highlights before filtering. The mip chain spreads them over several radii.
  const highlights = pass(`
    vec3 pick(vec2 offset) {
      vec3 c = texture2D(frame, at + pixel * offset).rgb;
      float peak = max(c.r, max(c.g, c.b));
      return c * smoothstep(.83, 1., peak) * smoothstep(.38, .8, dot(c, vec3(.3, .5, .2)));
    }
    void main() {
      gl_FragColor = vec4(.25 * (pick(vec2(-1.)) + pick(vec2(1.)) +
        pick(vec2(-1., 1.)) + pick(vec2(1., -1.))), 1.);
    }`);
  const airPass = pass(islandOptics.atmosphere);
  const finish = pass(`
    #include <packing>
    uniform sampler2D air;
    uniform vec2 airSize;
    uniform float shutter;
    uniform vec3 sunTint;
    uniform mat4 reprojection;
    vec2 lighting(float metres) {
      vec2 base = floor(at * airSize - .5) + .5;
      vec3 total = vec3(0.);
      for (int i = 0; i < 4; ++i) {
        vec2 q = base + vec2(mod(float(i), 2.), floor(float(i) * .5));
        vec4 tap = texture2D(air, q / airSize);
        float delta = abs(unpackRGToDepth(tap.ba) * 64. - min(64., metres));
        vec2 w = 1. - abs(at * airSize - q);
        float weight = w.x * w.y / (1. + 180. * delta * delta);
        total += vec3(tap.rg, 1.) * weight;
      }
      return mix(vec2(1., 0.), total.xy / max(.0001, total.z), smoothstep(.002, .06, total.z));
    }
    uniform sampler2D bright, depth;
    uniform float night, focus;
    uniform vec2 clip;
    void main() {
      float z = texture2D(depth, at).r;
      float metres = clip.x * clip.y / (clip.y - z * (clip.y - clip.x));
      // Keep Emma, nearby interactions and signs in focus even when the camera moves.
      float blur = smoothstep(focus + 22., focus + 70., metres);
      vec2 d = pixel * (.33 + blur * .58);
      vec3 c = texture2D(frame, at).rgb;
      vec3 surround = texture2D(frame, at + d).rgb + texture2D(frame, at - d).rgb
        + texture2D(frame, at + vec2(d.x, -d.y)).rgb + texture2D(frame, at + vec2(-d.x, d.y)).rgb;
      c = mix(c, surround * .25, .29 + blur * .39);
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
          float keep = step(z - .002, texture2D(depth, uv).r);
          trail += mix(c, texture2D(frame, uv).rgb, keep);
        }
        c = mix(c, trail * .25, .38 * smoothstep(.45, 3., len));
      }
      vec2 lightingAt = lighting(metres);
      c = c * lightingAt.x + (1. - c) * sunTint * lightingAt.y;
      vec3 glow = mix(texture2D(bright, at, 1.).rgb, texture2D(bright, at, 3.).rgb, .55);
      c += glow * (1. - c) * mix(.078, .28, night);
      float luma = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(luma), c, .86 + .045 * night);
      c += .13 * c * (1. - c) * (2. * c - 1.);
      vec2 lens = at - .5;
      c *= 1. - .19 * dot(lens, lens);
      c += (1. - luma) * vec3(-.012, .004, .024) + luma * (1. - night) * vec3(.012, .004, -.012);
      gl_FragColor = vec4(c, 1.);
    }`);

  let picture, bloom, air, lastFrame = 0;
  const prev = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  ON.put.push(() => { lastFrame = 0; });
  function resize() {
    const { width: w, height: h } = canvas;
    lastFrame = 0;
    if (level > 1 || (LOW && level !== 0) || !gl.capabilities.isWebGL2 || !w || !h) {
      picture?.dispose();
      bloom?.dispose();
      air?.dispose();
      air = uniforms.air.value = null;
      islandOptics.resize(0, 0);
      picture = bloom = uniforms.frame.value = uniforms.depth.value = uniforms.bright.value = null;
      return;
    }
    const bw = Math.ceil(w / 4), bh = Math.ceil(h / 4);
    if (!picture) {
      picture = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h) });
      bloom = new THREE.WebGLRenderTarget(bw, bh, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      air = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      uniforms.air.value = air.texture;
      uniforms.frame.value = picture.texture;
      uniforms.depth.value = picture.depthTexture;
      uniforms.bright.value = bloom.texture;
    }
    picture.setSize(w, h);
    bloom.setSize(bw, bh);
    const scale = LOW || level ? 3 : 2;
    air.setSize(Math.ceil(w / scale), Math.ceil(h / scale));
    uniforms.airSize.value.set(air.width, air.height);
    islandOptics.resize(w, h);
    uniforms.pixel.value.set(1 / w, 1 / h);
  }

  // Only cull for the primary camera. Hidden geometry may still be in the mirror.
  function primary() {
    islandVisibility.cull(cam);
    try { gl.render(scene, cam); } finally { islandVisibility.restore(); }
  }
  gl.info.autoReset = false;
  function draw() {
    gl.info.reset();
    U.uDetail.value = level <= 2 ? 1 : 0;
    const p = RIG.position;
    U.uWake.value.set(p.x, p.z, !calm && p.y < .2 ? smooth(0, 4, speed) : 0);
    bits.visible = !calm && !room && RIG.position.x<8000;
    bits.geometry.setDrawRange(0, Math.ceil(bits.geometry.attributes.position.count / (1 + level * .5)));
    U.uShadowReach.value = LEVELS[level].map ? LEVELS[level].half : 0;
    if (!picture) return primary();
    cam.updateMatrixWorld();
    islandOptics.reflectScene();
    uniforms.clip.value.set(cam.near,cam.far); uniforms.focus.value = calm ? cam.far : view.now;
    gl.setRenderTarget(picture);
    primary();
    const now = performance.now(), elapsed = now - lastFrame;
    inverse.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    uniforms.reprojection.value.multiplyMatrices(prev, inverse);
    uniforms.shutter.value = !calm && lastFrame && elapsed < 85 ? Math.min(.62, 8 / Math.max(1, elapsed)) : 0;
    prev.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    lastFrame = now;
    uniforms.lightDir.value.copy(U.uSun.value).transformDirection(cam.matrixWorldInverse);
    uniforms.viewToLight.value.multiplyMatrices(key.shadow.matrix, cam.matrixWorld);
    uniforms.sunDepth.value = key.shadow.map?.texture || null;
    uniforms.shafts.value = key.shadow.map && !LOW ? 1 - U.uNight.value : 0;
    gl.setRenderTarget(air);
    gl.render(airPass, screen);
    gl.setRenderTarget(bloom);
    gl.render(highlights, screen);
    gl.setRenderTarget(null);
    gl.render(finish, screen);
  }
  return { resize, draw };
})();
