// The festa and its people: talking, the opening, the stall, the two music games and the ending. The people themselves
// (FRIENDS) and what they ask for (LIGHTS) are listed in game/story.js. Loaded right after game/quests.js.
"use strict";
const PARTYAT = 14,
  fete = { on: false, t: 0, step: "", boom: 0 };

// ---------- where everybody stands: at their own work, and in the village once their lights are home ----------
const lightsOf = id => GOALS.filter(g => LIGHTS[g.id].who === id),
  RINGSPOTS = [];
function seatFriends() {
  const [cx, cz] = FESTA.at;
  const occupied = WALKERS.filter(w => w.still && (w.dance || !w.friend || [FESTA_HOST, "tome", "nico"].includes(w.friend))).map(
    w => w.still,
  );
  RINGSPOTS.push(...FESTA.spots);
  // Keep a clear aisle between the square and the stage, even with a full cast.
  for (const radius of [6.6, 5.1, 8.3, 10]) {
    for (let i = 0; i < 32; i++) {
      if (RINGSPOTS.length >= Object.keys(FRIENDS).length) return;
      const angle = (i * TAU) / 32 + 0.2,
        x = cx + Math.sin(angle) * radius,
        z = cz + Math.cos(angle) * radius;
      if (Math.abs(x - cx) < 1.6 || z > 26 || Math.hypot(x + 113, z - 19.4) < 4.6) continue;
      const tooNear = ([a, b]) => Math.hypot(x - a, z - b) < 1.25;
      if (RINGSPOTS.some(tooNear) || occupied.some(tooNear)) continue;
      const y = groundH(x, z);
      if (QUESTS.clear(x, z, y, 0.48) && Math.abs(floorAt(x, z, 9) - y) < 0.35) RINGSPOTS.push([x, z, angle + Math.PI]);
    }
  }
}
function placeFriend(id) {
  const F = FRIENDS[id],
    w = F.w;
  if (!w) return;
  if (!RINGSPOTS.length) seatFriends();
  const stays = F.tip || [FESTA_HOST, "nico", "tome", "zeca"].includes(id);
  const go = fete.on ? id !== FESTA_HOST : !stays && lightsOf(id).every(g => isDone(g.id));
  const spot = RINGSPOTS[Object.keys(FRIENDS).indexOf(id)],
    to = go && spot ? spot : F.at || w.spot;
  if (
    !race.on &&
    Math.hypot(to[0] - w.still[0], to[1] - w.still[1]) > 0.3 &&
    (fete.on || !ready || Math.hypot(w.still[0] - RIG.position.x, w.still[1] - RIG.position.z) > 30)
  ) {
    w.still = to.slice();
    w.nap = 0;
    // Nobody is left at the old place: Emma would bump into it, look at it and lose his head for want of a height.
    w.x = w.ry = undefined;
    w.y = go && spot ? undefined : F.y;
  }
  F.hot.x = w.still[0];
  F.hot.z = w.still[1];
}

// The drawn face beside a talk and on the cards of the goals screen: an SVG of 64 by 64. All colours come from the cast.
const faceOf = (() => {
  const ink = "#281c26",
    ivory = "#fff2d1",
    gold = "#e8c766";
  const shape = (color, d) => `<path fill="${color}" d="${d}"/>`;
  const line = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
  const dot = (color, x, y, r) => `<circle fill="${color}" cx="${x}" cy="${y}" r="${r}"/>`;
  const parted = "M13 30Q9 3 32 5Q55 3 51 30L45 23Q35 17 32 12Q28 18 19 23Z";
  const straight = "M12 52 12 24Q11 6 31 6Q53 5 52 25L53 53 43 50H20Z";
  const beard = color =>
    shape(
      color,
      "M15 27 19 31 21 36 25 39Q26 35 32 35T39 39L43 36 45 31 49 27 48 38 42 45Q32 51 22 45L16 38ZM25 38Q32 46 39 38Q32 35 25 38Z",
    );
  // What sets each of the cast apart. back: hair behind the head; fringe: hair above the brow;
  // frames: colour of the glasses
  const LOOKS = {
    dion: ({ hair }) => ({
      back: shape(hair, straight),
      fringe: parted,
      accessories:
        shape("#3c3a3a", "M13 6 22 10 23 3 28 8 32 1 36 8 41 3 42 10 51 6 48 16Q32 12 16 16Z") +
        line("#8a8580", 1.6, "M16 14Q32 10 48 14") +
        line(gold, 2.7, "M15 34V41M49 34V41"),
      clothes:
        line("#1f7a4a", 3, "M24 47Q32 58 40 47") + line("#1f7a4a", 1.9, "M26 57 28 55V62M34 55C30 55 30 62 34 62S38 55 34 55"),
      lashes: true,
      mouth: "#d4727a",
    }),
    eric: () => ({
      fringe: "M14 30 10 15 17 16 12 8 26 9Q45 -3 50 13L52 27 46 24 42 15Q35 22 22 20L19 26Z",
      iris: "#6f97b8",
      clothes: line("#b4bfcb", 1.5, "M23 48Q32 60 41 48") + line("#26272b", 5, "M46 50 24 65"),
    }),
    camilo: ({ hair }) => ({
      back: shape(hair, "M14 20H50V43L44 40 43 46H21L20 40 14 43Z"),
      fringe: "M12 30Q5 7 22 5Q28 3 32 8Q37 3 43 5Q58 8 52 30L47 25 45 29Q35 23 32 13Q29 23 19 29L17 25Z",
      clothes: line("#cfd4da", 1.8, "M22 49Q32 65 42 49"),
      accessories: line("#cfd4da", 1.7, "M14 34V38M50 34V38") + dot("#16161a", 50, 39, 2),
    }),
    dani: ({ hair }) => ({
      back: shape(hair, straight),
      fringe: "M12 29Q9 3 29 6Q53 3 52 30L47 27Q43 20 29 14Q27 20 17 26Z",
      frames: "#b08a62",
      iris: "#4a2a1a",
      mouth: "#d8696c",
      lashes: true,
      clothes:
        shape("#b3283a", "M17 46Q32 40 47 46L45 55 39 56 42 64H23L25 56 18 54Z") +
        shape("#2e3550", "M18 47 24 46 25 54 19 54ZM32 44H39L38 55H32ZM25 56H33V64H23Z") +
        line("#efe4d6", 2.3, "M18 49Q32 54 46 49M25 59H40"),
    }),
    alessandro: () => ({
      fringe: "M13 31 12 20Q12 11 19 10L17 5 25 7 27 2 33 6 40 2 41 7 48 6 46 11Q53 13 52 21L51 31 47 26 46 18Q40 12 32 13Q23 12 18 18L17 26Z",
      iris: "#5b3a26",
      accessories:
        shape("#8b858166", "M17 33 21 36 25 39Q28 35 32 35.5T39 39L43 36 47 33 46 38 41 44 32 47 23 44 18 38ZM26 38.5Q32 44 38 38.5Q32 37 26 38.5Z") +
        line("#8b8581", 3, "M14.5 22 15.5 29M49.5 22 48.5 29") +
        line("#b9654d55", 1.3, "M25 17Q32 15 39 17M27 20Q32 18.5 37 20") +
        shape("#c98d4c", "M50 50H60L55 63Z") +
        dot("#b3b35c", 55, 48, 5.4) +
        shape("#fff6e2", "M50 45Q49 41 53 40Q53 36 56 35Q56 38 58 40Q62 42 60 46Q55 48 50 45Z"),
      clothes:
        line(ivory, 1.4, "M11 54 15 51 19 54 23 51 27 55M10 60 14 57 18 60 22 57 26 60M37 55 41 51 45 54 49 51M37 60 41 57 45 60 49 57 53 60") +
        shape("#1c1b20", "M22 46 27 45 32 52 37 45 42 46 38 55 32 53 26 55Z") +
        line(ivory, 1.2, "M22 47 26 54 32 52 38 54 42 47"),
    }),
    olivia: ({ hair, skin }) => ({
      back: shape(hair, "M10 55Q4 49 10 40Q5 35 10 24Q8 6 29 5Q52 1 54 24Q60 31 54 39Q60 49 53 56L44 49H21Z"),
      fringe: "M12 33Q7 9 24 7Q44 -2 52 17L51 31 44 25Q31 21 26 13Q24 20 18 24Z",
      lashes: true,
      mouth: "#d2555c",
      accessories: line(gold, 2, "M15 33a4 4 0 1 0 .1 0M49 33a4 4 0 1 0 .1 0"),
      clothes:
        shape(skin, "M11 52Q16 49 25 47L41 48Q32 56 10 56Z") +
        line(gold, 1.4, "M24 48Q32 57 40 48M22 49Q32 64 42 49") +
        line("#363338", 2.8, "M46 49 23 64") +
        shape("#cfd4da", "M22 55 24 58 28 58 25 61 26 64 22 62 18 64 19 61 16 58 20 58Z"),
    }),
    yesir: ({ hair }) => ({
      back: shape(
        hair,
        "M8 53Q1 47 7 40Q1 32 8 27Q4 17 12 13Q13 3 23 6Q32 0 39 5Q49 2 52 12Q61 13 56 24Q63 29 57 36Q64 45 56 49L53 55 43 50H20Z",
      ),
      fringe: "M12 26Q7 13 20 12Q25 3 32 11Q42 4 46 14Q55 15 50 28L44 26Q42 18 36 19L32 14Q29 19 24 18Q24 24 18 24L16 31Z",
      lashes: true,
      mouth: "#cf5a62",
      clothes:
        shape("#1f1b1d", "M22 48H42L37 64H27Z") +
        line("#c9ccd2", 1, "M21 49 26 64M43 49 38 64") +
        line(gold, 1.6, "M24 48Q32 63 40 48"),
    }),
    glenn: ({ hair, skin }) => ({
      fringe: "M14 29 13 16 21 10H44L51 16 50 29 46 25 45 19H19L18 25Z",
      frames: gold,
      accessories:
        beard(hair) +
        shape("#16603f", "M16 3Q32 0 48 3L46 16H18Z") +
        shape("#173535", "M17 9H47V15H17Z") +
        shape(gold, "M27 9H37V15H27Z") +
        shape(ink, "M30 11H34V13H30Z") +
        line("#239b57", 4.5, "M10 17Q32 13 54 17") +
        shape("#9b243a99", "M16 25H30V34L26 36H20L16 33ZM34 25H48V33L44 36H38L34 34Z") +
        line("#ffe9c8", 1.6, "M20 30 23 27M38 30 41 27") +
        shape("#ffbf57", "M45 44H59L57 60H47Z") +
        line(ivory, 4, "M45 44H59") +
        line(skin, 5, "M59 52 54 54"),
      clothes:
        shape("#30333a", "M2 64 6 53Q9 49 23 47L27 64ZM62 64 58 53Q55 49 41 47L37 64Z") +
        line("#565661", 2.4, "M19 49 15 54 22 63M45 49 49 54 42 63"),
    }),
    keith: () => ({
      fringe: "M14 29 13 17 19 18 17 29ZM50 29 51 17 45 18 47 29Z",
      accessories:
        shape("#203858", "M12 18Q13 4 32 4T52 18Z") +
        line("#51708e", 1.6, "M31 5Q23 7 23 16M33 5Q41 7 41 16") +
        shape("#152644", "M9 18Q34 12 53 17L51 21Q32 18 15 22Z") +
        shape("#fffdf3", "M27 7H37V14H27Z") +
        dot("#cf3846", 32, 10.5, 2.4),
      clothes:
        shape("#e1fff4", "M16 49 25 46 32 52 39 46 48 49 40 56 32 52 24 56Z") +
        line("#31383f", 2.3, "M21 48 26 56M43 48 38 56") +
        shape("#303841", "M21 54H27L29 52H35L37 54H43V64H21Z") +
        dot("#b3c5d0", 32, 59, 5) +
        dot("#24344c", 32, 59, 3.4) +
        dot("#82dbed", 31, 58, 1.4),
    }),
    daniela: ({ shirt, hair, skin }) => ({
      back: shape(hair, "M9 62Q4 57 9 47Q5 40 10 31Q7 7 25 5L32 6Q53 1 54 24Q59 34 54 42Q61 51 55 62L43 54H21Z"),
      fringe: parted,
      lashes: true,
      mouth: "#b14956",
      frames: null,
      clothes:
        line("#602337", 5, "M22 47Q32 56 42 47") + line("#b85b68", 1.5, "M25 56 28 59 25 62M31 56 34 59 31 62M37 56 40 59 37 62"),
      accessories:
        shape(
          hair,
          "M12 21Q21 25 16 38Q21 44 16 53L18 61Q9 58 13 47Q7 38 12 21ZM52 21Q43 25 48 38Q43 44 48 53L46 61Q55 58 51 47Q57 38 52 21Z",
        ) +
        line("#ffffff28", 1.8, "M28 9Q15 15 15 23M36 9Q49 15 49 23") +
        line(skin, 4.5, "M11 46 16 36M11 46 6 34") +
        dot(skin, 11, 47, 5.5) +
        line(skin, 6, "M11 48 13 55") +
        line(gold, 2, "M16 52 9 54M10 40 7 41") +
        line(shirt, 11, "M13 58 15 64"),
    }),
    diana: ({ shirt, hair, skin }) => ({
      back: shape(hair, "M12 45Q1 43 8 32Q1 23 10 18Q7 8 19 8Q25 0 33 6Q42 0 48 9Q59 8 55 20Q64 26 56 33Q62 43 51 46L43 43H22Z"),
      fringe: "M13 28Q7 13 20 11Q32 2 42 10Q54 12 51 29L46 25Q40 26 40 19Q31 23 28 15Q25 23 19 21L17 29Z",
      lashes: true,
      mouth: "#ba4853",
      accessories:
        dot("#fffdf3", 44, 14, 4) +
        dot("#fffdf3", 49, 10, 4) +
        dot("#fffdf3", 54, 14, 4) +
        dot("#fffdf3", 52, 19, 4) +
        dot("#fffdf3", 46, 19, 4) +
        dot(shirt, 49, 15, 3.1) +
        dot(gold, 15, 35, 2) +
        dot(gold, 49, 35, 2),
      clothes:
        shape(skin, "M10 53Q13 49 26 46H38Q51 49 54 53L57 64H47L44 54Q32 61 20 54L17 64H7Z") +
        line(shirt, 4, "M20 49 21 57M44 49 43 57") +
        line(ivory, 2, "M19 56Q32 62 45 56"),
    }),
    epaminondas: ({ shirt, hair }) => ({
      fringe: "M13 27 13 16H51V27L46 29 44 20H20L18 29Z",
      accessories:
        beard(hair) +
        shape("#fffdf3", "M14 17Q1 10 19 5Q32 0 45 5Q63 10 50 17Z") +
        shape("#1a304f", "M13 13H51V18Q32 24 13 18Z") +
        line(gold, 2, "M15 15Q32 18 49 15") +
        dot(shirt, 32, 9.5, 4.9) +
        line(gold, 1.5, "M32 7V12M29.5 10Q32 14 34.5 10M30.5 8H33.5"),
      clothes: line("#fffdf4", 3.5, "M13 52H51M10 59H54") + shape(shirt, "M21 47 26 46 32 51 38 46 43 47 32 58Z"),
    }),
    samuel: ({ hair }) => ({
      fringe: "M14 30 12 19Q13 11 19 11Q20 5 27 7Q31 2 37 6Q44 4 46 11Q54 11 51 28L47 30 44 20 40 16Q30 20 22 17L18 29Z",
      accessories: beard(hair) + line(hair, 2.8, "M18 34Q20 46 32 47T46 34"),
      clothes:
        shape("#fffdf5", "M21 48Q32 55 43 48L40 64H24Z") +
        shape("#9097a2", "M14 50 19 43 24 45 29 64H14ZM50 50 45 43 40 45 35 64H50Z") +
        line("#d5d9dd", 2, "M23 49 27 63M41 49 37 63") +
        line("#2b62b2", 6, "M15 50 14 64M49 50 50 64") +
        line("#72a6ed", 2, "M14 56H16M48 56H50"),
    }),
    ryo: ({ shirt, hair }) => ({
      back: shape(hair, "M14 18H50V36Q49 42 52 44L47 43 47 47 40 44H24L17 47 17 43 12 44Q15 42 14 36Z"),
      fringe: "M14 29Q9 15 17 12Q17 5 25 6Q30 0 39 3L37 6Q46 3 47 11Q55 13 51 29L46 26 42 16Q37 19 29 16Q21 15 18 26Z",
      accessories: line("#ffffff26", 2, "M21 13Q22 10 26 9M28 12Q29 7 34 7M36 13Q39 10 42 11"),
      clothes:
        shape(shirt, "M2 64 6 54Q9 50 22 47L26 64ZM62 64 58 54Q55 50 42 47L38 64Z") +
        line("#85878d", 2.2, "M23 48Q32 57 41 48") +
        line("#202127", 6, "M17 50 42 65") +
        line("#74787e", 2, "M25 52 22 57"),
    }),
  };
  // People without a look of their own, such as those who get a delivery: a haircut and an outfit by number
  function plainLook({ shirt, hair, pants }, cut, outfit) {
    let back = "",
      accessories = "",
      clothes = "";
    const fringe = cut === 0 ? "M14 29 13 14 23 6 40 6 50 13 50 29 45 24 43 16 25 22 28 17 20 22Z" : parted;
    if (cut === 1) {
      back = dot(hair, 32, 9, 9);
      accessories = line("#ffcb4f", 3, "M24 8Q32 5 40 8");
    }
    if (cut === 2)
      accessories =
        shape(shirt, "M12 19Q13 4 32 4T52 19Z") +
        shape(shirt, "M10 18H54L51 22Q33 19 13 22Z") +
        line("#0003", 1.7, "M11 19Q32 14 53 19") +
        dot(ivory, 32, 11, 3);
    if (cut === 3) back = shape(hair, "M10 44 13 18H51L54 44 43 48H21Z");
    if (outfit === 0) clothes = shape(ivory, "M39 55H47V60L43 62 39 60Z");
    if (outfit === 1) clothes = shape(pants, "M18 49 22 48 25 56H39L42 48 46 49 43 56V64H21V56Z");
    if (outfit === 2) clothes = shape(ivory, "M10 55H54L56 60H8Z");
    if (outfit === 3) clothes = line("#834728", 4, "M45 49 21 65") + line("#ffd56e", 3, "M32 55 35 59");
    return { back, fringe, accessories, clothes };
  }
  // An avatar borrows the hair of whoever wears it like that
  function avatarLook(F) {
    const { choice: c, hair, shirt, hatColour } = F,
      like = { 1: "eric", 2: "camilo", 3: "ryo", 7: "dion", 8: "olivia", 9: "daniela", 10: "yesir", 11: "diana" }[c.hair],
      from = like && LOOKS[like] ? LOOKS[like](F) : plainLook(F, { 5: 1, 6: 3 }[c.hair] ?? 0, { 1: 0, 7: 1 }[c.top] ?? -1),
      none = c.hair === 12,
      hats = [
        "",
        shape(hatColour, "M12 19Q13 4 32 4T52 19Z") + shape(hatColour, "M10 18H54L51 22Q33 19 13 22Z") + dot(ivory, 32, 11, 3),
        shape(hatColour, "M12 19Q12 3 32 3T52 19Z") + line(hatColour, 6, "M14 19H50") + line("#0002", 1.5, "M12 16H52") + dot(ivory, 32, 3, 3.5),
        shape("#e8c277", "M17 17Q18 3 32 3T47 17Z") + line("#e8c277", 4.5, "M6 19H58") + line(hatColour, 4, "M18 15H46"),
        shape(hatColour, "M17 2H47L46 17H18Z") + line(hatColour, 4.5, "M9 18H55") + line("#1d1b22", 3.5, "M18 14H46"),
        shape("#f0bb3f", "M14 17 12 5 21 10 26 3 32 9 38 3 43 10 52 5 50 17Z"),
        line("#242128", 3.5, "M12 30Q10 4 32 4T52 30") + line(hatColour, 7, "M12 27V36M52 27V36"),
        [0, 1, 2, 3, 4].map(i => dot(hatColour, 18 + 5 * Math.sin(i * 1.26), 14 - 5 * Math.cos(i * 1.26), 3.4)).join("") + dot(gold, 18, 14, 2.6),
      ];
    return {
      back: none ? "" : from.back,
      fringe: none ? "" : from.fringe,
      clothes:
        (from.clothes && !like ? from.clothes : "") +
        (c.top === 2 ? line(ivory, 4, "M11 56H53") : "") +
        (c.top === 4 ? shape(c.topColour ? ivory : "#242128", "M26 46H38L36 64H28Z") : "") +
        (c.extra === 4 ? line("#b92d3a", 7, "M20 48Q32 54 44 48") : ""),
      accessories:
        (c.beard > 1 ? beard(hair) : c.beard ? line(hair, 3, "M26 36Q32 33 38 36") : "") +
        (c.extra === 6 ? line(gold, 2, "M15 33a4 4 0 1 0 .1 0M49 33a4 4 0 1 0 .1 0") : "") +
        hats[c.hat],
      frames: [null, "#2b2430", "#8a6238", "#17161c"][c.glasses],
      iris: F.costume.iris,
      lashes: !!c.lashes,
      mouth: c.lashes ? "#c65a63" : undefined,
    };
  }
  return F => {
    const { id, shirt, hair, skin } = F,
      [cut, outfit, glasses] = F.style || people.styles[id] || [0, 0, 0];
    let {
      back = "",
      fringe,
      accessories = "",
      clothes,
      frames = glasses ? ink : null,
      iris = ink,
      mouth = "#632d33",
      lashes = false,
    } = F.choice ? avatarLook(F) : LOOKS[id] ? LOOKS[id](F) : plainLook(F, cut, outfit);
    if (frames)
      accessories += `<g fill="none" stroke="${frames}" stroke-width="2.2">
    <rect x="16" y="24" width="14" height="12" rx="5"/><rect x="34" y="24" width="14" height="12" rx="5"/>
    <path d="M30 28H34M13 26H16M48 26H51"/></g>`;
    const smile =
      id === "eric" || id === "ryo" || id === "samuel"
        ? shape("#71363b", "M25 37Q32 39 39 37Q32 49 25 37Z") + line("#fff", 2, "M28 39H36")
        : line(mouth, 2.3, "M27 38Q32 42 37 38");
    return `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    ${back}${shape(shirt, "M6 64 10 53Q12 49 26 46H38Q52 49 54 53L58 64Z")}${shape(skin, "M26 41H38V48Q32 54 26 48Z")}${clothes}
    ${dot(skin, 16, 31, 4)}${dot(skin, 48, 31, 4)}
    ${shape(skin, "M15 22 22 11H42L49 22 47 36 41 43 32 46 23 43 17 36Z")}
    ${shape("#3118261c", "M32 11H42L49 22 47 36 41 43 32 46 41 39 44 33 43 21Z")}
    ${shape(hair, fringe)}${line(hair, 2.1, "M20 23Q24 21 27 23M37 23Q41 21 44 23")}
    ${line("#c14a484d", 3, "M19 35H23M41 35H45")}${line("#6e352b4d", 2, "M31 34H33")}
    ${lashes ? line(ink, 1.8, "M20 27 24 29M44 27 40 29") : ""}
    ${dot(iris, 24, 30, 3)}${dot(iris, 40, 30, 3)}${dot("#fff", 23, 29, 1)}${dot("#fff", 39, 29, 1)}
    ${smile}${accessories}</svg>`;
  };
})();

// ---------- talking: one person, short lines, sometimes a question. A tap anywhere goes on ----------
const talk = { who: null, lines: [], i: 0, n: 0, s: "", done: null, pick: 0 };
function talkLine() {
  const q = talk.lines[talk.i];
  talk.s = together.named(q.ask || q);
  talk.n = 0;
  talk.said = 0;
  $("talkText").textContent = "";
  $("talkAsk").replaceChildren();
  $("talkBox").classList.toggle("asks", !!q.ask);
}
Object.assign(TALK, {
  open(who, lines, done) {
    if (DRIVE.now) DRIVE.leave();
    held.clear();
    letGo();
    hush();
    Object.assign(talk, { who, lines, i: 0, done, pick: 0 });
    TALK.on = true;
    speak("Hello!");
    act(null);
    speed = MV.vx = MV.vz = 0;
    const p = RIG.position;
    if (who.x !== undefined) {
      rotY = heading = Math.atan2(who.x - p.x, who.z - p.z);
      view.az = rotY + Math.PI + (who.walker ? 0.84 : 0.7);
      view.el = 0.16;
      view.touched = performance.now();
    }
    $("talkName").textContent = who.name;
    $("talkFace").innerHTML = who.face;
    $("talkBox").hidden = $("talkPad").hidden = false;
    document.body.classList.add("talking");
    talkLine();
  },
  next(pick) {
    if (!TALK.on) return;
    const q = talk.lines[talk.i];
    if (talk.n < talk.s.length) {
      talk.n = talk.s.length;
      return;
    }
    if (q.ask) {
      if (pick === undefined) return;
      talk.pick = pick;
      speak(q.a[pick]);
    }
    SFX.page();
    if (++talk.i < talk.lines.length) talkLine();
    else TALK.close();
  },
  close() {
    TALK.on = false;
    $("talkBox").hidden = $("talkPad").hidden = true;
    document.body.classList.remove("talking");
    const f = talk.done;
    talk.done = null;
    if (f) f(talk.pick);
  },
});
let lift = 0;
function talking(dt) {
  if ((talking.t = (talking.t || 0) - dt) < 0) {
    talking.t = 0.7;
    for (const id in FRIENDS) placeFriend(id);
  }
  const want = VW > VH ? (song.on ? 0.17 : TALK.on ? 0.13 : 0) : 0;
  lift += (want - lift) * ease(5, dt);
  if (lift > 0.002 && !dance.on) cam.setViewOffset(VW, VH, 0, lift * VH, VW, VH); // Emma stands above the box, not behind it
  if (!TALK.on) return;
  if (talk.n < talk.s.length || !talk.said) {
    talk.n = Math.min(talk.s.length, talk.n + dt * 64);
    const n = Math.floor(talk.n);
    $("talkText").textContent = talk.s.slice(0, n);
    if (n > (talk.said || 0) + 3) {
      talk.said = n;
      SFX.talk(talk.who.pitch * (0.94 + Math.random() * 0.14));
    }
    if (n < talk.s.length) return;
    talk.said = 1;
    const q = talk.lines[talk.i];
    if (q.ask && !$("talkAsk").children.length)
      q.a.forEach((s, i) => {
        const b = document.createElement("button");
        b.className = "key";
        b.textContent = s;
        b.onclick = () => TALK.next(i);
        $("talkAsk").append(b);
      });
  }
}
const whoIs = id => {
  const F = FRIENDS[id],
    w = F.w,
    p = RIG.position,
    near = w && Math.hypot(w.still[0] - p.x, w.still[1] - p.z) < 9;
  return { name: F.name, face: faceOf(F), pitch: F.pitch, x: near ? w.still[0] : undefined, z: near ? w.still[1] : undefined };
};
const remember = s => {
  if (!SAVE.told.includes(s)) SAVE.told.push(s);
};

// ---------- meeting somebody: they ask for help, or thank Emma ----------
const SHUT = {
  glide: "Come back with 3 lights and I will lend you my glider.",
  night: `Mine is up in the sky. Come back when you can fly, at ${FLYAT} lights.`,
  tower: `The next one is on the tallest roof. Come back when you can fly, at ${FLYAT} lights.`,
  treasure: "Mine is across the water. You will need a friend who swims. Try the pond.",
};
function askFor(id) {
  // the lines for one light; a challenge ends with a question and can start at once
  islandGuide.clear();
  const T = QUESTS.trialOf(id),
    L = LIGHTS[id];
  TALK.open(whoIs(L.who), T ? [...L.ask, { ask: "Ready?", a: ["Let's go", "Later"] }] : L.ask, pick => {
    remember("a:" + id);
    if (!SAVE.met.includes(L.who)) SAVE.met.push(L.who);
    SAVE.track = id;
    trip.t = 0;
    store.save();
    hud();
    if (T && !pick) QUESTS.begin(T);
    else if (ITEMS[id] && !carry) take(id);
  });
}
function meet(id) {
  const F = FRIENDS[id],
    n = SAVE.done.length;
  if (!SAVE.met.includes(id)) SAVE.met.push(id);
  store.save();
  if (id === "nico") return openShop();
  if (F.tip) {
    if (isDone(F.tip)) return TALK.open(whoIs(id), F.end);
    const goal = GOALS.find(g => g.id === F.tip);
    // The islet is reachable once Emma has befriended the capybara.
    const next = F.tip === "treasure" && !SAVE.friend ? GOALS.find(g => g.id === "friend") : goal;
    if (!QUESTS.canDo(next)) return TALK.open(whoIs(id), [F.intro]);
    return TALK.open(
      whoIs(id),
      [F.intro, { ask: "Show you the way to “" + next.name + "”?", a: ["Show the way", "Later"] }],
      pick => {
        if (pick === 0) {
          islandGuide.clear();
          SAVE.track = next.id;
          store.save();
          hud();
        }
      },
    );
  }
  const list = lightsOf(id).filter(g => !isDone(g.id));
  const selected = list.find(g => g.id === SAVE.track && QUESTS.canDo(g));
  if (!selected && id === FESTA_HOST && n >= PARTYAT && SAVE.festa < (n === GOALS.length ? 2 : 1))
    return TALK.open(
      whoIs(id),
      [
        n === GOALS.length ? "Every single light is home. I counted twice!" : `${n} lights! That is enough for a real festa.`,
        { ask: "Shall we start?", a: ["Start the festa", "Not yet"] },
      ],
      pick => {
        if (!pick) startFesta();
      },
    );
  const g = selected || list.find(QUESTS.canDo);
  if (g) return askFor(g.id);
  if (list.length) return TALK.open(whoIs(id), [SHUT[list[0].id] || F.end[0]]);
  if (id !== FESTA_HOST) return TALK.open(whoIs(id), SAVE.festa ? [F.end[0], "What a night. Thank you, Emma."] : F.end);
  const to = QUESTS.now(),
    who = to && LIGHTS[to.id] && FRIENDS[LIGHTS[to.id].who];
  TALK.open(whoIs(id), [
    SAVE.festa
      ? `${n} of ${GOALS.length} lights. Look at it shine!`
      : `${n} lights are home. ${PARTYAT - n} more and we can start.`,
    ...(who ? [`I think ${who.name} could use some help.`] : []),
  ]);
}

// ---------- petting a capybara, and carrying lunch and coffee ----------
function petting(dt) {
  if (petT > 0) {
    if ((petT -= dt) > 0) return;
    petT = 0;
    if (isDone("friend")) return;
    const p = RIG.position;
    SAVE.friend = true;
    gather();
    burst(p.x, p.z, 40);
    SFX.pup();
    return TALK.open(
      { ...whoIs("ivo"), x: undefined },
      ["It likes you! It wants to come along.", { ask: "What will you call it?", a: ["Yuzu", "Mochi", "Pipoca"] }],
      pick => {
        SAVE.name = ["Yuzu", "Mochi", "Pipoca"][pick];
        check("friend");
      },
    );
  }
  if (action && action.label === "Pet the capybara" && !isDone("friend")) petT = 1.2;
}
const load = { left: 0, cup: 1, was: false, v: 0 };
function take(id) {
  const I = ITEMS[id];
  SFX.pop();
  TALK.open(whoIs(I.who), [I.got], () => {
    carry = id;
    SAVE.track = id;
    remember("a:" + id);
    load.left = I.warm || 0;
    load.cup = 1;
    load.was = flying;
    trip.t = 0;
    store.save();
    hud();
  });
}
function give(id) {
  const I = ITEMS[id],
    [x, z] = I.to;
  carry = null;
  SAVE[id] = 1;
  hud();
  TALK.open({ name: I.by.name, face: faceOf(I.by), pitch: 1, x, z }, [I.thanks], () => check(id));
}
function carrying(dt) {
  if (!carry || TALK.on || busy) return;
  const I = ITEMS[carry],
    was = load.left;
  if (I.warm) {
    load.left -= dt;
    if (load.left < 10 && Math.ceil(load.left) !== Math.ceil(was)) SFX.tick();
  }
  if (I.spill) {
    if (flying && !load.was) {
      load.cup -= 0.34;
      SFX.splash();
    }
    if (MV.dashT > 0) load.cup -= dt * 2;
    if (load.v > 4.5 && speed < 1.2) load.cup -= 0.2;
    if (riding || DRIVE.now) load.cup -= dt * 0.04;
    load.was = flying;
    load.v = speed;
  }
  if ((load.left <= 0 && I.warm) || load.cup <= 0) {
    carry = null;
    SFX.lose();
    BUZZ(40);
    say2(I.lost);
    trip.t = 0;
  }
  hud();
}
const loadText = () =>
  ITEMS[carry].warm ? `warm for ${Math.ceil(load.left)} s` : `cup ${Math.max(0, Math.round(load.cup * 100))}% full`;

// ---------- the opening, and coming back ----------
function startAt() {
  const P = PLACES.find(p => "#" + p.id === location.hash),
    at = SAVE.at;
  if (at.length === 3 && at.every(Number.isFinite) && landDist(at[0], at[1]) > 1) {
    const Q = PLACES.reduce((a, b) => (rectDist(at[0], at[1], b) < rectDist(at[0], at[1], a) ? b : a));
    if (!P || P === Q) return { ...Q, at };
  }
  return P || PLACES[0];
}
function opening() {
  const n = SAVE.done.length;
  if (n)
    return void setTimeout(() => {
      if (!TALK.on)
        say2(
          n === GOALS.length ? "Welcome back. Every light is home." : `Welcome back! ${n} of ${GOALS.length} lights are home.`,
        );
    }, 700);
  setTimeout(
    () =>
      TALK.open(
        whoIs(FESTA_HOST),
        [
          "Emma! The wind blew away every light of tonight's festa!",
          "They fell all over the island, like stars. Help me bring them home?",
          "One is stuck above the trampoline. Bounce, then jump again!",
        ],
        () => {
          remember("a:first");
          if (!SAVE.met.includes(FESTA_HOST)) SAVE.met.push(FESTA_HOST);
          store.save();
          if (rectDist(RIG.position.x, RIG.position.z, PLACES[0]) < 0) {
            rotY = heading = Math.PI;
            view.az = 0;
            view.el = 0.24;
          }
          hud();
        },
      ),
    700,
  );
}

// ---------- Nico's stall ----------
const HATS = {
  yuzu: ["Yuzu", 0],
  flower: ["Flower crown", 20],
  cap: ["Blue cap", 25],
  straw: ["Straw hat", 35],
  phones: ["Headphones", 45],
  crown: ["Crown", null, "In a chest somewhere"],
};
const COATS = {
  brown: ["Brown", 0],
  cream: ["Cream", 30, "", "#e2c79a", "#a98a60"],
  cocoa: ["Cocoa", 30, "", "#5e4030", "#38251b"],
  gold: ["Golden", 120, "", "#f0b01c", "#c98512"],
};
const TRAILS = {
  none: ["None", 0],
  yuzu: ["Yuzu", 25, "", "#ffb52e"],
  sky: ["Sky", 25, "", "#5fc8ff"],
  petals: ["Petals", 25, "", "#ff9ac0"],
  rainbow: ["Rainbow", 60],
};
const WARES = [
  {
    title: () => `A hat for ${palName()}`,
    list: HATS,
    key: k => k,
    now: () => SAVE.hat,
    set: k => {
      SAVE.hat = k;
      wearHat();
    },
    pal: true,
  },
  {
    title: () => `A coat for ${palName()}`,
    list: COATS,
    key: k => "c:" + k,
    now: () => SAVE.coat,
    set: k => {
      SAVE.coat = k;
      dressPal();
    },
    pal: true,
  },
  {
    title: () => "A trail for Emma, when running",
    list: TRAILS,
    key: k => "t:" + k,
    now: () => SAVE.trail,
    set: k => {
      SAVE.trail = k;
    },
  },
];
const owns = (W, k) => W.list[k][1] === 0 || SAVE.own.includes(W.key(k)),
  dressPal = () => {
    const g = pal.mesh.geometry,
      [, , , a, b] = COATS[SAVE.coat] || COATS.brown;
    pal.mesh.geometry = geoOf(q => drawCapy(q, false, false, a, b));
    g.dispose();
  };
function openShop() {
  if (!ready || busy) return;
  const D = $("shop"),
    box = $("shopList");
  $("shopPurse").textContent = SAVE.purse;
  box.replaceChildren();
  for (const W of WARES) {
    if (W.pal && !SAVE.friend) continue;
    const h = document.createElement("h3"),
      l = document.createElement("div");
    h.textContent = W.title();
    l.className = "wares";
    for (const k in W.list) {
      const [name, price, note] = W.list[k],
        own = owns(W, k),
        on = W.now() === k,
        b = document.createElement("button"),
        s = document.createElement("span");
      b.className = "key";
      b.textContent = name;
      s.textContent = on ? "On" : own ? "Yours" : price === null ? note : price;
      s.className = own ? "" : price === null ? "hint" : "cost";
      b.append(s);
      b.setAttribute("aria-pressed", on);
      b.disabled = !own && (price === null || price > SAVE.purse);
      b.onclick = () => {
        if (!own) {
          SAVE.purse -= price;
          SAVE.own.push(W.key(k));
          SFX.buy();
        } else SFX.beep(520);
        W.set(k);
        store.save();
        hud();
        openShop();
      };
      l.append(b);
    }
    box.append(h, l);
  }
  $("shopSay").textContent = SAVE.friend
    ? "Coins for nice things. That is the whole business."
    : "Come back with a capybara and I have hats!";
  if (!D.open) {
    held.clear();
    D.showModal();
  }
}

// ---------- Theo's melody: listen, then play it back on the same four arrows as the dance ----------
const melody = {
  on: false,
  start(S) {
    Object.assign(melody, { on: true, S, seq: [], k: 0, say: 0, wait: 0.7, lives: 3, listen: true });
    S.miss = 0;
    $("dance").classList.add("echo");
    $("dance").hidden = false;
    document.body.classList.add("dancing");
    melody.more();
  },
  more() {
    const s = melody.seq,
      n = Math.max(3, s.length + 1);
    while (s.length < n) {
      const l = Math.floor(Math.random() * 4);
      if (l !== s[s.length - 1] || Math.random() < 0.25) s.push(l);
    }
    $("combo").textContent = "Listen";
  },
  light(l, ok = true) {
    const b = $("lane" + l);
    b.classList.remove("hit", "bad");
    void b.offsetWidth;
    b.classList.add(ok ? "hit" : "bad");
    if (ok) {
      tone([392, 494, 587, 784][l], 0.32, { v: 0.13, wet: 0.3 });
      tone([196, 247, 294, 392][l], 0.3, { v: 0.06, type: "sine" });
    } else SFX.no();
  },
  step(dt) {
    if (!melody.on || race.t < 0 || !melody.listen || (melody.wait -= dt) > 0) return;
    const s = melody.seq;
    if (melody.say < s.length) {
      melody.light(s[melody.say++]);
      melody.wait = 0.56 - s.length * 0.02;
    } else {
      melody.listen = false;
      melody.k = 0;
      $("combo").textContent = "Your turn";
    }
  },
  again(s) {
    Object.assign(melody, { listen: true, say: 0, k: 0, wait: 1.1 });
    if (s) $("combo").textContent = s;
  },
  press(l) {
    const m = melody,
      S = m.S;
    if (m.listen || S.over) return;
    const ok = l === m.seq[m.k];
    m.light(l, ok);
    if (ok) {
      if (++m.k < m.seq.length) return;
      S.n++;
      if (S.n === 5) S.over = true;
      else {
        m.more();
        m.again("Yes! Now one more note");
      }
      return;
    }
    S.miss++;
    BUZZ(30);
    if (S.miss === m.lives) S.over = true;
    else m.again(`Not quite. Listen again, ${m.lives - S.miss === 1 ? "last try" : "2 tries left"}`);
  },
  stop() {
    melody.on = false;
    $("dance").hidden = true;
    $("dance").classList.remove("echo");
    document.body.classList.remove("dancing");
  },
};

// ---------- Hana's karaoke: hold to sing higher, let go to sing lower ----------
const song = {
  on: false,
  hold: false,
  y: 0.4,
  notes: [],
  long: 22,
  start() {
    const r = mulberry32(Math.floor(Math.random() * 1e6));
    let t = 1.6,
      y = 0.45;
    song.notes = [];
    while (t < song.long - 1) {
      const d = 0.7 + r() * 0.9;
      y = clamp(y + (r() - 0.5) * 0.75, 0.1, 0.9);
      song.notes.push({ a: t, b: t + d, y });
      t += d + 0.22 + r() * 0.25;
    }
    Object.assign(song, {
      on: true,
      hold: false,
      y: 0.4,
      in: 0,
      beat: 0,
      hum: 0,
      all: song.notes.reduce((s, n) => s + n.b - n.a, 0),
    });
    $("song").hidden = false;
    document.body.classList.add("dancing");
    act(song.act);
  },
  act: { label: "Stop", yaw: 0.1, props: ["mic", "notes"], pose: (P, t, a) => addSing(P, t, a) },
  step(S, dt) {
    const t = race.t,
      hz = y => 262 * 2 ** (Math.round(y * 14) / 12);
    song.v = lerp(song.v || 0, song.hold ? 1.05 : -0.95, ease(6, dt));
    song.y = clamp(song.y + song.v * dt, 0, 1);
    if (song.y === 0 || song.y === 1) song.v = 0;
    const n = song.notes.find(n => t >= n.a && t <= n.b),
      ok = n && Math.abs(n.y - song.y) < 0.15;
    if (ok) song.in += dt;
    S.n = Math.round((song.in / song.all) * 100);
    if (n && (song.hum -= dt) < 0) {
      song.hum = 0.13;
      tone(hz(ok ? n.y : song.y), 0.17, { v: ok ? 0.1 : 0.035, type: ok ? "triangle" : "sine", wet: 0.4 });
    }
    if ((song.beat -= dt) < 0) {
      song.beat += 0.5;
      tone(110, 0.12, { to: 50, v: 0.16, type: "sine" });
      hiss(0.04, 0.05, 7000, 0.25);
    }
    const c = $("songPic"),
      g = c.getContext("2d"),
      W = (c.width = c.clientWidth * 2),
      H = (c.height = c.clientHeight * 2),
      Y = y => H - 24 - y * (H - 48),
      X = s => W * 0.24 + ((s - t) * W) / 4.4;
    g.fillStyle = "rgba(255,255,255,.14)";
    g.fillRect(W * 0.24 - 2, 0, 4, H);
    for (const q of song.notes)
      if (X(q.b) > -20 && X(q.a) < W + 20) {
        g.fillStyle = q === n && ok ? "#ffc93c" : q.b < t ? "rgba(255,255,255,.25)" : "#ff8fc0";
        g.beginPath();
        g.roundRect(X(q.a), Y(q.y) - 13, X(q.b) - X(q.a), 26, 13);
        g.fill();
      }
    g.fillStyle = "#fffdf4";
    g.beginPath();
    g.arc(W * 0.24, Y(song.y), ok ? 19 : 14, 0, TAU);
    g.fill();
    if (t >= song.long) return S.n;
  },
  stop() {
    song.on = song.hold = false;
    $("song").hidden = true;
    document.body.classList.remove("dancing");
    act(null);
  },
};

// ---------- the festa: everybody dances, the sky lights up, and the sun rises ----------
const HOORAY = {
  label: "Dance",
  yaw: 0,
  pose: (P, t, a) => {
    const k = Math.floor(t / 2.4) % 3;
    P.y -= (1 - Math.abs(Math.sin(t * 6.4))) * 0.045 * a; // down into the knees on the beat
    P.hipRoll += 0.1 * Math.sin(t * 6.4) * a;
    if (k === 0) addJoy(P, t, a);
    else addWave(P, t, a, k === 1 ? "L" : "R");
  },
};
async function startFesta() {
  if (fete.on) return;
  Object.assign(fete, { on: true, t: 0, step: "speech", all: SAVE.done.length === GOALS.length });
  document.body.classList.add("fete");
  await travel({ ...PLACES[0], at: [-113, 27.4, Math.PI] });
  fold(true);
  SND.party = true;
  FESTA.party(true);
  for (const id in FRIENDS) placeFriend(id);
  TALK.open(
    { ...whoIs(FESTA_HOST), x: undefined },
    [
      "Friends! Look up. Emma brought our lights home!",
      fete.all ? "All twenty-four of them. Music, please, and don't stop till sunrise!" : "Music, please. And nobody goes home before sunrise!",
    ],
    () => {
      fete.step = "dance";
      fete.t = 0;
      act(HOORAY);
      burst(RIG.position.x, RIG.position.z, 200);
    },
  );
}
function feting(dt) {
  if (!fete.on || busy) return;
  fete.t += dt;
  view.touched = performance.now();
  if (fete.step !== "speech" && action !== HOORAY) act(HOORAY);
  if (!calm) view.az = Math.sin(fete.t * 0.22) * 0.7;
  view.el = 0.2;
  if ((fete.boom -= dt) < 0 && fete.step !== "speech") {
    fete.boom = calm ? 1.6 : 0.55;
    const a = Math.random() * TAU,
      C = ["#ffc93c", "#ff6fb5", "#4fb3ff", "#5dcf7a", "#fffdf4"];
    FX.firework(-113 + Math.sin(a) * 14, 15 + Math.random() * 7, 8 + Math.cos(a) * 9, C[Math.floor(Math.random() * 5)]);
  }
  if (fete.step !== "dance" || fete.t < 13) return;
  fete.step = "turn";
  $("fade").classList.add("on");
  setTimeout(
    () => {
      fete.step = "sunrise";
      FESTA.party(false);
      FESTA.night = 0;
      $("fade").classList.remove("on");
      SAVE.festa = fete.all ? 2 : 1;
      store.save();
      setTimeout(theEnd, 3200);
    },
    calm ? 0 : 500,
  );
}
function theEnd() {
  const n = SAVE.done.length,
    left = GOALS.length - n;
  $("endTitle").textContent = fete.all ? "Every light is home" : "The lights are home";
  $("endText").textContent = "Thank you for this one. I'm Emma, friends call me Leli, and I love a good sunrise.";
  $("endMore").textContent =
    `${n} lights with the help of ${SAVE.met.length} friends${SAVE.fruit.length ? ` and ${SAVE.fruit.length} yuzu` : ""}.` +
    (left
      ? ` ${left} ${left === 1 ? "light is" : "lights are"} still out there, whenever you like.`
      : " There is nothing left to find, only medals to turn gold.");
  $("end").showModal();
}
function endFesta() {
  fete.on = false;
  fete.step = "";
  document.body.classList.remove("fete");
  SND.party = false;
  FESTA.party(false);
  act(null);
  hud();
}
async function share(text) {
  const d = { title: "Emma's world", text, url: "https://jecrs687.github.io/" };
  try {
    if (navigator.share) await navigator.share(d);
    else {
      await navigator.clipboard.writeText(`${text} ${d.url}`);
      tell("Copied");
    }
  } catch (e) {
    /* closed without sharing */
  }
}

const FESTACSS = `
#talkPad { position: fixed; inset: 0; z-index: 4; touch-action: none; }
#talkBox {
  position: fixed; z-index: 5; left: 50%; bottom: calc(var(--b) + 6px); transform: translateX(-50%);
  width: min(560px, calc(100vw - 32px)); min-height: 104px; display: grid; grid-template-columns: 76px 1fr;
  align-items: center; gap: 2px 14px; padding: 12px 18px 12px 12px; border-radius: 20px; background: var(--paper);
  pointer-events: none;
}
#talkFace { width: 76px; height: 76px; border-radius: 16px; background: #bfe4ef; overflow: hidden; }
#talkFace svg { display: block; width: 100%; height: 100%; }
#talkName { font: 400 17px/1.2 var(--display); color: var(--ipe); }
#talkText { margin: 2px 0 0; min-height: 2.7em; font-size: 17px; line-height: 1.35; font-weight: 700; }
#talkBox:not(.asks)::after {
  content: ""; position: absolute; right: 16px; bottom: 12px; width: 9px; height: 9px; border: solid var(--ipe);
  border-width: 0 3px 3px 0; transform: rotate(45deg); animation: nod .7s infinite alternate;
}
@keyframes nod { to { translate: 0 4px; } }
#talkAsk { display: flex; flex-wrap: wrap; gap: 8px; pointer-events: auto; }
.asks #talkText { min-height: 0; margin-bottom: 8px; }
#talkAsk .key { background: #e6f1ea; }
#talkAsk .key:first-child { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
.talking .pad, .talking #stick, .talking .quest, .talking .top, .talking .place, .talking #say, .talking #say2,
.talking #tricks, .fete .pad, .fete #stick, .fete #zone, .fete .quest, .fete .top, .fete .place, .fete #say, .fete #say2,
.fete #prize {
  visibility: hidden !important;
}
#shop, #end {
  width: min(620px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 18px; border: 0; border-radius: 20px;
  background: var(--paper); color: inherit; overflow: auto; overscroll-behavior: contain;
}
#shop::backdrop, #end::backdrop { background: rgba(10, 30, 38, .45); }
#end::backdrop { background: rgba(10, 30, 38, .12); }
#shop h2, #end h2 { margin: 0; font: 400 26px/1.15 var(--display); }
#shop h3 { margin: 16px 0 8px; font: 700 16px/1.25 var(--body); }
#shop p, #end p { margin: 0; max-width: 60ch; }
#shop .key { background: #e6f1ea; }
#shopPurse::before, .wares .cost::before {
  content: ""; display: inline-block; width: 13px; height: 13px; margin-right: 5px; border-radius: 50%;
  background: radial-gradient(#8a5a10 24%, #f2a71b 27%); vertical-align: -1px;
}
#shopPurse { margin-left: auto; margin-right: 14px; font-size: 18px; font-variant-numeric: tabular-nums; }
.wares { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; }
.wares .key { padding: 8px 6px; min-height: 58px; }
.wares span { font-size: 14px; font-weight: 500; }
#shop .key[aria-pressed="true"] { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
.wares .key:disabled { opacity: .55; cursor: default; }
.wares .hint { font-size: 12.5px; }
#end { margin-bottom: calc(var(--b) + 6px); display: none; gap: 10px; }
#end[open] { display: grid; }
#endText { font-size: 18px; font-weight: 700; }
#end .key { background: #e6f1ea; }
#endPlay { background: var(--yuzu) !important; box-shadow: 0 4px 0 var(--yuzu-edge); }
#lanes { background: repeating-linear-gradient(90deg, #171040 0 25%, #221850 25% 50%); }
#dance.echo { grid-template-rows: auto auto auto; top: auto; }
#dance.echo #lanes { display: none; }
#song { position: fixed; inset: 0; z-index: 2; touch-action: none; }
#songPic {
  position: absolute; left: 50%; bottom: calc(var(--b) + 4px); transform: translateX(-50%);
  width: min(640px, calc(100vw - 32px)); height: min(150px, 30vh); border-radius: 18px; background: #1a1040;
}
@media (max-height: 500px) {
  #talkBox { min-height: 92px; }
  #end { width: min(400px, 42vw); margin: auto var(--r) var(--b) auto; padding: 14px 16px; gap: 8px; }
  #end .key { font-size: 14px; padding: 6px 12px; }
  #endText { font-size: 16px; }
}
`;
ON.setup.push(() => {
  const make = html => {
      const e = document.createElement("div");
      e.innerHTML = html;
      $("fade").before(...e.childNodes);
    },
    css = document.createElement("style");
  css.textContent = FESTACSS;
  document.head.append(css);
  make(
    '<div id="talkPad" hidden></div><div id="talkBox" role="dialog" aria-labelledby="talkName" hidden>' +
    '<i id="talkFace"></i><div><b id="talkName"></b><p id="talkText"></p><div id="talkAsk"></div></div></div>' +
    '<div id="song" hidden><canvas id="songPic" aria-label="Hold to sing higher, let go to sing lower">' +
    '</canvas></div><dialog id="shop" aria-labelledby="shopTitle"><div class="maphead">' +
    '<h2 id="shopTitle">Nico\'s stall</h2><b id="shopPurse"></b>' +
    '<button class="key" id="shopClose">Close</button></div><p id="shopSay"></p><div id="shopList"></div>' +
    '</dialog><dialog id="end" aria-labelledby="endTitle"><h2 id="endTitle"></h2><p id="endText"></p>' +
    '<p id="endMore"></p><div class="links"><button class="key" id="endPlay">Keep playing</button>' +
    '<a class="key" href="/app.html">Open the website</a><a class="key" href="/film.html">Watch the film</a>' +
    '<button class="key" id="endShare">Share</button></div></dialog>',
  );
  $("talkPad").onpointerdown = e => {
    e.preventDefault();
    TALK.next();
  };
  $("shopClose").onclick = () => $("shop").close();
  $("shop").onclick = e => {
    if (e.target === $("shop")) $("shop").close();
  };
  $("endPlay").onclick = () => $("end").close();
  $("end").onclose = endFesta;
  $("endShare").onclick = () =>
    share(`I brought ${SAVE.done.length} of ${GOALS.length} lights home for the festa in Emma's world.`);
  $("song").onpointerdown = e => {
    e.preventDefault();
    song.hold = true;
  };
  for (const k of ["pointerup", "pointercancel"])
    addEventListener(k, () => {
      song.hold = false;
    });
  addEventListener(
    "keydown",
    e => {
      if (song.on && ["Space", "ArrowUp", "KeyW"].includes(e.code)) {
        song.hold = true;
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (!TALK.on) return;
      const n = "Digit" + (talk.lines[talk.i].a || []).length;
      e.stopImmediatePropagation();
      if (/^Digit[1-9]$/.test(e.code) && e.code <= n) TALK.next(+e.code[5] - 1);
      else if (e.code === "Escape") {
        const q = talk.lines[talk.lines.length - 1];
        talk.pick = q.a ? q.a.length - 1 : 0;
        TALK.close();
      } else if (["KeyE", "Space", "Enter"].includes(e.code) && !e.repeat) {
        if (e.target.closest && e.target.closest("#talkAsk")) return;
        e.preventDefault();
        TALK.next(e.code !== "Space" && talk.lines[talk.i].ask ? 0 : undefined);
      }
    },
    true,
  );
  addEventListener(
    "keyup",
    e => {
      if (["Space", "ArrowUp", "KeyW"].includes(e.code)) song.hold = false;
    },
    true,
  );
  ACTS.push(HOORAY, song.act);
  if (SAVE.coat !== "brown") dressPal();
  if (!owns(WARES[0], SAVE.hat)) {
    SAVE.hat = "yuzu";
    wearHat();
  }
});
ON.step.push(feting);
