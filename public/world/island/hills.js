// More of the hills, the coast and the sea: places to climb, jump, slide and glide, and the animals that live there. Loaded
// before the world is built, so it can add land and builders of its own. Heights are metres above the sea's zero.
"use strict";
{
  // everything here stays private to this file
  // ---------- land: a gorge behind the lookout, a rocky peak beside it, a flat for the fort, three islets ----------
  LAND.push({ a: [-196, 22], r: 6 }, { a: [-150, -70], r: 6 }, { a: [-117, 98], r: 6.5 });
  HILLS.push({ x: -133, z: -29, r: 7, h: 3 }, { x: -146, z: -34, r: 4.5, h: -2.4 }, { x: -160, z: 8, r: 5, h: -0.6 });
  FLATS.push(
    { x: -144.4, z: -26, r: 4.2, y: 0.7, soft: 3.6 },
    { x: -138.2, z: -26.8, r: 2, y: 0.75, soft: 2 },
    { x: -98, z: -30, w: 5.6, d: 4.6, y: 3.1, soft: 5 },
    { x: -87, z: 31, w: 6, d: 7, y: 1.1, soft: 6 },
  );
  PATHS.push(
    {
      w: 0.9,
      pts: [[-112, 24], [-107, 31], [-102.8, 36.5], [-103.4, 43], [-108.6, 48.4], [-112, 52]],
    },
    {
      w: 0.8,
      pts: [[-103.4, 43], [-96, 43.5], [-91.8, 44.8], [-90.8, 47]],
    },
    {
      w: 0.8,
      pts: [[-86, 14], [-84.6, 3], [-84.4, -8], [-90, -18], [-95.4, -24]],
    },
    {
      w: 0.8,
      pts: [[-146, -4], [-152, -1], [-155.2, 3.4]],
    },
    {
      w: 0.8,
      pts: [[-86, 14], [-88, 22]],
    },
  );

  BARE.push([-144.4, -26, 9], [-137.4, -27, 6.6]);
  const POOL = [-144.4, -26, 0.96],
    ROCK = ["#b08a6c", "#a37c62", "#bb987a", "#96745e"],
    WOOD = ["#a8743f", "#b98450", "#9c6a38"],
    TRUNK = "#7a5638",
    H2SEA = -0.42;
  const h2pt = (x, z, u, v, ry) => {
    const [a, b] = turn(u, v, ry);
    return [x + a, z + b];
  };

  // ---------- things to stand on ----------
  // a faceted rock with a flat top. hang: how thick it is when it does not reach the ground
  function crag(x, z, w, d, ry, top, { cap = "#7fa646", hang = 0, cam = false } = {}) {
    const low = Math.min(
        ...[[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([u, v]) => groundH(...h2pt(x, z, u, v, ry))),
      ),
      y0 = hang ? top - hang : Math.min(low - 0.5, top - 0.8),
      H = top - y0,
      seed = Math.round(x * 13 + z * 7),
      c = Math.min(w, d) * 0.26;
    const edge = [
      [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [0, d / 2 + 0.05], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c],
      [-w / 2, -d / 2 + c], [-w / 2 + c, -d / 2], [0, -d / 2 - 0.05], [w / 2 - c, -d / 2],
    ],
      n = edge.length;
    W3D.plat(x, z, w, d, ry, top);
    W3D.block(x, z, w, d, ry, hang ? y0 + 0.2 : y0 - 1, top, cam || (H > 4 && Math.min(w, d) > 3));
    const G = rgbOf(cap),
      draw = rows => M => {
        const f = M.n;
        M.room(n * (rows.length + 1) + 2, n * rows.length * 6 + n * 6);
        edge.forEach(([u, v]) => M.v(u * 1.03, H, v * 1.03, ...G, 7));
        rows.forEach(([q, k, wob], r) =>
          edge.forEach(([u, v], i) => {
            const h = hash2(seed + i * 7, r * 11),
              s = k + (h - 0.5) * wob,
              C = rgbOf(ROCK[(r + (h > 0.6 ? 1 : 0)) % 4]),
              a = (0.8 + 0.28 * hash2(seed + i, r + 5)) * (1 - 0.22 * q);
            M.v(
              u * s,
              H * (1 - q) - (r ? (hash2(seed + i * 3, r) - 0.5) * Math.min(1.1, H * 0.16) : 0.13),
              v * s,
              C[0] * a,
              C[1] * a,
              C[2] * a,
              7,
            );
          }),
        );
        for (let r = 0; r < rows.length; r++)
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n,
              a = f + r * n + i,
              b = f + r * n + j;
            M.t(a + n, a, b + n);
            M.t(b + n, a, b);
          }
        const m = M.v(0, H + 0.02, 0, ...G.map(v => v * 1.06), 7);
        for (let i = 0; i < n; i++) M.t(m, f + ((i + 1) % n), f + i);
        if (hang) {
          const e = f + rows.length * n,
            o = M.v(0, 0, 0, 90, 66, 54, 7);
          for (let i = 0; i < n; i++) M.t(o, e + i, e + ((i + 1) % n));
        }
      };
    const full = hang
      ? [[0, 0.97, 0.04], [0.35, 1.06, 0.16], [0.75, 0.92, 0.2], [1, 0.6, 0.2]]
      : H > 2.4
        ? [[0, 0.97, 0.04], [0.13, 1.06, 0.16], [0.3, 1.0, 0.14], [0.5, 1.13, 0.3], [0.72, 1.12, 0.26], [1, 1.36, 0.24]]
        : [[0, 0.97, 0.04], [0.45, 1.08, 0.16], [1, 1.24, 0.2]];
    put(
      x,
      z,
      ry,
      draw(full),
      H > 1.8
        ? draw(hang ? [[0, 0.97, 0.04], [0.5, 1, 0.1], [1, 0.6, 0.2]] : [[0, 1, 0.04], [1, 1.25, 0.2]])
        : null,
      y0,
    );
  }
  // a thick beam with closed ends
  function h2log(M, a, b, r, col) {
    M.beam(a, b, r, col);
    const f = M.n - 8;
    M.room(0, 12);
    for (const [p, q, s] of [[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6]])
      M.t(f + p, f + q, f + s);
  }
  // a floor of planks. legs: how far down its posts reach
  function deck(x, z, w, d, ry, top, { legs = 0, cols = WOOD } = {}) {
    W3D.plat(x, z, w, d + 0.1, ry, top);
    put(
      x,
      z,
      ry,
      M => {
        const n = Math.max(2, Math.round(d / 0.42));
        for (let i = 0; i < n; i++) {
          const at = -d / 2 + ((i + 0.5) * d) / n;
          M.box(w + (hash2(i, n) - 0.5) * 0.12, 0.09, d / n - 0.025, cols[(i * 7) % cols.length], 0, -0.09, at, {
            shade: 0.68,
            trim: 2,
          });
          for (const s of [-1, 1]) M.floor(0.038, 0.038, "#514236", s * (w / 2 - 0.22), 0.004, at, { ry: i * 2.6 });
        }
        for (const s of [-1, 1]) M.box(0.12, 0.16, d, "#7a5230", s * (w / 2 - 0.22), -0.25, 0);
        if (legs)
          for (const i of [-1, 1])
            for (const j of [-1, 1]) {
              const px = i * (w / 2 - 0.22),
                pz = j * (d / 2 - 0.25);
              M.cyl(0.1, 0.08, legs, 8, "#6b4a2c", px, -legs - 0.08, pz, { cap: false });
              M.cyl(0.093, 0.092, 0.096, 8, "#51483d", px, -0.42, pz, { cap: false });
              M.beam([px, -0.65, pz], [px - i * 0.46, -0.18, pz], 0.049, "#6b4a2c");
            }
      },
      M => M.box(w, 0.2, d, cols[0], 0, -0.2, 0),
      top,
    );
  }
  // a hanging bridge between two points: every plank is a small floor, so walking over it follows the dip
  function ropeBridge(a, b, sag, w = 1.5) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dz),
      ry = Math.atan2(dx, dz),
      n = Math.round(L / 0.5),
      at = u => [a[0] + dx * u, lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), a[2] + dz * u];
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at((i + 0.5) / n);
      W3D.plat(x, z, w, L / n + 0.16, ry, y);
    }
    put(
      a[0],
      a[2],
      ry,
      M => {
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            y = at(u)[1] - a[1];
          M.box(w + (hash2(i, 5) - 0.5) * 0.16, 0.07, (L / n) * 0.8, WOOD[(i * 5) % 3], 0, y - 0.07, u * L, {
            ry: (hash2(i, 9) - 0.5) * 0.07,
          });
        }
        const N = Math.max(5, Math.round(L / 1.1));
        for (const s of [-1, 1]) {
          let p = null;
          for (let i = 0; i <= N; i++) {
            const u = i / N,
              y = at(u)[1] - a[1],
              q = [s * (w / 2 + 0.06), y + 0.72 - 0.1 * Math.sin(u * Math.PI), u * L];
            if (p) M.beam(p, q, 0.025, "#c9a368");
            M.beam(q, [q[0], y - 0.02, q[2]], 0.014, "#b08a54");
            p = q;
          }
          for (const e of [0, L]) {
            const y = e ? b[1] - a[1] : 0;
            M.cyl(0.09, 0.07, 1.25, 6, TRUNK, s * (w / 2 + 0.1), y - 0.2, e);
            M.blob(0.09, 0.08, 0.09, "#e8c878", s * (w / 2 + 0.1), y + 1.08, e, { rough: 0.05 });
          }
        }
      },
      M => {
        for (let i = 0; i < 4; i++) {
          const p = at(i / 4)[1] - a[1],
            q = at((i + 1) / 4)[1] - a[1];
          h2log(M, [0, p, (i / 4) * L], [0, q, ((i + 1) / 4) * L], 0.3, WOOD[0]);
        }
      },
      a[1],
    );
  }
  // boards that wind up round a post
  function windSteps(x, z, r, from, turnBy, n, y0, rise, w, d) {
    for (let i = 0; i < n; i++) {
      const a = from + i * turnBy,
        X = x + Math.sin(a) * r,
        Z = z + Math.cos(a) * r,
        y = y0 + rise * (i + 1);
      W3D.plat(X, Z, w, d + 0.1, a + Math.PI / 2, y);
    }
    put(
      x,
      z,
      0,
      M => {
        for (let i = 0; i < n; i++) {
          const a = from + i * turnBy,
            s = Math.sin(a),
            c = Math.cos(a),
            y = rise * (i + 1);
          M.box(w, 0.1, d, WOOD[i % 3], s * r, y - 0.1, c * r, { ry: a + Math.PI / 2 });
          M.beam([s * r * 1.06, y - 0.1, c * r * 1.06], [s * r * 0.35, y - 0.62, c * r * 0.35], 0.035, "#6b4a2c");
        }
      },
      null,
      y0,
    );
  }
  // a sloped roof you can run over: narrow floors, each a little higher than the last. The ridge runs along the roof's own x
  function roofFloor(x, z, ry, w, d, y, h, n = 6) {
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const [X, Z] = h2pt(x, z, 0, ((s * d) / 2) * (1 - (i + 0.5) / n), ry);
        W3D.plat(X, Z, w, d / 2 / n + 0.04, ry, y + (h * (i + 0.5)) / n);
      }
  }
  const bounceOn = (x, z, up, y, s = 1.5) => {
    W3D.plat(x, z, s, s, 0, y);
    BOUNCE.push([x, z, up, y]);
  };
  const coinRow = (a, b, n, hop = 0) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      COINS.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + hop * 4 * u * (1 - u), lerp(a[2], b[2], u)]);
    }
  };
  const raft = (x, z, ry = 0, w = 2.6, col = "#e8b84a") => {
    W3D.deck(x, z, w, w, ry, -0.02);
    W3D.block(x, z, w * 0.96, w * 0.96, ry, -1.4, -0.02, false);
    put(
      x,
      z,
      ry,
      M => {
        for (const i of [-1, 1])
          for (const j of [-1, 0, 1])
            M.blob(0.34, 0.3, w * 0.19, i > 0 ? col : "#d8553f", i * (w / 2 - 0.32), -0.36, j * w * 0.32, { rough: 0.04 });
        for (let i = 0; i < 6; i++) M.box(w, 0.1, w / 6 - 0.04, WOOD[i % 3], 0, -0.12, -w / 2 + ((i + 0.5) * w) / 6);
        M.cyl(0.04, 0.03, 1.1, 5, TRUNK, w / 2 - 0.16, -0.05, w / 2 - 0.16);
        M.pane(0.42, 0.3, "#ff6f61", w / 2 - 0.38, 0.72, w / 2 - 0.16);
        M.pane(0.42, 0.3, "#ff6f61", w / 2 - 0.38, 0.72, w / 2 - 0.165, { ry: Math.PI });
      },
      LOW ? null : M => M.box(w, 0.3, w, WOOD[0], 0, -0.32, 0),
      0,
      "x",
    );
  };
  const buoy = (x, z, col = "#d8432f") => {
    W3D.round(x, z, 0.4, 2, -1.4);
    put(
      x,
      z,
      0,
      M => {
        M.cyl(0.42, 0.3, 0.5, 8, col, 0, 0, 0);
        M.cyl(0.3, 0.12, 0.7, 8, "#fffdf4", 0, 0.5, 0);
        M.blob(0.11, 0.11, 0.11, "#ffd23f", 0, 1.28, 0, { glow: NIGHT, rough: 0 });
      },
      null,
      -0.6,
      "x",
    );
  };
  // cloth that hangs from a line or a pole and moves in the wind
  function cloth(M, x0, y0, z0, x1, z1, h, col, sway = 150) {
    const c = rgbOf(col),
      f = M.n;
    M.room(6, 24);
    M.v(x0, y0, z0, ...c);
    M.v(x1, y0, z1, ...c);
    M.v(x0, y0 - h * 0.5, z0, ...c, 0, sway * 0.5);
    M.v(x1, y0 - h * 0.5, z1, ...c, 0, sway * 0.5);
    const d = c.map(v => v * 0.9);
    M.v(x0, y0 - h, z0, ...d, 0, sway);
    M.v(x1, y0 - h, z1, ...d, 0, sway);
    for (const [p, q, s] of [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5]]) {
      M.t(f + p, f + q, f + s);
      M.t(f + p, f + s, f + q);
    }
  }
  function flag(M, x, y, z, h, a, b) {
    M.cyl(0.05, 0.035, h, 6, "#8a5f36", x, y, z);
    M.blob(0.07, 0.07, 0.07, "#ffd23f", x, y + h + 0.04, z, { rough: 0 });
    const w = h * 0.42,
      A = rgbOf(a),
      B = rgbOf(b),
      f = M.n;
    M.room(9, 36);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        M.v(x + 0.04 + (w * i) / 2, y + h - 0.05 - j * w * 0.3, z + (i === 1 ? 0.07 : 0), ...(j === 1 ? B : A), 0, i * 95);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const p = f + i * 3 + j;
        for (const [q, s, u] of [[0, 1, 3], [1, 4, 3]]) {
          M.t(p + q, p + s, p + u);
          M.t(p + q, p + u, p + s);
        }
      }
  }
  const laundry = (a, b, y, n) =>
    put(
      a[0],
      a[1],
      0,
      M => {
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          C = ["#fffdf4", "#5fb4d8", "#ef8a9a", "#ffd23f", "#8fc98a", "#f0a060"];
        M.wire([0, 0, 0], [dx, 0, dz], 0.18, "#e8dcc0", 0.012, 6);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.6) / (n + 0.2),
            v = u + (0.55 / (n + 0.2)) * (0.7 + 0.5 * hash2(i, 3));
          cloth(M, dx * u, -0.72 * u * (1 - u), dz * u, dx * v, dz * v, 0.55 + hash2(i, n) * 0.4, C[(i * 5 + n) % 6]);
        }
      },
      null,
      y,
    );

  // Small fittings built straight into the near chunk. Duplicate the inner lip
  // so the dark glass stays distinct from the raised metal frame.
  function porthole(M, x, y, z, r, side, metal, glass) {
    const f = M.n,
      N = 8;
    M.room(3 * N + 1, N * 9);
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N,
        u = Math.cos(a) * r * side,
        v = Math.sin(a) * r;
      M.v(x + u, y + v, z, ...rgbOf(metal));
      M.v(x + u * 0.74, y + v * 0.74, z + 0.035 * side, ...rgbOf(metal));
      M.v(x + u * 0.74, y + v * 0.74, z + 0.035 * side, ...rgbOf(glass));
    }
    const centre = M.v(x, y, z + 0.006 * side, ...rgbOf(glass));
    for (let i = 0; i < N; i++) {
      const a = f + 3 * i,
        b = f + 3 * ((i + 1) % N);
      M.t(a, b, a + 1);
      M.t(a + 1, b, b + 1);
      M.t(centre, a + 2, b + 2);
    }
  }
  function hutTrim(M, i) {
    const ivory = "#fff0ca",
      shutter = i === 1 ? "#318678" : "#b05e42";
    M.box(1.86, 0.08, 0.14, "#a76339", 0, 2.26, 0);
    for (const s of [-1, 1]) {
      M.box(1.8, 0.095, 0.075, TRUNK, 0, 1.54, s * 0.78);
      for (const q of [-1, 1]) {
        M.box(0.08, 1.58, 0.08, ivory, s * 0.68, 0, q * 0.53);
        M.beam([s * 0.91, 1.6, q * 0.8], [s * 0.91, 2.31, 0], 0.045, ivory);
      }
      M.box(0.19, 0.54, 0.065, shutter, s * 0.36, 0.68, 0.58);
      for (const h of [0.75, 1.1]) M.pane(0.16, 0.04, ivory, s * 0.36, h, 0.616);
      M.box(0.045, 0.55, 0.055, ivory, s * 0.24, 0.68, 0.58);
    }
    M.box(0.55, 0.045, 0.05, ivory, 0, 1.2, 0.58);
    M.pane(0.5, 0.035, ivory, 0, 0.94, 0.582);
    M.pane(0.035, 0.5, ivory, 0, 0.7, 0.583);
    M.box(0.78, 0.14, 0.19, "#914534", 0, 0.55, 0.63, { tx: 1.12 });
    for (let j = -2; j <= 2; j++) {
      const h = 0.76 + (j % 2) * 0.045;
      M.tuft(j * 0.145, 0.68, 0.65, 0.145, "#42763b", "#a9ce5c");
      M.cyl(0.045, 0.068, 0.058, 5, j % 2 ? "#ff636a" : "#ffdb53", j * 0.145, h, 0.66);
    }
    M.box(0.61, 0.08, 0.09, ivory, -0.25, 1.1, -0.58);
    M.box(0.055, 0.055, 0.045, "#efb145", -0.1, 0.53, -0.58);
  }
  function balloonTrim(M) {
    // Woven basket rim under the deck, open on the glider approach above it.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const d = 2.05 + 0.035 * i,
          col = i % 2 ? "#d69e59" : "#9a6031";
        M.box(2 * d, 0.097, 0.11, col, 0, -0.52 + i * 0.102, s * d);
        M.box(0.11, 0.097, 2 * d, col, s * d, -0.52 + i * 0.102, 0);
      }
      for (let i = -2; i <= 2; i++) {
        M.beam([i, -0.52, s * 2.12], [i, -0.1, s * 2.23], 0.038, TRUNK);
        M.beam([s * 2.12, -0.52, i], [s * 2.23, -0.1, i], 0.038, TRUNK);
      }
      // Burner hangs from the throat ring on a brass cradle.
      M.beam([s * 0.19, 2.2, 0], [s * 0.89, 2.62, 0], 0.035, "#c78346");
      M.cyl(0.26, 0.26, 0.04, 8, "#dfab5e", 0, 2.23 + s * 0.095, 0);
    }
    M.cyl(0.88, 0.96, 0.15, 12, "#5e4031", 0, 2.5, 0, { cap: false });
    M.cyl(0.95, 1.04, 0.08, 12, "#efbd69", 0, 2.64, 0, { cap: false });
  }
  function beachTrim(M, i) {
    const white = "#fff8de",
      navy = "#21476a";
    for (const s of [-1, 1]) {
      M.box(0.095, 1.72, 0.085, white, s * 0.44, 0, 1.14);
      M.box(0.09, 2.11, 0.09, white, s * 1.08, 0, 1.08);
      M.beam([s * 1.36, 2.1, 1.36], [0, 3, 1.36], 0.055, white);
      M.beam([s * 1.36, 2.1, -1.36], [0, 3, -1.36], 0.055, white);
      M.box(0.09, 0.08, 2.8, white, s * 1.33, 2.06, 0);
    }
    M.box(1.04, 0.095, 0.14, white, 0, 1.63, 1.16);
    M.box(2.4, 0.085, 0.13, white, 0, 2.05, 1.12);
    porthole(M, 0, 1.21, 1.13, 0.218, 1, white, navy);
    for (let j = 0; j < 3; j++) M.pane(0.52, 0.05, navy, 0, 0.27 + j * 0.105, 1.13);
    for (let j = 0; j <= i; j++) M.pane(0.31 - j * 0.02, 0.095, white, 0.85, 0.33 + j * 0.16, 1.295);
    M.pane(0.035, 1.62, white, 0.85, 0.03, 1.297);
    // A striped towel over a little beach rail.
    M.box(0.5, 0.055, 0.14, TRUNK, -0.78, 0.92, 1.18);
    M.pane(0.38, 0.58, "#50b6ad", -0.78, 0.39, 1.26);
    for (let j = 0; j < 3; j++) M.pane(0.38, 0.04, white, -0.78, 0.43 + j * 0.16, 1.267);
  }
  function pierLamp(M) {
    const brass = "#bd8243",
      frame = "#334459";
    M.cyl(0.17, 0.14, 0.1, 6, frame, 0, 1.89, 0);
    M.cyl(0.15, 0.16, 0.31, 6, "#ffdc8c", 0, 1.99, 0, { glow: 128 });
    M.cyl(0.23, 0.065, 0.15, 6, frame, 0, 2.3, 0);
    M.cyl(0.055, 0.04, 0.08, 5, brass, 0, 2.45, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      M.box(0.027, 0.33, 0.027, brass, Math.cos(a) * 0.155, 1.98, Math.sin(a) * 0.155);
    }
  }
  // ---------- the places ----------
  BUILDERS.wildHills = () => {
    const k = (...a) => W3D.kit(...a),
      G = groundH;
    // the gorge: a pool, rocks up both sides, a cave behind the water, and the peak above it
    KEEP.push([-144, -27, 7], [-133, -28, 8.5], [-146, -35, 3], [-127, -25, 5], [-144.5, -20.4, 3.6]);
    for (const [x, z, w, d, ry, top] of [
      [-138.2, -30.6, 3.4, 2.8, 0.1, 7.3], [-138, -22.9, 3.6, 2.9, -0.1, 9.5], [-143.6, -31, 1.7, 1.6, 0.4, 1.9],
      [-141.2, -32.4, 1.7, 1.7, 0.9, 3], [-139, -34, 1.8, 1.7, 0.2, 4.1], [-136.4, -34.8, 1.8, 1.8, 0.6, 5.2],
      [-134.8, -32.9, 1.7, 1.6, 0.3, 6.3], [-136, -30.9, 1.5, 1.7, 0.1, 8.5], [-132.4, -28, 6, 7, 0.06, 12],
      [-134.9, -24.6, 2, 2, 0.3, 10.7], [-131, -29.4, 3.6, 4, 0.2, 14.2], [-132.9, -26.4, 1.7, 1.7, 0.5, 13.1],
      [-130.6, -30.4, 2.4, 2.4, 0.5, 16.4], [-132.2, -30.6, 1.3, 1.5, 0.1, 15.3], [-128.9, -20.4, 2.1, 1.9, 0.3, 6],
      [-126.7, -22.4, 2, 2, 0.8, 7.1], [-125.4, -25.2, 2, 2, 0.2, 8.2], [-126, -28.2, 2, 2, 0.5, 9.3],
      [-127.2, -31.2, 2.1, 2, 0.9, 10.4], [-129.6, -33, 2, 1.8, 0.2, 11.4],
    ])
      crag(x, z, w, d, ry, top);
    crag(-137.4, -26.8, 4.6, 4.4, 0, 9.6, { hang: 5.6, cam: true });
    W3D.lamp(-137.6, 2, -26.8, 4.5, "#8fe3ff", 0.8);
    put(
      POOL[0],
      POOL[1],
      0,
      M => {
        M.cyl(4.7, 4.7, 0.02, 24, "#5cc0cf", 0, 0, 0, { water: true });
        M.cyl(3.2, 3.2, 0.02, 18, "#3fa3bf", 0.3, 0.015, 0, { water: true });
        for (let i = 0; i < 17; i++) {
          const a = (i / 17) * TAU + 0.2;
          if (Math.abs(turnTo(a, 0)) < 0.45 || Math.abs(turnTo(a, -1.8)) < 0.35) continue;
          M.model(model(i % 3 ? "rock_b" : "rock_a"), Math.cos(a) * 4.8, -0.22, Math.sin(a) * 4.8, i, 0.8 + hash2(i, 2) * 0.5);
        }
        for (let i = 0; i < 5; i++) {
          const a = 2 + i * 0.5;
          M.model(model("fern"), Math.cos(a) * 5.7, 0.1, Math.sin(a) * 5.7, i, 0.9);
        }
      },
      M => M.cyl(4.7, 4.7, 0.02, 12, "#5cc0cf"),
      POOL[2],
    );
    put(
      -130.6,
      -30.4,
      0,
      M => {
        flag(M, 0.5, 0, 0.4, 3, "#2f8f56", "#ffe45c");
        for (let i = 0; i < 3; i++) M.blob(0.24 - i * 0.06, 0.15, 0.24 - i * 0.06, ROCK[i], -0.7, 0.1 + i * 0.24, -0.6);
      },
      M => {
        M.cyl(0.06, 0.05, 3, 4, "#8a5f36", 0.5, 0, 0.4);
        M.box(1.2, 0.7, 0.05, "#2f8f56", 1.1, 2.2, 0.4);
      },
      16.4,
    );
    put(
      -136.6,
      -26.8,
      0,
      M => {
        M.box(0.7, 0.36, 0.46, "#8a5a34", 0.4, 0, 0, { ry: 0.4 });
        M.box(0.74, 0.2, 0.5, "#a8743f", 0.4, 0.36, 0, { ry: 0.4, tz: 0.5 });
        for (let i = 0; i < 6; i++)
          M.cyl(
            0.09,
            0.01,
            0.3 + hash2(i, 1) * 0.4,
            5,
            i % 2 ? "#8fe3ff" : "#c9a8ff",
            0.3 + hash2(i, 4) * 0.9,
            0,
            (i - 2.5) * 0.62,
            { glow: 128 },
          );
      },
      null,
      0.75,
    );
    ropeBridge([-149.6, 8.4, -19.8], [-139.6, 9.5, -22.8], 0.75);
    coinRow([-148.6, 8.9, -20.1], [-140.4, 9.9, -22.6], 6, -0.5);
    coinRow([-143.6, 2.6, -31], [-134.8, 7, -32.9], 5);
    coinRow([-138.6, 1.5, -28], [-138.6, 1.5, -25.6], 3);
    for (const p of [
      [-128.9, 6.7, -20.4], [-126.7, 7.8, -22.4], [-125.4, 8.9, -25.2], [-126, 10, -28.2], [-127.2, 11.1, -31.2],
      [-129.6, 12.1, -33], [-134.9, 11.4, -24.6], [-132.9, 13.8, -26.4], [-130.9, 17.3, -30.4],
    ])
      COINS.push(p);
    // a tethered balloon with a deck: rising air beside the lookout lifts a glider up to it. The top of the balloon is a trampoline
    {
      const bx = -152,
        bz = -22.6,
        by = 19;
      WINDS.push({ x: -157.8, z: -18, r: 4.4, top: 25, up: 7 });
      deck(bx, bz, 4.4, 4.4, 0, by, { cols: ["#c98d4a", "#b87b3c"] });
      bounceOn(bx, bz, 11, by + 11.1, 2.6);
      W3D.round(bx, bz, 3.3, 5.6, by + 4);
      W3D.round(bx, bz, 1.9, 1.9, by + 9);
      const skin = (M, n) => {
        const C = ["#e8503f", "#ffd23f", "#fffdf4", "#2fa866", "#3a7bd5", "#fffdf4"],
          R = [[0.9, 2.6], [2.5, 4.1], [3.7, 6], [3.9, 7.8], [3.1, 9.6], [1.4, 11]],
          N = n;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * TAU,
            b = ((i + 1) / N) * TAU,
            c = rgbOf(C[i % 6]);
          for (let j = 0; j < R.length - 1; j++) {
            M.room(4, 6);
            const f = M.n,
              k = 0.82 + j * 0.045;
            for (const [q, e] of [[a, R[j]], [b, R[j]], [b, R[j + 1]], [a, R[j + 1]]])
              M.v(Math.cos(q) * e[0], e[1], Math.sin(q) * e[0], c[0] * k, c[1] * k, c[2] * k);
            M.t(f, f + 2, f + 1);
            M.t(f, f + 3, f + 2);
          }
        }
        M.cyl(1.4, 1.35, 0.12, N, "#e8503f", 0, 10.98, 0);
      };
      put(
        bx,
        bz,
        0,
        M => {
          skin(M, 12);
          balloonTrim(M);
          for (const i of [-1, 1])
            for (const j of [-1, 1]) {
              M.beam([i * 2, 0, j * 2], [i * 0.62, 2.7, j * 0.62], 0.025, "#e8d9a8");
              M.cyl(0.08, 0.07, 0.8, 6, TRUNK, i * 2.05, 0, j * 2.05);
            }
          for (const s of [-1, 1]) {
            M.beam([-2.05, 0.7, s * 2.05], [2.05, 0.7, s * 2.05], 0.025, "#e8d9a8");
          }
          M.beam([2.05, 0.7, -2.05], [2.05, 0.7, 2.05], 0.025, "#e8d9a8");
          M.box(0.5, 0.3, 0.5, "#5a5f6a", 0, 2.1, 0);
          M.cyl(0.12, 0.02, 0.55, 6, "#ffb347", 0, 2.4, 0, { glow: ALWAYS });
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            M.blob(0.16, 0.22, 0.16, "#c9a368", Math.cos(a) * 2.3, -0.42, Math.sin(a) * 2.3);
          }
          M.beam([0, -0.2, 0], [1.4, G(bx + 1.4, bz + 1) - by, 1], 0.03, "#c9a368");
          M.model(model("picnic"), -0.7, 0, 0.5, 0.3, 0.8);
        },
        M => skin(M, 6),
        by,
      );
      COINS.push(
        [-157.6, 12, -17.4],
        [-157.6, 15, -17.4],
        [-157.6, 18, -17.4],
        [-157.6, 21, -17.4],
        [bx - 1.2, by + 0.7, bz - 1.2],
        [bx + 1.2, by + 0.7, bz + 1.2],
        [bx, by + 13.5, bz],
        [bx, by + 16, bz],
      );
      coinRow([-151, 16, -30], [-150, 5, -56], 6);
    }
    // a mown run down the west slope for sliding, then the climb to the sea arch
    {
      const run = [[-155.6, -11.6], [-157.4, -8], [-159.4, -4], [-161, 0], [-161.8, 4], [-162, 8]];
      KEEP.push([-156.5, -10, 2.4], [-159, -5, 2.6], [-161, 1, 2.6], [-162, 6, 2.6]);
      put(
        -159,
        -2,
        0,
        M => {
          const g = rgbOf("#93c24e"),
            e = rgbOf("#a9d45e"),
            P = [];
          for (let i = 0; i < run.length - 1; i++)
            for (let j = 0; j < 8; j++) P.push([lerp(run[i][0], run[i + 1][0], j / 8), lerp(run[i][1], run[i + 1][1], j / 8)]);
          P.push(run[5]);
          M.room(P.length * 6, P.length * 30);
          const f = M.n;
          P.forEach(([x, z], i) => {
            const c = (i >> 2) & 1 ? g : e;
            for (let q = 0; q < 6; q++) {
              const X = x - 1.6 + q * 0.64;
              M.v(X + 159, G(X, z) + 0.05 + 2, z + 2, ...c);
            }
          });
          for (let i = 0; i < P.length - 1; i++)
            for (let q = 0; q < 5; q++) {
              const a = f + i * 6 + q;
              M.t(a, a + 6, a + 1);
              M.t(a + 1, a + 6, a + 7);
            }
        },
        null,
        -2,
      );
      run.forEach(([x, z], i) =>
        put(x + (i % 2 ? 2.1 : -2.1), z, 0, M => {
          M.cyl(0.035, 0.03, 1.1, 5, "#fffdf4");
          cloth(M, 0.03, 1.1, 0, 0.5, 0.06, 0.32, i % 2 ? "#ff6f61" : "#3a7bd5", 90);
        }),
      );
      run.slice(0, 5).forEach(([x, z], i) => {
        const u = run[i + 1],
          X = (x + u[0]) / 2,
          Z = (z + u[1]) / 2;
        COINS.push([x, G(x, z) + 0.6, z], [X, G(X, Z) + 0.6, Z]);
      });
    }
    // the sea arch: over the top on foot, underneath by swimming
    {
      KEEP.push([-167.5, 6, 4]);
      for (const [x, z, w, d, ry, t] of [
        [-164.8, 7.6, 1.9, 1.8, 0.3, 2.7], [-166.6, 5.9, 1.9, 1.8, 0.7, 3.8], [-168.6, 4.4, 3, 3.4, 0.1, 4.9],
        [-181, 4.8, 3.6, 4, 0.2, 5.4], [-184.4, 6.6, 2, 2, 0.5, 3], [-186.2, 8.8, 1.8, 1.8, 0.2, 1.2],
      ])
        crag(x, z, w, d, ry, t, { cam: true });
      crag(-172.6, 4.4, 5.4, 3, 0.04, 5.9, { hang: 2.1 });
      crag(-177.2, 4.6, 5.2, 2.8, -0.05, 6.2, { hang: 1.9 });
      coinRow([-166.6, 5, 5.9], [-181, 6.7, 4.8], 7, 0.7);
      COINS.push([-175, 0.3, 4.5]);
      put(-179.6, 4.6, 0, M => M.model(model("bench_city"), 0, 0, -0.4, -1.6), null, 6.05);
    }
    WINDS.push({ x: -175, z: 10, r: 3.8, top: 14, up: 7 });
    // the treehouse village west of the pond
    {
      const T = [[-157, 6.4, 5.6], [-150.6, 7, 6.8], [-156.6, 16.2, 8.2]];
      KEEP.push(...T.map(t => [t[0], t[1], 4]), [-153, 11, 3]);
      T.forEach(([x, z, y], i) => {
        const g = G(x, z),
          H = y - g;
        W3D.round(x, z, 0.72, H + 5, g - 0.5);
        deck(x, z, 4.6, 4.6, i * 0.2, y);
        W3D.lamp(x, y + 1.6, z, 5, "#ffcf7a", 0.7);
        const crown = (M, fine) => {
          const C = ["#4f8f3a", "#5fa044", "#3f7d34", "#74b04c"];
          for (let q = 0; q < (fine ? 9 : 5); q++) {
            const a = q * 2.4 + i,
              r = q ? 1.5 + hash2(q, i) * 1.2 : 0;
            M.blob(
              1.7 - (q % 3) * 0.22,
              1.1,
              1.7 - (q % 3) * 0.2,
              C[q % 4],
              Math.cos(a) * r,
              H + 3.7 + (q % 3) * 0.75,
              Math.sin(a) * r,
              { sway: 24, rough: 0.2 },
            );
          }
        };
        put(
          x,
          z,
          0,
          M => {
            M.cyl(1, 0.68, H, 8, TRUNK, 0, -0.3, 0, { cap: false });
            M.cyl(0.68, 0.5, 3.9, 8, "#86603f", 0, H - 0.3, 0, { cap: false });
            for (let q = 0; q < 5; q++) {
              const a = q * 1.26 + i;
              h2log(M, [Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7], [Math.cos(a) * 1.7, -0.4, Math.sin(a) * 1.7], 0.2, TRUNK);
              h2log(
                M,
                [Math.cos(a) * 0.6, H - 1.3, Math.sin(a) * 0.6],
                [Math.cos(a) * 1.9, H - 0.2, Math.sin(a) * 1.9],
                0.09,
                "#6b4a2c",
              );
              h2log(
                M,
                [Math.cos(a) * 0.4, H + 2.4, Math.sin(a) * 0.4],
                [Math.cos(a) * 1.7, H + 3.7, Math.sin(a) * 1.7],
                0.13,
                "#86603f",
              );
            }
            crown(M, true);
            for (let q = 0; q < 4; q++) {
              const a = q * 1.57 + 0.8 + i * 0.2,
                X = Math.cos(a) * 2.9,
                Z = Math.sin(a) * 2.9;
              M.cyl(0.06, 0.05, 1, 5, TRUNK, X * 0.98, H, Z * 0.98);
              M.wire([X * 0.5, H + 3.1, Z * 0.5], [X * 0.5, H + 2.3, Z * 0.5], 0, "#c9a368", 0.01, 1);
              M.blob(0.13, 0.17, 0.13, "#ffcf6a", X * 0.5, H + 2.2, Z * 0.5, { glow: 128, rough: 0 });
            }
          },
          M => {
            M.cyl(1, 0.5, H + 3.8, 6, TRUNK, 0, -0.3, 0);
            crown(M, false);
          },
          g,
        );
      });
      // two little huts up there
      for (const [i, a, c] of [[1, -0.5, "#ef8a9a"], [2, 2.4, "#5fb4d8"]]) {
        const [x, z, y] = T[i],
          X = x + Math.sin(a) * 1.55,
          Z = z + Math.cos(a) * 1.55;
        W3D.block(X, Z, 1.4, 1.1, a, y, y + 1.6, false);
        roofFloor(X, Z, a, 1.7, 1.5, y + 1.6, 0.7, 3);
        put(
          X,
          Z,
          a,
          M => {
            M.box(1.4, 1.6, 1.1, c, 0, 0, 0);
            M.roof(1.8, 0.7, 1.6, "#d9a24a", 0, 1.6, 0);
            M.pane(0.5, 1.1, "#5a3f28", -0.25, 0.02, -0.56, { ry: Math.PI });
            M.pane(0.4, 0.4, "#ffe9b8", 0.35, 0.75, -0.56, { ry: Math.PI, glow: NIGHT });
            M.pane(0.5, 0.5, "#ffe9b8", 0, 0.7, 0.56, { glow: NIGHT });
            hutTrim(M, i);
          },
          null,
          y,
        );
      }
      windSteps(
        T[0][0],
        T[0][1],
        1.75,
        1.2,
        0.56,
        9,
        G(T[0][0], T[0][1]) + 0.05,
        (T[0][2] - G(T[0][0], T[0][1]) - 0.1) / 9.6,
        1.5,
        0.85,
      );
      ropeBridge([-154.7, 5.6, 6.6], [-152.9, 6.8, 6.8], 0.02, 1.5);
      ropeBridge([-151.8, 6.8, 9.2], [-155.2, 8.2, 14.1], 0.5, 1.4);
      COINS.push([-154, 6.8, 6.7]);
      coinRow([-152, 7.3, 9.4], [-155, 8.8, 13.8], 4, -0.4);
      RAILS.push({
        kind: "zip",
        pts: [[-154.4, 10.4, 15.6], [-147, 7, 14], [-139.6, 3.2, 12.4]],
      });
      coinRow([-152, 8.4, 15.1], [-141, 3, 12.7], 7);
      post(-150.4, -3.6, 0.5, [["Treehouse", -156.6, 14.6, "here"], ["Waterfall", -138, -27, "here"]]);
      HOT.push({
        x: -156.6,
        z: 14.6,
        r: 1.6,
        label: "Read in the tree",
        when: () => RIG.position.y > 7.5,
        props: ["book"],
        yaw: 0.15,
        pose: addRead,
      });
    }
    // the pond: you can wade in it, or bounce from leaf to leaf
    [[-133.6, 9.4], [-135.6, 10.6], [-137.8, 9.4], [-139.8, 8.3]].forEach(([x, z], i) => {
      bounceOn(x, z, 5.4, 1.04, 1.2);
      COINS.push([x, 2.2, z]);
      put(
        x,
        z,
        i,
        M => {
          M.cyl(0.72, 0.76, 0.05, 9, "#58a84e", 0, 0, 0);
          M.floor(0.05, 1.2, "#7cc466", 0, 0.056, 0);
          M.floor(1.2, 0.05, "#7cc466", 0, 0.056, 0);
          if (i % 2) {
            M.blob(0.17, 0.13, 0.17, "#ff9ac0", 0.42, 0.13, 0.3);
            M.blob(0.07, 0.08, 0.07, "#ffe07a", 0.42, 0.22, 0.3);
          }
        },
        null,
        0.99,
      );
    });
    for (const [x, z, t] of [[-141.4, 10.2, 1.2], [-142.4, 12.4, 1.45], [-141.2, 14.4, 1.2]])
      crag(x, z, 1, 1, x, t, { cap: "#b7a58c" });
    // coffee drying in the sun: four trays down the hill
    for (let i = 0; i < 4; i++) {
      const x = -161.4 + i * 2.4,
        z = 24.4 + i * 3,
        t = G(x, z) + 0.95 - i * 0.1;
      KEEP.push([x, z, 2.6]);
      W3D.block(x, z, 3.4, 2.5, 0.3, t - 1.6, t, false);
      deck(x, z, 3.6, 2.7, 0.3, t, { legs: 2 });
      put(
        x,
        z,
        0.3,
        M => {
          M.box(3.3, 0.1, 2.4, ["#8a3f2a", "#a8552f", "#7a4a2f", "#93502c"][i], 0, -0.06, 0, { shade: 1 });
          for (let q = 0; q < 5; q++) M.floor(3.1, 0.05, "#c98a5a", 0, 0.045, -0.95 + q * 0.47);
        },
        null,
        t,
      );
      COINS.push([x, t + 0.6, z]);
    }
    // roofs of the village: awnings throw Emma up, a wire leads on to the farmhouse
    [1, 2, 3, 4].forEach(i => {
      const a = -0.62 + i * 0.25,
        x = -112 + Math.sin(a) * 15.2,
        z = 53.4 - Math.cos(a) * 15.2,
        ry = Math.PI - a,
        y = G(x, z);
      roofFloor(x, z, ry, 3.8, 4.2, y + 2.5, 1.05);
      COINS.push([x, y + 4.2, z]);
      if (i === 1 || i === 4) {
        const [X, Z] = h2pt(x, z, 0, 2.5, ry);
        bounceOn(X, Z, 7.6, y + 2.02, 1.3);
        put(
          X,
          Z,
          ry,
          M => {
            awning(M, 1.7, 0.9, 0.12, -0.52, i === 1 ? "#e8503f" : "#3a7bd5", "#fffdf4");
            for (const s of [-1, 1]) M.beam([s * 0.75, -0.25, 0.36], [s * 0.75, -0.85, -0.6], 0.025, "#7a5230");
          },
          null,
          y + 2.02,
        );
        COINS.push([X, y + 3.6, Z]);
      }
    });
    {
      for (const [x, z, ry, s] of [[-99, 36, -0.6, 1.1], [-124, 33, 0.9, 1.25]]) {
        const y = G(x, z),
          wall = (v, d, top) => W3D.block(...h2pt(x, z, 0, v * s, ry), 3.8 * s, d * s, ry, y - 1, y + top * s);
        wall(-0.3, 2.5, 2.05);
        wall(1.3, 0.8, 1.6);
        roofFloor(...h2pt(x, z, 0, -0.45 * s, ry), ry, 4.1 * s, 2.7 * s, y + 2.05 * s, s);
      }
      roofFloor(-90, 1, 0.35 + Math.PI / 2, 6.4, 4.5, G(-90, 1) + 3.3, 1.5);
      const x = -99,
        z = 36,
        y = G(x, z);
      RAILS.push({
        kind: "rail",
        pts: [[-104.7, 5.45, 39.6], [-102.6, 4.75, 38.6], [-100.6, 4.7, 37.2]],
      });
      COINS.push([-103.4, 5.6, 39], [-101.6, 5.5, 38], [x, y + 3.9, z]);
    }
    laundry([-116.6, 43.6], [-110.6, 43.2], 3.1, 6);
    laundry([-110.6, 43.2], [-105.4, 44.4], 3.1, 5);
    for (const [x, z] of [[-116.6, 43.6], [-110.6, 43.2], [-105.4, 44.4]]) {
      put(x, z, 0, M => {
        M.cyl(0.06, 0.05, 2.2, 6, "#8a5f36");
      });
      W3D.round(x, z, 0.1, 2);
      KEEP.push([x, z, 2]);
    }
    // the hay field
    {
      KEEP.push([-87, 31, 9]);
      const bale = (x, z, y, ry) => {
          W3D.plat(x, z, 1.7, 1.15, ry, y + 1);
          W3D.block(x, z, 1.66, 1.1, ry, y - 0.4, y + 1, false);
          put(
            x,
            z,
            ry,
            M => {
              M.box(1.7, 1, 1.15, "#e3bd5a", 0, 0, 0, { shade: 0.82 });
              for (const s of [-0.5, 0.5]) M.box(0.06, 1.02, 1.18, "#b98a3a", s, 0, 0);
              for (let i = 0; i < 5; i++)
                M.tuft((i - 2) * 0.32, 0.98, (hash2(i, y * 10) - 0.5) * 0.7, 0.16, "#d0a545", "#f3d98a");
            },
            M => M.box(1.7, 1, 1.15, "#e3bd5a"),
            y,
          );
        },
        y = 1.1;
      for (const [x, z, h, r] of [
        [-90.4, 33.4, 0, 0.1], [-88.6, 33.5, 0, 0.05], [-86.8, 33.4, 0, -0.05], [-89.5, 33.5, 1, 0], [-87.7, 33.4, 1, 0.06],
        [-88.6, 33.5, 2, 0.02], [-91.6, 30, 0, 1.3], [-84, 35.4, 0, 0.5], [-82.6, 32.6, 0, 1.2], [-82.4, 32.4, 1, 1.1],
        [-84.6, 27.4, 0, 0.2],
      ])
        bale(x, z, y + h, r);
      COINS.push([-88.6, 4.8, 33.5], [-82.4, 3.8, 32.4], [-84.6, 2.8, 27.4], [-91.6, 2.8, 30], [-84, 2.8, 35.4]);
      for (let i = 0; i < 6; i++) {
        k("fence_wood", -94.4 + i * 2.1, 39.4);
        if (i < 5) k("fence_wood", -79.6, 28.6 + i * 2.1, { ry: Math.PI / 2 });
      }
      k("barrel", -93.6, 34.6);
      k("crate_stack", -80.8, 27, { ry: 0.3 });
      put(
        -79.4,
        24,
        0,
        M => {
          for (const i of [-1, 1])
            for (const j of [-1, 1]) h2log(M, [i * 0.8, 0, j * 0.8], [i * 0.2, 6, j * 0.2], 0.07, "#8a5f36");
          for (let q = 0; q < 3; q++) {
            const r = 0.8 - (0.6 * (q + 0.8)) / 3.6,
              y = 1.3 + q * 1.6;
            for (const s of [-1, 1]) {
              M.beam([-r, y, s * r], [r, y, s * r], 0.04, "#a8743f");
              M.beam([s * r, y, -r], [s * r, y, r], 0.04, "#a8743f");
            }
          }
          M.box(0.5, 0.4, 0.7, "#c4613a", 0, 5.9, 0);
        },
        M => M.cyl(0.8, 0.2, 6, 4, "#8a5f36"),
      );
      W3D.round(-79.4, 24, 0.75, 2.4);
      W3D.round(-79.4, 24, 0.4, 6.3);
    }
    // the old fort on the north-east hill
    {
      const fx = -98,
        fz = -30,
        y = 3.1,
        S = ["#c9ab78", "#b59562", "#d6bd8c", "#a5865a"];
      KEEP.push([fx, fz, 8.4]);
      const wall = (x, z, len, h, ry, crown = true) => {
        W3D.plat(x, z, len, 1.1, ry, y + h);
        W3D.block(x, z, len, 1.1, ry, y - 1.5, y + h, h > 2);
        put(
          x,
          z,
          ry,
          M => {
            const rows = Math.max(1, Math.round(h / 0.55)),
              n = Math.max(1, Math.round(len / 1.05));
            for (let r = 0; r < rows; r++)
              for (let i = 0; i < n + (r % 2); i++) {
                const a = Math.max(-len / 2, -len / 2 + ((i - (r % 2) * 0.5) * len) / n),
                  b = Math.min(len / 2, -len / 2 + ((i + 1 - (r % 2) * 0.5) * len) / n);
                if (b - a > 0.05)
                  M.box(
                    b - a - 0.03,
                    h / rows - 0.025,
                    1.1 + hash2(i * 3 + r, x) * 0.08,
                    S[Math.floor(hash2(i + r * 5, z) * 4)],
                    (a + b) / 2,
                    (r * h) / rows,
                    0,
                    { shade: 0.9 },
                  );
              }
            M.box(len - 0.06, h - 0.04, 1.02, "#a88f68", 0, 0, 0);
            if (crown) for (let i = 0; i < n; i += 2) M.box(0.5, 0.34, 0.3, S[i % 4], -len / 2 + ((i + 0.5) * len) / n, h, 0.4);
          },
          M => M.box(len, h, 1.1, S[1], 0, 0, 0),
          y,
          0.1,
        );
      };
      wall(fx - 1.6, fz - 4.2, 6.2, 2.5, 0);
      wall(fx + 3.2, fz - 4.2, 2.2, 1.6, 0, false);
      wall(fx + 5.2, fz - 3.7, 1.8, 0.8, 0.2, false);
      wall(fx - 5.2, fz + 0.4, 5.2, 2.5, Math.PI / 2);
      wall(fx - 5.2, fz + 4, 1.6, 1.3, Math.PI / 2, false);
      wall(fx + 5.2, fz + 1.4, 3.6, 1.6, Math.PI / 2, false);
      wall(fx - 2.6, fz + 4.4, 2.2, 0.7, 0.1, false);
      W3D.block(fx - 5.2, fz - 4.2, 2.8, 2.8, 0, y - 1, y + 4.7);
      W3D.plat(fx - 5.2, fz - 4.2, 3, 3, 0, y + 4.7);
      W3D.plat(fx - 3, fz - 4.4, 1.2, 1, 0, y + 3.6);
      put(
        fx - 5.2,
        fz - 4.2,
        0,
        M => {
          M.cyl(1.72, 1.55, 4.6, 10, S[0], 0, 0, 0);
          M.cyl(1.7, 1.75, 0.3, 10, S[2], 0, 4.4, 0);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU;
            M.box(0.5, 0.42, 0.3, S[i % 4], Math.sin(a) * 1.5, 4.7, Math.cos(a) * 1.5, { ry: a });
          }
          for (let i = 0; i < 26; i++) {
            const a = i * 2.4,
              h = 0.2 + ((i * 0.618) % 1) * 3.9;
            M.box(0.62, 0.3, 0.12, S[(i * 3) % 4], Math.sin(a) * (1.68 - h * 0.037), h, Math.cos(a) * (1.68 - h * 0.037), {
              ry: a,
            });
          }
          for (let i = 0; i < 3; i++)
            M.box(0.26, 0.7, 0.12, "#4a3f34", Math.sin(i * 2) * 1.66, 1.6 + i * 0.8, Math.cos(i * 2) * 1.66, { ry: i * 2 });
          M.box(1.1, 1.05, 0.9, S[3], 2.2, 2.5, -0.2);
          flag(M, -0.6, 4.7, -0.6, 2.6, "#ff6f61", "#fffdf4");
        },
        M => M.cyl(1.72, 1.6, 4.7, 7, S[0]),
        y,
        0.1,
      );
      W3D.block(fx - 3, fz - 4.4, 1.1, 0.9, 0, y + 2.4, y + 3.6, false);
      for (const [x, z, a] of [[fx + 0.4, fz - 2.2, Math.PI], [fx + 2.6, fz + 3.6, 0.6]]) {
        put(x, z, a, M => {
          for (const s of [-1, 1]) {
            M.cyl(0.3, 0.3, 0.1, 8, "#7a5230", s * 0.32, 0, -0.1);
            M.box(0.1, 0.5, 0.9, "#8a5f36", s * 0.22, 0.12, -0.1);
          }
          h2log(M, [0, 0.5, -0.6], [0, 0.72, 0.95], 0.15, "#3a3d46");
          M.blob(0.18, 0.18, 0.18, "#3a3d46", 0, 0.48, -0.66, { rough: 0 });
          for (let i = 0; i < 4; i++)
            M.blob(0.12, 0.12, 0.12, "#4a4d56", 0.7 + (i % 2) * 0.22, 0.12 + (i > 2 ? 0.2 : 0), (i >> 1) * 0.22, { rough: 0 });
        });
        W3D.block(x, z, 0.8, 1.5, a, y - 1, y + 0.8, false);
      }
      COINS.push(
        [fx + 5.2, y + 1.5, fz - 3.7],
        [fx + 3.2, y + 2.3, fz - 4.2],
        [fx, y + 3.2, fz - 4.2],
        [fx - 3, y + 4.3, fz - 4.4],
        [fx - 5.2, y + 5.5, fz - 4.2],
        [fx - 5.2, y + 3.2, fz + 0.6],
      );
      k("bush_flower", fx + 1, fz + 0.8);
      k("rock_a", fx + 4, fz - 1);
      post(-93.4, -23.4, 0.5, [["Old fort", -98, -30, "here"]]);
    }
    // the lighthouse: stairs outside, a gallery, a zip-line to the beach
    {
      const x = -58,
        z = 63,
        y = G(x, z),
        D = y + 7.35;
      W3D.round(x, z, 1.75, 0.9, y - 0.2);
      W3D.round(x, z, 1.12, D - y, y - 0.5);
      W3D.round(x, z, 0.9, 2.6, D);
      windSteps(x, z, 2.35, 4.39, -0.315, 20, y + 0.1, (D - y - 0.15) / 20.6, 1.25, 0.84);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.53;
        W3D.plat(x + Math.sin(a) * 2.15, z + Math.cos(a) * 2.15, 2, 1.35, a, D);
      }
      put(
        x,
        z,
        0,
        M => {
          for (let i = 0; i < 24; i++) {
            const a = -0.17 + i * 0.2;
            M.box(0.6, 0.1, 1.7, WOOD[i % 3], Math.sin(a) * 2.05, -0.1, Math.cos(a) * 2.05, { ry: a, tz: 1 });
            if (i % 3 === 0) {
              h2log(M, [Math.sin(a) * 1, -0.9, Math.cos(a) * 1], [Math.sin(a) * 2.7, -0.1, Math.cos(a) * 2.7], 0.05, "#6b4a2c");
              if (i < 19) {
                const X = Math.sin(a) * 2.8,
                  Z = Math.cos(a) * 2.8;
                M.cyl(0.05, 0.04, 0.8, 5, "#fffdf4", X, 0, Z);
                M.cyl(0.073, 0.065, 0.082, 6, "#d34532", X, 0.76, Z);
                if (i)
                  for (const h of [0.38, 0.74])
                    M.beam([Math.sin(a - 0.6) * 2.8, h, Math.cos(a - 0.6) * 2.8], [X, h, Z], 0.027, "#e4deba");
              }
            }
          }
        },
        M => M.cyl(2.8, 2.8, 0.12, 8, WOOD[0], 0, -0.12, 0),
        D,
      );
      const s = [x - 1.2, D + 2.25, z - 2.3];
      RAILS.push({ kind: "zip", pts: [s, [-70, 7.2, 55.4], [-82.4, 3.3, 48.6]] });
      coinRow([-63, D + 0.2, 59], [-80, 2.7, 50], 9);
      for (const i of [6, 11, 16]) {
        const a = 4.39 - i * 0.315;
        COINS.push([x + Math.sin(a) * 2.35, y + ((D - y) / 20.6) * (i + 1) + 0.7, z + Math.cos(a) * 2.35]);
      }
      COINS.push([x + 2.1, D + 0.7, z + 0.3]);
      WINDS.push({ x: -65, z: 70, r: 4, top: 17, up: 7 });
    }
    // the beach: huts, umbrellas that bounce, a net, boards, sandcastles
    {
      KEEP.push([-88, 47, 11]);
      [["#e8503f", -99.2, 46.6, 0.1], ["#3a7bd5", -96.4, 46.9, 0.05], ["#ffd23f", -93.6, 46.7, -0.05]].forEach(([c, x, z, r], i) => {
        const y = G(x, z) + 0.25;
        W3D.block(x, z, 2.2, 2.2, r, y - 1, y + 2.1);
        roofFloor(x, z, r + Math.PI / 2, 2.7, 2.7, y + 2.1, 0.9, 4);
        put(
          x,
          z,
          r,
          M => {
            M.box(2.5, 0.25, 2.8, WOOD[0], 0, -0.25, 0.2);
            for (let q = 0; q < 7; q++)
              M.box(2.2 / 7, 2.1, 2.2, q % 2 ? "#fffdf4" : c, -2.2 / 2 + ((q + 0.5) * 2.2) / 7, 0, 0, { shade: 0.92 });
            M.roof(2.7, 0.9, 2.7, c, 0, 2.1, 0, { ry: Math.PI / 2 });
            M.pane(0.8, 1.6, i % 2 ? "#ffe07a" : "#2f6fae", 0, 0, 1.12);
            M.blob(0.05, 0.05, 0.05, "#ffd23f", 0.25, 0.8, 1.15, { rough: 0 });
            M.box(0.34, 1.7, 0.08, ["#ffd23f", "#ff6f91", "#5fd0c4"][i], 0.85, 0, 1.25, { tx: 0.5 });
            beachTrim(M, i);
          },
          M => {
            M.box(2.2, 2.1, 2.2, c, 0, 0, 0);
            M.roof(2.7, 0.9, 2.7, c, 0, 2.1, 0, { ry: Math.PI / 2 });
          },
          y,
          0.1,
        );
        COINS.push([x, y + 3.6, z]);
      });
      [[-90.4, 50.2, "#ff6f61"], [-86.6, 49.6, "#ffd23f"], [-83.2, 45.4, "#3a7bd5"]].forEach(([x, z, c], i) => {
        const y = G(x, z);
        W3D.round(x, z, 0.1, 1.6);
        bounceOn(x, z, 7.8, y + 2.2, 1.7);
        put(x, z, i, M => {
          M.cyl(0.05, 0.04, 2.2, 6, "#fffdf4");
          const n = 10,
            A = rgbOf(c),
            B = rgbOf("#fffdf4");
          for (let q = 0; q < n; q++) {
            M.room(4, 12);
            const a = (q / n) * TAU,
              b = ((q + 1) / n) * TAU,
              C = q % 2 ? A : B,
              f = M.n;
            M.v(0, 2.26, 0, ...C);
            M.v(Math.cos(a) * 1.25, 1.86, Math.sin(a) * 1.25, ...C);
            M.v(Math.cos(b) * 1.25, 1.86, Math.sin(b) * 1.25, ...C);
            M.t(f, f + 2, f + 1);
            M.t(f, f + 1, f + 2);
          }
          M.floor(0.8, 1.7, c, 1.2, 0.03, 0.3);
          M.floor(0.8, 0.3, "#fffdf4", 1.2, 0.035, -0.3);
          M.blob(0.17, 0.17, 0.17, i % 2 ? "#5fd0c4" : "#ff9ac0", -0.9, 0.17, 0.8, { rough: 0 });
        }, null, y, 0);
        COINS.push([x, y + 4.4, z]);
      });
      const nx = -88,
        nz = 43.4;
      put(nx, nz, 0.1, M => {
        for (const s of [-1, 1]) {
          M.cyl(0.06, 0.05, 2.1, 6, "#e8503f", s * 2.8, 0, 0);
        }
        M.beam([-2.8, 2, 0], [2.8, 2, 0], 0.03, "#fffdf4");
        M.beam([-2.8, 1.3, 0], [2.8, 1.3, 0], 0.02, "#fffdf4");
        for (let i = 0; i < 19; i++) M.beam([-2.7 + i * 0.3, 1.3, 0], [-2.7 + i * 0.3, 2, 0], 0.008, "#f0ead8");
        for (let i = 0; i < 3; i++) M.beam([-2.8, 1.45 + i * 0.17, 0], [2.8, 1.45 + i * 0.17, 0], 0.008, "#f0ead8");
      }, null, G(nx, nz), 0.1);
      // short pieces, so that the lines follow the sand
      put(nx, nz, 0.1, M => {
        for (const s of [-1, 1])
          for (let i = 0; i < 8; i++) {
            const along = -2.45 + i * 0.7;
            M.floor(0.06, 0.7, "#fffdf4", s * 2.8, 0.03, along);
            M.floor(0.7, 0.06, "#fffdf4", along, 0.03, s * 2.8);
          }
      }, null, G(nx, nz), 0);
      for (const s of [-1, 1]) {
        const [X, Z] = h2pt(nx, nz, s * 2.8, 0, 0.1);
        W3D.round(X, Z, 0.08, 2);
      }
      [[-92.4, 49, 0], [-79.6, 47.4, 2]].forEach(([x, z, a]) => {
        put(x, z, a, M => {
          const s = "#e6cf96";
          M.box(1.1, 0.3, 1.1, s, 0, 0, 0, { tx: 0.92, tz: 0.92 });
          for (const i of [-1, 1])
            for (const j of [-1, 1]) {
              M.cyl(0.17, 0.14, 0.55, 7, s, i * 0.42, 0.05, j * 0.42);
              M.cyl(0.17, 0.01, 0.2, 7, "#d8bd80", i * 0.42, 0.6, j * 0.42);
            }
          M.cyl(0.2, 0.17, 0.8, 7, s, 0, 0.1, 0);
          M.beam([0, 0.9, 0], [0, 1.2, 0], 0.01, "#8a5f36");
          M.pane(0.16, 0.1, "#ff6f61", 0.08, 1.08, 0);
          M.pane(0.16, 0.1, "#ff6f61", 0.08, 1.08, -0.01, { ry: Math.PI });
          M.cyl(0.09, 0.12, 0.2, 7, "#3a7bd5", 0.9, 0, 0.3);
        }, null, G(x, z), 0);
        W3D.block(x, z, 1, 1, a, G(x, z) - 0.5, G(x, z) + 0.5, false);
      });
      put(-95.4, 50, 0.2, M => {
        [["#5fd0c4", "#fffdf4"], ["#ff6f91", "#ffd23f"], ["#ffd23f", "#e8503f"]].forEach(([a, b], i) => {
          const x = -1 + i;
          M.box(0.44, 1.25, 0.06, a, x, 0, 0, { tx: 1.06, shade: 1 });
          M.box(0.46, 0.6, 0.06, a, x, 1.25, 0, { tx: 0.12, shade: 1 });
          M.box(0.08, 1.6, 0.07, b, x, 0, 0, { shade: 1 });
        });
        h2log(M, [-1.5, 0.75, -0.12], [1.5, 0.75, -0.12], 0.05, WOOD[0]);
        for (const s of [-1.4, 1.4]) M.cyl(0.05, 0.05, 0.85, 5, TRUNK, s, -0.05, -0.15);
      });
      W3D.block(-95.4, 50, 2.8, 0.4, 0.2, -1, 2.2, false);
      k("deck_chair", -88.8, 51, { ry: 0.2 });
      k("deck_chair", -85, 50.6, { ry: -0.3 });
      for (const [x, z, s] of [[-100.4, 50, 1], [-79.4, 44, 1.15], [-81, 41, 0.9]])
        k("palm_a", x, z, { s, ry: x });
      post(-101.6, 41.8, 0.5, [["Beach", -92, 56, "here"], ["Pier", -112, 62, "here"]]);
      raft(-91.6, 58.4, 0.3, 3, "#ff9ac0");
      bounceOn(-91.6, 58.4, 9, 0.02, 1.5);
      put(
        -91.6,
        58.4,
        0,
        M => {
          M.cyl(0.8, 0.8, 0.05, 12, "#3a7bd5");
          M.cyl(0.6, 0.6, 0.03, 12, "#ffd23f", 0, 0.05, 0);
        },
        null,
        -0.02,
      );
      COINS.push([-91.6, 3, 58.4], [-91.6, 4.4, 58.4]);
    }
    // the long pier: boats, lanterns, a diving board
    {
      const x = -112,
        y = 0.85;
      KEEP.push([x, 52, 3]);
      for (let i = 0; i < 5; i++) deck(x, 53.1 + i * 4.2, 2.4, 4.2, 0, y, { legs: 3 });
      deck(x, 74.4, 7, 4.8, 0, y, { legs: 4 });
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          if (i || s) {
            put(
              x + s * 1.1,
              52.6 + i * 4.4,
              0,
              M => {
                M.cyl(0.08, 0.07, 1.1, 6, "#6b4a2c");
                M.cyl(0.1, 0.095, 0.09, 6, "#e7bd76", 0, 0.9, 0);
                M.cyl(0.095, 0.075, 0.07, 6, i % 2 ? "#e65c42" : "#fff1ce", 0, 1.08, 0);
                M.wire([0, 0.95, 0], [0, 0.95, 4.4], 0.22, "#e0c890", 0.02, 5);
              },
              null,
              y,
            );
          }
      W3D.plat(x, 50.6, 2.2, 1.2, 0, G(x, 50.6) + 0.3);
      for (const [dx, h] of [[-2.7, 0.35], [-2.7, 0.7], [-2.7, 1.05]]) {
        const X = x + 2.6,
          Z = 73 + h * 2.2;
        W3D.plat(X, Z, 1.2, 0.8, 0, y + h);
        put(X, Z, 0, M => M.box(1.2, h, 0.78, WOOD[1], 0, 0, 0), null, y);
      }
      W3D.plat(x + 2.6, 77.8, 0.9, 3.4, 0, y + 1.3);
      W3D.block(x + 2.6, 76, 1.1, 0.9, 0, y, y + 1.3, false);
      put(
        x + 2.6,
        76,
        0,
        M => {
          M.box(1.1, 1.2, 0.9, "#3a7bd5", 0, 0, 0);
          M.box(0.8, 0.1, 3.5, "#fffdf4", 0, 1.2, 1.8);
          for (let i = 0; i < 6; i++) M.box(0.8, 0.11, 0.18, "#e8503f", 0, 1.2, 0.5 + i * 0.55);
        },
        null,
        y,
      );
      BOUNCE.push([x + 2.6, 79, 9.5, y + 1.3]);
      for (let i = 0; i < 5; i++) COINS.push([x + 2.6, y + 3 + Math.sin((i / 4) * Math.PI) * 3, 80 + i * 1.3]);
      coinRow([x, y + 0.6, 54], [x, y + 0.6, 70], 6);
      for (const [X, Z, r, n] of [[-115, 64, 1.5, "luzzu"], [-108.8, 65, 1.7, "luzzu"], [-116.6, 70.6, 0.4, "luzzu"]]) {
        k(n, X, Z, { ry: r, solid: false, afloat: "x" });
        // Lines run from the gunwale to the nearest rope post, in boat coordinates.
        const side = X < x ? -1 : 1,
          pz = Z > 68 ? 70.2 : 65.8;
        const [dx, dz] = turn(x + side * 1.1 - X, pz - Z, -r);
        put(
          X,
          Z,
          r,
          M => {
            const oar = side < 0 ? "#e45838" : "#229484";
            M.wire([0.55, 0.76, Math.sign(dz) * 0.52], [dx, y + 0.62 + 0.95, dz], 0.32, "#e6c887", 0.02, 6);
            for (const u of [-0.47, 0.38]) M.box(0.135, 0.13, 1, WOOD[0], u, 0.655, 0);
            for (const q of [-1, 1]) {
              M.beam([-0.88, 0.81, q * 0.28], [0.56, 0.81, q * 0.28], 0.025, "#d9a85e");
              M.box(0.47, 0.055, 0.125, oar, 0.76, 0.78, q * 0.28);
              M.box(0.062, 0.06, 0.129, "#fff4cf", 0.86, 0.778, q * 0.28);
              M.beam([-0.21, 0.73, q * 0.55], [-0.21, 0.51, q * 0.65], 0.016, "#e2bf80");
              M.cyl(0.1, 0.1, 0.24, 6, "#fff8e8", -0.21, 0.31, q * 0.65);
              M.cyl(0.106, 0.106, 0.065, 6, oar, -0.21, 0.39, q * 0.65);
            }
          },
          null,
          SEA_Y - DRAUGHT.luzzu,
          "x",
        );
        W3D.deck(X, Z, 2.8, 1, r, -0.12);
        W3D.block(X, Z, 3, 1.05, r, -1.4, -0.12, false);
      }
      k("barrel", x - 2.8, 76, { y });
      k("crate_stack", x - 2.6, 72.9, { y, ry: 1.57 });
      k("bench_city", x - 0.8, 76.2, { y, ry: Math.PI });
      k("lifebuoy", x + 1.4, 72.6, { y });
      for (const s of [-1, 1]) {
        W3D.lamp(x + s * 3.2, y + 2, 72.4, 5, "#ffd9a0", 0.7);
        put(
          x + s * 3.2,
          72.4,
          0,
          M => {
            M.cyl(0.06, 0.05, 2, 6, TRUNK);
            pierLamp(M);
          },
          null,
          y,
        );
      }
    }
    // stepping stones over the sea: rafts, buoys, a shipwreck
    for (const [x, z, r] of [
      [-117.6, 78.6, 0.3], [-122.6, 79.8, 0.8], [-109.6, 83.6, 0.5], [-113, 88, 0.1], [-186.6, 13.6, 0.4], [-190.4, 16.4, 0.9],
      [-146.4, -46.6, 0.2], [-148.4, -53, 0.6], [-149, -59.4, 0.1],
    ]) {
      raft(x, z, r);
      COINS.push([x, 0.7, z]);
    }
    for (const [x, z] of [[-104, 80], [-126, 70], [-178, 14], [-139, -52], [-72, 78], [-98, 66]])
      buoy(x, z, x % 4 ? "#d8432f" : "#2f8f56");
    {
      const x = -131,
        z = 80.4;
      for (const [dx, dz, w, d, t] of [
        [2.6, 0, 3, 3.4, 0.5], [-0.4, 0, 3.4, 3.4, 1], [-4.4, 0.1, 3.2, 3.6, 2.1], [-6.6, 0.2, 2, 3, 3.1],
      ]) {
        W3D.plat(x + dx, z + dz, w, d, 0, t);
        W3D.block(x + dx, z + dz, w * 0.98, d * 0.98, 0, -3, t, false);
      }
      put(
        x,
        z,
        0,
        M => {
          const H = "#7a4f33",
            K = "#8f6040";
          for (const s of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              const u = -7.4 + i * 1.32,
                top = i < 2 ? 3 : i < 4 ? 2.1 : i < 7 ? 0.95 : 0.5,
                n = Math.max(2, Math.round((top + 1.4) / 0.5));
              for (let r = 0; r < n; r++)
                if (hash2(i + r * 9, s + 2) > 0.1)
                  M.box(
                    1.3,
                    (top + 1.4) / n - 0.03,
                    0.14,
                    hash2(i, r) > 0.5 ? H : K,
                    u,
                    -1.4 + (r * (top + 1.4)) / n,
                    s * (1.72 - (i > 7 ? 0.3 : 0)),
                    { ry: 0 },
                  );
            }
            for (let i = 0; i < 5; i++)
              h2log(
                M,
                [-6.6 + i * 2.4, -1, s * 1.85],
                [-6.6 + i * 2.4, i < 1 ? 3.7 : i < 2 ? 2.7 : 1.5, s * 1.9],
                0.1,
                "#5f3d28",
              );
          }
          M.box(3, 0.12, 3.3, WOOD[0], 2.6, 0.38, 0);
          M.box(3.4, 0.12, 3.3, WOOD[2], -0.4, 0.88, 0);
          M.box(3.2, 0.12, 3.4, WOOD[1], -4.4, 1.98, 0.1);
          M.box(2, 0.12, 3.2, WOOD[0], -6.6, 2.98, 0.2);
          M.box(0.14, 1, 3.3, H, -2.8, 1, 0);
          M.box(0.14, 1, 3.2, H, -5.7, 2, 0.1);
          M.box(0.1, 0.7, 2.6, K, -7.5, 3, 0.1);
          for (let i = 0; i < 4; i++) M.pane(0.5, 0.5, "#ffe0a0", -5.62, 2.2, -1.1 + i * 0.7, { ry: Math.PI / 2 });
          for (const s of [-1, 1]) {
            for (const u of [-7.1, -6, -4.8, -3.7])
              porthole(M, u, u < -5 ? 2.28 : 1.43, s * 1.795, 0.24, s, "#c89149", "#24394a");
            M.wire([-6.6, 3.65, s * 1.9], [3.55, 7.14, 0.6], 0.89, "#735032", 0.022, 8);
            M.wire([3.55, 7.14, 0.6], [3, 1.46, s * 1.9], 0.32, "#735032", 0.02, 5);
            M.box(2.55, 0.11, 0.14, "#b78042", -6.8, 2.94, s * 1.79);
          }
          h2log(M, [-1, 0.9, 0], [3.6, 7.2, 0.6], 0.15, "#8a5f36");
          h2log(M, [1.3, 5, -1.6], [2.7, 5.1, 2.2], 0.08, "#8a5f36");
          cloth(M, 1.4, 4.95, -1.4, 2.6, 2, 2.4, "#efe4c8", 160);
          h2log(M, [4.1, 0.5, 0], [7.4, 1.5, 0], 0.12, "#8a5f36");
          M.model(model("barrel"), 0.6, 1, 1.1);
          M.model(model("crate"), -3.8, 2.1, -1.1, 0.4);
        },
        M => {
          M.box(5.4, 2.6, 3.4, "#7a4f33", -5, -0.9, 0);
          M.box(6.6, 1.9, 3.4, "#8f6040", 1, -1.2, 0);
          h2log(M, [-1, 0.9, 0], [3.6, 7.2, 0.6], 0.15, "#8a5f36");
        },
        0,
      );
      RAILS.push({
        kind: "rail",
        pts: [[x + 0.5, 3.1, z + 0.2], [x + 1.6, 4.55, z + 0.34], [x + 3.4, 7.1, z + 0.58]],
      });
      COINS.push([x + 2.6, 1.1, z], [x - 0.4, 1.6, z], [x - 4.4, 2.7, z], [x - 6.6, 3.7, z], [x + 3.6, 8, z + 0.6]);
    }
    // the islets
    {
      const w = [-196, 22],
        n = [-150, -70],
        s = [-117, 98];
      KEEP.push([...w, 2.6], [...n, 3], [...s, 3]);
      for (const [x, z, t, q] of [
        [w[0] + 3, w[1] - 2.6, "palm_a", 1.2], [w[0] - 2.6, w[1] + 3, "palm_b", 1.2], [n[0] - 3, n[1] + 0.6, "palm_b", 1.25],
        [n[0] + 2.6, n[1] - 2.4, "tree_ipe_yellow", 1], [s[0] - 3, s[1] - 1, "palm_a", 1.3],
        [s[0] + 3.2, s[1] + 1.2, "palm_b", 1.2],
      ])
        k(t, x, z, { s: q, ry: x });
      put(
        w[0],
        w[1],
        1.2,
        M => {
          for (let i = 0; i < 3; i++) {
            M.cyl(0.44 - i * 0.03, 0.4 - i * 0.03, 0.85, 7, ["#c4613a", "#e8b84a", "#2f8f78"][i], 0, i * 0.85, 0);
            for (const q of [-1, 1]) M.blob(0.09, 0.12, 0.06, "#fffdf4", q * 0.16, 0.52 + i * 0.85, 0.37, { rough: 0 });
            M.box(0.36, 0.08, 0.08, "#3a2418", 0, 0.22 + i * 0.85, 0.39);
            M.box(1.1, 0.12, 0.1, "#fff3d6", 0, 0.72 + i * 0.85, -0.05);
          }
          M.cyl(0.5, 0.02, 0.5, 7, "#d9a24a", 0, 2.55, 0);
        },
        M => M.cyl(0.44, 0.3, 3, 6, "#c4613a"),
        undefined,
        0.1,
      );
      W3D.round(w[0], w[1], 0.45, 2.9);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU,
          h = 1.1 + (i % 3) * 0.55,
          x = n[0] + Math.cos(a) * 3.1,
          z = n[1] + Math.sin(a) * 3.1;
        if (landDist(x, z) > -1) crag(x, z, 0.95, 0.8, -a, G(x, z) + h, { cap: "#b7a58c" });
      }
      coinRow([n[0] - 1, G(...n) + 0.7, n[1]], [n[0] + 1, G(...n) + 0.7, n[1]], 3);
      coinRow([w[0] - 1.6, G(...w) + 0.7, w[1] + 1.6], [w[0] + 1.6, G(...w) + 0.7, w[1] + 1.8], 3);
      put(s[0], s[1] - 0.4, 0, M => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          M.blob(0.16, 0.12, 0.16, ROCK[i % 4], Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55);
        }
        for (let i = 0; i < 4; i++) h2log(M, [Math.cos(i * 1.6) * 0.4, 0.05, Math.sin(i * 1.6) * 0.4], [0, 0.5, 0], 0.05, TRUNK);
        M.cyl(0.2, 0.02, 0.6, 6, "#ff9a3f", 0, 0.15, 0, { glow: ALWAYS });
        M.cyl(0.11, 0.01, 0.38, 5, "#ffe07a", 0.04, 0.18, 0.04, { glow: ALWAYS });
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + 0.6;
          h2log(
            M,
            [Math.cos(a) * 1.7 - Math.sin(a) * 0.7, 0.16, Math.sin(a) * 1.7 + Math.cos(a) * 0.7],
            [Math.cos(a) * 1.7 + Math.sin(a) * 0.7, 0.16, Math.sin(a) * 1.7 - Math.cos(a) * 0.7],
            0.17,
            "#8a6040",
          );
        }
      }, null, G(s[0], s[1] - 0.4), 0);
      W3D.round(s[0], s[1] - 0.4, 0.6, 0.5);
    }
    // people
    const talk = (x, z, ry, words, y) => WALKERS.push({ still: [x, z, ry], words, y });
    talk(-110, 70, 1.57, ["That wreck still has its mast.", "The rafts hold, just keep jumping."], 0.85);
    talk(-88.6, 41.4, 0, ["Pass it over!", "Jump on the umbrellas. Really."]);
    talk(-87.4, 45.6, 3.1, ["One more game?", "The sand is perfect today."]);
    talk(-90.6, 31.4, 1.8, ["Hay is best from above.", "The cows like it when you jump."]);
    talk(-152, 5.6, 0.6, ["Welcome to the treetops.", "The zip-line ends in the pond."], 6.9);
    talk(-96, -28.6, 2.6, ["Climb the wall, the view is great.", "Nobody remembers who built it."]);
    talk(-119, 96.8, 1.2, ["You made it out here! Sit down.", "Music sounds better by the sea."]);
    talk(-115.4, 96.6, -1.1, ["Listen to the waves for a bit."]);
    talk(-84.4, 38, 2.4, ["Look how high it goes!", "Good wind for kites today."]);
    loopOf(
      [[-91.2, 47.2], [-86, 46.6], [-82.4, 46.6], [-80.6, 46.2], [-81.6, 47.3], [-84, 47.6]],
      2,
      ["Boa praia!", "The water is lovely.", "I saw a dolphin!"],
    );
    HOT.push({
      x: -117,
      z: 99.4,
      r: 2,
      label: "Play guitar",
      props: ["guitar", "notes", "bench"],
      yaw: 0.1,
      pose: (P, t, a) => {
        addGuitar(P, t, a);
        addSit(P, a);
      },
    });
  };

  // ---------- running water: the falls, the stream to the sea and the foam, in one see-through mesh ----------
  const FALLS = (() => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uWave: U.uWave,
        uDay: U.uDay,
        uTime: U.uTime,
        fogColor: MAT_SIGN.uniforms.fogColor,
        fogNear: MAT_SIGN.uniforms.fogNear,
        fogFar: MAT_SIGN.uniforms.fogFar,
      },
      vertexShader: `attribute vec3 flow; varying vec3 vF; varying float vD; uniform float uTime; void main(){ vF = flow; vec3 q = position; if (flow.z < .5) q.x += sin(uTime * 5. + flow.x * 9. + flow.y * 1.3) * .04; vec4 p = viewMatrix * modelMatrix * vec4(q, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `
      uniform float uTime, fogNear, fogFar, uDay;
      uniform vec3 fogColor;
      uniform sampler2D uWave;
      varying vec3 vF;
      varying float vD;
      void main() {
        vec3 c;
        float alpha;
        if (vF.z < 1.5) {
          float drop = 1. - step(.5, vF.z);
          // Increasing velocity stretches the filaments towards the pool.
          float travel = mix(vF.y * .24, sqrt(max(.01, vF.y + .06)) * .48, drop);
          vec2 flow = vec2(vF.x * .68, travel - uTime * mix(.21, .83, drop));
          vec3 strands = texture2D(uWave, flow * vec2(1.8, .57)).rgb;
          vec2 eddy = texture2D(uWave, flow * .58 + vec2(.02 * uTime, -.06 * uTime)).rg;
          float edge = min(vF.x, 1. - vF.x);
          float gap = smoothstep(.03, .14, abs(vF.x - .23 + .078 * (eddy.r - .5)));
          float strandsAtEdge = .46 + .54 * gap;
          float fizz = smoothstep(.43, .83, strands.r * .5 + eddy.g * .46 + strands.b * .14);
          float air = clamp(.16 + drop * .35 + .46 * fizz + .34 * smoothstep(6., 8.6, vF.y) * drop, 0., 1.);
          c = mix(vec3(.14, .37, .39), vec3(.93, .98, 1.), air);
          alpha = smoothstep(.015, .13, edge + .16 * (eddy.r - .5)) * (.45 + .51 * air);
          alpha *= mix(1., strandsAtEdge, drop);
          alpha *= mix(.12, 1., smoothstep(2.5, 6.5, vD));
        } else {
          float d = length(vF.xy);
          vec3 spray = texture2D(uWave, vF.xy * .7 - uTime * .13).rgb;
          float curl = sin(d * 19. - uTime * 6. + spray.g * 3.);
          c = vec3(.9, .97, 1.);
          alpha = (1. - smoothstep(.14, 1., d)) * (.52 + .22 * curl + .26 * spray.r);
        }
        gl_FragColor = vec4(mix(c * uDay, fogColor, smoothstep(fogNear, fogFar, vD)), alpha);
      }`,
    });
    const m = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    m.renderOrder = 3;
    m.visible = false;
    return m;
  })();
  ON.setup.push(() => {
    const P = [],
      F = [],
      I = [],
      strip = (pts, w, side, kind) => {
        let v = 0;
        pts.forEach(([x, y, z], i) => {
          if (i) v += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1], z - pts[i - 1][2]);
          const f = P.length / 3;
          for (const s of [0, 1]) {
            P.push(x + side[0] * w * (s - 0.5), y, z + side[1] * w * (s - 0.5));
            F.push(s, v, kind);
          }
          if (i) I.push(f - 2, f - 1, f, f - 1, f + 1, f);
        });
      };
    const drop = (x, z, y0, y1, out) =>
      Array.from({ length: 11 }, (_, i) => {
        const u = i / 10;
        return [x - out * u, lerp(y0, y1, u * u), z];
      });
    strip(drop(-139.6, -26.8, 9.7, 0.95, 1.5), 2.7, [0, 1], 0);
    strip([[-135.2, 9.68, -26.8], [-137.4, 9.69, -26.8], [-139.65, 9.7, -26.8]], 1.7, [0, 1], 1);
    strip(drop(-135.3, -26.8, 12.1, 9.68, 0.75), 1.1, [0, 1], 0);
    strip(
      Array.from({ length: 14 }, (_, i) => {
        const u = i / 13,
          x = lerp(-145.2, -147.4, u) + Math.sin(u * 5) * 0.5,
          z = lerp(-29.6, -40, u);
        return [x, Math.max(groundH(x, z), groundH(x - 0.7, z), groundH(x + 0.7, z), H2SEA) + 0.06, z];
      }),
      1.5,
      [1, 0],
      1,
    );
    // Split the lip into separate falling streams, each with a different reach.
    for (const [z, w, reach] of [[-27.84, 0.46, 1.71], [-26.48, 0.87, 1.94], [-25.57, 0.25, 1.11]]) {
      strip(drop(-139.62, z, 9.7, 0.95, reach), w, [0, 1], 0);
    }
    const f = P.length / 3;
    for (const [x, z, s] of [[-141.3, -26.8, 2]])
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        P.push(x + i * s, 1, z + j * s);
        F.push(i, j, 2);
      }
    I.push(f, f + 2, f + 1, f, f + 3, f + 2);
    const g = FALLS.geometry;
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(P), 3));
    g.setAttribute("flow", new THREE.BufferAttribute(Float32Array.from(F), 3));
    g.setIndex(I);
    g.computeBoundingSphere();
    scene.add(FALLS);
  });

  // ---------- tall grass that leans away from Emma. Only the clumps close by exist ----------
  const MEADOW = { cells: new Map(), x: 1e9, z: 0, mesh: null, at: { value: new THREE.Vector3() } };
  const MAT_MEADOW = worldMaterial(function meadow(s) {
    s.uniforms.uEmma = MEADOW.at;
    s.vertexShader =
      "uniform vec3 uEmma;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        `{ vec3 ip = instanceMatrix[3].xyz; vec2 dd = ip.xz - uEmma.xz; float pw = (1. - smoothstep(.15, 1.25, length(dd))) * (1. - step(1.2, abs(uEmma.y - ip.y))) * smoothstep(0., .5, lit.a); transformed.xz += dd / (length(dd) + .05) * pw * .55; transformed.y *= 1. - .55 * pw; }\n#include <project_vertex>`,
      );
  });
  const tallAt = (x, z) =>
    x < -64 &&
    noise(x * 0.085 + 40, z * 0.085) > 0.2 &&
    landDist(x, z) > 5.5 &&
    pathDist(x, z)[0] > 0.7 &&
    !FLATS.some(f => f.paved !== undefined && (f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f)) < 0.6) &&
    !KEEP.some(
      k => k[2] < 13 && !(k[0] === -87 && k[2] === 9 && Math.hypot(x + 84, z - 38) < 7) && Math.hypot(x - k[0], z - k[1]) < k[2],
    );
  function growMeadow(p) {
    const gone = Math.hypot(p.x - MEADOW.x, p.z - MEADOW.z);
    if (gone < 2.4 && !MEADOW.more) return;
    let spare = gone > 12 && !MEADOW.more ? 1e4 : 40;
    MEADOW.more = false;
    MEADOW.x = p.x;
    MEADOW.z = p.z;
    const m = MEADOW.mesh,
      max = m.instanceMatrix.count;
    if (p.x > -46) {
      m.visible = false;
      return;
    }
    const R = LOW ? 14 : 20,
      S = 0.82,
      C = MEADOW.cells;
    if (C.size > 9000) C.clear();
    let n = 0;
    for (let i = Math.floor((p.x - R) / S); i <= (p.x + R) / S; i++)
      for (let j = Math.floor((p.z - R) / S); j <= (p.z + R) / S && n < max; j++) {
        const dx = i * S - p.x,
          dz = j * S - p.z;
        if (dx * dx + dz * dz > R * R) continue;
        const k = i * 4096 + j;
        let v = C.get(k);
        if (v === undefined) {
          if (spare-- <= 0) {
            MEADOW.more = true;
            continue;
          }
          const x = (i + hash2(i, j) * 0.9) * S,
            z = (j + hash2(j, i + 7) * 0.9) * S;
          C.set(k, (v = tallAt(x, z) ? [x, groundH(x, z) - 0.03, z, 0.75 + hash2(i + 3, j) * 0.6] : null));
        }
        if (!v) continue;
        mtx.makeScale(v[3], v[3], v[3]).setPosition(v[0], v[1], v[2]);
        m.setMatrixAt(n++, mtx);
      }
    m.count = n;
    m.visible = n > 0;
    m.instanceMatrix.needsUpdate = true;
  }

  // ---------- animals: each kind is one mesh drawn many times, only while some of them are near ----------
  const ZOO = [],
    MAT_ZOO = worldMaterial(function zoo(s) {
      s.fragmentShader = s.fragmentShader.replace("diffuseColor.rgb *= vC.rgb;", "diffuseColor.rgb *= vC.rgb * vColor;");
    });
  const animals = (list, shape, live, { reach = 32, tint = ["#ffffff"], shadow = false } = {}) =>
    ZOO.push({ list, shape, live, reach: LOW ? reach * 0.8 : reach, tint, shadow, mesh: null });
  const herd = (n, fn) =>
    Array.from({ length: n }, (_, i) => {
      const [x, z, r = 1] = fn(i),
        a = hash2(i * 17, n) * TAU;
      return {
        hx: x + Math.sin(a) * r,
        hz: z + Math.cos(a) * r,
        x: x + Math.sin(a) * r,
        y: 0,
        z: z + Math.cos(a) * r,
        ry: a,
        rx: 0,
        rz: 0,
        sx: 1,
        s: 1,
        p: hash2(i, n * 3) * 9,
        f: 0,
        i,
      };
    });
  const away = (o, p) => Math.atan2(o.x - p.x, o.z - p.z),
    hq = new THREE.Quaternion(),
    he = new THREE.Euler(0, 0, 0, "YXZ");

  animals(
    herd(
      LOW ? 14 : 22,
      i =>
        [[-84, 38, 5], [-138, 12, 6], [-153, 10, 6], [-104, 20, 9], [-144, -27, 5], [-98, -30, 5], [-120, 3, 7]][i % 7],
    ),
    b => {
      for (const s of [-1, 1]) {
        const f = b.n;
        b.room(6, 24);
        const W = [255, 255, 255];
        b.v(0, 0, 0.02, 60, 45, 40);
        b.v(s * 0.12, 0.05, 0.1, ...W);
        b.v(s * 0.13, 0.05, -0.03, ...W.map(v => v * 0.85));
        b.v(s * 0.08, 0.03, -0.11, ...W.map(v => v * 0.7));
        b.v(0, 0, -0.04, 60, 45, 40);
        for (const [q, r, u] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) {
          b.t(f + q, f + r, f + u);
          b.t(f + q, f + u, f + r);
        }
      }
      b.box(0.018, 0.018, 0.15, "#3a2a24", 0, 0, 0);
    },
    (o, dt, t, p, d) => {
      o.f += ((d < 2 ? 1 : 0) - o.f) * ease(2, dt);
      const a = t * 0.5 + o.p;
      o.x = o.hx + Math.sin(a) * 1.3 + Math.sin(a * 2.7) * 0.5;
      o.z = o.hz + Math.cos(a * 1.2) * 1.3;
      o.y = groundH(o.x, o.z) + 0.75 + Math.sin(a * 3.1) * 0.25 + o.f * 1.1;
      o.ry = a + 1.2;
      o.sx = 0.2 + Math.abs(Math.sin(t * 9 + o.p));
      o.s = 1.5;
    },
    { reach: 24, tint: ["#ffb02e", "#ff7a9c", "#6fc4ff", "#fff3b0"] },
  );
  // ---------- the birds on the ground: startled they climb, circle over their spot while someone stands there, and come down when it is free ----------
  let birdT = 0;
  const birdPose = (o, t, dt, ahead, flap) => {
    o.rx = -Math.atan2(o.vy, Math.max(ahead, 1)) * 0.7;
    o.rz = -Math.atan((ahead * o.turn) / 9.81); // it leans into the turn as far as its speed asks for
    o.flap += (flap - o.flap) * ease(5, dt);
    o.sx = lerp(1, 0.35 + Math.abs(Math.sin(t * 17 + o.p)), o.flap); // spread wings when it glides
  };
  function birdCircle(o, dt, t, home) {
    o.f += dt;
    const x = o.x - o.hx,
      z = o.z - o.hz,
      round = Math.atan2(x, z) + Math.PI / 2 + clamp((Math.hypot(x, z) - 11) / 5, -1, 1) * 1.2,
      turn = o.f < 1.6 ? 0.3 : clamp(turnTo(o.ry, round), -1.1, 1.1);
    o.turn += (turn - o.turn) * ease(4, dt);
    o.ry += o.turn * dt;
    o.v += (6 - o.v) * ease(2, dt);
    o.vy += (clamp(o.g + 7 + (o.i % 4) * 0.6 - o.y, -1.5, 3) - o.vy) * ease(4, dt);
    o.x += Math.sin(o.ry) * o.v * dt;
    o.y += o.vy * dt;
    o.z += Math.cos(o.ry) * o.v * dt;
    birdPose(o, t, dt, o.v, o.vy > 0.4 ? 1 : 0);
    if (o.f < 6 || home < 7) return;
    o.u = 0; // the way down starts with the place and the speed it has now
    o.ax = o.x;
    o.ay = o.y;
    o.az = o.z;
    o.T = Math.max(2, Math.hypot(x, z) / 4);
    o.bx = Math.sin(o.ry) * o.v * o.T;
    o.by = o.vy * o.T;
    o.bz = Math.cos(o.ry) * o.v * o.T;
  }
  function birdLand(o, dt, t) {
    o.u = Math.min(1, o.u + dt / o.T);
    const u = o.u,
      a = (1 - u) ** 2 * (1 + 2 * u), // what is left of the start, and of the speed it had there
      b = (1 - u) ** 2 * u,
      x = o.x,
      y = o.y,
      z = o.z;
    o.x = lerp(o.hx, o.ax, a) + o.bx * b;
    o.y = lerp(o.g, o.ay, a) + o.by * b;
    o.z = lerp(o.hz, o.az, a) + o.bz * b;
    if (dt > 0) {
      const vx = (o.x - x) / dt,
        vz = (o.z - z) / dt;
      o.v = Math.hypot(vx, vz);
      o.vy = (o.y - y) / dt;
      const turn = o.v > 0.5 ? turnTo(o.ry, Math.atan2(vx, vz)) * ease(12, dt) : 0;
      o.ry += turn;
      o.turn += (turn / dt - o.turn) * ease(6, dt);
    }
    birdPose(o, t, dt, o.v, u > 0.45 ? 1 : 0);
    if (u === 1) o.f = o.rz = 0;
  }
  animals(
    herd(
      LOW ? 16 : 24,
      i =>
        [[-109, 24, 3.4], [-88, 48, 3.6], [-151, -13.6, 2.4], [-112, 66, 0.9], [-97, -28, 2.6], [-146, 4, 2.4]][i % 6],
    ),
    b => {
      b.blob(0.07, 0.065, 0.13, "#ffffff", 0, 0.1, 0, { rough: 0.05 });
      b.blob(0.05, 0.05, 0.055, "#ffffff", 0, 0.19, 0.1, { rough: 0.05 });
      b.box(0.02, 0.02, 0.05, "#f0a030", 0, 0.175, 0.16);
      b.box(0.09, 0.015, 0.1, "#dddddd", 0, 0.1, -0.16);
      for (const s of [-1, 1]) {
        const f = b.n;
        b.room(3, 6);
        b.v(s * 0.05, 0.13, 0.06, 235, 235, 235);
        b.v(s * 0.05, 0.13, -0.07, 235, 235, 235);
        b.v(s * 0.27, 0.16, -0.05, 200, 200, 205);
        b.t(f, f + 1, f + 2);
        b.t(f, f + 2, f + 1);
      }
    },
    (o, dt, t, p, d) => {
      if (!o.f) {
        o.x = o.hx;
        o.z = o.hz;
        o.y = floorAt(o.x, o.z, 9);
        o.sx = 0.42;
        o.rx = Math.sin(t * 2 + o.p * 3) > 0.3 ? 0.7 + Math.sin(t * 14 + o.p) * 0.25 : 0;
        if (d < 4.4 && (speed > 1.6 || flying) && Math.abs(p.y - o.y) < 4) {
          Object.assign(o, { f: 0.01, u: null, g: o.y, v: 3, vy: 2, turn: 0, flap: 1 });
          o.ry = away(o, p) + (hash2(o.i, 5) - 0.5) * 1.4;
          if (!birdT) {
            birdT = 0.5;
            FX.puff(o.x, o.y + 0.2, o.z, { n: 3, color: "#ffffff" });
          }
        }
        return;
      }
      const home = Math.hypot(o.hx - p.x, o.hz - p.z),
        scare = home < 4.4 && (speed > 1.6 || flying);
      if (o.u !== null && scare && o.y > o.g + 1.5) {
        o.u = null; // someone runs over the spot: up again from where it is
        o.f = 2;
      }
      if (o.u === null) birdCircle(o, dt, t, home);
      else birdLand(o, dt, t);
    },
    { reach: 40, tint: ["#fffdf4", "#8a96a8", "#fffdf4", "#c9b08a", "#6f7f9c"] },
  );
  animals(
    herd(
      LOW ? 8 : 12,
      i =>
        [[-90, 50.4, 6], [-83, 48, 4], [-117, 98, 4], [-196, 22, 4], [-150, -68, 4]][[0, 0, 1, 1, 0, 2, 3, 4][i % 8]],
    ),
    b => {
      b.blob(0.13, 0.07, 0.09, "#ffffff", 0, 0.09, 0, { rough: 0.08 });
      for (const s of [-1, 1]) {
        b.blob(0.05, 0.04, 0.06, "#ffffff", s * 0.16, 0.13, 0.09, { rough: 0.1 });
        b.beam([s * 0.04, 0.12, 0.06], [s * 0.045, 0.2, 0.08], 0.01, "#ffffff");
        b.blob(0.018, 0.018, 0.018, "#1e140e", s * 0.045, 0.21, 0.08, { rough: 0 });
        for (let i = 0; i < 3; i++) b.beam([s * 0.1, 0.08, -0.05 + i * 0.045], [s * 0.22, 0, -0.08 + i * 0.07], 0.012, "#e0dcd0");
      }
    },
    (o, dt, t, p, d) => {
      const run = d < 3.4,
        a = away(o, p),
        side = o.i % 2 ? 1 : -1,
        v = run ? 2.6 : Math.sin(t * 0.6 + o.p) > 0.75 ? 0.5 : 0;
      if (v) {
        const m = run ? a + side * 0.7 : o.ry + (side * Math.PI) / 2,
          x = o.x + Math.sin(m) * v * dt,
          z = o.z + Math.cos(m) * v * dt,
          L = landDist(x, z);
        if (L > -0.5 && L < 9 && Math.hypot(x - o.hx, z - o.hz) < 7) {
          o.x = x;
          o.z = z;
        } else o.ry += dt * 5;
        if (run) o.ry += turnTo(o.ry, m - (side * Math.PI) / 2) * ease(8, dt);
      }
      o.y = groundH(o.x, o.z) + (v ? Math.abs(Math.sin(t * 22 + o.p)) * 0.03 : 0);
      o.s = 1.25;
    },
    { reach: 26, tint: ["#f0603f", "#ff8a4f", "#d8432f"] },
  );
  {
    const PADS2 = [
      [-133.6, 9.4], [-135.6, 10.6], [-137.8, 9.4], [-139.8, 8.3], [-133, 14.6], [-137, 17.4], [-140.8, -22.6], [-147.8, -24.6],
      [-143.4, -29.4],
    ];
    animals(
      herd(LOW ? 5 : 7, i => [...PADS2[[0, 2, 4, 5, 6, 8, 3][i]], 0]),
      b => {
        b.blob(0.12, 0.09, 0.13, "#5fbf4a", 0, 0.09, 0, { rough: 0.06 });
        for (const s of [-1, 1]) {
          b.blob(0.05, 0.045, 0.08, "#4a9f3a", s * 0.12, 0.05, -0.05, { rough: 0.1 });
          b.blob(0.035, 0.04, 0.035, "#7fd860", s * 0.06, 0.19, 0.06, { rough: 0 });
          b.blob(0.018, 0.02, 0.012, "#1e140e", s * 0.064, 0.195, 0.09, { rough: 0 });
        }
        b.box(0.12, 0.03, 0.05, "#e8f0b0", 0, 0.05, 0.11);
      },
      (o, dt, t, p, d) => {
        if (o.to) {
          o.f += dt * 1.7;
          const u = Math.min(1, o.f);
          o.x = lerp(o.hx, o.to[0], u);
          o.z = lerp(o.hz, o.to[1], u);
          o.y = lerp(o.gy, o.ty, u) + Math.sin(u * Math.PI) * 1;
          o.rx = -0.5 * Math.cos(u * Math.PI);
          if (u === 1) {
            [o.hx, o.hz] = o.to;
            o.to = null;
            o.f = 2 + hash2(o.i, t | 0) * 6;
            o.rx = 0;
            FX.splash(o.x, o.ty, o.z, 0.15);
          }
          return;
        }
        o.y = Math.max(floorAt(o.hx, o.hz, 1.5), 0.98);
        o.s = 1.2;
        o.sx = 1 + 0.08 * Math.sin(t * 5 + o.p);
        o.f -= dt;
        if (o.f < 0 || (d < 2 && (speed > 1 || flying))) {
          const near = PADS2.filter(q => {
              const e = Math.hypot(q[0] - o.hx, q[1] - o.hz);
              return e > 0.5 && e < 8;
            }),
            to = near[Math.floor(Math.random() * near.length)];
          if (!to) return;
          o.to = to;
          o.f = 0;
          o.gy = o.y;
          o.ty = Math.max(floorAt(to[0], to[1], 1.5), 0.98);
          o.ry = Math.atan2(to[0] - o.hx, to[1] - o.hz);
        }
      },
      { reach: 26 },
    );
  }
  const leapAt = (o, t, every, long) => {
    const c = Math.floor((t + o.p * 3) / every),
      u = (t + o.p * 3 - c * every) / long;
    if (c !== o.c) {
      o.c = c;
      o.ry = hash2(c, o.i) * TAU;
    }
    return u < 1 ? u : -1;
  };
  animals(
    herd(
      LOW ? 6 : 9,
      i =>
        [[-138.6, 13.6, 1.4], [-116, 82, 5], [-90, 60, 5], [-144.8, -26, 1.2], [-184, 12, 5], [-122, 72, 5]][i % 6],
    ),
    b => {
      b.blob(0.075, 0.11, 0.2, "#ffffff", 0, 0, 0, { rough: 0.06 });
      b.box(0.02, 0.2, 0.1, "#ffffff", 0, -0.1, -0.23, { tz: 1.4 });
      b.box(0.02, 0.08, 0.1, "#ffffff", 0, 0.08, 0, { tz: 0.4 });
      for (const s of [-1, 1]) b.blob(0.012, 0.018, 0.018, "#1e140e", s * 0.066, 0.03, 0.13, { rough: 0 });
    },
    (o, dt, t) => {
      const u = leapAt(o, t, 5 + (o.i % 3), 0.95),
        w = o.hz < 30 && o.hx > -160 ? 0.95 : H2SEA;
      if (u < 0) {
        if (o.in) {
          o.in = false;
          FX.splash(o.x, w, o.z, 0.3);
        }
        o.s = 0;
        return;
      }
      if (!o.in) {
        o.in = true;
        FX.splash(o.hx, w, o.hz, 0.25);
      }
      o.s = 1.4;
      o.x = o.hx + Math.sin(o.ry) * u * 1.5;
      o.z = o.hz + Math.cos(o.ry) * u * 1.5;
      o.y = w - 0.15 + Math.sin(u * Math.PI) * 1.15;
      o.rx = -1.1 * Math.cos(u * Math.PI);
    },
    { reach: 34, tint: ["#ff9a4a", "#8fd8e8", "#ffd23f", "#c9d4e0"] },
  );
  animals(
    [[-94, 84, 9], [-91, 86, 9], [-140, 92, 11], [-178, -22, 9], [-176, -25, 9], [-36, 92, 8]].map(([x, z, r], i) => ({ hx: x, hz: z, r, x, y: -3, z, ry: 0, rx: 0, sx: 1, s: 1.25, p: i * 0.55, f: 0, i })),
    b => {
      b.blob(0.32, 0.34, 0.95, "#6f93b0", 0, 0, 0, { rough: 0.03 });
      b.blob(0.25, 0.24, 0.75, "#d8e6ee", 0, -0.12, 0.1, { rough: 0.03 });
      b.box(0.16, 0.14, 0.42, "#6f93b0", 0, -0.09, 0.95, { tx: 0.7, tz: 0.8 });
      b.box(0.07, 0.42, 0.4, "#557a98", 0, 0.24, -0.1, { tz: 0.25 });
      b.box(0.8, 0.06, 0.3, "#557a98", 0, -0.03, -1.02, { tx: 0.8 });
      for (const s of [-1, 1]) {
        b.box(0.42, 0.05, 0.22, "#557a98", s * 0.42, -0.16, 0.25, { ry: s * 0.5 });
        b.blob(0.03, 0.035, 0.03, "#1a2530", s * 0.27, 0.05, 0.7, { rough: 0 });
      }
    },
    (o, dt, t) => {
      const a = t * 0.32 + o.p,
        q = t * 1.55 + o.p * 1.3,
        y = Math.sin(q);
      o.x = o.hx + Math.cos(a) * o.r;
      o.z = o.hz + Math.sin(a) * o.r;
      o.ry = -a;
      o.y = H2SEA - 0.75 + y * 1.45;
      o.rx = -Math.cos(q) * 0.75;
      const out = o.y > H2SEA;
      if (out !== o.out) {
        o.out = out;
        FX.splash(o.x, H2SEA, o.z, 0.6);
      }
    },
    { reach: 75 },
  );
  animals(
    [[-85.4, 29.6], [-83, 37.6], [-90.4, 27.4], [-86.6, 37.4], [-124, -24], [-120, -27]].map(([x, z], i) => ({
      hx: x,
      hz: z,
      x,
      y: 0,
      z,
      ry: i * 1.3,
      rx: 0,
      sx: 1,
      s: i % 3 === 1 ? 0.82 : 1,
      p: i * 2.1,
      f: 0,
      i,
    })),
    b => {
      const W = "#fffaf0",
        K = "#5a4034";
      b.blob(0.36, 0.33, 0.62, W, 0, 0.72, 0, { rough: 0.06 });
      b.blob(0.24, 0.2, 0.24, K, 0.16, 0.84, 0.12, { rough: 0.1 });
      b.blob(0.22, 0.22, 0.26, K, -0.17, 0.74, -0.3, { rough: 0.1 });
      b.blob(0.18, 0.19, 0.24, W, 0, 0.86, 0.72, { rough: 0.05 });
      b.blob(0.14, 0.11, 0.11, "#f0b0a4", 0, 0.78, 0.92, { rough: 0.04 });
      for (const s of [-1, 1]) {
        b.box(0.16, 0.05, 0.1, K, s * 0.22, 0.93, 0.64);
        b.cyl(0.03, 0.01, 0.12, 5, "#e8dcc0", s * 0.1, 1.02, 0.66);
        b.blob(0.025, 0.03, 0.02, "#1e140e", s * 0.12, 0.92, 0.9, { rough: 0 });
        for (const z of [-0.36, 0.34]) b.box(0.14, 0.48, 0.14, W, s * 0.2, 0, z);
      }
      b.beam([0, 0.85, -0.6], [0, 0.4, -0.72], 0.025, W);
      b.blob(0.05, 0.07, 0.05, K, 0, 0.36, -0.72);
      b.blob(0.06, 0.07, 0.05, "#ffd23f", 0, 0.68, 0.72, { rough: 0 });
    },
    (o, dt, t, p, d) => {
      const run = d < 3 && speed > 5;
      if (run && o.f <= 0) {
        o.f = 1.4;
        o.go = away(o, p);
      }
      o.f -= dt;
      const v = o.f > 0 ? 2.6 : Math.sin(t * 0.23 + o.p) > 0.55 ? 0.4 : 0;
      if (o.f <= 0 && Math.hypot(o.x - o.hx, o.z - o.hz) > 3) o.go = Math.atan2(o.hx - o.x, o.hz - o.z);
      if (v) {
        o.ry += turnTo(o.ry, o.go ?? o.ry) * ease(3, dt);
        tmp.set(o.x + Math.sin(o.ry) * v * dt, 0, o.z + Math.cos(o.ry) * v * dt);
        pushOut(tmp, groundH(o.x, o.z), 0.6);
        o.x = tmp.x;
        o.z = tmp.z;
      }
      o.y = groundH(o.x, o.z) + (o.f > 0 ? Math.abs(Math.sin(t * 11)) * 0.1 : 0);
      o.sx = 1 + 0.02 * Math.sin(t * 2 + o.p);
      const h = p.y - o.y,
        R = 0.72 * o.s;
      if (d < R + 0.1 && !riding && !DRIVE.now) {
        if (flying && vy < 0 && h > 0.5 && h < 1.35) {
          vy = 7;
          o.f = 0.5;
          FX.text(o.x, o.y + 1.6, o.z, "Moo!", "#fffdf4");
          SFX.boing();
          COMBO.add("Cow bounce", 50);
        } else if (h < 0.8 && d > 0.01) {
          p.x = o.x + ((p.x - o.x) / d) * R;
          p.z = o.z + ((p.z - o.z) / d) * R;
        }
      }
    },
    { reach: 42, shadow: true },
  );
  animals(
    herd(
      LOW ? 8 : 11,
      i =>
        [[-120, 32.4, 2.2], [-93, 27, 2.2], [-104, 31, 1.8]][i % 3],
    ),
    b => {
      b.blob(0.13, 0.13, 0.17, "#ffffff", 0, 0.2, 0, { rough: 0.08 });
      b.blob(0.075, 0.09, 0.075, "#ffffff", 0, 0.36, 0.12, { rough: 0.05 });
      b.box(0.03, 0.07, 0.08, "#e0403a", 0, 0.43, 0.12);
      b.box(0.03, 0.025, 0.06, "#f0a030", 0, 0.34, 0.2);
      b.box(0.06, 0.16, 0.06, "#ffffff", 0, 0.24, -0.18, { tz: 1.6 });
      for (const s of [-1, 1]) {
        b.box(0.025, 0.1, 0.03, "#f0a030", s * 0.06, 0, 0);
        b.blob(0.014, 0.016, 0.012, "#1e140e", s * 0.06, 0.38, 0.165, { rough: 0 });
      }
    },
    (o, dt, t, p, d) => {
      if (d < 2.6 && speed > 1.5) {
        o.f = 1.1;
        o.go = away(o, p) + (hash2(o.i, 3) - 0.5);
      }
      o.f -= dt;
      const run = o.f > 0,
        back = !run && Math.hypot(o.x - o.hx, o.z - o.hz) > 2.4;
      if (back) o.go = Math.atan2(o.hx - o.x, o.hz - o.z);
      const v = run ? 4 : back ? 1 : 0;
      if (v) {
        o.ry += turnTo(o.ry, o.go) * ease(12, dt);
        tmp.set(o.x + Math.sin(o.ry) * v * dt, 0, o.z + Math.cos(o.ry) * v * dt);
        pushOut(tmp, groundH(o.x, o.z), 0.2);
        o.x = tmp.x;
        o.z = tmp.z;
      }
      o.y = groundH(o.x, o.z) + (run ? Math.abs(Math.sin(t * 13 + o.p)) * 0.28 : 0);
      o.rx = v ? 0 : Math.max(0, Math.sin(t * 1.7 + o.p)) * (0.5 + 0.2 * Math.sin(t * 13));
      o.sx = run ? 1.3 + Math.sin(t * 30) * 0.3 : 1;
    },
    { reach: 28, tint: ["#fffdf4", "#c9824a", "#fffdf4", "#8a5a3a"] },
  );
  animals(
    Array.from({ length: 15 }, (_, i) => ({
      c: [[-125.4, 5.6, 32], [-98.4, 5.2, 34.8], [-112.6, 5.4, 39.4]][i % 3],
      x: -112,
      y: 0,
      z: 34,
      ry: i,
      rx: 0,
      sx: 1,
      s: 0,
      p: Math.floor(i / 3) / 5,
      f: 0,
      i,
    })),
    b => {
      for (const [x, y, r] of [[0, 0, 0.34], [0.3, 0.08, 0.24], [-0.26, 0.1, 0.22]])
        b.blob(r, r * 0.8, r, "#ffe9d6", x, y, x * 0.4, { rough: 0.06, glow: 120 });
    },
    (o, dt, t) => {
      const u = (t * 0.13 + o.p) % 1;
      [o.x, o.y, o.z] = o.c;
      o.x += u * 0.5 + u * u * 3.4;
      o.y += u * 3.6;
      o.s = (0.3 + 1.1 * u) * Math.min(1, u * 8) * (1 - u ** 3);
      o.ry = o.i + u * 1.5;
    },
    { reach: 38 },
  );

  ON.setup.push(() => {
    for (const Z of ZOO) {
      const m = (Z.mesh = new THREE.InstancedMesh(geoOf(Z.shape), MAT_ZOO, Z.list.length)),
        c = new THREE.Color();
      Z.list.forEach((o, i) => {
        const q = lin(Z.tint[i % Z.tint.length]);
        m.setColorAt(i, c.setRGB(q[0], q[1], q[2]));
      });
      m.frustumCulled = false;
      m.visible = false;
      m.castShadow = Z.shadow;
      scene.add(m);
    }
    const g = geoOf(b => {
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          r = 0.06 + (i % 3) * 0.11,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          h = 0.42 + ((i * 37) % 5) * 0.08,
          l = 0.12,
          f = b.n,
          c = Math.cos(a + 1.5) * 0.035,
          s = Math.sin(a + 1.5) * 0.035;
        b.room(3, 6);
        b.v(x - c, 0, z - s, 84, 128, 50);
        b.v(x + c, 0, z + s, 84, 128, 50);
        b.v(x + Math.cos(a) * l, h, z + Math.sin(a) * l, ...(i % 3 ? [184, 206, 88] : [232, 204, 110]), 0, 150);
        b.t(f, f + 1, f + 2);
        b.t(f, f + 2, f + 1);
      }
    });
    MEADOW.mesh = new THREE.InstancedMesh(g, MAT_MEADOW, LOW ? 260 : 520);
    MEADOW.mesh.count = 0;
    MEADOW.mesh.frustumCulled = false;
    scene.add(MEADOW.mesh);
    // things that turn or fly on their own: the wind pump, weather vane, kites, sailing boats
    mover(
      () =>
        once("vanes", b => {
          b.cyl(0.16, 0.16, 0.2, 8, "#fffdf4", 0, 0, 0);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU,
              f = b.n;
            b.room(4, 12);
            const q = (r, w, z) =>
              b.v(
                Math.cos(a) * r - Math.sin(a) * w,
                Math.sin(a) * r + Math.cos(a) * w,
                z,
                ...rgbOf(i % 2 ? "#fffdf4" : "#e8503f"),
              );
            q(0.3, -0.06, 0.1);
            q(0.3, 0.06, 0.1);
            q(1.6, 0.34, 0.02);
            q(1.6, -0.26, 0.16);
            for (const [r, s, u] of [[0, 1, 2], [0, 2, 3]]) {
              b.t(f + r, f + s, f + u);
              b.t(f + r, f + u, f + s);
            }
          }
        }),
      -79.4,
      24,
      60,
      (m, dt, t) => {
        m.position.set(-79.4, groundH(-79.4, 24) + 6.1, 24.5);
        m.rotation.z = -t * 1.5;
      },
    );
    mover(
      () =>
        once("vane", b => {
          b.cyl(0.03, 0.02, 0.7, 5, "#3a3d46", 0, -0.4, 0);
          b.beam([0, 0.2, -0.4], [0, 0.2, 0.4], 0.02, "#3a3d46");
          b.cyl(0.08, 0.001, 0.16, 4, "#e8c25a", 0, 0.16, 0.42);
          b.blob(0.05, 0.12, 0.16, "#e8c25a", 0, 0.42, 0, { rough: 0.05 });
          b.box(0.04, 0.2, 0.12, "#e8c25a", 0, 0.42, -0.2, { tz: 1.7 });
          b.blob(0.04, 0.07, 0.06, "#e8503f", 0, 0.56, 0.12);
        }),
      -90,
      1,
      34,
      (m, dt, t) => {
        m.position.set(-90 + Math.sin(0.35) * 3.1, groundH(-90, 1) + 8.15, 1 + Math.cos(0.35) * 3.1);
        m.rotation.y = Math.sin(t * 0.4) * 1.2 + Math.sin(t * 1.7) * 0.25;
      },
    );
    for (const [x, z, c, d] of [[-84.4, 38, "#e8503f", "#ffd23f"], [-115.4, 96.6, "#3a7bd5", "#fffdf4"]])
      mover(
        () =>
          once("kite" + c, b => {
            b.room(8, 24);
            const A = rgbOf(c),
              B = rgbOf(d),
              f = b.n;
            b.v(0, 0.9, 0, ...A);
            b.v(0.6, 0.2, 0, ...B);
            b.v(0, -0.8, 0, ...A);
            b.v(-0.6, 0.2, 0, ...B);
            for (const [r, s, u] of [[0, 2, 1], [0, 3, 2]]) {
              b.t(f + r, f + s, f + u);
              b.t(f + r, f + u, f + s);
            }
            for (let i = 0; i < 5; i++) {
              b.beam([Math.sin(i) * 0.1, -0.8 - i * 0.3, 0], [Math.sin(i + 1) * 0.1, -1.1 - i * 0.3, 0], 0.012, d);
              b.box(0.2, 0.06, 0.02, i % 2 ? c : d, Math.sin(i + 1) * 0.1, -1.12 - i * 0.3, 0);
            }
            b.beam([0, 0, 0], [0, -7, -5.4], 0.008, "#fffdf4");
          }),
        x,
        z,
        45,
        (m, dt, t) => {
          m.castShadow = false;
          const a = Math.sin(t * 0.5 + x) * 0.22;
          m.position.set(x + Math.sin(a) * 5.4 + 0.3, groundH(x, z) + 7.9 + Math.sin(t * 1.3) * 0.12, z + Math.cos(a) * 5.4);
          m.rotation.set(0, a, Math.sin(t * 0.9) * 0.12);
        },
      );
    for (const [x, z, r, v] of [[-150, 84, 16, 0.07], [-190, -30, 13, -0.09]])
      mover(
        () => once("sail", b => b.model(model("sailboat"), 0, 0, 0)),
        x,
        z,
        60,
        (m, dt, t) => {
          m.castShadow = false;
          const a = t * v;
          const X = x + Math.cos(a) * r,
            Z = z + Math.sin(a) * r;
          m.position.set(X, seaAt(X, Z) - DRAUGHT.sailboat, Z);
          m.rotation.set(Math.sin(t * 0.9) * 0.05, -a + (v > 0 ? Math.PI / 2 : -Math.PI / 2), 0.04 + Math.sin(t * 0.7) * 0.04);
        },
      );
  });
  let wadeT = 0,
    wet2 = false;
  ON.step.push((dt, t) => {
    const p = RIG.position;
    FALLS.visible = Math.hypot(p.x + 140, p.z + 27) < RF * 0.8;
    MEADOW.at.value.copy(p);
    growMeadow(p);
    birdT = Math.max(0, birdT - dt);
    const e = cam.matrixWorld.elements,
      fl = Math.hypot(e[8], e[10]),
      fx = -e[8] / fl,
      fz = -e[10] / fl; // kinds that are all behind the camera are not drawn
    for (const Z of ZOO) {
      let any = false,
        seen = false;
      const m = Z.mesh;
      for (let i = 0; i < Z.list.length; i++) {
        const o = Z.list[i],
          d = Math.hypot(o.x - p.x, o.z - p.z),
          near = d < Z.reach;
        if (near) {
          Z.live(o, dt, t, p, d);
          any = true;
          if (!seen && o.s) {
            const X = o.x - e[12],
              Y = o.z - e[14];
            seen = fl < 0.6 || d < 3 || X * fx + Y * fz > 0.55 * Math.hypot(X, Y);
          }
        } else if (!o.seen) continue;
        o.seen = near;
        const s = near ? o.s : 0;
        m.setMatrixAt(i, mtx.compose(tmp.set(o.x, o.y, o.z), hq.setFromEuler(he.set(o.rx, o.ry, o.rz || 0)), siz.set(o.sx * s, s, s)));
      }
      m.visible = seen;
      if (any) m.instanceMatrix.needsUpdate = true;
    }
    // wading in the pond and the pool
    const wet = p.y < 0.92 && (Math.hypot(p.x + 138, p.z - 12) < 5.6 || Math.hypot(p.x - POOL[0], p.z - POOL[1]) < 4.6);
    if (wet && !wet2) {
      FX.splash(p.x, 0.97, p.z, 0.8);
      SFX.splash();
    }
    wet2 = wet;
    wadeT -= dt;
    if (wet && speed > 1 && wadeT < 0) {
      wadeT = 0.28;
      FX.splash(p.x, 0.97, p.z, 0.25);
    }
  });
}

// ---------- the festa in the village: bare poles and an empty stage that light up in 24 steps ----------
// Everything that lights up is one mesh and one mesh of glows. Each corner knows its step; the graphics card hides what is not lit yet.
{
  const Y = 1.5,
    STAGE = { x: -117.4, z: 11.2, ry: 0.22, top: Y + 0.62 },
    FLOOR = [-113, 19.4, 3.1],
    ARCH = [-113, 14.6],
    STANDS = [[-122, 19.4, 1.35], [-118.4, 28, 2.1]];
  const COLS = ["#f03a4c", "#ffb01f", "#1fb87c", "#ff7420", "#3f94f0", "#f0589f"],
    onStage = (u, v) => {
      const [a, b] = turn(u, v, STAGE.ry);
      return [STAGE.x + a, STAGE.z + b];
    };
  FLATS.push({ x: STAGE.x, z: STAGE.z, r: 3.4, y: Y, soft: 2.5, keep: true });
  const GUESTS = [],
    shine = { value: 0 },
    show = { want: 0, party: false };
  FESTA.night = 0;
  FESTA.stage = [STAGE.x, STAGE.z, STAGE.ry];
  FESTA.floor = FLOOR;
  FESTA.spots = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU + 0.3,
      x = FLOOR[0] + Math.sin(a) * 2.1,
      z = FLOOR[1] + Math.cos(a) * 2.1;
    return [x, z, Math.atan2(STAGE.x - x, STAGE.z - z)];
  }); // free places for friends, looking at the stage
  FESTA.set = (n, all) => {
    FESTA.lit = n;
    FESTA.all = all;
    show.want = n ? Math.max(1, Math.floor((n / all) * 24 + 0.001)) : 0;
  };
  FESTA.party = on => {
    show.party = on;
  };

  BUILDERS.festa = () => {
    const [sx, sz, ry] = FESTA.stage,
      WOOD = ["#a8743f", "#b98450", "#9c6a38"];
    // what is there from the start: an empty stage, an arch and two bare stands
    W3D.plat(sx, sz, 5.6, 3.2, ry, STAGE.top);
    W3D.block(sx, sz, 5.6, 3.2, ry, Y - 0.5, STAGE.top, false);
    {
      const [a, b] = onStage(0, 1.95);
      W3D.plat(a, b, 1.8, 0.7, ry, Y + 0.31);
    }
    put(
      sx,
      sz,
      ry,
      M => {
        for (let i = 0; i < 8; i++) M.box(0.68, 0.1, 3.2, WOOD[i % 3], -2.45 + i * 0.7, 0.52, 0);
        M.box(5.5, 0.52, 3.1, "#7a5230");
        M.box(1.8, 0.31, 0.7, "#9c6a38", 0, 0, 1.95);
        M.box(1.84, 0.055, 0.74, "#e5b773", 0, 0.255, 1.95);
        for (const side of [-1, 1]) {
          // Cross-braced front and rope bindings on the stage frame.
          for (const y of [0.08, 0.44]) M.box(1.85, 0.07, 0.065, WOOD[1], side * 1.82, y, 1.56);
          for (const j of [-1, 1]) {
            M.beam([side, 0.28 - j * 0.15, 1.61 + 0.009 * j], [side * 2.66, 0.28 + j * 0.15, 1.61 + 0.009 * j], 0.036, "#d7a466");
            const x = side * 2.6,
              z = j * 1.4,
              top = j < 0 ? 4.4 : 4;
            M.cyl(0.09, 0.07, top - 0.5, 6, "#8a5f36", x, 0.5, z);
            M.beam([x, top - 0.7, z], [side * 1.9, top, z], 0.046, "#7a5230");
            for (const h of [0.1, 0.19]) M.cyl(0.09, 0.09, 0.065, 6, "#edc37e", x, top - h, z);
          }
        }
        M.beam([-2.6, 4, 1.4], [2.6, 4, 1.4], 0.06, "#8a5f36");
        M.beam([-2.6, 4.4, -1.4], [2.6, 4.4, -1.4], 0.06, "#8a5f36");
      },
      M => M.box(5.5, 0.6, 3.1, "#a8743f", 0, 0, 0),
      Y,
    );
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const [a, b] = onStage(i * 2.6, j * 1.4);
        W3D.round(a, b, 0.1, 3.4, STAGE.top);
      }
    for (const s of [-1, 1]) W3D.round(ARCH[0] + s * 2.5, ARCH[1], 0.16, 5);
    put(
      ...ARCH,
      0,
      M => {
        for (const s of [-1, 1]) {
          M.cyl(0.15, 0.1, 5.9, 7, "#8a5f36", s * 2.5, 0, 0);
          M.cyl(0.34, 0.3, 0.3, 7, "#cfc4a8", s * 2.5, 0, 0);
          M.beam([s * 2.5, 4.9, 0], [s * 1.5, 5.8, 0], 0.06, "#7a5230");
        }
        M.beam([-2.9, 5.8, 0], [2.9, 5.8, 0], 0.09, "#8a5f36");
      },
      M => {
        for (const s of [-1, 1]) M.box(0.24, 5.9, 0.24, "#8a5f36", s * 2.5, 0, 0);
        M.box(5.8, 0.18, 0.18, "#8a5f36", 0, 5.7, 0);
      },
      Y,
    );
    STANDS.forEach(([x, z, a], index) => {
      W3D.block(x, z, 2.2, 0.9, a, 0, Y + 2.4, false);
      put(
        x,
        z,
        a,
        M => {
          const paint = index ? "#ba406c" : "#cc6628";
          M.box(2.2, 0.85, 0.9, "#7a5230");
          M.box(2.34, 0.08, 1, "#d7a466", 0, 0.85, 0);
          for (let j = 0; j < 4; j++) {
            const y = 0.065 + j * 0.19;
            M.pane(2.1, 0.174, WOOD[j % 3], 0, y, 0.457);
            for (const side of [-1, 1]) M.pane(0.84, 0.174, WOOD[j % 3], side * 1.107, y, 0, { ry: (side * Math.PI) / 2 });
          }
          for (const i of [-1, 1]) {
            for (const j of [-1, 1]) M.box(0.07, 2.35, 0.07, "#7a5230", i * 1.05, 0, j * 0.42);
            M.beam([i * 1.05, 1.81, 0.42], [i * 0.7, 2.16, 0.42], 0.032, "#7a5230");
          }
          // Paint matches the canopy the player earns later.
          for (const y of [0.04, 0.78]) M.box(2.24, 0.07, 0.946, paint, 0, y, 0);
          M.box(2.18, 0.065, 0.08, "#8e5e35", 0, 2.12, 0.42);
          for (const x of [-0.9, 0, 0.9]) M.pane(0.065, 0.65, "#d8a460", x, 0.12, 0.466);
        },
        null,
        Y,
      );
    });
    // musicians on the stage and guests round the dance floor. They are ordinary walkers that stay at home until their light is on
    [[-1.7, -0.5, 14], [0, 0.3, 15], [1.7, -0.4, 20]].forEach(([u, v, step], i) => {
      const [x, z] = onStage(u, v),
        w = { still: [x, z, ry], y: STAGE.top, dance: "play", step, beat: i * 0.7, nap: 9 };
      WALKERS.push(w);
      GUESTS.push(w);
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        w = {
          still: [FLOOR[0] + Math.sin(a) * 3.9, FLOOR[1] + Math.cos(a) * 3.3, a + Math.PI],
          dance: "dance",
          step: 99,
          beat: i * 0.37,
          nap: 9,
          spin: i % 3 === 0,
        };
      WALKERS.push(w);
      GUESTS.push(w);
    }
  };

  ON.setup.push(() => {
    const b = new Builder(),
      steps = [],
      glows = [],
      G = groundH,
      part = (step, fn) => {
        const n = b.n,
          h = b.halos.length;
        b.at(0, 0, 0, 0);
        fn(b);
        for (let i = n; i < b.n; i++) steps.push(step);
        for (let i = h; i < b.halos.length; i++) glows.push(step);
      },
      glow = 130;
    const lantern = (M, x, y, z, c, s = 1) => {
      M.blob(0.17 * s, 0.2 * s, 0.17 * s, c, x, y, z, { glow, rough: 0.02, sway: 30 });
      M.cyl(0.08 * s, 0.08 * s, 0.05 * s, 6, "#3a2418", x, y + 0.17 * s, z);
      M.cyl(0.08 * s, 0.08 * s, 0.05 * s, 6, "#3a2418", x, y - 0.22 * s, z);
    };
    const lights = (step, a, c, n, sag = 0.45, s = 1) =>
      part(step, M => {
        M.wire(a, c, sag, "#3a2418", 0.014, 10);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            x = lerp(a[0], c[0], u),
            y = lerp(a[1], c[1], u) - sag * 4 * u * (1 - u) - 0.26,
            z = lerp(a[2], c[2], u),
            k = COLS[(i + step) % 6];
          lantern(M, x, y, z, k, s);
          M.halo(x, y, z, 0.75 * s, k, 0.5);
          if (i % 2) M.halo(x, Y + 0.07, z, 2.3, k, 0.2, true);
        }
      });
    const P = [[-119, 4.95, 18], [-105, 4.95, 18], [-103, 4.95, 28], [-121, 4.95, 28]],
      set = onStage;
    lights(1, P[0], P[1], 10);
    lights(2, P[3], P[0], 8);
    lights(5, P[1], P[2], 8);
    lights(7, P[2], P[3], 11);
    lights(10, P[0], P[2], 12);
    lights(13, P[1], P[3], 12);
    // the dance floor
    part(3, M => {
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++)
          if (Math.hypot(i, j) < 3.7)
            M.box(
              0.84,
              0.05,
              0.84,
              ["#c23a48", "#d08a1c", "#1c8a62", "#c8601c", "#2f6fb8", "#b03f78"][(((i * 2 + j) % 6) + 6) % 6],
              FLOOR[0] + i * 0.9,
              Y - 0.01,
              FLOOR[1] + j * 0.9,
              { glow: (i + j) & 1 ? 110 : 0, shade: 1 },
            );
      M.halo(FLOOR[0], Y + 0.08, FLOOR[1], 6, "#ffb060", 0.3, true);
    });
    // the stage, piece by piece: roof and back cloth, curtains, speakers, spots, a star on top
    const at = (M, y = STAGE.top) => M.at(STAGE.x, y, STAGE.z, STAGE.ry);
    part(4, M => {
      at(M);
      for (let i = 0; i < 8; i++) M.pane(0.7, 3.6, i % 2 ? "#c93a74" : "#e8587f", -2.45 + i * 0.7, 0, -1.42);
      M.roof(6.2, 0.9, 3.8, "#f2b13a", 0, 3.6, 0, { ridge: 0.8, under: "#a8602a" });
      M.box(5.4, 0.3, 0.08, "#fff3d6", 0, 3.3, 1.44, { glow: 110 });
      M.halo(0, 1.4, -0.6, 5, "#ff9a6a", 0.3);
    });
    part(8, M => {
      at(M);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          M.box(0.3, 3.4, 0.16, i % 2 ? "#a8285a" : "#d0406f", s * (2.45 - i * 0.28), 0, 1.3 - i * 0.05);
      for (let i = 0; i < 9; i++)
        M.box(0.6, 0.42, 0.1, i % 2 ? "#fff3d6" : "#c93a74", -2.4 + i * 0.6, 3.05, 1.5, { tx: 1, shade: 1 });
    });
    part(9, M => {
      for (const u of [-3.3, 3.3]) {
        const [x, z] = set(u, 1.9);
        M.cyl(0.07, 0.09, 1.5, 6, "#5a3a26", x, Y, z);
        M.cyl(0.16, 0.26, 0.24, 7, "#3a2a24", x, Y + 1.45, z);
        M.blob(0.17, 0.3, 0.17, "#ff9a2f", x, Y + 1.86, z, { glow, rough: 0.25, sway: 110 });
        M.blob(0.09, 0.18, 0.09, "#ffe28a", x, Y + 1.8, z, { glow, rough: 0.2, sway: 90 });
        M.halo(x, Y + 1.9, z, 1.8, "#ff8a3a", 0.7);
        M.halo(x, Y + 0.07, z, 3, "#ff8a3a", 0.35, true);
      }
    });
    part(11, M => {
      at(M);
      for (const s of [-1, 1]) {
        M.box(0.75, 1.3, 0.6, "#2c2c38", s * 2.3, 0, 0.9);
        for (const [y, r] of [[0.36, 0.25], [0.95, 0.17]])
          M.blob(r, r, 0.06, "#5a5f70", s * 2.3, y, 1.2, { rough: 0 });
        M.box(0.6, 0.04, 0.02, "#4fe3ff", s * 2.3, 1.22, 1.21, { glow });
      }
      M.cyl(0.02, 0.02, 1.05, 5, "#3a3d46", 0, 0, 0.95);
      M.blob(0.07, 0.08, 0.07, "#c9ccd2", 0, 1.1, 0.95, { rough: 0 });
    });
    part(12, M => {
      at(M);
      for (let i = 0; i < 6; i++) {
        const u = -2 + i * 0.8,
          c = COLS[i];
        M.cyl(0.1, 0.15, 0.26, 6, "#2c2c38", u, 3.02, 1.1);
        M.blob(0.11, 0.07, 0.11, c, u, 3, 1.1, { glow, rough: 0 });
        M.halo(u, 2.95, 1.15, 1, c, 0.7);
        M.halo(u, 0.06, 0.2, 1.8, c, 0.4, true);
      }
    });
    // food: corn and popcorn, then sweets
    STANDS.forEach(([x, z, a], i) =>
      part(i ? 17 : 6, M => {
        M.at(x, Y, z, a);
        awning(M, 2.4, 1.3, 2.7, -0.55, i ? "#e8588f" : "#f2a33a", "#fff6e0");
        if (i) {
          M.blob(0.34, 0.3, 0.34, "#ff9ac8", 0, 3.1, 0, { rough: 0.1 });
          M.cyl(0.02, 0.12, 0.5, 6, "#fff3d6", 0, 2.6, 0);
          for (let q = 0; q < 6; q++) {
            M.box(0.26, 0.12, 0.26, COLS[q], -0.8 + q * 0.32, 0.94, 0, { shade: 1 });
            M.blob(0.08, 0.07, 0.08, "#fff3d6", -0.8 + q * 0.32, 1.09, 0, { rough: 0.1 });
          }
        } else {
          M.blob(0.15, 0.42, 0.15, "#ffd23f", 0, 3.15, 0, { rough: 0.12 });
          for (const s of [-1, 1]) M.blob(0.07, 0.36, 0.12, "#5fae4a", s * 0.16, 3, 0, { rough: 0.1 });
          for (let q = 0; q < 5; q++) {
            M.box(0.24, 0.3, 0.24, q % 2 ? "#e0403a" : "#fff3d6", -0.75 + q * 0.37, 0.94, 0, { tx: 1.2, tz: 1.2 });
            M.blob(0.15, 0.09, 0.15, "#fff0c0", -0.75 + q * 0.37, 1.27, 0, { rough: 0.4 });
          }
        }
        for (const s of [-1, 1]) {
          lantern(M, s * 1.05, 2, 0.75, COLS[i * 2 + 1]);
          M.halo(s * 1.05, 2, 0.75, 1, COLS[i * 2 + 1], 0.5);
        }
        M.halo(0, 0.08, 1, 2.6, "#ffc070", 0.35, true);
      }),
    );
    // the big lantern over the path: the fourteenth light, when the festa can begin
    part(14, M => {
      const [x, z] = ARCH,
        y = Y + 4.15;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + ((i + 0.5) / 6) * Math.PI,
          r = Math.cos(a) * 1.25,
          q = Math.cos(-Math.PI / 2 + (i / 6) * Math.PI) * 1.25,
          e = Math.cos(-Math.PI / 2 + ((i + 1) / 6) * Math.PI) * 1.25;
        M.cyl(Math.max(0.4, q), Math.max(0.4, e), 0.42, 12, i % 2 ? "#ff6a4a" : "#ff8a4f", x, y - 1.26 + i * 0.42, z, {
          glow,
          cap: false,
        });
        M.cyl(Math.max(0.42, r) + 0.1, Math.max(0.42, r) + 0.1, 0.035, 12, "#ffd98a", x, y - 1.06 + i * 0.42, z, { glow });
      }
      M.cyl(0.46, 0.46, 0.16, 10, "#3a2418", x, y + 1.24, z);
      M.cyl(0.46, 0.46, 0.16, 10, "#3a2418", x, y - 1.4, z);
      M.beam([x, y + 1.4, z], [x, Y + 5.8, z], 0.03, "#3a2418");
      M.cyl(0.02, 0.1, 0.4, 6, "#ffd23f", x, y - 1.8, z, { glow });
      M.halo(x, y, z, 5, "#ff8a4a", 0.6);
      M.halo(x, Y + 0.07, z, 6, "#ff9a5a", 0.45, true);
    });
    // what the musicians play
    part(14, M => {
      at(M);
      M.cyl(0.34, 0.34, 0.4, 10, "#e0403a", -1.7, 0.2, 0.15);
      M.cyl(0.35, 0.35, 0.03, 10, "#fff6e4", -1.7, 0.6, 0.15);
      for (const s of [-1, 1]) {
        M.cyl(0.17, 0.17, 0.22, 8, "#3a7bd5", -1.7 + s * 0.46, 0.5, 0.05);
        M.cyl(0.18, 0.18, 0.03, 8, "#fff6e4", -1.7 + s * 0.46, 0.72, 0.05);
        M.beam([-1.7 + s * 0.46, 0, 0.05], [-1.7 + s * 0.46, 0.5, 0.05], 0.02, "#c9ccd2");
      }
      M.cyl(0.26, 0.26, 0.02, 10, "#ffd23f", -2.35, 1, -0.3);
      M.beam([-2.35, 0, -0.3], [-2.35, 1, -0.3], 0.015, "#c9ccd2");
    });
    part(15, M => {
      at(M);
      M.box(0.9, 0.1, 0.28, "#2c2c38", 0, 0.72, 0.68);
      M.box(0.84, 0.03, 0.2, "#fff6e4", 0, 0.82, 0.7, { glow: 110 });
      for (const s of [-1, 1]) M.beam([s * 0.34, 0, 0.5], [-s * 0.34, 0.72, 0.8], 0.02, "#c9ccd2");
    });
    part(20, M => {
      at(M);
      for (const [u, c, h] of [[1.5, "#2fa866", 0.72], [1.86, "#f2a33a", 0.64]]) {
        M.cyl(0.13, 0.17, h, 8, c, u, 0, 0.1);
        M.cyl(0.175, 0.175, 0.03, 8, "#fff6e4", u, h, 0.1);
      }
    });
    // lanterns on the ground along the paths north, to the pond and to the race
    const row = (step, pts) =>
      part(step, M =>
        pts.forEach(([x, z], i) => {
          const y = G(x, z),
            c = COLS[(i + step) % 6];
          M.cyl(0.16, 0.2, 0.36, 6, c, x, y, z, { glow });
          M.cyl(0.2, 0.06, 0.1, 6, "#3a2418", x, y + 0.36, z);
          M.halo(x, y + 0.25, z, 1, c, 0.5);
          M.halo(x, y + 0.08, z, 1.9, c, 0.35, true);
        }),
      );
    row(16, [[-114.6, 12], [-111.4, 11], [-114.6, 8], [-111.4, 7], [-114.4, 4.4], [-111.2, 3.4]]);
    row(19, [[-118.6, 20.4], [-120.8, 17.4], [-123.4, 14], [-125.6, 11.2], [-128.6, 7.8], [-131.6, 5.4]]);
    row(23, [[-105, 24.2], [-102, 19.2], [-99.4, 23], [-95.4, 17.2], [-91.6, 18.6], [-88.6, 13]]);
    // lights wound round the trees at the edge of the yard
    part(18, M => {
      for (const [x, z, h] of [[-126, 20, 3.4], [-104, 12, 3.4], [-122, 8, 1.7], [-94, 27, 1.7], [-129, 26, 1.7]])
        for (let i = 0; i < 16; i++) {
          const a = i * 1.1,
            y = G(x, z) + 0.3 + (i / 16) * h;
          M.blob(0.07, 0.07, 0.07, COLS[i % 6], x + Math.cos(a) * 0.36, y, z + Math.sin(a) * 0.36, { glow, rough: 0 });
          if (i % 4 === 1) M.halo(x, y, z, 1.4, COLS[i % 6], 0.45);
        }
    });
    // paper lights that rise into the sky; the fraction of the step says when each one leaves
    for (let i = 0; i < 16; i++)
      part(21 + (i + 1) / 18, M => {
        const a = i * 2.4,
          r = 4 + ((i * 37) % 9),
          x = -112 + Math.cos(a) * r,
          z = 20 + Math.sin(a) * r;
        M.cyl(0.2, 0.28, 0.46, 6, "#ffb45a", x, Y, z, { glow });
        M.halo(x, Y + 0.2, z, 1.4, "#ff9a4a", 0.6);
      });
    part(22, M => {
      at(M);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        M.beam([0, 4.95, 0], [Math.sin(a) * 0.8, 4.95 + Math.cos(a) * 0.8, 0], 0.13, "#ffe06a", { glow });
      }
      M.blob(0.4, 0.4, 0.2, "#ffe06a", 0, 4.95, 0, { glow, rough: 0 });
      M.halo(0, 4.95, 0, 3, "#ffd84a", 0.7);
    });
    part(24, M => {
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          x = ARCH[0] + Math.cos(a) * 2.3,
          y = Y + 4.15 + Math.sin(a) * 2.1;
        if (y < Y + 2.5) continue;
        M.blob(0.11, 0.11, 0.11, COLS[i % 6], x, y, ARCH[1], { glow, rough: 0 });
        M.halo(x, y, ARCH[1], 0.8, COLS[i % 6], 0.6);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++)
          M.blob(
            0.08,
            0.08,
            0.08,
            COLS[i % 6],
            ARCH[0] + s * 2.5 + Math.cos(i * 1.3) * 0.17,
            Y + 0.5 + i * 0.58,
            ARCH[1] + Math.sin(i * 1.3) * 0.17,
            { glow, rough: 0 },
          );
    });

    const HIDE = "float fOn = clamp(uLit - floor(on) + 1., 0., 1.), fUp = fract(on);",
      lit = (g, list, per) =>
        g.setAttribute(
          "on",
          new THREE.BufferAttribute(
            Float32Array.from({ length: list.length * per }, (_, i) => list[Math.floor(i / per)]),
            1,
          ),
        );
    const g = b.geometry(),
      h = haloShape(b.halos);
    lit(g, steps, 1);
    lit(h, glows, 4);
    g.boundingSphere.radius += 12;
    h.boundingSphere.radius += 20;
    const mat = worldMaterial(function festa(s) {
      s.uniforms.uLit = shine;
      s.vertexShader =
        "attribute float on; uniform float uLit;\n" +
        s.vertexShader.replace(
          "vL = lit.rgb;",
          `vL = lit.rgb; ${HIDE} float rise = fract(uTime * .045 + fUp * 7.3); if (fOn <= 0.) transformed = vec3(0., -60., 0.); else if (fUp > 0.) transformed += vec3(sin(uTime * .4 + fUp * 40.) * .8 * rise, rise * 24., cos(uTime * .3 + fUp * 20.) * .8 * rise); else { transformed.y += (1. - fOn) * (1. - fOn) * 2.5; vC.a = vC.a > .5 ? mix(.1, .51, step(.4, fract(fOn * 3.) + step(1., fOn))) : vC.a; }`,
        );
      s.fragmentShader = s.fragmentShader.replace("vC.a > .45 ? .55", "vC.a > .45 ? mix(.34, 1.05, uNight)");
    });
    const glowMat = MAT_HALO.clone();
    glowMat.uniforms = { ...MAT_HALO.uniforms, uLit: shine };
    glowMat.vertexShader = MAT_HALO.vertexShader
      .replace("void main(){", "attribute float on; uniform float uLit, uTime; varying float vF; void main(){")
      .replace(
        "vec3 q = position;",
        `vec3 q = position; ${HIDE} vF = fOn; if (fUp > 0.) { float rise = fract(uTime * .045 + fUp * 7.3); q += vec3(sin(uTime * .4 + fUp * 40.) * .8 * rise, rise * 24., cos(uTime * .3 + fUp * 20.) * .8 * rise); vF *= 1. - rise; }`,
      );
    glowMat.fragmentShader = MAT_HALO.fragmentShader .replace("void main(){", "varying float vF; void main(){")
      .replace("* uNight *", "* vF * (.35 + .75 * uNight) *");
    const body = new THREE.Mesh(g, mat),
      halos = new THREE.Mesh(h, glowMat);
    halos.renderOrder = 5;
    for (const m of [body, halos]) {
      m.matrixAutoUpdate = false;
      m.visible = false;
      scene.add(m);
    }
    ON.step.push((dt, t) => {
      const p = RIG.position,
        d = Math.hypot(p.x + 113, p.z - 19),
        goal = show.party ? 24 : show.want,
        near = d < RF && shine.value > 0;
      if (shine.value !== goal)
        shine.value = d > 60 ? goal : goal < shine.value ? goal : Math.min(goal, shine.value + dt * (show.party ? 5 : 0.9)); // one light after the other when Emma is there to see it
      FESTA.night += ((show.party ? 1 : 0) - FESTA.night) * ease(0.5, dt);
      if (FESTA.night < 0.002) FESTA.night = 0;
      body.visible = halos.visible = near;
      for (const w of GUESTS) if (w.dance === "dance" ? !show.party : shine.value < w.step) w.nap = 2;
      if (d > 45) return;
      const walk = people.inst.iWalk,
        m = people.mesh.instanceMatrix.array;
      for (let n = 0; n < people.mesh.count; n++) {
        const w = people.who[n];
        if (!w || !w.dance) continue;
        const b = (t * 2 + w.beat) * Math.PI,
          hop = calm ? 0 : Math.abs(Math.sin(b)),
          k = n * 16;
        m[k + 13] += hop * (w.spin ? 0.16 : 0.07);
        walk.setXYZ(n, b, w.dance === "play" ? 0.5 : 0.55, w.dance === "dance" && Math.sin(t * 0.8 + w.beat * 3) > 0.1 ? 1 : 0);
        if (w.dance === "dance" && !calm) {
          const r = Math.sin(b * 0.5) * 0.5 + (w.spin ? t * 1.6 : 0),
            c = Math.cos(w.still[2] + r) * w.s,
            s = Math.sin(w.still[2] + r) * w.s;
          m[k] = c;
          m[k + 2] = -s;
          m[k + 8] = s;
          m[k + 10] = c;
        }
      }
    });
  });
}
