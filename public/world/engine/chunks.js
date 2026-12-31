// Chunks: built in small steps around Emma, dropped behind Emma.
"use strict";

// ---------- chunks: a queue of small build steps, a few milliseconds per frame ----------
const scene = new THREE.Scene(),
  CHUNKS = new Map(),
  JOBS = [],
  M = new Builder();
// Maltese verges: dry straw where it is trodden, olive green in the damp.
function maltaVerge(x, z) {
  const g = smooth(0.3, 0.72, noise(x * 0.045, z * 0.045) * 0.7 + noise(x * 0.31, z * 0.31) * 0.3);
  const own = [lerp(158, 104, g), lerp(146, 116, g), lerp(104, 66, g)],
    seen = malta.landColour(x, z); // the colour of this field from the air
  return seen ? own.map((v, i) => v * (0.25 + (0.75 * seen[i]) / [146, 134, 100][i])) : own;
}
let RN = 34,
  RF = 110; // how far full detail and simple shapes reach; set by the quality level
const STATS = { built: 0, deleted: 0 };
function meshFrom(ox, oz, near) {
  const out = [];
  if (M.ni && !near) out.shape = farShapes.add(ox, oz);
  else if (M.ni) {
    const m = new THREE.Mesh(M.geometry("near"), MAT);
    if (m.geometry.userData.units) m.scale.setScalar(1 / m.geometry.userData.units);
    m.castShadow = m.receiveShadow = m.userData.still = true;
    m.customDepthMaterial = islandDaylight.shadowless;
    out.push(m);
  }
  if (M.signs.length) {
    const g = new THREE.BufferGeometry(),
      n = M.signs.length,
      P = new Float32Array(n * 12),
      T = new Float32Array(n * 8),
      L = new Float32Array(n * 4),
      I = [];
    M.signs.forEach(({ S, q }, k) => {
      q.forEach((v, i) => {
        P.set(v, (k * 4 + i) * 3);
        T.set([i === 1 || i === 2 ? S.u1 : S.u0, i > 1 ? S.v1 : S.v0], (k * 4 + i) * 2);
        L[k * 4 + i] = S.glow;
      });
      const f = k * 4;
      I.push(f, f + 1, f + 2, f, f + 2, f + 3);
    });
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(T, 2));
    g.setAttribute("glow", new THREE.BufferAttribute(L, 1));
    g.setIndex(I);
    g.computeBoundingSphere();
    out.push(new THREE.Mesh(g, MAT_SIGN));
  }
  if (M.halos.length) {
    const m = new THREE.Mesh(haloShape(M.halos), MAT_HALO);
    m.renderOrder = 5;
    out.push(m);
  }
  for (const m of out) {
    m.position.set(ox, 0, oz);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    m.updateMatrixWorld();
    scene.add(m);
  }
  return out;
}
function haloShape(halos) {
  const g = new THREE.BufferGeometry(),
    n = halos.length,
    P = new Float32Array(n * 12),
    O = new Float32Array(n * 12),
    C = new Float32Array(n * 16),
    I = [];
  halos.forEach(([x, y, z, size, c, kk, bill], k) => {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
      const v = k * 4 + i;
      P.set([x, y, z], v * 3);
      O.set([a, bill ? b : -b, bill], v * 3);
      C.set([(c[0] / 255) * kk, (c[1] / 255) * kk, (c[2] / 255) * kk, size / 8], v * 4);
    });
    const f = k * 4;
    I.push(f, f + 1, f + 2, f, f + 2, f + 3);
  });
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("off", new THREE.BufferAttribute(O, 3));
  g.setAttribute("tint", new THREE.BufferAttribute(C, 4));
  g.setIndex(I);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 8;
  return g;
}
function drop(list) {
  if (list?.shape) farShapes.drop(list.shape);
  if (list)
    for (const m of list) {
      scene.remove(m);
      m.geometry.dispose();
      STATS.deleted++;
    }
  return null;
}
// At the largest draw radius, 230 m, plus the 24 m retention margin, about
// 510 chunks can survive a move. 540 is also the most that 16-bit indices reach.
// all the ground is one mesh, so it is one draw call: every square has the same corners and takes a numbered place in it
const GV = (CH / STEP + 1) ** 2,
  GI = (CH / STEP) ** 2 * 6,
  GMAX = 540,
  ground = (() => {
    const g = new THREE.BufferGeometry(),
      I = new Uint16Array(GMAX * GI),
      N = CH / STEP;
    let n = 0;
    for (let s = 0; s < GMAX; s++)
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = s * GV + j * (N + 1) + i;
          for (const v of [a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2]) I[n++] = v;
        }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GMAX * GV * 3), 3));
    for (const k of ["col", "lit"]) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(GMAX * GV * 4), 4, true));
    g.setAttribute("lie", new THREE.BufferAttribute(new Int8Array(GMAX * GV * 4), 4, true));
    for (const k in g.attributes) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.setDrawRange(0, 0);
    return { g, of: [] };
  })();
// Numbers `from` to `to` of a list go to the graphics card before the next picture.
function resend(list, from, to) {
  const r = list.updateRange,
    lo = r.count < 0 ? from : Math.min(r.offset, from),
    hi = r.count < 0 ? to : Math.max(r.offset + r.count, to);
  r.offset = lo;
  r.count = hi - lo;
  list.needsUpdate = true;
}
function groundRange(s) {
  for (const k in ground.g.attributes) {
    const a = ground.g.attributes[k],
      w = GV * a.itemSize;
    resend(a, s * w, (s + 1) * w);
  }
  ground.g.setDrawRange(0, ground.of.length * GI);
}
// The far shapes of all chunks are one mesh as well. Each takes a free stretch of its lists and is a cell of it
// (engine/culling.js), which is switched off while the chunk shows its near shapes.
const farShapes = (() => {
  const g = new THREE.BufferGeometry(),
    mesh = new THREE.Mesh(g, MAT),
    all = [],
    cells = {
      box: new Float32Array(GMAX * 6),
      start: new Uint32Array(GMAX),
      count: new Uint32Array(GMAX),
      bytes: 4,
      loose: true,
    },
    corners = shelf(),
    index = shelf();
  g.cells = cells;
  mesh.frustumCulled = mesh.matrixAutoUpdate = false;
  mesh.receiveShadow = mesh.userData.still = true; // they only cast into the wide shadow map (engine/lights.js)
  mesh.renderOrder = 0.5; // behind everything near, which so hides them before they are painted
  scene.add(mesh);

  // Free stretches [from, length] of a list, in order.
  function shelf() {
    const free = [];
    return {
      take(n) {
        const f = free.find(q => q[1] >= n);
        if (!f) return -1;
        f[0] += n;
        f[1] -= n;
        return f[0] - n;
      },
      give(from, n) {
        let i = free.findIndex(q => q[0] > from);
        if (i < 0) i = free.length;
        free.splice(i, 0, [from, n]);
        for (const k of [i + 1, i]) // joined with its neighbours
          if (free[k - 1] && free[k] && free[k - 1][0] + free[k - 1][1] === free[k][0]) free[k - 1][1] += free.splice(k, 1)[0][1];
      },
    };
  }
  // Longer lists, for the first shapes and whenever one doesn't fit.
  function grow(n, ni) {
    const old = g.index ? g.attributes.col.count : 0,
      oldIndex = g.index ? g.index.count : 0,
      size = old + Math.max(old, n, 1 << 16),
      longer = (a, list) => (a && list.set(a.array), list);
    g.dispose();
    g.setAttribute("position", new THREE.BufferAttribute(longer(g.attributes.position, new Float32Array(size * 3)), 3));
    for (const k of ["col", "lit"])
      g.setAttribute(k, new THREE.BufferAttribute(longer(g.attributes[k], new Uint8Array(size * 4)), 4, true));
    const sizeIndex = oldIndex + Math.max(oldIndex, ni, 1 << 17);
    g.setIndex(new THREE.BufferAttribute(longer(g.index, new Uint32Array(sizeIndex)), 1));
    corners.give(old, size - old);
    index.give(oldIndex, sizeIndex - oldIndex);
  }
  // Writes what the builder M holds, drawn round (ox, oz).
  function add(ox, oz) {
    if (all.length >= GMAX) return null;
    const at = mesh.position,
      n = M.n,
      ni = M.ni;
    if (!all.length) {
      at.set(U.uOrigin.value.x, 0, U.uOrigin.value.y);
      mesh.customDepthMaterial = islandDaylight.shadowless; // from a later file
      mesh.updateMatrix();
      mesh.updateMatrixWorld();
    }
    let from = corners.take(n),
      first = index.take(ni);
    if (from < 0 || first < 0) {
      if (from >= 0) corners.give(from, n);
      if (first >= 0) index.give(first, ni);
      grow(n, ni);
      from = corners.take(n);
      first = index.take(ni);
    }
    const s = { slot: all.length, from, n, first, ni };
    all.push(s);
    write(s, ox - at.x, oz - at.z);
    show(s, true);
    return s;
  }
  function write({ slot, from, n, first, ni }, dx, dz) {
    const { position, col, lit } = g.attributes,
      P = position.array,
      box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = 0, a = from * 3; i < n * 3; i += 3, a += 3) {
      P[a] = M.pos[i] + dx;
      P[a + 1] = M.pos[i + 1];
      P[a + 2] = M.pos[i + 2] + dz;
      for (let k = 0; k < 3; k++) {
        if (P[a + k] < box[k]) box[k] = P[a + k];
        if (P[a + k] > box[k + 3]) box[k + 3] = P[a + k];
      }
    }
    for (let k = 0; k < 6; k++) cells.box[slot * 6 + k] = box[k] + (k < 3 ? -0.6 : 0.6); // room for what the wind moves
    col.array.set(M.col.subarray(0, n * 4), from * 4);
    lit.array.set(M.lit.subarray(0, n * 4), from * 4);
    for (let i = 0; i < ni; i++) g.index.array[first + i] = M.idx[i] + from;
    for (const a of [position, col, lit]) resend(a, from * a.itemSize, (from + n) * a.itemSize);
    resend(g.index, first, first + ni);
    cells.start[slot] = first;
  }
  function show(s, on) {
    cells.count[s.slot] = on ? s.ni : 0;
  }
  // The last cell moves into the gap. The lists stay as they are.
  function drop(s) {
    const last = all.pop();
    corners.give(s.from, s.n);
    index.give(s.first, s.ni);
    if (last !== s) {
      cells.box.copyWithin(s.slot * 6, last.slot * 6, last.slot * 6 + 6);
      for (const k of ["start", "count"]) cells[k][s.slot] = cells[k][last.slot];
      all[(last.slot = s.slot)] = last;
    }
    cells.count[all.length] = 0;
  }
  return { add, drop, show, mesh };
})();
function groundAdd(c) {
  const s = (c.place = ground.of.length),
    A = ground.g.attributes;
  if (s >= GMAX) {
    c.place = -1;
    return;
  }
  ground.of.push(c);
  A.position.array.set(M.pos.subarray(0, GV * 3), s * GV * 3);
  A.lie.array.set(LIE, s * GV * 4);
  A.col.array.set(M.col.subarray(0, GV * 4), s * GV * 4);
  A.lit.array.set(M.lit.subarray(0, GV * 4), s * GV * 4);
  groundRange(s);
}
function groundDrop(c) {
  const s = c.place;
  if (s === undefined || s < 0) return;
  c.place = -1;
  const l = ground.of.pop(),
    n = ground.of.length;
  if (l !== c) {
    for (const k in ground.g.attributes) {
      const a = ground.g.attributes[k],
        w = GV * a.itemSize;
      a.array.copyWithin(s * w, n * w, (n + 1) * w);
    }
    ground.of[s] = l;
    l.place = s;
  }
  groundRange(Math.min(s, n));
} // the last one moves into the gap
// Patterns and the ground mesh count from a point near the player, so that their numbers stay small enough
// for a phone's 32 bits. It moves only on a far arrival: moving it shifts every pattern a little.
function setOrigin(x, z) {
  const at = U.uOrigin.value,
    X = x < 8000 ? 0 : Math.round(x / 1024) * 1024,
    Z = x < 8000 ? 0 : Math.round(z / 1024) * 1024;
  if (x < 8000 ? !at.x : Math.hypot(at.x - x, at.y - z) < 6000) return;
  const P = ground.g.attributes.position.array;
  for (let k = ground.of.length * GV * 3 - 3; k >= 0; k -= 3) {
    P[k] += at.x - X;
    P[k + 2] += at.y - Z;
  }
  for (const m of ground.mesh.children) {
    m.position.x += at.x - X; // the pavements of Malta stay where they are
    m.position.z += at.y - Z;
    m.updateMatrix();
  }
  at.set(X, Z);
  if (ground.of.length) {
    groundRange(0);
    groundRange(ground.of.length - 1);
  }
  ground.mesh.position.set(X, 0, Z);
  ground.mesh.updateMatrix();
  ground.mesh.updateMatrixWorld();
}
const SAND = rgbOf("#e2cf9c"),
  WET = rgbOf("#b89f70");
const LIE = new Int8Array(GV * 4); // slope of the ground at every corner of the square being built
function* buildGround(c) {
  const N = CH / STEP,
    i0 = c.i * N,
    j0 = c.j * N;
  let low = 9,
    top = -9;
  M.reset(U.uOrigin.value.x, U.uOrigin.value.y);
  M.room(GV, 0);
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const h = gridH(i0 + i, j0 + j),
        x = (i0 + i) * STEP,
        z = (j0 + j) * STEP,
        n = noise(x * 0.09, z * 0.09) * 0.5 + 0.5;
      low = Math.min(low, h);
      top = Math.max(top, h);
      const g = x > 8000 ? maltaVerge(x, z) : x > 700 ? vesuvio.color(x, z, h) : grassAt(x, z),
        k = 0.86 + 0.24 * n,
        s = 1 - smooth(0.15, 0.75, h + noise(x * 0.2, z * 0.2) * 0.15),
        w = 1 - smooth(-0.5, 0.1, h);
      let q = [g[0] * k, g[1] * k, g[2] * k];
      q = q.map((v, a) => lerp(lerp(v * 0.84, SAND[a], s), WET[a], w));
      const l = M.n * 4,
        dx = gridH(i0 + i - 1, j0 + j) - gridH(i0 + i + 1, j0 + j),
        dz = gridH(i0 + i, j0 + j - 1) - gridH(i0 + i, j0 + j + 1),
        f = 127 / Math.hypot(dx, 2 * STEP, dz);
      LIE[l] = dx * f;
      LIE[l + 1] = dz * f;
      M.v(x, h, z, ...q);
    }
    if (j % 4 === 0) yield;
  }
  const lamps = (CELLS.get(c.key) || {}).lamps;
  if (lamps && lamps.length) M.shine(lamps, 0, M.n);
  if (top > -3.3) groundAdd(c);
}
function* buildLayer(c, kind) {
  M.reset(c.x, c.z);
  const own = CELLS.get(c.key),
    cmds = (own ? own.cmds : []).concat(c.wild.cmds);
  for (const q of cmds) {
    const f = q[kind];
    if (!f) continue;
    M.at(q.x, q.y, q.z, q.ry);
    const first = M.n;
    M.afloat = q.afloat;
    f(M);
    if (q.hug !== undefined) M.hug(first, q.hug, q.x, q.z);
    M.afloat = "";
    yield;
  }
  if (kind === "near" && c.wild.grass) {
    M.at(c.x, 0, c.z, 0);
    let k = 0;
    for (const [x, y, z, h, a, b] of c.wild.grass) {
      M.tuft(x - c.x, y, z - c.z, h, a, b);
      if (++k % 24 === 0) yield;
    }
  }
  const lamps = own ? own.lamps : [];
  if (lamps.length)
    for (let k = 0; k < M.n; k += 3000) {
      M.shine(lamps, k, Math.min(M.n, k + 3000));
      yield;
    }
  c[kind] = meshFrom(c.x, c.z, kind === "near");
  if (c.dist < WIDE + CH) STATS.built += c[kind].length; // near enough for the wide shadow map (engine/lights.js)
  showLayers(c);
}
function* build(c, kind) {
  // the first job of a chunk also plants what grows wild there
  if (!c.wild) {
    const w = (c.wild = { cmds: [], solids: [], grass: [] }),
      plant = plantWild(c);
    for (;;) {
      target = w;
      const r = plant.next();
      target = null;
      if (r.done) break;
      yield;
    }
  }
  yield* kind === "ground" ? buildGround(c) : buildLayer(c, kind);
}
function showLayers(c) {
  if (c.far?.shape) farShapes.show(c.far.shape, !c.near);
  if (c.far) for (const m of c.far) m.visible = !c.near;
}
const SCAN = { x: 1e9, z: 0, rf: 0, rn: 0 },
  OPENSEA = Object.create(null); // where the chunk list was last checked; squares known to be only water
function rescan(px, pz) {
  const i0 = Math.floor((px - RF - CH) / CH),
    i1 = Math.floor((px + RF + CH) / CH),
    j0 = Math.floor((pz - RF - CH) / CH),
    j1 = Math.floor((pz + RF + CH) / CH);
  for (const [k, c] of CHUNKS) {
    c.dist = Math.hypot(c.x + CH / 2 - px, c.z + CH / 2 - pz);
    if (c.dist > RF + CH * 1.2) {
      groundDrop(c);
      drop(c.far);
      drop(c.near);
      c.dead = true;
      CHUNKS.delete(k);
      delete CHUNKAT[slot(c.i, c.j)];
    } else if (c.near && c.dist > RN + CH * 0.9) {
      c.near = drop(c.near);
      c.wantNear = false;
      showLayers(c);
    }
  }
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const n = slot(i, j),
        x = i * CH,
        z = j * CH,
        d = Math.hypot(x + CH / 2 - px, z + CH / 2 - pz);
      if (d > RF || OPENSEA[n]) continue;
      let c = CHUNKAT[n];
      if (!c) {
        // open sea, unless a boat lies there
        if (landDist(x + CH / 2, z + CH / 2) < -26 && !CELLAT[n]?.cmds.length) {
          if (x < 700) OPENSEA[n] = 1;
          continue;
        }
        const k = i + "," + j;
        c = CHUNKAT[n] = { key: k, i, j, x, z, dist: d, wild: null };
        CHUNKS.set(k, c);
        JOBS.push({ c, kind: "ground" }, { c, kind: "far" });
      }
      if (d < RN && !c.near && !c.wantNear) {
        c.wantNear = true;
        JOBS.push({ c, kind: "near" });
      }
    }
}
function stream(px, pz, budget, hx = 0, hz = 0) {
  // hx, hz: where Emma is heading, so the way ahead loads first
  setOrigin(px, pz);
  if (px > 8000) malta.update(px, pz);
  if (SCAN.rf !== RF || SCAN.rn !== RN || Math.abs(px - SCAN.x) + Math.abs(pz - SCAN.z) > 1.2) {
    SCAN.x = px;
    SCAN.z = pz;
    SCAN.rf = RF;
    SCAN.rn = RN;
    rescan(px, pz);
  }
  if (!JOBS.length && !stream.job) {
    for (const [name, big] of KITS) {
      KITS.delete(name);
      if (big) coarse(name);
      else model(name);
      break;
    }
    return 0;
  } // a quiet frame: unpack one model that is needed somewhere else
  const t0 = performance.now(),
    rank = j =>
      (j.kind === "near" ? 30 : j.kind === "far" ? 12 : 0) +
      Math.hypot(j.c.x + CH / 2 - px - hx * 12, j.c.z + CH / 2 - pz - hz * 12);
  while ((JOBS.length || stream.job) && performance.now() - t0 < budget) {
    let job = stream.job;
    if (!job) {
      let b = 0,
        best = 1e9;
      for (let i = 0; i < JOBS.length; i++) {
        const r = rank(JOBS[i]);
        if (r < best) {
          best = r;
          b = i;
        }
      }
      job = stream.job = JOBS.splice(b, 1)[0];
      const { c, kind } = job;
      if (c.dead || (kind === "near" && c.dist > RN + CH * 0.9)) {
        c.wantNear = false;
        stream.job = null;
        continue;
      }
      job.run = build(c, kind);
    }
    if (job.c.dead) {
      stream.job = null;
      continue;
    }
    let r;
    do r = job.run.next();
    while (!r.done && performance.now() - t0 < budget);
    if (!r.done) break;
    stream.job = null;
    if (job.c.dead) {
      groundDrop(job.c);
      drop(job.c.far);
      drop(job.c.near);
    }
  }
  return JOBS.length + (stream.job ? 1 : 0);
}
stream.job = null;
