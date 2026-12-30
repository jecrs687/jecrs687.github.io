// The world's engine: an island cut into square chunks. Chunks near Emma are built in full detail, chunks further out only
// with simplified big shapes, and the ones left behind are deleted from memory. Load three.js and film/emma.js first.
"use strict";
const CH = 20, STEP = 2, BOUND = { x0: -210, z0: -110, w: 400, d: 220 };       // chunk size, terrain grid, the map's extent (metres)
const CITY_RING = { rx: 31, rz: 19, width: 5.4 };
const keyOf = (x, z) => Math.floor(x / CH) + "," + Math.floor(z / CH);
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b) * 2 - 1; }
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const rectDist = (x, z, r) => { const dx = Math.abs(x - r.x) - r.w, dz = Math.abs(z - r.z) - r.d; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); };

// ---------- terrain: described in places.js by LAND (island outline), HILLS, FLATS and PATHS ----------
const LAND = [], HILLS = [], FLATS = [], PATHS = [], SKYLINE = [];   // SKYLINE: [x, z, turn, foot, width, depth, height, colour] of every house, drawn from afar too
function landDist(x, z) {                          // metres inside the coast; negative at sea
  if (x > 8000) return malta.distance(x,z);
  if (x > 700) return vesuvio.distance(x,z);
  let s = 0; for (const c of LAND) s += Math.exp((c.r - segDist(x, z, c.a, c.b || [c.a[0] + .01, c.a[1]])) / 9);
  return Math.log(s + 1e-9) * 9 + 3.2 * noise(x * .06, z * .06) + 1.2 * noise(x * .17 + 9, z * .17);
}
const ringsOf = p => p.pts.slice(1).map((b, i) => { const a = p.pts[i]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + p.w, a, b]; });   // a circle round every piece of a path
function pathDist(x, z) {                              // pieces whose circle is farther than the best so far are skipped
  let d = 99, paved = 0; for (const p of PATHS) for (const [cx, cz, r, a, b] of p.rings || (p.rings = ringsOf(p))) { const q = d + r; if (q <= 0 || (x - cx) ** 2 + (z - cz) ** 2 >= q * q) continue; const e = segDist(x, z, a, b) - p.w; if (e < d) { d = e; paved = p.paved || 0; } }
  return [d, paved];
}
function rawHeight(x, z) {
  const d = landDist(x, z); let h = lerp(-3.4, 1, smooth(-12, 8, d)), wild = smooth(6, 24, d);
  h += wild * (.55 * noise(x * .055 + 3, z * .055) + .2 * noise(x * .16, z * .16));
  for (const g of HILLS) h += g.h * Math.exp(-(((x - g.x) ** 2 + (z - g.z) ** 2) / (g.r * g.r))) * smooth(-2, 14, d);
  for (const f of FLATS) { const k = 1 - smooth(0, f.soft || 9, f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f)); if (k > 0) h = lerp(h, f.y, k); }
  return h;
}
const HEIGHTS = new Float32Array(512 * 512).fill(NaN);   // asked for hundreds of times a frame, so a plain table
// The home grid is cached. Remote samples come from the atlas or the volcano.
function gridH(i, j) {
  if (i * STEP > 8000) return malta.height(i * STEP, j * STEP);
  if (i * STEP > 700) return vesuvio.height(i * STEP, j * STEP);
  if (Math.abs(i) >= 256 || Math.abs(j) >= 256) return -4;
  const k = (i + 256) * 512 + j + 256; let h = HEIGHTS[k]; if (h !== h) h = HEIGHTS[k] = rawHeight(i * STEP, j * STEP); return h; }
function groundH(x, z) {                            // exactly the height of the drawn triangles
  const i = Math.floor(x / STEP), j = Math.floor(z / STEP), u = x / STEP - i, v = z / STEP - j, b = gridH(i + 1, j), c = gridH(i, j + 1);
  if (u + v < 1) { const a = gridH(i, j); return a + (b - a) * u + (c - a) * v; }
  const d = gridH(i + 1, j + 1); return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

// ---------- what stands where: every cell keeps its build commands, solids, platforms and lamps ----------
const CELLS = new Map(), ROOMS = [];
// Sparse keys keep distant cells from aliasing the island or allocating a country-sized grid.
const CELLAT = Object.create(null), CHUNKAT = Object.create(null), slot = (i,j) => i * 4096 + j;   // the same cells and chunks by number: no text key to build in the busy loops
const cell = k => CELLS.get(k) || (CELLS.set(k, (CELLAT[slot(...k.split(",").map(Number))] = { cmds: [], solids: [], plats: [], lamps: [] })), CELLS.get(k));
const cellAt = (x, z) => CELLAT[slot(Math.floor(x / CH), Math.floor(z / CH))], chunkAt = (x, z) => CHUNKAT[slot(Math.floor(x / CH), Math.floor(z / CH))];
function cellsOver(x, z, r, fn) { for (let i = Math.floor((x - r) / CH); i <= Math.floor((x + r) / CH); i++) for (let j = Math.floor((z - r) / CH); j <= Math.floor((z + r) / CH); j++) fn(cell(i + "," + j)); }
const turn = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return [c * x + s * z, -s * x + c * z]; };
let target = null;                                  // while a wild chunk is planted, its things go here so they can be deleted with it
const W3D = {
  put(x, z, near, far, { y, ry = 0 } = {}) { const c = { x, z, y: y ?? groundH(x, z), ry, near, far }; (target || cell(keyOf(x, z))).cmds.push(c); return c; },
  round(x, z, r, h = 2, y = groundH(x, z)) { const o = { x, z, r, y0: y, y1: y + h }; if (target) target.solids.push(o); else cellsOver(x, z, r + .5, c => c.solids.push(o)); },
  block(x, z, w, d, ry = 0, y0 = groundH(x, z) - 1, y1 = y0 + 6, cam = true) { const o = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1, cam }; if (target) target.solids.push(o); else cellsOver(x, z, Math.hypot(w, d) / 2 + .5, c => c.solids.push(o)); },
  plat(x, z, w, d, ry, top) { const o = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), top }; cellsOver(x, z, Math.hypot(w, d) / 2, c => c.plats.push(o)); },
  lamp(x, y, z, r, col, k = 1) { const o = { x, y, z, r, c: rgbOf(col).map(v => v * k) }; cellsOver(x, z, r, c => c.lamps.push(o)); },
  kit(name, x, z, { ry = 0, s = 1, y, solid = true, dy = 0 } = {}) {
    const e = PACK.head[name]; if (!e) { console.warn("world: no model", name); return; }
    y = (y ?? groundH(x, z)) + dy; const w = (e.max[0] - e.min[0]) * s, h = (e.max[1] - e.min[1]) * s, d = (e.max[2] - e.min[2]) * s, big = h > 1.7 || Math.max(w, d) > 2.6; if (!MODELS[name]) KITS.set(name, big);
    this.put(x, z,
      M => M.model(islandPlant(name, x, z, false, s, y, ry) || model(name), 0, 0, 0, 0, s),
      big ? M => M.model(islandPlant(name, x, z, true, s, y, ry) || coarse(name), 0, 0, 0, 0, s) : null,
      { y, ry });
    const top = LEAVES[name]; if (top) for (let k = 0; k < top.length; k += 2) CROWNS.add(x, y + e.max[1] * s * top[k], z, top[k + 1] * s);
    if (!solid || SOFT.test(name)) return;
    if (THIN.test(name)) this.round(x, z, .28 * Math.min(s, 1.2), h, y);
    else if (Math.max(w, d) > 1.25) { const [cx, cz] = turn((e.min[0] + e.max[0]) / 2 * s, (e.min[2] + e.max[2]) / 2 * s, ry); this.block(x + cx, z + cz, w * .9, d * .9, ry, y - .5, y + (HOLD[name] * s || h), h > 2.4 && Math.min(w, d) > 1.4); }
    else this.round(x, z, (w + d) * .22, h, y);
  },
};
const SOFT = /^(grass|flowers|rug|rocks_small|fern|reeds|picnic|butterfly|bush|seagull|plant_hanging|string_pole|paper_lantern|cushion|torii|crane|airplane|rock_b)/, THIN = /^(tree|palm|lamp|traffic|sign_post|utility|mailbox|bird|floor_lamp|parasol|bollard|cone|mic)/;
// where the leaves of a tree are: how far up (of its height) and how wide. The camera keeps out of them
const LEAVES = { palm_a: [.78, 2.1], palm_b: [.78, 1.9], tree_oak: [.68, 1.7], tree_small: [.75, .9], tree_pine: [.25, 1.2, .52, .9], tree_blossom: [.7, 2], tree_ipe_yellow: [.8, 1.9], tree_ipe_pink: [.72, 1.6] };
// where the top that holds Emma is well below the tallest part
const HOLD = { bicycle: .93, scooter: .74, workbench: .92, bench_city: .5, airport_seats: .75, sofa: .5, fountain: .5, forklift: .95, tv_set: .53, bookshelf_low: .9, checkin_desk: .94, luzzu: .65, sailboat: 1 };
const LEAFY = /^(tree|palm|bush|fern|reeds|flowers|grass|butterfly|plant)/;

// ---------- models: unpacked the first time a chunk needs them ----------
let PACK = null; const MODELS = {}, COARSE = {}, KITS = new Map();   // KITS: models that are placed somewhere but not unpacked yet, and whether they need a far version
// world.pack holds Emma and only the models used here, zipped about seven times smaller (made by tools/pack-world.py). index.html fetches it
// before anything else, or the film's bigger files where a browser can't unzip. Gives back Emma's file; the models go to PACK
async function loadPack(file) {
  const blob = await file, f = ZIP ? unpackWorld(await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : { props: await blob.arrayBuffer() };
  const { head, base } = readPack(f.props); PACK = { buf: f.props, head, base }; return f.emma;
}
function unpackWorld(buf) {                          // tables of different corners back into plain arrays, exactly as Blender wrote them
  const u8 = new Uint8Array(buf), n0 = new DataView(buf).getUint32(0, true), files = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n0))), out = {}; let at = 4 + n0;
  for (const { name, head, size, runs } of files) {
    const h = new TextEncoder().encode(head), base = 4 + h.length, file = new ArrayBuffer(base + size); new DataView(file).setUint32(0, h.length, true); new Uint8Array(file).set(h, 4);
    for (const [off, n, bytes, step, rows] of runs) {
      const T = [, Uint8Array, Uint16Array, , Uint32Array][bytes], to = new T(file, base + off, n), corners = n / step, back = step > 1 ? at : -1; if (step > 1) at += corners * 2;
      const table = new T(rows * step); for (let b = 0; b < bytes; b++) for (let c = 0; c < step; c++) for (let i = 0; i < rows; i++) table[i * step + c] |= u8[at++] << (8 * b);
      for (let i = step; i < table.length; i++) table[i] += table[i - step];
      if (back < 0) to.set(table); else for (let i = 0, fresh = 0; i < corners; i++) { const d = u8[back + i] | (u8[back + corners + i] << 8), row = (d ? fresh - d : fresh++) * step; for (let c = 0; c < step; c++) to[i * step + c] = table[row + c]; }
    }
    out[name] = file;
  }
  return out;
}
function model(name) {
  if (MODELS[name]) return MODELS[name];
  const e = PACK.head[name], p = dequant(PACK.buf, PACK.base, e), c = typed(PACK.buf, PACK.base, e.col, Uint8Array), n = p.length / 3, col = new Uint8Array(n * 4), sway = new Uint8Array(n);
  const lit = e.idx ? typed(PACK.buf, PACK.base, e.idx, Uint16Array) : [], hot = e.gidx ? typed(PACK.buf, PACK.base, e.gidx, Uint16Array) : [], i = new Uint16Array(lit.length + hot.length); i.set(lit); i.set(hot, lit.length);
  // Use the packed colours to separate bench slats from iron legs and fountain stone from water.
  const vehicle = /^(bus|car_sedan|car_hatch|taxi)$/.test(name);
  const stone = /^(rock|stone_lantern|fountain|planter)/.test(name);
  const timber = /^(crate|pallet|fence_wood|bench_city|workbench|coffee_table|gazebo|bookshelf|deck_chair)/.test(name);
  for (let k = 0; k < n; k++) {
    const r = c[k * 3], g = c[k * 3 + 1], b = c[k * 3 + 2];
    col[k * 4] = r; col[k * 4 + 1] = g; col[k * 4 + 2] = b;
    if (stone && Math.max(r, g, b) - Math.min(r, g, b) < 38) col[k * 4 + 3] = 24;
    if (vehicle) {
      const aboveWheels = p[k * 3 + 1] > (name === "bus" ? .77 : .55);
      const glazed = aboveWheels && b > r + 18 && g > r + 9 && (r > 110 || name === "bus");
      if (glazed) col[k * 4 + 3] = 2;
      else if (Math.max(r, g, b) > 100) col[k * 4 + 3] = 1;
    }
    if (name.startsWith("rock")) col[k * 4 + 3] = 7;
    if (name === "fountain" && b > r + 36) col[k * 4 + 3] = r > 181 ? 5 : 4;
    if (timber && r > g + 11 && g > b + 8) col[k * 4 + 3] = 16;
  }
  for (const k of hot) col[k * 4 + 3] = 255;
  if (/^tree_(blossom|ipe)/.test(name)) for (let t = 0; t < lit.length; t += 3) {   // the plate of blossom under the tree becomes single petals
    const v = [i[t], i[t + 1], i[t + 2]]; if (col[v[0] * 4] < 200 || v.some(k => p[k * 3 + 1] > .25)) continue; const m = [0, 2].map(a => (p[v[0] * 3 + a] + p[v[1] * 3 + a] + p[v[2] * 3 + a]) / 3), flat = Math.min(...v.map(k => p[k * 3 + 1])) > .02;
    for (const k of v) for (const a of [0, 1, 2]) p[k * 3 + a] = a === 1 ? .1 : m[a / 2] * 1.5 + (flat ? (p[k * 3 + a] - m[a / 2]) * .32 : 0);
  }
  if (LEAFY.test(name)) for (let k = 0; k < n; k++) sway[k] = clamp((p[k * 3 + 1] - e.min[1]) / Math.max(1, e.max[1] - e.min[1]), 0, 1) ** 1.6 * 200;
  return (MODELS[name] = { p, col, sway, i, fittings: islandDetails.build(name) });
}
function coarse(name) {                              // the far version: corners in the same small box become one
  if (COARSE[name]) return COARSE[name];
  const m = model(name), e = PACK.head[name], size = Math.max(...e.max.map((v, k) => v - e.min[k])) / 9, [lx, ly, lz] = e.min, ids = new Map(), rep = new Uint16Array(m.p.length / 3), P = [], C = [], n = [];
  for (let k = 0; k < rep.length; k++) {
    const c = k * 4, key = ((Math.floor((m.p[k * 3] - lx) / size) * 16 + Math.floor((m.p[k * 3 + 1] - ly) / size)) * 16 + Math.floor((m.p[k * 3 + 2] - lz) / size)) * 1024 + (m.col[c] >> 5) * 128 + (m.col[c + 1] >> 5) * 16 + (m.col[c + 2] >> 5) * 2 + (m.col[c + 3] >> 7);
    let id = ids.get(key); if (id === undefined) { ids.set(key, (id = n.length)); n.push(0); P.push(0, 0, 0); C.push(m.col[k * 4], m.col[k * 4 + 1], m.col[k * 4 + 2], m.col[k * 4 + 3]); }
    rep[k] = id; n[id]++; for (let a = 0; a < 3; a++) P[id * 3 + a] += m.p[k * 3 + a];
  }
  n.forEach((c, id) => { for (let a = 0; a < 3; a++) P[id * 3 + a] /= c; });
  const I = [], seen = new Set(); for (let k = 0; k < m.i.length; k += 3) { const a = rep[m.i[k]], b = rep[m.i[k + 1]], c = rep[m.i[k + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), hi = Math.max(a, b, c), id = (lo * 65536 + (a + b + c - lo - hi)) * 65536 + hi; if (seen.has(id)) continue; seen.add(id); I.push(a, b, c); }
  return (COARSE[name] = { p: Float32Array.from(P), col: Uint8Array.from(C), sway: new Uint8Array(n.length), i: Uint16Array.from(I) });
}

// ---------- the mesh builder: everything in a chunk goes into one mesh, so a whole block is one draw call ----------
const COL = new Map(), rgbOf = c => { let v = COL.get(c); if (!v) COL.set(c, (v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)))); return v; };
const NIGHT = 110, ALWAYS = 255;                     // glow: windows and lamps that light up at night, screens that always shine; 160 to 239 goes on and off (BLINK in town2.js)
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, ids = new Map(), P = [], I = []; for (let k = 0; k < p.count; k++) { const key = [p.getX(k), p.getY(k), p.getZ(k)].map(v => v.toFixed(3)).join(); if (!ids.has(key)) { ids.set(key, P.length / 3); P.push(p.getX(k), p.getY(k), p.getZ(k)); } I.push(ids.get(key)); } return { P, I }; })();
// 1 and 2 are vehicle paint and glass.
// Surface tags 4–7 denote ponds, jets, foliage and rocks. 8 = masonry,
// 9 and 10 use packed vehicle normals. 11 is weathered road paint.
// 16 = wood, 24 = plaster/stone, 32 = tile. Window tags hold the four
// corners and an optional blind, starting at 40 by day and 96 when lit.
const timberPaint = new Set(["#8a5a34", "#a8743f", "#c99a5f", "#6b3f22", "#8a5f36", "#b98a5c", "#7a5230", "#5a3a26", "#b98450", "#b57842", "#c78a51", "#ba8048", "#e2b478"]);
class Builder {
  constructor() { this.cap = 1 << 14; this.pos = new Float32Array(this.cap * 3); this.col = new Uint8Array(this.cap * 4); this.lit = new Uint8Array(this.cap * 4); this.icap = 1 << 16; this.idx = new Uint32Array(this.icap); this.reset(0, 0); }
  reset(ox, oz) { this.n = this.ni = 0; this.ox = ox; this.oz = oz; this.signs = []; this.halos = []; this.at(0, 0, 0, 0); }
  at(x, y, z, ry) { this.x = x - this.ox; this.y = y; this.z = z - this.oz; this.ry = ry; this.c = Math.cos(ry); this.s = Math.sin(ry); }
  // Foliage colours are olive to yellow-green. Painted timber is bluer, so
  // green doors, shutters and balconies keep their flat faces.
  // x: the shape's own offset, which is its whole position for a builder left at the origin.
  leafy(col, size, x = 0) {
    if (this.x + this.ox + x < 8000 || size < .2) return false;
    const [r, g, b] = rgbOf(col);
    return g > r * 1.04 && r > b * 1.08 && g > b * 1.3 && g < 190;
  }
  // A spray of leaves: tags 33 to 36 hold the corners of the picture.
  leaf(x, y, z, nx, ny, nz, size, rgb, seed) {
    const a = hash2(seed, 5) * TAU, tilt = .32 + .5 * hash2(seed, 9);
    let ux = -nz, uz = nx, l = Math.hypot(ux, uz); if (l < .05) { ux = 1; uz = 0; l = 1; } ux /= l; uz /= l;
    const wx = -uz * ny, wy = uz * nx - ux * nz, wz = ux * ny, c = Math.cos(a), s = Math.sin(a), k = .72 + .5 * hash2(seed, 3), f = this.n;
    const ax = ux * c + wx * s, ay = wy * s, az = uz * c + wz * s, bx = (wx * c - ux * s) * (1 - tilt * .5) + nx * tilt, by = wy * c * (1 - tilt * .5) + ny * tilt, bz = (wz * c - uz * s) * (1 - tilt * .5) + nz * tilt;
    for (const [i, j] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) this.v(x + (ax * i + bx * j) * size, y + (ay * i + by * j) * size, z + (az * i + bz * j) * size, Math.min(255, rgb[0] * k), Math.min(255, rgb[1] * k), Math.min(255, rgb[2] * k), 33 + (i > 0 ? 1 : 0) + 2 * j, 34 + 26 * j);
    this.t(f, f + 1, f + 2); this.t(f, f + 2, f + 3); this.t(f, f + 2, f + 1); this.t(f, f + 3, f + 2);
  }
  sprays(area, size, col, x, z, at) {
    const n = Math.min(LOW ? 90 : 420, Math.max(LOW ? 7 : 12, Math.round(area / (size * size) * (LOW ? .9 : 2.3)))), rgb = rgbOf(col), seed = (x * 131 + z * 71) | 0;
    this.room(n * 4, n * 12);
    for (let i = 0; i < n; i++) { const [px, py, pz, nx, ny, nz] = at(hash2(i, seed), hash2(i + 501, seed), i); this.leaf(px, py, pz, nx, ny, nz, size * (.75 + .5 * hash2(i, seed + 7)), rgb, i + seed); }
  }
  room(v, i) {
    if (this.n + v > this.cap) { while (this.n + v > this.cap) this.cap *= 2; for (const [k, m] of [["pos", 3], ["col", 4], ["lit", 4]]) { const a = new this[k].constructor(this.cap * m); a.set(this[k]); this[k] = a; } }
    if (this.ni + i > this.icap) { while (this.ni + i > this.icap) this.icap *= 2; const a = new Uint32Array(this.icap); a.set(this.idx); this.idx = a; }
  }
  v(x, y, z, r, g, b, a = 0, sway = 0) {
    const n = this.n++, p = n * 3, q = n * 4; this.pos[p] = this.x + this.c * x + this.s * z; this.pos[p + 1] = this.y + y; this.pos[p + 2] = this.z - this.s * x + this.c * z;
    this.col[q] = r; this.col[q + 1] = g; this.col[q + 2] = b; this.col[q + 3] = a; this.lit[q] = this.lit[q + 1] = this.lit[q + 2] = 0; this.lit[q + 3] = sway; return n;
  }
  t(a, b, c) { this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  model(m, x, y, z, ry = 0, s = 1) {
    if (m.fittings) this.model(m.fittings, x, y, z, ry, s);
    const n = m.p.length / 3, first = this.n, c0 = Math.cos(ry) * s, s0 = Math.sin(ry) * s; this.room(n, m.i.length);
    for (let k = 0; k < n; k++) { const a = m.p[k * 3], b = m.p[k * 3 + 2], q = k * 4; this.v(x + c0 * a + s0 * b, y + m.p[k * 3 + 1] * s, z - s0 * a + c0 * b, m.col[q], m.col[q + 1], m.col[q + 2], m.col[q + 3], m.sway[k]); }
    for (let k = 0; k < m.i.length; k++) this.idx[this.ni++] = first + m.i[k];
  }
  // a box standing on y; tx, tz shrink the top; shade darkens the foot
  box(w, h, d, col, x = 0, y = 0, z = 0, { ry = 0, glow = 0, tx = 1, tz = 1, shade = .86, trim = 0 } = {}) {
    if (!glow && !trim && Math.min(w, h, d) > .24 && this.leafy(col, 1, x)) {      // a clipped hedge
      const c = Math.cos(ry), s = Math.sin(ry), A = [h * d, h * d, h * w, h * w, w * d], sum = A.reduce((p, q) => p + q, 0);
      this.sprays(sum, clamp(Math.min(w, h, d) * .5, .2, .5), col, x, z, (u, q, i) => {
        let r = hash2(i, 77) * sum, k = 0; while (k < 4 && r > A[k]) r -= A[k++];
        const top = k === 4, side = k < 2, e = k % 2 ? 1 : -1, X = top || !side ? u - .5 : e * .46, Y = top ? .93 : q * .95, Z = top ? q - .5 : side ? u - .5 : e * .46, m = 1 + (tx - 1) * Y, o = 1 + (tz - 1) * Y;
        const px = X * w * m, pz = Z * d * o, nx = side && !top ? e : 0, nz = side || top ? 0 : e; return [x + c * px + s * pz, y + Y * h, z - s * px + c * pz, c * nx + s * nz, top ? 1 : .15, c * nz - s * nx];
      });
      w *= .94; d *= .94; h *= .95; shade *= .7; glow = 0; trim = .75;            // the dark inside: tag 6
    }
    this.room(8, 36); const [r, g, b] = rgbOf(col), c = Math.cos(ry), s = Math.sin(ry), f = this.n, k = glow ? 1 : shade;
    const surface = glow || trim * 8 || (Math.max(w, d, h) < .46 ? 0 : timberPaint.has(col) ? 16
      : Math.max(w, d) > 1.4 && (h > .42 || Math.min(w, d) > 1.8) ? 24 : 0);
    for (const [u, q] of [[0, k], [1, 1]]) for (const [i, j] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const a = i * w * (u ? tx : 1), e = j * d * (u ? tz : 1); this.v(x + c * a + s * e, y + h * u, z - s * a + c * e, r * q, g * q, b * q, surface); }
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { this.t(f + i, f + 4 + i, f + j); this.t(f + j, f + 4 + i, f + 4 + j); }
    this.t(f + 4, f + 7, f + 5); this.t(f + 5, f + 7, f + 6); this.t(f, f + 1, f + 3); this.t(f + 1, f + 2, f + 3);
  }
  // a flat panel facing +z (before ry)
  pane(w, h, col, x, y, z, { ry = 0, glow = 0, trim = 0 } = {}) {
    this.room(4, 6); const [r, g, b] = rgbOf(col), c = Math.cos(ry), s = Math.sin(ry), f = this.n;
    const glass = (!glow || glow === NIGHT) && (trim === 5 || (!trim && w >= .45 && h >= .45 && w < 3.1
      && (b > r + 17 && g > r || col === "#f3d9a4" || glow === NIGHT)));
    const surface = glow || trim * 8 || (timberPaint.has(col) ? 16 : w > 1.4 && h > 1.4 ? 24 : 0);
    const windowTag = glass && (glow ? 96 : 40) + (w > .44 && h > .5 && hash2((x + z) * 29, y * 13) < .3 ? 4 : 0);
    for (const [i, j] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) this.v(x + c * i * w, y + j * h, z - s * i * w, r, g, b, glass ? windowTag + i + .5 + 2 * j : surface);
    this.t(f, f + 1, f + 2); this.t(f, f + 2, f + 3);
  }
  floor(w, d, col, x, y, z, { ry = 0, glow = 0, trim = 0 } = {}) { this.room(4, 6); const [r, g, b] = rgbOf(col), c = Math.cos(ry), s = Math.sin(ry), f = this.n, surface = glow || trim * 8 || (w > .3 && d > .3 && timberPaint.has(col) ? 16 : 0); for (const [i, j] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) this.v(x + c * i * w + s * j * d, y, z - s * i * w + c * j * d, r, g, b, surface); this.t(f, f + 2, f + 1); this.t(f, f + 3, f + 2); }
  cyl(r0, r1, h, seg, col, x = 0, y = 0, z = 0, { glow = 0, shade = .88, cap = true, water = false } = {}) {   // r0 at the foot
    if (water) glow = 4;
    if (!glow && Math.max(r0, r1) > .24 && h > .5 && this.leafy(col, 1, x)) {        // a cypress or a clipped cone
      const R = Math.max(r0, r1), size = clamp(R * .66, .22, .7);
      this.sprays(Math.PI * (r0 + r1) * h, size, col, x, z, (u, q) => { const a = u * TAU, t = q * .97, r = (r0 + (r1 - r0) * t) * .9; return [x + Math.cos(a) * r, y + t * h, z + Math.sin(a) * r, Math.cos(a) * .95, .3, Math.sin(a) * .95]; });
      r0 *= .68; r1 *= .68; shade *= .72; glow = 6;
    }
    this.room(seg * 2 + 1, seg * 9); const [r, g, b] = rgbOf(col), f = this.n, k = glow ? 1 : shade;
    for (let i = 0; i < seg; i++) { const a = i / seg * TAU; this.v(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0, r * k, g * k, b * k, glow); this.v(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1, r, g, b, glow); }
    for (let i = 0; i < seg; i++) { const a = f + i * 2, c = f + ((i + 1) % seg) * 2; this.t(a, a + 1, c); this.t(c, a + 1, c + 1); }
    if (cap && r1 > .01) { const m = this.v(x, y + h, z, r, g, b, glow); for (let i = 0; i < seg; i++) this.t(m, f + ((i + 1) % seg) * 2 + 1, f + i * 2 + 1); }
  }
  beam(a, b, r, col, { glow = 0 } = {}) {              // a square bar between two points
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, up = Math.abs(d[1] / L) > .9 ? [1, 0, 0] : [0, 1, 0], X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = X(d, up); const l = Math.hypot(...u); u = u.map(v => v / l * r); const w = X(u, d).map(v => v / L), [cr, cg, cb] = rgbOf(col), f = this.n; this.room(8, 24);
    for (const p of [a, b]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.v(p[0] + u[0] * i + w[0] * j, p[1] + u[1] * i + w[1] * j, p[2] + u[2] * i + w[2] * j, cr, cg, cb, glow);
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { this.t(f + i, f + 4 + i, f + j); this.t(f + j, f + 4 + i, f + 4 + j); }
  }
  wire(a, b, sag, col = "#1b1b22", r = .012, n = 6) { let p = a; for (let i = 1; i <= n; i++) { const u = i / n, q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; this.beam(p, q, r, col); p = q; } }
  blob(rx, ry, rz, col, x, y, z, { glow = 0, rough = .12, sway = 0 } = {}) {
    if ((glow === 6 && this.x + this.ox + x > 8000 && Math.min(rx, rz) > .2) || (!glow && this.leafy(col, Math.min(rx, rz), x))) {
      const m = (rx + ry + rz) / 3, slim = Math.min(rx, rz);
      // On a tall slim crown the sprays lie along its height and cover every side.
      if (ry > slim * 1.7) this.sprays(TAU * slim * ry * 1.7, clamp(slim * .72, .18, .7), col, x, z, (u, q) => { const a = u * TAU, h = q * 1.86 - .95, l = Math.sqrt(Math.max(.02, 1 - h * h)); return [x + Math.cos(a) * l * rx * .84, y + h * ry * .92, z + Math.sin(a) * l * rz * .84, Math.cos(a) * .95, .3, Math.sin(a) * .95]; });
      else this.sprays(4 * Math.PI * m * m, clamp(m * .56, .16, .85), col, x, z, (u, q) => { const a = u * TAU, ny = 1 - q * 1.72, l = Math.sqrt(Math.max(0, 1 - ny * ny)); return [x + Math.cos(a) * l * rx * .86, y + ny * ry * .86, z + Math.sin(a) * l * rz * .8, Math.cos(a) * l, ny, Math.sin(a) * l]; });
      rx *= .68; ry *= ry > slim * 1.7 ? .86 : .68; rz *= .68; glow = 6; col = "#" + rgbOf(col).map(v => Math.round(v * .58).toString(16).padStart(2, "0")).join("");
    }
    this.room(ICO.P.length / 3, ICO.I.length); const [r, g, b] = rgbOf(col), f = this.n;
    for (let k = 0; k < ICO.P.length; k += 3) { const j = 1 + (hash2(k + (x * 97 | 0), (z * 89 | 0) + (y * 31 | 0)) - .5) * rough * 2, q = .9 + .1 * ICO.P[k + 1]; this.v(x + ICO.P[k] * rx * j, y + ICO.P[k + 1] * ry * j, z + ICO.P[k + 2] * rz * j, r * q, g * q, b * q, glow, sway); }
    for (const i of ICO.I) this.idx[this.ni++] = f + i;
  }
  roof(w, h, d, col, x, y, z, { ry = 0, ridge = 1, under = "#5a4636", trim = 4 } = {}) {   // ridge along x; ridge < 1 makes a hipped roof
    this.room(12, 24); const [r, g, b] = rgbOf(col), c = Math.cos(ry), s = Math.sin(ry), V = (a, e, i, k = 1) => this.v(x + c * a + s * i, y + e, z - s * a + c * i, r * k, g * k, b * k, trim * 8), W = w / 2, D = d / 2, R = W * ridge;
    const p = [V(-W, 0, -D, .85), V(W, 0, -D, .85), V(W, 0, D, .85), V(-W, 0, D, .85), V(-R, h, 0), V(R, h, 0)]; this.t(p[3], p[2], p[5]); this.t(p[3], p[5], p[4]); this.t(p[1], p[0], p[4]); this.t(p[1], p[4], p[5]); this.t(p[0], p[3], p[4]); this.t(p[2], p[1], p[5]);
    const u = rgbOf(under), q = [[-W, -D], [W, -D], [W, D], [-W, D]].map(([a, i]) => this.v(x + c * a + s * i, y - .01, z - s * a + c * i, ...u)); this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]);
  }
  tuft(x, y, z, h, col, tip) {                        // three blades of grass, seen from both sides
    this.room(9, 18); const A = rgbOf(col), B = rgbOf(tip); for (let i = 0; i < 3; i++) { const a = hash2(x * 911 + i, z * 733) * TAU, w = h * .16, l = h * .35, c = Math.cos(a), s = Math.sin(a), f = this.n; this.v(x - s * w, y - .02, z + c * w, ...A); this.v(x + s * w, y - .02, z - c * w, ...A); this.v(x + c * l, y + h * (.8 + .4 * hash2(i, x * 77)), z + s * l, ...B, 0, 90); this.t(f, f + 1, f + 2); this.t(f, f + 2, f + 1); }
  }
  sign(S, w, h, x, y, z, { ry = 0, both = false } = {}) {
    const face = (r, dx, dz) => { const c = Math.cos(r), s = Math.sin(r); this.signs.push({ S, q: [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]].map(([i, j]) => { const a = x + dx + c * i * w, b = z + dz - s * i * w; return [this.x + this.c * a + this.s * b, this.y + y + j * h, this.z - this.s * a + this.c * b]; }) }); };
    face(ry, 0, 0); if (both) face(ry + Math.PI, 0, 0);
  }
  halo(x, y, z, size, col, k = 1, flat = false) { this.halos.push([this.x + this.c * x + this.s * z, this.y + y, this.z - this.s * x + this.c * z, size, rgbOf(col), k, flat ? 0 : 1]); }
  shine(lamps, from, to) {                            // bake the lamps into the corners: night lighting that costs nothing to draw
    const P = this.pos, L = this.lit;
    for (let k = from; k < to; k++) {
      // Smooth vehicle panels use the light bytes for their packed normals.
      if(this.col[4*k+3]===9 || this.col[4*k+3]===10) continue;
      let r = 0, g = 0, b = 0; const x = P[k * 3] + this.ox, y = P[k * 3 + 1], z = P[k * 3 + 2] + this.oz; for (const l of lamps) { const dx = x - l.x, dy = y - l.y, dz = z - l.z, d = dx * dx + dy * dy + dz * dz, R = l.r * l.r; if (d >= R) continue; const f = (1 - d / R) ** 2; r += l.c[0] * f; g += l.c[1] * f; b += l.c[2] * f; } L[k * 4] = Math.min(255, r); L[k * 4 + 1] = Math.min(255, g); L[k * 4 + 2] = Math.min(255, b); }
  }
  geometry(layer = null) {
    const g = new THREE.BufferGeometry(), n = this.n, A = (k, m, norm) => new THREE.BufferAttribute(this[k].slice(0, n * m), m, norm);
    g.setAttribute("col", A("col", 4, true)); g.setAttribute("lit", A("lit", 4, true));
    const I = this.idx.subarray(0, this.ni); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I.slice(), 1));
    const P = this.pos, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < n * 3; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z; }
    g.boundingSphere = n ? new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2) : new THREE.Sphere();
    // Chunk-local, power-of-two units keep shared edges aligned. Near details
    // get at least millimetre precision. Moving objects keep float coordinates.
    const extent = Math.max(...hi, -Math.min(...lo));
    const units = Math.min(4096, 2 ** Math.floor(Math.log2(32767 / Math.max(1, extent))));
    if (layer && units >= (layer === "near" ? 1024 : 128)) {
      const pos = new Int16Array(n * 3);
      for (let i = 0; i < pos.length; i++) pos[i] = Math.round(P[i] * units);
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.userData.units = units;
      g.boundingSphere.center.multiplyScalar(units);
      g.boundingSphere.radius = (g.boundingSphere.radius + .2) * units;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi)).expandByScalar(.2);
      g.boundingBox.min.multiplyScalar(units);
      g.boundingBox.max.multiplyScalar(units);
    } else {
      g.setAttribute("position", A("pos", 3));
      g.boundingSphere.radius += .2;
    }
    return g;
  }
}

// ---------- signs: all lettering is painted once into one shared picture ----------
const ATLAS = (() => { const c = document.createElement("canvas"); c.width = 2048; c.height = 2048; return { c, y: 0, rows: [], g: c.getContext("2d"), tex: null }; })();
function paintSign(w, h, draw, glow = 0) {
  const A = ATLAS; let q = A.rows.find(q => h <= q.h && h > q.h * .7 && q.x + w <= 2048);   // signs of about the same height share a row
  // When no new row fits, use spare width beside taller signs before
  // wrapping to the top of the sheet and overwriting earlier artwork.
  if (!q && A.y + h > A.c.height) q = A.rows.find(row => h <= row.h && row.x + w <= A.c.width);
  if (!q) { if (A.y + h > 2048) { console.warn("world: sign sheet is full"); A.y = 0; } A.rows.push(q = { x: 0, y: A.y, h }); A.y += h + 4; }
  const { x, y } = q, g = A.g; q.x += w + 4; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
  return { u0: (x + 1) / 2048, v1: 1 - (y + 1) / 2048, u1: (x + w - 1) / 2048, v0: 1 - (y + h - 1) / 2048, glow };
}
function sign(text, { w = 256, h = 72, bg = "#20304c", fg = "#fff", size, glow = 0, vertical = false, border = null, sub = null, font = "'Dela Gothic One', 'Hiragino Sans', sans-serif" } = {}) {
  return paintSign(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = Math.min(w, h) * .07; g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth); }
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; const s = [...text];
    if (vertical) { const k = Math.min(w * .74, h * .92 / s.length); g.font = `${k}px ${font}`; s.forEach((c, i) => g.fillText(c, w / 2, h / 2 + (i - (s.length - 1) / 2) * k * 1.04)); return; }
    let k = size || h * (sub ? .42 : .6); g.font = `${k}px ${font}`; const m = g.measureText(text).width; if (m > w * .88) { k *= w * .88 / m; g.font = `${k}px ${font}`; } g.fillText(text, w / 2, h * (sub ? .38 : .53));
    if (sub) { let q = h * .2; g.font = `700 ${q}px 'Zen Kaku Gothic New', sans-serif`; const n = g.measureText(sub).width; if (n > w * .88) g.font = `700 ${q * w * .88 / n}px 'Zen Kaku Gothic New', sans-serif`; g.fillText(sub, w / 2, h * .76); }
  }, glow);
}

// ---------- materials ----------
const U = { ...landscape.textures, uCloudTint: { value: new THREE.Color() }, uWake: { value: new THREE.Vector3() }, uDetail: { value: 1 }, uTime: { value: 0 }, uNight: { value: 0 }, uDay: { value: 1 }, uSplat: { value: null }, uBox: { value: new THREE.Vector4(BOUND.x0, BOUND.z0, BOUND.w, BOUND.d) }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uSkyTop: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() } };
const VERT = `attribute vec4 col; attribute vec4 lit; uniform float uTime; varying vec4 vC; varying vec3 vL; varying vec4 vSurface;\n`;
const VERT_MAIN = `vC = vec4(pow(col.rgb, vec3(2.2)), col.a); vL = lit.rgb; vec3 wp = (modelMatrix * vec4(position, 1.)).xyz;
  vSurface = vec4(wp, lit.a);
  float sw = lit.a * lit.a / max(.00001, length(modelMatrix[0].xyz)); transformed.x += sin(uTime * 1.5 + wp.x * .5 + wp.z * .3) * .16 * sw; transformed.z += cos(uTime * 1.2 + wp.z * .5) * .1 * sw;`;
const FRAG = `uniform float uNight, uTime; varying vec4 vC; varying vec3 vL; varying vec4 vSurface;\n`;
const FRAG_GLOW = `float ph = fract(uTime * .4 + (vC.a - .627) * 3.2), gl = vC.a > .97 ? 1.15 : vC.a > .6 ? 1.15 * smoothstep(0., .06, ph) * (1. - smoothstep(.42, .48, ph)) : vC.a > .45 ? .55 : vC.a > .2 ? uNight * .62 : 0.; totalEmissiveRadiance += diffuseColor.rgb * (gl + vL * max(uNight, .3) * 1.35);`;
function worldMaterial(extra) {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);").replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT_MAIN);
    s.fragmentShader = FRAG + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vC.rgb;");
    // A thin leaf scatters warm light towards the viewer when backlit.
    s.fragmentShader = "uniform vec3 uSun, uSunCol; uniform float uDetail;\n" + islandSurfaces.relief + s.fragmentShader
      .replace("#include <emissivemap_fragment>", `
        ${FRAG_GLOW}
        if (vSurface.w > .02) {
          vec3 sun = mat3(viewMatrix) * uSun;
          float through = max(0., dot(-sun, normal) * .75 + .25);
          float phase = pow(max(0., dot(-sun, normalize(vViewPosition))), 4.);
          float thin = smoothstep(.02, .34, vSurface.w);
          totalEmissiveRadiance += sqrt(diffuseColor.rgb) * uSunCol * vec3(1., .91, .62)
            * thin * through * (.085 + .45 * phase) * (1. - .85 * uNight);
        }`);
    // Use horizontal distance for regional fog. A roof directly beneath a
    // flying player should stay clear, even above Mercury Tower.
    if(!extra || m===MAT_GROUND) s.fragmentShader=s.fragmentShader.replace("#include <fog_fragment>", `
      #ifdef USE_FOG
        vec3 delta=vViewPosition*mat3(viewMatrix);
        float range=sceneEye().x>8000. ? length(delta.xz):vFogDepth;
        float haze=smoothstep(fogNear,fogFar,range)*.74;
        // Clear Mediterranean air: stone keeps its colour for several hundred
        // metres and only the far shores turn pale.
        if(sceneEye().x>8000.) haze=.7*(1.-exp(-max(0.,range-25.)/950.));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
      #endif`);
    if (extra) extra(s);
    if (!s.instancing && (!extra || s.uniforms.uHole)) islandSurfaces.solids(s);
    islandDaylight.light(s);
  };
  m.customProgramCacheKey = () => extra ? "world-" + m.id : "world"; return m;
}
const MAT = worldMaterial();
// the ground reads a small map of the island (paths, coast, paving) so paths have clean curved edges on a coarse mesh
const MAT_GROUND = worldMaterial(function ground(s) {
  s.vertexShader = s.vertexShader.replace("varying vec3 vL;", "varying vec3 vL; varying vec3 vW; attribute vec4 lie; varying vec2 vLie;").replace("vL = lit.rgb;", "vL = lit.rgb; vLie = lie.xy; vW = (modelMatrix * vec4(position, 1.)).xyz;");
  s.fragmentShader = landscape.terrain + `uniform sampler2D uSplat, uGrain;
  uniform vec3 uSkyLow, uSkyTop;
  uniform sampler2D uStreetShade, uMirror, uSlabs, uSlabsN, uRoofs;
  uniform float uSlabsReady, uSlabsNReady;
  uniform mat4 uMirrorVP;
  uniform float uShadowReach, uMirrorOn;
  uniform vec4 uBox; varying vec3 vW; varying vec2 vLie; float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
  vec2 h22(vec2 p){ return vec2(h21(p + 3.7), h21(p + 19.1)); }
  // Years of repairs: trenches filled with newer asphalt, sealed joints,
  // crazed areas, oil under parked cars and grit rubbed smooth by tyres.
  float gRoadGloss = 0.;
  vec3 roadWear(vec3 tar, vec2 p, float dist) {
    tar *= vec3(1.42, 1.38, 1.3);             // sun-bleached limestone asphalt
    float near = 1. - smoothstep(14., 46., dist), px = fwidth(p.x) + fwidth(p.y);
    vec2 q = mat2(.94, .342, -.342, .94) * p;
    for (int i = 0; i < 2; i++) {
      vec2 size = i == 0 ? vec2(11.7, 8.3) : vec2(6.1, 14.9), id = floor(q / size + float(i) * .37), f = (fract(q / size + float(i) * .37) - .5) * size;
      vec2 r = h22(id + float(i) * 51.), half_ = i == 0 ? vec2(.45 + 1.9 * r.x, .3 + .8 * r.y) : vec2(.24 + .3 * r.x, 2. + 4. * r.y);
      vec2 d = abs(f - (r - .5) * 3.) - half_ + .05 * (sn(p * 3.1) - .5); float e = max(d.x, d.y), has = step(.5, h21(id + 8.3));
      float inside = has * (1. - smoothstep(-.02 - px, .02 + px, e)), seal = has * (1. - smoothstep(.02, .05 + px, abs(e))) * near;
      tar = mix(tar, r.y < .55 ? tar * .56 : tar * 1.34, inside * (.62 + .3 * sn(p * 2.7))); tar *= 1. - .58 * seal; gRoadGloss += seal * .3;
    }
    if (near > .01) {
      vec2 c = p * 2.9 + .55 * vec2(sn(p * 2.3), sn(p * 2.3 + 40.)), i = floor(c), f = c - i; float a = 9., b = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), g = o + h22(i + o) - f; float l = dot(g, g); if (l < a) { b = a; a = l; } else b = min(b, l); }
      float worn = smoothstep(.57, .72, sn(p * .13 + 9.) * .7 + sn(p * .37) * .3) * smoothstep(.36, .62, sn(p * 1.7 + 60.)), crack = (1. - smoothstep(.004, .016 + px * 1.6, sqrt(b) - sqrt(a))) * worn * min(1., .02 / (px + .004));
      tar *= 1. - .55 * crack * near;
      vec2 spot = floor(p * .42), s2 = fract(p * .42) - .5 - (h22(spot + 5.) - .5) * .7;
      float oil = step(.62, h21(spot + 2.)) * (1. - smoothstep(.02, .17, length(s2) + .1 * (sn(p * 5.) - .5)));
      tar *= 1. - .42 * oil * near; gRoadGloss += oil * .25;
      vec2 stoneId = floor(p * 88.); float grit = h21(stoneId); tar *= 1. + (grit - .47) * .5 * (1. - smoothstep(.004, .02, px));
    }
    float dust = smoothstep(.45, .8, sn(p * .09 + 31.)); return mix(tar, tar * 1.25 + vec3(.014, .011, .007), dust * .5);
  }\n` + s.fragmentShader.replace("diffuseColor.rgb *= vC.rgb;", `
    vec4 sp = texture2D(uSplat, (vW.xz - uBox.xy) / uBox.zw);
    vec2 pos = vW.xz;
    if (pos.x > 700. && pos.x < 8000.) sp = vec4(0.,1.,0.,1.);
    float macro = sn(pos * .24), mottle = sn(pos * 1.5);
    float wob = (.14 * (mottle - .5) + .08 * (sn(pos * 8.) - .5)) * (1. - step(.25, sp.b));
    float width = mix(.075, .012, step(.25, sp.b));
    float on = smoothstep(.5 - width, .5 + width, sp.r + wob);
    float paving = on * smoothstep(.24, .48, sp.b);
    // Keep the asphalt continuous under vehicles and markings, including distant chunks.
    vec2 block = abs(pos) - vec2(${CITY_RING.rx.toFixed(1)}, ${CITY_RING.rz.toFixed(1)});
    float laneEdge = abs(max(block.x, block.y)) - ${CITY_RING.width / 2};
    float ring = 1. - smoothstep(-.04, .04, laneEdge);
    float road = max(ring, smoothstep(.68, .92, sp.b));
    float beach = 1. - smoothstep(.18, .82, vW.y + .19 * (mottle - .5));
    // Match the two terrain axes across path boundaries. Derivatives are
    // evaluated before selecting a material, even at the road's outer edge.
    vec2 drift = vec2(macro, sn(pos * .3 + 21.)) * .26;
    vec2 field = (pos + drift) * .38;
    vec2 footway = (pos + drift) * .32;
    vec2 street = pos * .115;
    vec2 grassUV = landUV(field, vec2(0., 1.));
    vec2 sandUV = landUV(field, vec2(1., 1.));
    vec2 soilUV = landUV(footway, vec2(0., 0.));
    vec2 roadUV = landUV(street, vec2(1., 0.));
    vec3 grass = texture2D(uLandColor, grassUV).rgb;
    vec3 sand = texture2D(uLandColor, sandUV).rgb;
    vec3 soil = texture2D(uLandColor, soilUV).rgb;
    vec3 asphalt = texture2D(uLandColor, roadUV).rgb;
    vec3 gc = vC.rgb * (.84 + .17 * macro + .16 * mottle);
    // Iron-rich red sand at Ramla and ochre on the two western beaches.
    if (pos.x > 8000.) {
      float red = 1. - smoothstep(133.,222.,length(pos-vec2(22056.,4135.)));
      float ochre = 1. - smoothstep(90.,208.,min(length(pos-vec2(27478.,18541.)),length(pos-vec2(27464.,18948.))));
      float shore = max(red,ochre) * (1. - smoothstep(1.,4.,vW.y));
      beach = max(shore,beach);
      gc = mix(gc,mix(vec3(.79,.49,.217),vec3(.66,.281,.104),red)*(.81+.28*mottle),shore);
    }
    if(pos.x>8000.) {
      // Split dry exposed ground into weathered stone, sage scrub and ochre
      // soil. Preserve the authored sand colours on the low beach shelves.
      float beds=sn(pos*.067+.23*macro);
      float herb=smoothstep(.46,.63,beds+.26*(macro-.5)+.14*(mottle-.5));
      vec3 tint=mix(vec3(.92,.89,.94),vec3(.39,.53,.58),herb);
      // The land-use mask distinguishes gardens from maquis and cropped land.
      float garden=smoothstep(.2,.37,sp.g)*(1.-smoothstep(.48,.6,sp.g));
      float brush=smoothstep(.5,.67,sp.g)*(1.-smoothstep(.76,.83,sp.g));
      tint=mix(tint,vec3(.27,.49,.35),garden);
      tint=mix(tint,mix(vec3(.54,.48,.45),vec3(.19,.32,.23),herb),brush);
      float axis=(sp.g*255.-220.)*.08976;
      float row=dot(pos,vec2(-sin(axis),cos(axis)))*1.19+.05*mottle;
      float furrow=.5+.5*cos(6.283*row)*(1.-smoothstep(.12,.6,fwidth(row)));
      float crop=smoothstep(.2,.8,beds*.54+furrow*.49+.18*(mottle-.5));
      tint=mix(tint,mix(vec3(.79,.45,.33),vec3(.18,.43,.24),crop),smoothstep(.83,.86,sp.g));
      gc*=mix(vec3(1.),tint,smoothstep(1.8,5.5,vW.y));
      float cliff=1.-smoothstep(78.,132.,length(pos-vec2(30543.,27429.)));
      gc*=mix(vec3(1.),mix(vec3(.31,.44,.36),vec3(.74,.58,.56),herb),cliff);
    }
    vec3 dirt = vec3(.31, .177, .091);
    vec3 tar = vec3(.066, .063, .069);
    float visible = uLandColorReady * (1. - smoothstep(26., 70., vViewPosition.z));
    // Keep worn paths dusty, and let the field colours show through the grass.
    gc *= mix(vec3(1.), mix(grass * grass * vec3(4.2, 3.48, 5.5),
        sand * sand * vec3(2.72, 3.03, 3.78), beach), visible * .84);
    if (pos.x > 8000.) {
      // Dry straw, dust and pale sand. Only Ramla keeps its red.
      float keep = mix(.62, .9, 1. - smoothstep(133., 222., length(pos - vec2(22056., 4135.))));
      gc = mix(vec3(dot(gc, vec3(.3, .59, .11))), gc, keep) * vec3(1.03, 1.08, .94);
    }
    dirt = mix(dirt, soil * soil * vec3(.91, .77, .66), visible * .94);
    tar = mix(tar, asphalt * asphalt * vec3(.37, .39, .34), visible);
    vec2 cell = pos * .9, tl = abs(fract(cell) - .5);
    float joint = smoothstep(.486, .5, max(tl.x, tl.y)) * (1. - smoothstep(8., 21., vViewPosition.z));
    vec3 stone = vec3(.246, .229, .204) * (1. - .37 * joint) * (.87 + .24 * h21(floor(cell)));
    stone *= mix(1., .12 + 2.14 * asphalt.g, visible);
    vec2 slabUV = mat2(.789,.614,-.614,.789) * pos / 3.6;
    if (pos.x > 8000. && uSlabsReady > .5) {
      vec3 scanned = texture2D(uSlabs, slabUV).rgb;
      stone = scanned * scanned * vec3(1.36,1.41,1.5);
      stone *= .76 + .23 * sn(pos * .45) + .13 * macro;
      // Rose concrete on mixed residential pavements. The joints and the
      // occasional replacement unit are independent of the underlying scan.
      if(sp.g>.24 && paving>.5 && road<.1) {
        vec2 cell=slabUV*vec2(14.,26.);
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 edge=abs(fract(cell)-.5);
        float wear=1.-smoothstep(4.,13.,vViewPosition.z);
        float gap=smoothstep(.436,.495,max(edge.x,edge.y))*wear;
        float tint=h21(floor(cell));
        stone*=mix(vec3(.76,.42,.42),vec3(.81,.73,.67),smoothstep(.77,.91,tint));
        stone*=.9+.19*tint-.31*gap;
      }
      // Darker small-jointed pavers on roads mapped as setts. They take the
      // lower code, so a blended edge can never pass through the rose one.
      if (sp.g>.13 && sp.g<.24 && paving>.5 && road<.1) {
        vec2 blockUV=slabUV*vec2(12.,19.);
        blockUV.x+=mod(floor(blockUV.y),2.)*.5;
        float paver=max(abs(fract(blockUV.x)-.5),abs(fract(blockUV.y)-.5));
        float joint=smoothstep(.436,.493,paver)*(1.-smoothstep(6.,16.,vViewPosition.z));
        stone*=vec3(.42,.46,.5)*(.82+.32*h21(floor(blockUV))-.37*joint);
      }
    }
    if (pos.x>8000. && visible>.01 && road>.01) {
      // Aggregate, infill seams and patched asphalt vary independently of
      // the underlying seamless texture. Filter hairline cracks at distance.
      float grit=sn(pos*37.);
      float split=abs(sn(pos*vec2(.71,.57)+mottle*.15)+.031*grit-.497);
      float seam=(1.-smoothstep(.002,.008+fwidth(split),split))*smoothstep(.43,.68,macro);
      float old=smoothstep(.39,.71,sn(pos*.68)+.13*(grit-.5));
      tar*=1.+visible*(.21*old+.32*(grit-.48)-.36*seam);
      // Sun-bleached aggregate and irregular bands of newer asphalt.
      float repair=smoothstep(.56,.59,sn(pos*.23+.06*mottle)+.012*grit);
      tar=mix(tar,vec3(.175,.171,.163),.28*visible)*(1.-.19*repair*visible);
      tar=roadWear(tar,pos-uBox.xy-floor((pos-uBox.xy)*0.)+mod(uBox.xy,vec2(1024.)),length(vViewPosition));
    }
    // Dark paving and intersecting pale bands along Republic Street.
    if (pos.x > 42404. && pos.x < 42844. && paving > .01 && road < .5) {
      vec2 a = pos - vec2(42639.,22444.);
      vec2 lane = vec2(dot(a,vec2(.795,-.607)),dot(a,vec2(.607,.795)));
      if (abs(lane.y) < 4.6) {
        vec2 band = abs(fract(vec2(lane.x+lane.y,lane.x-lane.y)/8.)-.5);
        stone *= mix(.36,1.67,1.-smoothstep(.021,.042,min(band.x,band.y)));
      }
    }
    float edge = smoothstep(.5, .52, sp.r) * (1. - smoothstep(.56, .58, sp.r)) * step(.25, sp.b);
    vec3 pavingColor = mix(mix(stone, tar, road), vec3(.38, .35, .31), edge);
    gc = mix(gc, mix(dirt, pavingColor, smoothstep(.24, .48, sp.b)), on);
    gc *= .86 + .2 * macro + .08 * mottle;
    float detail = uDetail * (1. - smoothstep(9., 27., vViewPosition.z));
    vec3 grain = uDetail > .5 ? texture2D(uGrain, pos * .32).rgb - .5 : vec3(0.);
    vec2 gradients = vec2(0.);
    if (detail > .001 && uLandNormalReady > .5) {
      vec2 fieldSlope = mix(reliefAt(grassUV, field), reliefAt(sandUV, field), beach);
      gradients = mix(fieldSlope, reliefAt(soilUV, footway), on);
      gradients = mix(gradients, reliefAt(roadUV, street) * .54, paving);
    }
    float pools = smoothstep(.44, .64, macro * .58 + mottle * .26 + asphalt.r * .16);
    float wet = paving * road * (.22 + .78 * uNight) * (.2 + .8 * pools);
    float shore = 1. - smoothstep(-.4, .08, vW.y + .09 * mottle);
    gc *= 1. - .33 * shore - .26 * wet;
    float rough = clamp(.92 - .24 * paving - gRoadGloss * road - .54 * wet - .42 * shore + .16 * grain.b * detail, .16, 1.);
    float shade = 1. - texture2D(uStreetShade, (pos - uBox.xy) / uBox.zw).r;
    float beyond = smoothstep(uShadowReach * .58, uShadowReach + .01, length(vViewPosition));
    if (pos.x > 700.) shade = 0.;
    if (pos.x > 8000.) {
      // Rock faces need vertical texture coordinates. A horizontal surface
      // map stretches the shallows up the walls of narrow inlets.
      vec3 slopeNormal=vec3(vLie.x,sqrt(max(.01,1.-dot(vLie,vLie))),vLie.y);
      float wall=(1.-smoothstep(.39,.82,abs(slopeNormal.y)))
        *smoothstep(-.25,.55,vW.y)*(1.-paving);
      float legible=1.-smoothstep(.14,.5,fwidth(vW.y));
      if(wall>.001) {
        float drift=sn(pos*.036+vW.y*.012);
        float layer=vW.y*.68+.84*drift+.22*macro+.085*mottle;
        float stripe=smoothstep(.71,.97,fract(layer))*legible;
        float side=abs(slopeNormal.x)>.71?pos.y:pos.x;
        vec2 face=vec2(side*.16,vW.y*.24);
        float chalk=.68+.29*sn(face*6.)+.36*sn(face*1.6)-.17*stripe;
        gc=mix(gc,vec3(.51,.367,.222)*chalk,wall);
      }
      // Wall-foot contact and broad shade from the neighbouring blocks.
      vec2 uv=(pos-uBox.xy)/uBox.zw;
      float cover=0.;
      for(int j=0;j<4;j++) {
        vec2 axis=vec2(j==0?1.:j==1?-1.:0.,j==2?1.:j==3?-1.:0.);
        float closeWall=texture2D(uRoofs,uv+axis*.0022).r * 318.75;
        float highWall=texture2D(uRoofs,uv+axis*.012).r * 318.75;
        cover+=smoothstep(0.,3.,closeWall-vW.y)*.57 + smoothstep(1.,11.,highWall-vW.y)*.21;
      }
      gc *= max(.36,1.-cover*.57);
      // Keep cast shade beyond the short real-time shadow frustum.
      // Heights from the local roof map are quantised to 1.25 metres.
      if(beyond>0. && uDetail>.5 && uNight<.5) {
        float occluder=0.;
        for(int j=1;j<=6;j++) {
          float height=float(j)*float(j)*.51;
          vec2 probe=uv+uSun.xz*height/(400.*max(.35,uSun.y));
          float roof=texture2D(uRoofs,probe).r*318.75;
          occluder=max(occluder,smoothstep(.1,1.7,roof-vW.y-height));
        }
        gc*=1.-vec3(.54,.5,.43)*beyond*occluder*(1.-smoothstep(80.,145.,length(vViewPosition)));
      }
      // Darken the roadside channel around the transition to stone.
      gc *= 1.-.38*smoothstep(.52,.71,sp.b)*(1.-smoothstep(.77,.99,sp.b));
    }
    gc *= 1. - shade * beyond * (.32 - .18 * uNight);
    diffuseColor.rgb *= gc * sp.a * sp.a * (1. + .13 * grain.b * detail);`)
    .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
      // Slopes are blended across the squares of the mesh, and cliffs get
      // ledges and hollows, so that rock does not look folded from paper.
      if(vW.x>700.) {
        vec3 lie=vec3(vLie.x,sqrt(max(.01,1.-dot(vLie,vLie))),vLie.y);
        float crag=(1.-smoothstep(.6,.93,lie.y))*(1.-paving)*(1.-smoothstep(60.,170.,length(vViewPosition)));
        if(crag>.01) {
          float along=abs(lie.x)>.71?vW.z:vW.x;
          lie+=crag*vec3(sn(vec2(along*1.3,vW.y*.7))-.5,1.1*(sn(vec2(along*.23,vW.y*2.6))-.5)+.5*(sn(vec2(along*2.1,vW.y*5.3))-.5),sn(vec2(along*1.1+9.,vW.y*.9))-.5);
        }
        normal=normalize(mat3(viewMatrix)*normalize(lie));
      }`)
    .replace("#include <normal_fragment_maps>", `
      if(pos.x>8000. && paving*detail>.01 && road<.5 && uSlabsNReady>.5) {
        vec2 relief=texture2D(uSlabsN,slabUV).rg*2.-1.;
        gradients=mat2(.789,-.614,.614,.789)*relief;
      } else if (paving * detail > .01) bumpTrim(vW.xz, road < .5 ? 2. : 3.,
        vec3(1., 0., 0.), vec3(0., 0., 1.), detail * paving * .77, normal, diffuseColor.rgb);
      vec2 tilt = .53 * gradients + .094 * grain.xy;
      vec3 slope = vec3(tilt.x, 0., tilt.y) * detail * (1. - .71 * wet);
      normal = normalize(normal + mat3(viewMatrix) * slope);`)
    .replace("#include <envmap_fragment>", `
      if (uDetail > .5 && (paving + shore) > .01) {
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        vec3 look = normalize(vViewPosition) * mat3(viewMatrix);
        vec3 ray = reflect(-look, n);
        float fresnel = pow(1. - clamp(dot(n, look), 0., 1.), 3.);
        float gloss = (1. - rough) * (1. - rough);
        if(pos.x>8000.) gloss*=mix(.34,1.,uNight);
        vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(0., .6, ray.y));
        float sun = pow(max(dot(ray, uSun), 0.), mix(15., 95., gloss));
        outgoingLight += gloss * sp.a * (sky * sky * (.04 + .35 * fresnel)
          + .28 * sun * uSunCol + vL * vL * uNight * (.045 + .23 * fresnel));
        // Broad grazing reflection from the pale aggregate on Triq il-Mosta.
        if(road>.5 && abs(pos.x-36893.)<315. && abs(pos.y-21652.)<315.) {
          float grove=1.-smoothstep(95.,315.,distance(pos,vec2(36893.,21652.)));
          float shine=pow(max(dot(normalize(vec3(ray.x,.55,ray.z)),uSun),0.),7.);
          outgoingLight+=grove*road*paving*(1.-uNight)*uSunCol*shine*(.046+.074*fresnel);
        }
        if (uMirrorOn > .5 && abs(vW.y - 1.) < .035) {
          vec4 clip = uMirrorVP * vec4(vW, 1.);
          vec2 uv = clip.xy / clip.w * .5 + .5 + grain.xy * .009 * detail;
          vec2 edge = min(uv, 1. - uv);
          float mask = smoothstep(.0, .05, min(edge.x, edge.y)) * (1. - smoothstep(15., 32., vViewPosition.z));
          vec3 reflected = texture2D(uMirror, uv).rgb;
          float sheen = paving * (.016 + .54 * wet) * (.36 + .84 * fresnel);
          outgoingLight = mix(outgoingLight, reflected * reflected, mask * sheen);
        }
      }`);
});
const uHole = { value: new THREE.Vector4() };       // where things in front of Emma open up (see world.js)
const uFeet = { value: -1e3 };                       // the floor she stands on never opens up
const HOLE = d => `if (${d} < uHole.w) { float hd = distance(gl_FragCoord.xy, uHole.xy) / uHole.z; vec2 hp = floor(mod(gl_FragCoord.xy, 4.)); if (hd < .62 + mod(hp.x * 5. + hp.y * 9. + hp.x * hp.y * 3., 16.) / 42.) discard; }`;
const MAT_SIGN = new THREE.ShaderMaterial({
  uniforms: { ...U, uHole, map: { value: null }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
  vertexShader: `attribute float glow; varying vec2 vU; varying float vG, vD; void main(){ vU = uv; vG = glow; vec4 p = modelViewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform sampler2D map; uniform float uDay, fogNear, fogFar; uniform vec3 fogColor; uniform vec4 uHole; varying vec2 vU; varying float vG, vD; void main(){ ${HOLE("vD")} vec4 ink = texture2D(map, vU); if(vG<0. && ink.a<.32) discard; vec3 c = ink.rgb * mix(uDay, 1.06, max(0.,vG)); gl_FragColor = vec4(mix(c, fogColor, smoothstep(fogNear, fogFar, vD) * .74), 1.); }`,
});
const MAT_HALO = new THREE.ShaderMaterial({
  uniforms: { ...U, map: { value: null }, fogNear: MAT_SIGN.uniforms.fogNear, fogFar: MAT_SIGN.uniforms.fogFar }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 off; attribute vec4 tint; varying vec2 vU; varying vec4 vT; uniform float fogNear, fogFar; void main(){ vU = off.xy; vT = tint; vec3 q = position; if (off.z < .5) q += vec3(off.x, 0., off.y) * tint.a * 8.; vec4 p = modelViewMatrix * vec4(q, 1.); if (off.z > .5) p.xy += off.xy * tint.a * 8.; vT.a = 1. - smoothstep(fogNear, fogFar, -p.z); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uNight; varying vec2 vU; varying vec4 vT; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vT.rgb * d * d * uNight * vT.a, 1.); }`,
});

// ---------- the map picture the ground and the sea read ----------
// Bake contact occlusion around walls, stalls, rocks and trunks into the map's spare channel.
// Visit each footprint once, even when a building occupies several cells.
function bakeContacts(a, w, h) {
  const seen = new Set(), dx = BOUND.w / w, dz = BOUND.d / h;
  for (const c of CELLS.values()) for (const o of c.solids) {
    if (seen.has(o)) continue;
    seen.add(o);
    const base = groundH(o.x, o.z);
    if (o.y0 > base + .35 || o.y1 < base + .12) continue;
    const reach = o.r || Math.hypot(o.w, o.d);
    const fade = clamp(reach * .7, .65, 1.6), r = reach + fade;
    const x = o.x - BOUND.x0, z = o.z - BOUND.z0;
    const i0 = Math.max(0, Math.floor((x - r) / dx)), i1 = Math.min(w, Math.ceil((x + r) / dx));
    const j0 = Math.max(0, Math.floor((z - r) / dz)), j1 = Math.min(h, Math.ceil((z + r) / dz));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const u = (i + .5) * dx - x, v = (j + .5) * dz - z;
      const d = o.r ? Math.hypot(u, v) - o.r
        : Math.hypot(Math.max(0, Math.abs(o.c * u - o.s * v) - o.w), Math.max(0, Math.abs(o.s * u + o.c * v) - o.d));
      const k = (j * w + i) * 4 + 3;
      a[k] = Math.min(a[k], 174 + 81 * smooth(0, fade, d));
    }
  }
}
function paintSplat() {
  const w = LOW ? 640 : 800, h = Math.round(w * BOUND.d / BOUND.w), a = new Uint8Array(w * h * 4);
  const Q = 8, cw = Math.ceil(w / Q) + 2, coast = new Float32Array(cw * (Math.ceil(h / Q) + 2)); for (let k = 0; k < coast.length; k++) coast[k] = landDist(BOUND.x0 + ((k % cw) * Q + .5) / w * BOUND.w, BOUND.z0 + (Math.floor(k / cw) * Q + .5) / h * BOUND.d);
  const shore = (i, j) => { const a = i / Q | 0, b = j / Q | 0, u = i / Q - a, v = j / Q - b, k = b * cw + a; return lerp(lerp(coast[k], coast[k + 1], u), lerp(coast[k + cw], coast[k + cw + 1], u), v); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = BOUND.x0 + (i + .5) / w * BOUND.w, z = BOUND.z0 + (j + .5) / h * BOUND.d, k = (j * w + i) * 4; let [d, paved] = pathDist(x, z);
    for (const f of FLATS) if (f.paved !== undefined) { const e = f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f); if (e < d) { d = e; paved = f.paved; } }
    a[k] = clamp(.5 - d / 4, 0, 1) * 255; a[k + 1] = clamp(.5 + shore(i, j) / 40, 0, 1) * 255; a[k + 2] = paved * 255; a[k + 3] = 255;
  }
  bakeContacts(a, w, h);
  islandSurfaces.bake(w, h);
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uSplat.value = t; return t;
}

// ---------- chunks: a queue of small build steps, a few milliseconds per frame ----------
const scene = new THREE.Scene(), CHUNKS = new Map(), JOBS = [], M = new Builder();
// Maltese verges: dry straw where it is trodden, olive green in the damp.
function maltaVerge(x, z) { const g = smooth(.3, .72, noise(x * .045, z * .045) * .7 + noise(x * .31, z * .31) * .3); return [lerp(158, 104, g), lerp(146, 116, g), lerp(104, 66, g)]; }
let RN = 34, RF = 110;                               // how far full detail and simple shapes reach; set by the quality level
const STATS = { built: 0, deleted: 0 };
function meshFrom(ox, oz, cast) {
  const out = [];
  if (M.ni) {
    const m = new THREE.Mesh(M.geometry(cast ? "near" : "far"), MAT);
    if (m.geometry.userData.units) m.scale.setScalar(1 / m.geometry.userData.units);
    m.castShadow = m.receiveShadow = cast; m.customDepthMaterial = islandDaylight.shadowless;
    out.push(m);
  }
  if (M.signs.length) {
    const g = new THREE.BufferGeometry(), n = M.signs.length, P = new Float32Array(n * 12), T = new Float32Array(n * 8), L = new Float32Array(n * 4), I = [];
    M.signs.forEach(({ S, q }, k) => { q.forEach((v, i) => { P.set(v, (k * 4 + i) * 3); T.set([i === 1 || i === 2 ? S.u1 : S.u0, i > 1 ? S.v1 : S.v0], (k * 4 + i) * 2); L[k * 4 + i] = S.glow; }); const f = k * 4; I.push(f, f + 1, f + 2, f, f + 2, f + 3); });
    g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(T, 2)); g.setAttribute("glow", new THREE.BufferAttribute(L, 1)); g.setIndex(I); g.computeBoundingSphere(); out.push(new THREE.Mesh(g, MAT_SIGN));
  }
  if (M.halos.length) { const m = new THREE.Mesh(haloShape(M.halos), MAT_HALO); m.renderOrder = 5; out.push(m); }
  for (const m of out) { m.position.set(ox, 0, oz); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(); scene.add(m); } return out;
}
function haloShape(halos) {
  const g = new THREE.BufferGeometry(), n = halos.length, P = new Float32Array(n * 12), O = new Float32Array(n * 12), C = new Float32Array(n * 16), I = [];
  halos.forEach(([x, y, z, size, c, kk, bill], k) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const v = k * 4 + i; P.set([x, y, z], v * 3); O.set([a, bill ? b : -b, bill], v * 3); C.set([c[0] / 255 * kk, c[1] / 255 * kk, c[2] / 255 * kk, size / 8], v * 4); }); const f = k * 4; I.push(f, f + 1, f + 2, f, f + 2, f + 3); });
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("off", new THREE.BufferAttribute(O, 3)); g.setAttribute("tint", new THREE.BufferAttribute(C, 4)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 8; return g;
}
function drop(list) { if (list) for (const m of list) { scene.remove(m); m.geometry.dispose(); STATS.deleted++; } return null; }
// At the largest draw radius, 230 m, plus the 24 m retention margin, about
// 510 chunks can survive a move. 540 is also the most that 16-bit indices reach.
// all the ground is one mesh, so it is one draw call: every square has the same corners and takes a numbered place in it
const GV = (CH / STEP + 1) ** 2, GI = (CH / STEP) ** 2 * 6, GMAX = 540, ground = (() => {
  const g = new THREE.BufferGeometry(), I = new Uint16Array(GMAX * GI), N = CH / STEP; let n = 0; for (let s = 0; s < GMAX; s++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = s * GV + j * (N + 1) + i; for (const v of [a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2]) I[n++] = v; }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GMAX * GV * 3), 3)); for (const k of ["col", "lit"]) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(GMAX * GV * 4), 4, true)); g.setAttribute("lie", new THREE.BufferAttribute(new Int8Array(GMAX * GV * 4), 4, true)); for (const k in g.attributes) g.attributes[k].setUsage(THREE.DynamicDrawUsage); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0); return { g, of: [] };
})();
function groundRange(s) { for (const k in ground.g.attributes) { const a = ground.g.attributes[k], w = GV * a.itemSize, r = a.updateRange, lo = r.count < 0 ? s * w : Math.min(r.offset, s * w), hi = r.count < 0 ? lo + w : Math.max(r.offset + r.count, (s + 1) * w); r.offset = lo; r.count = hi - lo; a.needsUpdate = true; } ground.g.setDrawRange(0, ground.of.length * GI); }
function groundAdd(c) { const s = c.place = ground.of.length, A = ground.g.attributes; if (s >= GMAX) { c.place = -1; return; } ground.of.push(c); A.position.array.set(M.pos.subarray(0, GV * 3), s * GV * 3); A.lie.array.set(LIE, s * GV * 4); A.col.array.set(M.col.subarray(0, GV * 4), s * GV * 4); A.lit.array.set(M.lit.subarray(0, GV * 4), s * GV * 4); groundRange(s); }
function groundDrop(c) { const s = c.place; if (s === undefined || s < 0) return; c.place = -1; const l = ground.of.pop(), n = ground.of.length; if (l !== c) { for (const k in ground.g.attributes) { const a = ground.g.attributes[k], w = GV * a.itemSize; a.array.copyWithin(s * w, n * w, (n + 1) * w); } ground.of[s] = l; l.place = s; } groundRange(Math.min(s, n)); }   // the last one moves into the gap
const SAND = rgbOf("#e2cf9c"), WET = rgbOf("#b89f70");
const LIE = new Int8Array(GV * 4);                    // slope of the ground at every corner of the square being built
function* buildGround(c) {
  const N = CH / STEP, i0 = c.i * N, j0 = c.j * N; let low = 9, top = -9; M.reset(0, 0); M.room(GV, 0);
  for (let j = 0; j <= N; j++) { for (let i = 0; i <= N; i++) {
    const h = gridH(i0 + i, j0 + j), x = (i0 + i) * STEP, z = (j0 + j) * STEP, n = noise(x * .09, z * .09) * .5 + .5; low = Math.min(low, h); top = Math.max(top, h);
    const g = x > 8000 ? maltaVerge(x, z) : x > 700 ? vesuvio.color(x,z,h) : grassAt(x, z), k = .86 + .24 * n, s = 1 - smooth(.15, .75, h + noise(x * .2, z * .2) * .15), w = 1 - smooth(-.5, .1, h); let q = [g[0] * k, g[1] * k, g[2] * k];
    q = q.map((v, a) => lerp(lerp(v * .84, SAND[a], s), WET[a], w)); const l = M.n * 4, dx = gridH(i0 + i - 1, j0 + j) - gridH(i0 + i + 1, j0 + j), dz = gridH(i0 + i, j0 + j - 1) - gridH(i0 + i, j0 + j + 1), f = 127 / Math.hypot(dx, 2 * STEP, dz); LIE[l] = dx * f; LIE[l + 1] = dz * f; M.v(x, h, z, ...q);
  } if (j % 4 === 0) yield; }
  const lamps = (CELLS.get(c.key) || {}).lamps; if (lamps && lamps.length) M.shine(lamps, 0, M.n);
  if (top > -3.3) groundAdd(c); STATS.built++;
}
function* buildLayer(c, kind) {
  M.reset(c.x, c.z); const own = CELLS.get(c.key), cmds = (own ? own.cmds : []).concat(c.wild.cmds);
  for (const q of cmds) { const f = q[kind]; if (!f) continue; M.at(q.x, q.y, q.z, q.ry); f(M); yield; }
  if (kind === "near" && c.wild.grass) { M.at(c.x, 0, c.z, 0); let k = 0; for (const [x, y, z, h, a, b] of c.wild.grass) { M.tuft(x - c.x, y, z - c.z, h, a, b); if (++k % 24 === 0) yield; } }
  const lamps = own ? own.lamps : []; if (lamps.length) for (let k = 0; k < M.n; k += 3000) { M.shine(lamps, k, Math.min(M.n, k + 3000)); yield; }
  c[kind] = meshFrom(c.x, c.z, kind === "near"); STATS.built += c[kind].length; showLayers(c);
}
function* build(c, kind) {                             // the first job of a chunk also plants what grows wild there
  if (!c.wild) { const w = c.wild = { cmds: [], solids: [], grass: [] }, plant = plantWild(c); for (;;) { target = w; const r = plant.next(); target = null; if (r.done) break; yield; } }
  yield* kind === "ground" ? buildGround(c) : buildLayer(c, kind);
}
function showLayers(c) { if (c.far) for (const m of c.far) m.visible = !c.near; }
const SCAN = { x: 1e9, z: 0, rf: 0, rn: 0 }, OPENSEA = Object.create(null);   // where the chunk list was last checked; squares known to be only water
function rescan(px, pz) {
  const i0 = Math.floor((px - RF - CH) / CH), i1 = Math.floor((px + RF + CH) / CH), j0 = Math.floor((pz - RF - CH) / CH), j1 = Math.floor((pz + RF + CH) / CH);
  for (const [k, c] of CHUNKS) {
    c.dist = Math.hypot(c.x + CH / 2 - px, c.z + CH / 2 - pz);
    if (c.dist > RF + CH * 1.2) { groundDrop(c); drop(c.far); drop(c.near); c.dead = true; CHUNKS.delete(k); delete CHUNKAT[slot(c.i, c.j)]; }
    else if (c.near && c.dist > RN + CH * .9) { c.near = drop(c.near); c.wantNear = false; showLayers(c); }
  }
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const n = slot(i, j), x = i * CH, z = j * CH, d = Math.hypot(x + CH / 2 - px, z + CH / 2 - pz); if (d > RF || OPENSEA[n]) continue; let c = CHUNKAT[n];
    if (!c) { if (landDist(x + CH / 2, z + CH / 2) < -26) { if (x < 700) OPENSEA[n] = 1; continue; } const k = i + "," + j; c = CHUNKAT[n] = { key: k, i, j, x, z, dist: d, wild: null }; CHUNKS.set(k, c); JOBS.push({ c, kind: "ground" }, { c, kind: "far" }); }
    if (d < RN && !c.near && !c.wantNear) { c.wantNear = true; JOBS.push({ c, kind: "near" }); }
  }
}
function stream(px, pz, budget, hx = 0, hz = 0) {      // hx, hz: where Emma is heading, so the way ahead loads first
  if (px > 8000) malta.update(px,pz);
  if (SCAN.rf !== RF || SCAN.rn !== RN || Math.abs(px - SCAN.x) + Math.abs(pz - SCAN.z) > 1.2) { SCAN.x = px; SCAN.z = pz; SCAN.rf = RF; SCAN.rn = RN; rescan(px, pz); }
  if (!JOBS.length && !stream.job) { for (const [name, big] of KITS) { KITS.delete(name); if (big) coarse(name); else model(name); break; } return 0; }   // a quiet frame: unpack one model that is needed somewhere else
  const t0 = performance.now(), rank = j => (j.kind === "near" ? 30 : j.kind === "far" ? 12 : 0) + Math.hypot(j.c.x + CH / 2 - px - hx * 12, j.c.z + CH / 2 - pz - hz * 12);
  while ((JOBS.length || stream.job) && performance.now() - t0 < budget) {
    let job = stream.job; if (!job) { let b = 0, best = 1e9; for (let i = 0; i < JOBS.length; i++) { const r = rank(JOBS[i]); if (r < best) { best = r; b = i; } } job = stream.job = JOBS.splice(b, 1)[0]; const { c, kind } = job; if (c.dead || (kind === "near" && c.dist > RN + CH * .9)) { c.wantNear = false; stream.job = null; continue; } job.run = build(c, kind); }
    if (job.c.dead) { stream.job = null; continue; }
    let r; do r = job.run.next(); while (!r.done && performance.now() - t0 < budget);
    if (!r.done) break; stream.job = null; if (job.c.dead) { groundDrop(job.c); drop(job.c.far); drop(job.c.near); }
  }
  return JOBS.length + (stream.job ? 1 : 0);
}
stream.job = null;

// ---------- solids ----------
function solidsNear(x, z, fn) {
  if (x > 8000) for (const wall of malta.solids.get(keyOf(x,z)) || []) fn(wall);
  const own = cellAt(x, z); if (own) for (const s of own.solids) fn(s);
  const i1 = Math.floor((x + 1.2) / CH), j0 = Math.floor((z - 1.2) / CH), j1 = Math.floor((z + 1.2) / CH); for (let i = Math.floor((x - 1.2) / CH); i <= i1; i++) for (let j = j0; j <= j1; j++) { const w = CHUNKAT[slot(i, j)]; if (w && w.wild) for (const s of w.wild.solids) fn(s); }
}
function pushOut(p, y, r) {                            // slide a circle of radius r out of everything it touches
  solidsNear(p.x, p.z, s => {
    if (s.y1 < y + .36 || s.y0 > y + 1.05) return;
    if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1e-4, R = s.r + r; if (d < R) { p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; } return; }
    const dx = p.x - s.x, dz = p.z - s.z, u = s.c * dx - s.s * dz, v = s.s * dx + s.c * dz, a = clamp(u, -s.w, s.w), b = clamp(v, -s.d, s.d); let eu = u - a, ev = v - b; const e = Math.hypot(eu, ev);
    if (e >= r) return; let nu, nv;
    if (e > 1e-5) { nu = a + eu / e * r; nv = b + ev / e * r; } else if (s.w - Math.abs(u) < s.d - Math.abs(v)) { nu = Math.sign(u) * (s.w + r); nv = v; } else { nu = u; nv = Math.sign(v) * (s.d + r); }
    p.x = s.x + s.c * nu + s.s * nv; p.z = s.z - s.s * nu + s.c * nv;
  });
}
function floorAt(x, z, y) { let h = groundH(x, z);
  if (x > 8000) for (const {f,top} of malta.roofs.get(keyOf(x,z)) || [])
    if (y + .42 >= top && top > h && malta.inside(f,x,z)) h = top;
  const c = cellAt(x, z); if (c) for (const p of c.plats) { if (p.top > y + .42 || p.top < h) continue; const dx = x - p.x, dz = z - p.z; if (Math.abs(p.c * dx - p.s * dz) <= p.w && Math.abs(p.s * dx + p.c * dz) <= p.d) h = p.top; } return h; }
function blocked(x, y, z) {                            // is this point inside a wall the camera should not cross?
  if (x > 8000) for (const {f,top} of malta.roofs.get(keyOf(x,z)) || [])
    if (y <= top + .15 && malta.inside(f,x,z)) return true;
  const c = cellAt(x, z); if (!c) return false;
  for (const s of c.solids) { if (!s.cam || y < s.y0 || y > s.y1 + .15) continue; const dx = x - s.x, dz = z - s.z; if (Math.abs(s.c * dx - s.s * dz) < s.w + .18 && Math.abs(s.s * dx + s.c * dz) < s.d + .18) return true; } return false;
}

// ---------- sky, sea, clouds ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 14), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, haze: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
  fragmentShader: landscape.skyShader,
})); sky.renderOrder = 10; sky.frustumCulled = false; scene.add(sky);   // after everything solid: only the sky that shows is painted
{ const m = ground.mesh = new THREE.Mesh(ground.g, MAT_GROUND); m.receiveShadow = true; m.frustumCulled = m.matrixAutoUpdate = false; m.renderOrder = 1; scene.add(m); }
const SEA_CELL = LOW ? 6 : 4, sea = new THREE.Mesh(new THREE.PlaneGeometry(480, 480, 480 / SEA_CELL, 480 / SEA_CELL).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: { ...U, uCoast:{value:null}, fogColor: MAT_SIGN.uniforms.fogColor, fogNear: MAT_SIGN.uniforms.fogNear, fogFar: { value: 200 } }, extensions: { derivatives: true },
  vertexShader: `uniform float uTime; varying vec3 vW; varying float vD; void main(){ vec3 p = (modelMatrix * vec4(position, 1.)).xyz; p.y += sin(p.x * .32 + uTime * .9) * .09 + sin(p.z * .41 - uTime * 1.1 + p.x * .13) * .08; vW = p; vec4 m = viewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `
  #include <packing>
  uniform mat4 projectionMatrix, uMirrorVP, uLightVP;
  uniform sampler2D uBottom, uMirror, uWave, uSplat, uLightMap, uCoast;
  uniform vec2 uPixel;
  uniform float uRefract, uWaterMirror, uHasShadow, uDetail, uNight;
  uniform vec3 uWake, uDeep, uShallow, uSkyLow, uSkyTop, uSun, uSunCol, fogColor;
  uniform float fogNear, fogFar, uTime, uDay;
  uniform vec4 uBox;
  varying vec3 vW;
  varying float vD;

  float sunVisibility() {
    if (uHasShadow < .5) return 1.;
    vec3 q = (uLightVP * vec4(vW, 1.)).xyz;
    vec3 edge = min(q, 1. - q);
    float blend = smoothstep(.0, .1, min(min(edge.x, edge.y), edge.z));
    float lit = step(q.z - .001, unpackRGBAToDepth(texture2D(uLightMap, q.xy)));
    return mix(1., lit, blend);
  }

  void main() {
    vec2 q = (vW.xz - uBox.xy) / uBox.zw;
    vec2 rim = min(q, 1. - q) * uBox.zw;
    float land = mix(-20., (texture2D(uSplat, clamp(q, 0., 1.)).g - .5) * 40., smoothstep(0., 13., min(rim.x, rim.y)));
    // Malta uses green for land cover. The distance field has its own
    // sampler, including the seaward side of rock shelves and harbour walls.
    if(uBox.x>8000.) {
      float coast = (texture2D(uCoast,clamp(q,0.,1.)).r-.5)*40.;
      land=mix(-20.,coast,smoothstep(0.,13.,min(rim.x,rim.y)));
    }
    vec3 v = normalize(cameraPosition - vW);
    // Analytic derivatives of the same two swells that carry the jet ski.
    float a = cos(vW.x * .32 + uTime * .9);
    float b = cos(vW.z * .41 - uTime * 1.1 + vW.x * .13);
    vec2 tilt = -vec2(.0288 * a + .0104 * b, .0328 * b);
    vec3 wind = texture2D(uWave, vW.xz * vec2(.094, .16) + vec2(.017, .027) * uTime).rgb - .5;
    vec3 swell = texture2D(uWave, vW.zx * vec2(.047, .032) - vec2(.012, .005) * uTime).rgb - .5;
    tilt += .29 * wind.xy + .24 * swell.yx;
    vec2 delta = vW.xz - uWake.xy;
    float dist = length(delta);
    float wake = uWake.z * (1. - smoothstep(.4, 3., dist)) * sin(dist * 11. - uTime * 6.);
    if (uDetail > .5) {
      vec2 chop = texture2D(uWave, vW.xz * vec2(.32, .5) - uTime * .042).rg - .5;
      tilt += (.13 * chop + .19 * wake * delta / max(.01, dist)) * (1. - smoothstep(12., 36., vD));
    }
    vec3 n = normalize(vec3(tilt.x, 1., tilt.y));
    vec3 mirror = reflect(-v, n);
    float fr = .023 + .977 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    float depth = 1. - smoothstep(-14., .3, land + 2.5 * swell.x);
    vec3 c = mix(uShallow * vec3(.39, .69, .68), uDeep * vec3(.35, .58, .69), sqrt(depth));
    float direct = sunVisibility();
    c *= .65 + (.19 + .47 * max(dot(n, uSun), 0.)) * direct;
    // Screen-space displacement falls off in deep water. Restore a little
    // green/blue scattered light as warm wavelengths fade below the surface.
    if (uRefract > .5 && land > -14. && vD < 38.) {
      vec3 bent = refract(-v, n, 1. / 1.333);
      float thickness = clamp((.64 - land) * .29, .08, 3.2);
      vec3 hit = vW + bent * thickness / max(.35, -bent.y);
      vec4 clip = projectionMatrix * viewMatrix * vec4(hit, 1.);
      vec2 screen = gl_FragCoord.xy * uPixel;
      vec2 uv = screen + clamp(clip.xy / clip.w * .5 + .5 - screen, vec2(-.044), vec2(.044));
      vec3 bottom = texture2D(uBottom, clamp(uv, .001, .999)).rgb;
      float shoal = (1. - smoothstep(.1, 2.6, thickness)) * (1. - smoothstep(20., 38., vD));
      vec3 transmitted = bottom * exp(-thickness * vec3(.94, .43, .29));
      c = mix(c, transmitted + c * .26, .69 * shoal);
    }
    vec3 skyLight = mix(fogColor, uSkyTop, smoothstep(-.1, .75, mirror.y));
    if (uWaterMirror > .5) {
      vec4 proj = uMirrorVP * vec4(vW.x, -.42, vW.z, 1.);
      vec2 uv = proj.xy / max(.01, proj.w) * .5 + .5;
      uv += (mat3(viewMatrix) * vec3(tilt.x, 0., tilt.y)).xy * .19;
      vec2 edge = min(uv, 1. - uv);
      vec3 reflected = texture2D(uMirror, clamp(uv, .001, .999)).rgb;
      skyLight = mix(skyLight, reflected, smoothstep(0., .07, min(edge.x, edge.y)));
    }
    if(uBox.x>8000.) {
      float pale=1.-smoothstep(32.,105.,length(vW.xz-vec2(25676.,9452.)));
      float deep=smoothstep(1.,15.,-land)*(1.-pale);
      c=mix(c,vec3(.018,.19,.24)*uDay,.32*deep);
      c=mix(c,vec3(.09,.78,.78)*(.8+.33*swell.z)*uDay,.74*pale);
      c=mix(c,skyLight,.11+.76*fr);
    } else c = mix(c, skyLight, .17 + .77 * sqrt(fr));
    float sparkle = max(dot(mirror, uSun), 0.);
    c += uSunCol * direct * (.12 * pow(sparkle, 32.) + 1.45 * pow(sparkle, 520.)) * uDay;
    // Foam breaks up over shallows, close to the zero contour of the coast.
    float front = land + .75 * sin(uTime * 1.15 + vW.z * .51) + .88 * swell.y + .56 * wind.x;
    float lace = smoothstep(.07, .46, wind.b * .42 + abs(wind.x) + abs(swell.x));
    float foam = (1. - smoothstep(.15, 1.56, abs(front - .19))) * (.24 + .76 * lace);
    foam += .32 * smoothstep(.52, .86, wake) * lace;
    c = mix(c, vec3(.88, .94, .93) * (.43 + .57 * direct) * uDay, foam);
    float veil=smoothstep(fogNear * .84, fogFar, vD);
    if(uBox.x>8000.) veil*=.34+.66*smoothstep(fogFar,5.5*fogFar,vD);
    gl_FragColor = vec4(mix(c, fogColor, veil), 1.);
  }
  `,
})); sea.position.y = -.42; sea.frustumCulled = false; sea.renderOrder = 2; scene.add(sea);
