// The camera behind Emma.
"use strict";

// ---------- camera ----------
let holed = new Set(), // the meshes with an opening now, and the ones that need it in this frame
  hiders = new Set();
{
  // leaves the camera keeps out of: they live with their chunk, and the ones around Emma are gathered now and then
  const list = [];
  let at = [1e9, 0],
    age = 0;
  CROWNS.add = (x, y, z, r) => {
    const c = target || cell(keyOf(x, z));
    (c.crowns || (c.crowns = [])).push([x, y, z, r]);
  };
  CROWNS.near = (x, z) => {
    if (++age < 40 && Math.abs(x - at[0]) + Math.abs(z - at[1]) < 3) return;
    age = 0;
    at = [x, z];
    list.length = 0;
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        const X = x + i * CH,
          Z = z + j * CH,
          c = cellAt(X, Z),
          w = chunkAt(X, Z);
        for (const l of [c && c.crowns, w && w.wild && w.wild.crowns])
          if (l) for (const q of l) if (Math.abs(q[0] - x) < 13 && Math.abs(q[2] - z) < 13) list.push(q);
      }
    for (const q of maltaCanopy.crowns) if (Math.abs(q[0] - x) < 13 && Math.abs(q[2] - z) < 13) list.push(q);
  };
  CROWNS.hit = (x, y, z) => {
    for (const [a, b, c, r] of list) {
      const u = x - a,
        v = (y - b) * 1.25,
        w = z - c,
        R = r + 0.25;
      if (u * u + v * v + w * w < R * R) return 1;
    }
    return 0;
  };
}
const TRIES = [
  0, 0, 0.34, 0, -0.34, 0, 0, 0.3, 0.34, 0.3, -0.34, 0.3, 0.7, 0.1, -0.7, 0.1, 0, 0.62, 0.7, 0.45, -0.7, 0.45, 1.05, 0.2, -1.05,
  0.2, 1.5, 0.1, -1.5, 0.1, 0, -0.2,
]; // round and up from where the player looks: the first that is free wins
function sight(az, el, want, h) {
  // how far back the camera can stand on that side: walls and hills stop it, and it never ends up in leaves
  const c = Math.cos(el),
    dx = Math.sin(az) * c,
    dz = Math.cos(az) * c,
    dy = Math.sin(el);
  let d = want,
    ridge = -9; // the steepest look from Emma that still meets ground on the way
  view.hill = false;
  for (let s = 0.3; s <= want; s += 0.16) {
    const x = view.x + dx * s,
      z = view.z + dz * s,
      y = view.y + h + dy * s;
    // The camera is lifted over the ground it would stand in. Behind the edge of a slope it would see only grass.
    const g = room ? -99 : groundH(x, z) - view.y - h;
    view.hill = ridge * s > Math.max(dy * s, g + 0.3);
    if (view.hill || blocked(x, y, z) || (room && y > room.top - 0.2)) {
      d = Math.max(0.15, s - 0.3);
      break;
    }
    ridge = Math.max(ridge, (g + 0.05) / s);
  }
  const free = d;
  while (d > 2.3 && CROWNS.hit(view.x + dx * d, view.y + h + dy * d, view.z + dz * d)) d -= 0.3;
  view.leafy = d <= 2.3 && free > 2.3;
  return d;
}
// Keep small, low subjects visible beside the player on arrival. Fade
// back to the usual follow camera as soon as the player moves or turns.
let shoulderTarget = null;
ON.put.push(place => {
  const side = {
    hypogeum: 1,
    triton: 1,
    rinella: -1,
    gardjola: 1,
    spinola: 1,
    catacombs: 1,
    redtower: 1,
    qim: 1,
    mnajdra: 1,
    tarxien: 1,
    mdina: 1,
    grotto: 1,
    peters: 1,
    dingli: -1,
  }[place.id];
  shoulderTarget = side ? { x: place.at[0], z: place.at[1], az: view.az, side, fountain: place.id === "triton" } : null;
});
const EYE = { h: 0, want: 0, el: 0, az: 0, dx: 0, dy: 0, dz: 0, d: 0, open: 0, fountain: 0 }; // this frame's view: see frameView
function camera(dt, snap) {
  if (DRIVE.now?.camera) return DRIVE.now.camera(dt, snap); // aboard a bus or a ship
  const p = RIG.position,
    k = snap ? 1 : ease(9, dt);
  followTarget(dt, snap, k);
  frameView(p);
  chooseSide(dt, snap, p);
  reachBack(dt, snap, p);
  view.shoulder = shoulderShift(snap, k, p);
  aimCamera(dt, k, p);
  EMMA.root.visible = EYE.d > 0.85;
  openHole(dt, p);
}
// The point the camera looks at. It follows Emma a little ahead of where he runs, but never into a wall
function followTarget(dt, snap, k) {
  const p = RIG.position;
  view.fast = snap ? 0 : (view.fast || 0) + (smooth(5, 20, speed) - (view.fast || 0)) * ease(3, dt);
  view.high = snap
    ? 0
    : (view.high || 0) +
      ((MV.mode === "fly" ? 1 : MV.mode === "glide" || MV.mode === "zip" ? 0.6 : 0) - (view.high || 0)) * ease(2.5, dt);
  const wall = s => blocked(p.x + MV.vx * s, p.y + 0.9, p.z + MV.vz * s),
    lead = wall(0.08) || wall(0.16) ? 0 : 0.16;
  view.x += (p.x + MV.vx * lead - view.x) * k;
  view.z += (p.z + MV.vz * lead - view.z) * k;
  if (!flying || snap) view.base = p.y;
  const hop = MV.mode === "air" && p.y > view.base && p.y - view.base < 1.5 ? view.base + (p.y - view.base) * 0.35 : p.y,
    rise = view.high > 0.1 || vy < -12 || (DRIVE.now && flying) ? vy : flying ? 0 : MV.climb;
  view.y += (hop + rise * 0.13 - view.y) * (snap ? 1 : ease(8, dt)); // small jumps leave the horizon still
}
// How high above that point the camera aims, how far back it would like to be, and from what angle
function frameView(p) {
  const { fast, high } = view;
  EYE.fountain =
    shoulderTarget?.fountain && !TALK.on && !DRIVE.now
      ? (1 - smooth(0.1, 4.5, Math.hypot(p.x - shoulderTarget.x, p.z - shoulderTarget.z))) *
        (1 - smooth(0.05, 0.66, Math.abs(turnTo(shoulderTarget.az, view.az))))
      : 0;
  EYE.h = (DRIVE.now && DRIVE.now.camH) || 1.12 + rideW * 0.42 + 1.36 * EYE.fountain;
  EYE.want = room
    ? Math.min(view.d, 3.4)
    : (view.d + (DRIVE.now ? 0 : fast * 1.2) + high * 0.2) * (cam.aspect < 1 ? 1.22 : 1);
  EYE.el = room
    ? clamp(view.el, 0.2, 0.5)
    : view.el + (MV.mode === "glide" ? 0.1 : 0) * high + high * (0.16 * smooth(9, 26, p.y) - 0.15 * fast);
}
// Something in the way: look for a better place nearby, a little round or higher up, and glide there. Ten times a second
function chooseSide(dt, snap, p) {
  CROWNS.near(p.x, p.z);
  if (snap || !((view.tick = (view.tick || 0) + 1) % 6)) {
    const need = Math.min(EYE.want, room ? 2.4 : 3.5);
    let best = -9,
      pick = 0;
    for (let i = 0; i < TRIES.length; i += 2) {
      const a = TRIES[i],
        e = TRIES[i + 1];
      if (fingers.size && a) continue;
      const d = sight(view.az + a, clamp(EYE.el + e, -0.1, 1.2), need, EYE.h),
        s =
          Math.min(d, need) / need - (view.leafy ? 0.3 : 0) - Math.abs(a) * 0.3 - Math.abs(e) * 0.3 + (i === view.pick ? 0.1 : 0);
      if (s > best) {
        best = s;
        pick = i;
      }
      if (!i && s > 0.98 && !view.pick) break;
    }
    view.pick = pick;
  }
  const glide = (v, to, most) => (snap ? to : v + clamp((to - v) * ease(4, dt), -most * dt, most * dt));
  view.swing = glide(view.swing, TRIES[view.pick], 1.1);
  view.up = glide(view.up || 0, TRIES[view.pick + 1], 0.9);
}
// The arm from that point back to the camera. In a tight corner it stays back and looks through the wall, but not through a hill
function reachBack(dt, snap, p) {
  const el = clamp(EYE.el + view.up, p.x > 8000 ? -0.8 : -0.12, 1.25),
    c = Math.cos(el);
  EYE.az = view.az + view.swing;
  EYE.dx = Math.sin(EYE.az) * c;
  EYE.dz = Math.cos(EYE.az) * c;
  EYE.dy = Math.sin(el);
  EYE.open = sight(EYE.az, el, EYE.want, EYE.h);
  const d = Math.max(EYE.open, room ? 1.7 : view.hill ? 0.9 : Math.min(EYE.want, 2.2));
  view.now = snap ? d : view.now + clamp((d - view.now) * ease(d < view.now ? 14 : 3, dt), -18 * dt, 5 * dt);
  EYE.d = view.now;
}
// After arriving at some places the camera looks past Emma's shoulder, so the sight itself is in view
function shoulderShift(snap, k, p) {
  const { az, d, dx, dy, dz, h, fountain } = EYE;
  let aim = 0;
  if (shoulderTarget && !room && !TALK.on && !DRIVE.now) {
    const { x, z, az: initial, side } = shoulderTarget;
    const fade = 1 - smooth(0.05, shoulderTarget.fountain ? 4.5 : 1.6, Math.hypot(p.x - x, p.z - z));
    aim =
      side *
      fade *
      (1 + 0.51 * fountain) *
      (1 - smooth(0.02, 0.52, Math.abs(turnTo(initial, az)))) *
      Math.min(0.99, 0.74 * cam.aspect, d * 0.26);
    if (fade === 0) shoulderTarget = null;
  }
  // Test the displaced sight line at the same height as the main arm.
  if (aim)
    for (let u = 0.25; u <= 1; u += 0.125) {
      if (blocked(view.x + dx * d * u + Math.cos(az) * aim, view.y + h + dy * d * u, view.z + dz * d * u - Math.sin(az) * aim)) {
        aim = 0;
        break;
      }
    }
  return snap || (!aim && !shoulderTarget) ? aim : lerp(view.shoulder || 0, aim, k);
}
function aimCamera(dt, k, p) {
  const { az, d, dx, dy, dz, h } = EYE,
    still = calm || OPT.still,
    sx = Math.cos(az) * view.shoulder,
    sz = -Math.sin(az) * view.shoulder,
    X = view.x + dx * d + sx,
    Z = view.z + dz * d + sz,
    Y = Math.max(view.y + h + dy * d, groundH(X, Z) + 0.3, -0.05);
  cam.position.set(X, Y, Z);
  cam.lookAt(
    view.x + sx,
    view.y + h + (p.x > 8000 ? Math.max(0, Y - view.y - h - dy * d) : 0) + 0.22 * clamp((d - 1.5) / 4, 0, 1),
    view.z + sz,
  );
  if (!still && Math.abs(MV.bank) > 0.01) cam.rotateZ(-MV.bank * 0.16 * view.high);
  view.kick = (view.kick || 0) * (1 - ease(5, dt));
  const f =
    (cam.aspect > 1.9 ? 42 : cam.aspect < 0.7 ? 52 : 46) +
    (p.x > 8000 ? maltaSites.lens(p.x, p.z, cam.aspect) : 0) +
    EYE.fountain * 5 +
    (still ? 0 : view.fast * 16 + view.kick);
  if (Math.abs(f - cam.fov) > 0.02) {
    cam.fov = f;
    cam.updateProjectionMatrix();
  } // the lens widens with speed
  // Match the portrait cabinet breakpoint and leave the whole dancer visible.
  const portraitDance = dance.on && VH >= VW,
    side = dance.on && !portraitDance ? (VW < 920 ? .2 : .14) : 0,
    up = portraitDance ? (VH <= 610 ? .38 : .34) : 0;
  view.ox = (view.ox || 0) + (side - (view.ox || 0)) * k;
  view.oy = (view.oy || 0) + (up - (view.oy || 0)) * k;
  if (view.ox + view.oy > 0.002) cam.setViewOffset(VW, VH, view.ox * VW, view.oy * VH, VW, VH);
  else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  cam.updateMatrixWorld();
  if (TALK.on && talk.who.walker) {
    const w = talk.who.walker;
    cam.lookAt(lerp(view.x, w.x, 0.53), lerp(view.y, w.y, 0.53) + 0.96, lerp(view.z, w.z, 0.53));
    cam.updateMatrixWorld();
  }
}
// Whatever stands between the camera and Emma gets a round, soft opening
function openHole(dt, p) {
  const { d, open } = EYE,
    px = gl.getPixelRatio(),
    H = VH * px;
  uFeet.value = p.y + 0.12;
  tmp.set(p.x, p.y + 0.7, p.z).project(cam);
  uHole.value.set(
    ((tmp.x + 1) / 2) * VW * px,
    ((tmp.y + 1) / 2) * H,
    H * clamp(1.5 / d, 0.16, 0.6) * (view.see = lerp(view.see || 1, d > open + 0.3 ? 1.7 : 1, ease(8, dt))),
    d - 0.75,
  );
  findHiders(p);
  for (const m of holed) if (!hiders.has(m) && m.material === MAT_HOLE) m.material = MAT;
  for (const m of hiders) if (m.material === MAT) m.material = MAT_HOLE;
  const was = holed;
  holed = hiders;
  hiders = was;
}
// Without the opening
function closeHole() {
  uHole.value.w = 0;
  for (const m of holed) if (m.material === MAT_HOLE) m.material = MAT;
  holed.clear();
}
// The meshes that may hide Emma: the chunks along the line to him, and in Malta the street things and cars in between
const AROUND = [0, 0, 2.5, 0, -2.5, 0, 0, 2.5, 0, -2.5];
function findHiders(p) {
  const X = cam.position.x,
    Z = cam.position.z;
  hiders.clear();
  for (let u = 0.25; u <= 1; u += 0.25)
    for (let i = 0; i < AROUND.length; i += 2) {
      const c = chunkAt(lerp(p.x, X, u) + AROUND[i], lerp(p.z, Z, u) + AROUND[i + 1]);
      if (c && c.near && c.near[0]) hiders.add(c.near[0]);
    }
  if (p.x < 8000) return;
  if (view.tick % 6 === 0) view.blocked = solidBetween(p);
  // The streets between him and the camera (malta/atlas.js)
  if (view.blocked) for (const m of malta.blocks) if (hasCellNear(m, (X + p.x) / 2, (Z + p.z) / 2, 20)) hiders.add(m);
  const reach = Math.hypot(X - p.x, Z - p.z) + 3;
  for (const c of maltaTraffic.cars) if (Math.hypot(c.x - p.x, c.z - p.z) < reach) hiders.add(c.mesh);
}
const BETWEEN = { x: 0, y: 0, z: 0, hit: false },
  standsThere = s => {
    const q = BETWEEN;
    if (q.hit || q.y < s.y0 || q.y > s.y1 + 0.4) return;
    const dx = q.x - s.x,
      dz = q.z - s.z;
    q.hit = s.r
      ? Math.hypot(dx, dz) < s.r + 0.5
      : Math.abs(s.c * dx - s.s * dz) < s.w + 0.5 && Math.abs(s.s * dx + s.c * dz) < s.d + 0.5;
  };
// Does anything solid stand on the line from Emma to the camera, or half a metre beside it?
function solidBetween(p) {
  const q = BETWEEN;
  q.hit = false;
  for (let u = 0.1; u < 1 && !q.hit; u += 0.12) {
    q.x = lerp(p.x, cam.position.x, u);
    q.y = lerp(p.y + 0.7, cam.position.y, u);
    q.z = lerp(p.z, cam.position.z, u);
    solidsNear(q.x, q.z, standsThere);
  }
  return q.hit;
}
