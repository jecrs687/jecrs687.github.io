// People: one mesh drawn many times, legs and arms swung by the graphics card.
"use strict";

// ---------- the pose: one piece of shader for the picture and for the sun shadow ----------
// The leg has a hip, a knee and an ankle. The feet are placed first and the knee follows from them, so a foot on the
// ground stays where it is: it moves back under the body exactly as fast as the walker moves forwards.
const PACES = 8; // how far the walk turns per metre, for somebody of normal size (radians)
const POSE = `
  attribute vec4 part, iSkin, iShirt, iPants, iHair, iLamp;
  attribute vec3 iWalk;
  const float HIP = .46, KNEE = .26, ANKLE = .07, THIGH = HIP - KNEE, SHIN = KNEE - ANKLE;
  const float STAND = .6, CYCLE = ${((2 * Math.PI) / PACES).toFixed(4)};
  mat2 hinge(float a) { float c = cos(a), q = sin(a); return mat2(c, q, -q, c); }
  // Turns a limb that hangs straight down until it points along dir (up, forwards).
  mat2 hangs(vec2 dir) { return mat2(-dir.x, -dir.y, dir.y, -dir.x); }
  void bend(inout vec3 p, inout vec3 n, float y, mat2 m) { p.yz = vec2(y, 0.) + m * (p.yz - vec2(y, 0.)); n.yz = m * n.yz; }
  // It lands on the heel, rolls flat and leaves over the toes. Gives the ankle (up, forwards) and how far the toes point down.
  vec3 planted(float t) {
    float turn = .6 * smoothstep(.28, STAND, t) - .28 * (1. - smoothstep(0., .12, t)), toe = turn > 0. ? .142 : -.072;
    vec2 ankle = hinge(turn) * vec2(ANKLE, -toe);
    return vec3(ankle.x, .17 - CYCLE * t + toe + ankle.y, turn);
  }
  // t: how much of the whole step is done. The foot stands until STAND, then swings forwards at the speed it left with.
  vec3 stepAt(float t) {
    if (t < STAND) return planted(t);
    float u = (t - STAND) / (1. - STAND), k = smoothstep(0., .75, u);
    vec3 from = planted(STAND), to = planted(0.);
    float ahead = mix(from.y, to.y, smoothstep(0., 1., u)) - CYCLE * (1. - STAND) * u * (1. - u) * (1. - 2. * u);
    return vec3(mix(from.x, to.x, k) + .03 * sin(3.14159 * u), ahead, mix(from.z, to.z, k));
  }
`;
// iWalk.y says what the legs do: below 0 seated, up to 1 dancing on the spot, from 1 to 2 standing to a full walk.
const POSED = `
  vec3 posed = position, objectNormal = normal;
  vec3 iPose = vec3(iSkin.w, iShirt.w, iPants.w);
  vec3 iStyle = vec3(mod(iHair.w, 4.), mod(floor(iHair.w / 4.), 4.), floor(iHair.w / 16.));
  float joint = part.z, piece = part.w;
  // Collapse unused accessories to a single point in the body.
  bool showPiece = piece == 0. || piece == 4. + iStyle.y ||
    (piece == 8. && iStyle.z > .5) || piece == (iStyle.x == 3. ? 9. : iStyle.x + 1.);
  bool seated = iWalk.y < 0.;
  float walk = max(0., iWalk.y - 1.), dance = iWalk.y < 1. ? max(0., iWalk.y) : 0.;
  float swing = sin(iWalk.x) * part.y * max(dance, .75 * walk);
  // The hips are lowest while both feet are on the ground.
  float low = walk * (.016 + .01 * cos(2. * iWalk.x + 2.513));
  if (!showPiece) {
    posed = vec3(0., .6, 0.);
  } else if (joint > 6.5 || joint > .5 && joint < 2.5) {
    vec2 hip = vec2(HIP - low, 0.), thigh, shin;
    float turn;
    if (seated || dance > 0.) {
      float a = seated ? -1.51 : .6 * swing;
      turn = a + (seated ? 1.47 : .54 * max(0., -cos(iWalk.x) * part.y * dance));
      thigh = -vec2(cos(a), sin(a));
      shin = -vec2(cos(turn), sin(turn));
    } else {
      vec3 foot = mix(vec3(ANKLE, 0., 0.), stepAt(fract(iWalk.x / 6.283185 + .25 * part.y)), walk);
      vec2 reach = foot.xy - hip;
      float far = min(length(reach), .3895), c = (THIGH * THIGH + far * far - SHIN * SHIN) / (2. * THIGH * far);
      vec2 dir = normalize(reach);
      thigh = dir * c + vec2(dir.y, -dir.x) * sqrt(max(0., 1. - c * c));
      shin = (dir * far - thigh * THIGH) / SHIN;
      turn = foot.z;
    }
    vec2 knee = hip + thigh * THIGH;
    if (joint > 6.5) {
      bend(posed, objectNormal, ANKLE, hinge(turn));
      posed.yz += knee + shin * SHIN - vec2(ANKLE, 0.);
    } else {
      // Around the knee both parts of the leg turn half way, so the cloth folds instead of opening.
      float down = .5 + .5 * smoothstep(0., .045, KNEE - position.y) - .5 * smoothstep(0., .045, position.y - KNEE);
      bend(posed, objectNormal, KNEE, hangs(normalize(mix(thigh, shin, down))));
      posed.yz += knee - vec2(KNEE, 0.);
    }
  } else {
    if (joint >= 5.) {
      if (joint == 6.) posed.y = 1.05 + (posed.y - 1.05) * iPose.y;
      posed.xz = hinge(-iPose.x) * posed.xz;
      objectNormal.xz = hinge(-iPose.x) * objectNormal.xz;
    } else if (joint >= 3.) {
      float wave = part.y < 0. ? iWalk.z : iLamp.w;
      if (joint == 4.) bend(posed, objectNormal, .63, hinge(-.15 - .26 * abs(swing) - wave * .5));
      bend(posed, objectNormal, .775, hinge(mix(seated ? -.52 : .56 * swing, -2.25, wave)));
      vec2 shoulder = vec2(-part.y * .195, .775);
      mat2 out_ = hinge(part.y * (.35 - .17 * sin(iWalk.x * 1.6)) * wave);
      posed.xy = shoulder + out_ * (posed.xy - shoulder);
      objectNormal.xy = out_ * objectNormal.xy;
    }
    posed.y += iPose.z * smoothstep(.45, .82, position.y) + abs(cos(iWalk.x)) * .02 * dance - low;
  }
`;
// Cloth and skin are soft: their shading runs round the edges of the simple shapes. Hair keeps its facets.
// fading: the version for the few people who hide Emma, see peopleGhost.
function peopleMaterial(fading) {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  if (fading) m.defines = { FADING: "" };
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader =
      `attribute vec4 col;
      #ifdef FADING
        attribute float iSeen; varying float vSeen;
      #endif
      varying vec3 vP, vLa, vRound; varying float vSoft;
      ` +
      POSE +
      s.vertexShader.replace("#include <beginnormal_vertex>", POSED)
        .replace("#include <normal_vertex>", "vRound = transformedNormal;")
        .replace("#include <begin_vertex>", `
          vec3 transformed = posed;
          vP = pow(col.rgb, vec3(2.2)) * (part.x < .5 ? iSkin.rgb : part.x < 1.5 ? iShirt.rgb :
            part.x < 2.5 ? iPants.rgb : part.x < 3.5 ? iHair.rgb : vec3(1.));
          vSoft = part.x < .5 ? (joint >= 5. ? 1. : .6) : part.x < 2.5 ? .5 : part.x < 3.5 ? .12 : .3;
          vLa = iLamp.rgb;
          #ifdef FADING
            vSeen = iSeen;
          #endif
        `);
    s.fragmentShader =
      `uniform float uNight; varying vec3 vP, vLa, vRound; varying float vSoft;
      #ifdef FADING
        varying float vSeen;
      #endif
      ` +
      s.fragmentShader.replace("#include <color_fragment>", `
          diffuseColor.rgb *= vP;
          #ifdef FADING
            diffuseColor.a = vSeen;
          #endif
        `)
        .replace("#include <normal_fragment_begin>", `
          #include <normal_fragment_begin>
          normal = normalize(mix(normal, normalize(vRound), vSoft));
        `)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vLa * uNight * 1.8;");
    islandDaylight.light(s);
  };
  return m;
}
// Somebody see-through is drawn twice: first only how far away they are, then their colour over what is behind them. So the
// picture shows through the whole person, and not their back through their chest.
function peopleGhost() {
  const both = [peopleMaterial(true), peopleMaterial(true)];
  for (const m of both) m.transparent = true;
  both[0].colorWrite = false;
  return both;
}
const PEOPLE_MAT = peopleMaterial(false),
  PEOPLE_FADE = peopleGhost(),
  PEOPLE_DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
PEOPLE_DEPTH.onBeforeCompile = s => {
  s.vertexShader = POSE + s.vertexShader.replace("#include <begin_vertex>", POSED + "vec3 transformed = posed;");
};

// ---------- people: one mesh drawn many times, legs and arms swung by the graphics card ----------
const MAXP = 48,
  GHOSTS = 6; // how many people can fade in front of the camera at the same time
// One drawing of the rig: the shared shape with its own list of places, poses and outfits.
// cast and show: how many of the list the sun sees and how many the camera sees.
function peopleBatch(shape, material, capacity, fades) {
  const g = new THREE.InstancedBufferGeometry(), inst = {};
  g.setIndex(shape.index);
  for (const k of ["position", "normal", "col", "part"]) g.setAttribute(k, shape.attributes[k]);
  // All of a person lies in one row of numbers, so that a frame sends one list to the graphics card and not seven.
  const row = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * 24), 24);
  ["iSkin", "iShirt", "iPants", "iHair", "iLamp", "iWalk", ...(fades ? ["iSeen"] : [])].forEach((k, i) => {
    // Put pose and wardrobe in the colour attributes' spare channels to fit WebGL's vertex attribute limit.
    inst[k] = new THREE.InterleavedBufferAttribute(row, k === "iSeen" ? 1 : k === "iWalk" ? 3 : 4, i < 6 ? 4 * i : 23);
    g.setAttribute(k, inst[k]);
  });
  if (fades) for (const pass of [0, 1]) g.addGroup(0, Infinity, pass);
  const mesh = new THREE.InstancedMesh(g, material, capacity), batch = { mesh, inst, row, shape, who: [], cast: 0, show: 0 };
  mesh.customDepthMaterial = PEOPLE_DEPTH;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  // The shadow is drawn first. From here on the camera's own number counts.
  mesh.onBeforeRender = () => {
    mesh.count = batch.show;
  };
  scene.add(mesh);
  return batch;
}
// A limb or a body in cloth: a tube with rounded corners through rings [height, half width, half depth, to the side, forwards]
// from the bottom up. Its ends stay open where another part covers them: closed 1 is the lower end, 2 the upper one.
// plain: the same with four corners and fewer rings, for people far away.
function tube(b, plain, col, x, z, all, { closed = 0, foot = 0.88 } = {}) {
  const [r, g, u] = rgbOf(col),
    first = b.n,
    rings = plain ? all.filter((_, i) => i % 2 === 0 || i === all.length - 1) : all,
    sides = plain ? 4 : 8,
    last = rings.length - 1;
  b.room(all.length * 8, all.length * 48 + 36);
  rings.forEach(([y, w, d, dx = 0, dz = 0], i) => {
    const cut = 0.36 * Math.min(w, d),
      k = i ? 1 : foot,
      a = w - cut,
      c = d - cut;
    const round = [[a, -d], [w, -c], [w, c], [a, d], [-a, d], [-w, c], [-w, -c], [-a, -d]];
    for (const [p, q] of plain ? [[w, -d], [w, d], [-w, d], [-w, -d]] : round)
      b.v(x + dx + p, y, z + dz + q, r * k, g * k, u * k);
  });
  for (let i = 0; i < last; i++)
    for (let j = 0; j < sides; j++) {
      const p = first + i * sides + j,
        q = first + i * sides + ((j + 1) % sides);
      b.t(p, p + sides, q);
      b.t(q, p + sides, q + sides);
    }
  const top = first + last * sides;
  for (let j = 1; j < sides - 1; j++) {
    if (closed & 1) b.t(first, first + j, first + j + 1);
    if (closed & 2) b.t(top, top + j + 1, top + j);
  }
}
// The shape of the crowd, or of one friend or avatar (emma/avatars.js) with all the details. plain: the version without what
// cannot be seen from afar.
function peopleShape(guest = null, plain = false) {
  const costume = guest?.costume || GUEST_LOOK[guest?.id];
  // One rig for the whole crowd. Store a colour source, swing direction, joint
  // and optional wardrobe piece per vertex. Each instance picks its own outfit.
  const b = new Builder(),
    part = [],
    W = "#ffffff",
    cream = "#fff2d1",
    ink = "#241b2b";
  const skin = 0,
    shirt = 1,
    pants = 2,
    hair = 3,
    fixed = 4;
  const torso = 0,
    leg = 1,
    shin = 2,
    arm = 3,
    wrist = 4,
    head = 5,
    eyes = 6,
    foot = 7;
  const style = guest && (guest.pieces || people.styles[guest.id]);
  const add = (kind, joint, fn, swing = 0, piece = 0) => {
    if (guest && piece) {
      if (!style) return;
      const [cut, outfit, glasses] = style;
      if (piece !== (cut === 3 ? 9 : cut + 1) && piece !== 4 + outfit && !(piece === 8 && glasses)) return;
    }
    const first = b.n;
    fn();
    for (let i = first; i < b.n; i++) part.push(kind, swing, joint, piece);
  };
  const extra = plain ? () => {} : add, // what only shows from nearby
    limb = (...a) => tube(b, plain, ...a);
  for (const s of [-1, 1]) {
    const x = s * 0.076,
      hand = s * 0.195;
    // Both parts of the leg end in the same ring at the knee, where the pose turns them alike.
    const knee = [0.26, 0.061, 0.07];
    add(costume?.skirt ? skin : pants, leg, () => limb(W, x, 0, [knee, [0.36, 0.064, 0.074], [0.475, 0.066, 0.078]], { foot: 0.95 }), s);
    add(costume?.shorts ? skin : pants, shin, () => limb(W, x, 0, [[0.076, 0.053, 0.059], [0.17, 0.056, 0.063], knee], { foot: 0.84 }), s);
    add(
      fixed,
      foot,
      () => {
        limb(cream, x, 0.035, [[0, 0.064, 0.105], [0.029, 0.067, 0.108]], { closed: 1 });
        const leather = costume?.shoes || (guest ? guest.pants : "#342e41");
        const upper = [[0.029, 0.064, 0.104], [0.062, 0.062, 0.099, 0, -0.003], [0.104, 0.056, 0.064, 0, -0.028]];
        limb(leather, x, 0.035, upper, { closed: 2 });
        if (!plain) b.box(0.056, 0.014, 0.046, cream, x, 0.08, 0.079);
        if (guest) {
          const accent = costume?.cuff || guest.shirt;
          b.box(0.041, 0.051, 0.017, accent, x, 0.043, -0.057);
          for (const z of [0.069, 0.092]) b.box(0.063, 0.007, 0.009, ink, x, 0.1, z);
          b.beam([x + s * 0.064, 0.047, 0.022], [x + s * 0.061, 0.075, 0.062], 0.009, accent);
        }
      },
      s,
    );
    if (guest && !costume?.bare) {
      add(pants, shin, () => b.box(0.12, 0.031, 0.132, "#cfccd9", x, 0.11, 0), s);
      add(pants, leg, () => b.beam([x + s * 0.064, 0.26, 0.017], [x + s * 0.067, 0.437, 0.017], 0.005, "#b3acbe"), s);
    }
    const sleeve = guest?.id === "olivia" && s < 0 ? skin : shirt;
    // The sleeve starts inside the shoulder.
    const shoulder = [
      [0.625, 0.05, 0.066],
      [0.72, 0.05, 0.064],
      [0.772, 0.042, 0.054, -s * 0.007],
      [0.8, 0.02, 0.03, -s * 0.026],
    ];
    add(sleeve, arm, () => limb(W, hand, 0, shoulder, { closed: 1 }), -s);
    if (!costume || costume.cuff)
      add(fixed, arm, () => limb(costume?.cuff || cream, hand, 0, [[0.623, 0.052, 0.068], [0.647, 0.0515, 0.0675]]), -s);
    add(
      costume?.long ? shirt : skin,
      wrist,
      () => {
        const [w, d] = costume?.long ? [0.046, 0.06] : [0.0355, 0.041];
        limb(W, hand, 0, [[0.492, w * 0.92, d * 0.92], [0.64, w, d]]);
      },
      -s,
    );
    add(
      skin,
      wrist,
      () => {
        limb(W, hand, 0.01, [[0.436, 0.032, 0.036], [0.462, 0.041, 0.047], [0.525, 0.036, 0.043]], { closed: 1 });
        if (!plain) b.box(0.034, 0.049, 0.048, W, hand - s * 0.031, 0.46, 0.052);
      },
      -s,
    );
  }
  add(pants, torso, () => limb(W, 0, 0, [[0.425, 0.138, 0.088], [0.545, 0.141, 0.092]], { closed: 1 }));
  const chest = [[0.504, 0.157, 0.108], [0.6, 0.152, 0.105], [0.72, 0.157, 0.105], [0.788, 0.148, 0.097], [0.826, 0.106, 0.08]];
  add(shirt, torso, () => limb(W, 0, 0, chest));
  add(skin, torso, () => b.cyl(0.082, 0.072, 0.092, 8, W, 0, 0.822, 0));
  const collar = [[0.812, 0.11, 0.087], [0.836, 0.098, 0.083]];
  add(fixed, torso, () => limb(costume?.cuff || guest?.shirt || cream, 0, 0, collar, { closed: 2 }));

  // Styles 4–7 are the shirt pocket, café apron, sports jersey and satchel.
  extra(fixed, torso, () => b.box(0.081, 0.075, 0.014, cream, -0.082, 0.664, 0.105), 0, 4);
  add(
    pants,
    torso,
    () => {
      b.box(0.32, 0.196, 0.018, W, 0, 0.445, 0.116);
      b.box(0.184, 0.137, 0.018, W, 0, 0.631, 0.105);
      if (!plain) for (const s of [-1, 1]) b.beam([s * 0.075, 0.744, 0.105], [s * 0.11, 0.82, 0.077], 0.014, W);
    },
    0,
    5,
  );
  extra(fixed, torso, () => b.box(0.166, 0.056, 0.01, cream, 0, 0.55, 0.126), 0, 5);
  add(fixed, torso, () => limb(cream, 0, 0, [[0.664, 0.1575, 0.1075], [0.724, 0.1595, 0.1075]]), 0, 6);
  add(
    fixed,
    torso,
    () => {
      b.beam([0.13, 0.816, 0.095], [-0.128, 0.511, 0.125], 0.016, "#834728");
      b.beam([0.13, 0.816, -0.095], [-0.128, 0.511, -0.115], 0.016, "#834728");
      b.box(0.174, 0.137, 0.081, "#914522", -0.11, 0.455, 0.135);
      if (plain) return;
      b.box(0.184, 0.065, 0.09, "#d27a37", -0.11, 0.534, 0.14);
      b.box(0.032, 0.039, 0.009, "#ffd56e", -0.11, 0.512, 0.187);
    },
    0,
    7,
  );

  add(skin, head, () => {
    b.blob(0.19, 0.195, 0.184, W, 0, 1.055, 0.012, { rough: 0 });
    if (!plain) b.box(0.039, 0.035, 0.046, W, 0, 1.008, 0.189, { tx: 0.68 });
    for (const s of [-1, 1]) {
      b.box(0.05, 0.078, 0.068, W, s * 0.18, 0.99, 0.022, { tx: 0.83 });
      if (plain) continue;
      b.pane(0.024, 0.044, "#d69385", s * 0.185, 1.006, 0.057);
      b.box(0.041, 0.02, 0.012, "#ffa69c", s * 0.111, 0.985, 0.158, { ry: s * 0.58 });
    }
  });
  for (const s of [-1, 1]) {
    add(fixed, eyes, () => {
      b.box(0.043, 0.054, 0.025, ink, s * 0.071, 1.024, 0.182, { tx: 0.87 });
      if (plain) return;
      b.pane(0.03, 0.017, costume?.iris || "#71402c", s * 0.071, 1.027, 0.196);
      b.pane(0.02, 0.026, "#191520", s * 0.071, 1.038, 0.197);
      if (costume?.lips) b.beam([s * 0.085, 1.07, 0.19], [s * 0.101, 1.08, 0.184], 0.005, ink);
      b.pane(0.013, 0.014, W, s * 0.071 - 0.007, 1.056, 0.198);
    });
    extra(hair, head, () => b.beam([s * 0.043, 1.109, 0.18], [s * 0.098, 1.104, 0.157], 0.008, W));
    extra(fixed, head, () => b.beam([0, 0.955, 0.173], [s * 0.04, 0.967, 0.171], 0.008, costume?.lips || "#58232c"));
    extra(
      fixed,
      head,
      () => {
        for (const y of [1.006, 1.093]) b.beam([s * 0.017, y, 0.205], [s * 0.128, y, 0.186], 0.007, ink);
        for (const [x, z] of [[0.017, 0.205], [0.128, 0.186]])
          b.beam([s * x, 1.001, z], [s * x, 1.098, z], 0.007, ink);
        b.beam([s * 0.127, 1.068, 0.186], [s * 0.194, 1.063, 0.024], 0.006, ink);
      },
      0,
      8,
    );
  }
  extra(fixed, head, () => b.beam([-0.019, 1.063, 0.205], [0.019, 1.063, 0.205], 0.006, ink), 0, 8);
  if (!costume?.bald)
    add(hair, head, () => {
      b.blob(0.205, 0.157, 0.2, W, 0, 1.146, -0.032, { rough: 0.074 });
      b.blob(0.193, 0.185, 0.119, W, 0, 1.047, -0.11, { rough: 0.06 });
      for (const s of [-1, 1]) b.box(0.047, 0.118, 0.11, W, s * 0.162, 1.059, 0.047);
    });
  extra(hair, head, () => b.beam([-0.12, 1.127, 0.119], [0.096, 1.185, 0.1], 0.049, W), 0, 1);
  add(hair, head, () => b.blob(0.107, 0.107, 0.108, W, 0, 1.305, -0.1, { rough: 0.09 }), 0, 2);
  extra(fixed, head, () => b.cyl(0.1, 0.095, 0.034, 9, "#ffcb4f", 0, 1.25, -0.1), 0, 2);
  add(
    shirt,
    head,
    () => {
      b.cyl(0.219, 0.16, 0.134, 12, W, 0, 1.173, -0.013);
      b.box(0.314, 0.026, 0.175, W, 0, 1.168, 0.182);
    },
    0,
    3,
  );
  extra(
    fixed,
    head,
    () => {
      b.box(0.066, 0.059, 0.03, cream, 0, 1.205, 0.177);
      b.box(0.028, 0.026, 0.01, "#e5643b", 0, 1.221, 0.196);
      b.cyl(0.025, 0.022, 0.021, 6, cream, 0, 1.307, -0.013);
    },
    0,
    3,
  );
  add(
    hair,
    head,
    () => {
      b.box(0.392, 0.263, 0.182, W, 0, 0.879, -0.111, { tx: 0.94 });
      for (const s of [-1, 1]) b.box(0.061, 0.26, 0.146, W, s * 0.175, 0.9, 0.049, { tx: 0.89 });
    },
    0,
    9,
  );
  if (guest)
    (guest.dress || (costume ? dressGuest : dressResident))(b, guest, (joint, fn, swing) => add(fixed, joint, fn, swing), {
      head,
      torso,
      leg,
      shin,
      arm,
      wrist,
    });
  const shape = b.geometry();
  shape.setAttribute("part", new THREE.BufferAttribute(Float32Array.from(part), 4));
  shape.computeVertexNormals();
  return shape;
}
function makePeople(guest = null, plain = false) {
  const shape = peopleShape(guest, plain);
  const batch = peopleBatch(shape, PEOPLE_MAT, guest ? 1 : MAXP, !!guest);
  // Each close-up mesh has one instance. Three r149 tests the geometry's
  // sphere, so track that one instance for both the main and mirror cameras.
  if (guest) {
    batch.mesh.frustumCulled = true;
    batch.mesh.geometry.boundingSphere = new THREE.Sphere();
  }
  return batch;
}
const people = makePeople();
people.ghosts = peopleBatch(people.shape, PEOPLE_FADE, GHOSTS, true);
people.plain = makePeople(null, true);
// Hair (fringe, bun, cap, bob), outfit (pocket, apron, jersey, bag), glasses.
people.styles = {
  tome: [0, 1, 1],
  nico: [2, 3, 0],
  ivo: [0, 3, 0],
  dudu: [2, 2, 0],
  zeca: [0, 2, 0],
  pina: [1, 0, 1],
  mino: [2, 2, 1],
  rosa: [1, 1, 0],
  ada: [3, 0, 1],
  theo: [0, 0, 1],
  kenji: [2, 2, 0],
  hana: [3, 2, 0],
  mika: [3, 3, 0],
};
ON.put.push(() => {
  for (const w of WALKERS) w.nap = 0;
});
const lin = h => rgbOf(h).map(v => SRGB_LUT[Math.round(v)]),
  any = (a, r) => lin(a[Math.floor(r() * a.length)]);
const route = pts => {
  const L = [0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return L;
};
function along(o, s) {
  const T = o.len[o.len.length - 1];
  s = ((s % T) + T) % T;
  let i = 0;
  while (o.len[i + 1] < s) i++;
  const a = o.pts[i],
    b = o.pts[(i + 1) % o.pts.length],
    u = (s - o.len[i]) / (o.len[i + 1] - o.len[i] || 1);
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])];
}
// The corners of a round walk. Keeping some way to the side of the line needs a wider or a tighter turn at every corner:
// two numbers per corner say where to, the third how sharp it is.
function cornersOf(pts) {
  const n = pts.length,
    dir = i => {
      const a = pts[(i + n) % n],
        b = pts[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
  return pts.map((_, i) => {
    const [ax, az] = dir(i - 1),
      [bx, bz] = dir(i),
      same = ax * bx + az * bz,
      k = 1 / Math.max(0.35, 1 + same);
    return [(az + bz) * k, -(ax + bx) * k, same < 0.5];
  });
}
function castPeople() {
  const r = mulberry32(77);
  WALKERS.forEach((w, i) => {
    const look = [
      any(["#f0c8a0", "#c98d5e", "#8a5a3a", "#e8b48a", "#5f3d28"], r),
      any(["#e0604f", "#3f8fc4", "#f0b83a", "#5fae6a", "#c96fa8", "#f4efe0", "#7a6fd0", "#2f4f7a"], r),
      any(["#33415e", "#5a4a3f", "#7a8aa0", "#2f2f38", "#a8835a"], r),
      any(["#2a1a14", "#5a3520", "#c99a4a", "#1c1c22", "#8a3f24", "#b8b4b0"], r),
    ],
      size = r(),
      F = Object.values(FRIENDS).find(F => F.w === w);
    w.look = F ? [F.skin, F.shirt, F.pants, F.hair].map(lin) : w.look || look;
    w.v = 0.75 + r() * 0.4;
    w.p = r() * 6;
    w.go = 0;
    w.wave = 0;
    w.side = (r() - 0.5) * 1.1;
    w.s = w.s || (size < 0.18 && !F && !w.keeper && !w.dance ? 0.72 + size * 0.5 : 0.92 + size * 0.22);
    w.dodge = 0;
    if (w.pts) {
      w.len = route(w.pts);
      w.d = w.from * w.len[w.len.length - 1];
      if (w.pts.length > 2) w.corners = cornersOf(w.pts);
    }
    w.w = i;
    // Keep the original random stream for routes, skin tones and pace.
    w.style = people.styles[F?.id] ||
      w.style || [Math.floor(hash2(i, 31) * 4), w.keeper ? 2 : [0, 2, 3][Math.floor(hash2(i, 43) * 3)], +(hash2(i, 57) < 0.22)];
    if (F) {
      w.friend = F.id;
      const costume = GUEST_LOOK[F.id];
      w.s = F.scale || w.s;
      w.width = costume?.width || 1;
      w.style = costume?.style || w.style;
      w.detailRange = costume ? 22 : LOW ? 7 : 13;
      w.detail = makePeople(F);
      w.gestureTime = w.right = w.left = 0;
    }
    w.phase = hash2(i, 72) * TAU;
    w.glance = 0;
  });
  maltaPeople.init();
  people.details = new Set([...WALKERS, ...maltaPeople.fixed].map(w => w.detail).filter(Boolean));
  people.batches = [people, people.plain, people.ghosts, ...people.details];
  // Reserve space for friends and performers even on a crowded night at the festa.
  const priority = w => (w.friend ? 2 : w.dance ? 1 : 0);
  people.order = [...WALKERS].sort((a, b) => priority(b) - priority(a));
}
const mtx = new THREE.Matrix4(),
  quat = new THREE.Quaternion(),
  UP = V3(0, 1, 0),
  tmp = V3(0, 0, 0),
  siz = V3(1, 1, 1),
  lampC = [0, 0, 0];

// ---------- walking ----------
// Where a walker is on the route, the way it goes there and how far the next sharp corner is.
const spot = { x: 0, z: 0, ry: 0, left: 0 };
function findSpot(w) {
  const { pts, len } = w,
    n = pts.length,
    total = len[n],
    s = ((w.d % total) + total) % total;
  let i = 0;
  while (len[i + 1] < s) i++;
  const a = pts[i],
    b = pts[(i + 1) % n],
    long = len[i + 1] - len[i] || 1,
    u = (s - len[i]) / long,
    dx = (b[0] - a[0]) / long,
    dz = (b[1] - a[1]) / long;
  // There and back on one line: whoever turns round stays on the same side of the street.
  if (n === 2 && w.leg !== undefined && w.leg !== i) {
    w.side = -w.side;
    w.side0 = w.side0 === undefined ? undefined : -w.side0;
    w.dodge = -w.dodge;
    // Nobody marches back at once: they stand and look around first, a couple for the same time.
    w.pause = w.mate?.pause > 0 ? w.mate.pause : 2 + 7 * Math.random();
  }
  w.leg = i;
  const side = (w.side + w.dodge) * w.dir + (w.gap ? closeUp(w) * (i ? -1 : 1) : 0),
    p = w.corners?.[i],
    q = w.corners?.[(i + 1) % n];
  spot.x = lerp(a[0], b[0], u) + side * (p ? lerp(p[0], q[0], u) : dz);
  spot.z = lerp(a[1], b[1], u) + side * (p ? lerp(p[1], q[1], u) : -dx);
  spot.ry = Math.atan2(dx * w.dir, dz * w.dir);
  const sharp = w.dir > 0 ? !q || q[2] : !p || p[2];
  spot.left = !sharp ? Infinity : w.dir > 0 ? len[i + 1] - s : s - len[i];
}
// Somebody in front of a vehicle that has waited for a while moves out of its way: {x, z, dx, dz}, its place and direction.
// rideAside (emma/rides.js) brings them back to the line of their walk.
function stepAside(w, v, dt) {
  w.side0 ??= w.side;
  findSpot(w);
  const same = v.dx * Math.sin(spot.ry) + v.dz * Math.cos(spot.ry);
  if (Math.abs(same) < 0.5) w.pause = 0; // their way leads across: they only have to go on
  else w.side = clamp(w.side + ((w.x - v.x) * v.dz - (w.z - v.z) * v.dx < 0 ? -2.6 : 2.6) * Math.sign(same) * dt, -1.9, 1.9);
}
// People keep a little distance. Two who meet step aside, to the right if they come straight at each other. Whoever
// comes up behind a slower walker waits, and where paths cross one lets the other pass. Somebody who already waits is
// walked round, so no two can block each other.
function giveWay(list) {
  for (const w of list) {
    if (!w.pts) continue;
    const s = Math.sin(w.ry),
      c = Math.cos(w.ry);
    w.wait = w.tight = false;
    w.step = 0;
    const far = w.mate ? 4.2 : 2.6;
    let met = null;
    for (const o of list) {
      const dx = o.x - w.x,
        dz = o.z - w.z;
      if (o === w || o === w.mate || dx > far || dx < -far || dz > far || dz < -far || Math.abs(o.y - w.y) > 1) continue;
      const ahead = dx * s + dz * c,
        left = dx * c - dz * s;
      if (ahead < 0 || Math.abs(left) > 1) continue;
      const same = s * Math.sin(o.ry) + c * Math.cos(o.ry); // 1 walks the same way, -1 comes towards us
      if (same < -0.3 && o.go > 0.2) w.tight = true;
      if (ahead > 2.6 || Math.abs(left) > 0.6) continue;
      if (o.go < 0.2) {
        w.tight = true;
        w.step = ahead < 1.6 ? (left > 0 ? -1.3 : 1.3) : w.step;
        // Somebody who rests at the end of a walk goes on in a moment.
        if (ahead > 0.35 && ahead < 0.8 && Math.abs(left) < 0.36 && (o.pause > 0 || o.turning)) w.wait = true;
      } else if (same < -0.3) {
        // Measured across the line between both ways of walking, so that both come to the same answer.
        const u = s - Math.sin(o.ry),
          v = c - Math.cos(o.ry);
        if (w.met !== o) w.past = dx * v - dz * u > -0.15 * Math.hypot(u, v) ? -1 : 1;
        w.met = met = o; // no second thoughts halfway
        w.step = w.past;
      } else if (ahead < 0.85 && (same > 0.5 || w.x > o.x)) w.wait = true;
    }
    w.met = met;
  }
}
// One step for somebody with a route. At a sharp corner and at the end of the street: slow down, turn on the spot, go on.
function walkOn(w, stop, dt) {
  const off = Math.abs(turnTo(w.ry, spot.ry));
  if (off > 0.95) w.turning = true;
  else if (off < 0.3) w.turning = false;
  if (w.pause > 0 && !(Math.abs(w.late) > 0.1) && !(Math.abs(w.mate?.late) > 0.1)) w.pause -= dt;
  const go = stop || w.wait || w.mate?.wait || w.turning || w.pause > 0 ? 0 : clamp(spot.left * 2, 0.3, 1);
  w.go += (go - w.go) * ease(6, dt);
  w.dodge += ((w.step || 0) * 0.3 - w.dodge) * ease(2.5, dt) * w.go; // only while walking, never sideways on the spot
  if (w.turning) return;
  w.d += w.v * w.dir * w.go * dt;
  // A couple walks side by side. Where somebody comes towards them, one falls in behind the other. At the end of the
  // walk they are together again.
  if (!w.gap) return;
  const back = (w.tight || w.mate.tight) && spot.left > 2 ? 0.75 : 0,
    haste = clamp(3 * (w.mate.d - back - w.d), -0.5, 0.5) * (w.mate.pause > 0 ? 1 : w.go);
  w.d += haste * dt;
  w.late = w.mate.d - w.d;
  w.haste = haste / w.v;
}
// How far the second of a couple has moved over to the line of the first: the more, the further behind, so that the
// distance between them stays the same.
function closeUp(w) {
  const late = clamp((w.late || 0) / Math.abs(w.gap), 0, 1);
  return w.gap * (1 - Math.sqrt(1 - late * late));
}
// The ground under both feet. The slope along the walk and the one across it tilt the whole figure's footing, not the body.
// Whoever steps aside turns a little that way instead of sliding there.
function headingOf(w, dt) {
  const dx = spot.x - w.x,
    dz = spot.z - w.z,
    way = Math.hypot(dx, dz) / (w.v * dt);
  if (!w.pts || !(w.go > 0.6 && way > 0.5 && way < 2)) return spot.ry;
  return spot.ry + clamp(turnTo(spot.ry, Math.atan2(dx, dz)), -0.45, 0.45);
}
function standOn(w, dt) {
  const { x, z } = w,
    s = Math.sin(w.ry),
    c = Math.cos(w.ry);
  if (w.seated) {
    w.y = w.top - 0.394 * w.s;
    return;
  }
  // Further away nobody sees whether the ground was looked up in this picture or a few pictures ago.
  if (w.away > 8 && w.y !== undefined && (people.frame + w.w) % (w.away > 24 ? 4 : 2)) return;
  const side = Math.abs(w.side + w.dodge) < 0.4 && !(Math.abs(w.late) > 0.2),
    known = w.ys && side,
    y = known ? heightAlong(w, 0) + (w.across || 0) * (w.side + w.dodge) : floorAt(x, z, (w.y ?? groundH(x, z)) + 0.3);
  w.y = w.pts && Math.abs(y - w.y) < 0.6 ? w.y + (y - w.y) * ease(14, dt) : y;
  // Look at the ground around the feet now and then, and only close by, where the feet can be seen.
  if (w.away < 20 && !w.up && (people.frame + w.w) % 4 === 0) {
    const e = 0.2,
      top = w.y + 0.2;
    w.slopeTo = known
      ? (heightAlong(w, 0.3) - heightAlong(w, -0.3)) / 0.6
      : (floorAt(x + s * e, z + c * e, top) - floorAt(x - s * e, z - c * e, top)) / (2 * e);
    w.acrossTo = (floorAt(x + c * e, z - s * e, top) - floorAt(x - c * e, z + s * e, top)) / (2 * e);
  }
  const k = ease(9, dt);
  w.slope = (w.slope || 0) + (clamp(w.slopeTo || 0, -0.4, 0.4) - (w.slope || 0)) * k;
  w.across = (w.across || 0) + (clamp(w.acrossTo || 0, -0.35, 0.35) - (w.across || 0)) * k;
}
// Heights sampled along a street when the route was chosen, `ahead` metres further on. They run on over steps like a ramp.
function heightAlong(w, ahead) {
  const long = w.len[1],
    s = ((w.d % (2 * long)) + 2 * long) % (2 * long),
    back = s > long,
    at = (clamp((back ? 2 * long - s : s) + (back ? -ahead : ahead), 0, long) / long) * (w.ys.length - 1),
    i = Math.min(Math.floor(at), w.ys.length - 2);
  return lerp(w.ys[i], w.ys[i + 1], at - i);
}
// How much of this person the picture shows: all of them, unless they hide Emma or the camera is about to go through them.
// Emma and the person are compared where the person stands. The nearer that is to the camera, the less room he takes up there.
const TALL = 1.36, // from the soles to the top of the hair, for somebody of normal size
  FAINT = 0.28;
function visibility(w, show) {
  if (TALK.on && (talk.who.walker === w || (w.friend && talk.who.name === FRIENDS[w.friend].name))) return 1;
  const p = RIG.position,
    eye = cam.position,
    dx = w.x - eye.x,
    dz = w.z - eye.z,
    ex = p.x - eye.x,
    ez = p.z - eye.z,
    reach = Math.hypot(ex, ez) || 0.01,
    ahead = (dx * ex + dz * ez) / reach,
    top = w.y + TALL * w.s;
  // Nobody walks through the picture during a dance, a song or the festa.
  if (show && !w.friend && w.away < 9 && ahead < reach) return 0;
  const close = Math.hypot(dx, dz);
  if (close < 0.55 && eye.y < top + 0.1 && eye.y > w.y - 0.1) return smooth(0.3, 0.55, close);
  const k = ahead / reach,
    more = w.seen < 1 ? 0.07 : 0; // whoever is faint stays so until they are clearly out of the way
  if (k < 0.05 || ahead > reach - 0.12 || Math.abs(dx * ez - dz * ex) / reach > 0.15 + 0.17 * k + more) return 1;
  // The part of Emma behind this body, in metres above his feet. His legs alone may be hidden.
  const from = (w.y - eye.y) / k + eye.y - p.y,
    to = (top - eye.y) / k + eye.y - p.y;
  return to > 0.52 - more && from < 1.05 + more ? FAINT : 1;
}

// ---------- drawing ----------
const footTone = new THREE.Color();
// The soft spot under a person. Beside a real shadow it only has to darken the ground right at the shoes.
function footShadow(w) {
  if (w.away > (w.seated ? 40 : 22) || w.up || (w.seated && !w.ledge) || footShadows.count >= MAXP) return;
  const { x, y, z } = w;
  if (w.seated) {
    mtx.scale(tmp.set(1.41, 1, 1.65));
    mtx.setPosition(x - 0.2 * Math.sin(w.ry), y + 0.394 * w.s + 0.014, z - 0.2 * Math.cos(w.ry));
  } else {
    if (w.casts) mtx.scale(tmp.set(0.76, 1, 0.8));
    mtx.setPosition(x, y + 0.028, z);
  }
  footShadows.setMatrixAt(footShadows.count, mtx);
  footShadows.setColorAt(footShadows.count++, footTone.setScalar(w.casts ? 0.62 : 1));
}
// Where the head turns when Emma is not close: ahead on the way, round about while resting, and to the company now and then.
function idleGaze(w, t) {
  const m = w.mate;
  if (m?.x !== undefined && Math.sin(t * 0.45 + w.phase) > 0.35)
    return clamp(turnTo(w.ry, Math.atan2(m.x - w.x, m.z - w.z)), -0.52, 0.52);
  return (w.pause > 0 || w.seated ? 0.45 : 0.12) * Math.sin(t * 0.88 + w.phase);
}
// Writes one person into place n of a drawing: where they stand, their outfit and what they do.
function drawPerson(w, batch, n, dt, t) {
  const { x, y, z, away } = w,
    I = batch.inst,
    p = RIG.position,
    party = fete.on && fete.step !== "speech",
    dancing = w.night && !calm && !TALK.on && !OPT.still,
    beat = t * 6.28 + w.phase,
    wide = w.s * (w.width || 1);
  mtx.compose(
    tmp.set(
      x - people.origin.x,
      y +
        (w.up || 0) +
        (dancing ? 0.085 * Math.abs(Math.sin(beat)) : 0) +
        (party && !calm ? Math.abs(Math.sin(t * 6.4 + w.p * 0.1)) * 0.09 : 0),
      z - people.origin.z,
    ),
    quat.setFromAxisAngle(UP, w.ry + (dancing ? 0.26 * Math.sin(beat) : 0)),
    siz.set(wide, w.s, wide),
  );
  mtx.elements[1] = (w.across || 0) * wide;
  mtx.elements[9] = (w.slope || 0) * wide;
  batch.mesh.setMatrixAt(n, mtx);
  batch.who[n] = w;
  if (batch === w.detail) {
    const sphere = batch.mesh.geometry.boundingSphere;
    sphere.center.set(0, 0.72, 0).applyMatrix4(mtx);
    sphere.radius = 1.05 * Math.max(siz.x, siz.y); // allow for hats, waves and swinging feet
  }
  footShadow(w);
  let openness = 1,
    breath = 0;
  // Only nearby walkers glance at Emma. Blink and breathe on individual clocks.
  if (calm || away > 14) {
    w.glance = 0;
  } else {
    const angle = turnTo(w.ry, Math.atan2(p.x - x, p.z - z));
    const attention = (1 - smooth(2.8, 5.5, away)) * (1 - smooth(1.25, 2.05, Math.abs(angle)));
    const gaze = lerp(idleGaze(w, t), clamp(angle, -0.52, 0.52), attention);
    w.glance += (gaze - w.glance) * ease(8, dt);
    const blink = (t + w.phase) % (3.4 + w.phase * 0.19);
    openness = 0.14 + 0.86 * smooth(0, 0.095, Math.abs(blink - 0.1));
    breath = 0.009 * Math.sin(t * 2.4 + w.phase);
    // Whoever tells the others something moves a hand with it, then listens for a while.
    if (w.chat || w.mate || w.trip || w.stall) w.right = maltaLife.gesture(w, t);
  }
  if (w.detail) gestureGuest(w, !calm && away < 9 && TALK.on && talk.who.name === FRIENDS[w.friend].name, dt);
  const [skin, shirt, pants, hair] = w.look,
    [cut, outfit, glasses] = w.style,
    light = (w.light ??= [-1, 0, 0]);
  // the lamps round somebody hardly change within a few steps
  if (light[0] < 0 || (people.frame + w.w) % 4 === 0) lampAt(x, y + 0.8, z, light);
  I.iSkin.setXYZW(n, skin[0], skin[1], skin[2], w.glance);
  I.iShirt.setXYZW(n, shirt[0], shirt[1], shirt[2], openness);
  I.iPants.setXYZW(n, pants[0], pants[1], pants[2], breath);
  I.iHair.setXYZW(n, hair[0], hair[1], hair[2], cut + 4 * outfit + 16 * glasses);
  I.iLamp.setXYZW(n, light[0], light[1], light[2], dancing ? 0.48 + 0.42 * Math.sin(beat) : w.left || 0);
  I.iWalk.setXYZ(
    n,
    dancing ? beat : w.p,
    w.seated ? -1 : dancing ? 0.43 : 1 + w.gait,
    Math.max(w.wave, dancing ? 0.6 - 0.34 * Math.sin(beat) : w.right || 0),
  );
  if (I.iSeen) I.iSeen.setX(n, w.seen);
}
// Friends close by have a drawing of their own. The others share two, one with all details and a plain one for those far
// away. In each of them the people whose shadow can fall into the picture come first, so that the sun only has to look at
// them. The same trick keeps the shadow of somebody who faded away.
const drawn = { near: [], nearDark: [], far: [], farDark: [], fading: [], gone: [] };
const listFor = w => {
  if (w.seen < 1) return w.seen > 0 ? drawn.fading : drawn.gone;
  // Whoever walks along at just this distance keeps one drawing.
  w.close = w.away < (LOW ? 12 : 18) + (w.close ? 1 : 0);
  if (w.close || w.dance) return w.casts ? drawn.near : drawn.nearDark;
  return w.casts ? drawn.far : drawn.farDark;
};
function drawPeople(dt, t) {
  // Everybody is placed from a point nearby. From the middle of the map the numbers of the graphics card
  // would only be good to 4 mm in Malta: sleeves and shirts would flicker through each other.
  people.origin.set(Math.round(RIG.position.x / 64) * 64, 0, Math.round(RIG.position.z / 64) * 64);
  for (const batch of people.details) batch.cast = batch.show = 0;
  for (const k in drawn) drawn[k].length = 0;
  footShadows.count = 0;
  for (const w of people.awake) {
    if (w.detail && w.away < w.detailRange) {
      w.detail.mesh.material = w.seen < 1 ? PEOPLE_FADE : PEOPLE_MAT;
      w.detail.cast = +w.casts;
      w.detail.show = +(w.seen > 0);
      drawPerson(w, w.detail, 0, dt, t);
    } else listFor(w).push(w);
  }
  fillBatch(people, drawn.near, drawn.nearDark, dt, t);
  fillBatch(people.plain, drawn.far, drawn.farDark, dt, t);
  fillBatch(people.ghosts, drawn.fading, drawn.gone, dt, t);
  people.cast = Math.min(MAXP, drawn.near.length);
  people.plain.cast = Math.min(MAXP, drawn.far.length);
  people.ghosts.show = Math.min(GHOSTS, drawn.fading.length);
  for (const batch of people.batches) {
    const m = batch.mesh;
    m.visible = batch.cast + batch.show > 0;
    if (!m.visible) continue;
    m.position.copy(people.origin);
    m.castShadow = batch.cast > 0;
    for (const list of [m.instanceMatrix, batch.row]) {
      list.updateRange.count = Math.max(batch.cast, batch.show) * (list === batch.row ? 24 : 16);
      list.needsUpdate = true;
    }
  }
  footShadows.instanceMatrix.needsUpdate = true;
  footShadows.instanceColor.needsUpdate = true;
}
function fillBatch(batch, first, second, dt, t) {
  const room = batch.mesh.instanceMatrix.count;
  let n = 0;
  for (const w of first) if (n < room) drawPerson(w, batch, n++, dt, t);
  for (const w of second) if (n < room) drawPerson(w, batch, n++, dt, t);
  batch.cast = batch.show = batch.mesh.count = n;
}
// Never 0 while somebody is to be seen: the game leaves out a mesh with nobody in it (see step).
ON.draw.push(() => {
  for (const batch of people.batches) batch.mesh.count = batch.cast || batch.show;
});

// ---------- every frame ----------
let talker = null,
  talkT = 0;
people.origin = V3(0, 0, 0);
people.awake = [];
people.riders = []; // in buses and on ships: malta/transit/ moves them
people.frame = 0;
function movePeople(dt, t) {
  const p = RIG.position,
    waving = action && action.label === "Wave",
    party = fete.on && fete.step !== "speech",
    show = dance.on || melody.on || song.on || fete.on,
    cx = cam.position.x - p.x,
    cz = cam.position.z - p.z,
    inMalta = p.x > 8000,
    // People further away than this throw no shadow into the picture. Phones only pay for the nearest.
    reach = !PICTURE.shadows ? 0 : LOW ? 12 : PICTURE.half * 1.42 + 4;
  let near = null,
    best = 3.2;
  if (++people.frame % 3 === 0) giveWay(people.awake);
  // Conversation and turning use the previous frame's visible group.
  const candidates = inMalta ? people.riders.concat(maltaPeople.select(dt)) : people.order;
  people.awake.length = 0;
  for (const w of candidates) {
    if (inMalta && w.friend && together.played(w.friend)) {
      w.seen = undefined;
      continue;
    }
    if (w.nap > 0) {
      w.nap -= dt;
      if (w.pts) w.d += w.v * w.dir * dt;
      continue;
    }
    if (w.still) {
      spot.x = w.still[0];
      spot.z = w.still[1];
      spot.ry = w.still[2];
    } else findSpot(w);
    const { x, z } = spot,
      dx = p.x - x,
      dz = p.z - z,
      d = (w.away = Math.hypot(dx, dz));
    if (d > RF * 0.55) {
      w.nap = Math.min(1, (d - RF * 0.55) / 30);
      w.seen = undefined;
      if (w.pts) w.d += w.v * w.dir * dt;
      continue;
    }
    if (people.awake.length >= MAXP + 12) break; // the close-up friends have a drawing of their own
    // Benches and chairs are only drawn close by. Whoever sits there comes and goes with them.
    if (w.top && !w.ledge && !w.rides && !chunkAt(x, z)?.near) {
      w.seen = undefined;
      continue;
    }
    people.awake.push(w);
    const heading = headingOf(w, dt);
    w.x = x;
    w.z = z;
    w.casts = d < reach;
    const toEmma = Math.atan2(dx, dz),
      ahead = d < 1.5 && Math.abs(turnTo(spot.ry, toEmma)) < 1.1,
      own = !w.pts || (TALK.on && talk.who.walker === w) || ahead || (talker === w && talkT > 0 && d < 2.2),
      stop = own || w.mate?.held;
    w.held = own;
    w.ry ??= spot.ry;
    if (w.pts) walkOn(w, stop, dt);
    else if (!w.trip) w.go += -w.go * ease(6, dt);
    const turned = turnTo(w.ry, stop && d < 2.6 && (!w.keeper || TALK.on && talk.who.walker === w) ? toEmma : w.pause > 0 ? w.ry : heading) * ease(7, dt),
      spin = clamp(turned, -4 * dt, 4 * dt),
      onSpot = Math.abs(spin) > 0.9 * dt && w.go < 0.6 ? 0.5 : 0; // small steps while turning
    w.ry += spin;
    w.gait = (w.gait || 0) + (Math.max(smooth(0.02, 0.25, w.go), onSpot) - (w.gait || 0)) * ease(10, dt);
    w.wave += (((waving && d < 7) || party ? 1 : 0) - w.wave) * ease(6, dt);
    // 10 pi: a whole number of turns for the legs as well as for the waving arm
    const steps = (PACES * w.v * Math.max(w.go + (w.haste || 0), onSpot)) / (w.s * (w.width || 1));
    w.p = (w.p + dt * Math.max(steps, w.wave > 0.1 ? 5 : 0)) % (5 * TAU);
    standOn(w, dt);
    const seen = visibility(w, show);
    w.seen = w.seen === undefined || Math.abs(seen - w.seen) < 0.02 ? seen : w.seen + (seen - w.seen) * ease(8, dt);
    if ((w.words || w.friend) && d < best && Math.abs(w.y - p.y) < 1.6) {
      // Prefer the person in front of Emma when two talk ranges overlap.
      const facing = (dx * cx + dz * cz) / Math.max(0.01, d * Math.hypot(cx, cz));
      const rank = inMalta ? d + 0.8 * (1 - clamp(facing, -1, 1)) : d;
      if (rank < best && (!inMalta || maltaPeople.canTalk(w))) {
        best = rank;
        near = w;
      }
    }
  }
  drawPeople(dt, t);
  people.local = inMalta ? near : null;
  callOut(near, dt);
  if (inMalta && talkT <= 0) maltaLife.overhear();
}
// Somebody nearby says a word to Emma, in a bubble over their head.
function callOut(near, dt) {
  const p = RIG.position;
  talkT -= dt;
  if (near && near !== talker && talkT < 1.2 && walked > 4 && !race.on && !TALK.on && !fete.on) {
    talker = near;
    talkT = 3.4;
    $("say").textContent = together.named(
      near.person
        ? maltaLife.greeting(near)
        : near.friend
          ? `${FRIENDS[near.friend].name}: ${QUESTS.callers.has(near.friend) ? "Emma! Got a minute?" : "Oi, Emma!"}`
          : near.words[(near.said = ((near.said ?? near.w) + 1) % near.words.length)],
    );
  } else if (!near && talkT < -0.5) talker = null;
  const say = $("say"),
    on = talker && talkT > 0 && Math.hypot(talker.x - p.x, talker.z - p.z) < 4;
  if (on) {
    tmp.set(talker.x, talker.y + 1.5, talker.z).project(cam);
    const half = say.offsetWidth / 2 + 12;
    say.style.transform = `translate(${clamp(((tmp.x + 1) / 2) * VW, half, VW - half)}px, ${clamp(((1 - tmp.y) / 2) * VH, 110, VH * 0.56)}px) translate(-50%, -100%)`;
  }
  say.classList.toggle("on", !!on && tmp.z < 1);
}
