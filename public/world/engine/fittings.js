// Fittings are authored in the packed model's local metres. Bake once per type,
// then reuse the same vertices in scenery chunks, traffic and moving props.
"use strict";
const islandDetails = (() => {
  const ink = "#223341", teal = "#087c79", cream = "#fff0cb", brass = "#e7ab42";
  const coral = "#dc5343", blue = "#225790", steel = "#9db0b5", plum = "#513142";
  const sides = [-1, 1], lit = { glow: NIGHT };
  // A small enamel lozenge. Faces follow the local panel, including its reverse.
  function diamond(b, x, y, z, r, color, side = 1) {
    const f = b.n, rgb = rgbOf(color);
    b.room(4, 6);
    for (const [u, v] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) b.v(x + u * r * side, y + r * v, z, ...rgb);
    b.t(f, f + 1, f + 2); b.t(f, f + 2, f + 3);
  }
  function route(b, x, y, z, width, side = 1) {
    const face = { ry: side < 0 ? Math.PI : 0 };
    b.pane(width, .06, cream, x, y - .03, z, face);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * width * .21;
      diamond(b, u, y, z + side * .005, .092, cream, side);
      diamond(b, u, y, z + side * .01, .053, i ? teal : coral, side);
    }
  }
  function busStop(b) {
    // Shared livery and stop diagram with the island bus.
    b.box(2.65, .074, 1.46, teal, 0, 2.225, 0);
    b.box(2.34, .28, .075, ink, 0, 1.894, .535);
    route(b, 0, 2.036, .578, 2.1);
    b.pane(.292, .15, teal, 1.15, 1.56, .574);
    for (let i = 0; i < 4; i++) {
      b.pane(.205 - .04 * (i % 2), .018, ink, 1.134, 1.332 + i * .056, .577);
      b.pane(.03, .032, coral, 1.26, 1.326 + i * .056, .577);
    }
    // Frosted safety band and sunset travel poster behind the shelter seat.
    for (let i = 0; i < 13; i++) b.pane(.115, .051, teal, (i - 6) * .163, 1.17, -.46);
    b.box(.74, 1.12, .058, ink, -.62, .716, -.452);
    b.pane(.66, 1.04, "#fac15d", -.62, .756, -.416);
    b.cyl(.04, .04, .014, 6, brass, -.62, 1.836, -.45);
    diamond(b, -.486, 1.5, -.41, .143, cream);
    for (const [x, y, r, color] of [[-.734, 1.16, .215, teal], [-.49, 1.07, .195, blue]]) diamond(b, x, y, -.404 + (color === blue ? .005 : 0), r, color);
    b.pane(.66, .218, ink, -.62, .756, -.39);
    b.pane(.4, .041, cream, -.67, .867, -.385);
    b.pane(.24, .019, cream, -.75, .817, -.385);
    for (const s of sides) {
      b.beam([s * 1.14, 1.74, .51], [s * 1.14, 2.16, .08], .027, teal);
      for (const z of [-.53, .51]) b.box(.135, .09, .135, ink, s * 1.145, 0, z);
    }
  }
  function vending(b) {
    // A citrus panel, product selectors, change tray and two banks of vents.
    b.box(.92, .292, .035, blue, 0, .508, .356);
    for (const [x, y, r, color] of [[-.231, .655, .125, cream], [-.231, .655, .096, brass], [-.12, .726, .048, "#8ed65c"]])
      diamond(b, x, y, color === cream ? .38 : .387, r, color);
    for (let i = 0; i < 4; i++) b.pane(.32 + .045 * i, .017, "#84d9e1", .168, .57 + i * .054, .382);
    for (let row = 0; row < 4; row++) {
      const y = .85 + row * .194;
      b.pane(.73, .045, ink, -.08, y, .432);
      for (let i = 0; i < 6; i++) b.pane(.065, .021, (i + row) % 5 ? "#52f5ca" : coral, -.38 + .12 * i, y + .012, .436, lit);
    }
    for (const s of sides) {
      for (let i = 0; i < 6; i++) b.pane(.47, .018, ink, .505 * s, .19 + .045 * i, -.05, { ry: s * Math.PI / 2 });
      for (const y of [.53, 1.53]) b.pane(.79, .052, blue, .506 * s, y, -.05, { ry: s * Math.PI / 2 });
    }
    b.box(.106, .034, .055, steel, .39, .96, .392);
    b.pane(.384, .024, cream, -.04, .438, .404, lit);
  }
  function kiosk(b) {
    b.box(1.97, .073, 1.08, brass, .01, 2.238, -.142);
    for (const s of sides) {
      b.beam([s * .85, 1.62, .31], [s * .85, 1.89, .71], .019, plum);
      b.box(.045, .83, .04, brass, s * .85, .111, .327);
      b.pane(.8, 1.28, cream, s * .927, .48, -.17, { ry: s * Math.PI / 2 });
      for (let i = 0; i < 6; i++) b.pane(.51 + .12 * (i % 2), .072, i === 5 ? coral : teal, s * .934, .65 + .157 * i, -.17, { ry: s * Math.PI / 2 });
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .23;
      for (const y of [.38, .72]) {
        b.pane(.16, .044, ink, x, y + .098, .398);
        b.pane(.11, .018, cream, x - .024, y + .058, .399);
        b.pane(.075, .022, ink, x - .036, y - .03, .399);
      }
    }
    b.box(1.78, .034, .092, brass, 0, .554, .373);
  }
  function bench(b) {
    // Curved iron supports, brass rivets and a maker's plate on the top slat.
    for (const s of sides) {
      const x = s * .72;
      b.beam([x, .13, .24], [x, .38, -.095], .022, ink);
      b.beam([x, .63, .19], [x, .46, .265], .018, ink);
      b.box(.063, .026, .396, "#985331", x, .671, .023);
      for (const z of [-.232, .252]) b.box(.101, .032, .094, ink, x, 0, z);
    }
    for (const x of [-.716, 0, .716]) {
      for (const z of [-.136, -.015, .109, .261]) b.floor(.021, .021, plum, x, .482, z);
    }
  }
  function planter(b) {
    for (const s of sides) {
      b.pane(1.35, .212, blue, 0, .187, s * .255, { ry: s < 0 ? Math.PI : 0 });
      for (let i = -4; i <= 4; i++) {
        diamond(b, i * .148, .292, s * .26, .069, cream, s);
        diamond(b, i * .148, .292, s * .265, .039, i % 2 ? teal : brass, s);
      }
    }
    b.box(1.424, .036, .54, teal, 0, .407, 0);
  }
  function lantern(b) {
    for (const s of sides) {
      diamond(b, 0, .268, s * .217, .118, plum, s);
      diamond(b, 0, .268, s * .221, .088, cream, s);
      diamond(b, 0, .268, s * .225, .048, coral, s);
    }
    b.cyl(.128, .128, .016, 10, brass, 0, .046, 0);
    b.cyl(.027, .013, .115, 6, "#bd2524", 0, -.115, 0);
  }
  function envelope(b, scale, y, z) {
    const w = scale, h = w * .62;
    b.pane(w, h, cream, 0, y, z);
    for (const s of sides) {
      b.beam([s * w * .5, y + h, z + .005], [0, y + h * .41, z + .005], w * .033, blue);
      b.beam([s * w * .5, y, z + .005], [s * w * .16, y + h * .5, z + .005], w * .021, blue);
    }
    diamond(b, 0, y + h * .45, z + .013, w * .102, coral);
  }
  function traffic(b, name) {
    const bus = name === "bus", hatch = name === "car_hatch";
    const z = bus ? .947 : hatch ? .599 : .649;
    for (const s of sides) {
      const side = { ry: s < 0 ? Math.PI : 0 };
      if (bus) {
        route(b, -1.49, .71, .922 * s, 1.88, s);
        for (let i = 0; i < 7; i++) b.pane(.427, .03, ink, -2.462, .405 + .066 * i, .921 * s, side);
        for (const x of [-.04, 2.22]) b.box(.571, .042, .116, brass, x, .284, s * .923);
        for (let i = -2; i <= 2; i++) b.pane(.123, .055, "#ffaf32", i * 1.21, 1.935, .91 * s, { ...side, glow: NIGHT });
      } else {
        b.pane(1.074, .035, ink, -.07, .289, s * (hatch ? .559 : .608), side);
        b.pane(.16, .035, "#ffa836", hatch ? .904 : 1.046, .562, s * (hatch ? .56 : .61), { ...side, glow: NIGHT });
        if (name === "taxi") diamond(b, .171, .423, .614 * s, .095, ink, s);
        // Paired blades slant along the windshield.
        const x = hatch ? .36 : .513;
        b.beam([x, .709, s * .36], [x - .091, .792, s * .075], .011, ink);
      }
      const y = bus ? .371 : hatch ? .24 : .248;
      for (const x of bus ? [-1.8, 1.57] : hatch ? [-.67, .66] : [-.8, .786]) {
        const r = bus ? .163 : .092;
        for (let i = 0; i < 5; i++) {
          const a = i * TAU / 5;
          diamond(b, x + r * .77 * Math.cos(a), y + r * .77 * Math.sin(a), z * s, r * .24, ink, s);
        }
        diamond(b, x, y, (z + .019) * s, r * .32, brass, s);
      }
    }
  }
  const fittings = {
    bus_stop: busStop, vending_machine: vending, kiosk, bench_city: bench, planter, paper_lantern: lantern,
    car_sedan: traffic, taxi: traffic, car_hatch: traffic, bus: traffic,
    mailbox_city(b) {
      envelope(b, .26, .622, .262);
      for (let i = 0; i < 3; i++) b.pane(.25, .013, cream, 0, .335 + .032 * i, .249);
    },
    mailbox_rural(b) {
      envelope(b, .105, .994, .258);
      b.beam([0, .689, 0], [0, .928, .203], .015, "#794224");
      b.box(.102, .05, .102, teal, 0, .81, 0);
    },
    news_box(b) {
      b.pane(.31, .038, coral, 0, .689, .235);
      b.pane(.251, .014, ink, -.032, .65, .235);
      for (let i = 0; i < 3; i++) b.pane(.22 - i * .025, .012, ink, -.03, .51 + i * .023, .235);
      b.box(.329, .023, .039, steel, 0, .352, .229);
    },
    lamp_modern(b) {
      for (const y of [.465, 1.605, 2.536]) b.cyl(.082, .082, .048, 8, brass, -.642, y, 0);
      for (const s of sides) {
        diamond(b, -.483, 2.305, s * .023, .092, cream, s);
        diamond(b, -.483, 2.305, s * .028, .053, brass, s);
        b.pane(.165, .033, cream, -.48, 2.131, .023 * s, { ry: s < 0 ? Math.PI : 0 });
      }
    },
    fence_wood(b) {
      for (const x of [-.958, .012, .973]) b.box(.105, .042, .104, "#79432c", x, .81, 0);
    },
    trash_bin(b) {
      b.box(.294, .152, .028, cream, 0, .296, .277);
      diamond(b, 0, .37, .297, .065, teal);
      for (const x of [-.111, .111]) b.pane(.02, .02, ink, x, .36, .296);
    },
    barrel(b) {
      for (const s of sides) {
        diamond(b, 0, .477, s * .303, .105, cream, s);
        diamond(b, 0, .477, s * .308, .075, blue, s);
        diamond(b, 0, .477, s * .312, .045, "#63cce1", s);
      }
    },
    ac_unit(b) {
      for (let i = 0; i < 3; i++) b.pane(.127, .012, ink, .355, .287 + i * .032, .37);
      for (const y of [.269, .433]) b.beam([.56, y, -.137], [.663, y, -.137], .027, brass);
      b.beam([.66, .25, -.137], [.66, .46, -.137], .029, ink);
    },
  };
  let scratch;
  function build(name) {
    const fn = fittings[name];
    if (!fn) return;
    const b = scratch ??= new Builder();
    b.reset(0, 0);
    fn(b, name);
    return { p: b.pos.slice(0, b.n * 3), col: b.col.slice(0, b.n * 4),
      sway: new Uint8Array(b.n), i: new Uint16Array(b.idx.subarray(0, b.ni)) };
  }
  return { build };
})();

// A stitched football. Truncating the twelve corners of an icosahedron gives
// twelve dark pentagons and twenty light hexagons. The inset leaves a seam.
function islandFootball(b) {
  const base = new THREE.IcosahedronGeometry(1, 0);
  const corners = new Map(), panels = [];
  for (let i = 0; i < base.attributes.position.count; i += 3) {
    const face = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(base.attributes.position, i + j));
    const hex = [];
    for (let j = 0; j < 3; j++) {
      const a = face[j], c = face[(j + 1) % 3];
      const p = a.clone().lerp(c, 1 / 3).normalize();
      const key = a.toArray().join();
      if (!corners.has(key)) corners.set(key, []);
      corners.get(key).push(p);
      hex.push(p, c.clone().lerp(a, 1 / 3).normalize());
    }
    panels.push(hex);
  }
  base.dispose();
  for (const panel of [...panels, ...corners.values()]) {
    const n = panel.length, center = panel.reduce((v, p) => v.add(p), new THREE.Vector3()).normalize();
    const u = panel[0].clone().sub(center), v = center.clone().cross(u);
    const angle = p => Math.atan2(v.dot(p), u.dot(p) - u.dot(center));
    const rgb = rgbOf(n === 5 ? "#182337" : "#fffae5");
    panel.sort((a, b) => angle(a) - angle(b));
    b.room(n * 2 + 1, n * 9);
    const f = b.v(...center.clone().multiplyScalar(.16).toArray(), ...rgb);
    for (const p of panel) {
      b.v(...p.clone().multiplyScalar(.15).toArray(), 80, 78, 82);
      b.v(...p.clone().lerp(center, .065).normalize().multiplyScalar(.155).toArray(), ...rgb);
    }
    for (let j = 0; j < n; j++) {
      const a = f + j * 2 + 1, c = f + (j + 1) % n * 2 + 1;
      b.t(f, a + 1, c + 1); b.t(a, c, a + 1); b.t(c, c + 1, a + 1);
    }
  }
}

function islandChest(b) {
  const brass = "#edb547", bronze = "#865131", walnut = "#542e25";
  b.box(.9, .42, .58, walnut);
  for (let j = 0; j < 3; j++) b.box(.91, .122, .596, j === 1 ? "#924628" : "#a45934", 0, .012 + j * .136, 0, { trim: 2 });
  for (const y of [.018, .371]) b.box(.928, .045, .61, bronze, 0, y, 0);
  b.box(.94, .26, .62, "#be7042", 0, .42, 0, { tx: .96, tz: .55 });
  b.box(.956, .034, .639, brass, 0, .42, 0);
  for (const x of [-.32, .32]) {
    b.box(.09, .42, .62, brass, x, 0, 0);
    b.box(.09, .268, .66, brass, x, .42, 0, { tz: .55 });
    for (const s of [-1, 1]) {
      for (const y of [.068, .348]) b.box(.03, .03, .014, bronze, x, y, s * .313);
    }
    b.box(.147, .066, .053, bronze, x, .386, -.318);
  }
  for (const s of [-1, 1]) {
    for (const z of [-.091, .091]) b.box(.058, .092, .038, bronze, s * .464, .186, z);
    b.box(.038, .031, .212, brass, s * .493, .19, 0);
  }
  b.box(.202, .217, .063, bronze, 0, .298, .313);
  b.box(.163, .181, .039, "#ffda69", 0, .317, .339);
  b.box(.049, .046, .014, walnut, 0, .41, .361);
  b.box(.034, .059, .014, walnut, 0, .357, .361, { tx: .55 });
}
function islandBounce(b) {
  b.cyl(.865, .946, .186, 20, "#263b59", 0, .012, 0);
  b.cyl(.951, .942, .054, 20, "#427be3", 0, .191, 0);
  b.cyl(.736, .734, .027, 20, "#112d3b", 0, .233, 0);
  for (let i = 0; i < 20; i++) {
    const a = TAU * i / 20, x = Math.sin(a), z = Math.cos(a);
    b.floor(.106, .157, i % 5 ? "#85d4f1" : "#ffd849", x * .83, .249, z * .83, { ry: a });
    if (i % 5 === 0) {
      b.box(.17, .2, .083, "#325eb3", x * .89, 0, z * .89, { ry: a });
      chevron(b, x * .36, .269, z * .36, a + Math.PI, .2, "#ffc93c");
    }
  }
}
function islandFruit(b) {
  b.blob(.2, .19, .2, "#ffdb3a", 0, 0, 0, { rough: .051, glow: NIGHT });
  b.cyl(.04, .018, .085, 6, "#746031", 0, .167, 0);
  for (const s of [-1, 1]) {
    const y = s < 0 ? .282 : .239, f = b.n;
    b.room(5, 12);
    b.v(0, .22, 0, 48, 107, 36);
    b.v(s * .094, y, s * .062, 113, 168, 44);
    b.v(s * .203, y + .018, 0, 150, 201, 61);
    b.v(s * .094, y, -s * .062, 45, 128, 56);
    b.v(s * .097, y + .036, 0, 184, 211, 73);
    for (let i = 0; i < 4; i++) b.t(f + i, f + (i + 1) % 4, f + 4);
    b.beam([0, .22, 0], [s * .097, y + .036, 0], .007, "#c2db69");
  }
}
function islandParcel(b) {
  b.box(.26, .264, .18, "#ba7842", 0, 0, 0, { tx: 1.04 });
  b.box(.273, .087, .19, "#fff1ce", 0, .114, 0);
  b.box(.283, .034, .2, "#f3bd71", 0, .252, 0);
  for (const s of [-1, 1]) {
    b.box(.025, .232, .196, "#9c4f39", s * .079, .024, 0);
    b.box(.036, .038, .205, "#f0bb44", s * .079, .209, 0);
    b.beam([s * .079, .283, 0], [s * .052, .37, 0], .012, "#804630");
    b.box(.052, .05, .011, "#bd4b35", 0, .134, s * .095);
  }
  b.box(.122, .027, .027, "#804630", 0, .36, 0);
}
