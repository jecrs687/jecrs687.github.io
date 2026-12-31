// The avatars that players make for themselves: a list of choices, and the figure they add up to. The hair and clothes are
// those of Emma's guests (island/guests.js), the body is that of the crowd (engine/crowd.js).
"use strict";
const AVATAR = (() => {
  // An avatar is one number per part, in this order. It travels like that, so new parts and options only go at the end;
  // the server (multiplayer/) takes up to 24 numbers below 64.
  const CLOTH = [
    ["White", "#f7f1e3"], ["Black", "#2b2a33"], ["Grey", "#8d95a1"], ["Red", "#d1443f"], ["Orange", "#ee8434"], ["Yellow", "#f6c445"],
    ["Green", "#3f9a5c"], ["Teal", "#2a9a97"], ["Sky", "#6db7e2"], ["Blue", "#2a5fb8"], ["Navy", "#2a3658"], ["Purple", "#7d63c4"],
    ["Pink", "#ef86ad"], ["Wine", "#7c2a3c"], ["Brown", "#7b5236"], ["Sand", "#cbab7c"],
  ];
  const PARTS = [
    { id: "name", options: [
      "Mango", "Pixel", "Coral", "Biscuit", "Comet", "Pepper", "Maple", "Cosmo", "Kiwi", "Ziggy", "Nacho", "Pistachio", "Turbo", "Sunny",
      "Waffle", "Echo", "Clover", "Domino", "Papaya", "Rocket", "Saffron", "Bubbles", "Cookie", "Pretzel", "Noodle", "Pebble", "Sprout",
      "Marble", "Tango", "Ginger", "Cactus", "Olive", "Peanut", "Paprika", "Lemon", "Moss", "Cocoa", "Taco", "Acorn", "Bamboo",
    ] },
    { id: "skin", tab: "Face", name: "Skin", colours: [
      ["Porcelain", "#f7d9c4"], ["Light", "#f0c8a0"], ["Warm", "#e8b48a"], ["Olive", "#d3a077"], ["Tan", "#c98d5e"], ["Brown", "#a06a43"],
      ["Deep brown", "#7d5034"], ["Dark", "#5a3926"],
    ] },
    { id: "hair", tab: "Hair", name: "Hair", options: ["Short", "Quiff", "Layers", "Spiky", "Cropped", "Bun", "Bob", "Long", "Waves", "Long waves", "Curls", "Big curls", "None"] },
    { id: "hairColour", tab: "Hair", name: "Hair colour", colours: [
      ["Black", "#1c1a1e"], ["Dark brown", "#33211a"], ["Brown", "#5a3520"], ["Chestnut", "#7d4528"], ["Red", "#a8452a"], ["Dark blond", "#a87c45"],
      ["Blond", "#d9b064"], ["Grey", "#b4b2b3"], ["White", "#ece8e0"], ["Pink", "#e8799f"], ["Blue", "#3f74bd"], ["Green", "#3d8f68"],
    ] },
    { id: "eyes", tab: "Face", name: "Eyes", colours: [
      ["Dark", "#3b2419"], ["Brown", "#71402c"], ["Hazel", "#8f6b35"], ["Green", "#5c8a5b"], ["Blue", "#5f93bd"], ["Grey", "#7f8b96"],
    ] },
    { id: "lashes", tab: "Face", name: "Lashes", options: ["None", "Long"] },
    { id: "beard", tab: "Face", name: "Beard", options: ["None", "Moustache", "Short", "Full"] },
    { id: "glasses", tab: "Face", name: "Glasses", options: ["None", "Square", "Round", "Sunglasses"] },
    { id: "hat", tab: "Hair", name: "On the head", options: ["Nothing", "Cap", "Beanie", "Straw hat", "Top hat", "Crown", "Headphones", "Flower"] },
    { id: "hatColour", tab: "Hair", name: "Its colour", colours: CLOTH, when: c => c.hat },
    { id: "top", tab: "Clothes", name: "Top", options: ["T-shirt", "Pocket", "Stripe", "Number 10", "Open jacket", "Knitted", "Flowers", "Dungarees"] },
    { id: "topColour", tab: "Clothes", name: "Its colour", colours: CLOTH },
    { id: "sleeves", tab: "Clothes", name: "Sleeves", options: ["Short", "Long"] },
    { id: "bottoms", tab: "Clothes", name: "Below", options: ["Trousers", "Shorts", "Skirt"] },
    { id: "bottomsColour", tab: "Clothes", name: "Its colour", colours: CLOTH },
    { id: "shoes", tab: "Clothes", name: "Shoes", colours: CLOTH },
    { id: "extra", tab: "Clothes", name: "And also", options: ["Nothing", "Satchel", "Backpack", "Camera", "Scarf", "Necklace", "Hoops"] },
  ];
  const size = p => (p.options || p.colours).length;
  // Whatever arrives, from the network or from storage, becomes a list that fits
  const tidy = look => PARTS.map((p, i) => (Number.isInteger(look?.[i]) && look[i] >= 0 ? look[i] % size(p) : 0));
  const COMMON = { lashes: 0.5, beard: 0.3, glasses: 0.35, hat: 0.4, extra: 0.45 }; // how often a random avatar has one
  const chance = () =>
    PARTS.map(p => {
      if (COMMON[p.id] && Math.random() > COMMON[p.id]) return 0;
      const n = p.id === "hairColour" ? 9 : p.id === "hair" ? 12 : size(p);
      return Math.floor(Math.random() * n);
    });

  const NONE = -9; // no such piece
  const CLOSED = [1, 2, 3, 4]; // hats that press the hair down
  function hat(b, c, col, flower) {
    const { white, black } = GUEST_INK;
    if (c.hat === 1) {
      b.cyl(0.23, 0.172, 0.155, 16, col, 0, 1.15, -0.018);
      b.box(0.33, 0.026, 0.15, col, 0, 1.158, 0.204);
      b.box(0.066, 0.05, 0.026, white, 0, 1.205, 0.178);
      b.cyl(0.021, 0.019, 0.014, 8, white, 0, 1.316, -0.018);
    } else if (c.hat === 2) {
      b.cyl(0.224, 0.176, 0.135, 14, col, 0, 1.19, -0.012);
      b.cyl(0.176, 0.082, 0.052, 14, col, 0, 1.325, -0.012);
      b.cyl(0.236, 0.234, 0.066, 14, col, 0, 1.146, -0.012);
      b.blob(0.053, 0.05, 0.053, white, 0, 1.407, -0.012, { rough: 0.14 });
    } else if (c.hat === 3) {
      b.cyl(0.3, 0.298, 0.022, 18, "#e8c277", 0, 1.159, 0);
      b.cyl(0.214, 0.176, 0.155, 14, "#e8c277", 0, 1.18, 0);
      b.cyl(0.217, 0.211, 0.04, 14, col, 0, 1.183, 0);
    } else if (c.hat === 4) GUEST_WEAR.topHat(b, col, col);
    else if (c.hat === 5) GUEST_WEAR.crown(b, "#f0bb3f", "#fff3c4");
    else if (c.hat === 6) {
      for (const s of [-1, 1]) {
        b.beam([s * 0.212, 1.074, 0], [s * 0.172, 1.268, 0], 0.018, black);
        b.beam([s * 0.172, 1.268, 0], [0, 1.338, 0], 0.018, black);
        b.blob(0.052, 0.084, 0.079, black, s * 0.21, 1.034, 0.015, { rough: 0 });
        b.blob(0.024, 0.053, 0.049, col, s * 0.25, 1.034, 0.015, { rough: 0 });
      }
    } else if (c.hat === 7) flower(-0.181, 1.181, 0.16, 0.073, col);
  }
  function dress(b, F, attach, { head, torso, leg }) {
    const { choice: c } = F,
      { necklace, ring, beard, flower } = guestTrinkets(b, F.hair),
      { gold, white, black } = GUEST_INK,
      style = [null, "quiff", "layers", "spikes", "crop", null, null, "long", "waves", "ripples", "curls", "puffs"][c.hair];
    attach(head, () => {
      const first = b.n;
      if (style) GUEST_HAIR[style](b, F.hair);
      F.hairFrom = first;
      F.hairTo = b.n;
      if (c.beard === 1)
        for (const s of [-1, 1]) b.beam([0, 0.99, 0.194], [s * 0.069, 0.972, 0.168], 0.02, F.hair);
      if (c.beard > 1) beard(c.beard === 2 ? 0.046 : 0.071);
      if (c.glasses === 2) GUEST_WEAR.roundGlasses(b, ring, "#8a6238");
      if (c.glasses === 3) GUEST_WEAR.sunglasses(b, ring, black, "#2b2f3b", "#8fa6bd");
      hat(b, c, F.hatColour, flower);
      if (c.extra === 6) for (const s of [-1, 1]) ring(s * 0.19, 0.952, 0.116, 0.033, 0.042, gold);
    });
    const pale = [0, 5, 15].includes(c.topColour);
    attach(torso, () => {
      if (c.top === 3) GUEST_WEAR.number(b, ring, pale ? "#18764c" : white);
      if (c.top === 4) GUEST_WEAR.openJacket(b, c.topColour === 0 ? black : white, "#c9ccd2", F.shirt);
      if (c.top === 5) GUEST_WEAR.knit(b, F.shirt, pale ? "#c5a878" : "#f3ead8");
      if (c.top === 6) GUEST_WEAR.blossoms(b, flower, pale ? "#ef6f6c" : white, pale ? "#4aa3a0" : "#ffe08a");
      if (c.bottoms === 2) {
        b.box(0.43, 0.25, 0.31, F.pants, 0, 0.319, 0, { tx: 0.74, tz: 0.72 });
        b.box(0.326, 0.03, 0.226, F.pants, 0, 0.555, 0);
      }
      if (c.extra === 2) GUEST_WEAR.backpack(b);
      if (c.extra === 3) GUEST_WEAR.camera(b, ring);
      if (c.extra === 4) GUEST_WEAR.scarf(b);
      if (c.extra === 5) necklace(0.735, gold);
    });
    if (c.bottoms === 1)
      for (const s of [-1, 1]) attach(leg, () => b.box(0.142, 0.05, 0.158, F.pants, s * 0.076, 0.262, 0), s);
  }
  // Everything about an avatar that the figure and the face drawing (faceOf) ask for, like an entry of FRIENDS
  function person(look) {
    const list = tidy(look),
      choice = Object.fromEntries(PARTS.map((p, i) => [p.id, list[i]])),
      colour = id => PARTS.find(p => p.id === id).colours[choice[id]][1];
    return {
      id: "avatar",
      name: PARTS[0].options[choice.name],
      choice,
      skin: colour("skin"),
      hair: colour("hairColour"),
      shirt: colour("topColour"),
      pants: colour("bottomsColour"),
      hatColour: colour("hatColour"),
      costume: {
        shoes: colour("shoes"),
        iris: colour("eyes"),
        lips: choice.lashes ? "#b0505a" : undefined,
        long: !!choice.sleeves,
        bald: choice.hair === 12,
        shorts: choice.bottoms > 0,
        skirt: choice.bottoms === 2,
        bare: choice.bottoms > 0,
      },
      // the pieces of the crowd figure: bun and bob; pocket, stripe, dungarees and satchel; square glasses
      pieces: [{ 0: 0, 5: 1, 6: 3 }[choice.hair] ?? NONE, choice.extra === 1 ? 3 : ({ 1: 0, 2: 2, 7: 1 }[choice.top] ?? NONE), +(choice.glasses === 1)],
      dress,
    };
  }
  function shape(F) {
    const g = peopleShape(F),
      { position, part } = g.attributes;
    if (CLOSED.includes(F.choice.hat))
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i);
        if (y < 1.06 || !(part.getX(i) === 3 || (i >= F.hairFrom && i < F.hairTo))) continue;
        const x = position.getX(i),
          z = position.getZ(i) + 0.012,
          r = Math.hypot(x, z),
          k = Math.min(1, lerp(0.235, 0.165, smooth(1.06, 1.15, y)) / (r || 1));
        position.setXYZ(i, x * k, Math.min(y, 1.15 + (y - 1.15) * 0.2), z * k - 0.012);
      }
    return g;
  }
  return { PARTS, tidy, chance, person, shape };
})();
