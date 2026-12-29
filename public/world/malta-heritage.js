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
    if(f.monument?.draw===fountain) f.type=10; // Open plaza outside the basin.
  }
  function draw(f,m,near,top) {
    const {x,z,ry,h,draw,args}=f.monument;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(x,top-h,z,ry);
    draw(m,near,h,...args);
    m.at(...prev);
  }
  const stone="#d2af7f",light="#edd5ab",iron="#514639",both=[-1,1];
  function watchtower(m,near,h,w,red,fortified) {
    const wall=red?"#ac4536":stone, edge=red?"#ca6449":light;
    m.box(w+1.4,h*.47+3,w+1.4,wall,0,-3,0,{tx:w/(w+1.4),tz:w/(w+1.4),trim:1});
    m.box(w,h*.53,w,wall,0,h*.47,0,{trim:1});
    for(const y of [h*.47,h-.84,h-.19]) m.box(w+.33,.21,w+.33,edge,0,y,0);
    const b=w*.47;
    for(const x of both) for(const z of both) {
      if(!fortified) continue;
      const d=w*.21, u=x*b,v=z*b;
      m.box(d,h+4,d,wall,u,-2,v,{trim:1});
      m.box(d+.32,.28,d+.32,edge,u,h+1.65,v);
      for(const s of both) for(const k of both)
        m.box(d*.26,.75,d*.26,wall,u+s*d*.366,h+2,v+k*d*.366);
      m.box(.29,1.46,.26,iron,u,h-.33,v+z*d*.49);
    }
    for(let i=0;i<4;i++) {
      const ry=i*Math.PI/2;
      for(let j=-1;j<=1;j++) {
        const [x,z]=turn(j*w*.219,w/2,ry);
        m.box(.64,1.36,.21,iron,x,h*.63,z,{ry});
        if(near) m.box(1.06,.12,.48,edge,x,h*.63,z,{ry});
      }
    }
    m.box(1.65,2.75,.24,"#594537",0,.4,w*.5+.49);
    for(let j=0;j<4;j++) m.box(2.52-j*.1,.17,1.94-j*.31,light,0,j*.16,w*.5+1.21-j*.15);
    m.cyl(.054,.042,5,8,iron,0,h,0);
    for(const s of both) m.box(1.16,1.41,.046,s<0?"#fff3ef":"#bb2033",1.16+s*.58,h+3.51,0);
  }
  function windmill(m,near,h) {
    m.box(13.16,h+1,13,stone,0,-1,0,{trim:1});
    m.box(13.58,.3,13.46,light,0,h-.33);
    m.cyl(2.91,2.47,8.7,28,stone,0,h);
    m.cyl(2.81,.26,1.47,24,"#796145",0,h+8.7);
    for(let i=-2;i<=2;i++) {
      m.box(.95,1.26,.22,"#584734",i*2.46,4.24,6.51);
      m.box(1.32,.15,.47,light,i*2.46,4.08,6.61);
    }
    m.box(1.59,2.42,.19,iron,0,0,6.51);
    const hub=h+7.5;
    for(let i=0;i<6;i++) {
      const a=i*TAU/6+.23;
      const p=(r,d=0)=>[r*Math.cos(a)-d*Math.sin(a),hub+r*Math.sin(a)+d*Math.cos(a),3.13];
      m.beam(p(0),p(7.17),.107,iron);
      m.beam(p(1.42,.98),p(7.17,.98),.043,"#976b48");
      for(let k=0;k<=13;k++) m.beam(p(1.42+.44*k,-.22),p(1.42+.44*k,1.06),.043,iron);
    }
    m.beam([0,hub,2],[0,hub,3.55],.29,iron);
  }
  function stones(m,near,r) {
    for(let i=1;i<19;i++) {
      const a=TAU*i/20,x=r*Math.sin(a),z=r*Math.cos(a), high=2.1+hash2(i,17)*1.73;
      m.box(r*.296,high+2,1.26,"#c5a475",x,-2,z,{ry:a,tx:.78+hash2(i,8)*.25,trim:1});
      if(near) m.blob(r*.133,.28,.63,stone,x,high-.09,z,{rough:.3});
    }
    for(const s of both) m.box(1.57,4.86,1.52,stone,s*1.72,-1,r+1.13,{trim:1});
    m.box(5.6,.99,1.87,light,0,3.73,r+1.13,{trim:1});
  }
  function shelter(m,near,h,w,d) {
    const point=(i,j)=>[(i/18-.5)*w,h-6.1*((i-9)/9)**2-.36*Math.sin(j*Math.PI/2)**2,(j/12-.5)*d];
    for(let j=0;j<=12;j++) {
      for(let i=0;i<18;i++) {
        const a=point(i,j), b=point(i+1,j);
        if(j%2===0) m.beam(a,b,.142,"#96908a");
        if(j===12) continue;
        const k=m.n;
        m.room(4,12);
        for(const p of [a,b,point(i+1,j+1),point(i,j+1)]) m.v(...p,...rgbOf("#f5f4ea"));
        for(const [a,b,c] of [[0,1,2],[0,2,3]]) { m.t(k+a,k+b,k+c);m.t(k+c,k+b,k+a); }
      }
      if(j%2===0) for(const i of [0,18]) {
        const p=point(i,j);
        m.beam([p[0]*1.05,-9,p[2]],p,.153,iron);
      }
    }
    stones(m,near,Math.min(w,d)*.26);
  }
  function fountain(m,near) {
    const bronze="#35766e",water="#70bec9";
    m.cyl(13.5,13.17,2.23,60,light,0,-1.6);
    m.cyl(12.7,12.7,.08,60,water,0,.58);
    m.cyl(5.2,3.16,.77,32,light,0,.63);
    for(let i=0;i<3;i++) {
      const ang=i*TAU/3, p=(x,y,z)=>{const [u,v]=turn(x,z,ang);return [u,y,v];};
      m.blob(.72,1.27,.71,bronze,...p(0,3.25,1.62));
      m.blob(.39,.53,.39,bronze,...p(0,4.77,1.78));
      for(const s of both) {
        m.beam(p(.58*s,4,1.72),p(1.15*s,4.47,1.93),.2,bronze);
        m.beam(p(1.15*s,4.47,1.93),p(1.32*s,5.67,1.7),.148,bronze);
        m.beam(p(.28*s,2.54,1.68),p(.59*s,1.32,2.48),.32,bronze);
      }
    }
    m.cyl(1.94,5.31,.82,48,bronze,0,5.56);
    m.cyl(5.22,5.22,.055,48,water,0,6.36);
    if(near) for(let i=0;i<30;i++) {
      const a=i*TAU/30;
      const jet=t=>[(10-4*t)*Math.sin(a),.65+7*t*(1-t),(10-4*t)*Math.cos(a)];
      for(let j=0;j<9;j++) m.beam(jet(j/9),jet((j+1)/9),.041,"#b1e1ea");
    }
  }
  function memorial(m,near,h) {
    m.box(4,h,4,stone,0,-.4,0,{trim:1});
    for(let j=0;j<4;j++) {
      m.box(10-j*.33,.22,10-j*.33,light,0,j*.22);
      for(const s of both) {
        const x=(j-1.5)*2.53;
        for(const [u,v] of [[x,s*3.795],...(j===1||j===2?[[s*3.795,x]]:[])]) {
          m.cyl(.44,.34,h-1.56,14,light,u,.85,v);
          m.box(1,.22,1,stone,u,h-.91,v);
        }
      }
    }
    m.box(9.51,.85,9.51,light,0,h-.71);
    m.box(10,1.83,10,stone,0,h+.14,0,{tz:.01});
  }
  function aquarium(m,near,h) {
    m.cyl(17.51,17.51,14,48,"#497789",0,-8);
    for(let j=0;j<60;j++) {
      const a=TAU*j/60;
      m.cyl(.154,.154,12,6,light,17.54*Math.sin(a),-6,17.54*Math.cos(a));
    }
    // A shallow, five-lobed canopy, supported at the tips.
    const tip=t=>[Math.cos(t)*(23+5*Math.cos(5*t)),5.5-2*Math.cos(5*t),Math.sin(t)*(23+5*Math.cos(5*t))];
    for(let j=0;j<80;j++) {
      const a=tip(TAU*j/80),b=tip(TAU*(j+1)/80),k=m.n;
      m.room(3,6);
      for(const p of [[0,h,0],a,b]) m.v(...p,...rgbOf("#d2d7d2"));
      m.t(k,k+2,k+1);m.t(k,k+1,k+2);
      m.beam(a,b,.3,light);
      if(!(j%16)) m.beam([a[0],-7,a[2]],a,.38,stone);
    }
  }
  register(27385.2,13900.3,27395,13911,.166,11,watchtower,14.6,true,true);
  register(26197.6,10319.1,26215,10337,-.464,12,watchtower,22,false,true);
  register(13782.5,5600.2,13789,5607,-.238,10,watchtower,10.5,false,false);
  register(20526.6,5562.6,20535,5571,.245,6.8,windmill);
  register(36320,30204.1,36343,30229,-.33,10,shelter,42,44);
  register(35795.3,30307.2,35825,30338,-.61,13,shelter,53,66);
  register(42610.8,25593.7,42652,25621,.49,11,shelter,78,45);
  register(42300,22668.6,42318,22688,0,6.4,fountain);
  register(43147.7,22473.3,43153,22479,.64,7.1,memorial);
  register(34617.3,15669.4,34644,15694,.25,9.3,aquarium);
  function props() {
    W3D.round(42318,22688,13.35,.77);
    W3D.put(20765,5878,m=>stones(m,true,9),m=>stones(m,false,9));
    for(const p of maltaGuide) {
      if(["upper","lower","anton","gardjola"].includes(p.id)) {
        const ry=Math.atan2(p.tx-p.x,p.tz-p.z);
        for(const s of both) for(let j=0;j<5;j++) {
          const [a,b]=turn(s*5,3.2*j,ry), x=p.x+a,z=p.z+b;
          if(malta.distance(x,z)<3) continue;
          W3D.put(x,z,m=>{
            m.box(1.73,.52,3.05,stone,0,-.14,0,{trim:1});
            m.blob(.86,.43,1.42,"#5a7338",0,.53,0,{rough:.21});
            if(j%2===0) m.blob(.51,2.15,.56,"#3d5534",0,2.44,0,{rough:.23});
            for(let k=0;k<7;k++) m.blob(.108,.093,.12,k%2?"#ee9663":"#bc355c",.43*s,.92,k*.31-.88);
          },null,{ry});
        }
      }
      if(["spinola","balluta","xlendi","marsaxlokk","comino","georges"].includes(p.id)) {
        for(let j=0;j<16;j++) {
          const x=p.tx+(j%4-1.5)*13+hash2(j,3)*4,z=p.tz+(Math.floor(j/4)-1.5)*14+hash2(8,j)*5;
          if(malta.distance(x,z)<-6) W3D.kit("luzzu",x,z,{y:-.55,ry:hash2(j,7)*1.68,s:1.21,solid:false});
        }
      }
    }
  }
  return {prepare,draw,props};
})();
