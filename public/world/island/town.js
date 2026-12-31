// More of the city and Tokyo: roofs to walk on, ways up and over them, small places on the ground and everything that moves there.
// island/places.js builds the houses; the functions at the top make their roofs, awnings and balconies solid. All heights are absolute.
"use strict";
FLATS.push(
  { x: -14, z: 45, w: 21, d: 6.5, y: 1, soft: 7, keep: true },
  { x: 114, z: 32, w: 24, d: 6.5, y: 1, soft: 7, keep: true },
);
PATHS.push(
  {
    w: 0.9,
    paved: 0.5,
    pts: [[12, 24], [3.9, 24.6], [3.85, 36.4], [-4, 41], [-14, 41]],
  },
  {
    w: 1,
    paved: 0.5,
    pts: [[118.6, 20], [120.4, 24], [119, 29.4], [112, 29.4], [104, 31]],
  },
  {
    w: 0.8,
    paved: 0.5,
    pts: [[-14, 41], [-24, 42], [-28, 46]],
  },
);
const BLINK = u => 160 + Math.round((((u % 1) + 1) % 1) * 79); // glow that goes on and off; u from 0 to 1 is when
const TOWN = { awnings: [], lids: [], steam: [], birds: [], cats: [], jets: [], koi: [], shakers: [], spins: [] };

// ---------- solid pieces ----------
const twAt = (x, z, ry, u, v) => {
  const [a, b] = turn(u, v, ry);
  return [x + a, z + b];
};
const twLedge = (x, z, w, d, top, ry = 0) => W3D.plat(x, z, w, d, ry, top, Infinity); // a floor you can jump up through
const twBox = (x, z, w, d, y0, y1, ry = 0) => {
  W3D.block(x, z, w, d, ry, y0, y1, false);
  W3D.plat(x, z, w, d, ry, y1);
}; // a crate: walls and a top
function twSlope(x, z, ry, w, len, y0, y1, wall) {
  // a ramp along its own z, from y0 to y1, as fine steps
  const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.13)),
    low = Math.min(y0, y1);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      [px, pz] = twAt(x, z, ry, 0, (u - 0.5) * len),
      top = lerp(y0, y1, u);
    W3D.plat(px, pz, w, len / n + 0.02, ry, top);
    if (wall && top - low > 0.35) W3D.block(px, pz, w, len / n, ry, low - 0.3, top, false);
  }
}
const twCoins = (a, b, n, arc = 0) => {
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5;
    COINS.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + arc * 4 * u * (1 - u), lerp(a[2], b[2], u)]);
  }
};
const twBounce = (x, z, up, y) => TOWN.awnings.push([x, z, up, y]);
function townRoof(x, z, ry, w, d, y, kind) {
  // the flat roof of a tower() and what stands on it
  W3D.plat(x, z, w + 0.16, d + 0.16, ry, y);
  const [sx, sz] = twAt(x, z, ry, w * 0.22, -d * 0.15),
    [ax, az] = twAt(x, z, ry, -w * 0.22, d * 0.1);
  twBox(sx, sz, 1.45, 1.65, y - 0.2, y + 1.12, ry);
  twBox(ax, az, 0.9, 0.9, y - 0.2, y + 0.66, ry);
  if (!kind) {
    const [tx, tz] = twAt(x, z, ry, -w * 0.2, -d * 0.22);
    W3D.round(tx, tz, 0.56, 1.9, y);
    W3D.plat(tx, tz, 0.9, 0.9, ry, y + 1.86);
  }
}
function townAwning(x, z, ry, w, out, y) {
  const [px, pz] = twAt(x, z, ry, 0, out),
    n = Math.max(2, Math.round(w / 1.5));
  W3D.plat(px, pz, w, 0.95, ry, y, Infinity);
  for (let i = 0; i < n; i++) {
    const [bx, bz] = twAt(x, z, ry, ((i + 0.5) / n) * w - w / 2, out);
    twBounce(bx, bz, 8.8, y);
  }
}
function townLid(room, x, z, ry, w, d, y) {
  W3D.plat(x, z, w + 0.2, d + 0.2, ry, 99);
  TOWN.lids.push({ room, w: room.w, y, plat: cell(keyOf(x, z)).plats.at(-1) });
} // the roof of a room exists only for someone above it, so what lies inside stays on its floor
const townVending = (x, z, ry) => {
  twBox(x, z, 0.95, 0.8, 0, 2.9, ry);
  TOWN.shakers.push({ x, z, ry, w: 0, p: 0 });
};
function townStack(x, z, ry, w, d, i, floors, Y) {
  // a Tokyo house: shop canopy, sign, balconies and air conditioners as steps. Its roof reaches over the narrow gap to the next house, so nobody falls in
  const F = d / 2,
    H = 2.35 + floors * 1.8,
    put2 = (u, v, a, b, top) => {
      const [px, pz] = twAt(x, z, ry, u, v);
      W3D.plat(px, pz, a, b, ry, Y + top, Infinity);
    };
  put2(0, 0, w + 0.6, d + 0.12, H + 0.2);
  put2(0, F + 0.27, w - 0.3, 0.5, 2.62);
  put2(-w / 2 + 0.3, F + 0.5, 0.3, 0.7, 5.35);
  for (let f = 0; f < floors; f++)
    if ((f + i) % 2) put2(0, F + 0.35, w * 0.86, 0.72, 2.51 + f * 1.8);
    else if (f) put2((f % 4 < 2 ? 1 : -1) * w * 0.24, F + 0.33, 1, 0.6, 2.51 + f * 1.8);
  if (i % 3 === 0) {
    const [bx, bz] = twAt(x, z, ry, 0, F - 0.4);
    W3D.block(bx, bz, w * 0.7, 0.16, ry, Y + H + 0.3, Y + H + 1.6, false);
    W3D.plat(bx, bz, w * 0.7, 0.4, ry, Y + H + 1.6);
  }
  if (i % 2) {
    const [tx, tz] = twAt(x, z, ry, w * 0.2, -d * 0.2);
    W3D.round(tx, tz, 0.56, 1.9, Y + H + 0.2);
    W3D.plat(tx, tz, 0.9, 0.9, ry, Y + H + 2.05);
  }
}

// ---------- shapes, all light: a dozen triangles each where possible ----------
function twSlab(M, w, len, y0, y1, col, { x = 0, z = 0, t = 0.1, foot } = {}) {
  // a board or wedge whose top runs from y0 (at -z) to y1
  M.room(8, 36);
  const [r, g, b] = rgbOf(col),
    f = M.n;
  for (const q of [0, 1])
    for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      const top = lerp(y0, y1, j),
        k = q ? 1 : 0.78;
      M.v(x + i * w, q ? top : (foot ?? top - t), z + (j - 0.5) * len, r * k, g * k, b * k);
    }
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
    M.t(f + i, f + 4 + i, f + j);
    M.t(f + j, f + 4 + i, f + 4 + j);
  }
  M.t(f + 4, f + 7, f + 5);
  M.t(f + 5, f + 7, f + 6);
  M.t(f, f + 1, f + 3);
  M.t(f + 1, f + 2, f + 3);
}
function twRing(M, R, r, y, n, col, x = 0, z = 0) {
  // a round tube lying flat; col(i) gives the colour of piece i
  for (let i = 0; i < n; i++) {
    const [cr, cg, cb] = rgbOf(col(i)),
      f = M.n;
    M.room(12, 36);
    for (const q of [i, i + 1])
      for (let j = 0; j < 6; j++) {
        const a = (q / n) * TAU,
          b = (j / 6) * TAU,
          d = R + Math.cos(b) * r;
        M.v(x + Math.cos(a) * d, y + Math.sin(b) * r, z + Math.sin(a) * d, cr, cg, cb);
      }
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      M.t(f + j, f + k, f + 6 + j);
      M.t(f + k, f + 6 + k, f + 6 + j);
    }
  }
}
const twBush = (M, r, h, col, x, y, z, seg = 6) => {
  M.cyl(r * 0.72, r, h * 0.5, seg, col, x, y, z, { cap: false, shade: 0.72 });
  M.cyl(r, r * 0.3, h * 0.5, seg, col, x, y + h * 0.5, z, { shade: 1 });
};
const twTree = (M, x, y, z, s = 1, cols = ["#5fae4a", "#7cc257"]) => {
  M.cyl(0.1 * s, 0.06 * s, 1.1 * s, 5, "#6b4a34", x, y, z, { cap: false });
  M.beam([x, y + 0.7 * s, z], [x + 0.4 * s, y + 1.15 * s, z + 0.15 * s], 0.035 * s, "#6b4a34");
  M.blob(0.62 * s, 0.38 * s, 0.56 * s, cols[0], x - 0.08 * s, y + 1.25 * s, z, { rough: 0.22, sway: 40 });
  M.blob(0.42 * s, 0.3 * s, 0.4 * s, cols[1], x + 0.3 * s, y + 1.5 * s, z + 0.12 * s, { rough: 0.22, sway: 60 });
  if (s > 1.3) M.blob(0.4 * s, 0.28 * s, 0.38 * s, cols[1], x - 0.34 * s, y + 1.62 * s, z - 0.1 * s, { rough: 0.22, sway: 60 });
};
const twFlower = (M, x, y, z, col, h = 0.3) => {
  M.box(0.03, h, 0.03, "#4f8f42", x, y, z, { shade: 1 });
  M.cyl(0.09, 0.03, 0.09, 5, col, x, y + h, z, { shade: 1 });
};
const twWheel = (M, x, y, z, r = 0.26) => {
  for (const s of [-1, 1]) M.pane(r * 1.5, r * 1.5, "#2a2d36", x, y - r * 0.75, z + s * 0.1, { ry: s > 0 ? 0 : Math.PI });
  M.box(r * 1.5, r * 1.5, 0.2, "#2a2d36", x, y - r * 0.75, z);
  M.box(r * 2, r * 0.8, 0.19, "#2a2d36", x, y - r * 0.4, z);
  M.box(r * 0.8, r * 2, 0.19, "#2a2d36", x, y - r, z);
  M.box(r * 0.7, r * 0.7, 0.22, "#d9dde4", x, y - r * 0.35, z, { shade: 1 });
};
function twParasol(M, x, y, z, a, b, r = 1.1) {
  const pole = "#e9e4d6",
    n = 8,
    A = rgbOf(a),
    B = rgbOf(b);
  M.cyl(0.035, 0.035, 2.35, 5, pole, x, y, z, { cap: false });
  M.cyl(0.088, 0.05, 0.12, 6, "#d59945", x, y + 2.32, z);
  // Double-sided canvas with a dropped valance on each alternating panel.
  M.room(n * 6, n * 24);
  for (let i = 0; i < n; i++) {
    const p = (i / n) * TAU,
      q = ((i + 1) / n) * TAU,
      c = i % 2 ? A : B,
      f = M.n;
    const ax = x + Math.cos(p) * r,
      az = z + Math.sin(p) * r,
      bx = x + Math.cos(q) * r,
      bz = z + Math.sin(q) * r;
    M.v(x, y + 2.35, z, ...c);
    M.v(ax, y + 1.9, az, ...c);
    M.v(bx, y + 1.9, bz, ...c);
    M.v(ax, y + 1.81, az, ...c);
    M.v(bx, y + 1.81, bz, ...c);
    M.v((ax + bx) / 2, y + 1.75, (az + bz) / 2, ...c);
    for (const [i, j, k] of [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]]) {
      M.t(f + i, f + j, f + k);
      M.t(f + i, f + k, f + j);
    }
  }
  for (const side of [-1, 1]) M.beam([x, y + 1.72, z], [x + side * r * 0.84, y + 1.97, z], 0.016, pole);
}
function twTable(M, x, y, z, top = "#efe6d0", seat = "#d9763f") {
  const iron = "#5a5d66";
  M.cyl(0.19, 0.08, 0.08, 6, iron, x, y, z);
  M.cyl(0.05, 0.05, 0.68, 5, iron, x, y, z, { cap: false });
  M.cyl(0.44, 0.44, 0.06, 9, top, x, y + 0.68, z, { shade: 1 });
  for (const s of [-1, 1]) {
    M.cyl(0.2, 0.2, 0.07, 7, seat, x + s * 0.78, y + 0.42, z, { shade: 1 });
    M.cyl(0.13, 0.05, 0.42, 5, iron, x + s * 0.78, y, z, { cap: false });
    M.floor(0.26, 0.3, s > 0 ? "#72b9b2" : "#f39979", x + s * 0.215, y + 0.744, z, { ry: s * 0.12 });
  }
  M.cyl(0.092, 0.12, 0.026, 7, "#fffdf4", x - 0.22, y + 0.746, z);
  M.cyl(0.078, 0.05, 0.06, 6, "#d88a37", x - 0.22, y + 0.772, z);
  M.cyl(0.06, 0.076, 0.17, 7, "#fffdf4", x + 0.22, y + 0.746, z);
  M.cyl(0.065, 0.065, 0.012, 7, "#ff913e", x + 0.22, y + 0.916, z);
  M.beam([x + 0.22, y + 0.92, z], [x + 0.25, y + 1.04, z + 0.04], 0.009, "#bd3555");
}
const twPlace = (x, z, y, ry, near, far) => W3D.put(x, z, near, far, { y, ry });

// ---------- things for a roof: each draws itself and makes itself solid ----------
function twBed(x, z, y, w, d, ry = 0, kind = 0) {
  // a raised flower bed
  twBox(x, z, w, d, y - 0.1, y + 0.42, ry);
  const C = [["#ff6f91", "#ffd23f", "#ffffff"], ["#e0403a", "#ff9a3f", "#ffd23f"], ["#8f6bff", "#ff8fc8", "#ffffff"]][kind % 3];
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      M.box(w, 0.42, d, "#a8743f", 0, 0, 0);
      M.box(w - 0.14, 0.05, d - 0.14, "#5a3f2a", 0, 0.4, 0);
      const n = Math.round(w / 0.5),
        m = Math.max(1, Math.round(d / 0.5));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const px = ((i + 0.5) / n - 0.5) * (w - 0.2),
            pz = ((j + 0.5) / m - 0.5) * (d - 0.2),
            q = hash2(i * 7 + (x | 0), j * 13 + (z | 0));
          if (q < 0.55) twBush(M, 0.2 + q * 0.12, 0.34 + q * 0.2, q < 0.25 ? "#4f9a42" : "#6fb84f", px, 0.42, pz, 5);
          else twFlower(M, px, 0.42, pz, C[Math.floor(q * 97) % 3], 0.2 + q * 0.2);
        }
    },
    M => M.box(w, 0.7, d, "#7a9a4f", 0, 0, 0),
  );
}
function twPot(x, z, y, s = 1, cols) {
  W3D.round(x, z, 0.34, 0.5, y);
  twPlace(
    x,
    z,
    y,
    x,
    M => {
      M.cyl(0.26, 0.36, 0.46, 7, "#d9763f");
      twTree(M, 0, 0.35, 0, s, cols);
    },
    M => twBush(M, 0.55 * s, 1.5 * s, (cols || ["#5fae4a"])[0], 0, 0.8 * s, 0, 5),
  );
}
function twSolar(x, z, y, n, ry = 0) {
  twBox(x, z, n * 1.15, 1.1, y - 0.1, y + 0.5, ry);
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 1.15;
        twSlab(M, 1.08, 1.12, 0.72, 0.26, "#e4e8ee", { x: u, t: 0.07 });
        twSlab(M, 0.98, 1.02, 0.735, 0.305, "#2c4f9e", { x: u, t: 0.02 });
        for (const e of [-0.24, 0.02, 0.27]) twSlab(M, 0.025, 1.02, 0.75, 0.32, "#7fb0ea", { x: u + e, t: 0.01 });
        for (const e of [-0.4, 0.4]) M.box(0.05, 0.6, 0.05, "#6a6f7a", u + e, 0, -0.42);
      }
    },
    M => twSlab(M, n * 1.15, 1.1, 0.72, 0.26, "#2c4f9e"),
  );
}
function twWash(a, b, y) {
  // a washing line
  const X = b[0] - a[0],
    Z = b[1] - a[1],
    L = Math.hypot(X, Z),
    ry = Math.atan2(-Z, X);
  for (const q of [a, b]) W3D.round(q[0], q[1], 0.08, 1.7, y);
  twPlace(
    a[0],
    a[1],
    y,
    ry,
    M => {
      for (const u of [0, L]) {
        M.box(0.09, 1.75, 0.09, "#8a5f36", u, 0, 0);
        M.box(0.08, 0.08, 0.6, "#8a5f36", u, 1.62, 0);
      }
      for (const s of [-0.24, 0.24]) M.wire([0, 1.68, s], [L, 1.68, s], 0.07, "#3a3d46", 0.009, 4);
      const C = ["#ffffff", "#ff8fa8", "#7fc8ff", "#ffd23f", "#8fd06a", "#c9a0ff"];
      for (let i = 0; i < L / 0.52 - 1; i++) {
        const u = 0.42 + i * 0.52,
          s = i % 2 ? 0.24 : -0.24,
          q = hash2(i, a[0] | 0),
          h = q < 0.4 ? 0.85 : 0.55,
          [r, g, c] = rgbOf(C[Math.floor(q * 53) % 6]),
          f = M.n;
        M.room(4, 12);
        for (const [e, t] of [[-0.2, 0], [0.2, 0], [0.2, h], [-0.2, h]])
          M.v(u + e, 1.6 - t, s, r, g, c, 0, t ? 95 : 0);
        M.t(f, f + 1, f + 2);
        M.t(f, f + 2, f + 3);
        M.t(f, f + 2, f + 1);
        M.t(f, f + 3, f + 2);
      }
    },
    null,
  );
}
function twBoard(x, z, y, ry, w, h, front, back) {
  // a billboard with a walkway along its foot
  const lift = 1.15;
  W3D.block(x, z, w, 0.3, ry, y + lift, y + lift + h, false);
  twLedge(x, z, w, 0.5, y + lift + h, ry);
  const [lx, lz] = twAt(x, z, ry, 0, 0.42);
  twLedge(lx, lz, w, 0.7, y + lift, ry);
  RAILS.push({
    kind: "rail",
    pts: [-1, 1].map(s => {
      const [a, b] = twAt(x, z, ry, (s * w) / 2, 0);
      return [a, y + lift + h + 0.04, b];
    }),
  });
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      M.box(w + 0.2, h + 0.2, 0.22, "#2a2f3a", 0, lift - 0.1, 0, { shade: 1 });
      M.box(w, 0.07, 0.7, "#7a808c", 0, lift - 0.07, 0.42, { shade: 1 });
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * w * 0.4;
        M.box(0.14, lift, 0.14, "#5a5d66", u, 0, 0);
        M.beam([u, 0, -0.9], [u, lift + h * 0.7, -0.1], 0.05, "#5a5d66");
      }
      for (const u of [-0.36, 0, 0.36]) {
        M.beam([u * w, lift + h + 0.08, 0.05], [u * w, lift + h + 0.3, 0.6], 0.025, "#5a5d66");
        M.box(0.3, 0.08, 0.16, "#ffe9b0", u * w, lift + h + 0.24, 0.6, { glow: NIGHT });
      }
      M.sign(front, w - 0.1, h - 0.1, 0, lift + 0.05, 0.125);
      if (back) M.sign(back, w - 0.1, h - 0.1, 0, lift + 0.05, -0.125, { ry: Math.PI });
    },
    M => {
      M.box(w + 0.2, h + 0.2, 0.22, "#2a2f3a", 0, lift - 0.1, 0);
      M.sign(front, w - 0.1, h - 0.1, 0, lift + 0.05, 0.125);
      if (back) M.sign(back, w - 0.1, h - 0.1, 0, lift + 0.05, -0.125, { ry: Math.PI });
    },
  );
}
function twVent(x, z, y, up, top, r = 1, night = false) {
  // a big fan that blows Emma upwards
  twBox(x, z, r * 1.7, r * 1.7, y - 0.1, y + 0.5);
  WINDS.push({ x, z, y, r: r * 1.25, top, up });
  const D = night ? "#5a5478" : "#8d95a3",
    E = night ? "#4fe3ff" : "#ffc93c";
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      M.cyl(r * 1.08, r, 0.5, 10, D, 0, 0, 0, { cap: false });
      M.cyl(r, r * 0.82, 0.07, 10, "#e9edf2", 0, 0.5, 0, { cap: false, shade: 1 });
      M.cyl(r * 0.84, r * 0.84, 0.02, 10, "#262b36", 0, 0.44, 0, { shade: 1 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        M.floor(r * 0.7, r * 0.2, "#aeb6c2", Math.cos(a) * r * 0.42, 0.475, Math.sin(a) * r * 0.42, { ry: -a + 0.3 });
      }
      M.box(r * 0.26, 0.1, r * 0.26, E, 0, 0.47, 0, { shade: 1 });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        chevron(M, Math.cos(a) * r * 1.3, 0.03, Math.sin(a) * r * 1.3, Math.PI * 1.5 - a, 0.2, E, night ? BLINK(i / 4) : 0);
      }
    },
    M => M.cyl(r * 1.08, r, 0.56, 7, D),
  );
}
function twMat(x, z, y, up, col = "#3a7bd5", s = 2) {
  // a soft square mat that throws Emma up
  twLedge(x, z, s, s, y + 0.32);
  for (const i of [-1, 1]) for (const j of [-1, 1]) twBounce(x + i * s * 0.24, z + j * s * 0.24, up, y + 0.32);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      M.box(s, 0.3, s, col, 0, 0, 0, { tx: 0.92, tz: 0.92 });
      M.box(s * 0.8, 0.03, s * 0.8, "#fffdf4", 0, 0.3, 0, { shade: 1 });
      M.box(s * 0.7, 0.02, s * 0.7, col, 0, 0.32, 0, { shade: 1 });
      for (let i = 0; i < 4; i++)
        chevron(
          M,
          Math.sin((i * Math.PI) / 2) * s * 0.18,
          0.36,
          Math.cos((i * Math.PI) / 2) * s * 0.18,
          (i * Math.PI) / 2 + Math.PI,
          s * 0.1,
          "#ffc93c",
          0,
        );
    },
    M => M.box(s, 0.32, s, col),
  );
}
function twPlank(a, b, w = 0.7, col = "#a8743f") {
  // boards from one roof to the next, a and b are [x, y, z]
  const X = b[0] - a[0],
    Z = b[2] - a[2],
    L = Math.hypot(X, Z),
    ry = Math.atan2(X, Z),
    x = (a[0] + b[0]) / 2,
    z = (a[2] + b[2]) / 2;
  twSlope(x, z, ry, w, L, a[1], b[1]);
  twPlace(
    x,
    z,
    0,
    ry,
    M => {
      for (const s of [-1, 1]) twSlab(M, w / 2 - 0.03, L, a[1], b[1], s > 0 ? col : "#b98450", { x: (s * w) / 4, t: 0.09 });
      for (let i = 0; i <= 3; i++)
        M.box(w + 0.1, 0.07, 0.12, "#7a5433", 0, lerp(a[1], b[1], i / 3) - 0.15, (i / 3 - 0.5) * (L - 0.3));
    },
    null,
  );
}
function twStair(x, z, y, ry, n, rise = 1.22, w = 2.3, d = 1.15, mirror = 1) {
  // scaffolding: n half boards, left and right in turn, that lead up a wall
  for (let i = 0; i < n; i++) {
    const [px, pz] = twAt(x, z, ry, (i % 2 ? 0.27 : -0.27) * w * mirror, 0);
    twLedge(px, pz, w * 0.54, d, y + rise * (i + 1), ry);
  }
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      const H = rise * n + 0.75,
        P = "#e8a03a";
      for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(0.06, H, 0.06, P, (i * w) / 2, 0, (j * d) / 2, { shade: 1 });
      for (let i = 0; i < n; i++) {
        const q = rise * (i + 1),
          u = (i % 2 ? 0.27 : -0.27) * w * mirror;
        for (const j of [-1, 1]) M.box(w, 0.05, 0.05, P, 0, q - 0.14, (j * d) / 2, { shade: 1 });
        M.box(w * 0.54, 0.08, d, i % 2 ? "#c99a5f" : "#b98450", u, q - 0.08, 0, { shade: 1 });
      }
      for (let i = 0; i < n; i += 2) M.beam([-w / 2, rise * i, d / 2], [w / 2, rise * (i + 1), d / 2], 0.02, P);
      for (const i of [-1, 1]) M.box(0.05, 0.05, d, P, (i * w) / 2, H - 0.05, 0, { shade: 1 });
    },
    M => {
      for (let i = 0; i < n; i++)
        M.box(w * 0.54, 0.08, d, "#c99a5f", (i % 2 ? 0.27 : -0.27) * w * mirror, rise * (i + 1) - 0.08, 0);
    },
  );
}
function twEscape(x, z, ry, y0, y1, n, flip = 1, len = 6.2) {
  // a fire escape on a wall: n flights to the roof. The wall runs along its x, the stairs hang on +z
  const run = len - 1.9,
    h = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const s = k % 2 ? -flip : flip,
      v = k % 2 ? 1.12 : 0.42,
      a = y0 + k * h,
      [px, pz] = twAt(x, z, ry, 0, v);
    twSlope(px, pz, ry + (s * Math.PI) / 2, 0.68, run, a, a + h);
    const [lx, lz] = twAt(x, z, ry, s * (len / 2 - 0.48), 0.77);
    twLedge(lx, lz, 0.96, 1.42, a + h, ry);
    const [ex, ez] = twAt(x, z, ry, (s * len) / 2, 0.77);
    W3D.block(ex, ez, 0.06, 1.4, ry, a + h, a + h + 0.55, false);
  }
  const I = "#39404d";
  twPlace(
    x,
    z,
    0,
    ry,
    M => {
      for (let k = 0; k < n; k++) {
        const s = k % 2 ? -flip : flip,
          v = k % 2 ? 1.12 : 0.42,
          a = y0 + k * h,
          b = a + h,
          X = u => s * (u - 0.5) * run;
        for (let i = 0; i < 8; i++)
          M.box(0.4, 0.05, 0.66, "#565e6d", X((i + 0.5) / 8), a + (h * (i + 0.5)) / 8 - 0.02, v, { shade: 1 });
        for (const e of [-0.34, 0.34]) M.beam([X(0), a - 0.02, v + e], [X(1), b - 0.02, v + e], 0.045, I);
        const o = k % 2 ? 1.47 : 0.78;
        M.beam([X(0), a + 0.56, o], [X(1), b + 0.56, o], 0.025, I);
        for (const u of [0, 0.5, 1]) M.box(0.04, 0.58, 0.04, I, X(u), lerp(a, b, u), o, { shade: 1 });
        const L = s * (len / 2 - 0.48);
        M.box(0.96, 0.08, 1.42, "#565e6d", L, b - 0.08, 0.77);
        M.box(0.04, 0.04, 1.42, I, (s * len) / 2, b + 0.53, 0.77);
        for (const e of [0.09, 0.77, 1.45]) M.box(0.04, 0.55, 0.04, I, (s * len) / 2, b, e, { shade: 1 });
        M.box(0.9, 0.04, 0.04, I, L, b + 0.53, 1.46);
        M.beam([L, b - 0.08, 1.4], [L, b - 0.9, 0.02], 0.035, I);
      }
    },
    M => {
      for (let k = 0; k < n; k++) {
        const s = k % 2 ? -flip : flip,
          v = k % 2 ? 1.12 : 0.42,
          a = y0 + k * h;
        M.beam([(-s * run) / 2, a, v], [(s * run) / 2, a + h, v], 0.1, I);
        M.box(0.96, 0.1, 1.42, I, s * (len / 2 - 0.48), a + h - 0.1, 0.77);
      }
    },
  );
}
const twSteam = (x, y, z, s = 1) => TOWN.steam.push([x, y, z, s]);
const twPerson = (x, z, ry, y, words) => WALKERS.push({ still: [x, z, ry], y, words });

// ---------- the city ----------
const ROOFY = f => 3.78 + f * 1.85; // the height of the roof of a city tower with f floors
BUILDERS.city2 = () => {
  const k = (...a) => W3D.kit(...a),
    P = Math.PI,
    H = P / 2;
  const S = (t, bg, fg = "#fff", o = {}) => sign(t, { w: 256, h: 56, bg, fg, ...o }),
    METRO = S("METRO", "#1f6fd0"),
    MARKET = S("MERCATO", "#c4513a", "#fff3d6"),
    TACOS = S("PASTEL & SUCO", "#2f8f56", "#ffe45c"),
    GELO = S("PIZZA AL TAGLIO", "#c93a74"),
    CLIMB = sign("UP HERE!", {
      w: 384,
      h: 160,
      bg: "#ffc93c",
      fg: "#14353f",
      sub: "The best view is one roof further",
      border: "#14353f",
    });
  // ways up from the street, one at each corner
  twEscape(-42.3, -30.6, -H, 1, ROOFY(4), 5, -1);
  twEscape(40.2, -30.6, H, 1, ROOFY(5), 6);
  twEscape(-42.5, 30.6, -H, 1, ROOFY(5), 6);
  twEscape(12.8, 30.6, H, 1, ROOFY(7), 8, -1);

  // north row, from west to east: bakery, bookshop, solar roof, soft mat, garden, ice cream, snake, tower, terrace
  let y = ROOFY(4);
  twWash([-41.8, -27.6], [-37.4, -27.6], y);
  twBed(-39.4, -34, y, 2.6, 0.8, 0, 0);
  twStair(-36.35, -29.4, y, H, 3, 1.2);
  twPlace(
    -36.4,
    -33.7,
    y,
    0,
    M => {
      M.box(0.8, 1.5, 0.8, "#c4513a", 0, 0, 0, { tx: 0.8, tz: 0.8 });
      M.box(0.78, 0.14, 0.78, "#efe6d0", 0, 1.5, 0);
    },
    M => M.box(0.8, 1.6, 0.8, "#c4513a"),
  );
  twBox(-36.4, -33.7, 0.8, 0.8, y, y + 1.6);
  twSteam(-36.4, y + 1.7, -33.7);
  y = ROOFY(6);
  const pile = (x, z, books) => {
    let q = y;
    books.forEach(([w, d, h, ry, c]) => {
      const a = q;
      twBox(x, z, w * 0.94, d * 0.94, a, a + h, ry);
      twPlace(
        x,
        z,
        a,
        ry,
        M => {
          M.box(w, 0.07, d, c, 0, 0, 0, { shade: 1 });
          M.box(w - 0.14, h - 0.14, d - 0.12, "#fbf3df", 0.04, 0.07, 0, { shade: 0.94 });
          M.box(w, 0.07, d, c, 0, h - 0.07, 0, { shade: 1 });
          M.box(0.1, h, d, c, -w / 2 + 0.05, 0, 0, { shade: 1 });
          M.box(0.02, h * 0.5, d * 0.5, "#ffd23f", -w / 2 - 0.005, h * 0.25, 0, { shade: 1 });
        },
        M => M.box(w, h, d, c),
      );
      q += h;
    });
  };
  pile(-29.6, -28, [[2.3, 1.6, 0.6, 0.1, "#2f6f8f"], [2, 1.5, 0.55, -0.2, "#d9763f"]]);
  pile(-27.6, -29.6, [[1.7, 2.3, 0.8, 0, "#8a4fa0"], [1.6, 2.1, 0.8, 0.12, "#2f8f56"], [1.5, 2, 0.75, -0.06, "#c93a74"]]);
  twPlace(-32.7, -27.8, y, 0, M => {
    twParasol(M, 0, 0, 0, "#2f6f8f", "#fbf6ea");
    twTable(M, 0, 0, 0);
  });
  W3D.round(-32.7, -27.8, 0.3, 1, y);
  twVent(-33, -33, y, 8, 28.5, 0.9);
  RAILS.push({
    kind: "rail",
    pts: [[-34.2, y + 0.05, -26.56], [-26.8, y + 0.05, -26.56]],
  });
  y = ROOFY(8);
  twSolar(-23.2, -34, y, 3);
  twSolar(-20.1, -34, y, 2);
  twVent(-19.4, -28.4, y, 9, 32);
  twGantry(-22, -27.1, y);
  RAILS.push({
    kind: "zip",
    pts: [[-22, y + 2.1, -26.9], [-22, 3.3, 3.6]],
  });
  y = ROOFY(5);
  twMat(-9.2, -28.2, y, 13.4, "#2f74c0");
  twBoard(-12.6, -33.6, y, 0, 5, 3.1, HELLO, CLIMB);
  twBed(-15.4, -29, y, 1, 3, 0, 1);
  y = ROOFY(9);
  twGlass(0.4, -28.1, y);
  twPot(-5, -27.4, y, 1.3);
  twPot(-2.6, -27.3, y, 1.1, ["#ff9ab8", "#ffc4d6"]);
  twBed(1.2, -32.6, y, 0.9, 3, 0, 2);
  twHives(-1.4, -34, y);
  twStair(-4.6, -34, y, 0, 6, 1.21);
  y = ROOFY(6);
  twIce(9.6, -28.2, y);
  twPlace(5.3, -27.7, y, 0, M => {
    twParasol(M, 0, 0, 0, "#e87fa4", "#fffdf4");
    twTable(M, 0, 0, 0, "#fffdf4", "#7fd0c4");
  });
  W3D.round(5.3, -27.7, 0.3, 1, y);
  twWash([4.2, -33.8], [8.2, -33.8], y);
  y = ROOFY(7);
  twSnake(16.6, -28.3, y);
  twStair(20.4, -32.4, y, H, 4, 1.24, 2.3, 1.15, -1);
  twBed(13.6, -31.6, y, 0.9, 3, 0, 1);
  RAILS.push({
    kind: "rail",
    pts: [[13, y + 0.05, -26.56], [21, y + 0.05, -26.56]],
  });
  y = ROOFY(10);
  twPlank([23.3, y + 0.02, -34], [16.1, ROOFY(10) + 0.02, -37.6]);
  twStair(27.4, -34, y, 0, 3, 1.2);
  twGantry(25, -27.1, y);
  RAILS.push({
    kind: "zip",
    pts: [[25, y + 2.1, -26.9], [0.6, ROOFY(6) + 2, 27.4]],
  });
  twPlace(
    24,
    -33,
    y,
    0,
    M => {
      M.cyl(0.12, 0.05, 4.6, 6, "#c4513a", 0, 0, 0);
      for (const q of [1.2, 2.4, 3.6]) M.box(0.2, 0.25, 0.2, "#fffdf4", 0, q, 0, { shade: 1 });
      M.blob(0.16, 0.16, 0.16, "#ff4a3a", 0, 4.7, 0, { glow: BLINK(0), rough: 0 });
    },
    M => M.box(0.2, 4.7, 0.2, "#c4513a"),
  );
  W3D.round(24, -33, 0.14, 4.6, y);
  y = ROOFY(5);
  twPergola(37.4, -28.2, y);
  twOven(33.6, -28, y);
  twSteam(33.6, y + 2.1, -28.3);
  twBed(39.2, -33.9, y, 2, 0.8, 0, 0);
  twPlace(34.6, -33.4, y, 0, M => {
    twParasol(M, 0, 0, 0, "#2f8f56", "#c4513a");
    twTable(M, 0, 0, 0, "#fff3d6", "#c4513a");
  });
  W3D.round(34.6, -33.4, 0.3, 1, y);
  // the tall ones behind: water and wind, the sky garden, the pool, the landing pad
  y = ROOFY(11);
  twSolar(-32, -37.2, y, 3, 0);
  twVent(-34.1, -42, y, 9, 36);
  twPot(-30.6, -42.2, y, 1.2);
  twPot(-38, -36.9, y, 1);
  y = ROOFY(13);
  twPot(-11.6, -42.6, y, 1.6);
  twPot(-9.4, -42.9, y, 1.2, ["#ff9ab8", "#ffc4d6"]);
  twPot(-4.2, -42.7, y, 1.5);
  twBed(-11.9, -39.6, y, 0.8, 3, 0, 2);
  twLook(-4.6, -37.6, y);
  k("bench_city", -8.6, -37.6, { y });
  twGantry(-6.85, -36.9, y);
  RAILS.push({
    kind: "zip",
    pts: [[-6.85, y + 2.1, -36.7], [-6.85, 3.4, -0.5]],
  });
  HOT.push({
    x: -8.6,
    z: -38.6,
    r: 2.2,
    label: "Take a selfie",
    props: ["camera"],
    yaw: 0.1,
    pose: addSelfie,
    when: () => RIG.position.y > 26,
  });
  y = ROOFY(10);
  twPool(13.4, -38.1, y);
  y = ROOFY(12);
  twPlace(
    31.7,
    -38.4,
    y,
    0,
    M => {
      M.cyl(1.75, 1.75, 0.02, 16, "#3a4150", 0, 0, 0, { shade: 1 });
      M.cyl(1.55, 1.55, 0.03, 16, "#ffc93c", 0, 0, 0, { shade: 1 });
      M.cyl(1.4, 1.4, 0.04, 16, "#3a4150", 0, 0, 0, { shade: 1 });
      for (const s of [-0.42, 0.42]) M.floor(0.2, 1.3, "#fffdf4", s, 0.05, 0);
      M.floor(0.7, 0.2, "#fffdf4", 0, 0.05, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        M.box(0.12, 0.1, 0.12, "#ff5f4a", Math.cos(a) * 1.65, 0, Math.sin(a) * 1.65, { glow: BLINK(i / 8) });
      }
    },
    M => M.floor(3.2, 3.2, "#ffc93c", 0, 0.05, 0),
  );
  twPot(34.8, -37.3, y, 1);

  // south row: herbs, the big record, flowers, wind, pigeons, the lounge next to the crane
  y = ROOFY(5);
  for (let i = 0; i < 3; i++) twBed(-39.3 + i * 1.5, 27.7, y, 1, 1.5, 0, i);
  twStair(-36.2, 32.2, y, H, 3, 1.2);
  twPot(-42, 33.9, y, 1.1);
  y = ROOFY(7);
  TOWN.spins.push({ x: -31.2, z: 28.7, y: y + 0.3, r: 1.85, v: 0, a: 0, min: 0.9, kind: "record" });
  twPlace(
    -31.2,
    28.7,
    y,
    0,
    M => {
      M.box(4, 0.16, 4, "#6b3f22", 0, 0, 0);
      M.cyl(0.22, 0.2, 0.75, 7, "#c9ccd2", 1.78, 0.1, -1.75);
      M.beam([1.78, 0.8, -1.75], [0.7, 0.5, -0.9], 0.05, "#e4e8ee");
      M.box(0.3, 0.12, 0.3, "#2a2d36", 0.66, 0.38, -0.86, { ry: 0.7 });
    },
    M => M.box(4, 0.3, 4, "#2a2d36"),
  );
  twLedge(-31.2, 28.7, 4, 4, y + 0.16);
  twPot(-27, 33.9, y, 1.2, ["#8f6bff", "#c4b0ff"]);
  y = ROOFY(5);
  for (let i = 0; i < 3; i++) twBed(-23.6 + i * 1.9, 27.6, y, 1.4, 1.2, 0, i + 1);
  twBed(-19.4, 33.6, y, 1.2, 1.2, 0, 2);
  twMat(-17.6, 28, y, 11.4, "#d8567f");
  twHives(-23.4, 33.9, y);
  twGantry(-21.4, 33.9, y);
  RAILS.push({
    kind: "zip",
    pts: [[-21.4, y + 2.1, 34.2], [-21.4, 3.3, 49.6]],
  });
  y = ROOFY(8);
  twSolar(-12.2, 28, y, 3, P);
  twVent(-7.8, 27.9, y, 9, 32);
  twBoard(-10.8, 33.6, y, P, 4.6, 1.9, CLIMB, CLIMB);
  y = ROOFY(6);
  twLoft(1.8, 33.2, y);
  twWash([-4.4, 28], [-1.4, 28], y);
  twPot(-4.3, 33.9, y, 1.2);
  y = ROOFY(7);
  string([5.2, y + 2.3, 27.2], [12.4, y + 2.3, 27.2], 0.3, 12, ["#ffd07a", "#ff8a5a", "#ffe9b0"]);
  string([5.2, y + 2.3, 27.2], [9, y + 2.3, 33.8], 0.3, 12, ["#ffd07a", "#ff8a5a"]);
  for (const [x, z] of [[5.2, 27.2], [12.4, 27.2], [9, 33.8]]) {
    twPlace(x, z, y, 0, M => M.box(0.08, 2.4, 0.08, "#5a5d66"));
    W3D.round(x, z, 0.07, 2.3, y);
  }
  twPlace(7.8, 28.6, y, 0, M => {
    M.cyl(0.5, 0.5, 0.4, 9, "#e0603f");
    M.cyl(0.52, 0.52, 0.05, 9, "#fff3d6", 0, 0.4, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * H + 0.4;
      M.cyl(0.34, 0.36, 0.34, 8, ["#2f74c0", "#ffc93c", "#5dcf7a", "#c93a74"][i], Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25);
    }
  });
  W3D.round(7.8, 28.6, 0.5, 0.45, y);
  twBox(12.1, 33, 1.2, 1.2, y, y + 1.3);
  twPlace(
    12.1,
    33,
    y,
    0,
    M => {
      M.box(1.2, 1.3, 1.2, "#b98450");
      for (const s of [-1, 1]) {
        M.box(1.24, 0.1, 1.24, "#8a5a34", 0, s > 0 ? 1.18 : 0.02, 0);
        M.box(0.1, 1.3, 1.24, "#8a5a34", s * 0.57, 0, 0);
      }
    },
    M => M.box(1.2, 1.3, 1.2, "#b98450"),
  );

  // the building site: a long ramp up the frame, boards round the crane's mast, the arm as a walkway
  for (let f = 1; f < 4; f++) twLedge(28, 38, 14, 5, 1.22 + f * 2);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) W3D.round(21.4 + i * 2.64, 38 + s * 2.2, 0.16, 6, 1);
  const ramp = [[21.2, 0.9], [25.7, 3.22], [30.2, 5.22], [34.8, 7.22]];
  for (let i = 1; i < 4; i++) {
    const [a, p] = ramp[i - 1],
      [b, q] = ramp[i];
    twSlope((a + b) / 2, 41.05, H, 1.1, b - a, p, q);
  }
  twPlace(
    28,
    41.05,
    0,
    H,
    M => {
      for (let i = 1; i < 4; i++) {
        const [a, p] = ramp[i - 1],
          [b, q] = ramp[i];
        twSlab(M, 1.1, b - a, p, q, "#c99a5f", { z: (a + b) / 2 - 28, t: 0.1 });
        for (let j = 0; j < 9; j++) {
          const u = (j + 0.5) / 9;
          M.box(1.1, 0.03, 0.07, "#8a5a34", 0, lerp(p, q, u), lerp(a, b, u) - 28, { shade: 1 });
        }
        for (const s of [-1, 1]) M.box(0.1, q - 0.7, 0.1, "#e8a03a", s * 0.5, 0.6, b - 28.1);
      }
    },
    M => {
      for (let i = 1; i < 4; i++)
        twSlab(M, 1.1, ramp[i][0] - ramp[i - 1][0], ramp[i - 1][1], ramp[i][1], "#c99a5f", {
          z: (ramp[i][0] + ramp[i - 1][0]) / 2 - 28,
        });
    },
  );
  W3D.block(28, 33, 1.4, 1.4, 0, 0, 17.6, false);
  W3D.block(28, 33, 0.7, 0.7, 0, 17.6, 23, false);
  for (let i = 0; i < 15; i++) {
    const a = 1.2 + i * 0.98,
      x = 28 + Math.cos(a) * 1.5,
      z = 33 + Math.sin(a) * 1.5,
      q = 2.1 + i * 1.12;
    twLedge(x, z, 1.15, 1.15, q, -a);
    twPlace(
      x,
      z,
      q,
      -a,
      M => {
        M.box(1.1, 0.08, 1.1, i % 2 ? "#ffc93c" : "#e8a03a", 0, -0.08, 0, { shade: 1 });
        for (const s of [-0.3, 0, 0.3]) M.box(1.1, 0.02, 0.05, "#5a5d66", 0, 0, s, { shade: 1 });
        for (const s of [-1, 1]) M.beam([0.4, -0.08, s * 0.4], [-0.7, -0.7, s * 0.4], 0.03, "#5a5d66");
      },
      null,
    );
  }
  for (const [x, z, w, d] of [[28, 34.4, 3.4, 0.9], [28, 31.6, 3.4, 0.9], [29.4, 33, 0.8, 1.9]]) {
    twLedge(x, z, w, d, 18.05);
    twPlace(x, z, 18.05, 0, M => M.box(w, 0.1, d, "#ffc93c", 0, -0.1, 0, { shade: 1 }));
  }
  twLedge(20.4, 32.98, 12.8, 1.1, 19.36);
  twPlace(
    20.4,
    32.98,
    19.36,
    0,
    M => {
      M.box(12.8, 0.08, 1.1, "#7a808c", 0, -0.08, 0, { shade: 1 });
      for (let i = 0; i < 16; i++) M.box(0.05, 0.02, 1.1, "#565e6d", -6 + i * 0.8, 0, 0, { shade: 1 });
      for (let i = 0; i < 6; i++) M.box(0.04, 0.7, 0.04, "#ffc93c", -6.2 + i * 2.5, 0, 0.53, { shade: 1 });
      M.box(12.6, 0.04, 0.04, "#ffc93c", 0, 0.68, 0.53, { shade: 1 });
    },
    M => M.box(12.8, 0.1, 1.1, "#7a808c", 0, -0.1, 0),
  );
  RAILS.push({
    kind: "zip",
    pts: [[21, 21.4, 32.2], [-11.2, ROOFY(5) + 2, -27.6]],
  });
  twPlace(21, 32.5, 19.36, 0, M => {
    for (const s of [-1, 1]) M.box(0.08, 2.1, 0.08, "#c4513a", s * 0.55, 0, 0);
    M.box(1.2, 0.1, 0.1, "#c4513a", 0, 2.1, 0);
  });
  twLedge(17, -1, 0.8, 7.4, 8.12);
  RAILS.push(
    {
      kind: "rail",
      pts: [[17, 8.16, 2.6], [17, 8.16, -4.6]],
    },
    {
      kind: "rail",
      pts: [[16.7, 8.2, -4.4], [9.6, 7.3, -6.4]],
    },
    {
      kind: "rail",
      pts: [[34.9, 7.27, 35.6], [21.2, 7.27, 35.6]],
    },
  );
  string([9.6, 7.25, -6.4], [16.7, 8.15, -4.4], 0.02, 14, ["#ffd07a", "#ff8a5a", "#7fd0c4"]);

  // the roof of the café: a terrace
  y = 7.2;
  twPlace(
    3,
    -8.4,
    y,
    0,
    M => {
      for (let i = 0; i < 12; i++) M.floor(0.98, 6.8, i % 2 ? "#c99a5f" : "#d6aa70", -5.5 + i, 0.02, 0);
    },
    null,
  );
  for (const [x, z, a] of [[-1.4, -6.6, "#2f6b4a"], [3, -9.8, "#c4513a"], [7.2, -6.8, "#2f6b4a"]]) {
    twPlace(x, z, y, x, M => {
      twParasol(M, 0, 0, 0, a, "#fbf6ea", 1.2);
      twTable(M, 0, 0, 0);
    });
    W3D.round(x, z, 0.3, 1, y);
  }
  twBed(-2.9, -9.6, y, 0.8, 3.4, 0, 0);
  twBed(3, -11.6, y, 4, 0.8, 0, 1);
  twBed(9, -10, y, 0.8, 3, 0, 2);
  RAILS.push({
    kind: "rail",
    pts: [[-3.5, y + 0.05, -4.66], [9.5, y + 0.05, -4.66]],
  });
  for (const x of [-1, 7]) for (const s of [-1, 1]) twBounce(x + s, -4.05, 9.4, 3.52);
  for (const x of [-1, 7]) twLedge(x, -4.1, 4, 1, 3.52);

  // ---------- on the ground ----------
  // the skate square
  {
    const X = -41,
      G = "#c3ccd6",
      Q = "#e87f5a",
      quarter = (x, z, ry, w) => {
        const n = 12,
          R = 1.7,
          at = u => 1 + R * (1 - Math.cos(u * H)),
          len = 2.3;
        for (let i = 0; i < n; i++) {
          const [a, b] = twAt(x, z, ry, 0, ((i + 0.5) / n) * len);
          W3D.plat(a, b, w, len / n + 0.02, ry, at((i + 1) / n));
          if (i > 4) W3D.block(a, b, w, len / n, ry, 0, at((i + 1) / n), false);
        }
        const [a, b] = twAt(x, z, ry, 0, len + 0.55);
        twBox(a, b, w, 1.1, 0, 1 + R, ry);
        const c = [-1, 1].map(s => {
          const [e, f] = twAt(x, z, ry, (s * w) / 2, len + 0.02);
          return [e, 1.06 + R, f];
        });
        RAILS.push({ kind: "rail", pts: c });
        twPlace(
          x,
          z,
          1,
          ry,
          M => {
            for (let i = 0; i < 6; i++)
              twSlab(M, w, len / 6, at(i / 6) - 1, at((i + 1) / 6) - 1, i % 2 ? "#d3dae2" : G, {
                z: ((i + 0.5) / 6) * len,
                foot: 0,
              });
            M.box(w, R, 1.1, Q, 0, 0, len + 0.55);
            for (let i = 0; i < w - 0.5; i++)
              M.box(
                0.62,
                0.62,
                0.05,
                ["#fffdf4", "#ffc93c", "#2f74c0"][i % 3],
                i - (Math.ceil(w - 0.5) - 1) / 2,
                0.5 + (i % 2) * 0.3,
                len + 1.11,
                { shade: 1 },
              );
            M.box(w, 0.05, 1.1, "#e4e8ee", 0, R, len + 0.55, { shade: 1 });
            M.beam([-w / 2, R + 0.04, len + 0.02], [w / 2, R + 0.04, len + 0.02], 0.045, "#7a808c");
          },
          M => {
            twSlab(M, w, len, 0, R, G, { z: len / 2, foot: 0 });
            M.box(w, R, 1.1, Q, 0, 0, len + 0.55);
          },
        );
      };
    twPlace(
      X,
      -14,
      1,
      0,
      M => {
        M.floor(8.6, 18.4, "#aab6c4", 0, 0.035, 0);
        M.floor(2.6, 18.4, "#8fb7d6", -2.6, 0.04, 0);
        for (const [u, v, w, c] of [[2.6, 5.4, 2.2, "#ffc93c"], [2.9, -4.2, 1.7, "#e87f5a"], [-2.6, 1, 1.9, "#fffdf4"]])
          M.cyl(w, w, 0.012, 14, c, u, 0.035, v, { shade: 1 });
      },
      M => M.floor(8.6, 18.4, "#aab6c4", 0, 0.05, 0),
    );
    W3D.rug(X, -14, 8.6, 18.4, 0, 0.035);
    quarter(X, -20.6, P, 8.2);
    quarter(-43.2, -7.5, 0, 4);
    twSlope(X, -16.9, 0, 3, 2, 1, 1.75, true);
    twSlope(X, -11.1, 0, 3, 2, 1.75, 1, true);
    twBox(X, -14, 3, 3.8, 0, 1.75);
    twPlace(
      X,
      -14,
      1,
      0,
      M => {
        twSlab(M, 3, 2, 0, 0.75, G, { z: -2.9, foot: 0 });
        twSlab(M, 3, 2, 0.75, 0, G, { z: 2.9, foot: 0 });
        M.box(3, 0.75, 3.8, "#d3dae2");
        M.box(3.04, 0.12, 3.84, "#2f74c0", 0, 0.3, 0, { shade: 1 });
        for (const q of [-2.2, 0, 2.2]) M.box(0.06, 0.5, 0.06, "#5a5d66", 0, 0.7, q, { shade: 1 });
      },
      M => M.box(3, 0.75, 5.4, "#d3dae2"),
    );
    RAILS.push(
      {
        kind: "rail",
        pts: [[X, 2.26, -16.3], [X, 2.26, -11.7]],
      },
      {
        kind: "rail",
        pts: [[-37.9, 1.55, -17.4], [-37.9, 1.55, -10.4]],
      },
      {
        kind: "rail",
        pts: [[-44.55, 1.6, -17], [-44.55, 1.6, -10.8]],
      },
    );
    twBox(-44.5, -13.9, 0.8, 6.2, 0, 1.55);
    twPlace(-44.5, -13.9, 1, 0, M => {
      M.box(0.8, 0.55, 6.2, "#d9763f");
      M.box(0.84, 0.07, 6.24, "#fffdf4", 0, 0.5, 0, { shade: 1 });
    });
    twPlace(-37.9, -13.9, 1, 0, M => {
      for (const q of [-3.3, -1.1, 1.1, 3.3]) M.box(0.06, 0.52, 0.06, "#5a5d66", 0, 0, q, { shade: 1 });
    });
    twBox(-45.7, -14, 0.3, 10, 0, 3.2);
    RAILS.push({
      kind: "rail",
      pts: [[-45.7, 3.25, -18.9], [-45.7, 3.25, -9.1]],
    });
    twPlace(
      -45.7,
      -14,
      1,
      H,
      M => {
        M.box(10, 2.2, 0.3, "#2f4f7a");
        const C = ["#ff6f91", "#ffc93c", "#4fb3ff", "#5dcf7a", "#fffdf4", "#ff9a3f"];
        for (const s of [1, -1])
          for (let i = 0; i < 16; i++) {
            const u = -4.6 + (i % 8) * 1.3,
              v = 0.1 + (i > 7 ? 1 : 0),
              q = hash2(i, 5),
              [r, g, b] = rgbOf(C[i % 6]),
              f = M.n;
            M.room(6, 12);
            if (q < 0.5) {
              M.v(s * (u - 0.5), v, s * 0.17, r, g, b);
              M.v(s * (u + 0.55), v, s * 0.17, r, g, b);
              M.v(s * (u + (q - 0.25) * 1.6), v + 0.95, s * 0.17, r, g, b);
              M.t(f, f + 1, f + 2);
            } else {
              for (let j = 0; j < 6; j++) {
                const a = (j / 6) * TAU;
                M.v(s * (u + Math.cos(a) * 0.46), v + 0.48 + Math.sin(a) * 0.46, s * 0.17, r, g, b);
              }
              for (let j = 1; j < 5; j++) M.t(f, f + j, f + j + 1);
            }
          }
        M.box(10.1, 0.08, 0.4, "#fffdf4", 0, 2.16, 0, { shade: 1 });
      },
      M => M.box(10, 2.2, 0.3, "#2f4f7a"),
    );
    twPerson(-38, -6.2, 2.4, 1, ["Rails are for grinding. Jump on!", "Try the blue box first."]);
    twPerson(-42.6, -23.4, 0, 2.7, ["Drop in! It feels like flying."]);
  }
  // the playground
  {
    const X = -41.2,
      Z = 14;
    twPlace(
      X,
      Z,
      1,
      0,
      M => {
        M.cyl(4.7, 4.7, 0.03, 16, "#e8905a", 0, 0.01, 0, { shade: 1 });
        M.cyl(2.2, 2.2, 0.02, 14, "#7fd0c4", 3.8, 0.03, -2.4, { shade: 1 });
        M.cyl(1.5, 1.5, 0.02, 12, "#ffd96a", -2.1, 0.03, 2.8, { shade: 1 });
      },
      M => M.cyl(4.7, 4.7, 0.05, 12, "#e8905a"),
    );
    // the slide: steps at the back, a deck with a roof, the way down
    twSlope(-43.6, 8.2, 0, 1.1, 2.6, 1, 3, true);
    twBox(-43.6, 10.2, 1.5, 1.5, 0, 3);
    twSlope(-43.6, 12.75, 0, 1, 3.6, 2.95, 1.2, true);
    twPlace(
      -43.6,
      10.2,
      1,
      0,
      M => {
        for (let i = 0; i < 8; i++) M.box(1.05, 0.25 * (i + 1), 0.33, i % 2 ? "#4fb3ff" : "#7fc8ff", 0, 0, -3.15 + i * 0.325);
        M.box(1.5, 2, 1.5, "#ffc93c");
        M.box(1.6, 0.1, 1.6, "#fffdf4", 0, 1.92, 0, { shade: 1 });
        M.pane(0.7, 1.1, "#8a5a34", -0.76, 0.2, 0, { ry: -H });
        for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(0.09, 1.6, 0.09, "#c93a74", i * 0.68, 2, j * 0.68);
        M.cyl(1.25, 0.02, 0.9, 6, "#c93a74", 0, 3.6, 0);
        twSlab(M, 1, 3.6, 1.97, 0.2, "#ff6f91", { z: 2.55, t: 0.1 });
        for (const s of [-1, 1]) twSlab(M, 0.08, 3.6, 2.2, 0.42, "#ffa3b8", { x: s * 0.5, z: 2.55, t: 0.3 });
      },
      M => {
        M.box(1.5, 2, 1.5, "#ffc93c");
        M.cyl(1.25, 0.02, 0.9, 6, "#c93a74", 0, 3.6, 0);
        twSlab(M, 1, 3.6, 1.97, 0.2, "#ff6f91", { z: 2.55, t: 0.1 });
      },
    );
    TOWN.spins.push({ x: -37.4, z: 11.6, y: 1.32, r: 1.3, v: 0, a: 0, min: 0, kind: "round" });
    [[-39.6, 16.4, 0.45, 7.2, "#e0403a"], [-37.9, 17.4, 0.8, 8.4, "#ffb52e"], [-39.3, 18.6, 1.25, 9.6, "#8f6bff"]].forEach(([x, z, h, up, c]) => {
      twBox(x, z, 1.1, 1.1, 1, 1 + h);
      twBounce(x, z, up, 1 + h);
      twPlace(
        x,
        z,
        1,
        0,
        M => {
          M.cyl(0.2, 0.26, h - 0.1, 7, "#fff3d6");
          M.cyl(0.72, 0.46, 0.26, 10, c, 0, h - 0.26, 0);
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU;
            M.cyl(0.1, 0.1, 0.02, 6, "#fffdf4", Math.cos(a) * 0.3, h - 0.01, Math.sin(a) * 0.3, { shade: 1 });
          }
        },
        M => M.cyl(0.72, 0.46, 0.4, 7, c, 0, h - 0.4, 0),
      );
    });
    twPlace(
      -43.4,
      18.6,
      1,
      H,
      M => {
        for (const u of [-1.9, 1.9]) for (const s of [-1, 1]) M.beam([u, 0, s * 0.75], [u, 2.4, 0], 0.05, "#2f8f56");
        M.beam([-2, 2.4, 0], [2, 2.4, 0], 0.06, "#ffc93c");
      },
      null,
    );
    for (const s of [-1, 1]) for (const e of [-0.75, 0.75]) W3D.round(-43.4 + e, 18.6 + s * 1.9, 0.1, 1.2);
    RAILS.push({
      kind: "rail",
      pts: [[-43.4, 3.5, 16.6], [-43.4, 3.5, 20.6]],
    });
    twPerson(-37.6, 20.4, -2, 1, ["The mushrooms bounce! Do all three.", "I can go down the slide backwards."]);
  }
  // the market street
  {
    const STALLS = [
      [38.6, -20.4, H, "#c4513a", 0], [38.6, -15, H, "#2f8f56", 1], [38.6, -9.6, H, "#e0a02f", 2],
      [44.6, -17.7, -H, "#2f74c0", 3], [44.6, -12.3, -H, "#c93a74", 4],
    ],
      FOOD = [
        ["#e0403a", "#ff7a3f"], ["#5fae4a", "#a5d86a"], ["#ffc93c", "#ffe08a"], ["#7fc8ff", "#e4eef5"], ["#c93a74", "#ff9ab8"],
      ];
    STALLS.forEach(([x, z, ry, c, n]) => {
      twBox(x, z, 2.6, 1.1, 0, 1.92, ry);
      const [ax, az] = twAt(x, z, ry, 0, 0.35);
      twLedge(ax, az, 2.9, 2, 3.3, ry);
      for (const s of [-0.8, 0.8]) {
        const [bx, bz] = twAt(x, z, ry, s, 0.35);
        twBounce(bx, bz, 8, 3.3);
      }
      const [cx, cz] = twAt(x, z, ry, 1.85, 0.3);
      twBox(cx, cz, 0.75, 0.75, 1, 1.7, ry);
      twPlace(
        x,
        z,
        1,
        ry,
        M => {
          M.box(2.6, 0.85, 1.1, "#a8743f", 0, 0, 0, { trim: 2 });
          M.box(2.7, 0.07, 1.2, "#8a5a34", 0, 0.85, 0);
          for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(0.07, 2.2, 0.07, "#fffdf4", i * 1.3, 0, 0.35 + j * 0.9);
          for (let i = 0; i < 4; i++) {
            const u = -0.96 + i * 0.64;
            M.box(0.58, 0.16, 0.9, "#c99a5f", u, 0.92, 0.04);
            M.box(0.6, 0.055, 0.055, "#885637", u, 1.04, 0.5);
            M.pane(0.32, 0.19, "#fff1c6", u, 0.79, 0.615);
            M.pane(0.2, 0.035, "#59422e", u, 0.9, 0.62);
            M.pane(0.12, 0.024, c, u, 0.845, 0.62);
            for (let j = 0; j < 6; j++)
              M.cyl(
                0.12,
                0.07,
                0.15,
                5,
                FOOD[(n + i) % 5][j % 2],
                u - 0.14 + (j % 2) * 0.28,
                1.05,
                -0.24 + Math.floor(j / 2) * 0.28,
                { shade: 0.9 },
              );
          }
          twSlab(M, 2.9, 1, 2.2, 2.34, c, { z: -0.15, t: 0.08 });
          twSlab(M, 2.9, 1, 2.34, 2.2, c, { z: 0.85, t: 0.08 });
          for (const u of [-0.97, 0, 0.97]) {
            twSlab(M, 0.48, 1, 2.215, 2.355, "#fffdf4", { x: u, z: -0.15, t: 0.02 });
            twSlab(M, 0.48, 1, 2.355, 2.215, "#fffdf4", { x: u, z: 0.85, t: 0.02 });
          }
          for (let i = 0; i < 9; i++) M.box(0.3, 0.2, 0.03, i % 2 ? "#fffdf4" : c, -1.28 + i * 0.32, 1.96, 1.36, { shade: 1 });
          M.box(0.75, 0.7, 0.75, "#b98450", 1.85, 0, 0.3, { trim: 2 });
          M.box(0.79, 0.08, 0.79, "#8a5a34", 1.85, 0.58, 0.3);
          for (const side of [-1, 1]) {
            M.beam([side * 1.3, 1.65, 1.25], [side * 1.3, 2.2, 0.7], 0.035, "#915433");
            M.box(0.1, 0.82, 0.05, "#704226", side * 1.22, 0.03, 0.56);
          }
          M.box(2.54, 0.08, 0.055, "#704226", 0, 0.085, 0.56);
          M.beam([1.52, 0.1, 0.69], [2.18, 0.59, 0.69], 0.046, "#865430");
          M.pane(0.79, 0.08, "#8a5a34", 1.85, 0.07, 0.692);
          M.pane(0.21, 0.08, "#4e382d", 1.85, 0.46, 0.681);
        },
        M => {
          M.box(2.6, 0.9, 1.1, "#a8743f");
          M.box(2.9, 0.15, 2, c, 0, 2.15, 0.35);
        },
      );
    });
    twPlace(
      41.6,
      -5.4,
      1,
      0,
      M => {
        for (const s of [-1, 1]) M.cyl(0.1, 0.08, 3.6, 6, "#2f6b4a", s * 2.4, 0, 0);
        M.box(4.9, 0.8, 0.12, "#c4513a", 0, 2.8, 0);
        M.sign(MARKET, 4.4, 0.74, 0, 2.83, 0.07);
        M.sign(MARKET, 4.4, 0.74, 0, 2.83, -0.07, { ry: P });
      },
      M => M.box(4.9, 0.8, 0.12, "#c4513a", 0, 2.8, 0),
    );
    for (const s of [-1, 1]) W3D.round(41.6 + s * 2.4, -5.4, 0.12, 3.5);
    for (let i = 0; i < 4; i++)
      string(
        [38.8, 4.7, -20 + i * 4.6],
        [44.4, 4.7, -18.6 + i * 4.6],
        0.3,
        12,
        ["#ff6f91", "#ffc93c", "#4fb3ff", "#5dcf7a", "#fffdf4"],
        0,
      );
    twPerson(37.6, -15, H, 1, ["Taste this mango, it's on me.", "The awnings bounce. I pretend not to notice."]);
    twPerson(45.5, -12.3, -H, 1, ["Fresh flowers for the roof?", "Someone has been running on my awning again."]);
    loopOf([[41.6, -21.5], [41.6, -7]], 2, ["Which one is the sweetest?", "I only came for one lemon."]);
  }
  // food trucks and tables
  for (const [x, z, c, c2, T] of [[43.2, 9.6, "#2f8f56", "#ffe45c", TACOS], [43.2, 17.8, "#c93a74", "#fffdf4", GELO]]) {
    twBox(x, z, 4.2, 1.9, 0, 3.55, -H);
    const [ax, az] = twAt(x, z, -H, -0.3, 1.4);
    twLedge(ax, az, 2.5, 0.9, 2.98, -H);
    for (const s of [-0.6, 0.6]) {
      const [bx, bz] = twAt(x, z, -H, s - 0.3, 1.4);
      twBounce(bx, bz, 8.4, 2.98);
    }
    twPlace(
      x,
      z,
      1,
      -H,
      M => {
        M.box(4.2, 2.1, 1.9, c, 0, 0.35, 0);
        M.box(4.24, 0.22, 1.94, c2, 0, 1, 0, { shade: 1 });
        M.box(4.3, 0.1, 2, "#fffdf4", 0, 2.45, 0, { shade: 1 });
        M.box(1, 1.2, 1.8, c, 2.45, 0.35, 0, { tx: 0.75 });
        M.pane(1.5, 0.7, "#bfe4f7", 2.9, 1, 0, { ry: H });
        M.box(2.4, 0.95, 0.06, "#3a2a22", -0.3, 1.2, 0.94);
        M.box(2.4, 0.06, 0.4, "#e4e8ee", -0.3, 1.15, 1.12);
        for (let i = 0; i < 4; i++)
          M.cyl(0.09, 0.11, 0.2, 6, [c2, "#ff9a3f", "#fffdf4", "#7fd0c4"][i], -1.1 + i * 0.5, 1.21, 1.12);
        M.sign(T, 2.6, 0.56, -0.3, 2.55, 0.9);
        M.box(2.7, 0.6, 0.06, "#2a2d36", -0.3, 2.53, 0.86);
        twSlab(M, 2.5, 0.95, 2.2, 1.95, c2, { x: -0.3, z: 1.42, t: 0.05 });
        for (const u of [-1.35, 2.2]) for (const s of [-1, 1]) twWheel(M, u, 0.3, s * 0.86, 0.3);
        M.cyl(0.14, 0.14, 0.5, 6, "#8d95a3", -1.5, 2.5, -0.5);
      },
      M => {
        M.box(4.2, 2.1, 1.9, c, 0, 0.35, 0);
        M.box(1, 1.2, 1.8, c, 2.45, 0.35, 0);
      },
    );
    twSteam(x + 0.5, 4.1, z - 1.5, 0.7);
  }
  for (const [x, z, a, b] of [
    [39, 7.4, "#ffc93c", "#fffdf4"], [39, 13.4, "#4fb3ff", "#fffdf4"], [39, 20.6, "#ff6f91", "#fffdf4"],
  ]) {
    twPlace(
      x,
      z,
      1,
      z,
      M => {
        twParasol(M, 0, 0, 0, a, b, 1.3);
        twTable(M, 0, 0, 0, "#c99a5f", a);
      },
      M => M.cyl(1.3, 0.1, 0.45, 6, a, 0, 1.9, 0),
    );
    W3D.round(x, z, 0.45, 0.75, 1);
  }
  string([38, 4, 9.6], [44.4, 4.4, 13.6], 0.3, 14, ["#ffd07a", "#ff8a5a", "#7fd0c4"]);
  string([44.4, 4.4, 13.6], [38, 4, 17.4], 0.3, 14, ["#ffd07a", "#ff8a5a", "#7fd0c4"]);
  for (const [x, z] of [[38, 9.6], [44.4, 13.6], [38, 17.4]]) {
    twPlace(x, z, 1, 0, M => M.cyl(0.07, 0.05, 3.4, 5, "#5a5d66"));
    W3D.round(x, z, 0.1, 3);
  }
  twPerson(40.8, 11.6, 1.2, 1, ["One pastel, please. No, two.", "Eat first, code later."]);
  twPerson(41, 18.6, 1.6, 1, ["The basil one. Trust me."]);
  // the metro: a quick way to Tokyo
  twMetro(14.2, -9, 0, METRO, 2, "#1f6fd0", "Take the metro to Tokyo");
  // the band
  {
    const X = -16.4,
      Z = 11;
    twBox(X, Z, 4.6, 2.4, 0, 1.3);
    twPlace(
      X,
      Z,
      1,
      P,
      M => {
        M.box(4.6, 0.3, 2.4, "#8a5a34");
        M.box(4.7, 0.06, 2.5, "#c99a5f", 0, 0.28, 0, { shade: 1 });
        M.box(4.6, 1.9, 0.1, "#c93a74", 0, 0.3, -1.2);
        for (let i = 0; i < 5; i++)
          M.box(0.5, 1.7, 0.04, i % 2 ? "#ffc93c" : "#e87fa4", -1.8 + i * 0.9, 0.4, -1.13, { shade: 1 });
        for (const s of [-1, 1]) {
          M.box(0.55, 1, 0.5, "#2a2d36", s * 2, 0.34, -0.6);
          M.cyl(0.2, 0.2, 0.03, 8, "#5a5d66", s * 2, 0.8, -0.34, { shade: 1 });
        }
        M.model(model("drum_kit"), 0, 0.34, -0.55, 0, 0.8);
        M.model(model("mic_stand"), -1.1, 0.34, 0.7, 0, 0.9);
      },
      M => {
        M.box(4.6, 0.3, 2.4, "#8a5a34");
        M.box(4.6, 1.9, 0.1, "#c93a74", 0, 0.3, -1.2);
      },
    );
    W3D.block(X, Z + 1.2, 4.6, 0.2, 0, 1, 3.2, false);
    W3D.round(X, Z + 0.5, 0.6, 1, 1.3);
    twPerson(X, Z + 0.05, P, 1.34, ["One, two, three, four!"]);
    twPerson(X - 1.3, Z - 0.4, P, 1.34, ["We only know three songs. All good ones."]);
    twPerson(X - 2, 6.4, 0.3, 1, ["I come here every lunch break."]);
  }
  // water jets in the paving
  {
    const X = 25,
      Z = 9.7;
    twPlace(
      X,
      Z,
      1,
      0,
      M => {
        M.floor(4.4, 4.4, "#4f8fb4", 0, 0.04, 0);
        M.floor(4, 4, "#86bcd4", 0, 0.045, 0);
        for (const [u, v] of [[0, 0], [-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) {
          M.cyl(0.24, 0.24, 0.06, 8, "#5a7f9a", u, 0.03, v, { shade: 1 });
          M.cyl(0.14, 0.14, 0.07, 6, "#2f4f6a", u, 0.03, v, { shade: 1 });
        }
      },
      null,
    );
    W3D.rug(X, Z, 4.4, 4.4, 0, 0.045);
    [[0, 0], [-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]].forEach(([u, v], i) => TOWN.jets.push({ x: X + u, z: Z + v, h: 0, at: i / 5 }));
  }
  // bikes and their lane
  {
    const lane = (x, z, w) =>
      twPlace(
        x,
        z,
        1,
        0,
        M => {
          M.floor(w, 0.95, "#5fae7a", 0, 0.036, 0);
          for (let i = 0; i < w / 4; i++) chevron(M, -w / 2 + 2 + i * 4, 0.042, 0, z > 0 ? H : -H, 0.24, "#fffdf4", 0);
        },
        M => M.floor(w, 0.9, "#5fae7a", 0, 0.05, 0),
      );
    for (const s of [-1, 1])
      for (const [x, w] of [[-20.6, 13.6], [0, 20.4], [20.6, 13.6]]) {
        lane(x, s * 22.35, w);
        W3D.rug(x, s * 22.35, w, 0.95, 0, 0.036);
      }
    for (const [x, z] of [[22, -25.6], [-6.8, -25.6], [-15.4, 25.7]])
      twPlace(x, z, 1, 0, M => {
        for (let i = 0; i < 3; i++) M.beam([-0.7 + i * 0.7, 0, -0.5], [-0.7 + i * 0.7, 0.5, -0.5], 0.03, "#8d95a3");
        M.beam([-1, 0.5, -0.5], [1, 0.5, -0.5], 0.03, "#8d95a3");
        for (const s of [-0.35, 0.35]) M.model(coarse("bicycle"), s, 0, 0.1, H + 0.1, 1);
      });
  }

  // ---------- the park behind the south row ----------
  {
    const X = -14,
      Z = 45.4;
    twBox(X, Z, 4.2, 4.2, 0, 1.55);
    twPlace(
      X,
      Z,
      1,
      0,
      M => {
        M.cyl(2.9, 2.8, 0.55, 8, "#efe6d0");
        M.cyl(2.85, 2.85, 0.05, 8, "#c96f5a", 0, 0.53, 0, { shade: 1 });
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 8) * TAU;
          M.box(0.12, 2.3, 0.12, "#fffdf4", Math.cos(a) * 2.4, 0.55, Math.sin(a) * 2.4);
        }
        M.cyl(3, 1.5, 0.7, 8, "#2f8f7a", 0, 2.8, 0, { cap: false });
        M.cyl(1.5, 0.1, 0.9, 8, "#3aa58c", 0, 3.5, 0);
        M.blob(0.14, 0.14, 0.14, "#ffc93c", 0, 4.45, 0, { rough: 0 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU,
            b = ((i + 1) / 8) * TAU;
          if (i !== 6)
            M.beam([Math.cos(a) * 2.4, 0.95, Math.sin(a) * 2.4], [Math.cos(b) * 2.4, 0.95, Math.sin(b) * 2.4], 0.03, "#2f8f7a");
        }
      },
      M => {
        M.cyl(2.9, 2.8, 0.55, 8, "#efe6d0");
        M.cyl(3, 0.1, 1.6, 8, "#2f8f7a", 0, 2.8, 0);
      },
    );
    twLedge(X, Z, 3.4, 3.4, 4.4);
    W3D.plat(X, Z - 2.5, 1.5, 0.9, 0, 1.28);
    W3D.rug(-4.6, 46.2, 5.2, 5.2, 0, 0.042);
    twPlace(
      -4.6,
      46.2,
      1,
      0,
      M => {
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) M.floor(0.8, 0.8, (i + j) % 2 ? "#3a4150" : "#fbf6ea", -2 + i * 0.8, 0.045, -2 + j * 0.8);
        M.floor(5.2, 5.2, "#a8743f", 0, 0.038, 0);
      },
      null,
    );
    [
      [-6.6, 44.2, 0, 1.2], [-5.8, 44.2, 0, 0.8], [-3.4, 45, 0, 1], [-2.6, 48.2, 1, 1.3], [-5, 47.4, 1, 0.8],
      [-4.2, 46.6, 1, 0.8], [-6.6, 48.2, 1, 1],
    ].forEach(([x, z, dark, h]) => {
      const c = dark ? "#2f3546" : "#f4e9d0";
      W3D.round(x, z, 0.27, h);
      W3D.plat(x, z, 0.5, 0.5, 0, 1 + h);
      twPlace(x, z, 1, 0, M => {
        M.cyl(0.3, 0.26, 0.14, 8, c);
        M.cyl(0.22, 0.12, h - 0.4, 8, c, 0, 0.14, 0, { cap: false });
        M.cyl(0.13, 0.2, 0.1, 8, c, 0, h - 0.3, 0);
        if (h > 0.9) {
          M.cyl(0.18, 0.13, 0.2, 8, c, 0, h - 0.2, 0);
          M.box(0.09, 0.16, 0.09, "#ffc93c", 0, h, 0);
        } else M.cyl(0.17, 0.06, 0.2, 7, c, 0, h - 0.2, 0);
      });
    });
    for (const [x, z, s] of [[-9.4, 40.6, 1], [1, 43.6, 1.1], [1.4, 49, 0.9], [-19, 48.6, 1], [-19.4, 40, 0.95]])
      k("tree_oak", x, z, { s, ry: x });
    for (const [x, z, w, ry] of [[-17.6, 42.6, 1.6, 0], [-10.4, 42.6, 1.6, 0], [-8.6, 49.6, 3, 0]])
      twBed(x, z, 0.98, w, 0.8, ry, x & 1);
    k("bench_city", -17, 41.9 - 2, { ry: 0 });
    k("bench_city", -9, 47.4, { ry: -H });
    k("kiosk", 3.6, 40, { ry: -H });
    loopOf(
      [[-8, 42.4], [-18, 42.6], [-18.6, 48], [-10, 48.8]],
      2,
      ["Best bench in the city.", "Have you been up in the balloon?"],
    );
    twPlace(
      -28,
      46.6,
      1,
      0,
      M => {
        M.cyl(2.2, 2.1, 0.16, 12, "#efe6d0");
        M.cyl(1.5, 1.5, 0.02, 12, "#e87f5a", 0, 0.16, 0, { shade: 1 });
        for (let i = 0; i < 4; i++) {
          const a = i * H + 0.78;
          M.box(0.2, 0.4, 0.2, "#8a5a34", Math.cos(a) * 1.9, 0.1, Math.sin(a) * 1.9);
        }
      },
      null,
    );
    twLedge(-28, 46.6, 3.6, 3.6, 1.16);
    twPerson(-25.4, 44.6, -0.6, 1, ["Step in and wait. It goes up by itself.", "Glide off at the top. Everybody does."]);
    KEEP.push([-28, 46.6, 4]);
  }

  // people on the roofs
  twPerson(-31.6, -28.9, 1, ROOFY(6), ["Shh. Good chapter.", "I come up here to read."]);
  twPerson(-1.6, -29.2, 0.4, ROOFY(9), ["Tomatoes grow better up here.", "Mind the bees."]);
  twPerson(10.8, 27.9, 0.3, ROOFY(7), ["From here you can walk out on the crane."]);
  twPerson(1.2, 28.8, 3, ROOFY(6), ["My pigeons always come back. Mostly."]);
  // coins that show the way
  twCoins([-43, 1.8, -28.6], [-43, 3.4, -32.6], 4);
  twCoins([-41, 11.8, -33], [-37.6, 11.8, -30], 4);
  twCoins([-36.4, 13.3, -29.9], [-34, 15.8, -29.6], 3);
  twCoins([-31.6, 15.5, -29], [-29.4, 16.7, -28], 3);
  twCoins([-27.6, 18.1, -29.4], [-24.4, 19.5, -29], 3, 0.4);
  twCoins([-22, 18, -24], [-22, 5, 0], 9);
  twCoins([-16.8, 17.6, -29], [-13, 14.2, -28.2], 4);
  twCoins([-9, 15, -28.2], [-9, 21, -28.2], 5);
  twCoins([-4, 21, -28.4], [0.6, 21, -30.2], 4);
  twCoins([-4.6, 22.4, -34], [-4.6, 28.2, -34.6], 5);
  twCoins([-11, 28.5, -38], [-7, 28.5, -40.6], 4);
  twCoins([-6.85, 26, -32.6], [-6.85, 5, -3], 9);
  twCoins([3, 18.4, -28.4], [6, 15.8, -29.2], 3, 0.5);
  twCoins([11, 16, -29.6], [13.6, 17.6, -29.6], 3, 0.4);
  twCoins([20.4, 18.8, -32], [23.6, 23, -32], 4);
  twCoins([22.4, 23, -34.5], [17, 23, -37.2], 5);
  twCoins([31.7, 26.8, -39.6], [31.7, 26.8, -37.2], 3);
  twCoins([23, 21.6, -21.6], [3, 16.4, 22], 10);
  twCoins([31, 21, -29], [34, 14.4, -29], 4, 0.8);
  twCoins([-43.2, 2, 28.6], [-43.2, 3.6, 32.4], 4);
  twCoins([-41, 13.7, 29], [-37, 13.7, 30.4], 4);
  twCoins([-36.2, 15, 32], [-33, 17.6, 32], 3);
  twCoins([-25.6, 17.4, 29], [-22.6, 14.2, 29], 3, 0.6);
  twCoins([-17.6, 15, 28], [-17.4, 18.6, 28], 4);
  twCoins([-13, 19.3, 30], [-8, 19.3, 28.8], 4);
  twCoins([-6, 18, 29.6], [-3, 15.6, 29.6], 3, 0.4);
  twCoins([3.4, 16.6, 30], [5.4, 17.5, 30], 2);
  twCoins([13.4, 19.8, 33], [26, 20, 33], 8);
  twCoins([18.4, 19.6, 26], [-8.6, 15.4, -23.6], 12);
  for (let i = 1; i < 15; i += 2) {
    const a = 1.2 + i * 0.98;
    COINS.push([28 + Math.cos(a) * 1.5, 2.8 + i * 1.12, 33 + Math.sin(a) * 1.5]);
  }
  twCoins([22, 1.9, 41], [34, 7.6, 41], 6);
  twCoins([-21.4, 12, 37.6], [-21.4, 4.4, 47.6], 5);
  twCoins([-1.2, 4.4, -4.1], [-1, 8.4, -4.4], 4);
  twCoins([1, 7.9, -7], [6, 7.9, -8.6], 4);
  twCoins([10.4, 8.2, -6.1], [16, 8.9, -4.6], 4);
  twCoins([17, 8.9, -3.6], [17, 8.9, 1.8], 4);
  twCoins([-41, 3, -16], [-41, 3, -12], 3);
  twCoins([-41, 3.4, -22], [-41, 4.4, -20], 3, 0.3);
  twCoins([-39.6, 2.4, 16.4], [-39.3, 6.4, 18.6], 4);
  twCoins([38.9, 5, -20], [38.9, 5, -9], 5, 0.6);
  twCoins([44.2, 5, -17], [44.2, 5, -12.6], 2);
  twCoins([-28, 28, 46.6], [-28, 30, 46.6], 2);
  for (let i = 0; i < 4; i++) COINS.push([25 + [-1.3, 1.3, 1.3, -1.3][i], 3.6, 9.7 + [-1.3, -1.3, 1.3, 1.3][i]]);
};

// ---------- single pieces for the roofs ----------
function twGantry(x, z, y) {
  for (const s of [-1, 1]) W3D.round(x + s * 0.7, z, 0.08, 2.4, y);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      for (const s of [-1, 1]) {
        M.box(0.12, 2.4, 0.12, "#c93a74", s * 0.7, 0, 0);
        M.beam([s * 0.7, 0, -0.7], [s * 0.7, 1.8, 0], 0.04, "#c93a74");
      }
      M.box(1.7, 0.14, 0.14, "#c93a74", 0, 2.36, 0, { shade: 1 });
      M.box(1.2, 0.02, 0.8, "#ffc93c", 0, 0.02, 0.1, { shade: 1 });
      chevron(M, 0, 0.06, 0.1, 0, 0.24, "#14353f", 0);
    },
    M => {
      for (const s of [-1, 1]) M.box(0.12, 2.4, 0.12, "#c93a74", s * 0.7, 0, 0);
      M.box(1.7, 0.14, 0.14, "#c93a74", 0, 2.36, 0);
    },
  );
} // where a zip-line starts
function twGlass(x, z, y) {
  W3D.block(x, z, 2.3, 1.8, 0, y, y + 1.5, false);
  twLedge(x, z, 2.3, 0.7, y + 2.1);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      const F = "#fffdf4";
      M.box(2.2, 0.3, 1.7, "#a8743f");
      for (let i = 0; i < 4; i++) twBush(M, 0.3, 0.7, i % 2 ? "#4f9a42" : "#7cc257", -0.75 + i * 0.5, 0.3, 0, 5);
      for (let i = 0; i < 5; i++) M.box(0.06, 0.06, 0.06, "#e0403a", -0.8 + i * 0.4, 0.75, 0.32, { shade: 1 });
      for (const i of [-1, 0, 1]) for (const j of [-1, 1]) M.box(0.07, 1.5, 0.07, F, i * 1.1, 0, j * 0.86, { shade: 1 });
      for (const j of [-1, 1]) {
        M.box(2.3, 0.07, 0.07, F, 0, 1.46, j * 0.86, { shade: 1 });
        for (const i of [-1, 0, 1]) M.beam([i * 1.1, 1.5, j * 0.86], [i * 1.1, 2.1, 0], 0.035, F);
        M.pane(1, 1.1, "#d5f0ee", j * 0.55, 0.33, -0.87, { ry: Math.PI });
      }
      M.box(2.3, 0.08, 0.08, F, 0, 2.06, 0, { shade: 1 });
      twSlab(M, 2.2, 0.85, 1.52, 2.08, "#d5f0ee", { z: -0.43, t: 0.02 });
    },
    M => {
      M.box(2.3, 1.5, 1.8, "#bfe4dc");
      M.roof(2.3, 0.6, 1.8, "#d5f0ee", 0, 1.5, 0);
    },
  );
}
function twHives(x, z, y) {
  for (const [u, c] of [[-0.45, "#ffd23f"], [0.45, "#7fc8ff"]]) {
    twBox(x + u, z, 0.6, 0.6, y, y + 0.9);
    twPlace(x + u, z, y, 0, M => {
      M.box(0.5, 0.16, 0.5, "#8a5a34");
      for (let i = 0; i < 3; i++) M.box(0.58, 0.22, 0.58, i % 2 ? "#fffdf4" : c, 0, 0.16 + i * 0.22, 0);
      M.box(0.66, 0.07, 0.66, "#8d95a3", 0, 0.82, 0);
      M.box(0.3, 0.04, 0.03, "#3a2a22", 0, 0.2, 0.3);
    });
  }
}
function twIce(x, z, y) {
  W3D.round(x, z, 0.55, 2.5, y);
  twLedge(x, z, 1.1, 1.1, y + 3);
  twBounce(x, z, 9.6, y + 3);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      M.cyl(0.5, 0.42, 0.12, 9, "#fffdf4");
      M.cyl(0.16, 0.62, 1.5, 9, "#e0a45a", 0, 0.12, 0, { cap: false });
      for (let i = 0; i < 5; i++) M.cyl(0.2 + i * 0.1, 0.2 + i * 0.1, 0.04, 9, "#b97f3f", 0, 0.28 + i * 0.28, 0, { cap: false });
      M.cyl(0.7, 0.7, 0.14, 9, "#e0a45a", 0, 1.6, 0);
      M.blob(0.68, 0.6, 0.68, "#ff9ab8", 0, 2.05, 0, { rough: 0.05 });
      M.blob(0.52, 0.46, 0.52, "#fff3d6", 0, 2.66, 0, { rough: 0.05 });
      M.blob(0.13, 0.13, 0.13, "#e0403a", 0.1, 3.13, 0, { rough: 0 });
      M.box(0.12, 1.1, 0.12, "#8a5a34", 0.42, 2.3, -0.2, { ry: 0.4 });
    },
    M => {
      M.cyl(0.16, 0.62, 1.6, 6, "#e0a45a");
      M.cyl(0.6, 0.3, 1.5, 7, "#ff9ab8", 0, 1.6, 0);
    },
  );
}
function twSnake(x, z, y) {
  // a friendly coil: three rings of steps and a head that looks over the square
  const R = [[1.45, 0.62], [1.12, 1.2], [0.8, 1.76]];
  R.forEach(([r, h]) => {
    twLedge(x, z, r * 1.8, r * 1.8, y + h);
    W3D.round(x, z, r, h, y);
  });
  W3D.round(x + 0.2, z + 0.95, 0.3, 2.2, y + 0.6);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      R.forEach(([r, h], k) => {
        twRing(M, r - 0.28, 0.32, h - 0.3, 14, i => ((i + k) % 4 > 1 ? "#3a7bd5" : (i + k) % 4 ? "#5f97e6" : "#ffd23f"));
        M.cyl(r - 0.3, r - 0.3, 0.04, 10, "#2f5fae", 0, h - 0.1, 0, { shade: 1 });
      });
      M.cyl(0.36, 0.26, 0.62, 8, "#3a7bd5", 0.16, 1.6, 0.55, { cap: false });
      M.cyl(0.27, 0.25, 0.22, 8, "#ffd23f", 0.17, 2.2, 0.6, { cap: false });
      M.cyl(0.25, 0.3, 0.3, 8, "#3a7bd5", 0.18, 2.4, 0.7, { cap: false });
      M.blob(0.36, 0.3, 0.46, "#3a7bd5", 0.2, 2.72, 1, { rough: 0.04 });
      for (const s of [-1, 1]) {
        M.blob(0.09, 0.1, 0.08, "#ffffff", 0.2 + s * 0.2, 2.9, 1.25, { rough: 0 });
        M.blob(0.05, 0.06, 0.04, "#14202a", 0.2 + s * 0.21, 2.91, 1.33, { rough: 0 });
      }
      M.box(0.05, 0.02, 0.3, "#e0403a", 0.2, 2.6, 1.55, { shade: 1 });
      M.cyl(0.42, 0.3, 0.1, 8, "#ffc93c", 0.18, 2.98, 0.92);
    },
    M => {
      M.cyl(1.4, 0.8, 1.7, 8, "#3a7bd5");
      M.box(0.5, 1.2, 0.8, "#3a7bd5", 0.2, 1.7, 0.8);
    },
  );
}
function twPergola(x, z, y) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) W3D.round(x + i * 1.4, z + j * 0.9, 0.1, 2, y);
  twLedge(x, z, 3.2, 2.2, y + 2.3);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      const W = "#a8743f";
      for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(0.12, 2.1, 0.12, W, i * 1.4, 0, j * 0.9);
      for (const j of [-1, 1]) M.box(3.2, 0.12, 0.12, W, 0, 2.08, j * 0.9);
      for (let i = 0; i < 6; i++) M.box(0.1, 0.1, 2.3, "#b98450", -1.4 + i * 0.56, 2.2, 0);
      for (let i = 0; i < 7; i++) {
        const u = -1.3 + i * 0.42,
          v = i % 2 ? 0.5 : -0.4;
        twBush(M, 0.3, 0.22, i % 3 ? "#4f9a42" : "#6fb84f", u, 2.22, v, 5);
        M.cyl(0.02, 0.1, 0.26, 5, "#7a3f8f", u + 0.1, 1.88, v);
      }
      M.box(1.9, 0.06, 0.8, "#fffdf4", 0, 0.72, 0, { shade: 1 });
      for (let i = 0; i < 5; i++) M.floor(0.18, 0.78, "#e0403a", -0.76 + i * 0.38, 0.785, 0);
      for (const s of [-1, 1]) {
        M.box(0.08, 0.72, 0.6, W, s * 0.75, 0, 0);
        M.box(1.9, 0.07, 0.3, W, 0, 0.42, s * 0.72);
        M.box(1.6, 0.42, 0.08, W, 0, 0, s * 0.72);
      }
      M.cyl(0.24, 0.24, 0.03, 9, "#e8b03a", -0.3, 0.8, 0, { shade: 1 });
      M.cyl(0.18, 0.18, 0.02, 8, "#e0403a", -0.3, 0.83, 0, { shade: 1 });
    },
    M => {
      M.box(3.2, 0.3, 2.2, "#5a8f42", 0, 2.08, 0);
      M.box(1.9, 0.8, 0.8, "#fffdf4");
    },
  );
  W3D.block(x, z, 1.9, 1.6, 0, y, y + 0.75, false);
}
function twOven(x, z, y) {
  twBox(x, z, 1.4, 1.3, y, y + 1.35);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      M.box(1.4, 0.6, 1.3, "#c4513a");
      M.cyl(0.72, 0.5, 0.5, 9, "#d9c9a8", 0, 0.6, 0);
      M.cyl(0.5, 0.2, 0.24, 9, "#d9c9a8", 0, 1.1, 0);
      M.box(0.62, 0.42, 0.1, "#3a2a22", 0, 0.66, 0.6);
      M.box(0.4, 0.2, 0.06, "#ff9a3f", 0, 0.68, 0.64, { glow: ALWAYS });
      M.box(0.28, 1.1, 0.28, "#c4513a", 0, 1, -0.35);
    },
    M => M.box(1.3, 1.3, 1.2, "#d9c9a8"),
  );
}
function twLook(x, z, y) {
  W3D.round(x, z, 0.25, 1.2, y);
  twPlace(x, z, y, 0.3, M => {
    for (const a of [0, 2.1, 4.2]) M.beam([Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [0, 0.95, 0], 0.035, "#3a4150");
    M.beam([0, 0.95, -0.35], [0, 1.2, 0.5], 0.1, "#e8c25a");
    M.beam([0, 1.16, 0.38], [0, 1.24, 0.62], 0.14, "#3a4150");
  });
} // a telescope
function twPool(x, z, y) {
  // paddling pool with a flamingo that bounces
  for (const s of [-1, 1]) {
    twBox(x, z + s * 1.25, 5.4, 0.3, y, y + 0.45);
    twBox(x + s * 2.6, z, 0.3, 2.6, y, y + 0.45);
  }
  twLedge(x, z, 5.2, 2.4, y + 0.2);
  twLedge(x - 1.2, z, 1.3, 1.3, y + 0.62);
  twBounce(x - 1.2, z, 10, y + 0.62);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      for (const s of [-1, 1]) {
        M.box(5.5, 0.45, 0.3, "#fffdf4", 0, 0, s * 1.25);
        M.box(0.3, 0.45, 2.6, "#fffdf4", s * 2.6, 0, 0);
      }
      M.floor(5, 2.3, "#5fd0e0", 0, 0.3, 0);
      for (let i = 0; i < 6; i++) M.floor(0.9, 0.06, "#d8f6f8", -1.9 + i * 0.75, 0.31, ((i % 3) - 1) * 0.7);
      twRing(M, 0.5, 0.19, 0.44, 12, i => (i % 2 ? "#ff8fb4" : "#ff9fc0"), -1.2);
      M.beam([-0.72, 0.5, 0], [-0.5, 1.15, 0], 0.08, "#ff8fb4");
      M.beam([-0.5, 1.12, 0], [-0.3, 1.2, 0], 0.09, "#ff8fb4");
      M.box(0.16, 0.08, 0.08, "#2a2d36", -0.18, 1.13, 0, { shade: 1 });
    },
    M => {
      M.box(5.5, 0.45, 2.8, "#fffdf4");
      M.floor(5, 2.3, "#5fd0e0", 0, 0.47, 0);
    },
  );
  for (const [u, c] of [[3.6, "#ffc93c"], [4.3, "#4fb3ff"]])
    twPlace(x - u - 1, z + 0.2, y, 0, M => {
      M.box(0.55, 0.08, 1, c, 0, 0.25, 0.2, { shade: 1 });
      twSlab(M, 0.55, 0.7, 0.9, 0.33, c, { z: -0.62, t: 0.07 });
      for (const i of [-0.24, 0.24]) for (const v of [-0.5, 0.6]) M.box(0.05, 0.26, 0.05, "#fffdf4", i, 0, v);
    });
}
function twLoft(x, z, y) {
  twBox(x, z, 1.7, 1.4, y, y + 1.65);
  TOWN.birds.push([x - 1.6, y, z - 1.4, 8]);
  twPlace(
    x,
    z,
    y,
    Math.PI,
    M => {
      M.box(1.6, 1.1, 1.3, "#8fb7ae", 0, 0.3, 0);
      M.roof(1.9, 0.5, 1.7, "#c4513a", 0, 1.4, 0);
      for (const i of [-0.6, 0.6]) for (const j of [-0.45, 0.45]) M.box(0.1, 0.3, 0.1, "#8a5a34", i, 0, j);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) M.box(0.28, 0.3, 0.04, "#2a2d36", -0.48 + i * 0.48, 0.42 + j * 0.46, 0.65);
      M.box(1.6, 0.05, 0.3, "#8a5a34", 0, 0.36, 0.75);
      M.box(1.6, 0.05, 0.3, "#8a5a34", 0, 0.82, 0.75);
    },
    M => {
      M.box(1.6, 1.4, 1.3, "#8fb7ae");
      M.roof(1.9, 0.5, 1.7, "#c4513a", 0, 1.4, 0);
    },
  );
}
function twMetro(x, z, ry, S, to, col, label) {
  // a metro entrance that takes Emma to another place
  W3D.block(x, z, 3, 3.4, ry, 0, 3.9, false);
  twLedge(x, z, 3.3, 3.9, 4, ry);
  const [hx, hz] = twAt(x, z, ry, 0, 2.3);
  HOT.push({
    x: hx,
    z: hz,
    r: 1.7,
    label,
    run: () => {
      if (carry) return tell("Deliver your bag first");
      travel(PLACES[to]);
    },
  });
  twPlace(
    x,
    z,
    1,
    ry,
    M => {
      const G = "#dfeaf0";
      M.box(3, 0.08, 3.4, "#8d95a3");
      for (const s of [-1, 1]) {
        M.box(0.16, 2.72, 3.4, G, s * 1.42, 0.08, 0, { trim: 1 });
        M.box(0.2, 0.5, 3.42, col, s * 1.42, 1.9, 0, { shade: 1 });
      }
      M.box(3, 2.72, 0.16, G, 0, 0.08, -1.62);
      M.box(3.3, 0.2, 3.9, "#fffdf4", 0, 2.8, 0, { shade: 1 });
      M.box(3.36, 0.1, 3.96, col, 0, 2.86, 0, { shade: 1 });
      M.box(2.68, 2.7, 0.05, "#1a2130", 0, 0.08, -1.5);
      for (let i = 0; i < 8; i++)
        M.floor(
          2.66 - i * 0.06,
          0.3,
          ["#dfe5ec", "#c3ccd6", "#a5b0be", "#8793a4", "#69778a", "#4f5c70", "#384458", "#262f40"][i],
          0,
          0.1,
          1.45 - i * 0.36,
        );
      M.box(2.2, 0.5, 0.05, "#ffe2a0", 0, 1.5, -1.45, { glow: ALWAYS });
      for (const s of [-1, 0, 1]) M.box(0.05, 0.5, 0.06, "#1a2130", s * 0.55, 1.5, -1.43, { shade: 1 });
      M.box(1.8, 0.06, 0.3, "#fff6d8", 0, 2.72, 0, { glow: ALWAYS });
      M.box(2.6, 0.56, 0.14, "#14202a", 0, 2.24, 1.66);
      M.sign(S, 2.5, 0.5, 0, 2.27, 1.74);
      // The two entrances share the route panel and yellow platform markings.
      M.floor(2.64, 0.19, "#ffbd3e", 0, 0.115, 1.47);
      for (const s of [-1, 1]) {
        M.box(0.07, 0.07, 1.6, "#ffc93c", s * 1.24, 1.25, 0.8, { shade: 1 });
        for (const t of [0.16, 1.5]) M.box(0.05, 1.17, 0.05, "#6a7488", s * 1.24, 0.09, t);
        M.box(0.2, 0.91, 0.18, "#38465c", s * 1.24, 0.11, 1.56);
        M.pane(0.12, 0.07, "#8bffd5", s * 1.24, 0.86, 1.66, { glow: ALWAYS });
        M.pane(0.11, 1.16, "#ffefcb", s * 1.42, 0.53, 1.715, { glow: NIGHT });
        const ry = (s * Math.PI) / 2;
        M.pane(1.65, 1.05, "#254463", s * 1.51, 0.61, 0, { ry });
        M.pane(1.51, 0.91, "#faf4da", s * 1.52, 0.68, 0, { ry });
        M.pane(1.26, 0.07, col, s * 1.53, 1.16, 0, { ry });
        M.pane(0.07, 0.62, "#dd6044", s * 1.53, 0.81, 0.25, { ry });
        for (const stop of [-0.54, -0.15, 0.25, 0.54]) M.pane(0.11, 0.13, "#23344e", s * 1.54, 1.13, stop, { ry });
      }
      M.cyl(0.06, 0.06, 1.2, 6, "#3a4150", 1.3, 3, 1.6);
      M.blob(0.24, 0.24, 0.1, col, 1.3, 4.3, 1.6, { rough: 0, glow: NIGHT });
    },
    M => {
      M.box(3, 2.9, 3.4, "#dfeaf0");
      M.box(3.36, 0.16, 3.96, col, 0, 2.86, 0);
    },
  );
}

// ---------- Tokyo ----------
const JROOF = f => 3.55 + f * 1.8,
  NEONS = ["#ff4f9a", "#4fe3ff", "#ffd23f", "#8f6bff", "#5dff9f", "#ff7a3f"];
function twArrow(M, x, y, z, s, col) {
  const [r, g, b] = rgbOf(col);
  for (const k of [0, 1, 2]) {
    const f = M.n,
      q = y + k * s * 0.55;
    M.room(6, 12);
    for (const [u, v] of [[-0.5, 0], [0, 0.5], [0.5, 0], [0.5, 0.2], [0, 0.7], [-0.5, 0.2]])
      M.v(x + u * s, q + v * s, z, r, g, b, BLINK(1 - k / 4));
    M.t(f, f + 1, f + 4);
    M.t(f, f + 4, f + 5);
    M.t(f + 1, f + 2, f + 3);
    M.t(f + 1, f + 3, f + 4);
  }
} // three chevrons on a wall: this way up
function twSigns(list) {
  // shop signs that stick out of a wall and work as steps: [x, z, top, width x, width z, colour]
  list.forEach(([x, z, top, w, d, c], i) => {
    twLedge(x, z, w, d, top);
    const col = NEONS[c];
    W3D.lamp(x, top - 0.2, z, 3.4, col, 0.5);
    twPlace(
      x,
      z,
      top,
      0,
      M => {
        M.box(w, 0.62, d, "#1a1528", 0, -0.62, 0, { shade: 1 });
        M.box(w + 0.05, 0.07, d + 0.05, col, 0, -0.09, 0, { glow: ALWAYS });
        M.box(w + 0.05, 0.05, d + 0.05, col, 0, -0.62, 0, { glow: ALWAYS });
        const L = w > d ? 0 : 1;
        for (const s of [-1, 1])
          for (let q = 0; q < 3; q++) {
            const u = (q - 1) * (L ? d : w) * 0.3;
            M.pane((L ? d : w) * 0.2, 0.26, NEONS[(c + 2) % 6], L ? s * (w / 2 + 0.012) : u, -0.43, L ? u : s * (d / 2 + 0.012), {
              ry: L ? (s * Math.PI) / 2 : s > 0 ? 0 : Math.PI,
              glow: BLINK(q / 3 + i * 0.2),
            });
          }
        M.halo(0, -0.3, 0, 1.4, col, 0.4);
      },
      M => M.box(w, 0.62, d, col, 0, -0.62, 0, { glow: NIGHT }),
    );
  });
}
function twTorii(x, z, y, ry, s = 1) {
  for (const e of [-1, 1]) {
    const [px, pz] = twAt(x, z, ry, e * 1.1 * s, 0);
    W3D.round(px, pz, 0.12, 2 * s, y);
  }
  const [bx, bz] = [x, z];
  twLedge(bx, bz, 3.2 * s, 0.5, y + 2.62 * s, ry);
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      const R = "#d8322f";
      for (const e of [-1, 1]) {
        M.cyl(0.15 * s, 0.11 * s, 2.3 * s, 7, R, e * 1.1 * s, 0, 0, { cap: false });
        M.cyl(0.18 * s, 0.18 * s, 0.25 * s, 7, "#1f1a2a", e * 1.1 * s, 0, 0, { cap: false });
      }
      M.box(2.7 * s, 0.16 * s, 0.16 * s, R, 0, 1.7 * s, 0, { shade: 1 });
      M.box(3 * s, 0.2 * s, 0.26 * s, R, 0, 2.2 * s, 0, { shade: 1 });
      M.box(3.4 * s, 0.14 * s, 0.36 * s, "#1f1a2a", 0, 2.42 * s, 0, { shade: 1 });
      const brass = "#edb557",
        ink = "#242337";
      M.box(0.36 * s, 0.45 * s, 0.19 * s, brass, 0, 1.81 * s, 0);
      M.box(0.29 * s, 0.38 * s, 0.21 * s, ink, 0, 1.85 * s, 0);
      for (const e of [-1, 1]) {
        M.cyl(0.16 * s, 0.16 * s, 0.06 * s, 7, brass, e * 1.1 * s, 0.25 * s, 0);
        M.box(0.4 * s, 0.11 * s, 0.34 * s, ink, e * 1.1 * s, 2.1 * s, 0);
        M.beam([e * 1.38 * s, 2.5 * s, 0], [e * 1.74 * s, 2.6 * s, 0], 0.078 * s, ink);
        M.pane(0.135 * s, 0.135 * s, brass, 0, 1.97 * s, e * 0.11 * s, { ry: e > 0 ? 0 : Math.PI });
      }
      M.halo(0, 1.6 * s, 0, 2 * s, "#ff6a4a", 0.3);
    },
    M => {
      for (const e of [-1, 1]) M.box(0.24 * s, 2.3 * s, 0.24 * s, "#d8322f", e * 1.1 * s, 0, 0);
      M.box(3.2 * s, 0.3 * s, 0.3 * s, "#d8322f", 0, 2.2 * s, 0);
    },
  );
  W3D.lamp(x, y + 1.4, z, 4, "#ff8a5a", 0.6);
}
function twScreen(x, y, z, ry, w, h, nx, ny, wave) {
  // a wall screen made of small lights that take turns
  twPlace(
    x,
    z,
    y,
    ry,
    M => {
      M.box(w + 0.24, h + 0.24, 0.16, "#120c24", 0, -0.12, 0.06, { shade: 1 });
      const a = w / nx,
        b = h / ny;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++)
          M.pane(a - 0.07, b - 0.07, NEONS[(wave ? j : i + j) % 5], (i + 0.5) * a - w / 2, j * b + 0.035, 0.15, {
            glow: BLINK(wave ? (i / nx) * 2 + j * 0.09 : Math.hypot(i - nx / 2 + 0.5, j - ny / 2 + 0.5) * 0.16),
          });
      M.halo(0, h / 2, 0.6, Math.max(w, h) * 0.8, "#8f6bff", 0.4);
    },
    M => M.box(w, h, 0.16, "#5a3fa0", 0, 0, 0.06, { glow: NIGHT }),
  );
}
const twLantern = (x, z, y = 1) => {
  W3D.round(x, z, 0.24, 1.1, y);
  W3D.lamp(x, y + 1, z, 3.6, "#ffd08a", 0.9);
  twPlace(x, z, y, 0, M => {
    const S = "#8a8698";
    M.box(0.5, 0.14, 0.5, S);
    M.box(0.2, 0.5, 0.2, S, 0, 0.14, 0);
    M.box(0.46, 0.08, 0.46, S, 0, 0.62, 0);
    M.box(0.3, 0.28, 0.3, "#ffdf9a", 0, 0.7, 0, { glow: NIGHT });
    M.box(0.62, 0.2, 0.62, S, 0, 0.98, 0, { tx: 0.3, tz: 0.3 });
    M.halo(0, 0.85, 0, 1.1, "#ffd08a", 0.5);
  });
};
const CHERRY = ["#f29ac0", "#ffc4dc"];
BUILDERS.tokyo2 = () => {
  const P = Math.PI,
    H = P / 2,
    S = (t, bg, fg, o = {}) => sign(t, { w: 256, h: 56, bg, fg, glow: 1, ...o }),
    GATE = S("地下鉄", "#1f6fd0", "#ffffff"),
    GACHA = S("ガチャ", "#ff4f9a", "#fff6d8"),
    GAME = S("ゲーム", "#3b2fd0", "#8ff3ff"),
    STATION = S("駅", "#1b1838", "#ffd23f");
  twMetro(76.2, -8.8, 0, GATE, 1, "#1f6fd0", "Take the metro to the city");

  // ---------- the roofs on the north side ----------
  twSigns([
    [84.2, -1.9, 8.3, 1.2, 1.4, 0], [84.2, -4.2, 9.5, 1.2, 1.4, 1], [84.2, -2.2, 10.7, 1.2, 1.4, 2],
    [84.2, -4.4, 11.7, 1.2, 1.4, 3],
  ]);
  let y = JROOF(5);
  twPot(85.8, -1.6, y, 1.1, CHERRY);
  twWash([85.6, -5.8], [87.4, -5.8], y);
  twStair(88.4, -5.9, y, 0, 3, 1.2);
  twPot(89, -1.5, y, 0.9, ["#4f8f5a", "#6fae6a"]);
  y = JROOF(4);
  twPlace(91.6, -1.7, y, 0, M => {
    M.box(1.5, 0.1, 1, "#a8743f", 0, 0.32, 0);
    for (const i of [-0.6, 0.6]) M.box(0.1, 0.32, 0.8, "#8a5a34", i, 0, 0);
    M.cyl(0.12, 0.16, 0.16, 7, "#2f6b4a", 0.2, 0.42, 0);
    M.cyl(0.07, 0.08, 0.08, 6, "#fff3d6", -0.2, 0.42, 0.1);
    for (const s of [-1, 1]) M.box(0.6, 0.1, 0.6, "#c93a74", 0, 0, s * 0.95, { shade: 1 });
  });
  twBox(91.6, -1.7, 1.5, 1, y, y + 0.42);
  // the ramen yard on the roof: a giant bowl whose steam lifts you
  y = 7.24;
  {
    const X = 98.9,
      Z = -4.6;
    twBox(X, Z, 2.5, 2.5, y, y + 0.95);
    WINDS.push({ x: X, z: Z, y, r: 1.5, top: 17, up: 9 });
    twSteam(X - 0.4, y + 1.2, Z);
    twSteam(X + 0.5, y + 1.2, Z + 0.3);
    W3D.lamp(X, y + 1.6, Z, 5, "#ffb06a", 0.9);
    twPlace(
      X,
      Z,
      y,
      0,
      M => {
        M.cyl(0.8, 0.9, 0.2, 12, "#8a2420");
        M.cyl(0.9, 1.6, 0.85, 12, "#d8322f", 0, 0.15, 0, { cap: false });
        M.cyl(1.6, 1.62, 0.1, 12, "#fff3d6", 0, 0.95, 0, { cap: false, shade: 1 });
        M.cyl(1.5, 1.5, 0.03, 12, "#e8b05a", 0, 0.9, 0, { shade: 1 });
        for (let i = 0; i < 6; i++) M.beam([-1.1 + i * 0.2, 0.95, -0.9], [-0.7 + i * 0.22, 0.97, 0.5], 0.05, "#fff0b8");
        M.cyl(0.36, 0.36, 0.06, 10, "#ffffff", 0.7, 0.93, -0.3, { shade: 1 });
        M.cyl(0.18, 0.18, 0.02, 8, "#ff8fb4", 0.7, 0.99, -0.3, { shade: 1 });
        M.cyl(0.3, 0.3, 0.06, 9, "#fff6e4", 0.5, 0.93, 0.7, { shade: 1 });
        M.cyl(0.15, 0.15, 0.03, 8, "#ffb52e", 0.5, 0.98, 0.7, { shade: 1 });
        M.box(0.7, 0.7, 0.05, "#2f5a42", -0.3, 0.8, -1.1, { ry: 0.2 });
        for (const s of [0, 0.22]) M.beam([1.1 + s, 1, 1.4], [0.1 + s, 2.6, -1.2], 0.05, "#6b3f22");
        // Lacquer stripe, scallions, pork rounds and the gilded ends of the chopsticks.
        M.cyl(1.416, 1.47, 0.065, 12, "#ffd279", 0, 0.76, 0, { cap: false });
        for (const [u, v] of [[-0.84, 0.54], [-0.48, 0.92]]) {
          M.cyl(0.32, 0.32, 0.07, 9, "#c26b45", u, 0.93, v);
          M.cyl(0.25, 0.25, 0.018, 9, "#ffbf93", u, 1, v);
          M.cyl(0.16, 0.16, 0.018, 8, "#e38b67", u + 0.03, 1.02, v);
        }
        for (const [u, v] of [[0.85, 0.19], [1, 0.34], [0.12, 0.3], [-0.26, -0.4], [0.38, -0.92], [-1.13, -0.1]]) {
          M.cyl(0.094, 0.094, 0.09, 6, "#72ae47", u, 0.925, v);
          M.floor(0.09, 0.09, "#dcf398", u, 1.02, v, { ry: u });
        }
        for (const e of [0, 0.22]) M.beam([0.1 + e, 2.6, -1.2], [0.19 + e, 2.456, -0.966], 0.059, "#ffd279");
        M.halo(0, 1.8, 0, 3, "#ffb06a", 0.4);
      },
      M => M.cyl(0.9, 1.6, 1, 8, "#d8322f"),
    );
  }
  twTorii(103, -3.8, y, H, 0.85);
  for (const [x, z] of [[101.4, -6.3], [102.2, -6.3], [101.8, -5.6]]) {
    twBox(x, z, 0.6, 0.6, y, y + 0.75);
    twPlace(x, z, y, 0, M => {
      M.cyl(0.28, 0.32, 0.75, 7, "#8a5f36");
      M.cyl(0.33, 0.33, 0.07, 7, "#5a5d66", 0, 0.22, 0, { cap: false });
      M.cyl(0.33, 0.33, 0.07, 7, "#5a5d66", 0, 0.5, 0, { cap: false });
    });
  }
  // a red bridge over the street
  {
    const X = 97.7,
      z0 = -0.7,
      z1 = 8.8,
      at = u => 7.2 + 0.7 * Math.sin(u * P);
    for (let i = 0; i < 6; i++) {
      const a = lerp(z0, z1, i / 6),
        b = lerp(z0, z1, (i + 1) / 6);
      twSlope(X, (a + b) / 2, 0, 1.6, b - a, at(i / 6), at((i + 1) / 6));
    }
    twPlace(
      X,
      4.05,
      7.2,
      0,
      M => {
        const L = (z1 - z0) / 6;
        for (let i = 0; i < 6; i++) {
          const m = (i + 0.5) * L - 4.75,
            a = at(i / 6) - 7.2,
            b = at((i + 1) / 6) - 7.2;
          twSlab(M, 1.6, L, a, b, i % 2 ? "#a83a34" : "#c8463a", { z: m, t: 0.16 });
          for (const s of [-1, 1]) {
            M.beam([s * 0.78, a + 0.62, m - L / 2], [s * 0.78, b + 0.62, m + L / 2], 0.05, "#d8322f");
            M.box(0.1, 0.7, 0.1, "#d8322f", s * 0.78, a, m - L / 2, { shade: 1 });
            if (i % 2) M.blob(0.12, 0.14, 0.12, "#ffb06a", s * 0.78, a + 0.4, m, { glow: ALWAYS, rough: 0 });
          }
        }
        M.halo(0, 0, 0, 3, "#ff7a4a", 0.25);
      },
      M => M.box(1.6, 0.2, 9.4, "#c8463a", 0, 0.3, 0),
    );
    twTorii(X, -1.2, 7.24, 0, 0.8);
    twTorii(X, 9.3, 7.15, 0, 0.8);
  }
  y = JROOF(3);
  twStair(110.6, -5.9, y, 0, 3, 1.2, 2.3, 1.15, -1);
  twPot(108.2, -5.8, y, 1, CHERRY);
  // over the crossing: a string of lanterns to slide along
  RAILS.push({
    kind: "rail",
    pts: [[112, 9.15, -1.5], [123.8, 7.45, -1.5]],
  });
  string([112, 9.1, -1.5], [123.8, 7.4, -1.5], 0.01, 14, ["#ff8a5a", "#ffd07a", "#ff6f8f"]);
  twNeko(125.5, -4.2, JROOF(2));
  y = JROOF(2);
  twBox(126.8, -2.1, 0.95, 0.95, y, y + 1.3);
  twPlace(126.8, -2.1, y, 0, M => {
    for (let i = 0; i < 5; i++) {
      M.cyl(0.52, 0.52, 0.2, 10, "#ffc93c", Math.sin(i * 2.3) * 0.06, i * 0.26, Math.cos(i * 1.7) * 0.06);
      M.cyl(0.47, 0.47, 0.06, 10, "#d99a26", 0, i * 0.26 + 0.2, 0, { cap: false, shade: 1 });
    }
    M.box(0.16, 0.02, 0.5, "#e8a03a", 0, 1.24, 0, { shade: 1 });
  }); // gold coins, the step up to its head
  y = JROOF(5);
  twStair(129.6, -5.9, y, 0, 3, 1.2, 2.3, 1.15, -1);
  twPot(132.4, -1.4, y, 1.1, CHERRY);
  twStair(135.6, -5.9, JROOF(4), 0, 3, 1.2);
  twVent(134.6, -2.2, JROOF(4), 8, 20, 0.8, true);
  twPot(139, -1.6, JROOF(3), 1, CHERRY);
  twWash([139, -5.6], [142, -5.6], JROOF(3));
  // behind them: a roof shrine, solar roofs, a small court
  y = JROOF(7);
  twTorii(127, -9, y, 0, 0.9);
  twTorii(127, -10.6, y, 0, 0.9);
  twBox(127, -12.2, 1.6, 1.2, y, y + 1.2);
  twPlace(127, -12.2, y, 0, M => {
    M.box(1.6, 0.3, 1.2, "#8a8698");
    M.box(1.1, 0.8, 0.8, "#f3e6cf", 0, 0.3, 0);
    M.pane(0.5, 0.6, "#ffdf9a", 0, 0.35, 0.41, { glow: NIGHT });
    M.roof(1.9, 0.6, 1.5, "#2f3f4a", 0, 1.1, 0, { ridge: 0.7, under: "#7a2f2a" });
    M.halo(0, 0.7, 0.8, 1.4, "#ffb86a", 0.5);
  });
  twLantern(125.6, -11.6, y);
  twLantern(128.4, -11.6, y);
  twSolar(94, -12.4, JROOF(7), 2);
  twVent(92, -9.6, JROOF(7), 9, 26, 0.9, true);
  twPot(82, -12, JROOF(6), 1.2, CHERRY);
  twSolar(107.2, -12.2, JROOF(5), 2);
  twMat(107, -9.4, JROOF(5), 10.6, "#8f6bff", 1.8);
  twPot(139.2, -12.2, JROOF(6), 1.2, CHERRY);

  // ---------- the roofs on the south side ----------
  twSigns([
    [95.1, 9.8, 8.3, 1.2, 1.4, 4], [95.1, 12.1, 9.5, 1.2, 1.4, 5], [95.1, 10, 10.7, 1.2, 1.4, 0],
    [95.1, 12.2, 11.7, 1.2, 1.4, 1],
  ]);
  twStair(90.7, 13.9, JROOF(5), P, 3, 1.2);
  twPot(84, 9.6, JROOF(3), 1.1, CHERRY);
  twWash([80.6, 13.6], [84, 13.6], JROOF(3));
  y = 6.04;
  twBox(105.9, 10.6, 1.3, 1.3, y, y + 1.3);
  twPlace(105.9, 10.6, y, 0, M => {
    M.box(1.3, 1.3, 1.3, "#5a7fb0");
    M.box(1.34, 0.1, 1.34, "#e4e6ee", 0, 1.2, 0, { shade: 1 });
    M.box(1.34, 0.1, 1.34, "#e4e6ee", 0, 0, 0);
    M.pane(0.9, 0.7, "#dfe6ea", 0, 0.3, -0.66, { ry: P });
  });
  twVent(101, 13.4, y, 8, 15, 0.85, true);
  twSteam(101, y + 0.8, 13.4, 0.8);
  y = JROOF(3);
  twPot(108, 13.6, y, 1, CHERRY);
  y = JROOF(4);
  twStair(113.7, 13.8, y, P, 6, 1.2);
  twFlags(112.6, 19, JROOF(8));
  twPot(109, 21.6, JROOF(8), 1.3, CHERRY);
  twSolar(110.2, 18.6, JROOF(8), 2);
  twPot(100.6, 18.2, JROOF(6), 1.2, CHERRY);
  twMat(100.2, 20.8, JROOF(6), 10.4, "#ff4f9a", 1.8);
  y = JROOF(5);
  twPot(124.4, 13.6, y, 1.1, CHERRY);
  RAILS.push({
    kind: "rail",
    pts: [[130.4, y + 0.12, -0.5], [127, y + 0.12, 8.7]],
  });
  string([130.4, y + 0.08, -0.5], [127, y + 0.08, 8.7], 0.01, 12, ["#ff8a5a", "#ffd07a", "#ff6f8f"]);
  twPot(130, 21.2, JROOF(6), 1.2, CHERRY);
  twWash([134, 13.4], [137.4, 13.4], JROOF(3));
  twPot(139.6, 13.8, JROOF(4), 1.1, CHERRY);
  twSolar(138, 21.4, JROOF(7), 3, P);
  twPot(136, 18.4, JROOF(7), 1, CHERRY);

  // ---------- the crossing: arcade corner, capsule machines, the neon climb, screens ----------
  {
    const X = 113.5,
      Z = -3.9;
    twLedge(X, Z, 2.7, 5.4, 3.9);
    for (const z of [-6.4, -1.4]) W3D.round(114.6, z, 0.1, 2.8, 1);
    W3D.lamp(X + 0.4, 2.8, Z, 5, "#b06fff", 1);
    W3D.rug(X, Z, 5.4, 2.6, H, 0.043);
    twPlace(
      X,
      Z,
      1,
      H,
      M => {
        M.floor(5.4, 2.6, "#2a1f55", 0, 0.04, 0);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) if ((i + j) % 2) M.floor(1.35, 1.3, "#3f2f80", -2.02 + i * 1.35, 0.045, -0.65 + j * 1.3);
        for (const u of [-2.5, 2.5]) M.box(0.12, 2.8, 0.12, "#4fe3ff", u, 0, 1.1, { glow: NIGHT });
        M.box(5.4, 0.22, 2.7, "#1a1528", 0, 2.68, 0, { shade: 1 });
        M.box(5.44, 0.07, 2.74, "#ff4f9a", 0, 2.84, 0, { glow: ALWAYS });
        M.box(3, 0.6, 0.1, "#1a1528", 0, 2.96, 1.2);
        M.sign(GAME, 2.8, 0.52, 0, 3, 1.27);
        for (let i = 0; i < 14; i++) M.box(0.1, 0.1, 0.06, NEONS[i % 6], -2.5 + i * 0.385, 2.72, 1.38, { glow: BLINK(i / 7) });
        M.halo(0, 2.2, 1.2, 3.4, "#b06fff", 0.5);
        M.halo(0, 0.06, 1.6, 3.4, "#ff6fd0", 0.35, true);
      },
      M => M.box(5.4, 0.3, 2.7, "#5a3fa0", 0, 2.65, 0, { glow: NIGHT }),
    );
    [-5.7, -3.9, -2.1].forEach((z, i) => {
      twBox(112.95, z, 1.1, 1.3, 0, 3);
      twPlace(112.95, z, 1, H, M => {
        const c = NEONS[i * 2];
        M.box(1.3, 0.75, 1.05, c, 0, 0, 0);
        M.box(1.3, 0.32, 1.05, c, 0, 1.68, 0, { shade: 1 });
        M.box(1.2, 0.9, 0.05, "#3a2f6a", 0, 0.77, -0.48, { glow: NIGHT });
        for (const s of [-1, 1])
          for (const e of [-0.48, 0.48]) M.box(0.07, 0.95, 0.07, "#fff6e4", s * 0.6, 0.75, e, { shade: 1 });
        for (let j = 0; j < 9; j++)
          M.cyl(0.13, 0.09, 0.2, 6, NEONS[(j + i) % 6], -0.42 + (j % 3) * 0.4, 0.76, -0.25 + Math.floor(j / 3) * 0.25, {
            glow: NIGHT,
          });
        M.box(0.05, 0.45, 0.05, "#e4e6ee", 0.15 - i * 0.15, 1.25, 0, { shade: 1 });
        M.cyl(0.16, 0.06, 0.12, 6, "#e4e6ee", 0.15 - i * 0.15, 1.15, 0, { shade: 1 });
        M.box(0.4, 0.24, 0.05, "#1a1528", 0.3, 0.3, 0.53, { shade: 1 });
        M.box(0.34, 0.1, 0.2, "#fff6e4", -0.3, 0.62, 0.58);
        M.blob(0.05, 0.06, 0.05, "#e0403a", -0.36, 0.8, 0.6, { rough: 0 });
        for (let j = 0; j < 5; j++)
          M.box(0.16, 0.12, 0.04, NEONS[j % 6], -0.5 + j * 0.25, 1.78, 0.53, { glow: BLINK(j / 5 + i / 3) });
      });
    });
    for (const [z, t] of [[-5.4, 5.6], [-3.2, 7.3]]) {
      twLedge(112.7, z, 1, 1.5, t);
      twPlace(112.7, z, t, H, M => {
        M.box(1.5, 0.55, 0.9, "#e4e6ee", 0, -0.55, 0, { shade: 1 });
        M.pane(0.6, 0.4, "#4a4d60", -0.35, -0.48, 0.46);
        M.pane(0.35, 0.3, "#b9bccb", 0.4, -0.44, 0.46);
      });
    }
    twBox(114.4, -7.35, 1.1, 1, 1, 2.1);
    twPlace(114.4, -7.35, 1, 0, M => {
      M.box(1.1, 1.04, 1, "#2a1f55");
      M.box(1.14, 0.08, 1.04, "#ff4f9a", 0, 1.02, 0, { glow: ALWAYS });
      M.cyl(0.3, 0.3, 0.04, 8, "#4fe3ff", 0, 1.1, 0, { glow: NIGHT });
      for (const s of [-1, 1]) M.pane(0.7, 0.5, "#8f6bff", s * 0.56, 0.25, 0, { ry: s * H, glow: NIGHT });
    }); // the first step up to the canopy
    twPerson(115, -0.6, 0.8, 1, ["One more try. The blue one is loose.", "Climb the machines, the roof is right there."]);
  }
  {
    twBox(123.1, 10.4, 0.6, 2.6, 0, 2.95);
    W3D.lamp(122.4, 2, 10.4, 4, "#ff8fd0", 0.5);
    twPlace(
      123.1,
      10.4,
      1,
      -H,
      M => {
        M.box(2.6, 1.95, 0.6, "#8f86c4");
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const u = -0.96 + i * 0.64,
              v = 0.1 + j * 0.72,
              c = NEONS[(i * 2 + j) % 6];
            M.box(0.56, 0.64, 0.06, c, u, v, 0.3, { shade: 1 });
            M.pane(0.44, 0.34, "#a8c4ec", u, v + 0.25, 0.34, { glow: NIGHT });
            for (let q = 0; q < 4; q++)
              M.box(
                0.11,
                0.11,
                0.03,
                NEONS[(i + j + q) % 6],
                u - 0.12 + (q % 2) * 0.22,
                v + 0.28 + Math.floor(q / 2) * 0.13,
                0.345,
                { shade: 1, glow: NIGHT },
              );
            M.cyl(0.07, 0.07, 0.04, 6, "#fffdf4", u, v + 0.06, 0.36, { shade: 1 });
          }
        M.sign(GACHA, 2.3, 0.4, 0, 1.52, 0.31);
        M.halo(0, 1.2, 0.7, 2, "#ff8fd0", 0.45);
        M.halo(0, 0.06, 1, 2.2, "#ff8fd0", 0.3, true);
      },
      M => M.box(2.6, 1.95, 0.6, "#f4f0ff", 0, 0, 0, { glow: NIGHT }),
    );
    twSigns([
      [122.9, 11, 4.5, 1, 1.5, 1], [122.9, 9.2, 6.1, 1, 1.4, 0], [122.9, 11.2, 7.7, 1, 1.5, 2], [122.9, 9.3, 9.3, 1, 1.4, 4],
      [122.9, 11.2, 10.9, 1, 1.5, 3],
    ]);
    twVent(120.8, 9.9, 1, 9, 16.5, 0.75, true);
    twSteam(120.8, 1.7, 9.9, 0.8);
    twPlace(123.36, 13, 1.2, -H, M => twArrow(M, 0, 2.6, 0.05, 0.7, "#5dff9f"));
  }
  twScreen(116.46, 5, 11.6, H, 5, 3.6, 12, 8, false);
  twScreen(123.46, 4.3, -3.8, -H, 4.4, 2, 14, 5, true);
  for (const [x, z, c] of [[84.4, -0.5, 1], [94.7, 8.5, 0], [107.2, -0.5, 2], [128.4, 8.5, 4]])
    twPlace(x, z, 1, z < 4 ? 0 : P, M => twArrow(M, z < 4 ? 0.06 : -0.06, 2.7, 0.12, 0.55, NEONS[c]));

  // ---------- the viaduct: stairs, two stations, rails to grind; the train itself is further down ----------
  twSlope(118.4, -16.6, -H, 1.7, 8.8, 1, 6.5, true);
  twBox(113.2, -16.6, 1.6, 1.7, 0, 6.5);
  twPlace(
    118.4,
    -16.6,
    1,
    -H,
    M => {
      for (let i = 0; i < 18; i++)
        M.box(1.7, (5.5 * (i + 1)) / 18, 0.49, i % 2 ? "#8a849c" : "#7a7690", 0, 0, -4.4 + (i + 0.5) * 0.489, { shade: 0.8 });
      M.box(1.7, 5.5, 1.6, "#7a7690", 0, 0, 5.2);
      for (const s of [-1, 1]) {
        M.beam([s * 0.82, 0.75, -4.4], [s * 0.82, 6.25, 4.4], 0.04, "#4fe3ff", { glow: NIGHT });
        for (let i = 0; i < 5; i++) M.box(0.06, 0.75, 0.06, "#c9c4d6", s * 0.82, 1.1 * i + 0.1, -4.3 + i * 2.1, { shade: 1 });
      }
      M.halo(0, 1, -5, 2.4, "#4fe3ff", 0.4);
    },
    M => twSlab(M, 1.7, 8.8, 0, 5.5, "#7a7690", { foot: 0 }),
  );
  RAILS.push(
    {
      kind: "rail",
      pts: [[72, 6.56, -17.6], [167.6, 6.56, -17.6]],
    },
    {
      kind: "rail",
      pts: [[167.6, 6.56, -21.6], [72, 6.56, -21.6]],
    },
  );
  for (const [x, s] of [[67.4, 1], [172.4, -1]]) {
    for (const e of [-1, 1]) W3D.block(x, -19.6 + e * 2.5, 9.4, 0.3, 0, 5.2, 9.6, false);
    W3D.block(x - s * 4.5, -19.6, 0.4, 5.2, 0, 5.2, 9.6, false);
    W3D.block(x, -19.6, 9.4, 5.3, 0, 9.1, 9.7, false);
    W3D.plat(x, -19.6, 9.8, 5.8, 0, 9.8);
    W3D.plat(x, -19.6, 9.4, 5, 0, 5.9);
    for (const u of [-3.4, 3.4]) W3D.block(x + u, -19.6, 0.9, 2.6, 0, -1, 5.2, false);
    twPlace(
      x,
      -19.6,
      1,
      s > 0 ? 0 : P,
      M => {
        const W = "#6a5f8f",
          D = "#4a4266";
        for (const u of [-3.4, 3.4]) M.box(0.9, 5.4, 2.6, D, u, -1, 0);
        M.box(9.4, 0.7, 5.2, D, 0, 4.2, 0);
        for (const e of [-1, 1]) {
          M.box(9.4, 3.3, 0.3, W, 0, 4.9, e * 2.5, { trim: 1 });
          M.box(9.46, 0.09, 0.48, D, 0, 5.89, e * 2.5);
          M.box(9.46, 0.18, 0.48, D, 0, 7.32, e * 2.5);
          M.box(9.42, 0.1, 0.36, "#52c88a", 0, 5.47, e * 2.5);
          M.floor(9.2, 0.17, "#ffce51", 0, 4.912, e * 1.43);
          M.box(8.5, 0.08, 0.2, "#fff0be", 0, 8.11, e * 1.6, { glow: ALWAYS });
          M.pane(0.17, 2.45, "#55cc90", 4.72, 5, e * 2.5, { ry: H });
          for (let i = 0; i < 5; i++) {
            const u = -3.6 + i * 1.7,
              ry = e > 0 ? 0 : P;
            M.pane(1.1, 1.3, "#ffdf9a", u, 6, e * 2.67, { ry, glow: NIGHT });
            M.pane(0.06, 1.3, D, u, 6, e * 2.69, { ry });
          }
        }
        M.box(0.3, 3.3, 5, W, -4.5, 4.9, 0);
        M.box(9.8, 0.5, 5.8, "#3a3358", 0, 8.2, 0);
        M.box(9.84, 0.1, 5.84, "#ff4f9a", 0, 8.28, 0, { glow: NIGHT });
        M.box(0.2, 0.7, 5.2, D, 4.7, 7.6, 0);
        M.sign(STATION, 1.1, 0.56, 4.83, 7.66, 0, { ry: H });
        M.halo(4.9, 7, 0, 3.4, "#ffb06a", 0.4);
      },
      M => {
        M.box(9.4, 4.2, 5.2, "#6a5f8f", 0, 4.2, 0);
        M.box(9.8, 0.5, 5.8, "#3a3358", 0, 8.2, 0);
      },
    );
  }

  twTower(147, -11);

  // ---------- the garden: pond, bridge, bamboo, tea house ----------
  {
    const X = 116,
      Z = 33.4,
      rx = 4,
      rz = 2.7;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      TOWN.koi.length < 7 && TOWN.koi.push({ x: X, z: Z, r: 0.45 + (i % 4) * 0.14, p: i * 1.7, w: i % 2 ? 0.35 : -0.28 });
      if (Math.abs(Math.sin(a)) > 0.25) W3D.round(X + Math.cos(a) * rx, Z + Math.sin(a) * rz, 0.4, 0.45, 0.9);
    }
    twPlace(
      X,
      Z,
      1,
      0,
      M => {
        const n = 16,
          f = M.n,
          [r, g, b] = rgbOf("#1f4a6a");
        M.room(n + 1, n * 3);
        M.v(0, 0.2, 0, 58, 128, 150, 4);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          M.v(Math.cos(a) * rx, 0.2, Math.sin(a) * rz, r, g, b, 4);
        }
        for (let i = 0; i < n; i++) M.t(f, f + 1 + ((i + 1) % n), f + 1 + i);
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * TAU,
            q = hash2(i, 9);
          M.cyl(
            0.38 + q * 0.16,
            0.26 + q * 0.1,
            0.3 + q * 0.16,
            6,
            i % 3 ? "#7a768a" : "#9a96a8",
            Math.cos(a) * (rx + 0.1),
            -0.06,
            Math.sin(a) * (rz + 0.1),
          );
        }
        for (const [u, v] of [[-2.4, 0.9], [-1.9, 1.3], [2.5, -1], [2, -1.5]]) {
          M.cyl(0.3, 0.3, 0.02, 8, "#4f8f5a", u, 0.22, v, { shade: 1 });
          M.cyl(0.06, 0.12, 0.1, 5, "#ffb3d0", u + 0.05, 0.24, v, { shade: 1 });
        }
        M.halo(0, 0.3, 0, 3, "#7fb0ff", 0.25, true);
      },
      M => M.cyl(3.4, 3.4, 0.1, 10, "#1f4a6a", 0, 0, 0),
    );
    const at = u => 1.05 + 1.15 * Math.sin(u * P);
    for (let i = 0; i < 8; i++) {
      const a = -2.9 + i * 0.725;
      twSlope(X + 0.4, Z + (a + a + 0.725) / 2 - 0.03, 0, 1.3, 0.73, at(i / 8), at((i + 1) / 8));
    }
    twPlace(
      X + 0.4,
      Z,
      0,
      0,
      M => {
        for (let i = 0; i < 8; i++) {
          const m = -2.9 + (i + 0.5) * 0.725,
            a = at(i / 8),
            b = at((i + 1) / 8);
          twSlab(M, 1.3, 0.73, a, b, i % 2 ? "#a83a34" : "#c8463a", { z: m, t: 0.12 });
          for (const s of [-1, 1]) {
            M.beam([s * 0.62, a + 0.5, m - 0.36], [s * 0.62, b + 0.5, m + 0.36], 0.045, "#d8322f");
            if (i % 2) M.box(0.09, 0.6, 0.09, "#d8322f", s * 0.62, a, m - 0.36, { shade: 1 });
          }
        }
      },
      M => M.box(1.3, 0.3, 5.8, "#c8463a", 0, 1.6, 0),
    );
  }
  for (const [x, z] of [[118.2, 27.4], [113.6, 30.4], [121.4, 31.6], [106, 29.6], [109.6, 33.2]])
    twLantern(x, z);
  for (const [x, z, s] of [
    [122.4, 27.4, 1.7], [110.6, 27, 1.9], [122.6, 35.4, 1.8], [111.4, 37, 1.6], [128.6, 29, 1.7], [104, 27, 1.5],
  ]) {
    W3D.round(x, z, 0.22, 2);
    twPlace(
      x,
      z,
      groundH(x, z),
      x,
      M => {
        twTree(M, 0, 0, 0, s, CHERRY);
        for (let i = 0; i < 9; i++)
          M.floor(0.13, 0.1, "#ffc4dc", Math.cos(i * 2.4) * (0.5 + i * 0.16), 0.05, Math.sin(i * 2.4) * (0.5 + i * 0.16), {
            ry: i,
          });
      },
      M => twBush(M, 0.7 * s, 1.5 * s, CHERRY[0], 0, 0.8 * s, 0, 5),
    );
  }
  {
    const X = 107.8,
      Z = 35.4;
    twBox(X, Z, 4.2, 3.2, 0, 1.35);
    W3D.block(X, Z - 1.35, 4, 0.2, 0, 1, 3.6, false);
    W3D.block(X - 1.9, Z, 0.2, 2.8, 0, 1, 3.6, false);
    for (const s of [-1, 1]) W3D.round(X + 1.85, Z + s * 1.3, 0.1, 2.6);
    twLedge(X, Z, 5, 4, 4.1);
    twLedge(X, Z, 3, 1.6, 4.8);
    W3D.lamp(X, 2.6, Z, 4.5, "#ffc88a", 1);
    twPlace(
      X,
      Z,
      1,
      0,
      M => {
        const W = "#6b4a34";
        M.box(4.2, 0.35, 3.2, W);
        M.box(4, 0.04, 3, "#c9b87a", 0, 0.34, 0, { shade: 1 });
        M.box(4, 2.2, 0.12, "#f0e4cc", 0, 0.35, -1.4, { glow: 0 });
        M.box(0.12, 2.2, 2.9, "#f0e4cc", -1.95, 0.35, 0);
        for (let i = 0; i < 4; i++) M.pane(0.8, 1.4, "#ffe9b8", -1.5 + i, 0.7, -1.33, { glow: NIGHT });
        for (const s of [-1, 1]) M.box(0.14, 2.3, 0.14, W, 1.9, 0.35, s * 1.4);
        M.roof(5.2, 1.3, 4.3, "#2f3f4a", 0, 2.6, 0, { ridge: 0.6, under: "#6b4a34" });
        M.box(1.2, 0.1, 0.8, W, 0, 0.62, 0);
        M.box(0.8, 0.26, 0.5, W, 0, 0.36, 0);
        M.cyl(0.12, 0.15, 0.16, 7, "#2f6b4a", 0.2, 0.72, 0);
        for (const s of [-1, 1]) M.box(0.55, 0.08, 0.55, "#c93a74", s * 0.95, 0.38, 0, { shade: 1 });
        M.halo(0, 1.8, 0, 2.4, "#ffc88a", 0.4);
      },
      M => {
        M.box(4.2, 2.6, 3.2, "#f0e4cc");
        M.roof(5.2, 1.3, 4.3, "#2f3f4a", 0, 2.6, 0, { ridge: 0.6 });
      },
    );
    twPerson(X + 0.6, Z + 0.9, 0, 1.35, ["Tea? It's the quiet kind.", "ゆっくり。 Take your time."]);
  }
  for (let i = 0; i < 46; i++) {
    const q = hash2(i, 41),
      r = hash2(i, 77),
      x = 91 + q * 12,
      z = 27 + r * 10;
    if (Math.abs(z - 31.4) < 1.1 && x > 93) continue;
    const h = 4.4 + hash2(i, 3) * 2.6;
    W3D.round(x, z, 0.13, 3);
    twPlace(
      x,
      z,
      groundH(x, z),
      i,
      M => {
        const g = i % 3 ? "#5f9a4a" : "#7fb052",
          L = (hash2(i, 8) - 0.5) * 0.7;
        for (let j = 0; j < 4; j++)
          M.beam([(L * j) / 4, (h * j) / 4, 0], [(L * (j + 1)) / 4, (h * (j + 1)) / 4 - 0.05, 0], 0.055, g);
        for (let j = 0; j < 4; j++) {
          const a = j * 1.9 + i,
            f = M.n,
            v = h * (0.55 + j * 0.13),
            [cr, cg, cb] = rgbOf(j % 2 ? "#8fc45a" : "#6fae4a"),
            X = (L * v) / h;
          M.room(6, 24);
          for (const e of [0, 1]) {
            const b = a + e * 2.6;
            M.v(X, v, 0, cr, cg, cb, 0, 60);
            M.v(X + Math.cos(b) * 0.9 - Math.sin(b) * 0.16, v - 0.12, Math.sin(b) * 0.9 + Math.cos(b) * 0.16, cr, cg, cb, 0, 150);
            M.v(X + Math.cos(b + 0.3) * 0.55, v + 0.3, Math.sin(b + 0.3) * 0.55, cr, cg, cb, 0, 120);
          }
          for (const e of [0, 3]) {
            M.t(f + e, f + e + 1, f + e + 2);
            M.t(f + e, f + e + 2, f + e + 1);
          }
        }
      },
      i % 2 ? null : M => M.box(0.2, h, 0.2, "#5f9a4a"),
    );
  }
  KEEP.push([97, 32, 8]);
  loopOf([[120, 28.6], [112, 28.4], [105.4, 30.2], [112, 30.2]], 2, ["The koi know my name.", "Listen to the bamboo."]);

  // ---------- wet paving that mirrors the neon ----------
  for (let i = 0; i < 15; i++) {
    const x = 80.5 + i * 4.6 + hash2(i, 1) * 1.5,
      z = i % 2 ? 0.9 + hash2(i, 2) * 1.3 : 5.7 + hash2(i, 2) * 1.3;
    if (Math.abs(x - 118) < 5) continue;
    const w = 0.55 + hash2(i, 3) * 0.5;
    twPlace(x, z, 1, hash2(i, 4) - 0.5, M => {
      for (const [k, c, y] of [[1, "#4a4280", 0.026], [0.86, "#6f62b4", 0.032]]) {
        M.cyl(w * k, w * k, 0.004, 11, c, 0, y, 0, { shade: 1 });
        M.cyl(w * 0.6 * k, w * 0.6 * k, 0.004, 9, c, w * 0.8, y, 0.3, { shade: 1 });
      }
      M.halo(0, 0.05, 0, w * 1.1, NEONS[i % 6], 0.55, true);
      M.halo(w * 0.7, 0.05, 0.25, w * 0.7, NEONS[(i + 2) % 6], 0.5, true);
    });
  }
  // people up here, coins that show the way
  twPerson(88.2, -3.4, 0.2, JROOF(5), ["You climbed the signs? Respect.", "The bowl next door is warm. Jump in!"]);
  twPerson(131.6, -3, 1.4, JROOF(5), ["Slide down the lanterns. I dare you."]);
  twPerson(111.4, 20.4, 3, JROOF(8), ["きれいですね。 The whole street is glowing."]);
  twPerson(147.9, -9.8, 0.4, 28.4, ["You made it to the top!", "On a clear night you can see Brazil from here."]);
  twPerson(120.6, -15.2, 0, 1, ["The train never stops. You can ride on the roof, though."]);
  twCoins([85, 4.6, -0.3], [85, 6, -0.3], 2);
  twCoins([84.2, 9, -2], [84.2, 12.4, -4.4], 4);
  twCoins([87, 13.2, -3], [91, 11.8, -3], 4, 0.5);
  twCoins([94.4, 11, -4], [98.9, 9.2, -4.6], 4, 0.5);
  twCoins([98.9, 11, -4.6], [98.9, 15, -4.6], 3);
  twCoins([97.7, 8.2, 0], [97.7, 8.2, 8], 6, 0.3);
  twCoins([103, 8, -3.8], [108.4, 9.7, -3.8], 5, 0.6);
  twCoins([113.4, 10, -1.5], [122.6, 8.6, -1.5], 8);
  twCoins([125.5, 11.2, -4.2], [129, 13.3, -4], 3, 0.5);
  twCoins([133, 13, -3], [139.6, 9.8, -3], 5, 0.4);
  twCoins([130, 13.6, 1], [127.4, 13.6, 7.6], 6);
  twCoins([95.1, 9, 9.8], [95.1, 12.4, 12.2], 4);
  twCoins([103, 6.8, 11], [106, 8.2, 10.6], 3);
  twCoins([109.6, 9.7, 11.6], [114, 11.5, 11.6], 4);
  twCoins([113.7, 12.6, 13.8], [113.7, 18.4, 14.6], 5);
  twCoins([120.8, 4, 9.9], [120.8, 15, 9.9], 7);
  twCoins([122.9, 5.2, 11], [122.9, 11.6, 11.2], 4);
  twCoins([122, 2, -16.6], [115, 6.6, -16.6], 6);
  for (let i = 0; i < 6; i++) twCoins([78 + i * 14, 7.1, -17.6], [82 + i * 14, 7.1, -17.6], 3);
  twCoins([116.4, 1.9, 30.6], [116.4, 1.9, 36.2], 5, 0.3);
  twCoins([140, 27, -9.4], [96, 16.4, -4.4], 10);
  twCoins([140, 25, 2.4], [129.4, 6.4, 28], 9);
  twCoins([95, 1.7, 31.4], [102, 1.7, 31.4], 5);
  twCoins([127, 16.9, -9], [127, 16.9, -11], 2);
};

function twNeko(x, z, y) {
  // a big friendly cat statue on a roof; its paw waves (see below)
  twBox(x, z, 2.2, 1.9, y, y + 0.4);
  W3D.round(x, z - 0.1, 0.95, 3, y);
  twLedge(x, z - 0.1, 1.5, 1.2, y + 3.05);
  W3D.lamp(x, y + 2, z + 2.4, 5, "#ffc98a", 0.45);
  TOWN.neko = [x, y, z];
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      const W = "#ece2d6",
        R = "#e0403a",
        G = "#ffc93c";
      M.box(2.3, 0.4, 2, "#c8322f");
      M.box(2.36, 0.08, 2.06, G, 0, 0.34, 0, { shade: 1 });
      M.blob(0.95, 0.95, 0.8, W, 0, 1.2, 0, { rough: 0.03 });
      M.blob(0.78, 0.66, 0.66, W, 0, 2.42, 0.1, { rough: 0.03 });
      for (const s of [-1, 1]) {
        M.cyl(0.27, 0.02, 0.42, 4, W, s * 0.46, 2.82, 0.05);
        M.cyl(0.15, 0.02, 0.26, 4, "#ffb3c4", s * 0.46, 2.84, 0.16);
        M.blob(0.24, 0.2, 0.3, W, s * 0.45, 0.52, 0.62, { rough: 0.03 });
        M.beam([s * 0.15, 2.5, 0.8], [s * 0.27, 2.62, 0.78], 0.035, "#2a2030");
        M.beam([s * 0.27, 2.62, 0.78], [s * 0.4, 2.48, 0.7], 0.035, "#2a2030");
        for (const e of [-0.06, 0.06]) M.beam([s * 0.4, 2.3 + e, 0.66], [s * 0.85, 2.34 + e * 2.4, 0.5], 0.012, "#8a7a8a");
        M.cyl(0.1, 0.1, 0.02, 7, "#ffb3c4", s * 0.5, 2.28, 0.62, { shade: 1 });
      }
      M.blob(0.07, 0.05, 0.05, "#ff6f91", 0, 2.36, 0.8, { rough: 0 });
      M.cyl(0.72, 0.74, 0.16, 10, R, 0, 1.86, 0.06, { cap: false, shade: 1 });
      M.blob(0.16, 0.16, 0.12, G, 0, 1.8, 0.76, { rough: 0 });
      M.cyl(0.42, 0.42, 0.1, 9, G, -0.1, 0.5, 0.82);
      M.box(0.2, 0.5, 0.06, "#a8743f", -0.1, 0.75, 0.95, { shade: 1 });
      M.blob(0.2, 0.42, 0.22, W, -0.72, 1.15, 0.4, { rough: 0.03 });
      M.halo(0, 1.8, 1, 4, "#ffd9a0", 0.2);
    },
    M => {
      M.cyl(1, 0.7, 1.6, 7, "#fff8ec", 0, 0.4, 0);
      M.cyl(0.6, 0.75, 0.9, 7, "#fff8ec", 0, 2, 0);
    },
  );
}
function twFlags(x, z, y) {
  W3D.round(x, z, 0.12, 4, y);
  twPlace(
    x,
    z,
    y,
    0,
    M => {
      M.cyl(0.09, 0.05, 5.4, 6, "#c9c4d6");
      M.blob(0.16, 0.16, 0.16, "#ffd23f", 0, 5.45, 0, { rough: 0, glow: NIGHT });
      ["#2f4fa0", "#d8322f", "#ff8fc8"].forEach((c, i) => {
        const q = 4.6 - i * 0.95,
          L = 2.4 - i * 0.4,
          f = M.n,
          [r, g, b] = rgbOf(c);
        M.room(24, 60);
        for (let j = 0; j <= 5; j++) {
          const u = j / 5,
            h = (0.3 - 0.08 * i * 0.5) * (j === 5 ? 0.9 : 1 - u * 0.45),
            s = u * 190;
          M.v(0.1 + u * L, q + h, 0, j % 2 ? r : 255, j % 2 ? g : 246, j % 2 ? b : 228, 70, s);
          M.v(0.1 + u * L, q, 0.2 * (1 - u), r, g, b, 70, s);
          M.v(0.1 + u * L, q - h, 0, j % 2 ? r : 255, j % 2 ? g : 246, j % 2 ? b : 228, 70, s);
          M.v(0.1 + u * L, q, -0.2 * (1 - u), r, g, b, 70, s);
        }
        for (let j = 0; j < 5; j++)
          for (let e = 0; e < 4; e++) {
            const a = f + j * 4 + e,
              d = f + j * 4 + ((e + 1) % 4);
            M.t(a, a + 4, d);
            M.t(d, a + 4, d + 4);
          }
        M.box(0.08, 0.08, 0.3, "#ffffff", 0.4, q + 0.02, 0, { shade: 1 });
      });
    },
    M => M.box(0.14, 5.4, 0.14, "#c9c4d6"),
  );
} // carp streamers
function twTower(x, z) {
  // the neon tower: glowing pads round it lead to three decks
  const hw = y => lerp(2.5, 0.85, clamp((y - 1) / 28, 0, 1)),
    DECKS = [10.6, 19, 28.4],
    C = ["#ff4f9a", "#ff7a3f", "#ffd23f"],
    legs = (M, n, r) => {
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          for (let q = 0; q < n; q++) {
            const a = 1 + (28 * q) / n,
              b = 1 + (28 * (q + 1)) / n;
            M.beam([i * hw(a), a, j * hw(a)], [i * hw(b), b, j * hw(b)], r, "#e8503f");
          }
    };
  for (const i of [-1, 1]) for (const j of [-1, 1]) W3D.round(x + i * 2.4, z + j * 2.4, 0.3, 4);
  for (const d of DECKS) {
    const s = (hw(d) + 0.7) * 2;
    for (const [u, v, w, l] of [[0, 1, s, 0.9], [0, -1, s, 0.9], [1, 0, 0.9, s], [-1, 0, 0.9, s]])
      twLedge(x + u * (s / 2 - 0.45), z + v * (s / 2 - 0.45), w, l, d);
  }
  twLedge(x, z, 3.1, 3.1, 28.4);
  W3D.round(x, z, 0.3, 8, 28.4);
  twVent(x, z, 1, 10, 27.5, 1.2, true);
  twGantry2(x - 1.3, z, 28.4, H4);
  twGantry2(x - 0.6, z + 1.3, 28.4, 0);
  RAILS.push(
    {
      kind: "zip",
      pts: [[x - 1.6, 30.5, z], [88.4, JROOF(5) + 2.1, -3.4]],
    },
    {
      kind: "zip",
      pts: [[x - 0.6, 30.5, z + 1.7], [127.2, 3.4, 33]],
    },
  );
  for (const [q, c] of [[4, "#ff8a5a"], [11, "#ff4f9a"], [20, "#ff9a5a"]])
    W3D.lamp(x, q, z, 8, c, 0.8);
  twPlace(
    x,
    z,
    0,
    0,
    M => {
      legs(M, 7, 0.13);
      for (let q = 0; q < 7; q++) {
        const a = 1 + q * 4,
          b = a + 4,
          p = hw(a),
          r = hw(b);
        for (const [i, j, e, g] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
          M.beam([i * p, a, j * p], [e * r, b, g * r], 0.045, "#f4e4e0");
          M.beam([e * p, a, g * p], [i * r, b, j * r], 0.045, "#f4e4e0");
          M.beam([i * r, b, j * r], [e * r, b, g * r], 0.07, C[q % 3], { glow: ALWAYS });
        }
      }
      M.cyl(1.2, 1, 0.5, 10, "#5a5478", 0, 1, 0);
      M.cyl(1, 0.9, 0.06, 10, "#4fe3ff", 0, 1.5, 0, { glow: NIGHT });
      DECKS.forEach((d, i) => {
        const s = (hw(d) + 0.7) * 2;
        for (const [u, v, w, l] of [[0, 1, s, 0.9], [0, -1, s, 0.9], [1, 0, 0.9, s - 1.8], [-1, 0, 0.9, s - 1.8]]) {
          M.box(w, 0.14, l, "#3a3358", u * (s / 2 - 0.45), d - 0.14, v * (s / 2 - 0.45), { shade: 1 });
          M.box(w > l ? w + 0.06 : 0.08, 0.1, w > l ? 0.08 : l, C[i], (u * s) / 2, d - 0.12, (v * s) / 2, { glow: ALWAYS });
        }
        M.halo(0, d + 0.3, 0, 4, C[i], 0.5);
      });
      M.box(3.1, 0.12, 3.1, "#3a3358", 0, 28.28, 0, { shade: 1 });
      M.cyl(0.26, 0.06, 8.4, 6, "#e8503f", 0, 28.4, 0);
      for (let i = 0; i < 6; i++)
        M.cyl(0.34 - i * 0.03, 0.34 - i * 0.03, 0.16, 7, NEONS[i % 3], 0, 30.4 + i * 1.05, 0, { glow: BLINK(i / 6) });
      M.blob(0.24, 0.24, 0.24, "#ff3f3f", 0, 36.9, 0, { glow: BLINK(0), rough: 0 });
      M.halo(0, 36.9, 0, 3, "#ff4f6a", 0.8);
    },
    M => {
      legs(M, 3, 0.16);
      DECKS.forEach((d, i) => {
        const s = (hw(d) + 0.7) * 2;
        M.box(s, 0.3, s, C[i], 0, d - 0.3, 0, { glow: NIGHT });
      });
      for (let q = 1; q < 7; q++) M.box(hw(1 + q * 4) * 2, 0.1, hw(1 + q * 4) * 2, C[q % 3], 0, 1 + q * 4, 0, { glow: NIGHT });
      M.cyl(0.26, 0.06, 8.4, 5, "#e8503f", 0, 28.4, 0);
      M.halo(0, 36.9, 0, 3, "#ff4f6a", 0.8);
      M.halo(0, 20, 0, 6, "#ff7a5a", 0.3);
    },
  );
  for (let i = 0; i < 21; i++) {
    const q = 2.2 + i * 1.23,
      a = 2.9 + i * 0.74,
      r = hw(q) + 1.3,
      px = x + Math.cos(a) * r,
      pz = z + Math.sin(a) * r,
      c = NEONS[i % 6];
    twLedge(px, pz, 1.35, 1.35, q, -a);
    COINS.push([px, q + 0.7, pz]);
    twPlace(
      px,
      pz,
      q,
      -a,
      M => {
        M.box(1.4, 0.13, 1.4, c, 0, -0.14, 0, { glow: ALWAYS });
        M.box(1.24, 0.02, 1.24, "#2c2352", 0, -0.02, 0, { shade: 1 });
        M.box(0.5, 0.012, 0.5, c, 0, 0, 0, { glow: NIGHT });
        M.beam([-0.5, -0.12, 0], [-1.3, -0.5, 0], 0.05, "#8a849c");
      },
      i % 2 ? null : M => M.box(1.35, 0.14, 1.35, c, 0, -0.12, 0, { glow: NIGHT }),
    );
  }
}
const H4 = Math.PI / 2;
function twGantry2(x, z, y, ry) {
  for (const s of [-1, 1]) {
    const [px, pz] = twAt(x, z, ry, s * 0.6, 0);
    W3D.round(px, pz, 0.07, 2.2, y);
  }
  twPlace(x, z, y, ry, M => {
    for (const s of [-1, 1]) M.box(0.1, 2.2, 0.1, "#4fe3ff", s * 0.6, 0, 0, { glow: NIGHT });
    M.box(1.4, 0.1, 0.1, "#4fe3ff", 0, 2.2, 0, { glow: ALWAYS });
  });
}

BUILDERS.townEnd = () => {
  BOUNCE.push(...TOWN.awnings);
  for (const s of TOWN.spins) W3D.plat(s.x, s.z, s.r * 1.75, s.r * 1.75, 0, s.y);
  for (const [x0, x1, z0, z1, y0, y1] of [
    [96.8, 98.6, -1, 9, 7.1, 8], [62, 73, -23, -16, 5.8, 6], [167, 178, -23, -16, 5.8, 6], [97, 101, -7, -3, 8, 8.3],
  ]) {
    const all = new Set();
    for (const c of CELLS.values())
      for (const p of c.plats) if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.top > y0 && p.top < y1) all.add(p);
    for (const plat of all) {
      TOWN.lids.push({ y: plat.top, plat });
      plat.top = 99;
    }
  } // the street bridge, the stations and the bowl also exist only from above: arrows and fruit below them stay on the street
}; // after game/story.js has drawn its trampolines: awnings and mats have their own look

// ---------- what moves ----------
TOWN.birds.push(
  [-20.4, 1, -6.4, 6],
  [-7.2, 1, -9.8, 7],
  [20, 1, 6.6, 5],
  [-9, 1, 44.4, 6],
  [-40.6, ROOFY(4), -31.6, 4],
  [118.6, 1, -11.4, 6],
  [157.6, 3, 8.6, 5],
  [120.6, 1, 26.4, 5],
);
TOWN.cats.push(
  [-33.6, ROOFY(6), -27.4, 0.4],
  [-2.9, 7.62, -8.4, 0.9],
  [3, 3.55, 40, -1.2],
  [-45.7, 3.2, -11, 1.4],
  [36.9, ROOFY(5) + 2.3, -28.2, 0.2],
  [85, 2.9, -0.1, 0.3],
  [103.4, 7.24 + 2.24, -3.2, 1],
  [128.3, 2.9, 8.1, 2.8],
  [90.2, JROOF(5), 9.4, 2.6],
  [152.6, 3, 10.9, -2],
  [109.4, 1.35, 36.4, 0.5],
  [141.6, JROOF(3), -1.4, 0.4],
);
const TRAIN = { x0: 67.4, x1: 172.4, v: 13, y: 5.95, cars: [], on: 0 },
  BALLOON = { x: -28, z: 46.6, y: 1.36, top: 27 },
  DRONES = [[-13, 16, -6, 9], [30, 14, 8, 8], [100, 11, 4, 9], [122, 13, 6, 7], [140, 16, 0, 9]];
{
  const car = (x0, x1, z, top, w, d) => {
    const o = { x: 0, z, w: w / 2, d: d / 2, c: 1, s: 0, top };
    for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++)
      for (const j of new Set([Math.floor((z - d / 2) / CH), Math.floor((z + d / 2) / CH)])) cell(i + "," + j).plats.push(o);
    return o;
  };
  for (let i = 0; i < 4; i++) TRAIN.cars.push(car(TRAIN.x0, TRAIN.x1, -19.6, 99, 7.2, 2));
  BALLOON.plat = car(BALLOON.x - 1, BALLOON.x + 1, BALLOON.z, 1.36, 1.6, 1.6);
  BALLOON.plat.x = BALLOON.x;
} // floors that move
const twEul = new THREE.Euler();
const twCrowd = (n, fn, shadow) => {
  const m = new THREE.InstancedMesh(geoOf(fn), MAT, n);
  m.frustumCulled = false;
  m.castShadow = !!shadow;
  m.count = 0;
  scene.add(m);
  return m;
};
const twSet = (m, x, y, z, ry, s = 1, sy = s, tilt = 0, roll = 0) => {
  if (m.count < m.instanceMatrix.count)
    m.setMatrixAt(
      m.count++,
      mtx.compose(tmp.set(x, y, z), quat.setFromEuler(twEul.set(tilt, ry, roll, "YXZ")), siz.set(s, sy, s)),
    );
};
// ---------- the water jets in the plaza: loose water thrown up, that slows, turns and falls back ----------
const JET = { every: 1 / 0.24, open: 1.1, up: 6.9 }; // seconds from one shot to the next, seconds the valve is open, metres a second at the nozzle
// One mesh for all nozzles. Every drop is a small streak with its own moment and push; a thin rope of water joins them near the nozzle
function jetWater(jets) {
  const corner = [],
    nozzle = [],
    drop = [],
    index = [],
    rand = mulberry32(88),
    { x, z } = jets[0],
    quad = (j, a, b) => {
      const n = corner.length / 3;
      for (const [along, d] of [[-1, a], [1, b]])
        for (const side of [-1, 1]) {
          corner.push(side, along, 0);
          nozzle.push(j.x - x, j.z - z, j.at);
          drop.push(...d);
        }
      index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    };
  for (const j of jets) {
    for (let i = 0; i < 8; i++) quad(j, [i / 8, 0, 0, -1], [(i + 1) / 8, 0, 0, -1]);
    for (let i = LOW ? 60 : 190; i--;) {
      const a = rand() * TAU,
        out = rand() ** 2 * 0.24,
        d = [rand() * JET.open, Math.cos(a) * out, Math.sin(a) * out, rand()];
      quad(j, d, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(index);
  for (const [name, v, n] of [["position", corner, 3], ["nozzle", nozzle, 3], ["drop", drop, 4]])
    geo.setAttribute(name, new THREE.Float32BufferAttribute(v, n));
  const water = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { clock: { value: 0 }, night: U.uNight, sun: U.uSun },
    vertexShader: `
      uniform float clock;
      attribute vec3 nozzle; attribute vec4 drop; // when it leaves, its push to the side, its size (-1: the rope)
      varying vec3 water; // place in the streak, how much of it one sees
      const float OPEN = ${JET.open.toFixed(2)}, UP = ${JET.up.toFixed(2)}, G = 9.81;
      void main() {
        float since = fract(clock + nozzle.z) * ${JET.every.toFixed(4)}, rope = step(drop.w, -.5), size = drop.w;
        float up = UP * (1. - .07 * size * size * (1. - rope)), old = since - drop.x, full = 1.;
        if (rope > .5) { // only the part on its way up holds together
          float low = max(0., since - OPEN), top = min(since, .62);
          full = step(low, top) * (1. - .7 * drop.x);
          old = mix(low, top, drop.x);
        }
        vec3 v = vec3(drop.y, up - G * old, drop.z), p = vec3(drop.y, up - .5 * G * old, drop.z) * old;
        float fall = 2. * up / G; // back on the paving: it jumps once more, low and in small drops
        if (old > fall) {
          float t = old - fall, hop = .7 + 1.1 * size;
          p = vec3(drop.y, 0., drop.z) * (fall + 3. * t) + vec3(0., hop * t - .5 * G * t * t, 0.);
          v = vec3(0., hop - G * t, 0.);
          full = .6;
        }
        full *= step(0., old) * step(-.001, p.y);
        p.xz += nozzle.xy + .02 * vec2(sin(drop.x * 31. + clock * 6.), cos(drop.x * 23.)) * old;
        vec4 at = modelViewMatrix * vec4(p, 1.);
        vec2 dir = (mat3(modelViewMatrix) * v).xy;
        float speed = length(dir);
        dir = speed > .01 ? dir / speed : vec2(0., 1.);
        float wide = mix(.011 + .03 * size * size, .034 + .05 * drop.x, rope), seen = max(wide, -.0013 * at.z);
        at.xy += vec2(-dir.y, dir.x) * position.x * seen + dir * position.y * (1. - rope) * (seen + .011 * speed);
        water = vec3(position.x, position.y * (1. - rope), full * sqrt(wide / seen));
        gl_Position = full > 0. ? projectionMatrix * at : vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `
      uniform float night; uniform vec3 sun;
      varying vec3 water;
      void main() {
        float d = dot(water.xy, water.xy);
        float light = smoothstep(.9, 0., length(water.xy - vec2(.25, .2)));
        float behind = smoothstep(.5, .95, -(viewMatrix * vec4(sun, 0.)).z);
        vec3 color = mix(vec3(.6, .75, .82), vec3(1.), light);
        color = mix(color, vec3(.97, .81, .59), night * .7);
        gl_FragColor = vec4(color, (1. - smoothstep(.25, 1., d)) * min(1., water.z * (.75 + .3 * light + .2 * behind)));
      }`,
  });
  const m = new THREE.Mesh(geo, water);
  m.position.set(x, 1.05, z);
  m.frustumCulled = m.visible = false;
  m.renderOrder = 3;
  scene.add(m);
  return m;
}
// ---------- pigeons ----------
// one round over the square, back to the same spot. u from 0 to 1: a fifth to get up to speed, a fifth to slow down
const PIGEON = { x: 0, y: 0, z: 0, ry: 0, tilt: 0, roll: 0 };
function pigeonAt(q, dir, u) {
  const k = 0.2,
    top = 1 / (1 - k),
    rest = Math.min(u, 1 - u),
    part = rest < k ? (rest * rest * top) / (2 * k) : (rest - k / 2) * top,
    pace = (top * Math.min(1, rest / k) * TAU) / q.T, // how fast it goes round now, in radians a second
    a = (u < 0.5 ? part : 1 - part) * TAU,
    c = Math.cos(dir),
    s = Math.sin(dir),
    f = (1 - Math.cos(a)) * q.R * 0.6,
    g = Math.sin(a) * q.R * 0.5,
    vf = Math.sin(a) * 0.6,
    vg = Math.cos(a) * 0.5,
    v = Math.hypot(vf, vg) * q.R * pace,
    high = 1.5 + q.R * 0.45;
  PIGEON.x = q.x + c * f - s * g;
  PIGEON.y = q.y + Math.sin(a / 2) ** 2 * high;
  PIGEON.z = q.z + s * f + c * g;
  PIGEON.ry = Math.atan2(c * vf - s * vg, s * vf + c * vg);
  PIGEON.tilt = -0.7 * Math.atan2(Math.sin(a) * 0.5 * high * pace, Math.max(v, 1));
  PIGEON.roll = -Math.min(0.8, Math.atan((v * v) / (q.R * 0.55 * 9.81))); // it leans into the turn
  return PIGEON;
}
function clearWay(q, dir) {
  // the way round nearest to `dir` that goes through no wall, or through the least of them
  let best = dir,
    least = 99;
  for (let k = 0; k < 16 && least; k++) {
    const d = dir + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4;
    let n = 0;
    for (let j = 1; j < 32; j++) {
      const b = pigeonAt(q, d, j / 32);
      if (blocked(b.x, b.y + 0.2, b.z)) n++;
    }
    if (n < least) {
      least = n;
      best = d;
    }
  }
  return best;
}
const twNear = (x, z, r) => (x - RIG.position.x) ** 2 + (z - RIG.position.z) ** 2 < r * r;

ON.setup.push(() => {
  TOWN.winds = WINDS.filter(w => w.y).map(w => ((w.x0 = w.x), w));
  for (const h of HOT) {
    const r = roomAt(h.x, h.z);
    if (r && !h.when) h.when = () => RIG.position.y < r.top;
  } // what is inside a room can't be used from its roof
  TOWN.spray = jetWater(TOWN.jets);
  const B = (TOWN.mesh = {});
  B.bird = twCrowd(26, b => {
    b.blob(0.085, 0.08, 0.14, "#8e97a8", 0, 0.13, 0, { rough: 0.02 });
    b.blob(0.055, 0.06, 0.06, "#6b7488", 0, 0.23, 0.1, { rough: 0 });
    b.box(0.025, 0.02, 0.06, "#e8a03a", 0, 0.22, 0.16, { shade: 1 });
    b.box(0.09, 0.02, 0.14, "#5a6274", 0, 0.13, -0.17, { shade: 1 });
    for (const s of [-1, 1]) b.box(0.015, 0.07, 0.015, "#e07a5a", s * 0.03, 0, 0, { shade: 1 });
  });
  B.wing = twCrowd(52, b => {
    b.box(0.26, 0.015, 0.13, "#aab3c4", 0.13, 0, 0, { shade: 1, tx: 0.9 });
    b.box(0.1, 0.014, 0.09, "#5a6274", 0.3, 0, -0.01, { shade: 1 });
  });
  B.cat = twCrowd(8, b => {
    const F = "#e8954a",
      W = "#fff3e0";
    b.cyl(0.13, 0.085, 0.27, 7, F, 0, 0, -0.02);
    b.box(0.09, 0.16, 0.06, W, 0, 0.06, 0.07, { shade: 1 });
    for (const s of [-1, 1]) {
      b.box(0.045, 0.16, 0.05, F, s * 0.05, 0, 0.1);
      b.box(0.05, 0.03, 0.08, W, s * 0.05, 0, 0.12, { shade: 1 });
    }
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.5,
        c = a + 0.5;
      b.beam(
        [Math.cos(a) * 0.17, 0.03, -0.06 - Math.sin(a) * 0.13],
        [Math.cos(c) * 0.17, 0.03, -0.06 - Math.sin(c) * 0.13],
        0.024,
        i % 2 ? "#c9702f" : F,
      );
    }
  });
  B.head = twCrowd(8, b => {
    const F = "#e8954a";
    b.blob(0.1, 0.085, 0.09, F, 0, 0.33, 0.03, { rough: 0.02 });
    for (const s of [-1, 1]) {
      b.cyl(0.04, 0.004, 0.07, 4, F, s * 0.058, 0.39, 0.02);
      b.box(0.018, 0.028, 0.01, "#1e2a1a", s * 0.04, 0.335, 0.115, { shade: 1 });
    }
    b.box(0.05, 0.03, 0.03, "#fff3e0", 0, 0.295, 0.11, { shade: 1 });
    b.box(0.018, 0.012, 0.01, "#e0637a", 0, 0.318, 0.13, { shade: 1 });
  });
  B.steam = twCrowd(28, b => b.blob(1, 0.86, 1, "#ffffff", 0, 0, 0, { rough: 0.14, glow: 60 }));
  B.koi = twCrowd(7, b => {
    b.blob(0.07, 0.05, 0.2, "#ffffff", 0, 0, 0, { rough: 0.02, glow: 90 });
    b.blob(0.055, 0.04, 0.07, "#ff6a3a", 0, 0.025, 0.08, { rough: 0, glow: 90 });
    b.blob(0.05, 0.035, 0.06, "#ff6a3a", 0, 0.025, -0.09, { rough: 0, glow: 90 });
    b.box(0.12, 0.012, 0.09, "#ffb08a", 0, 0, -0.22, { shade: 1 });
  });
  B.shaker = twCrowd(5, b => b.model(model("vending_machine"), 0, 0, 0), true);
  B.drone = twCrowd(3, b => {
    b.box(0.34, 0.12, 0.34, "#e4e8ee", 0, 0, 0);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b.beam([0, 0.06, 0], [i * 0.34, 0.1, j * 0.34], 0.02, "#5a6278");
        b.cyl(0.2, 0.2, 0.012, 8, "#b9c4d6", i * 0.34, 0.13, j * 0.34, { shade: 1 });
      }
    b.blob(0.05, 0.05, 0.05, "#ff4f6a", 0, -0.02, 0.18, { glow: BLINK(0), rough: 0 });
    b.blob(0.05, 0.05, 0.05, "#5dff9f", 0, -0.02, -0.18, { glow: BLINK(0.5), rough: 0 });
  });
  B.train = twCrowd(
    4,
    b => {
      const frame = "#25334a",
        glass = "#50809c",
        green = "#3fae6a";
      b.box(7, 2.1, 2, "#dfe6ee", 0, 0.3, 0);
      b.box(7.02, 0.3, 2.03, green, 0, 0.75, 0);
      b.box(6.96, 0.3, 1.94, "#a9b2c0", 0, 2.4, 0, { tx: 0.97, tz: 0.86 });
      b.box(6, 0.3, 1.5, "#2a2d36", 0, 0, 0);
      b.box(7.29, 0.17, 0.42, frame, 0, 0.12, 0);
      // Flush ventilation grilles leave the roof clear for riding.
      for (const x of [-1.9, 1.9]) {
        b.floor(1.24, 1.06, "#596678", x, 2.707, 0);
        for (let i = -2; i <= 2; i++) b.floor(0.1, 0.94, "#8696a7", x + i * 0.23, 2.717, 0);
        b.box(1.1, 0.3, 1.87, "#343747", x, 0, 0);
      }
      // Each car shares this geometry. Use flat panels for seals, highlights and door seams.
      for (const side of [-1, 1]) {
        const pane = (w, h, color, x, y, depth, glow = 0) =>
          b.pane(w, h, color, x, y, side * depth, { ry: side > 0 ? 0 : Math.PI, glow });
        pane(6.94, 0.06, green, 0, 2.24, 1.01);
        pane(6.94, 0.08, "#697987", 0, 0.31, 1.01);
        for (const x of [-2.78, -0.56, 0.56, 2.78]) {
          pane(0.97, 0.91, frame, x, 1.16, 1.014);
          pane(0.83, 0.76, "#ffe5a8", x, 1.24, 1.024, NIGHT);
          pane(0.83, 0.12, "#fff4d2", x, 1.88, 1.034, NIGHT);
        }
        for (const x of [-1.67, 1.67]) {
          pane(1.06, 1.8, frame, x, 0.39, 1.024);
          pane(0.94, 1.69, "#b2c4cd", x, 0.44, 1.034);
          pane(0.94, 0.3, green, x, 0.75, 1.044);
          for (const e of [-1, 1]) pane(0.3, 0.76, glass, x + e * 0.23, 1.24, 1.044, NIGHT);
          pane(0.035, 1.69, frame, x, 0.44, 1.054);
        }
        const end = (w, h, color, z, y, depth, glow = 0) =>
          b.pane(w, h, color, side * depth, y, z, { ry: (side * Math.PI) / 2, glow });
        end(1.87, 1.19, frame, 0, 1.1, 3.515);
        for (const e of [-1, 1]) {
          end(0.8, 0.73, glass, e * 0.45, 1.2, 3.525, NIGHT);
          end(0.26, 0.15, side > 0 ? "#fff6d8" : "#ed5149", e * 0.7, 0.76, 3.525, ALWAYS);
        }
        end(0.69, 0.1, "#ffc84d", 0, 2.06, 3.525, ALWAYS);
      }
    },
    true,
  );
  TOWN.flock = TOWN.birds.flatMap(([x, y, z, n], f) =>
    Array.from({ length: n }, (_, i) => {
      const a = i * 2.4 + f,
        r = 0.35 + (i % 3) * 0.5;
      return {
        f,
        x: x + Math.cos(a) * r,
        y,
        z: z + Math.sin(a) * r,
        a: a * 3,
        t: -1,
        ry: a * 3,
        dir: a,
        late: 0,
        R: 6 + (i % 4) * 1.6,
        T: 3.6 + (i % 4) * 0.8, // seven to eight metres a second, as pigeons fly
      };
    }),
  );
  // one thing each, only there when Emma is near
  mover(
    () =>
      once("balloon", b => {
        const C = ["#ff6f61", "#ffd23f", "#fffdf4", "#3a7bd5"],
          n = 12,
          R = [[0.55, 2.9], [1.6, 3.9], [2.35, 5.2], [2.5, 6.3], [2, 7.5], [1.05, 8.3], [0.05, 8.6]];
        b.room(n * 28, n * 40);
        for (let i = 0; i < n; i++) {
          const p = (i / n) * TAU,
            q = ((i + 1) / n) * TAU,
            [r, g, c] = rgbOf(C[i % 4]),
            f = b.n;
          for (const [d, h] of R) {
            b.v(Math.cos(p) * d, h, Math.sin(p) * d, r, g, c, 60);
            b.v(Math.cos(q) * d, h, Math.sin(q) * d, r, g, c, 60);
          }
          for (let k = 0; k < R.length - 1; k++) {
            const a = f + k * 2;
            b.t(a, a + 2, a + 1);
            b.t(a + 1, a + 2, a + 3);
          }
        }
        const W = "#a8743f";
        b.box(1.6, 0.1, 1.6, "#8a5a34", 0, -0.1, 0);
        for (const s of [-1, 1]) {
          b.box(1.7, 0.5, 0.1, W, 0, 0, s * 0.82);
          b.box(0.1, 0.5, 1.7, W, s * 0.82, 0, 0);
          b.box(1.8, 0.08, 0.16, "#7a4a2a", 0, 0.5, s * 0.82, { shade: 1 });
          b.box(0.16, 0.08, 1.8, "#7a4a2a", s * 0.82, 0.5, 0, { shade: 1 });
          for (const e of [-1, 1]) b.beam([s * 0.78, 0.5, e * 0.78], [s * 0.42, 2.95, e * 0.42], 0.025, "#5a4636");
        }
        b.cyl(0.2, 0.16, 0.3, 7, "#8d95a3", 0, 2.4, 0);
        b.cyl(0.13, 0.01, 0.5, 5, "#ffb52e", 0, 2.7, 0, { glow: ALWAYS });
        b.beam([0, -0.1, 0], [0, -28, 0], 0.025, "#5a4636");
      }),
    BALLOON.x,
    BALLOON.z,
    80,
    (m, dt, t) => m.position.set(BALLOON.x, BALLOON.y, BALLOON.z),
  );
  for (const s of TOWN.spins)
    mover(
      () =>
        once("spin" + s.kind, b => {
          if (s.kind === "record") {
            b.cyl(s.r, s.r, 0.1, 20, "#20222c", 0, -0.1, 0);
            for (const [r, c] of [
              [1.55, "#343846"], [1.45, "#20222c"], [1.2, "#343846"], [1.1, "#20222c"], [0.68, "#c93a74"], [0.2, "#ffd23f"],
            ])
              b.cyl(r, r, 0.012, 16, c, 0, 0, 0, { shade: 1 });
            b.box(0.7, 0.02, 0.12, "#fffdf4", 0.3, 0.012, 0.3, { shade: 1 });
            return;
          }
          b.cyl(s.r, s.r, 0.14, 14, "#4fb3ff", 0, -0.14, 0);
          b.cyl(0.3, 0.4, 0.18, 8, "#3a4150", 0, -0.32, 0);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            b.floor(s.r * 0.8, 0.3, i % 2 ? "#ffd23f" : "#fffdf4", Math.cos(a) * s.r * 0.52, 0.012, Math.sin(a) * s.r * 0.52, {
              ry: -a,
            });
            b.beam([Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15], [Math.cos(a) * 1.15, 0.55, Math.sin(a) * 1.15], 0.03, "#e0403a");
            b.beam([Math.cos(a) * 1.15, 0.55, Math.sin(a) * 1.15], [Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3], 0.03, "#e0403a");
          }
          b.cyl(0.09, 0.09, 0.62, 6, "#ffc93c", 0, 0, 0);
        }),
      s.x,
      s.z,
      34,
      (m, dt) => {
        m.position.set(s.x, s.y, s.z);
        m.rotation.y = s.a;
      },
    );
  mover(
    () =>
      once("sweeper", b => {
        b.cyl(0.36, 0.34, 0.3, 10, "#ffc93c", 0, 0.08, 0);
        b.cyl(0.37, 0.37, 0.05, 10, "#3a4150", 0, 0.14, 0, { cap: false });
        b.cyl(0.2, 0.14, 0.16, 8, "#fffdf4", 0, 0.38, 0);
        for (const s of [-1, 1]) {
          b.box(0.05, 0.07, 0.03, "#14353f", s * 0.07, 0.43, 0.17, { shade: 1 });
          b.cyl(0.13, 0.13, 0.05, 8, "#7fd0c4", s * 0.24, 0.01, 0.28);
        }
        b.beam([0, 0.54, 0], [0, 0.72, 0], 0.012, "#5a5d66");
        b.blob(0.04, 0.04, 0.04, "#ff5f4a", 0, 0.74, 0, { rough: 0, glow: BLINK(0) });
      }),
    -13,
    0,
    34,
    (m, dt) => {
      const s = TOWN.sweep || (TOWN.sweep = { a: 0 }),
        x = -13 + Math.cos(s.a) * 3.3,
        z = Math.sin(s.a) * 3.3;
      if (!twNear(x + Math.sin(s.a) * -0.6, z + Math.cos(s.a) * 0.6, 0.8)) s.a += 0.24 * dt;
      m.position.set(x, 1.02, z);
      m.rotation.y = -s.a;
    },
  );
  mover(
    () =>
      once("swings", b => {
        for (const q of [-0.95, 0.95]) {
          for (const s of [-0.22, 0.22]) b.beam([0, 0, q + s], [0, -1.75, q + s], 0.012, "#5a5d66");
          b.box(0.26, 0.05, 0.52, "#e0403a", 0, -1.8, q);
        }
      }),
    -43.4,
    18.6,
    34,
    (m, dt, t) => {
      m.position.set(-43.4, 3.4, 18.6);
      m.rotation.z = Math.sin(t * 1.7) * 0.32;
    },
  );
  mover(
    () =>
      once("paw", b => {
        b.blob(0.2, 0.44, 0.2, "#ece2d6", 0, 0.36, 0, { rough: 0.03, glow: 60 });
        b.blob(0.24, 0.22, 0.22, "#ece2d6", 0, 0.82, 0.04, { rough: 0.03, glow: 60 });
        b.blob(0.1, 0.08, 0.05, "#ffb3c4", 0, 0.84, 0.25, { rough: 0 });
        b.cyl(0.21, 0.21, 0.08, 8, "#e0403a", 0, 0.58, 0, { cap: false, shade: 1 });
      }),
    TOWN.neko[0],
    TOWN.neko[2],
    60,
    (m, dt, t) => {
      const [x, y, z] = TOWN.neko;
      m.position.set(x + 0.82, y + 1.55, z + 0.3);
      m.rotation.set(-0.15 + Math.max(0, Math.sin(t * 2.4)) * 0.75, 0, -0.18);
    },
  );
});

ON.step.push((dt, t) => {
  const p = RIG.position,
    B = TOWN.mesh,
    tokyo = p.x > 60,
    walking = !DRIVE.now && !busy,
    kick = (up, x = 0, z = 0) => {
      vy = up;
      flying = true;
      p.x += x;
      p.z += z;
    };
  for (const l of TOWN.lids) {
    const up = p.y > l.y - 1;
    l.plat.top = up ? l.y : 99;
    if (l.room) l.room.w = up ? -1 : l.w;
  }
  for (const w of TOWN.winds) {
    w.x = p.y > w.y - 1 ? w.x0 : 1e4;
    if (walking && !flying && p.y > w.y + 0.3 && p.y < w.y + 1.2 && twNear(w.x, w.z, 0.7)) {
      kick(w.up);
      hiss(0.5, 0.12, 900);
      FX.ring(p.x, p.y, p.z, "#fffdf4");
    }
  } // a fan tosses him up, and gliding goes on from there; what blows on a roof is not felt in the room below
  for (const k in B) B[k].count = 0;

  // pigeons: pecking about until someone runs into them, then one round in the air and back
  for (const q of TOWN.flock) {
    if (!twNear(q.x, q.z, 22)) {
      q.t = -1;
      continue;
    }
    if (q.t < 0) {
      if (twNear(q.x, q.z, speed > 3 ? 2.6 : 1.1) && Math.abs(q.y - p.y) < 1.5) {
        for (const o of TOWN.flock)
          if (o.f === q.f && o.t < 0) {
            o.t = 0;
            o.late = Math.random() * 0.3; // not all at the same moment
            o.dir = clearWay(o, Math.atan2(o.z - p.z, o.x - p.x) + (Math.random() - 0.5));
          }
        hiss(0.2, 0.09, 2600);
      } else {
        const b = Math.max(0, Math.sin(t * 5 + q.a * 7)) * (Math.sin(t * 0.6 + q.a) > 0.2 ? 0.5 : 0);
        q.ry += turnTo(q.ry, q.a + Math.sin(t * 0.4 + q.a) * 0.8) * ease(3, dt);
        twSet(B.bird, q.x, q.y, q.z, q.ry, 1, 1, b);
        continue;
      }
    }
    q.t += dt;
    const u = Math.max(0, q.t - q.late) / q.T;
    if (u >= 1) {
      q.t = -1;
      continue;
    }
    const b = pigeonAt(q, q.dir, u);
    q.ry += turnTo(q.ry, b.ry) * ease(18, dt);
    const flap = u && Math.sin(t * 38 + q.a) * (0.95 - 0.4 * u),
      c = Math.cos(q.ry),
      s = Math.sin(q.ry);
    twSet(B.bird, b.x, b.y, b.z, q.ry, 1, 1, b.tilt, b.roll);
    if (!u) continue;
    for (const side of [1, -1]) {
      const out = side * 0.05 * Math.cos(b.roll) - 0.17 * Math.sin(b.roll),
        up = side * 0.05 * Math.sin(b.roll) + 0.17 * Math.cos(b.roll);
      twSet(
        B.wing,
        b.x + c * out,
        b.y + up,
        b.z - s * out,
        side > 0 ? q.ry : q.ry + Math.PI,
        1,
        1,
        side * b.tilt,
        flap + side * b.roll,
      );
    }
  }
  for (const c of TOWN.cats)
    if (twNear(c[0], c[2], 18)) {
      twSet(B.cat, c[0], c[1], c[2], c[3], 1.12);
      const to = twNear(c[0], c[2], 8)
        ? clamp(turnTo(c[3], Math.atan2(p.x - c[0], p.z - c[2])), -1.5, 1.5)
        : Math.sin(t * 0.35 + c[0]) * 0.7;
      c[4] = (c[4] || 0) + (to - (c[4] || 0)) * ease(5, dt);
      twSet(B.head, c[0], c[1], c[2], c[3] + c[4], 1.12);
    }
  for (const [x, y, z, s] of TOWN.steam)
    if (twNear(x, z, 22))
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.32 + i / 4 + x) % 1,
          r = Math.sin(u * Math.PI) * 0.26 * s;
        if (r > 0.02) twSet(B.steam, x + Math.sin(t * 0.8 + i * 2 + x) * 0.14 * u, y + u * 1.8 * s, z, i, r);
      }
  TOWN.spray.visible = twNear(TOWN.jets[0].x, TOWN.jets[0].z, 40);
  if (TOWN.spray.visible) {
    TOWN.spray.material.uniforms.clock.value = (t / JET.every) % 1;
    for (const j of TOWN.jets) {
      const since = ((t / JET.every + j.at) % 1) * JET.every; // seconds since this nozzle opened
      if (since < 0.08 || since > JET.open + 0.2 || !walking || flying || p.y > 1.5 || !twNear(j.x, j.z, 0.55)) continue;
      kick(9.6);
      SFX.splash();
      FX.splash(j.x, 1.2, j.z, 0.8);
    }
  }
  if (tokyo)
    for (const k of TOWN.koi)
      if (twNear(k.x, k.z, 22)) {
        const a = k.p + t * k.w,
          x = k.x + Math.cos(a) * 3.2 * k.r * 1.2,
          z = k.z + Math.sin(a) * 2.1 * k.r * 1.2;
        twSet(B.koi, x, 1.22, z, -a + (k.w > 0 ? 0 : Math.PI) + Math.sin(t * 5 + k.p) * 0.12, 1.2);
      }
  if (tokyo)
    for (const v of TOWN.shakers)
      if (twNear(v.x, v.z, 34)) {
        if (v.w < 0.1 && twNear(v.x, v.z, 0.95) && p.y < 3.4 && (speed > 3.4 || (squash > 0.8 && p.y > 2.5))) {
          v.w = 1;
          SFX.boing();
          FX.spark(v.x, p.y + 0.6, v.z, "#ffd23f", 6);
        }
        v.w *= 1 - ease(2.6, dt);
        twSet(
          B.shaker,
          v.x,
          1,
          v.z,
          v.ry,
          1,
          1 + Math.sin(t * 26) * 0.03 * v.w,
          Math.sin(t * 17) * 0.06 * v.w,
          Math.sin(t * 21) * 0.09 * v.w,
        );
      }
  DRONES.forEach(([x, y, z, r], i) => {
    if (twNear(x, z, 26))
      twSet(
        B.drone,
        x + Math.sin(t * 0.31 + i) * r,
        y + Math.sin(t * 0.7 + i) * 0.8,
        z + Math.sin(t * 0.47 + i * 2) * r * 0.5,
        t * 0.3 + i,
      );
  });

  // turntables carry whoever stands on them; running on the round one makes it faster
  for (const s of TOWN.spins) {
    if (!twNear(s.x, s.z, 34)) continue;
    const on = !flying && walking && twNear(s.x, s.z, s.r) && Math.abs(p.y - s.y) < 0.2;
    s.v += (s.min - s.v) * ease(0.5, dt);
    if (on && !s.min && speed > 0.5) s.v = Math.min(4, s.v + speed * 0.9 * dt);
    const a = s.v * dt;
    s.a += a;
    if (on) {
      const x = p.x - s.x,
        z = p.z - s.z,
        c = Math.cos(a),
        n = Math.sin(a);
      p.x = s.x + x * c + z * n;
      p.z = s.z - x * n + z * c;
      rotY += a;
      heading += a;
    }
  }

  // the balloon goes up, waits, and comes down again
  {
    const u = (t % 48) / 48,
      h = u < 0.14 ? 0 : u < 0.5 ? smooth(0.14, 0.5, u) : u < 0.66 ? 1 : 1 - smooth(0.66, 1, u);
    BALLOON.y = BALLOON.plat.top = 1.36 + h * (BALLOON.top - 1.36) + (h > 0.02 ? Math.sin(t * 0.9) * 0.05 : 0);
  }

  // the train: comes out of one station and into the other. Stand in front and it tosses you up, stand on top and it takes you along
  if (p.x > 20) {
    const D = (t * TRAIN.v) % (TRAIN.x1 - TRAIN.x0 + 90);
    TRAIN.cars.forEach((c, i) => {
      const x = TRAIN.x0 + D - i * 7.3,
        on = x > TRAIN.x0 && x < TRAIN.x1;
      c.x = x;
      c.top = on ? TRAIN.y + 2.7 : 99;
      if (!on) return;
      twSet(B.train, x, TRAIN.y, -19.6, 0);
      if (!walking || Math.abs(p.x - x) > 3.8 || Math.abs(p.z + 19.6) > 1.3) return;
      if (!flying && Math.abs(p.y - c.top) < 0.3) {
        const was = p.x;
        p.x += TRAIN.v * dt;
        if ((TRAIN.on += dt) > 1.5) {
          TRAIN.on = -9;
          COMBO.add("Train surfing", 200);
        }
        FX.trail(was, p.y + 0.1, p.z, "#5dff9f");
      } else if (p.y > 5.4 && p.y < c.top - 0.4) {
        kick(8.5, 0, (p.z > -19.6 ? 1 : -1) * 0.2);
        SFX.boing();
        FX.shake(0.5);
        FX.text(p.x, p.y + 1.6, p.z, "Whoa!", "#ffd23f");
      }
    });
    if (flying) TRAIN.on = Math.max(0, TRAIN.on);
  }
  for (const k in B) if (B[k].count) B[k].instanceMatrix.needsUpdate = true;
});
