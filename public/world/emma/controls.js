// What the player asks for: keys, thumbs, gamepad and the buttons. Loaded after game/map.js.
"use strict";
// ---------- what the player asks for: keys, thumbs, gamepad ----------
const held = new Set(),
  stick = { x: 0, y: 0 },
  KEYS = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
  };
let ready = false,
  busy = false,
  shift = false,
  rotY = 0,
  heading = 0,
  speed = 0,
  phase = 0,
  walkW = 0,
  vy = 0,
  flying = false,
  air = 0,
  squash = 0,
  room = null,
  walked = 0,
  PROPS = null,
  action = null;
// What the reactions look like on somebody who stands (game/reactions.js)
const LAUGH = {
    label: "Stop",
    yaw: 0,
    pose: (P, t, a) => {
      const shake = Math.sin(t * 19);
      for (const [k, s] of [["L", -1], ["R", 1]]) mixArm(P.arms[k], { sx: -0.75, sz: s * 0.25, ex: -1.35, ez: -s * 0.75, hy: 0, curl: 0.4, thumb: 0.4 }, a); // both hands on the belly
      P.lean += (0.16 + 0.03 * shake) * a;
      P.y += 0.012 * shake * a;
      P.headX += (-0.2 + 0.05 * shake) * a;
      P.grin = Math.max(P.grin, a);
      if (a > 0.5) P.eyes = "happy";
    },
  },
  HEART = {
    label: "Stop",
    yaw: 0,
    pose: (P, t, a) => {
      for (const [k, s] of [["L", -1], ["R", 1]]) mixArm(P.arms[k], { sx: -0.95, sz: s * 0.2, ex: -1.5, ez: -s * 0.85, hy: s * 0.6, curl: 0.5, thumb: 0.2 }, a); // hands on the heart
      P.headZ += 0.13 * Math.sin(t * 3) * a;
      P.hipRoll += 0.05 * Math.sin(t * 3) * a;
      P.smile = Math.max(P.smile, a);
      if (a > 0.5) P.eyes = "happy";
    },
  },
  COME = {
    label: "Stop",
    yaw: 0,
    pose: (P, t, a) => {
      mixArm(P.arms.R, { sx: -0.5, sz: 1.5, ex: -0.9 - 0.6 * Math.sin(t * 8), ez: -0.5, hy: 1.2, curl: 0.3 + 0.3 * Math.sin(t * 8), thumb: 0.3 }, a); // a big sweep towards themselves
      P.twist += 0.14 * a;
      P.smile = Math.max(P.smile, a);
      P.brow += 0.5 * a;
    },
  },
  CHEER = { label: "Stop", yaw: 0, pose: (P, t, a) => addJoy(P, t, a) };
const WAVE = { label: "Wave", yaw: 0, pose: (P, t, a) => addWave(P, t, a, "R") };
let spotNow = null;
const open = () => busy || dance.on || TALK.on || $("map").open || $("goals").open || $("pause").open || $("who").open || $("lines").open;
addEventListener("keydown", e => {
  if (!ready || open() || e.ctrlKey || e.metaKey || e.altKey) return;
  const onBtn = e.target.closest("button, a");
  if (KEYS[e.code]) {
    held.add(KEYS[e.code]);
    e.preventDefault();
  } else if (e.code === "Space" && !onBtn) {
    e.preventDefault();
    if (!e.repeat) jump();
  } else if ((e.code === "KeyE" || (e.code === "Enter" && !onBtn)) && !e.repeat) doIt();
  else if (PAD.key(e)) e.preventDefault();
  else if (e.code === "KeyM" && !e.repeat) openMap();
  else if (e.code === "KeyR" && !e.repeat) rideIt();
  else if (e.code === "KeyG" && !e.repeat) openGoals();
});
addEventListener("keyup", e => {
  if (KEYS[e.code]) held.delete(KEYS[e.code]);
  if (e.code === "Space") letGo();
  PAD.up(e.code);
});
for (const n of ["keydown", "keyup"])
  addEventListener(n, e => {
    shift = e.shiftKey;
  });
addEventListener("blur", () => {
  held.clear();
  shift = false;
  letGo();
  MV.low = false;
  for (const b of PAD.all) PAD.up(b.key);
});
// Release pointer focus before showModal() remembers the opener. Otherwise
// closing the map sends the next Space back to the button instead of Jump.
// Keyboard activation has a zero click count and keeps native focus.
addEventListener(
  "click",
  e => {
    if (e.detail) e.target.closest("button")?.blur();
  },
  { capture: true },
);
function jump() {
  if (TALK.on) return TALK.next();
  if (!ready || open()) return;
  if (quest.freeze) {
    MV.held = true;
    return;
  }
  act(null);
  if (DRIVE.now) {
    if (DRIVE.now.jump) DRIVE.now.jump();
    return;
  }
  MV.held = true;
  MV.want = 0.14;
}
const letGo = () => {
  MV.held = false;
};
const halted = () => open() || quest.freeze; // a screen is open, or a song holds Emma in place
// Run is a switch: tap Run, or touch the stick twice, and Emma runs until he stops. The same button bursts ahead while he runs.
function runOn() {
  if (MV.run || !ready || halted() || DRIVE.now) return;
  if (action) act(null);
  MV.run = 1;
  MV.idle = 0;
  FX.kick(2);
  BUZZ(8);
}
function runKey() {
  if (DRIVE.now?.act && ready && !open()) return DRIVE.now.act();
  if (DRIVE.now || !ready || halted()) return;
  if (MV.mode === "air" || MV.mode === "glide" || (MV.run && (INP.go || (MV.mode === "fly" && MV.idle < 0.4)))) {
    MV.run = 1;
    return dash();
  }
  if (MV.run) MV.run = 0;
  else runOn();
}
const rideIt = () => {
  if (DRIVE.now || race.on || ["fly", "rail", "zip"].includes(MV.mode)) return;
  toggleRide();
};
function act(A) {
  action = A;
  if (A) {
    if (A !== WAVE) fold(true);
    if (PROPS) PROPS.world.rotation.y = facing();
    heading = facing() + A.yaw;
  }
  label();
}
function doIt() {
  if (TALK.on) return TALK.next();
  if (!ready || halted()) return;
  if (action) return act(null);
  const h = spotNow || WAVE;
  if (h.run) {
    h.run();
    spotNow = null;
    return label();
  }
  if (flying) return;
  if (riding && h !== WAVE) {
    if (swimming) return;
    toggleRide();
  }
  act(h);
  if (h.photo) photo(h);
}
function label() {
  const s = action ? (action === WAVE ? "Wave" : "Stop") : (spotNow || WAVE).label;
  if ($("doText").textContent !== s) {
    $("doText").textContent = s;
    $("doShort").textContent = s === "Take a selfie" ? "Selfie" : s === "Practise Japanese" ? "Study" : s.split(" ")[0];
    $("do").setAttribute("aria-label", s); // A brief action hides both text nodes from screen readers.
  }
  $("do").classList.toggle("hot", !!spotNow && !action);
  $("do").classList.toggle("brief", $("doShort").textContent === s);
}
// gamepad, the usual layout: A jump, X dash, B slide or slam, Y do, LB ride, RB fly, RT sprint, right stick looks
const JOY = { x: 0, y: 0, run: false, was: [] };
function gamepad(dt) {
  const g = JOY.on && [...navigator.getGamepads()].find(Boolean);
  if (!g) return;
  if (PADMENU(g, dt)) {
    JOY.x = JOY.y = 0;
    JOY.run = false;
    return;
  }
  const dead = v => (Math.abs(v) < 0.16 ? 0 : v),
    b = i => !!g.buttons[i] && g.buttons[i].pressed;
  JOY.x = dead(g.axes[0]);
  JOY.y = dead(g.axes[1]);
  JOY.run = b(7);
  const lx = dead(g.axes[2] || 0),
    ly = dead(g.axes[3] || 0);
  if (lx || ly) {
    look(lx * 2.7 * dt, ly * 2.3 * dt, 1);
  }
  [
    [0, jump, letGo],
    [2, dash],
    [1, () => (dance.on ? endDance(false) : lowDown()), lowUp],
    [3, doIt],
    [4, rideIt],
    [5, flyKey],
    [10, runKey],
    [8, () => ($("map").open ? $("map").close() : openMap())],
    [9, () => openPause()],
    ...[14, 13, 12, 15].map((i, l) => [i, () => press(l)]),
  ].forEach(([i, down, up]) => {
    const now = b(i);
    if (now !== !!JOY.was[i]) {
      if (now) down();
      else if (up) up();
    }
    JOY.was[i] = now;
  });
}
addEventListener("gamepadconnected", () => {
  JOY.on = true;
});
addEventListener("gamepaddisconnected", () => {
  JOY.on = false;
  JOY.x = JOY.y = 0;
});

const THUMBS = matchMedia("(pointer: coarse)").matches;
// ---------- the buttons under the right thumb: they sit in an arc around Jump and react the moment they are touched ----------
const ICON = {
  drive:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.6a7.4 7.4 0 0 1 7.2 5.6H4.8A7.4 7.4 0 0 1 12 4.6zM4.7 13l4.9 1.4 1.1 4.9A7.4 7.4 0 0 1 4.7 13zm8.6 6.3 1.1-4.9 4.9-1.4a7.4 7.4 0 0 1-6 6.3z",
  run: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.9 19.4l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7L8.2 17l-4.9-1-.4 2z",
  walk: "M15.5 3.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6z",
  dash: "M4 5l8 7-8 7zM12 5l8 7-8 7z",
  low: "M12 20 4 11h4.6V4h6.8v7H20z",
  fly: "M2 9c4-1 7 0 10 4 3-4 6-5 10-4-2 1-3 2-3.6 4-1 3-3.6 4-6.4 4s-5.4-1-6.4-4C5 11 4 10 2 9z",
  more: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
};
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// A phone can suspend a gesture without sending pointerup. Release every owner,
// including the camera, before a dialog or a return from the background.
const pointerResets = [],
  resetPointers = () => {
    for (const reset of pointerResets) reset();
  };
for (const n of ["blur", "pagehide", "orientationchange"]) addEventListener(n, resetPointers);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetPointers();
});
document.addEventListener("focusin", e => {
  if (e.target.closest("dialog")) resetPointers();
});
function press2(el, down, up) {
  // one button, one finger; dragging that finger also turns the camera, so you can hold Jump and look. A thumb that only rolls a little turns nothing
  let id = null,
    was = null,
    far = false,
    t0 = 0;
  el.onpointerdown = e => {
    if (id !== null) return;
    id = e.pointerId;
    was = [e.clientX, e.clientY];
    far = false;
    t0 = e.timeStamp;
    el.setPointerCapture(id);
    el.classList.add("down");
    down();
  };
  el.onpointermove = e => {
    if (e.pointerId !== id || e.pointerType !== "touch") return;
    const dx = e.clientX - was[0],
      dy = e.clientY - was[1];
    if (far) look(dx, dy, LOOK);
    else if (Math.hypot(dx, dy) < (e.timeStamp - t0 > 300 ? 12 : 26)) return;
    far = true;
    was = [e.clientX, e.clientY];
  };
  const release = () => {
    if (id === null) return;
    id = null;
    el.classList.remove("down");
    if (up) up();
  };
  pointerResets.push(release);
  el.onpointerup =
    el.onpointercancel =
    el.onlostpointercapture =
      e => {
        if (e.pointerId === id) release();
      };
  el.onclick = e => {
    if (e.detail === 0) {
      down();
      if (up) up();
    }
  };
  el.oncontextmenu = e => e.preventDefault(); // Enter on the keyboard
}
PAD.build = () => {
  const pad = document.querySelector(".pad"),
    touch = THUMBS;
  if (location.hash === "#fly") SKILL.fly = true;
  press2($("jump"), jump, letGo);
  press2($("do"), doIt);
  press2($("ride"), rideIt);
  for (const b of PAD.all) {
    const el = (b.el = document.createElement("button"));
    el.className = "key" + (b.quiet ? " quiet" : "");
    el.id = "pad-" + b.id;
    el.innerHTML =
      icon(b.icon || ICON.more) + "<b></b>" + (b.key ? `<kbd aria-hidden="true">${b.key.replace(/Key|Left/, "")}</kbd>` : "");
    el.hidden = true;
    b.word = el.querySelector("b");
    press2(
      el,
      () => {
        if (!ready || halted()) return;
        b.on = true;
        if (b.tap) b.tap();
        else if (b.down) b.down();
      },
      () => {
        if (b.on) {
          b.on = false;
          if (b.up) b.up();
        }
      },
    );
    pad.append(el);
  }
  $("pad-dash").insertAdjacentHTML(
    "beforeend",
    '<svg class="fuel" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><circle id="fuel" cx="32" cy="32" r="29" pathLength="100"/></svg>',
  );
  const word = $("jump").querySelector("b");
  let turn = 0;
  const show = () => {
    if (turn++ % 3) return;
    const blocked = open();
    if (blocked && !show.blocked) resetPointers();
    show.blocked = blocked;
    for (const b of PAD.all) {
      const on = SKILLED(b) && (!b.when || !!b.when()) && (!touch || !b.see || !!b.see()) && !b.act,
        w = typeof b.text === "function" ? b.text() : b.text,
        t = b.word;
      if (t.textContent !== w) {
        t.textContent = w;
        if (b.id === "dash" && touch)
          b.el.querySelector("path").setAttribute("d", w === "Run" || w === "Fast" ? ICON.run : ICON.dash);
      }
      if (b.el.hidden === on) b.el.hidden = !on;
    }
    $("do").hidden = !!DRIVE.now || (touch && (!$("pad-low").hidden || (!spotNow && (!action || action === WAVE))));
    $("ride").classList.toggle("wait", !!DRIVE.now || !!MV.rail || MV.mode === "fly");
    const J = DRIVE.now?.jumpWord ? DRIVE.now.jumpWord() : MV.mode === "fly" ? "Up" : "Jump";
    if (word.textContent !== J) word.textContent = J;
    const how = DRIVE.now && !DRIVE.now.passenger ? "drive" : MV.mode === "fly" ? "fly" : MV.run ? "run" : "walk";
    if (how !== show.how) {
      show.how = how;
      nub.innerHTML = icon(ICON[how]);
    }
    const fast = !!MV.run && !DRIVE.now;
    if (fast !== show.fast) {
      show.fast = fast;
      $("stick").classList.toggle("run", fast);
      $("pad-dash").classList.toggle("lit", fast);
      $("pad-dash").setAttribute("aria-pressed", fast);
    }
    const up = MV.mode === "fly";
    if (up !== show.up) {
      show.up = up;
      $("pad-fly").classList.toggle("lit", up);
    }
    const f = Math.round((ENERGY.now / ENERGY.max) * 50) * 2;
    if (f !== show.f) {
      show.f = f;
      $("fuel").style.strokeDashoffset = 100 - f;
      $("pad-dash").classList.toggle("empty", ENERGY.now < DASHCOST);
    }
  };
  const nub = $("stick").firstElementChild;
  ON.step.push(show);
  railsUp();
};
const SKILLED = b => b.skill === undefined || SKILL[b.skill];
{
  // the stick appears wherever the left thumb lands; a short touch that goes nowhere and then a second one means run
  const zone = $("zone"),
    el = $("stick"),
    nub = el.firstElementChild,
    DEAD = 0.14;
  let id = null,
    x0 = 0,
    y0 = 0,
    t0 = 0,
    tap = -1e9,
    far = 0,
    radius,
    homeX,
    homeY;
  // Keep the drawing on the stick side. Measure the gesture from the real
  // contact point so a stationary thumb near an edge never starts a walk.
  const at = () => {
    const inset = radius + 18; // leave room for the moving nub and the Run ring
    const x = clamp(x0, OPT.left ? VW / 2 + inset : radius, OPT.left ? VW - radius : VW / 2 - inset);
    const y = clamp(y0, radius, VH - radius);
    el.style.transform = `translate(${x - homeX}px, ${y - homeY}px)`;
  };
  const set = e => {
    const R = Math.min(50, radius * 0.8),
      x = (e.clientX - x0) / R,
      y = (e.clientY - y0) / R,
      m = Math.hypot(x, y);
    if (m > 1.5) {
      x0 += (x - (x / m) * 1.5) * R;
      y0 += (y - (y / m) * 1.5) * R;
      at();
    }
    far = Math.max(far, m);
    const k = Math.max(1, m),
      v = clamp((m - DEAD) / (0.92 - DEAD), 0, 1) / (m || 1);
    stick.x = x * v;
    stick.y = y * v;
    nub.style.transform = `translate(${(x / k) * radius * 0.6}px, ${(y / k) * radius * 0.6}px)`;
  };
  zone.onpointerdown = e => {
    if (id !== null || !ready || open()) return;
    id = e.pointerId;
    t0 = performance.now();
    far = 0;
    if (t0 - tap < 320) runOn();
    tap = -1e9;
    zone.setPointerCapture(id);
    const r = el.getBoundingClientRect();
    radius = r.width / 2;
    homeX = r.left + radius;
    homeY = r.top + radius;
    x0 = e.clientX;
    y0 = e.clientY;
    at();
    el.classList.add("on");
    set(e);
  };
  const drop = completed => {
    const now = performance.now();
    tap = completed && now - t0 < 240 && far < 0.35 ? now : -1e9;
    if (id === null) return;
    id = null;
    stick.x = stick.y = 0;
    nub.style.transform = el.style.transform = "";
    el.classList.remove("on");
  };
  zone.onpointermove = e => {
    if (e.pointerId === id) set(e);
  };
  zone.onpointerup =
    zone.onpointercancel =
    zone.onlostpointercapture =
      e => {
        if (e.pointerId === id) drop(e.type === "pointerup");
      };
  pointerResets.push(drop);
}
// the page itself never zooms, whatever two quick taps or two fingers do; the lens over the text on iPhones stays away too
for (const n of ["gesturestart", "gesturechange", "dblclick"])
  document.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const el of [canvas, $("zone"), document.querySelector(".pad")])
  el.addEventListener(
    "touchstart",
    e => {
      if (e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
{
  let last = -1e9;
  document.addEventListener(
    "touchend",
    e => {
      if (e.timeStamp - last < 350 && e.cancelable && !e.target.closest("button, a, dialog")) e.preventDefault();
      last = e.timeStamp;
    },
    { passive: false },
  );
}
const view = {
    swing: 0,
    up: 0,
    pick: 0,
    turn: 0,
    thumb: 0,
    with: 0,
    az: 0,
    el: 0.3,
    d: 5.4,
    now: 5.4,
    x: 0,
    y: 0,
    z: 0,
    touched: 0,
  },
  fingers = new Map(),
  zoom = k => {
    view.d = clamp(view.d * k, 2.2, 11);
  };
const facing = () => view.az + view.swing; // where the camera really is, after sliding round a wall
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  canvas.classList.add("turning");
};
canvas.onpointermove = e => {
  const was = fingers.get(e.pointerId);
  if (!was) return;
  const now = [e.clientX, e.clientY];
  view.touched = performance.now();
  if (fingers.size === 1) {
    look(now[0] - was[0], now[1] - was[1], e.pointerType === "touch" ? LOOK : 0.006);
  } else if (!INP.go && !MV.held && !DRIVE.now) {
    const o = [...fingers].find(([k]) => k !== e.pointerId)[1],
      len = p => Math.hypot(p[0] - o[0], p[1] - o[1]);
    zoom(len(was) / Math.max(1, len(now)));
  }
  fingers.set(e.pointerId, now);
};
pointerResets.push(() => {
  fingers.clear();
  canvas.classList.remove("turning");
});
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    e => {
      fingers.delete(e.pointerId);
      if (!fingers.size) canvas.classList.remove("turning");
    };
canvas.addEventListener(
  "wheel",
  e => {
    e.preventDefault();
    zoom(Math.exp(e.deltaY * 0.0012));
  },
  { passive: false },
);
const LOOK = 0.008,
  look = (dx, dy, k) => {
    k *= OPT.look;
    view.az -= dx * k;
    view.el = clamp(view.el + dy * k * (OPT.invert ? -0.7 : 0.7), RIG.position.x > 8000 ? -0.8 : -0.12, 1.15);
    view.touched = performance.now();
  };
