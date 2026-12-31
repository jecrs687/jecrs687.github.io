// The parish church of St Publius at the end of the granaries of Floriana: a columned porch between two bell towers, a
// red dome, and rows of little red cupolas over the aisles. The front was measured on open photographs taken square on
// from the granaries, the plan and the heights on the aerial survey of 2018 (see docs/MALTA-VALLETTA.md).
// The frame lies on the ground between the two towers: +z looks across the granaries towards Valletta.
"use strict";
const stPublius=(()=>{
  const X=42019.5, Z=23027.1, RY=2.281, both=[-1,1];
  const {arch,balusters}=vallettaChurches.parts;
  const stone="#cba36d", pale="#dab784", worn="#ab8960", dusk="#8d7453", shade="#33291f", wood="#5a4029", red="#8f2f2c", glass="#39424a";
  const world=(x,z)=>{ const [a,b]=turn(x,z,RY); return [X+a,Z+b]; };
  // The walls as they stand. The outline on the map lies three metres to one side of them.
  const WALLS=[[-17.8,3.8],[-10.2,3.8],[-10.2,-1.6],[10.2,-1.6],[10.2,3.8],[17.8,3.8],[17.8,-3.8],[16.6,-3.8],[16.6,-30.5],[32,-30.5],[32,-54],
    [-21.8,-54],[-21.8,-25],[-16.6,-25],[-16.6,-3.8],[-17.8,-3.8]];
  function prepare(f) {
    if(f.x0!==41960.3 || f.z0!==23015.2) return true;
    f.site="stPublius";
    f.pts=WALLS.map(p=>world(...p));
    f.x1=Math.max(...f.pts.map(p=>p[0]));f.z1=Math.max(...f.pts.map(p=>p[1]));
    return true;
  }
  const ground=()=>groundH(...world(0,9));

  // ---------- parts ----------
  // The stone above a round opening of radius r, up to the height `top`, `deep` metres through.
  function spandrel(m,x,z,r,wide,spring,top,deep,col,n) {
    const [R,G,B]=rgbOf(col);
    for(const s of both) {
      const v=z+s*deep/2;
      m.room((n+1)*2,n*6);
      const f=m.n;
      for(let i=0;i<=n;i++) {
        const t=Math.PI*i/n,u=Math.cos(t)*r;
        m.v(x+u,spring+Math.sin(t)*r,v,R,G,B,24);
        m.v(x+(i===0?wide/2:i===n?-wide/2:u),top,v,R,G,B,24);
      }
      for(let i=0;i<n;i++) {
        const a=f+2*i;
        if(s>0) { m.t(a,a+1,a+2);m.t(a+2,a+1,a+3); } else { m.t(a,a+2,a+1);m.t(a+2,a+3,a+1); }
      }
    }
    // The underside of the arch.
    m.room((n+1)*2,n*6);
    const f=m.n;
    for(let i=0;i<=n;i++) { const t=Math.PI*i/n; for(const s of both) m.v(x+Math.cos(t)*r,spring+Math.sin(t)*r,z+s*deep/2,R*.7,G*.7,B*.7,24); }
    for(let i=0;i<n;i++) { const a=f+2*i; m.t(a,a+2,a+1);m.t(a+1,a+2,a+3); }
  }
  // A triangle of stone between x-w and x+w with its raking cornice.
  function pediment(m,x,y,z,w,h,deep,col,near,{edge=.36,back=col}={}) {
    const [r,g,b]=rgbOf(col),[p,q,s]=rgbOf(back);
    m.room(12,24);
    const f=m.n;
    for(const [v,c] of [[z,[r,g,b]],[z-deep,[p,q,s]]]) for(const [u,e] of [[-w,0],[w,0],[0,h]]) m.v(x+u,y+e,v,...c,24);
    m.t(f,f+1,f+2);m.t(f+3,f+5,f+4);
    m.t(f,f+2,f+3);m.t(f+3,f+2,f+5);m.t(f+1,f+4,f+2);m.t(f+2,f+4,f+5);
    for(const e of both) {
      m.beam([x+e*(w+edge),y+edge*.4,z+.1],[x,y+h+edge*.6,z+.1],edge,pale,{glow:24});
      if(near) m.beam([x+e*(w-edge*1.4),y+edge*.9,z+.03],[x,y+h-edge*1.1,z+.03],edge*.35,worn,{glow:24});
    }
  }
  // A cornice of three steps along a front `w` wide.
  function cornice(m,w,d,y,x,z,near,{h=1.1,out=.85,col=pale}={}) {
    m.box(w+out*.7,h*.34,d+out*.7,col,x,y,z,{trim:3});
    m.box(w+out*1.5,h*.36,d+out*1.5,col,x,y+h*.34,z,{trim:3});
    m.box(w+out*2,h*.3,d+out*2,worn,x,y+h*.7,z,{trim:3});
    if(!near) return;
    const n=Math.round(w/.78);
    for(let i=0;i<=n;i++) m.box(.26,h*.2,out*.8,col,x-w/2+i*w/n,y+h*.16,z+d/2+out*.35,{trim:3});
  }
  // The capital of a giant column or pilaster: a bell of leaves between a ring and a slab.
  function capital(m,x,y,z,r,near,flat) {
    if(flat) { m.box(r*2,1.5,.42,pale,x,y,z,{trim:3,tx:1.18}); }
    else m.cyl(r*.86,r*1.18,1.5,near?16:8,pale,x,y,z,{glow:24});
    m.box(r*2.75,.2,flat?.7:r*2.75,pale,x,y+1.5,z,{trim:3});
    if(!near) return;
    m.box(r*2.05,.12,flat?.5:r*2.05,worn,x,y-.12,z,{trim:3});
    for(const [e,n,h] of [[.98,flat?4:9,.42],[1.08,flat?3:9,.92]]) for(let i=0;i<n;i++) {
      if(flat) { m.blob(r*.24,.3,.12,pale,x+(i-(n-1)/2)*r*1.9/n,y+h,z+.22,{glow:24});continue; }
      const t=(i+(h>.5?.5:0))*TAU/n;
      m.blob(r*.26,.3,r*.26,pale,x+Math.sin(t)*r*e,y+h,z+Math.cos(t)*r*e,{glow:24});
    }
    for(const e of both) m.blob(.24,.24,.24,pale,x+e*r*1.14,y+1.3,z+(flat?.24:r*.95),{glow:24});
  }
  function column(m,x,z,near) {
    const r=.75,H=14.1;
    m.box(2.1,.45,2.1,pale,x,0,z,{trim:3});
    m.cyl(1,.98,.28,near?18:10,pale,x,.45,z,{glow:24});m.cyl(.9,.84,.24,near?18:10,pale,x,.73,z,{glow:24});
    // The shaft swells a little and is built of drums.
    const drums=near?9:3;
    for(let i=0;i<drums;i++) {
      const at=t=>r*(1-.15*t**1.8), a=i/drums,b=(i+1)/drums, tone=near && i%3===1?"#d0a972":stone;
      m.cyl(at(a),at(b),(H-.97)/drums-(near?.012:0),near?22:10,tone,x,.97+a*(H-.97),z,{glow:24,cap:false});
    }
    capital(m,x,H,z,r*.9,near);
  }
  function pilaster(m,x,z,w,near) {
    m.box(w+.3,1.1,.5,pale,x,0,z,{trim:3});
    m.box(w,13,.34,stone,x,1.1,z,{trim:1});
    capital(m,x,14.1,z+.02,w/2,near,true);
  }

  // ---------- a bell tower: 42 m from the ground to the cross ----------
  function tower(m,s,near) {
    const x=s*14,W=7.6,F=3.8;
    m.box(W,19.2,W,stone,x,-1,0,{trim:1});
    m.box(W+.4,2,W+.4,worn,x,-1,0,{trim:1});
    for(const e of both) pilaster(m,x+e*2.85,F+.12,1.5,near);
    if(near) for(const e of both) m.box(.34,14.2,1.5,stone,x+s*(W/2+.1),0,e*2.85,{trim:1});
    // Door under a small pediment with a round window in it.
    m.pane(1.95,3.2,wood,x,0,F+.05,{trim:2});
    for(const e of both) m.box(.34,3.5,.3,pale,x+e*1.2,0,F+.1,{trim:3});
    m.box(3.1,.34,.4,pale,x,3.45,F+.12,{trim:3});
    m.cyl(.36,.36,.03,near?14:8,shade,x,4.55,F+.02,{glow:24});
    ring(m,x,4.4,F+.1,.42,near);
    m.box(3.6,.26,.6,pale,x,5,F+.18,{trim:3});
    pediment(m,x,5.26,F+.42,1.7,.72,.42,stone,near,{edge:.13});
    // Arched window with its balcony, and the round window above.
    arch(m,1.6,2.7,x,9.8,F,0,glass,near,pale);
    m.box(2.5,.22,1,pale,x,8.75,F+.45,{trim:3});
    for(const e of [-.8,0,.8]) m.box(.24,.5,.7,worn,x+e,8.25,F+.3,{trim:3,tz:.5});
    balusters(m,[x-1.15,F+.86],[x+1.15,F+.86],8.97,near);
    for(const e of both) balusters(m,[x+e*1.15,F+.86],[x+e*1.15,F+.1],8.97,near);
    ring(m,x,14.7,F+.08,.5,near);
    // Above the great cornice: the clock.
    m.box(W-.2,3,W-.2,worn,x,19.2,0,{trim:1});
    m.box(W+.1,.35,W+.1,pale,x,22.2,0,{trim:3});
    for(const [u,v,q] of [[0,F-.02,0],[s*(F-.02),0,s*Math.PI/2],[0,-F+.02,Math.PI]]) {
      const at=(a,h,d)=>[x+u+a*Math.cos(q)+d*Math.sin(q),h,v-a*Math.sin(q)+d*Math.cos(q)];
      dial(m,at,21.05,near);
    }
    if(near) for(const e of both) m.blob(.55,.62,.24,pale,x+e*2.9,20.6,F,{glow:24});
    // The belfry: four corner piers, an arch on every side, and the bell.
    const y=22.55, P=2.55, E=W/2-.15;
    for(const a of both) for(const b of both) m.box(P,6,P,stone,x+a*(E-P/2),y,b*(E-P/2),{trim:1});
    for(const d of both) {
      spandrel(m,x,d*(E-.5),1.1,2.6,y+3.9,y+6,1,stone,near?12:6);
      turned(m,Math.PI/2,x,()=>spandrel(m,0,d*(E-.5),1.1,2.6,y+3.9,y+6,1,stone,near?12:6));
    }
    m.box(W-1,.3,W-1,worn,x,y-.05,0,{trim:3});
    for(let q=0;q<4;q++) turned(m,q*Math.PI/2,x,()=>{
      if(near) balusters(m,[-1,E-.4],[1,E-.4],y+.15,true);
      for(const e of both) for(const u of near?[1.62,3.12]:[2.4]) {
        m.box(near?.42:1.7,5.1,.26,pale,e*u,y+.35,E+.06,{trim:3});
        if(near) { m.box(.6,.35,.4,pale,e*u,y,E+.08,{trim:3});m.box(.62,.42,.4,pale,e*u,y+5.45,E+.08,{trim:3}); }
      }
      if(near) m.blob(.3,.42,.2,pale,0,y+5.25,E+.02,{glow:24});
      pediment(m,0,y+6.65,E+.3,2.1,.95,.7,stone,near,{edge:.2});
    });
    m.cyl(.86,.52,.95,near?16:8,"#4b5a4c",x,y+2.7,0,{glow:30});m.cyl(.52,.34,.42,near?16:8,"#4b5a4c",x,y+3.65,0,{glow:30});
    m.beam([x-2.2,y+4.25,0],[x+2.2,y+4.25,0],.12,"#40372d");m.cyl(.07,.1,.5,6,"#2f332e",x,y+2.35,0);
    m.box(W-.2,.7,W-.2,worn,x,y+6,0,{trim:3});
    m.box(W+.5,.3,W+.5,pale,x,y+6.7,0,{trim:3});
    // Three tiers that draw in, each with its own cornice, then the spire.
    m.box(6.1,1.4,6.1,worn,x,29.5,0,{trim:3,tx:.84,tz:.84});m.box(5.1,1.2,5.1,worn,x,30.9,0,{trim:3,tx:.95,tz:.95});
    m.box(5.6,.35,5.6,pale,x,32.05,0,{trim:3});
    m.box(4.4,2.5,4.4,stone,x,32.4,0,{trim:1,tx:.94,tz:.94});
    m.box(4.9,.36,4.9,pale,x,34.9,0,{trim:3});
    m.box(2.9,5.5,2.9,worn,x,35.25,0,{trim:3,tx:.3,tz:.3});
    m.cyl(.5,.62,.3,8,pale,x,40.7,0,{glow:24});m.blob(.36,.42,.36,pale,x,41.3,0,{glow:24});
    m.box(.09,1.1,.09,"#4a4a48",x,41.6,0);m.box(.6,.09,.09,"#4a4a48",x,42.2,0);
    if(!near) return;
    for(let q=0;q<4;q++) turned(m,q*Math.PI/2,x,()=>{
      for(const e of both) {
        // Scrolls on the shoulders and crockets up the edges of the spire.
        m.blob(.5,.62,.5,worn,e*2.55,30.2,2.55,{glow:24});
        m.cyl(.24,.3,.5,8,pale,e*2.05,35.26,2.05,{glow:24});m.blob(.26,.34,.26,pale,e*2.05,36,2.05,{glow:24});
        for(let i=0;i<6;i++) { const r=1.42-.17*i; m.blob(.17,.2,.17,worn,e*r,35.7+.86*i,r,{glow:24}); }
      }
      m.box(1.3,1.6,.16,pale,0,32.7,2.16,{trim:3});m.box(.9,1.2,.18,dusk,0,32.86,2.17,{trim:3});
      m.box(.5,.62,.14,shade,0,37.7,.98,{trim:3});
    });
  }
  // Draws something in a frame turned by q around the axis of a tower at x.
  function turned(m,q,x,draw) {
    const o=[m.x+m.ox,m.y,m.z+m.oz,m.ry],[a,b]=turn(x,0,m.ry);
    m.at(o[0]+a,o[1],o[2]+b,o[3]+q);draw();m.at(...o);
  }
  function ring(m,x,y,z,r,near) {
    const n=near?16:8;
    if(near) { m.room(n+1,n*3);const f=m.v(x,y,z-.04,38,33,28,24);for(let i=0;i<n;i++) m.v(x+Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r,z-.04,38,33,28,24);for(let i=0;i<n;i++) m.t(f,f+1+i,f+1+(i+1)%n); }
    for(let i=0;i<n;i++) {
      const p=t=>[x+Math.cos(t*TAU/n)*(r+.08),y+Math.sin(t*TAU/n)*(r+.08),z];
      m.beam(p(i),p(i+1),.1,pale,{glow:24});
    }
  }
  function dial(m,at,y,near) {
    const n=near?24:10,disc=(r,d,[a,b,c],tag)=>{
      m.room(n+1,n*3);
      const f=m.v(...at(0,y,d),a,b,c,tag);
      for(let i=0;i<n;i++) m.v(...at(Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r,d),a,b,c,tag);
      for(let i=0;i<n;i++) m.t(f,f+1+i,f+1+(i+1)%n);
    };
    disc(1.02,.05,rgbOf(pale),24);disc(.84,.09,rgbOf("#54606a"),24);disc(.74,.11,rgbOf("#ddd8cb"),24);
    if(!near) return;
    for(let i=0;i<12;i++) { const t=i*TAU/12; m.beam(at(Math.sin(t)*.56,y+Math.cos(t)*.56,.125),at(Math.sin(t)*.7,y+Math.cos(t)*.7,.125),.022,"#22262a"); }
    m.beam(at(0,y,.14),at(.3,y+.22,.14),.03,"#22262a");m.beam(at(0,y,.14),at(-.1,y+.58,.14),.022,"#22262a");
  }

  // ---------- the porch and the front ----------
  function front(m,near) {
    m.box(20.4,20.2,6.4,stone,0,-1,-4.8,{trim:1});                      // the wall behind the columns
    m.box(20.4,1.1,5.4,"#c9ac80",0,-1.02,1.1,{trim:3});                 // the floor of the porch
    m.box(20.4,.1,5.4,dusk,0,15.72,1.1,{trim:3});                      // and its ceiling
    for(const x of [-8.8,-2.95,2.95,8.8]) column(m,x,2.75,near);
    if(near) for(const x of [-8.8,-2.95,2.95,8.8]) m.box(1.4,14.1,.3,stone,x,0,-1.5,{trim:1});
    // Three doors, a tall window, and two saints in their niches.
    const w=-1.6;
    arch(m,2.5,4.9,0,.08,w,0,wood,near,pale);
    for(const x of [-5.85,5.85]) arch(m,2.2,4.1,x,.08,w,0,shade,near,pale);
    arch(m,2.45,4.5,0,8.7,w,0,glass,near,pale);
    if(near) {
      for(const e of [-.42,.42]) m.box(.05,4,.06,"#6d6a62",e,8.75,w+.08);
      for(const h of [1.1,2.2,3.3]) m.box(2.3,.05,.06,"#6d6a62",0,8.7+h,w+.08);
      m.box(.05,3.6,.06,"#3a291b",0,.1,w+.09);
      m.box(4,.3,.5,pale,0,5.5,w+.2,{trim:3});m.blob(1,.85,.3,pale,0,6.6,w+.1,{glow:24});
      for(const e of both) m.blob(.55,.5,.24,pale,e*1.2,6.3,w+.08,{glow:24});
    }
    for(const x of [-5.85,5.85]) {
      arch(m,1.5,3.5,x,8.8,w,0,dusk,near,pale);
      m.box(1.7,.35,.9,pale,x,8.45,w+.4,{trim:3});m.box(1.2,.9,.6,worn,x,7.6,w+.25,{trim:3,tx:1.3});
      if(near) statues.standing(m,[x,8.8,w+.42],0,1.35,true,{col:"#d9c7a4",metal:false,left:"chest",right:"hip"});
      if(near) { m.box(1.8,.95,.08,"#8f9089",x,5.9,w+.05,{trim:3});m.box(2.6,.24,.36,pale,x,4.7,w+.16,{trim:3}); }
    }
    // The entablature runs across the whole front: beam, frieze and great cornice.
    m.box(36,1.15,8,stone,0,15.8,.1,{trim:3});
    if(near) for(const h of [16.16,16.55]) m.box(36.1,.06,8.1,worn,0,h,.1,{trim:3});
    m.box(35.7,1.15,7.7,pale,0,16.95,.05,{trim:3});
    if(near) for(let i=0;i<7;i++) m.box(2.9,.5,.1,stone,(i-3)*3.35,17.25,3.95,{trim:3});
    cornice(m,35.8,7.8,18.1,0,.05,near);
    pediment(m,0,19.2,3.9,10.9,4.4,1.2,stone,near,{edge:.42});
    if(near) {
      const slope=4.4/10.9;
      for(const e of both) for(let i=1;i<14;i++) m.box(.26,.24,.5,pale,e*i*.8,19.2+4.4-i*.8*slope-.42,4.1,{trim:3});
      m.box(4.6,1.9,.12,"#c79d66",0,19.6,3.95,{trim:3});
    }
    // The roof behind the pediment, and Christ with raised arms on top.
    m.roof(9,4.3,21.6,"#a08a68",0,19.2,-1.3,{ry:Math.PI/2,trim:3,under:worn});
    m.box(5,.7,2.4,worn,0,23,2.9,{trim:3,tx:.7});m.box(3,1,2.2,stone,0,23.7,2.9,{trim:3,tx:.75});m.box(1.7,1.2,1.7,pale,0,24.7,2.9,{trim:3});
    statues.standing(m,[0,25.9,2.9],0,1.75,near,{col:"#b8a685",metal:false,left:"high",right:"high",cloak:true});
  }

  // ---------- the body behind the front ----------
  function dome(m,near) {
    const z=-37.3, n=near?40:16, R=7.4;
    m.box(18,1.8,18,worn,0,15.2,z,{trim:1});
    m.cyl(R+.5,R+.5,.7,8,pale,0,16.6,z,{glow:24});m.cyl(R,R,5.2,8,stone,0,17.2,z,{glow:24});
    m.cyl(R+.4,R+.7,.6,8,pale,0,22.2,z,{glow:24});
    for(let i=0;i<8;i++) {
      const t=(i+.5)*TAU/8, r=R*Math.cos(TAU/16)+.02;
      arch(m,1.7,3.4,Math.cos(t)*r,18,z+Math.sin(t)*r,Math.PI/2-t,glass,near,pale);
    }
    const lathe=(rows,col)=>{
      const [r,g,b]=rgbOf(col);
      m.room((n+1)*rows.length,n*6*rows.length);
      const f=m.n;
      for(const [q,y] of rows) for(let i=0;i<=n;i++) { const t=i*TAU/n,k=near?1-.07*(i%5===0):1; m.v(q*Math.cos(t),y,z+q*Math.sin(t),r*k,g*k,b*k,24); }
      for(let j=1;j<rows.length;j++) for(let i=0;i<n;i++) { const a=f+(j-1)*(n+1)+i,c=a+n+1; m.t(a,c,a+1);m.t(a+1,c,c+1); }
    };
    const shell=[];
    for(let i=0;i<=(near?10:5);i++) { const t=i/(near?10:5)*1.28; shell.push([R*Math.cos(t)+.15,22.8+8*Math.sin(t)]); }
    lathe(shell,red);
    if(near) for(let i=0;i<8;i++) for(let j=1;j<shell.length;j++) {
      const t=i*TAU/8,p=([q,y])=>[(q+.05)*Math.cos(t),y,z+(q+.05)*Math.sin(t)];
      m.beam(p(shell[j-1]),p(shell[j]),.13,"#7c2826",{glow:24});
    }
    // The cream lantern under a red cap, 38 m to the top of the cross.
    m.cyl(2.5,2.4,.6,near?16:8,pale,0,30.3,z,{glow:24});m.cyl(1.9,1.9,3.5,near?16:8,"#e3cfa6",0,30.9,z,{glow:24});
    for(let i=0;i<8;i++) {
      const t=i*TAU/8;
      arch(m,.62,2.6,1.91*Math.cos(t),31.4,z+1.91*Math.sin(t),Math.PI/2-t,shade,false);
      if(near) m.cyl(.16,.15,3.3,6,pale,2.02*Math.cos(t+.39),31,z+2.02*Math.sin(t+.39),{glow:24});
    }
    m.cyl(2.3,2.35,.35,near?16:8,pale,0,34.4,z,{glow:24});
    lathe([[2.1,34.75],[1.95,35.4],[1.45,36.1],[.7,36.6],[.12,36.75]],red);
    m.blob(.2,.24,.2,"#c9ab5a",0,37,z,{glow:30});m.box(.09,1.1,.09,"#4a4a48",0,37.2,z);m.box(.62,.09,.09,"#4a4a48",0,37.85,z);
  }
  function body(m,near) {
    const low=-3;
    // Aisles, transept and choir, and the convent wing towards the garden.
    m.box(33.2,13-low,25,stone,0,low,-14.5,{trim:1});
    m.box(38.4,14.2-low,29,stone,-2.6,low,-39.5,{trim:1});
    m.box(15.6,15-low,23.5,stone,24.2,low,-42.25,{trim:1});
    m.box(12.6,17-low,25,stone,0,low,-19.5,{trim:1});m.roof(25,1.2,13,"#b9ab90",0,17,-18.5,{ry:Math.PI/2,trim:3,under:worn});
    m.box(36,16-low,12,stone,-1.4,low,-37.3,{trim:1});m.roof(36,1.5,12.6,"#cfc6b2",-1.4,16,-37.3,{trim:3,under:worn});
    m.box(12,15.4-low,14,stone,-1,low,-46.5,{trim:1});
    for(const [w,d,x,z,y] of [[33.2,24.4,0,-14.6,12.6],[38.4,29,-2.6,-39.5,13.8],[15.6,23.5,24.2,-42.25,14.4]]) {
      m.box(w+.7,.3,d+.7,pale,x,y-.9,z,{trim:3});m.box(w+1.1,.28,d+1.1,worn,x,y-.6,z,{trim:3});m.box(w+.1,.7,d+.1,stone,x,y-.1,z,{trim:3});
    }
    // Red cupolas in the bays of the aisles.
    const cupola=(x,z,r,y=12.9)=>{
      const n=near?12:7;
      m.cyl(r+.14,r+.1,.9,n,pale,x,y,z,{glow:24});
      let p=r,h=y+.9;
      for(const [q,e] of [[.93,.55],[.7,1.1],[.35,1.45],[.06,1.58]]) { const to=y+.9+e*r*.95; m.cyl(p,r*q,to-h,n,red,x,h,z,{glow:24,cap:false});p=r*q;h=to; }
      if(near) m.cyl(.1,.16,.4,6,pale,x,h-.05,z,{glow:24});
    };
    for(const e of both) for(let i=0;i<4;i++) { cupola(e*9.7,-12.6-i*5.5,1.75);cupola(e*14.1,-12.4-i*5.5,1); }
    cupola(10,-47.5,1.9,14);cupola(-9.2,-47.7,1.7,14);
    dome(m,near);
    // Long sides: pilasters, high round-headed windows and a side door.
    for(const s of both) {
      const x=s*16.6, ry=s*Math.PI/2;
      for(let i=0;i<4;i++) {
        const z=-7.4-i*5.4;
        m.box(.4,12,.95,pale,x+s*.08,0,z+2.7,{trim:3});
        arch(m,1.7,3.4,x+s*.02,7,z,ry,glass,near,pale);
        if(i===1) { m.pane(1.9,3.4,wood,x+s*.05,0,z,{ry,trim:2});m.box(.5,.3,3,pale,x+s*.2,3.6,z,{trim:3}); }
        else if(near) m.pane(1.1,1.5,shade,x+s*.05,2.6,z,{ry,trim:3});
      }
    }
    for(const z of [-29,-35.6,-42.2,-48.8]) arch(m,1.6,3,-21.82,7,z,-Math.PI/2,glass,near,pale);
    // The convent: three rows of windows with shutters, the lowest under arches.
    const face=(at,ry,n,step)=>{
      for(let i=0;i<n;i++) {
        const [x,z]=at((i-(n-1)/2)*step);
        arch(m,1.25,1.9,x,1.2,z,ry,shade,near,pale);
        for(const y of [5.3,9.3]) {
          m.pane(1.2,2,i%4===2?"#8a8d80":"#b9a27c",x+Math.sin(ry)*.04,y,z+Math.cos(ry)*.04,{ry,trim:2});
          if(near) { m.box(1.7,.16,.3,pale,x+Math.sin(ry)*.1,y-.16,z+Math.cos(ry)*.1,{ry,trim:3});m.box(1.7,.2,.36,pale,x+Math.sin(ry)*.1,y+2.05,z+Math.cos(ry)*.1,{ry,trim:3}); }
        }
      }
    };
    face(u=>[24.6+u,-30.48],0,5,2.95);face(u=>[32.02,-42.2+u],Math.PI/2,7,3.2);face(u=>[u,-54.02],Math.PI,13,3.6);
    for(const y of [4,8]) { m.box(15.7,.24,23.7,pale,24.2,y,-42.25,{trim:3}); }
  }
  function draw(f,m,near) {
    if(f.site!=="stPublius") return false;
    const o=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(X,ground(),Z,RY);
    body(m,near);front(m,near);
    for(const s of both) tower(m,s,near);
    m.at(...o);
    return true;
  }
  const roof=f=>f.site==="stPublius"?ground()+13:undefined;
  function build() {
    const y=ground();
    // The porch: its floor, its columns, and a step in front of it.
    W3D.plat(...world(0,1.1),20.4,5.4,RY,y+.1);
    for(const x of [-8.8,-2.95,2.95,8.8]) W3D.round(...world(x,2.75),1.02,15,y);
    for(const s of both) W3D.block(...world(s*14,0),7.6,7.6,RY,y+10,y+34);
    W3D.block(...world(0,-1.4),20.4,10.4,RY,y+15.8,y+23,false);
    for(const x of [-5,5]) W3D.lamp(...world(x,1).toSpliced(1,0,y+5.4),11,"#ffcf90",.9);
  }
  return {prepare,draw,roof,build,world,ground,RY};
})();
