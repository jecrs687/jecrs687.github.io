// Screen-space passes use the depth of the current camera. Reconstruct positions
// from clip space so off-centre cameras and the narrow phone lens also work.
"use strict";
const islandOptics = (() => {
  const mirrorCam = new THREE.PerspectiveCamera(), up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
  U.uMirror = { value: null };
  U.uMirrorOn = { value: 0 };
  U.uPoolMirror = { value: 0 };
  U.uMirrorVP = { value: new THREE.Matrix4() };
  const water = sea.material.uniforms;
  water.uBottom = { value: null };
  water.uPixel = { value: new THREE.Vector2() };
  water.uRefract = { value: 0 };
  water.uMirror = U.uMirror;
  water.uMirrorVP = U.uMirrorVP;
  water.uWaterMirror = { value: 0 };
  water.uLightVP = { value: key.shadow.matrix };
  water.uLightMap = { value: null };
  water.uHasShadow = { value: 0 };
  let mirror, bottom;

  function resize(w, h) {
    U.uPoolMirror.value = U.uMirrorOn.value = water.uWaterMirror.value = water.uRefract.value = 0;
    U.uWaterline.value = -1e4;
    if (!w || !h || LOW) {
      mirror?.dispose();
      bottom?.dispose();
      mirror = bottom = U.uMirror.value = water.uBottom.value = null;
      return;
    }
    // Downsample glossy reflections. The framebuffer copy for water must
    // match the source exactly and is only made near a shoreline.
    mirror ??= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    mirror.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
    if (bottom?.width === w && bottom.height === h) return;
    bottom?.dispose();
    bottom = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    water.uPixel.value.set(1 / w, 1 / h);
    water.uBottom.value = bottom.texture;
  }
  sea.onBeforeRender = renderer => {
    water.uLightMap.value = key.shadow.map?.texture || null;
    water.uHasShadow.value = key.shadow.radius && water.uLightMap.value ? 1 : 0;
    // The picture has several samples per pixel. Resolve what is drawn so far
    // straight into the copy that the water bends.
    const target = renderer.getRenderTarget();
    if (!water.uRefract.value || !target) return;
    const c = renderer.getContext(), from = renderer.properties.get(target);
    let to = renderer.properties.get(bottom).__webglFramebuffer;
    if (!to) { renderer.setRenderTarget(bottom); renderer.setRenderTarget(target); to = renderer.properties.get(bottom).__webglFramebuffer; }
    renderer.state.bindFramebuffer(c.READ_FRAMEBUFFER, from.__webglMultisampledFramebuffer || from.__webglFramebuffer);
    renderer.state.bindFramebuffer(c.DRAW_FRAMEBUFFER, to);
    c.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, c.COLOR_BUFFER_BIT, c.NEAREST);
    renderer.state.bindFramebuffer(c.READ_FRAMEBUFFER, null);
    renderer.state.bindFramebuffer(c.DRAW_FRAMEBUFFER, from.__webglMultisampledFramebuffer || from.__webglFramebuffer);
  };

  // Use at most one reflected view per frame. Give the water priority at
  // the coast, and otherwise use the same target for the wet city streets.
  function reflectScene() {
    const eye = cam.position;
    const shore = bottom ? landDist(eye.x, eye.z) : Infinity;
    // The Maltese shore map stops at 30 m. Further inland nothing is copied.
    water.uRefract.value = shore < (eye.x > 8000 ? 29 : 42) ? 1 : 0;
    U.uWaterline.value = water.uRefract.value ? SEA_Y : -1e4;
    U.uPoolMirror.value = U.uMirrorOn.value = water.uWaterMirror.value = 0;
    const plaza = (eye.x-42316.3)**2+(eye.z-22686.4)**2 < 44**2 && eye.y < 65;
    if (!mirror || room || eye.y > 26 && !plaza) return;
    const coast = shore < 18;
    if (!plaza && !coast && !FLATS.some(f => f.paved >= .5 && !f.r && f.y === 1 && rectDist(eye.x, eye.z, f) < 21)) return;
    const surface = plaza ? 46.622 : coast ? sea.position.y : 1;
    if (eye.y <= surface + .07) return;

    // Reflect the eye, forward direction and up vector across the flat road.
    mirrorCam.position.copy(eye);
    mirrorCam.position.y = 2 * surface - eye.y;
    cam.getWorldDirection(dir);
    dir.y *= -1;
    mirrorCam.up.copy(up).applyQuaternion(cam.quaternion);
    mirrorCam.up.y *= -1;
    mirrorCam.lookAt(dir.add(mirrorCam.position));
    mirrorCam.updateMatrixWorld();
    const proj = mirrorCam.projectionMatrix.copy(cam.projectionMatrix);
    U.uMirrorVP.value.multiplyMatrices(proj, mirrorCam.matrixWorldInverse);

    // Replace the near plane with the surface to clip everything below it.
    plane.set(up, -surface - .008).applyMatrix4(mirrorCam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(cam.projectionMatrixInverse);
    const den = clip.dot(corner);
    if (den < .001) return;
    clip.multiplyScalar(2 / den);
    const p = proj.elements;
    p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w;
    mirrorCam.projectionMatrixInverse.copy(proj).invert();

    const update = gl.shadowMap.needsUpdate, hole = uHole.value.w;
    const showFloor = ground.mesh.visible, showSea = sea.visible;
    ground.mesh.visible = coast && showFloor;
    sea.visible = gl.shadowMap.needsUpdate = false;
    U.uMirror.value = null;
    uHole.value.w = 0;
    try {
      gl.setRenderTarget(mirror);
      gl.render(scene, mirrorCam);
      U.uMirror.value = mirror.texture;
      if (plaza) U.uPoolMirror.value = 1;
      else if (coast) water.uWaterMirror.value = 1;
      else U.uMirrorOn.value = 1;
    } finally {
      ground.mesh.visible = showFloor;
      sea.visible = showSea;
      gl.shadowMap.needsUpdate = update;
      uHole.value.w = hole;
      gl.setRenderTarget(null);
    }
  }

  // R = ambient visibility, G = single scattering along the view ray,
  // BA = packed view depth for bilateral upsampling.
  const atmosphere = `
    #include <packing>
    uniform sampler2D depth, sunDepth;
    uniform mat4 invProj, viewToLight;
    uniform vec3 lightDir;
    uniform float shafts, corners;
    // Read depth at the middle of a depth pixel. On the border between two of
    // them, rounding picks another one in every row and flat ground gets bands.
    vec3 viewAt(vec2 uv) {
      uv = (floor(uv / pixel) + .5) * pixel;
      vec4 p = invProj * vec4(uv * 2. - 1., texture2D(depth, uv).r * 2. - 1., 1.);
      return p.xyz / p.w;
    }
    float speck(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    // How open the horizon is along two slices through each point.
    float ambient(vec2 mid, vec3 p) {
      if (corners < .5 || p.z < -55.) return 1.; // further away the steps of the depth buffer show as bands
      vec3 a = viewAt(mid + vec2(pixel.x, 0.)) - p, b = p - viewAt(mid - vec2(pixel.x, 0.));
      vec3 c = viewAt(mid + vec2(0., pixel.y)) - p, d = p - viewAt(mid - vec2(0., pixel.y));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)), v = normalize(-p);
      float turn = speck(gl_FragCoord.xy), jump = fract(turn * 7.13), reach = 1.15, sum = 0.;
      float R = min(.14, reach * .5 / (invProj[1][1] * -p.z));
      for (int s = 0; s < 2; s++) {
        float ang = (float(s) + turn) * 1.5708; vec2 w = vec2(cos(ang), sin(ang));
        vec3 dir3 = vec3(w, 0.), o = dir3 - dot(dir3, v) * v, ax = normalize(cross(dir3, v)), pn = n - ax * dot(n, ax);
        float len = length(pn), g = sign(dot(o, pn)) * acos(clamp(dot(pn, v) / max(len, 1e-4), -1., 1.)); vec2 h = vec2(-1.);
        for (int k = 0; k < 2; k++) for (int i = 0; i < 5; i++) {
          float t = pow((float(i) + jump + .1) / 5., 1.7) * R + pixel.y; // never the point itself
          vec3 e = viewAt(mid + (k == 0 ? -1. : 1.) * w * t * vec2(pixel.x / pixel.y, 1.)) - p;
          float l = length(e), hc = mix(-1., dot(e, v) / l, clamp(1.6 - l / reach, 0., 1.));
          if (k == 0) h.x = max(h.x, hc); else h.y = max(h.y, hc);
        }
        float h0 = g + max(-acos(h.x) - g, -1.5708), h1 = g + min(acos(h.y) - g, 1.5708);
        sum += len * .25 * ((-cos(2. * h0 - g) + cos(g) + 2. * h0 * sin(g)) + (-cos(2. * h1 - g) + cos(g) + 2. * h1 * sin(g)));
      }
      // Values above 1 stay until after the blur, so noise averages out to 1.
      return mix(clamp(sum * .5, 0., 2.), 1., smoothstep(26., 55., -p.z));
    }
    float scatter(vec3 p) {
      if (shafts < .001) return 0.;
      vec3 ray = normalize(p);
      float reach = min(length(p), 24.);
      vec3 origin = viewToLight[3].xyz;
      vec3 stride = mat3(viewToLight) * ray * reach / 12.;
      float trans = 1., light = 0.;
      float extinction = exp(-reach * .0034);
      for (int i = 0; i < 12; ++i) {
        vec3 q = origin + stride * (float(i) + .5);
        if (all(greaterThan(q, vec3(0.))) && all(lessThan(q, vec3(1.)))) {
          float z = unpackRGBAToDepth(texture2D(sunDepth, q.xy));
          light += trans * step(q.z - .00013, z);
        }
        trans *= extinction;
      }
      float forward = pow(max(0., dot(ray, lightDir)), 5.);
      return shafts * light * (1. - extinction) * (.32 + 1.4 * forward);
    }
    void main() {
      vec2 mid = (floor(at / pixel + .25) + .5) * pixel;
      vec3 p = viewAt(mid);
      gl_FragColor = vec4(ambient(mid, p), scatter(p), clamp(-p.z / 100., 0., 1.), 1.);
    }`;
  // Neon on worn paving after dark. The streets climb, so no single mirror plane fits them: every level spot
  // follows its reflected ray through the picture itself and takes the blurred light it meets.
  const gleam = `
    uniform sampler2D depth, bright;
    uniform mat4 invProj, proj;
    uniform vec3 zenith;
    vec3 viewAt(vec2 uv) {
      vec4 p = invProj * vec4(uv * 2. - 1., texture2D(depth, uv).r * 2. - 1., 1.);
      return p.xyz / p.w;
    }
    void main() {
      gl_FragColor = vec4(0.);
      vec3 p = viewAt(at);
      if (p.z < -48.) return;
      vec3 a = viewAt(at + vec2(pixel.x * 2., 0.)) - p, b = p - viewAt(at - vec2(pixel.x * 2., 0.));
      vec3 c = viewAt(at + vec2(0., pixel.y * 2.)) - p, d = p - viewAt(at - vec2(0., pixel.y * 2.));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float level = smoothstep(.9, .97, dot(n, zenith));
      vec3 v = normalize(p), ray = reflect(v, zenith);
      float grazing = pow(1. - max(0., dot(-v, zenith)), 4.);
      if (level * grazing < .01) return;
      float far = .35, last = 0.;
      for (int i = 0; i < 12; i++) {
        vec3 q = p + ray * far;
        vec4 e = proj * vec4(q, 1.);
        vec2 uv = e.xy / e.w * .5 + .5;
        if (e.w < .1 || uv.x < 0. || uv.x > 1. || uv.y > 1.) return;
        float behind = viewAt(uv).z - q.z;
        if (behind > .04 && behind < .6 + (far - last) * 1.4) {
          // Thin neon tubes lie between two steps: close in on the place where the ray went behind.
          float near = last, reach = far;
          for (int k = 0; k < 4; k++) {
            float mid = .5 * (near + reach);
            vec4 m = proj * vec4(p + ray * mid, 1.);
            vec2 there = m.xy / m.w * .5 + .5;
            if (viewAt(there).z > (p + ray * mid).z) { reach = mid; uv = there; } else near = mid;
          }
          vec2 rim = min(uv, 1. - uv);
          // Rough stone spreads the light: the farther its source, the softer and weaker. A sign two metres away
          // still shows; a floodlit wall across the square is only a warm sheen.
          float blur = clamp(log2(1. + far * 1.3), 0., 5.), spread = 1. / (1. + far * far * .012);
          vec3 light = .6 * texture2D(bright, uv, blur).rgb;
          light += .4 * texture2D(bright, uv + vec2(0., .02 + .004 * far), blur + 1.).rgb;
          float fade = smoothstep(0., .08, min(rim.x, rim.y)) * (1. - smoothstep(30., 48., -p.z));
          gl_FragColor = vec4(light * level * grazing * fade * spread, 1.);
          return;
        }
        last = far;
        far = far * 1.42 + .12;
      }
    }`;
  return { resize, reflectScene, atmosphere, gleam };
})();
