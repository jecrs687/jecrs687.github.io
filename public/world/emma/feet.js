// Emma's feet: each shoe keeps its place on the ground while the body passes over it.
"use strict";

// His legs are 28 cm long and he covers 5 to 9 metres a second, so there is a moment in the air between two steps. What has
// to hold is the contact: a shoe comes down ahead of the hip, stays where it is while the body passes over it, lifts its heel,
// rolls off the toe and swings forward. So a shoe has a place in the world, and the leg is bent to reach it (after the poses,
// which only move the rest of the body). Legs that a pose moves itself, in a jump or a dance step, are left to that pose.
const stepRate = v => (v < 2 ? v * 7.2 : 14.4 + (v - 2) * 0.72); // how fast `phase` runs: a shoe comes down at every half turn
// Whose feet these are: Emma's (ME in emma/poses.js) or those of another player (game/together.js). plantFeet sets both.
let WHO = null,
  TREAD = null;
const newTread = () => ({
  w: 0, // 1 while the ground holds him
  drop: 0, // how much the body comes down so both shoes reach
  phase: 0,
  was: [0, 0],
  high: 0, // of a tilted shoe: the ankle above the ground, and how far it has rolled ahead
  ahead: 0,
  x: 0, // the ground under the hips, and how high the hips are
  z: 0,
  hip: 0,
  feet: ["L", "R"].map((k, i) => ({
    k,
    side: i ? 1 : -1,
    turn: i * Math.PI, // its half of the step
    down: false,
    at: new THREE.Vector3(), // where it stands
    yaw: 0,
    nx: 0, // slope of the ground there
    nz: 0,
    tilt: 0, // heel up is positive
    u: 1, // on the way from one place to the next, 0 to 1
    span: 0, // of `phase`, for this step
    lost: true, // it has no place yet
    w: 0,
    from: [0, 0, 0, 0], // the ankle when it left: ahead, sideways, height, tilt
    ankle: new THREE.Vector3(),
  })),
});
const LEG = 0.275, // hip to ankle with the knee almost straight
  ANKLE = 0.0537,
  SOLE = [
    [-0.09, -0.05],
    [-0.07, -ANKLE],
    [0.05, -ANKLE],
    [0.09, -0.0515],
    [0.13, -0.0475],
  ], // the underside of a shoe from heel to toe, seen from the ankle: ahead, up
  NEAR = [-0.1, 0.1, -0.16, 0.16],
  CORNERS = [[0.15, 0.045], [0.15, -0.045], [-0.1, 0.04], [-0.1, -0.04]],
  APART = 0.076; // the ankle beside the middle line

// arms, hips and the rise and fall of the body for a step; the legs follow in plantFeet
function addStride(P, w, run, fast, { phase, speed }) {
  if (w < 0.003) return;
  const s = Math.cos(phase + 0.35), // 1 when the left leg is ahead
    lift = Math.cos(2 * (phase - 0.55)), // 1 in the middle of a contact
    walk = Math.max(0, w - run);
  P.arms.L.sx += 0.55 * s * walk;
  P.arms.R.sx -= 0.55 * s * walk;
  P.arms.L.ex -= 0.3 * walk;
  P.arms.R.ex -= 0.3 * walk;
  mixArm(P.arms.L, { sx: 0.1 + 0.95 * s, sz: -0.22, ex: -1.35, ez: 0 }, run);
  mixArm(P.arms.R, { sx: 0.1 - 0.95 * s, sz: 0.22, ex: -1.35, ez: 0 }, run);
  armsTo(P, fast, 1.05 + 0.08 * Math.sin(phase * 2), 0.42, -0.12); // a full sprint: arms trailing back
  P.bob -= (0.02 + 0.017 * lift * smooth(1.5, 4.5, speed)) * w + 0.008 * lift * run;
  P.hipRoll -= 0.04 * Math.cos(phase - 0.6) * w; // the hip over the swinging leg sinks
  P.twist += (0.08 * walk + 0.1 * run * (1 - fast)) * s;
  P.lean += 0.06 * walk;
  P.pitch += 0.13 * run + 0.17 * fast;
  P.headX -= 0.1 * run + 0.1 * fast;
}

// a shoe turned about its heel or toe stands on its lowest point; it rolls there, it never slides
function rollShoe(tilt) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  let low = 9,
    on = SOLE[0];
  for (const q of SOLE) {
    const y = q[1] * c - q[0] * s;
    if (y < low) {
      low = y;
      on = q;
    }
  }
  TREAD.high = -low;
  TREAD.ahead = on[0] - on[1] * s - on[0] * c;
}
// the ground for a shoe; past the edge of something high he keeps the height he stands on
function groundFor(x, z) {
  const y = WHO.at.y,
    h = standAt(x, z, y);
  return h < y - 0.34 ? y : h;
}
// the ground under a shoe at x, z: middle, toe and heel, and the highest under its corners
const UNDER = { h: 0, toe: 0, heel: 0, most: 0, even: true };
function feel(x, z, s, c) {
  const U = UNDER;
  U.h = groundFor(x, z);
  U.toe = groundFor(x + s * 0.13, z + c * 0.13);
  U.heel = groundFor(x - s * 0.09, z - c * 0.09);
  U.most = Math.max(U.toe, U.heel);
  for (const [ahead, side] of CORNERS) U.most = Math.max(U.most, groundFor(x + s * ahead + c * side, z + c * ahead - s * side));
  U.even = Math.abs(U.h - lerp(U.heel, U.toe, 0.41)) < 0.018 && U.most < Math.max(U.toe, U.heel) + 0.05; // a slope, not a step
  return U;
}
function setDown(f, x, z, yaw) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    U = feel((f.at.x = x), (f.at.z = z), s, c);
  // part of the shoe would stand in the front of a step: a little back or ahead on this step, or right up on the next one
  for (let i = 0; i < NEAR.length && U.most > U.h + 0.06 && !U.even; i++) {
    f.at.x = x + s * NEAR[i];
    f.at.z = z + c * NEAR[i];
    feel(f.at.x, f.at.z, s, c);
  }
  const { h, toe, heel, even } = U,
    right = groundFor(f.at.x + c * 0.05, f.at.z - s * 0.05),
    left = groundFor(f.at.x - c * 0.05, f.at.z + s * 0.05),
    along = even ? (toe - heel) / 0.22 : 0,
    across = Math.abs(2 * h - right - left) < 0.02 ? (right - left) / 0.1 : 0;
  f.at.y = h;
  f.nx = -(s * along + c * across);
  f.nz = -(c * along - s * across);
  f.yaw = yaw;
  f.down = true;
}
function liftOff(f, going, turn) {
  const p = WHO.at,
    s = Math.sin(WHO.rotY),
    c = Math.cos(WHO.rotY),
    dx = f.ankle.x - TREAD.x,
    dz = f.ankle.z - TREAD.z;
  f.down = false;
  f.u = 0;
  f.span = going ? Math.max(0.6, TAU - turn) : 0;
  f.from[0] = dx * s + dz * c;
  f.from[1] = dx * c - dz * s;
  f.from[2] = clamp(f.ankle.y, p.y, p.y + 0.3);
  f.from[3] = f.tilt;
}
// where is this shoe now? Leaves the answer in f.ankle, f.tilt and f.yaw
function moveShoe(f, other, dt, spin) {
  const { speed, phase, rotY, mv } = WHO,
    going = speed > 0.3,
    s = Math.sin(rotY),
    c = Math.cos(rotY),
    dx = going ? mv.vx / speed : s,
    dz = going ? mv.vz / speed : c,
    fast = smooth(4.5, 9, speed),
    ahead = lerp(0.13, 0.11, fast),
    behind = lerp(0.2, 0.27, smooth(0, 3, speed)),
    metre = going ? speed / stepRate(speed) : 0, // covered while `phase` goes on by one
    turn = (((phase - f.turn) % TAU) + TAU) % TAU,
    wide = f.side * (going ? APART : 0.09),
    yaw = rotY + f.side * (going ? 0 : 0.12),
    reach = going ? ahead - (turn < 1.5 ? turn * metre : 0) : 0, // it may have come down between two frames
    x = TREAD.x + dx * reach + c * wide,
    z = TREAD.z + dz * reach - s * wide;
  if (f.down) {
    const gone = (f.at.x - TREAD.x) * dx + (f.at.z - TREAD.z) * dz,
      off = Math.abs((f.at.x - TREAD.x) * dz - (f.at.z - TREAD.z) * dx),
      askew = Math.abs(turnTo(f.yaw, yaw)),
      far = Math.hypot(f.at.x - x, f.at.z - z);
    if (going) {
      const late = turn > (ahead + behind) / metre + 0.5 && turn < 4.6 && gone < ahead * 0.3;
      if (gone < -behind || gone > ahead + 0.08 || late || off > 0.2 || askew > 1) liftOff(f, true, turn);
    } else if ((far > 0.04 || askew > 0.35) && (other.down || far > 0.2 || askew > 1.2)) liftOff(f, false, turn);
    if (f.down) {
      const q = (ahead - gone) / (ahead + behind),
        want = going
          ? 0.95 * Math.max(0, (q - 0.48) / 0.52) ** 1.5 - 0.2 * (1 - fast) * (1 - smooth(0, 0.22, q))
          : 0;
      f.tilt = going ? want : f.tilt * (1 - ease(14, dt));
    }
  }
  if (!f.down) {
    if (going && !f.span) f.span = Math.max(0.6, (TAU - turn) / (1 - Math.min(f.u, 0.9)));
    f.u = Math.min(1, f.u + (going ? spin / f.span : dt / 0.2));
    // on a lower step it waits until the body has come down far enough to reach
    const low = TREAD.hip - 0.09 - groundFor(x, z) - ANKLE,
      near = low * low + (going ? reach * reach : 0) < LEG * LEG;
    if (f.u >= 1 && near) {
      setDown(f, x, z, yaw);
      f.tilt = going ? -0.2 * (1 - fast) : 0;
    }
  }
  if (f.down) {
    rollShoe(f.tilt);
    const a = Math.sin(f.yaw) * TREAD.ahead,
      b = Math.cos(f.yaw) * TREAD.ahead;
    f.ankle.set(
      f.at.x + a + f.nx * TREAD.high,
      f.at.y + TREAD.high - f.nx * a - f.nz * b,
      f.at.z + b + f.nz * TREAD.high,
    );
    return;
  }
  // through the air: it trails a little, comes up with the knee, reaches out and is already on its way back when it lands
  const u = f.u,
    v = 1 - u,
    toe = going ? -0.2 * (1 - fast) : 0,
    trail = (going ? f.span * metre * 0.08 : 0) * u * v * (1 - 2 * u),
    lx = x - TREAD.x,
    lz = z - TREAD.z,
    m = u * u * (3 - 2 * u),
    go = lerp(f.from[0], lx * s + lz * c, m) - trail,
    sideways = lerp(f.from[1], lx * c - lz * s, m);
  f.tilt = lerp(f.from[3], toe, smooth(0.1, 0.9, u)) + 0.45 * fast * Math.sin(Math.PI * Math.min(1, u / 0.6));
  f.nx *= 1 - ease(12, dt);
  f.nz *= 1 - ease(12, dt);
  f.yaw += turnTo(f.yaw, yaw) * ease(20, dt);
  f.ankle.set(TREAD.x + s * go + c * sideways, 0, TREAD.z + c * go - s * sideways);
  rollShoe(toe);
  const land = groundFor(x, z) + TREAD.high,
    hop = (going ? lerp(0.065, 0.13, fast) * clamp(speed / 2, 0.4, 1) : 0.03) * Math.sin(Math.PI * u ** 0.6);
  rollShoe(f.tilt);
  const under = Math.max(
    groundFor(f.ankle.x, f.ankle.z),
    groundFor(f.ankle.x + s * 0.15, f.ankle.z + c * 0.15), // toe and heel over the edge of a step
    groundFor(f.ankle.x - s * 0.11, f.ankle.z - c * 0.11),
  );
  f.ankle.y = Math.max(lerp(f.from[2], land, m) + hop, under + TREAD.high + 0.03 * Math.sin(Math.PI * u));
}

// scratch pad for bendLeg
const BEND = {
  hips: new THREE.Matrix4(), // from the world to the hips
  turn: new THREE.Quaternion(), // how the hips are turned in the world
  frame: new THREE.Matrix4(),
  hip: new THREE.Vector3(),
  to: new THREE.Vector3(),
  hang: new THREE.Vector3(),
  hinge: new THREE.Vector3(),
  x: new THREE.Vector3(),
  y: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  r: new THREE.Quaternion(),
  s: new THREE.Quaternion(),
  lie: new THREE.Quaternion(),
};
const ACROSS = new THREE.Vector3(1, 0, 0),
  AHEAD = new THREE.Vector3(0, 0, 1);
// the turn of a leg that points along `along` (length 1) with its knee hinge as close to `hinge` as that allows
function legTurn(out, along, hinge) {
  const { x, y, frame } = BEND;
  x.copy(hinge).addScaledVector(along, -hinge.dot(along)).normalize();
  y.crossVectors(along, x);
  return out.setFromRotationMatrix(frame.makeBasis(x, y, along));
}
// thigh and knee turned so that the ankle comes to `ankle`; w: how much of it counts against the pose
function reachFor(L, ankle, yaw, w) {
  const { to, hang, hinge, q, r } = BEND,
    K = L.knee.position,
    F = L.foot.position;
  to.copy(ankle).applyMatrix4(BEND.hips).sub(L.thigh.position); // from the hip to the ankle, seen from the hips
  const d = Math.min(to.length(), LEG + 0.0015),
    even = K.y * F.y + K.z * F.z,
    odd = K.z * F.y - K.y * F.z,
    k = Math.atan2(odd, even) + Math.acos(clamp((d * d - K.lengthSq() - F.lengthSq()) / (2 * Math.hypot(even, odd)), -1, 1)),
    c = Math.cos(k),
    n = Math.sin(k);
  // the leg with this knee, in the thigh's own frame
  hang.set(K.x + F.x, K.y + F.y * c - F.z * n, K.z + F.y * n + F.z * c).normalize();
  legTurn(r, hang, ACROSS).invert();
  hinge.set(Math.cos(yaw), 0, -Math.sin(yaw)).applyQuaternion(q.copy(BEND.turn).invert());
  legTurn(q, to.normalize(), hinge).multiply(r);
  L.thigh.quaternion.slerp(q, w);
  L.knee.rotation.x = lerp(L.knee.rotation.x, k, w);
}
function bendLeg(L, f, w) {
  const { to, q, r, s } = BEND;
  reachFor(L, f.ankle, f.yaw, w);
  // the shoe lies on the ground, whatever the leg does
  q.setFromUnitVectors(UP, to.set(f.nx, 1, f.nz).normalize())
    .multiply(s.setFromAxisAngle(UP, f.yaw))
    .multiply(s.setFromAxisAngle(ACROSS, f.tilt))
    .multiply(s.setFromAxisAngle(AHEAD, L.rest));
  r.copy(BEND.turn).multiply(L.thigh.quaternion).multiply(L.knee.quaternion).invert().multiply(q);
  L.foot.quaternion.slerp(r, w);
}

// how far the lowest point of a shoe is over the ground, as the pose has it
function shoeOver(foot) {
  const v = BEND.to;
  let low = 9;
  foot.updateWorldMatrix(true, false);
  for (const [ahead, up] of SOLE)
    for (let side = -0.04; side < 0.05; side += 0.08) {
      v.set(side, up, ahead).applyMatrix4(foot.matrixWorld);
      low = Math.min(low, v.y - groundFor(v.x, v.z));
    }
  return low;
}
// half pose, half step: such a shoe may still end up in the ground. It goes up as it is, and the leg bends with it
function liftShoe(L, yaw, up) {
  const { hip, lie, r } = BEND;
  lie.copy(L.thigh.quaternion).multiply(L.knee.quaternion).multiply(L.foot.quaternion);
  hip.setFromMatrixPosition(L.foot.matrixWorld);
  hip.y += up;
  reachFor(L, hip, yaw, 1);
  L.foot.quaternion.copy(r.copy(L.thigh.quaternion).multiply(L.knee.quaternion).invert()).multiply(lie);
}
// legs that a pose moves itself, in a landing, a slide, a skid, a knock or a dance step: the lowest shoe stays on the ground
// and out of it
function restOnGround(rig, root) {
  let low = 9;
  for (const f of TREAD.feet) if (f.w < 0.95) low = Math.min(low, shoeOver(rig.legs[f.k].foot));
  if (low < 0) root.position.y -= low;
  else if (low < 9 && (WHO.mv.skid > 0 || WHO.mv.dashT > 0 || WHO.mv.bump > 0)) root.position.y -= low * TREAD.w;
}
// after the pose has been put on: place both shoes, lower the body if a leg is too short, bend the legs
function plantFeet(P, dt, who) {
  WHO = who;
  TREAD = who.tread;
  const { mv, rotY, phase, at: p } = who,
    { root, rig } = who.body,
    on = mv.mode === "ground" && !who.riding && mv.roll <= 0,
    spin = Math.max(0, phase - TREAD.phase),
    moved = Math.hypot(p.x - TREAD.was[0], p.z - TREAD.was[1]) > 1.2,
    s = Math.sin(rotY),
    c = Math.cos(rotY),
    hip = BEND.hip;
  TREAD.phase = phase;
  TREAD.was[0] = p.x;
  TREAD.was[1] = p.z;
  TREAD.w += ((on ? 1 : 0) - TREAD.w) * ease(on ? 24 : 45, dt);
  if (!on && TREAD.w < 0.02) {
    TREAD.w = TREAD.drop = 0;
    for (const f of TREAD.feet) {
      f.lost = true;
      f.w = 0;
    }
    if (mv.mode === "slide") restOnGround(rig, root);
    return;
  }
  for (const f of TREAD.feet) {
    const q = P.legs[f.k];
    f.w = TREAD.w * (1 - smooth(0.06, 0.45, Math.abs(q.hx) + Math.abs(q.kx)));
  }
  restOnGround(rig, root);
  rig.hips.updateWorldMatrix(true, false);
  hip.set(0, rig.legs.L.thigh.position.y, rig.legs.L.thigh.position.z).applyMatrix4(rig.hips.matrixWorld);
  const lean = (hip.x - p.x) * s + (hip.z - p.z) * c + 0.022;
  TREAD.x = p.x + s * lean;
  TREAD.z = p.z + c * lean;
  TREAD.hip = hip.y;
  let need = 0;
  for (const f of TREAD.feet) {
    const L = rig.legs[f.k];
    if (f.lost || moved) {
      // just landed, or put somewhere else: the shoes go down where the pose has them
      f.lost = false;
      L.foot.updateWorldMatrix(true, false);
      f.ankle.setFromMatrixPosition(L.foot.matrixWorld);
      f.tilt = 0;
      setDown(f, f.ankle.x, f.ankle.z, rotY);
    }
    moveShoe(f, TREAD.feet[f.k === "L" ? 1 : 0], dt, spin);
    if (!f.down) continue;
    hip.copy(L.thigh.position).applyMatrix4(rig.hips.matrixWorld);
    const flat = (hip.x - f.ankle.x) ** 2 + (hip.z - f.ankle.z) ** 2,
      most = Math.sqrt(Math.max(0, LEG * LEG - flat));
    need = Math.max(need, (hip.y - f.ankle.y - most) * f.w);
  }
  TREAD.drop = Math.max(Math.min(need, 0.12), TREAD.drop * (1 - ease(12, dt)));
  root.position.y -= TREAD.drop;
  rig.hips.updateWorldMatrix(true, false);
  BEND.hips.copy(rig.hips.matrixWorld).invert();
  BEND.turn.copy(root.quaternion).multiply(rig.hips.quaternion);
  for (const f of TREAD.feet) {
    const L = rig.legs[f.k];
    if (f.w > 0.003) bendLeg(L, f, f.w);
    if (f.w > 0.95) continue;
    const low = shoeOver(L.foot);
    if (low < -0.002) liftShoe(L, f.yaw, -low);
  }
}
