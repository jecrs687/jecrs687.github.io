// What the game tells the count of visits (public/visits.js): roughly where people are, what they do, and how smooth it runs.
"use strict";
{
  const V = window.VISITS;
  let was = "",
    round = 0,
    drawn = 0;
  const speeds = []; // pictures in each second
  // One word for what Emma is doing; it counts when it begins
  const doing = () => DRIVE.now?.kind || (riding ? "capybara" : dance.on ? "dance" : flying && MV.mode === "fly" ? "fly" : swimming ? "swim" : "");
  if (V) {
    ON.draw.push(() => drawn++);
    ON.step.push(() => {
      const is = doing(),
        r = rounds.mine;
      if (is !== was && (was = is) && !r) V.did(is);
      if (r && r.id !== round) {
        round = r.id;
        V.did("together-" + r.def.name.toLowerCase());
      }
    });
    ON.put.push(() => ready && V.did("travel"));
    ON.setup.push(() => {
      const wait = setInterval(() => {
        if (!ready) return;
        clearInterval(wait);
        V.ready({
          where: () => journeys.stop(RIG.position.x, RIG.position.z),
          watch(visit) {
            if (!open() && drawn) speeds.push(drawn);
            drawn = 0;
            if (speeds.length > 60) speeds.shift();
            if (speeds.length > 4) visit.fps = [...speeds].sort((a, b) => a - b)[speeds.length >> 1];
            visit.as = together.as;
            visit.together = Math.max(visit.together, together.others.size);
          },
        });
      }, 200);
    });
  }
}
