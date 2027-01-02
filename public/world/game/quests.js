// The reason to play: coins, stars, challenges, rivals, combos, unlocks, hints and the goals screen.
// Loaded right after emma/camera.js.
"use strict";
const QUESTS = (() => {
  // everything inside is private; the names other files use are listed at the end
  // ---------- numbers to tune: top speeds in metres a second, and what each medal takes ----------
  const host = FRIENDS[FESTA_HOST];
  const TOP = { run: 6, sprint: 9, wheels: 13, glide: 8.5, fly: 12.5 };
  const PAR = {
    // [gold, silver, bronze]
    // routes: seconds = length of the route / top speed x these
    wheels: { by: "wheels", x: [1.35, 2, 4.4] },
    glide: { by: "glide", x: [0.85, 1.15, 3.4] },
    night: { by: "fly", x: [0.75, 1.1, 3.2] },
    // seconds
    tag: { s: [6, 15, 45] },
    hide: { s: [12, 28, 90] },
    steps: { s: [16, 26, 120] },
    tumble: { s: [5, 11, 30] },
    // how many before the time runs out
    plaza: { n: [62, 42, 15], time: 25 },
    football: { n: [9, 6, 2], time: 40 },
    // out of a hundred
    dance: { n: [97, 80, 50] },
    sing: { n: [88, 70, 40] },
    band: { n: [100, 80, 40] },
    race: { place: [1, 2, 3], time: 90 }, // finishing place against the three rivals
  };
  // Speed of the rivals as a share of TOP.run, and how hard they chase from behind (half as hard, they wait when in front)
  const RIVAL = { pace: [1.82, 1.55, 1.15], band: 0.7 };
  const ROCKET = 12,
    HOLD = 1.2,
    PRIZE = [0, 5, 10, 20]; // seconds of rocket flight and of "Ready"; coins for each medal

  const asked = id => SAVE.told.includes("a:" + id),
    can = g => !(g.lock > stars()) && !((g.fly || g.need === "fly") && !has("fly")) && (!g.when || g.when()),
    canDo = g => !isDone(g.id) && can(g); // is a light within reach now
  // ---------- challenges: they start at the ring at `at` ([x, z, facing]) ----------
  const TRIALS = [
    {
      id: "football",
      place: "hills",
      name: "Shoot-out",
      about: "Score past Dion's keeper. A hoop counts double.",
      kind: "shoot",
      at: [-108.4, -8, 1.57],
    },
    {
      id: "tag",
      place: "hills",
      name: "Capybara tag",
      about: "Five capybaras, one Emma. Touch them all.",
      kind: "tag",
      at: [-126.6, 6.4, 0.6],
      c: [-124, 5],
      r: 12,
      many: 5,
    },
    {
      id: "tumble",
      place: "hills",
      name: "Big strike",
      about: "Knock down all 28 pins.",
      kind: "pins",
      at: [-94.6, 6.6, -1.57],
      c: [-101, 6.6],
    },
    {
      id: "glide",
      place: "hills",
      name: "Lookout glide",
      about: "Jump off the lookout and glide through the hoops.",
      kind: "rings",
      lock: 3,
      need: "glide",
      big: 2,
      at: [-149.6, -14.4, 1.35],
      abs: true,
      pts: [[-144, 9, -13], [-136, 7.6, -11.4], [-128, 6, -10], [-120, 4.2, -9], [-113, 2.8, -8]],
    },
    {
      id: "race",
      place: "hills",
      name: "Island race",
      about: "Race three rivals from the village to the Tokyo crossing. Pink arrows push you on.",
      kind: "race",
      at: [-98.6, 20.2, 1.85],
      big: 1.9,
      pts: [
        [-86, 14], [-70, 6], [-56, 3], [-40, 0], [-24, 0], [-6, 7.6], [12, 7], [20, 3], [46, 0], [58, 4], [66, 8], [82, 4],
        [101, 3.4], [118, 4],
      ],
    },
    {
      id: "plaza",
      place: "city",
      name: "Raining coins",
      about: "Catch as many coins as you can in 25 seconds.",
      kind: "rush",
      at: [-4.6, 1.6, -1.8],
      c: [-12, 1],
      r: 9.5,
    },
    {
      id: "wheels",
      place: "city",
      name: "Ring road",
      about: "One lap of the ring road on wheels. Mind the cars coming the other way.",
      kind: "rings",
      wheels: true,
      big: 2.7,
      at: [2, 17.6, 1.57],
      pts: [
        [12, 1.4, 17.8], [24, 1.4, 17.8], [30, 1.4, 12], [30, 1.4, 0], [30, 1.4, -12], [23, 1.4, -18], [10, 1.4, -18],
        [-4, 1.4, -18], [-18, 1.4, -18], [-30, 1.4, -12], [-30, 1.4, 0], [-30, 1.4, 12], [-22, 1.4, 17.8], [-6, 1.4, 17.8],
      ],
    },
    {
      id: "steps",
      place: "city",
      name: "Sky steps",
      about: "Hop up the wooden discs to the star. If you fall, you go on from the last disc.",
      kind: "climb",
      at: [56, -7.8, Math.PI],
    },
    {
      id: "dance",
      place: "tokyo",
      name: "Arrow dance",
      about: "Hit the arrows on the beat.",
      kind: "dance",
      at: [121.4, -5.5, -1.57],
    },
    {
      id: "band",
      place: "city",
      name: "Echo",
      about: "Theo plays, you play it back.",
      kind: "band",
      at: [-15.2, 8.1, 0],
      face: 2.5,
      cam: 2.45,
    },
    {
      id: "sing",
      place: "tokyo",
      name: "Karaoke",
      about: "Hold to sing higher, let go to sing lower.",
      kind: "sing",
      at: [102.6, -1.8, 0.2],
      cam: 0.3,
    },
    {
      id: "hide",
      place: "tokyo",
      name: "Hide and seek",
      about: "Five pups are hiding near the crossing. Listen for the squeaks.",
      kind: "hide",
      at: [114.4, 5.4, 1.2],
      spots: [
        [122.6, 20, 1], [115.6, -10.6, 2], [130.6, 7.4, 3], [104.8, 1.2, 4], [128.2, 23.6, 3], [96.8, 7.2, 1], [120.6, -9.4, 0],
      ],
      many: 5,
    },
    {
      id: "night",
      place: "tokyo",
      name: "Night flight",
      about: "Fly over the neon roofs.",
      kind: "rings",
      need: "fly",
      big: 2.6,
      abs: true,
      at: [147.4, 7.6, -1.57],
      pts: [
        [138, 7, 4.4], [126, 9.5, 4], [118, 13, -6], [108, 17, -15], [94, 16, -8], [84, 14, 4], [92, 17, 16], [106, 20, 26],
        [120, 16, 27], [132, 18, 16], [144, 13, 8], [154, 9, 4],
      ],
    },
  ];
  const trialOf = id => TRIALS.find(T => T.id === id);
  // lights that hang in the air: touch them. look also gives the first taste of flying
  const FINDS = [
    {
      id: "first",
      place: "hills",
      name: "First light",
      about: "Bounce on the trampoline and jump again in the air.",
      at: [-113, 4.4, 3.6],
      r: 2.8,
    },
    {
      id: "look",
      place: "hills",
      name: "Yuzu rocket",
      about: "The light on top of the lookout. Hold on tight!",
      at: [-152.6, 10, -14.6],
      r: 1.9,
    },
    {
      id: "tower",
      place: "city",
      name: "Top of the tower",
      about: "The light on the tallest roof in the city. You will need to fly.",
      fly: true,
      at: [26.8, 25.4, -28.4],
      r: 3,
    },
  ];
  // Only the guide moves. The actual pickup stays suspended beyond the trampoline.
  const firstBounce = [-113, 9.6];
  const jumpingForLight = () => flying || Math.hypot(RIG.position.x - firstBounce[0], RIG.position.z - firstBounce[1]) < 0.85;
  for (const F of FINDS)
    GOALS.push({
      ...F,
      need: 1,
      have: () => 0,
      how: () => (F.id !== "first" ? F.name : jumpingForLight() ? "Jump again in midair" : "Run onto the trampoline"),
      at: () => (F.id === "first" && !jumpingForLight() ? firstBounce : [F.at[0], F.at[2]]),
    });
  for (const T of TRIALS)
    GOALS.push({
      ...T,
      fly: T.need === "fly",
      how: () => `${T.name}`,
      need: 1,
      have: () => +!!SAVE.medals[T.id],
      at: () => T.at,
    });
  {
    const order = [
      "first", "friend", "tumble", "look", "football", "tag", "glide", "pao", "race", "coffee", "plaza", "band", "wheels",
      "steps", "dance", "sing", "hide", "tower", "photos", "pups", "night", "cave", "treasure", "fruit",
    ];
    GOALS.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }
  PLACES[0].at = [-113, 29.6, Math.PI]; // the opening looks straight down the first line of coins: pushing forward is enough
  BOUNCE.push([...firstBounce, 8.6]);
  NAV.push(
    [[-136, -2], [-140, -9], [-140.5, -18.5], [-140.5, -24.5], [-137, -26.4]],
    [[56, -7.8], [58, 4]],
    [[-126.6, 6.4], [-126, 8]],
    [[-94.6, 6.6], [-98, 20]],
  );

  const PARTY = 14,
    UNLOCKS = [
      { n: 3, id: "glide", name: "Pina's glider", text: ["Hold Space in the air to glide.", "Hold Jump in the air to glide."] },
      { n: 5, id: "magnet", name: "Coin magnet", text: ["Coins fly to you from far away."] },
      {
        n: FLYAT,
        id: "fly",
        name: "You can fly",
        text: ["Press Space twice, or F. Hold Space to climb.", "Tap Fly whenever you like."],
      },
      { n: 11, id: "jump", name: "Super jump", text: ["Every jump is much higher now."] },
      {
        n: PARTY,
        id: "party",
        name: "The festa can start",
        text: [`Go and tell ${host.name} in the village.`, `Go and tell ${host.name} in the village.`],
      },
      { n: 17, id: "sky", name: "Day and night", text: ["Choose the time of day in Goals."] },
      { n: 21, id: "energy", name: "Endless energy", text: ["Dash and fly as long as you like."] },
    ];
  const stars = () => SAVE.done.length,
    has = id => (id === "fly" && SAVE.fly) || stars() >= UNLOCKS.find(u => u.id === id).n,
    thumbs = matchMedia("(pointer: coarse)").matches,
    perInput = a => (thumbs && a[1]) || a[0];
  const quest = { age: 0, hush: 0, adrift: 0, on: null, S: null, freeze: false, keeper: 1.05, last: null, rocket: 0 },
    race = { on: false, t: 0 }; // race.on with race.t < 0 holds Emma still
  const parOf = T =>
    T.par ||
    (T.par = (() => {
      const P = PAR[T.id];
      if (P.place) return { v: P.place, time: P.time, low: true, unit: "place" };
      if (P.n) return { v: P.n, time: P.time || 1e6, unit: "" };
      if (P.s) return { v: P.s, time: P.s[2], low: true, unit: " s" };
      let L = 0,
        a = [T.at[0], 0, T.at[1]];
      for (const q of T.pts) {
        L += Math.hypot(q[0] - a[0], T.abs && a !== T.pts[0] && a[1] ? q[1] - a[1] : 0, q[2] - a[2]);
        a = q;
      }
      const v = P.x.map(k => Math.round((L / TOP[P.by]) * k));
      return { v, time: v[2], low: true, unit: " s" };
    })());
  const medalOf = (T, v) => {
    const P = parOf(T);
    for (let i = 0; i < 3; i++) if (P.low ? v <= P.v[i] : v >= P.v[i]) return 3 - i;
    return 0;
  };
  const MEDALS = ["No medal", "Bronze", "Silver", "Gold"],
    nth = n => ["", "1st", "2nd", "3rd", "4th"][n];
  const valueText = (T, v) =>
    T.kind === "race"
      ? nth(v) + " place"
      : ["dance", "sing", "band"].includes(T.kind)
        ? v + "%"
        : parOf(T).low
          ? v.toFixed(1) + " s"
          : T.kind === "shoot"
            ? v + (v === 1 ? " point" : " points")
            : v + " coins";

  const aimText = (T, i) => {
    const P = parOf(T),
      v = P.v[i];
    return P.unit === " s" ? v + P.unit : valueText(T, v);
  };

  // ---------- small things drawn many times: one draw call for each kind ----------
  const MAT_TINT = worldMaterial(function tint(s) {
    s.fragmentShader = s.fragmentShader.replace("diffuseColor.rgb *= vC.rgb;", "diffuseColor.rgb *= vC.rgb * vColor;");
  });
  const SHOW = {},
    TINT = {},
    tint = h => TINT[h] || (TINT[h] = new THREE.Color(...lin(h)));
  function kindOf(name, geo, mat, n) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.visible = false;
    m.max = n;
    if (mat !== MAT) m.setColorAt(0, tint("#ffffff"));
    scene.add(m);
    SHOW[name] = m;
  }
  function show(name, x, y, z, ry, s, col, sy = s) {
    const m = SHOW[name];
    if (m.count >= m.max) return;
    mtx.compose(tmp.set(x, y, z), quat.setFromAxisAngle(UP, ry), siz.set(s, sy, s));
    m.setMatrixAt(m.count, mtx);
    if (col) m.setColorAt(m.count, tint(col));
    m.count++;
  }
  function makeShow() {
    const W = "#ffffff";
    kindOf(
      "star",
      geoOf(b => {
        const f = b.n;
        b.room(12, 60);
        for (const s of [-1, 1]) b.v(0, 0, s * 0.16, 255, 255, 255, 128);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU,
            r = i % 2 ? 0.21 : 0.5;
          b.v(Math.sin(a) * r, Math.cos(a) * r, 0, i % 2 ? 225 : 250, i % 2 ? 225 : 250, i % 2 ? 225 : 250, ALWAYS);
        }
        for (let i = 0; i < 10; i++) {
          const p = f + 2 + i,
            q = f + 2 + ((i + 1) % 10);
          b.t(f + 1, q, p);
          b.t(f, p, q);
        }
      }),
      MAT_TINT,
      40,
    );
    kindOf(
      "spot",
      geoOf(b => {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU,
            c = ((i + 1) / 18) * TAU;
          b.beam([Math.sin(a) * 1.3, 0.1, Math.cos(a) * 1.3], [Math.sin(c) * 1.3, 0.1, Math.cos(c) * 1.3], 0.07, W, {
            glow: 128,
          });
        }
        for (let i = 0; i < 3; i++) chevron(b, 0, 0.09, -0.6 + i * 0.5, 0, 0.34, W, 128);
      }),
      MAT_TINT,
      12,
    );
    kindOf(
      "hoop",
      geoOf(b => {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU,
            c = ((i + 1) / 20) * TAU;
          b.beam(
            [Math.sin(a) * 1.25, Math.cos(a) * 1.25, 0],
            [Math.sin(c) * 1.25, Math.cos(c) * 1.25, 0],
            0.085,
            i % 4 < 2 ? W : "#ffd9a0",
            { glow: ALWAYS },
          );
        }
      }),
      MAT_TINT,
      6,
    );
    // A soft core keeps a mission visible without a hard cylinder across the view.
    const beam = new THREE.PlaneGeometry(1.12, 1).translate(0, 0.5, 0);
    const shaft = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; varying vec3 tint;
      void main() {
        vUv = uv;
        tint = sqrt(instanceColor);
        vec4 p = modelViewMatrix * instanceMatrix * vec4(0., position.y, 0., 1.);
        p.x += position.x * length(instanceMatrix[0].xyz) * (1. - .58 * uv.y);
        gl_Position = projectionMatrix * p;
      }`,
      fragmentShader: `varying vec2 vUv; varying vec3 tint;
      void main() {
        float x = 2. * vUv.x - 1.;
        float fade = smoothstep(0., .06, vUv.y) * pow(1. - vUv.y, 2.);
        gl_FragColor = vec4(tint, (.24 * exp(-16. * x * x) + .09 * exp(-4. * x * x)) * fade);
      }`,
    });
    kindOf("beam", beam, shaft, 24);
    SHOW.beam.renderOrder = 5;
    const coin = geoOf(b => {
      const N = 12,
        V = (r, z, a, c) => b.v(Math.sin(a) * r, Math.cos(a) * r, z, ...rgbOf(c), 90);
      b.room(300, 700);
      for (const s of [-1, 1])
        for (let i = 0; i < N; i++) {
          const a = (i / N) * TAU,
            c = ((i + 1) / N) * TAU,
            f = b.n;
          V(0.045, s * 0.03, a, "#a8680c");
          V(0.045, s * 0.03, c, "#a8680c");
          V(0.17, s * 0.04, a, "#ffc94a");
          V(0.17, s * 0.04, c, "#ffc94a");
          V(0.21, s * 0.025, a, "#e39417");
          V(0.21, s * 0.025, c, "#e39417");
          for (const [p, q, r] of [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5]])
            s > 0 ? b.t(f + p, f + q, f + r) : b.t(f + p, f + r, f + q);
        }
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU,
          c = ((i + 1) / N) * TAU;
        for (const [R, k] of [[0.21, 1], [0.045, -1]]) {
          const g = b.n;
          V(R, -0.027, a, "#b9720c");
          V(R, 0.027, a, "#b9720c");
          V(R, -0.027, c, "#b9720c");
          V(R, 0.027, c, "#b9720c");
          if (k > 0) {
            b.t(g, g + 1, g + 2);
            b.t(g + 1, g + 3, g + 2);
          } else {
            b.t(g, g + 2, g + 1);
            b.t(g + 1, g + 2, g + 3);
          }
        }
      }
    });
    kindOf("coin", coin, MAT, 120);
  }

  // ---------- coins ----------
  const GOT = new Set(),
    COINCELL = new Map(),
    coinNear = [];
  let coinsRead = 0,
    coinT = 0,
    chain = 0,
    chainT = 0,
    saveT = 0;
  const coinId = (x, y, z) => ((Math.round(x * 2) + 500) * 1000 + Math.round(z * 2) + 500) * 100 + clamp(Math.round(y), 0, 99);
  function readCoins() {
    for (; coinsRead < COINS.length; coinsRead++) {
      const [x, y, z, own] = COINS[coinsRead];
      if (!own && coinsRead % 4) continue;
      const k = keyOf(x, z),
        id = coinId(x, y, z),
        c = { x, y, z, X: x, Y: y, Z: z, id, back: GOT.has(id) ? 1e9 : 0, pull: 0, seen: 0 };
      COINCELL.has(k) ? COINCELL.get(k).push(c) : COINCELL.set(k, [c]);
    }
  }
  const clear = (x, z, y, r = 0.3) => {
    const q = { x, z };
    pushOut(q, y, r);
    return Math.abs(q.x - x) + Math.abs(q.z - z) < 0.01;
  };
  const lay = (x, y, z) => {
    COINS.push([x, y, z, true]);
    KEEP.push([x, z, 0.1]);
  };
  // a line of n coins over the ground from a to b; hop lifts the middle into an arc
  function coinLine(pts, gap = 1.5, hop = 0) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const T = L[L.length - 1],
      n = Math.max(1, Math.round(T / gap));
    for (let k = 0; k <= n; k++) {
      const s = (T * k) / n;
      let i = 1;
      while (i < L.length - 1 && L[i] < s) i++;
      const u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1),
        x = lerp(pts[i - 1][0], pts[i][0], u),
        z = lerp(pts[i - 1][1], pts[i][1], u),
        g = floorAt(x, z, 1.8);
      if (!hop && !clear(x, z, g)) continue;
      lay(x, Math.max(g, -0.35) + 0.55 + hop * 4 * (k / n) * (1 - k / n), z);
    }
  }
  const coinRing = (x, z, r, n, y, rise = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        X = x + Math.sin(a) * r,
        Z = z + Math.cos(a) * r;
      lay(X, y === null ? Math.max(groundH(X, Z), -0.35) + 0.55 : y + (rise * i) / n, Z);
    }
  };
  function layCoins() {
    coinLine([[-113, 21.4], [-113, 11.4]], 2);
    for (let i = 0; i < 4; i++) lay(-113, 3 + [0, 1.2, 1.5, 1][i], 8 - i * 1.8); // out of the yard, over the trampoline
    coinLine([[-114, -0.6], [-119.6, 2.4], [-126, 8]], 3);
    coinLine([[-136, -2], [-146, -4], [-151.4, -11]], 3.2); // to the pond and on to the lookout
    coinLine([[-101.5, 21.4], [-91, 16], [-80, 11]], 3.4);
    coinLine([[-70, 6], [-52, 2], [-31, 0.4]], 3.6); // the way to the city
    coinRing(-128, -34, 9, 8, null);
    coinRing(62, 22, 6, 6, null);
    coinRing(-96, -30, 7, 6, null);
    coinLine([[-90, 24], [-84, 34], [-80, 44]], 4);
    coinLine([[-68, 12], [-64, 24], [-60, 40], [-58, 54]], 4.5);
    coinRing(-58, 63, 3.6, 8, 7, 6);
    coinRing(-13, 0, 4.6, 7, null);
    coinLine([[12, 15], [12, 23]], 2.6, 1.2);
    coinLine([[-24, -14], [-6, -14]], 3.6);
    coinLine([[25, 6], [25, -8]], 3.5);
    coinLine([[50, 1.4], [58, 4], [73, 5]], 3.4);
    coinLine([[67, -2], [68, -26], [70, -53]], 5);
    coinLine([[80, 4], [101, 4]], 3);
    coinLine([[106, 4], [114, 4]], 2.7);
    coinLine([[118.6, 9], [118.6, 20]], 2.8);
    coinLine([[122, 4], [144, 4]], 3.2);
    coinLine([[148, 4], [157, 4]], 2.4);
    for (let i = 0; i < 7; i++) lay(70 - i * 7, 0.1, -57 - i * 5);
    coinRing(-122, 0, 16, 8, 13);
    coinRing(0, 0, 14, 8, 26);
    coinRing(118, 4, 18, 8, 18); // over the sea for swimmers, high up for flyers
  }
  function takeCoin(c, S) {
    chain = chainT > 0 ? Math.min(chain + 1, 24) : 0;
    chainT = 1.4;
    ENERGY.now = Math.min(ENERGY.max, ENERGY.now + 0.05);
    FX.spark(c.x, c.y, c.z, "#ffc93c", 4);
    SFX.coin(chain);
    if (S) return c.take();
    GOT.add(c.id);
    SAVE.coins.push(c.id);
    SAVE.purse++;
    saveT = saveT || 2;
    hud();
    $("fruit").classList.remove("bump");
    void $("fruit").offsetWidth;
    $("fruit").classList.add("bump");
    c.back = 1e9;
  }
  let coinT0 = 0,
    lifted = false;
  function liftCoins() {
    lifted = true;
    for (const l of COINCELL.values())
      for (let i = l.length; i--;) {
        const c = l[i],
          y = standAt(c.X, c.Z, c.Y + 0.3);
        if (y > c.Y - 0.15) c.Y = c.y = y + 0.55;
        if (!clear(c.X, c.Z, c.Y - 0.5, 0.01)) l.splice(i, 1);
      }
  } // out of anything solid that was built later; the ones deep inside a rock go
  function coins(dt, t) {
    const p = RIG.position,
      m = SHOW.coin,
      a = m.instanceMatrix.array,
      far = Math.min(RN + 8, 46),
      reach = (has("magnet") && !(quest.on && quest.on.kind === "rush") ? 4.6 : 1.8) + speed * 0.05,
      py = p.y + 0.65 + rideW * 0.4;
    coinT0 = t;
    chainT -= dt;
    coinT -= dt;
    if (coinT <= 0) {
      coinT = 0.25;
      readCoins();
      if (!lifted) liftCoins();
      coinNear.length = 0;
      const i0 = Math.floor((p.x - far) / CH),
        i1 = Math.floor((p.x + far) / CH),
        j0 = Math.floor((p.z - far) / CH),
        j1 = Math.floor((p.z + far) / CH);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const l = COINCELL.get(i + "," + j);
          if (l) for (const c of l) if (Math.hypot(c.X - p.x, c.Z - p.z) < far) coinNear.push(c);
        }
    }
    const fx = p.x - cam.position.x,
      fz = p.z - cam.position.z,
      fl = Math.hypot(fx, fz) || 1; // coins well behind the camera are not drawn
    let n = 0;
    const S = quest.S && quest.S.coins;
    const O = S ? S.length : 0;
    for (let k = 0, N = coinNear.length + O; k < N && n < m.max; k++) {
      // the coins of a challenge first: a busy square can fill the whole budget
      const own = k < O,
        c = own ? S[k] : coinNear[k - O];
      if (c.back) {
        if (t < c.back) continue;
        c.back = 0;
      }
      let dx = p.x - c.x,
        dy = py - c.y,
        dz = p.z - c.z,
        d = dx * dx + dy * dy + dz * dz;
      if (race.t >= 0 && (d < reach * reach || c.pull)) {
        c.pull += dt;
        const e = ease(5 + c.pull * 34, dt);
        c.x += dx * e;
        c.y += dy * e;
        c.z += dz * e;
        if (d < 0.8 || c.pull > 0.2) {
          takeCoin(c, own);
          continue;
        }
      }
      if (((c.x - cam.position.x) * fx + (c.z - cam.position.z) * fz) / fl < -1) continue;
      const s = c.pull ? Math.max(0.2, 1 - c.pull * 6) : 1,
        r = t * 3.2 + c.X * 0.35 + c.Z * 0.35,
        C = Math.cos(r) * s,
        D = Math.sin(r) * s,
        o = n++ * 16;
      a[o] = C;
      a[o + 1] = 0;
      a[o + 2] = -D;
      a[o + 3] = 0;
      a[o + 4] = 0;
      a[o + 5] = s;
      a[o + 6] = 0;
      a[o + 7] = 0;
      a[o + 8] = D;
      a[o + 9] = 0;
      a[o + 10] = C;
      a[o + 11] = 0;
      a[o + 12] = c.x;
      a[o + 13] = c.y + Math.sin(t * 2.6 + c.X) * 0.05;
      a[o + 14] = c.z;
      a[o + 15] = 1;
    }
    m.count = dance.on ? 0 : n;
  }

  // ---------- tricks: chained while the bar lasts, then banked ----------
  const trick = { n: 0, pts: 0, t: 0, last: "" };
  COMBO.add = (name, points) => {
    if (!ready || dance.on) return;
    trick.pts += name === trick.last ? points / 2 : points;
    trick.n = Math.min(trick.n + 1, 10);
    trick.t = 2.6;
    trick.last = name;
    const el = $("tricks");
    if (trick.n > 2 && !quest.on && !card.open) el.className = "on";
    $("trickName").textContent = name;
    $("trickPts").textContent = Math.round(trick.pts).toLocaleString("en");
    $("trickX").textContent = "x" + trick.n;
  };
  function tricks(dt) {
    if (!trick.n) return;
    if (!flying || MV.mode === "fly") trick.t -= dt;
    else trick.t = Math.max(trick.t, 0.8);
    $("trickBar").style.transform = `scaleX(${clamp(trick.t / 2.6, 0, 1)})`;
    if (trick.t > 0) return;
    const sum = Math.round(trick.pts * trick.n),
      best = sum > SAVE.combo && sum >= 1500;
    if (sum > SAVE.combo) SAVE.combo = sum;
    $("trickName").textContent = best ? "Best combo" : "Banked";
    $("trickPts").textContent = "+" + sum.toLocaleString("en");
    if ($("tricks").className) $("tricks").className = "on bank";
    if (sum >= 1500) SFX.fruit();
    clearTimeout(tricks.t);
    tricks.t = setTimeout(() => {
      if (!trick.n) $("tricks").className = "";
    }, 1300);
    trick.n = trick.pts = 0;
    trick.last = "";
  }

  // ---------- how each kind of challenge plays: begin(T, S), step(T, S, dt, t) returns the result when it is over ----------
  const pass = i => {
    SFX.beep(560 + i * 34);
    COMBO.add("Hoop", 40);
  };
  const herd = (S, n, spot) => {
    S.pups = Array.from({ length: n }, (q, i) => {
      const [x, z, ry = 0] = spot(i);
      return { x, z, y: groundH(x, z), ry, v: 0, p: i, tired: 0, got: false };
    });
  };
  const KINDS = {
    rings: {
      begin(T, S) {
        S.pts = T.pts.map(([x, h, z]) => [x, T.abs ? h : floorAt(x, z, 4) + h, z]);
      },
      step(T, S, dt) {
        const p = RIG.position,
          g = S.pts[S.i];
        if (T.need === "fly" && race.t >= 0 && MV.mode === "ground" && (S.low = (S.low ?? 0.7) + dt) > 0.7) {
          S.low = 0;
          ENERGY.now = ENERGY.max;
          flying = true;
          takeOff();
        }
        if (T.need === "fly" && MV.mode === "fly" && race.t >= 0 && Math.hypot(p.x - g[0], p.z - g[2]) < 30)
          p.y += clamp(g[1] - 0.7 - p.y, -1, 1) * 5.5 * dt; // the height comes by itself, thumbs only steer
        if (T.need === "glide") {
          S.down = MV.mode === "ground" && p.y < g[1] - 2.5 ? (S.down || 0) + dt : 0;
          if (S.down > 0.8) return finish(T.id, null);
        } // landed too early: straight to Again
        const R = 1.25 * (T.big || 1.25) + 0.35;
        if (
          Math.hypot(p.x - g[0], p.y + 0.7 - g[1], p.z - g[2]) < R ||
          (!T.abs && Math.hypot(p.x - g[0], p.z - g[2]) < R && Math.abs(p.y + 0.7 - g[1]) < 2)
        ) {
          FX.ring(g[0], g[1], g[2], "#ffc93c");
          pass(S.i++);
          ENERGY.now = ENERGY.max;
          if (S.i === S.pts.length) return race.t;
        }
        S.to = S.pts[S.i];
      },
      draw(T, S, t) {
        for (let k = 0; k < 2; k++) {
          const g = S.pts[S.i + k],
            h = S.pts[S.i + k + 1],
            b = S.pts[S.i + k - 1] || [T.at[0], 0, T.at[1]];
          if (!g) break;
          const e = h || g;
          show(
            "hoop",
            g[0],
            g[1],
            g[2],
            Math.atan2(e[0] - b[0], e[2] - b[2]),
            (T.big || 1.25) * (k ? 0.8 : 1 + Math.sin(t * 7) * 0.03),
            k ? "#9fe0ff" : "#ffb52e",
          );
        }
      },
      text: (T, S) => `${S.i} of ${S.pts.length}`,
    },
    rush: {
      begin(T, S) {
        S.coins = [];
        for (let i = 0; i < 13; i++) {
          const c = {
            pull: 0,
            back: 0,
            own: true,
            take: () => {
              S.n++;
              KINDS.rush.place(T, c);
              c.back = coinT0 + 0.25;
            },
          };
          KINDS.rush.place(T, c);
          S.coins.push(c);
        }
      },
      place(T, c) {
        for (let k = 0; k < 20; k++) {
          const a = Math.random() * TAU,
            r = Math.sqrt(Math.random()) * T.r,
            x = T.c[0] + Math.sin(a) * r,
            z = T.c[1] + Math.cos(a) * r,
            y = groundH(x, z);
          if (
            k < 19 &&
            (!clear(x, z, y, 0.45) || floorAt(x, z, 9) > y + 0.3 || Math.hypot(x - RIG.position.x, z - RIG.position.z) < 2.5)
          )
            continue;
          c.X = c.x = x;
          c.Z = c.z = z;
          c.Y = c.y = y + (Math.random() < 0.3 ? 1.9 : 0.6);
          c.pull = 0;
          return;
        }
      },
      step(T, S) {
        if (race.t >= parOf(T).time) return S.n;
      },
    },
    shoot: {
      begin(T, S) {
        quest.keeper = 1.3;
        S.spot = -8;
        S.wait = 0;
        KINDS.shoot.ball(S);
      },
      ball(S) {
        S.spot = -8 + (Math.random() - 0.5) * 5;
        Object.assign(ball, { x: -105.4, z: S.spot, y: groundH(-105.4, S.spot) + 0.6, vx: 0, vz: 0, vy: 0 });
        S.wait = 0;
      },
      step(T, S, dt, t) {
        S.t = t;
        quest.keeper = 1.3 + S.n * 0.12;
        if (S.hit) {
          S.hit = false;
          S.wait = 0.25;
          ball.x = -112;
        }
        const still = Math.hypot(ball.vx, ball.vz) < 0.9 && Math.abs(ball.x + 105.4) > 1.4,
          off = ball.x > -101.2 || ball.x < -113 || Math.abs(ball.z + 8) > 7.4;
        S.wait = S.wait > 0 ? S.wait + dt : still || off ? 0.01 : 0;
        if (S.wait > 0.7) KINDS.shoot.ball(S);
        S.to = [ball.x, 0, ball.z];
        if (race.t >= parOf(T).time) return S.n;
      },
      hoops: (t, i) => [-101.7, groundH(-101.7, -8) + (i ? 1.05 : 0.5), -8 + Math.sin(t * (i ? 1.1 : 0.8) + i * 2) * 1.35],
      draw(T, S, t) {
        for (let i = 0; i < 2; i++) show("hoop", ...KINDS.shoot.hoops(t, i), Math.PI / 2, 0.34, i ? "#ff6fa8" : "#6fd8ff");
        show("beam", ball.x, ball.y, ball.z, 0, 0.5, "#ffc93c", 3);
      },
      end() {
        quest.keeper = 1.05;
        home();
      },
    },
    tag: {
      begin(T, S) {
        herd(S, T.many, i => {
          const a = (i / T.many) * TAU + 1.2;
          return [T.c[0] + Math.sin(a) * 6.5, T.c[1] + Math.cos(a) * 5, a];
        });
      },
      step(T, S, dt) {
        const p = RIG.position;
        let to = null,
          near = 99;
        for (const o of S.pups) {
          if (o.got) {
            o.p += dt * 9;
            continue;
          }
          const dx = o.x - p.x,
            dz = o.z - p.z,
            d = Math.hypot(dx, dz);
          if (d < 0.75 + rideW * 0.3 && Math.abs(o.y - p.y) < 1.5) {
            o.got = true;
            S.n++;
            SFX.pup();
            FX.spark(o.x, o.y + 0.6, o.z, "#ffc93c", 14);
            COMBO.add("Tagged", 100);
            continue;
          }
          if (d < near) {
            near = d;
            to = o;
          }
          const scared = d < 5.5,
            out = Math.hypot(o.x - T.c[0], o.z - T.c[1]) / T.r;
          o.tired = scared ? o.tired + dt : Math.max(0, o.tired - dt);
          const v = scared ? TOP.run * (o.tired % 3.4 > 2.1 ? 0.38 : 0.86) : 1.1,
            k = out > 0.8 ? (out - 0.8) * 7 : 0;
          let ax = scared ? dx / d : Math.sin(o.ry + 0.4),
            az = scared ? dz / d : Math.cos(o.ry + 0.4);
          ax += ((T.c[0] - o.x) / T.r) * k;
          az += ((T.c[1] - o.z) / T.r) * k;
          o.ry += turnTo(o.ry, Math.atan2(ax, az)) * ease(scared ? 7 : 1.5, dt);
          o.v += (v - o.v) * ease(5, dt);
          const q = { x: o.x + Math.sin(o.ry) * o.v * dt, z: o.z + Math.cos(o.ry) * o.v * dt };
          pushOut(q, o.y, 0.32);
          if (Math.hypot(q.x - o.x, q.z - o.z) < o.v * dt * 0.4) o.ry += 2.4 * dt * (o.p % 2 > 1 ? 1 : -1);
          o.x = q.x;
          o.z = q.z;
          o.y += (groundH(o.x, o.z) - o.y) * ease(12, dt);
          o.p += o.v * dt * 4;
        }
        S.to = to && [to.x, 0, to.z];
        if (S.n === T.many) return race.t;
      },
      draw(T, S, t, dt) {
        for (const o of S.pups) {
          if (!o.got) stride(o, o.v, 0.95, dt);
          showPup(o.x, o.y + (o.got ? Math.abs(Math.sin(o.p)) * 0.16 : 0), o.z, o.ry, 0.95, !o.got);
          if (!o.got) show("beam", o.x, o.y + 0.3, o.z, 0, 0.4, "#ff9ac0", 2.4);
        }
      },
      text: (T, S) => `${S.n} of ${T.many}`,
    },
    hide: {
      begin(T, S) {
        const L = T.spots.slice();
        for (let i = L.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [L[i], L[j]] = [L[j], L[i]];
        }
        herd(S, T.many, i => L[i]);
        S.warm = "Listen";
        S.call = 0.5;
      },
      step(T, S, dt) {
        const p = RIG.position;
        let near = 99,
          to = null;
        for (const o of S.pups) {
          o.p += dt * (o.got ? 9 : 4);
          if (o.got) continue;
          const d = Math.hypot(o.x - p.x, o.z - p.z);
          if (d < 1.5) {
            o.got = true;
            S.n++;
            SFX.pup();
            FX.spark(o.x, o.y + 0.5, o.z, "#ffc93c", 14);
            COMBO.add("Found", 120);
          } else if (d < near) {
            near = d;
            to = o;
          }
        }
        S.call -= dt;
        if (S.call < 0 && to) {
          S.call = clamp(near / 9, 0.5, 2.6);
          tone(900, 0.08, { to: 1400, v: clamp(0.12 - near * 0.004, 0.02, 0.1) });
        }
        S.warm = near < 4 ? "Hot!" : near < 9 ? "Warm" : near < 16 ? "Cool" : "Cold";
        S.to = to && race.t > 20 ? [to.x, to.y, to.z] : null;
        if (S.n === T.many) return race.t;
      }, // after a while the arrow helps
      draw(T, S) {
        for (const o of S.pups) showPup(o.x, o.y + Math.abs(Math.sin(o.p)) * (o.got ? 0.16 : 0.05), o.z, o.ry, PUPSIZE);
      },
      text: (T, S) => `${S.n} of ${T.many}. ${S.warm}`,
    },
    climb: {
      begin(T, S) {
        S.k = -1;
        view.el = 0.5;
      },
      step(T, S) {
        const p = RIG.position,
          g = STEPS.top,
          y0 = groundH(56, -14),
          L = STEPS.list;
        if (!flying)
          L.forEach((q, i) => {
            if (i > S.k && Math.abs(y0 + q[2] - p.y) < 0.3 && Math.hypot(q[0] - p.x, q[1] - p.z) < 1.5) {
              S.k = i;
              SFX.beep(500 + i * 45);
              FX.ring(q[0], y0 + q[2] + 0.05, q[1], "#ffc93c");
              COMBO.add("Step", 30);
            }
          });
        if (S.k >= 0 && p.y < y0 + L[S.k][2] - 1.3) {
          const q = L[S.k];
          FX.puff(p.x, p.y + 0.5, p.z, { n: 8 });
          calmDown();
          p.set(q[0], y0 + q[2], q[1]);
          vy = speed = 0;
          flying = false;
          SFX.no();
          FX.puff(p.x, p.y, p.z, { n: 8 });
        } // back on the last disc
        {
          const q = L[S.k + 1];
          S.to = q ? [q[0], y0 + q[2], q[1]] : g;
        }
        if (Math.hypot(p.x - g[0], p.z - g[2]) < 1.7 && Math.abs(p.y + 0.8 - g[1]) < 1.5) return race.t;
      },
      draw(T, S, t) {
        const g = STEPS.top;
        if (S.to && S.k < 11)
          show("spot", S.to[0], S.to[1] + 0.02, S.to[2], 0, 0.75 + (calm ? 0 : Math.sin(t * 6) * 0.05), "#ffc93c");
        show("star", g[0], g[1] + Math.sin(t * 3) * 0.1, g[2], t * 2, 1.3, "#ffc93c");
        show("beam", g[0], g[1] - 0.8, g[2], 0, 1, "#ffc93c", 9);
      },
      text: () =>
        `${Math.max(0, Math.round(RIG.position.y - groundH(56, -14)))} of ${Math.round(STEPS.top[1] - 1 - groundH(56, -14))} m`,
    },
    pins: {
      begin() {
        TOYS.reset("tumble");
      },
      step(T, S) {
        const n = TOYS.down("tumble");
        if (n !== S.n) {
          if (n > S.n) COMBO.add("Strike", 25 * (n - S.n));
          S.n = n;
        }
        if (S.n === PINS) return race.t;
      },
      text: (T, S) => `${S.n} of ${PINS}`,
    },
    band: {
      begin(T, S) {
        quest.freeze = true;
        SND.quiet = true;
        melody.start(S);
      },
      step(T, S) {
        if (S.over) return Math.max(0, S.n * 20 - S.miss * 10);
      },
      end() {
        quest.freeze = false;
        SND.quiet = false;
        melody.stop();
      },
      text: (T, S) => `${S.n} of 5`,
    },
    sing: {
      begin() {
        quest.freeze = true;
        SND.quiet = true;
        song.start();
      },
      step: (T, S, dt) => song.step(S, dt),
      end() {
        quest.freeze = false;
        SND.quiet = false;
        song.stop();
      },
      text: (T, S) => `${S.n}%`,
    },
    race: {
      begin(T, S) {
        if (!T.way) {
          T.way = [[T.at[0], T.at[1]]];
          T.pts.forEach((g, i) => {
            const a = i ? T.pts[i - 1] : T.at;
            for (const q of wayTo(a[0], a[1], g[0], g[1]).slice(1)) {
              const l = T.way[T.way.length - 1];
              if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.4) T.way.push(q);
            }
          });
          for (let i = T.way.length - 2; i > 0; i--) {
            const [a, b, c] = [T.way[i - 1], T.way[i], T.way[i + 1]];
            if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0) T.way.splice(i, 1);
          } // no running past a gate and back
          T.len = [0];
          for (let i = 1; i < T.way.length; i++)
            T.len.push(T.len[i - 1] + Math.hypot(T.way[i][0] - T.way[i - 1][0], T.way[i][1] - T.way[i - 1][1]));
          T.gate = T.pts.map(g => {
            let b = 0,
              s = 1e9;
            T.way.forEach((q, i) => {
              const d = Math.hypot(q[0] - g[0], q[1] - g[1]);
              if (d < s) {
                s = d;
                b = T.len[i];
              }
            });
            return b;
          });
        }
        RIVALS.forEach((w, i) => {
          w.d = 4.5 - i * 1.5;
          w.lane = [-1, 1.1, 0.1][i];
          w.done = 0;
          w.off = false;
        });
        S.place = 1;
      },
      step(T, S, dt) {
        const p = RIG.position,
          g = T.pts[S.i],
          L = T.len[T.len.length - 1],
          away = Math.hypot(p.x - g[0], p.z - g[1]),
          me = Math.max(S.i ? T.gate[S.i - 1] : 0, T.gate[S.i] - away);
        S.place = 1;
        RIVALS.forEach((w, i) => {
          const pull = me > L * 0.86 ? 0 : clamp((me - w.d) / 14, me > L / 2 ? 0 : -0.5, 1) * RIVAL.band;
          w.v2 = Math.min(TOP.run * RIVAL.pace[i] * (1 + pull) * (boost > 0 && !i ? 1.12 : 1), (w.v2 || 0) + 9 * dt);
          w.d += w.v2 * dt;
          if (w.d > me) S.place++;
        });
        runRivals(T, dt);
        S.to = [g[0], 0, g[1]];
        if (away < 3.4) {
          S.i++;
          SFX.beep(560 + S.i * 30);
          FX.ring(g[0], p.y + 1, g[1], "#ffc93c");
          if (S.i === T.pts.length) {
            if (!SAVE.best || race.t < SAVE.best) SAVE.best = +race.t.toFixed(1);
            return S.place;
          }
        }
      },
      draw(T, S, t) {
        for (let k = 0; k < 2; k++) {
          const g = T.pts[S.i + k];
          if (!g) break;
          const h = T.pts[S.i + k + 1] || g,
            b = T.pts[S.i + k - 1] || T.at;
          show(
            "hoop",
            g[0],
            groundH(g[0], g[1]) + 1.5,
            g[1],
            Math.atan2(h[0] - b[0], h[1] - b[1]),
            k ? 1.6 : 2 + Math.sin(t * 7) * 0.04,
            k ? "#9fe0ff" : "#ffb52e",
          );
        }
      },
      text: (T, S) => `${nth(S.place)} of 4`,
    },
    dance: {},
  };
  function shootGoal() {
    const S = quest.S;
    if (!quest.on || quest.on.kind !== "shoot") return false;
    if (ball.x < -112) return true;
    const hit = [0, 1].some(i => {
      const h = KINDS.shoot.hoops(S.t, i);
      return Math.hypot(ball.z - h[2], ball.y + 0.16 - h[1]) < 0.62;
    });
    S.n += hit ? 2 : 1;
    S.hit = true;
    tell(hit ? "Bullseye! +2" : "Gol!");
    COMBO.add(hit ? "Bullseye" : "Gol", hit ? 300 : 150);
    return true;
  }

  // three rivals wait at the start of the race. The last one stands on a capybara
  const RIVALS = [
    [-101.4, 17.4, "Race me to Tokyo!"], [-99.4, 23.8, "I never lose. Well, almost never."],
    [-102.2, 22.2, "We are faster than we look."],
  ].map(([x, z, s], i) => ({ still: [x, z, 1.9], spot: [x, z, 1.9], y: 1.4, up: i === 2 ? 0.78 : 0, words: [s] }));
  WALKERS.push(...RIVALS);
  // drawn when he waits as well: he used to stand in the air until the race began
  function rivalMount(dt) {
    const w = RIVALS[2],
      size = 1.35,
      [x, z, ry] = w.still;
    if (Math.hypot(x - RIG.position.x, z - RIG.position.z) > RN + 12) return;
    const v = dt > 0 ? Math.hypot(x - (w.wasX ?? x), z - (w.wasZ ?? z)) / dt : 0;
    w.wasX = x;
    w.wasZ = z;
    stride(w, v, size, dt);
    w.up = 0.78 + GAIT.hop * size; // he goes up and down with its back
    showPup(x, w.y, z, w.ry ?? ry, size, true);
  }
  function runRivals(T, dt) {
    const L = T.len[T.len.length - 1];
    for (const w of RIVALS) {
      const d = Math.min(w.d, L - 0.1);
      let i = 1;
      while (i < T.len.length - 1 && T.len[i] < d) i++;
      const a = T.way[i - 1],
        b = T.way[i],
        u = clamp((d - T.len[i - 1]) / (T.len[i] - T.len[i - 1] || 1), 0, 1),
        ry = Math.atan2(b[0] - a[0], b[1] - a[1]),
        go = w.d < L;
      w.still[0] = lerp(a[0], b[0], u) + Math.cos(ry) * w.lane;
      w.still[1] = lerp(a[1], b[1], u) - Math.sin(ry) * w.lane;
      w.still[2] = ry;
      if (go && !w.up) {
        w.go = 1.25;
        w.p += dt * w.v2 * 2.1;
      }
    }
  }
  function restRivals() {
    if (quest.on && quest.on.kind === "race") return;
    for (const w of RIVALS)
      if (
        Math.hypot(w.still[0] - w.spot[0], w.still[1] - w.spot[1]) > 0.1 &&
        Math.hypot(w.still[0] - RIG.position.x, w.still[1] - RIG.position.z) > 30
      ) {
        w.still = w.spot.slice();
        w.y = 1.4;
        w.ry = undefined;
        w.v2 = 0;
      }
  }

  // 28 pins in the grass, made of real toys: they knock each other over
  const PINS = 28;
  function setPins() {
    const [cx, cz] = trialOf("tumble").c;
    for (let i = 0; i < PINS; i++) {
      const r = i < 1 ? 0 : i < 7 ? 0.75 : i < 16 ? 1.5 : 2.3,
        k = i < 1 ? 0 : i < 7 ? (i - 1) / 6 : i < 16 ? (i - 7) / 9 : (i - 16) / 12;
      TOYS.add({ kind: "pin", x: cx + Math.sin(k * TAU + r) * r, z: cz + Math.cos(k * TAU + r) * r, group: "tumble" });
    }
  }

  // ---------- the sky steps: wooden discs on poles that wind up to a star ----------
  // The last ones stand further in, so no pole goes through a lower disc.
  const STEPS = {
    top: null,
    list: Array.from({ length: 12 }, (q, i) => {
      const a = -i * 0.7,
        r = i === 11 ? 0 : i > 8 ? 2.5 : 3.7;
      return [56 + Math.sin(a) * r, -14 + Math.cos(a) * r, 0.8 + i * 0.98];
    }),
  };
  BUILDERS.quests = () => {
    setPins();
    for (const T of TRIALS)
      if (T.id !== "dance")
        HOT.push({
          x: T.at[0],
          z: T.at[1],
          r: 1.9,
          label: `Play ${T.name}`,
          when: () => SAVE.met.length && !quest.on && !DRIVE.now && can(T),
          run: () => (asked(T.id) || isDone(T.id) ? begin(T) : askFor(T.id)),
        });
    FRIENDS.zeca.w = RIVALS[1];
    const COLS = ["#e0604f", "#ffc93c", "#2fa866", "#3a7bd5", "#c93a74"],
      base = groundH(56, -14);
    KEEP.push([56, -14, 6]);
    STEPS.top = [56, base + STEPS.list[11][2] + 1.1, -14];
    STEPS.list.forEach(([x, z, h], i) => {
      const y = groundH(x, z),
        H = base + h - y,
        w = i === 11 ? 1.4 : 1.22;
      put(
        x,
        z,
        0,
        M => {
          M.cyl(0.15, 0.12, H - 0.1, 7, "#8a5f36");
          M.cyl(w * 0.8, w, 0.2, 12, "#a8743f", 0, H - 0.2, 0);
          M.cyl(w * 0.98, w * 0.98, 0.03, 12, COLS[i % 5], 0, H, 0);
          M.cyl(w * 0.5, w * 0.5, 0.02, 12, "#fff6e0", 0, H + 0.03, 0);
        },
        M => M.cyl(w, w, 0.3, 6, COLS[i % 5], 0, H - 0.25, 0),
      );
      W3D.plat(x, z, w * 1.8, w * 1.8, 0, base + h);
      W3D.round(x, z, 0.16, H - 0.3);
    });
    for (const T of TRIALS) KEEP.push([T.at[0], T.at[1], 1.6]);
    for (const [x, , z] of FINDS.map(F => F.at)) KEEP.push([x, z, 1]);
    KEEP.push([-101, 6.6, 4.6], [-113, 9.6, 1.4]);
  };

  // ---------- running a challenge ----------
  function clearLane(x, z) {
    // the cars of the scooter's lane line up behind it, the other lane keeps coming
    let n = 0;
    for (const c of CARS) {
      const L = c.len[c.len.length - 1];
      for (let d = 0; d < L; d += 0.5) {
        const q = along(c, d);
        if (Math.hypot(q[0] - x, q[1] - z) < 0.5) {
          c.d = (d - 9 - 9 * n++ + L) % L;
          break;
        }
      }
    }
  }
  function begin(T) {
    if (!ready || busy || dance.on) return;
    if (!can(T)) return;
    if (quest.on) stopRace();
    card(null);
    if (T.kind === "dance") return startDance();
    if (DRIVE.now) DRIVE.leave();
    swimming = false;
    if (riding) toggleRide();
    const p = RIG.position,
      [x, z, a] = T.at;
    p.set(x, floorAt(x, z, groundH(x, z) + 1.2), z);
    rotY = heading = T.face ?? a;
    Object.assign(view, { az: T.cam ?? a + Math.PI, el: T.cam ? 0.14 : 0.24 });
    speed = vy = boost = 0;
    flying = false;
    act(null);
    camera(0, true);
    if (T.wheels) {
      const v = RIDES.filter(v => v.kind === "scooter").sort(
        (v, w) => Math.hypot(v.x - x, v.z - z) - Math.hypot(w.x - x, w.z - z),
      )[0];
      if (v) {
        Object.assign(v, { x, z, y: p.y, ry: a, away: false });
        rideRest(v);
        rideOn(v);
      }
      clearLane(x, z);
    }
    quest.on = quest.last = T;
    quest.S = { n: 0, i: 0, to: null };
    quest.count = 4;
    race.on = true;
    race.t = -HOLD;
    skills();
    if (KINDS[T.kind].begin) KINDS[T.kind].begin(T, quest.S);
    document.body.classList.add("trial");
    $("strip").hidden = false;
    $("stripName").textContent = T.name;
    text("stripN", "");
    const had = SAVE.medals[T.id] || 0,
      i = had > 2 ? 0 : 2 - had;
    quest.warn = 0;
    $("stripAim").textContent = `${MEDALS[3 - i]}: ${aimText(T, i)}`;
    hud();
    if (T.need) hint(T.need === "fly" ? "fly" : "glide");
  }
  function stopRace() {
    const T = quest.on;
    if (!T) return;
    if (KINDS[T.kind].end) KINDS[T.kind].end(T, quest.S);
    quest.on = quest.S = null;
    race.on = false;
    race.t = 0;
    skills();
    document.body.classList.remove("trial");
    $("strip").hidden = true;
    hud();
  }
  function finish(id, v) {
    const T = trialOf(id),
      P = parOf(T),
      S = quest.S,
      medal = v === null ? 0 : medalOf(T, v),
      had = SAVE.records[id],
      best = v !== null && (had === undefined || (P.low ? v < had : v > had)),
      all =
        T.many ||
        (T.kind === "pins" ? PINS : T.kind === "climb" ? STEPS.list.length : T.pts && T.kind !== "race" ? T.pts.length : 0),
      n = S ? S.n || S.i || S.k + 1 || 0 : 0;
    quest.last = T;
    window.VISITS?.did("challenge");
    stopRace();
    if (best && medal) SAVE.records[id] = +v.toFixed(1);
    const was = SAVE.medals[id] || 0;
    if (medal > was) {
      SAVE.medals[id] = medal;
      SAVE.purse += PRIZE[medal] - PRIZE[was];
    }
    const fresh = medal && !isDone(id),
      today = medal && daily() === T && SAVE.daily !== dayNow();
    if (today) {
      SAVE.daily = dayNow();
      SAVE.purse += 15;
    }
    if (fresh) SAVE.done.push(id);
    store.save();
    const aim =
        medal < 3
          ? `${MEDALS[medal + 1]}: ${aimText(T, 2 - medal)}`
          : best && had !== undefined
            ? "Your best yet"
            : "As good as it gets",
      close = all && n >= all / 2,
      title = medal
        ? `${MEDALS[medal]}! ${valueText(T, v)}`
        : all && n
          ? `${n} of ${all}. ${close ? "So close!" : "Keep going!"}`
          : v === null
            ? T.need === "glide"
              ? "Off the path"
              : "Out of time"
            : valueText(T, v);
    if (medal) {
      SFX.win(medal);
      BUZZ(medal > 2 ? 80 : 40);
      burst(RIG.position.x, RIG.position.z, medal * 45);
    } else {
      SFX.lose();
      skipT.set(id, quest.age + 60);
      if (SAVE.track === id) SAVE.track = null;
      plan.t = 0;
    }
    const coins = medal > was ? `${PRIZE[medal] - PRIZE[was]} coins. ` : "",
      L = fresh ? LIGHTS[id] : {};
    card({
      medal,
      truth: L.truth,
      link: L.link,
      title,
      sub: today
        ? `Today's challenge: 15 coins more. ${aim}`
        : medal
          ? (fresh ? `Light ${stars()} of ${GOALS.length} is home. ` : "") + coins + aim
          : id === "glide"
            ? "Hold Jump all the way. " + aim
            : aim,
      again: T,
      brag: medal > 1 && best ? `${title} in ${T.name}. Can you beat it?` : "",
      ms: medal ? 7000 : 9000,
    });
    if (fresh) starred(goalOf(id));
    else check();
  }
  const dayNow = () => new Date().toISOString().slice(0, 10),
    daily = () => {
      const L = TRIALS.filter(T => isDone(T.id));
      return L.length > 2 ? L[Math.floor(Date.parse(dayNow()) / 864e5) % L.length] : null;
    };
  const starCard = g => ({
    medal: 4,
    title: g.name,
    sub: `Light ${stars()} of ${GOALS.length} is home`,
    truth: LIGHTS[g.id].truth,
    link: LIGHTS[g.id].link,
    ms: 6000,
  });
  const goalOf = id => GOALS.find(g => g.id === id);
  function check(id) {
    // lights that are not challenges. While a challenge runs they wait
    if (quest.on && !id) return false;
    let hit = null;
    for (const g of GOALS)
      if (!hit && !isDone(g.id) && (g.id === id || (!g.kind && g.have() >= g.need))) {
        SAVE.done.push(g.id);
        hit = g;
      }
    store.save();
    hud();
    if (!hit) return false;
    const c = starCard(hit);
    card.open ? later(c) : card(c);
    burst(RIG.position.x, RIG.position.z, 110);
    starred(hit);
    return true;
  }
  const popT = { t: 0 };
  function pop(dt, t) {
    if (popT.t <= 0) return;
    popT.t -= dt;
    const u = 1 - popT.t / 1.5,
      p = RIG.position;
    show(
      "star",
      p.x,
      p.y + 1.5 + 1.1 * Math.min(1, u * 3.5) + Math.max(0, u - 0.72) * 14,
      p.z,
      calm ? 0 : t * 7,
      1.5 * smooth(0, 0.16, u) * (1 + 0.25 * Math.sin(clamp(u * 5, 0, 1) * Math.PI)),
      "#ffc93c",
    );
  }
  function starred(g) {
    // after every new light: one more part of the festa, and whatever it unlocks
    if (SAVE.track === g.id) SAVE.track = null;
    plan.g = null;
    popT.t = 1.5;
    SFX.star();
    BUZZ(60);
    FX.slow(0.22);
    FX.ring(RIG.position.x, RIG.position.y + 0.1, RIG.position.z, "#ffc93c");
    FESTA.set(stars(), GOALS.length);
    if (Math.hypot(RIG.position.x - FESTA.at[0], RIG.position.z - FESTA.at[1]) < 45) setTimeout(() => SFX.light(), 1200);
    {
      const b = $("goalsBtn");
      b.classList.remove("won");
      void b.offsetWidth;
      b.classList.add("won");
    }
    unlock();
    store.save();
    hud();
    if (stars() === GOALS.length)
      later({
        medal: 5,
        title: "Every light is home",
        sub: `Go and tell ${host.name}. This one will be big!`,
        ms: 6000,
        old: () => SAVE.festa > 1,
      });
  }
  function skills() {
    SKILL.glide = has("glide");
    SKILL.fly = RIG.position.x > 700 || (quest.on ? quest.on.need === "fly" : has("fly") || quest.rocket > 0);
  }
  function unlock() {
    const u = UNLOCKS.filter(u => u.n > SAVE.stars && u.n <= stars()).pop();
    SAVE.stars = Math.max(SAVE.stars, stars());
    skills();
    if (!u) return;
    if (u.id === "fly") SAVE.fly = true;
    later({
      medal: 5,
      title: u.name,
      sub: perInput(u.text),
      ms: 5000,
      big: u.id === "fly" || u.id === "party",
      old: () => u.id === "party" && SAVE.festa > 0,
    });
  }

  // ---------- the card: results, stars and unlocks, one after the other ----------
  const cards = [];
  function later(o) {
    cards.push(o);
  }
  function card(o) {
    const c = $("prize");
    clearTimeout(card.t);
    if (!o) {
      c.classList.remove("on");
      card.open = false;
      document.body.classList.remove("carded");
      return;
    }
    $("prizeTrue").textContent = o.truth ? `Emma: "${o.truth}"` : "";
    {
      const a = $("prizeLink");
      a.hidden = !o.link;
      if (o.link) {
        a.textContent = o.link[0];
        a.href = o.link[1];
      }
    }
    card.open = true;
    card.now = o;
    c.className = `on m${o.medal}${o.big ? " big" : ""}`;
    $("prizeTitle").textContent = o.title;
    $("prizeSub").textContent = o.again?.kind === "dance"
      ? [dance.perfect + " Perfect", dance.ok + " OK", dance.missed + " Missed", "Best combo ×" + dance.top].join(" · ") + ". " + o.sub
      : o.sub;
    $("prizeAgain").hidden = $("prizeShut").hidden = !o.again;
    $("prizeBrag").hidden = !o.brag;
    $("tricks").className = "";
    if (o.medal === 5) {
      SFX.unlock();
      burst(RIG.position.x, RIG.position.z, o.big ? 200 : 60);
    }
    document.body.classList.toggle("carded", !o.big);
    card.t = setTimeout(() => card(null), o.ms);
  }
  function nextCard(dt) {
    if (cards.length && cards[0].old && cards[0].old()) cards.shift();
    if (!cards.length || quest.on || dance.on || TALK.on || fete.on) return;
    card.wait = card.open ? (card.wait || 0) + dt : 9;
    if (card.wait > (card.open && card.now.truth ? 5 : card.open ? 3 : 0)) {
      card.wait = 0;
      card(cards.shift());
    }
  }

  // ---------- one-line hints, each shown once when it helps ----------
  const HINTS = {
    go: ["Move with WASD or the arrow keys", "Slide the stick to walk"],
    jump: ["Space to jump, once more in the air", "Tap Jump, then tap it again in the air"],
    run: ["Hold Shift to run", "Tap Run, or touch the stick twice"],
    glide: ["Hold Space in the air to glide", "Hold Jump in the air to glide"],
    fly: ["Hold Space to climb, C to go down", "Hold Up to climb, Down to sink"],
    ring: ["Press E to play", "Tap Play to start"],
    talk: ["Press E to talk", "Tap Talk to say hello"],
    ride: ["R to ride your capybara", "Tap Ride to travel faster"],
    again: ["Z to try again, Escape to leave"],
  };
  const FOLLOWED = {
    go: () => walked > 2.5,
    jump: () => MV.dbl,
    run: () => INP.run && speed > 6,
    glide: () => MV.mode === "glide",
    ring: () => !!quest.on || TALK.on,
    talk: () => TALK.on,
    fly: () => MV.mode === "fly" && walked > 10,
    ride: () => riding,
  };
  function hint(id, force) {
    if (!force && (SAVE.told.includes(id) || quest.age < quest.hush)) return;
    quest.hush = quest.age + 3.5; // one at a time, long enough to read
    if (!SAVE.told.includes(id)) SAVE.told.push(id);
    say2(perInput(HINTS[id]));
    hint.now = id;
    hint.t = 9;
  }
  function hints(dt) {
    if (RIG.position.x > 700) return;
    const p = RIG.position;
    quest.age += dt;
    if (TALK.on || fete.on) return;
    const foot = !DRIVE.now;
    hint.t = (hint.t || 0) - dt;
    if (hint.now && FOLLOWED[hint.now] && FOLLOWED[hint.now]()) {
      hint.now = null;
      hint.t = 0;
      hush();
    }
    if ((hint.t > 0 && walked > 2.5) || card.open || cards.length || $("say2").classList.contains("on")) return;
    if (foot && quest.age > 1.4 && walked < 2) hint("go"); // one at a time, and never over a card
    if (foot && walked > 5 && speed > 2 && !INP.run && !flying && !riding) hint("run");
    if (foot && walked > 4 && !SAVE.told.includes("jump") && (SAVE.told.includes("run") || INP.run) && !quest.on && p.z < 18)
      hint("jump");
    if (foot && spotNow && !quest.on && /^Play |^Talk /.test(spotNow.label)) hint(spotNow.label[0] === "P" ? "ring" : "talk");
    if (
      foot &&
      SAVE.friend &&
      !quest.on &&
      walked > 160 &&
      SAVE.ride < 1 &&
      !flying &&
      !(quest.rocket > 0) &&
      !(quest.adrift > 0)
    )
      hint("ride");
    if (quest.on && race.t > 6 && !thumbs) hint("again");
  }

  // ---------- every frame ----------
  const plan = { t: 0, g: null },
    skipT = new Map(),
    callers = new Set(),
    medalTint = ["#fff1c4", "#e0935c", "#dfe9f2", "#ffd84a"];
  function spots(t) {
    // rings to play in, lights to touch, and a light over everybody who is waiting for Emma
    const p = RIG.position;
    if (quest.on || dance.on || fete.on) return;
    const eye = (x, z) => smooth(3, 10, Math.hypot(x - cam.position.x, z - cam.position.z)) + 0.001,
      begun = SAVE.met.length > 0;
    if (begun)
      for (const T of TRIALS) {
        const [x, z, a] = T.at,
          d = Math.hypot(x - p.x, z - p.z);
        if (d > RF * 0.92 || !can(T)) continue;
        const done = isDone(T.id),
          col = done ? medalTint[SAVE.medals[T.id] || 0] : "#fff1c4",
          y = (T.y = T.y ?? floorAt(x, z, groundH(x, z) + 1.2));
        if (T.kind !== "dance" && d < RN + 10) show("spot", x, y, z, a, 0.8, col);
        if (!done) {
          show("star", x, y + 2.3 + Math.sin(t * 2 + x) * 0.1, z, t * 1.4, 1.1 * clamp(d / 22, 1, 2.2) * eye(x, z), "#fff4cf");
          show("beam", x, y + 0.4, z, 0, eye(x, z), "#ffe9b0", 12);
        }
        if (d < 2 && MV.mode === "fly" && quest.rocket <= 0 && p.y - y < 9 && t > (quest.landT || 0)) {
          quest.landT = t + 12;
          tell("Land to play");
        }
      }
    for (const F of FINDS) {
      const rocket = F.id === "look" && isDone("look") && !has("fly");
      if (!begun || !can(F) || (isDone(F.id) && !rocket) || (rocket && quest.rocket > 0)) continue;
      const [x, y, z] = F.at,
        d = Math.hypot(x - p.x, z - p.z);
      if (d > RF * 0.92) continue;
      show(
        "star",
        x,
        y + Math.sin(t * 2) * 0.12,
        z,
        t * 1.8,
        (rocket ? 1 : 1.6) * clamp(d / 26, 1, 2.2),
        rocket ? "#ff8a3c" : "#fff4cf",
      );
      if (!rocket) show("beam", x, y - 1, z, 0, eye(x, z), "#ffe9b0", 14);
      if (Math.hypot(d, p.y + 0.7 - y) < (rocket ? 1.1 : F.r) && !busy) {
        FX.spark(x, y, z, "#ffc93c", 20);
        if (!rocket) check(F.id);
        if (F.id === "look") launch();
      }
    }
    for (const g of GOALS)
      if (!g.kind && g.need === 1 && !FINDS.includes(FINDS.find(F => F.id === g.id)) && asked(g.id) && canDo(g)) {
        const [x, z] = g.at(p),
          d = Math.hypot(x - p.x, z - p.z);
        if (d < RF * 0.8 && d > 1.5)
          show(
            "star",
            x,
            Math.max(floorAt(x, z, 4), -0.3) + 2.3 + Math.sin(t * 2 + z) * 0.1,
            z,
            t * 1.4,
            clamp(d / 24, 1, 2),
            "#fff4cf",
          );
      }
    for (const id of callers) {
      const w = FRIENDS[id].w;
      if (w && w.x !== undefined && Math.hypot(w.x - p.x, w.z - p.z) < RN)
        show("star", w.x, w.y + (w.up || 0) + 1.75 + Math.sin(t * 3) * 0.05, w.z, t * 2, 0.42, "#ffc93c");
    }
  }
  function launch() {
    if (DRIVE.now) DRIVE.leave();
    if (riding) toggleRide();
    quest.rocket = ROCKET;
    skills();
    ENERGY.now = ENERGY.max;
    act(null);
    {
      const p = RIG.position,
        a = Math.atan2(-122 - p.x, 2 - p.z);
      rotY = heading = a;
      view.az = a + Math.PI;
      view.el = 0.3;
      speed = 0;
      MV.vx = MV.vz = 0;
    }
    flying = true;
    vy = 9;
    takeOff();
    FX.kick(8);
    hint("fly", true);
    $("strip").hidden = false;
    $("stripName").textContent = "Yuzu rocket";
    $("stripAim").textContent = "Take a look around";
    document.body.classList.add("trial", "rocket");
  }
  function rocketing(dt) {
    if (quest.rocket <= 0) {
      if (quest.adrift > 0) {
        quest.adrift -= dt;
        if (swimming && !riding && !busy && landDist(RIG.position.x, RIG.position.z) < -9) {
          quest.adrift = 0;
          travel({ ...PLACES[0], at: [-137, -3, 1.2] });
        }
      }
      return;
    } // fell into the open sea after the rocket: back to the hills
    quest.rocket -= dt;
    ENERGY.now = ENERGY.max;
    const p = RIG.position;
    FX.trail(p.x, p.y + 0.2, p.z, "#ff9a2e");
    if (landDist(p.x, p.z) < 5) {
      const a = Math.atan2(-113 - p.x, 18 - p.z);
      MV.vx = lerp(MV.vx, Math.sin(a) * 11, ease(4, dt));
      MV.vz = lerp(MV.vz, Math.cos(a) * 11, ease(4, dt));
      view.az += turnTo(view.az, a + Math.PI) * ease(3, dt);
    }
    if (quest.rocket > 0 && !quest.on) {
      text("stripTime", Math.ceil(quest.rocket) + " s");
      text("stripN", "");
      return;
    }
    quest.rocket = 0;
    skills();
    if (!SKILL.fly) {
      ENERGY.now = 0;
      quest.adrift = 15;
    }
    document.body.classList.remove("rocket");
    if (!quest.on) {
      document.body.classList.remove("trial");
      $("strip").hidden = true;
    }
  }
  const text = (id, s) => {
    const e = $(id);
    if (e.textContent !== s) e.textContent = s;
  };
  const compass = (el, x, z) => {
    const p = RIG.position,
      dx = x - p.x,
      dz = z - p.z,
      c = Math.cos(facing()),
      q = Math.sin(facing());
    el.style.transform = `rotate(${Math.atan2(dx * c - dz * q, -dx * q - dz * c)}rad)`;
  };
  function running(dt, t) {
    const T = quest.on;
    if (!T) return;
    const S = quest.S,
      K = KINDS[T.kind],
      was = race.t;
    race.t += dt;
    if (race.t < 0) {
      speed = 0;
      const n = Math.ceil((-race.t / HOLD) * 3);
      if (n !== quest.count) {
        quest.count = n;
        SFX.count(n);
      }
      text("stripTime", "Ready");
      if (K.draw) K.draw(T, S, t, dt);
      return;
    }
    if (was < 0) {
      SFX.count(0);
      tell("Go!");
      toldT = 0.9;
    }
    const r = K.step(T, S, dt, t),
      P = parOf(T);
    if (r !== undefined) return finish(T.id, r);
    if (race.t > P.time) return finish(T.id, null);
    const left = P.low && T.kind !== "race" ? race.t : T.kind === "race" ? race.t : P.time - race.t;
    text("stripTime", P.time > 1e5 ? "" : left.toFixed(1) + " s");
    const rest = P.time - race.t;
    $("strip").classList.toggle("hurry", rest < 5);
    if (rest < 5 && Math.ceil(rest) !== quest.warn) {
      quest.warn = Math.ceil(rest);
      SFX.tick(quest.warn);
    }
    text("stripN", K.text ? K.text(T, S) : String(S.n));
    $("stripWay").style.visibility = S.to ? "" : "hidden";
    if (S.to) compass($("stripWay"), S.to[0], S.to[2]);
    if (K.draw) K.draw(T, S, t, dt);
  }
  const FETE = {
    id: "festa",
    place: "hills",
    name: "The festa",
    need: 1,
    how: () => `Tell ${host.name} to start the festa`,
    at: () => host.w.still,
  };
  const festaReady = () => (SAVE.festa < 1 && stars() >= PARTY) || (SAVE.festa < 2 && stars() === GOALS.length);
  function now() {
    if (RIG.position.x > 700) return null;
    return islandGuide.active || tracked() || (festaReady() ? FETE : plan.g && canDo(plan.g) ? plan.g : null);
  }
  const giver = g =>
    g.id !== "festa" && g.id !== "waypoint" && !asked(g.id) && FRIENDS[LIGHTS[g.id].who].w && !(g.kind && g.id === "race")
      ? FRIENDS[LIGHTS[g.id].who]
      : null;
  const aim = g => {
    const F = giver(g);
    return F ? F.w.still : g.at(RIG.position);
  };
  const planText = g => {
    const F = giver(g);
    return F
      ? `Talk to ${F.name}`
      : carry === g.id
        ? `${g.how()}, ${loadText()}`
        : g.how() + (g.need > 1 && !g.kind ? `, ${Math.min(Math.floor(g.have()), g.need)}/${g.need}` : "");
  };
  function guide(dt) {
    // keeps one light in mind: near, early in the list, and not the one that just went wrong
    if ((plan.t -= dt) > 0 || quest.on) return;
    plan.t = 0.6;
    callers.clear();
    for (const g of GOALS) if (canDo(g) && !asked(g.id)) callers.add(LIGHTS[g.id].who);
    if (!SAVE.met.length) return;
    const p = RIG.position,
      late = g => (skipT.get(g.id) || 0) > quest.age;
    if (plan.g && canDo(plan.g) && !late(plan.g)) return;
    let best = 1e9;
    plan.g = null;
    GOALS.forEach((g, i) => {
      if (!canDo(g)) return;
      const q = aim(g);
      if (!q) return;
      const d = Math.hypot(q[0] - p.x, q[1] - p.z) + i * 14 + (late(g) ? 400 : 0);
      if (d < best) {
        best = d;
        plan.g = g;
      }
    });
    trip.t = 0;
    hud();
  }
  function hud() {
    text("goalN", `${stars()}/${GOALS.length}`);
    $("goalsBtn").setAttribute("aria-label", `Lights and goals, ${stars()} of ${GOALS.length}`);
    text("fruitN", String(SAVE.purse));
    $("ride").hidden = !SAVE.friend || !!quest.on;
    const g = now();
    $("guide").hidden = !g || dance.on || !!quest.on || quest.rocket > 0;
    if (g) text("guideText", planText(g));
  }
  const RAINBOW = ["#ff5f5f", "#ffb52e", "#5dcf7a", "#4fb3ff", "#b98aff"],
    SKIES = { auto: ["Follow the place"], hills: ["Sunrise"], city: ["Midday"], sunset: ["Sunset"], tokyo: ["Night"] },
    // the same choices in the words of emma/effects.js
    HOURS = { hills: "morning", city: "noon", sunset: "sunset", tokyo: "night" };
  const calmT = { go: 0, on: false };
  function calmTop(dt) {
    const tr = $("tricks").className !== "";
    if (tr !== calmT.tr) document.body.classList.toggle("tricking", (calmT.tr = tr));
    const live = INP.go || flying || (!!DRIVE.now && speed > 1);
    calmT.go = clamp(calmT.go + (live ? dt : -dt * 0.8), 0, 1);
    const on = calmT.on ? calmT.go > 0 : calmT.go >= 1;
    if (on !== calmT.on) document.body.classList.toggle("going", (calmT.on = on));
    if (here !== calmT.here) {
      calmT.here = here;
      calmT.new = 5;
      $("place").classList.add("new");
    }
    if (calmT.new > 0 && (calmT.new -= dt) <= 0) $("place").classList.remove("new");
  }
  let wasUp = false; // super jump: a stronger push at every take-off
  ON.step.push((dt, t) => {
    for (const k in SHOW) SHOW[k].count = 0;
    const p = RIG.position;
    const sky = fete.on ? (fete.step === "sunrise" ? "hills" : "tokyo") : has("sky") ? SAVE.sky : "auto";
    // The home island borrows the light of one of its places, the rest of the world gets the hour
    const P = p.x < 8000 && PLACES.find(q => q.id === sky),
      hour = (!P && HOURS[sky]) || "auto";
    if (SKY.now !== hour) SKY.set(hour);
    if (P) {
      light(P.x, P.z);
      LAMP.value .multiplyScalar(0) .setRGB(lampC[0] + 0.1, lampC[1] + 0.09, lampC[2] + 0.12)
        .multiplyScalar(U.uNight.value * 1.7);
    }
    if (!open()) running(dt, t);
    for (const f of ON.show) f(show, t);
    spots(t);
    coins(dt, t);
    tricks(dt);
    rocketing(dt);
    restRivals();
    rivalMount(dt);
    nextCard(dt);
    guide(dt);
    hints(dt);
    calmTop(dt);
    pop(dt, t);
    if (flying && !wasUp && !DRIVE.now && has("jump") && !MV.launched && vy > 4 && vy < 7.9) vy = MV.vyWas = 9.3;
    wasUp = flying;
    if (has("energy")) ENERGY.now = ENERGY.max;
    if (here && !SAVE.seen.includes(here.id)) {
      SAVE.seen.push(here.id);
      store.save();
    }
    if (SAVE.trail !== "none" && speed > 4)
      FX.trail(p.x, p.y + 0.25, p.z, SAVE.trail === "rainbow" ? RAINBOW[Math.floor(t * 6) % 5] : TRAILS[SAVE.trail][3]);
    if (saveT > 0 && (saveT -= dt) <= 0) store.save();
    for (const k in SHOW) {
      const m = SHOW[k];
      m.visible = m.count > 0;
      if (m.visible) {
        m.instanceMatrix.updateRange.count = m.count * 16;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) {
          m.instanceColor.updateRange.count = m.count * 3;
          m.instanceColor.needsUpdate = true;
        }
      }
    }
  });
  ON.put.push(() => {
    skills();
    hud();
    $("photo").hidden = true;
    hush();
    quest.rocket = Math.min(quest.rocket, 0.01);
  });

  // ---------- the goals screen ----------
  const STAR =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.8 3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>',
    el = (tag, cls, s) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (s !== undefined) e.textContent = s;
      return e;
    };
  function standBy(x, z, y0) {
    let best = null;
    for (let r = 3.4; r < 9 && !best; r += 1.4)
      for (let i = 0; i < 12 && !best; i++) {
        const a = (i / 12) * TAU + 2.6,
          X = x + Math.sin(a) * r,
          Z = z + Math.cos(a) * r,
          y = groundH(X, Z);
        if (landDist(X, Z) > 2 && clear(X, Z, y, 0.4) && floorAt(X, Z, 9) < y + 0.5 && !roomAt(X, Z) && Math.abs(y - y0) < 2.5)
          best = [X, Z, Math.atan2(x - X, z - Z)];
      }
    return best || [x, z, 0];
  }
  function trackGoal(g) {
    islandGuide.clear();
    hush();
    SAVE.track = g === FETE ? null : g.id; // clearing a mission returns the guide to the pending festa
    trip.t = 0;
    store.save();
    hud();
    $("goals").close();
  }
  function goThere(g) {
    // only to places Emma has already been to
    const q = aim(g) || PLACES[0].at,
      P = PLACES.reduce((a, b) => (rectDist(q[0], q[1], b) < rectDist(q[0], q[1], a) ? b : a));
    trackGoal(g);
    travel({ ...P, at: standBy(q[0], q[1], groundH(q[0], q[1])) }).then(hud);
  }
  const near = g => {
    const q = aim(g);
    return q && PLACES.some(P => seenPlace(P.id) && rectDist(q[0], q[1], P) < 22);
  };
  function pickRow(title, id, list, now, set, ok) {
    const box = el("div", "row"),
      h = el("h3", "", title),
      l = el("div", "links");
    l.id = id;
    for (const [k, [n]] of Object.entries(list)) {
      const b = el("button", "key", n),
        can = ok(k);
      b.disabled = !can;
      b.setAttribute("aria-pressed", now() === k);
      b.onclick = () => {
        set(k);
        store.save();
        for (const item of l.children) item.setAttribute("aria-pressed", item === b);
      };
      l.append(b);
    }
    box.append(h, l);
    return box;
  }
  function goalAction(g, name, fn, cls = "key") {
    const b = el("button", cls, name);
    b.dataset.id = g.id + name;
    b.setAttribute("aria-label", name + " · " + g.name);
    b.onclick = fn;
    return b;
  }
  function missionCard(g, current) {
    const F = g === FETE ? host : FRIENDS[LIGHTS[g.id].who],
      q = aim(g),
      p = RIG.position;
    const li = el("li", "goal"),
      f = el("i", "face"),
      heading = el("div"),
      details = el("div", "details"),
      acts = el("div", "acts");
    f.innerHTML = faceOf(F);
    const title = el("h4", "", g.name);
    if (g === current) {
      li.classList.add("current");
      title.append(el("small", "", g === FETE || g.id === SAVE.track ? "Tracking" : "Suggested"));
    }
    heading.append(title);
    if (q) {
      const distance = Math.round(Math.hypot(q[0] - p.x, q[1] - p.z));
      heading.append(el("p", "where", islandGuide.area(q[0], q[1]) + " · " + distance + " m"));
    }
    const T = g.kind && trialOf(g.id);
    let next = planText(g);
    if (!giver(g)) {
      if (T)
        next =
          T.kind === "dance" ? "Go to the dance stage" : perInput(["Press E at the start ring", "Tap Play at the start ring"]);
      if (g.id === "look") next = "Climb the lookout";
      if (g.id === "tower") next = "Fly to the roof";
    }
    if (ITEMS[g.id] && carry && carry !== g.id) next = "Finish delivering the " + ITEMS[carry].name + " first";
    details.append(el("strong", "", next));
    if (g.about && g.about !== next + ".") details.append(el("p", "", g.about));
    if (T) details.append(el("p", "facts", "Bronze " + aimText(T, 2) + " · Gold " + aimText(T, 0)));
    if (g.id === "pups") {
      const following = SAVE.pups.filter(v => v === 1).length;
      details.append(
        el("p", "facts", g.have() + " home · " + following + " following · " + (g.need - following - g.have()) + " missing"),
      );
    } else if (g.need > 1 && giver(g))
      details.append(el("p", "facts", Math.min(g.have(), g.need) + " of " + g.need + (g.unit || "")));
    if (ITEMS[g.id])
      details.append(
        el(
          "p",
          "facts",
          ITEMS[g.id].spill ? "Walk without jumping or dashing." : "Deliver within " + ITEMS[g.id].warm + " seconds.",
        ),
      );
    acts.append(goalAction(g, "Show the way", () => trackGoal(g)));
    if (["fruit", "pups", "photos"].includes(g.id)) {
      acts.append(
        goalAction(
          g,
          "View map",
          () => {
            $("goals").close();
            openMap(g.id);
          },
          "way2",
        ),
      );
    }
    if (near(g)) acts.append(goalAction(g, "Go there", () => goThere(g), "way2"));
    li.append(f, heading, details, acts);
    return li;
  }
  // The goals screen is a list of parts ("groups"); the filter at the top shows one of them.
  function openGoals() {
    if (busy || !ready || dance.on || TALK.on || fete.on) return;
    held.clear();
    const box = $("goalList"),
      groups = [],
      first = now(),
      open = GOALS.filter(canDo),
      locked = GOALS.filter(g => !isDone(g.id) && !can(g)),
      done = GOALS.filter(g => isDone(g.id)),
      areas = [...PLACES, { id: "all", name: "Across the island" }];
    if (festaReady()) open.unshift(FETE);
    // Keep the current objective at the top, then use the original progression within each area.
    const priority = first?.place || here?.id;
    areas.sort((a, b) => (b.id === priority) - (a.id === priority));
    open.sort((a, b) => (b === first) - (a === first));
    // One part of the list; gives back its <ul>
    function part(title, cls, status, area, count) {
      const li = el("li", "group"),
        ul = el("ul", cls),
        heading = el("h3", "", title);
      if (count) heading.append(el("span", "", count));
      li.append(heading, ul);
      box.append(li);
      groups.push({ li, status, area });
      return ul;
    }
    goalsProgress();
    box.replaceChildren();
    for (const area of areas) {
      const available = open.filter(g => g.place === area.id);
      if (!available.length) continue;
      const total = GOALS.filter(g => g.place === area.id).length,
        got = done.filter(g => g.place === area.id).length;
      const ul = part(area.name, "cards", "available", area.id, `${got}/${total} lights`);
      for (const g of available) ul.append(missionCard(g, first));
    }
    if (locked.length) part("Locked", "dots", "locked").append(...locked.map(lockedGoal));
    if (done.length) part("Completed", "dots", "done").append(...done.map(finishedGoal));
    const visitors = Object.values(FRIENDS).filter(f => f.tip && f.w),
      met = `${visitors.filter(f => SAVE.met.includes(f.id)).length}/${visitors.length}`;
    part("Meet the eight", "cards", "visits", null, met + " met").append(...visitors.map(visitorCard));
    goalsFilter(groups, [
      ["", "All missions"],
      ["visits", `Meet the eight (${met})`],
      open.length && ["available", `Available (${open.length})`],
      ...areas.map(area => groups.some(g => g.area === area.id) && [area.id, area.name]),
      locked.length && ["locked", `Locked (${locked.length})`],
      done.length && ["done", `Completed (${done.length})`],
    ]);
    goalsExtras();
    const D = $("goals");
    if (!D.open) {
      SFX.page();
      D.showModal();
      D.scrollTop = 0;
    }
  }
  // Above the list: how many lights are home, a row of lamps, and what the next ones bring
  function goalsProgress() {
    const n = stars(),
      left = n < PARTY ? PARTY - n : GOALS.length - n,
      bar = el("div", "lamps"),
      next = UNLOCKS.find(u => u.n > n);
    text("goalsTitle", `${n} of ${GOALS.length} lights`);
    bar.setAttribute("aria-hidden", "true");
    for (let i = 0; i < GOALS.length; i++) bar.append(el("i", (i < n ? "lit" : "") + (i === PARTY - 1 ? " mark" : "")));
    const progress = festaReady()
      ? `The festa is ready! Talk to ${host.name} in the village.`
      : !left
        ? "Every light is home."
        : left + (left === 1 ? " light " : " lights ") + (n < PARTY ? "until the festa." : "left to find.");
    const reward = next && next.n !== PARTY ? ` Next at ${next.n} lights · ${next.name}` : "";
    $("nextUp").replaceChildren(bar, el("p", "", progress + reward));
  }
  function lockedGoal(g) {
    const li = el("li"),
      w = el("span", "", g.name),
      reason =
        g.id === "treasure"
          ? "Complete Pond friend to ride the capybara."
          : g.fly
            ? `Unlock flying at ${FLYAT} lights.`
            : `Unlock the glider at ${g.lock} lights.`;
    li.innerHTML = STAR;
    w.append(el("small", "", reason));
    li.append(w);
    return li;
  }
  // A light that is home. A challenge also shows the best result, the next medal and a button to play it again
  function finishedGoal(g) {
    const T = g.kind && trialOf(g.id),
      m = T ? SAVE.medals[g.id] || 0 : 4,
      li = el("li", `m${m}`),
      w = el("span", "", g.name);
    li.innerHTML = STAR;
    li.append(w);
    if (!T) return li;
    const rec = SAVE.records[g.id],
      best = rec !== undefined ? valueText(T, rec) + ". " : "",
      aim = m < 3 ? `${MEDALS[m + 1]}: ${aimText(T, 2 - m)}` : "Gold",
      extra = daily() === T && SAVE.daily !== dayNow() ? ". Today: 15 coins" : "";
    w.append(el("small", "", best + aim + extra));
    li.append(goalAction(g, "Play", () => playAgain(T), "way2"));
    return li;
  }
  function playAgain(T) {
    islandGuide.clear();
    $("goals").close();
    const q = T.at,
      P = PLACES.reduce((a, b) => (rectDist(q[0], q[1], b) < rectDist(q[0], q[1], a) ? b : a));
    travel({ ...P, at: q.slice() }).then(() => begin(T));
  }
  function visitorCard(f) {
    const li = el("li", "goal"),
      portrait = el("i", "face"),
      heading = el("div"),
      acts = el("div", "acts"),
      title = el("h4", "", f.name),
      { x, z } = f.hot,
      distance = Math.round(Math.hypot(x - RIG.position.x, z - RIG.position.z));
    portrait.innerHTML = faceOf(f);
    if (SAVE.met.includes(f.id)) title.append(el("small", "", "Met"));
    heading.append(title, el("p", "where", islandGuide.area(x, z) + " · " + distance + " m"));
    acts.append(
      goalAction(f, "Show the way", () => {
        $("goals").close();
        islandGuide.visit(f);
      }),
    );
    li.append(portrait, heading, acts);
    return li;
  }
  // choices: [value, caption]; a value is the area or the status of a group
  function goalsFilter(groups, choices) {
    const filter = $("goalFilter");
    filter.replaceChildren();
    for (const choice of choices) {
      if (!choice) continue;
      const item = el("option", "", choice[1]);
      item.value = choice[0];
      filter.append(item);
    }
    filter.onchange = () => {
      for (const group of groups)
        group.li.hidden = !!filter.value && filter.value !== group.area && filter.value !== group.status;
      $("goals").scrollTop = 0;
    };
  }
  // Below the list: the time of day, once it is unlocked, and the purse
  function goalsExtras() {
    const X = $("extras"),
      setSky = k => {
        SAVE.sky = k;
      };
    X.replaceChildren();
    if (has("sky")) {
      X.append(
        pickRow(
          "Time of day",
          "skies",
          SKIES,
          () => SAVE.sky,
          setSky,
          () => true,
        ),
      );
    }
    const best = SAVE.combo.toLocaleString("en");
    X.append(el("p", "facts", `${SAVE.purse} coins to spend at Nico's stall in the village. Best combo: ${best}.`));
  }
  const QUESTCSS = `
#goalsBtn { gap: 5px; }
#goalsBtn svg { width: 20px; height: 20px; fill: var(--yuzu); stroke: var(--yuzu-edge); stroke-width: 1.4; }
#fruit.bump i { animation: bump .25s; } @keyframes bump { 40% { transform: scale(1.45); } }
.trial #danceStop { display: none; }
#stripTime:empty { display: none; }
.trial #say, .trial .place, .trial #help, .trial .top { visibility: hidden; }
.talk .quest { visibility: hidden; }
.top { align-items: center; }
.top #fruit { min-height: 40px; border-radius: 12px; box-shadow: 0 4px 0 var(--edge); order: 8; pointer-events: none; }
.top #goalsBtn { order: 9; }
.top > *, .place { transition: opacity .25s, transform .08s, visibility .25s; }
.going .top > a, .going .place:not(.new), .carded .place, .tricking .place, .carded .top > :not(#goalsBtn):not(#fruit) {
  opacity: 0; visibility: hidden;
}
#goalsBtn.won { animation: won .9s cubic-bezier(.2, 1.6, .4, 1); }
@keyframes won { 25% { transform: scale(1.35) rotate(-4deg); background: var(--yuzu); } 60% { background: var(--yuzu); } }
#strip {
  position: fixed; top: var(--t); left: var(--l); display: flex; align-items: center; gap: 10px; min-height: 52px;
  padding: 5px 6px 5px 14px; border-radius: 16px; background: var(--ink); color: var(--paper);
}
#strip > div { display: grid; line-height: 1.15; }
#stripName { font-size: 13px; font-weight: 700; }
#stripAim { font-size: 13px; color: #cfe0dc; }
#stripTime { font: 400 24px/1.1 var(--display); font-variant-numeric: tabular-nums; min-width: 4.1em; }
#strip.hurry #stripTime { color: #ff9d8a; }
#stripN { font-weight: 700; font-size: 16px; color: var(--yuzu); min-width: 3.2em; }
#stripWay { flex: none; width: 26px; height: 26px; fill: var(--yuzu); }
#strip .key {
  min-height: 44px; min-width: 44px; padding: 4px 10px; background: #24505d; box-shadow: none; color: inherit;
  font-size: 14px;
}
.rocket #strip .key, .rocket #stripWay, .rocket #stripN { display: none; }
#tricks {
  position: fixed; left: var(--l); top: calc(var(--t) + 64px); display: grid; grid-template-columns: auto auto auto;
  align-items: baseline; gap: 0 9px; padding: 5px 14px 9px; border-radius: 14px; background: var(--paper); font-weight: 700;
  opacity: 0; transform: translate(-12px, 0); transition: opacity .15s, transform .15s; pointer-events: none;
  overflow: hidden;
}
#tricks.on { opacity: 1; transform: none; }
#tricks.bank { background: var(--yuzu); }
#tricks b { font: 400 19px/1.2 var(--display); font-variant-numeric: tabular-nums; }
#trickX { color: var(--ipe); }
.bank #trickX, .bank #trickBar { visibility: hidden; }
#trickName { font-size: 14px; }
#trickBar { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--ipe); transform-origin: left; }
#prize {
  position: fixed; left: 50%; top: 24%; z-index: 3; display: flex; align-items: center; gap: 12px;
  max-width: min(560px, 92vw); padding: 10px 12px 10px 14px; border-radius: 18px; background: var(--paper); opacity: 0;
  visibility: hidden; transform: translate(-50%, -14px) scale(.92);
  transition: opacity .16s, transform .2s cubic-bezier(.2, 1.6, .4, 1), visibility .2s; pointer-events: none;
}
#prize.on { opacity: 1; visibility: visible; transform: translate(-50%, 0); }
#prize.on button { pointer-events: auto; }
#prize > svg {
  flex: none; width: 52px; height: 52px; fill: #cfd8d4; stroke: #a9b5b0; stroke-width: 1; stroke-linejoin: round;
}
#prize div { display: grid; min-width: 0; margin-right: 4px; }
#prizeTitle { font: 400 22px/1.15 var(--display); }
#prizeSub { font-size: 15px; font-weight: 700; }
#prize .key { background: #e6f1ea; white-space: nowrap; }
#prizeAgain { background: var(--yuzu) !important; box-shadow: 0 4px 0 var(--yuzu-edge); }
#prize.m5 { background: var(--yuzu); }
#prize.m5 > svg { fill: #fff; stroke: var(--yuzu-edge); }
#prize.big { padding: 18px 26px; }
#prize.big #prizeTitle { font-size: clamp(28px, 5vw, 52px); white-space: nowrap; }
#prize.big > svg { width: 84px; height: 84px; }
#prize.m1 > svg, .m1 > svg { fill: #d98a50 !important; stroke: #a85f2c !important; }
#prize.m2 > svg, .m2 > svg { fill: #c9d6e0 !important; stroke: #8fa1ae !important; }
#prize.m3 > svg, #prize.m4 > svg, .m3 > svg, .m4 > svg { fill: var(--yuzu) !important; stroke: var(--yuzu-edge) !important; }
#say2 { z-index: 2; } 
#goals {
  width: min(980px, calc(100vw - var(--l) - var(--r))); max-height: calc(100dvh - var(--t) - var(--b));
  padding: 0 16px 20px; scroll-padding-block: 80px 12px;
}
#goals .maphead {
  top: 0; display: grid; grid-template-columns: 1fr minmax(120px, 200px) auto; gap: 10px;
  margin: 0 0 14px; padding: 10px 0 14px; border-bottom: 2px solid #e6f1ea;
}
#goals h2 { font-size: clamp(18px, 3vw, 26px); }
#goalFilter {
  width: 100%; min-width: 0; min-height: 44px; padding: 0 9px; background: var(--paper);
  border: 2px solid var(--edge); border-radius: 12px; font: 700 16px var(--body); color: inherit; cursor: pointer;
}
#goals ul { list-style: none; margin: 0; padding: 0; } #goals p { margin: 0; }
#nextUp { display: grid; gap: 8px; margin-bottom: 18px; }
#nextUp > p { font-weight: 700; font-size: 15px; line-height: 1.35; }
#goalList .group { display: block; padding: 0; border: 0; margin-bottom: 20px; }
#goalList .group > h3 {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px;
  font: 400 18px/1.22 var(--display);
}
#goalList h3 span { flex: none; font: 700 14px var(--body); font-variant-numeric: tabular-nums; }
#goalList .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(282px, 100%), 1fr)); gap: 12px; }
#goalList .goal {
  display: grid; grid-template-columns: 46px minmax(0, 1fr); grid-template-rows: auto 1fr auto;
  gap: 8px 10px; padding: 12px 12px 16px; border: 0; border-radius: 16px; background: #eef4ed;
}
#goalList .current { background: #fff3c8; box-shadow: inset 0 0 0 2px var(--yuzu); }
#goalList h4 { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; margin: 0; font: 700 17px/1.25 var(--body); }
#goalList h4 small { padding: 3px 7px; background: var(--ink); color: var(--paper); font-size: 12px; border-radius: 8px; }
#goalList .goal p, #goalList .details { font-size: 15px; line-height: 1.35; }
#goalList .details { align-self: start; }
#goalList .details, #goalList .acts { grid-column: 1 / -1; }
#goalList .goal strong { color: #176544; }
#goalList .where, #goals .facts {
  margin-top: 4px; font-size: 14px !important; font-weight: 700; color: #3c5963; font-variant-numeric: tabular-nums;
}
#goalList .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
#goals .acts .key { flex: 1; padding-inline: 10px; background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
#goals .way2 { min-height: 44px; min-width: 44px; padding: 0 8px; border: 0; background: none; text-decoration: underline; }
@media (max-width: 540px) {
  #goals { padding-inline: 12px; scroll-padding-top: 130px; }
  #goals .maphead { grid-template-columns: 1fr auto; }
  #goalFilter { grid-column: 1 / -1; grid-row: 2; }
  #goalList .group > h3 { font-size: 16px; }
}
@media (max-height: 500px) {
  #goals .maphead { margin-bottom: 8px; padding: 6px 0 10px; }
  #nextUp { margin-bottom: 10px; gap: 5px; }
  #goalList .cards { grid-template-columns: repeat(auto-fill, minmax(min(244px, 100%), 1fr)); }
}
#extras { display: grid; gap: 18px; }
#extras h3 { margin: 0 0 10px; font: 700 17px/1.25 var(--body); }
#extras .key[aria-pressed="true"] { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
#extras .key:disabled { opacity: .55; cursor: default; }
.lamps { display: flex; gap: 4px; }
.lamps i { flex: 1; height: 14px; border-radius: 7px; background: #e1e9e2; }
.lamps .lit { background: var(--yuzu); }
.lamps .mark { outline: 3px solid var(--ipe); outline-offset: 1px; }
.goal .face { width: 46px; height: 46px; border-radius: 12px; overflow: hidden; background: #bfe4ef; }
.face svg { display: block; }
.dots { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 6px 14px; }
#goalList .dots li {
  display: flex; align-items: center; gap: 9px; min-height: 40px; padding: 2px 0; border: 0; font-weight: 700;
  font-size: 15px;
}
.dots span { flex: 1; line-height: 1.2; }
.dots small { display: block; font-size: 13px; font-weight: 500; }
.dots svg { flex: none; width: 24px; height: 24px; fill: none; stroke: #a9b5b0; stroke-width: 1.8; stroke-linejoin: round; }
#prizeTrue { margin-top: 3px; font-size: 14px; font-weight: 500; line-height: 1.3; max-width: 44ch; white-space: normal; }
#prizeTrue:empty { display: none; }
#prizeLink { text-decoration: none; }
@media (max-width: 700px) {
  #strip { right: var(--r); top: calc(var(--t) + 56px); gap: 8px; }
  #strip > div { flex: 1; }
  #stripTime { min-width: 3.6em; font-size: 21px; }
  #tricks { top: calc(var(--t) + 122px); }
  #prize { top: 22%; flex-wrap: wrap; width: 92vw; }
  #prize div { flex: 1 1 60%; }
  #prize .key { flex: 1; }
  .top { justify-content: space-between; gap: 5px; }
  .top .key { font-size: 14px; }
  .top a { margin-left: 0; }
  .top #fruit, .top #goalsBtn { padding-inline: 8px; }
  .carded .top { justify-content: flex-end; }
}
@media (max-height: 500px) and (min-width: 560px) {
  #strip { min-height: 44px; padding: 3px 4px 3px 12px; gap: 9px; }
  #stripTime { font-size: 20px; }
  #strip .key { min-height: 40px; }
  #tricks { top: calc(var(--t) + 56px); }
  #prize { top: var(--t); }
  #prize.big { top: 14%; }
  #prizeTitle { font-size: 19px; }
  #prizeSub { font-size: 14px; }
  #prize div { flex: none; white-space: nowrap; }
  #prize { max-width: none; width: max-content; }
  #prize .key { padding: 6px 12px; font-size: 14px; }
  #prize > svg { width: 42px; height: 42px; }
}
`;
  ON.setup.push(() => {
    const css = el("style");
    css.textContent = QUESTCSS;
    document.head.append(css);
    const add = (id, html, attrs = {}) => {
      const e = el("div");
      e.id = id;
      e.innerHTML = html;
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      $("fade").before(e);
      return e;
    };
    add(
      "strip",
      '<div><span id="stripName"></span><b id="stripTime"></b></div><div><b id="stripN"></b>' +
      '<span id="stripAim"></span></div><svg id="stripWay" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 2 21 21l-9-4.6L3 21z"/></svg><button class="key" id="stripAgain">Retry</button>' +
      '<button class="key" id="stripLeave">Leave</button>',
    ).hidden = true;
    add("tricks", '<span id="trickName"></span><b id="trickPts"></b><b id="trickX"></b><i id="trickBar"></i>', {
      "aria-hidden": "true",
    });
    add(
      "prize",
      `${STAR}<div><span id="prizeTitle"></span><span id="prizeSub"></span><span id="prizeTrue"></span></div>` +
      '<a class="key" id="prizeLink" target="_blank" rel="noopener" hidden></a>' +
      '<button class="key" id="prizeBrag" hidden>Share</button>' +
      '<button class="key" id="prizeAgain">Again</button><button class="key" id="prizeShut">Close</button>',
      { role: "status" },
    );
    $("stripAgain").onclick = $("prizeAgain").onclick = () => begin(quest.on || quest.last);
    $("stripLeave").onclick = stopRace;
    $("prizeShut").onclick = () => card(null);
    $("prizeBrag").onclick = () => {
      clearTimeout(card.t);
      share(card.now.brag);
    };
    addEventListener(
      "keydown",
      e => {
        if (
          e.repeat ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          busy ||
          TALK.on ||
          $("shop").open ||
          $("goals").open ||
          $("map").open
        )
          return;
        const again = card.open && card.now.again;
        if (e.code === "KeyZ" && (quest.on || again)) begin(quest.on || quest.last);
        else if (e.code === "Escape" && (quest.on || again)) quest.on ? stopRace() : card(null);
        else return;
        e.stopImmediatePropagation();
        e.preventDefault();
      },
      true,
    );
    const G = $("goalsBtn");
    G.innerHTML = `${STAR}<b id="goalN"></b>`;
    $("fruit").setAttribute("aria-label", "Coins");
    document.querySelector(".top").append($("fruit"));
    $("help").hidden = true; // the hints say it when it is needed
    const filter = el("select");
    filter.id = "goalFilter";
    filter.setAttribute("aria-label", "Filter missions by area or progress");
    $("goalsClose").before(filter);
    const D = $("goals"),
      up = el("div"),
      X = el("div");
    up.id = "nextUp";
    X.id = "extras";
    $("goalList").before(up);
    $("again").before(X);
    for (const e of [...D.children]) if (e.tagName === "H3" || e.id === "hats") e.remove();
    G.onclick = $("guide").onclick = openGoals;
    $("goalsClose").onclick = () => D.close();
    D.onclick = e => {
      if (e.target !== D) return;
      const r = D.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) D.close();
    };
    makeShow();
    for (const k of SAVE.coins) GOT.add(k);
    layCoins();
    readCoins();
    FESTA.set(stars(), GOALS.length);
    unlock();
    hud();
  });
  function pins() {
    const current = now(),
      available = GOALS.filter(canDo);
    if (festaReady()) available.push(FETE);
    return available
      .map(g => ({ g, q: aim(g) }))
      .filter(o => o.q)
      .map(({ g, q }) => ({ x: q[0], z: q[1], id: g.id, name: g.name, now: g === current }));
  }
  return {
    clear,
    callers,
    now,
    aim,
    canDo,
    pins,
    coinSpots: () =>
      Array.from(COINCELL.values()) .flat()
        .filter(c => !GOT.has(c.id)),
    nextText: () => (now() ? planText(now()) : ""),
    quest,
    race,
    stopRace,
    finishTrial: finish,
    shootGoal,
    check,
    hud,
    openGoals,
    begin,
    trialOf,
  };
})();
const { quest, race, stopRace, finishTrial, shootGoal, check, hud, openGoals } = QUESTS;
