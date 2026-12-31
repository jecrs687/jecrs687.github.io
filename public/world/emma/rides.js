// Things to ride and drive: a skateboard to carry, scooters, karts, jet skis, a paper plane, and the ramps to jump off.
// Each vehicle is a DRIVE (see engine/hooks.js): while Emma is on it, rideMove replaces walking. Loaded after emma/toys.js.
"use strict";

// ---------- ramps: solid shapes with an exact height, so wheels roll smoothly; feet use the same shape in thin steps ----------
const RAMPS = [],
  RIDES = [];
// from y0 to y1 along its length (heading ry); bend 0 is straight, 1 curls up towards the end. u: across, v: 0 to 1 along
function rampAdd(x, z, ry, w, len, y0, y1, o = {}) {
  const R = {
    x,
    z,
    ry,
    w: w / 2,
    d: len / 2,
    len,
    c: Math.cos(ry),
    s: Math.sin(ry),
    y0,
    y1,
    bend: 0.62,
    far: Math.hypot(w, len) / 2,
    top: (u, v) => lerp(y0, y1, R.bend * v * v + (1 - R.bend) * v),
    ...o,
  };
  RAMPS.push(R);
  return R;
}
const rampAt = (R, u, v) => {
  const [a, b] = turn(u, (v - 0.5) * R.len, R.ry);
  return [R.x + a, R.z + b];
};
function rampSolid(R, thick = 9) {
  // thin steps to stand on, and blocks below them so the sides are walls
  const n = Math.ceil(R.len / 0.16),
    m = Math.ceil(R.len / 0.5);
  if (!R.sea)
    for (let i = 0; i < n; i++) {
      const [x, z] = rampAt(R, 0, (i + 0.5) / n);
      W3D.plat(x, z, R.w * 2, R.len / n + 0.01, R.ry, R.top(0, (i + 0.3) / n));
    }
  for (let i = 0; i < m; i++) {
    const [x, z] = rampAt(R, 0, (i + 0.5) / m),
      top = R.top(0, R.y1 > R.y0 ? i / m : (i + 1) / m) - 0.06;
    W3D.block(x, z, R.w * 2 - 0.1, R.len / m, R.ry, top - thick, top, false);
  }
}
function rideFloor(x, z, y, sea) {
  let h = floorAt(x, z, y);
  if (sea) h = Math.max(h, seaAt(x, z));
  for (const R of RAMPS) {
    const dx = x - R.x,
      dz = z - R.z;
    if (Math.abs(dx) > R.far || Math.abs(dz) > R.far) continue;
    const u = R.c * dx - R.s * dz,
      v = R.s * dx + R.c * dz;
    if (Math.abs(u) > R.w || Math.abs(v) > R.d) continue;
    const top = R.top(u, v / R.len + 0.5);
    if (top > h && top < y + 0.5) h = top;
  }
  return h;
}

// ---------- drawing helpers: a quad, a tube of cross-sections, a wheel ----------
function rideQuad(M, a, b, c, d, col, glow = 0, k = 1) {
  M.room(4, 6);
  const [r, g, e] = rgbOf(col),
    f = M.n;
  for (const p of [a, b, c, d]) M.v(p[0], p[1], p[2], r * k, g * k, e * k, glow);
  M.t(f, f + 1, f + 2);
  M.t(f, f + 2, f + 3);
}
function rideTube(M, col, secs, { n = 8, p = 0.7, x = 0 } = {}) {
  // secs: [z, y, half width, half height, colour]
  const ring = ([z, y, w, h, c]) => {
    M.room(n, n * 6);
    const [r, g, b] = rgbOf(c || col),
      f = M.n;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        X = Math.cos(a),
        Y = Math.sin(a),
        k = 0.86 + 0.14 * Y;
      M.v(x + Math.sign(X) * Math.abs(X) ** p * w, y + Math.sign(Y) * Math.abs(Y) ** p * h, z, r * k, g * k, b * k);
    }
    return f;
  };
  const rings = secs.map(ring);
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < n; i++) {
      const a = rings[k - 1] + i,
        b = rings[k - 1] + ((i + 1) % n),
        c = rings[k] + ((i + 1) % n),
        d = rings[k] + i;
      M.t(a, b, c);
      M.t(a, c, d);
    }
  for (const [f, flip] of [[rings[0], 1], [rings[rings.length - 1], 0]])
    for (let i = 1; i < n - 1; i++) flip ? M.t(f, f + i + 1, f + i) : M.t(f, f + i, f + i + 1);
}
function rideWheel(M, x, y, z, r, w, hub, tyre = "#26262e") {
  // turns round the x axis; ten two-tone spokes so the spin shows, on a big wheel each two sides wide so that the tyre is round
  const wide = r > 0.1 ? 2 : 1,
    n = 10 * wide,
    spoke = i => Math.floor(i / wide) % 2,
    P = (e, R, i) => {
      const a = (i / n) * TAU;
      return [x + e, y + R * Math.sin(a), z + R * Math.cos(a)];
    },
    W = w / 2;
  // Use radius-relative offsets because the animated wheel is built at unit radius.
  for (let i = 0; i < n; i++) {
    rideQuad(M, P(-W, r, i), P(W, r, i), P(W, r, i + 1), P(-W, r, i + 1), tyre, 0, spoke(i) ? 1 : 1.25);
    for (const s of [-1, 1]) {
      const [i0, i1] = s > 0 ? [i + 1, i] : [i, i + 1];
      const rim = j => P(s * W, r * 0.64, j),
        dish = j => P(s * (W - 0.07 * r), r * 0.54, j);
      rideQuad(M, P(s * W, r, i0), P(s * W, r, i1), rim(i1), rim(i0), tyre);
      rideQuad(M, rim(i0), rim(i1), dish(i1), dish(i0), "#d6dfeb");
      const f = M.n,
        col = rgbOf(spoke(i) ? hub : "#586071");
      M.room(3, 3);
      for (const p of [dish(i0), dish(i1), P(s * (W + 0.045 * r), 0, 0)]) M.v(...p, ...col);
      M.t(f, f + 1, f + 2);
    }
  }
  M.box(w + 0.16 * r, 0.28 * r, 0.28 * r, DARK, x, y - 0.14 * r, z);
}

// ---------- the vehicles: facing +z, wheels on y = 0 ----------
const DARK = "#2b2d38",
  CREAM = "#fff3dc",
  STEEL = "#b9c0ca";
const DRAW = {
  skate: {
    body(M, c) {
      const Y = 0.105,
        deck = [
          [-0.4, 0.055, 0.06], [-0.36, 0.025, 0.1], [-0.27, 0, 0.115], [0, 0, 0.12], [0.27, 0, 0.115], [0.36, 0.025, 0.1],
          [0.4, 0.055, 0.06],
        ];
      for (let i = 1; i < deck.length; i++) {
        const [z, y, w] = deck[i - 1],
          [Z, H, W] = deck[i],
          a = Y + y,
          b = Y + H,
          t = 0.022;
        rideQuad(M, [-w, a + t, z], [-W, b + t, Z], [W, b + t, Z], [w, a + t, z], i % 2 ? "#33353f" : "#3a3d48");
        rideQuad(M, [w, a, z], [W, b, Z], [-W, b, Z], [-w, a, z], c);
        for (const s of [-1, 1]) {
          const q = [[s * w, a, z], [s * w, a + t, z], [s * W, b + t, Z], [s * W, b, Z]];
          rideQuad(M, ...(s > 0 ? q : q.reverse()), "#e8b86a");
        }
      }
      M.box(0.05, 0.004, 0.3, "#ffc93c", 0, Y + 0.023, 0, { shade: 1 });
      for (const z of [-0.23, 0.23]) {
        M.box(0.13, 0.035, 0.045, STEEL, 0, 0.055, z);
        for (const s of [-1, 1]) rideWheel(M, s * 0.085, 0.038, z, 0.038, 0.045, "#ffc93c", "#fff3dc");
      }
      // Truck risers, four bolts per truck, and a two-colour graphic visible in a flip.
      for (const s of [-1, 1]) {
        M.box(0.087, 0.026, 0.099, DARK, 0, 0.082, s * 0.23);
        for (const x of [-0.032, 0.032]) for (const d of [-0.03, 0.03]) M.floor(0.013, 0.013, STEEL, x, 0.129, s * 0.23 + d);
        M.floor(0.016, 0.31, c, s * 0.082, 0.129, 0);
        const a = s * 0.038;
        rideQuad(
          M,
          [-0.105, 0.103, a - 0.08],
          [0.105, 0.103, a + 0.012],
          [0.105, 0.103, a + 0.051],
          [-0.105, 0.103, a - 0.041],
          s > 0 ? CREAM : DARK,
        );
      }
    },
  },
  scooter: {
    wheels: [[0, 0.165, -0.36, 0.165, 0.1], [0, 0.165, 0.46, 0.165, 0.1, 1]],
    hub: STEEL,
    pivot: [0, 0, 0.46],
    body(M, c) {
      rideTube(
        M,
        c,
        [
          [-0.62, 0.33, 0.07, 0.05], [-0.52, 0.32, 0.15, 0.12], [-0.36, 0.3, 0.17, 0.15], [-0.16, 0.27, 0.15, 0.14],
          [-0.05, 0.2, 0.12, 0.07],
        ],
        { n: 10 },
      );
      rideTube(
        M,
        c,
        [[-0.08, 0.15, 0.12, 0.035], [0.2, 0.15, 0.14, 0.035], [0.3, 0.19, 0.13, 0.05]],
        { p: 0.5 },
      ); // the round tail and the footboard
      M.box(0.22, 0.012, 0.24, DARK, 0, 0.186, 0.08);
      for (const s of [-1, 1]) {
        M.box(0.012, 0.05, 0.22, CREAM, s * 0.168, 0.29, -0.36, { shade: 1 });
        M.blob(0.045, 0.045, 0.02, "#ff9a3c", s * 0.11, 0.31, -0.6, { rough: 0, glow: 128 });
      }
      rideTube(M, "#7a3f2a", [
        [-0.44, 0.44, 0.09, 0.03], [-0.36, 0.455, 0.125, 0.04], [-0.14, 0.45, 0.11, 0.035], [-0.02, 0.43, 0.07, 0.025],
      ]);
      M.box(0.07, 0.05, 0.02, "#ff4a3c", 0, 0.36, -0.62, { glow: ALWAYS });
      M.beam([0.1, 0.17, -0.32], [0.13, 0.17, -0.62], 0.025, STEEL);
      M.box(0.13, 0.09, 0.012, CREAM, 0, 0.2, -0.6);
      M.box(0.26, 0.02, 0.2, STEEL, 0, 0.42, -0.62);
      M.box(0.2, 0.13, 0.15, "#a8743f", 0, 0.44, -0.63);
      M.box(0.21, 0.02, 0.16, "#8a5a34", 0, 0.57, -0.63);
      // Leather straps wrap the rear case. Slotted vents sit above the engine.
      for (const s of [-1, 1]) {
        M.box(0.023, 0.151, 0.165, "#573323", s * 0.064, 0.443, -0.63);
        M.box(0.034, 0.031, 0.009, "#ffc163", s * 0.064, 0.527, -0.715);
        M.pane(0.018, 0.015, DARK, s * 0.064, 0.535, -0.721, { ry: Math.PI });
        M.beam([s * 0.097, 0.425, -0.46], [s * 0.097, 0.425, -0.676], 0.009, STEEL);
        for (let i = 0; i < 3; i++) M.pane(0.023, 0.037, DARK, s * 0.176, 0.296, -0.42 + i * 0.058, { ry: (s * Math.PI) / 2 });
        M.beam([s * 0.119, 0.443, -0.35], [s * 0.107, 0.439, -0.14], 0.005, CREAM);
      }
      M.pane(0.083, 0.025, "#26374c", 0, 0.236, -0.608, { ry: Math.PI });
    },
    steer(M, c) {
      // turns with the front wheel: shield, light, handlebar
      rideTube(
        M,
        c,
        [[-0.17, 0.34, 0.13, 0.17], [-0.13, 0.35, 0.16, 0.2], [-0.09, 0.35, 0.1, 0.19]],
        { n: 10 },
      );
      rideTube(M, c, [[-0.2, 0.19, 0.04, 0.02], [-0.08, 0.3, 0.06, 0.05], [0.06, 0.34, 0.06, 0.035], [0.17, 0.27, 0.045, 0.02]]);
      for (const s of [-1, 1]) M.beam([s * 0.07, 0.165, 0], [s * 0.06, 0.36, -0.1], 0.016, STEEL);
      M.beam([0, 0.5, -0.15], [0, 0.62, -0.24], 0.03, c);
      rideTube(M, c, [[-0.3, 0.63, 0.05, 0.04], [-0.22, 0.645, 0.075, 0.06], [-0.14, 0.645, 0.055, 0.05]]);
      M.blob(0.05, 0.05, 0.03, "#fff2c0", 0, 0.645, -0.13, { rough: 0, glow: ALWAYS });
      for (const s of [-1, 1]) {
        M.beam([s * 0.05, 0.64, -0.24], [s * 0.27, 0.655, -0.29], 0.016, STEEL);
        M.beam([s * 0.19, 0.652, -0.275], [s * 0.29, 0.657, -0.295], 0.025, DARK);
        M.beam([s * 0.15, 0.66, -0.26], [s * 0.2, 0.78, -0.25], 0.008, STEEL);
        M.blob(0.045, 0.035, 0.015, STEEL, s * 0.2, 0.79, -0.25, { rough: 0 });
      }
      M.box(0.067, 0.038, 0.019, DARK, 0, 0.612, -0.304);
      M.pane(0.047, 0.022, "#94ede2", 0, 0.619, -0.316, { ry: Math.PI, glow: NIGHT });
      for (const s of [-1, 1]) {
        M.pane(0.052, 0.03, "#a1d1e3", s * 0.2, 0.775, -0.266, { ry: Math.PI });
        M.beam([s * 0.17, 0.65, -0.256], [s * 0.27, 0.644, -0.245], 0.007, STEEL);
        M.box(0.037, 0.048, 0.024, "#ff9a3c", s * 0.101, 0.424, -0.094, { glow: NIGHT });
      }
    },
  },
  kart: {
    wheels: [
      [-0.43, 0.16, -0.42, 0.16, 0.2], [0.43, 0.16, -0.42, 0.16, 0.2], [-0.4, 0.135, 0.46, 0.135, 0.15, 1],
      [0.4, 0.135, 0.46, 0.135, 0.15, 1],
    ],
    hub: "#ffc93c",
    pivot: [0, 0.4, 0.14],
    body(M, c) {
      rideTube(
        M,
        DARK,
        [[-0.56, 0.1, 0.2, 0.04], [-0.5, 0.1, 0.28, 0.05], [0.4, 0.1, 0.24, 0.045], [0.5, 0.1, 0.16, 0.04]],
        { p: 0.4 },
      );
      rideTube(
        M,
        c,
        [[0.26, 0.19, 0.15, 0.1], [0.44, 0.19, 0.17, 0.1], [0.62, 0.17, 0.15, 0.075], [0.74, 0.14, 0.09, 0.04]],
        { p: 0.6 },
      ); // floor and nose
      M.box(0.74, 0.025, 0.16, c, 0, 0.07, 0.72, { tx: 0.92 });
      M.box(0.06, 0.012, 0.34, CREAM, 0, 0.287, 0.4, { shade: 1 });
      for (const s of [-1, 1]) {
        rideTube(
          M,
          c,
          [[-0.24, 0.15, 0.06, 0.06], [-0.12, 0.16, 0.085, 0.09], [0.18, 0.16, 0.085, 0.09], [0.3, 0.15, 0.05, 0.05]],
          { x: s * 0.36, p: 0.6 },
        );
        M.box(0.012, 0.06, 0.26, CREAM, s * 0.447, 0.13, 0.03, { shade: 1 });
        M.beam([s * 0.2, 0.13, 0.46], [s * 0.36, 0.135, 0.46], 0.02, STEEL);
        M.beam([s * 0.2, 0.15, -0.42], [s * 0.36, 0.16, -0.42], 0.025, STEEL);
        M.blob(0.045, 0.035, 0.02, "#fff2c0", s * 0.1, 0.2, 0.69, { rough: 0, glow: ALWAYS });
        M.box(0.07, 0.04, 0.02, "#ff4a3c", s * 0.16, 0.2, -0.65, { glow: ALWAYS });
      }
      rideTube(
        M,
        "#3a3d48",
        [[-0.3, 0.3, 0.15, 0.16], [-0.24, 0.3, 0.17, 0.18], [-0.18, 0.26, 0.15, 0.12]],
        { p: 0.6 },
      );
      M.box(0.3, 0.06, 0.3, "#3a3d48", 0, 0.13, -0.12);
      M.box(0.3, 0.17, 0.2, STEEL, 0, 0.14, -0.46);
      M.box(0.2, 0.06, 0.14, c, 0, 0.31, -0.46);
      for (const s of [-1, 1]) {
        M.beam([s * 0.1, 0.24, -0.54], [s * 0.1, 0.27, -0.7], 0.032, STEEL);
        M.beam([s * 0.26, 0.14, -0.36], [s * 0.26, 0.52, -0.42], 0.016, CREAM);
      }
      M.beam([-0.27, 0.52, -0.42], [0.27, 0.52, -0.42], 0.016, CREAM);
      M.box(0.6, 0.02, 0.14, c, 0, 0.54, -0.48);
      // Checkerboard aerofoil, cooling fins and a pair of dark exhaust mouths.
      for (const s of [-1, 1]) {
        M.box(0.024, 0.091, 0.181, c, s * 0.303, 0.509, -0.48);
        M.box(0.061, 0.078, 0.17, c, s * 0.324, 0.074, 0.717, { tx: 0.64 });
        M.pane(0.044, 0.044, DARK, s * 0.1, 0.248, -0.708, { ry: Math.PI });
        M.beam([s * 0.155, 0.154, -0.48], [s * 0.25, 0.216, -0.38], 0.015, DARK);
        M.box(0.118, 0.051, 0.127, DARK, s * 0.171, 0.194, -0.581);
      }
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 2; j++)
          M.floor(0.07, 0.065, (i + j) % 2 ? CREAM : DARK, (i - 3.5) * 0.07, 0.562, -0.5125 + j * 0.065);
      for (let i = -2; i <= 2; i++) M.box(0.018, 0.03, 0.126, DARK, i * 0.037, 0.35, -0.46);
    },
    steer(M) {
      const R = 0.1;
      for (let i = 0; i < 8; i++) {
        const P = k => {
          const a = (k / 8) * TAU;
          return [Math.cos(a) * R, Math.sin(a) * R * 0.85, -Math.sin(a) * R * 0.5];
        };
        M.beam(P(i), P(i + 1), 0.014, DARK);
      }
      M.beam([-R, 0, 0], [R, 0, 0], 0.012, STEEL);
      M.beam([0, 0, 0], [0, -0.08, 0.16], 0.014, STEEL);
      M.box(0.052, 0.047, 0.041, "#ffc93c", 0, -0.022, -0.014);
    },
  },
  jet: {
    pivot: [0, 0, 0.2],
    body(M, c) {
      rideTube(
        M,
        CREAM,
        [
          [-0.72, 0.04, 0.2, 0.08], [-0.6, 0.03, 0.27, 0.13], [0.1, 0.03, 0.28, 0.15], [0.5, 0.06, 0.2, 0.12],
          [0.86, 0.13, 0.04, 0.04],
        ],
        { n: 10, p: 0.6 },
      );
      rideTube(
        M,
        c,
        [
          [-0.7, 0.13, 0.19, 0.05], [-0.55, 0.15, 0.25, 0.07], [0.1, 0.16, 0.25, 0.09], [0.5, 0.19, 0.16, 0.08],
          [0.8, 0.19, 0.03, 0.02],
        ],
        { n: 10, p: 0.6 },
      );
      rideTube(M, c, [[0.02, 0.28, 0.1, 0.06], [0.18, 0.32, 0.13, 0.12], [0.36, 0.3, 0.11, 0.09], [0.56, 0.24, 0.05, 0.03]]);
      rideTube(M, DARK, [[-0.6, 0.27, 0.08, 0.05], [-0.5, 0.3, 0.11, 0.08], [-0.1, 0.3, 0.1, 0.08], [0.02, 0.28, 0.07, 0.05]]);
      for (const s of [-1, 1]) {
        M.box(0.02, 0.05, 0.7, "#ffc93c", s * 0.262, 0.1, -0.22, { shade: 1 });
        M.box(0.08, 0.02, 0.6, DARK, s * 0.2, 0.215, -0.24);
      }
      M.box(0.1, 0.06, 0.06, "#ff4a3c", 0, 0.3, -0.62, { glow: ALWAYS });
      rideTube(M, STEEL, [[-0.774, 0.046, 0.097, 0.067], [-0.705, 0.046, 0.112, 0.081]]);
      rideTube(M, DARK, [[-0.779, 0.046, 0.073, 0.045], [-0.768, 0.046, 0.074, 0.048]]);
      for (const s of [-1, 1]) {
        M.beam([s * 0.113, 0.166, -0.658], [s * 0.113, 0.25, -0.658], 0.014, DARK);
        M.beam([s * 0.244, 0.155, 0.088], [s * 0.122, 0.21, 0.532], 0.012, CREAM);
        M.beam([s * 0.099, 0.341, -0.505], [s * 0.094, 0.341, -0.099], 0.009, c);
        for (let i = 0; i < 5; i++) M.floor(0.063, 0.026, "#727987", s * 0.2, 0.237, -0.472 + i * 0.105);
      }
      M.beam([-0.113, 0.25, -0.658], [0.113, 0.25, -0.658], 0.015, DARK);
    },
    steer(M, c) {
      M.beam([0, 0.38, 0.06], [0, 0.52, -0.04], 0.035, DARK);
      M.box(0.12, 0.05, 0.08, c, 0, 0.5, -0.03);
      M.floor(0.093, 0.059, DARK, 0, 0.552, -0.03);
      M.floor(0.058, 0.032, "#66e4ea", 0, 0.555, -0.03, { glow: NIGHT });
      for (const s of [-1, 1]) {
        M.beam([s * 0.03, 0.53, -0.05], [s * 0.25, 0.55, -0.1], 0.017, STEEL);
        M.beam([s * 0.17, 0.545, -0.085], [s * 0.27, 0.552, -0.105], 0.025, DARK);
      }
    },
  },
  plane: {
    body(M, c) {
      // a folded sheet of paper, big enough to sit on
      const N = [0, 0.16, 1.35],
        K = [0, -0.12, -0.75],
        both = (a, b, d, col, k) => {
          M.room(6, 6);
          for (const q of [[a, b, d], [a, d, b]]) {
            const [r, g, e] = rgbOf(col),
              f = M.n;
            q.forEach(p => M.v(p[0], p[1], p[2], r * k, g * k, e * k));
            M.t(f, f + 1, f + 2);
          }
        };
      for (const s of [-1, 1]) {
        const I = [s * 0.1, 0.17, -0.8],
          O = [s * 1.25, 0.24, -0.8];
        both(N, I, O, CREAM, s > 0 ? 1 : 0.95);
        both(N, [s * 0.8, 0.235, -0.8], [s * 1.25, 0.262, -0.8], c, 1);
        both(N, K, I, "#e9dcbc", s > 0 ? 0.9 : 0.82);
      }
      // Raised folds at the trailing edge with a small airmail stripe on each wing.
      for (const s of [-1, 1]) {
        const tip = [s * 1.25, 0.262, -0.8];
        both(tip, [s * 0.905, 0.236, -0.8], [s * 1.224, 0.398, -0.77], c, 0.87);
        both(tip, [s * 1.224, 0.398, -0.77], [s * 0.979, 0.236, -0.334], CREAM, 0.97);
        for (let i = 0; i < 4; i++) {
          const x = 0.167 + 0.135 * i,
            y = 0.182 + 0.008 * i;
          both(
            [s * x, y, -0.76],
            [s * (x + 0.115), y + 0.007, -0.76],
            [s * (x + 0.093), y + 0.005, -0.604],
            i % 2 ? c : "#31749b",
            1,
          );
        }
      }
    },
  },
};
const RIDE_MAT = worldMaterial(function ride(s) {
  s.uniforms.uLamp = LAMP;
  s.fragmentShader =
    "uniform vec3 uLamp;\n" +
    s.fragmentShader.replace(FRAG_GLOW, FRAG_GLOW + " totalEmissiveRadiance += diffuseColor.rgb * uLamp;");
});

// top speed, push, brakes, grip, turning, slope pull; circ: the circles that bump into things; half: half the wheelbase; seat: how high Emma is raised
const KINDS = {
  skate: {
    name: "Skateboard",
    verb: "Skate",
    top: 8.6,
    acc: 6,
    brake: 9,
    drag: 0.22,
    g: 12.5,
    grip: 7,
    turn: 3,
    slope: 0.95,
    max: 17,
    r: 0.24,
    circ: [-0.2, 0.2],
    half: 0.24,
    hop: 4.7,
    spin: 8.2,
    lean: 0.3,
    camD: 4.6,
  },
  scooter: {
    name: "Scooter",
    verb: "Ride the scooter",
    top: 13,
    acc: 9.5,
    brake: 17,
    drag: 0.7,
    g: 16,
    grip: 8.5,
    slip: 4.4,
    turn: 2.9,
    slope: 0.45,
    max: 21,
    r: 0.3,
    circ: [-0.35, 0.4],
    half: 0.4,
    hop: 3.4,
    spin: 4.6,
    lean: 0.42,
    seat: 0.115,
    sit: -0.1,
    camD: 5,
  },
  kart: {
    name: "Go-kart",
    verb: "Drive the kart",
    top: 16,
    acc: 12,
    brake: 20,
    drag: 0.8,
    g: 17,
    grip: 8.5,
    slip: 4,
    turn: 2.75,
    slope: 0.4,
    max: 25,
    r: 0.43,
    circ: [-0.4, 0.42],
    half: 0.44,
    hop: 3.2,
    spin: 4,
    lean: -0.07,
    seat: -0.075,
    camD: 5.2,
  },
  jet: {
    name: "Jet ski",
    verb: "Ride the jet ski",
    top: 17,
    acc: 10,
    brake: 9,
    drag: 0.75,
    g: 14,
    grip: 2.7,
    slip: 2,
    turn: 2.2,
    slope: 0.3,
    max: 25,
    r: 0.4,
    circ: [-0.35, 0.5],
    half: 0.5,
    hop: 3.1,
    spin: 4.4,
    lean: 0.34,
    seat: 0.1,
    sit: -0.12,
    camD: 5.6,
    sea: true,
  },
  plane: {
    name: "Paper plane",
    verb: "Fly the paper plane",
    top: 13,
    turn: 1.5,
    r: 0.4,
    circ: [0],
    half: 0.5,
    seat: -0.02,
    camD: 6,
    fly: true,
  },
};
const SPARKS = ["#6fdcff", "#ffb13c", "#ff5fb0"],
  ridePt = { x: 0, z: 0 };
function rideMake(kind, x, z, ry, paint) {
  const k = KINDS[kind],
    v = {
      ...k,
      k,
      kind,
      paint,
      home: [x, z, ry],
      x,
      y: 0,
      z,
      ry,
      vx: 0,
      vz: 0,
      sp: 0,
      sl: 0,
      st: 0,
      pitch: 0,
      roll: 0,
      drift: 0,
      charge: 0,
      hold: false,
      air: 0,
      turned: 0,
      yaw: 0,
      rate: 0,
      flip: 0,
      sus: 0,
      susV: 0,
      tilt: 0,
      wob: 0,
      wheel: 0,
      steer: 0,
      dive: 0,
      back: false,
      gas: 0,
      dunk: 0,
      wants: 0,
      still: 0,
      stopX: x,
      stopZ: z,
      out: 1,
      tries: 0,
      wedgeX: 0,
      wedgeZ: 0,
      in: 1,
      safe: [x, z, ry],
      tick: 0,
      mesh: null,
      parts: null,
      away: false,
    };
  v.move = (dt, I) => (k.fly ? planeMove : rideMove)(v, dt, I);
  v.pose = (P, t, dt) => ridePose(v, P, t, dt);
  v.jump = () => rideJump(v);
  v.hot = { x, z, r: k.sea ? 2.6 : 1.8, label: k.verb, when: () => !DRIVE.now && !v.away, run: () => rideOn(v) };
  HOT.push(v.hot);
  RIDES.push(v);
  return v;
}

// ---------- getting on and off ----------
function rideOn(v) {
  if (riding) toggleRide();
  if (riding || DRIVE.now) return;
  act(null);
  const p = RIG.position;
  v.vx = v.vz = 0;
  v.from = [p.x - v.x, p.y - v.y, p.z - v.z];
  p.set(v.x, v.y, v.z);
  rotY = heading = v.ry;
  speed = v.sp = Math.hypot(v.vx, v.vz);
  Object.assign(v, {
    in: 0,
    sl: 0,
    drift: 0,
    hold: false,
    flip: 0,
    air: 0,
    yaw: 0,
    rate: 0,
    turned: 0,
    dunk: 0,
    wob: 0,
    boost: 0,
    tick: 0,
    safe: [v.x, v.z, v.ry],
  });
  flying = false;
  vy = 0;
  swimming = !!v.sea;
  v.viewD = view.d;
  view.d = v.camD;
  DRIVE.enter(v);
  rideParts(v);
  SFX.jump();
  label();
  $("help").classList.add("gone");
  if (!rideOn.told[v.kind]) {
    rideOn.told[v.kind] = true;
    say2(
      v.kind === "skate"
        ? "Jump and steer to spin. Jump again to flip."
        : v.fly
          ? "Pull back to climb, push to dive."
          : v.sea
            ? "Hit the floating ramps. Jump in the air to show off."
            : "Hop and steer to drift. Let go to boost.",
    );
  }
}
rideOn.told = {};
function rideSpot(v, far, r0 = 0.26) {
  // the closest dry, free place beside the vehicle
  const p = RIG.position;
  for (let r = v.r + 0.5; r <= far; r += 0.6)
    for (let i = 0; i < 12; i++) {
      const a = v.ry + Math.PI / 2 + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU) / 12,
        x = p.x + Math.sin(a) * r,
        z = p.z + Math.cos(a) * r,
        y = floorAt(x, z, Math.max(p.y, v.sea ? 0.4 : p.y) + 0.3);
      if (y < -0.08 || Math.abs(y - p.y) > (v.sea || p.y < 0 ? 1.6 : flying ? 9 : 0.7)) continue;
      ridePt.x = x;
      ridePt.z = z;
      pushOut(ridePt, y, r0);
      if (Math.hypot(ridePt.x - x, ridePt.z - z) < 0.03) return [x, y, z];
    }
  return null;
}
function rideOff() {
  const v = DRIVE.now;
  if (!v || !v.k || v.dunk > 0) return;
  if (v.sea && !rideSpot(v, 6)) return tell("Go closer to the shore first");
  DRIVE.leave();
  SFX.jump();
}
DRIVE.leave = (leave => () => {
  // also called by travelling, dancing or hopping on the capybara
  const v = DRIVE.now;
  leave();
  if (!v || !v.k) return;
  const p = RIG.position,
    near = Math.hypot(p.x - v.x, p.z - v.z) < 3,
    run = v.kind === "skate" ? speed * 0.45 : 0;
  $("fade").classList.toggle("on", busy);
  view.d = v.viewD;
  EMMA.root.position.set(0, 0, 0);
  EMMA.root.rotation.set(0, rotY, 0, "XYZ");
  rideParts(null);
  if (near && !riding) {
    const wet = !v.sea && rideFloor(p.x, p.z, p.y) < -0.2,
      q = v.kind === "skate" && !wet ? null : rideSpot(v, wet ? 12 : v.sea ? 6 : 3);
    if (q) {
      p.set(...q);
      swimming = false;
    }
    flying = p.y > floorAt(p.x, p.z, p.y) + 0.3;
    if (!flying) vy = 0;
    speed = run;
    squash = 1;
  }
  swimming = riding && swimming;
  v.vx = v.vz = v.sp = 0;
  v.pitch = v.roll = v.tilt = 0;
  v.y = rideFloor(v.x, v.z, v.y + 0.1, v.sea);
  v.away = v.sea ? landDist(v.x, v.z) < -3.5 : v.y < -0.35 || v.fly;
  rideRest(v);
  trail.length = 0;
})(DRIVE.leave);
function rideRest(v) {
  v.hot.x = v.x;
  v.hot.z = v.z;
  if (!v.mesh) return;
  const f = v.half,
    s = Math.sin(v.ry),
    c = Math.cos(v.ry);
  v.pitch =
    v.sea || v.fly
      ? 0
      : Math.atan2(rideFloor(v.x + s * f, v.z + c * f, v.y + 0.3) - rideFloor(v.x - s * f, v.z - c * f, v.y + 0.3), f * 2);
  v.mesh.position.set(v.x, v.y, v.z);
  v.mesh.rotation.set(-v.pitch, v.ry, v.kind === "scooter" ? 0.12 : 0, "YXZ");
}
function rideHome(v) {
  [v.x, v.z, v.ry] = v.home;
  v.y = rideFloor(v.x, v.z, v.high || groundH(v.x, v.z) + 1, v.sea);
  v.away = false;
  rideRest(v);
}

// ---------- driving ----------
function rideJump(v) {
  if (v.dunk > 0) return;
  if (v.fly) return void (vy = Math.min(5, vy + 2));
  const p = RIG.position;
  if (flying) {
    if (v.flip > 0) return;
    const x = INP.x;
    v.flip = 1;
    v.flipKind = v.kind === "skate" ? (x < -0.4 ? "Heelflip" : x > 0.4 ? "Shove-it" : "Kickflip") : "No hands";
    SFX.jump();
    return;
  }
  vy = v.hop + (v.sl > 0 ? v.sp * v.sl * 0.8 : 0);
  if (v.grind) {
    v.grind = null;
  }
  flying = true;
  v.air = 0;
  v.turned = 0;
  v.sus = -0.05;
  SFX.jump();
  FX.puff(p.x, p.y, p.z, { n: 3, size: 0.1 });
  if (v.slip && Math.abs(v.st) > 0.25 && v.sp > 5) v.wants = Math.sign(v.st);
}
function rideBump(v, hard, x, z) {
  if (hard < 2 || v.wob > 0.8) return;
  const p = RIG.position;
  v.wob = 1;
  hard > 9 ? SFX.crash(clamp(hard / 16, 0.5, 1)) : SFX.bump(clamp(hard / 10, 0.3, 1), madeOf(x, p.y, z));
  BUZZ(hard > 9 ? 30 : 15);
  FX.shake(Math.min(0.6, hard / 24));
  FX.spark(x, p.y + 0.3, z, "#ffd23f", Math.min(14, Math.round(hard)));
}
function rideTouch(q, x, z, r) {
  const dx = q.x - x,
    dz = q.z - z,
    d = Math.hypot(dx, dz) || 1;
  if (d < r) {
    q.x = x + (dx / d) * r;
    q.z = z + (dz / d) * r;
    return true;
  }
  return false;
}
function ridePush(p, y, r) {
  // like pushOut in engine/collisions.js, but poles count with their true width, so a kart fits between bollards
  solidsNear(p.x, p.z, s => {
    if (s.y1 < y + 0.36 || s.y0 > y + 1.05) return;
    if (s.r) {
      const R = (s.r < 0.35 ? s.r * 0.4 : s.r) + r;
      return void rideTouch(p, s.x, s.z, R);
    }
    const dx = p.x - s.x,
      dz = p.z - s.z,
      u = s.c * dx - s.s * dz,
      v = s.s * dx + s.c * dz,
      a = clamp(u, -s.w, s.w),
      b = clamp(v, -s.d, s.d),
      eu = u - a,
      ev = v - b,
      e = Math.hypot(eu, ev);
    if (e >= r) return;
    let nu = u,
      nv = v;
    if (e > 1e-5) {
      nu = a + (eu / e) * r;
      nv = b + (ev / e) * r;
    } else if (s.w - Math.abs(u) < s.d - Math.abs(v)) nu = Math.sign(u) * (s.w + r);
    else nv = Math.sign(v) * (s.d + r);
    p.x = s.x + s.c * nu + s.s * nv;
    p.z = s.z - s.s * nu + s.c * nv;
  });
}
const SEA_THINGS = [
  [-44, 74, 1.7], [26, 78, 1.7], [-70, 74, 1.5], [63, -58, 1.5], [70, -48, 1.2], [70, -50, 1.2], [70, -52, 1.2], [70, -54, 1.2],
]; // boats and the pier have no walls of their own
function rideCollide(v, q) {
  // keep every circle of the vehicle out of walls, cars, people and other vehicles
  const s = Math.sin(rotY),
    c = Math.cos(rotY);
  for (const o of v.circ) {
    const a = q.x + s * o,
      b = q.z + c * o,
      m = ridePt;
    m.x = a;
    m.z = b;
    const y = q.y + (flying ? 0 : v.sl * o);
    ridePush(m, y, v.r);
    ridePush(m, y, v.r);
    if (m.x > 8000) maltaTraffic.shove(m, v.r, q.y);
    if (q.y < 2.4) {
      if (Math.abs(m.x) < 38 && Math.abs(m.z) < 26)
        for (const e of CARS)
          if (e.x !== undefined)
            for (const l of e.model === "bus" ? [-1.9, 0, 1.9] : [-0.65, 0.65])
              if (rideTouch(m, e.x + Math.sin(e.ry) * l, e.z + Math.cos(e.ry) * l, (e.model === "bus" ? 1.2 : 0.85) + v.r))
                e.now = 0;
    }
    for (const w of WALKERS)
      if (w.x !== undefined && Math.abs(w.x - m.x) < 2 && Math.abs(w.z - m.z) < 2 && Math.abs(w.y - q.y) < 1.2 && !w.stale)
        rideTouch(m, w.x, w.z, v.r + 0.24);
    for (const e of RIDES) if (e !== v && !e.fly) rideTouch(m, e.x, e.z, v.r + 0.5);
    if (v.sea) for (const [x, z, r] of SEA_THINGS) rideTouch(m, x, z, r + v.r);
    const dx = m.x - a,
      dz = m.z - b,
      d = Math.hypot(dx, dz);
    if (d < 1e-4) continue;
    q.x += dx;
    q.z += dz;
    const into = (v.vx * dx + v.vz * dz) / d;
    if (into < 0) {
      v.vx -= (dx / d) * into * 1.4;
      v.vz -= (dz / d) * into * 1.4;
      rideBump(v, -into, a - (dx / d) * v.r, b - (dz / d) * v.r);
      if (v.drift && into < -4) v.drift = 0;
      if (!flying && -(s * dx + c * dz) / d > 0.5) {
        if (!(v.wall > 0)) {
          const l = turnTo(rotY, Math.atan2(dz, -dx)),
            k = turnTo(rotY, Math.atan2(-dz, dx));
          v.along = Math.abs(v.st) > 0.3 ? (l * v.st < 0 ? l : k) : Math.abs(l) < Math.abs(k) ? l : k;
          v.along += rotY + Math.sign(v.along) * 0.12;
        }
        v.wall = 0.4;
      }
    }
    if (!flying) rotY += clamp(((dx * c - dz * s) / (o || 1)) * 0.55, -0.12, 0.12); // glance off: the nose turns along the wall
  }
}
function rideShore(v, q, dt) {
  // a jet ski slides back into the water instead of climbing the beach
  const s = Math.sin(rotY),
    c = Math.cos(rotY),
    x = q.x + s * 0.4,
    z = q.z + c * 0.4,
    g = groundH(x, z);
  if (g < -0.72 || (flying && q.y > g + 0.2)) {
    v.beach = 0;
    return;
  }
  let nx = groundH(x - 0.8, z) - groundH(x + 0.8, z),
    nz = groundH(x, z - 0.8) - groundH(x, z + 0.8);
  const l = Math.hypot(nx, nz);
  if (l < 0.02) {
    v.beach = (v.beach || 0) + dt;
    if (v.beach > 1.2) rideDunk(v);
    return;
  }
  nx /= l;
  nz /= l;
  const into = v.vx * nx + v.vz * nz,
    deep = clamp((g + 0.72) / 0.3, 0, 1);
  if (into < 0) {
    v.vx -= nx * into * Math.min(1, deep + 0.3);
    v.vz -= nz * into * Math.min(1, deep + 0.3);
  }
  v.vx += nx * 9 * deep * dt;
  v.vz += nz * 9 * deep * dt;
  rotY += turnTo(rotY, Math.atan2(nx, nz)) * ease(1.6 * deep, dt);
}
function rideAside(v, dt) {
  // people hop out of the way, and the vehicle slows down for them
  const p = RIG.position,
    vx = v.vx,
    vz = v.vz,
    sp = v.sp;
  for (const w of people.awake) {
    if (w.side0 === undefined) w.side0 = w.side;
    const dx = w.x - p.x,
      dz = w.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > 9) {
      if (d < 40 && w.side !== w.side0) w.side += (w.side0 - w.side) * ease(1, dt);
      continue;
    }
    if (w.pts) {
      const [ax, az] = along(w, w.d);
      w.stale = Math.hypot(ax - w.x, az - w.z) > 4;
      if (w.stale) continue;
    }
    if (sp < 1.5 || flying) continue;
    const when = (dx * vx + dz * vz) / (sp * sp),
      miss = (dx * vz - dz * vx) / sp;
    if (when < 0 || when > 1.1 || Math.abs(miss) > 1.35) continue;
    const m = miss < 0 ? -1 : 1,
      ax = (vz / sp) * m * 4.4 * dt,
      az = (-vx / sp) * m * 4.4 * dt;
    if (w.pts && !w.person) {
      const f = w.ry || 0;
      w.side = clamp(w.side + ax * Math.cos(f) - az * Math.sin(f), -1.9, 1.9);
      w.d += (ax * Math.sin(f) + az * Math.cos(f)) * w.dir;
      w.wave = Math.max(w.wave, 0.9);
    }
    if (when < 0.5 && Math.abs(miss) < 0.8 && sp > 3) {
      const k = 1 - ease(5, dt);
      v.vx *= k;
      v.vz *= k;
      if (!v.beep || v.beep < performance.now()) {
        v.beep = performance.now() + 1200;
        if (v.kind !== "skate") {
          tone(520, 0.1, { v: 0.08, type: "square" });
          tone(660, 0.14, { v: 0.08, type: "square", at: 0.1 });
        }
      }
    }
  }
}
function rideDunk(v) {
  if (v.dunk > 0) return;
  const p = RIG.position;
  v.dunk = 1.15;
  FX.splash(p.x, SEA_Y, p.z, 1);
  SFX.splash();
  if (v.air > 0.7) COMBO.add("Big splash", 150);
  v.vx = v.vz = 0;
  speed = v.sp = 0;
  v.drift = 0;
}
function rideRescue(v, dt) {
  // sink for a moment, then back to the last good place
  const p = RIG.position,
    was = v.dunk;
  v.dunk -= dt;
  flying = false;
  vy = 0;
  p.y += ((v.dunk > 0.8 ? -1.15 : -0.75) - p.y) * ease(6, dt);
  speed = v.sp = 0;
  rideCalm(v, dt);
  if (was > 0.42 && v.dunk <= 0.42) $("fade").classList.add("on");
  if (v.dunk > 0) return;
  [p.x, p.z, rotY] = v.safe;
  const D = landDist(p.x, p.z);
  if (!v.sea && D < 12) {
    rotY = Math.atan2(landDist(p.x + 2, p.z) - D, landDist(p.x, p.z + 2) - D);
    p.x += Math.sin(rotY) * 1.5;
    p.z += Math.cos(rotY) * 1.5;
    ridePush(p, 1, v.r + 0.2);
  } // turn away from the water
  heading = v.ry = rotY;
  p.y = rideFloor(p.x, p.z, v.safeY + 0.3, v.sea) + 0.5;
  v.x = p.x;
  v.y = p.y;
  v.z = p.z;
  v.sl = 0;
  flying = true;
  v.air = 0;
  v.beach = 0;
  view.az = rotY + Math.PI;
  camera(0, true);
  $("fade").classList.remove("on");
  tell("Back on dry land");
  if (v.sea) tell("Back in the water");
}
function rideCalm(v, dt) {
  walkW = 0;
  air = 0;
  squash *= 1 - ease(9, dt);
  stepAt = -9;
  v.in = Math.min(1, v.in + dt * 3.4);
} // no footsteps or walking legs while seated
const RAFT = [15.5, 88, 18]; // x, z, length of the landing raft
function rideLand(v, fall) {
  const p = RIG.position,
    S = Math.sin(rotY) * v.half,
    K = Math.cos(rotY) * v.half;
  flying = false;
  v.sl = clamp(
    (rideFloor(p.x + S, p.z + K, p.y + 0.3, v.sea) - rideFloor(p.x - S, p.z - K, p.y + 0.3, v.sea)) / (2 * v.half),
    -0.6,
    0.6,
  );
  v.susV -= Math.min(2.6, fall * 0.3);
  v.pitch = lerp(v.pitch, Math.atan(v.sl), 0.5); // the first wheel to touch turns it level
  const dir = Math.atan2(v.vx, v.vz),
    off = v.sp > 1 ? turnTo(rotY, dir) : 0,
    rev = Math.abs(off) > Math.PI * 0.62,
    miss = rev ? Math.PI - Math.abs(off) : Math.abs(off),
    turns = Math.round(Math.abs(v.turned) / Math.PI);
  if (rev) {
    v.yaw += turnTo(dir, rotY);
    rotY = dir;
  }
  if (v.air > 0.35 || turns) {
    if (miss > 0.75 || v.flip > 0.25) {
      v.wob = 1.4;
      const k = 0.6;
      v.vx *= k;
      v.vz *= k;
      SFX.no();
    } else {
      if (turns) COMBO.add(`${turns * 180} spin`, turns * 120);
      if (v.air > 0.8 && Math.abs(p.x - RAFT[0]) < 4.5 && Math.abs(p.z - RAFT[1]) < RAFT[2] / 2) COMBO.add("Raft landing", 500);
      if (v.air > 0.95) COMBO.add("Big air", Math.round(v.air * 100));
      if (!rev && Math.abs(off) > 0.02) rotY += off * 0.8;
    }
  }
  v.flip = 0;
  v.turned = 0;
  if (fall > 3) {
    v.sea
      ? (FX.splash(p.x, p.y, p.z, Math.min(1, fall / 12)), SFX.splash())
      : (FX.puff(p.x, p.y, p.z, { n: Math.min(10, Math.round(fall * 1.2)), size: 0.15 }), SFX.land(clamp(fall / 14, 0.1, 1)));
    FX.shake(Math.min(0.5, (fall - 3) / 24));
  }
  if (v.wants && Math.sign(v.st) === v.wants && v.slip) {
    v.drift = v.wants;
    v.charge = 0;
  }
  v.wants = 0;
  v.air = 0;
}
function rideMove(v, dt, I) {
  const p = RIG.position;
  if (v.dunk > 0) return rideRescue(v, dt);
  rideCalm(v, dt);
  if (Math.abs(speed - v.sp) > 0.05) {
    const m = v.sp > 0.01 ? speed / v.sp : 0;
    v.vx *= m;
    v.vz *= m;
  } // someone else changed Emma's speed
  v.st += (Math.sign(I.x) * Math.abs(I.x) ** 1.25 - v.st) * ease(Math.abs(I.x) > Math.abs(v.st) ? 9 : 14, dt);
  v.back = I.go && I.y > 0.8;
  v.gas = !I.go || v.back ? 0 : I.y < -0.1 ? Math.max(0.6, I.push) : 0.75;
  if (boost > v.boost + 0.2 && !flying) {
    FX.kick(8);
    v.charge = 0;
  }
  v.boost = boost;
  if (v.grind) return rideGrind(v, dt, v.st);
  if (flying) rideInAir(v, dt);
  else rideOnGround(v, dt, !v.sea && p.y < -0.3);
  if (v.wall > 0 && !flying) ridePullAway(v, dt);
  rideUnstick(v, dt, p);
  v.sp = Math.hypot(v.vx, v.vz);
  rideAside(v, dt);
  v.sp = Math.hypot(v.vx, v.vz);
  rideSweep(v, dt, p);
  rideStayOnMap(v, dt, p);
  v.sp = speed = Math.hypot(v.vx, v.vz);
  heading = v.ry = rotY;
  v.x = p.x;
  v.y = p.y;
  v.z = p.z;
  walked += speed * dt;
  v.f = v.vx * Math.sin(rotY) + v.vz * Math.cos(rotY);
  rideShove(v);
  rideView(v, dt);
  rideFeel(v, dt);
  rideSafe(v, dt, p);
}
// Engine, brakes, steering and tyres. f: speed along the nose, l: speed sideways
function rideOnGround(v, dt, wet) {
  const { st, gas } = v,
    top = v.top * (boost > 0 ? 1.38 : 1) * (wet ? 0.35 : 1);
  let s = Math.sin(rotY),
    c = Math.cos(rotY),
    f = v.vx * s + v.vz * c,
    l = v.vx * c - v.vz * s;
  if (v.back) f = f > 0.3 ? Math.max(0.2, f - v.brake * dt) : Math.max(-3.2, f - 6 * dt);
  else if (gas && f < top * gas) f += v.acc * (boost > 0 ? 2.4 : 1) * clamp((top * gas - f) / (top * 0.3), 0.12, 1) * dt;
  else if (!gas) f *= 1 - ease(v.drag, dt);
  if (f > top) f -= (f - top) * ease(v.sl < -0.06 && v.slope > 0.9 ? 0.12 : 1.5, dt);
  if (wet) f *= 1 - ease(2, dt);
  f = clamp(f - 9.8 * v.slope * v.sl * dt, -6, v.max * (boost > 0 ? 1.15 : 1));
  if (v.slip) rideDrift(v, dt, f);
  const w =
    (v.drift
      ? v.drift * (0.72 + 0.72 * st * v.drift) * v.turn * 1.16
      : st * v.turn * (1 - 0.32 * clamp(Math.abs(f) / v.top, 0, 1))) * clamp((f + (gas ? 1.1 : 0)) / 3, -1, 1);
  rotY -= w * dt;
  v.rate += (w - v.rate) * ease(12, dt);
  // the speed keeps its old direction; the tyres bend it round, and most of the sideways part becomes forward speed
  const X = s * f + c * l,
    Z = c * f - s * l;
  s = Math.sin(rotY);
  c = Math.cos(rotY);
  f = X * s + Z * c;
  l = X * c - Z * s;
  const m = l * Math.exp(-(v.drift ? v.slip : v.grip) * dt);
  f = Math.sign(f || 1) * Math.sqrt(f * f + (l * l - m * m) * (v.drift ? 0.96 : 0.85));
  l = m;
  if (v.drift) {
    const k = Math.min(1, top / Math.hypot(f, l));
    f *= k;
    l *= k;
  }
  v.vx = s * f + c * l;
  v.vz = c * f - s * l;
}
// Drifting: held by the button or started by a hop, it ends when you steer straight again and pays out a boost
function rideDrift(v, dt, f) {
  const { st } = v;
  if (!v.drift && v.hold && Math.abs(st) > 0.25 && f > 5) {
    v.drift = Math.sign(st);
    v.charge = 0;
  }
  if (!v.drift) return;
  v.charge += dt * (0.65 + 0.6 * Math.max(0, st * v.drift));
  if (f >= 4 && st * v.drift >= (v.hold ? -0.75 : 0.12)) return;
  const n = v.charge > 2.1 ? 3 : v.charge > 1.25 ? 2 : v.charge > 0.6 ? 1 : 0;
  v.drift = 0;
  if (!n) return;
  boost = [0, 0.55, 1, 1.6][n];
  SFX.boost();
  FX.kick(6 + n * 2);
  COMBO.add("Drift", n * 50);
}
function rideInAir(v, dt) {
  const { st } = v,
    want = st * v.spin * (v.kind === "skate" || (Math.abs(st) > 0.5 && v.air + dt > 0.4) ? 1 : 0.35);
  v.air += dt;
  v.rate += (want - v.rate) * ease(Math.abs(want) > 0.1 ? 8 : 3, dt);
  if (Math.abs(st) < 0.15 && v.air > 0.15) {
    const o = turnTo(rotY, Math.atan2(v.vx, v.vz)),
      to = Math.abs(o) > Math.PI / 2 ? turnTo(rotY + Math.PI, Math.atan2(v.vx, v.vz)) : o;
    rotY += to * ease(5, dt);
  } // stick released: line up for the landing
  rotY -= v.rate * dt;
  v.turned += v.rate * dt;
  vy -= v.g * dt;
  if (v.flip <= 0) return;
  v.flip -= dt / 0.5;
  if (v.flip > 0) return;
  v.flip = 0;
  COMBO.add(v.flipKind, v.kind === "skate" ? 100 : 80);
}
// Stopped by a wall: swing round along it and pull away
function ridePullAway(v, dt) {
  v.wall -= dt;
  if (!v.gas) return;
  rotY += clamp(turnTo(rotY, v.along), -4.6 * dt, 4.6 * dt);
  if (v.sp >= 7) return;
  v.vx += Math.sin(v.along) * 16 * dt;
  v.vz += Math.cos(v.along) * 16 * dt;
}
// Pushing but going nowhere: bounce back and try another angle. Wedged for good: lift it to the closest open spot
function rideUnstick(v, dt, p) {
  const pushing = (v.gas || v.back) && !flying && !(race.on && race.t < 0);
  if (!pushing || Math.hypot(p.x - v.stopX, p.z - v.stopZ) > 0.4) {
    v.still = 0;
    v.stopX = p.x;
    v.stopZ = p.z;
    return;
  }
  if ((v.still += dt) <= 0.6) return;
  v.still = 0;
  v.out = -v.out;
  v.tries = Math.hypot(p.x - v.wedgeX, p.z - v.wedgeZ) < 1.5 ? v.tries + 1 : 1;
  v.wedgeX = p.x;
  v.wedgeZ = p.z;
  const free = v.tries > 2 && rideSpot(v, 5, v.r + 0.3);
  if (free) {
    p.set(...free);
    v.tries = 0;
  }
  rotY += v.out * (0.35 + Math.random() * 0.5);
  const w = v.back ? 4 : -4;
  v.vx = Math.sin(rotY) * w;
  v.vz = Math.cos(rotY) * w;
}
// Along the path of this frame in pieces of at most 0.2 m: walls, the ground, edges, crests, water and landings
function rideSweep(v, dt, p) {
  const n = Math.max(1, Math.ceil((Math.max(v.sp, Math.abs(vy)) * dt) / 0.2)),
    h = dt / n,
    q = rideQ;
  q.x = p.x;
  q.y = p.y;
  q.z = p.z;
  for (let i = 0; i < n && v.dunk <= 0; i++) {
    q.x += v.vx * h;
    q.z += v.vz * h;
    if (flying) q.y += vy * h;
    rideCollide(v, q);
    if (v.sea) rideShore(v, q, h);
    const C = rideFloor(q.x, q.z, q.y + 0.16, v.sea);
    if (flying) {
      if (rideFall(v, q, p, C)) break;
    } else if (!v.sea && C < -0.95 && C >= q.y - 0.28 - Math.abs(v.sl) * v.sp * h) {
      rideDunk(v);
      break;
    } else rideRoll(v, q, C, h);
  }
  p.set(q.x, q.y, q.z);
}
// In the air at height q.y above a floor at C. True when this frame's path ends here
function rideFall(v, q, p, C) {
  if (vy <= 0 && RAILS.length && rideCatch(v, q)) return true;
  if (q.y <= C && vy <= Math.max(0, v.sp * v.sl) + 0.5) {
    if (!v.sea && C < -0.95) {
      q.y = C;
      rideDunk(v);
      return true;
    }
    const fall = -vy + Math.max(0, v.sp * v.sl);
    q.y = C;
    vy = 0;
    p.set(q.x, q.y, q.z);
    rideLand(v, fall);
  } else if (!v.sea && q.y < -0.6 && C < -0.95) rideDunk(v);
  return false;
}
function rideTakeOff(v, q, h, up) {
  flying = true;
  vy = up;
  v.air = 0;
  v.turned = 0;
  q.y += vy * h;
}
// Wheels on a floor at C: over an edge or a crest it takes off, else it follows the slope
function rideRoll(v, q, C, h) {
  if (C < q.y - 0.28 - Math.abs(v.sl) * v.sp * h) return rideTakeOff(v, q, h, clamp(v.sp * v.sl, -4, 13));
  const s = Math.sin(rotY),
    c = Math.cos(rotY),
    F = v.half;
  let a = rideFloor(q.x + s * F, q.z + c * F, C + 0.3 + Math.max(0, v.sl) * F, v.sea),
    b = rideFloor(q.x - s * F, q.z - c * F, C + 0.3 + Math.max(0, -v.sl) * F, v.sea);
  if (a < C - 0.4 && v.sl > -0.3) a = C + (C - b);
  if (b < C - 0.4 && v.sl < 0.3) b = C - (a - C);
  const sl = clamp((a - b) / (2 * F), -1.3, 1.3),
    up = v.sp * v.sl;
  if (up - v.sp * sl > (v.sea ? 1.5 : 2.4) && up > 1) return rideTakeOff(v, q, h, Math.min(13, up));
  const jump = C - q.y - v.sl * v.sp * h;
  if (Math.abs(jump) > 0.07) v.sus -= clamp(jump, -0.2, 0.3);
  q.y = C;
  v.sl += (sl - v.sl) * ease(v.sea ? 9 : 26, h);
}
function rideStayOnMap(v, dt, p) {
  const B = journeys.bounds(p.x),
    X = clamp(p.x, B.x0 - 12, B.x0 + B.w + 16),
    Z = clamp(p.z, B.z0 - 4, B.z0 + B.d + 4);
  if (X === p.x && Z === p.z) return;
  p.x = X;
  p.z = Z;
  v.vx *= -0.4;
  v.vz *= -0.4;
  rotY += turnTo(rotY, Math.atan2(-p.x, -p.z)) * ease(3, dt);
  tell("Open sea. Turn back");
}
// Remember the last good place on the ground, for when the vehicle ends up in the water
function rideSafe(v, dt, p) {
  if ((v.tick += dt) <= 0.4 || flying) return;
  v.tick = 0;
  const d = landDist(p.x, p.z);
  if (v.sea ? d < -5 && p.y < 0 : d > 3.5 && p.y > -0.2 && Math.abs(v.sl) < 0.2) {
    v.safe = [p.x, p.z, rotY];
    v.safeY = p.y;
  }
}
const rideQ = { x: 0, y: 0, z: 0 };
function rideShove(v) {
  // toys and the football fly off the bumper
  const p = RIG.position;
  if (v.sp < 1) return;
  const s = v.vx / v.sp,
    c = v.vz / v.sp,
    x = p.x + s * v.half,
    z = p.z + c * v.half;
  TOYS.push(x, p.y + 0.25, z, v.r + 0.2, v.vx, v.vz, vy);
  const dx = ball.x - x,
    dz = ball.z - z,
    d = Math.hypot(dx, dz) || 1;
  if (d < v.r + 0.3 && Math.abs(ball.y - p.y) < 0.9) {
    ball.vx = v.vx * 1.25 + (dx / d) * 2;
    ball.vz = v.vz * 1.25 + (dz / d) * 2;
    ball.vy = 2.4 + v.sp * 0.16;
    ball.x += (dx / d) * 0.2;
    ball.z += (dz / d) * 0.2;
    SFX.kick();
  }
}
function rideView(v, dt) {
  // the camera swings in behind; after a drag it waits a moment
  if (fingers.size || performance.now() - view.touched < 900) return;
  const to = v.sp > 2.5 && v.f > 0 ? rotY + turnTo(rotY, Math.atan2(v.vx, v.vz)) * (flying ? 1 : 0.45) : (v.lastDir ?? rotY);
  if (!flying || v.sp > 2.5) v.lastDir = to;
  view.az += turnTo(view.az, (flying && v.sp <= 2.5 ? v.lastDir : to) + Math.PI) * ease(v.in < 1 ? 5 : 3.4, dt);
  view.el += ((v.fly ? 0.42 : v.sea ? 0.22 : 0.25) - view.el) * ease(1.2, dt);
}
function rideFeel(v, dt) {
  // springs, lean, dust, sparks and the engine note
  const p = RIG.position,
    fast = v.sp / v.top;
  v.susV += (-v.sus * 190 - v.susV * 17) * dt;
  v.sus = clamp(v.sus + v.susV * dt, -0.13, 0.1);
  const k = ease(9, dt);
  v.wheel += v.f * dt;
  if (DRAW[v.kind].wheels) rideChassis(v, dt);
  v.wob = Math.max(0, v.wob - dt * 2.2);
  v.yaw *= 1 - ease(9, dt);
  v.pitch +=
    ((flying ? clamp(Math.atan2(vy, Math.max(4, v.sp)), -0.55, 0.6) * 0.75 : Math.atan(v.sl)) - v.pitch) *
    ease(flying ? 5 : v.sea ? 7 : 22, dt);
  const side = flying || v.sea ? 0 : rideTilt(v);
  const lean = LEANS[v.kind] ? rideLean(v) : v.lean * (v.rate / v.turn) * clamp(fast * 1.6, 0, 1) * (v.drift ? 1.25 : 1);
  v.roll += ((flying ? -v.rate * 0.06 : lean) + side - v.roll) * k;
  v.tilt +=
    ((boost > 0 && !flying && v.kind !== "skate" ? { scooter: 0.5, kart: 0.1, jet: 0.2 }[v.kind] : v.sea ? fast * 0.1 : 0) -
      v.tilt) *
    ease(6, dt);
  const s = Math.sin(rotY),
    c = Math.cos(rotY),
    bx = p.x - s * v.half,
    bz = p.z - c * v.half;
  if ((v.puff = (v.puff || 0) - dt) < 0 && v.sp > 3) {
    v.puff = v.sea ? 0.05 : v.drift ? 0.06 : 0.16;
    if (v.sea) {
      if (!flying) FX.splash(bx - s * 0.3, p.y, bz - c * 0.3, 0.12 + fast * 0.22 + (v.drift ? 0.2 : 0));
    } else if (!flying) {
      if (p.y < -0.25) FX.splash(p.x, p.y + 0.1, p.z, 0.3);
      else if (v.drift || landDist(p.x, p.z) < 8 || rideDirt(p.x, p.z))
        FX.puff(bx, p.y + 0.05, bz, {
          n: v.drift ? 2 : 1,
          size: 0.08 + fast * 0.05,
          color: p.y > 0.6 && !rideDirt(p.x, p.z) ? "#d9d6e0" : "#d9bd8a",
        });
    }
    if (v.drift) {
      const col = SPARKS[v.charge > 2.1 ? 2 : v.charge > 1.25 ? 1 : 0];
      if (v.charge > 0.6) for (const e of [-1, 1]) FX.spark(bx + c * e * v.r, p.y + 0.08, bz - s * e * v.r, col, 2);
    }
  }
  if (!flying && (boost > 0 || fast > 1.05 || (v.charge > 0.6 && v.drift)))
    FX.trail(bx, p.y + 0.1, bz, v.drift ? SPARKS[v.charge > 2.1 ? 2 : v.charge > 1.25 ? 1 : 0] : v.sea ? "#ffffff" : v.paint);
  rideSing(v, fast);
}
// On two wheels one leans until weight and cornering balance. More than this and the body would scrape along the road.
const LEANS = { scooter: 0.6, skate: 0.45 },
  rideLean = v => clamp(Math.atan((v.rate * v.sp) / 9.81), -LEANS[v.kind], LEANS[v.kind]);
// How far the front wheel turns for the bend that it drives, and how far the body dives under the brakes
function rideChassis(v, dt) {
  const W = DRAW[v.kind].wheels,
    long = W[W.length - 1][2] - W[0][2],
    f = Math.abs(v.f) > 0.1 ? v.f : 0.1,
    slide = v.drift ? Math.atan((v.vx * Math.cos(rotY) - v.vz * Math.sin(rotY)) / f) : 0, // in a drift it points where they go
    bend = clamp(Math.atan((long * v.rate) / f) - slide, -0.55, 0.55);
  v.steer += (lerp(v.st * 0.42, bend, flying ? 0 : smooth(0.5, 3, Math.abs(v.f))) - v.steer) * ease(14, dt);
  const push = dt > 0 ? (v.f - (v.fWas ?? v.f)) / dt : 0;
  v.fWas = v.f;
  v.dive += ((flying ? 0 : clamp(-push * 0.004, -0.05, 0.08)) - v.dive) * ease(8, dt);
}
const rideDirt = (x, z) => (x < -47 || x > 47 || Math.abs(z) > 41 ? pathDist(x, z)[0] < 0 : false);
function rideTilt(v) {
  const p = RIG.position,
    s = Math.sin(rotY) * 0.3,
    c = Math.cos(rotY) * 0.3;
  return (
    clamp((rideFloor(p.x + c, p.z - s, p.y + 0.2) - rideFloor(p.x - c, p.z + s, p.y + 0.2)) / 0.6, -0.35, 0.35) *
    (v.kind === "kart" ? 1 : 0.35)
  );
}

// ---------- grinding on rails ----------
function rideCatch(v, q) {
  if (v.kind !== "skate") return false;
  for (const R of RAILS) {
    if (R.kind === "zip") continue;
    for (let i = 1; i < R.pts.length; i++) {
      const a = R.pts[i - 1],
        b = R.pts[i],
        dx = b[0] - a[0],
        dz = b[2] - a[2],
        L = Math.hypot(dx, dz),
        u = ((q.x - a[0]) * dx + (q.z - a[2]) * dz) / (L * L);
      if (u < 0 || u > 1 || Math.hypot(q.x - a[0] - dx * u, q.z - a[2] - dz * u) > 0.7) continue;
      const y = lerp(a[1], b[1], u);
      if (q.y > y + 0.1 || q.y < y - 0.3) continue;
      const dir = v.vx * dx + v.vz * dz > 0 ? 1 : -1;
      v.grind = { R, i, u, dir, t: 0 };
      v.sp = Math.max(5.5, v.sp);
      v.flip = 0;
      flying = false;
      SFX.snap();
      return true;
    }
  }
  return false;
}
function rideGrind(v, dt, st) {
  const g = v.grind,
    p = RIG.position,
    P = g.R.pts;
  let a = P[g.i - 1],
    b = P[g.i],
    L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  v.sp = clamp(v.sp - ((9.8 * (b[1] - a[1])) / L) * g.dir * dt, 4, 15);
  g.u += (g.dir * v.sp * dt) / L;
  if (g.u > 1 && g.i < P.length - 1) {
    g.i++;
    g.u = 0;
  } else if (g.u < 0 && g.i > 1) {
    g.i--;
    g.u = 1;
  }
  a = P[g.i - 1];
  b = P[g.i];
  const u = clamp(g.u, 0, 1),
    was = g.t;
  g.t += dt;
  p.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 0.02, lerp(a[2], b[2], u));
  const dir = Math.atan2((b[0] - a[0]) * g.dir, (b[2] - a[2]) * g.dir);
  v.vx = Math.sin(dir) * v.sp;
  v.vz = Math.cos(dir) * v.sp;
  rotY += turnTo(rotY, dir) * ease(12, dt);
  v.yaw += (0.5 * Math.sin(g.t * 5) * 0.4 + st * 0.5 - v.yaw) * ease(6, dt);
  v.sl = 0;
  flying = false;
  FX.spark(p.x, p.y + 0.05, p.z, "#ffe08a", 2);
  if (Math.floor(g.t / 0.3) !== Math.floor(was / 0.3)) COMBO.add("Grind", 25);
  if (g.u < 0 || g.u > 1) {
    v.grind = null;
    flying = true;
    vy = 1.6;
    v.air = 0;
    v.turned = 0;
  }
  speed = v.sp;
  v.f = v.sp;
  heading = v.ry = rotY;
  v.x = p.x;
  v.y = p.y;
  v.z = p.z;
  rideView(v, dt);
  rideFeel(v, dt);
}

// ---------- the paper plane: glide from the lookout, trade height for speed ----------
function planeMove(v, dt, I) {
  const p = RIG.position;
  rideCalm(v, dt);
  if (v.air < 0.9) {
    v.sp = 10;
    vy = 3;
  } // Emma throws it off the hill
  flying = true;
  v.st += (I.x - v.st) * ease(5, dt);
  v.nose = (v.nose || 0) + ((I.go ? I.y : 0) * 0.55 - (v.nose || 0)) * ease(3, dt);
  v.rate = v.st * v.turn;
  rotY -= v.rate * dt;
  v.sp = clamp(v.sp + (-9.8 * Math.sin(v.nose) * 0.55 - (v.sp - 8.5) * 0.22 + (boost > 0 ? 8 : 0)) * dt, 4.5, 20);
  let lift = v.sp * Math.sin(v.nose) - 0.85 - Math.max(0, 6.5 - v.sp) * 1.1;
  for (const w of WINDS) if (Math.hypot(p.x - w.x, p.z - w.z) < w.r && p.y < w.top) lift += w.up || 4;
  vy += (lift - vy) * ease(4, dt);
  const q = rideQ;
  q.x = p.x + Math.sin(rotY) * v.sp * dt;
  q.z = p.z + Math.cos(rotY) * v.sp * dt;
  q.y = p.y + vy * dt;
  v.vx = Math.sin(rotY) * v.sp;
  v.vz = Math.cos(rotY) * v.sp;
  const x0 = q.x,
    z0 = q.z;
  ridePt.x = q.x;
  ridePt.z = q.z;
  pushOut(ridePt, q.y, 0.45);
  const hit = Math.hypot(ridePt.x - x0, ridePt.z - z0) > 0.01;
  if (hit) {
    rotY += turnTo(rotY, Math.atan2(ridePt.x - x0, ridePt.z - z0)) * 0.5;
    v.sp *= 0.8;
    rideBump(v, 4, q.x, q.z);
  }
  const B = journeys.bounds(p.x);
  p.set(ridePt.x, Math.min(q.y, p.x > 700 ? 400 : 26), ridePt.z);
  p.x = clamp(p.x, B.x0 + 8, B.x0 + B.w - 8);
  p.z = clamp(p.z, B.z0 + 6, B.z0 + B.d - 6);
  v.sp = speed = Math.max(4, v.sp);
  heading = v.ry = rotY;
  v.x = p.x;
  v.y = p.y;
  v.z = p.z;
  v.f = v.sp;
  v.air += dt;
  v.wob = Math.max(0, v.wob - dt * 2);
  const k = ease(5, dt);
  v.roll += (v.rate * 0.6 - v.roll) * k;
  v.pitch += (Math.atan2(vy, v.sp) - v.pitch) * k;
  rideView(v, dt);
  for (const e of [-1, 1]) FX.trail(p.x + Math.cos(rotY) * e * 1.2, p.y + 0.2, p.z - Math.sin(rotY) * e * 1.2, "#ffffff");
  rideSing(v, v.sp / 13);
  const g = floorAt(p.x, p.z, p.y);
  if (v.air < 1) return;
  if (g < -0.5 && p.y < -0.25) {
    if (v.air > 6) COMBO.add("Long glide", Math.round(v.air * 20));
    FX.splash(p.x, SEA_Y, p.z, 0.7);
    SFX.splash();
    planeEnd(v);
  } else if (p.y < g + 0.12) {
    p.y = g;
    if (v.air > 6) COMBO.add("Long glide", Math.round(v.air * 20));
    FX.puff(p.x, p.y, p.z, { n: 8, size: 0.16 });
    DRIVE.leave();
    rideHome(v);
  }
}
function planeEnd(v) {
  if (rounds.mine) return DRIVE.leave(); // game/races.js throws it again
  // down in the sea: a quick fade, then the nearest beach
  const p = RIG.position;
  let best = null;
  for (let r = 3; r < 90 && !best; r += 3)
    for (let i = 0; i < 16; i++) {
      const x = p.x + Math.sin((i / 16) * TAU) * r,
        z = p.z + Math.cos((i / 16) * TAU) * r;
      if (landDist(x, z) > 6 && floorAt(x, z, 9) < 2.2) {
        best = [x, z];
        break;
      }
    }
  DRIVE.leave();
  rideHome(v);
  if (best) p.set(best[0], groundH(...best), best[1]);
  flying = false;
  speed = vy = 0;
  view.az = rotY + Math.PI;
  camera(0, true);
  tell("Washed ashore");
}

// ---------- how Emma sits and stands ----------
const rideMix = (P, a, sx, sz, ex, ez, curl = 0.8) => {
  for (const k of ["L", "R"]) {
    const s = k === "L" ? -1 : 1;
    mixArm(P.arms[k], { sx, sz: s * sz, ex, ez: -s * ez, hy: 0, curl, thumb: 0.7 }, a);
  }
};
const rideLegs = (P, a, hx, kx, hz) => {
  for (const k of ["L", "R"]) {
    const L = P.legs[k],
      s = k === "L" ? -1 : 1;
    L.hx = lerp(L.hx, hx, a);
    L.kx = lerp(L.kx, kx, a);
    L.hz = lerp(L.hz, s * hz, a);
    L.hy = lerp(L.hy, 0, a);
  }
};
function ridePose(v, P, t, dt, { flying, pushes } = ME) {
  const a = smooth(0, 1, v.in),
    st = v.st,
    fast = clamp(v.sp / v.top, 0, 1.3),
    dip = Math.max(0, -v.sus) * 3;
  P.y += (v.seat || 0) * a;
  P.smile = Math.max(P.smile, 0.7 + fast * 0.3);
  if (v.kind === "skate") {
    const crouch = clamp(0.28 + dip + (flying ? 0.55 : 0) + (v.sp > 9 ? 0.35 : 0) + (v.grind ? 0.3 : 0), 0, 1.1),
      push = !flying && !v.grind && pushes && v.sp < v.top * 0.93 && v.sl > -0.08 ? 1 : 0;
    v.kick = (v.kick || 0) + (push - (v.kick || 0)) * ease(6, dt);
    v.kickP = (v.kickP || 0) + dt * 6.4;
    P.y += 0.115 * a - (1 - Math.cos(crouch * 0.8)) * 0.16 + (v.flip > 0 ? 0.05 : 0);
    rideLegs(P, a, -crouch * 0.75, crouch * 1.5, 0.3);
    const sw = Math.sin(v.kickP) * v.kick,
      B = P.legs.R;
    B.hz += (0.12 + sw * 0.5) * v.kick * -0.6;
    B.hx += sw * 0.25 * v.kick;
    B.kx *= 1 - 0.5 * v.kick; // the back foot pushes
    P.lean += 0.1 * crouch + 0.1;
    P.headY += -1.02 * a;
    const w = Math.sin(t * 9) * 0.3 * Math.min(1, v.wob);
    mixArm(P.arms.L, { sx: -0.2 - st * 0.3, sz: -(1.05 + 0.35 * crouch + w), ex: -0.35, ez: 0.2, curl: 0.2 }, a);
    mixArm(P.arms.R, { sx: -0.2 + st * 0.3, sz: 1.05 + 0.35 * crouch - w, ex: -0.35, ez: -0.2, curl: 0.2 }, a);
    P.hipRoll += w * 0.3;
  } else if (v.kind === "kart") {
    rideLegs(P, a, -1.42, 0.42, 0.16);
    rideMix(P, a, -1.02, 0.02, -0.42, 0.16, 1.15);
    P.lean += -0.1 * a;
    P.twist += st * 0.16;
    P.headY += -st * 0.34;
    P.headZ += -st * 0.1;
    P.arms.L.sx += -v.steer * 0.48;
    P.arms.R.sx += v.steer * 0.48;
  } else if (v.fly) {
    rideLegs(P, a, -1.3, 0.5, 0.1);
    rideMix(P, a, -0.7, 0.5, -0.3, 0.1);
    P.lean += 0.1;
    P.headY += -st * 0.3;
  } else {
    const sea = v.kind === "jet";
    rideLegs(P, a, sea ? -1.05 : -1.28, sea ? 1.25 : 1.3, sea ? 0.42 : 0.1);
    rideMix(P, a, -1.32, 0.16, -0.06, 0.06, 1.15);
    P.lean += (0.13 + 0.12 * fast + dip * 0.2) * a;
    P.headX += -0.08 * fast;
    P.headY += -st * 0.36;
    const bars = sea ? st * 0.42 : v.steer; // the hands go with the handlebar: one forward, one back, both to the side
    P.arms.L.sx += -bars * 0.38;
    P.arms.R.sx += bars * 0.38;
    P.arms.L.sz += bars * 0.6;
    P.arms.R.sz += bars * 0.6;
    P.twist += bars * 0.24;
  }
  if (v.kind !== "skate" && v.flip > 0) {
    const j = Math.sin(v.flip * Math.PI);
    mixArm(P.arms.L, { sx: -0.2, sz: -2.3, ex: -0.3, ez: -0.2, curl: 0 }, j);
    mixArm(P.arms.R, { sx: -0.2, sz: 2.3, ex: -0.3, ez: 0.2, curl: 0 }, j);
    P.eyes = j > 0.5 ? "happy" : P.eyes;
  }
}

// ---------- drawing the one Emma is on ----------
const RP = {
  q: new THREE.Quaternion(),
  g: new THREE.Quaternion(),
  e: new THREE.Euler(0, 0, 0, "YXZ"),
  a: V3(0, 0, 0),
  b: V3(0, 0, 0),
  m: new THREE.Matrix4(),
  geo: {},
};
function rideGeo(kind, part, paint) {
  const key = kind + part + paint;
  return (
    RP.geo[key] ||
    (RP.geo[key] = geoOf(b => {
      const D = DRAW[kind];
      if (part === "wheel") for (const w of D.wheels.slice(0, 1)) rideWheel(b, 0, 0, 0, 1, w[4] / w[3], D.hub);
      else if (part !== "whole") D[part](b, paint);
      else {
        D.body(b, paint);
        if (D.steer) {
          b.at(...D.pivot, 0);
          D.steer(b, paint);
          b.at(0, 0, 0, 0);
        }
        for (const w of D.wheels || []) rideWheel(b, w[0], w[1], w[2], w[3], w[4], D.hub);
      }
    }))
  );
}
const rideMesh = g => {
  const m = new THREE.Mesh(g, RIDE_MAT);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
// A ridden vehicle is drawn in pieces that move; parked ones are a single piece.
function rideModel(kind, paint) {
  const D = DRAW[kind],
    body = rideMesh(rideGeo(kind, "body", paint)),
    model = { body };
  if (D.steer) {
    model.steer = rideMesh(rideGeo(kind, "steer", paint));
    model.steer.position.set(...D.pivot);
    body.add(model.steer);
  }
  if (D.wheels) {
    const w = (model.wheels = new THREE.InstancedMesh(rideGeo(kind, "wheel", ""), RIDE_MAT, D.wheels.length));
    w.castShadow = true;
    w.frustumCulled = false;
    model.travel = D.wheels.map(() => 0);
    body.add(w);
  }
  scene.add(body);
  return model;
}
function rideParts(v) {
  if (RP.now) {
    scene.remove(RP.now.body);
    if (RP.now.wheels) RP.now.wheels.dispose();
    if (RP.v.mesh) RP.v.mesh.visible = true;
    RP.now = null;
  }
  if (!v) return;
  RP.v = v;
  RP.now = rideModel(v.kind, v.paint);
  if (v.mesh) v.mesh.visible = false;
}
// Turns the handlebar and the wheels, and lets each wheel find the floor
function rideTurn(now, v, dt, who) {
  const { e } = RP,
    D = DRAW[v.kind],
    turned = v.sea ? v.st * 0.42 : v.steer;
  if (now.steer) now.steer.rotation.set(0, v.kind === "kart" ? 0 : -turned, v.kind === "kart" ? turned * 2.6 : 0);
  if (!now.wheels) return;
  D.wheels.forEach((w, i) => {
    RP.m.compose(
      tmp.set(w[0], w[1] + wheelTravel(now, v, w, i, dt, who), w[2]),
      quat.setFromEuler(e.set((v.wheel / w[3]) % TAU, w[5] ? -turned : 0, 0, "YXZ")),
      siz.setScalar(w[3]),
    );
    now.wheels.setMatrixAt(i, RP.m);
  });
  now.wheels.instanceMatrix.needsUpdate = true;
}
ON.draw.push((dt, t) => {
  const v = DRIVE.now;
  if (!v || !v.k || !RP.now) return;
  const p = RIG.position,
    R = EMMA.root,
    { q, g, e, a, b, now } = RP,
    wob = Math.sin(t * 26) * 0.09 * Math.min(1, v.wob),
    e1 = 1 - smooth(0, 1, v.in),
    D = DRAW[v.kind],
    board = v.kind === "skate", // no springs: Emma's knees do that work, and he leans further than his board
    lift = board
      ? (v.grind ? 0.02 : 0)
      : v.sus + (v.fly ? 0.12 : 0) + (v.kind === "scooter" ? D.wheels[0][4] * 0.5 * Math.abs(Math.sin(v.roll)) : 0),
    nose = v.tilt * (v.kind === "scooter" ? 0.85 + 0.15 * Math.sin(t * 9) : 1);
  g.setFromEuler(e.set(v.dive - v.pitch, rotY + v.yaw, v.roll + wob, "YXZ"));
  q.setFromEuler(e.set(v.dive - v.pitch - nose, rotY + v.yaw, v.roll + wob, "YXZ"));
  b.set(0, 0, -v.half);
  a.copy(b).applyQuaternion(g);
  b.applyQuaternion(q);
  a.sub(b);
  a.y += lift; // a wheelie turns round the back wheel
  now.body.position.copy(p).add(a);
  now.body.quaternion.copy(q);
  R.position.copy(a);
  if (v.sit) R.position.add(b.set(0, 0, v.sit).applyQuaternion(q));
  if (e1 > 0) {
    R.position.x += v.from[0] * e1;
    R.position.z += v.from[2] * e1;
    R.position.y += v.from[1] * e1 + Math.sin(v.in * Math.PI) * 0.35;
  }
  R.quaternion.copy(q);
  if (board) {
    now.body.quaternion.setFromEuler(e.set(-v.pitch, rotY + v.yaw, clamp(v.roll + wob, -0.12, 0.12), "YXZ"));
    R.quaternion.multiply(quat.setFromAxisAngle(UP, 1.18));
    if (v.flip > 0) {
      const u = (1 - v.flip) * TAU;
      now.body.position.y += Math.sin(v.flip * Math.PI) * 0.16;
      now.body.quaternion.multiply(
        quat.setFromAxisAngle(v.flipKind === "Shove-it" ? UP : RP.z, v.flipKind === "Heelflip" ? -u : u),
      );
      R.position.y += Math.sin(v.flip * Math.PI) * 0.2;
    }
  }
  rideTurn(now, v, dt, { flying, at: p });
  shade.visible = shade.visible && !v.sea;
  shade.scale.multiplyScalar(v.kind === "skate" ? 1.1 : 1.9);
});
RP.z = V3(0, 0, 1);
// The springs hold each wheel on the floor under it, whatever the body does: up to 16 cm up into the body and 5 cm down
function wheelTravel(now, v, w, i, dt, { flying, at: { y: floor } }) {
  const { a } = RP,
    { position: at, quaternion: q } = now.body,
    [x, y, z, r, wide] = w;
  let to = -0.05;
  if (!flying) {
    const side = a.set(1, 0, 0).applyQuaternion(q).y,
      up = a.set(0, 1, 0).applyQuaternion(q).y,
      low = (r * Math.sqrt(1 - side * side) + (wide / 2) * Math.abs(side)) / Math.cos(v.pitch);
    a.set(x, y, z).applyQuaternion(q).add(at);
    to = clamp((rideFloor(a.x, a.z, floor + 0.3) + low - a.y) / Math.max(0.5, up), -0.05, 0.16);
  }
  const was = now.travel[i];
  return (now.travel[i] = to > was ? to : was + (to - was) * ease(30, dt));
}

// ---------- every frame, on foot too ----------
const waveSlope = (o, dx, dz) => Math.atan((seaAt(o.x + dx, o.z + dz) - seaAt(o.x - dx, o.z - dz)) / 2);
ON.step.push(() => {
  const v = DRIVE.now,
    p = RIG.position;
  if (v && v.k && (riding || dance.on || (action && action !== WAVE))) DRIVE.leave();
  for (const o of RIDES) {
    if (o === DRIVE.now) continue;
    const d = Math.hypot(o.x - p.x, o.z - p.z);
    if (o.away && d > 22) rideHome(o);
    if (!o.mesh) continue;
    o.mesh.visible = d < RN + 14;
    o.mesh.castShadow = d < 24;
    if (!o.mesh.visible) continue;
    if (o.sea) {
      // it lies on the wave: as steep along and across as the water under it
      const s = Math.sin(o.ry),
        c = Math.cos(o.ry);
      o.mesh.position.y = seaAt(o.x, o.z);
      o.mesh.rotation.set(-waveSlope(o, s, c), o.ry, waveSlope(o, c, -s), "YXZ");
    } else if (!DRIVE.now && !flying && d < 0.5 && d > 0.01 && Math.abs(o.y - p.y) < 0.6) {
      p.x += ((p.x - o.x) / d) * (0.5 - d);
      p.z += ((p.z - o.z) / d) * (0.5 - d);
    }
  }
});
const RIDE_ICON = {
  drift: "M3 20C3 12 7 8 13 8V3l8 7.500-8 7.500v-5c-4.500 0-7.500 2-10 7z",
  off: "M12 16 5 9h4.400V3h5.200v6H19zM4 18h16v3H4z",
};
ON.setup.push(() => {
  for (const v of RIDES) {
    v.y = rideFloor(v.x, v.z, v.high || groundH(v.x, v.z) + 1, v.sea);
    v.mesh = rideMesh(rideGeo(v.kind, "whole", v.paint));
    scene.add(v.mesh);
    rideRest(v);
  }
  PAD.add({
    id: "drift",
    text: "Drift",
    icon: RIDE_ICON.drift,
    key: "ShiftLeft",
    when: () => !!(DRIVE.now && DRIVE.now.slip),
    down: () => {
      if (DRIVE.now) DRIVE.now.hold = true;
    },
    up: () => {
      if (DRIVE.now) DRIVE.now.hold = false;
    },
  });
  const chat = () => (speed < 5 && spotNow && spotNow.run && /^(Talk|Shop)/.test(spotNow.label) ? spotNow : null);
  PAD.add({
    id: "off",
    text: () => (chat() ? chat().label.split(" ")[0] : "Get off"),
    icon: RIDE_ICON.off,
    key: "KeyX",
    when: () => !!(DRIVE.now && DRIVE.now.k) && !rounds.mine,
    down: () => {
      const h = chat();
      if (h) h.run();
      else rideOff();
    },
  });
});

// ---------- engines ----------
function rideSing(v, fast) {
  // the note of the engine, the tyres when they slide, and the rail
  SFX.motor(v.kind, flying && v.kind === "skate" ? 0 : clamp(fast * ((INP.go && INP.y < 0.5) || v.sea ? 1 : 0.7), 0, 1));
  if (v.grind) return SFX.grind(clamp(v.sp / 15, 0, 1));
  const side = Math.abs(v.vx * Math.cos(rotY) - v.vz * Math.sin(rotY));
  if (!flying && !v.sea && (v.drift || side > 2)) SFX.skid(clamp(side / 7, v.drift ? 0.35 : 0, 1));
}

// ---------- where everything stands ----------
const RIDE_LANES = [
  [-79, 18, 1.57, 9, 14], [27, -51.5, -1.57, 9, 9], [15.5, 47, 0, 4, 9], [8, -49.5, -1.57, 9, 13], [72.5, -14, 3.14, 9, 13],
]; // x, z, heading, metres to keep free before and after
for (const [x, z, a, b, f] of RIDE_LANES)
  for (let d = -b; d <= f; d += 2.5) KEEP.push([x + Math.sin(a) * d, z + Math.cos(a) * d, 2]);
for (const u of [-3, 0, 3, 34, 37, 40]) KEEP.push([-82 + 0.887 * u, -28.5 - 0.462 * u, 2]);
PADS.push(
  [-86.6, 17.9, 1.57],
  [15.5, 29, 0],
  [15.5, 37.6, 0],
  [17.5, -49.5, -1.57],
  [80, -15.8, 1.57],
  [105, 25, -1.57],
  [72.5, -5.5, 3.14],
);
// Paint of the ramps: a and b the boards in turn, their sides and the bright edge.
const RAMP_PAINT = {
  wood: { a: "#c08a52", b: "#b07a44", side: "#8f6236", trim: "#ffc93c" },
  city: { a: "#3a86c8", b: "#3279b8", side: "#f1ebdf", trim: "#ffc93c" },
  neons: { a: "#2a2258", b: "#231c4c", side: "#1a1440", trim: "#ff4f9a", glow: ALWAYS },
  sea: { a: "#fff3dc", b: "#ff7a5c", side: "#ff7a5c", trim: "#ffc93c" },
};
function drawRamp(M, R, L, fine) {
  // boards across, solid sides, a bright edge and arrows that follow the curve
  const n = Math.max(4, Math.round(R.len / (fine ? 0.32 : 1))),
    W = R.w,
    H = (u, v) => R.top(u, v) - R.base,
    Z = v => (v - 0.5) * R.len,
    low = R.low ?? -0.4;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      y = H(0, a),
      Y = H(0, b),
      z = Z(a),
      e = Z(b);
    rideQuad(M, [-W, y, z], [-W, Y, e], [W, Y, e], [W, y, z], i % 2 ? L.a : L.b);
    for (const s of [-1, 1]) {
      const q = [[s * W, R.deck ? y - 0.16 : low, z], [s * W, y, z], [s * W, Y, e], [s * W, R.deck ? Y - 0.16 : low, e]];
      rideQuad(M, ...(s > 0 ? q : q.reverse()), L.side, 0, 0.8 + 0.12 * (i % 2));
    }
  }
  const y1 = H(0, 1),
    y0 = H(0, 0),
    B = R.deck ? 0.16 : y1 - low;
  rideQuad(M, [-W, y1 - B, Z(1)], [W, y1 - B, Z(1)], [W, y1, Z(1)], [-W, y1, Z(1)], L.side, 0, 0.75);
  if (!fine) return;
  if (R.deck || y0 > 0.1)
    rideQuad(
      M,
      [W, y0 - (R.deck ? 0.16 : y0 - low), Z(0)],
      [-W, y0 - (R.deck ? 0.16 : y0 - low), Z(0)],
      [-W, y0, Z(0)],
      [W, y0, Z(0)],
      L.side,
      0,
      0.75,
    );
  if (R.deck)
    for (let i = 0; i < n; i++)
      rideQuad(
        M,
        [W, H(0, i / n) - 0.16, Z(i / n)],
        [W, H(0, (i + 1) / n) - 0.16, Z((i + 1) / n)],
        [-W, H(0, (i + 1) / n) - 0.16, Z((i + 1) / n)],
        [-W, H(0, i / n) - 0.16, Z(i / n)],
        L.side,
        0,
        0.6,
      );
  const m = Math.ceil(R.len / 0.8);
  for (const s of [-1, 1])
    for (let i = 0; i < m; i++)
      M.beam(
        [s * W, H(0, i / m) + 0.02, Z(i / m)],
        [s * W, H(0, (i + 1) / m) + 0.02, Z((i + 1) / m)],
        0.045,
        L.glow || i % 2 ? L.trim : CREAM,
        { glow: L.glow || 0 },
      );
  if (R.plain) return;
  const k = Math.min(0.85, W * 0.6);
  for (let i = 1; i <= Math.round(R.len / 1.5); i++) {
    const v = i / (Math.round(R.len / 1.5) + 0.6),
      P = (u, d) => [u, H(0, clamp(v + d / R.len, 0, 1)) + 0.03, Z(v) + d];
    rideQuad(M, P(k, -0.3), P(k, -0.06), P(0, 0.4), P(0, 0.1), L.trim, L.glow || 0);
    rideQuad(M, P(0, 0.1), P(0, 0.4), P(-k, -0.06), P(-k, -0.3), L.trim, L.glow || 0);
  }
}
function layRamp(x, z, ry, w, len, h, L, o = {}) {
  const base = o.base ?? groundH(x - (Math.sin(ry) * len) / 2, z - (Math.cos(ry) * len) / 2) - 0.03,
    R = rampAdd(x, z, ry, w, len, base + (o.y0 || 0), base + h, { base, ...o });
  if (!R.deck) rampSolid(R, 5);
  else rampSolid(R, 0.1);
  put(
    x,
    z,
    ry,
    M => drawRamp(M, R, L, true),
    M => drawRamp(M, R, L, false),
    base,
  );
  return R;
}
function rampFlags(R, h, col) {
  const [x, z] = rampAt(R, 0, 1);
  put(
    x,
    z,
    R.ry,
    M => {
      for (const s of [-1, 1]) {
        M.beam([s * (R.w + 0.12), -1.5, -0.1], [s * (R.w + 0.12), h, -0.1], 0.035, CREAM);
        M.pane(0.55, 0.34, col, s * (R.w + 0.42), h - 0.36, -0.1);
        M.pane(0.55, 0.34, col, s * (R.w + 0.42), h - 0.36, -0.1, { ry: Math.PI });
      }
    },
    null,
    R.y1,
  );
}
// the big one: over the beach and out to sea, with a raft to land on
function bigJump() {
  const big = layRamp(15.5, 47.5, 0, 4.6, 9, 3.1, { ...RAMP_PAINT.city, a: "#ff6f61", b: "#f0604f" }),
    air = sign("BIG JUMP", { w: 384, h: 84, bg: "#14353f", fg: "#ffc93c" });
  {
    const [x, z] = rampAt(big, 0, 1);
    put(
      x,
      z,
      0,
      M => {
        for (const s of [-1, 1]) {
          M.beam([s * 2.5, -3.4, -0.2], [s * 2.5, 3.5, -0.2], 0.07, CREAM);
          M.beam([s * 2.5, -3.2, -0.2], [s * 2.5, -0.2, -2.6], 0.05, STEEL);
          M.blob(0.14, 0.14, 0.14, "#ffc93c", s * 2.5, 3.6, -0.2);
        }
        M.box(5, 0.95, 0.12, "#14353f", 0, 2.5, -0.2, { shade: 1 });
        M.sign(air, 4.6, 0.85, 0, 2.55, -0.27, { ry: Math.PI });
        M.sign(air, 4.6, 0.85, 0, 2.55, -0.13);
      },
      M => {
        M.box(5, 0.95, 0.12, "#14353f", 0, 2.5, -0.2);
      },
      big.y1,
    );
    for (const s of [-1, 1]) W3D.round(x + s * 2.5, z - 0.2, 0.1, 6, 0);
  }
  const [RX, RZ, RL] = RAFT;
  W3D.plat(RX, RZ, 9, RL, 0, 0.02);
  W3D.block(RX, RZ, 8.9, RL - 0.1, 0, -2, 0.02, false);
  const raft = (M, fine) => {
    M.box(9, 0.34, RL, "#a8743f", 0, -0.32, 0);
    for (let i = 0; i < RL; i++) M.floor(8.9, 0.94, i % 2 ? "#c99a5f" : "#b98450", 0, 0.025, (1 - RL) / 2 + i);
    if (!fine) return;
    for (const [r, c] of [[3.4, "#ff6f61"], [2.5, CREAM], [1.6, "#ff6f61"], [0.7, "#ffc93c"]])
      M.cyl(r, r, 0.012, 20, c, 0, 0.02 + (3.4 - r) * 0.008, 0, { shade: 1 });
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        M.cyl(0.45, 0.45, 0.5, 8, "#ff7a5c", i * 4.5, -0.45, (j * RL) / 2);
        M.beam([i * 4.4, 0, j * (RL / 2 - 0.1)], [i * 4.4, 1.5, j * (RL / 2 - 0.1)], 0.04, CREAM);
        M.pane(0.5, 0.3, "#ffc93c", i * 4.4 - 0.27, 1.15, j * (RL / 2 - 0.1));
        M.pane(0.5, 0.3, "#ffc93c", i * 4.4 - 0.27, 1.15, j * (RL / 2 - 0.1), { ry: Math.PI });
      }
  };
  put(
    RX,
    RZ,
    0,
    M => raft(M, true),
    M => raft(M, false),
    0,
  );
}
// a sand dune with a steep far side
function sandDune() {
  const W = 6.4,
    L = 10,
    x = 27,
    z = -51.5,
    ry = -1.57,
    base = groundH(x, z) - 0.15,
    prof = v => (v < 0.72 ? (v / 0.72) ** 1.55 : Math.max(0, 1 - (v - 0.72) / 0.28) ** 0.8),
    top = (u, v) => base + 1.9 * prof(clamp(v, 0, 1)) * (1 - smooth(0.5, 1, Math.abs(u) / (W / 2))),
    R = rampAdd(x, z, ry, W, L, base, base, { top });
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 9; j++) {
      const u = ((j - 4) * W) / 9,
        v = (i + 0.5) / 20,
        y = top(u, v - 0.012);
      if (y > base + 0.14) {
        const [a, b] = rampAt(R, u, v);
        W3D.plat(a, b, W / 9 + 0.02, L / 20 + 0.02, ry, y);
      }
    }
  const hill = (M, nu, nv) => {
    M.room((nu + 1) * (nv + 1), nu * nv * 6);
    const f = M.n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu - 0.5) * W,
          v = j / nv,
          k = 0.93 + 0.1 * hash2(i * 7, j * 3);
        M.v(
          u,
          top(u, v) - base - (i === 0 || i === nu || j === 0 || j === nv ? 0.3 : 0),
          (v - 0.5) * L,
          232 * k,
          208 * k,
          150 * k,
        );
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = f + j * (nu + 1) + i,
          b = a + nu + 1;
        M.t(a, b, a + 1);
        M.t(a + 1, b, b + 1);
      }
  };
  put(
    x,
    z,
    ry,
    M => {
      hill(M, 10, 16);
      for (let i = 0; i < 7; i++) {
        const s = i % 2 ? 1 : -1;
        M.tuft(s * (W / 2 - 0.3 - hash2(i, 5) * 0.4), 0.12, -4 + i * 1.2, 0.5, "#8f9a4a", "#d8cf7a");
      }
    },
    M => hill(M, 5, 8),
    base,
  );
}
// the broken bridge over the bay: fast wheels fly across the gap
function brokenBridge() {
  const A = [-82, -28.5],
    dx = 0.887,
    dz = -0.462,
    ry = Math.atan2(dx, dz),
    at = u => [A[0] + dx * u, A[1] + dz * u],
    part = (u0, u1, y0, y1, o = {}) => {
      const [x, z] = at((u0 + u1) / 2);
      return layRamp(x, z, y1 < y0 ? ry + Math.PI : ry, 3.2, u1 - u0, Math.abs(y1 - y0), RAMP_PAINT.wood, {
        base: Math.min(y0, y1),
        deck: true,
        bend: 0,
        plain: true,
        ...o,
      });
    },
    g0 = groundH(...at(0)) + 0.02,
    g1 = groundH(...at(37)) + 0.02;
  part(0, 4, g0, 1.05, { deck: false, low: -1.6 });
  part(4, 11.6, 1.05, 1.05);
  part(11.6, 15.2, 1.05, 1.95, { bend: 0.7, plain: false });
  part(21.8, 25.4, 1.95, 1.05, { bend: 0.7, plain: false });
  part(25.4, 33, 1.05, 1.05);
  part(33, 37, 1.05, g1, { deck: false, low: -1.6 });
  for (const u of [5, 8, 11, 14.6, 22.4, 26, 29, 32]) {
    const [x, z] = at(u),
      top = u > 14 && u < 23 ? 1.7 : 1.02;
    put(
      x,
      z,
      ry,
      M => {
        for (const s of [-1, 1]) {
          M.beam([s * 1.5, -3.2, 0], [s * 1.5, top + (u > 14 && u < 23 ? 0.9 : 0.75), 0], 0.085, "#7a5230");
          M.blob(0.1, 0.08, 0.1, "#ffc93c", s * 1.5, top + (u > 14 && u < 23 ? 0.95 : 0.8), 0);
        }
        M.beam([-1.5, top - 0.35, 0], [1.5, top - 0.35, 0], 0.07, "#7a5230");
        M.beam([-1.5, -1, 0], [1.5, top - 0.4, 0], 0.05, "#7a5230");
      },
      null,
      0,
    );
    for (const s of [-1, 1]) {
      const [a, b] = turn(s * 1.62, 0, ry);
      W3D.round(x + a, z + b, 0.1, 4.4, -3);
    }
  }
  for (const [u0, u1] of [[5, 11], [26, 32]]) {
    const [x, z] = at(u0);
    put(
      x,
      z,
      ry,
      M => {
        for (const s of [-1, 1]) M.wire([s * 1.5, 1.72, 0], [s * 1.5, 1.72, u1 - u0], 0.1, "#e8d9a8", 0.025, 8);
      },
      null,
      0,
    );
  }
  const warn = sign("BROKEN BRIDGE", { w: 320, h: 64, bg: "#ffc93c", fg: "#14353f" });
  for (const [u, a] of [[-1.4, ry + Math.PI], [38.4, ry]]) {
    const [x, z] = at(u),
      [ox, oz] = turn(2.3, 0, a);
    put(x + ox, z + oz, a, M => {
      M.cyl(0.05, 0.05, 1.3, 6, "#7a5230");
      M.box(1.5, 0.36, 0.06, "#ffc93c", 0, 1, 0, { shade: 1 });
      M.sign(warn, 1.44, 0.32, 0, 1.02, 0.04);
      M.sign(warn, 1.44, 0.32, 0, 1.02, -0.04, { ry: Math.PI });
    });
    W3D.round(x + ox, z + oz, 0.1, 1.4);
  }
}
// a small skate spot in the east of the city: two kickers, a box and rails
function skateSpot() {
  const x = 41;
  layRamp(x, 23.4, 0, 2.4, 2.4, 0.72, RAMP_PAINT.city);
  layRamp(x, 38, Math.PI, 2.4, 2.4, 0.72, RAMP_PAINT.city);
  layRamp(x, 28, 0, 2, 1.6, 0.5, RAMP_PAINT.city, { bend: 0.3, plain: true });
  layRamp(x, 30.8, 0, 2, 4, 0.5, { ...RAMP_PAINT.city, a: "#f1ebdf", b: "#e8e0d0" }, { y0: 0.5, plain: true, bend: 0 });
  layRamp(x, 33.6, Math.PI, 2, 1.6, 0.5, RAMP_PAINT.city, { bend: 0.3, plain: true });
  const rail = (a, b) => RAILS.push({ pts: [a, b], kind: "rail" });
  rail([38.4, 1.5, 26], [38.4, 1.5, 34]);
  rail([41.7, 1.95, 28.8], [41.7, 1.95, 32.8]);
  rail([43.8, 1.62, 26], [43.8, 1.35, 33]);
}
// ramps at sea, for the jet skis
function seaRamps() {
  for (const [x, z, a] of [[2, 71, 1.7], [40, -72, -1.2], [-98, 62, 1.7], [92, 62, 1.6]]) {
    const R = layRamp(x, z, a, 3.4, 5, 1.35, RAMP_PAINT.sea, { base: SEA_Y - 0.2, sea: true, low: -0.35 });
    put(
      x,
      z,
      a,
      M => {
        for (const s of [-1, 1])
          for (const e of [-1.9, 1.9]) M.cyl(0.28, 0.28, 0.42, 8, e > 0 ? "#ffc93c" : CREAM, s * 1.95, 0.02, e);
      },
      null,
      SEA_Y - 0.2,
    );
    rampFlags(R, 1.1, "#ffc93c");
  }
}
// a jet ski dock, built from the beach outwards
function skiDock(x, z, dz, sx) {
  while (landDist(x, z) > 3.4) z += dz * 0.25;
  const L = 8.5,
    cz = z + (dz * L) / 2;
  W3D.plat(x, cz, 1.7, L, 0, 0.3);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) W3D.round(x + s * 0.85, z + dz * (2.4 + i * 2.8), 0.1, 3.2, -3);
  put(
    x,
    cz,
    0,
    M => {
      for (let i = 0; i < 16; i++)
        M.box(1.7, 0.08, 0.48, i % 2 ? "#b98450" : "#a8743f", 0, 0.22, -L / 2 + ((i + 0.5) * L) / 16);
      for (let i = 0; i < 3; i++)
        for (const s of [-1, 1]) {
          const Z = dz * (-L / 2 + 2.4 + i * 2.8);
          M.beam([s * 0.85, -3, Z], [s * 0.85, 0.75, Z], 0.08, "#7a5230");
          M.blob(0.1, 0.07, 0.1, "#fff3dc", s * 0.85, 0.78, Z);
        }
    },
    M => M.box(1.7, 0.08, L, "#a8743f", 0, 0.22, 0),
    0,
  );
  KEEP.push([x, z, 2.4]);
  const jx = x + sx * 1.6,
    jz = z + dz * (L - 1.4);
  rideMake("jet", jx, jz, dz > 0 ? 0 : Math.PI, ["#ff6f61", "#3a86c8", "#2fa866"][RIDES.length % 3]);
}
// a parked vehicle in its bay
function rideBay(kind, x, z, ry, paint) {
  rideMake(kind, x, z, ry, paint);
  const w = kind === "kart" ? 1.5 : 1,
    d = kind === "kart" ? 2 : 1.7;
  put(x, z, ry, M => {
    const col = kind === "kart" ? CREAM : "#ffc93c";
    for (const s of [-1, 1]) {
      M.floor(0.09, d, col, (s * w) / 2, 0.05, 0);
    }
    M.floor(w + 0.09, 0.09, col, 0, 0.05, -d / 2);
    if (kind === "kart")
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          M.cyl(0.2, 0.2, 0.14, 9, i % 2 ? CREAM : "#c93a3a", s * (w / 2 + 0.3), i * 0.145, -d / 2 + 0.1);
  });
  if (kind === "kart")
    for (const s of [-1, 1]) {
      const [a, b] = turn(s * (w / 2 + 0.3), -d / 2 + 0.1, ry);
      W3D.round(x + a, z + b, 0.2, 0.45);
    }
  KEEP.push([x, z, 1.6]);
}
BUILDERS.rides = () => {
  // wooden kickers in the country, painted ones in the city, neon ones behind Tokyo
  rampFlags(layRamp(-79, 18, 1.57, 3.2, 4, 1.25, RAMP_PAINT.wood), 1.5, "#2fa866");
  rampFlags(layRamp(8, -49.5, -1.57, 3.4, 4.2, 1.3, RAMP_PAINT.wood), 1.5, "#ff6f61");
  rampFlags(layRamp(72.5, -14, 3.14, 3.2, 4, 1.2, RAMP_PAINT.wood), 1.5, "#c96fa8");
  layRamp(90, -15.8, 1.57, 3, 4, 1.2, RAMP_PAINT.neons);
  layRamp(95, 25, -1.57, 3.2, 4, 1.2, { ...RAMP_PAINT.neons, trim: "#4fe3ff" });
  for (const [x, z, c] of [[104, -15.8, "#ff4f9a"], [126, 26.4, "#4fe3ff"]]) {
    W3D.lamp(x, 2.4, z, 6, c, 0.8);
    put(x, z, 0, M => M.halo(0, 0.08, 0, 5, c, 0.3, true));
  }
  bigJump();
  sandDune();
  brokenBridge();
  skateSpot();
  seaRamps();
  skiDock(66, -52, -1, -1);
  skiDock(-18, 50, 1, 1);
  skiDock(-120, 48, 1, 1);
  rideBay("skate", -86.4, 15.4, 1.57, "#ff6f61");
  rideBay("skate", 38.8, 21.6, 0, "#3a86c8");
  rideBay("skate", 81.4, 1, 1.57, "#ff4f9a");
  rideBay("scooter", -109.8, 19.6, -2.5, "#7fd0c4");
  rideBay("scooter", 10.5, 14.6, 0.35, "#ff8f7a");
  rideBay("scooter", 78.4, 1, 1.57, "#c9a0ff");
  rideBay("kart", -95.6, 15.9, 1.95, "#e8453c");
  rideBay("kart", 18, 28.2, -0.4, "#3a86c8");
  rideBay("kart", 76.2, -2.2, -1.57, "#ff4f9a");
  // the paper plane
  const v = rideMake("plane", -149.4, -17.6, 1, "#ff6f61");
  v.high = 12;
  KEEP.push([-149.4, -17.6, 3], [-146.4, -15.6, 3]);
};
