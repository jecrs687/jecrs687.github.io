// Games that several players play at the same time. The server (multiplayer/src/rounds.rs) invites, starts and ends them;
// this file brings everybody to the start, counts down, and shows the invitations and the results. What happens in between
// is in game/races.js, game/hide.js and game/disco.js, which register their courses with rounds.add().
"use strict";
const rounds = (() => {
  const INVITING = 0,
    RUNNING = 1,
    OVER = 2,
    RACE = 1,
    HIDE = 2,
    DANCE = 3;
  const { make, face } = together;
  const GAMES = { [RACE]: [], [HIDE]: [], [DANCE]: [] }; // the server knows the games and courses only by these numbers
  const left = new Set(), // rounds I have left, or don’t want to come to
    now = () => performance.now(),
    nth = n => n + (n > 3 && n < 21 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  let list = [],
    mine = null, // the round I am in
    set = false, // I stand at the start
    going = false, // on the way there
    counted = 9,
    result = null, // of the last round, while its card is open
    calls = null; // somebody far away calls

  // ---------- what the server says ----------
  function hear(raw) {
    const t = now(),
      old = new Map(list.map(r => [r.id, r]));
    list = [];
    for (const e of raw) {
      if (!Array.isArray(e) || !e.slice(0, 6).every(Number.isFinite) || !Array.isArray(e[6])) continue;
      const [id, game, course, phase, since, seeker, people] = e,
        def = GAMES[game]?.[course];
      if (!def) continue;
      const r = old.get(id) || { id, game, course, def, start: Infinity },
        guess = t - since;
      // The quickest message tells best when it starts. The one who invited may also have moved the start forward
      if (phase !== OVER) r.start = phase === INVITING && Math.abs(guess - r.start) > 1500 ? guess : Math.min(guess, r.start);
      Object.assign(r, { phase, seeker, people: people.map(([id, mark, time, done]) => ({ id, mark, time, done: !!done })) });
      list.push(r);
    }
    const inIt = r => r.people.some(p => p.id === together.id);
    if (mine) {
      const same = list.find(r => r.id === mine.id);
      if (same?.phase === OVER) finish(same);
      else if (!same || !inIt(same)) stop();
      else mine.def.news?.(mine);
    }
    if (!mine) {
      const next = list.find(r => r.phase !== OVER && inIt(r) && !left.has(r.id));
      if (next) enter(next);
    }
    card();
  }

  // ---------- coming and going ----------
  function play(def) {
    if (!together.games || mine || busy) return;
    together.close();
    calls = result = null;
    for (const r of list) if (r.def === def) left.delete(r.id);
    together.say({ play: [def.game, def.course] });
  }
  async function enter(r) {
    mine = r;
    set = false;
    counted = 9;
    calls = result = null;
    together.close();
    if ($("map").open) $("map").close();
    if ($("goals").open) $("goals").close();
    stopRace();
    if (fete.on || melody.on || dance.on) return quit(); // nobody is torn out of the festa
    if (TALK.on) TALK.end?.();
    going = true;
    try {
      while (busy) await new Promise(done => setTimeout(done, 100));
      await malta.load();
      if (mine !== r) return;
      const slot = r.people.findIndex(p => p.id === together.id),
        [x, z, a] = r.def.grid(slot);
      if (DRIVE.now) DRIVE.leave();
      if (riding) toggleRide();
      await travel({ id: r.def.stop, name: r.def.place, line: r.def.text, at: [x, z, a], el: 0.2, fact: { title: r.def.name, chips: [r.def.place] } });
      if (mine !== r) return;
      clearTimeout(arrive.t);
      fold(true);
      race.on = true;
      race.t = -1;
      r.slot = slot;
      r.def.begin(r, slot);
      set = true;
      document.body.classList.add("rounding");
      together.tellPlace(true);
    } catch (e) {
      console.warn("A game together", e);
      if (mine === r) quit();
      tell("That place could not be loaded");
    } finally {
      going = false;
      card();
    }
  }
  function stop() {
    const r = mine;
    if (!r) return;
    mine = null;
    if (set) r.def.end(r);
    set = false;
    race.on = false;
    race.t = 0;
    $("strip").hidden = true;
    $("strip").classList.remove("hurry");
    $("stripAgain").hidden = false;
    text("stripAgain", "Retry");
    $("stripAgain").removeAttribute("aria-label");
    document.body.classList.remove("rounding", "trial");
    hud();
    card();
  }
  function quit() {
    if (!mine) return;
    left.add(mine.id);
    together.say({ quit: true });
    stop();
  }
  function finish(r) {
    const was = set;
    result = { r, rows: r.def.results(r), title: r.def.title(r), until: now() + 20000 };
    stop();
    if (was) (r.people.some(p => p.id !== together.id) || r.game !== HIDE ? SFX.win(result.title.good ? 3 : 1) : SFX.done());
  }
  // travelling somewhere else means leaving
  ON.put.push(() => {
    if (!mine || !set) return;
    mine.away = true;
    quit();
  });

  // ---------- every frame ----------
  const text = (id, s) => {
    if ($(id).textContent !== s) $(id).textContent = s;
  };
  ON.step.push((dt, t) => {
    if (!mine || !set) return;
    const r = mine,
      s = (now() - r.start) / 1000;
    if (s < 0) {
      race.t = r.def.free ? 1 : -1; // a race holds everybody at the start
      if (!r.def.free) speed = 0;
      const n = Math.ceil(-s);
      if (n < 4 && n !== counted) {
        counted = n;
        SFX.count(n);
        tell(String(n));
        toldT = 0.8;
      }
      r.def.wait?.(r, s, dt);
      return;
    }
    if (counted !== 0) {
      counted = 0;
      if (r.def.go !== false) {
        SFX.count(0);
        tell("Go!");
        toldT = 0.9;
      }
      if (!r.def.own) {
        $("strip").hidden = false;
        document.body.classList.add("trial");
      }
      text("stripName", r.def.name);
      text("stripAgain", VW < 700 ? "Back" : "Back to gate");
      $("stripAgain").setAttribute("aria-label", "Back to the last gate");
      $("stripAgain").hidden = !r.def.again;
      card();
    }
    r.def.step(r, s, dt, t);
  });

  // ---------- the card: an invitation, the wait before the start, the results ----------
  const box = make("section", { id: "round", hidden: true });
  box.setAttribute("aria-label", "Playing together");
  $("fade").before(box);
  const names = people => people.map(p => together.who(p.id)?.name).filter(Boolean),
    key = (textContent, onclick, cls = "") => make("button", { type: "button", className: "key " + cls, textContent, onclick }),
    people = (n, least) => (n === 1 ? (least > 1 ? "Waiting for somebody to join" : "Only you so far") : `${n} players`);
  let drawn = "";
  function draw(what, build) {
    if (drawn === what) return;
    drawn = what;
    const focus = box.contains(document.activeElement);
    box.replaceChildren(...build());
    box.hidden = !box.children.length;
    if (focus) box.querySelector("button")?.focus({ focusVisible: false });
  }
  function card() {
    const t = now();
    if (result && t > result.until) result = null;
    if (calls && (t > calls.until || !together.others.has(calls.o.id))) calls = null;
    const blocked = !ready || $("who").open || quest.on || fete.on || TALK.on;
    const seconds = r => Math.max(0, Math.ceil((r.start - t) / 1000));
    if (mine) {
      const r = mine,
        first = r.people[0]?.id === together.id;
      if (t > r.start - (set ? 3400 : 0)) return draw("", () => []); // the countdown is written large
      draw(`wait ${r.id} ${r.people.length} ${first} ${going}`, () => [
        make("p", { role: "status" }, make("b", { textContent: `${r.def.name}, ${r.def.place}` }), make("span", { textContent: going ? "On the way to the start" : r.def.how }), make("small", { textContent: people(r.people.length, r.def.least) })),
        make("b", { className: "clock", ariaHidden: "true" }),
        ...(first && !going && r.people.length >= (r.def.least || 1) ? [key("Start now", () => together.say({ go: true }), "main")] : []),
        key("Leave", quit),
      ]);
      box.querySelector(".clock").textContent = seconds(r);
      return;
    }
    if (blocked) return draw("", () => []);
    if (result) {
      const { r, rows, title } = result;
      return draw(`result ${r.id}`, () => [
        make("h2", { textContent: title.text }),
        make("ol", {}, ...rows.map(([id, name, value]) => make("li", { className: id === together.id ? "me" : "" }, face(together.who(id)?.figure || { skin: "#f0c8a0", shirt: "#2a5fb8", pants: "#23232b", hair: "#1d1614", style: [0, 0, 1] }), make("b", { textContent: name }), make("span", { textContent: value })))),
        make("div", {}, key("Again", () => play(r.def), "main"), key("Close", () => ((result = null), card()))),
      ]);
    }
    const r = list.find(r => r.phase === INVITING && !left.has(r.id) && r.start - t > 2500 && r.people.length);
    if (r) {
      draw(`invite ${r.id} ${names(r.people)}`, () => [
        make("p", { role: "status" }, make("b", { textContent: `${names(r.people)[0] || "Somebody"} starts: ${r.def.name}` }), make("span", { textContent: r.def.place + (r.people.length > 1 ? ` · ${r.people.length} players` : "") })),
        make("b", { className: "clock", ariaHidden: "true" }),
        key("Join", () => play(r.def), "main"),
        key("Not now", () => (left.add(r.id), card())),
      ]);
      box.querySelector(".clock").textContent = seconds(r);
      return;
    }
    if (calls) {
      const { o, what } = calls;
      return draw(`calls ${o.id} ${what}`, () => [
        make("p", { role: "status" }, make("b", { textContent: `${o.name}: ${what}` }), make("span", { textContent: journeys.near(o.at.x, o.at.z) })),
        what === "Follow me" ? key("Go there", () => ((calls = null), card(), together.visit(o)), "main") : key("Races", () => ((calls = null), card(), together.show("games")), "main"),
        key("Not now", () => ((calls = null), card())),
      ]);
    }
    draw("", () => []);
  }
  setInterval(() => {
    if (!document.hidden) card();
  }, 250);

  // ---------- the list of games in the players’ screen ----------
  function menu() {
    const t = now(),
      entry = def => {
        const r = list.find(r => r.def === def && r.phase !== OVER),
          joined = r && r === mine,
          open = !r || (r.phase === INVITING && r.start - t > 2500),
          b = key(joined ? "Leave" : r && open ? "Join" : open ? "Play" : "Running", () => (joined ? (together.close(), quit()) : play(def)), joined ? "" : "main");
        b.disabled = !joined && (!open || !together.games || !!mine);
        b.setAttribute("aria-label", `${b.textContent}: ${def.name}, ${def.place}`);
        const n = r ? r.people.length : 0;
        return make("li", {}, make("i", { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${def.icon}"/></svg>` }), make("div", {}, make("b", { textContent: def.name }), make("small", { textContent: def.place + (n ? ` · ${n} playing` : "") })), b);
      };
    return [
      make("p", { textContent: "Everybody who is online gets an invitation and has 30 seconds to join." }),
      ...[["Races", RACE], ["Hide and seek", HIDE], ["Dance", DANCE]].map(([title, game]) => make("section", {}, make("h3", { textContent: title }), make("ul", {}, ...GAMES[game].map(entry)))),
    ];
  }
  ON.setup.push(() => {
    const leave = $("stripLeave").onclick,
      again = $("stripAgain").onclick;
    $("stripLeave").onclick = () => (mine ? quit() : leave());
    $("stripAgain").onclick = () => (mine ? mine.def.again?.() : again());
  });
  addEventListener(
    "keydown",
    e => {
      if (!["Escape", "KeyZ"].includes(e.code) || e.repeat || e.ctrlKey || e.metaKey || !mine || dance.on || open()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.code === "Escape") quit();
      else if (set) mine.def.again?.();
    },
    true,
  );
  return {
    RACE,
    HIDE,
    DANCE,
    nth,
    text,
    hear,
    menu,
    quit,
    // { game, name, place, stop, text, how, doing, icon, grid(slot), begin(r, slot), step(r, s, dt, t), end(r), results(r), title(r) }
    add(def) {
      def.course = GAMES[def.game].push(def) - 1;
      return def;
    },
    call(o, what) {
      if (left.has("call" + o.id)) return;
      calls = { o, what, until: now() + 9000 };
      left.add("call" + o.id); // not again and again
      setTimeout(() => left.delete("call" + o.id), 30000);
      card();
    },
    // How somebody is doing in my round
    of: (r, id) => r.people.find(p => p.id === id),
    get mine() {
      return mine;
    },
    get list() {
      return list;
    },
    playing: id => list.find(r => r.phase !== OVER && r.people.some(p => p.id === id)),
    // Nobody is told where those who hide are
    secret: id => list.some(r => r.game === HIDE && r.phase === RUNNING && r.seeker !== id && r.people.some(p => p.id === id && !p.done)),
    get grounded() {
      return !!mine;
    },
  };
})();
