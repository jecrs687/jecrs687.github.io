// Quick reactions: how players talk to each other without typing. A small round button opens them, the keys 1 to 5 as well.
// Whoever stands acts it out; everybody sees the bubble over the head.
"use strict";
const reactions = (() => {
  const SHOWN = 3200, // ms
    FAR = 45, // metres; from further away an invitation comes as a card instead of a bubble
    PAUSE = 900; // ms between two of mine
  const LIST = [
    { name: "Wave", act: WAVE, col: "#ffc93c", d: "M7.6 12.6 5.3 8.7a1.3 1.3 0 0 1 2.2-1.3l2.3 3.700-3-5.300a1.300 1.300 0 0 1 2.300-1.300l3.100 5.400-2-4.900a1.300 1.300 0 0 1 2.400-1l3 7.300 1-2.400a1.500 1.500 0 0 1 2.800.9l-1.400 6.200c-.8 3.400-3.700 5-6.600 4.300-2.200-.5-3.500-2-4.800-4.300zM3 12.500c.2 1.800.9 3.300 2 4.500M20.500 4.200c-.7-1-1.600-1.800-2.800-2.300" },
    { name: "Laugh", act: LAUGH, col: "#ffc93c", d: "M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM6.700 10.600c.5-1.700 2.700-1.700 3.200 0M14.100 10.600c.5-1.700 2.700-1.700 3.200 0M6.800 13.500h10.400c-.3 3-2.500 4.800-5.200 4.800s-4.900-1.800-5.200-4.800z" },
    { name: "Heart", act: HEART, col: "#ff6f8f", d: "M12 20.500C5 15.800 2.500 12.500 2.500 8.900c0-2.900 2.200-4.900 4.700-4.900 2 0 3.700 1.100 4.800 3 1.100-1.900 2.800-3 4.800-3 2.500 0 4.700 2 4.700 4.900 0 3.600-2.500 6.900-9.500 11.600z" },
    { name: "Follow me", act: COME, col: "#7fd4e8", d: "M4 12.500h11M11 6.500l6 6-6 6M20.500 5v15" },
    { name: "Let’s race", act: CHEER, col: "#9fe0a8", d: "M5 21.500V3M5 4c4.500-2 8 2 14 0v9c-6 2-9.500-2-14 0M9.500 3.700v8.600M14.500 4.700v8.800M5 8.500c4.500-2 8 2 14 0" },
  ];
  const picture = r => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${r.d}"/></svg>`;
  const make = together.make,
    row = make("div", { id: "reactRow", hidden: true }),
    button = make("button", { type: "button", id: "reactBtn", className: "key", hidden: true, innerHTML: picture(LIST[1]) });
  button.setAttribute("aria-label", "React");
  button.setAttribute("aria-expanded", "false");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Reactions");
  LIST.forEach((r, i) => {
    const b = make("button", { type: "button", className: "key", innerHTML: `${picture(r)}<span>${r.name}</span><kbd aria-hidden="true">${i + 1}</kbd>`, onclick: () => send(i) });
    b.style.setProperty("--c", r.col);
    row.append(b);
  });
  $("miniMap").after(button, row);

  const bubbles = new Map(); // number of the player, or "me": what floats over whom
  function bubble(key, at, up, r) {
    bubbles.get(key)?.el.remove();
    const el = make("div", { className: "reaction", innerHTML: `<i>${picture(r)}</i>` });
    el.style.setProperty("--c", r.col);
    document.body.append(el);
    bubbles.set(key, { el, at, up, end: performance.now() + SHOWN });
  }
  let last = 0,
    acted = null,
    ends = 0;
  function send(i) {
    const now = performance.now();
    spread(false);
    if (!ready || open() || !together.games || now - last < PAUSE) return;
    last = now;
    together.say({ say: i + 1 });
    window.VISITS?.did("reaction");
    bubble("me", RIG.position, () => (riding ? 2.1 : 1.6), LIST[i]);
    SFX.pop();
    if (DRIVE.now || riding || flying || swimming || speed > 1 || quest.on || (action && action !== acted)) return;
    acted = LIST[i].act;
    ends = now + 2400;
    act(acted);
  }
  function hear(o, what) {
    const r = LIST[what - 1];
    if (!r) return;
    const away = Math.hypot(o.at.x - RIG.position.x, o.at.z - RIG.position.z);
    if (what > 3 && (o.fresh || away > FAR) && !rounds.playing(o.id)) return rounds.call(o, r.name);
    bubble(o.id, o.at, () => 1.95 + o.rideW * 0.5, r);
    if (away < 25) SFX.pop();
  }
  function spread(on = row.hidden) {
    row.hidden = !on;
    button.setAttribute("aria-expanded", String(on));
  }
  button.onclick = () => spread();
  addEventListener("pointerdown", e => {
    if (!row.hidden && !e.target.closest("#reactRow, #reactBtn")) spread(false);
  });
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !ready || open() || button.hidden) return;
    if (/^Digit[1-5]$/.test(e.code)) send(+e.code[5] - 1);
    else if (e.code === "Escape" && !row.hidden) spread(false);
  });
  const spot = V3(0, 0, 0);
  ON.step.push(() => {
    const now = performance.now();
    if (acted && (now > ends || action !== acted)) {
      if (action === acted) act(null);
      acted = null;
    }
    for (const [key, b] of bubbles) {
      const gone = now > b.end || (key !== "me" && !together.others.has(key));
      if (gone) {
        b.el.remove();
        bubbles.delete(key);
        continue;
      }
      spot.set(b.at.x, b.at.y + b.up(), b.at.z).project(cam);
      const on = spot.z < 1 && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.1 && !busy && !rounds.secret(key);
      b.el.classList.toggle("on", on);
      if (on) b.el.style.transform = `translate(${(((spot.x + 1) / 2) * VW).toFixed(1)}px, ${(((1 - spot.y) / 2) * VH).toFixed(1)}px) translate(-50%, -100%)`;
    }
  });
  return {
    hear,
    // Only when there is somebody to react to
    ready() {
      button.hidden = !together.games || !together.others.size;
      if (button.hidden) spread(false);
    },
  };
})();
