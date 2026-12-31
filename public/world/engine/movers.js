// Animals, the ball and the other things that move on their own.
"use strict";

// ---------- traffic, animals, the ball (the train is in island/town.js) ----------
const solidGeo = {},
  once = (k, fn) =>
    solidGeo[k] ||
    (solidGeo[k] = (() => {
      const b = new Builder();
      fn(b);
      return b.geometry();
    })()),
  movers = [];
// a gull beats its wings a few times and then glides. The wings lie along the model's z and turn at the shoulder
const MAT_GULL = worldMaterial(function gull(s) {
  s.vertexShader = s.vertexShader.replace(
    "#include <begin_vertex>",
    `#include <begin_vertex>
    float wing = max(0., abs(position.z) - .045), own = modelMatrix[3].y * 2.;
    float beat = sin(uTime * 13. + own) * .75 * smoothstep(-.1, .4, sin(uTime * .9 + own));
    transformed.y += wing * sin(beat);
    transformed.z -= sign(position.z) * wing * (1. - cos(beat));`,
  );
});
const mover = (geo, x, z, r, tick) => movers.push({ geo, x, z, r, tick, mesh: null }); // exists only while Emma is near
function castThings() {
  for (const c of CARS) {
    c.len = route(c.pts);
    c.d = c.from * c.len[c.len.length - 1];
    c.now = c.v;
    mover(
      () => once(c.model, b => b.model(model(c.model), 0, 0, 0)),
      0,
      0,
      95,
      (m, dt) => {
        let v = c.v;
        const [x, z] = along(c, c.d),
          [fx, fz] = along(c, c.d + 3.2),
          [gx, gz] = along(c, c.d + 1.6),
          long = c.model === "bus" ? 5.2 : 2.6,
          p = RIG.position;
        if (Math.min(Math.hypot(p.x - fx, p.z - fz), Math.hypot(p.x - gx, p.z - gz)) < 1.7) v = 0;
        for (const o of CARS)
          if (o !== c && o.pts === c.pts) {
            const T = c.len[c.len.length - 1],
              gap = (((o.d - c.d) % T) + T) % T;
            if (gap < long + 2.4) v = Math.min(v, gap < long + 1 ? 0 : o.now);
          }
        for (const w of WALKERS) if (w.x !== undefined && Math.hypot(w.x - gx, w.z - gz) < 1.3) v = 0;
        c.now += (v - c.now) * ease(v < c.now ? 7 : 1.6, dt);
        c.d += c.now * dt;
        const [bx, bz] = along(c, c.d - long * 0.3),
          [ax, az] = along(c, c.d + long * 0.3);
        c.x = x;
        c.z = z;
        c.ry = Math.atan2(ax - bx, az - bz);
        m.position.set(x, 1.03, z);
        m.rotation.y = c.ry - Math.PI / 2;
      },
    );
  }
  for (const d of DUCKS)
    mover(
      () => once("duck", b => b.model(model("duck"), 0, 0, 0)),
      d.x,
      d.z,
      45,
      (m, dt, t) => {
        const a = d.p + t * d.w;
        m.position.set(d.x + Math.cos(a) * d.r, d.y + Math.sin(t * 2 + d.p) * 0.012, d.z + Math.sin(a) * d.r);
        m.rotation.y = -a + (d.w > 0 ? 0 : Math.PI);
      },
    );
  for (const [x, z, ry, s] of CAPYS)
    mover(
      () => once("capy", b => drawCapy(b)),
      x,
      z,
      45,
      (m, dt, t) => {
        m.visible =
          !(SAVE.friend && x === CAPYS[0][0]) &&
          !(action && action.props && action.props.includes("capy") && Math.hypot(x - RIG.position.x, z - RIG.position.z) < 2.4);
        m.position.set(x, groundH(x, z), z);
        m.rotation.y = ry + Math.sin(t * 0.3 + x) * 0.12;
        m.scale.set(s, s * (1 + 0.025 * Math.sin(t * 2.2 + x)), s);
      },
    );
  // gulls: wide circles at the speed a gull needs to stay up, leaning into the turn
  const GULL = { r: 18, w: 0.5 },
    lean = Math.atan((GULL.r * GULL.w * GULL.w) / 9.81);
  for (let i = 0; i < 6; i++) {
    const cx = [-58, -36, 20, 70, 76, -100][i],
      cz = [66, 74, 74, -56, -44, 60][i];
    mover(
      () => once("gull", b => b.model(model("seagull_flying"), 0, 0, 0)),
      cx,
      cz,
      80,
      (m, dt, t) => {
        const a = t * GULL.w + i * 1.7;
        m.material = MAT_GULL;
        m.scale.setScalar(1.5);
        m.position.set(cx + Math.cos(a) * GULL.r, 8 + (i % 3) * 1.6 + Math.sin(t * 0.8 + i) * 0.5, cz + Math.sin(a) * GULL.r);
        m.rotation.set(lean + Math.sin(t * 1.1 + i) * 0.06, -a - Math.PI / 2, 0, "YXZ"); // its beak points along the model's x
      },
    );
  }
  mover(
    () => once("ball", islandFootball),
    -112,
    -8,
    60,
    (m, dt) => {
      const x = ball.x,
        z = ball.z;
      roll(dt);
      m.position.set(ball.x, ball.y + BALL, ball.z);
      turnBall(m, ball.x - x, ball.z - z);
    },
  );
}
const BALL = 0.16, // its radius
  SPIN = { axis: new THREE.Vector3(), turn: new THREE.Quaternion() },
  ball = { x: -112, z: -8, y: 1.6, vx: 0, vz: 0, vy: 0 };
// The ball rolls over the ground without slipping: it turns around the axis across its way
function turnBall(m, dx, dz) {
  const d = Math.hypot(dx, dz);
  if (d < 1e-5 || d > 3) return; // more than 3 m in a frame: somebody put it elsewhere
  SPIN.axis.set(dz / d, 0, -dx / d);
  m.quaternion.premultiply(SPIN.turn.setFromAxisAngle(SPIN.axis, d / BALL));
}
// One flock of gulls circles over the water of Malta where it is most open before Emma, and flies after him when he goes.
// The birds are placed around the flock, because forty kilometres from the origin their own positions would tremble.
const GULLS = { mesh: null, n: LOW ? 5 : 8, rest: 0, x: 0, z: 0 };
function gullsMoveOn(p) {
  const { mesh } = GULLS,
    { rays } = FETCH,
    angle = (rays.indexOf(Math.max(...rays)) / rays.length) * TAU,
    east = Math.cos(angle),
    south = Math.sin(angle),
    far = [45, 80].find(r => landDist(p.x + east * r, p.z + south * r) < -12);
  if (!far) return (mesh.visible = false);
  GULLS.x = p.x + east * far;
  GULLS.z = p.z + south * far;
  if (mesh.visible && Math.hypot(mesh.position.x - p.x, mesh.position.z - p.z) < 300) return;
  mesh.position.set(GULLS.x + east * 160, 0, GULLS.z + south * 160); // they come in from the open sea
  mesh.visible = true;
}
ON.setup.push(() => {
  GULLS.mesh = twCrowd(GULLS.n, b => b.model(model("seagull_flying"), 0, 0, 0));
  GULLS.mesh.visible = false;
});
ON.step.push((dt, t) => {
  const { mesh } = GULLS,
    p = RIG.position;
  if (p.x < 8000) return (mesh.visible = false);
  GULLS.rest -= dt;
  if (GULLS.rest < 0) {
    GULLS.rest = 2;
    if (!mesh.visible || Math.hypot(GULLS.x - p.x, GULLS.z - p.z) > 130) gullsMoveOn(p);
  }
  if (!mesh.visible) return;
  const dx = GULLS.x - mesh.position.x,
    dz = GULLS.z - mesh.position.z,
    glide = Math.min(1, (7 * dt) / (Math.hypot(dx, dz) || 1));
  mesh.position.x += dx * glide;
  mesh.position.z += dz * glide;
  mesh.count = 0;
  for (let i = 0; i < GULLS.n; i++) {
    const r = 13 + ((i * 5) % 9),
      a = (t * 9) / r + i * 2.4,
      // a few beats of the wings, then a glide
      beats = clamp(Math.sin(t * 0.55 + i * 1.9) * 3 - 1, 0, 1) * 0.55 * Math.sin(t * 13 + i);
    twSet(
      mesh,
      Math.cos(a) * r + 9 * Math.sin(i * 2),
      9 + ((i * 3) % 7) + 1.4 * Math.sin(t * 0.4 + i),
      Math.sin(a) * r + 9 * Math.cos(i * 3),
      -a,
      2,
      2 * (1 + beats),
      0,
      0.42,
    );
  }
  mesh.instanceMatrix.needsUpdate = true;
});
function roll(dt) {
  dribble(RIG.position);
  // short steps, so that it flies and rolls equally far on a slow phone and on a fast screen
  const n = Math.ceil(dt * 120);
  for (let i = 0; i < n; i++) {
    rollStep(dt / n);
    if (Math.abs(ball.z + 8) < 2.1 && Math.abs(ball.x + 112) > 10.1 && Math.abs(ball.x + 112) < 11.5) {
      scored();
      return home();
    }
  }
  if (Math.hypot(ball.x + 112, ball.z + 8) > 26) home();
}
// Emma runs into it
function dribble(p) {
  const dx = ball.x - p.x,
    dz = ball.z - p.z,
    d = Math.hypot(dx, dz) || 1;
  if (d >= 0.46 || Math.abs(ball.y - p.y) >= 0.8) return;
  const k = Math.max(1, speed * 1.45);
  if (speed > 1) SFX.kick();
  ball.vx = (dx / d) * k;
  ball.vz = (dz / d) * k;
  ball.vy = speed > 2.4 ? 2.4 : 0.7;
  ball.x = p.x + (dx / d) * 0.47;
  ball.z = p.z + (dz / d) * 0.47;
}
function rollStep(h) {
  ball.x += ball.vx * h;
  ball.z += ball.vz * h;
  ball.vy -= 9.81 * h;
  ball.y += ball.vy * h;
  const g = floorAt(ball.x, ball.z, ball.y);
  if (ball.y <= g) rollOn(g, h);
  const q = SPIN.axis.set(ball.x, 0, ball.z);
  pushOut(q, ball.y, BALL);
  const nx = q.x - ball.x,
    nz = q.z - ball.z,
    l = Math.hypot(nx, nz);
  if (l < 1e-4) return;
  // off a wall it leaves at the angle at which it came, with 60 % of the speed towards the wall
  const into = (ball.vx * nx + ball.vz * nz) / l;
  if (into < 0) {
    ball.vx -= (1.6 * into * nx) / l;
    ball.vz -= (1.6 * into * nz) / l;
  }
  ball.x = q.x;
  ball.z = q.z;
}
// On the floor at height g: it bounces, follows the slope, and the grass slows it down
function rollOn(g, h) {
  const bare = g - groundH(ball.x, ball.z) < 0.02,
    sx = bare ? (groundH(ball.x + 0.1, ball.z) - groundH(ball.x - 0.1, ball.z)) / 0.2 : 0,
    sz = bare ? (groundH(ball.x, ball.z + 0.1) - groundH(ball.x, ball.z - 0.1)) / 0.2 : 0,
    along = sx * ball.vx + sz * ball.vz, // how fast the floor rises under it
    hit = ball.vy - along;
  ball.y = g;
  ball.vy = along + (hit < -1 ? -hit * 0.5 : 0);
  // a hollow ball rolls down a slope with 3/5 of the pull
  const pull = (0.6 * 9.81 * h) / (1 + sx * sx + sz * sz);
  ball.vx -= sx * pull;
  ball.vz -= sz * pull;
  const v = Math.hypot(ball.vx, ball.vz),
    left = Math.max(0, v * (1 - ease(0.7, h)) - 0.4 * h) / (v || 1);
  ball.vx *= left;
  ball.vz *= left;
}
const home = () => Object.assign(ball, { x: -112, z: -8, y: 3, vx: 0, vz: 0, vy: 0 });
function moveThings(dt, t) {
  const p = RIG.position;
  for (const o of movers) {
    const far = o.r === 95 ? rectDist(p.x, p.z, PLACES[1]) > 40 : Math.hypot(o.x - p.x, o.z - p.z) > o.r + 15;
    if (far) {
      if (o.mesh) {
        scene.remove(o.mesh);
        o.mesh = null;
      }
      continue;
    }
    if (!o.mesh) {
      const g = o.geo();
      o.mesh = new THREE.Mesh(g, MAT);
      o.mesh.castShadow = o.mesh.receiveShadow = true;
      scene.add(o.mesh);
    }
    o.tick(o.mesh, dt, t);
  }
  if (!movers.some(o => o.mesh))
    for (const k in solidGeo) {
      solidGeo[k].dispose();
      delete solidGeo[k];
    }
}
const bits = (() => {
  // pollen, petals, sparks: a small box of drifting dots that travels with Emma
  const N = LOW ? 70 : 130,
    r = mulberry32(3),
    P = Float32Array.from({ length: N * 3 }, () => r()),
    g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: U.uTime, at: { value: V3(0, 0, 0) }, tint: { value: new THREE.Color() }, px: { value: 1 } },
      vertexShader: `uniform float uTime, px; uniform vec3 at; varying float vA; void main(){ vec3 b = vec3(22., 7., 22.), q = position * b + vec3(uTime * .35, -uTime * .28, sin(uTime * .3 + position.x * 40.) * .8); q = mod(q - at, b) - b * .5; vA = 1. - smoothstep(7., 11., length(q.xz)); q += at + vec3(0., 2.6, 0.); vec4 p = viewMatrix * vec4(q, 1.); gl_PointSize = min(9. * px, 26. * px / -p.z) * (.6 + .4 * position.y); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 tint; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c * vec2(1., 1.5)); if (d > .5) discard; gl_FragColor = vec4(tint, .8 * vA); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  scene.add(m);
  return m;
})();
const shade = new THREE.Mesh(
  new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: 0x0a0a18,
    map: softDot("rgba(255,255,255,.8)"),
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    fog: false,
  }),
);
scene.add(shade);
// The spots under the other people. Their colour says how strong each one is.
const footShadows = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.72, 0.54).rotateX(-Math.PI / 2),
  shade.material.clone(),
  MAXP,
);
footShadows.material.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.a *= vColor.r;");
};
footShadows.setColorAt(0, new THREE.Color(1, 1, 1)); // the shader needs the colours from the start
footShadows.frustumCulled = false;
footShadows.count = 0;
scene.add(footShadows);
