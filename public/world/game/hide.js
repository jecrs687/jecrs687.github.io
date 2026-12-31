// Hide and seek. The server picks who seeks and notices when the seeker is close to somebody. Nobody’s name, dot on the map
// or distance is shown while they hide; the seeker only feels how warm it is.
"use strict";
(() => {
  const { HIDE, text, of } = rounds,
    HIDING = 30, // seconds; the same as on the server
    SEEKING = 180,
    WARM = [[12, "Hot"], [30, "Warm"], [70, "Cold"], [Infinity, "Very cold"]],
    OUT = 8; // seconds outside the area before somebody counts as found
  const shut = together.make("div", { id: "shut", hidden: true, innerHTML: "<p>You are the seeker</p><b></b><span>Everybody else is hiding</span>" });
  shut.setAttribute("role", "status");
  $("fade").before(shut);

  // The edge of the area: a curtain of light that is clear from afar and thin up close
  const edge = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 vUv; uniform float uTime;
      void main() {
        float stripe = smoothstep(.4, .5, abs(fract(vUv.x * 160. + vUv.y * 2. - uTime * .3) - .5));
        gl_FragColor = vec4(vec3(1., .72, .25) * (.12 + .3 * stripe) * pow(1. - vUv.y, 2.), 1.);
      }`,
    }),
  );
  edge.visible = false;
  edge.frustumCulled = false;
  scene.add(edge);

  const seeks = r => r.seeker === together.id;
  function area(o) {
    const [cx, cz, R] = o.area;
    let told = new Set(),
      begun = false,
      out = 0,
      flash = 0;
    rounds.add({
      ...o,
      game: HIDE,
      name: "Hide and seek",
      doing: "Playing hide and seek",
      how: "One of you seeks, the others hide",
      icon: "M12 5C6.500 5 2.700 9 1.500 12c1.200 3 5 7 10.500 7s9.300-4 10.500-7C21.300 9 17.500 5 12 5zm0 11.500a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9zm0-2.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
      least: 2,
      free: true, // they may look around while they wait
      go: false,
      grid: slot => [cx + Math.sin(slot * 2.4) * (1 + slot * 0.25), cz + Math.cos(slot * 2.4) * (1 + slot * 0.25), slot * 2.4 + Math.PI],
      begin() {
        told = new Set();
        begun = false;
        out = 0;
        edge.position.set(cx, RIG.position.y - 25, cz);
        edge.scale.set(R, 60, R);
        edge.visible = true;
        if (MV.mode === "fly") setMode("air");
      },
      step(r, s, dt, t) {
        if (!r.seeker) return; // the server says in a moment who it is
        const p = RIG.position,
          seeker = seeks(r),
          me = of(r, together.id),
          hiding = s < HIDING,
          others = r.people.filter(q => q.id !== r.seeker),
          found = others.filter(q => q.done).length;
        edge.material.uniforms.uTime.value = calm ? 0 : t;
        if (!begun) {
          begun = true;
          if (seeker) {
            const [x, z] = [cx, cz];
            p.x = x;
            p.z = z;
            p.y = standAt(x, z, p.y);
            held.clear();
          } else tell(`${together.who(r.seeker)?.name || "Somebody"} seeks. Hide!`);
          SFX.count(0);
        }
        race.t = seeker && hiding ? -1 : s; // below 0 nobody can move
        if (seeker && hiding) speed = 0;
        shut.hidden = !(seeker && hiding);
        if (!shut.hidden) {
          const b = shut.querySelector("b"),
            n = String(Math.ceil(HIDING - s));
          if (b.textContent !== n) {
            b.textContent = n;
            if (+n < 4) SFX.count(+n);
          }
        }
        for (const q of others)
          if (q.done && !told.has(q.id)) {
            told.add(q.id);
            tell(q.id === together.id ? "You have been found" : `${together.who(q.id)?.name || "Somebody"} has been found`);
            q.id === together.id ? SFX.lose() : SFX.done();
          }
        const away = Math.hypot(p.x - cx, p.z - cz) - R;
        if (away > 0 && !me?.done) {
          out += dt;
          if (out > OUT && !seeker) {
            out = -99;
            together.say({ mark: 1, done: true });
          }
          if (away > 6 && seeker) {
            p.x = cx + ((p.x - cx) * R) / (R + away);
            p.z = cz + ((p.z - cz) * R) / (R + away);
          }
          tell(seeker || out < 0 ? "Stay inside the ring" : `Back into the ring: ${Math.max(0, Math.ceil(OUT - out))}`);
        } else out = Math.max(0, out - dt);
        if ((flash -= dt) > 0) return;
        flash = 0.15;
        const left = hiding ? HIDING - s : HIDING + SEEKING - s;
        text("stripTime", `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left)) % 60).padStart(2, "0")}`);
        $("strip").classList.toggle("hurry", left < 10);
        $("stripWay").style.visibility = "hidden";
        text("stripAim", `${found} of ${others.length} found`);
        if (!seeker) return text("stripN", me?.done ? "Found" : hiding ? "Hide!" : "Hidden");
        const near = Math.min(...others.filter(q => !q.done).map(q => together.others.get(q.id)).filter(Boolean).map(q => Math.hypot(q.at.x - p.x, q.at.z - p.z)));
        text("stripN", hiding ? "Wait" : WARM.find(([d]) => near < d || d === Infinity)[1]);
      },
      end() {
        shut.hidden = true;
        edge.visible = false;
      },
      results(r) {
        const others = r.people.filter(q => q.id !== r.seeker).sort((a, b) => a.done - b.done || b.time - a.time),
          name = q => together.who(q.id)?.name || "Gone",
          seeker = r.people.find(q => q.id === r.seeker);
        return [
          ...others.map(q => [q.id, name(q), !r.seeker ? "" : q.done ? `Found after ${Math.max(0, Math.round(q.time / 1000 - HIDING))} s` : "Not found"]),
          ...(seeker ? [[seeker.id, name(seeker), "Seeker"]] : []),
        ];
      },
      title(r) {
        if (!r.seeker) return { text: "Nobody else came this time" };
        const others = r.people.filter(q => q.id !== r.seeker),
          all = others.every(q => q.done);
        if (seeks(r)) return all ? { text: "You found everybody!", good: true } : { text: "Not everybody was found" };
        if (!others.length || !r.people.some(q => q.id === r.seeker)) return { text: "The seeker has left" };
        return of(r, together.id)?.done ? { text: all ? "Everybody was found" : "You were found" } : { text: "Nobody found you!", good: true };
      },
    });
  }
  area({ place: "Paceville", stop: "paceville", text: "The streets around the Piazza.", area: [40628, 19583, 120] });
  area({ place: "Valletta", stop: "valletta", text: "The streets around St George’s Square.", area: [42690, 22418, 130] });
})();
