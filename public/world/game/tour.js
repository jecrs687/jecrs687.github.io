// The tutorial: a small card with two lessons and the places that look most like the real Malta. It never stops the game:
// people walk, talk and play while it is there, and it steps aside for invitations, rounds and conversations.
// It comes by itself once; later it is in the pause menu. What it counts is in docs/WORLD.md.
"use strict";
const tour = (() => {
  // The best scores in docs/MALTA-SCORES.md, TRITON-REVIEW.md and STREET-SCORES.md, each looked at from its arrival.
  // `id` is a stop of game/journeys.js; whoever comes within `r` metres of x, z has seen the place.
  const SPOTS = [
    { id: "triton", name: "Triton Fountain", x: 42316, z: 22686, r: 32 },
    { id: "valletta", name: "St John’s Co-Cathedral", x: 42685, z: 22475, r: 34 },
    { id: "mercury", name: "Mercury Tower", x: 40627, z: 19604, r: 22 },
    { id: "beggars", name: "Beggars Inn", x: 40795.5, z: 19647, r: 15 },
    { id: "steps", name: "Santa Rita Steps", x: 40519, z: 19485, r: 15 },
    { id: "baystreet", name: "Bay Street", x: 40503, z: 19493.6, r: 15 },
  ];
  const LESSONS = [
    {
      title: "Walk and look",
      keys: "W A S D or the arrows walk. Drag to look around.",
      touch: "Left thumb walks, right thumb looks.",
      tasks: { walk: "Walk", look: "Look around" },
    },
    {
      title: "Run, jump, fly",
      keys: "Hold Shift to run. Space jumps. F flies, and F again lands.",
      touch: "Tap Run, Jump and Fly. Tap Land to come down.",
      tasks: { run: "Run", jump: "Jump", fly: "Fly" },
    },
  ];
  const keep = (key, value) => {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch {} // private mode: it comes again next time
    return null;
  };
  const make = together.make,
    been = !!keep("emma-who"), // somebody who has played before knows how to walk
    seen = new Set((keep("emma-spots") || "").split(",").filter(id => SPOTS.some(s => s.id === id))),
    told = new Set(), // what this visit has counted already
    touch = matchMedia("(pointer: coarse)").matches,
    count = what => window.VISITS?.did(what);

  const card = make("section", { id: "tour", hidden: true });
  card.setAttribute("aria-label", "Tutorial");
  $("fade").before(card);

  let page = "", // "", "lesson", "places" (all six) or "next" (small, after a trip)
    lesson = 0,
    counted = false, // this run was shown as a tutorial, so its end counts
    note = "",
    turned = 0,
    from = null, // where the lesson began
    az = 0,
    touched = 0,
    leaps = 0; // when the lesson is over
  const done = new Set();

  // ---------- the card ----------
  const key = (text, onclick, cls = "", short = "") => {
    const b = make("button", { type: "button", className: "key " + cls, onclick }, text);
    if (short) b.append(make("kbd", { textContent: short, ariaHidden: "true" }));
    return b;
  };
  const head = (title, small, last) =>
    make("header", {}, make("h2", { textContent: title }), ...(small ? [make("small", { textContent: small })] : []), ...(last ? [last] : []));
  const cross = () => {
    const b = key("", finish, "cross");
    b.setAttribute("aria-label", "Close");
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    return b;
  };
  const upNext = () => SPOTS.find(s => !seen.has(s.id));
  const tasks = () => Object.entries(LESSONS[lesson].tasks).filter(([id]) => id !== "fly" || RIG.position.x > 700); // earned on the home island
  const score = () => (seen.size === SPOTS.length ? "All six seen" : `${seen.size} of ${SPOTS.length} seen`);
  function build() {
    if (page === "lesson") {
      const l = LESSONS[lesson],
        home = RIG.position.x <= 700 && lesson === 1;
      return [
        head(home ? "Run and jump" : l.title, `${lesson + 1} of 3`),
        make("p", { textContent: home ? (touch ? "Tap Run and Jump." : "Hold Shift to run. Space jumps.") : touch ? l.touch : l.keys }),
        make("ul", {}, ...tasks().map(([id, name]) => make("li", { className: done.has(id) ? "ok" : "", textContent: name }, ...(done.has(id) ? [make("i", { textContent: ", done" })] : [])))),
        make("div", {}, key("Skip", skip), key("Next", forward, "main", "N")),
      ];
    }
    if (page === "places")
      return [
        head("See the real Malta", "", cross()),
        make("p", { textContent: note || "These places look most like the real ones. Pick one." }),
        make("div", { className: "spots" }, ...SPOTS.map(s => {
          const b = key(s.name, () => go(s), seen.has(s.id) ? "ok" : "");
          if (seen.has(s.id)) b.append(make("i", { textContent: ", seen" }));
          return b;
        })),
      ];
    const next = upNext();
    return [
      head(score(), "", cross()),
      ...(note ? [make("p", { textContent: note })] : []),
      make("div", {}, ...(next ? [key("Next: " + next.name, () => go(next), "main", "N")] : []), key("All places", () => show("places"))),
    ];
  }
  function show(what) {
    const focus = card.contains(document.activeElement);
    page = what;
    card.className = what;
    document.body.classList.toggle("touring", !!what);
    if (what) card.replaceChildren(...build());
    makeWay();
    if (focus) first();
  }
  // Steps aside for everything that needs the screen or the player's attention
  const aside = () => dance.on || TALK.on || quest.on || fete.on || !!rounds.mine || !$("round").hidden || document.body.classList.contains("trial");
  // Only the list takes the focus: on another button the space bar would press it instead of jumping
  const first = () => page === "places" && card.querySelector(".spots button").focus();
  function makeWay() {
    const hide = !page || aside();
    if (card.hidden !== hide) card.hidden = hide;
  }

  // ---------- the way through ----------
  function teach(n) {
    lesson = n;
    leaps = 0;
    done.clear();
    from = RIG.position.clone();
    az = view.az;
    touched = view.touched;
    turned = 0;
    show("lesson");
  }
  function forward() {
    if (page === "lesson") return lesson + 1 < LESSONS.length ? teach(lesson + 1) : places();
    if (page === "next" && upNext()) go(upNext());
  }
  function places() {
    note = "";
    show("places");
  }
  function end(what) {
    if (counted) count("tutorial-" + what);
    counted = false;
  }
  function skip() {
    end("skip");
    show("");
    say2("The tutorial and the top places are under Pause.");
  }
  function finish() {
    end("done");
    show("");
  }
  async function go(s) {
    if (busy) return;
    end("done");
    if (!malta.whole()) {
      note = `Loading ${s.name}…`; // right after the start the map of this place may still be on its way
      show(page);
    }
    try {
      if (!(await journeys.go(s.id))) return;
      note = "";
      reach(s);
      show("next");
    } catch (e) {
      console.warn("Top places", e);
      note = "This place could not load. Check your connection and try again.";
      show("places");
    }
  }
  function reach(s) {
    if (!told.has(s.id)) {
      told.add(s.id);
      count("spot-" + s.id);
    }
    if (seen.has(s.id)) return;
    seen.add(s.id);
    keep("emma-spots", [...seen].join());
    if (page === "places" || page === "next") show(page);
  }

  // ---------- what the player does ----------
  function learn() {
    const p = RIG.position,
      before = done.size;
    if (view.touched !== touched) turned += Math.abs(view.az - az);
    az = view.az;
    touched = view.touched;
    if (INP.go && Math.hypot(p.x - from.x, p.z - from.z) > 2.5) done.add("walk");
    if (turned > 0.5) done.add("look");
    if (INP.go && (MV.run || shift) && speed > 2) done.add("run");
    if ((MV.want > 0 || vy > 2) && MV.mode !== "fly") done.add("jump"); // a short tap as well
    if (MV.mode === "fly") done.add("fly");
    if (done.size !== before) show("lesson");
    if (!leaps && tasks().every(([id]) => done.has(id))) leaps = performance.now() + 1100;
    if (leaps && performance.now() > leaps) forward();
  }
  let ticks = 0;
  ON.step.push(() => {
    if (!ready || busy) return;
    if (page) makeWay();
    if (page === "lesson" && !card.hidden) learn();
    if (++ticks % 30 || RIG.position.x < 8000) return;
    const { x, z } = RIG.position,
      far = s => Math.hypot(s.x - x, s.z - z) / s.r,
      s = SPOTS.reduce((a, b) => (far(b) < far(a) ? b : a));
    if (far(s) < 1) reach(s);
  });
  addEventListener("keydown", e => {
    if (e.code !== "KeyN" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !ready || card.hidden || open()) return;
    e.preventDefault();
    forward();
  });

  // ---------- by itself once, and from the pause menu ----------
  const menu = (text, onclick) =>
    key(text, e => {
      $("pause").close();
      onclick();
      if (!e.detail) first(); // opened with the keyboard
    });
  const start = () => {
    counted = true;
    count("tutorial-start");
    teach(0);
  };
  $("goalsToo").after(menu("Tutorial", start), menu("Top places", places));
  return {
    // After the player has said who they are. On the home island the festa has its own beginning.
    begin() {
      if (keep("emma-tour") || RIG.position.x < 8000) return;
      const wait = setInterval(() => {
        if (open() || document.hidden) return;
        clearInterval(wait);
        if (page) return; // opened by hand in the meantime
        keep("emma-tour", "1");
        if (!been) return start();
        counted = true;
        count("tutorial-start");
        places();
      }, 900);
    },
  };
})();
