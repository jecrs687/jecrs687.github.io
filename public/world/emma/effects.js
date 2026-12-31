// Feedback: particles, trails, camera kicks, pop-up words, weather, light and Emma's small reactions. Loaded after emma/camera.js.
//   FX.puff (size is the width of a puff in metres; without a color it takes the ground's) ring trail spark splash text shake kick slow (engine/hooks.js names them), plus FX.leaf(x, y, z, color, n) for leaves and petals
//   SKY.set("auto" | "morning" | "noon" | "sunset" | "night"), SKY.now, SKY.names     CHEER() = one second of joy
// Steps, jumps, landings, skids, dashes, swimming and speed are noticed here by watching Emma, so nobody has to call anything.
"use strict";
let fxTime = 1,
  fxFov = 0; // game/start.js multiplies time by fxTime (slow motion); fxFov widens the lens for a moment
const SKY = (() => {
  let now = 0,
    turnN = 0; // the effects' own clock (it slows down with the game) and the number of the frame
  const NONE = {},
    hues = new Map(),
    rnd1 = () => Math.random() * 2 - 1,
    few = n => (calm ? Math.min(3, n) : LOW ? Math.ceil(n * 0.65) : n);
  const hue = c => {
    let v = hues.get(c);
    if (!v) {
      const s =
        typeof c === "number"
          ? "#" + c.toString(16).padStart(6, "0")
          : /^#...$/.test(c)
            ? "#" + [...c.slice(1)].map(q => q + q).join("")
            : c;
      hues.set(c, (v = rgbOf(s).map(q => q / 255)));
    }
    return v;
  };
  const FOGGY = {
    uNow: { value: 0 },
    uDay: U.uDay,
    uSun: U.uSun,
    fogColor: MAT_SIGN.uniforms.fogColor,
    fogNear: MAT_SIGN.uniforms.fogNear,
    fogFar: MAT_SIGN.uniforms.fogFar,
  };

  // ---------- particles: one mesh, moved entirely by the graphics card; a new one costs 16 numbers ----------
  const PUFF = 0,
    SPARK = 1,
    DROP = 2,
    LEAF = 3,
    RING = 4,
    MAXN = LOW ? 190 : 300;
  const dots = (() => {
    const ico = new THREE.IcosahedronGeometry(1, 0),
      P = [...ico.attributes.position.array],
      N = [...ico.attributes.normal.array],
      K = Array(P.length / 3).fill(0),
      R = 16;
    for (let i = 0; i < R; i++)
      for (const [a, s] of [[i, -1], [i + 1, 1], [i, 1], [i, -1], [i + 1, -1], [i + 1, 1]]) {
        P.push(Math.cos((a / R) * TAU), s, Math.sin((a / R) * TAU));
        N.push(0, 1, 0);
        K.push(1);
      }
    const g = new THREE.InstancedBufferGeometry(),
      buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAXN * 16).fill(-99), 16);
    buf.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("part", new THREE.Float32BufferAttribute(K, 1));
    ["iA", "iB", "iC", "iD"].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    g.instanceCount = MAXN;
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: FOGGY,
        side: THREE.DoubleSide,
        transparent: true,
        vertexShader: `attribute vec4 iA, iB, iC, iD; attribute float part; uniform float uNow, uDay; uniform vec3 uSun; varying vec4 vC; varying float vD;
    void main(){ float age = uNow - iA.w, u = age / iB.w, kind = iD.x, s = iC.w, e = 1. - u; if (u < 0. || u >= 1. || (part > .5) != (kind > 3.5)) { gl_Position = vec4(2., 2., 2., 1.); return; }
    float d = iD.z, f = exp(-d * age), k = (1. - f) / d; vec3 c = iA.xyz + iB.xyz * k, v = iB.xyz * f, q = position, n = normal; c.y -= iD.y * (age - k) / d; v.y -= iD.y * k; float lit = 1., al = 1.; vec3 night = vec3(1.);
    if (kind > 3.5) { q = vec3(q.x, 0., q.z) * s * (1. - e * e * e + q.y * .13 * e); al = .9 * smoothstep(1., .45, u); }
    else if (kind > .5 && kind < 1.5) { vec3 w = normalize(v + vec3(0., 1e-4, 0.)), a = normalize(cross(w, vec3(.31, .9, .3))), b = cross(a, w); q = (a * q.x * .32 + b * q.y * .32 + w * q.z * (1. + length(v) * .35)) * s * e; }
    else { if (kind > 2.5) { q *= vec3(1., .1, .5); c.x += sin(age * 2.6 + iD.w * 40.) * .22; c.z += cos(age * 2.1 + iD.w * 70.) * .18; } float a = iD.w * 40. + age * (kind > 2.5 ? 3.6 : 1.2), b = iD.w * 91. + age * (kind > 2.5 ? 2.3 : .7); mat2 A = mat2(cos(a), sin(a), -sin(a), cos(a)), B = mat2(cos(b), sin(b), -sin(b), cos(b)); q.xy = A * q.xy; n.xy = A * n.xy; q.yz = B * q.yz; n.yz = B * n.yz;
      q *= s * (kind < .5 ? smoothstep(-.25, .3, u) * (1. - u * u * u) : kind < 2.5 ? .35 + .65 * e : min(1., e * 5.) * min(1., u * 9.)); lit = .93 + .13 * max(dot(n, uSun), 0.) + .07 * n.y; night = mix(vec3(.68, .63, .9), vec3(1.), clamp(uDay * 1.7 - .7 + step(2.5, kind) * .7, 0., 1.)); if (kind < .5) al = .82 * smoothstep(1., .35, u); }
    vC = vec4(iC.rgb * lit * night, al); vec4 p = viewMatrix * vec4(c + q, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec4 vC; varying float vD; void main(){ gl_FragColor = vec4(mix(vC.rgb, fogColor, smoothstep(fogNear, fogFar, vD)), vC.a); }`,
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 3;
    scene.add(m);
    return { m, buf, a: buf.array, at: 0, lo: MAXN, hi: -1, end: 0 };
  })();
  function emit(kind, x, y, z, vx, vy, vz, life, size, c, fall, drag) {
    const i = dots.at,
      a = dots.a,
      k = i * 16,
      j = kind === RING ? 1 : 0.93 + Math.random() * 0.14;
    dots.at = (i + 1) % MAXN;
    dots.lo = Math.min(dots.lo, i);
    dots.hi = Math.max(dots.hi, i);
    dots.end = Math.max(dots.end, now + life);
    a[k] = x;
    a[k + 1] = y;
    a[k + 2] = z;
    a[k + 3] = now;
    a[k + 4] = vx;
    a[k + 5] = vy;
    a[k + 6] = vz;
    a[k + 7] = life;
    a[k + 8] = c[0] * j;
    a[k + 9] = c[1] * j;
    a[k + 10] = c[2] * j;
    a[k + 11] = size;
    a[k + 12] = kind;
    a[k + 13] = fall;
    a[k + 14] = drag;
    a[k + 15] = Math.random();
  }
  function puff(x, y, z, o = NONE) {
    const n = few(o.n || 6),
      c = hue(o.color || "#fff3da"),
      s = o.size || 0.16,
      up = o.up ?? 0.6;
    for (let i = 0; i < n; i++) {
      const a = ((i + Math.random()) / n) * TAU,
        v = (0.8 + Math.random()) * s * 9;
      emit(
        PUFF,
        x + Math.sin(a) * s * 0.5,
        y + s * 0.4,
        z + Math.cos(a) * s * 0.5,
        Math.sin(a) * v,
        up * (0.5 + Math.random()),
        Math.cos(a) * v,
        0.42 + Math.random() * 0.4,
        s * (0.6 + Math.random() * 0.7),
        c,
        -0.25,
        4.5,
      );
    }
  }
  function shockRing(x, y, z, color = "#fffdf4", size = 1.5) {
    if (!calm) emit(RING, x, y + 0.09, z, 0, 0, 0, 0.5, size, hue(color), 0, 1);
  }
  function spark(x, y, z, color = "#ffd23f", n = 4) {
    const c = hue(color);
    n = few(n);
    for (let i = 0; i < n; i++)
      emit(SPARK, x, y, z, rnd1() * 3.2, 1 + Math.random() * 3.2, rnd1() * 3.2, 0.24 + Math.random() * 0.28, 0.085, c, 9, 1.2);
  }
  function splash(x, y, z, power = 1) {
    const n = few(Math.round(9 * power)),
      k = Math.min(1.6, 0.6 + power * 0.4),
      w = hue("#e9fbff"),
      b = hue("#8fdcea");
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random(),
        v = (0.7 + Math.random() * 0.9) * k;
      emit(
        DROP,
        x + Math.sin(a) * 0.2,
        y + 0.04,
        z + Math.cos(a) * 0.2,
        Math.sin(a) * v,
        (2 + Math.random() * 2) * k,
        Math.cos(a) * v,
        0.5 + Math.random() * 0.3,
        0.06 * k + Math.random() * 0.035,
        i % 2 ? w : b,
        9.8,
        0.6,
      );
    }
    ripple(x, y, z, 1.3 * k);
  }
  const ripple = (x, y, z, size) => {
    if (!calm) emit(RING, x, y + 0.03, z, 0, 0, 0, 0.8, size, hue("#dff6f8"), 0, 1);
  };
  function leaf(x, y, z, color = "#ffb3cf", n = 1) {
    const c = hue(color);
    for (let i = 0; i < n; i++)
      emit(
        LEAF,
        x + rnd1() * 0.3,
        y,
        z + rnd1() * 0.3,
        rnd1() * 1.1,
        0.8 + Math.random() * 1.2,
        rnd1() * 1.1,
        1.3 + Math.random() * 0.9,
        0.05 + Math.random() * 0.03,
        c,
        1.7,
        1.6,
      );
  }

  // ---------- ribbons: strips of points that always face the camera and thin out with age ----------
  const RIBS = 6,
    PTS = 34,
    rib = (() => {
      const g = new THREE.BufferGeometry(),
        buf = new THREE.InterleavedBuffer(new Float32Array(RIBS * PTS * 24), 12),
        I = [];
      buf.setUsage(THREE.DynamicDrawUsage);
      ["p", "t", "c"].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
      for (let r = 0; r < RIBS; r++)
        for (let i = 0; i < PTS; i++) {
          const a = (r * PTS + i) * 2,
            b = (r * PTS + ((i + 1) % PTS)) * 2;
          I.push(a, a + 1, b, b, a + 1, b + 1);
        }
      g.setIndex(I);
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: FOGGY,
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
          vertexShader: `attribute vec4 p, t, c; uniform float uNow; varying vec4 vC; void main(){ float e = clamp(1. - (uNow - p.w) / max(c.w, .01), 0., 1.); vec3 s = cross(t.xyz, cameraPosition - p.xyz); float l = length(s); vC = vec4(c.rgb, e * .8); gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz + (l > 1e-4 ? s / l : vec3(0.)) * t.w * e, 1.); }`,
          fragmentShader: `varying vec4 vC; void main(){ gl_FragColor = vC; }`,
        }),
      );
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 4;
      scene.add(m);
      return {
        m,
        buf,
        a: buf.array,
        end: 0,
        all: Array.from({ length: RIBS }, () => ({ id: null, h: 0, x: 0, y: 0, z: 0, at: -99, fed: -1 })),
      };
    })();
  function point(r, i, x, y, z, born, tx, ty, tz, w, c, life) {
    const a = rib.a;
    for (let s = 0; s < 2; s++) {
      const k = ((r * PTS + i) * 2 + s) * 12;
      a[k] = x;
      a[k + 1] = y;
      a[k + 2] = z;
      a[k + 3] = born;
      a[k + 4] = tx;
      a[k + 5] = ty;
      a[k + 6] = tz;
      a[k + 7] = s ? w : -w;
      a[k + 8] = c[0];
      a[k + 9] = c[1];
      a[k + 10] = c[2];
      a[k + 11] = life;
    }
  }
  function trail1(x, y, z, color = "#ffffff", w = 0.06, id = null, life = 0.5) {
    // callers without an id keep the ribbon whose end is closest
    let n = -1,
      best = id ? 1e9 : 4;
    for (let i = 0; i < RIBS; i++) {
      const q = rib.all[i];
      if (q.fed === turnN || q.id !== id || now - q.at > 0.15) continue;
      const d = (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2;
      if (d < best) {
        best = d;
        n = i;
      }
    }
    const c = hue(color);
    if (n < 0) {
      for (let i = 0; i < RIBS; i++) if (rib.all[i].fed !== turnN && (n < 0 || rib.all[i].at < rib.all[n].at)) n = i;
      if (n < 0) return;
      const q = rib.all[n];
      q.id = id;
      q.h = 0;
      q.x = x;
      q.y = y;
      q.z = z;
      q.at = now;
      for (let i = 0; i < PTS; i++) point(n, i, x, y, z, -99, 0, 0, 0, 0, c, life);
    }
    const q = rib.all[n],
      dx = x - q.x,
      dy = y - q.y,
      dz = z - q.z,
      d = Math.hypot(dx, dy, dz);
    q.fed = turnN;
    rib.dirty = true;
    rib.end = Math.max(rib.end, now + life);
    const gap = Math.max(0.12, ((d / Math.max(0.004, now - q.at)) * life) / (PTS - 5));
    point(n, q.h, x, y, z, now, dx, dy, dz, w, c, life);
    if (d > gap) {
      q.h = (q.h + 1) % PTS;
      q.x = x;
      q.y = y;
      q.z = z;
      point(n, q.h, x, y, z, now, dx, dy, dz, w, c, life);
      point(n, (q.h + 1) % PTS, x, y, z, -99, 0, 0, 0, 0, c, life);
      q.at = now;
    } else if (d < 0.004) q.at = now;
  }

  // ---------- the lens: shake, kick, slow motion, lines at the edges ----------
  let shaken = 0,
    kicked = false,
    slowT = 0,
    fast = 0;
  const shake = (k = 0.4) => {
      if (!calm) shaken = Math.min(1, Math.max(shaken, k));
    },
    kick = (deg = 6) => {
      if (!calm) fxFov = clamp(Math.max(fxFov, deg), -12, 14);
    },
    slow = (s = 0.25) => {
      if (!calm && !dance.on) slowT = Math.max(slowT, Math.min(0.8, s));
    };
  const dash = (() => {
    const n = LOW ? 34 : 48,
      P = [],
      g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++)
      for (const s of [0, 1, 2]) P.push(((i + Math.random() * 0.7) / n) * TAU, Math.random() * 0.001 + ((i * 0.377) % 1), s);
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uNow: FOGGY.uNow, k: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `uniform float uNow, k; varying float vA; void main(){ float u = fract(uNow * 2.6 + position.y), s = position.z, a = position.x + (s < .5 ? 0. : s < 1.5 ? .008 : -.008), r = s < .5 ? mix(1.25, .82, k) + u * .3 : 1.6; vA = k * .6 * sin(u * 3.14); gl_Position = vec4(cos(a) * r, sin(a) * r, 0., 1.); }`,
        fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(1., 1., .96, vA); }`,
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 9;
    scene.add(m);
    return m;
  })();

  // ---------- words in the world ----------
  const css = document.createElement("style");
  css.textContent = `#pops { position: fixed; inset: 0; overflow: hidden; pointer-events: none; } #pops b { position: absolute; left: 0; top: 0; visibility: hidden; white-space: nowrap; font: 400 24px/1 var(--display); will-change: transform; text-shadow: 2px 0 0 var(--ink), -2px 0 0 var(--ink), 0 2px 0 var(--ink), 0 -2px 0 var(--ink), 1.5px 1.5px 0 var(--ink), -1.5px 1.5px 0 var(--ink), 1.5px -1.5px 0 var(--ink), -1.5px -1.5px 0 var(--ink), 0 4px 0 var(--ink); } @media (max-height: 500px), (max-width: 700px) { #pops b { font-size: 19px; } }`;
  document.head.append(css);
  const box = document.createElement("div");
  box.id = "pops";
  box.setAttribute("aria-hidden", "true");
  $("stage").after(box);
  const pops = Array.from({ length: 10 }, () => {
    const el = document.createElement("b");
    box.append(el);
    return { el, x: 0, y: 0, z: 0, born: -9, on: false };
  });
  function text(x, y, z, s, color = "#ffc93c") {
    let q = pops[0],
      up = 0;
    for (const o of pops) {
      if (o.born < q.born) q = o;
      if (o.on && now - o.born < 0.5 && (o.x - x) ** 2 + (o.z - z) ** 2 < 2) up += 0.34;
    }
    q.x = x;
    q.y = y + up;
    q.z = z;
    q.born = now;
    q.on = true;
    q.el.textContent = s;
    q.el.style.color = typeof color === "number" ? "#" + color.toString(16).padStart(6, "0") : color;
  }
  function drawPops() {
    for (const o of pops) {
      if (!o.on) continue;
      const u = (now - o.born) / 1.1;
      if (u >= 1) {
        o.on = false;
        o.el.style.visibility = "hidden";
        continue;
      }
      tmp.set(o.x, o.y + (calm ? 0.3 : (1 - (1 - u) ** 3) * 0.75), o.z).project(cam);
      const s = calm ? 1 : u < 0.12 ? 0.5 + (u / 0.12) * 0.75 : 1 + 0.25 * Math.max(0, 1 - (u - 0.12) * 7);
      o.el.style.visibility = tmp.z < 1 ? "visible" : "hidden";
      o.el.style.opacity = u > 0.7 ? (1 - u) / 0.3 : 1;
      o.el.style.transform = `translate(${(((tmp.x + 1) / 2) * VW).toFixed(1)}px, ${(((1 - tmp.y) / 2) * VH).toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(2)})`;
    }
  }

  // ---------- fireworks: a spark climbs with a tail and bursts into a ball of light that hangs and falls ----------
  const rockets = [],
    NIGHTS = ["#ffd35c", "#ff6f91", "#6fd3ff", "#9dff8a", "#c79bff", "#ff9a4a"];
  function firework(x, y, z, color) {
    if (rockets.length > 5) return;
    const p = RIG.position;
    rockets.push({
      x,
      y,
      z,
      c: color || NIGHTS[Math.floor(Math.random() * NIGHTS.length)],
      t: 0,
      g: floorAt(x, z, y),
      id: "sky" + turnN,
    });
    SFX.firework(Math.hypot(x - p.x, y - p.y, z - p.z));
  }
  function fly1(dt) {
    for (let i = rockets.length; i--;) {
      const o = rockets[i],
        u = (o.t += dt) / 0.62;
      if (u < 1) {
        trail1(o.x + Math.sin(o.t * 21) * 0.12, lerp(o.g, o.y, 1 - (1 - u) ** 2), o.z, "#ffe9b0", 0.09, o.id, 0.45);
        continue;
      }
      rockets.splice(i, 1);
      const n = calm ? 14 : LOW ? 34 : 56,
        c = hue(o.c),
        w = hue("#fffbe8"),
        v = 7 + Math.random() * 3;
      for (let k = 0; k < n; k++) {
        const h = 1 - (2 * (k + 0.5)) / n,
          r = Math.sqrt(1 - h * h),
          a = k * 2.4;
        emit(
          SPARK,
          o.x,
          o.y,
          o.z,
          Math.sin(a) * r * v,
          h * v + 1,
          Math.cos(a) * r * v,
          1.1 + Math.random() * 0.7,
          0.3,
          k % 5 ? c : w,
          2.6,
          1.7,
        );
      }
    }
  }

  // what the others call; "told" keeps the automatic effects from doubling one that was already asked for in this frame
  let told = -1;
  const tell1 = f => (x, y, z, a, b) => {
    if (Math.hypot(x - RIG.position.x, z - RIG.position.z) < 2) told = turnN;
    f(x, y, z, a, b);
  };
  const PO = {};
  Object.assign(FX, {
    puff: tell1((x, y, z, o = NONE) => {
      PO.n = o.n;
      PO.up = o.up;
      PO.size = (o.size || 0.28) * 0.5;
      PO.color = o.color || DUST[SND.ground];
      puff(x, y, z, PO);
    }),
    ring: tell1((x, y, z, c) => shockRing(x, y, z, c)),
    splash: tell1(splash),
    spark,
    leaf,
    text,
    shake,
    kick,
    slow,
    firework,
    trail: (x, y, z, c, w) => trail1(x, y, z, c, w),
  });

  // ---------- watching Emma: every step, jump, landing, skid and dash gets its answer ----------
  const DUST = { grass: "#f4f0c4", sand: "#fbeec6", dirt: "#f3d9b0", stone: "#f2efe8", wood: "#f3dfbd", water: "#e9fbff" },
    LEAVES = {
      hills: ["#ffd84a", "#ff8fb0", "#8fbf4a"],
      city: ["#8fd05a", "#ffb3cf", "#d9e86a"],
      tokyo: ["#ffb3cf", "#ffd3e2", "#ff8fb8"],
    },
    GLOW = { hills: "#fff0b8", city: "#ffffff", tokyo: "#8fe9ff" };
  function groundKind(p) {
    if (room) return "wood";
    const g = groundH(p.x, p.z),
      f = floorAt(p.x, p.z, p.y);
    if (f > g + 0.12) return p.x < -60 ? "wood" : "stone";
    if (g < -0.12) return "water";
    if (p.x > 700) return p.x > 8000 ? "stone" : "dirt";
    const T = homeGround().image,
      i =
        (Math.floor(((p.z - BOUND.z0) / BOUND.d) * T.height) * T.width + Math.floor(((p.x - BOUND.x0) / BOUND.w) * T.width)) * 4;
    return T.data[i] > 127 ? (T.data[i + 2] < 60 ? "dirt" : "stone") : g < 0.55 ? "sand" : "grass";
  }
  const was = { x: 0, y: 0, z: 0, flying: false, vy: 0, fall: 0, speed: 0, foot: 0, wet: false, air: 0, wake: 0, v: 0, turn: 0 };
  function watch(dt) {
    const p = RIG.position,
      dx = p.x - was.x,
      dy = p.y - was.y,
      dz = p.z - was.z,
      d = Math.hypot(dx, dy, dz),
      flat1 = Math.hypot(dx, dz);
    was.x = p.x;
    was.y = p.y;
    was.z = p.z;
    if (busy || !ready || d > 5 || dt <= 0) {
      was.flying = flying;
      was.speed = speed;
      was.v = 0;
      return;
    }
    was.v += (d / dt - was.v) * ease(12, dt);
    const drive = DRIVE.now,
      v = was.v,
      s = Math.sin(rotY),
      c = Math.cos(rotY),
      here1 = here && GLOW[here.id] ? here.id : "hills",
      quiet = told === turnN,
      kind = (SND.ground = groundKind(p)),
      col = DUST[kind],
      big = riding ? 1.35 : 1;
    fast += (smooth(11.5, 19, v) - fast) * ease(5, dt);
    if (!drive && !swimming) {
      if (flying && !was.flying) {
        was.fall = 0;
        if (vy > 1 && !quiet) puff(p.x, p.y, p.z, { n: 5, color: col, size: 0.1 * big, up: 0.3 });
      } else if (flying && vy > was.vy + 2.2 && was.air > 0.06) {
        if (!quiet) {
          shockRing(p.x, p.y - 0.1, p.z, GLOW[here1], 0.85);
          puff(p.x, p.y, p.z, { n: 4, color: "#ffffff", size: 0.09, up: -0.6 });
        }
        was.fall = 0;
      }
      if (flying) was.fall = Math.min(was.fall, vy);
      if (!flying && was.flying) {
        const hard = clamp((-was.fall - 7) / 12, 0, 1),
          at = p.y;
        if (!quiet) {
          puff(p.x, at, p.z, { n: 5 + hard * 9, color: col, size: (0.1 + hard * 0.13) * big, up: 0.35 + hard * 0.5 });
          if (hard > 0.3) shockRing(p.x, at, p.z, GLOW[here1], 1 + hard * 1.4);
        }
        if (hard > 0.4) {
          SFX.thud();
          shake(0.2 + hard * 0.4);
          BUZZ(15 + hard * 20);
        }
      }
      if (!flying) {
        const f = Math.floor(phase / Math.PI);
        if (f !== was.foot && speed > 1.4) {
          const side = f % 2 ? 0.1 : -0.1,
            x = p.x + c * side + s * 0.12, // where the shoe comes down, see emma/feet.js
            z = p.z - s * side + c * 0.12,
            run = smooth(3, 10, speed);
          if (kind === "water") {
            splash(x, -0.36, z, 0.35);
          } else if (run > 0.1 || kind === "sand")
            puff(x, p.y, z, { n: 1 + run * 3, color: col, size: (0.055 + run * 0.06) * big, up: 0.35 });
          if (speed > 7 && kind === "grass" && !calm) leaf(x, p.y + 0.12, z, LEAVES[here1][f % 3 < 0 ? 0 : f % 3], 2);
        }
        was.foot = f;
        const bend = Math.abs(turnTo(rotY, heading));
        if ((speed > 4 && bend > 1.5) || (was.speed > 5.2 && speed < was.speed - 14 * dt && speed > 2)) {
          if ((was.turn += dt) > 0.035) {
            was.turn = 0;
            puff(p.x + s * 0.2, p.y, p.z + c * 0.2, { n: 2, color: col, size: 0.1 * big, up: 0.5 });
          }
        }
        if (speed > was.speed + 2.6 && speed > 7 && !quiet) {
          puff(p.x - s * 0.3, p.y, p.z - c * 0.3, { n: 9, color: col, size: 0.14 * big, up: 0.5 });
          shockRing(p.x, p.y, p.z, GLOW[here1], 1.1);
          kick(6);
        }
      }
    }
    was.air = flying && !drive ? was.air + dt : 0;
    const afloat = swimming || (drive && p.y < 0.1 && landDist(p.x, p.z) < -3);
    if (afloat !== was.wet && !quiet) splash(p.x, -0.38, p.z, clamp(v / 3, 0.8, 2));
    was.wet = afloat;
    if (afloat && v > 0.8 && (was.wake += dt * (1 + v * 0.35)) > 0.42) {
      was.wake = 0;
      ripple(p.x - s * 0.5, -0.4, p.z - c * 0.5, 0.8 + v * 0.12);
      for (const k of [-1, 1])
        emit(
          DROP,
          p.x + c * k * 0.35,
          -0.36,
          p.z - s * k * 0.35,
          c * k * (0.8 + v * 0.12) - s * 0.4,
          1 + v * 0.12,
          -s * k * (0.8 + v * 0.12) - c * 0.4,
          0.5,
          0.05 + v * 0.003,
          hue("#e9fbff"),
          9.8,
          0.6,
        );
    }
    // ribbons: from the shoes when running very fast, from both hands in the air
    let fed = false;
    for (const q of rib.all) if (q.fed === turnN && Math.hypot(q.x - p.x, q.z - p.z) < 1.6) fed = true;
    const soar = was.air > 0.75 && flat1 / dt > 3.5;
    if (!fed && !drive && !swimming && !calm) {
      if (soar)
        for (const k of [-1, 1]) trail1(p.x + c * k * 0.46, p.y + 0.86, p.z - s * k * 0.46, GLOW[here1], 0.032, "hand" + k, 0.7);
      else if (!flying && speed > (riding ? 11 : 9.5))
        for (const k of [-1, 1])
          trail1(p.x + c * k * 0.11 - s * 0.15, p.y + 0.16, p.z - s * k * 0.11 - c * 0.15, GLOW[here1], 0.045, "foot" + k, 0.38);
    }
    if (was.air > 0.5 || v > 12) SFX.wind(smooth(5, 26, v) * 0.9 + (was.air > 0.75 ? 0.12 : 0));
    const want = SND.hot || race.on ? 1 : clamp(smooth(4, 12, v), 0.12, 1);
    SND.energy += (want - SND.energy) * ease(want > SND.energy ? 1.6 : 0.28, dt);
    SND.air += ((was.air > 0.75 ? 1 : 0) - SND.air) * ease(1.5, dt);
    was.flying = flying;
    was.vy = vy;
    was.speed = speed;
  }

  // ---------- light: each place keeps its own, or shows the one you choose. The hills and the country drift a little towards evening and back; the city stays at midday and Tokyo at night ----------
  const live = [...ENVS, OPEN],
    own = e => {
      const o = {};
      for (const k in e) o[k] = [...e[k]];
      return o;
    },
    BASE = live.map(own),
    CYCLE = 420;
  for (const e of live) Object.assign(e, own(e)); // own copies: rgbOf hands out one shared array per colour
  const MOODS = {
    morning: flat(PLACES[0].env),
    noon: flat(COUNTRY),
    sunset: flat({
      top: "#5a4a94",
      low: "#ff9a62",
      haze: "#ee9a86",
      hemi: ["#ffd0b8", "#6d5f62", 0.84],
      key: ["#ff9d62", 2.05],
      fill: ["#a99cf0", 0.55],
      sun: [-0.72, 0.3, 0.5],
      night: 0.4,
      day: 0.86,
      deep: "#30548c",
      shallow: "#d99a94",
      cloud: "#ffab8f",
      bits: "#ffd08a",
    }),
    night: flat({
      top: "#0b1236",
      low: "#2c3f7a",
      haze: "#25305e",
      hemi: ["#93a6e2", "#3f4a5a", 0.8],
      key: ["#b4c6ff", 0.9],
      fill: ["#7f9cff", 0.3],
      sun: [0.4, 0.7, -0.5],
      night: 1,
      day: 0.45,
      deep: "#0a1a44",
      shallow: "#28507a",
      cloud: "#46507e",
      bits: "#fff0a0",
    }),
  };
  const SKY = {
    now: "auto",
    names: ["auto", ...Object.keys(MOODS)],
    set(name) {
      if (SKY.names.includes(name)) {
        SKY.now = name;
        skyT = 0;
      }
      return SKY.now;
    },
  };
  let skyT = 0,
    dayT = 0;
  function shadeSky(dt) {
    dayT += dt;
    if ((skyT -= dt) > 0) return;
    skyT = 0.1;
    const evening = SKY.now === "auto" ? 0.25 * (0.5 - 0.5 * Math.cos((dayT / CYCLE) * TAU)) ** 1.5 : 1,
      M = MOODS[SKY.now === "auto" ? "sunset" : SKY.now],
      k = ready ? 0.09 : 1;
    ownSun += ((SKY.now === "auto" || SKY.now === "noon" ? 1 : 0) - ownSun) * k;
    for (let i = 0; i < live.length; i++) {
      const w = SKY.now === "auto" && PLACES[i] && PLACES[i].id !== "hills" ? 0 : evening;
      for (const q in live[i]) {
        const a = live[i][q],
          b = BASE[i][q],
          m = M[q];
        for (let j = 0; j < a.length; j++) a[j] += (b[j] + (m[j] - b[j]) * w - a[j]) * k;
      }
    }
  }

  // ---------- weather: petals over Tokyo, a rainbow by day, a shooting star by night, clouds and glare up high ----------
  const sheet = (geo, uniforms, vertexShader, fragmentShader, order) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = order;
    scene.add(m);
    return m;
  };
  const rainbow = (inner, width) => sheet(
    new THREE.RingGeometry(inner, inner + width, 72, 1, 0, Math.PI),
    { k: { value: 0 } },
    `varying float vR; void main(){ vR = (length(position.xy) - ${inner}.) / ${width}.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform float k; varying float vR; void main(){ vec3 c = clamp(abs(mod(vR * 4.6 + vec3(4.8, 2.8, .8), 6.) - 3.) - 1., 0., 1.); gl_FragColor = vec4(c, k * .2 * smoothstep(0., .3, vR) * smoothstep(1., .7, vR)); }`,
    -6,
  );
  // A small one for the island, and one for Malta as wide as in nature: 42 degrees around the point opposite the sun.
  const FAR = 215,
    bow = rainbow(58, 9),
    maltaBow = rainbow(185, 11);
  const glare = sheet(
    new THREE.PlaneGeometry(1, 1),
    { k: { value: 0 }, c: U.uSunCol },
    `varying vec2 vU; void main(){ vU = uv * 2. - 1.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * 190.; gl_Position = projectionMatrix * p; }`,
    `uniform float k; uniform vec3 c; varying vec2 vU; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(c, k * d * d * .6); }`,
    7,
  );
  // The close fly-through clouds use soft billboards. Their centres and
  // radii still drive the same flight interaction as the original cloud bank.
  const PUFFY = LOW ? 8 : 13,
    SPAN = 130,
    puffy = (() => {
      const mist = canvasTex(
        256,
        128,
        ctx => {
          const random = mulberry32(21);
          for (let i = 0; i < 100; i++) {
            const u = (random() - 0.5) * 175,
              r = (16 + random() * 25) * (1 - Math.abs(u) / 200);
            const x = 128 + u,
              y = 72 - random() * r + Math.abs(u) * 0.09;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, "rgba(255,255,255,.32)");
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
          }
        },
        false,
      );
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { mist: { value: mist }, tint: U.uCloudTint },
        vertexShader: `varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 p = modelViewMatrix * instanceMatrix[3];
        p.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * p;
      }`,
        fragmentShader: `varying vec2 vUv; uniform vec3 tint; uniform sampler2D mist;
      void main() {
        float density = texture2D(mist, vUv).a;
        gl_FragColor = vec4(tint * (.72 + .32 * vUv.y), .81 * density);
      }`,
      });
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 3), mat, PUFFY);
      m.frustumCulled = m.visible = false;
      scene.add(m);
      return { m, gone: new Float32Array(PUFFY).fill(-99) };
    })();
  const sky1 = { petals: 0, next: 9, drop: 0, bow: 0, bowAt: 70, star: 0, starAt: 6, a: 0 };
  function weather(dt, t) {
    const p = RIG.position,
      night = U.uNight.value,
      inTokyo = here && here.id === "tokyo" && rectDist(p.x, p.z, here) < 4;
    sky1.next -= dt;
    if (inTokyo && sky1.next < 0) {
      sky1.petals = 24;
      sky1.next = 85 + Math.random() * 40;
    }
    if (sky1.petals > 0 && inTokyo && !room) {
      sky1.petals -= dt;
      sky1.drop += dt * (calm ? 2 : LOW ? 20 : 30) * smooth(0, 4, sky1.petals);
      const c = Math.sin(view.az) * -3,
        d = Math.cos(view.az) * -3;
      while (sky1.drop > 1) {
        sky1.drop--;
        emit(
          LEAF,
          p.x + c + rnd1() * 4.6,
          p.y + 2.4 + Math.random() * 1.8,
          p.z + d + rnd1() * 4.6,
          0.5 + rnd1() * 0.3,
          -0.2,
          rnd1() * 0.4,
          3.8,
          0.075 + Math.random() * 0.045,
          hue(LEAVES.tokyo[Math.floor(Math.random() * 3)]),
          1.5,
          1.6,
        );
      }
    }
    if (dayT > sky1.bowAt) {
      sky1.bowAt = dayT + 210;
      sky1.bow = 45;
      sky1.a = Math.atan2(-U.uSun.value.x, -U.uSun.value.z);
    }
    sky1.bow = Math.max(0, sky1.bow - dt);
    const k = p.x > 8000 ? 0 : smooth(0, 6, sky1.bow) * smooth(45, 39, sky1.bow) * (1 - smooth(0.1, 0.5, night));
    bow.visible = k > 0.01;
    if (bow.visible) {
      bow.material.uniforms.k.value = k;
      bow.position.set(p.x + Math.sin(sky1.a) * 215, -9, p.z + Math.cos(sky1.a) * 215);
      bow.rotation.y = sky1.a;
    }
    // In Malta a shower must just be over, with the streets still wet and the sun back, and not too high.
    const { wet, rain, cover } = WEATHER.now,
      sun = U.uSun.value,
      after = smooth(0.3, 0.6, wet) * (1 - smooth(0, 0.2, rain)) * (1 - smooth(0.3, 0.75, cover)),
      shown = p.x > 8000 ? 0.6 * after * smooth(0.66, 0.5, sun.y) * smooth(0.02, 0.12, sun.y) * (1 - smooth(0.3, 0.7, night)) : 0;
    maltaBow.visible = shown > 0.01;
    if (maltaBow.visible) {
      const flat = Math.hypot(sun.x, sun.z);
      maltaBow.material.uniforms.k.value = shown;
      maltaBow.position.set(p.x - (sun.x / flat) * FAR, p.y + 1.5 - (sun.y / flat) * FAR, p.z - (sun.z / flat) * FAR);
      maltaBow.rotation.y = Math.atan2(-sun.x, -sun.z);
    }
    sky1.starAt -= dt;
    if (night > 0.6 && !calm && sky1.starAt < 0) {
      sky1.starAt = 11 + Math.random() * 14;
      sky1.star = 0.85;
      sky1.sa = view.az + Math.PI + rnd1() * 0.5;
      sky1.sd = rnd1() < 0 ? -1 : 1;
    }
    if (sky1.star > 0) {
      sky1.star -= dt;
      const u = 1 - sky1.star / 0.85,
        a = sky1.sa + (u - 0.5) * 0.42 * sky1.sd,
        e = 0.3 - u * 0.17;
      trail1(p.x + Math.sin(a) * 230, p.y + e * 230, p.z + Math.cos(a) * 230, "#fff6dc", 1.5, "star", 0.45);
    }
    const high = smooth(11, 18, p.x > 700 ? p.y - groundH(p.x, p.z) : p.y);
    glare.visible = false;
    if (high > 0.02 && night < 0.5) {
      cam.getWorldDirection(tmp);
      const g = Math.max(0, tmp.dot(U.uSun.value));
      if (g > 0.3) {
        glare.visible = true;
        glare.material.uniforms.k.value = high * smooth(0.3, 1, g);
        glare.position.copy(cam.position).addScaledVector(U.uSun.value, 260);
      }
    }
    puffy.m.visible = high > 0.02;
    if (puffy.m.visible) {
      for (let i = 0; i < PUFFY; i++) {
        const s0 = 2.4 + hash2(i, 5) * 2.6,
          wrap = (a, o) => {
            const q = (a - o) % SPAN;
            return o + (q < 0 ? q + SPAN : q) - SPAN / 2;
          },
          x = wrap(hash2(i, 1) * SPAN + t * 0.7, p.x),
          z = wrap(hash2(i, 2) * SPAN, p.z),
          y = (p.x > 700 ? Math.max(0, groundH(x, z)) : 0) + 29 + hash2(i, 3) * 11,
          d = Math.hypot(x - p.x, z - p.z);
        if (d < s0 * 1.7 && Math.abs(y - p.y - 0.6) < s0 * 0.9 && now - puffy.gone[i] > 9) {
          puffy.gone[i] = now;
          puff(p.x, p.y + 0.4, p.z, { n: 14, color: "#ffffff", size: 0.42, up: 0.3 });
          SFX.whoosh();
        }
        const s = Math.max(
          0.001,
          s0 * high * smooth(SPAN / 2, SPAN / 2 - 14, d) * smooth(0.12, 0, now - puffy.gone[i]) +
            s0 * high * smooth(SPAN / 2, SPAN / 2 - 14, d) * smooth(7, 9, now - puffy.gone[i]),
        );
        mtx.compose(tmp.set(x, y, z), quat.setFromAxisAngle(UP, i * 1.7), siz.set(s, s, s));
        puffy.m.setMatrixAt(i, mtx);
      }
      puffy.m.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- Emma's life: looking at things, small habits when nothing happens, a jump of joy ----------
  const life = { still: 0, yaw: 0, nod: 0, seen: 0, tx: 0, ty: 0, tz: 0, has: false, joy: 0, act: -1, u: 0, wait: 5, d: 0.016 };
  const CHEER = () => {
    if (!action && !dance.on) life.joy = 1;
  };
  function notice(p) {
    // the closest interesting thing in front of Emma: the capybara, people, coins
    let best = 5.5;
    life.has = false;
    const look = (x, y, z, k = 1) => {
      const d = Math.hypot(x - p.x, z - p.z) * k;
      if (d < best && d > 0.5 && Math.abs(turnTo(rotY, Math.atan2(x - p.x, z - p.z))) < 1.9) {
        best = d;
        life.has = true;
        life.tx = x;
        life.ty = y;
        life.tz = z;
      }
    };
    if (SAVE.friend && !riding) look(pal.x, pal.y + 0.75, pal.z, 1.5);
    for (const w of WALKERS) if (w.x !== undefined) look(w.x, w.y + 1.05, w.z);
    for (const q of CAPYS) look(q[0], groundH(q[0], q[1]) + 0.5, q[1]);
    for (const q of COINS) if (q) look(q[0], q[1], q[2], 1.2);
    look(ball.x, ball.y, ball.z, 1.3);
  }
  const bell = u => smooth(0, 0.22, u) * smooth(1, 0.76, u);
  const HABITS = [
    (P, a, u) => {
      P.headY += Math.sin(u * TAU) * 0.75 * a;
      P.headX -= 0.06 * a;
      P.twist -= Math.sin(u * TAU) * 0.16 * a;
      P.brow += 0.3 * a;
    }, // looks left and right
    (P, a, u, t) => {
      for (const k of ["L", "R"]) {
        const s = k === "L" ? -1 : 1;
        mixArm(
          P.arms[k],
          { sx: -0.12, sz: s * (2.72 + 0.06 * Math.sin(t * 5)), ex: -0.2, ez: -s * 0.35, hy: s * 0.5, curl: 0.8, thumb: 0.6 },
          a,
        );
      }
      P.lean -= 0.1 * a;
      P.headX -= 0.16 * a;
      P.y += 0.022 * a;
      P.hipRoll += Math.sin(u * TAU) * 0.07 * a;
    }, // a long stretch
    (P, a, u, t) => {
      mixArm(P.arms.L, { sx: 0.5, sz: -0.22, ex: -0.35, ez: 0.42, curl: 0.8 }, a);
      mixArm(P.arms.R, { sx: 0.5, sz: 0.22, ex: -0.35, ez: -0.42, curl: 0.8 }, a);
      const b = Math.sin(t * 3.2);
      P.hipRoll += b * 0.07 * a;
      P.y += Math.abs(b) * 0.012 * a;
      P.headZ -= b * 0.08 * a;
      P.smile = 1;
    }, // hands behind the back, rocking
    (P, a, u, t) => {
      const s = life.yaw >= 0 ? "R" : "L";
      addWave(P, t, a, s);
      P.headY *= 1 - 0.55 * a;
    }, // waves at whoever is there
  ];
  const LIFE = {
    get a() {
      return 1;
    },
    set a(v) {
      /* always on; emma/poses.js runs it with the other poses */
    },
    pose(P, t) {
      const free = !action && !dance.on && !DRIVE.now,
        dt = life.d,
        p = RIG.position;
      if ((life.seen -= dt) < 0) {
        life.seen = 0.35;
        notice(p);
      }
      const yaw = life.has && free ? clamp(turnTo(rotY, Math.atan2(life.tx - p.x, life.tz - p.z)), -0.95, 0.95) : 0,
        nod =
          life.has && free ? clamp(-Math.atan2(life.ty - p.y - 1.05, Math.hypot(life.tx - p.x, life.tz - p.z)), -0.35, 0.38) : 0,
        w = 1 - 0.45 * clamp(speed / 4, 0, 1);
      life.yaw += (yaw * w - life.yaw) * ease(4.5, dt);
      life.nod += (nod * w - life.nod) * ease(4.5, dt);
      {
        const k = life.joy > 0 ? 0.3 : 1;
        P.headY += life.yaw * k;
        P.headX += life.nod * k;
      }
      P.twist -= life.yaw * 0.12;
      life.still = free && speed < 0.15 && !flying && !riding ? life.still + dt : 0;
      if (!life.still) {
        life.act = -1;
        life.wait = 5;
      } else if (life.act < 0 && (life.wait -= dt) < 0) {
        life.act =
          SAVE.friend && Math.hypot(pal.x - p.x, pal.z - p.z) < 3 && life.has && Math.random() < 0.4
            ? 3
            : Math.floor(Math.random() * 3);
        life.u = 0;
        if (life.act === 3) SFX.squeak();
      }
      if (life.act >= 0) {
        life.u += dt / (life.act === 2 ? 4.2 : 3);
        if (life.u >= 1) {
          life.act = -1;
          life.wait = 4 + Math.random() * 5;
        } else HABITS[life.act](P, bell(life.u), life.u, t);
      }
      if (life.joy > 0) {
        const u = 1 - life.joy,
          a = smooth(0, 0.12, u) * smooth(1, 0.8, u);
        life.joy = Math.max(0, life.joy - dt);
        for (const k of ["L", "R"]) {
          const s = k === "L" ? -1 : 1;
          mixArm(
            P.arms[k],
            { sx: -0.15, sz: s * 2.3, ex: -0.3, ez: s * 0.3 * Math.sin(t * 16), hy: s * 1.4, curl: 0, thumb: 0.3 },
            a,
          );
        }
        if (free) {
          P.eyes = a > 0.5 ? "happy" : P.eyes;
          P.smile = 1;
          P.headX -= 0.1 * a;
        }
        if (!calm && free && !flying && !riding) {
          const h = Math.abs(Math.sin(u * TAU));
          P.y += h * 0.2 * a;
          for (const k of ["L", "R"]) {
            P.legs[k].hx -= h * 0.5 * a;
            P.legs[k].kx += h * 1.1 * a;
          }
        }
      }
    },
  };
  for (const k of ["done", "star", "unlock", "win"]) {
    const f = SFX[k];
    SFX[k] = (...a) => {
      f(...a);
      CHEER();
    };
  }
  addEventListener("click", e => {
    if (e.target.closest("button, a.key") && !e.target.closest(".pad, .feet, #danceStop")) SFX.tick();
  });
  let dashed = 0;

  // ---------- every frame ----------
  let lastT = 0;
  ON.setup.push(() => {
    ACTS.push(LIFE);
  });
  ON.put.push(() => {
    was.x = 1e6;
    rib.end = dots.end = 0;
    fast = 0;
  });
  ON.step.push((dt, t) => {
    const real = clamp(t - lastT, 0, 0.1);
    lastT = t;
    now += dt;
    life.d = dt;
    if (slowT > 0) {
      slowT -= real;
      fxTime = 0.3;
    } else if (fxTime < 1) fxTime = Math.min(1, fxTime + real * 4.5);
    watch(dt);
    shadeSky(real);
    fly1(dt);
    if (MV.dashT > dashed) BUZZ(10);
    dashed = MV.dashT;
    weather(dt, t);
    ambience(real);
  });
  ON.draw.push((dt, t) => {
    FOGGY.uNow.value = now;
    dots.m.visible = now < dots.end;
    if (dots.hi >= 0) {
      dots.buf.updateRange.offset = dots.lo * 16;
      dots.buf.updateRange.count = (dots.hi - dots.lo + 1) * 16;
      dots.buf.needsUpdate = true;
      dots.lo = MAXN;
      dots.hi = -1;
    }
    rib.m.visible = now < rib.end;
    if (rib.dirty) {
      rib.buf.needsUpdate = true;
      rib.dirty = false;
    }
    dash.visible = fast > 0.03 && !calm && !room;
    dash.material.uniforms.k.value = fast;
    if (shaken > 0.01) {
      const k = shaken * shaken;
      shaken = Math.max(0, shaken - dt * 1.9);
      cam.position.x += Math.sin(t * 57) * 0.16 * k;
      cam.position.y += Math.sin(t * 71 + 1) * 0.14 * k;
      cam.position.z += Math.sin(t * 63 + 2) * 0.16 * k;
      cam.rotateZ(Math.sin(t * 49 + 3) * 0.035 * k);
      cam.updateMatrixWorld();
    }
    if (Math.abs(fxFov) > 0.04) {
      const f = cam.fov;
      cam.fov = f + fxFov;
      cam.updateProjectionMatrix();
      cam.fov = f;
      kicked = true;
      fxFov *= 1 - ease(5.5, dt);
    } else if (kicked) {
      kicked = false;
      fxFov = 0;
      cam.updateProjectionMatrix();
    }
    drawPops();
    turnN++;
  });
  return SKY;
})();
