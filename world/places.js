// What is on the island. Each place lists its things once (cheap: just notes of what goes where); the engine builds the
// actual geometry only for the chunks around Emma. To add a place: give it land, a FLAT, a PATH, an entry in PLACES and a
// function in BUILDERS.
"use strict";
const PLACES = [
  { id: "hills", name: "Hills of Brazil", sub: "Sunrise", x: -120, z: 10, w: 44, d: 40, at: [-112, 30, .5], line: "Hi, I'm Emma. Friends call me Leli. I love a good sunrise, so my world starts with one.",
    fact: { title: "Origin", chips: ["Brazilian-Italian", "Sunrise lover", "Emma · Leli", "@jecrs687"] },
    env: { top: "#4f6fb0", low: "#ffc08a", haze: "#f0b594", hemi: ["#ffe3cf", "#7a7a4a", .92], key: ["#ffc794", 2.25], fill: ["#b9c4ff", .55], sun: [.62, .42, .66], night: 0, day: 1, deep: "#2f7f9e", shallow: "#7fd0c4", cloud: "#ffd9c2", bits: "#ffe08a" } },
  { id: "city", name: "The city", sub: "Midday", x: 0, z: 0, w: 48, d: 42, at: [-22, 4, 1.9], line: "By day I build for the web and for phones, from the front end down to the database.",
    fact: { title: "Everyday stack", bars: [["Next.js", 90], ["Node.js", 90], ["TypeScript", 90], ["React Native", 90], [".NET Core", 85], ["Python", 85], ["SQL", 85]] },
    env: { top: "#3f93dc", low: "#bfe4f7", haze: "#c9e4f0", hemi: ["#eaf5ff", "#8d8a78", .95], key: ["#fff3df", 2.3], fill: ["#cfe0ff", .5], sun: [-.45, .78, .44], night: 0, day: 1, deep: "#1f7fb4", shallow: "#6fd6d2", cloud: "#ffffff", bits: "#ffffff" } },
  { id: "tokyo", name: "Tokyo back street", sub: "Night", x: 118, z: 4, w: 46, d: 30, at: [84, 4, 1.57], line: "Anime and J-pop pulled me down a rabbit hole I never climbed out of. Selfie first.",
    fact: { title: "Anime & J-pop", chips: ["Anime", "J-pop", "Learning 日本語", "ありがとう"] },
    env: { top: "#0d1030", low: "#4a2a68", haze: "#33265a", hemi: ["#9a96dc", "#54446a", .85], key: ["#a9b4ff", .75], fill: ["#ff9ac8", .3], sun: [-.35, .74, .5], night: 1, day: .42, deep: "#0d1440", shallow: "#28407a", cloud: "#4a4478", bits: "#ffb3cf" } },
];
const COUNTRY = { top: "#4a9be0", low: "#d3ecf5", haze: "#d2e6ea", hemi: ["#eef6ff", "#7d8a55", .92], key: ["#fff0d8", 2.2], fill: ["#c8d6ff", .5], sun: [.1, .72, .62], night: 0, day: 1, deep: "#2487b4", shallow: "#7addd0", cloud: "#ffffff", bits: "#fff3b0" };

// ---------- the island ----------
LAND.push({ a: [-122, 8], r: 50 }, { a: [-14, 0], b: [14, 0], r: 58 }, { a: [98, 4], b: [140, 0], r: 44 }, { a: [-122, 8], b: [120, 4], r: 24 }, { a: [-60, 30], b: [-58, 60], r: 15 }, { a: [66, -20], b: [70, -46], r: 14 });
HILLS.push({ x: -152, z: -16, r: 15, h: 7.5 }, { x: -128, z: -34, r: 17, h: 5 }, { x: -158, z: 26, r: 13, h: 3.6 }, { x: -96, z: -30, r: 12, h: 3 }, { x: -64, z: -14, r: 10, h: 2.6 }, { x: 62, z: 22, r: 10, h: 2.4 }, { x: -58, z: 62, r: 7, h: 1.6 });
FLATS.push({ x: 0, z: 0, w: 46, d: 40, y: 1, soft: 8, paved: .5 }, { x: 119, z: 3, w: 44, d: 27, y: 1, soft: 8, paved: 1 }, { x: -112, z: 24, r: 11, y: 1.5, soft: 9, paved: 0 }, { x: -112, z: -8, w: 11, d: 7, y: 1.6, soft: 8 }, { x: -138, z: 12, r: 7, y: .75, soft: 5 }, { x: -152, z: -16, r: 3.2, y: 8.4, soft: 5, paved: 0 }, { x: -86, z: 14, r: 5, y: 1.5, soft: 6, paved: 0 });
PATHS.push({ w: 1.5, pts: [[-112, 24], [-98, 20], [-86, 14], [-70, 6], [-56, 3], [-46, 0]] }, { w: 1.5, pts: [[46, 0], [58, 4], [66, 8], [75, 4]] }, { w: 1.1, pts: [[-116, 20], [-126, 8], [-136, -2], [-146, -4], [-152, -12]] }, { w: 1, pts: [[-112, 24], [-113, 8], [-112, 2]] }, { w: 1.1, pts: [[-70, 6], [-64, 24], [-60, 40], [-58, 58]] }, { w: 1.1, pts: [[66, 8], [67, -8], [68, -26], [70, -42]] });
const G_WEST = rgbOf("#6d9a3a"), G_MID = rgbOf("#5da24a"), G_EAST = rgbOf("#3f6f52");
const grassAt = (x, z) => { const a = smooth(-95, -50, x), b = smooth(45, 85, x); return [0, 1, 2].map(k => lerp(lerp(G_WEST[k], G_MID[k], a), G_EAST[k], b)); };

// ---------- countryside: planted chunk by chunk from the chunk's own number, so it always grows back the same ----------
const KEEP = [];                                     // round spots the wild plants leave free
function plantWild(c) {
  const r = mulberry32((hash2(c.i, c.j) * 1e9) | 0), w = c.wild; const cx = c.x + CH / 2, cz = c.z + CH / 2;
  if (landDist(cx, cz) < -16) return;
  const west = cx < -72, east = cx > 58, inFlat = (x, z, pad) => FLATS.some(f => f.paved !== undefined || f.keep ? (f.r ? Math.hypot(x - f.x, z - f.z) - f.r : rectDist(x, z, f)) < pad : false) || KEEP.some(k => Math.hypot(x - k[0], z - k[1]) < k[2] + pad);
  const spot = (pad, path) => { for (let n = 0; n < 6; n++) { const x = c.x + r() * CH, z = c.z + r() * CH; if (landDist(x, z) > 3.5 && pathDist(x, z)[0] > path && !inFlat(x, z, pad)) return [x, z]; } return null; };
  const TREES = west ? ["palm_a", "palm_b", "tree_ipe_yellow", "tree_ipe_pink", "tree_oak"] : east ? ["tree_blossom", "tree_pine", "tree_small", "tree_blossom"] : ["tree_oak", "tree_pine", "tree_small", "tree_blossom", "tree_oak"];
  const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const p = spot(1.6, 1.4); if (p) W3D.kit(TREES[Math.floor(r() * TREES.length)], p[0], p[1], { ry: r() * TAU, s: .85 + r() * .55, dy: -.05 }); }
  for (let i = 0; i < 5; i++) { const p = spot(.6, .5); if (p) W3D.kit(["bush_a", "bush_flower", "fern", "rock_a", "stump", "butterfly_bush", "rocks_small", "rock_b"][Math.floor(r() * 8)], p[0], p[1], { ry: r() * TAU, s: .8 + r() * .6 }); }
  for (let i = 0; i < 6; i++) { const p = spot(.3, .3); if (p) W3D.kit(r() < .5 ? "flowers_yellow" : "flowers_pink", p[0], p[1], { ry: r() * TAU, s: .9 + r() * .5 }); }
  for (let i = 0; i < 3; i++) { const x = c.x + r() * CH, z = c.z + r() * CH, d = landDist(x, z); if (d > -3 && d < 2.5) W3D.kit(["rock_a", "reeds", "rock_b", "rocks_small"][Math.floor(r() * 4)], x, z, { ry: r() * TAU, s: .8 + r() * .7 }); }
  const tips = west ? ["#a8c94a", "#8fbf4a"] : east ? ["#5f9a72", "#7ab08a"] : ["#8fd05a", "#a5d86a"], base = west ? "#4f7a2c" : east ? "#2f5a42" : "#3f8038";
  w.grass = []; const many = LOW ? 90 : 170; for (let i = 0; i < many; i++) { const x = c.x + r() * CH, z = c.z + r() * CH; if (landDist(x, z) < 5 || pathDist(x, z)[0] < .15 || inFlat(x, z, .2)) continue; w.grass.push([x, groundH(x, z), z, .16 + r() * .22, base, tips[i % 2]]); }
}

// ---------- pieces the places share ----------
const put = (x, z, ry, near, far, y) => W3D.put(x, z, near, far, { ry, y });
const rnd = mulberry32(2026), pick = a => a[Math.floor(rnd() * a.length)];
const SIDES = [0, 1, 2, 3].map(k => k * Math.PI / 2);
function awning(M, w, out, y, z, a, b) {               // striped cloth over a shop window
  const n = Math.max(3, Math.round(w / .4)), A = rgbOf(a), B = rgbOf(b); M.room(n * 8, n * 24);
  for (let i = 0; i < n; i++) { const c = i % 2 ? B : A, x0 = -w / 2 + w * i / n, x1 = x0 + w / n, f = M.n; M.v(x0, y, z, ...c); M.v(x1, y, z, ...c); M.v(x1, y - out * .42, z + out, ...c); M.v(x0, y - out * .42, z + out, ...c); M.v(x1, y - out * .42 - .16, z + out, ...c); M.v(x0, y - out * .42 - .16, z + out, ...c); for (const [p, q, s] of [[0, 3, 2], [0, 2, 1], [3, 5, 4], [3, 4, 2]]) { M.t(f + p, f + q, f + s); M.t(f + p, f + s, f + q); } }
}
// a city block: windows on every side, a shop at street level, things on the roof
function tower(x, z, ry, o) {
  const { w, d, floors, wall, trim = "#f1ebdf", fh = 1.85, gf = 2.5, style = "punched", shop, awn, roof = "#9a9ca4", glass = "#7fb7d6", door = "#4a3526", seed = Math.floor(rnd() * 999) } = o, H = gf + floors * fh, y = groundH(x, z);
  W3D.block(x, z, w, d, ry, y - .5, y + H);
  const windows = (M, fine) => SIDES.forEach((a, k) => {
    const span = k % 2 ? d : w, dist = (k % 2 ? w : d) / 2 + .02, c = Math.cos(a), s = Math.sin(a), at = (u, e = 0) => [c * u + s * (dist + e), -s * u + c * (dist + e)];
    if (style === "glass") { const n = Math.max(2, Math.round(span / 1.25)), pw = (span - .3) / n; for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * pw, [px, pz] = at(u), q = hash2(seed + i * 7 + k, f * 13); M.pane(pw - .1, fh - .3, q < .12 ? "#d5ecf5" : q < .5 ? glass : "#5f9cc0", px, gf + f * fh + .15, pz, { ry: a }); } if (fine) for (let f = 0; f <= floors; f++) { const [px, pz] = at(0, .02); M.box(span + .06, .12, .1, trim, px, gf + f * fh - .06, pz, { ry: a, shade: 1 }); } return; }
    const n = Math.max(1, Math.floor((span - .5) / 1.35)), gap = (span - .3) / n; for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * gap, [px, pz] = at(u, .05), [fx, fz] = at(u), Y = gf + f * fh + .45, q = hash2(seed + i * 7 + k * 3, f * 13);
      if (fine) { M.box(.86, 1.14, .1, trim, fx, Y - .07, fz, { ry: a, shade: 1 }); const [sx, sz] = at(u, .08); M.box(1, .07, .2, trim, sx, Y - .1, sz, { ry: a, shade: 1 }); }
      M.pane(.7, 1, q < .18 ? "#dff0f6" : q < .3 ? "#f3d9a4" : q < .65 ? glass : "#4f88ab", px, Y, pz, { ry: a });
      if (fine && style === "balcony" && k === 0 && (i + f) % 2 === 0) { const [bx, bz] = at(u, .42); M.box(1.2, .08, .8, trim, bx, Y - .3, bz, { ry: a }); for (let j = 0; j < 6; j++) { const [rx, rz] = at(u - .55 + j * .22, .78); M.box(.03, .5, .03, "#3a3d46", rx, Y - .22, rz, { shade: 1 }); } const [hx, hz] = at(u, .78); M.box(1.2, .05, .05, "#3a3d46", hx, Y + .28, hz, { ry: a }); if (q > .4) { const [gx, gz] = at(u + .3, .6); M.blob(.2, .18, .16, "#4f8f42", gx, Y - .02, gz); M.blob(.07, .07, .07, "#ff6f91", gx, Y + .14, gz + .1); } }
    }
  });
  put(x, z, ry, M => {
    M.box(w, H, d, wall, 0, 0, 0, { shade: .8 }); M.box(w + .16, .3, d + .16, trim, 0, H - .06, 0); M.box(w - .2, .06, d - .2, roof, 0, H + .22, 0); M.box(w + .1, .16, d + .1, trim, 0, gf - .1, 0, { shade: 1 }); M.box(w + .08, .28, d + .08, "#6b6a70", 0, 0, 0);
    for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(.24, H, .24, trim, i * (w / 2 - .04), 0, j * (d / 2 - .04), { shade: .9 });
    windows(M, true);
    const n = Math.max(1, Math.round((w - 1.4) / 2.1)), F = d / 2; M.box(.95, 1.75, .12, trim, w / 2 - .85, 0, F, { shade: 1 }); M.pane(.72, 1.55, door, w / 2 - .85, .06, F + .07); M.box(.05, .16, .05, "#e8c25a", w / 2 - .6, .75, F + .1);
    for (let i = 0; i < n; i++) { const pw = (w - 1.6) / n, u = -w / 2 + .15 + pw * (i + .5); M.box(pw - .08, 1.72, .1, "#2f3440", u, .28, F, { shade: 1 }); M.pane(pw - .28, 1.5, "#ffe9b8", u, .4, F + .06); const q = hash2(seed, i); M.box(pw * .5, .3, .06, q < .5 ? "#d9763f" : "#4f8f78", u, .42, F + .07); M.blob(.14, .2, .08, q < .3 ? "#e0b03a" : "#c9507a", u + pw * .22, .82, F + .1); M.box(.12, .5, .06, "#3a5f8a", u - pw * .2, .42, F + .08); }
    if (awn) awning(M, w - 1.5, .95, 2.32, F + .06, awn, "#fbf6ea"); if (shop) M.sign(shop, Math.min(w - 1, 3.4), .52, -.4, gf + .06, F + .14);
    M.box(1.3, 1.1, 1.5, wall, w * .22, H + .2, -d * .15); M.box(1.45, .1, 1.65, trim, w * .22, H + 1.3, -d * .15); M.model(model("ac_unit"), -w * .22, H + .26, d * .1, seed % 3); if (seed % 3 === 0) M.model(model("rooftop_tank"), -w * .2, H + .26, -d * .22, 0, .8); else if (seed % 3 === 1) M.model(model("antenna"), w * .3, H + .26, d * .25); else M.model(model("satellite_dish"), -w * .3, H + .26, -d * .2, 1);
  }, M => { M.box(w, H + .24, d, wall, 0, 0, 0, { shade: .8 }); M.box(w + .16, .3, d + .16, trim, 0, H - .06, 0); windows(M, false); }, y);
  return H;
}
// a room you can walk into: walls with real openings, a floor, a ceiling. open: [{ side, at, w, h, sill }], side 0 = front (+z)
function hall(x, z, ry, o) {
  const { w, d, h = 3, wall, inside, floor = "#b98a5c", plank = "#5a3f28", ceiling = "#f4eee2", open = [], T = .2, name, glow = 0, up = 0 } = o, y = groundH(x, z), pieces = [];
  SIDES.forEach((a, k) => {
    const span = k % 2 ? d : w, dist = (k % 2 ? w : d) / 2 - T / 2, holes = open.filter(q => q.side === k).sort((p, q) => p.at - q.at); let u = -span / 2;
    const seg = (u0, u1, y0, y1) => { if (u1 - u0 > .01 && y1 - y0 > .01) pieces.push([Math.cos(a) * (u0 + u1) / 2 + Math.sin(a) * dist, -Math.sin(a) * (u0 + u1) / 2 + Math.cos(a) * dist, u1 - u0, y0, y1, a, k]); };
    for (const q of holes) { seg(u, q.at - q.w / 2, 0, h); if (q.sill) seg(q.at - q.w / 2, q.at + q.w / 2, 0, q.sill); seg(q.at - q.w / 2, q.at + q.w / 2, (q.sill || 0) + q.h, h); u = q.at + q.w / 2; } seg(u, span / 2, 0, h);
  });
  for (const [px, pz, len, y0, y1, a] of pieces) { const [qx, qz] = turn(px, pz, ry); W3D.block(x + qx, z + qz, len, T, ry + a, y + y0 - (y0 ? 0 : .5), y + y1); }
  for (const q of open) if (q.sill) { const a = SIDES[q.side], dist = (q.side % 2 ? w : d) / 2 - T / 2, [qx, qz] = turn(Math.cos(a) * q.at + Math.sin(a) * dist, -Math.sin(a) * q.at + Math.cos(a) * dist, ry); W3D.block(x + qx, z + qz, q.w, T, ry + a, y, y + q.sill + q.h, false); }
  if (up) W3D.block(x, z, w, d, ry, y + h, y + h + up);
  ROOMS.push({ x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y, top: y + h, name });
  const shell = (M, fine) => {
    for (const [px, pz, len, y0, y1, a] of pieces) { M.box(len, y1 - y0, T, wall, px, y0, pz, { ry: a, shade: y0 ? 1 : .85 }); if (fine) M.pane(len, y1 - y0, inside || wall, px - Math.sin(a) * (T / 2 + .01), y0, pz - Math.cos(a) * (T / 2 + .01), { ry: a + Math.PI, glow }); }
    if (fine) { M.floor(w - .1, d - .1, floor, 0, .035, 0); for (let i = 1; i < d / .5; i++) M.floor(w - .2, .02, plank, 0, .04, -d / 2 + i * .5); }
    M.box(w + .2, .14, d + .2, ceiling, 0, h, 0, { shade: 1 });
  };
  put(x, z, ry, M => { shell(M, true); o.near && o.near(M, h); }, M => { shell(M, false); o.far && o.far(M, h); }, y); return y;
}
const post = (x, z, ry, lines) => { put(x, z, ry, M => { M.cyl(.05, .04, 1.75, 6, "#6a4a2a"); M.blob(.07, .07, .07, "#8a6438", 0, 1.78, 0); lines.forEach(([S, dir], i) => { const Y = 1.32 - i * .34; M.box(1.2, .28, .06, "#e9dcbc", dir * .32, Y, .05, { shade: 1 }); M.sign(S, 1.14, .24, dir * .32, Y + .02, .085); M.sign(S, 1.14, .24, dir * .32, Y + .02, .015, { ry: Math.PI }); }); }); W3D.round(x, z, .12, 1.8); };
const string = (a, b, sag, n, cols, glow = NIGHT) => put(a[0], a[2], 0, M => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; M.wire([0, 0, 0], d, sag, "#2a2a30", .01, 8); for (let i = 1; i < n; i++) { const u = i / n, p = [d[0] * u, d[1] * u - sag * 4 * u * (1 - u), d[2] * u]; if (glow) { M.blob(.06, .07, .06, cols[i % cols.length], p[0], p[1] - .07, p[2], { glow, rough: 0 }); } else { const c = rgbOf(cols[i % cols.length]), L = Math.hypot(d[0], d[2]), X = d[0] / L * .13, Z = d[2] / L * .13, f = M.n; M.room(3, 6); M.v(p[0] - X, p[1], p[2] - Z, ...c); M.v(p[0] + X, p[1], p[2] + Z, ...c); M.v(p[0], p[1] - .3, p[2], ...c, 0, 120); M.t(f, f + 1, f + 2); M.t(f, f + 2, f + 1); } } }, null, a[1]);
const streetLamp = (x, z, ry = 0, name = "lamp_modern", col = "#ffd9a0", R = 6) => { W3D.kit(name, x, z, { ry }); const y = groundH(x, z); W3D.lamp(x, y + 2.6, z, R, col, .8); put(x, z, 0, M => { M.halo(0, 3, 0, 1.5, col, .5); M.halo(0, .06, 0, 3, col, .28, true); }); };

// ---------- things that move ----------
const WALKERS = [], CARS = [], DUCKS = [], CAPYS = [], HOT = [];
const loopOf = (pts, n, words) => { for (let i = 0; i < n; i++) WALKERS.push({ pts, from: i / n, words, dir: i % 2 ? -1 : 1 }); };
const stand = (x, z, ry, words) => WALKERS.push({ still: [x, z, ry], words });
const box4 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

const BUILDERS = {
  // ---------- 1. the hills: a farm village at sunrise ----------
  hills() {
    const k = (...a) => W3D.kit(...a), BR = ["#ffd23f", "#2fa866", "#3a7bd5", "#ff6f61", "#fff3d6"];
    k("farmhouse", -124, 33, { ry: .9, s: 1.25 }); k("farmhouse", -99, 36, { ry: -.6, s: 1.1 });
    // a row of painted colonial houses
    const HOUSES = [["#f2b632", "#2f6fae"], ["#5fb4d8", "#ffffff"], ["#ef8a9a", "#8a3f5a"], ["#8fc98a", "#2f6b4a"], ["#f0a060", "#7a3f2a"], ["#b9a1dc", "#5a3f8a"]];
    HOUSES.forEach(([wall, trim], i) => {
      const a = -.62 + i * .25, x = -112 + Math.sin(a) * 15.2, z = 23 - Math.cos(a) * 15.2 + 30.4, ry = Math.PI - a, X = x, w = 3.3, d = 3.6, h = 2.5; if (i === 0 || i === 5) return;
      W3D.block(X, z, w, d, ry);
      const body = (M, fine) => {
        M.box(w, h, d, wall, 0, 0, 0); M.box(w + .06, .34, d + .06, "#f7f1e2", 0, 0, 0); M.roof(w + .5, 1.05, d + .6, "#c4613a", 0, h, 0, { ridge: 1 }); if (!fine) return;
        for (let r = 0; r < 6; r++) for (const s of [-1, 1]) { const u = (r + .5) / 6; M.box(w + .5, .05, .07, "#a84e2e", 0, h + 1.05 * (1 - u) - .02, s * u * (d / 2 + .3), { shade: 1 }); }
        M.box(.92, 1.8, .1, "#f7f1e2", 0, 0, d / 2, { shade: 1 }); M.pane(.7, 1.62, trim, 0, .05, d / 2 + .06); M.box(.04, 1.6, .03, "#f7f1e2", 0, .05, d / 2 + .07);
        for (const s of [-1, 1]) { M.box(.78, 1.02, .1, "#f7f1e2", s * 1.08, .82, d / 2, { shade: 1 }); M.pane(.32, .84, trim, s * 1.08 - .17, .9, d / 2 + .06); M.pane(.32, .84, trim, s * 1.08 + .17, .9, d / 2 + .06); M.box(.74, .16, .22, "#8a5a34", s * 1.08, .66, d / 2 + .14); for (let j = 0; j < 4; j++) M.blob(.09, .1, .09, j % 2 ? "#ff5f7e" : "#5a9a3f", s * 1.08 - .26 + j * .17, .88, d / 2 + .16); }
        M.box(.5, .9, .5, "#e9dfc8", w * .28, h + .5, -.6); M.box(1.2, .12, .5, "#cfc4a8", 0, 0, d / 2 + .3);
      };
      put(X, z, ry, M => body(M, true), M => body(M, false));
    });
    // the chapel
    const cx = -90, cz = 1; W3D.block(cx, cz, 4.2, 6.4, .35);
    const chapel = M => { M.box(4, 3.3, 6, "#fbf6ea", 0, 0, 0); M.box(4.1, .4, 6.1, "#3a78b8", 0, 0, 0); M.roof(4.5, 1.5, 0, "#c4613a", 0, 3.3, 0); M.roof(6.4, 1.5, 4.5, "#c4613a", 0, 3.3, 0, { ry: Math.PI / 2 }); M.box(1.7, 5.4, 1.5, "#fbf6ea", 0, 0, 3.1); M.box(1.85, .16, 1.65, "#3a78b8", 0, 3.6, 3.1); M.box(1.85, .16, 1.65, "#3a78b8", 0, 5.3, 3.1); M.box(1.7, 1.5, 1.5, "#c4613a", 0, 5.46, 3.1, { tx: .05, tz: .05 }); M.box(.07, .8, .07, "#e8c25a", 0, 6.8, 3.1); M.box(.42, .07, .07, "#e8c25a", 0, 7.25, 3.1); M.pane(.6, .9, "#2a3f5a", 0, 4.1, 3.87); M.blob(.17, .2, .17, "#d9a83a", 0, 4.5, 3.8); M.box(1.1, 1.95, .1, "#3a78b8", 0, 0, 3.86); M.pane(.84, 1.75, "#7a4a2a", 0, .05, 3.93); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M.pane(.6, 1.2, "#ffcf7a", s * 2.02, 1.2, -1.8 + i * 1.7, { ry: s * Math.PI / 2 }); };
    put(cx, cz, .35, chapel, chapel); KEEP.push([cx, cz, 5]);
    // coffee rows on the slope, with red cherries
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const x = -148 + j * 1.7, z = 24 + i * 2 + (j % 2) * .3, s = .8 + hash2(i, j) * .3; if (landDist(x, z) > 4) put(x, z, j, M => { M.blob(.5 * s, .55 * s, .5 * s, "#2f7038", 0, .5, 0, { sway: 40 }); M.blob(.34 * s, .34 * s, .34 * s, "#4a8f42", .1, .92, .05, { sway: 60 }); for (let q = 0; q < 7; q++) { const a = q * 2.4; M.blob(.05, .05, .05, q % 3 ? "#d8382f" : "#e8a03a", Math.cos(a) * .48 * s, .35 + q * .08, Math.sin(a) * .48 * s, { rough: 0 }); } }, i % 2 ? null : M => M.box(1.1, 1, 1.1, "#2f7038", 0, 0, 0, { tx: .6, tz: .6 })); }
    KEEP.push([-141, 29, 9]); for (const x of [-150, -132]) for (let i = 0; i < 5; i++) k("fence_wood", x, 23.5 + i * 2.1, { ry: Math.PI / 2 });
    // the football pitch
    const px = -112, pz = -8; KEEP.push([px, pz, 12]);
    put(px, pz, 0, M => { const L = (w, d, x, z) => M.floor(w, d, "#f7f7ee", x, .05, z); for (let i = 0; i < 5; i++) M.floor(2, 12, "#76ad45", -8 + i * 4, .035, 0); for (const s of [-1, 1]) { L(20, .12, 0, s * 6); L(.12, 12, s * 10, 0); L(.1, 5, s * 7.4, 0); L(2.6, .1, s * 8.7, 2.5); L(2.6, .1, s * 8.7, -2.5); } L(.1, 12, 0, 0); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; M.floor(.55, .1, "#f7f7ee", Math.cos(a) * 1.7, .052, Math.sin(a) * 1.7, { ry: -a + Math.PI / 2 }); }
      for (const s of [-1, 1]) { const g = s * 10, W = "#ffffff"; M.beam([g, 0, -2.1], [g, 1.7, -2.1], .05, W); M.beam([g, 0, 2.1], [g, 1.7, 2.1], .05, W); M.beam([g, 1.7, -2.15], [g, 1.7, 2.15], .05, W); for (let i = 0; i <= 11; i++) { const z = -2.1 + i * .382; M.beam([g, 1.7, z], [g + s * .9, 0, z], .009, "#e8e8e8"); } for (let i = 1; i < 5; i++) M.beam([g + s * .18 * i, 1.7 - i * .34, -2.1], [g + s * .18 * i, 1.7 - i * .34, 2.1], .009, "#e8e8e8"); } });
    for (const s of [-1, 1]) for (const z of [-2.1, 2.1]) W3D.round(px + s * 10, pz + z, .08, 1.7);
    // yard: market stalls, festa flags, a big table, hammock
    const POLES = [[-119, 18], [-105, 18], [-103, 28], [-121, 28]]; POLES.forEach(([x, z]) => { put(x, z, 0, M => { M.cyl(.07, .05, 3.4, 6, "#8a5f36"); M.blob(.1, .1, .1, "#ffd23f", 0, 3.45, 0); }); W3D.round(x, z, .12, 3); });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]]) string([POLES[a][0], 4.8, POLES[a][1]], [POLES[b][0], 4.8, POLES[b][1]], .5, 26, BR, 0);
    const stall = (x, z, ry, a, S, fruit) => { W3D.block(x, z, 2.6, 1.2, ry, 0, 3.4, false); put(x, z, ry, M => { M.box(2.5, .8, 1, "#a8743f", 0, 0, 0); M.box(2.6, .07, 1.1, "#c99a5f", 0, .8, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) M.box(.07, 2.2, .07, "#7a5230", i * 1.2, 0, j * .5); M.at(M.x + M.ox, M.y, M.z + M.oz, M.ry); awning(M, 2.7, 1.3, 2.35, -.55, a, "#fff6e0"); M.sign(S, 1.9, .4, 0, 2.3, -.5, { both: true }); fruit.forEach((c, i) => { const X = -.95 + i * .64; M.box(.56, .14, .74, "#8a5f36", X, .87, .05); for (let q = 0; q < 8; q++) M.blob(.085, .085, .085, c, X - .17 + (q % 3) * .17, 1.04 + (q > 5 ? .1 : 0), -.16 + Math.floor(q / 3) * .19, { rough: .05 }); }); }); };
    stall(-105.6, 27.6, -2.2, "#2fa866", sign("FRUTAS", { bg: "#ffd23f", fg: "#1f5a36" }), ["#ffb02e", "#e0403a", "#9ac23a", "#f28c28"]); stall(-118, 23.4, 1.3, "#3a7bd5", sign("CAFÉ · PÃO DE QUEIJO", { w: 384, bg: "#3b2415", fg: "#ffe9c4" }), ["#6b3f22", "#e8b86a", "#f0cf8a", "#8a5530"]);
    k("picnic", -112, 24.5, { ry: .4 }); k("bench_city", -109, 19, { ry: 0 }); k("mailbox_rural", -101, 21.8, { ry: -.6 }); k("crate_stack", -120.4, 25.6); k("barrel", -103.4, 24.4); k("bicycle", -116.2, 28.6, { ry: 2.6 });
    // pond with ducks and capybaras
    KEEP.push([-138, 12, 7.4]); const wy = .98; put(-138, 12, 0, M => { M.cyl(5.7, 5.7, .02, 26, "#58b7c9", 0, wy - groundH(-138, 12), 0); M.cyl(4.2, 4.2, .02, 22, "#3f9fbc", 0, wy - groundH(-138, 12) + .015, 0); for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 2.2 + hash2(i, 4) * 2.6; M.cyl(.3, .3, .02, 7, "#4f9a4a", Math.cos(a) * r, wy - groundH(-138, 12) + .035, Math.sin(a) * r); if (i % 3 === 0) M.blob(.1, .09, .1, "#ff9ac0", Math.cos(a) * r, wy - groundH(-138, 12) + .12, Math.sin(a) * r); } for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + .1; M.model(model(i % 3 ? "rock_b" : "rocks_small"), Math.cos(a) * 5.8, .15, Math.sin(a) * 5.8, i, .9); } }); W3D.round(-138, 12, 5.1, 2, 0);
    for (let i = 0; i < 6; i++) k("reeds", -138 + Math.cos(i * 1.1 + 2) * 6.3, 12 + Math.sin(i * 1.1 + 2) * 6.3, { ry: i }); for (let i = 0; i < 5; i++) DUCKS.push({ x: -138, z: 12, r: 1.6 + i * .7, y: wy, w: i % 2 ? .22 : -.18, p: i * 1.4 });
    CAPYS.push([-131.4, 15.6, -2.2, 1], [-130.6, 13.6, 2.6, .8], [-132.6, 18.2, -1, .7], [-143, 18.5, 2, 1.05]);
    // the lookout at the top of the hill
    const vx = -152, vz = -16; k("bench_city", vx, vz + .8, { ry: .9 }); put(vx - 2, vz - 1.2, .7, M => { for (const x of [-1.3, 1.3]) M.cyl(.08, .07, 2.6, 6, "#7a5230", x, 0, 0); M.box(3.2, .95, .12, "#8a5f36", 0, 1.65, 0); M.sign(BRASIL, 3, .84, 0, 1.7, .08); M.sign(BRASIL, 3, .84, 0, 1.7, -.08, { ry: Math.PI }); }); for (let i = 0; i < 7; i++) { const a = 2.2 + i * .42; k("fence_wood", vx + Math.cos(a) * 3.9, vz + Math.sin(a) * 3.9 - .2, { ry: -a + Math.PI / 2, s: .8 }); }
    for (const [x, z, n, s] of [[-126, 20, "palm_a", 1.2], [-104, 12, "palm_b", 1.2], [-129, 26, "tree_ipe_yellow", 1.25], [-94, 27, "tree_ipe_pink", 1.3], [-122, 8, "tree_ipe_yellow", 1.2], [-104, 40, "palm_a", 1.3], [-118, 41, "palm_b", 1.35], [-133, 37, "tree_ipe_pink", 1.2], [-143, 1, "palm_a", 1.1], [-131, -12, "tree_ipe_yellow", 1.3], [-93, -12, "palm_b", 1.2], [-101, -20, "tree_ipe_pink", 1.25]]) k(n, x, z, { s, ry: x });
    post(-99.4, 22.6, -.3, [[sign("THE CITY →", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), 1], [sign("← VILLAGE", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), -1]]); post(-124.4, 12.4, 1.2, [[sign("← LOOKOUT", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), -1], [sign("PITCH →", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), 1]]);
    const OI = ["Bom dia!", "Oi, tudo bem?", "Coffee? It's fresh.", "The view up there is worth it!"]; loopOf([[-116, 20.5], [-108, 20], [-107.6, 25.4], [-113, 29.5], [-119, 26]], 3, OI); loopOf([[-100, 20.5], [-88, 15], [-72, 7.4], [-88, 13]], 2, OI); stand(-119.4, 23, 1.4, ["Pão de queijo, still warm!"]); stand(-104.8, 28.2, -2.2, ["Mangoes, papayas, bananas!"]); stand(-115, -4, 2, ["Pass the ball!"]); stand(-107, -11, -1, ["Gol!"]);
    HOT.push({ x: -108.6, z: 21.4, r: 2.6, label: "Play guitar", props: ["guitar", "notes", "bench"], yaw: .1, pose: (P, t, a) => { addGuitar(P, t, a); addSit(P, a); } }, { x: -131.6, z: 14.8, r: 2.8, label: "Pet the capybara", props: ["capy"], yaw: .95, pose: addPet }, { x: -151.4, z: -14, r: 4, label: "Take a selfie", props: ["camera"], yaw: .1, pose: addSelfie, photo: "lookout" });
  },

  // ---------- 2. the city: a ring road round a plaza, shops, a café, a building site ----------
  city() {
    const k = (...a) => W3D.kit(...a), RX = 31, RZ = 19, RW = 5.4;
    // roads, markings and kerbs
    const road = (x, z, w, d) => put(x, z, 0, M => { M.floor(w, d, "#3b3e4a", 0, .03, 0); }, M => M.floor(w, d, "#3b3e4a", 0, .05, 0), 1);
    for (const s of [-1, 1]) { for (let i = -2; i <= 2; i++) road(i * 13.48, s * RZ, 13.5, RW); for (let i = -1; i <= 1; i++) road(s * RX, i * 10.86, RW, 10.9); }
    const dash = (x, z, w, d, c = "#f4f1e4") => put(x, z, 0, M => M.floor(w, d, c, 0, .045, 0), null, 1);
    for (const s of [-1, 1]) { for (let x = -27; x <= 27; x += 2.2) if (Math.abs(Math.abs(x) - 12) > 2) dash(x, s * RZ, 1.1, .1); for (let z = -15; z <= 15; z += 2.2) if (Math.abs(z) > 2.6) dash(s * RX, z, .1, 1.1); }
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { for (const x of [-12, 12]) dash(x + i * .52, s * RZ, .3, RW - .6); dash(s * RX, i * .52, RW - .6, .3); }
    const kerb = (x, z, w, d) => put(x, z, 0, M => M.box(w, .1, d, "#d9d6cc", 0, 0, 0), null, 1); for (const s of [-1, 1]) { for (let x = -24; x <= 24; x += 8) if (x) { kerb(x, s * (RZ - RW / 2 - .1), 5.4, .18); kerb(x, s * (RZ + RW / 2 + .1), 5.4, .18); } for (const z of [-9, 9]) { kerb(s * (RX - RW / 2 - .1), z, .18, 10); kerb(s * (RX + RW / 2 + .1), z, .18, 10); } }
    // the rows of buildings
    const S = (t, bg, fg = "#fff") => sign(t, { w: 320, h: 64, bg, fg }), N = [[-39, 6.6, 4, "#d9a066", "punched", S("PADARIA", "#7a3f22"), "#c4513a"], [-30.5, 7.6, 6, "#c96f5a", "balcony", S("LIVRARIA", "#23405f"), "#2f6f8f"], [-21.6, 7.4, 8, "#7fa3c4", "glass", S("NEXT.JS STUDIO", "#111418"), null], [-12, 8.4, 5, "#e8cf9a", "punched", S("TYPE & SCRIPT", "#2f74c0"), "#2f74c0"], [-2, 7.8, 9, "#8fb7ae", "glass", S("NODE HOUSE", "#2f6b3f"), null], [7.4, 7.6, 6, "#e39a86", "balcony", S("GELATERIA", "#c93a74"), "#e87fa4"], [17, 8.2, 7, "#cdb7dc", "punched", S("PYTHON & CO", "#2f5a8a", "#ffd84a"), "#ffc93c"], [26.8, 7.8, 10, "#6f8fb4", "glass", S("REACT TOWER", "#1d2a38", "#6fdcff"), null], [36.4, 7.6, 5, "#e6b45f", "balcony", S("RISTORANTE", "#2f6b3f"), "#2f8f56"]];
    N.forEach(([x, w, f, wall, style, shop, awn]) => tower(x, -30.6, 0, { w, d: 8, floors: f, wall, style, shop, awn }));
    [[-39, 7, 5, "#8fc0b4", "balcony", S("FARMÁCIA", "#1f8f5a"), "#2f8f56"], [-30, 7.4, 7, "#e0b98a", "punched", S("SQL RECORDS", "#5a2f6b"), "#8a4fa0"], [-20.4, 8.2, 5, "#cf7f6a", "punched", S("FLORES", "#d8567f"), "#e87fa4"], [-10.6, 7.8, 8, "#86a9c9", "glass", S(".NET CORE", "#4a2fa0"), null], [-1, 7.8, 6, "#ecd9a8", "balcony", S("TESIFY", "#1f3f8a"), "#2f5fc0"], [8.8, 8, 7, "#a7c79a", "punched", S("MEETNOW", "#c0402f"), "#e0603f"]].forEach(([x, w, f, wall, style, shop, awn]) => tower(x, 30.6, Math.PI, { w, d: 8, floors: f, wall, style, shop, awn }));
    for (const [x, z, f, wall] of [[-34, -39.6, 11, "#8a9dc0"], [-8, -40, 13, "#7f94b4"], [12, -40, 10, "#a5a0c0"], [31, -40, 12, "#8aa6bc"]]) tower(x, z, 0, { w: 9, d: 7, floors: f, wall, style: "glass" });
    // the building site
    k("crane", 28, 33, { ry: .5, s: .8 }); W3D.round(28, 33, 1.2, 9); k("forklift", 21, 27.4, { ry: .7 }); k("workbench", 33.6, 28); k("pallet", 24, 30); k("crate_stack", 24, 30, { dy: .18 }); k("ladder", 34.8, 35.2); k("barrel", 19, 32); k("barrel", 19.8, 32.6); k("toolbox", 32.4, 27); for (let i = 0; i < 7; i++) k(i % 2 ? "barrier" : "cone", 18.6 + i * 2.7, 24.6);
    W3D.block(28, 38, 14, 5, 0, 0, 6); put(28, 38, 0, M => { for (let f = 0; f < 3; f++) { M.box(14, .22, 5, "#b9b6ae", 0, 2 + f * 2, 0); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) M.box(.28, 2, .28, "#c9c5ba", -6.6 + i * 2.64, f * 2, s * 2.2); } for (let i = 0; i < 12; i++) M.box(.05, .8, .05, "#8a4f34", -6.6 + i * 1.2, 6.2, 2.2); for (let i = 0; i < 4; i++) M.beam([-7 + i * 4.6, 0, 2.7], [-7 + i * 4.6, 6.4, 2.7], .05, "#e8a03a"); for (let f = 1; f < 4; f++) M.beam([-7, f * 2, 2.7], [7, f * 2, 2.7], .05, "#e8a03a"); }, M => M.box(14, 6.2, 5, "#b9b6ae", 0, 0, 0));
    const site = sign("BUILDING: SMALL TOOLS", { w: 448, h: 110, bg: "#ffc93c", fg: "#14353f", sub: "Border Creator · Box-shadow generator · Bin2Dec" });
    put(26.6, 24.5, 0, M => { for (const x of [-1.6, 1.6]) M.cyl(.06, .06, 2.2, 6, "#5a5d66", x, 0, 0); M.sign(site, 3.6, .9, 0, 1.4, .07, { both: true }); });
    // the plaza
    k("fountain", -13, 0, { s: 1.5 }); W3D.round(-13, 0, 1.6, 1.4); put(-13, 0, 0, M => { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; M.floor(1.05, .5, i % 2 ? "#cf8a6a" : "#efe6d0", Math.cos(a) * 3.9, .03, Math.sin(a) * 3.9, { ry: -a + Math.PI / 2 }); } });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52; k("bench_city", -13 + Math.cos(a) * 5.4, Math.sin(a) * 5.4, { ry: -a - Math.PI / 2 }); k(i % 2 ? "tree_small" : "tree_blossom", -13 + Math.cos(a + .52) * 7.6, Math.sin(a + .52) * 7.6, { s: .95, ry: i }); k("planter", -13 + Math.cos(a + .52) * 6.2, Math.sin(a + .52) * 6.2, { ry: -a - .52 + Math.PI / 2 }); }
    k("kiosk", -23.6, -9.6, { ry: .6 }); k("kiosk", -23.4, 10, { ry: 2.5 }); k("cafe_set", -1.4, 9.8); k("cafe_set", 2.4, 11); k("cafe_set", 6.4, 9.8, { ry: 1 }); k("news_box", -20, 13.2); k("news_box", -19.3, 13.2); k("mailbox_city", -17.6, 13.2); k("scooter", 22.4, 13.8, { ry: 1.4 }); k("scooter", 23.8, 13.8, { ry: 1.5 }); k("bicycle", 20.6, 13.7, { ry: 1.5 });
    k("bus_stop", -22, 24.2, { ry: Math.PI }); k("bus_stop", 4, -24, {}); for (const [x, z] of [[-9, 13], [14, -13], [-26, 24.4], [22, -24.4], [-34.6, -9], [35, 10]]) { k("trash_bin", x, z); k("hydrant", x + 1.4, z); }
    for (const s of [-1, 1]) { for (let x = -26; x <= 26; x += 10.4) { streetLamp(x, s * 15.4, s > 0 ? Math.PI / 2 : -Math.PI / 2); W3D.kit(Math.abs(x) % 4 < 2 ? "tree_oak" : "tree_small", x + 5.2, s * 23.6, { s: .82, ry: x }); } k("traffic_light", s * 27.6, s * 15.6, { ry: s > 0 ? 0 : Math.PI }); k("traffic_light", -s * 27.6, s * 15.6, { ry: s > 0 ? 0 : Math.PI }); for (const z of [-7, 7]) k("tree_small", s * 35.6, z, { ry: z }); for (let i = 0; i < 5; i++) k("bollard", s * (35.8 + .02), -2.4 + i * 1.2); }
    // the giant screen: the everyday stack
    const stack = paintSign(640, 400, g => { g.fillStyle = "#0f1a2b"; g.fillRect(0, 0, 640, 400); g.fillStyle = "#fff"; g.font = "40px 'Dela Gothic One'"; g.fillText("My everyday stack", 34, 62); PLACES[1].fact.bars.forEach(([n, v], i) => { const y = 104 + i * 41; g.fillStyle = "#cfe0f2"; g.font = "700 23px 'Zen Kaku Gothic New'"; g.fillText(n, 34, y + 18); g.fillStyle = "#24364f"; g.fillRect(220, y, 384, 20); g.fillStyle = ["#6fdcff", "#7be08d", "#4f9cff", "#ff8fb0", "#b79bff", "#ffd84a", "#ff9f5a"][i]; g.fillRect(220, y, 384 * v / 100, 20); }); }, 1);
    W3D.block(17, -1, .8, 7.4, 0, 0, 7); put(17, -1, -Math.PI / 2, M => { M.box(7.4, .5, .9, "#5a5d66", 0, 0, 0); for (const x of [-3, 3]) M.box(.3, 2.2, .3, "#3a3d46", x, .4, 0); M.box(7.4, 4.9, .4, "#20242e", 0, 2.2, 0, { shade: 1 }); M.sign(stack, 7, 4.4, 0, 2.45, .22); M.sign(HELLO, 7, 4.4, 0, 2.45, -.22, { ry: Math.PI }); }, M => { M.box(7.4, 4.9, .4, "#20242e", 0, 2.2, 0); M.sign(stack, 7, 4.4, 0, 2.45, .22); M.sign(HELLO, 7, 4.4, 0, 2.45, -.22, { ry: Math.PI }); });
    // the café: walk in
    const wood = "#8a5a34"; hall(3, -8.4, 0, { w: 13, d: 7.4, h: 3.1, wall: "#c4513a", inside: "#f3e2c4", floor: "#a8743f", name: "Café", up: 3, open: [{ side: 0, at: 0, w: 1.9, h: 2.25 }, { side: 0, at: -4, w: 3.6, h: 1.5, sill: .7 }, { side: 0, at: 4, w: 3.6, h: 1.5, sill: .7 }, { side: 1, at: 0, w: 3, h: 1.5, sill: .7 }],
      near(M, h) {
        M.box(13, 2.8, 7.4, "#cf6a52", 0, h + .14, 0); M.box(13.2, .2, 7.6, "#f7ecd8", 0, h + 2.9, 0); for (let i = 0; i < 6; i++) { const x = -5.2 + i * 2.08; M.box(.95, 1.25, .1, "#f7ecd8", x, h + .75, 3.7, { shade: 1 }); M.pane(.76, 1.06, "#8fc4de", x, h + .85, 3.77); } for (const x of [-4, 4]) { M.at(M.x + M.ox + x, M.y, M.z + M.oz, M.ry); awning(M, 4, 1, 2.72, 3.72, "#2f6b4a", "#fbf6ea"); M.at(M.x + M.ox - x, M.y, M.z + M.oz, M.ry); }
        M.sign(CAFE, 3.4, .62, 0, h - .5, 3.84); M.box(5.2, 1, .7, wood, -3.2, 0, -2.2); M.box(5.4, .08, .86, "#efe6d0", -3.2, 1, -2.2); M.model(model("coffee_machine"), -4.8, 1.08, -2.2, 0, .8); for (let i = 0; i < 5; i++) { M.cyl(.07, .09, .12, 7, i % 2 ? "#fff" : "#e87f6a", -3.6 + i * .3, 1.08, -2.05); } M.box(1.2, .42, .5, "#dff0f4", -1.6, 1.08, -2.2); for (let i = 0; i < 4; i++) M.blob(.11, .08, .11, ["#e8b86a", "#c9803a", "#ff9ab8", "#6b3f22"][i], -2 + i * .27, 1.18, -2.1);
        for (let s = 0; s < 3; s++) { M.box(5, .06, .3, wood, -3.2, 1.55 + s * .42, -3.42); for (let i = 0; i < 12; i++) M.cyl(.07, .06, .16 + hash2(i, s) * .12, 6, ["#c4513a", "#efe6d0", "#2f6b4a", "#e8b03a"][(i + s) % 4], -5.5 + i * .42, 1.61 + s * .42, -3.4); } M.sign(MENU, 1.7, 1.05, 1.2, 1.5, -3.46);
        for (let i = 0; i < 4; i++) M.model(model("bar_stool"), -5 + i * 1.1, 0, -1.4); for (const [x, z] of [[-4.4, 1.7], [4.4, 1.9], [4.2, -1.6]]) { M.model(model("coffee_table"), x, 0, z, 1, 1); M.model(model("armchair"), x - 1.2, 0, z, Math.PI / 2, .9); M.model(model("armchair"), x + 1.2, 0, z, -Math.PI / 2, .9); M.model(model("laptop_open"), x, .5, z, .4); } M.model(model("plant_monstera"), 5.7, 0, -3); M.model(model("plant_monstera"), -5.8, 0, 2.9); M.model(model("bookshelf_low"), 2.8, 0, -3.3); M.model(model("floor_lamp"), 5.8, 0, 3); for (const x of [-4, 0, 4]) { M.beam([x, h, 0], [x, 2.35, 0], .012, "#2a2a30"); M.cyl(.24, .08, .2, 8, "#2f6b4a", x, 2.18, 0); M.blob(.09, .09, .09, "#ffe9b0", x, 2.18, 0, { glow: ALWAYS, rough: 0 }); }
      }, far(M, h) { M.box(13, 2.8, 7.4, "#cf6a52", 0, h + .14, 0); } });
    for (const x of [-1, 3, 7]) W3D.lamp(x, 3.2, -8.4, 5, "#ffdca8", 1);
    for (const [x, z, w, d] of [[-.2, -10.6, 5.4, .8], [-1.4, -6.7, 3.2, .9], [7.4, -6.5, 3.2, .9], [7.2, -10, 3.2, .9]]) W3D.block(x, z, w, d, 0, 1, 2, false);
    k("tree_oak", 11, 5, { s: 1.1 }); k("tree_blossom", 23, -6, { s: 1.05 }); k("tree_blossom", 23, 5, { s: 1 }); k("tree_oak", 12, 12, { s: .9 }); for (const [x, z] of [[21, -10], [21, 0], [21, 9]]) k("planter", x, z, { ry: Math.PI / 2 }); k("bench_city", 13, 3, { ry: Math.PI / 2 }); k("bench_city", 13, -3.6, { ry: Math.PI / 2 });
    post(-37.6, 2.6, Math.PI / 2, [[sign("HILLS OF BRAZIL →", { w: 288, h: 56, bg: "#e9dcbc", fg: "#2b2118" }), 1]]); post(38, -2.6, -Math.PI / 2, [[sign("TOKYO →", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), 1]]);
    // traffic and people
    const lane = o => { const x = RX + o, z = RZ + o, r = 2.4 + o * .4, pts = []; for (const [cx, cz, a0] of [[x - r, z - r, 0], [-x + r, z - r, Math.PI / 2], [-x + r, -z + r, Math.PI], [x - r, -z + r, Math.PI * 1.5]]) for (let i = 0; i <= 5; i++) { const a = a0 + i / 5 * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return pts; };
    const out = lane(1.25), inn = lane(-1.25).reverse(); for (const [m, f, v, p] of [["taxi", 0, 4.2, out], ["car_sedan", .22, 4, out], ["bus", .45, 3.4, out], ["car_hatch", .74, 4.3, out], ["taxi", .1, 4.1, inn], ["car_hatch", .4, 4.4, inn], ["car_sedan", .7, 3.9, inn]]) CARS.push({ model: m, from: f, v, pts: p });
    const HI = ["Hey! Nice T-shirt.", "Is that a capybara?", "The café has good wifi.", "Ship it on Friday? Brave.", "Ciao, Leli!"]; loopOf(box4(-27, -15.6, 27, 15.6), 6, HI); loopOf(box4(-35, -23.4, 35, 23.4), 6, HI); loopOf([[-8, -4], [-6, 3], [-12, 7], [-19, 4], [-19, -4], [-12, -7]], 3, HI); stand(-1.2, -11.4, 0, ["What can I get you?"]); stand(31, 27.6, -1, ["Mind the crane!"]); stand(4.6, -23.4, 0, ["The bus is late again."]);
    HOT.push({ x: 7.2, z: -8.3, r: 1.7, label: "Write code", props: ["desk"], yaw: .25, pose: addType }, { x: -13, z: 4, r: 2.6, label: "Take a selfie", props: ["camera"], yaw: .1, pose: addSelfie, photo: "fountain" }, { x: 14.4, z: -.6, r: 2.8, label: "Read", props: ["book", "cards"], yaw: .15, pose: addRead });
  },

  // ---------- 3. Tokyo: a neon street at night, a ramen bar, a corner shop, the train, a shrine ----------
  tokyo() {
    const k = (...a) => W3D.kit(...a), Y = 1, NEON = ["#ff4f9a", "#4fe3ff", "#ffd23f", "#8f6bff", "#5dff9f", "#ff7a3f"];
    const ZN = -.6, ZS = 8.6;                        // the two sides of the street
    const T = (t, bg, fg, o = {}) => sign(t, { bg, fg, glow: 1, ...o }), V = (t, i, o = {}) => T(t, "#140f26", NEON[i % 6], { w: 72, h: 288, vertical: true, border: NEON[i % 6], ...o });
    const VERT = ["カラオケ", "居酒屋", "ゲーム", "喫茶店", "本屋", "アニメ", "寿司", "ホテル", "薬局", "レコード", "漫画", "酒場"].map((t, i) => V(t, i)), WIDE = [["ラーメン", "#d8322f", "#fff3d6"], ["アニメショップ", "#ff4f9a", "#fff"], ["ゲームセンター", "#3b2fd0", "#8ff3ff"], ["たこ焼き", "#ff7a1f", "#fff"], ["古本", "#1f6b4a", "#fff3d6"], ["カフェ 夜", "#3a2418", "#ffd9a0"], ["レコード", "#111", "#ffd23f"], ["お茶", "#2f7a3f", "#eaffd0"]].map(([t, b, f]) => T(t, b, f, { w: 288 }));
    // narrow buildings: tiled walls, lit windows, balconies, pipes, signs that stick out over the street
    const jp = (x, z, ry, i, w, floors, d = 6) => {
      const wall = ["#5a5470", "#6b5a5a", "#4f6070", "#75687a", "#5f5a4f", "#4a4a66"][i % 6], fh = 1.8, gf = 2.35, H = gf + floors * fh, c = NEON[i % 6], c2 = NEON[(i + 2) % 6]; W3D.block(x, z, w, d, ry, .5, Y + H); const [fx, fz] = turn(0, d / 2 + 1, ry); W3D.lamp(x + fx, Y + 1.7, z + fz, 5.5, "#ffc88a", .85); W3D.lamp(x + fx, Y + 4.2, z + fz, 5, c, .6);
      const win = (M, fine) => { for (const [a, span, dist] of [[0, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2], [Math.PI, w, d / 2]]) { const n = Math.max(1, Math.floor(span / 1.3)); for (let f = 0; f < floors; f++) for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * (span / n), s = Math.sin(a), e = Math.cos(a), q = hash2(i * 31 + j + a * 5, f * 7); M.pane(.84, .98, q < .3 ? "#ffdf9a" : q < .45 ? "#ffb87a" : q < .55 ? "#a8e0ff" : q < .62 ? "#ff9ac8" : "#262a44", e * u + s * (dist + .03), gf + f * fh + .5, -s * u + e * (dist + .03), { ry: a, glow: q < .62 ? NIGHT : 0 }); if (fine && !a) M.box(1, .06, .1, "#c9c4d6", u, gf + f * fh + .42, dist + .04, { shade: 1 }); } } };
      put(x, z, ry, M => {
        M.box(w, H, d, wall, 0, 0, 0, { shade: .75 }); M.box(w + .12, .24, d + .12, "#8a849c", 0, H - .04, 0); win(M, true); const F = d / 2;
        for (let f = 0; f < floors; f++) { M.box(w + .06, .1, .1, "#8a849c", 0, gf + f * fh, F, { shade: 1 }); if ((f + i) % 2) { M.box(w * .86, .08, .7, "#8a849c", 0, gf + f * fh + .08, F + .35); for (let q = 0; q <= 8; q++) M.box(.03, .55, .03, "#d8d4e4", (q / 8 - .5) * w * .84, gf + f * fh + .14, F + .67, { shade: 1 }); M.box(w * .86, .05, .05, "#d8d4e4", 0, gf + f * fh + .67, F + .67); if (f % 2) for (let q = 0; q < 3; q++) M.pane(.3, .42, ["#ff8fa8", "#fff", "#7fc8ff"][q], -.6 + q * .5, gf + f * fh + .7, F + .6); } }
        M.model(model("ac_unit"), w * .28, gf + fh * .9, F + .32, 0, .55); M.beam([w / 2 - .12, 0, F + .06], [w / 2 - .12, H, F + .06], .04, "#7a7488");
        // the shop
        M.box(w - .3, 2, .1, "#241c1c", 0, .06, F, { shade: 1 }); const n = 3; for (let q = 0; q < n; q++) { const pw = (w - .5) / n; M.pane(pw - .1, 1.45, q === 1 ? "#fff0c4" : "#ffd58a", (q - 1) * pw, .22, F + .06, { glow: NIGHT }); M.box(.05, 1.5, .06, "#4a2f1f", (q - 1) * pw, .2, F + .07, { shade: 1 }); M.box(pw - .1, .05, .06, "#4a2f1f", (q - 1) * pw, .95, F + .07, { shade: 1 }); }
        for (let q = 0; q < 5; q++) M.pane((w - .7) / 5 - .04, .42, [c, "#fff6e4"][q % 2], (q - 2) * (w - .7) / 5, 1.56, F + .16); M.sign(WIDE[i % 8], w - .4, .5, 0, 2.02, F + .2); M.box(w - .3, .56, .14, "#1a1528", 0, 1.99, F + .1, { shade: 1 });
        M.box(.14, 2.6, .62, "#1a1528", -w / 2 + .3, 2.75, F + .5, { shade: 1 }); for (const s of [-1, 1]) M.sign(VERT[i % 12], .58, 2.5, -w / 2 + .3 + s * .08, 2.8, F + .5, { ry: s * Math.PI / 2 }); M.halo(-w / 2 + .3, 4, F + .6, 1.9, c, .5); M.halo(0, .06, F + 1.4, 2.4, c, .3, true); M.halo(.4, .06, F + 2.3, 1.5, c2, .22, true);
        for (const s of [-1, 1]) { M.model(model("paper_lantern"), s * (w / 2 - .35), 1.35, F + .4, 0, .9); M.halo(s * (w / 2 - .35), 1.6, F + .45, .7, "#ff9a5a", .5); } if (i % 3 === 0) { M.box(w * .7, 1.3, .16, "#1a1528", 0, H + .3, F - .4); M.sign(WIDE[(i + 3) % 8], w * .66, 1.1, 0, H + .4, F - .3); } M.model(model(i % 2 ? "rooftop_tank" : "antenna"), w * .2, H + .16, -d * .2, i, .8);
      }, M => { M.box(w, H, d, wall, 0, 0, 0, { shade: .75 }); win(M, false); M.pane(w - .4, 1.8, "#ffd58a", 0, .2, d / 2 + .04, { glow: NIGHT }); for (const s of [-1, 1]) M.sign(VERT[i % 12], .58, 2.5, -w / 2 + .3 + s * .08, 2.8, d / 2 + .5, { ry: s * Math.PI / 2 }); }, Y);
    };
    const wN = [4.2, 5, 4.4, 4.8], NX = [82.6, 87.4, 92.3, 109.8, 125.6, 130.6, 135.4, 140.4]; NX.forEach((x, i) => jp(x, ZN - 3, 0, i, wN[i % 4], 2 + (i * 7) % 4)); [82.4, 87.2, 92.1, 97, 109.6, 114.2, 125.8, 130.7, 135.6, 140.6].forEach((x, i) => jp(x, ZS + 3, Math.PI, i + 5, wN[(i + 1) % 4], 2 + (i * 5 + 1) % 4));
    [[84, -10.4, 6], [93, -11, 7], [108.6, -10.6, 5], [127, -10.8, 7], [137, -10.6, 6], [88, 20, 7], [98.6, 19.6, 6], [111, 20, 8], [128, 19.8, 6], [138, 20, 7]].forEach(([x, z, f], i) => jp(x, z, z < 0 ? 0 : Math.PI, i + 3, 6, f, 5));
    // the ramen bar: walk in
    hall(100.6, ZN - 3.2, 0, { w: 8.6, d: 6.6, h: 2.9, wall: "#4a2f1f", inside: "#8a5a34", floor: "#5a3a26", ceiling: "#3a2418", name: "Ramen bar", up: 3.4, open: [{ side: 0, at: 1.2, w: 1.9, h: 2.2 }, { side: 0, at: -2, w: 3.2, h: 1.2, sill: .9 }],
      near(M, h) {
        M.box(8.6, 3.2, 6.6, "#6b4a3a", 0, h + .14, 0); for (let i = 0; i < 5; i++) M.pane(.95, 1.2, i % 2 ? "#ffdf9a" : "#ffb87a", -3.2 + i * 1.6, h + 1, 3.33, { glow: NIGHT }); M.sign(RAMEN, 4.4, .8, 0, h + .1, 3.44); M.halo(0, h + .4, 3.7, 3, "#ff5a3f", .5); M.halo(1.2, .06, 4.6, 3, "#ffb06a", .4, true);
        for (let i = 0; i < 4; i++) M.pane(.44, .5, i % 2 ? "#d8322f" : "#fff3d6", .52 + i * .46, 1.72, 3.36); for (const x of [-3.7, 2.8]) { M.model(model("paper_lantern"), x, 1.5, 3.65, 0, 1.2); M.halo(x, 1.8, 3.7, 1, "#ff7a4a", .6); }
        M.box(6.4, .95, .6, "#6b3f22", -.9, 0, -.7); M.box(6.6, .07, .85, "#c99a5f", -.9, .95, -.6); for (let i = 0; i < 6; i++) M.model(model("bar_stool"), -3.6 + i * 1.05, 0, .3, 0, .95); for (let i = 0; i < 4; i++) { const x = -3.3 + i * 1.6; M.cyl(.13, .22, .13, 9, i % 2 ? "#d8322f" : "#23304a", x, 1.02, -.5); M.cyl(.19, .19, .02, 9, "#e8b86a", x, 1.13, -.5); M.blob(.06, .03, .06, "#fff3d6", x + .06, 1.16, -.48); M.box(.05, .02, .16, "#4f8f42", x - .07, 1.15, -.5); M.beam([x + .2, 1.03, -.35], [x + .34, 1.03, -.65], .01, "#3a2418"); }
        M.box(7.6, .9, .6, "#8a8f98", 0, 0, -2.8); for (let i = 0; i < 3; i++) { M.cyl(.34, .34, .5, 10, "#c9ccd2", -2.4 + i * 1.5, .9, -2.75); M.halo(-2.4 + i * 1.5, 1.7, -2.7, .8, "#fff0d8", .25); } for (let i = 0; i < 8; i++) M.box(.34, .75, .03, i % 2 ? "#fff3d6" : "#f0d9a0", -3.4 + i * .5, 1.9, -3.15); for (const x of [-2.6, 0, 2.6]) { M.model(model("paper_lantern"), x, 1.95, .6, 0, 1); M.halo(x, 2.2, .6, 1.4, "#ffb06a", .45); }
      }, far(M, h) { M.box(8.6, 3.2, 6.6, "#6b4a3a", 0, h + .14, 0); M.sign(RAMEN, 4.4, .8, 0, h + .1, 3.44); } });
    W3D.block(99.7, ZN - 3.8, 6.6, .9, 0, Y, Y + 1, false); W3D.block(100.6, ZN - 6, 7.6, .8, 0, Y, Y + 1, false); W3D.lamp(100.6, Y + 2.2, ZN - 3, 6.5, "#ffb06a", 1.15);
    // the corner shop: walk in
    hall(103, ZS + 3.2, Math.PI, { w: 7.4, d: 6.4, h: 2.9, wall: "#dfe6ea", inside: "#b9c6cf", floor: "#aeb6bd", plank: "#98a1a9", ceiling: "#ffffff", name: "Corner shop", glow: 0, up: 2.2, open: [{ side: 0, at: 0, w: 1.9, h: 2.2 }, { side: 0, at: -2.4, w: 2.3, h: 1.6, sill: .5 }, { side: 0, at: 2.4, w: 2.3, h: 1.6, sill: .5 }],
      near(M, h) {
        M.box(7.4, 2, 6.4, "#8a93a8", 0, h + .14, 0); M.box(7.5, .75, .2, "#ffffff", 0, h - .55, 3.3, { glow: NIGHT }); M.sign(KONBINI, 6.8, .62, 0, h - .5, 3.42); M.halo(0, .06, 4.4, 4, "#d8f0ff", .45, true); for (const x of [-2, 0, 2]) M.box(1.4, .05, .2, "#ffffff", x, h - .07, 0, { glow: ALWAYS });
        const ITEMS = ["#ff5f7e", "#ffd23f", "#4fb3ff", "#6fd06a", "#ff9a3f", "#b98aff", "#ffffff"]; for (const [x, z, w, a] of [[-1.7, -.6, 2.4, 0], [1.7, -.6, 2.4, 0], [0, -2.95, 6.8, 0]]) for (let s = 0; s < (z < -2 ? 4 : 3); s++) { M.box(w, .05, .46, "#c9d2d8", x, .15 + s * .42, z); for (let i = 0; i < w / .2; i++) M.box(.15, .2 + hash2(i, s) * .12, .3, ITEMS[(i * 3 + s * 2 + (x > 0 ? 1 : 0)) % 7], x - w / 2 + .12 + i * .2, .2 + s * .42, z, { shade: 1 }); } M.box(1, .95, 2, "#2f6fc0", 2.9, 0, 1.6); M.box(1.1, .06, 2.1, "#fff", 2.9, .95, 1.6); M.box(.4, .34, .3, "#2a2d36", 2.9, 1, 1.3);
      }, far(M, h) { M.box(7.4, 2, 6.4, "#8a93a8", 0, h + .14, 0); M.box(7.5, .75, .2, "#ffffff", 0, h - .55, 3.3, { glow: NIGHT }); } });
    for (const x of [101.3, 104.7]) W3D.block(x, ZS + 3.8, 2.4, .5, 0, Y, Y + 1.5, false); W3D.block(103, ZS + 6.1, 6.8, .5, 0, Y, Y + 2, false); W3D.block(100.1, ZS + 1.6, 1.1, 2.1, 0, Y, Y + 1.1, false); W3D.lamp(103, Y + 2.5, ZS + 2.6, 7, "#e4f4ff", .5);
    // street things
    for (const [n, x, z, ry, s] of [["vending_machine", 85, ZN + .5, 0], ["vending_machine", 106.4, ZN + .4, 0], ["vending_machine", 107.5, ZN + .4, 0], ["vending_machine", 94.6, ZS - .5, Math.PI], ["vending_machine", 128.3, ZS - .5, Math.PI], ["jp_postbox", 98.4, ZS - .5, Math.PI], ["bicycle", 89.6, ZN + .6, .2], ["bicycle", 111.8, ZS - .7, .1], ["bicycle", 133, ZN + .6, -.1], ["scooter", 137.6, ZS - .8, .2], ["crate_stack", 127.8, ZN + .6, .4], ["crate", 84.7, ZS - .6, .3], ["trash_bin", 108.6, ZN + .5, 0], ["cone", 113, ZN + .7, 0], ["yatai", 117.4, 17, Math.PI / 2], ["yatai", 122.8, 13.6, -Math.PI / 2], ["yatai", 117.4, 11.4, Math.PI / 2], ["bench_city", 122.4, 18, -Math.PI / 2]]) k(n, x, z, { ry, s });
    for (const [x, z, c] of [[85, ZN + 1, "#a8e8ff"], [107, ZN + 1, "#a8e8ff"], [94.6, ZS - 1, "#ffd0e8"], [128.3, ZS - 1, "#a8e8ff"], [118.2, 17, "#ffb06a"], [122, 13.6, "#ffb06a"], [118.2, 11.4, "#ffb06a"]]) { W3D.lamp(x, Y + 1.3, z, 4, c, .9); put(x, z, 0, M => { M.halo(0, 1.2, 0, 1.5, c, .4); M.halo(0, .06, .3, 2, c, .32, true); }); }
    for (let x = 80; x <= 144; x += 12.8) { const z = ZS - .35; k("utility_pole", x, z, { ry: Math.PI / 2 }); for (const [dz, h] of [[-.5, 6], [.5, 6], [0, 5.4]]) if (x < 140) put(x, z, 0, M => M.wire([0, h, dz], [12.8, h, dz], .4, "#14121c", .014)); put(x, z, 0, M => M.wire([0, 5.2, 0], [4, 4.6, ZN - z], .5, "#14121c", .012)); }
    for (let x = 81; x < 146; x += 7.4) if (Math.abs(x - 118) > 3) { string([x, Y + 4.1, ZN + .1], [x + 1.4, Y + 4.1, ZS - .1], .45, 9, ["#ff8a5a", "#ffd07a", "#ff6f8f"]); W3D.lamp(x + .7, Y + 3.4, 4, 5, "#ff9a7a", .55); put(x + .7, 4, 0, M => { M.halo(0, .06, 0, 2.6, pickNeon(x), .24, true); M.halo(0, 3, 0, 2.2, "#ff9a6a", .22); }, null, Y); }
    put(118, 4, 0, M => { for (let i = -3; i <= 3; i++) { for (const s of [-1, 1]) { M.floor(.42, 2, "#d8d4e4", s * 3.9, .035, i * .95, { ry: Math.PI / 2 }); M.floor(.42, 2, "#d8d4e4", i * .7, .035, s * 5.6); } for (const s of [-1, 1]) if (i) M.floor(.42, 1.7, "#d8d4e4", i * .72, .036, s * i * .92, { ry: s * -.9 }); } }, null, Y); for (let x = 78; x < 148; x += 3) if (Math.abs(x - 118) > 6) put(x, 4, 0, M => M.floor(1.5, .1, "#b8b2c8", 0, .035, 0), null, Y);
    // the train on its viaduct
    for (let x = 72; x < 168; x += 8) { put(x + 4, -19.6, 0, M => { M.box(8.02, .5, 4.2, "#7a7690", 0, 4.4, 0); for (const s of [-1, 1]) { M.box(8.02, .6, .14, "#9a96b0", 0, 4.9, s * 2); } M.box(1, 4.4, 1, "#6a6680", 0, 0, 0, { tx: 1.5, tz: 2 }); for (const s of [-.6, .6]) M.beam([-4, 4.95, s], [4, 4.95, s], .04, "#c9c4d6"); M.box(.1, 2.2, .1, "#4a4660", 0, 4.9, -1.9); M.beam([0, 7, -1.9], [0, 7, .2], .04, "#4a4660"); }, M => { M.box(8.02, .5, 4.2, "#7a7690", 0, 4.4, 0); M.box(8.02, .6, .14, "#9a96b0", 0, 4.9, 2); M.box(1, 4.4, 1, "#6a6680", 0, 0, 0); }, 1); W3D.block(x + 4, -19.6, 1.1, 1.1, 0, 0, 6); }
    // the shrine at the end of the street
    const sx = 154, sz = 4; k("torii", 146.5, sz, { ry: Math.PI / 2, s: 1.5 }); for (const s of [-1, 1]) { W3D.round(146.5, sz + s * 1.75, .2, 4); W3D.lamp(147.6, 2.4, sz + s * 2.9, 5, "#ffcf8a", .9); }
    for (let i = 0; i < 10; i++) { const top = Y + .2 * (i + 1); put(148.2 + i * .42, sz, 0, M => M.box(.44, .2 * (i + 1), 4.6, "#8a8698", 0, 0, 0), null, Y); W3D.plat(148.2 + i * .42, sz, .44, 4.6, 0, top); W3D.block(148.2 + i * .42, sz, .42, 4.6, 0, 0, top, false); }
    const cy = Y + 2; W3D.plat(sx + 5, sz, 14, 15, 0, cy); W3D.block(sx + 5, sz, 14, 15, 0, 0, cy); put(sx + 5, sz, 0, M => { M.box(14, 2, 15, "#6f6b7e", 0, 0, 0); M.box(14.2, .16, 15.2, "#9a96a8", 0, 1.86, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) M.floor(2.2, 2, "#8a8698", -5.6 + i * 2.25, 2.03, -6.2 + j * 2.05); }, M => M.box(14, 2, 15, "#6f6b7e", 0, 0, 0), Y);
    W3D.block(sx + 8, sz, 4.4, 6, 0, cy, cy + 5); const shrine = M => { const R = "#c8322f", D = "#2f3f4a"; M.box(4.6, .4, 6.4, "#8a8698", 0, 0, 0); M.box(3.6, 2.1, 5, "#f3e6cf", .2, .4, 0); for (const z of [-2.7, -.95, .95, 2.7]) M.cyl(.13, .13, 2.3, 8, R, -2, .4, z); M.box(4.4, .22, 6, R, 0, 2.6, 0); M.roof(8, 1.7, 6.4, D, 0, 2.8, 0, { ry: Math.PI / 2, ridge: .62, under: "#7a2f2a" }); M.box(.3, .24, 5, "#e8c25a", 0, 4.4, 0); M.box(.24, .8, .24, "#e8c25a", 0, 4.4, 2.4); M.box(.24, .8, .24, "#e8c25a", 0, 4.4, -2.4); M.pane(1.6, 1.7, "#ffdf9a", -1.62, .5, 0, { ry: -Math.PI / 2, glow: NIGHT }); for (const z of [-1.7, 1.7]) M.pane(1.1, 1.3, "#ffc97a", -1.62, .7, z, { ry: -Math.PI / 2, glow: NIGHT }); M.wire([-2.1, 2.5, -2.7], [-2.1, 2.5, 2.7], .25, "#e8d9a8", .06); M.halo(-2.6, 1.5, 0, 3.4, "#ffb86a", .4); M.box(1, .6, .6, "#6b3f22", -2.9, 0, 0, { ry: Math.PI / 2 }); }; put(sx + 8, sz, 0, shrine, shrine, cy); W3D.lamp(sx + 5, cy + 1.6, sz, 8, "#ffc07a", 1.1);
    for (const s of [-1, 1]) for (const x of [153.6, 157]) { k("stone_lantern", x, sz + s * 3.1, { y: cy }); W3D.lamp(x, cy + 1, sz + s * 3.1, 3.4, "#ffd08a", .9); put(x, sz + s * 3.1, 0, M => M.halo(0, 1, 0, 1.1, "#ffd08a", .55), null, cy); }
    for (const [x, z, s] of [[154, 10.4, 1.1], [154, -2.6, 1.1], [163.6, 9.4, 1], [163, -1.8, 1]]) k("tree_blossom", x, z, { y: cy, s, ry: x }); for (const [x, z, s] of [[146.6, 11, 1.2], [146.4, -3.4, 1.2], [118, 23, 1.2], [79.6, -4, 1], [79.4, 12, 1]]) k("tree_blossom", x, z, { s, ry: z });
    post(78, 7, -Math.PI / 2, [[sign("← THE CITY", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), -1], [sign("SHRINE →", { h: 56, bg: "#e9dcbc", fg: "#2b2118" }), 1]]);
    const JP = ["こんばんは！", "Konbanwa!", "いらっしゃいませ！", "The ramen here is the best.", "Did you see the train?"]; loopOf([[80, 2.2], [142, 2.2], [142, 5.9], [80, 5.9]], 9, JP); loopOf([[116.6, 7], [118.8, 21], [119.2, 21], [118.6, -8], [116.2, -8]], 3, JP); stand(99.4, ZN - 4.9, 0, ["いらっしゃいませ！ Shoyu or miso?"]); stand(99.6, ZS + 1.4, 1.5, ["Welcome! いらっしゃいませ！"]); stand(118.6, 14.4, 1.5, ["Takoyaki, six for 500 yen!"]);
    HOT.push({ x: 118, z: 4, r: 3.4, label: "Take a selfie", props: ["camera"], yaw: .1, pose: addSelfie, photo: "crossing" }, { x: 102.6, z: ZN - 1.4, r: 1.6, label: "Sing karaoke", props: ["mic", "notes"], yaw: .1, pose: addSing }, { x: 156, z: 4, r: 3, label: "Practise Japanese", props: ["book", "cards"], yaw: .15, pose: addRead });
  },
  // ---------- between the places: a lighthouse cape, a lookout with a pier, paths that will lead further ----------
  country() {
    const k = (...a) => W3D.kit(...a); k("lighthouse", -58, 63, { s: 1.35 }); KEEP.push([-58, 63, 4]); k("bench_city", -54.6, 58, { ry: .6 }); k("sailboat", -44, 74, { y: -.5, s: 1.1, solid: false }); k("sailboat", 26, 78, { y: -.5, ry: 2, solid: false }); k("luzzu", -70, 74, { y: -.42, ry: 1, solid: false });
    for (const [x, z] of [[-84, 12.4], [-64, 6.8], [-51, 3.6], [52, 4.2], [62, 8.4]]) streetLamp(x, z, 0, "lamp_classic"); k("bench_city", -66, 1.8, { ry: 0 }); k("gazebo", 60.5, 15.5, { s: 1.1 }); KEEP.push([60.5, 15.5, 4]); k("picnic", -60, 10); k("bench_city", -78, 5.6, { ry: .4 }); k("bird_house", -57, 7.6);
    put(70, -47, 0, M => { for (let i = 0; i < 14; i++) M.box(2, .1, .52, i % 2 ? "#a8743f" : "#b98450", 0, -.1, -i * .56); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) M.cyl(.09, .09, 2.4, 6, "#6b4a2c", s * .95, -1.7, -i * 1.8); }, null, .7); W3D.plat(70, -50.6, 2, 7.8, 0, .72); k("deck_chair", 69.6, -53, { y: .72, ry: Math.PI }); k("parasol_beach", 74, -42); k("deck_chair", 75.4, -42.4, { ry: Math.PI - .3 }); k("lifebuoy", 66.4, -43); k("luzzu", 63, -58, { y: -.42, ry: .4, solid: false });
    const W = { h: 56, bg: "#e9dcbc", fg: "#2b2118" }; post(-68.4, 9, -.4, [[sign("LIGHTHOUSE ↓", W), 1], [sign("← BRAZIL", W), -1]]); post(64, 11, .2, [[sign("TOKYO →", W), 1], [sign("PIER ↑", W), -1]]);
    HOT.push({ x: -57, z: 55.4, r: 2.4, label: "Take a selfie", props: ["camera"], yaw: .1, pose: addSelfie, photo: "lighthouse" }, { x: -54, z: 60, r: 2, label: "Read by the sea", props: ["book"], yaw: .15, pose: addRead }, { x: 70, z: -52, r: 2.4, label: "Eat popcorn", props: ["popcorn"], yaw: .15, pose: addPopcorn });
  },
};
const pickNeon = x => ["#ff4f9a", "#4fe3ff", "#ffd23f", "#8f6bff"][Math.floor(x) % 4];
let BRASIL, HELLO, CAFE, MENU, RAMEN, KONBINI;
function buildPlaces() {
  BRASIL = sign("BRASIL", { w: 384, h: 110, bg: "#2f8f56", fg: "#ffe45c", border: "#ffd23f" }); CAFE = sign("CAFÉ COM CÓDIGO", { w: 384, h: 72, bg: "#2f6b4a", fg: "#fff3d6" }); RAMEN = sign("ラーメン", { w: 448, h: 88, bg: "#d8322f", fg: "#fff3d6", glow: 1 }); KONBINI = sign("コンビニ 24h", { w: 448, h: 48, bg: "#1f6fd0", fg: "#fff", glow: 1 });
  HELLO = paintSign(640, 400, g => { const q = g.createLinearGradient(0, 0, 640, 400); q.addColorStop(0, "#c93a74"); q.addColorStop(1, "#ffc93c"); g.fillStyle = q; g.fillRect(0, 0, 640, 400); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "92px 'Dela Gothic One'"; g.fillText("OLÁ!", 320, 150); g.fillText("CIAO!", 320, 250); g.fillText("HELLO!", 320, 350); }, 1);
  MENU = paintSign(256, 160, g => { g.fillStyle = "#22302a"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#fff3d6"; g.font = "26px 'Dela Gothic One'"; g.fillText("Menu", 18, 36); g.font = "700 18px 'Zen Kaku Gothic New'"; ["Espresso", "Cappuccino", "Pão de queijo", "Tiramisù"].forEach((t, i) => g.fillText(t, 18, 66 + i * 24)); });
  for (const b of Object.values(BUILDERS)) b();
  ATLAS.tex = new THREE.CanvasTexture(ATLAS.c); ATLAS.tex.encoding = THREE.LinearEncoding; ATLAS.tex.anisotropy = 4; MAT_SIGN.uniforms.map.value = ATLAS.tex;
}
const GLYPHS = "ラーメンカオケ居酒屋ゲ喫茶店本アニ寿司ホテル薬局レコド漫画場ショップセンタたこ焼き古フェ夜お茶コビ";
