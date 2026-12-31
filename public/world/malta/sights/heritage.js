// Keys are minimum X and Z of each atlas footprint in decimetres. Local geometry uses metres.
// The original footprint still drives streaming, shadows and collisions.
"use strict";
const maltaHeritage=(()=>{
  const sites=new Map();
  function register(x0,z0,x,z,ry,h,draw,...args) {
    sites.set(key(x0,z0),{x,z,ry,h,draw,args});
  }
  function key(x,z) { return Math.round(x*10)*1000000+Math.round(z*10); }
  function prepare(f) {
    f.monument=sites.get(key(f.x0,f.z0));
    if(f.monument?.draw===vallettaSights.fountain) f.type=10; // Open plaza outside the basin.
  }
  function draw(f,m,near,top) {
    const {x,z,ry,h,draw,args}=f.monument;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(x,top-h,z,ry);
    draw(m,near,h,...args);
    m.at(...prev);
  }
  const stone="#d2af7f",both=[-1,1];
  // Pale tensile roof on slender steel. The fabric lets daylight through,
  // so its underside stays bright. centralSights.temple stands below it.
  function shelter(m,near,h,w,d) {
    const steel="#cbbd9e",cloth=rgbOf("#fbf8ec");
    const point=(i,j)=>[(i/18-.5)*w,h-6.1*((i-9)/9)**2-.36*Math.sin(j*Math.PI/2)**2,(j/12-.5)*d];
    for(let j=0;j<=12;j++) {
      for(let i=0;i<18;i++) {
        const a=point(i,j), b=point(i+1,j);
        if(j%2===0) m.beam(a,b,.11,steel);
        if(j===12) continue;
        const k=m.n;
        m.room(8,12);
        for(const under of [0,1]) for(const p of [a,b,point(i+1,j+1),point(i,j+1)])
          m.v(...p,...cloth,under?120:0,under?88:0);
        for(const [a,b,c] of [[0,1,2],[0,2,3]]) { m.t(k+c,k+b,k+a);m.t(k+4+a,k+4+b,k+4+c); }
      }
      if(j%2===0) for(const i of [0,18]) {
        const p=point(i,j);
        m.beam([p[0]*1.05,-9,p[2]],p,.12,steel);
      }
    }
  }
  // Drawn by malta/sights/northern.js. The entries here hold their position and roof.
  const drawnNorth=()=>{};
  register(27385.2,13900.3,27395,13911,.166,11,drawnNorth);
  register(26197.6,10319.1,26215,10337,-.464,12,drawnNorth);
  register(13782.5,5600.2,13789,5607,-.238,8.5,drawnNorth);
  register(20526.6,5562.6,20535,5571,.245,6.8,drawnNorth);
  register(36320,30204.1,36343,30229,-.33,10,shelter,42,44);
  register(35795.3,30307.2,35825,30338,-.61,13,shelter,53,66);
  register(42610.8,25593.7,42652,25621,.49,11,shelter,78,45);
  register(42300,22668.6,42316.3,22686.4,0,7,vallettaSights.fountain);
  register(43147.7,22473.3,43153.15,22478.7,-1.272,11.68,vallettaSights.memorial);
  register(34617.3,15669.4,34644,15694,.25,9.3,drawnNorth);
  function props() {
    tritonSquare.props();
    stJohns.props();
    // The plinth of the Ball monument, up to the iron railing around it.
    W3D.mass(43153.15,22478.7,10.86,10.86,-1.272,11,13.5);
    const y=groundH(42316.3,22686.4);
    W3D.round(42316.3,22686.4,16.52,.806,y);
    for(let i=0;i<96;i++) {
      const a=TAU*i/96;
      for(const [r,d,h] of [[17.43,2.24,.266],[18.716,.35,.142]]) {
        const [dx,dz]=turn(0,r,a);
        W3D.plat(42316.3+dx,22686.4+dz,1.25,d,a,y+h);
      }
    }
    for(const p of maltaGuide) {
      if(["anton","gardjola"].includes(p.id)) {
        const ry=Math.atan2(p.tx-p.x,p.tz-p.z);
        // At San Anton the beds of malta/sights/central.js line the rest of the walk.
        const pairs=p.id==="anton"?2:5;
        for(const s of both) for(let j=0;j<pairs;j++) {
          const [a,b]=turn(s*5,3.2*j,ry), x=p.x+a,z=p.z+b;
          if(malta.distance(x,z)<3) continue;
          W3D.put(x,z,m=>{
            m.box(1.73,.52,3.05,stone,0,-.14,0,{trim:1});
            m.blob(.86,.43,1.42,"#5a7338",0,.53,0,{rough:.21});
            if(j%2===0) m.blob(.51,2.15,.56,"#3d5534",0,2.44,0,{rough:.23});
            for(let k=0;k<7;k++) m.blossom(.43*s,.93,k*.31-.88,.28+.1*hash2(k,j),k%2?"#ee9663":"#bc355c");
          },null,{ry});
          W3D.block(x,z,1.73,3.05,ry,groundH(x,z)-.5,groundH(x,z)+.9,false);
        }
      }
      if(["balluta","xlendi","marsaxlokk","comino","georges"].includes(p.id)) {
        for(let j=0;j<16;j++) {
          const x=p.tx+(j%4-1.5)*13+hash2(j,3)*4,z=p.tz+(Math.floor(j/4)-1.5)*14+hash2(8,j)*5;
          if(malta.distance(x,z)<-6) W3D.kit("luzzu",x,z,{ry:hash2(j,7)*1.68,s:1.21,solid:false,afloat:"x"});
        }
      }
    }
  }
  return {prepare,draw,props};
})();
