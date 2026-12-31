// Poses for every way of moving.
"use strict";

// ---------- poses for every way of moving ----------
const W = {},
  MODES = ["slide", "glide", "fly", "pound", "rail", "zip", "swim"],
  armsTo = (P, a, sx, sz, ex, ez = 0, more) => {
    if (a < 0.003) return;
    mixArm(P.arms.L, { sx, sz: -sz, ex, ez, ...more }, a);
    mixArm(P.arms.R, { sx, sz, ex, ez: -ez, ...more }, a);
  },
  legTo = (L, a, hx, kx, hz = 0) => {
    L.hx = lerp(L.hx, hx, a);
    L.kx = lerp(L.kx, kx, a);
    L.hz = lerp(L.hz, hz, a);
  };
// Everything a pose needs to know about whoever takes it. This is Emma, filled in anew for every frame; the other players
// have one each (game/together.js).
const ME = { at: RIG.position, body: EMMA, mv: MV, weights: W, tread: newTread(), pal, heard: true };
function addMove(P, t, dt, who) {
  const { mv: MV, weights: W, speed, vy, flying, walkW, air, free: on } = who,
    w = (k, v, r = 12) => (W[k] = (W[k] || 0) + ((on ? v : 0) - (W[k] || 0)) * ease(r, dt));
  for (const k of MODES) w(k, MV.mode === k ? 1 : 0, k === "pound" ? 22 : 11);
  const { slide, glide, fly, pound, rail, zip, swim } = W,
    L = P.legs.L,
    R = P.legs.R;
  P.pitch = P.roll = 0;
  const free = 1 - Math.max(slide, glide, fly, pound, rail, zip, swim),
    run = w("run", smooth(3, 6, speed) * (flying || MV.skid > 0 ? 0 : 1)) * free,
    fast = w("fast", smooth(7.4, 8.8, speed) * (flying || MV.skid > 0 ? 0 : 1), 7) * free;
  if (on) addStride(P, walkW * (1 - air) * free, run, fast, who);
  const rush = w("rush", MV.dashT > 0 ? 1 : 0, 26);
  if (rush > 0.01) {
    P.pitch += 0.62 * rush;
    armsTo(P, rush, 1.25, 0.5, -0.1);
    legTo(L, rush, -0.7, 0.9);
    legTo(R, rush, 0.7, 0.5);
    P.headX -= 0.4 * rush;
  }
  const skid = w("skid", MV.skid > 0 ? 1 : 0, 20);
  if (skid > 0.01) {
    P.pitch -= 0.38 * skid;
    armsTo(P, skid, -0.5, 1.25, -0.4);
    legTo(L, skid, -0.75, 0.25, -0.1);
    legTo(R, skid, -0.2, 0.75, 0.1);
    P.y -= 0.05 * skid;
  }
  const knock = w("knock", MV.bump > 0 ? 1 : 0, 18);
  if (knock > 0.01) {
    P.pitch -= 0.42 * knock;
    armsTo(P, knock, -0.75, 0.95, -0.55);
    legTo(L, knock, -0.55, 0.3);
    legTo(R, knock, 0.15, 0.6);
    P.headX += 0.25 * knock;
  }
  const up = w("up", MV.mode === "air" ? 1 : 0, 14);
  if (up > 0.01 && MV.mode !== "pound") {
    const f = (W.fallW = lerp(W.fallW || 0, vy < 0 ? 1 : 0, ease(9, dt))),
      a = up * (1 - f),
      b = up * f;
    mixArm(P.arms.L, { sx: -0.3, sz: -0.55, ex: -0.7, ez: 0 }, a);
    mixArm(P.arms.R, { sx: -0.6, sz: 2.55, ex: -0.2, ez: 0 }, a);
    legTo(L, a, 0.25, 0.5);
    legTo(R, a, -1.05, 1.35);
    armsTo(P, b, -0.25, 1.75 + 0.12 * Math.sin(t * 16), -0.35);
    legTo(L, b, -0.55, 0.75);
    legTo(R, b, -0.1, 0.45);
    P.pitch += clamp(speed / 9, 0, 1) * 0.12 * a;
  }
  if (MV.flip > 0 && on) {
    const u = 1 - MV.flip / 0.46,
      k = Math.sin(clamp(u, 0, 1) * Math.PI);
    P.pitch += TAU * smooth(0, 1, u);
    legTo(L, k, -1.5, 1.9);
    legTo(R, k, -1.5, 1.9);
    armsTo(P, k, -1.1, 0.3, -1.2);
  }
  if (MV.roll > 0 && on) {
    const u = 1 - MV.roll / 0.42,
      k = Math.sin(u * Math.PI);
    P.pitch += TAU * smooth(0, 1, u);
    P.y -= 0.3 * k;
    legTo(L, k, -1.7, 2.1);
    legTo(R, k, -1.7, 2.1);
    armsTo(P, k, -1.3, 0.2, -1.3);
    P.headX += 0.5 * k;
  }
  if (slide > 0.01) {
    P.pitch -= 0.55 * slide;
    P.y -= 0.27 * slide;
    legTo(L, slide, -1.2, 0.12, -0.1); // both heels just over the ground
    legTo(R, slide, -1.1, 0.4, 0.12);
    armsTo(P, slide, 0.75, 0.75, -0.25);
    P.headX += 0.35 * slide;
  }
  if (pound > 0.01) {
    const u = clamp(MV.airT / 0.2, 0, 1),
      k = MV.airT < 0.22 ? 1 : 0.55;
    if (MV.mode === "pound") P.pitch += TAU * smooth(0, 1, u);
    legTo(L, pound, -1.35 * k, 1.8 * k);
    legTo(R, pound, -1.35 * k, 1.8 * k);
    armsTo(P, pound, -0.2, 1.2 + 0.9 * (1 - k), -0.9);
  }
  if (glide > 0.01) {
    P.pitch += 0.42 * glide;
    P.roll += MV.bank * glide;
    armsTo(P, glide, -0.35, 2.62, -0.12, 0, { curl: 1.1 });
    legTo(L, glide, 0.3 + 0.06 * Math.sin(t * 3), 0.45);
    legTo(R, glide, 0.12 - 0.06 * Math.sin(t * 3), 0.3);
    P.headX -= 0.3 * glide;
  }
  if (fly > 0.01) {
    // lying on the air, one fist ahead; upright and paddling when hovering
    const f = smooth(3, 10, speed) * fly,
      tilt = clamp(1.28 - vy * 0.05, 0.75, 1.75),
      h = fly * (1 - f / (fly || 1));
    W.lean = lerp(W.lean || 0, f, ease(7, dt));
    const a = W.lean;
    P.pitch += tilt * a + 0.1 * h;
    P.roll += MV.bank * fly;
    armsTo(P, h, -0.15, 0.95 + 0.14 * Math.sin(t * 5), -0.35);
    legTo(L, h, -0.35 + 0.1 * Math.sin(t * 3), 0.8);
    legTo(R, h, 0.05 - 0.1 * Math.sin(t * 3), 0.35);
    P.y += 0.04 * Math.sin(t * 2.6) * h;
    mixArm(P.arms.R, { sx: 0.2, sz: 2.62, ex: -0.05, ez: 0, curl: 1.3 }, a);
    mixArm(P.arms.L, { sx: 0.15, sz: -0.2, ex: -0.1, ez: 0, curl: 1.2 }, a);
    if (MV.low || MV.boostT > 0) mixArm(P.arms.L, { sx: 0.2, sz: -2.62, ex: -0.05 }, a);
    legTo(L, a, 0.1 + 0.05 * Math.sin(t * 7), 0.1);
    legTo(R, a, 0.0 - 0.05 * Math.sin(t * 7), 0.28);
    P.headX -= 0.85 * a;
  }
  if (rail > 0.01) {
    P.y -= 0.1 * rail;
    const s = Math.sin(t * 5) * 0.12;
    P.turn = 1.05 * rail;
    P.roll += (s * 0.5 + MV.lean) * rail;
    mixArm(P.arms.L, { sx: -0.2, sz: -1.45 + s, ex: -0.2, ez: 0 }, rail);
    mixArm(P.arms.R, { sx: -0.2, sz: 1.45 + s, ex: -0.2, ez: 0 }, rail);
    legTo(L, rail, -0.62, 1.05, -0.34);
    legTo(R, rail, -0.62, 1.05, 0.34);
    P.headY -= 0.8 * rail;
  }
  if (zip > 0.01) {
    const s = Math.sin(t * 3.4) * 0.12;
    P.pitch -= (0.22 + s * 0.6) * zip;
    P.roll += MV.lean * zip;
    armsTo(P, zip, 0.05, 2.75, -0.05, 0.25, { curl: 1.3 });
    legTo(L, zip, -0.5 + s, 0.5);
    legTo(R, zip, -0.25 - s, 0.7);
  }
  if (swim > 0.01) {
    // treading water when still; a front crawl on top of it when he goes: one arm over, one arm pulling, and the body rolls with them
    const k = clamp(speed / 2.5, 0, 1),
      s0 = W.stroke || 0,
      s = (W.stroke = s0 + dt * (2.6 + 4.6 * k)),
      o = 0.5 + 0.5 * Math.sin(s);
    if (who.heard && swim > 0.5 && k > 0.25 && Math.floor(s / Math.PI) > Math.floor(s0 / Math.PI)) SFX.swim();
    P.pitch += (0.12 + 1.12 * k) * swim;
    P.y += (0.1 + 0.3 * k) * swim;
    P.roll += 0.34 * Math.sin(s) * k * swim;
    P.headX -= 0.95 * k * swim;
    armsTo(P, swim * (1 - k), -1.35 + 0.5 * o, 0.35 + 1 * o, -0.5 + 0.4 * o);
    for (const [n, i, q] of [["L", -1, s], ["R", 1, s + Math.PI]]) {
      const over = Math.max(0, -Math.sin(q));
      mixArm(
        P.arms[n],
        { sx: -1.5 - 1.5 * Math.cos(q), sz: i * (0.2 + 1 * over), ex: -0.15 - 0.8 * over, ez: 0, curl: 0.1 },
        swim * k,
      );
      legTo(P.legs[n], swim, 0.12 + 0.34 * i * Math.sin(s * 2.4), 0.3);
    }
  }
}
// Tilts the whole body about its middle, and squashes or stretches it a little.
function tiltBody(root, P, squash, lift) {
  const sy = 1 - clamp(squash, -1, 1) * 0.13,
    mid = 0.62 * sy;
  root.rotation.set(P.pitch, P.rotY, P.roll, "YXZ");
  root.scale.set(2 - sy, sy, 2 - sy);
  tmp.set(0, -mid, 0).applyEuler(root.rotation);
  root.position.set(tmp.x, tmp.y + mid + lift, tmp.z);
}
function pose(t, dt) {
  Object.assign(ME, { speed, vy, flying, walkW, air, phase, rotY, riding, acting: !!action });
  ME.free = !riding && !DRIVE.now;
  ME.pushes = INP.go && INP.y < 0.5;
  const P = basePose(t, calm);
  P.turn = 0;
  addMove(P, t, dt, ME);
  for (const A of ACTS) {
    A.a = (A.a || 0) + ((A === action ? 1 : 0) - (A.a || 0)) * ease(7, dt);
    if (A.a > 0.002) A.pose(P, t, A.a);
  }
  P.y -= Math.max(0, squash) * 0.07; // down into the knees
  addRide(P, rideW, ME);
  if (DRIVE.now && MV.tilted) {
    MV.tilted = false;
    EMMA.root.position.set(0, 0, 0);
    EMMA.root.rotation.set(0, rotY, 0);
    EMMA.root.scale.setScalar(1);
  }
  if (DRIVE.now) DRIVE.now.pose(P, t, dt);
  P.rotY = rotY + P.turn;
  applyPose(EMMA, P);
  // a vehicle places Emma itself
  if (!DRIVE.now) {
    MV.tilted = true;
    tiltBody(EMMA.root, P, squash, MV.lift);
    plantFeet(P, dt, ME);
  }
  showFace(P, t, dt);
  tools(t, dt);
  if (PROPS) {
    const used = (action && action.props) || [];
    if (used.length || PROPS.busy) {
      updateProps(PROPS, new Set(used), t);
      PROPS.busy = Object.values(PROPS.all).some(o => o.visible);
      if (PROPS.all.camera.visible) {
        RIG.updateMatrixWorld(true);
        PROPS.all.camera.lookAt(EMMA.rig.F.getWorldPosition(tmp));
      }
    }
  }
}
// the paper glider, the handle on the zip line, and the wind you can see
const GEAR = {};
function tools(t, dt) {
  if (!GEAR.kite) {
    GEAR.kite = new THREE.Mesh(
      geoOf(b => {
        const tri = (p, q, r, c) => {
          const [x, y, z] = rgbOf(c),
            f = b.n;
          b.room(3, 6);
          for (const v of [p, q, r]) b.v(...v, x, y, z);
          b.t(f, f + 1, f + 2);
          b.t(f, f + 2, f + 1);
        };
        for (const s of [-1, 1]) {
          tri([0, 0.3, 0.62], [s * 0.62, 0.12, 0.1], [0, 0.24, -0.1], "#ffc93c");
          tri([s * 0.62, 0.12, 0.1], [s * 1.18, -0.06, -0.5], [0, 0.24, -0.1], "#ff8a5c");
          tri([0, 0.24, -0.1], [s * 1.18, -0.06, -0.5], [0, 0.16, -0.42], "#c93a74");
          b.beam([0, 0.3, 0.62], [s * 1.18, -0.06, -0.5], 0.014, "#fffdf4");
          b.beam([s * 0.31, -0.7, -0.08], [s * 0.5, 0.14, 0.05], 0.012, "#fffdf4");
          b.box(0.06, 0.05, 0.16, "#c93a74", s * 0.31, -0.73, -0.08);
        }
        b.beam([0, 0.3, 0.62], [0, 0.16, -0.42], 0.014, "#fffdf4");
      }),
      MAT,
    );
    GEAR.bar = new THREE.Mesh(
      geoOf(b => {
        for (const s of [-1, 1]) {
          b.beam([0, 0, 0], [s * 0.36, -0.24, 0], 0.016, "#ffc93c");
          b.beam([s * 0.36, -0.24, 0], [s * 0.27, -0.62, -0.04], 0.016, "#ffc93c");
        }
        b.box(0.09, 0.12, 0.2, "#c93a74", 0, -0.04, 0);
      }),
      MAT,
    );
    GEAR.kite.castShadow = true;
    EMMA.root.add(GEAR.kite);
    RIG.add(GEAR.bar);
  }
  const k = W.glide || 0;
  GEAR.kite.visible = k > 0.05;
  if (GEAR.kite.visible) {
    GEAR.kite.position.set(0, 1.47, -0.02);
    GEAR.kite.rotation.set(0.34 + Math.sin(t * 5) * 0.03, 0, MV.bank * 0.5);
    GEAR.kite.scale.setScalar(k);
  }
  GEAR.bar.visible = MV.mode === "zip";
  if (GEAR.bar.visible) {
    GEAR.bar.position.set(0, HANG, 0);
    GEAR.bar.rotation.y = rotY;
  }
  if (!WINDS.length) return;
  if (!GEAR.wind) {
    const g = new THREE.PlaneGeometry(0.07, 1.5);
    GEAR.wind = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      48,
    );
    GEAR.wind.frustumCulled = false;
    scene.add(GEAR.wind);
  }
  const p = RIG.position;
  let n = 0;
  for (const w of WINDS) {
    if (n > 32 || Math.hypot(w.x - p.x, w.z - p.z) > RN + 14) continue;
    const y0 = Math.max(w.y ?? groundH(w.x, w.z), WATER),
      H = w.top - y0;
    for (let i = 0; i < 16; i++) {
      const u = (hash2(i, 5) + ((t * w.up) / H) * (0.7 + 0.5 * hash2(i, 9))) % 1,
        a = i * 2.4 + u * 3.4,
        r = w.r * (0.35 + 0.6 * hash2(i, 3)),
        f = Math.sin(u * Math.PI);
      mtx.compose(
        tmp.set(w.x + Math.cos(a) * r, y0 + u * H, w.z + Math.sin(a) * r),
        quat.setFromAxisAngle(UP, view.az),
        siz.set(f, 0.4 + f, 1),
      );
      GEAR.wind.setMatrixAt(n++, mtx);
    }
  }
  GEAR.wind.count = n;
  GEAR.wind.instanceMatrix.needsUpdate = true;
}
// Emma's shadow lies on whatever is below, roofs too
ON.draw.push(() => {
  const p = RIG.position;
  if ((flying && MV.mode !== "zip") || p.y > groundH(p.x, p.z) + 0.5) {
    const f = standAt(p.x, p.z, p.y);
    shade.position.y = Math.max(f, seaAt(p.x, p.z)) + 0.045;
    shade.scale.setScalar(clamp(1 - (p.y - f) * 0.12, 0.35, 1) * (1 + rideW));
  }
});
