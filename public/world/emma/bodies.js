// More people who can do everything Emma can: his friends and the players' avatars (emma/avatars.js) on his skeleton, and
// copies of that skeleton.
"use strict";

// A friend's figure from the crowd (engine/crowd.js) hangs straight and is longer in the leg than Emma. Every limb is laid
// along the bone that moves it, so a friend bends, sits and swims with the same poses, and a hand meets a handlebar.
// Heights of the joints on the crowd figure:
const FIGURE = { ankle: 0.07, knee: 0.26, hip: 0.46, elbow: 0.63, wrist: 0.53, shoulder: 0.775, neck: 0.826, chin: 0.86, eyes: 1.05 },
  BIGHEAD = 1.27, // Emma's head is large for his size; the head of a friend grows to match
  EYELINE = 0.86;
const figureHead = y => 0.622 + (y - FIGURE.chin) * (y > FIGURE.chin ? BIGHEAD : 0.86);

// The bones of a body, with one more in the eyes: closing them is a matter of flattening it.
function eyeBone(head) {
  const eyes = new THREE.Bone();
  eyes.position.set(0, EYELINE - 0.651, 0);
  head.add(eyes);
  return eyes;
}
const bones = {
  all: null, // Emma's skeleton with the eyes
  rest: [], // how each bone lies in the model
  cloth: null,
  skin: null,
  figures: {},
};
function readBones() {
  const { rig } = EMMA,
    model = rig.body.parent,
    parts = model.children.filter(o => o.isSkinnedMesh),
    { skeleton } = parts[0],
    inverse = skeleton.boneInverses.map(m => m.clone());
  bones.own = parts;
  bones.count = skeleton.bones.length;
  bones.inverse = [...inverse, new THREE.Matrix4().makeTranslation(0, -EYELINE, 0)];
  bones.rest = inverse.map(m => m.clone().invert());
  bones.eyes = eyeBone(rig.head);
  bones.all = new THREE.Skeleton([...skeleton.bones, bones.eyes], bones.inverse);
  bones.cloth = parts.find(o => o.material.vertexColors && o.material.flatShading && o.material.side === THREE.FrontSide).material;
  bones.skin = parts.find(o => o.material.vertexColors && !o.material.flatShading && o.material.roughness > 0.6).material;
}

// The crowd figure of a friend or an avatar, sewn to the bones: first its skin, then everything else
function sewFigure(F) {
  const shape = F.choice ? AVATAR.shape(F) : F.w.detail.shape,
    from = shape.attributes,
    index = shape.index.array,
    n = from.position.count,
    list = bones.all.bones,
    number = b => list.indexOf(b),
    { rig } = EMMA,
    position = new Float32Array(n * 3),
    color = new Float32Array(n * 3),
    skinIndex = new Uint8Array(n * 4),
    skinWeight = new Uint8Array(n * 4),
    tint = [F.skin, F.shirt, F.pants, F.hair].map(h => rgbOf(h).map(v => SRGB_LUT[Math.round(v)])),
    v = V3(0, 0, 0),
    { ankle, knee, hip, elbow, wrist, shoulder, neck } = FIGURE,
    wide = GUEST_LOOK[F.id]?.width || 1;
  // along a bone from its joint at height a to the next one at height b
  const limb = (bone, child, x0, a, b) => {
    const u = (a - v.y) / (a - b);
    v.set(v.x - x0 + child.x * u, child.y * u, v.z + child.z * u).applyMatrix4(bones.rest[number(bone)]);
    return number(bone);
  };
  for (let i = 0; i < n; i++) {
    const kind = from.part.getX(i),
      joint = from.part.getZ(i);
    v.fromBufferAttribute(from.position, i);
    const k = v.x < 0 ? "L" : "R",
      s = v.x < 0 ? -1 : 1,
      arm = rig.arms[k],
      leg = rig.legs[k];
    let [one, two, share] = [0, 0, 1];
    if (joint === 1 || joint === 2) {
      // both parts of a leg end in the same ring at the knee, which turns half way so the cloth folds instead of opening
      share = smooth(knee - 0.04, knee + 0.04, v.y);
      if (joint === 1) limb(leg.thigh, leg.knee.position, s * 0.076, hip, knee);
      else limb(leg.knee, leg.foot.position, s * 0.076, knee, ankle);
      one = number(leg.thigh);
      two = number(leg.knee);
    }
    else if (joint === 7) {
      v.set(v.x - s * 0.076, (v.y - ankle) * 0.8, v.z).applyMatrix4(bones.rest[number(leg.foot)]);
      one = number(leg.foot);
    } else if (joint === 3) one = limb(arm.shoulder, arm.elbow.position, s * 0.195, shoulder, elbow);
    else if (joint === 4) one = limb(arm.elbow, arm.hand.position, s * 0.195, elbow, wrist);
    else if (joint >= 5) {
      v.set(v.x * BIGHEAD, figureHead(v.y), v.z * BIGHEAD - 0.01);
      one = joint === 6 ? bones.count : number(rig.head);
    } else {
      v.y = lerp(0.3296, 0.6, (v.y - hip) / (neck - hip));
      v.x *= wide;
      v.z = v.z * wide - 0.012;
      one = number(rig.hips);
      two = number(rig.chest);
      share = 1 - smooth(0.38, 0.5, v.y); // cloth folds over the waist
      const y = from.position.getY(i);
      if (y < hip) {
        // a skirt or a coat goes along with the legs
        one = number(leg.thigh);
        two = number(rig.hips);
        share = clamp((hip - y) / 0.15, 0, 1) * 0.85;
      }
    }
    v.toArray(position, i * 3);
    for (let c = 0; c < 3; c++) color[i * 3 + c] = SRGB_LUT[from.col.array[i * from.col.itemSize + c]] * (kind < 4 ? tint[kind][c] : 1);
    skinIndex[i * 4] = one;
    skinIndex[i * 4 + 1] = two;
    skinWeight[i * 4] = Math.round(255 * share);
    skinWeight[i * 4 + 1] = 255 - skinWeight[i * 4];
  }
  const g = new THREE.BufferGeometry(),
    bare = [],
    dressed = [];
  for (let i = 0; i < index.length; i += 3) (from.part.getX(index[i]) === 0 ? bare : dressed).push(index[i], index[i + 1], index[i + 2]);
  g.setIndex([...bare, ...dressed]);
  g.addGroup(0, bare.length, 0);
  g.addGroup(bare.length, dressed.length, 1);
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4, true));
  g.computeVertexNormals();
  return g;
}
const ROOMY = new THREE.Sphere(new THREE.Vector3(0, 0.62, 0), 1.25); // holds a body in every pose
function skinned(geometry, material, skeleton, like) {
  const m = new THREE.SkinnedMesh(geometry, material);
  geometry.boundingSphere = ROOMY;
  m.castShadow = like ? like.castShadow : true;
  m.receiveShadow = true;
  m.renderOrder = like ? like.renderOrder : 0;
  m.bind(skeleton, new THREE.Matrix4());
  return m;
}
function figureOn(skeleton, F) {
  const g = F.choice ? sewFigure(F) : (bones.figures[F.id] ??= sewFigure(F));
  return skinned(g, [bones.skin, bones.cloth], skeleton);
}

// The player takes the figure of a friend or an avatar, or Emma's own again (null)
function wearFigure(F) {
  if (!bones.all) readBones();
  const model = EMMA.rig.body.parent;
  if (bones.worn) {
    model.remove(bones.worn);
    if (bones.whose.choice) bones.worn.geometry.dispose();
  }
  bones.whose = F;
  bones.worn = F && figureOn(bones.all, F);
  if (bones.worn) {
    bones.worn.frustumCulled = false;
    model.add(bones.worn);
  }
  for (const o of bones.own) o.visible = !F;
}
// A body of its own for somebody else, posed by the same functions as Emma: { root, rig }
function copyBody(F) {
  if (!bones.all) readBones();
  const from = bones.all.bones,
    to = from.map(b => {
      const o = new THREE.Bone();
      o.position.copy(b.position);
      return o;
    }),
    twin = o => to[from.indexOf(o)],
    root = new THREE.Group(),
    model = new THREE.Group(),
    { rig } = EMMA;
  from.forEach((b, i) => {
    if (from.includes(b.parent)) twin(b.parent).add(to[i]);
  });
  const body = twin(rig.body);
  body.position.set(0, 0, 0);
  body.userData.base = 0;
  model.add(body);
  root.add(model);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(to, bones.inverse),
    none = () => new THREE.Object3D(),
    both = make => ({ L: make("L"), R: make("R") });
  if (F) model.add(figureOn(skeleton, F));
  else for (const o of bones.own) model.add(skinned(o.geometry, o.material, skeleton, o));
  return {
    root,
    eyes: twin(bones.eyes),
    rig: {
      body,
      hips: twin(rig.hips),
      chest: twin(rig.chest),
      tee: none(),
      neck: twin(rig.neck),
      head: twin(rig.head),
      arms: both(k => {
        const { shoulder, elbow, hand, s } = rig.arms[k];
        return { shoulder: twin(shoulder), elbow: twin(elbow), hand: twin(hand), fingers: [], thumb: none(), s };
      }),
      legs: both(k => {
        const { thigh, knee, foot, rest, s } = rig.legs[k];
        return { thigh: twin(thigh), knee: twin(knee), foot: twin(foot), rest, s };
      }),
    },
  };
}
const blink = (eyes, b) => eyes.scale.set(1, 1 - 0.88 * b, 1);
ON.draw.push((dt, t) => {
  if (bones.worn) blink(bones.eyes, blinkAt(t));
});
