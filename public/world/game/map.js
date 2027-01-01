// The words on top, the map and travelling.
"use strict";

// ---------- the words on top ----------
let here = null,
  toldT = 0,
  shownT = 0;
function tell(s) {
  $("toast").textContent = s;
  $("toast").classList.add("on");
  toldT = 2.6;
}
function arrive(P) {
  here = P;
  $("name").textContent = P.name;
  $("line").textContent = P.line;
  const f = P.fact,
    box = $("fact");
  box.replaceChildren();
  const h = document.createElement("h2");
  h.textContent = f.title;
  box.append(h);
  if (f.chips) {
    const ul = document.createElement("ul");
    ul.className = "chips";
    f.chips.forEach(c => {
      const li = document.createElement("li");
      li.textContent = c;
      ul.append(li);
    });
    box.append(ul);
  }
  if (f.bars) {
    const dl = document.createElement("dl");
    f.bars.forEach(([n, v]) => {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = n;
      dd.innerHTML = `<i style="width:${v}%"></i><span>${v}%</span>`;
      dl.append(dt, dd);
    });
    box.append(dl);
  }
  $("place").hidden = false;
  fold(VH < 480 || VW < 700);
  clearTimeout(arrive.t);
  arrive.t = setTimeout(() => fold(true), VW < 700 ? 5500 : 9000);
  try {
    history.replaceState({ worldStop: P.id }, "", "#" + P.id);
  } catch (e) {
    /* the address just stays as it was */
  }
}
const fold = f => {
  $("place").classList.toggle("folded", f);
  $("more").setAttribute("aria-expanded", !f);
};
$("more").onclick = () => {
  clearTimeout(arrive.t);
  fold(!$("place").classList.contains("folded"));
};
function words(dt) {
  const p = RIG.position,
    P = PLACES.find(q => rectDist(p.x, p.z, q) < -3);
  if (P && P !== here) arrive(P);
  toldT -= dt;
  if (toldT < 0) $("toast").classList.remove("on");
  if ((walked > 5 || (shownT += dt) > 14) && !words.gone) {
    words.gone = true;
    $("help").classList.add("gone");
  }
}

// ---------- the map: lies on its side on an upright phone, so it is twice as big there ----------
const chart = { tall: false, pic: null, el: document.querySelector(".chart"), stars: [] };
const onMap = (x, z) => {
  const u = ((x - BOUND.x0) / BOUND.w) * 100,
    v = ((z - BOUND.z0) / BOUND.d) * 100;
  return chart.tall ? [100 - v, u] : [u, v];
};
const putPin = (e, x, z) => {
  const [l, t] = onMap(x, z);
  e.style.left = l + "%";
  e.style.top = t + "%";
  return e;
};
const tag = (name, cls, text) => {
  const e = document.createElement(name);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const SPOTS = [
  ["Festa", -112, 26], ["Lookout", -152, -16], ["Lighthouse", -58, 66], ["Pier", 71, -50], ["Shrine", 158, 9],
  ["Neon tower", 150, -32],
];
function paintMap() {
  // the island once, from the picture the ground uses, with every house on it
  const c = (chart.pic = document.createElement("canvas")),
    T = homeGround().image,
    w = (c.width = T.width),
    h = (c.height = T.height),
    g = c.getContext("2d"),
    I = g.createImageData(w, h),
    a = T.data,
    mix = (p, q, u) => p.map((v, i) => lerp(v, q[i], u));
  for (let i = 0; i < w * h; i++) {
    const d = (a[i * 4 + 1] / 255 - 0.5) * 40,
      x = BOUND.x0 + ((i % w) / w) * BOUND.w,
      G = grassAt(x, 0);
    let q = d < -1 ? mix([88, 178, 200], [52, 136, 172], smooth(2, 14, -d)) : d < 1.5 ? [232, 214, 164] : G.map(v => v * 1.12);
    if (d > -1 && a[i * 4] > 127) q = a[i * 4 + 2] < 60 ? [214, 176, 124] : a[i * 4 + 2] < 190 ? [206, 200, 188] : [92, 84, 120];
    I.data.set([q[0], q[1], q[2], 255], i * 4);
  }
  g.putImageData(I, 0, 0);
  const X = x => ((x - BOUND.x0) / BOUND.w) * w,
    Z = z => ((z - BOUND.z0) / BOUND.d) * h,
    seen = new Set();
  for (const c of CELLS.values())
    for (const s of c.solids) {
      if (s.r || seen.has(s) || s.w * s.d < 3.5 || !s.cam) continue;
      seen.add(s);
      g.save();
      g.translate(X(s.x), Z(s.z));
      g.rotate(-Math.atan2(s.s, s.c));
      g.fillStyle = s.x > 60 ? "#ffcf7a" : s.x < -60 ? "#c4613a" : "#f4f0e6";
      g.fillRect((-s.w * w) / BOUND.w, (-s.d * h) / BOUND.d, (s.w * 2 * w) / BOUND.w, (s.d * 2 * h) / BOUND.d);
      g.restore();
    }
}
function drawMap() {
  if (!chart.pic) paintMap();
  const tall = (chart.tall = innerHeight > innerWidth && innerWidth < 700),
    c = $("mapPic"),
    p = chart.pic,
    g = c.getContext("2d"),
    pins = $("pins");
  chart.el.classList.toggle("tall", tall);
  [c.width, c.height] = tall ? [p.height, p.width] : [p.width, p.height];
  if (tall) {
    g.translate(p.height, 0);
    g.rotate(Math.PI / 2);
  }
  g.drawImage(p, 0, 0);
  pins.replaceChildren();
  for (const [name, x, z] of SPOTS) pins.append(putPin(tag("span", "spot", name), x, z));
}
function openMap(layer) {
  if (open() || !ready || quest.on || fete.on) return;
  held.clear();
  $("map").showModal();
  journeys.show(layer);
}
addEventListener("resize", () => {
  if ($("map").open) journeys.resize();
});
$("mapBtn").onclick = () => openMap();
$("mapClose").onclick = () => $("map").close();
$("map").onclick = e => {
  if (e.target === $("map")) $("map").close();
};
const frameDone = () => new Promise(r => requestAnimationFrame(r));
async function settle(x, z, tick, quick) {
  let first = 0;
  for (let i = 0; i < 900; i++) {
    const left = stream(x, z, 26);
    first = Math.max(first, left);
    if (tick) tick(first ? 1 - left / first : 1);
    if (!left && i > 1) break;
    await frameDone();
  }
  await farCity.arrive(x, z, quick);
}
async function travel(P) {
  $("map").close();
  if (busy) return;
  busy = true;
  held.clear();
  $("fade").classList.add("on");
  try {
    await new Promise(r => setTimeout(r, calm ? 0 : 320));
    put0(P);
    await settle(P.at[0], P.at[1]);
    arrive(P);
  } finally {
    busy = false;
    $("fade").classList.remove("on");
  }
}
function put0(P) {
  stopRace();
  journeys.activate(P);
  const [x, z, a] = P.at;
  const terrain = groundH(x, z),
    y =
      x > 8000
        ? mercury.open(x, z)
          ? floorAt(x, z, terrain + 1.2)
          : spinola.here(x, z) || portomaso.here(x, z)
            ? floorAt(x, z, terrain + 3) // the quays stand up to 3.3 m over the seabed
            : maltaStreets.arrivalY(x, z, terrain)
        : terrain;
  RIG.position.set(x, standAt(x, z, y), z); // on the paving, a step or a deck from the first frame on
  rotY = heading = a;
  view.az = a + Math.PI;
  view.el = P.el ?? (P.id === "vesuvio" ? 0.44 : P.id === "beggars" ? -0.012 : x > 700 ? 0.12 : 0.24);
  vy = 0;
  speed = 0;
  flying = false;
  act(null);
  light(x, z);
  trail.length = 0;
  swimming = false;
  if (DRIVE.now) DRIVE.leave();
  gather();
  for (const f of ON.put) f(P);
  camera(0, true);
  talker = null;
}
