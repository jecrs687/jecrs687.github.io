// What is on the island. Each place lists its things once (cheap: just notes of what goes where); the engine builds the
// actual geometry only for the chunks around Emma. To add a place: give it land, a FLAT, a PATH, an entry in PLACES and a
// function in BUILDERS.
"use strict";
// Zero (also used for invalid input) keeps the original art direction and saved routes.
const ISLAND_SEED = (() => {
  const raw = new URLSearchParams(location.search).get("seed");
  const n = Number(raw);
  return /^-?\d+$/.test(raw) && Number.isSafeInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : 0;
})();
// Key the decoration by address so streaming order cannot change the look of a street.
// Keep these choices independent of the generator used by collisions and roof gameplay.
const facadePattern = (x, z) =>
  ISLAND_SEED ? Math.floor(hash2(ISLAND_SEED, Math.round(x * 10) * 4096 + Math.round(z * 10)) * 0x1000000) : 0;

const PLACES = [
  {
    id: "hills",
    name: "Hills of Brazil",
    sub: "Sunrise",
    x: -120,
    z: 10,
    w: 44,
    d: 40,
    at: [-112, 30, 0.5],
    line: "Hi, I'm Emma. Friends call me Leli. I love a good sunrise, so my world starts with one.",
    fact: { title: "Origin", chips: ["Brazilian-Italian", "Sunrise lover", "Emma · Leli", "@jecrs687"] },
    env: {
      top: "#4f6fb0",
      low: "#ffc08a",
      haze: "#f0b594",
      hemi: ["#ffe3cf", "#7a7a4a", 0.92],
      key: ["#ffc794", 2.25],
      fill: ["#b9c4ff", 0.55],
      sun: [0.62, 0.42, 0.66],
      night: 0,
      day: 1,
      deep: "#2f7f9e",
      shallow: "#7fd0c4",
      cloud: "#ffd9c2",
      bits: "#ffe08a",
    },
  },
  {
    id: "city",
    name: "The city",
    sub: "Midday",
    x: 0,
    z: 0,
    w: 48,
    d: 42,
    at: [-24.4, -3, 1.45],
    line: "By day I build for the web and for phones, from the front end down to the database.",
    fact: {
      title: "Everyday stack",
      bars: [
        ["Next.js", 90], ["Node.js", 90], ["TypeScript", 90], ["React Native", 90], [".NET Core", 85], ["Python", 85],
        ["SQL", 85],
      ],
    },
    env: {
      top: "#3f93dc",
      low: "#bfe4f7",
      haze: "#c9e4f0",
      hemi: ["#eaf5ff", "#8d8a78", 0.95],
      key: ["#fff3df", 2.3],
      fill: ["#cfe0ff", 0.5],
      sun: [-0.45, 0.78, 0.44],
      night: 0,
      day: 1,
      deep: "#1f7fb4",
      shallow: "#6fd6d2",
      cloud: "#ffffff",
      bits: "#ffffff",
    },
  },
  {
    id: "tokyo",
    name: "Tokyo back street",
    sub: "Night",
    x: 118,
    z: 4,
    w: 46,
    d: 30,
    at: [84, 4, 1.57],
    line: "Anime and J-pop pulled me down a rabbit hole I never climbed out of. Selfie first.",
    fact: { title: "Anime & J-pop", chips: ["Anime", "J-pop", "Learning 日本語", "ありがとう"] },
    env: {
      top: "#0f143c",
      low: "#58307a",
      haze: "#3a2f6c",
      hemi: ["#a4a4ea", "#6a5a94", 1.05],
      key: ["#a9b8ff", 1.05],
      fill: ["#ff9ac8", 0.5],
      sun: [-0.35, 0.74, 0.5],
      night: 1,
      day: 0.42,
      deep: "#0d1440",
      shallow: "#28407a",
      cloud: "#4a4478",
      bits: "#ffb3cf",
    },
  },
];
const COUNTRY = {
  top: "#4a9be0",
  low: "#d3ecf5",
  haze: "#d2e6ea",
  hemi: ["#eef6ff", "#7d8a55", 0.92],
  key: ["#fff0d8", 2.2],
  fill: ["#c8d6ff", 0.5],
  sun: [0.1, 0.72, 0.62],
  night: 0,
  day: 1,
  deep: "#2487b4",
  shallow: "#7addd0",
  cloud: "#ffffff",
  bits: "#fff3b0",
};

// ---------- the island ----------
LAND.push(
  { a: [-122, 8], r: 50 },
  { a: [-14, 0], b: [14, 0], r: 58 },
  { a: [98, 4], b: [140, 0], r: 44 },
  { a: [-122, 8], b: [120, 4], r: 24 },
  { a: [-60, 30], b: [-58, 60], r: 15 },
  { a: [66, -20], b: [70, -46], r: 14 },
);
HILLS.push(
  { x: -152, z: -16, r: 15, h: 7.5 },
  { x: -128, z: -34, r: 17, h: 5 },
  { x: -158, z: 26, r: 13, h: 3.6 },
  { x: -96, z: -30, r: 12, h: 3 },
  { x: -64, z: -14, r: 10, h: 2.6 },
  { x: 62, z: 22, r: 10, h: 2.4 },
  { x: -58, z: 62, r: 7, h: 1.6 },
);
FLATS.push(
  { x: 0, z: 0, w: 46, d: 40, y: 1, soft: 8, paved: 0.5 },
  { x: 119, z: 3, w: 44, d: 27, y: 1, soft: 8 },
  { x: 111.5, z: 5, w: 34.5, d: 19, y: 1, soft: 0.1, paved: 1 },
  { x: 118, z: -15, w: 5.4, d: 4, y: 1, soft: 0.1, paved: 1 },
  { x: 118, z: 26, w: 5.4, d: 4, y: 1, soft: 0.1, paved: 1 },
  { x: 156, z: 4, w: 11.4, d: 9, y: 1, soft: 0.1, paved: 0.5 },
  { x: 119, z: -19.6, w: 44, d: 3.4, y: 1, soft: 0.1, keep: true },
  { x: -112, z: 24, r: 11, y: 1.5, soft: 9, paved: 0 },
  { x: -112, z: -8, w: 11, d: 7, y: 1.6, soft: 8 },
  { x: -138, z: 12, r: 7, y: 0.75, soft: 5 },
  { x: -152, z: -16, r: 3.2, y: 8.4, soft: 5, paved: 0 },
  { x: -86, z: 14, r: 5, y: 1.5, soft: 6, paved: 0 },
  { x: 60.5, z: 15.5, r: 3.4, y: 1.9, soft: 2.5 }, // under the gazebo
);
PATHS.push(
  {
    w: 1.5,
    pts: [[-112, 24], [-98, 20], [-86, 14], [-70, 6], [-56, 3], [-46, 0]],
  },
  {
    w: 1.5,
    pts: [[46, 0], [58, 4], [66, 8], [75, 4]],
  },
  {
    w: 1.1,
    pts: [[-116, 20], [-126, 8], [-136, -2], [-146, -4], [-152, -12]],
  },
  {
    w: 1,
    pts: [[-112, 24], [-113, 8], [-112, 2]],
  },
  {
    w: 1.1,
    pts: [[-70, 6], [-64, 24], [-60, 40], [-58, 58]],
  },
  {
    w: 1.1,
    pts: [[66, 8], [67, -8], [68, -26], [70, -42]],
  },
  {
    w: 0.8,
    paved: 0.5,
    pts: [[146, 11], [149, 17], [147.6, 23], [140, 27.4], [131, 28.4], [122, 28]],
  },
);
const G_WEST = rgbOf("#6d9a3a"),
  G_MID = rgbOf("#5da24a"),
  G_EAST = rgbOf("#3f6f52");
const grassAt = (x, z) => {
  const a = smooth(-95, -50, x),
    b = smooth(45, 85, x);
  const g = [0, 1, 2].map(k => lerp(lerp(G_WEST[k], G_MID[k], a), G_EAST[k], b));
  for (const [X, Z, R] of BARE) {
    const u = 1 - smooth(R * 0.75, R, Math.hypot(x - X, z - Z));
    if (u > 0) return g.map((v, k) => lerp(v, G_ROCK[k], u));
  }
  return g;
};
const BARE = [],
  G_ROCK = rgbOf("#a08468"); // round spots where the ground is bare rock

// ---------- countryside: planted chunk by chunk from the chunk's own number, so it always grows back the same ----------
const KEEP = []; // round spots the wild plants leave free
// Something wild of size s would grow through a wall, a bench or another thing that was put there by hand
function taken(x, z, s) {
  const room = 0.5 * s + 0.3,
    y = groundH(x, z);
  for (const o of cellAt(x, z)?.solids || []) {
    if (o.y0 > y + 1 || o.y1 < y) continue;
    if (o.r) {
      if (Math.hypot(x - o.x, z - o.z) < o.r + room) return true;
      continue;
    }
    const [u, v] = [x - o.x, z - o.z],
      across = Math.max(0, Math.abs(o.c * u - o.s * v) - o.w),
      along = Math.max(0, Math.abs(o.s * u + o.c * v) - o.d);
    if (Math.hypot(across, along) < room) return true;
  }
  return false;
}
function* plantWild(c) {
  // stops now and then, so planting is spread over a few frames
  const r = mulberry32((hash2(c.i, c.j) * 1e9) | 0),
    w = c.wild;
  const cx = c.x + CH / 2,
    cz = c.z + CH / 2;
  if (cx > 8000) {
    malta.plant(c, r);
    return;
  }
  if (cx > 700) {
    vesuvio.plant(c, r);
    return;
  }
  if (landDist(cx, cz) < -16) return;
  const west = cx < -72,
    east = cx > 58,
    inFlat = (x, z, pad) =>
      FLATS.some(f =>
        f.paved !== undefined || f.keep ? (f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f)) < pad : false,
      ) || KEEP.some(k => Math.hypot(x - k[0], z - k[1]) < k[2] + pad);
  const spot = (pad, path) => {
    for (let n = 0; n < 6; n++) {
      const x = c.x + r() * CH,
        z = c.z + r() * CH;
      if (landDist(x, z) > 3.5 && pathDist(x, z)[0] > path && !inFlat(x, z, pad)) return [x, z];
    }
    return null;
  };
  // Name, turn and size are drawn before this decides, so leaving one out moves none of the others.
  const grow = (name, x, z, look) => {
    if (taken(x, z, look.s)) return false;
    W3D.kit(name, x, z, look);
    return true;
  };
  const TREES = west
    ? ["palm_a", "palm_b", "tree_ipe_yellow", "tree_ipe_pink", "tree_oak"]
    : east
      ? ["tree_blossom", "tree_pine", "tree_small", "tree_blossom"]
      : ["tree_oak", "tree_pine", "tree_small", "tree_blossom", "tree_oak"];
  const n = 3 + Math.floor(r() * 4);
  w.grass = [];
  for (let i = 0; i < n; i++) {
    yield;
    const p = spot(1.6, 1.4);
    if (!p) continue;
    if (!grow(TREES[Math.floor(r() * TREES.length)], p[0], p[1], { ry: r() * TAU, s: 0.85 + r() * 0.55, dy: -0.05 })) continue;
    // A crescent of shade-loving leaves at the foot of each wild tree.
    // Use the tree's address so the rest of the planting sequence never shifts.
    const seed = hash2(p[0] * 37, p[1] * 37) * TAU;
    for (let j = 0; j < (LOW ? 4 : 8); j++) {
      const a = seed + j * 0.51,
        radius = 0.34 + hash2(j, seed * 89) * 0.48;
      const x = p[0] + Math.cos(a) * radius,
        z = p[1] + Math.sin(a) * radius;
      w.grass.push([x, groundH(x, z) - 0.02, z, 0.16 + hash2(j, seed * 67) * 0.24, "#264537", j % 2 ? "#749150" : "#678b5e"]);
    }
  }
  for (let i = 0; i < 5; i++) {
    yield;
    const p = spot(0.6, 0.5);
    if (p)
      grow(
        ["bush_a", "bush_flower", "fern", "rock_a", "stump", "butterfly_bush", "rocks_small", "rock_b"][Math.floor(r() * 8)],
        p[0],
        p[1],
        { ry: r() * TAU, s: 0.8 + r() * 0.6 },
      );
  }
  for (let i = 0; i < 6; i++) {
    yield;
    const p = spot(0.3, 0.3);
    if (p) grow(r() < 0.5 ? "flowers_yellow" : "flowers_pink", p[0], p[1], { ry: r() * TAU, s: 0.9 + r() * 0.5 });
  }
  for (let i = 0; i < 3; i++) {
    const x = c.x + r() * CH,
      z = c.z + r() * CH,
      d = landDist(x, z);
    if (d > -3 && d < 2.5)
      grow(["rock_a", "reeds", "rock_b", "rocks_small"][Math.floor(r() * 4)], x, z, { ry: r() * TAU, s: 0.8 + r() * 0.7 });
  }
  const tips = west ? ["#a5af65", "#8da452"] : east ? ["#568566", "#7c9a73"] : ["#84ac5b", "#9fb75c"],
    base = west ? "#4e682f" : east ? "#304e39" : "#41663b";
  const many = LOW ? 90 : 170;
  for (let i = 0; i < many; i++) {
    if (i % 12 === 0) yield;
    const x = c.x + r() * CH,
      z = c.z + r() * CH;
    if (landDist(x, z) < 5 || pathDist(x, z)[0] < 0.15 || inFlat(x, z, 0.2)) continue;
    w.grass.push([x, groundH(x, z), z, 0.16 + r() * 0.22, base, tips[i % 2]]);
  }
}

// ---------- pieces the places share ----------
const put = (x, z, ry, near, far, y, how) => W3D.put(x, z, near, far, { ry, y, ...(typeof how === "string" ? { afloat: how } : { hug: how }) });
const rnd = mulberry32(2026);
const SIDES = [0, 1, 2, 3].map(k => (k * Math.PI) / 2);
function awning(M, w, out, y, z, a, b) {
  // striped cloth over a shop window
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.07);
    M.beam([x, y - 0.63 * out, z], [x, y - 0.43 * out, z + out], 0.023, "#493f38");
    M.beam([x, y, z], [x, y - 0.43 * out, z + out], 0.023, "#493f38");
  }
  M.box(w, 0.042, 0.04, "#54443d", 0, y - out * 0.42 - 0.04, z + out - 0.024);
  const n = Math.max(3, Math.round(w / 0.4)),
    A = rgbOf(a),
    B = rgbOf(b);
  M.room(n * 8, n * 24);
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? B : A,
      x0 = -w / 2 + (w * i) / n,
      x1 = x0 + w / n,
      f = M.n;
    M.v(x0, y, z, ...c);
    M.v(x1, y, z, ...c);
    M.v(x1, y - out * 0.42, z + out, ...c);
    M.v(x0, y - out * 0.42, z + out, ...c);
    M.v(x1, y - out * 0.42 - 0.16, z + out, ...c);
    M.v(x0, y - out * 0.42 - 0.16, z + out, ...c);
    for (const [p, q, s] of [[0, 3, 2], [0, 2, 1], [3, 5, 4], [3, 4, 2]]) {
      M.t(f + p, f + q, f + s);
      M.t(f + p, f + s, f + q);
    }
  }
}
// what a shop shows behind its glass: w wide, standing on y, in front of the wall at z
const TRADES = {
  bread(M, u, w, z, r) {
    for (let s = 0; s < 2; s++) {
      M.box(w, 0.05, 0.2, "#b98450", u, 0.72 + s * 0.5, z);
      for (let i = 0; i < 4; i++)
        M.blob(
          0.13,
          0.09,
          0.09,
          ["#d99a4a", "#c07a34", "#e8b86a"][(i + s) % 3],
          u + (i - 1.5) * w * 0.23,
          0.84 + s * 0.5,
          z + 0.04,
          { rough: 0.06 },
        );
    }
    for (let i = 0; i < 3; i++)
      M.beam([u + (i - 1) * 0.16, 0.44, z + 0.03], [u + (i - 1) * 0.16 + 0.08, 0.72, z + 0.03], 0.035, "#d99a4a");
  },
  books(M, u, w, z, r) {
    for (let s = 0; s < 3; s++) {
      M.box(w, 0.04, 0.16, "#7a4a2a", u, 0.44 + s * 0.46, z);
      for (let i = 0; i < 8; i++)
        M.box(
          w / 8 - 0.02,
          0.24 + hash2(i + r, s) * 0.13,
          0.1,
          ["#c9503f", "#2f6f8f", "#e8b03a", "#4f8f58", "#7a4a8a", "#efe6d0"][(i * 5 + s + r) % 6],
          u + ((i - 3.5) * w) / 8,
          0.48 + s * 0.46,
          z + 0.02,
          { shade: 1 },
        );
    }
  },
  screens(M, u, w, z, r) {
    M.box(w * 0.8, 1, 0.06, "#1a2230", u, 0.68, z, { shade: 1 });
    for (let i = 0; i < 6; i++)
      M.pane(
        w * (0.18 + hash2(i, r) * 0.36),
        0.06,
        ["#6fdcff", "#7be08d", "#ffd84a", "#ff8fb0"][(i + r) % 4],
        u - w * 0.12 + (i % 3) * 0.06,
        0.8 + i * 0.13,
        z + 0.04,
        { glow: 130 },
      );
    M.box(w * 0.9, 0.05, 0.2, "#d9dde4", u, 0.56, z);
  },
  clothes(M, u, w, z, r) {
    M.box(w, 0.03, 0.03, "#5a5d66", u, 1.68, z);
    for (let i = 0; i < 3; i++) {
      const x = u + (i - 1) * w * 0.31,
        c = ["#e0604f", "#3f8fc4", "#f0b83a", "#5fae6a", "#c96fa8"][(i + r) % 5];
      M.box(0.26, 0.5, 0.06, c, x, 1.02, z + 0.02, { shade: 1 });
      for (const s of [-1, 1]) M.box(0.12, 0.18, 0.06, c, x + s * 0.17, 1.32, z + 0.02, { shade: 1 });
    }
    for (let i = 0; i < 2; i++) M.box(0.2, 0.12, 0.12, i ? "#2f4f7a" : "#a8553a", u + (i - 0.5) * 0.5, 0.42, z + 0.04);
  },
  flowers(M, u, w, z, r) {
    for (let i = 0; i < 5; i++) {
      const x = u + (i - 2) * w * 0.2,
        y = 0.42 + (i % 2) * 0.42,
        c = ["#ff5f7e", "#ffd23f", "#ff9ac0", "#b98aff", "#ffffff"][(i + r) % 5];
      M.cyl(0.07, 0.1, 0.18, 6, "#c4613a", x, y, z + 0.02);
      M.blob(0.13, 0.12, 0.08, "#4f8f42", x, y + 0.27, z + 0.02);
      for (const [a, b] of [[0, 0.4], [-0.08, 0.32], [0.08, 0.33]])
        M.blob(0.055, 0.055, 0.05, c, x + a, y + b, z + 0.06, { rough: 0.05 });
    }
    M.box(w, 0.04, 0.18, "#b98450", u, 0.8, z - 0.02);
  },
  records(M, u, w, z, r) {
    for (let i = 0; i < 6; i++) {
      const x = u + ((i % 3) - 1) * w * 0.32,
        y = i < 3 ? 0.5 : 1.16;
      M.box(0.36, 0.36, 0.03, ["#ffc93c", "#e0604f", "#3f8fc4", "#5fae6a", "#c93a74", "#efe6d0"][(i + r) % 6], x, y, z, {
        shade: 1,
      });
      M.blob(0.14, 0.14, 0.02, "#1c1c24", x, y + 0.18, z + 0.03, { rough: 0 });
      M.blob(0.045, 0.045, 0.025, "#ffd23f", x, y + 0.18, z + 0.035, { rough: 0 });
    }
  },
  bottles(M, u, w, z, r) {
    for (let s = 0; s < 3; s++) {
      M.box(w, 0.04, 0.16, "#efe6d0", u, 0.44 + s * 0.46, z);
      for (let i = 0; i < 6; i++) {
        const c = ["#2f8f56", "#c93a3a", "#e8b03a", "#7fc4de", "#efe6d0"][(i * 3 + s + r) % 5];
        M.box(0.09, 0.2, 0.09, c, u + ((i - 2.5) * w) / 6, 0.48 + s * 0.46, z + 0.02);
        M.box(0.04, 0.09, 0.04, c, u + ((i - 2.5) * w) / 6, 0.68 + s * 0.46, z + 0.02);
      }
    }
  },
};
// a painted wall, w wide; it faces +z
const MURALS = {
  cup(M) {
    M.blob(2.5, 2.5, 0.04, "#ffc93c", 0.2, 2.9, 0, { rough: 0.02 });
    M.box(2.5, 1.7, 0.1, "#fbf6ea", 0, 1.5, 0.05, { tx: 1.25, shade: 1 });
    M.box(2.9, 0.2, 0.11, "#6b3f22", 0, 3.02, 0.05, { shade: 1 });
    M.blob(0.62, 0.6, 0.06, "#fbf6ea", 1.7, 2.35, 0.06, { rough: 0 });
    M.blob(0.34, 0.34, 0.06, "#ffc93c", 1.72, 2.35, 0.1, { rough: 0 });
    M.blob(2.1, 0.2, 0.08, "#2f6b4a", 0, 1.42, 0.08, { rough: 0 });
    for (const s of [-1, 0, 1])
      for (let i = 0; i < 5; i++)
        M.beam(
          [s * 0.7 + (i % 2 ? 0.16 : -0.16), 3.4 + i * 0.28, 0.08],
          [s * 0.7 + (i % 2 ? -0.16 : 0.16), 3.68 + i * 0.28, 0.08],
          0.07,
          "#fbf6ea",
        );
  },
  sea(M) {
    M.blob(1.7, 1.7, 0.05, "#ffb347", -0.6, 4.6, 0, { rough: 0.02 });
    ["#2f7f9e", "#3f9fb8", "#7fd0c4"].forEach((c, j) => {
      M.box(6.6, 0.8, 0.06, c, 0, 0.7 + (2 - j) * 0.72, j * 0.02, { shade: 1 });
      for (let i = 0; i < 6; i++)
        M.blob(0.56, 0.26, 0.05, c, -2.75 + i * 1.1 + (j % 2) * 0.3 - 0.1, 1.5 + (2 - j) * 0.72, j * 0.02, { rough: 0 });
    });
    M.box(1.5, 0.4, 0.08, "#c93a4c", 1.2, 3.3, 0.04, { tx: 1.3, shade: 1 });
    M.box(0.08, 1.7, 0.08, "#6b4a2c", 1.2, 3.7, 0.04);
    M.box(1.1, 1.5, 0.06, "#fbf6ea", 1.75, 3.8, 0.05, { tx: 0.05, shade: 1 });
  },
  hills(M) {
    M.blob(1.1, 1.1, 0.05, "#fff3d6", 1.6, 5.4, 0, { rough: 0.02 });
    [["#5f8fa8", -1.4, 3.6], ["#3f7a6a", 1.3, 3], ["#2f6b4a", -0.4, 2.2]].forEach(([c, x, h], i) => M.box(4.2, h, 0.06, c, x, 0.7, i * 0.03, { tx: 0.06, shade: 1 }));
    for (let i = 0; i < 5; i++) {
      M.box(0.1, 0.5, 0.06, "#6b4a2c", -2.4 + i * 1.2, 0.7, 0.12);
      M.blob(0.32, 0.4, 0.06, i % 2 ? "#ffd23f" : "#ff8fb8", -2.4 + i * 1.2, 1.4, 0.12, { rough: 0.1 });
    }
  },
};
const mural = (x, z, ry, y, kind) => put(x, z, ry, MURALS[kind], MURALS[kind], y);
// Set the glazing behind a projecting sill. Slim sash bars and partly drawn
// blinds are panels so a long street still fits in its original chunk batch.
function sash(M, x, y, z, a, w, h, glass, frame, q, glow = 0) {
  const c = Math.cos(a),
    s = Math.sin(a);
  const panel = (width, height, colour, u, v, depth, opts) =>
    M.pane(width, height, colour, x + c * u + s * depth, y + v, z - s * u + c * depth, { ry: a, ...opts });
  M.box(w + 0.14, h + 0.13, 0.095, frame, x, y - 0.06, z, { ry: a, shade: 0.82 });
  panel(w + 0.055, h + 0.055, "#35393c", 0, -0.027, 0.055);
  panel(w, h, glass, 0, 0, 0.063, { trim: 5, glow });
  if (q < 0.32) {
    const drop = h * (0.14 + q);
    panel(w, drop, "#b9b3a2", 0, h - drop, 0.071);
    panel(w, 0.025, "#766b62", 0, h - drop, 0.078);
  }
  panel(0.032, h, frame, 0, 0, 0.085);
  panel(w, 0.035, frame, 0, h * 0.66, 0.093);
  M.box(w + 0.24, 0.072, 0.215, frame, x + s * 0.075, y - 0.1, z + c * 0.075, { ry: a });
}
// a city block: windows on every side, a shop at street level, things on the roof
function tower(x, z, ry, o) {
  const pattern = facadePattern(x, z);
  if (ISLAND_SEED) {
    const [wall, accent, glass] = [
      ["#df9b7e", "#245474", "#7facbf"], ["#87b8af", "#b45040", "#6b9eb4"], ["#edc677", "#276c66", "#7eb5c6"],
      ["#89a7cb", "#963d64", "#8cc1d5"], ["#d6abc8", "#634e86", "#99b2dd"], ["#c5c88d", "#924339", "#9dc8c5"],
    ][pattern % 6];
    o = { ...o, wall, glass, awn: o.awn && accent, door: accent };
  }
  const {
      w,
      d,
      floors,
      wall,
      trim = "#f1ebdf",
      fh = 1.85,
      gf = 2.5,
      style = "punched",
      shop,
      awn,
      roof = "#9a9ca4",
      glass = "#7195a6",
      door = "#4a3526",
      trade = "books",
      seed = Math.floor(rnd() * 999),
    } = o,
    H = gf + floors * fh,
    y = groundH(x, z);
  const panes = ISLAND_SEED ? pattern : seed;
  // Keep balcony spacing fixed because the ledges double as platforms.
  const spacing = ISLAND_SEED && style !== "balcony" ? [1.13, 1.42, 1.67][(pattern >> 5) % 3] : 0;
  SKYLINE.push([x, z, ry, y, w, d, H, wall]);
  W3D.block(x, z, w, d, ry, y - 0.5, y + H);
  townRoof(x, z, ry, w, d, y + H + 0.28, seed % 3);
  if (awn) townAwning(x, z, ry, w - 1.5, d / 2 + 0.55, y + 2.14);
  if (style === "balcony") {
    const n = Math.max(1, Math.floor((w - 0.5) / 1.35)),
      gap = (w - 0.3) / n;
    for (let f = 0; f < floors; f++)
      for (let i = f % 2; i < n; i += 2) {
        const [bx, bz] = turn((i - (n - 1) / 2) * gap, d / 2 + 0.44, ry);
        W3D.plat(x + bx, z + bz, 1.2, 0.8, ry, y + gf + f * fh + 0.23);
      }
  }
  const windows = (M, fine) =>
    SIDES.forEach((a, k) => {
      const span = k % 2 ? d : w,
        dist = (k % 2 ? w : d) / 2 + 0.02,
        c = Math.cos(a),
        s = Math.sin(a),
        at = (u, e = 0) => [c * u + s * (dist + e), -s * u + c * (dist + e)];
      if (style === "glass") {
        const n = Math.max(2, Math.round(span / (spacing || 1.25))),
          pw = (span - 0.3) / n;
        for (let f = 0; f < floors; f++)
          for (let i = 0; i < n; i++) {
            const u = (i - (n - 1) / 2) * pw,
              [px, pz] = at(u),
              q = hash2(panes + i * 7 + k, f * 13);
            const Y = gf + f * fh + 0.15;
            M.pane(pw - 0.065, fh - 0.3, q < 0.14 ? "#b6cbd0" : q < 0.5 ? "#7799a9" : "#5f8296", px, Y, pz, {
              ry: a,
              trim: fine ? 5 : 0,
            });
            if (fine && q < 0.14) {
              const [bx, bz] = at(u, 0.015);
              M.pane(pw - 0.065, 0.2 + q * 5, "#afbab6", bx, Y + fh - 0.5 - q * 5, bz, { ry: a });
            }
          }
        if (fine) {
          for (let f = 0; f <= floors; f++) {
            const [px, pz] = at(0, 0.02);
            M.box(span + 0.06, 0.18, 0.1, "#455360", px, gf + f * fh - 0.09, pz, { ry: a });
          }
          // Continuous anodised mullions over the floor plates.
          for (let j = 0; j <= n; j++) {
            const [px, pz] = at((j - n / 2) * pw, 0.048);
            M.box(0.067, H - gf, 0.145, "#a3acaf", px, gf, pz, { ry: a });
          }
        }
        return;
      }
      const n = Math.max(1, Math.floor((span - 0.5) / (spacing || 1.35))),
        gap = (span - 0.3) / n;
      for (let f = 0; f < floors; f++)
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * gap,
            [px, pz] = at(u, 0.05),
            [fx, fz] = at(u),
            Y = gf + f * fh + 0.45,
            q = hash2(panes + i * 7 + k * 3, f * 13);
          const tint = q < 0.18 ? "#a4c0cc" : q < 0.3 ? "#e8cca1" : q < 0.65 ? glass : "#46677c";
          if (fine) sash(M, fx, Y, fz, a, 0.7, 1, tint, trim, q, q >= 0.18 && q < 0.3 ? NIGHT : 0);
          else M.pane(0.7, 1, tint, px, Y, pz, { ry: a });
          if (fine && style === "balcony" && k === 0 && (i + f) % 2 === 0) {
            const [bx, bz] = at(u, 0.42),
              steel = "#3a3d46";
            M.box(1.2, 0.08, 0.8, trim, bx, Y - 0.3, bz, { trim: 3 });
            for (let j = 0; j < 6; j++) M.box(0.03, 0.5, 0.03, steel, u - 0.55 + j * 0.22, Y - 0.22, d / 2 + 0.8);
            M.box(1.2, 0.05, 0.05, steel, u, Y + 0.28, d / 2 + 0.8);
            for (const side of [-1, 1]) M.box(0.04, 0.045, 0.77, steel, u + side * 0.55, Y + 0.28, d / 2 + 0.43);
            if (q > 0.4) {
              const [gx, gz] = at(u + 0.3, 0.6);
              M.box(0.37, 0.15, 0.29, "#a65e43", gx, Y - 0.22, gz, { tx: 1.14, tz: 1.1 });
              M.blob(0.2, 0.18, 0.16, "#4f8f42", gx, Y - 0.02, gz);
              M.blob(0.07, 0.07, 0.07, "#ff6f91", gx, Y + 0.14, gz + 0.1);
            }
          }
        }
    });
  const streetSide = (M, fine = false) => {
    const B = -d / 2,
      service = w * 0.2;
    M.box(1.1, 1.95, 0.1, trim, service, 0, B, { shade: 1 });
    M.pane(0.84, 1.75, "#3f6b5a", service, 0.05, B - 0.07, { ry: Math.PI });
    M.box(1.3, 0.1, 0.6, awn || "#5a6d78", service, 2.05, B - 0.3);
    M.box(0.7, 0.8, 0.5, "#4f7a5a", service - 1.2, 0, B - 0.4);
    M.box(0.76, 0.08, 0.56, "#3a5a44", service - 1.2, 0.8, B - 0.4);
    if (fine) {
      M.pane(0.52, 0.37, "#435e6d", service, 1.15, B - 0.09, { ry: Math.PI, trim: 5 });
      M.box(0.12, 0.038, 0.06, "#b7ae94", service + 0.269, 0.83, B - 0.096);
      for (const side of [-1, 1])
        M.beam([service + side * 0.59, 1.74, B], [service + side * 0.59, 2.05, B - 0.535], 0.024, "#4a5250");
      sash(M, -w * 0.22, 0.9, B - 0.02, Math.PI, 1.4, 0.9, "#7296a3", trim, 0.28);
    } else M.pane(1.4, 0.9, "#7296a3", -w * 0.22, 0.9, B - 0.04, { ry: Math.PI });
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.03),
        a = (s * Math.PI) / 2;
      M.box(0.12, H - 0.3, 0.12, "#c9c5ba", s * (w / 2 + 0.06), 0.1, -d * 0.4);
      if (fine) sash(M, x, 0.9, d * 0.12, a, 1.3, 0.9, "#7296a3", trim, 0.5);
      else M.pane(1.3, 0.9, "#7296a3", x, 0.9, d * 0.12, { ry: a });
    }
  };
  put(
    x,
    z,
    ry,
    M => {
      M.box(w, H, d, wall, 0, 0, 0, { shade: 0.82, trim: style === "punched" ? 1 : 3 });
      M.box(w + 0.16, 0.3, d + 0.16, trim, 0, H - 0.06, 0);
      M.box(w - 0.2, 0.06, d - 0.2, roof, 0, H + 0.22, 0, { trim: 3 });
      M.box(w + 0.1, 0.16, d + 0.1, trim, 0, gf - 0.1, 0, { shade: 1 });
      M.box(w + 0.08, 0.28, d + 0.08, "#6b6a70", 0, 0, 0, { trim: 1 });
      for (const i of [-1, 1])
        for (const j of [-1, 1]) M.box(0.24, H, 0.24, trim, i * (w / 2 - 0.04), 0, j * (d / 2 - 0.04), { shade: 0.9 });
      windows(M, true);
      const n = Math.max(1, Math.round((w - 1.4) / 2.1)),
        F = d / 2,
        entrance = w / 2 - 0.85;
      const rail = style === "glass" ? "#344552" : "#483a34";
      // Recessed transom, glazed door, brass pull and kick plate.
      M.box(1.02, 2.1, 0.18, trim, entrance, 0, F, { trim: 3 });
      M.box(0.84, 1.93, 0.09, door, entrance, 0.06, F + 0.06, { trim: 2 });
      M.pane(0.68, 1.04, "#536972", entrance, 0.54, F + 0.12, { trim: 5 });
      M.pane(0.68, 0.23, "#acbec1", entrance, 1.68, F + 0.12, { trim: 5 });
      M.pane(0.76, 0.15, "#ae8960", entrance, 0.09, F + 0.12);
      M.box(0.035, 0.29, 0.055, "#d8ac60", entrance + 0.31, 0.74, F + 0.155);
      M.box(1.09, 0.068, 0.37, "#bdb3a1", entrance, 0, F + 0.16, { trim: 3 });
      for (let i = 0; i < n; i++) {
        const pw = (w - 1.6) / n,
          u = -w / 2 + 0.15 + pw * (i + 0.5);
        M.box(pw - 0.065, 1.77, 0.1, rail, u, 0.28, F, { trim: 2 });
        M.pane(pw - 0.25, 1.47, "#c7a577", u, 0.4, F + 0.066);
        M.pane(pw - 0.25, 0.17, "#92a6aa", u, 1.8, F + 0.077, { trim: 5 });
        M.box(pw - 0.07, 0.054, 0.16, rail, u, 1.75, F + 0.075);
        M.box(pw - 0.01, 0.09, 0.33, trim, u, 0.32, F + 0.13, { trim: 3 });
        for (const side of [-1, 1]) M.box(0.086, 1.68, 0.18, rail, u + side * (pw / 2 - 0.08), 0.39, F + 0.078, { trim: 2 });
        TRADES[trade](M, u, pw - 0.4, F + 0.12, i + seed);
      }
      M.box(w + 0.18, 0.075, d + 0.18, "#827d73", 0, H - 0.13, 0);
      M.box(w + 0.18, 0.078, d + 0.18, "#afaa9d", 0, gf - 0.175, 0);
      if (shop) M.box(Math.min(w - 0.9, 3.52), 0.61, 0.11, rail, -0.4, gf + 0.015, F + 0.172);
      streetSide(M, true);
      if (awn) awning(M, w - 1.5, 0.95, 2.32, F + 0.06, awn, "#fbf6ea");
      if (shop) M.sign(shop, Math.min(w - 1, 3.4), 0.52, -0.4, gf + 0.06, F + 0.24);
      M.box(1.3, 1.1, 1.5, wall, w * 0.22, H + 0.2, -d * 0.15, { trim: 3 });
      M.box(1.45, 0.1, 1.65, trim, w * 0.22, H + 1.3, -d * 0.15);
      M.model(model("ac_unit"), -w * 0.22, H + 0.26, d * 0.1, seed % 3);
      if (seed % 3 === 0) M.model(model("rooftop_tank"), -w * 0.2, H + 0.26, -d * 0.22, 0, 0.8);
      else if (seed % 3 === 1) M.model(model("antenna"), w * 0.3, H + 0.26, d * 0.25);
      else M.model(model("satellite_dish"), -w * 0.3, H + 0.26, -d * 0.2, 1);
    },
    M => {
      // from afar: the same outline, balconies, awning, shop front and roof, in few pieces
      const F = d / 2,
        n = Math.max(1, Math.floor((w - 0.5) / 1.35)),
        gap = (w - 0.3) / n;
      M.box(w, H + 0.24, d, wall, 0, 0, 0, { shade: 0.8 });
      M.box(w + 0.16, 0.3, d + 0.16, trim, 0, H - 0.06, 0);
      windows(M, false);
      streetSide(M);
      M.pane(0.8, 1.6, door, w / 2 - 0.85, 0.05, F + 0.05);
      M.pane(w - 1.7, 1.7, "#2f3440", -0.75, 0.28, F + 0.04);
      M.pane(w - 1.95, 1.45, "#e8d3a4", -0.75, 0.4, F + 0.06);
      if (awn)
        for (let i = 0; i < 4; i++)
          M.box((w - 1.5) / 4, 0.1, 0.95, i % 2 ? "#fbf6ea" : awn, ((i - 1.5) * (w - 1.5)) / 4, 2.05, F + 0.5);
      if (shop) M.sign(shop, Math.min(w - 1, 3.4), 0.52, -0.4, gf + 0.06, F + 0.14);
      if (style === "balcony")
        for (let f = 0; f < floors; f++)
          for (let i = f % 2; i < n; i += 2)
            M.box(1.2, 0.5, 0.8, "#4a4d56", (i - (n - 1) / 2) * gap, gf + f * fh + 0.15, F + 0.44);
      M.box(1.3, 1.1, 1.5, wall, w * 0.22, H + 0.2, -d * 0.15);
    },
    y,
  );
  return H;
}
// a room you can walk into: walls with real openings, a floor, a ceiling. open: [{ side, at, w, h, sill }], side 0 = front (+z)
function hall(x, z, ry, o) {
  const {
      w,
      d,
      h = 3,
      wall,
      inside,
      floor = "#b98a5c",
      plank = "#5a3f28",
      ceiling = "#f4eee2",
      open = [],
      T = 0.2,
      name,
      glow = 0,
      up = 0,
    } = o,
    y = groundH(x, z),
    pieces = [];
  SIDES.forEach((a, k) => {
    const span = k % 2 ? d : w,
      dist = (k % 2 ? w : d) / 2 - T / 2,
      holes = open.filter(q => q.side === k).sort((p, q) => p.at - q.at);
    let u = -span / 2;
    const seg = (u0, u1, y0, y1) => {
      if (u1 - u0 > 0.01 && y1 - y0 > 0.01)
        pieces.push([
          (Math.cos(a) * (u0 + u1)) / 2 + Math.sin(a) * dist, (-Math.sin(a) * (u0 + u1)) / 2 + Math.cos(a) * dist, u1 - u0, y0,
          y1, a, k,
        ]);
    };
    for (const q of holes) {
      seg(u, q.at - q.w / 2, 0, h);
      if (q.sill) seg(q.at - q.w / 2, q.at + q.w / 2, 0, q.sill);
      seg(q.at - q.w / 2, q.at + q.w / 2, (q.sill || 0) + q.h, h);
      u = q.at + q.w / 2;
    }
    seg(u, span / 2, 0, h);
  });
  for (const [px, pz, len, y0, y1, a] of pieces) {
    const [qx, qz] = turn(px, pz, ry);
    W3D.block(x + qx, z + qz, len, T, ry + a, y + y0 - (y0 ? 0 : 0.5), y + y1);
  }
  for (const q of open)
    if (q.sill) {
      const a = SIDES[q.side],
        dist = (q.side % 2 ? w : d) / 2 - T / 2,
        [qx, qz] = turn(Math.cos(a) * q.at + Math.sin(a) * dist, -Math.sin(a) * q.at + Math.cos(a) * dist, ry);
      W3D.block(x + qx, z + qz, q.w, T, ry + a, y, y + q.sill + q.h, false);
    }
  W3D.rug(x, z, w - 0.1, d - 0.1, ry, 0.037);
  ROOMS.push({ x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y, top: y + h, name });
  if (up) {
    W3D.block(x, z, w, d, ry, y + h, y + h + up);
    townLid(ROOMS.at(-1), x, z, ry, w, d, y + h + up);
  }
  const shell = (M, fine) => {
    const timber = name === "Ramen bar",
      tile = name === "Corner shop";
    const casing = timber ? "#38261e" : tile ? "#51585e" : "#f7ecd8";
    for (const [px, pz, len, y0, y1, a] of pieces) {
      M.box(len, y1 - y0, T, wall, px, y0, pz, { ry: a, shade: y0 ? 1 : 0.85, trim: !fine ? 0 : timber ? 2 : tile ? 3 : 1 });
      if (fine)
        M.pane(len, y1 - y0, inside || wall, px - Math.sin(a) * (T / 2 + 0.01), y0, pz - Math.cos(a) * (T / 2 + 0.01), {
          ry: a + Math.PI,
          glow,
          trim: timber ? 2 : 3,
        });
    }
    if (fine) {
      M.floor(w - 0.1, d - 0.1, floor, 0, 0.035, 0, { trim: tile ? 3 : 2 });
      for (let i = 1; i < d / 0.5; i++) M.floor(w - 0.2, 0.02, plank, 0, 0.04, -d / 2 + i * 0.5);
      if (tile) for (let i = 1; i < w / 0.5; i++) M.floor(0.017, d - 0.2, plank, -w / 2 + i * 0.5, 0.041, 0);
      // Keep the full width of each opening clear for the player and camera.
      for (const q of open) {
        const a = SIDES[q.side],
          dist = (q.side % 2 ? w : d) / 2,
          base = q.sill || 0.045;
        const frame = (u, v, width, height) => {
          const [px, pz] = turn(q.at + u, dist - 0.03, a);
          M.box(width, height, T + 0.11, casing, px, v, pz, { ry: a, trim: timber ? 2 : 3 });
        };
        for (const side of [-1, 1]) frame(side * (q.w / 2 + 0.05), base, 0.095, q.h);
        frame(0, base + q.h, q.w + 0.25, 0.079);
      }
    }
    M.box(w + 0.2, 0.14, d + 0.2, ceiling, 0, h, 0, { shade: 1 });
  };
  put(
    x,
    z,
    ry,
    M => {
      shell(M, true);
      o.near && o.near(M, h);
    },
    M => {
      shell(M, false);
      o.far && o.far(M, h);
    },
    y,
  );
  return y;
}
function gazebo(x, z, s) {
  // open towards the path (-z): a step, a floor, posts, railings and a roof to land on
  W3D.kit("gazebo", x, z, { s, ry: Math.PI, solid: false });
  const y = groundH(x, z),
    at = (a, r) => [x + Math.sin(a) * r * s, z + Math.cos(a) * r * s];
  W3D.plat(x, z, 4 * s, 3.6 * s, 0, y + 0.28);
  W3D.plat(x, z, 3.3 * s, 3.3 * s, 0, y + 0.52 * s);
  for (const [r, top] of [[4, 2.75], [2.9, 3.05], [1.5, 3.35]])
    W3D.plat(x, z, r * s, r * 0.92 * s, 0, y + top * s);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    if (i !== 4) W3D.block(...at(a, 1.59), 1.3 * s, 0.12, a, y, y + 1.25 * s, false);
    W3D.round(...at(a + Math.PI / 8, 1.72), 0.1, 2.6 * s, y);
  }
}
const PLACE_SIGN = { hills: "#d9763f", city: "#2f74c0", tokyo: "#8a4fd0", here: "#2f6b4a" };
function post(x, z, skew, lines) {
  // boards that point: lines are [words, x, z of the place, colour]. Every board aims at its place, turned by skew so it is not seen edge-on from the path; the arrow is right from both sides
  const all = lines.map(([t, tx, tz, k]) => {
      const o = { w: 250, h: 56, bg: PLACE_SIGN[k], fg: "#fffdf4" };
      return [sign(t + " \u2192", o), sign("\u2190 " + t, o), Math.atan2(z - tz, tx - x) + skew, o.bg];
    }),
    boards = (M, words) => {
      M.cyl(0.075, 0.06, 2.35, 6, "#6a4a2a");
      M.blob(0.1, 0.1, 0.1, "#8a6438", 0, 2.38, 0);
      all.forEach(([S, B, a, c], i) => {
        const Y = 1.78 - i * 0.5,
          at = (u, v) => turn(u, v, a),
          [bx, bz] = at(0.98, 0.07);
        M.box(1.86, 0.44, 0.08, c, bx, Y, bz, { ry: a, shade: 1 });
        if (!words) return;
        const [fx, fz] = at(0.98, 0.115),
          [gx, gz] = at(0.98, 0.025);
        M.sign(S, 1.78, 0.4, fx, Y + 0.02, fz, { ry: a });
        M.sign(B, 1.78, 0.4, gx, Y + 0.02, gz, { ry: a + Math.PI });
      });
    };
  put(
    x,
    z,
    0,
    M => boards(M, true),
    M => boards(M, false),
  );
  W3D.round(x, z, 0.14, 2.4);
}
const string = (a, b, sag, n, cols, glow = NIGHT) =>
  put(
    a[0],
    a[2],
    0,
    M => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        length = Math.hypot(d[0], d[2]) || 1;
      const dx = d[0] / length,
        dz = d[2] / length;
      M.wire([0, 0, 0], d, sag, "#2a2a30", 0.01, 8);
      for (let i = 1; i < n; i++) {
        const u = i / n,
          y = d[1] * u - sag * 4 * u * (1 - u),
          col = cols[i % cols.length];
        if (glow) {
          M.blob(0.06, 0.07, 0.06, col, d[0] * u, y - 0.07, d[2] * u, { glow, rough: 0 });
          continue;
        }
        // Four folded cloth panels follow the slope of the cord. Only the loose
        // corner moves with the breeze.
        const f = M.n,
          color = rgbOf(col),
          fold = 0.031 * Math.sin(i * 2.63);
        const slope = (d[1] + 4 * sag * (2 * u - 1)) / length;
        M.room(6, 24);
        for (let j = -2; j <= 2; j++) {
          const t = j * 0.065,
            z = j % 2 ? 0.009 : 0;
          M.v(d[0] * u + dx * t - dz * z, y + slope * t, d[2] * u + dz * t + dx * z, ...color);
        }
        M.v(d[0] * u - dz * fold, y - 0.31, d[2] * u + dx * fold, ...color.map(v => v * 0.8), 0, 120);
        for (let j = f; j < f + 4; j++) {
          M.t(j, j + 1, f + 5);
          M.t(j + 1, j, f + 5);
        }
      }
    },
    null,
    a[1],
  );
const streetLamp = (x, z, ry = 0, name = "lamp_modern", col = "#ffd9a0", R = 6) => {
  W3D.kit(name, x, z, { ry });
  const y = groundH(x, z);
  W3D.lamp(x, y + 2.6, z, R, col, 0.8);
  put(x, z, 0, M => {
    M.halo(0, 3, 0, 1.5, col, 0.5);
    M.halo(0, 0.06, 0, 3, col, 0.28, true);
  });
};

// ---------- things that move ----------
const WALKERS = [],
  CARS = [],
  DUCKS = [],
  CAPYS = [],
  HOT = [];
const loopOf = (pts, n, words) => {
  for (let i = 0; i < n; i++) WALKERS.push({ pts, from: i / n, words, dir: i % 2 ? -1 : 1 });
};
const stand = (x, z, ry, words, outfit) => WALKERS.push({ still: [x, z, ry], words, ...outfit });
const box4 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

const BUILDERS = {
  // ---------- 1. the hills: a farm village at sunrise ----------
  hills() {
    const k = (...a) => W3D.kit(...a),
      BR = ["#ffd23f", "#2fa866", "#3a7bd5", "#ff6f61", "#fff3d6"];
    k("farmhouse", -124, 33, { ry: 0.9, s: 1.25, solid: false });
    k("farmhouse", -99, 36, { ry: -0.6, s: 1.1, solid: false }); // solid walls and roofs: island/hills.js
    // a row of painted colonial houses
    const HOUSES = [
      ["#f2b632", "#2f6fae"], ["#82b4bc", "#f9f4e6"], ["#d99383", "#793d44"], ["#a3bc91", "#355c4c"], ["#e4ac6c", "#713f2e"],
      ["#b9a1dc", "#5a3f8a"],
    ];
    HOUSES.forEach(([wall, trim], i) => {
      const a = -0.62 + i * 0.25,
        x = -112 + Math.sin(a) * 15.2,
        z = 23 - Math.cos(a) * 15.2 + 30.4,
        ry = Math.PI - a,
        X = x,
        w = 3.3,
        d = 3.6,
        h = 2.5;
      if (i === 0 || i === 5) return;
      W3D.block(X, z, w, d, ry, groundH(X, z) - 1, groundH(X, z) + h);
      const body = (M, fine) => {
        M.box(w, h, d, wall, 0, 0, 0, { trim: fine ? 3 : 0 });
        M.box(w + 0.06, 0.34, d + 0.06, "#ede4ce", 0, 0, 0, { trim: fine ? 1 : 0 });
        M.roof(w + 0.5, 1.05, d + 0.6, "#b76240", 0, h, 0, { ridge: 1, trim: fine ? 4 : 0 });
        if (!fine) return;
        // Tile courses meet the cap at the ridge. Short rafters carry the
        // eaves and lead rainwater into the copper gutter and downpipe.
        const copper = "#61716a",
          timber = "#714634";
        for (const side of [-1, 1]) {
          M.box(3.82, 0.08, 0.11, copper, 0, h - 0.13, side * 2.105);
          M.box(3.43, 0.115, 0.105, "#f6e6cd", 0, h - 0.17, side * 1.82);
          for (let j = -4; j <= 4; j++) M.box(0.071, 0.077, 0.31, timber, j * 0.407, h - 0.088, side * 1.93, { trim: 2 });
          M.beam([side * 1.885, h + 1.05, 0], [side * 1.885, h, 2.1], 0.043, timber);
          M.beam([side * 1.885, h + 1.05, 0], [side * 1.885, h, -2.1], 0.043, timber);
          // Rear casements and louvred gable vents.
          sash(M, side * 0.745, 0.91, -1.816, Math.PI, 0.76, 0.91, "#588090", trim, 0.65);
          M.pane(0.63, 0.32, "#442f24", side * 1.911, h + 0.18, 0, { ry: (side * Math.PI) / 2 });
          for (let j = 0; j < 4; j++) M.box(0.08, 0.037, 0.67, timber, side * 1.905, h + 0.204 + j * 0.08, 0);
        }
        M.cyl(0.044, 0.044, 2.14, 7, copper, -1.54, 0.08, 1.895);
        M.beam([-1.54, 2.205, 1.895], [-1.54, 2.391, 2.105], 0.041, copper);
        for (const y of [0.31, 1.92]) M.cyl(0.055, 0.055, 0.048, 8, "#3e453e", -1.54, y, 1.895);
        M.box(1.07, 0.086, 0.2, "#f9ebd2", 0, 1.79, 1.856);
        M.box(0.078, 0.13, 0.16, timber, 0, 2.13, 1.875);
        M.box(0.155, 0.188, 0.149, "#ffd892", 0, 1.967, 1.994, { glow: NIGHT });
        M.box(0.221, 0.084, 0.211, "#473933", 0, 2.151, 1.994, { tx: 0.38, tz: 0.38 });
        M.box(0.17, 0.038, 0.17, "#473933", 0, 1.939, 1.994);
        for (let r = 0; r < 6; r++)
          for (const s of [-1, 1]) {
            const u = (r + 0.5) / 6;
            M.box(w + 0.5, 0.05, 0.07, "#a84e2e", 0, h + 1.05 * (1 - u) - 0.02, s * u * (d / 2 + 0.3), { shade: 1 });
          }
        M.box(0.92, 1.8, 0.1, "#f7f1e2", 0, 0, d / 2, { shade: 1 });
        M.pane(0.7, 1.62, trim, 0, 0.05, d / 2 + 0.06, { trim: 2 });
        M.box(0.04, 1.6, 0.03, "#f7f1e2", 0, 0.05, d / 2 + 0.07);
        for (const s of [-1, 1]) {
          M.box(0.78, 1.02, 0.1, "#f7f1e2", s * 1.08, 0.82, d / 2, { shade: 1 });
          M.pane(0.32, 0.84, trim, s * 1.08 - 0.17, 0.9, d / 2 + 0.06);
          M.pane(0.32, 0.84, trim, s * 1.08 + 0.17, 0.9, d / 2 + 0.06);
          M.box(0.74, 0.16, 0.22, "#8a5a34", s * 1.08, 0.66, d / 2 + 0.14);
          const u = s * 1.08,
            ivory = "#fff3cd";
          M.box(0.91, 0.07, 0.21, trim, u, 1.84, 1.83);
          M.box(0.8, 0.045, 0.245, "#bb7b44", u, 0.795, 1.94);
          for (const q of [-1, 1]) {
            for (let j = 0; j < 2; j++)
              M.pane(0.253, 0.325, j ? "#365375" : "#56738c", u + q * 0.17, 0.98 + j * 0.37, 1.873, { trim: 5 });
            M.pane(0.045, 0.29, ivory, u + q * 0.26, 1.37, 1.881);
          }
          M.pane(0.23, 0.42, i === 1 ? "#83acbc" : wall, s * 0.18, 0.26, 1.87);
          M.pane(0.23, 0.48, i === 1 ? "#83acbc" : wall, s * 0.18, 1, 1.87);
          for (let j = 0; j < 5; j++) {
            const p = u + (j - 2) * 0.14,
              h = 0.89 + 0.065 * ((j + i) % 2);
            M.tuft(p, 0.82, 1.965, 0.2, "#2e6e4e", "#80b741");
            M.cyl(0.048, 0.074, 0.065, 5, ["#ffd054", "#ef5967", "#ff9672", "#f9e6bf"][(i + j) % 4], p, h, 1.975);
          }
          M.box(0.095, 2.15, 0.11, ivory, s * 1.6, 0.34, 1.79);
          M.box(0.045, 0.19, 0.055, "#ce923f", s * 0.082, 0.77, 1.89);
          M.box(0.12, 0.12, 4.3, "#91422b", s * 1.74, h - 0.1, 0);
        }
        M.box(3.84, 0.095, 0.18, "#a94d30", 0, h + 0.99, 0, { trim: 4 });
        M.box(3.8, 0.095, 0.09, "#fff0d6", 0, h - 0.07, 2.08);
        M.box(0.63, 0.105, 0.63, "#ad5738", w * 0.28, h + 1.4, -0.6);
        M.floor(0.38, 0.38, "#654235", w * 0.28, h + 1.511, -0.6);
        M.box(0.5, 0.9, 0.5, "#d2a284", w * 0.28, h + 0.5, -0.6, { trim: 1 });
        M.box(1.2, 0.12, 0.5, "#cfc4a8", 0, 0, d / 2 + 0.3);
      };
      put(
        X,
        z,
        ry,
        M => body(M, true),
        M => body(M, false),
        undefined,
        0.06,
      );
    });
    // the chapel
    const cx = -90,
      cz = 1,
      cy = groundH(cx, cz),
      [tx, tz] = turn(0, 3.1, 0.35);
    W3D.block(cx, cz, 4.2, 6.2, 0.35, cy - 1, cy + 3.3);
    W3D.block(cx + tx, cz + tz, 1.7, 1.5, 0.35, cy - 1, cy + 5.6);
    for (const [w, top] of [[1.55, 5.75], [1.2, 6.1], [0.8, 6.45], [0.4, 6.8]])
      W3D.block(cx + tx, cz + tz, w, w * 0.9, 0.35, cy + 5, cy + top, false);
    const chapel = (M, fine = false) => {
      M.box(4, 3.3, 6, "#fbf6ea", 0, 0, 0, { trim: fine ? 3 : 0 });
      M.box(4.1, 0.4, 6.1, "#3a78b8", 0, 0, 0);
      if (!fine) M.roof(4.5, 1.5, 0, "#c4613a", 0, 3.3, 0);
      M.roof(6.4, 1.5, 4.5, "#c4613a", 0, 3.3, 0, { ry: Math.PI / 2 });
      M.box(1.7, 5.4, 1.5, "#fbf6ea", 0, 0, 3.1, { trim: fine ? 3 : 0 });
      M.box(1.85, 0.16, 1.65, "#3a78b8", 0, 3.6, 3.1);
      M.box(1.85, 0.16, 1.65, "#3a78b8", 0, 5.3, 3.1);
      M.box(1.7, 1.5, 1.5, "#c4613a", 0, 5.46, 3.1, { tx: 0.05, tz: 0.05, trim: fine ? 4 : 0 });
      M.box(0.07, 0.8, 0.07, "#e8c25a", 0, 6.8, 3.1);
      M.box(0.42, 0.07, 0.07, "#e8c25a", 0, 7.25, 3.1);
      M.pane(0.6, 0.9, "#2a3f5a", 0, 4.1, 3.87);
      if (!fine) M.blob(0.17, 0.2, 0.17, "#d9a83a", 0, 4.5, 3.8);
      M.box(1.1, 1.95, 0.1, "#3a78b8", 0, 0, 3.86);
      M.pane(0.84, 1.75, "#7a4a2a", 0, 0.05, 3.93, { trim: fine ? 2 : 0 });
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) M.pane(0.6, 1.2, "#ffcf7a", s * 2.02, 1.2, -1.8 + i * 1.7, { ry: (s * Math.PI) / 2 });
    };
    put(
      cx,
      cz,
      0.35,
      M => {
        chapel(M, true);
        const blue = "#3269a8",
          gold = "#e6ad4a",
          white = "#fff8dc";
        // Fanlights above the door and the nave windows use a single arc of glass facets.
        const fan = (x, y, z, r, ry) => {
          const v = (u, h, col) => M.v(x + Math.cos(ry) * u, y + h, z - Math.sin(ry) * u, ...rgbOf(col), NIGHT);
          M.room(24, 24);
          for (let j = 0; j < 8; j++) {
            const a = (j * Math.PI) / 8,
              b = ((j + 1) * Math.PI) / 8,
              c = [blue, "#7fc6cb", "#ffd989", "#ee9464"][j % 4];
            M.t(v(0, 0, gold), v(r * Math.cos(a), r * Math.sin(a), c), v(r * Math.cos(b), r * Math.sin(b), c));
          }
        };
        fan(0, 1.95, 3.9, 0.55, 0);
        M.box(1.36, 0.095, 0.24, blue, 0, 1.88, 3.91);
        M.box(0.045, 1.72, 0.045, "#4f301f", 0, 0.06, 3.94);
        M.box(1.52, 0.11, 0.42, "#d7c59e", 0, 0.01, 4.04);
        M.box(0.8, 0.1, 0.21, blue, 0, 4, 3.91);
        M.box(0.09, 0.29, 0.09, "#6f452b", 0, 4.76, 3.99);
        M.cyl(0.19, 0.09, 0.32, 9, gold, 0, 4.43, 4);
        M.cyl(0.24, 0.18, 0.082, 9, "#b97c28", 0, 4.36, 4);
        M.cyl(0.061, 0.061, 0.12, 6, "#795334", 0, 4.26, 4);
        M.box(0.18, 0.1, 6.52, "#ad5031", 0, 4.74, 0);
        for (const s of [-1, 1]) {
          M.box(0.12, 3.16, 0.115, white, s * 0.735, 0.43, 3.867);
          M.box(0.135, 1.37, 0.13, blue, s * 0.7, 3.87, 3.86);
          M.beam([s * 0.87, 5.47, 3.86], [0, 6.96, 3.1], 0.044, gold);
          M.box(0.1, 0.12, 6.5, blue, s * 2.22, 3.22, 0);
          M.pane(0.31, 1.31, "#985d32", s * 0.21, 0.26, 3.941);
          M.box(0.07, 0.074, 0.07, gold, s * 0.09, 0.89, 3.97);
          for (let j = -1; j <= 1; j++) {
            const z = -0.1 + j * 1.7,
              ry = (s * Math.PI) / 2;
            fan(s * 2.035, 2.4, z, 0.3, ry);
            M.box(0.19, 0.105, 0.86, blue, s * 2.04, 1.1, z);
            for (const q of [-1, 1]) M.box(0.12, 1.26, 0.082, blue, s * 2.015, 1.19, z + q * 0.334);
            M.pane(0.042, 1.24, blue, s * 2.04, 1.19, z, { ry });
            M.pane(0.6, 0.054, blue, s * 2.045, 1.91, z, { ry });
          }
        }
      },
      chapel,
    );
    KEEP.push([cx, cz, 5]);
    // coffee rows on the slope, with red cherries
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 9; j++) {
        const x = -148 + j * 1.7,
          z = 24 + i * 2 + (j % 2) * 0.3,
          s = 0.8 + hash2(i, j) * 0.3;
        if (landDist(x, z) > 4)
          put(
            x,
            z,
            j,
            M => {
              M.blob(0.5 * s, 0.55 * s, 0.5 * s, "#2f7038", 0, 0.5, 0, { sway: 40 });
              M.blob(0.34 * s, 0.34 * s, 0.34 * s, "#4a8f42", 0.1, 0.92, 0.05, { sway: 60 });
              for (let q = 0; q < 7; q++) {
                const a = q * 2.4;
                M.box(
                  0.085,
                  0.085,
                  0.085,
                  q % 3 ? "#d8382f" : "#e8a03a",
                  Math.cos(a) * 0.48 * s,
                  0.31 + q * 0.08,
                  Math.sin(a) * 0.48 * s,
                  { ry: a, tx: 0.7, tz: 0.7 },
                );
              }
            },
            i % 2 ? null : M => M.box(1.1, 1, 1.1, "#2f7038", 0, 0, 0, { tx: 0.6, tz: 0.6 }),
          );
      }
    KEEP.push([-141, 29, 9]);
    for (const x of [-150, -132]) for (let i = 0; i < 5; i++) k("fence_wood", x, 23.5 + i * 2.1, { ry: Math.PI / 2 });
    // the football pitch
    const px = -112,
      pz = -8;
    KEEP.push([px, pz, 12]);
    W3D.rug(px, pz, 20, 12, 0, 0.035);
    put(px, pz, 0, M => {
      const L = (w, d, x, z) => M.floor(w, d, "#f7f7ee", x, 0.05, z);
      for (let i = 0; i < 5; i++) M.floor(2, 12, "#76ad45", -8 + i * 4, 0.035, 0);
      for (const s of [-1, 1]) {
        L(20, 0.12, 0, s * 6);
        L(0.12, 12, s * 10, 0);
        L(0.1, 5, s * 7.4, 0);
        L(2.6, 0.1, s * 8.7, 2.5);
        L(2.6, 0.1, s * 8.7, -2.5);
      }
      L(0.1, 12, 0, 0);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        M.floor(0.55, 0.1, "#f7f7ee", Math.cos(a) * 1.7, 0.052, Math.sin(a) * 1.7, { ry: -a + Math.PI / 2 });
      }
      for (const s of [-1, 1]) {
        const g = s * 10,
          W = "#ffffff";
        M.beam([g, 0, -2.1], [g, 1.7, -2.1], 0.05, W);
        M.beam([g, 0, 2.1], [g, 1.7, 2.1], 0.05, W);
        M.beam([g, 1.7, -2.15], [g, 1.7, 2.15], 0.05, W);
        for (let i = 0; i <= 11; i++) {
          const z = -2.1 + i * 0.382;
          M.beam([g, 1.7, z], [g + s * 0.9, 0, z], 0.009, "#e8e8e8");
        }
        for (let i = 1; i < 5; i++)
          M.beam([g + s * 0.18 * i, 1.7 - i * 0.34, -2.1], [g + s * 0.18 * i, 1.7 - i * 0.34, 2.1], 0.009, "#e8e8e8");
        // Low tension bar, diagonal side nets and team stripes on the posts.
        M.beam([g + s * 0.9, 0.04, -2.1], [g + s * 0.9, 0.04, 2.1], 0.024, W);
        const team = s < 0 ? "#2e8d58" : "#336dba";
        M.cyl(0.095, 0.095, 0.01, 9, W, s * 6.6, 0.05, 0);
        for (const q of [-1, 1]) {
          const z = q * 2.1;
          for (let j = 1; j < 5; j++) M.beam([g, j * 0.34, z], [g + s * 0.18 * (5 - j), j * 0.34, z], 0.009, W);
          M.box(0.112, 0.25, 0.112, team, g, 1.35, z);
          const X = s * 10.12,
            Z = q * 6.12;
          M.cyl(0.025, 0.018, 1.05, 5, W, X, 0, Z);
          M.room(3, 6);
          const f = M.n;
          M.v(X, 1.05, Z, ...rgbOf(team));
          M.v(X, 0.73, Z, ...rgbOf(team));
          M.v(X + 0.44, 0.91, Z + 0.08, ...rgbOf("#ffdb4e"), 0, 130);
          M.t(f, f + 1, f + 2);
          M.t(f, f + 2, f + 1);
          for (let j = 0; j < 5; j++) {
            const a = ((j + 0.5) * Math.PI) / 10;
            M.floor(0.18, 0.065, W, s * (10 - 0.55 * Math.cos(a)), 0.052, q * (6 - 0.55 * Math.sin(a)), {
              ry: Math.PI / 2 - s * q * a,
            });
          }
        }
      }
      M.cyl(0.11, 0.11, 0.012, 9, "#ffffff", 0, 0.052, 0);
    });
    for (const s of [-1, 1]) for (const z of [-2.1, 2.1]) W3D.round(px + s * 10, pz + z, 0.08, 1.7);
    // yard: market stalls, festa flags, a big table, hammock
    const POLES = [[-119, 18], [-105, 18], [-103, 28], [-121, 28]];
    POLES.forEach(([x, z]) => {
      put(x, z, 0, M => {
        M.cyl(0.07, 0.05, 3.4, 6, "#8a5f36");
        M.blob(0.1, 0.1, 0.1, "#ffd23f", 0, 3.45, 0);
      });
      W3D.round(x, z, 0.12, 3);
    });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]])
      string([POLES[a][0], 4.8, POLES[a][1]], [POLES[b][0], 4.8, POLES[b][1]], 0.5, 26, BR, 0);
    // The two stalls share joinery and painted trim. Everything stays in the near chunk.
    const stall = (x, z, ry, accent, label, shop = false) => {
      const wood = "#7a5230",
        cream = "#fff6e0",
        brass = "#efb949";
      W3D.block(x, z, 2.6, 1.2, ry, 0, 3.4, false);
      put(x, z, ry, M => {
        M.box(2.5, 0.8, 1, wood);
        for (let i = 0; i < 9; i++) M.pane(0.246, 0.63, ["#b57842", "#c78a51", "#ba8048"][i % 3], (i - 4) * 0.26, 0.11, 0.51);
        M.box(2.54, 0.095, 1.04, accent, 0, 0.04, 0);
        M.box(2.6, 0.07, 1.1, "#e2b478", 0, 0.8, 0);
        M.box(2.54, 0.065, 1.055, accent, 0, 0.735, 0);
        for (const side of [-1, 1]) {
          // A trestle brace under each edge and brass wraps on the corner posts.
          M.beam([side * 1.26, 0.15, -0.42], [side * 1.26, 0.72, 0.42], 0.033, "#d19352");
          for (const back of [-1, 1]) {
            const X = side * 1.2,
              Z = back * 0.5;
            M.box(0.08, back < 0 ? 2.34 : 1.92, 0.08, wood, X, 0, Z);
            M.box(0.1, 0.06, 0.1, brass, X, 1.55, Z);
          }
          M.beam([side * 1.2, 1.56, 0.5], [side * 0.89, 1.88, 0.5], 0.028, wood);
        }
        awning(M, 2.7, 1.3, 2.35, -0.55, accent, cream);
        M.box(2.7, 0.035, 0.04, brass, 0, 1.635, 0.75);
        M.sign(label, 1.9, 0.4, 0, 2.3, -0.5, { both: true });
        // Tailored apron with a stitched edge and a shop-specific emblem.
        M.box(0.78, 0.59, 0.024, accent, 0, 0.28, 0.56);
        for (const y of [0.32, 0.38]) M.pane(0.78, 0.023, cream, 0, y, 0.574);
        if (shop) {
          for (const side of [-1, 1]) {
            M.beam([0, 0.77, 0.58], [side * 0.17, 0.61, 0.58], 0.026, brass);
            M.beam([0, 0.45, 0.58], [side * 0.17, 0.61, 0.58], 0.026, brass);
          }
          M.pane(0.08, 0.08, cream, 0, 0.57, 0.58);
          for (let i = 0; i < 3; i++) {
            const X = -0.9 + i * 0.42,
              c = ["#c9503f", "#2f6f8f", "#e8b03a"][i];
            M.cyl(0.2, 0.2, 0.025, 9, c, X, 0.87, 0.05);
            M.cyl(0.12, 0.1, 0.13, 9, c, X, 0.895, 0.05);
            M.cyl(0.124, 0.117, 0.04, 9, cream, X, 0.91, 0.05, { cap: false });
          }
          for (let i = 0; i < 4; i++) {
            const X = 0.4 + (i % 2) * 0.26,
              Z = -0.14 + (i >> 1) * 0.3,
              c = ["#ff5f9e", "#4fb3ff", "#5dcf7a", "#ffb347"][i];
            M.cyl(0.1, 0.1, 0.2, 8, "#e4e8ee", X, 0.87, Z);
            M.cyl(0.102, 0.102, 0.1, 8, c, X, 0.92, Z, { cap: false });
            M.cyl(0.085, 0.085, 0.02, 8, c, X, 1.07, Z);
          }
          for (let i = 0; i < 5; i++)
            M.box(0.05, 0.5, 0.02, ["#ff5f7e", "#ffb347", "#ffd23f", "#5dcf7a", "#4fb3ff"][i], 0.98 + i * 0.055, 0.87, 0.2, {
              shade: 1,
            });
          return;
        }
        M.box(0.22, 0.16, 0.018, cream, 0, 0.49, 0.585, { tx: 1.3 });
        M.pane(0.38, 0.03, cream, 0, 0.45, 0.58);
        M.pane(0.09, 0.075, cream, 0.15, 0.55, 0.58);
        M.pane(0.045, 0.036, accent, 0.15, 0.57, 0.586);
        for (const X of [-0.05, 0.045]) M.beam([X, 0.68, 0.58], [X + 0.045, 0.78, 0.58], 0.012, cream);
        // Enamel coffee pot, cups and three wooden trays of pão de queijo.
        const pot = "#245178";
        M.cyl(0.155, 0.115, 0.36, 8, pot, -0.91, 0.87, -0.09);
        M.cyl(0.13, 0.048, 0.055, 8, cream, -0.91, 1.23, -0.09);
        M.cyl(0.034, 0.034, 0.045, 6, wood, -0.91, 1.285, -0.09);
        M.beam([-0.81, 1.02, -0.09], [-0.65, 1.24, -0.09], 0.04, pot);
        M.beam([-1, 1.19, -0.09], [-1.13, 1.16, -0.09], 0.023, wood);
        M.beam([-1.13, 1.16, -0.09], [-1.04, 0.98, -0.09], 0.023, wood);
        for (const X of [-1.05, -0.79]) {
          M.cyl(0.11, 0.12, 0.024, 8, cream, X, 0.87, 0.29);
          M.cyl(0.06, 0.086, 0.13, 8, cream, X, 0.894, 0.29);
          M.cyl(0.074, 0.074, 0.008, 8, "#42231b", X, 1.024, 0.29);
        }
        ["#e8b86a", "#f0cf8a", "#ad6e3c"].forEach((c, i) => {
          const X = -0.31 + i * 0.64;
          M.box(0.56, 0.12, 0.74, "#8a5f36", X, 0.87, 0.05);
          M.box(0.58, 0.038, 0.76, "#cf985a", X, 0.965, 0.05);
          M.pane(0.18, 0.068, cream, X, 0.89, 0.425);
          for (let q = 0; q < 8; q++)
            M.blob(
              0.085,
              0.085,
              0.085,
              c,
              X - 0.17 + (q % 3) * 0.17,
              1.06 + (q > 5 ? 0.01 : 0),
              -0.16 + Math.floor(q / 3) * 0.19,
              { rough: 0.05 },
            );
        });
      });
    };
    stall(-105.6, 27.6, -2.2, "#2fa866", sign("Nico · trocas", { bg: "#ffd23f", fg: "#1f5a36" }), true);
    stall(-118, 23.4, 1.3, "#3a7bd5", sign("CAFÉ · PÃO DE QUEIJO", { w: 384, bg: "#3b2415", fg: "#ffe9c4" }));
    k("picnic", -107.2, 9.4, { ry: 0.4 });
    k("bench_city", -109, 19, { ry: 0 });
    k("mailbox_rural", -101, 21.8, { ry: -0.6 });
    k("crate_stack", -120.4, 25.6);
    k("barrel", -103.4, 24.4);
    k("bicycle", -100.4, 26, { ry: 2.6 });
    // pond with ducks and capybaras
    KEEP.push([-138, 12, 7.4]);
    const wy = 0.98;
    put(-138, 12, 0, M => {
      M.cyl(5.7, 5.7, 0.02, 26, "#58b7c9", 0, wy - groundH(-138, 12), 0, { water: true });
      M.cyl(4.2, 4.2, 0.02, 22, "#3f9fbc", 0, wy - groundH(-138, 12) + 0.015, 0, { water: true });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.1,
          r = 2.2 + hash2(i, 4) * 2.6;
        const x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          y = wy - groundH(-138, 12) + 0.047;
        // Leave one wedge open in the floating pad. The flower has a raised
        // centre and two-sided petals that can be seen from the bank.
        const bloom = i % 3 === 0,
          size = bloom ? 0.38 : 0.22 + 0.035 * (i % 4);
        M.room(11, 27);
        const f = M.v(x, y, z, 55, 123, 66);
        for (let j = 0; j < 10; j++) {
          const b = a - (j * TAU) / 10;
          const v = M.v(x + Math.cos(b) * size, y + 0.012, z + Math.sin(b) * size, 108 + (j % 2) * 21, 176, 75);
          if (j) M.t(f, v - 1, v);
        }
        if (bloom) {
          M.room(18, 36);
          for (let j = 0; j < 6; j++) {
            const b = (j * TAU) / 6 + a,
              u = Math.cos(b),
              v = Math.sin(b),
              p = M.n;
            M.v(x, y + 0.01, z, 223, 83, 123);
            for (const s of [-1, 1]) M.v(x + u * 0.15 + s * v * 0.07, y + 0.12, z + v * 0.15 - s * u * 0.07, 255, 192, 211);
            M.t(p, p + 1, p + 2);
            M.t(p, p + 2, p + 1);
          }
          M.cyl(0.055, 0.078, 0.105, 6, "#ffd455", x, y, z);
        }
      }
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
          const a = 1 + i * 1.25 + j * 0.052,
            x = Math.cos(a) * 5.02,
            z = Math.sin(a) * 5.02;
          const y = wy - groundH(-138, 12),
            h = 0.46 + hash2(i, j) * 0.38;
          M.beam([x, y, z], [x, y + h, z], 0.016, "#628445");
          M.cyl(0.046, 0.039, 0.18, 5, "#a85d33", x, y + h, z);
          M.tuft(x, y, z, h * 0.86, "#337348", "#9cc053");
        }
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU + 0.1;
        M.model(model(i % 3 ? "rock_b" : "rocks_small"), Math.cos(a) * 5.8, 0.15, Math.sin(a) * 5.8, i, 0.9);
      }
    });
    for (let i = 0; i < 6; i++) k("reeds", -138 + Math.cos(i * 1.1 + 2) * 6.3, 12 + Math.sin(i * 1.1 + 2) * 6.3, { ry: i });
    for (let i = 0; i < 5; i++) DUCKS.push({ x: -137.6, z: 14, r: 0.5 + i * 0.45, y: wy, w: i % 2 ? 0.22 : -0.18, p: i * 1.4 });
    CAPYS.push([-131.4, 15.6, -2.2, 1], [-130.6, 13.6, 2.6, 0.8], [-132.6, 18.2, -1, 0.7], [-143, 18.5, 2, 1.05]);
    // the lookout at the top of the hill
    const vx = -152,
      vz = -16;
    k("bench_city", vx, vz + 0.8, { ry: 0.9 });
    put(vx - 2, vz - 1.2, 0.7, M => {
      for (const x of [-1.3, 1.3]) M.cyl(0.08, 0.07, 2.6, 6, "#7a5230", x, 0, 0);
      M.box(3.2, 0.95, 0.12, "#8a5f36", 0, 1.65, 0);
      M.sign(BRASIL, 3, 0.84, 0, 1.7, 0.08);
      M.sign(BRASIL, 3, 0.84, 0, 1.7, -0.08, { ry: Math.PI });
    });
    for (let i = 0; i < 7; i++) {
      const a = 2.2 + i * 0.42;
      k("fence_wood", vx + Math.cos(a) * 3.9, vz + Math.sin(a) * 3.9 - 0.2, { ry: -a + Math.PI / 2, s: 0.8 });
    }
    for (const [x, z, n, s] of [
      [-126, 20, "palm_a", 1.2], [-104, 12, "palm_b", 1.2], [-129, 26, "tree_ipe_yellow", 1.25], [-94, 27, "tree_ipe_pink", 1.3],
      [-122, 8, "tree_ipe_yellow", 1.2], [-104, 40, "palm_a", 1.3], [-118, 41, "palm_b", 1.35], [-133, 37, "tree_ipe_pink", 1.2],
      [-143, 1, "palm_a", 1.1], [-131, -12, "tree_ipe_yellow", 1.3], [-93, -12, "palm_b", 1.2],
      [-101, -20, "tree_ipe_pink", 1.25],
    ])
      k(n, x, z, { s, ry: x });
    post(-99.4, 22.6, 0.6, [["The city", -30, 4, "city"], ["Village", -113, 18, "hills"]]);
    post(-124.4, 12.4, 0.5, [["Lookout", -152, -16, "here"], ["Pitch", -108, -4, "here"]]);
    const OI = [
      "Bom dia, Emma!", "Oi, tudo bem?", "Did the wind take the lights?", "See you at the festa!", "I am bringing cake tonight.",
    ];
    loopOf([[-116, 21.6], [-109.6, 21.9], [-107.6, 25.4], [-113, 29.5], [-116.6, 26.2]], 3, OI); // between the stalls
    loopOf([[-100, 20.5], [-88, 15], [-72, 7.4], [-88, 13]], 2, OI);
    stand(-115, -4, 2, ["Pass the ball!", "One more, one more!"]);
    HOT.push(
      {
        x: -108.6,
        z: 21.4,
        r: 2.6,
        label: "Play guitar",
        props: ["guitar", "notes", "bench"],
        yaw: 0.1,
        pose: (P, t, a) => {
          addGuitar(P, t, a);
          addSit(P, a);
        },
      },
      { x: -131.6, z: 14.8, r: 2.8, label: "Pet the capybara", props: ["capy"], yaw: 0.95, pose: addPet },
      { x: -151.4, z: -14, r: 4, label: "Take a selfie", props: ["camera"], yaw: 0.1, pose: addSelfie, photo: "lookout" },
    );
  },

  // ---------- 2. the city: a ring road round a plaza, shops, a café, a building site ----------
  city() {
    const k = (...a) => W3D.kit(...a),
      { rx: RX, rz: RZ, width: RW } = CITY_RING;
    // The ground shader paints the road. Markings and kerbs sit just above it.
    const dash = (x, z, w, d, c = "#f4f1e4") => put(x, z, 0, M => M.floor(w, d, c, 0, 0.045, 0), null, 1);
    for (const s of [-1, 1]) {
      for (let x = -27; x <= 27; x += 2.2) if (Math.abs(Math.abs(x) - 12) > 2) dash(x, s * RZ, 1.1, 0.1);
      for (let z = -15; z <= 15; z += 2.2) if (Math.abs(z) > 2.6) dash(s * RX, z, 0.1, 1.1);
    }
    for (const s of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        for (const x of [-12, 12]) dash(x + i * 0.52, s * RZ, 0.3, RW - 0.6);
        dash(s * RX, i * 0.52, RW - 0.6, 0.3);
      }
    const kerb = (x, z, w, d) => put(x, z, 0, M => M.box(w, 0.1, d, "#d9d6cc", 0, 0, 0), null, 1);
    for (const s of [-1, 1]) {
      for (let x = -24; x <= 24; x += 8)
        if (x) {
          kerb(x, s * (RZ - RW / 2 - 0.1), 5.4, 0.18);
          kerb(x, s * (RZ + RW / 2 + 0.1), 5.4, 0.18);
        }
      for (const z of [-9, 9]) {
        kerb(s * (RX - RW / 2 - 0.1), z, 0.18, 10);
        kerb(s * (RX + RW / 2 + 0.1), z, 0.18, 10);
      }
    }
    // the rows of buildings
    const S = (t, bg, fg = "#fff") => sign(t, { w: 320, h: 64, bg, fg }),
      N = [
        [-39, 6.6, 4, "#d9a066", "punched", S("PADARIA", "#7a3f22"), "#c4513a"],
        [-30.5, 7.6, 6, "#c96f5a", "balcony", S("LIVRARIA", "#23405f"), "#2f6f8f"],
        [-21.6, 7.4, 8, "#7fa3c4", "glass", S("NEXT.JS STUDIO", "#111418"), null],
        [-12, 8.4, 5, "#e8cf9a", "punched", S("TYPE & SCRIPT", "#2f74c0"), "#2f74c0"],
        [-2, 7.8, 9, "#8fb7ae", "glass", S("NODE HOUSE", "#2f6b3f"), null],
        [7.4, 7.6, 6, "#e39a86", "balcony", S("GELATERIA", "#c93a74"), "#e87fa4"],
        [17, 8.2, 7, "#cdb7dc", "punched", S("PYTHON & CO", "#2f5a8a", "#ffd84a"), "#ffc93c"],
        [26.8, 7.8, 10, "#6f8fb4", "glass", S("REACT TOWER", "#1d2a38", "#6fdcff"), null],
        [36.4, 7.6, 5, "#e6b45f", "balcony", S("RISTORANTE", "#2f6b3f"), "#2f8f56"],
      ];
    N.forEach(([x, w, f, wall, style, shop, awn], i) =>
      tower(x, -30.6, 0, {
        w,
        d: 8,
        floors: f,
        wall,
        style,
        shop,
        awn,
        trade: ["bread", "books", "screens", "clothes", "flowers", "bread", "screens", "records", "bottles"][i],
      }),
    );
    [
      [-39, 7, 5, "#8fc0b4", "balcony", S("FARMÁCIA", "#1f8f5a"), "#2f8f56"],
      [-30, 7.4, 7, "#e0b98a", "punched", S("SQL RECORDS", "#5a2f6b"), "#8a4fa0"],
      [-20.4, 8.2, 5, "#cf7f6a", "punched", S("FLORES", "#d8567f"), "#e87fa4"],
      [-10.6, 7.8, 8, "#86a9c9", "glass", S(".NET CORE", "#4a2fa0"), null],
      [-1, 7.8, 6, "#ecd9a8", "balcony", S("TESIFY", "#1f3f8a"), "#2f5fc0"],
      [8.8, 8, 7, "#a7c79a", "punched", S("MEETNOW", "#c0402f"), "#e0603f"],
    ].forEach(([x, w, f, wall, style, shop, awn], i) =>
      tower(x, 30.6, Math.PI, {
        w,
        d: 8,
        floors: f,
        wall,
        style,
        shop,
        awn,
        trade: ["bottles", "records", "flowers", "screens", "books", "clothes"][i],
      }),
    );
    mural(-42.36, -30.6, -Math.PI / 2, 1, "sea");
    mural(-42.56, 30.6, -Math.PI / 2, 1, "hills");
    mural(40.26, -30.6, Math.PI / 2, 1, "hills");
    mural(-3.56, -8.4, -Math.PI / 2, 1, "cup");
    mural(3, -12.16, Math.PI, 1, "hills");
    for (const [x, z, f, wall] of [
      [-34, -39.6, 11, "#8a9dc0"], [-8, -40, 13, "#7f94b4"], [12, -40, 10, "#a5a0c0"], [31, -40, 12, "#8aa6bc"],
    ])
      tower(x, z, 0, { w: 9, d: 7, floors: f, wall, style: "glass" });
    // the building site
    k("crane", 24.04, 33.22, { s: 1.4 });
    k("forklift", 21, 27.4, { ry: 0.7 });
    k("workbench", 33.6, 28);
    k("pallet", 24, 30);
    k("crate_stack", 24, 30, { dy: 0.18 });
    k("ladder", 34.8, 35.2);
    k("barrel", 19, 32);
    k("barrel", 19.8, 32.6);
    k("toolbox", 32.4, 27);
    for (let i = 0; i < 7; i++) k(i % 2 ? "barrier" : "cone", 18.6 + i * 2.7, 24.6);
    put(
      28,
      38,
      0,
      M => {
        for (let f = 0; f < 3; f++) {
          M.box(14, 0.22, 5, "#b9b6ae", 0, 2 + f * 2, 0);
          for (let i = 0; i < 6; i++) for (const s of [-1, 1]) M.box(0.28, 2, 0.28, "#c9c5ba", -6.6 + i * 2.64, f * 2, s * 2.2);
        }
        for (let i = 0; i < 6; i++) M.box(0.05, 0.5, 0.05, "#8a4f34", -6.6 + i * 2.64, 6.2, 2.36);
        for (let i = 0; i < 4; i++) M.beam([-7 + i * 4.6, 0, 2.7], [-7 + i * 4.6, 6.4, 2.7], 0.05, "#e8a03a");
        for (let f = 1; f < 4; f++) M.beam([-7, f * 2, 2.7], [7, f * 2, 2.7], 0.05, "#e8a03a");
      },
      M => {
        for (let f = 0; f < 3; f++) M.box(14, 0.22, 5, "#b9b6ae", 0, 2 + f * 2, 0);
        for (const x of [-6.6, 0, 6.6]) for (const s of [-1, 1]) M.box(0.28, 6, 0.28, "#c9c5ba", x, 0, s * 2.2);
      },
    );
    const site = sign("BUILDING: SMALL TOOLS", {
      w: 448,
      h: 110,
      bg: "#ffc93c",
      fg: "#14353f",
      sub: "Border Creator · Box-shadow generator · Bin2Dec",
    });
    put(26.6, 24.5, 0, M => {
      for (const x of [-1.6, 1.6]) M.cyl(0.06, 0.06, 2.2, 6, "#5a5d66", x, 0, 0);
      M.sign(site, 3.6, 0.9, 0, 1.4, 0.07, { both: true });
    });
    // the plaza
    k("fountain", -13, 0, { s: 1.5 });
    W3D.round(-13, 0, 1.6, 0.75);
    W3D.round(-13, 0, 0.42, 2.6);
    const plaza = facadePattern(-13, 0);
    // A tiled sun in the paving. The courses share edges so there are no overlapping tiles.
    put(-13, 0, 0, M => {
      const radii = i => [1.46, 1.72, i % 2 ? 2.32 : 3.42, 3.6, 3.72, 4.08];
      const sectors = ISLAND_SEED ? [16, 20, 28, 32][plaza % 4] : 24;
      const [rim, gold, ochre, light, dark] = [
        ["#386575", "#eaad57", "#cc714b", "#65b4b0", "#43919a"], ["#583f6b", "#ffc875", "#e47962", "#ad8aca", "#8265ab"],
        ["#294d67", "#f9dc78", "#eaa546", "#76bdea", "#3384ba"],
      ][(plaza >> 4) % 3];
      for (let i = 0; i < sectors; i++) {
        const a = (TAU * i) / sectors,
          b = (TAU * (i + 1)) / sectors,
          left = radii(i),
          right = radii(i + 1);
        const colours = [rim, i % 2 ? gold : ochre, "#fff0ce", rim, i % 2 ? light : dark];
        M.room(20, 30);
        for (let j = 0; j < colours.length; j++) {
          const f = M.n,
            rgb = rgbOf(colours[j]);
          for (const [angle, r] of [[a, left[j]], [a, left[j + 1]], [b, right[j + 1]], [b, right[j]]])
            M.v(Math.sin(angle) * r, 0.024, Math.cos(angle) * r, ...rgb);
          M.t(f, f + 1, f + 2);
          M.t(f, f + 2, f + 3);
        }
      }
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.52,
        x = -13 + Math.cos(a) * 5.4,
        z = Math.sin(a) * 5.4,
        ry = -a - Math.PI / 2;
      k("bench_city", x, z, { ry });
      // A paperback with a bookmark, and a paper cup on two of the seats.
      if ([1, 3].includes((i + plaza) % 6))
        put(x, z, ry, M => {
          M.box(0.3, 0.052, 0.215, "#fce8c1", -0.38, 0.445, 0);
          M.box(0.32, 0.014, 0.23, i === 1 ? "#b44f40" : "#226c85", -0.38, 0.497, 0);
          M.floor(0.17, 0.03, "#ffd05c", -0.38, 0.514, -0.04);
          M.floor(0.027, 0.09, "#ce3d49", -0.32, 0.49, 0.14);
          M.cyl(0.057, 0.078, 0.16, 8, "#e79046", -0.055, 0.445, 0.04);
          M.cyl(0.085, 0.078, 0.028, 8, "#fff4dc", -0.055, 0.605, 0.04);
        });
      const tx = -13 + Math.cos(a + 0.52) * 7.6,
        tz = Math.sin(a + 0.52) * 7.6;
      k(i % 2 ? "tree_small" : "tree_blossom", tx, tz, { s: 0.95, ry: i });
      k("planter", -13 + Math.cos(a + 0.52) * 6.2, Math.sin(a + 0.52) * 6.2, { ry: -a - 0.52 + Math.PI / 2 });
      put(tx, tz, i, M => {
        M.cyl(0.76, 0.76, 0.025, 12, "#867263");
        M.cyl(0.66, 0.66, 0.032, 12, "#4a3935");
        for (let j = 0; j < 28; j++) {
          const angle = j * 2.4,
            r = 0.34 + 1.45 * hash2(i + plaza, j);
          const colour = i % 2 ? (j % 2 ? "#b6ab50" : "#c79743") : j % 2 ? "#ff9cb2" : "#ffdae2";
          M.floor(0.094, 0.055, colour, r * Math.sin(angle), r < 0.78 ? 0.037 : 0.012, r * Math.cos(angle), { ry: angle * 3 });
        }
      });
    }
    k("kiosk", -23.6, -9.6, { ry: 0.6 });
    k("kiosk", -23.4, 10, { ry: 2.5 });
    k("cafe_set", -1.4, 9.8);
    k("cafe_set", 2.4, 11);
    k("cafe_set", 6.4, 9.8, { ry: 1 });
    k("news_box", -20, 13.2);
    k("news_box", -19.3, 13.2);
    k("mailbox_city", -17.6, 13.2);
    k("scooter", 22.4, 13.8, { ry: 1.4 });
    k("scooter", 23.8, 13.8, { ry: 1.5 });
    k("bicycle", 20.6, 13.7, { ry: 1.5 });
    k("bus_stop", -22, 24.2, { ry: Math.PI });
    k("bus_stop", 4, -24, {});
    for (const [x, z] of [[-9, 13], [14, -13], [-26, 24.4], [22, -24.4], [-34.6, -9], [35, 10]]) {
      k("trash_bin", x, z);
      k("hydrant", x + 1.4, z);
    }
    for (const s of [-1, 1]) {
      for (let x = -26; x <= 26; x += 10.4) {
        streetLamp(x, s * 15.4, s > 0 ? Math.PI / 2 : -Math.PI / 2);
        W3D.kit(Math.abs(x) % 4 < 2 ? "tree_oak" : "tree_small", x + 5.2, s * 23.6, { s: 0.82, ry: x });
      }
      k("traffic_light", s * 27.6, s * 15.6, { ry: s > 0 ? 0 : Math.PI });
      k("traffic_light", -s * 27.6, s * 15.6, { ry: s > 0 ? 0 : Math.PI });
      for (const z of [-7, 7]) k("tree_small", s * 35.6, z, { ry: z });
      for (let i = 0; i < 5; i++) k("bollard", s * (35.8 + 0.02), -2.4 + i * 1.2);
    }
    // the giant screen: the everyday stack
    const stack = paintSign(
      640,
      400,
      g => {
        g.fillStyle = "#0f1a2b";
        g.fillRect(0, 0, 640, 400);
        g.fillStyle = "#fff";
        g.font = "40px 'Dela Gothic One'";
        g.fillText("My everyday stack", 34, 62);
        PLACES[1].fact.bars.forEach(([n, v], i) => {
          const y = 104 + i * 41;
          g.fillStyle = "#cfe0f2";
          g.font = "700 23px 'Zen Kaku Gothic New'";
          g.fillText(n, 34, y + 18);
          g.fillStyle = "#24364f";
          g.fillRect(220, y, 384, 20);
          g.fillStyle = ["#6fdcff", "#7be08d", "#4f9cff", "#ff8fb0", "#b79bff", "#ffd84a", "#ff9f5a"][i];
          g.fillRect(220, y, (384 * v) / 100, 20);
        });
      },
      1,
    );
    W3D.block(17, -1, 0.8, 7.4, 0, 0, 7);
    put(
      17,
      -1,
      -Math.PI / 2,
      M => {
        M.box(7.4, 0.5, 0.9, "#5a5d66", 0, 0, 0);
        for (const x of [-3, 3]) M.box(0.3, 2.2, 0.3, "#3a3d46", x, 0.4, 0);
        M.box(7.4, 4.9, 0.4, "#20242e", 0, 2.2, 0, { shade: 1 });
        M.sign(stack, 7, 4.4, 0, 2.45, 0.22);
        M.sign(HELLO, 7, 4.4, 0, 2.45, -0.22, { ry: Math.PI });
      },
      M => {
        M.box(7.4, 4.9, 0.4, "#20242e", 0, 2.2, 0);
        M.sign(stack, 7, 4.4, 0, 2.45, 0.22);
        M.sign(HELLO, 7, 4.4, 0, 2.45, -0.22, { ry: Math.PI });
      },
    );
    // the café: walk in
    const wood = "#8a5a34";
    hall(3, -8.4, 0, {
      w: 13,
      d: 7.4,
      h: 3.1,
      wall: "#c4513a",
      inside: "#f3e2c4",
      floor: "#a8743f",
      name: "Café",
      up: 3.1,
      open: [
        { side: 0, at: 0, w: 1.9, h: 2.25 },
        { side: 0, at: -4, w: 3.6, h: 1.5, sill: 0.7 },
        { side: 0, at: 4, w: 3.6, h: 1.5, sill: 0.7 },
        { side: 1, at: 0, w: 3, h: 1.5, sill: 0.7 },
      ],
      near(M, h) {
        M.box(13, 2.8, 7.4, "#cf6a52", 0, h + 0.14, 0, { trim: 1 });
        M.box(13.2, 0.2, 7.6, "#f7ecd8", 0, h + 2.9, 0);
        for (let i = 0; i < 6; i++) {
          const x = -5.2 + i * 2.08;
          sash(M, x, h + 0.85, 3.72, 0, 0.76, 1.06, "#738f9d", "#f7ecd8", hash2(i, 77));
          for (const side of [-1, 1]) {
            const u = x + side * 0.643;
            M.box(0.327, 1.19, 0.065, "#28533f", u, h + 0.784, 3.741, { trim: 2 });
            for (let j = 0; j < 7; j++) M.pane(0.24, 0.069, "#397057", u, h + 0.9 + j * 0.13, 3.789);
          }
        }
        M.box(13.14, 0.094, 7.55, "#b69478", 0, h + 2.74, 0);
        M.box(3.51, 0.734, 0.092, "#644639", 0, h - 0.56, 3.779, { trim: 2 });
        for (const x of [-4, 4]) {
          M.at(M.x + M.ox + x, M.y, M.z + M.oz, M.ry);
          awning(M, 4, 1, 2.72, 3.72, "#2f6b4a", "#fbf6ea");
          M.at(M.x + M.ox - x, M.y, M.z + M.oz, M.ry);
        }
        M.sign(CAFE, 3.4, 0.62, 0, h - 0.5, 3.84);
        M.box(5.2, 1, 0.7, wood, -3.2, 0, -2.2, { trim: 2 });
        M.box(5.4, 0.08, 0.86, "#efe6d0", -3.2, 1, -2.2);
        M.model(model("coffee_machine"), -4.8, 1.08, -2.2, 0, 0.8);
        const china = "#fffae8",
          brass = "#dbad60",
          dark = "#422d26";
        for (const x of [-4, 4]) {
          M.box(3.86, 0.075, 0.43, wood, x, 0.65, 3.54, { trim: 2 });
          M.box(3.65, 0.06, 0.1, dark, x, 1.86, 3.59);
          for (const u of [-1.8, -0.6, 0.6, 1.8]) M.box(0.065, 1.51, 0.12, dark, x + u, 0.7, 3.59);
        }
        M.box(0.42, 0.075, 3.27, wood, 6.37, 0.65, 0, { trim: 2 });
        for (const z of [-0.5, 0.5]) M.box(0.12, 1.51, 0.065, dark, 6.4, 0.7, z);
        M.box(1.83, 1.18, 0.04, dark, 1.2, 1.435, -3.485);
        M.sign(MENU, 1.7, 1.05, 1.2, 1.5, -3.45);
        // Saucer, glazed cup, handle and a pour of milk.
        for (let i = 0; i < 4; i++) {
          const x = -3.72 + i * 0.35,
            z = i % 2 ? -2.08 : -2.25,
            glaze = i % 2 ? china : "#d96248";
          M.cyl(0.11, 0.145, 0.024, 8, china, x, 1.08, z);
          M.cyl(0.06, 0.103, 0.116, 8, glaze, x, 1.104, z);
          M.cyl(0.088, 0.088, 0.008, 8, "#844327", x, 1.22, z);
          M.cyl(0.053, 0.03, 0.007, 6, "#ffe5b2", x + 0.008, 1.228, z);
          M.beam([x + 0.08, 1.2, z], [x + 0.139, 1.185, z], 0.013, glaze);
          M.beam([x + 0.139, 1.185, z], [x + 0.068, 1.13, z], 0.013, glaze);
        }
        // Open-front pastry case. Brass uprights keep the two trays visible.
        M.box(1.49, 0.48, 0.045, "#334a45", -1.59, 1.08, -2.43);
        for (const x of [-2.31, -0.87]) M.box(0.038, 0.47, 0.037, brass, x, 1.08, -1.93);
        for (const y of [1.08, 1.315, 1.55]) M.box(1.52, 0.035, 0.58, y === 1.55 ? "#35634c" : china, -1.59, y, -2.17);
        M.pane(1.45, 0.025, "#ffdf98", -1.59, 1.55, -1.87, { glow: ALWAYS });
        for (let i = 0; i < 5; i++) {
          const x = -2.15 + i * 0.28;
          M.cyl(0.105, 0.065, 0.115, 7, i % 2 ? "#e69543" : "#ffc96b", x, 1.115, -2.09);
          M.floor(0.038, 0.1, "#fff0b3", x, 1.232, -2.09, { ry: 0.46 });
          M.box(0.205, 0.12, 0.235, i % 2 ? "#6e3827" : "#b86c41", x, 1.35, -2.12);
          M.pane(0.205, 0.025, china, x, 1.395, -1.998);
          M.box(0.21, 0.027, 0.24, i % 2 ? "#f397a7" : china, x, 1.47, -2.12);
          M.cyl(0.034, 0.017, 0.037, 5, "#c63249", x, 1.497, -2.12);
        }
        for (let s = 0; s < 3; s++) {
          const y = 1.61 + s * 0.42,
            colors = ["#bc4d34", "#efe6d0", "#2f6b4a", "#e8b03a"];
          M.box(5, 0.06, 0.3, wood, -3.2, y - 0.06, -3.42, { trim: 2 });
          for (let i = 0; i < 10; i++) {
            const x = -5.4 + i * 0.49,
              c = colors[(s + (i >> 1)) % 4],
              ht = 0.2 + hash2(i, s) * 0.07;
            if (s === 1) {
              M.box(0.27, ht, 0.17, c, x, y, -3.38, { tx: 0.86, tz: 0.86 });
              M.box(0.26, 0.046, 0.15, brass, x, y + ht, -3.38);
              M.pane(0.13, 0.078, china, x, y + 0.08, -3.29);
            } else {
              M.cyl(0.1, 0.1, ht, 6, s ? dark : "#a4582f", x, y, -3.38);
              M.cyl(0.11, 0.11, 0.043, 6, s ? brass : dark, x, y + ht, -3.38);
              M.pane(0.14, 0.11, c, x, y + 0.06, -3.288);
            }
          }
        }
        for (let i = 0; i < 4; i++) M.model(model("bar_stool"), -5 + i * 1.1, 0, -1.4);
        for (const [x, z] of [[-4.4, 1.7], [4.4, 1.9], [4.2, -1.6]]) {
          M.model(model("coffee_table"), x, 0, z, 1, 1);
          M.model(model("armchair"), x - 1.2, 0, z, Math.PI / 2, 0.9);
          M.model(model("armchair"), x + 1.2, 0, z, -Math.PI / 2, 0.9);
          M.model(model("laptop_open"), x, 0.5, z, 0.4);
        }
        M.model(model("plant_monstera"), 5.7, 0, -3);
        M.model(model("plant_monstera"), -5.8, 0, 2.9);
        M.model(model("bookshelf_low"), 2.8, 0, -3.3);
        M.model(model("floor_lamp"), 5.8, 0, 3);
        for (const x of [-4, 0, 4]) {
          M.beam([x, h, 0], [x, 2.96, 0], 0.012, "#2a2a30");
          M.cyl(0.2, 0.07, 0.16, 8, "#2f6b4a", x, 2.82, 0);
          M.blob(0.075, 0.06, 0.075, "#ffe9b0", x, 2.82, 0, { glow: ALWAYS, rough: 0 });
        }
      },
      far(M, h) {
        M.box(13, 2.8, 7.4, "#cf6a52", 0, h + 0.14, 0);
      },
    });
    for (const x of [-1, 3, 7]) W3D.lamp(x, 3.2, -8.4, 5, "#ffdca8", 1);
    for (const [x, z, w, d] of [[-0.2, -10.6, 5.4, 0.8], [-1.4, -6.7, 3.2, 0.9], [7.4, -6.5, 3.2, 0.9], [7.2, -10, 3.2, 0.9]])
      W3D.block(x, z, w, d, 0, 1, 2, false);
    for (const [x, z, r, h] of [
      [8.7, -11.4, 0.4, 1.2], [-2.8, -5.5, 0.4, 1.2], [8.8, -5.4, 0.16, 1.7], [-2, -9.8, 0.18, 0.75], [-0.9, -9.8, 0.18, 0.75],
      [0.2, -9.8, 0.18, 0.75], [1.3, -9.8, 0.18, 0.75],
    ])
      W3D.round(x, z, r, h);
    W3D.block(5.8, -11.7, 1.4, 0.4, 0, 1, 2.26, false);
    k("tree_oak", 11, 5, { s: 1.1 });
    k("tree_blossom", 23, -6, { s: 1.05 });
    k("tree_blossom", 23, 5, { s: 1 });
    k("tree_oak", 12, 12, { s: 0.9 });
    for (const [x, z] of [[21, -10], [21, 0], [21, 9]])
      k("planter", x, z, { ry: Math.PI / 2 });
    k("bench_city", 13, 3, { ry: Math.PI / 2 });
    k("bench_city", 13, -3.6, { ry: Math.PI / 2 });
    post(-37.6, 2.6, -0.6, [["Hills of Brazil", -100, 10, "hills"]]);
    post(38, -2.6, -0.6, [["Tokyo", 110, 4, "tokyo"]]);
    // traffic and people
    const lane = o => {
      const x = RX + o,
        z = RZ + o,
        r = 2.4 + o * 0.4,
        pts = [];
      for (const [cx, cz, a0] of [
        [x - r, z - r, 0], [-x + r, z - r, Math.PI / 2], [-x + r, -z + r, Math.PI], [x - r, -z + r, Math.PI * 1.5],
      ])
        for (let i = 0; i <= 5; i++) {
          const a = a0 + ((i / 5) * Math.PI) / 2;
          pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
        }
      return pts;
    };
    const out = lane(1.25),
      inn = lane(-1.25).reverse();
    for (const [m, f, v, p] of [
      ["taxi", 0, 4.2, out], ["car_sedan", 0.22, 4, out], ["bus", 0.45, 3.4, out], ["car_hatch", 0.74, 4.3, out],
      ["taxi", 0.1, 4.1, inn], ["car_hatch", 0.4, 4.4, inn], ["car_sedan", 0.7, 3.9, inn],
    ])
      CARS.push({ model: m, from: f, v, pts: p });
    const HI = [
      "Hey! Nice T-shirt.", "Is that a capybara?", "The café has good wifi.", "Ship it on Friday? Brave.", "Ciao, Leli!",
      "A star landed on that roof!", "See you tonight, Emma!",
    ];
    loopOf(box4(-27, -15.6, 27, 15.6), 6, HI);
    loopOf(box4(-35, -23.4, 35, 23.4), 6, HI);
    loopOf([[-8, -4], [-6, 3], [-12, 7], [-19, 4], [-19, -4], [-12, -7]], 3, HI);
    stand(31, 27.6, -1, ["Mind the crane!", "Lunch? Now you are talking."]);
    stand(4.6, -23.4, 0, ["The bus is late again.", "I would wait for coffee longer than for the bus."]);
    HOT.push(
      { x: 7.2, z: -8.3, r: 1.7, label: "Write code", props: ["desk"], yaw: 0.25, pose: addType },
      { x: -13, z: 4, r: 2.6, label: "Take a selfie", props: ["camera"], yaw: 0.1, pose: addSelfie, photo: "fountain" },
      { x: 14.4, z: -0.6, r: 2.8, label: "Read", props: ["book", "cards"], yaw: 0.15, pose: addRead },
    );
  },

  // ---------- 3. Tokyo: a neon street at night, a ramen bar, a corner shop, the train, a shrine ----------
  tokyo() {
    const k = (...a) => W3D.kit(...a),
      Y = 1,
      NEON = ["#ff4f9a", "#4fe3ff", "#ffd23f", "#8f6bff", "#5dff9f", "#ff7a3f"];
    const ZN = -0.6,
      ZS = 8.6; // the two sides of the street
    const T = (t, bg, fg, o = {}) => sign(t, { bg, fg, glow: 1, ...o }),
      V = (t, i, o = {}) => T(t, "#140f26", NEON[i % 6], { w: 72, h: 288, vertical: true, border: NEON[i % 6], ...o });
    const VERT = ["カラオケ", "居酒屋", "ゲーム", "喫茶店", "本屋", "アニメ", "寿司", "ホテル", "薬局", "レコード", "漫画", "酒場"].map((t, i) => V(t, i)),
      WIDE = [
        ["ラーメン", "#d8322f", "#fff3d6"], ["アニメショップ", "#ff4f9a", "#fff"], ["ゲームセンター", "#3b2fd0", "#8ff3ff"],
        ["たこ焼き", "#ff7a1f", "#fff"], ["古本", "#1f6b4a", "#fff3d6"], ["カフェ 夜", "#3a2418", "#ffd9a0"], ["レコード", "#111", "#ffd23f"],
        ["お茶", "#2f7a3f", "#eaffd0"],
      ].map(([t, b, f]) => T(t, b, f, { w: 288 }));
    // A miniature window display for each sign in WIDE. Only the pedestrian street has these.
    const shopWindow = (M, kind, side, x, z, accent) => {
      const ink = "#302138",
        cream = "#fff1ce";
      if (kind === 4 || kind === 1) {
        // used books and illustrated covers
        const covers = ["#ce5441", "#385580", "#ebaf52", "#187667", "#bf4770"];
        for (let j = -2; j <= 2; j++) {
          const u = x + j * 0.155,
            h = 0.24 + hash2(j, side) * 0.16;
          M.box(0.136, h, 0.11, covers[2 + side * j], u, 0.72, z);
          M.pane(0.105, 0.042, cream, u, 0.72 + h * 0.7, z + 0.059);
        }
      } else if (kind === 2 || kind === 6) {
        // arcade monitors and record sleeves
        M.box(0.68, 0.62, 0.08, ink, x, 0.72, z);
        if (kind === 2) {
          M.pane(0.54, 0.32, "#284c80", x, 0.91, z + 0.045);
          for (let j = -1; j <= 1; j++)
            M.pane(0.075, 0.075, accent, x + j * 0.13, 1.06 - Math.abs(j) * 0.06, z + 0.05, { glow: ALWAYS });
          M.pane(0.44, 0.04, cream, x, 0.79, z + 0.046);
        } else {
          M.blob(0.255, 0.255, 0.026, "#695172", x, 1.03, z + 0.05, { rough: 0 });
          M.blob(0.097, 0.097, 0.022, accent, x, 1.03, z + 0.066, { rough: 0 });
        }
      } else if (kind === 0 || kind === 3) {
        // lacquer bowls and takoyaki trays
        const bowl = kind === 0;
        M.cyl(0.18, 0.33, bowl ? 0.19 : 0.08, 10, "#b52f36", x, 0.72, z);
        if (bowl) {
          M.cyl(0.33, 0.33, 0.025, 10, cream, x, 0.91, z);
          for (const offset of [-0.035, 0.035]) M.beam([x + offset, 0.928, z], [x + offset + 0.2, 1.32, z], 0.014, ink);
        } else for (let j = -1; j <= 1; j++) M.blob(0.09, 0.09, 0.09, "#d27c39", x + j * 0.17, 0.87, z + 0.1);
      } else {
        // fluted cups at the coffee and tea counters
        for (const j of [-1, 1]) {
          M.cyl(0.09, 0.13, 0.22, 8, kind === 5 ? "#b96a37" : "#387664", x + j * 0.17, 0.72, z);
          M.cyl(0.14, 0.13, 0.035, 8, cream, x + j * 0.17, 0.94, z);
        }
      }
    };
    // narrow buildings: tiled walls, lit windows, balconies, pipes, signs that stick out over the street
    const jp = (x, z, ry, i, w, floors, d = 6) => {
      const pattern = facadePattern(x, z),
        colour = (i + pattern) % 6;
      const spacing = ISLAND_SEED ? [1.12, 1.38, 1.65][(pattern >> 6) % 3] : 1.3;
      const panels = ISLAND_SEED ? [3, 5, 7][(pattern >> 9) % 3] : 5;
      // Rotate each row of displays and signs together, leaving all playable interiors in place.
      const shop = (i + facadePattern(0, z)) % WIDE.length;
      const wall = ["#82828b", "#936e62", "#677c8a", "#b1a9a3", "#948979", "#565d72"][colour];
      const fh = 1.8,
        gf = 2.35,
        H = gf + floors * fh,
        c = NEON[colour],
        c2 = NEON[(colour + 2) % 6];
      SKYLINE.push([x, z, ry, Y, w, d, H, wall]);
      W3D.block(x, z, w, d, ry, 0.5, Y + H);
      townStack(x, z, ry, w, d, i, floors, Y);
      const [fx, fz] = turn(0, d / 2 + 1, ry);
      W3D.lamp(x + fx, Y + 1.7, z + fz, 5.5, "#ffc88a", 0.85);
      W3D.lamp(x + fx, Y + 4.2, z + fz, 5, c, 0.6);
      const win = (M, fine) => {
        for (const [a, span, dist] of [[0, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2], [Math.PI, w, d / 2]]) {
          const n = Math.max(1, Math.floor(span / spacing)),
            s = Math.sin(a),
            e = Math.cos(a);
          for (let f = 0; f < floors; f++)
            for (let j = 0; j < n; j++) {
              const u = (j - (n - 1) / 2) * (span / n),
                q = hash2(pattern + i * 31 + j + a * 5, f * 7);
              const glow = q > 0.5 && q < 0.53 ? BLINK(q * 33) : q < 0.62 ? NIGHT : 0;
              const tint = q < 0.3 ? "#ffdfac" : q < 0.45 ? "#ffbd89" : q < 0.55 ? "#b1dbef" : q < 0.62 ? "#eb9cb6" : "#354353";
              const y = gf + f * fh + 0.5,
                px = e * u + s * (dist + 0.022),
                pz = -s * u + e * (dist + 0.022);
              if (fine && !a) sash(M, px, y, pz, a, 0.84, 0.98, tint, "#575b60", q, glow);
              else {
                if (fine) M.pane(0.95, 1.09, "#383949", px - 0.012 * s, y - 0.055, pz - 0.012 * e, { ry: a });
                M.pane(0.84, 0.98, tint, px, y, pz, { ry: a, glow, trim: fine ? 5 : 0 });
              }
            }
        }
      };
      const foot = M => {
        // what shows of every house from behind and from the side: a door under a lamp, a lit window, a glowing roof line
        const B = -d / 2;
        M.box(w + 0.16, 0.08, d + 0.16, c, 0, H + 0.16, 0, { glow: NIGHT });
        M.box(w + 0.06, 0.3, d + 0.06, "#4a4668", 0, 0, 0);
        M.pane(0.9, 1.7, c2, w * 0.22, 0.12, B - 0.04, { ry: Math.PI, glow: NIGHT });
        M.box(1.2, 0.08, 0.5, "#8a849c", w * 0.22, 1.92, B - 0.25);
        M.box(0.3, 0.12, 0.12, "#fff0c8", w * 0.22, 1.78, B - 0.1, { glow: ALWAYS });
        M.pane(1.3, 0.8, "#ffcf8a", -w * 0.2, 0.9, B - 0.04, { ry: Math.PI, glow: NIGHT });
        M.box(1.44, 0.08, 0.16, "#c9c4d6", -w * 0.2, 0.82, B - 0.06);
        for (const s of [-1, 1]) {
          M.pane(1.2, 0.8, s > 0 ? "#ffcf8a" : "#a8e0ff", s * (w / 2 + 0.04), 0.9, -0.4, { ry: (s * Math.PI) / 2, glow: NIGHT });
          M.box(0.1, H - 0.4, 0.1, "#a09ab8", s * (w / 2 + 0.05), 0.1, d * 0.34);
        }
      };
      {
        const [bx, bz] = turn(w * 0.22, -d / 2 - 1, ry);
        W3D.lamp(x + bx, Y + 1.8, z + bz, 6, "#ffd09a", 0.95);
        for (const s of [-1, 1]) {
          const [ex, ez] = turn(s * (w / 2 + 0.8), -0.4, ry);
          W3D.lamp(x + ex, Y + 1.6, z + ez, 4, s > 0 ? "#ffcf8a" : c, 0.6);
        }
      }
      put(
        x,
        z,
        ry,
        M => {
          M.box(w, H, d, wall, 0, 0, 0, { shade: 0.77, trim: colour === 1 || colour === 4 ? 1 : 3 });
          M.box(w + 0.12, 0.24, d + 0.12, "#8a849c", 0, H - 0.04, 0);
          win(M, true);
          foot(M);
          const F = d / 2;
          for (let f = 0; f < floors; f++) {
            const level = gf + f * fh;
            M.box(w + 0.06, 0.1, 0.1, "#8a849c", 0, level, F, { shade: 1 });
            if ((f + i) % 2) {
              const metal = "#c3c4c4";
              M.box(w * 0.86, 0.08, 0.7, "#8a849c", 0, level + 0.08, F + 0.35, { trim: 3 });
              for (let q = 0; q <= 8; q++) M.box(0.03, 0.55, 0.03, metal, (q / 8 - 0.5) * w * 0.84, level + 0.14, F + 0.67);
              M.box(w * 0.86, 0.05, 0.05, metal, 0, level + 0.67, F + 0.67);
              for (const side of [-1, 1]) M.box(0.041, 0.05, 0.66, metal, side * w * 0.42, level + 0.67, F + 0.34);
              if (f % 2) {
                M.box(1.72, 0.032, 0.032, metal, 0, level + 1.12, F + 0.6);
                for (const side of [-1, 1]) M.box(0.03, 0.44, 0.03, metal, side * 0.84, level + 0.69, F + 0.6);
                for (let q = 0; q < 3; q++)
                  M.pane(0.3, 0.42, ["#dc8890", "#f0e8dc", "#87a9ba"][q], -0.6 + q * 0.5, level + 0.7, F + 0.6);
              }
            }
          }
          M.box(w - 0.3, 0.07, 0.5, c, 0, 2.55, F + 0.27, { shade: 1 });
          for (let f = 1; f < floors; f++)
            if (!((f + i) % 2)) {
              const u = (f % 4 < 2 ? 1 : -1) * w * 0.24,
                q = gf + f * fh;
              M.box(1, 0.5, 0.56, "#aaaec2", u, q - 0.34, F + 0.33, { shade: 0.8 });
              M.box(1.04, 0.05, 0.6, "#c9ccda", u, q + 0.12, F + 0.33, { shade: 1 });
              M.pane(0.44, 0.36, "#4a4d60", u - 0.18, q - 0.27, F + 0.62);
              // Louvered condenser face and a drain elbow into the wall.
              for (let n = -2; n <= 2; n++) M.pane(0.44, 0.022, "#9299a1", u - 0.18, q - 0.1 + n * 0.07, F + 0.632);
              M.beam([u + 0.524, q, F + 0.37], [u + 0.524, q - 0.53, F + 0.105], 0.023, "#c3bcae");
              for (let e = 0; e < 3; e++) M.pane(0.24, 0.05, "#6a6d82", u + 0.28, q - 0.22 + e * 0.1, F + 0.62);
              for (const e of [-0.4, 0.4]) M.beam([u + e, q - 0.36, F + 0.6], [u + e, q - 0.7, F + 0.04], 0.025, "#6a6680");
            }
          M.beam([w / 2 - 0.12, 0, F + 0.06], [w / 2 - 0.12, H, F + 0.06], 0.04, "#7a7488");
          // Clamp the rainwater pipe to the facade at floor slabs.
          for (let f = 0; f < floors; f++) M.box(0.116, 0.053, 0.14, "#454450", w / 2 - 0.12, gf + f * fh, F + 0.048);
          // the shop
          const pw = (w - 0.5) / 3,
            front = z === ZN - 3 || z === ZS + 3;
          M.box(w - 0.3, 2, 0.1, "#312421", 0, 0.06, F, { trim: 2 });
          M.box(w - 0.32, 0.135, 0.32, "#918686", 0, 0, F + 0.118, { trim: 3 });
          for (const s of [-1, 1]) {
            M.box(0.105, 1.84, 0.19, "#523329", (s * pw) / 2, 0.14, F + 0.072, { trim: 2 });
            M.box(0.115, 1.84, 0.22, "#623d2e", s * (w / 2 - 0.22), 0.14, F + 0.087, { trim: 2 });
            M.box(0.07, 0.34, 0.27, "#4e4850", -w / 2 + 0.3, s < 0 ? 2.91 : 4.81, F + 0.133);
          }
          for (const side of [-1, 0, 1]) {
            const u = side * pw;
            M.pane(pw - 0.1, 1.45, side ? "#e3965f" : "#ffe1aa", u, 0.22, F + 0.06, { glow: NIGHT });
            if (front && side) {
              M.box(pw - 0.08, 0.46, 0.17, "#573329", u, 0.2, F + 0.095, { trim: 2 });
              M.box(pw - 0.03, 0.06, 0.39, "#ad7048", u, 0.66, F + 0.21, { trim: 2 });
              shopWindow(M, shop, side, u, F + 0.24, c);
              M.pane(pw - 0.1, 0.045, "#ffe2a5", u, 1.43, F + 0.08, { glow: NIGHT });
            } else {
              M.box(0.05, 1.5, 0.06, "#4a2f1f", u, 0.2, F + 0.07, { shade: 1 });
              M.box(pw - 0.1, 0.05, 0.06, "#4a2f1f", u, 0.95, F + 0.07, { shade: 1 });
              if (front) for (const s of [-1, 1]) M.box(0.038, 0.3, 0.065, "#9a602e", s * 0.085, 0.77, F + 0.12);
            }
          }
          // Split cloth curtains with a sewn hem and a rail supporting both lanterns.
          if (front) {
            M.box(w - 0.28, 0.06, 0.46, "#462736", 0, 1.94, F + 0.24, { trim: 2 });
            for (const s of [-1, 1]) M.box(0.024, 0.08, 0.024, "#352032", s * (w / 2 - 0.35), 1.88, F + 0.4);
          }
          for (let q = 0; q < panels; q++) {
            const width = (w - 0.7) / panels,
              u = (q - (panels - 1) / 2) * width;
            M.pane(width - 0.04, 0.42, q % 2 ? "#fff6e4" : c, u, 1.56, F + 0.16);
            if (front) M.pane(width - 0.04, 0.035, q % 2 ? c : "#fff6e4", u, 1.6, F + 0.17);
          }
          M.sign(WIDE[shop], w - 0.4, 0.5, 0, 2.02, F + 0.2);
          M.box(w - 0.3, 0.56, 0.14, "#1a1528", 0, 1.99, F + 0.1, { shade: 1 });
          M.box(0.14, 2.6, 0.62, "#1a1528", -w / 2 + 0.3, 2.75, F + 0.5, { shade: 1 });
          for (const s of [-1, 1])
            M.sign(VERT[i % 12], 0.58, 2.5, -w / 2 + 0.3 + s * 0.08, 2.8, F + 0.5, { ry: (s * Math.PI) / 2 });
          M.halo(-w / 2 + 0.3, 4, F + 0.6, 1.9, c, 0.5);
          M.halo(0, 0.06, F + 1.4, 2.4, c, 0.3, true);
          M.halo(0.4, 0.06, F + 2.3, 1.5, c2, 0.22, true);
          for (const s of [-1, 1]) {
            M.model(model("paper_lantern"), s * (w / 2 - 0.35), 1.35, F + 0.4, 0, 0.9);
            M.halo(s * (w / 2 - 0.35), 1.6, F + 0.45, 0.7, "#ff9a5a", 0.5);
          }
          if (i % 3 === 0) {
            M.box(w * 0.7, 1.3, 0.16, "#1a1528", 0, H + 0.3, F - 0.4);
            M.sign(WIDE[(i + 3) % 8], w * 0.66, 1.1, 0, H + 0.4, F - 0.3);
          }
          M.model(model(i % 2 ? "rooftop_tank" : "antenna"), w * 0.2, H + 0.16, -d * 0.2, i, 0.8);
        },
        M => {
          M.box(w, H, d, wall, 0, 0, 0, { shade: 0.75 });
          win(M, false);
          foot(M);
          M.pane(w - 0.4, 1.8, "#ffd58a", 0, 0.2, d / 2 + 0.04, { glow: NIGHT });
          for (const s of [-1, 1])
            M.sign(VERT[i % 12], 0.58, 2.5, -w / 2 + 0.3 + s * 0.08, 2.8, d / 2 + 0.5, { ry: (s * Math.PI) / 2 });
        },
        Y,
      );
    };
    const wN = [4.2, 5, 4.4, 4.8],
      NX = [82.6, 87.4, 92.3, 109.8, 125.6, 130.6, 135.4, 140.4];
    NX.forEach((x, i) => jp(x, ZN - 3, 0, i, wN[i % 4], 2 + ((i * 7) % 4)));
    [82.4, 87.2, 92.1, 97, 109.6, 114.2, 125.8, 130.7, 135.6, 140.6].forEach((x, i) =>
      jp(x, ZS + 3, Math.PI, i + 5, wN[(i + 1) % 4], 2 + ((i * 5 + 1) % 4)),
    );
    [
      [84, -10.4, 6], [93, -11, 7], [108.6, -10.6, 5], [127, -10.8, 7], [137, -10.6, 6], [88, 20, 7], [98.6, 19.6, 6],
      [111, 20, 8], [128, 19.8, 6], [138, 20, 7],
    ].forEach(([x, z, f], i) => jp(x, z, z < 0 ? 0 : Math.PI, i + 3, 6, f, 5));
    // the ramen bar: walk in
    const tickets = ["醤油", "味噌", "塩", "玉子", "海苔", "餃子"].map(t =>
      sign(t, { vertical: true, w: 40, h: 72, bg: "#fff0ca", fg: "#43241d" }),
    );
    hall(100.6, ZN - 3.2, 0, {
      w: 8.6,
      d: 6.6,
      h: 2.9,
      wall: "#4a2f1f",
      inside: "#8a5a34",
      floor: "#5a3a26",
      ceiling: "#3a2418",
      name: "Ramen bar",
      up: 3.34,
      open: [
        { side: 0, at: 1.2, w: 1.9, h: 2.2 },
        { side: 0, at: -2, w: 3.2, h: 1.2, sill: 0.9 },
      ],
      near(M, h) {
        M.box(8.6, 3.2, 6.6, "#6b4a3a", 0, h + 0.14, 0, { trim: 2 });
        M.box(8.85, 0.16, 6.86, "#3f3330", 0, h + 3.18, 0, { trim: 2 });
        for (let i = 0; i < 5; i++) {
          const x = -3.2 + i * 1.6;
          sash(M, x, h + 1.08, 3.322, 0, 0.95, 1.2, i % 2 ? "#ffdf9a" : "#ffb87a", "#3d291d", 0.7, NIGHT);
          for (const side of [-1, 1]) M.pane(0.025, 1.2, "#3d291d", x + side * 0.24, h + 1.08, 3.424);
          M.box(0.085, 0.14, 0.41, "#543322", x, h + 2.67, 3.47, { trim: 2 });
        }
        M.box(8.8, 0.093, 0.57, "#342b29", 0, h + 2.81, 3.536, { trim: 4 });
        M.box(4.57, 0.92, 0.12, "#35241d", 0, h + 0.039, 3.36, { trim: 2 });
        M.sign(RAMEN, 4.4, 0.8, 0, h + 0.1, 3.44);
        M.halo(0, h + 0.4, 3.7, 3, "#ff5a3f", 0.5);
        M.halo(1.2, 0.06, 4.6, 3, "#ffb06a", 0.4, true);
        for (let i = 0; i < 4; i++) M.pane(0.44, 0.5, i % 2 ? "#d8322f" : "#fff3d6", 0.52 + i * 0.46, 1.72, 3.36);
        for (const x of [-3.7, 2.8]) {
          M.model(model("paper_lantern"), x, 1.5, 3.65, 0, 1.2);
          M.halo(x, 1.8, 3.7, 1, "#ff7a4a", 0.6);
        }
        M.box(6.4, 0.95, 0.6, "#6b3f22", -0.9, 0, -0.7, { trim: 2 });
        M.box(6.6, 0.07, 0.85, "#c99a5f", -0.9, 0.95, -0.6, { trim: 2 });
        for (let i = 0; i < 6; i++) M.model(model("bar_stool"), -3.6 + i * 1.05, 0, 0.3, 0, 0.95);
        const lacquer = "#b72c28",
          cream = "#fff0cb",
          ink = "#302135";
        M.box(3.48, 0.09, 0.4, "#41261e", -2, 0.85, 3.19);
        for (const x of [-3.58, -2.8, -2, -1.2, -0.42]) M.box(0.046, 1.2, 0.09, "#41261e", x, 0.9, 3.19);
        M.box(6.35, 0.07, 0.06, lacquer, -0.9, 0.81, -0.39);
        for (let i = 0; i < 4; i++) {
          const x = -3.3 + i * 1.6,
            c = i % 2 ? lacquer : ink;
          M.floor(0.99, 0.63, i % 2 ? ink : lacquer, x, 1.026, -0.59);
          M.cyl(0.1, 0.23, 0.155, 10, c, x, 1.028, -0.57);
          M.cyl(0.232, 0.24, 0.029, 10, cream, x, 1.183, -0.57);
          M.cyl(0.21, 0.21, 0.012, 10, i % 2 ? "#bb6726" : "#e8ae4b", x, 1.212, -0.57);
          M.cyl(0.074, 0.068, 0.026, 7, cream, x + 0.081, 1.224, -0.523);
          M.cyl(0.039, 0.032, 0.014, 6, "#ff9329", x + 0.081, 1.25, -0.523);
          M.box(0.14, 0.135, 0.023, "#244536", x - 0.056, 1.2, -0.72, { ry: 0.27 });
          for (let q = 0; q < 3; q++) M.floor(0.04, 0.045, "#75ad39", x - 0.115 + q * 0.033, 1.229, -0.6 + q * 0.055, { ry: q });
          M.box(0.11, 0.025, 0.04, cream, x + 0.29, 1.029, -0.47);
          for (const u of [0.26, 0.31]) M.beam([x + u, 1.062, -0.35], [x + u + 0.06, 1.062, -0.78], 0.009, "#d7a767");
          M.cyl(0.057, 0.071, 0.14, 6, cream, x - 0.32, 1.03, -0.755);
          M.cyl(0.06, 0.06, 0.01, 6, "#9a922a", x - 0.32, 1.17, -0.755);
        }
        M.box(7.6, 0.9, 0.6, "#8a8f98", 0, 0, -2.8);
        M.box(7.55, 0.86, 0.04, "#b2b9ae", 0, 0.9, -3.065, { trim: 1 });
        for (let i = 0; i < 3; i++) {
          const x = -2.4 + i * 1.5;
          M.cyl(0.32, 0.32, 0.07, 10, ink, x, 0.9, -2.73);
          M.cyl(0.315, 0.315, 0.42, 10, "#c9ccd2", x, 0.97, -2.73);
          M.cyl(0.34, 0.25, 0.066, 10, "#eff1f4", x, 1.39, -2.73);
          M.box(0.17, 0.057, 0.063, ink, x, 1.456, -2.73);
          for (const e of [-1, 1]) M.box(0.16, 0.064, 0.12, ink, x + e * 0.37, 1.29, -2.73);
          M.halo(x, 1.7, -2.7, 0.8, "#fff0d8", 0.25);
        }
        M.box(4.35, 0.085, 0.12, "#49281b", -1.46, 2.61, -3.03);
        tickets.forEach((ticket, i) => {
          const x = -3.21 + i * 0.7;
          M.box(0.42, 0.73, 0.064, lacquer, x, 1.9, -3.01);
          M.sign(ticket, 0.365, 0.655, x, 1.94, -2.97);
        });
        for (const x of [-2.6, 0, 2.6]) {
          M.model(model("paper_lantern"), x, 1.95, 0.6, 0, 1);
          M.halo(x, 2.2, 0.6, 1.4, "#ffb06a", 0.45);
        }
      },
      far(M, h) {
        M.box(8.6, 3.2, 6.6, "#6b4a3a", 0, h + 0.14, 0);
        M.sign(RAMEN, 4.4, 0.8, 0, h + 0.1, 3.44);
      },
    });
    W3D.block(99.7, ZN - 3.8, 6.6, 0.9, 0, Y, Y + 1, false);
    W3D.block(100.6, ZN - 6, 7.6, 0.8, 0, Y, Y + 1, false);
    W3D.lamp(100.6, Y + 2.2, ZN - 3, 6.5, "#ffb06a", 1.15);
    // the corner shop: walk in
    hall(103, ZS + 3.2, Math.PI, {
      w: 7.4,
      d: 6.4,
      h: 2.9,
      wall: "#dfe6ea",
      inside: "#b9c6cf",
      floor: "#aeb6bd",
      plank: "#98a1a9",
      ceiling: "#ffffff",
      name: "Corner shop",
      glow: 0,
      up: 2.14,
      open: [
        { side: 0, at: 0, w: 1.9, h: 2.2 },
        { side: 0, at: -2.4, w: 2.3, h: 1.6, sill: 0.5 },
        { side: 0, at: 2.4, w: 2.3, h: 1.6, sill: 0.5 },
      ],
      near(M, h) {
        M.box(7.4, 2, 6.4, "#8a93a8", 0, h + 0.14, 0, { trim: 3 });
        M.box(7.54, 0.1, 6.54, "#b2b6c0", 0, h + 2.04, 0);
        for (const x of [-2.35, 0, 2.35]) sash(M, x, h + 0.655, 3.22, 0, 1.62, 0.91, "#6b8196", "#bcc4c7", hash2(75, x * 10));
        M.box(7.5, 0.75, 0.2, "#ffffff", 0, h - 0.55, 3.3, { glow: NIGHT });
        M.sign(KONBINI, 6.8, 0.62, 0, h - 0.5, 3.42);
        M.halo(0, 0.06, 4.4, 4, "#d8f0ff", 0.45, true);
        for (const x of [-2, 0, 2]) M.box(1.4, 0.05, 0.2, "#ffffff", x, h - 0.07, 0, { glow: ALWAYS });
        const packs = ["#ef5971", "#ffbf3b", "#5398ed", "#58b87e", "#fe8b38", "#9b73cb"],
          blue = "#2164af",
          white = "#fffdf4",
          dark = "#23314e";
        for (const x of [-2.4, 2.4]) {
          M.box(2.3, 0.06, 0.22, blue, x, 0.83, 3.1);
          M.box(2.3, 0.05, 0.22, "#6fd06a", x, 0.9, 3.1);
          M.box(0.045, 1.6, 0.12, white, x, 0.5, 3.1);
        }
        for (const [x, z, w] of [[-1.7, -0.6, 2.4], [1.7, -0.6, 2.4], [0, -2.87, 6.8]]) {
          const chilled = z < -2,
            rows = chilled ? 4 : 3,
            count = chilled ? 24 : 9;
          M.box(w, 0.15, 0.46, dark, x, 0, z);
          M.box(w, rows * 0.42, 0.04, chilled ? "#245073" : "#d8e5f0", x, 0.15, z - 0.21);
          for (const e of [-1, 1]) M.box(0.05, rows * 0.42, 0.46, "#d8e5f0", x + e * (w / 2 - 0.025), 0.15, z);
          if (chilled) {
            M.box(w, 0.22, 0.48, blue, x, 1.83, z);
            M.box(w, 0.016, 0.43, "#ebfbff", x, 1.814, z, { glow: ALWAYS });
            for (const u of [-1.65, 0, 1.65]) M.box(0.04, 1.63, 0.04, white, u, 0.15, z + 0.22);
          }
          for (let row = 0; row < rows; row++) {
            const y = 0.2 + row * 0.42;
            M.box(w, 0.05, 0.46, "#c9d2d8", x, y - 0.05, z);
            M.pane(w - 0.08, 0.04, blue, x, y - 0.048, z + 0.235);
            for (let i = 0; i < count; i++) {
              const u = x + ((i + 0.5) / count - 0.5) * (w - 0.12),
                key = Math.floor(i / 3) + row + (x > 0 ? 2 : 0);
              const color = packs[key % packs.length],
                ht = 0.205 + hash2(key, row) * 0.065;
              if (chilled && row % 2) {
                M.cyl(0.091, 0.091, ht, 6, color, u, y, z + 0.045, { cap: false });
                M.cyl(0.091, 0.044, 0.044, 6, white, u, y + ht, z + 0.045, { cap: false });
                M.cyl(0.046, 0.046, 0.037, 6, dark, u, y + ht + 0.044, z + 0.045);
                M.pane(0.126, 0.062, white, u, y + 0.09, z + 0.129);
              } else {
                M.box(0.203, ht, 0.275, color, u, y, z, { tx: chilled ? 1 : 0.83 });
                M.pane(0.144, 0.067, white, u, y + 0.1, z + 0.142);
                M.pane(0.078, 0.023, dark, u, y + 0.122, z + 0.146);
                M.pane(0.16, 0.022, "#ffe293", u, y + ht - 0.035, z + 0.142);
              }
              if (i % 3 === 1) M.pane(0.235, 0.066, "#ffe391", u, y - 0.057, z + 0.24);
            }
          }
        }
        // Till, customer-facing display and payment pad.
        M.box(0.62, 0.95, 2, blue, 2.72, 0, 1.6);
        M.box(0.7, 0.06, 2.1, white, 2.72, 0.95, 1.6);
        M.box(0.4, 0.11, 0.56, dark, 2.81, 1.01, 1.3);
        M.box(0.1, 0.27, 0.48, dark, 2.82, 1.12, 1.3);
        M.pane(0.416, 0.2, "#59dae6", 2.76, 1.155, 1.3, { ry: -Math.PI / 2, glow: NIGHT });
        M.box(0.29, 0.078, 0.21, dark, 2.58, 1.01, 1.78);
        M.floor(0.16, 0.14, "#74d990", 2.61, 1.095, 1.78);
      },
      far(M, h) {
        M.box(7.4, 2, 6.4, "#8a93a8", 0, h + 0.14, 0);
        M.box(7.5, 0.75, 0.2, "#ffffff", 0, h - 0.55, 3.3, { glow: NIGHT });
      },
    });
    for (const x of [101.3, 104.7]) W3D.block(x, ZS + 3.8, 2.4, 0.5, 0, Y, Y + 1.5, false);
    W3D.block(103, ZS + 6.1, 6.8, 0.5, 0, Y, Y + 2, false);
    W3D.block(100.28, ZS + 1.6, 0.7, 2.1, 0, Y, Y + 1.1, false);
    W3D.lamp(103, Y + 2.5, ZS + 2.6, 7, "#e4f4ff", 0.5);
    // street things
    for (const [n, x, z, ry, s] of [
      ["vending_machine", 85, ZN + 0.5, 0], ["vending_machine", 106.4, ZN + 0.4, 0], ["vending_machine", 107.5, ZN + 0.4, 0],
      ["vending_machine", 94.6, ZS - 0.5, Math.PI], ["vending_machine", 128.3, ZS - 0.5, Math.PI],
      ["jp_postbox", 98.4, ZS - 0.5, Math.PI], ["bicycle", 89.6, ZN + 0.6, 0.2], ["bicycle", 111.8, ZS - 0.7, 0.1],
      ["bicycle", 133, ZN + 0.6, -0.1], ["scooter", 137.6, ZS - 0.8, 0.2], ["crate_stack", 127.8, ZN + 0.6, 0.4],
      ["crate", 84.7, ZS - 0.6, 0.3], ["trash_bin", 108.6, ZN + 0.5, 0], ["cone", 113, ZN + 0.7, 0],
      ["yatai", 117.4, 17, Math.PI / 2], ["yatai", 122.8, 13.6, -Math.PI / 2], ["yatai", 117.4, 11.4, Math.PI / 2],
      ["bench_city", 122.4, 18, -Math.PI / 2],
    ])
      n === "vending_machine" ? townVending(x, z, ry) : k(n, x, z, { ry, s });
    for (const [x, z, c] of [
      [85, ZN + 1, "#a8e8ff"], [107, ZN + 1, "#a8e8ff"], [94.6, ZS - 1, "#ffd0e8"], [128.3, ZS - 1, "#a8e8ff"],
      [118.2, 17, "#ffb06a"], [122, 13.6, "#ffb06a"], [118.2, 11.4, "#ffb06a"],
    ]) {
      W3D.lamp(x, Y + 1.3, z, 4, c, 0.9);
      put(x, z, 0, M => {
        M.halo(0, 1.2, 0, 1.5, c, 0.4);
        M.halo(0, 0.06, 0.3, 2, c, 0.32, true);
      });
    }
    for (let x = 80; x <= 144; x += 12.8) {
      const z = ZS - 0.35;
      k("utility_pole", x, z, { ry: Math.PI / 2 });
      for (const [dz, h] of [[-0.5, 6], [0.5, 6], [0, 5.4]])
        if (x < 140) put(x, z, 0, M => M.wire([0, h, dz], [12.8, h, dz], 0.4, "#14121c", 0.014));
      put(x, z, 0, M => M.wire([0, 5.2, 0], [4, 4.6, ZN - z], 0.5, "#14121c", 0.012));
    }
    for (let x = 81; x < 146; x += 7.4)
      if (Math.abs(x - 118) > 3) {
        string([x, Y + 4.1, ZN + 0.1], [x + 1.4, Y + 4.1, ZS - 0.1], 0.45, 9, ["#ff8a5a", "#ffd07a", "#ff6f8f"]);
        W3D.lamp(x + 0.7, Y + 3.4, 4, 5, "#ff9a7a", 0.55);
        put(
          x + 0.7,
          4,
          0,
          M => {
            M.halo(0, 0.06, 0, 2.6, pickNeon(x), 0.24, true);
            M.halo(0, 3, 0, 2.2, "#ff9a6a", 0.22);
          },
          null,
          Y,
        );
      }
    put(
      118,
      4,
      0,
      M => {
        for (let i = -3; i <= 3; i++) {
          for (const s of [-1, 1]) {
            M.floor(0.42, 2, "#d8d4e4", s * 3.9, 0.035, i * 0.95, { ry: Math.PI / 2 });
            M.floor(0.42, 2, "#d8d4e4", i * 0.7, 0.035, s * 5.6);
          }
          for (const s of [-1, 1]) if (i) M.floor(0.42, 1.7, "#d8d4e4", i * 0.72, 0.036, s * i * 0.92, { ry: s * -0.9 });
        }
      },
      null,
      Y,
    );
    for (let x = 78; x < 148; x += 3)
      if (Math.abs(x - 118) > 6) put(x, 4, 0, M => M.floor(1.5, 0.1, "#b8b2c8", 0, 0.035, 0), null, Y);
    // the train on its viaduct
    for (let x = 72; x < 168; x += 8) {
      put(
        x + 4,
        -19.6,
        0,
        M => {
          M.box(8.02, 0.5, 4.2, "#7a7690", 0, 4.4, 0);
          for (const s of [-1, 1]) {
            M.box(8.02, 0.6, 0.14, "#9a96b0", 0, 4.9, s * 2);
          }
          M.box(1, 4.4, 1, "#6a6680", 0, 0, 0, { tx: 1.5, tz: 2 });
          for (const s of [-0.6, 0.6]) M.beam([-4, 4.95, s], [4, 4.95, s], 0.04, "#c9c4d6");
          M.box(0.1, 2.2, 0.1, "#4a4660", 0, 4.9, -1.9);
          M.beam([0, 7, -1.9], [0, 7, 0.2], 0.04, "#4a4660");
        },
        M => {
          M.box(8.02, 0.5, 4.2, "#7a7690", 0, 4.4, 0);
          M.box(8.02, 0.6, 0.14, "#9a96b0", 0, 4.9, 2);
          M.box(1, 4.4, 1, "#6a6680", 0, 0, 0);
        },
        1,
      );
      W3D.block(x + 4, -19.6, 1.1, 1.1, 0, 0, 5.9);
      W3D.plat(x + 4, -19.6, 8, 4.2, 0, 5.9);
      for (const s of [-1, 1]) W3D.block(x + 4, -19.6 + s * 2, 8, 0.16, 0, 5.4, 6.5, false);
    }
    // the shrine at the end of the street
    const sx = 154,
      sz = 4;
    k("torii", 146.5, sz, { ry: Math.PI / 2, s: 1.5 });
    for (const s of [-1, 1]) {
      W3D.round(146.5, sz + s * 1.75, 0.2, 4);
      W3D.lamp(147.6, 2.4, sz + s * 2.9, 5, "#ffcf8a", 0.9);
    }
    for (let i = 0; i < 10; i++) {
      const top = Y + 0.2 * (i + 1);
      put(148.2 + i * 0.42, sz, 0, M => M.box(0.44, 0.2 * (i + 1), 4.6, "#8a8698", 0, 0, 0), null, Y);
      W3D.plat(148.2 + i * 0.42, sz, 0.44, 4.6, 0, top);
      W3D.block(148.2 + i * 0.42, sz, 0.42, 4.6, 0, 0, top, false);
    }
    const cy = Y + 2;
    W3D.plat(sx + 5, sz, 14, 15, 0, cy);
    W3D.block(sx + 5, sz, 14, 15, 0, 0, cy);
    put(
      sx + 5,
      sz,
      0,
      M => {
        M.box(14, 2, 15, "#6f6b7e", 0, 0, 0);
        M.box(14.2, 0.16, 15.2, "#9a96a8", 0, 1.86, 0);
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 7; j++) if ((i + j) % 2) M.floor(2.2, 2, "#8a8698", -5.6 + i * 2.25, 2.03, -6.2 + j * 2.05);
      },
      M => M.box(14, 2, 15, "#6f6b7e", 0, 0, 0),
      Y,
    );
    W3D.block(sx + 8, sz, 4.4, 6, 0, cy, cy + 5);
    const shrine = M => {
      const R = "#c8322f",
        D = "#2f3f4a";
      M.box(4.6, 0.4, 6.4, "#8a8698", 0, 0, 0);
      M.box(3.6, 2.1, 5, "#cdb491", 0.2, 0.4, 0);
      for (const z of [-2.7, -0.95, 0.95, 2.7]) M.cyl(0.13, 0.13, 2.3, 8, R, -2, 0.4, z);
      M.box(4.4, 0.22, 6, R, 0, 2.6, 0);
      M.roof(8, 1.7, 6.4, D, 0, 2.8, 0, { ry: Math.PI / 2, ridge: 0.62, under: "#7a2f2a" });
      M.box(0.3, 0.24, 5, "#e8c25a", 0, 4.4, 0);
      M.box(0.24, 0.8, 0.24, "#e8c25a", 0, 4.4, 2.4);
      M.box(0.24, 0.8, 0.24, "#e8c25a", 0, 4.4, -2.4);
      M.pane(1.6, 1.8, "#7a4a22", -1.62, 0.45, 0, { ry: -Math.PI / 2 });
      M.box(0.3, 0.7, 0.5, "#e8b04a", -1.72, 0.5, 0, { glow: NIGHT });
      M.blob(0.2, 0.24, 0.2, "#ffd98a", -1.8, 1.45, 0, { glow: NIGHT, rough: 0.05 });
      for (const z of [-0.55, 0.55]) M.box(0.06, 1.8, 0.5, "#c8322f", -1.68, 0.45, z);
      for (const z of [-1.7, 1.7]) {
        M.pane(1.1, 1.3, "#e8a850", -1.62, 0.7, z, { ry: -Math.PI / 2, glow: NIGHT });
        for (let q = -2; q < 3; q++) {
          M.box(0.05, 1.3, 0.04, "#6b3f22", -1.64, 0.7, z + q * 0.26);
          M.box(0.05, 0.04, 1.1, "#6b3f22", -1.64, 0.96 + (q + 2) * 0.22, z);
        }
      }
      M.wire([-2.1, 2.5, -2.7], [-2.1, 2.5, 2.7], 0.25, "#e8d9a8", 0.06);
      M.halo(-2.6, 1.5, 0, 2.6, "#ff9a4a", 0.25);
      M.box(1, 0.6, 0.6, "#6b3f22", -2.9, 0, 0, { ry: Math.PI / 2 });
    };
    put(sx + 8, sz, 0, shrine, shrine, cy);
    W3D.lamp(sx + 5, cy + 1.6, sz, 8, "#ffc07a", 0.5);
    for (const s of [-1, 1])
      for (const x of [153.6, 157]) {
        k("stone_lantern", x, sz + s * 3.1, { y: cy });
        W3D.lamp(x, cy + 0.4, sz + s * 3.1, 3.4, "#ffc070", 0.35);
        put(x, sz + s * 3.1, 0, M => M.halo(0, 1, 0, 1, "#ffb060", 0.3), null, cy);
      }
    for (const [x, z, s] of [[154, 10.4, 1.1], [154, -2.6, 1.1], [163.6, 9.4, 1], [163, -1.8, 1]])
      k("tree_blossom", x, z, { y: cy, s, ry: x });
    for (const [x, z, s] of [[146.6, 11, 1.2], [146.4, -3.4, 1.2], [118, 23, 1.2], [79.6, -4, 1], [79.4, 12, 1]])
      k("tree_blossom", x, z, { s, ry: z });
    for (const [x, z] of [[147.2, 15.4], [150.6, 19.6], [144.6, 27.2], [136.4, 26.2], [128.4, 30]]) {
      k("stone_lantern", x, z);
      W3D.lamp(x, Y + 0.9, z, 4.6, "#ffb468", 0.75);
      put(x, z, 0, M => M.halo(0, 1, 0, 1, "#ffb060", 0.35), null, Y);
    }
    for (const [x, z, s] of [[153, 21.6, 1.2], [143.4, 22.4, 1.1], [149.4, 28.6, 1.15], [134, 31.4, 1.1]])
      k("tree_blossom", x, z, { s, ry: z });
    k("bench_city", 151.2, 24, { ry: -1.9 });
    KEEP.push([151, 24, 1.6], [147, -11, 4.6]);
    // the gate where day turns into night
    {
      const g = T("東京 TOKYO", "#1a1238", "#ff8fc8", { w: 448, h: 88, border: "#4fe3ff" }),
        gx = 77.6;
      for (const s of [-1, 1]) W3D.block(gx, 4 + s * 4.3, 0.5, 0.5, 0, 0, 7);
      for (const s of [-1, 1]) W3D.lamp(gx + 1, Y + 3, 4 + s * 3, 6, "#ff9ad0", 0.8);
      put(
        gx,
        4,
        -Math.PI / 2,
        M => {
          for (const s of [-1, 1]) {
            M.box(0.5, 5.6, 0.5, "#5a4a8a", s * 4.3, 0, 0);
            M.box(0.62, 0.5, 0.62, "#3a3358", s * 4.3, 0, 0);
            for (let i = 0; i < 4; i++)
              M.box(0.54, 0.08, 0.54, i % 2 ? "#4fe3ff" : "#ff4f9a", s * 4.3, 1.2 + i * 1.1, 0, { glow: ALWAYS });
            M.model(model("paper_lantern"), s * 3.5, 3.4, 0.1, 0, 1.3);
            M.halo(s * 3.5, 3.7, 0.1, 1.3, "#ff9a5a", 0.5);
          }
          M.box(9.6, 1.5, 0.34, "#2c2352", 0, 5.2, 0);
          M.box(9.8, 0.1, 0.44, "#ff4f9a", 0, 6.7, 0, { glow: ALWAYS });
          M.box(9.8, 0.1, 0.44, "#4fe3ff", 0, 5.1, 0, { glow: ALWAYS });
          M.sign(g, 6.6, 1.24, 0, 5.32, 0.2, { both: false });
          M.sign(g, 6.6, 1.24, 0, 5.32, -0.2, { ry: Math.PI });
          M.halo(0, 5.9, 0, 5, "#ff6fc0", 0.35);
        },
        M => {
          for (const s of [-1, 1]) M.box(0.5, 5.6, 0.5, "#5a4a8a", s * 4.3, 0, 0);
          M.box(9.6, 1.5, 0.34, "#2c2352", 0, 5.2, 0);
          M.sign(g, 6.6, 1.24, 0, 5.32, 0.2);
          M.sign(g, 6.6, 1.24, 0, 5.32, -0.2, { ry: Math.PI });
        },
        1,
      );
    }
    post(74.4, 9.4, 0.6, [["The city", 20, 4, "city"], ["Shrine", 152, 4, "tokyo"]]);
    const JP = [
      "こんばんは！ Good evening!", "Emma! 元気？ How are you?", "The ramen here is the best.", "Did you see the train?",
      "Is the festa still on tonight?",
    ];
    loopOf([[80, 2.2], [142, 2.2], [142, 5.9], [80, 5.9]], 9, JP);
    loopOf([[116.6, 7], [118.8, 21], [119.2, 21], [118.6, -8], [116.2, -8]], 3, JP);
    // Keep the staff visible above the counter and leave room behind the till.
    stand(99.7, ZN - 4.9, 0, ["いらっしゃいませ！ Shoyu or miso?", "The karaoke corner is free."], {
      s: 1.19,
      style: [2, 1, 0],
      look: ["#c98d5e", "#fff3de", "#812b33", "#38201b"].map(lin),
    });
    stand(99.65, ZS + 1.44, 1.5, ["Welcome! いらっしゃいませ！"], {
      s: 1.17,
      style: [2, 0, 1],
      look: ["#efbc95", "#2767ae", "#20324f", "#211c27"].map(lin),
    });
    stand(118.6, 14.4, 1.5, ["Takoyaki, six for 500 yen!"]);
    HOT.push(
      { x: 118, z: 4, r: 3.4, label: "Take a selfie", props: ["camera"], yaw: 0.1, pose: addSelfie, photo: "crossing" },
      {
        x: 102.6,
        z: ZN - 1.4,
        r: 1.6,
        label: "Sing karaoke",
        when: () => isDone("sing"),
        props: ["mic", "notes"],
        yaw: 0.1,
        pose: addSing,
      },
      { x: 156, z: 4, r: 3, label: "Practise Japanese", props: ["book", "cards"], yaw: 0.15, pose: addRead },
    );
  },
  // ---------- between the places: a lighthouse cape, a lookout with a pier, paths that will lead further ----------
  country() {
    const k = (...a) => W3D.kit(...a);
    k("lighthouse", -58, 63, { s: 1.35, solid: false });
    KEEP.push([-58, 63, 4]);
    k("bench_city", -54.6, 58, { ry: 0.6 });
    k("sailboat", -41, 82, { s: 1.1, solid: false, afloat: "x" });
    k("sailboat", 26, 80, { ry: 2, solid: false, afloat: "x" });
    k("luzzu", -70, 74, { ry: 1, solid: false, afloat: "x" });
    for (const [x, z] of [[-84, 12.4], [-64, 6.8], [-51, 3.6], [52, 4.2], [62, 8.4]])
      streetLamp(x, z, 0, "lamp_classic");
    k("bench_city", -66, 1.8, { ry: 0 });
    gazebo(60.5, 15.5, 1.1);
    KEEP.push([60.5, 15.5, 4]);
    k("picnic", -60, 10);
    k("bench_city", -78, 5.6, { ry: 0.4 });
    k("bird_house", -57, 7.6);
    put(
      70,
      -47,
      0,
      M => {
        for (let i = 0; i < 14; i++) M.box(2, 0.1, 0.52, i % 2 ? "#a8743f" : "#b98450", 0, -0.1, -i * 0.56);
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) M.cyl(0.09, 0.09, 2.4, 6, "#6b4a2c", s * 0.95, -1.7, -i * 1.8);
      },
      null,
      0.7,
    );
    W3D.plat(70, -50.6, 2, 7.8, 0, 0.72);
    k("deck_chair", 69.6, -53, { y: 0.72, ry: Math.PI });
    k("parasol_beach", 74, -42);
    k("deck_chair", 75.4, -42.4, { ry: Math.PI - 0.3 });
    k("lifebuoy", 66.4, -43);
    k("luzzu", 63, -58, { ry: 0.4, solid: false, afloat: "x" });
    post(-68.4, 9, 0.5, [["Lighthouse", -58, 63, "here"], ["Village", -110, 16, "hills"]]);
    post(64, 11, 0.5, [["Tokyo", 110, 4, "tokyo"], ["Pier", 71, -50, "here"]]);
    HOT.push(
      { x: -57, z: 55.4, r: 2.4, label: "Take a selfie", props: ["camera"], yaw: 0.1, pose: addSelfie, photo: "lighthouse" },
      { x: -54, z: 60, r: 2, label: "Read by the sea", props: ["book"], yaw: 0.15, pose: addRead },
      { x: 70, z: -52, r: 2.4, label: "Eat popcorn", props: ["popcorn"], yaw: 0.15, pose: addPopcorn },
    );
  },
};
const pickNeon = x => ["#ff4f9a", "#4fe3ff", "#ffd23f", "#8f6bff"][Math.floor(x) % 4];
let BRASIL, HELLO, CAFE, MENU, RAMEN, KONBINI;
function buildPlaces() {
  BRASIL = sign("BRASIL", { w: 384, h: 110, bg: "#2f8f56", fg: "#ffe45c", border: "#ffd23f" });
  CAFE = sign("CAFÉ COM CÓDIGO", { w: 384, h: 72, bg: "#2f6b4a", fg: "#fff3d6" });
  RAMEN = sign("ラーメン", { w: 448, h: 88, bg: "#d8322f", fg: "#fff3d6", glow: 1 });
  KONBINI = sign("コンビニ 24h", { w: 448, h: 48, bg: "#1f6fd0", fg: "#fff", glow: 1 });
  HELLO = paintSign(
    640,
    400,
    g => {
      const q = g.createLinearGradient(0, 0, 640, 400);
      q.addColorStop(0, "#c93a74");
      q.addColorStop(1, "#ffc93c");
      g.fillStyle = q;
      g.fillRect(0, 0, 640, 400);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "92px 'Dela Gothic One'";
      g.fillText("OLÁ!", 320, 150);
      g.fillText("CIAO!", 320, 250);
      g.fillText("HELLO!", 320, 350);
    },
    1,
  );
  MENU = paintSign(256, 160, g => {
    g.fillStyle = "#22302a";
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = "#fff3d6";
    g.font = "26px 'Dela Gothic One'";
    g.fillText("Menu", 18, 36);
    g.font = "700 18px 'Zen Kaku Gothic New'";
    ["Espresso", "Cappuccino", "Pão de queijo", "Tiramisù"].forEach((t, i) => g.fillText(t, 18, 66 + i * 24));
  });
  for (const b of Object.values(BUILDERS)) b();
  ATLAS.tex = new THREE.CanvasTexture(ATLAS.c);
  ATLAS.tex.encoding = THREE.LinearEncoding;
  ATLAS.tex.anisotropy = 4;
  MAT_SIGN.uniforms.map.value = ATLAS.tex;
}
const GLYPHS =
  "駅猫ガチャ地下鉄ラーメンカオケ居酒屋ゲ喫茶店本アニ寿司ホテル薬局レコド漫画場ショップセンタたこ焼き古フェ夜お茶コビ";
