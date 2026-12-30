// Screen-space passes use the depth of the current camera. Reconstruct positions
// from clip space so off-centre cameras and the narrow phone lens also work.
"use strict";
const islandOptics = (() => {
  const mirrorCam = new THREE.PerspectiveCamera(), up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
  const zero = new THREE.Vector2();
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
    if (!w || !h || LOW) {
      mirror?.dispose();
      bottom?.dispose();
      mirror = bottom = U.uMirror.value = water.uBottom.value = null;
      return;
    }
    // Downsample glossy reflections. The framebuffer copy for water must
    // match the source exactly and is only made near a shoreline.
    mirror ??= new THREE.WebGLRenderTarget(1, 1);
    mirror.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
    if (bottom?.image.width === w && bottom.image.height === h) return;
    bottom?.dispose();
    bottom = new THREE.FramebufferTexture(w, h, THREE.RGBAFormat);
    bottom.magFilter = bottom.minFilter = THREE.LinearFilter;
    water.uPixel.value.set(1 / w, 1 / h);
    water.uBottom.value = bottom;
  }
  sea.onBeforeRender = renderer => {
    water.uLightMap.value = key.shadow.map?.texture || null;
    water.uHasShadow.value = key.shadow.radius && water.uLightMap.value ? 1 : 0;
    if (water.uRefract.value) renderer.copyFramebufferToTexture(zero, bottom);
  };

  // Use at most one reflected view per frame. Give the water priority at
  // the coast, and otherwise use the same target for the wet city streets.
  function reflectScene() {
    const eye = cam.position;
    const shore = bottom ? landDist(eye.x, eye.z) : Infinity;
    water.uRefract.value = shore < 42 ? 1 : 0;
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
    uniform float shafts;
    vec3 viewAt(vec2 uv) {
      vec4 p = invProj * vec4(uv * 2. - 1., texture2D(depth, uv).r * 2. - 1., 1.);
      return p.xyz / p.w;
    }
    float ambient(vec3 p) {
      if (p.z < -35.) return 1.;
      vec3 right = viewAt(at + vec2(pixel.x, 0.)) - p;
      vec3 left = p - viewAt(at - vec2(pixel.x, 0.));
      vec3 top = viewAt(at + vec2(0., pixel.y)) - p;
      vec3 bottom = p - viewAt(at - vec2(0., pixel.y));
      vec3 n = normalize(cross(abs(right.z) < abs(left.z) ? right : left,
                               abs(top.z) < abs(bottom.z) ? top : bottom));
      float ao = 0.;
      vec2 radius = .26 / (-p.z * vec2(invProj[0][0], invProj[1][1]));
      vec2 axis = vec2(.92, .392);
      for (int i = 0; i < 10; ++i) {
        vec3 diff = viewAt(at + axis * radius * (.13 + float(i) * .093)) - p;
        float d = length(diff);
        ao += max(0., dot(n, diff) / max(.001, d) - .11) * (1. - smoothstep(.12, .82, d));
        axis = mat2(-.7374, .6755, -.6755, -.7374) * axis;
      }
      return 1. - min(.33, ao * .105) * (1. - smoothstep(18., 35., -p.z));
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
          light += trans * step(q.z - .0004, z);
        }
        trans *= extinction;
      }
      float forward = pow(max(0., dot(ray, lightDir)), 5.);
      return shafts * light * (1. - extinction) * (.32 + 1.4 * forward);
    }
    void main() {
      vec3 p = viewAt(at);
      gl_FragColor = vec4(ambient(p), scatter(p), packDepthToRG(clamp(-p.z / 64., 0., .9999)));
    }`;
  return { resize, reflectScene, atmosphere };
})();
