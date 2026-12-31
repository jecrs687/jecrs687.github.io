// Shared surface textures. Built once, before the first chunks enter the scene.
"use strict";
// Sun-bleached Maltese stone, near and far (malta/far-city.js): pale cream. Even fresh whitewash sends back less light than
// it gets, so pale tones come closer together instead of turning into paper.
const BLEACHED = `
    vec3 bleached(vec3 c) {
      c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.76)*vec3(1.42,1.4,1.38);
      float pale=max(dot(c,vec3(.3,.59,.11)),.45);
      return c*(.2025+.55*pale)/pale;
    }`;
const islandSurfaces = (() => {
  // Four 2.4 m square samples. The wrapped margin keeps the first four
  // mip levels independent. R = reflectance, GB = slopes, A = roughness.
  const side = LOW ? 128 : 256, margin = side / 32, period = side - margin * 2;
  const trim = new THREE.DataTexture(makeSheet(), side * 2, side * 2, THREE.RGBAFormat);
  trim.generateMipmaps = true;
  trim.minFilter = THREE.LinearMipmapLinearFilter;
  trim.magFilter = THREE.LinearFilter;
  trim.needsUpdate = true;
  U.uTrim = { value: trim };

  function makeSheet() {
    const pixels = new Uint8ClampedArray(side * side * 16);
    const heights = new Float32Array(period * period * 4);
    const offset = (x, y, band) => 4 * ((band & 1) * side + x + margin + (y + margin + (band >> 1) * side) * 2 * side);
    const paint = (x, y, band, tone, height, rough) => {
      const at = offset(x, y, band);
      pixels[at] = tone * 170;
      pixels[at + 3] = rough * 255;
      heights[(band * period + y) * period + x] = height;
    };
    // Smooth noise on a torus. Different scales share the same wrap point.
    const field = (u, v, w, h) => {
      const x = u * w, y = v * h, i = Math.floor(x), j = Math.floor(y);
      const a = smooth(0, 1, x - i), b = smooth(0, 1, y - j), p = (i + 1) % w, q = (j + 1) % h;
      return lerp(lerp(hash2(i, j), hash2(p, j), a), lerp(hash2(i, q), hash2(p, q), a), b) - .5;
    };
    for (let y = 0; y < period; y++) for (let x = 0; x < period; x++) {
      const u = (x + .5) / period, v = (y + .5) / period, grit = hash2(x, y) - .5;
      const cloud = field(u, v, 6, 6), fleck = field(u, v, 44, 44);
      const dust = .17 * cloud + .2 * fleck + .14 * grit;
      const pits = smooth(.25, .6, fleck + .45 * grit);
      // Staggered masonry with chipped edges and recessed mortar.
      const row = Math.floor(v * 10), brick = (u * 5 + (row % 2) * .5) % 5;
      const edge = Math.min((.5 - Math.abs(brick % 1 - .5)) * 48, (.5 - Math.abs(v * 10 % 1 - .5)) * 24);
      const rim = smooth(.25, 1.85, edge + .46 * fleck - pits);
      const tone = hash2(Math.floor(brick), row) - .5;
      paint(x, y, 0, .56 + rim * (.49 + .23 * tone) + dust - .16 * pits,
        rim * (.67 + .12 * tone) + dust - .17 * pits, .89 - .15 * rim + .17 * grit);
      // Long fibres bend around the knots. Each board ends at a different joint.
      const plank = Math.floor(v * 12), seed = hash2(13, plank);
      const a = v * 12 % 1, b = (u + seed) % 1;
      const dx = b - .5, dy = a - .25 - hash2(7, plank) * .5;
      const knot = Math.max(0, 1 - dx * dx * 105 - dy * dy * 6);
      const path = a + .06 * field(u, v, 5, 58) + .03 * Math.sin(TAU * (u + seed)) + dy * knot * knot * .55;
      const fibres = Math.sin(58 * path + 2 * Math.sin(path * 11)) * .08 + Math.sin(99 * path) * .045;
      const seam = smooth(.06, .95, Math.min(a * 20, (1 - a) * 20, b * 240, (1 - b) * 240));
      const cut = fibres - .25 * knot ** 4 + .065 * grit;
      paint(x, y, 1, .61 + seam * .41 + cut + .21 * (seed - .5) + .08 * cloud,
        seam * .53 + cut * .63, .53 + cut * .52 + .19 * (1 - seam));
      // Porous render with coarse aggregate, pitting and rain streaks.
      const run = field(u, v, 63, 3), plaster = dust + .14 * run - .26 * pits;
      paint(x, y, 2, 1.02 + plaster, plaster * .85, .84 + .17 * grit);
      // Overlapping roof tiles with rolled edges and dark, uneven lower lips.
      const roll = u * 12 % 1, lip = v * 8 % 1;
      const curve = .5 + .5 * Math.cos(roll * TAU);
      const tile = hash2(Math.floor(u * 12), Math.floor(v * 8)) - .5;
      const shade = smooth(.018, .13, lip + fleck * .025);
      paint(x, y, 3, .66 + .34 * shade + .19 * (curve - .25) + .23 * tile + dust * .7,
        1.15 * curve + .76 * (1 - lip) + dust * .7, .63 + dust - .12 * curve);
    }
    // Central differences here save two filtered samples per shaded pixel.
    for (let band = 0; band < 4; band++) {
      const height = (x, y) => heights[(band * period + (y + period) % period) * period + (x + period) % period];
      for (let y = -margin; y < period + margin; y++) for (let x = -margin; x < period + margin; x++) {
        const at = offset(x, y, band);
        const src = offset((x + period) % period, (y + period) % period, band);
        pixels[at] = pixels[src];
        pixels[at + 1] = 128 + (height(x - 1, y) - height(x + 1, y)) * 110;
        pixels[at + 2] = 128 + (height(x, y - 1) - height(x, y + 1)) * 110;
        pixels[at + 3] = pixels[src + 3];
      }
    }
    return new Uint8Array(pixels.buffer);
  }

  // Sweep each roof's footprint along the local sunlight vector. Store static
  // street shadows separately from the contact map so midday and night can fade.
  U.uStreetShade = { value: null };
  U.uShadowReach = { value: 0 };
  function bake(w, h) {
    const sheet = canvasTex(w, h, g => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      g.scale(w / BOUND.w, h / BOUND.d);
      g.translate(-BOUND.x0, -BOUND.z0);
      g.fillStyle = "#000";
      for (const [x, z, angle, , width, depth, height] of SKYLINE) {
        const [sx, sy, sz] = PLACES[x > 65 ? 2 : 1].env.sun;
        const dx = -height * sx / sy, dz = -height * sz / sy;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
          const [a, b] = turn(u * width / 2, v * depth / 2, angle);
          return [x + a, z + b];
        });
        for (let i = 0; i < 4; i++) {
          const [a, b] = corners[i], [c, d] = corners[(i + 1) % 4];
          g.beginPath();
          g.moveTo(a, b); g.lineTo(c, d); g.lineTo(c + dx, d + dz); g.lineTo(a + dx, b + dz);
          g.closePath(); g.fill();
        }
      }
    }, false);
    sheet.flipY = false;
    sheet.generateMipmaps = false;
    sheet.minFilter = THREE.LinearFilter;
    sheet.anisotropy = 1;
    U.uStreetShade.value = sheet;
  }

  const relief = `
    uniform sampler2D uTrim;
    // Three r149 leaves cameraPosition at zero for Lambert materials.
    vec3 sceneEye() { return -viewMatrix[3].xyz * mat3(viewMatrix); }
    vec4 trimAt(vec2 uv, float band, float dist) {
      vec2 tile = vec2(mod(band, 2.), floor(band * .5));
      vec2 tc = .5 * (tile + .03125 + fract(uv / 2.4) * .9375);
      // Wrapping atlas coordinates would give the wrong implicit derivatives.
      #if __VERSION__ >= 300
        float lod = clamp(log2(max(1., dist * ${LOW ? ".085" : ".17"})), 0., ${LOW ? "2." : "3."});
        return textureLod(uTrim, tc, lod);
      #else
        return texture2D(uTrim, tc, -8.);
      #endif
    }
    void applyFinish(vec4 texel, vec3 u, vec3 v, float amount, inout vec3 n, inout vec3 albedo) {
      vec2 slope = texel.gb - vec2(128. / 255.);
      n = normalize(n + mat3(viewMatrix) * (slope.x * u + slope.y * v) * (1.15 * amount));
      albedo *= mix(1., texel.r * 1.5, amount);
    }
    // The scans have one texel per 4 to 8 mm. Within arm's length the sheet's plaster at eight times its scale adds pores.
    void closeGrain(vec2 uv, float dist, vec3 u, vec3 v, inout vec3 n, inout vec3 albedo) {
      float near = 1. - smoothstep(1.4, 4.2, dist);
      if (near <= 0.) return;
      vec4 pore = trimAt(uv * 8.3, 2., dist * 8.3);
      n = normalize(n + mat3(viewMatrix) * ((pore.g - .5) * u + (pore.b - .5) * v) * (.55 * near));
      albedo *= 1. + (pore.r - .62) * .62 * near;
    }
    void bumpTrim(vec2 uv, float strip, float dist, vec3 u, vec3 v, float amount, inout vec3 n, inout vec3 albedo) {
      // Paving uses smaller blocks than the walls. The road uses bare aggregate.
      vec4 texel = trimAt(strip < 2.5 ? uv * 2. : uv, strip < 2.5 ? 0. : 2., dist);
      applyFinish(texel, u, v, amount, n, albedo);
    }`;

  // What a ray along the street meets. Needs uRoofs and uBox; the puddles use it too (engine/materials.js).
  const street = `
    float salt(vec2 p) {
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    // Intersect a reflected ray with local building heights. The silhouettes
    // come from the same footprints as the meshes. Pane detail is estimated.
    vec3 streetReflection(vec3 origin,vec3 ray,vec3 sky,float night) {
      vec3 light=sky;
      float dist=1.35, previous=.5;
      // A downward reflection sees the road before it reaches a building.
      float ground=1.-smoothstep(-.43,-.06,ray.y);
      vec3 asphalt=vec3(.042,.046,.05)*(1.-.81*night);
      if(ground>.99) return asphalt;
      for(int i=0;i<10;i++) {
        vec3 p=origin+ray*dist;
        vec3 building=texture2D(uRoofs,(p.xz-uBox.xy)/uBox.zw).rgb;
        float top=building.r*318.75;
        if(top>p.y && building.r>.001) {
          // Refine the crossing to prevent the windows from sliding across
          // the bodywork as the ray jumps between coarse samples.
          float inside=dist;
          for(int k=0;k<3;k++) {
            float t=(inside+previous)*.5;
            vec3 mid=origin+ray*t;
            float roof=texture2D(uRoofs,(mid.xz-uBox.xy)/uBox.zw).r*318.75;
            if(roof>mid.y) inside=t;
            else previous=t;
          }
          p=origin+ray*inside;
          float y=top-p.y;
          if(p.y<building.g*318.75-.3) return asphalt;
          vec2 wall=vec2((p.x+p.z*.57)*.36+building.b,y*.297);
          vec2 pane=abs(fract(wall)-.5);
          float soft=.05+.012*inside;
          float glass=.72*(1.-smoothstep(.2-soft,.24+soft,pane.x))*(1.-smoothstep(.26-soft,.3+soft,pane.y));
          vec3 facade=mix(vec3(.3,.235,.16),vec3(.5,.42,.31),building.b)*mix(.62,1.,smoothstep(0.,9.,p.y-building.g*318.75));
          vec3 lit=mix(vec3(.035,.058,.082),vec3(1.,.51,.16),night*step(.6,salt(floor(wall))));
          light=mix(sky,mix(facade*(1.-.9*night),lit,glass),.86*smoothstep(0.,.5,y));
          break;
        }
        previous=dist; dist=dist*1.31+.49;
      }
      return mix(light,asphalt,ground);
    }
  `;
  const finishes = `
    uniform sampler2D uStone, uStoneN, uRoofs, uFloor, uLeaves;
    uniform float uStoneReady, uStoneNReady;
    uniform vec4 uBox;
    uniform vec2 uOrigin;                 // vSurface.xz counts from here
    ${BLEACHED}
    ${street}
    // Does this wall run along z? Some streets stand at exactly 45 degrees, where rounding would answer
    // differently for every pixel and cover the wall with specks. The small bias decides for them.
    bool alongZ(vec3 n) { return abs(n.x) > abs(n.z) + .02; }
    // Stable wall projection. Facet normals vary slightly with the depth
    // derivatives, so a dot product against 40 km coordinates would shimmer.
    void limestone(vec3 pos, vec3 nw, float fade, inout vec3 n, inout vec3 base) {
      vec3 tangent=alongZ(nw)?vec3(0.,0.,1.):vec3(1.,0.,0.);
      vec2 wall=vec2(dot(pos,tangent),pos.y);
      vec2 uv=wall/vec2(3.7,4.);
      vec3 scan=texture2D(uStone,uv).rgb;
      float pores=dot(scan,vec3(.25,.6,.15))/.68;
      // Unevenly dressed courses and fine recessed joints.
      vec2 block=wall/vec2(.69,.327);
      block.x+=.5*mod(floor(block.y),2.);
      float stone=salt(floor(block));
      vec2 border=(.5-abs(fract(block)-.5))*vec2(.69,.327);
      float seam=min(border.x,border.y);
      float pixel=max(.001,fwidth(wall.y));
      float joint=(1.-smoothstep(.001,.006+pixel,seam))*.009/(.009+pixel);
      vec3 stain=texture2D(uStone,uv*vec2(1.6,.19)+.21).rgb;
      float weather=clamp((.69-stain.g)*2.1,-.16,.34);
      vec3 albedo=base*mix(vec3(1.),scan*vec3(1.28,1.49,1.92),.34);
      albedo*=clamp(pores*pores,.38,1.41)*(.84+.28*stone);
      albedo*=1.-weather*vec3(.85,1.,1.15)-.68*joint;
      base=mix(base,albedo,fade);
      vec2 bump=(texture2D(uStoneN,uv).rg*2.-1.)*uStoneNReady;
      bump+=sign(fract(block)-.5)*step(border,border.yx)*joint*.53;
      n=normalize(n+mat3(viewMatrix)*(tangent*bump.x+vec3(0.,bump.y,0.))*fade);
    }
    uniform sampler2D uConstruction, uConstructionNormal, uWave, uLandColor;
    uniform float uConstructionReady, uConstructionNormalReady, uLandColorReady;
    // Each quarter of the atlas repeats by itself, so its derivatives come from the place before wrapping.
    // WebGL 1 can't pass them on and mirrors the tile instead.
    void cladding(float band, vec2 uv, float dist, vec3 u, vec3 v, float fade,
                  inout vec3 n, inout vec3 albedo) {
      vec2 p = (band == 1. && abs(u.y) + abs(v.y) < .1 ? uv.yx : uv) / (band == 0. ? 2.15 : band == 3. ? 3.85 : 2.7);
      vec2 tile = vec2(mod(band, 2.), 1. - floor(band * .5));
      float inset = clamp(.0012 * dist, .002, .12);
      #if __VERSION__ >= 300
        vec2 dir = vec2(1.), st = .5 * (tile + clamp(fract(p), inset, 1. - inset)), gx = .5 * dFdx(p), gy = .5 * dFdy(p);
        #define CLADDING(map) textureGrad(map, st, gx, gy)
      #else
        vec2 dir = sign(fract(p * .5) - .5), st = .5 * (tile + clamp(abs(fract(.5 * p) * 2. - 1.), inset, 1. - inset));
        #define CLADDING(map) texture2D(map, st)
      #endif
      vec3 photo = CLADDING(uConstruction).rgb;
      float gray = dot(photo, vec3(.27, .59, .14));
      float avg = band == 0. ? .34 : band == 1. ? .265 : band == 2. ? .62 : .46;
      float weight = clamp(gray / avg, .32, 1.8);
      vec3 paint = albedo * weight * mix(weight, 1., .32);
      // Preserve the masonry joints and exposed aggregate under the paint.
      if (band == 0. || band == 3.) paint = mix(paint, photo * photo, band == 0. ? .38 : .58);
      else if (band == 1.) paint = mix(paint, photo * photo, .23);
      albedo = mix(albedo, paint, fade * (band == 2. ? .71 : .88));
      vec2 slope = (CLADDING(uConstructionNormal).rg * 2. - 1.) * dir;
      if (band == 1. && abs(u.y) + abs(v.y) < .1) slope = slope.yx;
      float strength = (band == 3. ? .92 : .63) * uConstructionNormalReady * fade;
      n = normalize(n + mat3(viewMatrix) * (slope.x * u + slope.y * v) * strength);
    }
    // Flat roofs: metre-wide rolls of membrane under worn paint, stains and dried puddles.
    // along: the direction of the house in half turns.
    void roofing(vec2 at,float along,inout vec3 albedo) {
      float a=along*3.14159, c=cos(a), s=sin(a);
      vec2 uv=vec2(s*at.x+c*at.y,c*at.x-s*at.y), roll=vec2(uv.x,uv.y/7.3+.37*floor(uv.x));
      float seen=1.-smoothstep(.2,.6,fwidth(uv.x)), tone=salt(floor(roll));
      vec2 edge=min(fract(roll),1.-fract(roll))*vec2(1.,7.3);
      float lap=(1.-smoothstep(.008,.03,min(edge.x,edge.y)))*seen;
      vec3 broad=texture2D(uStone,uv*.053).rgb, fine=texture2D(uStone,uv.yx*.21+.4).rgb;
      float worn=smoothstep(.42,.86,broad.g*.65+fine.g*.45), pond=1.-smoothstep(.52,.60,texture2D(uStone,uv*.019+.7).g);
      vec3 paint=mix(vec3(.45,.43,.4),vec3(.88,.865,.84),worn)*(1.-.26*pond);
      albedo*=mix(vec3(.9),paint,uStoneReady)*(1.+.16*(tone-.5)*seen)*(1.-.34*lap);
    }
  `;

  // Reads the varyings, so it goes in just before main.
  const rooms = `
    // What shows through a pane: a room about four metres deep, behind curtains or a net.
    // The eye's ray is followed to the wall, floor or ceiling that it meets. lamplight: what glows after dark.
    vec3 roomBehind(vec2 panel,vec3 normal,vec3 location,float number,vec3 blindCloth,float blind,inout vec3 lamplight) {
      vec3 eye=normalize(vViewPosition);
      vec3 toward=inverseTransformDirection(normal,viewMatrix);
      vec3 side=normalize(vec3(toward.z,0.,-toward.x)+vec3(.0001,0.,0.));
      vec3 viewRay=eye*mat3(viewMatrix);
      vec2 behind=panel-vec2(dot(viewRay,side),viewRay.y)*.16/max(.18,dot(eye,normal));
      // Every pane has a number (Builder.pane). Older shapes without one share a room every 2.3 m.
      vec3 id=number<0.?vec3(floor(.5-number*255.),3.,7.):floor((location+toward*.4)/vec3(2.3,3.1,2.3));
      vec4 dice=fract(sin(dot(id,vec3(12.99,78.23,37.7)))*vec4(43758.5,22578.1,19642.3,9631.7));
      vec3 into=vec3(-dot(viewRay,side),-viewRay.y,max(.05,dot(eye,normal)));
      // A level ray keeps its sign: the floor must never lie behind the eye.
      into.xy=mix(into.xy,mix(vec2(-.001),vec2(.001),step(0.,into.xy)),step(abs(into.xy),vec2(.001)));
      vec3 from=vec3((panel.x-.5)*1.15+(dice.y-.5)*1.3,panel.y*1.45+.85,0.), size=vec3(1.9,2.9,3.4+dice.z);
      vec3 reach=vec3((sign(into.x)*size.x-from.x)/into.x,((into.y>0.?size.y:0.)-from.y)/into.y,size.z/into.z);
      float hit=min(reach.x,min(reach.y,reach.z));
      vec3 spot=from+into*hit;
      vec3 paint=mix(vec3(.5,.45,.36),vec3(.33,.4,.42),dice.x);
      if(hit==reach.y) paint=into.y>0.?vec3(.62):mix(vec3(.2,.105,.055),vec3(.34,.29,.24),dice.x);   // ceiling, floor
      vec2 soft=vec2(-1.,1.)*(.02+.01*spot.z);
      if(hit==reach.z) {
        vec2 item=abs(vec2(spot.x-(dice.w-.5)*1.7,spot.y-1.02))-vec2(.44,1.02);
        paint*=mix(.3,1.,smoothstep(soft.x,soft.y,max(item.x,item.y)));                  // a door or wardrobe
        vec2 art=abs(vec2(spot.x+(dice.w-.5)*1.9,spot.y-1.65))-vec2(.33,.24);
        paint=mix(mix(vec3(.12,.17,.2),vec3(.4,.23,.13),dice.y),paint,smoothstep(soft.x,soft.y,max(art.x,art.y)));   // a picture
      } else if(hit==reach.x) {                      // furniture along the side
        paint*=mix(1.,.42,smoothstep(.8,.86,spot.z)*(1.-smoothstep(.82,.9,spot.y)));
      }
      float deep=exp(-spot.z*.52)*(.72+.28*smoothstep(0.,.5,size.x-abs(spot.x)));
      vec3 inner=paint*(deep*.42*(1.-.93*uNight)+.012);
      float fold=.72+.2*sin(behind.x*71.+2.6*sin(behind.x*19.))+.08*sin(behind.x*160.);
      float curtain=smoothstep(mix(.47,.2,dice.w),mix(.49,.215,dice.w),abs(behind.x-.5))*step(.35,dice.y);
      float net=max(step(.72,dice.x)*.62,uNight*step(.3,dice.y)*.8), veil=max(curtain*.92,net);
      vec3 cloth=mix(vec3(.46,.43,.37),vec3(.36,.27,.19),step(.8,dice.y))*fold;
      float jamb=step(.0,min(min(behind.x,behind.y),min(1.-behind.x,1.-behind.y)));
      // One lamp under the ceiling. Its light falls off across the room and shines through cloth and blinds.
      vec3 warmth=uNight*step(.52,dice.z)*mix(vec3(1.,.55,.24),vec3(1.,.78,.55),dice.w);
      vec3 lit=paint*(.3+2.6*exp(-1.25*length(spot-vec3(0.,2.2,1.7))));
      vec3 glow=cloth*(.5+.5*exp(-1.4*length(panel-vec2(.5,.8))));
      lamplight=warmth*mix(mix(lit,glow,veil)*jamb,blindCloth*.42,blind);
      return mix(inner,cloth*(.62*(1.-.9*uNight)),veil)*mix(.3,1.,jamb);
    }
  `;

  // Static chunks only. Glass borrows the position varying for its local panel
  // coordinates, leaving all vertex layouts and the baked lamp channels intact.
  function solids(s) {
    s.vertexShader = s.vertexShader.replace("float sw =", `
      if (kind==9. || kind==10.) {
        vSurface.xyz=normalize(mat3(modelMatrix)*(lit.rgb*255.-128.));   // turns with a moving car
        if(kind==10.) vC.rgb=col.rgb;
        vL=vec3(0.);
      }
      // Corners of a cut-out picture: 17 grass, 33 leaves, 48 blossom.
      float corner = kind - (kind > 47. ? 48. : kind > 32. ? 33. : 17.);
      if (corner >= 0. && corner < 4.) {
        vSurface.xy = vec2(mod(corner, 2.), floor(corner * .5));
        transformed.xz += 4. * lit.a * lit.a * vec2(sin(uTime * 1.9 + wp.x * 1.1 + wp.z * .7) * .14, cos(uTime * 1.6 + wp.z * 1.3) * .1);
      }
      if (pane) {
        corner = mod(kind, 4.);
        vSurface.xy = vec2(mod(corner, 2.), floor(corner * .5));
        vSurface.z = floor(mod(kind, 8.) * .25);
      }
      float sw =`);
    s.fragmentShader = landscape.skyCoords + finishes + "uniform vec3 uSkyTop, uSkyLow; uniform sampler2D uPanorama; uniform float uPanoramaReady, uWaterline;\n" + s.fragmentShader
      .replace("void main() {", rooms + "\nvoid main() {")
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.a = step(uWaterline, location.y);")
      .replace("#include <normal_fragment_maps>", `
        float tag = floor(vC.a * 255. + .5);
        // Travertine shares the plaster atlas. The rim is polished, while
        // the carved pool wall receives turquoise light from the basin.
        bool reliefStone=tag==25.,coping=tag==26.,undercut=tag==27.;
        if(reliefStone || coping) tag=24.;
        // Sun-bleached globigerina, judged before the normal is bent: walls, not the tops of ledges.
        bool dressed = (tag==8. || tag==24.) && uBox.x>8000.;
        float upright = 1.-smoothstep(.42,.5,abs((vec4(normal,0.)*viewMatrix).y));
        bool louvres = tag==22.;                       // slatted shutters: painted timber, no extra triangles
        if(louvres) tag=16.;
        bool curved = tag==9. || tag==10.;
        if(curved) {
          normal=normalize(mat3(viewMatrix)*vSurface.xyz);
          tag=tag==9.?1.:2.;
        }
        bool windowGlass = (tag >= 40. && tag <= 47.) || (tag >= 96. && tag <= 103.);
        float finish = 0.;
        float frame = 1.;
        bool maltaRegion = uBox.x > 8000.;
        // Patchy dirt and rain runs of this wall, used at its foot and below its top.
        float soiled = 0., streaks = .5;
        float reliefAmount = maltaRegion ? 1.-smoothstep(28.,82.,vViewPosition.z) : 1.-smoothstep(10.,34.,vViewPosition.z);
        vec3 location = sceneEye() - vViewPosition * mat3(viewMatrix);
        if (tag > 16. && tag < 21. || tag > 32. && tag < 37. || tag > 47. && tag < 52.) {
          // From the sheet in malta/streets/tree-forms.js, stored multiplied by its alpha.
          vec2 at = vec2(0., .5) + vSurface.xy * vec2(.25, .5);
          if (tag < 21. || tag > 47.) at = vec2(.75, tag > 47. ? .25 : 0.) + vSurface.xy * vec2(.125, .25);
          vec4 spray = texture2D(uLeaves, at);
          if (spray.a < .4) discard;
          diffuseColor.rgb *= spray.rgb / spray.a * (tag < 21. ? 1. : 1.4);
          // Leaves of a crown share its light: lean every spray towards the sky.
          normal = normalize(mix(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, .5));
        } else if (windowGlass) {
          vec2 panel = vSurface.xy;
          vec2 edge = min(panel, 1. - panel);
          frame = smoothstep(.008, .062, min(edge.x, edge.y));
          float blind = vSurface.z * smoothstep(.53, .56, panel.y - .25 * vC.g);
          float slat = smoothstep(.04, .36, fract(panel.y * 15.));
          float ceiling = smoothstep(.68, .96, panel.y);
          float room = (.55 - .27 * ceiling) * (.91 + .14 * panel.x);
          vec3 interior = diffuseColor.rgb * mix(room, .92, uNight);
          vec3 fabric = mix(diffuseColor.rgb, vec3(.59, .55, .46), .43);
          diffuseColor.rgb = mix(interior, fabric * (.84 - .32 * (1. - slat) * reliefAmount), blind);
          if(maltaRegion) {
            vec3 lamplight=vec3(0.);
            vec3 seen=roomBehind(panel,normal,location,vSurface.w,fabric*slat,blind,lamplight);
            totalEmissiveRadiance+=lamplight;
            diffuseColor.rgb=mix(seen,diffuseColor.rgb,blind);
          }
          diffuseColor.rgb *= mix(.29, 1., frame);
        } else if (tag == 1. || tag == 2.) {
          finish = tag == 2. ? .98 : .68;
          if (tag == 2.) diffuseColor.rgb = curved ? vec3(.009,.015,.021) : diffuseColor.rgb*.19;
        } else if (tag == 12. && maltaRegion) {
          roofing(vSurface.xz, -vSurface.w, diffuseColor.rgb);
          finish=.16;
        } else if ((tag==13. || tag==14.) && maltaRegion) {
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          vec2 wall=vec2(alongZ(nw)?vSurface.z:vSurface.x,vSurface.y);
          if(tag==14.) {
            vec2 weave=mat2(1.,1.,1.,-1.)*wall*13.;
            float gap=min(abs(fract(weave.x)-.5),abs(fract(weave.y)-.5));
            diffuseColor.rgb*=mix(1.,mix(1.38,.52,smoothstep(.05,.15,gap)),1.-smoothstep(.15,.8,fwidth(weave.y)));
          } else if(uStoneReady>.5) {
            // The cement render on cuttings has vertical rain marks and
            // patches of older, darker material along exposed edges.
            vec3 rough=texture2D(uStone,wall/3.7).rgb;
            float runs=texture2D(uStone,wall*vec2(.68,.067)).g;
            float wear=texture2D(uStone,wall*.089).r;
            float grime=smoothstep(.44,.76,runs*.58+wear*.42);
            float pit=texture2D(uStone,wall*.43+.31).g;
            grime*=.55+.45*smoothstep(.41,.72,pit);
            float stains=texture2D(uStone,wall*vec2(.14,.31)).g;
            grime*=.35+.65*smoothstep(.43,.69,stains);
            float efflorescence=salt(floor(wall*42.));
            grime*=.67+.38*efflorescence;
            float fissure=texture2D(uStone,wall*vec2(.8,.11)).g;
            grime*=mix(.28,1.,smoothstep(.38,.56,fissure));
            vec3 pigment=mix(vec3(.25,.235,.22),vec3(1.24,1.11,1.05),grime);
            diffuseColor.rgb*=mix(vec3(1.),pigment*clamp(rough*rough*vec3(1.62,2.38,3.87),.32,1.49),reliefAmount);
          }
        } else if(tag==28. && reliefAmount>.0) {
          // Dark red setts in the piazza. Double courses follow the centres
          // of the three roads. Fans lie on either side of Wilga and plain
          // courses face Triq Elija Zammit.
          #define TURN(a,b) (a.x*b.y-a.y*b.x)
          vec2 uv=vSurface.xz+(uOrigin-vec2(40629.4,19578.));   // the two large numbers first: their difference is exact
          vec2 e1=vec2(.995,.1),e2=vec2(-.81,-.587),e3=vec2(.15,.989);
          float r1=dot(uv,e1)>0.?abs(TURN(e1,uv)):9.,r2=dot(uv,e2)>0.?abs(TURN(e2,uv)):9.,r3=dot(uv,e3)>0.?abs(TURN(e3,uv)):9.;
          float near=min(r1,min(r2,r3));
          vec2 block;
          if(near<.25) {
            vec2 along=near==r1?e1:near==r2?e2:e3;
            float v=TURN(along,uv)/.125;
            block=vec2(dot(uv,along)/.22+.5*mod(floor(v),2.),v);
          } else if(TURN(e3,uv)>0. && TURN(uv,e2)>0.) {
            float v=uv.x/.118;
            block=vec2(uv.y/.215+.5*mod(floor(v),2.),v);
          } else {
            vec2 q=vec2(TURN(e1,uv),dot(uv,e1));
            float a=(fract(q.x/2.5)-.5)*2.5;
            float v=(q.y+sqrt(2.9-a*a))/.113;
            block=vec2(asin(a/1.71)*8.1+.5*mod(floor(v),2.),v);
          }
          vec2 joint=abs(fract(block)-.5);
          float wear=salt(floor(block)),kind=salt(floor(block)+71.);
          float blur=.018*vViewPosition.z;
          float grout=smoothstep(.40-.5*blur,.47+blur,max(joint.x,joint.y));
          float fade=1.-smoothstep(9.,30.,vViewPosition.z);
          vec4 grit=trimAt(uv*1.17,2.,vViewPosition.z);
          vec3 sett=mix(vec3(.74,.61,.58),kind<.42?vec3(.86,.55,.49):kind<.74?vec3(.56,.54,.57):vec3(1.05,.80,.70),fade)*(.68+.55*wear*fade+.2*(1.-fade));
          sett=mix(sett,vec3(2.5,2.35,2.1),mix(.1,grout*.6,fade));
          diffuseColor.rgb*=sett*(.8+.34*grit.r);
          normal=normalize(normal+mat3(viewMatrix)*vec3(grit.g-.5+(wear-.5)*.35,0.,grit.b-.5+(kind-.5)*.35)*.24*fade);
          finish=mix(.2,.62,uNight)*(.6+.6*grit.a)*reliefAmount;      // polished by years of feet: it shows under the lamps
        } else if(tag==29. && uStoneReady>.5) {
          // Weathered limestone cliff: soft and hard beds, hollows and rain
          // streaks. The relief is strong enough to hide the facets below.
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          float up=smoothstep(.62,.93,nw.y), far=1.-smoothstep(70.,190.,vViewPosition.z);
          vec2 wall=mix(vec2(vSurface.x*.77+vSurface.z*.64,vSurface.y+.35*sin(vSurface.x*.13+vSurface.z*.09)),vSurface.xz,step(.5,up));
          #define ROCK(q) (texture2D(uStone,(q)*vec2(.045,.21)).g*.95*(1.-up)+texture2D(uStone,(q)*.115+.37).g*.85+texture2D(uStone,(q)*.43+.11).g*.42)
          float here=ROCK(wall), e=.05+.004*vViewPosition.z;
          vec2 rise=(vec2(ROCK(wall+vec2(e,0.)),ROCK(wall+vec2(0.,e)))-here)/e;
          vec3 along=normalize(mix(vec3(.77,0.,.64),vec3(1.,0.,0.),step(.5,up))), over=mix(vec3(0.,1.,0.),vec3(0.,0.,1.),step(.5,up));
          normal=normalize(normal-mat3(viewMatrix)*clamp(rise.x*along+rise.y*over,-1.6,1.6)*.42*far);
          // On level rock, dust and dry weeds gather in patches, which also show from far away.
          float patches=texture2D(uStone,vSurface.xz*.019+.23).g*.62+texture2D(uStone,vSurface.xz*.13).g*.38;
          float weeds=up*smoothstep(.645,.675,patches);     // the scan's own greens all lie between .61 and .69
          diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.7,.57),weeds*.85);
          float body=here/mix(1.15,.68,up), streak=texture2D(uStone,wall*vec2(.31,.024)+.6).r;
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.6,.56,.52),vec3(1.16,1.12,1.06),smoothstep(.62,1.25,body)),.55+.45*far);
          diffuseColor.rgb*=1.-.3*(1.-up)*smoothstep(.52,.78,streak);
          #undef ROCK
        } else if ((tag == 30. || tag == 0. && vSurface.w < .02) && maltaRegion) {
          // Painted parts: chalked by the sun, dusty in the hollows. Metal keeps some of its shine.
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          vec2 uv=abs(nw.y)>.7?vSurface.xz:vec2(alongZ(nw)?vSurface.z:vSurface.x,vSurface.y);
          vec4 wear=trimAt(uv*1.9,2.,vViewPosition.z*1.9);
          float chalk=clamp((wear.r-.62)*2.2+.5,0.,1.);
          diffuseColor.rgb*=mix(1.,mix(.84,1.07,chalk),reliefAmount);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.32,.26),.07*(1.+max(0.,nw.y))*chalk);
          finish=(tag==30.?.78:.42)*(1.-.34*chalk*reliefAmount);
        } else if (tag == 11.) {
          // Worn paint shares the aggregate and weathering of the road.
          float wear=texture2D(uLandColor,vec2(.51,.01)+abs(fract(vSurface.xz*.0575)*2.-1.)*.48).g;
          float fleck=salt(floor(vSurface.xz*64.));
          float age=mix(.58,clamp(wear*wear*2.7+.13*fleck,.12,1.),uLandColorReady);
          diffuseColor.rgb*=mix(.52,age,reliefAmount);
        } else if (tag == 4. || tag == 5.) {
          // Shallow pools and fountain jets use the sea's two-channel slope map.
          vec2 q = tag == 4. ? vSurface.xz : vec2(vSurface.x + vSurface.z, vSurface.y + .89 * uTime);
          vec2 ripples = texture2D(uWave, q * .31 + uTime * .027).rg - .5;
          ripples += texture2D(uWave, q.yx * .52 - uTime * .034).gr - .5;
          normal = normalize(normal + mat3(viewMatrix) * vec3(ripples.x, 0., ripples.y) * .45);
          diffuseColor.rgb *= tag == 4. ? vec3(.38, .5, .43) : vec3(.55 + .79 * ripples.x);
          finish = .93;
        } else if (tag == 6. && reliefAmount > .001) {
          vec2 leaf = vSurface.xz + vSurface.y * vec2(.73, -.56);
          vec2 p = abs(fract(leaf * .31) * 2. - 1.);
          vec3 foliage = texture2D(uLandColor, vec2(.01, .51) + p * .48).rgb;
          float shade = smoothstep(.17, .72, foliage.g);
          if(maltaRegion && uLandColorReady>.5 && uDetail>.5) {
            vec2 twig=fract(leaf*vec2(.94,.85)+p*.27);
            vec3 small=texture2D(uLandColor,vec2(.01,.51)+twig*.48).rgb;
            float gaps=.5*small.g+.5*foliage.g;
            if(gaps<.24*reliefAmount) discard;
            diffuseColor.rgb*=.71+1.1*small.g;
          }
          diffuseColor.rgb *= mix(1., .28 + shade * .94, uLandColorReady * reliefAmount);
          normal = normalize(normal + mat3(viewMatrix) * (foliage - vec3(.39, .43, .23)) * reliefAmount * uLandColorReady);
        } else if ((tag == 7. || tag == 8. || tag == 16. || tag == 24. || tag == 32.) && reliefAmount > .001) {
          vec3 nw = inverseTransformDirection(normal, viewMatrix);
          vec3 across = abs(nw.y) > .985 ? vec3(1., 0., 0.) : normalize(vec3(nw.z, 0., -nw.x));
          vec3 along = normalize(cross(nw, across));
          vec2 uv = vec2(dot(vSurface.xyz, across), dot(vSurface.xyz, along));
          if(maltaRegion) uv=abs(nw.y)>.7?vSurface.xz:vec2(alongZ(nw)?vSurface.z:vSurface.x,vSurface.y);
          if(reliefStone) {
            // Wrap the travertine veins continuously around the flutes,
            // independent of the changing normals along each moulding.
            vec2 radial=vSurface.xz+(uOrigin-vec2(42316.3,22686.4));
            float arc=atan(radial.x,radial.y)*8.5;
            float h=vSurface.y-46.;
            uv=vec2(arc+.07*sin(arc*1.38+h*.63),h+.19*sin(.83*arc));
            vec4 grain=trimAt(uv*vec2(.52,.71),2.,6.);
            uv+=vec2(.042,.091)*(grain.rb-.5);
            float run=trimAt(uv*vec2(2.7,.13),2.,6.).r;
            vec3 stain=mix(vec3(.63,.51,.38),vec3(1.),smoothstep(.33,.72,run+.08*grain.r));
            diffuseColor.rgb*=mix(stain,vec3(1.),smoothstep(1.08,2.55,h)*.67);
            diffuseColor.rgb*=.90+.18*grain.r;
          }
          float band = tag == 7. ? 2. : tag * .125 - 1.;
          // Flat caps and roof gables are plaster, not the sloped tile face.
          if ((tag == 8. && abs(nw.y) > .7) || (tag == 32. && nw.y < .2)) band = 2.;
          float dist = vViewPosition.z / max(.24, abs(dot(normal, normalize(vViewPosition))));
          vec4 sampleMat = trimAt(uv, band, dist);
          if(maltaRegion && tag==8. && abs(nw.y)<.7 && uStoneReady>.5) {
            limestone(vSurface.xyz,nw,reliefAmount,normal,diffuseColor.rgb);
          } else if (tag != 32. && uConstructionReady > .5) {
            cladding(tag == 7. ? 3. : band, uv, dist, across, along, reliefAmount, normal, diffuseColor.rgb);
          } else {
            applyFinish(sampleMat, across, along, reliefAmount, normal, diffuseColor.rgb);
          }
          closeGrain(uv, vViewPosition.z, across, along, normal, diffuseColor.rgb);
          if (louvres && abs(nw.y)<.5) {
            float slat=vSurface.y/.058, seen=1.-smoothstep(.25,.7,fwidth(slat)); slat=fract(slat);
            diffuseColor.rgb*=mix(.74,mix(.24,1.12,smoothstep(.06,.5,slat))*(1.-.3*smoothstep(.86,1.,slat)),seen);
            normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.55*seen,0.));
          }
          if (uDetail > .5) {
            vec4 wear = trimAt(uv * vec2(.29, .148), 2., dist * .21);
            float patina = (wear.r - .67) * reliefAmount;
            diffuseColor.rgb *= 1. + vec3(1.18, .91, .7) * patina;
            finish = (1. - sampleMat.a) * reliefAmount;
            if(maltaRegion && abs(nw.y)<.46 && (tag==8. || tag==24.)) {
              // Mineral streaks beneath ledges and larger patches of old render.
              vec4 stain=trimAt(uv*vec2(.76,.074),2.,dist*.32);
              float salt=smoothstep(.47,.84,wear.r+.32*(stain.r-.6));
              diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.83,.79,.72),vec3(1.07,1.06,1.03),salt),reliefAmount);
              finish*=.44+.46*salt;
              // Beds of the quarry differ: broad warm, cool and pale areas.
              float broad=trimAt(uv*vec2(.061,.083)+.17,2.,dist*.09).r, runs=trimAt(uv*vec2(.31,.021)+.4,2.,dist*.1).r;
              diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.93,.9,.85),vec3(1.09,1.06,1.),smoothstep(.45,.85,broad)),reliefAmount);
              // Rain leaves dark runs where the wall sees little sky from above.
              soiled=wear.r-.6; streaks=runs;
              float drip=smoothstep(.6,.86,runs+.16*(wear.r-.6))*smoothstep(1.5,5.,location.y-texture2D(uFloor,(location.xz-uBox.xy)/uBox.zw).r);
              diffuseColor.rgb*=1.-vec3(.3,.31,.33)*drip*reliefAmount;
            }
          }
        }
        if (dressed) {
          // Pale cream, with honey only in the joints and stains.
          diffuseColor.rgb*=mix(.95,1.,uDetail*reliefAmount);
          diffuseColor.rgb=mix(diffuseColor.rgb,bleached(diffuseColor.rgb),upright);
        }
        if (maltaRegion && !windowGlass && reliefAmount>.0 && tag<=32.) {
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          vec2 q=(location.xz-uBox.xy)/uBox.zw;
          vec3 nearBlock=texture2D(uRoofs,q-nw.xz*.0019).rgb;
          float rise=location.y-nearBlock.g*318.75;
          // Damp climbs unevenly from the pavement. Below the parapet, rain has left a dark crust.
          float foot=(1.-smoothstep(.05,1.68,rise-2.4*soiled))*step(.001,nearBlock.r);
          float below=nearBlock.r*318.75-location.y;
          float crust=dressed?smoothstep(.44,.72,streaks)*(1.-smoothstep(.4,4.5,below))*step(-1.5,below)*step(2.5,rise):0.;
          diffuseColor.rgb*=1.-reliefAmount*crust*vec3(.34,.35,.37)*(1.-abs(nw.y));
          float cover=smoothstep(.2,7.,texture2D(uRoofs,q+nw.xz*.016).r*318.75-location.y);
          diffuseColor.rgb*=1.-reliefAmount*(.24*foot+.21*cover)*(1.-abs(nw.y));
        }
        if (maltaRegion && !windowGlass && uWeather.y>.01) {
          // Rain: what faces the sky is dark and shines, walls only take the splashes. Below a roof it stays dry.
          float open=1.-step(location.y+1.2,texture2D(uRoofs,(location.xz-uBox.xy)/uBox.zw).r*318.75);
          float up=smoothstep(.35,.95,inverseTransformDirection(normal,viewMatrix).y)*open;
          diffuseColor.rgb*=1.-uWeather.y*(tag==1. || tag==2. || tag==30. ? .1 : mix(.1,.42,up));
          finish=max(finish,uWeather.y*.74*up);
        }
        #include <normal_fragment_maps>`)
      .replace("#include <envmap_fragment>", `
        #include <envmap_fragment>
        if (undercut) {
          // The white inset is permanently sheltered. Model its soft
          // penumbra instead of magnifying individual shadow-map texels.
          float shade=smoothstep(46.32,46.62,location.y);
          outgoingLight=diffuseColor.rgb*mix(vec3(1.53,1.46,1.4),vec3(.38,.36,.34),shade)
             *mix(vec3(1.),vec3(.29,.35,.5),uNight);
        }
        if (reliefStone) {
          float sunSide=dot(inverseTransformDirection(normal,viewMatrix),uSun);
          float bounce=1.-smoothstep(-.13,.26,sunSide);
          outgoingLight+=diffuseColor.rgb*vec3(.34,.43,.46)*bounce*(1.-uNight);
        }
        if (coping) {
          vec3 w=inverseTransformDirection(normal,viewMatrix);
          vec3 reflected=reflect(normalize(location-sceneEye()),w);
          float spec=max(0.,dot(reflected,uSun));
          float film=pow(max(0.,1.-abs(dot(w,normalize(location-sceneEye())))),4.);
          outgoingLight+=vec3(.81,.94,1.)*film*(1.-uNight)*(.07+5.8*pow(spec,4.));
        }
        if (windowGlass || finish > .015) {
          vec3 eye = normalize(vViewPosition);
          vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
          float grazing = 1. - clamp(dot(eye, normal), 0., 1.);
          float fresnel = grazing * grazing * grazing * grazing * grazing;
          vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(.03, .76, ray.y));
          sky *= sky * mix(.15, 1., smoothstep(-.19, .23, ray.y));
          float spec = max(0., dot(ray, uSun));
          float sunlit = smoothstep(.0, .05, length(reflectedLight.directDiffuse)) * (1. - uNight);
          if (windowGlass || tag == 2.) {
            // Match the visible panorama's orientation and sun height.
            if (uPanoramaReady > .5 && uDetail > .5 && ray.y > .0 && uNight < .98) {
              vec3 photo = texture2D(uPanorama, skyUV(ray, uSun)).rgb;
              sky = mix(sky, photo * photo, .72 * smoothstep(.0, .18, ray.y) * (1. - uNight));
            }
            if(maltaRegion) {
              float traced=uDetail*(1.-smoothstep(${LOW?"36.,60.":"70.,120."},vViewPosition.z));
              vec3 across=mix(vec3(.30,.26,.20)*(1.-.9*uNight),sky,smoothstep(-.02,.25,ray.y));
              sky=traced>0.?mix(across,streetReflection(location,ray,sky,uNight),traced):across;
            }
            vec3 light = sky + 1.2 * uSunCol * pow(spec, 160.) * sunlit + .26 * vL * uNight;
            float strength = mix(tag == 2. ? .29 : maltaRegion ? .37 : .45, .85, fresnel) * frame * (1. - .68 * uNight);
            if(maltaRegion) {
              // Glass tint is constant over a pane, chosen with its paint.
              float tint=windowGlass?fract(vC.r*7.3+vC.b*4.1):.52;
              strength*=.39+.45*tint+.21*fresnel;
            }
            if(curved) {
              // The dash, twin head restraints and rear-view mirror are
              // silhouettes behind the screen. Offset the deeper layer as
              // the viewer moves past the parked vehicle.
              vec3 outward=normalize(vSurface.xyz);
              vec3 crossCar=normalize(vec3(-outward.z,0.,outward.x));
              float parallax=dot(eye*mat3(viewMatrix),crossCar);
              vec2 local=vC.xy;
              vec2 glassPos=local+vec2(.25*parallax,0.);
              float seatX=abs(abs(glassPos.x-.5)-.236);
              vec2 head=vec2(seatX,abs(glassPos.y-.492));
              float rest=1.-smoothstep(.019,.043,length(max(head-vec2(.043,.072),vec2(0.))));
              float support=(1.-smoothstep(.017,.026,abs(seatX-.038)))*step(glassPos.y,.414);
              float back=(1.-smoothstep(.298,.36,glassPos.y))*(1.-smoothstep(.123,.159,seatX));
              float rim=length((local-vec2(.246,.171))*vec2(1.,.433));
              float wheel=1.-smoothstep(.009,.017,abs(rim-.108));
              float seat=max(max(back,support),max(rest,wheel));
              float dash=1.-smoothstep(.16,.185,local.y+.045*abs(local.x-.5));
              float mirror=1.-smoothstep(.9,1.,max(abs(local.x-.5)*11.,abs(local.y-.858)*18.));
              float frameShadow=smoothstep(.91,1.,local.y);
              float interior=max(max(seat,dash),max(mirror,frameShadow))*smoothstep(.78,1.,vC.b);
              outgoingLight+=vec3(.022,.032,.041)*(1.-.74*interior)*(1.-uNight);
              strength=(.235+.62*fresnel)*(1.-.55*uNight);
              light*=.845-.09*interior;
            }
            outgoingLight = mix(outgoingLight, light * vec3(.76, .92, 1.), strength);
          } else {
            if(maltaRegion && tag==1. && uDetail>.5 && vViewPosition.z<34.) {
              vec3 reflected=streetReflection(location,ray,sky,uNight);
              float clearcoat=curved ? .063+.48*fresnel : .06+.27*fresnel;
              outgoingLight=mix(outgoingLight,reflected,clearcoat);
              outgoingLight+=sunlit*uSunCol*pow(spec,360.)*.87;
            }
            float gloss = finish * finish;
            if (tag == 30.) {
              // Bare steel and aluminium are pale and grey. They show the sky and the street in their own tone.
              float pale=max(vC.r,max(vC.g,vC.b)), hue=pale-min(vC.r,min(vC.g,vC.b));
              float bare=smoothstep(.12,.3,pale)*(1.-smoothstep(.45,.7,pale))*step(hue,.09);
              vec3 seen=mix(vec3(.3,.26,.2),sky,smoothstep(-.2,.3,ray.y))*(1.-.7*uNight)+vL*vL*uNight;
              outgoingLight=mix(outgoingLight,seen*diffuseColor.rgb*2.2,bare*(.35+.4*fresnel));
            }
            outgoingLight += gloss * (sky * (.046 + .48 * fresnel)
              + uSunCol * .29 * pow(spec, 8. + 88. * gloss) * sunlit);
          }
        }`);
  }
  return { bake, relief, solids, street };
})();
