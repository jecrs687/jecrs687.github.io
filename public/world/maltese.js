// OSM footprints are metres in the current Builder's frame, with local ground Y last.
"use strict";
const malteseBuilding = (() => {
  const limestone = ["#d5bc94", "#e5cea6", "#eddabb", "#ccad87", "#ddc7a7", "#e6d5bc"];
  const render = ["#e6ded1", "#d8cbb9", "#eee6d8", "#cec3b6", "#d7d4ca"];
  const paint = ["#186348", "#1f485c", "#97352f", "#317554", "#295784", "#80472d", "#30726d"];
  const glass = ["#445563", "#657c83", "#84959b", "#4a636a"];
  const pale = "#f2deba", ochre = "#ad8f69", shadow = "#534638", iron = "#363e40";
  const pick = (colors, value) => colors[Math.floor(value * colors.length)];
  const sections = length => clamp(Math.floor(length / 14), 1, 12);

  // The centroid of an L-shaped building can be in the street. Test it and
  // a few interior candidates from the roof triangles for clearance.
  function roofSite(points, faces, cx, cz) {
    let x, z, r = 0;
    function test(u, v) {
      let inside = false, d = Infinity;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = points[j], [c, e] = points[i];
        if ((b > v) !== (e > v) && u < a + (c - a) * (v - b) / (e - b)) inside = !inside;
        const dx = c - a, dz = e - b;
        const t = clamp(((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        d = Math.min(d, (u - a - t * dx) ** 2 + (v - b - t * dz) ** 2);
      }
      if (inside && d > r * r) { x = u; z = v; r = Math.sqrt(d); }
    }
    test(cx, cz);
    const step = Math.max(1, Math.ceil(faces.length / 12));
    for (let i = 0; i < faces.length; i += step) {
      const [a, b, c] = faces[i].map(k => points[k]);
      test((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3);
    }
    return [x, z, r];
  }

  function rooftop(M,points,faces,center,height,angle,seed,wall,near,works) {
    // Trace even the short returns of irregular party walls. A single coping
    // is enough on the distant model, where small fittings become subpixel.
    const n=points.length;
    if(n>56 || height<2.8) return;
    const parapet=.44+.39*hash2(seed,404);
    for(let i=0;i<n;i++) {
      const [a,b]=points[i], [c,d]=points[(i+1)%n];
      const len=Math.hypot(c-a,d-b);
      if(len<.64) continue;
      const ry=Math.atan2(b-d,c-a);
      M.box(len+.089,parapet,.184,"#bfae94",(a+c)/2,height-.036,(b+d)/2,{ry,trim:3});
      if(near) M.box(len+.143,.086,.263,pale,(a+c)/2,height+parapet-.05,(b+d)/2,{ry});
    }
    const [x,z,r]=roofSite(points,faces,...center);
    if(r<1.42) return;
    const before=[M.ox+M.x,M.y,M.oz+M.z,M.ry];
    M.at(before[0]+x,before[1]+height,before[2]+z,angle);
    const plaster="#d4c5aa", lead="#718084", tank="#3c4647";
    const unit=r>2.36 && !works;
    if(unit) {
      M.box(2.78,2.21,2.23,wall,0,0,0,{trim:1});
      M.box(3,.165,2.47,pale,0,2.21,0);
      if(near) {
        M.pane(.91,1.96,iron,-.44,0,1.14);
        M.pane(.79,1.9,"#61736e",-.44,.012,1.157, {trim:2});
        M.box(.078,.056,.052,"#d1b267",-.18,.93,1.19);
        for(let i=0;i<5;i++) M.pane(.49,.043,iron,.65,1.37+i*.08,1.147);
        M.box(.089,2.27,.092,lead,1.28,0,1.15);
      }
    }
    const y=unit?2.374:0;
    if(works) {
      for(const s of bothSides) {
        M.box(.99,.78,1.71,plaster,s*.57,0,0);
        M.cyl(.394,.395,.055,10,iron,s*.57,.78,0);
        if(near) for(let i=-3;i<=3;i++) M.box(.679,.023,.029,lead,s*.57,.84,i*.085);
      }
    } else if(hash2(seed,66)>.23) {
      const count=r>3.5 && hash2(seed,32)<.49 ? 2:1;
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)*.5)*1.19;
        M.cyl(.546,.519,1.03,near?14:8,tank,u,y,0);
        M.cyl(.52,.241,.154,10,tank,u,y+1.026,0);
        if(near) {
          for(const k of [.1,.38,.68,.95]) M.cyl(.557,.555,.036,12,"#53605f",u,y+k,0);
          M.cyl(.21,.21,.079,9,"#1f2e34",u,y+1.17,0);
          M.box(.056,.947,.056,lead,u+.249,y,.549);
          M.box(.056,.072,.31,lead,u+.249,y+.92,.448);
        }
      }
    }
    if(near && unit && hash2(seed,51)>.38) {
      M.cyl(.035,.025,3.24,6,iron,-1.22,y,-.84);
      M.box(.043,.042,1.59,lead,-1.22,y+3.04,-.84);
      for(let i=-3;i<=3;i++) M.box(.64+.071*i,.023,.028,lead,-1.22,y+3.06,-.84+i*.226);
      M.wire([-1.22,y+2.81,-.84],[-1.39,y,-1],.17,iron,.011);
    }
    if(r>4.18 && !works) {
      // The entire array fits the inscribed circle found by roofSite.
      const span=Math.min(3,Math.floor(Math.sqrt((r-.35)**2-3.3**2)/1.05));
      for(let j=0;j<span;j++) {
        const u=(j-(span-1)/2)*1.82;
        M.box(1.79,.12,1.11,lead,u,.148,-2.38);
        M.floor(1.72,1.044,"#213c58",u,.274,-2.38,{glow:2});
        if(near) {
          for(let k=-2;k<=2;k++) M.floor(.014,1.06,steelGrey,u+k*.29,.282,-2.38);
          M.floor(1.74,.018,steelGrey,u,.282,-2.38);
        }
      }
      if(near) for(const s of bothSides) {
        M.box(.065,1.45,.065,lead,s*1.72,0,2.45);
        M.box(.064,.064,.72,lead,s*1.72,1.4,2.45);
      }
      if(near) for(const d of [2.21,2.69]) M.wire([-1.72,1.41,d],[1.72,1.41,d],.096,iron,.011);
      if(near && hash2(seed,73)>.46) for(let j=0;j<4;j++) {
        M.box(.53,.52+.19*(j%2),.035,["#d0dadb","#67798b","#b56551","#e9d9b5"][j],j*.66-1,.77-.19*(j%2),2.21);
      }
    }
    M.at(...before);
  }
  const bothSides=[-1,1],steelGrey="#95a6ac";

  function cupola(M, x, z, bottom, r, near) {
    const red = "#a65a46", ribs = "#d09774", count = near ? 16 : 10;
    const ring = (a, b, y, h, color) => M.cyl(a * r, b * r, h * r, count, color, x, bottom + y * r, z, { cap: false });
    ring(1, .98, 0, .46, "#d8bb91");
    ring(.98, 1.04, .46, .05, pale);
    ring(1.04, 1, .51, .03, pale);
    const steps = near ? 6 : 4;
    for (let i = 0; i < steps; i++) {
      const a = i * 1.39 / steps, b = (i + 1) * 1.39 / steps;
      ring(Math.cos(a), Math.cos(b), .54 + Math.sin(a), Math.sin(b) - Math.sin(a), red);
      if (near) for (let j = 0; j < 8; j++) {
        const angle = j * Math.PI / 4;
        const point = t => [x + r * Math.cos(angle) * Math.cos(t), bottom + r * (.54 + Math.sin(t)), z + r * Math.sin(angle) * Math.cos(t)];
        M.beam(point(a), point(b), .022 * r, ribs);
      }
    }
    M.cyl(.22 * r, .2 * r, .29 * r, 8, pale, x, bottom + 1.51 * r, z);
    M.cyl(.25 * r, .042 * r, .17 * r, 8, red, x, bottom + 1.8 * r, z);
    if (!near) return;
    M.box(.034 * r, .29 * r, .034 * r, iron, x, bottom + 1.94 * r, z);
    M.box(.168 * r, .034 * r, .034 * r, iron, x, bottom + 2.11 * r, z);
    for (let i = 0; i < count; i += 2) {
      const a = (i + .5) * TAU / count;
      M.pane(.185 * r, .285 * r, "#4f5757", x + Math.sin(a) * r * .995, bottom + r * .09, z + Math.cos(a) * r * .995, { ry: a, trim: 5 });
    }
  }

  function frontage(M, a, b, H, floors, kind, timber, value, primary, near, budget, street) {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz);
    if (w < 1.65 || H < 1.9) return;
    const tx = dx / w, tz = dz / w, ry = Math.atan2(-tz, tx);
    const x = (u, d) => a[0] + tx * u - tz * d, z = (u, d) => a[1] + tz * u + tx * d;
    const pane = (u, y, width, h, d, color, trim = 0, glow = 0) =>
      M.pane(width, h, color, x(u, d), y, z(u, d), { ry, trim, glow });
    const box = (u, y, width, h, depth, d, color, trim = 0) =>
      M.box(width, h, depth, color, x(u, d), y, z(u, d), { ry, trim });
    const terrace = kind === "terrace";
    const shop = kind === "works", modern = terrace || kind === "modern", church = kind === "church";
    // Anchor openings to the local pavement, even on uphill sides of a block.
    const plinth = (a[2] + b[2]) * .5;
    floors = Math.max(1, Math.round(floors * (H - plinth) / H));
    const pitch = (H - plinth) / floors;
    if (pitch < 1.4) return;
    const cols = clamp(Math.round(w / (shop ? 5 : church ? 4.8 : 3.05)), 1, Math.max(1, Math.min(30, Math.floor((budget - M.n) / (4 * floors)))));
    const gap = w / cols, mid = Math.floor((cols - 1) / 2);
    const base = u => a[2] + (b[2] - a[2]) * u / w;
    const traditional = kind === "traditional";
    const spare = budget - M.n - cols * floors * 4;
    const elaborate = spare > 336;
    const dressed = near && traditional && spare > 75;
    const rich = street && near && w>=3.5;
    const oldStreet = rich && traditional;
    // The ochre gallery row faces the green timber bays across St Ursula.
    const X=M.x+M.ox+x(w/2,0),Z=M.z+M.oz+z(w/2,0);
    const ursula=oldStreet && maltaStreets.ursulaLane(X,Z);
    const ochreSide=ursula && tx<-.65;
    if(ursula) timber=ochreSide ? "#bd914e" : "#337254";
    if (rich && (traditional || church || modern)) {
      const pipe=modern?"#7a7771":"#655344";
      const drain=w-.26, foot=base(drain);
      // Service conduits and individual downpipe clamps follow the pitch.
      if(hash2(value,92)>.26) {
        box(drain,foot,.094,H-foot-.12,.093,.109,pipe);
        for(let j=0;j<floors;j++) {
          const y=foot+.49+j*pitch;
          if(y<H-.18) box(drain,y,.13,.064,.134,.11,"#494441");
        }
        if(w>5) {
          box(w-.52,foot+1.02,.29,.37,.148,.12,"#9b9180");
          pane(w-.52,foot+1.21,.195,.104,.207,"#433e36");
        }
      }
      if(!modern) {
        for(let j=0;j<3;j++) {
          const y=plinth+pitch-.29+j*.048;
          M.wire([x(0,.17),y,z(0,.17)],[x(w,.17),y,z(w,.17)],.035+j*.035,"#342c24",.013,5);
        }
        for(const e of [.09,w-.09]) box(e,base(e),.14,H-base(e)-.19,.182,.049,"#c4ad8a",1);
      }
    }

    if (near) {
      // Projecting coping, shadow course and slender returns at street corners.
      box(w / 2, H - .17, w + .1, .21, .28, .015, modern ? "#eee9e0" : pale, 3);
      pane(w / 2, H - .26, w, .086, .026, ochre);
      if (floors > 1 && !shop) pane(w / 2, plinth + pitch - .095, w, .145, .045, pale);
      if (dressed) {
        // Damp, salt-stained stone at the foot, following the street grade.
        const f = M.n;
        M.room(4, 6);
        for (const u of [0, w]) {
          M.v(x(u, .019), base(u) - .33, z(u, .019), 99, 83, 62, 8);
          M.v(x(u, .019), base(u) + .44, z(u, .019), 182, 156, 123, 8);
        }
        M.t(f, f + 2, f + 3); M.t(f, f + 3, f + 1);
        box(w / 2, H - .34, w + .025, .085, .203, .029, "#c9ac83", 3);
        if (primary) {
          box(.165, base(.165) - .1, .316, H - base(.165) - .188, .267, .048, pale, 1);
          box(.165, H - .55, .502, .17, .37, .078, pale, 3);
        }
      }
      if (primary && w > 3.6) for (const u of [.13, w - .13]) {
        const y = base(u);
        if (y + .4 < H) pane(u, y - .08, .228, H - y - .1, .052, pale, 1);
      }
    }

    function entrance(u, y, lean) {
      const width = Math.min(gap * .69, shop ? 3.4 : church ? 2.25 : 1.25);
      const arch = !shop && !modern;
      const rise = arch && pitch > 3.04 && gap > 2.3 ? .155 : 0;
      if (rise) box(u, y - .155, width + .62, .31, .624, .273, "#c9ae89", 3);
      y += rise;
      const r = width * .5, h = Math.min(H - y - r - .24, shop ? 3.3 : church ? 3.4 : 2.05);
      if (h < 1.42) return;
      pane(u, y, width + .27, h + .11, .064, pale, 3);
      pane(u, y, width, h, .085, shop ? "#767c7d" : timber, shop ? 3 : 2);
      box(u, y - .12, width + .35, .18, .33, .115, pale, 3);
      if (shop) {
        for (let i = 1; i < 9; i++) pane(u, y + h * i / 9, width, .035, .11, iron);
        return;
      }
      if (!lean) for (const s of [-1, 1]) {
        pane(u + s * width * .24, y + .23, width * .39, .49, .1, shadow);
        pane(u + s * width * .24, y + .27, width * .33, .41, .113, timber, 2);
        pane(u + s * width * .24, y + .87, width * .34, h - 1, .11, modern ? "#54707d" : shadow, modern ? 5 : 2);
      }
      pane(u, y + .06, .036, h - .06, .117, iron);
      pane(u + .076, y + .92, .091, .13, .133, "#dfa64d");
      if (arch) {
        // A semicircular fanlight with a ring of cut stone and a central key.
        const f = M.n;
        M.room(19, 72);
        M.v(x(u, .09), y + h, z(u, .09), ...rgbOf(iron));
        for (let i = 0; i <= 8; i++) {
          const t = Math.PI * i / 8;
          for (const radius of [r, r + .145]) {
            const k = u + radius * Math.cos(t);
            M.v(x(k, .09), y + h + radius * Math.sin(t), z(k, .09), ...rgbOf(radius === r ? iron : pale));
          }
          if (!i) continue;
          const k = f + i * 2 - 1;
          M.t(f, k, k + 2); M.t(k, k + 1, k + 3); M.t(k, k + 3, k + 2);
        }
        if(oldStreet && !lean) {
          // Thin iron spokes in the fanlight, cut voussoirs around the arch.
          for(let i=1;i<8;i++) {
            const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
            const at=(radius,d)=>[x(u+radius*c,d),y+h+radius*s,z(u+radius*c,d)];
            M.beam(at(.075,.112),at(r,.112),.011,"#aa9877");
            M.beam(at(r,.114),at(r+.14,.114),.007,ochre);
          }
          for(const e of [-1,1]) {
            const leaf=u+e*width*.231;
            box(leaf,y+.87,width*.343,h-.969,.043,.124,timber,2);
            for(const height of [.19,.775,h-.097]) box(leaf,y+height,width*.417,.046,.035,.14,timber,2);
            for(const offset of [-.179,.179]) box(leaf+offset*width,y+.836,.034,h-.906,.044,.149,timber,2);
            if(ursula) M.blob(.041,.049,.045,"#c09750",x(u+e*.091,.189),y+.997,z(u+e*.091,.189),{rough:0,glow:1});
            else box(u+e*.087,y+.961,.044,.092,.061,.167,"#c09750");
          }
          box(u,y+.53,.273,.067,.03,.161,"#ac824a");
          pane(u,y+.549,.232,.019,.18,"#37271b");
        }
        box(u, y + h + r - .045, .174, .245, .18, .082, pale, 3);
        if (!lean) for (const s of [-1, 1]) {
          const k = u + s * (r + .079);
          box(k, y, .15, h, .193, .068, pale, 3);
          box(k, y + h - .108, .285, .11, .274, .108, pale, 3);
        }
      } else box(u, y + h + .06, width + .48, .115, .65, .295, pale);
    }

    function gallery(u, y, open) {
      const width = Math.min(3.18, gap * .91), h = Math.min(2.51, pitch - .42);
      box(u, y, width + .21, .16, .97, .44, pale, 3);
      for (const e of [-1, 1]) {
        const k = u + e * width * .36;
        // Splayed carved brackets, broad at the slab and inset at the toe.
        M.box(.162, .416, .26, "#d3b88f", x(k, .23), y - .412, z(k, .23), { ry, tx: 1.6, tz: 3.34, trim: 3 });
        if (elaborate) box(k, y - .105, .325, .105, .869, .403, pale);
      }
      if (open) {
        pane(u, y + .15, width * .57, h - .19, .08, "#3e5562", 5);
        pane(u, y + .15, .066, h - .19, .105, timber);
        box(u, y + 1.042, width + .073, .075, .087, .858, timber);
        pane(u, y + .326, width, .05, .864, iron);
        for (let i = -5; i <= 5; i++) pane(u + i * width / 10, y + .16, .042, .89, .86, iron);
        for (const s of [-1,1]) box(u + s * width / 2, y + 1.042, .07, .074, .86, .422, iron);
        return;
      }
      box(u, y + .16, width, h - .16, .82, .4, timber, 2);
      box(u, y + h, width + .22, .122, .99, .45, timber);
      box(u, y + .74, width + .085, .072, .9, .43, timber);
      if (elaborate) box(u, y + h + .122, width + .322, .068, 1.054, .47, "#485453");
      if(oldStreet) {
        box(u,y+.175,width+.073,.068,.912,.436,timber,2);
        box(u,y+.695,width+.067,.042,.91,.441,"#3a352a");
        box(u,y+h-.089,width+.101,.093,.908,.431,timber,2);
        for(const e of [-1,1]) {
          const k=u+e*(width*.5-.027);
          box(k,y+.185,.081,h-.21,.091,.833,timber,2);
          box(k,y+.76,.124,.109,.128,.839,timber,2);
          box(k,y+h-.197,.148,.115,.155,.84,timber,2);
          const edge=u+e*(width*.5+.032);
          box(edge,y+.83,.045,h-.93,.044,.421,timber,2);
          box(edge,y+h-.537,.045,.054,.72,.421,timber,2);
          box(edge,y+.28,.046,.312,.54,.419,timber,2);
        }
      }
      const step = width / 3;
      for (const j of [-1, 0, 1]) {
        const k = u + step * j;
        pane(k, y + .835, step - .104, h - .965, .826, "#496270", 5);
        pane(k, y + .23, step - .123, .428, .825, "#252e2b");
        pane(k, y + .269, step - .202, .35, .844, timber, 2);
        if (elaborate) pane(k, y + .82, .044, h - .925, .853, timber);
      }
      if(oldStreet) {
        for(const e of [-1,1]) box(u+e*step*.5,y+.222,.064,h-.218,.079,.846,timber,2);
        box(u,y+h-.536,width-.08,.057,.062,.856,timber,2);
      } else pane(u, y + h - .535, width - .08, .062, .864, timber);
      for (const e of [-1, 1]) {
        const k = u + e * (width / 2 + .017);
        M.pane(.6, h - .965, "#526977", x(k, .42), y + .835, z(k, .42), { ry: ry + e * Math.PI / 2, trim: 5 });
      }
    }

    const door = primary && w >= 2.4 && H > 2.7;
    const hasGallery = dressed && primary && floors > 1 && gap > 2.25 && pitch > 2.56 && spare > 209;
    // Reserve one window per bay on every floor before spending the
    // remaining allowance on doors and the first balcony.
    const allowance=budget;
    for (let level = 0; level < floors; level++) {
      budget=allowance-(floors-level-1)*cols*4;
      const y = plinth + level * pitch;
      if (near && terrace && level && primary && w>3 && M.n+80<budget) {
        // Long projecting floors, smoked glass and white fascias.
        box(w/2,y,w-.12,.24,1.24,.54,"#fff7ef",3);
        box(w/2,y+.23,w-.18,.23,1.17,.54,"#eee7dc");
        pane(w/2,y+.46,w-.29,.59,1.106,"#779498",5);
        box(w/2,y+1.05,w-.17,.053,.09,1.114,iron);
        for(let k=0;k<=cols;k++) box(.14+(w-.28)*k/cols,y+.43,.037,.63,.052,1.127,iron);
        for(const k of [.12,w-.12]) box(k,y+.12,.155,pitch-.12,1.15,.55,"#eae2d9");
        if(hash2(value,level)>.45) {
          const k=.74+(w-1.48)*hash2(level,value);
          box(k,y+.455,.772,.282,.37,.795,"#a77254",3);
          for(let j=-1;j<=1;j++) M.tuft(x(k+j*.201,.796),y+.694,z(k+j*.201,.796),.55,"#42724a","#9aac60");
        }
      } else if (near && modern && level && primary && (level<=2 || rich && level%2===0) && M.n + 8 * (cols + 3) < budget) {
        box(w / 2, y, w - .32, .143, .86, .37, "#f1e8d8");
        box(w / 2, y + .9, w - .37, .068, .065, .765, iron);
        for (let i = 0; i <= cols; i++) box(.2 + i * (w - .4) / cols, y + .12, .044, .79, .044, .765, iron);
      }
      for (let j = 0; j < cols; j++) {
        const u = (j + .5) * gap, ground = base(u);
        if (near && !level && terrace && j===cols-1 && j!==mid && gap>2.5 && M.n+56<budget) {
          const gw=gap-.21, gh=Math.min(pitch-.41,2.44);
          pane(u,ground-.14,gw,gh+.14,.079,iron);
          for(let k=0;k<9;k++) pane(u,ground+k*gh/9,gw-.16,gh/9-.022,.102,"#9d968d",2);
          box(u,ground+gh,gw+.14,.17,.39,.14,pale);
          continue;
        }
        if (!level && door && j === mid && H > ground + 2.2) {
          if (near && spare > 128) {
            const px = x(u, 0), pz = z(u, 0);
            const local = groundH(M.x + M.ox + M.c * px + M.s * pz, M.z + M.oz - M.s * px + M.c * pz) - M.y;
            entrance(u, Number.isFinite(local) ? local : ground, !elaborate);
          } else pane(u, ground - .12, Math.min(1.4, gap * .58), Math.min(2.48, H - ground), .025, timber);
          continue;
        }
        const q = hash2(value + j, level + 17);
        if(ochreSide && level===1 && j%2===0 && y>ground+2.3) {
          gallery(u,y+.09,false);
          continue;
        }
        if (!ochreSide && hasGallery && (level === 1 || (rich && level === 2 && hash2(value,32)>.38)) &&
            j===mid && y>ground+2.3 && M.n+100<budget) {
          gallery(u, y+.09, level===1 ? q<.19 : q<.52);
          continue;
        }
        const width = Math.min(gap * .56, modern || shop ? 1.97 : 1.02);
        const sill = (level ? y : ground) + (modern && level ? .23 : shop ? pitch * .66 : .73);
        const h = Math.min(y + pitch - .46 - sill, modern ? 2.15 : church ? 3.6 : shop ? 1.1 : 1.73);
        if (h < .45 || sill < ground + .18) continue;
        const lit = q < .145;
        const reserved = (hasGallery && (!level || (level === 1 && j < mid)) ? elaborate ? 140 : 96 : 0)
          + (!level && door && j < mid ? elaborate ? 117 : 54 : 0);
        const free = budget - M.n - (cols-j)*4 - reserved;
        const detail = near && free >= 4;
        if (rich && free>86 && !shop) {
          // Deep surrounds, projecting lintel, shadow line and stone sill.
          const stone=modern?"#d3cdc4":"#dac198";
          for(const e of [-1,1]) box(u+e*(width*.5+.065),sill-.05,.138,h+.16,.183,.079,stone,3);
          box(u,sill+h+.026,width+.39,.125,.244,.086,stone,3);
          box(u,sill-.127,width+.44,.14,.37,.127,stone,3);
          pane(u,sill+h-.05,width+.035,.087,.109,shadow);
          if(!modern && !level && q<.43) {
            for(let i=-2;i<=2;i++) pane(u+i*width*.18,sill,.022,h,.174,iron);
            for(const y of [.27,.7]) pane(u,sill+h*y,width,.03,.178,iron);
          }
        } else if (detail) pane(u, sill - .09, width + .19, h + .19, .044, modern ? iron : pale, 3);
        pane(u, sill, width, h, near ? .068 : .034, lit ? "#ffd596" : pick(glass, q), 5, lit ? NIGHT : 0);
        if(level && near && !shop && (rich || primary)) {
          // Even high floors get a return, a sill and a crossbar.
          if(free<86) {
            box(u,sill-.078,width+.211,.084,.217,.083,modern?"#d3d1cb":pale,3);
            pane(u,sill+h-.046,width,.063,.095,iron);
          }
          if(free<10 || level>3) {
            pane(u,sill,.051,h,.092,modern?iron:timber);
            pane(u,sill+h*.72,width,.045,.087,modern?iron:timber);
          }
          if(rich && q>.75 && gap>2.22 && !terrace && level<7) {
            // Air-conditioning condenser, louvres and the drain run.
            const edge=u+width*.5+.37;
            box(edge,sill+.063,.574,.393,.328,.227,"#dcd5c8");
            pane(edge,sill+.114,.451,.296,.397,"#5f6767");
            for(let t=0;t<4;t++) pane(edge,sill+.135+t*.078,.44,.021,.404,"#b8b5ab");
            box(edge+.233,sill-.21,.034,.29,.037,.162,"#b5aea3");
          }
        }
        if (!detail || free < 10 || level > 3 || shop) continue;
        pane(u, sill, .045, h, .079, modern ? iron : timber);
        if (!modern) {
          pane(u, sill + h * .7, width, .053, .084, timber);
          if (free >= 20 && (!level || q > .54) && gap > width + 1.02) for (const e of [-1, 1]) {
            const k = u + e * (width * .5 + .287);
            pane(k, sill, .412, h, .083, timber, 2);
            if ((!level || rich) && free > 70) {
              const count=rich?13:5;
              for(let i=1;i<=count;i++) pane(k,sill+h*i/(count+1),.335,.026,.102,"#283932");
              if (rich) for(const t of [.12,.87]) box(k,sill+t*h,.42,.049,.036,.132,iron);
            }
          }
          if (!rich && free >= 28) box(u, sill - .097, width + .31, .098, .265, .09, pale);
          if (!rich && !level && free > 88) box(u, sill + h + .082, width + .41, .112, .306, .111, pale, 3);
        }
      }
    }
  }

  return function malteseBuilding(M, points, height, type, near, seed, fronts) {
    const n = points.length;
    if (n < 3 || !(height > 0)) return;
    let area = 0, cx = 0, cz = 0, longest = 0, axis = 0, perimeter = 0;
    for (let i = 0; i < n; i++) {
      const [x, z] = points[i], [u, v] = points[(i + 1) % n];
      const q = x * v - u * z, length = Math.hypot(u - x, v - z);
      area += q; cx += (x + u) * q; cz += (z + v) * q;
      if (length >= 1.65) perimeter += length;
      if (length > longest) { axis = Math.atan2(z - v, u - x); longest = length; }
    }
    if (Math.abs(area) < .02) return;
    const works = /^(industrial|warehouse|hangar|garage|garages|shed|service|greenhouse|roof)$/.test(type);
    const church = /^(church|cathedral|chapel|basilica)$/.test(type);
    // Favour limestone and timber within the old towns of Valletta, Mdina and Victoria.
    const x0 = M.ox + M.x, z0 = M.oz + M.z;
    const oldTown = (x0 - 42788) ** 2 + (z0 - 22322) ** 2 < 785 ** 2
      || (x0 - 32830) ** 2 + (z0 - 23732) ** 2 < 414 ** 2
      || (x0 - 18064) ** 2 + (z0 - 6172) ** 2 < 504 ** 2;
    const swieqi = x0>38900 && x0<40330 && z0>19130 && z0<20300;
    const modern = !church && !works && (!oldTown || height > 28) && ((swieqi && (height>8 || hash2(seed,9)<.68)) || height > 19 || /^(hotel|office|commercial)$/.test(type)
      || hash2(seed, 14) < (type === "apartments" ? .64 : .16));
    const kind = church ? "church" : works ? "works" : modern ? (swieqi ? "terrace" : "modern") : "traditional";
    const floors = clamp(Math.round(height / (church ? 7 : works ? 5.6 : 3.23)), 1, 18);
    const village = Math.hypot(x0-27344,z0-15426)<95;
    const wall = village ? pick(["#bc573f","#579089","#b48a4c","#687f90","#a16b4b"],hash2(seed,16)) :
      type === "greenhouse" ? "#abc3be" : pick(works || modern ? render : limestone, hash2(seed, 7));
    const timber = oldTown && hash2(seed, 90)<.45 ? pick(["#cea873","#f1dfc4","#94755a","#447655"],hash2(seed, 31)) : pick(paint, hash2(seed,19)), finish = modern || works ? 24 : 8;
    const [r, g, b] = rgbOf(wall), top = rgbOf(works ? "#989b9a" : modern ? "#ded9cb" : "#ccbaa2");
    // Use shared wall vertices and a separate cap for a crisp roof edge.
    // Earcut gives positive signed XZ area, so reverse its faces to point up.
    const faces = THREE.ShapeUtils.triangulateShape(points.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const first = M.n;
    M.room(3 * n, n * 6 + faces.length * 3);
    for (const [x, z, y] of points) {
      M.v(x, type === "roof" ? height - .24 : Math.min(y, height) - .65, z, r * .72, g * .71, b * .68, finish);
      M.v(x, height, z, r, g, b, finish);
    }
    for (const [x, z] of points) M.v(x, height, z, ...top, 12);
    const roof = first + 2 * n;
    for (const [i, j, k] of faces) M.t(roof + i, roof + k, roof + j);
    let budget = M.n + (near ? clamp(perimeter*23,1080,7800) : clamp(perimeter*3,116,800));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, l = area < 0 ? i : j, h = area < 0 ? j : i;
      const a = first + l * 2, b = first + h * 2;
      if (kind === "traditional" && longest >= 28) {
        const p = points[l], q = points[h];
        const count = sections(Math.hypot(q[0] - p[0], q[1] - p[1]));
        if (count > 1) {
          // Give each terrace its own stone and weathering. Split the shell
          // itself so colour boundaries cannot flicker against another face.
          M.room(count * 4, count * 6);
          for (let part = 1; part <= count; part++) {
            const key = seed + i * 97 + part * 719;
            const [r, g, b] = rgbOf(pick(limestone, hash2(key, 84)));
            const fade = .59 + hash2(key, 52) * .28, f = M.n;
            for (const t of [(part - 1) / count, part / count]) {
              const x = p[0] + t * (q[0] - p[0]), z = p[1] + t * (q[1] - p[1]);
              M.v(x, p[2] + t * (q[2] - p[2]) - .65, z, r * fade, g * fade, b * fade, finish);
              M.v(x, height, z, r, g, b, finish);
            }
            M.t(f, f + 2, f + 3); M.t(f, f + 3, f + 1);
          }
          continue;
        }
      }
      M.t(a, b, b + 1); M.t(a, b + 1, a + 1);
    }
    if (type === "roof") {
      M.room(0, faces.length * 3);
      for (const [i, j, k] of faces) M.t(first + 2 * i, first + 2 * j, first + 2 * k);
      for (const [x, z, y] of points) M.box(.15, height - y + .08, .15, iron, x, y - .1, z);
      return;
    }
    if (longest < 2 || height < 2) return;
    // Narrow terraced lots typically present their short side to the pavement.
    // Choose the strongest opposing faces for entrances and balconies.
    const front = axis + (Math.abs(area) < 1.4 * longest * longest ? Math.PI / 2 : 0);
    const tx = Math.cos(front), tz = -Math.sin(front);
    let left = -1, right = -1, low = -2.4, high = 2.4;
    for (let i = 0; i < n; i++) {
      const a = points[i], b = points[(i + 1) % n];
      const d = tx * (b[0] - a[0]) + tz * (b[1] - a[1]);
      if (d > high) { high = d; right = i; }
      if (d < low) { low = d; left = i; }
    }
    let remaining = perimeter;
    const facing=fronts && fronts.map(bits=>Boolean(bits & (area<0?1:2)));
    for (let i = 0; i < n && M.n < budget; i++) {
      const j = (i + 1) % n, a = points[area < 0 ? i : j], b = points[area < 0 ? j : i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 1.65) continue;
      const street = near && facing?.[i];
      const primary = street || i === left || i === right || (kind === "terrace" && length >= 6);
      const weight = length;
      const limit = Math.min(budget, M.n + Math.ceil((budget - M.n) * weight / remaining));
      // One mapped building can contain a whole terrace. Keep the shell and
      // vertex cap, but assign separate doorways and paint to houses in the row.
      const row = (kind === "traditional" || kind === "terrace") && length >= 10;
      const count = row ? (street ? clamp(Math.round(length/9),1,15) : sections(length)) : 1;
      const begin = M.n;
      let start = a, allowance = 0;
      for (let part = 1; part <= count && (street || M.n < limit); part++) {
        const t = part / count, key = seed + i * 97 + part * 719;
        const end = part === count ? b : a.map((v, k) => v + (b[k] - v) * t);
        const paintwork = count === 1 ? timber : pick(paint, hash2(key, 49));
        const onUrsula=street && maltaStreets.ursulaLane(x0+(start[0]+end[0])/2,z0+(start[1]+end[1])/2);
        const extra=street ? (onUrsula?2150:LOW?490:960) : 0;
        allowance+=extra;
        const detailLimit=begin+(limit-begin)*t+allowance;
        frontage(M,start,end,height,floors,kind,paintwork,key,primary||row,near,detailLimit,street);
        start = end;
      }
      budget+=allowance;
      remaining -= weight;
    }
    const center=[cx/(3*area),cz/(3*area)];
    if(church) {
      const [x,z,r]=roofSite(points,faces,...center);
      const rotunda=Math.hypot(x0-20011,z0-7588)<44;
      if(r>1.2) cupola(M,x,z,height,Math.min(r*.88,rotunda?14:8),near);
      if(Math.hypot(x0-15855,z0-4229)<48) {
        const u=x+10,v=z+9;
        M.box(5,21,5,pale,u,height,v,{trim:1});
        for(const s of bothSides) for(const d of [-1,0,1])
          M.box(.53,3.8,.21,iron,u+d*1.13,height+16,v+s*2.49);
        M.box(5.72,.47,5.72,pale,u,height+20,v);
        M.box(4.89,9,4.89,"#b88867",u,height+21,v,{tx:.04,tz:.04});
      }
    } else if(village && longest<30) {
      const [x,z,r]=roofSite(points,faces,...center);
      if(r>1) M.box(r*1.95,r*.72,r*1.91,"#914832",x,height,z,{ry:axis,tz:.04});
    } else if(near || longest>9) rooftop(M,points,faces,center,height,axis,seed,wall,near,works);
  };
})();

// Local X follows the kerb, +Z points into the pavement. All furniture
// shares the near chunk's draw call and has no simulation or collision.
function malteseStreet(M, seed) {
  const choice = hash2(seed, 66), iron = "#293438", gilt = "#b09358";
  const X = M.x + M.ox, Z = M.z + M.oz;
  const ground = (x, z) => groundH(X + M.c * x + M.s * z, Z - M.s * x + M.c * z) - M.y;
  if (choice < .17 || choice > .83) {
    // Tapered cast iron standard and a glazed, copper-capped lantern.
    M.cyl(.146, .104, .62, 8, iron, 0, -.085, .29);
    M.cyl(.077, .045, 2.42, 7, iron, 0, .53, .29);
    M.cyl(.122, .115, .07, 8, gilt, 0, .49, .29);
    M.box(.195, .168, .195, iron, 0, 2.91, .29, { tx: 1.85, tz: 1.85 });
    M.box(.294, .43, .294, "#f9dba2", 0, 3.074, .29, { glow: NIGHT, tx: 1.3, tz: 1.3 });
    for (const i of [-1, 1]) for (const j of [-1, 1])
      M.beam([i * .15, 3.074, .29 + j * .15], [i * .19, 3.5, .29 + j * .19], .019, iron);
    M.box(.51, .192, .51, "#375452", 0, 3.495, .29, { tx: .15, tz: .15 });
    M.cyl(.053, .014, .11, 6, gilt, 0, 3.68, .29);
    M.halo(0, 3.28, .29, 1.44, "#ffd39a", .37);
  } else if (choice < .53) {
    for (const x of [-.75, .75]) {
      const y = ground(x, .17);
      M.cyl(.099, .076, .8, 7, iron, x, y - .04, .17);
      M.cyl(.089, .089, .048, 7, "#e9cf87", x, y + .59, .17);
      M.cyl(.091, .033, .067, 7, iron, x, y + .76, .17);
    }
  } else if (choice < .66) {
    const oak = "#a8743f";
    for (const x of [-.65, .65]) {
      M.box(.105, .5, .51, iron, x, -.09, .39);
      M.beam([x, .32, .57], [x, .936, .75], .044, iron);
    }
    for (let i = 0; i < 3; i++) {
      M.box(1.79, .064, .154, oak, 0, .405, .19 + i * .175, { trim: 2 });
      M.box(1.79, .105, .053, oak, 0, .572 + i * .13, .57 + i * .038, { trim: 2 });
    }
  } else {
    const clay = hash2(seed, 33) < .6 ? "#ac6146" : "#d7ba8b";
    M.cyl(.239, .34, .582, 9, clay, 0, -.067, .421);
    M.cyl(.371, .371, .087, 9, clay, 0, .485, .421);
    M.cyl(.32, .32, .013, 9, "#493b2d", 0, .566, .421);
    for (let j = 0; j < 7; j++) {
      const t = j * 2.4, h = .43 + .35 * hash2(seed, 77 + j);
      M.tuft(.138 * Math.cos(t), .567, .421 + .138 * Math.sin(t), h, "#305138", j % 2 ? "#8b9f61" : "#5f8d69");
    }
  }
}
