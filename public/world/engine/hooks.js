// The meeting point of the world's scripts: hooks, on-screen buttons and small shared interfaces. Loaded before the places.
// Every name here works from the start, even when the script that fills it in is missing.
"use strict";
// setup() once, before(dt, t) each frame ahead of Emma's move, step(dt, t) after it, draw(dt, t) right before drawing, put(place) after travelling
const ON = { setup: [], before: [], step: [], draw: [], put: [], show: [] }; // show: things of game/quests.js drawn many times (rings, beams)
const MOOD = { night: 0 }; // 0 to 1: a dance in Paceville turns the day into the evening (game/disco.js)
// What the player asks for: x right, y towards the camera, from -1 to 1
const INP = { x: 0, y: 0, push: 0, go: false, run: false };

// Buttons. { id, text (or a function), key: "KeyQ", when: () => bool, down(), up() }, and if you like alt (a second key),
// icon (an svg path in a 24 box), skill (a name in SKILL), rank (default 5; the lowest win when more than five want to show).
// Shown on the pad on phones and bound to the key everywhere. emma/controls.js fills in build().
const PAD = {
  all: [],
  add(b) {
    PAD.all.push(b);
    return b;
  },
  key(e) {
    const b = PAD.all.find(
      b => (b.key === e.code || b.alt === e.code) && (b.skill === undefined || SKILL[b.skill]) && (!b.when || b.when()),
    );
    if (!b) return false;
    if (!e.repeat) {
      b.on = true;
      b.down && b.down();
    }
    return true;
  },
  up(code) {
    for (const b of PAD.all)
      if ((b.key === code || b.alt === code) && b.on) {
        b.on = false;
        b.up && b.up();
      }
  },
  build() {},
};

const FLYAT = 8; // stars it takes to fly for good
// What Emma can do; the game unlocks, emma/move.js obeys
const SKILL = { run: true, dash: true, double: true, glide: true, fly: false };
const ENERGY = { now: 1, max: 1 }; // fuel for dashing and flying, 0 to max; emma/move.js spends and refills it
// now: { name, move(dt, INP), pose(P, t, dt), camH, camD }. Replaces walking while set
const DRIVE = {
  now: null,
  enter(v) {
    DRIVE.now = v;
  },
  leave() {
    DRIVE.now = null;
  },
};
// emma/effects.js fills these in
const FX = {
  puff() {},
  ring() {},
  trail() {},
  spark() {},
  splash() {},
  text() {},
  shake() {},
  kick() {},
  slow() {},
  firework() {},
};
// emma/toys.js fills these in
const TOYS = {
  list: [],
  add() {
    return null;
  },
  push() {},
  blast() {},
  throwOne() {},
};
const COMBO = { add() {} }; // COMBO.add("Backflip", 200): game/quests.js counts tricks into a combo
const COINS = []; // [x, y, z] of every coin in the air or on the ground; game/quests.js draws and collects
// { pts: [[x, y, z], ...], kind: "rail" | "zip" }: emma/move.js lets Emma grind or hang from them, and draws them
const RAILS = [];
const WINDS = []; // { x, z, r, top, up }: rising air for gliding; emma/move.js applies and draws it

// ---------- shared by the rebuilt game ----------
// The light festival in the village: every star lights one more part of it. island/hills.js draws it, game/quests.js counts
const FESTA = {
  lit: 0,
  all: 1,
  set(n, all) {
    FESTA.lit = n;
    FESTA.all = all;
  },
  party(on) {},
  at: [-113, 22],
};
// A talk with one person: who { name, face, x, z }, lines ["...", { ask: "...", a: ["Yes", "No"] }]. game/festa.js draws it
const TALK = { on: false, open(who, lines, done) {}, next() {}, close() {} };
// The player's settings; game/start.js shows and saves them. still: less motion; left: buttons on the left;
// quality: "auto" or "own" with q from 0 to 100; sight: how far one sees, 0 to 100, or -1 for automatic
const OPT = {
  music: 0.8,
  fx: 1,
  look: 1,
  invert: false,
  buzz: true,
  still: false,
  quality: "auto",
  q: 90,
  sight: -1,
  left: false,
  weather: "auto", // or one of WEATHER.KINDS (engine/weather.js)
};
// A short tap in the hand, where phones allow it
const BUZZ = ms => {
  if (OPT.buzz && navigator.vibrate)
    try {
      navigator.vibrate(ms);
    } catch {}
};
try {
  const o = JSON.parse(localStorage.getItem("emma-options") || "{}");
  OPT.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const k in OPT) if (typeof o[k] === typeof OPT[k]) OPT[k] = o[k];
} catch {
  /* private mode: the usual settings */
}
// Leafy tops the camera should not enter; engine/cells.js fills them, emma/camera.js asks
const CROWNS = {
  add(x, y, z, r) {},
  hit(x, y, z) {
    return 0;
  },
};
// A gamepad inside an open screen: the stick or the cross goes from button to button, A presses, B closes, left and right move a slider.
// True while it has the pad for itself, also until the button that closed the screen is let go
const PADMENU = (() => {
  const was = {};
  let had = false,
    wait = 0;
  return (g, dt) => {
    const d = document.querySelector("dialog[open]"),
      b = i => !!(g.buttons[i] && g.buttons[i].pressed),
      any = g.buttons.some(q => q.pressed);
    if (!d) {
      if (had && any) return true;
      had = false;
      return false;
    }
    const hit = i => {
        const now = b(i),
          first = had && now && !was[i];
        was[i] = now;
        return first;
      },
      A = hit(0),
      B = [1, 8, 9].map(hit).some(Boolean),
      y = b(13) || g.axes[1] > 0.5 ? 1 : b(12) || g.axes[1] < -0.5 ? -1 : 0,
      x = b(15) || g.axes[0] > 0.5 ? 1 : b(14) || g.axes[0] < -0.5 ? -1 : 0;
    had = true;
    if (B) {
      d.close();
      return true;
    }
    wait -= dt;
    const list = [...d.querySelectorAll("button, a, input")].filter(e => e.offsetParent),
      at = list.indexOf(document.activeElement),
      el = list[at];
    if (A && el) el.click();
    if (!x && !y) wait = 0;
    else if (wait <= 0) {
      wait = 0.22;
      if (x && el && el.type === "range") {
        x > 0 ? el.stepUp() : el.stepDown();
        el.dispatchEvent(new Event("input"));
      } else {
        const to = list[(at + (y || x) + list.length) % list.length];
        if (to) {
          to.focus({ focusVisible: true });
          to.scrollIntoView({ block: "nearest" });
        }
      }
    }
    return true;
  };
})();
