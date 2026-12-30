// St John's square, Valletta: a test of how real the world can look in a browser. Nothing here touches the game.
import * as THREE from 'three';
import { Textures, dialTexture, loadSquare, noiseTexture } from './load';
import { Lens } from './post';
import { dressHero, makeMaterials, shared } from './surfaces';

// Emma comes from the site's own model and poses (public/film/emma.js), a classic script that shares these names.
interface Rig { body: THREE.Bone; chest: THREE.Bone; head: THREE.Bone }
declare const EMMA: { root: THREE.Group; rig: Rig; height: number };
declare function loadEmma(e: typeof EMMA): Promise<void>;
declare function basePose(t: number, calm: boolean): Record<string, number>;
declare function addWalk(p: object, phase: number, w: number): void;
declare function applyPose(e: typeof EMMA, p: object): void;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, query = new URLSearchParams(location.search);
const phone = query.has('phone') || matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $<HTMLCanvasElement>('stage'), gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 1500), lens = new Lens(gl, cam, phone), hero = new THREE.Group(); scene.add(hero);
const progress = (u: number, s: string) => { $('bar').style.width = `${u * 100}%`; $('step').textContent = s; };

const skyMaterial = (map: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, ...shared }, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `uniform sampler2D map; uniform vec3 uSunDir, uSunE; varying vec3 d; void main(){ vec3 n = normalize(d); vec2 q = vec2(atan(n.z, n.x) / 6.2831853 + .5, max(.002, (asin(clamp(n.y, -1., 1.)) / 3.14159265 + .5 - .46875) / .53125)); vec3 x = textureLod(map, q, 0.).rgb; x *= x; vec3 c = x / max(1. - x, .02); float s = dot(n, uSunDir); c += uSunE * (smoothstep(.99996, .99998, s) * 40. + pow(max(s, 0.), 1800.) * 2.5 + pow(max(s, 0.), 90.) * .12); gl_FragColor = vec4(min(c, 60.), 1.); }`,
});

/** Depth of the whole square seen from the sun, drawn once. Emma and the lit air read it. */
function sunMap(dir: THREE.Vector3, casters: THREE.Object3D) {
  const size = phone ? 2048 : 4096, view = new THREE.OrthographicCamera(-46, 46, 42, -42, 1, 170); view.position.copy(dir).multiplyScalar(90).add(new THREE.Vector3(0, 8, 18)); view.lookAt(0, 8, 18); view.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const s = new THREE.Scene(); s.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); s.add(casters); gl.setRenderTarget(rt); gl.clear(); gl.render(s, view); gl.setRenderTarget(null); s.overrideMaterial.dispose();
  shared.uSunMap.value = rt.depthTexture; shared.uSunVP.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
}

// ---------- walking ----------
const start = { x: -1.2, z: 30, az: 0 }, me = { x: start.x, z: start.z, y: 0, turn: Math.PI, face: Math.PI, speed: 0, phase: 0 }, view = { az: 0, el: -0.13, d: 3.4, x: me.x, y: 0, z: me.z }, held = new Set<string>(), stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0 };
let still: null | { eye: THREE.Vector3; look: THREE.Vector3; fov: number } = null;
const rounds: [number, number, number][] = [[-11.4, 6.2, 0.5], [11.4, 6.2, 0.5], [-4.02, 1.3, 1.1], [4.02, 1.3, 1.1], [-12.6, 9.3, 0.7], [12.6, 12, 0.6]], squares = [[-17.8, 14.5], [-18.2, 21], [-17.6, 28], [18.2, 27.5]], tables = [[16.6, 13.2], [17.4, 17.2], [14.2, 16], [18.6, 21]];
for (const [x, z] of tables) rounds.push([x, z, 1.15]);
for (const s of [-1, 1]) for (let j = 0; j < 4; j++) rounds.push([s * (5.4 + j * 2.35), 5.4, 0.3]);
const ground = (x: number, z: number) => { let h = 0; for (let j = 0; j < 5; j++) if (Math.abs(x) < 7.2 - j * 0.4 && z < 4.4 - j * 0.56) h = 0.165 + j * 0.16; return h; };
function collide() {
  for (const [x, z, r] of rounds) { const dx = me.x - x, dz = me.z - z, d = Math.hypot(dx, dz) || 1e-4, R = r + 0.22; if (d < R) { me.x = x + (dx / d) * R; me.z = z + (dz / d) * R; } }
  for (const [x, z] of squares) { const dx = me.x - x, dz = me.z - z, R = 1.16; if (Math.abs(dx) < R && Math.abs(dz) < R) { if (Math.abs(dx) > Math.abs(dz)) me.x = x + Math.sign(dx) * R; else me.z = z + Math.sign(dz) * R; } }
  const wall = Math.abs(me.x) > 12.6 ? 2.95 : Math.abs(me.x) < 7 ? 0.55 : 0.75; me.z = Math.min(41.5, Math.max(wall, me.z)); me.x = Math.min(23.1, Math.max(-23.1, me.x));
}
function walk(dt: number, t: number) {
  let x = stick.x + +held.has('KeyD') + +held.has('ArrowRight') - +held.has('KeyA') - +held.has('ArrowLeft'), z = stick.y + +held.has('KeyS') + +held.has('ArrowDown') - +held.has('KeyW') - +held.has('ArrowUp'); const l = Math.hypot(x, z), go = l > 0.12;
  if (go) { if (still) leaveStill(); x /= Math.max(1, l); z /= Math.max(1, l); const c = Math.cos(view.az), s = Math.sin(view.az); me.face = Math.atan2(x * c + z * s, -x * s + z * c); }
  const fast = held.has('ShiftLeft') || held.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.92, ease = (r: number) => 1 - Math.exp(-r * dt);
  me.speed += ((go ? (fast ? 4.2 : 1.9) * Math.min(1, l) : 0) - me.speed) * ease(9); me.turn += Math.atan2(Math.sin(me.face - me.turn), Math.cos(me.face - me.turn)) * ease(10);
  if (me.speed > 0.01) { me.x += Math.sin(me.turn) * me.speed * dt; me.z += Math.cos(me.turn) * me.speed * dt; collide(); }
  me.y += (ground(me.x, me.z) - me.y) * ease(14); me.phase += me.speed * dt * 5.2;
  const P = basePose(t, calm); addWalk(P, me.phase, Math.min(1, me.speed / 1.3) * (fast ? 1.25 : 1)); P.rotY = me.turn; applyPose(EMMA, P);
  hero.position.set(me.x, me.y, me.z); const S = hero.scale.x; [[0.2, 0.17], [0.5, 0.2], [0.88, 0.25]].forEach(([y, r], i) => shared.uBody.value[i].set(me.x, me.y + y * S, me.z, still ? 0.001 : r * S));
}
function place(dt: number) {
  if (still) { cam.position.copy(still.eye); cam.lookAt(still.look); cam.fov = still.fov; }
  else {
    const k = calm ? 1 : 1 - Math.exp(-9 * dt), up = 1.12 * hero.scale.x; view.x += (me.x - view.x) * k; view.y += (me.y - view.y) * k; view.z += (me.z - view.z) * k;
    const c = Math.cos(view.el), dx = Math.sin(view.az) * c, dy = -Math.sin(view.el), dz = Math.cos(view.az) * c; let d = view.d * (cam.aspect < 0.8 ? 1.25 : 1);
    if (dx) d = Math.min(d, ((dx > 0 ? 23.4 : -23.4) - view.x) / dx); if (dz > 0) d = Math.min(d, (42.3 - view.z) / dz); else if (dz < 0) d = Math.min(d, (view.z - (Math.abs(view.x) > 12.3 ? 2.9 : 0.8)) / -dz); if (dy < 0) d = Math.min(d, (view.y + up - 0.22) / -dy); d = Math.max(0.7, d);
    cam.position.set(view.x + dx * d, view.y + up + dy * d, view.z + dz * d); cam.lookAt(view.x - dx * 4, view.y + up - dy * 4 + 0.25, view.z - dz * 4); cam.fov = cam.aspect < 0.8 ? 62 : 52;
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const VIEWS: Record<string, { eye: [number, number, number]; look: [number, number, number]; fov: number }> = { photo: { eye: [-0.6, 1.7, 33], look: [-0.3, 16.2, 0], fov: 53 }, door: { eye: [-7, 1.7, 13], look: [0, 7.2, 0], fov: 56 }, houses: { eye: [9, 1.7, 30], look: [-22, 6, 14], fov: 58 }, cafe: { eye: [9.5, 1.5, 21.5], look: [18, 2.6, 13], fov: 50 } };
function look(name: string) { const v = VIEWS[name]; still = { eye: new THREE.Vector3(...v.eye), look: new THREE.Vector3(...v.look), fov: v.fov }; hero.visible = false; document.body.dataset.view = name; lens.cut(); marks(); }
function leaveStill() { still = null; hero.visible = true; document.body.dataset.view = 'walk'; $('old').hidden = true; lens.cut(); marks(); }
function marks() { for (const b of document.querySelectorAll<HTMLButtonElement>('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === document.body.dataset.view)); }

// ---------- size: steps the sharpness down when frames take too long ----------
let sharp = Math.min(devicePixelRatio || 1, 2);
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(sharp, Math.sqrt((phone ? 1.4e6 : 4.2e6) / (w * h))); gl.setPixelRatio(k); gl.setSize(w, h, false); lens.resize(canvas.width, canvas.height); cam.aspect = w / h; lens.cut(); }
const pace = { sum: 0, n: 0, slow: 0 };
function governor(ms: number) { if (ms > 200 || query.has('fixed')) return; pace.sum += ms; pace.n++; if (pace.sum < 1000) return; const avg = pace.sum / pace.n; $('fps').textContent = `${Math.round(1000 / avg)} fps`; pace.sum = pace.n = 0; pace.slow = avg > 21 ? pace.slow + 1 : 0; if (pace.slow > 2 && sharp > 0.8) { sharp *= 0.85; pace.slow = 0; resize(); } }

async function begin() {
  (window as unknown as { THREE: object }).THREE = { ...THREE };
  await new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = '/film/emma.js'; s.onload = () => ok(); s.onerror = () => no(new Error('Emma could not load')); document.head.append(s); });
  progress(0.1, 'Loading the square'); const tex = new Textures('assets', phone, Math.min(phone ? 4 : 12, gl.capabilities.getMaxAnisotropy()));
  const [square, light, sun, dirt, sky] = await Promise.all([loadSquare('assets/square.bin.gz'), tex.get('light', { mips: false }), tex.get('sun', { grey: true }), tex.get('dirt'), tex.get('sky', { mips: false }), loadEmma(EMMA)]);
  const { head, pieces } = square; shared.uLight.value = light; shared.uSun.value = sun; shared.uDirt.value = dirt; shared.uNoise.value = noiseTexture(); shared.uEmax.value = head.emax; shared.uSunDir.value.fromArray(head.sun); shared.uSunE.value.fromArray(head.sunE); sky.wrapS = THREE.RepeatWrapping; sky.needsUpdate = true;
  progress(0.55, 'Laying the stone'); const mats = await makeMaterials(head, pieces.map(p => `${p.kind}|${p.mat}`), tex, dialTexture()), world = new THREE.Group();
  for (const p of pieces) { const m = new THREE.Mesh(p.geometry, mats.get(`${p.kind}|${p.mat}`)!); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = `${p.kind}|${p.mat}`; m.renderOrder = p.kind === 'lm' ? 0 : 1; world.add(m); }
  progress(0.75, 'Raising the sun'); sunMap(shared.uSunDir.value, world); scene.add(world);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMaterial(sky)); dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);
  const key = new THREE.DirectionalLight(new THREE.Color(...head.sunE), 1.3); key.castShadow = true; key.shadow.mapSize.setScalar(phone ? 512 : 1024); Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 1, far: 12 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.012; key.shadow.radius = 2.2; scene.add(key, key.target);
  // Reflections come from the square itself: photograph it once from the middle, in all directions.
  const pm = new THREE.PMREMGenerator(gl), bare = new THREE.Scene(); bare.add(dome.clone()); let env = pm.fromScene(bare, 0, 1, 1000); scene.environment = env.texture;
  const cube = new THREE.WebGLCubeRenderTarget(phone ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 1200, cube); eye.position.set(0, 2.2, 19); eye.update(gl, scene); env.dispose(); env = pm.fromCubemap(cube.texture); scene.environment = env.texture;
  EMMA.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; m.frustumCulled = false; } }); dressHero(EMMA.root); hero.add(EMMA.root); hero.scale.setScalar(1.22);
  progress(0.9, 'Opening the shutters'); resize(); addEventListener('resize', resize);
  let before = performance.now();
  const step = (now: number, ms: number) => {
    const dt = Math.min(0.05, ms / 1000), t = now / 1000; shared.uTime.value = calm ? 0 : t; walk(dt, t); place(dt); key.target.position.set(me.x, me.y + 0.7, me.z); key.position.copy(shared.uSunDir.value).multiplyScalar(6).add(key.target.position);
    gl.info.reset(); lens.render(scene, dt);
  };
  const frame = (now: number) => { requestAnimationFrame(frame); const ms = now - before; if (document.hidden) { before = now; return; } if (phone && ms < 10.5) return; before = now; governor(ms); step(now, ms); };
  walk(0.016, 0); place(1); await gl.compileAsync(scene, cam); step(performance.now(), 16); if (query.get('view')) look(query.get('view')!); requestAnimationFrame(frame);
  Object.assign(window, { lab: { gl, scene, cam, lens, shared, me, view, look, leaveStill, step, collide } }); document.body.classList.add('ready');
}

// ---------- controls ----------
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input')) return; held.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
const drag = new Map<number, { x: number; y: number }>();
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && stick.id < 0) Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY }); else drag.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { const dx = (e.clientX - stick.ox) / 56, dy = (e.clientY - stick.oy) / 56, l = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = dy / l; return; } const p = drag.get(e.pointerId); if (!p) return; if (still) { view.az = 0; leaveStill(); } view.az -= (e.clientX - p.x) * 0.0045; view.el = Math.min(0.62, Math.max(-1.15, view.el - (e.clientY - p.y) * 0.0035)); p.x = e.clientX; p.y = e.clientY; });
const lift = (e: PointerEvent) => { drag.delete(e.pointerId); if (e.pointerId === stick.id) Object.assign(stick, { id: -1, x: 0, y: 0 }); }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); view.d = Math.min(9, Math.max(1.4, view.d * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-look]')) b.onclick = () => (b.dataset.look === 'walk' ? leaveStill() : look(b.dataset.look!));
for (const i of document.querySelectorAll<HTMLInputElement>('[data-tech]')) i.onchange = () => { const k = i.dataset.tech!, on = i.checked; if (k in lens.on) lens.on[k as keyof typeof lens.on] = on; else (shared[k as 'uBake'] as { value: number }).value = +on; };
$('compare').onclick = () => { look('photo'); const o = $('old'); o.hidden = !o.hidden; $('compare').setAttribute('aria-pressed', String(!o.hidden)); };
$<HTMLInputElement>('split').oninput = e => $('old').style.setProperty('--at', `${(e.target as HTMLInputElement).value}%`);
begin().catch(e => { console.error(e); $('step').textContent = 'The square could not load. Reload the page to try again.'; });
