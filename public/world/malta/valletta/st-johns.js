// St John's Co-Cathedral in full detail. The model, its scanned stone and its
// path-traced light come from tools/cathedral and load only near the square.
// Until then, and far away, the plain facade of malta/sights/landmarks.js stands in.
const stJohns = (() => {
  const at = [42685.25, 49, 22475.1],
    RY = -0.9075,
    base = "/world/malta/stjohns/",
    SUN = [-0.3, 0.66, 0.69];
  const reach = { load: 170, show: 135 };
  // The furniture of the square in its own axes. The detailed model has the same pieces in the same places.
  const planters = [[-17.8, 14.5], [-13.4, 16.4], [19.8, 11.4]],
    // the last number: where the first chair stands
    tables = [[14.6, 13.6, 0.97], [18, 16.4, 1.87], [14.4, 17.6, 3.07], [17.6, 20, 0.67]],
    bin = [-12.6, 9.3],
    board = [11.9, 12.2];
  let plain,
    body,
    stand,
    full,
    state = "";
  const shared = {
    uLight: { value: null },
    uSunlit: { value: null },
    uDirt: { value: null },
    uGrain: { value: null },
    uEmax: { value: 14 },
    uTowards: { value: new THREE.Vector3() },
    uBeam: { value: new THREE.Vector3() },
    uFigure: { value: new THREE.Vector4() },
    uTime: U.uTime,
    uNight: U.uNight,
    uBounce: U.uBounce,
    uFloor: U.uFloor,
    uBox: U.uBox,
    uDaylight: U.uDaylight,
    uSunGain: { value: new THREE.Color() },
    uSkyGain: { value: new THREE.Color() },
    uStored: { value: 1 }, // 1 while the sun stands where the stored light was traced
    uWide: { value: null },
    uWideAt: { value: new THREE.Matrix4() },
    uPlace: { value: new THREE.Matrix4() },
    uSkyTop: U.uSkyTop,
    uSkyLow: U.uSkyLow,
  };

  // The packed file is unpacked away from the main thread: no missed frames.
  function unpackAll(bytes) {
    const size = new DataView(bytes).getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))),
      raw = new Uint8Array(bytes, 4 + size),
      move = [];
    const ints = (from, n, w, Type) => {
      const N = n * w,
        b = Type.BYTES_PER_ELEMENT,
        out = new Type(N);
      for (let c = 0; c < w; c++) {
        let sum = 0;
        for (let v = 0; v < n; v++) {
          const i = from + c * n + v;
          let d = raw[i];
          for (let k = 1; k < b; k++) d += raw[i + k * N] * 2 ** (8 * k);
          out[v * w + c] = sum = (sum + d) % 2 ** (8 * b);
        }
      }
      return out;
    };
    const parts = head.parts.map(p => {
      const q = ints(p.pos, p.n, 3, Uint16Array),
        nor = new Int8Array(ints(p.nor, p.n, 3, Uint8Array).buffer),
        flat = new Int16Array(ints(p.uv, p.n, 2, Uint16Array).buffer),
        idx = ints(p.idx, p.ni / 3, 3, Uint32Array),
        uv = new Float32Array(p.n * 2),
        pos = new Float32Array(p.n * 3);
      for (let i = 0; i < pos.length; i++) pos[i] = p.lo[i % 3] + (q[i] / 65535) * (p.hi[i % 3] - p.lo[i % 3]);
      for (const g of p.groups)
        for (let i = g.start; i < g.start + g.count; i++) {
          const v = idx[i] * 2;
          uv[v] = flat[v] * g.uv;
          uv[v + 1] = flat[v + 1] * g.uv;
        }
      const ext = p.key === "lm" ? ints(p.ext, p.n, 2, Uint16Array) : ints(p.ext, p.n, 4, Uint8Array);
      const groups = p.groups.map(g => {
        const lo = [1e9, 1e9, 1e9],
          hi = [-1e9, -1e9, -1e9];
        for (let i = g.start; i < g.start + g.count; i++)
          for (let a = 0; a < 3; a++) {
            const v = pos[idx[i] * 3 + a];
            if (v < lo[a]) lo[a] = v;
            if (v > hi[a]) hi[a] = v;
          }
        return { ...g, lo, hi };
      });
      move.push(pos.buffer, nor.buffer, uv.buffer, ext.buffer, idx.buffer);
      return { key: p.key, pos, nor, uv, ext, idx, groups };
    });
    return { head: { ...head, parts: null }, parts, move };
  }
  const unpack = bytes =>
    new Promise((done, fail) => {
      const url = URL.createObjectURL(
          new Blob(
            [`onmessage = e => { const r = (${unpackAll})(e.data), move = r.move; delete r.move; postMessage(r, move); }`],
            { type: "text/javascript" },
          ),
        ),
        w = new Worker(url);
      w.onmessage = e => {
        done(e.data);
        w.terminate();
        URL.revokeObjectURL(url);
      };
      w.onerror = e => {
        fail(e);
        w.terminate();
      };
      w.postMessage(bytes, [bytes]);
    });
  const files = new Map();
  function picture(name, repeat = true) {
    const url = base + name + ".webp?v=1";
    if (!files.has(url))
      files.set(
        url,
        loadPicture(url).then(t => {
          if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
          else {
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
          }
          t.anisotropy = Math.min(LOW ? 2 : 8, gl.capabilities.getMaxAnisotropy());
          return t;
        }),
      );
    return files.get(url);
  }

  const VERT = `
    #include <common>
    #include <fog_pars_vertex>
    attribute vec2 lmuv; attribute vec4 baked; uniform float uTime; varying vec3 vAt, vFace; varying vec2 vUv2, vLm; varying vec4 vBaked;
    void main() {
      vec3 transformed = position;
      #ifdef LEAF
        transformed += vec3(sin(uTime * 1.3 + position.x * 2. + position.y), .4 * sin(uTime * 1.9 + position.z * 3.), cos(uTime * 1.1 + position.z * 2.)) * .012 * smoothstep(1.5, 3.5, position.y);
      #endif
      vAt = transformed; vFace = normal; vUv2 = uv;
      #ifdef MAPPED
        vLm = lmuv;
      #else
        vBaked = baked;
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const FRAG = `
    #include <common>
    #include <packing>
    #include <fog_pars_fragment>
    uniform sampler2D uLight, uSunlit, uDirt, uGrain, colour, bump, arm; uniform float uEmax, uNight, uTime, uDaylight, uStored, rough, metal, crust; uniform vec3 uTowards, uBeam, uSkyTop, uSkyLow, tint, mean, uEye; uniform vec4 uFigure;
    uniform sampler2D uBounce, uFloor, uWide; uniform vec4 uBox; uniform vec3 uSunGain, uSkyGain; uniform mat4 uWideAt, uPlace;
    varying vec3 vAt, vFace; varying vec2 vUv2, vLm; varying vec4 vBaked;
    vec3 sq(vec3 v) { return v * v; }
    ${islandDaylight.lampLib}
    // The stored shadows fit one sun only. For any other sun the wide shadow map of the streets has to do.
    float sunNow(vec3 n) {
      vec3 at = (uWideAt * vec4(vAt + n * .4, 1.)).xyz; float lit = 0.;
      for (int i = 0; i < 4; i++) lit += .25 * step(at.z - .003, unpackRGBAToDepth(texture2D(uWide, at.xy + (vec2(mod(float(i), 2.), floor(float(i) * .5)) - .5) * .001)));
      return lit;
    }
    // After dark: the street lamps, and a row of floodlights along the foot of the front.
    vec3 lampsOn(vec3 face, vec3 n) {
      if (uNight < .02) return vec3(0.);
      vec3 to = vec3(0., .4 - vAt.y, 9. - vAt.z); float far = max(1., length(to));
      return PI * (lampsAt((uPlace * vec4(vAt + face * .6, 1.)).xyz, mat3(uPlace) * n) * 1.35
        + vec3(1.25, .86, .47) * 3.4 * uNight * step(vAt.z, 8.5) * max(0., dot(n, to)) / (far * far));
    }
    vec3 room(vec3 p, vec3 n, vec3 d) {                 // follow the eye through the glass into a room
      bool ew = abs(n.x) > .5; vec3 size = vec3(3.85, 3.75, 4.2); vec2 q = vec2(((ew ? p.z : p.x) - 4.5) / size.x, (p.y - 4.3) / size.y), id = floor(q), f = q - id;
      vec3 r = vec3(ew ? d.z : d.x, d.y, max(1e-3, -dot(d, n))), t = vec3(((r.x > 0. ? 1. : 0.) - f.x) * size.x / r.x, ((r.y > 0. ? 1. : 0.) - f.y) * size.y / r.y, size.z / r.z); float l = min(t.x, min(t.y, t.z)); vec3 h = vec3(f * size.xy, 0.) + r * l;
      vec3 c = l == t.y ? (r.y > 0. ? vec3(.7) : vec3(.3, .17, .09)) : vec3(.55, .5, .42); return c * .32 * exp(-h.z * .55) * (.6 + .4 * smoothstep(0., .5, min(h.x, size.x - h.x)));
    }
    void main() {
      vec3 up = normalize(vFace), eye = normalize(uEye - vAt), albedo = tint, n = up, dirt = vec3(1., 0., 0.); vec4 store; float gloss = 1. - rough, shine = metal;
      #ifdef TWO
        if (!gl_FrontFacing) n = -n;
      #endif
      #ifdef MAPPED
        store = vec4(texture2D(uLight, vLm).rgb, texture2D(uSunlit, vLm).r); dirt = texture2D(uDirt, vLm).rgb;
      #else
        store = vBaked;
      #endif
      vec3 face = n;
      #ifdef SCAN
        albedo *= pow(texture2D(colour, vUv2).rgb, vec3(2.2));
        vec3 a = texture2D(arm, vUv2).rgb, b = texture2D(bump, vUv2).xyz * 2. - 1.; gloss = 1. - a.g * rough; store.rgb *= sqrt(mix(1., a.r, .8));
        #ifdef PROP
          shine = a.b;
        #endif
        vec3 dp1 = dFdx(vAt), dp2 = dFdy(vAt); vec2 du1 = dFdx(vUv2), du2 = dFdy(vUv2);
        vec3 c1 = cross(dp2, face), c2 = cross(face, dp1), T = c1 * du1.x + c2 * du2.x, B = c1 * du1.y + c2 * du2.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
        n = normalize(T * k * b.x + B * k * b.y + face * b.z);
      #endif
      #ifdef PICTURE
        vec4 seen = texture2D(colour, vUv2);
        #ifdef LEAF
          float edge = max(fwidth(seen.a), 1e-4); if (seen.a < .42) discard;
          albedo = seen.rgb * seen.rgb * vec3(1.25, 1., .6); n = normalize(mix(n, vec3(0., 1., 0.), .3));
        #else
          albedo = pow(seen.rgb, vec3(2.2));
        #endif
      #endif
      #ifdef STONE
        float along = abs(up.x) > abs(up.z) ? vAt.z : vAt.x; vec2 wall = abs(up.y) > .7 ? vAt.xz : vec2(along, vAt.y);
        vec4 wide = texture2D(uGrain, wall * .031), mid = texture2D(uGrain, wall * .17 + .3), fine = texture2D(uGrain, wall * .9);
        vec3 c = mean * pow(max(albedo, .001) / mean, vec3(1.2));
        c *= mix(vec3(.9, .885, .87), vec3(1.08, 1.065, 1.04), wide.r) * mix(vec3(1.02, 1., .97), vec3(.98, 1., 1.03), mid.g);
        float high = smoothstep(2., 5., vAt.y), side = 1. - smoothstep(.45, .8, abs(up.y));
        float runs = smoothstep(.4, .72, texture2D(uGrain, vec2(along * .23, vAt.y * .011)).r * .74 + texture2D(uGrain, vec2(along * .83, vAt.y * .024)).g * .26) * smoothstep(.25, .7, wide.a);
        float ledge = smoothstep(.3, .85, dirt.g) * side * runs * mix(.45, 1., smoothstep(.3, .6, fine.r)), lichen = smoothstep(.5, .85, up.y) * high * smoothstep(.3, .62, mid.b * .6 + fine.r * .4);
        float film = high * side * smoothstep(.52, .74, wide.b * .4 + mid.r * .32 + fine.g * .28) * .16, lip = smoothstep(.12, .4, dirt.b) * (1. - smoothstep(.62, .85, dirt.b)) * high * side * smoothstep(.3, .56, mid.r * .5 + fine.a * .5);
        float seam = (1. - smoothstep(.1, .55, dirt.r)) * .5, foot = (1. - smoothstep(.05, 1.3 + mid.a, vAt.y)) * side * .42 * (.5 + mid.r);
        c = mix(c, c * vec3(.2, .185, .17) + vec3(.006, .005, .004), clamp(lip * crust + ledge * .5 + lichen * .72 + film + seam * (.4 + .6 * fine.g) + foot, 0., .86)); albedo = min(c, .92);
      #endif
      if (uStored < 1.) store.a = mix(sunNow(face), store.a, uStored);
      // Emma's own shadow: how close the ray to the sun passes him.
      vec3 to = uFigure.xyz - vAt; float ahead = dot(to, uTowards), miss = length(vec3(1., .42, 1.) * (to - uTowards * ahead)), lit = store.a * (1. - .92 * step(0., ahead) * (1. - smoothstep(uFigure.w * .8, uFigure.w * 1.25, miss)));
      vec3 sky = sq(store.rgb) * uEmax * clamp(1. + .75 * dot(n - face, vec3(0., .99, .15)), .35, 1.7), sun = uBeam * uSunGain * smoothstep(.02, .98, lit) * max(0., dot(n, uTowards));
      vec3 light = albedo * (1. - shine) * (sky * uSkyGain + sun + lampsOn(face, n)) / PI, r = reflect(-eye, n); float graze = pow(1. - max(0., dot(eye, n)), 5.);
      vec3 around = mix(uSkyLow * uSkyLow, uSkyTop * uSkyTop, smoothstep(.03, .76, r.y)) * mix(.14, 1., smoothstep(-.1, .2, r.y)) * 1.5 * clamp(dot(sky, vec3(.33)) / 3., 0., 1.) * uSkyGain;
      float tight = mix(6., 240., gloss * gloss); vec3 f0 = mix(vec3(.04), albedo, shine);
      light += (f0 + (1. - f0) * graze * gloss) * gloss * around + f0 * sun * pow(max(0., dot(normalize(eye + uTowards), n)), tight) * (tight + 8.) / 25.;
      #ifdef THIN
        light += albedo * THIN * uBeam * uSunGain * store.a * max(0., dot(-n, uTowards)) * (.45 + 1.1 * pow(max(0., -dot(eye, uTowards)), 3.)) / PI;
      #endif
      #ifdef GLASS
        light = room(vAt, up, -eye) * uSkyGain * (.96 - .9 * graze) + around * (.05 + .95 * graze);
      #endif
      gl_FragColor = vec4(light * WARM, 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }`;

  function grain(size = 256) {
    // four seamless noises for stains and patches
    const data = new Uint8Array(size * size * 4),
      rnd = mulberry32(687);
    for (let c = 0; c < 4; c++) {
      const sum = new Float32Array(size * size);
      let lo = 1e9,
        hi = -1e9;
      for (let o = 0; o < 5; o++) {
        const n = 4 << o,
          g = Float32Array.from({ length: n * n }, rnd),
          amp = 0.55 ** o;
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++) {
            const u = (x / size) * n,
              v = (y / size) * n,
              i = Math.floor(u),
              j = Math.floor(v),
              a = u - i,
              b = v - j,
              s = a * a * (3 - 2 * a),
              t = b * b * (3 - 2 * b),
              p = (k, q) => g[(q % n) * n + (k % n)];
            sum[y * size + x] +=
              amp * ((p(i, j) * (1 - s) + p(i + 1, j) * s) * (1 - t) + (p(i, j + 1) * (1 - s) + p(i + 1, j + 1) * s) * t);
          }
      }
      for (const v of sum) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      for (let i = 0; i < sum.length; i++) data[i * 4 + c] = ((sum[i] - lo) / (hi - lo)) * 255;
    }
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  function dials() {
    // hours, day of the month, day of the week
    const S = LOW ? 256 : 512,
      c = document.createElement("canvas");
    c.width = S * 3;
    c.height = S;
    const g = c.getContext("2d");
    g.scale(S / 512, S / 512);
    g.fillStyle = "#efece2";
    g.fillRect(0, 0, 1536, 512);
    g.fillStyle = g.strokeStyle = "#1d1a18";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const ring = (k, words, font, r) =>
      words.forEach((w, i) => {
        const a = (i / words.length) * TAU;
        g.save();
        g.translate(512 * (k + 0.5) + Math.sin(a) * r, 256 - Math.cos(a) * r);
        g.rotate(a);
        g.font = font;
        g.fillText(w, 0, 0);
        g.restore();
      });
    const circle = (r, w) => {
      g.lineWidth = w;
      g.beginPath();
      g.arc(256, 256, r, 0, 7);
      g.stroke();
    };
    ring(0, ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"], "700 62px Georgia, serif", 184);
    circle(236, 3);
    circle(222, 2);
    circle(146, 2);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      g.lineWidth = i % 5 ? 2 : 7;
      g.beginPath();
      g.moveTo(256 + Math.sin(a) * 222, 256 - Math.cos(a) * 222);
      g.lineTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236);
      g.stroke();
    }
    ring(
      1,
      Array.from({ length: 31 }, (_, i) => (i % 2 ? "·" : String(i + 1))),
      "700 44px Georgia, serif",
      206,
    );
    ring(2, ["DOM", "LUN", "MAR", "MER", "GIO", "VEN", "SAB"], "700 58px Georgia, serif", 198);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  async function material(key, name, look) {
    const defines = { WARM: /^(wall|trim|white|steps)$/.test(name) ? "vec3(1.12, .97, .69)" : "1." },
      uniforms = {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        ...shared,
        uEye: { value: eye },
        tint: { value: V3(...look.tint) },
        mean: { value: V3(...(look.mean || [0.5, 0.5, 0.5])) },
        rough: { value: look.src ? 1 : (look.rough ?? 1) },
        metal: { value: look.metal || 0 },
        crust: { value: name === "trim" || name === "white" ? 0.68 : 0.14 },
        colour: { value: null },
        bump: { value: null },
        arm: { value: null },
      };
    if (key === "lm") defines.MAPPED = "";
    if (look.src) {
      defines.SCAN = "";
      const fine = !LOW && /^(wall|trim|white|steps)$/.test(name) ? "" : "-s";
      [uniforms.colour.value, uniforms.bump.value, uniforms.arm.value] = await Promise.all(
        ["c", "n", "r"].map(k => picture(`${look.src}-${k}${fine}`)),
      );
    }
    if (name.startsWith("prop:")) defines.PROP = "";
    if (/^(wall|trim|white|steps|plaster|roof)$/.test(name)) defines.STONE = "";
    if (name === "leaf") {
      defines.LEAF = defines.PICTURE = "";
      uniforms.colour.value = await picture("leaf");
    }
    if (name === "dial") {
      defines.PICTURE = "";
      uniforms.colour.value = dials();
    }
    if (name === "glass") defines.GLASS = "";
    if (name === "leaf" || name === "canvas") {
      defines.TWO = "";
      defines.THIN = name === "leaf" ? "vec3(1.6, 1.8, .5)" : "vec3(.5, .46, .39)";
    }
    const m = new THREE.ShaderMaterial({
      defines,
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      fog: true,
      side: defines.TWO === "" ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.extensions.derivatives = true;
    return m;
  }
  const traced = V3(0, 0, 0), // towards the sun of the stored light
    eye = V3(0, 0, 0),
    local = V3(0, 0, 0),
    back = new THREE.Matrix4();

  async function load() {
    state = "loading";
    try {
      const small = LOW ? "-s" : "",
        bytes = fetch(base + "church.bin.gz?v=1").then(async r => {
          if (!r.ok) throw Error("St John's " + r.status);
          const b = await r.arrayBuffer();
          return new Uint8Array(b, 0, 1)[0] === 31
            ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
            : b;
        });
      const [{ head, parts }, light, sunlit, dirt] = await Promise.all([
        bytes.then(unpack), picture("light" + small, false), picture("sun" + small, false), picture("dirt-s", false),
      ]);
      shared.uLight.value = light;
      shared.uSunlit.value = sunlit;
      shared.uDirt.value = dirt;
      shared.uGrain.value = grain();
      shared.uEmax.value = head.emax;
      traced.set(...head.sun).normalize();
      shared.uBeam.value.set(...head.sunE);
      const group = new THREE.Group();
      group.position.set(...at);
      group.rotation.y = RY;
      group.name = "St John's";
      for (const p of parts) {
        const all = {
            position: new THREE.BufferAttribute(p.pos, 3),
            normal: new THREE.BufferAttribute(p.nor, 3, true),
            uv: new THREE.BufferAttribute(p.uv, 2),
            [p.key === "lm" ? "lmuv" : "baked"]: new THREE.BufferAttribute(p.ext, p.key === "lm" ? 2 : 4, true),
          },
          index = new THREE.BufferAttribute(p.idx, 1);
        for (const g of p.groups) {
          const geometry = new THREE.BufferGeometry();
          for (const k in all) geometry.setAttribute(k, all[k]);
          geometry.setIndex(index);
          geometry.setDrawRange(g.start, g.count);
          geometry.boundingBox = new THREE.Box3(V3(...g.lo), V3(...g.hi));
          geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
          const mesh = new THREE.Mesh(geometry, await material(p.key, g.mat, head.looks[g.mat]));
          mesh.castShadow = mesh.userData.still = p.key === "vc" && /^(iron|canvas|leaf|bark|prop)/.test(g.mat);
          mesh.renderOrder = p.key === "lm" ? 0 : 1;
          group.add(mesh);
        }
      }
      group.updateMatrixWorld(true);
      group.traverse(o => {
        o.matrixAutoUpdate = false;
      });
      back.copy(group.matrixWorld).invert();
      shared.uPlace.value.copy(group.matrixWorld);
      if (gl.compile) {
        group.visible = true;
        const s = new THREE.Scene();
        s.fog = scene.fog;
        s.add(group);
        gl.compile(s, cam);
        s.remove(group);
      }
      // One picture a frame, while the driver builds the shaders. All of it in the frame that first shows the church
      // was a jolt of 0.2 s.
      for (const t of await Promise.all(files.values())) {
        gl.initTexture(t);
        await frameDone();
      }
      scene.add((full = group));
      state = "ready";
    } catch (e) {
      console.warn(e);
      state = "failed";
    }
  }
  // Simple planters, tables, a bin and a board for the plain front, so that nothing unseen stops Emma there.
  function furniture(m) {
    for (const [x, z] of planters) {
      m.box(1.7, 0.6, 1.7, "#d9bd8c", x, -0.05, z, { trim: 1 });
      m.box(1.86, 0.1, 1.86, "#ecd3a4", x, 0.55, z, { trim: 3 });
      m.box(1.45, 0.05, 1.45, "#4a3a2b", x, 0.62, z);
      m.cyl(0.16, 0.1, 2.2, 7, "#77654e", x, 0.6, z);
      m.blob(1.7, 1.5, 1.7, "#3f5a2b", x, 3.8, z, { rough: 0.15 });
    }
    for (const [x, z, first] of tables) {
      m.cyl(0.34, 0.34, 0.07, 10, "#2c2f31", x, 0, z);
      m.cyl(0.03, 0.03, 2.8, 5, "#7a5638", x, 0, z);
      m.cyl(1.55, 0.05, 0.63, 8, "#efe6d2", x, 2.22, z);
      m.cyl(1.55, 1.55, 0.2, 8, "#e2d8c2", x, 2.02, z, { cap: false });
      m.cyl(0.42, 0.42, 0.05, 10, "#6d4c33", x, 0.72, z);
      for (const a of [first, first + SECOND]) {
        const u = x + 0.6 * Math.sin(a),
          v = z + 0.6 * Math.cos(a);
        m.box(0.4, 0.4, 0.4, "#6d4c33", u, 0, v, { ry: a });
        m.box(0.4, 0.42, 0.05, "#6d4c33", u + 0.18 * Math.sin(a), 0.45, v + 0.18 * Math.cos(a), { ry: a });
      }
    }
    m.cyl(0.3, 0.34, 0.95, 10, "#565b5c", bin[0], 0, bin[1]);
    m.box(0.62, 1.1, 0.06, "#6d4c33", board[0], 0.05, board[1], { ry: -0.5 });
    m.box(0.5, 0.86, 0.08, "#2b302d", board[0], 0.2, board[1], { ry: -0.5 });
  }
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function facade() {
    // the plain front, a mesh of its own so that it can step aside
    const b = new Builder();
    b.reset(at[0], at[2]);
    b.at(at[0], at[1], at[2], RY);
    stJohnsFacade(b, true);
    plain = new THREE.Mesh(b.geometry(), MAT);
    plain.position.set(at[0], 0, at[2]);
    plain.updateMatrixWorld(true);
    plain.matrixAutoUpdate = false;
    plain.castShadow = plain.receiveShadow = plain.userData.still = true;
    plain.customDepthMaterial = islandDaylight.shadowless;
    scene.add(plain);
    b.reset(at[0], at[2]);
    b.at(at[0], at[1], at[2], RY);
    stJohnsBody(b);
    body = new THREE.Mesh(b.geometry(), MAT);
    body.position.copy(plain.position);
    body.updateMatrixWorld(true);
    body.matrixAutoUpdate = false;
    body.castShadow = body.receiveShadow = body.userData.still = true;
    scene.add(body);
    b.reset(at[0], at[2]);
    b.at(at[0], at[1], at[2], RY);
    furniture(b);
    stand = new THREE.Mesh(b.geometry(), MAT);
    stand.position.copy(plain.position);
    stand.updateMatrixWorld(true);
    stand.matrixAutoUpdate = false;
    stand.castShadow = stand.receiveShadow = stand.userData.still = true;
    scene.add(stand);
  }
  function draw() {
    const d = Math.hypot(cam.position.x - at[0], cam.position.z - at[2]);
    if (d > 420) {
      if (plain) plain.visible = body.visible = stand.visible = false;
      if (full) full.visible = false;
      return;
    }
    if (!plain) facade();
    if (!state && d < reach.load && PICTURE.interior) load();
    const show = state === "ready" && d < reach.show && (PICTURE.interior || level === 3);
    body.visible = show;
    stand.visible = !show;
    plain.visible = true;
    plain.material = show ? ghost : MAT;
    if (full) full.visible = show;
    if (!show) return;
    eye.copy(cam.position).applyMatrix4(back);
    const p = RIG.position;
    local.set(p.x, p.y + 0.72, p.z).applyMatrix4(back);
    shared.uFigure.value.set(local.x, local.y, local.z, RIG.visible ? 0.3 : 0.001);
    // Same brightness and colour as the stone around it, which is lit by the game's own sun and sky.
    const gain = (NOON.bright * Math.PI) / shared.uBeam.value.y;
    share(shared.uSunGain.value, key, NOON.sun, gain);
    share(shared.uSkyGain.value, hemi, NOON.sky, gain);
    shared.uTowards.value.copy(U.uSun.value).transformDirection(back);
    shared.uWide.value = key.shadow.radius ? wideKey.shadow.map?.texture || null : null;
    shared.uWideAt.value.multiplyMatrices(wideKey.shadow.matrix, shared.uPlace.value);
    const off = Math.acos(Math.min(1, shared.uTowards.value.dot(traced)));
    shared.uStored.value = shared.uWide.value ? 1 - smooth(0.1, 0.25, off) : 1;
  }
  // The light at midday that the stored picture was matched to; other hours only change its colour and strength.
  const NOON = { sun: [3.41, 2.971, 2.342], sky: [0.552, 0.639, 0.764], bright: 3.033 };
  const share = (out, { color: c, intensity: i }, noon, gain) =>
    out.setRGB((c.r * i * gain) / noon[0], (c.g * i * gain) / noon[1], (c.b * i * gain) / noon[2]);
  // What Emma walks around and what carries him.
  // How far round the table the other chair stands, the same at all four in the detailed model.
  const SECOND = Math.PI + 0.24;
  function props() {
    const place = (u, v) => {
      const c = Math.cos(RY),
        s = Math.sin(RY);
      return [at[0] + c * u + s * v, at[2] - s * u + c * v];
    };
    for (const [u, v, first] of tables) {
      const chair = a => [0.58 * Math.sin(a), 0.58 * Math.cos(a), a + Math.PI];
      W3D.seats(...place(u, v), at[1] + 0.41, RY, [first, first + SECOND].map(chair));
    }
    // The front steps, and the feet of the two towers, which stand forward of the outline on the map.
    for (const { w, d, top } of stJohnsSteps) W3D.mass(...place(0, d / 2), w, d, RY, at[1] - 1, at[1] + top);
    for (const s of [-17.1, 17.1]) W3D.block(...place(s, -3.83), 8.96, 9.5, RY, at[1] - 1, at[1] + 20);
    for (const [u, v, r, h] of [
      ...planters.map(p => [...p, 1.1, 1]), ...tables.map(([u, v]) => [u, v, 0.95, 1]), [...bin, 0.4, 1], [...board, 0.4, 1],
      [-11.4, 6.2, 0.36, 3], [11.4, 6.2, 0.36, 3], [-4.02, 1.3, 0.8, 8], [4.02, 1.3, 0.8, 8],
    ]) {
      const [x, z] = place(u, v);
      W3D.round(x, z, r, h, at[1]);
      if (h === 3) W3D.streetLamp(x, at[1] + 4.7, z); // the iron lanterns of the forecourt
    }
  }
  ON.draw.push(draw);
  return { props, SUN, at };
})();
