// A compressed interpretation of the excavations and the Somma–Vesuvius massif.
// The Forum's axis points through the Capitolium to the summit. Local +z points
// away from Vesuvius. All engine calls and travel destinations use world metres.
"use strict";
const vesuvio = (() => {
  const VX = 2820, VZ = -310, PX = 3090, PZ = 1030, floor = 16;
  const axis = Math.atan2(PX - VX, PZ - VZ), quarter = Math.PI / 2;
  const city = (u, v) => {
    const [x, z] = turn(u, v, axis);
    return [PX + x, PZ + z];
  };
  const cityEdge = (x, z) => {
    const dx = x - PX, dz = z - PZ;
    const u = dx * Math.cos(axis) - dz * Math.sin(axis), v = dx * Math.sin(axis) + dz * Math.cos(axis);
    return Math.max(Math.abs(u - 55) - 138, Math.abs(v) - 91);
  };
  // The coastal plain narrows to the west, opening onto the Bay of Naples.
  function distance(x, z) {
    const bay = Math.hypot((x - 1330) * .94, z - 2130) - 1520;
    const edge = Math.min(x - 1030, 4970 - x, z + 1970, 1970 - z, bay);
    return edge + 27 * noise(x * .009, z * .009) + 7 * noise(x * .035, z * .035);
  }
  // Terrain, shadows and planting all request the same four corners repeatedly.
  // Cache a small rolling grid keyed by full address, allocated only on a visit.
  let heights, keys;
  function height(x, z) {
    if (x % 2 || z % 2) return elevation(x, z);
    if (!heights) {
      heights = new Float32Array(256 * 256);
      keys = new Int32Array(heights.length).fill(-1);
    }
    const slot = ((x / 2 & 255) << 8) | (z / 2 & 255), key = x * 8192 + z;
    if (keys[slot] !== key) {
      keys[slot] = key;
      heights[slot] = elevation(x, z);
    }
    return heights[slot];
  }
  function elevation(x, z) {
    const edge = cityEdge(x, z);
    if (edge <= 0) return floor;
    const shore = distance(x, z);
    if (shore < -80) return -9;
    const X = x - VX, Z = z - VZ, a = Math.atan2(X, Z), r = Math.hypot(X, Z);
    const base = 14 + 9 * noise(x * .005, z * .005) + 2.1 * noise(x * .018, z * .018);
    const foothills = 55 * smooth(1160, 340, r) + 56 * smooth(900, 235, r);
    // Steep young cone in an older, north-facing crescent. A steep inner scarp
    // and a much gentler outer gradient enclose the Valle del Gigante.
    const somma = Math.hypot(X + 28, Z - 18) - 407 - 28 * Math.sin(4 * a) - 21 * Math.cos(7 * a);
    const teeth = 14 * Math.sin(a * 11) + 6 * Math.cos(a * 23) + 11 * noise(X * .03, Z * .03);
    const ridge = (110 + teeth) * smooth(.36, -.35, Math.cos(a))
      * (somma < 0 ? smooth(-110, -8, somma) : (1 - smooth(0, 520, somma)) ** 2);
    const rim = Math.hypot(X, 1.24 * Z) - 61 - 2.6 * Math.sin(5 * a) - 2 * Math.sin(9 * a);
    const cone = Math.max(0, 147 - .68 * Math.max(0, rim - 2)) ** 1.06 / 1.38;
    const scarp = smooth(-3, -20, rim) * smooth(-49, -34, rim);
    const crater = 62 * smooth(-2, -43, rim) + scarp * (4 * Math.sin(25 * a) + 2.6 * noise(X * .2, Z * .2));
    const lip = (5 * Math.sin(3 * a) + 3 * Math.cos(7 * a) - 5 * Math.cos(a))
      * (1 - smooth(5, 52, Math.abs(rim)));
    // Radial drainage cuts, cross-slope erosion and smaller scoria outcrops.
    const gullies = Math.abs(Math.sin(a * 21 + 1.4 * Math.sin(8 * a) + noise(X * .016, Z * .016)));
    const erosion = (8 * (gullies - .65) + 6 * noise(X * .032, Z * .032) + 2.2 * noise(X * .104, Z * .104))
      * smooth(45, 136, r) * (1 - smooth(485, 1120, r));
    const inland = Math.max(2, base + foothills + ridge + cone - crater + lip + erosion);
    const coast = lerp(-9, 0, smooth(-80, 0, shore)) + inland * smooth(0, 135, shore);
    return lerp(floor, coast, smooth(0, 110, edge));
  }
  const pathRadius = a => 61 + 2.6 * Math.sin(5 * a) + 2 * Math.sin(9 * a);
  function color(x, z, y) {
    const X = x - VX, Z = z - VZ, r = Math.hypot(X, 1.24 * Z);
    const broad = noise(.011 * x, .011 * z), local = noise(.083 * x, .083 * z);
    const grass = 1 + .21 * broad + .09 * local, rock = 1 + .17 * local + .09 * noise(.22 * x, .22 * z);
    if (cityEdge(x, z) < 0) return [155 * grass, 149 * grass, 94 * grass];
    if (r < 78 && Math.abs(r - pathRadius(Math.atan2(X, Z))) < 2.4) return [182, 141, 104];
    if (r < 59) {
      const seam = y + 2.5 * local + 3 * broad;
      const basalt = smooth(.04, .67, Math.sin(.42 * seam) + .31 * Math.cos(.26 * seam));
      const stratum = (.7 + .32 * smooth(195, 257, y)) * (1 + .28 * local + .14 * noise(.35 * x, .35 * z));
      return [(154 - 68 * basalt) * stratum, (103 - 24 * basalt) * stratum, (78 + 3 * basalt) * stratum];
    }
    const ash = smooth(145, 203, y + 25 * broad + 11 * local);
    const trees = smooth(22, 83, y) * (1 - .32 * broad);
    return [lerp((138 - 65 * trees) * grass, 126 * rock, ash),
      lerp((146 - 47 * trees) * grass, 99 * rock, ash),
      lerp((82 - 26 * trees) * grass, 85 * rock, ash)];
  }

  const stop = (name, u, v, yaw, about) => {
    const [x, z] = city(u, v);
    return { name, x, z, yaw: yaw + axis, about };
  };
  const places = [
    stop("Pompei · Foro", 0, 10, Math.PI, "The Forum was Pompeii’s civic heart. Look past the Temple of Jupiter to Mount Vesuvius."),
    stop("Via dell’Abbondanza", 28, 13, quarter, "Follow the basalt street past raised pavements, shop counters and the courtyards of Roman houses."),
    stop("Anfiteatro", 137, 44, Math.PI - .36, "Stone seating rises around the oval arena at the eastern end of the ancient city."),
    { name: "Vesuvio · Gran Cono", x: VX, z: VZ + 49, yaw: Math.PI, about: "The crater is elliptical. Beyond it rises Monte Somma, the remnant of an older volcano." },
    { name: "Monte Somma", x: VX - 28, z: VZ - 378, yaw: .07, about: "The Valle del Gigante separates Monte Somma’s broken ridge from the younger cone of Vesuvius." },
  ];
  const stone = ["#bdae96", "#cfc1a9", "#ac9f8e", "#d9cdb4", "#b5afa3"];
  const tuff = ["#88664d", "#916145", "#6c584e", "#a9856c", "#a56b4d", "#917764"];
  const lava = ["#75675c", "#615852", "#807269", "#665f56", "#98816c", "#59534e"];
  const basalt = ["#625e5c", "#746e68", "#67615f", "#777067", "#585556"];
  const cream = "#e4d2ae", rust = "#ab5132", ochre = "#d79751", ink = "#453735";
  const pick = (p, i, j) => p[Math.floor(hash2(i, j) * p.length)];
  function place(u, v, near, far, y = 0, angle = 0) {
    const [x, z] = city(u, v);
    W3D.put(x, z, near, far, { y: floor + y, ry: axis + angle });
  }
  function block(u, v, w, d, h, y = 0, a = 0) {
    const [x, z] = city(u, v);
    W3D.block(x, z, w, d, axis + a, floor + y - .04, floor + y + h, h > 1.3);
    W3D.plat(x, z, w, d, axis + a, floor + y + h);
  }
  function slab(u, v, w, d, h, c, y = 0, a = 0) {
    block(u, v, w, d, h, y, a);
    const draw = M => M.box(w, h, d, c, 0, 0, 0, { trim: 3 });
    place(u, v, draw, draw, y, a);
  }
  // Individual courses of tuff and tile, with an eroded crest and exposed mortar.
  function wall(u, v, w, h, sideways = false, y = 0, d = .57) {
    const a = sideways ? quarter : 0, seed = Math.round(u * 123 + v * 457);
    block(u, v, w, d, h, y, a);
    const dark = hash2(seed,54)<.46, palette=dark?lava:tuff;
    const mass = M => M.box(w, h, d, dark?"#776659":"#95705a", 0, 0, 0, { trim: 1 });
    place(u, v, M => {
      const n = Math.ceil(w / .92), rows = Math.max(1, Math.round(h / .37)), step = h / rows;
      M.box(w,h-step*.53,d,"#a08a71",0,0,0,{trim:3});
      for (let j = 0; j < rows; j++) {
        const shift = j % 2 ? .44 : 0;
        const edge=i=>clamp(i-shift+(i>0&&i<n ? .41*(hash2(i+seed,j+19)-.5):0),0,n);
        for (let i = 0; i < n + (j % 2); i++) {
          const lo = edge(i), hi = edge(i+1);
          const b = (hi - lo) * w / n - .024, x = (lo + hi - n) * .5 * w / n;
          const c = pick(palette, seed + i, j), dy = j * step + .012;
          if (j===rows-1) {
            const top=step*(.51+1.12*hash2(i+seed,j));
            M.box(b,top,d+.058,c,x,dy,0,{tx:.77+.21*hash2(i+11,seed),tz:.9,trim:3});
            if(hash2(i,seed)<.19) M.tuft(x,dy+top-.035,.04,.22,"#626239","#999c50");
          } else for(const s of [-1,1]){
            // Broken corners and differently sized facing stones expose the mortar.
            const f=M.n,rgb=rgbOf(c),slip=.061*hash2(i,j+seed);
            M.room(4,6);
            for(const [a,k] of [[-1,0],[1,0],[1,1],[-1,1]]){
              const t=k?1:.82;
              M.v(x+a*(b*.5-(k?slip:0)),dy+k*(step-.024),s*(d*.5+.014+k*.017),rgb[0]*t,rgb[1]*t,rgb[2]*t,24);
            }
            if(s>0){M.t(f,f+1,f+2);M.t(f,f+2,f+3);}
            else {M.t(f,f+2,f+1);M.t(f,f+3,f+2);}
          }
        }
      }
      if(h>1.7)for(const s of [-1,1]){
        const span=w*(.54+.42*hash2(seed,s));
        for(let k=0;k<2;k++) M.pane(span,.072,k?rust:"#874930",s*(w-span)/2,h*.58+k*.09,s*(d/2+.04),{ry:s<0?Math.PI:0});
      }
    }, mass, y, a);
  }
  // Stacked drums with vertical flutes. Short shafts deliberately lack capitals.
  function column(u, v, h, y = 0, r = .35, brick = false) {
    const [x, z] = city(u, v), intact = h >= 3.7;
    W3D.round(x, z, r * 1.08, h, floor + y);
    const c = brick ? "#b96546" : cream;
    place(u, v, M => {
      M.box(2.68 * r, .18, 2.68 * r, pick(stone, u, v), 0, 0, 0);
      M.cyl(1.23 * r, 1.14 * r, .14, 12, c, 0, .18, 0);
      const n = brick ? 12 : 24, len = h - .32 - (intact ? .41 : 0);
      const rings = Math.max(1, Math.ceil(len / (brick ? .29 : 1.07)));
      for (let j = 0; j < rings; j++) {
        const f = M.n, rgb = rgbOf(brick ? pick(tuff, u * 15, j) : pick(stone, u * 3 + v, j));
        M.room(n * 2 + 1, n * 9);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, rad = r * (i % 2 && !brick ? .924 : 1);
          for (let k = 0; k < 2; k++) {
            const t = (j + k) / rings, radius = rad * (1 - .16 * t) * (k ? .982 : 1);
            const tint = (k ? 1 : .85) * (i % 2 ? .93 : 1);
            const breakage=!intact && k && j===rings-1 ? r*(.37*Math.sin(a+u)+.2*hash2(i,v)) : 0;
            M.v(Math.sin(a) * radius, .32 + t * len+breakage, Math.cos(a) * radius, rgb[0] * tint, rgb[1] * tint, rgb[2] * tint, brick ? 8 : 24);
          }
        }
        const top = M.v(0, .32 + (j + 1) * len / rings, 0, ...rgb);
        for (let i = 0; i < n; i++) {
          const a = f + i * 2, b = f + ((i + 1) % n) * 2;
          M.t(a, b, a + 1); M.t(a + 1, b, b + 1); M.t(top, a + 1, b + 1);
        }
      }
      if (intact) {
        M.cyl(r * .91, r * 1.25, .2, 12, c, 0, h - .41, 0);
        M.box(r * 2.75, .21, r * 2.75, cream, 0, h - .21, 0);
      }
    }, M => {
      M.cyl(r,.84*r,h,8,c);
      if(intact)M.box(r*2.73,.21,r*2.73,cream,0,h-.21,0);
    }, y);
  }

  function arch(u, v, a = 0, radius = 1.55, spring = 2.9, depth = 1.22) {
    const trim = .48, width = 2 * (radius + trim);
    for (const s of [-1, 1]) {
      const [dx, dz] = turn(s * (radius + .46), 0, a);
      block(u + dx, v + dz, .92, depth, spring + radius + trim, 0, a);
    }
    const piers = M => {
      for (const s of [-1, 1]) M.box(.92, spring + radius + trim, depth, "#ad7255", s * (radius + .46), 0, 0, { trim: 1 });
      M.box(width + .88, .39, depth, "#ad7255", 0, spring + radius + trim, 0, { trim: 1 });
    };
    place(u, v, M => {
      piers(M);
      for (const s of [-1, 1]) {
        M.box(1.1, .38, depth + .15, "#927762", s * (radius + .46), 0, 0);
        M.box(1.08, .16, depth + .16, cream, s * (radius + .46), spring - .16, 0);
      }
      // Radial voussoirs, including a slightly proud keystone.
      for (let j = 0; j < 13; j++) {
        const lo = j * Math.PI / 13, hi = (j + 1) * Math.PI / 13;
        const f = M.n, rgb = rgbOf(j === 6 ? cream : pick(tuff, j, u));
        M.room(8, 24);
        for (const s of [-1, 1]) for (const [ang, r] of [[lo, radius], [lo, radius + trim], [hi, radius + trim], [hi, radius]]) {
          M.v(r * Math.cos(ang), spring + r * Math.sin(ang), s * (depth / 2 + (j === 6 ? .11 : .04)), ...rgb);
        }
        for (const [i, k, l] of [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]]) M.t(f + i, f + k, f + l);
        const outer = radius + trim, top = spring + outer;
        M.room(8, 12);
        for (const side of [-1, 1]) {
          const p = M.n;
          for (const t of [lo, hi]) for (const y of [spring + outer * Math.sin(t), top])
            M.v(outer * Math.cos(t), y, side * (depth / 2 - .01), 162, 99, 71, 8);
          if (side === 1) { M.t(p, p + 1, p + 2); M.t(p + 1, p + 3, p + 2); }
          else { M.t(p, p + 2, p + 1); M.t(p + 1, p + 2, p + 3); }
        }
      }
      M.box(width + 1.12, .2, depth + .21, "#d0b99a", 0, spring + radius + .8, 0);
    }, piers, 0, a);
  }
  // The outline of a round or oval floor, as points on the map.
  const ring = (u, v, ru, rv, n) =>
    Array.from({ length: n }, (_, i) => city(u + ru * Math.sin(i * TAU / n), v + rv * Math.cos(i * TAU / n)));
  // Pavers are split into small chunks so the near mesh never spans the whole city.
  function paving(u, v, w, d, stonework, cols, rows, h = .055) {
    const bed = M => M.floor(w, d, stonework === basalt ? "#494541" : "#a89578", 0, 0, 0,{trim:3});
    // Emma stands on the stones, not on the bed under them.
    W3D.plat(...city(u, v), w, d, axis, floor + h + (stonework === basalt ? .03 : .013));
    place(u, v, M => {
      bed(M);
      for (let j = 0; j < rows; j++) {
        const shift = j % 2 ? .5 : 0;
        for (let i = 0; i < cols + (j % 2); i++) {
          const edge=k=>clamp(k-shift+(stonework===basalt && k>0 && k<cols ? .47*(hash2(k+u,j+v)-.5) : 0),0,cols);
          const a = edge(i), b = edge(i+1);
          const x = (a + b - cols) * w / cols / 2, z = (j + .5) * d / rows - d / 2;
          const c = pick(stonework, i + u, j + v), half = (b - a) * w / cols * .5 - .012, span = d / rows * .5 - .013;
          if (stonework !== basalt) {
            const missing = hash2(i + u * 14, j + v * 61);
            if (missing < .034) {
              M.floor(half * 2, span * 2, "#957e63", x, .012, z, { trim: 3 });
              for (let q = -1; q <= 1; q++) M.tuft(x + q * half * .53, .012, z + q * .095, .13, "#767044", "#b6ae73");
            } else {
              M.floor(half * 2, span * 2, c, x, .013, z, { ry: (hash2(i, j) - .5) * .023, trim: 3 });
              if(missing>.943) {
                const t=(hash2(i+14,j)-.5)*.67;
                M.floor(.019,span*1.1,"#736b60",x+.09,.018,z-span*.47,{ry:t});
                M.floor(.017,span*1.04,"#847e70",x+.09,.018,z+span*.48,{ry:-t});
              }
            }
            continue;
          }
          // Each lava block is worn in the middle and chipped at the corners.
          const rgb = rgbOf(c), f = M.n;
          if(v===13 && (j===2||j===5)){
            // Carve a shallow rut into the road mesh. The channel follows
            // the same curve at neighbouring block edges and stops at joints.
            const sign=Math.sign(z);
            M.room(10,24);
            for(let row=0;row<5;row++){
              const end=row===0||row===4,low=row===2;
              const tint=end ? .83 : low ? .61+.21*hash2(i+u,j) : 1;
              for(const s of [-1,1]){
                const X=x+s*half*(end ? .71+.23*hash2(i+u,j+s) : 1);
                const Z=end ? z+(row===0?-span:span) : sign*.883+.037*Math.sin((X+u)*.41)+(row-2)*.084;
                M.v(X,end ? .008 : low ? .009 : .032,Z,rgb[0]*tint,rgb[1]*tint,rgb[2]*tint,7);
              }
              if(row){
                const a=f+(row-1)*2;
                M.t(a,a+2,a+1);M.t(a+1,a+2,a+3);
              }
            }
            continue;
          }
          M.room(9, 24);
          M.v(x, .024 + .012 * hash2(j + u, i), z, ...rgb, 7);
          for (let k = 0; k < 8; k++) {
            const side = k === 0 || k === 3 || k === 4 || k === 7;
            const wear = .45 + .47 * hash2(i + 17 * j + u, 106 * k + v);
            const X = (k < 2 || k > 5 ? -1 : 1) * half * (side ? 1 : wear);
            const Z = (k < 4 ? -1 : 1) * span * (side ? wear : 1);
            M.v(x + X, .007, z + Z, rgb[0] * .84, rgb[1] * .84, rgb[2] * .84, 7);
            M.t(f, f + (k + 1) % 8 + 1, f + k + 1);
          }
        }
      }
    }, bed, h);
  }
  // Fragments of the upper order and its dentilled cornice survive above
  // the lower colonnade. Keep the missing bays open to the western precinct.
  function upperOrder(x,z,count) {
    const profile=(M,near)=>{
      const w=3.15*(count-1)+1.03;
      M.box(w, .46, 1.13,"#a7937b",0,5.08,0,{trim:3});
      M.box(w+.28,.18,1.39,cream,0,5.54,0);
      if(near)for(let j=0;j<Math.floor(w/.31);j++)
        M.box(.16,.23,1.24,stone[j%5],.19+j*.31-w/2,5.29,0);
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*3.15,h=i===count-1?1.17:2.91;
        M.box(.72,.19,.72,cream,u,5.72,0);
        M.cyl(.239,.218,h,near?12:7,stone[i%5],u,5.91,0);
        if(h>2){
          M.cyl(.241,.36,.18,9,cream,u,5.91+h,0);
          M.box(.78,.146,.75,cream,u,6.09+h,0);
        }
      }
    };
    place(x,z,M=>profile(M,true),M=>profile(M,false),0,quarter);
  }
  function forum() {
    for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) paving(i * 8, j * 10, 8, 10, stone, 6, 10);
    // Fallen shafts, still fluted along the sides, with a ragged fracture.
    for (const [u, v, ry] of [[-5.9, 6, -.37], [6.4, 3, .71], [6.7, -14, -.15], [-11, 17, .23]]) {
      block(u, v, 2.14, .76, .79, 0, ry);
      place(u, v, M => {
        const f = M.n, n = 24;
        M.room(2 * n + 2, n * 12);
        M.v(-1.04, .407, 0, 186, 152, 114, 7);
        M.v(1.03, .407, 0, 201, 180, 145, 7);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, r = i % 2 ? .342 : .395;
          const y = .407 + r * Math.cos(a), z = r * Math.sin(a);
          M.v(-1.04, y, z, 199, 184, 155, 7);
          M.v(.94 + .31 * hash2(i, v), y, z, 216, 197, 163, 7);
          const p = f + 2 + 2 * i, q = f + 2 + 2 * ((i + 1) % n);
          M.t(p, q, p + 1); M.t(q, q + 1, p + 1);
          M.t(f, q, p); M.t(f + 1, p + 1, q + 1);
        }
        for (let i = 0; i < 5; i++) {
          M.box(.19, .11, .24, stone[i], 1.22 + .17 * i, 0, Math.sin(i * 2) * .31, { ry: i, tx: .58 });
          M.tuft(.29 * i, 0, .44 + .09 * Math.cos(i), .29, "#62652e", "#9f9e54");
        }
      }, null, .063, ry);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        const v = -18 + j * 3.15;
        if (j === 9 || j === 10) continue;
        const h = j < 4 || (s < 0 && j > 5) || j === 6 ? 4.45 : .62 + hash2(s, j) * 2.65;
        column(10.4 * s, v, h, .06);
        if (j < 3 || (s < 0 && (j === 6 || j === 7 || j === 11 || j === 12))) {
          place(10.4 * s, v + 1.575, M => {
            M.box(.89, .44, 3.15, "#d7c6a8", 0, 4.51, 0);
            M.box(1.09, .13, 3.15, "#e9dfc7", 0, 4.95, 0);
            M.box(.98, .09, 3.15, "#bba889", 0, 4.62, 0);
          }, M => M.box(.98, .58, 3.15, cream, 0, 4.51, 0));
        }
      }
      for (const v of [-12, -3, 5, 19]) {
        slab(s * 8, v, 1.56, 1.72, .26, "#c6ab89");
        slab(s * 8, v, 1.2, 1.38, .81, "#ad886c", .26);
        slab(s * 8, v, 1.42, 1.58, .14, cream, 1.07);
      }
      arch(s * 10.1, -22.5);
      upperOrder(s*10.4,-13.275,4);
      // Curb and remaining retaining masonry on either side of the podium.
      wall(s*7.29,-24.68,3.2,1.15,true);
      for(const v of [-16.7,-8.1,1.35,16.84]){
        const x=s*9.12;
        place(x,v,M=>{
          for(let j=0;j<5;j++){
            const a=hash2(v,j)*TAU;
            M.box(.36+.48*hash2(j,x),.14+.15*hash2(x,j),.45,pick(stone,x,j),.42*Math.sin(a),.067,(j-2)*.49,{ry:a,tx:.84,trim:3});
          }
        });
      }
    }
    upperOrder(-10.4,4.05,3);
    // High podium and ruined cella of the Temple of Jupiter.
    slab(0, -29, 13.1, 14, 1.86, "#ad8263");
    slab(0, -29, 13.48, 14.18, .19, cream, 1.86);
    for(let j=0;j<10;j++)block(0,-21.81+.38*j,10.8,.381,2.05-.2*j);
    const risers=(M,near)=>{
      for(let j=0;j<10;j++){
        const h=2.05-j*.2,z=j*.38;
        M.box(10.8,h-.022,.381,"#82715e",0,0,z,{trim:3});
        for(let k=0;k<9;k++){
          const x=1.2*(k-4),chipped=hash2(j,k)<.16;
          const c=pick(stone,j,k);
          if(near)M.box(1.178,chipped ? .082 : .135,chipped ? .363 : .42,c,x,h-(chipped ? .081 : .123),z+.018,{trim:3});
          else {
            M.pane(1.178,.161,c,x,h-.175,z+.206,{trim:3});
            M.floor(1.178,.38,c,x,h,z,{trim:3});
          }
        }
      }
    };
    place(0,-21.81,M=>risers(M,true),M=>risers(M,false));
    // Facing and crest of the cella remain visible through the front row
    // of stumps, even when the back of the podium falls in a distant cell.
    const cella=M=>{
      for(let j=0;j<9;j++){
        const x=(j-4)*1.25, top=2.32+.59*hash2(j,53);
        M.box(1.237,top,.71,pick(lava,j,43),x,0,0,{trim:1,tx:.96});
        M.box(1.04,.17,.64,pick(tuff,16,j),x-.09,top,0,{tx:.82,trim:3});
        for(let k=0;k<4;k++)M.pane(1.19,.097,pick(tuff,j,k),x,.27+k*.51,.373);
      }
    };
    place(0,-35.67,cella,cella,2.05);
    for (const s of [-1, 1]) {
      wall(s * 6, -30.7, 10.1, 2.15, true, 2.05);
      // Dark lava and tile-facing beneath the surviving cream surface.
      place(s*5.98,-21.96,M=>{
        for(let j=0;j<5;j++){
          M.box(1.18,.324,1.04,pick(lava,s,j),0,j*.348,0,{trim:1});
          M.box(1.22,.05,1.097,rust,0,.315+j*.348,0);
        }
        M.box(1.41,.24,1.24,cream,0,1.73,0);
        for(let j=0;j<10;j++)M.box(.472,.19,.416,stone[j%5],-.38*s,1.9-j*.2,.12+j*.38,{trim:3});
      });
      for (let i = 0; i < 3; i++) column(s * (1.02 + 2.02 * i), -23.4, [.88, 1.64, 3.92][i] + (s < 0 ? .36 : 0), 2.05, .43);
      column(5.06 * s, -26.5, s > 0 ? 2.8 : 4.3, 2.05, .44);
      wall(s * 3.25, -31.4, 6.6, 1.22, true, 2.05);
    }
    block(0,-35.67,11.5,.71,2.32,2.05);
    // Sanctuary of Apollo west of the Forum.
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      column(-27 + 8 * s, -22 + i * 3.5, i % 4 === 2 ? 3.91 : 1.12 + hash2(i, s) * 2.4);
    }
    for (const v of [-1, -11, -21]) paving(-27, v, 18, 10, stone, 10, 8);
    slab(-27, -14, 9, 10, 1.43, "#b09579");
    for (let i = 0; i < 7; i++) slab(-27, -8.8 + i * .4, 6, .401, 1.4 - i * .2, stone[i % 4]);
    for (const x of [-30, -28, -26, -24]) column(x, -10, x === -26 ? 1.2 : 4, 1.43);
    for(const s of [-1,1]){
      wall(-27+s*9.34,-7.4,30,1.19,true);
      for(let i=0;i<3;i++)column(-27+s*3.17,-12.5-i*2.57,1.1+hash2(s,i)*1.75,1.43);
    }
    // Travertine altar and the sundial column stand before the temple steps.
    slab(-27,-3.41,2.34,1.23,1.02,"#bba181");
    slab(-27,-3.41,2.58,1.48,.17,cream,1.02);
    column(-31.1,-6.5,3.92,0,.26);
    place(-31.1,-6.5,M=>{
      M.box(.64,.31,.59,stone[2],0,3.92,0,{tx:.75});
      M.beam([0,4.14,.24],[0,4.53,.53],.024,ink);
    });
    for(let i=0;i<5;i++)paving(-16-i*8,13,8,5.6,basalt,10,8);
    basilica();
    macellum();
  }

  function basilica(){
    // Enter from the Forum in the east and look along the nave to the tribunal.
    for(let i=0;i<4;i++)paving(-18.6-i*7.64,26,7.64,16.82,stone,5,13);
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)wall(-18.6-i*7.64,26+s*8.46,7.6,1.08+hash2(i,s)*2.34);
      for(let i=0;i<9;i++)column(-17.4-i*2.7,26+5.25*s,.79+hash2(i,s+4)*2.55,0,.465,true);
      for(let j=0;j<2;j++)column(-14.8,26+s*(2.21+j*3.2),1.35+1.23*j);
    }
    wall(-45,26,16.97,6.58,true);
    slab(-42.76,26,4.36,12.92,1.38,"#877968");
    for(let j=-2.5;j<=2.5;j++)column(-41.2,26+j*2.16,4.58,1.38,.41);
    const court=(M,fine)=>{
      M.box(12.86,.59,1.2,stone[0],0,5.96,0,{trim:3});
      M.box(13.26,.21,1.46,cream,0,6.54,0);
      M.box(4.47,.55,1.05,stone[2],2.37,8.8,0,{trim:3});
      for(const x of [.58,4.16])M.box(.91,2.21,1.04,"#8d7664",x,6.72,0,{trim:1});
      if(fine)for(let i=0;i<6;i++){
        M.pane(.83,.93,ink,i*1.75-4.38,.27,.643);
        M.box(1.13,.14,.22,stone[0],i*1.75-4.38,1.08,.662);
      }
    };
    place(-41.2,26,M=>court(M,true),M=>court(M,false),0,quarter);
  }

  function macellum(){
    // The market's open court and circular foundation sit northeast of the Forum.
    for(let i=0;i<3;i++)paving(18.4+i*9.2,-13.3,9.2,19.4,stone,6,13);
    wall(41.4,-13.3,19.74,4.72,true);
    for(const s of [-1,1]){
      wall(14,-13.3+s*6.17,7.32,3.16,true);
      for(let i=0;i<3;i++)wall(18.53+9.12*i,-13.3+s*9.7,9.12,1.62+1.71*hash2(i,22+s));
      for(let i=0;i<5;i++)column(17.2+4.13*i,-13.3+s*6.43,i<2?3.91:1.17+hash2(i,s)*2.54,0,.267);
      if(s>0) for(let i=0;i<5;i++)wall(16.86+i*4.18,-5.49,3.42,1.53,true);
    }
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      slab(27.3+3.54*Math.sin(a),-13.3+3.54*Math.cos(a),.88,.88,.69+hash2(27,j)*.45,"#a59c8d",0,a);
    }
    W3D.skin(ring(27.3,-13.3,3.6,3.6,24),.112);
    place(27.3,-13.3,M=>{
      M.cyl(3.65,3.65,.104,24,"#78695d");
      M.cyl(3.14,3.14,.112,24,"#a79277");
      M.cyl(.61,.61,.21,10,"#77635a");
      M.cyl(.44,.44,.22,10,"#463f37");
    });
    // Fragmentary wall painting and paired marble figures in the east shrine.
    place(41,-13.3,M=>{
      M.box(9.6,3.92,.21,"#ab6548",0,.11,0,{trim:3});
      for(const s of [-1,1]){
        const x=s*2.43;
        M.box(1.82,2.71,.28,cream,x,.77,.18);
        M.pane(1.51,2.43,"#66483b",x,.91,.332);
        M.box(1.98,.21,.86,stone[1],x,.84,.39);
        M.cyl(.411,.25,1.02,9,cream,x,1.02,.524);
        M.blob(.383,.504,.23,stone[3],x,2.19,.527);
        M.blob(.183,.26,.18,cream,x,2.82,.56);
        for(const k of [-1,1])M.beam([x+k*.27,2.42,.59],[x+k*.39,1.91,.72],.089,cream);
      }
    },null,0,-quarter);
  }
  function vessel(M, x, y, z, c, s) {
    M.cyl(.07 * s, .19 * s, .39 * s, 8, c, x, y, z);
    M.cyl(.19 * s, .071 * s, .16 * s, 8, c, x, y + .39 * s, z);
    M.cyl(.07 * s, .08 * s, .16 * s, 8, c, x, y + .55 * s, z);
    M.cyl(.094 * s, .094 * s, .04 * s, 8, "#dd9c68", x, y + .71 * s, z);
    M.cyl(.068 * s, .068 * s, .015 * s, 8, ink, x, y + .741 * s, z);
    for (const side of [-1, 1]) {
      M.beam([x + side * .07 * s, y + .64 * s, z], [x + side * .2 * s, y + .63 * s, z], .022 * s, c);
      M.beam([x + side * .2 * s, y + .63 * s, z], [x + side * .16 * s, y + .42 * s, z], .022 * s, c);
    }
  }
  function shop(u, v, side, i) {
    const sheltered=i%4===2 || i===3, bakery=i%4===1;
    const h = sheltered?3.34:2.1 + hash2(i, side) * 1.3, tone = [rust, "#963c32", "#ad6b39", "#852f28"][i % 4];
    wall(u, v - side * 6.8, 8, h);
    wall(u - 3.8, v - side * 3.4, 6.4, sheltered?h:1.25 + 1.5 * hash2(side, i), true);
    wall(u - 2.46, v, 2.46, sheltered?h:1.3);
    wall(u + 2.58, v, 2.16, h);
    paving(u, v - side * 3.4, 7.5, 6.7, stone, 8, 8);
    block(u + .13, v, 2.57, .71, .2);
    // Lava jambs, a grooved sliding-shutter threshold and remnants of plaster.
    place(u,v,M=>{
      for(const s of [-1,1]){
        const x=s<0?-1.32:1.58, H=s<0&&!sheltered?1.3:h;
        M.box(.34,H+.14,.76,pick(lava,i,s),x,0,0,{trim:3});
        M.box(.469,.33,.86,stone[2],x,0,0,{trim:3});
        for(let j=0;j<H/.39-1;j++) M.pane(.34,.024,ink,x,.389*j+.33,.394*side,{ry:side<0?Math.PI:0});
      }
      M.box(2.57,.19,.71,"#797165",.13,0,0,{trim:3});
      M.floor(2.32,.046,ink,.13,.201,side*.207);
      if(!sheltered)return;
      M.box(4.86,.31,.75,"#583e31",.054,2.89,0,{trim:2});
      for(let k=-3;k<=3;k++)M.box(.182,.178,4.19,"#6e5037",k*1.07,3.31,-1.04*side,{trim:2});
      M.box(7.62,.096,4,"#8d6b50",0,3.47,-1.04*side,{trim:2});
      M.roof(7.77,.71,4.24,"#ad6440",0,3.55,-1.04*side);
      for(let j=-10;j<=10;j++) M.box(.168,.082,.29,"#b97752",j*.37,3.526,1.053*side,{tx:.71});
    },sheltered?M=>M.roof(7.77,.71,4.24,"#ad6440",0,3.55,-1.04*side):null);
    place(u, v - side * 6.48, M => {
      M.pane(6.88, 1.79, tone, 0, .13, 0);
      M.pane(6.88, .29, ink, 0, .12, .014);
      for (let j = -1; j <= 1; j++) {
        const X = j * 2.2;
        for (const s of [-1, 1]) {
          M.pane(.031, 1.22, "#eac881", X + s * .92, .52, .018);
          M.pane(1.86, .032, "#eac881", X, 1.12 + s * .6, .018);
          M.beam([X, 1.5, .033], [X + s * .35, 1.12, .033], .018, ochre);
          M.beam([X, .74, .033], [X + s * .35, 1.12, .033], .018, ochre);
        }
      }
      if(sheltered){
        // Miniature architectural frame of the painted household shrine.
        M.pane(1.57,1.21,"#cf9f63",0,.53,.058);
        for(const s of [-1,1]){
          M.box(.116,1.36,.131,cream,s*.819,.5,.11);
          M.beam([0,2.29,.15],[s*1.07,1.81,.15],.065,cream);
        }
        M.box(2.13,.11,.24,cream,0,1.76,.143);
        for(let i=-1;i<=1;i++) {
          M.box(.23,.49,.025,i?ink:rust,.46*i,.82,.103,{tx:.61});
          M.blob(.087,.101,.034,ink,.46*i,1.41,.091);
        }
      }
    }, null, 0, side < 0 ? Math.PI : 0);
    if (bakery) {
      // Double-cone lava millstones alternate with the food counters.
      for(const s of [-1,1]){
        const x=u+1.78*s, z=v-side*(3.47+.62*s);
        block(x,z,1.33,1.33,1.62);
        place(x,z,M=>{
          M.cyl(.97,.91,.29,13,"#8e806a");
          M.cyl(.691,.334,.66,11,lava[3],0,.29,0);
          M.cyl(.33,.727,.73,11,lava[5],0,.94,0);
          M.cyl(.54,.54,.021,11,"#332f2e",0,1.662,0);
          for(const k of [-1,1]){
            M.box(.36,.35,.32,lava[0],k*.39,.795,0);
            M.box(.171,.179,.331,ink,k*.39,.88,0);
          }
        },M=>M.cyl(.72,.63,1.64,7,lava[2]));
      }
      return;
    }
    if (i % 3 === 1) return;
    const x = u - 1.75, z = v - side * 1.77;
    block(x, z, 2.86, 1.03, 1);
    place(x, z, M => {
      M.box(2.86, .91, 1.03, tone, 0, 0, 0, { trim: 1 });
      M.box(2.94, .1, 1.11, "#c8b89d", 0, .91, 0);
      for(let j=0;j<7;j++) for(let k=0;k<2;k++){
        const c=pick([stone[0],stone[3],lava[3],"#ac6044","#787e64"],i+j,k+3);
        M.pane(.383,.314,c,(j-3)*.399,.157+k*.354,.535*side,{ry:side<0?Math.PI:0,trim:3});
      }
      for (let k = 0; k < 3; k++) {
        M.cyl(.31, .3, .05, 10, "#b8734d", k * .72 - 1, 1.01, 0);
        M.cyl(.237, .237, .023, 10, ink, k * .72 - 1, 1.045, 0);
      }
      vessel(M, 1.08, 1.01, .18, "#b9633f", .89);
      vessel(M, .86, 1.01, -.19, ochre, .6);
    }, M => M.box(2.86, 1, 1.03, tone));
  }

  function streets() {
    // Via dell'Abbondanza runs east. Sidewalks leave room for the solid
    // stepping stones and pairs of dark wheel tracks between them.
    for (let i = 0; i < 13; i++) {
      const u = 16 + i * 8;
      paving(u, 13, 8, 5.6, basalt, 10, 8);
      for (const s of [-1, 1]) {
        if(i===4||i===8||i===12){
          paving(u,13+s*3.65,5,1.7,basalt,6,2);
          for(const q of [-1,1])slab(u+3.25*q,13+3.65*s,1.5,1.7,.234,"#ab9c84");
          continue;
        }
        slab(u, 13 + s * 3.64, 8, 1.72, .235, "#a89985");
        place(u, 13 + s * 2.91, M => {
          for (let j = 0; j < 8; j++){
            M.box(.977,.303+.051*hash2(i+s,j),.275,pick(basalt,i,j),-3.5+j,0,0,{tx:.96,tz:.91,trim:3});
            M.floor(.975,1.42,pick(stone,j+s,i),j-3.5,.242,s*.877,{trim:3});
            if(hash2(i,j+s)<.29) M.tuft(j-3.73,.08,-s*.22,.162,"#575933","#909654");
          }
        });
      }
      if (i % 3 === 1) for (const q of [-1, 0, 1]) {
        const v = 13 + 1.89 * q;
        block(u, v, 1.21, .92, .38);
        place(u,v,M=>{
          M.box(1.26,.289,.94,"#796e61",0,.042,0,{tx:.91,tz:.89,trim:3});
          M.box(1.154,.059,.851,"#938371",0,.323,0,{tx:.91,tz:.93,trim:3});
        },M=>M.box(1.17,.35,.88,"#968878"));
      }
      if (i && i !== 4 && i !== 8 && i !== 12) {
        shop(u, 8.1, 1, i);
        shop(u, 17.9, -1, i + 4);
      }
    }
    for (const u of [48, 80, 112]) for (const s of [-1, 1]) for (let j = 0; j < (u===112&&s>0?1:4); j++)
      paving(u, 13 + s * (9 + j * 9), 5, 9, basalt, 5, 9);
    // Stone water basins at the crossings, each backed by a carved spout.
    for (const [u, v, side] of [[17, 9.5, 1], [42.81, 16.5, -1], [85.1, 9.5, 1]]) {
      block(u, v, 2.08, 1.22, .99);
      place(u, v, M => {
        M.box(2.06, .56, 1.18, "#7c7469", 0, .22, 0, { trim: 3 });
        M.floor(1.86, 1, "#507e76", 0, .79, 0);
        for (const s of [-1, 1]) {
          M.box(.16, .24, 1.2, "#bda88d", .97 * s, .75, 0);
          M.box(1.78, .24, .16, "#ad9b84", 0, .75, .52 * s);
        }
        M.box(.83, 1.17, .36, "#b0997a", 0, .88, -.51, { tx: .94, trim: 3 });
        M.box(.9, .15, .42, "#cdb795", 0, 2.05, -.51, { tx: .92 });
        M.blob(.27, .29, .12, "#bdaa8c", 0, 1.64, -.32, { rough: .045 });
        for(const s of [-1,1]){
          M.blob(.053,.036,.023,ink,s*.104,1.697,-.214);
          M.beam([s*.037,1.71,-.181],[s*.175,1.765,-.227],.028,cream);
        }
        M.box(.076,.141,.113,cream,0,1.576,-.18,{tx:.53});
        M.box(.11, .092, .26, "#536157", 0, 1.51, -.14);
        M.beam([0, 1.55, -.025], [0, .79, .042], .014, "#9bc4b8");
      }, M => M.box(2.06, 1, 1.2, "#94826f"), 0, side > 0 ? 0 : Math.PI);
    }
    // Domestic courtyards with a tiled rainfall basin and garden portico.
    for (const [u, v] of [[64, -14], [31, 40], [64, 40], [96, -14]]) {
      paving(u, v, 20, 19, stone, 13, 16);
      for (const s of [-1, 1]) {
        wall(u + s * 10, v, 19, s < 0 ? 1.83 : 2.6, true);
        for (const q of [-1, 1]) wall(u + s * 6, v + q * 9.4, 8, 2.1);
        for (let i = 0; i < 5; i++) column(u + s * 4.5, v - 6 + i * 3, i === 1 ? 1.3 : 3.86, 0, .219);
      }
      if(u===31){
        // The fullery reused a domestic atrium. A large washing tank sits
        // between two banks of smaller plastered basins.
        for(const s of [-1,1])for(let j=0;j<3;j++){
          const x=u+s*6.89,z=v+j*1.94;
          block(x,z,2.49,1.94,.85);
          place(x,z,M=>{
            M.box(2.47,.52,1.94,"#9b6858",0,0,0,{trim:1});
            M.floor(2.28,1.81,"#567068",0,.533,0);
            for(const t of [-1,1]){
              M.box(.18,.35,1.94,"#bfa890",1.14*t,.51,0,{trim:3});
              M.box(2.14,.36,.145,"#bfa890",0,.51,t*.89,{trim:3});
            }
          },M=>M.box(2.47,.85,1.92,"#907562"));
        }
      }
      for (const s of [-1, 1]) {
        block(u + s * 2.24, v, .2, 6.54, .23);
        block(u, v + s * 3.17, 4.3, .2, .23);
      }
      W3D.plat(...city(u, v), 5.2, 7.2, axis, floor + .09);
      place(u, v, M => {
        M.floor(5.2, 7.2, "#674b39", 0, .083, 0);
        M.floor(4.9, 6.9, "#d6bb9b", 0, .09, 0);
        M.floor(4.3, 6.3, "#3d746f", 0, .097, 0);
        for (const s of [-1, 1]) {
          M.box(.2, .23, 6.54, cream, s * 2.24, 0, 0);
          M.box(4.3, .23, .2, cream, 0, 0, s * 3.17);
          for (let j = -9; j <= 9; j++) M.floor(.15, .15, "#6cb1a4", s * 1.94, .105, j * .3, { ry: .785 });
        }
      });
    }
    // Broken insulae mark the extent of the excavated neighbourhood.
    for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) {
      const u = -62 + 15 * i, v = -64 + 21 * j;
      if (v > -30 && v < 55 && u > -55 || Math.abs(u) < 17 || hash2(i, j) < .21) continue;
      wall(u, v, 11, .54 + hash2(i, j + 46) * 1.64);
      wall(u + 5.3, v + 4.85, 9.2, .67 + hash2(i + 4, j) * .78, true);
      wall(u - 5.3, v + 3.35, 6.2, .62 + hash2(i + 24, j) * 1.37, true);
    }
  }

  function palaestra(){
    // The practice ground is on the west side of the amphitheatre. Leave
    // openings on the north and east and the centre of the pool walkable.
    const x=96,z=42;
    for(const s of [-1,1]){
      for(let i=0;i<2;i++){
        wall(x+16*s,z-9+i*18,13.95,2.13,true);
        wall(x-9+i*18,z+16*s,13.96,2.17);
      }
      for(let i=-3;i<=3;i++){
        if(i===0)continue;
        column(x+12.61*s,z+i*3.91,3.75,0,.246);
        if(i===-3||i===1)place(x+12.61*s,z+(i+1)*3.91,M=>{
          M.box(3.86,.18,8.42,"#6a4a36",1.44*s,3.75,0,{trim:2});
          M.roof(8.54,.73,4,"#aa5d41",1.44*s,3.91,0,{ry:quarter});
        },M=>M.roof(8.54,.73,4,"#ad7050",1.44*s,3.91,0,{ry:quarter}));
      }
      for(const k of [-1,1]){
        const [tx,tz]=city(x+8*s,z+k*8.6);
        W3D.kit("tree_oak",tx,tz,{y:floor,s:1.16,ry:k,solid:false});
      }
    }
    const pool=M=>{
      M.floor(6,8.96,"#89776b",0,.081,0,{trim:3});
      for(const s of [-1,1]){
        M.box(.41,.37,9.5,"#cba785",3.12*s,0,0,{trim:3});
        M.box(5.94,.37,.37,"#cba785",0,0,4.56*s,{trim:3});
      }
      for(let i=0;i<3;i++) M.box(1.83,.097*(3-i),.354,stone[i],0,.084,-4.21+i*.34);
    };
    W3D.plat(...city(x,z),6,8.96,axis,floor+.081);
    for(const s of [-1,1]){
      block(x+3.12*s,z,.41,9.5,.37);
      block(x,z+4.56*s,5.94,.37,.37);
    }
    place(x,z,pool,pool);
  }

  function amphitheatre() {
    const cx = 143, cz = 30, n = 56, step = TAU / n;
    const sand = (M,bands) => {
      M.room(n*bands+1,n*6*bands);
      const f=M.v(0,.046,0,187,154,111,24);
      for(let j=1;j<=bands;j++)for(let i=0;i<n;i++){
        const radius=j/bands,tint=.97+.105*hash2(i,j)-.161*radius**4;
        M.v(14*Math.sin(i*step)*radius,.046,22*Math.cos(i*step)*radius,191*tint,158*tint,119*tint,24);
        const a=f+1+(j-1)*n+i,b=f+1+(j-1)*n+(i+1)%n;
        if(j===1)M.t(f,a,b);
        else{M.t(a-n,a,b);M.t(a-n,b,b-n);}
      }
    };
    place(cx,cz,M=>sand(M,9),M=>sand(M,2));
    W3D.skin(ring(cx,cz,14,22,n),.046);
    // Curved seating made from tangent segments with walkable rises. The
    // two axial breaks continue at ground level under the entrance arches.
    for (let i = 0; i < n; i++) {
      const a = i * step, dx = Math.sin(a), dz = Math.cos(a);
      const x = cx + 23 * dx, z = cz + 31 * dz;
      const angle = Math.atan2(31 * dx, 23 * dz);
      if (i % (n / 2) === 0) {
        arch(x, z, angle, 1.28, 2.52, 1.28);
        // The axial passage continues under the seating to the arena wall.
        for(const s of [-1,1])wall(cx+1.55*s,cz+26.33*dz,8.94,2.38,true,0,.54);
        arch(cx,cz+22*dz,angle,1.19,1.92,1.01);
        block(cx,cz+26.42*dz,3.91,7.91,.53,3.24);
        for(const s of [-1,1])block(cx+s*1.63,cz+26.42*dz,.82,8,.92,2.34);
        place(cx,cz+26.42*dz,M=>{
          M.box(3.91,.53,7.91,"#7e6557",0,3.24,0,{trim:1});
          for(const s of [-1,1])M.box(.82,.92,8,"#917362",s*1.63,2.34,0,{trim:1});
        },M=>M.box(3.91,.53,7.91,"#7e6557",0,3.24,0));
        continue;
      }
      const stair = i % 7 === 0;
      const tier = (k, radius) => {
        const rx = 13.6 + radius, rz = 21.6 + radius;
        const w = Math.hypot(rx * dz, rz * dx) * step;
        return { u: cx + dx * rx, v: cz + dz * rz, w, h: .32 * k + .08, a: Math.atan2(rz * dx, rx * dz) };
      };
      for (let j = 0; j < 12; j++) {
        const r = .39 + j * .78, p = tier(j + 1, r);
        const [gx, gz] = city(p.u, p.v);
        W3D.plat(gx, gz, p.w + .12, .82, axis + p.a, floor + p.h);
        // A half step before every tier of the stairs.
        if (stair) W3D.plat(...city(p.u - .49 * dx, p.v - .49 * dz), 1.4, .31, axis + p.a, floor + p.h - .16);
      }
      if(!stair){
        // Arena parapet with eroded red plaster. Keep radial stairs open.
        const p=tier(0,-.13),H=1.34+.09*hash2(i,13);
        block(p.u,p.v,p.w+.096,.52,H,0,p.a);
        const rail=M=>{
          M.box(p.w+.111,H,.52,"#836e60",0,0,0,{trim:1});
          M.box(p.w+.142,.136,.65,"#baa789",0,H-.075,0,{trim:3});
        };
        place(p.u,p.v,M=>{
          rail(M);
          M.pane(p.w+.025,.23,"#51463e",0,.097,-.277,{ry:Math.PI});
          if(hash2(i,6)<.73)for(let j=0;j<4;j++){
            const h=.27+.6*hash2(i,j);
            M.pane(p.w*.25,h,j===3?"#9a553e":"#aa614a",(j-1.5)*p.w*.25,.329,-.275,{ry:Math.PI,trim:3});
          }
          for(let j=0;j<5;j++) M.tuft((j*.2-.4)*p.w,.025,-.392,.09+.18*hash2(i,j),"#696642","#a49a61");
        },rail,0,p.a);
      }
      const w = Math.hypot(23 * dz, 31 * dx) * step;
      block(x, z, w, 1.2, 4.16, 0, angle);
      const crest = stair ? 0 : .31 + hash2(i, 4) * .69;     // the broken wall that still stands on the rim
      if (crest) {
        const [du, dv] = turn(0, .15, angle);
        block(x + du, z + dv, w, .56, crest + .14, 4.13, angle);
      }
      place(x, z, M => {
        for (let j = 0; j < 12; j++) {
          const p = tier(j + 1, .39 + j * .78);
          const overgrown=!stair && j>3 && (j>8 || hash2(Math.floor(i/3),Math.floor(j/2))<.35);
          const tone=overgrown?pick(["#9d9c62","#838951","#918e5a"],i,j):pick(stone,i,j);
          M.box(p.w+.12,p.h,.82,stair?"#a5886e":tone,p.u-x,0,p.v-z,{ry:p.a,trim:3});
          if(overgrown && hash2(i,j)>.37)for(let k=-2;k<3;k++){
            const [du,dv]=turn(k*p.w*.183,.112*Math.sin(k*4),p.a);
            M.tuft(p.u-x+du,p.h,p.v-z+dv,.13+hash2(i+j,k)*.22,"#586439","#a7a261");
          }else if(!stair&&j%3===1)M.box(p.w+.056,.064,.92,"#ae9275",p.u-x,p.h-.064,p.v-z,{ry:p.a});
          if (stair) M.box(1.4, .16, .31, "#c3aa8a", p.u - x - .49 * dx, p.h - .32, p.v - z - .49 * dz, { ry: p.a });
        }
      }, M => {
        for (let j = 0; j < 4; j++) {
          const p = tier(3 * j + 3, 1.17 + 2.34 * j);
          M.box(p.w+.22,p.h,2.43,j>1&&!stair?"#8c8a57":"#bbab91",p.u-x,0,p.v-z,{ry:p.a});
        }
      });
      // Recessed brick arcades on the exterior retaining wall.
      place(x, z, M => {
        M.box(w + .08, 4.03, 1.22, "#976447", 0, 0, 0, { trim: 1 });
        M.box(w + .08, .18, 1.32, "#d0b08d", 0, 3.98, 0);
        if(crest) {
          M.box(w+.03,crest,.48,"#987963",0,4.13,.15,{trim:1});
          M.box(w+.03,.14,.56,"#be9f7c",0,4.13+crest,.15,{trim:3});
        }
        M.pane(w * .72, 2.28, "#574436", 0, 0, .625);
        for (const q of [-1, 1]) M.box(.32, 2.3, .32, "#ae7956", q * w * .398, 0, .68);
        for (let j = 0; j < 8; j++) {
          const a = j * Math.PI / 8, b = (j + 1) * Math.PI / 8, r = w * .36;
          const p = [r * Math.cos(a), 2.28 + r * Math.sin(a), .71], q = [r * Math.cos(b), 2.28 + r * Math.sin(b), .71];
          M.beam(p, q, .13, pick(tuff, i, j));
          M.room(3, 3);
          M.t(M.v(0, 2.28, .626, 87, 68, 54), M.v(p[0], p[1], .626, 87, 68, 54), M.v(q[0], q[1], .626, 87, 68, 54));
        }
      }, M => M.box(w + .08, 4.1, 1.22, "#996549"), 0, angle);
    }
    for (const s of [-1, 1]) for (const q of [-1, 1]) for (let j = 0; j < 15; j++)
      slab(cx + s * 25, cz + q * (9.4 - j * .62), 2.65, .625, .277 * (j + 1), pick(tuff, s + j, q));
  }

  function cypress(x, z, y, h) {
    const form = (M, fine) => {
      M.cyl(.22, .086, .35 * h, 6, "#65513a");
      const tones = ["#294433", "#3c5938", "#314a33", "#405a39"];
      M.cyl(.26, .68, .24 * h, 7, tones[0], 0, .12 * h, 0);
      M.cyl(.68, .04, .65 * h, 7, tones[1], 0, .36 * h, 0);
      if (fine) for (let i = 0; i < 13; i++) {
        const t = i / 13, a = i * 2.4, r = .41 * (1 - .63 * t);
        M.cyl(r, .02, h * .245, 5, tones[i % 4], Math.sin(a) * r, (.18 + .56 * t) * h, Math.cos(a) * r);
      }
    };
    W3D.put(x, z, M => form(M, true), M => form(M, false), { y });
    W3D.round(x, z, .24, h, y);
  }
  // Umbrella pines behind selected rooflines mark the edge of the excavation.
  function stonePine(u,v){
    const h=6.47+hash2(u,v)*3.88;
    const draw=(M,near)=>{
      const wood="#654330";
      M.cyl(.312,.157,h*.84,8,wood);
      if(!near){
        // Preserve the broad, irregular canopy against the volcano skyline.
        M.blob(2.64,1.37,2.55,"#3f5730",0,h,0,{rough:.19});
        for(let j=0;j<5;j++){
          const a=j*TAU/5+.1*u, x=2.22*Math.cos(a),z=2.22*Math.sin(a);
          M.beam([0,h*.66,0],[x,h-.51,z],.115,wood);
          M.blob(1.89,1.18,1.87,j%2?"#465e34":"#526838",x,h-.65+.5*hash2(j,v),z,{rough:.22});
        }
        return;
      }
      M.blob(2.8,1.24,2.57,"#3e5933",0,h,0,{rough:.16});
      for(let i=0;i<7;i++){
        const a=i*2.4+.1*u,r=2.1+1.06*hash2(v,i);
        const x=r*Math.cos(a),z=r*Math.sin(a),y=h+.7*hash2(i,v)-.81;
        M.beam([0,h*.66,0],[x*.68,y-.71,z*.68],.105,wood);
        M.beam([x*.68,y-.71,z*.68],[x,y,z],.072,wood);
        M.blob(1.69,.97,1.69,i%3?"#465c34":"#546b3e",x,y,z,{rough:.21});
      }
    };
    place(u,v,M=>draw(M,true),M=>draw(M,false));
    W3D.round(...city(u,v),.29,h,floor);
  }
  function craterTrail() {
    // A timber safety rail just inside the southern rim. Interpolate the
    // railings between samples on the actual walkable grid.
    const at = a => {
      const r = pathRadius(a) - 2.35, x = VX + r * Math.sin(a), z = VZ + r * Math.cos(a) / 1.24;
      return [x, groundH(x, z), z];
    };
    for (let i = -34; i < 36; i++) {
      const [x, y, z] = at(.042 * i), [tx, ty, tz] = at(.042 * (i + 1));
      // It holds Emma back too: he ran through it and fell into the crater. He can still jump over it.
      W3D.block((x + tx) / 2, (z + tz) / 2, Math.hypot(tx - x, tz - z), .14, Math.atan2(z - tz, tx - x),
        Math.min(y, ty) - .3, Math.max(y, ty) + 1.02, false);
      W3D.put(x, z, M => {
        M.cyl(.078, .065, 1.39, 6, "#755338", 0, -.24, 0);
        for (const h of [.52, 1.02]) M.beam([0, h, 0], [tx - x, ty - y + h, tz - z], .043, "#96714b");
        M.cyl(.072, .067, .105, 6, i % 8 ? "#523829" : "#cf5235", 0, 1.08, 0);
      }, null, { y });
    }
  }
  function build() {
    forum(); streets(); palaestra(); amphitheatre(); craterTrail();
    for(const [u,v] of [[-22,-31],[-41,7],[18,-31],[35,-27],[52,27],[76,-7],[86,24.99],[117,8],[124,2],[164,2],[172,36],[151,67]])
      stonePine(u,v);
    for (const [u, v] of [[-15, -22], [15, -25], [13, 21], [-14, 18], [16, 40], [37, -32],
      [-40, -24], [-40, 16], [-48, 21], [-42, 44], [116, 52], [107, 62], [178, -3], [176, 26], [163, 66]]) {
      const [x, z] = city(u, v);
      cypress(x, z, floor, 6 + 3 * hash2(u, v));
    }
    for (const [u, v] of [[-9, 16], [4, 21], [16, -8], [-1, 27], [-13, -9], [10, -41], [17, 4], [-25, 13]]) {
      place(u, v, M => {
        for (let j = 0; j < 7; j++) {
          const a = j * 2.4, r = j * .19;
          M.box(.27 + .25 * hash2(u, j), .1 + .12 * hash2(j, v), .31, pick(stone, j, v), Math.cos(a) * r, 0, Math.sin(a) * r, { ry: a, tx: .77 });
          M.tuft(Math.sin(a) * r, 0, Math.cos(a) * r, .24, "#677239", "#adb052");
        }
      });
    }
  }

  // Only local decoration is generated as the player moves. Site clearances,
  // summit paths and the isolated viewpoints keep their lines of sight.
  function plant(c, r) {
    const x0 = c.x + CH / 2, z0 = c.z + CH / 2;
    if (distance(x0, z0) < -25 || cityEdge(x0, z0) < -16) return;
    const y0 = groundH(x0, z0), forest = noise(x0 * .009, z0 * .009);
    const n = y0 > 160 ? 12 : forest > .22 ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const x = c.x + r() * CH, z = c.z + r() * CH, y = groundH(x, z);
      if (cityEdge(x, z) < 4 || y < .72 || Math.abs(x - places[4].x) + Math.abs(z - places[4].z) < 13) continue;
      const X = x - VX, Z = z - VZ;
      if (Math.abs(Math.hypot(X, Z * 1.24) - pathRadius(Math.atan2(X, Z))) < 4.5) continue;
      if (y > 185 || r() < .25) {
        const s = .12 + r() ** 2 * (y > 150 ? .94 : .44), k = i % 3, ry = r() * TAU;
        // On a slope the lower side of a boulder would hang in the air: sink it, and drop none where the hill is too steep.
        const fall = y - Math.min(groundH(x - s, z), groundH(x + s, z), groundH(x, z - s), groundH(x, z + s));
        if (fall > 1.2 * s) continue;
        const foot = y - .5 * fall;
        if (s > .4) W3D.round(x, z, s * .7, s * .6, foot);
        W3D.put(x, z, M => {
          M.blob(s, s * .68, s * .87, ["#6f5242", "#54463f", "#897263"][k], 0, 0, 0, { rough: .38 });
          if (y < 210) M.tuft(s * .57, 0, s * .65, .36, "#6b6b42", "#b8a55b");
        }, null, { y: foot, ry });
      } else if (y > 140 || r() < .28) {
        // Spanish broom and valerian growing among old volcanic rock.
        const h = .34 + r() * .52;
        W3D.put(x, z, M => {
          for (let j = 0; j < 6; j++) {
            const a = j * 2.4, dx = Math.cos(a) * .35, dz = Math.sin(a) * .35, dy = h * (.72 + .35 * hash2(j, i));
            M.beam([0, -.08, 0], [dx, dy, dz], .018, "#637139");
            M.tuft(dx * .5, 0, dz * .5, dy, "#506337", "#8b9746");
            M.cyl(.085, .041, .12, 5, i % 4 ? "#efbf34" : "#c76365", dx, dy - .06, dz);
          }
        }, null, { y });
      } else {
        const tree = y > 38 && forest > -.32;
        if (tree || r() < .27) W3D.kit(r() < .37 ? "tree_pine" : "tree_oak", x, z, { y, s: 1 + r() * .9, ry: r() * TAU, dy: -.13 });
        else W3D.kit(r() < .54 ? "bush_a" : "fern", x, z, { y, s: .84 + r() * .67 });
      }
    }
    if (y0 > 192) return;
    for (let i = 0; i < (LOW ? 30 : 68); i++) {
      const x = c.x + r() * CH, z = c.z + r() * CH, y = groundH(x, z);
      if (cityEdge(x, z) > .12 && y > .3) c.wild.grass.push([x, y, z, .17 + .27 * r(), "#576436", i % 3 ? "#929844" : "#beb35e"]);
    }
  }
  return { distance, height, color, build, plant, places };
})();
