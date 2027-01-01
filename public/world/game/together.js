// Several people in the same world. Everybody is Emma, one of his friends or an avatar of their own; a small server
// (multiplayer/) passes on who is here and where. Without it the game is the usual one for a single player, and nothing
// tells of the attempt.
"use strict";
const together = (() => {
  // play.엠마.online. A copy of the site on somebody's own machine may use a server of its own: /?play=http://127.0.0.1:8795
  const HERE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get("play"),
    SERVER = HERE || "https://play.xn--hz2b54t.online",
    PATIENCE = 2500, // ms to wait for the first answer
    OFTEN = 0.125, // seconds between two places sent
    STILL = 10000, // ms between two signs of life of somebody who stands still
    LATE = 260, // ms the others are shown behind their own clock, so the next place is always known already
    SEEN = LOW ? 70 : 150, // metres
    NAMED = 60,
    CLOSE = LOW ? 6 : 14, // so many of the nearest move in every picture, the others in every second or third one
    CROWD = 26;
  const MODE = ["ground", "slide", "air", "glide", "fly", "pound", "rail", "zip", "swim"],
    RIDE = ["", "skate", "scooter", "kart", "jet", "plane", "capybara", "bus", "ship"],
    DOING = [null, WAVE, DANCE, LAUGH, HEART, COME, CHEER];
  // The names the server knows, how they are written here and whose figure they have. Emma has his own.
  const CAST = [
    ["emma", "Emma"], ["dani", "Dani", "dani"], ["alessandro", "Alessandro", "alessandro"],
    ["erich", "Erich", "eric"], ["camilo", "Camilo", "camilo"],
    ["dion", "Dion", "dion"], ["ysr", "Ysr", "yesir"], ["olivia", "Olivia", "olivia"], ["glenn", "Glenn", "glenn"],
    ["keith", "Keith", "keith"], ["daniela", "Daniela", "daniela"],
  ].map(([id, name, friend]) => ({ id, name, friend: friend && FRIENDS[friend] }));
  const known = id => CAST.find(c => c.id === id),
    EMMAS = { id: "emma", name: "Emma", skin: "#f0c8a0", shirt: "#2a5fb8", pants: "#23232b", hair: "#1d1614", style: [0, 0, 1] };
  const remember = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem("emma-" + k);
      localStorage.setItem("emma-" + k, v);
    } catch {
      return null; // private mode: asked again next time
    }
  };
  const saved = () => {
    try {
      return AVATAR.tidy(JSON.parse(remember("look")));
    } catch {
      return null;
    }
  };
  // who: a name from the cast or "own"; look: the choices of my avatar
  const me = {
    who: known(remember("who")) || remember("who") === "own" ? remember("who") : null, look: remember("look") && saved(),
    online: remember("online") !== "0", mapped: remember("mapped") !== "0",
    id: 0, token: "", games: false, line: null, asked: 0, taken: [], up: false, wait: 0, timer: 0,
  };
  if (me.who === "own" && !me.look) me.who = null;
  const others = new Map(); // number from the server: somebody else
  const myFigure = () => (me.who === "own" ? AVATAR.person(me.look) : known(me.who)?.friend || null),
    myName = () => (me.who === "own" ? myFigure().name : known(me.who)?.name || "Emma");

  // ---------- talking to the server ----------
  async function look(patience = 6000) {
    let r = {};
    if (me.online)
      try {
        const answer = await fetch(SERVER + "/players", { signal: AbortSignal.timeout(patience), credentials: "omit", cache: "no-store" });
        if (answer.ok) r = await answer.json();
      } catch {} // no answer: alone
    me.up = Array.isArray(r.taken);
    if (me.up) me.taken = r.taken.filter(known);
    return me.up;
  }
  const first = location.search[1] === "/" ? Promise.resolve(false) : look(PATIENCE);

  // Asks to be who I am. The answer: "ok", "taken", "full", "slow", or "" when there is none. With the token of the last time
  // I am the same person again, or the same person with a new figure. A newer question makes an older one void.
  function join() {
    const mine = ++me.asked;
    return new Promise(done => {
      const line = new WebSocket(SERVER.replace("http", "ws") + "/socket"),
        end = answer => {
          clearTimeout(late);
          if (answer !== "ok") {
            line.onmessage = line.onclose = null;
            line.close();
          }
          done(answer);
        },
        late = setTimeout(end, 6000, "");
      line.onopen = () => line.send(JSON.stringify({ ...(me.who === "own" ? { look: me.look } : { who: me.who }), token: me.token || undefined }));
      line.onclose = () => end("");
      line.onmessage = e => {
        const r = JSON.parse(e.data);
        if (mine !== me.asked) return end("");
        if (!r.ok) return end(r.taken ? "taken" : r.full ? "full" : r.slowDown ? "slow" : "");
        hangUp();
        Object.assign(me, { id: r.id, token: r.token, games: r.games === 1, up: true, wait: 0, line });
        sent.x = NaN;
        line.onclose = () => line === me.line && lost();
        line.onmessage = e => line === me.line && news(e.data);
        end("ok");
      };
    });
  }
  function quit() {
    me.asked++;
    me.token = "";
    hangUp();
  }
  function hangUp() {
    const { line } = me;
    me.line = null;
    line?.close();
    clearTimeout(me.timer);
    for (const id of [...others.keys()]) goodbye(id);
    rounds.hear([]);
    crew();
  }
  // The connection broke: play goes on alone, and now and then it tries again without a word. Not everybody at once
  function lost(least = 0) {
    hangUp();
    me.wait = Math.min(60000, Math.max(least, me.wait * 2, 2000));
    if (!document.hidden && me.online) me.timer = setTimeout(again, me.wait * (0.5 + Math.random()));
  }
  async function again() {
    if (me.line || !me.who || !me.online) return;
    const mine = me.asked + 1,
      answer = await join();
    if (answer !== "ok" && mine === me.asked) lost(answer ? 15000 : 0);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return clearTimeout(me.timer);
    if (me.wait && !me.line) again();
  });
  addEventListener("pagehide", () => {
    if (!me.line) return;
    quit();
    me.wait = 1;
  });
  addEventListener("pageshow", e => {
    if (e.persisted && me.wait) again();
  });

  // ---------- my own place ----------
  const sent = { x: NaN, at: 0 };
  function tellPlace(force) {
    const now = performance.now();
    // what a slow connection has not taken yet would only arrive too late
    if (me.line?.readyState !== WebSocket.OPEN || me.line.bufferedAmount > 1000) return;
    const p = RIG.position,
      v = DRIVE.now,
      place = {
        x: +p.x.toFixed(2),
        y: +p.y.toFixed(2),
        z: +p.z.toFixed(2),
        turn: +turnTo(0, rotY).toFixed(2),
        mode: Math.max(0, MODE.indexOf(MV.mode)),
        doing: Math.max(0, DOING.indexOf(action)),
        ride: riding ? 6 : Math.max(0, RIDE.indexOf(v?.kind || "")),
        hidden: me.mapped ? 0 : 1,
      };
    if (v && flying) place.mode = 2;
    let same = !force;
    for (const k in place) same = same && place[k] === sent[k];
    if (same) return;
    Object.assign(sent, place, { at: now });
    if (v?.kind === "ship") place.sail = maltaFerries.sail;
    me.line.send(JSON.stringify({ ...place, when: Math.round(now) }));
  }
  // Everything that is not a place: a reaction, a game, points. An older server does not know them
  function say(what) {
    if (me.games && me.line?.readyState === WebSocket.OPEN) me.line.send(JSON.stringify(what));
  }
  // also behind an open screen, where no picture is drawn
  setInterval(() => {
    if (!document.hidden && performance.now() - sent.at > STILL) tellPlace(true);
  }, 2500);

  // ---------- the others ----------
  function news(text) {
    const n = JSON.parse(text);
    if (Array.isArray(n.here)) {
      const here = new Map(n.here.filter(e => Array.isArray(e) && Number.isInteger(e[0]) && (known(e[1]) || Array.isArray(e[1]))));
      me.taken = [...here.values()].filter(known);
      for (const id of [...others.keys()]) if (!here.has(id)) goodbye(id);
      for (const [id, figure] of here) if (id !== me.id && !others.has(id)) others.set(id, newcomer(id, figure));
      sent.x = NaN; // whoever has just arrived hears where I am
      crew();
    }
    for (const [id, place] of Object.entries(n.at || {})) {
      const o = others.get(+id);
      if (o && Array.isArray(place) && (place.length === 9 || place.length === 10) && place.every(Number.isFinite)) heard(o, place);
    }
    if (Array.isArray(n.rounds)) rounds.hear(n.rounds);
    for (const [id, what] of n.said || []) if (others.has(id)) reactions.hear(others.get(id), what);
  }
  function heard(o, [x, y, z, turn, mode, doing, ride, hidden, when, sail]) {
    const now = performance.now(),
      last = o.places.at(-1);
    if (last && when < last.when) return; // two messages overtook each other
    // How far their clock is behind mine, at the quickest delivery. It may rise again slowly, should the way get longer
    o.late = Math.min(o.late + 0.5, now - when);
    // Nothing is sent while somebody stands: the walk began just before this place, not when they stopped
    if (last && when - last.when > 320) o.places.push({ ...last, when: when - 130 });
    o.places.push({ x, y, z, turn, mode: MODE[mode] || "ground", doing: DOING[doing] || null, ride: RIDE[ride] || "", when });
    if (o.places.length > 24) o.places.shift();
    o.hidden = hidden === 1;
    // Their ship is at the same place here, so that we can sail together
    o.sail = sail ? { at: sail, since: Date.now() / 1000, who: o.id } : null;
    if (o.sail) maltaFerries.follow(o.sail);
  }
  function newcomer(id, who) {
    const own = Array.isArray(who),
      figure = own ? AVATAR.person(who) : known(who).friend || null,
      root = new THREE.Group(),
      label = document.createElement("div"),
      name = own ? figure.name : known(who).name;
    label.className = "mate";
    label.textContent = name;
    label.style.setProperty("--shirt", (figure || EMMAS).shirt);
    document.body.append(label);
    root.visible = false;
    scene.add(root);
    return {
      id, name, figure, root, label, places: [], late: Infinity, at: root.position, hidden: false,
      body: null, weights: {}, tread: newTread(), acts: DOING.map(() => 0), pal: { x: 0, y: 0, z: 0, ry: 0, p: 0, v: 0 },
      mv: { mode: "ground", vx: 0, vz: 0, skid: 0, dashT: 0, bump: 0, flip: 0, roll: 0, airT: 0, bank: 0, low: false, boostT: 0, lean: 0 },
      speed: 0, vy: 0, rate: 0, phase: 0, walkW: 0, air: 0, rotY: 0, flying: false, riding: false, rideW: 0, free: true,
      heard: false, acting: false, pushes: false, rest: 0, drawn: false, away: 1e9, doing: null, ride: "", named: false, wide: 0, vehicle: null, model: null, fresh: true, beat: Math.random() * 9,
    };
  }
  function goodbye(id) {
    const o = others.get(id);
    others.delete(id);
    getOff(o);
    scene.remove(o.root);
    if (o.pal.mesh) scene.remove(o.pal.mesh);
    o.body?.root.traverse(m => {
      if (!m.isSkinnedMesh) return;
      m.skeleton.dispose();
      if (o.figure?.choice) m.geometry.dispose();
    });
    o.label.remove();
  }

  // Between the two places around this moment. Gives false until the first one is due
  const spot = {};
  function placeNow(o) {
    const list = o.places,
      when = performance.now() - o.late - LATE;
    while (list.length > 1 && list[1].when <= when) list.shift();
    const [a, b] = list;
    if (!a || (o.fresh && !b && when < a.when - LATE)) return false;
    const u = b ? clamp((when - a.when) / (b.when - a.when), 0, 1) : 0,
      far = b && Math.hypot(b.x - a.x, b.z - a.z) > 30, // they travelled
      to = b && !far ? b : a;
    spot.x = lerp(a.x, to.x, u);
    spot.y = lerp(a.y, to.y, u);
    spot.z = lerp(a.z, to.z, u);
    spot.turn = a.turn + turnTo(a.turn, to.turn) * u;
    Object.assign(spot, { mode: a.mode, doing: a.doing, ride: a.ride });
    return true;
  }
  // Speed, steps and lean follow from where they went; only what cannot be seen from that is sent
  function motion(o, dt) {
    const p = o.at,
      { mv } = o,
      dx = spot.x - p.x,
      dy = spot.y - p.y,
      dz = spot.z - p.z,
      jumped = o.fresh || Math.hypot(dx, dy, dz) > 8,
      k = jumped ? 1 : ease(13, dt),
      per = jumped ? 0 : 1 / dt;
    mv.vx += (dx * per - mv.vx) * k;
    mv.vz += (dz * per - mv.vz) * k;
    o.vy += (dy * per - o.vy) * k;
    o.rate += ((jumped ? 0 : turnTo(o.rotY, spot.turn) * per) - o.rate) * ease(6, dt);
    p.set(spot.x, spot.y, spot.z);
    o.rotY = spot.turn;
    o.speed = Math.hypot(mv.vx, mv.vz);
    if (o.speed < 0.05) o.speed = mv.vx = mv.vz = 0;
    if (mv.mode !== spot.mode) {
      mv.mode = spot.mode;
      mv.airT = 0;
    }
    mv.airT += dt;
    o.flying = !["ground", "slide", "swim"].includes(mv.mode);
    mv.bank += ((mv.mode === "fly" || mv.mode === "glide" ? clamp(-o.rate * 0.27, -0.8, 0.8) : 0) - mv.bank) * ease(5, dt);
    const v = o.flying ? o.speed * 0.5 : o.speed;
    o.riding = spot.ride === "capybara";
    o.rideW += ((o.riding ? 1 : 0) - o.rideW) * ease(9, dt);
    o.walkW = clamp(v / 1.2, 0, 1);
    o.phase += dt * stepRate(v) * (o.riding ? 0.6 : 1);
    o.air += ((o.flying ? 1 : 0) - o.air) * ease(14, dt);
    o.fresh = false;
  }

  // ---------- what they ride ----------
  function getOff(o) {
    if (o.model) {
      scene.remove(o.model.body);
      o.model.wheels?.dispose();
    }
    o.model = o.vehicle = null;
  }
  function getOn(o, kind) {
    getOff(o);
    if (!KINDS[kind]) return;
    const paint = rounds.playing(o.id) ? (o.figure || EMMAS).shirt : RIDES.find(v => v.kind === kind)?.paint || "#ffc93c";
    o.model = rideModel(kind, paint);
    o.vehicle = {
      ...KINDS[kind], kind, in: 1, sp: 0, sl: 0, st: 0, steer: 0, sus: 0, flip: 0, wob: 0, wheel: 0, pitch: 0, roll: 0, grind: null,
    };
  }
  const tilt = new THREE.Euler(0, 0, 0, "YXZ"),
    seat = V3(0, 0, 0);
  function drive(o, dt) {
    const v = o.vehicle,
      p = o.at,
      s = Math.sin(o.rotY),
      c = Math.cos(o.rotY),
      floor = (a, b) => rideFloor(p.x + s * a + c * b, p.z + c * a - s * b, p.y + 0.3),
      onRoad = !o.flying && !v.sea,
      slope = onRoad ? clamp((floor(v.half, 0) - floor(-v.half, 0)) / (2 * v.half), -0.7, 0.7) : 0,
      side = onRoad ? clamp((floor(0, 0.3) - floor(0, -0.3)) / 0.6, -0.35, 0.35) * (v.kind === "kart" ? 1 : 0.35) : 0,
      st = clamp(-o.rate / v.turn, -1, 1);
    v.sp = o.speed;
    v.wheel += o.speed * dt;
    v.st += (st - v.st) * ease(9, dt);
    v.steer += (v.st * 0.42 - v.steer) * ease(14, dt);
    v.pitch += ((o.flying ? Math.atan2(o.vy, Math.max(4, v.sp)) : Math.atan(slope)) - v.pitch) * ease(14, dt);
    v.roll += ((v.fly ? v.st * 0.9 : v.lean * v.st * clamp((v.sp / v.top) * 1.6, 0, 1)) + side - v.roll) * ease(9, dt);
    const { body } = o.model;
    body.position.copy(p);
    if (v.fly) body.position.y += 0.12;
    body.quaternion.setFromEuler(tilt.set(-v.pitch, o.rotY, v.roll));
    rideTurn(o.model, v, dt, o);
    const R = o.body.root;
    R.scale.setScalar(1);
    R.quaternion.copy(body.quaternion);
    R.position.copy(body.position).sub(p);
    if (v.sit) R.position.add(seat.set(0, 0, v.sit).applyQuaternion(R.quaternion));
    if (v.kind === "skate") R.quaternion.multiply(quat.setFromAxisAngle(UP, 1.18)); // he stands sideways on it
  }

  // Nobody stands inside anybody: I drift aside, slowly enough that whoever stands in a doorway cannot keep me out
  function makeRoom(p, dt) {
    for (const o of others.values()) {
      const dx = p.x - o.at.x,
        dz = p.z - o.at.z,
        d = Math.hypot(dx, dz);
      if (o.fresh || o.vehicle || d >= 0.6 || Math.abs(p.y - o.at.y) > 1) continue;
      const a = d > 0.05 ? Math.atan2(dx, dz) : (me.id % 20) * 2.4, // from one point everybody goes another way
        go = Math.min(0.6 - d, dt * 1.6);
      p.x += Math.sin(a) * go;
      p.z += Math.cos(a) * go;
    }
  }

  // ---------- every frame ----------
  function draw(o, away, dt, t) {
    if ((o.vehicle?.kind || "") !== (KINDS[o.ride] ? o.ride : "")) getOn(o, o.ride);
    const v = o.vehicle,
      P = basePose(t + o.beat, calm);
    P.turn = P.pitch = P.roll = 0;
    o.free = !o.riding && !v;
    o.pushes = o.speed > 1;
    o.acting = !!o.doing;
    addMove(P, t + o.beat, dt, o);
    DOING.forEach((A, i) => {
      if (!A) return;
      o.acts[i] += ((A === o.doing ? 1 : 0) - o.acts[i]) * ease(7, dt);
      if (o.acts[i] > 0.002) A.pose(P, t, o.acts[i]);
    });
    if (o.riding) {
      const c = o.pal;
      if (!c.mesh) {
        makeCapy(c);
        const hat = new THREE.Mesh(geoOf(b => drawHat(b, "yuzu")), MAT);
        hat.castShadow = true;
        c.mesh.add(hat);
      }
      Object.assign(c, { x: o.at.x, y: o.at.y, z: o.at.z, ry: o.rotY, v: o.speed, p: c.p + o.speed * dt * 3.1 });
      poseCapy(c, t, dt, o.mv.mode === "swim");
    }
    if (o.pal.mesh) o.pal.mesh.visible = o.riding;
    addRide(P, o.rideW, o);
    if (v) ridePose(v, P, t, dt, o);
    P.rotY = o.rotY + P.turn;
    applyPose(o.body, P);
    blink(o.body.eyes, P.blink);
    if (v) drive(o, dt);
    else {
      tiltBody(o.body.root, P, 0, 0);
      if (away < 30) plantFeet(P, dt, o);
    }
    if (o.model) o.model.body.visible = true;
    kite(o);
  }
  function kite(o) {
    const k = o.weights.glide || 0;
    if (k > 0.05 && !o.kite && GEAR.kite) o.body.root.add((o.kite = new THREE.Mesh(GEAR.kite.geometry, MAT)));
    if (!o.kite) return;
    o.kite.visible = k > 0.05;
    o.kite.position.set(0, 1.47, -0.02);
    o.kite.rotation.set(0.34, 0, o.mv.bank * 0.5);
    o.kite.scale.setScalar(Math.max(k, 0.01));
  }
  const head = V3(0, 0, 0);
  // In a crowd the nearest get their names first, and nobody's name covers another one. A name that is shown stays a
  // little longer than its rank allows, so two people side by side don't take turns
  const taken = [];
  function nameTag(o) {
    const { away } = o;
    head.set(o.at.x, o.at.y + 1.55 + o.rideW * 0.5, o.at.z).project(cam);
    const on = away < NAMED && !o.inside && head.z < 1 && Math.abs(head.x) < 1.05 && Math.abs(head.y) < 1.05 && !busy && !TALK.on && !fete.on && !rounds.secret(o.id),
      x = ((head.x + 1) / 2) * VW,
      y = ((1 - head.y) / 2) * VH,
      half = on ? (o.wide ||= o.label.offsetWidth / 2) + 1 : 0;
    o.named = on && !taken.some(([a, b, w]) => Math.abs(a - x) < w + half && Math.abs(b - y) < 27);
    o.label.classList.toggle("on", o.named);
    if (!o.named) return;
    taken.push([x, y, half]);
    o.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  // Whether somebody moves in this picture: everybody close, and in a crowd the others by turns
  const turnOf = (o, rank) => {
    if (rank < CLOSE) return true;
    head.set(o.at.x, o.at.y + 0.8, o.at.z).project(cam);
    const inSight = head.z < 1 && Math.abs(head.x) < 1.15 && Math.abs(head.y) < 1.3;
    return (frames + o.id) % (inSight && rank < CROWD ? 2 : 3) === 0;
  };
  let due = 0,
    mapDue = 0,
    frames = 0;
  ON.step.push((dt, t) => {
    if (mirror.on) mirror.draw(dt);
    if (!me.line) return;
    if ((due += dt) > OFTEN) {
      due %= OFTEN;
      tellPlace();
    }
    frames++;
    let sewn = false;
    for (const o of others.values()) {
      const there = placeNow(o);
      if (there) {
        motion(o, dt);
        Object.assign(o, { doing: spot.doing, ride: spot.ride });
        // Everybody has buses of their own, so a passenger is not seen. On a ferry people stand on deck
        const deck = o.ride === "ship" ? maltaFerries.deck(o.at) : undefined;
        o.inside = o.ride === "bus" || (o.ride === "ship" && deck === undefined);
        if (deck !== undefined) {
          o.at.y = deck;
          o.speed = o.mv.vx = o.mv.vz = 0;
        }
      }
      o.away = there ? Math.hypot(o.at.x - RIG.position.x, o.at.y - RIG.position.y, o.at.z - RIG.position.z) : 1e9;
    }
    const near = [...others.values()].sort((a, b) => a.away - b.away);
    near.forEach((o, rank) => {
      let seen = o.away < SEEN && !o.inside;
      if (seen && !o.body) {
        if (sewn) seen = false; // one figure in each picture, or a whole crowd would stop the game for a moment
        else {
          o.body = copyBody(o.figure);
          o.root.add(o.body.root);
          sewn = true;
        }
      }
      o.root.visible = seen;
      o.rest += dt;
      if (seen) {
        if (o.vehicle || o.riding || o.ride || !o.drawn || turnOf(o, rank)) {
          draw(o, o.away, Math.min(o.rest, 0.1), t);
          o.rest = 0;
          o.drawn = true;
        }
        if (!o.flying && o.mv.mode !== "swim" && !o.vehicle?.sea) footShadow({ x: o.at.x, y: o.at.y, z: o.at.z, away: o.away, casts: PICTURE.shadows });
      } else {
        o.drawn = false;
        if (o.model) o.model.body.visible = false;
        if (o.pal.mesh) o.pal.mesh.visible = false;
        o.tread.w = 0;
        for (const f of o.tread.feet) f.lost = true;
      }
    });
    taken.length = 0;
    for (const o of near.sort((a, b) => a.away - (a.named ? 1.5 : 0) - b.away + (b.named ? 1.5 : 0))) nameTag(o);
    if ($("map").open && (mapDue -= dt) < 0) {
      mapDue = 0.4;
      journeys.mates();
    }
  });

  // ---------- who I am ----------
  const box = $("who"),
    note = $("whoNote"),
    make = (tag, o = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    face = F => make("span", { className: "face", innerHTML: faceOf(F) });
  let closed = () => {},
    page = "";
  const wear = () => wearFigure(myFigure());
  function become(who, looks) {
    me.who = who;
    remember("who", who);
    if (looks) {
      me.look = looks;
      remember("look", JSON.stringify(looks));
    }
    wear();
    crew();
  }
  // Goes among the others as who I am now. Whoever cannot be reached is not mentioned: the game goes on alone
  async function enter() {
    if (!me.online) return "";
    box.classList.add("busy");
    const answer = await join();
    box.classList.remove("busy");
    return answer;
  }
  async function choose(who, looks) {
    if (box.classList.contains("busy")) return;
    if (who === me.who && !looks && me.line) return box.close();
    const before = { who: me.who, look: me.look };
    Object.assign(me, { who, look: looks || me.look });
    const answer = me.up ? await enter() : "";
    if (answer === "taken") {
      Object.assign(me, before);
      await look();
      show("choose", `Somebody else is ${known(who).name} right now. Who else would you like to be?`);
      return;
    }
    become(who, looks);
    if (answer !== "ok") {
      quit(); // not under the old name either
      if (me.up) lost(5000);
    }
    box.close();
    if (answer === "full") tell("The world is full right now, so you play alone for the moment");
  }

  // Somebody else was quicker
  function giveUp() {
    const name = myName();
    me.who = null;
    wear();
    show("choose", `Somebody else is ${name} right now. Who would you like to be?`);
  }

  // ---------- making an avatar: it stands in the world, in front of the camera ----------
  const mirror = {
    on: false,
    turn: 0,
    from: null,
    start() {
      if (DRIVE.now) DRIVE.leave();
      if (riding) toggleRide();
      act(null);
      Object.assign(mirror, { on: true, turn: 0, d: 3.4, x: 0, y: 0 });
      document.body.classList.add("mirror");
    },
    stop() {
      if (!mirror.on) return;
      mirror.on = false;
      document.body.classList.remove("mirror");
      cam.clearViewOffset();
    },
    // The panel covers one side of the picture, so the middle of the picture moves to what is left
    draw(dt) {
      const p = RIG.position,
        r = box.getBoundingClientRect(),
        wide = r.width < VW * 0.7,
        k = ease(10, dt),
        el = 0.1,
        roomy = wide ? VH : r.top,
        far = 1.95 / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.min(1, (roomy / VH) * 0.92));
      mirror.d += (Math.min(far, sight(view.az, el, far, 0.75) || far) - mirror.d) * k;
      mirror.x += ((wide ? (VW - r.left) / 2 : 0) - mirror.x) * k;
      mirror.y += ((wide ? 0 : (VH - r.top) / 2) - mirror.y) * k;
      rotY = heading = view.az + mirror.turn;
      cam.position.set(p.x + Math.sin(view.az) * Math.cos(el) * mirror.d, p.y + 0.72 + Math.sin(el) * mirror.d, p.z + Math.cos(view.az) * Math.cos(el) * mirror.d);
      cam.lookAt(p.x, p.y + 0.72, p.z);
      cam.setViewOffset(VW, VH, mirror.x, mirror.y, VW, VH);
      cam.updateMatrixWorld();
      EMMA.root.visible = true;
    },
  };
  box.addEventListener("pointerdown", e => {
    if (e.target === box && mirror.on) mirror.from = [e.clientX, mirror.turn];
  });
  box.addEventListener("pointermove", e => {
    if (mirror.from) mirror.turn = mirror.from[1] + (e.clientX - mirror.from[0]) * 0.012;
  });
  for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => (mirror.from = null));

  let draft = null,
    tab = "Face";
  const refit = () => wearFigure(AVATAR.person(draft));
  function maker() {
    const panel = $("whoMake"),
      name = make("b", { id: "makeName" }),
      choice = Object.fromEntries(AVATAR.PARTS.map((p, i) => [p.id, draft[i]])),
      names = AVATAR.PARTS[0].options,
      set = (i, v) => {
        draft[i] = v;
        refit();
      };
    name.textContent = names[draft[0]];
    const step = by => () => {
      draft[0] = (draft[0] + by + names.length) % names.length;
      name.textContent = names[draft[0]];
    };
    const arrow = (label, text, by) => {
      const b = make("button", { type: "button", className: "key", textContent: text, onclick: step(by) });
      b.setAttribute("aria-label", label);
      return b;
    };
    const tabs = make("div", { className: "tabs" });
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "What to change");
    for (const t of ["Face", "Hair", "Clothes"]) {
      const b = make("button", { type: "button", className: "key", textContent: t, onclick: () => ((tab = t), maker(), $("whoMake").querySelector(".tabs [aria-pressed=true]").focus()) });
      b.setAttribute("aria-pressed", String(t === tab));
      tabs.append(b);
    }
    const rows = make("div", { className: "rows" });
    AVATAR.PARTS.forEach((p, i) => {
      if (p.tab !== tab || (p.when && !p.when(choice))) return;
      const row = make("fieldset", {}, make("legend", { textContent: p.name })),
        group = make("div", { className: p.colours ? "swatches" : "chips2" });
      (p.colours || p.options).forEach((o, v) => {
        const input = make("input", { type: "radio", name: "part-" + p.id, checked: draft[i] === v }),
          text = p.colours ? o[0] : o;
        input.onchange = () => {
          set(i, v);
          if (p.id === "hat") {
            maker();
            panel.querySelector(`[name="part-hat"]:checked`).focus();
          }
        };
        const l = make("label", {}, input, make("span", { textContent: p.colours ? "" : text }));
        if (p.colours) {
          input.setAttribute("aria-label", text);
          l.title = text;
          l.style.setProperty("--c", o[1]);
        }
        group.append(l);
      });
      row.append(group);
      rows.append(row);
    });
    panel.replaceChildren(
      make("div", { className: "named" }, arrow("Previous name", "‹", -1), name, arrow("Next name", "›", 1),
        make("button", { type: "button", className: "key", textContent: "Surprise me", onclick: () => ((draft = AVATAR.chance()), refit(), maker()) })),
      tabs, rows,
      make("div", { className: "ends" },
        make("button", { type: "button", className: "key", textContent: "Back", onclick: () => (wear(), show("choose")) }),
        make("button", { type: "button", className: "key main", textContent: "Play", onclick: () => choose("own", draft) })),
    );
  }

  // ---------- the screens: choose, make, players ----------
  function card(cls, F, name, state, click) {
    const b = make("button", { type: "button", className: cls, onclick: click }, F ? face(F) : make("span", { className: "face plus", textContent: "+" }), make("b", { textContent: name }), make("i", { textContent: state }));
    return b;
  }
  function chooser() {
    const cast = c => {
      const mine = c.id === me.who,
        taken = me.online && me.up && !mine && me.taken.includes(c.id),
        b = card(c.id === "emma" ? "big first" : "small", c.friend || EMMAS, c.name, mine ? "This is you" : taken ? "Taken" : "", () => choose(c.id));
      b.disabled = taken;
      if (mine) b.classList.add("mine");
      return b;
    };
    const own = me.look && AVATAR.person(me.look),
      mine = me.who === "own";
    const create = card("big", own, own ? own.name : "Create your own", own ? (mine ? "This is you. Change" : "Your avatar") : "", () => {
      draft = me.look ? [...me.look] : AVATAR.chance();
      tab = "Face";
      show("make");
    });
    if (mine) create.classList.add("mine");
    $("whoCards").replaceChildren(
      cast(CAST[0]), create,
      make("h3", { textContent: "Or one of Emma’s family and friends" }),
      make("div", { className: "friends" }, ...CAST.slice(1).map(cast)),
    );
  }
  const whereIs = o => {
    if (rounds.playing(o.id)) return rounds.playing(o.id).def.doing;
    if (o.fresh) return "On the way";
    if (!o.hidden && (o.ride === "bus" || o.ride === "ship")) return o.ride === "bus" ? "On the bus" : "On a ferry";
    if (o.hidden) return "Not on the map";
    const d = Math.hypot(o.at.x - RIG.position.x, o.at.z - RIG.position.z);
    return `${journeys.near(o.at.x, o.at.z)}, ${d < 1000 ? `${Math.max(1, Math.round(d))} m` : `${(d / 1000).toFixed(1)} km`}`;
  };
  function toggle(name, on, change) {
    const i = make("input", { type: "checkbox", checked: on });
    i.setAttribute("role", "switch");
    i.onchange = () => change(i.checked);
    return make("label", { className: "switch" }, name, i);
  }
  const rows = new Map();
  function players() {
    const list = $("whoList");
    rows.clear();
    const change = make("button", { type: "button", className: "key", textContent: "Change", onclick: () => show("choose") });
    list.replaceChildren(make("li", {}, face(myFigure() || EMMAS), make("div", {}, make("b", { textContent: myName() }), make("small", { textContent: "You" })), change));
    for (const o of others.values()) {
      const place = make("small"),
        go = make("button", { type: "button", className: "key", textContent: "Go there", onclick: () => visit(o) });
      go.setAttribute("aria-label", "Go to " + o.name);
      rows.set(o, [place, go]);
      list.append(make("li", {}, face(o.figure || EMMAS), make("div", {}, make("b", { textContent: o.name }), place), go));
    }
    $("whoSwitches").replaceChildren(
      toggle("Players on the map", me.mapped, setMapped),
      toggle("Play with others", me.online, on => {
        me.online = on;
        remember("online", on ? "1" : "0");
        if (!on) quit();
        else look().then(async up => {
          const answer = up ? await enter() : "";
          if (answer === "taken") giveUp();
          else if (answer !== "ok") lost(5000);
        });
        refresh();
      }),
    );
    refresh();
  }
  function refresh() {
    if (page !== "players") return;
    for (const [o, [place, go]] of rows) {
      place.textContent = whereIs(o);
      go.hidden = o.fresh || o.hidden || !!rounds.mine || !!rounds.playing(o.id);
    }
    note.textContent = !me.online ? "You play alone." : !me.line ? "The others can’t be reached right now." : others.size ? "" : "Nobody else is here right now.";
  }
  function setMapped(on) {
    me.mapped = on;
    remember("mapped", on ? "1" : "0");
    tellPlace(true);
    crew();
    if ($("map").open) journeys.mates();
  }
  async function visit(o) {
    box.close();
    const { x, z } = o.places.at(-1);
    if (Math.hypot(x - RIG.position.x, z - RIG.position.z) < 25) return tell(`${o.name} is right here`);
    try {
      if (o.sail && o.ride === "ship") await maltaFerries.join(o);
      else await journeys.visit(o.name, x, z);
    } catch {
      tell(`There is no place to land near ${o.name}`);
    }
  }
  function show(what, says = "") {
    if (!box.open) {
      if (open() || !ready || quest.on || fete.on) return;
      held.clear();
      box.showModal();
    }
    page = what;
    box.className = what;
    $("whoTitle").textContent = { choose: "Who are you?", make: "Your avatar", players: "Players", games: "Play together" }[what];
    $("whoClose").hidden = what === "make" || !me.who;
    note.textContent = says;
    [...pages.children].forEach((b, i) => b.setAttribute("aria-pressed", String(what === ["players", "games"][i])));
    if (what === "make") {
      mirror.start();
      refit();
      maker();
    } else mirror.stop();
    if (what === "choose") chooser();
    if (what === "players") players();
    if (what === "games") games();
    box.scrollTop = 0;
    (box.querySelector(what === "choose" ? ".mine, .first:not(:disabled), .big:not(.first)" : what === "make" ? ".tabs [aria-pressed=true]" : "#whoClose")).focus({ focusVisible: false });
  }
  // ---------- the games ----------
  function games() {
    $("whoGames").replaceChildren(...rounds.menu());
    note.textContent = me.games && me.line ? "" : !me.online ? "You play alone. Switch on “Play with others” in the list of players." : "The others can’t be reached right now.";
  }
  const pages = make("div", { id: "whoPages", className: "tabs" }),
    tabOf = (what, text) => make("button", { type: "button", className: "key", textContent: text, onclick: () => show(what) });
  pages.append(tabOf("players", "Players"), tabOf("games", "Games"));
  note.before(pages);
  $("whoList").before(make("div", { id: "whoGames" }));
  function crew() {
    const b = $("whoBtn"),
      n = me.line ? others.size + 1 : 0,
      m = $("mapMates");
    b.querySelector("b").textContent = n > 1 ? n : "";
    b.setAttribute("aria-label", n > 1 ? `Players: ${n}` : "Players and who you are");
    m.hidden = n < 2;
    m.setAttribute("aria-pressed", String(me.mapped));
    if (box.open && page === "players") players();
    reactions.ready();
  }
  setInterval(() => {
    if (!box.open || document.hidden || box.classList.contains("busy")) return;
    if (page === "players") refresh();
    else if (page === "games") games();
    else if (page === "choose" && !me.line && me.up) {
      const before = String(me.taken);
      look().then(() => page === "choose" && String(me.taken) !== before && chooser());
    }
  }, 2000);
  $("whoBtn").onclick = () => show("players");
  $("whoClose").onclick = () => box.close();
  $("mapMates").onclick = () => setMapped(!me.mapped);
  box.onclick = e => {
    if (e.target === box && me.who && page !== "make") box.close();
  };
  box.addEventListener("cancel", e => {
    if (page !== "make") return;
    e.preventDefault();
    wear();
    show("choose");
  });
  box.addEventListener("close", () => {
    mirror.stop();
    if (!me.who) choose("emma"); // closed without an answer
    wear();
    page = "";
    closed();
  });

  // After loading: whoever was here before is the same person again, everybody else chooses. Done when the choice is made
  async function begin() {
    if (location.search[1] === "/") return;
    if (me.who) wear();
    const up = await first,
      answer = me.who && up ? await join() : "";
    crew();
    if (me.who && answer !== "taken") {
      if (up && answer !== "ok") lost(5000);
      return;
    }
    if (answer === "taken") giveUp();
    else show("choose");
    if (box.open) await new Promise(done => (closed = done));
    closed = () => {};
  }
  return {
    begin,
    makeRoom,
    get open() {
      return box.open;
    },
    // Those who may be shown on a map
    get list() {
      return me.mapped ? [...others.values()].filter(o => !o.fresh && !o.hidden && !rounds.secret(o.id)) : [];
    },
    say,
    visit,
    tellPlace,
    others,
    show,
    close: () => box.close(),
    get id() {
      return me.line ? me.id : 0;
    },
    // Who I am to the count of visits: nothing about an avatar but that it is one
    get as() {
      return me.who;
    },
    get games() {
      return me.games && !!me.line;
    },
    // Anybody by their number, me too
    who: id => (id === me.id ? { name: myName(), figure: myFigure() || EMMAS } : others.has(id) ? { name: others.get(id).name, figure: others.get(id).figure || EMMAS } : null),
    make,
    face,
    shirt: o => (o.figure || EMMAS).shirt,
    // Is this friend from the island somebody now? Then nobody else with that face stands about in Malta
    played: friend => known(me.who)?.friend?.id === friend || [...others.values()].some(o => o.figure?.id === friend),
    // People speak to whoever the player is
    named: s => (me.who && me.who !== "emma" ? s.replace(/\bEmma\b/g, myName()) : s),
  };
})();
