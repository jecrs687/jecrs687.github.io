// Sound and music, all made by the browser with Web Audio. Loaded before game/story.js.
// Effects, call any time (they stay silent until the first tap, when muted, or when too many play at once).
// Most have a part between 500 and 3000 Hz: a phone's speaker plays nothing deeper.
//   moving   SFX.step() jump() double() dash() land(0..1) thud() splash(power) swim() boing() boost() whoosh()
//   things   SFX.kick() bump(0..1, "wood" | "stone" | "metal" | "soft" | "leaf") pop() crash(0..1) snap() beep(hz)
//   rewards  SFX.fruit() coin(chain) star() unlock() win(medal 1..3) lose() done() light() buy() cheer() crowd() pup()
//            squeak() no()
//   words    SFX.talk(pitch) as letters appear, or talk(pitch, letters) for a whole line; page() count(3, 2, 1, 0)
//            tick(seconds left; without a number it is a button)
//   lasting  SFX.wind(u) grind(u) skid(u) motor("kart" | "scooter" | "skate" | "jet" | "plane", u): call every frame while
//            it lasts, 0 to 1; they fade out by themselves
// Music: SND.party = true plays the festa's samba, SND.quiet = true silences the music while a game plays its own.
// MUSIC.duck(how much, seconds), MUSIC.beat (1 on every beat, falling to 0). It follows speed and flight by itself
// (SND.energy, SND.air, set by emma/effects.js) and lowers itself for rewards and talks.
"use strict";
const SND = {
  ctx: null,
  out: null,
  next: 0,
  i: 0,
  voices: 0,
  energy: 0.2,
  air: 0,
  hot: false,
  ground: "grass",
  tune: "",
  mixAt: 0,
  party: false,
  quiet: false,
  levels() {},
  rest() {},
  async prepare() {},
};
const MUSIC = {
  beat: 0,
  duck() {},
};
const { SFX, tone, hiss, music, ambience } = (() => {
  // the rest stays in here, so its short names clash with nobody's
  const MAXV = LOW ? 26 : 36,
    hz = n => 440 * 2 ** ((n - 69) / 12),
    sounding = () => SND.ctx && SND.ctx.state === "running";
  let vip = false;
  function born() {
    if (SND.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = "ambient";
    } catch {
      /* only newer iPhones: the player's own music goes on */
    }
    wire(new C());
  }
  function wake() {
    born();
    if (SND.ctx && SND.ctx.state !== "running" && !document.hidden) SND.ctx.resume().catch(() => {});
  } // the first touch starts the sound; after a call or Siri an iPhone says "interrupted", and the next touch brings it back
  for (const n of ["pointerup", "keydown", "touchend"]) addEventListener(n, wake, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (SND.ctx) document.hidden ? SND.ctx.suspend() : SND.ctx.resume().catch(() => {});
  });
  function wire(c) {
    // effects, lasting sounds, music and surroundings -> volume -> limiter; one shared echo
    const gain = (v, to) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      },
      filter = (type, f, g, to) => {
        const b = c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.gain.value = g;
        b.connect(to);
        return b;
      };
    const post = gain(0.9, c.destination),
      lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.knee.value = 6;
    lim.ratio.value = 12;
    lim.attack.value = 0.002;
    lim.release.value = 0.14;
    lim.connect(post);
    SND.ctx = c;
    SND.out = gain(SAVE.mute ? 0 : 0.5, gain(2.3, lim));
    SND.fx = gain(1, gain(1.4, SND.out));
    SND.last = gain(1, SND.fx);
    SND.amb = gain(0.8, SND.fx);
    SND.dip = gain(1, gain(0.62, SND.out));
    SND.veil = filter("lowpass", 18000, 0, SND.dip);
    SND.mus = gain(1, filter("highpass", 52, 0, filter("lowshelf", 170, -5, filter("highshelf", 1900, 5, SND.veil))));
    const d = c.createDelay(1),
      soft = c.createBiquadFilter(),
      again = gain(0.3, d);
    d.delayTime.value = 0.29;
    soft.type = "bandpass";
    soft.frequency.value = 1300;
    soft.Q.value = 0.4;
    d.connect(soft);
    soft.connect(again);
    soft.connect(gain(0.6, SND.fx));
    SND.echo = d;
    const m = c.createDelay(1),
      dark = c.createBiquadFilter(),
      back = gain(0.34, m);
    m.delayTime.value = 0.33;
    dark.type = "lowpass";
    dark.frequency.value = 2600;
    m.connect(dark);
    dark.connect(back);
    dark.connect(gain(0.7, SND.mus)); // the music has its own echo, so its volume and dips take the echo along
    SND.mix = {};
    for (const [k, v, wet] of [
      ["keys", 1, 0.16], ["lead", 1, 0.4], ["pad", 0.2, 0.25], ["bass", 0.3, 0], ["perc", 0.4, 0.05], ["drums", 0, 0.06],
    ]) {
      SND.mix[k] = gain(v, SND.mus);
      if (wet) SND.mix[k].connect(gain(wet, m));
    }
    SND.levels();
  }
  const glide = (g, v, tc = 0.05) => g.gain.setTargetAtTime(v, SND.ctx.currentTime, tc);
  SND.levels = () => {
    if (!SND.ctx) return;
    glide(SND.fx, OPT.fx ** 1.5);
    glide(SND.dip, dip.v * (OPT.music / 0.8) ** 1.5);
  };
  const dip = { v: 1, until: 0, rest: false };
  MUSIC.duck = (how = 0.6, seconds = 1) => {
    if (!SND.ctx) return;
    const t = SND.ctx.currentTime;
    dip.v = Math.min(dip.v, 1 - how);
    dip.until = Math.max(dip.until, t + seconds);
    SND.levels();
  };
  function undip(t) {
    const rest = SND.quiet ? 0 : dip.rest ? 0.55 : TALK.on ? 0.5 : 1;
    if (dip.v !== rest && (t > dip.until || SND.quiet)) {
      dip.v = rest;
      glide(SND.dip, rest * (OPT.music / 0.8) ** 1.5, SND.quiet ? 0.12 : 0.35);
    }
  }
  SND.rest = on => {
    dip.rest = on;
    if (!SND.ctx) return;
    SND.veil.frequency.setTargetAtTime(on ? 700 : 18000, SND.ctx.currentTime, 0.12);
    glide(SND.last, on ? 0 : 1);
    glide(SND.amb, on ? 0 : 0.8);
  }; // paused: the world is quiet and the music plays behind a door
  const voice = s => {
      SND.voices++;
      s.addEventListener(
        "ended",
        () => {
          SND.voices--;
        },
        { once: true },
      );
    },
    full = () => !sounding() || (SND.voices > MAXV && !vip);
  const reward =
    (how, seconds, f) =>
    (...a) => {
      vip = true;
      f(...a);
      vip = false;
      MUSIC.duck(how, seconds);
    }; // what must be heard: never dropped, and the music makes room
  function tone(f, d = 0.15, { type = "triangle", v = 0.2, at = 0, to = f, a = 0.008, wet = 0 } = {}) {
    const c = SND.ctx;
    if (full()) return;
    const o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    o.connect(g).connect(SND.fx);
    if (wet) g.connect(SND.echo);
    voice(o);
    o.start(t);
    o.stop(t + d + 0.03);
  }
  function noiseBuf() {
    if (!noiseBuf.b) {
      const n = 88200;
      noiseBuf.b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: 44100 });
      const a = noiseBuf.b.getChannelData(0);
      for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    }
    return noiseBuf.b;
  }
  function hiss(d = 0.08, v = 0.1, f = 1800, at = 0, { to = f, q = 1, a = 0, type = "bandpass" } = {}) {
    const c = SND.ctx;
    if (full()) return;
    const s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime + at;
    s.buffer = noiseBuf();
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(a ? 0.0001 : v, t);
    if (a) g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    s.connect(b).connect(g).connect(SND.fx);
    voice(s);
    s.start(t, Math.random());
    s.stop(t + d + 0.02);
  }
  const run = (notes, gap, d, o = {}) => notes.forEach((n, i) => tone(hz(n), d, { ...o, at: (o.at || 0) + i * gap }));
  const some = (a, b) => a + Math.random() * (b - a);

  const STEPS = {
    // one footstep on each kind of ground; k is how loud, r a little chance
    grass: (k, r) => {
      hiss(0.07, 0.11 * k, 1900 + r * 900, 0, { a: 0.012 });
      hiss(0.05, 0.1 * k, 620, 0);
    },
    sand: (k, r) => hiss(0.1, 0.16 * k, 1300 + r * 400, 0, { a: 0.02 }),
    dirt: (k, r) => {
      hiss(0.05, 0.2 * k, 820 + r * 300, 0, { q: 1.4 });
      tone(260 + r * 40, 0.045, { v: 0.07 * k, to: 150 });
    },
    stone: (k, r) => {
      hiss(0.03, 0.17 * k, 2000 + r * 700);
      tone(520 + r * 90, 0.035, { v: 0.06 * k, to: 380 });
    },
    wood: (k, r) => {
      tone(330 + r * 70, 0.06, { to: 210, v: 0.14 * k });
      hiss(0.025, 0.13 * k, 1300);
    },
    water: (k, r) => hiss(0.16, 0.2 * k, 900 + r * 500, 0, { to: 1900 }),
  };
  const HITS = {
    // what a bump sounds like
    wood: k => {
      tone(some(300, 360), 0.09, { to: 170, v: 0.4 * k });
      tone(some(760, 860), 0.08, { to: 520, v: 0.5 * k });
      hiss(0.05, 0.8 * k, 1250);
    },
    stone: k => {
      tone(some(210, 250), 0.07, { to: 120, v: 0.4 * k });
      tone(some(900, 1050), 0.05, { to: 640, v: 0.35 * k });
      hiss(0.07, 1.1 * k, 2100, 0, { q: 0.8 });
    },
    metal: k => {
      for (const f of [612, 985, 1630]) tone(f * some(0.97, 1.03), 0.28, { v: 0.13 * k, type: "sine" });
      hiss(0.03, 0.4 * k, 3000);
    },
    soft: k => {
      tone(some(230, 270), 0.1, { to: 130, v: 0.45 * k });
      tone(some(560, 640), 0.1, { to: 330, v: 0.5 * k });
      hiss(0.08, 0.8 * k, 800);
    },
    leaf: k => {
      hiss(0.22, 0.4 * k, 2600, 0, { to: 1500, a: 0.02, q: 0.7 });
      hiss(0.14, 0.25 * k, 3600, 0.07, { a: 0.02 });
    },
  };
  const SCALE5 = [0, 2, 4, 7, 9],
    drone = (k, v, f, rate) => {
      if (v > 0.01) loop(k, v, f, rate);
    };
  let stepAt = 0,
    talkAt = 0;
  const SFX = {
    step: () => {
      if (!sounding()) return;
      const t = SND.ctx.currentTime,
        fast = smooth(4, 10, speed);
      if (t < stepAt && t > stepAt - 1) return;
      stepAt = t + lerp(0.29, 0.2, fast);
      STEPS[SND.ground](some(0.6, 1) * lerp(0.75, 1.1, fast), Math.random());
    }, // Emma's legs are short and quick: every second step is heard, about three a second
    jump: () => {
      tone(420, 0.15, { to: 880, v: 0.24 });
      tone(840, 0.13, { to: 1760, v: 0.15 });
      hiss(0.09, 0.26, 1300, 0, { to: 2600 });
    },
    double: () => {
      tone(560, 0.12, { to: 1120, v: 0.22 });
      tone(840, 0.16, { to: 1680, v: 0.14, at: 0.05, wet: 1 });
      hiss(0.18, 0.16, 1400, 0, { to: 3400, a: 0.03 });
    },
    dash: () => {
      hiss(0.32, 0.8, 600, 0, { to: 3200, a: 0.03, q: 0.7 });
      tone(300, 0.22, { to: 780, v: 0.12, type: "sawtooth" });
    },
    whoosh: () => hiss(0.3, 0.65, 700, 0, { to: 2200, a: 0.1 }),
    land: (k = 0.3) => {
      hiss(0.07, 0.3 + 0.3 * k, 780, 0, { q: 0.8 });
      tone(300 + 40 * k, 0.08, { to: 150, v: 0.2 + 0.2 * k });
      hiss(0.06, 0.4 + 0.4 * k, 1500, 0, { q: 0.8 });
    },
    thud: () => {
      tone(230, 0.22, { to: 70, v: 0.55 });
      hiss(0.16, 0.7, 520, 0, { q: 0.6 });
      hiss(0.3, 0.2, 1700, 0.02);
    },
    swim: () => {
      hiss(0.3, 0.22, 800, 0, { to: 1700, a: 0.1 });
      tone(some(500, 700), 0.08, { to: 1100, v: 0.05, at: 0.12, type: "sine" });
    },
    splash: (k = 1) => {
      k = Math.min(1.5, k);
      hiss(0.45, 0.75 * k, 1250, 0, { to: 650, q: 0.7 });
      hiss(0.28, 0.35 * k, 3000, 0.05, { a: 0.03 });
      for (let i = 0; i < 4; i++)
        tone(some(600, 1100), 0.07, { to: some(1300, 1900), v: 0.09, at: 0.1 + i * 0.06, type: "sine" });
    },
    boing: () => {
      tone(300, 0.34, { to: 980, v: 0.3 });
      tone(600, 0.34, { to: 1960, v: 0.16 });
      tone(150, 0.3, { to: 490, v: 0.16, type: "square" });
    },
    boost: () => {
      tone(420, 0.3, { to: 1250, v: 0.16, type: "sawtooth" });
      hiss(0.32, 0.5, 900, 0, { to: 3600, a: 0.03 });
    },
    kick: () => {
      tone(420, 0.1, { to: 150, v: 0.5 });
      tone(980, 0.07, { to: 420, v: 0.3 });
      hiss(0.045, 0.6, 1300);
    },
    bump: (k = 0.6, what = "wood") => (HITS[what] || HITS.wood)(clamp(k, 0.25, 1)),
    pop: () => {
      tone(620, 0.09, { to: 1700, v: 0.42 });
      hiss(0.04, 0.5, 2600);
    },
    crash: (k = 1) => {
      hiss(0.45, 0.6 * k, 1100, 0, { to: 450, q: 0.5 });
      for (let i = 0; i < 6; i++)
        tone(some(320, 900), 0.08, { v: 0.13 * k, at: i * 0.055 + Math.random() * 0.04, type: "square" });
    },
    snap: () => {
      hiss(0.05, 0.5, 3000);
      hiss(0.06, 0.35, 2100, 0.08);
    },
    beep: f => tone(f, 0.14, { v: 0.13, type: "square" }),
    bell: () => {
      tone(1046, 0.3, { v: 0.16 });
      tone(784, 0.5, { v: 0.16, at: 0.16 });
    },
    doors: () => hiss(0.55, 0.3, 2600, 0, { to: 900, a: 0.04 }),
    horn: () => {
      for (const f of [98, 147, 196]) tone(f, 2.4, { v: 0.12, type: "sawtooth", wet: 1 });
    },
    tick: left => {
      if (left === undefined) {
        tone(1250, 0.04, { v: 0.2 });
        hiss(0.02, 0.14, 3400);
        return;
      }
      const u = clamp(1 - left / 5, 0, 1);
      tone(880 + 440 * u, 0.07, { v: 0.16 + 0.1 * u, type: "square" });
      if (left <= 2) tone(880 + 440 * u, 0.07, { v: 0.2, at: 0.16, type: "square" });
    },
    page: () => {
      tone(700, 0.05, { to: 950, v: 0.12 });
    },
    talk: (pitch = 1, letters = 0) => {
      if (!sounding()) return;
      const now = SND.ctx.currentTime;
      if (now < talkAt && now > talkAt - 1) return;
      const n = letters ? clamp(Math.round(letters / 5), 2, 9) : 1;
      talkAt = now + n * 0.085;
      for (let i = 0; i < n; i++) {
        const f = 330 * pitch * [1, 1.12, 0.94, 1.26, 1.06][Math.floor(Math.random() * 5)] * (n > 1 && i === n - 1 ? 0.88 : 1);
        tone(f, 0.075, { to: f * some(0.9, 1.12), v: 0.13, at: i * 0.085, type: "square", a: 0.014 });
        tone(f * 3, 0.06, { v: 0.06, at: i * 0.085, type: "sine", a: 0.014 });
      }
    },
    count: reward(0.35, 0.5, n =>
      n
        ? tone(660, 0.13, { v: 0.2, type: "square" })
        : (tone(1320, 0.34, { v: 0.2, type: "square", wet: 1 }), tone(660, 0.34, { v: 0.16 })),
    ),
    fruit: () => {
      run([81, 86, 91], 0.06, 0.16, { v: 0.2 });
      hiss(0.04, 0.16, 2400);
    },
    coin: (n = 0) => {
      const k = Math.min(n, 14),
        b = 83 + SCALE5[k % 5] + 12 * Math.floor(k / 5) - (k > 9 ? 12 : 0);
      tone(hz(b), 0.06, { v: 0.11, type: "square" });
      tone(hz(b + 5), 0.2, { v: 0.11, type: "square", at: 0.055 });
      tone(hz(b + 5), 0.3, { v: 0.1, at: 0.055, wet: 1 });
    },
    buy: () => {
      run([76, 83, 88], 0.07, 0.12, { v: 0.14, type: "square" });
      hiss(0.05, 0.3, 4200, 0.2);
      tone(hz(95), 0.4, { v: 0.14, at: 0.2, wet: 1 });
    },
    light: reward(0.3, 0.8, () => {
      hiss(0.2, 0.3, 900, 0, { to: 3800, a: 0.12 });
      run([74, 81, 86, 90], 0.08, 0.5, { v: 0.17, at: 0.14, wet: 1 });
    }),
    star: reward(0.7, 1.7, () => {
      run([67, 71, 74, 79, 83, 86, 91], 0.06, 0.3, { v: 0.16, wet: 1 });
      run([67, 79, 83, 86], 0, 1.1, { v: 0.09, at: 0.43, wet: 1 });
      run([91, 95, 98], 0.07, 0.25, { v: 0.08, at: 0.5, type: "square" });
      hiss(0.8, 0.12, 6000, 0.1, { a: 0.35 });
    }),
    unlock: reward(0.75, 2.2, () => {
      run([60, 67, 72], 0.11, 0.22, { v: 0.15, type: "square" });
      run([60, 64, 67, 72, 76, 79], 0, 1.2, { v: 0.13, at: 0.36, wet: 1 });
      run([84, 88, 91, 96], 0.09, 0.3, { v: 0.12, at: 0.6, wet: 1 });
      tone(hz(48), 0.7, { v: 0.25, at: 0.36 });
    }),
    done: reward(0.5, 1, () => run([72, 76, 79, 84, 88], 0.09, 0.32, { v: 0.2, wet: 1 })),
    win: reward(0.75, 2, (medal = 2) => {
      const up = medal > 2 ? 2 : 0;
      run(
        [67, 72, 76, 79].map(n => n + up),
        0.1,
        0.17,
        { v: 0.15, type: "square" },
      );
      run(
        [60, 72, 76, 79, 84].map(n => n + up),
        0,
        1,
        { v: 0.13, at: 0.42, wet: 1 },
      );
      if (medal > 1)
        run(
          [84, 88, 91].map(n => n + up),
          0.08,
          0.25,
          { v: 0.12, at: 0.75, wet: 1 },
        );
      if (medal > 2) {
        run(
          [91, 96, 100].map(n => n + up),
          0.08,
          0.5,
          { v: 0.1, at: 1, wet: 1 },
        );
        SFX.crowd();
      }
    }),
    lose: reward(0.7, 1.6, () => {
      run([79, 76, 74, 69], 0.19, 0.3, { v: 0.17, wet: 1 });
      run([67, 64, 62, 57], 0.19, 0.3, { v: 0.12 });
      tone(hz(45), 0.9, { v: 0.2, at: 0.72 });
      run([57, 60, 64], 0, 0.9, { v: 0.09, at: 0.72, wet: 1 });
    }),
    no: () => {
      tone(520, 0.09, { to: 440, v: 0.17, type: "square" });
      tone(400, 0.15, { to: 320, v: 0.17, at: 0.1, type: "square" });
    },
    crowd: () => {
      for (let i = 0; i < 4; i++) hiss(1.2, 0.3, 800 + i * 420, i * 0.05, { to: 1100 + i * 420, a: 0.25, q: 2.5 });
      for (let i = 0; i < 3; i++) tone(some(1500, 2000), 0.3, { to: 2300, v: 0.05, at: 0.2 + i * 0.22, type: "sine" });
    },
    cheer: reward(0.5, 1.4, () => {
      SFX.crowd();
      run([72, 76, 79, 84, 88], 0.09, 0.32, { v: 0.16, wet: 1 });
    }),
    pup: () => {
      tone(900, 0.09, { to: 1400, v: 0.16 });
      tone(1000, 0.09, { to: 1500, v: 0.16, at: 0.13 });
    },
    squeak: () => {
      tone(1150, 0.11, { to: 1750, v: 0.13, type: "sine", a: 0.02 });
      tone(1500, 0.16, { to: 1050, v: 0.12, type: "sine", at: 0.13, a: 0.02 });
    },
    firework: (far = 0) => {
      const k = clamp(1 - far / 90, 0.25, 1),
        at = 0;
      tone(700, 0.55, { to: 1900, v: 0.05 * k, type: "sine", a: 0.1 });
      tone(240, 0.5, { to: 60, v: 0.5 * k, at: 0.62 + at });
      hiss(0.5, 0.9 * k, 700, 0.62, { to: 300, q: 0.5 });
      hiss(0.9, 0.22 * k, 3400, 0.72, { q: 0.6, a: 0.05 });
      for (let i = 0; i < 5; i++) hiss(0.03, 0.35 * k, some(2500, 5000), 0.8 + Math.random() * 0.6);
    },
    rain: v => drone("rain", v, 1500 + v * 900),
    wind: v => drone("wind", v, 420 + v * 1300),
    grind: v => drone("grind", clamp(v, 0.3, 1), 1500 + v * 1900),
    skid: v => drone("skid", v, 1100 + v * 700),
    motor: (kind, u) => {
      u = clamp(u, 0, 1);
      const w = 0.5 + 0.5 * u;
      kind === "skate"
        ? drone("skate", u, 480 + u * 900)
        : kind === "jet"
          ? drone("jet", w, 700 + u * 1700, 1.1 + u * 1.2)
          : kind === "plane"
            ? drone("wind", 0.35 + 0.5 * u, 700 + u * 900)
            : kind === "scooter"
              ? drone("scooter", w, 900 + u * 1300, 1.25 + u * 1.5)
              : kind === "bus"
                ? drone("kart", 0.5 * w, 320 + u * 620, 0.42 + u * 0.55)
                : kind === "ship"
                  ? drone("kart", 0.42 * w, 210 + u * 240, 0.3 + u * 0.16)
                  : drone("kart", w, 700 + u * 1500, 0.8 + u * 1.25);
    },
  };
  // sounds that last: a loop through a filter, started when first asked for and removed when nobody asks any more
  const LOOPS = {
      wind: ["bandpass", 0.7, 0.13, "last"],
      grind: ["bandpass", 5, 0.3, "last"],
      skid: ["bandpass", 3, 0.26, "last"],
      skate: ["bandpass", 1.1, 0.2, "last"],
      kart: ["lowpass", 0.8, 0.2, "last", "motor"],
      scooter: ["lowpass", 0.8, 0.13, "last", "motor"],
      jet: ["lowpass", 0.8, 0.2, "last", "motor"],
      sea: ["bandpass", 0.35, 0.12, "amb"],
      town: ["bandpass", 0.5, 0.13, "amb"],
      fall: ["bandpass", 0.4, 0.2, "amb"],
      rain: ["highpass", 0.4, 0.09, "amb"],
      chat: ["bandpass", 2.2, 0.4, "amb"],
      car: ["lowpass", 0.8, 0.16, "amb", "motor"],
      train: ["bandpass", 0.6, 0.75, "amb"],
    },
    loops = {};
  function loop(k, v, f, rate = 1) {
    if (!sounding()) return;
    const c = SND.ctx,
      [type, q, top, bus, name] = LOOPS[k];
    if (name && !BANK[name]) return;
    let l = loops[k];
    if (!l) {
      l = loops[k] = { s: c.createBufferSource(), b: c.createBiquadFilter(), g: c.createGain(), v: 0, f: 0, rate: 0, seen: 0 };
      l.s.buffer = name ? BANK[name].buf : noiseBuf();
      l.s.loop = true;
      l.s.playbackRate.value = rate;
      l.b.type = type;
      l.b.Q.value = q;
      l.b.frequency.value = f;
      l.g.gain.value = 0;
      l.s.connect(l.b).connect(l.g).connect(SND[bus]);
      l.s.start(0, Math.random());
    }
    l.seen = c.currentTime;
    if (Math.abs(v - l.v) > 0.015 || Math.abs(f - l.f) > 40 || Math.abs(rate - l.rate) > 0.02) {
      l.v = v;
      l.f = f;
      l.rate = rate;
      l.g.gain.setTargetAtTime(v * top, c.currentTime, 0.1);
      l.b.frequency.setTargetAtTime(f, c.currentTime, 0.1);
      l.s.playbackRate.setTargetAtTime(rate, c.currentTime, 0.08);
    }
  }
  function hushLoops() {
    const t = SND.ctx.currentTime;
    for (const k in loops) {
      const l = loops[k];
      if (l.v && t - l.seen > 0.4) {
        l.v = 0;
        l.g.gain.setTargetAtTime(0, t, 0.12);
      } else if (!l.v && t - l.seen > 1.6) {
        l.s.stop();
        l.s.disconnect();
        l.g.disconnect();
        delete loops[k];
      }
    }
  }

  // ---------- what each place sounds like: waves, the waterfall, birds, people, traffic, the train, an arcade ----------
  const amb = { t: 0, call: 0 },
    WATER2 = [[-144.4, -26], [-138, 12], [-13, 0]],
    closest = (list, p, r) => {
      let d = r;
      for (const o of list) if (o.x !== undefined) d = Math.min(d, Math.hypot(o.x - p.x, o.z - p.z));
      return 1 - d / r;
    };
  function ambience(dt) {
    if (!sounding() || (amb.t -= dt) > 0) return;
    amb.t = 0.2;
    hushLoops();
    if (SAVE.mute) return;
    const t = SND.ctx.currentTime,
      p = RIG.position,
      near = id => {
        const P = PLACES.find(q => q.id === id);
        return P ? 1 - smooth(-6, 26, rectDist(p.x, p.z, P)) : 0;
      },
      night = U.uNight.value,
      shore = 1 - smooth(4, 24, landDist(p.x, p.z)),
      city = near("city"),
      tokyo = near("tokyo"),
      inside = room ? 0.35 : 1;
    loop(
      "sea",
      inside * shore * (0.62 + 0.38 * Math.sin(t * 0.75) * Math.sin(t * 0.31 + 1)),
      560 + 360 * (0.5 + 0.5 * Math.sin(t * 0.75)),
    );
    loop("town", inside * Math.max(city, tokyo * 0.6) * (0.7 + 0.3 * Math.sin(t * 0.23)), 420);
    let w = 0;
    WATER2.forEach(([x, z], i) => {
      w = Math.max(w, (i ? 0.4 : 1) * (1 - smooth(4, i ? 14 : 30, Math.hypot(p.x - x, p.z - z))));
    });
    if (w > 0.02) loop("fall", w, 1100);
    const talk = closest(WALKERS, p, 9);
    if (talk > 0.05)
      loop(
        "chat",
        talk * (0.55 + 0.45 * Math.sin(t * 2.3) * Math.sin(t * 1.1 + 2)),
        560 + 200 * Math.sin(t * 3.1) * Math.sin(t * 1.7),
      );
    if (p.x > 8000) {
      const v = Math.max(closest(maltaTraffic.cars, p, 17), closest(maltaRoads.cars, p, 17));
      if (v > 0.05) loop("car", v * inside, 640, 0.88 + 0.12 * v);
    }
    if (city > 0.1) {
      const v = closest(CARS, p, 14);
      if (v > 0.05) loop("car", v, 700, 0.9 + 0.1 * v);
    }
    if (tokyo > 0.1) {
      const v = closest(TRAIN.cars, p, 34);
      if (v > 0.05) loop("train", v, 500 + 500 * v);
    }
    if (t < amb.call || dance.on) return;
    amb.call = t + 2 + Math.random() * 4.5;
    const r = Math.random();
    if (tokyo > 0.5)
      run(
        [0, 2, 4, 7, 9, 12]
          .map(n => 74 + n)
          .sort(() => Math.random() - 0.5)
          .slice(0, 4),
        0.09,
        0.07,
        { type: "square", v: 0.022, wet: 1 },
      );
    else if (city > 0.5 && r < 0.5) {
      const f = r < 0.25 ? 392 : 466;
      for (const k of [1, 1.26]) tone(f * k, 0.16, { type: "sawtooth", v: 0.025, wet: 1 });
    } else if (night < 0.4) {
      const f = 2100 + r * 1700,
        n = 2 + Math.floor(r * 4);
      for (let i = 0; i < n; i++)
        tone(f * (1 + (i % 2) * 0.14), 0.09, {
          to: f * (r < 0.5 ? 1.35 : 0.8),
          v: 0.05,
          at: i * (0.11 + r * 0.05),
          type: "sine",
          a: 0.02,
          wet: 1,
        });
    } else for (let i = 0; i < 5; i++) tone(4300, 0.03, { v: 0.02, at: i * 0.055, type: "sine" });
  }

  // ---------- instruments: each one is worked out once into a short recording, so a note costs next to nothing ----------
  const BANK = {},
    RATE = 24000,
    decay = (t, k) => Math.exp(-t * k),
    sn = (f, t) => Math.sin(TAU * f * t),
    rand = mulberry32(12),
    white = () => rand() * 2 - 1;
  const highs = () => {
    let last = 0;
    return () => {
      const w = white(),
        y = w - last;
      last = w;
      return y * 0.6;
    };
  };
  const string0 = n => {
    const N = Math.round(RATE / hz(n)),
      a = Float32Array.from({ length: N }, white),
      b = a.map((v, i) => (v + a[(i + 1) % N] + a[(i + 2) % N]) / 3),
      mid = b.reduce((x, y) => x + y) / N;
    b.forEach((v, i) => {
      b[i] = v - mid;
    });
    let p = 0;
    return {
      hz: RATE / (N + 0.5),
      fn: t => {
        const q = (p + 1) % N,
          v = b[p];
        b[p] = (b[p] + b[q]) * 0.4985;
        p = q;
        return v * Math.min(1, t * 400);
      },
    };
  }; // a plucked nylon string
  const RECIPES = [
    ["nylon0", 1.5, () => string0(50)],
    ["nylon1", 1.2, () => string0(62)],
    ["nylon2", 0.9, () => string0(74)],
    [
      "keys0",
      1.6,
      () => ({
        hz: 262,
        fn: t => Math.sin(TAU * 262 * t + 1.5 * decay(t, 5) * sn(262, t)) * decay(t, 2.4) + 0.12 * sn(262 * 7, t) * decay(t, 16),
      }),
    ],
    [
      "keys1",
      1.2,
      () => ({
        hz: 524,
        fn: t => Math.sin(TAU * 524 * t + 1.1 * decay(t, 6) * sn(524, t)) * decay(t, 3.2) + 0.08 * sn(524 * 5, t) * decay(t, 18),
      }),
    ],
    [
      "bass",
      1.1,
      () => ({
        hz: 65.4,
        fn: t =>
          Math.tanh(
            1.6 *
              (0.55 * sn(65.4, t) +
                0.7 * sn(130.8, t) * decay(t, 2) +
                0.5 * sn(196.2, t) * decay(t, 3) +
                0.34 * sn(327, t) * decay(t, 5) +
                0.16 * sn(523, t) * decay(t, 9)),
          ) * decay(t, 2.6),
      }),
    ],
    [
      "synbass",
      0.8,
      () => ({
        hz: 65.4,
        fn: t => {
          let v = 0;
          for (let k = 1; k < 13; k++) v += (sn(65.4 * k, t) / (k < 2 ? 1.8 : k ** 0.8)) * decay(t, k * 0.9);
          return v * decay(t, 2.4);
        },
      }),
    ],
    [
      "flute",
      1.3,
      () => {
        let ph = 0;
        return {
          hz: 523,
          fn: t => {
            ph += (TAU * 523 * (1 + 0.006 * Math.min(1, t * 3) * Math.sin(t * 33))) / RATE;
            return (
              (Math.sin(ph) + 0.16 * Math.sin(2 * ph) + 0.06 * Math.sin(3 * ph) + 0.03 * white()) *
              Math.min(1, t * 22) *
              decay(t, 1.1)
            );
          },
        };
      },
    ],
    [
      "synth",
      1.3,
      () => {
        let ph = 0;
        return {
          hz: 523,
          fn: t => {
            ph += (TAU * 523 * (1 + 0.005 * Math.min(1, t * 3) * Math.sin(t * 35))) / RATE;
            let v = 0;
            for (let k = 1; k < 7; k++) v += (Math.sin(k * ph) / k) * decay(t, k * 0.8);
            return v * Math.min(1, t * 90) * decay(t, 1.3);
          },
        };
      },
    ],
    [
      "pad",
      1,
      () => ({
        hz: 131,
        loop: true,
        fn: (t, ch) => {
          let v = 0;
          for (let k = 1; k < 6; k++) v += (sn(131 * k + 1, t + ch * 0.11) + sn(131 * k, t + ch * 0.23)) / k ** 1.7;
          return v;
        },
      }),
      2,
    ],
    [
      "kick",
      0.28,
      () => ({
        fn: t =>
          0.7 * Math.sin(TAU * (58 * t + 3.6 * (1 - decay(t, 30)))) * decay(t, 14) +
          0.5 * sn(330, t) * decay(t, 60) +
          0.5 * white() * decay(t, 200),
      }),
    ],
    [
      "surdo",
      0.5,
      () => ({
        fn: t =>
          0.7 * Math.sin(TAU * (74 * t + 0.7 * (1 - decay(t, 28)))) * decay(t, 7) +
          0.4 * sn(222, t) * decay(t, 14) +
          0.25 * white() * decay(t, 90),
      }),
    ],
    ["rim", 0.1, () => ({ fn: t => (sn(1720, t) + 0.7 * sn(980, t) + 0.3 * white()) * decay(t, 65) })],
    [
      "snare",
      0.24,
      () => {
        const w = highs();
        return { fn: t => w() * decay(t, 17) + 0.55 * sn(188, t) * decay(t, 26) };
      },
    ],
    [
      "clap",
      0.22,
      () => {
        const w = highs();
        return { fn: t => w() * (decay(t % 0.011, 200) * (t < 0.033 ? 1 : 0) + decay(t, 22) * (t < 0.033 ? 0.3 : 0.9)) };
      },
    ],
    [
      "shaker",
      0.09,
      () => {
        const w = highs();
        return { fn: t => w() * Math.min(1, t * 60) * decay(t, 46) };
      },
    ],
    [
      "hat",
      0.06,
      () => {
        const w = highs();
        return { fn: t => w() * decay(t, 75) };
      },
    ],
    [
      "open",
      0.3,
      () => {
        const w = highs();
        return { fn: t => w() * decay(t, 13) };
      },
    ],
    [
      "brass",
      1.1,
      () => {
        let ph = 0;
        return {
          hz: 262,
          fn: t => {
            ph += (TAU * 262 * (1 + 0.004 * Math.min(1, t * 2) * Math.sin(t * 34))) / RATE;
            let v = 0;
            for (let k = 1; k < 9; k++) v += (Math.sin(k * ph) / k ** 1.1) * Math.min(1, (t * 60) / k);
            return v * Math.min(1, t * 50) * decay(t, 1.5);
          },
        };
      },
    ],
    [
      "motor",
      1,
      () => {
        const n = Array.from({ length: 8 }, () => 0.75 + rand() * 0.5);
        return {
          loop: true,
          fn: t => {
            const p = t * 48,
              i = Math.floor(p),
              u = p - i;
            return (
              n[i % 8] * (decay(u, 5) * Math.sin(TAU * u * 3.02) + 0.5 * decay(u, 9) * Math.sin(TAU * u * 9)) + 0.1 * white()
            );
          },
        };
      },
    ],
    ["agogo", 0.22, () => ({ hz: 780, fn: t => (sn(780, t) + 0.6 * sn(1980, t) + 0.25 * sn(3350, t)) * decay(t, 20) })],
    [
      "tom",
      0.3,
      () => ({
        hz: 160,
        fn: t => (Math.sin(TAU * (160 * t + 0.8 * (1 - decay(t, 25)))) + 0.3 * white() * decay(t, 60)) * decay(t, 12),
      }),
    ],
    ["tamb", 0.09, () => ({ fn: t => (sn(860, t) + 0.5 * sn(1490, t) + 0.25 * white()) * decay(t, 58) })],
  ];
  function bake([name, d, make, ch = 1]) {
    const n = Math.round(d * RATE),
      buf = new AudioBuffer({ length: n, numberOfChannels: ch, sampleRate: RATE }),
      end = Math.round(0.03 * RATE);
    let r,
      top = 0;
    for (let c = 0; c < ch; c++) {
      r = make();
      const a = buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        a[i] = r.fn(i / RATE, c);
        top = Math.max(top, Math.abs(a[i]));
      }
      if (!r.loop) for (let i = 0; i < end; i++) a[n - 1 - i] *= i / end;
    }
    for (let c = 0; c < ch; c++) {
      const a = buf.getChannelData(c);
      for (let i = 0; i < n; i++) a[i] /= top;
    }
    BANK[name] = { buf, hz: r.hz, loop: !!r.loop };
  }
  SND.prepare = async () => {
    try {
      born();
    } catch {
      /* no sound on this device */
    }
    noiseBuf();
    while (RECIPES.length) {
      bake(RECIPES.shift());
      await new Promise(r => setTimeout(r));
    }
  }; // done while the page loads, so the first touch only has to say go
  function play(name, bus, at, v, note = 0, len = 0) {
    const c = SND.ctx,
      B = BANK[name];
    if (!B) return;
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = B.buf;
    s.loop = B.loop;
    if (note) s.playbackRate.value = hz(note) / B.hz;
    g.gain.value = B.loop ? 0 : v;
    if (B.loop) g.gain.setTargetAtTime(v, at, 0.5);
    s.connect(g).connect(SND.mix[bus]);
    s.start(at);
    if (len) {
      g.gain.setTargetAtTime(0, at + len, B.loop ? 0.45 : 0.05);
      s.stop(at + len + (B.loop ? 2.4 : 0.3));
    }
  }

  // ---------- the score: a bossa in the hills, light funk in the city, dreamy synths in Tokyo, a samba for the festa ----------
  // one character per step: a number is how loud, a dot is silence. "sing" holds melodies as steps of the scale.
  // "form" is the song: each part lasts one round of chords. ch: which chords; sing: which melody lines; the other letters
  // say who plays: k keys, b bass, p small percussion, d drums (they also need speed), a pad, r the running high notes,
  // h a second voice under the melody
  const TUNES = {
    hills: {
      gap: 0.222,
      swing: 0,
      bar: 8,
      keys: "nylon",
      bassy: "bass",
      lead: "flute",
      lead2: "nylon",
      root: 62,
      scale: [0, 2, 4, 5, 7, 9, 11],
      chords: [
        [[38, 54, 57, 61, 64], [35, 54, 57, 61, 62], [40, 55, 59, 62, 66], [33, 55, 59, 61, 66],
         [42, 52, 57, 61, 64], [35, 54, 57, 60, 63], [40, 55, 59, 62, 66], [33, 55, 59, 61, 64]],
        [[43, 54, 59, 62, 66], [43, 55, 58, 62, 64], [42, 52, 57, 61, 64], [35, 54, 57, 60, 63],
         [40, 55, 59, 62, 66], [33, 55, 59, 61, 64], [38, 54, 57, 61, 64], [33, 55, 57, 62, 64]],
      ],
      comp: ["6..4..5...5..4..", "5...4..5..4..5..", "6.4...5..4.5...."],
      bass: ["7..56..47..56..4", "7..5..4.7..5.4.."],
      perc: { shaker: "4252425242524252", rim: "5..5..4...5..4.." },
      drums: { surdo: "3...7..33...7..3", tamb: "..4.44.4.4.44.4.", kick: "5...3...5...3..." },
      sing: [
        "9..8..6.....4...", "5..6..8.....6...", "b...9.8..6..8...", "4..5..6..4......", "8.....7.6.....5.", "6...5.4.......2.",
        "9.....8.7...8...", "6.......4.5.6...", "b..a..9...b.d...", "9.8.6.....8.....",
      ],
      form: [
        ["ka", 0], ["kbp", 0, [0, 1, 2, 3]], ["kbpd", 0, [0, 1, 8, 9]], ["kbpda", 1, [4, 5, 6, 7]], ["ka", 1, [-1, 5, -1, 7]],
        ["bp", 0], ["kbpdh", 0, [0, 1, 2, 3]], ["kbpdah", 1, [4, 5, 6, 7]], ["kbpd", 0, [8, 9, 2, 3]],
        ["kpa", 0, [-1, -1, -1, 3]],
      ],
    },
    city: {
      gap: 0.146,
      swing: 0.16,
      bar: 16,
      keys: "keys",
      bassy: "bass",
      lead: "nylon",
      lead2: "flute",
      root: 60,
      scale: [0, 2, 4, 5, 7, 9, 11],
      chords: [
        [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 64, 65], [43, 57, 59, 64, 65]],
        [[45, 55, 60, 64, 67], [38, 54, 60, 64, 69], [41, 57, 60, 64, 67], [43, 57, 60, 62, 65]],
      ],
      comp: ["5..3......5..4..", "..5...5...4..5..", "5..3..4...5....."],
      bass: ["7..4..7...6.5..5", "7.....7.5..4.5..", "7..7..4...6..56."],
      perc: { shaker: "3142314231423142", tamb: "......3.......3." },
      drums: { kick: "7.....5..47.....", snare: "....6..2.2..6...", hat: "5353535353535353", open: "..............4." },
      sing: [
        "7.7.9...7.5.4...", "4.5.7...4.......", "9.b.9.7.5...7...", "..7.5.4.2...4...", "b...a.9.7.......", "9...7.5.7.......",
        "4.5.7.9.b...9...", "7.......5.4.2...",
      ],
      form: [
        ["kp", 0], ["kbp", 0, [0, 1, 2, 3]], ["kbpd", 0, [0, 3, 2, 1]], ["kbpda", 1, [4, 5, 6, 7]], ["kbpd", 0],
        ["bp", 0, [-1, 1, -1, 3]], ["kbpdh", 0, [0, 1, 2, 3]], ["kbpdah", 1, [4, 5, 6, 7]], ["ka", 1, [-1, 5, -1, 7]],
        ["kbpd", 0, [2, 3, 0, 1]],
      ],
    },
    tokyo: {
      gap: 0.134,
      swing: 0,
      bar: 16,
      keys: "keys",
      bassy: "synbass",
      lead: "synth",
      lead2: "flute",
      root: 65,
      scale: [0, 2, 4, 5, 7, 9, 11],
      chords: [
        [[46, 57, 60, 62, 65], [48, 55, 58, 62, 64], [45, 55, 57, 60, 64], [38, 57, 60, 64, 65]],
        [[43, 55, 58, 62, 65], [48, 55, 58, 62, 64], [41, 57, 60, 64, 67], [38, 57, 60, 62, 65]],
      ],
      comp: ["5.....4...5.....", "5...4.....5...4.", "..5..5....5..5.."],
      bass: ["7.4.7.4.7.4.7.45", "7..7..7.7..7..5.", "7...7...7.4.7..."],
      perc: { hat: "3.2.3.2.3.2.3.2.", rim: "......3......3.." },
      drums: { kick: "8...7...8...7...", snare: "....7.......7...", open: "..4...4...4...4.", clap: "....4.......4..2" },
      arp: "3232323232323232",
      sing: [
        "9...b...9.8.7...", "7...8...4.......", "5.7.8.9.b...9...", "8...7...5.4.....", "b.....c.b.9.8...", "9.......7.......",
        "8.9.b...9.8.7...", "5...4...2.......",
      ],
      form: [
        ["ar", 0], ["kbpa", 0, [0, 1, 2, 3]], ["kbpdr", 0, [0, 1, 2, 3]], ["kbpda", 1, [4, 5, 6, 7]], ["ar", 1, [-1, 5, -1, -1]],
        ["kbp", 0, [-1, -1, 2, 3]], ["kbpdrh", 0, [0, 1, 2, 3]], ["kbpdah", 1, [4, 5, 6, 7]], ["kbpd", 0, [2, 1, 0, 3]],
      ],
    },
    party: {
      gap: 0.125,
      swing: 0.08,
      bar: 16,
      keys: "nylon",
      bassy: "bass",
      lead: "brass",
      lead2: "flute",
      root: 67,
      scale: [0, 2, 4, 5, 7, 9, 11],
      loud: true,
      chords: [
        [[43, 55, 59, 62, 67], [40, 55, 59, 62, 64], [45, 55, 60, 64, 69], [38, 54, 57, 60, 66]],
        [[48, 55, 60, 64, 67], [38, 54, 57, 60, 66], [47, 54, 59, 62, 66], [40, 56, 59, 62, 64]],
      ],
      comp: ["6.4.65.46.4.65.4", "6..46.4.6..46.4."],
      bass: ["7.....5.7...5.6.", "7..5..7.7..5..4."],
      perc: { shaker: "6243624362436243", tamb: "6.6.66.6.6.66.6.", agogo: "6...5.5...5.6..." },
      drums: { surdo: "4.......9.......", kick: "7..47..47..47..4", snare: "3.35.35.3.35.353", clap: "....6.......6..." },
      sing: [
        "7.7.9.b.9.7...5.", "7...4...5.4.2...", "7.7.9.b.c.b...9.", "b...9...7.......", "e.e.d.b.c...b...", "9.9.b.c.b...9...",
        "e...d.c.b.9.b...", "9...8...7.......",
      ],
      form: [
        ["pd", 0], ["kbpd", 0, [0, 1, 2, 3]], ["kbpdh", 0, [0, 1, 2, 3]], ["kbpdh", 1, [4, 5, 6, 7]], ["pd", 0],
        ["kbpda", 0, [-1, 1, -1, 3]], ["kbpdh", 1, [4, 5, 6, 7]], ["kbpdh", 0, [0, 1, 2, 3]],
      ],
    },
  };
  const loud = (s, i) => (s[i % s.length] === "." ? 0 : parseInt(s[i % s.length], 36) / 9);
  function tuneNote(T, d, ch) {
    let n = T.root + T.scale[d % 7] + 12 * Math.floor(d / 7);
    const pc = n % 12,
      own = ch.map(c => c % 12);
    if (!own.includes(pc)) {
      if (own.includes((pc + 1) % 12)) n++;
      else if (own.includes((pc + 11) % 12)) n--;
    }
    return n;
  } // a note that would rub against the chord moves onto it
  function beat(T, i, at) {
    const s = i % 16,
      set = T.chords[0],
      round = set.length * T.bar,
      part = Math.floor(i / round),
      [who, pick, sing] = T.form[part % T.form.length],
      u = i % round,
      bar = Math.floor(u / T.bar),
      ch = T.chords[pick][bar],
      has = k => who.includes(k);
    const jig = () => 0.84 + Math.random() * 0.3,
      wild = T.loud || SND.energy > 0.3,
      t = at + (i % 2 ? T.swing * T.gap : 0),
      last = u >= round - 16,
      vary = l => l[(part * 2 + (bar >> 1)) % l.length];
    let v;
    const pluck = (k, n, bus, v, t, len) => {
      const z = k === "nylon" ? (n < 57 ? "0" : n < 69 ? "1" : "2") : k === "keys" ? (n < 67 ? "0" : "1") : "";
      play(k + z, bus, t, v, n, len);
    };
    if (has("k") && (v = loud(vary(T.comp), s)))
      for (let k = 1; k < 5; k++) pluck(T.keys, ch[k], "keys", v * 0.17 * jig(), t + (k - 1) * 0.011, T.gap * 2.6);
    if (has("b") && (v = loud(vary(T.bass), s)) && !(last && s > 11 && part % 2))
      play(T.bassy, "bass", t, v * 0.2, ch[0] + (v < 0.6 ? (T.bassy === "synbass" ? 12 : 7) : 0), T.gap * 1.7);
    if (i % T.bar === 0 && (has("a") || SND.air > 0.4))
      for (let k = 1; k < 5; k += LOW ? 2 : 1) play("pad", "pad", t, LOW ? 0.1 : 0.065, ch[k], T.bar * T.gap);
    const fill = last && s > 9;
    if (has("p") && !(fill && part % 2))
      for (const k in T.perc)
        if ((v = loud(T.perc[k], s)))
          play(k, "perc", t, v * (k === "agogo" ? 0.1 : 0.2) * jig(), k === "agogo" ? (s % 8 > 3 ? 84 : 79) : 0);
    if (has("d") && wild) {
      if (!fill) {
        for (const k in T.drums)
          if ((v = loud(T.drums[k], s)))
            play(k, "drums", t, v * (k === "kick" || k === "surdo" ? 0.26 : k === "snare" ? 0.24 : 0.17) * jig());
        if (u === 0) play("open", "drums", t, 0.24);
      } else if (s % 2 === 0 || s > 13)
        play(
          T.bassy === "synbass" ? "snare" : "tom",
          "drums",
          t,
          0.16 + (s - 9) * 0.025,
          T.bassy === "synbass" ? 0 : 58 - (s - 10) * 2,
        ); // the last beats of a part: a run on the drums into the next one
    }
    if (has("r") && T.arp && (v = loud(T.arp, s)))
      pluck("keys", ch[1 + [0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + 12, "keys", v * 0.17, t, T.gap * 1.5);
    const o = sing ? sing[(u >> 4) % sing.length] : -1;
    if (o >= 0 && T.sing[o][s] !== ".") {
      let len = 1;
      while (s + len < 16 && T.sing[o][s + len] === ".") len++;
      const d = parseInt(T.sing[o][s], 36),
        second = part >= T.form.length && part % 2,
        lead = second ? T.lead2 : T.lead,
        long = Math.min(len, 4) * T.gap;
      pluck(lead, tuneNote(T, d, ch), "lead", (lead === "nylon" ? 0.34 : lead === "brass" ? 0.13 : 0.16) * jig(), t, long);
      if (has("h") && d > 1) pluck(T.lead2, tuneNote(T, d - 2, ch), "lead", T.lead2 === "nylon" ? 0.16 : 0.07, t, long);
    }
  }
  function mixer(c, t) {
    // drums come in with speed, the pad takes over in the air
    const T = TUNES[SND.tune],
      e = T && T.loud ? 1 : SND.energy,
      a = T && T.loud ? 0 : SND.air,
      on = smooth(0.3, 0.75, e),
      want = {
        keys: 1 - 0.3 * a,
        lead: 1,
        pad: 0.45 + 0.9 * a,
        bass: 0.55 + 0.45 * on * (1 - 0.4 * a),
        perc: 0.55 + 0.45 * on,
        drums: on * (1 - 0.6 * a),
      };
    for (const k in want) SND.mix[k].gain.setTargetAtTime(want[k], t, 0.45);
  }
  const spot = {};
  let fadeEnd = 0; // where each tune was left, so coming back to a place goes on with the next part
  function music() {
    const c = SND.ctx;
    if (!sounding()) return;
    const t = c.currentTime;
    undip(t);
    MUSIC.beat *= 0.9;
    if (SAVE.mute || SND.quiet || dance.on || !OPT.music) return;
    if (RECIPES.length) return bake(RECIPES.shift());
    if (t > SND.mixAt) {
      SND.mixAt = t + 0.25;
      mixer(c, t);
    }
    const want = SND.party ? "party" : here && TUNES[here.id] ? here.id : "hills";
    if (SND.tune !== want) {
      // the old tune fades out, a breath, and the new one begins at the start of a part
      if (SND.tune && !fadeEnd) {
        fadeEnd = t + 1.3;
        SND.mus.gain.setTargetAtTime(0, t, 0.32);
        const T = TUNES[SND.tune];
        spot[SND.tune] = Math.ceil(SND.i / (T.chords[0].length * T.bar));
      }
      if (t < fadeEnd) return;
      const T = TUNES[want];
      fadeEnd = 0;
      SND.tune = want;
      SND.i = want === "party" ? 0 : (spot[want] || 0) * T.chords[0].length * T.bar;
      SND.next = t + 0.1;
      SND.mus.gain.cancelScheduledValues(t);
      SND.mus.gain.setTargetAtTime(1, t, 0.02);
    } else if (fadeEnd) {
      fadeEnd = 0;
      SND.mus.gain.cancelScheduledValues(t);
      SND.mus.gain.setTargetAtTime(1, t, 0.2);
    }
    if (SND.next < t) {
      SND.next = t + 0.08;
      SND.i -= SND.i % 16;
    }
    while (SND.next < t + 0.25) {
      const T = TUNES[SND.tune];
      if (SND.i % 4 === 0)
        setTimeout(
          () => {
            MUSIC.beat = 1;
          },
          Math.max(0, (SND.next - t) * 1000),
        );
      beat(T, SND.i++, SND.next);
      SND.next += T.gap;
    }
  }
  return { SFX, tone, hiss, music, ambience };
})();
