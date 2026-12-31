// A map pin is a temporary detour. Keep the saved mission intact and resume it
// when the player reaches the friend or collects the selected item.
"use strict";
const islandGuide = (() => {
  const places = [
    ...SPOTS, ["Pond", -131, 13], ["Football pitch", -112, -8], ["Village square", -113, 23],
    ["Festa stage", -116, 12], ["Trampoline", -113, 9.6], ["Waterfall", -141, -26],
    ["Chapel", -97, 6], ["City plaza", -6, 5], ["Café", 2, -9], ["City fountain", -13, 4],
    ["City towers", 23, -23], ["Bus stop", 5, -23], ["Crane", 30, 26], ["Sky steps", 55, -5],
    ["Tokyo crossing", 118, 4], ["Tokyo shops", 93, 5], ["Dance stage", 121, -6],
    ["North islet", 20, -93], ["South islet", -20, 93], ["Fishing pier", -114, 75],
  ];
  function area(x, z) {
    let nearest = "", best = 19;
    for (const [label, a, b] of places) {
      const d = Math.hypot(x - a, z - b);
      if (d < best) { best = d; nearest = label; }
    }
    if (nearest) return nearest;
    const region = PLACES.find(p => rectDist(x, z, p) < 5);
    if (region) return region.name;
    return z < -40 ? "North coast" : z > 40 ? "South coast" : x < 0 ? "Western trail" : "Eastern trail";
  }
  const categories = { goals: "Missions", friends: "Friends", fruit: "Yuzu", pups: "Pups", photos: "Photos", coins: "Coins" };
  let active = null, filter = "goals", selection = null;
  const panel = $("map"), tabs = $("mapFilters"), info = $("mapInfo"), travelBar = $("mapTravel");
  const distance = q => Math.hypot(q.x - RIG.position.x, q.z - RIG.position.z);
  const describe = q => {
    const p = RIG.position;
    const bearing = Math.round(Math.atan2(q.x - p.x, p.z - q.z) * 4 / Math.PI);
    const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const metres = Math.round(distance(q));
    return area(q.x, q.z) + (metres ? " · " + metres + " m " + compass[(8 + bearing) % 8] : " · Here");
  };
  const point = (name, x, z, done, y) => ({ name, x, z, done, y, filter });
  function friendPoint(f) {
    return { name: f === FRIENDS.nico ? "Nico’s shop" : f.name, x: f.hot.x, z: f.hot.z,
      filter: "friends", friend: f, done: () => TALK.on && talk.who?.name === f.name };
  }
  function points() {
    switch (filter) {
      case "goals": return QUESTS.pins();
      case "friends": return Object.values(FRIENDS).filter(f => f.w).map(friendPoint);
      case "fruit": return FRUIT.map(([x, z, h], i) => point("Yuzu " + (i + 1), x, z,
        () => SAVE.fruit.includes(i), Math.max(floorAt(x, z, 9), -.45) + (h || .5)));
      case "pups": {
        const list = LOST.map(([x, z], i) => point("Lost pup " + (i + 1), x, z, () => !!SAVE.pups[i]));
        if (SAVE.pups.includes(1)) list.push(point("Bring pups to the pond", -131, 13, () => !SAVE.pups.includes(1)));
        return list;
      }
      case "photos": return Object.entries(PHOTOS).map(([id, [x, z]]) =>
        point("Selfie at " + SELFIES[id], x, z, () => SAVE.photos.includes(id)));
      case "coins": return QUESTS.coinSpots().map(c =>
        point(c.Y > groundH(c.X, c.Z) + 2 ? "High coin" : "Coin", c.X, c.Z, () => SAVE.coins.includes(c.id), c.Y));
    }
  }

  function clear() { active = null; trip.t = 0; }
  function follow(q) {
    clear();
    hush();
    if (q.id) {
      SAVE.track = q.id === "festa" ? null : q.id;
      store.save();
    } else {
      active = {
        id: "waypoint", need: 1, point: q, name: q.name, how: () => q.name,
        at: () => q.friend ? q.friend.w.still : [q.x, q.z],
      };
    }
    hud();
    if (panel.open) panel.close();
  }
  function update() {
    if (active?.point.friend) {
      const q = active.point;
      q.x = q.friend.hot.x; q.z = q.friend.hot.z;
      const p = RIG.position;
      if (Math.abs(q.friend.w.y - p.y) < 1.6 && Math.hypot(q.x - p.x, q.z - p.z) < 1.25) { clear(); hud(); }
    }
    if (active && (quest.on || fete.on || active.point.done())) { clear(); hud(); }
  }
  const action = (name, fn) => {
    const b = tag("button", "key", name);
    b.onclick = fn;
    return b;
  };
  function route(to) {
    const ctx = $("mapPic").getContext("2d"), pic = chart.pic;
    ctx.drawImage(pic, 0, 0);
    if (!to) return;
    const way = wayTo(RIG.position.x, RIG.position.z, to.x, to.z);
    ctx.save();
    ctx.beginPath();
    for (const [x, z] of way) ctx.lineTo((x - BOUND.x0) / BOUND.w * pic.width, (z - BOUND.z0) / BOUND.d * pic.height);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#14353f";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.setLineDash([9, 6]);
    ctx.strokeStyle = "#ffd555";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  function choose(q) {
    selection = q;
    route(q);
    putPin($("aim"), q.x, q.z).hidden = false;
    const title = tag("h3", "", q.name), note = tag("p", "", describe(q));
    const goal = GOALS.find(g => g.id === q.id);
    if (goal) {
      const f = FRIENDS[LIGHTS[q.id].who];
      const asking = QUESTS.aim(goal) === f.w?.still;
      note.textContent += " · " + (asking ? "Talk to " + f.name : goal.how());
    } else if (q.friend) {
      if (q.friend.tip) note.textContent += " · " + GOALS.find(g => g.id === q.friend.tip).name;
      if (SAVE.met.includes(q.friend.id)) note.textContent += " · Met";
    } else if (q.y > groundH(q.x, q.z) + 2) {
      note.textContent += " · " + Math.round(q.y - groundH(q.x, q.z)) + " m above ground";
    }
    const go = action("Show the way", () => follow(q));
    go.classList.add("routeGo");
    info.replaceChildren(title, note, go, action("Back", () => render(filter)));
    info.scrollTop = 0;
    go.focus({ preventScroll: true });
  }
  function listGroup(group) {
    if (group.length === 1) return choose(group[0]);
    info.replaceChildren(tag("h3", "", group.length + " nearby"));
    for (const q of group) {
      const b = action(q.name, () => choose(q));
      b.append(tag("small", "", describe(q)));
      info.append(b);
    }
    info.scrollTop = 0;
    info.querySelector("button").focus({ preventScroll: true });
  }
  function render(next) {
    filter = next;
    selection = null;
    $("aim").hidden = true;
    chart.el.dataset.layer = filter;
    for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.dataset.layer === filter));
    for (const b of chart.stars) b.remove();
    chart.stars = [];
    const list = points().filter(q => !q.done || !q.done()).sort((a, b) => distance(a) - distance(b));
    const rect = chart.el.getBoundingClientRect(), groups = [];
    const current = active?.point;
    const match = q => current ? current.filter === filter && current.x === q.x && current.z === q.z : q.now;
    const target = list.find(match);
    if (target) list.unshift(...list.splice(list.indexOf(target), 1));
    route(target);
    for (const q of list) {
      const [l, t] = onMap(q.x, q.z), x = l / 100 * rect.width, y = t / 100 * rect.height;
      const near = groups.find(a => Math.abs(a.x - x) < 44 && Math.abs(a.y - y) < 44);
      if (near) near.items.push(q);
      else groups.push({ x, y, items: [q] });
    }
    for (const { items } of groups) {
      const q = items[0], b = putPin(tag("button", "mapstar" + (q === target ? " now" : "")), q.x, q.z);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 1.6l3.2 6.9 7.5.9-5.6 5.1 1.5 7.4L12 18.2l-6.6 3.7 1.5-7.4L1.3 9.4l7.5-.9z"/></svg>';
      if (items.length > 1) b.append(tag("b", "", String(items.length)));
      b.setAttribute("aria-label", q.name + ", " + describe(q) + (items.length > 1 ? " and " + (items.length - 1) + " more" : ""));
      b.onclick = () => {
        for (const star of chart.stars) star.classList.toggle("on", star === b);
        listGroup(items);
      };
      chart.stars.push(b);
      chart.el.append(b);
    }
    info.replaceChildren();
    if (active) {
      const stop = action("Stop guiding to " + active.name, () => { clear(); hud(); render("goals"); });
      stop.classList.add("stopRoute");
      info.append(stop);
    }
    const nearest = list[0];
    if (nearest) {
      const b = action((target ? "Tracking · " : "Nearest · ") + nearest.name, () => choose(nearest));
      b.append(tag("small", "", describe(nearest)));
      info.append(b, tag("p", "", list.length + " marked. Tap a star for directions."));
    } else info.append(tag("p", "", filter === "goals" ? "No open missions. Check Goals for unlocks." : "All collected!"));
    info.scrollTop = 0;
  }
  for (const [id, name] of Object.entries(categories)) {
    const b = action(name, () => render(id));
    b.dataset.layer = id;
    tabs.append(b);
  }
  function show(resizing = false, layer) {
    const p = RIG.position, a = facing(), selected = selection;
    drawMap();
    const turned = chart.tall ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(Math.sin(a), -Math.cos(a));
    putPin($("me"), p.x, p.z).style.setProperty("--turn", turned + "rad");
    travelBar.replaceChildren();
    for (const place of PLACES) {
      const b = action(place.name, () => travel(place));
      b.disabled = !seenPlace(place.id);
      b.title = b.disabled ? "Visit on foot to unlock travel" : "Travel to " + place.name;
      travelBar.append(b);
    }
    $("mapTrips").querySelector("p").hidden = PLACES.every(place => seenPlace(place.id));
    render(resizing ? filter : layer || active?.point.filter || "goals");
    if (resizing && selected) choose(selected);
    if (!resizing) panel.scrollTop = 0;
  }
  return { area, show, clear, update, visit: f => follow(friendPoint(f)), get active() { return active; } };
})();
