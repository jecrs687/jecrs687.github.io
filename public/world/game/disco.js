// Dancing together on the Piazza of Paceville. Everybody hears the same song and gets the same arrows; the floor shines brighter
// the better the whole group is. The arrows themselves are the dance of the island (game/story.js).
"use strict";
(() => {
  const { DANCE, of } = rounds,
    X = 40628,
    Z = 19584,
    N = 9, // tiles along each side
    TILE = 1.25,
    BEATS = 128,
    SEEN = 160, // metres
    COLOURS = ["#ff4f9a", "#4fe3ff", "#ffd23f", "#5dff9f", "#a27bff"].map(c => new THREE.Color(...lin(c)));
  let floor = null,
    lights = null,
    level = 0, // how well everybody dances, 0 to 1
    told = 0,
    best = 0;
  function build() {
    const y = floorAt(X, Z, groundH(X, Z) + 2) + 0.05;
    floor = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.94, 0.08, TILE * 0.94), new THREE.MeshBasicMaterial({ toneMapped: false }), N * N);
    const m = new THREE.Matrix4();
    for (let i = 0; i < N * N; i++) {
      const x = X + ((i % N) - (N - 1) / 2) * TILE,
        z = Z + (Math.floor(i / N) - (N - 1) / 2) * TILE;
      floor.setMatrixAt(i, m.setPosition(x, Math.max(y, floorAt(x, z, y + 1) + 0.03), z));
      floor.setColorAt(i, COLOURS[0]);
    }
    floor.frustumCulled = false;
    lights = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.12, 1.5, 1, 20, 1, true).translate(0, -0.5, 0),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { power: { value: 0 } },
        vertexShader: "varying vec3 tint; varying float v; void main() { tint = instanceColor; v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }",
        fragmentShader: "varying vec3 tint; varying float v; uniform float power; void main() { gl_FragColor = vec4(tint * power * v * v, 1.); }",
      }),
      6,
    );
    COLOURS.concat(COLOURS[0]).forEach((c, i) => lights.setColorAt(i, c));
    lights.frustumCulled = false;
    scene.add(floor, lights);
  }
  function clear() {
    for (const m of [floor, lights]) {
      scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }
    floor = lights = null;
  }
  const c = new THREE.Color(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    at = V3(0, 0, 0),
    size = V3(1, 11, 1),
    m = new THREE.Matrix4();
  ON.step.push(dt => {
    const r = rounds.list.find(r => r.game === DANCE),
      near = Math.hypot(RIG.position.x - X, RIG.position.z - Z) < SEEN;
    MOOD.night = r && near ? (busy ? 1 : Math.min(1, MOOD.night + dt / 2)) : Math.max(0, MOOD.night - dt / 2);
    if (!r || !near || busy) {
      if (floor && !busy) clear();
      return;
    }
    if (!floor) build();
    const beat = ((performance.now() - r.start) / 1000 - 2.6) / (60 / 124),
      on = beat > 0 && r.phase === 1,
      step = Math.floor(beat),
      pulse = calm || !on ? 0.6 : 1 - 0.6 * (beat - step),
      group = share(r, beat);
    level += (group - level) * ease(2, dt);
    for (let i = 0; i < N * N; i++) {
      const k = Math.floor(hash2(i, on && !calm ? step : 7) * COLOURS.length);
      floor.setColorAt(i, c.copy(COLOURS[k]).multiplyScalar((on ? 0.25 + 0.75 * level : 0.3) * pulse * (0.5 + 0.5 * hash2(i, step + 90))));
    }
    floor.instanceColor.needsUpdate = true;
    lights.material.uniforms.power.value = on ? 0.08 + 0.3 * level * pulse : 0.05;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        sway = calm ? 0 : beat * 0.4 + i;
      q.setFromEuler(e.set(0.25 * Math.sin(sway) - 0.35 * Math.cos(a), 0, 0.25 * Math.cos(sway * 1.3) + 0.35 * Math.sin(a)));
      lights.setMatrixAt(i, m.compose(at.set(X + Math.sin(a) * 7, floor.instanceMatrix.array[13] + 9.5, Z + Math.cos(a) * 7), q, size));
    }
    lights.instanceMatrix.needsUpdate = true;
  });
  // What part of the arrows so far the whole group has hit
  const share = (r, beat) => {
    const due = Math.max(4, Math.min(1, beat / BEATS) * (r.total || BEATS));
    return clamp(r.people.reduce((sum, p) => sum + p.mark, 0) / r.people.length / due, 0, 1);
  };
  const percent = (r, mark) => Math.round((mark / (r.total || BEATS)) * 100);
  rounds.add({
    game: DANCE,
    name: "Dance together",
    place: "Paceville Piazza",
    stop: "piazza",
    text: "One song, one floor, everybody together.",
    how: "Hit the arrows on the beat",
    doing: "Dancing",
    icon: "M9 3v11.200A4 4 0 1 0 11 17.600V8l8-1.700v5.900a4 4 0 1 0 2 3.400V1z",
    free: true,
    go: false,
    own: true,
    grid(slot) {
      let ring = 0,
        first = 0; // one in the middle, then 6, 12, 18… around them
      while (slot >= first + (ring * 6 || 1)) first += ring++ * 6 || 1;
      const a = ((slot - first) / (ring * 6 || 1)) * TAU;
      return [X + Math.sin(a) * ring * 1.4, Z + Math.cos(a) * ring * 1.4, Math.PI * 0.85];
    },
    begin() {
      best = told = 0;
      level = 0;
    },
    step(r) {
      race.t = 1;
      if (r.begun) {
        if (dance.on && dance.points > best && performance.now() - told > 900) {
          told = performance.now();
          best = dance.points;
          together.say({ mark: best });
        }
        return;
      }
      r.begun = true;
      const [x, z, a] = this.grid(r.slot);
      startDance({
        x, y: standAt(x, z, RIG.position.y + 0.3) + 0.08, z, az: a, start: r.start, beats: BEATS, seed: r.id * 31 + 5,
        end(full) {
          if (!full) return rounds.quit();
          together.say({ mark: Math.max(best, dance.points), done: true });
        },
      });
      r.total = dance.total;
      rotY = heading = a;
    },
    end() {
      if (!dance.on) return;
      dance.show.end = () => {};
      endDance(false);
    },
    results: r => [...r.people].sort((a, b) => b.mark - a.mark).map(p => [p.id, together.who(p.id)?.name || "Gone", percent(r, p.mark) + "%"]),
    title(r) {
      const all = percent(r, r.people.reduce((sum, p) => sum + p.mark, 0) / Math.max(1, r.people.length));
      return { text: r.people.length > 1 ? `Together: ${all}%` : `${percent(r, of(r, together.id)?.mark || 0)}%`, good: all >= 70 };
    },
  });
})();
