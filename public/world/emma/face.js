// Emma's face: he blinks, his brows and his mouth move a little when he talks, waves and runs.
"use strict";

// The eyes and the mouth are pictures on a small sheet (liveFace in film/emma.js); this picks one, and lifts the brows.
const FACE = { talk: 0, brow: 0 };
// he says something: his mouth moves for as long as that takes
const speak = s => (FACE.talk = clamp(s.length * 0.055, 0.6, 3.6));
function showFace(P, t, dt) {
  const F = EMMA.face,
    b = P.blink,
    sings = song.on && song.hold,
    out = MV.mode === "ground" && !riding && !DRIVE.now ? smooth(6, 8.5, speed) : 0; // out of breath
  FACE.talk = Math.max(0, FACE.talk - dt);
  const says = FACE.talk > 0 ? talkEnv(t) : 0,
    listens = TALK.on && !says ? 0.5 : 0,
    lift = Math.min(1.5, P.brow + listens + (says ? 0.4 + 0.5 * Math.sin(t * 2.7) : 0)) - 0.5 * out;
  FACE.brow += (lift - FACE.brow) * ease(10, dt);
  F.brow.value = FACE.brow * 0.008;
  F.eyes.value = P.eyes === "happy" ? 3 : b > 0.6 ? 2 : b > 0.15 ? 1 : 0;
  // small and closed at rest; a little open for a word, a note or a breath
  if (sings || Math.max(says, P.mouth, P.mouthO) > 0.6 || (out > 0.5 && Math.sin(t * 7) > 0.1)) F.mouth.value = 1;
  else F.mouth.value = P.smile > 0.9 || P.grin > 0.5 ? 2 : 0;
}
