// Mercury's two squares, the shops and the hotel around them, and the towers
// at the roundabout, as they stood in 2026. Plan coordinates are metres from
// (40600,19500) and come from OpenStreetMap. Heights come from photographs.
"use strict";
const mercury=(()=>{
  const X=40600,Z=19500, both=[-1,1];
  const white="#e8e4da",shade="#cfcac0",slab="#c9c2b4",glass="#22333b",deep="#121a1f",steel="#8d9499",clear="#a9bfc6";
  const LOW_Y=26.75, HIGH_Y=30.5;   // the two squares
  const square=[[34.8,136.1],[27.8,139.5],[23.5,144],[20.1,144.9],[17,146.6],[19.7,157.3],[13.6,174.3],[29,182.5],[45.2,172.2],[44.9,169.9]];
  const upper=[[29,182.5],[13.6,174.3],[-1,171.7],[-6.8,182.3],[-8.9,186.2],[-3.7,196.5],[1.3,201.6],[5.5,205.2],[39.2,209.4]];
  const mall=[[-8.9,186.2],[-17.6,168.7],[-5.5,156],[5.1,144.7],[14.9,134.4],[20.1,144.9],[17,146.6],[19.7,157.3],[13.6,174.3],[-1,171.7],[-6.8,182.3]];
  const shops=[[5.5,205.2],[39.2,209.4],[29,182.5],[49.4,169.6],[69.1,237.9],[9.1,233.3],[2.7,231.7]];
  const hotel=[[5.5,205.2],[-3.7,196.5],[-8.9,186.2],[-17.6,168.7],[-24.4,162.3],[-37.8,175.8],[-28.6,206.8],[-24.9,212.9],[-22.5,217],[-14.9,223.6],[-7.2,228.4],[2.7,231.7]];
  const suites=[[-1.9,204.4],[-17.5,178.8],[-32.1,187.6],[-16.5,213.2]];
  const vita=[[67.2,192],[77.9,192],[85.4,218.3],[77,218]];
  const plots=[["low",square,LOW_Y,8],["mall",mall,HIGH_Y,8],["high",upper,HIGH_Y,8],["shops",shops,57.2,8],["hotel",hotel,47.2,4],["suites",suites,99.6,4],["vita",vita,56.4,4]];

  // The map layer in the game still held the houses cleared for Mercury.
  const at=(f,x,z)=>Math.abs(f.x0-X-x)<.06 && Math.abs(f.z0-Z-z)<.06;
  function prepare(f) {
    if(f.type>=100 || f.x0<X-140 || f.x0>X+90 || f.z0<Z+90 || f.z0>Z+290) return true;
    if(at(f,-37.8,162.3) || at(f,2.7,169.6) || at(f,-17.6,134.4) || at(f,16,196.5)) return false;
    if(at(f,-42.1,108.6)) { f.mer="exchange"; f.top=50.4; f.val=24; }
    if(at(f,-103.4,246.2)) { f.mer="pender"; f.top=86.5; f.val=58; }
    if(at(f,-66.8,248.5)) { f.mer="block16"; f.top=65.5; f.val=37; }
    if(at(f,-78.9,244.4) || at(f,-86.7,242)) { f.mer="deck";f.top=33.4;f.val=5; }
    return true;
  }
  function lots(row) {
    plots.forEach(([mer,p,top,type],i)=>{
      const pts=p.map(([x,z])=>[X+x,Z+z]),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
      row.push({id:4300+i,mer,pts,type,top,val:top-26,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
    });
  }

  // ---------- outlines with rounded corners ----------
  // Every loop runs so that its outside is on the left of a walker looking
  // down on the map with z to the south: walls made from it face outwards.
  function loop(points,radius,off=0,steps=4) {
    let p=points;
    if(p.reduce((a,[x,z],i)=>{const [c,d]=p[(i+1)%p.length];return a+x*d-z*c;},0)>0) p=p.slice().reverse();
    const n=p.length,edge=i=>{
      const [a,b]=p[i],[c,d]=p[(i+1)%n],l=Math.hypot(c-a,d-b),u=(c-a)/l,v=(d-b)/l;
      return [a-v*off,b+u*off,u,v,l];
    };
    const out=[];
    for(let i=0;i<n;i++) {
      const e=edge((i+n-1)%n),f=edge(i),k=e[2]*f[3]-e[3]*f[2];
      let x=f[0],z=f[1];
      if(Math.abs(k)>.05) { const t=((f[0]-e[0])*f[3]-(f[1]-e[1])*f[2])/k; x=e[0]+e[2]*t;z=e[1]+e[3]*t; }
      const r=Math.min(radius,e[4]*.45,f[4]*.45);
      for(let j=0;j<=steps;j++) {
        const t=j/steps,s=1-t,a=-r*s*s,b=r*t*t;
        out.push([x+e[2]*a+f[2]*b,z+e[3]*a+f[3]*b]);
      }
    }
    return out;
  }
  // Join two loops of equal length. Rising: an outside wall. Level and
  // widening: a ceiling. Level and narrowing: a floor.
  function ring(m,A,B,ya,yb,col,tag=0,only) {
    const n=A.length,k=m.n,rgb=rgbOf(col);
    m.room(2*n,6*n);
    for(const [L,y] of [[A,ya],[B,yb]]) for(const [x,z] of L) m.v(x,y,z,...rgb,tag);
    for(let i=0;i<n;i++) {
      if(only && !only(i)) continue;
      const j=(i+1)%n;
      m.t(k+i,k+j,k+n+j);m.t(k+i,k+n+j,k+n+i);
    }
  }
  function flat(m,points,y,col,tag=0) {
    let p=points;
    if(p.reduce((a,[x,z],i)=>{const [c,d]=p[(i+1)%p.length];return a+x*d-z*c;},0)>0) p=p.slice().reverse();
    const k=m.n,rgb=rgbOf(col),faces=THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    m.room(p.length,faces.length*3);
    for(const [x,z] of p) m.v(x,y,z,...rgb,tag);
    for(const [a,b,c] of faces) {
      const [q,r,s]=[p[a],p[b],p[c]],turned=(r[0]-q[0])*(s[1]-q[1])-(r[1]-q[1])*(s[0]-q[0])>0;
      m.t(k+a,k+(turned?c:b),k+(turned?b:c));
    }
  }
  // Equal chords round a loop, each with the turn that faces it outwards.
  function chords(L,pitch) {
    const len=L.map(([x,z],i)=>{const [a,b]=L[(i+1)%L.length];return Math.hypot(a-x,b-z);}),total=len.reduce((a,b)=>a+b,0);
    const n=Math.max(3,Math.round(total/pitch)),pts=[];
    for(let k=0,i=0,run=0;k<n;k++) {
      const s=total*k/n;
      while(run+len[i]<s && i<L.length-1) run+=len[i++];
      const t=len[i]?(s-run)/len[i]:0,[x,z]=L[i],[a,b]=L[(i+1)%L.length];
      pts.push([lerp(x,a,t),lerp(z,b,t)]);
    }
    return pts.map(([x,z],i)=>{const [a,b]=pts[(i+1)%n];return {x:(x+a)/2,z:(z+b)/2,w:Math.hypot(a-x,b-z),ry:Math.atan2(z-b,a-x),a:[x,z]};});
  }
  const tints=["#24363f","#2c414b","#1c2c35","#31474f"];
  function glazing(m,L,y,h,pitch,near,{lit=.12,rows=1,frame="#1c2226",colours=tints,seed=1}={}) {
    ring(m,L,L,y,y+h,deep,2);
    const list=chords(L,pitch);
    list.forEach((c,i)=>{
      const nx=Math.sin(c.ry)*.05,nz=Math.cos(c.ry)*.05;
      for(let j=0;j<rows;j++) {
        const on=hash2(seed+i,j+7)<lit;
        m.pane(c.w-.07,h/rows-.08,on?["#8f7a58","#7a6a52","#a18a64"][i%3]:colours[(i*7+j*3+seed)%4],c.x+nx,y+j*h/rows+.04,c.z+nz,{ry:c.ry,glow:2});
      }
      if(near) m.box(.07,h,.12,frame,c.a[0]+nx,y,c.a[1]+nz,{ry:c.ry});
    });
    if(near) for(let j=1;j<rows;j++) for(const c of list) m.box(c.w,.06,.12,frame,c.x,y+j*h/rows-.03,c.z,{ry:c.ry});
  }
  // Open joints between the moulded panels.
  function joints(m,L,y,h,pitch=3.1) { for(const c of chords(L,pitch)) m.box(.022,h,.03,"#8e8a82",c.a[0],y,c.a[1],{ry:c.ry}); }
  // One balcony floor: a white edge leaning out, its ceiling and floor, a
  // glass guard and the dark rooms behind.
  function balcony(m,p,r,y,h,out,near,{inset=1.5,deepEdge=.95,seed=1,fins=0}={}) {
    const s=near?5:2,o=loop(p,r,out,s),low=loop(p,r,out-.36,s),back=loop(p,Math.max(.6,r-1),-inset,s);
    ring(m,low,o,y-deepEdge+.16,y+.16,white);
    ring(m,back,low,y-deepEdge+.16,y-deepEdge+.16,shade);
    ring(m,o,back,y+.16,y+.16,slab,24);
    if(h<=0) return;
    glazing(m,back,y+.16,h-deepEdge,near?2.1:4.2,false,{seed,lit:.1});
    if(!near) return;
    joints(m,loop(p,r,out-.1,s),y-deepEdge+.35,deepEdge-.22);
    const g=loop(p,r,out-.12,s);
    ring(m,g,g,y+.16,y+1.2,clear,2);
    for(const c of chords(g,2.4)) m.box(c.w,.04,.05,"#dfe3e3",c.x,y+1.2,c.z,{ry:c.ry});
    if(fins) for(const c of chords(loop(p,r,(out-inset)/2,s),fins)) m.box(.07,h-deepEdge,out+inset-.7,"#b9cccb",c.a[0],y+.16,c.a[1],{ry:c.ry});
  }

  // ---------- raised letters, drawn as strokes on a 4 by 6 grid ----------
  const strokes={A:[[0,0,2,6],[2,6,4,0],[.7,2,3.3,2]],B:[[0,0,0,6],[0,6,3,6],[3,6,3.6,4.6],[3.6,4.6,2.8,3.2],[0,3.2,2.8,3.2],[2.8,3.2,4,1.6],[4,1.6,3,0],[3,0,0,0]],
    C:[[4,5.2,2.8,6],[2.8,6,1,6],[1,6,0,4.6],[0,4.6,0,1.4],[0,1.4,1,0],[1,0,2.8,0],[2.8,0,4,.8]],E:[[0,0,0,6],[0,6,3.6,6],[0,3.1,3,3.1],[0,0,3.6,0]],
    I:[[1,0,1,6]],K:[[0,0,0,6],[0,2.6,3.8,6],[1.2,3.4,4,0]],L:[[0,0,0,6],[0,0,3.4,0]],M:[[0,0,0,6],[0,6,2,2.4],[2,2.4,4,6],[4,6,4,0]],N:[[0,0,0,6],[0,6,4,0],[4,0,4,6]],
    O:[[1.2,6,2.8,6],[2.8,6,4,4.5],[4,4.5,4,1.5],[4,1.5,2.8,0],[2.8,0,1.2,0],[1.2,0,0,1.5],[0,1.5,0,4.5],[0,4.5,1.2,6]],P:[[0,0,0,6],[0,6,3,6],[3,6,4,4.6],[4,4.6,3,3],[3,3,0,3]],
    R:[[0,0,0,6],[0,6,3,6],[3,6,4,4.6],[4,4.6,3,3],[3,3,0,3],[1.8,3,4,0]],S:[[4,5.2,3,6],[3,6,1,6],[1,6,0,4.7],[0,4.7,1,3.3],[1,3.3,3,2.8],[3,2.8,4,1.4],[4,1.4,3,0],[3,0,1,0],[1,0,0,.8]],
    T:[[0,6,4,6],[2,6,2,0]],U:[[0,6,0,1.4],[0,1.4,1.1,0],[1.1,0,2.9,0],[2.9,0,4,1.4],[4,1.4,4,6]],V:[[0,6,2,0],[2,0,4,6]],W:[[0,6,1,0],[1,0,2,4.4],[2,4.4,3,0],[3,0,4,6]],X:[[0,0,4,6],[0,6,4,0]],Y:[[0,6,2,3],[2,3,4,6],[2,3,2,0]]};
  function letters(m,word,h,col,x,y,z,glow=0) {
    const k=h/6,gap=5.4*k,wide=word.length*gap-1.4*k;
    [...word].forEach((c,i)=>{ for(const [a,b,d,e] of strokes[c]||[]) { const u=x-wide/2+i*gap;m.beam([u+a*k,y+b*k,z],[u+d*k,y+e*k,z],h*.055,col,{glow}); } });
  }
  // Work in the plane of the wall from a to b, seen from outside.
  function wall(m,a,b,t,y,out,draw) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;
    m.at(X+lerp(a[0],b[0],t)-v*out,y,Z+lerp(a[1],b[1],t)+u*out,Math.atan2(-v,u));
    draw(m,l);
    m.at(X,0,Z,0);
  }

  // ---------- buildings ----------
  function services(m,x,z,y,ry,near) {
    const c=Math.cos(ry),s=Math.sin(ry);
    for(let i=0;i<(near?7:3);i++) {
      const u=(i%4-1.5)*4.4,v=(i>3?2.6:-2.6);
      m.box(3.1,1.5+.5*hash2(i,3),2,["#b9bcbb","#a7abab","#c8c8c2"][i%3],x+c*u+s*v,y,z-s*u+c*v,{ry});
      if(near) m.cyl(.62,.62,.12,10,"#54595b",x+c*u+s*v,y+1.9,z-s*u+c*v);
    }
  }
  function drawShops(m,near) {
    const s=near?5:2,line=loop(shops,5.5,0,s);
    glazing(m,loop(shops,4,-.7,s),23.6,6.6,near?2.5:5,near,{rows:2,lit:.4,frame:"#0f1214",colours:["#3a474c","#455257","#323e42","#50595a"]});
    const lip=loop(shops,5.5,.35,s),under=loop(shops,4,-.7,s);
    ring(m,under,lip,30.1,30.3,shade);ring(m,lip,lip,30.3,30.95,white);ring(m,lip,line,30.95,31,white);
    // Two tall storeys of curved glass under a deep, rounded white band.
    glazing(m,line,31,7.3,near?1.9:3.8,near,{rows:2,lit:.22});
    const wide=loop(shops,6.4,1.15,s),mid=loop(shops,5.8,.5,s);
    ring(m,line,mid,38.2,38.3,shade);ring(m,mid,wide,38.3,39.05,white);if(near) joints(m,lip,30.3,.65);
    [1.15,.55,1.3,.5,1.1].forEach((out,i)=>balcony(m,shops,5.8,39.6+3.5*i,3.5,out,near,{seed:i*31+3,deepEdge:i?.8:.7}));
    balcony(m,shops,5.8,57.1,0,.9,near);
    const roof=loop(shops,5,-1.4,s);
    flat(m,roof,57.24,"#d2cec4",12);
    services(m,38,221,57.3,.1,near);services(m,43,191,57.3,-.32,near);
    // The white frame which carries on over the roof terrace.
    const frame=loop(shops,5.8,-1.2,s),inner=loop(shops,5.8,-1.75,s);
    ring(m,frame,frame,60.1,60.5,white);ring(m,frame,inner,60.5,60.5,white);ring(m,inner,frame,60.1,60.1,shade);
    for(const c of chords(inner,near?9:18)) m.box(.24,3,.24,white,c.a[0],57.2,c.a[1],{ry:c.ry});
    wall(m,[49.4,169.6],[29,182.5],.5,35.1,.22,m=>letters(m,"BARLOWES",1.3,"#f4f1e8",0,0,0,NIGHT));
    for(const [a,b,t,y,word,h] of [[[5.5,205.2],[39.2,209.4],.2,33.9,"BOSS",.8],[[39.2,209.4],[29,182.5],.5,33.9,"CALVIN KLEIN",.6],[[69.1,237.9],[49.4,169.6],.3,27.9,"MERCURY",.8]])
      wall(m,...(facing(a,b)?[a,b]:[b,a]),t,y,.32,m=>letters(m,word,h,"#f1eee6",0,0,0,NIGHT));
  }
  // Does the wall from a to b face away from the shops' own middle?
  const facing=(a,b)=>{const u=b[0]-a[0],v=b[1]-a[1];return -v*((a[0]+b[0])/2-44)+u*((a[1]+b[1])/2-212)>0;};
  function drawHotel(m,near) {
    const s=near?5:2,line=loop(hotel,4,0,s),edge=loop(hotel,4,.55,s),back=loop(hotel,3.4,-1.1,s);
    glazing(m,loop(hotel,3.4,-.5,s),24,6,near?2.6:5.2,near,{rows:2,lit:.35,colours:["#3a474c","#455257","#323e42","#50595a"]});
    ring(m,loop(hotel,3.4,-.5,s),line,30,30,shade);ring(m,line,line,30,30.6,white);ring(m,line,back,30.6,30.6,slab);
    glazing(m,back,30.6,3.6,near?2.6:5.2,near,{lit:.4});
    ring(m,back,edge,34.2,34.2,shade);ring(m,edge,edge,34.2,35.3,white);ring(m,edge,back,35.3,35.3,slab,24);
    // Three floors of rooms inside one rounded white frame.
    for(let i=0;i<3;i++) {
      const y=35.3+3.5*i;
      glazing(m,back,y,3.3,near?2.4:4.8,false,{seed:i*17+5,lit:.12});
      const f=loop(hotel,4,.05,s);
      if(i) { ring(m,back,f,y-.2,y-.2,"#59605f");ring(m,f,f,y-.2,y+.08,"#3a4144");ring(m,f,back,y+.08,y+.08,"#878b88"); }
      if(near) { ring(m,f,f,y+.1,y+1.1,clear,2);for(const c of chords(loop(hotel,4,-.45,s),4.8)) m.box(.12,3.4,1.1,"#4b5356",c.a[0],y,c.a[1],{ry:c.ry}); }
    }
    ring(m,back,edge,45.8,45.8,shade);ring(m,edge,edge,45.8,47.2,white);if(near) { joints(m,edge,45.8,1.4);joints(m,edge,34.2,1.1); }ring(m,edge,back,47.2,47.2,slab,24);
    const steps=s+1;
    ring(m,edge,edge,35.3,45.8,white,0,i=>i%steps!==s && [0,3,4,5,8].includes(Math.floor(i/steps)));
    flat(m,back,47.22,"#bdb6a8",12);
    if(near) for(let i=0;i<26;i++) { const c=chords(loop(hotel,3.4,-2.2,3),5.4)[i];if(c) m.blob(.8,.55,.8,i%2?"#56713a":"#6c8547",c.x,47.7,c.z,{glow:6}); }
    wall(m,[-28.6,206.8],[-14.9,223.6],.5,28.2,.4,(m,l)=>{
      m.box(9,.3,3.4,white,0,1.6,1.7,{trim:3});letters(m,"ME",1.2,"#f5f2ea",0,2.7,3.3,NIGHT);for(const e of both) m.box(.07,.85,.07,"#c9c5bc",e*.5,1.88,3.3);
    });
  }
  function drawSuites(m,near) {
    const s=near?5:2,p=suites;
    // A framed glass box, an open garden floor, then thirteen floors alike.
    const box=loop(p,3,.2,s),edge=loop(p,4,1.1,s);
    glazing(m,box,47.2,6.3,near?2.2:4.4,near,{rows:2,lit:.1,colours:["#35566b","#3f647a","#2d4a5d","#47708a"]});
    ring(m,box,edge,53.5,53.5,shade);ring(m,edge,edge,53.5,54.6,white);ring(m,edge,box,54.6,54.6,slab,24);
    glazing(m,loop(p,3,-2.6,s),54.6,2.4,4,false,{lit:.3});
    for(let i=0;i<13;i++) balcony(m,p,5,57.7+3.2*i,3.2,1.55,near,{seed:i*13+2,fins:7.2,inset:.9});
    balcony(m,p,5,99.3,0,1.55,near);
    flat(m,loop(p,4,-.8,s),99.5,"#cfcabf",12);
    glazing(m,loop(p,3,-4,s),99.5,2.8,3,near,{lit:.5});flat(m,loop(p,3,-3.6,s),102.4,white);
    const g=loop(p,5,1.2,s),h=loop(p,5,.7,s);
    ring(m,g,g,99.4,100.7,clear,2);
    ring(m,g,g,103.1,103.5,white);ring(m,g,h,103.5,103.5,white);ring(m,h,g,103.1,103.1,shade);
    for(const c of chords(h,near?6:12)) m.box(.18,3.8,.18,white,c.a[0],99.4,c.a[1],{ry:c.ry});
  }
  function drawMall(m,near) {
    const s=3,line=loop(mall,1.2,-.9,s),edge=loop(mall,1.4,.25,s);
    glazing(m,line,25.4,4.4,near?2.4:4.8,near,{lit:.55,frame:"#101315",colours:["#3a474c","#455257","#323e42","#50595a"]});
    ring(m,line,edge,29.8,29.8,"#55585a");ring(m,edge,edge,29.8,HIGH_Y,"#b4b1a9",24);
    flat(m,edge,HIGH_Y,slab,24);
    if(!near) return;
    // The way in below the terrace, with its tall blue screen.
    const a=[19.7,157.3],b=[16.2,167];
    wall(m,b,a,.5,LOW_Y,-.75,(m,l)=>{
      m.pane(l-1.4,2.75,"#d8b57f",0,.05,.02,{glow:NIGHT,trim:5});
      for(let i=-2;i<=2;i++) m.box(.09,2.85,.14,"#101315",i*1.7,0,.06);
      m.box(l-1,.12,.3,"#101315",0,2.8,.06);
      m.box(1.5,2.9,.22,"#0e1013",2.9,0,.5);m.pane(1.3,2.65,"#2f73e6",2.9,.13,.63,{glow:ALWAYS});
      letters(m,"MERCURY",.42,"#f4f1e8",-.6,3.22,1.05,NIGHT);
    });
    m.box(3,3,2.7,"#edebe5",9.6,HIGH_Y,163.6,{ry:.34,trim:3});m.pane(1.1,2.1,"#59666b",10.9,HIGH_Y+.05,164.1,{ry:1.91,glow:2});
  }
  function inlay(m,poly,y,dx,dz,step,w,col,shift=0) {
    // Straight joints across a flat shape, cut to its outline.
    const l=Math.hypot(dx,dz),u=dx/l,v=dz/l,q=poly.map(([x,z])=>[x*u+z*v,-x*v+z*u]),lo=Math.min(...q.map(p=>p[1])),hi=Math.max(...q.map(p=>p[1]));
    const rgb=rgbOf(col);
    for(let k=Math.ceil((lo-shift)/step)*step+shift;k<hi;k+=step) {
      const hits=[];
      q.forEach(([a,b],i)=>{const [c,d]=q[(i+1)%q.length];if((b>k)!==(d>k)) hits.push(a+(c-a)*(k-b)/(d-b));});
      hits.sort((a,b)=>a-b);
      for(let i=0;i+1<hits.length;i+=2) {
        const f=m.n;m.room(4,6);
        for(const [a,e] of [[hits[i],-w],[hits[i],w],[hits[i+1],-w],[hits[i+1],w]]) m.v(a*u-(k+e)*v,y,a*v+(k+e)*u,...rgb,24);
        m.t(f,f+1,f+2);m.t(f+1,f+3,f+2);
      }
    }
  }
  const pavingTone="#c9c1b3";
  function drawSquare(m,near,poly,y) {
    ring(m,loop(poly,.01,0,1),loop(poly,.01,0,1),y-2.6,y,"#b9b2a4",24);
    flat(m,poly,y,pavingTone,24);
    if(!near) return;
    inlay(m,poly,y+.008,.2825,.9593,.62,.008,"#a39c8f");
    inlay(m,poly,y+.009,.9593,-.2825,1.24,.008,"#a39c8f",.3);
    inlay(m,poly,y+.012,.62,.78,6.2,.07,"#6d6962",1.7);inlay(m,poly,y+.013,.05,1,9.3,.07,"#6d6962",4);
  }
  // FIMBank's blue glass front with white frames, on Triq Elija Zammit.
  function drawExchange(m,near,f) {
    const p=f.pts.map(([x,z])=>[x-X,z-Z]),s=2,line=loop(p,.5,0,s),out=loop(p,.5,.35,s);
    glazing(m,line,18,32,near?1.8:3.6,false,{rows:9,lit:.05,colours:["#2f5f8d","#386c9c","#28527b","#4379a9"]});
    for(const y of [27.2,49.4]) { ring(m,line,out,y,y,shade);ring(m,out,out,y,y+1,"#e3e1da");ring(m,out,line,y+1,y+1,"#e3e1da"); }
    const list=chords(out,near?7.2:14.4);
    list.forEach((c,i)=>m.box(i%3?.34:1.3,22.4,.5,i%3?"#d9d7cf":"#dccdae",c.a[0],27.6,c.a[1],{ry:c.ry,trim:3}));
    flat(m,line,49.8,"#c9c3b6",12);services(m,-24,129,49.9,.9,near);
  }
  // The sixteen-floor Pendergardens tower: dark glass, white uprights.
  function drawPender(m,near,f,floors,base,round) {
    const p=f.pts.map(([x,z])=>[x-X,z-Z]),s=near?4:2,h=(f.top-base)/floors;
    if(round) {
      glazing(m,loop(p,3,-.3,s),base-3,5.4,near?2.8:5.6,near,{lit:.35});
      for(let i=1;i<floors;i++) balcony(m,p,5,base+i*h,h,1,near,{seed:i*19+4,inset:.8,deepEdge:.8});
      balcony(m,p,5,f.top-.2,0,1,near);flat(m,loop(p,4,-.7,s),f.top,"#cfcabf",12);
      services(m,-51,267,f.top,.7,near);return;
    }
    const line=loop(p,1,0,s),out=loop(p,1,.7,s);
    glazing(m,line,base-3,f.top-base+3,near?2.3:4.6,false,{rows:floors+1,lit:.08,colours:["#26384a","#2e4459","#1f303f","#365067"]});
    for(let i=1;i<=floors;i++) {
      const y=base+i*h-.4;
      ring(m,line,out,y,y,shade);ring(m,out,out,y,y+.32,i%8?"#c8cbca":white);ring(m,out,line,y+.32,y+.32,slab,24);
      if(near && i<floors) ring(m,out,out,y+.4,y+1.35,clear,2);
    }
    for(const c of chords(out,near?8.2:16.4)) m.box(.75,f.top-base+1.6,.8,white,c.a[0],base,c.a[1],{ry:c.ry,trim:3});
    flat(m,line,f.top,"#cfcabf",12);services(m,-86,260,f.top,.05,near);
  }
  // The low glazed ring of shops and ramps round the foot of the towers.
  function drawDeck(m,near,f) {
    const p=f.pts.map(([x,z])=>[x-X,z-Z]),line=loop(p,.4,-.12,1),out=loop(p,.4,.1,1);
    glazing(m,line,26,6.4,near?2.4:4.8,near,{lit:.4,colours:["#3a474c","#455257","#323e42","#50595a"]});
    ring(m,line,out,32.4,32.4,shade);ring(m,out,out,32.4,33.4,white);flat(m,out,33.4,"#cfcabf",12);
  }
  function drawVita(m,near) {
    const [a,b,c,d]=vita,w=26.6,floors=9,h=3.3;
    const sides=[[b,a,0],[a,d,1],[d,c,0],[c,b,2]];
    for(const [p,q,kind] of sides) wall(m,p,q,.5,24.4,0,(m,l)=>{
      m.box(l,32,.2,"#e6e3dc",0,0,-.1,{trim:3});
      if(!kind) return;
      const n=Math.round(l/3.5),k=l/n;
      for(let j=0;j<floors;j++) {
        const y=3.4+j*h;
        for(let i=0;i<n;i++) {
          const u=(i-(n-1)/2)*k;
          m.pane(k-.9,2.35,hash2(i,j+3)<.15?"#d2ab72":"#33434c",u,y+.12,.03,{trim:5,glow:hash2(i,j+3)<.15?NIGHT:0});
          if(kind===1) {
            m.box(k-.3,.18,1.15,"#d9d5cc",u,y-.1,.55,{trim:3});
            if(near) { m.box(k-.4,.98,.04,clear,u,y+.1,1.08,{glow:2});m.box(k-.4,.05,.06,"#3a4044",u,y+1.08,1.08); }
          }
        }
      }
      if(kind===1) {
        for(let i=0;i<n;i++) { const u=(i-(n-1)/2)*k;m.pane(k-.7,2.5,i%3?"#5d6a6c":"#8b795b",u,.25,.04,{glow:2});m.box(.12,2.5,.12,"#3a4044",u,.25,.06); }
        m.box(l,.28,1.1,"#d9d5cc",0,2.95,.55,{trim:3});letters(m,"VITA",.6,"#f4f1e8",0,3.45,1.2,NIGHT);
      }
    });
    flat(m,vita,56.4,"#c9bfae",12);
    m.box(4.2,.12,15,"#e4e0d8",76.6,56.4,204.6,{ry:.36});m.box(3.5,.06,14.2,"#49b9cf",76.6,56.5,204.6,{ry:.36,glow:4});
    for(let i=0;i<6;i++) { m.box(.7,.3,1.9,"#f1eee7",73.2+i*.95,56.4,196.6+i*2.5,{ry:.36});if(near) { m.cyl(.03,.03,2.2,5,steel,74+i*.95,56.4,197.9+i*2.5);m.cyl(1.1,.05,.35,8,"#f1ecdf",74+i*.95,58.5,197.9+i*2.5); } }
    for(const [p,q] of sides) wall(m,p,q,.5,56.4,-.1,(m,l)=>m.box(l,1.1,.05,clear,0,0,0,{glow:2}));
  }
  function draw(f,m,near) {
    if(!f.mer) return false;
    const before=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(X,0,Z,0);
    ({low:()=>drawSquare(m,near,square,LOW_Y),high:()=>drawSquare(m,near,upper,HIGH_Y),mall:()=>drawMall(m,near),shops:()=>drawShops(m,near),
      hotel:()=>drawHotel(m,near),suites:()=>drawSuites(m,near),vita:()=>drawVita(m,near),exchange:()=>drawExchange(m,near,f),
      deck:()=>drawDeck(m,near,f),pender:()=>drawPender(m,near,f,16,28.4),block16:()=>drawPender(m,near,f,11,28.2,true)})[f.mer]();
    m.at(...before);
    return true;
  }

  // ---------- steps, furniture and trees ----------
  const step=(a,b,out0,out1,top,col)=>{
    // A tread along the edge a-b, lying out0 to out1 metres outside it.
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l,o=(out0+out1)/2,ry=Math.atan2(-v,u);
    const x=X+(a[0]+b[0])/2-v*o,z=Z+(a[1]+b[1])/2+u*o,d=out1-out0;
    W3D.plat(x,z,l,d+.04,ry,top);
    return {x,z,l,d,ry,top,col};
  };
  function flight(treads) {
    const o=treads[treads.length>>1];
    const lay=()=>m=>treads.forEach((t,i)=>{
      const x=t.x-o.x,z=t.z-o.z;
// Warm light from the sunny paving reaches the risers, so their
      // stone is a cooler grey than the treads.
      m.box(t.l,.77,t.d+.02,i%2?"#bcc3c9":"#b5bdc4",x,t.top-.8,z,{ry:t.ry,shade:1});
      m.box(t.l,.03,t.d+.04,i%2?"#ddd6c9":"#d6cfc1",x,t.top-.03,z,{ry:t.ry,shade:.9});
    });
    W3D.put(o.x,o.z,lay(),lay(),{y:0});
  }
  // An olive in one of the tall grey egg-shaped pots.
  function olive(x,z,s,seed) {
    W3D.put(X+x,Z+z,(m,near=true)=>{
      const n=near?18:9,prof=[[.5,0],[.82,.45],[.95,.95],[.88,1.4],[.66,1.72]];
      for(let i=1;i<prof.length;i++) m.cyl(prof[i-1][0]*s,prof[i][0]*s,(prof[i][1]-prof[i-1][1])*s,n,"#7b8186",0,prof[i-1][1]*s-.05,0,{cap:i===4});
      m.cyl(.58*s,.58*s,.04,n,"#4a3d30",0,1.7*s,0);
      const y=1.7*s,tips=[];
      for(let i=0;i<4;i++) {
        const a=i*1.7+seed,mid=[.16*Math.cos(a),y+.7,.16*Math.sin(a)],tip=[.75*Math.cos(a),y+1.5+.3*hash2(i,seed),.75*Math.sin(a)];
        m.beam([.05*Math.cos(a),y-.05,.05*Math.sin(a)],mid,.06,"#6d6152");m.beam(mid,tip,.035,"#6d6152");tips.push(tip);
      }
      tips.concat([[0,y+1.9,0]]).forEach((t,i)=>m.blob(.72,.52,.72,i%2?"#77865a":"#8a9668",t[0],t[1]+.1,t[2],{rough:.3,glow:6}));
    },m=>{ m.cyl(.6*s,.85*s,1.7*s,8,"#7b8186");m.blob(1.2,.8,1.2,"#7f8d60",0,1.7*s+1.6,0,{glow:6}); });
    W3D.round(X+x,Z+z,.92*s,2);
  }
  // One of Zack Ritchie's bronzes: a cheerful figure with a fan of arms.
  function bronze(x,z,ry) {
    W3D.put(X+x,Z+z,m=>{
      const c="#33271f",d="#403127";
      m.box(1.7,.12,1.5,"#6d6962",0,0,0,{trim:3});
      for(const e of both) { m.blob(.24,.14,.36,c,e*.3,.24,.1,{rough:0});m.beam([e*.26,.24,0],[e*.17,1.02,0],.085,d); }
      m.blob(.36,.46,.3,c,0,1.36,0,{rough:0});m.blob(.4,.36,.34,d,0,2.02,.03,{rough:0});m.blob(.1,.08,.1,c,0,2,.38,{rough:0});
      for(const e of both) for(let i=0;i<4;i++) {
        const a=-.35+i*.52,r=.78+.12*(i%2),to=[e*(.24+r*Math.cos(a)),1.5+r*Math.sin(a)+i*.16,.05];
        m.beam([e*.2,1.5+i*.07,0],to,.06,d);m.blob(.2,.2,.18,i%2?c:d,...to,{rough:0});
      }
    },m=>{ m.blob(.7,1,.4,"#33271f",0,1.4,0,{rough:0}); },{ry,y:LOW_Y});
    W3D.round(X+x,Z+z,.75,2.4,LOW_Y);
  }
  function guard(a,b,y) {
    // A glass balustrade, solid to walkers.
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(a[1]-b[1],b[0]-a[0]),x=X+(a[0]+b[0])/2,z=Z+(a[1]+b[1])/2,n=Math.ceil(l/1.6);
    W3D.put(x,z,m=>{
      m.box(l,1.02,.03,clear,0,.06,0,{glow:2});m.box(l,.05,.07,"#d9dcdb",0,1.08,0);m.box(l,.1,.12,"#8f9391",0,0,0);
      for(let i=1;i<n;i++) m.box(.02,1,.045,"#dfe3e3",(i/n-.5)*l,.08,0);
    },m=>m.box(l,1.1,.05,clear,0,0,0,{glow:2}),{ry,y});
    W3D.block(x,z,l,.16,ry,y-.2,y+1.2,false);
  }
  function build(row) {
    lots(row);
    // Long steps from St George's Road. The road falls to the south, so
    // more of them show at that end.
    const front=[];
    for(let k=1;k<=7;k++) front.push(step([44.9,169.9],[34.8-.02*k,136.1-.1*k],.38*(k-1),.38*k,LOW_Y-.15*k));
    flight(front);
    for(const [a,b] of [[[34.8,136.1],[27.8,139.5]],[[27.8,139.5],[23.5,144]]]) {
      const side=[];
      for(let k=1;k<=5;k++) {
        const l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=.38*k/l*.55;
        side.push(step([a[0]-(b[0]-a[0])*e,a[1]-(b[1]-a[1])*e],[b[0]+(b[0]-a[0])*e*.4,b[1]+(b[1]-a[1])*e*.4],.38*(k-1),.38*k,LOW_Y-.15*k));
      }
      flight(side);
    }
    // The broad flight up to the terrace. It widens towards the shop front.
    const a=[13.6,174.3],b=[29,182.5],l=Math.hypot(15.4,8.2),t=[15.4/l,8.2/l],up=[];
    for(let k=1;k<=24;k++) {
      const d=.34*k;
      up.push(step([b[0]+t[0]*(d*.55-.1),b[1]+t[1]*(d*.55-.1)],[a[0]-t[0]*(d*.14-.05),a[1]-t[1]*(d*.14-.05)],d-.34,d,HIGH_Y-.15*k));
    }
    for(let i=0;i<24;i+=8) flight(up.slice(i,i+8));
    for(const [p,q] of [[[14.9,134.4],[20.1,144.9]],[[20.1,144.9],[17,146.6]],[[17,146.6],[19.7,157.3]],[[19.7,157.3],[13.7,174]]]) guard(p,q,HIGH_Y);
    // Kerb line: white stone seats, then bollards with yellow bands.
    for(let i=0;i<11;i++) {
      const s=i/10,x=lerp(38.6,47.4,s),z=lerp(135.8,165.6,s),y=groundH(X+x,Z+z);
      W3D.put(X+x,Z+z,(m,near=true)=>{ m.cyl(.42,.42,.62,near?18:9,"#dcd8ce",0,-.06);m.cyl(.44,.44,.09,near?18:9,"#e6e3da",0,.56); },m=>m.cyl(.43,.43,.65,8,"#dcd8ce",0,-.06),{y});
      W3D.round(X+x,Z+z,.45,.7);
    }
    for(let i=0;i<17;i++) {
      const s=i/16,x=lerp(39.4,48.4,s),z=lerp(135.4,165.6,s);
      W3D.put(X+x,Z+z,(m,near=true)=>{ m.cyl(.055,.055,.98,near?9:5,"#23262a",0,-.04);for(const [y,c] of [[.62,"#e8e6de"],[.74,"#e0a32c"]]) m.cyl(.06,.06,.09,8,c,0,y,0,{cap:false});m.blob(.06,.06,.06,"#23262a",0,.95,0,{rough:0}); },null);
      W3D.round(X+x,Z+z,.09,1);
    }
    roundabout();
    olive(33.2,132.6,1.05,1);olive(30.7,134.6,.95,4);
    bronze(24.4,160.6,1.2);
    // Round benches and planting at the foot of the stair and above.
    for(const [x,z,r,y] of [[22.6,150.4,1.15,LOW_Y],[31.4,152.6,1.3,LOW_Y],[2.5,186.4,1.5,HIGH_Y],[16.4,190.6,1.6,HIGH_Y],[24.6,200.4,1.3,HIGH_Y]]) {
      W3D.put(X+x,Z+z,(m,near=true)=>{
        const n=near?22:10;
        m.cyl(r*.9,r,.44,n,"#dedad0",0,0,0);m.cyl(r*.68,r*.62,.36,n,"#bdb7aa",0,.44,0);m.cyl(r*.58,r*.58,.02,n,"#4a3d30",0,.8,0);
        for(let i=0;i<5;i++) m.blob(r*.34,r*.36,r*.34,i%2?"#5b7340":"#6f8650",r*.3*Math.cos(i*2.4),1,r*.3*Math.sin(i*2.4),{glow:6});
      },m=>{ m.cyl(r*.9,r,.44,8,"#dedad0");m.blob(r*.6,r*.5,r*.6,"#647b47",0,.95,0,{glow:6}); },{y});
      W3D.round(X+x,Z+z,r,1.3,y);
    }
    // Café tables on the terrace, under the hotel.
    for(let i=0;i<8;i++) {
      const x=[4,7.5,11,14.5,1.6,5,8.6,12.2][i],z=[193.6,194.4,195.2,196,197,198.2,199.4,200.4][i];
      W3D.put(X+x,Z+z,m=>{
        m.cyl(.04,.04,.72,6,"#26292b");m.cyl(.38,.38,.04,12,"#d8cdb8",0,.72);m.cyl(.24,.24,.02,10,"#26292b");
        for(const e of both) { m.box(.42,.06,.42,"#7c8a6a",e*.72,.42,0);m.box(.05,.42,.42,"#7c8a6a",e*.92,.46,0);for(const v of both) for(const u of both) m.cyl(.015,.015,.42,4,"#26292b",e*.72+u*.17,0,v*.17); }
      },null,{y:HIGH_Y,ry:.3+i*.4});
      W3D.round(X+x,Z+z,.5,.8,HIGH_Y);
    }
  }
  function roundabout() {
    // Low clipped planting on the island, behind a stone kerb.
    W3D.put(X-43,Z+226,(m,near=true)=>{
      const n=near?40:16;
      for(let i=0;i<n;i++) { const a=i*TAU/n;m.box(TAU*8.6/n+.03,.24,.34,"#cfc7b7",8.6*Math.cos(a),-.02,8.6*Math.sin(a),{ry:Math.PI/2-a,trim:3}); }
      for(let i=0;i<(near?30:10);i++) { const a=i*2.4,r=1.2+5.6*Math.sqrt(hash2(i,4));m.blob(.75+.4*hash2(i,1),.5,.75,["#5c7340","#73884d","#8a8f58","#4e6538"][i%4],r*Math.cos(a),.35,r*Math.sin(a),{glow:6}); }
    },m=>{ for(let i=0;i<14;i++) { const a=i*2.4,r=1.2+5.6*Math.sqrt(hash2(i,4));m.blob(1,.55,1,i%2?"#5c7340":"#73884d",r*Math.cos(a),.35,r*Math.sin(a),{glow:6}); } });
  }
  // Paved from kerb to wall on every block here: no verges.
  const blocks=[[[-45,128],[1,97],[20,86],[25,88],[27,94],[39.2,134],[72.3,233],[73.6,238.6],[68,240],[8,235],[-14,228],[-23,222],[-34,209],[-41,165]],
    [[38,91],[44,83],[102,90],[110,238],[81,238.5],[78,231],[53.8,160],[37.6,99]],
    [[114.6,91],[125,237.5],[151,236.5],[155,131],[156,96],[132,94],[117,89]],
    [[-161,212],[-45,128],[-41,165],[-34,208],[-45,208],[-58,212],[-65,220],[-151,222]],
    [[-30,232.4],[-3,238.3],[12,241.3],[76,246.2],[94,279],[-6,299],[-22,276],[-29,262],[-37,246]],
    [[-29,274],[-16,287],[-4,316],[5,348],[-95,389],[-121,305],[-157,276],[-184,242],[-170,233],[-92,231],[-66,232],[-56,241],[-43,247],[-36,251],[-31,260]]];
  function paving(g) {
    g.fillStyle="#ff0080";
    for(const p of blocks) { g.beginPath();for(const [x,z] of p) g.lineTo(X+x,Z+z);g.fill(); }
  }
  const inside=(poly,x,z)=>{
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
      const [a,b]=poly[i],[c,d]=poly[j];
      if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) hit=!hit;
    }
    return hit;
  };
  // Nothing generated here: no garden walls, street trees or parked cars.
  function open(x,z) {
    const u=x-X,v=z-Z;
    if(u<-70 || u>90 || v<94 || v>252) return false;
    return Math.hypot(u+43,v-226)<25 || inside(blocks[0],u,v) || inside(blocks[0],u-4.4,v+1.2);
  }
  return {prepare,build,draw,paving,open,squares:new Set(["low","high"])};
})();
