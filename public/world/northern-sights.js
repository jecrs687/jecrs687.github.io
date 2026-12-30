// Northern Malta, Comino and Gozo. Positions are in projected atlas metres.
// Churches use a local origin on the centre of the entrance, with +Z out.
"use strict";
const northernSights=(()=>{
  const stone="#e2bf8d", pale="#f0d9ad", ochre="#bc9162", dark="#443731", teal="#38666c", wood="#84432b", cream="#f5ebd3", both=[-1,1];
  const byBounds=new Map();
  function key(x,z) { return Math.round(x*10)*1000000+Math.round(z*10); }
  function site(x0,z0,id,x,z,ry,h) { byBounds.set(key(x0,z0),{id,x,z,ry,h}); }
  const aquariumReturns=new Set([key(34637.7,15713.8),key(34651.8,15709.4),key(34660.9,15702)]);
  const cathedral=[18083.55,5982.1,-.981];
  site(18077.6,5949.1,"gozo",...cathedral,17.8);
  // The square falls nearly a metre along the run. Share the same treads
  // between the visible stairs and the platforms used by the walker.
  const steps=Array.from({length:19},(_,i)=>({
    w:i<=12?20.61:13.78,d:16.45-i*.615-(i>12?2.99:0),top:-.77+i*.239
  }));
  site(15822.2,4201.9,"pinu",15883.35,4243.75,1.124,20);
  site(19992.1,7555.3,"xewkija",20011.2,7555.45,-3.13,28);
  // These five already have a purpose-built shell in malta-heritage.
  site(27385.2,13900.3,"redtower");
  site(26197.6,10319.1,"marytower");
  site(13782.5,5600.2,"dwejra");
  site(20526.6,5562.6,"kola");
  site(34617.3,15669.4,"aquarium");
  // The 32 m DEM blends cliffs and built terraces into ramps. Keep quay,
  // forecourt and beach geometry on the same surface as the walker.
  function level(x,z,h) {
    if(x>34570 && x<34730 && z>15630 && z<15766) {
      const r=Math.hypot(x-34651,z-15696);
      return lerp(10.6,h,smooth(41,63,r));
    }
    if(x>27160 && x<27365 && z>15525 && z<15653) {
      // Raised southern limestone lookout across Anchor Bay.
      const r=Math.hypot(x-27259,z-15571);
      return lerp(Math.max(18,h),h,smooth(20,70,r));
    }
    if(x>26364 && x<26503 && z>13069 && z<13159) {
      const r=Math.hypot((x-26429)*.63,z-13105);
      return lerp(Math.min(2.05,h),h,smooth(21,40,r));
    }
    if(x>27495 && x<27596 && z>18391 && z<18510) {
      const r=Math.hypot(x-27544,(z-18454)*.82);
      return lerp(Math.min(1.8,h),h,smooth(31,45,r));
    }
    if(x>16024 && x<16116 && z>7715 && z<7819) {
      const r=Math.hypot(x-16070,(z-7766)*.78);
      return lerp(2,h,smooth(23,39,r));
    }
    return h;
  }
  function prepare(f) {
    if (f.type>=100) return true;
    const code=key(f.x0,f.z0);
    // These narrow fragments correspond to the outer corners of the
    // aquarium canopy. Freestanding houses here would block its doors.
    if(aquariumReturns.has(code))return false;
    f.north=byBounds.get(code);
    if(f.north?.id==="marytower" && f.monument)f.monument={...f.monument,h:15.45};
    const lido=f.type===0 && f.x0>26378 && f.x0<26455 && f.z0>13101 && f.z0<13133;
    // Turn a gable towards the water using the closest footprint axis.
    if(lido || !f.north && (f.type===0 || f.type===8) && f.x0>27168 && f.x0<27365 && f.z0>15379 && f.z0<15465) {
      // Secondary satellite outlines inside the two main waterfront houses.
      if(key(f.x0,f.z0)===key(27268.2,15442.6)||key(f.x0,f.z0)===key(27239.4,15444)) return false;
      let ry=0,len=0;
      f.pts.forEach(([x,z],i)=>{
        const [u,v]=f.pts[(i+1)%f.pts.length], l=Math.hypot(x-u,z-v);
        if(l>len) {len=l;ry=Math.atan2(z-v,u-x);}
      });
      if(Math.cos(ry)<0) ry+=Math.PI;
      if(Math.cos(ry)<.6) ry-=Math.sign(Math.sin(ry))*Math.PI/2;
      if(lido)ry+=Math.PI;
      const local=f.pts.map(([x,z])=>turn(x-f.x0,z-f.z0,-ry));
      const xs=local.map(p=>p[0]),zs=local.map(p=>p[1]);
      const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
      const [u,v]=turn(Math.min(...xs)+w/2,Math.min(...zs)+d/2,ry);
      if(w>2 && d>2 && w<30 && d<30)
        f.north={id:lido?"lido":"popeye",x:f.x0+u,z:f.z0+v,w,d,ry,
          h:lido?3.15+.82*hash2(f.id,7):3.71+hash2(f.id,12)*4.67};
    }
    return true;
  }
  function roof(f) {
    const a=f.north;
    if (a?.h) return groundH(a.x,a.z)+a.h;
  }
  function draw(f,m,near,base,top) {
    const a=f.north;
    if(!a) return false;
    const loc=a.h?a:f.monument;
    if(!loc) return false;
    const old=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(loc.x,top-loc.h,loc.z,loc.ry);
    if (a.id==="popeye") cottage(m,near,a,f.id,base-top+a.h);
    else if(a.id==="lido") lido(m,near,a,base-top+a.h);
    else if(a.h) church(m,near,a.id,base-top+a.h);
    else if(a.id==="kola") mill(m,near);
    else if(a.id==="aquarium") canopy(m,near);
    else gate(m,near,a.id,loc.h);
    m.at(...old);
    return !!a.h || a.id==="aquarium";
  }
  function disk(m,x,y,z,r,col) {
    m.room(21,60);
    const rgb=rgbOf(col),k=m.v(x,y,z,...rgb);
    for(let i=0;i<20;i++) {
      const a=i*TAU/20;
      m.v(x+r*Math.cos(a),y+r*Math.sin(a),z,...rgb);
      m.t(k,k+i+1,k+(i+1)%20+1);
    }
  }
  function cross(m,x,y,z,s) {
    m.box(.19*s,2.44*s,.19*s,dark,x,y,z);
    m.box(1.55*s,.18*s,.18*s,dark,x,y+1.56*s,z);
  }
  function arch(m,x,y,z,r,h,col) {
    disk(m,x,y+h,z,r,col);
    m.pane(r*2,h,col,x,y,z+.017);
  }
  // Concentric stepped stone bands. Each segment projects independently
  // so the joints and the deeper central keystone catch the sun.
  function surround(m,x,y,z,r,w,n,col){
    for(let j=0;j<n;j++){
      const a=j*Math.PI/n+.004,b=(j+1)*Math.PI/n-.004,k=m.n;
      const key=j*2+1===n;
      m.room(8,30);
      for(const d of [0,key?.41:.27])for(const t of [a,b])for(const l of [r,r+w*(key?1.44:1)]){
        const tone=(d?1:.65)*(j%3===1?.91:1);
        m.v(x+l*Math.cos(t),y+l*Math.sin(t),z+d,...rgbOf(col).map(c=>c*tone),24);
      }
      for(const [a,b,c,d] of [[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]){
        m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);
      }
    }
  }
  function figure(m,x,y,z,col) {
    m.cyl(.43,.26,1.46,9,col,x,y,z);
    m.blob(.31,.41,.26,col,x,y+1.41,z,{rough:0});
    m.blob(.21,.25,.19,col,x,y+1.94,z,{rough:0});
    for(const s of both){
      m.beam([x+s*.21,y+1.56,z],[x+s*.44,y+1.18,z+.18],.11,col);
      m.beam([x+s*.44,y+1.18,z+.18],[x+s*.27,y+1.27,z+.39],.076,col);
      m.beam([x+s*.06,y+1.78,z+.08],[x+s*.29,y+.14,z+.28],.076,col);
    }
    m.cyl(.52,.49,.13,10,col,x,y,z);
  }
  function cittadella(m,near,bottom){
    // The tall central bay rises above an undomed nave. The outer shoulders
    // curl in to meet the paired pilasters on the second storey.
    m.box(21.4,14.55-bottom,33,stone,0,bottom,-16.5,{trim:1});
    m.box(16,13-bottom,10,stone,-2.65,bottom,-37,{trim:1});
    m.roof(28,3.2,14,ochre,0,14.48,-17,{ry:Math.PI/2,trim:1});
    m.box(6,21-bottom,6,stone,-7.3,bottom,-39,{trim:1});
    m.box(6.7,.54,6.7,pale,-7.3,21,-39);
    m.box(9.82,8.46,3.64,stone,0,14.44,-1.37,{trim:1});
    m.roof(3.87,2.65,10.73,stone,0,22.89,-1.28,{ry:Math.PI/2,trim:1});
    cross(m,0,25.5,-.71,.76);
    for(const [w,y] of [[22.63,13.94],[10.91,22.61]]){
      m.box(w,.43,1.84,pale,0,y,.67);
      if(near)maltaStone.cornice(m,w,y-.43,1.13);
    }
    // Two flights separated by the landing carrying the bronze figures.
    steps.forEach(({w,d,top},i)=>{
      m.box(w,top+2.5,d,i%3?stone:pale,0,-2.5,d*.5,{trim:3});
      if(near)m.box(w,.061,.17,pale,0,top-.061,d);
    });
    for(const s of both){
      const shoulder=t=>[s*(4.78+5.32*t),14.64+5.91*(1-Math.sqrt(1-(1-t)**2)),.26];
      for(let j=0;j<10;j++){
        const p=shoulder(j/10),q=shoulder((j+1)/10);
        m.beam(p,q,.24,pale);
        const k=m.n;
        m.room(4,12);
        for(const v of [p,q,[q[0],14.33,.26],[p[0],14.33,.26]])m.v(...v,...rgbOf(stone),8);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);m.t(k,k+2,k+1);m.t(k,k+3,k+2);
      }
      for(const u of [4.07,4.91,9.87]){
        const h=u>9?13.86:22.64;
        m.box(.72,h-2.33,1.08,pale,s*u,2.33,.61,{trim:3});
        for(const y of [3.51,13.12,h-.5])m.box(.97,.38,1.37,pale,s*u,y,.68);
      }
      m.box(1.12,.88,1.29,pale,9.91*s,14.38,.16);
      figure(m,9.91*s,15.26,.16,pale);
      for(const dy of [0,-.81])m.beam([0,25.58+dy,.93],[s*5.44,22.94+dy,.93],.19,pale);
      m.box(1.79,2.33,1.79,stone,7.7*s,1.96,7.61,{trim:1});
      m.box(1.96,.26,1.96,pale,7.7*s,4.29,7.61);
      figure(m,7.7*s,4.55,7.61,"#39514a");
      m.box(.62,5.79,1.02,pale,1.84*s,3.46,.65);
      m.beam([0,10.37,1.21],[2.43*s,9.39,1.21],.21,pale);
    }
    m.box(4.9,.57,1.58,pale,0,8.92,.6);
    m.box(2.86,5.4,.41,dark,0,3.52,.32);
    for(const s of both)for(let k=0;k<4;k++)
      m.box(1.21,1.13,.16,"#553328",s*.68,3.68+k*1.29,.52,{trim:2});
    for(const s of both){
      disk(m,s*.72,11.57,.43,.61,ochre);
      disk(m,s*.72,11.57,.48,.47,pale);
      m.box(.88,.51,.29,pale,s*.72,11.59,.39,{tx:.7});
      if(near){
        for(const t of both) m.cyl(.24,.2,4.79,10,pale,s*(1.96+t*.3),3.87,1.31);
        for(const u of [4.07,4.91,9.87]){
          m.box(1.09,.23,1.36,ochre,u*s,12.84,.71);
          m.box(.76,.47,1.26,pale,u*s,12.46,.71,{tx:1.29});
        }
      }
    }
    surround(m,0,18.51,.76,.78,.37,13,pale);
    arch(m,0,15.49,.63,1.14,3.01,pale);
    arch(m,0,15.64,.73,.77,2.94,dark);
    figure(m,0,15.78,.97,pale);
    for(const y of [15.33,20.06])m.box(3.72,.36,1.49,pale,0,y,.65);
  }
  function church(m,near,id,low) {
    const basilica=id==="pinu", rotunda=id==="xewkija";
    const h=rotunda?22:15,w=basilica?25:21.4,bottom=Math.min(-1,low-1);
    if(id==="gozo")return cittadella(m,near,bottom);
    const wall=(w,h,d,x,z)=>m.box(w,h-bottom,d,stone,x,bottom,z,{trim:1});
    wall(w,h,17,0,-8.5);
    if(basilica) {
      wall(26,14,25,0,-15.6);
      wall(36,12,33,0,-41.5);
      wall(13,18,55,0,-27.5);
      m.roof(55,5.7,14,ochre,0,18,-27,{ry:Math.PI/2,trim:1});
      for(const s of both) {
        m.box(4.6,5,4.6,stone,s*10.25,h,-2.1);
        m.box(5,.4,5,pale,s*10.25,h+5,-2.1);
        m.box(4.64,3.2,4.64,ochre,s*10.25,h+5.4,-2.1,{tx:.12,tz:.12});
        for(let i=0;i<5;i++) m.box(.36,3.2,.15,dark,s*10.25+(i-2)*.8,h+1,.26);
      }
      // Free-standing campanile with paired string courses and three
      // progressively taller openings on each face. Leave a gap to the aisle.
      const tower=-22.4;
      wall(5.7,39,5.7,tower,-39);
      for(const y of [18,24,31,38]){
        m.box(6.15,.28,6.15,ochre,tower,y,-39);
        m.box(6.41,.34,6.41,pale,tower,y+.28,-39);
      }
      for(const s of both)for(let i=-1;i<=1;i++)for(const y of [25,32]){
        m.box(.92,4.91,.15,dark,tower+i*1.49,y,-39+s*2.84);
        m.box(.15,4.91,.92,dark,tower+s*2.84,y,-39+i*1.49);
      }
      m.box(6.17,13.4,6.17,"#ab674d",tower,39,-39,{tx:.04,tz:.04});
      cross(m,tower,52.4,-39,.9);
      for(const s of both)for(let k=0;k<4;k++){
        const z=-5.1-k*6.27;
        m.box(2.15,12,1.47,stone,s*13.45,0,z,{tx:.51,trim:1});
        m.box(1.86,.43,1.76,pale,s*13.36,11.87,z);
        if(near){
          m.box(.17,5.42,1.53,dark,s*13,5.11,z-2.89);
          m.box(.26,5.42,.18,pale,s*13,5.11,z-2.89);
        }
      }
    }
    if(rotunda) {
      wall(38.5,19,38,-.5,-40.6);
      wall(33,19,17,1.7,-17.65);
      for(const s of both) {
        m.cyl(3,3,7,16,stone,s*8,22,-4);
        for(let i=0;i<8;i++) {
          const a=TAU*i/8;
          m.box(1,4,.25,dark,8*s+2.95*Math.sin(a),23,-4+2.95*Math.cos(a),{ry:a});
        }
        m.cyl(3.43,3.43,.64,16,pale,s*8,29,-4);
        m.cyl(3,1,3.9,16,ochre,s*8,29.64,-4);
        cross(m,s*8,33.54,-4,.8);
      }
    }
    {
      const z=rotunda?-34:-39, r=rotunda?14.7:7.6, spring=rotunda?39:24;
      const segments=near?48:24;
      m.cyl(r+1,r+1,spring-12,segments,stone,0,12,z);
      for(const y of [spring-r*.8,spring-1.3,spring-.4]) m.cyl(r+1.55,r+1.55,.51,segments,pale,0,y,z);
      for(let j=0;j<16;j++) {
        const a=j*TAU/16;
        m.box(r*.14,r*.49,.28,dark,(r+1)*Math.sin(a),spring-r*.68,z+(r+1)*Math.cos(a),{ry:a});
        if(near) for(const s of both) m.cyl(.29,.25,r*.75,8,pale,(r+1)*Math.sin(a+s*.115),spring-r*.75,z+(r+1)*Math.cos(a+s*.115));
      }
      const rise=rotunda?19:7;
      for(let j=0;j<10;j++) {
        const a=j*.14,b=a+.14;
        m.cyl(r*Math.cos(a),r*Math.cos(b),rise*(Math.sin(b)-Math.sin(a)),segments,basilica?"#b86b4f":"#cead87",0,spring+rise*Math.sin(a),z,{cap:false,shade:.97});
        if(near) for(let i=0;i<16;i++) {
          const p=t=>[r*Math.sin(i*TAU/16)*Math.cos(t),spring+rise*Math.sin(t),z+r*Math.cos(i*TAU/16)*Math.cos(t)];
          m.beam(p(a),p(b),.17,pale);
        }
      }
      const y=spring+.98*rise;
      m.cyl(r*.21,r*.19,r*.32,16,pale,0,y,z);
      m.cyl(r*.23,.44,r*.21,16,ochre,0,y+r*.32,z);
      cross(m,0,y+r*.53,z,1.15);
    }
    const peak=basilica?23.7:h+4;
    m.box(12,peak-h-2.7,1.8,stone,0,h,-.4);
    m.roof(2.1,3.1,13,stone,0,peak-3,-.3,{ry:Math.PI/2,trim:1});
    cross(m,0,peak,0,1);
    for (const s of both) {
      m.beam([0,peak,.83],[s*6.65,peak-3,.83],.22,pale);
      for(const u of [4.52,w*.5-.72]) {
        m.box(1.18,h-1,.68,ochre,u*s,1,.34);
        m.cyl(rotunda?.79:.54,rotunda?.63:.42,h-2.8,12,pale,u*s,1.6,.8);
        m.box(1.52,.58,1.63,pale,u*s,h-1.5,.56);
      }
      const x=s*(w*.25+2.26);
      arch(m,x,4,.11,1.17,3.53,ochre);
      arch(m,x,4.1,.16,.94,3.44,dark);
      m.box(2.58,.34,1.08,pale,x,3.88,.45);
      figure(m,x,4.22,.54,pale);
      if(rotunda){
        arch(m,x,11.35,.15,1.25,3.41,ochre);
        arch(m,x,11.49,.19,1,3.37,dark);
        m.box(2.73,.35,1.35,pale,x,11.08,.41);
        figure(m,x,11.47,.56,pale);
        for(const y of [10.03,18.07])m.box(6.61,.42,1.45,pale,7.43*s,y,.36);
      }
    }
    for(const y of [h-1,h-.32]) m.box(w+.84,.4,1.75,pale,0,y,.4);
    for(let j=0;j<8;j++) m.box(17.2-.28*j,.24,6-.59*j,pale,0,j*.22-.2,3-.295*j);
    if(near){
      maltaStone.cornice(m,w+.64,h-1.41,1.09);
      for(const s of both)for(const u of [4.52,w*.5-.72]){
        for(const y of [1.44,h-2.05])m.cyl(.81,.73,.27,10,stone,u*s,y,.8);
        for(const y of [1.33,h-1.82])m.box(1.77,.24,1.79,pale,u*s,y,.64);
      }
    }
    if(near)for(const s of both)for(const u of [4.52,w*.5-.72]){
      const x=s*u;
      // Flared capitals with a projecting abacus over each shaft.
      m.cyl(.61,.87,.72,12,stone,x,h-2.61,.86);
      for(let i=-2;i<=2;i++){
        const a=i*.59;
        m.beam([x+.56*Math.sin(a),h-2.59,.86+.56*Math.cos(a)],
          [x+.91*Math.sin(a),h-1.94,.86+.91*Math.cos(a)],.105,pale);
      }
      m.box(1.97,.19,2.24,ochre,x,h-1.38,.81);
      m.box(2.14,.25,2.34,pale,x,h-1.19,.81);
    }
    if(rotunda){
      surround(m,0,12.38,.67,3.38,.45,21,pale);
      for(const y of [18.32,20.43,21.89])m.box(22.85,.21,2.23,pale,0,y,.83);
      for(const s of both){
        const x=7.61*s;
        for(const y of [7.57,14.87])surround(m,x,y,.23,.96,.28,11,pale);
        m.cyl(.61,.5,16.95,12,stone,s*5.49,1.36,.43);
        m.box(1.38,.44,1.56,pale,s*5.49,17.87,.53);
        for(let i=-1;i<=1;i++)m.box(.41,.63,.27,ochre,x+i*1.25,18.89,.24);
      }
      // Broad semicircular fanlight above a rectangular panelled portal.
      const y=12.38;
      for(const [r,z,col] of [[3.86,.53,pale],[3.54,.57,ochre],[3.28,.61,"#354b50"]]){
        m.room(22,60);
        const k=m.v(0,y,z,...rgbOf(col));
        for(let j=0;j<=20;j++){
          const a=j*Math.PI/20;
          m.v(r*Math.cos(a),y+r*Math.sin(a),z,...rgbOf(col));
          if(j)m.t(k,k+j,k+j+1);
        }
      }
      for(let j=1;j<10;j++){
        const a=j*Math.PI/10;
        m.beam([0,y,.69],[3.31*Math.cos(a),y+3.31*Math.sin(a),.69],.075,pale);
      }
      m.box(7.69,.4,1.17,pale,0,y-.39,.52);
      m.box(6.28,7.33,1.05,ochre,0,1.53,.22);
      m.box(5.21,6.88,.27,wood,0,1.53,.68);
      m.box(7.15,.49,1.45,pale,0,8.71,.58);
      for(const s of both){
        m.cyl(.47,.38,7.17,10,pale,s*3.13,1.52,1.07);
        m.beam([0,10.89,.98],[s*3.67,9.22,.98],.22,pale);
      }
    }else{
      for(let j=0;j<3;j++) arch(m,0,1.53,.68+j*.05,3.2-j*.38,5.51,[pale,ochre,wood][j]);
      for(let i=0;i<3;i++){
        const radius=2.47+i*.33;
        surround(m,0,7.04,1.32-.24*i,radius,.31,19,i===1?stone:pale);
        for(const s of both){
          m.cyl(.199,.161,5.31,10,pale,s*(radius+.15),1.57,1.43-.24*i);
          m.box(.47,.31,.62,stone,s*(radius+.15),6.78,1.42-.24*i);
        }
      }
      disk(m,0,7.76,.88,.81,"#774633");
      disk(m,0,7.76,.89,.69,"#b09353");
      arch(m,0,7.12,.91,.31,.94,"#345360");
      disk(m,0,8.01,.93,.21,stone);
      const cy=14,r=3.4;
      disk(m,0,cy,1.33,r,pale); disk(m,0,cy,1.38,r*.84,teal);
      if(near){
        surround(m,0,cy,1.36,3.07,.31,23,pale);
        const petals=8;
        for(let i=0;i<petals;i++){
          const a=i*TAU/petals;
          m.beam([0,cy,1.42],[Math.sin(a)*r*.85,cy+Math.cos(a)*r*.85,1.42],.074,pale);
          if(basilica){
            const x=Math.sin(a+Math.PI/8)*1.87,y=cy+Math.cos(a+Math.PI/8)*1.87;
            disk(m,x,y,1.47,.64,pale);
            disk(m,x,y,1.49,.49,i%2?"#91382d":"#e2b153");
          }
        }
        disk(m,0,cy,1.54,r*.25,stone);
      }
    }
    if(near)for(const s of both){
      for(let i=0;i<3;i++){
        m.box(1.92,1.45,.19,"#5e372a",1.15*s,1.8+i*1.8,.87);
        m.pane(1.68,1.24,"#814734",1.15*s,1.91+i*1.8,.98,{trim:2});
      }
      disk(m,s*.32,3.24,1.01,.127,ochre);
    }
  }

  function lido(m,near,{w,d,h},low){
    const z=d*.5,n=Math.ceil(w/2.29);
    m.box(w,h-low+1,d,"#be9d75",0,low-1,0,{trim:1});
    m.box(w+.47,.34,d+.47,cream,0,h,0);
    m.box(w+.32,.25,2.28,"#886044",0,h-.38,z+.97,{trim:2});
    m.box(w,.63,.36,pale,0,.12,z+.15);
    for(let i=0;i<n;i++){
      const x=w*((i+.5)/n-.5);
      m.pane(w/n-.16,h-1.23,i%3?"#294a53":"#395c61",x,.67,z+.06,{trim:5});
      m.box(.14,h,.16,"#544338",x-w/(2*n),0,z+1.92);
      if(near){
        m.box(w/n,.11,.11,cream,x,1.11,z+1.89);
        for(let j=0;j<5;j++)m.box(.14,.12,2.36,"#b5916b",x+(j-2)*w/(5*n),h-.15,z+1.02);
      }
    }
  }
  // Hand-painted harbour houses with exposed framing and open galleries.
  function cottage(m,near,a,seed,low) {
    const {w,d,h}=a, col=["#a44732","#24736a","#d29a3b","#496987","#895932","#973f39"][Math.floor(hash2(seed,93)*6)];
    const z=d/2,pitch=Math.min(w*(.21+hash2(seed,16)*.32),4.33);
    const roofColor=["#68332a","#4b5453","#874d32","#503936"][seed%4];
    m.box(w,h-low+1,d,col,0,low-1,0,{trim:2});
    m.roof(d+.9,pitch,w+.88,roofColor,0,h,0,{ry:Math.PI/2});
    m.box(w+.25,.32,1.72,"#6e5037",0,.17,z+.84);
    m.box(.74,2.6,.69,ochre,w*.23,h,-d*.25);
    for(const s of both) {
      m.beam([0,h+pitch,z+.48],[s*(w*.5+.5),h,z+.48],.12,cream);
      m.box(.19,h+2.5,.22,dark,s*(w*.5-.2),-2.5,z+1.45);
      m.box(.15,h,.18,cream,s*(w*.5-.11),0,z+.09);
      m.beam([s*(w*.5-.2),h-1.47,z+1.46],[s*(w*.5-1.13),h-.09,z+1.46],.095,wood);
      m.box(1.12,1.29,.17,cream,s*w*.29,h-1.85,z);
      m.box(.93,1.09,.19,"#394c56",s*w*.29,h-1.75,z+.02);
    }
    m.box(1.3,2.45,.2,wood,0,.4,z);
    m.box(w+.43,.17,1.81,"#734537",0,h-.16,z+.87,{trim:2});
    m.box(w+.44,.18,.16,cream,0,h-.17,z+1.77);
    m.box(w,.14,.16,cream,0,1.42,z+1.47);
    for(const s of both){
      m.box(.34,9,.34,dark,s*(w*.5-.28),-8.64,z+1.13);
      m.beam([s*(w*.5-.28),-2.45,z+1.13],[0,.21,z+1.13],.12,wood);
    }
    // Keep the secondary roofline visible from across the inlet.
    if(w>6.5 && seed%3){
      const x=(seed%2?.22:-.17)*w;
      m.box(w*.31,pitch*.86,2.7,col,x,h-.25,z-.74,{trim:2});
      m.roof(3.12,pitch*.53,w*.37,roofColor,x,h+pitch*.86-.26,z-.68,{ry:Math.PI/2});
      m.box(.98,1.12,.17,cream,x,h-.21,z+.65);
      m.box(.79,.94,.19,"#333739",x,h-.13,z+.68);
    }
    for(const s of both){
      m.box(.18,h,.19,wood,s*w*.19,0,z+.11);
      m.box(.19,h,.23,wood,s*w*.43,0,z+.13);
      m.box(.13,1.11,.13,cream,s*w*.29,h-1.75,z+.13);
      m.box(w*.45,.18,.21,dark,s*w*.25,h-2.01,z+.12);
      if(near)for(let i=0;i<3;i++){
        const u=s*(w*.5+.03),v=(i-1)*d*.26;
        m.box(.12,1.39,1.03,cream,u,h-2.24,v);
        m.box(.14,1.22,.83,"#354046",u+s*.04,h-2.17,v);
      }
    }
    if(!near)return;
    for(let i=0;i<w-.2;i+=.7) m.box(.085,1,.085,cream,i-w*.5+.26,.44,z+1.47);
    for(let j=1;j<h;j+=.45) m.pane(w,.045,dark,0,j,z+.015);
    disk(m,0,h+.57,z+.54,.38,cream);
    disk(m,0,h+.57,z+.56,.28,dark);
  }
  function mill(m,near) {
    const y=14.3;
    m.cyl(2.92,.27,1.57,28,"#3a9b87",0,15.49,0);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      m.beam([2.92*Math.sin(a),15.49,2.92*Math.cos(a)],[0,17.11,0],.036,"#315e50");
    }
    if(near)for(let j=0;j<14;j++){
      const u=-7.24+hash2(j,33)*2.76,v=6.45+hash2(j,7)*1.39;
      m.blob(.81,.73,.76,"#536d36",u,1.45+hash2(j,11),v,{rough:.28});
      m.blob(.54,.38,.52,j%3?"#a62d69":"#c64287",u,2+hash2(j,11),v+.36,{rough:.32});
    }
    for(let j=0;j<4;j++)for(let i=0;i<6;i++)
      maltaStone.slab(m,near,-8+i*.73,-.48+j*.56,7.73,.89,.64,.95,.08*j,i*29+j,stone);
    // The rendered cylinder is smooth, with a tapered masonry skin.
    const rings=near?18:8,n=near?28:18;
    m.room((rings+1)*n,6*rings*n);
    const base=m.n;
    for(let j=0;j<=rings;j++)for(let i=0;i<n;i++){
      const a=TAU*i/n,t=j/rings,r=2.95-.44*t;
      const tint=.82+.135*hash2(i,j);
      const f=m.v(r*Math.cos(a),6.8+8.68*t,r*Math.sin(a),225*tint,192*tint,145*tint,8);
      if(j){
        const q=base+j*n+(i+1)%n;
        m.t(f-n,f,q-n);m.t(q-n,f,q);
      }
    }
    for(const s of both)for(const z of [-3.7,1.16,4.21]){
      m.box(.17,1.39,1.15,dark,6.6*s,4.14,z);
      m.box(.41,.18,1.52,pale,6.62*s,4.01,z);
      for(const t of both)m.box(.17,1.29,.46,teal,6.72*s,4.19,z+t*.77);
    }
    disk(m,0,y,3.57,.48,wood);
    disk(m,0,y,3.59,.2,ochre);
    for (let i=0;i<6;i++) {
      const a=i*TAU/6+.23,p=t=>[6.89*Math.cos(t),y+6.89*Math.sin(t),3.14];
      m.beam(p(a),p(a+TAU/6),.033,wood);
      if(near) m.beam([0,y,3.57],p(a),.028,ochre);
    }
    m.box(1.28,1.95,.19,dark,0,9.6,2.71);
    for(const y of [7,9.33,13.15,15.4]) m.cyl(2.98-(y-7)*.05,2.99-(y-7)*.05,.14,24,pale,0,y);
    for(let i=-2;i<=2;i++) {
      const x=i*2.46;
      m.box(1.25,.17,.38,pale,x,5.5,6.55);
      if(near)for(const s of both){
        m.box(.37,1.24,.14,teal,x+s*.69,4.24,6.54);
        for(let k=0;k<6;k++)m.pane(.31,.037,"#254547",x+s*.69,4.33+k*.197,6.62);
      }
    }
  }
  function gate(m,near,id,h) {
    const red=id==="redtower", mary=id==="marytower", z=(red?7.3:mary?11:5.25)+.5;
    const w=mary?4.1:red?3.36:2.38, steps=mary?16:red?12:20;
    // Broad exterior approach rising to the upper portal. Continuous sloping
    // parapets also flank the longer Dwejra stair, iron handrails at the Red Tower.
    const length=steps*.4, rise=steps*.205;
    for(let i=0;i<steps;i++) {
      m.box(w,2+(steps-i)*.205,.41,i%2?stone:pale,0,-2,z+i*.4+.18);
    }
    arch(m,0,rise,z+.08,1.49,2.14,pale);
    arch(m,0,rise,z+.13,1.15,2.14,dark);
    m.box(2.12,2.19,.32,wood,0,rise,z+.14);
    for(const s of both) {
      const x=s*(w*.5-.13);
      m.beam([x,rise+.94,z],[x,.94,z+length],red?.063:.21,red?dark:pale);
      for(let i=0;i<=steps;i+=red?3:1) m.box(red?.086:.39,1.09,red?.086:.42,red?dark:stone,x,rise-.205*i-.09,z+.4*i);
      if(near) m.beam([s*1.1,rise+2.22,z+.22],[x,rise+.94,z+1.9],.034,dark);
    }
    if(near){
      for(let i=-3;i<=3;i++)m.pane(.022,2.11,"#512c20",i*.29,rise+.03,z+.31);
      for(const y of [.38,1.72])m.box(1.97,.13,.08,dark,0,rise+y,z+.33);
      disk(m,.39,rise+1.08,z+.35,.118,ochre);
    }
    surround(m,0,rise+2.14,z+.15,1.16,.31,13,pale);
    for(const s of both){
      for(let i=0;i<6;i++)m.box(.36,.344,.53,i%2?stone:pale,s*1.31,rise+.354*i,z+.11);
      m.box(.52,.18,.66,pale,s*1.31,rise+2.02,z+.12);
    }
    if(red) {
      for(const s of both)for(const t of both){
        for(const y of [1.3,6.77,11.85]){
          m.box(3.23,.17,3.23,"#bb5843",s*6.862,y,t*6.862);
        }
        for(const side of both)m.box(.19,2.81,.17,"#863c2d",s*6.862+side*1.31,9.32,t*8.42);
      }
      for(const s of both) for(let j=0;j<4;j++) m.box(.9,.41,.73,"#893a32",s*(1.62+j*1.2),h-1.43,z-.33);
      m.box(3.58,.32,1.29,pale,0,rise+3.78,z-.14);
      disk(m,0,rise+4.83,z+.12,.53,stone);
    } else if(mary) {
      m.box(28.64,6.83,28.64,stone,0,-3.1,0,{tx:.81,tz:.81,trim:1});
      m.box(23.95,.31,23.95,pale,0,3.73,0);
      for(const s of both)for(const t of both){
        m.box(6.71,6.77,6.71,stone,s*10.34,-2.97,t*10.34,{tx:.76,tz:.76,trim:1});
        m.box(5.46,.32,5.46,pale,s*10.34,3.76,t*10.34);
        m.box(4.86,.25,4.86,pale,s*10.34,12.21,t*10.34);
      }
      for(const s of both) for(const t of both) m.box(5.9,3.61,5.9,stone,s*10.34,-3,t*10.34,{tx:.85,tz:.85});
    } else {
      m.box(15.77,7.33,15.77,stone,0,-2.57,0,{tx:.715,tz:.715,trim:1});
      for(const s of both){
        m.box(.69,3.08,1.14,stone,1.57*s,rise-.16,z-.09,{trim:1});
        m.box(.73,.28,1.31,pale,1.57*s,rise+2.15,z-.07);
      }
      m.box(11.68,.29,11.68,pale,0,4.67,0);
      // Projecting stone sentry box over the Dwejra entrance.
      m.box(2.95,2.37,1.35,stone,0,h-1.05,z+.08);
      m.box(3.22,.29,1.55,pale,0,h+1.32,z+.08);
      for(let i=-1;i<2;i++) {
        m.box(.33,.64,.12,dark,i*.85,h-.15,z+.75);
        m.box(.34,1.21,1,ochre,i*1.14,h-2.25,z,{tz:1.45});
      }
    }
  }
  function canopy(m,near){
    // A continuous folded fascia wraps a dark, inset curtain wall.
    const n=near?80:40,step=TAU/n;
    const rib=(a,t)=>{
      const lobe=Math.cos(5*a),r=(22.6+4.72*lobe)*t;
      return [Math.cos(a)*r,9.3-(3.18+2.34*lobe)*t*t,Math.sin(a)*r];
    };
    for(let j=0;j<n;j++){
      const a=j*step,b=a+step,mid=a+.5*step;
      const k=m.n;
      m.room(8,30);
      for(const angle of [a,b]){
        for(const t of [0,.61,1])m.v(...rib(angle,t),191,210,218);
        const [u,h,v]=rib(angle,1);
        m.v(u,h-.54,v,103,118,133);
      }
      for(const i of [0,1,2]){
        const u=k+i;
        if(i)m.t(u,u+4,u+1);
        m.t(u+1,u+4,u+5);
        if(i<2){
          if(i)m.t(u,u+1,u+4);
          m.t(u+1,u+5,u+4);
        }
      }
      m.beam(rib(a,1),rib(b,1),.103,"#f0f1eb");
      if(near && j%2===0)m.beam(rib(a,.61),rib(a,1),.052,"#9aa7b0");
      const ry=Math.PI/2-mid,x=17.7*Math.cos(mid),z=17.7*Math.sin(mid);
      const w=2*17.7*Math.tan(step*.5);
      const wallTop=t=>rib(t,17.7/(22.6+4.72*Math.cos(5*t)))[1];
      const h=wallTop(a),h2=wallTop(b),f=m.n;
      m.room(4,6);
      for(const [angle,y] of [[a,h],[b,h2]])for(const rise of [4,y]){
        m.v(17.69*Math.cos(angle),rise,17.69*Math.sin(angle),40,68,79);
      }
      m.t(f,f+1,f+2);m.t(f+2,f+1,f+3);
      m.pane(w,4.27,j%3?"#1f424e":"#365359",x,-.23,z,{ry,trim:5});
      m.box(.106,h+.12,.16,"#30373b",17.73*Math.cos(a),-.17,17.73*Math.sin(a),{ry});
      m.box(w+.04,.11,.23,"#26343a",x,3.94,z,{ry});
      if(j%(n/5)===0){
        const [u,h,v]=rib(a,1);
        m.box(3.42,h+.31,3.17,"#d1d7d6",u*.95,-.45,v*.95,{ry:Math.PI/2-a,tx:.65,tz:.67});
        m.box(2.18,.27,2.14,"#778895",u*.95,h-.28,v*.95,{ry:Math.PI/2-a});
      }
    }
    const ry=.97;
    for(let i=-5;i<=5;i++){
      const [x,z]=turn(i*1.1,18,ry);
      m.pane(1.1,3.74,i%3?"#16303c":"#21414c",x,0,z,{ry,trim:5});
      m.box(.074,3.76,.16,"#9aa9ac",x,0,z,{ry});
      if(near && Math.abs(i)<2){
        const [u,v]=turn(i*1.1+.22,18.17,ry);
        m.box(.057,1.55,.092,cream,u,.61,v,{ry});
      }
    }
    const [x,z]=turn(0,18.99,ry);
    m.box(12.41,.86,3.66,"#819aaf",x,3.44,z,{ry});
    m.box(12.54,.11,3.84,"#dee1df",x,4.3,z,{ry});
    for(const s of both){
      const [u,v]=turn(s*6.08,20.1,ry);
      m.box(.26,3.7,1.44,"#98aeb8",u,-.07,v,{ry});
    }
  }

  function prop(x,z,ry,draw,y) {
    W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{ry,y});
  }
  function parasol(x,z,ry,col) {
    if(malta.distance(x,z)<2.7) return;
    prop(x,z,ry,(m,near)=>{
      m.cyl(.046,.041,2.44,6,wood,0,-.13);
      m.room(30,60);
      for(let i=0;i<10;i++) {
        const a=i*TAU/10,b=(i+1)*TAU/10,k=m.n;
        const color=rgbOf(i%2?cream:col);
        m.v(0,2.58,0,...color);
        for(const t of [a,b]) m.v(1.52*Math.sin(t),2.04,1.52*Math.cos(t),...color);
        m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      }
      if(near){
        for(let i=0;i<10;i++){
          const a=i*TAU/10,b=a+TAU/10;
          m.beam([0,2.55,0],[1.52*Math.sin(a),2.02,1.52*Math.cos(a)],.018,wood);
          m.box(.94,.13,.035,i%2?cream:col,1.44*Math.sin((a+b)/2),1.91,1.44*Math.cos((a+b)/2),{ry:(a+b)/2});
        }
        m.cyl(.09,.057,.18,6,cream,0,2.53);
      }
      for(const s of both) {
        m.box(.73,.22,1.93,cream,s*.81,.11,.17);
        m.box(.65,.064,1.75,col,s*.81,.34,.13);
        if(near) {
          m.box(.57,.13,.32,cream,s*.81,.41,-.54);
          for(const t of both) m.box(.7,.27,.063,dark,s*.81,-.09,t*.72+.14);
        }
      }
    });
  }
  // Walk short transects from the sea onto the mapped shore. The horizontal
  // bands share their fracture lines, but the softer courses retreat further.
  // Split the strip every 12 metres so distant terrain stays cheap.
  function shore(x,z,dx,dz,count,inland,height,clay=false){
    const c=Math.cos(inland),s=Math.sin(inland);
    const edge=t=>{
      const u=x+t*dx,v=z+t*dz;
      let lo=-22,hi=22;
      for(let i=0;i<9;i++){
        const d=(lo+hi)*.5;
        if(malta.distance(u+c*d,v+s*d)>0)hi=d;else lo=d;
      }
      const X=u+c*hi,Z=v+s*hi;
      if(Math.abs(malta.distance(X,Z))>.4)return;
      const cut=noise(.145*X,.145*Z);
      const y=Math.max(.24,groundH(X+c*3,Z+s*3)*.77+height*(.75+.29*cut));
      return {X,Z,cut,y};
    };
    const layers=clay?[[-1,-1],[-.2,.02],[1,.16],[2,.53],[3,.81],[5,1],[10,-1]]:
      [[-2,-1],[-1.7,.09],[-.61,.19],[-.27,.44],[-.69,.48],[-.51,.62],[.1,.67],[.23,.88],[.61,.96],[2.37,1],[5,-1]];
    const palette=clay?["#735b42","#a8845c","#b69160","#a08359","#999052","#92904f","#826f4c"]:
      ["#4a5144","#74684e","#ac8c66","#89684c","#c6a372","#d8b783","#a58961","#c4a478","#e0c293","#c8b183","#988260"];
    const n=layers.length;
    for(let first=0;first<count;first+=8){
      const path=[];
      for(let i=first;i<=Math.min(count,first+8);i++)path.push(edge(i));
      const root=path.find(Boolean);
      if(!root)continue;
      prop(root.X,root.Z,0,(m,near)=>{
        m.room(path.length*n,(path.length-1)*(n-1)*12);
        path.forEach((e,j)=>{
          if(!e)return;
          const {X,Z,cut,y}=e;
          // A transect can switch to the opposite bank of a narrow inlet.
          // Leave that gap open, especially at the boat landings.
          const prev=path[j-1];
          const joined=prev && (prev.X-X)**2+(prev.Z-Z)**2<32;
          const seed=first+j;
          layers.forEach(([d,h],i)=>{
            const chip=hash2(seed,i), shift=d+(clay?2.12:1.02)*cut+.43*(chip-.5);
            const u=X+shift*c,v=Z+shift*s;
            const Y=h<0?(i===0?-2:groundH(u,v)-1.24):y*h+.126*chip;
            const rgb=rgbOf(palette[i]), k=.87+.09*chip+.093*cut;
            const a=m.v(u-root.X,Y,v-root.Z,rgb[0]*k,rgb[1]*k,rgb[2]*k,7);
            if(!i || !joined)return;
            m.t(a-n-1,a-n,a);m.t(a-n-1,a,a-1);
            m.t(a-n-1,a,a-n);m.t(a-n-1,a-1,a);
          });
        });
        // Append decorations only after all indexed columns are complete.
        if(!near)return;
        path.forEach((e,j)=>{
          if(!e || j===0)return;
          const {X,Z,cut,y}=e,seed=first+j;
          if(seed%2)maltaStone.slab(m,false,X-root.X-c*1.46,-.74,Z-root.Z-s*1.46,
            1.92,.82+hash2(seed,9)*.84,1.62,seed,seed,clay?"#a68558":"#b29a76");
          if(seed%4===1 && cut>-.57) {
            const d=clay?4.86:2.05;
            for(let k=0;k<3;k++){
              const r=.61+hash2(seed,k)*.63;
              m.blob(r,.55*r,.8*r,k%2?"#868745":"#636d37",
                X-root.X+c*d+(k-1)*.45,y-.17,Z-root.Z+s*d+.32*k,{rough:.29,glow:6});
            }
          }
        });
      },0);
    }
  }
  // Wet stones and small tracts of seagrass show through the shallow shelf.
  function shallows(x,z,dx,dz,n){
    for(let i=0;i<n;i++){
      const u=x+i*dx,v=z+i*dz;
      if(malta.distance(u,v)>-2)continue;
      prop(u,v,hash2(i,x)*TAU,(m,near)=>{
        for(let j=0;j<(near?6:2);j++){
          const r=hash2(i,j),w=.69+2.51*r;
          maltaStone.slab(m,false,j-.71,-4.41,(r-.5)*4,w,3.42+r*.94,w*.69,j,i*8+j,
            j%2?"#686e49":"#877756");
        }
      },0);
    }
  }
  function golden() {
    shallows(27471,18384,2.78,4.1,11);
    shallows(27501,18480,2.3,4.2,14);
    shore(27371,18366,1.43,.137,68,-Math.PI/2,3.34,true);
    for(let i=-5;i<=6;i++) for(let j=0;j<2;j++) {
      if(Math.abs(i)<2 || (i===3 && !j)) continue;
      parasol(27529+2.4*i+4.7*j,18451+4.8*i-2.35*j,-1.1,[teal,"#d2573b","#daa438"][(i+6)%3]);
    }
    // Shaded lookout, safety pennants, flotation ring and ladder.
    prop(27540,18459,-1.1,(m,near)=>{
      for(const s of both) for(const t of both) m.box(.14,5.24,.14,cream,s*1.27,-.48,t*.95);
      m.box(3,.19,2.3,wood,0,1.97,0);
      m.box(2.79,.93,2.2,"#be3832",0,2.16,0);
      m.roof(3.54,.53,3.11,"#d03c32",0,4.7,0);
      m.cyl(.044,.041,5.8,7,dark,1.32,0,1);
      for(let i=0;i<2;i++) m.box(1.15,.37,.04,i?"#cd3b2f":"#f9be3e",1.9,5+i*.37,1);
      if(near) {
        for(let i=0;i<8;i++) m.box(.86,.063,.25,cream,0,.15+i*.26,1.96-i*.1);
        disk(m,0,2.61,1.12,.37,cream);disk(m,0,2.61,1.15,.22,"#be3832");
      }
    });
  }
  function mellieha() {
    // Mooring field beyond the swimming area. Check both ends of the hull.
    for(let i=0;i<19;i++){
      const x=28249+10.2*i,z=14682+8*i-41*hash2(i,2);
      if(malta.distance(x,z)>-7)continue;
      prop(x,z,-.61+.66*hash2(i,7),(m,near)=>{
        const mast=i%3!==0;
        m.box(2.25,.94,6.42,cream,0,-.57,0,{tx:1.15,tz:1.28});
        m.box(2.6,.18,8.21,i%3?teal:"#933d34",0,.32,0);
        m.box(2.63,.22,8.36,cream,0,.5,0);
        m.box(2.01,mast?.43:1.12,3.88,"#4c6269",0,.71,.72,{tx:.8,tz:.72});
        m.box(1.87,.14,3.49,cream,0,mast?1.14:1.83,.72);
        if(mast) {
          m.cyl(.075,.045,10.31,6,cream,0,.62,-.49);
          m.box(.14,.23,3.4,teal,0,2.3,1.21);
          for(const t of both)m.beam([0,10.86,-.49],[0,.71,t*3.88],.022,dark);
        }
        if(near)for(const t of both)m.beam([1.16*t,.82,3.8],[1.16*t,.82,-3.8],.033,cream);
      },0);
    }
    for(let i=-6;i<8;i++) for(let j=0;j<2;j++) if(Math.abs(i)>1)
      parasol(28287+i*3.18-j*4.3,14781+i*4.31+j*3.18,2.21,"#356c98");
    // Small sailing dinghies moored in shallow water.
    for(let i=0;i<3;i++) prop(28301+i*11,14739+i*9,-.48+i*.21,(m,near)=>{
      m.box(1.28,.51,4.76,cream,0,-.18,0,{tx:1.35,tz:1.12});
      m.box(1.29,.09,4.36,teal,0,.34,0);
      m.cyl(.051,.042,5.39,6,dark,0,.4,0);
      const k=m.n;
      m.room(3,6);
      for(const p of [[0,5.76,0],[0,.93,0],[.64,.93,2.3]]) m.v(...p,...rgbOf(["#ed8246",cream,"#3a85c9"][i]));
      m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      if(near) m.beam([0,5.7,0],[0,.4,-2],.02,cream);
    },0);
  }
  function ledge(x,z,w,seed) {
    prop(x,z,seed*1.82,(m,near)=>{
      const r=hash2(seed,18);
      // Vary both the plan and the height of the tilted bedding planes.
      const n=8,k=m.n;
      m.room(n*3+1,n*15);
      for(let j=0;j<3;j++) for(let i=0;i<n;i++) {
        const a=i*TAU/n, scale=w*(.67+hash2(seed,i)*.45)*(1-.11*j);
        const u=Math.sin(a)*scale,v=Math.cos(a)*scale*(.55+r*.37);
        const y=w*[-.66,.11,.22][j]+u*.12+w*hash2(seed,i+11)*.09;
        m.v(u,y,v,...rgbOf(!j?ochre:j===1?"#cdab78":stone),24);
        if(j) {
          const p=k+(j-1)*n+i,q=k+(j-1)*n+(i+1)%n;
          m.t(p,q,p+n);m.t(p+n,q,q+n);
        }
      }
      const peak=m.v(0,w*.34,0,...rgbOf(pale),24);
      for(let i=0;i<n;i++) m.t(peak,k+n*2+i,k+n*2+(i+1)%n);
      if(near) {
        maltaStone.slab(m,true,.72*w,-.33*w,.35*w,.87*w,.49*w,.68*w,.36,seed,"#aa8962");
        maltaStone.slab(m,true,-.23*w,.12*w,0,1.14*w,.29*w,1.25*w,-.27,seed+15,stone);
        for(let j=0;j<4;j++){
          const width=w*(.19+hash2(seed,j)*.31);
          maltaStone.slab(m,false,w*(.55-j*.37),-.25*w,.62*w,width,.36*w,width*.85,j,seed+j,pale);
        }
      }
    });
  }
  function tuffieha() {
    shore(27425,19107,1.44,-.87,57,Math.PI/2,4.22,true);
    // The back of the cove carries clay banks beside the wooden approach.
    for(let j=0;j<13;j++){
      const x=27594-j*1.79,z=18980+j*3.54;
      prop(x,z,-.48,(m,near)=>{
        const h=.81+hash2(j,24)*.89;
        for(let k=0;k<3;k++)maltaStone.slab(m,near,k*.62,-1.36+h*.34*k,0,
          5.49-k*.42,1.13+.24*h,5.18,.14*Math.sin(j),j*5+k,["#af895d","#bc9461","#bbb06b"][k]);
        if(near)maltaStone.scrub(m,.61,h*.8,0,.79,j);
      });
    }
    // Eroded ochre shelves and garrigue on the southern spur.
    for(let i=0;i<29;i++) {
      const x=27452+i*3.4,z=19081-Math.max(0,i-13)*3.35+hash2(i,3)*7;
      ledge(x,z+Math.max(0,1-malta.distance(x,z)),2+hash2(i,2)*3,i);
      if(i%3===0) W3D.put(x+3,z+6,m=>{
        for(let j=0;j<7;j++) m.blob(1.05,.52,.83,j%2?"#858644":"#626f3e",j*.81,.16,hash2(i,j)*3,{rough:.27});
      });
    }
    for(let i=0;i<22;i++) {
      const x=27583+i*1.62,z=18977-i*2.83;
      const slope=(groundH(x+.81,z-1.415)-groundH(x-.81,z+1.415))*.5;
      prop(x,z,-.52,m=>{
        const n=1+Math.floor(Math.abs(slope)*10);
        for(let j=0;j<n;j++) {
          const u=(j+.5)/n-.5;
          m.box(2.34,.46,3.26/n,wood,0,-.32-u*2*slope,3.26*u);
        }
        for(const s of both) {
          m.box(.11,1.6,.11,wood,1.12*s,slope-.45,-1.61);
          m.beam([1.12*s,1+slope,-1.63],[1.12*s,1-slope,1.63],.052,ochre);
        }
      });
    }
    for(let i=0;i<9;i++) {
      const x=27575-1.53*i,z=18989+3.72*i;
      prop(x,z,-.45,(m,near)=>{
        m.blob(1.36,.56,.89,"#748040",0,.21,0,{rough:.24});
        m.blob(.77,.41,.59,"#929249",.84,.12,.58);
        if(near) for(let j=0;j<13;j++) m.tuft(-1+j*.18,.05,1+hash2(j,i)*.4,.59,"#746a33","#c2a454");
      });
    }
  }
  function deck(x,z,w,d,ry,y,shade) {
    W3D.plat(x,z,w,d,ry,y);
    prop(x,z,ry,(m,near)=>{
      m.box(w,.42,d,wood,0,-.42,0,{trim:2});
      for(let j=0;j<=4;j++) {
        const u=(j/4-.5)*(w-.33);
        for(const s of both) {
          m.box(.18,shade?10.8:8.99,.18,wood,u,-8,s*(d*.5-.22));
          if(shade && s>0 && j<3) m.box(w,.14,.12,wood,0,.43*j+.15,s*(d*.5-.22));
        }
      }
      // Outer stringers and intermediate piles link the landing to the bed.
      for(const s of both){
        const u=(w*.5-.26)*s;
        m.box(.29,.44,d,wood,u,-.74,0,{trim:2});
        for(let j=-1;j<=1;j++){
          const v=j*d*.24;
          m.cyl(.19,.16,7.73,8,"#654839",u,-8,v);
          if(near)m.beam([u,-2.13,v],[u,-.51,v+d*.24],.12,wood);
        }
      }
      if(shade) {
        m.box(w+.5,.16,d+.4,cream,0,2.8,0);
        for(let i=-4;i<=4;i++) m.box(w/18,.18,d+.5,ochre,i*w/9,2.8,0);
      } else {
        // Swimming ladder at the water end.
        for(const s of both) {
          m.beam([s*.4,.61,d*.5-.42],[s*.4,.61,d*.5+.27],.045,cream);
          m.cyl(.047,.047,3.93,6,cream,s*.4,-3.32,d*.5+.27);
        }
        for(let j=0;j<8;j++) m.box(.86,.08,.12,cream,0,-.28*j,d*.5+.27);
      }
      if(near) for(let i=.2;i<d;i+=.31) m.floor(w,.022,dark,0,.018,i-d/2);
    },y);
  }
  function paradise() {
    shore(26347,13067,1.43,.96,39,Math.PI/2,4.71);
    shore(26453,13094,.89,-1.17,29,0,3.87);
    shallows(26361,13061,2.5,1.29,15);
    deck(26407,13101,12,6,2.96,2.18,true);
    for(let i=0;i<7;i++) parasol(26417+i*4.4,13115-i*.63,3.08,"#dec290");
    for(let i=0;i<11;i++) {
      const z=13094-i*4.2;
      let x=26458+i*3.23;
      for(let j=0;j<14 && malta.distance(x,z)<.8;j++) x++;
      ledge(x,z,2+hash2(i,1)*2,i+5);
    }
  }
  function xlendi() {
    shore(15999,7704,-.31,1.38,35,Math.PI,4.94);
    shore(16055,7794,-1.47,.75,46,Math.PI/2,3.3);
    deck(16060,7745,4.2,11,-1.19,1.95,false);
    deck(16066,7788,4.2,11,-2.6,2.24,false);
    for(const [x,z,a] of [[16051,7759,.61],[16038,7751,.16],[16043,7770,.44],[16018,7757,.97]]) {
      W3D.kit("luzzu",x,z,{y:-.55,ry:a,s:1.16,solid:false});
    }
    for(let i=0;i<6;i++) {
      const x=16064+i*3.07,z=7737+i*5.2;
      prop(x,z,-1.035,(m,near)=>{
        if(i%2===0){
          m.cyl(.145,.077,3.34,8,"#284352",.01,0,-.39);
          m.cyl(.11,.24,.27,8,"#284352",.01,3.25,-.39);
          m.blob(.29,.31,.29,"#ffebbf",.01,3.77,-.39,{rough:0,glow:NIGHT});
          if(near)m.halo(.01,3.77,-.39,1.5,"#ffdb99",.46);
        }
        // A battered stone toe meets the pavement along the back.
        m.box(6.08,3.05,1.05,stone,0,-3.16,-.81,{tz:.79,trim:1});
        // Continuous seawall reaches below the low-tide surface even where
        // the sampled shore falls away sharply between neighbouring segments.
        m.box(6.09,6.9,1.55,ochre,0,-7,0,{trim:1});
        m.box(6.09,.28,1.7,pale,0,-.19,0,{trim:3});
        if(near)for(let j=-2;j<=2;j++){
          m.box(.035,.04,1.66,ochre,j*1.22,.054,0);
          m.box(.13,.87,.13,"#335464",j*1.22,-1.18,.79);
        }
        for(const s of both) {
          m.cyl(.094,.081,.97,7,"#284352",s*1.52,.08,.11);
          if(near) m.cyl(.142,.127,.12,8,ochre,s*1.52,1.05,.11);
        }
        for(const y of [.58,.98]) m.box(6.05,.068,.072,"#284352",0,y,.11);
      });
    }
  }
  function anchorBay() {
    shore(27180,15477,1.53,-.34,40,-Math.PI/2,1.89);
    shore(27251,15471,1.47,.07,23,-Math.PI/2,1.17);
    shore(27300,15479,.24,1.46,24,0,2.42);
    deck(27286,15481,4.33,14,-.43,2.16,false);
    deck(27245,15470,4.6,15,.08,2.8,false);
    for(const [x,z,ry] of [[27261,15487,.66],[27273,15490,-.41],[27234,15482,1.03]]) {
      W3D.kit("luzzu",x,z,{y:-.52,ry,s:1.42,solid:false});
    }
    // Follow the limestone edge below the viewpoint without extending the road.
    for(let i=0;i<12;i++){
      const x=27231+4.6*i,z=15553-5*Math.sin(i*.39);
      if(malta.distance(x,z)>.9)ledge(x,z,2.95+hash2(i,42)*1.57,i);
    }
    // Timber staging between the cottage row and tide line.
    prop(27255,15460,.08,(m,near)=>{
      m.box(44,.55,3.5,wood,0,-.5,0,{trim:2});
      for(let j=-5;j<=5;j++) {
        const x=j*4.2;
        m.box(.26,10,.26,dark,x,-8.81,1.58);
        m.box(.31,.18,.31,cream,x,1.14,1.58);
        if(j===5) continue;
        m.beam([x,.98,1.58],[x+4.2,.98,1.58],.092,wood);
        m.beam([x,-3.93,1.58],[x+4.2,-.29,1.58],.14,wood);
        if(near) m.wire([x,.74,1.6],[x+4.2,.74,1.6],.32,ochre,.048,5);
      }
    },7.05);
    W3D.plat(27255,15460,44,3.5,.08,7.1);
  }
  function plaza() {
    maltaStone.groundCover(34672,15704,40,40,"#c4bdb0",24);
    prop(34672,15704,1.24,(m,near)=>{
      // Tiled approach and recessed garden lights. Keep the central walk clear.
      for(let j=-15;j<=15;j++)m.floor(30,.032,"#a1978d",0,.057,j*.88);
      for(let j=-8;j<=8;j++)m.floor(.032,26.39,"#a1978d",j*1.76,.059,0);
      for(const side of both)for(let j=0;j<3;j++){
        const x=side*(7.85+3.5*j);
        m.box(3.49,.31,2.25,"#ccc7b5",x,-.08,-5.9);
        m.box(3.42,.12,2.12,"#4e4a37",x,.21,-5.9);
        m.cyl(.17,.16,1.1,8,cream,x,0,-4.48);
        m.cyl(.163,.139,.22,8,"#fff7dd",x,1.09,-4.48,{glow:NIGHT});
        if(near)for(let k=0;k<7;k++){
          const u=x+(k-3)*.44;
          m.blob(.53,.32,.6,"#586a35",u,.42,-5.88,{rough:.33,glow:6});
          m.blob(.21,.13,.21,k%3?"#dc9d38":"#d66639",u,.68,-5.51);
        }
      }
    });
    // Flush nozzles and parabolic jets flank an open walk to the entrance.
    for(const s of both) for(let j=0;j<5;j++) {
      const [dx,dz]=turn(s*(4.7+j*1.91),29.4-j*.43,1.24);
      prop(34644+dx,15694+dz,1.24,(m,near)=>{
        m.cyl(.65,.65,.12,12,"#30596c",0,-.065);
        const jet=t=>[s*.11*t,.06+(1.34+.46*Math.sin(j*3))*4*t*(1-t),t*1.06];
        const count=near?9:4;
        for(let i=0;i<count;i++) m.beam(jet(i/count),jet((i+1)/count),.046,"#85d6e4");
        if(near) m.cyl(.35,.37,.064,10,"#99d9df",0,.012,1.06);
      });
    }
  }
  function lagoon() {
    shore(25694,9414,-.65,1.31,22,0,2.39);
    shore(25682,9454,.28,1.48,29,0,2.91);
    shallows(25657,9426,.49,4.5,12);
    for(let i=0;i<22;i++) {
      const z=9433+i*2.8,x=25655-8*Math.sin(i*.164);
      if(malta.distance(x,z)<-2) prop(x,z,0,m=>{
        m.cyl(.13,.24,.29,7,"#e97329",0,-.14);
        m.cyl(.24,.09,.21,7,i%3?cream:"#e97329",0,.15);
      },0);
    }
    for(let i=0;i<18;i++) {
      const x=25682+Math.max(i-10,0)*2;
      ledge(x,9440+i*3.3,2+3.3*hash2(i,19),i);
    }
    // A receding flight of broad, cracked beds behind the landing.
    for(let i=0;i<15;i++){
      const z=9434+i*3.7,x=25692+Math.sin(i*.37)*3;
      if(Math.abs(z-9449)<4)continue;
      prop(x,z,-1.57,(m,near)=>{
        for(let j=0;j<3;j++)maltaStone.slab(m,near,0,-1.4-j*.36,j*2.7,
          5.9,1.68+.33*hash2(i,j),4.86,.15*Math.sin(i+j),i*9+j,[pale,stone,"#ba9d72"][j]);
        if(near&&i%2)maltaStone.scrub(m,0,.34,-.99,.68,i);
      });
    }
    deck(25684,9449,4.8,13,-1.62,2.08,false);
    prop(25684,9449,-1.62,(m,near)=>{
      for(const s of both){
        for(let j=-3;j<=2;j++)m.cyl(.058,.052,1.14,7,cream,s*2.24,0,j*2);
        for(const y of [.57,1.11])m.box(.092,.086,10.1,teal,s*2.24,y,-1);
        for(let j=0;j<3;j++)maltaStone.slab(m,near,5.46*s,-4,-6.4+j*3.5,
          5.52,5.24+hash2(s,j)*1.16,4.42,.1*s,j+14*s,j%2?pale:stone);
      }
    },2.08);
  }
  function ramla() {
    // Low dune mounds recede behind the central sand and statue.
    for(const t of both)for(let i=0;i<13;i++){
      const x=22090+t*(14+4.32*i),z=4270+Math.sin(i*.55)*3;
      prop(x,z,0,(m,near)=>{
        const r=hash2(i,t);
        m.blob(3.87,.6+r*.87,2.75,"#c9834d",0,-.4,0,{rough:.12,glow:7});
        if(near)for(let j=0;j<21;j++)m.tuft(hash2(i,j)*3.8-1.9,.09+.63*r,hash2(j,i)*1.75-.89,.69+hash2(7,j)*.49,"#795128","#bd9749");
      });
    }
    maltaStone.groundCover(22090,4260,80,40,"#c87945",24);
    prop(22086,4260,-2.97,(m,near)=>{
      for(let i=0;i<4;i++) m.box(3.3-i*.52,.23,3.3-i*.52,pale,0,i*.21-.11,0);
      m.box(1.55,2.72,1.55,stone,0,.73,0,{tx:.78,tz:.78,trim:1});
      m.box(1.7,.34,1.7,cream,0,3.4,0);
      figure(m,0,3.73,0,cream);
      if(near) for(const s of both) m.box(.76,.53,.08,dark,0,1.84,.72*s);
    });
    W3D.round(22086,4260,.85,5.8);
    for(let i=0;i<25;i++) {
      const x=22031+i*5,z=4263+Math.cos(i*.35)*4;
      if(Math.abs(x-22086)<12) continue;
      W3D.put(x,z,m=>{
        for(let j=0;j<14;j++) m.tuft(hash2(j,i)*2,.01,hash2(i,j)*1.2,.36+hash2(i+12,j)*.68,"#857642","#dec679");
      });
    }
  }
  function temples() {
    // The crushed limestone forecourt interrupts the adjoining field rows.
    maltaStone.groundCover(20772,5876,40,20,"#ba9d76",7);
    for(const s of both)for(let i=0;i<13;i++){
      const a=i*.31-.7;
      const x=20765+s*(4.21+5.42*Math.sin(a)),z=5878+7.41*Math.cos(a);
      prop(x,z,a*s,(m,near)=>{
        const high=1.55+1.61*hash2(i,s);
        maltaStone.slab(m,near,0,-.79,0,2.56,high+1,1.64,.12*hash2(i,2),i+31*s,"#b79a75");
        for(let j=0;j<3;j++)
          maltaStone.slab(m,false,(j-1)*.74,high-.1,0,1.08,.56+.48*hash2(i,j),1.36,j,i*5+j,pale);
      });
    }
    // Add the second apse group and enclosing wall beside the older ring.
    for(let i=0;i<42;i++) {
      const a=i*TAU/42, x=20775+Math.sin(a)*21,z=5876+Math.cos(a)*13;
      if(Math.cos(a)>.62 && i%5<2) continue;
      prop(x,z,a,(m,near)=>{
        const h=1.3+hash2(i,68)*3.36;
        maltaStone.slab(m,near,0,-1.2,0,3.16,h+1.16,2.23,0,i,i%3?ochre:"#b59c78");
        if(near){
          maltaStone.slab(m,true,0,h-.27,0,2.95,.68,2.12,.12*Math.sin(i),i+36,stone);
          for(let j=0;j<3;j++)maltaStone.slab(m,false,j-.91,-.41,1.03,1.16,.77+hash2(j,i)*.53,.87,j,i*6+j,"#c2a376");
        }
      });
    }
    prop(20785,5875,0,(m,near)=>{
      for(const s of both) for(let j=0;j<10;j++) {
        const a=j*.49-.7,x=s*(3.4+3.4*Math.sin(a)),z=5.4*Math.cos(a);
        maltaStone.slab(m,near,x,-1.35,z,2.15,2.23+hash2(j,s)*1.95,1.48,a*s,s*(j+1),stone);
      }
      if(near) for(let j=0;j<9;j++) m.blob(.71,.41,.69,pale,j-4,.11,6+hash2(j,31),{rough:.29});
    });
  }
  function build() {
    const [x,z,ry]=cathedral,y=groundH(x,z);
    for(const {w,d,top} of steps){
      const [u,v]=turn(0,d*.5,ry);
      W3D.plat(x+u,z+v,w,d,ry,y+top);
    }
    for(const [x,z,r] of [[27395,13911,13],[26215,10337,19],[13789,5607,12]]){
      for(let i=0;i<24;i++){
        const a=i*TAU/24;
        if(Math.cos(a)>.63)continue;
        const d=r+hash2(x,i)*5;
        prop(x+d*Math.sin(a),z+d*Math.cos(a),a,(m,near)=>{
          const w=1.13+hash2(i,z)*2.81;
          maltaStone.slab(m,near,0,-1.17,0,w,1.34+.17*w,2.28,.24,i,"#bfab88");
          if(near && i%2)maltaStone.scrub(m,1.13,.16,1.12,.74,i);
        });
      }
    }
    golden();tuffieha();mellieha();paradise();ramla();xlendi();lagoon();temples();
    anchorBay();plaza();
    for(const args of [[27408,13942,-2.75,4.66,19,8],[13764,5627,2.24,4.5,23,10],[26210,10384,3.04,5.5,28,11],
      [25709,9466,-1.94,4.35,17,7],[27591,18974,-.81,3.7,17,8],
      [20745,5902,2.45,4.8,14,6],[26451,13118,-1.93,5,10,4]])
      maltaStone.verge(...args);
  }
  return {build,prepare,roof,draw,level};
})();
