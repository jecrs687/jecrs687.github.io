// How Emma moves: input, walking, jumping, poses and the camera. Loaded after world.js.
"use strict";
// ---------- what the player asks for: keys, thumbs, gamepad ----------
const held = new Set(), stick = { x: 0, y: 0 }, KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
let ready = false, busy = false, shift = false, rotY = 0, heading = 0, speed = 0, phase = 0, walkW = 0, vy = 0, flying = false, air = 0, squash = 0, room = null, walked = 0, PROPS = null, action = null;
const WAVE = { label: "Wave", yaw: 0, pose: (P, t, a) => addWave(P, t, a, "R") }; let spotNow = null;
const open = () => busy || dance.on || $("map").open || $("goals").open;
addEventListener("keydown", e => { if (!ready || open() || e.ctrlKey || e.metaKey || e.altKey) return; const onBtn = e.target.closest("button, a"); if (KEYS[e.code]) { held.add(KEYS[e.code]); e.preventDefault(); } else if (e.code === "Space" && !onBtn) { e.preventDefault(); if (!e.repeat) jump(); } else if ((e.code === "KeyE" || (e.code === "Enter" && !onBtn)) && !e.repeat) doIt(); else if (PAD.key(e)) e.preventDefault(); else if (e.code === "KeyM" && !e.repeat) openMap(); else if (e.code === "KeyR" && !e.repeat) rideIt(); else if (e.code === "KeyG" && !e.repeat) openGoals(); });
addEventListener("keyup", e => { if (KEYS[e.code]) held.delete(KEYS[e.code]); if (e.code === "Space") letGo(); PAD.up(e.code); }); for (const n of ["keydown", "keyup"]) addEventListener(n, e => { shift = e.shiftKey; }); addEventListener("blur", () => { held.clear(); shift = false; letGo(); MV.low = false; for (const b of PAD.all) PAD.up(b.key); });
addEventListener("click", e => { const b = e.target.closest("button"); if (b && e.detail) b.blur(); });
function jump() { if (!ready || open()) return; act(null); if (DRIVE.now) { if (DRIVE.now.jump) DRIVE.now.jump(); return; } MV.held = true; MV.want = .14; }
const letGo = () => { MV.held = false; };
// Run is a switch: tap Run, or touch the stick twice, and Emma runs until she stops. The same button bursts ahead while she runs.
function runOn() { if (MV.run || !ready || open() || DRIVE.now) return; if (action) act(null); MV.run = 1; MV.idle = 0; SFX.run && SFX.run(); FX.kick(2); if (navigator.vibrate && matchMedia("(pointer: coarse)").matches) try { navigator.vibrate(12); } catch {} }
function runKey() { if (DRIVE.now || !ready || open()) return; if (MV.mode === "air" || MV.mode === "glide" || (MV.run && (INP.go || MV.mode === "fly" && MV.idle < .4))) { MV.run = 1; return dash(); } if (MV.run) MV.run = 0; else runOn(); }
const rideIt = () => { if (DRIVE.now || race.on || ["fly", "rail", "zip"].includes(MV.mode)) return; toggleRide(); };
function act(A) { action = A; if (A) { if (A !== WAVE) fold(true); if (PROPS) PROPS.world.rotation.y = facing(); heading = facing() + A.yaw; } label(); }
function doIt() { if (!ready || open()) return; if (action) return act(null); const h = spotNow || WAVE; if (h.run) { h.run(); spotNow = null; return label(); } if (flying) return; if (riding && h !== WAVE) { if (swimming) return; toggleRide(); } act(h); if (h.photo) photo(h); }
function label() { const s = action ? (action === WAVE ? "Wave" : "Stop") : (spotNow || WAVE).label; if ($("doText").textContent !== s) { $("doText").textContent = s; $("doShort").textContent = s === "Take a selfie" ? "Selfie" : s.split(" ")[0]; } $("do").classList.toggle("hot", !!spotNow && !action); }
// gamepad, the usual layout: A jump, X dash, B slide or slam, Y do, LB ride, RB fly, RT sprint, right stick looks
const JOY = { x: 0, y: 0, run: false, was: [] };
function gamepad(dt) {
  const g = JOY.on && [...navigator.getGamepads()].find(Boolean); if (!g) return; const dead = v => (Math.abs(v) < .16 ? 0 : v), b = i => !!g.buttons[i] && g.buttons[i].pressed; JOY.x = dead(g.axes[0]); JOY.y = dead(g.axes[1]); JOY.run = b(7);
  const lx = dead(g.axes[2] || 0), ly = dead(g.axes[3] || 0); if (lx || ly) { view.az -= lx * 2.7 * dt; view.el = clamp(view.el + ly * 1.6 * dt, -.12, 1.15); view.touched = performance.now(); }
  [[0, jump, letGo], [2, dash], [1, () => (dance.on ? endDance(false) : lowDown()), lowUp], [3, doIt], [4, rideIt], [5, flyKey], [10, runKey], [8, () => ($("map").open ? $("map").close() : openMap())], [9, () => ($("goals").open ? $("goals").close() : openGoals())], ...[14, 13, 12, 15].map((i, l) => [i, () => press(l)])].forEach(([i, down, up]) => { const now = b(i); if (now !== !!JOY.was[i]) { if (now) down(); else if (up) up(); } JOY.was[i] = now; });
}
addEventListener("gamepadconnected", () => { JOY.on = true; }); addEventListener("gamepaddisconnected", () => { JOY.on = false; JOY.x = JOY.y = 0; });

// ---------- the buttons under the right thumb: they sit in an arc around Jump and react the moment they are touched ----------
const ICON = { drive: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.6a7.4 7.4 0 0 1 7.2 5.6H4.8A7.4 7.4 0 0 1 12 4.6zM4.7 13l4.9 1.4 1.1 4.9A7.4 7.4 0 0 1 4.7 13zm8.6 6.3 1.1-4.9 4.9-1.4a7.4 7.4 0 0 1-6 6.3z", run: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.9 19.4l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7L8.2 17l-4.9-1-.4 2z", walk: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6z", dash: "M4 5l8 7-8 7zM12 5l8 7-8 7z", low: "M12 20 4 11h4.6V4h6.8v7H20z", fly: "M2 9c4-1 7 0 10 4 3-4 6-5 10-4-2 1-3 2-3.6 4-1 3-3.6 4-6.4 4s-5.4-1-6.4-4C5 11 4 10 2 9z", more: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// slots: across and up from the middle of Jump. Run, Slide, Do and Fly always keep theirs; the others share what is left
const SLOTS = { dash: [-92, -4], low: [-68, 64], do: [2, 92], fly: [-150, 58], b: [-108, 128] };
function press2(el, down, up) {                      // one button, one finger; dragging that finger also turns the camera, so you can hold Jump and look
  let id = null, was = null; el.onpointerdown = e => { if (id !== null) return; id = e.pointerId; was = [e.clientX, e.clientY]; el.setPointerCapture(id); el.classList.add("down"); down(); };
  el.onpointermove = e => { if (e.pointerId !== id || e.pointerType !== "touch") return; look(e.clientX - was[0], e.clientY - was[1], LOOK); was = [e.clientX, e.clientY]; };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if (e.pointerId !== id) return; id = null; el.classList.remove("down"); if (up) up(); };
  el.onclick = e => { if (e.detail === 0) { down(); if (up) up(); } }; el.oncontextmenu = e => e.preventDefault();   // Enter on the keyboard
}
PAD.build = () => {
  const pad = document.querySelector(".pad"), touch = matchMedia("(pointer: coarse)").matches; if (location.hash === "#fly") SKILL.fly = true;
  press2($("jump"), jump, letGo); press2($("do"), doIt); press2($("ride"), rideIt);
  for (const b of PAD.all) { const el = (b.el = document.createElement("button")); el.className = "key" + (b.quiet ? " quiet" : ""); el.id = "pad-" + b.id; el.innerHTML = icon(b.icon || ICON.more) + "<b></b>" + (b.key ? `<kbd aria-hidden="true">${b.key.replace("Key", "")}</kbd>` : ""); el.hidden = true; b.word = el.querySelector("b"); el.pad = b; press2(el, () => { if (!ready || open()) return; b.on = true; if (b.tap) b.tap(); else if (b.down) b.down(); }, () => { if (b.on) { b.on = false; if (b.up) b.up(); } }); pad.append(el); }
  $("pad-dash").insertAdjacentHTML("beforeend", '<svg class="fuel" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><circle id="fuel" cx="32" cy="32" r="29" pathLength="100"/></svg>');
  const at = { "pad-dash": "dash", "pad-low": "low", do: "do", "pad-fly": "fly" }, extra = () => [...PAD.all.filter(b => !at[b.el.id]).map(b => b.el), $("ride")];
  const place = el => { const s = SLOTS[el.slot2]; el.style.setProperty("--x", s[0]); el.style.setProperty("--y", s[1]); }; for (const id in at) { $(id).slot2 = at[id]; place($(id)); }
  const list = extra(), rank = el => (el.pad && el.pad.rank) ?? 5, word = $("jump").querySelector("b"); let turn = 0;
  const show = () => {
    if (turn++ % 3) return;
    for (const b of PAD.all) { const on = !!SKILLED(b) && !(b.when && !b.when()), w = typeof b.text === "function" ? b.text() : b.text, t = b.word; if (t.textContent !== w) { t.textContent = w; if (b.id === "dash" && touch) b.el.querySelector("path").setAttribute("d", w === "Run" || w === "Fast" ? ICON.run : ICON.dash); } if (b.el.hidden === on) b.el.hidden = !on; }
    // at most five round Jump, the lowest rank first; one that stays keeps its place under the thumb. On phones Do only shows when there is something to do
    $("do").hidden = touch && !spotNow && (!action || action === WAVE); let left = touch ? 5 : 6; for (const id in at) if (!$(id).hidden && (touch || id !== "pad-low")) left--; const free = ["b"]; if ($("pad-fly").hidden) free.unshift("fly"); if ($("pad-dash").hidden) free.unshift("dash"); if ($("pad-low").hidden) free.push("low"); if ($("do").hidden) free.push("do"); let n = Math.min(left, free.length);
    list.sort((p, q) => rank(p) - rank(q)); for (const el of list) { const on = !el.hidden && !(el.id === "ride" && (DRIVE.now || MV.rail || MV.mode === "fly")) && n-- > 0; el.classList.toggle("wait", !on); if (on && free.includes(el.slot2)) free.splice(free.indexOf(el.slot2), 1); else el.slot2 = null; }
    for (const el of list) if (!el.slot2 && !el.classList.contains("wait")) { el.slot2 = free.shift(); place(el); } pad.classList.toggle("tall", list.some(el => el.slot2 === "b"));
    const J = MV.mode === "fly" ? "Up" : "Jump"; if (word.textContent !== J) word.textContent = J;
    const how = DRIVE.now ? "drive" : MV.mode === "fly" ? "fly" : MV.run ? "run" : "walk"; if (how !== show.how) { show.how = how; nub.innerHTML = icon(ICON[how]); } const fast = !!MV.run && !DRIVE.now; if (fast !== show.fast) { show.fast = fast; $("stick").classList.toggle("run", fast); $("pad-dash").classList.toggle("lit", fast); $("pad-dash").setAttribute("aria-pressed", fast); } const F = $("pad-fly"), up = MV.mode === "fly", shut = !SKILL.fly; if (up !== show.up || shut !== show.shut) { show.up = up; show.shut = shut; F.classList.toggle("lit", up); F.classList.toggle("shut", shut); }
    const f = Math.round(ENERGY.now / ENERGY.max * 50) * 2; if (f !== show.f) { show.f = f; $("fuel").style.strokeDashoffset = 100 - f; $("pad-dash").classList.toggle("empty", ENERGY.now < DASHCOST); }
  };
  const nub = $("stick").firstElementChild; F0(); ON.step.push(show); railsUp();
};
const F0 = () => { $("pad-fly").dataset.need = FLYAT; };
const SKILLED = b => b.skill === undefined || SKILL[b.skill];
{ // the stick appears wherever the left thumb lands; a short touch and then a second one means run
  const zone = $("zone"), el = $("stick"), nub = el.firstElementChild; let id = null, x0 = 0, y0 = 0, t0 = 0, tap = -1e9, far = 0; const R = 50, DEAD = .14;
  const set = e => { let x = (e.clientX - x0) / R, y = (e.clientY - y0) / R; const m = Math.hypot(x, y); if (m > 1.5) { x0 += (x - x / m * 1.5) * R; y0 += (y - y / m * 1.5) * R; at(); } far = Math.max(far, m); const k = Math.max(1, m), v = clamp((m - DEAD) / (.92 - DEAD), 0, 1) / (m || 1); stick.x = x * v; stick.y = y * v; nub.style.transform = `translate(${x / k * 40}px, ${y / k * 40}px)`; }, at = () => { el.style.transform = `translate(${x0 - home0[0]}px, ${y0 - home0[1]}px)`; }; let home0 = [0, 0];
  zone.onpointerdown = e => { if (id !== null) return; id = e.pointerId; t0 = performance.now(); far = 0; if (t0 - tap < 320) { tap = -1e9; runOn(); } zone.setPointerCapture(id); el.style.transform = ""; const r = el.getBoundingClientRect(); home0 = [r.left + r.width / 2, r.top + r.height / 2]; x0 = clamp(e.clientX, r.width * .4, VW); y0 = clamp(e.clientY, 0, VH - r.height * .4); at(); el.classList.add("on"); set(e); };
  zone.onpointermove = e => { if (e.pointerId === id) set(e); }; zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = e => { if (e.pointerId === id) drop(performance.now()); };
  const drop = now => { if (now - t0 < 240) tap = now; id = null; stick.x = stick.y = 0; nub.style.transform = el.style.transform = ""; el.classList.remove("on"); }; addEventListener("blur", () => id !== null && drop(0)); document.addEventListener("visibilitychange", () => document.hidden && id !== null && drop(0));
}
// the page itself never zooms, whatever two quick taps or two fingers do; the lens over the text on iPhones stays away too
for (const n of ["gesturestart", "gesturechange", "dblclick"]) document.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const el of [canvas, $("zone"), document.querySelector(".pad")]) el.addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
{ let last = -1e9; document.addEventListener("touchend", e => { if (e.timeStamp - last < 350 && e.cancelable && !e.target.closest("button, a, dialog")) e.preventDefault(); last = e.timeStamp; }, { passive: false }); }
const view = { swing: 0, az: 0, el: .3, d: 5.4, now: 5.4, x: 0, y: 0, z: 0, touched: 0 }, fingers = new Map(), zoom = k => { view.d = clamp(view.d * k, 2.2, 11); };
const facing = () => view.az + view.swing;      // where the camera really is, after sliding round a wall
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add("turning"); };
canvas.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY]; view.touched = performance.now(); if (fingers.size === 1) { look(now[0] - was[0], now[1] - was[1], e.pointerType === "touch" ? LOOK : .006); } else if (!INP.go && !MV.held && !DRIVE.now) { const o = [...fingers].find(([k]) => k !== e.pointerId)[1], len = p => Math.hypot(p[0] - o[0], p[1] - o[1]); zoom(len(was) / Math.max(1, len(now))); } fingers.set(e.pointerId, now); };
canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); if (!fingers.size) canvas.classList.remove("turning"); };
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const LOOK = .008, look = (dx, dy, k) => { view.az -= dx * k; view.el = clamp(view.el + dy * k * .7, -.12, 1.15); view.touched = performance.now(); };

// ---------- how Emma moves ----------
// Everything runs in small equal steps, so a slow phone and a fast screen give the same jump.
const WALK = 5, RUN = 9.4, CRUISE = 8.5, SOAR = 15;   // metres a second with the stick all the way out
const G_UP = 18, G_DOWN = 27, G_LAUNCH = 9.8, WATER = -.42, FLOAT = -1.12, DASHCOST = .3, FEET = { x: 0, z: 0 };
const MV = {
  mode: "ground",                                   // ground, slide, air, glide, fly, pound, rail, zip, swim
  vx: 0, vz: 0, held: false, want: 0, low: false,   // speed in metres a second; Jump held; a jump asked for a moment ago; Slide held
  late: 0, sprint: 0, run: 0, idle: 0, wallX: 0, wallZ: 0, wallT: 0, nookX: 0, nookZ: 0, nookT: 0, tap: 0, dashT: 0, dashOff: 0, dbl: false, flip: 0, roll: 0, skid: 0, launched: false, climb: 0, lift: 0, hit: 0, airT: 0, top: 0, from: [0, 0],
  boostT: 0, bank: 0, landing: false, tired: false, wait: 0, slam: 0, mantle: 0, rail: null, s: 0, v: 0, off: 0, safe: null, safeT: 0, next: null, bad: 0, was: [0, 0, 0], vyWas: 0, spWas: 0, edge: 0, dust: 0, told: false, seen: null, beside: 0, tilted: false,
};
const aloft = () => MV.mode !== "ground" && MV.mode !== "slide" && MV.mode !== "swim", setMode = m => { MV.mode = m; flying = aloft(); MV.airT = 0; };
function calmDown() { Object.assign(MV, { mode: "ground", vx: 0, vz: 0, want: 0, low: false, sprint: 0, run: 0, wallT: 0, dashT: 0, flip: 0, roll: 0, skid: 0, climb: 0, lift: 0, landing: false, rail: null, slam: 0, mantle: 0, bank: 0, bad: 0, safe: null, next: null, launched: false, dbl: false }); }
ON.put.push(calmDown);

// the top of anything solid holds Emma: roofs, walls, crates, ceilings of rooms
let sX = 0, sZ = 0, sY = 0, sTop = 0;
const over = s => { const dx = sX - s.x, dz = sZ - s.z; return s.r ? s.r > .3 && dx * dx + dz * dz < s.r * s.r : Math.abs(s.c * dx - s.s * dz) < s.w && Math.abs(s.s * dx + s.c * dz) < s.d; };
const topOf = s => { if (s.y1 > sTop && s.y1 <= sY + .36 && over(s)) sTop = s.y1; }, underOf = s => { if (s.y0 > sY + 1 && s.y0 < sTop && over(s)) sTop = s.y0; };
function standAt(x, z, y) { sX = x; sZ = z; sY = y; sTop = floorAt(x, z, y); solidsNear(x, z, topOf); for (const r of ROOMS) if (r.top + .14 > sTop && r.top <= y + .3) { const dx = x - r.x, dz = z - r.z; if (Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) sTop = r.top + .14; } return sTop; }
function roofOver(x, z, y) { sX = x; sZ = z; sY = y; sTop = room ? room.top : 999; solidsNear(x, z, underOf); return sTop; }
const seaFloor = () => (riding ? SWIM : FLOAT);

// what the buttons do
function dash() {
  if (!ready || open() || DRIVE.now || !SKILL.dash || MV.dashOff > 0 || MV.mode === "rail" || MV.mode === "zip") return; if (ENERGY.now < DASHCOST) { SFX.no(); return; } if (action) act(null);
  ENERGY.now -= DASHCOST; MV.wait = .35; MV.dashOff = .32; const a = INP.go ? heading : rotY, p = RIG.position; (SFX.dash || SFX.boost)(); FX.kick(6); FX.puff(p.x, p.y + .1, p.z, { n: 8, size: .3, up: .6 });
  if (MV.mode === "fly") { MV.boostT = .7; return; } if (MV.mode === "swim") { MV.vx = Math.sin(a) * 7; MV.vz = Math.cos(a) * 7; FX.splash(p.x, WATER, p.z, .5); return; }
  if (MV.mode === "glide" || MV.mode === "pound") setMode("air"); MV.dashT = .2; MV.sprint = 1; MV.skid = 0; const v = Math.max(riding ? 16.5 : 15, speed + 3); MV.vx = Math.sin(a) * v; MV.vz = Math.cos(a) * v; rotY = heading = a; if (flying) MV.vyWas = vy = Math.max(vy, 0);
}
function lowDown() {
  if (!ready || open() || DRIVE.now) return; MV.low = true; if (action) act(null);
  if (MV.mode === "zip" || MV.mode === "rail") return hopOff(0); if ((MV.mode === "air" || MV.mode === "glide") && !riding && RIG.position.y - standAt(RIG.position.x, RIG.position.z, RIG.position.y) > .7) { setMode("pound"); MV.vyWas = vy = 0; MV.vx *= .2; MV.vz *= .2; MV.launched = false; }
}
const lowUp = () => { MV.low = false; };
function flyKey() { if (!ready || open() || DRIVE.now || riding) return; if (!SKILL.fly) { if (!race.on) { SFX.no(); say2(`Flying opens at ${FLYAT} stars. You have ${SAVE.done.length}.`); } return; } if (action) act(null); if (MV.mode === "fly") { MV.landing = !MV.landing; return; } if (ENERGY.now < .1) return SFX.no(); takeOff(); }
function takeOff() { const p = RIG.position, low = !flying; if (MV.mode === "zip" || MV.mode === "rail") hopOff(0); setMode("fly"); MV.landing = MV.tired = MV.launched = false; MV.want = 0; MV.vyWas = vy = Math.max(vy, low ? 8 : 5); SFX.boost(); FX.ring(p.x, p.y + .1, p.z, "#fff3b0"); FX.puff(p.x, p.y, p.z, { n: 10, size: .35, up: 1 }); }
const THUMBS = matchMedia("(pointer: coarse)").matches;
PAD.add({ id: "dash", key: "KeyQ", alt: "KeyK", skill: "dash", icon: ICON.run, text: () => (!THUMBS || MV.mode === "air" || MV.mode === "glide" ? "Dash" : MV.mode === "fly" ? (MV.run ? "Boost" : "Fast") : MV.run && INP.go ? "Dash" : "Run"), when: () => !DRIVE.now, down: dash, tap: () => (THUMBS ? runKey() : dash()) });
PAD.add({ id: "low", key: "KeyC", quiet: true, icon: ICON.low, text: () => (MV.mode === "fly" ? "Down" : flying ? "Slam" : "Slide"), when: () => !DRIVE.now && !swimming && (MV.low || (flying ? !riding && MV.airT > .02 : speed > 5)), down: lowDown, up: lowUp });
PAD.add({ id: "fly", key: "KeyF", icon: ICON.fly, text: () => (MV.mode === "fly" ? "Land" : "Fly"), when: () => !riding && !DRIVE.now && !room && (SKILL.fly || (!race.on && SAVE.done.length > 0)), down: flyKey });

// ---------- jumps ----------
const airborne = () => { MV.from = [RIG.position.x, RIG.position.z]; MV.top = RIG.position.y; };
function tryJump() {
  const p = RIG.position, m = MV.mode; if (m === "pound") return; if (m === "rail" || m === "zip") return hopOff(6.4); if (m === "fly") { MV.want = 0; MV.landing = !SKILL.fly; return; }
  if (m === "swim") { MV.want = 0; setMode("air"); vy = riding ? 6.6 : 6; airborne(); FX.splash(p.x, WATER, p.z, .4); SFX.splash(); return; }
  if (m === "ground" || m === "slide" || MV.late > 0) { MV.want = 0; const high = MV.slam > 0 ? 1.35 : 1; setMode("air"); vy = (riding ? 7.7 : 7) * high + Math.max(0, MV.climb) * .35; MV.late = 0; MV.dbl = MV.launched = false; MV.lift = 0; airborne(); squash = -.6; if (high > 1) MV.flip = .5; SFX.jump(); FX.puff(p.x, p.y + .05, p.z, { n: 4, size: .22, up: .3 }); return; }
  if (riding) return; if (SKILL.fly && ENERGY.now > .1) return takeOff();   // once Emma can fly, Jump twice is all it takes
  if (SKILL.double && !MV.dbl) { if (vy < -2 && p.y - standAt(p.x, p.z, p.y) < .5) return; MV.want = 0; MV.dbl = true; MV.launched = false; if (m === "glide") setMode("air"); vy = 6.7; MV.flip = .46; squash = -.5; (SFX.double || SFX.jump)(); FX.ring(p.x, p.y, p.z, "#fffdf4"); COMBO.add("Flip", 20); if (INP.go) { const v = Math.max(speed, 5 * INP.push); MV.vx = lerp(MV.vx, Math.sin(heading) * v, .7); MV.vz = lerp(MV.vz, Math.cos(heading) * v, .7); } return; }
}
function landed(p, fl) {
  const hit = (MV.hit = -vy), far = Math.hypot(p.x - MV.from[0], p.z - MV.from[1]), was = MV.mode; MV.lift = clamp(p.y - fl, -.5, 0); p.y = fl; vy = 0; MV.dbl = MV.launched = MV.landing = false; MV.flip = 0; squash = clamp(hit / 9, .25, 1.2); setMode("ground"); MV.climb = 0; SFX.land(); FX.puff(p.x, p.y + .05, p.z, { n: Math.min(12, 2 + hit | 0), size: .25 + hit * .012, up: .4 });
  if (was === "pound") { MV.slam = .35; MV.vx = MV.vz = 0; TOYS.blast(p.x, p.y, p.z, 2.6, 6); FX.ring(p.x, p.y + .08, p.z, "#ffc93c"); FX.shake(.45); COMBO.add("Slam", 50); return; }
  if (hit > 13 && INP.go && !riding) { MV.roll = .42; FX.shake(.12); } if (far > 9 && was === "air") COMBO.add("Long jump", 80);
}

// ---------- rails and zip lines ----------
const LINES = []; const HANG = 1.42;
function railsUp() {                                 // measure and draw what the other files put in RAILS; pieces go in the chunks, so they come and go with the rest
  for (const r of RAILS.slice(LINES.length)) {
    const L = [0], P = r.pts; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const zip = r.kind === "zip", len = L[L.length - 1], o = { P, L, len, zip, box: [0, 1, 2].map(k => [Math.min(...P.map(q => q[k])) - 1.5, Math.max(...P.map(q => q[k])) + 2]) }; LINES.push(o);
    const n = Math.max(1, Math.ceil(len / 5)), rad = zip ? .028 : .05, col = zip ? "#3b3f4c" : "#ffc93c";
    for (let i = 0; i < n; i++) { const cuts = [len * i / n, ...L.filter(v => v > len * i / n + .01 && v < len * (i + 1) / n - .01), len * (i + 1) / n].map(s => onLine(o, s)), a = cuts[0], d = cuts.map(q => [q[0] - a[0], q[1] - a[1] - (zip ? 0 : rad), q[2] - a[2]]), draw = k => M => { for (let j = 1; j < d.length; j++) M.beam(d[j - 1], d[j], rad * k, col, zip ? {} : { glow: NIGHT }); }; W3D.put(a[0], a[2], draw(1), draw(zip ? 1.6 : 1.2), { y: a[1] }); }
    for (const s of zip ? [0, len] : Array.from({ length: Math.max(2, Math.round(len / 3.2) + 1) }, (_, i, m = Math.max(2, Math.round(len / 3.2) + 1)) => len * i / (m - 1))) { const [x, y, z] = onLine(o, s), g = Math.max(standAt(x, z, y - .3), -2.5), h = y - g; if (h > .15 && h < 4.2) { const post = M => { M.cyl(zip ? .09 : .045, zip ? .07 : .04, h + (zip ? .15 : -.03), 6, zip ? "#8a5f36" : "#fffdf4"); if (zip) M.blob(.12, .12, .12, "#ffc93c", 0, h + .15, 0, { rough: .03 }); }; W3D.put(x, z, post, null, { y: g }); } }
  }
}
function onLine(o, s) { s = clamp(s, 0, o.len); let i = 1; while (i < o.L.length - 1 && o.L[i] < s) i++; const a = o.P[i - 1], b = o.P[i], u = (s - o.L[i - 1]) / (o.L[i] - o.L[i - 1] || 1), l = o.L[i] - o.L[i - 1] || 1; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), (b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }
function grab(p, walk) {                             // near enough to a line in the air, or running along the start of one: snap on
  for (const o of LINES) {
    const Y = p.y + (o.zip ? HANG : 0), B = o.box; if (p.x < B[0][0] || p.x > B[0][1] || Y < B[1][0] || Y > B[1][1] || p.z < B[2][0] || p.z > B[2][1] || (!o.zip && vy > 2.5) || (walk && o.zip)) continue; let best = walk ? .4 : o.zip ? 1.1 : .72, at = -1;
    for (let i = 1; i < o.P.length; i++) { const a = o.P[i - 1], b = o.P[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], u = clamp(((p.x - a[0]) * dx + (Y - a[1]) * dy + (p.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), d = Math.hypot(a[0] + dx * u - p.x, (a[1] + dy * u - Y) * 1.1, a[2] + dz * u - p.z); if (d < best) { best = d; at = lerp(o.L[i - 1], o.L[i], u); } }
    if (at < 0) continue; const q = onLine(o, at), face = MV.vx * q[3] + MV.vz * q[5]; if (walk && Math.abs(face) < speed * .85) continue; const down = o.zip && Math.abs(q[4]) > .06 && speed < 7; let dir = down ? (q[4] < 0 ? 1 : -1) : (face || Math.sin(rotY) * q[3] + Math.cos(rotY) * q[5]) >= 0 ? 1 : -1; if (at < .5) dir = 1; if (at > o.len - .5) dir = -1;
    MV.rail = o; MV.s = at; MV.v = dir * Math.max(o.zip ? 5 : 7, Math.abs(face)); MV.lift = clamp(Y - q[1], -1, 1); MV.dbl = MV.launched = false; MV.flip = 0; MV.want = 0; MV.airT = 0; MV.from = [p.x, p.z]; setMode(o.zip ? "zip" : "rail"); if (o.zip) SFX.boost(); else SFX.kick(); FX.spark(q[0], q[1], q[2], "#ffc93c", 6); return true;
  } return false;
}
function hopOff(up) { const p = RIG.position, o = MV.rail, d = Math.abs(MV.v); if (!o) return; const m = Math.round(Math.hypot(p.x - MV.from[0], p.z - MV.from[1])); if (m > 3) COMBO.add(o.zip ? "Zip line" : "Grind", 10 * m); MV.rail = null; MV.off = .3; MV.want = 0; setMode("air"); airborne(); MV.vyWas = vy = up + clamp(vy * .4, -1, 4); MV.vx = Math.sin(rotY) * d; MV.vz = Math.cos(rotY) * d; if (up > 3) { SFX.jump(); squash = -.5; } }
function ride1(h, p) {
  const o = MV.rail, dir = Math.sign(MV.v); let v = Math.abs(MV.v); MV.s += MV.v * h; const q = onLine(o, MV.s), slope = q[4] * dir; v += (-slope * 15 - (v > 10 ? (v - 10) * .5 : 0)) * h; v = clamp(v, o.zip ? 5 : 6.5, 19); MV.v = dir * v; p.x = q[0]; p.y = q[1] - (o.zip ? HANG : 0); p.z = q[2]; vy = slope * v; MV.vx = q[3] * MV.v; MV.vz = q[5] * MV.v; rotY = Math.atan2(MV.vx, MV.vz); if (!INP.go) heading = rotY; if (MV.s <= 0 || MV.s >= o.len) hopOff(o.zip ? 2.5 : 3.6);
}

// ---------- one small step ----------
const inWind = p => { for (const w of WINDS) if (p.y < w.top && !(p.y < w.y - 1) && (p.x - w.x) ** 2 + (p.z - w.z) ** 2 < w.r * w.r) return w; return null; };
function steer(h, rate, wish) { const sp = Math.hypot(MV.vx, MV.vz), a = Math.atan2(MV.vx, MV.vz), d = turnTo(a, wish), k = clamp(d, -rate * h, rate * h); MV.vx = Math.sin(a + k) * sp; MV.vz = Math.cos(a + k) * sp; return k / h; }
const setSpeed = v => { const sp = Math.hypot(MV.vx, MV.vz); if (sp > .01) { MV.vx *= v / sp; MV.vz *= v / sp; } else { MV.vx = Math.sin(rotY) * v; MV.vz = Math.cos(rotY) * v; } };
function step1(h, p) {
  const m = MV.mode; if (m === "rail" || m === "zip") return ride1(h, p); let sp = Math.hypot(MV.vx, MV.vz), g = 0; const go = INP.go, wx = Math.sin(heading), wz = Math.cos(heading), old = p.y;
  // --- along the ground
  if (m === "ground") {
    const slope = p.y - groundH(p.x, p.z) < .05 && sp > .5 ? (groundH(p.x + MV.vx / sp * .5, p.z + MV.vz / sp * .5) - groundH(p.x - MV.vx / sp * .5, p.z - MV.vz / sp * .5)) : 0, hill = clamp(1 - slope * .55, .65, 1.3), wade = !riding && p.y < WATER - .25 ? .6 : 1;
    const k = held.size ? 1 : INP.push; let top = lerp(riding ? 6.2 : WALK, riding ? 12 : RUN, MV.sprint) * Math.max(.22, k) * hill * wade * (boost > 0 ? 1.5 : 1), wish = heading;
    if (MV.wallT > 0) { MV.wallT -= h; const into = -(wx * MV.wallX + wz * MV.wallZ); if (go && into > 0) { const tx = wx + MV.wallX * into, tz = wz + MV.wallZ * into, l = Math.hypot(tx, tz); if (MV.nookT > 0 && tx * MV.nookX + tz * MV.nookZ < -.04) { top = 0; setSpeed(0); } else if (l > .16) { wish = Math.atan2(tx, tz); top *= lerp(.5, 1, Math.min(1, l * 1.25)); } else top = Math.min(top, 1.2); } }   // against a wall: run along it
    if (MV.dashT > 0) { MV.dashT -= h; if (MV.dashT <= 0) { if (slope < -.16 && !riding) setMode("slide"); else setSpeed(Math.min(sp, riding ? 13 : 11.5)); } }
    else if (go) {
      const along = MV.vx * wx + MV.vz * wz; if (MV.skid <= 0 && sp > 5.6 && along < -.5 * sp && MV.wallT <= 0) { MV.skid = .4; SFX.land(); }
      if (MV.skid > 0) { MV.skid -= h; setSpeed(Math.max(0, sp - 30 * h)); if (sp < 1.2) { MV.skid = 0; rotY = heading; MV.vx = wx * 3; MV.vz = wz * 3; } }
      else {                                          // turn the speed instead of losing it: quick on the spot, a wider curve at a run
        const from = sp > .4 ? Math.atan2(MV.vx, MV.vz) : wish, d = turnTo(from, wish), rate = lerp(26, riding ? 6.5 : 9, clamp(sp / 9, 0, 1)), a = from + clamp(d, -rate * h, rate * h), most = top * lerp(1, .72, clamp(Math.abs(d) / 1.5, 0, 1));
        const f = sp < most ? Math.min(most, sp + lerp(34, riding ? 9 : 12, clamp(sp / most, 0, 1)) * h) : Math.max(most, sp - (slope < -.1 ? 1.5 : 9) * h); MV.vx = Math.sin(a) * f; MV.vz = Math.cos(a) * f; }
    } else { MV.skid = 0; setSpeed(Math.max(0, sp * Math.exp(-3.5 * h) - 17 * h)); }
    if (MV.low && !riding && sp > 4 && MV.skid <= 0) { setMode("slide"); if (MV.dashT <= 0) setSpeed(Math.min(sp + 1.5, 13)); MV.dashT = 0; SFX.boost(); }
    if ((go || action) && MV.skid <= 0) rotY += turnTo(rotY, action ? heading : wish) * ease(16, h);   // also turns to face the camera for a wave or a selfie
  } else if (m === "slide") {                       // sitting down: hills pull, turning is slow
    const e = .4, gx = (groundH(p.x + e, p.z) - groundH(p.x - e, p.z)) / (2 * e), gz = (groundH(p.x, p.z + e) - groundH(p.x, p.z - e)) / (2 * e), on = p.y - groundH(p.x, p.z) < .1 ? 1 : 0; MV.vx -= gx * 17 * h * on; MV.vz -= gz * 17 * h * on; sp = Math.hypot(MV.vx, MV.vz); setSpeed(clamp(sp - 2.4 * h, 0, 17)); if (go) steer(h, 1.7, heading); rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(10, h);
    const down = sp > .1 ? (gx * MV.vx + gz * MV.vz) / sp * on : 0; if (sp < 2 || (!MV.low && down > -.14)) { setMode("ground"); MV.sprint = 1; }
  } else if (m === "swim") {
    const top = riding ? 6.2 : 3.2, k = ease(3, h), t = go ? top * INP.push : 0; MV.vx += (wx * t - MV.vx) * k; MV.vz += (wz * t - MV.vz) * k; if (sp > .3) rotY += turnTo(rotY, go ? heading : rotY) * ease(6, h);
  } else if (m === "air") {
    if (MV.dashT > 0) { MV.dashT -= h; vy = Math.max(vy, 0); if (MV.dashT <= 0) setSpeed(Math.min(sp, 11.5)); }
    else {
      const lim = Math.max(sp, lerp(riding ? 6.2 : WALK, riding ? 11 : 8, MV.sprint) * INP.push); if (go) { MV.vx += wx * 20 * h; MV.vz += wz * 20 * h; const n = Math.hypot(MV.vx, MV.vz); if (n > lim) setSpeed(lim); } else setSpeed(sp * Math.exp(-.7 * h));
      g = MV.launched && vy > 0 ? G_LAUNCH : vy > 0 ? (MV.held || MV.dbl ? G_UP : 46) : G_DOWN; if (vy < 1.6 && vy > -1.6 && !MV.launched) g *= .72;   // a little time to hang at the top
      if (go) rotY += turnTo(rotY, heading) * ease(8, h); if (MV.held && SKILL.glide && !riding && vy < -1.2 && MV.airT > .22 && MV.flip <= 0) { setMode("glide"); MV.launched = false; }
    }
  } else if (m === "glide") {
    if (!MV.held) setMode("air"); const w = inWind(p), turn = go ? steer(h, 2.7, heading) : 0; sp += ((w && !go ? .8 : Math.max(6.5, Math.min(sp, 11)) + (go ? 1.2 : 0)) - sp) * ease(w && !go ? 4 : 1.6, h); setSpeed(sp); if (w && !go) { MV.vx += (w.x - p.x) * 2 * h; MV.vz += (w.z - p.z) * 2 * h; } vy += ((w ? w.up : -1.7) - vy) * ease(w ? 2.4 : 5, h); rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(8, h); MV.bank += (clamp(-turn * .22, -.6, .6) - MV.bank) * ease(6, h); if (w) refuel(h * .5);
  } else if (m === "pound") { if (MV.airT < .2) vy = 0; else { vy = Math.max(-26, vy - 150 * h); if (vy > -14) vy = -14; } }
  else if (m === "fly") {
    if (!SKILL.fly) MV.landing = true;   // the skill ran out: settle down gently
    const w = inWind(p), dive = MV.low, up = MV.held && !MV.landing && !MV.tired; let want = MV.boostT > 0 ? 22 : go ? lerp(CRUISE, SOAR, MV.sprint) * Math.max(.3, INP.push) : 0; MV.boostT -= h; const turn = go && sp > .5 ? steer(h, lerp(4.2, 2.3, clamp(sp / 16, 0, 1)), heading) : 0;
    const swoop = dive && MV.sprint > .5 && go; if (swoop) want = 24; if (sp < want) sp = Math.min(want, sp + (swoop ? 13 : MV.boostT > 0 ? 40 : 18) * h); else sp -= (sp - want) * ease(go ? .9 : 3.6, h); if (sp < .6 && go) { MV.vx = wx * .6; MV.vz = wz * .6; sp = .7; }
    let rise = up ? 7.5 + Math.max(0, sp - 12) * 1.1 : dive ? (swoop ? -13 : -7) : MV.landing ? -5.5 : MV.tired ? -3 : w ? w.up : !go && MV.airT > 1 && p.y - standAt(p.x, p.z, p.y) < .9 ? -1.5 : 0; if (up && sp > 13) sp -= 7 * h; if (p.y > 33) rise = Math.min(rise, (36 - p.y) * 1.5); vy += (rise - vy) * ease(dive || up ? 3.2 : 2.2, h); setSpeed(sp);
    rotY += turnTo(rotY, sp > 1.5 ? Math.atan2(MV.vx, MV.vz) : heading) * ease(8, h); MV.bank += (clamp(-turn * .3, -.85, .85) - MV.bank) * ease(5, h);
    if (w) refuel(h * .6); else ENERGY.now = Math.max(0, ENERGY.now - (dive ? .012 : MV.boostT > 0 || MV.sprint > .5 ? .04 : .022) * h); if (ENERGY.now <= 0 && !MV.tired) { MV.tired = true; say2("Out of breath. Land to rest, or fly through coins."); }
  }
  if (MV.bank && m !== "fly" && m !== "glide") MV.bank *= 1 - ease(8, h);
  if (MV.mantle > 0) { MV.mantle -= h; if (go && p.y > MV.edge - .34) { const f = MV.vx * wx + MV.vz * wz; if (f < 3) { MV.vx = wx * 3; MV.vz = wz * 3; } } }
  // --- sideways, sliding along walls
  sp = Math.hypot(MV.vx, MV.vz); if (sp > .01 || MV.nookT > 0) {
    const q = FEET, x1 = p.x + MV.vx * h, z1 = p.z + MV.vz * h, wide = riding ? .32 : .24; q.x = x1; q.z = z1; pushOut(q, p.y, wide); pushOut(q, p.y, wide); if (p.y - groundH(p.x, p.z) < 1.4) shoveCars(q, wide);
    fence(q); const ox = q.x - x1, oz = q.z - z1, o = Math.hypot(ox, oz); if (o > 1e-5) {
      const nx = ox / o, nz = oz / o, into = MV.vx * nx + MV.vz * nz; if (into < 0) { MV.vx -= nx * into; MV.vz -= nz * into; if (MV.wallT > 0 && nx * MV.wallX + nz * MV.wallZ < .9) { MV.nookX = MV.wallX; MV.nookZ = MV.wallZ; MV.nookT = .12; } MV.wallX = nx; MV.wallZ = nz; MV.wallT = .07; if (into < -7 && MV.dashT > 0) { MV.dashT = 0; FX.shake(.15); SFX.kick(); } }
      if (flying && go && m !== "pound" && MV.mantle <= 0 && vy < 5) { const ax = p.x - nx * .5, az = p.z - nz * .5, f = standAt(ax, az, p.y + .6); if (f > p.y + .3 && f < p.y + .97) { q.x = ax; q.z = az; pushOut(q, f, wide * .5); const free = Math.hypot(q.x - ax, q.z - az) < .1; q.x = x1 + ox; q.z = z1 + oz; if (free) { MV.mantle = .4; MV.edge = f; if (m !== "fly") { setMode("air"); vy = Math.max(vy, Math.sqrt(2 * G_UP * (f - p.y + .12))); MV.dbl = true; MV.launched = true; } else vy = 5; } } }   // a ledge at chest height: climb it
      if (o > .5) MV.bad += h * 4; }
    walked += Math.hypot(q.x - p.x, q.z - p.z); p.x = q.x; p.z = q.z;
  }
  // --- up and down
  let fl = standAt(p.x, p.z, p.y); const sea = seaFloor(), wet = fl < sea + (riding ? .1 : 0); if (wet) fl = sea;
  if (aloft()) {
    MV.airT += h; const y0 = p.y; p.y += vy * h - g * h * h / 2; vy -= g * h; if (vy < -30) vy = -30; if (vy > 0) { const c = roofOver(p.x, p.z, y0); if (p.y > c - 1.08) { p.y = Math.max(y0, c - 1.08); vy = 0; } } MV.top = Math.max(MV.top, p.y);
    if (MV.mode === "fly") { const skim = (wet ? WATER : fl) + .4; if (p.y < skim && !MV.low && !MV.landing && !MV.tired && (INP.go || MV.airT < .5)) { p.y += (skim - p.y) * ease(12, h); vy = Math.max(vy, 0); if (wet && sp > 8) FX.splash(p.x, WATER, p.z, .12); } }
    if (p.y <= fl && vy <= .01) { if (wet) splashDown(p); else landed(p, fl); } else if (MV.off <= 0 && LINES.length && !riding && (m === "air" || m === "glide")) grab(p);
  } else if (sp > 4 && MV.off <= 0 && LINES.length && !riding && MV.mode === "ground" && grab(p, true)) return;
  else if (wet) {
    if (MV.mode !== "swim") { setMode("swim"); vy = 0; FX.splash(p.x, WATER, p.z, .4); SFX.splash(); } vy += ((sea - p.y) * 45 - vy * 6) * h; p.y += vy * h; const d = landDist(p.x, p.z), far = riding ? 40 : 9;   // too far out: a gentle current brings Emma back
    if (d < -far + 1) { const gx = landDist(p.x + 1, p.z) - landDist(p.x - 1, p.z), gz = landDist(p.x, p.z + 1) - landDist(p.x, p.z - 1), l = Math.hypot(gx, gz) || 1, pull = clamp((-far + 1 - d) * 3, 0, riding ? 7 : 4); p.x += gx / l * pull * h; p.z += gz / l * pull * h; if (d < -far - 1 && !riding && !MV.told) { MV.told = true; say2(SAVE.friend ? "That's far to swim. Your capybara can take you." : "That's far to swim. A capybara could do it."); } }
  } else {
    if (MV.mode === "swim") { setMode("ground"); vy = 0; } const drop = p.y - fl; if (drop > .34) { setMode("air"); vy = Math.min(0, MV.climb); MV.late = .12; MV.launched = false; airborne(); }
    else { const rate = -drop / h, bare = fl - groundH(p.x, p.z) < .03; if (bare && sp > 7 && MV.climb > 1.7 && rate < MV.climb - 2.2 && MV.mode !== "swim") { vy = MV.climb * .95 + 1; setMode("air"); MV.launched = true; MV.late = .1; airborne(); } else { if (Math.abs(drop) > .05 + sp * h * 1.2) MV.lift = clamp(MV.lift + drop, -.5, .5); p.y = fl; MV.climb = bare ? lerp(MV.climb, clamp(rate, -9, 9), ease(16, h)) : 0; } }
  }
}
function splashDown(p) { const hit = -vy; FX.splash(p.x, WATER, p.z, clamp(hit / 14, .3, 1)); SFX.splash(); MV.vx *= .5; MV.vz *= .5; setMode("swim"); vy = -Math.min(5, hit * .4); MV.dbl = MV.launched = MV.landing = MV.tired = false; MV.dashT = MV.flip = 0; p.y = seaFloor(); }
function shoveCars(q, wide) { for (const c of CARS) if (c.x !== undefined && Math.abs(c.x - q.x) < 5 && Math.abs(c.z - q.z) < 5) for (const s of c.model === "bus" ? [-1.9, 0, 1.9] : [-.65, .65]) { const cx = c.x + Math.sin(c.ry) * s, cz = c.z + Math.cos(c.ry) * s, d = Math.hypot(q.x - cx, q.z - cz) || 1, r = (c.model === "bus" ? 1.2 : .85) + wide; if (d < r) { q.x = cx + (q.x - cx) / d * r; q.z = cz + (q.z - cz) / d * r; } } }
const fence = q => { q.x = clamp(q.x, BOUND.x0 + 6, BOUND.x0 + BOUND.w - 6); q.z = clamp(q.z, BOUND.z0 + 4, BOUND.z0 + BOUND.d - 4); };   // the edge of the map
const refuel = v => { ENERGY.now = Math.min(ENERGY.max, ENERGY.now + v); if (ENERGY.now > .25) MV.tired = false; };

// ---------- every frame ----------
function move(dt) {
  gamepad(dt); const p = RIG.position; let x = stick.x || JOY.x, y = stick.y || JOY.y; if (held.size) { x = held.has("right") - held.has("left"); y = held.has("down") - held.has("up"); } const still = open() || (race.on && race.t < 0); if (still) { x = y = 0; MV.want = 0; MV.held = false; }
  const push = Math.min(1, Math.hypot(x, y)), go = push > .12, began = go && !INP.go, now = performance.now(); if (began && held.size) { if (now - MV.tap < 300) runOn(); MV.tap = now; }   // a direction key twice: run
  Object.assign(INP, { x, y, push, go, run: !!MV.run || JOY.run || (held.size > 0 && shift) }); if (go || still || !["ground", "slide", "swim", "fly"].includes(MV.mode)) { if (go) MV.idle = 0; } else if ((MV.idle += dt) > (MV.ran ? .4 : 5)) MV.run = 0; if (!MV.run) MV.ran = false; else if (go) MV.ran = true;   // stopping ends a run; asked for while standing, it waits for the first step
  if (go && action) act(null); if (DRIVE.now) { DRIVE.now.move(dt, INP); Object.assign(MV, { mode: "ground", vx: Math.sin(rotY) * speed, vz: Math.cos(rotY) * speed, rail: null, climb: 0, bank: 0, lift: 0, dashT: 0, skid: 0, flip: 0, roll: 0, want: 0, low: false, spWas: NaN }); refuel(dt * .75); return around(); }
  if (go) { const c = Math.cos(facing()), s = Math.sin(facing()); heading = Math.atan2(x * c + y * s, -x * s + y * c); }
  // another file moved or launched Emma: go along with it
  if (speed !== MV.spWas) { MV.vx = Math.sin(rotY) * speed; MV.vz = Math.cos(rotY) * speed; if (!speed) MV.sprint = MV.dashT = 0; } if (flying !== aloft() || (flying && vy !== MV.vyWas)) { if (flying) { setMode("air"); MV.rail = null; MV.launched = vy > 0; MV.dbl = false; airborne(); } else { MV.rail = null; setMode("ground"); vy = 0; } } if (riding && !["ground", "air", "swim"].includes(MV.mode)) { MV.rail = null; setMode(aloft() ? "air" : "ground"); }
  if (go && INP.run) MV.sprint = Math.min(1, MV.sprint + dt * 4.5); else if (MV.dashT <= 0 && (!flying || MV.mode === "fly")) MV.sprint = Math.max(0, MV.sprint - dt * (go ? 2.2 : 5));
  if (TOYS.load > 0 && MV.dashT <= 0 && !flying) { const k = Math.exp(-1.5 * Math.min(4, TOYS.load) * dt); MV.vx *= k; MV.vz *= k; } TOYS.load = 0;   // heavy things push back
  const n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { if (MV.want > 0) { MV.want -= h; tryJump(); } for (const k of ["late", "dashOff", "off", "slam", "nookT"]) if (MV[k] > 0) MV[k] -= h; step1(h, p); }
  // breath comes back on the ground, and over coins
  if (MV.wait > 0) MV.wait -= dt; else if (!flying) refuel(dt * .75); if (flying) for (const c of COINS) if (Math.abs(c[0] - p.x) < 1.3 && Math.abs(c[2] - p.z) < 1.3 && Math.abs(c[1] - p.y - .6) < 1.5) { refuel(dt * 1.6); break; }
  speed = Math.hypot(MV.vx, MV.vz); if (speed < .02) speed = MV.vx = MV.vz = 0; flying = aloft(); swimming = MV.mode === "swim"; MV.spWas = speed; MV.vyWas = vy; rescue(dt, p);
  if (MV.dashT > 0) TOYS.push(p.x, p.y + .5, p.z, .6, MV.vx * 1.3, MV.vz * 1.3, 2.5); else TOYS.push(p.x, p.y + .5, p.z, riding ? .5 : MV.mode === "slide" || MV.mode === "fly" ? .5 : .36, MV.vx, MV.vz, vy);
  if (MV.rail && SFX.grind) SFX.grind(clamp(speed / 18, 0, 1));
  if (MV.dashT > 0 || (MV.mode === "fly" && speed > 14)) FX.trail(p.x, p.y + .6, p.z, "#fff3b0"); if (MV.mode === "rail") { FX.spark(p.x, p.y, p.z, "#ffc93c", 1); FX.trail(p.x, p.y + .1, p.z, "#ffc93c"); } if ((MV.skid > 0 || MV.mode === "slide") && (MV.dust += dt) > .06) { MV.dust = 0; FX.puff(p.x + Math.sin(rotY) * .2, p.y + .05, p.z + Math.cos(rotY) * .2, { n: 2, size: .25, up: .5 }); }
  // the camera drifts round behind Emma while running
  if (go && !fingers.size && now - view.touched > 800 && MV.skid <= 0) { const d = turnTo(view.az, (flying ? rotY : heading) + Math.PI); view.az += d * ease((MV.mode === "fly" || MV.mode === "glide" ? 1.5 : .7 + speed * .06) * (Math.abs(d) < 2.4 ? 1 : .45), dt); } else if (MV.rail && now - view.touched > 800) view.az += turnTo(view.az, rotY + Math.PI) * ease(1.6, dt);
  const v = flying ? speed * .5 : speed; walkW = clamp(v / 1.2, 0, 1); phase += dt * (v < 2 ? v * 7.2 : 14.4 + (v - 2) * 1.3) * (riding ? .6 : 1); air += ((flying ? 1 : 0) - air) * ease(14, dt); squash *= 1 - ease(9, dt); MV.lift *= 1 - ease(17, dt); MV.flip = Math.max(0, MV.flip - dt); MV.roll = Math.max(0, MV.roll - dt);
  if (VW < 700 && speed > 4 && here !== MV.seen) { MV.seen = here; fold(true); }   // on a narrow screen the place card would cover Emma
  around();
}
// the capybara runs next to Emma, not in front of the camera
ON.step.push(dt => { MV.beside += ((SAVE.friend && !riding && !action && !dance.on ? 1 : 0) - MV.beside) * ease(4, dt); MV.side = (MV.side ?? rotY) + turnTo(MV.side ?? rotY, rotY) * ease(3, dt); if (MV.beside < .01) return; const m = pal.mesh, q = { x: m.position.x + Math.cos(MV.side) * 1.15 * MV.beside, z: m.position.z - Math.sin(MV.side) * 1.15 * MV.beside }; pushOut(q, pal.y, .3); m.position.x = q.x; m.position.z = q.z; m.position.y = Math.max(m.position.y, floorAt(q.x, q.z, pal.y + .3)); });
function rescue(dt, p) {                             // never stuck: back to the last good spot when inside something, under the ground or hanging in the air
  if (!Number.isFinite(p.x + p.y + p.z + vy)) { p.set(...(MV.safe || [PLACES[0].at[0], 2, PLACES[0].at[1]])); calmDown(); vy = 0; speed = 0; return; }
  FEET.x = p.x; FEET.z = p.z; pushOut(FEET, p.y, .2); const inside = Math.hypot(FEET.x - p.x, FEET.z - p.z) > .06, under = p.y < groundH(p.x, p.z) - .6, hung = MV.mode === "air" && Math.abs(p.y - MV.was[1]) < .001 && Math.hypot(p.x - MV.was[0], p.z - MV.was[2]) < .001; MV.was[0] = p.x; MV.was[1] = p.y; MV.was[2] = p.z; MV.bad = inside || under || hung ? MV.bad + dt : Math.max(0, MV.bad - dt * 2);
  if (!flying && !swimming && !inside && !under && (MV.safeT -= dt) < 0) { MV.safeT = .6; MV.safe = MV.next || [p.x, p.y, p.z]; MV.next = [p.x, p.y, p.z]; }
  if (MV.bad > .7 && MV.safe) { const s = MV.safe; FX.puff(p.x, p.y + .5, p.z, { n: 10, color: "#fffdf4", size: .4, up: 1 }); calmDown(); MV.safe = s; MV.next = s; p.set(...s); vy = 0; speed = MV.spWas = 0; flying = false; }
}
function around() {                                 // what is close: the room Emma is in and the nearest thing to do
  const p = RIG.position;
  room = null; for (const r of ROOMS) { const dx = p.x - r.x, dz = p.z - r.z; if (p.y < r.top - .4 && Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) room = r; }
  let hot = null, near = 9; if (!flying && !race.on) for (const h of HOT) { const d = Math.hypot(p.x - h.x, p.z - h.z) / h.r - (h.run ? .6 : 0); if (d < (h.run ? .4 : 1) && d < near && (!h.when || h.when())) { hot = h; near = d; } } if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.05 && Math.abs(ball.y - p.y) < .8) hot = KICK; if (hot !== spotNow) { spotNow = hot; label(); }
}
const ACTS = [WAVE, DANCE];
// ---------- poses for every way of moving ----------
const W = {}, MODES = ["slide", "glide", "fly", "pound", "rail", "zip", "swim"], armsTo = (P, a, sx, sz, ex, ez = 0, more) => { if (a < .003) return; mixArm(P.arms.L, { sx, sz: -sz, ex, ez, ...more }, a); mixArm(P.arms.R, { sx, sz, ex, ez: -ez, ...more }, a); }, legTo = (L, a, hx, kx, hz = 0) => { L.hx = lerp(L.hx, hx, a); L.kx = lerp(L.kx, kx, a); L.hz = lerp(L.hz, hz, a); };
function addMove(P, t, dt) {
  const on = !riding && !DRIVE.now, w = (k, v, r = 12) => (W[k] = (W[k] || 0) + ((on ? v : 0) - (W[k] || 0)) * ease(r, dt)); for (const k of MODES) w(k, MV.mode === k ? 1 : 0, k === "pound" ? 22 : 11); const { slide, glide, fly, pound, rail, zip, swim } = W, L = P.legs.L, R = P.legs.R; P.pitch = P.roll = 0;
  const free = 1 - Math.max(slide, glide, fly, pound, rail, zip, swim), run = w("run", smooth(3, 6, speed) * (flying || MV.skid > 0 ? 0 : 1)) * free, fast = w("fast", smooth(7.4, 8.8, speed) * (flying || MV.skid > 0 ? 0 : 1), 7) * free, sn = Math.sin(phase);
  addWalk(P, phase, walkW * (1 - air) * free * (on ? 1 - run : 1 - rideW) * (DRIVE.now ? 0 : 1));
  if (run > .01) {                                  // a real run: high knees, bent arms, and at full sprint arms trailing back
    for (const [G, s] of [[L, -sn], [R, sn]]) { const c = s > 0 ? 1 : .45; legTo(G, run, -.15 + s * -.95 * (s > 0 ? 1 : .8), .35 + 1.25 * Math.max(0, Math.sin(phase + (G === L ? 1.3 : 1.3 + Math.PI))) * c + (s > 0 ? .4 * s : 0)); }
    mixArm(P.arms.L, { sx: .1 + .95 * sn, sz: -.22, ex: -1.35, ez: 0 }, run); mixArm(P.arms.R, { sx: .1 - .95 * sn, sz: .22, ex: -1.35, ez: 0 }, run); armsTo(P, fast, 1.05 + .08 * Math.sin(phase * 2), .42, -.12); P.bob += run * (.055 * Math.abs(Math.cos(phase)) - .02); P.hipRoll += .05 * sn * run; P.twist += .1 * sn * run * (1 - fast); P.pitch += .13 * run + .17 * fast; P.headX -= .1 * run + .1 * fast;
  }
  const rush = w("rush", MV.dashT > 0 ? 1 : 0, 26); if (rush > .01) { P.pitch += .62 * rush; armsTo(P, rush, 1.25, .5, -.1); legTo(L, rush, -.7, .9); legTo(R, rush, .7, .5); P.headX -= .4 * rush; }
  const skid = w("skid", MV.skid > 0 ? 1 : 0, 20); if (skid > .01) { P.pitch -= .38 * skid; armsTo(P, skid, -.5, 1.25, -.4); legTo(L, skid, -.75, .25, -.1); legTo(R, skid, -.2, .75, .1); P.y -= .05 * skid; }
  const up = w("up", MV.mode === "air" ? 1 : 0, 14); if (up > .01 && MV.mode !== "pound") { const f = W.fallW = lerp(W.fallW || 0, vy < 0 ? 1 : 0, ease(9, dt)), a = up * (1 - f), b = up * f; mixArm(P.arms.L, { sx: -.3, sz: -.55, ex: -.7, ez: 0 }, a); mixArm(P.arms.R, { sx: -.6, sz: 2.55, ex: -.2, ez: 0 }, a); legTo(L, a, .25, .5); legTo(R, a, -1.05, 1.35); armsTo(P, b, -.25, 1.75 + .12 * Math.sin(t * 16), -.35); legTo(L, b, -.55, .75); legTo(R, b, -.1, .45); P.pitch += clamp(speed / 9, 0, 1) * .12 * a; }
  if (MV.flip > 0 && on) { const u = 1 - MV.flip / .46, k = Math.sin(clamp(u, 0, 1) * Math.PI); P.pitch += TAU * smooth(0, 1, u); legTo(L, k, -1.5, 1.9); legTo(R, k, -1.5, 1.9); armsTo(P, k, -1.1, .3, -1.2); }
  if (MV.roll > 0 && on) { const u = 1 - MV.roll / .42, k = Math.sin(u * Math.PI); P.pitch += TAU * smooth(0, 1, u); P.y -= .3 * k; legTo(L, k, -1.7, 2.1); legTo(R, k, -1.7, 2.1); armsTo(P, k, -1.3, .2, -1.3); P.headX += .5 * k; }
  if (slide > .01) { P.pitch -= .55 * slide; P.y -= .27 * slide; legTo(L, slide, -1.15, .12, -.1); legTo(R, slide, -.85, .75, .12); armsTo(P, slide, .75, .75, -.25); P.headX += .35 * slide; }
  if (pound > .01) { const u = clamp(MV.airT / .2, 0, 1), k = MV.airT < .22 ? 1 : .55; if (MV.mode === "pound") P.pitch += TAU * smooth(0, 1, u); legTo(L, pound, -1.35 * k, 1.8 * k); legTo(R, pound, -1.35 * k, 1.8 * k); armsTo(P, pound, -.2, 1.2 + .9 * (1 - k), -.9); }
  if (glide > .01) { P.pitch += .42 * glide; P.roll += MV.bank * glide; armsTo(P, glide, -.35, 2.62, -.12, 0, { curl: 1.1 }); legTo(L, glide, .3 + .06 * Math.sin(t * 3), .45); legTo(R, glide, .12 - .06 * Math.sin(t * 3), .3); P.headX -= .3 * glide; }
  if (fly > .01) {                                  // lying on the air, one fist ahead; upright and paddling when hovering
    const f = smooth(3, 10, speed) * fly, tilt = clamp(1.28 - vy * .05, .75, 1.75), h = fly * (1 - f / (fly || 1)); W.lean = lerp(W.lean || 0, f, ease(7, dt)); const a = W.lean; P.pitch += tilt * a + .1 * h; P.roll += MV.bank * fly; armsTo(P, h, -.15, .95 + .14 * Math.sin(t * 5), -.35); legTo(L, h, -.35 + .1 * Math.sin(t * 3), .8); legTo(R, h, .05 - .1 * Math.sin(t * 3), .35); P.y += .04 * Math.sin(t * 2.6) * h;
    mixArm(P.arms.R, { sx: .2, sz: 2.62, ex: -.05, ez: 0, curl: 1.3 }, a); mixArm(P.arms.L, { sx: .15, sz: -.2, ex: -.1, ez: 0, curl: 1.2 }, a); if (MV.low || MV.boostT > 0) mixArm(P.arms.L, { sx: .2, sz: -2.62, ex: -.05 }, a); legTo(L, a, .1 + .05 * Math.sin(t * 7), .1); legTo(R, a, .0 - .05 * Math.sin(t * 7), .28); P.headX -= .85 * a;
  }
  if (rail > .01) { P.y -= .1 * rail; const s = Math.sin(t * 5) * .12; P.turn = 1.05 * rail; P.roll += s * .5 * rail; mixArm(P.arms.L, { sx: -.2, sz: -1.45 + s, ex: -.2, ez: 0 }, rail); mixArm(P.arms.R, { sx: -.2, sz: 1.45 + s, ex: -.2, ez: 0 }, rail); legTo(L, rail, -.62, 1.05, -.34); legTo(R, rail, -.62, 1.05, .34); P.headY -= .8 * rail; }
  if (zip > .01) { const s = Math.sin(t * 3.4) * .12; P.pitch -= (.22 + s * .6) * zip; armsTo(P, zip, -.12, 2.95, -.05, 0, { curl: 1.3 }); legTo(L, zip, -.5 + s, .5); legTo(R, zip, -.25 - s, .7); }
  if (swim > .01) { const k = clamp(speed / 2, 0, 1), s = t * (3 + 3 * k); P.pitch += (.15 + .75 * k) * swim; P.y += (.1 + .22 * k) * swim; const o = .5 + .5 * Math.sin(s); armsTo(P, swim, -1.35 + .5 * o, .35 + 1 * o, -.5 + .4 * o); legTo(L, swim, .1 + .35 * Math.sin(s * 1.6), .35); legTo(R, swim, .1 - .35 * Math.sin(s * 1.6), .35); P.headX -= .55 * k * swim; }
}
function pose(t, dt) {
  const P = basePose(t, calm); P.turn = 0; addMove(P, t, dt); for (const A of ACTS) { A.a = (A.a || 0) + ((A === action ? 1 : 0) - (A.a || 0)) * ease(7, dt); if (A.a > .002) A.pose(P, t, A.a); }
  const bend = Math.max(0, squash) * .4 * (1 - rideW); for (const k of ["L", "R"]) { P.legs[k].hx -= bend; P.legs[k].kx += 2 * bend; } P.y -= Math.max(0, squash) * .05; addRide(P, rideW, t); if (DRIVE.now && MV.tilted) { MV.tilted = false; EMMA.root.position.set(0, 0, 0); EMMA.root.rotation.set(0, rotY, 0); EMMA.root.scale.setScalar(1); } if (DRIVE.now) DRIVE.now.pose(P, t, dt); P.rotY = rotY + P.turn; applyPose(EMMA, P);
  // tilt the whole body about its middle, and squash or stretch it a little; a vehicle places Emma itself
  if (!DRIVE.now) { MV.tilted = true; const R = EMMA.root, sy = 1 - clamp(squash, -1, 1) * .13; R.rotation.set(P.pitch, P.rotY, P.roll, "YXZ"); R.scale.set(2 - sy, sy, 2 - sy); const mid = .62 * sy; tmp.set(0, -mid, 0).applyEuler(R.rotation); R.position.set(tmp.x, tmp.y + mid + MV.lift, tmp.z); } tools(t, dt);
  if (PROPS) { const used = action && action.props || []; if (used.length || PROPS.busy) { updateProps(PROPS, new Set(used), t); PROPS.busy = Object.values(PROPS.all).some(o => o.visible); if (PROPS.all.camera.visible) { RIG.updateMatrixWorld(true); PROPS.all.camera.lookAt(EMMA.rig.F.getWorldPosition(tmp)); } } }
}
// the paper glider, the handle on the zip line, and the wind you can see
const GEAR = {};
function tools(t, dt) {
  if (!GEAR.kite) { GEAR.kite = new THREE.Mesh(geoOf(b => { const tri = (p, q, r, c) => { const [x, y, z] = rgbOf(c), f = b.n; b.room(3, 6); for (const v of [p, q, r]) b.v(...v, x, y, z); b.t(f, f + 1, f + 2); b.t(f, f + 2, f + 1); }; for (const s of [-1, 1]) { tri([0, .3, .62], [s * .62, .12, .1], [0, .24, -.1], "#ffc93c"); tri([s * .62, .12, .1], [s * 1.18, -.06, -.5], [0, .24, -.1], "#ff8a5c"); tri([0, .24, -.1], [s * 1.18, -.06, -.5], [0, .16, -.42], "#c93a74"); b.beam([0, .3, .62], [s * 1.18, -.06, -.5], .014, "#fffdf4"); b.beam([s * .31, -.7, -.08], [s * .5, .14, .05], .012, "#fffdf4"); b.box(.06, .05, .16, "#c93a74", s * .31, -.73, -.08); } b.beam([0, .3, .62], [0, .16, -.42], .014, "#fffdf4"); }), MAT); GEAR.bar = new THREE.Mesh(geoOf(b => { for (const s of [-1, 1]) { b.beam([0, 0, 0], [s * .36, -.24, 0], .016, "#ffc93c"); b.beam([s * .36, -.24, 0], [s * .27, -.62, -.04], .016, "#ffc93c"); } b.box(.09, .12, .2, "#c93a74", 0, -.04, 0); }), MAT); GEAR.kite.castShadow = true; EMMA.root.add(GEAR.kite); RIG.add(GEAR.bar); }
  const k = W.glide || 0; GEAR.kite.visible = k > .05; if (GEAR.kite.visible) { GEAR.kite.position.set(0, 1.47, -.02); GEAR.kite.rotation.x = Math.sin(t * 5) * .03; GEAR.kite.scale.setScalar(k); } GEAR.bar.visible = MV.mode === "zip"; if (GEAR.bar.visible) { GEAR.bar.position.set(0, HANG, 0); GEAR.bar.rotation.y = rotY; }
  if (!WINDS.length) return; if (!GEAR.wind) { const g = new THREE.PlaneGeometry(.07, 1.5); GEAR.wind = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), 48); GEAR.wind.frustumCulled = false; scene.add(GEAR.wind); }
  const p = RIG.position; let n = 0; for (const w of WINDS) { if (n > 32 || Math.hypot(w.x - p.x, w.z - p.z) > RN + 14) continue; const y0 = Math.max(w.y ?? groundH(w.x, w.z), WATER), H = w.top - y0; for (let i = 0; i < 16; i++) { const u = (hash2(i, 5) + t * w.up / H * (.7 + .5 * hash2(i, 9))) % 1, a = i * 2.4 + u * 3.4, r = w.r * (.35 + .6 * hash2(i, 3)), f = Math.sin(u * Math.PI); mtx.compose(tmp.set(w.x + Math.cos(a) * r, y0 + u * H, w.z + Math.sin(a) * r), quat.setFromAxisAngle(UP, view.az), siz.set(f, .4 + f, 1)); GEAR.wind.setMatrixAt(n++, mtx); } } GEAR.wind.count = n; GEAR.wind.instanceMatrix.needsUpdate = true;
}
// Emma's shadow lies on whatever is below, roofs too
ON.draw.push(() => { const p = RIG.position; if (flying && MV.mode !== "zip" || p.y > groundH(p.x, p.z) + .5) { const f = standAt(p.x, p.z, p.y); shade.position.y = Math.max(f, WATER) + .045; shade.scale.setScalar(clamp(1 - (p.y - f) * .12, .35, 1) * (1 + rideW)); } });

// ---------- camera ----------
let holed = [];
function camera(dt, snap) {
  const p = RIG.position, k = snap ? 1 : ease(9, dt), fast = view.fast = snap ? 0 : (view.fast || 0) + (smooth(5, 20, speed) - (view.fast || 0)) * ease(3, dt), high = view.high = snap ? 0 : (view.high || 0) + ((MV.mode === "fly" ? 1 : MV.mode === "glide" || MV.mode === "zip" ? .6 : 0) - (view.high || 0)) * ease(2.5, dt);
  const wall = s => blocked(p.x + MV.vx * s, p.y + .9, p.z + MV.vz * s), lead = wall(.08) || wall(.16) ? 0 : .16; view.x += (p.x + MV.vx * lead - view.x) * k; view.z += (p.z + MV.vz * lead - view.z) * k;   // look a little ahead of where Emma runs, but never into a wall
  if (!flying || snap) view.base = p.y; const hop = MV.mode === "air" && p.y > view.base && p.y - view.base < 1.5 ? view.base + (p.y - view.base) * .35 : p.y; view.y += (hop + (high > .1 || vy < -12 || (DRIVE.now && flying) ? vy : flying ? 0 : MV.climb) * .13 - view.y) * (snap ? 1 : ease(8, dt));   // small jumps leave the horizon still
  const h = DRIVE.now && DRIVE.now.camH || 1.12 + rideW * .42, tall = cam.aspect < 1 ? 1.22 : 1, want = room ? Math.min(view.d, 2.9) : (view.d + (DRIVE.now ? 0 : fast * 1.7) + high * 1.2) * tall, el = room ? clamp(view.el, 0, .5) : view.el + high * (.05 + .22 * smooth(3, 22, p.y)), c = Math.cos(el), dy = Math.sin(el);
  const reach = az => { const dx = Math.sin(az) * c, dz = Math.cos(az) * c; for (let s = .3; s <= want; s += .14) { const y = view.y + h + dy * s; if (blocked(view.x + dx * s, y, view.z + dz * s) || (room && y > room.top - .2)) return Math.max(.15, s - .28); } return want; };
  let turn = 0; const need = Math.min(want, 1.9), side = view.swing < 0 ? -1 : 1; if (reach(view.az) < need) { let best = reach(view.az); for (let i = 1; i < 14 && best < need; i++) { const a = Math.ceil(i / 2) * .24 * (i % 2 ? side : -side), r = reach(view.az + a); if (r > best + .1) { best = r; turn = a; } } }   // a wall right behind Emma: slide round to the nearest open side
  view.swing += (turn - view.swing) * (snap ? 1 : ease(7, dt)); const az = view.az + view.swing, dx = Math.sin(az) * c, dz = Math.cos(az) * c; let d = reach(az);
  view.now += (d - view.now) * (snap || d < view.now ? (snap ? 1 : ease(16, dt)) : ease(4, dt)); d = view.now; const X = view.x + dx * d, Z = view.z + dz * d, Y = Math.max(view.y + h + dy * d, groundH(X, Z) + .3, -.05); cam.position.set(X, Y, Z); cam.lookAt(view.x, view.y + h + .12 * Math.min(1, d / 4), view.z); if (!calm && Math.abs(MV.bank) > .01) cam.rotateZ(-MV.bank * .16 * high); view.kick = (view.kick || 0) * (1 - ease(5, dt)); { const f = (cam.aspect > 1.9 ? 42 : cam.aspect < .7 ? 52 : 46) + (calm ? 0 : fast * 13 + view.kick); if (Math.abs(f - cam.fov) > .02) { cam.fov = f; cam.updateProjectionMatrix(); } }   // the lens widens with speed
  { const side = dance.on && VW > 700 ? .12 : 0, up = dance.on && VW <= 700 ? .22 : 0; view.ox = (view.ox || 0) + (side - (view.ox || 0)) * k; view.oy = (view.oy || 0) + (up - (view.oy || 0)) * k; if (view.ox + view.oy > .002) cam.setViewOffset(VW, VH, view.ox * VW, view.oy * VH, VW, VH); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); } cam.updateMatrixWorld();
  EMMA.root.visible = d > .85; tmp.set(p.x, p.y + .7, p.z).project(cam); const px = gl.getPixelRatio(), H = VH * px; uHole.value.set((tmp.x + 1) / 2 * VW * px, (tmp.y + 1) / 2 * H, H * clamp(1.5 / d, .16, .6) , d - .75);
  const near = new Set(); if (!room) for (let i = 0; i < 4; i++) { const u = .25 + i * .25, a = lerp(p.x, X, u), b = lerp(p.z, Z, u); for (const [i, j] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { const c = chunkAt(a + i, b + j); if (c && c.near && c.near[0]) near.add(c.near[0]); } } for (const m of holed) if (!near.has(m) && m.material === MAT_HOLE) m.material = MAT; holed = [...near].filter(m => m.material === MAT || m.material === MAT_HOLE); for (const m of holed) m.material = MAT_HOLE;
}
