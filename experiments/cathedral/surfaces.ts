// Materials: scanned surfaces, lit by baked light, aged by where rain and dirt collect.
import * as THREE from 'three';
import type { Head, Textures } from './load';

export const shared = {
  uLight: { value: null as THREE.Texture | null }, uSun: { value: null as THREE.Texture | null }, uDirt: { value: null as THREE.Texture | null }, uNoise: { value: null as THREE.Texture | null },
  uEmax: { value: 14 }, uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3() }, uSunE: { value: new THREE.Vector3() },
  uBake: { value: 1 }, uAge: { value: 1 }, uRelief: { value: 1 }, uShade: { value: 1 }, uOpen: { value: 3 },
  uBody: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uSunMap: { value: null as THREE.Texture | null }, uSunVP: { value: new THREE.Matrix4() },
};
export const isStone = (m: string) => ['wall', 'trim', 'white', 'steps', 'plaster', 'paving', 'roof'].includes(m);

const COMMON = /* glsl */ `
  uniform sampler2D uLight, uSun, uDirt, uNoise; uniform float uEmax, uBake, uAge, uRelief, uShade, uOpen, uTime; uniform vec3 uSunDir, uSunE; uniform vec4 uBody[3];
  varying vec3 vAt, vFace;
  #ifdef BAKED_MAP
    varying vec2 vLm;
  #else
    varying vec4 vBaked;
  #endif
  vec3 sq(vec3 v) { return v * v; }
  // A room behind each window: follow the eye through the glass to the wall, floor or ceiling it would meet.
  vec3 room(vec3 p, vec3 n, vec3 d) {
    bool ew = abs(n.x) > .5; vec3 size = vec3(3.85, 3.75, 4.2); vec2 at = vec2(((ew ? p.z : p.x) - 4.5) / size.x, (p.y - 4.3) / size.y), id = floor(at), f = at - id;
    vec3 r = vec3(ew ? d.z : d.x, d.y, max(1e-3, -dot(d, n))), t = vec3(((r.x > 0. ? 1. : 0.) - f.x) * size.x / r.x, ((r.y > 0. ? 1. : 0.) - f.y) * size.y / r.y, size.z / r.z); float l = min(t.x, min(t.y, t.z)); vec3 h = vec3(f * size.xy, 0.) + r * l;
    vec4 dice = fract(sin(dot(id + (ew ? 7.3 : 0.) + sign(n.x), vec2(12.99, 78.23))) * vec4(43758.5, 22578.1, 19642.3, 9631.7));
    vec3 c = l == t.y ? (r.y > 0. ? vec3(.7) : vec3(.3, .17, .09)) : mix(vec3(.62, .55, .42), vec3(.42, .5, .5), dice.x); if (l == t.z && abs(h.x - size.x * (.3 + .4 * dice.y)) < .5 && h.y < 2.1) c *= .3;   // a door or a wardrobe at the back
    c *= .32 * exp(-h.z * .55) * (.6 + .4 * smoothstep(0., .5, min(h.x, size.x - h.x)));
    float open = mix(.04, .2, dice.z), side = abs(f.x - .5), fold = .68 + .16 * sin(at.x * 173. + 2.6 * sin(at.x * 41.)) + .1 * sin(at.x * 397. + f.y * 2.); if (dice.w > .45 && id.y >= 0.) c = mix(c, mix(vec3(.3, .28, .23), vec3(.24, .18, .13), dice.y) * fold * (.75 + .4 * f.y), smoothstep(open, open + .006, side) * .9);
    return c;
  }
  // How much of the sky Emma hides from this point: three balls, solved exactly.
  float bodyShade(vec3 p, vec3 n) {
    float open = 1.;
    for (int i = 0; i < 3; i++) { vec3 d = uBody[i].xyz - p; float l = dot(d, d), r = uBody[i].w; open *= 1. - clamp(dot(n, d) / sqrt(l) * r * r / l, 0., .85) * (1. - smoothstep(6., 12., l)); }
    return open;
  }
`;

interface Options { crust: number; mean: string; punch: number; key: string; baked: boolean; stone: boolean; leaf: boolean; thin: number; micro: boolean }

function patch(m: THREE.MeshStandardMaterial, o: Options) {
  m.defines = { ...m.defines, ...(o.baked ? { BAKED_MAP: '' } : {}) };
  m.customProgramCacheKey = () => JSON.stringify(o);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vFace; uniform float uTime;
      #ifdef BAKED_MAP
        attribute vec2 lmuv; varying vec2 vLm;
      #else
        attribute vec4 baked; varying vec4 vBaked;
      #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.leaf ? 'transformed += vec3(sin(uTime * 1.3 + position.x * 2. + position.y), .4 * sin(uTime * 1.9 + position.z * 3.), cos(uTime * 1.1 + position.z * 2.)) * .012 * smoothstep(1.5, 3.5, position.y);' : ''}
      vAt = transformed; vFace = normal;
      #ifdef BAKED_MAP
        vLm = lmuv;
      #else
        vBaked = baked;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON).replace('#include <map_fragment>', `#include <map_fragment>
      vec3 up = normalize(vFace); vec4 store; vec3 dirt = vec3(1., 0., 0.);
      #ifdef BAKED_MAP
        store = vec4(texture2D(uLight, vLm).rgb, texture2D(uSun, vLm).r); dirt = texture2D(uDirt, vLm).rgb;
      #else
        store = vBaked;
      #endif
      float wet = 0.;
      ${o.stone ? `
      {
        float along = abs(up.x) > abs(up.z) ? vAt.z : vAt.x;
        vec2 wall = abs(up.y) > .7 ? vAt.xz : vec2(along, vAt.y);
        vec4 wide = texture2D(uNoise, wall * .031), mid = texture2D(uNoise, wall * .17 + .3), fine = texture2D(uNoise, wall * .9);
        vec3 c = ${o.mean} * pow(max(diffuseColor.rgb, .001) / ${o.mean}, vec3(${o.punch.toFixed(2)}));      // more difference from block to block than the scan has
        // Quarry beds differ a little: warm, cool, pale and dark patches break the repeats of the scan.
        c *= mix(vec3(1.), mix(vec3(.9, .885, .87), vec3(1.08, 1.065, 1.04), wide.r) * mix(vec3(1.02, 1., .97), vec3(.98, 1., 1.03), mid.g), uAge);
        float high = smoothstep(2., 5., vAt.y), side = 1. - smoothstep(.45, .8, abs(up.y));
        float runs = smoothstep(.4, .72, texture2D(uNoise, vec2(along * .23, vAt.y * .011)).r * .74 + texture2D(uNoise, vec2(along * .83, vAt.y * .024)).g * .26) * smoothstep(.25, .7, wide.a);
        float ledge = smoothstep(.3, .85, dirt.g) * side * runs * mix(.45, 1., smoothstep(.3, .6, fine.r));                         // black runs under the cornices
        float lichen = smoothstep(.5, .85, up.y) * high * smoothstep(.3, .62, mid.b * .6 + fine.r * .4);  // crust on ledges the rain reaches
        float crust = high * side * smoothstep(.52, .74, wide.b * .4 + mid.r * .32 + fine.g * .28) * .16;
        float lip = smoothstep(.12, .4, dirt.b) * (1. - smoothstep(.62, .85, dirt.b)) * high * side * smoothstep(.3, .56, mid.r * .5 + fine.a * .5);   // black crust along the top edge of cornices
        float seam = (1. - smoothstep(.1, .55, dirt.r)) * .5;
        float foot = (1. - smoothstep(.05, 1.3 + mid.a, vAt.y)) * side * .42 * (.5 + mid.r);
        float grime = clamp(lip * ${o.crust.toFixed(2)} + ledge * .5 + lichen * .72 + crust + seam * (.4 + .6 * fine.g) + foot, 0., .86) * uAge;
        c = mix(c, c * vec3(.2, .185, .17) + vec3(.006, .005, .004), grime);
        ${o.key === 'paving' ? `
        float worn = smoothstep(.35, .7, wide.g), spots = smoothstep(.72, .8, fine.b) * smoothstep(.5, .7, mid.g);
        c *= mix(1., mix(.8, 1.1, worn) * (1. - .45 * spots), uAge); wet = worn;` : ''}
        diffuseColor.rgb = min(c, .92);
      }` : ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${o.key === 'paving' ? 'roughnessFactor = clamp(roughnessFactor * mix(1.05, .74, wet), .2, 1.);' : ''}
      ${o.leaf ? 'roughnessFactor = .42;' : ''}`).replace('#include <normal_fragment_maps>', `
      vec3 flatN = normal;
      #include <normal_fragment_maps>
      ${o.leaf ? 'normal = normalize(mix(normal, normalize((viewMatrix * vec4(up, 0.)).xyz), .35));' : 'normal = normalize(mix(flatN, normal, uRelief));'}`).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= mix(1., smoothstep(.02, .98, store.a), uShade);'))
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        vec3 there = mix(vec3(uOpen), sq(store.rgb) * uEmax, uBake);
        // The stored light belongs to the flat wall. Most of it comes from above, so relief that looks up gets more.
        vec3 sky = normalize((viewMatrix * vec4(0., 1., .15, 0.)).xyz);
        there *= clamp(1. + .75 * dot(normal - flatN, sky), .35, 1.7) * bodyShade(vAt, up);
        ${o.micro ? 'there *= mix(1., texture2D(roughnessMap, vRoughnessMapUv).r, .8 * uRelief);' : ''}
        irradiance = there; iblIrradiance = vec3(0.);
        radiance *= mix(1., clamp(dot(there, vec3(.33)) / uOpen * 1.15, 0., 1.), ${o.key === 'glass' ? '.25' : '.9'});     // no sky reflected in dark corners
      }`).replace('#include <opaque_fragment>', `
      ${o.thin ? `
      { // light through leaves and cloth
        vec3 v = normalize(vViewPosition), l = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); float back = max(0., -dot(normal, l) * (dot(normal, v) > 0. ? 1. : -1.)), glow = ${o.leaf ? '.35 + 1.2 * pow(max(0., -dot(v, l)), 3.)' : '1.'};
        outgoingLight += diffuseColor.rgb * ${o.leaf ? 'vec3(1.5, 1.7, .45)' : 'vec3(1., .93, .78)'} * uSunE * store.a * ${o.thin.toFixed(2)} * back * glow / 3.14159;
      }` : ''}
      ${o.key === 'glass' ? 'vec3 eye = normalize(vAt - cameraPosition); outgoingLight += room(vAt, up, eye) * uOpen * .32 * (1. - .04 - .96 * pow(1. - abs(dot(eye, up)), 5.));' : ''}
      #include <opaque_fragment>`);
  };
}

export async function makeMaterials(head: Head, names: Iterable<string>, tex: Textures, dial: THREE.Texture) {
  const out = new Map<string, THREE.MeshStandardMaterial>();
  await Promise.all([...new Set(names)].map(async id => {
    const [kind, ...rest] = id.split('|'), name = rest.join('|'), look = head.looks[name], stone = isStone(name), leaf = name === 'leaf';
    const m = new THREE.MeshStandardMaterial({ roughness: look.rough ?? 1, metalness: look.metal ?? 0 });
    if (look.src) {
      const [c, n, r] = await Promise.all([tex.get(`${look.src}-c`, { srgb: true, repeat: true }), tex.get(`${look.src}-n`, { repeat: true }), tex.get(`${look.src}-r`, { repeat: true })]);
      m.map = c; m.normalMap = n; m.roughnessMap = r; m.roughness = name === 'paving' ? 0.95 : 1; m.normalScale.setScalar(name === 'wall' ? 1.15 : name === 'paving' ? 1.25 : 1);
      if (name.startsWith('prop:')) { m.metalnessMap = r; m.metalness = 1; }
    }
    if (leaf) { m.map = await tex.get('leaf', { whole: true, srgb: true }); m.map.colorSpace = THREE.NoColorSpace; m.map.needsUpdate = true; m.alphaTest = 0.42; m.alphaToCoverage = true; m.side = THREE.DoubleSide; }
    else if (name === 'dial') m.map = dial;
    else m.color.setRGB(...look.tint);
    if (name === 'canvas') m.side = THREE.DoubleSide;
    m.envMapIntensity = name === 'glass' ? 1.25 : 1;
    const mean = look.mean ?? [0.5, 0.5, 0.5]; patch(m, { crust: name === 'trim' || name === 'white' ? 0.68 : 0.14, mean: `vec3(${mean.map(v => v.toFixed(4)).join(', ')})`, punch: name === 'wall' ? 1.2 : name === 'paving' ? 1.3 : 1.15, key: name === 'paving' || name === 'glass' ? name : '', baked: kind === 'lm', stone, leaf, thin: leaf ? 0.55 : name === 'canvas' ? 0.5 : 0, micro: !!look.src });
    if (leaf) { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = sampledDiffuseColor.rgb * sampledDiffuseColor.rgb * diffuse;'); prev.call(m, s, r); }; }
    out.set(id, m);
  }));
  return out;
}

/** Emma stands in the same light: shaded by the buildings, lit by the picture of the square around. */
export function dressHero(root: THREE.Object3D) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshStandardMaterial, before = m.onBeforeCompile;
    for (const t of [m.map]) if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; }
    m.customProgramCacheKey = () => 'hero' + before.toString().length;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r); Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAt; uniform sampler2D uSunMap; uniform mat4 uSunVP; uniform float uShade;
        float sunHere() { vec4 q = uSunVP * vec4(vAt, 1.); vec3 p = q.xyz * .5 + .5; float lit = 0.; for (int i = 0; i < 9; i++) lit += step(p.z - .0009, texture2D(uSunMap, p.xy + (vec2(float(i % 3), float(i / 3)) - 1.) * .0007).r); return mix(1., lit / 9., uShade); }`)
        .replace('totalEmissiveRadiance += diffuseColor.rgb * vec3(.24, .16, .13);', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.2, .11, .08);')
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sunHere();'));
    };
    m.needsUpdate = true;
  });
}
