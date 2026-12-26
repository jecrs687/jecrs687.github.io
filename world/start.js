// Every frame, and the opening. Always the last script.
"use strict";
// ---------- every frame ----------
let before = 0, ticks = 0; const crowds = [];   // crowds: meshes drawn many times
function step(t, dt) {
  ticks++;
  U.uTime.value = calm ? t * .3 : t; const p = RIG.position; if (!busy) { move(dt); stream(p.x, p.z, LOW ? 3 : 4, Math.sin(rotY) * speed / 3, Math.cos(rotY) * speed / 3); } if (ticks % 3 === 0) light(p.x, p.z); lampAt(p.x, p.y + .8, p.z, lampC); LAMP.value.setRGB(lampC[0] + .1, lampC[1] + .09, lampC[2] + .12).multiplyScalar(U.uNight.value * 1.7);
  pose(t, dt); camera(dt); movePeople(dt, t); moveThings(dt, t); gameStep(dt, t); for (const f of ON.step) f(dt, t); words(dt); const s = U.uSun.value, snap = 2 * LEVELS[level].half / (LEVELS[level].map || 1024) * 8, sx = Math.round((p.x - Math.sin(view.az) * 4) / snap) * snap, sz = Math.round((p.z - Math.cos(view.az) * 4) / snap) * snap; key.target.position.set(sx, p.y, sz); key.position.set(sx + s.x * 34, p.y + s.y * 34, sz + s.z * 34); fill.position.set(p.x - s.x * 10, p.y + 5, p.z - s.z * 10); fill.target = RIG;
  sky.position.copy(cam.position); clouds.position.set(p.x, 0, p.z); clouds.rotation.y = t * .004; sea.position.x = Math.round(p.x / SEA_CELL) * SEA_CELL; sea.position.z = Math.round(p.z / SEA_CELL) * SEA_CELL;
  const b = bits.material.uniforms; b.at.value.copy(p); raw3(b.tint.value, env.bits); b.px.value = gl.getPixelRatio(); const fl = floorAt(p.x, p.z, p.y); shade.position.set(p.x, fl + .045, p.z); shade.scale.setScalar(clamp(1 - (p.y - fl) * .4, .3, 1) * (1 + rideW)); shade.visible = !swimming;
  gl.shadowMap.needsUpdate = LEVELS[level].map > 0 && ticks % (level > 2 ? 3 : LOW ? 2 : 1) === 0; for (const f of ON.draw) f(dt, t); for (const m of crowds) m.layers.mask = m.count ? 1 : 0; gl.render(scene, cam); takeShot();
}
function frame(now) {
  requestAnimationFrame(frame); const ms = now - before * 1000, still = $("map").open || $("goals").open; if ((LOW && ms < 10.5) || (still && ms < 60)) return;   // phones with a 120 Hz screen draw every second time, which saves heat; behind an open screen the world only idles
  before = now / 1000; if (document.hidden) return; if (!busy && !still) governor(ms); step(now / 1000, Math.min(.05, ms / 1000 || .016) * fxTime);
}

// ---------- opening ----------
function rehearse() {                                // draw one of everything where nobody sees it, also what is hidden or far now, so no shader has to be built during play
  const undo = [], any = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), extra = [MAT, MAT_HOLE, MAT_SIGN, MAT_HALO, RIDE_MAT].map(m => new THREE.Mesh(any, m)); extra[0].castShadow = true; scene.add(...extra);
  for (const o of scene.children) if (!rehearse.seen.has(o) && (o.isMesh || o.isPoints || (o === RIG && PROPS))) { rehearse.seen.add(o); if (o !== RIG && !o.matrixAutoUpdate && o.frustumCulled) continue; undo.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } const hide = scene.children.filter(o => o.visible && !undo.some(q => q[0] === o) && !o.isLight); for (const o of hide) o.visible = false;
  gl.shadowMap.needsUpdate = true; gl.render(scene, cam); for (const [o, v, f] of undo) { o.visible = v; o.frustumCulled = f; } for (const o of hide) o.visible = true; scene.remove(...extra); any.dispose();
}
rehearse.seen = new Set();
(async () => {
  const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load("40px 'Dela Gothic One'", "Emma " + GLYPHS), document.fonts.load("700 20px 'Zen Kaku Gothic New'", "Emma")]).catch(() => {}), new Promise(r => setTimeout(r, 3500))]) : null;
  worldLoad(.04, "Fetching the island"); const files = Promise.all([loadPack("/film/props.bin", u => worldLoad(.04 + .46 * u, "Fetching the island")), loadEmma(EMMA)]); files.catch(() => {}); setLevel(level); await frameDone(); gl.debug.checkShaderErrors = false; gl.compile(scene, cam); await Promise.race([files, new Promise(r => setTimeout(r, 300))]); rehearse(); await files; await fonts;   // the shaders are built while the models are still on their way
  worldLoad(.55, "Drawing the coastline"); await frameDone(); await frameDone(); buildPlaces(); paintSplat(); castPeople(); castThings(); worldLoad(.62, "Waking Emma up"); await frameDone();
  const seen = new Set(); EMMA.root.traverse(o => { if (o.material && !seen.has(o.material)) { seen.add(o.material); lampLight(o.material); } }); PROPS = buildProps(EMMA); RIG.add(PROPS.world); RIG.traverse(o => { if (o.isLight) o.layers.mask = 0; });   // one more lamp in the scene would mean building every shader again in the middle of play
  for (const h of HOT) if (h.pose) ACTS.push(h); store.load(); gameSetup(); for (const f of ON.setup) f(); PAD.build(); gl.compile(scene, cam);
  setLevel(level); const start = PLACES.find(p => "#" + p.id === location.hash) || PLACES[0]; put0(start); await settle(start.at[0], start.at[1], u => worldLoad(.62 + .33 * u, "Planting trees and painting houses")); for (const o of scene.children) if (o.isInstancedMesh) crowds.push(o); RIG.traverse(o => { const live = o.updateMatrixWorld; o.updateMatrixWorld = function (force) { if (this.visible) live.call(this, force); }; });   // hidden things on Emma need no sums
  rehearse(); (1234).toLocaleString("en"); worldLoad(1, "Ready");   // (the first number written this way is slow)
  ready = true; label(); before = performance.now() / 1000; requestAnimationFrame(frame); await frameDone(); await frameDone(); worldReady(); arrive(start); act(WAVE); setTimeout(() => { if (action === WAVE) act(null); }, 2800);
})().catch(e => { console.error(e); worldFail("The world could not load. Check your connection and reload."); });
