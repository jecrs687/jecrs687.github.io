// The festa and its people: talking, the opening, the stall, the two music games and the ending. The people themselves
// (FRIENDS) and what they ask for (LIGHTS) are listed in game.js. Loaded right after quests.js.
"use strict";
const PARTYAT = 14, fete = { on: false, t: 0, step: "", boom: 0 };

// ---------- where everybody stands: at their own work, and in the village once their lights are home ----------
const lightsOf = id => GOALS.filter(g => LIGHTS[g.id].who === id), RINGSPOTS = [];
function placeFriend(id) {
  const F = FRIENDS[id], w = F.w; if (!w) return; if (!RINGSPOTS.length) for (let i = 0; i < 20; i++) { const a = i * TAU / 20 + .2, x = FESTA.at[0] + Math.sin(a) * 6.6, z = FESTA.at[1] + Math.cos(a) * 6.6; if (QUESTS.clear(x, z, groundH(x, z), .4) && Math.abs(x - FESTA.at[0]) > 1.4 && z < 27 && Math.hypot(x - FRIENDS.bia.at[0], z - FRIENDS.bia.at[1]) > 4.2 && Math.hypot((x + 113) / 4.8, (z - 19.4) / 4.2) > 1) RINGSPOTS.push([x, z, a + Math.PI]); if (i === 19) RINGSPOTS.push(...(FESTA.spots || [])); }
  const stays = ["bia", "nico", "tome", "zeca"].includes(id), go = fete.on ? id !== "bia" : !stays && lightsOf(id).every(g => isDone(g.id)), spot = RINGSPOTS[(Object.keys(FRIENDS).indexOf(id) + 12) % RINGSPOTS.length], to = go && spot ? spot : F.at || w.spot;
  if (!race.on && Math.hypot(to[0] - w.still[0], to[1] - w.still[1]) > .3 && (fete.on || !ready || Math.hypot(w.still[0] - RIG.position.x, w.still[1] - RIG.position.z) > 30)) { w.still = to.slice(); w.y = go ? undefined : F.y; w.ry = undefined; }
  F.hot.x = w.still[0]; F.hot.z = w.still[1];
}
const faceOf = F => `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="${F.shirt}" d="M8 64 14 50l12-4h12l12 4 6 14z"/><path fill="${F.skin}" d="m26 40h12v8l-6 5-6-5z"/><path fill="${F.skin}" d="m18 20 6-8h16l6 8v14l-7 9-7 3-7-3-7-9z"/><path fill="rgba(0,0,0,.07)" d="M32 12h8l6 8v14l-7 9-7 3z"/><path fill="${F.hair}" d="m16 26 1-12 9-8h13l8 7 1 13-4-8-9-3-12 2-4 4z"/><path fill="#14353f" d="M24 28h4v4h-4zM36 28h4v4h-4z"/><path fill="none" stroke="#14353f" stroke-width="2.4" stroke-linecap="round" d="m27 37 5 2.4 5-2.4"/></svg>`;

// ---------- talking: one person, short lines, sometimes a question. A tap anywhere goes on ----------
const talk = { who: null, lines: [], i: 0, n: 0, s: "", done: null, pick: 0 };
function talkLine() { const q = talk.lines[talk.i]; talk.s = q.ask || q; talk.n = 0; talk.said = 0; $("talkText").textContent = ""; $("talkAsk").replaceChildren(); $("talkBox").classList.toggle("asks", !!q.ask); }
Object.assign(TALK, {
  open(who, lines, done) {
    if (DRIVE.now) DRIVE.leave(); held.clear(); letGo(); hush(); Object.assign(talk, { who, lines, i: 0, done, pick: 0 }); TALK.on = true; act(null); speed = MV.vx = MV.vz = 0; const p = RIG.position;
    if (who.x !== undefined) { rotY = heading = Math.atan2(who.x - p.x, who.z - p.z); view.az = rotY + Math.PI + .7; view.el = .16; view.touched = performance.now(); }
    $("talkName").textContent = who.name; $("talkFace").innerHTML = who.face; $("talkBox").hidden = $("talkPad").hidden = false; document.body.classList.add("talking"); talkLine();
  },
  next(pick) {
    if (!TALK.on) return; const q = talk.lines[talk.i]; if (talk.n < talk.s.length) { talk.n = talk.s.length; return; } if (q.ask) { if (pick === undefined) return; talk.pick = pick; } SFX.page ? SFX.page() : SFX.beep(520);
    if (++talk.i < talk.lines.length) talkLine(); else TALK.close();
  },
  close() { TALK.on = false; $("talkBox").hidden = $("talkPad").hidden = true; document.body.classList.remove("talking"); const f = talk.done; talk.done = null; if (f) f(talk.pick); },
});
let lift = 0;
function talking(dt) {
  if ((talking.t = (talking.t || 0) - dt) < 0) { talking.t = .7; for (const id in FRIENDS) placeFriend(id); } const want = VW > VH ? (song.on ? .17 : TALK.on ? .13 : 0) : 0; lift += (want - lift) * ease(5, dt);
  if (lift > .002 && !dance.on) cam.setViewOffset(VW, VH, 0, lift * VH, VW, VH);   // Emma stands above the box, not behind it
  if (!TALK.on) return;
  if (talk.n < talk.s.length || !talk.said) { talk.n = Math.min(talk.s.length, talk.n + dt * 64); const n = Math.floor(talk.n); $("talkText").textContent = talk.s.slice(0, n); if (n > (talk.said || 0) + 3) { talk.said = n; SFX.talk?.(talk.who.pitch * (.94 + Math.random() * .14)); } if (n < talk.s.length) return; talk.said = 1;
    const q = talk.lines[talk.i]; if (q.ask && !$("talkAsk").children.length) q.a.forEach((s, i) => { const b = document.createElement("button"); b.className = "key"; b.textContent = s; b.onclick = () => TALK.next(i); $("talkAsk").append(b); }); }
}
const whoIs = id => { const F = FRIENDS[id], w = F.w, p = RIG.position, near = w && Math.hypot(w.still[0] - p.x, w.still[1] - p.z) < 9; return { name: F.name, face: faceOf(F), pitch: F.pitch, x: near ? w.still[0] : undefined, z: near ? w.still[1] : undefined }; };
const remember = s => { if (!SAVE.told.includes(s)) SAVE.told.push(s); };

// ---------- meeting somebody: they ask for help, or thank Emma ----------
const SHUT = { glide: "Come back with 3 lights and I will lend you my glider.", night: `Mine is up in the sky. Come back when you can fly, at ${FLYAT} lights.`, tower: `The next one is on the tallest roof. Come back when you can fly, at ${FLYAT} lights.`, treasure: "Mine is across the water. You will need a friend who swims. Try the pond." };
function askFor(id) {                                 // the lines for one light; a challenge ends with a question and can start at once
  const T = QUESTS.trialOf(id), L = LIGHTS[id]; TALK.open(whoIs(L.who), T ? [...L.ask, { ask: "Ready?", a: ["Let's go", "Later"] }] : L.ask, pick => { remember("a:" + id); if (!SAVE.met.includes(L.who)) SAVE.met.push(L.who); SAVE.track = id; trip.t = 0; store.save(); hud(); if (T && !pick) QUESTS.begin(T); else if (ITEMS[id] && !carry) take(id); });
}
function meet(id) {
  const F = FRIENDS[id], n = SAVE.done.length; if (!SAVE.met.includes(id)) SAVE.met.push(id); store.save(); if (id === "nico") return openShop();
  if (id === "bia" && n >= PARTYAT && SAVE.festa < (n === GOALS.length ? 2 : 1)) return TALK.open(whoIs(id), [n === GOALS.length ? "Every single light is home. I counted twice!" : `${n} lights! That is enough for a real festa.`, { ask: "Shall we start?", a: ["Start the festa", "Not yet"] }], pick => { if (!pick) startFesta(); });
  const list = lightsOf(id).filter(g => !isDone(g.id)), g = list.find(QUESTS.canDo); if (g) return askFor(g.id);
  if (list.length) return TALK.open(whoIs(id), [SHUT[list[0].id] || F.end[0]]); if (id !== "bia") return TALK.open(whoIs(id), SAVE.festa ? [F.end[0], "What a night. Thank you, Emma."] : F.end);
  const to = QUESTS.now(), who = to && LIGHTS[to.id] && FRIENDS[LIGHTS[to.id].who]; TALK.open(whoIs(id), [SAVE.festa ? `${n} of ${GOALS.length} lights. Look at it shine!` : `${n} lights are home. ${PARTYAT - n} more and we can start.`, ...(who ? [`I think ${who.name} could use some help.`] : [])]);
}

// ---------- petting a capybara, and carrying lunch and coffee ----------
function petting(dt) {
  if (petT > 0) { if ((petT -= dt) > 0) return; petT = 0; if (isDone("friend")) return; const p = RIG.position; SAVE.friend = true; gather(); burst(p.x, p.z, 40); SFX.pup();
    return TALK.open({ ...whoIs("ivo"), x: undefined }, ["It likes you! It wants to come along.", { ask: "What will you call it?", a: ["Yuzu", "Mochi", "Pipoca"] }], pick => { SAVE.name = ["Yuzu", "Mochi", "Pipoca"][pick]; check("friend"); }); }
  if (action && action.label === "Pet the capybara" && !isDone("friend")) petT = 1.2;
}
const load = { left: 0, cup: 1, was: false, v: 0 };
function take(id) { const I = ITEMS[id]; SFX.pop?.(); TALK.open(whoIs(I.who), [I.got], () => { carry = id; SAVE.track = id; remember("a:" + id); load.left = I.warm || 0; load.cup = 1; load.was = flying; trip.t = 0; store.save(); hud(); }); }
function give(id) { const I = ITEMS[id], [x, z] = I.to; carry = null; SAVE[id] = 1; hud(); TALK.open({ name: I.by.name, face: faceOf(I.by), pitch: 1, x, z }, [I.thanks], () => check(id)); }
function carrying(dt) {
  if (!carry || TALK.on || busy) return; const I = ITEMS[carry], was = load.left;
  if (I.warm) { load.left -= dt; if (load.left < 10 && Math.ceil(load.left) !== Math.ceil(was)) SFX.tick?.(); }
  if (I.spill) { if (flying && !load.was) { load.cup -= .34; SFX.splash?.(); } if (MV.dashT > 0) load.cup -= dt * 2; if (load.v > 4.5 && speed < 1.2) load.cup -= .2; if (riding || DRIVE.now) load.cup -= dt * .04; load.was = flying; load.v = speed; }
  if (load.left <= 0 && I.warm || load.cup <= 0) { carry = null; SFX.lose?.(); BUZZ(40); say2(I.lost); trip.t = 0; } hud();
}
const loadText = () => (ITEMS[carry].warm ? `warm for ${Math.ceil(load.left)} s` : `cup ${Math.max(0, Math.round(load.cup * 100))}% full`);

// ---------- the opening, and coming back ----------
function startAt() {
  const P = PLACES.find(p => "#" + p.id === location.hash), at = SAVE.at; if (at.length === 3 && at.every(Number.isFinite) && landDist(at[0], at[1]) > 1) { const Q = PLACES.reduce((a, b) => (rectDist(at[0], at[1], b) < rectDist(at[0], at[1], a) ? b : a)); if (!P || P === Q) return { ...Q, at }; } return P || PLACES[0];
}
function opening() {
  const n = SAVE.done.length; if (n) return void setTimeout(() => { if (!TALK.on) say2(n === GOALS.length ? "Welcome back. Every light is home." : `Welcome back! ${n} of ${GOALS.length} lights are home.`); }, 700);
  setTimeout(() => TALK.open(whoIs("bia"), ["Emma! The wind blew away every light of tonight's festa!", "They fell all over the island, like stars. Help me bring them home?", "One is stuck above the trampoline. Bounce, then jump again!"], () => { remember("a:first"); if (!SAVE.met.includes("bia")) SAVE.met.push("bia"); store.save(); if (rectDist(RIG.position.x, RIG.position.z, PLACES[0]) < 0) { rotY = heading = Math.PI; view.az = 0; view.el = .24; } hud(); }), 700);
}

// ---------- Nico's stall ----------
const HATS = { yuzu: ["Yuzu", 0], flower: ["Flower crown", 20], cap: ["Blue cap", 25], straw: ["Straw hat", 35], phones: ["Headphones", 45], crown: ["Crown", null, "In a chest somewhere"] };
const COATS = { brown: ["Brown", 0], cream: ["Cream", 30, "", "#e2c79a", "#a98a60"], cocoa: ["Cocoa", 30, "", "#5e4030", "#38251b"], gold: ["Golden", 120, "", "#f0b01c", "#c98512"] };
const TRAILS = { none: ["None", 0], yuzu: ["Yuzu", 25, "", "#ffb52e"], sky: ["Sky", 25, "", "#5fc8ff"], petals: ["Petals", 25, "", "#ff9ac0"], rainbow: ["Rainbow", 60] };
const WARES = [
  { title: () => `A hat for ${palName()}`, list: HATS, key: k => k, now: () => SAVE.hat, set: k => { SAVE.hat = k; wearHat(); }, pal: true }, { title: () => `A coat for ${palName()}`, list: COATS, key: k => "c:" + k, now: () => SAVE.coat, set: k => { SAVE.coat = k; dressPal(); }, pal: true },
  { title: () => "A trail for Emma, when running", list: TRAILS, key: k => "t:" + k, now: () => SAVE.trail, set: k => { SAVE.trail = k; } },
];
const owns = (W, k) => W.list[k][1] === 0 || SAVE.own.includes(W.key(k)), dressPal = () => { const g = pal.mesh.geometry, [, , , a, b] = COATS[SAVE.coat] || COATS.brown; pal.mesh.geometry = geoOf(q => drawCapy(q, false, false, a, b)); g.dispose(); };
function openShop() {
  if (!ready || busy) return; const D = $("shop"), box = $("shopList"); $("shopPurse").textContent = SAVE.purse; box.replaceChildren();
  for (const W of WARES) { if (W.pal && !SAVE.friend) continue; const h = document.createElement("h3"), l = document.createElement("div"); h.textContent = W.title(); l.className = "wares";
    for (const k in W.list) { const [name, price, note] = W.list[k], own = owns(W, k), on = W.now() === k, b = document.createElement("button"), s = document.createElement("span"); b.className = "key"; b.textContent = name; s.textContent = on ? "On" : own ? "Yours" : price === null ? note : price; s.className = own ? "" : price === null ? "hint" : "cost"; b.append(s); b.setAttribute("aria-pressed", on); b.disabled = !own && (price === null || price > SAVE.purse);
      b.onclick = () => { if (!own) { SAVE.purse -= price; SAVE.own.push(W.key(k)); SFX.buy ? SFX.buy() : SFX.done(); } else SFX.beep(520); W.set(k); store.save(); hud(); openShop(); }; l.append(b); } box.append(h, l); }
  $("shopSay").textContent = SAVE.friend ? "Coins for nice things. That is the whole business." : "Come back with a capybara and I have hats!"; if (!D.open) { held.clear(); D.showModal(); }
}

// ---------- Theo's melody: listen, then play it back on the same four arrows as the dance ----------
const melody = { on: false,
  start(S) { Object.assign(melody, { on: true, S, seq: [], k: 0, say: 0, wait: .7, lives: 3, listen: true }); S.miss = 0; $("dance").classList.add("echo"); $("dance").hidden = false; document.body.classList.add("dancing"); melody.more(); },
  more() { const s = melody.seq, n = Math.max(3, s.length + 1); while (s.length < n) { const l = Math.floor(Math.random() * 4); if (l !== s[s.length - 1] || Math.random() < .25) s.push(l); } $("combo").textContent = "Listen"; },
  light(l, ok = true) { const b = $("lane" + l); b.classList.remove("hit", "bad"); void b.offsetWidth; b.classList.add(ok ? "hit" : "bad"); if (ok) { tone([392, 494, 587, 784][l], .32, { v: .13, wet: .3 }); tone([196, 247, 294, 392][l], .3, { v: .06, type: "sine" }); } else SFX.no(); },
  step(dt) { if (!melody.on || race.t < 0 || !melody.listen || (melody.wait -= dt) > 0) return; const s = melody.seq; if (melody.say < s.length) { melody.light(s[melody.say++]); melody.wait = .56 - s.length * .02; } else { melody.listen = false; melody.k = 0; $("combo").textContent = "Your turn"; } },
  again(s) { Object.assign(melody, { listen: true, say: 0, k: 0, wait: 1.1 }); if (s) $("combo").textContent = s; },
  press(l) { const m = melody, S = m.S; if (m.listen || S.over) return; const ok = l === m.seq[m.k]; m.light(l, ok); if (ok) { if (++m.k < m.seq.length) return; S.n++; if (S.n === 5) S.over = true; else { m.more(); m.again("Yes! Now one more note"); } return; } S.miss++; BUZZ(30); if (S.miss === m.lives) S.over = true; else m.again(`Not quite. Listen again, ${m.lives - S.miss === 1 ? "last try" : "2 tries left"}`); },
  stop() { melody.on = false; $("dance").hidden = true; $("dance").classList.remove("echo"); document.body.classList.remove("dancing"); },
};

// ---------- Hana's karaoke: hold to sing higher, let go to sing lower ----------
const song = { on: false, hold: false, y: .4, notes: [], long: 22,
  start() { const r = mulberry32(Math.floor(Math.random() * 1e6)); let t = 1.6, y = .45; song.notes = []; while (t < song.long - 1) { const d = .7 + r() * .9; y = clamp(y + (r() - .5) * .75, .1, .9); song.notes.push({ a: t, b: t + d, y }); t += d + .22 + r() * .25; } Object.assign(song, { on: true, hold: false, y: .4, in: 0, beat: 0, hum: 0, all: song.notes.reduce((s, n) => s + n.b - n.a, 0) }); $("song").hidden = false; document.body.classList.add("dancing"); act(song.act); },
  act: { label: "Stop", yaw: .1, props: ["mic", "notes"], pose: (P, t, a) => addSing(P, t, a) },
  step(S, dt) {
    const t = race.t, hz = y => 262 * 2 ** (Math.round(y * 14) / 12); song.v = lerp(song.v || 0, song.hold ? 1.05 : -.95, ease(6, dt)); song.y = clamp(song.y + song.v * dt, 0, 1); if (song.y === 0 || song.y === 1) song.v = 0; const n = song.notes.find(n => t >= n.a && t <= n.b), ok = n && Math.abs(n.y - song.y) < .15; if (ok) song.in += dt; S.n = Math.round(song.in / song.all * 100);
    if (n && (song.hum -= dt) < 0) { song.hum = .13; tone(hz(ok ? n.y : song.y), .17, { v: ok ? .1 : .035, type: ok ? "triangle" : "sine", wet: .4 }); } if ((song.beat -= dt) < 0) { song.beat += .5; tone(110, .12, { to: 50, v: .16, type: "sine" }); hiss(.04, .05, 7000, .25); }
    const c = $("songPic"), g = c.getContext("2d"), W = c.width = c.clientWidth * 2, H = c.height = c.clientHeight * 2, Y = y => H - 24 - y * (H - 48), X = s => W * .24 + (s - t) * W / 4.4; g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(W * .24 - 2, 0, 4, H);
    for (const q of song.notes) if (X(q.b) > -20 && X(q.a) < W + 20) { g.fillStyle = q === n && ok ? "#ffc93c" : q.b < t ? "rgba(255,255,255,.25)" : "#ff8fc0"; g.beginPath(); g.roundRect(X(q.a), Y(q.y) - 13, X(q.b) - X(q.a), 26, 13); g.fill(); } g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(W * .24, Y(song.y), ok ? 19 : 14, 0, TAU); g.fill(); if (t >= song.long) return S.n;
  },
  stop() { song.on = song.hold = false; $("song").hidden = true; document.body.classList.remove("dancing"); act(null); },
};

// ---------- the festa: everybody dances, the sky lights up, and the sun rises ----------
const HOORAY = { label: "Dance", yaw: 0, pose: (P, t, a) => { const k = Math.floor(t / 2.4) % 3; P.y += Math.abs(Math.sin(t * 6.4)) * .05 * a; P.hipRoll += .1 * Math.sin(t * 6.4) * a; if (k === 0) addJoy(P, t, a); else addWave(P, t, a, k === 1 ? "L" : "R"); } };
async function startFesta() {
  if (fete.on) return; Object.assign(fete, { on: true, t: 0, step: "speech", all: SAVE.done.length === GOALS.length }); document.body.classList.add("fete"); await travel({ ...PLACES[0], at: [-113, 27.4, Math.PI] }); fold(true); SND.party = true; FESTA.party(true); for (const id in FRIENDS) placeFriend(id);
  TALK.open({ ...whoIs("bia"), x: undefined }, ["Friends! Look up. Emma brought our lights home!", fete.all ? "All twenty-four of them. Music, please, and don't stop till sunrise!" : "Music, please. And nobody goes home before sunrise!"], () => { fete.step = "dance"; fete.t = 0; act(HOORAY); burst(RIG.position.x, RIG.position.z, 200); });
}
function feting(dt) {
  if (!fete.on || busy) return; fete.t += dt; view.touched = performance.now(); if (fete.step !== "speech" && action !== HOORAY) act(HOORAY); if (!calm) view.az = Math.sin(fete.t * .22) * .7; view.el = .2; if ((fete.boom -= dt) < 0 && fete.step !== "speech") { fete.boom = calm ? 1.6 : .55; const a = Math.random() * TAU, C = ["#ffc93c", "#ff6fb5", "#4fb3ff", "#5dcf7a", "#fffdf4"]; FX.firework?.(-113 + Math.sin(a) * 14, 15 + Math.random() * 7, 8 + Math.cos(a) * 9, C[Math.floor(Math.random() * 5)]); }
  if (fete.step !== "dance" || fete.t < 13) return; fete.step = "turn"; $("fade").classList.add("on"); setTimeout(() => { fete.step = "sunrise"; FESTA.party(false); FESTA.night = 0; $("fade").classList.remove("on"); SAVE.festa = fete.all ? 2 : 1; store.save(); setTimeout(theEnd, 3200); }, calm ? 0 : 500);
}
function theEnd() {
  const n = SAVE.done.length, left = GOALS.length - n; $("endTitle").textContent = fete.all ? "Every light is home" : "The lights are home"; $("endText").textContent = "Thank you for this one. I'm Emma, friends call me Leli, and I love a good sunrise.";
  $("endMore").textContent = `${n} lights with the help of ${SAVE.met.length} friends${SAVE.fruit.length ? ` and ${SAVE.fruit.length} yuzu` : ""}.` + (left ? ` ${left} ${left === 1 ? "light is" : "lights are"} still out there, whenever you like.` : " There is nothing left to find, only medals to turn gold."); $("end").showModal();
}
function endFesta() { fete.on = false; fete.step = ""; document.body.classList.remove("fete"); SND.party = false; FESTA.party(false); act(null); hud(); }
async function share(text) { const d = { title: "Emma's world", text, url: "https://jecrs687.github.io/" }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${text} ${d.url}`); tell("Copied"); } } catch (e) { /* closed without sharing */ } }

const FESTACSS = `
#talkPad { position: fixed; inset: 0; z-index: 4; touch-action: none; } #talkBox { position: fixed; z-index: 5; left: 50%; bottom: calc(var(--b) + 6px); transform: translateX(-50%); width: min(560px, calc(100vw - 32px)); min-height: 104px; display: grid; grid-template-columns: 76px 1fr; align-items: center; gap: 2px 14px; padding: 12px 18px 12px 12px; border-radius: 20px; background: var(--paper); pointer-events: none; }
#talkFace { width: 76px; height: 76px; border-radius: 16px; background: #bfe4ef; overflow: hidden; } #talkFace svg { display: block; width: 100%; height: 100%; } #talkName { font: 400 17px/1.2 var(--display); color: var(--ipe); } #talkText { margin: 2px 0 0; min-height: 2.7em; font-size: 17px; line-height: 1.35; font-weight: 700; }
#talkBox:not(.asks)::after { content: ""; position: absolute; right: 16px; bottom: 12px; width: 9px; height: 9px; border: solid var(--ipe); border-width: 0 3px 3px 0; transform: rotate(45deg); animation: nod .7s infinite alternate; } @keyframes nod { to { translate: 0 4px; } } #talkAsk { display: flex; flex-wrap: wrap; gap: 8px; pointer-events: auto; } .asks #talkText { min-height: 0; margin-bottom: 8px; } #talkAsk .key { background: #e6f1ea; } #talkAsk .key:first-child { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
.talking .pad, .talking #stick, .talking .quest, .talking .top, .talking .place, .talking #say, .talking #say2, .talking #tricks, .fete .pad, .fete #stick, .fete #zone, .fete .quest, .fete .top, .fete .place, .fete #say, .fete #say2, .fete #prize { visibility: hidden !important; }
#shop, #end { width: min(620px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 18px; border: 0; border-radius: 20px; background: var(--paper); color: inherit; overflow: auto; overscroll-behavior: contain; } #shop::backdrop, #end::backdrop { background: rgba(10, 30, 38, .45); } #end::backdrop { background: rgba(10, 30, 38, .12); } #shop h2, #end h2 { margin: 0; font: 400 26px/1.15 var(--display); } #shop h3 { margin: 16px 0 8px; font: 700 16px/1.25 var(--body); } #shop p, #end p { margin: 0; max-width: 60ch; } #shop .key { background: #e6f1ea; }
#shopPurse::before, .wares .cost::before { content: ""; display: inline-block; width: 13px; height: 13px; margin-right: 5px; border-radius: 50%; background: radial-gradient(#8a5a10 24%, #f2a71b 27%); vertical-align: -1px; } #shopPurse { margin-left: auto; margin-right: 14px; font-size: 18px; font-variant-numeric: tabular-nums; } .wares { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; } .wares .key { padding: 8px 6px; min-height: 58px; } .wares span { font-size: 14px; font-weight: 500; } #shop .key[aria-pressed="true"] { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); } .wares .key:disabled { opacity: .55; cursor: default; } .wares .hint { font-size: 12.5px; }
#end { margin-bottom: calc(var(--b) + 6px); display: none; gap: 10px; } #end[open] { display: grid; } #endText { font-size: 18px; font-weight: 700; } #end .key { background: #e6f1ea; } #endPlay { background: var(--yuzu) !important; box-shadow: 0 4px 0 var(--yuzu-edge); }
#lanes { background: repeating-linear-gradient(90deg, #171040 0 25%, #221850 25% 50%); } #dance.echo { grid-template-rows: auto auto auto; top: auto; } #dance.echo #lanes { display: none; } #song { position: fixed; inset: 0; z-index: 2; touch-action: none; } #songPic { position: absolute; left: 50%; bottom: calc(var(--b) + 4px); transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); height: min(150px, 30vh); border-radius: 18px; background: #1a1040; }
@media (max-height: 500px) { #talkBox { min-height: 92px; } #end { width: min(400px, 42vw); margin: auto var(--r) var(--b) auto; padding: 14px 16px; gap: 8px; } #end .key { font-size: 14px; padding: 6px 12px; } #endText { font-size: 16px; } }
`;
ON.setup.push(() => {
  const make = (html, tag = "div") => { const e = document.createElement(tag); e.innerHTML = html; $("fade").before(...e.childNodes); }, css = document.createElement("style"); css.textContent = FESTACSS; document.head.append(css);
  make('<div id="talkPad" hidden></div><div id="talkBox" role="dialog" aria-labelledby="talkName" hidden><i id="talkFace"></i><div><b id="talkName"></b><p id="talkText"></p><div id="talkAsk"></div></div></div><div id="song" hidden><canvas id="songPic" aria-label="Hold to sing higher, let go to sing lower"></canvas></div><dialog id="shop" aria-labelledby="shopTitle"><div class="maphead"><h2 id="shopTitle">Nico\'s stall</h2><b id="shopPurse"></b><button class="key" id="shopClose">Close</button></div><p id="shopSay"></p><div id="shopList"></div></dialog><dialog id="end" aria-labelledby="endTitle"><h2 id="endTitle"></h2><p id="endText"></p><p id="endMore"></p><div class="links"><button class="key" id="endPlay">Keep playing</button><a class="key" href="/app.html">Open the website</a><a class="key" href="/film.html">Watch the film</a><button class="key" id="endShare">Share</button></div></dialog>');
  $("talkPad").onpointerdown = e => { e.preventDefault(); TALK.next(); }; $("shopClose").onclick = () => $("shop").close(); $("shop").onclick = e => { if (e.target === $("shop")) $("shop").close(); }; $("endPlay").onclick = () => $("end").close(); $("end").onclose = endFesta; $("endShare").onclick = () => share(`I brought ${SAVE.done.length} of ${GOALS.length} lights home for the festa in Emma's world.`);
  $("song").onpointerdown = e => { e.preventDefault(); song.hold = true; }; for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => { song.hold = false; });
  addEventListener("keydown", e => {
    if (song.on && ["Space", "ArrowUp", "KeyW"].includes(e.code)) { song.hold = true; e.preventDefault(); e.stopImmediatePropagation(); return; } if (!TALK.on) return; const n = "Digit" + (talk.lines[talk.i].a || []).length; e.stopImmediatePropagation();
    if (/^Digit[1-9]$/.test(e.code) && e.code <= n) TALK.next(+e.code[5] - 1); else if (e.code === "Escape") { const q = talk.lines[talk.lines.length - 1]; talk.pick = q.a ? q.a.length - 1 : 0; TALK.close(); } else if (["KeyE", "Space", "Enter"].includes(e.code) && !e.repeat) { if (e.target.closest && e.target.closest("#talkAsk")) return; e.preventDefault(); TALK.next(e.code !== "Space" && talk.lines[talk.i].ask ? 0 : undefined); }
  }, true); addEventListener("keyup", e => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) song.hold = false; }, true);
  ACTS.push(HOORAY, song.act); if (SAVE.coat !== "brown") dressPal(); if (!owns(WARES[0], SAVE.hat)) { SAVE.hat = "yuzu"; wearHat(); }
});
ON.step.push(feting);
