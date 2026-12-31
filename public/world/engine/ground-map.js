// The map picture that the ground and the sea read.
"use strict";

// ---------- the map picture the ground and the sea read ----------
// Bake contact occlusion around walls, stalls, rocks and trunks into the map's spare channel.
// Visit each footprint once, even when a building occupies several cells.
function bakeContacts(a, w, h) {
  const seen = new Set(),
    dx = BOUND.w / w,
    dz = BOUND.d / h;
  for (const c of CELLS.values())
    for (const o of c.solids) {
      if (seen.has(o)) continue;
      seen.add(o);
      const base = groundH(o.x, o.z);
      if (o.y0 > base + 0.35 || o.y1 < base + 0.12) continue;
      const reach = o.r || Math.hypot(o.w, o.d);
      const fade = clamp(reach * 0.7, 0.65, 1.6),
        r = reach + fade;
      const x = o.x - BOUND.x0,
        z = o.z - BOUND.z0;
      const i0 = Math.max(0, Math.floor((x - r) / dx)),
        i1 = Math.min(w, Math.ceil((x + r) / dx));
      const j0 = Math.max(0, Math.floor((z - r) / dz)),
        j1 = Math.min(h, Math.ceil((z + r) / dz));
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          const u = (i + 0.5) * dx - x,
            v = (j + 0.5) * dz - z;
          const d = o.r
            ? Math.hypot(u, v) - o.r
            : Math.hypot(Math.max(0, Math.abs(o.c * u - o.s * v) - o.w), Math.max(0, Math.abs(o.s * u + o.c * v) - o.d));
          const k = (j * w + i) * 4 + 3;
          a[k] = Math.min(a[k], 174 + 81 * smooth(0, fade, d));
        }
    }
}
function paintSplat() {
  const w = LOW ? 640 : 800,
    h = Math.round((w * BOUND.d) / BOUND.w),
    a = new Uint8Array(w * h * 4);
  const Q = 8,
    cw = Math.ceil(w / Q) + 2,
    coast = new Float32Array(cw * (Math.ceil(h / Q) + 2));
  for (let k = 0; k < coast.length; k++)
    coast[k] = landDist(
      BOUND.x0 + (((k % cw) * Q + 0.5) / w) * BOUND.w,
      BOUND.z0 + ((Math.floor(k / cw) * Q + 0.5) / h) * BOUND.d,
    );
  const shore = (i, j) => {
    const a = (i / Q) | 0,
      b = (j / Q) | 0,
      u = i / Q - a,
      v = j / Q - b,
      k = b * cw + a;
    return lerp(lerp(coast[k], coast[k + 1], u), lerp(coast[k + cw], coast[k + cw + 1], u), v);
  };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = BOUND.x0 + ((i + 0.5) / w) * BOUND.w,
        z = BOUND.z0 + ((j + 0.5) / h) * BOUND.d,
        k = (j * w + i) * 4;
      let [d, paved] = pathDist(x, z);
      for (const f of FLATS)
        if (f.paved !== undefined) {
          const e = f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f);
          if (e < d) {
            d = e;
            paved = f.paved;
          }
        }
      a[k] = clamp(0.5 - d / 4, 0, 1) * 255;
      a[k + 1] = clamp(0.5 + shore(i, j) / 40, 0, 1) * 255;
      a[k + 2] = paved * 255;
      a[k + 3] = 255;
    }
  bakeContacts(a, w, h);
  islandSurfaces.bake(w, h);
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// Painting takes a fifth of a second, so it waits until the player comes home. Malta has its own picture.
let homePicture;
const homeGround = () => (homePicture ||= paintSplat());
