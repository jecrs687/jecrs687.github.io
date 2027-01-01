// Mercury's two squares, the shops and the hotel around them, and the towers
// at the roundabout, as they stood in 2026. Plan coordinates are metres from
// (40600,19500). Heights come from photographs. docs/MERCURY.md has the sources.
"use strict";
const mercury=(()=>{
  const X=40600,Z=19500, both=[-1,1];
  const white="#e8e4da",shade="#cfcac0",slab="#c9c2b4",deep="#121a1f",steel="#8d9499",clear="#a9bfc6";
  const LOW_Y=26.75, HIGH_Y=30.5;   // the two squares
  // From the ground-floor plan in the towers' design manual, laid over the 2018 aerial photo.
  const square=[[33,142],[31.3,148],[32.5,153.5],[35,161],[38.2,167],[41.5,171.6],[27,168.6],[20.5,172.6],[20,171.2],[13,171.6],[8,172.8],[0,176],[-8,179],[-10,179.2],[-13,178],[-14.5,178],
    [-17.5,175.5],[-28,166.5],[-31,158],[-30.5,152],[-17,145.3],[-8,137],[-4,133],[1.5,131],[5.2,140.6],[12,135.7],[20.6,146.6],[26.8,144],[27.9,142.2]];
  // The edge of the upper square, over the glass front of the mall, from the hotel to the broad stair.
  const brow=[[-14.5,178],[-13,178],[-10,179.2],[-8,179],[-4,177.6],[0,176],[4,174.3],[8,172.8],[13,171.6],[17,171.1],[20,171.2],[20.5,172.6]];
  const upper=[...brow,[30.2,180.2],[36,195.6],[23,204.4],[9,203.2],[4.6,203],[-10.3,192.6],[-12.6,188.5]];
  const shops=[[30.2,180.2],[46.1,169],[70,233],[66.5,232.5],[4.2,226.8],[9,203.2],[23,204.4],[36,195.6]];
  const hotel=[[-17.5,175.5],[-14.5,178],[-12.6,188.5],[-10.3,192.6],[4.6,203],[5,206],[.6,225],[-2,226],[-13,222.6],[-20.5,216.8],[-29,206],[-36,173],[-28,166.5]];
  const suites=[[2.7,211.9],[-12.9,186.3],[-27.5,195.1],[-11.9,220.7]];
  const vita=[[67.2,192],[77.9,192],[85.4,218.3],[77,218]];
  const plots=[["low",square,LOW_Y,8],["high",upper,HIGH_Y,8],["shops",shops,57.2,8],["hotel",hotel,47.2,4],["suites",suites,99.6,4],["vita",vita,56.4,4]];

  // The map layer in the game still held the houses cleared for Mercury.
  const at=(f,x,z)=>Math.abs(f.x0-X-x)<.06 && Math.abs(f.z0-Z-z)<.06;
  function prepare(f) {
    if(f.type>=100 || f.x0<X-140 || f.x0>X+90 || f.z0<Z+90 || f.z0>Z+290) return true;
    if(at(f,-37.8,162.3) || at(f,2.7,169.6) || at(f,-17.6,134.4) || at(f,16,196.5)) return false;
    if(at(f,-42.1,108.6)) { f.mer="exchange"; f.top=50.4; f.val=24; f.parapet=.6; }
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
  const corners=p=>p.reduce((a,[x,z],i)=>{const [c,d]=p[(i+1)%p.length];return a+x*d-z*c;},0)>0?p.slice().reverse():p;
  function loop(points,radius,off=0,steps=4) {
    const p=corners(points);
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
  function joints(m,L,y,h) { for(const c of chords(L,3.1)) m.box(.022,h,.03,"#8e8a82",c.a[0],y,c.a[1],{ry:c.ry}); }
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
    services(m,38,217,57.3,.1,near);services(m,46,190,57.3,-.32,near);
    // The white frame which carries on over the roof terrace.
    const frame=loop(shops,5.8,-1.2,s),inner=loop(shops,5.8,-1.75,s);
    ring(m,frame,frame,60.1,60.5,white);ring(m,frame,inner,60.5,60.5,white);ring(m,inner,frame,60.1,60.1,shade);
    for(const c of chords(inner,near?9:18)) m.box(.24,3,.24,white,c.a[0],57.2,c.a[1],{ry:c.ry});
    wall(m,[46.1,169],[30.2,180.2],.5,35.1,.22,m=>letters(m,"BARLOWES",1.3,"#f4f1e8",0,0,0,NIGHT));
    for(const [a,b,t,y,word,h] of [[[9,203.2],[23,204.4],.5,33.9,"BOSS",.8],[[36,195.6],[30.2,180.2],.5,33.9,"CALVIN KLEIN",.6],[[70,233],[46.1,169],.3,27.9,"MERCURY",.8]])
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
    // White posts close the frame at the corners in view of the squares and the streets.
    const steps=s+1,posts=new Set(corners(hotel).flatMap(([x,z],i)=>[-14.5,-10.3,4.6,.6,-20.5,-36].includes(x)?[i]:[]));
    ring(m,edge,edge,35.3,45.8,white,0,i=>i%steps!==s && posts.has(Math.floor(i/steps)));
    flat(m,back,47.22,"#bdb6a8",12);
    if(near) for(let i=0;i<26;i++) { const c=chords(loop(hotel,3.4,-2.2,3),5.4)[i];if(c) m.blob(.8,.55,.8,i%2?"#56713a":"#6c8547",c.x,47.7,c.z,{glow:6}); }
    wall(m,[-29,206],[-20.5,216.8],.5,28.2,.6,m=>{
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
  // The glass front of the mall under the brow of the upper square, with its tall blue screen.
  function drawMall(m,near) {
    for(let i=1;i+1<brow.length;i++) {
      // Seen from the lower square these walls run from east to west.
      const b=brow[i-1],a=brow[i],l=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.round(l/1.5));
      wall(m,b,a,.5,LOW_Y,0,m=>{
        const side=facesLow(b,a)?1:-1;
        m.box(l+.1,.75,.3,"#d9d5cb",0,HIGH_Y-LOW_Y-.75,side*-.15,{trim:3});
        m.box(l+.1,.08,1.1,"#4b4d4d",0,HIGH_Y-LOW_Y-.8,side*-.7);
        for(let j=0;j<n;j++) {
          const u=(j+.5)*l/n-l/2,lit=(i*3+j)%4===1;
          m.pane(l/n-.08,2.9,lit?"#c9a873":["#3a474c","#455257","#323e42"][(i+j)%3],u,0,side*-1,{ry:side<0?Math.PI:0,glow:lit?NIGHT:2});
          if(near) m.box(.08,2.9,.14,"#101315",u-l/n/2,0,side*-.96);
        }
      });
    }
    wall(m,[13,171.6],[8,172.8],.35,LOW_Y,0,m=>{
      const side=facesLow([13,171.6],[8,172.8])?1:-1;
      m.box(1.5,2.9,.22,"#0e1013",0,0,side*-.72);m.pane(1.3,2.65,"#2f73e6",0,.13,side*-.58,{ry:side<0?Math.PI:0,glow:ALWAYS});
    });
    // A white lift house, and the sunken three-sided pool in the paving.
    m.box(3,3,2.7,"#edebe5",13.6,HIGH_Y,176.3,{ry:.34,trim:3});m.pane(1.1,2.1,"#59666b",14.9,HIGH_Y+.05,176.8,{ry:1.91,glow:2});
    flat(m,[[1.3,180.2],[13.3,175.4],[8.8,191]],HIGH_Y+.035,"#efebe2",24);
    flat(m,[[2.2,180.5],[12.6,176.5],[8.6,189.2]],HIGH_Y+.05,"#3f8fb5",4);
  }
  // Does the wall from a to b look at the lower square?
  const facesLow=(a,b)=>inPoly(square,(a[0]+b[0])/2-(b[1]-a[1])/Math.hypot(b[0]-a[0],b[1]-a[1])*.4,(a[1]+b[1])/2+(b[0]-a[0])/Math.hypot(b[0]-a[0],b[1]-a[1])*.4);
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
  // Broad pale bands run from the legs of the tower in hooks across the square.
  const bands=[[[21.9,152.6],[26,157.5],[33,161],[36.4,166]],[[15,157.9],[19,163],[22,164],[28,161.4],[36,166]],[[8,163],[13,169],[15.5,169.3],[28,164.8],[38,169.6]],
    [[1.1,168],[5,172.3],[8.5,172.4],[13,171]],[[-5.8,173],[-3,176],[0,175.6]],[[11.6,136.4],[8.5,134.5]],[[4,141.6],[-1,136.5],[-3,134]],[[-3,146.6],[-8,141],[-9.5,139]],[[-10,151.7],[-16,146]],[[-16.9,156.7],[-23,150.5],[-26,150.5]],[[-24.5,162.4],[-28.5,160],[-30,157]]];
  function band(m,line,y,w,col) {
    // Rounded through its corners: each piece of the line is cut into short chords.
    const p=[line[0]];
    for(let i=1;i+1<line.length;i++) for(let j=0;j<=4;j++) {
      const t=j/4,r=1-t,a=line[i-1],b=line[i],c=line[i+1],q=k=>r*r*lerp(a[k],b[k],.55)+2*r*t*b[k]+t*t*lerp(b[k],c[k],.45);
      p.push([q(0),q(1)]);
    }
    p.push(line.at(-1));
    const k=m.n,rgb=rgbOf(col);
    m.room(2*p.length,6*p.length);
    p.forEach(([x,z],i)=>{
      const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l*w,v=(b[1]-a[1])/l*w;
      m.v(x+v,y,z-u,...rgb,24);m.v(x-v,y,z+u,...rgb,24);
      if(i) { const f=k+2*i;m.t(f-2,f-1,f);m.t(f-1,f+1,f); }
    });
  }
  function drawSquare(m,near,poly,y,deep=2.6) {
    ring(m,loop(poly,.01,0,1),loop(poly,.01,0,1),y-deep,y,"#b9b2a4",24);
    flat(m,poly,y,pavingTone,24);
    if(poly===square) for(const line of bands) { band(m,line,y+.016,.74,"#8f8a80");band(m,line,y+.02,.66,"#e6e1d6"); }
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
    flat(m,line,f.top-f.parapet,"#c9c3b6",12);services(m,-28,128,49.9,.6,near);
    // A pale terrace with a row of clipped trees towards the tower.
    flat(m,[[-38,146.5],[-15,139.3],[-8.6,130],[-9.6,126],[-17.5,134.5],[-38.6,142]],49.84,"#dfd8c9",24);
    for(let i=0;i<7;i++) { const t=i/6,x=lerp(-36,-11,t),z=lerp(144.3,131.5,t*t*.45+t*.55);m.cyl(.5,.42,.6,near?10:6,"#d6d0c4",x,49.84,z);m.blob(.85,.85,.85,i%2?"#56713a":"#647b47",x,51.1,z,{glow:6}); }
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
    const [a,b,c,d]=vita,floors=9,h=3.3;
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
    ({low:()=>drawSquare(m,near,square,LOW_Y),high:()=>{ drawSquare(m,near,upper,HIGH_Y,.7);drawMall(m,near); },shops:()=>drawShops(m,near),
      hotel:()=>drawHotel(m,near),suites:()=>drawSuites(m,near),vita:()=>drawVita(m,near),exchange:()=>drawExchange(m,near,f),
      deck:()=>drawDeck(m,near,f),pender:()=>drawPender(m,near,f,16,28.4),block16:()=>drawPender(m,near,f,11,28.2,true)})[f.mer]();
    m.at(...before);
    return true;
  }

  // ---------- steps, furniture and trees ----------
  // Steps of any shape: each row is the line of an edge, from the top one down, and `tops` the height of every tread between two rows.
  function terraces(rows,tops) {
    const O=rows[rows.length>>1][0];
    const draw=m=>tops.forEach((top,i)=>{
      const A=rows[i],B=rows[i+1],n=A.length,tone=rgbOf(i%2?"#ddd6c9":"#d6cfc1"),rise=rgbOf(i%2?"#bcc3c9":"#b5bdc4"),down=(tops[i+1]??top-.4)-.25;
      const k=m.n;
      m.room(6*n,24*n);
      for(const [L,y,c] of [[A,top,tone],[B,top,tone],[B,top,rise],[B,down,rise]]) for(const [x,z] of L) m.v(x-O[0],y,z-O[1],...c,24);
      for(let j=1;j<n;j++) {
        // Which way the row runs decides which side is up.
        const a=A[j-1],b=A[j],c=B[j-1],way=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0;
        const face=(p,q,r)=>way?m.t(p,q,r):m.t(p,r,q);
        for(const f of [k,k+2*n]) { face(f+j-1,f+j,f+n+j-1);face(f+j,f+n+j,f+n+j-1); }
      }
    });
    W3D.put(X+O[0],Z+O[1],draw,draw,{y:0});
    tops.forEach((top,i)=>{
      for(let j=1;j<rows[i].length;j++) {
        const [a,b,c,d]=[rows[i][j-1],rows[i][j],rows[i+1][j-1],rows[i+1][j]],p=[(a[0]+c[0])/2,(a[1]+c[1])/2],q=[(b[0]+d[0])/2,(b[1]+d[1])/2];
        const l=Math.hypot(q[0]-p[0],q[1]-p[1]),deep=(Math.hypot(a[0]-c[0],a[1]-c[1])+Math.hypot(b[0]-d[0],b[1]-d[1]))/2;
        W3D.plat(X+(p[0]+q[0])/2,Z+(p[1]+q[1])/2,l+.1,deep+.06,Math.atan2(p[1]-q[1],q[0]-p[0]),top);
      }
    });
  }
  const between=(A,B,n)=>Array.from({length:n+1},(_,k)=>A.map((p,i)=>[lerp(p[0],B[i][0],k/n),lerp(p[1],B[i][1],k/n)]));
  // An olive in one of the tall grey egg-shaped pots.
  function olive(x,z,s,seed) {
    W3D.put(X+x,Z+z,(m,near=true)=>{
      const n=near?18:9,prof=[[.5,0],[.82,.45],[.95,.95],[.88,1.4],[.66,1.72]];
      for(let i=1;i<prof.length;i++) m.cyl(prof[i-1][0]*s,prof[i][0]*s,(prof[i][1]-prof[i-1][1])*s,n,"#7b8186",0,prof[i-1][1]*s-.05,0,{cap:i===4});
      m.cyl(.58*s,.58*s,.04,n,"#4a3d30",0,1.7*s,0);
    },m=>m.cyl(.6*s,.85*s,1.7*s,8,"#7b8186"));
    maltaCanopy.plant("olive",X+x,Z+z,2.9*s,{y:groundH(X+x,Z+z)+1.7*s,seed});
    W3D.round(X+x,Z+z,.92*s,2);
  }
  // One of Zack Ritchie's bronzes: a cheerful figure with a fan of arms.
  function bronze(x,z,ry) {
    W3D.put(X+x,Z+z,m=>{
      const c="#46201c",d="#552822";
      m.box(1.7,.12,1.5,"#6d6962",0,0,0,{trim:3});
      for(const e of both) { m.blob(.24,.14,.36,c,e*.3,.24,.1,{rough:0});m.beam([e*.26,.24,0],[e*.17,1.02,0],.085,d); }
      m.blob(.36,.46,.3,c,0,1.36,0,{rough:0});m.blob(.4,.36,.34,d,0,2.02,.03,{rough:0});m.blob(.1,.08,.1,c,0,2,.38,{rough:0});
      for(const e of both) for(let i=0;i<4;i++) {
        const a=-.35+i*.52,r=.78+.12*(i%2),to=[e*(.24+r*Math.cos(a)),1.5+r*Math.sin(a)+i*.16,.05];
        m.beam([e*.2,1.5+i*.07,0],to,.06,d);m.blob(.2,.2,.18,i%2?c:d,...to,{rough:0});
      }
    },undefined,{ry,y:LOW_Y});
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
  // The white wall beside the broad stair, with its glass balustrade.
  function railing(a,b) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(a[1]-b[1],b[0]-a[0]),x=X+(a[0]+b[0])/2,z=Z+(a[1]+b[1])/2;
    const draw=m=>{
      const face=(y0,y1,o,col,tag)=>{
        // Both sides of a strip which goes down with the stair.
        for(const e of both) {
          const k=m.n,rgb=rgbOf(col);m.room(4,6);
          for(const [u,h,w] of [[-l/2,0,y0],[l/2,-3.75,y0],[l/2,-3.75,y1],[-l/2,0,y1]]) m.v(u,Math.max(LOW_Y-.1,HIGH_Y+h+w),e*o,...rgb,tag);
          if(e>0) { m.t(k,k+1,k+2);m.t(k,k+2,k+3); } else { m.t(k,k+2,k+1);m.t(k,k+3,k+2); }
        }
      };
      face(-4.5,.22,.16,"#e6e3da",24);face(.22,1.15,.02,clear,2);
      m.beam([-l/2,HIGH_Y+.2,0],[l/2,LOW_Y+.2,0],.16,"#efece4");m.beam([-l/2,HIGH_Y+1.17,0],[l/2,LOW_Y+1.17,0],.03,"#d9dcdb");
    };
    W3D.put(x,z,draw,draw,{ry,y:0});
    for(let i=0;i<5;i++) { const t=(i+.5)/5;W3D.block(X+lerp(a[0],b[0],t),Z+lerp(a[1],b[1],t),l/5,.34,ry,LOW_Y-.5,lerp(HIGH_Y,LOW_Y,t)+1.5,false); }
  }
  // Behind the tower: a long planter, and the low lift house with a planted roof.
  function planting() {
    const a=[-24.5,150.9],b=[-15.6,146.7],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(a[1]-b[1],b[0]-a[0]),x=X+(a[0]+b[0])/2,z=Z+(a[1]+b[1])/2;
    W3D.put(x,z,(m,near=true)=>{
      m.box(l,.5,1.5,"#dedad0",0,0,0,{trim:3});
      for(let i=0;i<(near?16:6);i++) m.blob(.5,.4,.45,["#5c7340","#73884d","#4e6538"][i%3],(hash2(i,3)-.5)*(l-.9),.62,(hash2(i,5)-.5)*.6,{glow:6});
    },undefined,{ry,y:LOW_Y});
    W3D.block(x,z,l,1.5,ry,LOW_Y-.5,LOW_Y+.8,false);
    W3D.put(X-35.3,Z+160.5,(m,near=true)=>{
      m.box(3,3,6,"#e6e3da",0,-.3,0,{trim:3});m.box(3.3,.3,6.3,white,0,2.7,0,{trim:3});
      for(const e of both) m.pane(4.6,2.3,"#3c4b52",e*1.52,.1,0,{ry:e*Math.PI/2,glow:2});
      for(let i=0;i<(near?14:5);i++) m.blob(.55,.35,.55,i%2?"#5c7340":"#73884d",(hash2(i,2)-.5)*2.2,3.1,(hash2(i,7)-.5)*5,{glow:6});
    },undefined,{ry:-.12});
    W3D.block(X-35.3,Z+160.5,3.1,6.1,-.12,25,29.2);
  }
  // North of Mercury House: a white shell that dips to the ground like a wave, the taxi kiosk and a tall palm.
  function forecourt() {
    const wide=17,deep=8.4,high=(u,v)=>3.5+.35*Math.sin(u*5)-3.35*Math.exp(-(((u-.4-.1*v)/.17)**2))*(1-.72*v)-1.1*Math.max(0,u-.8)*5*(1-v)*.4;
    const bow=(u,v)=>(v-.5)*deep*(1-.3*(2*u-1)**2)+1.2*(2*u-1)**2;
    W3D.put(X+12.6,Z+103.6,(m,near=true)=>{
      const I=near?26:10,J=near?8:3,ground=groundH(X+12.6,Z+103.6);
      for(const under of [0,1]) {
        const k=m.n,rgb=rgbOf(under?"#cfcbc2":"#f1eee7");
        m.room((I+1)*(J+1),6*I*J);
        for(let i=0;i<=I;i++) for(let j=0;j<=J;j++) { const u=i/I,v=j/J;m.v((.5-u)*wide,high(u,v)-under*.22,bow(u,v),...rgb,24); }
        for(let i=0;i<I;i++) for(let j=0;j<J;j++) {
          const a=k+i*(J+1)+j,b=a+1,c=a+J+1,d=c+1;
          if(under) { m.t(a,b,c);m.t(b,d,c); } else { m.t(a,c,b);m.t(b,c,d); }
        }
      }
      // Its edge, and a curved wall of warm timber behind.
      for(const v of [0,1]) for(let i=0;i<I;i++) { const p=i/I,q=(i+1)/I;m.beam([(.5-p)*wide,high(p,v)-.11,bow(p,v)],[(.5-q)*wide,high(q,v)-.11,bow(q,v)],.125,"#f1eee7"); }
      const n=near?14:5;
      for(let i=0;i<n;i++) { const t=(i+.5)/n,x=lerp(-6.4,6.6,t);m.box(13/n+.05,2.9,.16,i%2?"#a8683f":"#9f6039",x,-.3,2.1+.9*Math.sin(t*6),{ry:-.34*Math.cos(t*6),trim:2}); }
      for(let i=0;near&&i<10;i++) m.blob(.55,.45,.5,i%2?"#56713a":"#6c8547",lerp(-7,7.4,hash2(i,3)),groundH(X+12.6+lerp(-7,7.4,hash2(i,3)),Z+99)-ground+.25,-4.9+.6*hash2(i,8),{glow:6});
    });
    W3D.block(X+12.7,Z+106.2,13.2,1.5,0,27,31.6,false);
    W3D.round(X+14.3,Z+99.9,1.5,1.6);
    const ry=.454+Math.PI;
    W3D.put(X+6.6,Z+95.2,(m,near=true)=>{
      m.box(3,2.5,2.2,"#2b2f33",0,-.2,0,{trim:3});m.box(3.3,.12,3.3,"#eceae4",0,2.35,.5,{trim:3});
      m.pane(1.7,1.15,"#e8b93c",-.45,.95,1.12,{glow:NIGHT});m.box(.75,1.7,.1,"#e7c12b",1,.1,1.12);m.box(.45,.35,.04,"#2f73e6",1,1.2,1.2,{glow:NIGHT});
      m.box(2.9,.8,.5,"#141618",0,2.5,1.2);letters(m,"TAXI",.5,"#f4f1e8",0,2.65,1.5,NIGHT);
      if(near) { for(const e of both) m.beam([e*1.55,0,2.05],[e*1.55,2.4,2.05],.03,steel);m.box(1.7,.06,.35,"#d9d5cb",-.45,.9,1.25); }
    },undefined,{ry});
    W3D.block(X+6.6,Z+95.2,3.1,2.3,ry,27,31.2);
    maltaCanopy.plant("fan",X+25.6,Z+93.2,10.5,{y:groundH(X+25.6,Z+93.2)});
    W3D.round(X+25.6,Z+93.2,.35,8);
  }
  function build(row) {
    lots(row);
    // Long steps from St George's Road. They go round the corner at Mercury House, are widest there and close up
    // towards the shops, where the road lies lower and more of them show.
    terraces(between([[27.9,142.2],[33,142],[31.3,148],[32.5,153.5],[35,161],[38.2,167],[41.5,171.6]],[[28,140.1],[38.6,139.4],[39.3,148],[39.8,155],[41,161.5],[42.9,166],[44.6,169.6]],7),Array.from({length:7},(_,k)=>LOW_Y-.15*(k+1)));
    // Steps to the lane behind the tower.
    terraces(between([[-28,166.5],[-31,158],[-30.5,152],[-17,145.3],[-8,137]],[[-30,167.3],[-33,158.5],[-32.2,150.6],[-17.7,143.3],[-9.5,135.6]],5),Array.from({length:5},(_,k)=>LOW_Y-.15*(k+1)));
    // The broad stair to the upper square turns as it climbs along the shop front.
    terraces(between([[20.5,172.6],[30.2,180.2]],[[27,168.6],[41.5,171.6]],24),Array.from({length:24},(_,k)=>HIGH_Y-.15*(k+1)));
    // And a narrow one down to Triq Sant'Andrija between the hotel and the shops.
    terraces(between([[4.6,203.1],[9,203.3]],[[.7,226.4],[4.2,227.4]],30),Array.from({length:30},(_,k)=>HIGH_Y-.15*(k+1)));
    for(let i=2;i<brow.length;i++) guard(brow[i-1],brow[i],HIGH_Y);
    railing([20.5,172.6],[27,168.6]);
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
    olive(36.2,137.4,1.05,1);olive(33.9,137.7,.95,4);olive(30.4,149.6,.7,7);olive(-25.5,152,.75,3);
    bronze(28.6,165.6,1.2);
    planting();
    forecourt();
    // Round benches and planting at the foot of the stair and above.
    for(const [x,z,r,y] of [[24.6,166.4,1.15,LOW_Y],[30.4,157.2,1.2,LOW_Y],[2.2,187.6,1.5,HIGH_Y],[16.4,190.6,1.6,HIGH_Y],[24.6,199.4,1.3,HIGH_Y]]) {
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
      W3D.seats(X+x,Z+z,HIGH_Y+.48,.3+i*.4,[[-.75,0,Math.PI/2],[.75,0,-Math.PI/2]]);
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
  // Nothing generated here: no garden walls, street trees or parked cars.
  function open(x,z) {
    const u=x-X,v=z-Z;
    if(u<-70 || u>90 || v<94 || v>252) return false;
    return Math.hypot(u+43,v-226)<25 || inPoly(blocks[0],u,v) || inPoly(blocks[0],u-4.4,v+1.2);
  }
  return {prepare,build,draw,paving,open,squares:new Set(["low","high"])};
})();
