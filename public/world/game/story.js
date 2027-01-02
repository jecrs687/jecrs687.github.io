// The game on top of the world: the capybara friend, the errands and the arrows that lead to them, football, the arrow dance,
// deliveries, photos, fruit and saved progress. Stars, challenges, coins, combos and unlocks are in game/quests.js.
// Loaded before the picture; game/start.js calls gameSetup and gameStep.
"use strict";
const FESTA_HOST = "dani";
const POND = [-138, 12],
  SWIM = -0.88,
  SAVE = {
    friend: false,
    ride: 0,
    goals: 0,
    pao: 0,
    coffee: 0,
    chest: 0,
    best: 0,
    bestDance: 0,
    photos: [],
    fruit: [],
    pups: [0, 0, 0, 0, 0],
    done: [],
    hat: "yuzu",
    track: null,
    mute: false,
    medals: {},
    records: {},
    coins: [],
    combo: 0,
    stars: 0,
    told: [],
    trail: "none",
    sky: "auto",
    coat: "brown",
    v: 0,
    purse: 0,
    own: [],
    met: [],
    seen: ["hills"],
    at: [],
    name: "",
    fly: false,
    cave: 0,
    festa: 0,
    daily: "",
  };
const store = {
  load() {
    try {
      const s = JSON.parse(localStorage.getItem("emma-world") || "{}");
      for (const k in SAVE) if (typeof s[k] === typeof SAVE[k] || k === "track") SAVE[k] = s[k] ?? SAVE[k];
      if (s.gold === true && !s.v) SAVE.coat = "gold";
    } catch (e) {
      /* private mode: play without saving */
    }
    SAVE.pups = SAVE.pups.map(v => (v === 1 ? 0 : v));
    const n = SAVE.done.length;
    if (!SAVE.v && n) {
      // a save from before the festa: nothing that was won is taken away
      SAVE.fly = n >= 5;
      SAVE.own = Object.keys(OLDHATS).filter(k => SAVE.done.includes(OLDHATS[k]));
      SAVE.seen = PLACES.map(P => P.id);
      SAVE.met = [FESTA_HOST];
      if (SAVE.friend && !SAVE.done.includes("friend")) SAVE.done.push("friend");
      SAVE.medals = Object.fromEntries(Object.entries(SAVE.medals).map(([k, v]) => [k, Math.min(v, 2)]));
      SAVE.records = {};
      SAVE.track = null;
      SAVE.purse = Math.min(300, SAVE.coins.length);
      if (n > 11 || SAVE.trail !== "none") SAVE.own.push("t:" + SAVE.trail);
    }
    // Transfer the old host's introduction once, even if the player already met Dani.
    SAVE.met = [...new Set(SAVE.met.map(id => (id === "bia" ? FESTA_HOST : id)))];
    SAVE.done = SAVE.done.filter(id => GOALS.some(g => g.id === id));
    SAVE.v = 2;
  },
  save() {
    const p = RIG.position;
    if (
      ready &&
      p.x < 700 &&
      !quest.on &&
      !busy &&
      !DRIVE.now &&
      landDist(p.x, p.z) > 2 &&
      Math.abs(p.y - groundH(p.x, p.z)) < 0.8 &&
      !roomAt(p.x, p.z)
    )
      SAVE.at = [+p.x.toFixed(1), +p.z.toFixed(1), +rotY.toFixed(2)];
    try {
      localStorage.setItem("emma-world", JSON.stringify(SAVE));
    } catch (e) {
      /* same */
    }
  },
};
const OLDHATS = { flower: "photos", cap: "football", straw: "pups", phones: "dance", crown: "treasure" };
const seenPlace = id => SAVE.seen.includes(id),
  palName = () => SAVE.name || "your capybara";

// ---------- finding the way: paths, streets and crossings as a net of points ----------
const NAV = [
  [[-46, 0], [-36.6, 0], [-24, 0], [-19, 8], [-6, 7.6], [12, 7], [20, 3], [27, 0.4], [46, 0]],
  [[-6, 7.6], [0, 2.4], [3, 1], [3, -9]], [[12, 7], [3, 1], [10.9, -2], [10.9, -12], [12, -18], [12, -24], [4.8, -22.6]],
  [[12, -24], [12.05, -30], [12.05, -35.6], [2, -35.8], [2, -47], [10, -62], [18, -86]],
  [[12, 7], [14.6, 9.6], [12.6, 14], [12, 24], [16.8, 25.9], [30, 26]],
  [[75, 4], [101, 3], [118, 4], [146, 4], [156, 4], [155.6, 7]], [[101, 3], [101.8, 1], [101.8, -2.6]],
  [[101, 3], [103, 6], [103, 11]], [[118, 4], [118.6, 20]], [[118, 4], [119.2, -5.5]], [[-126, 8], [-131, 13.4]],
  [[-112, 2], [-112, -4]], [[70, -42], [70, -53]], [[-112, 24], [-116.2, 23.8]], [[-112, 24], [-116, 20]],
];
const NODES = [],
  EDGES = [];
function netUp() {
  const id = ([x, z]) => {
    let i = NODES.findIndex(n => Math.hypot(n.x - x, n.z - z) < 0.6);
    if (i < 0) i = NODES.push({ x, z, to: [] }) - 1;
    return i;
  };
  for (const l of [...PATHS.map(p => p.pts), ...NAV])
    for (let i = 1; i < l.length; i++) {
      const a = id(l[i - 1]),
        b = id(l[i]),
        d = Math.hypot(NODES[a].x - NODES[b].x, NODES[a].z - NODES[b].z);
      NODES[a].to.push([b, d]);
      NODES[b].to.push([a, d]);
      EDGES.push([a, b]);
    }
}
const roomAt = (x, z) =>
  ROOMS.find(r => {
    const dx = x - r.x,
      dz = z - r.z;
    return Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d;
  });
const levelAt = (x, z) => (landDist(x, z) < 0 ? null : floorAt(x, z, 9)),
  step2 = (a, b) => (a === null || b === null ? 0 : Math.abs(a - b)); // the sea has no level: a capybara just swims
const onNet = (x, z) => {
  const here = roomAt(x, z),
    level = levelAt(x, z);
  let best = null;
  for (const [a, b] of EDGES) {
    const A = NODES[a],
      B = NODES[b],
      dx = B.x - A.x,
      dz = B.z - A.z,
      L = Math.hypot(dx, dz),
      u = clamp(((x - A.x) * dx + (z - A.z) * dz) / (L * L), 0, 1),
      d = Math.hypot(x - A.x - dx * u, z - A.z - dz * u);
    if ((best && d >= best.score) || roomAt(A.x + dx * u, A.z + dz * u) !== here) continue;
    const score = d + Math.max(0, step2(levelAt(A.x + dx * u, A.z + dz * u), level) - 0.3) * 8;
    if (!best || score < best.score)
      best = {
        d,
        score,
        x: A.x + dx * u,
        z: A.z + dz * u,
        ends: [[a, u * L], [b, (1 - u) * L]],
        edge: a + "," + b,
        u: u * L,
      };
  }
  return best;
};
function wayTo(ax, az, bx, bz) {
  const far = Math.hypot(ax - bx, az - bz),
    s = onNet(ax, az),
    e = onNet(bx, bz);
  if (roomAt(ax, az) === roomAt(bx, bz) && step2(levelAt(ax, az), levelAt(bx, bz)) < 1.3 && (far < 9 || far < s.d + e.d))
    return [[ax, az], [bx, bz]];
  if (s.edge === e.edge)
    return [[ax, az], [s.x, s.z], [e.x, e.z], [bx, bz]];
  const D = NODES.map(() => 1e9),
    from = [],
    left = new Set(NODES.keys());
  for (const [n, d] of s.ends) D[n] = d;
  while (left.size) {
    let k = -1;
    for (const n of left) if (k < 0 || D[n] < D[k]) k = n;
    left.delete(k);
    for (const [n, d] of NODES[k].to)
      if (D[k] + d < D[n]) {
        D[n] = D[k] + d;
        from[n] = k;
      }
  }
  let k = D[e.ends[0][0]] + e.ends[0][1] < D[e.ends[1][0]] + e.ends[1][1] ? e.ends[0][0] : e.ends[1][0];
  const out = [[bx, bz], [e.x, e.z]];
  while (k !== undefined) {
    out.push([NODES[k].x, NODES[k].z]);
    k = from[k];
  }
  out.push([s.x, s.z]);
  if (s.d > 1.6) out.push([ax, az]);
  return out.reverse();
}
const wayLength = w => w.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0), 0);

// ---------- where the game's things are ----------
const FRUIT = [
  [-112, 16], [-121, 20], [-100.6, 29], [-116, -2], [-104, -13.6], [-123, -6], [-133, 3], [-145, 14.6], [-141.4, 27], [-147, 33],
  [-148, -7], [-152, -13.6], [-91, 11], [-126, 41], [-78, 10], [-64.6, 18], [-61, 34], [-56, 56], [-58, -10], [-30, 0],
  [-9, 8.6], [-36, 24.8], [0, 24.6], [2, -6.6], [15.6, 10], [34.6, -7], [-19.6, -13.6], [12.05, -35.6], [54, 6], [68, -20],
  [70, -53], [84, 6.4], [98.4, 1.2], [103, 11], [119, 20], [114.6, -12], [140, 3], [150, 4], [155, 9.4], [20, -87], [15.5, -93],
  [-20, 88], [44, 70], [-84, -66], [-105, -17, 2.4], [-6.8, 12.2, 2.4], [122, 21.5, 2.4],
];
const BOUNCE = [[-105, -17], [-6.8, 12.2], [122, 21.5]],
  PADS = [[-92, 17, 2], [-63, 4.6, 1.8], [-41, 0.3, 1.57], [50, 1.2, 1.2], [71, 6, 1.95], [92, 4, 1.57], [130, 4, 1.57]],
  LOST = [[-88, -11], [-33, -25], [23.4, 34], [115, 22.4], [-20, 93]],
  HOMES = [[-129.6, 11, 1], [-131, 9.4, 2], [-129, 16.6, -1], [-145.4, 9, 0.6], [-137, 20.4, 3]],
  CHEST = [20.5, -93];
// deliveries, each with its own trouble: `warm` seconds before it goes cold, or `spill` when Emma bumps, jumps or dashes
const ITEMS = {
  pao: {
    name: "pão de queijo",
    from: [-116.2, 23.9],
    to: [30, 26.6],
    who: "tome",
    warm: 60,
    got: "Three warm ones for the crane team in the city. They go cold in a minute, so take something fast!",
    lost: "They went cold. Tomé always has more.",
    thanks: "Still warm! You saved lunch. See you tonight!",
    by: { name: "Crane team", skin: "#c98d5e", shirt: "#f0b83a", hair: "#2a1a14" },
  },
  coffee: {
    name: "coffee",
    from: [1.6, -9],
    to: [5, -22.6],
    who: "rosa",
    spill: true,
    got: "It is full to the top. No jumps, no dashes, no bumps!",
    lost: "All spilled. Rosa will pour another one.",
    thanks: "Not a drop missing! Now the bus can be as late as it likes.",
    by: { name: "Bus stop", skin: "#8a5a3a", shirt: "#7a6fd0", hair: "#1c1c22" },
  },
};
const PHOTOS = { fountain: [-13, 4.4], crossing: [118, 4], lookout: [-151.4, -14], lighthouse: [-57, 55.6] };
const nearestOf = (list, p) =>
  list.reduce((b, q) => {
    const d = Math.hypot(q[0] - p.x, q[1] - p.z);
    return !b || d < b.d ? { d, q } : b;
  }, null)?.q || null;
const SELFIES = {
    fountain: "the fountain",
    crossing: "the Tokyo crossing",
    lookout: "the lookout",
    lighthouse: "the lighthouse",
  },
  nearestPhoto = p =>
    Object.keys(PHOTOS)
      .filter(k => !SAVE.photos.includes(k))
      .sort((a, b) => Math.hypot(PHOTOS[a][0] - p.x, PHOTOS[a][1] - p.z) - Math.hypot(PHOTOS[b][0] - p.x, PHOTOS[b][1] - p.z))[0];
const CAVE = [-136.4, -26.8],
  YUZUS = 15;

// ---------- the people of the festa: where they stand, how they look, and what they say when all is done ----------
const FRIENDS = {
  tome: {
    name: "Tomé",
    at: [-119.4, 23, 1.4],
    skin: "#8a5a3a",
    shirt: "#f4efe0",
    pants: "#5a4a3f",
    hair: "#b8b4b0",
    pitch: 0.85,
    end: ["Tonight I bake two hundred. One hundred are for me."],
  },
  nico: {
    name: "Nico",
    at: [-104.8, 28.2, -2.2],
    skin: "#e8b48a",
    shirt: "#2fa866",
    pants: "#33415e",
    hair: "#c99a4a",
    pitch: 1,
    end: [],
  },
  ivo: {
    name: "Ivo",
    at: [-128.6, 8.8, 0.9],
    skin: "#5f3d28",
    shirt: "#5fae6a",
    pants: "#a8835a",
    hair: "#1c1c22",
    pitch: 0.95,
    end: ["The capybaras are combing their hair for tonight. It takes all day."],
  },
  dudu: {
    name: "Dudu",
    at: [-110.2, -10.6, 0.6],
    skin: "#c98d5e",
    shirt: "#ffd23f",
    pants: "#2f6fae",
    hair: "#5a3520",
    pitch: 1.05,
    end: ["I let you win. Do not ask me to prove it."],
  },
  zeca: {
    name: "Zeca",
    at: null,
    skin: "#8a5a3a",
    shirt: "#e0604f",
    pants: "#2f2f38",
    hair: "#1c1c22",
    pitch: 1.1,
    end: ["Best of three? Best of thirty?"],
  },
  pina: {
    name: "Pina",
    at: [-149.6, -10.6, 2.4],
    skin: "#f0c8a0",
    shirt: "#7a6fd0",
    pants: "#7a8aa0",
    hair: "#b8b4b0",
    pitch: 0.9,
    end: ["From up here you can count the lights coming home."],
  },
  mino: {
    name: "Mino",
    at: [-114.4, 75.6, 0],
    y: 0.85,
    skin: "#e8b48a",
    shirt: "#3f8fc4",
    pants: "#f4efe0",
    hair: "#b8b4b0",
    pitch: 0.8,
    end: ["Shh, the fish are thinking."],
  },
  rosa: {
    name: "Rosa",
    at: [-1.04, -11.4, 0],
    scale: 1.2,
    skin: "#c98d5e",
    shirt: "#8a5a34",
    pants: "#2f2f38",
    hair: "#8a3f24",
    pitch: 1.1,
    end: ["Your usual? It is going cold already."],
  },
  ada: {
    name: "Ada",
    at: [58.6, -7.4, -2.2],
    skin: "#5f3d28",
    shirt: "#f0b83a",
    pants: "#33415e",
    hair: "#2a1a14",
    pitch: 1,
    end: ["It passed all the tests. Then I tested it."],
  },
  theo: {
    name: "Theo",
    at: [-13.2, 8.9, 3.6],
    skin: "#f0c8a0",
    shirt: "#2f2f38",
    pants: "#33415e",
    hair: "#5a3520",
    pitch: 0.9,
    end: ["This one is called Compile Error. It never ends."],
  },
  kenji: {
    name: "Kenji",
    at: [118.4, -8.2, 1.2],
    skin: "#e8b48a",
    shirt: "#4fe3ff",
    pants: "#2f2f38",
    hair: "#1c1c22",
    pitch: 1.05,
    end: ["My knees remember you."],
  },
  hana: {
    name: "Hana",
    at: [104.3, -1.5, 0.1],
    skin: "#f0c8a0",
    shirt: "#ff6fb5",
    pants: "#33415e",
    hair: "#1c1c22",
    pitch: 1.3,
    end: ["One more song? There is always one more song."],
  },
  mika: {
    name: "Mika",
    at: [156.2, 8.6, 3.4],
    y: 3,
    skin: "#e8b48a",
    shirt: "#fffdf4",
    pants: "#c8322f",
    hair: "#1c1c22",
    pitch: 1.2,
    end: ["Listen. You can hear the petals."],
  },
  // The six guest designs share the island rig. Their quest IDs stay stable across saves.
  dion: {
    name: "Dion",
    at: [-106.8, -12, -0.6],
    skin: "#efc3a3",
    shirt: "#f8c91c",
    pants: "#8fb0d0",
    hair: "#3e281f",
    pitch: 1.08,
    scale: 0.97,
    end: ["I heard the net sing all the way from the touchline."],
  },
  eric: {
    name: "Eric",
    at: [22, -20, -0.7],
    skin: "#f1bf9f",
    shirt: "#f3f1ec",
    pants: "#54779f",
    hair: "#a67c4c",
    pitch: 0.94,
    scale: 1.06,
    end: ["You looked tiny from down here. Then the whole roof lit up!"],
  },
  camilo: {
    name: "Camilo",
    at: [55, -4.4, 1.3],
    skin: "#e6b58e",
    shirt: "#4d3a30",
    pants: "#1d1c20",
    hair: "#15110f",
    pitch: 1,
    scale: 1.02,
    end: ["I counted every landing. You found the rhythm."],
  },
  dani: {
    name: "Dani",
    at: [-114.5, 27, 0.6],
    skin: "#f2cbae",
    shirt: "#c9ab84",
    pants: "#26262c",
    hair: "#2b1d18",
    pitch: 1.12,
    scale: 0.95,
    end: ["All five asleep in a heap. I counted the little noses twice."],
  },
  // Emma's dad. Like the seven further down he points to a light of somebody else.
  alessandro: {
    name: "Alessandro",
    at: [-118.2, 26.4, 0.9],
    skin: "#efb496",
    shirt: "#1c1b20",
    pants: "#3196d8",
    hair: "#25211f",
    pitch: 0.84,
    scale: 1.04,
    tip: "coffee",
    intro: "Ciao, Emma! It’s Dad. Rosa has a coffee ready for somebody at the bus stop. Will you take it there while it’s hot?",
    end: ["Still hot when it got there? Bravo! Come on, the gelato is on me."],
  },
  olivia: {
    name: "Olivia",
    at: [-5.2, 5.3, -2.1],
    skin: "#dca67d",
    shirt: "#1b191d",
    pants: "#7fa3c8",
    hair: "#17100f",
    pitch: 1.04,
    scale: 1,
    end: ["My shoes are still full of coins. You can hear me coming!"],
  },
  yesir: {
    name: "Yesir (Susu)",
    at: [89, 6.3, -1.9],
    skin: "#ecbd98",
    shirt: "#5b2f25",
    pants: "#2b292d",
    hair: "#4a2a1e",
    pitch: 1.18,
    scale: 0.95,
    end: ["I put the four prints together. The whole island fits in one frame."],
  },
  // These seven, and Alessandro above, give directions without taking over a light from its original host.
  glenn: {
    name: "Glenn",
    at: [-5, -5, 0.6],
    skin: "#e7ac88",
    shirt: "#ba542e",
    pants: "#252733",
    hair: "#332222",
    pitch: 0.88,
    scale: 1.02,
    tip: "fruit",
    intro: "In Malta I’m usually the first to call a toast. Dani’s making yuzu lemonade for the festa. Help me fill the pitcher?",
    end: ["To Emma! And to whoever squeezed all that yuzu. My hands are still sticky."],
  },
  keith: {
    name: "Keith",
    at: [110, 6.1, 1.8],
    skin: "#dfa477",
    shirt: "#45b3af",
    pants: "#34435d",
    hair: "#422b25",
    pitch: 0.97,
    scale: 1,
    tip: "photos",
    intro:
      "Merħba! That’s how we say welcome in Malta. Here I say はい、チーズ！ It’s Japanese for “say cheese!” Susu needs four photos.",
    end: ["Four perfect shots! You even caught my hat before the wind took it."],
  },
  daniela: {
    name: "Daniela",
    at: [126, 6, -1.9],
    skin: "#f3c2a2",
    shirt: "#983346",
    pants: "#302735",
    hair: "#58372b",
    pitch: 1.22,
    scale: 0.98,
    tip: "dance",
    intro: "I taught Kenji a dance from Romania. He taught me how to trip over an arrow. Want to see who’s got better moves?",
    end: ["You beat the machine! Quick, strike a pose. Two fingers up!"],
  },
  diana: {
    name: "Diana",
    at: [-146, -9, 1.2],
    skin: "#c98d62",
    shirt: "#ffc641",
    pants: "#bd5b39",
    hair: "#261c26",
    pitch: 1.11,
    scale: 0.96,
    tip: "look",
    intro:
      "See the petals blowing uphill? I followed them to Pina’s lookout. Something up there shines brighter than the flowers.",
    end: ["I can see the whole garden from up there. Even my tiny patch of yellow daisies."],
  },
  epaminondas: {
    name: "Epaminondas",
    at: [-137, 16, 1.9],
    skin: "#c5885d",
    shirt: "#17395f",
    pants: "#31405a",
    hair: "#aaa8a3",
    pitch: 0.8,
    scale: 1.07,
    tip: "treasure",
    intro: "I’ve sailed every inch of this coast. Mino knows where the chest sank, but you’ll need a capybara to reach it.",
    end: ["I’m making that capybara my first mate. Best swimmer on the island."],
  },
  samuel: {
    name: "Samuel (Totoro)",
    at: [-102, 16, -1.1],
    skin: "#a36649",
    shirt: "#a6aab0",
    pants: "#464952",
    hair: "#201a1c",
    pitch: 0.91,
    scale: 1.03,
    tip: "pups",
    intro: "Call me Totoro! I take this backpack everywhere. I packed five snacks for Dani’s pups, but they’ve all wandered off.",
    end: ["Five pups, five snacks, one empty backpack. Let’s go for another walk!"],
  },
  ryo: {
    name: "Ryo",
    at: [99, 5.8, 1.9],
    skin: "#e7b394",
    shirt: "#646572",
    pants: "#91afcb",
    hair: "#171923",
    pitch: 1.06,
    scale: 1.03,
    tip: "sing",
    intro: "Hana says I grin so much I miss half the words at karaoke. You take the high notes. I’ll sing backup!",
    end: ["I heard you from across the street! Next time we’re doing a duet."],
  },
};

// ---------- the 24 lights ----------
// Who asks for it, what they say, how they thank Emma, and the true thing about Emma each one brings back.
const LIGHTS = {
  first: {
    who: FESTA_HOST,
    ask: ["One is stuck above the trampoline.", "Bounce, then jump again in the air!"],
    truth: "I love a good sunrise, so my world starts with one.",
  },
  friend: {
    who: "ivo",
    ask: ["One capybara by the pond has a light in its fur.", "Pet it. They like being asked nicely."],
    truth: "Every story needs a sidekick. Mine is a capybara with a yuzu on its head.",
  },
  look: {
    who: "pina",
    ask: ["There is one right on top of the lookout.", "Careful. That one still wants to fly!"],
    truth: "Digital nomad: Brazil, then Italy, now Malta. Everything I need fits in one suitcase.",
  },
  glide: {
    who: "pina",
    ask: ["Run off the edge, then hold Jump and glide through the hoops.", "Do not let go. That is the whole trick."],
    truth: "I am learning Japanese and Korean, one flashcard at a time. 一文字ずつ, 한 글자씩.",
  },
  cave: {
    who: "pina",
    ask: ["At night something glows behind the waterfall.", "I am too old to get wet. You are not."],
    truth: "And when the night gets quiet, the piano.",
  },
  tag: {
    who: "ivo",
    ask: ["Five of them ran off with one light. They think it is a game.", "So play. Touch all five!"],
    truth: "I am Brazilian and Italian.",
  },
  pups: {
    who: "dani",
    ask: [
      "Five pups followed a light out of the village. I can still hear them squeaking.",
      "Find them across the island and lead them back to the pond.",
    ],
    truth: "Now I live by the sea in Malta. Loyal to my friends, and I love my sister Aurora.",
  },
  tumble: {
    who: "dudu",
    ask: ["I hid one under my bowling pins, by the chapel. All 28 of them.", "Knock them all down, fast!"],
    truth: "Small builds of mine: a border creator, a box-shadow generator, Bin2Dec, a calculator.",
  },
  football: {
    who: "dion",
    ask: [
      "Number ten reporting for duty! I’ll set the ball up. You shoot.",
      "You have 40 seconds. Aim through a hoop for double points!",
    ],
    truth: "I speak Portuguese, Italian and English.",
  },
  race: {
    who: "zeca",
    ask: ["I never lose. Well, almost never.", "First to the Tokyo crossing keeps the light!"],
    truth: "I also write code close to the metal: C, C++, Assembly and VHDL.",
  },
  pao: {
    who: "tome",
    ask: ["The crane team found a light. They will swap it for lunch.", "Warm lunch. That is the hard part."],
    truth: "By day I build for the web and for phones, from the front end down to the database.",
  },
  coffee: {
    who: "rosa",
    ask: ["Somebody at the bus stop found a light and won't move without coffee.", "Take it there. Try not to spill it."],
    truth: "Most days look like this: a laptop, a terminal and a coffee going cold.",
  },
  plaza: {
    who: "olivia",
    ask: [
      "I took one step into the square and coins started raining down.",
      "Catch at least fifteen in 25 seconds. I’ll watch the clock.",
    ],
    truth: "I usually work close to AI. My pair programmer is Claude.",
  },
  wheels: {
    who: "ada",
    ask: ["A light fell on the ring road and it keeps rolling.", "Take the scooter, one full lap. Mind the cars!"],
    truth: "My everyday stack: Next.js, Node.js, TypeScript and React Native.",
  },
  steps: {
    who: "camilo",
    ask: [
      "Watch my hands. Left, right, pause. That’s the rhythm of the sky steps.",
      "Jump from disc to disc. If you slip, try again from the last one.",
    ],
    truth: "My projects: Tesify, Meetnow, NovelBr and a rich text editor.",
    link: ["Tesify", "https://tesify.app/"],
  },
  tower: {
    who: "eric",
    ask: [
      "See that glint on the tallest roof? I thought it was a window until it winked at me.",
      "Fly up above the city and catch it. I’ll watch from here.",
    ],
    truth: "Also in the cloud: AWS, Google Cloud and MongoDB.",
  },
  band: {
    who: "theo",
    ask: ["We found a light inside the amplifier. It only comes out for a good melody.", "I play it, you play it back?"],
    truth: "Guitar on a park bench at sunset. Music is my favourite language.",
  },
  dance: {
    who: "kenji",
    ask: ["The dance machine ate a light. It only gives it back to dancers.", "Hit the arrows on the beat. Wrong ones cost you!"],
    truth: "Anime and J-pop pulled me down a rabbit hole I never climbed out of.",
  },
  sing: {
    who: "hana",
    ask: ["The karaoke machine swallowed one!", "Hold to sing higher, let go to sing lower. Follow the line."],
    truth: "J-pop, K-pop, anything with a key change. Hand me the mic.",
  },
  hide: {
    who: "hana",
    ask: ["Five pups took a light and hid near the crossing.", "They squeak when you come close. They can't help it."],
    truth: "K-dramas, anime and far too much popcorn. Just one more episode.",
  },
  night: {
    who: "mika",
    ask: ["The last wind left hoops over the roofs. A light runs through them.", "Fly after it, before the petals fall."],
    truth: "How I work with AI: prompt, review, ship.",
  },
  photos: {
    who: "yesir",
    ask: [
      "Call me Susu! I’m making a postcard for the festa. Will you be in it?",
      "Take a selfie at the fountain, Tokyo crossing, the lookout and the lighthouse.",
    ],
    truth: "Selfie first.",
  },
  treasure: {
    who: "mino",
    ask: ["I saw one sink into a chest on the islet, north of the city.", "A capybara swims better than my boat."],
    truth: "I put my code on GitHub, where anyone can look.",
    link: ["GitHub", "https://github.com/jecrs687"],
  },
  fruit: {
    who: FESTA_HOST,
    ask: [
      `We need ${YUZUS} yuzu for tonight's lemonade. Yuzu-ade. You know.`,
      "They grow all over the island, some in silly places.",
    ],
    truth: "I write too. My articles are on DEV and Medium.",
    link: ["Articles on DEV", "https://dev.to/jecrs687"],
  },
};
const carryGoal = (id, name) => ({
  id,
  name,
  how: () =>
    carry === id ? `Take the ${ITEMS[id].name} to the ${ITEMS[id].by.name.toLowerCase()}` : `Pick up the ${ITEMS[id].name}`,
  about: `Bring ${ITEMS[id].name} to the ${ITEMS[id].by.name.toLowerCase()}.`,
  need: 1,
  have: () => SAVE[id],
  at: () => (carry === id ? ITEMS[id].to : ITEMS[id].from),
});
const GOALS = [
  {
    id: "friend",
    place: "hills",
    name: "Pond friend",
    how: () => "Pet the capybara by the pond",
    about: "Pet the capybara by the pond.",
    need: 1,
    have: () => 0,
    at: () => [-131.6, 14.4],
  },
  { ...carryGoal("pao", "Lunch run"), place: "hills" },
  {
    id: "cave",
    place: "hills",
    name: "Behind the waterfall",
    how: () => "Look behind the waterfall",
    about: "Something glows behind the waterfall.",
    need: 1,
    have: () => SAVE.cave,
    at: () => CAVE,
  },
  {
    id: "photos",
    place: "all",
    name: "Four postcards",
    how: () => `Selfie at ${SELFIES[nearestPhoto(RIG.position)] || "the last spot"}`,
    about: "Take a selfie at the fountain, the Tokyo crossing, the lookout and the lighthouse.",
    need: 4,
    unit: " photos",
    have: () => SAVE.photos.length,
    at: p => PHOTOS[nearestPhoto(p)] || null,
  },
  { ...carryGoal("coffee", "Coffee to go"), place: "city" },
  {
    id: "pups",
    place: "all",
    name: "Five lost pups",
    how: () => (SAVE.pups.some(v => !v) ? "Find the lost pup" : "Bring the pups to the pond"),
    about: "Find five lost pups and bring them back to the pond.",
    need: 5,
    unit: " pups",
    have: () => SAVE.pups.filter(v => v === 2).length,
    at: p =>
      nearestOf(
        LOST.filter((q, i) => !SAVE.pups[i]),
        p,
      ) || [-131, 13],
  },
  {
    id: "treasure",
    place: "all",
    when: () => SAVE.friend,
    name: "The islet",
    how: () => "Swim to the islet",
    about: "Open the chest on the islet north of the city. Swim there on your capybara, or fly.",
    need: 1,
    have: () => SAVE.chest,
    at: () => CHEST,
  },
  {
    id: "fruit",
    place: "all",
    name: "Yuzu-ade",
    how: () => "Pick yuzu",
    about: `Pick ${YUZUS} yuzu for the festa.`,
    need: YUZUS,
    unit: " yuzu",
    have: () => SAVE.fruit.length,
    at: p =>
      nearestOf(
        FRUIT.filter((q, i) => !SAVE.fruit.includes(i)),
        p,
      ),
  },
];
const isDone = id => SAVE.done.includes(id),
  tracked = () => GOALS.find(g => g.id === SAVE.track && !isDone(g.id)) || null;

BUILDERS.game = () => {
  for (const [x, z] of [CHEST, ...LOST, ...BOUNCE, ...FRUIT]) KEEP.push([x, z, 1.4]);
  const up = sign("DANCE", { w: 320, h: 96, bg: "#1a1040", fg: "#ff6fb5", border: "#4fe3ff", glow: 1 }),
    go = sign("ISLAND RACE", { w: 320, h: 64, bg: "#c93a74", fg: "#fffdf4" });
  // the dance stage
  const sx = 121.4,
    sz = -5.5;
  W3D.plat(sx, sz, 2.1, 2.1, 0, 1.18);
  W3D.block(sx + 1.35, sz, 0.4, 2.6, 0, 0, 4, false);
  W3D.lamp(sx, 3, sz, 5, "#ff8fd0", 0.9);
  put(
    sx,
    sz,
    -Math.PI / 2,
    M => {
      M.box(2.1, 0.16, 2.1, "#2a1f55", 0, 0, 0);
      ["#ff4f9a", "#4fe3ff", "#ffd23f", "#5dff9f"].forEach((c, i) => {
        const a = (i * Math.PI) / 2,
          x = Math.sin(a) * 0.66,
          z = Math.cos(a) * 0.66;
        M.floor(0.58, 0.58, "#120c2c", x, 0.17, z, { ry: a });
        M.floor(0.16, 0.3, c, x - Math.sin(a) * 0.1, 0.18, z - Math.cos(a) * 0.1, { ry: a, glow: ALWAYS });
        chevron(M, x + Math.sin(a) * 0.08, 0.18, z + Math.cos(a) * 0.08, a, 0.22, c);
      });
      M.box(2.6, 2.9, 0.3, "#1a1040", 0, 0, -1.35);
      M.sign(up, 2.3, 0.7, 0, 2.05, -1.18);
      for (let i = 0; i < 8; i++)
        M.box(
          0.2,
          0.3 + hash2(i, 3) * 1.2,
          0.06,
          ["#ff4f9a", "#4fe3ff", "#ffd23f", "#5dff9f"][i % 4],
          -0.98 + i * 0.28,
          0.4,
          -1.17,
          { glow: ALWAYS },
        );
      for (const s of [-1, 1]) M.box(0.5, 1.3, 0.5, "#2a1f55", s * 1.3, 0, -0.95);
      M.halo(0, 2.2, -0.9, 2.6, "#ff6fb5", 0.4);
      M.halo(0, 0.2, 0, 2.6, "#7f6fff", 0.3, true);
    },
    M => M.box(2.6, 2.9, 0.3, "#1a1040", 0, 0, -1.35),
    1,
  );
  // trampolines, boost arrows, the chest
  put(-97, 19.6, 1.9, M => {
    for (const s of [-1, 1]) M.cyl(0.07, 0.06, 4.1, 6, "#fffdf4", s * 1.9, 0, 0);
    M.box(3.9, 0.7, 0.1, "#c93a74", 0, 3.4, 0);
    M.sign(go, 3.6, 0.62, 0, 3.44, 0.07, { both: false });
    M.sign(go, 3.6, 0.62, 0, 3.44, -0.07, { ry: Math.PI });
    for (let i = 0; i < 16; i++)
      M.floor(0.24, 0.24, i % 2 ? "#fffdf4" : "#14353f", -1.8 + (i % 8) * 0.5 + (i > 7 ? 0.25 : 0), 0.04, i > 7 ? 0.25 : 0);
  }, null, groundH(-97, 19.6), 0);
  {
    const [cx, cz] = turn(1.9, 0, 1.9);
    for (const s of [-1, 1]) W3D.round(-97 + cx * s, 19.6 + cz * s, 0.1, 4);
  }
  for (const [x, z] of BOUNCE) {
    put(x, z, 0, islandBounce, null, groundH(x, z), 0);
    W3D.plat(x, z, 1.5, 1.5, 0, groundH(x, z) + 0.25);
  }
  for (const [x, z, a] of PADS)
    put(x, z, a, M => {
      // in small squares, so that the mat follows the slope of the path
      for (let i = 0; i < 5; i++) {
        for (let j = -1; j <= 1; j++) M.floor(0.5, 0.5, "#c93a74", 0.5 * j, 0.045, i * 0.5 - 1);
        for (const s of [-1, 1]) M.floor(0.119, 0.5, "#55234b", 0.693 * s, 0.051, i * 0.5 - 1);
      }
      for (const s of [-1, 1]) {
        for (let j = -3; j <= 3; j++) M.floor(0.061, 0.205, "#ffbd44", 0.693 * s, 0.054, 0.338 * j, { glow: NIGHT });
      }
      for (let i = 0; i < 3; i++) chevron(M, 0, 0.055, -0.7 + i * 0.75, 0, 0.5, "#fff3b0");
    }, null, groundH(x, z), 0);
  put(CHEST[0], CHEST[1], 2.6, islandChest);
  W3D.block(CHEST[0], CHEST[1], 0.9, 0.6, 2.6);
  for (const s of [-1, 1])
    WALKERS.push(
      (keepers[s < 0 ? 0 : 1] = {
        still: [-112 + s * 9.7, -8, (-s * Math.PI) / 2],
        keeper: true,
        words: ["Not today!", "Come on, shoot!"],
      }),
    );
  for (const id in FRIENDS) {
    const F = FRIENDS[id];
    F.id = id;
    if (F.at) WALKERS.push((F.w = { still: F.at.slice(), y: F.y, friend: id }));
    HOT.push(
      (F.hot = {
        x: 0,
        z: 0,
        r: 2.5,
        label: id === "nico" ? "Shop" : `Talk to ${F.name}`,
        when: () => !!F.w && !quest.on,
        run: () => {
          if (riding) toggleRide();
          meet(id);
        },
      }),
    );
  }
  for (const id in ITEMS) {
    const I = ITEMS[id];
    HOT.push(
      {
        x: I.from[0],
        z: I.from[1],
        r: 2.1,
        label: `Take the ${I.name}`,
        when: () => !isDone(id) && !carry && SAVE.told.includes("a:" + id),
        run: () => take(id),
      },
      { x: I.to[0], z: I.to[1], r: 2.6, label: `Give the ${I.name}`, when: () => carry === id, run: () => give(id) },
    );
  }
  HOT.push({
    x: CAVE[0],
    z: CAVE[1],
    r: 2.4,
    label: "Open the chest",
    when: () => !SAVE.cave && RIG.position.y < 4,
    run: () => {
      SAVE.cave = 1;
      burst(...CAVE);
      check();
    },
  });
  HOT.push(
    {
      x: 121.4,
      z: -5.5,
      r: 1.4,
      label: "Dance",
      when: () => SAVE.met.includes(FESTA_HOST) && !quest.on,
      run: () => QUESTS.begin(QUESTS.trialOf("dance")),
    },
    {
      x: CHEST[0],
      z: CHEST[1],
      r: 2.2,
      label: "Open the chest",
      when: () => !SAVE.chest,
      run: () => {
        SAVE.chest = 1;
        if (!SAVE.own.includes("crown")) SAVE.own.push("crown");
        burst(CHEST[0], CHEST[1]);
        check();
      },
    },
  );
};
function chevron(M, x, y, z, a, s, col, glow = ALWAYS) {
  const c = Math.cos(a),
    n = Math.sin(a),
    [r, g, b] = rgbOf(col),
    f = M.n;
  M.room(6, 12);
  for (const [u, w] of [[0, 1], [1, 0], [1, -0.62], [0, 0.38], [-1, -0.62], [-1, 0]])
    M.v(x + (c * u + n * w) * s, y, z + (-n * u + c * w) * s, r, g, b, glow);
  for (const [p, q, k] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]])
    M.t(f + p, f + q, f + k);
}
LAND.push({ a: [20, -93], r: 9 }, { a: [-20, 93], r: 8 });

// ---------- the capybara friend and the pups ----------
let riding = false,
  rideW = 0,
  swimming = false,
  carry = null,
  boost = 0,
  stepAt = 0,
  rode = 0,
  petT = 0;
const keepers = [],
  trail = [],
  pal = { x: 0, y: 0, z: 0, ry: 0, p: 0, v: 0, stride: 0, mesh: null, legs: [], hat: null },
  pups = [];
function drawCapy(b, legs = true, hat = true, F = "#9a6a43", D = "#6b4529", pup = false) {
  // Pups have a rounder head and larger eyes. Keep the adult crown at the hat socket.
  const eye = pup ? 0.029 : 0.023,
    ink = "#231812";
  const first = b.n,
    cream = rgbOf("#ffe1aa");
  b.blob(0.255, 0.2, 0.37, F, 0, 0.31, -0.03, { rough: 0.045 });
  b.blob(pup ? 0.171 : 0.157, 0.15, 0.192, F, 0, 0.456, 0.316, { rough: 0.023 });
  b.blob(0.13, 0.108, 0.105, F, 0, 0.432, 0.467, { rough: 0.018 });
  // Blend the belly and cheeks into the selected coat at build time.
  for (let i = first; i < b.n; i++) {
    const y = b.pos[i * 3 + 1],
      z = b.pos[i * 3 + 2];
    const warmth = 0.43 * (1 - smooth(0.155, 0.31, y)) + 0.35 * smooth(0.38, 0.5, z);
    for (let c = 0; c < 3; c++) b.col[i * 4 + c] = lerp(b.col[i * 4 + c], cream[c], warmth);
  }
  b.blob(0.091, 0.056, 0.043, D, 0, 0.465, 0.544, { rough: 0 });
  for (const side of [-1, 1]) {
    const x = side * (pup ? 0.134 : 0.124);
    b.blob(0.041, 0.045, 0.027, D, side * 0.106, 0.572, 0.232, { rough: 0.025 });
    b.box(0.04, 0.037, 0.012, "#df956e", side * 0.106, 0.556, 0.255, { tx: 0.75 });
    b.blob(eye, eye, eye, ink, x, 0.497, 0.406, { rough: 0 });
    b.box(0.012, 0.012, 0.012, "#fff8dc", x + side * eye * 0.62, 0.5, 0.406 + eye * 0.71);
    b.box(0.021, 0.014, 0.012, ink, side * 0.037, 0.47, 0.582, { ry: side * 0.28 });
    b.beam([0, 0.411, 0.57], [side * 0.04, 0.419, 0.565], 0.004, ink);
  }
  b.beam([0, 0.411, 0.57], [0, 0.438, 0.576], 0.004, ink);
  if (legs) for (const [x, z] of CAPY_FEET) capyPaw(b, x, 0, z);
  if (hat) drawHat(b, "yuzu");
}
const CAPY_FEET = [[-0.13, 0.18], [0.13, 0.18], [-0.13, -0.21], [0.13, -0.21]];
function capyPaw(b, x, y, z) {
  b.cyl(0.044, 0.064, 0.19, 6, "#68432d", x, y + 0.034, z);
  b.box(0.105, 0.066, 0.13, "#523426", x, y, z + 0.017, { tx: 0.79, tz: 0.77 });
  for (let i = -1; i <= 1; i++)
    b.box(0.026, 0.029, 0.038, "#866147", x + i * 0.031, y + 0.003, z + (i ? 0.078 : 0.087), { tx: 0.8, tz: 0.7 });
}
function drawHat(b, k) {
  const y = 0.6,
    z = 0.3;
  if (k === "yuzu") {
    b.blob(0.065, 0.06, 0.065, "#f5b335", 0, y + 0.065, z, { rough: 0.03 });
    b.box(0.05, 0.012, 0.03, "#5c9a48", 0.03, y + 0.12, z);
  }
  if (k === "flower")
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      b.blob(
        0.035,
        0.03,
        0.035,
        ["#ff6f91", "#ffd23f", "#ffffff"][i % 3],
        Math.sin(a) * 0.115,
        y - 0.01,
        z + Math.cos(a) * 0.115,
        { rough: 0.1 },
      );
    }
  if (k === "cap") {
    b.cyl(0.12, 0.1, 0.08, 10, "#3a7bd5", 0, y - 0.02, z);
    b.box(0.18, 0.02, 0.14, "#2f5fae", 0, y - 0.015, z + 0.15);
    b.blob(0.018, 0.018, 0.018, "#ffd23f", 0, y + 0.065, z);
  }
  if (k === "straw") {
    b.cyl(0.24, 0.22, 0.025, 14, "#e8c878", 0, y - 0.01, z);
    b.cyl(0.125, 0.1, 0.11, 12, "#f0d58c", 0, y + 0.01, z);
    b.cyl(0.128, 0.122, 0.03, 12, "#c9402f", 0, y + 0.015, z, { cap: false });
  }
  if (k === "phones") {
    for (let i = 0; i < 8; i++) {
      const a = -1.5 + i * 0.375,
        c = -1.5 + (i + 1) * 0.375;
      b.beam(
        [Math.sin(a) * 0.155, 0.5 + Math.cos(a) * 0.15, z],
        [Math.sin(c) * 0.155, 0.5 + Math.cos(c) * 0.15, z],
        0.014,
        "#20242e",
      );
    }
    for (const s of [-1, 1]) {
      b.blob(0.04, 0.07, 0.07, "#c93a74", s * 0.155, 0.5, z, { rough: 0.03 });
    }
  }
  if (k === "crown") {
    b.cyl(0.1, 0.115, 0.06, 10, "#ffcf3f", 0, y - 0.02, z, { cap: false });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      b.cyl(0.03, 0.003, 0.08, 4, "#ffcf3f", Math.sin(a) * 0.1, y + 0.035, z + Math.cos(a) * 0.1);
      b.blob(0.014, 0.014, 0.014, i % 2 ? "#e0403a" : "#4fb3ff", Math.sin(a) * 0.112, y + 0.01, z + Math.cos(a) * 0.112, {
        rough: 0,
      });
    }
  }
}
const geoOf = fn => {
  const b = new Builder();
  fn(b);
  return b.geometry();
};
function wearHat() {
  if (pal.hat) {
    pal.hat.geometry.dispose();
    pal.mesh.remove(pal.hat);
  }
  pal.hat = new THREE.Mesh(
    geoOf(b => drawHat(b, SAVE.hat)),
    MAT,
  );
  pal.hat.castShadow = true;
  pal.mesh.add(pal.hat);
}
// ---------- how a capybara moves its legs ----------
// Walking, the paws that stand diagonally move together. Running, front and hind pair take turns with a leap in between.
// A paw swings at most four times a second, faster would only flicker: the leap covers the rest of the way.
const GAIT = { paw: [0, 0, 0, 0], lift: [0, 0, 0, 0], hop: 0, pitch: 0 }; // the last pose, for a capybara of size 1
const HIP = 0.2,
  STRIDE = 0.46; // height of the hip, and how far one round of the legs carries a walking body
function stride(o, v, size, dt) {
  o.stride = (o.stride || 0) + TAU * Math.min(v / (STRIDE * size), 4) * dt;
  const run = smooth(0.7, 1.3, v / (4 * STRIDE * size)),
    swing = clamp(v / size, 0, 1) * lerp(0.55, 0.8, run);
  let bend = 0;
  for (let i = 0; i < 4; i++) {
    const walk = i === 0 || i === 3 ? 0 : Math.PI,
      a = o.stride + lerp(walk, i > 1 ? 1.4 : 0, run);
    GAIT.paw[i] = Math.sin(a) * swing;
    GAIT.lift[i] = Math.max(0, -Math.cos(a)) * 0.07 * swing; // on its way forward the paw is off the ground
    bend = Math.max(bend, Math.abs(GAIT.paw[i]));
  }
  // legs at an angle are shorter, so the body sinks a little and the paws stay on the ground
  GAIT.hop = Math.max(0, -Math.cos(o.stride + 0.7)) * 0.13 * run - HIP * (1 - Math.cos(bend)) * (1 - run);
  GAIT.pitch = Math.sin(o.stride + 0.7) * 0.13 * run;
}
// Every pup of the island in two draw calls: the bodies and the paws. Called again for each pup in every frame
const PUPS = { body: null, paws: null, most: 16, root: null, part: null, turn: null };
function makePups(paw) {
  const herd = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, MAT, n);
    m.castShadow = true;
    m.frustumCulled = m.visible = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  PUPS.body = herd(
    geoOf(b => drawCapy(b, false, false, undefined, undefined, true)),
    PUPS.most,
  );
  PUPS.paws = herd(paw, PUPS.most * 4);
  PUPS.root = new THREE.Matrix4();
  PUPS.part = new THREE.Matrix4();
  PUPS.turn = new THREE.Euler(0, 0, 0, "YXZ");
}
function clearPups() {
  for (const m of [PUPS.body, PUPS.paws]) {
    m.count = 0;
    m.visible = false;
  }
}
// moving: use the pose that stride() left behind; otherwise the pup stands
function showPup(x, y, z, ry, size, moving) {
  const { body, paws, root, part, turn } = PUPS,
    n = body.count;
  if (n >= PUPS.most) return;
  quat.setFromEuler(turn.set(moving ? GAIT.pitch : 0, ry, 0));
  root.compose(tmp.set(x, y + (moving ? GAIT.hop * size : 0), z), quat, siz.setScalar(size));
  body.setMatrixAt(n, root);
  for (let i = 0; i < 4; i++) {
    const [px, pz] = CAPY_FEET[i];
    part.makeRotationX(moving ? GAIT.paw[i] : 0).setPosition(px, HIP + (moving ? GAIT.lift[i] : 0), pz);
    paws.setMatrixAt(n * 4 + i, part.premultiply(root));
  }
  body.count = n + 1;
  paws.count = 4 * (n + 1);
  body.visible = paws.visible = body.instanceMatrix.needsUpdate = paws.instanceMatrix.needsUpdate = true;
}
// A grown capybara with legs that move. All of them share the shapes of the first.
function makeCapy(o) {
  makeCapy.body ??= geoOf(b => drawCapy(b, false, false));
  makeCapy.leg ??= geoOf(b => capyPaw(b, 0, -HIP, 0));
  o.mesh = new THREE.Mesh(makeCapy.body, MAT);
  o.mesh.castShadow = true;
  o.legs = CAPY_FEET.map(([x, z]) => {
    const m = new THREE.Mesh(makeCapy.leg, MAT);
    m.position.set(x, HIP, z);
    m.castShadow = true;
    o.mesh.add(m);
    return m;
  });
  scene.add(o.mesh);
}
// Puts it where it is, with the gallop of its speed
function poseCapy(o, t, dt, wet) {
  const w = clamp(o.v / 2.5, 0, 1),
    m = o.mesh;
  m.scale.setScalar(PALSIZE);
  m.position.set(o.x, o.y + Math.abs(Math.sin(o.p)) * 0.05 * w + (wet ? Math.sin(t * 2) * 0.03 : 0), o.z);
  m.rotation.set(Math.sin(o.p * 2) * 0.03 * w, o.ry, Math.sin(o.p) * 0.05 * w);
  stride(o, o.v, PALSIZE, dt);
  o.legs.forEach((l, i) => {
    l.rotation.x = GAIT.paw[i];
    l.position.y = HIP + GAIT.lift[i];
  });
}
function makePals() {
  makeCapy(pal);
  wearHat();
  makePups(makeCapy.leg);
  LOST.forEach(() => pups.push({ x: 0, y: 0, z: 0, ry: 0, p: Math.random() * 6 }));
}
const PALSIZE = 1.5,
  PUPSIZE = 0.72;
function gather() {
  trail.length = 0;
  const p = RIG.position;
  for (const o of [pal, ...pups]) {
    o.x = p.x - Math.sin(rotY) * 0.9;
    o.z = p.z - Math.cos(rotY) * 0.9;
    o.y = p.y;
    o.ry = rotY;
  }
}
function follow(o, back, dt) {
  // walk along Emma's own footsteps, so nobody ends up inside a wall
  const p = RIG.position;
  if (Math.hypot(o.x - p.x, o.z - p.z) > 14) {
    const q = trail[Math.max(0, trail.length - 1 - Math.round(back / 0.2))] || [p.x, p.y, p.z];
    [o.x, o.y, o.z] = q;
  }
  const q = trail[Math.max(0, trail.length - 1 - Math.round(back / 0.2))];
  let v = 0;
  if (q) {
    const dx = q[0] - o.x,
      dz = q[2] - o.z,
      d = Math.hypot(dx, dz);
    if (d > 0.12) {
      v = Math.min(d / dt, Math.max(1.6, speed * 1.15) + Math.max(0, d - 1) * 3);
      o.x += (dx / d) * v * dt;
      o.z += (dz / d) * v * dt;
      o.ry += turnTo(o.ry, Math.atan2(dx, dz)) * ease(10, dt);
    }
  }
  o.v = (o.v || 0) + (v - (o.v || 0)) * ease(8, dt);
  o.p += o.v * dt * 5;
  const f = Math.max(floorAt(o.x, o.z, o.y + 0.3), SWIM + 0.12);
  o.y += (f - o.y) * ease(14, dt);
}
function pals(dt, t) {
  const p = RIG.position,
    last = trail[trail.length - 1];
  if (!last || Math.hypot(last[0] - p.x, last[2] - p.z) > 0.2) {
    trail.push([p.x, p.y, p.z]);
    if (trail.length > 60) trail.shift();
  }
  pal.mesh.visible =
    SAVE.friend &&
    !DRIVE.now &&
    !(quest.on && quest.on.need) &&
    !(quest.on && ["tag", "shoot", "pins", "hide", "rush"].includes(quest.on.kind));
  if (SAVE.friend) {
    if (dance.on || song.on) {
      Object.assign(pal, dance.on ? { x: 119.9, z: -7.6, ry: -1.2 } : { x: 101.3, z: -2.7, ry: 0.4 }, { y: 1, v: 0 });
      pal.p += dt * 6.6;
    } else if (riding) {
      pal.x = p.x;
      pal.y = p.y;
      pal.z = p.z;
      pal.ry = rotY;
      pal.v = speed;
      pal.p += speed * dt * 3.1;
    } else if (action) {
      const q = {
        x: p.x + Math.cos(facing()) * 1.05 - Math.sin(facing()) * 0.1,
        z: p.z - Math.sin(facing()) * 1.05 - Math.cos(facing()) * 0.1,
      };
      pushOut(q, p.y, 0.3);
      const dx = q.x - pal.x,
        dz = q.z - pal.z,
        d = Math.hypot(dx, dz),
        k = ease(5, dt);
      pal.x += dx * k;
      pal.z += dz * k;
      pal.y = floorAt(pal.x, pal.z, p.y + 0.2);
      pal.v = d * 3;
      pal.p += pal.v * dt * 4;
      pal.ry += turnTo(pal.ry, d > 0.3 ? Math.atan2(dx, dz) : facing() - 0.3) * ease(7, dt);
    } // stand beside Emma, not in front of the camera
    else follow(pal, 0.5, dt);
    poseCapy(pal, t, dt, swimming);
  }
  let n = 0;
  clearPups();
  pups.forEach((o, i) => {
    const s = SAVE.pups[i];
    if (s === 1 && !dance.on) follow(o, (SAVE.friend && !riding ? 2.5 : 1.7) + n++ * 0.8, dt);
    else if (s !== 1) {
      const [x, z, a] = s === 2 ? HOMES[i] : LOST[i];
      o.x = x;
      o.z = z;
      o.y = groundH(x, z);
      o.ry = (a || i) + Math.sin(t * 0.5 + i) * 0.5;
      o.v = 0;
      const d = Math.hypot(x - p.x, z - p.z);
      if (!s && d < 1.5) {
        SAVE.pups[i] = 1;
        SFX.pup();
        burst(x, z, 24);
        tell(SAVE.pups.some(v => !v) ? `Pup ${SAVE.pups.filter(v => v).length} of 5!` : "All five. Take them home!");
        store.save();
      } else if (!s && d < 16 && t > (o.call || 0)) {
        o.call = t + 3.4;
        SFX.pup();
      }
    }
    if (Math.hypot(o.x - p.x, o.z - p.z) > RN + 12) return;
    if (s === 1) stride(o, o.v, PUPSIZE, dt);
    const hop = s === 1 ? 0 : Math.abs(Math.sin(o.p + t * (s ? 1.2 : 3))) * (s ? 0.01 : 0.07);
    showPup(o.x, o.y + hop, o.z, o.ry, PUPSIZE, s === 1);
  });
  if (Math.hypot(p.x - POND[0], p.z - POND[1]) < 9.5 && SAVE.pups.includes(1)) {
    SAVE.pups = SAVE.pups.map(v => (v === 1 ? 2 : v));
    burst(p.x, p.z);
    check();
    if (SAVE.pups.some(v => v !== 2)) {
      tell(`${SAVE.pups.filter(v => v === 2).length} of 5 home`);
      SFX.done();
    }
  }
}
function toggleRide() {
  if (!SAVE.friend || !ready || open()) return;
  if (riding && swimming) return tell("Back to the shore first");
  if (action) act(null);
  riding = !riding;
  if (!riding) {
    pal.x -= Math.sin(rotY) * 0.2;
    trail.length = 0;
  }
  squash = 1;
  SFX.jump();
  $("rideText").textContent = riding ? "Get off" : "Ride";
}
function addRide(P, a, { speed, pal, acting }) {
  // low on the back, knees round its sides, moving with the gallop
  if (a < 0.01) return;
  const g = clamp(speed / 6, 0, 1),
    beat = Math.sin(pal.p * 2 + 0.6);
  for (const k of ["L", "R"]) {
    const s = k === "L" ? -1 : 1,
      L = P.legs[k];
    // the back is 77 cm wide and his legs are short: they lie over its sides, outside the coat
    L.hx = lerp(L.hx, -0.4 - 0.08 * beat * g, a);
    L.kx = lerp(L.kx, 0.9 + 0.12 * beat * g, a);
    L.hz = lerp(L.hz, s, a);
    L.hy = lerp(L.hy, -s * 0.6, a);
    mixArm(P.arms[k], { sx: -0.95 + 0.14 * beat * g, sz: s * 0.1, ex: -0.5 - 0.16 * beat * g, ez: -s * 0.14 }, acting ? 0 : a);
  }
  const back = Math.abs(Math.sin(pal.p)) * 0.05 * clamp(pal.v / 2.5, 0, 1); // its back goes up and down, see pals
  P.y += (0.49 + back + 0.015 * (1 + beat) * g) * a;
  P.lean += (0.1 + 0.2 * g + 0.05 * beat * g) * a;
  P.headX -= (0.12 * g + 0.05 * beat * g) * a;
}

const say2 = s => {
    speak(s);
    $("say2").textContent = s;
    $("say2").classList.add("on");
    document.body.classList.add("talk");
    clearTimeout(say2.t);
    say2.t = setTimeout(hush, 4600);
  },
  hush = () => {
    $("say2").classList.remove("on");
    document.body.classList.remove("talk");
  };

// ---------- arrows: over the target, along the ground and in the guide ----------
const trip = { t: 0, way: null, len: 0 },
  marks = {};
function makeMarks() {
  const inst = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, MAT, n);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  marks.chev = inst(
    geoOf(b => chevron(b, 0, 0, 0, 0, 0.36, "#ff9a00", 128)),
    14,
  );
  marks.fruit = inst(geoOf(islandFruit), FRUIT.length);
  marks.fruit.castShadow = true;
  marks.aim = new THREE.Mesh(
    geoOf(b => {
      b.cyl(0.01, 0.34, 0.42, 4, "#ff9a00", 0, 0, 0, { glow: 128 });
      b.box(0.24, 0.42, 0.24, "#ff9a00", 0, 0.42, 0, { glow: 128 });
    }),
    MAT,
  );
  marks.bag = new THREE.Mesh(geoOf(islandParcel), MAT);
  scene.add(marks.aim, marks.bag);
}
const fruitFloor = [];
function arrows(dt, t) {
  if (RIG.position.x > 700) {
    marks.chev.count = 0;
    marks.aim.visible = false;
    marks.bag.visible = false;
    return;
  }
  islandGuide.update();
  const p = RIG.position,
    g = QUESTS.now(),
    picked = g && (g.id === SAVE.track || g.id === "festa" || g === islandGuide.active || g.id === "first"),
    to = !dance.on && !race.on && !fete.on && !(action && action !== WAVE) && g ? QUESTS.aim(g) : null;
  trip.t -= dt;
  if (!to) {
    marks.chev.count = 0;
    marks.aim.visible = false;
  } else {
    if (trip.t <= 0) {
      trip.t = 0.4;
      trip.way = wayTo(p.x, p.z, to[0], to[1]);
      trip.len = wayLength(trip.way);
      hud();
    }
    const straight = Math.hypot(to[0] - p.x, to[1] - p.z),
      W = trip.way;
    let n = 0,
      s = 1.5 + (calm ? 0 : (t * 1.6) % 1.5),
      i = 1,
      base = 0,
      look = null;
    const end = Math.min(trip.len - 1.2, 15);
    while (s < end && n < 13 && i < W.length) {
      const a = W[i - 1],
        b = W[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (s > base + L) {
        base += L;
        i++;
        continue;
      }
      const u = (s - base) / (L || 1),
        x = lerp(a[0], b[0], u),
        z = lerp(a[1], b[1], u),
        k = Math.min(1, (s - 1.2) / 1.2, (end + 1 - s) / 2);
      if (!look && s > 5) look = [x, z];
      const y = Math.max(floorAt(x, z, p.y + 1), -0.3) + 0.09;
      mtx.compose(
        tmp.set(x, y, z),
        quat.setFromAxisAngle(UP, Math.atan2(b[0] - a[0], b[1] - a[1])),
        siz.setScalar(Math.max(0.01, k)),
      );
      marks.chev.setMatrixAt(n++, mtx);
      s += 1.5;
    }
    if (!picked) n = 0;
    marks.chev.count = n;
    marks.chev.instanceMatrix.needsUpdate = true;
    marks.aim.visible = picked && straight < RF * 0.8 && (straight > 3 || g.point?.y > p.y + 2);
    marks.aim.position.set(
      to[0],
      Math.max(g.point?.y !== undefined ? g.point.y - 1.9 : floorAt(to[0], to[1], 9), -0.3) +
        2.9 +
        (calm ? 0 : Math.sin(t * 3.4) * 0.13),
      to[1],
    );
    marks.aim.rotation.y = calm ? 0 : t * 1.6;
    marks.aim.scale.setScalar(clamp(straight / 14, 1, 3.2));
    look = look || to;
    const dx = look[0] - p.x,
      dz = look[1] - p.z,
      c = Math.cos(facing()),
      q = Math.sin(facing());
    $("way").hidden = false;
    $("way").style.transform = `rotate(${Math.atan2(dx * c - dz * q, -dx * q - dz * c)}rad)`;
    const up = g.point?.y !== undefined ? g.point.y - p.y : g.fly ? floorAt(to[0], to[1], 60) - p.y : 0,
      m = straight < 12 && up > 4 ? `${Math.round(up)} m up` : `${Math.round(straight < 9 ? straight : trip.len)} m`;
    if ($("metres").textContent !== m) $("metres").textContent = m;
  }
  marks.bag.visible = !!carry;
  if (carry) {
    const s = Math.sin(rotY),
      c = Math.cos(rotY);
    marks.bag.position.set(p.x + s * 0.3, p.y + 0.52 + rideW * 0.5, p.z + c * 0.3);
    marks.bag.rotation.y = rotY;
  }
  let n = 0;
  FRUIT.forEach(([x, z, h], i) => {
    if (SAVE.fruit.includes(i)) return;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d > RN + 8) return;
    // The ground under it is looked up again now and then, for what is built after it came into sight.
    if (!(i in fruitFloor) || (people.frame + i) % 30 === 0) fruitFloor[i] = Math.max(floorAt(x, z, 9), -0.45);
    const y = fruitFloor[i] + (h || 0.5) + Math.sin(t * 2.2 + i) * 0.07;
    if (d < 0.95 && Math.abs(y - p.y - 0.6 - rideW * 0.4) < 1.25) {
      SAVE.fruit.push(i);
      SFX.fruit();
      BUZZ(12);
      burst(x, z, 16, y);
      if (!isDone("fruit")) tell(`Yuzu ${Math.min(SAVE.fruit.length, YUZUS)} of ${YUZUS}`);
      store.save();
      hud();
      check();
      return;
    }
    mtx.compose(tmp.set(x, y, z), quat.setFromAxisAngle(UP, t * 1.4 + i), siz.setScalar(1.25));
    marks.fruit.setMatrixAt(n++, mtx);
  });
  marks.fruit.count = n;
  marks.fruit.instanceMatrix.needsUpdate = true;
}
const party = { pts: null, v: [], life: 0 };
function burst(x, z, n = 90, y = RIG.position.y + 1.2) {
  if (calm) n = Math.min(n, 12);
  const P = party.pts.geometry.attributes.position,
    C = party.pts.geometry.attributes.color;
  party.v = [];
  for (let i = 0; i < P.count; i++) {
    const on = i < n;
    P.setXYZ(i, x, on ? y : -99, z);
    const c = lin(["#ffc93c", "#c93a74", "#4fb3ff", "#5dcf7a", "#fffdf4"][i % 5]);
    C.setXYZ(i, ...c);
    const a = Math.random() * TAU,
      s = 0.8 + Math.random() * 2.6;
    party.v.push(Math.cos(a) * s, 2.4 + Math.random() * 3.4, Math.sin(a) * s);
  }
  P.needsUpdate = C.needsUpdate = true;
  party.life = 2.6;
  party.pts.visible = true;
}
function confetti(dt) {
  if (party.life <= 0) return;
  party.life -= dt;
  const P = party.pts.geometry.attributes.position,
    a = P.array;
  for (let i = 0; i < a.length; i += 3) {
    party.v[i + 1] -= 5.5 * dt;
    const d = 1 - 1.4 * dt;
    party.v[i] *= d;
    party.v[i + 2] *= d;
    a[i] += party.v[i] * dt;
    a[i + 1] += Math.max(party.v[i + 1], -1.6) * dt;
    a[i + 2] += party.v[i + 2] * dt;
  }
  P.needsUpdate = true;
  if (party.life <= 0) party.pts.visible = false;
}

// ---------- football ----------
function keep(dt) {
  keepers.forEach((k, i) => {
    const s = i ? 1 : -1,
      mine = (ball.x + 112) * s > 0,
      to = mine ? clamp(ball.z, -9.7, -6.3) : -8,
      d = to - k.still[1];
    k.still[1] += clamp(d, -quest.keeper * dt, quest.keeper * dt);
    if (Math.hypot(ball.x - k.still[0], ball.z - k.still[1]) < 0.36 && ball.y < RIG.position.y + 1.4 && ball.vx * s > 0.5) {
      if (ball.vx * s > 3) {
        tell("Saved!");
        SFX.no();
      }
      ball.vx *= -0.55;
      ball.vz += (Math.random() - 0.5) * 3;
      ball.x = k.still[0] - s * 0.42;
    }
  });
}
function scored() {
  SAVE.goals++;
  SFX.cheer();
  burst(ball.x, ball.z, 60);
  if (shootGoal()) return;
  tell("Gooool!");
  COMBO.add("Gol", 200);
}
const KICK = {
  label: "Kick",
  run: () => {
    const s = Math.sin(rotY),
      c = Math.cos(rotY);
    ball.vx = s * 11;
    ball.vz = c * 11;
    ball.vy = 2.3;
    ball.x = RIG.position.x + s * 0.5;
    ball.z = RIG.position.z + c * 0.5;
    SFX.kick();
  },
};

// ---------- the arrow dance ----------
const dance = { on: false },
  LANES = ["left", "down", "up", "right"],
  DANCEKEYS = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
const DANCE = {
  label: "Stop",
  yaw: 0,
  pose: (P, t, a) => {
    const m = dance.move || 0,
      beat = dance.on ? Math.PI * (dance.clock() - dance.t0) / dance.beat : t * 6.6,
      b = Math.sin(beat);
    P.hipRoll += 0.13 * b * a;
    P.twist += 0.2 * Math.sin(beat * .5) * a;
    P.y -= (1 - Math.abs(b)) * 0.045 * a; // down into the knees on the beat
    for (const [k, s] of [["L", 1], ["R", -1]]) {
      const q = Math.max(0, b * s);
      P.legs[k].hx -= q * 0.55 * a;
      P.legs[k].kx += q * 1 * a;
      P.legs[k].hz -= s * q * 0.16 * a; // the lifted leg goes out, clear of the other
    }
    [() => addWave(P, t, a, "L"), () => addHips(P, a), () => addJoy(P, t, a), () => addWave(P, t, a, "R")][m]();
  },
};
// With others (game/disco.js) `show` says where, from when on, for how many beats, which arrows, and who wants to know the points
function startDance(show) {
  stopRace();
  if (DRIVE.now) DRIVE.leave();
  swimming = flying = false;
  vy = 0;
  if (riding) toggleRide();
  const p = RIG.position;
  if (show) p.set(show.x, show.y, show.z);
  else p.set(121.3, 1.18, -5.5);
  view.az = show ? show.az : -Math.PI / 2;
  view.el = 0.12;
  speed = 0;
  act(DANCE);
  const live = SND.ctx && SND.ctx.state === "running";
  Object.assign(dance, {
    on: true,
    clock: live ? () => SND.ctx.currentTime : () => performance.now() / 1000,
    hits: 0,
    touch: matchMedia("(pointer: coarse)").matches,
    perfect: 0, ok: 0, missed: 0, score: 0, cursor: 0,
    feedbackUntil: -Infinity, remaining: null,
    points: 0,
    row: 0,
    top: 0,
    move: 1,
    beat: 60 / 124,
    sched: 0,
    notes: [],
    show,
    beats: show ? show.beats : 64,
  });
  dance.t0 = dance.clock() + 2.6 - (show ? (performance.now() - show.start) / 1000 : 0);
  const r = mulberry32(show ? show.seed : SAVE.bestDance * 7 + 11);
  let was = -1;
  for (let b = 0; b < dance.beats; b++) {
    const halves = b > 24 && r() < 0.3 ? [0, 0.5] : r() < 0.86 ? [0] : [];
    for (const h of halves) {
      let l = Math.floor(r() * 4);
      if (l === was && r() < 0.7) l = (l + 1) % 4;
      was = l;
      const el = document.createElement("i");
      el.className = "note l" + l;
      el.innerHTML = ARROW;
      el.style.left = l * 25 + "%";
      $("lanes").append(el);
      dance.notes.push({ at: (b + h) * dance.beat, l, el });
    }
  }
  dance.total = dance.notes.length;
  $("dance").hidden = false;
  document.body.classList.add("dancing");
  hud();
  $("dance").classList.toggle("quiet", calm || OPT.still);
  $("dancePlace").textContent = show ? "Paceville • Live" : "Arrow dance";
  $("combo").dataset.grade = "";
  $("combo").textContent = "Ready?";
  $("danceHint").textContent = dance.touch ? "Tap as arrows reach the line" : "Use arrow keys or WASD at the line";
  $("danceProgress").style.transform = "scaleX(0)";
  danceStats();
}
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 13h-5.5v8h-7v-8H3z"/></svg>';
// Keep the same note chart and clock in Tokyo and the Piazza.
// Every note gets exactly one grade, including notes passed between frames.
const PERFECT_TIME = .08, HIT_TIME = .19;
function danceStats() {
  $("dancePoints").textContent = dance.score.toLocaleString("en-US");
  $("danceRow").textContent = "×" + dance.row;
  for (const key of ["perfect", "ok", "missed"]) $("grade-" + key).textContent = dance[key];
}
function gradeNote(n, grade, timing) {
  n.gone = true;
  n.el.remove();
  dance[grade]++;
  const hit = grade !== "missed";
  if (hit) dance.hits++;
  dance.row = hit ? dance.row + 1 : 0;
  dance.top = Math.max(dance.top, dance.row);
  dance.score += grade === "perfect" ? 100 : hit ? 70 : 0;
  // Multiplayer marks are monotonic integers in units of whole notes.
  dance.points = Math.round(dance.score / 100);
  const combo = $("combo");
  combo.dataset.grade = grade;
  combo.textContent = { perfect: "Perfect", ok: "OK", missed: "Missed" }[grade];
  $("danceHint").textContent = timing;
  dance.feedbackUntil = dance.clock() + .68;
  danceStats();
}
function overdue(now) {
  while (dance.cursor < dance.total) {
    const n = dance.notes[dance.cursor];
    if (!n.gone && now - n.at <= HIT_TIME + 1e-6) break;
    if (!n.gone) gradeNote(n, "missed", "Too late");
    dance.cursor++;
  }
}
function press(l) {
  if (melody.on) return melody.press(l);
  if (!dance.on) return;
  const t = dance.clock() - dance.t0;
  overdue(t);
  let n, closest = HIT_TIME + 1e-6;
  for (let i = dance.cursor; i < dance.total; i++) {
    const candidate = dance.notes[i], delta = candidate.at - t;
    if (delta > HIT_TIME + 1e-6) break;
    if (candidate.gone || Math.abs(delta) > closest) continue;
    closest = Math.abs(delta);
    n = candidate;
  }
  // Warm-up taps and double clicks between notes never consume the next beat.
  if (!n) return;
  const b = $("lane" + l);
  b.classList.remove("hit", "bad");
  void b.offsetWidth;
  dance.move = l;
  if (l !== n.l) {
    b.classList.add("bad");
    gradeNote(n, "missed", "Wrong direction");
    SFX.no();
    return;
  }
  b.classList.add("hit");
  if (closest <= PERFECT_TIME + 1e-6) gradeNote(n, "perfect", "On beat");
  else gradeNote(n, "ok", t < n.at ? "A little early" : "A little late");
  tone([523, 587, 698, 784][l], 0.12, { v: 0.1 });
}
function dancing() {
  if (!dance.on) return;
  const now = dance.clock() - dance.t0,
    B = dance.beat;
  while (dance.sched < dance.beats + 4 && dance.sched * B < now + 0.3) {
    const i = dance.sched++,
      at = Math.max(0, i * B - now),
      root = [38, 38, 34, 36][(i >> 2) % 4],
      hz = n => 440 * 2 ** ((n - 69) / 12);
    tone(150, 0.16, { to: 45, v: 0.42, type: "sine", at });
    hiss(0.04, 0.09, 7000, at + B / 2);
    if (i % 2) hiss(0.12, 0.16, 1900, at);
    tone(hz(root), B * 0.42, { type: "sawtooth", v: 0.09, at });
    tone(hz(root + 12), B * 0.3, { type: "sawtooth", v: 0.06, at: at + B / 2 });
    const m = [62, 65, 69, 72, 74, 72, 69, 65][(i * 3) % 8];
    tone(hz(m), 0.2, { type: "square", v: 0.035, at });
    tone(hz(m + 5), 0.2, { type: "square", v: 0.028, at: at + B / 2 });
  }
  overdue(now);
  const duration = Math.max(dance.beats * B, dance.notes.at(-1).at + HIT_TIME);
  const remaining = Math.ceil(Math.max(0, duration - Math.max(0, now)));
  if (dance.remaining !== remaining) {
    dance.remaining = remaining;
    $("danceTime").textContent = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  }
  $("danceProgress").style.transform = "scaleX(" + clamp(now / duration, 0, 1) + ")";
  if (now < -.2) {
    const count = Math.ceil(-now / .8);
    $("combo").textContent = count > 3 ? "Ready?" : String(count);
  } else if (dance.clock() > dance.feedbackUntil) {
    $("combo").dataset.grade = "";
    $("combo").textContent = dance.cursor === dance.total ? "Finish!" : "On the beat";
    $("danceHint").textContent = dance.touch ? "Tap the matching arrow" : "Arrow keys or WASD";
  }
  // Centre each arrow on the target bar exactly at its scheduled time.
  const H = $("lanes").clientHeight;
  for (let i = dance.cursor; i < dance.total; i++) {
    const n = dance.notes[i], d = n.at - now;
    if (d > 2) break;
    if (n.gone) continue;
    n.el.style.visibility = "visible";
    n.el.style.transform = "translateY(calc(" + ((1 - d / 2) * (H - 26)) + "px - 50%))";
  }
  if (now > (dance.beats + 1) * B + 0.6) endDance(true);
}
function endDance(full) {
  if (!dance.on) return;
  dance.on = false;
  $("dance").hidden = true;
  document.body.classList.remove("dancing");
  for (const n of dance.notes) n.el.remove();
  act(null);
  const q = dance.score / (100 * dance.total);
  for (let i = 0; i < 4; i++) $("lane" + i).classList.remove("hit", "bad");
  if (dance.show) dance.show.end(full);
  else if (full) {
    SAVE.bestDance = Math.max(SAVE.bestDance, dance.hits);
    finishTrial("dance", Math.round(q * 100));
  }
  hud();
}

// ---------- photos ----------
let shot = null;
function photo(P) {
  shot = { at: performance.now() + 1500, id: P.photo };
}
function takeShot() {
  // right after a frame is drawn, while the picture is still there
  if (!shot || performance.now() < shot.at) return;
  const id = shot.id;
  shot = null;
  if (!action) return;
  window.VISITS?.did("photo");
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    s = Math.min(canvas.width, canvas.height * 1.25),
    h = s / 1.25;
  c.width = 1000;
  c.height = 940;
  g.fillStyle = "#fffdf4";
  g.fillRect(0, 0, 1000, 940);
  g.drawImage(canvas, (canvas.width - s) / 2, (canvas.height - h) / 2, s, h, 40, 40, 920, 736);
  g.fillStyle = "#14353f";
  g.font = "44px 'Dela Gothic One', sans-serif";
  g.fillText(
    {
      fountain: "At the fountain",
      crossing: "Tokyo, at night",
      lookout: "Sunrise, from the top",
      lighthouse: "By the lighthouse",
    }[id],
    44,
    850,
  );
  g.font = "700 26px 'Zen Kaku Gothic New', sans-serif";
  g.fillText("Emma's world, jecrs687.github.io", 44, 896);
  $("flash").classList.remove("on");
  void $("flash").offsetWidth;
  $("flash").classList.add("on");
  SFX.snap();
  $("shot").src = c.toDataURL("image/jpeg", 0.88);
  $("photo").hidden = false;
  clearTimeout(photo.t);
  photo.t = setTimeout(() => {
    $("photo").hidden = true;
  }, 8000);
  photo.c = c;
  if (id && !SAVE.photos.includes(id)) {
    SAVE.photos.push(id);
    if (SAVE.photos.length < 4) tell(`Photo ${SAVE.photos.length} of 4`);
  }
  check();
}
async function sharePhoto() {
  const b = await new Promise(r => photo.c.toBlob(r, "image/jpeg", 0.92)),
    f = new File([b], "emmas-world.jpg", { type: "image/jpeg" });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
    } catch (e) {
      /* closed without sharing */
    }
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- called by game/start.js and the frame loop ----------
function gameSetup() {
  netUp();
  makePals();
  makeMarks();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
  party.pts = new THREE.Points(
    g,
    Object.assign(new THREE.PointsMaterial({ size: 0.11, vertexColors: true }), {
      onBeforeCompile: s => {
        s.vertexShader = s.vertexShader.replace(
          "#include <logdepthbuf_vertex>",
          "gl_PointSize = min(gl_PointSize, scale * .045);\n#include <logdepthbuf_vertex>",
        );
      },
    }),
  );
  party.pts.frustumCulled = false;
  party.pts.visible = false;
  scene.add(party.pts);
  $("ride").onclick = toggleRide;
  const mute = () => {
    $("sound").setAttribute("aria-pressed", !SAVE.mute);
    if (SND.out) SND.out.gain.value = SAVE.mute ? 0 : 0.5;
  };
  $("sound").onclick = () => {
    SAVE.mute = !SAVE.mute;
    mute();
    store.save();
  };
  mute();
  LANES.forEach((n, l) => {
    const b = $("lane" + l);
    b.onclick = e => { if (!e.detail) press(l); };
    b.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      press(l);
    };
  });
  $("danceStop").onclick = () => (melody.on ? stopRace() : endDance(false));
  addEventListener("keydown", e => {
    if (melody.on && e.code in DANCEKEYS) {
      e.preventDefault();
      if (!e.repeat) press(DANCEKEYS[e.code]);
      return;
    }
    if (!dance.on) {
      if (e.code === "Escape" && !open()) $("photo").hidden = true;
      return;
    }
    if (e.code in DANCEKEYS) {
      e.preventDefault();
      if (!e.repeat) press(DANCEKEYS[e.code]);
    } else if (e.code === "Escape") endDance(false);
  });
  $("photoSave").onclick = sharePhoto;
  $("photoClose").onclick = () => {
    $("photo").hidden = true;
  };
  $("again").onclick = () => {
    if ($("again").dataset.sure) {
      try {
        localStorage.removeItem("emma-world");
      } catch (e) {
        /* nothing saved */
      }
      store.save = () => {};
      location.reload();
    } else {
      $("again").dataset.sure = 1;
      $("again").textContent = "Tap again to erase your progress";
    }
  };
  const F = $("full");
  if (document.fullscreenEnabled) {
    F.hidden = false;
    F.onclick = async () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      try {
        await document.documentElement.requestFullscreen({ navigationUI: "hide" });
        if (LOW) await screen.orientation.lock("landscape");
      } catch (e) {
        /* stays as it is */
      }
    };
  }
  for (const id in FRIENDS) placeFriend(id);
  gather();
  hud();
}
function gameStep(dt, t) {
  const p = RIG.position;
  rideW += ((riding ? 1 : 0) - rideW) * ease(9, dt);
  boost = Math.max(0, boost - dt);
  if (riding && speed > 1) SAVE.ride += speed * dt;
  if (!busy) {
    for (const [x, z, a] of PADS)
      if (
        Math.hypot(p.x - x, p.z - z) < 1.2 &&
        speed > 1 &&
        boost < 0.9 &&
        p.y < groundH(x, z) + 1.6 &&
        Math.abs(turnTo(rotY, a)) < 1.3
      ) {
        if (boost <= 0) {
          SFX.boost();
        }
        boost = 1.6;
      }
    for (const [x, z, up = 7.4, y] of BOUNCE)
      if (Math.hypot(p.x - x, p.z - z) < 0.85 && !flying && (y === undefined || Math.abs(p.y - y) < 0.6)) {
        flying = true;
        vy = up;
        SFX.boing();
        COMBO.add("Bounce", 50);
        BUZZ(15);
      }
  }
  if (speed > 0.6 && !flying && !swimming) {
    // on foot a step sounds when a shoe comes down (emma/feet.js), on the capybara every 1.1 metres
    const n = riding ? Math.floor((rode += speed * dt) / 1.1) : Math.floor(phase / Math.PI);
    if (n !== stepAt) {
      stepAt = n;
      SFX.step();
    }
  }
  petting(dt);
  pals(dt, t);
  keep(dt);
  dancing();
  arrows(dt, t);
  confetti(dt);
  carrying(dt);
  talking(dt);
  melody.step(dt);
  music();
}
