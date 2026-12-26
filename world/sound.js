// Sound and music, all made by the browser with Web Audio. Loaded before game.js.
// Effects, call any time (they stay silent until the first tap, when muted, or when too many play at once):
//   moving   SFX.step() jump() double() dash() land() thud() splash(power) boing() boost() whoosh()
//   things   SFX.kick() bump(power) pop() crash() tick() snap() beep(hz)
//   rewards  SFX.fruit() coin(chain) star() unlock() done() win() lose() no() cheer() crowd() pup() squeak()
//   lasting  SFX.wind(0 to 1) grind(0 to 1): call every frame while it lasts, they fade out by themselves
// Music follows speed and flight by itself (SND.energy, SND.air, set by juice.js). Set SND.hot = true during a challenge for the full band.
"use strict";
const SND = { ctx: null, out: null, next: 0, i: 0, voices: 0, energy: .2, air: 0, hot: false, ground: "grass", tune: "", mixAt: 0 };
const { SFX, tone, hiss, music, ambience } = (() => {   // the rest stays in here, so its short names clash with nobody's
const MAXV = LOW ? 18 : 30, hz = n => 440 * 2 ** ((n - 69) / 12), sounding = () => SND.ctx && SND.ctx.state === "running";
function wake() { if (!SND.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; wire(new C()); } if (SND.ctx.state === "suspended" && !document.hidden) SND.ctx.resume().catch(() => {}); }
for (const n of ["pointerup", "keydown", "touchend"]) addEventListener(n, wake, { passive: true });
document.addEventListener("visibilitychange", () => { if (SND.ctx) document.hidden ? SND.ctx.suspend() : SND.ctx.resume().catch(() => {}); });
function wire(c) {                                    // effects, music and ambience -> volume -> limiter; one shared echo
  const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = c.createDynamicsCompressor(), post = gain(.75, c.destination); lim.threshold.value = -10; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .18; lim.connect(post);
  SND.ctx = c; SND.out = gain(SAVE.mute ? 0 : .5, lim); SND.fx = gain(1, SND.out); SND.amb = gain(1, SND.out); SND.mus = gain(1, SND.out);
  const d = c.createDelay(1), soft = c.createBiquadFilter(), again = gain(.36, d); d.delayTime.value = .31; soft.type = "lowpass"; soft.frequency.value = 2400; d.connect(soft); soft.connect(again); soft.connect(gain(.8, SND.out)); SND.echo = d;
  SND.mix = {}; for (const [k, v, wet] of [["keys", 1, .16], ["lead", 1, .4], ["pad", .2, .25], ["bass", .3, 0], ["perc", .4, .05], ["drums", 0, .06]]) { SND.mix[k] = gain(v, SND.mus); if (wet) SND.mix[k].connect(gain(wet, d)); }
}
const voice = s => { SND.voices++; s.addEventListener("ended", () => { SND.voices--; }, { once: true }); };
function tone(f, d = .15, { type = "triangle", v = .2, at = 0, to = f, a = .008, wet = 0 } = {}) { const c = SND.ctx; if (!sounding() || SND.voices > MAXV) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .02)); o.connect(g).connect(SND.fx); if (wet) g.connect(SND.echo); voice(o); o.start(t); o.stop(t + d + .03); }
function noiseBuf() { if (!noiseBuf.b) { const c = SND.ctx, n = c.sampleRate * 2; noiseBuf.b = c.createBuffer(1, n, c.sampleRate); const a = noiseBuf.b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; } return noiseBuf.b; }
function hiss(d = .08, v = .1, f = 1800, at = 0, { to = f, q = 1, a = 0, type = "bandpass" } = {}) { const c = SND.ctx; if (!sounding() || SND.voices > MAXV) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = noiseBuf(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(a ? .0001 : v, t); if (a) g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .02)); s.connect(b).connect(g).connect(SND.fx); voice(s); s.start(t, Math.random()); s.stop(t + d + .02); }
const run = (notes, gap, d, o = {}) => notes.forEach((n, i) => tone(hz(n), d, { ...o, at: (o.at || 0) + i * gap }));

const STEPS = {                                       // one footstep on each kind of ground
  grass: r => { hiss(.07, .05, 2600 + r * 900, 0, { a: .012 }); hiss(.05, .05, 420, 0); }, sand: r => hiss(.1, .075, 1300 + r * 400, 0, { a: .02 }), dirt: r => { hiss(.06, .07, 620 + r * 300); tone(110 + r * 20, .05, { v: .05, type: "sine" }); },
  stone: r => { hiss(.035, .075, 2100 + r * 700); tone(230 + r * 50, .04, { v: .045, type: "sine" }); }, wood: r => { tone(165 + r * 45, .08, { to: 110, v: .12, type: "sine" }); hiss(.03, .05, 1100); }, water: r => hiss(.16, .08, 900 + r * 500, 0, { to: 1900 }),
};
const SCALE5 = [0, 2, 4, 7, 9], drone = (k, v, f) => { if (v > .01) loop(k, v, f); };
const SFX = {
  step: () => STEPS[SND.ground](Math.random()), jump: () => { tone(300, .16, { to: 620, v: .12 }); hiss(.08, .04, 900, 0, { to: 1800 }); }, double: () => { tone(430, .13, { to: 860, v: .11 }); tone(645, .16, { to: 1290, v: .07, at: .05, wet: 1 }); hiss(.18, .07, 1200, 0, { to: 3200, a: .03 }); }, dash: () => { hiss(.34, .5, 500, 0, { to: 3400, a: .04, q: .7 }); tone(190, .26, { to: 560, v: .11, type: "sawtooth" }); }, whoosh: () => hiss(.3, .3, 700, 0, { to: 2200, a: .1 }),
  land: () => { hiss(.08, .11, 420); tone(130, .08, { to: 70, v: .12, type: "sine" }); }, thud: () => { tone(105, .3, { to: 38, v: .5, type: "sine" }); hiss(.2, .2, 260, 0, { q: .6 }); hiss(.3, .06, 1500, .02); }, splash: (k = 1) => { hiss(.4, .36 * Math.min(1.5, k), 1100, 0, { to: 600 }); hiss(.25, .15 * Math.min(1.5, k), 3200, .05, { a: .03 }); for (let i = 0; i < 3; i++) tone(500 + Math.random() * 500, .07, { to: 1200 + Math.random() * 400, v: .035, at: .1 + i * .07, type: "sine" }); }, boing: () => { tone(180, .35, { to: 760, v: .2, type: "sine" }); tone(90, .3, { to: 380, v: .1 }); }, boost: () => { tone(420, .3, { to: 1250, v: .12, type: "sawtooth" }); hiss(.3, .24, 900, 0, { to: 3600, a: .03 }); },
  kick: () => { tone(170, .12, { to: 70, v: .35, type: "sine" }); hiss(.05, .16, 900); }, bump: (k = 1) => { tone(150, .1, { to: 75, v: .22 * Math.min(1.6, k), type: "sine" }); hiss(.05, .1 * Math.min(1.6, k), 700); }, pop: () => { tone(420, .07, { to: 1100, v: .16, type: "sine" }); hiss(.03, .08, 2600); }, crash: () => { hiss(.5, .22, 900, 0, { to: 300, q: .5 }); for (let i = 0; i < 5; i++) tone(180 + Math.random() * 420, .09, { v: .08, at: i * .06 + Math.random() * .04, type: "square" }); }, tick: () => { tone(1250, .035, { v: .07, type: "sine" }); hiss(.02, .05, 3600); }, snap: () => { hiss(.05, .3, 3200); hiss(.06, .2, 2200, .08); }, beep: f => tone(f, .14, { v: .14, type: "square" }),
  fruit: () => run([81, 86, 91], .06, .16, { v: .13 }), coin: (n = 0) => { const k = Math.min(n, 14), b = 83 + SCALE5[k % 5] + 12 * Math.floor(k / 5); tone(hz(b), .07, { v: .13, type: "square" }); tone(hz(b + 5), .26, { v: .12, type: "square", at: .06, wet: 1 }); }, star: () => { run([67, 71, 74, 79, 83, 86, 91], .065, .3, { v: .13, wet: 1 }); run([79, 83, 86], 0, .9, { v: .07, at: .46, wet: 1 }); hiss(.7, .04, 7000, .1, { a: .3 }); }, unlock: () => { run([60, 67, 72], .11, .22, { v: .12, type: "square" }); run([64, 67, 72, 76, 79], 0, .9, { v: .085, at: .36, wet: 1 }); tone(hz(36), .6, { v: .2, at: .36, type: "sine" }); },
  done: () => run([72, 76, 79, 84, 88], .1, .32, { v: .15, wet: 1 }), win: () => { run([67, 72, 76, 79], .1, .16, { v: .13, type: "square" }); run([72, 76, 79, 84], 0, .8, { v: .08, at: .42, wet: 1 }); SFX.crowd(); }, lose: () => { run([67, 63, 60], .17, .26, { v: .12 }); tone(hz(48), .7, { to: hz(43), v: .13, at: .5, type: "sawtooth" }); }, no: () => tone(220, .25, { to: 150, v: .1, type: "square" }),
  crowd: () => { for (let i = 0; i < 4; i++) hiss(1.1, .26, 800 + i * 420, i * .05, { to: 1100 + i * 420, a: .25, q: 2.5 }); for (let i = 0; i < 3; i++) tone(1500 + Math.random() * 500, .3, { to: 2300, v: .018, at: .2 + i * .22, type: "sine" }); }, cheer: () => { SFX.crowd(); SFX.done(); }, pup: () => { tone(900, .09, { to: 1400, v: .07 }); tone(1000, .09, { to: 1500, v: .07, at: .13 }); }, squeak: () => { tone(1150, .11, { to: 1750, v: .05, type: "sine", a: .02 }); tone(1500, .16, { to: 1050, v: .045, type: "sine", at: .13, a: .02 }); },
  wind: v => drone("wind", v, 350 + v * 1100), grind: v => drone("grind", v, 1900 + v * 1500),
};
// sounds that last: looped noise through a filter, started when first asked for and removed when nobody asks any more
const LOOPS = { wind: ["bandpass", .7, .26, "fx"], grind: ["bandpass", 7, .5, "fx"], sea: ["lowpass", .4, .2, "amb"], town: ["lowpass", .5, .34, "amb"] }, loops = {};
function loop(k, v, f) {
  if (!sounding()) return; const c = SND.ctx, [type, q, top, bus] = LOOPS[k]; let l = loops[k]; if (!l) { l = loops[k] = { s: c.createBufferSource(), b: c.createBiquadFilter(), g: c.createGain(), v: 0, f: 0, seen: 0 }; l.s.buffer = noiseBuf(); l.s.loop = true; l.b.type = type; l.b.Q.value = q; l.b.frequency.value = f; l.g.gain.value = 0; l.s.connect(l.b).connect(l.g).connect(SND[bus]); l.s.start(0, Math.random()); }
  l.seen = c.currentTime; if (Math.abs(v - l.v) > .015 || Math.abs(f - l.f) > 40) { l.v = v; l.f = f; l.g.gain.setTargetAtTime(v * top, c.currentTime, .12); l.b.frequency.setTargetAtTime(f, c.currentTime, .12); }
}
function hushLoops() { const t = SND.ctx.currentTime; for (const k in loops) { const l = loops[k]; if (l.v && t - l.seen > .4) { l.v = 0; l.g.gain.setTargetAtTime(0, t, .15); } else if (!l.v && t - l.seen > 1.6) { l.s.stop(); l.s.disconnect(); l.g.disconnect(); delete loops[k]; } } }

// ---------- what each place sounds like: waves, birds, far traffic, an arcade down the street ----------
const amb = { t: 0, call: 0 };
function ambience(dt) {
  if (!sounding() || (amb.t -= dt) > 0) return; amb.t = .2; hushLoops(); if (SAVE.mute) return; const t = SND.ctx.currentTime, p = RIG.position, near = id => { const P = PLACES.find(q => q.id === id); return P ? 1 - smooth(-6, 26, rectDist(p.x, p.z, P)) : 0; }, night = U.uNight.value, shore = 1 - smooth(4, 24, landDist(p.x, p.z)), city = near("city");
  loop("sea", shore * (.62 + .38 * Math.sin(t * .75) * Math.sin(t * .31 + 1)), 420 + 260 * (.5 + .5 * Math.sin(t * .75))); loop("town", Math.max(city, near("tokyo") * .6) * (.7 + .3 * Math.sin(t * .23)), 150);
  if (t < amb.call || dance.on) return; amb.call = t + 2.5 + Math.random() * 5; const r = Math.random();
  if (near("tokyo") > .5) run([0, 2, 4, 7, 9, 12].map(n => 74 + n).sort(() => Math.random() - .5).slice(0, 4), .09, .07, { type: "square", v: .009, wet: 1 });
  else if (city > .5 && r < .55) hiss(2.6, .02, 300, 0, { to: 620, a: 1.2 });
  else if (night < .4) { const f = 2300 + r * 1900, n = 2 + Math.floor(r * 4); for (let i = 0; i < n; i++) tone(f * (1 + (i % 2) * .14), .09, { to: f * (r < .5 ? 1.35 : .8), v: .014, at: i * (.11 + r * .05), type: "sine", a: .02, wet: 1 }); }
  else for (let i = 0; i < 5; i++) tone(4300, .03, { v: .006, at: i * .055, type: "sine" });
}

// ---------- instruments: each one is worked out once into a short recording, so a note costs next to nothing ----------
const BANK = {}, RATE = 24000, decay = (t, k) => Math.exp(-t * k), sn = (f, t) => Math.sin(TAU * f * t), rand = mulberry32(12), white = () => rand() * 2 - 1;
const highs = () => { let last = 0; return () => { const w = white(), y = w - last; last = w; return y * .6; }; };
const string0 = n => { const N = Math.round(RATE / hz(n)), a = Float32Array.from({ length: N }, white), b = a.map((v, i) => (v + a[(i + 1) % N] + a[(i + 2) % N]) / 3), mid = b.reduce((x, y) => x + y) / N; b.forEach((v, i) => { b[i] = v - mid; }); let p = 0; return { hz: RATE / (N + .5), fn: t => { const q = (p + 1) % N, v = b[p]; b[p] = (b[p] + b[q]) * .4985; p = q; return v * Math.min(1, t * 400); } }; };   // a plucked nylon string
const RECIPES = [
  ["nylon0", 1.5, () => string0(50)], ["nylon1", 1.2, () => string0(62)], ["nylon2", .9, () => string0(74)],
  ["keys0", 1.6, () => ({ hz: 262, fn: t => Math.sin(TAU * 262 * t + 1.5 * decay(t, 5) * sn(262, t)) * decay(t, 2.4) + .12 * sn(262 * 7, t) * decay(t, 16) })], ["keys1", 1.2, () => ({ hz: 524, fn: t => Math.sin(TAU * 524 * t + 1.1 * decay(t, 6) * sn(524, t)) * decay(t, 3.2) + .08 * sn(524 * 5, t) * decay(t, 18) })],
  ["bass", 1.1, () => ({ hz: 65.4, fn: t => Math.tanh(1.5 * (sn(65.4, t) + .5 * sn(130.8, t) * decay(t, 4) + .22 * sn(196.2, t) * decay(t, 7))) * decay(t, 2.6) })], ["synbass", .8, () => ({ hz: 65.4, fn: t => { let v = 0; for (let k = 1; k < 9; k++) v += sn(65.4 * k, t) / k * decay(t, k * 1.5); return v * decay(t, 2.2); } })],
  ["flute", 1.3, () => { let ph = 0; return { hz: 523, fn: t => { ph += TAU * 523 * (1 + .006 * Math.min(1, t * 3) * Math.sin(t * 33)) / RATE; return (Math.sin(ph) + .16 * Math.sin(2 * ph) + .06 * Math.sin(3 * ph) + .03 * white()) * Math.min(1, t * 22) * decay(t, 1.1); } }; }],
  ["synth", 1.3, () => { let ph = 0; return { hz: 523, fn: t => { ph += TAU * 523 * (1 + .005 * Math.min(1, t * 3) * Math.sin(t * 35)) / RATE; let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(k * ph) / k * decay(t, k * .8); return v * Math.min(1, t * 90) * decay(t, 1.3); } }; }],
  ["pad", 1, () => ({ hz: 131, loop: true, fn: (t, ch) => { let v = 0; for (let k = 1; k < 6; k++) v += (sn(131 * k + 1, t + ch * .11) + sn(131 * k, t + ch * .23)) / k ** 1.7; return v; } }), 2],
  ["kick", .32, () => ({ fn: t => Math.sin(TAU * (46 * t + 3.4 * (1 - decay(t, 32)))) * decay(t, 10) + .2 * white() * decay(t, 260) })], ["surdo", .6, () => ({ fn: t => Math.sin(TAU * (62 * t + .7 * (1 - decay(t, 28)))) * decay(t, 6) })], ["rim", .1, () => ({ fn: t => (sn(1720, t) + .7 * sn(980, t) + .3 * white()) * decay(t, 65) })],
  ["snare", .24, () => { const w = highs(); return { fn: t => (w() * decay(t, 17) + .55 * sn(188, t) * decay(t, 26)) }; }], ["clap", .22, () => { const w = highs(); return { fn: t => w() * (decay(t % .011, 200) * (t < .033 ? 1 : 0) + decay(t, 22) * (t < .033 ? .3 : .9)) }; }], ["shaker", .09, () => { const w = highs(); return { fn: t => w() * Math.min(1, t * 60) * decay(t, 46) }; }], ["hat", .06, () => { const w = highs(); return { fn: t => w() * decay(t, 75) }; }], ["open", .3, () => { const w = highs(); return { fn: t => w() * decay(t, 13) }; }], ["tamb", .09, () => ({ fn: t => (sn(860, t) + .5 * sn(1490, t) + .25 * white()) * decay(t, 58) })],
];
function bake([name, d, make, ch = 1]) {
  const n = Math.round(d * RATE), buf = SND.ctx.createBuffer(ch, n, RATE), end = Math.round(.03 * RATE); let r, top = 0; for (let c = 0; c < ch; c++) { r = make(); const a = buf.getChannelData(c); for (let i = 0; i < n; i++) { a[i] = r.fn(i / RATE, c); top = Math.max(top, Math.abs(a[i])); } if (!r.loop) for (let i = 0; i < end; i++) a[n - 1 - i] *= i / end; }
  for (let c = 0; c < ch; c++) { const a = buf.getChannelData(c); for (let i = 0; i < n; i++) a[i] /= top; } BANK[name] = { buf, hz: r.hz, loop: !!r.loop };
}
function play(name, bus, at, v, note = 0, len = 0) {
  const c = SND.ctx, B = BANK[name], s = c.createBufferSource(), g = c.createGain(); s.buffer = B.buf; s.loop = B.loop; if (note) s.playbackRate.value = hz(note) / B.hz; g.gain.value = B.loop ? 0 : v; if (B.loop) g.gain.setTargetAtTime(v, at, .5); s.connect(g).connect(SND.mix[bus]); s.start(at);
  if (len) { g.gain.setTargetAtTime(0, at + len, B.loop ? .45 : .05); s.stop(at + len + (B.loop ? 2.4 : .3)); }
}

// ---------- the score: a bossa in the hills, light funk in the city, dreamy synths in Tokyo ----------
// one character per step: a number is how loud, a dot is silence. "sing" holds melodies as steps of the scale.
const TUNES = {
  hills: { gap: .222, swing: 0, bar: 8, keys: "nylon", bassy: "bass", lead: "flute", root: 62, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[38, 54, 57, 61, 64], [35, 54, 57, 61, 62], [40, 55, 59, 62, 66], [33, 55, 59, 61, 66], [42, 52, 57, 61, 64], [35, 54, 57, 60, 63], [40, 55, 59, 62, 66], [33, 55, 59, 61, 64]],
    comp: "6..4..5...5..4..", bass: "7..56..47..56..4", perc: { shaker: "4252425242524252", rim: "5..5..4...5..4.." }, drums: { surdo: "3...7..33...7..3", tamb: "..4.44.4.4.44.4.", kick: "5...3...5...3..." },
    sing: ["9..8..6.....4...", "5..6..8.....6...", "b...9.8..6..8...", "4..5..6..4......"], order: [0, 1, 2, 3, 0, 1, 2, -1, -1, 0, 3, -1] },
  city: { gap: .146, swing: .16, bar: 16, keys: "keys", bassy: "bass", lead: "nylon", root: 60, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 64, 65], [43, 57, 59, 64, 65], [41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [45, 55, 60, 64, 71], [43, 57, 60, 62, 65]],
    comp: "5..3......5..4..", bass: "7..4..7...6.5..5", perc: { shaker: "3142314231423142", tamb: "......3.......3." }, drums: { kick: "7.....5..47.....", snare: "....6..2.2..6...", hat: "5353535353535353", open: "..............4." },
    sing: ["7.7.9...7.5.4...", "4.5.7...4.......", "9.b.9.7.5...7...", "..7.5.4.2...4..."], order: [0, 1, -1, 2, 3, -1, 0, 3, -1, -1] },
  tokyo: { gap: .134, swing: 0, bar: 16, keys: "keys", bassy: "synbass", lead: "synth", root: 65, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[46, 57, 60, 62, 65], [48, 55, 58, 62, 64], [45, 55, 57, 60, 64], [38, 57, 60, 64, 65], [43, 55, 58, 62, 65], [48, 55, 58, 62, 64], [41, 57, 60, 64, 67], [38, 57, 60, 62, 65]],
    comp: "5.....4...5.....", bass: "7.4.7.4.7.4.7.45", perc: { hat: "3.2.3.2.3.2.3.2.", rim: "......3......3.." }, drums: { kick: "8...7...8...7...", snare: "....7.......7...", open: "..4...4...4...4.", clap: "....4.......4..2" }, arp: "3232323232323232",
    sing: ["9...b...9.8.7...", "7...8...4.......", "5.7.8.9.b...9...", "8...7...5.4....."], order: [0, 1, 2, 3, -1, 0, 2, 1, -1, -1] },
};
const loud = (s, i) => (s[i % s.length] === "." ? 0 : parseInt(s[i % s.length], 36) / 9);
function tuneNote(T, d, ch) { let n = T.root + T.scale[d % 7] + 12 * Math.floor(d / 7); const pc = n % 12, own = ch.map(c => c % 12); if (!own.includes(pc)) { if (own.includes((pc + 1) % 12)) n++; else if (own.includes((pc + 11) % 12)) n--; } return n; }   // a note that would rub against the chord moves onto it
function beat(T, i, at) {
  const s = i % 16, bar = Math.floor(i / T.bar), ch = T.chords[bar % T.chords.length], jig = () => .88 + Math.random() * .24, fast = SND.energy > .3, t = at + (i % 2 ? T.swing * T.gap : 0); let v;
  const pluck = (k, n, bus, v, t, len) => { const z = k === "nylon" ? (n < 57 ? "0" : n < 69 ? "1" : "2") : k === "keys" ? (n < 67 ? "0" : "1") : ""; play(k + z, bus, t, v, n, len); };
  if ((v = loud(T.comp, s))) for (let k = 1; k < 5; k++) pluck(T.keys, ch[k], "keys", v * .115 * jig(), t + (k - 1) * .011, T.gap * 2.6);
  if ((v = loud(T.bass, s))) play(T.bassy, "bass", t, v * .3, ch[0] + (v < .6 ? (T.bassy === "synbass" ? 12 : 7) : 0), T.gap * 1.7);
  if (i % T.bar === 0) for (let k = 1; k < 5; k += LOW ? 2 : 1) play("pad", "pad", t, LOW ? .1 : .065, ch[k], T.bar * T.gap);
  for (const k in T.perc) if ((v = loud(T.perc[k], s))) play(k, "perc", t, v * .11 * jig());
  if (fast) for (const k in T.drums) if ((v = loud(T.drums[k], s))) play(k, "drums", t, v * (k === "kick" || k === "surdo" ? .42 : k === "snare" ? .2 : .12) * jig());
  if (T.arp && (v = loud(T.arp, s)) && (i >> 6) % 2) pluck("keys", ch[1 + [0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + 12, "keys", v * .1, t, T.gap * 1.5);
  const o = T.order[(i >> 4) % T.order.length]; if (o >= 0 && T.sing[o][s] !== ".") { let len = 1; while (s + len < 16 && T.sing[o][s + len] === ".") len++; pluck(T.lead, tuneNote(T, parseInt(T.sing[o][s], 36), ch), "lead", T.lead === "nylon" ? .2 : .1, t, Math.min(len, 4) * T.gap); }
}
function mixer(c, t) {                                 // layers come in with speed, the pad takes over in the air
  const e = SND.energy, a = SND.air, on = smooth(.3, .75, e), want = { keys: 1 - .35 * a, lead: .85, pad: .35 + .9 * a, bass: .4 + .6 * on * (1 - .4 * a), perc: .45 + .5 * on, drums: on * (1 - .6 * a) }; for (const k in want) SND.mix[k].gain.setTargetAtTime(want[k], t, .45);
}
function music() {
  const c = SND.ctx; if (!sounding() || SAVE.mute || dance.on) return; if (RECIPES.length) return bake(RECIPES.shift()); if (SND.next < c.currentTime) { SND.next = c.currentTime + .08; SND.i -= SND.i % 16; } if (c.currentTime > SND.mixAt) { SND.mixAt = c.currentTime + .25; mixer(c, c.currentTime); }
  while (SND.next < c.currentTime + .25) { const want = here && TUNES[here.id] ? here.id : "hills"; if (SND.tune !== want && SND.i % TUNES[SND.tune || want].bar === 0) { SND.tune = want; SND.i = 0; } const T = TUNES[SND.tune]; beat(T, SND.i++, SND.next); SND.next += T.gap; }   // a new place starts its tune on the next bar
}
return { SFX, tone, hiss, music, ambience };
})();
