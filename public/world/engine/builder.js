// The mesh builder that all scenery is drawn with.
"use strict";

// ---------- the mesh builder: everything in a chunk goes into one mesh, so a whole block is one draw call ----------
const COL = new Map(),
  rgbOf = c => {
    let v = COL.get(c);
    if (!v) COL.set(c, (v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))));
    return v;
  };
const NIGHT = 110,
  ALWAYS = 255; // glow: windows and lamps that light up at night, screens that always shine; 160 to 239 goes on and off (BLINK in island/town.js)
const ICO = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1),
    p = g.attributes.position,
    ids = new Map(),
    P = [],
    I = [];
  for (let k = 0; k < p.count; k++) {
    const key = [p.getX(k), p.getY(k), p.getZ(k)].map(v => v.toFixed(3)).join();
    if (!ids.has(key)) {
      ids.set(key, P.length / 3);
      P.push(p.getX(k), p.getY(k), p.getZ(k));
    }
    I.push(ids.get(key));
  }
  return { P, I };
})();
// Every surface has a number (tag): `glow` as it is, `trim` times eight. docs/WORLD.md lists all of them
// under "The numbers on a corner". The ones used most: 7 rough rock, 8 masonry, 12 flat roof, 16 wood,
// 24 plaster and dressed stone, 30 painted iron and steel, 32 roof tiles, 40 a window by day, 96 one at night.
const timberPaint = new Set([
  "#8a5a34", "#a8743f", "#c99a5f", "#6b3f22", "#8a5f36", "#b98a5c", "#7a5230", "#5a3a26", "#b98450", "#b57842", "#c78a51",
  "#ba8048", "#e2b478",
]);
// Surfaces cut out of a picture: grass, leaves, blossom. They cast no shadow and are not drawn from afar.
const cutout = tag => (tag > 16 && tag < 21) || (tag > 32 && tag < 37) || (tag > 47 && tag < 52);
class Builder {
  constructor() {
    this.cap = 1 << 14;
    this.pos = new Float32Array(this.cap * 3);
    this.col = new Uint8Array(this.cap * 4);
    this.lit = new Uint8Array(this.cap * 4);
    this.icap = 1 << 16;
    this.idx = new Uint32Array(this.icap);
    this.reset(0, 0);
  }
  reset(ox, oz) {
    this.n = this.ni = 0;
    this.ox = ox;
    this.oz = oz;
    this.signs = [];
    this.halos = [];
    this.afloat = ""; // "x" or "z": what is drawn now is a boat with its keel along that axis (MOTION in engine/sea.js)
    this.at(0, 0, 0, 0);
  }
  at(x, y, z, ry) {
    this.x = x - this.ox;
    this.y = y;
    this.z = z - this.oz;
    this.ry = ry;
    this.c = Math.cos(ry);
    this.s = Math.sin(ry);
  }
  // Foliage colours are olive to yellow-green. Painted timber is bluer, so
  // green doors, shutters and balconies keep their flat faces.
  // x: the shape's own offset, which is its whole position for a builder left at the origin.
  leafy(col, size, x = 0) {
    if (this.x + this.ox + x < 8000 || size < 0.2) return false;
    const [r, g, b] = rgbOf(col);
    return g > r * 1.04 && r > b * 1.08 && g > b * 1.3 && g < 190;
  }
  // Thin grey, black, white and cold-coloured parts in Malta are metal: rails, posts, pipes, brackets, wires.
  metal(col, x = 0) {
    if (this.x + this.ox + x < 8000) return 0;
    const [r, , b] = rgbOf(col);
    return b > r - 18 ? 30 : 0;
  }
  // A spray of leaves: tags 33 to 36 hold the corners of the picture.
  leaf(x, y, z, nx, ny, nz, size, rgb, seed) {
    const a = hash2(seed, 5) * TAU,
      tilt = 0.32 + 0.5 * hash2(seed, 9);
    let ux = -nz,
      uz = nx,
      l = Math.hypot(ux, uz);
    if (l < 0.05) {
      ux = 1;
      uz = 0;
      l = 1;
    }
    ux /= l;
    uz /= l;
    const wx = -uz * ny,
      wy = uz * nx - ux * nz,
      wz = ux * ny,
      c = Math.cos(a),
      s = Math.sin(a),
      k = 0.72 + 0.5 * hash2(seed, 3),
      f = this.n;
    const ax = ux * c + wx * s,
      ay = wy * s,
      az = uz * c + wz * s,
      bx = (wx * c - ux * s) * (1 - tilt * 0.5) + nx * tilt,
      by = wy * c * (1 - tilt * 0.5) + ny * tilt,
      bz = (wz * c - uz * s) * (1 - tilt * 0.5) + nz * tilt;
    for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]])
      this.v(
        x + (ax * i + bx * j) * size,
        y + (ay * i + by * j) * size,
        z + (az * i + bz * j) * size,
        Math.min(255, rgb[0] * k),
        Math.min(255, rgb[1] * k),
        Math.min(255, rgb[2] * k),
        33 + (i > 0 ? 1 : 0) + 2 * j,
        34 + 26 * j,
      );
    this.t(f, f + 1, f + 2);
    this.t(f, f + 2, f + 3);
    this.t(f, f + 2, f + 1);
    this.t(f, f + 3, f + 2);
  }
  sprays(area, size, col, x, z, at) {
    const n = Math.min(LOW ? 90 : 420, Math.max(LOW ? 7 : 12, Math.round((area / (size * size)) * (LOW ? 0.9 : 2.3)))),
      rgb = rgbOf(col),
      seed = (x * 131 + z * 71) | 0;
    this.room(n * 4, n * 12);
    for (let i = 0; i < n; i++) {
      const [px, py, pz, nx, ny, nz] = at(hash2(i, seed), hash2(i + 501, seed), i);
      this.leaf(px, py, pz, nx, ny, nz, size * (0.75 + 0.5 * hash2(i, seed + 7)), rgb, i + seed);
    }
  }
  room(v, i) {
    if (this.n + v > this.cap) {
      while (this.n + v > this.cap) this.cap *= 2;
      for (const [k, m] of [["pos", 3], ["col", 4], ["lit", 4]]) {
        const a = new this[k].constructor(this.cap * m);
        a.set(this[k]);
        this[k] = a;
      }
    }
    if (this.ni + i > this.icap) {
      while (this.ni + i > this.icap) this.icap *= 2;
      const a = new Uint32Array(this.icap);
      a.set(this.idx);
      this.idx = a;
    }
  }
  v(x, y, z, r, g, b, a = 0, sway = 0) {
    const n = this.n++,
      p = n * 3,
      q = n * 4;
    this.pos[p] = this.x + this.c * x + this.s * z;
    this.pos[p + 1] = this.y + y;
    this.pos[p + 2] = this.z - this.s * x + this.c * z;
    this.col[q] = r;
    this.col[q + 1] = g;
    this.col[q + 2] = b;
    this.col[q + 3] = a;
    this.lit[q] = this.lit[q + 1] = this.lit[q + 2] = 0;
    this.lit[q + 3] = this.afloat ? KEEL + clamp(Math.round((this.afloat === "x" ? z : x) * 10), -15, 15) : sway;
    return n;
  }
  t(a, b, c) {
    this.idx[this.ni++] = a;
    this.idx[this.ni++] = b;
    this.idx[this.ni++] = c;
  }
  model(m, x, y, z, ry = 0, s = 1) {
    if (m.fittings) this.model(m.fittings, x, y, z, ry, s);
    const n = m.p.length / 3,
      first = this.n,
      c0 = Math.cos(ry) * s,
      s0 = Math.sin(ry) * s;
    this.room(n, m.i.length);
    for (let k = 0; k < n; k++) {
      const a = m.p[k * 3],
        b = m.p[k * 3 + 2],
        q = k * 4;
      this.v(
        x + c0 * a + s0 * b,
        y + m.p[k * 3 + 1] * s,
        z - s0 * a + c0 * b,
        m.col[q],
        m.col[q + 1],
        m.col[q + 2],
        m.col[q + 3],
        m.sway[k],
      );
    }
    for (let k = 0; k < m.i.length; k++) this.idx[this.ni++] = first + m.i[k];
  }
  // Fits everything drawn since corner `first` to the ground below it. With `foot` 0 every corner goes up and down with the
  // slope: stones, flowers, fences. Otherwise the thing stays level and only its lowest `foot` metres reach down to lower
  // ground: the foundation of a house, the legs of a bench, the roots of a tree.
  hug(first, foot, x, z) {
    const P = this.pos;
    let low = Infinity;
    if (foot) for (let k = first; k < this.n; k++) low = Math.min(low, P[k * 3 + 1]);
    else low = groundH(x, z);
    for (let k = first * 3; k < this.n * 3; k += 3) {
      const above = foot ? P[k + 1] - low : 0;
      if (foot && above >= foot) continue;
      const rise = groundH(P[k] + this.ox, P[k + 2] + this.oz) - low;
      if (!foot) P[k + 1] += rise;
      else if (rise < 0) P[k + 1] += (rise - 0.04) * (1 - above / foot);
    }
  }
  // a box standing on y; tx, tz shrink the top; shade darkens the foot
  box(w, h, d, col, x = 0, y = 0, z = 0, { ry = 0, glow = 0, tx = 1, tz = 1, shade = 0.86, trim = 0 } = {}) {
    if (!glow && !trim && Math.min(w, h, d) > 0.24 && this.leafy(col, 1, x)) {
      // a clipped hedge
      const c = Math.cos(ry),
        s = Math.sin(ry),
        A = [h * d, h * d, h * w, h * w, w * d],
        sum = A.reduce((p, q) => p + q, 0);
      this.sprays(sum, clamp(Math.min(w, h, d) * 0.5, 0.2, 0.5), col, x, z, (u, q, i) => {
        let r = hash2(i, 77) * sum,
          k = 0;
        while (k < 4 && r > A[k]) r -= A[k++];
        const top = k === 4,
          side = k < 2,
          e = k % 2 ? 1 : -1,
          X = top || !side ? u - 0.5 : e * 0.46,
          Y = top ? 0.93 : q * 0.95,
          Z = top ? q - 0.5 : side ? u - 0.5 : e * 0.46,
          m = 1 + (tx - 1) * Y,
          o = 1 + (tz - 1) * Y;
        const px = X * w * m,
          pz = Z * d * o,
          nx = side && !top ? e : 0,
          nz = side || top ? 0 : e;
        return [x + c * px + s * pz, y + Y * h, z - s * px + c * pz, c * nx + s * nz, top ? 1 : 0.15, c * nz - s * nx];
      });
      w *= 0.94;
      d *= 0.94;
      h *= 0.95;
      shade *= 0.7;
      glow = 0;
      trim = 0.75; // the dark inside: tag 6
    }
    this.room(8, 36);
    const [r, g, b] = rgbOf(col),
      c = Math.cos(ry),
      s = Math.sin(ry),
      f = this.n,
      k = glow ? 1 : shade;
    const surface =
      glow ||
      trim * 8 ||
      (w * d * h < 0.008 * Math.max(w, d, h) && this.metal(col, x)) ||
      (Math.max(w, d, h) < 0.46
        ? 0
        : timberPaint.has(col)
          ? 16
          : Math.max(w, d) > 1.4 && (h > 0.42 || Math.min(w, d) > 1.8)
            ? 24
            : 0);
    for (const [u, q] of [[0, k], [1, 1]])
      for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
        const a = i * w * (u ? tx : 1),
          e = j * d * (u ? tz : 1);
        this.v(x + c * a + s * e, y + h * u, z - s * a + c * e, r * q, g * q, b * q, surface);
      }
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
      this.t(f + i, f + 4 + i, f + j);
      this.t(f + j, f + 4 + i, f + 4 + j);
    }
    this.t(f + 4, f + 7, f + 5);
    this.t(f + 5, f + 7, f + 6);
    this.t(f, f + 1, f + 3);
    this.t(f + 1, f + 2, f + 3);
  }
  // a flat panel facing +z (before ry)
  pane(w, h, col, x, y, z, { ry = 0, glow = 0, trim = 0 } = {}) {
    this.room(4, 6);
    const [r, g, b] = rgbOf(col),
      c = Math.cos(ry),
      s = Math.sin(ry),
      f = this.n;
    const glass =
      (!glow || glow === NIGHT) &&
      (trim === 5 ||
        (!trim && w >= 0.45 && h >= 0.45 && w < 3.1 && ((b > r + 17 && g > r) || col === "#f3d9a4" || glow === NIGHT)));
    const surface = glow || trim * 8 || (timberPaint.has(col) ? 16 : w > 1.4 && h > 1.4 ? 24 : 0);
    const windowTag = glass && (glow ? 96 : 40) + (w > 0.44 && h > 0.5 && hash2((x + z) * 29, y * 13) < 0.3 ? 4 : 0);
    // Its number decides what stands in the room behind and whether a lamp burns there.
    const east = this.x + this.ox + x,
      south = this.z + this.oz + z,
      dice = hash2(east * 7.3 + this.ry * 31, south * 3.1 + (this.y + y) * 11.7),
      number = glass ? 1 + Math.floor(dice * 254) : 0;
    for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]])
      this.v(x + c * i * w, y + j * h, z - s * i * w, r, g, b, glass ? windowTag + i + 0.5 + 2 * j : surface, number);
    this.t(f, f + 1, f + 2);
    this.t(f, f + 2, f + 3);
  }
  floor(w, d, col, x, y, z, { ry = 0, glow = 0, trim = 0 } = {}) {
    this.room(4, 6);
    const [r, g, b] = rgbOf(col),
      c = Math.cos(ry),
      s = Math.sin(ry),
      f = this.n,
      surface = glow || trim * 8 || (w > 0.3 && d > 0.3 && timberPaint.has(col) ? 16 : 0);
    for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]])
      this.v(x + c * i * w + s * j * d, y, z - s * i * w + c * j * d, r, g, b, surface);
    this.t(f, f + 2, f + 1);
    this.t(f, f + 3, f + 2);
  }
  cyl(r0, r1, h, seg, col, x = 0, y = 0, z = 0, { glow = 0, shade = 0.88, cap = true, water = false } = {}) {
    // r0 at the foot
    if (water) glow = 4;
    if (!glow && Math.max(r0, r1) > 0.24 && h > 0.5 && this.leafy(col, 1, x)) {
      // a cypress or a clipped cone
      const R = Math.max(r0, r1),
        size = clamp(R * 0.66, 0.22, 0.7);
      this.sprays(Math.PI * (r0 + r1) * h, size, col, x, z, (u, q) => {
        const a = u * TAU,
          t = q * 0.97,
          r = (r0 + (r1 - r0) * t) * 0.9;
        return [x + Math.cos(a) * r, y + t * h, z + Math.sin(a) * r, Math.cos(a) * 0.95, 0.3, Math.sin(a) * 0.95];
      });
      r0 *= 0.68;
      r1 *= 0.68;
      shade *= 0.72;
      glow = 6;
    }
    if (!glow && Math.max(r0, r1) < 0.16) glow = this.metal(col, x);
    this.room(seg * 2 + 1, seg * 9);
    const [r, g, b] = rgbOf(col),
      f = this.n,
      k = glow ? 1 : shade;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU;
      this.v(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0, r * k, g * k, b * k, glow);
      this.v(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1, r, g, b, glow);
    }
    for (let i = 0; i < seg; i++) {
      const a = f + i * 2,
        c = f + ((i + 1) % seg) * 2;
      this.t(a, a + 1, c);
      this.t(c, a + 1, c + 1);
    }
    if (cap && r1 > 0.01) {
      const m = this.v(x, y + h, z, r, g, b, glow);
      for (let i = 0; i < seg; i++) this.t(m, f + ((i + 1) % seg) * 2 + 1, f + i * 2 + 1);
    }
  }
  beam(a, b, r, col, { glow = 0 } = {}) {
    // a square bar between two points
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      L = Math.hypot(...d) || 1,
      up = Math.abs(d[1] / L) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = X(d, up);
    const l = Math.hypot(...u);
    u = u.map(v => (v / l) * r);
    const w = X(u, d).map(v => v / L),
      [cr, cg, cb] = rgbOf(col),
      surface = glow || this.metal(col, a[0]),
      f = this.n;
    this.room(8, 24);
    for (const p of [a, b])
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        this.v(p[0] + u[0] * i + w[0] * j, p[1] + u[1] * i + w[1] * j, p[2] + u[2] * i + w[2] * j, cr, cg, cb, surface);
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
      this.t(f + i, f + 4 + i, f + j);
      this.t(f + j, f + 4 + i, f + 4 + j);
    }
  }
  wire(a, b, sag, col = "#1b1b22", r = 0.012, n = 6) {
    let p = a;
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)];
      this.beam(p, q, r, col);
      p = q;
    }
  }
  blob(rx, ry, rz, col, x, y, z, { glow = 0, rough = 0.12, sway = 0 } = {}) {
    if (
      (glow === 6 && this.x + this.ox + x > 8000 && Math.min(rx, rz) > 0.2) ||
      (!glow && this.leafy(col, Math.min(rx, rz), x))
    ) {
      const m = (rx + ry + rz) / 3,
        slim = Math.min(rx, rz);
      // On a tall slim crown the sprays lie along its height and cover every side.
      if (ry > slim * 1.7)
        this.sprays(TAU * slim * ry * 1.7, clamp(slim * 0.72, 0.18, 0.7), col, x, z, (u, q) => {
          const a = u * TAU,
            h = q * 1.86 - 0.95,
            l = Math.sqrt(Math.max(0.02, 1 - h * h));
          return [
            x + Math.cos(a) * l * rx * 0.84, y + h * ry * 0.92, z + Math.sin(a) * l * rz * 0.84, Math.cos(a) * 0.95, 0.3,
            Math.sin(a) * 0.95,
          ];
        });
      else
        this.sprays(4 * Math.PI * m * m, clamp(m * 0.56, 0.16, 0.85), col, x, z, (u, q) => {
          const a = u * TAU,
            ny = 1 - q * 1.72,
            l = Math.sqrt(Math.max(0, 1 - ny * ny));
          return [
            x + Math.cos(a) * l * rx * 0.86, y + ny * ry * 0.86, z + Math.sin(a) * l * rz * 0.8, Math.cos(a) * l, ny,
            Math.sin(a) * l,
          ];
        });
      rx *= 0.68;
      ry *= ry > slim * 1.7 ? 0.86 : 0.68;
      rz *= 0.68;
      glow = 6;
      col =
        "#" +
        rgbOf(col)
          .map(v =>
            Math.round(v * 0.58) .toString(16) .padStart(2, "0"),
          )
          .join("");
    }
    this.room(ICO.P.length / 3, ICO.I.length);
    const [r, g, b] = rgbOf(col),
      f = this.n;
    for (let k = 0; k < ICO.P.length; k += 3) {
      const j = 1 + (hash2(k + ((x * 97) | 0), ((z * 89) | 0) + ((y * 31) | 0)) - 0.5) * rough * 2,
        q = 0.9 + 0.1 * ICO.P[k + 1];
      this.v(x + ICO.P[k] * rx * j, y + ICO.P[k + 1] * ry * j, z + ICO.P[k + 2] * rz * j, r * q, g * q, b * q, glow, sway);
    }
    for (const i of ICO.I) this.idx[this.ni++] = f + i;
  }
  roof(w, h, d, col, x, y, z, { ry = 0, ridge = 1, under = "#5a4636", trim = 4 } = {}) {
    // ridge along x; ridge < 1 makes a hipped roof
    this.room(12, 24);
    const [r, g, b] = rgbOf(col),
      c = Math.cos(ry),
      s = Math.sin(ry),
      V = (a, e, i, k = 1) => this.v(x + c * a + s * i, y + e, z - s * a + c * i, r * k, g * k, b * k, trim * 8),
      W = w / 2,
      D = d / 2,
      R = W * ridge;
    const p = [V(-W, 0, -D, 0.85), V(W, 0, -D, 0.85), V(W, 0, D, 0.85), V(-W, 0, D, 0.85), V(-R, h, 0), V(R, h, 0)];
    this.t(p[3], p[2], p[5]);
    this.t(p[3], p[5], p[4]);
    this.t(p[1], p[0], p[4]);
    this.t(p[1], p[4], p[5]);
    this.t(p[0], p[3], p[4]);
    this.t(p[2], p[1], p[5]);
    const u = rgbOf(under),
      q = [[-W, -D], [W, -D], [W, D], [-W, D]].map(([a, i]) => this.v(x + c * a + s * i, y - 0.01, z - s * a + c * i, ...u));
    this.t(q[0], q[1], q[2]);
    this.t(q[0], q[2], q[3]);
  }
  // Two crossed pictures that stand on (x, y, z). `tag` is the first of the four corners, foot first.
  crossed(x, y, z, w, h, foot, top, tag, sway) {
    const A = rgbOf(foot),
      B = rgbOf(top),
      a = hash2(x * 911, z * 733) * TAU;
    this.room(8, 24);
    for (const turned of [a, a + 1.4]) {
      const c = (Math.cos(turned) * w) / 2,
        s = (Math.sin(turned) * w) / 2,
        f = this.n;
      for (const side of [-1, 1]) this.v(x + c * side, y, z + s * side, ...A, tag + (side > 0 ? 1 : 0));
      for (const side of [-1, 1]) this.v(x + c * side, y + h, z + s * side, ...B, tag + (side > 0 ? 3 : 2), sway);
      this.t(f, f + 1, f + 3);
      this.t(f, f + 3, f + 2);
      this.t(f, f + 3, f + 1);
      this.t(f, f + 2, f + 3);
    }
  }
  // A head of small flowers on a hedge or in a window box in Malta.
  blossom(x, y, z, size, col) {
    this.crossed(x, y - size / 2, z, size, size, col, col, 48, 60);
  }
  tuft(x, y, z, h, col, tip) {
    if (this.x + this.ox + x > 8000) return this.crossed(x, y - 0.03, z, h, h * 1.2, col, tip, 17, 90);
    // three blades of grass, seen from both sides
    this.room(9, 18);
    const A = rgbOf(col),
      B = rgbOf(tip);
    for (let i = 0; i < 3; i++) {
      const a = hash2(x * 911 + i, z * 733) * TAU,
        w = h * 0.16,
        l = h * 0.35,
        c = Math.cos(a),
        s = Math.sin(a),
        f = this.n;
      this.v(x - s * w, y - 0.02, z + c * w, ...A);
      this.v(x + s * w, y - 0.02, z - c * w, ...A);
      this.v(x + c * l, y + h * (0.8 + 0.4 * hash2(i, x * 77)), z + s * l, ...B, 0, 90);
      this.t(f, f + 1, f + 2);
      this.t(f, f + 2, f + 1);
    }
  }
  // A flag on the pole at (x, z), w long and h high from y up, with its colours from the pole outwards. All flags stream
  // along +x of the world, whichever way the thing they stand on is turned; the folds run in the shader (MOTION).
  flag(x, y, z, w, h, colours) {
    const n = 11,
      mark = this.afloat ? 213 : 201;
    this.room((n + colours.length) * 2, n * 12);
    colours.forEach((colour, band) => {
      const rgb = rgbOf(colour),
        from = Math.round((band * n) / colours.length),
        to = Math.round(((band + 1) * n) / colours.length);
      for (let i = from; i <= to; i++) {
        const u = i / n,
          k = this.n;
        for (const top of [0, 1]) this.v(x + this.c * w * u, y + h * top - 0.09 * w * u * u, z + this.s * w * u, ...rgb);
        this.lit[4 * k + 3] = this.lit[4 * k + 7] = mark + i;
        if (i === from) continue;
        this.t(k - 2, k, k + 1);
        this.t(k - 2, k + 1, k - 1);
        this.t(k - 2, k + 1, k);
        this.t(k - 2, k - 1, k + 1);
      }
    });
  }
  // The flag of Malta: white and red, with the George Cross in the corner at the pole.
  malteseFlag(x, y, z, w, h) {
    this.flag(x, y, z, w, h, ["#f4f0e8", "#b9383b"]);
    this.room(16, 24);
    for (const side of [-0.02, 0.02])
      for (const [u0, u1, v0, v1] of [[0.07, 0.21, 0.74, 0.8], [0.12, 0.16, 0.66, 0.88]]) {
        const k = this.n;
        for (const u of [u0, u1])
          for (const v of [v0, v1])
            this.v(x + this.c * w * u - this.s * side, y + h * v, z + this.s * w * u + this.c * side, 82, 84, 88);
        for (let i = 0; i < 4; i++) this.lit[4 * (k + i) + 3] = (this.afloat ? 213 : 201) + (i < 2 ? 1 : 2);
        const [a, b] = side > 0 ? [2, 1] : [1, 2];
        this.t(k, k + a, k + b);
        this.t(k + 3, k + b, k + a);
      }
  }
  sign(S, w, h, x, y, z, { ry = 0, both = false } = {}) {
    const face = r => {
      const c = Math.cos(r),
        s = Math.sin(r);
      this.signs.push({
        S,
        q: [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].map(([i, j]) => {
          const a = x + c * i * w,
            b = z - s * i * w;
          return [this.x + this.c * a + this.s * b, this.y + y + j * h, this.z - this.s * a + this.c * b];
        }),
      });
    };
    face(ry);
    if (both) face(ry + Math.PI);
  }
  halo(x, y, z, size, col, k = 1, flat = false) {
    this.halos.push([
      this.x + this.c * x + this.s * z,
      this.y + y,
      this.z - this.s * x + this.c * z,
      size,
      rgbOf(col),
      k,
      flat ? 0 : 1,
    ]);
  }
  shine(lamps, from, to) {
    // bake the lamps into the corners: night lighting that costs nothing to draw
    lamps = lamps.filter(l => !l.halo);
    if (!lamps.length) return;
    const P = this.pos,
      L = this.lit;
    for (let k = from; k < to; k++) {
      // Smooth vehicle panels use the light bytes for their packed normals.
      if (this.col[4 * k + 3] === 9 || this.col[4 * k + 3] === 10) continue;
      let r = 0,
        g = 0,
        b = 0;
      const x = P[k * 3] + this.ox,
        y = P[k * 3 + 1],
        z = P[k * 3 + 2] + this.oz;
      for (const l of lamps) {
        const dx = x - l.x,
          dy = y - l.y,
          dz = z - l.z,
          d = dx * dx + dy * dy + dz * dz,
          R = l.r * l.r;
        if (d >= R) continue;
        const f = (1 - d / R) ** 2;
        r += l.c[0] * f;
        g += l.c[1] * f;
        b += l.c[2] * f;
      }
      L[k * 4] = Math.min(255, r);
      L[k * 4 + 1] = Math.min(255, g);
      L[k * 4 + 2] = Math.min(255, b);
    }
  }
  geometry(layer = null) {
    const g = new THREE.BufferGeometry(),
      n = this.n,
      A = (k, m, norm) => new THREE.BufferAttribute(this[k].slice(0, n * m), m, norm);
    g.setAttribute("col", A("col", 4, true));
    g.setAttribute("lit", A("lit", 4, true));
    const I = this.idx.subarray(0, this.ni);
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I.slice(), 1));
    const P = this.pos,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let k = 0; k < n * 3; k += 3) {
      const x = P[k],
        y = P[k + 1],
        z = P[k + 2];
      if (x < lo[0]) lo[0] = x;
      if (x > hi[0]) hi[0] = x;
      if (y < lo[1]) lo[1] = y;
      if (y > hi[1]) hi[1] = y;
      if (z < lo[2]) lo[2] = z;
      if (z > hi[2]) hi[2] = z;
    }
    g.boundingSphere = n
      ? new THREE.Sphere(
          new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2),
          Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2,
        )
      : new THREE.Sphere();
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
      g.boundingSphere.radius = (g.boundingSphere.radius + 0.2) * units;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi)).expandByScalar(0.2);
      g.boundingBox.min.multiplyScalar(units);
      g.boundingBox.max.multiplyScalar(units);
    } else {
      g.setAttribute("position", A("pos", 3));
      g.boundingSphere.radius += 0.2;
    }
    return g;
  }
}
