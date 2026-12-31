// Procedural island vegetation. Loaded before the first chunks are built.
"use strict";
// Trees share a small library of seeded growth forms. Their woody skeleton and
// dense inner leaves go into the normal shadow-casting chunk. Fine leafy sprays
// around the edges share one cutout draw, with no changes to physics or paths.
const islandPlant = (() => {
  const species = {
    // height, spread radius, trunk radius, foliage colours from shade to sun
    tree_oak: [4.15, 1.69, .24, ["#365838", "#527c3b", "#729645", "#8ba257"]],
    tree_small: [2.97, .93, .15, ["#30583e", "#4b7348", "#659043", "#80a751"]],
    tree_blossom: [4.16, 1.93, .22, ["#9e5362", "#d78290", "#f4aaba", "#ffd3cc"]],
    tree_ipe_yellow: [4.05, 1.95, .22, ["#9d6a29", "#d39625", "#edb82f", "#ffda68"]],
    tree_ipe_pink: [3.94, 1.72, .21, ["#8a4358", "#b75f81", "#dd7897", "#f59caf"]],
    tree_pine: [5.15, 1.28, .18, ["#1d4334", "#2b5942", "#39644c", "#52795a"]],
    palm_a: [4.76, 2.33, .195, ["#315633", "#497537", "#648e40", "#83a64c"]],
    palm_b: [4.05, 1.98, .17, ["#2d5640", "#396c40", "#608549", "#81a256"]],
    bush_a: [.87, .64, .05, ["#304f36", "#44663d", "#688844", "#8b9d57"]],
    bush_flower: [.75, .57, .05, ["#35513c", "#3c7048", "#54854d", "#799854"]],
    fern: [.53, .62, .02, ["#254534", "#356141", "#51854c", "#73a553"]],
  };
  const forms = new Map(), clusters = new WeakMap();
  let scratch;
  function grow(name, variant, far) {
    const M = scratch || (scratch = new Builder());
    M.reset(0, 0);
    const [height, width, base, palette] = species[name];
    const rand = mulberry32((height * 1000 | 0) + 5431 * variant);
    const palm = name.startsWith("palm"), fern = name === "fern", pine = name === "tree_pine";
    const shrub = name.startsWith("bush"), flowering = name.startsWith("tree_ipe") || name === "tree_blossom";
    const H = height * (.97 + rand() * .09), W = width * (.94 + rand() * .13);
    const bark = rgbOf(palm ? "#856243" : flowering ? "#68483a" : "#604735");
    const sprays = [];
    // A ring at each bend makes a continuous taper. Light and dark strips
    // run down the grain and flare out at the roots.
    function limb(points, n, rgb = bark) {
      M.room(points.length * n, (points.length - 1) * n * 6);
      for (let j = 0; j < points.length; j++) {
        const [x, y, z, radius] = points[j], f = M.n;
        for (let i = 0; i < n; i++) {
          const a = TAU * i / n, r = radius * (.93 + .14 * hash2(i, variant));
          const k = (.78 + .37 * hash2(i, 93 + variant)) * (y < .12 ? .75 : 1);
          M.v(x + r * Math.cos(a), y, z + r * Math.sin(a), rgb[0] * k, rgb[1] * k, rgb[2] * k);
          if (j) {
            const a = f + i, b = f + (i + 1) % n;
            M.t(a - n, a, b - n); M.t(b - n, a, b);
          }
        }
      }
    }
    // Small overlapping domes with scalloped edges. The outer twigs break
    // their outline, while the domes still shade the branches underneath.
    function crown(x, y, z, r, h, a, colors, seed) {
      const n = far ? 5 : 9, f = M.n;
      M.room(2 * n + 2, n * 12);
      const vertex = (x, y, z, shade, k) => {
        const c = rgbOf(colors[shade]);
        M.v(x, y, z, c[0] * k, c[1] * k, c[2] * k, 6, 48 + 95 * clamp(y / H, 0, 1));
      };
      vertex(x, y - h * .72, z, 0, .83);
      vertex(x + r * .14, y + h, z, 3, 1);
      for (let j = 0; j < n; j++) {
        const ang = a + TAU * j / n, dx = Math.cos(ang), dz = Math.sin(ang);
        const u = hash2(j + 23, seed), v = hash2(j + 72, seed + variant);
        const reach = r * (.59 + .55 * u);
        vertex(x + dx * reach, y + h * (-.38 + .51 * v), z + dz * reach, v < .25 ? 0 : 1, .9 + u * .16);
        vertex(x + dx * r * (.52 + .38 * v), y + h * (.33 + .42 * u), z + dz * r * (.58 + .33 * v), v < .38 ? 2 : 3, .84 + u * .16);
        const p = f + 2 + j * 2, q = f + 2 + (j + 1) % n * 2;
        M.t(f, p, q); M.t(p, p + 1, q); M.t(q, p + 1, q + 1); M.t(f + 1, q + 1, p + 1);
        if (!far && j % 2 === 0) {
          const color = colors[v < .37 ? 2 : 3];
          sprays.push([x + dx * r * .91, y + h * (v * 1.2 - .4), z + dz * r * .91, ang + u - .5, v, r * (1.34 + .42 * u), color]);
        }
      }
    }
    // Sweep leaflets along a bowed rachis. Young fronds reach upwards and
    // the long lower fronds hang under their own weight.
    function frond(x, y, z, a, length, lift, droop, breadth, row) {
      const dx = Math.cos(a), dz = Math.sin(a), n = far ? 3 : LOW ? 7 : 9;
      const col = rgbOf(palette[1 + row % 3]), sway = fern ? 75 : 158;
      const point = (u, off, fall, k) => {
        const d = u * length, h = u * (lift - droop * u) - fall;
        return M.v(x + d * dx - off * dz, y + h, z + d * dz + off * dx,
          col[0] * k, col[1] * k, col[2] * k, 0, 22 + sway * u);
      };
      M.room((n + 1) * 2 + n * 4, n * 36);
      for (let j = 0; j <= n; j++) {
        const t = j / n, rib = breadth * (.14 - .09 * t), k = .65 + .45 * t;
        const p = point(t, -rib, 0, k), q = point(t, rib, 0, k + .09);
        if (!j) continue;
        M.t(p - 2, q - 2, p); M.t(p, q - 2, q);
        M.t(p, q - 2, p - 2); M.t(q, q - 2, p);
      }
      const f = M.n - 2 * (n + 1);
      for (let j = 0; j < n; j++) {
        const u = (j + .5) / n, w = breadth * Math.sin(Math.PI * u) ** .64;
        for (let s = 0; s < 2; s++) {
          const sign = s ? 1 : -1, k = .86 + .24 * hash2(j, row + s);
          const edge = sign * w * (.84 + .18 * hash2(j + s, row));
          const a = f + j * 2 + s, b = a + 2;
          const d = point(u + .135, edge, w * (.42 + .34 * u), k * .83);
          if (far) { M.t(a, b, d); M.t(d, b, a); continue; }
          const c = point(u + .068, edge * .63, w * .19, k);
          M.t(a, b, c); M.t(c, b, a); M.t(c, b, d); M.t(d, b, c);
        }
      }
    }
    if (palm || fern) {
      const bend = fern ? 0 : .17 + rand() * .26, y = fern ? .025 : H * .79;
      if (palm) {
        const path = [], n = far ? 4 : 10;
        for (let i = 0; i <= n; i++) {
          const t = i / n, r = base * (1.16 - .5 * t + (i ? 0 : .45)), x = bend * t * t, z = .12 * Math.sin(t * Math.PI);
          path.push([x, y * t - (i ? 0 : .12), z, r]);
          if (!far && i && i < n) path.push([x, y * t + .045, z, r * 1.13]);
        }
        limb(path, far ? 5 : 8);
        if (!far) for (let j = 0; j < 4; j++) {
          const a = j * 2.4, x = bend + .19 * Math.cos(a), z = .19 * Math.sin(a), h = y - .16 + .034 * j;
          limb([[x, h - .16, z, .012], [x, h - .035, z, .13], [x, h + .07, z, .11], [x, h + .15, z, .015]], 6, rgbOf(j % 2 ? "#92803b" : "#735333"));
        }
      }
      const count = fern ? 8 : far ? 9 : 12;
      for (let i = 0; i < count; i++) {
        const tier = i / count, a = i * 2.4 + rand() * .25;
        const length = W * (1.05 - .52 * tier ** 3) * (.87 + rand() * .16);
        frond(bend, y, 0, a, length, H * (.32 + .08 * tier) * (fern ? 2.9 : 1), H * (.55 - .41 * tier) * (fern ? 1.75 : 1), W * (fern ? .21 : .17), i);
      }
    } else if (pine) {
      limb([[0, -.1, 0, base * 1.5], [0, .54, 0, base], [.07, H * .56, 0, base * .57], [0, H, .05, .018]], far ? 5 : 9);
      for (let j = 0; j < 7; j++) {
        const size = 1 - j / 8, r = W * size, h = H * (.24 + .117 * j);
        crown(.07, h, 0, r, H * (.17 + size * .07), j * 1.42, palette, j + variant * 7);
      }
    } else {
      const bend = (.07 + rand() * .13) * W, fork = shrub ? .09 : H * .34;
      if (!shrub) {
        limb([[0, -.09, 0, base * 1.72], [.018, .29, 0, base], [-.05, fork * .65, .03, base * .82],
          [0, fork, 0, base * .71], [bend, H * .51, -.08, base * .57], [bend * .42, H * .76, 0, base * .24]], far ? 5 : 10);
        if (!far) for (let i = 0; i < 6; i++) {
          const a = i * 2.4, x = Math.cos(a) * base, z = Math.sin(a) * base;
          limb([[x * 2.6, -.09, z * 2.6, .09], [x * 1.45, .12, z * 1.45, base * .43], [x * .64, .57, z * .64, .046]], 5);
        }
      }
      const count = shrub ? 6 : 10;
      for (let j = 0; j < count; j++) {
        const a = j * 2.4 + rand() * .48, t = j / count, dx = Math.cos(a), dz = Math.sin(a);
        const reach = W * (.57 + rand() * .18) * (1 - t ** 3);
        const x = reach * dx, z = reach * dz, r = W * (.37 + rand() * .19), h = H * (shrub ? .34 : .155);
        const y = H * ((shrub ? .34 : .61) + t * .28 + (rand() - .5) * .12);
        if (!shrub && (!far || j % 2 === 0)) {
          const joint = [x * .57, y * .76, z * .52, base * .27];
          limb([[t * bend, fork + H * t * .18, -.08 * t, base * .45], joint, [x, y, z, .026]], far ? 3 : 5);
          if (!far) limb([joint, [x * .75 - dz * r * .36, y, z * .8 + dx * r * .36, .02]], 4);
        }
        const colors = flowering && j === 1 ? species.tree_oak[3] : palette;
        crown(x, y, z, r, h, a, colors, j + variant * 10);
        if (!far && name === "bush_flower") {
          for (let i = 0; i < 3; i++) M.cyl(.037, .069, .065, 6, i === 1 ? "#ef8a81" : "#ffcbad", x + i * .07, y + .17, z + dx * .14);
        }
      }
    }
    if (shrub && !malta) sitDown(M, sprays);
    const sway = new Uint8Array(M.n);
    for (let k = 0; k < M.n; k++) sway[k] = M.lit[k * 4 + 3];
    return { p: M.pos.slice(0, M.n * 3), col: M.col.slice(0, M.n * 4), i: new Uint16Array(M.idx.subarray(0, M.ni)), sway, sprays };
  }
  // A shrub has no trunk to stand on: its lowest leaves have to touch the ground.
  function sitDown(M, sprays) {
    let low = Infinity;
    for (let k = 0; k < M.n; k++) low = Math.min(low, M.pos[k * 3 + 1]);
    low += .04;
    for (let k = 0; k < M.n; k++) M.pos[k * 3 + 1] -= low;
    for (const spray of sprays) spray[1] -= low;
  }
  // Store the world transforms only for the lifetime of each near chunk.
  function register(c, key, sprays, x, y, z, s, ry, lies) {
    let trees = clusters.get(c);
    if (!trees) clusters.set(c, trees = new Map());
    if (trees.has(key)) return;
    const matrices = new Float32Array(sprays.length * 16), colors = new Float32Array(sprays.length * 3);
    const root = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
    const local = new THREE.Matrix4(), euler = new THREE.Euler(), tint = new THREE.Color();
    sprays.forEach(([u, v, w, a, pitch, size, color], j) => {
      local.makeRotationFromEuler(euler.set(.75 - pitch * 1.75, Math.PI / 2 - a, a * 3.1, "YXZ"));
      local.scale(new THREE.Vector3(size, size, size)).setPosition(u, v, w).premultiply(root).toArray(matrices, j * 16);
      const at = j * 16 + 12;
      if (lies) matrices[at + 1] += groundH(matrices[at], matrices[at + 2]) - groundH(x, z);
      tint.set(color).toArray(colors, j * 3);
    });
    trees.set(key, { matrices, colors, sphere: new THREE.Sphere(new THREE.Vector3(x, y + s * 2, z), s * 3.2) });
  }
  ON.setup.push(() => {
    // One spray of twigs with paired leaves: each has a lit half, a shaded half and a light midrib.
    const canvas = document.createElement("canvas"), rand = mulberry32(214);
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4, r = 90 + rand() * 110;
      ctx.strokeStyle = "#907762"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(256, 256); ctx.lineTo(256 + r * Math.cos(a), 256 + r * Math.sin(a)); ctx.stroke();
    }
    // The leaves fill a disc, denser towards its middle and with gaps at its edge.
    for (let i = 0; i < 270; i++) {
      const a = i * 2.4, r = 208 * (i / 270) ** .56 * (.88 + .18 * rand()), tone = [238, 212, 194, 226][i % 4];
      const l = 27 + rand() * 24, w = l * (.36 + rand() * .22);
      ctx.save(); ctx.translate(256 + r * Math.cos(a), 256 + r * Math.sin(a)); ctx.rotate(a + (rand() - .5) * 2.6);
      for (const side of [1, -1]) {
        const k = tone * (side > 0 ? 1 : .78);
        ctx.fillStyle = `rgb(${k}, ${k}, ${k * .92})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * .37, w * side, l, 0); ctx.fill();
      }
      ctx.strokeStyle = "#f4f4ea"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(l * .85, 0); ctx.stroke(); ctx.restore();
    }
    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = LOW ? 1 : 4;
    map.premultiplyAlpha = true; // otherwise the empty parts count as black and outline every leaf
    const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: .4 });
    const reach = { value: RN };
    mat.onBeforeCompile = shader => {
      shader.uniforms.uTime = U.uTime;
      shader.uniforms.reach = reach;
      shader.uniforms.uHole = uHole;
      shader.vertexShader = "uniform float uTime, reach;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vec3 origin = instanceMatrix[3].xyz;
        // cameraPosition stays at zero in a Lambert material, so the distance comes from the view.
        float away = length((viewMatrix * vec4(origin, 1.)).xyz);
        // Sprays shrink at the end of the view, and at the lens, where a single one would cover Emma.
        float close = away / length(instanceMatrix[0].xyz);
        transformed *= (1. - smoothstep(reach - 11., reach - 3., away)) * smoothstep(.9, 2.2, close);
        transformed.x += sin(uTime * 1.5 + origin.x * .5 + origin.z * .3) * .05;
      `);
      shader.fragmentShader = "uniform vec4 uHole;\n" + shader.fragmentShader
        // The leaves open up in front of Emma together with the crown they grow on.
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + HOLE("vViewPosition.z"))
        .replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\n diffuseColor.rgb /= diffuseColor.a;")
        // Half of the light comes from the crown as a whole, so that single sprays do not flicker between light and dark.
        .replace("#include <normal_fragment_maps>", "normal = normalize(mix(normal, viewMatrix[1].xyz, .5));");
    };
    const capacity = LOW ? 3200 : 6800;
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), mat, capacity);
    mesh.name = "Leaf sprays"; mesh.count = 0; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.setColorAt(0, new THREE.Color());
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    const frustum = new THREE.Frustum(), proj = new THREE.Matrix4();
    ON.draw.push(() => {
      reach.value = RN;
      frustum.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      let count = 0;
      for (const c of ground.of) {
      if (c.x>700) continue;
        if (!c.near) continue;
        const trees = clusters.get(c);
        if (!trees) continue;
        for (const { matrices, colors, sphere } of trees.values()) {
          if (sphere.center.distanceToSquared(cam.position) > (RN + sphere.radius) ** 2 || !frustum.intersectsSphere(sphere)) continue;
          const n = matrices.length / 16;
          if (count + n > capacity) continue;
          mesh.instanceMatrix.array.set(matrices, count * 16);
          mesh.instanceColor.array.set(colors, count * 3);
          count += n;
        }
      }
      mesh.count = count;
      if (count) for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.updateRange.count = count * attr.itemSize; attr.needsUpdate = true;
      }
    });
  });
  // lies: the plant follows the slope it stands on (Builder.hug does the same for its corners)
  return (name, x, z, far, s, y, ry, lies) => {
    if (!Object.hasOwn(species, name)) return null;
    const variant = Math.floor(4 * hash2((Math.round(x * 19) ^ ISLAND_SEED), Math.round(z * 19)));
    const key = name + variant + (far ? "far" : "near");
    if (!forms.has(key)) forms.set(key, grow(name, variant, far));
    const form = forms.get(key);
    if (!far && form.sprays.length) {
      const c = chunkAt(x, z);
      if (c) register(c, x + "," + z, form.sprays, x, y, z, s, ry, lies);
    }
    return form;
  };
})();

// Collect the visible meadow plants into three draws for blades, flowers and distant cards.
ON.setup.push(() => {
  const clearings = [...KEEP, ...BARE], flats = FLATS.filter(f => f.keep);
  const patches = new WeakMap();
  function plant(c) {
    const { data, width, height } = homeGround().image;
    const midX = c.x + CH / 2, midZ = c.z + CH / 2;
    const gaps = clearings.filter(([x, z, r]) => Math.abs(midX - x) < CH / 2 + r + .3 && Math.abs(midZ - z) < CH / 2 + r + .3);
    const r = mulberry32(Math.imul((c.i+32)*64+c.j+32, 0x9e3779b1) ^ ISLAND_SEED);
    const out = [], n = 52;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = c.x + (i + r()) * CH / n, z = c.z + (j + r()) * CH / n;
      // Always consume the same random numbers, including on rejected ground.
      const rank = r(), scale = r(), flower = r();
      const u = Math.floor((x - BOUND.x0) * width / BOUND.w), v = Math.floor((z - BOUND.z0) * height / BOUND.d);
      if (u < 0 || v < 0 || u >= width || v >= height) continue;
      const k = (v * width + u) * 4;
      // Red includes path widths and paved flats, green is distance inland,
      // alpha is the baked footprint of buildings and props.
      if (data[k] > 78 || data[k + 1] < 172 || data[k + 3] < 226) continue;
      const lush = .5 + .5 * noise(.34 * x, .34 * z);
      if (rank > .54 + .53 * lush) continue;
      if (gaps.some(([a, b, d]) => (x - a) ** 2 + (z - b) ** 2 < (d + .2) ** 2)) continue;
      if (flats.some(f => (f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f)) < .2)) continue;
      const y = groundH(x, z);
      if (y < .75) continue;
      const bloom = flower < .22 * smooth(.53, .86, lush);
      const size = bloom ? -(.19 + scale * .13) : .055 + (.05 + .16 * lush) * scale;
      out.push(x, y - .009, z, size);
    }
    const shoots = new Float32Array(out);
    patches.set(c, shoots);
    return shoots;
  }

  // A folded fan of tapered leaves. Flowering plants have a taller stem and
  // five cupped petals around the pollen. The fourth component selects a tint.
  function tuft(bloom) {
    const p = [], tint = [];
    function point(x, y, z, t = 0) { p.push(x, y, z); tint.push(t); }
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5, x = Math.cos(a), z = Math.sin(a);
      const h = (bloom ? .54 : 1) * (.68 + .15 * (i % 3)), reach = .58 - (i % 3) * .17;
      point(x * .06 - z * .09, 0, z * .06 + x * .09);
      point(x * .06 + z * .09, 0, z * .06 - x * .09);
      point(x * reach, h, z * reach);
      if (bloom) {
        point(0, .78, 0, 2);
        point(.23 * x - .13 * z, .91, .23 * z + .13 * x, 1);
        point(.23 * x + .13 * z, .91, .23 * z - .13 * x, 1);
      }
    }
    if (bloom) for (let i = 0; i < 2; i++) {
      const a = i * .042, b = (1 - i) * .042;
      point(-a, 0, -b); point(a, 0, b); point(0, .83, 0);
      point(-a, 0, -b); point(-a, .8, -b); point(0, .83, 0);
      point(-2 * a, .82, -2 * b, 2); point(2 * a, .82, 2 * b, 2); point(0, .95, 0, 2);
    }
    return new THREE.InstancedBufferGeometry()
      .setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
      .setAttribute("tint", new THREE.Float32BufferAttribute(tint, 1));
  }

  // Two silhouettes on a single atlas. Red, green and blue hold coverage for
  // foliage, petals and pollen so the same palette works at both distances.
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 64;
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < 2; i++) {
    const x = i * 64 + 32;
    ctx.fillStyle = "#f00";
    for (let j = -2; j <= 2; j++) {
      const b = x + j * 1.8;
      ctx.beginPath(); ctx.moveTo(b - 4, 64); ctx.lineTo(b + 4, 64);
      ctx.lineTo(x + j * 13, 64 - (i ? 31 : 59) + 5 * Math.abs(j)); ctx.fill();
    }
    if (i) {
      ctx.fillRect(x - 2, 10, 4, 54);
      ctx.fillStyle = "#0f0";
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath(); ctx.ellipse(x + j * 7, 9, 5, 7, j * .8, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = "#00f"; ctx.fillRect(x - 3, 6, 6, 6);
    }
  }
  const atlas = new THREE.CanvasTexture(canvas);
  const uniforms = { ...U, atlas: { value: atlas }, transition: { value: 0 }, limit: { value: 0 }, wind: { value: 0 } };
  function batch(name, geometry, capacity, card = false) {
    const roots = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("root", roots);
    geometry.instanceCount = 0;
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms, defines: card ? { CARD: 1 } : {},
      vertexShader: `
        uniform float transition, limit, wind, uDay;
        attribute vec4 root;
        varying vec3 leaf, petal;
        varying float lod;
        #ifdef CARD
          varying vec2 st;
        #else
          attribute float tint;
        #endif
        void main(){
          vec3 q = root.xyz;
          vec4 p = viewMatrix * vec4(q, 1.);
          float d = length(p.xyz);
          lod = smoothstep(transition - 2., transition + 2., d);
          float size = abs(root.w) * (1. - smoothstep(limit - 6., limit, d));
          float seed = fract(dot(q.xz, vec2(7.31, 5.91)));
          float east = smoothstep(40., 85., q.x);
          float h = position.y;
          #ifdef CARD
            st = vec2((uv.x + step(root.w, 0.)) * .5, uv.y);
            h = uv.y;
            p.xy += vec2(position.x * 1.2, h) * size;
          #else
            float a = seed * 6.283185;
            vec3 v = position;
            v.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.xz;
            p.xyz += mat3(viewMatrix) * v * size;
          #endif
          p.xyz += viewMatrix[0].xyz * (.1 * h * h * size * sin(wind + q.x * .94 + q.z * .5));
          vec3 green = mix(vec3(.41,.57,.25), vec3(.29,.47,.35), east);
          vec3 tip = mix(green, vec3(.71,.67,.39), .15 + .38 * seed);
          leaf = mix(green * .57, tip * 1.16, h) * (.92 + seed * .16) * uDay;
          petal = mix(vec3(1.,.78,.19), vec3(1.,.43,.57), step(.5, fract(dot(floor(q.xz * .38), vec2(.71,.37)))));
          if(seed > .79) petal = vec3(1.,.95,.78);
          petal *= uDay;
          #ifndef CARD
            if(tint > .5) leaf = mix(petal, vec3(1.,.67,.13) * uDay, tint - 1.);
          #endif
          gl_Position = projectionMatrix * p;
        }
      `,
      fragmentShader: `
        varying vec3 leaf, petal;
        varying float lod;
        #ifdef CARD
          uniform sampler2D atlas;
          uniform float uDay;
          varying vec2 st;
        #endif
        void main(){
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
          #ifdef CARD
            if(grain >= lod) discard;
            vec4 mask = texture2D(atlas, st);
            if(mask.a < .39) discard;
            vec3 c = (leaf * mask.r + petal * mask.g + vec3(1.,.67,.13) * uDay * mask.b) / max(.01, dot(mask.rgb, vec3(1.)));
          #else
            if(grain < lod) discard;
            vec3 c = leaf;
          #endif
          gl_FragColor = vec4(c, 1.);
        }
      `,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.frustumCulled = false; // tested per instance below
    scene.add(mesh);
    return {
      geometry, roots,
      add(x, y, z, h) {
        if (geometry.instanceCount < capacity) roots.setXYZW(geometry.instanceCount++, x, y, z, h);
      },
      upload() {
        mesh.visible = geometry.instanceCount > 0;
        if (mesh.visible) { roots.updateRange.count = geometry.instanceCount * 4; roots.needsUpdate = true; }
      },
    };
  }
  const grass = batch("Meadow blades", tuft(false), 6000);
  const flowers = batch("Meadow flowers", tuft(true), 1000);
  const cards = batch("Meadow billboards", new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry()), 18000, true);
  const batches = [grass, flowers, cards];
  const frustum = new THREE.Frustum(), proj = new THREE.Matrix4(), bounds = new THREE.Sphere(), tmp = new THREE.Vector3();
  const last = new THREE.Matrix4();
  let previousLevel = -1, previousGround = -1;
  ON.draw.push(() => {
    uniforms.wind.value = calm ? 0 : U.uTime.value * 1.8;
    proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (PICTURE.grass === previousLevel && uniforms.limit.value === .8 * RN && ground.of.length === previousGround && proj.equals(last)) return;
    previousLevel = PICTURE.grass; previousGround = ground.of.length; last.copy(proj);
    const split = uniforms.transition.value = .28 * RN, far = uniforms.limit.value = .8 * RN;
    const keep = PICTURE.grass;
    frustum.setFromProjectionMatrix(proj);
    for (const plane of frustum.planes) plane.constant += .38;
    for (const b of batches) b.geometry.instanceCount = 0;
    bounds.radius = CH * .8;
    for (const c of ground.of) {
      if (c.x>700) continue;
      bounds.center.set(c.x + CH / 2, 4, c.z + CH / 2);
      if (bounds.center.distanceToSquared(cam.position) > (far + bounds.radius) ** 2 || !frustum.intersectsSphere(bounds)) continue;
      const p = patches.get(c) || plant(c);
      for (let i = 0; i < p.length; i += 4 * keep) {
        const x = p[i], y = p[i + 1], z = p[i + 2], h = p[i + 3];
        const d = tmp.set(x, y, z).distanceToSquared(cam.position);
        if (d > far * far || !frustum.containsPoint(tmp)) continue;
        if (d < (split + 2) ** 2) (h < 0 ? flowers : grass).add(x, y, z, h);
        if (d > (split - 2) ** 2) cards.add(x, y, z, h);
      }
    }
    for (const b of batches) b.upload();
  });
});
