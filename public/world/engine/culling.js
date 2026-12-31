"use strict";

// Main camera only. Near tower shells are closed boxes in both town and Tokyo.
// Never use the collision volumes of shops with playable interiors as blockers.
const islandVisibility = (() => {
  const towers = [], blockers = [], hidden = [], bounds = new WeakMap();
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  let scanned = 0;

  function findBlockers(cam) {
    // The map is built progressively. Cache the wall bounds, never the streamed mesh.
    while (scanned < SKYLINE.length) {
      const [x, z, turn, y, w, d, h] = SKYLINE[scanned++];
      if (Math.abs(Math.sin(turn)) > 1e-6) continue;
      const outer = new THREE.Box3(new THREE.Vector3(x - w / 2, y, z - d / 2), new THREE.Vector3(x + w / 2, y + h, z + d / 2));
      towers.push({ x, z, outer, inner: outer.clone().expandByScalar(-.08) });
    }
    blockers.length = 0;
    const view = cam.matrixWorldInverse.elements;
    for (const { x, z, outer, inner } of towers) {
      const mesh = chunkAt(x, z)?.near?.[0];
      if (!mesh?.visible || !cam.layers.test(mesh.layers) || !frustum.intersectsBox(outer)) continue;
      const mat = mesh.material;
      if ((mat !== MAT && mat !== MAT_HOLE) || !mat.visible || !mat.depthWrite || mat.transparent) continue;
      // Reject the whole building if even its nearest corner could be clipped or cut away.
      const { min, max } = outer;
      const depth = -view[14] - view[2] * (view[2] > 0 ? max.x : min.x)
        - view[6] * (view[6] > 0 ? max.y : min.y) - view[10] * (view[10] > 0 ? max.z : min.z);
      if (depth > Math.max(cam.near, mat === MAT_HOLE ? uHole.value.w : 0) + .05) blockers.push(inner);
    }
  }

  // The volume hidden by one convex box is convex. All eight corners must be
  // behind the SAME inset box, so a gap between two buildings stays visible.
  function covered({ min, max }, box) {
    for (let i = 0; i < 8; i++) {
      const dir = ray.direction.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).sub(ray.origin);
      const distanceSq = dir.lengthSq();
      dir.normalize();
      if (!distanceSq || !ray.intersectBox(box, hit) || ray.origin.distanceToSquared(hit) >= distanceSq) return false;
    }
    return true;
  }

  function restore() {
    for (const mesh of hidden) mesh.visible = true;
    hidden.length = 0;
  }

  function cull(cam) {
    restore();
    if (!cam.isPerspectiveCamera || !SKYLINE.length) return;
    cam.updateMatrixWorld();
    ray.origin.setFromMatrixPosition(cam.matrixWorld);
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    findBlockers(cam);
    if (!blockers.length) return;
    for (const chunk of CHUNKS.values()) {
      const layer = chunk.near || chunk.far;
      if (!layer) continue;
      for (const mesh of layer) {
        // Keep shadow casters and shader-expanded billboards available to the renderer.
        if (!mesh.visible || mesh.castShadow || (mesh.material !== MAT && mesh.material !== MAT_SIGN)
          || !cam.layers.test(mesh.layers) || !frustum.intersectsObject(mesh)) continue;
        const geo = mesh.geometry;
        let box = bounds.get(mesh);
        if (!box) {
          if (!geo.boundingBox) geo.computeBoundingBox();
          // Static chunk transforms include the quantization scale. Pad for wind sway.
          box = geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.2);
          bounds.set(mesh, box);
        }
        for (const blocker of blockers) {
          if (!covered(box, blocker)) continue;
          hidden.push(mesh);
          mesh.visible = false;
          break;
        }
      }
    }
  }
  return { cull, restore };
})();

// ---------- long meshes in cells ----------
// The streets of Malta and the far city are long meshes whose triangles lie sorted by place. Every stretch of them, a cell,
// has a box. Only the cells that a camera sees are drawn, all of them in one draw call: many small meshes would cost the
// processor more than they save. geometry.cells = {box: six numbers a cell, in metres from the mesh; start, count: its
// indices, 0 switches a cell off; bytes: the size of an index; loose: the cells come and go}. At most 2048 cells a mesh.
// mesh.userData.ring: "in" for what the shaders dissolve beyond the detailed city, "out" for what begins there (uAir.z).
function hasCellNear({ geometry: { cells }, position }, x, z, r) {
  if (!cells) return false;
  const { box } = cells, u = x - position.x, v = z - position.z;
  for (let b = 0; b < box.length; b += 6)
    if (u > box[b] - r && u < box[b + 3] + r && v > box[b + 2] - r && v < box[b + 5] + r) return true;
  return false;
}
{
  const MOST = 2048, SHORT = 900, counts = new Int32Array(MOST), starts = new Int32Array(MOST), stretch = { start: 0, count: 0 };
  const ctx = gl.getContext(), drawOne = ctx.drawElements, drawWhole = gl.renderBufferDirect;
  const seen = new THREE.Frustum(), matrix = new THREE.Matrix4(), last = new THREE.Matrix4(), planes = new Float64Array(16);
  let several = ctx.getExtension("WEBGL_multi_draw"), runs = 0;
  canvas.addEventListener("webglcontextrestored", () => { several = ctx.getExtension("WEBGL_multi_draw"); });

  // The four sides of what the camera sees. They are worked out again only when it has moved.
  function look(camera) {
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (matrix.equals(last)) return;
    last.copy(matrix);
    seen.setFromProjectionMatrix(matrix);
    for (let i = 0; i < 4; i++) {
      const { normal, constant } = seen.planes[i];
      normal.toArray(planes, 4 * i);
      planes[4 * i + 3] = constant;
    }
  }

  // Lists the stretches to draw and returns their number of indices. Neighbours become one, also across a SHORT gap: some
  // triangles outside the picture cost less than one more stretch. In a loose list a gap holds what must not be drawn.
  function pick({ box, start, count, bytes, loose }, { position, userData }, camera) {
    look(camera);
    const { x, y, z } = position, eye = camera.matrixWorld.elements, ex = eye[12] - x, ez = eye[14] - z;
    const air = U.uAir.value, ring = air.x > 0 && camera.isPerspectiveCamera ? userData.ring : "";
    const edge = air.z * (ring === "in" ? 1 : .97);
    const short = loose ? 0 : SHORT;
    let sum = 0, end = -1e9;
    runs = 0;
    next: for (let k = 0, b = 0; k < start.length; k++, b += 6) {
      if (!count[k]) continue; // switched off
      const x0 = box[b], y0 = box[b + 1], z0 = box[b + 2], x1 = box[b + 3], y1 = box[b + 4], z1 = box[b + 5];
      if (ring) {
        const dx = ring === "in" ? Math.max(x0 - ex, 0, ex - x1) : Math.max(ex - x0, x1 - ex);
        const dz = ring === "in" ? Math.max(z0 - ez, 0, ez - z1) : Math.max(ez - z0, z1 - ez);
        if (dx * dx + dz * dz > edge * edge === (ring === "in")) continue;
      }
      for (let i = 0; i < 16; i += 4) {
        const a = planes[i], c = planes[i + 1], d = planes[i + 2];
        const over = a * ((a > 0 ? x1 : x0) + x) + c * ((c > 0 ? y1 : y0) + y) + d * ((d > 0 ? z1 : z0) + z);
        if (over + planes[i + 3] < 0) continue next;
      }
      const gap = start[k] - end;
      if (gap < 0 || gap > short) {
        starts[runs] = start[k] * bytes;
        counts[runs++] = 0;
        end = start[k];
      }
      sum += start[k] + count[k] - end;
      counts[runs - 1] += start[k] + count[k] - end;
      end = start[k] + count[k];
    }
    return sum;
  }

  gl.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const { cells, drawRange } = geometry;
    // A draw range of nothing: the mesh is only on its way to the graphics card.
    if (cells && drawRange.count) {
      stretch.count = pick(cells, object, camera);
      if (!stretch.count) return;
      group = stretch;
    }
    drawWhole.call(this, camera, scene, geometry, material, object, group);
    runs = 0;
  };
  ctx.drawElements = function (mode, count, type, offset) {
    if (!runs) drawOne.call(ctx, mode, count, type, offset);
    else if (several) several.multiDrawElementsWEBGL(mode, counts, 0, type, starts, 0, runs);
    else for (let i = 0; i < runs; i++) drawOne.call(ctx, mode, counts[i], type, starts[i]);
  };
}
