// What stands where: build commands, solid things, platforms and lamps per cell.
"use strict";

// ---------- what stands where: every cell keeps its build commands, solids, platforms, paving and lamps ----------
const CELLS = new Map(),
  ROOMS = [];
// Sparse keys keep distant cells from aliasing the island or allocating a country-sized grid.
const CELLAT = Object.create(null),
  CHUNKAT = Object.create(null),
  slot = (i, j) => i * 4096 + j; // the same cells and chunks by number: no text key to build in the busy loops
const cell = k =>
  CELLS.get(k) ||
  (CELLS.set(
    k,
    (CELLAT[slot(...k.split(",").map(Number))] = { cmds: [], solids: [], plats: [], skins: [], lamps: [] }),
  ),
  CELLS.get(k));
const cellAt = (x, z) => CELLAT[slot(Math.floor(x / CH), Math.floor(z / CH))],
  chunkAt = (x, z) => CHUNKAT[slot(Math.floor(x / CH), Math.floor(z / CH))];
function cellsOver(x, z, r, fn) {
  for (let i = Math.floor((x - r) / CH); i <= Math.floor((x + r) / CH); i++)
    for (let j = Math.floor((z - r) / CH); j <= Math.floor((z + r) / CH); j++) fn(cell(i + "," + j));
}
const turn = (x, z, ry) => {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  return [c * x + s * z, -s * x + c * z];
};
let target = null; // while a wild chunk is planted, its things go here so they can be deleted with it
const W3D = {
  // afloat: it lies on the water and moves with it. "x" or "z" says along which of its own axes the keel runs.
  // hug: how it meets sloping ground, see Builder.hug. Left out, it stays exactly as drawn
  // berth: passers-by keep this many metres away from its middle, for bushes that Emma may push through
  put(x, z, near, far, { y, ry = 0, hug, afloat = "", berth = 0.7 } = {}) {
    const c = { x, z, y: y ?? groundH(x, z), ry, near, far, hug, afloat, berth };
    (target || cell(keyOf(x, z))).cmds.push(c);
    return c;
  },
  round(x, z, r, h = 2, y = groundH(x, z)) {
    const o = { x, z, r, y0: y, y1: y + h };
    if (target) target.solids.push(o);
    else cellsOver(x, z, r + 0.5, c => c.solids.push(o));
  },
  block(x, z, w, d, ry = 0, y0 = groundH(x, z) - 1, y1 = y0 + 6, cam = true) {
    const o = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1, cam };
    if (target) target.solids.push(o);
    else cellsOver(x, z, Math.hypot(w, d) / 2 + 0.5, c => c.solids.push(o));
  },
  plat(x, z, w, d, ry, top, thick = 0.15) {
    this.ramp(x, z, w, d, ry, top, 0, 0, thick);
  },
  // A platform that slopes: `ku` and `kv` are the metres it rises per metre along w and along d, `top` its height in the middle.
  ramp(x, z, w, d, ry, top, ku, kv, thick = 0.15) {
    const reach = (Math.abs(ku) * w + Math.abs(kv) * d) / 2, // how far its corners lie above and below the middle
      o = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), top, ku, kv, reach, thick };
    cellsOver(x, z, Math.hypot(w, d) / 2, c => c.plats.push(o));
    return o;
  },
  // A box that is solid over its full height, like a step or a plinth:
  // the sides stop Emma, the top carries him and the passers-by.
  mass(x, z, w, d, ry, y0, top) {
    this.block(x, z, w, d, ry, y0, top, top - groundH(x, z) > 1.3);
    this.plat(x, z, w, d, ry, top);
  },
  // One tread of an open flight, w across and d deep. A thin wall under each end keeps Emma from walking in below the steps,
  // and leaves the inside free, so that the people of a place can still stand on them.
  tread(x, z, w, d, ry, top) {
    this.plat(x, z, w, d, ry, top);
    for (const s of [-1, 1]) {
      const [dx, dz] = turn(s * (w / 2 - 0.1), 0, ry),
        g = groundH(x + dx, z + dz);
      if (top - g > 0.36) this.block(x + dx, z + dz, 0.2, d, ry, g - 1, top, false); // a lower one is a step up from the side
    }
  },
  // Paving laid on the ground inside an outline of [x, z] points. Give it the same `rise` as the drawn surface.
  skin(pts, rise) {
    const xs = pts.map(p => p[0]),
      zs = pts.map(p => p[1]),
      o = { pts, rise, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    cellsOver((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, Math.max(o.x1 - o.x0, o.z1 - o.z0) / 2, c => c.skins.push(o));
  },
  // The same for a rectangle: a rug, a shop floor, a painted lane. Soles and wheels then rest on it and not 4 cm inside it.
  rug(x, z, w, d, ry, rise) {
    const corner = (u, v) => {
      const [dx, dz] = turn((u * w) / 2, (v * d) / 2, ry);
      return [x + dx, z + dz];
    };
    this.skin([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], rise);
  },
  // Where somebody can sit in a drawing: y is the top of the seats, each place [x, z, the way they look] in its own frame.
  // Now and then a passer-by takes one (malta/people.js). sun: a sun bed, empty after dark.
  seats(x, z, y, ry, places, sun = false) {
    const at = places.map(([u, v, look]) => {
        const [dx, dz] = turn(u, v, ry);
        return [x + dx, z + dz, ry + look];
      }),
      c = cell(keyOf(x, z));
    (c.seats ||= []).push({ x, z, y, at, sun });
  },
  // The deck of a raft or a boat: a platform that goes up and down with the water.
  deck(x, z, w, d, ry, top) {
    const o = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), top, afloat: true };
    cellsOver(x, z, Math.hypot(w, d) / 2, c => c.plats.push(o));
  },
  lamp(x, y, z, r, col, k = 1) {
    const o = { x, y, z, r, c: rgbOf(col).map(v => v * k) };
    cellsOver(x, z, r, c => c.lamps.push(o));
    return o;
  },
  // A lamp on a street of Malta, with its glow. It is not baked into corners like the others: engine/daylight.js draws
  // its pool of light into a map, which reaches everything that stands there.
  // `twin`: from the light to one of its two lanterns, [x, y, z]. The other hangs opposite, and both get the halo.
  streetLamp(x, y, z, { r = 15, col = "#ffc47c", k = 1, halo = 0.9, twin } = {}) {
    const o = this.lamp(x, y, z, r, col, k);
    o.halo = halo;
    o.twin = twin;
    return o;
  },
  kit(name, x, z, { ry = 0, s = 1, y, solid = true, dy = 0, afloat } = {}) {
    const e = PACK.head[name];
    if (!e) {
      console.warn("world: no model", name);
      return;
    }
    const hug = y === undefined ? hugOf(name) : undefined; // with a height of its own it stands on a floor
    y = afloat ? SEA_Y - DRAUGHT[name] * s : (y ?? groundH(x, z)) + dy;
    const w = (e.max[0] - e.min[0]) * s,
      h = (e.max[1] - e.min[1]) * s,
      d = (e.max[2] - e.min[2]) * s,
      big = h > 1.7 || Math.max(w, d) > 2.6;
    const planted = x > 8000 && !target && maltaCanopy.adopt(name, x, y, z, s); // drawn with the trees of the streets
    if (!planted && !MODELS[name]) KITS.set(name, big);
    if (!planted) this.put(
      x,
      z,
      M => M.model(islandPlant(name, x, z, false, s, y, ry, hug === 0) || model(name), 0, 0, 0, 0, s),
      big ? M => M.model(islandPlant(name, x, z, true, s, y, ry) || coarse(name), 0, 0, 0, 0, s) : null,
      { y, ry, hug, afloat },
    );
    const top = LEAVES[name];
    if (top && !planted) for (let k = 0; k < top.length; k += 2) CROWNS.add(x, y + e.max[1] * s * top[k], z, top[k + 1] * s);
    if (!solid || SOFT.test(name)) return;
    if (THIN.test(name)) this.round(x, z, 0.28 * Math.min(s, 1.2), h, y);
    else if (Math.max(w, d) > 1.25) {
      const [cx, cz] = turn(((e.min[0] + e.max[0]) / 2) * s, ((e.min[2] + e.max[2]) / 2) * s, ry);
      this.block(x + cx, z + cz, w * 0.9, d * 0.9, ry, y - 0.5, y + (HOLD[name] * s || h), h > 2.4 && Math.min(w, d) > 1.4);
    } else this.round(x, z, (w + d) * 0.22, h, y);
  },
};
const SOFT =
    /^(grass|flowers|rug|rocks_small|fern|reeds|picnic|butterfly|bush|seagull|plant_hanging|string_pole|paper_lantern|cushion|torii|crane|airplane|rock_b)/,
  THIN = /^(tree|palm|lamp|traffic|sign_post|utility|mailbox|bird|floor_lamp|parasol|bollard|cone|mic)/;
// How each model meets a slope: stones and small plants lie along it, trees and buildings only reach down to it
const LIES = /^(rock|stump|bush|butterfly|fern|flowers|reeds|fence|picnic|deck_chair)/,
  ROOTED = /^(tree|palm)/,
  BUILT = /^(bench|farmhouse|lighthouse)/;
const hugOf = name => {
  if (LIES.test(name)) return 0;
  if (ROOTED.test(name)) return 0.6;
  return BUILT.test(name) ? 0.1 : undefined;
};
// where the leaves of a tree are: how far up (of its height) and how wide. The camera keeps out of them
const LEAVES = {
  palm_a: [0.78, 2.1],
  palm_b: [0.78, 1.9],
  tree_oak: [0.68, 1.7],
  tree_small: [0.75, 0.9],
  tree_pine: [0.25, 1.2, 0.52, 0.9],
  tree_blossom: [0.7, 2],
  tree_ipe_yellow: [0.8, 1.9],
  tree_ipe_pink: [0.72, 1.6],
};
// how deep the keel of a boat lies under the water
const DRAUGHT = { luzzu: 0.2, sailboat: 0.72 };
// where the top that holds Emma is well below the tallest part
const HOLD = {
  bicycle: 0.93,
  scooter: 0.74,
  workbench: 0.92,
  bench_city: 0.5,
  airport_seats: 0.75,
  sofa: 0.5,
  fountain: 0.5,
  forklift: 0.95,
  tv_set: 0.53,
  bookshelf_low: 0.9,
  checkin_desk: 0.94,
  luzzu: 0.65,
  sailboat: 1,
};
const LEAFY = /^(tree|palm|bush|fern|reeds|flowers|grass|butterfly|plant)/;
