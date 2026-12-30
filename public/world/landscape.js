// The atlases are display-space albedo and OpenGL tangent normals. The shader
// converts only albedo to linear light. A missing file leaves its analytic
// fallback active rather than preventing startup.
"use strict";
const landscape = (() => {
  const loader = new THREE.TextureLoader();
  const textures = {};
  const base = LOW ? "/world/landscape/compact/" : "/world/landscape/";
  function load(name, file, repeat = false) {
    const map = textures[name] = { value: null };
    const ready = textures[name + "Ready"] = { value: 0 };
    loader.load(base + file + ".webp", tex => {
      if (repeat) tex.wrapS = THREE.RepeatWrapping;
      tex.anisotropy = LOW ? 2 : 4;
      map.value = tex;
      ready.value = 1;
    }, undefined, () => console.warn("Island scenery unavailable:", file));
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
      loader.load("/world/malta/materials/"+(LOW?"compact/":"")+file+".webp",tex=>{
        tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
        tex.anisotropy=LOW?2:4;
        textures[name].value=tex;
        textures[name+"Ready"].value=1;
      },undefined,()=>console.warn("Using fallback material for",file));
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

  // Mirror each 512-pixel quadrant independently. Inset by the pixel footprint
  // to prevent adjacent materials bleeding into the coarser mip levels.
  const terrain = `
    uniform sampler2D uLandColor, uLandNormal;
    uniform float uLandColorReady, uLandNormalReady;
    vec2 landUV(vec2 p, vec2 tile) {
      vec2 inset = clamp(fwidth(p), vec2(.002), vec2(.24));
      return .5 * (tile + clamp(abs(fract(.5 * p) * 2. - 1.), inset, 1. - inset));
    }
    vec2 reliefAt(vec2 uv, vec2 p) {
      vec2 slope = texture2D(uLandNormal, uv).rg * 2. - 1.;
      return slope * sign(fract(.5 * p) - .5) * vec2(1., -1.);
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
  const skyShader = skyCoords + `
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
      vec3 photo=mix(texture2D(uPanorama,opposite).rgb,
        texture2D(uPanorama,skyUV(d,uSun)).rgb,smoothstep(-.86,-.78,d.z));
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
      if (uNight > .05 && y > .02) {
        vec2 q = vec2(atan(d.x, d.z) * 62., y * 102.), i = floor(q);
        float r = starHash(i);
        vec2 f = fract(q) - .5 - (vec2(starHash(i + 3.), starHash(i + 7.)) - .5) * .54;
        c += step(.954, r) * (1. - smoothstep(.012, .112, length(f))) * uNight
          * smoothstep(.02, .25, y) * (.78 + .22 * sin(uTime * 2. + r * 90.)) * (1. - density);
      }
      gl_FragColor = vec4(mix(haze, c, smoothstep(-.015, .117, d.y)), 1.);
    }`;
  textures.uWave = { value: waterTile() };
  return { textures, loadMalta, terrain, skyCoords, skyShader };
})();
