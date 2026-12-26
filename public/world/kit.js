// The meeting point of the world's scripts: hooks, on-screen buttons and small shared interfaces. Loaded right after engine.js.
// Every name here works from the start, even when the script that fills it in is missing.
"use strict";
const ON = { setup: [], step: [], draw: [], put: [] };   // setup() once, step(dt, t) each frame, draw(dt, t) right before drawing, put(place) after travelling
const INP = { x: 0, y: 0, push: 0, go: false, run: false };   // what the player asks for: x right, y towards the camera, from -1 to 1

// Buttons. { id, text (or a function), key: "KeyQ", when: () => bool, down(), up() }, and if you like alt (a second key), icon (an svg path in a 24 box), skill (a name in SKILL), rank (default 5; the lowest win when more than five want to show).
// Shown on the pad on phones and bound to the key everywhere. move.js fills in build().
const PAD = { all: [], add(b) { PAD.all.push(b); return b; }, key(e) { const b = PAD.all.find(b => (b.key === e.code || b.alt === e.code) && (b.skill === undefined || SKILL[b.skill]) && (!b.when || b.when())); if (!b) return false; if (!e.repeat) { b.on = true; b.down && b.down(); } return true; }, up(code) { for (const b of PAD.all) if ((b.key === code || b.alt === code) && b.on) { b.on = false; b.up && b.up(); } }, build() {} };

const FLYAT = 5;                                        // stars it takes to fly for good
const SKILL = { run: true, dash: true, double: true, glide: true, fly: false };   // what Emma can do; the game unlocks, move.js obeys
const ENERGY = { now: 1, max: 1 };                       // fuel for dashing and flying, 0 to max; move.js spends and refills it
const DRIVE = { now: null, enter(v) { DRIVE.now = v; }, leave() { DRIVE.now = null; } };   // now: { name, move(dt, INP), pose(P, t, dt), camH, camD }. Replaces walking while set
const FX = { puff() {}, ring() {}, trail() {}, spark() {}, splash() {}, text() {}, shake() {}, kick() {}, slow() {} };   // juice.js fills these in
const TOYS = { list: [], add() { return null; }, push() {}, blast() {}, throwOne() {} };   // toys.js fills these in
const COMBO = { add() {} };                             // COMBO.add("Backflip", 200): the game counts tricks into a combo
const COINS = [];                                       // [x, y, z] of every coin in the air or on the ground; game.js draws and collects
const RAILS = [];                                       // { pts: [[x, y, z], ...], kind: "rail" | "zip" }: move.js lets Emma grind or hang from them, and draws them
const WINDS = [];                                       // { x, z, r, top, up }: rising air for gliding; move.js applies and draws it
