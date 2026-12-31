// Things to push, knock over, kick and throw, with simple physics. Loaded after emma/effects.js.
// Every toy sleeps at its home spot until something touches it. Only toys near Emma exist; all of them are one mesh, moved
// by a small picture that holds each toy's place and turn. TOYS.add() places one; the list of set-ups is in BUILDERS.toys.
"use strict";
{
  const G = 13,
    STEP_T = 1 / 60,
    NEAR = 35,
    FAR = 60,
    MOST = 160,
    SKIN = 0.02,
    PASSES = 9,
    CROWD = 60; // gravity (a little snappier than real), fixed step, reach (and for groups), most toys at once, contact skin, solver passes, and from how many moving toys it takes fewer
  const WOOD = ["#c98f4e", "#b87d40", "#d6a05c"],
    POP = ["#ff5f6d", "#ffc93c", "#3fb6e8", "#5dcf7a", "#c96fd8", "#ff9a3f"];

  // ---------- drawing: helpers on top of the world's mesh builder ----------
  const quad = (b, p, col, glow = 0) => {
    b.room(4, 6);
    const c = rgbOf(col),
      f = b.n;
    for (const q of p) b.v(q[0], q[1], q[2], c[0], c[1], c[2], glow);
    b.t(f, f + 1, f + 2);
    b.t(f, f + 2, f + 3);
  };
  function lathe(b, seg, rows, { caps = true } = {}) {
    // rows of [radius, height, colour] from the foot up; the same ring twice makes a hard colour edge
    b.room(seg * rows.length + 2, seg * rows.length * 6 + seg * 6);
    const f = b.n;
    for (const [r, y, col] of rows) {
      const c = rgbOf(col);
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU;
        b.v(Math.cos(a) * r, y, Math.sin(a) * r, c[0], c[1], c[2]);
      }
    }
    for (let k = 1; k < rows.length; k++) {
      if (rows[k][0] === rows[k - 1][0] && rows[k][1] === rows[k - 1][1]) continue;
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg,
          a = f + (k - 1) * seg,
          d = f + k * seg;
        b.t(a + i, d + i, a + j);
        b.t(a + j, d + i, d + j);
      }
    }
    if (caps)
      for (const [k, up] of [[0, 0], [rows.length - 1, 1]]) {
        const [, y, col] = rows[k],
          c = rgbOf(col),
          m = b.v(0, y, 0, c[0], c[1], c[2]),
          a = f + k * seg;
        for (let i = 0; i < seg; i++) {
          const j = (i + 1) % seg;
          if (up) b.t(m, a + j, a + i);
          else b.t(m, a + i, a + j);
        }
      }
  }
  function globe(b, rx, ry, seg, rings, col, { glow = 0, half = false } = {}) {
    // a ball in slices; col(slice, ring) picks each patch
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < rings; j++) {
        const P = (s, t) => {
          const a = (s / seg) * TAU,
            e = (t / rings) * Math.PI * (half ? 0.5 : 1),
            r = Math.sin(e);
          return [Math.cos(a) * r * rx, Math.cos(e) * ry, Math.sin(a) * r * rx];
        };
        quad(b, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], col(i, j), glow);
      }
    if (half) {
      b.room(seg + 1, seg * 3);
      const m = b.n,
        c = rgbOf("#ff5468"),
        e = rgbOf("#e9f5c9");
      b.v(0, 0, 0, ...c);
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU;
        b.v(Math.cos(a) * rx, 0, Math.sin(a) * rx, ...e);
      }
      for (let i = 0; i < seg; i++) b.t(m, m + 1 + i, m + 1 + ((i + 1) % seg));
    }
  }
  function drawBox(b, w, h, d, edge, face, brace) {
    // a box with a frame: lighter edges, darker boards, one brace across
    b.box(w, h, d, edge, 0, -h / 2, 0, { shade: 0.88 });
    const m = 0.055,
      o = 0.004;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2,
        W = k % 2 ? d : w,
        D = (k % 2 ? w : d) / 2 + o,
        c = Math.cos(a),
        s = Math.sin(a);
      const P = (u, y, e = 0) => [c * u + s * (D + e), y, -s * u + c * (D + e)],
        U = W / 2 - m,
        V = h / 2 - m;
      const board = (x, y, w, h, e, col) => quad(b, [P(x, y, e), P(x + w, y, e), P(x + w, y + h, e), P(x, y + h, e)], col);
      board(-U, -V, 2 * U, 2 * V, 0, face);
      for (const x of [-U / 3, U / 3]) board(x - 0.006, -V, 0.012, 2 * V, 0.003, "#603d25");
      if (brace) quad(b, [P(-U, -V, 0.007), P(-U + 0.07, -V, 0.007), P(U, V, 0.007), P(U - 0.07, V, 0.007)], edge);
      else board(-0.082, V - 0.058, 0.164, 0.036, 0.006, "#51351f");
      if (!LOW) for (const side of [-1, 1]) board(side * (U + 0.026) - 0.011, V + 0.017, 0.022, 0.022, 0, "#52443b");
    }
    if (brace) for (const s of [-1, 1]) b.floor(0.012, d - 2 * m, "#603d25", (s * w) / 7, h / 2 + 0.008, 0);
    for (const s of [1, -1]) {
      const U = w / 2 - m,
        V = d / 2 - m,
        y = s * (h / 2 + o);
      quad(b, [[-U, y, V * s], [U, y, V * s], [U, y, -V * s], [-U, y, -V * s]], face);
    }
  }
  const crateOf = (b, i) => drawBox(b, 0.56, 0.56, 0.56, WOOD[i % 3], ["#8f5d2c", "#7f5026", "#9c6833"][i % 3], true);

  // ---------- the kinds of toy ----------
  // box: [width, height, depth]; ball: radius; tube: [radius at the foot, at the top, height]. m weight, e bounce, mu grip, low how far the weight sits below the middle,
  // lift how much of it floats, tough the hit it survives, stand: Emma can stand on it, take: he can carry it, snd its sound
  const KINDS = {
    crate: {
      box: [0.56, 0.56, 0.56],
      m: 1,
      e: 0.12,
      mu: 0.45,
      lift: 1.6,
      tough: 6.4,
      bits: ["plank", 5],
      stand: true,
      snd: "wood",
      draw: crateOf,
    },
    yuzucrate: {
      box: [0.6, 0.42, 0.46],
      m: 1,
      e: 0.1,
      mu: 0.55,
      lift: 1.5,
      tough: 3.6,
      bits: ["yuzu", 8, "plank", 3],
      stand: true,
      snd: "wood",
      draw: (b, i) => {
        drawBox(b, 0.6, 0.42, 0.46, WOOD[i % 3], "#8f5d2c", false);
        for (let k = 0; k < 8; k++)
          b.blob(
            0.082,
            0.078,
            0.082,
            k % 3 ? "#ffb52e" : "#ffc94f",
            -0.2 + (k % 4) * 0.134,
            0.21 + (k > 3 ? 0.02 : 0),
            k > 3 ? 0.1 : -0.1,
            { rough: 0.03 },
          );
      },
    },
    box: {
      box: [0.62, 0.5, 0.5],
      m: 0.35,
      e: 0.1,
      mu: 0.5,
      lift: 2.4,
      stand: true,
      snd: "card",
      draw: (b, i) => {
        const c = ["#d3a56c", "#c4955c", "#ddb37e"][i % 3];
        b.box(0.62, 0.5, 0.5, c, 0, -0.25, 0, { shade: 0.86 });
        for (const s of [1, -1])
          quad(
            b,
            [
              [-0.31, s * 0.254, 0.045 * s], [0.31, s * 0.254, 0.045 * s], [0.31, s * 0.254, -0.045 * s],
              [-0.31, s * 0.254, -0.045 * s],
            ],
            "#f0dcae",
          );
        for (const s of [1, -1]) {
          quad(
            b,
            [
              [s * 0.314, 0.1, 0.045 * s], [s * 0.314, 0.1, -0.045 * s], [s * 0.314, 0.25, -0.045 * s],
              [s * 0.314, 0.25, 0.045 * s],
            ],
            "#f0dcae",
          );
          quad(
            b,
            [[-0.2 * s, -0.16, s * 0.254], [0.02 * s, -0.16, s * 0.254], [0.02 * s, 0, s * 0.254], [-0.2 * s, 0, s * 0.254]],
            ["#c93a74", "#2f74c0", "#1f8f5a", "#e0603f"][i % 4],
          );
        }
      },
    },
    domino: {
      box: [0.52, 1, 0.16],
      m: 0.8,
      e: 0.05,
      mu: 0.5,
      lift: 1.5,
      snd: "wood",
      draw: (b, i) => {
        const c = POP[i % 6],
          ivory = "#fffdf4";
        b.box(0.52, 1, 0.16, c, 0, -0.5, 0, { shade: 0.9 });
        for (const s of [1, -1]) {
          const P = (x, y) => [x * s, y, s * 0.084];
          const dot = (x, y) => quad(b, [P(x - 0.045, y), P(x, y - 0.045), P(x + 0.045, y), P(x, y + 0.045)], ivory);
          b.pane(0.42, 0.018, ivory, 0, -0.009, s * 0.084, { ry: s > 0 ? 0 : Math.PI });
          for (const h of [-1, 1]) {
            // Consecutive pieces share the same number at the join.
            const n = ((i + (h < 0 ? 1 : 0)) % 6) + 1,
              y = h * 0.246;
            if (n % 2) dot(0, y);
            for (const d of [-1, 1]) {
              if (n >= 2) dot(0.122 * d, y + 0.122 * d);
              if (n >= 4) dot(0.122 * d, y - 0.122 * d);
              if (n === 6) dot(0.122 * d, y);
            }
          }
        }
      },
    },
    plank: {
      box: [0.52, 0.05, 0.13],
      m: 0.2,
      e: 0.2,
      mu: 0.5,
      lift: 2.2,
      snd: "wood",
      small: true,
      draw: (b, i) => b.box(0.52, 0.05, 0.13, WOOD[i % 3], 0, -0.025, 0),
    },
    barrel: {
      tube: [0.25, 0.25, 0.76],
      m: 1.3,
      e: 0.15,
      mu: 0.5,
      lift: 1.6,
      stand: true,
      snd: "wood",
      draw: b => {
        const W = "#a8683a",
          D = "#7a4726",
          H = "#3f4754";
        lathe(b, 10, [
          [0.2, -0.38, D], [0.215, -0.31, D], [0.215, -0.31, H], [0.24, -0.21, H], [0.24, -0.21, W], [0.265, 0, W],
          [0.24, 0.21, W], [0.24, 0.21, H], [0.215, 0.31, H], [0.215, 0.31, D], [0.2, 0.38, "#c08a55"],
        ]);
      },
    },
    confetti: {
      tube: [0.25, 0.25, 0.76],
      m: 0.9,
      e: 0.15,
      mu: 0.5,
      lift: 1.6,
      tough: 1.6,
      snd: "wood",
      mark: true,
      draw: b => {
        const A = "#ff4f86",
          B = "#ffd23f",
          W = "#fffdf4";
        lathe(b, 10, [
          [0.22, -0.38, A], [0.24, -0.2, A], [0.24, -0.2, B], [0.262, -0.06, B], [0.262, -0.06, W], [0.262, 0.06, W],
          [0.262, 0.06, B], [0.24, 0.2, B], [0.24, 0.2, A], [0.22, 0.36, A], [0.22, 0.36, W], [0.12, 0.38, W],
        ]);
        b.cyl(0.025, 0.02, 0.12, 5, "#5a3f28", 0, 0.38, 0);
        b.blob(0.05, 0.06, 0.05, "#ffb02e", 0, 0.53, 0, { glow: ALWAYS, rough: 0.1 });
      },
    },
    cone: {
      tube: [0.19, 0.05, 0.56],
      m: 0.3,
      e: 0.25,
      mu: 0.6,
      low: 0.1,
      lift: 2,
      take: true,
      snd: "soft",
      draw: b => {
        const O = "#ff7a2f",
          W = "#fff6e6";
        b.box(0.4, 0.05, 0.4, "#e0602a", 0, -0.18, 0);
        lathe(b, 8, [[0.15, -0.13, O], [0.115, 0.02, O], [0.115, 0.02, W], [0.085, 0.15, W], [0.085, 0.15, O], [0.035, 0.38, O]]);
      },
    },
    pin: {
      tube: [0.08, 0.06, 0.62],
      m: 0.35,
      e: 0.3,
      mu: 0.45,
      low: 0.05,
      lift: 2,
      take: true,
      mark: true,
      snd: "pin",
      draw: b => {
        const W = "#fffdf4",
          R = "#e0403a";
        lathe(b, 8, [
          [0.06, -0.26, W], [0.11, -0.1, W], [0.1, 0.04, W], [0.055, 0.15, W], [0.055, 0.15, R], [0.05, 0.19, R],
          [0.05, 0.19, W], [0.07, 0.27, W], [0.055, 0.34, W], [0.02, 0.36, W],
        ]);
      },
    },
    can: {
      tube: [0.105, 0.105, 0.28],
      m: 0.15,
      e: 0.25,
      mu: 0.5,
      lift: 2.4,
      take: true,
      mark: true,
      snd: "can",
      draw: (b, i) => {
        const S = "#d9dee4",
          c = POP[i % 6];
        lathe(b, 9, [
          [0.09, -0.14, S], [0.105, -0.12, S], [0.105, -0.12, c], [0.105, -0.03, c], [0.105, -0.03, "#fffdf4"],
          [0.105, 0.04, "#fffdf4"], [0.105, 0.04, c], [0.105, 0.115, c], [0.105, 0.115, S], [0.085, 0.14, S],
        ]);
      },
    },
    tyre: {
      tube: [0.36, 0.36, 0.22],
      m: 0.9,
      e: 0.45,
      mu: 0.7,
      lift: 1.4,
      stand: true,
      snd: "soft",
      draw: b => {
        const T = "#2b2d38",
          S = "#3d404e";
        lathe(
          b,
          12,
          [[0.2, -0.08, S], [0.3, -0.11, S], [0.36, -0.07, T], [0.36, 0.07, T], [0.3, 0.11, S], [0.2, 0.08, S], [0.2, -0.08, S]],
          { caps: false },
        );
        lathe(
          b,
          12,
          [[0.305, -0.113, "#f4efe0"], [0.27, -0.106, "#f4efe0"]],
          { caps: false },
        );
        lathe(
          b,
          12,
          [[0.27, 0.106, "#f4efe0"], [0.305, 0.113, "#f4efe0"]],
          { caps: false },
        );
      },
    },
    ball: {
      ball: 0.16,
      m: 0.25,
      e: 0.62,
      mu: 0.5,
      lift: 3,
      take: true,
      snd: "ball",
      draw: b => {
        globe(b, 0.16, 0.16, 8, 6, (i, j) =>
          j === 0 || j === 5 || (j === 2 && i % 4 === 0) || (j === 3 && i % 4 === 2) ? "#26303f" : "#ffffff",
        );
      },
    },
    bowl: {
      ball: 0.19,
      m: 2.4,
      e: 0.08,
      mu: 0.25,
      lift: 0.5,
      take: true,
      roll: true,
      snd: "wood",
      draw: (b, i) => {
        const c = ["#2f4fc0", "#c93a74", "#1f8f5a"][i % 3],
          d = ["#4767dd", "#e0568c", "#33ab70"][i % 3];
        globe(b, 0.19, 0.19, 9, 6, (k, j) => ((k + j) % 3 ? c : d));
        for (const [x, z] of [[-0.03, -0.02], [0.03, -0.02], [0, 0.04]])
          b.blob(0.017, 0.012, 0.017, "#101522", x, 0.183, z, { rough: 0 });
      },
    },
    beach: {
      ball: 0.42,
      m: 0.07,
      e: 0.72,
      mu: 0.4,
      drag: 0.55,
      lift: 5,
      take: true,
      snd: "ball",
      draw: b =>
        globe(b, 0.42, 0.42, 12, 7, (i, j) =>
          j === 0 || j === 6 ? "#fffdf4" : ["#ff5f6d", "#fffdf4", "#3fb6e8", "#fffdf4", "#ffc93c", "#fffdf4"][(i >> 1) % 6],
        ),
    },
    giant: {
      ball: 1.15,
      m: 3.2,
      e: 0.6,
      mu: 0.5,
      drag: 0.12,
      lift: 5,
      snd: "ball",
      draw: b =>
        globe(b, 1.15, 1.15, 14, 9, (i, j) =>
          j === 0 || j === 8 ? "#ffc93c" : j % 4 === 0 ? "#fffdf4" : (i >> 1) % 2 ? "#ff5f6d" : "#fffdf4",
        ),
    },
    melon: {
      ball: 0.23,
      m: 0.7,
      e: 0.2,
      mu: 0.5,
      lift: 1.3,
      tough: 5.2,
      bits: ["slice", 2],
      take: true,
      snd: "soft",
      draw: b => {
        globe(b, 0.23, 0.22, 12, 6, (i, j) => (i % 2 ? "#2f7a38" : j % 2 ? "#5dab4c" : "#6cba55"));
        b.box(0.03, 0.06, 0.03, "#7a5a30", 0, 0.2, 0);
      },
    },
    slice: {
      ball: 0.16,
      m: 0.3,
      e: 0.15,
      mu: 0.6,
      low: 0.05,
      lift: 1.4,
      take: true,
      small: true,
      snd: "soft",
      draw: b => {
        const n = b.n;
        globe(b, 0.23, 0.21, 10, 3, i => (i % 2 ? "#2f7a38" : "#62b04f"), { half: true });
        for (let k = 0; k < 7; k++)
          b.blob(
            0.012,
            0.008,
            0.02,
            "#2a1a14",
            Math.cos(k * 2.4) * (0.05 + k * 0.015),
            -0.004,
            Math.sin(k * 2.4) * (0.05 + k * 0.015),
            { rough: 0 },
          );
        for (let k = n; k < b.n; k++) {
          b.pos[k * 3 + 1] = 0.06 - b.pos[k * 3 + 1];
          b.pos[k * 3 + 2] *= -1;
        }
      },
    },
    yuzu: {
      ball: 0.095,
      m: 0.1,
      e: 0.45,
      mu: 0.5,
      lift: 2,
      take: true,
      small: true,
      snd: "soft",
      draw: b => {
        b.blob(0.098, 0.09, 0.098, "#ffb52e", 0, 0, 0, { rough: 0.04, glow: 60 });
        b.box(0.012, 0.04, 0.012, "#5a3f28", 0, 0.08, 0);
        b.box(0.08, 0.012, 0.045, "#5c9a48", 0.035, 0.1, 0, { ry: 0.4 });
      },
    },
    lantern: {
      ball: 0.27,
      m: 0.12,
      e: 0.5,
      mu: 0.4,
      drag: 0.9,
      lift: 4,
      take: true,
      snd: "card",
      draw: (b, i) => {
        const c = ["#ff6a4a", "#ffb84f", "#ff7fa6"][i % 3],
          d = ["#ff8a62", "#ffcb70", "#ff9cba"][i % 3];
        globe(b, 0.27, 0.25, 10, 7, (k, j) => (j % 2 ? c : d), { glow: 120 });
        for (const s of [-1, 1]) b.cyl(0.1, 0.1, 0.05, 8, "#2a1f2f", 0, s * 0.235 - 0.025, 0);
      },
    },
    duck: {
      ball: 0.19,
      m: 0.2,
      e: 0.4,
      mu: 0.5,
      low: 0.09,
      lift: 3,
      take: true,
      snd: "duck",
      draw: b => {
        const Y = "#ffd23f";
        b.blob(0.19, 0.15, 0.22, Y, 0, 0.04, -0.02, { rough: 0.05 });
        b.blob(0.125, 0.12, 0.12, Y, 0, 0.25, 0.09, { rough: 0.03 });
        b.box(0.09, 0.035, 0.1, "#ff7a2f", 0, 0.225, 0.21);
        b.box(0.1, 0.05, 0.12, "#ffc21f", 0, 0.1, -0.23, { ry: Math.PI / 4 });
        for (const s of [-1, 1]) {
          b.blob(0.018, 0.022, 0.012, "#1e140e", s * 0.06, 0.285, 0.188, { rough: 0 });
          b.blob(0.04, 0.08, 0.12, "#ffc21f", s * 0.175, 0.06, -0.03, { rough: 0.05 });
        }
      },
    },
  };
  // Local decorations join the same slot as the toy. No separate transforms or draw calls.
  const details = {
    yuzucrate(b) {
      for (let k = 0; k < 4; k++) {
        const x = -0.2 + k * 0.134,
          z = k % 2 ? 0.1 : -0.1,
          y = k % 2 ? 0.306 : 0.286;
        b.beam([x, y, z], [x + 0.047, y + 0.018, z + 0.027], 0.014, "#54873e");
      }
    },
    box(b, i) {
      for (const s of [-1, 1]) {
        const ry = s > 0 ? 0 : Math.PI;
        b.pane(0.166, 0.093, "#fff6db", -0.09 * s, -0.127, s * 0.258, { ry });
        for (let j = 0; j < 2; j++)
          b.pane(j ? 0.07 : 0.126, 0.013, "#554135", (-0.09 - j * 0.026) * s, -0.1 + j * 0.033, s * 0.262, { ry });
        if (!LOW)
          for (let k = 0; k < 5; k++)
            b.pane((k + i) % 3 ? 0.009 : 0.02, 0.077, "#543925", s * (0.106 + k * 0.026), 0.054, s * 0.254, { ry });
      }
    },
    barrel(b) {
      for (const d of [-1, 1]) b.floor(0.318, 0.012, "#703f24", 0, 0.382, d * 0.079);
      b.cyl(0.036, 0.031, 0.015, 6, "#6c3f26", 0.116, 0.38, 0.041);
      if (!LOW)
        for (let i = 0; i < 10; i++) {
          const a = (i * TAU) / 10,
            p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
          for (const s of [-1, 1]) b.beam(p(0.263, 0), p(0.24, s * 0.205), 0.004, "#744327");
        }
    },
    can(b) {
      b.floor(0.051, 0.044, "#4d5c69", 0, 0.142, 0.042);
      b.floor(0.031, 0.052, "#8d969e", 0, 0.144, -0.007);
      for (const s of [-1, 1]) {
        const p = (x, y) => [s * x, y, s * 0.107];
        quad(b, [p(-0.036, 0), p(0, -0.027), p(0.036, 0), p(0, 0.027)], "#e8891f");
        b.pane(0.025, 0.012, "#368354", s * 0.015, 0.021, s * 0.108, { ry: s > 0 ? 0 : Math.PI });
      }
    },
    duck(b, i) {
      b.box(0.097, 0.017, 0.086, "#e75b26", 0, 0.213, 0.212);
      for (const s of [-1, 1]) {
        b.pane(0.01, 0.01, "#ffffff", s * 0.06 - 0.004, 0.288, 0.201);
        b.pane(0.033, 0.014, "#ff9562", s * 0.08, 0.251, 0.183, { ry: s * 0.55 });
      }
      if (i % 3 === 0) {
        b.cyl(0.095, 0.097, 0.015, 8, "#f6d691", 0, 0.346, 0.09);
        b.cyl(0.066, 0.054, 0.042, 8, "#e5ae5f", 0, 0.359, 0.09);
        b.cyl(0.068, 0.064, 0.015, 8, "#d4483d", 0, 0.36, 0.09, { cap: false });
      }
    },
    lantern(b) {
      const brass = "#efb649";
      for (const s of [-1, 1]) {
        b.beam([s * 0.065, 0.256, 0], [s * 0.041, 0.319, 0], 0.009, brass);
        b.cyl(0.108, 0.108, 0.016, 8, brass, 0, s * 0.244 - 0.008, 0, { cap: false });
        const p = (x, y) => [s * x, y, s * 0.271];
        quad(b, [p(-0.069, 0), p(0, -0.085), p(0.069, 0), p(0, 0.085)], "#813447");
        b.pane(0.046, 0.046, "#ffec99", 0, -0.023, s * 0.275, { ry: s > 0 ? 0 : Math.PI, glow: ALWAYS });
      }
      b.beam([-0.041, 0.319, 0], [0.041, 0.319, 0], 0.009, brass);
    },
    confetti(b) {
      for (let j = 0; j < 10; j++) {
        const a = (j * TAU) / 10;
        b.pane(0.045, 0.055, POP[j % 6], Math.sin(a) * 0.254, -0.027, Math.cos(a) * 0.254, { ry: a, glow: NIGHT });
      }
    },
    cone(b) {
      b.cyl(0.03, 0.028, 0.004, 7, "#873b28", 0, 0.379, 0);
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.floor(0.033, 0.033, "#a54229", s * 0.158, -0.128, t * 0.158);
    },
    tyre(b) {
      // Centre each tread groove on a flat facet of the twelve-sided tread.
      for (let i = 0; i < 12; i += LOW ? 2 : 1) {
        const a = ((i + 0.5) * TAU) / 12,
          s = Math.sin(a),
          c = Math.cos(a);
        const p = (x, y) => [s * 0.351 + c * x, y, c * 0.351 - s * x];
        quad(b, [p(-0.039, -0.069), p(-0.012, -0.069), p(0.039, 0.069), p(0.012, 0.069)], "#181922");
      }
    },
    beach(b) {
      b.cyl(0.064, 0.061, 0.014, 8, "#d5dbd4", 0, 0.409, 0);
      b.box(0.027, 0.012, 0.042, "#83969b", 0, 0.423, 0);
    },
    melon(b) {
      b.beam([0, 0.229, 0], [-0.069, 0.252, 0.033], 0.022, "#3b8a36");
    },
  };
  for (const n in KINDS) {
    const k = KINDS[n];
    k.name = n;
    k.low = k.low || 0;
    k.drag = k.drag || 0.05;
    if (k.box) {
      const [w, h, d] = k.box;
      k.type = 0;
      k.hx = w / 2;
      k.hy = h / 2;
      k.hz = d / 2;
      k.R = Math.hypot(w, h, d) / 2;
      k.r = Math.min(w, h, d) / 2;
      k.I = [12 / (k.m * (h * h + d * d)), 12 / (k.m * (w * w + d * d)), 12 / (k.m * (w * w + h * h))];
    } else if (k.tube) {
      const [a, c, h] = k.tube,
        r = (a + c) / 2,
        s = 1 / ((k.m * (3 * r * r + h * h)) / 12);
      k.type = 2;
      k.r0 = a;
      k.r1 = c;
      k.r = r;
      k.hy = h / 2;
      k.hx = k.hz = r * 0.88;
      k.R = Math.hypot(Math.max(a, c), h / 2 + k.low);
      k.I = [s, 2 / (k.m * r * r), s];
      k.flat = k.hy < r;
    } else {
      k.type = 1;
      k.r = k.R = k.hx = k.hy = k.hz = k.ball;
      k.I = [2.5 / (k.m * k.r * k.r), 2.5 / (k.m * k.r * k.r), 2.5 / (k.m * k.r * k.r)];
    }
    k.foot = k.hy - k.low; // from the ground to the centre of weight
  }

  // ---------- one toy ----------
  const NONE = new Float64Array(6),
    SQUARE = Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  class Toy {
    constructor(k, i) {
      this.k = k;
      this.kind = k.name;
      this.i = i;
      this.slot = -1;
      this.x = this.y = this.z = 0;
      this.qx = this.qy = this.qz = 0;
      this.qw = 1;
      this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0;
      this.px = this.py = this.pz = 0;
      this.ox = this.oy = this.oz = 0;
      this.ow = 1; // where it was one step ago, for smooth drawing
      this.cx = this.cy = this.cz = 0;
      this.m = SQUARE.slice();
      this.I = NONE;
      this.J = new Float64Array(6);
      this.im = 0;
      this.s = 1; // middle of the shape, its axes, inverse weight and turn (0 while asleep)
      this.hx = k.hx;
      this.hy = k.hy;
      this.hz = k.hz;
      this.r = k.r;
      this.type = k.type;
      this.R = k.R;
      this.home = null;
      this.on = this.awake = this.gone = this.moved = false;
      this.seen = 0;
      this.still = 0;
      this.age = 0;
      this.by = -9;
      this.away = 0;
      this.touch = false;
      this.boom = 0;
      this.life = 0;
      this.thrown = null;
      this.set = null;
      this.plat = null;
      this.group = null;
      this.next = null;
      this.water = false;
      this.fx = this.fy = this.fz = 1e9;
      this.nx = this.nz = 0;
      this.ny = 1;
      this.sx = this.sz = 1e9;
      this.walls = [];
    }
  }
  const all = TOYS.list,
    live = [],
    big = [],
    freed = {},
    retired = {}; // every toy; those near Emma; the oversized ones; spare small pieces; removed toys, kept to be used again
  let stale = true,
    order = true,
    clock = 0,
    look = 0;
  function face(b) {
    // the axes, the middle and the turning weight that follow from the quaternion
    const { qx: x, qy: y, qz: z, qw: w, m, J } = b,
      [a, c, d] = b.k.I;
    m[0] = 1 - 2 * (y * y + z * z);
    m[1] = 2 * (x * y + w * z);
    m[2] = 2 * (x * z - w * y);
    m[3] = 2 * (x * y - w * z);
    m[4] = 1 - 2 * (x * x + z * z);
    m[5] = 2 * (y * z + w * x);
    m[6] = 2 * (x * z + w * y);
    m[7] = 2 * (y * z - w * x);
    m[8] = 1 - 2 * (x * x + y * y);
    const o = b.k.low;
    b.cx = b.x + m[3] * o;
    b.cy = b.y + m[4] * o;
    b.cz = b.z + m[5] * o;
    J[0] = a * m[0] * m[0] + c * m[3] * m[3] + d * m[6] * m[6];
    J[1] = a * m[0] * m[1] + c * m[3] * m[4] + d * m[6] * m[7];
    J[2] = a * m[0] * m[2] + c * m[3] * m[5] + d * m[6] * m[8];
    J[3] = a * m[1] * m[1] + c * m[4] * m[4] + d * m[7] * m[7];
    J[4] = a * m[1] * m[2] + c * m[4] * m[5] + d * m[7] * m[8];
    J[5] = a * m[2] * m[2] + c * m[5] * m[5] + d * m[8] * m[8];
  }
  function place(b, x, y, z, ry = 0) {
    b.x = b.px = x;
    b.y = b.py = y;
    b.z = b.pz = z;
    b.qx = b.qz = b.ox = b.oz = 0;
    b.qy = b.oy = Math.sin(ry / 2);
    b.qw = b.ow = Math.cos(ry / 2);
    b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    b.fx = b.sx = 1e9;
    b.s = 1;
    face(b);
  }
  function add(o) {
    const k = KINDS[o.kind];
    if (!k) {
      console.warn("toys: no kind", o.kind);
      return null;
    }
    let b = retired[o.kind] && retired[o.kind].pop();
    if (!b) {
      if (all.length >= 1024) return null;
      b = new Toy(k, o.i ?? all.length);
      b.slot = all.length;
      all.push(b);
      stale = true;
    }
    b.set = o.set || null;
    b.group = o.group ?? null;
    look = 0;
    if (b.set) b.set.toys.push(b);
    if (o.x === undefined) {
      b.gone = true;
      return b;
    }
    b.home = [o.x, (o.y ?? groundH(o.x, o.z)) + k.foot, o.z, o.ry || 0];
    goHome(b);
    return b;
  }
  function goHome(b) {
    sleep(b);
    unstand(b);
    b.life = 0;
    b.gone = b.moved = false;
    b.boom = 0;
    b.by = -9;
    b.thrown = null;
    place(b, ...b.home);
    if (b.on) {
      stand(b);
      order = dirty = relist = true;
    }
  }
  // Emma can stand on a resting crate: it counts as a small platform while it sleeps
  function stand(b) {
    if (!b.k.stand || b.plat || !b.on || b.gone) return;
    const m = b.m;
    let top,
      w = b.hx,
      d = b.hz,
      c = m[0],
      s = -m[2];
    if (Math.abs(m[4]) > 0.985) top = b.cy + b.hy;
    else if (!b.type && Math.abs(m[1]) > 0.985) {
      top = b.cy + b.hx;
      w = b.hy;
      c = m[3];
      s = -m[5];
    } else if (!b.type && Math.abs(m[7]) > 0.985) {
      top = b.cy + b.hz;
      d = b.hy;
    } else return;
    b.plat = { x: b.cx, z: b.cz, w, d, c, s, top, toy: true };
    cellsOver(b.cx, b.cz, Math.hypot(w, d), q => q.plats.push(b.plat));
  }
  function unstand(b) {
    if (!b.plat) return;
    const p = b.plat;
    cellsOver(p.x, p.z, Math.hypot(p.w, p.d), q => {
      const i = q.plats.indexOf(p);
      if (i >= 0) q.plats.splice(i, 1);
    });
    b.plat = null;
  }
  function sleep(b) {
    if (b.awake) awake--;
    b.awake = b.doze = false;
    b.im = 0;
    b.I = NONE;
    b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    b.px = b.x;
    b.py = b.y;
    b.pz = b.z;
    b.ox = b.qx;
    b.oy = b.qy;
    b.oz = b.qz;
    b.ow = b.qw;
    dirty = true;
    stand(b);
  }
  let awake = 0,
    dirty = true;
  const stack = [],
    dozing = [];
  // a phone moves up to `cap` toys at a time, 90 loose ones or 40 in a dense heap, as touching is what costs: the slowest wait their turn, standing still, and go on when others have settled
  let cap = LOW ? 90 : 999;
  const doze = b => {
    if (b.doze || b.gone || !b.on) return;
    sleep(b);
    b.doze = true;
    dozing.push(b);
  };
  function held(b) {
    // does anything carry it?
    round++;
    b.seen = round;
    nc = 0;
    under(b);
    pairKey = (b.slot * 2048 + 2047) * 32;
    nPoint = 0;
    if (b.cy - b.R < b.fy + 0.3) onPlane(b, GROUND, b.fx, b.fy, b.fz, b.nx, b.ny, b.nz, null);
    for (const w of b.walls) meet(b, w);
    partners(b);
    for (let c = 0; c < nc; c++) if (ROW[c * 3 * W + 1] * (CA[c] === b ? 1 : -1) > 0.3) return true;
    return false;
  }
  function turns() {
    cap = clamp(cap + (nc > 190 ? -4 : nc < 150 ? 1 : 0), 40, 90);
    if (awake > cap) {
      const p = RIG.position,
        slow = crowd.filter(
          b => b.awake && b.touch && !b.boom && !b.thrown && (b.rank = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) < 2.2,
        );
      for (const b of slow) b.rank -= Math.hypot(b.x - p.x, b.z - p.z) * 0.03;
      slow.sort((a, b) => a.rank - b.rank);
      for (const b of slow) if (awake > cap) (b.still > 0.12 ? sleep : doze)(b);
    }
    if (order) sortOut();
    for (let n = Math.min(2, dozing.length); n--;) {
      const b = dozing.shift();
      if (!b.doze || b.gone || !b.on) continue;
      if (held(b)) dozing.push(b);
      else if (!b.awake) stir(b, b.by);
    } // nobody waits in mid-air
    while (awake < cap && dozing.length) {
      const b = dozing.shift();
      if (!b.doze || b.gone || !b.on) continue;
      if (b.life) b.life = Math.max(b.life, clock + 0.4);
      stir(b, b.by);
    }
  }
  function stir(a, by) {
    a.awake = a.moved = true;
    a.doze = false;
    awake++;
    a.im = 1 / a.k.m;
    a.I = a.J;
    a.still = a.age = 0;
    if (by > a.by) a.by = by;
    unstand(a);
    if (ticking) {
      crowd.push(a);
      under(a);
      a.touch = false;
    }
  }
  function wake(b, by) {
    // and everything that leans on it, so nothing is left hanging in the air
    if (by > b.by) b.by = by;
    b.still = 0;
    if (b.awake || b.gone || !b.on) return;
    stack.push(b);
    while (stack.length) {
      const a = stack.pop();
      if (a.awake || a.gone || !a.on) continue;
      if (a !== b && awake >= cap) {
        a.by = Math.max(a.by, by);
        doze(a);
        continue;
      }
      stir(a, by);
      around(a.cx, a.cz, a.R + 0.06, o => {
        if (
          !o.awake &&
          Math.abs(o.cy - a.cy) < reachY(o) + reachY(a) + 0.05 &&
          Math.hypot(o.cx - a.cx, o.cz - a.cz) < reachX(o) + reachX(a) + 0.04
        )
          stack.push(o);
      });
    }
  }
  const reachY = b => (b.type === 1 ? b.r : b.hx * Math.abs(b.m[1]) + b.hy * Math.abs(b.m[4]) + b.hz * Math.abs(b.m[7])),
    reachX = b =>
      b.type === 1
        ? b.r
        : Math.hypot(b.hx * Math.hypot(b.m[0], b.m[2]), b.hy * Math.hypot(b.m[3], b.m[5]), b.hz * Math.hypot(b.m[6], b.m[8]));

  // ---------- who is near whom: a hash of one-metre squares ----------
  const HASH = 512,
    heads = new Array(HASH).fill(null),
    hashOf = (i, j) => ((i * 73856093) ^ (j * 19349663)) & (HASH - 1);
  function sortOut() {
    heads.fill(null);
    big.length = 0;
    for (const b of live) {
      if (b.gone || b === hand) continue;
      if (b.R > 0.62) {
        big.push(b);
        continue;
      }
      const h = hashOf(Math.floor(b.cx), Math.floor(b.cz));
      b.next = heads[h];
      heads[h] = b;
    }
    order = false;
  }
  function around(x, z, r, fn) {
    if (order) sortOut();
    const q = r + 0.62,
      i1 = Math.floor(x + q),
      j0 = Math.floor(z - q),
      j1 = Math.floor(z + q);
    for (let i = Math.floor(x - q); i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (let b = heads[hashOf(i, j)]; b; b = b.next) if (Math.floor(b.cx) === i && Math.floor(b.cz) === j) fn(b);
    for (const b of big) if (Math.abs(b.cx - x) < r + b.R && Math.abs(b.cz - z) < r + b.R) fn(b);
  }

  // ---------- the ground, walls and water under a toy ----------
  const PONDS = [{ x: -138, z: 12, r: 5.7, y: 0.98 }];
  function floorFor(x, z, y) {
    const c = cellAt(x, z);
    let h = pavedH(x, z, c);
    if (c)
      for (const p of c.plats) {
        const reach = p.reach || 0;
        if (p.toy || p.top - reach > y + 0.42 || p.top + reach < h) continue;
        const top = platH(p, x, z);
        if (top <= y + 0.42 && top > h) h = top;
      }
    return h;
  }
  function under(b) {
    if (Math.abs(b.cx - b.fx) + Math.abs(b.cz - b.fz) > 0.14 || Math.abs(b.cy - b.fq) > 0.25) {
      const x = (b.fx = b.cx),
        z = (b.fz = b.cz),
        g = pavedH(x, z),
        e = 0.3;
      b.fq = b.cy;
      b.fy = floorFor(x, z, b.cy - Math.min(b.r, 0.3));
      if (b.fy > g + 0.01) {
        b.nx = b.nz = 0;
        b.ny = 1;
      } else {
        const a = (groundH(x - e, z) - groundH(x + e, z)) / (2 * e),
          c = (groundH(x, z - e) - groundH(x, z + e)) / (2 * e),
          l = Math.hypot(a, 1, c);
        b.nx = a / l;
        b.ny = 1 / l;
        b.nz = c / l;
      }
      b.level = b.fy < SEA_Y ? SEA_Y : -99;
      for (const p of PONDS) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) b.level = p.y;
    }
    if (Math.abs(b.cx - b.sx) + Math.abs(b.cz - b.sz) > 0.4) {
      b.sx = b.cx;
      b.sz = b.cz;
      const L = b.walls;
      L.length = 0;
      wallR = b.R + 0.7;
      wallTo = L;
      wallOf = b;
      solidsNear(b.cx, b.cz, nearWall);
    }
  }
  let wallR = 0,
    wallTo = null,
    wallOf = null,
    wallId = 0;
  function nearWall(s) {
    // a wall, a tree or a stall as a toy that never moves
    if (s.r > 5) return;
    if (Math.hypot(s.x - wallOf.cx, s.z - wallOf.cz) > wallR + (s.r || Math.hypot(s.w, s.d))) return;
    let t = s.toy;
    if (!t) {
      t = s.toy = {
        cx: s.x,
        cy: (s.y0 + s.y1) / 2,
        cz: s.z,
        x: s.x,
        y: 0,
        z: s.z,
        vx: 0,
        vy: 0,
        vz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        im: 0,
        I: NONE,
        k: { e: 0.2, mu: 0.5, flat: false },
        type: s.r ? 2 : 0,
        r: s.r || 0,
        hx: s.r || s.w,
        hy: (s.y1 - s.y0) / 2,
        hz: s.r || s.d,
        m: s.r ? SQUARE : Float64Array.from([s.c, 0, -s.s, 0, 1, 0, s.s, 0, s.c]),
        awake: false,
        wall: true,
        slot: 1024 + (wallId++ % 1000),
      };
      t.y = t.cy;
    }
    if (!wallTo.includes(t)) wallTo.push(t);
  }

  // ---------- touching: every pair of shapes gives up to four points, pushed apart by quick repeated impulses ----------
  const MAXC = 1400,
    W = 18,
    ROW = new Float64Array(MAXC * 3 * W),
    CA = new Array(MAXC).fill(null),
    CB = new Array(MAXC).fill(null),
    CS = new Float64Array(MAXC * 3),
    CK = new Int32Array(MAXC); // CS: target speed, grip, hit speed
  const MEMO = 4096,
    memoK = new Int32Array(MEMO).fill(-1),
    memoV = new Float64Array(MEMO * 3);
  let nc = 0,
    pairKey = 0,
    nPoint = 0;
  const GROUND = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    wx: 0,
    wy: 0,
    wz: 0,
    im: 0,
    I: NONE,
    k: { e: 0.3, mu: 0.7 },
    slot: 2047,
    awake: false,
    wall: true,
  };
  function setRow(o, A, B, nx, ny, nz, ax, ay, az, bx, by, bz) {
    const R = ROW,
      I = A.I,
      J = B.I,
      p = ay * nz - az * ny,
      q = az * nx - ax * nz,
      s = ax * ny - ay * nx,
      u = by * nz - bz * ny,
      v = bz * nx - bx * nz,
      w = bx * ny - by * nx;
    R[o] = nx;
    R[o + 1] = ny;
    R[o + 2] = nz;
    R[o + 3] = p;
    R[o + 4] = q;
    R[o + 5] = s;
    R[o + 6] = u;
    R[o + 7] = v;
    R[o + 8] = w;
    const a = (R[o + 9] = I[0] * p + I[1] * q + I[2] * s),
      b = (R[o + 10] = I[1] * p + I[3] * q + I[4] * s),
      c = (R[o + 11] = I[2] * p + I[4] * q + I[5] * s),
      d = (R[o + 12] = J[0] * u + J[1] * v + J[2] * w),
      e = (R[o + 13] = J[1] * u + J[3] * v + J[4] * w),
      f = (R[o + 14] = J[2] * u + J[4] * v + J[5] * w);
    R[o + 15] = 1 / (A.im + B.im + p * a + q * b + s * c + u * d + v * e + w * f);
    R[o + 16] = 0;
  }
  const speedAt = (o, A, B) => {
    const R = ROW;
    return (
      R[o] * (A.vx - B.vx) +
      R[o + 1] * (A.vy - B.vy) +
      R[o + 2] * (A.vz - B.vz) +
      R[o + 3] * A.wx +
      R[o + 4] * A.wy +
      R[o + 5] * A.wz -
      R[o + 6] * B.wx -
      R[o + 7] * B.wy -
      R[o + 8] * B.wz
    );
  };
  function kickRow(o, A, B, j) {
    const R = ROW;
    if (A.im) {
      const a = j * A.im;
      A.vx += R[o] * a;
      A.vy += R[o + 1] * a;
      A.vz += R[o + 2] * a;
      A.wx += R[o + 9] * j;
      A.wy += R[o + 10] * j;
      A.wz += R[o + 11] * j;
    }
    if (B.im) {
      const b = j * B.im;
      B.vx -= R[o] * b;
      B.vy -= R[o + 1] * b;
      B.vz -= R[o + 2] * b;
      B.wx -= R[o + 12] * j;
      B.wy -= R[o + 13] * j;
      B.wz -= R[o + 14] * j;
    }
  }
  function touch(A, B, x, y, z, nx, ny, nz, sep) {
    // (nx, ny, nz) points from B to A
    if (A.wall) return touch(B, A, x, y, z, -nx, -ny, -nz, sep);
    if (nc >= MAXC) return;
    const o = nc * 3 * W,
      ax = x - A.x,
      ay = y - A.y,
      az = z - A.z,
      bx = x - B.x,
      by = y - B.y,
      bz = z - B.z;
    if (A.awake !== B.awake && !B.wall) {
      const m = A.awake ? A : B,
        v = Math.abs(
          nx * (A.vx + A.wy * az - A.wz * ay - B.vx - B.wy * bz + B.wz * by) +
            ny * (A.vy + A.wz * ax - A.wx * az - B.vy - B.wz * bx + B.wx * bz) +
            nz * (A.vz + A.wx * ay - A.wy * ax - B.vz - B.wx * by + B.wy * bx),
        );
      if (v > 0.4 || Math.abs(m.vx) + Math.abs(m.vz) > 0.5) {
        const o = A.awake ? B : A;
        if (awake < cap || v > 1.5) wake(o, m.by - 0.01);
        else doze(o);
      }
    } // a real knock: the sleeper takes part from this very step
    let tx, ty, tz;
    if (Math.abs(ny) < 0.8) {
      const l = Math.hypot(nx, nz);
      tx = nz / l;
      ty = 0;
      tz = -nx / l;
    } else {
      const l = Math.hypot(ny, nz);
      tx = 0;
      ty = nz / l;
      tz = -ny / l;
    }
    setRow(o, A, B, nx, ny, nz, ax, ay, az, bx, by, bz);
    setRow(o + W, A, B, tx, ty, tz, ax, ay, az, bx, by, bz);
    setRow(o + 2 * W, A, B, ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx, ax, ay, az, bx, by, bz);
    const v = speedAt(o, A, B),
      c = nc * 3;
    CS[c] = sep > 0 ? -sep / STEP_T : Math.min(0.9, Math.max(0, -sep - 0.004) * 12);
    if (v < -1.1) CS[c] = Math.max(CS[c], -v * Math.max(A.k.e, B.k.e) * (sep > 0.01 ? 0 : 1));
    CS[c + 1] = Math.sqrt(A.k.mu * B.k.mu);
    CS[c + 2] = -v;
    CA[nc] = A;
    CB[nc] = B;
    const key = pairKey + nPoint++;
    CK[nc++] = key;
    if (A.awake) A.touch = true;
    if (B.awake) B.touch = true;
    let h = Math.imul(key, 2654435761) >>> 20;
    for (let i = 0; i < 6; i++, h = (h + 1) & (MEMO - 1))
      if (memoK[h] === key) {
        for (let r = 0; r < 3; r++) ROW[o + r * W + 16] = memoV[h * 3 + r] * 0.9;
        break;
      } else if (memoK[h] < 0) break; // last step's answer, to start from
  }
  function remember() {
    memoK.fill(-1);
    for (let c = 0; c < nc; c++) {
      let h = Math.imul(CK[c], 2654435761) >>> 20,
        i = 0;
      while (memoK[h] >= 0 && i++ < 6) h = (h + 1) & (MEMO - 1);
      if (i > 6) continue;
      memoK[h] = CK[c];
      const o = c * 3 * W + 16;
      memoV[h * 3] = ROW[o];
      memoV[h * 3 + 1] = ROW[o + W];
      memoV[h * 3 + 2] = ROW[o + 2 * W];
    }
  }
  function solve() {
    for (let o = 0, c = 0; c < nc; c++)
      for (let r = 0; r < 3; r++, o += W) if (ROW[o + 16]) kickRow(o, CA[c], CB[c], ROW[o + 16]);
    const R = ROW;
    for (let n = LOW && nc > 140 ? (nc > 340 ? 7 : 6) : crowd.length > CROWD ? 4 : 0; n < PASSES; n++)
      for (let c = 0; c < nc; c++) {
        // speeds are held in plain numbers over the three rows: by far the hottest loop here
        const A = CA[c],
          B = CB[c],
          o = c * 3 * W,
          most = CS[c * 3 + 1] * R[o + 16],
          im = A.im,
          jm = B.im;
        let x = A.vx,
          y = A.vy,
          z = A.vz,
          p = A.wx,
          q = A.wy,
          s = A.wz,
          X = B.vx,
          Y = B.vy,
          Z = B.vz,
          P = B.wx,
          Q = B.wy,
          S = B.wz;
        for (let r = 2; r >= 0; r--) {
          // grip first, then the push apart
          const i = o + r * W,
            nx = R[i],
            ny = R[i + 1],
            nz = R[i + 2],
            was = R[i + 16],
            v =
              nx * (x - X) +
              ny * (y - Y) +
              nz * (z - Z) +
              R[i + 3] * p +
              R[i + 4] * q +
              R[i + 5] * s -
              R[i + 6] * P -
              R[i + 7] * Q -
              R[i + 8] * S;
          let j = was + ((r ? 0 : CS[c * 3]) - v) * R[i + 15];
          if (r) j = j > most ? most : j < -most ? -most : j;
          else if (j < 0) j = 0;
          const d = j - was;
          if (d === 0) continue;
          R[i + 16] = j;
          const a = d * im,
            b = d * jm;
          x += nx * a;
          y += ny * a;
          z += nz * a;
          p += R[i + 9] * d;
          q += R[i + 10] * d;
          s += R[i + 11] * d;
          X -= nx * b;
          Y -= ny * b;
          Z -= nz * b;
          P -= R[i + 12] * d;
          Q -= R[i + 13] * d;
          S -= R[i + 14] * d;
        }
        if (im) {
          A.vx = x;
          A.vy = y;
          A.vz = z;
          A.wx = p;
          A.wy = q;
          A.wz = s;
        }
        if (jm) {
          B.vx = X;
          B.vy = Y;
          B.vz = Z;
          B.wx = P;
          B.wy = Q;
          B.wz = S;
        }
      }
  }
  // the closest spot on a shape to a point: Q the spot, N the way out, D the distance (negative inside)
  let QX = 0,
    QY = 0,
    QZ = 0,
    NX = 0,
    NY = 0,
    NZ = 0,
    QD = 0;
  function closest(b, x, y, z) {
    const dx = x - b.cx,
      dy = y - b.cy,
      dz = z - b.cz,
      m = b.m;
    if (b.type === 1) {
      const l = Math.hypot(dx, dy, dz) || 1e-6;
      NX = dx / l;
      NY = dy / l;
      NZ = dz / l;
      QD = l - b.r;
    } else if (b.type === 0) {
      const p = dx * m[0] + dy * m[1] + dz * m[2],
        q = dx * m[3] + dy * m[4] + dz * m[5],
        s = dx * m[6] + dy * m[7] + dz * m[8],
        a = p - clamp(p, -b.hx, b.hx),
        c = q - clamp(q, -b.hy, b.hy),
        e = s - clamp(s, -b.hz, b.hz);
      let l = Math.hypot(a, c, e),
        i = a,
        j = c,
        k = e;
      QD = l;
      if (l < 1e-6) {
        const u = b.hx - Math.abs(p),
          v = b.hy - Math.abs(q),
          w = b.hz - Math.abs(s);
        i = j = k = 0;
        l = 1;
        if (u < v && u < w) {
          i = Math.sign(p) || 1;
          QD = -u;
        } else if (v < w) {
          j = Math.sign(q) || 1;
          QD = -v;
        } else {
          k = Math.sign(s) || 1;
          QD = -w;
        }
      }
      i /= l;
      j /= l;
      k /= l;
      NX = m[0] * i + m[3] * j + m[6] * k;
      NY = m[1] * i + m[4] * j + m[7] * k;
      NZ = m[2] * i + m[5] * j + m[8] * k;
    } else {
      const h = dx * m[3] + dy * m[4] + dz * m[5];
      let rx = dx - m[3] * h,
        ry = dy - m[4] * h,
        rz = dz - m[5] * h;
      const l = Math.hypot(rx, ry, rz) || 1e-6;
      rx /= l;
      ry /= l;
      rz /= l;
      const e = h - clamp(h, -b.hy, b.hy),
        g = Math.max(0, l - b.r),
        d = Math.hypot(e, g);
      let i, j;
      if (d > 1e-6) {
        i = e / d;
        j = g / d;
        QD = d;
      } else if (b.hy - Math.abs(h) < b.r - l) {
        i = Math.sign(h) || 1;
        j = 0;
        QD = Math.abs(h) - b.hy;
      } else {
        i = 0;
        j = 1;
        QD = l - b.r;
      }
      NX = m[3] * i + rx * j;
      NY = m[4] * i + ry * j;
      NZ = m[5] * i + rz * j;
    }
    QX = x - NX * QD;
    QY = y - NY * QD;
    QZ = z - NZ * QD;
  }
  function onPlane(A, B, px, py, pz, nx, ny, nz, X) {
    // A's lowest points against a flat side; X, when given, is the box that side belongs to
    const m = A.m,
      hit = (x, y, z) => {
        const s = (x - px) * nx + (y - py) * ny + (z - pz) * nz;
        if (s > SKIN) {
          nPoint++;
          return;
        }
        if (X) {
          const M = X.m,
            dx = x - X.cx,
            dy = y - X.cy,
            dz = z - X.cz,
            t = 0.03 - Math.min(0, s) * 0.5;
          if (
            Math.abs(dx * M[0] + dy * M[1] + dz * M[2]) > X.hx + t ||
            Math.abs(dx * M[3] + dy * M[4] + dz * M[5]) > X.hy + t ||
            Math.abs(dx * M[6] + dy * M[7] + dz * M[8]) > X.hz + t
          ) {
            nPoint++;
            return;
          }
        }
        touch(A, B, x - nx * s * 0.5, y - ny * s * 0.5, z - nz * s * 0.5, nx, ny, nz, s);
      };
    if (A.type === 1) return hit(A.cx - nx * A.r, A.cy - ny * A.r, A.cz - nz * A.r);
    if (A.type === 0) {
      for (let c = 0; c < 8; c++) {
        const i = c & 1 ? A.hx : -A.hx,
          j = c & 2 ? A.hy : -A.hy,
          k = c & 4 ? A.hz : -A.hz;
        hit(A.cx + m[0] * i + m[3] * j + m[6] * k, A.cy + m[1] * i + m[4] * j + m[7] * k, A.cz + m[2] * i + m[5] * j + m[8] * k);
      }
      return;
    }
    const a = nx * m[3] + ny * m[4] + nz * m[5];
    let ux = m[3] * a - nx,
      uy = m[4] * a - ny,
      uz = m[5] * a - nz;
    const l = Math.hypot(ux, uy, uz);
    if (l > 0.02) {
      ux /= l;
      uy /= l;
      uz /= l;
    } else {
      ux = m[0];
      uy = m[1];
      uz = m[2];
    }
    const vx = m[4] * uz - m[5] * uy,
      vy = m[5] * ux - m[3] * uz,
      vz = m[3] * uy - m[4] * ux,
      r0 = A.k.r0 || A.r,
      r1 = A.k.r1 || A.r;
    for (const s of [-1, 1]) {
      const r = s < 0 ? r0 : r1,
        x = A.cx + m[3] * A.hy * s,
        y = A.cy + m[4] * A.hy * s,
        z = A.cz + m[5] * A.hy * s;
      hit(x + ux * r, y + uy * r, z + uz * r);
      if (a * s < -0.5) {
        hit(x + vx * r, y + vy * r, z + vz * r);
        hit(x - vx * r, y - vy * r, z - vz * r);
        hit(x - ux * r, y - uy * r, z - uz * r);
      }
    }
  }
  const PA = new Float64Array(48),
    PB = new Float64Array(48);
  function clip(P, n, O, axis, h) {
    // cut a flat polygon of [s, t, depth] corners at |axis| <= h
    for (let side = -1; side < 2; side += 2) {
      let k = 0;
      for (let i = 0; i < n; i++) {
        const a = i * 3,
          b = ((i + 1) % n) * 3,
          u = P[a + axis] * side - h,
          v = P[b + axis] * side - h;
        if (u <= 0) {
          O[k * 3] = P[a];
          O[k * 3 + 1] = P[a + 1];
          O[k * 3 + 2] = P[a + 2];
          k++;
        }
        if (u * v < 0) {
          const t = u / (u - v);
          for (let q = 0; q < 3; q++) O[k * 3 + q] = P[a + q] + (P[b + q] - P[a + q]) * t;
          k++;
        }
      }
      n = k;
      const s = P;
      P = O;
      O = s;
    }
    return n; // two cuts, so the answer is back in P
  }
  const half = (b, i) => (i === 0 ? b.hx : i === 1 ? b.hy : b.hz);
  function boxes(A, B) {
    const dx = A.cx - B.cx,
      dy = A.cy - B.cy,
      dz = A.cz - B.cz;
    let best = -1e9,
      X = null,
      Y = null,
      ax = 0,
      sg = 1;
    for (let i = 0; i < 6; i++) {
      const S = i < 3 ? B : A,
        T = i < 3 ? A : B,
        m = S.m,
        t = T.m,
        k = (i % 3) * 3,
        x = m[k],
        y = m[k + 1],
        z = m[k + 2],
        d = dx * x + dy * y + dz * z,
        s =
          Math.abs(d) -
          half(S, i % 3) -
          T.hx * Math.abs(x * t[0] + y * t[1] + z * t[2]) -
          T.hy * Math.abs(x * t[3] + y * t[4] + z * t[5]) -
          T.hz * Math.abs(x * t[6] + y * t[7] + z * t[8]);
      if (s > SKIN) return;
      if (s > best + 0.003) {
        best = s;
        X = S;
        Y = T;
        ax = i % 3;
        sg = (d < 0 ? -1 : 1) * (i < 3 ? 1 : -1);
      }
    }
    const M = X.m,
      N = Y.m,
      nx = M[ax * 3] * sg,
      ny = M[ax * 3 + 1] * sg,
      nz = M[ax * 3 + 2] * sg;
    let f = 0,
      q = 0;
    for (let i = 0; i < 3; i++) {
      const d = nx * N[i * 3] + ny * N[i * 3 + 1] + nz * N[i * 3 + 2];
      if (Math.abs(d) > Math.abs(q)) {
        q = d;
        f = i;
      }
    }
    const u = (ax + 1) % 3,
      v = (ax + 2) % 3,
      g = (f + 1) % 3,
      h = (f + 2) % 3,
      e = (q > 0 ? -1 : 1) * half(Y, f),
      hg = half(Y, g),
      hh = half(Y, h);
    for (let i = 0; i < 4; i++) {
      const s = i === 0 || i === 3 ? -hg : hg,
        t = i < 2 ? -hh : hh,
        x = Y.cx - X.cx + N[f * 3] * e + N[g * 3] * s + N[h * 3] * t,
        y = Y.cy - X.cy + N[f * 3 + 1] * e + N[g * 3 + 1] * s + N[h * 3 + 1] * t,
        z = Y.cz - X.cz + N[f * 3 + 2] * e + N[g * 3 + 2] * s + N[h * 3 + 2] * t;
      PA[i * 3] = x * M[u * 3] + y * M[u * 3 + 1] + z * M[u * 3 + 2];
      PA[i * 3 + 1] = x * M[v * 3] + y * M[v * 3 + 1] + z * M[v * 3 + 2];
      PA[i * 3 + 2] = x * nx + y * ny + z * nz - half(X, ax);
    }
    let n = clip(PA, 4, PB, 0, half(X, u));
    if (n) n = clip(PA, n, PB, 1, half(X, v));
    const some = Math.min(4, n),
      w = X === B ? 1 : -1;
    for (let k = 0; k < some; k++) {
      const i = Math.floor((k * n) / some) * 3,
        s = PA[i + 2];
      if (s > SKIN) {
        nPoint++;
        continue;
      }
      const p = PA[i],
        t = PA[i + 1],
        r = half(X, ax) + s * 0.5;
      touch(
        A,
        B,
        X.cx + M[u * 3] * p + M[v * 3] * t + nx * r,
        X.cy + M[u * 3 + 1] * p + M[v * 3 + 1] * t + ny * r,
        X.cz + M[u * 3 + 2] * p + M[v * 3 + 2] * t + nz * r,
        nx * w,
        ny * w,
        nz * w,
        s,
      );
    }
  }
  function tubeBox(C, X, A, B) {
    // C a tube, X a box
    const w = C === A ? 1 : -1,
      a = C.m,
      m = X.m,
      dx = C.cx - X.cx,
      dy = C.cy - X.cy,
      dz = C.cz - X.cz;
    let best = -1e9,
      bx = 0,
      by = 0,
      bz = 0,
      hb = 0,
      ext = 0;
    for (let i = 0; i < 3; i++) {
      const x = m[i * 3],
        y = m[i * 3 + 1],
        z = m[i * 3 + 2],
        d = dx * x + dy * y + dz * z,
        k = x * a[3] + y * a[4] + z * a[5],
        s = Math.abs(d) - half(X, i) - C.r * Math.sqrt(Math.max(0, 1 - k * k)) - C.hy * Math.abs(k),
        g = d < 0 ? -1 : 1;
      if (s > SKIN) return;
      if (s > best) {
        best = s;
        bx = x * g;
        by = y * g;
        bz = z * g;
        hb = half(X, i);
      }
    }
    const d = dx * a[3] + dy * a[4] + dz * a[5];
    for (let i = 0; i < 3; i++) ext += half(X, i) * Math.abs(a[3] * m[i * 3] + a[4] * m[i * 3 + 1] + a[5] * m[i * 3 + 2]);
    const cap = Math.abs(d) - C.hy - ext;
    if (cap > SKIN) return;
    let x = C.cx,
      y = C.cy,
      z = C.cz;
    for (let i = 0; i < 2; i++) {
      closest(X, x, y, z);
      const t = clamp((QX - C.cx) * a[3] + (QY - C.cy) * a[4] + (QZ - C.cz) * a[5], -C.hy, C.hy);
      x = C.cx + a[3] * t;
      y = C.cy + a[4] * t;
      z = C.cz + a[5] * t;
    }
    closest(X, x, y, z);
    const side = QD > 0 ? QD - C.r : -1e9;
    if (side > SKIN && QD > 0) return;
    if (side > best + 0.01 && side > cap) return touch(A, B, QX, QY, QZ, NX * w, NY * w, NZ * w, side);
    if (cap > best + 0.01) {
      const g = d < 0 ? 1 : -1,
        nx = a[3] * g,
        ny = a[4] * g,
        nz = a[5] * g,
        was = nc;
      for (let c = 0; c < 8; c++) {
        const i = c & 1 ? X.hx : -X.hx,
          j = c & 2 ? X.hy : -X.hy,
          k = c & 4 ? X.hz : -X.hz,
          px = X.cx + m[0] * i + m[3] * j + m[6] * k,
          py = X.cy + m[1] * i + m[4] * j + m[7] * k,
          pz = X.cz + m[2] * i + m[5] * j + m[8] * k,
          ex = px - C.cx,
          ey = py - C.cy,
          ez = pz - C.cz,
          s = ex * nx + ey * ny + ez * nz - C.hy;
        if (s > SKIN || ex * ex + ey * ey + ez * ez - (s + C.hy) ** 2 > C.r * C.r) {
          nPoint++;
          continue;
        }
        touch(A, B, px, py, pz, -nx * w, -ny * w, -nz * w, s);
      }
      if (nc > was) return;
    }
    onPlane(C, X, X.cx + bx * hb, X.cy + by * hb, X.cz + bz * hb, bx, by, bz, X);
  }
  function tubes(A, B) {
    const a = A.m,
      b = B.m,
      k = a[3] * b[3] + a[4] * b[4] + a[5] * b[5],
      dx = A.cx - B.cx,
      dy = A.cy - B.cy,
      dz = A.cz - B.cz;
    if (Math.abs(k) > 0.94) {
      // one on top of the other
      const h = dx * b[3] + dy * b[4] + dz * b[5],
        g = h < 0 ? -1 : 1,
        s = Math.abs(h) - A.hy - B.hy,
        nx = b[3] * g,
        ny = b[4] * g,
        nz = b[5] * g;
      let ux = dx - b[3] * h,
        uy = dy - b[4] * h,
        uz = dz - b[5] * h;
      const L = Math.hypot(ux, uy, uz),
        out = L - A.r - B.r;
      if (s > SKIN || out > SKIN) return;
      if (s > out) {
        if (L > 1e-4) {
          ux /= L;
          uy /= L;
          uz /= L;
        } else {
          ux = b[0];
          uy = b[1];
          uz = b[2];
        }
        const wx = ny * uz - nz * uy,
          wy = nz * ux - nx * uz,
          wz = nx * uy - ny * ux,
          lo = Math.max(-B.r, L - A.r),
          hi = Math.min(B.r, L + A.r),
          mid = L > 0.01 ? clamp((L * L + B.r * B.r - A.r * A.r) / (2 * L), lo, hi) : 0,
          c = Math.min(Math.sqrt(Math.max(0, B.r * B.r - mid * mid)), A.r),
          e = -g * Math.sign(k),
          qx = A.cx + a[3] * A.hy * e,
          qy = A.cy + a[4] * A.hy * e,
          qz = A.cz + a[5] * A.hy * e,
          kn = nx * a[3] + ny * a[4] + nz * a[5];
        for (let i = 0; i < 4; i++) {
          const p = i === 0 ? lo : i === 1 ? hi : mid,
            t = i === 2 ? c : i === 3 ? -c : 0,
            x = B.cx + nx * B.hy + ux * p + wx * t,
            y = B.cy + ny * B.hy + uy * p + wy * t,
            z = B.cz + nz * B.hy + uz * p + wz * t,
            sep = ((qx - x) * a[3] + (qy - y) * a[4] + (qz - z) * a[5]) / kn;
          if (sep > SKIN) {
            nPoint++;
            continue;
          }
          touch(A, B, x, y, z, nx, ny, nz, sep);
        }
        return;
      }
      if (!A.k.flat || !B.k.flat) {
        const lo = Math.max(-B.hy, h - A.hy),
          hi = Math.min(B.hy, h + A.hy),
          l = L || 1;
        ux /= l;
        uy /= l;
        uz /= l;
        for (const t of [lo, hi])
          touch(A, B, B.cx + b[3] * t + ux * B.r, B.cy + b[4] * t + uy * B.r, B.cz + b[5] * t + uz * B.r, ux, uy, uz, out);
        return;
      }
    }
    if (A.k.flat || B.k.flat) return boxes(A, B);
    const p = Math.max(0.01, A.hy - A.r * 0.6),
      q = Math.max(0.01, B.hy - B.r * 0.6),
      da = a[3] * dx + a[4] * dy + a[5] * dz,
      db = b[3] * dx + b[4] * dy + b[5] * dz,
      den = 1 - k * k;
    let s = den > 0.02 ? clamp((k * db - da) / den, -p, p) : 0,
      t = clamp(db + k * s, -q, q);
    s = clamp(k * t - da, -p, p);
    let ux = dx + a[3] * s - b[3] * t,
      uy = dy + a[4] * s - b[4] * t,
      uz = dz + a[5] * s - b[5] * t;
    const l = Math.hypot(ux, uy, uz) || 1e-6;
    ux /= l;
    uy /= l;
    uz /= l;
    const sep = l - A.r - B.r;
    if (sep < SKIN)
      touch(A, B, B.cx + b[3] * t + ux * B.r, B.cy + b[4] * t + uy * B.r, B.cz + b[5] * t + uz * B.r, ux, uy, uz, sep);
  }
  function meet(A, B) {
    pairKey = (A.slot * 2048 + B.slot) * 32;
    nPoint = 0;
    if (B.wall && B.cy + B.hy < A.fy + 0.03) return; // the side of a step the toy already stands on
    if (A.type === 1) {
      closest(B, A.cx, A.cy, A.cz);
      const s = QD - A.r;
      if (s < SKIN) touch(A, B, QX, QY, QZ, NX, NY, NZ, s);
    } else if (B.type === 1) {
      closest(A, B.cx, B.cy, B.cz);
      const s = QD - B.r;
      if (s < SKIN) touch(A, B, QX, QY, QZ, -NX, -NY, -NZ, s);
    } else if (A.type + B.type === 0) boxes(A, B);
    else if (A.type === 2 && B.type === 2) tubes(A, B);
    else if (A.type === 2) (A.k.flat ? boxes : (a, b) => tubeBox(a, b, a, b))(A, B);
    else (B.k.flat ? boxes : (a, b) => tubeBox(b, a, a, b))(A, B);
  }

  // ---------- one step of the clock ----------
  const crowd = [];
  let ticking = false,
    round = 0;
  function partners(a) {
    // everyone close enough to touch, each pair once; written out because it runs thousands of times a second
    const q = a.R + 0.62,
      x = a.cx,
      y = a.cy,
      z = a.cz,
      i1 = Math.floor(x + q),
      j0 = Math.floor(z - q),
      j1 = Math.floor(z + q);
    for (let i = Math.floor(x - q); i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (let b = heads[hashOf(i, j)]; b; b = b.next) {
          const R = a.R + b.R + SKIN,
            dy = y - b.cy;
          if (dy > R || dy < -R || b.seen === round) continue;
          const dx = x - b.cx,
            dz = z - b.cz;
          if (dx * dx + dy * dy + dz * dz < R * R && Math.floor(b.cx) === i && Math.floor(b.cz) === j) meet(a, b);
        }
    for (const b of big) if (b.seen !== round && Math.hypot(x - b.cx, y - b.cy, z - b.cz) < a.R + b.R + SKIN) meet(a, b);
  }
  function tick() {
    const h = STEP_T;
    clock += h;
    nc = 0;
    crowd.length = 0;
    for (const b of live) if (b.awake) crowd.push(b);
    for (const b of crowd) {
      b.px = b.x;
      b.py = b.y;
      b.pz = b.z;
      b.ox = b.qx;
      b.oy = b.qy;
      b.oz = b.qz;
      b.ow = b.qw;
      b.touch = false;
      b.age += h;
      under(b);
      const k = b.k,
        d = Math.max(0, 1 - k.drag * h);
      b.vy -= G * h;
      b.vx *= d;
      b.vy *= d;
      b.vz *= d;
      let spin = 1 - 0.5 * h;
      b.water = false;
      if (b.cy - k.r < b.level) {
        const top = b.level === SEA_Y ? seaAt(b.cx, b.cz) : b.level + Math.sin(clock * 1.7 + b.x) * 0.05,
          wet = clamp((top - b.cy + k.r) / (2 * k.r), 0, 1),
          q = 1 - Math.min(0.9, 2.4 * wet * h);
        if (wet > 0.03) {
          if (b.vy < -2 && !b.dip) FX.splash(b.cx, b.level, b.cz, Math.min(1, -b.vy / 6));
          b.dip = b.water = true;
          b.vy += G * h * wet * Math.min(k.lift, 3);
          b.vx *= q;
          b.vy *= 1 - Math.min(0.9, 4 * wet * h);
          b.vz *= q;
          spin *= q;
          b.vx += Math.sin(clock * 0.5 + b.z) * 0.05 * h;
        }
      } else b.dip = false;
      const v = Math.hypot(b.vx, b.vy, b.vz),
        w = Math.hypot(b.wx, b.wy, b.wz),
        s = v > 17 ? 17 / v : 1;
      b.vx *= s;
      b.vy *= s;
      b.vz *= s;
      if (w > 22) spin *= 22 / w;
      b.wx *= spin;
      b.wy *= spin;
      b.wz *= spin;
    }
    if (order) sortOut();
    ticking = true;
    round++;
    for (const b of crowd) {
      b.seen = round;
      pairKey = (b.slot * 2048 + 2047) * 32;
      nPoint = 0;
      if (b.cy - b.R < b.fy + 0.3) onPlane(b, GROUND, b.fx, b.fy, b.fz, b.nx, b.ny, b.nz, null);
      for (const w of b.walls) meet(b, w);
      partners(b);
    }
    ticking = false;
    solve();
    remember();
    hits();
    let lost = false;
    for (const b of crowd) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.z += b.vz * h;
      const { qx: x, qy: y, qz: z, qw: w } = b,
        e = h / 2,
        wx = b.wx * e,
        wy = b.wy * e,
        wz = b.wz * e;
      b.qx += wx * w + wy * z - wz * y;
      b.qy += wy * w + wz * x - wx * z;
      b.qz += wz * w + wx * y - wy * x;
      b.qw -= wx * x + wy * y + wz * z;
      const l = 1 / Math.hypot(b.qx, b.qy, b.qz, b.qw);
      b.qx *= l;
      b.qy *= l;
      b.qz *= l;
      b.qw *= l;
      face(b);
      if (!(Math.abs(b.x) < 400 && Math.abs(b.y) < 60 && b.y > -8)) {
        b.gone = true;
        lost = true;
        continue;
      }
      if (b.thrown) flight(b);
      if (b.boom && clock > b.boom) {
        bang(b);
        lost = true;
        continue;
      }
      if (b.life && clock > b.life - 0.4) {
        b.s = Math.max(0, (b.life - clock) / 0.4);
        if (clock > b.life) {
          b.gone = true;
          b.life = 0;
          lost = true;
          around(b.cx, b.cz, b.R, o => {
            if (!o.awake && o.cy > b.cy + 0.05 && o.cy - b.cy < reachY(o) + reachY(b) + 0.08) stir(o, -9);
          });
          continue;
        }
      }
      const slow = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz + (b.wx * b.wx + b.wy * b.wy + b.wz * b.wz) * b.r * b.r;
      if (slow < 0.09) {
        const q = slow < 0.02 ? 0.93 : 0.985;
        b.wx *= q;
        b.wy *= q;
        b.wz *= q;
        b.vx *= q;
        b.vz *= q;
      }
      b.still = slow < 0.014 && (b.touch || b.water) ? b.still + h : b.age > 25 && slow < 0.5 && b.touch ? b.still + h * 0.3 : 0;
      if (b.still > (b.water ? 6 : 0.45) && !b.boom && !(b.life && clock > b.life - 1)) sleep(b);
    }
    if (lost) relist = true;
    if (lost)
      for (const b of crowd)
        if (b.gone && b.awake) {
          sleep(b);
          unstand(b);
        }
    order = true;
    dirty = true;
    if (LOW) turns();
  }

  // ---------- knocks: sounds, breaking, waking the neighbours ----------
  const SOUND = {
    wood: v => {
      tone(150 + Math.random() * 90, 0.07, { v: 0.13 * v, to: 90 });
      hiss(0.04, 0.1 * v, 900 + Math.random() * 500);
    },
    card: v => hiss(0.07, 0.13 * v, 420 + Math.random() * 250),
    can: v => {
      tone(1500 + Math.random() * 900, 0.09, { v: 0.06 * v, type: "square" });
      hiss(0.03, 0.08 * v, 4200);
    },
    pin: v => {
      tone(620 + Math.random() * 260, 0.06, { v: 0.13 * v });
      hiss(0.03, 0.08 * v, 1900);
    },
    soft: v => tone(130 + Math.random() * 40, 0.08, { v: 0.14 * v, to: 70, type: "sine" }),
    ball: v => tone(210 + Math.random() * 50, 0.11, { v: 0.17 * v, to: 120, type: "sine" }),
    duck: v => {
      tone(880 + Math.random() * 200, 0.07, { v: 0.1 * v, to: 1500, type: "sawtooth" });
      tone(1300, 0.08, { v: 0.08 * v, to: 800, type: "sawtooth", at: 0.08 });
    },
  };
  let noise = 0;
  const broken = [];
  function sound(b, v) {
    if (noise > 3) return;
    const p = RIG.position,
      far = 1 - Math.hypot(b.x - p.x, b.z - p.z) / 26;
    if (far <= 0) return;
    noise++;
    SOUND[b.k.snd](clamp(v / 6, 0.12, 1) * far);
  }
  function hits() {
    for (let c = 0; c < nc; c++) {
      const post = CA[c].wall,
        A = post ? CB[c] : CA[c],
        B = post ? CA[c] : CB[c],
        v = CS[c * 3 + 2];
      if (!B.wall) {
        const by = Math.max(A.by, B.by);
        if (v > 0.4 && A.awake && B.awake) {
          A.by = Math.max(A.by, by - 0.01);
          B.by = Math.max(B.by, by - 0.01);
        }
      }
      if (v < 1.3) continue;
      if (clock - (A.beep || 0) > 0.12) {
        A.beep = clock;
        sound(A, v);
        if (v > 3 && !calm && B.wall) FX.puff(A.x, A.cy - A.r, A.z, { n: 3, size: 0.16, up: 0.5, color: "#e9dcc0" });
      }
      hurt(A, v);
      if (!B.wall) hurt(B, v);
    }
    for (const b of broken) if (!b.gone) smash(b);
    broken.length = 0;
  }
  function hurt(b, v) {
    const k = b.k;
    if (!k.tough || v < k.tough || b.gone) return;
    if (k.name === "confetti") fuse(b, 0.45);
    else broken.push(b);
  }
  const fuse = (b, s) => {
    if (b.boom) return;
    wake(b, b.by);
    b.boom = clock + s;
    tone(700, s, { to: 1500, v: 0.07 });
  };
  function spare(kind) {
    const L = freed[kind] || (freed[kind] = []);
    let b = L.find(o => !o.on || o.gone);
    if (!b && L.length >= 40) {
      b = L.reduce((p, q) => (p.age > q.age ? p : q));
      drop(b);
    }
    if (!b) {
      b = add({ kind });
      L.push(b);
    }
    return b;
  }
  function spawn(kind, x, y, z, vx, vy, vz, life, by) {
    const b = spare(kind);
    b.gone = false;
    place(b, x, y, z, Math.random() * 6);
    b.life = life ? clock + life : 0;
    b.boom = 0;
    b.thrown = null;
    if (!b.on) {
      b.on = true;
      live.push(b);
    }
    order = true;
    dirty = true;
    relist = true;
    b.by = by;
    wake(b, by);
    b.vx = vx;
    b.vy = vy;
    b.vz = vz;
    b.wx = (Math.random() - 0.5) * 14;
    b.wy = (Math.random() - 0.5) * 10;
    b.wz = (Math.random() - 0.5) * 14;
    return b;
  }
  function smash(b) {
    const { x, y, z, vx, vy, vz, by } = b,
      L = b.k.bits;
    b.gone = true;
    b.moved = true;
    if (b.awake) sleep(b);
    unstand(b);
    order = dirty = relist = true;
    around(x, z, b.R + 0.1, o => wake(o, by));
    for (let i = 0; i < L.length; i += 2)
      for (let n = 0; n < L[i + 1]; n++) {
        const a = Math.random() * TAU,
          s = 0.6 + Math.random() * 1.6;
        spawn(
          L[i],
          x + Math.cos(a) * 0.16,
          y + (Math.random() - 0.3) * 0.3,
          z + Math.sin(a) * 0.16,
          vx * 0.55 + Math.cos(a) * s,
          Math.max(0, vy * 0.3) + 1.4 + Math.random() * 2.2,
          vz * 0.55 + Math.sin(a) * s,
          L[i] === "plank" ? 7 + Math.random() * 3 : 16 + Math.random() * 6,
          by,
        );
      }
    if (b.kind === "melon") {
      FX.spark(x, y, z, "#ff5468", 14);
      hiss(0.16, 0.3, 700);
      tone(120, 0.14, { to: 60, v: 0.25, type: "sine" });
      if (clock - by < 6) COMBO.add("Melon split", 60);
    } else {
      FX.puff(x, y, z, { n: 6, size: 0.3, up: 1, color: "#d9b27a" });
      hiss(0.12, 0.3, 1500);
      tone(190, 0.09, { to: 80, v: 0.25 });
      if (clock - by < 6) COMBO.add(b.kind === "crate" ? "Crate smashed" : "Yuzu shower", 40);
    }
  }
  function bang(b) {
    const { x, y, z, by } = b;
    b.gone = true;
    b.boom = 0;
    TOYS.blast(x, y - 0.1, z, 3.6, 7.5);
    if (by > 0)
      around(x, z, 3.6, o => {
        if (o.awake) o.by = Math.max(o.by, by);
      });
    burst(x, z, 130, y + 0.3);
    FX.ring(x, y, z, "#ffd23f");
    FX.spark(x, y, z, "#ff4f86", 18);
    FX.shake(0.45);
    tone(110, 0.4, { to: 38, v: 0.5, type: "sine" });
    hiss(0.35, 0.4, 700);
    [660, 880, 1320].forEach((f, i) => tone(f, 0.16, { at: 0.08 + i * 0.06, v: 0.08 }));
    if (clock - by < 9) COMBO.add("Confetti bang", 150);
    const p = RIG.position,
      d = Math.hypot(p.x - x, p.z - z);
    if (d < 2.4 && !flying && !DRIVE.now) {
      flying = true;
      vy = 6.2 - d;
    }
  }

  // ---------- the shared interface ----------
  TOYS.add = add;
  let shoveX = 0,
    shoveY = 0,
    shoveZ = 0,
    shoveR = 0,
    shoveH = 1,
    sVX = 0,
    sVY = 0,
    sVZ = 0,
    shoveBy = -9;
  function shove(b) {
    if (b.gone || b === hand) return;
    const y = clamp(b.cy, shoveY + 0.12, shoveY + shoveH);
    closest(b, shoveX, y, shoveZ);
    let nx = -NX,
      ny = -NY,
      nz = -NZ,
      d = QD;
    if (d > shoveR || ny < -0.7 || ny > 0.85) return;
    if (d < 0) {
      const l = Math.hypot(b.cx - shoveX, b.cz - shoveZ) || 1;
      nx = (b.cx - shoveX) / l;
      nz = (b.cz - shoveZ) / l;
      ny = 0;
    }
    const ax = QX - b.x,
      ay = QY - b.y,
      az = QZ - b.z,
      v =
        sVX * nx +
        sVY * ny +
        sVZ * nz -
        (b.vx + b.wy * az - b.wz * ay) * nx -
        (b.vy + b.wz * ax - b.wx * az) * ny -
        (b.vz + b.wx * ay - b.wy * ax) * nz;
    if (v <= 0.05 && d > shoveR * 0.6) return;
    if (v > 0.3) TOYS.load = (TOYS.load || 0) + b.k.m;
    const fresh = !b.awake || clock - b.by > 1.5;
    wake(b, shoveBy);
    if (!b.awake) return;
    if (v > 0.05) {
      const p = ay * nz - az * ny,
        q = az * nx - ax * nz,
        s = ax * ny - ay * nx,
        I = b.I,
        u = I[0] * p + I[1] * q + I[2] * s,
        w = I[1] * p + I[3] * q + I[4] * s,
        t = I[2] * p + I[4] * q + I[5] * s,
        j = (v * 1.12 + 0.15) / (b.im + p * u + q * w + s * t),
        f = j * b.im;
      b.vx += nx * f;
      b.vy += ny * f + (fresh ? Math.min(1.5, v * 0.22) : 0);
      b.vz += nz * f;
      b.wx += u * j;
      b.wy += w * j;
      b.wz += t * j;
      if (v > 1 && fresh) {
        sound(b, v);
        if (shoveBy > 0) counted(b);
      }
      if (v > 2.6 && clock > rippled) {
        rippled = clock + 0.22;
        ripple(b, v);
      }
      hurt(b, v * 0.93);
    }
    const g = Math.min(0.09, shoveR - d) * 0.7,
      l = Math.hypot(nx, nz);
    if (g > 0 && l > 0.2) {
      b.x += (nx / l) * g;
      b.z += (nz / l) * g;
      face(b);
    }
  }
  let rippled = 0;
  function ripple(b, v) {
    const l = Math.hypot(sVX, sVZ) || 1,
      fx = sVX / l,
      fz = sVZ / l,
      k = Math.min(v, 7) * 0.62;
    around(b.x, b.z, 1.7, o => {
      if (!o.awake || o === b) return;
      const dx = o.x - b.x,
        dy = o.y - b.y,
        dz = o.z - b.z,
        d = Math.hypot(dx, dy, dz);
      if (d > 2) return;
      const f = k * (1 - d / 2.4) * (1 + Math.max(0, dy) * 0.3) * Math.min(1.25, 1 / Math.sqrt(o.k.m)),
        side = (dx * fz - dz * fx) * 0.9 + (Math.random() - 0.5) * 0.5;
      o.vx += (fx + fz * side) * f;
      o.vz += (fz - fx * side) * f;
      o.vy += f * 0.4 * Math.max(0, dy + 0.3);
      o.wx += fz * f * 1.1;
      o.wz -= fx * f * 1.1;
    });
  } // a good hit goes through the whole pile
  TOYS.push = (x, y, z, r, vx, vz, vy = 0, h = 1.15, by = clock) => {
    if (!live.length) return;
    shoveX = x;
    shoveY = y;
    shoveZ = z;
    shoveR = r;
    shoveH = h;
    sVX = vx;
    sVY = vy;
    sVZ = vz;
    shoveBy = by;
    around(x, z, r, shove);
    if (broken.length) {
      for (const b of broken) if (!b.gone) smash(b);
      broken.length = 0;
    }
  };
  TOYS.blast = (x, y, z, R, power) => {
    // away from the middle and up; the closest crates break
    const near = [];
    around(x, z, R, b => {
      const d = Math.hypot(b.x - x, b.y - y, b.z - z);
      if (d < R + b.r && !b.gone && b !== hand) near.push(b);
    });
    for (const b of near) {
      const dx = b.x - x,
        dy = b.y - y,
        dz = b.z - z,
        d = Math.hypot(dx, dy, dz) || 0.1,
        f = power * (1 - 0.7 * Math.min(1, d / R)) * Math.min(1.25, 0.8 / Math.sqrt(b.k.m) + 0.25);
      wake(b, clock);
      b.vx += (dx / d) * f;
      b.vy += Math.max(0, dy / d) * f * 0.5 + f * 0.55;
      b.vz += (dz / d) * f;
      b.wx += (dz / d) * f * 1.4;
      b.wz -= (dx / d) * f * 1.4;
      counted(b);
      if (b.kind === "confetti") fuse(b, 0.18 + d * 0.06);
      else if (b.k.tough && d < R * 0.38 && power > 5) broken.push(b);
    }
    for (const b of broken) if (!b.gone) smash(b);
    broken.length = 0;
  };
  TOYS.throwOne = (kind, x, y, z, vx, vy, vz) => {
    if (!KINDS[kind]) return null;
    const b = spawn(kind, x, y, z, vx, vy, vz, 24, clock);
    b.thrown = { x, z, t: clock, rung: 0 };
    return b;
  };

  // groups, for challenges: add({ ..., group }), stand them all up again, count the fallen, take them away
  const ofGroup = (g, fn) => {
      for (const b of all) if (b.home && b.group === g) fn(b);
    },
    unhand = b => {
      if (b === hand) hand = null;
    };
  TOYS.reset = g =>
    ofGroup(g, b => {
      unhand(b);
      goHome(b);
      look = 0;
    });
  TOYS.down = g => {
    let n = 0;
    ofGroup(g, b => {
      if (b.gone || (b.type !== 1 && b.m[4] < 0.75) || Math.hypot(b.x - b.home[0], b.y - b.home[1], b.z - b.home[2]) > 0.6) n++;
    });
    return n;
  };
  TOYS.remove = g =>
    ofGroup(g, b => {
      unhand(b);
      drop(b);
      b.home = b.group = b.set = null;
      b.gone = true;
      (retired[b.kind] || (retired[b.kind] = [])).push(b);
    });

  // ---------- feats worth a word ----------
  const SETS = [],
    RINGS = [],
    recent = [];
  let rampage = -9;
  const cheer = (name, points, x, y, z) => {
    COMBO.add(name, points);
    FX.text(x, y, z, name, "#ffc93c");
    FX.spark(x, y, z, "#ffc93c", 12);
    [784, 988, 1319].forEach((f, i) => tone(f, 0.16, { at: i * 0.07, v: 0.12 }));
  };
  function counted(b) {
    if (b.k.small) return;
    recent.push(clock);
    while (recent[0] < clock - 2) recent.shift();
    if (recent.length >= 10 && clock - rampage > 6) {
      rampage = clock;
      recent.length = 0;
      cheer("Rampage", 200, b.x, b.y + 1, b.z);
    }
  }
  const fallen = b => b.gone || b.m[4] < 0.75 || Math.hypot(b.x - b.home[0], b.z - b.home[2]) > 0.5 || b.home[1] - b.y > 0.22;
  function judge() {
    for (const s of SETS) {
      if (
        s.done ||
        !s.toys.length ||
        !s.toys[0].home ||
        Math.hypot(s.toys[0].home[0] - RIG.position.x, s.toys[0].home[2] - RIG.position.z) > 45
      )
        continue;
      let n = 0,
        mine = false,
        X = 0,
        Y = 0;
      for (const b of s.toys) {
        if (b.by > 0) mine = true;
        if (b.moved && fallen(b)) {
          n++;
          X += b.x;
          Y += b.z;
        }
      }
      if (n && !s.since) s.since = clock;
      if (mine && n >= s.toys.length * (s.part || 0.6)) {
        s.done = true;
        if (!s.quick || clock - s.since < s.quick) cheer(s.name, s.points, X / n, floorAt(X / n, Y / n, 9) + 1.4, Y / n);
        else if (s.late) cheer(s.late[0], s.late[1], X / n, floorAt(X / n, Y / n, 9) + 1.4, Y / n);
      }
    }
  }
  function flight(b) {
    // a thrown thing on its way: rings to go through, and how far it lands
    const T = b.thrown;
    for (const r of RINGS) {
      const s = (b.x - r.x) * r.nx + (b.z - r.z) * r.nz,
        w = (b.px - r.x) * r.nx + (b.pz - r.z) * r.nz;
      if (s * w <= 0 && s !== w && T.rung !== r && Math.hypot((b.x - r.x) * r.nz - (b.z - r.z) * r.nx, b.y - r.y) < r.r - 0.04) {
        T.rung = r;
        FX.ring(r.x, r.y, r.z, "#ffc93c");
        cheer(r.big ? "Through the ring" : "Bullseye", r.big ? 150 : 250, r.x, r.y + r.r + 0.3, r.z);
      }
    }
    if (clock - T.t > 0.25 && b.touch) {
      const d = Math.hypot(b.x - T.x, b.z - T.z);
      b.thrown = null;
      if (d > 13) cheer(`Long throw, ${Math.round(d)} m`, 100 + Math.round(d) * 5, b.x, b.y + 1, b.z);
    }
  }

  // ---------- in the hands: pick up, aim, throw ----------
  let hand = null,
    swing = 0,
    carryW = 0,
    near = null,
    yuzus = 6,
    refill = 0;
  const hasRoom = () => !DRIVE.now && !swimming && !dance.on && !action;
  const inHands = b => (b.type === 1 ? b.r : Math.max(0.1, b.hy)) + 1.21 + rideW * 0.5;
  function pickUp() {
    if (!near || hand || near.gone) return;
    const b = near;
    wake(b, clock);
    unstand(b);
    if (b.awake) awake--;
    b.awake = false;
    b.im = 0;
    b.I = NONE;
    b.moved = true;
    b.life = 0;
    hand = b;
    b.qx = b.qz = 0;
    b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    order = true;
    near = null;
    if (action) act(null);
    tone(330, 0.1, { to: 520, v: 0.13 });
  }
  function letGo(vx, vy, vz) {
    const b = hand;
    hand = null;
    order = true;
    b.fx = b.sx = 1e9;
    wake(b, clock);
    b.vx = vx;
    b.vy = vy;
    b.vz = vz;
    b.wx = vz * 0.8;
    b.wz = -vx * 0.8;
    b.thrown = { x: b.x, z: b.z, t: clock, rung: 0 };
    if (b.set || b.home) b.life = 0;
    else b.life = clock + 24;
    return b;
  }
  function aim(sx, sy, sz, v) {
    // straight ahead, bent towards a good target close to that line
    const c = Math.cos(rotY),
      s = Math.sin(rotY);
    let best = 1.1,
      T = null;
    const look = (x, y, z, k) => {
      const dx = x - sx,
        dz = z - sz,
        d = Math.hypot(dx, dz);
      if (d < 2 || d > 17) return;
      const off = Math.abs(turnTo(rotY, Math.atan2(dx, dz))) * 2.6 + d * 0.02 - k;
      if (off < best) {
        best = off;
        T = [x, y, z, d];
      }
    };
    for (const b of live)
      if (b.k.mark && !b.gone && b !== hand && !(b.moved && fallen(b))) look(b.cx, b.cy, b.cz, b.kind === "confetti" ? 0.1 : 0);
    for (const r of RINGS) look(r.x, r.y, r.z, 0.12);
    if (!T) return [s * v, 4.4, c * v];
    const t = Math.max(0.25, T[3] / v),
      dx = T[0] - sx,
      dz = T[2] - sz;
    rotY = heading = Math.atan2(dx, dz);
    return [dx / t, (T[1] - sy) / t + (G * t) / 2, dz / t];
  }
  function fling() {
    if (!hasRoom() && !hand) return;
    const p = RIG.position;
    if (action) act(null);
    if (!hand) {
      if (yuzus < 1) return tell("More yuzu in a moment");
      yuzus--;
    }
    const from = hand ? inHands(hand) : 1.25 + rideW * 0.5,
      slowly = hand ? clamp(1.15 - hand.k.m * 0.16, 0.7, 1.05) : 1.1,
      v = 12 * slowly,
      x = p.x + Math.sin(rotY) * 0.3,
      y = p.y + from,
      z = p.z + Math.cos(rotY) * 0.3,
      a = hand && hand.k.roll ? [Math.sin(rotY) * 11, 0, Math.cos(rotY) * 11] : aim(x, y, z, v),
      run = Math.max(0, speed - 2) * 0.5;
    a[0] += Math.sin(rotY) * run;
    a[2] += Math.cos(rotY) * run;
    swing = 1;
    hiss(0.12, 0.12, 1400);
    tone(420, 0.12, { to: 210, v: 0.1 });
    if (hand) {
      place(hand, x, hand.k.roll ? p.y + hand.r + 0.1 : y, z, rotY);
      letGo(...a);
    } else TOYS.throwOne("yuzu", x, y, z, ...a);
  }
  let target = false; // something worth throwing at, in front of Emma
  const seek = () => {
    near = null;
    target = false;
    if (hand || !hasRoom() || flying) return;
    const p = RIG.position;
    if (!race.on || (quest.on && quest.on.kind === "pins")) {
      const s = Math.sin(rotY),
        c = Math.cos(rotY),
        good = (x, z) => {
          const a = x - p.x,
            b = z - p.z,
            d = Math.hypot(a, b);
          return d > 2 && d < 12 && a * s + b * c > d * 0.8;
        };
      target = live.some(b => b.k.mark && !b.gone && good(b.cx, b.cz)) || RINGS.some(r => good(r.x, r.z));
    }
    let best = 1.15;
    around(p.x, p.z, 1.2, b => {
      if (!b.k.take || b.gone || (b.k.small && b.kind !== "yuzu" && b.kind !== "slice")) return;
      const d = Math.hypot(b.x - p.x, b.z - p.z) - b.r * 0.5 + Math.abs(b.y - p.y - 0.3) * 0.4;
      if (d < best && Math.abs(b.y - p.y) < 1.5) {
        best = d;
        near = b;
      }
    });
  };
  PAD.add({
    id: "pick",
    text: "Pick up",
    key: "KeyT",
    act: 1,
    when: () => !!near && !hand && !race.on && hasRoom(),
    down: pickUp,
  });
  PAD.add({ id: "throw", text: "Throw", key: "KeyT", act: 2, when: () => !!hand, down: fling });
  PAD.add({
    id: "yuzu",
    text: "Throw",
    key: "KeyT",
    act: 1,
    when: () => !hand && !near && target && !flying && hasRoom(),
    down: fling,
  });
  // Emma's arms: up while he carries, then forward with the throw. The weight comes from here, not from an action
  ACTS.push({
    get a() {
      return Math.max(carryW, swing > 0 ? 1 : 0);
    },
    set a(v) {
      /* set by carryW and swing */
    },
    pose(P, t) {
      if (carryW > 0.002) {
        const o = hand ? clamp(hand.r * 1.2, 0.08, 0.4) : 0.15;
        mixArm(P.arms.L, { sx: -0.25, sz: -2.75 + o, ex: -0.3, ez: -0.25, hy: -1.2, curl: 0.2, thumb: 0.5 }, carryW);
        mixArm(P.arms.R, { sx: -0.25, sz: 2.75 - o, ex: -0.3, ez: 0.25, hy: 1.2, curl: 0.2, thumb: 0.5 }, carryW);
        P.headX -= 0.06 * carryW;
      }
      if (swing > 0) {
        const u = 1 - swing,
          k = Math.min(1, swing * 3.5),
          s = smooth(0, 0.3, u);
        mixArm(
          P.arms.R,
          { sx: lerp(-2.9, -0.55, s), sz: 0.22, ex: lerp(-1, -0.12, s), ez: 0, hy: 0.3, curl: 0.1, thumb: 0.3 },
          k,
        );
        mixArm(P.arms.L, { sx: lerp(-1.1, 0.5, s), sz: -0.35, ex: -0.3, ez: 0 }, k);
        P.twist += lerp(0.35, -0.3, s) * k;
        P.lean += 0.2 * s * k;
      }
    },
  });

  // ---------- one mesh for all of them ----------
  const TW = 512,
    ROWS = 6;
  let mesh = null,
    data = null,
    tex = null,
    ranges = [],
    master = null,
    relist = true;
  const MOVE = `attribute float slot; uniform highp sampler2D uToys; vec4 tq; vec3 toyTurn(vec3 v) { return v + 2. * cross(tq.xyz, cross(tq.xyz, v) + tq.w * v); }
  vec4 toyAt(float row) { return texture2D(uToys, vec2((mod(slot, ${TW}.) + .5) / ${TW}., (floor(slot / ${TW}.) * 3. + row + .5) / ${ROWS}.)); }\n`,
    MOVED = `vec4 tp = toyAt(0.); tq = toyAt(1.); transformed = tp.xyz + toyTurn(transformed * tp.w);\n`;
  const toyMat = worldMaterial(function toys(s) {
    s.uniforms.uToys = { value: tex };
    s.vertexShader =
      MOVE +
      s.vertexShader .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + MOVED)
        .replace("vL = lit.rgb;", "vL = toyAt(2.).rgb;");
  });
  const toyDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  toyDepth.onBeforeCompile = s => {
    s.uniforms.uToys = { value: tex };
    s.vertexShader = MOVE + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + MOVED);
  };
  function makeMesh() {
    // all toys once, each corner marked with its toy's number
    const b = new Builder(),
      n = [];
    ranges = [];
    for (const o of all) {
      const v = b.n,
        i = b.ni;
      b.at(0, 0, 0, 0);
      o.k.draw(b, o.i);
      details[o.kind]?.(b, o.i);
      for (let k = v; k < b.n; k++) n.push(o.slot);
      ranges.push(i, b.ni - i);
    }
    const g = b.geometry();
    g.setAttribute("slot", new THREE.BufferAttribute(Float32Array.from(n), 1));
    master = Uint32Array.from(g.index.array);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(master.length), 1).setUsage(THREE.DynamicDrawUsage));
    if (!tex) {
      data = new Float32Array(TW * ROWS * 4);
      tex = new THREE.DataTexture(data, TW, ROWS, THREE.RGBAFormat, THREE.FloatType);
      tex.minFilter = tex.magFilter = THREE.NearestFilter;
    }
    if (mesh) {
      mesh.geometry.dispose();
      mesh.geometry = g;
    } else {
      mesh = new THREE.Mesh(g, toyMat);
      mesh.customDepthMaterial = toyDepth;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
    stale = false;
    relist = dirty = true;
  }
  const glowC = [0, 0, 0];
  function paint(b, u) {
    // u: how far between the last two steps
    const r = Math.floor(b.slot / TW) * 3,
      o = (r * TW + (b.slot % TW)) * 4,
      q = o + TW * 4,
      l = q + TW * 4,
      v = 1 - u;
    data[o] = b.px * v + b.x * u;
    data[o + 1] = b.py * v + b.y * u;
    data[o + 2] = b.pz * v + b.z * u;
    data[o + 3] = b.s * (b.boom ? 1 + 0.12 * Math.abs(Math.sin(clock * 26)) : 1);
    const s = b.ox * b.qx + b.oy * b.qy + b.oz * b.qz + b.ow * b.qw < 0 ? -v : v,
      x = b.ox * s + b.qx * u,
      y = b.oy * s + b.qy * u,
      z = b.oz * s + b.qz * u,
      w = b.ow * s + b.qw * u,
      k = 1 / Math.hypot(x, y, z, w);
    data[q] = x * k;
    data[q + 1] = y * k;
    data[q + 2] = z * k;
    data[q + 3] = w * k;
    if (b.lit === undefined || Math.abs(b.x - b.lit) > 0.8 || Math.abs(b.z - b.liz) > 0.8) {
      b.lit = b.x;
      b.liz = b.z;
      lampAt(b.x, b.y, b.z, glowC);
      data[l] = glowC[0];
      data[l + 1] = glowC[1];
      data[l + 2] = glowC[2];
    }
  }
  function draw(u) {
    if (stale) makeMesh();
    if (relist) {
      const I = mesh.geometry.index;
      let n = 0;
      for (const b of live) {
        if (b.gone) continue;
        const f = ranges[b.slot * 2],
          c = ranges[b.slot * 2 + 1];
        I.array.set(master.subarray(f, f + c), n);
        n += c;
      }
      I.updateRange.count = n;
      I.needsUpdate = true;
      mesh.geometry.setDrawRange(0, n);
      mesh.visible = n > 0;
      relist = false;
    }
    if (dirty || hand) {
      for (const b of live) if (!b.gone) paint(b, b.awake ? u : 1);
      tex.needsUpdate = true;
      dirty = false;
    }
  }

  // ---------- which toys exist: the ones around Emma ----------
  const drop = b => {
    unstand(b);
    sleep(b);
    unstand(b);
    b.on = false;
    b.away = clock;
    const i = live.indexOf(b);
    if (i >= 0) {
      live[i] = live[live.length - 1];
      live.pop();
    }
    relist = order = true;
  };
  function gatherToys(x, z) {
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i];
      if (b === hand) continue;
      if (b.life && !b.awake && !b.gone && clock > b.life - 0.7) {
        b.life = Math.max(b.life, clock + 0.4);
        stir(b, -9);
      }
      const reach = b.group === null ? NEAR + 7 : FAR;
      if (
        b.home
          ? Math.hypot(b.x - x, b.z - z) > reach && Math.hypot(b.home[0] - x, b.home[2] - z) > reach
          : b.gone || Math.hypot(b.x - x, b.z - z) > NEAR + 7
      ) {
        if (!b.home) b.gone = true;
        drop(b);
      }
    }
    for (const b of all) {
      if (b.on || !b.home) continue;
      const far = Math.hypot(b.home[0] - x, b.home[2] - z),
        back = b.moved && clock - b.away > 15 && (b.group === null || far > FAR);
      if (far > NEAR && !back) continue;
      if (back) {
        goHome(b);
        if (b.set) {
          b.set.done = false;
          b.set.since = 0;
        }
      }
      if (far < (b.group === null || !b.moved ? NEAR : FAR) && (b.group !== null || live.length < MOST)) {
        b.on = true;
        b.lit = undefined;
        live.push(b);
        relist = order = dirty = true;
        if (b.moved && !b.gone) wake(b, -9);
        else stand(b);
      }
    }
  }
  const was = { x: 0, y: 0, z: 0, pal: 0 };
  let left = 0,
    judged = 0;
  function people(dt) {
    // everyone who walks or drives knocks things over
    const p = RIG.position,
      vx = (p.x - was.x) / dt,
      vy = (p.y - was.y) / dt,
      vz = (p.z - was.z) / dt,
      v = Math.hypot(vx, vz);
    was.x = p.x;
    was.y = p.y;
    was.z = p.z;
    if (v < 30 && v > 0.5)
      TOYS.push(p.x, p.y, p.z, riding ? 0.5 : 0.33, vx, vz, flying ? clamp(vy, -3, 3) * 0.4 : 0, riding ? 1.5 : 1.15);
    if (pal.mesh.visible && !riding && pal.v > 0.5)
      TOYS.push(pal.x, pal.y, pal.z, 0.32, Math.sin(pal.ry) * pal.v, Math.cos(pal.ry) * pal.v, 0, 0.7, -9);
    for (const c of CARS)
      if (c.x !== undefined && c.now > 0.4 && Math.hypot(c.x - p.x, c.z - p.z) < NEAR) {
        const s = Math.sin(c.ry),
          q = Math.cos(c.ry);
        for (const o of c.model === "bus" ? [-1.9, 0, 1.9] : [-0.65, 0.65])
          TOYS.push(c.x + s * o, 1, c.z + q * o, c.model === "bus" ? 1.05 : 0.8, s * c.now, q * c.now, 0, 1.3, -9);
      }
    for (const w of WALKERS)
      if (w.pts && w.go > 0.3 && w.x !== undefined && Math.hypot(w.x - p.x, w.z - p.z) < 20)
        TOYS.push(w.x, w.y, w.z, 0.22, Math.sin(w.ry) * w.v, Math.cos(w.ry) * w.v, 0, 1.1, -9);
    if (Math.hypot(ball.vx, ball.vz) > 2) TOYS.push(ball.x, ball.y - 0.1, ball.z, 0.18, ball.vx * 0.8, ball.vz * 0.8, 0, 0.3);
  }
  const ramp = { x: -41, z: 6.4, l: 4.2, h: 1.25 }; // runs towards +z, in the grass before the city
  function launch() {
    // the end of the ramp throws Emma into the air
    const p = RIG.position;
    if (
      !flying &&
      speed > 2.4 &&
      !DRIVE.now &&
      Math.abs(p.x - ramp.x) < 1.1 &&
      p.z > ramp.z + ramp.l - 0.45 &&
      p.z < ramp.z + ramp.l + 0.35 &&
      p.y > 1 + ramp.h * 0.7 &&
      Math.cos(rotY) > 0.6
    ) {
      flying = true;
      vy = 3.6 + speed * 0.36;
      FX.puff(p.x, p.y, p.z, { n: 6, size: 0.25, up: 0.6 });
      FX.kick(6);
      SFX.boing();
    }
    for (const r of RINGS)
      if (r.big) {
        const s = (p.x - r.x) * r.nx + (p.z - r.z) * r.nz;
        if (s * r.s < 0 && Math.abs(s) < 2 && Math.hypot((p.x - r.x) * r.nz - (p.z - r.z) * r.nx, p.y + 0.6 - r.y) < r.r) {
          FX.ring(r.x, r.y, r.z, "#ffc93c");
          cheer("Through the ring", 300, r.x, r.y + r.r + 0.3, r.z);
        }
        r.s = s;
      }
  }
  ON.setup.push(() => {
    for (const [kind, n] of [["plank", 40], ["yuzu", 24], ["slice", 4]])
      for (let i = 0; i < n; i++) (freed[kind] || (freed[kind] = [])).push(add({ kind }));
    makeMesh();
  }); // the pieces of broken toys exist from the start: new ones later mean building the whole mesh again
  ON.put.push(() => {
    look = 0;
    Object.assign(was, RIG.position);
  });
  ON.step.push((dt, t) => {
    if (busy) return;
    const p = RIG.position;
    if ((look -= dt) <= 0) {
      look = 0.25;
      gatherToys(p.x, p.z);
      seek();
      noise = Math.max(0, noise - 2);
      if (yuzus < 6 && (refill += 0.25) > 3) {
        refill = 0;
        yuzus++;
      }
    }
    people(Math.max(dt, 0.004));
    launch();
    if (!awake) clock += dt;
    else {
      left = Math.min(left + dt, LOW && nc > 190 ? 0.02 : awake > CROWD ? 0.034 : 0.05);
      while (left >= STEP_T) {
        left -= STEP_T;
        tick();
      }
      if ((judged -= dt) < 0) {
        judged = 0.2;
        judge();
      }
    }
    swing = Math.max(0, swing - dt * 2.4);
    carryW += ((hand ? 1 : 0) - carryW) * ease(14, dt);
    if (hand) {
      if (DRIVE.now || dance.on || swimming) letGo(0, 0.5, 0);
      else {
        const b = hand,
          y = p.y + inHands(b) + (calm ? 0 : Math.sin(t * 3) * 0.01) - squash * 0.04;
        place(b, p.x + Math.sin(rotY) * 0.04, y, p.z + Math.cos(rotY) * 0.04, rotY);
      }
    }
  });
  ON.draw.push(() => draw(awake ? left / STEP_T : 1));

  // ---------- where they stand ----------
  const setOf = (name, points, o = {}) => {
    const s = { name, points, toys: [], done: false, since: 0, ...o };
    SETS.push(s);
    return s;
  };
  const put1 = (kind, x, z, o = {}) => add({ kind, x, z, ...o });
  function pile(kind, x, z, ry, wide, high, set, { shrink = 0, gap = 0.02, y } = {}) {
    // rows on rows; shrink 1 makes a pyramid
    const k = KINDS[kind],
      w = (k.type ? k.r * 2 : k.hx * 2) + gap,
      Y = y ?? groundH(x, z);
    for (let r = 0; r < high; r++) {
      const n = wide - r * shrink;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * w + (!shrink && r % 2 ? w * 0.06 : 0);
        put1(kind, x + Math.cos(ry) * u, z - Math.sin(ry) * u, {
          ry: ry + (hash2(i + x, r + z) - 0.5) * 0.04,
          y: Y + r * k.hy * 2,
          set,
        });
      }
    }
  }
  const shelf = (x, z, ry, w, h, col, top) => {
    put(x, z, ry, M => {
      M.box(w, h - 0.06, 0.34, col, 0, 0, 0, { shade: 0.8 });
      M.box(w + 0.12, 0.07, 0.44, top, 0, h - 0.07, 0, { shade: 1 });
      for (let i = 1; i < w / 0.5; i++) M.box(0.03, h - 0.1, 0.36, top, -w / 2 + i * 0.5, 0, 0);
    });
    const y = groundH(x, z);
    W3D.block(x, z, w + 0.12, 0.44, ry, y - 0.5, y + h, false);
    return y + h;
  };
  function hoop(x, z, ry, y, r, big) {
    // a ring on a post; things thrown through it count
    const g = groundH(x, z);
    put(x, z, ry, M => {
      const n = big ? 18 : 12,
        t = big ? 0.07 : 0.045;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          c = ((i + 1) / n) * TAU;
        M.beam(
          [Math.cos(a) * r, y + Math.sin(a) * r, 0],
          [Math.cos(c) * r, y + Math.sin(c) * r, 0],
          t,
          i % 2 ? "#ffc93c" : "#ff4f86",
          { glow: NIGHT },
        );
      }
      if (big)
        for (const s of [-1, 1]) {
          M.cyl(0.09, 0.07, y, 6, "#fffdf4", s * (r + 0.1), 0, 0);
          M.blob(0.12, 0.12, 0.12, "#ffc93c", s * (r + 0.1), y, 0);
        }
      else {
        M.cyl(0.05, 0.04, y - r, 6, "#fffdf4", 0, 0, 0);
        M.cyl(0.2, 0.16, 0.06, 8, "#ff4f86", 0, 0, 0);
      }
    });
    if (big) for (const s of [-1, 1]) W3D.round(x + Math.cos(ry) * s * (r + 0.1), z - Math.sin(ry) * s * (r + 0.1), 0.1, y);
    else W3D.round(x, z, 0.08, y - r);
    RINGS.push({ x, z, y: g + y, r, nx: Math.sin(ry), nz: Math.cos(ry), big, s: 0 });
  }
  for (const [x, z] of [[-109, 34.2], [-104.4, 32.4], [-78.6, 14.6], [61.6, -1.2], [-57.4, 0]]) {
    FLATS.push({ x, z, r: 1.7, y: rawHeight(x, z), soft: 4 });
    KEEP.push([x, z, 2]);
  } // level ground under the piles
  for (const q of [
    [-41, 9, 5], [-41, 15, 3], [-107.5, 14.5, 3.4], [-104.2, 15.6, 1.6], [-110.2, 11.2, 2.2], [-145.5, -16.5, 3],
    [-119, -12.4, 2.2], [66.8, -40.2, 1], [64.8, -47, 1], [72.6, -40.6, 1], [75, -40, 1],
  ])
    KEEP.push(q);
  PADS.push([-41, 4, 0]);
  BUILDERS.toys = () => {
    // the village: the first thing in sight is a pyramid of crates
    pile("crate", -109, 34.2, 0.5, 5, 5, setOf("Pyramid flattened", 300), { shrink: 1 });
    put1("confetti", -112.5, 34.9);
    pile("barrel", -104.4, 32.4, 0.95, 3, 3, setOf("Barrels down", 200), { shrink: 1 });
    for (const [x, z, y] of [[-101.7, 31.6, 0], [-101.1, 31.9, 0], [-101.4, 31.75, 0.42]])
      put1("yuzucrate", x, z, { ry: -0.5, y: groundH(-101.4, 31.75) + y });
    put1("yuzucrate", -119.8, 28.6, { ry: 0.4 });
    put1("ball", -109.6, 28.4);
    put1("ball", -114.6, 32.4);
    {
      const s = setOf("Can alley", 200),
        y = shelf(-107.5, 13.4, 0, 3.2, 0.8, "#e9dcbc", "#c4613a");
      pile("can", -108.4, 13.4, 0, 4, 4, s, { shrink: 1, y, gap: 0.015 });
      pile("can", -106.7, 13.4, 0, 3, 3, s, { shrink: 1, y, gap: 0.015 });
    }
    hoop(-104.2, 15.6, 0.5, 1.9, 0.5);
    hoop(-110.2, 11.2, 0.2, 2.5, 0.5);
    // the hill: melons at the top, ready to roll
    for (const [x, z] of [
      [-148.6, -16.2], [-148.5, -17.2], [-148.1, -16.7], [-148.3, -15.7], [-148.7, -18.2], [-147.6, -16.3], [-147.9, -17.6],
      [-147.8, -15.3],
    ])
      put1("melon", x, z, { ry: x * 9 });
    put1("melon", -103.9, 25.7);
    put1("melon", -103.5, 26.2);
    put1("barrel", -151.1, -19);
    put1("barrel", -150.4, -19.3);
    // the pitch and the pond
    put1("giant", -119, -12.4);
    put1("beach", -103.6, -3.2);
    for (let i = 0; i < 6; i++) put1("cone", -121 + i * 1.6, 0.6);
    for (const a of [0.1, -0.5, 1.4]) put1("beach", -138 + Math.cos(a) * 5.5, 12 + Math.sin(a) * 5.5);
    for (const a of [0.45, 0.75, -0.15, -0.85, 1.05]) put1("duck", -138 + Math.cos(a) * 5.5, 12 + Math.sin(a) * 5.5, { ry: a });
    // along the way to the city
    pile("crate", -78.6, 14.6, 0.5, 3, 3, setOf("Pyramid flattened", 200), { shrink: 1 });
    put1("beach", -66.4, 10.6);
    pile("barrel", -57.4, 0, -0.25, 2, 2, null, { shrink: 1 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if (s < 0 || i !== 3) put1("cone", -46.6 + i * 1.9, s * 2.7 + 0.2);
    // the ramp and its ring
    {
      const { x, z, l, h } = ramp,
        n = 14;
      put(
        x,
        z,
        0,
        M => {
          for (let i = 0; i < n; i++) {
            const y = h * ((i + 1) / n) ** 1.3;
            M.box(2, y, l / n + 0.005, i % 2 ? "#ff8a4f" : "#ffc93c", 0, 0, (l / n) * (i + 0.5), { shade: 0.8 });
          }
          for (const s of [-1, 1]) M.beam([s * 1.04, 0.06, 0], [s * 1.04, h + 0.06, l], 0.05, "#fffdf4");
        },
        null,
        1,
      );
      for (let i = 0; i < n; i++) {
        const top = 1 + h * ((i + 1) / n) ** 1.3;
        W3D.plat(x, z + (l / n) * (i + 0.5), 2, l / n, 0, top);
        W3D.block(x, z + (l / n) * (i + 0.5), 2, l / n, 0, 0, top, false);
      }
      hoop(x, z + l + 4.4, 0, 3.1, 1.45, true);
    }
    // the city: a line of dominoes round the plaza, with a surprise at the end
    {
      const s = setOf("Domino run", 500, { part: 0.95 }),
        P = [];
      let x = -20.6,
        z = -5.2,
        a = Math.PI;
      const n = 46,
        step = 0.5;
      for (let i = 0; i < n; i++) {
        P.push([x, z, a]);
        if (z < -11 && a > Math.PI / 2 + 0.01) a = Math.max(Math.PI / 2, a - 0.25);
        x += Math.sin(a) * step;
        z += Math.cos(a) * step;
      }
      P.forEach(([x, z, a], i) => put1("domino", x, z, { ry: a, set: s, i }));
      put1("confetti", x + 0.3, z);
    }
    {
      const x = 24.9;
      put(
        x,
        -7.4,
        0,
        M => {
          M.floor(1.7, 10.4, "#d9a45f", 0, 0.04, 0);
          for (let i = 0; i < 5; i++) M.floor(0.025, 10.4, "#b98450", -0.56 + i * 0.28, 0.046, 0);
          for (const s of [-1, 1]) M.box(0.14, 0.1, 10.4, "#ff4f86", s * 0.92, 0, 0, { shade: 1 });
          M.floor(1.7, 0.1, "#e0403a", 0, 0.048, 4.4);
          for (let i = -1; i < 2; i++) chevron(M, i * 0.4, 0.05, 2.6 - Math.abs(i) * 0.3, Math.PI, 0.14, "#14353f", 0);
        },
        null,
        1,
      );
      const s = setOf("Strike", 300, { part: 1, quick: 5, late: ["All pins down", 120] });
      for (let r = 0; r < 4; r++)
        for (let i = 0; i <= r; i++) put1("pin", x + (i - r / 2) * 0.36, -10.7 - r * 0.32, { y: 1.04, set: s });
      for (let i = 0; i < 3; i++) put1("bowl", x - 1.4, -2 - i * 0.5, { i });
    }
    pile("tyre", 17.4, -9.4, 0, 1, 6, setOf("Tyre tower", 200));
    pile("tyre", 18.5, -8.8, 0, 1, 4, null);
    pile("tyre", 18.3, -10.1, 0, 1, 3, null);
    pile("crate", 18.2, 10.8, 0.1, 4, 4, setOf("Pyramid flattened", 250), { shrink: 1 });
    put1("confetti", 16.2, 12.4);
    {
      const s = setOf("Can alley", 200),
        y = shelf(-22, 11.2, 0.9, 2.2, 0.8, "#8fc0b4", "#fffdf4");
      pile("can", -22, 11.2, 0.9, 5, 4, s, { shrink: 1, y, gap: 0.015 });
    }
    hoop(8.4, 3.9, 1.2, 2.2, 0.5);
    put1("beach", -4.4, 3.4);
    put1("ball", 6, 4.6);
    for (let i = 0; i < 7; i++) put1("duck", -16.4 + i * 0.55, -10.4 + Math.sin(i) * 0.15, { ry: 1.57 });
    for (let i = 0; i < 6; i++) put1("cone", 19 + i * 2, 28.6 + (i % 2) * 0.5);
    // the pier: beach balls on the sand and in the water
    for (const [x, z] of [[72.6, -40.6], [66.8, -40.2], [75.4, -40], [64.8, -47], [74.6, -48.4], [-62.8, 54.6]])
      put1("beach", x, z);
    pile("crate", 61.6, -1.2, -0.4, 3, 3, setOf("Pyramid flattened", 200), { shrink: 1 });
    put1("melon", 73, -42.8);
    put1("melon", 72.4, -43.1);
    // Tokyo: boxes in the alleys, lanterns, ducks and a shelf of cans
    pile("box", 114.2, -0.7, 0, 4, 5, setOf("Box wall", 250));
    pile("box", 89.6, 7.5, 0, 5, 4, setOf("Box wall", 250), { shrink: 1 });
    pile("box", 115.6, 19.9, 0.3, 4, 4, setOf("Box wall", 250), { shrink: 1 });
    pile("box", 144.6, 9.2, 1.2, 3, 5, setOf("Box wall", 250));
    put1("confetti", 113.6, 7.5);
    put1("confetti", 105.2, -5.2);
    {
      const s = setOf("Can alley", 200),
        y = shelf(125.6, 0.2, 0, 2, 0.8, "#3a2f6b", "#ff6fb5");
      pile("can", 125.6, 0.2, 0, 6, 4, s, { shrink: 1, y, gap: 0.015 });
    }
    hoop(130.6, 7.2, 1.57, 2.2, 0.5);
    for (let i = 0; i < 8; i++) put1("duck", 135 + i * 0.55, 7, { ry: 1.57 });
    const cy = 3;
    pile("barrel", 158.6, 10.3, 0, 3, 3, setOf("Barrels down", 200), { shrink: 1, y: cy });
    [[153.4, -0.6], [154.2, -1.4], [152.9, 8.8], [153.7, 8.2], [157.8, -1.6]].forEach(([x, z], i) => put1("lantern", x, z, { y: cy, i }));
    [[86.6, 0.7], [96.4, 0.7], [109.2, 7.2], [128.8, 0.7]].forEach(([x, z], i) => put1("lantern", x, z, { i }));
    for (const [k, n] of [["plank", 30], ["yuzu", 20], ["slice", 8]]) {
      freed[k] = [];
      for (let i = 0; i < n; i++) freed[k].push(add({ kind: k }));
    } // spare pieces for things that break
  };
}
