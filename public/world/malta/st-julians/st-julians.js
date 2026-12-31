// Real buildings and street furniture around Paceville that the map only
// gives as plain outlines. Shapes follow openly licensed photographs; the
// list of photographs is in docs/MALTA-PHOTOS.md.
"use strict";
const stJuliansSights = (() => {
  const cream = "#ecd6ab",
    pale = "#f3e6c8",
    stone = "#e2c18a",
    shade = "#6d5c49",
    iron = "#25282a",
    glass = "#4b5a63";
  const near1 = (f, x0, z0) => f.type < 100 && Math.abs(f.x0 - x0) < 1 && Math.abs(f.z0 - z0) < 1;
  const is = {
    westin: f => near1(f, 40797.3, 19307.9),
    wilga: f => near1(f, 40872.1, 19616),
    stables: f => near1(f, 40855.3, 19627.6),
  };
  const TOWER = 15801160,
    CAFE = 15802463,
    POLICE = new Set([15801018, 15805494]),
    COLLEGE = 15771028,
    SEAFRONT = 15772100,
    BEHIND = 15770966,
    PALACE = 15338318,
    BARRACKS = new Set([15767902, 15774852, 15767461]);
  const ESTATE = new Set([
    15767498, 15767519, 15767540, 15767561, 15767582, 15767623, 15767644, 15767689, 15767710, 15765651, 15765672, 15765693,
  ]);
  // Portomaso: flats round the marina, and the Hilton above it.
  const FLATS = new Map([
    [15732954, ["#e8c486", 28.5]], [15732847, ["#e0a052", 30]], [15732876, ["#e09c4c", 31]], [15732905, ["#e3a558", 31.5]],
  ]),
    HILTON = new Map([[15738462, 34.5], [15729539, 30]]);
  // How far each roof lies below the top of its walls.
  const PARAPET = new Map([
    [SEAFRONT, 0.6], [CAFE, 0.3], [COLLEGE, 0.5], [PALACE, 0.1],
    ...[...POLICE, ...HILTON.keys()].map(id => [id, 1]),
    ...[...FLATS.keys()].map(id => [id, 3.6]),
    ...[...BARRACKS].map(id => [id, 0.5]),
    ...[...ESTATE].map(id => [id, 0.6]),
  ]);
  const COURT = [
    [40880, 19737], [40888, 19732], [40897, 19729], [40903, 19711], [40907, 19703], [40914, 19714], [40925, 19727],
    [40940, 19738], [40944, 19748], [40925, 19764], [40906, 19764], [40906, 19752], [40895, 19747],
  ];
  const roundabout = (x, z) => (x - 40925) ** 2 + (z - 19764) ** 2 < 21 ** 2;
  const basin = (x, z) => x > 40868 && x < 41046 && z > 19776 && z < 19932;
  // The bridge from Gzira to Manoel Island: two carriageways that meet on the island. Each line runs with the water on its
  // left. The ground itself carries the deck, so that cars and people cross it, and the side walls hide where it drops.
  const BRIDGE = [
    [[41201.6, 21702.1], [41240.6, 21716.4]],
    [[41240, 21717.9], [41214.3, 21696.7]],
  ];
  const bridgeDeck = (x, z) => 2 + (31 - (x - 41210.6) * 0.87 - (z - 21700.3) * 0.493) / 33;
  function bridge(x, z) {
    if (Math.abs(x - 41221) > 32 || Math.abs(z - 21706) > 28) return null;
    for (const [[a, b], [c, d]] of BRIDGE) {
      const L = Math.hypot(c - a, d - b);
      if (((x - a) * (b - d) + (z - b) * (c - a)) / L > 5) return null;
    }
    const along = (x - 41210.6) * 0.87 + (z - 21700.3) * 0.493;
    return along > -7 && along < 34 ? bridgeDeck(x, z) : null;
  }
  // The quays are level; the ground only climbs behind them.
  function level(x, z, h) {
    const r = (x - 40925) ** 2 + (z - 19764) ** 2;
    if (r < 34 * 34) h = lerp(10.6, h, smooth(17, 34, Math.sqrt(r)));
    if (!basin(x, z)) return h;
    const d = malta.distance(x, z),
      k = smooth(11, 25, d) + smooth(41012, 41046, x);
    return k < 1 ? lerp(1.9, h, k) : h;
  }
  // The outlines standing in the marina are moored boats, not houses.
  function prepare(f) {
    if (f.type >= 100) return true;
    f.parapet ??= PARAPET.get(f.id) ?? (is.westin(f) ? 1.2 : is.wilga(f) || is.stables(f) ? 0.9 : 0);
    return !(basin(f.x0, f.z0) && basin(f.x1, f.z1) && malta.distance((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2) < 1);
  }
  const high = f => Math.max(...f.pts.map(([x, z]) => groundH(x, z)));
  function roof(f, base) {
    if (f.id === SEAFRONT) return Math.max(...f.pts.filter(([, z]) => z > 19235).map(([x, z]) => groundH(x, z))) + 7.4;
    if (f.id === TOWER || f.id === CAFE) return high(f) + 3.3;
    if (POLICE.has(f.id)) return high(f) + (f.val ? 12.4 : 12.2);
    if (FLATS.has(f.id)) return FLATS.get(f.id)[1];
    if (HILTON.has(f.id)) return HILTON.get(f.id);
    if (f.id === COLLEGE) return high(f) + 6.9;
    if (f.id === BEHIND) return high(f) + 6.8;
    if (f.id === PALACE) return high(f) + 7.6;
    if (BARRACKS.has(f.id)) return high(f) + 9;
    if (ESTATE.has(f.id)) return high(f) + 12.6;
    if (is.westin(f)) return base + 22.6;
    if (is.wilga(f) || is.stables(f)) return Math.max(...f.pts.map(([x, z]) => groundH(x, z))) + 7.7;
    return null;
  }

  // Plain walls and a flat top, then a local frame for each wall: x runs to
  // the right as seen from the street, z points out of it, y 0 is the ground.
  function shell(m, f, top, colour, trim, face) {
    const p = f.pts,
      n = p.length,
      [r, g, b] = rgbOf(colour);
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [x, z] = p[i],
        [u, v] = p[(i + 1) % n];
      area += x * v - u * z;
    }
    const s = area > 0 ? 1 : -1,
      prev = [m.x + m.ox, m.y, m.z + m.oz, m.ry];
    m.at(m.ox, 0, m.oz, 0);
    const k = m.n,
      cap = rgbOf(malteseBuilding.roofPaint(true, p[0][0] * 7 + p[0][1])),
      faces = THREE.ShapeUtils.triangulateShape(
        p.map(([x, z]) => new THREE.Vector2(x, z)),
        [],
      );
    m.room(n, faces.length * 3);
    for (const [x, z] of p) m.v(x - m.ox, top, z - m.oz, ...cap, 12);
    for (const [i, j, l] of faces) m.t(k + i, k + l, k + j);
    for (let i = 0; i < n; i++) {
      const [a, c] = p[i],
        [d, e] = p[(i + 1) % n],
        L = Math.hypot(d - a, e - c);
      if (L < 0.2) continue;
      const nx = ((e - c) / L) * s,
        nz = (-(d - a) / L) * s,
        y0 = groundH(a, c),
        y1 = groundH(d, e),
        low = Math.min(y0, y1);
      m.at((a + d) / 2, low, (c + e) / 2, Math.atan2(nx, nz));
      const f0 = m.n;
      m.room(4, 6);
      for (const [u, h, q] of [[-L / 2, -0.7, 0.86], [L / 2, -0.7, 0.86], [L / 2, top - low, 1], [-L / 2, top - low, 1]])
        m.v(u, h, 0, r * q, g * q, b * q, trim * 8);
      m.t(f0, f0 + 1, f0 + 2);
      m.t(f0, f0 + 2, f0 + 3);
      // The ground can fall along the wall. foot(u) follows it.
      const [ax] = turn(a - (a + d) / 2, c - (c + e) / 2, -m.ry),
        left = ax < 0 ? y0 : y1,
        right = ax < 0 ? y1 : y0;
      face(m, L, top - low, u => lerp(left, right, clamp(u / L + 0.5, 0, 1)) - low, nx, nz, i);
    }
    m.at(...prev);
  }
  // A round-headed ring of cut stone, standing proud of the wall.
  function ring(m, x, y, z, r, w, d, colour, n = 9) {
    const [cr, cg, cb] = rgbOf(colour),
      f = m.n;
    m.room((n + 1) * 4, n * 18);
    for (let i = 0; i <= n; i++) {
      const a = (Math.PI * i) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      for (const [q, e, k] of [[r, z, 0.8], [r, z + d, 1], [r + w, z + d, 1], [r + w, z, 0.9]])
        m.v(x + c * q, y + s * q, e, cr * k, cg * k, cb * k, 24);
      if (i)
        for (const j of [0, 1, 2]) {
          const a = f + (i - 1) * 4 + j,
            b = f + i * 4 + j;
          m.t(a, b, a + 1);
          m.t(b, b + 1, a + 1);
        }
    }
  }
  function fan(m, x, y, z, r, colour, tag = 0, n = 9) {
    // the half disc that fills an arch
    const [cr, cg, cb] = rgbOf(colour),
      f = m.v(x, y, z, cr, cg, cb, tag);
    m.room(n + 1, n * 3);
    for (let i = 0; i <= n; i++) {
      const a = (Math.PI * i) / n;
      m.v(x + Math.cos(a) * r, y + Math.sin(a) * r, z, cr, cg, cb, tag);
      if (i) m.t(f, f + i, f + i + 1);
    }
  }
  function balusters(m, w, x, y, z, near, ry = 0) {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      at = (u, v = 0) => [x + c * u + s * v, z - s * u + c * v];
    m.box(w, 0.12, 0.24, pale, x, y, z, { ry, trim: 3 });
    m.box(w + 0.06, 0.13, 0.28, pale, x, y + 0.82, z, { ry, trim: 3 });
    const n = Math.max(2, Math.round(w / (near ? 0.26 : 0.8)));
    for (let i = 0; i < n; i++) {
      const [p, q] = at(-w / 2 + (w * (i + 0.5)) / n);
      near
        ? (m.cyl(0.05, 0.085, 0.32, 5, pale, p, y + 0.12, q, { cap: false }),
          m.cyl(0.085, 0.05, 0.38, 5, pale, p, y + 0.44, q, { cap: false }))
        : m.box(0.3, 0.7, 0.1, pale, p, y + 0.12, q, { ry });
    }
  }

  // The Westin Dragonara: rose and sand render, a cream arcade at the foot,
  // six floors of shaded balconies between piers and little roof pavilions.
  function westin(m, f, near, top) {
    const rose = "#cf8f76",
      sand = "#e0b77f";
    shell(m, f, top - f.parapet, rose, 3, (m, L, H, foot, nx, nz, edge) => {
      if (L < 7) return;
      const n = Math.max(2, Math.round(L / 5.1)),
        w = L / n,
        y = 5.1,
        floors = 5,
        fh = (H - y - 0.5) / floors;
      m.box(L, 0.34, 0.5, cream, 0, y - 0.5, 0.2, { trim: 3 });
      m.box(L + 0.4, 0.4, 0.9, cream, 0, H - 0.1, 0.2, { trim: 3 });
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u),
          r = w * 0.33,
          spring = y - 1 - r - 0.2;
        // arcade
        m.pane(r * 2, spring - g + 0.1, "#2b2622", u, g - 0.1, 0.04);
        fan(m, u, spring, 0.04, r, "#2b2622");
        if (near) {
          m.pane(r * 1.5, 2.3, glass, u, g + 0.1, 0.07, { trim: 5 });
          ring(m, u, spring, 0.03, r, 0.34, 0.2, cream);
        }
        for (const s of [-1, 1])
          m.box(w / 2 - r, spring - g + 0.3, 0.42, cream, u + s * (r + (w / 2 - r) / 2), g - 0.2, 0.1, { trim: 3 });
        const bay = (i + edge) % 6 === 2;
        for (let j = 0; j < floors; j++) {
          const b = y + 0.1 + j * fh,
            h = fh - 0.55,
            inner = w - 1.1;
          m.pane(inner, h, "#40342c", u, b + 0.2, 0.03);
          m.pane(inner * 0.62, h - 0.35, glass, u, b + 0.2, 0.06, { trim: 5 });
          m.box(inner + 0.5, 0.2, 1.1, cream, u, b, 0.5, { trim: 3 });
          if (near) {
            m.box(inner + 0.3, 0.07, 0.07, iron, u, b + 1.1, 1);
            m.box(inner + 0.3, 0.05, 0.05, iron, u, b + 0.36, 1);
            for (let k = 0; k <= 12; k++) m.pane(0.025, 0.74, iron, u - inner / 2 + (inner * k) / 12, b + 0.36, 1.01);
            if ((i * 7 + j * 3) % 5 === 0) m.pane(inner * 0.9, h * 0.45, "#d9c39a", u, b + 0.2 + h * 0.55, 0.09, { trim: 3 });
          } else m.pane(inner + 0.3, 0.85, "#77604c", u, b + 0.25, 1.02);
        }
        for (const s of [-1, 1]) m.box(0.52, H - y, 0.62, bay ? sand : cream, u + s * (w / 2 - 0.27), y, 0.2, { trim: 3 });
        if (bay) {
          // open pavilion with a low pyramid roof
          const Y = H + 0.3;
          for (const a of [-1, 1])
            for (const c of [-1, 1]) m.box(0.36, 2.7, 0.36, cream, u + a * 2, Y, -1.6 + c * 1.7, { trim: 3 });
          m.box(5, 0.4, 4.6, cream, u, Y + 2.7, -1.6, { trim: 3 });
          m.box(5.2, 1.1, 4.8, "#c4825f", u, Y + 3.1, -1.6, { tx: 0.05, tz: 0.05, trim: 4 });
        }
      }
    });
  }

  // A terrace of the 1930s: two floors of soft limestone, a three-sided bay
  // with tall louvres, a balustraded balcony over it and one bright paint
  // colour per house. "porch" swaps the bay for a columned porch.
  const paints = ["#2f55b8", "#2f55b8", "#4b2033", "#2f55b8", "#2a9a95", "#7d3a33", "#3c6a52", "#8b6b48"];
  function terrace(m, f, near, top, porch, seed) {
    shell(m, f, top - f.parapet, stone, 1, (m, L, H, foot, nx, nz, edge) => {
      m.box(L + 0.1, 0.3, 0.42, cream, 0, H - 0.25, 0.12, { trim: 3 });
      m.box(L, 0.9, 0.3, stone, 0, H - 0.02, -0.14, { trim: 1 });
      m.box(L + 0.08, 0.12, 0.42, pale, 0, H + 0.86, -0.12, { trim: 3 });
      if (L < 5) return;
      const front = L > 12,
        n = Math.max(1, Math.round(L / 6.7)),
        w = L / n;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u),
          paint = paints[(i * 3 + edge + seed) % paints.length],
          wall = [cream, stone, "#f0dcb0", "#e9cb97"][(i + edge) % 4];
        const louvre = (x, y, z, W, h, ry = 0) => {
          // a closed pair of slatted shutters in a stone surround
          m.pane(W + 0.34, h + 0.3, pale, x, y - 0.12, z, { ry, trim: 3 });
          const c = Math.cos(ry),
            s = Math.sin(ry),
            d = 0.04;
          for (const e of [-1, 1])
            m.pane(W / 2 - 0.03, h, paint, x + s * d + (c * e * W) / 4, y, z + c * d - (s * e * W) / 4, { ry, trim: 2.75 });
        };
        if (near) m.pane(w - 0.05, H + 0.2, wall, u, -0.2, 0.012, { trim: (i + edge) % 3 ? 1 : 3 });
        if (!front) {
          for (const y of [g + 1, g + 4.4]) if (y < H - 1.6) louvre(u, y, 0.05, 1, 1.6);
          continue;
        }
        const up = g + 4.05,
          door = u - w * 0.27,
          bay = u + w * 0.2;
        m.pane(1.5, 2.95, pale, door, g, 0.03, { trim: 3 });
        m.pane(1.1, 2.2, paint, door, g + 0.1, 0.06, { trim: 2 });
        m.pane(1.1, 0.42, glass, door, g + 2.36, 0.06, { trim: 5 });
        m.box(1.7, 0.18, 0.5, pale, door, g - 0.1, 0.25, { trim: 3 });
        if (near) {
          m.pane(0.03, 2.2, shade, door, g + 0.1, 0.08);
          m.box(0.05, 0.16, 0.05, "#c79a4c", door + 0.12, g + 1.1, 0.1);
          for (const e of [-1, 1]) {
            m.pane(0.36, 0.7, shade, door + e * 0.27, g + 0.3, 0.075);
            m.pane(0.32, 0.66, paint, door + e * 0.27, g + 0.32, 0.085, { trim: 2 });
          }
        }
        if (porch) {
          m.box(w * 0.92, 0.26, 2.1, pale, u, up - 0.42, 1.05, { trim: 3 });
          for (const e of [-1, 1]) {
            m.cyl(0.2, 0.16, up - g - 1.1, near ? 10 : 6, pale, u + e * w * 0.42, g + 0.7, 1.9);
            m.box(0.44, 0.75, 0.44, pale, u + e * w * 0.42, g - 0.05, 1.9, { trim: 3 });
            m.box(0.42, 0.2, 0.42, pale, u + e * w * 0.42, up - 0.6, 1.9, { trim: 3 });
          }
          balusters(m, w * 0.92, u, up - 0.16, 1.98, near);
          for (const e of [-1, 1]) balusters(m, 1.9, u + e * w * 0.45, up - 0.16, 1.05, near, Math.PI / 2);
          louvre(bay, g + 0.75, 0.05, 1.05, 1.75);
          louvre(bay, up + 0.1, 0.05, 1.1, 2.3);
          louvre(door, up + 0.75, 0.05, 0.95, 1.6);
        } else {
          // splayed bay: a wide front light and two narrow ones on the slant
          const D = 0.95,
            W = 1.5,
            h = up - g - 0.35;
          m.box(W + 0.12, h, 0.2, wall, bay, g - 0.1, D - 0.1, { trim: 1 });
          for (const e of [-1, 1])
            m.box(1.25, h, 0.2, wall, bay + e * (W / 2 + 0.42), g - 0.1, D / 2 - 0.05, { ry: e * 0.82, trim: 1 });
          for (const e of [-1, 1]) louvre(bay + e * W * 0.25, g + 0.75, D + 0.02, 0.56, 2.05);
          for (const e of [-1, 1]) louvre(bay + e * (W / 2 + 0.5), g + 0.75, D / 2 + 0.09, 0.62, 2.05, e * 0.82);
          m.box(W + 1.9, 0.26, D + 0.34, pale, bay, up - 0.36, D / 2 + 0.05, { trim: 3 });
          balusters(m, W + 0.2, bay, up - 0.1, D + 0.1, near);
          for (const e of [-1, 1]) balusters(m, 1.15, bay + e * (W / 2 + 0.47), up - 0.1, D / 2 + 0.12, near, e * 0.82);
          louvre(bay, up + 0.1, 0.05, 1.1, 2.25);
          louvre(door, up + 0.7, 0.05, 0.95, 1.6);
          m.box(1.5, 0.14, 0.42, pale, door, up + 0.42, 0.2, { trim: 3 });
        }
        if (near) {
          m.box(0.1, H - g, 0.1, "#8f8776", u + w / 2 - 0.12, g, 0.08);
          m.box(w, 0.14, 0.2, pale, u, up - 0.12, 0.06, { trim: 3 });
        }
      }
      // A dwarf wall with iron railings encloses the narrow front areas.
      if (front) {
        const Z = porch ? 3.1 : 2.3,
          n = Math.round(L / 2.2);
        for (let i = 0; i < n; i++) {
          const u = -L / 2 + (L * (i + 0.5)) / n;
          if ((i * 2.2) % 6.7 < 1.6) continue;
          const g = foot(u);
          m.box(L / n, 0.5, 0.22, stone, u, g - 0.15, Z, { trim: 1 });
          m.box(L / n, 0.05, 0.05, iron, u, g + 0.92, Z);
          if (near) for (let k = 0; k < 9; k++) m.box(0.022, 0.62, 0.022, iron, u - L / n / 2 + ((L / n) * k) / 9, g + 0.33, Z);
        }
      }
    });
  }
  function opening(m, x, y, z, w, h, near, { arch = false, frame = "#f4efe2", surround = pale } = {}) {
    if (surround) {
      m.pane(w + 0.36, h + 0.3, surround, x, y - 0.14, z, { trim: 3 });
      if (arch) fan(m, x, y + h, z, w / 2 + 0.18, surround, 24);
    }
    m.pane(w, h, glass, x, y, z + 0.03, { trim: 5 });
    if (arch) fan(m, x, y + h, z + 0.03, w / 2, "#3f4d56", 0);
    if (near) {
      m.box(0.07, h + (arch ? w / 2 : 0), 0.06, frame, x, y, z + 0.05);
      for (const e of [-1, 1]) m.box(0.07, h, 0.06, frame, x + e * (w / 2 - 0.03), y, z + 0.05);
      m.box(w, 0.07, 0.06, frame, x, y + h * 0.68, z + 0.05);
      m.box(w, 0.07, 0.06, frame, x, y + h - 0.04, z + 0.05);
    }
  }
  function balcony(m, x, y, w, near, slab = pale, D = 1) {
    m.box(w, 0.17, D, slab, x, y - 0.17, D / 2, { trim: 3 });
    m.box(w, 0.05, 0.05, iron, x, y + 0.98, D - 0.05);
    if (near) {
      for (const e of [-1, 1]) {
        m.box(0.05, 0.05, D, iron, x + e * (w / 2 - 0.03), y + 0.98, D / 2);
        m.box(0.25, 0.5, D * 0.7, slab, x + e * w * 0.32, y - 0.62, D * 0.35, { trim: 3, tz: 1 });
      }
      const n = Math.round(w / 0.14);
      for (let k = 0; k <= n; k++) m.pane(0.02, 0.98, iron, x - w / 2 + (w * k) / n, y, D - 0.04);
      for (const e of [-1, 1]) for (let k = 1; k < 6; k++) m.box(0.02, 0.98, 0.02, iron, x + e * (w / 2 - 0.03), y, (D * k) / 6);
    } else m.pane(w, 0.9, "#7d7466", x, y, D - 0.04);
  }
  function slope(m, w, x, y0, z0, y1, z1, colour) {
    // an awning, seen from above and below
    const [r, g, b] = rgbOf(colour),
      f = m.n;
    m.room(4, 12);
    for (const [u, y, z, k] of [[-w / 2, y1, z1, 1], [w / 2, y1, z1, 1], [w / 2, y0, z0, 0.94], [-w / 2, y0, z0, 0.94]])
      m.v(x + u, y, z, r * k, g * k, b * k, 0);
    m.t(f, f + 1, f + 2);
    m.t(f, f + 2, f + 3);
    m.t(f, f + 2, f + 1);
    m.t(f, f + 3, f + 2);
    m.box(w, 0.22, 0.03, colour, x, y1 - 0.2, z1);
  }
  // The café row on St George's Bay, west to east. Each house: width share,
  // colour, floors, arched windows, awning and the shop's board.
  const houses = [
    [[0.34, "#d9dcdd", 2, true, "#eee6d2", "#20282c"], [0.21, "#e3a9ab", 3, false, "#efe7d4", "#1f2a25"], [0.2, "#e6cd8b", 3, false, "#f0ead9", "#e8e6dc"], [0.25, "#eedfae", 3, true, "#d9d2bf", "#2d6f96"]],
    [[0.5, "#eedfae", 3, true, null, null], [0.5, "#ead09a", 2, false, null, null]], [[1, "#dcb27c", 2, true, null, null]],
  ];
  function seafront(m, f, near, top) {
    shell(m, f, top - f.parapet, "#e4d3ab", 3, (m, L, H, foot, nx, nz) => {
      const x = m.x + m.ox;
      if (L < 15 || nz < 0.3) return;
      const row = houses[x < 40434 ? 0 : x < 40452 ? 1 : 2];
      let u = -L / 2;
      for (const [share, colour, storeys, arched, awning, board] of row) {
        const w = L * share,
          c = u + w / 2,
          g = foot(c),
          old = row.length === 1,
          floors = Math.max(storeys, Math.min(4, Math.floor((H - g + 0.6) / 3.45))),
          h = floors * 3.45 + 0.5;
        u += w;
        m.box(w - 0.04, h + 0.7, floors > 2 ? 8 : 0.3, colour, c, g - 0.6, floors > 2 ? -3.97 : -0.13, { trim: old ? 1 : 3 });
        m.box(w + 0.02, 0.2, 0.36, pale, c, g + h, 0.06, { trim: 3 });
        m.box(w - 0.04, 0.6, 0.24, colour, c, g + h + 0.16, -0.1, { trim: old ? 1 : 3 });
        const n = Math.max(2, Math.round(w / 3.6)),
          b = w / n;
        for (let j = 0; j < floors; j++)
          for (let i = 0; i < n; i++) {
            const v = c - w / 2 + b * (i + 0.5),
              y = g + j * 3.45,
              door = (i + floors) % 2 === 0;
            if (!j) {
              if (awning) opening(m, v, y + 0.1, 0.05, b * 0.78, 2.5, near, { surround: "#3b3a36", frame: "#e9e4d6" });
              else if (i % 3 === 1) {
                m.pane(1.25, 2.5, pale, v, y, 0.04, { trim: 3 });
                m.pane(0.95, 2.25, old ? "#6b3f2a" : "#35586a", v, y, 0.07, { trim: 2 });
                if (old) fan(m, v, y + 2.25, 0.07, 0.48, "#40555c");
              } else opening(m, v, y + 1, 0.05, 1.05, 1.3, near, { arch: arched });
            } else if (door) {
              opening(m, v, y + 0.1, 0.05, 1.15, arched ? 1.85 : 2.25, near, { arch: arched });
              balcony(m, v, y + 0.08, Math.min(2.5, b * 0.8), near, colour);
            } else opening(m, v, y + 0.95, 0.05, 1.05, 1.25, near, { arch: arched && j === floors - 1 });
          }
        if (awning) {
          m.box(w - 0.4, 0.62, 0.12, board, c, g + 2.8, 0.1, { trim: 3 });
          slope(m, w - 0.6, c, g + 2.8, 0.16, g + 2.25, 2.3, awning);
          if (near)
            for (let k = 0; k < 9; k++)
              m.box(0.16, 0.26, 0.02, board === "#e8e6dc" ? "#1d6fa8" : "#e8d9a8", c - 1.3 + k * 0.32, g + 2.98, 0.17);
        }
        if (near) {
          for (let k = 0; k < 2; k++)
            m.wire([c - w / 2, g + 3.6 + k * 0.2, 0.06], [c + w / 2, g + 3.55 + k * 0.2, 0.06], 0.12, "#2c2c2c", 0.012, 4);
          m.box(0.85, 0.6, 0.32, "#e4e4df", c + w * 0.36, g + 4.4, 0.2);
          m.cyl(0.035, 0.035, 1.8, 5, "#8b8f90", c - w * 0.3, g + h + 0.7, -1.5);
        }
      }
    });
  }
  // St Julian's Tower: one of De Redin's watchtowers of 1658. Rough blocks,
  // leaning walls, two string courses and a raised corner towards the sea.
  function tower(m, near) {
    const s = "#e3c385",
      W = 10.6;
    m.box(W, 4.6, W, s, 0, -0.8, 0, { trim: 1, tx: 0.95, tz: 0.95 });
    m.box(W * 0.965, 0.26, W * 0.965, "#efd6a2", 0, 3.7, 0, { trim: 3 });
    m.box(W * 0.945, 5.4, W * 0.945, s, 0, 3.9, 0, { trim: 1, tx: 0.975, tz: 0.975 });
    m.box(W * 0.955, 0.3, W * 0.955, "#efd6a2", 0, 9.2, 0, { trim: 3 });
    for (const e of [-1, 1]) {
      m.box(W * 0.92, 1.15, 0.6, s, 0, 9.45, e * W * 0.43, { trim: 1 });
      m.box(0.6, 1.15, W * 0.92, s, e * W * 0.43, 9.45, 0, { trim: 1 });
    }
    m.box(3.4, 2.5, 3.4, s, -W * 0.29, 9.45, -W * 0.29, { trim: 1 });
    m.box(3.6, 0.22, 3.6, "#efd6a2", -W * 0.29, 11.9, -W * 0.29, { trim: 3 });
    for (const [x, z, ry, y, w, h] of [
      [W * 0.476, 0, Math.PI / 2, 5.6, 0.75, 1.5], [0, W * 0.476, 0, 5.6, 0.75, 1.5],
      [-W * 0.476, 1, -Math.PI / 2, 5.7, 0.6, 1.1],
    ]) {
      m.pane(w + 0.4, h + 0.4, "#efd6a2", x, y - 0.2, z + (ry ? 0 : 0.01), { ry, trim: 3 });
      m.pane(w, h, "#4a3a2c", x + Math.sin(ry) * 0.03, y, z + Math.cos(ry) * 0.03, { ry });
    }
    m.pane(1.4, 2.4, "#efd6a2", 0, 0, W * 0.5 + 0.02, { trim: 3 });
    m.pane(1.05, 2.1, "#7a4a2c", 0, 0, W * 0.5 + 0.05, { trim: 2 });
    if (near) for (const y of [0.4, 1.6]) m.box(1.05, 0.07, 0.04, iron, 0, y, W * 0.5 + 0.07);
    m.cyl(0.045, 0.03, 4, 6, "#d9d6cd", -W * 0.29, 12, -W * 0.29);
    m.pane(1.3, 0.85, "#f3f1ea", -W * 0.29 + 0.7, 15, -W * 0.29);
    m.pane(0.65, 0.85, "#c3282e", -W * 0.29 + 1.02, 15, -W * 0.29 + 0.01);
    m.pane(1.3, 0.85, "#c3282e", -W * 0.29 + 0.7, 15, -W * 0.29 - 0.01, { ry: Math.PI });
    for (let k = 0; k < 5; k++) {
      const x = -4 + k * 2;
      if (!k || k === 2) continue;
      m.cyl(0.24, 0.3, 0.5, 8, "#8c5a3c", x, 0, W * 0.5 + 0.7);
      m.blob(0.42, 0.5, 0.42, "#56703c", x, 0.8, W * 0.5 + 0.7);
    }
  }
  function cafe(m, f, near, top) {
    shell(m, f, top - f.parapet, "#c79a63", 2, (m, L, H, foot) => {
      m.box(L + 0.5, 0.35, 0.9, "#8a4a2e", 0, H - 0.1, 0.2, { trim: 2 });
      if (L < 5) return;
      const n = Math.round(L / 2.6),
        w = L / n;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u);
        m.pane(w - 0.3, 1.75, "#2f6f55", u, g + 0.75, 0.04, { trim: 2 });
        m.pane(w - 0.55, 1.5, glass, u, g + 0.88, 0.07, { trim: 5 });
        if (near) m.box(0.07, 1.5, 0.05, "#2f6f55", u, g + 0.88, 0.08);
      }
    });
  }
  // The police station on the bend: three floors of dressed stone, blue
  // louvres in pairs and a balustrade against the sky.
  function police(m, f, near, top) {
    const tone = "#e6c48c",
      blue = "#3a67b4";
    shell(m, f, top - f.parapet, tone, 1, (m, L, H, foot) => {
      m.box(L + 0.2, 0.3, 0.6, cream, 0, H - 0.1, 0.16, { trim: 3 });
      balusters(m, L, 0, H + 0.12, -0.05, near);
      if (L < 2) return;
      const n = Math.max(1, Math.round(L / 3)),
        w = L / n;
      for (const y of [3.9, 7.8]) m.box(L + 0.05, 0.22, 0.3, cream, 0, y, 0.08, { trim: 3 });
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u);
        for (let j = 0; j < 3; j++) {
          const y = (j ? j * 3.9 : g) + 0.95,
            W = Math.min(1.15, w * 0.6),
            h = j ? 1.95 : 1.8;
          if (y + h > H - 0.3) continue;
          m.pane(W + 0.4, h + 0.4, pale, u, y - 0.18, 0.03, { trim: 3 });
          for (const e of [-1, 1]) m.pane(W / 2 - 0.03, h, blue, u + (e * W) / 4, y, 0.07, { trim: 2.75 });
          if (near) m.box(W + 0.6, 0.16, 0.3, pale, u, y + h + 0.2, 0.12, { trim: 3 });
        }
        if (near && w > 2.2) m.box(0.3, H, 0.16, cream, u - w / 2, 0, 0.05, { trim: 3 });
      }
    });
  }
  // The long stone school above the coast road: tall arched windows.
  function college(m, f, near, top) {
    shell(m, f, top - f.parapet, "#e2c795", 1, (m, L, H, foot) => {
      m.box(L + 0.3, 0.26, 0.6, cream, 0, H - 0.1, 0.16, { trim: 3 });
      m.box(L, 0.55, 0.26, "#e2c795", 0, H + 0.1, -0.1, { trim: 1 });
      if (L < 8) return;
      const n = Math.round(L / 3.9),
        w = L / n;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u);
        for (const y of [g + 0.95, g + 4.5])
          if (y < H - 2) opening(m, u, y, 0.04, 1.45, 1.35, near && !LOW && L < 60, { arch: true });
        if (i % 4 === 0) {
          m.box(0.5, H - g + 0.3, 0.35, "#e8d2a6", u - w / 2, g - 0.3, 0.1, { trim: 3 });
        }
        if (i % 14 === 7) m.box(w * 1.7, 3.2, 5, "#e2c795", u, H, -2.4, { trim: 1, tx: 0.1 });
      }
      m.box(L, 0.2, 0.3, cream, 0, foot(0) + 3.9, 0.08, { trim: 3 });
    });
  }
  // Barracks of the 1850s and after: arcades on both floors, white piers.
  function barracks(m, f, near, top) {
    shell(m, f, top - f.parapet, stone, 1, (m, L, H, foot) => {
      m.box(L + 0.4, 0.3, 0.7, cream, 0, H - 0.1, 0.2, { trim: 3 });
      m.box(L, 0.5, 0.3, stone, 0, H + 0.2, -0.1, { trim: 1 });
      if (L < 9) return;
      const n = Math.round(L / 3.7),
        w = L / n,
        r = w * 0.38;
      for (let i = 0; i < n; i++)
        for (const j of [0, 1]) {
          const u = -L / 2 + w * (i + 0.5),
            g = foot(u) + j * 4.35,
            h = 2.25;
          m.pane(r * 2, h + 0.02, "#4b3f33", u, g, 0.05);
          fan(m, u, g + h, 0.05, r, "#4b3f33");
          ring(m, u, g + h, 0.03, r, 0.32, 0.22, j ? "#efe9da" : cream, near ? 9 : 5);
          m.pane(1, 2, i % 3 ? "#36433f" : "#6d4d35", u - 0.3, g + 0.05, 0.08, { trim: 2 });
          if (near) m.pane(0.8, 1, glass, u + 0.75, g + 1, 0.08, { trim: 5 });
          for (const e of [-1, 1])
            m.box(w / 2 - r, h + 0.1, 0.3, j ? "#f0ebde" : stone, u + e * (r + (w / 2 - r) / 2), g - (j ? 0 : 0.2), 0.1, {
              trim: j ? 3 : 1,
            });
          m.box(r * 2, 0.05, 0.05, iron, u, g + 0.95, 0.16);
          if (near) for (let k = 0; k < 12; k++) m.pane(0.02, 0.95, iron, u - r + (r * 2 * (k + 0.5)) / 12, g, 0.17);
          else m.pane(r * 2, 0.85, "#6a6052", u, g, 0.12);
        }
      m.box(L, 0.22, 0.42, cream, 0, foot(0) + 4.1, 0.14, { trim: 3 });
    });
  }
  // The yellow stone flats along Triq Pietru Russel, with curved gables.
  function estate(m, f, near, top) {
    const tone = "#e9c37b";
    shell(m, f, top - f.parapet, tone, 1, (m, L, H, foot, nx, nz, edge) => {
      m.box(L + 0.2, 0.22, 0.4, cream, 0, H - 0.1, 0.1, { trim: 3 });
      m.box(L, 0.55, 0.26, tone, 0, H + 0.1, -0.1, { trim: 1 });
      if (L < 4.5) return;
      const n = Math.max(1, Math.round(L / 7.4)),
        w = L / n,
        floors = 4,
        fh = (H - 0.4) / floors;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          a = u - w * 0.2,
          b = u + w * 0.24,
          g = foot(u);
        for (let j = 0; j < floors; j++) {
          const y = Math.max(g, j * fh) + 0.1;
          if (y + 2.4 > (j + 1) * fh) continue;
          if (j) {
            opening(m, a, y + 0.05, 0.05, 1.35, 2.05, near, { frame: "#2d3133" });
            balcony(m, a, y + 0.03, 2.3, near, tone, 0.95);
          } else {
            m.pane(1.5, 2.3, cream, a, y - 0.1, 0.04, { trim: 3 });
            m.pane(1.15, 2.05, "#5a4030", a, y - 0.1, 0.07, { trim: 2 });
          }
          if (w > 5) {
            opening(m, b, y + 0.9, 0.05, 1, 1.2, near, { frame: "#2d3133" });
            if (!j && near) for (let k = 0; k < 6; k++) m.box(0.025, 1.2, 0.025, iron, b - 0.42 + k * 0.168, y + 0.9, 0.14);
          }
        }
        if ((i + edge) % 2 === 0 && w > 5)
          for (const z of [0.03, -0.24]) {
            const r = Math.min(1.9, w * 0.27);
            m.box(r * 2, 0.6, 0.24, tone, a, H + 0.4, -0.11, { trim: 1 });
            fan(m, a, H + 0.95, z > 0 ? z : -0.2, r, tone, 8, 12);
            if (z > 0) ring(m, a, H + 0.95, -0.2, r, 0.2, 0.3, cream, 12);
          }
        if (near) m.box(w, 0.09, 0.05, "#cda866", u, fh * 2, 0.03);
      }
    });
  }
  // The Dragonara Palace: one tall floor on a plinth, white columns all
  // round, a balustrade on the roof and a horseshoe stair at the front.
  function palace(m, f, near, top) {
    const prev = [m.x + m.ox, m.y, m.z + m.oz, m.ry],
      g = Math.min(...f.pts.map(([x, z]) => groundH(x, z))),
      P = top - 7.6 + 1.9 - g,
      W = 46.7,
      D = 46.1,
      wall = "#dcb878";
    m.at(41090.4, g, 19271.4, -0.434);
    m.box(W, P + 1, D, wall, 0, -1, 0, { trim: 3 });
    m.box(W + 0.5, 0.25, D + 0.5, pale, 0, P - 0.12, 0, { trim: 3 });
    m.box(W - 8.4, 5, D - 8.4, wall, 0, P, 0, { trim: 3 });
    m.box(W + 0.7, 0.65, D + 0.7, pale, 0, P + 4.75, 0, { trim: 3 });
    m.box(W + 1.2, 0.2, D + 1.2, cream, 0, P + 5.4, 0, { trim: 3 });
    m.box(W - 14, 1.9, D - 14, wall, 0, P + 5.5, 0, { trim: 3 });
    m.box(W - 13.4, 0.2, D - 13.4, pale, 0, P + 7.4, 0, { trim: 3 });
    const n = 13;
    for (let q = 0; q < 4; q++) {
      const ry = (q * Math.PI) / 2,
        c = Math.cos(ry),
        s = Math.sin(ry),
        at = (u, v) => [c * u + s * v, -s * u + c * v],
        l = q % 2 ? D : W,
        d = (q % 2 ? W : D) / 2;
      for (let i = 0; i <= n; i++) {
        const u = -l / 2 + 0.6 + ((l - 1.2) * i) / n;
        if (i < n) {
          const [x, z] = at(u, d - 0.6);
          m.box(0.72, 0.35, 0.72, pale, x, P, z, { ry, trim: 3 });
          m.cyl(0.3, 0.25, 3.95, near ? 12 : 6, "#f4eedd", x, P + 0.35, z);
          m.box(0.74, 0.3, 0.74, pale, x, P + 4.3, z, { ry, trim: 3 });
        }
        if (i === n) continue;
        const v = u + (l - 1.2) / n / 2,
          gap = (l - 1.2) / n;
        const door = q === 0 && i === 6;
        if (!door) {
          const [x, z] = at(v, d - 0.6);
          balusters(m, gap - 0.7, x, P - 0.02, z, near && q === 0, ry);
        }
        {
          const [x, z] = at(v, d - 0.7);
          balusters(m, gap - 0.2, x, P + 5.55, z, near && q === 0, ry);
        }
        const [x, z] = at(v, d - 4.17);
        m.pane(door ? 2.2 : 1.5, door ? 3.6 : 3, pale, x, P, z, { ry, trim: 3 });
        const [X, Z] = at(v, d - 4.13);
        m.pane(door ? 1.8 : 1.15, door ? 3.3 : 2.7, door ? "#5b2f22" : "#43565e", X, P + 0.05, Z, { ry, trim: door ? 2 : 5 });
        if (q === 0) {
          const [a, b] = at(v, d + 0.03);
          m.box(0.35, P, 0.12, pale, a - (gap / 2) * c, 0, b, { ry, trim: 3 });
        }
      }
    }
    const Z = D / 2,
      steps = near ? 15 : 7;
    m.box(5.2, P - 0.1, 2.2, wall, 0, 0, Z + 1, { trim: 3 });
    fan(m, 0, 0.9, Z + 2.13, 1.15, "#5a4733", 0);
    m.pane(2.3, 0.9, "#5a4733", 0, 0, Z + 2.13);
    ring(m, 0, 0.9, Z + 2.1, 1.15, 0.3, 0.12, pale);
    m.box(5.4, 0.18, 2.5, pale, 0, P - 0.12, Z + 1.1, { trim: 3 });
    balusters(m, 4.4, 0, P + 0.04, Z + 2.15, near);
    for (const e of [-1, 1])
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps,
          a = t * 1.35,
          x = e * (2.4 + 6.2 * Math.sin(a)),
          z = Z + 1.2 + 4.6 * (1 - Math.cos(a)),
          y = (P - 0.1) * (1 - t);
        m.box((6.6 / steps) * 1.5, y + 0.12, 2, "#e6d6b3", x, -0.1, z, { ry: -e * a, trim: 3 });
        m.box((6.6 / steps) * 1.4, y + 1, 0.24, pale, x, -0.1, z + Math.cos(a) * 1.05, { ry: -e * a, trim: 3 });
      }
    m.at(...prev);
  }
  // Six floors of deep loggias, arched on the upper floors, over two floors
  // of planted terraces; a lighter storey stands back on the roof.
  function flats(m, f, near, top) {
    const [tone] = FLATS.get(f.id);
    shell(m, f, top - f.parapet, tone, 3, (m, L, H, foot, nx, nz, edge) => {
      m.box(L + 0.3, 0.3, 0.8, cream, 0, H - 0.1, 0.2, { trim: 3 });
      m.box(L, 0.7, 0.25, tone, 0, H + 0.15, -0.1, { trim: 3 });
      if (L < 5) return;
      const n = Math.max(1, Math.round(L / 4.3)),
        w = L / n,
        fh = 3.25,
        floors = Math.floor((H - 0.3) / fh),
        from = H - 0.3 - floors * fh,
        podium = H > 25 ? 2 : 0;
      if (L > 16)
        for (let i = 0; i < n; i += 1) {
          const u = -L / 2 + w * (i + 0.5);
          if (i < 1 || i > n - 2) continue;
          m.box(w + 0.02, 3.1, 0.3, "#ecd9b2", u, H + 0.1, -3.2, { trim: 3 });
          m.pane(w * 0.7, 2.2, glass, u, H + 0.4, -3.02, { trim: 5 });
          m.box(w + 0.1, 0.25, 4.4, cream, u, H + 3.2, -4.6, { trim: 3 });
        }
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u),
          bay = (i + edge) % 5 === 2,
          r = Math.min(1.35, w * 0.33);
        for (let j = 0; j < floors; j++) {
          const y = from + j * fh;
          if (y + 2.6 < g) continue;
          const b = Math.max(y, g),
            arch = j > podium && j < floors - 1 && !bay,
            h = arch ? fh - 1.25 - r * 0.55 : fh - 0.75;
          if (j < podium) {
            m.pane(w, fh - 0.5, "#4a3f35", u, b, 0.03);
            m.pane(w * 0.8, fh - 0.95, glass, u, b, 0.06, { trim: 5 });
            m.box(w + 0.02, 0.45, 1.7, "#e9dcc0", u, y + fh - 0.42, 0.75, { trim: 3 });
            for (let k = 0; k < (near ? 4 : 1); k++)
              m.blob(
                near ? 0.5 : w * 0.45,
                0.26 + 0.1 * hash2(i, k),
                0.34,
                k % 2 ? "#57743c" : "#48652f",
                u + (near ? -w / 2 + (w * (k + 0.5)) / 4 : 0),
                y + fh + 0.1,
                1.35,
              );
            if (i % 2 === 0) m.box(0.45, fh, 0.5, tone, u - w / 2, y, 0.2, { trim: 3 });
            continue;
          }
          m.pane(r * 2, h, "#51402f", u, b + 0.12, 0.03);
          if (arch) {
            fan(m, u, b + 0.12 + h, 0.03, r, "#51402f");
            ring(m, u, b + 0.12 + h, 0.02, r, 0.2, 0.14, cream, near ? 9 : 5);
          }
          m.pane(r * 1.35, Math.min(h, 2.2), glass, u, b + 0.12, 0.06, { trim: 5 });
          if (bay) {
            m.box(r * 2 + 0.9, 0.18, 1.3, cream, u, b - 0.06, 0.6, { trim: 3 });
            m.box(r * 2 + 0.8, 0.06, 0.06, iron, u, b + 1, 1.18);
            if (near)
              for (let k = 0; k <= 14; k++) m.pane(0.022, 0.95, iron, u - r - 0.4 + ((r * 2 + 0.8) * k) / 14, b + 0.08, 1.18);
            else m.pane(r * 2 + 0.8, 0.85, "#7b6a52", u, b + 0.1, 1.18);
          } else {
            m.box(r * 2 + 0.2, 0.12, 0.34, cream, u, b, 0.12, { trim: 3 });
            m.box(r * 2, 0.05, 0.05, iron, u, b + 1.05, 0.12);
            if (near) for (let k = 1; k < 12; k++) m.pane(0.02, 0.9, iron, u - r + (r * 2 * k) / 12, b + 0.14, 0.12);
            else m.pane(r * 2, 0.85, "#6a5b48", u, b + 0.14, 0.1);
          }
        }
        if (i % 4 === 0) m.box(0.5, H - from - podium * fh, 0.35, cream, u - w / 2, from + podium * fh, 0.08, { trim: 3 });
      }
      for (const j of [podium, floors - 1]) m.box(L + 0.1, 0.2, 0.4, cream, 0, from + j * fh - 0.12, 0.12, { trim: 3 });
    });
  }
  // The Hilton: pale render, rows of small arches, a heavy cornice.
  function hilton(m, f, near, top) {
    const tone = "#eed9a9";
    shell(m, f, top - f.parapet, tone, 3, (m, L, H, foot, nx, nz, edge) => {
      m.box(L + 0.4, 0.34, 0.9, cream, 0, H - 0.12, 0.22, { trim: 3 });
      m.box(L + 0.05, 0.75, 0.25, tone, 0, H + 0.2, -0.1, { trim: 3 });
      if (L < 2.4) return;
      const n = Math.max(1, Math.round(L / 3.6)),
        w = L / n,
        fh = 3.35,
        floors = Math.floor((H - 0.5) / fh),
        from = H - 0.5 - floors * fh;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + w * (i + 0.5),
          g = foot(u),
          r = Math.min(0.95, w * 0.3);
        for (let j = 0; j < floors; j++) {
          const y = from + j * fh;
          if (y + 2.8 < g) continue;
          const b = Math.max(y, g),
            arch = j < floors - 1;
          if (b - g < 1.6 && L > 8) {
            m.pane(w * 0.76, 2.3, "#40352b", u, b + 0.05, 0.03);
            m.pane(w * 0.66, 2.1, glass, u, b + 0.05, 0.06, { trim: 5 });
            m.box(w * 0.24, 2.7, 0.35, cream, u - w / 2, b - 0.1, 0.1, { trim: 3 });
            continue;
          }
          if (arch) {
            m.pane(r * 2, 1.75, "#54442f", u, b + 0.3, 0.03);
            fan(m, u, b + 2.05, 0.03, r, "#54442f");
            ring(m, u, b + 2.05, 0.02, r, 0.16, 0.12, cream, near ? 8 : 5);
            m.pane(r * 1.4, 1.7, glass, u, b + 0.3, 0.06, { trim: 5 });
            m.box(r * 2, 0.05, 0.05, iron, u, b + 1.25, 0.12);
            if (near) for (let k = 1; k < 8; k++) m.pane(0.02, 0.95, iron, u - r + (r * 2 * k) / 8, b + 0.3, 0.12);
            m.box(r * 2 + 0.4, 0.14, 0.3, cream, u, b + 0.16, 0.1, { trim: 3 });
          } else opening(m, u, b + 0.7, 0.04, 1.25, 1.4, near, { frame: "#4a463f" });
        }
      }
      m.box(L + 0.05, 0.22, 0.4, cream, 0, from + (floors - 1) * fh + 0.1, 0.12, { trim: 3 });
    });
  }
  // A motor yacht, bow along +x. The water reaches the chine, half a metre above the keel.
  function yacht(m, near, L, seed) {
    const W = L * 0.135,
      deck = L * 0.095,
      hull = seed % 5 === 2 ? "#1d2b45" : seed % 7 === 3 ? "#d8d4c8" : "#f2f1ec",
      white = "#f4f3ee",
      dark = "#1c252d",
      N = near ? 12 : 6;
    const loft = (x0, x1, rings, colour, tag = 0) => {
      // rings: t => [half width, y] from the bottom up
      const k = rings(0).length,
        [r, g, b] = rgbOf(colour),
        f = m.n;
      m.room((N + 1) * k * 2, N * k * 12 + 24);
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          x = lerp(x0, x1, t),
          q = rings(t);
        for (const s of [1, -1])
          for (let j = 0; j < k; j++)
            m.v(
              x + (q[j][2] || 0),
              q[j][1],
              s * q[j][0],
              r * (0.8 + (0.2 * j) / (k - 1)),
              g * (0.8 + (0.2 * j) / (k - 1)),
              b * (0.82 + (0.18 * j) / (k - 1)),
              tag,
            );
      }
      const at = (i, s, j) => f + i * k * 2 + s * k + j;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < k - 1; j++) {
          let a = at(i, 0, j),
            b = at(i + 1, 0, j),
            c = at(i + 1, 0, j + 1),
            d = at(i, 0, j + 1);
          m.t(a, b, c);
          m.t(a, c, d);
          a = at(i, 1, j);
          b = at(i + 1, 1, j);
          c = at(i + 1, 1, j + 1);
          d = at(i, 1, j + 1);
          m.t(a, c, b);
          m.t(a, d, c);
        }
        const a = at(i, 0, k - 1),
          b = at(i + 1, 0, k - 1),
          c = at(i + 1, 1, k - 1),
          d = at(i, 1, k - 1);
        m.t(a, b, c);
        m.t(a, c, d);
      }
      for (const [i, flip] of [[0, 0], [N, 1]])
        for (let j = 0; j < k - 1; j++) {
          const a = at(i, 0, j),
            b = at(i, 0, j + 1),
            c = at(i, 1, j + 1),
            d = at(i, 1, j);
          flip ? (m.t(a, d, c), m.t(a, c, b)) : (m.t(a, b, c), m.t(a, c, d));
        }
    };
    const beam = t => W * (t < 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2.3))),
      rise = t => deck * (1 + 0.28 * t * t);
    loft(
      -L / 2,
      L / 2,
      t => [[beam(t) * 0.5, -0.55], [beam(t) * 0.86, 0.06, -L * 0.06 * t ** 3], [beam(t), rise(t)]],
      hull,
    );
    loft(
      -L / 2 + 0.02,
      L / 2 - L * 0.055,
      t => [[beam(t) * 0.88 + 0.02, 0.05], [beam(t) * 0.9 + 0.02, 0.17]],
      seed % 3 ? "#22324c" : "#7c2422",
    );
    loft(
      -L * 0.33,
      L * 0.27,
      t => [[beam(0.35 + 0.5 * t) * 0.8, rise(0.5) - 0.1], [beam(0.35 + 0.5 * t) * 0.7, deck + L * 0.075, -L * 0.09 * t * t]],
      white,
    );
    loft(
      -L * 0.29,
      L * 0.245,
      t => [
        [beam(0.35 + 0.5 * t) * 0.8 + 0.015, deck + L * 0.02],
        [beam(0.35 + 0.5 * t) * 0.735 + 0.015, deck + L * 0.058, -L * 0.07 * t * t],
      ],
      dark,
      40,
    );
    loft(
      -L * 0.34,
      L * 0.09,
      t => [[W * 0.74, deck + L * 0.075], [W * 0.68, deck + L * 0.103, -L * 0.02 * t]],
      white,
    );
    loft(
      L * 0.02,
      L * 0.075,
      t => [[W * 0.56, deck + L * 0.1], [W * 0.48, deck + L * 0.128, -L * 0.02]],
      dark,
      40,
    );
    for (const s of [-1, 1]) {
      m.beam([-L * 0.24, deck + L * 0.1, s * W * 0.6], [-L * 0.19, deck + L * 0.19, s * W * 0.42], L * 0.006, white);
      m.pane(L * 0.09, 0.12, dark, L * 0.1, deck * 0.62, s * (beam(0.6) * 0.97 + 0.02), { ry: s > 0 ? 0 : Math.PI });
    }
    m.box(L * 0.05, L * 0.012, W * 0.95, white, -L * 0.19, deck + L * 0.185, 0);
    m.blob(L * 0.018, L * 0.014, L * 0.018, white, -L * 0.19, deck + L * 0.208, 0, { rough: 0 });
    m.cyl(0.03, 0.012, L * 0.09, 5, white, -L * 0.2, deck + L * 0.19, W * 0.2);
    m.box(L * 0.15, 0.06, W * 1.7, "#a67c4e", -L * 0.42, deck + 0.01, 0, { trim: 2 });
    m.box(L * 0.05, 0.12, W * 1.7, "#a67c4e", -L * 0.52, 0.32, 0, { trim: 2 });
    m.box(L * 0.02, deck * 0.5, W * 1.3, "#e5e0d2", -L * 0.36, deck, 0);
    if (near) {
      for (const s of [-1, 1]) {
        let p = null;
        for (let k = 0; k <= 8; k++) {
          const t = 0.5 + (0.48 * k) / 8,
            q = [(t - 0.5) * L - 0.1, rise(t) + 0.62, s * Math.max(0.05, beam(t) * 0.93)];
          m.box(0.025, 0.62, 0.025, "#c9ced1", q[0], rise(t), q[2]);
          if (p) m.beam(p, q, 0.016, "#d5dadc");
          p = q;
        }
        for (let k = 0; k < 3; k++)
          m.blob(0.14, 0.36, 0.14, seed % 2 ? "#20375f" : "#ece9e0", -L * 0.3 + k * L * 0.2, deck * 0.45, s * (W + 0.13), {
            rough: 0,
          });
      }
    }
    m.wire([-L * 0.5, deck, W * 0.8], [-L * 0.5 - 1.9, 2.45, W * 1.25], 0.12, "#d8d2c2", 0.02, 4);
    m.wire([-L * 0.5, deck, -W * 0.8], [-L * 0.5 - 1.9, 2.45, -W * 1.25], 0.12, "#d8d2c2", 0.02, 4);
  }
  // Round pool in the hotel forecourt, granite rim, grass and a bronze ring.
  function pool(m, near) {
    const n = near ? 40 : 18;
    m.cyl(10.8, 10.6, 0.3, n, "#c9c3b5", 0, -0.12, 0, { trim: 3 });
    m.cyl(10.4, 10.4, 0.05, n, "#6b8a44", 0, 0.17, 0);
    m.cyl(7.9, 7.7, 0.85, n, "#a59a8c", 0, -0.05, 0, { cap: false, trim: 3 });
    m.cyl(7.75, 7.15, 0.1, n, "#c2b8aa", 0, 0.8, 0, { cap: false, trim: 3 });
    m.cyl(7.2, 7.2, 0.02, n, "#3fa99b", 0, 0.62, 0, { glow: 4 });
    m.cyl(1.5, 1.1, 0.75, 14, "#8e8578", -3.6, 0.2, 3.2);
    m.cyl(0.65, 0.3, 0.5, 12, "#a59a8c", -3.6, 0.95, 3.2);
    m.box(3.6, 0.35, 2, "#8e8578", 1.5, 0.5, -1.2, { trim: 3 });
    let p = null;
    const R = 2.15;
    for (let k = 0; k <= (near ? 26 : 12); k++) {
      const a = -1.35 + (k / (near ? 26 : 12)) * 5.55,
        q = [1.5 + Math.cos(a) * R, 3.05 + Math.sin(a) * R, -1.2];
      if (p) m.beam(p, q, 0.085, "#48685a");
      p = q;
    }
    m.beam([0.2, 3.1, -1.2], [1.5, 3.4, -1.2], 0.11, "#3e5a4e");
    m.beam([1.5, 3.4, -1.2], [2.5, 3.9, -1.2], 0.07, "#3e5a4e");
    m.beam([0.35, 3.15, -1.2], [-0.55, 2.8, -1.05], 0.05, "#3e5a4e");
    m.blob(0.15, 0.17, 0.15, "#3e5a4e", 0.02, 3.17, -1.2, { rough: 0 });
    for (let k = 0; k < (near ? 18 : 8); k++) {
      const a = (k * TAU) / (near ? 18 : 8);
      m.blob(0.62, 0.5, 0.62, k % 3 ? "#4b6b34" : "#5d7d3e", Math.cos(a) * 9.1, 0.6, Math.sin(a) * 9.1);
    }
    if (near)
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6 + 0.3;
        for (let i = 0; i < 6; i++) {
          const t = (i + 0.5) / 6;
          m.blob(
            0.07 + 0.03 * i,
            0.12,
            0.07 + 0.03 * i,
            "#e6f5f3",
            Math.cos(a) * (6.4 - 2.4 * t),
            0.7 + 1.5 * 4 * t * (1 - t) * 0.6,
            Math.sin(a) * (6.4 - 2.4 * t),
            { rough: 0.3, glow: 24 },
          );
        }
      }
  }
  function canopy(m, near) {
    // glass barrel over the hotel door
    const n = near ? 12 : 6;
    let p = null;
    for (let k = 0; k <= n; k++) {
      const a = (Math.PI * k) / n,
        q = [Math.cos(a) * 3.6, 4 + Math.sin(a) * 2.5];
      if (p) {
        for (let z = 0; z < 3; z++) m.beam([p[0], p[1], 0.2 + z * 2.6], [q[0], q[1], 0.2 + z * 2.6], 0.06, "#4d6d63");
        const f = m.n;
        m.room(4, 12);
        for (const [x, y, z] of [[...p, 0.1], [...q, 0.1], [...q, 5.6], [...p, 5.6]])
          m.v(x, y, z, 120, 165, 152, 40);
        m.t(f, f + 1, f + 2);
        m.t(f, f + 2, f + 3);
        m.t(f, f + 2, f + 1);
        m.t(f, f + 3, f + 2);
      }
      p = q;
    }
    for (const s of [-1, 1])
      for (const z of [0.6, 5]) {
        m.box(0.8, 4, 0.8, cream, s * 3.6, 0, z, { trim: 3 });
        m.box(1, 0.25, 1, pale, s * 3.6, 3.85, z, { trim: 3 });
      }
    m.pane(5.6, 3.6, "#33291f", 0, 0, 0.06);
    m.pane(5, 3.4, glass, 0, 0, 0.1, { trim: 5 });
    for (const x of [-1.25, 0, 1.25]) m.box(0.09, 3.4, 0.08, "#6a4b31", x, 0, 0.13);
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const x = s * (6 + k * 2.1);
        m.cyl(0.045, 0.03, 6.5, 6, "#e6e6e2", x, 0, 5);
        m.flag(x, 5.5, 5, 1.3, 0.8, [["#c3282e", "#2347a0"][k]]);
      }
  }
  function lamp(m) {
    m.cyl(0.16, 0.1, 0.7, 8, iron, 0, 0, 0);
    m.cyl(0.07, 0.05, 4.3, 8, iron, 0, 0.6, 0);
    let p = [0, 4.9, 0];
    for (let k = 1; k <= 6; k++) {
      const a = (k * Math.PI) / 6,
        q = [0, 4.9 + 0.55 * Math.sin(a), -0.5 * (1 - Math.cos(a))];
      m.beam(p, q, 0.03, iron);
      p = q;
    }
    m.cyl(0.3, 0.07, 0.24, 10, iron, 0, 4.62, -1);
    m.cyl(0.2, 0.24, 0.05, 8, "#f6e6c2", 0, 4.56, -1, { glow: NIGHT });
  }
  function standLamp(x, z, ry, y = groundH(x, z)) {
    const [p, q] = turn(0, -1, ry);
    W3D.put(x, z, lamp, null, { ry, y });
    W3D.streetLamp(x + p, y + 4.5, z + q);
    W3D.round(x, z, 0.2, 5, y);
  }
  // One side of the bridge to Manoel Island: a pavement, a parapet and a stone wall with three arches.
  function bridgeSide([[a, b], [c, d]]) {
    const L = Math.hypot(c - a, d - b),
      ry = Math.atan2(b - d, c - a),
      X = (a + c) / 2,
      Z = (b + d) / 2,
      KERB = 2.8,
      WALL = 6.5,
      at = (u, v) => turn(u, v, ry),
      deck = (u, v) => bridgeDeck(X + at(u, v)[0], Z + at(u, v)[1]);
    function sheet(m, corners, colour, trim) {
      const f = m.n,
        [r, g, k] = rgbOf(colour);
      m.room(4, 6);
      for (const [u, y, v] of corners) m.v(u, y, v, r, g, k, trim * 8);
      m.t(f, f + 1, f + 2);
      m.t(f, f + 2, f + 3);
    }
    const h = L / 2,
      flat = (m, v0, v1, up, colour, trim) =>
        sheet(m, [[-h, v1], [h, v1], [h, v0], [-h, v0]].map(([u, v]) => [u, deck(u, v) + up, v]), colour, trim),
      wall = (m, v, low, up, colour, out = 1) =>
        sheet(m, [[-h, low], [h, low], [h, up], [-h, up]].map(([u, y]) => [u * out, y + deck(u * out, v), v]), colour, 1);
    const draw = (m, near) => {
      flat(m, KERB, WALL - 0.3, 0.15, "#cfc6b4", 3);
      wall(m, KERB, -0.3, 0.15, "#bdb3a0", -1);
      wall(m, WALL - 0.35, 0.1, 1.02, "#d6c39c", -1);
      wall(m, WALL, -5, 1.02, "#cdb88f");
      flat(m, WALL - 0.42, WALL + 0.08, 1.12, "#e0d2b2", 3);
      wall(m, WALL + 0.08, 0.98, 1.12, "#e0d2b2");
      wall(m, WALL - 0.42, 0.98, 1.12, "#e0d2b2", -1);
      for (const e of [-1, 0, 1]) {
        fan(m, e * 7.4, -1, WALL + 0.02, 2.6, "#1c2524", 0, near ? 9 : 5);
        ring(m, e * 7.4, -1, WALL, 2.6, 0.4, 0.09, "#e0cfa8", near ? 9 : 5);
        if (near) m.box(0.9, 3, 0.5, "#c3ad83", (e + 0.5) * 7.4, -2.4, WALL + 0.2, { trim: 1, tz: 0.5 });
      }
    };
    W3D.put(X, Z, m => draw(m, true), m => draw(m, false), { ry, y: 0 });
    const slope = (u, v) => deck(u, v) - deck(0, 0),
      mid = (KERB + WALL) / 2,
      [px, pz] = at(0, mid),
      [wx, wz] = at(0, WALL - 0.17);
    W3D.ramp(X + px, Z + pz, L, WALL - KERB, ry, deck(0, mid) + 0.15, slope(1, 0), slope(0, 1));
    W3D.block(X + wx, Z + wz, L, 0.36, ry, -4, deck(0, WALL) + 1.5, false);
    for (const e of [-0.24, 0.24]) {
      const [lx, lz] = at(e * L, WALL - 0.7);
      standLamp(X + lx, Z + lz, ry, deck(e * L, WALL - 0.7) + 0.15);
    }
  }
  const berth = [
    [41039, 19842], [40991, 19842], [40961, 19813], [40962, 19796], [40944, 19796], [40891, 19846], [40887, 19862],
    [40890, 19877], [40917, 19904], [40947, 19904], [40966, 19885], [40983, 19885], [40988, 19890], [41033, 19889],
  ];
  // Slide each corner to just inside the shoreline of the map.
  let slid = null;
  const quay = () =>
    (slid ||= berth.map(([x, z]) => {
      for (let k = 0; k < 30; k++) {
        const d = malta.distance(x, z),
          a = malta.distance(x + 2, z) - malta.distance(x - 2, z),
          b = malta.distance(x, z + 2) - malta.distance(x, z - 2),
          l = Math.hypot(a, b) || 1;
        if (Math.abs(d - 1.3) < 0.05) break;
        x -= (a / l) * (d - 1.3) * 0.6;
        z -= (b / l) * (d - 1.3) * 0.6;
      }
      return [x, z];
    }));
  function marina() {
    const edge = quay(),
      boats = [];
    let q = 0;
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = edge[i - 1],
        [c, d] = edge[i],
        L = Math.hypot(c - a, d - b),
        ry = Math.atan2(-(d - b), c - a),
        n = Math.max(1, Math.round(L / 6));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n,
          x = a + (c - a) * u,
          z = b + (d - b) * u,
          j = q++,
          W = L / n;
        W3D.put(
          x,
          z,
          m => {
            m.box(W + 0.05, 3.6, 1.7, "#b9ad96", 0, -1.72, -0.35, { trim: 1 });
            m.box(W + 0.06, 0.16, 0.75, "#d2c8b2", 0, 1.84, -0.82, { trim: 3 });
            if (j % 2) {
              m.cyl(0.16, 0.13, 0.42, 8, iron, W * 0.3, 2, -0.7);
              m.cyl(0.13, 0.2, 0.1, 8, iron, W * 0.3, 2.4, -0.7);
            }
            if (j % 5 === 2) {
              m.box(0.42, 1.05, 0.34, "#e9e7e0", -W * 0.3, 1.95, -0.1);
              m.box(0.44, 0.16, 0.36, "#2b5fa0", -W * 0.3, 2.85, -0.1);
            }
          },
          null,
          { ry, y: 0 },
        );
        const spot = (v, w = 0) => {
          const [p, r] = turn(w, v, ry);
          return [x + p, z + r];
        };
        if (j % 4 === 1) {
          standLamp(...spot(2.2), ry);
        }
        if (j % 4 === 3) {
          const [X, Z] = spot(6.6);
          if (malta.distance(X, Z) < 10.5) {
            W3D.put(
              X,
              Z,
              m => {
                m.box(3.2, 0.6, 1.9, "#dfcfab", 0, -0.12, 0, { trim: 3 });
                m.box(2.9, 0.04, 1.6, "#5b4937", 0, 0.47, 0);
                for (let k = 0; k < 4; k++)
                  m.blob(0.5, 0.36, 0.5, k % 2 ? "#4a6a34" : "#5b7a3c", -1.1 + k * 0.73, 0.72, 0.1 * k - 0.15);
              },
              null,
              { ry },
            );
            W3D.kit("palm_a", X, Z, { s: 1.7 + 0.4 * hash2(j, 3), dy: 0.4, ry: j * 1.3, solid: false });
            W3D.block(X, Z, 3.2, 1.9, ry, 1, 2.6, false);
          }
        }
        if (j % 8 === 5) {
          const [X, Z] = spot(1.6, 1.2);
          W3D.put(
            X,
            Z,
            m => {
              m.box(0.4, 1.15, 0.34, "#c14a2b", 0, 0, 0);
              m.cyl(0.05, 0.05, 0.3, 6, "#888", 0, 1.1, 0);
            },
            null,
            { ry },
          );
        }
        if (hash2(j, 91) < 0.16) continue;
        const l = 11.5 + 6 * hash2(j, 17),
          [mx, mz] = spot(-3.2 - l / 2),
          [bx, bz] = spot(-3.2 - l),
          [sx, sz] = spot(-3.4),
          own = [[mx, mz], [bx, bz], [sx, sz]];
        if (
          malta.distance(bx, bz) > -3.4 ||
          malta.distance(mx, mz) > -3 ||
          boats.some(([e, g]) => own.some(([r, s]) => (r - e) ** 2 + (s - g) ** 2 < 27))
        )
          continue;
        boats.push(...own);
        const Y = ry + Math.PI / 2;
        W3D.put(
          mx,
          mz,
          m => yacht(m, true, l, j),
          m => yacht(m, false, l, j),
          { ry: Y, y: -0.5, afloat: "x" },
        );
        W3D.block(mx, mz, l, l * 0.27, Y, -2, 3);
      }
    }
    W3D.put(
      40925,
      19764,
      m => pool(m, true),
      m => pool(m, false),
    );
    // The low granite rim with its grass carries him, the hedge stops him.
    for (const [x, z, ry] of [[40900, 19735, -1.6], [40911, 19717, 3.1], [40908, 19758, -2.4], [40929, 19740, 0.6]])
      standLamp(x, z, ry);
    const lawn = i => [40925 + 10.6 * Math.cos((i * TAU) / 32), 19764 + 10.6 * Math.sin((i * TAU) / 32)];
    W3D.skin(Array.from({ length: 32 }, (_, i) => lawn(i)), 0.21);
    W3D.round(40925, 19764, 9.6, 1);
    W3D.put(
      40937.4,
      19736,
      m => canopy(m, true),
      m => canopy(m, false),
    );
    for (const s of [-1, 1]) W3D.block(40937.4 + s * 3.6, 19738.8, 0.8, 5.2, 0);
  }
  function draw(f, m, near, base, top) {
    if (FLATS.has(f.id)) {
      flats(m, f, near, top);
      return true;
    }
    if (HILTON.has(f.id)) {
      hilton(m, f, near, top);
      return true;
    }
    if (f.id === SEAFRONT) {
      seafront(m, f, near, top);
      return true;
    }
    if (f.id === TOWER) return true; // stands in build(), larger than its outline
    if (f.id === CAFE) {
      cafe(m, f, near, top);
      return true;
    }
    if (POLICE.has(f.id)) {
      police(m, f, near, top);
      return true;
    }
    if (f.id === COLLEGE) {
      college(m, f, near, top);
      return true;
    }
    if (f.id === PALACE) {
      palace(m, f, near, top);
      return true;
    }
    if (BARRACKS.has(f.id)) {
      barracks(m, f, near, top);
      return true;
    }
    if (ESTATE.has(f.id)) {
      estate(m, f, near, top);
      return true;
    }
    if (is.westin(f)) westin(m, f, near, top);
    else if (is.wilga(f)) terrace(m, f, near, top, false, 0);
    else if (is.stables(f)) terrace(m, f, near, top, true, 5);
    else return false;
    return true;
  }

  // ---------- free-standing gates ----------
  // Main gate of the Dragonara: a triumphal arch with paired half columns,
  // banded masonry, an inscription and a stepped crown. 11 m wide.
  function mainGate(m, near) {
    const W = 10.6,
      H = 9.3,
      r = 1.78,
      spring = 5.1,
      d = 3,
      seg = near ? 18 : 8,
      side = (W / 2 - r) / 2,
      mid = r + side;
    for (const s of [-1, 1]) {
      m.box(side * 2, H + 0.6, d, cream, s * mid, -0.6, 0, { trim: 3 });
      m.box(side * 2 + 0.24, 1, d + 0.24, cream, s * mid, -0.5, 0, { trim: 3 });
      if (near)
        for (let j = 0; j < 13; j++)
          for (const z of [-1, 1]) m.box(side * 2 - 0.02, 0.05, 0.03, "#a88d60", s * mid, 0.95 + j * 0.6, z * (d / 2 + 0.005));
      if (near) for (let j = 0; j < 13; j++) m.box(0.03, 0.05, d - 0.05, "#a88d60", s * (W / 2 + 0.005), 0.95 + j * 0.6, 0);
      m.box(side * 2 + 0.12, 0.2, d + 0.14, pale, s * mid, 5, 0, { trim: 3 });
      for (const z of [-1, 1]) {
        // one engaged column, its own block of entablature above
        const u = s * 3.95,
          Z = z * (d / 2 + 0.2);
        m.box(1.2, 0.7, 0.75, cream, u, -0.2, Z, { trim: 3 });
        m.cyl(0.47, 0.43, 0.25, near ? 16 : 8, pale, u, 0.5, Z);
        m.cyl(0.41, 0.35, 5.7, near ? 16 : 8, cream, u, 0.75, Z);
        m.cyl(0.36, 0.5, 0.3, near ? 16 : 8, pale, u, 6.45, Z);
        m.box(1.1, 0.2, 0.8, pale, u, 6.75, Z, { trim: 3 });
        m.box(1.05, 1.6, 0.7, cream, u, 6.95, Z - z * 0.05, { trim: 3 });
        m.box(1.3, 0.28, 0.95, pale, u, 8.5, Z, { trim: 3 });
        m.box(1.7, 0.22, 1.2, pale, u, 8.9, Z, { trim: 3 });
      }
      // pedestal with a ball, and a scrap of parapet on the outer edge
      m.box(1.25, 0.9, 1.4, cream, s * 3.95, H - 0.1, 0, { trim: 3 });
      m.box(1, 1.1, 1.1, cream, s * 3.95, H + 0.8, 0, { trim: 3, tx: 0.8, tz: 0.8 });
      m.box(1.25, 0.2, 1.35, pale, s * 3.95, H + 1.85, 0, { trim: 3 });
      m.cyl(0.2, 0.12, 0.22, 8, pale, s * 3.95, H + 2.05, 0);
      m.blob(0.33, 0.33, 0.33, pale, s * 3.95, H + 2.55, 0, { rough: 0, glow: 24 });
      m.box(0.5, 0.95, d - 0.5, cream, s * (W / 2 - 0.3), H - 0.05, 0, { trim: 3 });
      // shoulder scrolls between the panel and the pedestals
      for (let j = 0; j < (near ? 7 : 3); j++) {
        const t = j / (near ? 7 : 3);
        m.box(0.32, 0.3 + 2 * t ** 2.2, 1.1, cream, s * (3.15 - 0.62 * t), H, 0, { trim: 3 });
      }
      m.cyl(0.22, 0.13, 0.62, 8, "#cbb486", s * (r + 0.25), -0.05, d / 2 + 0.3);
    }
    const [R, G, B] = rgbOf(cream),
      f = m.n;
    m.room((seg + 1) * 6, seg * 18);
    for (let i = 0; i <= seg; i++) {
      const a = (Math.PI * i) / seg,
        x = Math.cos(a) * r,
        y = spring + Math.sin(a) * r;
      for (const z of [d / 2, -d / 2]) {
        m.v(x, y, z, R * 0.72, G * 0.7, B * 0.66, 24);
        m.v(x, y, z, R, G, B, 24);
        m.v(x, H, z, R, G, B, 24);
      }
      if (i) {
        const p = f + (i - 1) * 6,
          q = f + i * 6;
        m.t(p, p + 3, q);
        m.t(q, p + 3, q + 3);
        m.t(p + 1, q + 1, p + 2);
        m.t(q + 1, q + 2, p + 2);
        m.t(p + 4, p + 5, q + 4);
        m.t(q + 4, p + 5, q + 5);
      }
    }
    for (const z of [-1, 1]) {
      ring(m, 0, spring, z > 0 ? d / 2 - 0.02 : -d / 2 - 0.12, r, 0.3, 0.14, pale, seg);
      if (near)
        for (let k = 0; k < 9; k++) {
          const a = (Math.PI * (k + 0.5)) / 9,
            c = Math.cos(a),
            q = Math.sin(a);
          m.beam(
            [c * (r + 0.3), spring + q * (r + 0.3), z * (d / 2 + 0.01)],
            [c * (r + 1.25), spring + q * (r + 1.25), z * (d / 2 + 0.01)],
            0.02,
            "#a88d60",
          );
        }
      m.box(3.1, 1.05, 0.05, pale, 0, H + 0.75, z * 0.62, { trim: 3 });
      if (near)
        for (const [y, w] of [[1.4, 0.8], [1, 2.6]])
          for (let k = 0, n = Math.round(w / 0.17); k < n; k++)
            if ((k * 7 + n) % 6) m.box(0.1, 0.22, 0.02, "#4c3d2a", -w / 2 + (w * (k + 0.5)) / n, H + y, z * 0.655);
    }
    m.box(W + 0.3, 0.28, d + 0.4, pale, 0, 7, 0, { trim: 3 });
    m.box(W + 0.7, 0.26, d + 0.7, pale, 0, 8.55, 0, { trim: 3 });
    m.box(W + 1, 0.2, d + 1, pale, 0, 8.95, 0, { trim: 3 });
    m.box(5, 2.3, 1.2, cream, 0, H, 0, { trim: 3 });
    m.box(5.5, 0.26, 1.6, pale, 0, H + 2.3, 0, { trim: 3 });
    m.cyl(0.055, 0.03, 5.2, 6, "#eceae3", 0, H + 2.5, 0);
  }
  // The older baroque gate beside the entrenchment: rough stone, sloping
  // shoulders, ball finials and a carved crest, with iron leaves.
  function oldGate(m, near) {
    const r = 1.75,
      spring = 3.3,
      d = 1.25,
      rough = "#d6b277",
      seg = near ? 14 : 7;
    for (const s of [-1, 1]) {
      m.box(1.35, 5.9, d, rough, s * 2.42, -0.4, 0, { trim: 1 });
      m.box(1.5, 4.3, d * 0.8, rough, s * 3.75, -0.4, 0, { trim: 1, tx: 0.45 });
      m.box(1.2, 0.25, d + 0.3, cream, s * 2.42, 5.5, 0, { trim: 3 });
      m.box(0.7, 0.9, 0.7, rough, s * 2.42, 5.75, 0, { trim: 3, tx: 0.6, tz: 0.6 });
      m.blob(0.3, 0.34, 0.3, cream, s * 2.42, 6.95, 0, { rough: 0, glow: 24 });
      for (let k = 0; k < (near ? 9 : 4); k++)
        m.box(0.035, 3.1 + 0.35 * Math.sin((k / 9) * 3), 0.035, iron, s * (0.1 + ((r - 0.2) * k) / (near ? 9 : 4)), 0, -0.1);
      for (const y of [0.25, 1.5, 2.9]) m.box(r - 0.06, 0.06, 0.05, iron, s * (r / 2), y, -0.1);
    }
    const [R, G, B] = rgbOf(rough),
      f = m.n;
    m.room((seg + 1) * 6, seg * 18);
    for (let i = 0; i <= seg; i++) {
      const a = (Math.PI * i) / seg,
        x = Math.cos(a) * r,
        y = spring + Math.sin(a) * r;
      for (const z of [d / 2, -d / 2]) {
        m.v(x, y, z, R * 0.7, G * 0.68, B * 0.64, 24);
        m.v(x, y, z, R, G, B, 8);
        m.v(x, 5.5, z, R, G, B, 8);
      }
      if (i) {
        const p = f + (i - 1) * 6,
          q = f + i * 6;
        m.t(p, p + 3, q);
        m.t(q, p + 3, q + 3);
        m.t(p + 1, q + 1, p + 2);
        m.t(q + 1, q + 2, p + 2);
        m.t(p + 4, p + 5, q + 4);
        m.t(q + 4, p + 5, q + 5);
      }
    }
    for (const z of [-1, 1]) ring(m, 0, spring, z > 0 ? d / 2 - 0.02 : -d / 2 - 0.1, r, 0.36, 0.12, cream, seg);
    m.box(2.6, 2.1, 0.9, rough, 0, 5.4, 0, { trim: 1, tx: 0.72 });
    m.box(2.2, 0.24, 1.1, cream, 0, 7.4, 0, { trim: 3 });
    m.box(1.7, 0.5, 0.8, rough, 0, 7.6, 0, { trim: 3, tx: 0.5 });
    for (const z of [-1, 1]) {
      m.box(1.3, 1.35, 0.14, cream, 0, 5.75, z * 0.48, { trim: 3 });
      if (near) m.blob(0.36, 0.46, 0.12, cream, 0, 6.4, z * 0.55, { rough: 0.2, glow: 24 });
    }
  }
  // ---------- the railing along the bay ----------
  // Blue bars bent over at the top, a red tube to lean on and white posts.
  // It follows the seaward edge of the coast road's pavement.
  // It stands on the sea side of the footway, from the coast road down
  // to the start of Triq id-Dragunara.
  const line = [
    [40576, 19160], [40554.3, 19179.4], [40536.3, 19199], [40518, 19219.7], [40500, 19233.3], [40471.7, 19251.6],
    [40444, 19267.6], [40438.3, 19274.3], [40436.1, 19286], [40436.6, 19293], [40438.8, 19300], [40470.5, 19343.8],
    [40508, 19390],
  ];
  // A line moved sideways: to the right of its direction of travel.
  const aside = (pts, d) =>
    pts.map(([x, z], i) => {
      const [a, b] = pts[Math.max(0, i - 1)],
        [c, e] = pts[Math.min(pts.length - 1, i + 1)],
        l = Math.hypot(c - a, e - b);
      return [x - (d * (e - b)) / l, z + (d * (c - a)) / l];
    });
  // The garden wall on the other side of the coast road: rendered cream,
  // pillars, and white rails that step with the hill.
  const coast = [
    [40667, 19085], [40665, 19093], [40659, 19103], [40645, 19116], [40622, 19129], [40584, 19147], [40571, 19155],
    [40550, 19173], [40541, 19182], [40520, 19206], [40504, 19222], [40497, 19227],
  ],
    garden = aside(coast, 4);
  function gardenWall(m, L, near, j) {
    m.box(L + 0.04, 2.1, 0.3, "#e6cf98", 0, -0.6, 0, { trim: 3 });
    m.box(L + 0.04, 0.12, 0.4, "#f0e2bd", 0, 1.5, 0, { trim: 3 });
    m.box(0.5, 3.3, 0.5, "#e6cf98", -L / 2, -0.6, 0, { trim: 3 });
    m.box(0.62, 0.14, 0.62, "#f0e2bd", -L / 2, 2.7, 0, { trim: 3 });
    m.box(0.4, 0.16, 0.4, "#f0e2bd", -L / 2, 2.84, 0, { tx: 0.2, tz: 0.2, trim: 3 });
    for (const y of [1.72, 2.5]) m.box(L - 0.5, 0.05, 0.05, "#efece2", 0, y, 0);
    if (near) for (let k = 1; k < 18; k++) m.box(0.03, 1, 0.03, "#efece2", -L / 2 + 0.25 + ((L - 0.5) * k) / 18, 1.6, 0);
    else m.pane(L - 0.5, 0.8, "#cfc7ac", 0, 1.65, 0);
    if (j % 2 === 0)
      for (let k = 0; k < 4; k++)
        m.blob(
          0.6,
          0.5 + 0.2 * hash2(j, k),
          0.55,
          ["#4c6b32", "#5d7a38", "#44602f", "#567235"][k],
          -1.2 + k * 0.8,
          1.5 + 0.6 * hash2(k, j),
          -0.75,
        );
  }
  // ---------- the promenade along Tower Road ----------
  // Cream stone posts and kerb, bowed black panels, twin lamps and benches.
  const sea = [
    [41514, 20230], [41522, 20229.7], [41587, 20261.2], [41587.4, 20267.4], [41660.9, 20306.4], [41683, 20315],
    [41709.6, 20323.8], [41754, 20341], [41802, 20357], [41849, 20373], [41889.9, 20390.2], [41910, 20401], [41930, 20423],
    [41947, 20448], [41972, 20472],
  ];
  const walk = [[41360, 20547], [41369, 20531], [41380, 20504], [41387, 20484], [41406, 20425], [41421, 20369], [41440, 20286]],
    gardens = aside(walk, -1.6);
  function posts(m, L, near, j) {
    m.box(L + 0.02, 0.6, 0.42, "#dccba6", 0, -0.25, 0, { trim: 3 });
    m.box(L + 0.04, 0.1, 0.52, "#eadcb9", 0, 0.33, 0, { trim: 3 });
    m.box(0.62, 1.55, 0.62, "#e3d3ae", -L / 2, -0.2, 0, { trim: 3 });
    m.box(0.76, 0.14, 0.76, "#f0e4c4", -L / 2, 1.32, 0, { trim: 3 });
    m.box(0.5, 0.12, 0.5, "#f0e4c4", -L / 2, 1.46, 0, { tx: 0.5, tz: 0.5, trim: 3 });
    m.box(L - 0.62, 0.055, 0.055, iron, 0, 1.22, 0);
    m.box(L - 0.62, 0.04, 0.04, iron, 0, 0.52, 0);
    if (near)
      for (let k = 1; k < 24; k++)
        m.box(0.022, 0.72, 0.022, iron, -L / 2 + 0.31 + ((L - 0.62) * k) / 24, 0.5, 0.05 * Math.sin((k / 24) * Math.PI));
    else m.pane(L - 0.62, 0.6, "#8d9094", 0, 0.52, 0);
    if (j % 4 === 1) {
      const x = -L / 2;
      m.cyl(0.17, 0.12, 0.6, 8, iron, x, 1.5, 0);
      m.cyl(0.085, 0.055, 3.3, 8, iron, x, 2.1, 0);
      for (const e of [-1, 1]) {
        m.beam([x, 5.1, 0], [x + e * 0.62, 5.5, 0], 0.03, iron);
        m.cyl(0.1, 0.05, 0.25, 8, iron, x + e * 0.62, 5.35, 0);
        m.cyl(0.36, 0.12, 0.26, 10, iron, x + e * 0.62, 5.1, 0);
        m.cyl(0.2, 0.24, 0.06, 8, "#f6e6c2", x + e * 0.62, 5.03, 0, { glow: NIGHT });
      }
    }
  }
  function bench(m) {
    for (const e of [-1, 1]) {
      m.box(0.06, 0.45, 0.5, iron, e * 0.8, 0, 0);
      m.box(0.06, 0.5, 0.06, iron, e * 0.8, 0.42, -0.26);
      m.box(0.06, 0.05, 0.5, iron, e * 0.8, 0.62, 0);
    }
    for (let k = 0; k < 4; k++) m.box(1.8, 0.045, 0.1, "#5f4431", 0, 0.44, -0.18 + k * 0.125, { trim: 2 });
    for (let k = 0; k < 3; k++) m.box(1.8, 0.1, 0.04, "#5f4431", 0, 0.58 + k * 0.14, -0.28 - k * 0.02, { trim: 2 });
  }
  function fountain(m, near) {
    m.cyl(4.7, 4.6, 0.62, near ? 28 : 14, "#d9cdb0", 0, -0.1, 0, { cap: false });
    m.cyl(4.6, 4.2, 0.04, near ? 28 : 14, "#ece2c8", 0, 0.52, 0, { cap: false });
    m.cyl(4.2, 4.2, 0.02, near ? 28 : 14, "#3f9fb2", 0, 0.36, 0, { glow: 4 });
    m.cyl(0.5, 0.35, 0.5, 10, "#d9cdb0", 0, 0.1, 0);
    if (near)
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 6,
          r = k < 6 ? 1.7 : 0,
          h = k < 6 ? 0.9 : 1.9;
        for (let i = 0; i < 4; i++)
          m.blob(
            0.09 + 0.03 * i,
            0.28,
            0.09 + 0.03 * i,
            "#e4f3f5",
            Math.cos(a) * r + 0.05 * i,
            0.45 + (h * (i + 0.5)) / 4,
            Math.sin(a) * r,
            { rough: 0.35, glow: 24 },
          );
      }
    if (near)
      for (let k = 0; k < 22; k++) {
        const a = (k * TAU) / 22;
        m.box(1.5, 0.04, 0.03, iron, Math.cos(a) * 5.3, 0.6, Math.sin(a) * 5.3, { ry: -a + Math.PI / 2 });
        m.box(0.03, 0.62, 0.03, iron, Math.cos(a) * 5.3, 0, Math.sin(a) * 5.3);
      }
  }
  function railing(m, L, rise, near, j) {
    const at = (u, y, z = 0) => [u * L - L / 2, y + rise * (u - 0.5), z];
    // The plinth leans with the rail and goes well into the ground, so that no light shows under it.
    const [r, g, b] = rgbOf("#c3b9a4"),
      f = m.n;
    m.room(8, 30);
    for (const [y, z, q] of [[-0.5, -0.12, 0.8], [0.16, -0.12, 1], [0.16, 0.12, 1], [-0.5, 0.12, 0.8]])
      for (const u of [0, 1]) m.v(...at(u, y, z), r * q, g * q, b * q, 24);
    const faces = [
      [0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5],
      [5, 6, 7], [0, 6, 2], [2, 6, 4], [1, 3, 7], [3, 5, 7],
    ];
    for (const [i, j, k] of faces)
      m.t(f + i, f + j, f + k);
    m.beam(at(0, 1.1), at(1, 1.1), 0.036, "#b3292b");
    m.beam(at(0, 0.24), at(1, 0.24), 0.018, "#1f5f94");
    if (!near) {
      m.beam(at(0, 0.66), at(1, 0.66), 0.03, "#2a6ea6");
    } else
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9;
        m.beam(at(u, 0.24), at(u, 0.86), 0.011, "#1f69a6");
        m.beam(at(u, 0.86), at(u + 0.055, 1.02, 0.05), 0.011, "#1f69a6");
        m.beam(at(u + 0.055, 1.02, 0.05), at(u + 0.1, 0.86), 0.011, "#1f69a6");
      }
    if (j % 3 === 0) {
      const p = at(0, 0);
      m.cyl(0.17, 0.15, 1.16, near ? 12 : 6, "#eeebe2", p[0], p[1] - 0.1, 0);
      m.cyl(0.2, 0.2, 0.07, near ? 12 : 6, "#e0dccf", p[0], p[1] + 1.02, 0);
      if (near) m.blob(0.17, 0.13, 0.17, "#eeebe2", p[0], p[1] + 1.12, 0, { rough: 0, glow: 24 });
    }
    if (j % 9 === 4) {
      m.cyl(0.2, 0.17, 1.5, 8, "#dcd9d0", 0, -0.1, 0.02);
      m.cyl(0.09, 0.06, 5, 8, "#9ba3a6", 0, 1.4, 0.02);
      let p = [0, 6.3, 0];
      for (let k = 1; k <= 6; k++) {
        const a = (k * Math.PI) / 6,
          q = [0, 6.3 + 0.5 * Math.sin(a), 0.55 * (1 - Math.cos(a))];
        m.beam(p, q, 0.03, "#9ba3a6");
        p = q;
      }
      m.cyl(0.3, 0.07, 0.2, 10, "#8a9093", 0, 6.1, 1.1);
      m.cyl(0.2, 0.24, 0.05, 8, "#f1e5c8", 0, 6.05, 1.1, { glow: NIGHT });
    }
  }
  function build() {
    const gate = (x, z, ry, w, d, gap, fn) => {
      W3D.put(
        x,
        z,
        m => fn(m, true),
        m => fn(m, false),
        { ry },
      );
      for (const s of [-1, 1]) {
        const [dx, dz] = turn(s * (gap + (w - gap) / 2), 0, ry);
        W3D.block(x + dx, z + dz, w - gap, d, ry, groundH(x, z) - 1, groundH(x, z) + 9);
      }
    };
    gate(40838, 19503, Math.atan2(22, -11), 5.6, 2.7, 2.15, mainGate);
    gate(40871.5, 19577, 0.62, 4.2, 1.3, 1.78, oldGate);
    let j = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i],
        L = Math.hypot(c - a, d - b),
        n = Math.max(1, Math.round(L / 2.05));
      for (let k = 0; k < n; k++, j++) {
        const u = (k + 0.5) / n,
          x = a + (c - a) * u,
          z = b + (d - b) * u,
          ry = Math.atan2(-(d - b), c - a),
          h = t => groundH(a + ((c - a) * (k + t)) / n, b + ((d - b) * (k + t)) / n),
          rise = h(1) - h(0),
          q = j;
        W3D.put(
          x,
          z,
          m => railing(m, L / n, rise, true, q),
          m => railing(m, L / n, rise, false, q),
          { ry, y: (h(0) + h(1)) / 2 + 0.1 },
        );
        if (q % 9 === 4) {
          const [p, r] = turn(0, 1.1, ry);
          W3D.streetLamp(x + p, h(0.5) + 6.1, z + r, { r: 13 });
        }
        W3D.block(x, z, L / n, 0.2, ry, h(0.5) - 1, h(0.5) + 1.2, false);
        // Red and blue benches, and palms in big stone tubs, on the land side.
        const [px, pz] = turn(0, 2.9, ry),
          X = x + px,
          Z = z + pz;
        if (q % 8 === 3) {
          const paint = q % 16 === 3 ? "#a8322e" : "#2a6ea6";
          W3D.put(
            X,
            Z,
            m => {
              for (const e of [-1, 1]) {
                m.box(0.08, 0.9, 0.08, paint, e * 0.85, 0, -0.24);
                m.box(0.08, 0.46, 0.08, paint, e * 0.85, 0, 0.24);
                m.box(0.08, 0.07, 0.6, paint, e * 0.85, 0.6, 0);
              }
              for (let k = 0; k < 3; k++) m.box(1.75, 0.05, 0.13, "#70513a", 0, 0.44, -0.16 + k * 0.16, { trim: 2 });
              for (let k = 0; k < 2; k++) m.box(1.75, 0.13, 0.05, "#70513a", 0, 0.62 + k * 0.17, -0.25, { trim: 2 });
            },
            null,
            { ry: ry + Math.PI },
          );
          W3D.block(X, Z, 1.8, 0.5, ry, h(0.5) - 0.5, h(0.5) + 0.9, false);
          W3D.seats(X, Z, groundH(X, Z) + 0.49, ry + Math.PI, [[-0.42, -0.03, 0], [0.42, -0.03, 0]]);
        }
        if (q % 16 === 11) {
          W3D.put(X, Z, m => {
            m.cyl(1.05, 1.15, 0.85, 8, "#cfc8b8", 0, -0.08, 0);
            m.cyl(1.2, 1.2, 0.12, 8, "#ddd7c8", 0, 0.72, 0);
            m.cyl(1, 1, 0.03, 8, "#5b4a39", 0, 0.84, 0);
          });
          W3D.kit("palm_a", X, Z, { s: 0.95, dy: 0.7, ry: q, solid: false });
          W3D.round(X, Z, 1.1, 1.2);
        }
      }
    }
    for (let i = 1, q = 0; i < garden.length; i++) {
      const [a, b] = garden[i - 1],
        [c, d] = garden[i],
        L = Math.hypot(c - a, d - b),
        n = Math.max(1, Math.round(L / 3.6));
      for (let k = 0; k < n; k++, q++) {
        const u = (k + 0.5) / n,
          x = a + (c - a) * u,
          z = b + (d - b) * u,
          ry = Math.atan2(-(d - b), c - a),
          j = q;
        W3D.put(
          x,
          z,
          m => gardenWall(m, L / n, true, j),
          m => gardenWall(m, L / n, false, j),
          { ry: ry + Math.PI },
        );
        W3D.block(x, z, L / n, 0.4, ry);
      }
    }
    W3D.put(
      41483,
      20219.6,
      m => tower(m, true),
      m => tower(m, false),
      { ry: -0.04 },
    );
    W3D.block(41483, 20219.6, 10.4, 10.4, -0.04, undefined, groundH(41483, 20219.6) + 10);
    // In the middle of its round path, clear of the house next to it.
    W3D.put(
      41381.5,
      20453.5,
      m => fountain(m, true),
      m => fountain(m, false),
    );
    W3D.round(41381.5, 20453.5, 4.7, 0.9);
    BRIDGE.forEach(bridgeSide);
    marina();
    let r = 0;
    for (const [pts, trees] of [[sea, 4.6], [gardens, 3.1]])
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1],
          [c, d] = pts[i],
          L = Math.hypot(c - a, d - b),
          n = Math.max(1, Math.round(L / 4.6)),
          ry = Math.atan2(-(d - b), c - a);
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n,
            x = a + (c - a) * u,
            z = b + (d - b) * u,
            j = r++;
          if ([-0.45, -0.15, 0.15, 0.45].some(t => maltaStairs.near(x + ((c - a) / n) * t, z + ((d - b) / n) * t, 0.8))) continue;
          W3D.put(
            x,
            z,
            m => posts(m, L / n, true, j),
            m => posts(m, L / n, false, j),
            { ry },
          );
          if (j % 4 === 1) W3D.streetLamp(x - (c - a) / n / 2, groundH(x, z) + 5, z - (d - b) / n / 2);
          W3D.block(x, z, L / n, 0.5, ry, groundH(x, z) - 1, groundH(x, z) + 1.3, false);
          if (L < 8) continue;
          if (j % 4 === 3) {
            const [p, q] = turn(0, 1.2, ry);
            W3D.put(x + p, z + q, bench, null, { ry });
            W3D.block(x + p, z + q, 1.8, 0.55, ry, groundH(x, z) - 0.5, groundH(x, z) + 0.9, false);
            W3D.seats(x + p, z + q, groundH(x + p, z + q) + 0.485, ry, [[-0.42, -0.05, 0], [0.42, -0.05, 0]]);
          }
          if (j % 2 === 0) {
            const [p, q] = turn(0, trees, ry);
            maltaCanopy.plant("broad", x + p, z + q, 4.4 + hash2(j, 2) * 1.3);
            W3D.round(x + p, z + q, 0.3, 3);
          }
        }
      }
    // Café terrace: yellow and cream parasols over small tables.
    for (let i = 0; i < 9; i++) {
      const x = 40404 + i * 3.1 + 3,
        z = 19276.8 - (x - 40400.9) * 0.3994 + 3.9;
      W3D.put(
        x,
        z,
        m => {
          const c = i % 3 === 1 ? "#f0ead8" : i % 3 ? "#e9c93c" : "#ece2c4";
          m.cyl(0.03, 0.03, 2.5, 6, "#e8e6e0");
          m.cyl(1.5, 0.05, 0.55, 8, c, 0, 2.15, 0, { cap: false });
          m.cyl(1.48, 1.48, 0.02, 8, "#b9b093", 0, 2.13, 0);
          m.cyl(0.42, 0.42, 0.04, 10, "#d9d4c8", 0, 0.72, 0);
          m.cyl(0.04, 0.04, 0.72, 5, "#777", 0, 0, 0);
          for (const a of [0.4, 2.5, 4.6]) {
            const X = Math.cos(a) * 0.85,
              Z = Math.sin(a) * 0.85;
            m.box(0.42, 0.05, 0.42, "#efece4", X, 0.44, Z, { ry: -a });
            m.box(0.05, 0.45, 0.42, "#efece4", X * 1.24, 0.46, Z * 1.24, { ry: -a });
            for (const [p, q] of [[-0.17, -0.17], [0.17, 0.17], [-0.17, 0.17], [0.17, -0.17]])
              m.box(0.03, 0.44, 0.03, "#cfcac0", X + p, 0, Z + q);
          }
        },
        null,
        { ry: 0.38 },
      );
      W3D.round(x, z, 0.5, 1.1);
      const chair = a => [Math.cos(a) * 0.88, Math.sin(a) * 0.88, Math.atan2(-Math.cos(a), -Math.sin(a))];
      W3D.seats(x, z, groundH(x, z) + 0.49, 0.38, [0.4, 2.5, 4.6].map(chair));
    }
    // Tall palms down the middle of Triq id-Dragunara.
    for (let i = 0; i < 11; i++) {
      const x = 40706 + i * 9.4,
        z = 19514.6 - 0.045 * (x - 40706);
      W3D.kit("palm_a", x, z, { s: 1.75 + 0.3 * hash2(i, 4), ry: i * 1.7, solid: false });
      W3D.round(x, z, 0.34, 6);
      W3D.put(x, z, m => {
        m.box(1.7, 0.17, 1.7, "#a79c89", 0, -0.04, 0, { trim: 3 });
        m.box(1.4, 0.02, 1.4, "#5c4a3a", 0, 0.13, 0);
        for (const e of [-1, 1]) m.box(9.45, 0.2, 0.32, "#a9a296", 0, -0.08, e * 1.36, { ry: 0.045, trim: 3 });
      });
    }
  }
  // Property walls and hedges stay away from the terraces and the gates.
  const spots = [
    [40420, 19280, 19], [41078, 19306, 25], [40897, 19612, 30], [40853, 19648, 30], [40838, 19503, 12], [40871, 19577, 9],
  ];
  const beside = (pts, x, z, r) =>
    pts.some(([c, d], i) => {
      if (!i) return false;
      const [a, b] = pts[i - 1],
        u = c - a,
        v = d - b,
        t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1);
      return (x - a - t * u) ** 2 + (z - b - t * v) ** 2 < r * r;
    });
  const open = (x, z) =>
    (basin(x, z) && malta.distance(x, z) < 15) ||
    (x - 40925) ** 2 + (z - 19764) ** 2 < 26 ** 2 ||
    (x > 41340 &&
      x < 41990 &&
      z > 20200 &&
      z < 20560 &&
      (beside(sea, x, z, 11) || beside(gardens, x, z, 9) || Math.hypot(x - 41483, z - 20222) < 30)) ||
    spots.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) ||
    (x > 40425 && x < 40680 && z > 19075 && z < 19398 && (beside(line, x, z, 4.7) || beside(garden, x, z, 4.7)));
  // The Wilga terrace opens straight on to the pavement.
  // Bare slabs on the map where there is a planted slope behind a wall.
  const ground = f => {
    if (f.id === 19529255) f.type = 103;
  };
  function paving(g) {
    const path = (pts, w, c) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = g.lineJoin = "round";
      g.beginPath();
      for (const [x, z] of pts) g.lineTo(x, z);
      g.stroke();
    };
    g.fillStyle = "#ff00ff";
    g.beginPath();
    for (const [x, z] of [[40400, 19279], [40434, 19266], [40425, 19275], [40424.5, 19291], [40407, 19283]])
      g.lineTo(x, z);
    g.fill();
    path([[40403, 19279], [40434, 19266.6]], 5.5, "#ff0080");
    path(aside(line, 2.3), 4.7, "#ff0080");
    path(aside(sea.slice(1), 3.6), 7.6, "#ff0080");
    path(aside(gardens, 2.7), 5.6, "#ff0080");
    path([[41455, 20236], [41512, 20234]], 7, "#ff0080");
    // Fan-laid grey setts on the marina quays and the hotel forecourt.
    path(aside(quay(), 4.6), 11.4, "#ff30a8");
    path([[40926, 19782], [40926, 19806], [40930, 19810]], 5, "#ff30a8");
    // The deck of the bridge to Manoel Island, with its two carriageways.
    g.fillStyle = "#ff0080";
    g.beginPath();
    for (const [x, z] of [[41203, 21711], [41240, 21722], [41243, 21708], [41220, 21689], [41209, 21694]]) g.lineTo(x, z);
    g.fill();
    path([[41192.1, 21697.4], [41207.3, 21704.2], [41236.4, 21714.9], [41243.8, 21718.6]], 6, "#ff00ff");
    path([[41201.1, 21685.3], [41213.9, 21696.4], [41236.4, 21714.9]], 6, "#ff00ff");
    // The arrival court between the tower, the houses and the Hilton is paved from wall to wall.
    g.fillStyle = "#ff0080";
    g.beginPath();
    for (const [x, z] of COURT) g.lineTo(x, z);
    g.fill();
    g.fillStyle = "#ff30a8";
    g.beginPath();
    g.arc(40925, 19764, 20, 0, TAU);
    g.fill();
    g.fillStyle = "#ff0080";
    g.beginPath();
    for (const [x, z] of [[40868, 19606.8], [40884, 19606.9], [40928, 19610.9], [40922, 19622], [40872, 19619]])
      g.lineTo(x, z);
    g.fill();
    g.strokeStyle = "#ff30a8";
    g.lineWidth = 2.7;
    g.lineCap = "butt";
    g.beginPath();
    g.moveTo(40699, 19514.9);
    g.lineTo(40807, 19510);
    g.stroke();
  }
  return { roof, draw, build, open, paving, ground, level, bridge, prepare, roundabout, parts: { ring, fan, opening } };
})();
