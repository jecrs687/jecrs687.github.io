"use strict";

// Main camera only. Near tower shells are closed boxes in both town and Tokyo.
// Never use the collision volumes of shops with playable interiors as blockers.
const islandVisibility = (() => {
  const towers = [], blockers = [], hidden = [], bounds = new WeakMap();
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const stats = { occluders: 0, tested: 0, culled: 0, triangles: 0 };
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
    stats.occluders = blockers.length;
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
    stats.occluders = stats.tested = stats.culled = stats.triangles = 0;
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
        stats.tested++;
        for (const blocker of blockers) {
          if (!covered(box, blocker)) continue;
          hidden.push(mesh);
          mesh.visible = false;
          stats.culled++;
          stats.triangles += geo.index.count / 3;
          break;
        }
      }
    }
  }
  return { cull, restore, stats };
})();
