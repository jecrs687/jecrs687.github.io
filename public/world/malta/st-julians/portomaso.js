// Portomaso: the marina with its quays and moles, the terraced flats, the tower and the offices beside it, the Hilton
// with its garden and the Laguna. Plan coordinates are game metres. Outlines come from OpenStreetMap (December 2026) and
// the 2018 aerial survey, heights above the sea from its laser data, façades from open photographs. docs/PORTOMASO.md
// lists the sources and says what is an estimate.
"use strict";
const portomaso = (() => {
  const { ring, fan } = stJuliansSights.parts,
    { quad, area, slab, letters } = spinola.parts;
  const both = [-1, 1];
  const Q = 1.4, // the quays
    HEAD = 2.6, // the round head of the breakwater
    PLAZA = 7.4,
    LOWER = 3; // the two squares below the arch
  const cream = "#ecd9b0",
    pale = "#f1e6cc",
    stone = "#e3d2aa",
    iron = "#33383b",
    glass = "#43545e",
    dark = "#4a3d2f",
    clay = "#dd8a50",
    white = "#efece4",
    green = ["#4a6a34", "#5b7a3c", "#3f5c2f"];

  // ---------- plan ----------
  // Inside this line the measured ground holds. Outside it passes into the coarse heights of the map.
  const SITE = [
    [40830, 19692], [40895, 19692], [40922, 19640], [40962, 19628], [41030, 19665], [41075, 19705], [41068, 19775],
    [41085, 19792], [41125, 19792], [41150, 19850], [41152, 19925], [41136, 20005], [41130, 20030], [40990, 20040],
    [40960, 20000], [40935, 19990], [40870, 19985], [40800, 19985], [40790, 19890], [40797, 19830], [40806, 19790],
    [40822, 19735],
  ],
    FADE = 44;
  const basin = [
    [40945, 19798.8], [40945, 19786], [40957.6, 19786], [40957.6, 19798.8], [40960.1, 19801.1], [40959.6, 19815.3],
    [40989.1, 19844.3], [41022, 19843.9], [41022.2, 19850.5], [41023.5, 19852.9], [41026, 19854], [41028.5, 19852.9],
    [41029.9, 19850.5], [41030, 19843.8], [41041.1, 19843.6], [41062.5, 19825], [41069.6, 19773.6], [41084, 19762],
    [41130, 19762], [41131, 19790], [41105.1, 19802.1], [41101.1, 19801.4], [41098.2, 19801.9], [41095.4, 19803.7],
    [41093.4, 19806.4], [41092.6, 19809.8], [41093.4, 19813.8], [41099.6, 19821.4], [41098, 19839.3], [41071.6, 19861.7],
    [41070.3, 19863.5], [41070.4, 19865.7], [41071.7, 19867.8], [41074.1, 19868.4], [41076.4, 19867.6], [41089.1, 19856.5],
    [41125.2, 19898.9], [41123.6, 19921.8], [41102.1, 19940.2], [41081.2, 19938.7], [41044.3, 19895.9], [41056, 19884.8],
    [41057.2, 19882.6], [41056.7, 19880.3], [41054.6, 19878.7], [41052.7, 19878.8], [41051.1, 19879.5], [41045.1, 19884.3],
    [41030.1, 19884.2], [41030, 19877.6], [41028.9, 19875.6], [41027.3, 19874.3], [41025.3, 19874.3], [41023.3, 19875.4],
    [41022.3, 19877.4], [41022.4, 19884.3], [40991, 19885.4], [40984, 19878.8], [40963.3, 19879.2], [40944.7, 19898.2],
    [40918.7, 19898.6], [40895, 19874.8], [40894.9, 19849.5],
  ];
  const from = (a, b) => basin.slice(basin.findIndex(p => p[0] === a), basin.findIndex(p => p[0] === b) + 1);
  // The inner edge of the quays, where walls, planting and steps begin.
  const backWest = [
    [41034.5, 19893], [41024, 19891.5], [40988, 19891.5], [40981, 19886.5], [40966, 19887], [40948.5, 19906], [40914.5, 19906],
    [40886.5, 19879], [40886.5, 19846], [40921, 19811.5], [40926, 19806.5], [40926, 19796], [40945, 19792],
  ],
    backNorth = [
      [41062, 19772], [41056, 19820], [41037, 19836.5], [40993, 19837], [40969, 19813], [40967, 19797], [40963, 19791],
      [40957.6, 19791],
    ],
    backEast = [
      [41114, 19836], [41110, 19838], [41110, 19872], [41132.5, 19899], [41131, 19927], [41106, 19946.5], [41079, 19945.5],
      [41034.5, 19893],
    ];
  // Flat ground with solid sides: [name, outline, top above the sea].
  const decks = [
    ["quay west", [...from(41045.1, 40894.9), [40945, 19798.8], ...backWest.toReversed()], Q],
    ["quay north", [...from(40957.6, 41069.6), ...backNorth].filter(([, z]) => z > 19790 || z < 19780), Q],
    ["quay east", [...from(41098, 41045.1), ...backEast.toReversed()], Q],
    ["bridge", [[40944.6, 19794], [40958, 19794], [40958, 19798.8], [40944.6, 19798.8]], Q],
    ["head", [...from(41105.1, 41099.6), [41099, 19836], [41113.5, 19835], [41110, 19816], [41109.2, 19808.6], [41107.9, 19804.6]], HEAD],
    ["mole", [[41110, 19838], [41114, 19836], [41115.7, 19849], [41135.3, 19888], [41133.5, 19899], [41110, 19872]], 6.6],
    ["podium", [[40823.5, 19793.5], [40834, 19789.5], [40838, 19792], [40836, 19800], [40832, 19804], [40825.5, 19804.5]], 18.4],
    ["plaza", [[40858, 19855.5], [40866, 19855.5], [40866, 19868.5], [40858, 19868.5]], PLAZA],
    ["landing", [[40843.1, 19855.4], [40851, 19855.4], [40851, 19868.6], [40843.1, 19868.6]], 11.4],
    ["kiosk", [
      [40924.4, 19788], [40937, 19786], [40943.8, 19783.5], [40944.6, 19792.1], [40926, 19796], [40926, 19806.5], [40924.4, 19808],
    ], Q],
    ["lower", [[40873.5, 19851], [40881, 19851], [40884, 19856], [40884, 19868], [40881, 19873], [40873.5, 19873]], LOWER],
  ];
  const lagoon = [
    [41067, 19947.5], [41103, 19947.5], [41103.5, 19974], [41078, 19976.5], [41074, 19982], [41067, 19977],
  ];
  // Pools in the gardens: [outline, colour].
  const pools = [
    [[
      [41008.9, 19718.9], [41017, 19720], [41022.3, 19716.6], [41026.7, 19722.6], [41027.7, 19729.3], [41025.6, 19735.4],
      [41021, 19740], [41020.8, 19743.6], [41022.2, 19749.2], [41013.5, 19749.8], [41005.8, 19757.1], [41006.1, 19763.4],
      [40999.5, 19761.4], [40995.6, 19756.9], [40995.3, 19750.1], [40998.3, 19744.6], [41002.1, 19739.7], [41002.4, 19734.1],
      [40998.9, 19729.3], [40993.2, 19724.9], [40992.2, 19719.5], [40993.7, 19715.9], [40998.8, 19713.3], [41003.6, 19713.7],
    ], "#5cc4dc"],
    [[
      [40996.7, 19671.8], [41015.2, 19684.9], [41006.2, 19697.4], [40999.8, 19692.8], [41000.4, 19689], [40998.5, 19687],
      [40995.6, 19686.6], [40993.8, 19688], [40988.1, 19684],
    ], "#4fbcd8"],
    [[[41026.3, 19951.3], [41027.7, 19958.3], [41031.6, 19957.5], [41030.2, 19950.5]], "#58bfd6"],
    [[[41028.4, 19960.2], [41028.3, 19968.5], [41032.3, 19968.5], [41032.4, 19960.2]], "#58bfd6"],
    [[[41029, 19970], [41031.3, 19969.4], [41032.8, 19975.3], [41030.4, 19975.9]], "#3f9fb6"],
    [[[41030.4, 19980.4], [41034.2, 19980.4], [41034.2, 19986.3], [41030.5, 19986.3]], "#58bfd6"],
    [[[41031.4, 19989.7], [41034.2, 19989.6], [41034.4, 19995.4], [41031.6, 19995.5]], "#58bfd6"],
  ];
  // The forecourt of the hotel.
  const COURT = [
    [40895, 19745], [40910, 19740], [40932, 19737], [40946, 19750], [40958, 19764], [40944, 19776], [40930, 19783],
    [40914, 19781], [40900, 19783], [40880, 19779], [40893, 19762],
  ];
  // Flights of steps: middle of the top step, middle of the lowest, width, height of both ends, landings on the way.
  const flights = [
    [[40837.6, 19862], [40843.1, 19862], 3.3, 14.4, 11.4],
    [[40851, 19862], [40858, 19862], 5.6, 11.4, PLAZA],
    [[40866, 19862], [40873.5, 19862], 10, PLAZA, LOWER],
    [[40884, 19862], [40886.8, 19862], 12, LOWER, Q],
    [[40898.8, 19937], [40909.3, 19908], 3.6, 15.9, Q],
    [[40955.4, 19937.5], [40947, 19908.5], 3.4, 15, Q],
    [[40922.6, 19781], [40922.6, 19807.5], 3, 18.6, Q],
    [[41021.4, 19825], [41021.4, 19838], 3.2, 13, Q],
    [[41104, 19835], [41104, 19838.6], 5, HEAD, Q],
  ];
  const outline = pts => {
    const xs = pts.map(p => p[0]),
      zs = pts.map(p => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  };
  const boxes = new Map();
  const within = (pts, x, z, extra = 0) => {
    let b = boxes.get(pts);
    if (!b) boxes.set(pts, (b = outline(pts)));
    return x >= b.x0 - extra && x <= b.x1 + extra && z >= b.z0 - extra && z <= b.z1 + extra;
  };
  const inside = (pts, x, z) => within(pts, x, z) && inPoly(pts, x, z);
  const away = (pts, x, z) => {
    let best = 1e9;
    for (let i = 0; i < pts.length; i++) best = Math.min(best, segDist(x, z, pts[i], pts[(i + 1) % pts.length]));
    return best;
  };
  // Along and across a flight, and how high its steps stand there.
  function onFlight([a, b, w, y0, y1], x, z, extra = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l,
      v = ((z - a[1]) * (b[0] - a[0]) - (x - a[0]) * (b[1] - a[1])) / l;
    return Math.abs(v) < w / 2 + extra && u > -extra && u < l + extra ? lerp(y0, y1, clamp(u / l, 0, 1)) : null;
  }
  // The lowest walls of the terraced houses on the quays.
  const terraceWalls = [
    [[40920, 19809], [40876.5, 19846.5], [40866, 19846]],
    [[40866, 19881], [40880, 19882.5], [40907.5, 19909.5]],
    [[40913, 19912.5], [40944.5, 19912.5]],
    [[40954, 19910.5], [40967, 19895.5], [40991, 19895.5]],
  ];
  const nearLine = (line, x, z) => Math.min(...line.slice(1).map((p, i) => segDist(x, z, line[i], p)));
  // Exact height of the ground inside the site, null elsewhere. It steps down behind the face of a quay: the paving hides it.
  function bed(x, z) {
    if (!within(SITE, x, z) || !inPoly(SITE, x, z)) return null;
    const survey = portomasoGround.at(x, z);
    if (survey === null) return null;
    if (inside(basin, x, z)) return -3.6;
    if (inside(lagoon, x, z)) return away(lagoon, x, z) > 1 ? -1.5 : -0.3;
    for (const f of flights) {
      const y = onFlight(f, x, z, -0.6); // the ground has a point every 2 m: at the edge it would show beside the steps
      if (y !== null) return y - 0.5;
    }
    // The wall of the terrace over the shopping entrance rises straight from the pavement.
    if (x < 40827.6 && x > 40816 && z > 19790 && z < 19804.4) return Math.min(survey, 13.5);
    // Beside the steps of the gate the ground stays below its walls and beds.
    if (x > 40838 && x < 40858 && Math.abs(z - 19862) < 6.9) return (x < 40843.1 ? lerp(TOP, LANDING, (x - 40837.6) / 5.5) : x < 40851 ? LANDING : lerp(LANDING, PLAZA, (x - 40851) / 7)) - 0.6;
    for (const [, pts, top] of decks)
      if (inside(pts, x, z)) return top > HEAD || away(basin, x, z) > 1.2 ? top - 0.2 : -3.6;
    if (under(x, z)) return Q - 0.2;
    // The survey blurs the terraced houses into the ground before them.
    if (terraceWalls.some(line => nearLine(line, x, z) < 2.6)) return Math.min(survey, Q + 0.12);
    if (inside(COURT, x, z)) return Math.max(survey, 18.5);
    if (x > 41100 && z < 19935 && survey < 0.4) return -3; // the open sea behind the breakwater
    for (const [pts] of pools) if (inside(pts, x, z)) return survey - 0.6;
    if (x > 40829 && x < 40838 && z > 19854 && z < 19870) return TOP;
    return Math.max(survey, x > 41030 && z > 19790 ? 0.9 : 1.2);
  }
  function level(x, z, h) {
    if (!within(SITE, x, z, FADE)) return h;
    const y = portomasoGround.at(x, z);
    if (y === null) return h;
    return inPoly(SITE, x, z) ? y : lerp(y, h, clamp(away(SITE, x, z) / FADE, 0, 1));
  }

  // ---------- buildings: [name, outline, foot, top, wall colour, front, options] ----------
  // Heights are metres above the sea. A building in steps is a pile of outlines, each with its own top.
  const around = (x, z, r, n = 16) =>
    Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * TAU) / n), z + r * Math.sin((i * TAU) / n)]);
  const block = (x, z, w, d, ry = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const [a, b] = turn((i * w) / 2, (j * d) / 2, ry);
    return [x + a, z + b];
  });
  // The long wing of the hotel runs along u, away from the round pavilion, and v points to the garden.
  const wing = (u0, v0, u1, v1) =>
    [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [40966 + 0.676 * u + 0.737 * v, 19772 + 0.737 * u - 0.676 * v]);
  const ochre = "#deb06a",
    sand = "#e6c384",
    honey = "#e2b875",
    hotel = "#edd6a0",
    tile = "#c98f62";
  const houses = [
    // The flats round the marina: a terraced foot, seven floors, and set-back flats on the roof.
    ["terrace nw", [[40917.5, 19803.5], [40921, 19808], [40876.5, 19846.5], [40866, 19846], [40858, 19852.4]], Q, 18.6, stone, "terrace"],
    ["flats nw", [
      [40858, 19852.4], [40916.5, 19802.4], [40902.1, 19790.9], [40899.3, 19788.7], [40864.2, 19811.7], [40839.7, 19837.3],
      [40837.1, 19855], [40857.5, 19855],
    ], 15, 37, sand, "flats"],
    ["roof nw", [[40846, 19838], [40868, 19815], [40888, 19799], [40898, 19806], [40876, 19826], [40856, 19842]], 37, 41, sand, "loft"],
    ["terrace sw", [[40866, 19881], [40880, 19882.5], [40907.5, 19909.5], [40903.1, 19919.3]], Q, 17.6, stone, "terrace"],
    ["flats sw", [
      [40837.1, 19869], [40857.5, 19869], [40857.5, 19880], [40861.2, 19880.7], [40903.1, 19919.3], [40896.5, 19936],
      [40886.5, 19945.5], [40873.7, 19935.6], [40846.3, 19907.5], [40837.2, 19894],
    ], 15, 37, ochre, "flats"],
    ["roof sw", [[40846, 19890], [40856, 19884], [40894, 19919], [40884, 19934], [40852, 19902]], 37, 41, ochre, "loft"],
    ["terrace s", [[40913, 19912.5], [40944.5, 19912.5], [40946.5, 19921], [40909.8, 19922.1]], Q, 17.2, stone, "terrace"],
    ["flats s", [
      [40909.8, 19922.1], [40946.5, 19921], [40952, 19938], [40952, 19949.5], [40947.5, 19950.3], [40903.5, 19950.5],
      [40903.5, 19939],
    ], 14, 34, honey, "flats"],
    ["roof s", [[40913, 19926], [40945, 19925], [40949, 19946], [40908, 19947]], 34, 37.5, honey, "loft"],
    ["middle s", [[40920, 19922], [40936, 19922], [40936, 19950.2], [40920, 19950.2]], 34, 41.3, honey, "flats"],
    ["terrace se", [[40954, 19910.5], [40967, 19895.5], [40991, 19895.5], [40991, 19907], [40973.6, 19907.8], [40955.5, 19921]], Q, 17.2, stone, "terrace"],
    ["flats se", [
      [40961.5, 19947], [40955, 19923.5], [40973.6, 19907.8], [40995.3, 19906.6], [41016.4, 19920.8], [41016.6, 19940],
      [40992.6, 19940], [40985.9, 19930.9], [40977.2, 19930.9], [40970.3, 19938.5],
    ], 12, 30.5, sand, "flats"],
    ["roof se", [
      [40960.5, 19938], [40958, 19924], [40975, 19911], [40993, 19911], [41003, 19918], [41008, 19940], [40994, 19939],
      [40988, 19927.5], [40975, 19927.5], [40967, 19936],
    ], 30.5, 36.8, sand, "flats"],
    ["row 1", [[40992.5, 19940], [41017, 19940], [41017, 19966], [40992.5, 19966]], 12, 37, sand, "flats"],
    ["row 2", [[40992.5, 19966], [41017, 19966], [41017, 19988], [40992.5, 19988]], 12, 40.4, honey, "flats"],
    ["row 3", [[40992.5, 19988], [41017, 19988], [41017, 20006], [40992.5, 20006]], 11, 36, sand, "flats"],
    ["row 4", [[40992.5, 20006], [41017.5, 20006], [41017.5, 20025.4], [40992.5, 20025.4]], 9, 33, honey, "flats"],
    ...[
      [40868, 19816, 45.5, 0.76, 37], [40855.5, 19831, 44.4, 0.76, 37], [40887, 19806, 43.8, 0.76, 37],
      [40901.5, 19793, 40, 0.76, 37], [40857, 19890, 45, -0.75, 41], [40871, 19902.5, 44.4, -0.75, 41],
      [40881.5, 19913, 43.8, -0.75, 41], [40890.5, 19924, 41.6, -0.75, 37], [40912.5, 19935, 41, 0, 37.5],
      [40928, 19936, 44.4, 0, 41.3], [40943, 19935, 40.8, 0, 37.5], [40967, 19924, 40.7, 0.75, 36.8],
      [40981, 19916, 39.4, 0, 36.8], [41004, 19954, 41, 0, 37], [41004, 19977, 44, 0, 40.4], [41004, 19997, 39.4, 0, 36],
      [41004, 20015, 36.2, 0, 33],
    ].map(([x, z, top, ry, foot]) => ["plant", block(x, z, 8.6, 9.4, ry), foot, top, "#dcc08c", "plant"]),
    ["villa garden", [[40991.4, 19894], [41023, 19894], [41023, 19899], [40991.4, 19899]], Q, 9.3, stone, "wall"],
    ["villa pool", [[40991.4, 19899], [41023, 19899], [41023, 19924], [41016.4, 19920.8], [40995.3, 19906.6], [40991.4, 19906.8]], Q, 13, stone, "wall"],
    // The tower, the stone offices behind it and the crescent at its foot.
    ["tower", [[40853.8, 19757], [40868, 19771.3], [40882.3, 19756.6], [40868, 19742.4]], 10, 108, clay, "none", { roof: "none" }],
    ["shaft", [[40857.6, 19748.4], [40862, 19744], [40866.6, 19741.8], [40870, 19745], [40861, 19753.5]], 10, 104, clay, "tiles"],
    ["offices", [[40866.5, 19734.8], [40877.1, 19724.2], [40897.3, 19744.4], [40886.8, 19755]], 9, 53.4, "#dccfb4", "offices", { gap: [36, 40.5] }],
    ["crescent", [
      [40855.7, 19777.5], [40863.5, 19776.2], [40870.8, 19773.6], [40879, 19770.6], [40886.3, 19766.3], [40891, 19761.5],
      [40893.6, 19757], [40895.1, 19746.7], [40886.8, 19755], [40882.3, 19756.6], [40868, 19771.3], [40865.1, 19768.5],
    ], 17, 33.4, "#dccfb4", "crescent"],
    ["casino", around(40902.6, 19745, 6.8), 17, 28.6, "#dccfb4", "casino"],
    ["conference", [
      [40893, 19707], [40903, 19697.5], [40909, 19688], [40931, 19688], [40932, 19727], [40931.5, 19735], [40912, 19741.5],
      [40905, 19739], [40898, 19735], [40882, 19719],
    ], 9, 34.6, "#dfc48f", "conference"],
    ["hall", [[40897, 19707], [40908, 19697.5], [40924, 19700], [40922, 19729], [40908, 19734], [40894, 19722]], 34.6, 39.6, "#2e3133", "band"],
    // The hotel, from the headland to the marina.
    ["lobby", [[40932, 19727], [40953, 19727], [40966, 19762], [40957, 19764], [40945, 19750], [40932, 19739]], 17, 24, hotel, "lobby", { roof: "garden" }],
    ["patio", [[40934, 19709], [40953, 19709], [40953, 19727], [40934, 19727]], 11, 30, hotel, "hotel"],
    ["passage", [[40934, 19700], [40953, 19700], [40953, 19709], [40934, 19709]], 11, 20, hotel, "hotel"],
    ["north", [
      [40929, 19642], [40934, 19636], [40943, 19646], [40941, 19654], [40933, 19662], [40934, 19687], [40915, 19684],
      [40911.5, 19680], [40919, 19670], [40922, 19660], [40931, 19649],
    ], 5, 38.6, hotel, "hotel"],
    ["north end", [[40919, 19632], [40927, 19625.5], [40934, 19636], [40929, 19642]], 5, 25, hotel, "hotel"],
    ["bridge wing", [[40934, 19687], [40953, 19687], [40953, 19700], [40934, 19700]], 11, 40.2, hotel, "hotel"],
    ...[[19662, 19667, 18.4], [19667, 19671.4, 20.4], [19671.4, 19677, 25.2], [19677, 19684, 28.6], [19684, 19693, 34]].map(
      ([a, b, top]) => ["steps", [[40953, a], [40971, a], [40971, b], [40953, b]], 12, top, hotel, "hotel", { roof: "tiles" }],
    ),
    ["garden wing", [[40953, 19693], [40968, 19693], [40968, 19732], [40953, 19732]], 12, 37.2, hotel, "hotel"],
    ["bend", [
      [40953, 19732], [40968, 19732], [40972, 19742], [40984, 19760], [40966, 19772], [40962, 19758], [40957, 19744],
    ], 12, 37.2, hotel, "hotel"],
    ["restaurant", [[40969, 19731], [40980, 19732], [40986, 19745], [40984, 19752], [40978, 19752], [40972, 19742]], 12, 22, hotel, "awnings"],
    ["turret", block(40966.5, 19772.6, 9.4, 7.6, -0.83), 17, 42, "#e8d9b4", "sign"],
    ["marina wing", wing(-1, -7, 40, 16), 4, 37.2, hotel, "hotel"],
    ["step 1", wing(40, -8.5, 49, 14), 12, 32.4, hotel, "hotel", { roof: "tiles" }],
    ["step 2", wing(49, -8.5, 57, 13), 12, 28.6, hotel, "hotel", { roof: "tiles" }],
    ["step 3", wing(57, -8.5, 67, 12), 12, 25.2, hotel, "hotel", { roof: "tiles" }],
    ["step 4", wing(67, -7.5, 71, 9), 12, 21.8, hotel, "hotel", { roof: "tiles" }],
    ["arcade", [
      [40963, 19789], [40969, 19785.5], [41004, 19826], [41019, 19826], [41019, 19834.5], [40999, 19834.5], [40984, 19829],
      [40972, 19815], [40966, 19803],
    ], Q, 13.2, "#ead9b4", "arcade", { roof: "garden" }],
    ["pavilion", around(40951.5, 19780.5, 9, 14), Q, 15.6, "#e9dab6", "pavilion"],
    ["drum", around(40951.5, 19780.5, 7.8, 14), 15.6, 21.6, "#efe3c6", "drum", { roof: "none" }],
    // The rendered front between the pavilion and the flats carries the edge of the forecourt.
    ["marina front", [[40924.4, 19782.2], [40942, 19778.4], [40943.6, 19783.6], [40937, 19786.4], [40924.4, 19788.4]], Q, 19.9, "#dfa566", "render"],
    ["buttress", [
      [40903.5, 19790.4], [40917, 19781.6], [40921, 19781.6], [40921, 19807.8], [40917.5, 19803.5], [40916.5, 19802.4], [40902.1, 19790.9],
    ], Q, 19.9, "#e6d3a6", "wall"],
    // Church Street: the chapel, the houses behind it, and the back of the curved building (streets/districts.js).
    ["chapel", around(40850.5, 19725.5, 13.8, 24), 8, 18.4, "#d9c397", "chapel", { roof: "none" }],
    ["fin", block(40841.6, 19737, 3.2, 7.5, 0.72), 8, 33.5, "#d9c397", "plain"],
    ["parish", [
      [40860.3, 19686.9], [40880, 19686], [40893, 19686], [40885.2, 19700.4], [40868, 19717], [40862, 19712], [40854.5, 19711],
    ], 6, 17.4, "#d9c397", "parish"],
    ...[[19791, 45.6], [19786, 50], [19782, 55], [19778, 61], [19773.5, 66]].map(([z, top], i) => [
      "curved",
      [[40832, 19754.5], [40843.5, 19751], [40844.7, 19757], [40856, 19766.5], [40856 - (z - 19766.5) * 1.02, z], [40832 - (z - 19754.5) * 0.302, z]],
      i ? [0, 45.6, 50, 55, 61][i] : 10,
      top,
      "#e7ddca",
      "curved",
    ]),
    // The south side of Vjal Portomaso.
    ["retail", [[40806.6, 19876.7], [40822.3, 19876.7], [40826.9, 19880.3], [40826.8, 19888], [40822.4, 19892.8], [40806.6, 19892.8]], 14, 28, "#c9c8c2", "retail"],
    ["clay foot", [
      [40806.2, 19911.9], [40814, 19911.2], [40822.7, 19913.6], [40832.4, 19920.1], [40864.1, 19951.2], [40857.8, 19960.8],
      [40818.6, 19944.4], [40822, 19935.3], [40806.3, 19938.7],
    ], 9, 40, tile, "clay"],
    ["clay middle", [
      [40810, 19912.5], [40822, 19914.5], [40833, 19922], [40850, 19938.5], [40846, 19951], [40822, 19941], [40824, 19932],
      [40809, 19930],
    ], 40, 46.6, tile, "clay"],
    ["clay top", [[40822, 19923], [40832, 19922.5], [40848, 19938], [40843, 19949], [40823, 19940.5]], 46.6, 62.4, "#d8d4ca", "clay"],
    // The Laguna: low flats on three sides of the water.
    ["laguna west", [
      [41029.5, 19898], [41034, 19896], [41063, 19929.5], [41066, 19933], [41066, 19950], [41066.5, 19978], [41058, 19986],
      [41045, 19988], [41041, 19962], [41040, 19938], [41030, 19922],
    ], 1, 9.6, white, "laguna"],
    ["laguna south", [
      [41046, 19988], [41058, 19986], [41066.5, 19979.5], [41074, 19984], [41078, 19978], [41104, 19976], [41108, 19983],
      [41128, 19980.5], [41126.5, 20006], [41056, 20006],
    ], 1, 13.2, white, "laguna"],
    ["laguna east", [[41104, 19949], [41128, 19929.5], [41130.5, 19930], [41129, 19980.5], [41108, 19983], [41104, 19976]], 1, 9.6, white, "laguna"],
    ["parapet", [[41114.5, 19836], [41116.5, 19836], [41118, 19848.5], [41137.5, 19888], [41135.3, 19888], [41115.7, 19849]], 0, 8.2, "#dcc79c", "wall"],
  ];

  // Houses that stand on the quays, and the quays: the hill must not show between them.
  const footed = houses.filter(([, , foot]) => foot === Q).map(([, pts]) => pts),
    quays = decks.filter(([, , top]) => top === Q).map(([, pts]) => pts);
  const housed = (x, z) => footed.some(pts => inside(pts, x, z)),
    quayside = (x, z) => quays.some(q => within(q, x, z, 4) && (inPoly(q, x, z) || away(q, x, z) < 4));
  // Under these houses the ground stays at the height of the quay, but for a strip along the hill or a court behind them.
  const under = (x, z) =>
    housed(x, z) &&
    (quayside(x, z) ||
      [[2.9, 0], [-2.9, 0], [0, 2.9], [0, -2.9]].every(([a, b]) => housed(x + a, z + b) || portomasoGround.at(x + a, z + b) < 6));

  // Outlines of the old map that these buildings and the marina replace.
  const cleared = [
    [40826, 19748], [40838, 19711], [40858, 19683], [40896, 19683], [40914, 19650], [40915, 19630], [40927, 19622], [40950, 19640],
    [40975, 19650], [41058, 19706], [41044, 19790], [41068, 19775], [41062, 19830], [41090, 19796], [41110, 19796],
    [41142, 19885], [41136, 20012], [41020, 20027], [40991, 20027], [40990, 19950], [40964, 19950], [40885, 19956], [40866, 19955],
    [40858, 19962], [40805, 19942], [40804, 19911], [40815, 19906], [40804, 19894], [40804, 19875], [40834, 19870], [40834, 19830],
    [40850, 19806], [40824, 19794],
  ];
  function prepare(f) {
    if (f.type >= 100 || f.port || f.spi || !within(cleared, f.x0, f.z0, 60)) return true;
    const x = f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length,
      z = f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length;
    return !inPoly(cleared, x, z);
  }
  const plans = [...houses, ...decks.map(([name, pts, top]) => [name, pts, -4, top, stone, "deck"])];
  function lots(row) {
    plans.forEach(([port, pts, foot, top, , front, opt = {}], plan) => {
      // The lowest metre of each front that nothing taller stands before.
      const turned = area(pts) > 0;
      const open = pts.map((a, i) => {
        const b = pts[(i + 1) % pts.length],
          w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = ((b[1] - a[1]) * (turned ? 1 : -1)) / w,
          nz = ((a[0] - b[0]) * (turned ? 1 : -1)) / w;
        const at = [0.12, 0.35, 0.65, 0.88].map(t => {
          let y = foot;
          const [x, z] = [lerp(a[0], b[0], t) + nx * 0.9, lerp(a[1], b[1], t) + nz * 0.9];
          plans.forEach(([, q, , t], k) => k !== plan && t > y && inside(q, x, z) && (y = t));
          return y;
        });
        return Math.min(top, ...at);
      });
      row.push({
        id: 4600 + plan, port, plan, open, pts, top, type: 8,
        parapet: front === "deck" || front === "pavilion" || front === "drum" || front === "chapel" ? 0 : opt.roof === "garden" ? 1.05 : 1,
        val: Math.max(1, top - 4),
        ...outline(pts),
      });
    });
  }

  // ---------- fronts ----------
  // x runs along the wall, z out of it, y is the height above the sea. y0: where the wall comes out of its neighbours.
  // Bars stand closer together where people can walk up to them.
  function rail(m, near, x, y, z, w, col = iron, gap = y > 24 ? 0.42 : y > 19.5 ? 0.3 : 0.2) {
    m.box(w, 0.05, 0.05, col, x, y + 0.98, z);
    if (near) for (let k = 1; k < w / gap; k++) m.pane(0.022, 0.95, col, x - w / 2 + k * gap, y + 0.03, z);
    else m.pane(w, 0.85, "#80715c", x, y + 0.05, z);
  }
  // A dark opening with its glass, and an arch of cut stone over it.
  function arched(m, near, x, y, r, h, { z = 0.03, edge = cream, fill = dark } = {}) {
    m.pane(r * 2, h, fill, x, y, z);
    const n = y > 22 ? 7 : 9;
    fan(m, x, y + h, z, r, fill, 0, near ? n : 5);
    if (near) ring(m, x, y + h, z - 0.01, r, 0.17, 0.12, edge, n);
    m.pane(r * 1.45, Math.min(h + r * 0.4, 2.2), glass, x, y, z + 0.03, { trim: 5 });
  }
  const fronts = {
    none() {},
    plain() {},
    deck() {},
    wall(m, near, w, y0, top) {
      m.box(w + 0.1, 0.18, 0.5, pale, 0, top - 0.16, -0.1, { trim: 3 });
    },
    // Four or five long terraces, each set back a little: a slab, plants over its edge, rails and glass in the shade.
    terrace(m, near, w, y0, top) {
      if (w < 5) return;
      const n = Math.max(1, Math.round(w / 4.3)),
        b = w / n,
        fh = (top - y0 - 0.4) / Math.round((top - y0) / 3.3),
        floors = Math.round((top - y0) / 3.3);
      for (let j = 0; j < floors; j++) {
        const y = y0 + j * fh,
          out = 0.7 + (floors - j) * 0.55;
        m.pane(w - 0.3, fh - 0.4, "#40372d", 0, y, 0.03);
        m.box(w + 0.05, 0.42, out, "#e6d5ae", 0, y + fh - 0.42, out / 2, { trim: 3 });
        rail(m, near && !LOW, 0, y + fh, out - 0.12, w - 0.1, "#4a4238", 0.32);
        for (let i = 0; i < n; i++) {
          const u = -w / 2 + b * (i + 0.5);
          m.pane(b * 0.74, fh - 0.9, glass, u, y, 0.06, { trim: 5 });
          m.box(0.42, fh, 0.55, "#dcc795", u - b / 2 + 0.2, y, 0.3, { trim: 3 });
          // A bush costs as much as twenty windows: one in a bay where people pass, a clipped hedge above.
          if (hash2(i * 7, j) > 0.78) continue;
          if (near && !LOW && j < 2 && y0 < 6) m.blob(b * 0.4, 0.34 + 0.14 * hash2(i, 3), 0.4, green[(i + j) % 3], u, y + fh + 0.06, out - 0.42);
          else m.box(b * (0.6 + 0.35 * hash2(i, j + 5)), 0.34 + 0.2 * hash2(i, j + 9), 0.42, green[(i + j) % 3], u, y + fh, out - 0.42, { tx: 0.92, tz: 0.6, trim: 0.75 });
        }
      }
    },
    // Seven floors: pairs of arched loggias, square ones, and a pier with small balconies between them.
    flats(m, near, w, y0, top, f) {
      m.box(w + 0.3, 0.26, 0.7, pale, 0, top - 0.14, 0.16, { trim: 3 });
      if (w < 2.6) return;
      const n = Math.max(1, Math.round(w / 4)),
        b = w / n,
        fh = 3.12,
        floors = Math.floor((top - y0 - 0.5) / fh),
        low = top - 0.5 - floors * fh;
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + b * (i + 0.5),
          kind = (i + f.plan) % 6;
        for (let j = 0; j < floors; j++) {
          const y = low + j * fh;
          if (kind === 5) {
            // The pier: narrow windows and a balcony with a curved front.
            m.pane(1.15, 2.15, dark, u, y + 0.1, 0.03);
            m.pane(0.95, 2, glass, u, y + 0.12, 0.06, { trim: 5 });
            m.box(Math.min(b, 2.5), 0.2, 1.15, pale, u, y - 0.08, 0.55, { trim: 3 });
            rail(m, near, u, y + 0.1, 1.06, Math.min(b, 2.4));
            continue;
          }
          const r = Math.min(1.32, b * 0.35),
            round = kind !== 2 && j < floors - 1;
          if (round) arched(m, near, u, y + 0.14, r, fh - 1.05 - r * 0.6);
          else {
            m.pane(r * 2.1, fh - 0.85, dark, u, y + 0.14, 0.03);
            m.pane(r * 1.6, 2.1, glass, u, y + 0.14, 0.06, { trim: 5 });
            if (near) m.box(r * 2.3, 0.16, 0.2, pale, u, y + fh - 0.7, 0.08, { trim: 3 });
          }
          m.box(r * 2 + 0.25, 0.12, 0.32, pale, u, y + 0.02, 0.12, { trim: 3 });
          rail(m, near, u, y + 0.13, 0.16, r * 2);
        }
        if (i % 3 === 2) m.box(0.5, top - low, 0.3, cream, u + b / 2, low, 0.06, { trim: 3 });
      }
      for (const j of [0, floors - 1]) m.box(w + 0.08, 0.18, 0.34, pale, 0, low + j * fh - 0.1, 0.1, { trim: 3 });
    },
    // Set-back flats on the roof: glass, a deep eave and tubs with olive trees.
    loft(m, near, w, y0, top) {
      m.box(w + 0.9, 0.24, 1.5, pale, 0, top - 0.24, 0.4, { trim: 3 });
      if (w < 3) return;
      m.pane(w * 0.88, 2.6, dark, 0, y0 + 0.25, 0.03);
      const n = Math.max(1, Math.round(w / 2.6)),
        b = (w * 0.88) / n;
      for (let i = 0; i < n; i++) {
        m.pane(b - 0.16, 2.4, glass, -w * 0.44 + b * (i + 0.5), y0 + 0.3, 0.06, { trim: 5 });
        if (near && i % 4 === 1) m.blob(0.5, 0.6, 0.5, green[i % 3], -w * 0.44 + b * i, y0 + 0.8, 1.4);
      }
    },
    plant(m, near, w, y0, top) {
      m.box(w + 0.24, 0.22, 0.4, pale, 0, top - 0.2, 0.06, { trim: 3 });
    },
    // The hotel: small arches in close rows, square windows on the top floor.
    hotel(m, near, w, y0, top) {
      m.box(w + 0.3, 0.3, 0.7, pale, 0, top - 0.16, 0.18, { trim: 3 });
      if (w < 2.6) return;
      const n = Math.max(1, Math.round(w / 3.5)),
        b = w / n,
        fh = 3.3,
        floors = Math.floor((top - y0 - 0.4) / fh),
        low = top - 0.4 - floors * fh,
        r = Math.min(0.92, b * 0.3);
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + b * (i + 0.5);
        for (let j = 0; j < floors; j++) {
          const y = low + j * fh;
          if (j === floors - 1 && floors > 2) {
            m.pane(1.4, 1.6, pale, u, y + 0.75, 0.03, { trim: 3 });
            m.pane(1.15, 1.36, glass, u, y + 0.86, 0.06, { trim: 5 });
            continue;
          }
          arched(m, near, u, y + 0.3, r, 1.7, { fill: "#54442f" });
          m.box(r * 2 + 0.36, 0.14, 0.3, pale, u, y + 0.16, 0.1, { trim: 3 });
          rail(m, near, u, y + 0.28, 0.16, r * 2);
        }
      }
      if (floors > 2) m.box(w + 0.05, 0.2, 0.36, pale, 0, low + (floors - 1) * fh + 0.1, 0.12, { trim: 3 });
    },
    // The two pale floors under the hotel garden, with a wide arch in every bay.
    arcade(m, near, w, y0, top) {
      m.box(w + 0.2, 0.3, 0.8, pale, 0, top - 0.24, 0.2, { trim: 3 });
      if (w < 3) return;
      const n = Math.max(1, Math.round(w / 4.4)),
        b = w / n;
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + b * (i + 0.5);
        for (const [y, r, h] of [[Q + 0.05, 1.35, 1.9], [6.5, 1.1, 1.9]]) {
          arched(m, near, u, y, r, h, { edge: pale });
          if (y > 4) rail(m, near, u, y, 0.16, r * 2);
        }
        m.box(0.6, top - Q, 0.34, "#e4d1a6", u - b / 2, Q, 0.08, { trim: 1 });
      }
      m.box(w, 0.24, 0.5, pale, 0, 5.9, 0.16, { trim: 3 });
    },
    tiles(m, near, w, y0, top) {
      if (near) for (let y = y0 + 1.8; y < top; y += 1.8) m.pane(w - 0.02, 0.06, "#985433", 0, y, 0.02, { trim: 3 });
      m.box(w + 0.1, 0.3, 0.4, "#b5673a", 0, top - 0.28, 0.02);
    },
    // Ashlar with a grid of square windows. A band of blue glass cuts the block above the roof of the crescent.
    offices(m, near, w, y0, top) {
      m.box(w + 0.1, 0.24, 0.4, pale, 0, top - 0.2, 0.05, { trim: 3 });
      if (y0 < 40) {
        m.pane(w - 0.4, 40.4 - Math.max(y0, 33.6), "#4d79a8", 0, Math.max(y0, 33.6), 0.06, { trim: 5 });
        if (near) for (let k = 1; k < 6; k++) m.box(0.07, 6.6, 0.08, "#38587a", -w / 2 + (w * k) / 6, 33.7, 0.1);
        for (let y = y0 + 1.6; y < 30; y += 3.6)
          for (let i = 0; i < 5; i++) m.pane(1.3, 1.5, glass, (i - 2) * (w / 5.4), y, 0.04, { trim: 5 });
      }
      const n = Math.max(2, Math.round(w / 3.4));
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < n; i++) {
          const u = ((i - (n - 1) / 2) * (w - 1.6)) / n,
            wide = j === 3;
          m.pane(wide ? 2.5 : 1.75, 1.75, "#5b5348", u, 41.7 + j * 2.95, 0.03);
          m.pane(wide ? 2.3 : 1.55, 1.55, glass, u, 41.8 + j * 2.95, 0.06, { trim: 5 });
        }
    },
    // Curved ashlar: an open ground floor on columns and two rows of square windows.
    crescent(m, near, w, y0, top) {
      if (w < 3 || y0 > 20) return;
      const g = 18.9,
        n = Math.max(1, Math.round(w / 4)),
        b = w / n;
      m.pane(w, 4.3, "#2f3133", 0, g, 0.03);
      m.pane(w - 0.3, 3.3, glass, 0, g, 0.06, { trim: 5 });
      m.box(w + 0.05, 0.4, 0.5, pale, 0, g + 4.3, 0.1, { trim: 3 });
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + b * (i + 0.5);
        m.box(0.6, 4.4, 0.6, "#d8caad", u - b / 2 + 0.3, g - 0.6, 0.2, { trim: 1 });
        for (const y of [g + 5.8, g + 9.6]) {
          m.pane(1.7, 1.8, "#5b5348", u, y, 0.03);
          m.pane(1.5, 1.6, glass, u, y + 0.1, 0.06, { trim: 5 });
        }
      }
      m.box(w + 0.1, 0.3, 0.5, pale, 0, top - 0.26, 0.08, { trim: 3 });
    },
    // The round entrance of the casino: dark glass doors under a blank drum with a balcony on top.
    casino(m, near, w, y0, top) {
      if (y0 > 20) return;
      const g = 18.9;
      m.pane(w, 3.4, "#2b3338", 0, g, 0.04, { trim: 5 });
      m.box(0.1, 3.4, 0.12, iron, w / 2, g, 0.06);
      m.box(w + 0.06, 5, 0.12, "#23262a", 0, g + 3.5, 0.06, { trim: 3 });
      m.box(w + 0.1, 0.5, 0.6, pale, 0, top - 1.6, 0.2, { trim: 3 });
      rail(m, near, 0, top - 0.05, 0.1, w, "#8b9196", 0.5);
    },
    // The conference hall: two floors of glass behind blue columns, a terrace, then render and a dark band.
    conference(m, near, w, y0, top) {
      m.box(w + 0.2, 0.3, 0.6, pale, 0, top - 0.2, 0.1, { trim: 3 });
      if (w < 12 || y0 < 16.5) {
        if (w > 5)
          for (let i = 0; i < Math.floor(w / 5); i++)
            for (let y = Math.max(y0, 12) + 2; y < top - 3; y += 4.4) {
              m.pane(1.5, 1.5, "#6d6656", (i + 0.5) * 5 - (Math.floor(w / 5) * 5) / 2, y, 0.03);
              m.pane(1.3, 1.3, glass, (i + 0.5) * 5 - (Math.floor(w / 5) * 5) / 2, y + 0.1, 0.05, { trim: 5 });
            }
        return;
      }
      const g = 18.9;
      m.pane(w - 0.4, 7.4, glass, 0, g, 0.05, { trim: 5 });
      m.box(w, 0.35, 2.6, pale, 0, g + 7.5, 1.2, { trim: 3 });
      rail(m, near, 0, g + 7.85, 2.4, w, "#8b9196", 0.5);
      m.pane(w * 0.7, 2.6, glass, 0, g + 8.4, 0.05, { trim: 5 });
      const n = Math.round(w / 3.4);
      for (let i = 0; i <= n; i++) {
        m.cyl(0.26, 0.26, 7.5, near ? 10 : 6, "#2f62b8", (i / n - 0.5) * (w - 0.8), g, 1.9);
        if (near) m.box(0.08, 7.4, 0.1, "#5d666c", (i / n - 0.5) * (w - 0.8) + 1.7, g, 0.08);
      }
    },
    band(m, near, w, y0, top) {
      m.box(w + 0.04, 0.12, 0.2, "#4a4e51", 0, top - 0.1, 0.02);
    },
    // Under the planted roof of the lobby: a wall of rusticated stone with lights and flags.
    lobby(m, near, w, y0, top) {
      m.box(w + 0.1, 0.35, 0.7, pale, 0, top - 0.3, 0.16, { trim: 3 });
      if (w < 9 || y0 > 21) return;
      const n = Math.round(w / 3.4);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 - n / 2) * (w / n);
        m.box(0.36, 4.4, 0.3, "#e2cd9f", u - w / n / 2, 18.7, 0.1, { trim: 1 });
        if (i % 2) m.pane(1.5, 2.3, glass, u, 19.2, 0.05, { trim: 5 });
      }
    },
    awnings(m, near, w, y0, top) {
      if (w < 6) return;
      m.pane(w * 0.86, 3, dark, 0, y0 + 0.2, 0.03);
      m.pane(w * 0.82, 2.7, glass, 0, y0 + 0.2, 0.06, { trim: 5 });
      m.box(w * 0.94, 0.12, 2.4, white, 0, y0 + 3.4, 1.2);
      rail(m, near, 0, top - 0.95, 0.05, w, "#e9e5da");
    },
    // The round restaurant block over the marina: wide arches on two floors, then a balcony of dark steel under a flat roof.
    pavilion(m, near, w, y0, top) {
      const steel = "#3c454c",
        r = w * 0.37;
      for (const y of [Q + 0.05, 6.3])
        if (y0 < y + 1) {
          arched(m, near, 0, y, r, 1.9, { edge: pale, fill: "#2b251e" });
          m.box(0.55, 4.6, 0.6, "#e2d0a4", w / 2, y, 0.06, { trim: 1 });
          if (y > 4) rail(m, near, 0, y, 0.2, r * 2, steel);
        }
      if (y0 < 6) m.box(w + 0.1, 0.34, 0.5, pale, 0, 5.9, 0.14, { trim: 3 });
      if (y0 > 11) return;
      m.pane(w - 0.7, 3.3, dark, 0, 11.4, 0.03);
      m.pane(w - 1.1, 3, glass, 0, 11.4, 0.06, { trim: 5 });
      m.box(w + 0.95, 0.24, 2.3, steel, 0, 10.9, 1.1);
      rail(m, near, 0, 11.1, 2.15, w + 0.85, steel);
      m.box(w + 1.15, 0.26, 2.9, steel, 0, 15.1, 1.4);
      m.cyl(0.13, 0.13, 13.6, 7, "#5a656c", w / 2 + 0.46, Q, 2.05);
    },
    // The smaller drum on it, with an arched window in every side.
    drum(m, near, w, y0, top) {
      arched(m, near, 0, 16.7, 0.92, 1.7, { edge: pale });
      m.box(w + 0.7, 0.5, 1.5, pale, 0, top - 0.5, 0.4, { trim: 3 });
      rail(m, near, 0, 15.7, 1.6, w + 0.7, "#3c454c", 0.4);
    },
    // Orange render with square windows and a cream eave.
    render(m, near, w, y0, top) {
      m.box(w + 0.1, 0.3, 0.9, "#ead9b4", 0, top - 1.2, 0.35, { trim: 3 });
      rail(m, near, 0, top - 0.05, 0.1, w, iron);
      if (w < 5 || y0 > 8) return;
      const n = Math.round(w / 3.4);
      for (let i = 0; i < n; i++)
        for (const [y, h] of [[Q + 0.1, 2.7], [6.4, 2.4], [11.4, 2.5], [15.4, 1.7]]) {
          const u = ((i + 0.5) / n - 0.5) * w;
          m.pane(2.1, h, "#5b4a35", u, y, 0.03);
          m.pane(1.85, h - 0.2, glass, u, y + 0.08, 0.06, { trim: 5 });
          if (near) {
            m.box(0.07, h, 0.08, "#5b4a35", u, y, 0.08);
            m.box(2.3, 0.12, 0.3, pale, u, y - 0.12, 0.1, { trim: 3 });
          }
        }
    },
    // Blank ashlar with a column of small windows, under the name of the hotel.
    sign(m, near, w, y0, top) {
      m.box(w + 0.1, 0.3, 0.5, pale, 0, top - 0.2, 0.1, { trim: 3 });
      for (let y = top - 5.5; y > y0 + 1; y -= 3.3) {
        m.pane(1.3, 1.5, "#d9c69a", 0, y, 0.03, { trim: 3 });
        m.pane(1.05, 1.25, glass, 0, y + 0.12, 0.06, { trim: 5 });
      }
    },
    // The round chapel: tall panels of blue glass blocks between cream piers.
    chapel(m, near, w, y0, top) {
      m.box(0.75, top - y0 - 0.6, 0.7, "#e4d2a8", w / 2, y0, 0.1, { trim: 3 });
      m.pane(w - 0.9, top - y0 - 3.4, "#2c4468", 0, y0 + 1.6, 0.04);
      if (near)
        for (let j = 1; j < 9; j++) m.box(w - 0.9, 0.06, 0.06, "#8ea0b4", 0, y0 + 1.6 + ((top - y0 - 3.4) * j) / 9, 0.06);
      m.box(w + 0.5, 0.7, 1.2, "#e4d2a8", 0, top - 0.7, 0.3, { trim: 3 });
    },
    parish(m, near, w, y0, top) {
      m.box(w + 0.1, 0.3, 0.5, pale, 0, top - 0.2, 0.1, { trim: 3 });
      if (w < 5) return;
      const n = Math.round(w / 3.4);
      for (let i = 0; i < n; i++)
        for (let y = y0 + 1.1; y < top - 2.4; y += 3.5) {
          const u = ((i + 0.5) / n - 0.5) * w;
          m.pane(2.1, 1.7, "#e9dcba", u, y, 0.03, { trim: 3 });
          m.pane(1.9, 1.5, "#2c4468", u, y + 0.1, 0.05, { trim: 5 });
        }
    },
    // The offices on Church Street, seen from Vjal Portomaso: slabs with red undersides and full glass.
    curved(m, near, w, y0, top) {
      if (w < 4) return;
      for (let y = top - 3.79; y > y0 - 0.5 && y > 12; y -= 3.79) {
        m.pane(w - 0.2, 3.1, "#354a58", 0, y + 0.35, 0.04, { trim: 5 });
        m.box(w + 0.1, 0.32, 1.3, "#e7ddca", 0, y, 0.55, { trim: 3 });
        m.box(w, 0.1, 1.3, "#b0663f", 0, y - 0.1, 0.55);
        m.box(w, 0.05, 0.05, "#aab4b8", 0, y + 1.3, 1.15);
        if (near) for (let k = 0; k < w / 1.9; k++) m.box(0.06, 3.3, 0.08, "#26333c", -w / 2 + k * 1.9, y + 0.3, 0.07);
      }
    },
    retail(m, near, w, y0, top) {
      m.box(w + 0.1, 0.5, 0.4, "#e4e2da", 0, top - 0.4, 0.05, { trim: 3 });
      if (w < 6) return;
      m.pane(w - 0.6, 3.4, "#2c3439", 0, y0 + 0.3, 0.04, { trim: 5 });
      m.box(w, 0.4, 0.9, "#3a3d3f", 0, y0 + 3.9, 0.4);
      for (let y = y0 + 5; y < top - 2; y += 3.2) m.pane(w * 0.8, 1.7, glass, 0, y, 0.04, { trim: 5 });
    },
    // Clay tiles round deep dark balconies.
    clay(m, near, w, y0, top) {
      if (w < 5) return;
      const n = Math.max(1, Math.round(w / 6.2)),
        b = w / n;
      for (let y = top - 3.3; y > y0 - 0.4; y -= 3.3) {
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * w;
          m.pane(b * 0.74, 2.6, "#33302d", u, y + 0.2, 0.03);
          m.pane(b * 0.6, 2.3, glass, u, y + 0.2, 0.06, { trim: 5 });
          m.box(b * 0.78, 0.2, 1.2, "#b98458", u, y, 0.55);
          m.box(b * 0.36, 1.1, 0.07, "#3b3b3d", u + (((i + Math.round(y)) % 2) - 0.5) * b * 0.36, y + 0.2, 1.12);
          m.box(b * 0.76, 0.05, 0.05, iron, u, y + 1.25, 1.12);
        }
        if (near) m.box(w, 0.05, 0.04, "#9d6b46", 0, y + 0.02, 0.02);
      }
    },
    // White tiled frames, deep terraces with glass rails, sliding timber screens.
    laguna(m, near, w, y0, top) {
      m.box(w + 0.2, 0.45, 1.8, white, 0, top - 1.2, 0.7, { trim: 3 });
      if (w < 5) return;
      const n = Math.max(1, Math.round(w / 7.2)),
        b = w / n;
      for (let y = top - 4.6; y > y0 - 1; y -= 3.6) {
        m.box(w + 0.1, 0.4, 1.8, white, 0, y - 0.2, 0.7, { trim: 3 });
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * w;
          m.pane(b - 0.7, 3, "#2f3438", u, y + 0.2, 0.03);
          m.pane(b - 1, 2.8, glass, u, y + 0.2, 0.06, { trim: 5 });
          m.box(0.42, 3.4, 1.7, white, u - b / 2 + 0.2, y + 0.1, 0.65, { trim: 3 });
          m.box(b - 0.5, 0.95, 0.04, "#c3d3d3", u, y + 0.25, 1.45, { trim: 3 });
          if ((i + Math.round(y)) % 3 === 0)
            for (let k = 0; k < (near ? 9 : 1); k++)
              m.box(near ? 0.09 : 1.6, 3, 0.06, "#a98358", u + b * 0.22 + (near ? k * 0.19 : 0.7), y + 0.2, 1.3, { trim: 2 });
        }
      }
    },
  };

  // ---------- drawing ----------
  // Seen from above: machines in a well, planters or tiles.
  function roofTop(m, f, near, kind, floor, plain) {
    const [name, pts] = plans[f.plan],
      c = pts.reduce((s, [x, z]) => [s[0] + x / pts.length, s[1] + z / pts.length], [0, 0]);
    if (name === "plant") {
      const ry = Math.atan2(pts[0][1] - pts[1][1], pts[1][0] - pts[0][0]);
      m.at(c[0], floor, c[1], ry);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < (near ? 5 : 1); j++) m.box(1.7, 0.75, near ? 1.2 : 7.5, "#a7a9a6", (i - 1) * 2.4, 0, near ? (j - 2) * 1.55 : 0);
    } else if (kind === "garden" && !plain) {
      for (let i = 0; i < (near ? 18 : 6); i++) {
        const x = f.x0 + (f.x1 - f.x0) * hash2(i, 5),
          z = f.z0 + (f.z1 - f.z0) * hash2(i, 9);
        if (!inside(pts, x, z) || away(pts, x, z) < 1) continue;
        m.at(x, floor, z, i);
        m.cyl(0.9, 1, 0.42, 8, "#d9c79d", 0, 0, 0);
        m.blob(0.95, 0.6 + 0.3 * hash2(i, 2), 0.95, green[i % 3], 0, 0.75, 0);
      }
    }
  }
  const joints = { clay: 24, laguna: 24, retail: 24, curved: 24, band: 24, tiles: 24 };
  function draw(f, m, near, base, top) {
    if (!f.port) return false;
    const before = [m.x + m.ox, m.y, m.z + m.oz, m.ry],
      [name, pts, , , colour, front, { roof = "plain" } = {}] = plans[f.plan];
    if (front === "deck") drawDeck(f, m, near);
    else {
      const turned = area(pts) > 0,
        floor = top - f.parapet,
        shade = "#" + rgbOf(colour).map(v => Math.round(v * 0.86).toString(16).padStart(2, "0")).join(""),
        tag = joints[front] ?? (["offices", "crescent", "arcade", "chapel", "wall", "sign", "pavilion"].includes(front) ? 8 : 24);
      f.wall = colour;
      pts.forEach((p, i) => {
        let [a, b] = [p, pts[(i + 1) % pts.length]];
        if (turned) [a, b] = [b, a];
        const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
          y0 = f.open[i];
        if (w < 0.1 || y0 >= top - 0.05) return;
        const ground = Math.max(y0, y0 > plans[f.plan][2] ? y0 : Math.min(groundH(...a), groundH(...b)));
        m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]));
        const foot = ground - (y0 > plans[f.plan][2] ? 0.3 : 2.5);
        quad(m, [-w / 2, foot, 0], [w / 2, foot, 0], [w / 2, top, 0], [-w / 2, top, 0], colour, tag);
        if (f.parapet) {
          quad(m, [w / 2, floor, -0.22], [-w / 2, floor, -0.22], [-w / 2, top, -0.22], [w / 2, top, -0.22], shade, tag);
          m.box(w, 0.1, 0.34, pale, 0, top, -0.1, { trim: 3 });
        }
        if (top - ground > 2) fronts[front](m, near, w, ground, top, f);
      });
      if (roof !== "none") {
        const colours = { tiles: "#c99a78", garden: "#cdbd9b", plain: front === "hotel" ? "#a9aaa5" : front === "laguna" ? "#e4e0d4" : "#cbbfa8" };
        slab(m, ...pts[0], pts.map(([x, z]) => [x - pts[0][0], z - pts[0][1]]), floor, colours[roof], 12);
      }
      roofTop(m, f, near, roof, floor);
      if (name === "tower") {
        m.at(40868, 0, 19757, Math.PI / 4);
        tower(m, near);
      }
      if (name === "drum") dome(m, near, top);
      if (name === "chapel") chapelRoof(m, near, top);
      if (name === "turret") {
        m.at(40966.5, top, 19772.6, -0.83);
        letters(m, "HILTON", 0, -2.4, 3.95, 1.05, "#1d3f8c");
      }
      if (name === "fin") {
        m.at(40841.6, top - 4, 19737, 0.72);
        for (const e of both) for (let k = 0; k < 14; k++) {
          const a = (k * TAU) / 14, b = ((k + 1) * TAU) / 14;
          m.beam([e * 1.63, 1.1 * Math.sin(a), 1.1 * Math.cos(a)], [e * 1.63, 1.1 * Math.sin(b), 1.1 * Math.cos(b)], 0.12, pale);
        }
      }
      if (name === "casino") {
        m.at(40902.6, 0, 19745, 0.62);
        letters(m, "CASINO", 0, 23.6, 7.1, 1.05, "#f4f4f2", NIGHT);
      }
    }
    m.at(...before);
    return true;
  }
  // A ribbed glass roof with a ball on top.
  function dome(m, near, top) {
    const n = near ? 28 : 14;
    m.at(40951.5, top, 19780.5, 0);
    m.cyl(8.6, 0.6, 1.9, n, "#8fb0a2", 0, 0, 0, { glow: 24 });
    for (let k = 0; k < n; k++) {
      const a = (k * TAU) / n;
      m.beam([8.6 * Math.cos(a), 0.06, 8.6 * Math.sin(a)], [0.6 * Math.cos(a), 1.95, 0.6 * Math.sin(a)], 0.05, "#c9d4cd");
    }
    m.blob(0.7, 0.7, 0.7, "#dcd9cc", 0, 2.3, 0, { rough: 0 });
  }
  function chapelRoof(m, near, top) {
    const n = near ? 32 : 16;
    m.at(40850.5, top, 19725.5, 0);
    m.cyl(13.9, 8.6, 1.4, n, "#c48a66", 0, 0, 0, { cap: false });
    m.cyl(8.6, 3.8, 0.9, n, "#cb9270", 0, 1.4, 0, { cap: false });
    m.cyl(3.8, 3.8, 1.5, n, "#d9c397", 0, 2.3, 0, { cap: false });
    m.cyl(4.1, 0.3, 0.9, n, "#c48a66", 0, 3.8, 0);
    for (let k = 0; k < (near ? 28 : 14); k++) {
      const a = (k * TAU) / (near ? 28 : 14);
      m.beam([13.7 * Math.cos(a), 0.35, 13.7 * Math.sin(a)], [8.6 * Math.cos(a), 1.7, 8.6 * Math.sin(a)], 0.16, "#d6b28e");
    }
  }
  // The Business Tower: four equal fronts, blue glass between two piers of clay tiles and at the corners.
  function tower(m, near) {
    const foot = 9,
      half = 10.15,
      teal = "#1f6d84",
      silver = "#d9d9d4",
      sky = "#3f7cc0";
    m.box(19.9, 99 - foot, 19.9, "#3a70b0", 0, foot, 0, { glow: 2 });
    m.box(20.4, 41 - foot, 20.4, clay, 0, foot, 0, { trim: 3 });
    m.box(16, 6.6, 16, clay, 0, 99, 0, { trim: 3 });
    for (let i = 0; i < 4; i++) {
      const ry = (i * Math.PI) / 2,
        c = Math.cos(ry),
        s = Math.sin(ry);
      const box = (u, y, o, w, h, t, col, opt) => m.box(w, h, t, col, c * u + s * (half + o), y, c * (half + o) - s * u, { ry, ...opt }),
        pane = (u, y, o, w, h, col, opt) => m.pane(w, h, col, c * u + s * (half + o), y, c * (half + o) - s * u, { ry, ...opt });
      for (const a of both) {
        const u = a * 5.7;
        box(u, foot, 0.12, 3.9, 100.6 - foot, 0.66, clay, { trim: 3 });
        box(u, 100.6, 0.12, 4, 0.28, 0.78, "#b5673a");
        for (let j = 0; j < (near ? 24 : 0); j++) pane(u, 14 + 3.6 * j, 0.462, 3.88, j % 2 ? 0.05 : 0.13, "#985433", { trim: 3 });
        // Glass at the corner above the clay foot.
        const n = near ? 16 : 5;
        for (let j = 0; j < n; j++) pane(a * 8.9, 41 + (j * 58) / n, 0.02, 2.4, 58 / n - 0.06, j % 3 ? sky : "#3068a8", { glow: 2 });
      }
      const cols = near ? 5 : 1,
        rows = near ? 50 : 14,
        w = 7.4 / cols,
        h = 88 / rows;
      box(0, foot, 0.1, 7.5, 106 - foot, 0.5, "#2c4f7c", { glow: 2 });
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          const r = hash2(k + 8 * i, j),
            u = (k - (cols - 1) / 2) * w;
          pane(u, 17.8 + j * h, 0.37, w - (near ? 0.05 : 0), h - 0.05, r < 0.3 ? "#3570b2" : r < 0.7 ? sky : "#4a88ca", { glow: 2 });
          if (near && r > 0.95) pane(u, 17.9 + j * h + h * 0.7, 0.39, w - 0.2, 0.13, "#cfbf97", { trim: 3, glow: NIGHT });
        }
    }
    m.box(17.4, 0.5, 17.4, teal, 0, 105.6, 0, { tx: 1.06, tz: 1.06 });
    m.box(18.6, 1.3, 18.6, teal, 0, 106.1, 0);
    m.box(6, 1.4, 5, "#c9cbc8", 0, 107.4, 0);
    // The lattice mast with drum aerials and a white radome.
    const at = (y, a, b) => {
      const r = lerp(1.25, 0.62, (y - 108.8) / 8.4);
      return [a * r, y, b * r];
    };
    for (const a of both) for (const b of both) m.beam(at(108.8, a, b), at(117.2, a, b), 0.085, silver);
    const n = near ? 6 : 2;
    for (let j = 0; j < n; j++) {
      const h = 8.4 / n,
        y = 108.8 + j * h;
      for (const a of both) {
        m.beam(at(y, a, -a), at(y + h, a, a), 0.05, silver);
        m.beam(at(y, -a, a), at(y + h, a, a), 0.05, silver);
      }
    }
    m.cyl(0.52, 0.52, 3.6, 10, "#efefea", 0, 117.2, 0);
    m.cyl(0.3, 0.12, 2.1, 8, silver, 0, 120.8, 0);
    for (let j = 0; j < (near ? 8 : 4); j++) {
      const a = j * 2.4,
        y = 112.2 + 0.62 * j,
        [x, z] = [1.35 * Math.cos(a), 1.35 * Math.sin(a)];
      m.beam([0, y + 0.3, 0], [x, y + 0.3, z], 0.05, silver);
      if (j % 3 === 2) m.blob(0.55, 0.55, 0.3, "#efefea", x * 1.15, y + 0.3, z * 1.15, { rough: 0 });
      else m.box(0.36, 1.7, 0.24, "#efefea", x * 1.1, y - 0.4, z * 1.1, { ry: -a });
    }
    m.cyl(0.16, 0.16, 0.34, 8, "#ee402c", 0, 122.9, 0, { glow: NIGHT });
  }

  const paving = { podium: "#cfc4ab", kiosk: "#c9bfa9", "quay west": "#b9b3a6", "quay north": "#b9b3a6", "quay east": "#bdb6a7", bridge: "#8d6f50", mole: "#cdbd99", plaza: "#c98f6a", landing: "#cf9869", lower: "#cfa283", head: "#d8cdb2" };
  function drawDeck(f, m, near) {
    const [name, pts, , top] = plans[f.plan],
      turned = area(pts) > 0,
      quay = top <= HEAD && name !== "bridge";
    slab(m, ...pts[0], pts.map(([x, z]) => [x - pts[0][0], z - pts[0][1]]), top, paving[name], name === "bridge" ? 16 : 24);
    pts.forEach((p, i) => {
      let [a, b] = [p, pts[(i + 1) % pts.length]];
      if (turned) [a, b] = [b, a];
      const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (w < 0.05) return;
      m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]));
      if (name === "podium" && i > 2 && w > 3) {
        rail(m, near, 0, top, -0.25, w, iron);
        m.box(w + 0.1, 0.2, 0.6, pale, 0, top - 0.16, -0.2, { trim: 3 });
      }
      const low = quay ? -3.8 : name === "bridge" ? 0.9 : -0.5;
      quad(m, [-w / 2, low, 0], [w / 2, low, 0], [w / 2, top, 0], [-w / 2, top, 0], name === "bridge" ? "#6e5439" : "#b9ad96", 8);
      if (!quay || away(basin, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > 0.5) return;
      // A coping of cut stone, brown weed at the water line and iron rings.
      m.box(w + 0.35, 0.22, 1.1, "#d8c8a4", 0, top - 0.206, -0.46, { trim: 3 });
      quad(m, [-w / 2, -1, 0.03], [w / 2, -1, 0.03], [w / 2, 0.05, 0.03], [-w / 2, 0.05, 0.03], "#5f6247", 24);
      if (!near) return;
      for (let k = 0; k < w / 5; k++) m.box(0.14, 0.14, 0.05, iron, -w / 2 + 2 + k * 5, top - 0.5, 0.06);
      // Joints between the slabs.
      for (let k = 0; k < w / 2.4; k++) m.floor(0.035, 4.6, "#8d877a", -w / 2 + 1.2 + k * 2.4, top + 0.012, -3.35);
      for (const d of [1.05, 3.3, 5.6]) m.floor(w, 0.035, "#8d877a", 0, top + 0.012, -d);
    });
  }

  // ---------- boats ----------
  // Where they lay on the day of the aerial photo: middle, the way the bow points, length. The last ones carry a mast.
  const berths = [
    [904.4, 847.4, 85, 75, 12.6], [914.1, 841.7, 117, 108, 17.7], [920.3, 839.4, 122, 145, 21], [926.1, 831.7, 127, 125, 19.8],
    [928.7, 826.7, 107, 105, 16.6], [934.4, 816.7, 55, 60, 9], [944.2, 806.4, 65, 52, 8.6], [904.6, 859.2, 1, 0, 18],
    [904.6, 864.3, 1, 0, 17.4], [901.9, 869.3, 1, 0, 12.8], [905.8, 877, 88, -83, 13.4], [913, 882, 113, -107, 17.3],
    [916.3, 885.8, 97, -98, 15.3], [921, 893, 20, -62, 7.2], [925.9, 890.7, 13, -107, 12], [937, 893, -30, -75, 9],
    [941.2, 888.7, -72, -95, 13.2], [944.6, 885.9, -80, -95, 13.8], [947.8, 882.9, -72, -97, 13.4], [951.2, 878.3, -83, -125, 16.7],
    [972.8, 875.4, 1, 0, 19], [994.8, 878.6, 0, -1, 10.6], [998.3, 879.4, 0, -1, 8.3], [1003.9, 879.4, 0, -1, 8],
    [1009.7, 880, 0, -1, 6.5], [1012.5, 880, 0, -1, 6.7], [1019, 878.4, 0, -1, 9.6], [1038, 877.3, -8, -95, 11.9],
    [986.3, 849.6, 0, 1, 7.6], [989, 848.6, 0, 1, 5.6], [991.9, 850.4, 0, 1, 9.6], [997.6, 849.5, 0, 1, 8.2],
    [1001.1, 849.1, 0, 1, 7], [1004.3, 848.6, 0, 1, 5.9], [1006.9, 849.1, 0, 1, 6.8], [1012.3, 849.1, 0, 1, 7],
    [1015.8, 849.6, 0, 1, 8], [967.3, 839.1, -110, 92, 18], [972, 842.1, -86, 86, 15.2], [975.5, 845.8, -92, 94, 16.4],
    [979.5, 848.3, -81, 78, 14], [954.2, 822.2, -95, 78, 13.6], [957.2, 829.6, -118, 107, 17.7], [1053.8, 896.6, 84, -80, 14.5],
    [1086, 870.2, -97, 85, 16, 1], [1089.9, 872, -90, 80, 14, 1], [1092.7, 875.6, -86, 78, 14.5, 1], [1095.4, 879.2, -80, 70, 13, 1],
    [1098.8, 882, -80, 72, 13, 1], [1103.2, 888.4, -95, 92, 16.5, 1], [1107.2, 891.4, -80, 78, 12, 1],
    [1109.8, 895.2, -80, 75, 13, 1], [1117.7, 903.5, -1, 0, 10, 1], [1117.4, 907.5, -1, 0, 10, 1],
    [1057.7, 900, 92, -90, 14.6, 1], [1066.7, 909.2, 75, -95, 15.6, 1], [1069.8, 914.2, 85, -80, 15, 1],
    [1073, 918, 85, -72, 15, 1], [1075, 922.2, 80, -70, 13.6, 1], [1080.5, 927.8, 75, -85, 13.5, 1], [1086, 932.3, 1, -30, 10, 1],
    [1090.4, 931.7, 0, -1, 12.4, 1], [1094.1, 932.3, 0, -1, 10, 1], [1106.2, 924.6, -72, -95, 15, 1], [1113.4, 919.4, -73, -57, 11, 1],
  ];
  // A sailing yacht with the bow along +x and its sails furled: a slim white hull, coach roof, boom, mast and stays.
  function sloop(m, near, L, seed) {
    const W = L * 0.15,
      N = near ? 10 : 5,
      hull = seed % 6 === 1 ? "#24365c" : "#f3f2ed",
      half = t => W * Math.sin(Math.PI * Math.min(1, 0.3 + 0.7 * t) ** 1.25) ** 0.7 + 0.02,
      rgb = rgbOf(hull),
      deck = rgbOf("#d9c9a6"),
      f = m.n;
    m.room((N + 1) * 6, N * 30);
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        x = (t - 0.5) * L,
        y = 1.02 + 0.28 * t * t;
      for (const s of both) {
        m.v(x - 0.1 * L * t ** 4, 0.35, s * half(t) * 0.72, ...rgb.map(v => v * 0.82), 24);
        m.v(x, y + 0.5, s * half(t), ...rgb, 24);
        m.v(x, y + 0.5, s * half(t), ...deck, 24);
      }
      if (i) {
        const a = f + (i - 1) * 6,
          b = f + i * 6;
        m.t(a, a + 1, b); m.t(b, a + 1, b + 1);
        m.t(a + 3, b + 3, a + 4); m.t(b + 3, b + 4, a + 4);
        m.t(a + 2, a + 5, b + 2); m.t(b + 2, a + 5, b + 5);
      }
    }
    m.box(0.1, 1.2, W * 1.4, hull, -L * 0.49, 0.35, 0);
    m.box(L * 0.36, 0.42, W * 0.95, "#f3f2ed", L * 0.06, 1.6, 0, { tx: 0.88, tz: 0.8 });
    m.box(L * 0.24, 0.16, W * 1, "#2a343c", L * 0.06, 1.74, 0);
    const mast = L * 1.18,
      foot = L * 0.09;
    m.cyl(0.09, 0.07, mast, near ? 7 : 4, "#dfe2e3", foot, 1.7, 0);
    m.beam([foot, 2.9, 0], [foot - L * 0.4, 3, 0], 0.07, "#dfe2e3");
    m.beam([foot - 0.2, 3.14, 0], [foot - L * 0.38, 3.18, 0], 0.17, ["#22365e", "#e9e4d6", "#6b1f28"][seed % 3]);
    if (near) for (const h of [0.42, 0.7]) m.beam([foot, 1.7 + mast * h, -W * 0.8], [foot, 1.7 + mast * h, W * 0.8], 0.03, "#dfe2e3");
    const stay = (x, z, r = 0.012) => m.beam([x, 1.6, z], [foot, 1.7 + mast * 0.98, 0], r, "#8c9296");
    stay(L * 0.48, 0, 0.045);
    stay(-L * 0.48, 0);
    for (const s of both) stay(foot, s * W * 0.92);
    m.box(L * 0.12, 0.7, W * 1.1, seed % 2 ? "#22365e" : "#d8d2c2", -L * 0.17, 2, 0, { tx: 0.7, tz: 0.8 }); // spray hood
    if (near) for (const s of both) for (let k = 0; k < 3; k++) m.blob(0.13, 0.32, 0.13, "#ece9e0", (k - 1) * L * 0.22, 1.05, s * (W * 0.95 + 0.1), { rough: 0 });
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
  // ---------- standing things ----------
  const put = (x, z, draw, ry = 0, y) => W3D.put(x, z, (m, near = true) => draw(m, near), m => draw(m, false), { ry, y });
  const facing = (a, b) => Math.atan2(a[1] - b[1], b[0] - a[0]);

  function steps() {
    flights.forEach(([a, b, w, y0, y1], n) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ry = Math.atan2(b[0] - a[0], b[1] - a[1]), // +z goes down the flight
        x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2,
        count = Math.round((y0 - y1) / 0.17),
        rise = (y0 - y1) / count,
        run = l / count,
        rails = !n || l <= 5 ? [] : w > 8 ? [-w / 2, -2.4, 2.4, w / 2] : [-w / 2, w / 2];
      put(x, z, (m, near) => {
        const k = near ? count : Math.ceil(count / 4);
        for (let i = 0; i < k; i++) {
          const d = l / k,
            h = (y0 - y1) / k,
            y = y0 - (i + 1) * h + rise;
          m.box(w, n > 5 ? y - y1 + 0.5 : h + 0.5, d + 0.02, n < 2 ? "#5d6b61" : n < 4 ? "#c9b48e" : "#d6c7a6", 0, n > 5 ? y1 - 0.5 : y - h - 0.5, -l / 2 + d * (i + 0.5), { trim: n > 5 ? 1 : 3 });
          if (near) m.box(w, 0.03, 0.06, "#8a8172", 0, y - 0.015, -l / 2 + d * (i + 1) - 0.03);
        }
        for (const u of rails) {
          m.beam([u, y0 + 1, -l / 2], [u, y1 + 1, l / 2], 0.035, "#5b5f5f");
          m.beam([u, y0 + 0.2, -l / 2], [u, y1 + 0.2, l / 2], 0.02, "#5b5f5f");
          for (let i = 0; i <= l * (near ? 5 : 0.6); i++) {
            const t = i / (l * (near ? 5 : 0.6));
            m.box(0.03, 0.95, 0.03, "#5b5f5f", u, lerp(y0, y1, Math.min(1, t)) + 0.05, l * (Math.min(1, t) - 0.5));
          }
        }
      }, ry, 0);
      W3D.ramp(x, z, w, l + run, ry, (y0 + y1) / 2 + rise * 0.4, 0, (y1 - y0) / l);
    });
  }
  // ---------- the gate ----------
  // The flats bridge the way down to the marina. Seen from the street: a court with a star in its paving, a tall arch
  // between two raised galleries, steps between planted beds, a lower arch with small windows over it, a landing with a
  // second star, two more arches and the wide steps to the terraces.
  const TOP = 14.4, // the court
    LANDING = 11.4;
  const paint = "#5b6664"; // railings and lamp standards
  // Points across the opening of a flat arch: `half` wide to each side, `rise` high.
  function bow(half, rise, n) {
    const R = (half * half + rise * rise) / (2 * rise),
      a = Math.asin(Math.min(1, half / R)) * (rise > half ? -1 : 1),
      from = rise > half ? Math.PI + a : a;
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = lerp(-from, from, i / n);
      return [R * Math.sin(t), rise - R + R * Math.cos(t)];
    });
  }
  // A quad that looks along (nx, ny, nz), in whichever order its corners come.
  function facet(m, p, [nx, ny, nz], colour, tag = 24) {
    const [a, b, c] = p,
      u = b.map((v, i) => v - a[i]),
      v = c.map((w, i) => w - a[i]),
      out = (u[1] * v[2] - u[2] * v[1]) * nx + (u[2] * v[0] - u[0] * v[2]) * ny + (u[0] * v[1] - u[1] * v[0]) * nz;
    quad(m, ...(out > 0 ? p : p.toReversed()), colour, tag);
  }
  // The wall over an arch. `along`: the wall runs along x at z = at, otherwise along z at x = at.
  function overArch(m, near, along, at, from, to, spring, rise, top, thick, colour, shade) {
    const P = (u, y, w) => (along ? [u, y, at + w] : [at + w, y, u]),
      mid = (from + to) / 2,
      line = bow((to - from) / 2, rise, near ? 12 : 5);
    for (let i = 1; i < line.length; i++) {
      const [[u0, y0], [u1, y1]] = [line[i - 1], line[i]].map(([u, y]) => [mid + u, spring + y]);
      for (const s of both) {
        const w = (s * thick) / 2;
        facet(m, [P(u0, y0, w), P(u1, y1, w), P(u1, top, w), P(u0, top, w)], P(0, 0, s).map((v, k) => v - P(0, 0, 0)[k]), colour);
      }
      facet(m, [P(u0, y0, -thick / 2), P(u1, y1, -thick / 2), P(u1, y1, thick / 2), P(u0, y0, thick / 2)], [0, -1, 0], shade);
    }
  }
  // Two rings of dark stone round a star of red and cream marble.
  function star(m, r, x, y, z) {
    const at = (a, d, h) => [x + d * r * Math.sin(a), y + h, z + d * r * Math.cos(a)],
      disc = (d, h, colour) => m.cyl(d * r, d * r, h, 40, colour, x, y, z);
    disc(1, 0.012, "#4b504e");
    disc(0.87, 0.018, "#d3a077");
    disc(0.72, 0.024, "#4b504e");
    disc(0.62, 0.03, "#dfb48d");
    for (let k = 0; k < 12; k++) {
      const a = (k * TAU) / 12,
        w = TAU / 24;
      facet(m, [at(a, 0.6, 0.036), at(a + w, 0.4, 0.036), at(a, 0.4, 0.036), at(a - w, 0.4, 0.036)], [0, 1, 0], "#a8604e");
      facet(m, [at(a + w, 0.37, 0.036), at(a + 2 * w, 0.22, 0.036), at(a + w, 0.22, 0.036), at(a, 0.22, 0.036)], [0, 1, 0], "#a8604e");
    }
  }
  // Square tiles laid on the slant.
  function tiles(m, near, x0, x1, z0, z1, y) {
    m.box(x1 - x0, 0.3, z1 - z0, "#cf9869", (x0 + x1) / 2, y - 0.3, (z0 + z1) / 2, { trim: 3 });
    if (!near) return;
    for (const s of both)
      for (let c = 0.47; c < x1 - x0 + (z1 - z0); c += 0.47) {
        // The line x − x0 = c − t, cut off at the edges of the floor.
        const t0 = Math.max(0, c - (x1 - x0)),
          t1 = Math.min(c, z1 - z0),
          w = 0.012,
          p = (t, e) => [x0 + c - t + e * w, y + 0.006, s > 0 ? z0 + t : z1 - t];
        facet(m, [p(t0, -1), p(t1, -1), p(t1, 1), p(t0, 1)], [0, 1, 0], "#b07a52");
      }
  }
  // A lamp standard with a glass bowl that opens upwards.
  function standard(m, near, x, y, z, h) {
    m.cyl(0.22, 0.2, 0.12, near ? 12 : 6, "#8d938c", x, y, z);
    m.cyl(0.075, 0.055, h, near ? 10 : 5, paint, x, y, z);
    m.cyl(0.07, 0.36, 0.42, near ? 12 : 6, "#c9cdbd", x, y + h, z, { glow: NIGHT, cap: false });
    m.cyl(0.38, 0.38, 0.05, near ? 12 : 6, paint, x, y + h + 0.42, z);
    if (near) for (let k = 0; k < 6; k++) m.beam([x + 0.07 * Math.cos(k * 1.05), y + h, z + 0.07 * Math.sin(k * 1.05)], [x + 0.37 * Math.cos(k * 1.05), y + h + 0.43, z + 0.37 * Math.sin(k * 1.05)], 0.012, paint);
  }
  // A railing from a to b with posts at its ends.
  function fence(m, near, a, b, h = 1) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      up = (p, y) => [p[0], p[1] + y, p[2]],
      n = Math.max(1, Math.round(l / (near ? 0.13 : 1.2)));
    m.beam(up(a, h), up(b, h), 0.03, paint);
    m.beam(up(a, h - 0.14), up(b, h - 0.14), 0.014, paint);
    m.beam(up(a, 0.12), up(b, 0.12), 0.014, paint);
    for (let i = 0; i <= n; i++) {
      const p = [0, 1, 2].map(k => lerp(a[k], b[k], i / n)),
        post = i === 0 || i === n;
      m.box(post ? 0.07 : 0.02, post ? h + 0.1 : h - 0.12, post ? 0.07 : 0.02, paint, p[0], p[1] + (post ? 0 : 0.12), p[2]);
      if (post && near) m.blob(0.05, 0.05, 0.05, paint, p[0], p[1] + h + 0.13, p[2], { rough: 0 });
    }
  }
  function archway() {
    const X0 = 40847.5,
      Z0 = 19862,
      cap = 17.2,
      brow = 21.2,
      vault = 19.4,
      gallery = 14.9,
      shade = "#c79d6c",
      walls = [-10, -5, 3, 9.4]; // the four arched walls across the way
    // Everything at the height of the street: the court, the galleries, the walls with their arches.
    put(X0, Z0, (m, near) => {
      tiles(m, near, -18, -9.9, -6.9, 6.9, TOP + 0.02);
      star(m, 1.8, -15.2, TOP + 0.02, 0);
      for (const s of both) {
        walls.forEach((x, k) => {
          const y0 = k < 2 ? 10 : 6.4;
          m.box(1.25, cap - y0, 1.25, stone, x, y0, s * 4.12, { trim: 1 });
          m.box(1.4, 0.2, 1.4, pale, x, cap - 0.1, s * 4.12, { trim: 3 });
          m.box(1.05, (k < 2 ? brow : vault) - cap, 1.25, ochre, x, cap + 0.1, s * 4.12, { trim: 3 });
          // Over the gallery.
          overArch(m, near, false, x, ...(s > 0 ? [4.75, 7] : [-7, -4.75]), cap, 0.95, k < 2 ? brow : vault, 1, ochre, shade);
          if (k) overArch(m, near, true, s * 4.12, walls[k - 1] + 0.62, x - 0.62, cap, k === 2 ? 1.6 : 1.3, k === 1 ? brow : vault, 1, ochre, shade);
        });
        // The gallery: its floor, a pale edge, doors, letter boxes and lamps on the back wall.
        m.box(20.6, 0.4, 3.4, "#e2cfa4", 0, gallery - 0.4, s * 5.3, { trim: 3 });
        for (const [k, x] of [[0, -7.5], [1, -1], [2, 6.2]]) {
          fence(m, near, [walls[k] + 0.7, gallery, s * 3.75], [walls[k + 1] - 0.7, gallery, s * 3.75]);
          m.pane(1.1, 2.2, "#2f2a25", x + 0.8, gallery, s * 6.96, { ry: s > 0 ? Math.PI : 0 });
          m.pane(0.9, 2, glass, x + 0.8, gallery + 0.05, s * 6.93, { ry: s > 0 ? Math.PI : 0, trim: 5 });
          if (!near) continue;
          for (let i = 0; i < 8; i++) m.box(0.34, 0.24, 0.12, "#6d5a45", x - 1.2 + 0.37 * (i % 4), gallery + 1.1 + 0.28 * (i >> 2), s * 6.9);
          m.box(0.16, 0.3, 0.12, "#4c5250", x + 1.8, gallery + 1.9, s * 6.9);
          m.halo(x + 1.8, gallery + 2, s * 6.75, 0.6, "#ffc47c");
        }
        // Raised corners on both sides of the court, with a railing, a bin and flowers.
        m.box(2.6, 1, 2.6, "#d9c39a", -11.4, 13.95, s * 5.8, { trim: 1 });
        m.box(2.7, 0.08, 2.7, pale, -11.4, 14.9, s * 5.8, { trim: 3 });
        fence(m, near, [-12.65, 14.98, s * 4.55], [-10.7, 14.98, s * 4.55]);
        fence(m, near, [-12.65, 14.98, s * 4.55], [-12.65, 14.98, s * 6.9]);
        m.box(0.6, 0.85, 0.5, "#69736f", -11, 14.98, s * 6.2);
        m.box(0.7, 0.16, 0.45, "#8f5641", -11, 15.83, s * 6.2);
        for (let i = 0; i < 4; i++) m.blob(0.12, 0.1, 0.12, i % 2 ? "#a8483a" : "#56713c", -11.24 + 0.16 * i, 16.06, s * 6.2, { rough: 0.3 });
        standard(m, near, -12.9, TOP, s * 3.5, 4);
        // The railings that lead people to the steps, and the beds beside them.
        fence(m, near, [-11.6, TOP, s * 1.75], [-11.6, TOP, s * 4.4]);
        fence(m, near, [-11.6, TOP, s * 1.75], [-9.9, TOP, s * 1.75]);
        fence(m, near, [-9.9, TOP, s * 1.75], [-4.4, LANDING, s * 1.75]);
        for (let i = 0; i < 3; i++) {
          const x = -9 + i * 1.85,
            y = 14.3 - i;
          m.box(1.87, y - 9.6, 1.75, "#dcc79c", x, 9.6, s * 2.65, { trim: 1 });
          m.box(1.87, 0.1, 0.22, pale, x, y, s * 1.88, { trim: 3 });
          m.blob(0.85, 0.42, 0.62, green[i], x, y + 0.2, s * 2.75, { rough: 0.35 });
          if (near) m.blob(0.5, 0.5, 0.42, green[(i + 1) % 3], x + 0.5, y + 0.35, s * 2.9, { rough: 0.4 });
        }
        // Dark rooms and stone under the galleries, beside the steps.
        m.box(4.4, 4.9, 0.3, "#cdb98d", -7.5, 9.6, s * 3.7, { trim: 1 });
        m.box(5.4, 7.7, 0.3, "#d8c59b", 6.2, 6.8, s * 3.7, { trim: 1 });
        m.box(0.3, 3.4, 2.6, "#cdb98d", -5.4, 11.2, s * 5.3, { trim: 1 });
        m.box(0.3, 3.4, 2.6, "#cdb98d", 3.4, 11.2, s * 5.3, { trim: 1 });
      }
      // The end wall towards the terraces, down to their floor.
      m.box(0.3, 9, 14.6, "#e0bf86", 9.85, 6.2, 10.9, { trim: 3 });
      m.box(0.3, 9, 6.4, "#e0bf86", 9.85, 6.2, -6.8, { trim: 3 });
      // The wide arches over the way.
      overArch(m, near, false, -10, -3.5, 3.5, 19.75, 1.15, brow, 1, ochre, shade);
      overArch(m, near, false, -5, -3.5, 3.5, cap + 0.1, 1.15, brow, 1, ochre, shade);
      overArch(m, near, false, 3, -3.5, 3.5, cap + 0.1, 1.15, vault, 1, ochre, shade);
      overArch(m, near, false, 9.4, -3.5, 3.5, cap + 0.1, 1.15, vault, 1, ochre, shade);
      facet(m, [[-10, brow, -7], [-5, brow, -7], [-5, brow, 7], [-10, brow, 7]], [0, -1, 0], "#c9a878");
      facet(m, [[-5, vault, -7], [9.9, vault, -7], [9.9, vault, 7], [-5, vault, 7]], [0, -1, 0], "#c9a878");
      facet(m, [[9.9, vault, -7], [9.9, vault, 7], [9.9, brow, 7], [9.9, brow, -7]], [1, 0, 0], ochre);
      for (const z of [-2.9, -1.3, 1.3, 2.9]) {
        m.box(0.12, 1.15, 0.72, "#e3bb80", -5.52, 19.75, z, { trim: 3 });
        m.pane(0.46, 0.88, "#26282a", -5.6, 19.88, z, { ry: -Math.PI / 2 });
      }
      for (const z of [-2.1, 2.1]) m.pane(0.26, 0.22, "#4b4640", -5.52, 19.7, z, { ry: -Math.PI / 2 });
      // The rooms above, with balconies on brackets to the street and to the sea.
      m.box(20, 15.6, 14, ochre, 0, brow, 0, { trim: 3 });
      m.box(20.4, 0.3, 14.3, pale, 0, 36.6, 0, { trim: 3 });
      for (const e of both) {
        const x = e * 10,
          ry = (e * Math.PI) / 2;
        for (const s of both)
          for (let j = 0; j < 5; j++) {
            const y = 20.1 + j * 3.1,
              z = s * 5.2;
            m.box(1.1, 0.24, 2.9, "#e9cfa0", x + e * 0.55, y, z, { trim: 3 });
            for (const k of both) m.box(0.7, 0.4, 0.26, "#e0bd86", x + e * 0.35, y - 0.4, z + k * 1.05, { trim: 3 });
            m.pane(1.7, 2.2, dark, x + e * 0.02, y + 0.24, z, { ry });
            m.pane(1.45, 2, glass, x + e * 0.05, y + 0.3, z, { ry, trim: 5 });
            if (near && j < 2) fence(m, near, [x + e * 1.02, y + 0.24, z - 1.4], [x + e * 1.02, y + 0.24, z + 1.4]);
            else m.pane(2.8, 0.9, "#80715c", x + e * 1.05, y + 0.26, z, { ry });
          }
        for (let j = 1; j < 5; j++)
          for (const z of [-1.4, 1.4]) {
            m.pane(1.5, 1.7, dark, x + e * 0.02, 20.5 + j * 3.1, z, { ry });
            m.pane(1.25, 1.5, glass, x + e * 0.05, 20.6 + j * 3.1, z, { ry, trim: 5 });
            m.box(0.24, 0.12, 1.8, pale, x + e * 0.12, 20.4 + j * 3.1, z, { trim: 3 });
          }
      }
    }, 0, 0);
    // The landing between the two flights: the second star, the restaurant on the sea side and its pillar.
    put(X0, Z0, (m, near) => {
      tiles(m, near, -4.4, 3.5, -6.4, 6.4, LANDING + 0.02);
      star(m, 1.6, -0.6, LANDING + 0.02, 0);
      for (const s of both) {
        const ry = s > 0 ? Math.PI : 0;
        m.box(7.6, 3.1, 0.3, "#3a332b", -0.9, LANDING, s * 6.5);
        for (const x of [-3.3, -0.9, 1.5]) {
          m.pane(2, 2.5, glass, x, LANDING + 0.15, s * 6.33, { ry, trim: 5 });
          m.box(0.14, 2.9, 0.14, "#5a4632", x - 1.15, LANDING, s * 6.3);
        }
        fence(m, near, [3.4, LANDING, s * 2.75], [3.4, LANDING, s * 3.6]);
        // Wall lamps on arms.
        for (const x of [-5, 3]) {
          m.beam([x, 13.6, s * 3.5], [x, 13.7, s * 3.05], 0.03, paint);
          m.cyl(0.06, 0.28, 0.32, near ? 10 : 5, "#c9cdbd", x, 13.7, s * 3.0, { glow: NIGHT, cap: false });
        }
      }
      // The pillar with the name of the restaurant.
      m.box(0.9, 4.75, 0.72, "#dcc9a0", 1.95, LANDING, 3.4, { trim: 1 });
      m.box(1, 0.1, 0.82, pale, 1.95, LANDING + 4.7, 3.4, { trim: 3 });
      m.at(X0 + 1.49, 0, Z0 + 3.4, -Math.PI / 2);
      m.box(0.68, 0.34, 0.06, "#b89a6c", 0, 15.42, 0.02);
      letters(m, "ZERI'S", 0, 15.52, 0.07, 0.1, "#1f1a16");
      m.box(0.4, 3, 0.06, "#e6d6b0", 0, 12.2, 0.02);
      [..."RESTAURANT"].forEach((c, i) => letters(m, c, 0, 14.9 - i * 0.285, 0.07, 0.19, "#1f1a16"));
      // Menus on stands at the head of the lower steps.
      for (const z of [-3.1, 2.3]) {
        m.at(X0 + 2.9, LANDING, Z0 + z, -Math.PI / 2);
        m.cyl(0.03, 0.03, 1.05, 6, iron);
        m.cyl(0.2, 0.2, 0.03, 10, iron);
        m.box(0.5, 0.36, 0.03, "#efe9da", 0, 1.05, 0, { trim: 3 });
      }
    }, 0, 0);
    const solid = (x0, x1, z0, z1, y0, y1, cam) => {
      for (const s of both) W3D.block(X0 + (x0 + x1) / 2, Z0 + (s * (z0 + z1)) / 2, x1 - x0, z1 - z0, 0, y0, y1, cam);
    };
    for (const x of walls) solid(x - 0.62, x + 0.62, 3.5, 4.75, 0, cap);
    solid(-9.4, -5, 3.55, 7, 0, 16, false);
    solid(3.4, 10, 3.55, 7, 0, 16, false);
    solid(-5, 3.4, 6.3, 7, 0, 16, false);
    solid(-5, 3.4, 3.55, 7, 14.5, 16, false);
    solid(-9.9, -4.5, 1.72, 3.6, 0, 15.6, false);
    solid(-12.7, -9.9, 4.5, 7, 13, 16, false);
    solid(-11.65, -11.55, 1.72, 4.5, 13, 15.5, false);
    solid(-11.6, -9.9, 1.7, 1.8, 13, 15.5, false);
    W3D.block(X0, Z0, 20, 14, 0, brow, 37);
    W3D.block(X0 + 2.4, Z0, 15, 14, 0, vault, brow);
    for (const s of both) {
      W3D.round(X0 - 12.9, Z0 + s * 3.5, 0.18, 4, TOP);
      W3D.lamp(X0 - 12.9, TOP + 4.3, Z0 + s * 3.5, 11, "#ffc47c", 0.8);
      W3D.lamp(X0 - 1, 13.9, Z0 + s * 3, 9, "#ffc47c", 0.7);
    }
    W3D.skin([[40829.5, 19855.1], [40837.6, 19855.1], [40837.6, 19868.9], [40829.5, 19868.9]], 0.02);
  }
  // Restaurants either side of the way down, on terraces under wide awnings.
  function restaurants() {
    for (const s of both) {
      const z = 19862 + s * 12.6;
      put(40866, z, (m, near) => {
        m.cyl(8.6, 8.6, 4.6, near ? 20 : 12, "#d9c59c", 0, 2.6, 0, { cap: false });
        m.cyl(8.8, 8.8, 0.3, near ? 20 : 12, pale, 0, 7.1, 0);
        // The turret in the middle and the canvas round it.
        m.cyl(2.5, 2.5, 9.4, near ? 16 : 10, sand, 0, 7.4, 0);
        m.cyl(2.8, 2.8, 0.3, near ? 16 : 10, pale, 0, 16.6, 0);
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 8;
          m.pane(0.9, 2.1, glass, 2.52 * Math.sin(a), 13.2, 2.52 * Math.cos(a), { ry: a, trim: 5 });
        }
        m.cyl(8.2, 2.5, 1.3, near ? 16 : 10, "#d8cdb6", 0, 10.6, 0, { cap: false });
        m.cyl(8.2, 2.5, 1.2, near ? 16 : 10, "#a59b85", 0, 10.55, 0, { cap: false });
        for (let k = 0; k < 12; k++) {
          const a = (k * TAU) / 12;
          m.cyl(0.06, 0.06, 3.3, 5, "#5b5f5f", 7.9 * Math.cos(a), 7.4, 7.9 * Math.sin(a));
          m.box(4.4, 0.05, 0.05, "#5b5f5f", 8.4 * Math.cos(a), 8.4, 8.4 * Math.sin(a), { ry: Math.PI / 2 - a });
          if (near) {
            m.cyl(0.5, 0.5, 0.05, 10, "#e9e2d2", 5.6 * Math.cos(a), 8.1, 5.6 * Math.sin(a));
            m.cyl(0.05, 0.05, 0.7, 5, iron, 5.6 * Math.cos(a), 7.4, 5.6 * Math.sin(a));
            for (const e of both) m.box(0.42, 0.85, 0.42, "#6b4f3a", 5.6 * Math.cos(a + e * 0.15), 7.4, 5.6 * Math.sin(a + e * 0.15), { ry: -a, tz: 0.4 });
          }
        }
      }, 0, 0);
      W3D.round(40866, z, 8.6, 5.6, 1);
      W3D.round(40866, z, 2.5, 10, 7);
    }
    // Umbrellas on the square by the water.
    for (const [x, z] of [[40876, 19853.5], [40880, 19854.5], [40876.5, 19870.5], [40880.5, 19869.5], [40876.4, 19857.2], [40876.4, 19867]]) {
      put(x, z, (m, near) => {
        m.cyl(0.04, 0.04, 2.6, 6, "#e8e6e0");
        m.cyl(1.7, 0.05, 0.6, 8, "#efeadc", 0, 2.2, 0, { cap: false });
        m.cyl(1.68, 1.68, 0.02, 8, "#b9b093", 0, 2.18, 0);
        m.cyl(0.46, 0.46, 0.04, 10, "#6b4f3a", 0, 0.72, 0);
        for (const a of [0.4, 2.5, 4.6]) {
          m.box(0.42, 0.05, 0.42, "#efece4", 0.9 * Math.cos(a), 0.44, 0.9 * Math.sin(a), { ry: -a });
          m.box(0.05, 0.45, 0.42, "#efece4", 1.1 * Math.cos(a), 0.46, 1.1 * Math.sin(a), { ry: -a });
        }
      }, 0, LOWER);
      W3D.round(x, z, 0.5, 1.1, LOWER);
      W3D.seats(x, z, LOWER + 0.49, 0, [0.4, 2.5, 4.6].map(a => [0.9 * Math.cos(a), 0.9 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))]));
    }
  }
  // Low walls with planting behind them, along the inner edge of the quays.
  function hedges() {
    let q = 0;
    const gaps = [...flights.map(([, b]) => b), [40886.5, 19862], [40886.5, 19852], [40886.5, 19872], [40951, 19792], [41090, 19945.7], [41026.2, 19888], [41026.2, 19893]];
    for (const line of [backWest, backNorth, backEast.slice(4)])
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(1, Math.round(l / 5));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n,
            x = lerp(a[0], b[0], t),
            z = lerp(a[1], b[1], t),
            seed = q++;
          if (gaps.some(([u, v]) => Math.hypot(u - x, v - z) < 4.4)) continue;
          put(x, z, (m, near) => {
            m.box(l / n + 0.04, 0.95, 0.42, "#dcc79c", 0, 0, 0, { trim: 1 });
            m.box(l / n + 0.06, 0.1, 0.52, pale, 0, 0.92, 0, { trim: 3 });
            for (let j = 0; j < (near ? 4 : 1); j++)
              for (const s of both)
                m.blob(near ? 0.85 : 2.4, 0.55 + 0.35 * hash2(seed, j), 0.7, green[(seed + j) % 3], ((j + 0.5) / (near ? 4 : 1) - 0.5) * (l / n), 0.75, s * 0.7);
          }, facing(a, b), Q);
          W3D.block(x, z, l / n, 1, facing(a, b), Q - 1, Q + 1.2, false);
        }
      }
  }
  function marina() {
    berths.forEach(([x, z, dx, dz, l, sail], j) => {
      const ry = Math.atan2(-dz, dx);
      W3D.put(
        40000 + x, 19000 + z,
        m => (sail ? sloop : yacht)(m, true, l, j),
        m => (sail ? sloop : yacht)(m, false, l, j),
        { ry, y: sail ? -0.62 : -0.5, afloat: "x" },
      );
      W3D.block(40000 + x, 19000 + z, l, l * (sail ? 0.24 : 0.27), ry, -2, 3);
    });
    // Posts with water and power, red fire points, lamps with two hoods.
    const edges = [from(41045.1, 40894.9), [[40894.9, 19849.5], [40945, 19798.8]], from(40957.6, 41062.5), from(41089.1, 41044.3)];
    let q = 0;
    for (const line of edges)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 9) continue;
        const ry = facing(a, b), // local +z is the land side for these lines
          n = Math.round(l / 6.5);
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n,
            j = q++,
            at = d => {
              let [u, v] = turn(0, d, ry);
              const x = lerp(a[0], b[0], t),
                z = lerp(a[1], b[1], t);
              return inside(basin, x + u, z + v) ? [x - u, z - v] : [x + u, z + v];
            },
            [x, z] = at(0.6);
          put(x, z, m => {
            m.cyl(0.16, 0.13, 0.36, 8, iron, 1.6, 0, 0);
            m.cyl(0.12, 0.2, 0.1, 8, iron, 1.6, 0.36, 0);
            if (j % 2) return;
            const red = j % 6 === 2;
            m.box(0.42, 1.2, 0.36, red ? "#b8252b" : "#eceae4", 0, 0, 0.1);
            m.box(0.46, 0.14, 0.4, red ? "#b8252b" : "#eceae4", 0, 1.2, 0.1);
            if (!red) for (const e of both) m.pane(0.26, 0.55, "#2b5fa0", 0, 0.5, 0.1 + e * 0.19, { ry: e > 0 ? 0 : Math.PI });
          }, ry, Q);
          if (j % 2 === 0) W3D.round(x, z, 0.3, 1.3, Q);
          if (j % 4 === 1) {
            const [u, v] = at(3.2);
            stJuliansSights.standLamp(u, v, Math.atan2(u - x, v - z), Q);
          }
        }
      }
    // Date palms on the quays, in the squares and before the road.
    for (const [x, z, y, s] of [
      [40884.5, 19847.5, Q, 1.9], [40882.8, 19850, LOWER, 1.8], [40884.5, 19876.5, Q, 1.9], [40882.5, 19874.6, LOWER, 1.8],
      [40922, 19903.8, Q, 1.9], [40940, 19903.8, Q, 1.9], [40978.5, 19885, Q, 1.8], [40908, 19822, Q, 1.7],
      [40969.5, 19810, Q, 2], [40973, 19814, Q, 1.9], [40976.5, 19818, Q, 2.1], [40980, 19821.5, Q, 1.9], [40983.5, 19825, Q, 2],
      [40987, 19829, Q, 2.1], [40991, 19833, Q, 1.9], [41004, 19836.5, Q, 1.8], [41012, 19836.5, Q, 1.9], [41052, 19824, Q, 1.7],
      [41059, 19806, Q, 1.6], [41060, 19790, Q, 1.6], [41095, 19852, Q, 1.5], [41100, 19858, Q, 1.5],
    ]) {
      W3D.kit("palm_a", x, z, { s, y, ry: x * 1.7, solid: false });
      W3D.round(x, z, 0.35, 5, y);
      put(x, z, m => m.cyl(1, 0.9, 0.16, 10, "#cdbd99", 0, 0, 0), 0, y);
    }
  }
  // Two stone gate towers face each other across the mouth of the marina, each behind a round landing with an old gun.
  // Along z the first stands at the garden wall of the hotel; people walk through the arch of the second.
  function gates() {
    const wall = "#ead9b4",
      plinth = "#8d9695";
    // The front looks along +z.
    function gate(m, near, deep, open) {
      const n = near ? 14 : 6,
        wide = 3.5,
        lean = 0.06, // how much the walls lean in per metre
        half = y => wide - lean * y,
        front = y => deep / 2 - (lean / 2) * y,
        line = bow(1.1, 1.1, n).map(([u, y]) => [u, 3.2 + y]);
      const side = (e, p) => p.map(([u, y]) => [u, y, e * front(y)]);
      for (const e of both) {
        const N = [0, 0, e];
        for (const s of both) {
          facet(m, side(e, [[s * half(0), 0], [s * 1.1, 0], [s * 1.1, 1.25], [s * half(1.25), 1.25]]), N, plinth);
          facet(m, side(e, [[s * half(1.25), 1.25], [s * 1.1, 1.25], [s * 1.1, 3.2], [s * half(3.2), 3.2]]), N, wall, 8);
          facet(m, side(e, [[s * half(3.2), 3.2], [s * 1.1, 3.2], [s * 1.1, 6.4], [s * half(6.4), 6.4]]), N, wall, 8);
        }
        for (let i = 1; i <= n; i++) facet(m, side(e, [line[i - 1], line[i], [line[i][0], 6.4], [line[i - 1][0], 6.4]]), N, wall, 8);
        // The cut stones round the arch.
        if (near || e > 0)
          for (let i = 1; i <= n; i++) {
            const o = p => [p[0] * 1.27, 3.2 + (p[1] - 3.2) * 1.27],
              z = e * (front(3.9) + 0.05);
            facet(m, [line[i - 1], line[i], o(line[i]), o(line[i - 1])].map(([u, y]) => [u, y, z]), N, i % 2 ? "#f0e2c1" : "#e4d2a9");
          }
      }
      for (const s of both) {
        facet(m, [[s * half(0), 0, front(0)], [s * half(0), 0, -front(0)], [s * half(6.4), 6.4, -front(6.4)], [s * half(6.4), 6.4, front(6.4)]], [s, 0, 0], wall, 8);
        if (open) {
          facet(m, [[s * 1.1, 0, front(0)], [s * 1.1, 0, -front(0)], [s * 1.1, 1.25, -front(1)], [s * 1.1, 1.25, front(1)]], [-s, 0, 0], plinth);
          facet(m, [[s * 1.1, 1.25, front(1)], [s * 1.1, 1.25, -front(1)], [s * 1.1, 3.2, -front(3)], [s * 1.1, 3.2, front(3)]], [-s, 0, 0], "#dccaa2", 8);
        }
      }
      if (open)
        for (let i = 1; i <= n; i++) facet(m, [[...line[i - 1], front(4)], [...line[i], front(4)], [...line[i], -front(4)], [...line[i - 1], -front(4)]], [0, -1, 0], "#cdba90", 8);
      else {
        m.pane(2.2, 3.2, "#d3c195", 0, 0, front(2) - 0.35, { trim: 1 });
        fan(m, 0, 3.2, front(2) - 0.35, 1.1, "#d3c195", 8, n);
        m.box(2.2, 0.06, 0.4, plinth, 0, 0, front(0) - 0.2);
      }
      const d = 2 * front(6.4);
      m.box(6.6, 0.22, d + 0.36, pale, 0, 6.4, 0, { trim: 3 });
      m.box(4.4, 2.7, d - 0.3, wall, 0, 6.62, 0, { trim: 1, tx: 0.93, tz: 0.95 });
      m.box(4.5, 0.2, d + 0.1, pale, 0, 9.3, 0, { trim: 3 });
      m.box(2.6, 0.45, d - 0.8, wall, 0, 9.5, 0, { trim: 3, tx: 0.8, tz: 0.8 });
      m.box(1.1, 0.4, 0.9, pale, 0, 9.95, 0, { trim: 3, tx: 0.6, tz: 0.6 });
      m.blob(0.48, 0.48, 0.48, pale, 0, 10.75, 0, { rough: 0 });
      // The round shield of the marina: a rim and its green wave.
      const z = d / 2 - 0.1;
      for (let k = 0; k < (near ? 20 : 10); k++) {
        const a = (k * TAU) / (near ? 20 : 10),
          b = a + TAU / (near ? 20 : 10);
        m.beam([0.85 * Math.cos(a), 7.95 + 0.85 * Math.sin(a), z], [0.85 * Math.cos(b), 7.95 + 0.85 * Math.sin(b), z], 0.075, "#d4c096");
      }
      if (near)
        for (const [y, col] of [[8.05, "#2f7d74"], [7.85, "#3f9a94"]])
          for (let k = 0; k < 8; k++) {
            const w = i => [-0.5 + i / 8, y + 0.1 * Math.sin((i * TAU) / 8), z + 0.03];
            m.beam(w(k), w(k + 1), 0.045 * Math.sin(((k + 1) * Math.PI) / 9) + 0.01, col);
          }
    }
    put(41025.8, 19837.6, (m, near) => gate(m, near, 4.4, false), 0, Q);
    W3D.block(41025.8, 19837.6, 6.9, 4.3, 0, 0, 11);
    put(41026.2, 19887.6, (m, near) => gate(m, near, 2.8, true), Math.PI, Q);
    for (const s of both) W3D.block(41026.2 + s * 2.3, 19887.6, 2.4, 2.8, 0, 0, 8);
    W3D.block(41026.2, 19887.6, 6.8, 2.8, 0, 5.7, 12);
    // An old ship's gun on each landing, on a carriage of weathered beams with four wheels.
    const wood = "#7d7468",
      iron = "#26282b";
    function gun(m, near) {
      const n = near ? 14 : 7;
      for (const s of both) {
        // The cheeks go down in steps towards the back.
        for (const [x, w, h] of [[0.42, 0.75, 0.62], [-0.16, 0.42, 0.48], [-0.52, 0.32, 0.36], [-0.82, 0.3, 0.24]]) m.box(w, h, 0.16, wood, x, 0.36, s * 0.36, { trim: 2 });
        for (const x of [0.5, -0.66]) {
          const r = x > 0 ? 0.27 : 0.23,
            out = s * 0.62,
            rim = k => [x + r * Math.cos((k * TAU) / n), r + r * Math.sin((k * TAU) / n)];
          for (let k = 0; k < n; k++) {
            const [a, b] = [rim(k), rim(k + 1)];
            facet(m, [[x, r, out], [...a, out], [...b, out], [x, r, out]].slice(0, 3).concat([[(x + b[0]) / 2, (r + b[1]) / 2, out]]), [0, 0, s], "#6f675c", 16);
            facet(m, [[...a, out], [...b, out], [...b, s * 0.48], [...a, s * 0.48]], [a[0] + b[0] - 2 * x, a[1] + b[1] - 2 * r, 0], "#5f584e", 16);
          }
          m.beam([x, r, s * 0.6], [x, r, s * 0.7], 0.06, "#4a443c");
        }
      }
      for (const x of [0.5, -0.66]) m.box(0.2, 0.2, 1, wood, x, 0.2, 0, { trim: 2 });
      // The barrel points up a little: rings, the swelling at the mouth, the knob behind.
      const N = near ? 12 : 6,
        ring = (t, r, k) => {
          const a = (k * TAU) / N;
          return [t * 0.976 - r * 0.218 * Math.sin(a), 1.04 + t * 0.218 + r * 0.976 * Math.sin(a), r * Math.cos(a)];
        },
        shape = [
          [-1.02, 0.02], [-1, 0.24], [-0.92, 0.265], [-0.9, 0.235], [-0.46, 0.22], [-0.45, 0.245], [-0.38, 0.245], [-0.37, 0.215],
          [0.33, 0.19], [0.34, 0.215], [0.4, 0.215], [0.41, 0.18], [1.34, 0.145], [1.42, 0.165], [1.56, 0.205], [1.6, 0.19], [1.605, 0.1],
        ];
      for (let i = 1; i < shape.length; i++)
        for (let k = 0; k < N; k++) {
          const [[t0, r0], [t1, r1]] = [shape[i - 1], shape[i]],
            a = ((k + 0.5) * TAU) / N,
            along = r0 - r1; // the ends look along the barrel
          facet(m, [ring(t0, r0, k), ring(t1, r1, k), ring(t1, r1, k + 1), ring(t0, r0, k + 1)],
            [along - Math.sin(a) * 0.218 * 0.2, Math.sin(a) * 0.2, Math.cos(a) * 0.2], iron, 30);
        }
      m.beam([1.56, 1.39, 0], [1.572, 1.393, 0], 0.09, "#0c0d0e");
      m.beam([0.28, 1.08, -0.5], [0.28, 1.08, 0.5], 0.07, iron);
      m.blob(0.12, 0.12, 0.12, iron, -1.16, 0.79, 0, { rough: 0 });
    }
    for (const [z, ry] of [[19849.5, -Math.PI / 2], [19879.5, Math.PI / 2]]) {
      put(41026, z, gun, ry, Q);
      W3D.block(41026, z, 2.6, 1.2, ry, 0, Q + 1.4, false);
    }
    // The lantern on the round head of the breakwater, and rough stones on its sea side.
    put(41101, 19810.5, (m, near) => {
      const n = near ? 16 : 8;
      for (let k = 0; k < 8; k++) m.cyl(0.28, 0.24, 3, 7, "#a9b0a8", 2.1 * Math.cos((k * TAU) / 8), 0, 2.1 * Math.sin((k * TAU) / 8));
      m.cyl(2.7, 2.7, 0.35, n, "#c4c8bf", 0, 3, 0);
      m.cyl(2.8, 2.8, 0.06, n, "#7f8a86", 0, 4.3, 0, { cap: false });
      for (let k = 0; k < 16; k++) m.box(0.04, 1, 0.04, "#7f8a86", 2.75 * Math.cos((k * TAU) / 16), 3.35, 2.75 * Math.sin((k * TAU) / 16));
      m.cyl(1.7, 1.7, 3, n, "#7fa7a8", 0, 3.35, 0, { glow: 40 });
      m.cyl(1.95, 1.95, 0.3, n, "#c4c8bf", 0, 6.3, 0);
      m.blob(1.7, 1.2, 1.7, "#e4e6df", 0, 6.7, 0, { rough: 0 });
      m.cyl(0.05, 0.05, 1.4, 5, iron, 0, 7.8, 0);
      m.blob(0.16, 0.2, 0.16, "#48c46a", 0, 9.2, 0, { rough: 0, glow: NIGHT });
    }, 0, HEAD);
    W3D.round(41101, 19810.5, 2.4, 9, HEAD);
    for (let i = 0; i < 46; i++) {
      const t = i / 45,
        x = lerp(41111, 41141, t) + 3 * hash2(i, 1) + (t < 0.35 ? 2 : 0),
        z = lerp(19803, 19893, t) + 2 * hash2(i, 2);
      put(x, z, m => m.blob(1.2 + hash2(i, 3), 0.9 + 0.7 * hash2(i, 4), 1.1 + hash2(i, 5), i % 3 ? "#b6a88c" : "#a39579", 0, 0, 0, { rough: 0.3 }), i, 0.3 + hash2(i, 7));
      if (i % 2) W3D.round(x, z, 1.4, 1.6, 0);
    }
  }
  // The old entrenchment of rough stone that the hotel garden and the flats were built behind.
  function ramparts() {
    const lines = [
      [[41028.4, 19835], [41030.7, 19789.1], [41043.2, 19786.9], [41056.5, 19706.1], [40972.4, 19644.7], [40963.6, 19651.7], [40946, 19636.5]],
      [[41021.9, 20023], [41036.4, 20023.3], [41037.1, 19938.2], [41024.1, 19937.1], [41026.4, 19893.5]],
    ];
    let q = 0;
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(1, Math.round(l / 7));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n,
            x = lerp(a[0], b[0], t),
            z = lerp(a[1], b[1], t),
            ry = facing(a, b),
            [u, v] = turn(0, 4, ry),
            hs = [groundH(x + u, z + v), groundH(x - u, z - v)],
            top = Math.max(...hs) + 1.1,
            low = Math.min(...hs) - 1.5,
            j = q++;
          put(x, z, (m, near) => {
            m.box(l / n + 0.05, top - low, 1.5, "#cfb27c", 0, low, 0, { trim: 1 });
            m.box(l / n + 0.1, 0.22, 1.7, "#dcc493", 0, top - 0.1, 0, { trim: 1 });
            if (near) for (let e = 0; e < 5; e++) m.blob(0.5, 0.3, 0.5, "#c2a36c", (e / 5 - 0.4) * (l / n), top + 0.05 * hash2(j, e), 0.2, { rough: 0.35 });
          }, ry, 0);
          W3D.block(x, z, l / n, 1.5, ry, low, top + 0.2);
        }
      }
  }
  function gardens() {
    for (const [pts, colour] of pools) {
      const [x, z] = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]),
        y = portomasoGround.at(x, z) ?? 13,
        big = pts.length > 6;
      put(x, z, (m, near) => {
        const flat = pts.map(p => [p[0] - x, p[1] - z]);
        slab(m, x, z, flat, y - 0.12, colour, 4);
        pts.forEach((p, i) => {
          const r = pts[(i + 1) % pts.length],
            l = Math.hypot(r[0] - p[0], r[1] - p[1]);
          m.at((p[0] + r[0]) / 2, y, (p[1] + r[1]) / 2, facing(p, r));
          m.box(l + 0.5, 0.7, 0.7, "#eee3c9", 0, -0.6, 0, { trim: 3 });
          m.pane(l, 0.5, "#8fdbe8", 0, -0.62, 0.36);
        });
      }, 0, y);
      if (!big) continue;
      // Sun beds and umbrellas round the two large pools.
      const turned = area(pts) > 0;
      pts.forEach((p, i) => {
        const r = pts[(i + 1) % pts.length],
          l = Math.hypot(r[0] - p[0], r[1] - p[1]);
        if (l < 4) return;
        const nx = ((r[1] - p[1]) / l) * (turned ? 1 : -1),
          nz = ((p[0] - r[0]) / l) * (turned ? 1 : -1);
        for (let k = 0; k < l / 2.6 - 0.5; k++) {
          const t = ((k + 0.5) * 2.6) / l,
            X = lerp(p[0], r[0], t) + nx * 3.4,
            Z = lerp(p[1], r[1], t) + nz * 3.4,
            ry = Math.atan2(-nx, -nz),
            g = groundH(X, Z);
          put(X, Z, (m, near) => {
            m.box(0.68, 0.09, 1.3, "#f2efe6", -0.3, 0.32, 0.25);
            m.box(0.68, 0.09, 0.75, "#f2efe6", -0.3, 0.48, -0.65, { trim: 3 });
            if (near) for (const e of both) m.box(0.05, 0.32, 1.6, "#d8d2c2", -0.3 + e * 0.3, 0, 0);
            if (k % 2) return;
            m.cyl(0.04, 0.04, 2.4, 5, "#d9d3c3", 0.75, 0, -0.4);
            m.cyl(1.35, 0.05, 0.5, 8, i % 3 ? "#efe9d8" : "#d98a4c", 0.75, 2.1, -0.4, { cap: false });
          }, ry, g);
          W3D.seats(X, Z, g + 0.42, ry, [[-0.3, 0.1, 0]], true);
        }
      });
    }
    const palms = [
      [41022, 19708], [41028, 19705], [41034, 19709], [41038, 19713], [41043, 19716], [41046, 19722], [41040, 19728], [41036, 19734],
      [41044, 19735], [41031, 19742], [41033, 19752], [41039, 19757], [41044, 19764], [41036, 19770], [41022, 19771], [41028, 19778],
      [41010, 19772], [41004, 19776], [41014, 19782], [40985, 19725], [40988, 19733], [40990, 19740], [40981, 19712], [40976, 19700],
      [40984, 19694], [40978, 19684], [40974, 19672], [41020, 19760], [40983, 19778],
      // The lawns by the flats and Vjal Portomaso.
      [40964, 19956], [40968, 19963], [40974, 19966], [40976, 19957], [40979, 19946], [40983, 19940], [40922, 19968], [40927, 19968],
      [40932, 19967], [40937, 19966], [40919, 19953], [40935, 19953.5],
    ];
    palms.forEach(([x, z], i) => {
      W3D.kit("palm_a", x, z, { s: 1.35 + 0.5 * hash2(i, 6), ry: i * 1.9, solid: false });
      W3D.round(x, z, 0.35, 5);
    });
    const trees = [
      [40968, 19955], [40961, 19961], [40958, 19957], [40982, 19968], [40984, 19982], [41034, 19800], [41040, 19806], [41046, 19798],
      [41050, 19812], [41037, 19818], [41043, 19824], [41052, 19790], [41035, 19812], [40980, 19692], [40988, 19704], [40975, 19692],
      [40968, 19707], [40973, 19718], [40981, 19704], [40886, 19950], [40872, 19934], [40862, 19925], [40898, 19955], [40817, 19810.5],
    ];
    trees.forEach(([x, z], i) => {
      maltaCanopy.plant("broad", x, z, 3.4 + 2 * hash2(i, 8));
      W3D.round(x, z, 0.3, 3);
    });
    // Shrubs along the pavement of the flats.
    for (const [a, b] of [
      [[40843, 19906], [40870, 19934]], [[40874, 19937], [40892, 19948]], [[40914, 19954], [40950, 19953]],
      [[40842, 19834], [40862, 19812]], [[40866, 19809], [40896, 19788]], [[40990, 19945], [40990, 19990]],
    ]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(l / 6);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        put(lerp(a[0], b[0], t), lerp(a[1], b[1], t), (m, near) => {
          m.box(5.4, 0.45, 1.5, "#d8c69c", 0, -0.2, 0, { trim: 3 });
          for (let j = 0; j < (near ? 7 : 3); j++) m.blob(near ? 0.7 : 1.1, 0.5 + 0.4 * hash2(k, j), 0.65, green[(k + j) % 3], (j / (near ? 6 : 2) - 0.5) * 4.6, 0.5, 0.2 * Math.sin(j * 3));
          if (k % 2) m.pane(0.02, 0.02, iron, 0, 0, 0);
        }, facing(a, b));
        W3D.block(lerp(a[0], b[0], t), lerp(a[1], b[1], t), 5.4, 1.5, facing(a, b), undefined, groundH(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) + 0.9, false);
      }
    }
    // Planted islands in the water of the Laguna, and the low wall that closes it to the quay.
    for (const [x, z, r] of [[41073, 19968, 3.4], [41095, 19964, 3], [41084, 19954, 4.2], [41089, 19972, 2.2]]) {
      put(x, z, (m, near) => {
        m.cyl(r, r, 1.9, near ? 18 : 10, "#d9d4c6", 0, -1.2, 0);
        for (let k = 0; k < (near ? 9 : 4); k++) m.blob(0.8, 0.5, 0.8, green[k % 3], r * 0.65 * Math.cos(k * 2.4), 0.9, r * 0.65 * Math.sin(k * 2.4));
      }, 0, 0);
      maltaCanopy.plant("broad", x, z, 4.2, { y: 0.7 });
      W3D.round(x, z, r, 2.4, -1.5);
    }
    for (let i = 0; i < 7; i++) {
      const x = 41069.6 + i * 5.2;
      put(x, 19946.8, (m, near) => {
        m.box(5.25, 1.5, 0.5, "#dcc79c", 0, -0.6, 0, { trim: 1 });
        rail(m, near, 0, 0.85, 0, 5.2, "#e9e8e2", 0.26);
      }, 0, Q);
      W3D.block(x, 19946.8, 5.25, 0.5, 0, 0, Q + 2, false);
    }
  }
  function forecourt() {
    W3D.put(40925, 19764, m => pool(m, true), m => pool(m, false));
    const lawn = i => [40925 + 10.6 * Math.cos((i * TAU) / 32), 19764 + 10.6 * Math.sin((i * TAU) / 32)];
    W3D.skin(Array.from({ length: 32 }, (_, i) => lawn(i)), 0.21);
    W3D.round(40925, 19764, 9.6, 1);
    // The glass roof over the door of the hotel.
    const ry = -0.95;
    W3D.put(40946.6, 19751.4, m => canopy(m, true), m => canopy(m, false), { ry });
    for (const s of both) {
      const [u, v] = turn(s * 3.6, 2.8, ry);
      W3D.block(40946.6 + u, 19751.4 + v, 0.8, 5.2, ry);
    }
    for (const [x, z, r] of [[40909, 19750, -2.4], [40927, 19743, 3.1], [40945, 19772, 1.9], [40912, 19778, 0.2]]) stJuliansSights.standLamp(x, z, r);
    for (const [x, z] of [[40914, 19745.5], [40922, 19742.5], [40934, 19746], [40943, 19777], [40937, 19781]]) {
      W3D.kit("palm_a", x, z, { s: 1.5, ry: x, solid: false });
      W3D.round(x, z, 0.35, 5);
    }
    // The kiosk by the water with its orange tiles.
    put(40932.5, 19796, (m, near) => {
      m.box(8.6, 0.3, 8.6, "#cbb894", 0, -0.1, 0, { trim: 3 });
      for (const a of both) for (const b of both) m.box(0.3, 3, 0.3, "#8a5a36", a * 3, 0.2, b * 3, { trim: 2 });
      m.box(5.2, 1.1, 5.2, "#e6d3a8", 0, 0.2, 0, { trim: 3 });
      m.roof(8.4, 1.4, 8.4, "#c8682f", 0, 3.1, 0, { ridge: 0.02, trim: 4 });
      m.roof(4, 1.1, 4, "#c8682f", 0, 4.4, 0, { ridge: 0.02, trim: 4 });
    }, 0.7, Q);
    W3D.block(40932.5, 19796, 6, 6, 0.7, 0, 6.5);
  }
  function build(row) {
    lots(row);
    steps();
    archway();
    restaurants();
    hedges();
    marina();
    gates();
    ramparts();
    gardens();
    forecourt();
  }

  const roundabout = (x, z) => (x - 40925) ** 2 + (z - 19764) ** 2 < 21 ** 2;
  const here = (x, z) => within(SITE, x, z) && inPoly(SITE, x, z);
  // The map has land where the marina was dug. Its table of the metres to the shore, every 4 m from x0, z0, gets water there.
  function shore(table, x0, z0) {
    const side = 257;
    for (const pool of table.length ? [basin, lagoon] : []) {
      const b = outline(pool), first = (v, from) => Math.max(0, Math.ceil((v - from) / 4)), last = (v, from) => Math.min(side - 1, Math.floor((v - from) / 4));
      for (let j = first(b.z0, z0); j <= last(b.z1, z0); j++)
        for (let i = first(b.x0, x0); i <= last(b.x1, x0); i++) {
          const x = x0 + 4 * i, z = z0 + 4 * j;
          if (!inPoly(pool, x, z)) continue;
          const wall = Math.min(...pool.map((p, k) => segDist(x, z, p, pool[(k + 1) % pool.length])));
          table[j * side + i] = Math.min(table[j * side + i], -Math.max(2, Math.round(wall)));
        }
    }
  }
  // Ground for the far city, which has a point every 16 m only: the lowest around it, or a hill would bulge over the quays.
  const lowest = (x, z) =>
    here(x, z) ? Math.min(...[[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].map(([a, b]) => malta.height(x + a, z + b))) : null;
  // No scattered walls, hedges and trees on the quays, in the courts and in the gardens.
  const open = (x, z) => here(x, z) && inPoly(cleared, x, z);
  // The forecourt is paved from wall to wall. Painted before the roads, which cross it.
  function underlay(g) {
    g.fillStyle = "#ff0080";
    g.beginPath();
    for (const [x, z] of [
      [40878, 19748], [40897, 19738], [40945, 19745], [40962, 19768], [40945, 19780], [40938, 19785], [40918, 19784], [40903, 19791],
      [40898, 19789], [40880, 19797], [40868, 19790],
    ]) g.lineTo(x, z);
    g.closePath();
    g.fill();
  }
  function ground(g) {
    const fill = (pts, colour) => {
      g.fillStyle = colour;
      g.beginPath();
      for (const [x, z] of pts) g.lineTo(x, z);
      g.closePath();
      g.fill();
    };
    fill(COURT, "#ff0080");
    fill(around(40925, 19764, 20, 40), "#ff30a8");
    fill([
      [40819, 19851], [40843, 19853], [40843, 19871], [40838, 19895], [40845, 19904], [40839, 19905], [40832, 19899], [40829, 19893],
      [40828, 19876], [40822, 19868], [40816, 19856],
    ], "#ff0080");
  }
  return { bed, level, prepare, draw, build, open, here, lowest, shore, roundabout, underlay, paving: ground };
})();
