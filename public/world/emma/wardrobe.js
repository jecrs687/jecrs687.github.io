// Island-only additions in Emma's bind pose. Reuse his cloth shader, bone
// transforms and shadow pass so the entire outfit costs one extra draw.
"use strict";
function dressEmma(EMMA) {
  const rig = EMMA.rig, parent = rig.body.parent;
  const cloth = parent.children.find(o => o.isSkinnedMesh && o.material.vertexColors &&
    o.material.flatShading && o.material.side === THREE.FrontSide);
  if (!cloth || parent.getObjectByName("Island outfit")) return;
  const skeleton = cloth.skeleton, b = new Builder(), indices = [], weights = [];
  const navy = "#16283d", teal = "#158881", mint = "#67d3bb", cream = "#fff1ce", gold = "#ffc443", coral = "#e85d45";
  function sew(bone, draw, local = false) {
    const start = b.n, index = skeleton.bones.indexOf(bone);
    draw();
    // Arm pieces follow the axis of the A-pose. The waist and shoes are
    // measured in the model's coordinates, where the soles lie on y = 0.
    const rest = local && skeleton.boneInverses[index].clone().invert();
    const v = new THREE.Vector3();
    for (let i = start; i < b.n; i++) {
      if (local) v.fromArray(b.pos, 3 * i).applyMatrix4(rest).toArray(b.pos, 3 * i);
      indices.push(index, 0, 0, 0);
      weights.push(255, 0, 0, 0);
    }
  }

  for (const k of ["L", "R"]) {
    const { shoulder, elbow, s } = rig.arms[k];
    sew(shoulder, () => {
      b.cyl(.051, .062, .004, 14, navy, 0, -.053, .02, { cap: false });
      b.cyl(.062, .063, .012, 14, teal, 0, -.049, .02, { cap: false });
      b.cyl(.063, .052, .005, 14, navy, 0, -.037, .02, { cap: false });
      b.cyl(.063, .064, .005, 14, gold, 0, -.047, .02, { cap: false });
    }, true);
    sew(elbow, () => {
      // Wristband and a raised square watch, clear of the hand's prop socket.
      if (s < 0) {
        b.cyl(.034, .035, .018, 12, teal, 0, -.094, .02, { cap: false });
        b.box(.015, .04, .038, gold, -.034, -.105, .02);
        b.box(.006, .032, .031, navy, -.042, -.101, .02);
        b.beam([-.046, -.085, .02], [-.046, -.074, .02], .002, cream);
        b.beam([-.046, -.085, .02], [-.046, -.09, .012], .002, mint);
      } else {
        b.cyl(.034, .035, .01, 12, coral, 0, -.095, .02, { cap: false });
        b.cyl(.035, .036, .006, 12, gold, 0, -.08, .02, { cap: false });
      }
    }, true);
    sew(rig.legs[k].foot, () => {
      // The sneakers point slightly outward. Follow the sloping tongue from
      // the ankle to the toe and put a pull loop on the back of each heel.
      const lace = (side, i) => [s * (.111 + i * .004 + side * .022), .082 - i * .007, .045 + i * .016];
      for (let i = 0; i < 3; i++) {
        const [x, y, z] = lace(0, i + .5);
        b.box(.049, .016, .017, navy, x, y - .017, z);
      }
      for (const side of [-1, 1]) {
        b.beam(lace(side, 0), lace(side, 3), .005, teal);
        for (let i = 0; i < 3; i++) b.beam(lace(side, i), lace(-side, i + 1), .002, cream);
      }
      b.box(.029, .052, .015, teal, s * .101, .026, -.089);
      b.box(.022, .013, .018, gold, s * .101, .06, -.091);
      b.beam([s * .158, .03, -.022], [s * .165, .033, .068], .005, teal);
      b.beam([s * .158, .031, -.021], [s * .152, .052, -.051], .005, gold);
    });
  }

  sew(rig.hips, () => {
    // The belt sits on the shirt hem below the printed capybara.
    for (const s of [-1, 1]) {
      const seam = [[.073, -.117], [.123, -.086], [.149, -.041], [.149, .028], [.121, .081], [.069, .114], [0, .124]];
      for (let i = 1; i < seam.length; i++) {
        const [x, z] = seam[i - 1], [u, v] = seam[i];
        b.beam([s * x, .362, z], [s * u, .362, v], .01, navy);
      }
      b.box(.022, .036, .018, teal, s * .072, .344, .114);
    }
    b.box(.048, .028, .011, gold, 0, .349, .135);
    b.box(.031, .014, .013, navy, 0, .356, .136);
    // A canvas waist pack with a piped flap, zipper pull and citrus patch.
    b.box(.198, .114, .08, "#11585c", 0, .312, -.134, { tx: 1.07 });
    b.box(.182, .079, .03, teal, 0, .321, -.177, { tx: 1.09 });
    b.box(.208, .029, .096, teal, 0, .396, -.148);
    b.box(.205, .008, .009, mint, 0, .396, -.198);
    b.box(.012, .027, .009, gold, .071, .375, -.203);
    for (let i = -4; i <= 4; i++) b.box(.01, .003, .004, mint, i * .019, .328, -.193);
    b.blob(.026, .024, .007, gold, -.035, .36, -.194, { rough: .03 });
    b.beam([-.034, .38, -.201], [-.015, .389, -.201], .006, mint);
  });

  const g = b.geometry(), colors = new Float32Array(b.n * 3);
  for (let i = 0; i < b.n; i++) for (let j = 0; j < 3; j++) colors[3 * i + j] = SRGB_LUT[b.col[4 * i + j]];
  g.deleteAttribute("col");
  g.deleteAttribute("lit");
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(indices, 4));
  g.setAttribute("skinWeight", new THREE.Uint8BufferAttribute(weights, 4, true));
  g.computeVertexNormals();
  const outfit = new THREE.SkinnedMesh(g, cloth.material);
  outfit.name = "Island outfit";
  outfit.castShadow = outfit.receiveShadow = true;
  outfit.frustumCulled = false;
  parent.add(outfit);
  outfit.bind(skeleton, cloth.bindMatrix);
}
