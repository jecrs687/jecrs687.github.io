// The atlases are display-space albedo and OpenGL tangent normals. The shader
// converts only albedo to linear light. A missing file leaves its analytic
// fallback active rather than preventing startup.
"use strict";
// Pictures are unpacked beside the game. An ordinary image is unpacked in the middle of the first frame that shows it, which
// takes up to 65 ms. Where a browser can't turn a picture upside down on the way, the ordinary image has to do.
const turnsPictures = (async () => {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 2 }).getContext("2d", { willReadFrequently: true });
  g.fillRect(0, 0, 1, 1);
  const turned = await createImageBitmap(g.canvas, { imageOrientation: "flipY" });
  g.clearRect(0, 0, 1, 2);
  g.drawImage(turned, 0, 0);
  return g.getImageData(0, 1, 1, 1).data[3] === 255;
})().catch(() => false);
async function loadPicture(url) {
  if (!(await turnsPictures)) return new THREE.TextureLoader().loadAsync(url);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(url + " " + answer.status);
  const how = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  const tex = new THREE.Texture(await createImageBitmap(await answer.blob(), how));
  tex.flipY = false;
  tex.needsUpdate = true;
  // Once it is on the graphics card, the unpacked copy goes (up to 64 MB). The small file stays, in case the card loses its memory.
  tex.onUpdate = () => {
    tex.onUpdate = null;
    tex.image.close();
    tex.image = Object.assign(new Image(), { src: url });
    tex.flipY = true;
  };
  return tex;
}
const landscape = (() => {
  const textures = {};
  const base = LOW ? "/world/landscape/compact/" : "/world/landscape/";
  function load(name, file, repeat = false) {
    const map = textures[name] = { value: null };
    const ready = textures[name + "Ready"] = { value: 0 };
    loadPicture(base + file + ".webp").then(tex => {
      if (repeat) tex.wrapS = THREE.RepeatWrapping;
      tex.anisotropy = LOW ? 2 : 4;
      map.value = tex;
      ready.value = 1;
    }, () => console.warn("Island scenery unavailable:", file));
  }
  load("uPanorama", "sky", true);
  load("uLandColor", "diff");
  load("uLandNormal", "nor_gl");
  load("uConstruction", "building-diff");
  load("uConstructionNormal", "building-nor_gl");

  // Regional scans are requested on first arrival. Register the uniform
  // objects before Three compiles the shared ground and building materials.
  const scans = {uStone:"stone", uStoneN:"stone-normal", uSlabs:"paving", uSlabsN:"paving-normal"};
  for (const name of Object.keys(scans)) {
    textures[name] = { value:null };
    textures[name+"Ready"] = { value:0 };
  }
  textures.uRoofs = { value:null };
  let requested=false;
  function loadMalta() {
    if (requested) return;
    requested=true;
    for (const [name,file] of Object.entries(scans)) {
      loadPicture("/world/malta/materials/"+(LOW?"compact/":"")+file+".webp").then(tex=>{
        tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
        tex.anisotropy=LOW?2:4;
        textures[name].value=tex;
        textures[name+"Ready"].value=1;
      },()=>console.warn("Using fallback material for",file));
    }
  }

  // Sum periodic directional waves into a seamless slope field. Scrolling two
  // copies of this tile at different angles keeps ripples from moving in lockstep.
  function waterTile() {
    const size = 256, count = size * size, rng = mulberry32(271);
    const data = new Uint8Array(count * 4), wave = new Float32Array(size);
    const dx = new Float32Array(count), dz = new Float32Array(count);
    for (let k = 0; k < 24; k++) {
      const angle = rng() * Math.PI, f = 3 * Math.pow(18, k / 24);
      const x = Math.round(f * Math.cos(angle)), z = Math.round(f * Math.sin(angle));
      const phase = rng() * TAU, gain = (.093 + .02 * rng()) / f;
      for (let i = 0; i < size; i++) wave[i] = Math.cos(TAU * i / size + phase) * gain;
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        const s = wave[(x * i + z * j) & 255], n = size * j + i;
        dx[n] += x * s;
        dz[n] += z * s;
      }
    }
    for (let i = 0; i < count; i++) {
      data[4 * i] = clamp(128 + dx[i] * 160, 0, 255);
      data[4 * i + 1] = clamp(128 + dz[i] * 160, 0, 255);
      data[4 * i + 2] = rng() * 255;
      data[4 * i + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, size, size);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = tex.needsUpdate = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  // Each 512-pixel quarter repeats by itself. Mirrored copies would draw faces and butterflies into the ground.
  // The derivatives come from the place before wrapping. WebGL 1 can't pass them on and still mirrors.
  // The inset keeps the next quarter out of the coarser mip levels.
  const terrain = `
    uniform sampler2D uLandColor, uLandNormal;
    uniform float uLandColorReady, uLandNormalReady;
    #if __VERSION__ >= 300
      #define LAND(map, uv, p) textureGrad(map, uv, .5 * dFdx(p), .5 * dFdy(p))
      #define LAND_WRAP(p) fract(p)
      #define LAND_SIDE(p) vec2(1.)
      #define LAND_INSET .06
    #else
      #define LAND(map, uv, p) texture2D(map, uv)
      #define LAND_WRAP(p) abs(fract(.5 * (p)) * 2. - 1.)
      #define LAND_SIDE(p) sign(fract(.5 * (p)) - .5)
      #define LAND_INSET .24
    #endif
    vec2 landUV(vec2 p, vec2 tile) {
      vec2 inset = clamp(fwidth(p), vec2(.002), vec2(LAND_INSET));
      return .5 * (tile + clamp(LAND_WRAP(p), inset, 1. - inset));
    }
    vec2 reliefAt(vec2 uv, vec2 p) {
      return (LAND(uLandNormal, uv, p).rg * 2. - 1.) * LAND_SIDE(p) * vec2(1., -1.);
    }
  `;

  // Align the photographed sky's solar azimuth and elevation with the key
  // light. Re-light the cloud layer for sunrise, evening and the night cycle.
  const skyCoords = `
    vec2 skyUV(vec3 ray, vec3 sun) {
      float az = atan(ray.x, ray.z) - atan(sun.x, sun.z);
      float lat = asin(clamp(ray.y, 0., .99999)), elevation = asin(clamp(sun.y, .14, .99));
      float v = lat < elevation ? .267 * lat / elevation :
        .267 + .233 * (lat - elevation) / (1.5707963 - elevation);
      return vec2(.593 + az * .15915494, .5 + v);
    }`;
  // The clouds as a picture that crosses the land with the wind (engine/weather.js). A place lies in the shadow of the cloud
  // that the same function draws in the sky, before the sun.
  const clouds = `
    uniform vec4 uWeather; uniform vec2 uDrift; uniform sampler2D uClouds;
    float cloudAt(vec2 p) {
      p -= uDrift;
      return .68 * texture2D(uClouds, p / 1500.).r + .32 * texture2D(uClouds, p.yx / 2630. + .37).r;
    }
    float cloudEdge() { return .8 - .55 * uWeather.x; }
    float cloudShade(vec2 p) {
      return uWeather.w < .01 ? 1. : 1. - uWeather.w * smoothstep(cloudEdge(), cloudEdge() + .13, cloudAt(p));
    }`;
  // Rings of the drops that hit wet ground or the sea, as a slope for the normal of the surface.
  const rings = `
    vec2 rainRings(vec2 p, float time) {
      vec2 slope = vec2(0.);
      for (int k = 0; k < 2; k++) {
        vec2 q = p * (k == 0 ? 2.3 : 3.1) + float(k) * 7.7, cell = floor(q);
        vec3 r = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
        float age = fract(time * (1.1 + .5 * r.z) + r.x);
        vec2 way = fract(q) - .5 - (r.xy - .5) * .36;
        float d = length(way), ring = d - age * .44;
        slope += way / max(d, .001) * sin(ring * 62.) * smoothstep(.09, 0., abs(ring)) * (1. - age) * (1. - age);
      }
      return slope;
    }`;
  const skyShader = skyCoords + clouds + `
    uniform vec3 uSkyTop, uSkyLow, haze, uSun, uSunCol;
    uniform float uNight, uTime, uPanoramaReady;
    uniform sampler2D uPanorama;
    varying vec3 vP;
    float starHash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    void main() {
      vec3 d = normalize(vP);
      float y = max(0., d.y), sun = clamp(dot(d, uSun), 0., 1.);
      vec3 base = mix(uSkyLow, uSkyTop, pow(smoothstep(0., .83, y), .49));
      // Sample across the atan branch cut using the opposite meridian
      // to keep implicit mip selection continuous at true north.
      vec2 opposite=skyUV(vec3(-d.x,d.y,-d.z),uSun)+vec2(.5,0.);
      // The clouds drift about a degree in twelve seconds, for some minutes one way and then back, so that the photo never
      // leaves its sun behind. Clouds near the horizon are far away and move less; the glow round the sun stays in place.
      vec2 drift=vec2(.0159*sin(uTime*.014)*smoothstep(0.,.3,d.y)*smoothstep(0.,.5,acos(sun)),0.);
      vec3 photo=mix(texture2D(uPanorama,opposite+drift).rgb,
        texture2D(uPanorama,skyUV(d,uSun)+drift).rgb,smoothstep(-.86,-.78,d.z));
      float fair = smoothstep(.28, .75, uSun.y);
      float density = smoothstep(.44, .92, photo.r + .34 * (photo.r - photo.b));
      vec3 day = mix(base * (.69 + .45 * photo.b), photo, .2 + .49 * fair);
      vec3 clouds = mix(vec3(.55, .50, .54), vec3(1., .84, .69), photo.r);
      day = mix(day, clouds, density * (1. - fair));
      vec3 c = mix(base, mix(day, base * (.77 + .43 * photo.r), uNight), uPanoramaReady);
      if(cameraPosition.x>8000.) {
        vec3 clearSky=mix(vec3(.86,.904,.96),vec3(.07,.285,.666),pow(y,.5));
        c=mix(c,clearSky,(.8-.43*density)*(1.-uNight));
        // The blue sky opposite the light deepens above the open square.
        float blue=(1.-smoothstep(65.,235.,distance(cameraPosition.xz,vec2(42316.3,22686.4))))
          *(1.-smoothstep(.2,.73,sun))*(1.-uNight)*smoothstep(.01,.5,y);
        c*=1.-blue*vec3(.47,.28,.17)*(1.-.72*density);
      }
      c += uSunCol * (pow(sun, 21.) * .095 + pow(sun, 420.) * .34) * (1. - .8 * uNight);
      c = mix(c, vec3(1., .984, .89), smoothstep(.99985, .99996, sun));
      bool malta = cameraPosition.x > 8000.;
      // Over Malta stars wait until the sun is gone, and the lit towns leave only the brighter ones.
      float starlight = malta ? smoothstep(.6, .95, uNight) : uNight;
      if (starlight > .05 && y > .02) {
        vec2 q = vec2(atan(d.x, d.z) * 62., y * 102.), i = floor(q);
        float r = starHash(i);
        vec2 f = fract(q) - .5 - (vec2(starHash(i + 3.), starHash(i + 7.)) - .5) * .54;
        if (malta) {
          float level = sqrt(1. - y * y), size = starHash(i + 11.);
          f *= vec2(level, .61 / max(.2, level)) * mix(2.2, 1.2, size * size);   // round, and most of them faint
          starlight *= .16 + .84 * pow(size, 5.);
        }
        c += step(.954, r) * (1. - smoothstep(.012, .112, length(f))) * starlight
          * smoothstep(.02, .25, y) * (.78 + .22 * sin(uTime * 2. + r * 90.)) * (1. - density);
      }
      if (uWeather.x > .06 && y > .005) {
        // The clouds of the weather, 900 m up: pale rims, darker bellies, and over a closed sky one uneven grey.
        vec2 over = cameraPosition.xz + (d.xz / max(d.y, .035) - uSun.xz / max(uSun.y, .2)) * 900.;
        float body = cloudAt(over) + .13 * (texture2D(uClouds, (over - uDrift) / 410.).r - .5)
          + .06 * (texture2D(uClouds, (over.yx - uDrift.yx) / 133.).r - .5) * smoothstep(.05, .3, d.y);
        float edge = cloudEdge(), shut = smoothstep(.7, 1., uWeather.x), veil = smoothstep(edge - .05, edge + .17, body) * smoothstep(.06, .2, uWeather.x);
        veil = max(veil, shut * .97);
        // Single clouds are white at the rim and grey below; a closed sky only has darker and paler places.
        float thick = mix(smoothstep(edge + .06, edge + .4, body), smoothstep(.2, .85, body), shut), tone = dot(mix(uSkyLow, haze, .5), vec3(.3, .55, .15));
        vec3 pale = mix(vec3(1.02, 1.01, 1.) * (tone * .4 + .6), vec3(.97, 1., 1.03) * tone * 1.04, max(uNight, shut));
        pale = mix(pale, vec3(.1, .105, .125), uNight);
        vec3 belly = pale * mix(.72, .8 - .08 * uWeather.z, shut);
        c = mix(c, mix(pale, belly, thick) + uSunCol * .12 * pow(sun, 6.) * (1. - thick) * (1. - uNight), veil);
      }
      gl_FragColor = vec4(mix(haze, c, smoothstep(-.015, .117, d.y)), 1.);
    }`;
  textures.uWave = { value: waterTile() };
  return { textures, loadMalta, terrain, skyCoords, skyShader, clouds, rings };
})();
