// Races for several players: karts through Valletta, jet skis in Spinola Bay and paper planes from Mercury Tower. Everybody
// drives their own vehicle and tells the server which gate they have passed and when. Nobody can push anybody.
"use strict";
(() => {
  const { RACE, nth, text, of } = rounds;
  const LOAN = {}; // one vehicle of each kind, lent to the player for the race
  function lend(kind, x, y, z, a) {
    const v = LOAN[kind] || (LOAN[kind] = rideMake(kind, x, z, a, "#ffc93c"));
    v.hot.when = () => false;
    Object.assign(v, { paint: together.who(together.id)?.figure.shirt || v.paint, x, y, z, ry: a, home: [x, z, a], away: false, dunk: 0 });
    if (DRIVE.now) DRIVE.leave();
    rideOn(v);
    v.safe = [x, z, a];
    v.safeY = y;
    v.air = 0;
    return v;
  }
  // Where a place on the course is: the gates of a plane have a height of their own, the others stand on the road or the water
  const heightAt = (def, g) => (g.length > 2 ? g[2] : def.kind === "jet" ? SEA_Y : floorAt(g[0], g[1], RIG.position.y + 2));
  function course(o) {
    const { gates, kind, reach, start } = o,
      ahead = i => {
        const a = gates[i - 1] || start,
          b = gates[i + 1] || gates[i];
        return Math.atan2(b[0] - a[0], b[1] - a[1]);
      };
    let next = 0, // the gate I have to pass now
      done = false,
      flash = 0;
    // Back on the road at the last gate, looking at the next one
    function again() {
      const a = next ? gates[next - 1] : grid(0),
        g = gates[Math.min(next, gates.length - 1)],
        turn = Math.atan2(g[0] - a[0], g[1] - a[1]);
      lend(kind, a[0], next ? heightAt(o, a) + 0.1 : start[2], a[1], turn);
      flying = kind === "plane";
      view.az = turn + Math.PI;
      camera(0, true);
    }
    // Some beside each other in a few rows. When they are full, two start from the same spot: nobody can push anybody
    function grid(slot) {
      const a = Math.atan2(gates[0][0] - start[0], gates[0][1] - start[1]),
        side = ((slot % o.wide) - (o.wide - 1) / 2) * o.gap,
        back = (Math.floor(slot / o.wide) % o.rows) * o.gap * 1.3;
      return [start[0] + Math.cos(a) * side - Math.sin(a) * back, start[1] - Math.sin(a) * side - Math.cos(a) * back, a];
    }
    const togo = (p, i) => {
      const g = gates[Math.min(i, gates.length - 1)];
      return Math.hypot(p.x - g[0], p.z - g[1]);
    };
    function place(r) {
      const mine = of(r, together.id);
      if (mine?.done) return 1 + r.people.filter(p => p.done && p.time < mine.time).length;
      const far = togo(RIG.position, next);
      return (
        1 +
        r.people.filter(p => {
          if (p.id === together.id) return false;
          const u = together.others.get(p.id);
          return p.done || p.mark > next || (p.mark === next && u && !u.fresh && togo(u.at, next) < far);
        }).length
      );
    }
    const hoop = (show, i, col, size) => {
      const g = gates[i];
      if (g) show("hoop", g[0], heightAt(o, g) + (g.length > 2 ? 0 : o.up), g[1], ahead(i), size, col);
    };
    ON.show.push((show, t) => {
      const r = rounds.mine;
      if (r?.def !== def || done) return;
      hoop(show, next, "#ffb52e", o.size + (calm ? 0 : Math.sin(t * 7) * 0.05));
      hoop(show, next + 1, "#9fe0ff", o.size * 0.92);
      const g = gates[next];
      if (kind !== "plane") show("beam", g[0], heightAt(o, g), g[1], 0, 1.5, "#ffc93c", 26);
    });
    const def = rounds.add({
      ...o,
      game: RACE,
      doing: "In a race",
      grid,
      begin(r, slot) {
        next = 0;
        done = false;
        r.home = grid(slot);
        const [x, z, a] = r.home;
        r.y = start[2] ?? (kind === "jet" ? SEA_Y : RIG.position.y);
        lend(kind, x, r.y, z, a);
        view.az = a + Math.PI;
        view.el = 0.24;
        camera(0, true);
      },
      wait(r) {
        const v = DRIVE.now,
          [x, z, a] = r.home;
        if (!v) return lend(kind, x, r.y, z, a);
        v.vx = v.vz = v.sp = 0;
        if (kind === "plane") {
          vy = 0;
          v.air = 0; // it is thrown at the start
          RIG.position.set(x, r.y + 0.35, z);
        }
      },
      step(r, s, dt) {
        const p = RIG.position,
          g = gates[next],
          mine = of(r, together.id);
        if (!DRIVE.now) again(); // landed, sunk or fallen
        race.t = s;
        if (!done) {
          const y = heightAt(o, g),
            far = Math.hypot(p.x - g[0], p.z - g[1], kind === "plane" ? p.y - y : 0);
          if (far < reach) {
            next++;
            done = next === gates.length;
            together.say({ mark: next, time: Math.round(s * 1000), done });
            FX.ring(g[0], p.y + 1, g[1], "#ffc93c");
            SFX.beep(560 + next * 30);
            if (done) {
              r.time = s;
              tell(`You are ${nth(place(r))}`);
              SFX.cheer();
              for (const e of [-2, 2]) FX.firework(p.x + e, p.y + 6, p.z + e, e < 0 ? "#ffc93c" : "#7fd4e8");
            }
          }
        }
        if ((flash -= dt) > 0) return;
        flash = 0.1;
        const n = r.people.length;
        const shown = done ? r.time : s;
        text("stripTime", shown.toFixed(shown < 100 ? 1 : 0) + " s");
        text("stripN", n > 1 ? `${nth(place(r))} of ${n}` : `${next} of ${gates.length}`);
        text("stripAim", done ? (n > 1 ? "The others are still racing" : "") : n > 1 ? `Gate ${next + 1} of ${gates.length}` : "Gates");
        const way = $("stripWay");
        way.style.visibility = done ? "hidden" : "";
        const q = gates[Math.min(next, gates.length - 1)],
          c = Math.cos(facing()),
          k = Math.sin(facing()),
          dx = q[0] - p.x,
          dz = q[1] - p.z;
        way.style.transform = `rotate(${Math.atan2(dx * c - dz * k, -dx * k - dz * c)}rad)`;
      },
      end(r) {
        if (r.away || !DRIVE.now) return; // already somewhere else
        DRIVE.leave();
        if (landDist(RIG.position.x, RIG.position.z) < 2) ashore();
        else if (kind === "plane") flying = true; // a soft way down
      },
      results(r) {
        const order = [...r.people].sort((a, b) => b.done - a.done || (a.done ? a.time - b.time : b.mark - a.mark || a.time - b.time));
        return order.map(p => [p.id, together.who(p.id)?.name || "Gone", p.done ? (p.time / 1000).toFixed(1) + " s" : `Gate ${p.mark} of ${gates.length}`]);
      },
      title(r) {
        const mine = of(r, together.id),
          at = r.people.filter(p => p.done && p.time < (mine?.time ?? 0)).length + 1;
        if (!mine?.done) return { text: "The race is over" };
        return r.people.length > 1 ? { text: at === 1 ? "You won the race!" : `You are ${nth(at)}`, good: at === 1 } : { text: `${(mine.time / 1000).toFixed(1)} seconds`, good: true };
      },
    });
    def.again = () => !done && race.t > 2 && again();
  }
  // Whoever ends up in the sea goes to the nearest quay
  function ashore() {
    const p = RIG.position;
    for (let r = 4; r < 160; r += 4)
      for (let i = 0; i < 24; i++) {
        const x = p.x + Math.sin((i / 24) * TAU) * r,
          z = p.z + Math.cos((i / 24) * TAU) * r;
        if (landDist(x, z) < 2) continue;
        const y = floorAt(x, z, groundH(x, z) + 3);
        if (y < 0.4 || y > 4 || blocked(x, y + 0.8, z)) continue;
        p.set(x, y, z);
        swimming = flying = false;
        speed = vy = 0;
        return;
      }
  }

  course({
    kind: "kart",
    name: "Kart race",
    place: "Valletta",
    stop: "citygate",
    text: "From City Gate down Republic Street, round St George’s Square and back along Merchants Street.",
    how: "Steer through the yellow rings",
    icon: "M5 21V3h2v1c4-2 7 2 12 0v9c-5 2-8-2-12 0v8z",
    start: [42424, 22599],
    wide: 3,
    rows: 7,
    gap: 1.9,
    reach: 5.5,
    size: 2.3,
    up: 1.6,
    gates: [[42465, 22568], [42512, 22533], [42560, 22499], [42612, 22461], [42660, 22426], [42704, 22392], [42729, 22420], [42753, 22451], [42772, 22478], [42748, 22496], [42720, 22517], [42684, 22545], [42625, 22588], [42580, 22622], [42553, 22636], [42545, 22614], [42529, 22597], [42511, 22570], [42496, 22549], [42462, 22573], [42430, 22596]],
  });
  course({
    kind: "jet",
    name: "Jet ski race",
    place: "Spinola Bay",
    stop: "spinola",
    text: "Out of the bay, round the pier and back to the fishing boats.",
    how: "Steer through the yellow rings",
    icon: "M2 17c3 0 3 2 6 2s3-2 6-2 3 2 6 2h2v2c-4 0-4-2-7-2s-3 2-6 2-4-2-7-2zM4 14l3-6h5l2 3h6l-3 4.500H4z",
    start: [40772, 20062],
    wide: 4,
    rows: 5,
    gap: 2.6,
    reach: 6.5,
    size: 2.9,
    up: 1.4,
    gates: [[40815, 20076], [40862, 20102], [40905, 20140], [40950, 20172], [40998, 20160], [41030, 20120], [41000, 20098], [40968, 20122], [40935, 20150], [40890, 20118], [40845, 20075], [40800, 20048], [40760, 20066]],
  });
  course({
    kind: "plane",
    name: "Paper planes",
    place: "Mercury Tower",
    stop: "mercury",
    text: "From the roof of the tower over the houses of Paceville down to Spinola Bay.",
    how: "Pull back to climb, push to dive",
    icon: "M22 3 2 11l6 3 1.500 6 3-4 5 4z",
    start: [40594, 19664, 152],
    wide: 8,
    rows: 1, // all along the edge of the roof
    gap: 2.4,
    reach: 8,
    size: 4.6,
    up: 0,
    gates: [[40650, 19735, 134], [40720, 19760, 119], [40780, 19735, 104], [40830, 19790, 88], [40820, 19870, 68], [40755, 19900, 52], [40730, 19970, 34], [40775, 20030, 18], [40810, 20070, 7]],
  });
})();
