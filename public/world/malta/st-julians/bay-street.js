// Bay Street, St George's Bay: the two hotel wings over the shops, the open
// street and the round courtyard between them, the gallery, the bridge to
// Santa Rita, the corner café and the old front of the InterContinental.
// Outlines and heights are measured on the survey of 2018, façades follow open
// photographs of 2008 to 2017, tenants OpenStreetMap of December 2026. What is
// measured and what is an estimate is listed in docs/BAY-STREET.md.
"use strict";
const bayStreet = (() => {
  const X = 40000,
    Z = 19000,
    both = [-1, 1];
  // Heights count from the pavement in front of the mall. The real one lies 3 m
  // above the sea, the ground of the game there higher. The storeys are the real ones.
  const base = 15.54,
    DECK = 4.29, // gallery, bridge and first floor
    F2 = 8.6,
    F3 = 12.9, // where the white hotel fronts begin
    ROOF = 38.6,
    PLANT = 43, // plant floor on the north wing
    SHOP = 13, // blue corner shop
    MALL = 18; // roof terraces of the mall behind the courtyard
  const alloy = "#d5dade",
    joint = "#8b9196",
    silver = "#bfc6cc",
    white = "#eee9df",
    black = "#171b23",
    cream = "#ded0ba",
    blue = "#0f5596",
    stone = "#b49d8b", // pinkish slabs of the lower storeys
    grey = "#a7a09a",
    slab = "#8a8f8c",
    aqua = "#7fa9a6",
    glass = "#3b4f59",
    dark = "#22292f";

  // ---------- plan ----------
  // Metres from (40000,19000). Survey picture and height grid of 2018, half a metre to one metre exact.
  const south = [
    [410, 472], [421, 471], [440, 473.6], [446, 476.5], [449.5, 478.6], [483.6, 482.2], [482.3, 495.6], [474.5, 495.2],
    [466, 494], [452, 491.3], [421, 487.2], [409, 484],
  ];
  const southKinds = ["rear", "rear", "slabs", "slabs", "street", "front", "plain", "rear", "rear", "rear", "rear", "rear"];
  const north = [
    [428.3, 440.5], [440.5, 430.6], [443, 434.5], [449, 441], [456, 447.3], [463, 452], [470, 455], [480, 455.6], [485, 453],
    [491, 452.2], [497, 447.8], [493.5, 455], [490.3, 462.5], [486.8, 471.6], [478, 470.9], [470, 469.8], [462.5, 467.4],
    [460.3, 463], [457.5, 460.7], [453.5, 459.9], [449, 460.6], [445, 459.6], [439, 454], [433, 449],
  ];
  const northKinds = [
    "rear", "balconies", "balconies", "balconies", "balconies", "balconies", "balconies", "balconies", "rear", "rear", "road",
    "road", "road", "mall", "mall", "mall", "mall", "mall", "mall", "mall", "mall", "rear", "rear", "rear",
  ];
  const plantRoom = [[440.5, 440], [444, 440], [451.5, 446.5], [456, 450], [451.5, 455.5], [444.5, 452.5], [439.6, 446]];
  const shop = [[486.9, 471.9], [494.7, 471.9], [496, 462], [496.3, 452.5], [494.7, 452.5], [493.4, 455.2], [490.2, 462.6]];
  const mall = [
    [416, 466], [419.4, 462.4], [431.4, 447.8], [433, 449], [439, 454], [445, 459.6], [447.4, 461.4], [447.6, 465.2],
    [437.2, 458.3], [434, 463.1], [444.4, 470], [444.6, 473.2], [446, 476.4], [440, 473.5], [421, 470.9], [416, 471.4],
  ];
  const carPark = [
    [444, 420], [450.5, 424], [458, 430.5], [465.5, 440], [461, 445.5], [457.5, 447.9], [449, 441], [443, 434.5], [446, 430],
  ];
  const stairTower = [[474.8, 495.4], [482.2, 495.8], [481.4, 501.4], [476.4, 500.9]];
  const cafe = [
    [483, 494.4], [486.2, 494], [488.1, 495.8], [488.6, 498.6], [487.7, 501.2], [485.6, 503.3], [483.4, 503.6], [482.2, 500.6],
  ];
  // [name, outline, top above the pavement, parapet]
  const parts = [
    ["south", south, ROOF, 1],
    ["north", north, ROOF, 1],
    ["shop", shop, SHOP, 1],
    ["mall", mall, MALL, 1],
    ["carPark", carPark, 12.1, 1],
    ["stairTower", stairTower, 40.4, 0],
    ["cafe", cafe, 3.9, 0],
  ];
  // The open street and the courtyard in one outline, with the well of the escalators behind them.
  const court = [453.4, 469.3],
    OPEN = 5.3,
    RING = 9.6; // radius of the opening and of the terraces round it
  const well = { x: 446, z: 467.6, dx: -0.832, dz: -0.555, half: 2.9, length: 12.4 };
  const inWell = (s, t) => [well.x + well.dx * s - well.dz * t, well.z + well.dz * s + well.dx * t]; // s inwards, t to the north
  const street = [
    [486.8, 471.7], [478, 471], [470, 469.9], [462.5, 467.5], [460.3, 463.1], [457.5, 460.8], [453.5, 460], [449, 460.7],
    [447.5, 465.1], [437.3, 458.4], [434.1, 463], [444.3, 469.9], [444.6, 473.2], [446, 476.4], [449.5, 478.5], [483.5, 482.1],
  ];
  const forecourt = [
    [483.7, 482], [487, 471.9], [494.9, 471.9], [497.6, 471.8], [496.2, 480], [495, 487], [493.2, 494], [491.6, 500], [489.6, 504],
    [486.4, 506.4], [482.4, 504.4], [483.4, 503.6], [485.6, 503.3], [487.7, 501.2], [488.6, 498.6], [488.1, 495.8], [486.2, 494],
    [482.5, 494],
  ];
  // Pieces of the atlas that these outlines replace: the wings and the café of
  // the map, several metres too far east, and the scraps inside the courtyard.
  // The last one is a strip along the house to the north. The survey shows the road there.
  const replaced = new Set(
    [
      [408.5, 467.2], [429.5, 416.1], [489.8, 489.5], [454.7, 463.3], [466.4, 469.5], [421.7, 455.5], [416.1, 459.3], [430.3, 459.3],
      [441.9, 461.9], [426, 438.7], [432.2, 445.3], [428.2, 447.7], [424.9, 451.6], [497.6, 409.7],
    ].map(p => p.map(v => Math.round(v * 10)).join()),
  );
  function include(f) {
    // Triq Santu Wistin: the aerial photo shows moving cars and no parked row.
    if (f.type === 100 && f.id === 15756255) f.clearway = true;
    // The steps beside the bridge end at the kerb. On the map they reach the middle of the road and would stop the cars.
    if (f.type === 100 && f.val < 2.1 && f.pts.length === 2 && Math.abs(f.x0 - X - 502) < 0.2 && Math.abs(f.z0 - Z - 475.5) < 0.2) {
      f.pts = f.pts.map(([x, z]) => (x < X + 505 ? [X + 505.1, Z + 476.45] : [x, z]));
      [f.x0, f.z0] = [X + 505.1, Z + 476.45];
    }
    if (f.x0 < X + 400 || f.x0 > X + 500 || f.z0 < Z + 409 || f.z0 > Z + 495) return true;
    // Footways on the first floor. The map would paint them on the ground.
    if (f.type === 100) return !(f.val < 2.1 && f.x0 > X + 461 && f.x1 < X + 499 && f.z0 > Z + 466 && f.z1 < Z + 488);
    return f.type > 100 || !replaced.has([f.x0 - X, f.z0 - Z].map(v => Math.round(v * 10)).join());
  }
  const area = p => p.reduce((a, [x, z], i) => a + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0);
  const away = (p, x, z) => p.reduce((best, a, i) => Math.min(best, segDist(x, z, a, p[(i + 1) % p.length])), 1e9);
  // The street between the wings is level in reality. Here it rises 40 cm to the courtyard, instead of four metres up the hill.
  const floorOf = x => 15.72 + 0.011 * clamp(486 - x, 0, 40);
  function level(x, z, h) {
    x -= X;
    z -= Z;
    if (x < 429 || x > 494 || z < 453 || z > 489) return h;
    const d = inPoly(street, x, z) ? 0 : away(street, x, z);
    return lerp(floorOf(x), h, smooth(2.2, 5, d));
  }
  const inStreet = (x, z) => x > X + 430 && x < X + 498 && z > Z + 455 && z < Z + 507 && (inPoly(street, x - X, z - Z) || inPoly(forecourt, x - X, z - Z));
  // Cars pass in front of the mall, below the bridge.
  const road = (x, z) => x > X + 495 && x < X + 507 && z > Z + 466 && z < Z + 497;

  function lots(row) {
    parts.forEach(([bay, p, top, parapet], i) => {
      const pts = p.map(([x, z]) => [X + x, Z + z]),
        xs = pts.map(p => p[0]),
        zs = pts.map(p => p[1]);
      row.push({
        id: 4600 + i, bay, pts, parapet, type: i < 2 ? 4 : 8,
        val: base + top - Math.max(...pts.map(p => groundH(...p))),
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      });
    });
  }

  // ---------- drawing ----------
  const quad = (m, a, b, c, d, col, tag = 24) => {
    const k = m.n,
      rgb = rgbOf(col);
    m.room(4, 6);
    for (const p of [a, b, c, d]) m.v(...p, ...rgb, tag);
    m.t(k, k + 1, k + 2);
    m.t(k, k + 2, k + 3);
  };
  // A level sheet. Points in metres from (40000,19000).
  function flat(m, p, y, col, tag = 24) {
    m.at(X, base + y, Z, 0);
    const k = m.n,
      faces = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
    m.room(p.length, faces.length * 3);
    for (const [x, z] of p) m.v(x, 0, z, ...rgbOf(col), tag);
    for (const [a, b, c] of faces) m.t(k + a, k + c, k + b);
  }
  // Sets the frame of the wall from a to b: x to the right along it, z outwards. Returns its length.
  function wall(m, a, b, turned) {
    if (turned) [a, b] = [b, a];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.at(X + (a[0] + b[0]) / 2, base, Z + (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]));
    return w;
  }
  // White metal cladding in long flat panels. The front lies in the plane of the wall.
  function panels(m, near, x, y, w, h, { depth = 1.15, col = alloy, seam = joint, pitch = 0.74, z = 0 } = {}) {
    m.box(w, h, depth, col, x, y, z - depth / 2, { glow: 1 });
    if (!near || LOW) return;
    for (let i = 1; i < h / pitch; i++) m.pane(w, 0.024, seam, x, y + i * pitch, z + 0.012, { trim: 3 });
    const n = Math.ceil(w / 3.1);
    for (let i = 1; i < n; i++) m.pane(0.026, h, seam, x + w * (i / n - 0.5), y, z + 0.014, { trim: 3 });
  }
  function rail(m, near, w, x, y, z) {
    m.box(w, 0.06, 0.07, silver, x, y + 1.05, z);
    if (!near) return m.pane(w, 0.92, "#6f9896", x, y + 0.1, z, { trim: 5 });
    const n = Math.max(1, Math.round(w / 1.5)),
      d = w / n;
    for (let i = 0; i < n; i++) {
      m.pane(d - 0.03, 0.9, i % 2 ? "#7fb0a6" : "#719f97", x - w / 2 + d * (i + 0.5), y + 0.13, z, { glow: 1 });
      if (i) m.box(0.04, 0.98, 0.04, silver, x - w / 2 + d * i, y + 0.07, z - 0.05);
    }
  }
  // A bank of recessed balconies in the cladding: floors of 3.1 m, green glass rails.
  function balconies(m, near, x, y, w, floors, cols, pitch = 3.1) {
    const gap = w / cols;
    m.pane(w, floors * pitch, dark, x, y, -1.14, { trim: 3 });
    for (let i = 0; i < floors; i++) {
      const f = y + i * pitch;
      m.box(w, 0.2, 1.12, slab, x, f, -0.58);
      for (let j = 0; j < cols; j++) {
        const u = x + (j - (cols - 1) / 2) * gap;
        m.pane(gap - 0.3, pitch - 0.46, hash2(i * 7 + j, Math.round(x * 9)) < 0.4 ? "#5f7f80" : glass, u, f + 0.2, -1.1, { trim: 5 });
        if (near) m.box(0.07, pitch - 0.4, 0.08, black, u, f + 0.2, -1.07);
        rail(m, near, gap - 0.08, u, f + 0.18, -0.07);
      }
    }
    // Round columns below, slim dark posts above, as on the front to the road.
    for (let j = 1; j < cols; j++) {
      const u = x - w / 2 + j * gap,
        low = Math.min(2, floors) * pitch;
      m.cyl(0.19, 0.19, low, near ? 10 : 6, "#c9c8c2", u, y, -0.24);
      if (floors > 2) m.box(0.17, (floors - 2) * pitch, 0.2, "#4b545b", u, y + low, -0.24);
    }
  }
  const hole = (m, near, w, h, x, y) => {
    m.pane(w, h, glass, x, y, 0.024, { trim: 5 });
    if (near) for (const s of both) m.box(0.07, h, 0.09, "#6e757a", x + s * (w / 2 + 0.02), y, 0.02);
    if (near) m.box(w + 0.16, 0.07, 0.12, "#6e757a", x, y - 0.06, 0.03);
  };
  // Shop windows at street level between piers of stone, some of them lit. malta/streets/shops.js writes the names of the map over them.
  function shops(m, near, w, y, h, seed, { pier = 0.7, col = stone, z = 0 } = {}) {
    const n = Math.max(1, Math.round(w / 4.6)),
      gap = w / n;
    m.pane(w, h, dark, 0, y, z - 0.5, { trim: 3 });
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * gap - w / 2,
        lit = hash2(seed + i, 3) < 0.7;
      for (const s of both)
        m.pane(gap / 2 - pier / 2 - 0.05, h - 0.85, lit ? "#e8d9b8" : "#465760", x + s * (gap - pier) * 0.25, y + 0.08, z - 0.42, {
          trim: 5,
          glow: lit ? NIGHT : 0,
        });
      m.box(pier, h, 0.55, col, x - gap / 2, y, z - 0.27, { trim: 3 });
      m.box(gap - pier, 0.62, 0.3, black, x, y + h - 0.72, z - 0.3, { trim: 3 });
      if (!near) continue;
      m.box(0.06, h - 0.85, 0.1, silver, x, y + 0.08, z - 0.4);
      m.box(0.06, h - 0.85, 0.1, silver, x + gap * 0.22, y + 0.08, z - 0.4);
      if (LOW) continue;
      // Displays: a lit back panel, a figure in clothes, a low shelf.
      const c = ["#8d3d42", "#2f4c66", "#c9b28a", "#40574a", "#ddd6ca"][Math.floor(5 * hash2(seed + i, 11))];
      m.box(0.42, 0.82, 0.16, c, x - gap * 0.27, y + 0.98, z - 0.36, { tx: 1.25 });
      m.blob(0.11, 0.14, 0.11, "#e6ddcf", x - gap * 0.27, y + 1.96, z - 0.36);
      m.box(0.3, 0.8, 0.13, "#2b2f36", x - gap * 0.27, y + 0.2, z - 0.36);
      m.box(gap * 0.3, 0.5, 0.2, "#d8d0c2", x + gap * 0.08, y + 0.08, z - 0.36);
    }
    m.box(0.7, h, 0.55, col, w / 2 - 0.35, y, z - 0.27, { trim: 3 });
  }
  const paint = {
    // The front to the road: gallery floor, McDonald's, an open terrace, the
    // sign on its panel, five floors of balconies.
    front(m, near, w, foot) {
      const L = -w / 2;
      m.box(w, DECK + 1.2, 0.3, "#4a4f53", 0, foot, -1.75, { trim: 3 });
      shops(m, near, w, -0.15, DECK, 71, { z: -1.1, col: "#9b9d9c" });
      m.box(w, 0.34, 3.2, slab, 0, DECK - 0.36, -1.6, { trim: 3 });
      // Restaurant behind glass on the gallery.
      m.pane(w, 4.4, "#2a2523", 0, DECK, -1.3, { trim: 3 });
      for (let i = 0; i < 8; i++) {
        const x = L + (w * (i + 0.5)) / 8;
        m.pane(w / 8 - 0.1, 3.5, i % 3 ? "#e3c48e" : "#54616a", x, DECK + 0.05, -1.2, { trim: 5, glow: i % 3 ? NIGHT : 0 });
        if (near) m.box(0.08, 3.6, 0.1, dark, x - w / 16, DECK, -1.15);
      }
      // White band with the signs, then the terrace.
      m.box(w, 1.35, 1.2, "#d5d3cd", 0, 7.9, -0.6, { trim: 3 });
      if (near) for (const x of [-4.4, -1.05, 1.6, 4.2]) m.box(0.05, 1.35, 0.04, "#8d8e8c", x, 7.9, 0.01);
      m.box(w, 0.2, 4, slab, 0, 9.2, -2, { trim: 3 });
      m.pane(w, 3.6, "#3a3431", 0, 9.4, -3.9, { trim: 3 });
      for (let i = 0; i < 5; i++) m.pane(2.2, 2.6, i % 2 ? "#dcb878" : "#566871", L + 1.6 + i * 2.55, 9.4, -3.8, { trim: 5, glow: i % 2 ? NIGHT : 0 });
      for (const s of both) m.box(0.3, 3.6, 1, "#6c6f70", s * (w / 2 - 0.15), 9.3, -3.4, { trim: 3 });
      rail(m, near, w - 0.3, 0, 9.36, -0.12);
      for (const x of [L + 0.35, -0.95, w / 2 - 0.35]) m.cyl(0.29, 0.29, F3 + 0.3, near ? 14 : 7, "#a9aba8", x, -0.3, -0.42);
      if (near) {
        for (let i = 0; i < 6; i++) {
          m.box(0.5, 0.05, 0.5, "#8d3a33", L + 1.9 + i * 2, 10.1, -1.2);
          m.box(0.07, 0.72, 0.07, black, L + 1.9 + i * 2, 9.4, -1.2);
          m.box(0.09, 0.05, 0.6, "#ffe2b0", L + 1.9 + i * 2, F3 - 0.12, -1.6, { glow: NIGHT });
        }
        if (!LOW)
          for (const x of [L + 0.9, L + 5.1, w / 2 - 1])
            for (let k = 0; k < 9; k++) m.tuft(x + 0.4 * Math.cos(k * 2.4), F3 - 1.5 - 0.5 * hash2(k, 4), -0.5 + 0.3 * Math.sin(k * 2.4), 1.5, "#31402a", "#6f7f4a");
      }
      panels(m, near, 0, F3, w, 7.1);
      const mid = -0.55,
        wide = 6.3;
      panels(m, near, (L + mid - wide / 2) / 2, 20, mid - wide / 2 - L, 15.5);
      panels(m, near, (w / 2 + mid + wide / 2) / 2, 20, w / 2 - mid - wide / 2, 15.5);
      balconies(m, near, mid, 20, wide, 5, 2);
      panels(m, near, 0, 35.5, w, ROOF - 35.5);
    },
    // Side of the south wing towards the open street. x runs to the west.
    street(m, near, w, foot) {
      const L = -w / 2;
      m.box(w, 1.2 - foot, 0.3, "#5a5d5f", 0, foot, -1.75, { trim: 3 });
      shops(m, near, w, 0, DECK - 0.1, 211, { z: 0, col: "#8f8a86" });
      m.box(w, 0.3, 1.3, slab, 0, DECK - 0.3, -0.6, { trim: 3 });
      // First floor: the side of the restaurant, then stone slabs with posters.
      const rest = 13;
      m.pane(rest, 3.6, "#2a2523", L + rest / 2, DECK, -0.6, { trim: 3 });
      for (let i = 0; i < 5; i++) {
        m.pane(2.3, 3.3, i % 2 ? "#54616a" : "#dfbf8b", L + 1.4 + i * 2.55, DECK + 0.1, -0.5, { trim: 5, glow: i % 2 ? 0 : NIGHT });
        m.cyl(0.24, 0.24, F3 - DECK, near ? 12 : 6, "#a9aba8", L + 0.35 + i * 3.1, DECK, -0.3);
      }
      m.box(rest, 1.35, 0.7, "#d5d3cd", L + rest / 2, 7.9, -0.35, { trim: 3 });
      m.box(rest, 0.2, 4, slab, L + rest / 2, 9.2, -2, { trim: 3 });
      m.pane(rest, 3.6, "#453d38", L + rest / 2, 9.4, -3.7, { trim: 3 });
      rail(m, near, rest, L + rest / 2, 9.36, -0.12);
      const x1 = L + rest + (w - rest) / 2,
        w1 = w - rest;
      m.box(w1, F3 - DECK, 0.6, grey, x1, DECK, -0.3, { trim: 3 });
      if (near) {
        for (let k = 1; k < 7; k++) m.pane(w1, 0.025, "#8a837d", x1, DECK + k * 1.23, 0.012, { trim: 3 });
        for (let k = 1; k < 9; k++) m.pane(0.025, F3 - DECK, "#8a837d", x1 - w1 / 2 + (k * w1) / 9, DECK, 0.012, { trim: 3 });
      }
      for (let k = 0; k < 4; k++) {
        const x = x1 - w1 / 2 + 3 + k * 4.6;
        m.box(2, 2.9, 0.12, "#30353b", x, 7.4, 0.06);
        m.pane(1.8, 2.7, ["#a2613f", "#4b7183", "#b99a4d", "#7d4a5b"][k], x, 7.5, 0.13, { trim: 3 });
        if (near) m.pane(1.1, 1.3, ["#e4c9a4", "#d3dcda", "#6f4a35", "#e6d2c6"][k], x - 0.2, 8, 0.14, { trim: 3 });
      }
      // Hotel floors: square windows, tall recesses with balconies, then a
      // stretch of stone with bays of blue glass.
      const row = [[2.6, 0], [3.8, 1], [3.2, 0], [3.8, 1], [3.2, 0]];
      let x = L;
      const top = ROOF;
      for (const [wide, open] of row) {
        const u = x + wide / 2;
        if (open) {
          panels(m, near, u, F3, wide, 1.8);
          balconies(m, near, u, F3 + 1.8, wide, 7, 1);
          panels(m, near, u, F3 + 23.5, wide, top - F3 - 23.5);
        } else {
          panels(m, near, u, F3, wide, top - F3);
          for (let k = 0; k < 7; k++) hole(m, near, 0.95, 1.25, u, F3 + 2.9 + k * 3.1);
        }
        x += wide;
      }
      while (x < w / 2 - 0.5) {
        const wide = Math.min(5.9, w / 2 - x),
          u = x + wide / 2;
        m.box(wide, top - F3, 1.1, "#c3bdb4", u, F3, -0.55, { trim: 3 });
        for (let k = 0; k < 8; k++) {
          const y = F3 + 0.6 + k * 3.1;
          m.pane(0.7, 2.1, glass, u - wide * 0.33, y, 0.02, { trim: 5 });
          m.box(2.1, 2.5, 0.85, "#2f6d8f", u + wide * 0.12, y, 0.4, { glow: 1 });
          m.pane(1.9, 2.1, "#4f8aa6", u + wide * 0.12, y + 0.2, 0.84, { trim: 5 });
          if (near) m.box(2.3, 0.35, 1.05, "#566570", u + wide * 0.12, y - 0.35, 0.42, { trim: 3 });
        }
        x += wide;
      }
    },
    // Lower storeys of the curved north wing: pinkish slabs, windows two floors high, louvres. The white hotel stands out above.
    mall(m, near, w, foot, i) {
      m.box(w + 0.1, 17 - foot, 0.8, stone, 0, foot, -0.9, { trim: 3 });
      shops(m, near, w, 0, DECK - 0.1, 300 + i * 7);
      m.box(w + 0.06, 17 - DECK, 0.5, stone, 0, DECK, -0.25, { trim: 3 });
      if (near) for (let k = 1; k < 9; k++) m.pane(w, 0.026, "#8f7a6b", 0, DECK + k * 1.42, 0.012, { trim: 3 });
      const n = Math.max(1, Math.round(w / 3.9)),
        gap = w / n;
      for (let k = 0; k < n; k++) {
        const x = (k + 0.5) * gap - w / 2,
          wide = Math.min(2.4, gap - 0.8);
        for (const [y, h] of [[DECK + 0.5, 2.7], [F2 + 0.4, 4.9]]) {
          m.pane(wide, h, "#364a55", x, y, 0.03, { trim: 5 });
          if (!near) continue;
          m.box(0.07, h, 0.12, dark, x, y, 0.04);
          if (h > 4) m.box(wide, 0.09, 0.12, dark, x, y + h * 0.52, 0.04);
          for (const s of both) m.box(0.1, h + 0.1, 0.16, "#d0a88a", x + s * (wide / 2 + 0.04), y - 0.05, 0.04);
        }
        m.pane(wide, 1, "#3d3a38", x, 14.7, 0.03, { trim: 3 });
        if (near) for (let j = 0; j < 5; j++) m.box(wide, 0.05, 0.07, "#6d665f", x, 14.8 + j * 0.18, 0.05);
      }
      tower(m, near, w, 17, w > 4.4 ? Math.min(w - 2.6, 5) : 0, 0.32);
    },
    // Towards Triq Santu Wistin, above the blue shop.
    road(m, near, w, foot, i) {
      m.box(w, 17 - foot, 0.8, "#9aa0a4", 0, foot, -0.5, { trim: 3 });
      panels(m, near, 0, SHOP, w, 4, { depth: 0.6 });
      tower(m, near, w, 17, i === 10 ? 4.2 : 6.2, 0, 2);
    },
    // Hotel rooms over the bay: a balcony in front of every room, white fins between them.
    balconies(m, near, w, foot) {
      m.box(w + 0.1, F3 - foot, 0.7, "#c9c2b6", 0, foot, -0.5, { trim: 3 });
      m.box(w + 0.1, ROOF - F3, 0.5, "#d4d6d6", 0, F3, -1.4, { trim: 3 });
      const n = Math.max(1, Math.round(w / 3.7)),
        gap = w / n;
      for (let k = 0; k < 8; k++) {
        const y = F3 + k * 3.15;
        m.box(w + 0.1, 0.22, 1.3, alloy, 0, y, -0.6, { trim: 3 });
        rail(m, near, w, 0, y + 0.18, 0);
        for (let j = 0; j < n; j++) {
          const x = (j + 0.5) * gap - w / 2;
          m.pane(gap - 0.5, 2.5, hash2(k * 9 + j, Math.round(w * 10)) < 0.4 ? "#61777d" : glass, x, y + 0.24, -1.12, { trim: 5 });
          m.box(0.12, 3.1, 1.25, alloy, x - gap / 2, y + 0.1, -0.58, { trim: 3 });
        }
      }
      for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) hole(m, near, 1.5, 1.5, (j + 0.5) * gap - w / 2, k * DECK + 1.4);
      panels(m, near, 0, F3 + 25.2, w, ROOF - F3 - 25.2, { depth: 1.7 });
    },
    // Slabs with narrow windows round the west end of the courtyard.
    slabs(m, near, w, foot) {
      m.box(w + 0.06, MALL - foot, 0.7, grey, 0, foot, -0.36, { trim: 3 });
      m.box(w + 0.06, ROOF - MALL, 0.7, "#c3bdb4", 0, MALL, -0.36, { trim: 3 });
      const n = Math.max(1, Math.round(w / 3.4));
      for (let j = 0; j < n; j++) for (let k = 0; k < 6; k++) hole(m, near, 1.1, 1.7, ((j + 0.5) / n - 0.5) * w, MALL + 1 + k * 3.25);
    },
    // Backs without a photograph: the cladding of the fronts with pairs of windows.
    rear(m, near, w, foot) {
      m.box(w + 0.06, F3 - foot, 0.7, "#c0b6a7", 0, foot, -0.36, { trim: 3 });
      panels(m, near && w > 9, 0, F3, w + 0.02, ROOF - F3, { depth: 0.7 });
      const n = Math.max(1, Math.round(w / 3.6));
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) / n - 0.5) * w;
        for (let k = 0; k < 8; k++) hole(m, near, 1.7, 1.45, x, F3 + 1.1 + k * 3.1);
        for (let k = 0; k < 3; k++) if (hash2(j, k + 40) < 0.65) hole(m, near, 1.5, 1.2, x, 2 + k * DECK);
      }
    },
    plain(m, near, w, foot) {
      m.box(w + 0.04, F3 - foot, 0.7, "#a9aba8", 0, foot, -0.36, { trim: 3 });
      panels(m, near, 0, F3, w + 0.04, ROOF - F3, { depth: 0.7 });
    },
  };
  // White hotel front from height y to the roof with one bank of balconies `wide` metres broad in its middle.
  function tower(m, near, w, y, wide, z, cols = 1) {
    const y0 = m.y;
    if (z) m.box(w + 0.1, 0.12, 0.5, "#7d8387", 0, y - 0.1, 0.1, { trim: 3 });
    const front = { z, depth: 1.15 + z },
      side = (w - wide) / 2;
    if (!wide) {
      panels(m, near, 0, y, w + 0.04, ROOF - y, front);
      for (let k = 0; k < 6; k++) m.pane(1.5, 0.95, glass, 0, y + 1.5 + k * 3.1, z + 0.03, { trim: 5 });
      return;
    }
    panels(m, near, 0, y, w + 0.04, 1.6, front);
    panels(m, near, 0, y + 20.2, w + 0.04, ROOF - y - 20.2, front);
    for (const s of both) {
      const x = s * (wide / 2 + side / 2);
      panels(m, near, x, y + 1.6, side + 0.04, 18.6, front);
      if (side > 1.1) for (let k = 0; k < 6; k++) m.pane(Math.min(1.2, side - 0.4), 0.95, glass, x, y + 2.5 + k * 3.1, z + 0.03, { trim: 5 });
    }
    balconies(m, near, 0, y + 1.6, wide, 6, cols);
    m.y = y0;
  }
  // ---------- the smaller parts ----------
  // Blue corner shop: dark glass on the pavement, a tall lit display on the
  // first floor, ribbed blue metal above it and a planted roof terrace.
  function drawShop(m, near) {
    const turned = area(shop) > 0;
    shop.forEach((a, i) => {
      const w = wall(m, a, shop[(i + 1) % shop.length], turned);
      if (i > 3) return;
      m.box(w + 0.04, 1, 0.5, "#3c4550", 0, -1, -0.26, { trim: 3 });
      if (i > 1) return panels(m, near, 0, 0, w + 0.04, SHOP, { col: "#1f4c7c", seam: "#133556", depth: 0.5, pitch: 0.42 });
      shops(m, near, w, 0, DECK - 0.1, 400 + i, { col: "#3c5f80", pier: 0.5 });
      m.pane(w, 4.2, dark, 0, DECK, -0.4, { trim: 3 });
      const n = Math.round(w / 2.4);
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n - 0.5) * w;
        m.pane(w / n - 0.14, 3.4, k % 2 ? "#e6d6b2" : "#d9c49b", x, DECK + 0.35, -0.34, { trim: 5, glow: NIGHT });
        if (near && !LOW) m.box(0.5, 0.9, 0.16, ["#22303f", "#a4473f", "#d8cfc0"][k % 3], x + 0.2, DECK + 1.35, -0.26, { tx: 1.2 });
      }
      for (const s of both) m.box(0.5, 4.3, 0.45, "#1f4c7c", s * (w / 2 - 0.25), DECK, -0.21, { glow: 1 });
      m.box(w + 0.04, 0.3, 0.5, "#133556", 0, DECK - 0.12, -0.2, { trim: 3 });
      panels(m, near, 0, 8.45, w + 0.04, SHOP - 8.45, { col: "#1f4c7c", seam: "#133556", depth: 0.5, pitch: 0.42 });
      m.box(w + 0.1, 0.16, 0.6, alloy, 0, SHOP, -0.2, { trim: 3 });
    });
    flat(m, shop, SHOP - 1, "#a8a59c", 12);
    if (!near) return;
    for (const [x, z] of [[494.4, 469.6], [494.8, 466], [495.1, 462.6], [495.3, 458.6], [492, 470.6]]) {
      m.at(X + x, base + SHOP - 1, Z + z, 0);
      m.box(1.1, 0.5, 1.1, "#54504b", 0, 0, 0);
      m.blob(0.62, 0.55, 0.62, "#4c6437", 0, 0.75, 0, { rough: 0.25, glow: 6 });
    }
  }
  // Mall behind the courtyard: slabs, a glass vault and a terrace with tents.
  function drawMall(m, near, top) {
    const turned = area(mall) > 0;
    mall.forEach((a, i) => {
      const b = mall[(i + 1) % mall.length],
        w = wall(m, a, b, turned),
        foot = Math.min(groundH(X + a[0], Z + a[1]), groundH(X + b[0], Z + b[1])) - base - 1;
      m.box(w + 0.04, top - foot, 0.5, grey, 0, foot, -0.26, { trim: 3 });
      if (near && i > 5 && i < 13) for (let k = 1; k < 10; k++) m.pane(w, 0.025, "#8a837d", 0, k * 1.75, 0.012, { trim: 3 });
      if (i < 7 || i > 10 || w < 4) return;
      // Shopfronts and glazed floors round the escalators.
      const n = Math.round(w / 3);
      for (let k = 0; k < n; k++)
        for (const [y, h] of [[0.1, 3.4], [DECK + 0.1, 3.4], [F2 + 0.2, 2.6], [F3 + 0.3, 2.6]]) {
          const lit = hash2(k + i * 5, y) < 0.6;
          m.pane(w / n - 0.4, h, lit ? "#e2cda2" : "#465760", ((k + 0.5) / n - 0.5) * w, y, 0.03, { trim: 5, glow: lit ? NIGHT : 0 });
        }
    });
    flat(m, mall, top - 1, "#b5aea2", 12);
    // The vault lies along the north side, lengthwise to the escalators.
    m.at(X + 440, base + top - 1, Z + 457.9, -0.65);
    m.box(13.2, 0.8, 3.9, "#c9ccca", 0, 0, 0, { trim: 3 });
    m.roof(13, 1.1, 3.6, "#9db5b3", 0, 0.8, 0, { trim: 0.125 });
    if (near)
      for (let k = 0; k <= 10; k++)
        for (const s of both) m.beam([k * 1.3 - 6.5, 0.82, s * 1.82], [k * 1.3 - 6.5, 1.95, 0], 0.045, "#e8ebea");
    for (const [x, z] of [[427, 465.2], [431.6, 467], [436.3, 469.2], [422.4, 464]]) {
      m.at(X + x, base + top - 1, Z + z, 0.42);
      m.cyl(3.05, 0.1, 1.9, 4, "#f0efea", 0, 2.5, 0);
      for (const a of both) for (const b of both) m.cyl(0.05, 0.05, 2.6, 5, silver, a * 2, 0, b * 2);
    }
  }
  // Escape stairs between two curved blades, with a leaf of glass over the top.
  function drawStairs(m, near) {
    m.at(X + 478.8, base, Z + 498.5, 1.474);
    const N = near ? 14 : 7;
    const blade = (x, lean, col, reach, top, tag, face) => {
      for (let i = 0; i < N; i++) {
        const ring = t => {
          const y = -1 + t * (top + 1),
            u = x + lean * t * t,
            z = reach(t);
          return [[u - 0.24, y, -3.4], [u + 0.24, y, -3.4], [u + 0.24, y, z], [u - 0.24, y, z]];
        };
        const a = ring(i / N),
          b = ring((i + 1) / N);
        for (let k = 0; k < 4; k++) quad(m, a[(k + 1) % 4], a[k], b[k], b[(k + 1) % 4], k === 2 ? face : col, tag);
      }
      const t = [[x + lean - 0.24, top, -3.4], [x + lean + 0.24, top, -3.4], [x + lean + 0.24, top, reach(1)], [x + lean - 0.24, top, reach(1)]];
      quad(m, t[3], t[2], t[1], t[0], face, tag);
    };
    blade(1.95, -0.35, "#8f8881", t => 3.1 - 1.7 * t * t, 38.9, 24, "#a7a098");
    blade(-2.1, 0.75, alloy, t => 3.5 - 2.3 * t * t, 40.6, 1, "#eef0f0");
    m.box(4, 39, 0.5, "#4a4d4f", -0.05, -1, -3.1, { trim: 3 });
    for (let i = 1; i < 13; i++) {
      const y = i * 3.05,
        t = y / 39,
        deep = 4.5 - 1.6 * t * t,
        w = 3.65 - 1 * t * t,
        x = -0.05 + 0.2 * t * t;
      m.box(w, 0.2, deep, "#4d4f50", x, y, -3.1 + deep / 2, { trim: 3 });
      if (i < 12) m.beam([x - w * 0.3, y + 0.15, -1.6], [x + w * 0.3, y + 3, -1.6], 0.16, "#393d40");
      m.box(w * 0.5, 1.15, 0.12, i % 2 ? "#7c5038" : "#6d4934", x + w * 0.22, y + 0.2, deep - 3.3);
      if (!near) continue;
      for (let k = 0; k < 4; k++) m.box(w * 0.45, 0.035, 0.035, silver, x - w * 0.27, y + 0.4 + k * 0.25, deep - 3.2);
      m.box(0.4, 0.06, 0.16, "#ffe6bd", x, y - 0.06, 0.4, { glow: NIGHT });
    }
    // The leaf: two rows of pale panes from a dark spine, tilted up towards the road.
    const M = near ? 10 : 5,
      spine = t => [0.15, 40.3 + 2.4 * t + 1.2 * Math.sin(Math.PI * t), -4.6 + 10.4 * t],
      half = t => 3.5 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94))), 0.75);
    const edge = (t, s) => {
      const [x, y, z] = spine(t);
      return [x + s * half(t), y + 0.3 * half(t), z + 0.4 * half(t)];
    };
    for (let i = 0; i < M; i++)
      for (const s of both) {
        // Pale panes with a gap between them, so that the sky shows through.
        const end = (i + 0.74) / M,
          [a, b, c, d] = [spine(i / M), edge(i / M, s), edge(end, s), spine(end)];
        quad(m, ...(s > 0 ? [a, d, c, b] : [a, b, c, d]), "#c9d8d3", 1);
        quad(m, ...(s > 0 ? [a, b, c, d] : [a, d, c, b]).map(([x, y, z]) => [x, y - 0.03, z]), "#dbe6e2", 1);
        m.beam(d, c, near ? 0.06 : 0.1, "#2c3133");
      }
    for (let i = 0; i < M; i++) m.beam(spine(i / M), spine((i + 1) / M), 0.13, "#2c3133");
  }
  // Round corner café: glass between white posts, a ribbed fascia, a shallow shell of light panels.
  function drawCafe(m, near) {
    const n = cafe.length,
      c = [485.4, 498.6],
      turned = area(cafe) > 0;
    cafe.forEach((a, i) => {
      const b = cafe[(i + 1) % n],
        w = wall(m, a, b, turned);
      const back = i > 5;
      m.box(w + 0.05, 1, 0.3, "#6d6a66", 0, -1.2, -0.16, { trim: 3 });
      if (back) return m.box(w + 0.05, 3.9, 0.3, "#8c8a86", 0, -0.2, -0.16, { trim: 3 });
      m.box(w + 0.05, 0.5, 0.24, "#33383d", 0, -0.2, -0.14, { trim: 3 });
      const k = Math.max(1, Math.round(w / 1.4));
      for (let j = 0; j < k; j++) {
        const x = ((j + 0.5) / k - 0.5) * w,
          lit = (i + j) % 3 > 0;
        m.pane(w / k - 0.08, 2.6, lit ? "#e5cb9a" : "#5a6a70", x, 0.3, -0.06, { trim: 5, glow: lit ? NIGHT : 0 });
        m.box(0.09, 2.75, 0.16, "#ecebe6", x - w / k / 2, 0.25, -0.05);
      }
      m.box(w + 0.35, 0.8, 0.3, "#efeeea", 0, 2.98, 0.1, { trim: 3 });
      if (near) for (let j = 0; j < 5; j++) m.box(w + 0.36, 0.04, 0.05, "#a5a8a7", 0, 3.08 + j * 0.15, 0.26);
    });
    m.at(X, base, Z, 0);
    cafe.forEach((a, i) => {
      const b = cafe[(i + 1) % n],
        out = ([x, z], k, y) => [c[0] + (x - c[0]) * k, y, c[1] + (z - c[1]) * k];
      for (const [k0, y0, k1, y1] of [[1.07, 3.78, 0.55, 4.5], [0.55, 4.5, 0.02, 4.75]]) {
        const q = [out(a, k0, y0), out(b, k0, y0), out(b, k1, y1), out(a, k1, y1)];
        quad(m, ...(turned ? q.reverse() : q), i % 2 ? "#cfd6d1" : "#d9dedb", 1);
      }
      if (near) m.beam(out(a, 1.07, 3.82), out(a, 0.05, 4.8), 0.05, "#8d9391");
    });
  }

  // ---------- roofs ----------
  function box(m, x, z, w, h, d, ry, y, col = "#d9d6cd", trim = 3) {
    m.at(X + x, base + y, Z + z, ry);
    m.box(w, h, d, col, 0, 0, 0, { trim });
  }
  function condenser(m, near, x, z, ry, y) {
    m.at(X + x, base + y, Z + z, ry);
    m.box(1.9, 1.25, 1, "#c4c8c8", 0, 0.12, 0, { trim: 3 });
    for (const s of both) m.cyl(0.38, 0.38, 0.1, near ? 10 : 6, black, s * 0.47, 1.37, 0);
  }
  function southRoof(m, near) {
    const y = ROOF - 1;
    // Lift and stair heads in a row, tanks, two long rows of condensers along the south side: from the photograph of 2018.
    for (const [x, z, w, h, d] of [
      [459.7, 485.4, 4.2, 3, 3], [467.8, 486.6, 4, 3.2, 3], [472.4, 488.4, 1.8, 2.4, 2.4], [444, 480.5, 2.6, 2.6, 6], [429, 478, 3, 2.4, 3],
      [417, 478, 5, 2.6, 4],
    ])
      box(m, x, z, w, h, d, -0.13, y);
    for (const [x, z] of [[452, 483.7], [455.2, 484.4], [452.2, 485.9]]) {
      m.at(X + x, base + y, Z + z, 0);
      m.cyl(0.95, 0.95, 1.9, near ? 14 : 8, "#c9cfd2", 0, 0.25, 0);
      m.blob(0.94, 0.3, 0.94, "#d7dcde", 0, 2.12, 0);
    }
    for (let i = 0; i < 7; i++) condenser(m, near, 445 + i * 3.1, 488.5 + i * 0.36, -0.12, y);
    for (let i = 0; i < 8; i++) condenser(m, near, 447 + i * 2.6, 490.7 + i * 0.3, -0.12, y);
    for (let i = 0; i < 6; i++) condenser(m, near, 424 + i * 2.7, 483.5 + i * 0.35, -0.12, y);
    if (near) {
      for (const [a, b] of [[[443, 487], [466, 490]], [[443, 487.5], [466, 490.5]], [[424, 481.5], [443, 484]]])
        for (const h of [0.35, 0.55]) {
          m.at(X, base + y, Z, 0);
          m.beam([a[0], h, a[1]], [b[0], h, b[1]], 0.07, silver);
        }
      box(m, 477.5, 486.5, 1.1, 0.35, 1.1, 0, y, "#bcb8ad");
      box(m, 474.5, 493, 1.1, 0.35, 1.1, 0, y, "#bcb8ad");
    }
  }
  function northRoof(m, near) {
    const y = ROOF - 1;
    // Plant floor over the higher part, with open steel beams across.
    const turned = area(plantRoom) > 0;
    plantRoom.forEach((a, i) => {
      const w = wall(m, a, plantRoom[(i + 1) % plantRoom.length], turned);
      m.box(w + 0.05, PLANT - y, 0.3, "#cfd3d3", 0, y, -0.15, { glow: 1 });
      if (near) for (let k = 1; k < 7; k++) m.box(w, 0.05, 0.06, joint, 0, y + k * 0.75, 0.02);
    });
    flat(m, plantRoom, PLANT - 0.6, "#a7a79f", 12);
    for (let i = 0; i < 6; i++) box(m, 442.8 + i * 1.75, 444.6 + i * 1.35, 0.16, 0.2, 9.4, 0.62, PLANT - 0.2, "#d6d9d8");
    for (let i = 0; i < 4; i++) condenser(m, near, 444 + i * 2.2, 445 + i * 1.75, -0.68, PLANT - 0.6);
    // The long pool on the eleventh floor, on a white deck, with a glass screen to the sea.
    const deck = [[452.6, 451.6], [455.4, 448.6], [463.5, 453.4], [471, 456.4], [479.4, 457.2], [478.2, 467.4], [470, 466.6], [462, 463.2], [456, 459]],
      water = [[454.4, 452.2], [456.2, 450.4], [463.4, 454.6], [470.6, 457.3], [477.2, 458.4], [476.4, 463.6], [469.6, 462.2], [462.2, 459.2]];
    flat(m, deck, y + 0.28, "#e9e6de", 24);
    flat(m, water, y + 0.31, "#2f9fb8", 2);
    const edgeOf = (p, h, col, wide) =>
      p.forEach((a, i) => {
        const w = wall(m, a, p[(i + 1) % p.length], area(p) > 0);
        m.box(w + 0.2, h, wide, col, 0, y, 0, { trim: 3 });
      });
    edgeOf(deck, 0.29, "#dcd8ce", 0.2);
    edgeOf(water, 0.4, "#f3f1ec", 0.32);
    for (let i = 0; i < 9; i++) {
      m.at(X + 460.5 + i * 1.8, base + y + 0.28, Z + 461.4 + i * 0.52, -0.28);
      m.box(0.66, 0.26, 1.85, "#f5f3ee", 0, 0.05, 0);
      if (near) m.box(0.62, 0.5, 0.09, "#f5f3ee", 0, 0.3, -0.85);
      if (i % 3 === 1) {
        m.cyl(0.04, 0.04, 2.3, 5, silver, 0.9, 0, 0);
        m.cyl(1.35, 0.08, 0.5, 8, "#efe7d4", 0.9, 2.1, 0);
      }
    }
    // Technical floor towards the road, behind the raised curve of the cladding.
    for (const [x, z, w, h, d] of [[481.6, 460.4, 2.2, 1.4, 1.6], [484.4, 462, 2, 1.6, 2], [487.2, 459.4, 2.4, 1.2, 1.4], [483.6, 465.4, 3.4, 2.6, 2.4]])
      box(m, x, z, w, h, d, 0.25, y, "#e3e3df");
    for (const [a, b] of [[[497, 447.8], [493.5, 455]], [[493.5, 455], [490.3, 462.5]], [[490.3, 462.5], [486.8, 471.6]]]) {
      const w = wall(m, a, b, true);
      m.box(w + 0.1, 1.5, 0.35, "#eceeee", 0, ROOF, -0.18, { glow: 1 });
    }
    box(m, 436.5, 437.6, 5, 1.6, 4, 0.7, y, "#e4e1d8");
    for (let i = 0; i < 4; i++) condenser(m, near, 432 + i * 1.5, 440.6 + i * 1.8, -0.9, y);
  }

  function draw(f, m, near, foot, top) {
    const before = [m.x + m.ox, m.y, m.z + m.oz, m.ry],
      name = f.bay;
    if (name === "shop") drawShop(m, near);
    else if (name === "mall") drawMall(m, near, MALL);
    else if (name === "stairTower") drawStairs(m, near);
    else if (name === "cafe") drawCafe(m, near);
    else {
      const p = { south, north, carPark }[name],
        kinds = { south: southKinds, north: northKinds }[name],
        turned = area(p) > 0,
        rim = top - base;
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          w = wall(m, a, b, turned),
          low = Math.min(groundH(X + a[0], Z + a[1]), groundH(X + b[0], Z + b[1])) - base - 1.2;
        if (!kinds) {
          m.box(w + 0.05, rim - low, 0.5, "#c4b9a5", 0, low, -0.26, { trim: 3 });
          for (let k = 0; k < Math.round(w / 3.4); k++)
            for (const y of [3.2, 6.6, 9.4]) m.pane(2.4, 1.2, "#3c3f40", ((k + 0.5) / Math.round(w / 3.4) - 0.5) * w, y, 0.02, { trim: 3 });
          return;
        }
        paint[kinds[i]](m, near, w, low, i);
        m.box(w + 0.1, 0.1, 0.42, "#eceeee", 0, rim, -0.18, { trim: 3 });
        quad(m, [w / 2, rim - 1, -0.4], [-w / 2, rim - 1, -0.4], [-w / 2, rim, -0.4], [w / 2, rim, -0.4], "#cfccc3", 24);
      });
      flat(m, p, rim - 1, name === "south" ? "#d6cfc0" : name === "north" ? "#cdcac2" : "#b4ada1", 12);
      if (name === "south") southRoof(m, near);
      if (name === "north") northRoof(m, near);
    }
    m.at(...before);
    return true;
  }

  // ---------- what stands between the buildings ----------
  // Seven tiles of the shared sign sheet. Each small one holds two or four labels.
  function lettering() {
    const logo = paintSign(213, 53, g => {
      g.font = "47px Times New Roman, serif";
      g.textAlign = "center";
      g.shadowColor = "#14273b";
      g.shadowBlur = 2;
      g.shadowOffsetY = 2;
      g.lineWidth = 2.1;
      g.strokeStyle = "#aac7ce";
      g.strokeText("bay street", 106, 39, 205);
      g.fillStyle = "#185579";
      g.fillText("bay street", 106, 39, 205);
    }, -1);
    // Labels of 104 or 52 by 24 pixels on one tile.
    function tile(...labels) {
      const cols = labels.length / 2,
        w = 104 / cols;
      const t = paintSign(104, 48, g => {
        labels.forEach(([text, bg, fg, font], i) => {
          const x = (i % cols) * w,
            y = Math.floor(i / cols) * 24;
          g.fillStyle = bg;
          g.fillRect(x, y, w, 24);
          g.fillStyle = fg;
          g.font = font || "bold 16px Arial";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(text, x + w / 2, y + 13, w - 6);
        });
      }, 0.94);
      const mid = (t.v0 + t.v1) / 2,
        du = (t.u1 - t.u0) / cols;
      return labels.map((_, i) => {
        const u = t.u0 + (i % cols) * du,
          upper = i < cols;
        return { ...t, u0: u + (cols > 1 ? 0.0004 : 0), u1: u + du - (cols > 1 ? 0.0004 : 0), v0: upper ? mid + 1 / 2048 : t.v0, v1: upper ? t.v1 : mid - 1 / 2048 };
      });
    }
    const [food, parking] = tile(["McDonald’s", "#858d94", "#ffffff"], ["FREE PARKING @", "#123947", "#ffffff"]);
    const [hotel, kebab] = tile(["INTERCONTINENTAL", "#ebeeec", "#222c3e", "bold 15px Georgia"], ["KEBAB", "#8c1e32", "#fff8e8", "bold italic 17px Arial"]);
    const [cafe, shop] = tile(["McCafé", "#353535", "#ffffff", "italic bold 18px Georgia"], ["SPRINGFIELD", "#ecf2f4", "#253443"]);
    const [kfc, costa, pizza, adidas] = tile(
      ["KFC", "#b3202c", "#ffffff", "italic 900 17px Arial"], ["COSTA", "#6d1f37", "#ffffff"],
      ["Pizza Hut", "#a8232b", "#ffffff", "italic bold 13px Georgia"], ["adidas", "#17191c", "#ffffff", "bold 15px Arial"],
    );
    const [pascucci, rain] = tile(["Caffè Pascucci", "#c22a2e", "#ffffff", "bold 14px Georgia"], ["RAINFOREST CAFE", "#23512f", "#f2d37a", "bold 12px Arial"]);
    return { logo, food, parking, hotel, kebab, cafe, shop, kfc, costa, pizza, adidas, pascucci, rain };
  }
  // Thin slabs over the sampled ground, in every cell of a grid that lies inside the outline.
  function paving(outline, size, colours, rise = 0.042) {
    const xs = outline.map(p => p[0]),
      zs = outline.map(p => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs);
    W3D.skin(outline.map(([x, z]) => [X + x, Z + z]), rise);
    // Drawn in pieces of twelve metres, so that far ones can stay out.
    for (let a = x0; a < x1; a += 12)
      W3D.put(X + a + 6, Z + (z0 + z1) / 2, m => {
        const at = (x, z) => [x - a - 6, groundH(X + x, Z + z) + rise, z - (z0 + z1) / 2];
        for (let i = Math.ceil((a - x0) / size); x0 + i * size < Math.min(a + 12, x1); i++)
          for (let k = 0; z0 + k * size < z1; k++) {
            const x = x0 + i * size,
              z = z0 + k * size;
            if (!inPoly(outline, x + size / 2, z + size / 2)) continue;
            quad(m, at(x, z), at(x, z + size), at(x + size, z + size), at(x + size, z), colours[Math.floor(hash2(i, k) * colours.length)], 24);
          }
      }, () => {}, { y: 0 });
  }
  // A band of floor between two radii round the courtyard, seen from above and below, with its edge.
  function band(m, r0, r1, y, n, top, under, from = 0, to = TAU) {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n,
        p = (r, t, h) => [r * Math.cos(t), h, r * Math.sin(t)];
      quad(m, p(r0, b, y), p(r1, b, y), p(r1, a, y), p(r0, a, y), top, 24);
      quad(m, p(r0, a, y - 0.4), p(r1, a, y - 0.4), p(r1, b, y - 0.4), p(r0, b, y - 0.4), under, 24);
      quad(m, p(r0, a, y - 0.45), p(r0, b, y - 0.45), p(r0, b, y + 0.06), p(r0, a, y + 0.06), "#0f5596", 30);
      quad(m, p(r0, b, y - 0.45), p(r0, a, y - 0.45), p(r0, a, y + 0.06), p(r0, b, y + 0.06), "#0f5596", 30);
    }
  }
  const pillar = (m, near, x, z, h, r = 0.24) => {
    m.cyl(r, r, h, near ? 12 : 6, blue, x, -0.15, z);
    if (near) for (let k = 1; k * 1.6 < h; k++) m.cyl(r + 0.012, r + 0.012, 0.04, 12, "#0a3057", x, k * 1.6, z, { cap: false });
  };
  const top = base + DECK;
  // Straight floor on the first level from a to b, `wide` across, with rails on the sides given as [side, from, to] in metres.
  function walkway(a, b, wide, rails) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ry = Math.atan2(a[1] - b[1], b[0] - a[0]),
      x = X + (a[0] + b[0]) / 2,
      z = Z + (a[1] + b[1]) / 2;
    W3D.plat(x, z, L, wide, ry, top);
    for (const [side, from, to] of rails) {
      const [u, v] = turn((from + to - L) / 2, (side * wide) / 2, ry);
      W3D.block(x + u, z + v, to - from, 0.07, ry, top, top + 1.1, false);
    }
    const body = (m, near) => {
      m.box(L, 0.3, wide, "#526367", 0, -0.31, 0);
      m.box(L, 0.02, wide - 0.1, "#8b8f8c", 0, -0.012, 0, { trim: 3 });
      for (const s of both) m.box(L, 0.36, 0.1, "#3f6f70", 0, -0.33, (s * wide) / 2, { trim: 3 });
      if (near) for (let k = 0.9; k < L; k += 2.2) m.box(0.9, 0.05, 0.3, "#d8e6df", k - L / 2, -0.35, 0, { glow: NIGHT });
      for (const [side, from, to] of rails) rail(m, near, to - from, (from + to - L) / 2, 0, (side * wide) / 2);
    };
    W3D.put(x, z, m => body(m, true), m => body(m, false), { y: top, ry });
  }
  function courtyard() {
    const [cx, cz] = court,
      n = LOW ? 24 : 36,
      floors = [DECK, F2, F3 + 0.1];
    const body = (m, near) => {
      const N = near ? n : 14;
      floors.forEach((y, k) => {
        const r0 = k ? OPEN + 2.1 : OPEN;
        band(m, r0, RING, y, N, k === 1 ? "#b9b0a6" : "#a5705a", "#d6d5d0");
        const R = r0 + 0.12;
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * TAU,
            w = 2 * R * Math.sin(Math.PI / N);
          m.box(w, 0.06, 0.07, silver, R * Math.cos(a), y + 1.05, R * Math.sin(a), { ry: Math.PI / 2 - a });
          for (const s of both) m.pane(w, 0.9, aqua, (R + s * 0.01) * Math.cos(a), y + 0.13, (R + s * 0.01) * Math.sin(a), { ry: (s * Math.PI) / 2 - a, trim: 5 });
        }
        if (near) for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          m.box(0.5, 0.05, 0.5, "#fff0cf", (RING - 1.5) * Math.cos(a), y - 0.45, (RING - 1.5) * Math.sin(a), { glow: NIGHT });
        }
      });
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * (TAU / 8);
        pillar(m, near, (OPEN + 0.35) * Math.cos(a), (OPEN + 0.35) * Math.sin(a), F2 + 1.7);
        const [u, v] = [(OPEN + 2.35) * Math.cos(a), (OPEN + 2.35) * Math.sin(a)];
        m.cyl(0.17, 0.17, F3 + 3.4, near ? 10 : 6, blue, u, -0.15, v);
        if (near) m.beam([u, F3 + 3.2, v], [(RING - 0.1) * Math.cos(a), F3 + 3.5, (RING - 0.1) * Math.sin(a)], 0.09, blue);
      }
      // A ring of glass shades over the top terrace.
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU,
          b = ((i + 0.86) / N) * TAU,
          p = (r, t, y) => [r * Math.cos(t), y, r * Math.sin(t)];
        const q = [p(OPEN + 1.7, b, F3 + 3.35), p(RING - 0.1, b, F3 + 3.7), p(RING - 0.1, a, F3 + 3.7), p(OPEN + 1.7, a, F3 + 3.35)];
        quad(m, ...q, "#9fbdb9", 1);
        quad(m, ...q.map(([x, y, z]) => [x, y - 0.02, z]).reverse(), "#b9cfcb", 1);
      }
    };
    const y = base;
    W3D.put(X + cx, Z + cz, m => body(m, true), m => body(m, false), { y });
    // The floor of the ring carries Emma on the first level.
    for (let i = 0; i < 20; i++) {
      const a = ((i + 0.5) / 20) * TAU,
        r = (OPEN + RING) / 2,
        ry = Math.PI / 2 - a;
      W3D.plat(X + cx + r * Math.cos(a), Z + cz + r * Math.sin(a), 2 * RING * Math.tan(Math.PI / 20), RING - OPEN, ry, top);
      W3D.block(X + cx + (OPEN + 0.12) * Math.cos(a), Z + cz + (OPEN + 0.12) * Math.sin(a), 1.75, 0.07, ry, top, top + 1.1, false);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (TAU / 8);
      for (const r of [OPEN + 0.35, OPEN + 2.35]) W3D.round(X + cx + r * Math.cos(a), Z + cz + r * Math.sin(a), 0.25, 12);
    }
    // Round bench and planter in the middle.
    W3D.round(X + cx, Z + cz, 1.55, 0.95);
    W3D.put(X + cx, Z + cz, (m, near = true) => {
      m.cyl(1.5, 1.5, 0.46, 24, "#c8bfb2", 0, -0.02, 0);
      m.cyl(1.55, 1.55, 0.07, 24, "#8a5f36", 0, 0.42, 0);
      m.cyl(0.95, 0.9, 0.5, 18, "#59544e", 0, 0.45, 0);
      for (let k = 0; k < (LOW ? 8 : 22); k++) m.tuft(0.6 * Math.cos(k * 2.4) * hash2(k, 2), 0.9, 0.6 * Math.sin(k * 2.4) * hash2(k, 2), 0.9 + 0.5 * hash2(k, 7), "#35512c", "#7f9d56");
    });
  }
  function escalators() {
    // Sixteen steps climb westwards along the south side of the well. A landing and a gallery on the north side lead back to the courtyard.
    const ry = Math.atan2(-well.dz, well.dx),
      foot = floorOf(441) + 0.04,
      n = 16,
      rise = (top - foot) / n,
      going = 0.46,
      s0 = 1.9,
      t = -1.25,
      wide = 3.2;
    for (let i = 0; i < n; i++) {
      const [u, v] = inWell(s0 + (i + 0.5) * going, t);
      W3D.tread(X + u, Z + v, wide, going + 0.02, ry + Math.PI / 2, foot + (i + 1) * rise);
    }
    const end = s0 + n * going,
      flight = (m, near) => {
        // Origin at the first step; x runs up the flight.
        const run = n * going;
        for (let i = 0; i < n; i++) {
          m.box(going + 0.01, rise + 0.02, 1.5, "#b3aca3", (i + 0.5) * going, i * rise, 0.82, { trim: 3 });
          if (near) m.box(0.05, 0.02, 1.5, "#6b665f", i * going + 0.03, (i + 1) * rise + 0.02, 0.82);
          m.box(going + 0.01, rise + 0.02, 1, "#54595d", (i + 0.5) * going, i * rise, -0.78, { trim: 3 });
          if (near && !LOW) for (let k = -3; k < 4; k++) m.box(going, 0.012, 0.03, "#8c9296", (i + 0.5) * going, (i + 1) * rise + 0.02, -0.78 + k * 0.13);
        }
        const h = n * rise;
        for (const z of [-1.42, -0.14, 0.02, 1.58]) {
          const hand = z < 0 ? black : silver;
          quad(m, [0, -0.1, z], [run, h - 0.1, z], [run, h + 0.9, z], [0, 0.9, z], z < 0 ? "#5d7376" : aqua, 1);
          quad(m, [run, h - 0.1, z], [0, -0.1, z], [0, 0.9, z], [run, h + 0.9, z], z < 0 ? "#5d7376" : aqua, 1);
          m.beam([-0.3, 0.92, z], [0.1, 0.96, z], 0.05, hand);
          m.beam([0.1, 0.96, z], [run, h + 0.96, z], 0.05, hand);
        }
        // Underside
        quad(m, [0, -0.35, 1.58], [run, h - 0.35, 1.58], [run, h - 0.35, -1.42], [0, -0.35, -1.42], "#8b8f8f", 24);
      };
    const [x, z] = inWell(s0, t);
    W3D.put(X + x, Z + z, m => flight(m, true), m => flight(m, false), { y: foot, ry });
    walkway(inWell(end, 0), inWell(well.length, 0), well.half * 2, []);
    // Open edge of the landing beside the flight is the flight itself; the gallery runs along the north wall.
    walkway(inWell(end + 0.2, 2.05), inWell(-1.6, 2.05), 1.7, [[-1, 0, end + 0.6]]);
    // Portal of blue steel over the mouth of the well, higher than the terraces, with shades of glass.
    const posts = [[-0.5, 3.1], [-0.5, -3.1], [3, 3.1], [3, -3.1]].map(([s, t]) => inWell(s, t)),
      H = MALL + 4.2,
      [px, pz] = inWell(1.25, 0);
    const frame = (m, near) => {
      for (const s of both)
        for (const e of both) {
          m.box(0.42, H, 0.42, blue, s * 1.75, -0.2, e * 3.1, { trim: 3.75 });
          if (near) for (let k = 1; k < 9; k++) m.box(0.45, 0.05, 0.45, "#0a3057", s * 1.75, k * 2.4, e * 3.1);
        }
      for (const y of [H - 0.55, H - 4.2]) {
        for (const s of both) m.box(0.4, 0.45, 6.6, blue, s * 1.75, y, 0, { trim: 3.75 });
        for (const e of both) m.box(3.8, 0.45, 0.4, blue, 0, y, e * 3.1, { trim: 3.75 });
      }
      for (let k = 0; k < 5; k++) m.box(4.9, 0.05, 1.15, "#9fbdb9", -0.4, H - 3.5 + k * 0.12, -2.5 + k * 1.25, { glow: 1 });
      if (near) for (const e of both) m.beam([1.75, H - 0.3, e * 3.05], [-1.75, H - 3.8, e * 3.05], 0.06, blue);
    };
    W3D.put(X + px, Z + pz, m => frame(m, true), m => frame(m, false), { y: base, ry });
    for (const [a, b] of posts) W3D.round(X + a, Z + b, 0.27, 12);
  }
  // Gallery in front of the restaurant, bridge, walkway along the north wing.
  function gallery(labels) {
    // Frame of the front: s metres north of its middle, t metres out from it.
    const at = (s, t) => [482.95 + 0.097 * s + 0.995 * t, 488.9 - 0.995 * s + 0.097 * t];
    // From its south end to the blue shop. The bridge leaves at 13.5 m, the walkway at 15.7 m.
    walkway(at(-5.6, 2.72), at(17, 2.72), 5.2, [[1, 0, 17.4], [1, 20.8, 22.6], [-1, 12.7, 19.7]]);
    {
      const [x, z] = at(-5.6, 2.72);
      W3D.block(X + x, Z + z, 0.07, 5.2, 1.474 + Math.PI / 2, top, top + 1.1, false);
      W3D.put(X + x, Z + z, m => rail(m, true, 5.2, 0, 0, 0), null, { y: top, ry: 1.474 + Math.PI });
    }
    // Walkway along the shops of the north wing to the terrace round the courtyard, and across the street to the south wing.
    const N = [[487.4, 473.1], [478, 472.35], [469.7, 471.25], [461.6, 468.7]];
    for (let i = 0; i < 3; i++) {
      const L = Math.hypot(N[i + 1][0] - N[i][0], N[i + 1][1] - N[i][1]);
      walkway(N[i], N[i + 1], 2.7, [[-1, i ? 0 : 2.8, i === 1 ? L - 3.2 : i === 2 ? L - 1.6 : L]]);
    }
    walkway([470.6, 471.6], [468.8, 480.4], 2.6, [[1, 1.4, 8.6], [-1, 1.4, 8.6]]);
    // Bridge to the steps of Santa Rita.
    const slope = -0.28,
      deck = top,
      A = [489.2, 475.4],
      B = [506.76, 480.47];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    walkway(A, B, 2.76, [[-1, 0.7, L], [1, 0.2, L]]);
    // Boards on the rails: the car park towards the road, the restaurant on the gallery.
    W3D.put(X + 500.93, Z + 478.78, m => {
      m.sign(labels.parking, 8.17, 0.89, 0.62, 0.13, 1.5);
      m.box(8.3, 0.95, 0.05, "#123947", 0.62, 0.1, 1.45);
    }, null, { y: deck, ry: slope });
    const [bx, bz] = at(-0.6, 5.42);
    W3D.put(X + bx, Z + bz, m => {
      m.box(9.6, 0.86, 0.05, "#8f3333", 0, 0.12, 0);
      m.sign(labels.food, 3.56, 0.62, -2.4, 0.24, 0.04);
      m.sign(labels.pizza, 1.6, 0.62, 2.2, 0.24, 0.04);
      if (LOW) return;
      for (let i = 0; i < 40; i++) {
        const x = i * 0.27 - 5.3,
          h = 0.2 + 0.5 * hash2(i, 51);
        m.box(0.009, h, 0.011, "#b4c3b6", x, -0.02 - h, 0.02);
        for (let k = 0; k < 3; k++) m.box(0.023, 0.036, 0.024, "#ffe8c5", x, -0.02 - (h * (k + 1)) / 3, 0.03, { glow: NIGHT });
      }
    }, null, { y: deck, ry: 1.474 });
    // The eastern end steps down to the foot of Santa Rita.
    const rise = (deck - groundH(40514.4, 19482.6)) / 24;
    for (let i = 0; i < 24; i++) {
      const t = 0.164 + 0.33 * i,
        x = 40506.76 + Math.cos(slope) * t,
        z = 19480.47 - Math.sin(slope) * t;
      W3D.plat(x, z, 0.34, 2.78, slope, deck - i * rise);
      for (const s of both) {
        const [u, v] = turn(0, 1.32 * s, slope),
          y = deck - i * rise;
        W3D.block(x + u, z + v, 0.334, 0.109, slope, y, y + 1.03, false);
      }
    }
    W3D.put(40506.76, 19480.47, m => {
      for (let i = 0; i < 24; i++) {
        const x = 0.164 + 0.33 * i,
          y = -rise * i;
        m.box(0.334, 0.33, 2.78, "#c2b6ae", x, y - 0.33, 0);
        for (const s of both) {
          m.box(0.334, 0.78, 0.13, "#b99282", x, y - 0.33, 1.32 * s);
          if (i % 3 === 0) m.box(0.041, 0.56, 0.041, silver, x, y + 0.47, s * 1.32);
        }
      }
      for (const s of both) {
        m.beam([0, 1.07, s * 1.32], [7.92, 1.07 - 24 * rise, s * 1.32], 0.055, silver);
        m.beam([0, 0.54, s * 1.32], [7.92, 0.54 - 24 * rise, s * 1.32], 0.081, "#b49686");
      }
    }, null, { y: deck, ry: slope });
    // Posts below the gallery, tables and benches of plain wood on it.
    for (const [s, t] of [[-4.9, 0.6], [0.4, 0.6], [5.6, 0.6], [16.3, 0.7]]) {
      const [x, z] = at(s, t);
      W3D.round(X + x, Z + z, 0.2, DECK - 0.4);
      W3D.put(X + x, Z + z, m => m.cyl(0.18, 0.18, DECK - 0.2, 10, "#8f9496", 0, -0.1, 0));
    }
    for (const s of [-3.6, -0.4, 2.8, 8.4]) {
      const [x, z] = at(s, 4.15);
      W3D.block(X + x, Z + z, 1.7, 1.5, 1.474, top, top + 0.76, false);
      W3D.seats(X + x, Z + z, top + 0.46, 1.474, [[-0.4, 0.62, Math.PI], [0.4, -0.62, 0]]);
      W3D.put(X + x, Z + z, m => {
        m.box(1.7, 0.06, 0.74, "#c99a5f", 0, 0.7, 0);
        for (const e of both) {
          m.box(1.7, 0.05, 0.28, "#b98450", 0, 0.42, e * 0.62);
          m.beam([e * 0.62, 0, 0.66], [e * 0.62, 0.7, 0.2], 0.045, "#a8743f");
          m.beam([e * 0.62, 0, -0.66], [e * 0.62, 0.7, -0.2], 0.045, "#a8743f");
        }
      }, null, { y: top, ry: 1.474 });
    }
    return at;
  }
  // Blue enamel standards with spotlights, banners and the big sign beside the café.
  function standards(at, labels) {
    const list = [[-5.2, 6, 1], [-0.7, 6, 2], [3.6, 6, 0], [8, 6, 3], [15.6, 6.3, 0]].map(([s, t, k]) => [...at(s, t), 8.54, k]);
    list.push([479.4, 476.9, 7.6, 4], [474, 476.2, 8.2, 0], [468, 475, 7.6, 5], [463.6, 473.9, 8.2, 0], [506.69, 478.92, 10.81, 4], [506.12, 482.06, 10.81, 5]);
    for (const [i, [x, z, h, banner]] of list.entries()) {
      W3D.round(X + x, Z + z, 0.25, h);
      const body = (m, near) => {
        pillar(m, near, 0, 0, h, 0.23);
        m.cyl(0.14, 0.13, 0.5, 9, "#d5d1c6", 0, h - 0.16, 0);
        for (const s of both) {
          m.beam([0, h + 0.2, 0], [s * 0.42, h + 0.32, 0], 0.03, silver);
          m.box(0.24, 0.24, 0.36, "#9aa0a2", s * 0.5, h + 0.2, 0.05);
          m.box(0.18, 0.18, 0.03, "#fff0cf", s * 0.5, h + 0.23, 0.24, { glow: NIGHT });
        }
        if (!banner) return;
        const col = ["", "#eceae4", "#2a2d31", "#b9a24a", "#245e79", "#b63838"][banner],
          y = Math.min(h, 7.6) - 3.6;
        for (const k of [y, y + 3.5]) m.beam([0, k, 0], [1.3, k, 0], 0.035, silver);
        m.box(0.86, 3.44, 0.024, col, 0.78, y + 0.03, 0);
        for (let j = 0; j < 5; j++) m.box(0.42 + 0.055 * j, 0.061, 0.041, banner === 1 ? "#8b2f36" : white, 0.78, y + 1.9 - j * 0.14, 0);
        m.box(0.8, 0.34, 0.036, white, 0.78, y + 0.22, 0);
        m.sign(labels.logo, 0.78, 0.32, 0.78, y + 0.23, 0.024, { both: true });
      };
      W3D.put(X + x, Z + z, m => body(m, true), m => body(m, false), { ry: i < 5 ? 1.474 : i < 9 ? 1.47 : 1.33 });
    }
    // Two tall standards carry the board of the hotel at the corner.
    const [a, b] = [[489.2, 502.6], [487.4, 504.8]],
      ry = Math.atan2(b[1] - a[1], a[0] - b[0]),
      y = groundH(X + 488.3, Z + 503.7);
    for (const [x, z] of [a, b]) W3D.round(X + x, Z + z, 0.28, 12);
    W3D.put(X + 488.3, Z + 503.7, m => {
      for (const s of both) pillar(m, true, s * 1.42, 0, 12.4, 0.26);
      m.box(2.3, 3.6, 0.2, "#164a78", 0, 5.4, 0, { trim: 3 });
      for (const k of [5.1, 9.1]) m.beam([-1.4, k, 0], [1.4, k, 0], 0.12, silver);
      for (const s of both) {
        m.cyl(0.6, 0.6, 0.02, 20, "#e8ebeb", 0, 0, 0, { cap: false });
        m.box(2, 0.62, 0.04, "#e9eded", 0, 5.9, s * 0.11);
      }
      m.sign(labels.logo, 1.9, 0.5, 0, 5.95, 0.14, { both: false });
      m.sign(labels.logo, 1.9, 0.5, 0, 5.95, -0.14, { ry: Math.PI });
      for (const s of both) for (let i = 0; i < 18; i++) {
        const p = t => [0.62 * Math.cos((t / 18) * TAU), 7.9 + 0.62 * Math.sin((t / 18) * TAU), s * 0.12];
        m.beam(p(i), p(i + 1), 0.05, "#e8ebeb");
      }
      m.box(1.7, 0.75, 0.2, "#e5b02a", 0, 10, 0);
      m.box(1.5, 0.12, 0.23, "#7f2b23", 0, 10.3, 0);
    }, null, { y, ry });
  }
  function signs(at, labels) {
    const [fx, fz] = at(0, 0);
    // Letters, restaurant boards and the round b at the top corner.
    W3D.put(X + fx, Z + fz, m => {
      m.sign(labels.logo, 11.94, 2.97, 0, 13.35, 0.09);
      m.box(1.35, 1.1, 0.1, "#253136", -5.6, 8.02, 0.06);
      for (const dx of both)
        for (let i = 0; i < 8; i++) {
          const p = a => [-5.6 + dx * 0.22 + 0.22 * Math.cos(a), 8.16 + 0.78 * Math.sin(a), 0.14];
          m.beam(p((i * Math.PI) / 8), p(((i + 1) * Math.PI) / 8), 0.042, "#ffc423", { glow: ALWAYS });
        }
      m.sign(labels.cafe, 2.2, 0.78, -3.1, 8.17, 0.05);
      m.sign(labels.food, 5.7, 1, 2.9, 8.07, 0.05);
      m.sign(labels.kfc, 2.3, 0.95, 4.6, 11.8, -0.3);
      const col = "#20618a";
      for (const [x, y, r] of [[5.3, 36.9, 1.05], [5.36, 36.62, 0.36]])
        for (let i = 0; i < 20; i++) {
          const p = a => [x + r * Math.cos(a), y + r * Math.sin(a), 0.07];
          m.beam(p((i * TAU) / 20), p(((i + 1) * TAU) / 20), 0.07, col, { glow: NIGHT });
        }
      m.box(0.13, 1.35, 0.1, col, 5, 36.3, 0.07, { glow: NIGHT });
      for (const x of [-4.6, -1.5, 1.7, 4.9]) m.halo(x, 7.4, 0.8, 1.7, "#eec391", 0.45);
      m.halo(0, 14.8, 0.7, 7, "#9fdcf0", 0.35);
    }, null, { y: base, ry: 1.474 });
    // Shop names in the street and on the blue corner.
    const put = (x, z, ry, S, w, h, y) => W3D.put(X + x, Z + z, m => {
      m.box(w + 0.14, h + 0.12, 0.08, black, 0, -0.06, -0.05);
      m.sign(S, w, h, 0, 0, 0.01);
    }, null, { y: base + y, ry });
    put(490.8, 471.97, 0, labels.shop, 5.2, 0.95, 9.6);
    put(488.7, 471.97, 0, labels.costa, 1.7, 0.62, 3.3);
    put(495.4, 467.2, 1.44, labels.rain, 5.6, 1.05, 9.6);
    put(496.24, 457.4, 1.55, labels.costa, 2.2, 0.8, 3.12);
    put(474, 470.55, -0.135, labels.adidas, 1.9, 0.72, 3.15);
    put(481.6, 481.95, Math.PI - 0.105, labels.cafe, 1.9, 0.72, 8.2);
    const [ax, az, bx, bz] = [488.35, 497.2, 488.15, 499.9];
    put(ax + 0.42, az, 1.4, labels.pascucci, 2.5, 0.6, 3.08);
    put(bx + 0.4, bz, 1.9, labels.pascucci, 2.3, 0.6, 3.08);
  }
  function furniture() {
    // Clipped plants and steel posts along the kerb.
    for (const [i, z] of [19474, 19481.7, 19484.22, 19487.07, 19490.18].entries()) {
      const x = 40495.9 - (z - 19474) * 0.196;
      W3D.block(x, z, 0.93, 0.93, 0.16, groundH(x, z) - 0.12, groundH(x, z) + 1.42);
      W3D.put(x, z, m => {
        m.box(0.93, 0.89, 0.93, "#252831", 0, -0.16, 0);
        for (let j = 0; j < 8; j++) {
          const a = j * 2.4;
          m.blob(0.32, 0.32, 0.28, j % 2 ? "#213618" : "#3b4d2a", 0.23 * Math.cos(a), 0.92 + 0.11 * hash2(j, i), 0.24 * Math.sin(a), { rough: 0.23, glow: 6 });
        }
        for (let j = 0; j < (LOW ? 7 : 25); j++) {
          const a = 2.4 * j,
            d = 0.39 + 0.06 * hash2(j, 28);
          m.tuft(d * Math.cos(a), 0.79 + 0.43 * hash2(i + 1, j), d * Math.sin(a), 0.23, "#263c19", "#729c4f");
        }
      });
    }
    for (let j = 0; j < 7; j++) {
      const x = 40494.82 + j * 0.423,
        z = 19491.8 - j * 1.964;
      W3D.put(x, z, m => {
        m.cyl(0.056, 0.054, 0.91, 9, "#969b9e", 0, -0.06);
        m.cyl(0.059, 0.059, 0.113, 9, "#b12a32", 0, 0.694);
        m.cyl(0.061, 0.059, 0.06, 9, "#e0e0d8", 0, 0.805);
      });
    }
    // Café tables: round the glass café and in front of the coffee shop on the corner.
    for (const [x, z, ry] of [[490.5, 495, 0.2], [491.1, 497.8, -0.1], [490.4, 500.3, 0.4], [489.9, 492.4, 0.1], [492.6, 474.2, 0], [492.7, 486.6, 0.1]]) {
      W3D.block(X + x, Z + z, 1.96, 0.91, ry, groundH(X + x, Z + z) - 0.16, groundH(X + x, Z + z) + 0.94);
      W3D.seats(X + x, Z + z, groundH(X + x, Z + z) + 0.49, ry, [[-0.73, 0, Math.PI / 2], [0.73, 0, -Math.PI / 2]]);
      W3D.put(X + x, Z + z, m => {
        m.cyl(0.058, 0.054, 0.76, 6, black, 0, -0.05, 0);
        m.box(0.91, 0.062, 0.81, "#b78858", 0, 0.71, 0);
        m.cyl(0.27, 0.26, 0.043, 10, black, 0, 0.021, 0);
        m.cyl(0.068, 0.079, 0.102, 8, cream, -0.2, 0.772, 0.121);
        m.cyl(0.057, 0.057, 0.01, 8, "#693f27", -0.2, 0.874, 0.121);
        m.box(0.136, 0.16, 0.043, "#675447", 0.137, 0.772, -0.2);
        for (const s of both) {
          const dx = s * 0.73;
          m.box(0.42, 0.071, 0.425, "#868458", dx, 0.424, 0);
          m.box(0.041, 0.41, 0.39, "#a29880", dx + s * 0.188, 0.536, 0);
          for (let k = 0; k < 8; k++) {
            const arc = j => [dx + s * 0.19, 0.815 + 0.201 * Math.sin((j * Math.PI) / 8), 0.207 * Math.cos((j * Math.PI) / 8)];
            m.beam(arc(k), arc(k + 1), 0.022, silver);
          }
          for (const side of both) for (const k of both) m.cyl(0.021, 0.02, side === s ? 1 : 0.57, 5, silver, dx + side * 0.18, -0.077, k * 0.2);
        }
      }, null, { ry });
    }
    // Glass shades over the shop doors on both sides of the street, benches between the standards.
    const shades = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
      const body = (m, near) => {
        for (let k = 0; k < Math.floor(L / 2.3); k++) {
          const x = (k + 0.5) * 2.3 - L / 2;
          m.box(2, 0.05, 1.1, "#a9c4bf", x, 3.55, 0.6, { glow: 1 });
          if (near) for (const s of both) m.beam([x + s * 0.8, 3.9, 0.05], [x + s * 0.8, 3.56, 1.05], 0.02, silver);
        }
      };
      W3D.put(X + (a[0] + b[0]) / 2, Z + (a[1] + b[1]) / 2, m => body(m, true), m => body(m, false), { y: base, ry });
    };
    shades([483.4, 482.1], [450.5, 478.6]);
    for (const [x, z] of [[476.6, 476.6], [471, 475.7], [465.8, 474.6]]) {
      const ry = -0.15,
        y = groundH(X + x, Z + z);
      W3D.block(X + x, Z + z, 1.9, 0.55, ry, y - 0.2, y + 0.46, false);
      W3D.seats(X + x, Z + z, y + 0.48, ry, [[-0.5, 0.05, 0], [0.5, -0.05, Math.PI]]);
      W3D.put(X + x, Z + z, m => {
        m.box(1.9, 0.07, 0.55, "#a8743f", 0, 0.4, 0);
        for (const s of both) m.box(0.1, 0.42, 0.5, "#54595d", s * 0.75, 0, 0);
      }, null, { ry });
    }
  }
  function build() {
    const labels = lettering();
    paving(forecourt, LOW ? 1.5 : 0.98, ["#aeb0a8", "#a6a9a2", "#b7b7ae", "#9fa39d"]);
    paving(street, LOW ? 1.5 : 1.06, ["#b7b0a6", "#aea79d", "#c0b9ae", "#a49d94"]);
    courtyard();
    escalators();
    const at = gallery(labels);
    standards(at, labels);
    signs(at, labels);
    furniture();
    interContinental(labels);
  }
  function populate(stand) {
    for (const [x, z, ry, text, floor] of [
      [40473.4, 19478.6, 2.9, "The escalators at the back go up to the gallery. From there you can walk over the road."],
      [40459.2, 19474.6, -1.9, "Meet me at the round courtyard, I said. Everybody finds it."],
      [40492.4, 19479, -1.2, "Coffee first, shops second."],
    ])
      stand(x, z, ry, [text], { s: 0.94 + 0.12 * hash2(x, z) });
  }

  // Thin stone courses drape over the sampled slope. Every adjacent
  // pair of mats shares its end vertices, including at the kerb.
  function courses(x,z,ry,rows,width) {
    W3D.put(x,z,m=>{
      function corner(i,j) {
        const u=i*.87,v=j*.76,[dx,dz]=turn(u,v,ry);
        return [u,groundH(x+dx,z+dz)+.042,v];
      }
      m.room(rows*width*4,rows*width*6);
      for(let i=0;i<rows;i++)for(let j=0;j<width;j++) {
        const n=m.n,tone=hash2(i,j),col=rgbOf(tone<.35?"#bbb6ae":tone<.75?"#b5b1aa":"#c5c2bd");
        for(const [a,b] of [[0,0],[0,1],[1,0],[1,1]]) m.v(...corner(i+a,j+b),...col,24);
        m.t(n,n+1,n+2);m.t(n+1,n+3,n+2);
      }
    },null,{y:0,ry});
  }
  // Earlier InterContinental street elevation on Triq Santu Wistin. The
  // raised forecourt sits above the retail floor, in front of the rooms.
  function interContinental(labels) {
    const x=40487.5,z=19537.5,ry=Math.PI+Math.atan2(41,37),y=13.68;
    const peach="#df9468",glass="#174958",steel="#bbc8d1";
    W3D.put(x,z,m=>{
      m.box(53.2,26.54,1.44,peach,0,-.18,1.13);
      m.box(52,7.68,.34,black,0,3.73,2.05);
      for(let i=-8;i<=8;i++){
        const u=i*3.02;
        for(const h of [3.95,7.53])m.pane(2.92,3.44,glass,u,h,2.27,{trim:5});
        m.box(.11,7.12,.14,"#21343a",u-1.46,3.98,2.32);
      }
      for(const h of [3.89,7.41,11.01])m.box(51.98,.126,.18,black,0,h,2.35);
      // A shallow convex centre section turns back into the end walls.
      for(let i=0;i<4;i++){
        const h=11.56+3.17*i;
        for(let j=-7;j<=7;j++) {
          const u=j*3.01;
          m.box(1.97,2.76,.11,"#454444",u,h+.14,1.91);
          m.pane(1.83,2.56,glass,u,h+.22,1.98,{trim:5});
          m.box(.071,2.61,.061,black,u,h+.18,2.02);
        }
        for(let j=-3;j<=3;j++) {
          const u=j*6.45,d=3.78-.084*j*j,angle=.026*j;
          m.box(6.55,.21,d-1.38,alloy,u,h,(d+1.38)*.5,{ry:angle});
          for(let k=0;k<7;k++)
            m.box(6.55,k===6?.071:.031,.049,k===6?white:steel,u,h+.35+k*.157,d-.11,{ry:angle});
          for(const t of [-3.15,0])m.box(.067,1.09,.056,steel,u+t,h+.19,d-.11-angle*t);
        }
      }
      m.box(52.94,.47,2.63,white,0,25.98,1.67);
      for(let j=-9;j<=9;j++)m.beam([j*2.71,24.29,1.89],[j*2.71,26,2.91],.044,black);
      for(const side of [-1,1]) {
        const u=side*24.42;
        m.box(3.41,13.95,.28,white,u,11.54,1.96);
        for(let i=0;i<4;i++){
          const h=11.91+i*3.18;
          m.pane(2.99,2.93,"#35475d",u,h,2.12,{trim:5});
          m.box(3.27,.165,1.31,alloy,u,h,2.6);
          m.box(3.2,.058,.051,steel,u,h+1.23,3.21);
          for(let j=-7;j<=7;j++) m.box(.03,1.14,.033,black,u+j*.202,h+.1,3.21);
        }
      }
      // Glazed reception doors and the suspended drop-off canopy.
      m.box(6.8,4.34,1.11,"#122730",-10.9,3.91,2.82);
      m.sign(labels.hotel,6.23,1.05,-10.9,7.02,3.39);
      for(const u of [-13.21,-12.14,-11.07,-10,-8.93]){
        m.pane(1.04,3,"#294750",u,3.94,3.38,{trim:5});
        m.box(.061,2.99,.072,steel,u-.52,3.96,3.46);
      }
      m.box(37.23,.22,6.51,"#8a948d",2.32,9.22,5.57);
      m.box(37.46,.22,.17,white,2.32,9.22,8.88);
      for(let j=0;j<10;j++){
        const u=-11.05+j*3.57;
        m.box(.14,.31,6.71,steel,u,9.16,5.64);
        m.beam([u,10.91,2.26],[u,9.39,7.78],.034,silver);
        m.beam([u,3.86,8.06],[u,10.37,10.01],.113,steel);
        m.beam([u,9.27,8.83],[u,10.37,10.01],.048,steel);
        m.beam([u+1.28,4.31,8.37],[u,10.17,9.92],.025,steel);
        m.box(.28,4.89,.56,white,u,-.37,8.06);
        m.box(1.32,.057,.29,"#ecdca8",u,9.13,4.81,{glow:NIGHT});
      }
      m.box(52.96,.21,6.52,"#d0c3af",0,3.74,5.15);
      m.box(52.81,5.27,5.81,"#414949",0,-1.51,5.19);
      for(let j=0;j<12;j++){
        const u=(j-5.5)*4.33;
        m.box(4.25,1.16,.31,j===2?"#b33424":j<3?"#afb5b9":peach,u,2.63,8.22);
        m.pane(4.13,3.42,"#2f4652",u,-.8,8.13,{trim:5});
        m.box(.08,3.52,.11,black,u,-.8,8.21);
        if(j%3===2) {
          // Window display and recessed advertising panel.
          m.box(1.39,2.31,.08,j===2?"#cf2c27":"#36414c",u+.96,.16,8.25);
          m.box(1.03,.81,.052,"#d2c6b3",u+.96,.98,8.31);
          for(let k=0;k<3;k++)m.box(.94-k*.11,.061,.052,white,u+.96,.52+k*.118,8.31);
        }
        m.box(.21,5.16,.15,white,u-2.15,-1.42,8.13);
        if(j>=3) {
          const col=["#486494","#a0305d","#487775","#c29039"][j%4];
          m.box(2.58,.54,.09,col,u,2.86,8.43,{glow:NIGHT});
          for(let k=-4;k<=4;k++)m.box(.14,.18+.12*hash2(k,j),.05,white,u+k*.212,2.97,8.49);
        }
        if(j%3!==0) {
          m.box(2.7,.56,1.03,"#5b5d5a",u,3.92,7.64);
          for(let k=-2;k<=2;k++)
            m.blob(.42,.48,.47,k%2?"#365128":"#647435",u+k*.472,4.5,7.64,{rough:.23,glow:6});
        }
      }
      m.box(50.2,.089,.1,white,.63,4.76,8.29);
      // Limit the palms to the open ends of the drive, clear of the stays.
      for(const u of [-20.7,23.1]) m.box(2.35,.61,1.72,"#555750",u,3.95,7.15,{trim:1});
    },null,{y,ry});
    for(const u of [-20.7,23.1]) {
      const [a,b]=turn(u,7.16,ry);
      maltaCanopy.plant("date",x+a,z+b,3.8,{y:y+4.49});
    }
    const [dx,dz]=turn(0,5.01,ry);
    W3D.block(x+dx,z+dz,52.8,6.6,ry,y-1.52,y+3.95);
    W3D.plat(x+dx,z+dz,52.8,6.6,ry,y+3.95);
    // Cars waiting at reception sit on the upper slab. Skip axle fitting to the ground below. Their collision
    // volumes must never reach down into the retail arcade.
    for(const [u,seed,tint] of [[-18,11,"#eeeae2"],[-5,7,"#b6bdc6"],[8.2,11,"#344d61"]]){
      const [a,b]=turn(u,5.61,ry),car={...maltaCars.spec(seed),paint:tint};
      W3D.put(x+a,z+b,m=>maltaCars.draw(m,car,false,true),m=>maltaCars.draw(m,car,true,true),{y:y+3.95,ry});
      W3D.block(x+a,z+b,car.length,1.68,ry,y+3.95,y+5.45);
    }
    const [px,pz]=turn(-26.53,8.2,ry);
    courses(x+px,z+pz,ry,61,3);
    // Two palms on the pavement in front of the glass, clear of the wall.
    for(const [u,v,h] of [[40469.6,19531.2,3.9],[40461.7,19542.6,4.3]]) {
      maltaCanopy.plant("date",u,v,h);
      W3D.round(u,v,.39,4.18);
    }
    // Street kiosk opposite the raised drive. Keep the pavement clear
    // in front of the counter and the rounded hotel return behind it.
    W3D.put(40477.22,19518.29,m=>{
      m.cyl(1.92,1.92,1.02,18,"#242632",0,-.1,0);
      m.cyl(2.14,2.11,.24,18,black,0,2.61,0);
      m.cyl(2.31,2.19,.13,18,white,0,2.84,0);
      m.cyl(1.99,1.94,.09,18,"#b4afa5",0,.86,0);
      for(let i=-8;i<9;i++){
        const a=i*.17,[u,v]=turn(0,2.163,a);
        m.box(.13,.09,.054,"#89bc62",u,2.68,v,{ry:a,glow:NIGHT});
      }
      m.box(1.66,1.65,.51,"#494f54",0,.94,-.31);
      for(let i=-2;i<3;i++) m.cyl(.073,.072,.23,6,"#e4dad1",i*.3,.95,1.03);
      for(let i=0;i<6;i++){
        const dx=1.79*Math.cos(i*TAU/6),dz=1.79*Math.sin(i*TAU/6);
        m.cyl(.081,.071,1.77,7,silver,dx,.89,dz);
      }
      m.box(1.53,1.44,.09,white,0,2.96,1.51);
      m.sign(labels.kebab,1.38,.71,0,3.32,1.57);
      for(const s of [-1,1]){
        m.cyl(.17,.17,6.41,10,"#125285",3.04+s*.74,-.14,1.49);
      }
      m.box(1.26,3.39,.18,"#21587c",3.04,1.91,1.49);
      m.box(1.27,.44,.094,white,3.04,2.59,1.55);
      m.sign(labels.logo,1.22,.39,3.04,2.61,1.61);
    },null,{ry:1.87});
    W3D.round(40477.22,19518.29,1.91,3);
  }
  // From the courtyard to the foot of Santa Rita. The survey from the air took canopies and masts here for trees.
  const open = [[434, 456], [462, 456], [488, 468], [516, 468], [521, 488], [508, 504], [494, 514], [480, 508], [480, 486], [434, 478]];
  const treeless = (x, z) => inPoly(open, x - X, z - Z);
  // Its paved ground, painted after the footpaths, which the map has as earth, and before the roads.
  function underlay(g) {
    g.fillStyle = "#ff0080";
    g.beginPath();
    for (const [x, z] of open) g.lineTo(X + x, Z + z);
    g.closePath();
    g.fill();
  }
  return { include, level, inStreet, road, lots, draw, build, populate, treeless, paving: underlay };
})();
