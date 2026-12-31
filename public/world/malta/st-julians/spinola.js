// Spinola Bay: the fishing quay, the boatyard under the terrace, the vaulted
// boathouses and the houses round the water. Plan coordinates are metres from
// (40700,20000) and come from OpenStreetMap (December 2026). Heights, colours
// and façades come from open photographs, listed in docs/ST-JULIANS-BAYS.md.
"use strict";
const spinola = (() => {
  const X = 40700,
    Z = 20000,
    both = [-1, 1];
  const Q = 0.95,
    T = 2.05,
    CUBA = 4.95; // quay, restaurant terrace, café terrace
  const lime = "#d9bf8f",
    ochre = "#cfae76",
    pale = "#e9dcc0",
    iron = "#23272a",
    brick = "#b9a69b",
    concrete = "#c3b8a4",
    white = "#efebe2",
    glass = "#2c3b44",
    dark = "#15191c";

  // ---------- plan ----------
  // Edges that drop to the water, from the west side round to the boathouses.
  const shoreE = [[-13, 91.6], [-14, 89], [-21, 83], [-25, 77], [-25.3, 69.2]],
    loveWall = [[-31, 71], [-31, 76], [-33, 80.6], [-15.2, 93]];
  // Foot of the railing along the south side. The sea reaches this wall.
  const south = [[-15.2, 93], [-1, 92], [11, 86.6], [25, 81], [47, 81], [71, 94], [113, 122], [155, 159]],
    southSea = [...south, [155, 132], [113, 96], [71, 70], [25, 70], [0, 80], [-13, 91.6]];
  const shoreA = [[-25.3, 69.2], [-21.9, 60.6], [-18.7, 53.5], [-4.5, 40.3], [-1.2, 41.6], [5.3, 35.6], [0.1, 26.9]];
  const shoreB = [[4, 24.8], [7.8, 29.4], [10.7, 19]],
    shoreC = [
      [17.4, 19.9], [15.1, 26.8], [37.2, 25.3], [37.7, 16.4], [49.7, 15.6], [80.8, 16.5], [84.6, 17.3], [86.4, 19.8],
      [87.8, 23.3], [90, 22.8], [92.6, 14.6],
    ];
  const shoreD = [
    [100.6, 16.6], [97.6, 28.6], [99, 28.9], [101.4, 24.8], [106.2, 22.1], [112.2, 21.2], [120, 22.8], [128.5, 26.5],
    [136.2, 31.5], [139.4, 35.5], [143.4, 40.9], [150.5, 46.8], [156.4, 47.5], [196.7, 62.2],
  ];
  // Slipways: head left, head right, foot right, foot left.
  const slips = [
    [[-3.6, 20.6], [0.6, 18.2], [7.2, 30.3], [3.2, 33]], [[13.2, 6.9 + 3], [20.2, 11.4], [15.6, 25.2], [8.8, 25.6]],
    [[93.7, 11.2], [101.4, 12.4], [99, 27], [89.6, 25.4]],
  ];
  // Slip 2 leaves the yard between the arcade and the boats of San Giuliano.
  slips[1] = [[12.6, 12.8], [19.2, 13.8], [16.2, 23.4], [9.9, 22]];
  const wallWest = [[-31, 71], [-17, 32]],
    wallTop = [[-17, 32], [-12.5, 28.6]],
    wallEast = [[-12.5, 28.6], [-6.5, 4.7]];
  const yard = [
    [-29, 71], [-25.3, 69.2], [-21.9, 60.6], [-18.7, 53.5], [-4.5, 40.3], [-1.2, 41.6], [5.3, 35.6], [0.1, 26.9], [-3.6, 20.6],
    [0.6, 18.2], [4, 24.8], [7.8, 29.4], [10.7, 19], [12.6, 12.8], [19.2, 13.8], [17.4, 19.9], [15.1, 26.8], [37.2, 25.3],
    [37.7, 16.4], [38.4, 16.3], [38.4, 9.8], [18.2, 8.6], [17.6, 6.2], [11.5, 8], [-6.5, 4.7], [-12.5, 28.6], [-17, 32],
    [-31, 71],
  ];
  const love = [
    [-29, 71], [-25.3, 69.2], [-25, 77], [-21, 83], [-14, 89], [-13, 91.6], [-15.2, 93], [-33, 80.6], [-31, 76], [-31, 71],
  ];
  const north = [
    [38.4, 16.3], [49.7, 15.6], [80.8, 16.5], [84.6, 17.3], [86.4, 19.8], [87.8, 23.3], [90, 22.8], [92.6, 14.6], [93.7, 11.2],
    [101.4, 12.4], [100.6, 16.6], [97.6, 28.6], [99, 28.9], [101.4, 24.8], [106.2, 22.1], [112.2, 21.2], [120, 22.8],
    [122.5, 23.9], [125, 9], [121.3, 10.9], [88, 7.6], [88, 10.6], [72, 10], [38.4, 9.8],
  ];
  const east = [
    [122.5, 23.9], [128.5, 26.5], [136.2, 31.5], [139.4, 35.5], [143.4, 40.9], [150.5, 46.8], [156.4, 47.5], [196.7, 62.2],
    [197.8, 59.4], [155.8, 33], [137, 17], [125, 9],
  ];
  const terrace = [[18.2, 8.6], [38.4, 9.8], [72, 10], [88, 10.6], [88, 5], [57, 2], [46, -2], [36, -2.4], [17.8, 0.6]];
  const terraceLow = [[17.8, 0.6], [18.2, 8.6], [38.4, 9.8], [72, 10], [88, 10.6], [88, 5]];
  const cuba = [[-6.5, 4.7], [11.5, 8], [17.6, 6.2], [17.8, 0.6], [18.6, -3], [4, -6.2], [-5.3, -7.4]],
    cubaLow = [[-6.5, 4.7], [11.5, 8], [17.6, 6.2], [17.8, 0.6]];
  const seam = [[11.5, 8], [17.6, 6.2], [17.8, 0.6], [18.6, -1.4]]; // café wall against the terrace beside it
  const away = (line, x, z) => {
    let best = 1e9;
    for (let i = 1; i < line.length; i++) best = Math.min(best, segDist(x, z, line[i - 1], line[i]));
    return best;
  };
  const shores = [shoreA, shoreB, shoreC, shoreD, shoreE],
    sea = (x, z) => Math.min(...shores.map(s => away(s, x, z)));
  const nearSlip = (x, z) => slips.some(s => inPoly(s, x, z) || away([...s, s[0]], x, z) < 1);
  // Height of the coast road and its footway.
  const road = (x, z) => 3.45 + 0.042 * Math.max(0, (x + 39.8) * 0.389 - (z - 62) * 0.921 - 33);
  // The terrain grid has a node every two metres. Below each vertical wall it
  // steps down behind the face, where the flat paving of the quay hides it.
  // Exact height of the quays, the terraces and the water beside them. Null
  // elsewhere: there the general rules for the coast apply.
  function bed(x, z, d) {
    x -= X;
    z -= Z;
    if (z > 76 && z < 160 && x > -16 && x < 154 && (inPoly(southSea, x, z) || away(south, x, z) < 1) && !inPoly(love, x, z))
      return -3.6;
    if (x < -42 || x > 212 || z < -14 || z > 96) return null;
    if (inPoly(terrace, x, z)) return away(terraceLow, x, z) > 2.4 ? T - 0.1 : Q - 0.15;
    if (inPoly(cuba, x, z)) return away(cubaLow, x, z) > 2.4 ? CUBA - 0.12 : Q - 0.15;
    const s = sea(x, z);
    if (nearSlip(x, z)) return -2.2;
    if (inPoly(yard, x, z) || inPoly(love, x, z) || inPoly(north, x, z) || inPoly(east, x, z)) return s > 1 ? Q - 0.15 : -3.6;
    if (
      Math.min(
        away(wallTop, x, z),
        away(wallEast, x, z),
        away(wallWest, x, z) + 0.4,
        away(loveWall, x, z) + 0.7,
        away(seam, x, z),
      ) < 1.8
    )
      return Q - 0.15;
    if (
      s < 11 &&
      d < 5 &&
      z < 92 &&
      !inPoly([[-25.3, 69.2], [-31, 71], [-33, 80.6], [-15.2, 93], [-13, 91.6], [2, 96], [2, 120], [-60, 120], [-60, 60]], x, z)
    )
      return -3.6;
    return null;
  }
  function level(x, z, h) {
    x -= X;
    z -= Z;
    if (x < -42 || x > 212 || z < -14 || z > 76) return h;
    // The lane falls from the coast road to the terrace behind San Giuliano.
    if (x > -6 && x < 46 && z > -13 && z < 2)
      h = lerp(h, lerp(5.05, T, smooth(12, 37, x)), 1 - smooth(6, 11, Math.abs(z + 8.3 - 0.152 * (x + 9))));
    if (x > 86)
      h = lerp(Q - 0.1, h, smooth(0, 24, Math.min(away([[88, 8], [121, 11], [125, 9], [137, 17], [155.8, 33]], x, z))));
    return h;
  }

  // ---------- buildings: [name, outline, top above the sea, wall colour, fronts] ----------
  // A front is [index of the first corner, style, options]. Every other wall
  // gets plain windows. Walls that face the water come first in each outline.
  const houses = [
    [
      "vita",
      [[-0.5, -9.3], [20.5, -6.2], [23.5, -26], [13.2, -29.9], [10.4, -32.1], [2.6, -18.2]],
      14.2,
      "#d8d3ca",
      { 0: ["bands"], 5: ["bands"] },
    ],
    [
      "bianca",
      [[20.5, -6.2], [29.5, -4.5], [32.5, -29.5], [24.2, -41.6], [23.5, -26]],
      20.4,
      white,
      { 0: ["flats", { y: 4.2, bays: 2, rail: "iron", wide: 1 }] },
    ],
    [
      "salmon",
      [[29.5, -4.5], [35.6, -3.2], [37.6, -8.2], [40, -26.9], [35.3, -29.3], [32.5, -29.5]],
      17.2,
      "#e3cfa6",
      {
        0: ["flats", { y: 9.2, bays: 1, rail: "iron", wide: 1, base: "#c4705a" }],
        1: ["house", { shutters: "#6d4a37", base: "#c4705a" }],
        2: ["house", { shutters: "#8a6a4a", base: "#c4705a" }],
      },
    ],
    [
      "ponte",
      [[45, -3], [57, -1], [62.5, -27.9], [51.5, -30], [49.3, -18.5], [45.1, -19.3]],
      25.6,
      "#dcc08a",
      {
        0: ["flats", { y: 9.6, bays: 2, rail: "iron", slab: "#4d6a86", wide: 1, shop: "#e7e6de" }],
        5: ["house", { shutters: "#ece4d0" }],
      },
    ],
    [
      "rosa",
      [[57.9, 2], [66.4, 3.2], [78.5, -23.3], [73.3, -26], [65.2, -16.6], [58.8, -4.2]],
      28.4,
      "#c98f84",
      { 0: ["flats", { y: 5.4, bays: 1, rail: "glass", wide: 1, full: true }] },
    ],
    // Low fronts on the terrace.
    [
      "f1",
      [[58, 6.4], [65, 7.1], [65.6, 3], [58.6, 2]],
      9.2,
      "#eadfae",
      { 0: ["shop", { arches: 2, awning: "#2f5f9e" }] },
    ],
    [
      "f2",
      [[65, 7.1], [72, 7.8], [72.8, -0.4], [66, -1]],
      9.6,
      "#a6493c",
      { 0: ["shop", { arches: 2, awning: "#e9e2d0", trim: "#e8d8b8" }] },
    ],
    [
      "f3",
      [[72, 7.8], [79.4, 8.4], [80.2, 0.2], [72.8, -0.4]],
      10.4,
      "#d79a92",
      { 0: ["tall", { arches: 3 }] },
    ],
    [
      "f4",
      [[79.4, 8.4], [87.6, 9.1], [88.4, 0.9], [80.2, 0.2]],
      8.6,
      lime,
      { 0: ["old", { doors: 2 }] },
    ],
    [
      "f5",
      [[87.6, 7.8], [95, 8.2], [95.8, 0.4], [88.4, -0.2]],
      11.4,
      "#d3b27c",
      { 0: ["house", { shutters: "#8b2f2a", gallery: "#7d4b34" }] },
    ],
    [
      "f6",
      [[95, 8.2], [102, 8.9], [102.8, 0.6], [95.8, 0.4]],
      9.4,
      white,
      { 0: ["house", { shutters: "#8d3029" }] },
    ],
    [
      "f7",
      [[102, 8.9], [111, 9.8], [111.8, 1.6], [102.8, 0.6]],
      12.6,
      ochre,
      { 0: ["old", { doors: 3 }] },
    ],
    [
      "f8",
      [[111, 9.8], [121.3, 10.9], [123.4, 0.6], [111.8, 1.6]],
      10.2,
      "#d9c08d",
      { 0: ["house", { shutters: "#54704f", gallery: "#54704f" }] },
    ],
    // Flats behind them, stepping back from the water.
    [
      "b1",
      [[72.8, -1.2], [82.6, -0.4], [88, -18.6], [80, -22.6]],
      27.2,
      white,
      { 0: ["flats", { y: 10.6, bays: 3, rail: "iron", arch: true }] },
    ],
    [
      "b2",
      [[82.6, -0.4], [92, -0.2], [95.4, -18.7], [88, -18.6]],
      28.8,
      "#e8d8b4",
      { 0: ["flats", { y: 12, bays: 1, rail: "iron" }] },
    ],
    [
      "b3",
      [[92, -0.2], [101.4, 0.2], [104, -20.2], [95.4, -18.7]],
      22.4,
      "#ddd4c4",
      { 0: ["flats", { y: 12.4, bays: 2, rail: "iron" }] },
    ],
    [
      "b4",
      [[101.4, 0.2], [111.6, 1.2], [114.4, -15], [104, -20.2]],
      19.2,
      "#cdb283",
      { 0: ["house", { shutters: "#6b5a3c", y: 13.4 }] },
    ],
    [
      "b5",
      [[111.6, 1.2], [123.2, 0.4], [126, -5.3], [121.8, -11.4], [114.4, -15]],
      30.4,
      "#f1eee7",
      { 0: ["flats", { y: 10.8, bays: 3, rail: "solid" }], 1: ["flats", { y: 7, bays: 1, rail: "solid" }] },
    ],
    // East of the slip, and above the long row of boathouses.
    [
      "e1",
      [[134.8, 13.4], [145.6, 21.4], [152.6, 10.4], [141.4, 3.4]],
      16.4,
      "#d2b684",
      { 0: ["old", { doors: 2 }] },
    ],
    [
      "e2",
      [[145.6, 21.4], [157.6, 29.4], [165.4, 16.6], [152.6, 10.4]],
      27.4,
      "#f2efe9",
      { 0: ["flats", { y: 4.6, bays: 3, rail: "solid" }] },
    ],
    [
      "e3",
      [[159.5, 27.2], [170.4, 34.1], [179.6, 19.6], [168.8, 13]],
      25.2,
      "#e9e6de",
      { 0: ["flats", { y: 8.4, bays: 3, rail: "iron" }] },
    ],
    [
      "e4",
      [[170.4, 34.1], [180.6, 40.5], [189.8, 26], [179.6, 19.6]],
      22.6,
      "#dcb9a4",
      { 0: ["flats", { y: 8.4, bays: 2, rail: "iron", arch: true }] },
    ],
    [
      "e5",
      [[180.6, 40.5], [191.4, 47.3], [200.4, 33], [189.8, 26]],
      25.8,
      "#b9b3a8",
      { 0: ["flats", { y: 8.4, bays: 3, rail: "iron", arch: true }] },
    ],
    [
      "e6",
      [[191.4, 47.3], [201.5, 53.6], [210.4, 39.4], [200.4, 33]],
      21.4,
      "#ece8df",
      { 0: ["flats", { y: 8.4, bays: 2, rail: "glass" }] },
    ],
    // The coast road, opposite the quay.
    [
      "w1",
      [[-31.3, 22.9], [-22.4, 2.7], [-33.8, -2.2], [-42.6, 18]],
      19.6,
      "#d8be8d",
      { 0: ["loggia"] },
    ],
    [
      "w2",
      [[-35.2, 31.8], [-31.3, 22.9], [-42.6, 18], [-46.6, 26.9]],
      14.4,
      lime,
      { 0: ["house", { shutters: "#4f6b52", gallery: "#4f6b52", shop: true }] },
    ],
    [
      "w3",
      [[-39.7, 42.3], [-35.2, 31.8], [-46.6, 26.9], [-51, 36.9]],
      22.8,
      "#e2cda2",
      { 0: ["flats", { y: 6.8, bays: 2, rail: "iron", shop: true }] },
    ],
    [
      "w4",
      [[-49.8, 27.3], [-42.6, 18], [-38.7, 9.1], [-66.1, -2.8], [-73.9, 15.1], [-60, 21]],
      16.4,
      "#dcc79c",
      {},
    ],
    // South side: the round-cornered block over the café, then the older row.
    [
      "teal",
      [[52.3, 98.6], [34.6, 98.9], [29.2, 112.6], [29.3, 116], [50, 128.6], [52.5, 108.3]],
      31.6,
      "#eeebe4",
      { 0: ["curve"], 1: ["curve", { bays: 2 }] },
    ],
    [
      "s1",
      [[71.2, 108], [61.6, 107.2], [59, 113.7], [54.9, 112.2], [54.8, 120.4], [72.4, 127], [77.7, 113.5]],
      19.6,
      "#cdb283",
      { 0: ["house", { shutters: "#5f7a58", gallery: "#2f5a4c" }] },
    ],
    [
      "k1",
      [[-4.5, 121.8], [-12.7, 126.7], [-1.2, 135.5], [3, 133.2]],
      17.8,
      "#e5e1d8",
      { 0: ["flats", { y: 9.8, bays: 2, rail: "iron" }] },
    ],
    [
      "k2",
      [[2.8, 117.4], [-4.5, 121.8], [3, 133.2], [3.3, 129.6], [12.6, 124.5], [8, 117.1]],
      17,
      "#cfb380",
      { 0: ["house", { shutters: "#8b2f2a", gallery: "#8b2f2a" }], 5: ["house", { shutters: "#8b2f2a", gallery: "#8b2f2a" }] },
    ],
    [
      "k3",
      [[17.5, 118.6], [10.7, 116.9], [8, 117.1], [12.6, 124.5], [16.6, 122.4]],
      18.6,
      "#3d4656",
      {
        0: ["house", { shutters: "#e9e5da", gallery: "#e9e5da", frame: "#e9e5da" }],
        1: ["house", { shutters: "#e9e5da", frame: "#e9e5da" }],
      },
    ],
    [
      "k4",
      [[26.8, 122.2], [23.2, 120], [17.5, 118.6], [16.6, 122.4], [13.1, 128.2], [25.8, 132.9]],
      20.2,
      "#d3b984",
      { 1: ["house", { shutters: "#35607a", gallery: "#35607a" }], 0: ["house", { shutters: "#c06a2c", gallery: "#c06a2c" }] },
    ],
    [
      "k5",
      [[24.1, 134.9], [25.8, 132.9], [32.5, 133.5], [38, 143.4], [34, 150.1], [22.6, 156.4], [15.9, 148.4]],
      24,
      "#e0d2b4",
      {},
    ],
    [
      "chapel",
      [[-17.8, -6.1], [-17.8, -13.5], [-29.3, -13.6], [-29.3, -6.1]],
      13.4,
      "#d6bb87",
      { 0: ["temple"] },
    ],
  ];
  // Raised ground, in the same list as the houses: flat, walkable, solid sides.
  const decks = [
    ["yard", yard, Q], ["love", love, Q], ["north", north, Q], ["east", east, Q], ["terrace", terrace, T], ["cuba", cuba, CUBA],
    ["giuliano", [[18.6, 2.2], [36, 4.6], [36.6, 0.4], [19.4, -2.4]], T + 4.35],
    ["raffael", [[44.8, 4.6], [57.6, 6.2], [57.6, 1.2], [45, -3]], T + 4.6],
  ];

  // The atlas joins whole blocks into one outline each. They are replaced.
  const gone = [
    [-0.5, -45.2], [20, -3.9], [-1.2, -3.4], [43.9, -30], [57.9, -26], [125.8, -5.2], [-86.8, -2.8], [-29.3, -13.6],
    [29.2, 98.6], [-12.7, 116.9], [-12, 52.6],
  ];
  function prepare(f) {
    if (f.type >= 100 || f.spi || f.x0 < X - 90 || f.x0 > X + 130 || f.z0 < Z - 46 || f.z0 > Z + 120) return true;
    return !gone.some(([x, z]) => Math.abs(f.x0 - X - x) < 0.11 && Math.abs(f.z0 - Z - z) < 0.11);
  }
  function lots(row) {
    [...houses, ...decks].forEach(([spi, p, top], i) => {
      const pts = p.map(([x, z]) => [X + x, Z + z]),
        xs = pts.map(p => p[0]),
        zs = pts.map(p => p[1]);
      row.push({
        id: 4400 + i,
        spi,
        plan: i,
        parapet: i < houses.length ? 1 : 0,
        pts,
        type: 8,
        top,
        val: Math.max(1, top - 4),
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        z0: Math.min(...zs),
        z1: Math.max(...zs),
      });
    });
    // The rest of the long outline on the road above.
    for (const [p, val] of [
      [[[-73.9, 15.1], [-60, 21], [-68.5, 43], [-78.9, 51.3], [-86.8, 47.9]], 12.6],
      [[[202, 40], [206.8, 45.3], [214, 47.2], [218.8, 28.9], [203, 26]], 15.8],
    ]) {
      const pts = p.map(([x, z]) => [X + x, Z + z]),
        xs = pts.map(p => p[0]),
        zs = pts.map(p => p[1]);
      row.push({
        id: 4470 + row.length,
        pts,
        type: 0,
        val,
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        z0: Math.min(...zs),
        z1: Math.max(...zs),
      });
    }
  }

  // ---------- drawing ----------
  const quad = (m, a, b, c, d, col, tag = 8) => {
    const k = m.n,
      rgb = rgbOf(col);
    m.room(4, 6);
    for (const p of [a, b, c, d]) m.v(...p, ...rgb, tag);
    m.t(k, k + 1, k + 2);
    m.t(k, k + 2, k + 3);
  };
  // Set the frame of the wall from a to b: x along it, z out of the house.
  function wall(m, a, b, turned, y = 0) {
    if (turned) [a, b] = [b, a];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[0] - a[0]) / w,
      v = (b[1] - a[1]) / w;
    m.at(X + (a[0] + b[0]) / 2, y, Z + (a[1] + b[1]) / 2, Math.atan2(-v, u));
    return w;
  }
  const area = p =>
    p.reduce((a, [x, z], i) => {
      const [c, d] = p[(i + 1) % p.length];
      return a + x * d - z * c;
    }, 0);
  function flat(m, p, y, col, tag = 24) {
    m.at(X, y, Z, 0);
    const k = m.n,
      rgb = rgbOf(col),
      faces = THREE.ShapeUtils.triangulateShape(
        p.map(([x, z]) => new THREE.Vector2(x, z)),
        [],
      );
    m.room(p.length, faces.length * 3);
    for (const [x, z] of p) m.v(x, 0, z, ...rgb, tag);
    for (const [a, b, c] of faces) {
      const [q, r, s] = [p[a], p[b], p[c]],
        over = (r[0] - q[0]) * (s[1] - q[1]) - (r[1] - q[1]) * (s[0] - q[0]) > 0;
      m.t(k + a, k + (over ? c : b), k + (over ? b : c));
    }
  }
  // Letters in strokes on a five by five grid, so no sign sheet is needed.
  const font = {
    A: "002440 1131",
    B: "000434433242413000 0232",
    C: "4130100103143443",
    D: "00043443413000",
    E: "40000444 0232",
    F: "000444 0232",
    G: "4334140301103041422122",
    H: "0004 4044 0242",
    I: "2024",
    J: "4441301001",
    K: "0004 0244 0240",
    L: "040040",
    M: "0004224440",
    N: "00044044",
    O: "011030414334140301",
    P: "0004344332 0232",
    R: "000434433202 2240",
    S: "01103041321203143443",
    T: "0444 2024",
    U: "040110304144",
    V: "042044",
    Z: "04440040",
  };
  function letters(m, text, x, y, z, size, col) {
    const step = size * 1.12;
    [...text].forEach((c, i) => {
      for (const line of (font[c] || "").split(" "))
        for (let k = 2; k < line.length; k += 2) {
          const p = j => [x + (i - (text.length - 1) / 2) * step + (line[j] - 2) * size * 0.2, y + line[j + 1] * size * 0.25, z];
          m.beam(p(k - 2), p(k), size * 0.075, col);
        }
    });
  }
  // An iron railing along local x, standing on y.
  function rail(m, near, x0, x1, y, z, h = 1, col = iron) {
    for (const k of near ? [0.08, h] : [h]) m.box(x1 - x0, 0.045, 0.05, col, (x0 + x1) / 2, y + k, z);
    const n = Math.max(1, Math.round((x1 - x0) / (near ? 0.17 : 1.3)));
    for (let i = 0; i <= n; i++) m.box(0.022, h, 0.022, col, lerp(x0, x1, i / n), y, z);
  }
  function arched(m, near, x, y, r, h, { fill = glass, bars = true, ring = pale } = {}) {
    // A glazed or open arch set in front of a dark recess.
    const n = near ? 12 : 6,
      sp = y + h - r;
    m.box(2 * r, sp - y, 0.05, fill, x, y, 0.03, { glow: 2 });
    const k = m.n,
      rgb = rgbOf(fill);
    m.room(n + 2, n * 3);
    m.v(x, sp, 0.056, ...rgb, 2);
    for (let i = 0; i <= n; i++) m.v(x + r * Math.cos((i * Math.PI) / n), sp + r * Math.sin((i * Math.PI) / n), 0.056, ...rgb, 2);
    for (let i = 0; i < n; i++) m.t(k, k + 1 + i, k + 2 + i);
    harbourSights.parts.archBand(m, x, sp, r, r + 0.2, 0.02, 0.1, n, ring);
    for (const s of both) m.box(0.2, sp - y, 0.12, ring, x + s * (r + 0.1), y, 0.06, { trim: 3 });
    if (near && bars) {
      m.box(0.06, h - r * 0.1, 0.07, dark, x, y, 0.07);
      m.box(2 * r, 0.07, 0.07, dark, x, sp - 0.04, 0.07);
    }
  }
  const styles = {
    // Plain wall: small windows, a pipe, now and then an air conditioner.
    plain(m, near, w, y0, y1, f) {
      if (w < 3.2) return;
      const n = Math.max(1, Math.floor(w / 4.2)),
        rows = Math.floor((y1 - y0 - 1.6) / 3.1);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const q = hash2(f.id * 7 + i, j + 3);
          if (q < 0.42) continue;
          const x = ((i + 0.5) * w) / n - w / 2,
            y = y0 + 1 + j * 3.1;
          m.pane(0.95, 1.35, q > 0.93 ? "#b99a5e" : glass, x, y, 0.04, { glow: 2 });
          m.box(1.15, 0.09, 0.16, pale, x, y - 0.09, 0.08, { trim: 3 });
          if (near && q > 0.8) m.box(0.82, 0.56, 0.32, "#dcdcd6", x + 1.15, y + 0.2, 0.16);
        }
      if (near) m.cyl(0.05, 0.05, y1 - y0 - 0.5, 6, "#b8ac96", w / 2 - 0.5, y0, 0.09);
    },
    // Modern flats: a slab and a balcony for each floor.
    flats(
      m,
      near,
      w,
      y0,
      y1,
      f,
      { y = y0, bays = 2, rail: kind = "iron", slab = null, wide = 0, arch = false, base = null, shop = null, full = false },
    ) {
      if (base) m.box(w + 0.06, y - y0 - 0.2, 0.12, base, 0, y0, 0.05, { trim: 3 });
      if (shop) {
        const sw = w - 0.8;
        m.box(sw, 2.7, 0.1, glass, 0, y - 3.1, 0.06, { glow: 2 });
        for (let i = 0; i <= 4; i++) m.box(0.1, 2.7, 0.16, dark, (i / 4 - 0.5) * sw, y - 3.1, 0.08);
        m.box(w, 0.62, 0.22, typeof shop === "string" ? shop : "#3c4a45", 0, y - 0.72, 0.12, { trim: 3 });
      }
      const floors = Math.max(1, Math.floor((y1 - y - 0.4) / 3.05)),
        bw = w / bays,
        edge = slab || pale;
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y + j * 3.05,
            on = hash2(f.id + i, j * 5 + 1),
            d = wide ? 1.25 : 1.05,
            W = full ? bw - 0.3 : bw * 0.84;
          if (arch) arched(m, near, x, v + 0.1, Math.min(1.25, W * 0.38), 2.5, { ring: shadeOf(f.wall), bars: near });
          else {
            m.box(W * 0.82, 2.3, 0.06, on > 0.86 ? "#a78d5c" : glass, x, v + 0.12, 0.03, { glow: 2 });
            for (let k = 0; k <= (near ? 4 : 2); k++)
              m.box(0.055, 2.3, 0.09, "#d9d9d4", x + (k / (near ? 4 : 2) - 0.5) * W * 0.82, v + 0.12, 0.05);
            if (near && on < 0.3) m.box(W * 0.36, 2.26, 0.03, "#dcd2bd", x - W * 0.2, v + 0.13, 0.09, { trim: 3 });
          }
          m.box(W, 0.17, d, edge, x, v - 0.08, d / 2, { trim: 3 });
          if (kind === "glass") {
            m.pane(W - 0.04, 0.9, "#9db4b8", x, v + 0.12, d - 0.02, { glow: 2 });
            m.box(W, 0.05, 0.06, "#c9cdcc", x, v + 1.02, d - 0.02);
          } else if (kind === "solid") m.box(W, 0.95, 0.12, "#f4f2ec", x, v + 0.05, d - 0.06, { trim: 3 });
          else rail(m, near, x - W / 2, x + W / 2, v + 0.08, d - 0.04, 0.98);
          if (near && kind !== "solid")
            for (const s of both) m.box(0.03, 0.05, d, kind === "glass" ? "#c9cdcc" : iron, x + (s * W) / 2, v + 1.02, d / 2);
          if (near && on > 0.55 && on < 0.72)
            for (let k = 0; k < 3; k++)
              m.blob(0.22, 0.24, 0.2, k % 2 ? "#5b7a3f" : "#77924f", x + (k - 1) * 0.5, v + 0.5, d - 0.25, { glow: 6 });
          if (near && on > 0.74 && on < 0.86) {
            m.box(W * 0.9, 0.06, 1.3, ["#c8542f", "#e4d9bd", "#3f7468"][i % 3], x, v + 2.55, 0.62, { trim: 3 });
            m.box(W * 0.9, 0.2, 0.04, ["#c8542f", "#e4d9bd", "#3f7468"][i % 3], x, v + 2.38, 1.26);
          }
        }
      m.box(w + 0.1, 0.2, 0.4, edge, 0, y1 - 0.95, 0.16, { trim: 3 });
    },
    // Limestone town house: shuttered windows, stone frames, closed balconies.
    house(m, near, w, y0, y1, f, { shutters = "#4f6b52", gallery = null, frame = pale, base = null, shop = false, y = y0 }) {
      if (base) m.box(w + 0.05, 3.6, 0.1, base, 0, y0, 0.04, { trim: 3 });
      const n = Math.max(2, Math.round(w / 2.9)),
        rows = Math.max(1, Math.floor((y1 - y - 1) / 3.5)),
        bw = w / n;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y + j * 3.5;
          if (!j && y === y0) {
            const door = i === Math.floor(n / 2);
            if (shop && !door) {
              m.box(bw * 0.8, 2.6, 0.08, glass, x, v + 0.05, 0.05, { glow: 2 });
              m.box(bw * 0.9, 0.5, 0.16, shutters, x, v + 2.7, 0.1);
              continue;
            }
            m.box(1.15, 2.5, 0.12, door ? shutters : glass, x, v + 0.05, 0.03, { glow: door ? 0 : 2 });
            for (const s of both) m.box(0.18, 2.7, 0.18, frame, x + s * 0.68, v, 0.07, { trim: 3 });
            m.box(1.6, 0.22, 0.24, frame, x, v + 2.6, 0.09, { trim: 3 });
            continue;
          }
          if (gallery && (i + j) % 2 === (f.id & 1) && j < 3) {
            // Closed wooden balcony on stone corbels.
            m.box(1.9, 0.2, 0.86, frame, x, v + 0.02, 0.42, { trim: 3 });
            m.box(1.72, 2.42, 0.72, gallery, x, v + 0.2, 0.37, { trim: 2 });
            m.box(1.9, 0.14, 0.9, gallery, x, v + 2.62, 0.42);
            for (let k = 0; k < 3; k++) m.pane(0.44, 0.98, glass, x + (k - 1) * 0.54, v + 1.22, 0.74, { glow: 2 });
            for (const s of both) {
              m.pane(0.5, 0.98, glass, x + s * 0.87, v + 1.22, 0.37, { ry: (s * Math.PI) / 2, glow: 2 });
              if (near) m.box(0.2, 0.42, 0.6, frame, x + s * 0.6, v - 0.4, 0.3, { trim: 3 });
            }
            continue;
          }
          m.box(1.02, 1.9, 0.06, glass, x, v + 0.62, 0.02, { glow: 2 });
          for (const s of both) {
            m.box(0.5, 1.9, 0.07, shutters, x + s * 0.77, v + 0.62, 0.06);
            if (near)
              for (let k = 0; k < 7; k++) m.box(0.4, 0.03, 0.03, shadeOf(shutters), x + s * 0.77, v + 0.78 + k * 0.24, 0.1);
          }
          m.box(1.5, 0.12, 0.24, frame, x, v + 0.48, 0.1, { trim: 3 });
          m.box(1.4, 0.2, 0.18, frame, x, v + 2.56, 0.08, { trim: 3 });
          if (near && hash2(i, j + f.id) > 0.6) {
            m.box(1.8, 0.12, 0.62, frame, x, v + 0.36, 0.3, { trim: 3 });
            rail(m, near, x - 0.9, x + 0.9, v + 0.46, 0.58, 0.9);
          }
        }
      m.box(w + 0.16, 0.28, 0.42, frame, 0, y1 - 1.1, 0.14, { trim: 3 });
      m.box(w + 0.06, 0.16, 0.26, frame, 0, y - 0.05 + 3.42 * (rows > 1 ? 1 : 0), 0.08, { trim: 3 });
    },
    // Rough fishermen's houses: small arches and green boat doors.
    old(m, near, w, y0, y1, f, { doors = 2 }) {
      const bw = w / doors;
      for (let i = 0; i < doors; i++) {
        const x = (i + 0.5) * bw - w / 2;
        arched(m, near, x, y0 + 0.05, 1.05, 2.9, { fill: i % 2 ? "#3e5b45" : "#4b3a2d", bars: near });
        if (near) for (let k = 1; k < 6; k++) m.box(0.02, 1.8, 0.02, dark, x - 1.05 + k * 0.35, y0 + 0.05, 0.08);
      }
      const rows = Math.floor((y1 - y0 - 4.4) / 3.1);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < doors + 1; i++) {
          const x = ((i + 0.5) * w) / (doors + 1) - w / 2,
            v = y0 + 3.9 + j * 3.1;
          if ((i + j + f.id) % 3 === 0) arched(m, near, x, v, 0.62, 2.1, {});
          else {
            m.box(0.95, 1.4, 0.06, glass, x, v + 0.5, 0.02, { glow: 2 });
            for (const s of both)
              m.box(0.44, 1.4, 0.07, ["#76563c", "#527052", "#8a3a31"][(f.id + j) % 3], x + s * 0.7, v + 0.5, 0.06);
            m.box(1.3, 0.1, 0.2, pale, x, v + 0.38, 0.09, { trim: 3 });
          }
        }
      if (rows) {
        m.box(3.4, 0.14, 0.95, pale, -w * 0.2, y0 + 3.72, 0.46, { trim: 3 });
        rail(m, near, -w * 0.2 - 1.7, -w * 0.2 + 1.7, y0 + 3.84, 0.9, 0.95);
      }
      m.box(w + 0.1, 0.22, 0.3, pale, 0, y1 - 0.95, 0.1, { trim: 3 });
    },
    // Restaurant with wide arches below and windows above.
    shop(m, near, w, y0, y1, f, { arches = 2, awning, trim = white }) {
      const bw = w / arches,
        r = Math.min(1.35, bw * 0.38);
      for (let i = 0; i < arches; i++) arched(m, near, (i + 0.5) * bw - w / 2, y0 + 0.05, r, 3, { ring: trim });
      m.box(w, 0.62, 0.14, trim, 0, y0 + 3.22, 0.07, { trim: 3 });
      quad(
        m,
        [-w / 2 + 0.3, y0 + 3.1, 0.1],
        [-w / 2 + 0.3, y0 + 2.6, 2.1],
        [w / 2 - 0.3, y0 + 2.6, 2.1],
        [w / 2 - 0.3, y0 + 3.1, 0.1],
        awning,
        24,
      );
      quad(
        m,
        [w / 2 - 0.3, y0 + 3.06, 0.1],
        [w / 2 - 0.3, y0 + 2.56, 2.1],
        [-w / 2 + 0.3, y0 + 2.56, 2.1],
        [-w / 2 + 0.3, y0 + 3.06, 0.1],
        awning,
        24,
      );
      m.box(w - 0.6, 0.24, 0.04, awning, 0, y0 + 2.36, 2.1);
      for (let i = 0; i < arches + 1; i++) {
        const x = ((i + 0.5) * w) / (arches + 1) - w / 2;
        m.box(1.1, 1.7, 0.06, glass, x, y0 + 4.6, 0.03, { glow: 2 });
        for (const s of both) m.box(0.1, 1.8, 0.12, trim, x + s * 0.58, y0 + 4.55, 0.06);
        m.box(1.4, 0.12, 0.2, trim, x, y0 + 4.45, 0.09);
      }
      rail(m, near, -w / 2, w / 2, y1 - 0.95, -0.1, 0.9);
    },
    // The pink front with three arches two storeys high.
    tall(m, near, w, y0, y1, f, { arches = 3 }) {
      const bw = w / arches;
      for (let i = 0; i < arches; i++) {
        const x = (i + 0.5) * bw - w / 2;
        arched(m, near, x, y0 + 0.05, 0.92, 5.7, { ring: "#f0dcd6", fill: "#1f2a30" });
        m.box(1.84, 0.5, 0.1, "#efe3da", x, y0 + 2.9, 0.09, { trim: 3 });
      }
      m.box(w, 0.34, 0.34, "#f0dcd6", 0, y0 + 6.25, 0.14, { trim: 3 });
      letters(m, "GULULU", 0, y0 + 6.75, 0.1, 0.52, "#8d2f36");
      rail(m, near, -w / 2, w / 2, y1 - 0.95, -0.1, 0.9);
    },
    // Grey café block over the lane: long bands of glass, a glazed top floor.
    bands(m, near, w, y0, y1, f) {
      const grey = "#6f7274";
      for (const [y, h] of [[y0 + 0.2, 2.6], [y0 + 4, 2.3]]) {
        m.box(w - 0.7, h, 0.08, glass, 0, y, 0.05, { glow: 2 });
        for (let i = 0; i <= (near ? 12 : 6); i++)
          m.box(0.09, h, 0.16, "#3a3d3f", (i / (near ? 12 : 6) - 0.5) * (w - 0.7), y, 0.07);
      }
      m.box(w + 0.2, 1.05, 0.5, grey, 0, y0 + 2.85, 0.2, { trim: 3 });
      m.box(w + 0.2, 0.95, 0.5, grey, 0, y0 + 6.4, 0.2, { trim: 3 });
      for (let i = 0; i < 9; i++) m.box(0.26, 0.36, 0.44, pale, (i / 8 - 0.5) * (w - 1), y0 + 3.9, 0.28, { trim: 3 });
      if (w > 18) {
        letters(m, "CUBA", w * 0.3, y0 + 3.05, 0.5, 0.62, "#d8392f");
        letters(m, "CAFE", -w * 0.28, y0 + 3.12, 0.5, 0.42, "#efebe2");
      }
      // Set back above the parapet: a light glass storey with a thin roof.
      m.box(w - 1, y1 - y0 - 7.9, 0.1, "#a9c4cb", 0, y0 + 7.4, 0.06, { glow: 2 });
      for (let i = 0; i <= (near ? 14 : 7); i++)
        m.box(0.07, y1 - y0 - 7.9, 0.14, white, (i / (near ? 14 : 7) - 0.5) * (w - 1), y0 + 7.4, 0.08);
      m.box(w + 0.6, 0.24, 1.5, white, 0, y1 - 0.45, 0.5, { trim: 3 });
      rail(m, near, -w / 2, w / 2, y0 + 7.35, 0.42, 0.85, "#b8bcbb");
    },
    // Limestone palace front with three open arches on the top floor.
    loggia(m, near, w, y0, y1, f) {
      const n = 6,
        bw = w / n;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * bw - w / 2;
        m.box(2.3, 2.7, 0.1, i % 3 === 1 ? "#6a4632" : glass, x, y0 + 0.05, 0.05, { glow: 2 });
        m.box(2.7, 0.55, 0.4, i % 2 ? "#7a2f2b" : "#e6dcc4", x, y0 + 2.85, 0.2);
        if (i < 3) {
          arched(m, near, x, y0 + 8.9, 1.05, 3.2, { fill: "#1b2126", bars: false });
          rail(m, near, x - 1.05, x + 1.05, y0 + 8.95, 0.14, 0.9);
        } else {
          m.box(1.05, 2, 0.06, glass, x, y0 + 9.2, 0.02, { glow: 2 });
          for (const s of both) m.box(0.5, 2, 0.07, "#eee6d2", x + s * 0.78, y0 + 9.2, 0.06);
        }
        if (i % 2) {
          m.box(1.9, 0.2, 0.9, pale, x, y0 + 4.4, 0.42, { trim: 3 });
          m.box(1.72, 2.5, 0.74, "#d8dcd4", x, y0 + 4.6, 0.38, { trim: 2 });
          for (let k = 0; k < 3; k++) m.pane(0.44, 1, glass, x + (k - 1) * 0.54, y0 + 5.7, 0.76, { glow: 2 });
        } else {
          m.box(1.1, 2.2, 0.06, glass, x, y0 + 4.7, 0.02, { glow: 2 });
          for (const s of both) m.box(0.5, 2.2, 0.07, "#6d7f66", x + s * 0.8, y0 + 4.7, 0.06);
          m.box(1.5, 0.2, 0.2, pale, x, y0 + 7, 0.09, { trim: 3 });
        }
        m.box(1, 1.5, 0.06, glass, x, y0 + 13.3, 0.02, { glow: 2 });
        m.box(1.3, 0.12, 0.2, pale, x, y0 + 13.1, 0.09, { trim: 3 });
      }
      for (const y of [3.7, 8.2, 12.6]) m.box(w + 0.2, 0.26, 0.42, pale, 0, y0 + y, 0.14, { trim: 3 });
    },
    // White block with rounded balconies edged in sea green.
    curve(m, near, w, y0, y1, f, { bays = 3 }) {
      const green = "#2f9791",
        bw = w / bays,
        floors = Math.floor((y1 - y0 - 4.4) / 3.05);
      m.box(w - 0.5, 3.1, 0.1, "#20282c", 0, y0 + 0.1, 0.06, { glow: 2 });
      for (let i = 0; i <= 6; i++) m.box(0.14, 3.1, 0.2, "#5a3a30", (i / 6 - 0.5) * (w - 0.5), y0 + 0.1, 0.09);
      m.box(w, 0.75, 0.3, "#59322d", 0, y0 + 3.25, 0.15);
      if (w > 16) letters(m, "COSTA", w * 0.18, y0 + 3.4, 0.33, 0.5, white);
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y0 + 4.4 + j * 3.05,
            W = bw * 0.92,
            n = near ? 8 : 4,
            D = 1.5;
          m.box(W * 0.86, 2.35, 0.06, hash2(i, j + f.id) > 0.88 ? "#b79a62" : "#4d6a76", x, v + 0.12, 0.03, { glow: 2 });
          for (let k = 0; k <= 4; k++) m.box(0.06, 2.35, 0.1, green, x + (k / 4 - 0.5) * W * 0.86, v + 0.12, 0.05);
          const p = (t, y, q = 0) => [x + (t - 0.5) * W, y, q || 0.15 + D * Math.sin(Math.PI * t) ** 0.55];
          for (let k = 0; k < n; k++) {
            const a = k / n,
              b = (k + 1) / n;
            quad(m, p(a, v - 0.2), p(b, v - 0.2), p(b, v + 0.16), p(a, v + 0.16), green, 24);
            quad(m, p(a, v + 0.1, 0.01), p(a, v + 0.1), p(b, v + 0.1), p(b, v + 0.1, 0.01), "#d9d6cc", 24);
            quad(m, p(a, v - 0.18), p(a, v - 0.18, 0.01), p(b, v - 0.18, 0.01), p(b, v - 0.18), "#d3d0c6", 24);
            m.beam(p(a, v + 1.08), p(b, v + 1.08), 0.05, green);
            if (near)
              for (let e = 0; e < 3; e++) m.beam(p(a + e / n / 3, v + 0.12), p(a + e / n / 3, v + 1.06), 0.018, "#5b6466");
          }
        }
      m.box(w + 0.2, 0.34, 0.5, green, 0, y1 - 1.2, 0.2, { trim: 3 });
    },
    // Chapel front: four pilasters, a broad entablature and a pediment.
    temple(m, near, w, y0, y1) {
      const top = y0 + 6.3;
      for (const x of [-3.2, -1.75, 1.75, 3.2]) {
        m.box(0.62, 5.2, 0.24, pale, x, y0 + 0.4, 0.1, { trim: 3 });
        m.box(0.8, 0.4, 0.34, "#cdb283", x, y0, 0.12, { trim: 3 });
        m.box(0.8, 0.26, 0.36, pale, x, y0 + 5.5, 0.14, { trim: 3 });
      }
      m.box(w + 0.3, 0.62, 0.4, "#dcc597", 0, top - 0.55, 0.16, { trim: 3 });
      m.box(w + 0.6, 0.2, 0.62, pale, 0, top + 0.06, 0.22, { trim: 3 });
      quad(m, [-w / 2, top + 0.26, 0.12], [w / 2, top + 0.26, 0.12], [0, top + 1.75, 0.12], [0, top + 1.75, 0.12], "#d9c08d", 8);
      for (const s of both) m.beam([s * (w / 2 + 0.2), top + 0.26, 0.24], [0, top + 1.9, 0.24], 0.26, pale);
      arched(m, near, 0, y0 + 0.3, 1.05, 3.7, { fill: "#4c3426", bars: near });
      m.box(2.7, 0.2, 0.4, pale, 0, y0 + 4.3, 0.18, { trim: 3 });
      for (let j = 0; j < 3; j++)
        m.box(5 - 0.7 * j, 0.17, 1.7 - 0.5 * j, "#c9b288", 0, y0 - 0.2 + 0.17 * j, 0.8 - 0.2 * j, { trim: 3 });
      m.box(0.1, 1.1, 0.1, iron, 0, top + 1.9, 0.1);
      m.box(0.6, 0.1, 0.1, iron, 0, top + 2.5, 0.1);
    },
  };
  const tone = new Map();
  function shadeOf(col) {
    if (!tone.has(col))
      tone.set(
        col,
        "#" +
          rgbOf(col)
            .map(v =>
              Math.round(v * 0.86) .toString(16) .padStart(2, "0"),
            )
            .join(""),
      );
    return tone.get(col);
  }

  function draw(f, m, near, base, top) {
    const before = [m.x + m.ox, m.y, m.z + m.oz, m.ry];
    if (f.plan >= houses.length) drawDeck(f, m, near);
    else {
      const [name, p, , col, fronts] = houses[f.plan],
        turned = area(p) > 0,
        floor = top - f.parapet;
      f.wall = col;
      const tag = ["#efebe2", "#f1eee7", "#f2efe9", "#eeebe4", "#e9e6de", "#ece8df"].includes(col) ? 24 : 8;
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          w = wall(m, a, b, turned);
        quad(m, [-w / 2, base - 2.5, 0], [w / 2, base - 2.5, 0], [w / 2, top, 0], [-w / 2, top, 0], col, tag);
        quad(m, [w / 2, floor, -0.22], [-w / 2, floor, -0.22], [-w / 2, top, -0.22], [w / 2, top, -0.22], shadeOf(col), tag);
        m.box(w, 0.1, 0.34, pale, 0, top, -0.1, { trim: 3 });
        // Fronts start where the paving in front of them lies.
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          nx = ((b[1] - a[1]) * (turned ? 1 : -1)) / w,
          nz = ((a[0] - b[0]) * (turned ? 1 : -1)) / w;
        const y0 = Math.max(base, ground(mid[0] + nx * 1.4, mid[1] + nz * 1.4));
        const [style, opt = {}] = fronts[i] || ["plain"];
        styles[style](m, near, w, y0, top, f, opt);
      });
      flat(m, p, floor, "#b9ae9a", 12);
      // Roofs: water tank, stair head, aerial, condensers.
      const c = p.reduce((s, [x, z]) => [s[0] + x / p.length, s[1] + z / p.length], [0, 0]);
      if (name !== "chapel") {
        m.at(X + c[0], floor, Z + c[1], hash2(f.id, 3) * 3);
        m.box(3, 2.5, 2.6, shadeOf(col), 1.4, 0, 0.4, { trim: 3 });
        m.cyl(0.62, 0.62, 1.2, near ? 12 : 7, "#d9d6cd", -1.6, 0.5, -0.6);
        m.box(1.5, 0.5, 1.5, "#a9a294", -1.6, 0, -0.6);
        if (near) {
          for (let i = 0; i < 3; i++) m.box(0.9, 0.7, 0.4, "#d4d4cf", -0.6 + i * 1.05, 0, 2.1);
          m.box(0.05, 3.2, 0.05, "#8b8f90", 2.4, 2.5, 0.4);
          for (let i = 0; i < 4; i++) m.box(0.9 - 0.12 * i, 0.03, 0.03, "#8b8f90", 2.4, 4.6 + i * 0.25, 0.4);
        }
      } else {
        m.at(X - 24.4, floor - 0.1, Z - 9.8, Math.PI / 2);
        m.roof(7.2, 1.5, 11, "#cbb084", 0, 0, 0, { ridge: 1, trim: 1 });
      }
    }
    m.at(...before);
    return true;
  }
  // Height of the ground or of the paving on top of it.
  function ground(x, z) {
    let h = groundH(X + x, Z + z);
    for (const [, p, top] of decks) if (top < 6 && top > h && inPoly(p, x, z)) h = top;
    return h;
  }

  function drawDeck(f, m, near) {
    const [name, p, top] = decks[f.plan - houses.length],
      turned = area(p) > 0;
    const low = top === Q,
      paving = {
        yard: brick,
        love: brick,
        north: "#a9a398",
        east: "#a7a197",
        terrace: "#c5b79d",
        cuba: "#cdbf9f",
        giuliano: "#b9ae9a",
        raffael: "#b9ae9a",
      }[name];
    flat(m, p, top, paving, name === "yard" || name === "love" ? 28 : 24);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        w = wall(m, a, b, turned);
      if (w < 0.05) return;
      // Vaulted fronts have their own wall with real openings.
      if (!i && ["cuba", "giuliano", "raffael"].includes(name)) return;
      quad(
        m,
        [-w / 2, low ? -3.4 : -0.2, 0],
        [w / 2, low ? -3.4 : -0.2, 0],
        [w / 2, top, 0],
        [-w / 2, top, 0],
        low ? "#b7a98f" : "#d2ba8c",
        8,
      );
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (low && sea(...mid) < 0.4) {
        // Coping of worn concrete, a weed line at the water, iron rings.
        m.box(w + 0.3, 0.26, 1.3, concrete, 0, top - 0.248, -0.56, { trim: 3 }); // level with the quay: people walk on it
        quad(m, [-w / 2, -1.1, 0.03], [w / 2, -1.1, 0.03], [w / 2, -0.16, 0.03], [-w / 2, -0.16, 0.03], "#5f6247", 24);
        if (near) for (let k = 0; k < w / 4; k++) m.box(0.14, 0.14, 0.04, iron, -w / 2 + 2 + k * 4, top - 0.36, 0.12);
      } else if (!low && top < 4) m.box(w + 0.1, 0.16, 0.5, pale, 0, top - 0.13, -0.18, { trim: 3 });
    });
    if (name === "yard" && near) {
      // The concrete tongues between the bricks.
      flat(m, [[-1.8, 39.6], [4.6, 34.4], [1.4, 29], [-3.4, 33.6]], top + 0.012, concrete);
      flat(m, [[16.4, 24.6], [36, 23.2], [36.4, 20.4], [17.4, 20.6]], top + 0.012, "#bdb19c");
      m.at(X, top, Z, 0);
      for (let i = 0; i < 70; i++) {
        const x = -13 + 48 * hash2(i, 3),
          z = 10 + 26 * hash2(i, 8);
        if (inPoly(yard, x, z) && !nearSlip(x, z))
          m.floor(0.3 + 1.1 * hash2(i, 1), 0.2 + 0.7 * hash2(i, 2), i % 3 ? "#9c6c5e" : "#8f7a6c", x, 0.016, z, {
            ry: i,
            trim: 3,
          });
      }
    }
    if (name === "cuba") arcade(m, near);
    if (name === "giuliano") giuliano(m, near, top);
    if (name === "raffael") raffael(m, near, top);
  }
  // Four vaults below the café terrace, with boats and nets inside.
  function arcade(m, near) {
    const { archWall, archBand } = harbourSights.parts,
      seg = near ? 14 : 7,
      H = CUBA - Q;
    const w = wall(m, cuba[0], cuba[1], area(cuba) > 0, Q),
      bw = (w - 1.6) / 4;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * bw,
        r = 1.32;
      archWall(m, x - bw / 2, x + bw / 2, -0.1, H - 0.1, -1.2, 0.32, x, r, 1.75, seg, i % 2 ? "#d6bb88" : "#cfb27d", "#b2935f");
      archBand(m, x, 1.75, r, r + 0.3, 0.32, 0.07, seg, "#dcc597");
      m.box(2 * r, 1.75 + r, 0.04, "#171512", x, 0, -1.1);
      m.box(0.42, H - 0.2, 0.16, "#dfc898", x + bw / 2, 0, 0.36, { trim: 1 });
      if (near) {
        m.box(1.5, 0.5, 0.7, ["#6b4a34", "#31506a", "#8a7a58", "#47614f"][i], x - 0.3, 0, -0.7);
        m.blob(0.4, 0.3, 0.35, "#4d6a4a", x + 0.7, 0.25, -0.6);
      }
    }
    for (const s of both) m.box(0.8, H, 0.34, "#d4b985", s * (w / 2 - 0.4), 0, 0.16, { trim: 1 });
    m.box(w + 0.3, 0.24, 0.6, pale, 0, H - 0.14, 0.2, { trim: 3 });
    // Balustrade, lamps on the piers, name boards.
    for (let i = 0; i <= 8; i++) {
      const x = (i / 8 - 0.5) * (w - 0.4);
      m.box(0.4, 1.05, 0.4, "#dcc597", x, H, 0.1, { trim: 3 });
      m.box(0.5, 0.12, 0.5, pale, x, H + 1.05, 0.1, { trim: 3 });
    }
    m.box(w - 0.4, 0.14, 0.32, pale, 0, H + 0.86, 0.1, { trim: 3 });
    for (let i = 0; i < (near ? 56 : 16); i++) {
      const x = (i / (near ? 56 : 16) - 0.5) * (w - 0.8);
      m.cyl(0.09, 0.06, 0.42, near ? 6 : 4, "#dcc597", x, H, 0.1);
      m.cyl(0.06, 0.08, 0.42, near ? 6 : 4, "#dcc597", x, H + 0.42, 0.1);
    }
    for (const [x, t, c] of [[-6.1, "CUBA", "#b03a2f"], [1.8, "BISTRO", "#3c4348"]]) {
      m.box(t.length * 0.62 + 0.5, 0.72, 0.08, "#efe9da", x, H + 0.12, 0.36, { trim: 3 });
      letters(m, t, x, H + 0.24, 0.42, 0.46, c);
    }
    // Cream sails over the tables.
    m.at(X + 5, CUBA, Z + 1, -0.18);
    for (const x of [-6.2, -0.4, 5.4]) sail(m, near, x, 0, 2.7);
    if (near)
      for (let i = 0; i < 10; i++) table(m, -8 + (i % 5) * 3.6, (i > 4 ? 1.7 : -1.6) + 0.3 * Math.sin(i * 2), i, "#6e4a33");
  }
  function sail(m, near, x, z, r, col = "#e6dcb4") {
    m.cyl(0.05, 0.05, 2.7, 6, "#d8d2c0", x, 0, z);
    const k = m.n,
      rgb = rgbOf(col),
      n = 4;
    m.room(18, 24);
    for (const s of both) {
      m.v(x, 3.15, z, ...rgb, 24);
      for (let i = 0; i <= n; i++) {
        const a = ((i + 0.5) * Math.PI) / 2;
        m.v(x + r * 1.3 * Math.cos(a), 2.45, z + r * 1.3 * Math.sin(a), ...rgb, 24);
      }
    }
    for (let i = 0; i < n; i++) {
      m.t(k, k + 2 + i, k + 1 + i);
      m.t(k + n + 2, k + n + 3 + i, k + n + 4 + i);
    }
    if (near)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * Math.PI) / 2;
        m.beam([x, 2.75, z], [x + r * 1.28 * Math.cos(a), 2.46, z + r * 1.28 * Math.sin(a)], 0.025, "#cfc7ae");
      }
  }
  function table(m, x, z, i, wood = "#7b5a3c") {
    m.box(0.8, 0.05, 0.8, i % 3 ? "#e9e2d2" : wood, x, 0.72, z);
    m.cyl(0.04, 0.04, 0.72, 5, iron, x, 0, z);
    m.box(0.44, 0.04, 0.44, iron, x, 0, z);
    for (const s of both) {
      const u = x + s * 0.72;
      m.box(0.42, 0.05, 0.42, wood, u, 0.44, z);
      m.box(0.04, 0.46, 0.42, wood, u + s * 0.2, 0.46, z);
      for (const a of both) for (const b of both) m.box(0.035, 0.44, 0.035, wood, u + a * 0.17, 0, z + b * 0.17);
    }
  }
  // Two tall vaults and a dark glazed dining room on top.
  function giuliano(m, near, top) {
    const { archWall, archBand } = harbourSights.parts,
      p = decks[f_("giuliano")][1],
      w = wall(m, p[0], p[1], area(p) > 0, T),
      H = top - T,
      seg = near ? 16 : 8;
    for (const s of both) {
      const x = s * w * 0.2,
        r = 1.42;
      archWall(m, s < 0 ? -w / 2 : 0, s < 0 ? 0 : w / 2, -0.1, H - 0.05, -1, 0.3, x, r, 1.95, seg, "#d9bf8f", "#a98a5a");
      archBand(m, x, 1.95, r, r + 0.32, 0.3, 0.06, seg, "#e4d1a6");
      m.box(2 * r, 1.95 + r, 0.04, "#1b1714", x, 0, -0.95);
      if (near) {
        m.box(1.6, 0.75, 0.6, "#3f6377", x, 0, -0.5);
        rail(m, near, x - r, x + r, 0, 0.2, 0.9);
      }
    }
    m.box(w + 0.3, 0.3, 0.6, pale, 0, H - 0.3, 0.2, { trim: 3 });
    letters(m, "SAN GIULIANO", w * 0.2, H - 0.92, 0.34, 0.36, "#5d5142");
    const d = 4.5;
    for (const [z, l] of [[0.1, w], [-d, w]]) {
      m.pane(l - 0.3, 2.35, "#26323a", 0, H + 0.5, z + 0.02, { glow: 2 });
      m.box(l, 0.5, 0.12, "#3b3029", 0, H, z);
      for (let i = 0; i <= (near ? 12 : 6); i++)
        m.box(0.1, 2.9, 0.14, "#2e2622", (i / (near ? 12 : 6) - 0.5) * (l - 0.2), H, z + 0.03);
    }
    for (const s of both) {
      m.pane(d, 2.35, "#26323a", (s * w) / 2, H + 0.5, -d / 2, { ry: (s * Math.PI) / 2, glow: 2 });
      m.box(0.12, 0.5, d, "#3b3029", (s * w) / 2, H, -d / 2);
    }
    m.box(w + 1, 0.26, d + 1.1, "#40332c", 0, H + 2.95, -d / 2, { trim: 2 });
    m.box(w + 0.5, 0.22, d + 0.6, "#a08a6c", 0, H + 3.2, -d / 2, { trim: 3 });
    if (near) for (let i = 0; i < 9; i++) m.box(0.9, 0.32, 0.3, "#7b4a36", (i / 8 - 0.5) * (w - 1.6), H + 0.02, 0.36);
  }
  // Two glazed vaults with a terrace of umbrellas on the roof.
  function raffael(m, near, top) {
    const { archWall, archBand } = harbourSights.parts,
      p = decks[f_("raffael")][1],
      w = wall(m, p[0], p[1], area(p) > 0, T),
      H = top - T,
      seg = near ? 16 : 8;
    for (const s of both) {
      const x = s * w * 0.24,
        r = 1.35;
      archWall(m, s < 0 ? -w / 2 : 0, s < 0 ? 0 : w / 2, -0.1, H - 0.05, -0.5, 0.3, x, r, 2.15, seg, "#dcc393", "#a98a5a");
      archBand(m, x, 2.15, r, r + 0.32, 0.3, 0.06, seg, "#e6d4aa");
      m.box(2 * r, 2.15 + r, 0.05, "#141a1e", x, 0, -0.42, { glow: 2 });
      for (const q of [-0.45, 0.45]) m.box(0.07, 2.5, 0.09, dark, x + q, 0, -0.36);
      m.box(2 * r, 0.09, 0.1, dark, x, 2.4, -0.36);
      letters(m, "RAFFAEL", x, 2.62, -0.33, 0.26, white);
      sail(m, near, x, 2.4, 1.5, "#efe9d8");
    }
    m.box(w + 0.3, 0.3, 0.6, pale, 0, H - 0.3, 0.2, { trim: 3 });
    rail(m, near, -w / 2, w / 2, H, 0.2, 1);
    if (near)
      for (let i = 0; i < 22; i++)
        m.blob(0.32, 0.26, 0.24, i % 3 ? "#5a7c43" : "#80995a", (i / 21 - 0.5) * (w - 0.4), H + 0.25, -0.05, { glow: 6 });
    m.at(m.x + m.ox, top, m.z + m.oz, m.ry);
    for (const x of [-4.2, 0, 4.2]) sail(m, near, x, -1.6, 1.5, "#f1ecdd");
    if (near) for (let i = 0; i < 5; i++) table(m, -4.6 + i * 2.3, -1.5, i, "#4a4038");
  }
  const f_ = name => decks.findIndex(d => d[0] === name);

  // ---------- boats ----------
  const paints = [
    ["#2b4f8c", "#2b4f8c", "#d8b23a", "#2f6fb0"], ["#f0eee8", "#f0eee8", "#2f6f9e", "#f0eee8"],
    ["#2b8f98", "#e9e6dc", "#e9e6dc", "#2b8f98"], ["#23476f", "#23476f", "#b83a32", "#e9e6dc"],
    ["#e8e5dd", "#e8e5dd", "#e8e5dd", "#c8452f"], ["#3f8f5f", "#d8b23a", "#c8452f", "#3f8f5f"],
  ];
  // kind: 0 rowing boat, 1 covered with canvas, 2 white motor boat, 3 small cruiser.
  const depth = [0.62, 0.85, 0.95, 1.25];
  function boat(m, near, kind, i) {
    const L = [3.9, 5.6, 5.9, 7.4][kind],
      B = [1.5, 1.95, 2.2, 2.6][kind],
      H = depth[kind],
      paint = paints[kind > 1 ? 1 : i % 6];
    const A = harbourSights.parts.hull(m, near, L, B, H, paint, !kind);
    if (kind === 0) {
      for (const z of [-0.27, 0, 0.24]) m.box(B * 0.86, 0.05, 0.24, "#a9794c", 0, H * 0.72, z * L);
      if (near) for (const s of both) m.beam([s * 0.3, H + 0.06, -L * 0.3], [s * 0.2, H + 0.1, L * 0.3], 0.035, "#b98f5e");
    }
    if (kind === 1) {
      // Canvas over a ridge pole.
      const col = ["#d8d6cf", "#ece9e0", "#c9b88f", "#3a6ea5", "#dcd9d0"][i % 5],
        n = near ? 7 : 4;
      for (let k = 0; k < n; k++)
        for (const s of both) {
          const p = t => {
            const z = (t - 0.44) * L * 0.94,
              b = (B / 2) * 1.05 * Math.min(1, 0.8 + t) * Math.pow(Math.max(0, 1 - t ** 3.2), 0.62),
              r = H * (0.9 + 0.25 * t * t);
            return [[s * b, r, z], [0, r + 0.62 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.9)), z]];
          };
          const [a, c] = p(k / n),
            [b, d] = p((k + 1) / n);
          quad(m, b, d, c, a, col, 24);
          quad(m, a, c, d, b, col, 24);
        }
    }
    if (kind > 1) {
      m.box(B * 0.72, 0.4, L * 0.3, "#f4f2ec", 0, H * 0.9, L * 0.1, { trim: 3, tz: 0.8 });
      m.box(B * 0.66, 0.38, 0.05, "#33444d", 0, H * 0.9 + 0.42, L * 0.2, { glow: 2, tx: 0.86 });
      m.box(B * 0.74, 0.3, L * 0.26, "#3b4a57", 0, H * 0.88, -L * 0.2);
      if (kind === 3) {
        m.box(B * 0.7, 1.05, L * 0.22, "#f4f2ec", 0, H * 0.9 + 0.3, -0.05, { tz: 0.8, trim: 3 });
        for (const s of both)
          m.pane(L * 0.17, 0.42, "#26343c", s * B * 0.35, H * 0.9 + 0.8, -0.05, { ry: (s * Math.PI) / 2, glow: 2 });
        m.pane(B * 0.56, 0.42, "#26343c", 0, H * 0.9 + 0.8, L * 0.1, { glow: 2 });
        m.box(B * 0.86, 0.08, L * 0.3, "#f4f2ec", 0, H * 0.9 + 1.34, -0.05, { trim: 3 });
      }
      if (near)
        for (const s of both)
          for (let k = Math.ceil(A.length * 0.5); k < A.length - 2; k++)
            m.beam(
              [s * A[k][4][0] * 0.9, A[k][4][1] + 0.42, A[k][4][2]],
              [s * A[k + 1][4][0] * 0.9, A[k + 1][4][1] + 0.42, A[k + 1][4][2]],
              0.018,
              "#c9ced0",
            );
    }
    if (kind && i % 4) {
      m.box(0.36, 0.62, 0.4, "#23282c", 0, H * 0.8, -L * 0.46, { trim: 3 });
      m.box(0.12, 0.9, 0.16, "#3a4044", 0, -0.1, -L * 0.47);
    }
    if (near) {
      m.beam([0, H * 1.1, L * 0.6], [0.15, -0.1, L * 0.78], 0.012, "#cfc7b2");
    }
  }
  function moor(x, z, ry, kind, i) {
    W3D.put(
      X + x,
      Z + z,
      m => boat(m, true, kind, i),
      m => boat(m, false, kind, i),
      // The boards lie at 0.4 of the depth of the hull, so the inside stays dry.
      { y: SEA_Y - 0.3 * depth[kind], ry, afloat: "z" },
    );
  }

  // ---------- quay furniture ----------
  const lantern = (m, near) => {
    m.cyl(0.16, 0.1, 0.5, near ? 9 : 5, iron);
    m.cyl(0.06, 0.045, 3, near ? 8 : 5, iron, 0, 0.5);
    m.cyl(0.09, 0.09, 0.1, 7, iron, 0, 2.3);
    m.box(0.62, 0.04, 0.04, iron, 0, 3.05);
    m.cyl(0.1, 0.19, 0.46, 6, "#f6e3b4", 0, 3.55, 0, { glow: NIGHT });
    m.cyl(0.25, 0.05, 0.24, 6, iron, 0, 4.01);
    m.blob(0.05, 0.09, 0.05, iron, 0, 4.28, 0, { rough: 0 });
    if (near)
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        m.beam([0.1 * Math.cos(a), 3.55, 0.1 * Math.sin(a)], [0.2 * Math.cos(a), 4.02, 0.2 * Math.sin(a)], 0.013, iron);
      }
  };
  function bench(x, z, ry, col = "#6b4a36", y = Q) {
    W3D.put(
      X + x,
      Z + z,
      m => {
        for (const s of both) {
          m.box(0.06, 0.44, 0.5, iron, s * 0.75);
          m.beam([s * 0.75, 0.42, -0.2], [s * 0.75, 0.92, -0.32], 0.03, iron);
        }
        for (let i = 0; i < 4; i++) {
          m.box(1.8, 0.04, 0.1, col, 0, 0.43, -0.17 + i * 0.13);
          if (i < 3) m.box(1.8, 0.1, 0.035, col, 0, 0.54 + i * 0.13, -0.24 - 0.03 * i);
        }
      },
      null,
      { y, ry },
    );
    W3D.block(X + x, Z + z, 1.8, 0.55, ry, y - 0.2, y + 0.8, false);
    W3D.seats(X + x, Z + z, y + 0.47, ry, [[-0.42, -0.05, 0], [0.42, -0.05, 0]]);
  }
  function planter(x, z, i, y = Q) {
    W3D.put(
      X + x,
      Z + z,
      (m, near = true) => {
        m.box(0.74, 0.78, 0.74, white, 0, 0, 0, { trim: 3, tx: 1.06, tz: 1.06 });
        for (let k = 0; k < (near ? 7 : 2); k++)
          m.blob(
            0.17,
            0.42 + 0.2 * hash2(i, k),
            0.17,
            k % 2 ? "#6f8a4a" : "#55703c",
            0.2 * Math.cos(k * 2.3),
            1,
            0.2 * Math.sin(k * 2.3),
            { glow: 6 },
          );
        if (near)
          for (let k = 0; k < 5; k++)
            m.blossom(0.24 * Math.cos(k * 1.7), 1.36 + 0.1 * (k % 3), 0.24 * Math.sin(k * 1.7), 0.22, "#c8452f");
      },
      m => {
        m.box(0.76, 0.78, 0.76, white, 0, 0, 0, { trim: 3 });
        m.blob(0.34, 0.42, 0.34, "#607c44", 0, 1, 0, { glow: 6 });
      },
      { y, ry: i },
    );
    W3D.block(X + x, Z + z, 0.76, 0.76, i, y - 0.2, y + 0.9, false);
  }
  function ashore(x, z, ry, kind, i) {
    // Laid up on limestone blocks and short timbers.
    const lift = 0.62;
    const base = (m, near) => {
      for (const v of [-1.5, 1.3]) for (const s of both) m.box(0.5, lift + 0.05, 0.4, "#cdb68c", s * 0.42, 0, v, { trim: 1 });
      if (near) for (const v of [-1.5, 1.3]) m.box(1.9, 0.12, 0.18, "#7b5b3e", 0, lift - 0.05, v);
    };
    const all = near => m => {
      base(m, near);
      const { x: u, z: v, y, ry: r } = m;
      m.at(u + m.ox, y + lift, v + m.oz, r);
      boat(m, near, kind, i);
      m.at(u + m.ox, y, v + m.oz, r);
    };
    W3D.put(X + x, Z + z, all(true), all(false), { y: Q, ry });
    W3D.block(X + x, Z + z, 1.9, [3.9, 5.6, 5.9, 7.4][kind], ry, Q - 0.2, Q + 1.7);
  }
  function flight(x, z, ry, width, n, top, rise, run, col = "#cbb68f") {
    // Steps going down along local +z from the edge at (x,z).
    W3D.put(
      X + x,
      Z + z,
      (m, near = true) => {
        for (let j = 0; j < n; j++) {
          m.box(width, rise * (n - j) + 0.1, run + 0.02, col, 0, -rise * n - 0.1, run * (j + 0.5), { trim: 3 });
          if (near) m.box(width, 0.03, 0.05, pale, 0, -rise * j - 0.02, run * (j + 1) - 0.02);
        }
      },
      m => {
        for (let j = 0; j < n; j += 2)
          m.box(width, rise * (n - j) + 0.1, run * 2, col, 0, -rise * n - 0.1, run * (j + 1), { trim: 3 });
      },
      { y: top - rise, ry },
    );
    for (let j = 0; j < n; j++) {
      const [a, b] = turn(0, run * (j + 0.5), ry);
      W3D.tread(X + x + a, Z + z + b, width, run + 0.03, ry, top - rise * (j + 1));
    }
  }
  // Coast road side: retaining wall, footway behind it, piers and railing.
  function parapet(line) {
    const [a, b] = line,
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[0] - a[0]) / len,
      v = (b[1] - a[1]) / len,
      n = Math.round(len / 2.05),
      ry = Math.atan2(-v, u);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * len,
        w = len / n,
        x = a[0] + u * t,
        z = a[1] + v * t,
        y = road(x, z);
      // Local +z points to the water here.
      const l = road(x - (u * w) / 2, z - (v * w) / 2) - y,
        r = road(x + (u * w) / 2, z + (v * w) / 2) - y;
      W3D.put(
        X + x,
        Z + z,
        (m, near = true) => {
          quad(m, [-w / 2, Q - y - 0.2, 0], [w / 2, Q - y - 0.2, 0], [w / 2, r + 0.1, 0], [-w / 2, l + 0.1, 0], "#d6bd8c", 8);
          quad(m, [-w / 2, l, -4.7], [-w / 2, l + 0.02, 0.1], [w / 2, r + 0.02, 0.1], [w / 2, r, -4.7], "#c0a79a", 24);
          if (near)
            for (let k = 0; k < 4; k++)
              quad(
                m,
                [-w / 2 + 0.02, l + 0.03, -3.6 + k * 0.86],
                [-w / 2 + 0.02, l + 0.03, -2.8 + k * 0.86],
                [w / 2 - 0.02, r + 0.03, -2.8 + k * 0.86],
                [w / 2 - 0.02, r + 0.03, -3.6 + k * 0.86],
                k % 2 ? "#b78f84" : "#c9b49e",
                24,
              );
          m.box(w + 0.04, 0.26, 0.42, pale, 0, (l + r) / 2 + 0.02, -0.05, { trim: 3 });
          // White panels where the old openings in the wall were closed.
          if (i % 2 && y - Q > 1.6) m.box(1, 1.5, 0.05, "#e8e0cc", 0, Q - y + 0.1, 0.02, { trim: 3 });
          if (i % 2 === 0) {
            m.box(0.42, 1.05, 0.42, "#dcc597", -w / 2, l + 0.1, -0.05, { trim: 3 });
            m.box(0.54, 0.14, 0.54, pale, -w / 2, l + 1.15, -0.05, { trim: 3 });
          }
          for (const h of near ? [0.45, 1.15] : [1.15]) m.beam([-w / 2, l + h, -0.05], [w / 2, r + h, -0.05], 0.045, iron);
          for (let k = 0; k < (near ? 12 : 3); k++) {
            const q = (k + 0.5) / (near ? 12 : 3);
            m.box(0.022, 0.86, 0.022, iron, (q - 0.5) * w, lerp(l, r, q) + 0.28, -0.05);
          }
          if (i % 6 === 4) harbourSights.parts.twinLamp(m, near, -w / 2, l + 1.29, -0.05);
        },
        undefined,
        { y, ry },
      );
      if (i % 6 === 4) W3D.streetLamp(X + x - (u * w) / 2, y + l + 4.6, Z + z - (v * w) / 2, { twin: [.94 * u, .04, .94 * v] });
      W3D.block(X + x, Z + z, w + 0.05, 0.3, ry, Q - 1, y + 1.2, false);
      // The footway leans with the road, like the flags drawn on it.
      // It is as deep as the ground behind the wall needs to come back up to the road.
      const [p, q] = turn(0, -2.35, ry);
      W3D.ramp(X + x + p, Z + z + q, w + 0.05, 4.7, ry, y + (l + r) / 2 + 0.03, (r - l) / w, 0);
      W3D.block(X + x + p, Z + z + q, w + 0.05, 4.6, ry, Q - 1, y + Math.min(l, r), false); // nobody walks in under it
    }
  }
  function build() {
    parapet(wallEast);
    // Steps from the coast road, between the two walls, down to the yard.
    {
      const [a, b] = wallTop,
        w = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ry = Math.atan2(a[1] - b[1], b[0] - a[0]),
        x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2,
        top = road(x, z);
      flight(x, z, ry, w - 0.7, 15, top + 0.02, (top + 0.02 - Q) / 15, 0.31, "#c9b48e");
      W3D.put(
        X + x,
        Z + z,
        (m, near = true) => {
          quad(m, [-w / 2, 0, -4.7], [-w / 2, 0, 0.05], [w / 2, 0, 0.05], [w / 2, 0, -4.7], "#c0a79a", 24);
          for (const s of both) {
            m.beam([s * w * 0.46, 1, 0], [s * w * 0.46, 1 - (top - Q), 4.7], 0.045, iron);
            for (let j = 0; j < (near ? 16 : 4); j++) {
              const t = j / (near ? 16 : 4);
              m.box(0.024, 1, 0.024, iron, s * w * 0.46, -(top - Q) * t, 4.7 * t);
            }
            m.box(0.3, top - Q + 0.1, 4.6, "#d6bd8c", s * (w / 2 - 0.1), -(top - Q), 2.3, { trim: 1, tz: 1 });
          }
        },
        undefined,
        { y: top + 0.02, ry },
      );
      const [p, q] = turn(0, -2.35, ry);
      W3D.mass(X + x + p, Z + z + q, w, 4.7, ry, Q - 1, top + 0.02);
    }
    // Terrace to quay, and yard to terrace.
    flight(41.8, 9.9, 0, 3.2, 6, T, (T - Q) / 7, 0.33);
    flight(18, 5.2, -Math.PI / 2 + 0.05, 2.6, 6, T, (T - Q) / 7, 0.33);
    flight(86.5, 10.5, 0.03, 2.6, 6, T, (T - Q) / 7, 0.33);
    // Slipways: a concrete slope with timber skids, down into the water.
    for (const [n, s] of slips.entries()) {
      const top = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2],
        foot = [(s[2][0] + s[3][0]) / 2, (s[2][1] + s[3][1]) / 2],
        len = Math.hypot(foot[0] - top[0], foot[1] - top[1]),
        ry = Math.atan2(foot[0] - top[0], foot[1] - top[1]);
      const y = t => lerp(Q, -1.5, t),
        half = t =>
          lerp(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), Math.hypot(s[2][0] - s[3][0], s[2][1] - s[3][1]), t) / 2 + 0.5;
      W3D.put(
        X + top[0],
        Z + top[1],
        (m, near = true) => {
          const k = near ? 8 : 3;
          for (let i = 0; i < k; i++) {
            const a = i / k,
              b = (i + 1) / k;
            quad(
              m,
              [half(a), y(a) - Q, a * len],
              [-half(a), y(a) - Q, a * len],
              [-half(b), y(b) - Q, b * len],
              [half(b), y(b) - Q, b * len],
              y(b) < -0.2 ? "#7d7a5e" : i % 2 ? concrete : "#b9ad98",
              24,
            );
          }
          if (near)
            for (let i = 1; i < 14; i++) {
              const t = i / 16;
              m.box(1.9, 0.1, 0.16, "#6f543c", ((i % 2) - 0.5) * 0.2, y(t) - Q, t * len);
            }
        },
        undefined,
        { y: Q, ry },
      );
      for (let i = 0; i < 12; i++) {
        const t = (i + 0.5) / 12,
          [a, b] = turn(0, t * len, ry);
        W3D.plat(X + top[0] + a, Z + top[1] + b, 2 * half(t), len / 12 + 0.05, ry, y(t));
      }
    }
    // Lamps along the edge of the quay.
    for (const [x, z] of [
      [-19.6, 57.5], [-11.4, 48.6], [-2.6, 39.4], [3.6, 33.6], [16.6, 25.4], [26.6, 24.6], [36, 24], [45, 14.7], [55, 14.8],
      [66, 15.1], [78, 15.3], [105, 20.8], [117, 20.8], [128, 24.6], [139, 33.4], [149, 44], [163, 48.6], [178, 54],
    ]) {
      W3D.put(
        X + x,
        Z + z,
        m => lantern(m, true),
        m => lantern(m, false),
        { y: Q },
      );
      W3D.round(X + x, Z + z, 0.17, 3.5, Q);
      W3D.streetLamp(X + x, Q + 3.7, Z + z);
    }
    for (const [x, z, ry, c] of [
      [-13.6, 45.4, 0.75, "#c4392f"], [-10.6, 42.8, 0.75, "#e08a2e"], [-7.4, 39.9, 0.75, "#e2b93a"],
      [-17.8, 50.6, 1.1, "#c4392f"], [-21.6, 58, 1.2, "#4d6fa3"], [21, 22, 0], [27, 21.6, 0], [33, 21.2, 0], [48, 11.2, 0],
      [53, 11.2, 0], [61, 11.2, 0], [70, 11.3, 0], [112, 18.6, 0], [121, 20.4, -0.4], [133, 27, -0.6], [143, 37, -0.9],
    ])
      bench(x, z, ry, c);
    for (const [i, [x, z]] of [
      [-6.6, 37.4], [-4.4, 38], [-2.2, 38.2], [-9.6, 40.6], [108, 19.6], [125, 23], [137, 30.6], [147, 41.6], [58, 14.4],
      [74, 14.6],
    ].entries())
      planter(x, z, i);
    // Iron bollards between the setts and the paler strip at the water.
    for (let i = 0; i < 16; i++) {
      const t = i / 15,
        x = lerp(104, 150, t),
        z = lerp(17, 40, t ** 1.45);
      if (!inPoly(north, x, z) && !inPoly(east, x, z)) continue;
      W3D.put(
        X + x,
        Z + z,
        (m, near = true) => {
          m.cyl(0.13, 0.09, 0.86, near ? 8 : 5, iron);
          m.blob(0.11, 0.12, 0.11, iron, 0, 0.95, 0, { rough: 0 });
          m.cyl(0.13, 0.13, 0.07, near ? 8 : 5, iron, 0, 0.7);
        },
        undefined,
        { y: Q },
      );
      W3D.round(X + x, Z + z, 0.13, 1, Q);
    }
    // Boats laid up in the yard, on the pier and on the terrace.
    for (const [i, [x, z, ry, k]] of [
      [-5.6, 30.4, 0.5, 3], [-9.2, 33.6, 0.62, 2], [-1.6, 12.6, 0.12, 1], [3.2, 12.8, -0.1, 0], [7.4, 14.6, 0.3, 1],
      [24.6, 16, 1.5, 0], [30.4, 16.4, 1.66, 1], [34.4, 21.4, 0.1, 0], [-7.6, 16.4, 0.3, 0], [85, 13.4, 1.5, 0],
      [104.4, 14.6, 1.2, 2], [160.4, 42.6, 1.05, 1], [172, 49.2, 1, 0],
    ].entries())
      ashore(x, z, ry, k, i);
    W3D.kit("luzzu", X + 10.2, Z + 11.4, { y: Q + 0.1, ry: 1.9, s: 1.1 });
    // Boats on the water, lying roughly with the breeze.
    let i = 0;
    const near = [
      [8, 38, 0.4, 0], [13.6, 29.6, 0.1, 1], [20.6, 28.4, 1.5, 1], [27, 28.6, 1.45, 0], [33.6, 28.2, 1.6, 2], [41, 20.4, 1.6, 1],
      [47.6, 19.4, 1.5, 0], [56, 19.4, 1.62, 2], [63.5, 19.8, 1.5, 1], [71, 20.2, 1.6, 3], [79, 20.6, 1.5, 0],
      [84, 24.4, 0.2, 1], [105, 28, 0.9, 2], [113, 25.6, 1.4, 1], [121, 28.4, 1.2, 0], [130, 33.4, 0.9, 3], [137, 40.4, 0.6, 1],
      [146, 49.6, 1.2, 2], [-1, 48, 0.7, 0], [-11.4, 55.4, 0.6, 1], [-16.4, 64.4, 0.35, 0], [-17.8, 74, 0.2, 1],
      [-10, 82.4, 1.2, 0], [4, 83.6, 1.3, 1], [18, 76, 1.1, 2], [33, 71.4, 1.5, 1], [47, 72.6, 1.8, 0], [60, 77, 1.9, 1],
      [74, 84.6, 2.1, 2], [90, 94, 2.1, 0],
    ];
    for (const [x, z, ry, k] of near) if (malta.distance(X + x, Z + z) < -1.5) moor(x, z, ry, k, i++);
    for (let k = 0; k < 90 && i < 72; k++) {
      const x = 2 + 190 * hash2(k, 91),
        z = 36 + 56 * hash2(k, 17) + x * 0.12;
      if (malta.distance(X + x, Z + z) > -9 || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 8.5)) continue;
      spots.push([x, z]);
      if (hash2(k, 5) < 0.2) W3D.kit("luzzu", X + x, Z + z, { ry: 0.6 + hash2(k, 7), s: 1.21, solid: false, afloat: "x" });
      else moor(x, z, 0.5 + 1.1 * hash2(k, 7), [0, 1, 1, 2, 2, 3][Math.floor(hash2(k, 23) * 6)], i);
      i++;
    }
    for (let k = 0; k < 34; k++) {
      const x = 5 + 150 * hash2(k, 61),
        z = 32 + 48 * hash2(k, 63);
      if (malta.distance(X + x, Z + z) < -5)
        W3D.put(
          X + x,
          Z + z,
          m => m.blob(0.19, 0.25, 0.19, ["#f2efe6", "#e8743a", "#f2efe6", "#d8b23a", "#3b6ea0"][k % 5], 0, 0.05, 0, { rough: 0 }),
          null,
          { y: SEA_Y, afloat: "x" },
        );
    }
    // Tables on the terrace and at the edge of the promenade.
    for (let k = 0; k < 30; k++) {
      const x = [46.5, 49, 51.5, 54, 56.5, 59.4, 62, 64.6, 67.4, 70, 72.8, 75.4, 78][k % 13],
        z = 8.9 - (k > 12 ? 1.6 : 0) + (x > 58 ? 0.2 : 0);
      if (k > 25 || (x > 58 && k > 12)) continue;
      W3D.put(X + x, Z + z, m => table(m, 0, 0, k, ["#5b4636", "#3f5b6b", "#7b5a3c"][k % 3]), null, { y: T, ry: 0.1 * (k % 5) });
      W3D.round(X + x, Z + z, 0.55, 0.8, T);
      W3D.seats(X + x, Z + z, T + 0.49, 0.1 * (k % 5), [[-0.75, 0, Math.PI / 2], [0.75, 0, -Math.PI / 2]]);
    }
    for (const [x, z] of [[60.5, 8.8], [66, 9], [71.5, 9.1], [77, 9.4], [22, 6.6], [31, 7.2]])
      W3D.put(X + x, Z + z, (m, near = true) => sail(m, near, 0, 0, 1.35, x < 40 ? "#e6dcb4" : "#f0eadb"), undefined, { y: T });
    // The palm at the corner of San Giuliano and a clipped hedge of oleander.
    W3D.kit("palm_a", X + 38.6, Z + 3.4, { y: T, s: 1.15 });
    for (const [x, z] of [[39.4, 7.6], [44.2, 7.4]])
      planter(x, z, x, T);
    fisherman(104, 18.6);
    lane();
  }
  const spots = [];
  // The man and the cat waiting for his catch, in bronze on the quay.
  function fisherman(x, z) {
    W3D.put(
      X + x,
      Z + z,
      (m, near = true) => {
        const b = "#5a4a36",
          d = "#46392a";
        m.box(1.5, 0.42, 0.8, "#cbb58c", 0, 0, 0, { trim: 1 });
        m.blob(0.24, 0.36, 0.19, b, 0, 0.86, 0);
        m.blob(0.14, 0.17, 0.15, b, 0, 1.36, 0.04, { rough: 0 });
        m.cyl(0.2, 0.13, 0.09, near ? 10 : 6, d, 0, 1.46, 0.02);
        for (const s of both) {
          m.beam([s * 0.13, 0.62, 0.05], [s * 0.17, 0.6, 0.48], 0.1, d);
          m.beam([s * 0.17, 0.6, 0.48], [s * 0.17, 0.1, 0.54], 0.085, d);
          m.beam([s * 0.24, 1.08, 0.03], [s * 0.27, 0.84, 0.27], 0.075, b);
          m.beam([s * 0.27, 0.84, 0.27], [s * 0.06, 0.84, 0.44], 0.065, b);
        }
        m.beam([0.06, 0.84, 0.44], [-0.5, 1.7, 1.9], 0.022, d);
        m.blob(0.1, 0.12, 0.17, d, 0.56, 0.54, 0.12);
        m.blob(0.075, 0.075, 0.075, d, 0.56, 0.7, 0.27, { rough: 0 });
        for (const s of both) m.beam([0.56 + s * 0.04, 0.74, 0.26], [0.56 + s * 0.05, 0.83, 0.26], 0.022, d);
        m.beam([0.56, 0.5, -0.03], [0.66, 0.68, -0.2], 0.025, d);
      },
      undefined,
      { y: Q, ry: 0.2 },
    );
    W3D.block(X + x, Z + z, 1.5, 0.8, 0.2, Q - 0.2, Q + 1.4, false);
  }
  // Red bands beside the stone setts of the lane behind the café.
  function lane() {
    for (let i = 0; i < 22; i++) {
      const t = (i + 0.5) / 22,
        x = lerp(-3, 33, t),
        z = -8.3 + 0.152 * (x + 9),
        ry = -0.151,
        g = (u, v) => {
          const [a, b] = turn(u, v, ry);
          return groundH(X + x + a, Z + z + b);
        },
        y = g(0, 0);
      W3D.put(
        X + x,
        Z + z,
        m => {
          for (const s of both)
            quad(
              m,
              [-0.84, g(-0.84, s * 1.25 + 0.42) - y + 0.035, s * 1.25 + 0.42],
              [0.84, g(0.84, s * 1.25 + 0.42) - y + 0.035, s * 1.25 + 0.42],
              [0.84, g(0.84, s * 1.25 - 0.42) - y + 0.035, s * 1.25 - 0.42],
              [-0.84, g(-0.84, s * 1.25 - 0.42) - y + 0.035, s * 1.25 - 0.42],
              i % 2 ? "#a5382f" : "#98322b",
              24,
            );
        },
        null,
        { y, ry },
      );
    }
  }
  // Paving lies above the terrain here, so arrivals look for it.
  const here = (x, z) => x > X - 45 && x < X + 210 && z > Z - 14 && z < Z + 165;
  return { here, bed, level, prepare, lots, draw, build };
})();
