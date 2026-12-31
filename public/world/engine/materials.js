// The materials of the scenery and of the ground.
"use strict";

// ---------- materials ----------
const U = {
  ...landscape.textures,
  // Malta lies 40 km from zero, where a 32-bit number has steps of 4 mm. Patterns count from here instead (see setOrigin).
  uOrigin: { value: new THREE.Vector2() },
  uCloudTint: { value: new THREE.Color() },
  uWake: { value: new THREE.Vector3() },
  uDetail: { value: 1 },
  uTime: { value: 0 },
  uSwell: { value: 1 }, // height of the waves, 0 to 1 (engine/sea.js)
  uWaterline: { value: -1e4 }, // while the water copies the picture: what lies below this height is written with alpha 0
  uNight: { value: 0 },
  uDay: { value: 1 },
  uSplat: { value: null },
  uBox: { value: new THREE.Vector4(BOUND.x0, BOUND.z0, BOUND.w, BOUND.d) },
  uDeep: { value: new THREE.Color() },
  uShallow: { value: new THREE.Color() },
  uSkyTop: { value: new THREE.Color() },
  uSkyLow: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0, 1, 0) },
  uAir: { value: new THREE.Vector3() },
  uSunCol: { value: new THREE.Color() },
  // The weather (engine/weather.js). x: how closed the sky is, y: how wet the ground is, z: rain, w: how dark cloud shadows are
  uWeather: { value: new THREE.Vector4() },
  uDrift: { value: new THREE.Vector2() }, // how far the clouds have moved, in metres
  uClouds: { value: null },
};
const VERT = `attribute vec4 col; attribute vec4 lit; uniform float uTime; uniform vec2 uOrigin; varying vec4 vC; varying vec3 vL; varying vec4 vSurface;\n`;
const VERT_MAIN = `vC = vec4(pow(col.rgb, vec3(2.2)), col.a); vL = lit.rgb;
  vec3 wp = mat3(modelMatrix) * position + vec3(modelMatrix[3].x - uOrigin.x, modelMatrix[3].y, modelMatrix[3].z - uOrigin.y);
  float kind = floor(col.a * 255. + .5);
  bool pane = kind >= 40. && kind <= 47. || kind >= 96. && kind <= 103.;
  bool still = pane || kind == 12.;                    // glass and roofs: the last byte is a number, not how far it sways
  vSurface = vec4(wp, still ? -lit.a : lit.a);
  float sw = still ? 0. : lit.a;
  if (sw > .8784) vSurface.w = 0.; // a hull is no leaf
  if (sw > 0.) transformed += windAndWater(wp + vec3(uOrigin.x, 0., uOrigin.y), sw) / max(.00001, length(modelMatrix[0].xyz));`;
const FRAG = `uniform float uNight, uTime; varying vec4 vC; varying vec3 vL; varying vec4 vSurface;\n`;
// The patches of open ground in Malta, the same near and far (malta/far-city.js): 0 is bare stone and straw, 1 green scrub.
// p counts from uOrigin; macro and mottle are the noise at 4 m and at 60 cm.
const SCRUB = `
  float h21(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float sn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y);
  }
  float scrubBeds(vec2 p, float macro) { return sn(p * .155 + .23 * macro); }
  float scrubAt(float beds, float macro, float mottle) {
    return .2 + .6 * smoothstep(.34, .72, beds + .34 * (macro - .5) + .2 * (mottle - .5));
  }\n`;
const FRAG_GLOW = `float ph = fract(uTime * .4 + (vC.a - .627) * 3.2), gl = vC.a > .97 ? 1.15 : vC.a > .6 ? 1.15 * smoothstep(0., .06, ph) * (1. - smoothstep(.42, .48, ph)) : vC.a > .45 ? .55 : vC.a > .2 ? uNight * .62 : 0.; totalEmissiveRadiance += diffuseColor.rgb * (gl + vL * max(uNight, .3) * 1.35);`;
function worldMaterial(extra) {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader =
      VERT +
      WAVES +
      MOTION +
      s.vertexShader .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT_MAIN);
    s.fragmentShader = FRAG + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vC.rgb;");
    // A thin leaf scatters warm light towards the viewer when backlit.
    s.fragmentShader =
      "uniform vec3 uSun, uSunCol; uniform float uDetail;\n" +
      islandSurfaces.relief +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
        ${FRAG_GLOW}
        if (vSurface.w > .02) {
          vec3 sun = mat3(viewMatrix) * uSun;
          float through = max(0., dot(-sun, normal) * .75 + .25);
          float phase = pow(max(0., dot(-sun, normalize(vViewPosition))), 4.);
          float thin = smoothstep(.02, .34, vSurface.w);
          totalEmissiveRadiance += sqrt(diffuseColor.rgb) * uSunCol * vec3(1., .91, .62)
            * thin * through * (.085 + .45 * phase) * (1. - .85 * uNight);
        }`,
      );
    if (extra) extra(s);
    if (!s.instancing && (!extra || s.uniforms.uHole)) islandSurfaces.solids(s);
    islandDaylight.light(s);
  };
  m.customProgramCacheKey = () => (extra ? "world-" + m.id : "world");
  return m;
}
const MAT = worldMaterial();
// the ground reads a small map of the island (paths, coast, paving) so paths have clean curved edges on a coarse mesh
const MAT_GROUND = worldMaterial(function ground(s) {
  s.vertexShader = s.vertexShader
    .replace("varying vec3 vL;", "varying vec3 vL; varying vec3 vW; attribute vec4 lie; varying vec2 vLie, vQ;")
    .replace("vL = lit.rgb;", "vL = lit.rgb; vLie = lie.xy; vQ = position.xz; vW = (modelMatrix * vec4(position, 1.)).xyz;");
  s.fragmentShader =
    landscape.terrain +
    `uniform sampler2D uSplat, uGrain;
  uniform vec2 uOrigin;
  uniform vec3 uSkyLow, uSkyTop;
  uniform sampler2D uStreetShade, uMirror, uSlabs, uSlabsN, uRoofs;
  uniform float uSlabsReady, uSlabsNReady, uWaterline;
  uniform mat4 uMirrorVP;
  uniform float uShadowReach, uMirrorOn;
  uniform vec4 uBox, uWeather; varying vec3 vW; varying vec2 vLie, vQ;
  ${SCRUB}
  ${islandSurfaces.street}
  ${landscape.rings}
  vec2 h22(vec2 p){ return vec2(h21(p + 3.7), h21(p + 19.1)); }
  // Years of repairs: trenches filled with newer asphalt, sealed joints,
  // crazed areas, oil under parked cars and grit rubbed smooth by tyres.
  float gRoadGloss = 0.;
  vec3 roadWear(vec3 tar, vec2 p, float dist) {
    tar *= vec3(1.42, 1.38, 1.3);             // sun-bleached limestone asphalt
    float near = 1. - smoothstep(14., 46., dist), px = fwidth(p.x) + fwidth(p.y);
    vec2 q = mat2(.94, .342, -.342, .94) * p;
    for (int i = 0; i < 2; i++) {
      vec2 size = i == 0 ? vec2(11.7, 8.3) : vec2(6.1, 14.9), id = floor(q / size + float(i) * .37), f = (fract(q / size + float(i) * .37) - .5) * size;
      vec2 r = h22(id + float(i) * 51.), half_ = i == 0 ? vec2(.45 + 1.9 * r.x, .3 + .8 * r.y) : vec2(.24 + .3 * r.x, 2. + 4. * r.y);
      vec2 d = abs(f - (r - .5) * 3.) - half_ + .05 * (sn(p * 3.1) - .5); float e = max(d.x, d.y), has = step(.5, h21(id + 8.3));
      float inside = has * (1. - smoothstep(-.02 - px, .02 + px, e)), seal = has * (1. - smoothstep(.02, .05 + px, abs(e))) * near;
      tar = mix(tar, r.y < .55 ? tar * .56 : tar * 1.34, inside * (.62 + .3 * sn(p * 2.7))); tar *= 1. - .58 * seal; gRoadGloss += seal * .3;
    }
    if (near > .01) {
      vec2 c = p * 2.9 + .55 * vec2(sn(p * 2.3), sn(p * 2.3 + 40.)), i = floor(c), f = c - i; float a = 9., b = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), g = o + h22(i + o) - f; float l = dot(g, g); if (l < a) { b = a; a = l; } else b = min(b, l); }
      float worn = smoothstep(.57, .72, sn(p * .13 + 9.) * .7 + sn(p * .37) * .3) * smoothstep(.36, .62, sn(p * 1.7 + 60.)), crack = (1. - smoothstep(.004, .016 + px * 1.6, sqrt(b) - sqrt(a))) * worn * min(1., .02 / (px + .004));
      tar *= 1. - .55 * crack * near;
      vec2 spot = floor(p * .42), s2 = fract(p * .42) - .5 - (h22(spot + 5.) - .5) * .7;
      float oil = step(.62, h21(spot + 2.)) * (1. - smoothstep(.02, .17, length(s2) + .1 * (sn(p * 5.) - .5)));
      tar *= 1. - .42 * oil * near; gRoadGloss += oil * .25;
      vec2 fine = p * .83;
      float grit = LAND(uLandColor, landUV(fine, vec2(1., 0.)), fine).g;
      tar *= 1. + clamp((grit - .42) * 1.7, -.4, .5) * (1. - smoothstep(.006, .03, px));
    }
    float dust = smoothstep(.45, .8, sn(p * .09 + 31.)); return mix(tar, tar * 1.25 + vec3(.014, .011, .007), dust * .5);
  }\n` +
    s.fragmentShader
      .replace(
        "diffuseColor.rgb *= vC.rgb;",
        `
    vec4 sp = texture2D(uSplat, (vW.xz - uBox.xy) / uBox.zw);
    vec2 pos = vW.xz;                         // for the maps; vQ, the same place counted from uOrigin, for every pattern
    if (pos.x > 700. && pos.x < 8000.) sp = vec4(0.,1.,0.,1.);
    float macro = sn(vQ * .24), mottle = sn(vQ * 1.5);
    float wob = (.14 * (mottle - .5) + .08 * (sn(vQ * 8.) - .5)) * (1. - step(.25, sp.b));
    float width = mix(.075, .012, step(.25, sp.b));
    float on = smoothstep(.5 - width, .5 + width, sp.r + wob);
    float paving = on * smoothstep(.24, .48, sp.b);
    // Keep the asphalt continuous under vehicles and markings, including distant chunks.
    vec2 block = abs(pos) - vec2(${CITY_RING.rx.toFixed(1)}, ${CITY_RING.rz.toFixed(1)});
    float laneEdge = abs(max(block.x, block.y)) - ${CITY_RING.width / 2};
    float ring = 1. - smoothstep(-.04, .04, laneEdge);
    float road = max(ring, smoothstep(.68, .92, sp.b));
    float beach = 1. - smoothstep(.18, .82, vW.y + .19 * (mottle - .5));
    // Match the two terrain axes across path boundaries. Derivatives are
    // evaluated before selecting a material, even at the road's outer edge.
    vec2 drift = vec2(macro, sn(vQ * .3 + 21.)) * .26;
    vec2 field = (vQ + drift) * .38;
    vec2 footway = (vQ + drift) * .32;
    vec2 street = vQ * .115;
    vec2 grassUV = landUV(field, vec2(0., 1.));
    vec2 sandUV = landUV(field, vec2(1., 1.));
    vec2 soilUV = landUV(footway, vec2(0., 0.));
    vec2 roadUV = landUV(street, vec2(1., 0.));
    vec3 grass = LAND(uLandColor, grassUV, field).rgb;
    vec3 sand = LAND(uLandColor, sandUV, field).rgb;
    vec3 soil = LAND(uLandColor, soilUV, footway).rgb;
    vec3 asphalt = LAND(uLandColor, roadUV, street).rgb;
    vec3 gc = vC.rgb * (.84 + .17 * macro + .16 * mottle);
    // Iron-rich red sand at Ramla and ochre on the two western beaches.
    if (pos.x > 8000.) {
      float red = 1. - smoothstep(133.,222.,length(pos-vec2(22056.,4135.)));
      float ochre = 1. - smoothstep(90.,208.,min(length(pos-vec2(27478.,18541.)),length(pos-vec2(27464.,18948.))));
      float shore = max(red,ochre) * (1. - smoothstep(1.,4.,vW.y));
      beach = max(shore,beach);
      gc = mix(gc,mix(vec3(.79,.49,.217),vec3(.66,.281,.104),red)*(.81+.28*mottle),shore);
    }
    if(pos.x>8000.) {
      // Split dry exposed ground into weathered stone, sage scrub and ochre
      // soil. Preserve the authored sand colours on the low beach shelves.
      float beds=scrubBeds(vQ,macro);
      float herb=scrubAt(beds,macro,mottle);
      vec3 tint=mix(vec3(.92,.89,.94),vec3(.39,.53,.58),herb);
      // The land-use mask distinguishes gardens from maquis and cropped land.
      float garden=smoothstep(.2,.37,sp.g)*(1.-smoothstep(.48,.6,sp.g));
      float brush=smoothstep(.5,.67,sp.g)*(1.-smoothstep(.76,.83,sp.g));
      tint=mix(tint,vec3(.27,.49,.35),garden);
      tint=mix(tint,mix(vec3(.54,.48,.45),vec3(.19,.32,.23),herb),brush);
      float axis=(sp.g*255.-220.)*.08976;
      float row=dot(vQ,vec2(-sin(axis),cos(axis)))*1.19+.05*mottle;
      float furrow=.5+.5*cos(6.283*row)*(1.-smoothstep(.12,.6,fwidth(row)));
      // Red tells the plots of a field apart (malta/atlas.js): sown, ploughed, or stubble.
      float sown=1.-smoothstep(.36,.4,sp.r*4.25), straw=smoothstep(.72,.77,sp.r*4.25);
      float crop=smoothstep(.2,.8,beds*.34+furrow*.44+.14*(mottle-.5)+.46*sown-.16);
      vec3 earth=mix(vec3(.8,.56,.46),vec3(.93,.76,.58),straw);
      tint=mix(tint,mix(earth,vec3(.28,.46,.25),crop),smoothstep(.83,.86,sp.g));
      float planted=max(garden,smoothstep(.83,.86,sp.g))*smoothstep(.5,1.1,vW.y);
      gc*=mix(vec3(1.),tint,max(planted,smoothstep(1.8,5.5,vW.y)));
      float cliff=1.-smoothstep(78.,132.,length(pos-vec2(30543.,27429.)));
      gc*=mix(vec3(1.),mix(vec3(.31,.44,.36),vec3(.74,.58,.56),herb),cliff);
    }
    vec3 dirt = vec3(.31, .177, .091);
    vec3 tar = vec3(.066, .063, .069);
    float visible = uLandColorReady * (1. - smoothstep(26., 70., vViewPosition.z));
    // Keep worn paths dusty, and let the field colours show through the grass.
    gc *= mix(vec3(1.), mix(grass * grass * vec3(4.2, 3.48, 5.5),
        sand * sand * vec3(2.72, 3.03, 3.78), beach), visible * .84);
    if (pos.x > 8000.) {
      // Dry straw, dust and pale sand. Only Ramla keeps its red.
      float keep = mix(.62, .9, 1. - smoothstep(133., 222., length(pos - vec2(22056., 4135.))));
      gc = mix(vec3(dot(gc, vec3(.3, .59, .11))), gc, keep) * vec3(1.03, 1.08, .94);
    }
    dirt = mix(dirt, soil * soil * vec3(.91, .77, .66), visible * .94);
    tar = mix(tar, asphalt * asphalt * vec3(.37, .39, .34), visible);
    vec2 cell = vQ * .9, tl = abs(fract(cell) - .5);
    float joint = smoothstep(.486, .5, max(tl.x, tl.y)) * (1. - smoothstep(8., 21., vViewPosition.z));
    vec3 stone = vec3(.246, .229, .204) * (1. - .37 * joint) * (.87 + .24 * h21(floor(cell)));
    stone *= mix(1., .12 + 2.14 * asphalt.g, visible);
    vec2 slabUV = mat2(.789,.614,-.614,.789) * vQ / 3.6;
    if (pos.x > 8000. && uSlabsReady > .5) {
      vec3 scanned = texture2D(uSlabs, slabUV).rgb;
      stone = scanned * scanned * vec3(1.36,1.41,1.5);
      stone *= .76 + .23 * sn(vQ * .45) + .13 * macro;
      // Rose concrete on mixed residential pavements. The joints and the
      // occasional replacement unit are independent of the underlying scan.
      if(sp.g>.24 && paving>.5 && road<.1) {
        vec2 cell=slabUV*vec2(14.,26.);
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 edge=abs(fract(cell)-.5);
        float wear=1.-smoothstep(4.,13.,vViewPosition.z);
        float gap=smoothstep(.436,.495,max(edge.x,edge.y))*wear;
        float tint=h21(floor(cell));
        stone*=mix(vec3(.76,.42,.42),vec3(.81,.73,.67),smoothstep(.9,.97,tint));
        stone*=.9+.19*tint-.31*gap;
      }
      // Darker small-jointed pavers on roads mapped as setts. They take the
      // lower code, so a blended edge can never pass through the rose one. Their
      // extra blue keeps the edge between rose and pale slabs from passing for setts.
      if (sp.g>.13 && sp.g<.24 && sp.b>.57 && paving>.5 && road<.1) {
        vec2 blockUV=slabUV*vec2(12.,19.);
        blockUV.x+=mod(floor(blockUV.y),2.)*.5;
        float paver=max(abs(fract(blockUV.x)-.5),abs(fract(blockUV.y)-.5));
        float joint=smoothstep(.436,.493,paver)*(1.-smoothstep(6.,16.,vViewPosition.z));
        stone*=vec3(.42,.46,.5)*(.82+.32*h21(floor(blockUV))-.37*joint);
      }
    }
    if (pos.x>8000. && visible>.01 && road>.01) {
      // Aggregate, infill seams and patched asphalt vary independently of
      // the underlying seamless texture. Filter hairline cracks at distance.
      float grit=sn(vQ*37.);
      float split=abs(sn(vQ*vec2(.71,.57)+mottle*.15)+.031*grit-.497);
      float seam=(1.-smoothstep(.002,.008+fwidth(split),split))*smoothstep(.43,.68,macro);
      float old=smoothstep(.39,.71,sn(vQ*.68)+.13*(grit-.5));
      tar*=1.+visible*(.21*old+.32*(grit-.48)-.36*seam);
      // Sun-bleached aggregate and irregular bands of newer asphalt.
      float repair=smoothstep(.56,.59,sn(vQ*.23+.06*mottle)+.012*grit);
      tar=mix(tar,vec3(.175,.171,.163),.28*visible)*(1.-.19*repair*visible);
      tar=roadWear(tar,vQ,length(vViewPosition));
    }
    // Pjazza Tritoni: rows of travertine slabs. Their direction changes at a grey border around the fountain.
    vec2 square = vQ + (uOrigin - vec2(42316.5, 22686.));
    if (abs(square.x) < 78. && square.y > -84. && square.y < 182. && paving > .01 && road < .5 && sp.g < .1) {
      vec2 out2 = abs(square) - vec2(31.5, 31.);
      float border = max(out2.x, out2.y);
      vec2 along = border < 0. ? mat2(.67, .742, -.742, .67) * square : out2.x > out2.y ? square : square.yx;
      float row = floor(along.y / .62), slabLong = 1.05 + .7 * h21(vec2(row, 3.));
      float at = along.x / slabLong + h21(vec2(row, 17.));
      vec2 rim = vec2(abs(fract(at) - .5) * slabLong - .5 * slabLong, abs(fract(along.y / .62) - .5) * .62 - .31);
      vec2 one = vec2(floor(at), row);
      float tone = h21(one), kind = h21(one + 41.), far = length(vViewPosition);
      vec3 trav = mix(vec3(.47, .385, .29), vec3(.4, .3, .235), smoothstep(.55, .95, kind));      // honey, some of it rose
      trav = mix(trav, vec3(.36, .335, .3), smoothstep(.72, .78, tone));                         // and grey
      trav *= .8 + .34 * tone;
      // Veins run along a slab. Foot traffic and rain leave darker clouds across several.
      float vein = sn(vec2(at * 2.3 + 9. * tone, along.y * 21.)) - .5;
      trav *= 1. + .2 * vein * (1. - smoothstep(5., 26., far));
      trav *= .8 + .32 * smoothstep(.2, .8, sn(vQ * .33 + 5.)) + .12 * (mottle - .5);
      float gap = smoothstep(-.014, -.004, max(rim.x, rim.y)) * (1. - smoothstep(9., 34., far));
      trav *= 1. - .5 * gap;
      float band = 1. - smoothstep(.46, .5, abs(border));
      trav = mix(trav, vec3(.3, .275, .245) * (.85 + .25 * tone), .8 * band);
      stone = trav * mix(1., .72 + .55 * asphalt.g, visible);
    }
    // Floriana, in the measures of its long axis (malta/valletta/floriana.js): pale slabs on the promenade and in the garden,
    // and on the granaries the worn old flagstones, uneven, with open joints.
    vec2 mall = vQ + (uOrigin - vec2(42146.2, 22831.75));
    if (mall.x > -262. && mall.x < 100. && mall.y > -132. && mall.y < 200. && square.x < -78. && paving > .01 && road < .5 && sp.g < .1) {
      vec2 along = vec2(dot(mall, vec2(-.7685, .6398)), dot(mall, vec2(.6398, .7685)));
      bool pits = along.x > 8. && along.x < 205. && along.y > 21. && along.y < 84. || along.x > 48. && along.x < 132. && along.y > 88. && along.y < 157.;
      if (pits || abs(along.y) < 16.4) {
        float far = length(vViewPosition), deep = pits ? .43 : .4;
        if (pits) along += .11 * (vec2(sn(vQ * .9), sn(vQ * .9 + 31.)) - .5) + .05 * (vec2(sn(vQ * 3.1), sn(vQ * 3.1 + 11.)) - .5);
        float row = floor(along.y / deep), slabLong = pits ? .46 + .5 * h21(vec2(row, 5.)) : .62 + .3 * h21(vec2(row, 7.));
        float at = along.x / slabLong + h21(vec2(row, 23.));
        vec2 one = vec2(floor(at), row), rim = vec2((abs(fract(at) - .5) - .5) * slabLong, (abs(fract(along.y / deep) - .5) - .5) * deep);
        float tone = h21(one), kind = h21(one + 53.), broad = pits ? .026 : .012;
        float gap = smoothstep(-broad, -.3 * broad, max(rim.x, rim.y)) * (1. - smoothstep(pits ? 14. : 9., pits ? 46. : 30., far));
        vec3 flag = pits ? mix(vec3(.43, .385, .3), vec3(.335, .315, .27), smoothstep(.45, .9, kind)) : mix(vec3(.5, .42, .325), vec3(.44, .345, .27), smoothstep(.5, .9, kind));
        flag *= (pits ? .74 : .84) + (pits ? .38 : .24) * tone;
        // Lichen and rain on the old stone, in clouds that ignore the joints.
        flag *= .78 + .36 * smoothstep(.15, .85, sn(vQ * .27 + 3.)) + (pits ? .3 : .12) * (mottle - .5);
        if (pits) flag *= 1. - .22 * smoothstep(.55, .8, sn(vQ * 5.3)) * (1. - smoothstep(6., 26., far));
        flag = mix(flag, pits ? vec3(.13, .12, .075) : vec3(.2, .175, .14), (pits ? .72 : .5) * gap);
        stone = flag * mix(1., .72 + .55 * asphalt.g, visible);
      }
    }
    // Dark paving and intersecting pale bands along Republic Street.
    if (pos.x > 42404. && pos.x < 42844. && paving > .01 && road < .5) {
      vec2 a = pos - vec2(42639.,22444.);
      vec2 lane = vec2(dot(a,vec2(.795,-.607)),dot(a,vec2(.607,.795)));
      if (abs(lane.y) < 4.6) {
        vec2 band = abs(fract(vec2(lane.x+lane.y,lane.x-lane.y)/8.)-.5);
        stone *= mix(.36,1.67,1.-smoothstep(.021,.042,min(band.x,band.y)));
      }
    }
    float edge = smoothstep(.5, .52, sp.r) * (1. - smoothstep(.56, .58, sp.r)) * step(.25, sp.b);
    vec3 pavingColor = mix(mix(stone, tar, road), vec3(.38, .35, .31), edge);
    gc = mix(gc, mix(dirt, pavingColor, smoothstep(.24, .48, sp.b)), on);
    gc *= .86 + .2 * macro + .08 * mottle;
    float detail = uDetail * (1. - smoothstep(9., 27., vViewPosition.z));
    vec3 grain = uDetail > .5 ? texture2D(uGrain, vQ * .32).rgb - .5 : vec3(0.);
    vec2 gradients = vec2(0.);
    if (detail > .001 && uLandNormalReady > .5) {
      vec2 fieldSlope = mix(reliefAt(grassUV, field), reliefAt(sandUV, field), beach);
      gradients = mix(fieldSlope, reliefAt(soilUV, footway), on);
      gradients = mix(gradients, reliefAt(roadUV, street) * .54, paving);
    }
    float pools = smoothstep(.44, .64, macro * .58 + mottle * .26 + asphalt.r * .16);
    // The streets of the island shine after dark as if it had rained. In Malta they are dry.
    float wet = paving * road * (.22 + .78 * uNight) * (.2 + .8 * pools), puddle = 0.;
    if (pos.x > 8000.) {
      // Rain darkens everything and stands in the hollows of level ground. Dry puddles shrink to their middle.
      float level = smoothstep(.985, .9985, sqrt(max(.01, 1. - dot(vLie, vLie))));
      float hollow = .62 * sn(vQ * .31 + 7.) + .38 * sn(vQ * 1.27);
      puddle = level * mix(.35, 1., paving) * smoothstep(1.12 - .62 * uWeather.y, 1.19 - .62 * uWeather.y, hollow) * step(.001, uWeather.y);
      wet = uWeather.y * mix(.3, .62, paving) + .38 * puddle;
    }
    float shore = 1. - smoothstep(-.4, .08, vW.y + .09 * mottle);
    gc *= 1. - .33 * shore - (pos.x > 8000. ? .5 * uWeather.y * (1. - .35 * puddle) : .26 * wet);
    float rough = clamp(.92 - .24 * paving - gRoadGloss * road - .54 * wet - .42 * shore + .16 * grain.b * detail, .16, 1.);
    float shade = 1. - texture2D(uStreetShade, (pos - uBox.xy) / uBox.zw).r;
    float beyond = smoothstep(uShadowReach * .85, uShadowReach + .01, length(vViewPosition));
    if (pos.x > 700.) shade = 0.;
    if (pos.x > 8000.) {
      // Rock faces need vertical texture coordinates. A horizontal surface
      // map stretches the shallows up the walls of narrow inlets.
      vec3 slopeNormal=vec3(vLie.x,sqrt(max(.01,1.-dot(vLie,vLie))),vLie.y);
      // No paving clings to a cliff: where it runs over an edge, bare rock shows below.
      float wall=(1.-smoothstep(.39,.82,abs(slopeNormal.y)))
        *smoothstep(-.25,.55,vW.y)*(1.-paving*smoothstep(.55,.72,abs(slopeNormal.y)));
      float legible=1.-smoothstep(.14,.5,fwidth(vW.y));
      if(wall>.001) {
        float drift=sn(vQ*.036+vW.y*.012);
        float layer=vW.y*.68+.84*drift+.22*macro+.085*mottle;
        float stripe=smoothstep(.71,.97,fract(layer))*legible;
        float side=abs(slopeNormal.x)>.71?vQ.y:vQ.x;
        vec2 face=vec2(side*.16,vW.y*.24);
        float chalk=.68+.29*sn(face*6.)+.36*sn(face*1.6)-.17*stripe;
        gc=mix(gc,vec3(.51,.367,.222)*chalk,wall);
      }
      // Wall-foot contact and broad shade from the neighbouring blocks.
      vec2 uv=(pos-uBox.xy)/uBox.zw;
      float cover=0.;
      for(int j=0;j<4;j++) {
        vec2 axis=vec2(j==0?1.:j==1?-1.:0.,j==2?1.:j==3?-1.:0.);
        float closeWall=texture2D(uRoofs,uv+axis*.0022).r * 318.75;
        float highWall=texture2D(uRoofs,uv+axis*.012).r * 318.75;
        cover+=smoothstep(0.,3.,closeWall-vW.y)*.57 + smoothstep(1.,11.,highWall-vW.y)*.21;
      }
      gc *= max(.36,1.-cover*.57);
      // Darken the roadside channel around the transition to stone.
      gc *= 1.-.38*smoothstep(.52,.71,sp.b)*(1.-smoothstep(.77,.99,sp.b));
    }
    gc *= 1. - shade * beyond * (.32 - .18 * uNight);
    diffuseColor.rgb *= gc * sp.a * sp.a * (1. + .13 * grain.b * detail);`,
      )
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.a = step(uWaterline, vW.y);")
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
      // Slopes are blended across the squares of the mesh, and cliffs get
      // ledges and hollows, so that rock does not look folded from paper.
      if(vW.x>700.) {
        vec3 lie=vec3(vLie.x,sqrt(max(.01,1.-dot(vLie,vLie))),vLie.y);
        float crag=(1.-smoothstep(.6,.93,lie.y))*(1.-paving)*(1.-smoothstep(60.,170.,length(vViewPosition)));
        if(crag>.01) {
          float along=abs(lie.x)>.71?vQ.y:vQ.x;
          lie+=crag*vec3(sn(vec2(along*1.3,vW.y*.7))-.5,1.1*(sn(vec2(along*.23,vW.y*2.6))-.5)+.5*(sn(vec2(along*2.1,vW.y*5.3))-.5),sn(vec2(along*1.1+9.,vW.y*.9))-.5);
        }
        normal=normalize(mat3(viewMatrix)*normalize(lie));
      }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
      if(pos.x>8000. && paving*detail>.01 && road<.5 && uSlabsNReady>.5) {
        vec2 relief=texture2D(uSlabsN,slabUV).rg*2.-1.;
        gradients=mat2(.789,-.614,.614,.789)*relief;
      } else if (paving * detail > .01) bumpTrim(vQ, road < .5 ? 2. : 3., length(vViewPosition),
        vec3(1., 0., 0.), vec3(0., 0., 1.), detail * paving * .77, normal, diffuseColor.rgb);
      vec2 tilt = .53 * gradients + .094 * grain.xy;
      vec3 slope = vec3(tilt.x, 0., tilt.y) * detail * (1. - .71 * wet) * (1. - puddle);
      if (uWeather.z > .01 && vViewPosition.z < 24.) {
        vec2 rings = rainRings(vQ, uTime) * uWeather.z * uWeather.y * (.12 + .5 * puddle) * (1. - smoothstep(8., 24., vViewPosition.z));
        slope += vec3(rings.x, 0., rings.y);
      }
      normal = normalize(normal + mat3(viewMatrix) * slope);`,
      )
      .replace(
        "#include <envmap_fragment>",
        `
      if (uDetail > .5 && (paving + shore) > .01) {
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        vec3 look = normalize(vViewPosition) * mat3(viewMatrix);
        vec3 ray = reflect(-look, n);
        float fresnel = pow(1. - clamp(dot(n, look), 0., 1.), 3.);
        float gloss = (1. - rough) * (1. - rough);
        if(pos.x>8000.) gloss*=mix(.34,1.,max(uNight,uWeather.y));
        vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(0., .6, ray.y));
        float sun = pow(max(dot(ray, uSun), 0.), mix(15., 95., gloss));
        outgoingLight += gloss * sp.a * (sky * sky * (.04 + .35 * fresnel)
          + .28 * sun * uSunCol + vL * vL * uNight * (.045 + .23 * fresnel));
        if (pos.x > 8000. && uWeather.y > .01 && paving > .01) {
          // Water on the stones shows the houses and the sky above them.
          float film = uWeather.y * paving * mix(.6, 1., puddle) * (1. - smoothstep(60., 140., vViewPosition.z));
          ray.y = abs(ray.y);
          vec3 above = mix(uSkyLow, uSkyTop, smoothstep(.03, .76, ray.y));
          float skin = .03 + .97 * pow(1. - clamp(dot(n, look), 0., 1.), 5.);
          if (film > .01) outgoingLight = mix(outgoingLight, streetReflection(vW, ray, above * above, uNight), film * min(.8, skin * mix(.6, 1.1, puddle)));
        }
        // Broad grazing reflection from the pale aggregate on Triq il-Mosta.
        if(road>.5 && abs(pos.x-36893.)<315. && abs(pos.y-21652.)<315.) {
          float grove=1.-smoothstep(95.,315.,distance(pos,vec2(36893.,21652.)));
          float shine=pow(max(dot(normalize(vec3(ray.x,.55,ray.z)),uSun),0.),7.);
          outgoingLight+=grove*road*paving*(1.-uNight)*uSunCol*shine*(.046+.074*fresnel);
        }
        if (uMirrorOn > .5 && abs(vW.y - 1.) < .035) {
          vec4 clip = uMirrorVP * vec4(vW, 1.);
          vec2 uv = clip.xy / clip.w * .5 + .5 + grain.xy * .009 * detail;
          vec2 edge = min(uv, 1. - uv);
          float mask = smoothstep(.0, .05, min(edge.x, edge.y)) * (1. - smoothstep(15., 32., vViewPosition.z));
          vec3 reflected = texture2D(uMirror, uv).rgb;
          float sheen = paving * (.016 + .54 * wet) * (.36 + .84 * fresnel);
          outgoingLight = mix(outgoingLight, reflected * reflected, mask * sheen);
        }
      }`,
      );
});
const uHole = { value: new THREE.Vector4() }; // where things in front of Emma open up (see emma/camera.js)
const uFeet = { value: -1e3 }; // the floor he stands on never opens up
const HOLE = d =>
  `if (${d} < uHole.w) { float hd = distance(gl_FragCoord.xy, uHole.xy) / uHole.z; vec2 hp = floor(mod(gl_FragCoord.xy, 4.)); if (hd < .62 + mod(hp.x * 5. + hp.y * 9. + hp.x * hp.y * 3., 16.) / 42.) discard; }`;
const MAT_SIGN = new THREE.ShaderMaterial({
  uniforms: {
    ...U,
    uHole,
    map: { value: null },
    fogColor: { value: new THREE.Color() },
    fogNear: { value: 1 },
    fogFar: { value: 2 },
  },
  vertexShader: `attribute float glow; varying vec2 vU; varying float vG, vD; void main(){ vU = uv; vG = glow; vec4 p = modelViewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform sampler2D map; uniform float uDay, fogNear, fogFar; uniform vec3 fogColor, uAir; uniform vec4 uHole; varying vec2 vU; varying float vG, vD; void main(){ ${HOLE("vD")} vec4 ink = texture2D(map, vU); if(vG<0. && ink.a<.32) discard; vec3 c = ink.rgb * mix(uDay, 1.06, max(0.,vG)); gl_FragColor = vec4(mix(c, fogColor, uAir.x > 0. ? 1. - exp(-max(0., vD - 25.) / uAir.x) : smoothstep(fogNear, fogFar, vD) * .74), 1.); }`,
});
// The glow around a lamp. In Malta it never gets smaller than a few pixels, up to where the far city shows lamps of its own.
const MAT_HALO = new THREE.ShaderMaterial({
  uniforms: { ...U, map: { value: null }, fogNear: MAT_SIGN.uniforms.fogNear, fogFar: MAT_SIGN.uniforms.fogFar },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 off; attribute vec4 tint; varying vec2 vU; varying vec4 vT; uniform float fogNear, fogFar; uniform vec3 uAir; void main(){ vU = off.xy; vT = tint; vec3 q = position; if (off.z < .5) q += vec3(off.x, 0., off.y) * tint.a * 8.; vec4 p = modelViewMatrix * vec4(q, 1.); if (off.z > .5) p.xy += off.xy * max(tint.a * 8., uAir.x > 0. ? -p.z * .005 : 0.); vT.a = uAir.x > 0. ? exp(-max(0., -p.z - 25.) / uAir.x) * step(distance((modelMatrix * vec4(q, 1.)).xz, cameraPosition.xz), uAir.z * .98) : 1. - smoothstep(fogNear, fogFar, -p.z); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uNight; varying vec2 vU; varying vec4 vT; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vT.rgb * d * d * uNight * vT.a, 1.); }`,
});
