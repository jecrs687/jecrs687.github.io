// OSM footprints are metres in the current Builder's frame, with local ground Y last.
"use strict";
const malteseBuilding = (() => {
  // The stone texture already supplies course staining and porous patches.
  // Start with sun-bleached cut faces, leaving darker ochre for older masonry.
  const limestone = ["#eedabc","#ffe9c7","#f5e5cd","#ebd5ac","#ffe9ce","#f3e4c9","#d6ba94","#eee1ce"];
  const render = ["#f6efdf","#f9eddb","#fff9ef","#f1e6d3","#eeeae0","#ffeed9","#f0ece3"];
  const pastel = ["#ebc8ae","#ebd4bd","#e0c0ac","#d6dfd5","#cadbde","#e6d5cc","#eeddba"];
  const paint = ["#255742", "#1f485c", "#7b3930", "#396453", "#304865", "#80472d", "#48726d", "#74513b", "#9c866a", "#625346"];
  const glass = ["#445563", "#657c83", "#84959b", "#4a636a"];
  const pale = "#f2deba", ochre = "#ad8f69", shadow = "#534638", iron = "#363e40";
  // Globigerina limestone as it has aged in Valletta: honey, straw and tan.
  const honey = ["#e2b878","#eac58c","#d8ab6c","#efcf9b","#d2a468","#e5c08a","#dcb884","#f0d5a8"];
  // Weathered greens, bare and varnished timber, cream, and a few blues and reds.
  const joiner = ["#33594a","#2d4f3c","#46685a","#cdb98f","#e0d0ab","#6b4a34","#8a6f50","#5b3d2b","#34495c","#74402f","#50614f","#b39a72"];
  // St Julian's, Sliema and the other newer towns: stone, cream, white and
  // washed pastel fronts, with much brighter paint on the balconies and doors.
  const townWalls = ["#efcd8b","#e8c07a","#f3deab","#e4b974","#e6c48c","#dfb878","#f0d6a0","#f6efdf","#efe6cf","#f7ecd6","#f1d6b2","#e9bfab","#e3c8ba","#d2dccf","#c9d7dc"];
  const bright = ["#2f7d4a","#a3292b","#2d5f9e","#b5712f","#1f5a45","#c69a3c","#6d3a22","#dcd6c4","#23787a","#8a2f3a","#3a6fae","#7a4a24"];
  const inValletta = (x, z) => (x - 42788) ** 2 + (z - 22322) ** 2 < 785 ** 2;
  const pick = (colors, value) => colors[Math.floor(value * colors.length)];
  const sections = length => clamp(Math.floor(length / 14), 1, 12);

  const lots = (length, street, row) => street ? clamp(Math.round(length/(row?6.8:9)),1,row?22:15) : sections(length);

  function wallFinish(key,traditional,oldTown,district,valletta) {
    if(traditional && district==="town" && !oldTown) {
      const i=Math.floor(hash2(key,84)*townWalls.length);
      return [townWalls[i],i<7 && hash2(key,257)<.85?8:24];
    }
    if(valletta) {
      const plaster=hash2(key,257)<.14;
      return [pick(plaster?["#ecd2a4","#e6c9a0","#e9c3a0","#efe0bd"]:honey,hash2(key,84)),plaster?24:8];
    }
    // Neighbouring lots in one footprint can have different finishes.
    // Retain more exposed limestone in the old cores and Gozo villages.
    const rendered=!traditional || hash2(key,257)<(oldTown ? .19 : district==="village" ? .35 : .59);
    const painted=rendered && hash2(key,183)<.224;
    const palette=rendered ? (painted ? pastel : render) : limestone;
    return [pick(palette,hash2(key,84)),rendered?24:8];
  }

  // Swieqi grew in the 1980s and 1990s: separate houses of three floors in
  // yellow stone or cream render, arched loggias with stone balusters or
  // bowed iron balconies, a carved door up a few steps and a garage.
  const suburbs = [["#e6bd78",8],["#dcb06a",8],["#ebc88c",8],["#e2c594",8],["#f3ead4",24],["#efe0bd",24],["#f6f1e4",24],["#ead3a6",24],["#e8c9a4",24]];
  const suburbFinish = key => suburbs[Math.floor(hash2(key,84)*suburbs.length)];
  function house(M,start,end,height,near,key,x0,z0) {
    const lx=end[0]-start[0], lz=end[1]-start[1], w=Math.hypot(lx,lz), low=Math.min(start[2],end[2]), H=height-low;
    if(w<3.6 || H<3) return false;
    const {ring,fan,opening}=stJuliansSights.parts, prev=[M.x+M.ox,M.y,M.z+M.oz,M.ry], ry=Math.atan2(-lz,lx);
    M.at(x0+(start[0]+end[0])/2,M.y+low,z0+(start[1]+end[1])/2,ry);
    const R=i=>hash2(key,700+i), foot=u=>lerp(start[2],end[2],clamp(u/w+.5,0,1))-low, [tone,mark]=suburbFinish(key), trim=mark/8;
    const side=R(1)<.5?-1:1, style=R(0)<.42?0:R(0)<.74?1:2, floors=clamp(Math.round(H/3.15),1,6), fh=H/floors, stone=R(2)<.5?"#f3e6c8":tone;
    const joinery=pick(["#4a3020","#f2eee2","#6b4226","#26352e","#3b3f42"],R(3)), wood=pick(["#8a5a30","#6b4024","#a06c3a","#2d5a43","#54331f"],R(4)), roller=pick(["#5b4a3c","#d9d2c2","#38473f","#8d6b48","#b9b4a8"],R(5)), dark="#25282a";
    const balusters=(u,y,z,l)=>{ M.box(l,.11,.22,stone,u,y,z,{trim:3}); M.box(l+.06,.12,.27,stone,u,y+.8,z,{trim:3}); const n=Math.max(2,Math.round(l/(near?.3:.7))); for(let i=0;i<n;i++) { const x=u-l/2+l*(i+.5)/n; if(near) { M.cyl(.05,.09,.33,5,stone,x,y+.11,z,{cap:false}); M.cyl(.09,.05,.36,5,stone,x,y+.44,z,{cap:false}); } else M.box(.26,.7,.1,stone,x,y+.11,z); } };
    const bowed=(u,y,l,d)=>{ M.box(l,.16,d,stone,u,y-.16,d/2,{trim:3}); M.box(l*.7,.22,d*.6,tone,u,y-.38,d*.3,{trim,tx:.8}); for(const s of [-1,1]) M.box(.04,.04,d,dark,u+s*l/2,y+.95,d/2); M.box(l,.05,.05,dark,u,y+.95,d); if(near) for(let i=0,n=Math.round(l/.15);i<=n;i++) { const x=u-l/2+l*i/n; M.beam([x,y,d-.03],[x,y+.4,d+.13],.011,dark); M.beam([x,y+.4,d+.13],[x,y+.95,d],.011,dark); } else M.pane(l,.85,"#8d8574",u,y+.05,d); };
    const garage=w>5.4 && R(6)<.72, gu=side*(w/2-1.75), du=garage?-side*w*.17:side*w*.2, wu=garage?-side*(w/2-.95):-side*w*.24;
    // ground floor
    // Outside steps end before the kerb, however narrow the pavement is.
    const [doorX,doorZ]=[x0+(start[0]+end[0])/2+lx/w*du,z0+(start[1]+end[1])/2+lz/w*du], room=malta.roadside(doorX,doorZ);
    const treads=clamp(Math.floor((room-.3)/.3),1,5), g=foot(du), up=Math.min(.75,.2+.6*R(7),treads*.18), top=2.15;
    for(let k=0,n=Math.ceil(up/.18-1e-6);k<n;k++) M.box(1.5,up*(1-k/n)+.2,.3,stone,du,g-.2,.16+k*.3,{trim:3});
    M.pane(1.4,top+.2,stone,du,g+up,.03,{trim:3}); fan(M,du,g+up+top,.03,.7,stone,24);
    M.pane(1,top,wood,du,g+up,.06,{trim:2}); fan(M,du,g+up+top,.06,.5,R(8)<.5?wood:"#46555c",0);
    if(near) { ring(M,du,g+up+top,.03,.52,.18,.1,stone,8); M.pane(.03,top,"#2c1d12",du,g+up,.075); for(const s of [-1,1]) for(const y of [.25,1.2]) { M.pane(.35,.78,"#2a211a",du+s*.25,g+up+y-.015,.068); M.pane(.31,.74,wood,du+s*.25,g+up+y,.074,{trim:2}); } M.box(.12,.2,.12,dark,du+.95,g+up+1.9,.12); M.blob(.08,.1,.08,"#f3e2b4",du+.95,g+up+1.88,.16,{glow:NIGHT,rough:0}); M.box(.26,.16,.03,"#e8e2cf",du-.95,g+up+1.5,.04); }
    if(garage) { const y=foot(gu); M.pane(2.95,2.5,stone,gu,y-.1,.03,{trim:3}); M.pane(2.6,2.25,roller,gu,y-.1,.06,{trim:2}); if(near) for(let k=1;k<5;k++) M.box(2.6,.02,.012,"#3a332b",gu,y+k*.45-.1,.066); }
    if(w>4.6) { const y=foot(wu)+1.05, arch=style===0; opening(M,wu,y,.04,1,1.15,near,{arch,frame:joinery,surround:stone}); if(near && R(9)<.6) for(let k=0;k<6;k++) M.box(.02,1.25,.02,dark,wu-.45+k*.18,y-.02,.17); }
    // upper floors
    for(let j=1;j<floors;j++) {
      const y=j*fh, a=side*w*.23, b=-side*w*.25, q=Math.min(1.35,w*.19);
      if(style===0) {                                 // a loggia behind an arch, stone balusters across it
        const h=Math.min(1.6,fh-q-.75);
        M.pane(q*2,h,"#5b4a38",a,y+.1,.03); fan(M,a,y+.1+h,.03,q,"#5b4a38"); ring(M,a,y+.1+h,.02,q,.24,.2,stone,near?10:6); for(const s of [-1,1]) M.box(.24,h,.22,stone,a+s*(q+.12),y+.1,.1,{trim:3});
        M.pane(q*1.3,Math.min(2.1,h+.6),"#46565e",a,y+.1,.05,{trim:5}); balusters(a,y+.05,.2,q*2);
        opening(M,b,y+.95,.04,1.05,1.05,near,{arch:R(10+j)<.6,frame:joinery,surround:stone});
      } else if(style===1) {                          // arched doors on bowed iron balconies, small square lights
        opening(M,a,y+.08,.04,1.35,1.75,near,{arch:true,frame:joinery,surround:null}); bowed(a,y+.08,2.35,.85);
        if(w>5) opening(M,b,y+1.05,.04,.95,1,near,{frame:joinery,surround:R(12)<.5?stone:null});
        if(near) M.box(2,.09,.2,stone,a,y+2.65,.1,{trim:3});
      } else {                                        // one long balcony with a balustrade, shutters and an awning
        const l=w*.84; M.box(l,.18,1.05,stone,0,y-.12,.52,{trim:3}); balusters(0,y+.06,.94,l-.1); for(const s of [-1,1]) M.box(.2,.98,1,stone,s*(l/2-.1),y+.02,.5,{trim:3});
        for(const u of [a,b]) { M.pane(1.9,2.3,stone,u,y+.06,.03,{trim:3}); M.pane(1.6,2.15,"#46565e",u,y+.06,.06,{trim:5}); if(near) for(const x of [-.78,0,.78]) M.box(.07,2.15,.05,joinery,u+x,y+.06,.08); if(R(14+j)<.5) M.pane(1.62,.9,"#d8d1bf",u,y+1.32,.085,{trim:2.75}); }
        if(R(20+j)<.4) { const cols=pick([["#e8e2cf","#3f7a5b"],["#efe6cf","#b5543c"],["#ece7d8","#4a74a0"]],R(13)), n=near?9:3, W=2.5; for(let k=0;k<n;k++) M.beam([a-W/2+W*(k+.5)/n,y+2.6,.08],[a-W/2+W*(k+.5)/n,y+2.05,1.15],W/n*.5,cols[k%2]); }
      }
      if(near && R(30+j)<.5) for(let k=0;k<3;k++) M.blob(.24,.3,.2,["#4f6f38","#5f8142","#46632f"][k],a-.6+k*.6,y+.55,style===1?.6:style===2?.7:.36);
      M.box(w,.1,.14,stone,0,y-.06,.05,{trim:3});
    }
    // parapet: balustrade, plain wall or iron rail
    const Y=H; M.box(w,.2,.42,stone,0,Y-.12,.12,{trim:3});
    if(R(15)<.4) { balusters(0,Y+.08,-.02,w-.5); for(const s of [-1,1]) M.box(.3,1.1,.3,stone,s*(w/2-.16),Y,-.02,{trim:3}); }
    else M.box(w-.02,.55+.5*R(16),.22,tone,0,Y,-.06,{trim});
    if(R(17)<.45) { M.box(w*.6,2.7,3.6,tone,side*w*.16,Y,-3.4,{trim}); M.pane(1.5,2,"#46565e",side*w*.16,Y+.15,-1.58,{trim:5}); if(R(18)<.2) { M.box(w*.62,.1,1.7,"#7a6248",side*w*.16,Y+2.5,-.85,{trim:2}); for(const s of [-1,1]) M.box(.1,2.5,.1,"#8a5a34",side*w*.16+s*w*.28,Y,-.15,{trim:2}); } }
    if(near) { if(R(19)<.6) cooler(b0(),fh+.35); M.box(.09,H-foot(w/2),.09,"#c9c1ae",w/2-.1,foot(w/2),.07); }
    function b0() { return -side*(w/2-.7); }
    function cooler(u,y) {
      M.box(.8,.56,.3,"#d9d6cb",u,y,.2,{trim:3}); M.pane(.44,.44,"#4f575b",u-.12,y+.06,.355);
      for(let k=0;k<4;k++) M.pane(.44,.022,"#b8b5ab",u-.12,y+.12+k*.1,.362);
      for(const e of [-1,1]) M.box(.04,.05,.42,dark,u+e*.3,y-.05,.2);
      M.box(.035,Math.max(.1,y-foot(u)-.1),.035,"#c9c1ae",u+.36,foot(u)+.1,.03);
    }
    M.at(...prev); return true;
  }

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

  // Rows of solar panels, tilted to the south, in the free circle of the roof beside the stair house.
  function panels(M,room,gap,near,seed) {
    const ry=M.ry, rows=clamp(Math.floor((room-gap)/1.5),0,3), blue=rgbOf(pick(["#1d2b44","#1a2538","#26334d"],hash2(seed,83)));
    M.ry=0;
    for(let i=0;i<rows;i++) {
      const v=gap+.5+1.5*i, half=Math.sqrt(Math.max(0,room*room-(v+.9)**2)), n=Math.min(6,Math.floor(2*half/1.04));
      if(n<1) break;
      const k=M.n, w=n*.52;
      for(const [y,z] of [[.86,0],[.3,.98]]) for(const s of bothSides) M.v(s*w,y,v+z,...blue,2);
      M.t(k,k+2,k+1); M.t(k+1,k+2,k+3);
      for(const [y,z] of [[.86,0],[.3,.98]]) for(const s of bothSides) M.v(s*w,y-.03,v+z,120,124,126,0);
      M.t(k+4,k+5,k+6); M.t(k+5,k+7,k+6);
      if(!near) continue;
      for(let j=0;j<=n;j++) {
        M.beam([j*1.04-w,.875,v-.01],[j*1.04-w,.315,v+.99],.016,"#c9ced0");
        if(j%2===0) M.box(.04,.84,.04,"#a9aeb0",j*1.04-w,0,v+.03);
      }
      for(const [y,z] of [[.875,0],[.595,.49],[.315,.98]]) M.beam([-w,y,v+z],[w,y,v+z],.014,"#c9ced0");
    }
    M.ry=ry;
  }

  // A roof covered with solar panels, as on a car park or a factory: long rows that face south, up to a metre from the parapet
  // and around the stair house (x, z, r). A row is one tilted strip; its panels are lines of the glass.
  function solarField(M,points,height,[x,z,r],seed) {
    const blue=rgbOf(pick(["#1d2b44","#1a2538","#26334d"],hash2(seed,83))), zs=points.map(p=>p[1]), keep=Math.min(r,2.4)+.4;
    // Where a line across the roof lies inside it, from west to east.
    const inside=v=>points.flatMap(([a,b],i)=>{ const [c,d]=points[(i+1)%points.length]; return b>v!==d>v ? [a+(c-a)*(v-b)/(d-b)] : []; }).sort((a,b)=>a-b);
    for(let v=Math.min(...zs)+1.2;v<Math.max(...zs)-2.2;v+=2.05) {
      const front=inside(v), back=inside(v+1.1);
      if(front.length!==back.length) continue;
      for(let i=0;i<front.length;i+=2) {
        const from=Math.max(front[i],back[i])+1.1, to=Math.min(front[i+1],back[i+1])-1.1;
        const parts=Math.abs(v+.5-z)<keep ? [[from,Math.min(to,x-keep)],[Math.max(from,x+keep),to]] : [[from,to]];
        for(const [west,east] of parts) {
          if(east-west<2) continue;
          const k=M.n;
          for(const [up,at] of [[.82,0],[.24,1.02]]) for(const u of [west,east]) M.v(u,height+up,v+at,...blue,2);
          M.t(k,k+2,k+1); M.t(k+1,k+2,k+3);
          for(const [up,at] of [[.8,0],[.05,.02]]) for(const u of [west,east]) M.v(u,height+up,v+at,96,99,101,0);
          M.t(k+4,k+5,k+6); M.t(k+5,k+7,k+6);
        }
      }
    }
  }

  // Remembers that a box at x, z on the roof of this house is solid. The angle is that of the roof's own axis.
  function solidOnRoof(points,[ox,y,oz],angle,x,z,wide,deep,high) {
    const c=Math.cos(angle), s=Math.sin(angle);
    points.solids.push({x:ox+c*x+s*z,z:oz-s*x+c*z,w:wide/2,d:deep/2,c,s,y0:y,y1:y+high});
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
    const site=roofSite(points,faces,...center), [x,z,r]=site;
    if(malta.solar(seed)===3) solarField(M,points,height,site,seed);
    if(r<1.42) return;
    const before=[M.ox+M.x,M.y,M.oz+M.z,M.ry];
    M.at(before[0]+x,before[1]+height,before[2]+z,angle);
    const plaster="#d4c5aa", lead="#718084", tank="#3c4647";
    const unit=r>2.36 && !works;
    if(unit) {
      solidOnRoof(points,[before[0]+x,before[1]+height,before[2]+z],angle,0,0,2.78,2.23,2.37);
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
        if(!unit) solidOnRoof(points,[before[0]+x,before[1]+height,before[2]+z],angle,u,0,1,1,1.18);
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
    if(!works && malta.solar(seed)===1) panels(M,r,unit?1.5:.9,near,seed);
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
  // One mapped block is a row of houses, so its roof is a patchwork too: low walls between the plots, and on many of
  // them a room over the stairs, a tank or a cooling unit.
  function roofPlots(M,points,height,angle,seed,wall,near) {
    const c=Math.cos(angle), s=Math.sin(angle), wide=7.4+2*hash2(seed,811), deep=10.5+3*hash2(seed,812);
    const local=points.map(([x,z])=>[c*x-s*z,s*x+c*z]), us=local.map(p=>p[0]), vs=local.map(p=>p[1]);
    const u0=Math.min(...us), v0=Math.min(...vs);
    const n=Math.floor((Math.max(...us)-u0)/wide), rows=Math.floor((Math.max(...vs)-v0)/deep);
    const inside=(u,v)=>{
      let odd=false;
      for(let i=0,j=local.length-1;i<local.length;j=i++) {
        const [a,b]=local[i], [d,e]=local[j];
        if((b>v)!==(e>v) && u<(d-a)*(v-b)/(e-b)+a) odd=!odd;
      }
      return odd;
    };
    const spots=[[.04,.04],[.96,.04],[.96,.96],[.04,.96],[.5,.5]];
    const free=(i,j)=>i>=0 && j>=0 && spots.every(([a,b])=>inside(u0+(i+a)*wide,v0+(j+b)*deep));
    const before=[M.ox+M.x,M.y,M.oz+M.z,M.ry];
    M.at(before[0],before[1]+height,before[2],angle);
    for(let i=0;i<n;i++) for(let j=0;j<rows;j++) {
      if(!free(i,j)) continue;
      const key=seed+i*37+j*911, dice=hash2(key,813), u=u0+(i+.5)*wide, v=v0+(j+.5)*deep, h=.5+.7*hash2(key,814);
      if(free(i-1,j)) M.box(.2,h,deep,"#c3b296",u-wide/2,-.04,v,{trim:3});
      if(free(i,j-1)) M.box(wide,h*.8,.2,"#bcaa8c",u,-.04,v-deep/2,{trim:3});
      const x=u+(hash2(key,815)-.5)*(wide-4), z=v+(hash2(key,816)-.5)*(deep-4.4);
      if(dice<.5) {
        solidOnRoof(points,[before[0],before[1]+height,before[2]],angle,x,z,2.5,2.2,2.49);
        M.box(2.5,2.35,2.2,wall,x,0,z,{trim:1});
        if(near) {
          M.box(2.7,.14,2.4,pale,x,2.35,z);
          M.pane(.85,1.9,"#5f6f6a",x+.3,.01,z+1.115,{trim:2});
        }
      }
      if(dice>.34 && dice<.8 && (near || dice>.5)) M.cyl(.52,.5,1.05,near?12:6,dice<.6?"#3c4647":"#8d9392",x,dice<.5?2.49:0,z);
      if(near && dice>.7) for(let k=0;k<2;k++) M.box(.86,.66,.36,"#d5d6d1",x+1.4+k*1.1,.08,z-.6);
    }
    M.at(...before);
  }
  const bothSides=[-1,1],steelGrey="#95a6ac";

  function cupola(M, x, z, bottom, r, near) {
    // Valletta's domes are bare weathered stone; red ones belong to the villages.
    const bare = Math.hypot(M.x + M.ox + x - 42788, M.z + M.oz + z - 22322) < 800;
    const red = bare ? "#cfc2a3" : "#a65a46", ribs = bare ? "#ddd0b0" : "#d09774", count = near ? 16 : 10;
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

  // Draws on one stretch of wall. "u" runs along the wall from a to b, "d" is
  // the distance out of it and "base" the ground at its foot. A long wall does
  // not stand on a straight line, so its foot is measured every few metres.
  function wallFrame(M, a, b, setback) {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz);
    const tx = dx / w, tz = dz / w, ry = Math.atan2(-tz, tx);
    const x = (u, d) => a[0] + tx * u - tz * (d-setback), z = (u, d) => a[1] + tz * u + tx * (d-setback);
    const pane = (u, y, width, h, d, color, trim = 0, glow = 0) =>
      M.pane(width, h, color, x(u, d), y, z(u, d), { ry, trim, glow });
    const box = (u, y, width, h, depth, d, color, trim = 0) =>
      M.box(width, h, depth, color, x(u, d), y, z(u, d), { ry, trim });
    const steps = w > 9 ? Math.ceil(w / 3) : 1, foot = [a[2]];
    for (let i = 1; i < steps; i++) foot.push(footing(M, x(w * i / steps, setback), z(w * i / steps, setback)));
    foot.push(b[2]);
    const base = u => {
      const t = clamp(u / w, 0, .9999) * steps, i = Math.floor(t);
      return foot[i] + (foot[i + 1] - foot[i]) * (t - i);
    };
    return {w,tx,tz,ry,x,z,pane,box,base};
  }
  // The ground under a point of a house, from the zero level of the house.
  const footing = (M, x, z) => groundH(M.x + M.ox + M.c * x + M.s * z, M.z + M.oz - M.s * x + M.c * z) - M.y;
  // The floors of one stretch of wall. The bays of a long front on a slope
  // share their upper floors: "datum" is the ground at the high end, and where
  // the street has dropped a full storey below it, there is one floor more.
  function storeys(a, b, H, floors, datum) {
    const bottom = datum === undefined ? (a[2] + b[2]) * .5 : Math.max(a[2], b[2]);
    const plinth = datum === undefined ? bottom : datum, lower = plinth - bottom > 2.5 ? 1 : 0;
    const count = Math.max(1, Math.round(floors * (H - plinth) / H)), pitch = (H - plinth) / count;
    const line = level => level ? plinth + (level - lower) * pitch : bottom;
    return {plinth,pitch,floors:count + lower,line};
  }

  // What a tall wall without rooms behind it collects: patches of newer plaster, an old window closed with
  // blocks, the small windows of a stairwell or a bathroom, their waste pipe and a cooling unit.
  function wear(M, {w,pane,box}, H, foot, value, near, tone) {
    const dice=i=>hash2(value,860+i), byte=v=>Math.min(255,Math.round(v)).toString(16).padStart(2,"0");
    const shade=k=>"#"+rgbOf(tone).map(v=>byte(v*k)).join("");
    for(let i=0;i<Math.min(5,w/3);i++) {
      const wide=.8+2.1*dice(i), high=.6+1.7*dice(i+9), u=clamp(w*dice(i+18),wide/2+.15,w-wide/2-.15);
      const plaster=shade(dice(i+36)<.5 ? .7+.14*dice(i+45) : 1.06+.12*dice(i+45));
      pane(u,lerp(foot+.5,H-high-.7,dice(i+27)),wide,high,.022+.003*i,plaster,3);
    }
    const levels=Math.floor((H-foot-1)/2.9), shaft=w*(.3+.4*dice(50));
    const closed=shaft+(shaft<w/2 ? 1 : -1)*Math.min(2.6,w*.27);
    for(let i=1;i<=levels;i++) {
      const y=foot+i*2.9-.9+.25*dice(51);
      if(y+1.3>H) break;
      pane(shaft,y-.08,.74,.92,.04,pale,3); pane(shaft,y,.56,.76,.052,"#41505a",5);
      pane(shaft,y+.36,.56,.04,.06,"#d8d5cb");
      if(near) box(shaft,y-.12,.82,.07,.17,.08,pale,3);
      if(i===1) { pane(closed,y-.3,1.04,1.7,.034,shade(.72),3); pane(closed,y-.24,.92,1.52,.042,shade(.93),1); }
      if(near && i===levels && dice(52)<.6) {
        box(closed,y+.3,.8,.55,.3,.22,"#dedbd0"); pane(closed-.1,y+.36,.44,.43,.375,"#5f6767");
        for(let k=0;k<4;k++) pane(closed-.1,y+.42+k*.1,.44,.02,.382,"#b8b5ab");
        for(const e of [-1,1]) box(closed+e*.3,y+.24,.04,.06,.4,.2,iron);
      }
    }
    const waste=shaft+(dice(53)<.5 ? .62 : -.62);
    box(waste,foot,.1,H-foot-.5,.1,.08,"#8f8a80");
    if(near) for(let i=1;i<=levels;i++) box((waste+shaft)/2,foot+i*2.9-1.1,.5,.07,.07,.08,"#8f8a80");
  }
  // A courtyard flank, a garage or a store: a plain wall with a vent and at
  // most one gate.
  function yardWall(M, face, H, {a,b,value,near,street,shop,slab,surround,joinery}) {
    const {w,x,z,pane,box,base}=face;
    const yardColour=pick(["#d9bd8b","#efd5a7","#edcfa2","#e2c59c","#f2dfc1"],hash2(value,218));
    // The cap has occasional repairs and the damp course climbs the
    // ground in short, uneven runs. All colour changes share the wall.
    const segments=near ? Math.ceil(w*1.53) : 1;
    const rgb=rgbOf(yardColour);
    M.room(4*(segments+1),18*segments);
    for(let i=0;i<=segments;i++) {
      const k=M.n,u=w*i/segments,bottom=base(u);
      const age=hash2(value+i,61),salt=hash2(value+i,82);
      const place=(y,tint)=>M.v(x(u,.018),y,z(u,.018),
        rgb[0]*tint,rgb[1]*tint,rgb[2]*tint,8);
      place(bottom-.27,.48+.25*salt);
      place(bottom+.31+.91*salt,.82+.15*age);
      place(H-.39-.22*age,.93+.064*age);
      place(H,.73+.144*salt);
      if(i) for(let j=k;j<k+3;j++) {
        M.t(j-4,j,j+1); M.t(j-4,j+1,j-3);
      }
    }
    box(w*.5,H-.13,w+.032,.167,.257,.073,slab,1);
    if(H-Math.max(a[2],b[2])>4.6) wear(M,face,H,Math.max(a[2],b[2]),value,near,yardColour);
    const left=hash2(value,444)<.5;
    const gate=street && (shop || hash2(value,242)<.68);
    const vent=w*(left ? .817 : .183),ventY=base(vent)+1.51;
    pane(vent,ventY,.54,.69,.042,slab,3);
    pane(vent,ventY+.057,.41,.573,.062,"#554d43");
    if(near) {
      box(vent,ventY-.03,.587,.068,.143,.069,yardColour,1);
      for(let i=-2;i<=2;i++) pane(vent+i*.082,ventY+.059,.018,.571,.082,iron);
      pane(vent,ventY+.325,.44,.019,.094,iron);
    }
    if(!street) return;
    if(near) {
      const y=Math.min(H-.58,Math.max(a[2],b[2])+3.04);
      M.wire([x(0,.105),y,z(0,.105)],[x(w,.105),y,z(w,.105)],.143,iron,.017,6);
      const drain=w*(left ? .643 : .357);
      box(drain,H-.488,.216,.147,.514,.218,yardColour,1);
      box(drain,H-.426,.14,.054,.106,.446,shadow);
    }
    if(!gate) return;
    const u=left ? 1.93 : w-1.93;
    const y=base(u),radius=Math.min(1.48,w*.251);
    const h=Math.min(2.31,H-y-.655);
    const panel=pick(["#7e6751","#616c67","#ad9c85","#6c4740","#626974"],hash2(value,409));
    pane(u,y-.16,radius*2+.044,h+.17,.052,"#312d26");
    pane(u,y-.093,radius*2-.042,h+.082,.074,panel,2);
    if(!near) return;
    for(const e of [-1,1]) {
      box(u+e*(radius+.104),y-.183,.203,h+.185,.192,.07,slab,1);
      box(u+e*(radius+.104),y+h-.094,.252,.112,.25,.084,surround,3);
    }
    if(shop || joinery<.42) {
      box(u,y+h,2*radius+.62,.201,.29,.103,surround,3);
      for(let j=1;j<13;j++) pane(u,y+h*j/13,2*radius-.03,.022,.092,shadow);
    } else {
      // Segmental arch over a pair of broad timber leaves.
      M.room(48,132);
      for(let i=0;i<=11;i++) {
        const k=M.n,t=i/11*2-1,spring=y+h+.294*(1-t*t);
        const p=u+radius*t;
        M.v(x(p,.076),y+h-.028,z(p,.076),...rgbOf(panel),16);
        M.v(x(p,.076),spring,z(p,.076),...rgbOf(panel),16);
        M.v(x(p,.114),spring,z(p,.114),...rgbOf(surround),8);
        const q=u+(radius+.214)*t;
        M.v(x(q,.114),spring+.191,z(q,.114),...rgbOf(surround),8);
        if(i) for(const j of [k,k+2]) {
          M.t(j-4,j,j+1);M.t(j-4,j+1,j-3);
        }
      }
      box(u,y+.01,.057,h+.253,.061,.094,shadow,2);
      for(const e of [-1,1]) for(const f of [.21,.82])
        pane(u+radius*.798*e,y+h*f,radius*.367,.062,.109,iron);
    }
    box(u,y+.82,.247,.065,.074,.118,iron);
  }

  // Rainwater pipe, meter box, street lamp and cables on the front of a house.
  // A shopfront has its own light, and the cables pass above its sign.
  function services(M, face, H, {a,b,value,modern,ursula,floors,pitch,plinth,shops,joint}) {
    const {w,ry,x,z,box,pane,base}=face, open=shops.length>0;
    const pipe=modern?"#7a7771":"#655344";
    const drain=w-.26, foot=base(drain);
    // Service conduits and individual downpipe clamps follow the pitch.
    if(hash2(value,92)>.26 && !joint) {
      box(drain,foot,.094,H-foot-.12,.093,.109,pipe);
      for(let j=0;j<floors;j++) {
        const y=foot+.49+j*pitch;
        if(y<H-.18) box(drain,y,.13,.064,.134,.11,"#494441");
      }
      if(w>5 && !open) {
        box(w-.52,foot+1.02,.29,.37,.148,.12,"#9b9180");
        pane(w-.52,foot+1.21,.195,.104,.207,"#433e36");
      }
    }
    if(floors>1 && w>4.5 && !ursula && !open && !joint && hash2(value,256)>.68) {
      const u=.59, y=base(u)+pitch-.46;
      // Street-light cantilever with a porcelain insulator and a wall feed.
      box(u,y-.31,.126,.48,.057,.126,iron);
      M.beam([x(u,.138),y,z(u,.138)],[x(u,.98),y+.26,z(u,.98)],.032,iron);
      M.beam([x(u,.138),y-.22,z(u,.138)],[x(u,.69),y+.17,z(u,.69)],.018,iron);
      box(u,y+.207,.263,.11,.518,1.13,"#555951");
      M.box(.225,.051,.471,"#ffe8b7",x(u,1.13),y+.161,z(u,1.13),{ry,glow:NIGHT});
    }
    if(!modern) {
      // Leave headroom for the step, arched fanlight and its keystone.
      // On steep grades route the feed above the uphill end of the lot.
      const feed=Math.max(plinth+pitch-.24,Math.max(a[2],b[2])+3.17,...shops.map(s=>s.y+s.h+.06));
      if(feed+.17<H) for(let j=0;j<3;j++) {
        const y=feed+j*.048;
        M.wire([x(0,.17),y,z(0,.17)],[x(w,.17),y,z(w,.17)],.035+j*.035,"#342c24",.013,5);
      }
      for(const e of [.09,w-.09]) box(e,base(e),.14,H-base(e)-.19,.182,.049,"#c4ad8a",1);
    }
  }

  function frontage(M, a, b, H, {floors,kind,timber,value,primary,near,budget,street,setback=0,shops=[],bay,bare=-9}) {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.65 || H < 1.9) return;
    const face = wallFrame(M, a, b, setback), {w,tx,ry,x,z,pane,box,base} = face;
    const terrace = kind === "terrace";
    const shop = kind === "works", modern = terrace || kind === "modern", church = kind === "church";
    // Anchor openings to the local pavement, even on uphill sides of a block.
    const plan = storeys(a, b, H, floors, bay?.datum), {plinth,pitch,line} = plan;
    floors = plan.floors;
    if (pitch < 1.4) return;
    const cols = clamp(Math.round(w / (shop ? 5 : church ? 4.8 : 3.05)), 1, Math.max(street ? Math.ceil(w / 4.4) : 1, Math.min(30, Math.floor((budget - M.n) / (4 * floors)))));
    const gap = w / cols, mid = Math.floor((cols - 1) / 2);
    const traditional = kind === "traditional";
    const spare = budget - M.n - cols * floors * 4;
    const elaborate = spare > 336;
    const dressed = near && traditional && spare > 75;
    const rich = street && near && w>=3.5;
    const oldStreet = rich && traditional;
    // The ochre gallery row faces the green timber bays across St Ursula.
    const X=M.x+M.ox+x(w/2,setback),Z=M.z+M.oz+z(w/2,setback);
    const district=maltaSettlement(X,Z);
    const village=district==="village", cottage=district==="coastal";
    const ursula=oldStreet && maltaStreets.ursulaLane(X,Z);
    const ochreSide=ursula && tx<-.65;
    const garden=setback>1 && !shop && !church && pitch>2.71 && gap>=2.36;
    const own=bay ? bay.key : value;               // what differs from bay to bay
    const deckStyle=hash2(own,298);
    const joinery=hash2(value,322);
    const valletta=traditional && inValletta(X,Z);
    const stacks=valletta || traditional && district==="town" && !ursula;
    const whitewash=traditional && !ursula && hash2(value,116)<(village ? .4 : valletta ? .07 : stacks ? .1 : .21);
    // Steps in front of a door need a pavement to stand on.
    const verge=setback ? 9 : malta.roadside(X,Z);
    const covered=modern && primary && w>=3.35 && floors>1 && pitch>2.39 && !(bay && hash2(own,511)<.3);
    const slab=pick(["#e0cdae","#f7f3eb","#fdf0d7","#efe2cb"],hash2(value,311));
    const surround=pick(["#f5e5c7","#f7eedc","#f2e5d0","#ead6b8","#fff4de"],hash2(value,79));
    const frame=pick(["#43494b","#544d45","#9a9485","#c6c1ae"],hash2(value,74));
    if(ursula) timber=ochreSide ? "#bd914e" : "#337254";
    // A courtyard flank, garage or store presents much less glazing than
    // an inhabited frontage. Keep that distinction at both mesh distances.
    const yardRoll=hash2(value,731);
    const yardChance=shop ? .51 : village ? (floors===1 ? .51 : .235) : floors===1 ? .24 : .05;
    const quietWall=bare<0 && !setback && !shops.length && !bay && !church && !cottage && !terrace && w>5.12 && w<17 &&
      H-Math.max(a[2],b[2])>2.78 && H-plinth<7.83 && (!modern || floors===1) &&
      !maltaStreets.ursulaLane(X,Z) && yardRoll<(street ? yardChance : primary ? .19 : .43);
    if(quietWall) {
      yardWall(M,face,H,{a,b,value,near,street,shop,slab,surround,joinery});
      return;
    }
    if (rich && (traditional || church || modern)) services(M,face,H,{a,b,value,modern,ursula,floors,pitch,plinth,shops,joint:Boolean(bay)});

    if(rich && shop && pitch>3.6 && !shops.length) {
      const y=plinth+pitch-.64;
      box(w/2,y,w+.07,.118,.362,.14,"#7e7970",3);
      for(const e of [.17,w-.17]) {
        const h=base(e);
        box(e,h,.144,H-h,.167,.089,"#857e73",3);
        box(e,h+.1,.226,.65,.229,.103,"#584f47",3);
      }
      M.wire([x(0,.21),y,z(0,.21)],[x(w,.21),y,z(w,.21)],.19,"#292e30",.019,6);
    }
    if (near) {
      // Projecting coping, shadow course and slender returns at street corners.
      box(w / 2, H - .17, w + .1, .21, .28, .015, modern ? "#eee9e0" : pale, 3);
      pane(w / 2, H - .26, w, .086, .026, ochre);
      if (floors > 1 && !shop && plinth + pitch > bare) pane(w / 2, plinth + pitch - .095, w, .145, .045, pale);
      if (dressed) {
        // An irregular salt line follows the kerb. On limewashed lots the
        // adjoining strip changes from exposed stone to rough plaster.
        const cells=rich?Math.min(28,Math.ceil(w*2.2)):1;
        const rows=whitewash?4:2;
        M.room((cells+1)*rows,cells*rows*3);
        const cream=pick(["#fff5de","#f6f2e6","#f9ebcf","#f7e3c6"],hash2(value,255));
        for(let i=0;i<=cells;i++) {
          const k=M.n,u=w*i/cells, y=base(u);
          const salt=hash2(value+i,72);
          const edge=y+.137+salt**3*.376+.047*Math.sin(3*u);
          M.v(x(u,.019),y-.33,z(u,.019),123,110,94,8);
          M.v(x(u,.019),edge,z(u,.019),190+22*salt,169+20*salt,137+18*salt,8);
          if(whitewash) {
            const tone=.82+.12*salt;
            M.v(x(u,.019),edge,z(u,.019),...rgbOf(cream).map(v=>v*tone),24);
            M.v(x(u,.019),Math.min(H-.41,plinth+pitch-.101),z(u,.019),...rgbOf(cream),24);
          }
          if(i) for(let j=k;j<k+rows;j+=2) {
            M.t(j-rows,j,j+1); M.t(j-rows,j+1,j+1-rows);
          }
        }
        box(w / 2, H - .34, w + .025, .085, .203, .029, "#c9ac83", 3);
        if(rich && deckStyle>.44 && H-plinth>3.12) {
          // Corbels support a broader, weather-darkened coping.
          const n=Math.min(17,Math.floor(w/.691));
          box(w/2,H-.183,w+.077,.095,.424,.13,"#bc9e76",3);
          for(let i=0;i<n;i++) {
            const u=w*(i+.5)/n;
            M.box(.131,.236,.167,"#d7bc95",x(u,.124),H-.416,z(u,.124),{ry,tz:2.06,tx:1.23,trim:3});
          }
        }
        // Stagger the parapet between adjacent limestone lots.
        if(street && !ursula && hash2(value,101)<.57) {
          const rise=.21+.43*hash2(value,194);
          box(w/2,H-.013,w,rise,.212,-.079,"#c7a881",1);
          box(w/2,H+rise-.024,w+.063,.098,.317,-.056,pale,3);
        }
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

    // Behind an arcade that is built by hand there is only a plain wall, and so
    // there is up to the roof of a neighbour ("bare").
    const covers = shops.filter(s => s.top);
    const behind = (u, y) => y < bare || covers.some(s => u > s.from && u < s.to && y < plinth + s.top);
    // Terraces step behind solid end piers. A short bay of flush windows
    // reads as a stair core beside the wider opening on larger elevations.
    function loggia(level,y) {
      const full=cols<=2 || terrace && deckStyle<.54;
      const from=full || deckStyle<.5 ? 0 : 1;
      const to=full || deckStyle>=.5 ? cols : cols-1;
      const left=gap*from+.08,right=gap*to-.08;
      const span=right-left, u=(left+right)/2;
      const depth=setback+.84+.19*deckStyle;
      const last=level===floors-1;
      const detail=near && budget-M.n>135;
      const glazed=deckStyle>.67 || terrace && hash2(value,level+971)<.33;
      const enclosed=glazed && level<4 && hash2(value,level+553)<.43;
      box(u,y,span+.09,.204,depth+.08,depth*.5,slab,3);
      if(last) box(u,H-.23,span+.11,.216,depth+.07,depth*.5,slab,3);
      if(detail) {
        box(u,y+.212,span-.08,.047,.079,depth-.06,"#8e8370",3);
        // Shaded inner plaster behind the sliding lights.
        pane(u,y+.21,span,pitch-.22,.059,"#978e7e",3);
      }
      for(const edge of [left+.074,right-.074]) {
        const solid=edge===left+.074 ? deckStyle<.55 : deckStyle>.44;
        const d=solid ? depth-.078 : .196;
        box(edge,y+.201,.194,pitch-.197,d,depth-.065-d/2,solid?slab:"#cdc0af",3);
        if(detail && solid) box(edge,y+.2,.128,pitch-.202,.047,depth-.058,"#b5a995",3);
      }
      if(glazed) {
        box(u,y+.191,span,.224,.174,depth-.055,slab,3);
        pane(u,y+.409,span-.23,.764,depth-.066,"#81999e",5);
        if(enclosed && detail) {
          const count=Math.max(2,Math.round(span/.89));
          for(let i=0;i<count;i++) {
            const width=(span-.29)/count;
            const k=left+.145+width*(i+.5);
            pane(k,y+1.224,width-.04,pitch-1.27,depth-.06,"#7996a1",5);
            pane(k-width*.5,y+1.21,.046,pitch-1.21,depth-.034,slab);
          }
        }
      } else {
        const bars=detail?4:1;
        for(let j=0;j<bars;j++)
          pane(u,y+.397+j*.186,span-.16,.043,depth-.048,frame);
      }
      box(u,y+1.166,span-.091,.061,.082,depth-.059,frame);
      if(detail) {
        const bars=Math.ceil(span/1.35);
        for(let j=1;j<bars;j++)
          box(left+j*span/bars,y+.195,.042,.996,.063,depth-.057,frame);
        if(hash2(value,level+101)>.58 && span>3.1 && budget-M.n>98) {
          const k=left+.72+(span-1.45)*hash2(value,level);
          box(k,y+.206,.74,.334,.324,depth-.43,"#985c40",3);
          box(k,y+.505,.78,.073,.353,depth-.43,"#ae7656",3);
          for(const offset of [-.22,0,.22])
            M.tuft(x(k+offset,depth-.43),y+.546,z(k+offset,depth-.43),.58,"#385334","#8d9c4b");
        }
      }
      return [from,to];
    }

    const garage=bay ? bay.service : terrace || (rich && !shop && !church && !ursula && hash2(value,816)>.55);
    // Ground floor that is spoken for: shopfronts, and the lobby of a long
    // front. The door of the house moves into the widest stretch that is left.
    const door = primary && w >= 2.4 && H > 2.7 && (!bay || bay.lobby) && !shops.some(s => s.door);
    const taken = shops.map(s => [Math.max(0, s.from), Math.min(w, s.to)]);
    const vacant = (u, half) => taken.every(([l, r]) => u + half < l || u - half > r);
    let doorAt = gap * (mid + .5), doorRoom = 9;
    if (door && !bay && !vacant(doorAt, .85)) {
      const edges = [.3, ...taken.flat().sort((p, q) => p - q), w - .3];
      doorRoom = 0;
      for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > doorRoom) {
        doorRoom = edges[i + 1] - edges[i]; doorAt = (edges[i + 1] + edges[i]) / 2;
      }
      taken.push([doorAt - .9, doorAt + .9]);
    }
    const lobbyWidth = door && bay ? clamp(w * .36, 2.6, 4.4) : 0;
    if (lobbyWidth) taken.push([doorAt - lobbyWidth / 2 - .3, doorAt + lobbyWidth / 2 + .3]);

    function forecourt() {
      const middle=doorAt, gate=lobbyWidth ? lobbyWidth/2+.3 : 1.06;
      const left=door ? middle-gate : 1e9, right=door ? middle+gate : 1e9;
      const limit=garage && gap>2.5 ? w-gap+.04 : w-.08;
      // Low boundary walls stop at both the gate and garage. Each run
      // follows the pavement separately and never extends past the lot.
      for(const [lo,hi] of [[.08,Math.min(left,limit)],[right,limit]]) {
        if(hi-lo<.51) continue;
        const u=(lo+hi)*.5, width=hi-lo, foot=Math.max(base(lo),base(hi));
        const drop=foot-Math.min(base(lo),base(hi))+.17;
        const cap=foot+.59;
        box(u,foot-drop,width,.59+drop,.218,setback-.153,"#cbb897",3);
        box(u,cap,width+.04,.098,.267,setback-.153,pale,3);
        for(const edge of [lo+.085,hi-.085]) {
          box(edge,base(edge)-.15,.24,cap-base(edge)+.69,.28,setback-.163,"#dcc6a4",3);
          M.box(.31,.116,.314,pale,x(edge,setback-.163),cap+.536,z(edge,setback-.163),{ry,tx:.63,tz:.63,trim:3});
        }
        if(!near || width<1.03) continue;
        box(u,cap+.474,width-.06,.041,.047,setback-.151,iron);
        const n=Math.ceil(width/.18);
        for(let i=1;i<n;i++) pane(lo+i*width/n,cap+.077,.029,.405,setback-.143,iron);
        // Layered shrubs sit behind the railing, inside the front garden.
        for(let i=0;i<Math.min(6,Math.floor(width/.52));i++) {
          const k=lo+.37+.51*i;
          const shade=i%3?"#476437":"#627b3d";
          M.blob(.42,.37+.22*hash2(i,value),.364,shade,x(k,.711),cap+.372,z(k,.711),{rough:.31,glow:6});
          M.tuft(x(k,.84),cap+.527,z(k,.84),.373,"#4e6836","#92a65f");
        }
      }
      if(!near || !door || lobbyWidth) return;
      for(let i=0;i<3;i++)
        box(middle,base(middle)-.117,1.81,.231+i*.125,.378,1.031-i*.329,"#beab8e",3);
      for(const e of [-1,1]) {
        const k=middle+e*.9;
        const at=(y,d)=>[x(k,d),base(middle)+y,z(k,d)];
        M.beam(at(1.264,.23),at(.975,1.21),.026,iron);
        for(const d of [.31,.74,1.17]) box(k,base(middle)+.029,.043,1.287-.294*d,.044,d,iron);
      }
    }
    // The way into a long building: glass doors between stone jambs, one step
    // up, under a canopy with lights.
    function lobby(u, y) {
      const r=lobbyWidth/2, h=Math.min(line(1)-y-.45,2.55);
      pane(u,y-.3,lobbyWidth+.3,h+.5,.03,slab,3);
      pane(u,y+.12,lobbyWidth-.1,h-.12,.055,"#34424a",5,NIGHT);
      box(u,y+h+.02,lobbyWidth+.7,.2,1.35,.67,slab,3);
      if(!near) return;
      box(u,y-.15,lobbyWidth+.5,.27,.5,.25,slab,1);
      box(u,y+h-.05,lobbyWidth+.76,.07,1.41,.67,frame);
      for(const e of [-1,1]) {
        box(u+e*(r+.08),y-.1,.2,h+.12,.2,.1,surround,3);
        M.box(.34,.05,.34,"#ffe6b8",x(u+e*r*.55,.7),y+h-.09,z(u+e*r*.55,.7),{ry,glow:NIGHT});
      }
      const leaves=lobbyWidth>3.4 ? 4 : 3;
      for(let i=0;i<=leaves;i++) box(u-r+.05+(lobbyWidth-.1)*i/leaves,y+.1,.06,h-.12,.07,.08,frame);
      for(const f of [.03,.8,.985]) box(u,y+.1+(h-.16)*f,lobbyWidth-.1,.055,.07,.08,frame);
      for(const e of [-1,1]) box(u+e*.12,y+.85,.03,.5,.05,.13,"#c9c4b6");
      box(u+r+.34,y+1.35,.24,.34,.05,.03,"#8b8f90");
    }
    function entrance(u, y, lean) {
      const width = Math.min(gap * .69, doorRoom - .55, shop ? 3.4 : church ? 2.25 : 1.25);
      const arch = !shop && !modern && !cottage && (street || !village || hash2(value,921)<.69);
      const porch=modern && rich && !garden && gap>2.18 && pitch>2.97 && doorRoom>2.4 && verge>1.1;
      const rise = porch?.363:arch && pitch > 3.04 && gap > 2.3 && verge > .7 ? .155 : 0;
      if(porch) {
        for(let step=0;step<3;step++) {
          const run=.88-.25*step;
          box(u,y-.12,width+.41,.24+.121*step,run,run*.5,slab,3);
          box(u,y+.087+.121*step,width+.46,.036,.088,run,"#d3c3b4",3);
        }
        for(const e of [-1,1]) {
          const k=u+e*(width*.5+.18);
          M.beam([x(k,.16),y+1.19,z(k,.16)],[x(k,.89),y+.91,z(k,.89)],.023,frame);
          for(const d of [.17,.85]) box(k,y+.11,.034,(1.18-.39*d),.038,d,frame);
        }
      }
      if (rise && !garden && !porch) box(u, y - .155, width + .62, .31, .624, .273, "#c9ae89", 3);
      y += garden ? .362 : rise;
      const r = width * .5, h = Math.min(H - y - r - .24, shop ? 3.3 : church ? 3.4 : 2.05);
      if (h < 1.42) return;
      pane(u, y, width + .27, h + .11, .064, pale, 3);
      pane(u, y, width, h, .085, shop ? "#767c7d" : timber, shop ? 3 : 2);
      box(u, y - .12, width + .35, .18, .33, .115, pale, 3);
      if (shop) {
        const slats=rich?24:9;
        for (let i = 1; i < slats; i++) pane(u, y + h * i / slats, width, .023, .11, "#414543");
        if(rich) {
          box(u,y+h,width+.28,.25,.33,.158,"#968d7c",3);
          box(u,y+.02,width,.076,.07,.134,iron);
          for(const e of [-1,1]) {
            box(u+e*(width*.5+.034),y,.082,h,.13,.122,iron);
            for(let k=0;k<5;k++) pane(u+e*(width*.5+.038),y+.13+k*.17,.079,.087,.194,"#e1ae42");
          }
        }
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
          // Layered architraves at larger domestic doors. The outer moulding
          // runs into short square imposts and a separate tapered keystone.
          if(gap>2.45 && budget-M.n>196 && !ursula) {
            const rad=r+.214;
            const arc=t=>[x(u+Math.cos(t)*rad,.184),y+h+Math.sin(t)*rad,z(u+Math.cos(t)*rad,.184)];
            for(let i=0;i<10;i++) M.beam(arc(i*Math.PI/10),arc((i+1)*Math.PI/10),.058,"#d3b98d");
            M.box(.191,.269,.176,pale,x(u,.195),y+h+r-.038,z(u,.195),{ry,tx:1.37,trim:3});
            for(const e of [-1,1]) {
              const k=u+e*rad;
              box(k,y,.121,h,.23,.115,"#d8c29d",3);
              box(k,y,.204,.46,.302,.161,pale,3);
              box(k,y+h-.121,.304,.113,.29,.18,"#e2c99e",3);
            }
          }
        }
        box(u, y + h + r - .045, .174, .245, .18, .082, pale, 3);
        if (!lean) for (const s of [-1, 1]) {
          const k = u + s * (r + .079);
          box(k, y, .15, h, .193, .068, pale, 3);
          box(k, y + h - .108, .285, .11, .274, .108, pale, 3);
        }
      } else {
        box(u, y + h + .06, width + .48, .115, .65, .295, pale);
        if(rich && !lean && !church) {
          for(const e of [-1,1]) {
            box(u+e*(r+.085),y,.147,h+.081,.325,.143,"#c4b295",3);
            box(u+e*(r+.085),y,.197,.304,.362,.166,slab,3);
          }
          pane(u,y+h-.196,width,.196,.156,iron);
          for(let i=-3;i<=3;i++) pane(u+i*width*.127,y+h-.195,.023,.189,.178,frame);
        }
      }
    }

    // An iron balcony is closed on all three sides: uprights and two rails
    // along the front, and the same turned round the ends to the wall.
    function railing(u, y, width) {
      box(u, y + .882, width + .073, .075, .087, .858, timber);
      pane(u, y + .166, width, .05, .864, iron);
      for (let i = -5; i <= 5; i++) pane(u + i * width / 10, y, .042, .89, .86, iron);
      for (const s of [-1,1]) {
        const k = u + s * width / 2;
        box(k, y + .882, .07, .074, .86, .422, iron);
        box(k, y + .166, .03, .05, .84, .43, iron);
        for (const d of [.16, .39, .62]) box(k, y, .034, .89, .034, d, iron);
      }
    }
    function gallery(u, y, open) {
      const width = Math.min(3.18, gap * .91), h = Math.min(2.51, pitch - .42);
      box(u, y, width + .21, .16, .97, .44, pale, 3);
      // Over a shopfront the slab rests on the beam behind the sign.
      if (y > line(2) - .5 || vacant(u, width / 2)) for (const e of [-1, 1]) {
        const k = u + e * width * .36;
        // Splayed carved brackets, broad at the slab and inset at the toe.
        M.box(.162, .416, .26, "#d3b88f", x(k, .23), y - .412, z(k, .23), { ry, tx: 1.6, tz: 3.34, trim: 3 });
        if (elaborate) box(k, y - .105, .325, .105, .869, .403, pale);
      }
      if (open) {
        pane(u, y + .15, width * .57, h - .19, .08, "#3e5562", 5);
        pane(u, y + .15, .066, h - .19, .105, timber);
        if(village && rich && hash2(value,205)<.61) {
          // Pairs of turned limestone balusters between square end piers.
          box(u,y+.16,width,.151,.173,.844,"#c4b195",3);
          box(u,y+1.01,width+.09,.122,.213,.843,pale,3);
          for(const side of [-1,1]) {
            const k=u+side*(width/2-.078);
            box(k,y+.17,.175,.853,.192,.844,pale,3);
            box(k,y+.987,.182,.129,.856,.425,pale,3);
          }
          for(let i=-4;i<=4;i++) {
            const k=u+width*i/10.3;
            M.cyl(.091,.055,.379,6,"#cfb895",x(k,.844),y+.306,z(k,.844));
            M.cyl(.055,.097,.326,6,pale,x(k,.844),y+.685,z(k,.844));
          }
          return;
        }
        railing(u, y + .16, width);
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

    if(garden && (door || bay) && !shops.length) forecourt();
    if(bay?.index) box(0,Math.min(a[2],b[2])-.2,.3,H-Math.min(a[2],b[2])+.2,.16,.05,slab,3);
    const hasGallery = dressed && !cottage && primary && floors > 1 && gap > 2.25 && pitch > 2.56 && spare > 209;
    // Reserve one window per bay on every floor before spending the
    // remaining allowance on doors and the first balcony.
    const allowance=budget;
    for (let level = 0; level < floors; level++) {
      budget=allowance-(floors-level-1)*cols*4;
      const y = line(level), next = line(level + 1);
      const balcony=covered && level && !behind(w/2,y) && y>Math.max(a[2],b[2])+2.21 &&
        (street && level<=4 || M.n+cols*8+66<budget) ? loggia(level,y) : null;
      for (let j = 0; j < cols; j++) {
        const u = (j + .5) * gap, ground = base(u);
        if (behind(u, y)) continue;
        if (near && !level && garage && j===cols-1 && (j!==mid || !door) && gap>2.5 && vacant(u,gap/2-.1) && M.n+56<budget) {
          const gw=Math.min(gap-.21,4.4), gh=Math.min(next-ground-.41,2.44);
          pane(u,ground-.14,gw,gh+.14,.079,iron);
          const panel=pick(["#847a70","#b4ada1","#706558","#576463"],hash2(value,461));
          pane(u,ground,gw-.16,gh-.02,.1,panel,3);
          const seam="#"+rgbOf(panel).map(v=>Math.round(v*.62).toString(16).padStart(2,"0")).join("");
          for(let k=1;k<13;k++) pane(u,ground+k*gh/13,gw-.16,.014,.107,seam);
          for(const e of [-1,1]) box(u+e*gw*.49,ground,.082,gh,.131,.115,iron);
          box(u,ground+.9,.24,.047,.045,.139,iron);
          box(u,ground+gh,gw+.14,.17,.39,.14,pale);
          continue;
        }
        if (!level && door && j === mid && doorRoom > 1.35 && H > base(doorAt) + 2.2) {
          const u=doorAt, ground=base(u);
          if (lobbyWidth) lobby(u, ground);
          else if (near && spare > 128) {
            const local = footing(M, x(u, setback), z(u, setback));
            entrance(u, Number.isFinite(local) ? local : ground, !elaborate);
          } else {                                     // plain two-leaf door in a stone frame
            const dw=Math.min(1.2,gap*.5), dh=Math.min(2.4,H-ground);
            pane(u,ground-.12,dw+.34,dh+.2,.02,pale,3); pane(u,ground-.12,dw,dh,.035,timber,2); pane(u,ground-.12,.03,dh,.045,iron);
            if(near && street) { box(u,ground-.15,dw+.4,.2,.34,.17,pale,3); pane(u+.09,ground+.95,.07,.12,.05,"#dfa64d"); }
          }
          if(doorRoom===9) continue;                   // else a window may still fit here
        }
        const q = hash2(own + j, level + 17);
        if(balcony && j>=balcony[0] && j<balcony[1]) {
          const width=gap*.73,h=Math.min(pitch-.45,2.34),lit=q<.162;
          pane(u,y+.21,width,h,.097,lit?"#efc992":"#465761",5,lit?NIGHT:0);
          if(near && M.n+24<budget) {
            for(const side of [-1,0,1]) pane(u+side*width*.5,y+.205,.072,h,.129,frame);
            pane(u,y+h+.161,width+.09,.108,.134,frame);
            if(q>.69) {
              const drop=h*clamp((q-.63)*2,.2,.85);
              pane(u,y+h+.21-drop,width-.07,drop,.143,"#a79982",3);
              pane(u,y+h+.21-drop,width-.07,.04,.165,frame);
            }
          }
          continue;
        }
        if(ochreSide && level===1 && j%2===0 && y>ground+2.3) {
          gallery(u,y+.09,false);
          continue;
        }
        if (stacks && !ursula && street && level && level<6 && gap>1.9 && pitch>2.56 && y>ground+2.3) {
          // Balconies climb the street fronts in stacks: closed timber boxes,
          // and open iron ones on carved stone brackets.
          const stack=hash2(value+j*13,611);
          if((j===mid ? stack<.8 : cols>2 && stack<.24) && hash2(value+j,level+90)<.84) {
            const open=hash2(value+j*7,level+703)<(stack<.36?.2:.62);
            if(near && M.n+190<budget) gallery(u,y+.09,open);
            else {
              const width=Math.min(3.18,gap*.91),h=Math.min(2.51,pitch-.42);
              box(u,y+.09,width+.21,.16,.97,.44,pale,3);
              if(!open) {
                box(u,y+.25,width,h-.16,.82,.4,timber,2); pane(u,y+.92,width-.2,h-.965,.826,"#496270",5);
                if(near) {
                  // The same joinery with fewer mouldings, once a wall has spent its allowance.
                  box(u,y+h+.09,width+.22,.122,.99,.45,timber);
                  for(const e of [-1,1]) {
                    pane(u+e*width/6,y+.92,.09,h-.965,.84,timber);
                    M.box(.162,.416,.26,"#d3b88f",x(u+e*width*.36,.23),y-.322,z(u+e*width*.36,.23),{ry,tx:1.6,tz:3.34,trim:3});
                    M.pane(.6,h-.965,"#526977",x(u+e*(width/2+.017),.42),y+.92,z(u+e*(width/2+.017),.42),{ry:ry+e*Math.PI/2,trim:5});
                  }
                  pane(u,y+h-.45,width-.08,.07,.85,timber);
                  for(const e of [-1,0,1]) pane(u+e*width/3,y+.34,width/3-.17,.42,.83,shadow);
                  for(const e of [-1,0,1]) pane(u+e*width/3,y+.38,width/3-.25,.34,.845,timber,2);
                }
              } else {
                // The railing with fewer bars, closed at both ends.
                pane(u,y+.24,width*.57,h-.19,.08,"#3e5562",5);
                box(u,y+1.13,width,.075,.087,.858,iron);
                const bars=near ? 8 : 3;
                for(let i=0;i<=bars;i++) pane(u+width*(i/bars-.5),y+.25,.045,.9,.86,iron);
                for(const e of [-1,1]) {
                  box(u+e*(width/2-.03),y+1.13,.06,.07,.84,.42,iron);
                  if(near) for(const d of [.2,.5]) box(u+e*(width/2-.03),y+.25,.036,.9,.036,d,iron);
                }
              }
            }
            continue;
          }
        }
        if (!ochreSide && !stacks && hasGallery && (level === 1 || (rich && level === 2 && hash2(value,32)>.38)) &&
            j===mid && y>ground+2.3 && M.n+190<budget) {
          gallery(u, y+.09, village ? q<.78 : level===1 ? q<.19 : q<.52);
          continue;
        }
        const tall=traditional && !cottage && level===1 && joinery>.62;
        // Some bays of a long front have a lounge or an office behind glass.
        const glazed = bay && !level && hash2(own,88)<.42 && next-line(0)>2.95;
        const width = glazed ? gap*.8 : Math.min(gap * .56, modern || shop ? 1.97 : .93+.313*joinery);
        if (!level && !vacant(u, width/2+.24)) continue;
        const sill = glazed ? y+.2 : (level || bay ? y : ground) + (modern && level ? .48 : shop ? pitch * .66 :
          tall ? .35 : .662+.193*joinery);
        const h = Math.min(next - .46 - sill, glazed ? 2.7 : modern ? 1.88 : church ? 3.6 : shop ? 1.1 : tall ? 2.14 : 1.54+.308*joinery);
        if (h < .45 || sill < ground + .18) continue;
        // External fabric shades on exposed upper windows. The steel stays
        // meet the ends of a sloped canvas with a short, heavier valance.
        if(rich && !terrace && !shop && level>0 && level<=3 && !ursula &&
           q>.56 && q<.73 && gap>width+.43 && budget-M.n>112) {
          const canvas=pick(["#55664f","#6a7975","#beaa86","#9b654a"],hash2(value,139));
          const top=sill+h+.146, fall=.51, len=width+.27;
          for(const e of [-1,1]) {
            const k=u+e*len/2;
            M.beam([x(k,.14),top-.93,z(k,.14)],[x(k,.83),top-fall,z(k,.83)],.018,iron);
          }
          const f=M.n;
          M.room(4,12);
          for(const e of [-1,1]) {
            const k=u+e*len/2;
            M.v(x(k,.11),top,z(k,.11),...rgbOf(canvas),24);
            M.v(x(k,.85),top-fall,z(k,.85),...rgbOf(canvas),24);
          }
          M.t(f,f+1,f+2); M.t(f+1,f+3,f+2);
          M.t(f,f+2,f+1); M.t(f+1,f+2,f+3);
          box(u,top-fall-.137,len,.149,.039,.844,canvas,3);
          box(u,top-fall-.119,len,.017,.044,.844,"#e4dbc3");
        }
        const lit = q < .145;
        if(near && street && traditional && (cottage || village && q>.59 && !level || whitewash && q<.39)) {
          // Painted louvres and rolled reed blinds on low houses.
          const color=pick(["#786753","#887c69","#665343","#b1a48e","#546b5e"],q);
          pane(u,sill-.11,width+.26,h+.21,.042,pale,3);
          pane(u,sill,width,h,.07,"#44515a",5);
          pane(u,sill,.037,h,.086,timber,2);
          const length=h*(cottage ? .97 : .31+.66*hash2(value+j,level+37));
          pane(u,sill+h-length,width-.06,length,.092,color,2.75);
          for(const e of [-1,1]) pane(u+width*e*.31,sill+h-length,.02,length,.116,"#ac9f89");
          box(u,sill+h,width+.22,.103,.24,.12,timber,2);
          box(u,sill-.112,width+.34,.115,.28,.12,pale,3);
          continue;
        }
        const reserved = (hasGallery && (!level || (level === 1 && j < mid)) ? elaborate ? 140 : 96 : 0)
          + (!level && door && j < mid ? elaborate ? 117 : 54 : 0);
        const free = budget - M.n - (cols-j)*4 - reserved;
        const detail = near && free >= 4;
        if (near && rich && !level && !shop && !terrace && gap>width+.63 && q>.81 && free>106) {
          // Planted sill on a pair of narrow iron brackets.
          box(u,sill-.21,width*.86,.233,.317,.35,"#955635",3);
          box(u,sill-.022,width*.91,.061,.369,.352,"#b16b45");
          for(const s of [-1,1]) box(u+width*.28*s,sill-.25,.038,.058,.428,.289,iron);
          for(let i=-2;i<=2;i++) {
            const k=u+width*.153*i;
            M.tuft(x(k,.384),sill,z(k,.384),.31,"#375831","#628440");
            M.blossom(x(k,.438),sill+.19+.048*(i%2),z(k,.438),.21,i%2?"#a83253":"#d96568");
          }
        }
        if (!near && street && free>=12) {
          pane(u,sill-.086,width+.185,h+.198,.019,modern?iron:pale,3);
          pane(u,sill,width*.064,h,.054,modern?iron:timber);
          if(level) box(u,sill-.103,width+.315,.116,.294,.086,pale,3);
        }
        if (rich && free>86 && !shop) {
          // Deep surrounds, projecting lintel, shadow line and stone sill.
          const stone=modern?slab:surround;
          const jamb=modern ? .131 : .155+.068*joinery;
          for(const e of [-1,1]) box(u+e*(width+jamb)*.5,sill-.05,jamb+.008,h+.149,.233,.106,stone,3);
          box(u,sill+h+.018,width+2*jamb+.062,.146,.293,.114,stone,3);
          box(u,sill-.127,width+2*jamb+.104,.14,.412,.142,stone,3);
          pane(u,sill+h-.05,width+.035,.087,.109,shadow);
          if(traditional && joinery>.41 && level<=2 && gap>width+.64 && free>152) {
            box(u,sill+h+.153,width+.508,.076,.333,.107,pale,3);
            for(const e of [-1,1]) {
              const k=u+e*(width+jamb)*.5;
              box(k,sill+h-.061,.205,.108,.208,.093,pale,3);
              box(k,sill-.24,.117,.133,.233,.097,ochre,3);
            }
            if(joinery>.69)
              M.box(.144,.212,.139,pale,x(u,.196),sill+h-.028,z(u,.196),{ry,tx:1.37,trim:3});
          }
          // A dark inner return and taper below the projecting sill keep the
          // opening legible on shaded walls without dynamic shadow maps.
          for(const e of [-1,1]) pane(u+e*(width*.5-.023),sill,.046,h,.093,shadow);
          if(level || sill-ground>.48) {
            const f=M.n;
            M.room(4,6);
            for(const s of [-1,1]) {
              const edge=u+s*(width*.5+.145);
              M.v(x(edge,.036),sill-.323,z(edge,.036),...rgbOf(stone),24);
              M.v(x(edge,.036),sill-.122,z(edge,.036),86,71,55,24);
            }
            M.t(f,f+2,f+3); M.t(f,f+3,f+1);
          }
          if(traditional && ((!level && q<.43) || tall)) {
            const height=level ? .878 : h;
            for(let i=-3;i<=3;i++) pane(u+i*width*.155,sill,.024,height,.212,iron);
            for(const f of [.22,.81]) pane(u,sill+height*f,width,.034,.218,iron);
            box(u,sill+height-.049,width+.017,.043,.058,.216,iron);
            for(const e of [-1,1]) box(u+e*(width*.5-.018),sill,.041,height,.183,.134,iron);
          }
        } else if (detail) pane(u, sill - .09, width + .19, h + .19, .044, modern ? iron : pale, 3);
        pane(u, sill, width, h, near ? .068 : .034, lit ? "#ffd596" : pick(glass, q), 5, lit ? NIGHT : 0);
        if(rich && modern && !shop && free>48) {
          pane(u,sill,width*.047,h,.084,frame);
          if(q>.47) {
            const drop=h*(.17+.9*(q-.47));
            pane(u,sill+h-drop,width-.033,drop,.104,"#b9ad95",3);
            for(let i=1;i<=5;i++) pane(u,sill+h-drop*i/5,width-.03,.016,.122,"#726b5d");
          }
        }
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
        if(!modern || !rich || free<=48) pane(u, sill, .045, h, .079, modern ? iron : timber);
        if (!modern) {
          pane(u, sill + h * .7, width, .053, .084, timber);
          if (free >= 20 && (!level || q > .54) && gap > width + 1.02) for (const e of [-1, 1]) {
            const k = u + e * (width * .5 + .356);
            const angled=rich && joinery>.34 && q<.74;
            const swing=angled ? .48+.47*hash2(value+j,e) : 0;
            const theta=ry-e*swing,d=.263+.204*Math.sin(swing);
            if(rich) M.box(.412,h,.058,timber,x(k,d),sill,z(k,d),{ry:theta,trim:2.75});
            else pane(k,sill,.412,h,.083,timber,2.75);
            if ((!level || rich) && free > 70) {
              const strip=(t,width,height,offset,tone)=>{
                const u=k-e*offset*Math.sin(swing),depth=d+offset*Math.cos(swing);
                M.pane(width,height,tone,x(u,depth),sill+h*t,z(u,depth),{ry:theta});
              };
              if(rich) for(const t of [0,.47,.95]) strip(t,.412,.075,.04,timber);
              else for(const t of [0,.95]) pane(k,sill+h*t,.412,.07,.1,timber);
            }
          }
          if (!rich && free >= 28) box(u, sill - .097, width + .31, .098, .265, .09, pale);
          if (!rich && !level && free > 88) box(u, sill + h + .082, width + .41, .112, .306, .111, pale, 3);
        }
      }
    }
  }

  // The shop is drawn in a frame of its own that stands on its floor.
  function shopfront(M, span, near) {
    const before=[M.x+M.ox,M.y,M.z+M.oz,M.ry];
    M.at(span.u,before[1]+span.y,span.v,Math.atan2(span.nx,span.nz));
    maltaShops.front(M,{...span,x:span.u,z:span.v},near);
    M.at(...before);
  }

  // What a building is and how it is finished, from its place, height and
  // number. The far city asks too, so a house keeps its colours at any distance.
  function character(x0, z0, height, type, seed, longest) {
    const works = /^(industrial|warehouse|hangar|garage|garages|shed|service|greenhouse|roof)$/.test(type);
    const church = /^(church|cathedral|chapel|basilica)$/.test(type);
    // Favour limestone and timber within the old towns of Valletta, Mdina and Victoria.
    const valletta = inValletta(x0, z0);
    const oldTown = valletta
      || (x0 - 32830) ** 2 + (z0 - 23732) ** 2 < 414 ** 2
      || (x0 - 18064) ** 2 + (z0 - 6172) ** 2 < 504 ** 2;
    const swieqi = x0>38640 && x0<40400 && z0>19130 && z0<20420;
    const district=maltaSettlement(x0,z0);
    const town=district==="town" && !oldTown;
    // Tall residential blocks around the northern bays have stacked open
    // terraces even when the footprint only carries a generic building tag.
    const flats=town && height>9.2 && longest>5.8 && (type==="yes" || type==="apartments");
    const business=/^(hotel|office|commercial)$/.test(type);
    const modern = !church && !works && (!oldTown || height > 28) &&
      (swieqi && (height>8 || hash2(seed,9)<.68) || flats && (z0<17700 || height>12.5) || height > 19 || business ||
        hash2(seed, 14) < (type === "apartments" ? .72 : town && height>=8.4 ? .54 : .16));
    const kind = church ? "church" : works ? "works" : !modern ? "traditional" :
      swieqi || flats || type==="apartments" && hash2(seed,37)<.65 ? "terrace" : "modern";
    const floors = clamp(Math.round(height / (church ? 7 : works ? 5.6 : 3.23)), 1, 18);
    const rows = town && !works && !church && !(swieqi && floors>5) && floors<=8 && !business;
    const plotOf = key => swieqi && hash2(key,613)<.74 ? "suburb" :
      hash2(key,611)<(floors<=4 ? .72 : floors<=6 ? .46 : .2) ? "traditional" : kind==="traditional" ? "terrace" : kind;
    const finishFor = (key,style) => style==="suburb" ? suburbFinish(key) : wallFinish(key,style==="traditional",oldTown,district,valletta);
    const boathouse = Math.hypot(x0-27344,z0-15426)<95;
    const coast = district==="coastal";
    const [wall,finish] = coast && !church && !works ? [pick(["#e8e3d6","#9cc1bd","#ccaf8a","#f0ede4","#d1cec3"],hash2(seed,91)),24] :
      boathouse ? [pick(["#bc573f","#579089","#b48a4c","#687f90","#a16b4b"],hash2(seed,16)),8] :
      type==="greenhouse" ? ["#abc3be",24] :
      church ? [pick(valletta?honey:limestone,hash2(seed,7)),8] : finishFor(seed,kind);
    const timber = valletta ? pick(joiner,hash2(seed,19)) :
      oldTown && hash2(seed, 90)<.45 ? pick(["#cea873","#f1dfc4","#94755a","#447655"],hash2(seed, 31)) : pick(paint, hash2(seed,19));
    const joinery = key => pick(valletta ? joiner : town && hash2(key,50)<.72 ? bright : paint, hash2(key, 49));
    return {works,church,valletta,oldTown,swieqi,town,flats,modern,kind,floors,rows,plotOf,finishFor,wall,finish,timber,joinery,coast,boathouse,
      cap:malta.roofColour(seed) || (works ? "#989b9a" : roofPaint(modern,seed))};
  }

  // Roofs are painted white against the sun, sealed with grey or silver membrane, left as bare cement or stone
  // slabs, and now and then painted red.
  const oldRoofs = ["#b9a78e","#b3a48b","#a79d8c","#c4bbaa","#ada291","#989690","#bcae96","#a47c66"];
  const newRoofs = ["#c6c1b3","#cbc7bc","#adaca6","#b8b3a6","#9c9b96","#bebbb0"];
  const roofPaint = (modern,seed) => pick(modern ? newRoofs : oldRoofs,hash2(seed,71));

  // How a footprint is divided. One mapped block in a town is usually a row of
  // separate houses. Its street fronts are split into plots, each with its own
  // age and colours. A long hotel or office stays one building, but its front
  // is split into bays that follow the slope of the street.
  function divide(x0, z0, points, height, type, seed, fronts) {
    const n = points.length;
    let area = 0, cx = 0, cz = 0, longest = 0, axis = 0, perimeter = 0;
    for (let i = 0; i < n; i++) {
      const [x, z] = points[i], [u, v] = points[(i + 1) % n];
      const q = x * v - u * z, length = Math.hypot(u - x, v - z);
      area += q; cx += (x + u) * q; cz += (z + v) * q;
      if (length >= 1.65) perimeter += length;
      if (length > longest) { axis = Math.atan2(z - v, u - x); longest = length; }
    }
    const look = character(x0, z0, height, type, seed, longest), {kind,rows,swieqi,church,works} = look;
    const facing = fronts && fronts.map(bits => Boolean(bits & (area < 0 ? 1 : 2)));
    const mixed = Boolean(fronts) && rows &&
      points.some(([x, z], i) => { const [u, v] = points[(i + 1) % n]; return fronts[i] & 3 && Math.hypot(u - x, v - z) >= (swieqi ? 4.5 : 11); });
    // From afar its streets aren't known: every long wall shows plots, exactly as in the far city (malta/far-city.js).
    const afar = !fronts && rows;
    const walls = points.map((p, i) => {
      const q = points[(i + 1) % n], a = area < 0 ? p : q, b = area < 0 ? q : p;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]), street = Boolean(facing?.[i]), party = fronts?.[i] === 4;
      if (afar) return {a,b,length,street,party,row: length >= 11,count: length < 11 ? 1 : lots(length, true, true)};
      const row = (kind === "traditional" || kind === "terrace" || mixed && street) && length >= 10;
      if (row || !street || church || works || length < 14)
        return {a,b,length,street,party,row,count: row ? lots(length, street, mixed) : 1};
      const rise = Math.abs(a[2] - b[2]);
      const count = clamp(Math.max(Math.round(length / 12.5), Math.ceil(rise / .95)), 1, Math.floor(length / 5));
      return {a,b,length,street,party,row,count,bays: count > 1};
    });
    return {look,facing,mixed,afar,walls,area,cx,cz,axis,longest,perimeter};
  }
  const along = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  // One bay of a long front. The lobby is near the middle, and a garage or
  // service door is at the end where the street lies lowest.
  function bayOf(wall, part, seed) {
    const {a,b,count} = wall, low = a[2] < b[2] ? 0 : count - 1, middle = Math.floor((count - 1) / 2);
    const lobby = low === middle ? count - 1 - middle : middle;
    return {index:part,key:seed + part * 719,datum:Math.max(a[2], b[2]),lobby:part === lobby,service:part === low};
  }
  // Gives each shop a place on its wall: within one plot or bay, clear of pipes
  // and quoins, and with room beside it for the door of the house. Positions
  // are along the wall, "y" is the floor and "h" the height up to the balcony.
  function seat(x0, y0, z0, points, height, type, seed, fronts, shops) {
    const {look,walls,area} = divide(x0, z0, points, height, type, seed, fronts), spans = [];
    function place(shop, edge, want, only) {
      const wall = walls[edge], {a,b,length,count,bays} = wall, size = length / count, first = clamp(Math.floor(want / size), 0, count - 1);
      for (const step of only ? [0] : [0, 1, -1, 2, -2]) {
        const part = first + step;
        if (part < 0 || part >= count || bays && bayOf(wall, part, seed).lobby) continue;
        const [start, end] = [part, part + 1].map(k => {
          const p = along(a, b, k / count);
          if (k % count) p[2] = groundH(x0 + p[0], z0 + p[1]) - y0;
          return p;
        });
        const spare = !bays && size > 5.2 ? 1.45 : 0, left = hash2(seed + part, 733) < .5;
        const lo = .36 + (left ? spare : 0), hi = size - .42 - (left ? 0 : spare);
        const others = spans.filter(s => s.edge === edge && s.part === part);
        for (const width of [6.42, 5, 3.9, 2.7]) {
          if (width > hi - lo) continue;
          const spots = [want - part * size, ...others.flatMap(s => [s.from - .2 - width / 2, s.to + .2 + width / 2])]
            .map(u => clamp(u, lo + width / 2, hi - width / 2))
            .filter(u => others.every(s => u + width / 2 < s.from - .1 || u - width / 2 > s.to + .1));
          if (!spots.length) continue;
          const u = spots[0], p = along(start, end, u / size), y = groundH(x0 + p[0], z0 + p[1]) - y0 + .1, {line,floors} = storeys(start, end, height, look.floors, bays ? Math.max(a[2], b[2]) : undefined);
          const h = Math.min(look.valletta ? 3.55 : 3.24, floors > 1 ? line(1) - y - .05 : height - y - .45);
          if (h < 2.35) break;
          const nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length;
          spans.push({shop,edge,part,from:u - width / 2,to:u + width / 2,half:width / 2,width,base:y0,y,h,u:x0 + p[0],v:z0 + p[1],nx,nz,space:shop.space});
          return;
        }
      }
    }
    // Doors and bars that are built by hand in front of this wall come first.
    walls.forEach(({a,b,length,street,count}, edge) => {
      if (!street) return;
      const tx = (b[0] - a[0]) / length, tz = (b[1] - a[1]) / length, size = length / count;
      for (const {x,z,half,door,top} of maltaShops.reserved) {
        const dx = x - x0 - a[0], dz = z - z0 - a[1], u = dx * tx + dz * tz, off = dz * tx - dx * tz;
        if (Math.abs(off) > 1.6 || u + half < 0 || u - half > length) continue;
        for (let part = Math.max(0, Math.floor((u - half) / size)); part < count && part * size < u + half; part++)
          spans.push({edge,part,built:true,door,top,from:u - half - part * size,to:u + half - part * size,y:0,h:3.3});
      }
    });
    for (const shop of shops) if (walls[shop.edge]?.street) place(shop, shop.edge, area < 0 ? shop.at : walls[shop.edge].length - shop.at);
    walls.forEach((wall, edge) => {
      if (!wall.street || wall.length < 3.5) return;
      for (let part = 0; part < wall.count; part++) {
        const t = (part + .5) / wall.count, p = along(wall.a, wall.b, t);
        if (maltaShops.parade(x0 + p[0], z0 + p[1]) && !spans.some(s => s.edge === edge && s.part === part && s.shop))
          place({kind:"shop",name:"",space:3}, edge, wall.length * t, true);
      }
    });
    return spans;
  }

  function malteseBuilding(M, points, height, type, near, seed, fronts, spans=[]) {
    const n = points.length;
    if (n < 3 || !(height > 0)) return;
    const x0 = M.ox + M.x, z0 = M.oz + M.z;
    const {look,facing,mixed,afar,walls,area,cx,cz,axis,longest,perimeter} = divide(x0, z0, points, height, type, seed, fronts);
    if (Math.abs(area) < .02) return;
    const {works,church,valletta,oldTown,town,flats,modern,kind,floors,plotOf,finishFor,wall,finish,timber,joinery,cap,coast,boathouse} = look;
    const plot = key => mixed || afar ? plotOf(key) : kind;
    const finishOf = key => finishFor(key,plot(key));
    const [r, g, b] = rgbOf(wall), top = rgbOf(cap);
    // Use shared wall vertices and a separate cap for a crisp roof edge.
    // Earcut gives positive signed XZ area, so reverse its faces to point up.
    const faces = THREE.ShapeUtils.triangulateShape(points.map(([x, z]) => new THREE.Vector2(x, z)), []);
    // Set back one exposed elevation inside a broad residential footprint.
    // Retain the surveyed roof and collision outline. Side returns and a
    // soffit join the recessed wall to neighbouring streets at the corners.
    let insetFace=-1, setback=0;
    const villa=town && height<9.3 && !modern && hash2(seed,247)<.43;
    if(facing && !mixed && !works && !church && !oldTown && (modern || villa) &&
       longest>6 && Math.abs(area)>longest*10) {
      let longestFront=5.19;
      for(let i=0;i<n;i++) {
        if(!facing[i] || spans.some(s=>s.edge===i)) continue;
        const a=points[i], b=points[(i+1)%n], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(len<=longestFront || Math.abs(a[2]-b[2])>len*.125) continue;
        // Avoid recesses on concave edges or slivers too shallow for them.
        const d=villa || (flats && hash2(seed,66)<.76)?1.35:.94, side=area<0?1:-1;
        const u=(b[1]-a[1])*side*d/len, v=(a[0]-b[0])*side*d/len;
        const inside=t=>{
          const x=a[0]+t*(b[0]-a[0])+u,z=a[1]+t*(b[1]-a[1])+v;
          let hit=false;
          for(let j=0,k=n-1;j<n;k=j++) {
            const p=points[j],q=points[k];
            if((p[1]>z)!==(q[1]>z) && x<p[0]+(z-p[1])*(q[0]-p[0])/(q[1]-p[1])) hit=!hit;
          }
          return hit;
        };
        if(inside(.08)&&inside(.5)&&inside(.92)) {
          longestFront=len; insetFace=i; setback=d;
        }
      }
    }
    const first = M.n;
    M.room(3 * n, n * 6 + faces.length * 3);
    for (const [x, z, y] of points) {
      M.v(x, type === "roof" ? height - .24 : Math.min(y, height) - .65, z, r * .909, g * .901, b * .893, finish);
      M.v(x, height, z, r, g, b, finish);
    }
    const lie = ((axis + M.ry) / Math.PI % 1 + 1) % 1;              // which way the rolls of roofing run
    for (const [x, z] of points) M.v(x, height, z, ...top, 12, 1 + lie * 254);
    const roof = first + 2 * n;
    for (const [i, j, k] of faces) M.t(roof + i, roof + k, roof + j);
    let budget = M.n + (near ? clamp(perimeter*23,1080,7800) : clamp(perimeter*(afar?6:3),116,afar?1600:800));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, l = area < 0 ? i : j, h = area < 0 ? j : i;
      const a = first + l * 2, b = first + h * 2;
      if(i===insetFace) {
        const p=points[l], q=points[h], dx=q[0]-p[0], dz=q[1]-p[1];
        const t=setback/Math.hypot(dx,dz), k=M.n, blue=rgbOf(wall)[2];
        M.room(4,24);
        for(const [x,z,y] of [p,q]) {
          M.v(x+dz*t,y-.65,z-dx*t,r*.824,g*.815,blue*.797,finish);
          M.v(x+dz*t,height,z-dx*t,r*.931,g*.931,blue*.925,finish);
        }
        for(const [u,v] of [[a,k],[k,k+2],[k+2,b]]) {
          M.t(u,v,v+1);M.t(u,v+1,u+1);
        }
        M.t(a+1,k+3,b+1);M.t(a+1,k+1,k+3);
        continue;
      }
      if (afar || (kind === "traditional" || mixed && facing[i]) && (longest >= 28 || facing?.[i])) {
        const p = points[l], q = points[h];
        const count = afar ? walls[i].count : lots(Math.hypot(q[0] - p[0], q[1] - p[1]),facing?.[i],mixed);
        if (count > 1) {
          // Give each terrace its own stone and weathering. Split the shell
          // itself so colour boundaries cannot flicker against another face.
          M.room(count * 4, count * 6);
          for (let part = 1; part <= count; part++) {
            const key = seed + i * 97 + part * 719;
            const [colour,material]=finishOf(key);
            const [r,g,b]=rgbOf(colour);
            const fade = .85 + hash2(key, 52) * .113, f = M.n;
            for (const t of [(part - 1) / count, part / count]) {
              const x = p[0] + t * (q[0] - p[0]), z = p[1] + t * (q[1] - p[1]);
              M.v(x, p[2] + t * (q[2] - p[2]) - .65, z, r * fade, g * fade, b * fade, material);
              M.v(x, height, z, r, g, b, material);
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
    // A party wall has windows only where it rises a storey above the neighbour.
    const bare = i => walls[i].party ? fronts.over[i] - M.y : -9;
    const blind = i => walls[i].party && height - bare(i) < 2.5;
    let remaining = walls.reduce((sum, w, i) => blind(i) ? sum - w.length : sum, perimeter);
    // Spend detail on exposed walls first, irrespective of the first vertex
    // in a mapped ring. A shared party wall mustn't exhaust the window budget.
    const order=points.map((_,i)=>i);
    if(facing) order.sort((a,b)=>Number(facing[b])-Number(facing[a]));
    for (const i of order) {
      const {a,b,length,street,party,row,count,bays} = walls[i], open=fronts?.free?.[i];
      if (length < 1.65) continue;
      // What the draw budget has to leave for the windows of this wall.
      const glazing=Math.ceil(length/3)*floors*4+8;
      if (open) {
        // Beyond the neighbour a party wall is a wall like any other.
        const [from,to]=area<0 ? [open.from,open.to] : [1-open.to,1-open.from];
        for(const [s,e,top] of [[0,from,bare(i)],[from,to,-9],[to,1,bare(i)]]) {
          if((e-s)*length<1.65 || top>-9 && blind(i)) continue;
          const [p,q]=[s,e].map(t=>along(a,b,t));
          for(const end of [p,q]) end[2]=footing(M,end[0],end[1]);
          const facesStreet=open.street && top<0;
          frontage(M,p,q,height,{floors,kind,timber,value:seed+i*97+Math.round(s*50),primary:false,near,
            budget:M.n+glazing*(near?facesStreet?14:5:1),street:facesStreet,bare:top});
        }
        if(!blind(i)) remaining-=length;
        continue;
      }
      if (blind(i)) continue;
      if(M.n>=budget && !street) {
        // Retain simple glazing on long side walls visible across junctions.
        if(length>=5.6 && length<=70) {
          frontage(M,a,b,height,{floors,kind,timber,value:seed+i,primary:false,near:false,budget:M.n+glazing,street:false,bare:bare(i)});
        }
        remaining-=length;
        continue;
      }
      const primary = street || !party && (i === left || i === right || (kind === "terrace" && length >= 6));
      const weight = length;
      const share = Math.min(budget, M.n + Math.ceil((budget - M.n) * weight / Math.max(weight,remaining)));
      const limit = street ? share : Math.max(share, M.n + glazing);
      // One mapped building can contain a whole terrace. Keep the shell and
      // vertex cap, but assign separate doorways and paint to houses in the row.
      const begin = M.n;
      let start = a, allowance = 0;
      for (let part = 1; part <= count; part++) {
        const t = part / count, key = seed + i * 97 + part * 719;
        const end = part === count ? b : along(a, b, t);
        if (part < count) end[2] = footing(M, end[0], end[1]);
        if (!street && M.n >= limit) {
          // The first houses of the row have used up the detail. The others still have windows.
          frontage(M,start,end,height,{floors,kind,timber,value:key,primary:false,near:false,
            budget:M.n+Math.ceil(length/count/3)*floors*4+8,street:false,bare:bare(i)});
          start = end;
          continue;
        }
        const paintwork = count === 1 || bays ? timber : joinery(key);
        if (!street && part > 1 && limit - M.n < glazing / count) {
          // The first houses of the row have used up the allowance: plain windows for the others.
          frontage(M,start,end,height,{floors,kind,timber:paintwork,value:key,primary:false,near:false,
            budget:M.n+glazing/count+floors*8,street:false,bare:bare(i)});
          start=end;
          continue;
        }
        const onUrsula=street && maltaStreets.ursulaLane(x0+(start[0]+end[0])/2,z0+(start[1]+end[1])/2);
        const extra=street ? (near ? (onUrsula?2150:LOW?570:valletta?1500:1120) : valletta?104:56) : 0;
        // What is built by hand can only be seen from nearby.
        const shops=spans.filter(s=>s.edge===i && s.part===part-1 && (near || !s.built)), bay=bays ? bayOf(walls[i],part-1,seed+i*97) : undefined;
        // All bays of one building share the allowance of one house.
        allowance+=bays ? extra/count+(bay.lobby && near ? 420 : 0) : extra;
        const detailLimit=begin+(limit-begin)*t+allowance;
        const style=street ? plot(key) : kind;
        if(style==="suburb" && !shops.length && house(M,start,end,height,near,key,x0,z0)) { start=end; continue; }
        frontage(M,start,end,height,{floors,kind:style==="suburb"?"terrace":style,timber:paintwork,value:bays?seed+i*97:key,
          primary:primary||row&&!party,near,budget:detailLimit,street,setback:i===insetFace?setback:0,shops,bay,bare:bare(i)});
        const drawn=M.n;
        for(const span of shops) if(span.shop) shopfront(M,span,near);
        allowance+=M.n-drawn;
        if(mixed && street) {                          // uneven skyline: parapets, and rooms set back on some roofs
          const lx=end[0]-start[0], lz=end[1]-start[1], len=Math.hypot(lx,lz), ry=Math.atan2(-lz,lx), roll=hash2(key,640);
          const [tone,surface]=finishOf(key);
          const at=(d,size,h,deep,y=height)=>M.box(size,h,deep,tone,(start[0]+end[0])/2+lz/len*d,y,(start[1]+end[1])/2-lx/len*d,{ry,trim:surface/8});
          if(len>3) {
            const rise=.35+1.1*hash2(key,641)**2; at(.13,len-.03,rise,.24,height-.02);
            // On an L-shaped plan the room would hang over the yard.
            const over=[-.41,0,.41].every(e=>[2.9,5.2,7.5].every(d=>{
              const u=(start[0]+end[0])/2+lx*e+lz/len*d, v=(start[1]+end[1])/2+lz*e-lx/len*d;
              let within=false;
              for(let k=0,q=points.length-1;k<points.length;q=k++) {
                const [a,b]=points[k], [c,e2]=points[q];
                if(b>v!==e2>v && u<(c-a)*(v-b)/(e2-b)+a) within=!within;
              }
              return within;
            }));
            if(roll<.3 && over) { at(5.2,len*.82,2.75,4.4); if(near) M.pane(1.6,1.7,"#4a5b66",(start[0]+end[0])/2+lz/len*2.97,height+.3,(start[1]+end[1])/2-lx/len*2.97,{ry,trim:5}); }
          }
        }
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
    } else if(boathouse && longest<30) {
      const [x,z,r]=roofSite(points,faces,...center);
      if(r>1) M.box(r*1.95,r*.72,r*1.91,"#914832",x,height,z,{ry:axis,tz:.04});
    } else if(!coast && (near || longest>9)) {
      points.solids=[];
      rooftop(M,points,faces,center,height,axis,seed,wall,near,works);
      if(Math.abs(area)>560 && !works) roofPlots(M,points,height,axis,seed,wall,near);   // area is twice the plan
    }
  }
  return Object.assign(malteseBuilding,{character,lots,seat,roofPaint});
})();

// Is this piece of furniture a lantern? Its light has to be known before the piece is built.
const isLantern = (seed, choice = hash2(seed, 66)) => choice < .17 || choice > .83;
function lanternLight(x, y, z, ry) {
  const [a, b] = turn(0, .29, ry);
  islandDaylight.streetLamp(x + a, y + 3.28, z + b);
}
function castLantern(M) {
  const iron = "#293438", gilt = "#b09358";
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
}
// Lanterns that stand by a landmark, where no mapped street brings any. list: [x, z] each. top: the height of the floor
// that they stand on, if it is not the ground.
function lanterns(list, ry, top) {
  for (const [x, z] of list) {
    const [a, b] = turn(0, .29, ry), y = top ?? groundH(x + a, z + b);
    W3D.put(x, z, castLantern, null, { ry, y });
    W3D.streetLamp(x + a, y + 3.28, z + b);
    W3D.round(x + a, z + b, .146, 3.6, y);
  }
}
// Local X follows the kerb, +Z points into the pavement. All furniture
// shares the near chunk's draw call. malteseStreetSolids() makes it solid.
const streetPiece = choice => choice < .17 || choice > .83 ? "lamp" : choice < .53 ? "bollards" : choice < .66 ? "bench" : "pot";
// A bench is level: it stands on the higher of its two feet.
const benchFoot = ground => Math.max(ground(-.65, .39), ground(.65, .39));
function malteseStreet(M, seed, choice=hash2(seed,66)) {
  const iron = "#293438", gilt = "#b09358";
  const X = M.x + M.ox, Z = M.z + M.oz;
  const ground = (x, z) => groundH(X + M.c * x + M.s * z, Z - M.s * x + M.c * z) - M.y;
  const piece = streetPiece(choice), level = M.y;
  if (piece === "lamp") {
    M.y += ground(0, .29);
    castLantern(M);
  } else if (piece === "bollards") {
    for (const x of [-.75, .75]) {
      const y = ground(x, .17);
      M.cyl(.099, .076, .8, 7, iron, x, y - .04, .17);
      M.cyl(.089, .089, .048, 7, "#e9cf87", x, y + .59, .17);
      M.cyl(.091, .033, .067, 7, iron, x, y + .76, .17);
    }
  } else if (piece === "bench") {
    const oak = "#a8743f", foot = benchFoot(ground), feet = [-.65, .65].map(x => ground(x, .39) - foot);
    M.y += foot;
    for (const x of [-.65, .65]) {
      const down = feet[x > 0 ? 1 : 0];
      M.box(.105, .5 - down, .51, iron, x, down - .09, .39);
      M.beam([x, .32, .57], [x, .936, .75], .044, iron);
    }
    for (let i = 0; i < 3; i++) {
      M.box(1.79, .064, .154, oak, 0, .405, .19 + i * .175, { trim: 2 });
      M.box(1.79, .105, .053, oak, 0, .572 + i * .13, .57 + i * .038, { trim: 2 });
    }
  } else {
    M.y += ground(0, .421);
    const clay = hash2(seed, 33) < .6 ? "#ac6146" : "#d7ba8b";
    M.cyl(.239, .34, .582, 9, clay, 0, -.067, .421);
    M.cyl(.371, .371, .087, 9, clay, 0, .485, .421);
    M.cyl(.32, .32, .013, 9, "#493b2d", 0, .566, .421);
    for (let j = 0; j < 7; j++) {
      const t = j * 2.4, h = .43 + .35 * hash2(seed, 77 + j);
      M.tuft(.138 * Math.cos(t), .567, .421 + .138 * Math.sin(t), h, "#305138", j % 2 ? "#8b9f61" : "#5f8d69");
    }
  }
  M.y = level;
}
// What of the same piece stops Emma, or null where the ground is too uneven to stand it on.
function malteseStreetSolids(X, Z, ry, seed, choice=hash2(seed,66)) {
  const c = Math.cos(ry), s = Math.sin(ry), piece = streetPiece(choice);
  const at = (x, z) => [X + c * x + s * z, Z - s * x + c * z], ground = (x, z) => groundH(...at(x, z));
  const post = (x, z, r, h) => { const [u, v] = at(x, z); return streetPost(u, ground(x, z), v, r, h); };
  const wide = piece === "bench" || piece === "bollards" ? .9 : .3, mid = piece === "bench" ? .39 : piece === "pot" ? .421 : .29;
  const under = [ground(-wide, mid), ground(wide, mid), ground(0, mid - .3), ground(0, mid + .3)];
  if (Math.max(...under) - Math.min(...under) > .25) return null;
  if (piece === "lamp") return [post(0, .29, .146, 3.6)];
  if (piece === "bollards") return [-.75, .75].map(x => post(x, .17, .1, .79));
  if (piece === "pot") return [post(0, .421, .371, .57)];
  // The seat can be jumped on, the back rest is a thin wall behind it.
  const y = benchFoot(ground);
  return [[.365, .27, .47], [.62, .06, .95]].map(([z, d, top]) => {
    const [u, v] = at(0, z);
    return { x: u, z: v, w: .9, d, c, s, y0: y - .2, y1: y + top, cam: false, bench: top < .5 };
  });
}
