// The world's engine: an island cut into square chunks. Chunks near Emma are built in full detail, chunks further out only
// with simplified big shapes, and the ones left behind are deleted from memory. Load three.js and film/emma.js first.
"use strict";
const CH = 20,
  STEP = 2,
  BOUND = { x0: -210, z0: -110, w: 400, d: 220 }; // chunk size, terrain grid, the map's extent (metres)
const CITY_RING = { rx: 31, rz: 19, width: 5.4 };
const keyOf = (x, z) => Math.floor(x / CH) + "," + Math.floor(z / CH);
const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b) * 2 - 1;
}
const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
// Is this point inside the outline? poly: its corners in order.
const inPoly = (poly, x, z) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i][0],
      b = poly[i][1],
      c = poly[j][0],
      d = poly[j][1];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};
const rectDist = (x, z, r) => {
  const dx = Math.abs(x - r.x) - r.w,
    dz = Math.abs(z - r.z) - r.d;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};

// ---------- terrain: described in island/places.js by LAND (island outline), HILLS, FLATS and PATHS ----------
const LAND = [],
  HILLS = [],
  FLATS = [],
  PATHS = [],
  SKYLINE = []; // SKYLINE: [x, z, turn, foot, width, depth, height, colour] of every house, drawn from afar too
function landDist(x, z) {
  // metres inside the coast; negative at sea
  if (x > 8000) return malta.distance(x, z);
  if (x > 700) return vesuvio.distance(x, z);
  let s = 0;
  for (const c of LAND) s += Math.exp((c.r - segDist(x, z, c.a, c.b || [c.a[0] + 0.01, c.a[1]])) / 9);
  return Math.log(s + 1e-9) * 9 + 3.2 * noise(x * 0.06, z * 0.06) + 1.2 * noise(x * 0.17 + 9, z * 0.17);
}
const ringsOf = p =>
  p.pts.slice(1).map((b, i) => {
    const a = p.pts[i];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + p.w, a, b];
  }); // a circle round every piece of a path
function pathDist(x, z) {
  // pieces whose circle is farther than the best so far are skipped
  let d = 99,
    paved = 0;
  for (const p of PATHS)
    for (const [cx, cz, r, a, b] of p.rings || (p.rings = ringsOf(p))) {
      const q = d + r;
      if (q <= 0 || (x - cx) ** 2 + (z - cz) ** 2 >= q * q) continue;
      const e = segDist(x, z, a, b) - p.w;
      if (e < d) {
        d = e;
        paved = p.paved || 0;
      }
    }
  return [d, paved];
}
function rawHeight(x, z) {
  const d = landDist(x, z);
  let h = lerp(-3.4, 1, smooth(-12, 8, d)),
    wild = smooth(6, 24, d);
  h += wild * (0.55 * noise(x * 0.055 + 3, z * 0.055) + 0.2 * noise(x * 0.16, z * 0.16));
  for (const g of HILLS) h += g.h * Math.exp(-(((x - g.x) ** 2 + (z - g.z) ** 2) / (g.r * g.r))) * smooth(-2, 14, d);
  for (const f of FLATS) {
    const k = 1 - smooth(0, f.soft || 9, f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f));
    if (k > 0) h = lerp(h, f.y, k);
  }
  return h;
}
const HEIGHTS = new Float32Array(512 * 512).fill(NaN); // asked for hundreds of times a frame, so a plain table
// Malta and Italy share a rolling table. Each value keeps the address it belongs to, and the next one on its place replaces it.
const FAR_HEIGHTS = new Float64Array(512 * 512),
  farKeys = new Int32Array(512 * 512);
function farHeight(i, j) {
  const k = (i & 511) * 512 + (j & 511),
    address = i * 32768 + j;
  if (farKeys[k] !== address) {
    FAR_HEIGHTS[k] = (i * STEP > 8000 ? malta : vesuvio).height(i * STEP, j * STEP);
    farKeys[k] = address;
  }
  return FAR_HEIGHTS[k];
}
function gridH(i, j) {
  if (i * STEP > 700) return farHeight(i, j);
  if (Math.abs(i) >= 256 || Math.abs(j) >= 256) return -4;
  const k = (i + 256) * 512 + j + 256;
  let h = HEIGHTS[k];
  if (h !== h) h = HEIGHTS[k] = rawHeight(i * STEP, j * STEP);
  return h;
}
function groundH(x, z) {
  // exactly the height of the drawn triangles
  const i = Math.floor(x / STEP),
    j = Math.floor(z / STEP),
    u = x / STEP - i,
    v = z / STEP - j,
    b = gridH(i + 1, j),
    c = gridH(i, j + 1);
  if (u + v < 1) {
    const a = gridH(i, j);
    return a + (b - a) * u + (c - a) * v;
  }
  const d = gridH(i + 1, j + 1);
  return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
// The same, and how steeply that triangle rises towards x and z. Asks for three heights only, like groundH.
const FACET = { y: 0, x: 0, z: 0 };
function landAt(x, z) {
  const i = Math.floor(x / STEP),
    j = Math.floor(z / STEP),
    u = x / STEP - i,
    v = z / STEP - j,
    b = gridH(i + 1, j),
    c = gridH(i, j + 1),
    low = u + v < 1,
    a = low ? gridH(i, j) : gridH(i + 1, j + 1);
  FACET.x = (low ? b - a : a - c) / STEP;
  FACET.z = (low ? c - a : a - b) / STEP;
  FACET.y = low ? a + (b - a) * u + (c - a) * v : a + (c - a) * (1 - u) + (b - a) * (1 - v);
  return FACET;
}
