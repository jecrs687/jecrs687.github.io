// Solid things and floors: what stops Emma and what carries Emma.
"use strict";

// ---------- solids ----------
function solidsNear(x, z, fn) {
  if (x > 8000) {
    const key = keyOf(x, z);
    for (const wall of malta.solids.get(key) || []) fn(wall);
    for (const { local } of malta.roofs.get(key) || []) if (local.solids) for (const s of local.solids) fn(s); // stair houses and tanks
  }
  const own = cellAt(x, z);
  if (own) for (const s of own.solids) fn(s);
  const i1 = Math.floor((x + 1.2) / CH),
    j0 = Math.floor((z - 1.2) / CH),
    j1 = Math.floor((z + 1.2) / CH);
  for (let i = Math.floor((x - 1.2) / CH); i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const w = CHUNKAT[slot(i, j)];
      if (w && w.wild) for (const s of w.wild.solids) fn(s);
    }
}
function pushOut(p, y, r) {
  // slide a circle of radius r out of everything it touches
  solidsNear(p.x, p.z, s => {
    if (s.y1 < y + 0.36 || s.y0 > y + 1.05) return;
    if (s.r) {
      const dx = p.x - s.x,
        dz = p.z - s.z,
        d = Math.hypot(dx, dz) || 1e-4,
        R = s.r + r;
      if (d < R) {
        p.x = s.x + (dx / d) * R;
        p.z = s.z + (dz / d) * R;
      }
      return;
    }
    const dx = p.x - s.x,
      dz = p.z - s.z,
      u = s.c * dx - s.s * dz,
      v = s.s * dx + s.c * dz,
      a = clamp(u, -s.w, s.w),
      b = clamp(v, -s.d, s.d);
    let eu = u - a,
      ev = v - b;
    const e = Math.hypot(eu, ev);
    if (e >= r) return;
    let nu, nv;
    if (e > 1e-5) {
      nu = a + (eu / e) * r;
      nv = b + (ev / e) * r;
    } else if (s.w - Math.abs(u) < s.d - Math.abs(v)) {
      nu = Math.sign(u) * (s.w + r);
      nv = v;
    } else {
      nu = u;
      nv = Math.sign(v) * (s.d + r);
    }
    p.x = s.x + s.c * nu + s.s * nv;
    p.z = s.z - s.s * nu + s.c * nv;
  });
}
// The ground with the paving that is laid on it.
function pavedH(x, z, c = cellAt(x, z)) {
  const g = groundH(x, z);
  let rise = 0;
  if (c) for (const s of c.skins) if (s.rise > rise && malta.inside(s, x, z)) rise = s.rise;
  return g + rise;
}
// The height of a platform at a point, or far below everything beside it.
function platH(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    u = p.c * dx - p.s * dz,
    v = p.s * dx + p.c * dz;
  if (Math.abs(u) > p.w || Math.abs(v) > p.d) return -1e4;
  return p.reach ? p.top + p.ku * u + p.kv * v : p.top;
}
function floorAt(x, z, y) {
  const c = cellAt(x, z),
    pool = x > 8000 ? maltaPools.bed(x, z) : null;
  if (pool !== null) return pool;
  let h = pavedH(x, z, c);
  if (x > 8000) h = maltaPavements.floor(x, z, h);
  if (x > 8000)
    for (const { f, top } of malta.roofs.get(keyOf(x, z)) || []) if (y + 0.42 >= top && top > h && malta.inside(f, x, z)) h = top;
  if (c)
    for (const p of c.plats) {
      const reach = p.reach || 0;
      if (p.top - reach > y + 0.42 || p.top + reach < h) continue;
      const top = platH(p, x, z) + (p.afloat ? seaAt(p.x, p.z) - SEA_Y : 0);
      if (top <= y + 0.42 && top > h) h = top;
    }
  return h;
}
function blocked(x, y, z) {
  // is this point inside a wall the camera should not cross?
  if (x > 8000)
    for (const { f, top, local } of malta.roofs.get(keyOf(x, z)) || []) {
      if (y <= top + 0.15 && malta.inside(f, x, z)) return true;
      if (local.solids && hides(local.solids, x, y, z)) return true;
    }
  const c = cellAt(x, z);
  return !!c && hides(c.solids, x, y, z);
}
function hides(solids, x, y, z) {
  for (const s of solids) {
    if (!s.cam || y < s.y0 || y > s.y1 + 0.15) continue;
    const dx = x - s.x,
      dz = z - s.z;
    if (Math.abs(s.c * dx - s.s * dz) < s.w + 0.18 && Math.abs(s.s * dx + s.c * dz) < s.d + 0.18) return true;
  }
  return false;
}
