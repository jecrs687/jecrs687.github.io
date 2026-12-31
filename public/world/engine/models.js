// Models from world.pack, unpacked when a chunk needs them.
"use strict";

// ---------- models: unpacked the first time a chunk needs them ----------
let PACK = null;
const MODELS = {},
  COARSE = {},
  KITS = new Map(); // KITS: models that are placed somewhere but not unpacked yet, and whether they need a far version
// world.pack holds Emma and only the models used here, zipped about seven times smaller (made by tools/pack-world.py). index.html fetches it
// before anything else, or the film's bigger files where a browser can't unzip. Gives back Emma's file; the models go to PACK
async function loadPack(file) {
  const blob = await file,
    f = ZIP
      ? unpackWorld(await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
      : { props: await blob.arrayBuffer() };
  const { head, base } = readPack(f.props);
  PACK = { buf: f.props, head, base };
  return f.emma;
}
function unpackWorld(buf) {
  // tables of different corners back into plain arrays, exactly as Blender wrote them
  const u8 = new Uint8Array(buf),
    n0 = new DataView(buf).getUint32(0, true),
    files = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n0))),
    out = {};
  let at = 4 + n0;
  for (const { name, head, size, runs } of files) {
    const h = new TextEncoder().encode(head),
      base = 4 + h.length,
      file = new ArrayBuffer(base + size);
    new DataView(file).setUint32(0, h.length, true);
    new Uint8Array(file).set(h, 4);
    for (const [off, n, bytes, step, rows] of runs) {
      const T = [, Uint8Array, Uint16Array, , Uint32Array][bytes],
        to = new T(file, base + off, n),
        corners = n / step,
        back = step > 1 ? at : -1;
      if (step > 1) at += corners * 2;
      const table = new T(rows * step);
      for (let b = 0; b < bytes; b++)
        for (let c = 0; c < step; c++) for (let i = 0; i < rows; i++) table[i * step + c] |= u8[at++] << (8 * b);
      for (let i = step; i < table.length; i++) table[i] += table[i - step];
      if (back < 0) to.set(table);
      else
        for (let i = 0, fresh = 0; i < corners; i++) {
          const d = u8[back + i] | (u8[back + corners + i] << 8),
            row = (d ? fresh - d : fresh++) * step;
          for (let c = 0; c < step; c++) to[i * step + c] = table[row + c];
        }
    }
    out[name] = file;
  }
  return out;
}
function model(name) {
  if (MODELS[name]) return MODELS[name];
  const e = PACK.head[name],
    p = dequant(PACK.buf, PACK.base, e),
    c = typed(PACK.buf, PACK.base, e.col, Uint8Array),
    n = p.length / 3,
    col = new Uint8Array(n * 4),
    sway = new Uint8Array(n);
  const lit = e.idx ? typed(PACK.buf, PACK.base, e.idx, Uint16Array) : [],
    hot = e.gidx ? typed(PACK.buf, PACK.base, e.gidx, Uint16Array) : [],
    i = new Uint16Array(lit.length + hot.length);
  i.set(lit);
  i.set(hot, lit.length);
  // Use the packed colours to separate bench slats from iron legs and fountain stone from water.
  const vehicle = /^(bus|car_sedan|car_hatch|taxi)$/.test(name);
  const stone = /^(rock|stone_lantern|fountain|planter)/.test(name);
  const timber = /^(crate|pallet|fence_wood|bench_city|workbench|coffee_table|gazebo|bookshelf|deck_chair)/.test(name);
  for (let k = 0; k < n; k++) {
    const r = c[k * 3],
      g = c[k * 3 + 1],
      b = c[k * 3 + 2];
    col[k * 4] = r;
    col[k * 4 + 1] = g;
    col[k * 4 + 2] = b;
    if (stone && Math.max(r, g, b) - Math.min(r, g, b) < 38) col[k * 4 + 3] = 24;
    if (vehicle) {
      const aboveWheels = p[k * 3 + 1] > (name === "bus" ? 0.77 : 0.55);
      const glazed = aboveWheels && b > r + 18 && g > r + 9 && (r > 110 || name === "bus");
      if (glazed) col[k * 4 + 3] = 2;
      else if (Math.max(r, g, b) > 100) col[k * 4 + 3] = 1;
    }
    if (name.startsWith("rock")) col[k * 4 + 3] = 7;
    if (name === "fountain" && b > r + 36) col[k * 4 + 3] = r > 181 ? 5 : 4;
    if (timber && r > g + 11 && g > b + 8) col[k * 4 + 3] = 16;
  }
  for (const k of hot) col[k * 4 + 3] = 255;
  if (/^tree_(blossom|ipe)/.test(name))
    for (let t = 0; t < lit.length; t += 3) {
      // the plate of blossom under the tree becomes single petals
      const v = [i[t], i[t + 1], i[t + 2]];
      if (col[v[0] * 4] < 200 || v.some(k => p[k * 3 + 1] > 0.25)) continue;
      const m = [0, 2].map(a => (p[v[0] * 3 + a] + p[v[1] * 3 + a] + p[v[2] * 3 + a]) / 3),
        flat = Math.min(...v.map(k => p[k * 3 + 1])) > 0.02;
      for (const k of v)
        for (const a of [0, 1, 2]) p[k * 3 + a] = a === 1 ? 0.1 : m[a / 2] * 1.5 + (flat ? (p[k * 3 + a] - m[a / 2]) * 0.32 : 0);
    }
  if (LEAFY.test(name))
    for (let k = 0; k < n; k++) sway[k] = clamp((p[k * 3 + 1] - e.min[1]) / Math.max(1, e.max[1] - e.min[1]), 0, 1) ** 1.6 * 200;
  return (MODELS[name] = { p, col, sway, i, fittings: islandDetails.build(name) });
}
function coarse(name) {
  // the far version: corners in the same small box become one
  if (COARSE[name]) return COARSE[name];
  const m = model(name),
    e = PACK.head[name],
    size = Math.max(...e.max.map((v, k) => v - e.min[k])) / (name === "luzzu" ? 24 : 9), // a long, low hull falls apart in larger boxes
    [lx, ly, lz] = e.min,
    ids = new Map(),
    rep = new Uint16Array(m.p.length / 3),
    P = [],
    C = [],
    n = [];
  for (let k = 0; k < rep.length; k++) {
    const c = k * 4,
      key =
        ((Math.floor((m.p[k * 3] - lx) / size) * 32 + Math.floor((m.p[k * 3 + 1] - ly) / size)) * 32 +
          Math.floor((m.p[k * 3 + 2] - lz) / size)) *
          1024 +
        (m.col[c] >> 5) * 128 +
        (m.col[c + 1] >> 5) * 16 +
        (m.col[c + 2] >> 5) * 2 +
        (m.col[c + 3] >> 7);
    let id = ids.get(key);
    if (id === undefined) {
      ids.set(key, (id = n.length));
      n.push(0);
      P.push(0, 0, 0);
      C.push(m.col[k * 4], m.col[k * 4 + 1], m.col[k * 4 + 2], m.col[k * 4 + 3]);
    }
    rep[k] = id;
    n[id]++;
    for (let a = 0; a < 3; a++) P[id * 3 + a] += m.p[k * 3 + a];
  }
  n.forEach((c, id) => {
    for (let a = 0; a < 3; a++) P[id * 3 + a] /= c;
  });
  const I = [],
    seen = new Set();
  for (let k = 0; k < m.i.length; k += 3) {
    const a = rep[m.i[k]],
      b = rep[m.i[k + 1]],
      c = rep[m.i[k + 2]];
    if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c),
      hi = Math.max(a, b, c),
      id = (lo * 65536 + (a + b + c - lo - hi)) * 65536 + hi;
    if (seen.has(id)) continue;
    seen.add(id);
    I.push(a, b, c);
  }
  return (COARSE[name] = {
    p: Float32Array.from(P),
    col: Uint8Array.from(C),
    sway: new Uint8Array(n.length),
    i: Uint16Array.from(I),
  });
}
