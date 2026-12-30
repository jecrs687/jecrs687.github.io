// How Emma moves: input, walking, jumping, poses and the camera. Loaded after world.js.
"use strict";
// ---------- what the player asks for: keys, thumbs, gamepad ----------
const held = new Set(), stick = { x: 0, y: 0 }, KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
let ready = false, busy = false, shift = false, rotY = 0, heading = 0, speed = 0, phase = 0, walkW = 0, vy = 0, flying = false, air = 0, squash = 0, room = null, walked = 0, PROPS = null, action = null;
const WAVE = { label: "Wave", yaw: 0, pose: (P, t, a) => addWave(P, t, a, "R") }; let spotNow = null;
const open = () => busy || dance.on || TALK.on || $("map").open || $("goals").open || $("pause").open;
addEventListener("keydown", e => { if (!ready || open() || e.ctrlKey || e.metaKey || e.altKey) return; const onBtn = e.target.closest("button, a"); if (KEYS[e.code]) { held.add(KEYS[e.code]); e.preventDefault(); } else if (e.code === "Space" && !onBtn) { e.preventDefault(); if (!e.repeat) jump(); } else if ((e.code === "KeyE" || (e.code === "Enter" && !onBtn)) && !e.repeat) doIt(); else if (PAD.key(e)) e.preventDefault(); else if (e.code === "KeyM" && !e.repeat) openMap(); else if (e.code === "KeyR" && !e.repeat) rideIt(); else if (e.code === "KeyG" && !e.repeat) openGoals(); });
addEventListener("keyup", e => { if (KEYS[e.code]) held.delete(KEYS[e.code]); if (e.code === "Space") letGo(); PAD.up(e.code); }); for (const n of ["keydown", "keyup"]) addEventListener(n, e => { shift = e.shiftKey; }); addEventListener("blur", () => { held.clear(); shift = false; letGo(); MV.low = false; for (const b of PAD.all) PAD.up(b.key); });
// Release pointer focus before showModal() remembers the opener. Otherwise
// closing the map sends the next Space back to the button instead of Jump.
// Keyboard activation has a zero click count and keeps native focus.
addEventListener("click", e => {
  if (e.detail) e.target.closest("button")?.blur();
}, { capture: true });
function jump() { if (TALK.on) return TALK.next(); if (!ready || open()) return; if (quest.freeze) { MV.held = true; return; } act(null); if (DRIVE.now) { if (DRIVE.now.jump) DRIVE.now.jump(); return; } MV.held = true; MV.want = .14; }
const letGo = () => { MV.held = false; };
const halted = () => open() || quest.freeze;            // a screen is open, or a song holds Emma in place
// Run is a switch: tap Run, or touch the stick twice, and Emma runs until she stops. The same button bursts ahead while she runs.
function runOn() { if (MV.run || !ready || halted() || DRIVE.now) return; if (action) act(null); MV.run = 1; MV.idle = 0; FX.kick(2); BUZZ(8); }
function runKey() { if (DRIVE.now || !ready || halted()) return; if (MV.mode === "air" || MV.mode === "glide" || (MV.run && (INP.go || MV.mode === "fly" && MV.idle < .4))) { MV.run = 1; return dash(); } if (MV.run) MV.run = 0; else runOn(); }
const rideIt = () => { if (DRIVE.now || race.on || ["fly", "rail", "zip"].includes(MV.mode)) return; toggleRide(); };
function act(A) { action = A; if (A) { if (A !== WAVE) fold(true); if (PROPS) PROPS.world.rotation.y = facing(); heading = facing() + A.yaw; } label(); }
function doIt() { if (TALK.on) return TALK.next(); if (!ready || halted()) return; if (action) return act(null); const h = spotNow || WAVE; if (h.run) { h.run(); spotNow = null; return label(); } if (flying) return; if (riding && h !== WAVE) { if (swimming) return; toggleRide(); } act(h); if (h.photo) photo(h); }
function label() {
  const s = action ? (action === WAVE ? "Wave" : "Stop") : (spotNow || WAVE).label;
  if ($("doText").textContent !== s) {
    $("doText").textContent = s;
    $("doShort").textContent = s === "Take a selfie" ? "Selfie" : s === "Practise Japanese" ? "Study" : s.split(" ")[0];
    $("do").setAttribute("aria-label", s); // A brief action hides both text nodes from screen readers.
  }
  $("do").classList.toggle("hot", !!spotNow && !action); $("do").classList.toggle("brief", $("doShort").textContent === s);
}
// gamepad, the usual layout: A jump, X dash, B slide or slam, Y do, LB ride, RB fly, RT sprint, right stick looks
const JOY = { x: 0, y: 0, run: false, was: [] };
function gamepad(dt) {
  const g = JOY.on && [...navigator.getGamepads()].find(Boolean); if (!g) return; if (PADMENU(g, dt)) { JOY.x = JOY.y = 0; JOY.run = false; return; } const dead = v => (Math.abs(v) < .16 ? 0 : v), b = i => !!g.buttons[i] && g.buttons[i].pressed; JOY.x = dead(g.axes[0]); JOY.y = dead(g.axes[1]); JOY.run = b(7);
  const lx = dead(g.axes[2] || 0), ly = dead(g.axes[3] || 0); if (lx || ly) { look(lx * 2.7 * dt, ly * 2.3 * dt, 1); }
  [[0, jump, letGo], [2, dash], [1, () => (dance.on ? endDance(false) : lowDown()), lowUp], [3, doIt], [4, rideIt], [5, flyKey], [10, runKey], [8, () => ($("map").open ? $("map").close() : openMap())], [9, () => openPause()], ...[14, 13, 12, 15].map((i, l) => [i, () => press(l)])].forEach(([i, down, up]) => { const now = b(i); if (now !== !!JOY.was[i]) { if (now) down(); else if (up) up(); } JOY.was[i] = now; });
}
addEventListener("gamepadconnected", () => { JOY.on = true; }); addEventListener("gamepaddisconnected", () => { JOY.on = false; JOY.x = JOY.y = 0; });

const THUMBS = matchMedia("(pointer: coarse)").matches;
// ---------- the buttons under the right thumb: they sit in an arc around Jump and react the moment they are touched ----------
const ICON = { drive: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.6a7.4 7.4 0 0 1 7.2 5.6H4.8A7.4 7.4 0 0 1 12 4.6zM4.7 13l4.9 1.4 1.1 4.9A7.4 7.4 0 0 1 4.7 13zm8.6 6.3 1.1-4.9 4.9-1.4a7.4 7.4 0 0 1-6 6.3z", run: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.9 19.4l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7L8.2 17l-4.9-1-.4 2z", walk: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6z", dash: "M4 5l8 7-8 7zM12 5l8 7-8 7z", low: "M12 20 4 11h4.6V4h6.8v7H20z", fly: "M2 9c4-1 7 0 10 4 3-4 6-5 10-4-2 1-3 2-3.6 4-1 3-3.6 4-6.4 4s-5.4-1-6.4-4C5 11 4 10 2 9z", more: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// A phone can suspend a gesture without sending pointerup. Release every owner,
// including the camera, before a dialog or a return from the background.
const pointerResets = [], resetPointers = () => { for (const reset of pointerResets) reset(); };
for (const n of ["blur", "pagehide", "orientationchange"]) addEventListener(n, resetPointers);
document.addEventListener("visibilitychange", () => { if (document.hidden) resetPointers(); });
document.addEventListener("focusin", e => { if (e.target.closest("dialog")) resetPointers(); });
function press2(el, down, up) {                      // one button, one finger; dragging that finger also turns the camera, so you can hold Jump and look. A thumb that only rolls a little turns nothing
  let id = null, was = null, far = false, t0 = 0; el.onpointerdown = e => { if (id !== null) return; id = e.pointerId; was = [e.clientX, e.clientY]; far = false; t0 = e.timeStamp; el.setPointerCapture(id); el.classList.add("down"); down(); };
  el.onpointermove = e => { if (e.pointerId !== id || e.pointerType !== "touch") return; const dx = e.clientX - was[0], dy = e.clientY - was[1]; if (far) look(dx, dy, LOOK); else if (Math.hypot(dx, dy) < (e.timeStamp - t0 > 300 ? 12 : 26)) return; far = true; was = [e.clientX, e.clientY]; };
  const release = () => { if (id === null) return; id = null; el.classList.remove("down"); if (up) up(); };
  pointerResets.push(release);
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if (e.pointerId === id) release(); };
  el.onclick = e => { if (e.detail === 0) { down(); if (up) up(); } }; el.oncontextmenu = e => e.preventDefault();   // Enter on the keyboard
}
PAD.build = () => {
  const pad = document.querySelector(".pad"), touch = THUMBS; if (location.hash === "#fly") SKILL.fly = true;
  press2($("jump"), jump, letGo); press2($("do"), doIt); press2($("ride"), rideIt);
  for (const b of PAD.all) { const el = (b.el = document.createElement("button")); el.className = "key" + (b.quiet ? " quiet" : ""); el.id = "pad-" + b.id; el.innerHTML = icon(b.icon || ICON.more) + "<b></b>" + (b.key ? `<kbd aria-hidden="true">${b.key.replace(/Key|Left/, "")}</kbd>` : ""); el.hidden = true; b.word = el.querySelector("b"); press2(el, () => { if (!ready || halted()) return; b.on = true; if (b.tap) b.tap(); else if (b.down) b.down(); }, () => { if (b.on) { b.on = false; if (b.up) b.up(); } }); pad.append(el); }
  $("pad-dash").insertAdjacentHTML("beforeend", '<svg class="fuel" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><circle id="fuel" cx="32" cy="32" r="29" pathLength="100"/></svg>');
  const word = $("jump").querySelector("b"); let turn = 0;
  const show = () => {
    if (turn++ % 3) return;
    const blocked = open(); if (blocked && !show.blocked) resetPointers(); show.blocked = blocked;
    for (const b of PAD.all) { const on = SKILLED(b) && (!b.when || !!b.when()) && (!touch || !b.see || !!b.see()) && !b.act, w = typeof b.text === "function" ? b.text() : b.text, t = b.word; if (t.textContent !== w) { t.textContent = w; if (b.id === "dash" && touch) b.el.querySelector("path").setAttribute("d", w === "Run" || w === "Fast" ? ICON.run : ICON.dash); } if (b.el.hidden === on) b.el.hidden = !on; }
    $("do").hidden = !!DRIVE.now || touch && (!$("pad-low").hidden || !spotNow && (!action || action === WAVE)); $("ride").classList.toggle("wait", !!DRIVE.now || !!MV.rail || MV.mode === "fly");
    const J = MV.mode === "fly" ? "Up" : "Jump"; if (word.textContent !== J) word.textContent = J;
    const how = DRIVE.now ? "drive" : MV.mode === "fly" ? "fly" : MV.run ? "run" : "walk"; if (how !== show.how) { show.how = how; nub.innerHTML = icon(ICON[how]); } const fast = !!MV.run && !DRIVE.now; if (fast !== show.fast) { show.fast = fast; $("stick").classList.toggle("run", fast); $("pad-dash").classList.toggle("lit", fast); $("pad-dash").setAttribute("aria-pressed", fast); } const up = MV.mode === "fly"; if (up !== show.up) { show.up = up; $("pad-fly").classList.toggle("lit", up); }
    const f = Math.round(ENERGY.now / ENERGY.max * 50) * 2; if (f !== show.f) { show.f = f; $("fuel").style.strokeDashoffset = 100 - f; $("pad-dash").classList.toggle("empty", ENERGY.now < DASHCOST); }
  };
  const nub = $("stick").firstElementChild; ON.step.push(show); railsUp();
};
const SKILLED = b => b.skill === undefined || SKILL[b.skill];
{ // the stick appears wherever the left thumb lands; a short touch that goes nowhere and then a second one means run
  const zone = $("zone"), el = $("stick"), nub = el.firstElementChild, DEAD = .14;
  let id = null, x0 = 0, y0 = 0, t0 = 0, tap = -1e9, far = 0, radius, homeX, homeY;
  // Keep the drawing on the stick side. Measure the gesture from the real
  // contact point so a stationary thumb near an edge never starts a walk.
  const at = () => {
    const inset = radius + 18; // leave room for the moving nub and the Run ring
    const x = clamp(x0, OPT.left ? VW / 2 + inset : radius, OPT.left ? VW - radius : VW / 2 - inset);
    const y = clamp(y0, radius, VH - radius);
    el.style.transform = `translate(${x - homeX}px, ${y - homeY}px)`;
  };
  const set = e => {
    const R = Math.min(50, radius * .8), x = (e.clientX - x0) / R, y = (e.clientY - y0) / R, m = Math.hypot(x, y);
    if (m > 1.5) { x0 += (x - x / m * 1.5) * R; y0 += (y - y / m * 1.5) * R; at(); }
    far = Math.max(far, m);
    const k = Math.max(1, m), v = clamp((m - DEAD) / (.92 - DEAD), 0, 1) / (m || 1);
    stick.x = x * v; stick.y = y * v;
    nub.style.transform = `translate(${x / k * radius * .6}px, ${y / k * radius * .6}px)`;
  };
  zone.onpointerdown = e => {
    if (id !== null || !ready || open()) return;
    id = e.pointerId; t0 = performance.now(); far = 0;
    if (t0 - tap < 320) runOn();
    tap = -1e9; zone.setPointerCapture(id);
    const r = el.getBoundingClientRect();
    radius = r.width / 2; homeX = r.left + radius; homeY = r.top + radius;
    x0 = e.clientX; y0 = e.clientY; at(); el.classList.add("on"); set(e);
  };
  const drop = completed => {
    const now = performance.now();
    tap = completed && now - t0 < 240 && far < .35 ? now : -1e9;
    if (id === null) return;
    id = null; stick.x = stick.y = 0; nub.style.transform = el.style.transform = ""; el.classList.remove("on");
  };
  zone.onpointermove = e => { if (e.pointerId === id) set(e); };
  zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = e => { if (e.pointerId === id) drop(e.type === "pointerup"); };
  pointerResets.push(drop);
}
// the page itself never zooms, whatever two quick taps or two fingers do; the lens over the text on iPhones stays away too
for (const n of ["gesturestart", "gesturechange", "dblclick"]) document.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const el of [canvas, $("zone"), document.querySelector(".pad")]) el.addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
{ let last = -1e9; document.addEventListener("touchend", e => { if (e.timeStamp - last < 350 && e.cancelable && !e.target.closest("button, a, dialog")) e.preventDefault(); last = e.timeStamp; }, { passive: false }); }
const view = { swing: 0, up: 0, pick: 0, turn: 0, thumb: 0, with: 0, az: 0, el: .3, d: 5.4, now: 5.4, x: 0, y: 0, z: 0, touched: 0 }, fingers = new Map(), zoom = k => { view.d = clamp(view.d * k, 2.2, 11); };
const facing = () => view.az + view.swing;      // where the camera really is, after sliding round a wall
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add("turning"); };
canvas.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY]; view.touched = performance.now(); if (fingers.size === 1) { look(now[0] - was[0], now[1] - was[1], e.pointerType === "touch" ? LOOK : .006); } else if (!INP.go && !MV.held && !DRIVE.now) { const o = [...fingers].find(([k]) => k !== e.pointerId)[1], len = p => Math.hypot(p[0] - o[0], p[1] - o[1]); zoom(len(was) / Math.max(1, len(now))); } fingers.set(e.pointerId, now); };
pointerResets.push(() => { fingers.clear(); canvas.classList.remove("turning"); });
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => { fingers.delete(e.pointerId); if (!fingers.size) canvas.classList.remove("turning"); };
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const LOOK = .008, look = (dx, dy, k) => { k *= OPT.look; view.az -= dx * k; view.el = clamp(view.el + dy * k * (OPT.invert ? -.7 : .7), RIG.position.x>8000 ? -.8 : -.12, 1.15); view.touched = performance.now(); };

// ---------- how Emma moves ----------
// Everything runs in small equal steps, so a slow phone and a fast screen give the same jump.
const WALK = 5, RUN = 9.4, CRUISE = 8.5, SOAR = 15;   // metres a second with the stick all the way out
const G_UP = 18, G_DOWN = 27, G_LAUNCH = 9.8, WATER = -.42, FLOAT = -1.12, DASHCOST = .3, FEET = { x: 0, z: 0 };
const MV = {
  mode: "ground",                                   // ground, slide, air, glide, fly, pound, rail, zip, swim
  vx: 0, vz: 0, held: false, want: 0, low: false,   // speed in metres a second; Jump held; a jump asked for a moment ago; Slide held
  late: 0, sprint: 0, run: 0, idle: 0, wallX: 0, wallZ: 0, wallT: 0, nookX: 0, nookZ: 0, nookT: 0, tap: 0, dashT: 0, dashOff: 0, dbl: false, flip: 0, roll: 0, skid: 0, launched: false, climb: 0, lift: 0, hit: 0, airT: 0, top: 0, from: [0, 0],
  boostT: 0, bank: 0, landing: false, tired: false, wait: 0, slam: 0, mantle: 0, rail: null, s: 0, v: 0, off: 0, safe: null, safeT: 0, next: null, bad: 0, was: [0, 0, 0], vyWas: 0, spWas: 0, edge: 0, dust: 0, told: false, seen: null, tilted: false, lost: 0, under: 0, dolphin: 0, slick: 0, lean: 0, pass: 0, passT: 0, load: 0, bump: 0, lowOn: false,
};
const aloft = () => MV.mode !== "ground" && MV.mode !== "slide" && MV.mode !== "swim", setMode = m => { MV.mode = m; flying = aloft(); MV.airT = 0; };
function calmDown() { Object.assign(MV, { mode: "ground", vx: 0, vz: 0, want: 0, low: false, sprint: 0, run: 0, wallT: 0, dashT: 0, flip: 0, roll: 0, skid: 0, climb: 0, lift: 0, landing: false, rail: null, slam: 0, bump: 0, mantle: 0, bank: 0, bad: 0, safe: null, next: null, launched: false, dbl: false }); }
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
  if (!ready || halted() || DRIVE.now || !SKILL.dash || MV.dashOff > 0 || MV.mode === "rail" || MV.mode === "zip") return; if (ENERGY.now < DASHCOST) { SFX.no(); return; } if (action) act(null);
  ENERGY.now -= DASHCOST; MV.wait = .35; MV.dashOff = .32; MV.slick = 1.3; const a = INP.go ? heading : rotY, p = RIG.position; (SFX.dash || SFX.boost)(); FX.kick(6); FX.puff(p.x, p.y + .1, p.z, { n: 8, size: .3, up: .6 });
  if (MV.mode === "fly") { MV.boostT = .7; return; } if (MV.mode === "swim") { setMode("air"); MV.launched = true; MV.vyWas = vy = 5.2; MV.sprint = 1; MV.vx = Math.sin(a) * 9; MV.vz = Math.cos(a) * 9; rotY = heading = a; MV.dolphin = 1; airborne(); FX.splash(p.x, WATER, p.z, .6); SFX.splash(); return; }   // out of the water in an arc, like a dolphin
  if (MV.mode === "glide" || MV.mode === "pound") setMode("air"); MV.dashT = .2; MV.sprint = 1; MV.skid = 0; const v = Math.max(riding ? 16.5 : 15, speed + 3); MV.vx = Math.sin(a) * v; MV.vz = Math.cos(a) * v; rotY = heading = a; if (flying) MV.vyWas = vy = Math.max(vy, 0);
}
function lowDown() {
  if (!ready || halted() || DRIVE.now) return; MV.low = true; if (action) act(null);
  if (MV.mode === "zip" || MV.mode === "rail") return hopOff(0); if ((MV.mode === "air" || MV.mode === "glide") && !riding && RIG.position.y - standAt(RIG.position.x, RIG.position.z, RIG.position.y) > .7) { setMode("pound"); MV.vyWas = vy = 0; MV.vx *= .2; MV.vz *= .2; MV.launched = false; }
}
const lowUp = () => { MV.low = false; };
function flyKey() { if (!ready || halted() || DRIVE.now || !SKILL.fly) return; if (riding) { if (swimming) return SFX.no(); toggleRide(); } if (action) act(null); if (MV.mode === "fly") { MV.landing = !MV.landing; return; } if (ENERGY.now < .1) return SFX.no(); takeOff(); }
function takeOff() { const p = RIG.position, low = !flying; if (MV.mode === "zip" || MV.mode === "rail") hopOff(0); setMode("fly"); MV.landing = MV.tired = MV.launched = false; MV.want = 0; MV.vyWas = vy = Math.max(vy, low ? 8 : 5); SFX.boost(); FX.ring(p.x, p.y + .1, p.z, "#fff3b0"); FX.puff(p.x, p.y, p.z, { n: 10, size: .35, up: 1 }); }
PAD.add({ id: "dash", key: "KeyQ", alt: "KeyK", skill: "dash", icon: ICON.run, text: () => (!THUMBS || MV.mode === "air" || MV.mode === "glide" ? "Dash" : MV.mode === "fly" ? (MV.run ? "Boost" : "Fast") : MV.run && INP.go ? "Dash" : "Run"), when: () => !DRIVE.now, down: dash, tap: () => (THUMBS ? runKey() : dash()) });
PAD.add({ id: "low", key: "KeyC", quiet: true, icon: ICON.low, text: () => (MV.mode === "fly" ? "Down" : flying ? "Slam" : "Slide"), when: () => !DRIVE.now && !swimming && (MV.low || (flying ? !riding && MV.airT > .02 : speed > 4)), see: () => MV.mode === "fly" || (MV.mode === "air" && !spotNow && !riding && (MV.lowOn = RIG.position.y - MV.under > (MV.lowOn ? 1 : 1.9))), down: lowDown, up: lowUp });
PAD.add({ id: "fly", key: "KeyF", icon: ICON.fly, text: () => (MV.mode === "fly" ? "Land" : "Fly"), when: () => SKILL.fly && !DRIVE.now, down: flyKey });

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
  MV.dolphin = 0; const hit = (MV.hit = -vy), far = Math.hypot(p.x - MV.from[0], p.z - MV.from[1]), was = MV.mode; MV.lift = clamp(p.y - fl, -.5, 0); p.y = fl; vy = 0; MV.dbl = MV.launched = MV.landing = false; MV.flip = 0; squash = clamp(hit / 9, .25, 1.2); setMode("ground"); MV.climb = 0; SFX.land(clamp((hit - 2) / 16, .1, 1)); FX.puff(p.x, p.y + .05, p.z, { n: Math.min(12, 2 + hit | 0), size: .25 + hit * .012, up: .4 });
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
    MV.rail = o; MV.s = at; MV.v = dir * Math.max(o.zip ? 9 : 7.5, Math.abs(face)); MV.lift = clamp(Y - q[1], -1, 1); MV.dbl = MV.launched = false; MV.flip = 0; MV.want = 0; MV.airT = 0; MV.from = [p.x, p.z]; setMode(o.zip ? "zip" : "rail"); if (o.zip) SFX.boost(); else SFX.kick(); FX.spark(q[0], q[1], q[2], "#ffc93c", 6); return true;
  } return false;
}
function hopOff(up) { const p = RIG.position, o = MV.rail, d = Math.abs(MV.v); if (!o) return; const m = Math.round(Math.hypot(p.x - MV.from[0], p.z - MV.from[1])); if (m > 3) COMBO.add(o.zip ? "Zip line" : "Grind", 10 * m); MV.rail = null; MV.off = .3; MV.want = 0; setMode("air"); airborne(); MV.vyWas = vy = up + clamp(vy * .4, -1, 4); MV.vx = Math.sin(rotY) * d; MV.vz = Math.cos(rotY) * d; if (up > 3) { SFX.jump(); squash = -.5; } if (up > 5) { MV.flip = .46; COMBO.add("Flip", 20); } if (d > 9) { MV.sprint = 1; FX.kick(4); } }   // a jump off a line is a somersault, and its speed is kept
function ride1(h, p) {
  const o = MV.rail, dir = Math.sign(MV.v); let v = Math.abs(MV.v); MV.s += MV.v * h; const q = onLine(o, MV.s), slope = q[4] * dir; v += (-slope * 15 - (v > 10 ? (v - 10) * .5 : 0)) * h; if (INP.go && v < (o.zip ? 15 : 12.5)) v += (o.zip ? 6 : 4.5) * h; v = clamp(v, o.zip ? 8 : 6.5, 21); { const a = Math.atan2(q[3] * dir, q[5] * dir); MV.lean = lerp(MV.lean, clamp(turnTo(rotY, a) / h * .1 + (INP.go ? -INP.x * .3 : 0), -.6, .6), ease(5, h)); } MV.v = dir * v; p.x = q[0]; p.y = q[1] - (o.zip ? HANG : 0); p.z = q[2]; vy = slope * v; MV.vx = q[3] * MV.v; MV.vz = q[5] * MV.v; rotY = Math.atan2(MV.vx, MV.vz); if (!INP.go) heading = rotY; if (MV.s <= 0 || MV.s >= o.len) hopOff(o.zip ? 2.5 : 3.6);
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
    if (MV.wallT > 0) { MV.wallT -= h; const into = -(wx * MV.wallX + wz * MV.wallZ); if (go && into > 0) { const tx = wx + MV.wallX * into, tz = wz + MV.wallZ * into, l = Math.hypot(tx, tz); if (MV.nookT > 0 && tx * MV.nookX + tz * MV.nookZ < -.04) { top = 0; setSpeed(0); } else if (l > .16) { wish = Math.atan2(tx, tz); top *= lerp(.5, 1, Math.min(1, l * 1.25)); } else { const s = MV.passT > 0 ? MV.pass : sidestep(p, MV.wallX, MV.wallZ, .24); if (s) { MV.pass = s; MV.passT = .22; wish = Math.atan2(MV.wallZ * s, -MV.wallX * s); top *= .8; } else top = Math.min(top, 1.2); } } }   // against a wall: run along it; against a post: round it
    if (MV.bump > 0) top *= .25;
    if (MV.dashT > 0) { MV.dashT -= h; if (MV.dashT <= 0) { if (slope < -.16 && !riding) setMode("slide"); else setSpeed(Math.min(sp, riding ? 13 : 11.5)); } }
    else if (go) {
      const along = MV.vx * wx + MV.vz * wz; if (MV.skid <= 0 && sp > 5.6 && along < -.5 * sp && MV.wallT <= 0) MV.skid = .4;
      if (MV.skid > 0) { MV.skid -= h; setSpeed(Math.max(0, sp - 30 * h)); if (sp < 1.2) { MV.skid = 0; rotY = heading; MV.vx = wx * 3; MV.vz = wz * 3; } }
      else {                                          // turn the speed instead of losing it: quick on the spot, a wider curve at a run
        const from = sp > .4 ? Math.atan2(MV.vx, MV.vz) : wish, d = turnTo(from, wish), rate = lerp(26, riding ? 6.5 : 9, clamp(sp / 9, 0, 1)), a = from + clamp(d, -rate * h, rate * h), most = top * lerp(1, .72, clamp(Math.abs(d) / 1.5, 0, 1));
        const f = sp < most ? Math.min(most, sp + lerp(34, riding ? 9 : 12, clamp(sp / most, 0, 1)) * h) : Math.max(most, sp - (slope < -.1 ? 1.5 : 9) * h); MV.vx = Math.sin(a) * f; MV.vz = Math.cos(a) * f; }
    } else { MV.skid = 0; setSpeed(Math.max(0, sp * Math.exp(-3.5 * h) - 17 * h)); }
    if ((MV.low || (MV.slick > 0 && MV.dashT <= 0 && slope < -.2)) && !riding && sp > 4 && MV.skid <= 0) { setMode("slide"); if (MV.dashT <= 0) setSpeed(Math.min(sp + 1.5, 13)); MV.dashT = 0; SFX.boost(); }
    if ((go || action) && MV.skid <= 0) rotY += turnTo(rotY, action ? heading : wish) * ease(16, h);   // also turns to face the camera for a wave or a selfie
  } else if (m === "slide") {                       // sitting down: hills pull, turning is slow
    const e = .4, gx = (groundH(p.x + e, p.z) - groundH(p.x - e, p.z)) / (2 * e), gz = (groundH(p.x, p.z + e) - groundH(p.x, p.z - e)) / (2 * e), on = p.y - groundH(p.x, p.z) < .1 ? 1 : 0; MV.vx -= gx * 17 * h * on; MV.vz -= gz * 17 * h * on; sp = Math.hypot(MV.vx, MV.vz); setSpeed(clamp(sp - 2.4 * h, 0, 17)); if (go) steer(h, 1.7, heading); rotY += turnTo(rotY, Math.atan2(MV.vx, MV.vz)) * ease(10, h);
    const down = sp > .1 ? (gx * MV.vx + gz * MV.vz) / sp * on : 0; if (sp < 2 || (!MV.low && down > -.14)) { setMode("ground"); MV.sprint = 1; }
  } else if (m === "swim") {
    const top = riding ? lerp(6.4, 8.5, MV.sprint) : lerp(4.4, 6, MV.sprint), k = ease(3, h), t = go ? top * INP.push : 0; MV.vx += (wx * t - MV.vx) * k; MV.vz += (wz * t - MV.vz) * k; if (sp > .3) rotY += turnTo(rotY, go ? heading : rotY) * ease(6, h);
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
    let rise = up ? 7.5 + Math.max(0, sp - 12) * 1.1 : dive ? (swoop ? -13 : -7) : MV.landing ? -Math.min(15, 3.5 + Math.max(0, p.y - standAt(p.x, p.z, p.y)) * 1.5) : MV.tired ? -3 : w ? w.up : !go && MV.airT > 1 && p.y - standAt(p.x, p.z, p.y) < .9 ? -1.5 : 0; if (up && sp > 13) sp -= 7 * h; const ceiling = p.x > 700 ? groundH(p.x,p.z) + 85 : 36; if (p.y > ceiling-3) rise = Math.min(rise, (ceiling - p.y) * 1.5); vy += (rise - vy) * ease(dive || up ? 3.2 : MV.landing ? 7 : 2.2, h); setSpeed(sp);
    rotY += turnTo(rotY, sp > 1.5 ? Math.atan2(MV.vx, MV.vz) : heading) * ease(8, h); MV.bank += (clamp(-turn * .3, -.85, .85) - MV.bank) * ease(5, h);
    if (w) refuel(h * .6); else ENERGY.now = Math.max(0, ENERGY.now - (dive ? .012 : MV.boostT > 0 || MV.sprint > .5 ? .04 : .022) * h); if (ENERGY.now <= 0 && !MV.tired) { MV.tired = true; say2("Out of breath. Land to rest, or fly through coins."); }
  }
  if (MV.bank && m !== "fly" && m !== "glide") MV.bank *= 1 - ease(8, h);
  if (MV.mantle > 0) { MV.mantle -= h; if (go && p.y > MV.edge - .34) { const f = MV.vx * wx + MV.vz * wz; if (f < 3) { MV.vx = wx * 3; MV.vz = wz * 3; } } }
  // --- sideways, sliding along walls
  sp = Math.hypot(MV.vx, MV.vz); if (sp > .01 || MV.nookT > 0) {
    const q = FEET, x1 = p.x + MV.vx * h, z1 = p.z + MV.vz * h, wide = riding ? .32 : .24; q.x = x1; q.z = z1; pushOut(q, p.y, wide); pushOut(q, p.y, wide); if (p.y - groundH(p.x, p.z) < 1.4) p.x > 8000 ? maltaTraffic.shove(q, wide, p.y) : shoveCars(q, wide);
    fence(q); const ox = q.x - x1, oz = q.z - z1, o = Math.hypot(ox, oz); if (o > 1e-5) {
      const nx = ox / o, nz = oz / o, into = MV.vx * nx + MV.vz * nz; if (into < 0) { MV.vx -= nx * into; MV.vz -= nz * into; if (MV.wallT > 0 && nx * MV.wallX + nz * MV.wallZ < .9) { MV.nookX = MV.wallX; MV.nookZ = MV.wallZ; MV.nookT = .12; } MV.wallX = nx; MV.wallZ = nz; MV.wallT = .07; if (into < -4.5 && m !== "pound" && m !== "swim") { const s = sidestep(p, nx, nz, wide); if (s) { MV.vx = nz * s * -into * .8; MV.vz = -nx * s * -into * .8; MV.pass = s; MV.passT = .22; } else if (into < -6 && MV.bump <= 0) bumped(p, -into, nx, nz); } }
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
function splashDown(p) { const hit = -vy; FX.splash(p.x, WATER, p.z, clamp(hit / 14, .3, 1)); SFX.splash(); MV.vx *= .5; MV.vz *= .5; setMode("swim"); if (MV.dolphin) { MV.vx *= 1.6; MV.vz *= 1.6; MV.dolphin = 0; } vy = -Math.min(5, hit * .4); MV.dbl = MV.launched = MV.landing = MV.tired = false; MV.dashT = MV.flip = 0; p.y = seaFloor(); }
function shoveCars(q, wide) { for (const c of CARS) if (c.x !== undefined && Math.abs(c.x - q.x) < 5 && Math.abs(c.z - q.z) < 5) for (const s of c.model === "bus" ? [-1.9, 0, 1.9] : [-.65, .65]) { const cx = c.x + Math.sin(c.ry) * s, cz = c.z + Math.cos(c.ry) * s, d = Math.hypot(q.x - cx, q.z - cz) || 1, r = (c.model === "bus" ? 1.2 : .85) + wide; if (d < r) { q.x = cx + (q.x - cx) / d * r; q.z = cz + (q.z - cz) / d * r; } } }
const fence = q => { const BOUND = journeys.bounds(q.x); q.x = clamp(q.x, BOUND.x0 + 6, BOUND.x0 + BOUND.w - 6); q.z = clamp(q.z, BOUND.z0 + 4, BOUND.z0 + BOUND.d - 4); };   // the edge of the map
// round a post or a trunk instead of dying on it: is there room to the left or to the right?
function sidestep(p, nx, nz, wide) { const q = FEET, x = q.x, z = q.z, a = MV.vx * nz - MV.vz * nx || INP.x; let r = 0; for (const s of a < 0 ? [-1, 1] : [1, -1]) { const X = p.x + nz * s * .62 - nx * .55, Z = p.z - nx * s * .62 - nz * .55; q.x = X; q.z = Z; pushOut(q, p.y, wide); if (Math.hypot(q.x - X, q.z - Z) < .04) { r = s; break; } } q.x = x; q.z = z; return r; }
function madeOf(x, y, z) {                           // what it sounds like to run into the thing at this place
  for (const c of CARS) if (c.x !== undefined && Math.hypot(c.x - x, c.z - z) < (c.model === "bus" ? 3.4 : 1.8)) return "metal"; let s0 = null, best = .5; solidsNear(x, z, s => { const d = Math.hypot(s.x - x, s.z - z) - s.r; if (d < best && s.y1 > y + .36 && s.y0 < y + 1.05) { best = d; s0 = s; } });
  return !s0 || s0.r > .6 ? "stone" : [2, 3, 4, 5].some(h => CROWNS.hit(s0.x, y + h, s0.z)) ? "wood" : "metal";   // round and thin: a trunk when there are leaves above, else a post
}
function bumped(p, hard, nx, nz) {                   // a real knock: Emma bounces back a little and has to catch herself
  const k = clamp(hard / 12, .4, 1.2); MV.bump = .34; MV.dashT = MV.skid = 0; MV.vx += nx * hard * .3; MV.vz += nz * hard * .3; squash = Math.max(squash, .5); SFX.bump(clamp(hard / 14, .3, 1), madeOf(p.x - nx * .3, p.y, p.z - nz * .3)); BUZZ(hard > 10 ? 30 : 15); if (hard > 8) FX.shake(.12 * k); FX.puff(p.x - nx * .3, p.y + .6, p.z - nz * .3, { n: 5, size: .2, up: .3 });
}
function folks(dt, p) {                              // people step aside for somebody who runs at them, and nobody walks through anybody
  rideAside({ vx: MV.vx, vz: MV.vz, sp: speed, kind: "skate" }, dt); for (const w of p.x>8000 ? maltaPeople.visitors : WALKERS) { if (w.x === undefined || Math.abs(w.x - p.x) > 1 || Math.abs(w.z - p.z) > 1 || Math.abs((w.y ?? p.y) - p.y) > 1 || w.stale) continue; const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz) || .01, R = riding ? .62 : .5; if (d >= R) continue;
    const nx = dx / d, nz = dz / d, into = -(MV.vx * nx + MV.vz * nz); p.x += nx * (R - d); p.z += nz * (R - d); if (into > 0) { const t = MV.vx * nz - MV.vz * nx < 0 ? -.6 : .6; MV.vx += (nx * .8 + nz * t) * into; MV.vz += (nz * .8 - nx * t) * into; } if (w.pts && !w.person) { const f = w.ry || 0; w.side = clamp(w.side - (nx * Math.cos(f) - nz * Math.sin(f)) * .12, -1.9, 1.9); w.go = 0; } if (into > 5 && !(w.ouch > performance.now())) { w.ouch = performance.now() + 900; w.wave = 1; SFX.bump(.5, "soft"); BUZZ(15); } }
}
const refuel = v => { ENERGY.now = Math.min(ENERGY.max, ENERGY.now + v); if (ENERGY.now > .25) MV.tired = false; };

// ---------- every frame ----------
function move(dt) {
  gamepad(dt); const p = RIG.position; let x = stick.x || JOY.x, y = stick.y || JOY.y; if (held.size) { x = held.has("right") - held.has("left"); y = held.has("down") - held.has("up"); } const still = halted() || (race.on && race.t < 0); if (still) { x = y = 0; MV.want = 0; if (!quest.freeze) MV.held = false; }
  const push = Math.min(1, Math.hypot(x, y)), go = push > .12, began = go && !INP.go, now = performance.now(); if (began && held.size) { if (now - MV.tap < 300) runOn(); MV.tap = now; }   // a direction key twice: run
  Object.assign(INP, { x, y, push, go, run: !!MV.run || JOY.run || (held.size > 0 && shift) }); if (go || still || !["ground", "slide", "swim", "fly"].includes(MV.mode)) { if (go) MV.idle = 0; } else if ((MV.idle += dt) > (MV.ran ? .4 : 5)) MV.run = 0; if (!MV.run) MV.ran = false; else if (go) MV.ran = true;   // stopping ends a run; asked for while standing, it waits for the first step
  if (go && action) act(null); if (DRIVE.now) { DRIVE.now.move(dt, INP); Object.assign(MV, { mode: "ground", vx: Math.sin(rotY) * speed, vz: Math.cos(rotY) * speed, rail: null, climb: 0, bank: 0, lift: 0, dashT: 0, skid: 0, flip: 0, roll: 0, want: 0, low: false, spWas: NaN }); refuel(dt * .75); return around(); }
  if (go) { const c = Math.cos(facing()), s = Math.sin(facing()); heading = Math.atan2(x * c + y * s, -x * s + y * c); }
  // another file moved or launched Emma: go along with it
  if (speed !== MV.spWas) { MV.vx = Math.sin(rotY) * speed; MV.vz = Math.cos(rotY) * speed; if (!speed) MV.sprint = MV.dashT = 0; } if (flying !== aloft() || (flying && vy !== MV.vyWas)) { if (flying) { setMode("air"); MV.rail = null; MV.launched = vy > 0; MV.dbl = false; airborne(); } else { MV.rail = null; setMode("ground"); vy = 0; } } if (riding && !["ground", "air", "swim"].includes(MV.mode)) { MV.rail = null; setMode(aloft() ? "air" : "ground"); }
  if (go && INP.run) MV.sprint = Math.min(1, MV.sprint + dt * 4.5); else if (MV.dashT <= 0 && (!flying || MV.mode === "fly")) MV.sprint = Math.max(0, MV.sprint - dt * (go ? 2.2 : 5));
  if (TOYS.load > 0 && MV.dashT <= 0 && !flying) { const w = Math.min(5, TOYS.load), hit = w > MV.load + .8 && speed > 5, k = Math.exp(-2.6 * w * dt) * (hit ? .82 : 1); MV.vx *= k; MV.vz *= k; if (hit) { squash = Math.max(squash, .4); BUZZ(15); } MV.load = w; } else MV.load = Math.max(0, MV.load - dt * 6); TOYS.load = 0;   // heavy things push back, and the first touch jolts
  const n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { if (MV.want > 0) { MV.want -= h; tryJump(); } for (const k of ["late", "dashOff", "off", "slam", "nookT", "passT", "bump", "slick"]) if (MV[k] > 0) MV[k] -= h; step1(h, p); }
  // breath comes back on the ground, and over coins
  if (MV.wait > 0) MV.wait -= dt; else if (!flying) refuel(dt * .75); if (flying) for (const c of COINS) if (Math.abs(c[0] - p.x) < 1.3 && Math.abs(c[2] - p.z) < 1.3 && Math.abs(c[1] - p.y - .6) < 1.5) { refuel(dt * 1.6); break; }
  speed = Math.hypot(MV.vx, MV.vz); if (speed < .02) speed = MV.vx = MV.vz = 0; flying = aloft(); swimming = MV.mode === "swim"; MV.spWas = speed; MV.vyWas = vy; if (flying) MV.under = standAt(p.x, p.z, p.y); folks(dt, p); rescue(dt, p);
  if (MV.dashT > 0) TOYS.push(p.x, p.y + .5, p.z, .6, MV.vx * 1.3, MV.vz * 1.3, 2.5); else TOYS.push(p.x, p.y + .5, p.z, riding ? .5 : MV.mode === "slide" || MV.mode === "fly" ? .5 : .36, MV.vx, MV.vz, vy);
  if (MV.rail) SFX.grind(clamp(speed / 18, 0, 1)); if (!flying && MV.skid > 0) SFX.skid(clamp(speed / 12, .2, 1));
  if (MV.dashT > 0 || (MV.mode === "fly" && speed > 14)) FX.trail(p.x, p.y + .6, p.z, "#fff3b0"); if (MV.mode === "rail") { FX.spark(p.x, p.y, p.z, "#ffc93c", 1); FX.trail(p.x, p.y + .1, p.z, "#ffc93c"); } if ((MV.skid > 0 || MV.mode === "slide") && (MV.dust += dt) > .06) { MV.dust = 0; FX.puff(p.x + Math.sin(rotY) * .2, p.y + .05, p.z + Math.cos(rotY) * .2, { n: 2, size: .25, up: .5 }); }
  // the camera comes round behind Emma while she goes forward, slowly, so a thumb held still keeps its direction. When the thumb eases back to straight ahead as the view turns, it comes faster. Held sideways or back it hardly turns at all
  { const th = Math.atan2(x, -y), air = MV.mode === "fly" || MV.mode === "glide", free = !fingers.size && now - view.touched > 1000, front = go ? clamp(-y / push, 0, 1) ** 2 : 0, with0 = go && !began && Math.abs(view.turn) > .02 ? clamp(turnTo(view.thumb, th) / dt / view.turn, 0, 1) : 0; view.with += (with0 - view.with) * ease(5, dt); view.thumb = th;
    let to = 0; if (MV.rail) to = turnTo(view.az, rotY + Math.PI) * 1.6; else if (go && y < push * .5 && MV.skid <= 0) { const d = turnTo(view.az, (flying ? rotY : heading) + Math.PI), most = (air ? .5 + 1.2 * front : .08 + .4 * front) + view.with * 1.3; to = clamp(d * 1.8, -most, most); } view.turn = free ? view.turn + (to - view.turn) * ease(5, dt) : 0; view.az += view.turn * dt; }
  const v = flying ? speed * .5 : speed; walkW = clamp(v / 1.2, 0, 1); phase += dt * (v < 2 ? v * 7.2 : 14.4 + (v - 2) * .72) * (riding ? .6 : 1); air += ((flying ? 1 : 0) - air) * ease(14, dt); squash *= 1 - ease(9, dt); MV.lift *= 1 - ease(17, dt); MV.flip = Math.max(0, MV.flip - dt); MV.roll = Math.max(0, MV.roll - dt);
  if (VW < 700 && speed > 4 && here !== MV.seen) { MV.seen = here; fold(true); }   // on a narrow screen the place card would cover Emma
  around();
}
// the capybara runs beside Emma and a step further from the camera, so it never stands in the picture's way. Where there is no room it follows in Emma's footsteps
const flank = { x: 0, z: 0, side: -1, k: 0 };
ON.step.push(dt => {
  const p = RIG.position, m = pal.mesh, f = facing(), c = Math.cos(f), s = Math.sin(f), cross = speed > 1 ? (MV.vx * c - MV.vz * s) / speed : 0; if (Math.abs(cross) > .5) flank.side = -Math.sign(cross);
  const X = c * flank.side * 1.3 - s * .45 - MV.vx * .05, Z = -s * flank.side * 1.3 - c * .45 - MV.vz * .05, e = ease(speed > 1 ? 4 : 1.6, dt); flank.x += (X - flank.x) * e; flank.z += (Z - flank.z) * e;
  const q = { x: p.x + flank.x, z: p.z + flank.z }, x0 = q.x, z0 = q.z, near = Math.hypot(pal.x - p.x, pal.z - p.z) < 4; pushOut(q, pal.y, .34); const fits = near && Math.hypot(q.x - x0, q.z - z0) < .6 && Math.abs(floorAt(q.x, q.z, pal.y + .3) - pal.y) < .5; if (!fits) flank.side *= Math.random() < dt * 2 ? -1 : 1;
  flank.k += ((fits && SAVE.friend && !riding && !action && !dance.on ? 1 : 0) - flank.k) * ease(5, dt); if (flank.k > .01) { m.position.x = lerp(m.position.x, q.x, flank.k); m.position.z = lerp(m.position.z, q.z, flank.k); m.position.y = Math.max(m.position.y, floorAt(m.position.x, m.position.z, pal.y + .3)); } if (Math.hypot(m.position.x - cam.position.x, m.position.z - cam.position.z) < 1.5 && !riding) m.visible = false;
});
function rescue(dt, p) {                             // never stuck: back to the last good spot when inside something, under the ground or hanging in the air
  if (!Number.isFinite(p.x + p.y + p.z + vy)) { p.set(...(MV.safe || [PLACES[0].at[0], 2, PLACES[0].at[1]])); calmDown(); vy = 0; speed = 0; return; }
  FEET.x = p.x; FEET.z = p.z; pushOut(FEET, p.y, .2); const inside = Math.hypot(FEET.x - p.x, FEET.z - p.z) > .06, under = p.y < groundH(p.x, p.z) - .6, hung = MV.mode === "air" && Math.abs(p.y - MV.was[1]) < .001 && Math.hypot(p.x - MV.was[0], p.z - MV.was[2]) < .001; MV.was[0] = p.x; MV.was[1] = p.y; MV.was[2] = p.z; MV.bad = inside || under || hung ? MV.bad + dt : Math.max(0, MV.bad - dt * 2);
  if (!flying && !swimming && !inside && !under && (MV.safeT -= dt) < 0) { MV.safeT = .6; MV.safe = MV.next || [p.x, p.y, p.z]; MV.next = [p.x, p.y, p.z]; }
  if (MV.bad > .7 && MV.safe) { const s = MV.safe; FX.puff(p.x, p.y + .5, p.z, { n: 10, color: "#fffdf4", size: .4, up: 1 }); calmDown(); MV.safe = s; MV.next = s; p.set(...s); vy = 0; speed = MV.spWas = 0; flying = false; }
}
function around() {                                 // what is close: the room Emma is in and the nearest thing to do
  const p = RIG.position;
  room = null; for (const r of ROOMS) { const dx = p.x - r.x, dz = p.z - r.z; if (p.y < r.top - .4 && Math.abs(r.c * dx - r.s * dz) < r.w && Math.abs(r.s * dx + r.c * dz) < r.d) room = r; }
  const g = QUESTS.now(), aim = g && QUESTS.aim(g); let hot = null, near = 9; if (!flying && !race.on) for (const h of HOT) { const d = Math.hypot(p.x - h.x, p.z - h.z) / h.r - (h.run ? .6 : 0); if (d >= (h.run ? .4 : 1) || (speed >= 7 && h !== spotNow) || (h.when && !h.when())) continue; const rank = d - (aim && Math.abs(aim[0] - h.x) + Math.abs(aim[1] - h.z) < .6 ? 2 : 0); if (rank < near) { hot = h; near = rank; } }   // in a crowd, the one the guide names
  if(p.x>8000 && !flying && !race.on && speed<4) hot=maltaPeople.actionFor(people.local) || hot;
  if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.05 && Math.abs(ball.y - p.y) < .8) hot = KICK;
  for (const b of PAD.all) if (b.act && (!hot || (b.act > 1 && !(hot.run && speed < 3.5))) && (speed < 3.5 || b.act > 1 || b.spot === spotNow) && b.when()) hot = b.spot || (b.spot = { label: b.text, run: b.down });   // pick up, throw: what is in the hands comes first, but standing next to a person you talk
  if (hot !== spotNow && (hot || spotNow === KICK || (MV.lost += 1) > 12)) { spotNow = hot; label(); } if (hot) MV.lost = 0;   // it stays a moment, so the button doesn't blink
}
const ACTS = [WAVE, DANCE];
// ---------- poses for every way of moving ----------
const W = {}, MODES = ["slide", "glide", "fly", "pound", "rail", "zip", "swim"], armsTo = (P, a, sx, sz, ex, ez = 0, more) => { if (a < .003) return; mixArm(P.arms.L, { sx, sz: -sz, ex, ez, ...more }, a); mixArm(P.arms.R, { sx, sz, ex, ez: -ez, ...more }, a); }, legTo = (L, a, hx, kx, hz = 0) => { L.hx = lerp(L.hx, hx, a); L.kx = lerp(L.kx, kx, a); L.hz = lerp(L.hz, hz, a); };
function addMove(P, t, dt) {
  const on = !riding && !DRIVE.now, w = (k, v, r = 12) => (W[k] = (W[k] || 0) + ((on ? v : 0) - (W[k] || 0)) * ease(r, dt)); for (const k of MODES) w(k, MV.mode === k ? 1 : 0, k === "pound" ? 22 : 11); const { slide, glide, fly, pound, rail, zip, swim } = W, L = P.legs.L, R = P.legs.R; P.pitch = P.roll = 0;
  const free = 1 - Math.max(slide, glide, fly, pound, rail, zip, swim), run = w("run", smooth(3, 6, speed) * (flying || MV.skid > 0 ? 0 : 1)) * free, fast = w("fast", smooth(7.4, 8.8, speed) * (flying || MV.skid > 0 ? 0 : 1), 7) * free, sn = Math.sin(phase);
  addWalk(P, phase, walkW * (1 - air) * free * (on ? 1 - run : 1 - rideW) * (DRIVE.now ? 0 : 1));
  if (run > .01) {                                  // a real run: high knees, bent arms, and at full sprint arms trailing back
    for (const [G, s] of [[L, sn], [R, -sn]]) { const c = s > 0 ? 1 : .45; legTo(G, run, -.15 + s * -.95 * (s > 0 ? 1 : .8), .35 + 1.25 * Math.max(0, Math.sin(phase + (G === L ? 1.3 : 1.3 + Math.PI))) * c + (s > 0 ? .4 * s : 0)); }
    mixArm(P.arms.L, { sx: .1 + .95 * sn, sz: -.22, ex: -1.35, ez: 0 }, run); mixArm(P.arms.R, { sx: .1 - .95 * sn, sz: .22, ex: -1.35, ez: 0 }, run); armsTo(P, fast, 1.05 + .08 * Math.sin(phase * 2), .42, -.12); P.bob += run * (.055 * Math.abs(Math.cos(phase)) - .02); P.hipRoll += .05 * sn * run; P.twist += .1 * sn * run * (1 - fast); P.pitch += .13 * run + .17 * fast; P.headX -= .1 * run + .1 * fast;
  }
  const rush = w("rush", MV.dashT > 0 ? 1 : 0, 26); if (rush > .01) { P.pitch += .62 * rush; armsTo(P, rush, 1.25, .5, -.1); legTo(L, rush, -.7, .9); legTo(R, rush, .7, .5); P.headX -= .4 * rush; }
  const skid = w("skid", MV.skid > 0 ? 1 : 0, 20); if (skid > .01) { P.pitch -= .38 * skid; armsTo(P, skid, -.5, 1.25, -.4); legTo(L, skid, -.75, .25, -.1); legTo(R, skid, -.2, .75, .1); P.y -= .05 * skid; }
  const knock = w("knock", MV.bump > 0 ? 1 : 0, 18); if (knock > .01) { P.pitch -= .42 * knock; armsTo(P, knock, -.75, .95, -.55); legTo(L, knock, -.55, .3); legTo(R, knock, .15, .6); P.headX += .25 * knock; }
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
  if (rail > .01) { P.y -= .1 * rail; const s = Math.sin(t * 5) * .12; P.turn = 1.05 * rail; P.roll += (s * .5 + MV.lean) * rail; mixArm(P.arms.L, { sx: -.2, sz: -1.45 + s, ex: -.2, ez: 0 }, rail); mixArm(P.arms.R, { sx: -.2, sz: 1.45 + s, ex: -.2, ez: 0 }, rail); legTo(L, rail, -.62, 1.05, -.34); legTo(R, rail, -.62, 1.05, .34); P.headY -= .8 * rail; }
  if (zip > .01) { const s = Math.sin(t * 3.4) * .12; P.pitch -= (.22 + s * .6) * zip; P.roll += MV.lean * zip; armsTo(P, zip, -.12, 2.95, -.05, 0, { curl: 1.3 }); legTo(L, zip, -.5 + s, .5); legTo(R, zip, -.25 - s, .7); }
  if (swim > .01) {                                 // treading water when still; a front crawl on top of it when she goes: one arm over, one arm pulling, and the body rolls with them
    const k = clamp(speed / 2.5, 0, 1), s0 = W.stroke || 0, s = (W.stroke = s0 + dt * (2.6 + 4.6 * k)), o = .5 + .5 * Math.sin(s); if (swim > .5 && k > .25 && Math.floor(s / Math.PI) > Math.floor(s0 / Math.PI)) SFX.swim(); P.pitch += (.12 + 1.12 * k) * swim; P.y += (.1 + .3 * k) * swim; P.roll += .34 * Math.sin(s) * k * swim; P.headX -= .95 * k * swim; armsTo(P, swim * (1 - k), -1.35 + .5 * o, .35 + 1 * o, -.5 + .4 * o);
    for (const [n, i, q] of [["L", -1, s], ["R", 1, s + Math.PI]]) { const over = Math.max(0, -Math.sin(q)); mixArm(P.arms[n], { sx: -1.5 - 1.5 * Math.cos(q), sz: i * (.2 + 1 * over), ex: -.15 - .8 * over, ez: 0, curl: .1 }, swim * k); legTo(P.legs[n], swim, .12 + .34 * i * Math.sin(s * 2.4), .3); }
  }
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
  const k = W.glide || 0; GEAR.kite.visible = k > .05; if (GEAR.kite.visible) { GEAR.kite.position.set(0, 1.47, -.02); GEAR.kite.rotation.set(.34 + Math.sin(t * 5) * .03, 0, MV.bank * .5); GEAR.kite.scale.setScalar(k); } GEAR.bar.visible = MV.mode === "zip"; if (GEAR.bar.visible) { GEAR.bar.position.set(0, HANG, 0); GEAR.bar.rotation.y = rotY; }
  if (!WINDS.length) return; if (!GEAR.wind) { const g = new THREE.PlaneGeometry(.07, 1.5); GEAR.wind = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), 48); GEAR.wind.frustumCulled = false; scene.add(GEAR.wind); }
  const p = RIG.position; let n = 0; for (const w of WINDS) { if (n > 32 || Math.hypot(w.x - p.x, w.z - p.z) > RN + 14) continue; const y0 = Math.max(w.y ?? groundH(w.x, w.z), WATER), H = w.top - y0; for (let i = 0; i < 16; i++) { const u = (hash2(i, 5) + t * w.up / H * (.7 + .5 * hash2(i, 9))) % 1, a = i * 2.4 + u * 3.4, r = w.r * (.35 + .6 * hash2(i, 3)), f = Math.sin(u * Math.PI); mtx.compose(tmp.set(w.x + Math.cos(a) * r, y0 + u * H, w.z + Math.sin(a) * r), quat.setFromAxisAngle(UP, view.az), siz.set(f, .4 + f, 1)); GEAR.wind.setMatrixAt(n++, mtx); } } GEAR.wind.count = n; GEAR.wind.instanceMatrix.needsUpdate = true;
}
// Emma's shadow lies on whatever is below, roofs too
ON.draw.push(() => { const p = RIG.position; if (flying && MV.mode !== "zip" || p.y > groundH(p.x, p.z) + .5) { const f = standAt(p.x, p.z, p.y); shade.position.y = Math.max(f, WATER) + .045; shade.scale.setScalar(clamp(1 - (p.y - f) * .12, .35, 1) * (1 + rideW)); } });

// ---------- camera ----------
let holed = [];
{ // leaves the camera keeps out of: they live with their chunk, and the ones around Emma are gathered now and then
  const list = []; let at = [1e9, 0], age = 0; CROWNS.add = (x, y, z, r) => { const c = target || cell(keyOf(x, z)); (c.crowns || (c.crowns = [])).push([x, y, z, r]); };
  CROWNS.near = (x, z) => { if (++age < 40 && Math.abs(x - at[0]) + Math.abs(z - at[1]) < 3) return; age = 0; at = [x, z]; list.length = 0; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = x + i * CH, Z = z + j * CH, c = cellAt(X, Z), w = chunkAt(X, Z); for (const l of [c && c.crowns, w && w.wild && w.wild.crowns]) if (l) for (const q of l) if (Math.abs(q[0] - x) < 13 && Math.abs(q[2] - z) < 13) list.push(q); } };
  CROWNS.hit = (x, y, z) => { for (const [a, b, c, r] of list) { const u = x - a, v = (y - b) * 1.25, w = z - c, R = r + .25; if (u * u + v * v + w * w < R * R) return 1; } return 0; };
}
const TRIES = [0, 0, .34, 0, -.34, 0, 0, .3, .34, .3, -.34, .3, .7, .1, -.7, .1, 0, .62, .7, .45, -.7, .45, 1.05, .2, -1.05, .2, 1.5, .1, -1.5, .1, 0, -.2];   // round and up from where the player looks: the first that is free wins
function sight(az, el, want, h) {                      // how far back the camera can stand on that side: walls stop it, and it never ends up in leaves
  const c = Math.cos(el), dx = Math.sin(az) * c, dz = Math.cos(az) * c, dy = Math.sin(el); let d = want; for (let s = .3; s <= want; s += .16) { const y = view.y + h + dy * s; if (blocked(view.x + dx * s, y, view.z + dz * s) || (room && y > room.top - .2)) { d = Math.max(.15, s - .3); break; } }
  const free = d; while (d > 2.3 && CROWNS.hit(view.x + dx * d, view.y + h + dy * d, view.z + dz * d)) d -= .3; view.leafy = d <= 2.3 && free > 2.3; return d;
}
// Keep small, low subjects visible beside the player on arrival. Fade
// back to the usual follow camera as soon as the player moves or turns.
let shoulderTarget=null;
ON.put.push(place=>{
  const side={hypogeum:1,triton:1,rinella:-1,gardjola:1,spinola:1,catacombs:1,redtower:1,qim:1,mnajdra:1,tarxien:1,mdina:1,grotto:1,peters:1,dingli:-1}[place.id];
  shoulderTarget=side ? {x:place.at[0],z:place.at[1],az:view.az,side,fountain:place.id==="triton"} : null;
});
function camera(dt, snap) {
  const p = RIG.position, still = calm || OPT.still, k = snap ? 1 : ease(9, dt), fast = view.fast = snap ? 0 : (view.fast || 0) + (smooth(5, 20, speed) - (view.fast || 0)) * ease(3, dt), high = view.high = snap ? 0 : (view.high || 0) + ((MV.mode === "fly" ? 1 : MV.mode === "glide" || MV.mode === "zip" ? .6 : 0) - (view.high || 0)) * ease(2.5, dt);
  const wall = s => blocked(p.x + MV.vx * s, p.y + .9, p.z + MV.vz * s), lead = wall(.08) || wall(.16) ? 0 : .16; view.x += (p.x + MV.vx * lead - view.x) * k; view.z += (p.z + MV.vz * lead - view.z) * k;   // look a little ahead of where Emma runs, but never into a wall
  if (!flying || snap) view.base = p.y; const hop = MV.mode === "air" && p.y > view.base && p.y - view.base < 1.5 ? view.base + (p.y - view.base) * .35 : p.y; view.y += (hop + (high > .1 || vy < -12 || (DRIVE.now && flying) ? vy : flying ? 0 : MV.climb) * .13 - view.y) * (snap ? 1 : ease(8, dt));   // small jumps leave the horizon still
  const fountain=shoulderTarget?.fountain && !TALK.on && !DRIVE.now ?
    (1-smooth(.1,4.5,Math.hypot(p.x-shoulderTarget.x,p.z-shoulderTarget.z)))*
    (1-smooth(.05,.66,Math.abs(turnTo(shoulderTarget.az,view.az)))) : 0;
  const h = DRIVE.now && DRIVE.now.camH || 1.12 + rideW * .42 + 1.36*fountain, tall = cam.aspect < 1 ? 1.22 : 1, want = room ? Math.min(view.d, 3.4) : (view.d + (DRIVE.now ? 0 : fast * 1.2) + high * .2) * tall, el0 = room ? clamp(view.el, .2, .5) : view.el + (MV.mode === "glide" ? .1 : 0) * high + high * (.16 * smooth(9, 26, p.y) - .15 * fast);
  // something in the way: look for a better place nearby, a little round or higher up, and glide there. Ten times a second is plenty
  CROWNS.near(p.x, p.z); if (snap || !((view.tick = (view.tick || 0) + 1) % 6)) { const need = Math.min(want, room ? 2.4 : 3.5); let best = -9, pick = 0; for (let i = 0; i < TRIES.length; i += 2) { const a = TRIES[i], e = TRIES[i + 1]; if (fingers.size && a) continue; const d = sight(view.az + a, clamp(el0 + e, -.1, 1.2), need, h), s = Math.min(d, need) / need - (view.leafy ? .3 : 0) - Math.abs(a) * .3 - Math.abs(e) * .3 + (i === view.pick ? .1 : 0); if (s > best) { best = s; pick = i; } if (!i && s > .98 && !view.pick) break; } view.pick = pick; }
  const glide = (v, to, most) => (snap ? to : v + clamp((to - v) * ease(4, dt), -most * dt, most * dt)); view.swing = glide(view.swing, TRIES[view.pick], 1.1); view.up = glide(view.up || 0, TRIES[view.pick + 1], .9);
  const el = clamp(el0 + view.up, p.x>8000 ? -.8 : -.12, 1.25), az = view.az + view.swing, c = Math.cos(el), dx = Math.sin(az) * c, dz = Math.cos(az) * c, dy = Math.sin(el), open = sight(az, el, want, h); let d = Math.max(open, room ? 1.7 : Math.min(want, 2.2));   // in a tight corner it stays back and looks through the wall
  view.now = snap ? d : view.now + clamp((d - view.now) * ease(d < view.now ? 14 : 3, dt), -18 * dt, 5 * dt); d = view.now;
  let aim=0;
  if(shoulderTarget && !room && !TALK.on && !DRIVE.now) {
    const {x,z,az:initial,side}=shoulderTarget;
    const fade=1-smooth(.05,shoulderTarget.fountain?4.5:1.6,Math.hypot(p.x-x,p.z-z));
    aim=side*fade*(1+.51*fountain)*(1-smooth(.02,.52,Math.abs(turnTo(initial,az))))*Math.min(.99,.74*cam.aspect,d*.26);
    if(fade===0) shoulderTarget=null;
  }
  // Test the displaced sight line at the same height as the main arm.
  if(aim) for(let u=.25;u<=1;u+=.125) {
    if(blocked(view.x+dx*d*u+Math.cos(az)*aim,view.y+h+dy*d*u,view.z+dz*d*u-Math.sin(az)*aim)) {
      aim=0;break;
    }
  }
  view.shoulder=snap || !aim && !shoulderTarget ? aim : lerp(view.shoulder||0,aim,k);
  const sx=Math.cos(az)*view.shoulder,sz=-Math.sin(az)*view.shoulder;
  const X = view.x + dx * d+sx, Z = view.z + dz * d+sz, Y = Math.max(view.y + h + dy * d, groundH(X, Z) + .3, -.05); cam.position.set(X, Y, Z); cam.lookAt(view.x+sx, view.y + h + (p.x>8000 ? Math.max(0,Y-view.y-h-dy*d) : 0) + .22 * clamp((d - 1.5) / 4, 0, 1), view.z+sz); if (!still && Math.abs(MV.bank) > .01) cam.rotateZ(-MV.bank * .16 * high); view.kick = (view.kick || 0) * (1 - ease(5, dt)); { const f = (cam.aspect > 1.9 ? 42 : cam.aspect < .7 ? 52 : 46) + (p.x>8000 ? maltaSites.lens(p.x,p.z,cam.aspect) : 0) + fountain*5 + (still ? 0 : fast * 16 + view.kick); if (Math.abs(f - cam.fov) > .02) { cam.fov = f; cam.updateProjectionMatrix(); } }   // the lens widens with speed
  { const side = dance.on && VW > 700 ? .12 : 0, up = dance.on && VW <= 700 ? .22 : 0; view.ox = (view.ox || 0) + (side - (view.ox || 0)) * k; view.oy = (view.oy || 0) + (up - (view.oy || 0)) * k; if (view.ox + view.oy > .002) cam.setViewOffset(VW, VH, view.ox * VW, view.oy * VH, VW, VH); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); } cam.updateMatrixWorld();
  if(TALK.on && talk.who.walker) {
    const w=talk.who.walker;
    cam.lookAt(lerp(view.x,w.x,.53),lerp(view.y,w.y,.53)+.96,lerp(view.z,w.z,.53));
    cam.updateMatrixWorld();
  }
  EMMA.root.visible = d > .85; uFeet.value = p.y + .12; tmp.set(p.x, p.y + .7, p.z).project(cam); const px = gl.getPixelRatio(), H = VH * px; uHole.value.set((tmp.x + 1) / 2 * VW * px, (tmp.y + 1) / 2 * H, H * clamp(1.5 / d, .16, .6) * (view.see = lerp(view.see || 1, d > open + .3 ? 1.7 : 1, ease(8, dt))), d - .75);
  const near = new Set(); for (let i = 0; i < 4; i++) { const u = .25 + i * .25, a = lerp(p.x, X, u), b = lerp(p.z, Z, u); for (const [i, j] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { const c = chunkAt(a + i, b + j); if (c && c.near && c.near[0]) near.add(c.near[0]); } } for (const m of holed) if (!near.has(m) && m.material === MAT_HOLE) m.material = MAT; holed = [...near].filter(m => m.material === MAT || m.material === MAT_HOLE); for (const m of holed) m.material = MAT_HOLE;
}
