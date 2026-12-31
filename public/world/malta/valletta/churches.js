// Below: Republic Street and its squares (republicStreet). Here: the two churches of Valletta's skyline, the oval dome of Our Lady of Mount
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

// Republic Street (Triq ir-Repubblika) and its squares, from City Gate to the Main Guard: Parliament, the ruins of the
// Royal Opera House, the churches, the courts, the library, the palace and what stands between them. Outlines come from
// OpenStreetMap (ODbL), heights and positions from the survey and aerial photo of 2018, fronts from open photographs
// (docs/MALTA-VALLETTA.md). `shells` are mapped buildings with a wall of their own, `gone` outlines that are drawn whole here.
const republicStreet = (() => {
  const both = [-1, 1];
  const stone = "#e0c08c",
    pale = "#ecd7ad",
    shade = "#c9a870",
    white = "#f0ebdf",
    dark = "#33383a",
    green = "#23443a",
    iron = "#25282b",
    wood = "#6b4a30",
    lead = "#8d8f8c";
  // Lowest x and z of the outline: [height of the crest, colour of the wall, storeys on the sides that have no front of their own]
  const shells = new Map([
    ["42455.0,22536.2", [67.2, stone, 4]],
    ["42366.3,22529.0", [66.5, stone, 4]],
    ["42532.1,22526.5", [60.2, stone, 0]],
    ["42521.2,22469.9", [58.6, "#d9b77f", 0]],
    ["42553.9,22456.4", [61.4, stone, 3]],
    ["42643.5,22404.4", [59.2, stone, 4]],
    ["42650.1,22385.0", [59.4, stone, 4]],
    ["42667.2,22364.2", [59.4, stone, 4]],
    ["42772.4,22382.0", [67.4, stone, 0]],
    ["42779.2,22399.1", [66.8, stone, 3]],
    ["42796.9,22390.5", [66.8, stone, 3]],
    ["42779.3,22336.8", [59.4, pale, 2]],
    ["42784.1,22330.2", [58.6, pale, 2]],
    ["42796.1,22321.2", [58.6, pale, 2]],
    ["42823.1,22373.2", [58.6, pale, 2]],
    ["42804.9,22314.0", [58.4, pale, 2]],
    ["42814.5,22309.8", [58.6, pale, 2]],
    ["42823.3,22302.6", [58.6, pale, 2]],
    ["42829.7,22292.4", [58.6, pale, 2]],
    ["42740.6,22243.4", [50.4, pale, 2]],
    ["42746.4,22292.1", [50.4, pale, 2]],
    ["42755.5,22250.6", [50.4, pale, 0]],
  ]);
  const gone = new Set([
    "42423.2,22619.7", "42431.1,22618.8", "42420.1,22626.4", "42432.3,22592.1", "42454.2,22599.8", "42470.5,22609.2", "42474.8,22557.3", "42479.0,22562.8", "42482.0,22569.5", "42499.7,22566.7", "42488.5,22575.5", "42500.4,22604.6",
    "42504.5,22596.3", "42665.8,22388.1", "42657.7,22404.2", "42773.8,22275.5", "42750.3,22285.8", "42769.2,22378.9", "42647.5,22441.8",
  ]);
  const known = new Map();
  const key = f => f.x0.toFixed(1) + "," + f.z0.toFixed(1);
  function prepare(f) {
    if (gone.has(key(f))) return false;
    if (f.x0 < 42340 || f.x1 > 42930 || f.z0 < 22230 || f.z1 > 22690 || f.type > 99) return;
    known.set(key(f), f);
    if (shells.has(key(f))) f.site = "republic";
    // The outline of St Barbara has the bay of its doorway in it, which the front draws.
    if (key(f) === "42532.1,22526.5") f.pts = f.pts.filter(([x]) => x < 42533 || x > 42539);
  }
  // The wings of the palace are cut from one outline after `prepare` (streets/districts.js), so they get their mark here.
  function roof(f) {
    if (f.x0 < 42340 || f.x1 > 42930 || f.z0 < 22230 || f.z1 > 22690 || f.type > 99) return;
    const shell = shells.get(key(f));
    if (!shell) return;
    f.site = "republic";
    known.set(key(f), f);
    return shell[0];
  }

  // ---------- drawing ----------
  const mark = m => [m.x + m.ox, m.y, m.z + m.oz, m.ry];
  const fronts = [],
    beside = ([a, b], x, z) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz);
      return t > 0 && t < 1 && Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < 0.8;
    };
  const within = (pts, x, z) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i],
        [c, d] = pts[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside;
    }
    return inside;
  };
  const clockwise = pts => (pts.reduce((s, [x, z], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * z, 0) > 0 ? pts : [...pts].reverse());
  // Walls and flat faces between two heights, in metres of the map. `lid` colours the roof, `under` the ceiling below.
  function prism(m, outline, y0, y1, col, { lid, under, tag = 8, open = [] } = {}) {
    const prev = mark(m),
      pts = clockwise(outline),
      n = pts.length;
    m.at(0, 0, 0, 0);
    const poly = pts.map(([x, z]) => new THREE.Vector2(x, z)),
      faces = THREE.ShapeUtils.triangulateShape(poly, []);
    for (const [y, c, up] of [
      [y1, lid, true],
      [y0, under, false],
    ]) {
      if (!c) continue;
      const k = m.n,
        rgb = rgbOf(c);
      m.room(n, faces.length * 3);
      for (const [x, z] of pts) m.v(x, y, z, ...rgb, up ? 12 : 24);
      for (const [a, b, d] of faces) up ? m.t(k + a, k + d, k + b) : m.t(k + a, k + b, k + d);
    }
    const rgb = rgbOf(col);
    for (let i = 0; i < n; i++) {
      if (open.includes(i)) continue;
      const [x, z] = pts[i],
        [a, b] = pts[(i + 1) % n],
        q = m.n;
      m.room(4, 6);
      m.v(a, y0, b, ...rgb, tag);
      m.v(x, y0, z, ...rgb, tag);
      m.v(x, y1, z, ...rgb, tag);
      m.v(a, y1, b, ...rgb, tag);
      m.t(q, q + 1, q + 2);
      m.t(q, q + 2, q + 3);
    }
    m.at(...prev);
  }
  // Paving that follows the ground, [x, z] corners in a ring of four.
  function carpet(m, [A, B, C, D], rise, col, step = 1.5) {
    const prev = mark(m),
      rgb = rgbOf(col),
      nu = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / step)),
      nv = Math.max(1, Math.ceil(Math.hypot(D[0] - A[0], D[1] - A[1]) / step)),
      k = m.n;
    m.at(0, 0, 0, 0);
    m.room((nu + 1) * (nv + 1), nu * nv * 6);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const x = lerp(lerp(A[0], B[0], i / nu), lerp(D[0], C[0], i / nu), j / nv),
          z = lerp(lerp(A[1], B[1], i / nu), lerp(D[1], C[1], i / nu), j / nv);
        m.v(x, groundH(x, z) + rise, z, ...rgb, 12);
      }
    const turned = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0;
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const p = k + j * (nu + 1) + i,
          q = p + nu + 1;
        turned ? (m.t(p, q, p + 1), m.t(p + 1, q, q + 1)) : (m.t(p, p + 1, q), m.t(p + 1, q + 1, q));
      }
    m.at(...prev);
  }
  function draw(f, m, near, base, top) {
    const shell = shells.get(key(f));
    if (!shell) return false;
    const [, col, storeys] = shell,
      pts = clockwise(f.pts),
      prev = mark(m);
    prism(m, pts, base - 1.5, top, col);
    prism(m, pts, top - 0.7, top - 0.65, shade, { lid: "#cdbb9a", open: pts.map((_, i) => i) });
    pts.forEach(([x, z], i) => {
      const [a, b] = pts[(i + 1) % pts.length],
        len = Math.hypot(a - x, b - z);
      if (len < 1) return;
      const u = (b - z) / len,
        v = (x - a) / len,
        X = (x + a) / 2,
        Z = (z + b) / 2;
      // The back of the parapet, seen from above.
      m.at(X, top, Z, Math.atan2(u, v));
      m.box(len, 0.7, 0.3, pale, 0, -0.68, -0.15);
      f.free ||= [];
      f.free[i] ??= ![...known.values()].some(o => o !== f && within(o.pts, X + u * 1.3, Z + v * 1.3));
      if (!storeys || !f.free[i] || len < 4) return;
      const c = Math.floor(len / 4.6),
        g = groundH(X + u, Z + v) - top,
        rise = (-g - 1.6) / storeys;
      m.box(len, 0.35, 0.4, pale, 0, -1.05, 0.1);
      for (let k = 0; k < c; k++) {
        const t = ((k + 0.5) / c - 0.5) * len;
        // The modelled fronts bring windows of their own.
        if (fronts.some(l => beside(l, X + v * t, Z - u * t))) continue;
        for (let r = 0; r < storeys; r++) casement(m, near, t, g + r * rise + (r ? 1.1 : 1.5), 1.15, r ? 2 : 1.4, { shut: true });
      }
    });
    m.at(...prev);
    return true;
  }
  // A window on the wall z = 0. `head`: flat, peak or none; `shut`: louvred shutters; `round`: a round arch on top.
  function casement(m, near, u, y, w, h, { head = "flat", shut = false, round = false, col = shut ? green : dark, z = 0, frame = pale } = {}) {
    const parts = stJuliansSights.parts;
    if (near) {
      m.pane(w + 0.44, h + 0.36, frame, u, y - 0.14, z + 0.03, { trim: 3 });
      if (round) parts.fan(m, u, y + h, z + 0.03, w / 2 + 0.22, frame, 24);
      m.box(w + 0.5, 0.14, 0.22, frame, u, y - 0.2, z + 0.1);
    }
    m.pane(w, h, col, u, y, z + 0.07, { trim: shut ? 2.75 : 5 });
    if (round) parts.fan(m, u, y + h, z + 0.07, w / 2, col, 0, near ? 9 : 4);
    if (!near) return;
    m.box(0.05, h, 0.04, shut ? "#16302a" : white, u, y, z + 0.09);
    if (!shut) m.box(w, 0.05, 0.04, white, u, y + h * 0.66, z + 0.09);
    if (round || head === "none") return;
    m.box(w + 0.8, 0.13, 0.34, frame, u, y + h + 0.42, z + 0.14);
    if (head === "peak") gable(m, u, y + h + 0.55, w + 0.9, 0.42, z, 0.3, frame);
  }
  // A low triangle of stone: a pediment w wide and h high, d deep in front of z.
  function gable(m, u, y, w, h, z, d, col, field) {
    const k = m.n,
      [r, g, b] = rgbOf(col),
      p = [
        [-w / 2, 0],
        [w / 2, 0],
        [0, h],
      ];
    m.room(11, 15);
    for (const [x, t] of p) m.v(u + x, y + t, z + d, r, g, b, 24);
    m.t(k, k + 1, k + 2);
    for (const [i, j, s] of [
      [1, 2, 1.04],
      [2, 0, 0.94],
    ]) {
      const q = m.n;
      for (const [e, f] of [
        [i, d],
        [i, 0],
        [j, 0],
        [j, d],
      ])
        m.v(u + p[e][0], y + p[e][1], z + f, r * s, g * s, b * s, 24);
      m.t(q, q + 1, q + 2);
      m.t(q, q + 2, q + 3);
    }
    if (!field) return;
    // The raking cornice stands forward of the field.
    const t = Math.min(0.5, h * 0.2);
    for (const s of both) m.beam([u + (s * w) / 2, y + t * 0.3, z + d], [u, y + h - t * 0.3, z + d], t * 0.62, field);
  }
  function balustrade(m, near, u0, u1, y, z, col = pale) {
    const w = u1 - u0,
      u = (u0 + u1) / 2;
    m.box(w, 0.16, 0.34, col, u, y + 0.86, z);
    if (!near) return m.box(w, 0.86, 0.14, shade, u, y, z);
    m.box(w, 0.16, 0.34, col, u, y, z);
    const n = Math.max(2, Math.round(w / 0.36)),
      each = Math.round(3.6 / 0.36);
    for (let i = 0; i <= n; i++) {
      const wide = i % each === 0 || i === n;
      m.box(wide ? 0.42 : 0.15, 0.7, wide ? 0.32 : 0.15, col, u0 + (w * i) / n, y + 0.16, z);
    }
  }
  function railing(m, near, u0, u1, y, z, h = 1, col = iron) {
    const w = u1 - u0,
      u = (u0 + u1) / 2;
    m.box(w, 0.05, 0.05, col, u, y + h - 0.05, z);
    if (!near) return m.box(w, 0.04, 0.03, col, u, y + h * 0.4, z);
    m.box(w, 0.04, 0.04, col, u, y + 0.08, z);
    const n = Math.max(1, Math.round(w / 0.17));
    for (let i = 0; i <= n; i++) m.box(0.022, h - 0.1, 0.022, col, u0 + (w * i) / n, y + 0.06, z);
  }
  // An iron balcony on stone brackets, standing out d metres from the wall.
  function balcony(m, near, u, y, w, d = 0.8) {
    m.box(w, 0.16, d, pale, u, y - 0.16, d / 2);
    railing(m, near, u - w / 2 + 0.05, u + w / 2 - 0.05, y, d - 0.06, 0.95);
    if (!near) return;
    for (const s of both) {
      m.box(0.04, 0.9, d - 0.1, iron, u + s * (w / 2 - 0.05), y + 0.05, d / 2, { tx: 1 });
      m.box(0.2, 0.42, d * 0.7, shade, u + s * (w / 2 - 0.35), y - 0.56, d * 0.35);
    }
  }
  // The closed wooden balcony of Malta: panels below, lights above, a round-headed light in the middle when `crown` is set.
  function gallery(m, near, u, y, w, h, d = 1, col = green, crown = false) {
    m.box(w, h, d, col, u, y, d / 2, { trim: 2 });
    m.box(w + 0.24, 0.16, d + 0.14, col, u, y + h, d / 2);
    m.box(w + 0.14, 0.14, d + 0.1, pale, u, y - 0.12, d / 2);
    if (crown) stJuliansSights.parts.fan(m, u, y + h + 0.1, d + 0.04, Math.min(0.8, w * 0.24), dark, 0, near ? 9 : 4);
    if (!near) return m.pane(w - 0.3, h * 0.5, "#4a5a58", u, y + h * 0.4, d + 0.03);
    if (crown) stJuliansSights.parts.ring(m, u, y + h + 0.1, d, Math.min(0.8, w * 0.24), 0.14, 0.1, col, 9);
    const n = Math.max(2, Math.round(w / 0.62)),
      g = (w - 0.12) / n;
    for (let i = 0; i < n; i++) {
      const x = u - w / 2 + 0.06 + g * (i + 0.5);
      m.pane(g - 0.12, h * 0.46, "#5d6f6c", x, y + h * 0.44, d + 0.02, { trim: 5 });
      m.pane(g - 0.14, h * 0.26, "#2e5145", x, y + h * 0.1, d + 0.02);
    }
    for (const s of both) {
      m.pane(d - 0.3, h * 0.46, "#5d6f6c", u + s * (w / 2 + 0.02), y + h * 0.44, d / 2, { ry: (s * Math.PI) / 2, trim: 5 });
      m.box(0.24, 0.5, d * 0.75, shade, u + s * (w / 2 - 0.4), y - 0.62, d * 0.37);
    }
    if (w > 3.4) m.box(0.24, 0.5, d * 0.75, shade, u, y - 0.62, d * 0.37);
  }
  // A round-headed opening h high to its crown, with its ring of stone and a door, a shop window or shadow in it.
  function doorway(m, near, u, y, w, h, { col = green, z = 0, ring = pale, trim = 2, t = 0.36 } = {}) {
    const parts = stJuliansSights.parts,
      s = h - w / 2;
    m.pane(w, s, col, u, y, z + 0.05, { trim });
    parts.fan(m, u, y + s, z + 0.05, w / 2, near ? dark : col, 0, near ? 10 : 5);
    if (!near) return;
    parts.ring(m, u, y + s, z, w / 2, t, 0.16, ring, 10);
    for (const e of both) m.box(t, s, 0.16, ring, u + e * (w / 2 + t / 2), y, z + 0.08);
    m.box(w, 0.08, 0.08, ring, u, y + s - 0.04, z + 0.08);
    if (trim === 2) m.box(0.05, s, 0.05, "#142a24", u, y, z + 0.07);
  }
  // A column h high with its base and capital. order: "doric", "ionic", "corinth" or "bare" for a broken one.
  function column(m, near, x, y, z, r, h, order, col = pale) {
    const n = near ? 16 : 7,
      foot = r * 0.5,
      cap = order === "bare" ? 0 : order === "corinth" ? r * 1.9 : r * 0.85;
    if (order !== "doric") {
      m.box(r * 2.7, foot * 0.6, r * 2.7, col, x, y, z);
      if (near) m.cyl(r * 1.24, r * 1.1, foot, n, col, x, y + foot * 0.6, z, { glow: 24 });
    }
    if (near && (order === "doric" || order === "corinth")) {
      const prev = mark(m);
      maltaStone.fluted(m, x, y + (order === "doric" ? 0 : foot), z, r, r * 0.84, h - cap - (order === "doric" ? 0 : foot), 16, col);
      m.at(...prev);
    } else m.cyl(r, r * 0.86, h - cap - (order === "doric" ? 0 : foot), n, col, x, y + (order === "doric" ? 0 : foot), z, { glow: 24, cap: order === "bare" });
    const t = y + h - cap;
    if (order === "doric") {
      m.cyl(r * 0.86, r * 1.18, cap * 0.55, n, col, x, t, z, { glow: 24, cap: false });
      m.box(r * 2.5, cap * 0.45, r * 2.5, col, x, t + cap * 0.55, z);
    } else if (order === "ionic") {
      m.box(r * 2.3, cap * 0.6, r * 1.9, col, x, t, z);
      m.box(r * 2.5, cap * 0.4, r * 2.2, col, x, t + cap * 0.6, z);
      if (near)
        for (const s of both)
          for (const e of both) for (const [q, k] of [[0.42, 0], [0.2, 0.04]]) disc(m, x + s * r * 1.12, t + cap * 0.18, z + e * (r * 0.98 + k), r * q, k ? shade : col, e);
    } else if (order === "corinth") {
      m.cyl(r * 0.86, r * 1.3, cap * 0.82, n, col, x, t, z, { glow: 24, cap: false });
      m.box(r * 2.6, cap * 0.18, r * 2.6, col, x, t + cap * 0.82, z);
      if (near)
        for (const [q, k, s] of [[0.25, 1.1, 0], [0.6, 1.28, 0.4]])
          for (let i = 0; i < 8; i++) {
            const a = ((i + s) * TAU) / 8;
            m.blob(r * 0.24, r * 0.34, r * 0.2, col, x + Math.cos(a) * r * k, t + cap * q, z + Math.sin(a) * r * k, { rough: 0.2 });
          }
    }
  }
  function disc(m, x, y, z, r, col, e = 1) {
    const [a, b, c] = rgbOf(col),
      k = m.v(x, y, z, a, b, c, 24);
    m.room(11, 30);
    for (let i = 0; i < 10; i++) m.v(x + Math.cos((i / 10) * TAU) * r, y + Math.sin((i / 10) * TAU) * r, z, a, b, c, 24);
    for (let i = 0; i < 10; i++) e > 0 ? m.t(k, k + 1 + i, k + 1 + ((i + 1) % 10)) : m.t(k, k + 1 + ((i + 1) % 10), k + 1 + i);
  }
  // Courses of dressed stone with deep joints.
  function rustic(m, near, u, y, w, h, d = 0.18, col = pale, course = 0.46) {
    if (!near) return m.box(w, h, d, col, u, y, d / 2);
    const n = Math.round(h / course);
    for (let i = 0; i < n; i++) m.box(w, h / n - 0.09, d, col, u, y + (i * h) / n, d / 2);
  }
  // Steps up to y = 0 in front of z, the lowest one furthest out.
  function steps(m, u, w, rise, z, tread = 0.36, col = pale) {
    const n = Math.max(1, Math.round(rise / 0.16));
    for (let i = 0; i < n; i++) m.box(w + (n - i) * 0.2, rise / n + 0.5, tread * (n - i) + 0.02, col, u, -rise + (i * rise) / n - 0.5, z + (tread * (n - i)) / 2);
    return n * tread;
  }

  // A front along the line from a to b, its left and right ends as seen from outside. The drawing gets the length and
  // g(u), the height of the ground u metres from the middle, measured from the middle of the front.
  const frame = (a, b) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz),
      x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2,
      ry = Math.atan2(-dz, dx),
      at = (u, v = 0) => {
        const [p, q] = turn(u, v, ry);
        return [x + p, z + q];
      };
    return { x, z, ry, L, at, y: groundH(...at(0, 0.6)) };
  };
  function face(a, b, paint, y) {
    const F = frame(a, b);
    fronts.push([a, b]);
    if (y !== undefined) F.y = y;
    const g = u => groundH(...F.at(u, 0.6)) - F.y;
    W3D.put(F.x, F.z, m => paint(m, true, F.L, g), m => paint(m, false, F.L, g), { y: F.y, ry: F.ry });
    return F;
  }
  // The squares: travertine from City Gate to Ordnance Street, dark lava-grey slabs from there on.
  const PAVING = [
    ["#d3c3a3", [[42393.5, 22611.6], [42400.5, 22604.7], [42421.6, 22624.4], [42410.5, 22632]]],
    ["#d3c3a3", [[42400.5, 22604.7], [42444.1, 22575.5], [42464.4, 22591], [42421.6, 22624.4]]],
    ["#d3c3a3", [[42444.1, 22575.5], [42489.2, 22544.6], [42496.3, 22557.3], [42469.6, 22576.5]]],
    ["#d3c3a3", [[42489.2, 22544.6], [42497.5, 22538.8], [42503.4, 22552.2], [42496.3, 22557.3]]],
    ["#d3c3a3", [[42444.1, 22575.5], [42469.6, 22576.5], [42481, 22592], [42464.4, 22591]]],
    ["#d3c3a3", [[42464.4, 22591], [42481, 22592], [42506.5, 22628], [42479.5, 22611]]],
    ["#d3c3a3", [[42442.4, 22607], [42464.4, 22591], [42479.5, 22611], [42463, 22618.6]]],
    ["#7a7c7c", [[42664.6, 22417.3], [42696, 22393.2], [42698.7, 22396.7], [42667.5, 22420.6]]],
    ["#7a7c7c", [[42672, 22427.6], [42710, 22398.6], [42722, 22413.5], [42686, 22443]]],
    ["#737678", [[42742.5, 22368.6], [42780, 22339.4], [42804.5, 22374.5], [42768.5, 22402.5]]],
    ["#8d8d87", [[42748.5, 22307], [42817, 22256.5], [42841.5, 22283], [42772, 22334.5]]],
  ];
  function paving() {
    for (const [col, ring] of PAVING) {
      const lay = m => carpet(m, ring, 0.045, col, 2),
        [x, z] = [0, 1].map(k => ring.reduce((s, q) => s + q[k] / 4, 0));
      W3D.put(x, z, lay, lay);
      W3D.skin(ring, 0.045);
    }
  }
  // Solid walls along an outline.
  function fence(outline, y0, y1, open = []) {
    const pts = clockwise(outline);
    pts.forEach(([x, z], i) => {
      if (open.includes(i)) return;
      const [a, b] = pts[(i + 1) % pts.length],
        l = Math.hypot(a - x, b - z),
        u = (b - z) / l,
        v = (x - a) / l;
      W3D.block((x + a) / 2 - u * 0.6, (z + b) / 2 - v * 0.6, l, 1.2, Math.atan2(u, v), y0, y1);
    });
  }

  // ---------- Freedom Square ----------
  const NORTH = [
      [42442.4, 22607],
      [42464.4, 22591],
      [42479, 22611],
      [42473.6, 22623.6],
      [42463, 22618.6],
    ],
    SOUTH = [
      [42421.6, 22624],
      [42441.4, 22609.6],
      [42461, 22637],
      [42436, 22640],
    ],
    REAR = [
      [42436, 22640],
      [42461, 22637],
      [42447, 22660.6],
    ],
    HALLS = [
      [
        [42447.5, 22607.6],
        [42463.6, 22595.8],
        [42474.6, 22611],
        [42471.6, 22618.4],
        [42463.4, 22614.6],
      ],
      [
        [42429.6, 22624.6],
        [42440.6, 22614.6],
        [42457, 22637.3],
        [42436.5, 22639.7],
      ],
    ];
  const STILTS = [
    [42463.7, 22592.6],
    [42456.5, 22597.9],
    [42449.4, 22603],
    [42443.9, 22607.1],
    [42468.9, 22599.4],
    [42473.6, 22605.8],
    [42477.6, 22611.3],
    [42440.7, 22611.2],
    [42434, 22616.1],
  ];
  const DECK = 51.5,
    CREST = 67;
  // Renzo Piano's stone skin: the slabs are cut back around the windows, and thin fins shade the openings.
  function screen(m, near, u, y, w, h, seed) {
    const k = near ? (LOW ? 1.5 : 1) : 2.7,
      a = 0.66 * k,
      b = 0.5 * k,
      nu = Math.ceil(w / a),
      nv = Math.ceil(h / b);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const s = ((i + 0.5) / nu) * 2 - 1,
          t = ((j + 0.5) / nv) * 2 - 1,
          ragged = 0.75 * Math.abs(s) ** 2 + 0.7 * Math.abs(t) ** 2 + 0.55 * hash2(Math.floor(i / 2) + seed, j * 3 + seed);
        if (ragged > 0.86) continue;
        const x = u + (s * w) / 2,
          q = y + (t * h) / 2;
        m.pane(a * 0.86, b * 0.8, near ? "#2f3436" : "#75694f", x, q, 0.04);
        if (near) m.box(a * 0.36, b * 1.02, 0.34, hash2(i, j + seed) > 0.5 ? "#e6cfa2" : "#d8bd8c", x - a * 0.36, q - b * 0.1, 0.15, { tz: 0.35 });
      }
  }
  function parliament() {
    const skin = "#e4cd9f";
    for (const [x, z, pts, inside] of [
      [42460, 22607, NORTH, HALLS[0]],
      [42440, 22628, SOUTH, HALLS[1]],
    ])
      W3D.put(x, z, m => volume(m, pts, inside, true), m => volume(m, pts, inside, false), { y: 47.3 });
    function volume(m, pts, inside, near) {
      prism(m, pts, DECK, CREST, skin, { under: "#b7a37b" });
      prism(m, pts, CREST - 0.5, CREST - 0.45, skin, { lid: "#566064", open: pts.map((_, i) => i) });
      prism(m, inside, 46, DECK + 0.1, "#39464a", { tag: 0 });
      if (pts === SOUTH) {
        prism(m, REAR, 38, 62, skin, { lid: "#d9c69c" });
        // The blade of stone that closes the hall towards City Gate, and the walls of the lower storeys behind it.
        prism(m, [[42420.6, 22624.7], [42425, 22621.5], [42439, 22640], [42434.8, 22641]], 38, DECK + 0.2, skin);
        prism(m, [[42436, 22640], [42461, 22637], [42459.4, 22634.8], [42435, 22637.6]], 38, DECK + 0.2, skin);
      }
      const prev = mark(m);
      for (const [x, z] of STILTS) {
        if (x > 42442 !== (pts === NORTH)) continue;
        const g = groundH(x, z);
        m.at(x, g, z, 0.93);
        m.box(0.62, DECK - g + 0.1, 0.62, "#a9a08c");
      }
      const ring = clockwise(inside);
      ring.forEach(([x, z], i) => {
        const [a, b] = ring[(i + 1) % ring.length],
          len = Math.hypot(a - x, b - z),
          n = near ? Math.round(len / 1.8) : 1;
        m.at((x + a) / 2, 47.3, (z + b) / 2, Math.atan2(b - z, x - a));
        for (let k = 0; k < n; k++) {
          const u = ((k + 0.5) / n - 0.5) * len;
          m.pane(len / n - 0.1, 3.9, "#5d7076", u, 0.12, 0.04, { trim: near ? 5 : 0 });
          if (near) m.box(0.1, 4.3, 0.14, "#23292c", u + len / n / 2, 0, 0.04);
        }
      });
      m.at(...prev);
    }
    // The three fronts with their screens; heights are measured from the deck.
    const front = (a, b, list) =>
      face(
        a,
        b,
        (m, near, L) => {
          for (const [u, y, w, h, seed] of list) screen(m, near, u * L, y, w, h, seed);
          m.box(L + 0.1, 0.35, 0.12, "#4b5355", 0, CREST - DECK - 0.35, 0.02);
          if (near) for (let k = 1; k < 9; k++) m.box(L, 0.025, 0.02, "#bfa67a", 0, k * 1.62, 0.002);
        },
        DECK,
      );
    front(NORTH[1], NORTH[0], [
      [-0.3, 7.6, 5.2, 10.2, 3],
      [0.22, 7.2, 8.4, 9, 11],
    ]);
    front(NORTH[2], NORTH[1], [
      [0.24, 7.4, 6.6, 10, 23],
      [-0.26, 6.2, 5, 8, 31],
    ]);
    front(SOUTH[1], SOUTH[0], [[-0.17, 7.6, 11, 10, 43]]);
    front(SOUTH[2], SOUTH[1], [[0.2, 7.2, 7, 8.4, 53]]);
    fence(NORTH, DECK - 0.1, CREST);
    fence(SOUTH, DECK - 0.1, CREST);
    fence(REAR, 40, 62);
    for (const h of HALLS) fence(h, 45, DECK);
    fence([[42420.6, 22624.7], [42425, 22621.5], [42439, 22640], [42434.8, 22641]], 40, DECK);
    for (const [x, z] of STILTS) W3D.round(x, z, 0.42, 4.5);
    for (const [x, z] of [[42457, 22596], [42434.5, 22614], [42472, 22602]]) W3D.lamp(x, 50.8, z, 9, "#ffe2b0", 0.7);
  }

  // The bombed opera house of 1866 (E. M. Barry), an open-air theatre since 2013. +z looks at the street.
  const OPERA = [
      [42496.3, 22557.3],
      [42469.6, 22576.5],
    ],
    TERRACE = 50.6,
    STAGE = 49.7;
  function opera() {
    const F = frame(...OPERA),
      y0 = Math.min(groundH(...F.at(-F.L / 2, 1)), groundH(...F.at(F.L / 2, 1))),
      T = TERRACE - y0,
      S = STAGE - y0,
      W = F.L / 2,
      A = 10.8,
      B = 13.9,
      rise = 7.4;
    const columns = [
      [W - 1.2, -6.4, 9.3, "bare"],
      [W - 1.2, -9.7, 9.6, "corinth"],
      [3.3, -11.6, 8.6, "bare"],
      [-1, -11.6, 7.7, "bare"],
      [-W + 1.2, -6.4, 7.6, "corinth"],
      [-W + 1.2, -9, 7.6, "corinth"],
    ];
    function podium(m, near) {
      // The terrace: one block between the two flights, and one behind them.
      m.box(A * 2, T + 2, rise + 0.1, stone, 0, -2, -rise / 2, { trim: 1 });
      m.box(W * 2, T + 2, 13 - rise, stone, 0, -2, -(13 + rise) / 2, { trim: 1 });
      m.floor(W * 2 - 0.2, 13 - rise - 0.1, "#cbb68f", 0, T + 0.02, -(13 + rise) / 2);
      m.floor(A * 2 - 0.2, rise, "#cbb68f", 0, T + 0.02, -rise / 2);
      m.box(A * 2 + 0.2, 0.34, 0.7, pale, 0, T - 0.3, -0.1);
      const n = 5,
        p = (A * 2) / n;
      for (let i = 0; i < n; i++) {
        const u = -A + p * (i + 0.5),
          g = groundH(...F.at(u, 0.4)) - y0;
        doorway(m, near, u, g, 2, Math.min(3, T - g - 0.7), { col: i % 2 ? "#5b3b28" : dark, z: 0.02 });
        for (const s of both) rustic(m, near, u + (s * (p + 2.7)) / 4 + s * 0.02, g - 0.3, (p - 2.9) / 2, T - g - 0.1, 0.16, "#dcc294");
        if (near) m.box(0.72, 1.5, 0.05, ["#b8452e", "#28507a", "#d49a2d", "#3e6b52", "#7c3550"][i], u + p * 0.42, g + 0.9, 0.2);
      }
      railing(m, near, -A + 0.1, A - 0.1, T, -0.25, 1.05);
      for (const s of both) {
        const u = (s * (A + B)) / 2,
          g = groundH(...F.at(u, 0.4)) - y0,
          up = T - g,
          k = Math.round(up / 0.165);
        // One flight on each side of the terrace, between the podium and a pier of rusticated stone.
        for (let i = 0; i < k; i++) m.box(B - A, up / k + 0.6, rise / k + 0.04, pale, u, g + (i * up) / k - 0.6, -((i + 0.5) * rise) / k);
        for (let i = 1; i < 4; i++) m.box(B - A + 0.7 * (4 - i), 0.05 + 0.02 * i, 0.4 * (4 - i), pale, u, g + 0.01 * i, 0.2 * (4 - i));
        const e = s * ((B + W) / 2);
        m.box(W - B, T + 2, rise, stone, e, -2, -rise / 2, { trim: 1 });
        if (near) for (let j = 0; j < 8; j++) m.box(W - B + 0.16, T / 8 - 0.08, rise + 0.16, j % 2 ? "#dcc294" : pale, e, (j * T) / 8, -rise / 2 + 0.02, { trim: 3 });
        m.box(W - B + 0.36, 0.3, rise + 0.36, pale, e, T, -rise / 2);
        // The carved blocks at the foot of the stairs.
        m.box(W - B - 0.3, 0.9, 1.5, pale, e, g - 0.1, 0.7, { trim: 1 });
        if (near) for (const f of both) for (const [q, c] of [[0.42, stone], [0.24, pale]]) m.cyl(q, q, 0.06, 12, c, e + f * 0.4, g + 0.8, 0.8);
        for (const w of both) {
          const x = u + w * ((B - A) / 2 - 0.12);
          m.beam([x, g + 0.95, 0.1], [x, T + 0.95, -rise], 0.03, "#6d7072");
          if (near) for (let i = 0; i <= 6; i++) m.beam([x, g + (up * i) / 6, (-rise * i) / 6], [x, g + (up * i) / 6 + 0.95, (-rise * i) / 6], 0.022, "#6d7072");
        }
      }
      for (const [u, z, h, order] of columns) {
        m.box(1.9, 1.7, 1.9, pale, u, T, z, { trim: 1 });
        m.box(2.1, 0.22, 2.1, pale, u, T + 1.6, z);
        column(m, near, u, T + 1.82, z, 0.62, h - 1.82, order, "#dcbc86");
      }
      if (near)
        for (const [u, z] of [[-6.6, -3], [7, -3.2]]) {
          // Glass flowers in the manner of the ones that stand on the terrace.
          m.box(0.7, 0.8, 0.7, iron, u, T, z);
          for (let i = 0; i < 34; i++) {
            const a = i * 2.4,
              e = Math.acos(1 - (1.5 * (i + 0.5)) / 34);
            m.beam([u, T + 1.2, z], [u + Math.sin(e) * Math.cos(a) * 0.95, T + 1.5 + Math.cos(e) * 0.95, z + Math.sin(e) * Math.sin(a) * 0.95], 0.03, ["#c23a24", "#e08a2a", "#8e2436", "#d9b13a"][i % 4]);
          }
        }
    }
    W3D.put(F.x, F.z, m => podium(m, true), m => podium(m, false), { y: y0, ry: F.ry });
    const at = (u, v) => F.at(u, v);
    W3D.mass(...at(0, -rise / 2), A * 2, rise, F.ry, y0 - 1, TERRACE);
    W3D.mass(...at(0, -(13 + rise) / 2), W * 2, 13 - rise, F.ry, y0 - 1, TERRACE);
    for (const s of both) {
      const u = (s * (A + B)) / 2,
        g = groundH(...at(u, 0.4));
      W3D.ramp(...at(u, -rise / 2), B - A, rise + 0.3, F.ry, (g + TERRACE) / 2, 0, -(TERRACE - g) / rise, 0.4);
      W3D.block(...at((s * (B + W)) / 2, -rise / 2), W - B, rise, F.ry, y0 - 1, TERRACE + 1);
    }
    W3D.block(...at(0, -0.2), A * 2, 0.15, F.ry, TERRACE, TERRACE + 1.05, false);
    for (const [u, z] of columns) W3D.block(...at(u, z), 1.9, 1.9, F.ry, TERRACE, TERRACE + 8);

    // The theatre: a wooden deck with green seats inside the broken walls, steel masts, and the stage at the far end.
    const mid = -37.5,
      inner = 13.2,
      wall = [];
    for (const s of both)
      for (let i = 0; i < 10; i++) {
        const v = -15.5 - i * 4.7;
        wall.push([s * (W - 1.15), v, 2, 4.72, STAGE + 0.5 + 3.4 * hash2(i, s + 5) ** 2 + (i > 7 ? 1.4 : 0), i]);
      }
    function theatre(m, near) {
      const k = z => z - mid;
      m.box(inner * 2 + 0.6, S + 2, 49, "#7d5a41", 0, -2, 0, { trim: 2 });
      for (const [u, v, w, d, top, i] of wall) {
        m.box(w, top - y0 + 2, d, i % 3 ? stone : "#d3b078", u, -2, k(v), { trim: 1 });
        if (near) m.box(w * 0.8, 0.5, d * 0.45, "#cfae7a", u, top - y0, k(v) + (hash2(i, 3) - 0.5) * 1.6, { trim: 1, ry: 0.05 });
        if (i % 2 === 0) column(m, near, u, top - y0, k(v), 0.5, 1.5 + 3.2 * hash2(i, u), "bare", "#dcbc86");
      }
      m.box(W * 2, S + 5.4, 1.2, stone, 0, -2, k(-62), { trim: 1 });
      for (const s of both) for (let i = 1; i < 5; i++) m.box(2.2, 0.18 * i, 0.34, "#a58a63", s * 3.85, S, k(-14.36 + 0.34 * (i - 0.5)));
      m.box(24, 0.9, 11.6, "#34302c", 0, S, k(-54.5));
      m.box(22, 4.6, 0.3, "#b06a35", 0, S + 0.9, k(-60.6), { trim: 2 });
      const rows = near ? 23 : 8;
      for (let r = 0; r < rows; r++) {
        const v = k(-17.5 - (r * 28.6) / rows);
        for (const [c, w] of [[-8, 7.4], [0, 6.6], [8, 7.4]]) {
          m.box(w, near ? 0.09 : 0.7, near ? 0.42 : 1.6, "#1f7a55", c, S + (near ? 0.42 : 0), v);
          if (!near) continue;
          const n = Math.round(w / 0.56);
          if (LOW) m.box(w, 0.42, 0.07, "#1a6b4a", c, S + 0.5, v + 0.24);
          else for (let i = 0; i < n; i++) m.box(0.47, 0.44, 0.07, "#1a6b4a", c + ((i + 0.5) / n - 0.5) * w, S + 0.5, v + 0.24);
          for (const s of both) m.box(0.06, 0.44, 0.3, iron, c + s * (w / 2 - 0.4), S, v);
        }
      }
      for (const s of both) {
        for (let i = 0; i < 5; i++) {
          const v = k(-15 - i * 10.6);
          m.box(0.3, 11, 0.3, "#8f9496", s * 12.9, S, v);
          if (near) {
            m.beam([s * 12.9, S + 10.6, v], [s * 10.4, S + 9.4, v], 0.05, "#8f9496");
            for (const e of both) m.box(0.34, 0.4, 0.3, iron, s * 12.5 + e * 0.1, S + 8.2 + e * 1.1, v);
          }
        }
        m.box(0.24, 0.3, 42.6, "#8f9496", s * 12.9, S + 10.8, k(-36.2));
        m.box(0.08, 1.6, 44, "#a86a3c", s * 13.1, S, k(-37), { trim: 2 });
      }
    }
    W3D.put(...at(0, mid), m => theatre(m, true), m => theatre(m, false), { y: y0, ry: F.ry });
    W3D.mass(...at(0, mid), inner * 2 + 0.6, 49, F.ry, y0 - 1, STAGE);
    for (const [u, v, w, d, top] of wall) W3D.block(...at(u, v), w, d, F.ry, y0 - 1, top + 0.8);
    for (const s of both) for (let i = 1; i < 5; i++) W3D.plat(...at(s * 3.85, -14.36 + 0.34 * (i - 0.5)), 2.2, 0.4, F.ry, STAGE + 0.18 * i);
    W3D.block(...at(0, -62), W * 2, 1.2, F.ry, y0 - 1, STAGE + 3.4);
    W3D.mass(...at(0, -54.5), 24, 11.6, F.ry, STAGE - 0.2, STAGE + 0.9);
    for (const s of both) {
      W3D.block(...at(s * 13.1, -37), 0.3, 44, F.ry, STAGE - 0.5, STAGE + 1.6, false);
      const [x, z] = at(s * 11, -26);
      W3D.lamp(x, STAGE + 7, z, 14, "#ffdca6", 0.6);
    }
    for (const [c, w] of [[-8, 7.4], [0, 6.6], [8, 7.4]]) W3D.block(...at(c, -31.8), w, 29, F.ry, STAGE, STAGE + 0.75, false);
  }

  // Palazzo Ferreria (Giuseppe Bonavia, 1876): shops, two storeys of green balconies, an attic with two shell lunettes.
  function ferreria() {
    face([42461.1, 22565.1], [42489.2, 22544.6], (m, near, L, g) => {
      const at = [-0.39, -0.225, -0.08, 0.1, 0.245, 0.4].map(t => t * L),
        parts = stJuliansSights.parts,
        low = Math.min(g(-L / 2), g(L / 2)) - 0.6;
      m.box(L + 0.1, 0.8 - low, 0.22, "#cbb081", 0, low, 0.11);
      for (const [y, h, d] of [[5, 0.34, 0.6], [9.9, 0.3, 0.45], [15, 0.55, 0.95], [19.1, 0.4, 0.7]]) m.box(L + d, h, d, pale, 0, y, d / 2);
      balustrade(m, near, -L / 2, L / 2, 19.5, 0.2);
      for (const u of [-0.49, -0.3, -0.155, 0.01, 0.17, 0.32, 0.49].map(t => t * L)) {
        m.box(0.8, 14.2, 0.26, pale, u, 0.8, 0.13);
        m.box(0.9, 3.6, 0.2, pale, u, 15.5, 0.1);
        if (near) {
          for (let j = 0; j < 10; j++) m.box(1.02, 0.42, 0.36, stone, u, 0.9 + j * 0.42 + (j > 8 ? 0.3 : 0), 0.18);
          for (const y of [9.1, 14.2]) m.box(1.1, 0.7, 0.46, pale, u, y, 0.23);
          // Pairs of urns on the balustrade.
          for (const s of both) m.blob(0.2, 0.42, 0.2, pale, u + s * 0.42, 20.95, 0.2, { rough: 0.05 });
        }
      }
      at.forEach((u, i) => {
        const main = i === 1 || i === 4;
        if (main) {
          doorway(m, near, u, 0, 2.2, 4.1, { z: 0.02, t: 0.5 });
          for (const s of both) if (near) column(m, near, u + s * 1.9, 0, 0.62, 0.24, 4.6, "ionic");
          gallery(m, near, u, 5.5, 6.4, 3, 1.25, green, true);
          for (const s of both) casement(m, near, u + s * 0.62, 10.8, 0.86, 2.5, { round: true, col: green });
          balcony(m, near, u, 10.4, 5.2, 0.7);
          // The lunette with its shell.
          parts.fan(m, u, 15.6, 0.1, 2.35, pale, 24, near ? 14 : 7);
          if (near) {
            parts.ring(m, u, 15.6, 0.06, 2.2, 0.35, 0.3, pale, 14);
            for (let j = 0; j < 9; j++) {
              const a = ((j + 0.5) / 9) * Math.PI;
              m.beam([u + Math.cos(a) * 0.4, 15.7 + Math.sin(a) * 0.4, 0.16], [u + Math.cos(a) * 1.9, 15.7 + Math.sin(a) * 1.9, 0.2], 0.12, stone);
            }
          }
          return;
        }
        const wide = i === 3;
        m.pane(wide ? 4.4 : 3, 2.7, "#39474b", u, 0.35, 0.16, { trim: 5 });
        m.box(wide ? 4.7 : 3.3, 0.55, 0.3, i === 5 ? "#26292b" : i === 0 ? "#d7d2c4" : "#5a3a2a", u, 3.05, 0.2);
        if (near) {
          for (const s of both) m.box(0.14, 2.75, 0.2, "#4e3a2c", u + s * (wide ? 2.2 : 1.5), 0.3, 0.2);
          if (wide) m.box(4.6, 0.08, 1.5, "#ddcda6", u, 2.95, 0.9);
        }
        casement(m, near, u, 3.95, 0.95, 0.85, { shut: true, head: "none" });
        for (const s of both) casement(m, near, u + s * 0.55, 5.9, 0.78, 2.2, { round: true, col: green });
        balcony(m, near, u, 5.5, 3.6, 0.75);
        gallery(m, near, u, 10.6, 3.4, 2.7, 1.15, green, true);
        for (const s of both) casement(m, near, u + s * 0.55, 16, 0.76, 1.7, { round: true, col: green });
      });
      if (near) spinola.parts.letters(m, "GIO. BATTA DELIA", at[4], 4.62, 1.32, 0.34, "#e8dcc0");
    });
  }

  // The post-war block beside City Gate: high arches on the square, a gallery of balconies above.
  function gateArcade() {
    const front = (a, b, n, seed) =>
      face(a, b, (m, near, L, g) => {
        const p = L / n;
        for (const [y, h, d] of [[7.6, 0.4, 0.9], [18.6, 0.45, 0.9], [13, 0.2, 0.35]]) m.box(L, h, d, pale, 0, y, d / 2);
        for (let i = 0; i < n; i++) {
          const u = -L / 2 + p * (i + 0.5),
            low = g(u);
          doorway(m, near, u, low, 3.1, 6.3 - low, { col: "#3a3d3b", trim: 5, t: 0.42 });
          if (near) {
            m.box(2.9, 0.6, 0.3, ["#5b2f2a", "#d8d2c0", "#26473d", "#39414a"][(i + seed) % 4], u, low + 2.85, 0.14);
            m.box(0.08, 2.8, 0.1, "#cfc8b4", u, low, 0.1);
          }
          for (const s of both) m.box((p - 3.95) / 2, 7.7 - low, 0.36, stone, u + (s * (p + 3.95)) / 4, low, 0.18);
          if ((i + seed) % 3 === 1) {
            gallery(m, near, u, 9, 3.3, 2.7, 1.05, green);
            gallery(m, near, u, 13.9, 3.3, 2.7, 1.05, green);
          } else
            for (const y of [9.1, 14]) {
              casement(m, near, u, y, 1.2, 2.5, { shut: true });
              balcony(m, near, u, y - 0.1, 2.5, 0.75);
            }
        }
        balustrade(m, near, -L / 2, L / 2, 19.05, 0.2);
      });
    front([42400.5, 22604.7], [42420, 22594], 5, 0);
    front([42420, 22594], [42444.1, 22575.5], 7, 2);
  }

  // ---------- the churches and the museum ----------
  // A lead or tile dome on a drum, rings of [radius, height], squeezed by k along the second axis.
  function dome(m, near, rings, k, n, col, ribs) {
    const s = near ? n * 2 : n,
      q = m.n;
    m.room((s + 1) * rings.length, s * (rings.length - 1) * 6);
    for (const [r, y, c = col] of rings) {
      const [a, b, d] = rgbOf(c);
      for (let i = 0; i <= s; i++) {
        const t = (i / s) * TAU;
        m.v(Math.cos(t) * r, y, Math.sin(t) * r * k, a, b, d, 24);
      }
    }
    for (let j = 1; j < rings.length; j++)
      for (let i = 0; i < s; i++) {
        const a = q + (j - 1) * (s + 1) + i,
          b = a + s + 1;
        m.t(a, b, a + 1);
        m.t(a + 1, b, b + 1);
      }
    if (!ribs) return;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * TAU,
        at = j => [Math.cos(t) * rings[j][0] * 1.01, rings[j][1] + 0.05, Math.sin(t) * rings[j][0] * k * 1.01];
      for (let j = ribs; j < rings.length; j++) m.beam(at(j - 1), at(j), 0.16, pale);
    }
  }
  function churches() {
    // St Barbara, the church of the Langue of Provence (Giuseppe Bonnici, 1739).
    face([42540.1, 22526.5], [42532.1, 22532.5], (m, near, L, g) => {
      const low = Math.min(g(-L / 2), g(L / 2)) - 0.4,
        grey = "#a9a69c";
      m.box(L, 1.2 - low, 0.3, "#c2b69a", 0, low, 0.15);
      for (const [y, h, d] of [[7, 0.9, 0.35], [7.9, 0.35, 0.75], [14.6, 0.7, 0.3], [15.3, 0.35, 0.7]]) m.box(L + d * 0.6, h, d, pale, 0, y, d / 2);
      gable(m, 0, 15.65, L * 0.86, 2.1, 0, 0.45, stone, pale);
      for (const s of both) {
        column(m, near, s * 1.75, 1.2, 0.42, 0.33, 5.8, "corinth");
        for (const u of [2.7, 4.55]) {
          m.box(0.5, 5.8, 0.26, pale, s * u, 1.2, 0.13);
          m.box(0.5, 6.4, 0.24, pale, s * u, 8.25, 0.12);
          if (near) for (const y of [6.3, 13.9]) m.blob(0.36, 0.34, 0.24, pale, s * u, y, 0.2, { rough: 0.2 });
        }
        m.pane(1.15, 4.2, grey, s * 3.62, 1.7, 0.05, { trim: 3 });
        doorway(m, near, s * 3.62, 9.4, 0.9, 2.7, { col: "#8f7b58", trim: 3, t: 0.2 });
      }
      doorway(m, near, 0, 8.6, 2.2, 5.2, { col: "#a08a62", trim: 3 });
      m.box(1.2, 1.3, 0.5, pale, 0, 8.25, 0.3);
      statues.standing(m, [0, 9.5, 0.36], 0, 1.75, near, { col: "#c99b3c", metal: true, veil: true, left: "open", right: "open" });
      m.box(1.9, 3.9, 0.12, "#8a6d55", 0, 0.15, 0.06);
      m.pane(1.5, 3.7, "#3b2519", 0, 0.15, 0.14, { trim: 2 });
      gable(m, 0, 4.5, 2.7, 0.9, 0.06, 0.4, "#b08e68", "#b08e68");
      for (const s of both) m.box(0.26, 4.4, 0.24, "#b08e68", s * 1.08, 0.1, 0.12);
      if (near) {
        for (let i = 0; i < 9; i++) m.box(0.86, 0.02, 0.01, "#7d7a72", (i % 2 ? 1 : -1) * 3.62, 2.2 + i * 0.36, 0.06);
        spinola.parts.letters(m, "SANCTAE BARBARAE DICATUM", 0, 7.32, 0.37, 0.27, "#6d5a3c");
      }
      const y = low + 0.4;
      m.box(2.6, 0.16, 0.7, "#b9b3a4", 0, y - 0.1, 0.4);
    });
    const barbara = (m, near) => {
      dome(m, near, [[4.4, -3.5, stone], [4.4, 0.6, stone], [4.7, 0.7, pale], [4.7, 1, pale], [4.1, 1.05, lead], [3.7, 2.1, lead], [2.7, 3, lead], [1.4, 3.5, lead]], 1.45, 10, lead);
      m.cyl(1.25, 1.15, 1.9, 10, pale, 0, 3.4, 0, { glow: 24 });
      m.cyl(1.4, 0.15, 1, 10, "#a2543c", 0, 5.3, 0);
      if (near) for (let i = 0; i < 5; i++) m.box(0.42, 1.2, 0.1, dark, Math.sin((i * TAU) / 5) * 1.2, 3.75, Math.cos((i * TAU) / 5) * 1.2, { ry: (i * TAU) / 5 });
      m.beam([0, 6.2, 0], [0, 7.5, 0], 0.05, iron);
      m.beam([-0.35, 7, 0], [0.35, 7, 0], 0.05, iron);
    };
    W3D.put(42538, 22535, m => barbara(m, true), m => barbara(m, false), { y: 60, ry: 0.93 });

    // St Francis of Assisi (1598, 1681): two orders, a grey base, the saint in his niche at the corner of Melita Street.
    const grey = "#94928c",
      ochre = "#d6b57e";
    face([42545.5, 22508.1], [42553.5, 22502], (m, near, L, g) => {
      const low = Math.min(g(-L / 2), g(L / 2)) - 0.4;
      for (const s of both) m.box(L / 2 - 1.1, 1.9 - low, 0.34, grey, s * (L / 4 + 0.7), low, 0.17);
      for (const [y, h, d] of [[7.9, 0.6, 0.3], [8.5, 0.4, 0.75], [14.4, 0.6, 0.3], [15, 0.4, 0.8]]) m.box(L + d * 0.7, h, d, pale, 0, y, d / 2);
      gable(m, 0, 15.4, L * 0.98, 2.3, 0, 0.5, ochre, pale);
      for (const s of both)
        for (const u of [1.95, 4.4]) {
          rustic(m, near, s * u, 2.1, 0.85, 5.8, 0.3, "#d2ad74", 0.52);
          m.box(0.7, 5.5, 0.24, pale, s * u, 8.9, 0.12);
          if (near) m.blob(0.5, 0.36, 0.28, pale, s * u, 14.1, 0.2, { rough: 0.2 });
        }
      m.box(2.5, 4.8, 0.3, grey, 0, 0, 0.17);
      m.pane(1.7, 3.8, "#4a2d1c", 0, 0.1, 0.34, { trim: 2 });
      gable(m, 0, 4.8, 3.1, 1, 0.1, 0.5, grey, grey);
      casement(m, near, 0, 9.6, 1.7, 3, { round: true });
      m.blob(0.5, 0.58, 0.1, pale, 0, 6.9, 0.06, { rough: 0.15 });
      for (const s of both) {
        casement(m, near, s * 3.2, 9.6, 1, 2.2, { head: "peak" });
        casement(m, near, s * 3.2, 4, 0.9, 1.9, { head: "flat" });
      }
      // The niche stands on a grey pillar of its own.
      const x = L / 2 - 0.1;
      m.box(1.25, 2.7 - low, 1.1, grey, x, low, 0.2, { tx: 0.86, tz: 0.86 });
      m.box(1.5, 0.26, 1.4, grey, x, 2.7, 0.2);
      m.box(1.2, 3, 0.2, "#7e7d78", x, 2.95, -0.16);
      for (const s of both) m.box(0.14, 2.9, 0.9, grey, x + s * 0.56, 2.95, 0.2);
      m.box(1.34, 0.3, 1.1, grey, x, 5.85, 0.2, { tx: 0.7, tz: 0.7 });
      statues.standing(m, [x, 2.96, 0.24], 0.3, 1.45, near, { col: "#d9d4c6", metal: false, hair: "short", left: "chest", right: "open" });
    });
    face([42553.5, 22502], [42528.6, 22469.9], (m, near, L, g) => {
      for (const [y, h, d] of [[8.5, 0.35, 0.5], [15, 0.4, 0.7]]) m.box(L, h, d, pale, 0, y, d / 2);
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * (L - 1),
          low = g(u) - 0.3;
        m.box(0.8, 15 - low, 0.24, pale, u, low, 0.12);
        if (i < n) casement(m, near, u + (L - 1) / n / 2, 10, 1.3, 2.6, { round: true });
      }
      m.box(L, 2, 0.2, grey, 0, g(L / 2) - 0.5, 0.1);
    });
    const francis = (m, near) => {
      const red = "#8d5241";
      dome(m, near, [[4.9, -3, stone], [4.9, 2.6, stone], [5.3, 2.7, pale], [5.3, 3.1, pale], [4.8, 3.2, red], [4.4, 4.9, red], [3.5, 6.5, red], [2.2, 7.6, red], [1.1, 8, red]], 1, 8, red, 5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        m.pane(1, 1.8, dark, Math.sin(a) * 4.93, 0.3, Math.cos(a) * 4.93, { ry: a, trim: 5 });
      }
      m.cyl(0.95, 0.9, 1.7, 8, pale, 0, 7.9, 0, { glow: 24 });
      m.cyl(1.05, 0.1, 0.9, 8, red, 0, 9.6, 0);
      m.beam([0, 10.4, 0], [0, 11.6, 0], 0.05, iron);
      m.beam([-0.35, 11.2, 0], [0.35, 11.2, 0], 0.05, iron);
    };
    W3D.put(42528.6, 22481.4, m => francis(m, true), m => francis(m, false), { y: 58.6, ry: 0.93 });
  }
  // The Auberge de Provence, since 1960 the National Museum of Archaeology.
  function museum() {
    face([42561, 22495.6], [42598.8, 22466.2], (m, near, L, g) => {
      const low = Math.min(g(-L / 2), g(L / 2)) - 0.4;
      for (const [y, h, d] of [[7.3, 0.3, 0.4], [8.1, 0.24, 0.3], [15.6, 0.5, 0.4], [16.1, 0.4, 1]]) m.box(L + d, h, d, pale, 0, y, d / 2);
      for (const s of both) rustic(m, near, s * (L / 2 - 1.3), low, 2.8, 15.6 - low, 0.36, "#d8b985", 0.55);
      const n = 9,
        p = (L - 6.4) / n;
      for (let i = 0; i < n; i++) {
        const u = (i - 4) * p;
        for (const s of i === 4 ? [] : [1]) doorway(m, near, u, g(u), 2.5, 5.2 - g(u), { col: ["#7a2d25", dark, "#3c4a55", "#4a3a2c"][i % 4], trim: 5, t: 0.4 * s });
        casement(m, near, u, 8.7, 1.45, 3.5, { shut: i !== 4, head: i % 2 ? "flat" : "peak" });
        balcony(m, near, u, 8.6, 2.7, 0.75);
        if (near && i !== 4) m.box(2.3, 0.5, 0.12, i % 2 ? "#e9e2d0" : "#7a2d25", u, g(u) + 2.6, 0.12);
        if (i < 8) for (const s of both) m.box(0.34, 7.2, 0.2, pale, u + p / 2 + s * 0.3, 8.4, 0.1);
      }
      // The way in: a tall arch between two half columns.
      const y = g(0);
      m.box(5, 7.2 - y, 0.3, pale, 0, y, 0.15);
      doorway(m, near, 0, y, 2.7, 5.4, { z: 0.3, t: 0.4 });
      for (const s of both) column(m, near, s * 2.05, y, 0.6, 0.32, 6.6 - y, "doric");
      m.box(5.4, 0.6, 1, pale, 0, 6.6, 0.5);
      if (near) spinola.parts.letters(m, "NATIONAL MUSEUM OF ARCHAEOLOGY", 0, 6.8, 1.03, 0.22, "#5c4a30");
    });
    face([42553.9, 22485.8], [42561, 22495.6], (m, near, L, g) => {
      rustic(m, near, L / 2 - 1.3, g(L / 2) - 0.5, 2.8, 16 - g(L / 2), 0.36, "#d8b985", 0.55);
      m.box(L, 0.4, 0.9, pale, 0, 16.1, 0.45);
      for (const u of [-3.4, 0.6]) for (const y of [2.4, 8.7]) casement(m, near, u, y, 1.2, y > 5 ? 3 : 1.6, { shut: true });
    });
  }

  // ---------- Great Siege Square ----------
  function courts() {
    const A = [42668.8, 22408.2],
      B = [42690.5, 22392.1],
      F = frame(A, B),
      floor = groundH(...F.at(0, 0.8)) + 0.62,
      D = 5;
    face(
      A,
      B,
      (m, near, L) => {
        const parts = stJuliansSights.parts,
          g = u => groundH(...F.at(u, 1)) - floor;
        m.box(L, 3, D + 0.6, pale, 0, -3, -D / 2 + 0.3);
        steps(m, 0, L, 0.62, 0.6, 0.38);
        for (let i = 0; i < 6; i++) column(m, near, (i - 2.5) * 4.9, 0, -0.55, 0.8, 10.6, "ionic", "#ead2a4");
        m.box(L, 1, D + 0.2, "#dcbf8c", 0, 10.6, -D / 2 + 0.1, { trim: 1 });
        m.box(L - 0.1, 0.95, D, pale, 0, 11.6, -D / 2);
        m.box(L + 1.2, 0.4, D + 0.9, pale, 0, 12.55, -D / 2 + 0.35);
        gable(m, 0, 12.95, L + 1, 3.5, -D, D + 0.5, stone, pale);
        m.pane(L - 0.4, 10.6, stone, 0, 0, -D + 0.04, { trim: 1 });
        for (const u of [-4.9, 0, 4.9]) {
          doorway(m, near, u, 0, 2.4, 4.7, { col: "#8a4a22", z: -D + 0.06, t: 0.44 });
          casement(m, near, u, 6.6, 1.35, 2.7, { z: -D + 0.06 });
        }
        for (const s of both) {
          for (const y of [1.4, 6.6]) casement(m, near, s * 9.8, y, 1.2, 2, { z: -D + 0.06 });
          m.box(0.9, 10.6, D - 1.6, stone, s * (L / 2 - 0.5), 0, -D / 2 - 0.8, { trim: 1 });
          for (const e of [0, 1]) railing(m, near, s > 0 ? 3.3 + e * 4.9 : -6.5 - e * 4.9, s > 0 ? 6.5 + e * 4.9 : -3.3 - e * 4.9, 0, -0.9, 2.2);
        }
        if (near) parts.ring(m, 0, 13.8, 0.4, 0.55, 0.16, 0.1, pale, 9);
        m.beam([0, 16.4, -1], [0, 22.5, -1], 0.06, "#e8e6df");
        m.malteseFlag(0.05, 20.7, -1, 2.4, 1.6);

      },
      floor,
    );
    W3D.mass(...F.at(0, -D / 2 + 0.3), F.L, D + 0.6, F.ry, floor - 3, floor);
    for (let i = 0; i < 4; i++) W3D.plat(...F.at(0, 0.6 + (i + 0.5) * 0.38), F.L, 0.42, F.ry, floor - (i + 1) * 0.155);
    for (let i = 0; i < 6; i++) W3D.round(...F.at((i - 2.5) * 4.9, -0.55), 0.85, 11, floor - 1);
    W3D.block(...F.at(0, -D - 0.6), F.L + 2, 1.2, F.ry, floor - 2, floor + 15);
    for (const s of both) for (const e of [0, 1]) W3D.block(...F.at(s * (4.9 + e * 4.9), -0.9), 3.3, 0.2, F.ry, floor, floor + 2.2, false);
    // The two wings: four storeys of plain windows between bands of dressed stone.
    const wing = (a, b) =>
      face(a, b, (m, near, L, g) => {
        const low = Math.min(g(-L / 2), g(L / 2)) - 0.4,
          top = 59.4 - frame(a, b).y;
        m.box(L, 1.4 - low, 0.24, pale, 0, low, 0.12);
        for (const [y, h, d] of [[8.4, 0.3, 0.3], [top - 2, 0.9, 0.26], [top - 1.1, 0.4, 0.8]]) m.box(L + d * 0.6, h, d, pale, 0, y, d / 2);
        for (const s of both) rustic(m, near, s * (L / 2 - 0.55), 1.4, 1, top - 3.4, 0.2, pale, 0.6);
        const n = L > 10 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * (L - 2);
          for (const [y, h] of [[1.9, 1.7], [4.9, 1.2], [9, 2], [12, 1.1]]) if (y + h < top - 2) casement(m, near, u, y, 1.05, h, { head: "none" });
        }
      });
    wing([42656, 22411.5], [42665.8, 22404.2]);
    wing([42687.5, 22388.1], [42694.8, 22382.6]);
    // Cypresses in stone tubs before the steps, and the statue of Guido de Marco.
    for (const [u, h] of [[-15.6, 5.4], [-8.6, 5], [7.2, 5.8], [15, 4.6]]) {
      const [x, z] = F.at(u, 3.2);
      W3D.put(x, z, m => m.box(1.9, 0.62, 1.9, pale, 0, -0.1, 0, { trim: 1 }), null, { ry: F.ry });
      W3D.block(x, z, 1.9, 1.9, F.ry, groundH(x, z) - 0.5, groundH(x, z) + 0.5, false);
      maltaCanopy.plant("spire", x, z, h / 1.42, { y: groundH(x, z) + 0.45 });
    }
    figure(42695.8, 22391.9, F.ry, 1.5, 1.15, { robe: false, hair: "short", left: "open", right: "down" }, "#8f8b84");
  }
  // A bronze person on a stone block w wide and h high.
  function figure(x, z, ry, h, k, look, col = pale, w = 1.1) {
    const draw = (m, near) => {
      m.box(w, h + 0.4, w, col, 0, -0.4, 0);
      m.box(w + 0.2, 0.14, w + 0.2, col, 0, h - 0.14, 0);
      m.box(w + 0.4, 0.3, w + 0.4, col, 0, -0.1, 0);
      statues.standing(m, [0, h, 0], 0, k, near, look);
    };
    W3D.put(x, z, m => draw(m, true), m => draw(m, false), { ry });
    W3D.block(x, z, w + 0.3, w + 0.3, ry, groundH(x, z) - 0.5, groundH(x, z) + h + 1.9);
  }
  const TO_STREET = Math.atan2(-0.602, -0.798),
    FROM_STREET = TO_STREET + Math.PI;
  function siege() {
    // Antonio Sciortino's monument of 1927: Faith, Fortitude and Civilisation in bronze on white stone.
    const x = 42699.9,
      z = 22418.4,
      M = "#e9e6de";
    const monument = (m, near) => {
      for (const [w, y, d] of [[8.2, 0.3, 4.4], [7.2, 1, 3.4], [4.6, 1.7, 2.9], [3.7, 2.3, 2.4]]) m.box(w, y + 0.5, d, M, 0, -0.5, -0.4, { trim: 1 });
      m.box(1.6, 1.1, 0.7, M, 0, 1.7, 1);
      m.box(3.3, 5.3, 0.5, M, 0, 2.3, -1.05);
      statues.standing(m, [0, 2.3, 0.1], 0, 1.85, near, { col: statues.DARK, robe: false, cloak: true, hair: "short", left: "chest", right: "hip" });
      for (const s of both) statues.standing(m, [s * 0.98, 2.3, -0.12], s * 0.35, 1.6, near, { col: statues.DARK, robe: true, veil: s > 0, left: s > 0 ? "chest" : "down", right: s > 0 ? "down" : "chest" });
      // The bed of shrubs in its low kerb.
      m.box(13, 0.34, 0.3, pale, 0, -0.08, 5.1);
      for (const s of both) {
        m.box(0.3, 0.34, 7.6, pale, s * 6.4, -0.08, 1.4);
        m.box(4.2, 0.62, 5.6, "#5b7038", s * 4.1, -0.1, 2.1, { tx: 0.94, tz: 0.9 });
        if (near) for (let i = 0; i < 9; i++) m.blob(0.55, 0.42, 0.5, i % 3 ? "#56753c" : "#7c8a45", s * (2.4 + (i % 4) * 1.1), 0.62, 0.2 + Math.floor(i / 3) * 1.7, { rough: 0.3, sway: 14 });
      }
      if (near) {
        spinola.parts.letters(m, "MDLXV", 0, 1.98, 1.37, 0.3, "#8b8578");
        for (let i = 0; i < 11; i++) {
          m.cyl(0.09, 0.12, 0.2, 7, "#a4552f", (i - 5) * 0.32, 1, 1.12 + (i % 2) * 0.12);
          m.blob(0.13, 0.12, 0.13, ["#c02f3f", "#d8576a", "#4c7a3a"][i % 3], (i - 5) * 0.32, 1.26, 1.12 + (i % 2) * 0.12, { rough: 0.3 });
        }
      }
    };
    W3D.put(x, z, m => monument(m, true), m => monument(m, false), { ry: TO_STREET });
    const at = (u, v) => {
      const [p, q] = turn(u, v, TO_STREET);
      return [x + p, z + q];
    };
    const y = groundH(x, z);
    W3D.block(...at(0, -0.4), 8.2, 4.4, TO_STREET, y - 1, y + 5);
    for (const s of both) W3D.block(...at(s * 4.1, 2.1), 4.4, 5.8, TO_STREET, y - 1, y + 0.6, false);
    // Old ficus trees between the monument and the annexe of the co-cathedral.
    for (const [u, w, h] of [[42679.5, 22433.5, 7.6], [42685.5, 22430, 8.2], [42692.5, 22427.5, 7.9], [42707.5, 22419.8, 8.6], [42711.5, 22412.5, 8], [42716.5, 22409.5, 7.4]]) maltaCanopy.plant("ficus", u, w, h);
    // Pope Pius V, who paid for much of the new city.
    const pope = (m, near) => {
      m.box(1.5, 0.3, 1.5, pale, 0, -0.1, 0);
      m.box(0.95, 2.1, 0.95, pale, 0, 0.1, 0);
      m.box(1.2, 0.16, 1.2, pale, 0, 2.1, 0);
      statues.bust(m, [0, 2.26, 0], 0, 1.5, near, { col: statues.BRONZE, metal: true, half: true });
    };
    W3D.put(42678.4, 22426.8, m => pope(m, true), null, { ry: TO_STREET });
    W3D.block(42678.4, 22426.8, 1.5, 1.5, TO_STREET, 40, groundH(42678.4, 22426.8) + 3.2);
    // The railed stairwell in the square.
    W3D.put(
      42690,
      22413.6,
      m => {
        m.box(3.4, 0.12, 4.9, pale, 0, -0.04, 0);
        m.box(2.7, 0.04, 4.2, "#77817f", 0, 0.09, 0);
        for (const s of both) railing(m, true, -1.55, 1.55, 0.08, s * 2.3, 0.95);
        const prev = mark(m);
        m.at(prev[0], prev[1], prev[2], prev[3] + Math.PI / 2);
        for (const s of both) railing(m, true, -2.3, 2.3, 0.08, s * 1.55, 0.95);
        m.at(...prev);
      },
      null,
      { ry: TO_STREET },
    );
    W3D.block(42690, 22413.6, 3.3, 4.8, TO_STREET, 40, groundH(42690, 22413.6) + 1, false);
    for (const [u, w] of [[42683, 22420.6], [42703.5, 22405.6], [42710, 22400.5]]) globes(u, w);
    parasol(42701, 22403.6, "#e3bd3f", 1.05);
    for (const [u, w] of [[42645.5, 22456], [42652.5, 22451.5], [42655.5, 22458], [42650, 22461.5]]) maltaCanopy.plant("ficus", u, w, 6.8);
  }
  // Four white globes on a cast-iron post.
  function globes(x, z) {
    const draw = (m, near) => {
      m.box(0.6, 0.5, 0.6, pale, 0, -0.1, 0);
      m.cyl(0.16, 0.1, 3.9, near ? 10 : 5, "#33403b", 0, 0.4, 0);
      if (near) for (const y of [0.9, 3.1]) m.cyl(0.21, 0.21, 0.16, 10, "#33403b", 0, y, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        m.beam([0, 3.9, 0], [Math.cos(a) * 0.5, 4.1, Math.sin(a) * 0.5], 0.035, "#33403b");
        m.blob(0.23, 0.23, 0.23, "#f4f0e4", Math.cos(a) * 0.52, 4.38, Math.sin(a) * 0.52, { glow: NIGHT, rough: 0 });
      }
      m.blob(0.25, 0.25, 0.25, "#f4f0e4", 0, 4.85, 0, { glow: NIGHT, rough: 0 });
    };
    W3D.put(x, z, m => draw(m, true), m => draw(m, false), {});
    W3D.round(x, z, 0.32, 4);
    W3D.streetLamp(x, groundH(x, z) + 4.5, z, { r: 13 });
  }
  // A square café parasol 3 m wide on a wooden post.
  function parasol(x, z, col = "#efe9da", size = 1, ry = TO_STREET) {
    const draw = (m, near) => {
      m.cyl(0.035, 0.035, 2.9, 5, wood);
      const prev = mark(m);
      m.at(prev[0], prev[1], prev[2], prev[3] + Math.PI / 4);
      m.cyl(2.12 * size, 0.1, 0.72, 4, col, 0, 2.3, 0);
      m.cyl(2.1 * size, 2.12 * size, 0.2, 4, col, 0, 2.12, 0, { cap: false });
      m.at(...prev);
      if (near) m.box(0.62, 0.12, 0.62, "#8c877c", 0, 0, 0);
    };
    W3D.put(x, z, m => draw(m, true), m => draw(m, false), { ry });
    W3D.round(x, z, 0.12, 2.2);
  }

  // ---------- Republic Square ----------
  const LIBRARY = [
    [42798.6, 22378.9],
    [42769.2, 22399.7],
  ];
  function library() {
    // Stefano Ittar's library of 1796, the last great building of the Knights.
    const F = frame(...LIBRARY),
      block = [LIBRARY[0], [42801.3, 22382], [42772.4, 22403.9], LIBRARY[1]],
      foot = groundH(...F.at(0, 1)),
      H = 8.8,
      D = 4.3;
    face(
      ...LIBRARY,
      (m, near, L) => {
        prism(m, block, foot + H, 66.4, stone, { under: pale });
        prism(m, block, 65.7, 65.75, shade, { lid: "#cdbb9a", open: [0, 1, 2, 3] });
        const p = 6.3,
          top = 66.4 - foot,
          n = near ? 12 : 6;
        for (let i = 0; i < 5; i++) {
          const u = (i - 2) * p,
            z = 0;
          harbourSights.parts.archWall(m, u - p / 2, u + p / 2, -1, H, -0.9, z, u, i === 2 ? 1.6 : 2.05, 4.5, n, stone, "#b99c69", true);
          m.pane(2, 3.6, "#3f3a33", u, 0, -D + 0.3, { trim: 5 });
          if (near) stJuliansSights.parts.ring(m, u, 4.5, 0, i === 2 ? 1.6 : 2.05, 0.4, 0.12, pale, 12);
        }
        for (const s of both) {
          m.box((L - 5 * p) / 2, H + 1, D, stone, (s * (L + 5 * p)) / 4, -1, -D / 2, { trim: 1 });
          for (let i = 0; i < 3; i++) {
            const u = s * (p * (i + 0.5));
            for (const e of both) {
              m.box(0.5, 6.4, 0.2, pale, u + e * 0.36, 0.7, 0.1);
              m.box(0.46, 8, 0.2, pale, u + e * 0.36, 10.1, 0.1);
              if (near) m.box(0.62, 0.4, 0.34, pale, u + e * 0.36, 17.7, 0.15);
            }
            m.box(1.5, 0.9, 0.34, pale, u, -0.2, 0.17);
          }
        }
        for (const [y, h, d] of [[7.2, 0.5, 0.35], [7.7, 0.3, 0.6], [9.2, 0.35, 0.3], [18.1, 0.7, 0.3], [18.8, 0.45, 1]]) m.box(L + d * 0.8, h, d, pale, 0, y, d / 2);
        balustrade(m, near, -L / 2, -4.6, top, 0.05);
        balustrade(m, near, 4.6, L / 2, top, 0.05);
        // The middle: porch, balcony, great niche and pediment.
        for (const s of both) for (const u of [2.35, 3.3]) column(m, near, s * u, 0.7, 1.9, 0.36, 6.3, "ionic");
        for (const s of both) m.box(2, 0.7, 1.5, pale, s * 2.82, 0, 1.8);
        m.box(8, 1, 2.8, pale, 0, 7, 1.3);
        m.box(8.4, 0.3, 3.1, pale, 0, 8, 1.4);
        balustrade(m, near, -4, 4, 8.3, 2.5);
        for (const s of both) m.box(0.4, 1.02, 2.2, pale, s * 3.95, 8.3, 1.3);
        doorway(m, near, 0, 9.4, 4, 8.2, { col: "#c5a873", trim: 3, t: 0.5 });
        casement(m, near, 0, 9.4, 1.7, 3.6, { shut: true, head: "peak", z: 0.05 });
        for (const s of both) {
          column(m, near, s * 1.55, 9.4, 0.4, 0.2, 4.2, "ionic");
          for (const i of [1, 2]) {
            casement(m, near, s * i * p, 10.6, 1.45, 2.9, { shut: true, head: i === 1 ? "peak" : "flat" });
            // The oval lights under the cornice.
            disc(m, s * i * p, 16.1, 0.05, 0.86, pale);
            disc(m, s * i * p, 16.1, 0.08, 0.62, dark);
          }
        }
        m.box(9.6, 1.6, 0.4, stone, 0, 19.2, 0.1);
        gable(m, 0, 19.25, 9.6, 2.2, 0, 0.85, stone, pale);
        m.box(2.4, top - 18.6, 0.6, pale, 0, 20.4, -0.4);
        m.beam([0, top + 1.5, -0.6], [0, top + 7.5, -0.6], 0.06, "#e8e6df");
        m.malteseFlag(0.05, top + 5.6, -0.6, 2.4, 1.6);
        if (near) spinola.parts.letters(m, "BIBLIOTHECA", 0, 7.3, 2.72, 0.36, "#5c4a30");
      },
      foot,
    );
    fence(block, foot + H, 66.4);
    for (let i = 0; i <= 5; i++) W3D.block(...F.at((i - 2.5) * 6.3, -0.45), i === 2 || i === 3 ? 3 : 2.1, 1, F.ry, foot - 1, foot + H);
    for (const s of both) {
      W3D.block(...F.at(s * 16.9, -D / 2), 2.3, D, F.ry, foot - 1, foot + H);
      W3D.block(...F.at(s * 2.82, 1.8), 2, 1.5, F.ry, foot - 1, foot + 7);
    }
    const [x, z] = F.at(0, -2);
    W3D.lamp(x, foot + 5, z, 9, "#ffdfa8", 0.6);
  }
  function victoria() {
    // Giuseppe Valenti's statue of 1891: the queen sits in marble with a shawl of Maltese lace.
    const M = "#eceae4",
      x = 42772.3,
      z = 22375.2;
    const queen = (m, near) => {
      for (const [w, y] of [[4, 0.2], [3.3, 0.4], [2.7, 0.65]]) m.box(w, 0.4, w, M, 0, y - 0.4, 0);
      m.box(1.9, 0.4, 2, M, 0, 0.6, 0);
      m.box(1.55, 1.9, 1.65, M, 0, 0.9, 0);
      m.box(1.95, 0.24, 2.05, M, 0, 2.75, 0);
      const S = statues.sculptor(m, [0, 2.98, 0], 0, 1.55, near, false);
      m.box(1.25, 1.1, 0.9, "#dedbd2", 0, 2.98, -0.35);
      m.box(0.95, 0.72, 0.16, "#dedbd2", 0, 4, -0.68, { tx: 0.7 });
      S.body([[0, 0.4, 0.36, 0.1, 0, 0.16], [0.28, 0.36, 0.36, 0.1, 0, 0.14], [0.52, 0.32, 0.36, 0.07, 0, 0.08], [0.64, 0.24, 0.26, 0.04, 0, -0.06], [0.9, 0.19, 0.16, 0.02, 0, -0.16], [1.1, 0.21, 0.15, 0.03, 0, -0.17], [1.22, 0.15, 0.1, 0, 0, -0.17], [1.27, 0.07, 0.07, 0, 0, -0.17]], M);
      S.limb([[0.2, 1.12, -0.16, 0.07], [0.31, 0.88, -0.06, 0.06], [0.24, 0.74, 0.16, 0.045]], M);
      S.limb([[-0.2, 1.12, -0.16, 0.07], [-0.33, 0.88, -0.04, 0.06], [-0.3, 0.72, 0.2, 0.045]], M);
      statues.head(S, 1.36, -0.16, M, { hair: "long", veil: true, close: near });
      m.beam([-0.46, 4.05, 0.3], [-0.5, 5.1, 0.42], 0.03, M);
      if (near) m.blob(0.3, 0.3, 0.05, "#5a5148", 0, 2, 0.84, { rough: 0.1 });
    };
    W3D.put(x, z, m => queen(m, true), m => queen(m, false), { ry: TO_STREET });
    const y = groundH(x, z);
    W3D.mass(x, z, 4, 4, TO_STREET, y - 0.5, y + 0.2);
    W3D.mass(x, z, 3.3, 3.3, TO_STREET, y, y + 0.4);
    W3D.block(x, z, 2.2, 2.2, TO_STREET, y, y + 5.4);
  }
  // Clipped rows of ficus on both sides of the square: bare stems below, a flat box of leaves above.
  function hedges() {
    const rows = [
      [42772.6, 22347.2, 42789.6, 22370, 4.2],
      [42747.2, 22365.4, 42760.2, 22383, 3.7],
      [42762.4, 22387.4, 42769.4, 22396.6, 3.8],
      [42772, 22394, 42774.6, 22389.4, 3.6],
    ];
    for (const [a, b, c, d, w] of rows) {
      const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 4.4)),
        ry = Math.atan2(c - a, d - b),
        len = Math.hypot(c - a, d - b) / n;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          x = lerp(a, c, t),
          z = lerp(b, d, t),
          y = groundH(x, z);
        const draw = (m, near) => {
          m.box(w, 3.7, len + 0.05, i % 2 ? "#4f6b35" : "#54703a", 0, 2.7, 0);
          for (const s of both) {
            m.beam([s * w * 0.24, -0.2, s * len * 0.2], [s * w * 0.27, 2.9, s * len * 0.16], 0.13, "#6d6355");
            if (near) m.beam([s * w * 0.27, 2, s * len * 0.17], [s * w * 0.4, 2.9, -s * len * 0.1], 0.07, "#6d6355");
          }
        };
        W3D.put(x, z, m => draw(m, true), m => draw(m, false), { ry });
        for (const s of both) {
          const [dx, dz] = turn(s * w * 0.24, s * len * 0.2, ry);
          W3D.round(x + dx, z + dz, 0.2, 2.8);
        }
        W3D.block(x, z, w, len, ry, y + 2.7, y + 6.3);
      }
    }
  }
  // The café terraces of the square. `table` draws two chairs at a small round table.
  function terraces(table, chairs) {
    const along = [0.602, 0.798],
      across = [0.798, -0.602];
    const field = (x, z, nu, nv, step, skip = () => false) => {
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          if (skip(i, j)) continue;
          const a = x + across[0] * i * step + along[0] * j * step,
            b = z + across[1] * i * step + along[1] * j * step;
          parasol(a, b);
          for (const s of LOW ? [1] : both) {
            const u = a + along[0] * s * 0.95 + across[0] * s * 0.3,
              v = b + along[1] * s * 0.95 + across[1] * s * 0.3;
            W3D.put(u, v, m => table(m, false), null, { ry: TO_STREET + ((i + j) % 2) * 0.6 });
            W3D.block(u, v, 1.5, 0.7, TO_STREET, groundH(u, v) - 0.5, groundH(u, v) + 0.8, false);
          }
          if ((i + j) % 3 === 0) chairs(a + along[0] * 0.95 + across[0] * 0.3, b + along[1] * 0.95 + across[1] * 0.3, TO_STREET + ((i + j) % 2) * 0.6);
        }
    };
    field(42764.6, 22358, 3, 6, 3.15, (i, j) => i === 0 && j > 4);
    field(42753.6, 22366.6, 2, 3, 3.2);
    field(42762.2, 22379, 2, 2, 3.4);
    for (const [x, z] of [[42764.8, 22366.5], [42771.8, 22361.2], [42768.4, 22380.6], [42781.6, 22371.4]]) globes(x, z);
  }

  // ---------- the palace and St George's Square ----------
  function palace() {
    const long = (m, near, L, g, portals, first = 0) => {
      const low = Math.min(g(-L / 2), g(L / 2)) - 0.5,
        n = Math.round(L / 5),
        p = L / n,
        top = 58.6 - m.y;
      m.box(L, 1 - low, 0.2, "#d9c090", 0, low, 0.1);
      m.box(L, 0.2, 0.16, pale, 0, 6.9, 0.08);
      for (const [y, h, d] of [[top - 1.2, 0.5, 0.35], [top - 0.7, 0.3, 0.7], [top - 0.4, 0.3, 1.1]]) m.box(L + d, h, d, pale, 0, y, d / 2);
      balustrade(m, near, -L / 2, L / 2, top, 0.3);
      for (let i = first; i < n; i++) {
        const u = (i + 0.5) * p - L / 2,
          y = g(u),
          gate = portals.some(q => Math.abs(q - u) < 3.2);
        casement(m, near, u, 8, 1.35, 2.9, { shut: true, z: 0.03 });
        if (gate) continue;
        balcony(m, near, u, 7.7, 2.2, 0.6);
        casement(m, near, u, Math.max(3.6, y + 3.4), 1.1, 1.5, { shut: true });
        if (i % 3 !== 1) m.pane(0.9, 0.95, green, u - 0.3, y + 1.1, 0.12, { trim: 2.75 });
        if (near && i % 5 === 2) m.pane(0.9, 1.1, white, u + 2.2, y + 1.7, 0.03, { trim: 3 });
      }
      for (const u of portals) {
        const y = g(u) - 0.2;
        // The gates stand open: behind them a vaulted passage leads to the courtyards (streets/districts.js).
        harbourSights.parts.archWall(m, u - 3.2, u + 3.2, y - 0.4, 7, -0.3, 0.35, u, 1.4, y + 4.3, near ? 12 : 6, pale, shade, true);
        m.pane(4.4, 58.6 - m.y - 6.9, pale, u, 6.9, 0.03, { trim: 1 });
        if (near) {
          stJuliansSights.parts.ring(m, u, y + 4.3, 0.33, 1.4, 0.4, 0.16, pale, 12);
          for (const s of both) m.box(0.1, 4.2, 1.35, green, u + s * 1.42, y + 0.1, -0.85, { trim: 2 });
        }
        for (const s of both) {
          m.box(2, 1.3, 1.1, pale, u + s * 2.45, y, 0.75);
          for (const e of both) {
            const x = u + s * 2.45 + e * 0.48;
            m.cyl(0.36, 0.33, 5.6 - y - 1.3, near ? 14 : 7, "#e2c997", x, y + 1.3, 0.85, { glow: 24 });
            if (near) for (let j = 0; j < 7; j++) m.cyl(0.42, 0.42, 0.3, 14, pale, x, y + 1.4 + j * 0.58, 0.85, { glow: 24 });
          }
          m.box(2.1, 1.2, 1.2, pale, u + s * 2.45, 5.6, 0.75);
        }
        m.box(7.3, 0.35, 1.5, pale, u, 6.75, 0.75);
        railing(m, near, u - 3.4, u + 3.4, 7.1, 1.4, 1);
        if (near) for (const s of both) m.box(0.05, 1, 1.3, iron, u + s * 3.4, 7.1, 0.75);
      }
      return top;
    };
    const F = face([42843.3, 22292.4], [42779.3, 22340.4], (m, near, L, g) => {
      long(m, near, L, g, [-13, 21]);
      // Long closed balconies wrap both corners.
      for (const s of both) gallery(m, near, s * (L / 2 - 3.6), 7.5, 8.4, 3.6, 1.25, "#2b4a40");
    });
    for (const u of [-13, 21])
      for (const s of both) {
        const [x, z] = F.at(u + s * 2.45, 0.75);
        W3D.block(x, z, 2, 1.1, F.ry, groundH(x, z) - 1, groundH(x, z) + 7);
      }
    face([42779.3, 22340.4], [42799.5, 22367.4], (m, near, L, g) => {
      long(m, near, L, g, [], 3);
      gallery(m, near, -L / 2 + 6.4, 7.5, 13.4, 3.6, 1.25, "#2b4a40");
      for (const u of [-14, -9.5, -5]) casement(m, near, u, 3.6, 1.1, 1.5, { shut: true });
    });
    face([42902.1, 22370.8], [42843.3, 22292.4], (m, near, L, g) => {
      long(m, near, L, g, [2]);
      gallery(m, near, L / 2 - 4.4, 7.5, 9.6, 3.6, 1.25, "#2b4a40");
    });
    // The tower over the roofs, where the signals of the city were hoisted.
    const tower = (m, near) => {
      m.box(6.4, 14, 6.4, stone, 0, -8, 0, { trim: 1 });
      m.box(7, 0.5, 7, pale, 0, 6, 0);
      m.box(4.6, 8.6, 4.6, stone, 0, 6.3, 0, { trim: 1 });
      m.box(5.2, 0.45, 5.2, pale, 0, 14.9, 0);
      for (let i = 0; i < 4; i++) {
        const [x, z] = turn(0, 2.32, (i * Math.PI) / 2);
        m.pane(1.1, 2.6, dark, x, 9.4, z, { ry: (i * Math.PI) / 2, trim: 5 });
      }
      m.beam([0, 15.3, 0], [0, 21, 0], 0.07, "#e8e6df");
      m.malteseFlag(0.05, 19.4, 0, 2.6, 1.7);

    };
    W3D.put(42870, 22340, m => tower(m, true), m => tower(m, false), { y: 58.6, ry: F.ry });
  }
  function guard() {
    const A = [42776.3, 22289.1],
      B = [42790, 22279.1],
      D = 4.2,
      F = frame(A, B),
      floor = Math.max(groundH(...F.at(-8, 0.4)), groundH(...F.at(8, 0.4))) + 0.12;
    face(
      A,
      B,
      (m, near, L) => {
        m.box(L + 0.6, 1.6, D + 0.8, pale, 0, -1.6, -D / 2 + 0.3);
        for (let i = 0; i < 6; i++) column(m, near, ((i - 2.5) * (L - 1.2)) / 5, 0, -0.55, 0.5, 5, "doric");
        m.box(L, 0.6, D, pale, 0, 5, -D / 2, { trim: 1 });
        m.box(L - 0.1, 0.62, D - 0.1, "#dfc491", 0, 5.6, -D / 2);
        m.box(L + 0.9, 0.34, D + 0.6, pale, 0, 6.2, -D / 2 + 0.2);
        balustrade(m, near, -L / 2, L / 2, 6.54, 0);
        m.pane(L, 5, "#e3cb98", 0, 0, -D + 0.05, { trim: 1 });
        doorway(m, near, 0, 0, 2, 4.2, { z: -D + 0.06, col: "#2f2722" });
        for (const s of both) {
          for (const u of [3.4, 6.6]) casement(m, near, s * u, 0.6, 1.3, 2.7, { shut: true, z: -D + 0.06, head: "none" });
          m.box(0.5, 5, 0.6, pale, s * (L / 2 - 0.3), 0, -D + 0.3);
        }
        // Attic with the Latin inscription of 1814 under the royal arms.
        m.box(10.4, 2, 1.4, pale, 0, 6.5, -2.4, { trim: 1 });
        balustrade(m, near, -5.2, -1.8, 8.5, -2);
        balustrade(m, near, 1.8, 5.2, 8.5, -2);
        m.box(3.4, 0.9, 1, pale, 0, 8.5, -2.2);
        m.blob(0.72, 0.95, 0.24, "#dcc08c", 0, 10, -1.75, { rough: 0.05 });
        m.blob(0.36, 0.3, 0.24, "#dcc08c", 0, 11, -1.75, { rough: 0.1 });
        for (const s of both) {
          m.blob(0.36, 0.72, 0.3, "#dcc08c", s * 0.98, 10, -1.8, { rough: 0.16 });
          m.blob(0.24, 0.27, 0.26, "#dcc08c", s * 0.84, 10.85, -1.7, { rough: 0.16 });
          m.blob(0.5, 0.22, 0.26, "#dcc08c", s * 1.15, 9.45, -1.75, { rough: 0.16 });
        }
        disc(m, 0, 6.62, 0.36, 0.56, "#d8cfb8");
        disc(m, 0, 6.62, 0.39, 0.47, "#22262a");
        if (near) {
          m.beam([0, 6.62, 0.41], [0, 6.98, 0.41], 0.02, white);
          m.beam([0, 6.62, 0.41], [0.22, 6.72, 0.41], 0.025, white);
          for (let i = 0; i < 12; i++) m.box(0.03, 0.03, 0.01, white, Math.sin((i * TAU) / 12) * 0.4, 6.61 + Math.cos((i * TAU) / 12) * 0.4, 0.4);
          spinola.parts.letters(m, "MAGNAE ET INVICTAE BRITANNIAE", 0, 7.95, -1.67, 0.2, "#7a6644");
          spinola.parts.letters(m, "MELITENSIVM AMOR ET EVROPAE VOX", 0, 7.55, -1.67, 0.2, "#7a6644");
          spinola.parts.letters(m, "HAS INSVLAS CONFIRMAT A D 1814", 0, 7.15, -1.67, 0.2, "#7a6644");
        }
        m.beam([0, 11, -2.4], [0, 17, -2.4], 0.07, "#e8e6df");
        m.malteseFlag(0.05, 15.2, -2.4, 2.6, 1.7);
      },
      floor,
    );
    W3D.mass(...F.at(0, -D / 2 + 0.3), F.L + 0.6, D + 0.8, F.ry, floor - 1.6, floor);
    for (let i = 0; i < 6; i++) W3D.round(...F.at(((i - 2.5) * (F.L - 1.2)) / 5, -0.55), 0.55, 5, floor);
    W3D.block(...F.at(0, -D - 0.4), F.L, 0.8, F.ry, floor - 1, floor + 9);
    W3D.block(...F.at(0, -D / 2), F.L, D, F.ry, floor + 5, floor + 7.4);
    const wing = (a, b, whitewash) =>
      face(a, b, (m, near, L, g) => {
        const top = 50.4 - m.y,
          low = Math.min(g(-L / 2), g(L / 2)) - 0.5,
          n = Math.round(L / 4.4);
        if (whitewash) m.pane(L, top - low, "#efe8d8", 0, low, 0.02, { trim: 3 });
        for (const [y, h, d] of [[top - 0.7, 0.3, 0.3], [top - 0.4, 0.3, 0.7]]) m.box(L + d * 0.5, h, d, pale, 0, y, d / 2);
        balustrade(m, near, -L / 2, L / 2, top, 0.2);
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * L,
            y = g(u),
            frame = whitewash ? "#e2d8c2" : pale;
          casement(m, near, u, Math.max(3.9, y + 3.7), 1.1, 1.6, { shut: !whitewash, frame });
          if (i % 3 === 1) {
            m.pane(1.4, 2.6, whitewash ? "#5a4231" : green, u, y, 0.08, { trim: 2 });
            if (near) for (const s of both) m.box(0.2, 2.8, 0.16, frame, u + s * 0.8, y, 0.08);
          } else casement(m, near, u, y + 1, 1.1, whitewash ? 1.3 : 1.7, { shut: !whitewash, frame, head: "none" });
        }
      });
    wing([42750.3, 22303.5], [42773.8, 22285.8], true);
    wing([42787.4, 22275.5], [42814.1, 22255.4], false);
  }
  // Water that rises straight from the paving, between the palace and the Main Guard.
  const FOUNTAIN = [
    [42786.8, 22304],
    [42805, 22290],
    [42811.4, 22298.2],
    [42793.1, 22312.2],
  ];
  function square() {
    const mid = [42799, 22301.2];
    const inset = (u, v) => [
      lerp(lerp(FOUNTAIN[0][0], FOUNTAIN[1][0], u), lerp(FOUNTAIN[3][0], FOUNTAIN[2][0], u), v),
      lerp(lerp(FOUNTAIN[0][1], FOUNTAIN[1][1], u), lerp(FOUNTAIN[3][1], FOUNTAIN[2][1], u), v),
    ];
    const LINES = [
      [42770.6, 22303.6, 42806, 22276.4],
      [42806, 22276.4, 42811, 22282],
      [42770.6, 22303.6, 42774.6, 22308.8],
      [42788.4, 22326.8, 42823.4, 22299],
      [42823.4, 22299, 42819.6, 22294],
      [42788.4, 22326.8, 42784.6, 22321.8],
    ];
    const floor = (m, near) => {
      carpet(m, FOUNTAIN, 0.07, "#5f6463", near ? 2 : 6);
      carpet(m, [inset(0.1, 0.24), inset(0.9, 0.24), inset(0.9, 0.76), inset(0.1, 0.76)], 0.085, "#3f4546", near ? 2 : 6);
      for (const [a, b, c, d] of near ? LINES : []) {
        const l = Math.hypot(c - a, d - b),
          u = (-(d - b) / l) * 0.13,
          v = ((c - a) / l) * 0.13;
        carpet(m, [[a - u, b - v], [c - u, d - v], [c + u, d + v], [a + u, b + v]], 0.065, "#d6d0c0", 2);
      }
      if (!near) return;
      const prev = mark(m);
      for (let i = 0; i < 12; i++)
        for (const v of [0.36, 0.64]) {
          const [x, z] = inset(0.14 + (i * 0.72) / 11, v),
            h = 0.7 + 0.8 * Math.abs(Math.sin(i * 0.9 + v * 4));
          m.at(x, groundH(x, z) + 0.08, z, 0);
          // A thin rope of water that breaks into drops at the top.
          m.cyl(0.022, 0.012, h, 5, "#dcebec", 0, 0, 0, { cap: false });
          for (let k = 0; k < 6; k++) {
            const a = k * 2.4,
              e = 0.03 + 0.022 * k;
            m.blob(0.028, 0.04, 0.028, "#eef6f6", Math.cos(a) * e, h + 0.1 - 0.035 * k * k * 0.5, Math.sin(a) * e, { rough: 0 });
          }
        }
      m.at(...prev);
    };
    W3D.put(...mid, m => floor(m, true), m => floor(m, false), {});
    W3D.skin([...FOUNTAIN], 0.075);
    // Two lamps whose heads open like flowers.
    for (const [x, z] of [[42816.4, 22285], [42779.2, 22311.4]]) {
      const lamp = (m, near) => {
        m.cyl(0.13, 0.09, 6, near ? 10 : 5, "#2b2f31");
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5;
          m.beam([0, 5.4, 0], [Math.cos(a) * 1.1, 6.1, Math.sin(a) * 1.1], 0.04, "#2b2f31");
          m.blob(0.85, 0.07, 0.42, "#2b2f31", Math.cos(a) * 1.5, 6.2, Math.sin(a) * 1.5, { rough: 0 });
          m.blob(0.3, 0.05, 0.3, "#fff1d0", Math.cos(a) * 1.5, 6.12, Math.sin(a) * 1.5, { glow: NIGHT, rough: 0 });
        }
      };
      W3D.put(x, z, m => lamp(m, true), m => lamp(m, false), {});
      W3D.round(x, z, 0.2, 6);
      W3D.streetLamp(x, groundH(x, z) + 5.8, z, { r: 17 });
    }
    // Planters with small trees and benches along the two short sides, parasols before the white wing, three flags.
    const planters = [
      [42757.2, 22314.4], [42761.7, 22320.3], [42765.8, 22325.8], [42769.8, 22331.2],
      [42819, 22265.6], [42823.4, 22271.4],
      [42766.8, 22298.8], [42772.6, 22294.4], [42794.6, 22277.2], [42799.8, 22273.2],
    ];
    for (const [i, [x, z]] of planters.entries()) {
      const ry = i < 6 ? Math.atan2(0.602, 0.798) + Math.PI / 2 : 0.646;
      W3D.put(
        x,
        z,
        m => {
          m.box(1.5, 0.72, 1.5, "#d9cdb0", 0, -0.05, 0, { trim: 1 });
          m.floor(1.3, 1.3, "#5d4a36", 0, 0.68, 0);
          m.box(1.7, 0.09, 0.55, wood, 0, 0.42, 1.05, { trim: 2 });
          for (const s of both) m.box(0.1, 0.44, 0.45, iron, s * 0.7, 0, 1.05);
        },
        null,
        { ry },
      );
      W3D.block(x, z, 1.6, 1.6, ry, groundH(x, z) - 0.5, groundH(x, z) + 0.72, false);
      const [dx, dz] = turn(0, 1.05, ry);
      W3D.seats(x + dx, z + dz, groundH(x + dx, z + dz) + 0.51, ry, [[-0.4, 0, 0], [0.4, 0, 0]]);
      maltaCanopy.plant("holm", x, z, 2.6, { y: groundH(x, z) + 0.66 });
    }
    for (const [x, z] of [[42760.2, 22299.4], [42764.2, 22296.4], [42768.2, 22293.4], [42772, 22290.4]]) parasol(x, z, "#efe9da", 1.05);
    for (const [x, z, eu] of [[42766.6, 22302.6], [42771.8, 22298.6, 1], [42778, 22293.8], [42796.6, 22279.6]]) {
      const pole = m => {
        m.cyl(0.07, 0.04, 8.4, 6, "#eceae4");
        eu ? m.flag(0.05, 6.9, 0, 2, 1.3, ["#2c4a94"]) : m.malteseFlag(0.05, 6.9, 0, 2, 1.3);
      };
      W3D.put(x, z, pole, pole, { ry: 0.646 });
      W3D.round(x, z, 0.12, 6);
    }
    // Sette Giugno, the four who fell in the rising of 1919 (Anton Agius, 1986).
    const X = 42826.3,
      Z = 22278.9;
    const seventh = (m, near) => {
      m.box(5, 0.5, 4, "#cfc4aa", 0, -0.2, 0);
      m.box(3.4, 1.1, 2.2, "#b9ad93", 0, 0.2, 0, { trim: 1, tx: 0.94, tz: 0.9 });
      const S = [[-1, 0, 0.5, "high", "down"], [0.1, -0.3, 0, "open", "high"], [1.1, 0.1, -0.5, "chest", "down"]];
      for (const [u, v, ry, left, right] of S) statues.standing(m, [u, 1.28, v], ry, 1.2, near, { col: statues.DARK, robe: false, hair: "short", left, right });
      m.blob(0.85, 0.24, 0.32, "#3f3a33", 0.2, 1.45, 0.65, { rough: 0.1 });
    };
    W3D.put(X, Z, m => seventh(m, true), m => seventh(m, false), { ry: Math.atan2(-0.798, 0.602) });
    W3D.block(X, Z, 5, 4, Math.atan2(-0.798, 0.602), groundH(X, Z) - 0.6, groundH(X, Z) + 2.6);
  }

  function build(patio) {
    const chairs = (x, z, ry) => W3D.seats(x, z, groundH(x, z) + 0.52, ry, [[-0.68, 0, Math.PI / 2], [0.68, 0, -Math.PI / 2]]);
    paving();
    parliament();
    opera();
    ferreria();
    gateArcade();
    churches();
    museum();
    courts();
    siege();
    library();
    victoria();
    hedges();
    terraces(patio, chairs);
    palace();
    guard();
    square();
  }
  return { prepare, draw, roof, build };
})();
