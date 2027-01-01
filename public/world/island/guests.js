// Close-up costumes on the island's articulated walker rig. The style triples
// pick the nearest equivalent in the shared crowd mesh beyond 22 metres.
"use strict";
const GUEST_LOOK = {
  dion:   { style: [3, 2, 0], shoes: "#f5eddf", cuff: "#18764c", lips: "#b75361" },
  eric:   { style: [0, 3, 0], shoes: "#9c9da2", iris: "#6f97b8" },
  camilo: { style: [0, 0, 0], shoes: "#211f23", long: true },
  dani:   { style: [3, 0, 1], shoes: "#faf7ee", lips: "#ac535c", long: true },
  alessandro: { bald: true, bare: true, shorts: true, style: [0, 0, 0], shoes: "#99938a", cuff: "#1c1b20", iris: "#5b3a26", width: 1.15 },
  olivia: { style: [3, 0, 0], shoes: "#19181b", lips: "#b2424e" },
  yesir:  { style: [3, 3, 0], shoes: "#fff9eb", lips: "#ac444c", long: true },
  glenn:  { style: [2, 0, 1], shoes: "#29222b", long: true, width: 1.18 },
  keith:  { bald: true, style: [2, 0, 0], shoes: "#a17153", cuff: "#d7fff1" },
  daniela: { style: [3, 0, 0], shoes: "#f8e8db", lips: "#a34c47", long: true },
  diana:  { bare: true, style: [3, 0, 0], shoes: "#ce7941", lips: "#a94840" },
  epaminondas: { style: [2, 2, 0], shoes: "#794e3a", cuff: "#fffaf0" },
  samuel: { bare: true, style: [0, 0, 0], shoes: "#32282b", long: true, width: 1.1 },
  ryo:    { style: [0, 3, 0], shoes: "#eee9db", cuff: "#545461" },
};
// Play one short gesture on greeting, then ease both hands back down.
function gestureGuest(w, speaking, dt) {
  const t = w.gestureTime = speaking ? w.gestureTime + dt : 0;
  let right = 0, left = 0;
  if (speaking) {
    switch (w.friend) {
      case "tome": case "rosa": case "nico": left = t < 1.1 ? .62 : 0; break;
      case "dudu": case "kenji": case "zeca": right = left = t < .72 ? .89 : 0; break;
      case "camilo": // Two beats and a rest, repeated once.
        if (t < 3) {
          left = t % 1.5 < .4 ? .81 : 0;
          right = t % 1.5 >= .5 && t % 1.5 < .9 ? .81 : 0;
        }
        break;
      case "yesir": left = t < 2.2 ? .93 : 0; break; // Hold the phone out.
      case "dion": right = left = t < .9 ? 1 : 0; break;
      case "eric": right = t < 1.6 ? 1 : 0; break;
      case "dani": left = t < 1 ? .72 : 0; break;
      case "alessandro": left = t < 1.5 ? .84 : 0; right = t > 1.7 && t < 2.9 ? .5 : 0; break; // A wave, then a toast with the gelato.
      case "olivia": right = left = t < 1.5 ? .55 : 0; break;
      case "glenn": right = t < 1.3 ? .68 : 0; break; // Keep the cup level.
      case "keith": right = t < 1.7 ? .67 : 0; break;
      case "daniela": right = t < 2 ? 1 : 0; break;
      case "diana": left = t < 1.6 ? .92 : 0; right = t < .8 ? .55 : 0; break;
      case "epaminondas": right = t < .95 ? .96 : 0; break;
      case "samuel": left = t < 1.45 ? .76 : 0; break;
      case "ryo": right = t < 1.6 ? .82 + .1 * Math.sin(t * 7) : 0; break;
      default: right = t < 1.25 ? .74 : 0;
    }
  }
  const k = calm ? 1 : ease(9, dt);
  w.left += (left - w.left) * k;
  w.right += (right - w.right) * k;
}
// Colours that several guests wear.
const GUEST_INK = {
  gold: "#ffce61", silver: "#dfe6ed", black: "#242128", green: "#18764c", navy: "#183455",
  white: "#fffaf0", charcoal: "#322e39", blue: "#2865ad",
};
// Small things that several guests wear: chain, ring, beard and flower.
function guestTrinkets(b, hair) {
  const sides = [-1, 1];
  function necklace(y, col) {
    for (const s of sides) b.beam([s * .092, .821, .106], [0, y, .123], .007, col);
    b.box(.022, .029, .014, col, 0, y - .019, .124);
  }
  function ring(x, y, z, rx, ry, col) {
    const point = i => [x + rx * Math.sin(i * TAU / 10), y + ry * Math.cos(i * TAU / 10), z];
    for (let i = 0; i < 10; i++) b.beam(point(i), point(i + 1), .007, col);
  }
  function beard(depth) {
    b.blob(.117, depth, .077, hair, 0, .934 - depth, .091, { rough: .03 });
    for (const s of sides) {
      b.blob(.045, .069, .043, hair, s * .134, .969, .096, { rough: .03 });
      b.beam([s * .154, 1.012, .058], [s * .103, .915, .117], .029, hair);
      b.beam([s * .122, .918, .112], [s * .031, .917 - depth * .45, .143], .034, hair);
      b.beam([0, .993, .193], [s * .063, .973, .167], .011, hair);
    }
  }
  function flower(x, y, z, size, petals) {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      b.beam([x, y, z], [x + Math.sin(a) * size, y + Math.cos(a) * size, z], size * .26, petals);
    }
    b.blob(size * .38, size * .38, size * .3, GUEST_INK.gold, x, y, z + size * .25);
  }
  return { necklace, ring, beard, flower };
}
// Hair beyond the plain cap of it in the crowd figure. The avatars of the players (emma/avatars.js) wear the same.
const HAIR_SIDES = [-1, 1];
const parting = (b, hair) => {
  for (const s of HAIR_SIDES) b.beam([0, 1.221, .151], [s * .161, 1.119, .12], .036, hair);
};
const hairBack = (b, hair) => b.box(.356, .41, .137, hair, 0, .715, -.133, { tx: 1.08 });
function wavyHair(b, hair, curly) {
  hairBack(b, hair);
  parting(b, hair);
  for (const s of HAIR_SIDES) {
    b.blob(.099, .086, .084, hair, s * .099, 1.201, .103, { rough: .05 });
    const n = curly ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const x = s * (.174 + .024 * Math.sin(i * 2.7 + s)), y = 1.18 - i * .47 / n;
      b.blob(.078, curly ? .088 : .12, .111, hair, x, y, -.056);
      if (curly) b.blob(.054, .067, .068, hair, x, y + .03, .078);
    }
  }
}
function shortHair(b, hair, swept) {
  for (let i = -2; i <= 2; i++) {
    const y = 1.23 - Math.abs(i) * .024;
    b.blob(.073, swept ? .084 : .061, .081, hair, i * .06, y, .099, { rough: swept ? .2 : .06 });
    if (swept) {
      b.beam([i * .06, y, .133], [i * .06 + .039, y + .082, .047], .032, hair);
      b.blob(.064, .106, .068, hair, i * .069, .977, -.122);
    }
  }
}
const GUEST_HAIR = {
  crop: (b, hair) => shortHair(b, hair, false),
  spikes: (b, hair) => shortHair(b, hair, true),
  waves: (b, hair) => wavyHair(b, hair, false),
  curls: (b, hair) => wavyHair(b, hair, true),
  quiff(b, hair) {
    b.blob(.142, .085, .083, hair, .042, 1.213, .114);
    b.beam([.101, 1.239, .133], [-.164, 1.164, .148], .049, hair);
    b.beam([-.091, 1.212, .12], [-.206, 1.234, .105], .029, hair);
  },
  layers(b, hair) {
    parting(b, hair);
    for (const s of HAIR_SIDES) {
      b.blob(.114, .113, .085, hair, s * .112, 1.196, .091, { rough: .04 });
      b.blob(.053, .144, .089, hair, s * .16, 1.134, .064);
    }
  },
  long(b, hair) {
    hairBack(b, hair);
    parting(b, hair);
    for (const s of HAIR_SIDES) {
      b.beam([-.012, 1.223, .122], [s * .158, 1.14, .092], .058, hair);
      b.box(.065, .397, .169, hair, s * .176, .754, .013, { tx: .86 });
    }
  },
  ripples(b, hair, light = hair, lighter = hair) {
    for (let i = -2; i <= 2; i++) {
      const x = i * .071;
      b.blob(.089, .251, .084, hair, x, .889 + .03 * Math.cos(i * 3), -.132, { rough: .05 });
      b.beam([x, 1.014, -.207], [x + .019, .847, -.21], .008, light);
    }
    for (const s of HAIR_SIDES) {
      b.beam([s * .024, 1.237, .109], [s * .161, 1.171, .094], .051, hair);
      for (let i = 0; i < 5; i++) {
        const x = s * (.17 + .022 * Math.sin(i * 2.2)), y = 1.137 - i * .093;
        b.blob(.065, .118, .115, hair, x, y, .014, { rough: .044 });
        if (i) b.beam([x, y + .042, .119], [s * .186, y - .045, .099], .012, lighter);
      }
    }
  },
  puffs(b, hair) {
    for (const s of HAIR_SIDES) {
      for (let i = 0; i < 4; i++) {
        b.blob(.093, .096, .101, hair, s * (.172 + .016 * Math.cos(i * 3)), 1.191 - .086 * i, -.057);
        b.blob(.073, .073, .076, hair, s * .169, 1.165 - .077 * i, .059);
      }
      b.blob(.117, .091, .099, hair, s * .078, 1.218, .089);
    }
  },
};
// Glasses, hats and clothes that guests and avatars share
const GUEST_WEAR = {
  roundGlasses(b, ring, col) {
    for (const s of HAIR_SIDES) {
      ring(s * .078, 1.05, .213, .064, .057, col);
      b.beam([s * .142, 1.067, .213], [s * .192, 1.065, .034], .007, col);
    }
    b.beam([-.018, 1.062, .213], [.018, 1.062, .213], .007, col);
  },
  sunglasses(b, ring, col, lens, glint) {
    for (const s of HAIR_SIDES) {
      b.blob(.064, .05, .012, lens, s * .08, 1.052, .208, { rough: 0 });
      ring(s * .08, 1.052, .211, .064, .05, col);
      b.beam([s * .142, 1.069, .211], [s * .192, 1.06, .03], .006, col);
      b.beam([s * .08 - .031, 1.066, .22], [s * .08 - .017, 1.08, .22], .005, glint);
    }
    b.beam([-.018, 1.062, .217], [.018, 1.062, .217], .007, col);
  },
  topHat(b, brim, col) {
    b.cyl(.247, .249, .029, 16, brim, 0, 1.162, -.01);
    b.cyl(.193, .208, .219, 16, col, 0, 1.189, -.01);
    b.cyl(.198, .201, .054, 16, GUEST_INK.black, 0, 1.195, -.01);
  },
  crown(b, col, tip) {
    b.cyl(.189, .195, .052, 16, col, 0, 1.222, 0, { cap: false });
    b.cyl(.194, .194, .012, 16, tip, 0, 1.229, 0, { cap: false });
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5, x = Math.sin(a) * .177, z = Math.cos(a) * .177;
      b.cyl(.056, .005, .099, 5, col, x, 1.266, z, { cap: false });
      b.blob(.018, .022, .018, tip, x, 1.364, z);
    }
  },
  // The number 10, which reads correctly from both sides
  number(b, ring, col) {
    for (const s of HAIR_SIDES) {
      b.beam([s * .088, .818, .101], [0, .763, .106], .012, col);
      const z = s * .112;
      b.box(.017, .111, .01, col, -.049 * s, .607, z);
      b.beam([-.071 * s, .693, z], [-.049 * s, .712, z], .009, col);
      ring(.034 * s, .662, z, .036, .053, col);
    }
  },
  knit(b, col, rib) {
    b.cyl(.119, .11, .045, 14, col, 0, .81, 0);
    b.box(.329, .052, .232, col, 0, .488, 0);
    for (let i = -3; i <= 3; i++)
      for (const s of HAIR_SIDES) b.beam([i * .04, .544, s * .109], [i * .04, .807, s * .098], .006, rib);
  },
  openJacket(b, under, zip, lapel) {
    b.box(.127, .311, .014, under, 0, .51, .109, { tx: 1.28 });
    for (const s of HAIR_SIDES) {
      b.beam([s * .063, .513, .122], [s * .083, .822, .118], .006, zip);
      b.beam([s * .109, .827, .11], [s * .068, .691, .126], .023, lapel);
    }
  },
  blossoms(b, flower, front, back) {
    for (const s of HAIR_SIDES) {
      flower(s * .119, .71, .11, .032, front);
      flower(s * .075, .54, .113, .021, front);
      flower(s * .081, .662 + s * .063, -.11, .038, back);
    }
  },
  // A neck strap, silver camera body and a dark lens with a glint.
  camera(b, ring) {
    const { navy, black, silver } = GUEST_INK;
    for (const s of HAIR_SIDES) b.beam([s * .09, .824, .105], [s * .071, .641, .15], .009, navy);
    b.box(.177, .104, .076, black, 0, .577, .15);
    b.box(.181, .026, .078, silver, 0, .657, .15);
    b.box(.044, .025, .048, black, 0, .682, .16);
    b.blob(.051, .051, .03, navy, .008, .626, .187, { rough: 0 });
    ring(.008, .626, .201, .045, .045, silver);
    b.box(.021, .012, .008, "#9ad3df", -.009, .636, .214);
  },
  backpack(b) {
    const { blue, navy, white } = GUEST_INK;
    b.box(.298, .327, .143, blue, 0, .463, -.166, { tx: .91 });
    b.box(.245, .132, .052, "#4488cf", 0, .493, -.25);
    b.box(.223, .012, .012, navy, 0, .594, -.278);
    b.box(.041, .042, .011, white, 0, .68, -.238);
    for (const s of HAIR_SIDES) {
      b.beam([s * .116, .829, -.134], [s * .116, .829, .107], .019, blue);
      b.beam([s * .116, .829, .107], [s * .13, .595, .122], .02, blue);
      b.box(.046, .037, .025, navy, s * .13, .592, .135);
    }
  },
  scarf(b) {
    const red = "#b92d3a", navy = "#2e3550", ivory = "#fff1d3";
    b.box(.36, .102, .264, red, 0, .778, 0);
    b.box(.086, .233, .046, red, -.071, .57, .139);
    for (const x of [-.128, -.036, .067, .154]) b.box(.03, .103, .269, navy, x, .778, 0);
    for (const y of [.605, .706]) {
      b.box(.088, .034, .048, navy, -.071, y, .14);
      b.box(.088, .011, .049, ivory, -.071, y + .032, .14);
    }
    b.box(.361, .014, .273, ivory, 0, .825, 0);
  },
};
// Hair, hats and glasses.
function guestHead(b, { id, hair }, { ring, beard, flower }) {
  const { gold, silver, black, navy, white } = GUEST_INK, sides = [-1, 1];
  if (id === "glenn") {
    beard(.046);
    GUEST_WEAR.topHat(b, "#369551", "#16603f");
    b.box(.078, .046, .015, gold, 0, 1.199, .192);
    b.box(.052, .027, .017, black, 0, 1.209, .194);
    for (const x of [-.037, 0, .037]) b.blob(.025, .026, .015, "#67c863", x, x ? 1.307 : 1.34, .191);
    b.beam([0, 1.308, .194], [.017, 1.269, .196], .006, "#67c863");
    GUEST_WEAR.sunglasses(b, ring, gold, "#84374a", "#ef9b96");
    return;
  }
  if (id === "keith" || id === "epaminondas") {
    const skipper = id === "epaminondas";
    if (skipper) beard(.071);
    b.cyl(.217, skipper ? .25 : .16, .15, 14, skipper ? white : navy, 0, 1.166, -.018);
    b.box(.33, .026, .15, navy, 0, 1.158, .204);
    if (skipper) {
      b.cyl(.224, .233, .048, 14, navy, 0, 1.167, -.018);
      b.cyl(.236, .236, .011, 14, gold, 0, 1.212, -.018);
      ring(0, 1.265, .229, .018, .017, gold);
      b.box(.012, .039, .013, gold, 0, 1.214, .23);
      for (const s of sides) b.beam([0, 1.215, .23], [s * .035, 1.237, .23], .008, gold);
    } else {
      for (const s of sides) b.box(.023, .079, .11, hair, s * .171, 1.069, -.008);
      b.box(.1, .068, .022, white, 0, 1.2, .186);
      b.blob(.023, .023, .008, "#cf3846", 0, 1.234, .2, { rough: 0 });
      b.cyl(.021, .019, .014, 8, "#6991b8", 0, 1.316, -.018);
    }
    return;
  }
  if (id === "samuel" || id === "ryo") {
    const swept = id === "ryo";
    if (!swept) beard(.055);
    b.box(.081, .028, .014, "#70392e", 0, .935, .176, { tx: 1.14 });
    b.box(.072, .014, .014, white, 0, .948, .179);
    GUEST_HAIR[swept ? "spikes" : "crop"](b, hair);
    return;
  }
  if (id === "alessandro") {
    // Dark waves combed back from a high forehead, grey at the temples. The stubble lies close to the skin.
    const grey = "#7d7773", stubble = "#a58373";
    b.blob(.2, .139, .163, hair, 0, 1.155, -.06, { rough: .04 });
    b.blob(.191, .18, .113, hair, 0, 1.05, -.108, { rough: .04 });
    for (let i = -2; i <= 2; i++) {
      const x = i * .063, y = 1.243 - i * i * .011;
      b.blob(.056, .043, .092, hair, x + .008, y, .024 - Math.abs(i) * .008, { rough: .06 });
      b.beam([x - .018, y - .008, .1 - Math.abs(i) * .012], [x + .026, y + .034, .012], .019, hair);
    }
    for (const s of sides) {
      b.box(.036, .1, .084, grey, s * .17, 1.058, .018);
      b.blob(.036, .07, .07, hair, s * .174, 1.139, -.002, { rough: .05 });
      b.beam([s * .008, .983, .176], [s * .05, .975, .169], .006, "#96776a");
    }
    stubbleOn(b, stubble);
    return;
  }
  if (id === "diana") {
    GUEST_HAIR.puffs(b, hair);
    flower(-.181, 1.181, .16, .073, white);
    return;
  }
  if (id === "daniela") {
    GUEST_HAIR.ripples(b, hair, "#704733", "#79523d");
    return;
  }
  if (id === "eric") {
    b.box(.067, .027, .011, "#692532", 0, .936, .17, { tx: 1.1 });
    b.box(.053, .009, .012, "#fff5df", 0, .951, .173);
    GUEST_HAIR.quiff(b, hair);
    return;
  }
  GUEST_HAIR[{ camilo: "layers", olivia: "waves", yesir: "curls" }[id] || "long"](b, hair);
  for (const s of sides) {
    if (id === "camilo") b.box(.014, .048, .014, silver, s * .19, .954, .065);
    if (id === "dion") b.box(.021, .074, .022, gold, s * .19, .933, .107);
    if (id === "olivia") ring(s * .19, .952, .116, .033, .042, gold);
  }
  if (id === "dani") GUEST_WEAR.roundGlasses(b, ring, "#b48156");
  if (id === "dion") GUEST_WEAR.crown(b, "#423e41", silver);
}
// Stubble: the jaw of the head once more, a hair's breadth larger, from ear to ear and below the mouth.
function stubbleOn(b, col) {
  const [r, g, u] = rgbOf(col), first = b.n, turns = 14, rows = 4;
  b.room((turns + 1) * (rows + 1), turns * rows * 6);
  for (let i = 0; i <= turns; i++) {
    const a = (i / turns - .5) * 3.6, top = lerp(.945, 1.005, smooth(.3, 1.3, Math.abs(a)));
    for (let j = 0; j <= rows; j++) {
      const y = lerp(.872, top, j / rows), k = 1.022 * Math.sqrt(1 - ((y - 1.055) / .199) ** 2);
      b.v(Math.sin(a) * .19 * k, y, .012 + Math.cos(a) * .184 * k, r, g, u);
    }
  }
  for (let i = 0; i < turns; i++)
    for (let j = 0; j < rows; j++) {
      const p = first + i * (rows + 1) + j, q = p + rows + 1;
      b.t(p, q, p + 1);
      b.t(q, q + 1, p + 1);
    }
}
// A loose black shirt with a white print: zigzags, lattices and crosses, row above row all around the body. The print is made
// of flat strips on the sixteen columns of the cloth: four at the front and the back, two at each side, one on every corner.
function printedShirt(b, cloth, ink) {
  const RINGS = [[.392, .17, .121], [.47, .168, .119], [.53, .164, .116], [.72, .161, .109], [.786, .152, .101]],
    [r, g, u] = rgbOf(ink);
  tube(b, false, cloth, 0, 0, RINGS);
  const corner = (i, y) => {
    const n = Math.max(1, RINGS.findIndex(q => q[0] >= y)), [low, high] = [RINGS[n - 1], RINGS[n]],
      t = (y - low[0]) / (high[0] - low[0]), w = lerp(low[1], high[1], t), d = lerp(low[2], high[2], t),
      cut = .36 * Math.min(w, d), a = w - cut, c = d - cut, k = ((i % 16) + 16) % 16;
    if (k <= 4) return [lerp(-a, a, k / 4), d];
    if (k <= 7) return [w, lerp(c, -c, (k - 5) / 2)];
    if (k <= 12) return [lerp(a, -a, (k - 8) / 4), -d];
    return [-w, lerp(-c, c, (k - 13) / 2)];
  };
  // from (f, y) to (g, v) on column i; f and g run from 0 to 1 across it
  const line = (i, f, y, e, v, wide = .0042) => {
    const point = (t, h) => {
      const [x, z] = corner(i, h), [p, q] = corner(i + 1, h);
      return V3(lerp(x, p, t), h, lerp(z, q, t));
    };
    const one = point(f, y), two = point(e, v), out = point(1, y).sub(point(0, y)).cross(V3(0, 1, 0)).normalize(),
      side = two.clone().sub(one).cross(out).normalize().multiplyScalar(wide), first = b.n;
    out.multiplyScalar(.0025);
    b.room(4, 6);
    for (const [m, s] of [[one, 1], [two, 1], [two, -1], [one, -1]])
      b.v(m.x + out.x + side.x * s, m.y + out.y + side.y * s, m.z + out.z + side.z * s, r, g, u);
    b.t(first, first + 1, first + 2);
    b.t(first, first + 2, first + 3);
  };
  for (let i = 0; i < 16; i++) {
    for (const y of [.404, .548, .686]) {
      line(i, 0, y, .5, y + .022);
      line(i, .5, y + .022, 1, y);
    }
    for (const [low, high, shift] of [[.438, .534, 0], [.582, .672, 1], [.72, .78, 0]]) {
      const half = (low + high) / 2;
      if ((i + shift) % 2) { // a lattice with a cross of its own
        for (const [f, e] of [[.08, .5], [.5, .92]])
          for (const y of [low, high]) line(i, f, f < .2 ? half : y, e, f < .2 ? y : half);
        line(i, .5, half - .014, .5, half + .014);
      } else { // a cross between two posts
        line(i, .5, low, .5, high, .0055);
        line(i, .2, half, .8, half, .0055);
        for (const f of [.07, .93]) line(i, f, low, f, high);
      }
    }
  }
  for (const s of HAIR_SIDES) {
    b.beam([s * .094, .838, .07], [s * .018, .765, .117], .017, cloth); // the collar
    b.beam([s * .1, .842, .077], [s * .026, .76, .125], .004, ink);
  }
}
// Shirts, chains and what hangs in front of them.
function guestTorso(b, { id, shirt, skin }, { necklace, ring, flower }) {
  const { gold, silver, black, green, white, charcoal } = GUEST_INK, sides = [-1, 1];
  if (id === "glenn") {
    b.box(.332, .344, .238, charcoal, 0, .479, 0, { tx: .97, tz: .95 });
    b.box(.124, .332, .018, shirt, 0, .491, .119, { tx: 1.35 });
    for (const s of sides) {
      b.beam([s * .064, .491, .133], [s * .083, .817, .13], .005, silver);
      b.beam([s * .135, .799, .129], [s * .075, .705, .136], .026, "#484350");
      b.box(.021, .021, .011, silver, s * .123, .777, .155);
      b.box(.061, .018, .019, black, s * .114, .545, .123);
    }
  } else if (id === "keith") {
    b.box(.1, .074, .025, skin, 0, .759, .095, { tx: 1.5 });
    for (const s of sides) b.beam([s * .082, .818, .112], [s * .044, .755, .115], .022, "#87dfcd");
    GUEST_WEAR.blossoms(b, flower, white, "#a4edcc");
    GUEST_WEAR.camera(b, ring);
  } else if (id === "daniela") {
    GUEST_WEAR.knit(b, "#722534", "#ac4156");
  } else if (id === "diana") {
    b.box(.313, .117, .217, skin, 0, .714, 0);
    for (const s of sides) b.box(.038, .117, .226, shirt, s * .108, .715, 0);
    b.box(.426, .253, .306, shirt, 0, .319, 0, { tx: .76, tz: .74 });
    b.box(.429, .027, .309, white, 0, .321, 0, { tx: .98, tz: .98 });
    b.box(.332, .039, .234, white, 0, .563, 0);
    flower(.089, .581, .126, .038, "#f47c45");
    necklace(.764, gold);
  } else if (id === "epaminondas") {
    for (let i = 0; i < 4; i++) b.box(.324, .034, .225 - i * .004, white, 0, .53 + i * .074, 0);
    for (const s of sides) b.beam([s * .093, .82, .112], [0, .759, .127], .016, "#d4473f");
    b.beam([0, .766, .13], [.044, .669, .138], .02, "#d4473f");
  } else if (id === "samuel") {
    b.box(.168, .339, .018, white, 0, .478, .109, { tx: .72 });
    b.blob(.166, .107, .086, shirt, 0, .771, -.106, { rough: .025 });
    GUEST_WEAR.backpack(b);
    for (const s of sides) {
      b.beam([s * .084, .48, .12], [s * .062, .817, .119], .006, "#70727d");
      b.beam([s * .07, .804, .134], [s * .079, .691, .139], .006, white);
    }
  } else if (id === "ryo") {
    b.box(.345, .376, .245, shirt, 0, .453, 0, { tx: .95, tz: .92 });
    b.box(.349, .018, .248, "#50515b", 0, .461, 0);
    for (const s of sides) b.beam([-.124, .818, s * .119], [.151, .538, s * .132], .023, black);
    b.box(.047, .034, .014, silver, -.072, .752, .149);
    b.box(.172, .218, .099, black, .082, .505, -.161, { tx: .8 });
    b.box(.142, .013, .012, "#656373", .082, .63, -.213);
    b.box(.026, .039, .014, silver, .134, .609, -.217);
    b.box(.047, .051, .01, "#a46669", .092, .708, .121);
  } else if (id === "dion") {
    GUEST_WEAR.number(b, ring, green);
  } else if (id === "eric") {
    necklace(.755, silver);
    for (const s of sides) b.beam([.125, .827, s * .095], [-.122, .529, s * .138], .025, black);
    b.box(.175, .128, .078, black, -.092, .495, .134);
    b.box(.145, .009, .009, silver, -.092, .589, .176);
    b.box(.018, .026, .013, silver, -.15, .569, .18);
  } else if (id === "camilo") {
    necklace(.701, silver);
    b.box(.32, .043, .223, "#392822", 0, .495, 0);
  } else if (id === "dani") {
    b.box(.345, .177, .231, shirt, 0, .4, 0, { tx: .93 });
    GUEST_WEAR.scarf(b);
    for (const y of [.458, .57, .682]) b.box(.025, .025, .016, "#734736", .026, y, .117);
  } else if (id === "alessandro") {
    printedShirt(b, shirt, white);
  } else if (id === "olivia") {
    b.box(.16, .083, .198, skin, -.077, .744, 0);
    b.beam([-.154, .739, .104], [.065, .81, .103], .016, shirt);
    necklace(.765, gold);
    necklace(.697, gold);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      b.beam([0, .681, .136], [.038 * Math.sin(a), .681 + .038 * Math.cos(a), .136], .008, gold);
    }
  } else if (id === "yesir") {
    GUEST_WEAR.openJacket(b, black, gold, "#834735");
    necklace(.746, gold);
  }
}
// Sleeves, socks, bare knees and what they hold in their hands.
function guestLimbs(b, { id, shirt, skin }, attach, { leg, shin, arm, wrist }) {
  const { gold, silver, black, white, charcoal } = GUEST_INK, sides = [-1, 1];
  for (const s of sides) {
    const x = s * .195;
    if (id === "keith" || id === "epaminondas" || id === "ryo") {
      attach(arm, () => {
        const tee = id === "ryo";
        b.box(tee ? .128 : .112, .029, tee ? .162 : .151, GUEST_LOOK[id].cuff, x, tee ? .594 : .622, 0);
      }, -s);
    }
    if (id === "glenn" || id === "diana" || id === "ryo") {
      const cloth = id === "glenn" ? charcoal : id === "diana" ? skin : shirt;
      attach(arm, () => {
        if (id === "ryo") b.box(.124, .194, .158, cloth, x, .596, 0);
        else b.box(.11, .164, .147, cloth, x, .622, 0, { tx: .91, tz: .87 });
      }, -s);
    }
    if (id === "glenn" || id === "daniela") attach(wrist, () => {
      if (id === "glenn") b.box(.101, .149, .13, charcoal, x, .491, 0);
      b.box(.103, .032, .134, id === "glenn" ? black : "#722534", x, .493, 0);
    }, -s);
    if (id === "samuel" || id === "diana") {
      attach(shin, () => b.box(.113, .184, .123, skin, s * .076, .094, 0, { tx: 1.15, tz: 1.15 }), s);
      if (id === "samuel") attach(leg, () => b.box(.139, .048, .153, "#565966", s * .076, .254, 0), s);
      else attach(leg, () => b.box(.131, .084, .149, skin, s * .076, .246, 0), s);
    }
  }
  if (id === "alessandro") {
    for (const s of sides) {
      attach(leg, () => b.box(.139, .05, .155, "#2b87c8", s * .076, .245, 0), s);
      attach(arm, () => {
        const ring = (i, y) => [s * .195 + Math.sin(i * TAU / 8) * .053, y, Math.cos(i * TAU / 8) * .069];
        for (const y of [.655, .7])
          for (let i = 0; i < 8; i++) b.beam(ring(i, y + (i % 2) * .024), ring(i + 1, y + ((i + 1) % 2) * .024), .005, white);
      }, -s);
    }
    // A cone of pistachio gelato with whipped cream
    attach(wrist, () => {
      b.cyl(.01, .043, .121, 10, "#c98d4c", -.214, .42, .083);
      b.blob(.054, .034, .054, "#b3b35c", -.214, .552, .083, { rough: .012 });
      [[.043, .581], [.032, .607], [.018, .63]].forEach(([r, y]) => b.blob(r, .023, r, "#fff6e2", -.214, y, .083, { rough: .008 }));
    }, 1);
  }
  if (id === "glenn") attach(wrist, () => {
    b.cyl(.04, .053, .108, 10, "#ac492c", -.218, .417, .081);
    b.cyl(.055, .055, .013, 10, white, -.218, .525, .081);
    b.cyl(.046, .046, .006, 10, "#69392c", -.218, .538, .081);
  }, 1);
  if (id === "samuel") attach(wrist, () => {
    b.beam([-.176, .478, .055], [-.176, .413, .115], .018, skin);
    b.blob(.021, .021, .021, skin, -.176, .413, .115);
  }, 1);
  if (id === "daniela") attach(wrist, () => {
    b.box(.103, .012, .132, silver, .195, .483, 0);
    b.blob(.015, .015, .012, silver, .247, .468, .035);
    for (const s of sides) {
      b.beam([.195 + s * .014, .448, .022], [.195 + s * .044, .368, .022], .011, skin);
      b.box(.022, .012, .025, "#762639", .195 + s * .044, .366, .022);
    }
    b.box(.027, .01, .027, gold, .171, .41, .022);
  }, -1);
  if (id === "camilo") {
    for (const s of sides) {
      attach(leg, () => b.box(.012, .213, .043, "#d03936", s * .141, .25, 0), s);
      attach(shin, () => b.box(.012, .167, .043, "#d03936", s * .136, .091, 0), s);
    }
    attach(wrist, () => b.box(.104, .025, .131, black, .195, .508, 0), -1);
  }
  if (id === "eric") attach(wrist, () => {
    b.box(.082, .039, .092, black, -.195, .515, 0);
    b.box(.044, .044, .014, silver, -.195, .513, .049);
  }, 1);
  if (id === "yesir") attach(wrist, () => {
    b.box(.083, .147, .02, "#2a938b", -.201, .43, .077);
    b.box(.031, .032, .01, black, -.217, .537, .089);
    b.box(.013, .013, .01, silver, -.217, .547, .095);
  }, 1);
}
function dressGuest(b, F, attach, joints) {
  const trinkets = guestTrinkets(b, F.hair);
  attach(joints.head, () => guestHead(b, F, trinkets));
  attach(joints.torso, () => guestTorso(b, F, trinkets));
  guestLimbs(b, F, attach, joints);
}

// Personal details for the original islanders. Their cut, glasses and uniform
// still use the crowd pattern, so the silhouette survives the distance switch.
function dressResident(b, F, attach, { head, torso, wrist }) {
  const { id, shirt } = F, brass = "#f0ba52", ivory = "#fff7dd", blue = "#22588a", red = "#ca3935", ink = "#273443";
  const pair = [-1, 1];
  attach(head, () => {
    if (id === "tome") {
      b.cyl(.211, .204, .09, 12, ivory, 0, 1.18, -.005);
      b.cyl(.209, .214, .018, 12, red, 0, 1.192, -.005);
      for (let i = -1; i <= 1; i++) b.blob(.109, .112, .166, ivory, i * .112, 1.285, -.015);
    } else if (id === "kenji" || id === "theo") {
      for (const s of pair) {
        b.beam([s * .209, 1.074, 0], [s * .166, 1.26, 0], .018, ink);
        b.beam([s * .166, 1.26, 0], [0, 1.326, 0], .018, ink);
        b.blob(.052, .084, .079, ink, s * .204, 1.034, .015, { rough: 0 });
        b.blob(.024, .053, .049, id === "kenji" ? shirt : brass, s * .242, 1.034, .015, { rough: 0 });
      }
    } else if (["rosa", "hana", "mika", "pina"].includes(id)) {
      const petals = { rosa: red, hana: ivory, mika: "#ff8697", pina: "#84dce9" };
      for (let i = 0; i < 5; i++) {
        const a = TAU * i / 5;
        b.beam([.152, 1.153, .151], [.152 + .049 * Math.cos(a), 1.153 + .049 * Math.sin(a), .158], .017, petals[id]);
      }
      b.box(.036, .035, .017, brass, .152, 1.137, .177);
      for (const s of pair) b.box(.017, .036, .02, brass, s * .195, .968, .078);
    } else if (id === "ivo" || id === "mino") {
      b.cyl(.27, .268, .024, 16, ivory, 0, 1.159, 0);
      b.cyl(.21, .178, .159, 12, id === "ivo" ? "#e8b561" : ivory, 0, 1.18, 0);
      b.cyl(.212, .208, .036, 12, id === "ivo" ? "#356b49" : blue, 0, 1.186, 0);
    } else if (id === "zeca") {
      b.cyl(.209, .207, .046, 16, ivory, 0, 1.143, 0, { cap: false });
      b.cyl(.211, .209, .014, 16, red, 0, 1.162, 0, { cap: false });
    }
  });
  attach(torso, () => {
    if (id === "tome" || id === "rosa") {
      for (const s of pair) b.box(.021, .023, .01, brass, s * .07, .717, .119);
      for (let i = -1; i <= 1; i++) b.box(.012, .039, .009, i ? red : blue, .05 * i, .559, .136);
      b.box(.129, .132, .022, ivory, .115, .443, .14);
      for (const x of [.079, .097]) b.box(.008, .132, .005, red, x, .443, .153);
    } else if (id === "ivo" || id === "pina") {
      // Leather binocular straps with two brass lens rims.
      for (const s of pair) {
        b.beam([s * .092, .819, .108], [s * .044, .633, .15], .009, "#6e3c24");
        b.cyl(.044, .031, .118, 8, ink, s * .044, .564, .151);
        b.cyl(.045, .045, .019, 8, brass, s * .044, .564, .151);
      }
    } else if (id === "zeca" || id === "dudu") {
      b.box(.157, .124, .012, ivory, 0, .594, .116);
      b.box(.018, .081, .012, ink, 0, .611, .125);
      for (const s of pair) b.box(.052, .013, .014, ink, -.012, .646 + s * .036, .124);
    } else if (id === "ada" || id === "nico") {
      b.box(.087, .102, .018, ink, .078, .647, .118);
      b.box(.072, .065, .012, ivory, .078, .655, .132);
      b.box(.05, .014, .009, red, .078, .687, .141);
      b.box(.026, .036, .013, brass, .078, .732, .124);
    } else {
      for (const s of pair) b.beam([s * .098, .822, .106], [0, .748, .119], .009, id === "mino" ? red : brass);
      b.box(.036, .041, .012, ivory, 0, .716, .123);
    }
  });
  attach(wrist, () => {
    b.box(.086, .034, .096, ink, -.195, .523, 0);
    b.box(.014, .04, .042, brass, -.238, .521, 0);
  }, 1);
}
