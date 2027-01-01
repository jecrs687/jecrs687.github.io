// Every frame, and the opening. Always the last script.
"use strict";
// ---------- every frame ----------
let before = 0,
  ticks = 0;
const crowds = []; // crowds: meshes drawn many times
function step(t, dt) {
  ticks++;
  U.uTime.value = calm ? t * 0.3 : t;
  const p = RIG.position;
  for (const f of ON.before) f(dt, t); // what carries Emma moves ahead of him
  if (!busy) {
    move(dt);
    stream(p.x, p.z, LOW ? 3 : 4, (Math.sin(rotY) * speed) / 3, (Math.cos(rotY) * speed) / 3);
  }
  if (ticks % 3 === 0) light(p.x, p.z);
  lampAt(p.x, p.y + 0.8, p.z, lampC);
  LAMP.value.setRGB(lampC[0] + 0.1, lampC[1] + 0.09, lampC[2] + 0.12).multiplyScalar(U.uNight.value * 1.7);
  pose(t, dt);
  camera(dt);
  movePeople(dt, t);
  moveThings(dt, t);
  gameStep(dt, t);
  for (const f of ON.step) f(dt, t);
  words(dt);
  const s = U.uSun.value;
  sunShadows(p, dt);
  fill.position.set(p.x - s.x * 10, p.y + 5, p.z - s.z * 10);
  fill.target = RIG;
  sky.position.copy(cam.position);
  followSea(p);
  const b = bits.material.uniforms;
  b.at.value.copy(p);
  raw3(b.tint.value, env.bits);
  b.px.value = gl.getPixelRatio();
  const fl = floorAt(p.x, p.z, p.y);
  shade.position.set(p.x, fl + 0.045, p.z);
  shade.scale.setScalar(clamp(1 - (p.y - fl) * 0.4, 0.3, 1) * (1 + rideW));
  shade.visible = !swimming;
  for (const f of ON.draw) f(dt, t);
  for (const m of crowds) m.layers.mask = m.count ? 1 : 0;
  stillCasts();
  islandLight.draw();
  allCast();
  takeShot();
}
const idle = [];
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - before * 1000,
    still = $("map").open || $("goals").open;
  // Phones with a 120 Hz screen draw every second time, which saves heat; behind an open screen the world only idles
  if ((LOW && ms < 10.5) || (still && ms < 60)) return;
  before = now / 1000;
  if (document.hidden || gl.lost) return;
  if ($("pause").open) {
    gamepad(ms / 1000);
    music();
    return;
  } // paused: the picture stands still and only the music goes on
  if (pace.probe) {
    idle.push(ms);
    if (!--pace.probe) {
      idlePace(idle.slice(1));
      idle.length = 0;
    }
    return;
  }
  if (!busy && !still) governor(ms);
  step(now / 1000, Math.min(0.05, ms / 1000 || 0.016) * fxTime);
}

// ---------- pause and settings ----------
const settings = () => {
  try {
    localStorage.setItem("emma-options", JSON.stringify(OPT));
  } catch {
    /* private mode: they last until the page closes */
  }
  calm = OPT.still;
  document.body.classList.toggle("lefty", OPT.left);
  SND.levels();
};
function openPause() {
  if (open() || !ready || TALK.on) return;
  held.clear();
  SND.rest(true);
  {
    const q = QUESTS.nextText ? QUESTS.nextText() : "";
    $("pauseGoal").textContent = q ? "Next: " + q : "";
  }
  openPause.fresh();
  $("pause").showModal();
  $("pauseClose").focus({ focusVisible: false });
}
{
  const css = document.createElement("style");
  css.textContent = `
    #pause {
      width: min(760px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 16px 20px 20px; border: 0;
      border-radius: 20px; background: var(--paper); color: inherit; overflow: auto; overscroll-behavior: contain;
    }
    #pause::backdrop { background: rgba(10,30,38,.55); }
    #pause h2 { margin: 0; font: 400 26px/1.1 var(--display); }
    #pauseGoal { flex: 1; margin: 0 16px; font-weight: 700; font-size: 15px; }
    #pause .key { background: #e6f1ea; }
    #pause #pauseClose { background: var(--yuzu); box-shadow: 0 4px 0 var(--yuzu-edge); }
    #opts { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 28px; margin-bottom: 16px; }
    #opts label, #opts .row {
      display: flex; align-items: center; justify-content: space-between; gap: 14px; min-height: 46px; font-weight: 700;
      font-size: 15px;
    }
    #opts input[type=range] { width: 46%; height: 36px; margin: 0; accent-color: var(--ipe); touch-action: none; }
    #opts input[type=checkbox] {
      appearance: none; flex: none; width: 52px; height: 30px; margin: 0; border-radius: 15px; background: #c3cfc9;
      position: relative; transition: background .15s; cursor: pointer;
    }
    #opts input[type=checkbox]::after {
      content: ""; position: absolute; left: 3px; top: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff;
      transition: transform .15s;
    }
    #opts input:checked { background: var(--ipe); }
    #opts input:checked::after { transform: translateX(22px); }
    #opts .wide { grid-column: 1 / -1; }
    #opts output { flex: none; width: 44px; margin-left: -6px; text-align: right; font-variant-numeric: tabular-nums; }
    #opts label:has(output) input { flex: 1; width: 0; }
    #tech { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; margin: 2px 0 0; font-size: 13px; }
    #tech span { padding: 4px 10px; border-radius: 9px; border: 1px dashed #b9c8c0; color: #5b6f68; }
    #tech .on { border: 1px solid transparent; background: #dcefe4; color: inherit; font-weight: 700; }
    #tech .far { background: none; border-color: #b9c8c0; }
    #tech i { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    #pause .links { display: flex; flex-wrap: wrap; gap: 10px 8px; }
    @media (max-height: 460px) {
      #pause { padding: 12px 18px 14px; }
      #opts { margin-bottom: 10px; }
      #opts label, #opts .row { min-height: 42px; }
      #pause .links { gap: 8px 6px; }
      #pause .links .key { padding: 0 10px; font-size: 14px; }
    }
    #homeTip { margin: 14px 0 0; font-size: 14px; }
    #sound[aria-pressed=true] .off, #sound[aria-pressed=false] .on { display: none; }
    .top > #pauseBtn { order: 10; opacity: 1 !important; visibility: visible !important; pointer-events: auto !important; }
    #pauseBtn svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 4.5; stroke-linecap: round; }
    #oops {
      position: fixed; inset: 0; z-index: 8; display: flex; flex-wrap: wrap; align-content: center; justify-content: center;
      gap: 12px; padding: 24px; background: linear-gradient(#4f6fb0, #ffc08a 78%);
    }
    #oops p { flex-basis: 100%; margin: 0 0 6px; text-align: center; font-weight: 700; font-size: 18px; color: #fffdf4; }
    #opts .fold { display: none; }
    #opts select { min-height: 40px; padding: 0 10px; border: 2px solid var(--edge); border-radius: 10px; background: none; color: inherit; font: 700 15px var(--body); }
    @media (max-width: 560px) {
      #opts { grid-template-columns: 1fr; }
      #opts .folded { display: none; }
      #opts .fold {
        display: flex; align-items: center; justify-content: space-between; min-height: 46px; padding: 0; border: 0;
        border-top: 2px solid #e6f1ea; background: none; text-align: left;
      }
      #opts .fold::after {
        content: ""; width: 9px; height: 9px; margin-right: 6px; border: solid var(--ink); border-width: 0 3px 3px 0;
        transform: rotate(45deg); transition: transform .2s;
      }
      #opts .fold[aria-expanded=true]::after { transform: rotate(225deg); }
      #pause .links { display: grid; grid-template-columns: 1fr 1fr; }
      #pause .links #goalsToo { grid-column: 1 / -1; order: -2; }
      #pause .links [href="/app.html"] { grid-column: 1 / -1; order: -1; background: var(--yuzu); }
      #pause .maphead { flex-wrap: wrap; }
      #pauseGoal { order: 3; flex: 1 0 100%; margin: 10px 0 0; }
      #pauseGoal:empty { display: none; }
    }`;
  document.head.append(css);
  const make = (tag, o = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    box = $("opts");
  const slider = (k, name, max = 1) => {
    const i = make("input", { type: "range", min: k === "look" ? 0.4 : 0, max, step: 0.1, value: OPT[k] });
    i.oninput = () => {
      OPT[k] = +i.value;
      settings();
      if (k === "fx") SFX.coin(2);
    };
    box.append(make("label", {}, name, i));
  };
  const toggle = (k, name) => {
    const i = make("input", { type: "checkbox", checked: OPT[k] });
    i.setAttribute("role", "switch");
    i.onchange = () => {
      OPT[k] = i.checked;
      settings();
      if (k === "buzz") BUZZ(20);
    };
    box.append(make("label", {}, name, i));
  };
  // On a phone the longer lists stay folded behind a button
  const group = (name, from) => {
    const b = make("button", { type: "button", className: "fold", textContent: name, ariaExpanded: "false" }),
      own = [...box.children].slice(from);
    b.onclick = () => {
      const on = b.ariaExpanded !== "true";
      b.ariaExpanded = String(on);
      for (const e of own) e.classList.toggle("folded", !on);
    };
    for (const e of own) e.classList.add("folded");
    box.insertBefore(b, own[0]);
  };
  slider("music", "Music");
  slider("fx", "Effects");
  const controlsFrom = box.children.length + 1;
  const weather = make("select", {});
  for (const [k, name] of [["auto", "Changes by itself"], ["fair", "Fair"], ["clouds", "Clouds"], ["grey", "Grey"], ["rain", "Rain"]])
    weather.append(make("option", { value: k, textContent: name, selected: OPT.weather === k }));
  weather.onchange = () => {
    OPT.weather = weather.value;
    settings();
  };
  box.append(make("label", {}, "Weather in Malta", weather));
  slider("look", "Camera speed", 2);
  toggle("invert", "Invert up and down");
  toggle("still", "Less motion");
  toggle("left", "Buttons on the left");
  if (navigator.vibrate && matchMedia("(pointer: coarse)").matches) toggle("buzz", "Vibration");
  group("Controls", controlsFrom);
  const pictureFrom = box.children.length;
  // Picture: automatic, or quality and distance by hand. Under the sliders stands what the quality switches on.
  const auto = make("input", { type: "checkbox" }),
    tech = make("p", { id: "tech" }),
    bars = {};
  let due = 0;
  auto.setAttribute("role", "switch");
  const bar = (k, name, hint) => {
    const i = make("input", { type: "range", min: 0, max: 100, step: 5 }),
      o = make("output");
    i.setAttribute("aria-label", `${name}: ${hint}`);
    bars[k] = [i, o];
    i.oninput = () => {
      if (k === "q") {
        if (OPT.sight < 0) OPT.sight = PICTURE.sight;
        OPT.quality = "own";
      }
      OPT[k] = +i.value;
      plan();
      mark();
      clearTimeout(due);
      due = setTimeout(redraw, 220);
    };
    box.append(make("label", { title: hint }, name, i, o));
  };
  const redraw = () => {
    settings();
    setLevel(OPT.quality === "auto" ? chosenLevel() : level);
    if (!gl.lost && ready) {
      gl.shadowMap.needsUpdate = PICTURE.map > 0;
      islandLight.draw();
    }
    mark();
  };
  const metres = d => (d < 1000 ? `${Math.round(d)} m` : `${+(d / 1000).toFixed(1)} km`);
  // On Malta the simple far city goes on where the detailed streets end; the home island has no such city.
  const seen = () =>
    RIG.position.x > 8000
      ? `Full detail to ${metres(PICTURE.far)}, the city to ${metres(PICTURE.city)}`
      : `You see about ${metres(PICTURE.far)}`;
  const mark = () => {
    for (const k in bars) {
      const [i, o] = bars[k],
        v = PICTURE[k === "q" ? "q" : "sight"];
      i.value = v;
      o.textContent = Math.round(v) + "%";
      i.setAttribute("aria-valuetext", k === "q" ? Math.round(v) + "%" : `${Math.round(v)}%. ${seen()}`);
    }
    auto.checked = OPT.quality === "auto" && OPT.sight < 0;
    tech.replaceChildren(
      ...TECHNIQUES.map(([, k, name]) => {
        const on = !!PICTURE[k];
        return make(
          "span",
          { className: on ? "on" : "", title: on ? "On" : "Off" },
          name,
          make("i", { textContent: on ? ", on. " : ", off. " }),
        );
      }),
      make("span", { className: "on far", textContent: seen() }),
    );
  };
  auto.onchange = () => {
    if (auto.checked) {
      OPT.quality = "auto";
      OPT.sight = -1;
    } else {
      OPT.q = PICTURE.q;
      OPT.sight = PICTURE.sight;
      OPT.quality = "own";
    }
    redraw();
  };
  box.append(make("label", { className: "wide" }, "Automatic picture", auto));
  bar("q", "Quality", "switches graphics techniques on and off");
  bar("sight", "Distance", "how far you can see");
  box.append(tech);
  group("Picture", pictureFrom);
  mark();
  openPause.fresh = mark;
  $("pauseBtn").onclick = openPause;
  $("pauseClose").onclick = () => $("pause").close();
  $("goalsToo").onclick = () => {
    $("pause").close();
    openGoals();
  };
  $("pause").onclick = e => {
    if (e.target === $("pause")) $("pause").close();
  };
  $("pause").addEventListener("close", () => SND.rest(false));
  if (window.VISITS?.choice) {
    const i = make("input", { type: "checkbox", checked: VISITS.on });
    i.setAttribute("role", "switch");
    i.onchange = () => (VISITS.on = i.checked);
    box.append(make("label", { className: "wide" }, "Visits are counted without knowing who you are", i));
  }
  $("homeTip").hidden = !/iPhone/.test(navigator.userAgent) || !!navigator.standalone;
  addEventListener("keydown", e => {
    if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyP" && $("pause").open) return $("pause").close();
    if ((e.code === "KeyP" || (e.code === "Escape" && $("photo").hidden)) && !open()) {
      e.preventDefault();
      openPause();
    }
  });
  // leaving: everything is written down at once, and a challenge waits
  const leave = () => {
    if (!ready) return;
    store.save();
    if (document.hidden && (race.on || quest.on)) openPause();
  };
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });
  settings();
}

// ---------- opening ----------
function rehearse() {
  // draw one of everything where nobody sees it, also what is hidden or far now, so no shader has to be built during play
  const undo = [],
    any = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)),
    extra = [MAT, MAT_HOLE, MAT_SIGN, MAT_HALO, RIDE_MAT].map(m => new THREE.Mesh(any, m));
  extra[0].castShadow = true;
  MAT_HALO.visible = true; // light() hides it by day
  scene.add(...extra);
  for (const o of scene.children)
    if (!rehearse.seen.has(o) && (o.isMesh || o.isPoints || (o === RIG && PROPS))) {
      rehearse.seen.add(o);
      if (o !== RIG && !o.matrixAutoUpdate && o.frustumCulled) continue;
      undo.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    }
  const hide = scene.children.filter(o => o.visible && !undo.some(q => q[0] === o) && !o.isLight);
  for (const o of hide) o.visible = false;
  gl.shadowMap.needsUpdate = true;
  gl.render(scene, cam);
  for (const [o, v, f] of undo) {
    o.visible = v;
    o.frustumCulled = f;
  }
  for (const o of hide) o.visible = true;
  scene.remove(...extra);
  any.dispose();
}
rehearse.seen = new Set();
(async () => {
  if (LOAD.failed) return;
  if (LOAD.beats.length > 7 && idlePace(LOAD.beats)) pace.asked = true; // a phone saving power is known before anything is drawn
  const fonts = document.fonts
    ? Promise.race([
        Promise.all([
          document.fonts.load("40px 'Dela Gothic One'", "Emma " + GLYPHS),
          document.fonts.load("700 20px 'Zen Kaku Gothic New'", "Emma"),
        ]).catch(() => {}),
        new Promise(r => setTimeout(r, 3500)),
      ])
    : null;
  const pack = loadPack(PACKED),
    files = Promise.all([pack, loadEmma(EMMA, pack, true)]);
  files.catch(() => {});
  SND.prepare();
  setLevel(level);
  await frameDone();
  gl.debug.checkShaderErrors = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  gl.compile(scene, cam);
  await Promise.race([files, new Promise(r => setTimeout(r, 300))]);
  rehearse();
  await files;
  await fonts; // the shaders are built while the models are still on their way
  worldLoad(0.58, "Drawing the coastline");
  await frameDone();
  await frameDone();
  buildPlaces();
  castPeople();
  castThings();
  worldLoad(0.66, "Waking Emma up");
  await frameDone();
  dressEmma(EMMA);
  const seen = new Set();
  EMMA.root.traverse(o => {
    if (o.material && !seen.has(o.material)) {
      seen.add(o.material);
      lampLight(o.material);
    }
  });
  PROPS = buildProps(EMMA);
  RIG.add(PROPS.world);
  RIG.traverse(o => {
    if (o.isLight) o.layers.mask = 0;
  }); // one more lamp in the scene would mean building every shader again in the middle of play
  for (const h of HOT) if (h.pose) ACTS.push(h);
  store.load();
  gameSetup();
  for (const f of ON.setup) f();
  PAD.build();
  gl.compile(scene, cam);
  setLevel(level);
  const start = await journeys.initial(startAt());
  put0(start);
  await settle(start.at[0], start.at[1], u => worldLoad(0.68 + 0.3 * u, "Planting trees and painting houses"), true);
  for (const o of scene.children) if (o.isInstancedMesh) crowds.push(o);
  RIG.traverse(o => {
    const live = o.updateMatrixWorld;
    o.updateMatrixWorld = function (force) {
      if (this.visible) live.call(this, force);
    };
  }); // hidden things on Emma need no sums
  rehearse();
  (1234).toLocaleString("en");
  worldLoad(1, "Ready"); // (the first number written this way is slow)
  ready = true;
  label();
  before = performance.now() / 1000;
  requestAnimationFrame(frame);
  await frameDone();
  await frameDone();
  worldReady();
  arrive(start);
  // The rest of Malta comes while people play. What needs it earlier asks for it again.
  if (start.at[0] > 8000) setTimeout(() => malta.gather().catch(() => {}), 1500);
  together.begin().then(() => {
    if (start.at[0] < 700 && RIG.position.x < 700) opening();
    tour.begin();
  });
  act(WAVE);
  setTimeout(() => {
    if (action === WAVE) act(null);
  }, 2800);
})().catch(e => {
  console.error(e);
  worldFail(OFFLINE);
});
