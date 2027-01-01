// How Emma moves: walking, jumping, sliding, swimming, flying, rails.
"use strict";

// ---------- how Emma moves ----------
// Everything runs in small equal steps, so a slow phone and a fast screen give the same jump.
const WALK = 5,
  RUN = 9.4,
  CRUISE = 8.5,
  SOAR = 15, // metres a second with the stick all the way out
  FLYTOP = 210; // how high Emma can fly in Malta: well over Mercury Tower, whose roof is at 148 m
const G_UP = 18,
  G_DOWN = 27,
  G_LAUNCH = 9.8,
  WATER = SEA_Y,
  FLOAT = -1.12,
  DASHCOST = 0.3,
  FEET = { x: 0, z: 0 };
const MV = {
  mode: "ground", // ground, slide, air, glide, fly, pound, rail, zip, swim
  vx: 0,
  vz: 0,
  held: false,
  want: 0,
  low: false, // speed in metres a second; Jump held; a jump asked for a moment ago; Slide held
  late: 0,
  sprint: 0,
  run: 0,
  idle: 0,
  wallX: 0,
  wallZ: 0,
  wallT: 0,
  nookX: 0,
  nookZ: 0,
  nookT: 0,
  tap: 0,
  dashT: 0,
  dashOff: 0,
  dbl: false,
  flip: 0,
  roll: 0,
  skid: 0,
  launched: false,
  climb: 0,
  lift: 0,
  airT: 0,
  top: 0,
  from: [0, 0],
  boostT: 0,
  bank: 0,
  landing: false,
  tired: false,
  wait: 0,
  slam: 0,
  mantle: 0,
  rail: null,
  s: 0,
  v: 0,
  off: 0,
  safe: null,
  safeT: 0,
  next: null,
  bad: 0,
  was: [0, 0, 0],
  vyWas: 0,
  spWas: 0,
  edge: 0,
  dust: 0,
  told: false,
  seen: null,
  tilted: false,
  lost: 0,
  under: 0,
  dolphin: 0,
  slick: 0,
  lean: 0,
  pass: 0,
  passT: 0,
  load: 0,
  bump: 0,
  lowOn: false,
  cliff: 0, // on the face of a cliff a moment ago: no jump, and he slides down
  haul: false, // this jump started in the water
  brace: 0, // knees deep after a hard landing
  stop: false, // the skid is only the end of a run
};
const aloft = () => MV.mode !== "ground" && MV.mode !== "slide" && MV.mode !== "swim",
  setMode = m => {
    MV.mode = m;
    flying = aloft();
    MV.airT = 0;
  };
function calmDown() {
  Object.assign(MV, {
    mode: "ground",
    vx: 0,
    vz: 0,
    want: 0,
    low: false,
    sprint: 0,
    run: 0,
    wallT: 0,
    dashT: 0,
    flip: 0,
    roll: 0,
    skid: 0,
    climb: 0,
    lift: 0,
    landing: false,
    rail: null,
    slam: 0,
    bump: 0,
    mantle: 0,
    bank: 0,
    bad: 0,
    safe: null,
    next: null,
    launched: false,
    dbl: false,
    cliff: 0,
    haul: false,
    brace: 0,
    stop: false,
  });
}
ON.put.push(calmDown);

// the top of anything solid holds Emma: roofs, walls, crates, ceilings of rooms
let sX = 0,
  sZ = 0,
  sY = 0,
  sTop = 0;
const over = s => {
  const dx = sX - s.x,
    dz = sZ - s.z;
  return s.r
    ? s.r > 0.3 && dx * dx + dz * dz < s.r * s.r
    : Math.abs(s.c * dx - s.s * dz) < s.w && Math.abs(s.s * dx + s.c * dz) < s.d;
};
const topOf = s => {
    if (s.y1 > sTop && s.y1 <= sY + 0.36 && over(s)) sTop = s.y1;
  },
  underOf = s => {
    if (!s.turns && s.y0 > sY + 1 && s.y0 < sTop && over(s)) sTop = s.y0;
  };
function standAt(x, z, y) {
  sX = x;
  sZ = z;
  sY = y;
  sTop = floorAt(x, z, y);
  solidsNear(x, z, topOf);
  for (const r of ROOMS)
    if (r.top + 0.14 > sTop && r.top <= y + 0.3) {
      const dx = x - r.x,
        dz = z - r.z;
      if (Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) sTop = r.top + 0.14;
    }
  return sTop;
}
function roofOver(x, z, y) {
  sX = x;
  sZ = z;
  sY = y;
  sTop = room ? room.top : 999;
  solidsNear(x, z, underOf);
  const c = cellAt(x, z);
  if (c) for (const p of c.plats) underPlat(p);
  return sTop;
}
// The underside of a platform stops a head as well. ku and kv: how much a sloping one rises along its two sides
function underPlat(p) {
  const dx = sX - p.x,
    dz = sZ - p.z,
    u = p.c * dx - p.s * dz,
    v = p.s * dx + p.c * dz;
  if (Math.abs(u) >= p.w || Math.abs(v) >= p.d) return;
  const under = p.top + (p.ku || 0) * u + (p.kv || 0) * v - (p.thick ?? 0.15);
  if (under > sY + 1 && under < sTop) sTop = under;
}

// Bare ground steeper than 55 degrees and higher than a person can reach is a cliff: nobody walks or hops up it, and on its
// face Emma slides down. Paving, steps, roofs and mapped streets on top of it hold him as usual.
const CLIFF = 1.43,
  ARMS = 1.2,
  UPHILL = { x: 0, z: 0 }; // the way up the last cliff that cliffAt found
// Does a cliff begin at this place, whose ground is land? side 1: it rises ahead; -1: it falls away below
const cliffAt = (x, z, y, side) => isCliff(landAt(x, z), x, z, y, side);
function isCliff(land, x, z, y, side) {
  const l = Math.hypot(land.x, land.z),
    g = land.y;
  if (l < CLIFF) return false; // almost everywhere it ends here
  const ux = land.x / l,
    uz = land.z / l,
    rise = d => Math.abs(groundH(x + ux * d * side, z + uz * d * side) - g);
  if (rise(0.3) < 0.3 * CLIFF || rise(1) < ARMS || standAt(x, z, y) - g > 0.03) return false;
  if (x > 8000 && malta.onStreet(x, z)) return false;
  UPHILL.x = ux;
  UPHILL.z = uz;
  return true;
}
// Takes the way up a cliff out of a move from p to q
function stopAtCliff(q, p) {
  const land = landAt(q.x, q.z);
  if (land.y < p.y - 0.02 || !isCliff(land, q.x, q.z, p.y, 1)) return;
  const up = (q.x - p.x) * UPHILL.x + (q.z - p.z) * UPHILL.z;
  if (up <= 0) return;
  q.x -= UPHILL.x * up;
  q.z -= UPHILL.z * up;
}
const seaFloor = () => (riding ? SWIM : FLOAT);

// what the buttons do
function dash() {
  if (!ready || halted() || DRIVE.now || !SKILL.dash || MV.dashOff > 0 || MV.mode === "rail" || MV.mode === "zip") return;
  if (ENERGY.now < DASHCOST) {
    SFX.no();
    return;
  }
  if (action) act(null);
  ENERGY.now -= DASHCOST;
  MV.wait = 0.35;
  MV.dashOff = 0.32;
  MV.slick = 1.3;
  const a = INP.go ? heading : rotY,
    p = RIG.position;
  (SFX.dash || SFX.boost)();
  FX.kick(6);
  FX.puff(p.x, p.y + 0.1, p.z, { n: 8, size: 0.3, up: 0.6 });
  if (MV.mode === "fly") {
    MV.boostT = 0.7;
    return;
  }
  if (MV.mode === "swim") {
    setMode("air");
    MV.launched = true;
    MV.vyWas = vy = 5.2;
    MV.sprint = 1;
    MV.vx = Math.sin(a) * 9;
    MV.vz = Math.cos(a) * 9;
    rotY = heading = a;
    MV.dolphin = 1;
    airborne();
    FX.splash(p.x, WATER, p.z, 0.6);
    SFX.splash();
    return;
  } // out of the water in an arc, like a dolphin
  if (MV.mode === "glide" || MV.mode === "pound") setMode("air");
  MV.dashT = 0.2;
  MV.sprint = 1;
  MV.skid = 0;
  const v = Math.max(riding ? 16.5 : 15, speed + 3);
  MV.vx = Math.sin(a) * v;
  MV.vz = Math.cos(a) * v;
  rotY = heading = a;
  if (flying) MV.vyWas = vy = Math.max(vy, 0);
}
function lowDown() {
  if (!ready || halted() || DRIVE.now) return;
  MV.low = true;
  if (action) act(null);
  if (MV.mode === "zip" || MV.mode === "rail") return hopOff(0);
  if (
    (MV.mode === "air" || MV.mode === "glide") &&
    !riding &&
    RIG.position.y - standAt(RIG.position.x, RIG.position.z, RIG.position.y) > 0.7
  ) {
    setMode("pound");
    MV.vyWas = vy = 0;
    MV.vx *= 0.2;
    MV.vz *= 0.2;
    MV.launched = false;
  }
}
const lowUp = () => {
  MV.low = false;
};
function flyKey() {
  if (!ready || halted() || DRIVE.now || !SKILL.fly || rounds.grounded) return;
  if (riding) {
    if (swimming) return SFX.no();
    toggleRide();
  }
  if (action) act(null);
  if (MV.mode === "fly") {
    MV.landing = !MV.landing;
    return;
  }
  if (ENERGY.now < 0.1) return SFX.no();
  takeOff();
}
function takeOff() {
  const p = RIG.position,
    low = !flying;
  if (MV.mode === "zip" || MV.mode === "rail") hopOff(0);
  setMode("fly");
  MV.landing = MV.tired = MV.launched = false;
  MV.want = 0;
  MV.vyWas = vy = Math.max(vy, low ? 8 : 5);
  SFX.boost();
  FX.ring(p.x, p.y + 0.1, p.z, "#fff3b0");
  FX.puff(p.x, p.y, p.z, { n: 10, size: 0.35, up: 1 });
}
PAD.add({
  id: "dash",
  key: "KeyQ",
  alt: "KeyK",
  skill: "dash",
  icon: ICON.run,
  text: () =>
    !THUMBS || MV.mode === "air" || MV.mode === "glide"
      ? "Dash"
      : MV.mode === "fly"
        ? MV.run
          ? "Boost"
          : "Fast"
        : MV.run && INP.go
          ? "Dash"
          : "Run",
  when: () => !DRIVE.now,
  down: dash,
  tap: () => (THUMBS ? runKey() : dash()),
});
PAD.add({
  id: "low",
  key: "KeyC",
  quiet: true,
  icon: ICON.low,
  text: () => (MV.mode === "fly" ? "Down" : flying ? "Slam" : "Slide"),
  when: () => !DRIVE.now && !swimming && (MV.low || (flying ? !riding && MV.airT > 0.02 : speed > 4)),
  see: () =>
    MV.mode === "fly" ||
    (MV.mode === "air" && !spotNow && !riding && (MV.lowOn = RIG.position.y - MV.under > (MV.lowOn ? 1 : 1.9))),
  down: lowDown,
  up: lowUp,
});
PAD.add({
  id: "fly",
  key: "KeyF",
  icon: ICON.fly,
  text: () => (MV.mode === "fly" ? "Land" : "Fly"),
  when: () => SKILL.fly && !DRIVE.now && !rounds.grounded,
  down: flyKey,
});

// ---------- jumps ----------
const airborne = () => {
  MV.from = [RIG.position.x, RIG.position.z];
  MV.top = RIG.position.y;
};
function tryJump() {
  const p = RIG.position,
    m = MV.mode;
  if (m === "pound") return;
  if (m === "rail" || m === "zip") return hopOff(6.4);
  if (m === "fly") {
    MV.want = 0;
    MV.landing = !SKILL.fly;
    return;
  }
  if (m === "swim") {
    MV.want = 0;
    setMode("air");
    MV.haul = true;
    vy = riding ? 6.6 : 6;
    airborne();
    FX.splash(p.x, WATER, p.z, 0.4);
    SFX.splash();
    return;
  }
  if (m === "ground" || m === "slide" || MV.late > 0) {
    if (MV.cliff > 0) return;
    MV.want = 0;
    const high = MV.slam > 0 ? 1.35 : 1;
    setMode("air");
    vy = (riding ? 7.7 : 7) * high + Math.max(0, MV.climb) * 0.35;
    MV.late = 0;
    MV.dbl = MV.launched = MV.haul = false;
    MV.lift = 0;
    airborne();
    squash = -0.6;
    if (high > 1) MV.flip = 0.5;
    SFX.jump();
    FX.puff(p.x, p.y + 0.05, p.z, { n: 4, size: 0.22, up: 0.3 });
    return;
  }
  if (riding) return;
  if (SKILL.fly && ENERGY.now > 0.1) return takeOff(); // once Emma can fly, Jump twice is all it takes
  if (SKILL.double && !MV.dbl) {
    if (vy < -2 && p.y - standAt(p.x, p.z, p.y) < 0.5) return;
    MV.want = 0;
    MV.dbl = true;
    MV.launched = false;
    if (m === "glide") setMode("air");
    vy = 6.7;
    MV.flip = 0.46;
    squash = -0.5;
    (SFX.double || SFX.jump)();
    FX.ring(p.x, p.y, p.z, "#fffdf4");
    COMBO.add("Flip", 20);
    if (INP.go) {
      const v = Math.max(speed, 5 * INP.push);
      MV.vx = lerp(MV.vx, Math.sin(heading) * v, 0.7);
      MV.vz = lerp(MV.vz, Math.cos(heading) * v, 0.7);
    }
    return;
  }
}
function landed(p, fl) {
  MV.dolphin = 0;
  const hit = -vy,
    far = Math.hypot(p.x - MV.from[0], p.z - MV.from[1]),
    was = MV.mode;
  MV.lift = clamp(p.y - fl, -0.5, 0);
  p.y = fl;
  vy = 0;
  MV.dbl = MV.launched = MV.landing = false;
  MV.flip = 0;
  squash = clamp(hit / 9, 0.25, 1.2);
  setMode("ground");
  MV.climb = 0;
  SFX.land(clamp((hit - 2) / 16, 0.1, 1));
  FX.puff(p.x, p.y + 0.05, p.z, { n: Math.min(12, (2 + hit) | 0), size: 0.25 + hit * 0.012, up: 0.4 });
  if (was === "pound") {
    MV.slam = 0.35;
    MV.vx = MV.vz = 0;
    TOYS.blast(p.x, p.y, p.z, 2.6, 6);
    FX.ring(p.x, p.y + 0.08, p.z, "#ffc93c");
    FX.shake(0.45);
    COMBO.add("Slam", 50);
    return;
  }
  MV.haul = false;
  if (hit > 13) hardLanding(hit);
  if (far > 9 && was === "air") COMBO.add("Long jump", 80);
}

// From more than three metres up: roll it off while running, or go deep into the knees. After six metres a roll costs speed
function hardLanding(hit) {
  const rolls = INP.go && !riding,
    hard = smooth(13, 28, hit);
  if (rolls) MV.roll = 0.42;
  else MV.brace = 0.25 + 0.3 * hard;
  FX.shake(0.12 + 0.25 * hard);
  const keep = rolls ? lerp(1, 0.4, smooth(18, 28, hit)) : 0.5;
  MV.vx *= keep;
  MV.vz *= keep;
  if (hit > 18) MV.sprint = 0;
}

// ---------- rails and zip lines ----------
const LINES = [];
const HANG = 1.42;
function railsUp() {
  // measure and draw what the other files put in RAILS; pieces go in the chunks, so they come and go with the rest
  for (const r of RAILS.slice(LINES.length)) {
    const L = [0],
      P = r.pts;
    for (let i = 1; i < P.length; i++)
      L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    const zip = r.kind === "zip",
      len = L[L.length - 1],
      o = { P, L, len, zip, box: [0, 1, 2].map(k => [Math.min(...P.map(q => q[k])) - 1.5, Math.max(...P.map(q => q[k])) + 2]) };
    LINES.push(o);
    const n = Math.max(1, Math.ceil(len / 5)),
      rad = zip ? 0.028 : 0.05,
      col = zip ? "#3b3f4c" : "#ffc93c";
    for (let i = 0; i < n; i++) {
      const cuts = [
          (len * i) / n,
          ...L.filter(v => v > (len * i) / n + 0.01 && v < (len * (i + 1)) / n - 0.01),
          (len * (i + 1)) / n,
        ].map(s => onLine(o, s)),
        a = cuts[0],
        d = cuts.map(q => [q[0] - a[0], q[1] - a[1] - (zip ? 0 : rad), q[2] - a[2]]),
        draw = k => M => {
          for (let j = 1; j < d.length; j++) M.beam(d[j - 1], d[j], rad * k, col, zip ? {} : { glow: NIGHT });
        };
      W3D.put(a[0], a[2], draw(1), draw(zip ? 1.6 : 1.2), { y: a[1] });
    }
    for (const s of zip
      ? [0, len]
      : Array.from(
          { length: Math.max(2, Math.round(len / 3.2) + 1) },
          (_, i, m = Math.max(2, Math.round(len / 3.2) + 1)) => (len * i) / (m - 1),
        )) {
      const [x, y, z] = onLine(o, s),
        g = Math.max(standAt(x, z, y - 0.3), -2.5),
        h = y - g;
      if (h > 0.15 && h < 4.2) {
        const post = M => {
          M.cyl(zip ? 0.09 : 0.045, zip ? 0.07 : 0.04, h + (zip ? 0.15 : -0.03), 6, zip ? "#8a5f36" : "#fffdf4");
          if (zip) M.blob(0.12, 0.12, 0.12, "#ffc93c", 0, h + 0.15, 0, { rough: 0.03 });
        };
        W3D.put(x, z, post, null, { y: g });
      }
    }
  }
}
function onLine(o, s) {
  s = clamp(s, 0, o.len);
  let i = 1;
  while (i < o.L.length - 1 && o.L[i] < s) i++;
  const a = o.P[i - 1],
    b = o.P[i],
    u = (s - o.L[i - 1]) / (o.L[i] - o.L[i - 1] || 1),
    l = o.L[i] - o.L[i - 1] || 1;
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), (b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
}
function grab(p, walk) {
  // near enough to a line in the air, or running along the start of one: snap on
  for (const o of LINES) {
    const Y = p.y + (o.zip ? HANG : 0),
      B = o.box;
    if (
      p.x < B[0][0] ||
      p.x > B[0][1] ||
      Y < B[1][0] ||
      Y > B[1][1] ||
      p.z < B[2][0] ||
      p.z > B[2][1] ||
      (!o.zip && vy > 2.5) ||
      (walk && o.zip)
    )
      continue;
    let best = walk ? 0.4 : o.zip ? 1.1 : 0.72,
      at = -1;
    for (let i = 1; i < o.P.length; i++) {
      const a = o.P[i - 1],
        b = o.P[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        u = clamp(((p.x - a[0]) * dx + (Y - a[1]) * dy + (p.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1),
        d = Math.hypot(a[0] + dx * u - p.x, (a[1] + dy * u - Y) * 1.1, a[2] + dz * u - p.z);
      if (d < best) {
        best = d;
        at = lerp(o.L[i - 1], o.L[i], u);
      }
    }
    if (at < 0) continue;
    const q = onLine(o, at),
      face = MV.vx * q[3] + MV.vz * q[5];
    if (walk && Math.abs(face) < speed * 0.85) continue;
    const down = o.zip && Math.abs(q[4]) > 0.06 && speed < 7;
    let dir = down ? (q[4] < 0 ? 1 : -1) : (face || Math.sin(rotY) * q[3] + Math.cos(rotY) * q[5]) >= 0 ? 1 : -1;
    if (at < 0.5) dir = 1;
    if (at > o.len - 0.5) dir = -1;
    MV.rail = o;
    MV.s = at;
    MV.v = dir * Math.max(o.zip ? 9 : 7.5, Math.abs(face));
    MV.lift = clamp(Y - q[1], -1, 1);
    MV.dbl = MV.launched = false;
    MV.flip = 0;
    MV.want = 0;
    MV.airT = 0;
    MV.from = [p.x, p.z];
    setMode(o.zip ? "zip" : "rail");
    if (o.zip) SFX.boost();
    else SFX.kick();
    FX.spark(q[0], q[1], q[2], "#ffc93c", 6);
    return true;
  }
  return false;
}
function hopOff(up) {
  const p = RIG.position,
    o = MV.rail,
    d = Math.abs(MV.v);
  if (!o) return;
  const m = Math.round(Math.hypot(p.x - MV.from[0], p.z - MV.from[1]));
  if (m > 3) COMBO.add(o.zip ? "Zip line" : "Grind", 10 * m);
  MV.rail = null;
  MV.off = 0.3;
  MV.want = 0;
  setMode("air");
  airborne();
  MV.vyWas = vy = up + clamp(vy * 0.4, -1, 4);
  MV.vx = Math.sin(rotY) * d;
  MV.vz = Math.cos(rotY) * d;
  if (up > 3) {
    SFX.jump();
    squash = -0.5;
  }
  if (up > 5) {
    MV.flip = 0.46;
    COMBO.add("Flip", 20);
  }
  if (d > 9) {
    MV.sprint = 1;
    FX.kick(4);
  }
} // a jump off a line is a somersault, and its speed is kept
function ride1(h, p) {
  const o = MV.rail,
    dir = Math.sign(MV.v);
  let v = Math.abs(MV.v);
  MV.s += MV.v * h;
  const q = onLine(o, MV.s),
    slope = q[4] * dir;
  v += (-slope * 15 - (v > 10 ? (v - 10) * 0.5 : 0)) * h;
  if (INP.go && v < (o.zip ? 15 : 12.5)) v += (o.zip ? 6 : 4.5) * h;
  v = clamp(v, o.zip ? 8 : 6.5, 21);
  {
    const a = Math.atan2(q[3] * dir, q[5] * dir);
    MV.lean = lerp(MV.lean, clamp((turnTo(rotY, a) / h) * 0.1 + (INP.go ? -INP.x * 0.3 : 0), -0.6, 0.6), ease(5, h));
  }
  MV.v = dir * v;
  p.x = q[0];
  p.y = q[1] - (o.zip ? HANG : 0);
  p.z = q[2];
  vy = slope * v;
  MV.vx = q[3] * MV.v;
  MV.vz = q[5] * MV.v;
  rotY = Math.atan2(MV.vx, MV.vz);
  if (!INP.go) heading = rotY;
  if (MV.s <= 0 || MV.s >= o.len) hopOff(o.zip ? 2.5 : 3.6);
}

// ---------- one small step ----------
const inWind = p => {
  for (const w of WINDS) if (p.y < w.top && !(p.y < w.y - 1) && (p.x - w.x) ** 2 + (p.z - w.z) ** 2 < w.r * w.r) return w;
  return null;
};
function steer(h, rate, wish) {
  const sp = Math.hypot(MV.vx, MV.vz),
    a = Math.atan2(MV.vx, MV.vz),
    d = turnTo(a, wish),
    k = clamp(d, -rate * h, rate * h);
  MV.vx = Math.sin(a + k) * sp;
  MV.vz = Math.cos(a + k) * sp;
  return k / h;
}
const setSpeed = v => {
  const sp = Math.hypot(MV.vx, MV.vz);
  if (sp > 0.01) {
    MV.vx *= v / sp;
    MV.vz *= v / sp;
  } else {
    MV.vx = Math.sin(rotY) * v;
    MV.vz = Math.cos(rotY) * v;
  }
};
// Where Emma wants to go on the ground (a heading) and how fast; filled in anew at every step.
const WISH = { at: 0, top: 0 };
// One function per way of moving. It changes the speed over the ground (MV.vx, MV.vz) and what turns Emma,
// and gives back how hard gravity pulls.
const MOVES = {
  ground: walkStep,
  slide: slideStep,
  swim: swimStep,
  air: airStep,
  glide: glideStep,
  pound: poundStep,
  fly: flyStep,
};
function step1(h, p) {
  const m = MV.mode; // a step may change the mode; the parts below still need the one it began with
  if (m === "rail" || m === "zip") return ride1(h, p);
  const g = MOVES[m](h, p) || 0;
  if (MV.bank && m !== "fly" && m !== "glide") MV.bank *= 1 - ease(8, h);
  if (MV.mantle > 0) pullUp(h, p);
  const sp = moveAlong(h, p, m);
  settleHeight(h, p, m, g, sp);
}
// How much the ground rises over the next metre in the direction of travel
function slopeAhead(p, sp) {
  if (p.y - groundH(p.x, p.z) >= 0.05 || sp <= 0.5) return 0;
  const x = (MV.vx / sp) * 0.5,
    z = (MV.vz / sp) * 0.5;
  return groundH(p.x + x, p.z + z) - groundH(p.x - x, p.z - z);
}
function walkStep(h, p) {
  const go = INP.go,
    sp = Math.hypot(MV.vx, MV.vz),
    slope = slopeAhead(p, sp),
    hill = clamp(1 - slope * 0.55, 0.65, 1.3),
    wade = !riding && p.y < WATER - 0.25 ? 0.6 : 1,
    push = held.size ? 1 : INP.push;
  WISH.at = heading;
  WISH.top = lerp(riding ? 6.2 : WALK, riding ? 12 : RUN, MV.sprint) * Math.max(0.22, push) * hill * wade * (boost > 0 ? 1.5 : 1);
  if (MV.wallT > 0) followWall(h, p);
  if (MV.bump > 0) WISH.top *= 0.25;
  if (MV.brace > 0) {
    WISH.top *= 0.5;
    squash = Math.max(squash, 3.2 * MV.brace);
  }
  if (MV.dashT > 0) {
    MV.dashT -= h;
    if (MV.dashT <= 0) {
      if (slope < -0.16 && !riding) setMode("slide");
      else setSpeed(Math.min(sp, riding ? 13 : 11.5));
    }
  } else if (go) runStep(h, sp, slope);
  else if (sp > 6 && !riding) {
    // the end of a run: heels in the ground for the first metre
    MV.stop = true;
    MV.skid = 0.05;
    setSpeed(sp - 25 * h);
  } else {
    MV.skid = 0;
    setSpeed(Math.max(0, sp * Math.exp(-3.5 * h) - 17 * h));
  }
  if ((MV.low || (MV.slick > 0 && MV.dashT <= 0 && slope < -0.2)) && !riding && sp > 4 && MV.skid <= 0) {
    setMode("slide");
    if (MV.dashT <= 0) setSpeed(Math.min(sp + 1.5, 13));
    MV.dashT = 0;
    SFX.boost();
  }
  if ((go || action) && MV.skid <= 0) rotY += turnTo(rotY, action ? heading : WISH.at) * ease(16, h); // also turns to face the camera for a wave or a selfie
}
// Against a wall: run along it; against a post: round it
function followWall(h, p) {
  MV.wallT -= h;
  const wx = Math.sin(heading),
    wz = Math.cos(heading),
    into = -(wx * MV.wallX + wz * MV.wallZ);
  if (!INP.go || into <= 0) return;
  const tx = wx + MV.wallX * into,
    tz = wz + MV.wallZ * into,
    l = Math.hypot(tx, tz);
  if (MV.nookT > 0 && tx * MV.nookX + tz * MV.nookZ < -0.04) {
    WISH.top = 0;
    setSpeed(0);
    return;
  }
  if (l > 0.16) {
    WISH.at = Math.atan2(tx, tz);
    WISH.top *= lerp(0.5, 1, Math.min(1, l * 1.25));
    return;
  }
  const s = MV.passT > 0 ? MV.pass : sidestep(p, MV.wallX, MV.wallZ, 0.24);
  if (s) {
    MV.pass = s;
    MV.passT = 0.22;
    WISH.at = Math.atan2(MV.wallZ * s, -MV.wallX * s);
    WISH.top *= 0.8;
  } else WISH.top = Math.min(WISH.top, 1.2);
}
// A direction is held: turn the speed instead of losing it, quick on the spot, a wider curve at a run. Straight back skids first
function runStep(h, sp, slope) {
  const wx = Math.sin(heading),
    wz = Math.cos(heading),
    along = MV.vx * wx + MV.vz * wz;
  if (MV.stop) {
    MV.stop = false;
    MV.skid = 0;
  }
  if (MV.skid <= 0 && sp > 5.6 && along < -0.5 * sp && MV.wallT <= 0) MV.skid = 0.4;
  if (MV.skid > 0) {
    MV.skid -= h;
    setSpeed(Math.max(0, sp - 30 * h));
    if (sp < 1.2) {
      MV.skid = 0;
      rotY = heading;
      MV.vx = wx * 3;
      MV.vz = wz * 3;
    }
    return;
  }
  const from = sp > 0.4 ? Math.atan2(MV.vx, MV.vz) : WISH.at,
    d = turnTo(from, WISH.at),
    rate = lerp(26, riding ? 6.5 : 9, clamp(sp / 9, 0, 1)),
    a = from + clamp(d, -rate * h, rate * h),
    most = WISH.top * lerp(1, 0.72, clamp(Math.abs(d) / 1.5, 0, 1)),
    f =
      sp < most
        ? Math.min(most, sp + lerp(34, riding ? 9 : 12, clamp(sp / most, 0, 1)) * h)
        : Math.max(most, sp - (slope < -0.1 ? 1.5 : 9) * h);
  MV.vx = Math.sin(a) * f;
  MV.vz = Math.cos(a) * f;
}
function slideStep(h, p) {
  // sitting down: hills pull, turning is slow
  const e = 0.4,
    gx = (groundH(p.x + e, p.z) - groundH(p.x - e, p.z)) / (2 * e),
    gz = (groundH(p.x, p.z + e) - groundH(p.x, p.z - e)) / (2 * e),
    on = p.y - groundH(p.x, p.z) < 0.1 ? 1 : 0,
    pull = (17 * h * on) / Math.max(1, gx * gx + gz * gz); // on a steep face most of the way goes down, not outwards
  MV.vx -= gx * pull;
  MV.vz -= gz * pull;
  const sp = Math.hypot(MV.vx, MV.vz);
  if (MV.cliff > 0) return void (rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(10, h));
  setSpeed(clamp(sp - 2.4 * h, 0, 17));
  if (INP.go) steer(h, 1.7, heading);
  rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(10, h);
  const down = sp > 0.1 ? ((gx * MV.vx + gz * MV.vz) / sp) * on : 0;
  if (sp < 2 || (!MV.low && down > -0.14)) {
    setMode("ground");
    MV.sprint = 1;
  }
}
function swimStep(h) {
  const go = INP.go,
    sp = Math.hypot(MV.vx, MV.vz),
    top = riding ? lerp(6.4, 8.5, MV.sprint) : lerp(4.4, 6, MV.sprint),
    k = ease(3, h),
    t = go ? top * INP.push : 0;
  MV.vx += (Math.sin(heading) * t - MV.vx) * k;
  MV.vz += (Math.cos(heading) * t - MV.vz) * k;
  if (sp > 0.3) rotY += turnTo(rotY, go ? heading : rotY) * ease(6, h);
}
function airStep(h) {
  const go = INP.go,
    sp = Math.hypot(MV.vx, MV.vz);
  if (MV.dashT > 0) {
    MV.dashT -= h;
    vy = Math.max(vy, 0);
    if (MV.dashT <= 0) setSpeed(Math.min(sp, 11.5));
    return 0;
  }
  const lim = Math.max(sp, lerp(riding ? 6.2 : WALK, riding ? 11 : 8, MV.sprint) * INP.push);
  if (go) {
    MV.vx += Math.sin(heading) * 20 * h;
    MV.vz += Math.cos(heading) * 20 * h;
    if (Math.hypot(MV.vx, MV.vz) > lim) setSpeed(lim);
  } else setSpeed(sp * Math.exp(-0.7 * h));
  let g = MV.launched && vy > 0 ? G_LAUNCH : vy > 0 ? (MV.held || MV.dbl || MV.haul ? G_UP : 46) : G_DOWN;
  if (vy < 1.6 && vy > -1.6 && !MV.launched) g *= 0.72; // a little time to hang at the top
  if (go) rotY += turnTo(rotY, heading) * ease(8, h);
  if (MV.held && SKILL.glide && !riding && vy < -1.2 && MV.airT > 0.22 && MV.flip <= 0) {
    setMode("glide");
    MV.launched = false;
  }
  return g;
}
function glideStep(h, p) {
  if (!MV.held) setMode("air");
  const go = INP.go,
    w = inWind(p),
    turn = go ? steer(h, 2.7, heading) : 0;
  let sp = Math.hypot(MV.vx, MV.vz);
  sp += ((w && !go ? 0.8 : Math.max(6.5, Math.min(sp, 11)) + (go ? 1.2 : 0)) - sp) * ease(w && !go ? 4 : 1.6, h);
  setSpeed(sp);
  if (w && !go) {
    MV.vx += (w.x - p.x) * 2 * h;
    MV.vz += (w.z - p.z) * 2 * h;
  }
  vy += ((w ? w.up : -1.7) - vy) * ease(w ? 2.4 : 5, h);
  rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(8, h);
  MV.bank += (clamp(-turn * 0.22, -0.6, 0.6) - MV.bank) * ease(6, h);
  if (w) refuel(h * 0.5);
}
function poundStep(h) {
  vy = MV.airT < 0.2 ? 0 : Math.min(-14, Math.max(-26, vy - 150 * h));
}
function flyStep(h, p) {
  if (!SKILL.fly) MV.landing = true; // the skill ran out: settle down gently
  const go = INP.go,
    w = inWind(p),
    dive = MV.low,
    up = MV.held && !MV.landing && !MV.tired,
    swoop = dive && MV.sprint > 0.5 && go;
  let sp = Math.hypot(MV.vx, MV.vz),
    want = MV.boostT > 0 ? 22 : go ? lerp(CRUISE, SOAR, MV.sprint) * Math.max(0.3, INP.push) : 0;
  MV.boostT -= h;
  const turn = go && sp > 0.5 ? steer(h, lerp(4.2, 2.3, clamp(sp / 16, 0, 1)), heading) : 0;
  if (swoop) want = 24;
  if (sp < want) sp = Math.min(want, sp + (swoop ? 13 : MV.boostT > 0 ? 40 : 18) * h);
  else sp -= (sp - want) * ease(go ? 0.9 : 3.6, h);
  if (sp < 0.6 && go) {
    MV.vx = Math.sin(heading) * 0.6;
    MV.vz = Math.cos(heading) * 0.6;
    sp = 0.7;
  }
  let rise = flyRise(p, sp, up, dive, swoop, w);
  if (up && sp > 13) sp -= 7 * h;
  const ceiling = p.x > 700 ? Math.max(groundH(p.x, p.z) + 85, p.x > 8000 ? FLYTOP : 0) : 36;
  if (p.y > ceiling - 3) rise = Math.min(rise, (ceiling - p.y) * 1.5);
  vy += (rise - vy) * ease(dive || up ? 3.2 : MV.landing ? 7 : 2.2, h);
  setSpeed(sp);
  rotY += turnTo(rotY, sp > 1.5 ? Math.atan2(MV.vx, MV.vz) : heading) * ease(8, h);
  MV.bank += (clamp(-turn * 0.3, -0.85, 0.85) - MV.bank) * ease(5, h);
  if (w) refuel(h * 0.6);
  else ENERGY.now = Math.max(0, ENERGY.now - (dive ? 0.012 : MV.boostT > 0 || MV.sprint > 0.5 ? 0.04 : 0.022) * h);
  if (ENERGY.now <= 0 && !MV.tired) {
    MV.tired = true;
    say2("Out of breath. Land to rest, or fly through coins.");
  }
}
// How fast Emma wants to climb or sink while he flies
function flyRise(p, sp, up, dive, swoop, w) {
  if (up) return 7.5 + Math.max(0, sp - 12) * 1.1;
  if (dive) return swoop ? -13 : -7;
  if (MV.landing) return -Math.min(15, 3.5 + Math.max(0, p.y - standAt(p.x, p.z, p.y)) * 1.5);
  if (MV.tired) return -3;
  if (w) return w.up;
  return !INP.go && MV.airT > 1 && p.y - standAt(p.x, p.z, p.y) < 0.9 ? -1.5 : 0;
}
// Over the edge of a ledge: keep going forward onto it
function pullUp(h, p) {
  MV.mantle -= h;
  if (!INP.go || p.y <= MV.edge - 0.34) return;
  const wx = Math.sin(heading),
    wz = Math.cos(heading);
  if (MV.vx * wx + MV.vz * wz < 3) {
    MV.vx = wx * 3;
    MV.vz = wz * 3;
  }
}

// --- sideways, sliding along walls. Gives back the speed Emma had before anything stopped him
function moveAlong(h, p, m) {
  const sp = Math.hypot(MV.vx, MV.vz),
    q = FEET,
    x1 = p.x + MV.vx * h,
    z1 = p.z + MV.vz * h,
    wide = riding ? 0.32 : 0.24,
    moves = sp > 0.01 || MV.nookT > 0 || (MV.mode === "fly" && vy > 0.5); // straight up too: a wall can lean out
  q.x = x1;
  q.z = z1;
  if (moves) {
    pushOut(q, p.y, wide);
    pushOut(q, p.y, wide);
  }
  const car = p.y - groundH(p.x, p.z) < 1.4 && (p.x > 8000 ? maltaTraffic.shove(q, wide, p.y) : shoveCars(q, wide));
  if (car) hitByCar(p, q.x - x1, q.z - z1, car);
  else if (!moves) return sp;
  stopAtCliff(q, p);
  fence(q);
  const ox = q.x - x1,
    oz = q.z - z1,
    o = Math.hypot(ox, oz);
  if (o > 1e-5) {
    const nx = ox / o,
      nz = oz / o;
    touchWall(p, m, nx, nz, wide);
    if (flying && INP.go && m !== "pound" && MV.mantle <= 0 && vy < 5) climbLedge(p, m, nx, nz, wide);
    if (o > 0.5) MV.bad += h * 4;
  }
  walked += Math.hypot(q.x - p.x, q.z - p.z);
  p.x = q.x;
  p.z = q.z;
  return sp;
}
// A vehicle drives into Emma, who may be standing still: it takes him along, and at more than a walk it knocks him
function hitByCar(p, ox, oz, car) {
  const o = Math.hypot(ox, oz) || 1,
    nx = ox / o,
    nz = oz / o,
    push = (car.v || 0) * (car.dx * nx + car.dz * nz) - (MV.vx * nx + MV.vz * nz);
  if (push < 0.5 || car.v < 0.5) return;
  MV.vx += nx * push;
  MV.vz += nz * push;
  if (push > 3 && MV.bump <= 0) bumped(p, push, nx, nz);
}
// Something with the outward direction nx, nz is in the way: lose the speed into it, step round a post, or bounce off
function touchWall(p, m, nx, nz, wide) {
  const into = MV.vx * nx + MV.vz * nz;
  if (into >= 0) return;
  MV.vx -= nx * into;
  MV.vz -= nz * into;
  if (MV.wallT > 0 && nx * MV.wallX + nz * MV.wallZ < 0.9) {
    MV.nookX = MV.wallX;
    MV.nookZ = MV.wallZ;
    MV.nookT = 0.12;
  }
  MV.wallX = nx;
  MV.wallZ = nz;
  MV.wallT = 0.07;
  if (into >= -4.5 || m === "pound" || m === "swim") return;
  const s = sidestep(p, nx, nz, wide);
  if (s) {
    MV.vx = nz * s * -into * 0.8;
    MV.vz = -nx * s * -into * 0.8;
    MV.pass = s;
    MV.passT = 0.22;
  } else if (into < -6 && MV.bump <= 0) bumped(p, -into, nx, nz);
}
// A ledge at chest height behind the wall Emma jumps at: climb it
function climbLedge(p, m, nx, nz, wide) {
  const q = FEET,
    x = q.x,
    z = q.z,
    ax = p.x - nx * 0.5,
    az = p.z - nz * 0.5,
    reach = MV.haul ? 1.35 : 0.97, // out of the water he pulls himself up with both arms: enough for a quay at any wave
    f = standAt(ax, az, p.y + reach - 0.37);
  if (f <= p.y + 0.3 || f >= p.y + reach || cliffAt(ax, az, f, -1)) return;
  q.x = ax;
  q.z = az;
  pushOut(q, f, wide * 0.5);
  const free = Math.hypot(q.x - ax, q.z - az) < 0.1;
  q.x = x;
  q.z = z;
  if (!free) return;
  MV.mantle = 0.4;
  MV.edge = f;
  if (m === "fly") {
    vy = 5;
    return;
  }
  setMode("air");
  vy = Math.max(vy, Math.sqrt(2 * G_UP * (f - p.y + 0.12)));
  MV.dbl = true;
  MV.launched = !MV.haul;
}

// --- up and down: falling, floating or standing
function settleHeight(h, p, m, g, sp) {
  const sea = seaFloor(),
    floor = standAt(p.x, p.z, p.y),
    wet = floor < sea + (riding ? 0.1 : 0),
    onLines = MV.off <= 0 && LINES.length && !riding;
  if (aloft()) fallStep(h, p, m, g, sp, wet ? sea : floor, wet, onLines);
  else if (sp > 4 && onLines && MV.mode === "ground" && grab(p, true)) return;
  else if (wet) floatStep(h, p, sea);
  else standStep(h, p, sp, floor);
}
function fallStep(h, p, m, g, sp, fl, wet, onLines) {
  MV.airT += h;
  const y0 = p.y;
  p.y += vy * h - (g * h * h) / 2;
  vy = Math.max(-30, vy - g * h);
  if (vy > 0) {
    const c = roofOver(p.x, p.z, y0);
    if (p.y > c - 1.08) {
      p.y = Math.max(y0, c - 1.08);
      vy = 0;
    }
  }
  MV.top = Math.max(MV.top, p.y);
  if (MV.mode === "fly") {
    const skim = (wet ? WATER : fl) + 0.4;
    if (p.y < skim && !MV.low && !MV.landing && !MV.tired && (INP.go || MV.airT < 0.5)) {
      p.y += (skim - p.y) * ease(12, h);
      vy = Math.max(vy, 0);
      if (wet && sp > 8) FX.splash(p.x, WATER, p.z, 0.12);
    }
  }
  if (p.y <= fl && vy <= 0.01) {
    if (wet) splashDown(p);
    else landed(p, fl);
  } else if (onLines && (m === "air" || m === "glide")) grab(p);
}
function floatStep(h, p, sea) {
  if (MV.mode !== "swim") {
    setMode("swim");
    vy = 0;
    FX.splash(p.x, WATER, p.z, 0.4);
    SFX.splash();
  }
  // He rides the drawn waves. Near the beach they fade out for him, so that his feet touch the sand without a step
  const wave = (seaAt(p.x, p.z) - WATER) * smooth(0, 0.5, sea - standAt(p.x, p.z, p.y));
  vy += ((sea + wave - p.y) * 45 - vy * 6) * h;
  p.y += vy * h;
  const d = landDist(p.x, p.z),
    far = riding ? 40 : 9; // too far out: a gentle current brings Emma back
  if (d >= -far + 1) return;
  const gx = landDist(p.x + 1, p.z) - landDist(p.x - 1, p.z),
    gz = landDist(p.x, p.z + 1) - landDist(p.x, p.z - 1),
    l = Math.hypot(gx, gz) || 1,
    pull = clamp((-far + 1 - d) * 3, 0, riding ? 7 : 4);
  p.x += (gx / l) * pull * h;
  p.z += (gz / l) * pull * h;
  if (d < -far - 1 && !riding && !MV.told) {
    MV.told = true;
    say2(SAVE.friend ? "That's far to swim. Your capybara can take you." : "That's far to swim. A capybara could do it.");
  }
}
function standStep(h, p, sp, fl) {
  if (MV.mode === "swim") {
    setMode("ground");
    vy = 0;
  }
  const drop = p.y - fl;
  if (drop > 0.34) {
    setMode("air");
    vy = Math.min(0, MV.climb);
    MV.late = 0.12;
    MV.launched = false;
    airborne();
    return;
  }
  const rate = -drop / h,
    land = landAt(p.x, p.z),
    bare = fl - land.y < 0.03;
  if (bare && sp > 7 && MV.climb > 1.7 && rate < MV.climb - 2.2 && MV.mode !== "swim") {
    // over the crest of a hill at a run
    vy = MV.climb * 0.95 + 1;
    setMode("air");
    MV.launched = true;
    MV.late = 0.1;
    airborne();
    return;
  }
  if (Math.abs(drop) > 0.05 + sp * h * 1.2) MV.lift = clamp(MV.lift + drop, -0.5, 0.5);
  p.y = fl;
  if (bare && isCliff(land, p.x, p.z, fl, -1)) {
    MV.cliff = 0.1;
    if (MV.mode === "ground") {
      setMode("slide");
      if (sp < 0.4) {
        MV.vx = -UPHILL.x * 0.4;
        MV.vz = -UPHILL.z * 0.4;
      } // he loses his hold
    }
  }
  MV.climb = bare ? lerp(MV.climb, clamp(rate, -9, 9), ease(16, h)) : 0;
}
function splashDown(p) {
  const hit = -vy;
  FX.splash(p.x, WATER, p.z, clamp(hit / 14, 0.3, 1));
  SFX.splash();
  MV.vx *= 0.5;
  MV.vz *= 0.5;
  setMode("swim");
  if (MV.dolphin) {
    MV.vx *= 1.6;
    MV.vz *= 1.6;
    MV.dolphin = 0;
  }
  vy = -Math.min(5, hit * 0.4);
  MV.dbl = MV.launched = MV.landing = MV.tired = false;
  MV.dashT = MV.flip = 0;
  p.y = seaFloor();
}
function shoveCars(q, wide) {
  let hit = null;
  for (const c of CARS)
    if (c.x !== undefined && Math.abs(c.x - q.x) < 5 && Math.abs(c.z - q.z) < 5)
      for (const s of c.model === "bus" ? [-1.9, 0, 1.9] : [-0.65, 0.65]) {
        const cx = c.x + Math.sin(c.ry) * s,
          cz = c.z + Math.cos(c.ry) * s,
          d = Math.hypot(q.x - cx, q.z - cz) || 1,
          r = (c.model === "bus" ? 1.2 : 0.85) + wide;
        if (d < r) {
          q.x = cx + ((q.x - cx) / d) * r;
          q.z = cz + ((q.z - cz) / d) * r;
          CARHIT.v = c.now;
          CARHIT.dx = Math.sin(c.ry);
          CARHIT.dz = Math.cos(c.ry);
          hit = CARHIT;
        }
      }
  return hit;
}
const CARHIT = { v: 0, dx: 0, dz: 0 };
const fence = q => {
  const BOUND = journeys.bounds(q.x);
  q.x = clamp(q.x, BOUND.x0 + 6, BOUND.x0 + BOUND.w - 6);
  q.z = clamp(q.z, BOUND.z0 + 4, BOUND.z0 + BOUND.d - 4);
}; // the edge of the map
// round a post or a trunk instead of dying on it: is there room to the left or to the right?
function sidestep(p, nx, nz, wide) {
  const q = FEET,
    x = q.x,
    z = q.z,
    a = MV.vx * nz - MV.vz * nx || INP.x;
  let r = 0;
  for (const s of a < 0 ? [-1, 1] : [1, -1]) {
    const X = p.x + nz * s * 0.62 - nx * 0.55,
      Z = p.z - nx * s * 0.62 - nz * 0.55;
    q.x = X;
    q.z = Z;
    pushOut(q, p.y, wide);
    if (Math.hypot(q.x - X, q.z - Z) < 0.04) {
      r = s;
      break;
    }
  }
  q.x = x;
  q.z = z;
  return r;
}
function madeOf(x, y, z) {
  // what it sounds like to run into the thing at this place
  for (const c of CARS) if (c.x !== undefined && Math.hypot(c.x - x, c.z - z) < (c.model === "bus" ? 3.4 : 1.8)) return "metal";
  let s0 = null,
    best = 0.5;
  solidsNear(x, z, s => {
    const d = Math.hypot(s.x - x, s.z - z) - s.r;
    if (d < best && s.y1 > y + 0.36 && s.y0 < y + 1.05) {
      best = d;
      s0 = s;
    }
  });
  return !s0 || s0.r > 0.6 ? "stone" : [2, 3, 4, 5].some(h => CROWNS.hit(s0.x, y + h, s0.z)) ? "wood" : "metal"; // round and thin: a trunk when there are leaves above, else a post
}
function bumped(p, hard, nx, nz) {
  // a real knock: Emma bounces back a little and has to catch himself
  const k = clamp(hard / 12, 0.4, 1.2);
  MV.bump = 0.34;
  MV.dashT = MV.skid = 0;
  MV.vx += nx * hard * 0.3;
  MV.vz += nz * hard * 0.3;
  squash = Math.max(squash, 0.5);
  SFX.bump(clamp(hard / 14, 0.3, 1), madeOf(p.x - nx * 0.3, p.y, p.z - nz * 0.3));
  BUZZ(hard > 10 ? 30 : 15);
  if (hard > 8) FX.shake(0.12 * k);
  FX.puff(p.x - nx * 0.3, p.y + 0.6, p.z - nz * 0.3, { n: 5, size: 0.2, up: 0.3 });
}
function folks(dt, p) {
  // people step aside for somebody who runs at them, and nobody walks through anybody
  rideAside({ vx: MV.vx, vz: MV.vz, sp: speed, kind: "skate" }, dt);
  for (const w of people.awake) {
    if (!(Math.abs(w.x - p.x) <= 1 && Math.abs(w.z - p.z) <= 1) || Math.abs((w.y ?? p.y) - p.y) > 1 || w.stale)
      continue;
    const dx = p.x - w.x,
      dz = p.z - w.z,
      d = Math.hypot(dx, dz) || 0.01,
      R = riding ? 0.62 : 0.5;
    if (d >= R) continue;
    const nx = dx / d,
      nz = dz / d,
      into = -(MV.vx * nx + MV.vz * nz);
    p.x += nx * (R - d);
    p.z += nz * (R - d);
    if (into > 0) {
      const t = MV.vx * nz - MV.vz * nx < 0 ? -0.6 : 0.6;
      MV.vx += (nx * 0.8 + nz * t) * into;
      MV.vz += (nz * 0.8 - nx * t) * into;
    }
    if (w.pts && !w.person) {
      const f = w.ry || 0;
      w.side = clamp(w.side - (nx * Math.cos(f) - nz * Math.sin(f)) * 0.12, -1.9, 1.9);
      w.go = 0;
    }
    if (into > 5 && !(w.ouch > performance.now())) {
      w.ouch = performance.now() + 900;
      w.wave = 1;
      SFX.bump(0.5, "soft");
      BUZZ(15);
    }
  }
}
const refuel = v => {
  ENERGY.now = Math.min(ENERGY.max, ENERGY.now + v);
  if (ENERGY.now > 0.25) MV.tired = false;
};

// ---------- every frame ----------
function move(dt) {
  gamepad(dt);
  const p = RIG.position,
    began = readInput(dt);
  if (DRIVE.now) return driveOn(dt);
  if (INP.go) {
    const c = Math.cos(facing()),
      s = Math.sin(facing());
    heading = Math.atan2(INP.x * c + INP.y * s, -INP.x * s + INP.y * c);
  }
  joinOutside();
  gatherSpeed(dt);
  const n = Math.max(1, Math.round(dt * 120)),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    if (MV.want > 0) {
      MV.want -= h;
      tryJump();
    }
    for (const k of TIMERS) if (MV[k] > 0) MV[k] -= h;
    step1(h, p);
  }
  catchBreath(dt, p);
  speed = Math.hypot(MV.vx, MV.vz);
  if (speed < 0.02) speed = MV.vx = MV.vz = 0;
  flying = aloft();
  swimming = MV.mode === "swim";
  MV.spWas = speed;
  MV.vyWas = vy;
  if (flying) MV.under = standAt(p.x, p.z, p.y);
  folks(dt, p);
  together.makeRoom(p, dt);
  rescue(dt, p);
  moveMarks(dt, p);
  turnView(dt, began);
  settleBody(dt);
  if (VW < 700 && speed > 4 && here !== MV.seen) {
    MV.seen = here;
    fold(true);
  } // on a narrow screen the place card would cover Emma
  around();
}
// they run down at every step
const TIMERS = ["late", "dashOff", "off", "slam", "nookT", "passT", "bump", "slick", "cliff", "brace"];
// Stick, keys and run button into INP. True in the frame where the player starts to push
function readInput(dt) {
  let x = stick.x || JOY.x,
    y = stick.y || JOY.y;
  if (held.size) {
    x = held.has("right") - held.has("left");
    y = held.has("down") - held.has("up");
  }
  const still = halted() || (race.on && race.t < 0);
  if (still) {
    x = y = 0;
    MV.want = 0;
    if (!quest.freeze) MV.held = false;
  }
  const push = Math.min(1, Math.hypot(x, y)),
    go = push > 0.12,
    began = go && !INP.go;
  if (began && held.size) {
    const now = performance.now();
    if (now - MV.tap < 300) runOn();
    MV.tap = now;
  } // a direction key twice: run
  Object.assign(INP, { x, y, push, go, run: !!MV.run || JOY.run || (held.size > 0 && shift) });
  if (go || still || !["ground", "slide", "swim", "fly"].includes(MV.mode)) {
    if (go) MV.idle = 0;
  } else if ((MV.idle += dt) > (MV.ran ? 0.4 : 5)) MV.run = 0;
  if (!MV.run) MV.ran = false;
  else if (go) MV.ran = true; // stopping ends a run; asked for while standing, it waits for the first step
  if (go && action) act(null);
  return began;
}
// On a vehicle: that moves Emma, and his own state waits for him to get off
function driveOn(dt) {
  DRIVE.now.move(dt, INP);
  Object.assign(MV, {
    mode: "ground",
    vx: Math.sin(rotY) * speed,
    vz: Math.cos(rotY) * speed,
    rail: null,
    climb: 0,
    bank: 0,
    lift: 0,
    dashT: 0,
    skid: 0,
    flip: 0,
    roll: 0,
    want: 0,
    low: false,
    spWas: NaN,
  });
  refuel(dt * 0.75);
  around();
}
// Another file moved or launched Emma: go along with it
function joinOutside() {
  if (speed !== MV.spWas) {
    MV.vx = Math.sin(rotY) * speed;
    MV.vz = Math.cos(rotY) * speed;
    if (!speed) MV.sprint = MV.dashT = 0;
  }
  if (flying !== aloft() || (flying && vy !== MV.vyWas)) {
    MV.rail = null;
    if (flying) {
      setMode("air");
      MV.launched = vy > 0;
      MV.dbl = false;
      airborne();
    } else {
      setMode("ground");
      vy = 0;
    }
  }
  if (riding && !["ground", "air", "swim"].includes(MV.mode)) {
    MV.rail = null;
    setMode(aloft() ? "air" : "ground");
  }
}
// A run builds up and dies down; heavy things push back, and the first touch jolts
function gatherSpeed(dt) {
  if (INP.go && INP.run) MV.sprint = Math.min(1, MV.sprint + dt * 4.5);
  else if (MV.dashT <= 0 && (!flying || MV.mode === "fly")) MV.sprint = Math.max(0, MV.sprint - dt * (INP.go ? 2.2 : 5));
  if (TOYS.load > 0 && MV.dashT <= 0 && !flying) {
    const w = Math.min(5, TOYS.load),
      hit = w > MV.load + 0.8 && speed > 5,
      k = Math.exp(-2.6 * w * dt) * (hit ? 0.82 : 1);
    MV.vx *= k;
    MV.vz *= k;
    if (hit) {
      squash = Math.max(squash, 0.4);
      BUZZ(15);
    }
    MV.load = w;
  } else MV.load = Math.max(0, MV.load - dt * 6);
  TOYS.load = 0;
}
// Breath comes back on the ground, and over coins
function catchBreath(dt, p) {
  if (MV.wait > 0) MV.wait -= dt;
  else if (!flying) refuel(dt * 0.75);
  if (!flying) return;
  for (const c of COINS)
    if (Math.abs(c[0] - p.x) < 1.3 && Math.abs(c[2] - p.z) < 1.3 && Math.abs(c[1] - p.y - 0.6) < 1.5) {
      refuel(dt * 1.6);
      break;
    }
}
// What Emma's moving does around him: toys he shoves, sparks, trails, dust and the sounds of it
function moveMarks(dt, p) {
  if (MV.dashT > 0) TOYS.push(p.x, p.y + 0.5, p.z, 0.6, MV.vx * 1.3, MV.vz * 1.3, 2.5);
  else TOYS.push(p.x, p.y + 0.5, p.z, riding || MV.mode === "slide" || MV.mode === "fly" ? 0.5 : 0.36, MV.vx, MV.vz, vy);
  if (MV.rail) SFX.grind(clamp(speed / 18, 0, 1));
  if (!flying && MV.skid > 0) SFX.skid(clamp(speed / 12, 0.2, 1));
  if (MV.dashT > 0 || (MV.mode === "fly" && speed > 14)) FX.trail(p.x, p.y + 0.6, p.z, "#fff3b0");
  if (MV.mode === "rail") {
    FX.spark(p.x, p.y, p.z, "#ffc93c", 1);
    FX.trail(p.x, p.y + 0.1, p.z, "#ffc93c");
  }
  if ((MV.skid > 0 || MV.mode === "slide") && (MV.dust += dt) > 0.06) {
    MV.dust = 0;
    FX.puff(p.x + Math.sin(rotY) * 0.2, p.y + 0.05, p.z + Math.cos(rotY) * 0.2, { n: 2, size: 0.25, up: 0.5 });
  }
}
// The camera comes round behind Emma while he goes forward, slowly, so a thumb held still keeps its direction. When the
// thumb eases back to straight ahead as the view turns, it comes faster. Held sideways or back it hardly turns at all
function turnView(dt, began) {
  const { x, y, push, go } = INP,
    thumb = Math.atan2(x, -y),
    inAir = MV.mode === "fly" || MV.mode === "glide",
    free = !fingers.size && performance.now() - view.touched > 1000,
    front = go ? clamp(-y / push, 0, 1) ** 2 : 0,
    follows = go && !began && Math.abs(view.turn) > 0.02 ? clamp(turnTo(view.thumb, thumb) / dt / view.turn, 0, 1) : 0;
  view.with += (follows - view.with) * ease(5, dt);
  view.thumb = thumb;
  let to = 0;
  if (MV.rail) to = turnTo(view.az, rotY + Math.PI) * 1.6;
  else if (go && y < push * 0.5 && MV.skid <= 0) {
    const d = turnTo(view.az, (flying ? rotY : heading) + Math.PI),
      most = (inAir ? 0.5 + 1.2 * front : 0.08 + 0.4 * front) + view.with * 1.3;
    to = clamp(d * 1.8, -most, most);
  }
  view.turn = free ? view.turn + (to - view.turn) * ease(5, dt) : 0;
  view.az += view.turn * dt;
}
// The numbers the poses are made from: the phase of the steps, how much he is in the air, and what is left of a landing
function settleBody(dt) {
  const v = flying ? speed * 0.5 : speed;
  walkW = clamp(v / 1.2, 0, 1);
  phase += dt * stepRate(v) * (riding ? 0.6 : 1);
  air += ((flying ? 1 : 0) - air) * ease(14, dt);
  squash *= 1 - ease(9, dt);
  MV.lift *= 1 - ease(17, dt);
  MV.flip = Math.max(0, MV.flip - dt);
  MV.roll = Math.max(0, MV.roll - dt);
}
// the capybara runs beside Emma and a step further from the camera, so it never stands in the picture's way. Where there is no room it follows in Emma's footsteps
const flank = { x: 0, z: 0, side: -1, k: 0 };
ON.step.push(dt => {
  const p = RIG.position,
    m = pal.mesh,
    f = facing(),
    c = Math.cos(f),
    s = Math.sin(f),
    cross = speed > 1 ? (MV.vx * c - MV.vz * s) / speed : 0;
  if (Math.abs(cross) > 0.5) flank.side = -Math.sign(cross);
  const X = c * flank.side * 1.3 - s * 0.45 - MV.vx * 0.05,
    Z = -s * flank.side * 1.3 - c * 0.45 - MV.vz * 0.05,
    e = ease(speed > 1 ? 4 : 1.6, dt);
  flank.x += (X - flank.x) * e;
  flank.z += (Z - flank.z) * e;
  const q = { x: p.x + flank.x, z: p.z + flank.z },
    x0 = q.x,
    z0 = q.z,
    near = Math.hypot(pal.x - p.x, pal.z - p.z) < 4;
  pushOut(q, pal.y, 0.34);
  const fits = near && Math.hypot(q.x - x0, q.z - z0) < 0.6 && Math.abs(floorAt(q.x, q.z, pal.y + 0.3) - pal.y) < 0.5;
  if (!fits) flank.side *= Math.random() < dt * 2 ? -1 : 1;
  flank.k += ((fits && SAVE.friend && !riding && !action && !dance.on ? 1 : 0) - flank.k) * ease(5, dt);
  if (flank.k > 0.01) {
    m.position.x = lerp(m.position.x, q.x, flank.k);
    m.position.z = lerp(m.position.z, q.z, flank.k);
    m.position.y = Math.max(m.position.y, floorAt(m.position.x, m.position.z, pal.y + 0.3));
  }
  if (Math.hypot(m.position.x - cam.position.x, m.position.z - cam.position.z) < 1.5 && !riding) m.visible = false;
});
function rescue(dt, p) {
  // never stuck: back to the last good spot when inside something, under the ground or hanging in the air
  if (!Number.isFinite(p.x + p.y + p.z + vy)) {
    p.set(...(MV.safe || [PLACES[0].at[0], 2, PLACES[0].at[1]]));
    calmDown();
    vy = 0;
    speed = 0;
    return;
  }
  FEET.x = p.x;
  FEET.z = p.z;
  pushOut(FEET, p.y, 0.2);
  const inside = Math.hypot(FEET.x - p.x, FEET.z - p.z) > 0.06,
    under = p.y < groundH(p.x, p.z) - 0.6,
    hung = MV.mode === "air" && Math.abs(p.y - MV.was[1]) < 0.001 && Math.hypot(p.x - MV.was[0], p.z - MV.was[2]) < 0.001;
  MV.was[0] = p.x;
  MV.was[1] = p.y;
  MV.was[2] = p.z;
  MV.bad = inside || under || hung ? MV.bad + dt : Math.max(0, MV.bad - dt * 2);
  if (!flying && !swimming && !inside && !under && (MV.safeT -= dt) < 0) {
    MV.safeT = 0.6;
    MV.safe = MV.next || [p.x, p.y, p.z];
    MV.next = [p.x, p.y, p.z];
  }
  if (MV.bad > 0.7 && MV.safe) {
    const s = MV.safe;
    FX.puff(p.x, p.y + 0.5, p.z, { n: 10, color: "#fffdf4", size: 0.4, up: 1 });
    calmDown();
    MV.safe = s;
    MV.next = s;
    p.set(...s);
    vy = 0;
    speed = MV.spWas = 0;
    flying = false;
  }
}
function around() {
  // what is close: the room Emma is in and the nearest thing to do
  const p = RIG.position;
  room = null;
  for (const r of ROOMS) {
    const dx = p.x - r.x,
      dz = p.z - r.z;
    if (p.y < r.top - 0.4 && Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) room = r;
  }
  const g = QUESTS.now(),
    aim = g && QUESTS.aim(g);
  let hot = null,
    near = 9;
  if (!flying && !race.on)
    for (const h of HOT) {
      const d = Math.hypot(p.x - h.x, p.z - h.z) / h.r - (h.run ? 0.6 : 0);
      if (d >= (h.run ? 0.4 : 1) || (speed >= 7 && h !== spotNow) || (h.when && !h.when())) continue;
      const rank = d - (aim && Math.abs(aim[0] - h.x) + Math.abs(aim[1] - h.z) < 0.6 ? 2 : 0);
      if (rank < near) {
        hot = h;
        near = rank;
      }
    } // in a crowd, the one the guide names
  if (p.x > 8000 && !flying && !race.on && speed < 4 && !hot?.first) hot = maltaPeople.actionFor(people.local) || hot;
  if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.05 && Math.abs(ball.y - p.y) < 0.8) hot = KICK;
  for (const b of PAD.all)
    if (
      b.act &&
      (!hot || (b.act > 1 && !(hot.run && speed < 3.5))) &&
      (speed < 3.5 || b.act > 1 || b.spot === spotNow) &&
      b.when()
    )
      hot = b.spot || (b.spot = { label: b.text, run: b.down }); // pick up, throw: what is in the hands comes first, but standing next to a person you talk
  if (hot !== spotNow && (hot || spotNow === KICK || (MV.lost += 1) > 12)) {
    spotNow = hot;
    label();
  }
  if (hot) MV.lost = 0; // it stays a moment, so the button doesn't blink
}
const ACTS = [WAVE, DANCE, LAUGH, HEART, COME, CHEER];
