// The ferries of Malta, outside and on board, after photographs (docs/WORLD.md): the ships of the Gozo Channel Line, the
// fast catamaran to Gozo, the catamarans of the two harbours, a boat to Comino and a dghajsa.
// In a ship -x is the bow that docks, +z its left side, and y = 0 the water. Every ship has
//   floors: [x0, x1, z0, z1, y] or with a sixth number a slope from y at x0 to that height at x1,
//   walls: boxes the camera doesn't pass, [x0, x1, y0, y1, z0, z1], seats, and the gangway {x, y, long, wide}.
"use strict";
const maltaShips=(()=>{
  const WHITE="#eef0ee", DARK="#15191c", RAIL="#e9ecea", BLUE="#1d4fa3", NAVY="#1b2f7c", DECK="#8d9697", SEA="#2b525c";
  const SEAT=.43;

  // ---------- drawing ----------
  // Four corners in order round the plate. `out` is roughly the way it faces. Painted plates shine (9), dark ones are glass (10)
  function plate(m,p,col,out,glass=false) {
    const [a,b,c]=p, u=b.map((v,i)=>v-a[i]), w=c.map((v,i)=>v-a[i]);
    let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    const long=Math.hypot(...n);
    if(long<1e-6) return;
    const flip=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0;
    n=n.map(v=>v/long*(flip?-1:1));
    m.room(4,6);
    const at=m.n, rgb=glass?null:rgbOf(col), low=Math.min(...p.map(q=>q[1]));
    for(const q of p) {
      const j=rgb?m.v(...q,...rgb,9):m.v(...q,128,q[1]>low+.05?255:0,0,10);
      m.lit[4*j]=128+127*(m.c*n[0]+m.s*n[2]);m.lit[4*j+1]=128+127*n[1];m.lit[4*j+2]=128+127*(m.c*n[2]-m.s*n[0]);
    }
    if(flip) { m.t(at,at+2,at+1);m.t(at,at+3,at+2); } else { m.t(at,at+1,at+2);m.t(at,at+2,at+3); }
  }
  // A hull from the sections `at(x)` gives: [half width, height] from the keel up. paint(level, x) colours the band above a level.
  // mid: the line its sections are measured from, so that a catamaran has two of them
  function hull(m,xs,at,paint,mid=0) {
    for(let i=1;i<xs.length;i++) {
      const a=at(xs[i-1]), b=at(xs[i]), x=xs[i-1], X=xs[i];
      for(let k=1;k<a.length;k++) for(const s of [-1,1])
        plate(m,[[x+(a[k-1][2]||0),a[k-1][1],mid+s*a[k-1][0]],[X+(b[k-1][2]||0),b[k-1][1],mid+s*b[k-1][0]],[X+(b[k][2]||0),b[k][1],mid+s*b[k][0]],[x+(a[k][2]||0),a[k][1],mid+s*a[k][0]]],paint(k-1,(x+X)/2),[0,.05,s]);
    }
    for(const [x,s] of [[xs[0],-1],[xs.at(-1),1]]) { const a=at(x);
      for(let k=1;k<a.length;k++) plate(m,[[x+(a[k-1][2]||0),a[k-1][1],mid-a[k-1][0]],[x+(a[k-1][2]||0),a[k-1][1],mid+a[k-1][0]],[x+(a[k][2]||0),a[k][1],mid+a[k][0]],[x+(a[k][2]||0),a[k][1],mid-a[k][0]]],paint(k-1,x),[s,0,0]); }
  }
  const range=(a,b,step)=>{ const n=Math.max(1,Math.round(Math.abs(b-a)/step));return Array.from({length:n+1},(_,i)=>lerp(a,b,i/n)); };
  // Posts with three bars, along points on a deck
  function rail(m,points,far,h=1.06,col=RAIL) {
    for(let i=1;i<points.length;i++) {
      const [x,y,z]=points[i-1], [X,Y,Z]=points[i], n=Math.max(1,Math.round(Math.hypot(X-x,Z-z)/1.5));
      for(const q of far?[1]:[.36,.68,1]) m.beam([x,y+h*q,z],[X,Y+h*q,Z],q===1?.03:.016,col);
      if(!far) for(let k=0;k<=n;k++) { const u=k/n;m.beam([lerp(x,X,u),lerp(y,Y,u),lerp(z,Z,u)],[lerp(x,X,u),lerp(y,Y,u)+h,lerp(z,Z,u)],.022,col); }
    }
  }
  const slab=(m,x0,x1,z0,z1,y,col,thick=.12)=>m.box(x1-x0,thick,z1-z0,col,(x0+x1)/2,y-thick,(z0+z1)/2,{glow:1});
  // A floor with a hole for a stair
  function holed(m,x0,x1,z0,z1,y,col,[a,b,c,d],thick) {
    slab(m,x0,a,z0,z1,y,col,thick);slab(m,b,x1,z0,z1,y,col,thick);slab(m,a,b,z0,c,y,col,thick);slab(m,a,b,d,z1,y,col,thick);
  }
  function stair(m,x0,y0,x1,y1,z,wide,far,col="#7b8588") {
    const n=Math.round(Math.abs(y1-y0)/.2);
    for(let i=0;i<n;i++) m.box(Math.abs(x1-x0)/n+.06,.05,wide,col,lerp(x0,x1,(i+.5)/n),lerp(y0,y1,(i+1)/n)-.05,z);
    for(const s of [-1,1]) { m.beam([x0,y0,z+s*wide/2],[x1,y1,z+s*wide/2],.05,WHITE);if(!far) { m.beam([x0,y0+.95,z+s*wide/2],[x1,y1+.95,z+s*wide/2],.024,RAIL);for(const u of [.03,.5,.97]) m.beam([lerp(x0,x1,u),lerp(y0,y1,u),z+s*wide/2],[lerp(x0,x1,u),lerp(y0,y1,u)+.95,z+s*wide/2],.02,RAIL); } }
  }
  // A cabin: walls with a band of windows, doors in its ends. `g` takes the panes; without it they are dark plates
  function cabin(m,g,S,{x0,x1,half,y,top,sill,head,bay=1.5,col=WHITE,door=.55,ends=true,gaps=[]}) {
    const long=x1-x0, pane=(a,b,z)=>plate(g||m,[[a,y+sill,z],[b,y+sill,z],[b,y+head,z],[a,y+head,z]],0,[0,0,Math.sign(z)],true);
    const wall=(a,b,z,low,high)=>{ if(b-a>.01 && high-low>.01) m.box(b-a,high-low,.1,col,(a+b)/2,y+low,z,{glow:1}); };
    for(const s of [-1,1]) {
      const z=s*(half-.05), mine=gaps.filter(q=>q[2]===s), edges=[x0,...mine.flatMap(q=>[q[0],q[1]]),x1];
      wall(x0,x1,z,head,top-y);
      for(let i=0;i<edges.length;i+=2) {
        const a=edges[i], b=edges[i+1];
        wall(a,b,z,0,sill);
        const n=Math.max(1,Math.round((b-a)/bay));
        for(let k=0;k<=n;k++) wall(clamp(lerp(a,b,k/n)-.07,a,b),clamp(lerp(a,b,k/n)+.07,a,b),z,sill,head);
        pane(a+.05,b-.05,z+s*(g?.0:.052));
        S?.walls.push([a,b,y,y+sill,z-.08,z+.08]);
      }
    }
    for(const x of [x0+.05,x1-.05]) {
      const dir=x<(x0+x1)/2?-1:1;
      for(const s of [-1,1]) {
        const a=s*door, b=s*half, zs=[Math.min(a,b),Math.max(a,b)];
        m.box(.1,ends?sill:top-y,zs[1]-zs[0],col,x,y,(zs[0]+zs[1])/2,{glow:1});
        if(ends) {
          m.box(.1,top-y-head,zs[1]-zs[0],col,x,y+head,(zs[0]+zs[1])/2,{glow:1});
          for(const z of zs) m.box(.1,head-sill,.14,col,x,y+sill,z-Math.sign(z-(a+b)/2)*.07,{glow:1});
          plate(g||m,[[x+dir*(g?0:.052),y+sill,zs[0]],[x+dir*(g?0:.052),y+sill,zs[1]],[x+dir*(g?0:.052),y+head,zs[1]],[x+dir*(g?0:.052),y+head,zs[0]]],0,[dir,0,0],true);
        }
        S?.walls.push([x-.08,x+.08,y,y+(ends?sill:top-y),zs[0],zs[1]]);
      }
      m.box(.1,top-y-2.1,door*2,col,x,y+2.1,0,{glow:1});
      if(!g) m.box(.06,2.1,door*2,"#27333a",x,y,0,{glow:1});
    }
    if(g) { m.box(long-.2,.04,half*2-.2,"#e9eceb",(x0+x1)/2,top-.16,0,{glow:1});
      for(const s of [-1,1]) m.box(long-1,.03,.14,"#fbfbf4",(x0+x1)/2,top-.2,s*half*.5,{glow:NIGHT}); }
    S?.walls.push([x0,x1,top-.2,top,-half,half]);
  }
  // A wheelhouse with leaning windows all round
  function bridge(m,x0,x1,half,y,h,far,col=WHITE) {
    const long=x1-x0, mid=(x0+x1)/2, s0=y+h*.42, s1=y+h*.84;
    m.box(long,h*.42,half*2,col,mid,y,0,{glow:1});
    const ring=(q,yy)=>[[x0-q,yy,-half-q],[x1+q,yy,-half-q],[x1+q,yy,half+q],[x0-q,yy,half+q]], a=ring(0,s0), b=ring(.16,s1);
    for(let i=0;i<4;i++) { const j=(i+1)%4, out=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][i];
      plate(m,[a[i],a[j],b[j],b[i]],0,out,true);
      const n=Math.max(2,Math.round(Math.hypot(a[i][0]-a[j][0],a[i][2]-a[j][2])/1.1));
      if(!far) for(let k=0;k<=n;k++) m.beam(a[i].map((v,q)=>lerp(v,a[j][q],k/n)+out[q]*.02),b[i].map((v,q)=>lerp(v,b[j][q],k/n)+out[q]*.02),.04,col); }
    m.box(long+.7,h*.16,half*2+.7,col,mid,s1,0,{glow:1});
  }
  function mast(m,x,y,h,far,z=0) {
    m.beam([x,y,z],[x,y+h,z],.07,WHITE);
    m.box(.12,.1,1.5,WHITE,x,y+h*.55,z);m.box(.16,.16,1.7,"#dfe3e2",x-.16,y+h*.42,z,{glow:1});
    if(far) return;
    for(const s of [-1,1]) { m.beam([x,y+h*.58,z+s*.7],[x,y+h*.9,z+s*.7],.015,DARK);m.blob(.2,.2,.2,"#f2f4f3",x+.1,y+h*.3,z+s*.5,{glow:1}); }
    m.box(.1,.14,.1,"#fff3cf",x,y+h,z,{glow:ALWAYS});
  }
  // A chair with a shell back. Everybody looks ahead
  function chair(m,S,x,y,z,col,frame,far) {
    if(!far) { m.box(.42,.06,.46,col,x,y+.38,z,{glow:1});m.box(.07,.5,.46,col,x+.22,y+.42,z,{glow:1});m.box(.05,.36,.08,frame,x+.05,y+.02,z); }
    else m.box(.44,.84,.46,col,x+.05,y,z,{glow:1});
    S?.seats.push({x,y:y+SEAT,z});
  }
  // White text or a picture on the side of a ship, painted once
  const inks=[], decals=new Map();
  function paint(key,w,h,draw) {
    let mat=decals.get(key);
    if(mat) return mat;
    const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
    const map=new THREE.CanvasTexture(c);map.anisotropy=8;map.encoding=THREE.sRGBEncoding;
    mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40});
    decals.set(key,mat);inks.push(mat);
    return mat;
  }
  const words=(text,col,font="italic 900",w=1024,h=96)=>paint(text+col,w,h,g=>{
    g.font=`${font} ${h*.84}px Arial, sans-serif`;g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h*.55,w-10); });

  // ---------- catamarans ----------
  // p: length, beam, deck (height of the main deck), cabin [x0, x1], colours, chairs
  function catamaran(p) {
    const L=p.length, B=p.beam/2, D=p.deck, bow=-L/2, stern=L/2, [c0,c1]=p.cabin, U=D+2.55, each=B*.56, mid=B-each/2;
    const S={name:p.name,length:L,beam:p.beam,draught:1,floors:[],walls:[],seats:[],top:U+1,far:L*1.25,gate:{x:bow+.35,y:D,long:p.ramp,wide:1.3}};
    const back=c1-.5, s0=c1-.3, s1=s0+3.3;   // the stair behind the cabin
    const rows=(a,b,step)=>{ const out=[];for(let x=a;x<=b;x+=step) out.push(x);return out; };
    const inner=B-.45, zs=[];for(let z=.85;z<inner;z+=.52) zs.push(z);
    const open=[];for(let z=0;z<B-.5;z+=.52) if(Math.abs(z-1.3)>.42) open.push(z);
    S.floors=[[bow+.5,c0+.2,-B+.45,B-.45,D],[c0,c1,-.42,.42,D],[c1-.1,stern-.5,-B+1.5,B-.35,D],[s1-.2,stern-.5,-B+.4,B-.35,D],[s0,s1,-B+.45,-B+1.4,U,D],
      ...[-1,1].map(s=>[c0+4.4,back,s*1.3-.34,s*1.3+.34,U]),[c0+3.7,c0+4.5,-B+.5,B-.5,U],[back-.9,s0+.05,-B+.45,B-.5,U]];
    for(const x of rows(c0+1.3,c1-.8,.92)) for(const z of zs) for(const s of [1,-1]) S.seats.push({x,y:D+SEAT,z:s*z});
    for(const x of rows(c0+5.1,back-1.3,.92)) for(const z of open) for(const s of z?[1,-1]:[1]) S.seats.push({x,y:U+SEAT,z:s*z});
    // the best place first: in the open, by the rail
    S.seats.sort((a,b)=>(b.y>U)-(a.y>U) || a.x-b.x || Math.abs(b.z)-Math.abs(a.z));
    function build(m,g,far) {
      const taper=x=>Math.min(1,.06+Math.sqrt(Math.max(0,x-bow)/(L*.3))), xs=[...range(bow,bow+L*.3,far?2.2:.8),...range(bow+L*.3,stern,far?9:3.5).slice(1)];
      const side=(k,x)=>k===0?p.bottom:p.side(x);
      for(const s of [-1,1]) hull(m,xs,x=>{ const w=each/2*taper(x), lean=(1-(x-bow)/(L*.3))*(x<bow+L*.3?1:0);return [[w*.5,-.8,lean*.9],[w*.86,.12,lean*.5],[w*.94,.34,lean*.44],[w,D-.25,0],[w,D,0]]; },side,s*mid);
      m.box(L*.86,.5,p.beam-each,"#20262a",stern-L*.43,D-.56,0,{glow:1});
      slab(m,bow+1.1,stern-.1,-B+.05,B-.05,D,p.floor||DECK);
      m.box(1.3,.12,2*mid-each*.2,p.floor||DECK,bow+.75,D-.12,0,{glow:1});
      cabin(m,g,g&&S,{x0:c0,x1:c1,half:B-.16,y:D,top:U-.12,sill:.82,head:1.92,bay:1.9,col:p.house||WHITE,door:.5});
      const hole=[s0,s1,-B+.4,-B+1.45];
      holed(m,c0,Math.min(s1+.3,stern-1.2),-B+.05,B-.05,U,p.floor||DECK,hole);
      stair(m,s1,D,s0,U,-B+.92,.9,far);
      // The ribbon: it rises from the foredeck in a curve, runs along the upper deck and ends at the stern
      const from=bow+1, rise=c0+3.2, end=Math.min(s1+.3,stern-1.2), top=x=>x<rise?lerp(D+.35,U+.82,Math.sin(Math.PI/2*clamp((x-from)/(rise-from),0,1))**1.15):lerp(U+.82,U+.3,smooth(end-5,end,x));
      const low=x=>x<rise?lerp(D-.1,U-.2,Math.sin(Math.PI/2*clamp((x-from-.9)/(rise-from),0,1))**1.3):U-.2;
      const band=range(from,end,far?2.4:.7);
      for(let i=1;i<band.length;i++) for(const s of [-1,1]) {
        const a=band[i-1], b=band[i], z=s*(B+.02), y=s*(B-.1);
        plate(m,[[a,low(a),z],[b,low(b),z],[b,top(b),z],[a,top(a),z]],p.ribbon,[0,0,s]);
        plate(m,[[a,low(a),y],[b,low(b),y],[b,top(b),y],[a,top(a),y]],WHITE,[0,0,-s]);
        plate(m,[[a,top(a),z],[b,top(b),z],[b,top(b),y],[a,top(a),y]],p.ribbon,[0,1,0]);
        plate(m,[[a,low(a),z],[b,low(b),z],[b,low(b),y],[a,low(a),y]],p.ribbon,[0,-1,0]);
      }
      for(const s of [-1,1]) {
        rail(m,[[rise,U+.3,s*(B-.05)],[end,U+.1,s*(B-.05)]],far,.98);
        rail(m,[[bow+.5,D,s*.75],[bow+.5,D,s*(B-.4)],[bow+1.9,D,s*(B-.15)],[c0,D,s*(B-.15)]],far);
        rail(m,[[c1,D,s*(B-.15)],[stern-.3,D,s*(B-.15)],[stern-.3,D,s*.1]],far);
        if(!far) for(const x of p.name==="fast"?[L*.03,L*.38]:[-L*.18,L*.08,L*.33]) m.blob(.3,.34,.3,"#a9a498",x,D-.55,s*(B+.22),{glow:1});
      }
      rail(m,[[end,U,-B+1.5],[end,U,B-.1]],far);rail(m,[[s0,U,-B+1.5],[s1,U,-B+1.5]],far);
      bridge(m,c0+.15,c0+3.4,1.35,U,2.15,far,p.house||WHITE);
      mast(m,c0+2.3,U+2.3,2.6,far);
      for(const s of [-1,1]) for(const x of [back+.3]) { m.cyl(.3,.3,1.1,far?6:12,"#f0f1ee",x,U+.1,s*(B-.75)+(s<0?1.6:0));m.cyl(.31,.31,.12,far?6:12,"#d8632c",x,U+.55,s*(B-.75)+(s<0?1.6:0)); }
      if(far) { for(const q of S.seats) if(q.y>U && !LOW) chair(m,null,q.x,q.y-SEAT,q.z,p.seat,"#d9dedd",true);return; }
      for(const q of S.seats) chair(m,null,q.x,q.y-SEAT,q.z,p.seat,"#d9dedd",LOW);
      m.box(.5,1.05,1.1,"#dfe3e2",c0+.5,D,B-.9);m.box(.05,1.3,.8,"#2a5fa5",c1-.13,D+.4,B-1.1,{glow:1});
    }
    S.build=build;
    S.extras=group=>{ for(const s of [-1,1]) for(const [mat,w,h,x,y,lift] of p.decals(S,D,U)) { const q=new THREE.Mesh(PLANE,mat);q.scale.set(w,h,1);q.position.set(x,y,s*(B+(lift||0)));q.rotation.y=s>0?0:Math.PI;group.add(q); } };
    return S;
  }

  // ---------- the ships to Gozo ----------
  function gozo(name) {
    const L=85.4, E=L/2, B=9, CAR=2.6, TOP=8.8, SUN=12, EDGE=36;   // EDGE: where the bow that lifts begins
    const S={name:"gozo",length:L,beam:18,draught:3,top:13,far:72,bridge:true,walls:[],seats:[],gate:{x:-EDGE-1,y:CAR,long:9.2,wide:6.4},
      floors:[[-EDGE-1,EDGE+1,-1.1,1.1,CAR],[-EDGE-1,-27,-6.5,6.5,CAR],[27,EDGE+1,-6.5,6.5,CAR],[-12,12,-7.4,-5.5,CAR],[-28,28,-7.5,-7,CAR],[-9,-1,-7.3,-6.1,CAR,TOP],[-13,-9.5,-7.5,0,CAR],
        [-32,-23.4,-7.6,7.6,TOP],[23.4,32,-7.6,7.6,TOP],[-24,24,6.95,8.5,TOP],[-24,24,-8.5,-6.95,TOP],[-23.6,23.6,-.7,.7,TOP],[11,14.6,-8.4,8.4,TOP],[-.8,1.2,-7.1,0,TOP],[-.9,3.2,3.2,6.5,TOP],[2,10,4.9,6.1,SUN,TOP],[9.8,14.6,0,6.5,TOP],
        [-15.5,1.9,-6.3,6.3,SUN],[1.9,15.5,-6.3,4.4,SUN]]};
    // chairs in the lounge, white benches in the sun
    for(let x=-21.5;x<=-3;x+=1.35) for(const z of [1.3,1.85,2.4,2.95,-1.3,-1.85,-2.4,-2.95]) S.seats.push({x,y:TOP+SEAT,z});
    for(let x=16.4;x<=22;x+=1.35) for(const z of [1.3,1.85,2.4,2.95,-1.3,-1.85,-2.4,-2.95]) S.seats.push({x,y:TOP+SEAT,z});
    const benches=[];
    for(const x of [-13.6,-11.9,-10.2,-8.5,-6.8,8.4,10.1,11.8,13.5]) for(const s of [-1,1]) if(!(x>1 && x<10.5 && s>0)) benches.push([x,s*4.5]);
    for(const [x,z] of benches) for(const d of [-.75,0,.75]) S.seats.unshift({x,y:SUN+SEAT,z:z+d});
    const solid=(...b)=>S.walls.push(b);
    solid(-3.2,3.8,SUN,SUN+8,-2.5,2.5);solid(-38,38,TOP-.4,TOP-.05,-B,B);solid(-38,38,0,TOP,B-.3,B);solid(-38,38,0,TOP,-B,-B+.3);
    const wide=(x,top)=>{ const u=clamp((Math.abs(x)-24)/(E-24),0,1);return B*(1-.62*u**2.4)*(top?1:1-.34*u**1.5); };
    const section=x=>{ const s=Math.sign(x), u=clamp((Math.abs(x)-24)/(E-24),0,1), lean=u>0?-s*2.6*u:0, t=wide(x,true), w=wide(x,false), at=k=>lerp(w,t,k);
      return [[w*.75,-1.6,lean*1.5],[w,-.1,lean],[at(.25),1.5,lean*.75],[at(.78),7.2,lean*.2],[at(.86),7.6,lean*.14],[at(.93),8.05,lean*.07],[t,TOP+.06,0],[t,TOP+(u>0?.75*Math.min(1,u*5):0)+.02,0]]; };
    const colour=k=>k===0?"#7c2f2b":k===1?NAVY:k===4?"#e3b62a":k===5?"#26407f":WHITE;
    function build(m,g,far) {
      hull(m,[...range(-EDGE,-24,far?6:2),...range(-24,24,far?24:8).slice(1),...range(24,EDGE,far?6:2).slice(1)],section,colour);
      // the sheer wall and the ceiling of the car deck
      if(g) {
        for(const s of [-1,1]) { m.box(72,TOP-CAR-.3,.1,"#e7eae6",0,CAR,s*(B-.72),{glow:1});for(let x=-30;x<=30;x+=5) { m.box(.3,TOP-CAR-.4,.34,"#dfe3de",x,CAR,s*(B-.9),{glow:1});if(x%10===0) m.box(.32,.5,.36,"#d7b92b",x,CAR+1.2,s*(B-.9),{glow:1}); } }
        for(let x=-33;x<=33;x+=5.5) { m.box(.24,.34,16.4,"#dfe3de",x,TOP-.75,0,{glow:1});for(const z of [-4.6,0,4.6]) m.box(1.6,.08,.16,"#fdfdf2",x+2.7,TOP-.62,z,{glow:ALWAYS}); }
      }
      slab(m,-EDGE-1,EDGE+1,-7.4,7.4,CAR,g?"#3f6b5b":"#3a5f54",.3);
      if(g) { for(const z of [-5.3,-2.9,-1.15,1.15,2.9,5.3]) m.box(66,.015,.12,"#d9b92c",0,CAR,z,{glow:1});
        // Cars in the lanes
        for(const [k,z] of [4.1,-4.1,6.3].entries()) for(let i=0;i<(LOW?4:9);i++) { const x=-22+i*5.1+k*.7;if(z<0 && x>-12 && x<2) continue;if(hash2(i,k+3)<.18) continue;
          m.at(x,CAR,z,0);maltaCars.body(m,{...maltaCars.spec(900+i*13+k*71)},true);for(const a of [-1.25,1.2]) for(const s of [-.72,.72]) m.cyl(.3,.3,.16,10,"#16181a",a,.0,s);m.at(0,0,0,0); }
        stair(m,-9,CAR,-1,TOP,-6.7,1.1,far); }
      holed(m,-EDGE,EDGE,-7.6,7.6,TOP,SEA,[-9,-.9,-7.3,-6.1],.16);
      for(const s of [-1,1]) slab(m,-25,25,s>0?7.6:-B+.05,s>0?B-.05:-7.6,TOP,SEA,.16);
      // The lounge with its windows, and the deck on its roof
      cabin(m,g,g&&S,{x0:-24,x1:24,half:6.9,y:TOP,top:SUN-.12,sill:.95,head:2.15,bay:1.7,door:.8,gaps:[[11.8,13.8,1],[11.8,13.8,-1],[-.7,1.1,-1]]});
      holed(m,-24.6,24.6,-7.1,7.1,SUN,SEA,[2,10,4.8,6.2],.14);
      stair(m,10,TOP,2,SUN,5.5,1.1,far);
      if(g) { slab(m,-23.8,23.8,-6.7,6.7,TOP+.02,"#5f6f7c",.03);m.box(3.4,1.1,.7,"#c9b28a",18.4,TOP,-5.6);m.box(3.6,.06,.9,"#f0ece0",18.4,TOP+1.1,-5.6);
        m.box(3,1.1,.1,"#173f8a",18.4,TOP+1.3,-6.74,{glow:NIGHT}); }
      // The two bridges, each above its own bow, with a mast
      for(const s of [-1,1]) {
        m.box(8.6,.2,13.6,WHITE,s*20.3,SUN+.02,0,{glow:1});
        m.box(6.4,2.3,9.4,WHITE,s*19.6,SUN,0,{glow:1});
        for(const z of [-1,1]) for(let i=0;i<3;i++) plate(m,[[s*19.6-2.4+i*1.7,SUN+.8,z*4.72],[s*19.6-1.1+i*1.7,SUN+.8,z*4.72],[s*19.6-1.1+i*1.7,SUN+1.7,z*4.72],[s*19.6-2.4+i*1.7,SUN+1.7,z*4.72]],0,[0,0,z],true);
        bridge(m,s*21.4-3.1,s*21.4+3.1,5.9,SUN+2.3,2.7,far);
        rail(m,[[s*24.6,SUN+5.05,-5.6],[s*18.4,SUN+5.05,-5.6],[s*18.4,SUN+5.05,5.6],[s*24.6,SUN+5.05,5.6],[s*24.6,SUN+5.05,-5.6]],far,.95);
        m.box(1.6,3.4,1.3,WHITE,s*19.4,SUN+5,0,{glow:1,tx:.6,tz:.7});mast(m,s*19.4,SUN+8.2,7.4,far);
        for(const z of [-1,1]) m.box(3.6,.9,1.3,"#e06a2c",s*12.6,SUN+2.1,z*7.3,{glow:1,tx:.7,tz:.6});   // lifeboats
      }
      // The funnels: white, a blue and a yellow band, a dark top
      m.box(6.8,5.4,5,WHITE,.3,SUN,0,{glow:1,tx:.72,tz:.86});m.box(4.95,.5,4.35,"#e3b62a",.3,SUN+5.4,0,{glow:1});m.box(4.9,1.1,4.3,NAVY,.3,SUN+5.9,0,{glow:1,tx:.94});
      for(const x of [-1,1.4]) m.cyl(.34,.34,.7,far?6:10,"#22282c",x,SUN+7,0);
      // Railings
      for(const s of [-1,1]) {
        rail(m,[[-24,TOP,s*(B-.2)],[24,TOP,s*(B-.2)]],far);
        rail(m,[[-15.8,SUN,s*6.6],[15.8,SUN,s*6.6]],far);
        for(const d of [-1,1]) rail(m,[[d*24,TOP,s*(B-.2)],[d*32.2,TOP,s*7.9]],far);
        rail(m,[[s*32.2,TOP,-7.9],[s*32.2,TOP,7.9]],far);rail(m,[[s*15.8,SUN,-6.6],[s*15.8,SUN,6.6]],far);
      }
      rail(m,[[1.9,SUN,4.6],[10.1,SUN,4.6]],far);rail(m,[[1.9,SUN,4.6],[1.9,SUN,4.7]],true);
      rail(m,[[-9.1,TOP,-6],[-.9,TOP,-6]],far);rail(m,[[-9.1,TOP,-7.4],[-9.1,TOP,-6]],far);
      // Winches, bollards and coils of green rope on the foredecks
      if(!far) for(const s of [-1,1]) for(const z of [-3.6,3.6]) { for(const d of [0,1]) { m.cyl(.26,.26,.7,10,"#eceeea",s*(33.6+d*.9),TOP,z);m.cyl(.34,.34,.1,10,"#b9795a",s*(33.6+d*.9),TOP+.68,z); } m.cyl(.7,.75,.3,12,"#2f8f5d",s*34,TOP,z*.35); }
      for(const [x,z] of benches) { if(far && LOW) break;m.box(.5,.4,2.3,"#f1f2ee",x,SUN,z,{glow:1});m.box(.1,.5,2.3,"#f1f2ee",x+.24,SUN+.4,z,{glow:1}); }
      if(!far) { // the sun roof of slats beside the funnels
        for(const s of [-1,1]) for(const d of [-1,1]) { for(const x of [5.4,15.2]) for(const z of [3.2,6.2]) if(!(d>0 && s>0)) m.beam([d*x,SUN,s*z],[d*x,SUN+2.5,s*z],.05,WHITE);
          if(!(d>0 && s>0)) for(let x=5.4;x<=15.3;x+=.55) m.box(.09,.1,3.4,WHITE,d*x,SUN+2.5,s*4.7); }
        for(const q of S.seats) if(q.y<SUN) chair(m,null,q.x,q.y-SEAT,q.z,"#2f5d9c","#c9cfce",LOW);
      }
    }
    // The bow: one piece that swings up at the quay
    const bow=(m,far)=>{ hull(m,[...range(-E,-EDGE,far?3:1.1)],x=>section(x).slice(1),k=>colour(k+1));slab(m,-E+1.4,-EDGE,-4.3,4.3,TOP+.1,SEA,.2);
      for(const s of [-1,1]) rail(m,[[-E+.4,TOP+.7,0],[-E+.5,TOP+.7,s*wide(-E,true)*.9],[-EDGE,TOP+.7,s*wide(-EDGE,true)*.96]],true,.5); };
    S.build=build;S.bow=bow;S.hinge=[-EDGE,TOP];
    S.extras=group=>{
      const line=words("GOZO CHANNEL LINE","#22357f"), logo=paint("gozo-mark",128,128,g=>{ g.strokeStyle="#22357f";g.lineWidth=17;g.beginPath();g.arc(58,66,38,.6,5.4);g.stroke();g.fillStyle="#22357f";g.save();g.transform(1,0,-.25,1,18,0);g.fillRect(64,14,20,72);g.restore();g.fillStyle="#e3b62a";g.fillRect(30,108,70,9); });
      const mark=words(name.toUpperCase()+" · VALLETTA","#22357f","700",512,48);
      for(const s of [-1,1]) for(const [mat,w,h,x,y,z] of [[line,27,2.5,0,4.5,B+.05],[logo,3,3,.3,SUN+3,2.38],[mark,4.6,.43,-22,6.2,B+.05],[mark,4.6,.43,22,6.2,B+.05]]) {
        const q=new THREE.Mesh(PLANE,mat);q.scale.set(w,h,1);q.position.set(x,y,s*z);q.rotation.y=s>0?0:Math.PI;if(mat===logo) q.rotation.x=-.06;group.add(q); }
    };
    return S;
  }

  // ---------- the boat to Comino ----------
  function comino() {
    const L=14, B=2.3, D=1.15, U=3.35, bow=-L/2;
    const S={name:"comino",length:L,beam:4.6,draught:.8,top:4,far:16,walls:[],gate:{x:bow+.5,y:D+.25,long:2.5,wide:.9},
      floors:[[bow+.4,-3.2,-.7,.7,D+.2],[-3.4,2.6,-.4,.4,D],[2.4,6.6,-1.9,1.9,D],[2.9,5.7,-1.9,-1.1,U,D],[-2.5,3,-.42,.42,U],[2.1,3,-1.9,1.9,U]],seats:[]};
    for(let x=-1.8;x<=1.7;x+=.95) for(const z of [1,1.5,-1,-1.5]) S.seats.push({x,y:U+SEAT,z});
    for(let x=-2;x<=1.8;x+=.95) for(const z of [.9,1.42,-.9,-1.42]) S.seats.push({x,y:D+SEAT,z});
    S.build=(m,g,far)=>{
      const half=x=>B*Math.min(1,Math.sqrt(Math.max(.004,(x-bow)/5.4)))*(x>5?1-(x-5)*.05:1), up=x=>.75*Math.max(0,(-2-x)/5)**1.6;
      hull(m,[...range(bow,-1.6,far?1.8:.6),...range(-1.6,L/2,far?8:2).slice(1)],x=>{ const w=half(x), l=x<-1.6?(-1.6-x)/5.4:0;return [[w*.35,-.7,l*1.5],[w*.82,.05,l*.9],[w*.86,.24,l*.85],[w*.97,.86+up(x)*.8,l*.2],[w,1.12+up(x),0],[w,1.5+up(x),0]]; },k=>["#9c3a2e","#f0f2ef","#dfeef4","#2d7fb8","#f4f5f1"][k]);
      slab(m,-3.4,L/2-.1,-1.9,1.9,D,"#c9b48a");for(let x=bow+.5;x<-3.2;x+=.45) m.box(.46,.1,half(x)*1.8,"#c9b48a",x+.2,D+.1,0);
      cabin(m,g,g&&S,{x0:-3.3,x1:2.5,half:1.95,y:D,top:U-.1,sill:.8,head:1.72,bay:1.15,door:.45});
      holed(m,-3.5,5.9,-2.1,2.1,U,"#dfe3df",[2.95,5.8,-1.95,-1.05],.1);
      stair(m,5.7,D,2.9,U,-1.5,.8,far);
      for(const s of [-1,1]) { rail(m,[[-3.4,U,0],[-3.4,U,s*2],[5.8,U,s*2],[5.8,U,0]],far,1);rail(m,[[bow+.5,D+.95,s*.3],[-4.4,D+.55,s*1.6]],far,.7);rail(m,[[2.6,D+.35,s*2.15],[L/2-.2,D+.35,s*2.1]],far,.7);
        for(const x of [-3.2,1,5.6]) m.beam([x,U,s*1.95],[x,U+2.15,s*1.95],.03,RAIL); }
      m.box(9.2,.06,4.2,"#3f8fc4",1.2,U+2.15,0,{glow:1});
      bridge(m,-3.3,-2.5,.8,U,1.5,far);mast(m,-2.9,U+2.2,1.5,far);
      if(!far) for(const q of S.seats) chair(m,null,q.x,q.y-SEAT,q.z,"#f0f1ec","#aeb5b5",LOW);
    };
    S.extras=group=>{ for(const s of [-1,1]) { const q=new THREE.Mesh(PLANE,words("COMINO · BLUE LAGOON","#1d5f96","900",1024,96));q.scale.set(5.2,.44,1);q.position.set(.3,D+.42,s*2.0);q.rotation.y=s>0?0:Math.PI;group.add(q); } };
    return S;
  }

  // ---------- the dghajsa ----------
  function dghajsa() {
    const L=7.6, B=.95;
    const S={name:"dghajsa",length:L,beam:1.9,draught:.35,top:1.2,far:9,walls:[],gate:{x:-L/2+.5,y:.62,long:1.2,wide:.5},floors:[[-2.9,1.9,-.3,.3,.14]],
      seats:[{x:-.2,y:.48,z:.24},{x:-.2,y:.48,z:-.24},{x:1,y:.48,z:.24},{x:1,y:.48,z:-.24},{x:-1.5,y:.48,z:0}],rower:{x:2.2,y:.5,z:0}};
    S.build=(m,g,far)=>{
      const w=x=>B*(1-Math.abs(x/(L/2))**2.3*.94), up=x=>.62*Math.abs(x/(L/2))**2.6*(x<0?1.15:.9), xs=range(-L/2,L/2,far?1.1:.4);
      hull(m,xs,x=>[[w(x)*.3,-.3,0],[w(x)*.8,.05,0],[w(x)*.94,.34+up(x)*.7,0],[w(x),.5+up(x),0],[w(x)+.03,.62+up(x),0]],k=>["#7c1f1c","#a3241f","#e1b53a","#1e4f8c"][k]);
      // inside: the same planks, painted white and red
      for(let i=1;i<xs.length;i++) for(const s of [-1,1]) { const a=xs[i-1],b=xs[i],q=x=>Math.max(0,w(x)-.05);
        plate(m,[[a,.1,s*q(a)*.7],[b,.1,s*q(b)*.7],[b,.6+up(b),s*q(b)],[a,.6+up(a),s*q(a)]],"#ece7d8",[0,.2,-s]);
        plate(m,[[a,.62+up(a),s*q(a)],[b,.62+up(b),s*q(b)],[b,.62+up(b),s*(w(b)+.03)],[a,.62+up(a),s*(w(a)+.03)]],"#a3241f",[0,1,0]); }
      m.box(5.4,.05,1,"#b98a52",0,.1,0);
      for(const x of [-1.5,-.2,1,2.2]) m.box(.34,.06,1.45*(1-Math.abs(x/3.8)**2.3),"#a3241f",x,.42,0,{glow:1});
      for(const [x,h,lean] of [[-L/2+.06,1.35,-.16],[L/2-.06,.85,.12]]) { m.beam([x,.2,0],[x+lean,.62+h,0],.075,"#b4332a");m.beam([x+lean*.9,.62+h*.8,0],[x+lean,.66+h,0],.09,"#e1b53a"); }
      if(!far) { m.box(.3,.5,.3,"#23282b",L/2-.1,.55,.3);m.beam([L/2+.02,.5,.3],[L/2+.1,-.3,.3],.04,"#23282b");
        for(const s of [-1,1]) { m.beam([1.75,.95,s*.28],[1.1,.02,s*2.5],.028,"#c99a55");m.box(.5,.03,.16,"#c99a55",1.0,-.06,s*2.72,{ry:s*.9}); } }   // the small engine
    };
    S.extras=()=>{};
    return S;
  }

  // ---------- the fleet ----------
  const PLANE=new THREE.PlaneGeometry(1,1);
  // The material of the world, without its end at the edge of the detailed city
  const PAINT=worldMaterial();PAINT.defines={AFLOAT:""};
  const KINDS={
    sliema:()=>catamaran({name:"harbour",length:22,beam:7.2,deck:1.5,cabin:[-5.2,6.2],ramp:3.1,bottom:"#1f3a63",side:()=>WHITE,ribbon:"#c2273a",seat:"#2767b8",
      decals:(S,D,U)=>[[words("SLIEMA – VALLETTA FERRY","#c2273a","800"),7.4,.66,.6,D+.42,-.14]]}),
    cities:()=>catamaran({name:"harbour",length:22,beam:7.2,deck:1.5,cabin:[-5.2,6.2],ramp:3.1,bottom:"#23292d",side:()=>WHITE,ribbon:WHITE,seat:"#2767b8",
      decals:(S,D,U)=>[[words("VALLETTA – THREE CITIES FERRY","#b5272f","800"),7.8,.62,.6,D+.42,-.14]]}),
    fast:()=>catamaran({name:"fast",length:35,beam:9.6,deck:2,cabin:[-9,10.5],ramp:3.4,bottom:"#7c2f2b",side:x=>x<-3?"#86bd1e":x<1?"#d9532c":WHITE,house:WHITE,ribbon:"#86bd1e",seat:"#2d6f8f",
      decals:(S,D,U)=>[[words("Gozo Fast Ferry","#ffffff","italic 900",1024,128),9.4,1.15,-8.6,1.15,.03],[paint("fast",512,128,(g,w,h)=>{
          g.lineWidth=24;g.lineCap="round";g.strokeStyle="#1f8b93";g.beginPath();g.arc(130,6,92,.15,2.9);g.stroke();g.strokeStyle="#edb52d";g.beginPath();g.arc(330,122,62,3.4,6.1);g.stroke();g.strokeStyle="#d9532c";g.beginPath();g.arc(470,20,40,.4,2.7);g.stroke(); }),7.6,1.75,6.6,1.0,.03]]}),
    gozo:()=>gozo("Gaudos"), comino, dghajsa,
  };
  const made=new Map();
  function ship(kind) {
    if(made.has(kind)) return made.get(kind);
    const S=KINDS[kind]();S.kind=kind;
    const shape=f=>{ const m=new Builder();f(m);return m.geometry(); };
    // The near one only when somebody comes close
    let near=null;
    S.far_=shape(m=>S.build(m,null,true));
    S.near=()=>{ if(near) return near;const g=new Builder();S.walls_??=S.walls.length;near={body:shape(m=>S.build(m,g,false)),glass:g.geometry()};return near; };
    if(S.bow) S.bow_=shape(m=>S.bow(m,LOW));
    const {long,wide}=S.gate;
    S.plank=shape(m=>{ m.box(long,.07,wide,S.kind==="gozo"?"#3f6b5b":"#9aa4a6",-long/2,-.07,0,{glow:1});
      if(wide>.6) for(const s of [-1,1]) { if(S.kind==="gozo") m.box(long,.02,.2,"#d9b92c",-long/2,.0,s*(wide/2-.14),{glow:1});rail(m,[[0,0,s*wide/2],[-long,0,s*wide/2]],false,.95,"#c9d0d1"); } });
    made.set(kind,S);return S;
  }
  // The floor under (x, z) for somebody at height y: the highest within a step
  function floorAt_(S,x,z,y) {
    let best=null;
    for(const [x0,x1,z0,z1,a,b] of S.floors) {
      if(x<x0 || x>x1 || z<z0 || z>z1) continue;
      const h=b===undefined?a:lerp(a,b,(x-x0)/(x1-x0));
      if(h<=y+.5 && h>y-1.6 && (best===null || h>best)) best=h;
    }
    return best;
  }
  const inWall=(S,x,y,z)=>S.walls.some(([a,b,c,d,e,f])=>x>a && x<b && y>c && y<d && z>e && z<f);
  // White water behind a ship that moves
  const foam=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.uTime,day:U.uDay,force:{value:1}},
    vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float t,day,force;varying vec2 u;
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      void main(){
        float s=abs(u.y-.5)*2.,a=u.x,w=.34+.5*a;
        float q=n(vec2(a*26.-t*1.6,u.y*13.))*.6+n(vec2(a*61.-t*2.1,u.y*29.))*.4;
        float arms=smoothstep(.13,.0,abs(s-w)),wash=smoothstep(w,.1,s)*(1.-a);
        float k=(arms*.75*(1.-a)+wash*.9)*smoothstep(.32,.72,q+.34*(1.-a))*smoothstep(0.,.03,a)*smoothstep(1.,.5,a)*force;
        gl_FragColor=vec4(vec3(.93,.97,.98)*min(1.,.12+day),k*.85);
      }`});
  // Lettering is no light: it darkens with the day
  ON.draw.push(()=>{ const k=.1+.9*Math.min(1,U.uDay.value);for(const m of inks) m.color.setScalar(k); });
  return {ship,floorAt:floorAt_,inWall,foam,paint:PAINT,plane:PLANE};
})();
