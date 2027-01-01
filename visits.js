// Counts visits to the game and to the website without knowing who comes. Both pages load this file.
// Every report holds the whole visit so far; the server keeps the newest one. The number of a visit is random and new for every
// page load. In the browser stay only two dates and a count for each page. No cookies, names or positions. Nothing at all is
// kept or sent when the browser asks for privacy (Global Privacy Control, Do Not Track) or the visitor has switched it off.
window.VISITS = (() => {
  "use strict";
  const HERE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
    // On somebody's own machine nothing is sent, unless a server is named: /?visits=http://127.0.0.1:8796
    SERVER = HERE ? new URLSearchParams(location.search).get("visits") : navigator.webdriver ? null : "https://play.xn--hz2b54t.online",
    page = document.getElementById("root") ? "website" : "game",
    EVERY = 30, // seconds between two reports
    MOST = 40; // places, and things done
  const keep = (key, value) => {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {} // private mode
    return null;
  };
  const KEY = "visits-",
    // the browser's wish counts more than the switch
    wished = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1",
    leaving = location.search[1] === "/", // on the way to the website
    allowed = () => !!SERVER && !wished && !leaving && keep(KEY + "off") !== "1";

  const now = new Date(),
    two = n => String(n).padStart(2, "0"),
    query = new URLSearchParams(location.search),
    short = (text, most) => String(text || "").slice(0, most),
    word = id => short(id, 60).replace(/[^\w-]+/g, "-").slice(0, 30);
  let from = "";
  try {
    from = new URL(document.referrer).host;
  } catch {} // opened directly
  const visit = {
    id: Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join(""),
    page,
    day: `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`,
    since: "", last: null, count: 1,
    from: from === location.host ? "" : short(from, 100),
    tag: short(query.get("utm_source"), 60),
    campaign: short(query.get("utm_campaign"), 60),
    lang: short(navigator.language, 20),
    screen: [screen.width, screen.height],
    touch: matchMedia("(pointer: coarse)").matches,
    loaded: null, stage: "page", active: 0, fps: null, as: null, together: 0, places: {}, did: {},
  };
  function begin() {
    let old = {};
    try {
      old = JSON.parse(keep(KEY + page)) || {};
    } catch {} // spoiled: a first visit
    const date = d => (/^\d{4}-\d\d-\d\d$/.test(d) ? d : null);
    visit.since = date(old.since) || visit.day;
    visit.last = date(old.last);
    visit.count = (Number.isInteger(old.count) && old.count > 0 ? old.count : 0) + 1;
    keep(KEY + page, JSON.stringify({ since: visit.since, last: visit.day, count: visit.count }));
  }
  // Milliseconds since the page opened in which somebody could see it
  let hidden = 0,
    since = document.hidden ? 0 : null; // when it went out of sight
  document.addEventListener("visibilitychange", () => {
    const t = performance.now();
    if (document.hidden) since ??= t;
    else if (since !== null) {
      hidden += t - since;
      since = null;
    }
  });
  const inSight = () => (since ?? performance.now()) - hidden;
  // The last step that the opening of the game has reached (worldLoad in index.html)
  const stage = () => {
    const at = window.LOAD?.at;
    if (visit.loaded !== null) return "ready";
    return !at || at < 0.05 ? "page" : at < 0.55 ? "files" : at < 0.66 ? "coast" : at < 0.68 ? "people" : "town";
  };
  const add = (list, id, n) => {
    const w = word(id);
    if (w && (list[w] || Object.keys(list).length < MOST)) list[w] = (list[w] || 0) + n;
  };
  function send(last) {
    if (!allowed()) return;
    visit.stage = stage();
    const body = JSON.stringify({ ...visit, active: Math.round(visit.active) });
    try {
      if (last && navigator.sendBeacon?.(SERVER + "/visit", body)) return;
      fetch(SERVER + "/visit", { method: "POST", body, keepalive: true, mode: "no-cors", credentials: "omit" }).catch(() => {});
    } catch {} // a visit less in the list
  }

  // Once a second: where the visitor is. `where` and `watch` come from the page
  let where = () => word(location.pathname.split("/")[1]) || "home",
    watch = null,
    before = performance.now(),
    sent = 0;
  setInterval(() => {
    const t = performance.now(),
      dt = Math.min(2, (t - before) / 1000); // no more after a sleep
    before = t;
    if (document.hidden || !allowed()) return;
    visit.active += dt;
    if (visit.loaded !== null) {
      add(visit.places, where(), 1);
      watch?.(visit);
    }
    if ((sent += dt) >= EVERY) {
      sent = 0;
      send();
    }
  }, 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) send(true);
  });
  addEventListener("pagehide", () => send(true));
  if (allowed()) {
    begin();
    send();
  }
  const VISITS = {
    did: what => add(visit.did, what, 1),
    // The page can be used now
    ready(o = {}) {
      if (visit.loaded !== null) return;
      if (o.where) where = o.where;
      watch = o.watch || null;
      visit.loaded = Math.round(inSight());
      send();
    },
    // Whether there is anything to switch: not when the browser has already said no
    choice: !wished,
    get on() {
      return !wished && keep(KEY + "off") !== "1";
    },
    set on(yes) {
      if (yes) {
        keep(KEY + "off", null);
        if (allowed() && !visit.since) begin();
        return;
      }
      for (const p of ["game", "website"]) keep(KEY + p, null);
      keep(KEY + "off", "1");
      visit.since = "";
    },
  };
  if (page === "website") addEventListener("load", () => VISITS.ready());
  return VISITS;
})();
