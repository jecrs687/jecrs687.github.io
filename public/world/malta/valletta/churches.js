// The two churches of Valletta's skyline: the oval dome of Our Lady of Mount
// Carmel and the spire of St Paul's Anglican Cathedral. Plans come from the
// OpenStreetMap outlines (ODbL); heights are measured on open photographs
// taken along both axes of the dome (see docs/MALTA-PHOTOS.md).
"use strict";
const vallettaChurches = (() => {
  const CARMEL = 15028299,
    PAUL = 15028071;
  const stone = "#dfbd86",
    pale = "#ecd3a4",
    dark = "#3b3a38",
    lead = "#d3c7ab";
  // Oval rings: [growth in metres, height, shade], or scaled when s is set.
  function oval(m, a, b, rings, n, color, tag, scaled = false) {
    const [r, g, l] = rgbOf(color);
    for (let k = 1; k < rings.length; k++) {
      m.room(n * 2 + 2, n * 6);
      const f = m.n;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * TAU,
          c = Math.cos(t),
          s = Math.sin(t);
        for (const [o, y, q = 1] of [rings[k - 1], rings[k]])
          m.v(scaled ? c * a * o : c * (a + o), y, scaled ? s * b * o : s * (b + o), r * q, g * q, l * q, tag);
      }
      for (let i = 0; i < n; i++) {
        const p = f + i * 2;
        m.t(p, p + 1, p + 2);
        m.t(p + 2, p + 1, p + 3);
      }
    }
  }
  // Point on the oval and the direction a flat panel there has to face.
  const on = (a, b, t, o = 0) => {
    const c = Math.cos(t),
      s = Math.sin(t),
      nx = c / a,
      nz = s / b,
      l = Math.hypot(nx, nz);
    return [c * a + (nx / l) * o, s * b + (nz / l) * o, Math.atan2(nx, nz)];
  };
  function arch(m, w, h, x, y, z, ry, color, near, frame = pale) {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      at = (u, d) => [x + c * u + s * d, z - s * u + c * d];
    const [px, pz] = at(0, 0.03);
    m.pane(w, h - w / 2, color, px, y, pz, { ry, trim: 3 });
    const [r, g, b] = rgbOf(color),
      n = near ? 8 : 4,
      q = m.n;
    m.room(n + 2, n * 3);
    {
      const [e, f] = at(0, 0.03);
      m.v(e, y + h - w / 2, f, r, g, b, 24);
    }
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI,
        [e, f] = at((Math.cos(t) * w) / 2, 0.03);
      m.v(e, y + h - w / 2 + (Math.sin(t) * w) / 2, f, r, g, b, 24);
    }
    for (let i = 1; i <= n; i++) m.t(q, q + i, q + i + 1);
    if (!near) return;
    for (const e of [-1, 1]) {
      const [u, v] = at(e * (w / 2 + 0.12), 0.06);
      m.box(0.2, h - w / 2, 0.2, frame, u, y, v, { ry, trim: 3 });
    }
    for (let i = 0; i < n; i++) {
      const p = (i / n) * Math.PI,
        t = ((i + 1) / n) * Math.PI,
        R = w / 2 + 0.12,
        [u, v] = at(Math.cos(p) * R, 0.08),
        [e, f] = at(Math.cos(t) * R, 0.08);
      m.beam([u, y + h - w / 2 + Math.sin(p) * R, v], [e, y + h - w / 2 + Math.sin(t) * R, f], 0.11, frame, { glow: 24 });
    }
    const [u, v] = at(0, 0.1);
    m.box(w + 0.6, 0.18, 0.3, frame, u, y - 0.18, v, { ry, trim: 3 });
  }
  function balusters(m, p, q, y, near) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]),
      ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]),
      x = (p[0] + q[0]) / 2,
      z = (p[1] + q[1]) / 2;
    m.box(len + 0.1, 0.14, 0.3, pale, x, y + 0.82, z, { ry, trim: 3 });
    if (!near) return;
    m.box(len + 0.1, 0.12, 0.32, pale, x, y, z, { ry, trim: 3 });
    const n = Math.max(2, Math.round(len / 0.42));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        u = lerp(p[0], q[0], t),
        v = lerp(p[1], q[1], t);
      m.cyl(0.05, 0.1, 0.36, 5, pale, u, y + 0.12, v, { cap: false });
      m.cyl(0.1, 0.05, 0.36, 5, pale, u, y + 0.46, v, { cap: false });
    }
  }
  function column(m, x, y, z, r, h, near) {
    m.cyl(r * 1.25, r * 1.2, 0.3, near ? 14 : 8, pale, x, y, z, { glow: 24 });
    m.cyl(r, r * 0.85, h - 0.75, near ? 16 : 8, stone, x, y + 0.3, z, { glow: 24, cap: false });
    m.box(r * 2.5, 0.18, r * 2.2, pale, x, y + h - 0.2, z, { trim: 3 });
    if (near)
      for (const e of [-1, 1])
        for (const d of [-1, 1])
          m.cyl(r * 0.3, r * 0.3, 0.26, 8, pale, x + e * r * 0.95, y + h - 0.46, z + d * r * 0.8, { glow: 24 });
    else m.box(r * 2.3, 0.3, r * 2, pale, x, y + h - 0.48, z, { trim: 3 });
  }

  // ---------- Our Lady of Mount Carmel: 46 x 24 m, 62 m to the cross ----------
  const BODY = 22.4,
    A = 14.2,
    B = 11.6;
  function carmel(m, near) {
    const L = 46.2,
      W = 23.8,
      n = near ? 56 : 28;
    m.box(L, BODY + 3, W, stone, 0, -3, 0, { trim: 1, shade: 0.9 });
    m.box(L + 0.7, 0.5, W + 0.7, pale, 0, BODY - 1.7, 0, { trim: 3 });
    m.box(L + 1.1, 0.35, W + 1.1, pale, 0, BODY - 1.2, 0, { trim: 3 });
    m.box(L, 0.9, W, stone, 0, BODY, 0, { trim: 3 });
    // Long sides: giant pilasters and two rows of windows.
    for (const e of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const x = -L / 2 + 3 + i * 5.75,
          z = e * (W / 2 + 0.12),
          ry = e > 0 ? 0 : Math.PI;
        m.box(1.1, BODY - 1.7, 0.42, pale, x - 2.4, 0, z, { trim: 3 });
        arch(m, 1.7, 3.9, x + 0.4, 12.2, (e * W) / 2, ry, dark, near);
        if (i % 3 === 1) m.pane(1.5, 2.9, "#4a3a2a", x + 0.4, 0, z, { ry, trim: 2 });
        else if (near) m.pane(1.2, 1.7, "#3f4a50", x + 0.4, 5.2, z, { ry, trim: 5 });
      }
    // Front on Old Theatre Street: four giant columns, a deep arched door
    // with its cartouche, side doors under lunettes, a stepped attic.
    const X = -L / 2,
      ry = -Math.PI / 2;
    m.box(0.9, 1.1, W, pale, X - 0.5, 0, 0, { trim: 3 });
    m.box(1.3, 1.9, W - 1, pale, X - 0.55, BODY - 4.4, 0, { trim: 3 });
    m.box(1.8, 0.4, W, pale, X - 0.7, BODY - 2.6, 0, { trim: 3 });
    m.box(1.2, 3.2, 12, stone, X + 0.4, BODY, 0, { trim: 1 });
    m.box(1.7, 0.4, 12.6, pale, X + 0.3, BODY + 3.2, 0, { trim: 3 });
    for (const z of [-8.6, -4.3, 4.3, 8.6]) column(m, X - 0.75, 1.1, z, 0.72, BODY - 5.5, near);
    arch(m, 4, 8.6, X - 0.06, 0, 0, ry, "#33291f", near);
    m.pane(3, 5.2, "#4b3625", X - 0.14, 0, 0, { ry, trim: 2 });
    arch(m, 2.4, 4.2, X - 0.06, 11.4, 0, ry, dark, near);
    for (const z of [-6.45, 6.45]) {
      arch(m, 2.1, 5.2, X - 0.06, 0, z, ry, "#3d2f24", near);
      arch(m, 1.6, 3.4, X - 0.06, 9.6, z, ry, dark, near);
    }
    if (near) {
      m.blob(0.9, 1.1, 0.35, pale, X - 0.35, 9.2, 0, { rough: 0.2 });
      for (const e of [-1, 1]) m.blob(0.4, 0.55, 0.25, pale, X - 0.3, 8.9, e * 1.2, { rough: 0.2 });
      for (let k = 0; k < 3; k++) m.box(0.4, 0.16, 6 - k * 0.7, pale, X - 1.3 + k * 0.4, 0.02 + k * 0.16, 0, { trim: 3 });
    }
    // Drum: twenty-four arched windows between half columns.
    const y = BODY + 0.6;
    oval(
      m,
      A,
      B,
      [
        [0.5, y - 1, 0.85], [0.5, y + 0.6, 1], [0, y + 0.6, 1], [0, y + 8.6, 1], [0.5, y + 8.8, 1.03], [0.75, y + 9.3, 1.05],
        [0.75, y + 9.6, 1.05], [-0.5, y + 9.65, 0.95],
      ],
      n,
      stone,
      24,
    );
    const N = 24;
    for (let i = 0; i < N; i++) {
      const t = ((i + 0.5) / N) * TAU,
        [x, z, ry] = on(A, B, t);
      arch(m, 1.35, 4.4, x, y + 2, z, ry, "#33353a", near);
      const [u, v, q] = on(A, B, (i / N) * TAU, 0.12);
      if (near) m.cyl(0.3, 0.27, 7.6, 8, pale, u, y + 0.7, v, { glow: 24, cap: false });
      else m.box(0.6, 7.7, 0.4, pale, u, y + 0.7, v, { ry: q, trim: 3 });
    }
    const M = near ? 48 : 16;
    for (let i = 0; i < M; i++) balusters(m, on(A, B, (i / M) * TAU, 0.45), on(A, B, ((i + 1) / M) * TAU, 0.45), y + 9.65, near);
    // Ribbed shell in grey weathered stone.
    const base = y + 9.7,
      rise = 12.1,
      arc = [];
    for (let k = 0; k <= (near ? 12 : 7); k++) {
      const t = (k / (near ? 12 : 7)) * 1.235;
      arc.push([Math.cos(t) * 0.955, base + Math.sin(t) * rise, 0.86 + (0.16 * k) / (near ? 12 : 7)]);
    }
    oval(m, A, B, arc, n, lead, 24, true);
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      for (let k = 1; k < arc.length; k += 1) {
        const p = arc[k - 1],
          q = arc[k];
        m.beam(
          [c * (A * p[0] + 0.03), p[1], s * (B * p[0] + 0.03)],
          [c * (A * q[0] + 0.03), q[1], s * (B * q[0] + 0.03)],
          near ? 0.17 : 0.2,
          "#ddd0b0",
          { glow: 24 },
        );
      }
    }
    // Lantern, its curved cap, ball and cross.
    const top = base + Math.sin(1.235) * rise,
      R = 3.3,
      s = near ? 16 : 8;
    m.cyl(4.7, 4.8, 1, s, pale, 0, top - 0.5, 0, { glow: 24 });
    for (let i = 0; i < 8; i++) balusters(m, on(4.5, 4.5, (i / 8) * TAU), on(4.5, 4.5, ((i + 1) / 8) * TAU), top + 0.5, near);
    m.cyl(R, R, 7, s, stone, 0, top + 0.5, 0, { glow: 24 });
    for (let i = 0; i < 8; i++) {
      const [x, z, ry] = on(R, R, ((i + 0.5) / 8) * TAU);
      arch(m, 1.05, 4.6, x, top + 1.5, z, ry, "#33353a", near);
      const [u, v] = on(R, R, (i / 8) * TAU, 0.2);
      m.cyl(0.34, 0.3, 6.6, near ? 8 : 5, pale, u, top + 0.6, v, { glow: 24, cap: false });
    }
    m.cyl(3.7, 4.1, 0.7, s, pale, 0, top + 7.4, 0, { glow: 24 });
    let r0 = 3.4,
      h0 = top + 8.1;
    for (const [r1, h1] of [[3, 0.9], [2.2, 1.5], [1.15, 2], [0.8, 3]]) {
      m.cyl(r0, r1, top + 8.1 + h1 - h0, s, lead, 0, h0, 0, { glow: 24 });
      r0 = r1;
      h0 = top + 8.1 + h1;
    }
    m.blob(0.85, 0.85, 0.85, pale, 0, h0 + 0.7, 0, { glow: 24, rough: 0 });
    m.box(0.26, 2.8, 0.26, "#8d8064", 0, h0 + 1.3, 0);
    m.box(0.26, 0.26, 1.5, "#8d8064", 0, h0 + 2.9, 0);
    // Bell tower behind the dome: two open storeys.
    const tx = 19.2,
      tz = -8.1;
    let h = BODY;
    for (const [w, e] of [[7.2, 8.2], [6.7, 7.4]]) {
      m.box(w, e, w, stone, tx, h, tz, { trim: 1 });
      m.box(w + 0.8, 0.5, w + 0.8, pale, tx, h + e - 0.5, tz, { trim: 3 });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        arch(m, 2.3, 5.2, tx + (Math.sin(a) * w) / 2, h + 1.2, tz + (Math.cos(a) * w) / 2, a, "#4a4338", near);
        if (near)
          for (const d of [-1, 1])
            m.box(
              0.7,
              e - 0.6,
              0.24,
              pale,
              tx + Math.sin(a) * (w / 2 + 0.06) + Math.cos(a) * d * (w / 2 - 0.5),
              h,
              tz + Math.cos(a) * (w / 2 + 0.06) - Math.sin(a) * d * (w / 2 - 0.5),
              { ry: a, trim: 3 },
            );
      }
      h += e;
    }
  }

  // ---------- St Paul's Anglican Cathedral: 48 x 32 m ----------
  // Local +x looks onto Independence Square; y=0 is the level of the square.
  function paul(m, near, foot = -9) {
    const X = 24.2,
      W = 30.6,
      H = 14.6;
    m.box(X * 2 - 5, H - foot, W, stone, -2.5, foot, 0, { trim: 1, shade: 0.9 });
    m.box(X * 2 - 4.2, 0.5, W + 0.8, pale, -2.5, H - 2.6, 0, { trim: 3 });
    m.box(X * 2 - 3.8, 0.6, W + 1.2, pale, -2.5, H - 0.7, 0, { trim: 3 });
    // Low lead roof behind the parapet.
    {
      const [r, g, b] = rgbOf("#5b6268"),
        f = m.n,
        x0 = -X + 0.6,
        x1 = X - 5.6,
        w = W / 2 - 1.4;
      m.room(6, 24);
      for (const x of [x0, x1]) {
        m.v(x, H + 0.1, -w, r, g, b, 24);
        m.v(x, H + 3.6, 0, r * 1.06, g * 1.06, b * 1.06, 24);
        m.v(x, H + 0.1, w, r, g, b, 24);
      }
      m.t(f, f + 1, f + 3);
      m.t(f + 3, f + 1, f + 4);
      m.t(f + 1, f + 2, f + 4);
      m.t(f + 4, f + 2, f + 5);
      m.t(f, f + 2, f + 1);
      m.t(f + 3, f + 4, f + 5);
    }
    for (const e of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = -X + 2 + i * 4.9,
          z = e * (W / 2 + 0.14),
          ry = e > 0 ? 0 : Math.PI;
        m.box(1, H - 2.6, 0.5, pale, x - 1.4, 0, z, { trim: 3 });
        if (i < 8) {
          m.pane(1.6, 3.2, "#46525a", x + 1.05, 7, z, { ry, trim: 5 });
          if (near) {
            m.box(2.2, 0.25, 0.4, pale, x + 1.05, 10.3, z, { trim: 3 });
            m.box(2, 0.18, 0.36, pale, x + 1.05, 6.8, z, { trim: 3 });
            m.pane(1.3, 1.9, "#4a4034", x + 1.05, 2.2, z, { ry, trim: 2 });
          }
        }
      }
    // Portico: six Ionic columns, inscribed frieze and pediment.
    const P = X - 4.6,
      w = 22.4;
    m.box(5.2, 1.1 - foot * 0.2, w + 1.2, pale, X - 2.2, foot * 0.2, 0, { trim: 3 });
    for (let k = 0; k < 5; k++) m.box(0.42, 1.1 - k * 0.22, w - 2, pale, X + 0.6 + k * 0.42, -0.02, 0, { trim: 3 });
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * 4.1;
      column(m, X - 0.7, 1.1, z, 0.62, 9.6, near);
      m.box(0.4, 9.6, 1.1, pale, P + 0.1, 1.1, z, { trim: 3 });
    }
    m.box(5.4, 1.7, w, stone, X - 2.3, 10.7, 0, { trim: 3 });
    m.box(5.9, 0.4, w + 0.7, pale, X - 2.3, 12.4, 0, { trim: 3 });
    if (near) for (let i = 0; i < 40; i++) m.box(0.2, 0.24, 0.28, pale, X + 0.5, 12.16, (i - 19.5) * 0.56, { trim: 3 });
    {
      const f = m.n,
        h = 4.3,
        [r, g, b] = rgbOf(stone),
        [u, v, q] = rgbOf("#8b806c"),
        z = w / 2 + 0.3;
      m.room(9, 24);
      for (const x of [X + 0.1, P - 0.6]) {
        m.v(x, 12.8, -z, r, g, b, 24);
        m.v(x, 12.8 + h, 0, r, g, b, 24);
        m.v(x, 12.8, z, r, g, b, 24);
      }
      m.t(f, f + 1, f + 2);
      m.t(f + 3, f + 5, f + 4);
      const k = m.n;
      m.room(6, 12);
      for (const x of [X + 0.75, P - 0.6]) {
        m.v(x, 12.85, -z - 0.3, u, v, q, 24);
        m.v(x, 13.1 + h, 0, u, v, q, 24);
        m.v(x, 12.85, z + 0.3, u, v, q, 24);
      }
      m.t(k, k + 3, k + 1);
      m.t(k + 1, k + 3, k + 4);
      m.t(k + 1, k + 4, k + 2);
      m.t(k + 2, k + 4, k + 5);
      for (const e of [-1, 1]) m.beam([X + 0.45, 12.95, e * z], [X + 0.45, 13 + h, 0], 0.24, pale, { glow: 24 });
    }
    for (const z of [-4.1, 4.1]) {
      m.pane(1.9, 4.2, "#24352e", P + 0.36, 1.1, z, { ry: Math.PI / 2, trim: 2 });
      m.box(0.5, 0.3, 2.8, pale, P + 0.5, 5.4, z, { trim: 3 });
      for (const e of [-1, 1]) m.box(0.3, 4.2, 0.35, pale, P + 0.4, 1.1, z + e * 1.15, { trim: 3 });
      if (near)
        (m.beam([P + 0.6, 5.8, z - 1.4], [P + 0.6, 6.5, z], 0.13, pale, { glow: 24 }),
          m.beam([P + 0.6, 5.8, z + 1.4], [P + 0.6, 6.5, z], 0.13, pale, { glow: 24 }));
    }
    // Railing with stone piers along the square.
    if (near)
      for (let i = -3; i < 3; i++) {
        const z = i * 4.4 + 2.2;
        if (i === -1 || i === 0) continue;
        for (let k = 0; k < 16; k++) m.cyl(0.014, 0.014, 1.2, 4, "#23282a", X + 4.2, 0.1, z - 2.1 + k * 0.28, { cap: false });
        for (const h of [0.2, 1.15]) m.box(0.05, 0.05, 4.4, "#23282a", X + 4.2, h, z);
        m.box(0.5, 1.5, 0.5, pale, X + 4.2, 0, z - 2.2, { trim: 3 });
      }
    // Tower beside the west end, down on the Marsamxett side.
    const tx = -18.5,
      tz = -23.6,
      q = (w, h, y, c = stone, trim = 1, o = {}) => m.box(w, h, w, c, tx, y, tz, { trim, ...o }),
      at = (a, d, y, f) => f(tx + Math.sin(a) * d, y, tz + Math.cos(a) * d, a);
    q(12.2, 12.6, foot - 3, stone, 1, { tx: 0.86, tz: 0.86 });
    q(10.9, 0.5, foot + 9.4, pale, 3);
    q(10.2, 14.4, foot + 9.6, stone, 1, { tx: 0.95, tz: 0.95 });
    let y = foot + 24;
    q(10.6, 0.5, y, pale, 3);
    q(11, 0.4, y + 0.5, pale, 3);
    q(9.1, 4, y + 0.9, stone, 3);
    q(9.8, 0.45, y + 4.8, pale, 3);
    q(8.7, 8.4, y + 5.2, stone, 1);
    q(9.4, 0.6, y + 13.2, pale, 3);
    q(10, 0.45, y + 13.8, pale, 3);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      at(a, 5, foot + 10.8, (u, h, v) => arch(m, 2.9, 7.2, u, h, v, a, "#8f7a55", near));
      at(a, 5.03, foot + 11.3, (u, h, v) => arch(m, 1.2, 3.1, u, h, v, a, "#465058", near));
      at(a, 4.95, foot + 20, (u, h, v) => {
        m.pane(1.3, 1.3, dark, u, h, v, { ry: a, trim: 3 });
      });
      if (near)
        at(a, 5.6, foot + 10.2, (u, h, v) => {
          m.box(3.8, 0.3, 1.2, pale, u, h, v, { ry: a, trim: 3 });
          for (let k = 0; k < 6; k++) {
            const o = (k - 2.5) * 0.66;
            m.box(0.3, 0.8, 0.9, pale, u + Math.cos(a) * o, h - 0.8, v - Math.sin(a) * o, { ry: a, trim: 3 });
            m.cyl(
              0.09,
              0.09,
              0.8,
              6,
              pale,
              u + Math.cos(a) * o + Math.sin(a) * 0.4,
              h + 0.3,
              v - Math.sin(a) * o + Math.cos(a) * 0.4,
            );
          }
          m.box(3.8, 0.16, 0.3, pale, u + Math.sin(a) * 0.4, h + 1.1, v + Math.cos(a) * 0.4, { ry: a, trim: 3 });
        });
      at(a, 4.58, y + 1.5, (u, h, v) => {
        m.pane(2.7, 2.7, pale, u, h, v, { ry: a, trim: 3 });
        m.pane(1.9, 1.9, "#d3bd90", u + Math.sin(a) * 0.04, h + 0.4, v + Math.cos(a) * 0.04, { ry: a, trim: 3 });
      });
      at(a, 4.36, y + 6.2, (u, h, v) => arch(m, 1.9, 5.2, u, h, v, a, "#6d4b30", near));
      for (const d of [-1, 1])
        for (const o of [3.9, 2.7])
          at(a, 4.42, y + 5.3, (u, h, v) =>
            m.box(0.7, 7.9, 0.24, pale, u + Math.cos(a) * d * o, h, v - Math.sin(a) * d * o, { ry: a, trim: 3 }),
          );
      const c = a + Math.PI / 4;
      at(c, 5.7, y + 14.2, (u, h, v) => {
        m.box(1.5, 1.6, 1.5, pale, u, h, v, { trim: 3 });
        m.cyl(0.65, 0.1, 1.9, 6, stone, u, h + 1.6, v, { glow: 24 });
      });
      for (const d of [-1, 0, 1])
        at(a, 4.6, y + 14.25, (u, h, v) =>
          m.box(1.4, 0.9, 0.35, pale, u + Math.cos(a) * d * 1.9, h, v - Math.sin(a) * d * 1.9, { ry: a, trim: 3 }),
        );
    }
    // Octagonal spire with a slight swell, small lights on alternate faces.
    m.cyl(3.7, 3.35, 1.6, 8, stone, tx, y + 14.2, tz, { glow: 24 });
    m.cyl(3.35, 0.16, 20.6, 8, "#d8bd8c", tx, y + 15.8, tz, { glow: 24 });
    m.cyl(0.2, 0.05, 1, 6, "#6d6552", tx, y + 36.2, tz);
    for (const [h, d] of [[2, 2.86], [7, 2.1], [12, 1.33]])
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.25) * Math.PI) / 2;
        at(a, d + 0.08, y + 15.8 + h, (u, b, v) => {
          m.pane(0.9 - h * 0.03, 1.1 - h * 0.03, pale, u, b, v, { ry: a, trim: 3 });
          m.pane(0.42, 0.6, dark, u + Math.sin(a) * 0.05, b + 0.25, v + Math.cos(a) * 0.05, { ry: a, trim: 3 });
        });
      }
  }
  const C = [42679.75, 22177.65, Math.atan2(27.6, 37)],
    S = [42653.5, 22122.8, Math.atan2(29.5, 39)];
  const spot = ([x, z, ry], u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
  let levels;
  function level() {
    if (!levels) {
      const c = groundH(...spot(C, -25, 0)),
        s = groundH(...spot(S, 27, 0));
      levels = [c, s, groundH(...spot(S, -18.5, -30)) - s];
    }
    return levels;
  }
  function build() {
    const [c, s, foot] = level();
    W3D.put(
      C[0],
      C[1],
      m => carmel(m, true),
      m => carmel(m, false),
      { ry: C[2], y: c },
    );
    W3D.put(
      S[0],
      S[1],
      m => paul(m, true, foot),
      m => paul(m, false, foot),
      { ry: S[2], y: s },
    );
    W3D.block(...spot(S, -18.5, -23.6), 11.4, 11.4, S[2], s + foot - 4, s + foot + 40);
  }
  return { build, draw: f => f.id === CARMEL || f.id === PAUL, parts: { arch, balusters } };
})();
