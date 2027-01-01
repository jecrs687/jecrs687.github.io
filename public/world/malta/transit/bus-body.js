// The buses of Malta Public Transport, outside and inside: the Otokar Kent of the town lines, the electric King Long and
// the short Otokar Vectio of Gozo and the villages. Measured and coloured after photographs (docs/WORLD.md).
// In a bus -x is ahead, +z the left side with the doors, and y = 0 the road. `n` counts metres from the nose.
"use strict";
const maltaBuses=(()=>{
  const FLOOR=.34, HIGH=.74, CEILING=2.66, HALF=1.275;
  const LIME="#86c52a", WHITE="#eceae4", DARK="#15191c", LINING="#cfd2d0", POLE="#58a83c", FABRIC="#56708f", RED="#b0383a";
  // doors: where the two doors begin and end; wheels: the axles; rows: the seats beside the aisle
  const TYPES={
    kent:{length:12,doors:[[.5,1.75],[5.3,6.6]],wheels:[2.7,8.65],rows:[3.8,4.55],make:"OTOKAR"},
    amigo:{length:10.9,doors:[[.5,1.75],[5,6.3]],wheels:[2.7,7.7],rows:[3.8,4.5],make:"KING LONG",brow:true},
    vectio:{length:9.6,doors:[[.5,1.75],[4.2,5.4]],wheels:[2.5,6.6],rows:[3.5],make:"OTOKAR"},
  };
  for(const [name,t] of Object.entries(TYPES)) {
    t.name=name;t.front=-t.length/2;t.step=t.wheels[1]-1.3;   // step: where the floor begins to rise
    t.high=[];
    for(let n=t.step+.95;n<t.length-1.35;n+=.76) t.high.push(n);
    t.seats=plan(t);
  }
  // Seats: {x,y,z} is the middle of the cushion. Everybody looks ahead. The first is the one Emma is offered
  function plan(t) {
    const out=[], X=t.front, add=(n,y,z,red)=>out.push({x:X+n,y:y+.43,z,red});
    for(const n of [...t.rows].reverse()) for(const z of [.56,-.56,1.0,-1.0]) add(n,FLOOR,z,n===t.rows[0]);
    for(const n of t.high) for(const z of [.56,-.56,1.0,-1.0]) add(n,HIGH,z);
    for(const z of [0,.48,-.48,.96,-.96]) add(t.length-.72,HIGH,z);
    return out;
  }
  const floorAtRow=(t,n)=>n>t.step+.5?HIGH:FLOOR+(HIGH-FLOOR)*clamp((n-t.step)/.5,0,1);

  // ---------- the shell ----------
  // Rings of points round the bus at rising heights, joined by plates. `cuts` are the seams along the sides.
  // paint(part, x or z, band, side) says what a plate is made of: [colour], "glass" or null for an opening.
  function shell(m,glass,lining,t,paint) {
    const f=t.front, r=-f, steps=LOW?3:5;
    const levels=[[.27,f+.11,r-.06,1.2,.3],[.36,f+.02,r-.01,1.262,.34],[.64,f,r,HALF,.36],[1.0,f+.01,r,HALF,.36],[1.08,f+.02,r,HALF,.36],
      [2.42,f+.16,r-.04,1.252,.36],[2.72,f+.2,r-.06,1.238,.36],[2.9,f+.31,r-.14,1.15,.36],[3.01,f+.56,r-.34,.95,.32],[3.05,f+1,r-.75,.55,.2]];
    const pillars=pillarsOf(t), blend=y=>f+t.doors[1][1]+.16+Math.max(0,y-.36)*1.05;
    const cuts=(k,left)=>{
      const list=[];
      if(left) for(const d of t.doors) list.push(f+d[0],f+d[1]);
      if(k===5) for(const p of pillars) if(!left || !t.doors.some(d=>p>d[0]-.1 && p<d[1]+.1)) list.push(f+p-.035,f+p+.035);
      if(k!==5) list.push(blend);
      return list.sort((a,b)=>(a.call?a(1):a)-(b.call?b(1):b));
    };
    function ring([y,a,b,w,c],k) {
      const pts=[], row=(part,list,at)=>list.forEach((v,i)=>pts.push([...at(v),part,i]));
      const sides=left=>[a+c,...cuts(k,left).map(x=>clamp(x.call?x(y):x,a+c,b-c)),b-c];
      const corner=(part,x,z,from)=>{ for(let i=0;i<=steps;i++) { const q=from+i/steps*Math.PI/2;pts.push([x+c*Math.cos(q),z+c*Math.sin(q),Math.cos(q),Math.sin(q),part,i]); } };
      row("left",sides(true),x=>[x,w,0,1]);
      corner("rearL",b-c,w-c,Math.PI/2);
      // from the left side round the back to the right side
      for(const p of pts.splice(-steps-1).reverse()) pts.push(p);
      row("rear",[w-c,0,c-w],z=>[b,z,1,0]);
      corner("rearR",b-c,c-w,-Math.PI/2);for(const p of pts.splice(-steps-1).reverse()) pts.push(p);
      row("right",sides(false).reverse(),x=>[x,-w,0,-1]);
      corner("frontR",a+c,c-w,Math.PI);for(const p of pts.splice(-steps-1).reverse()) pts.push(p);
      row("front",[c-w,0,w-c],z=>[a,z,-1,0]);
      corner("frontL",a+c,w-c,Math.PI/2);for(const p of pts.splice(-steps-1).reverse()) pts.push(p);
      pts.push(pts[0]);
      return pts.map(([x,z,nx,nz,part,i])=>({x,y,z,nx,nz,part,i}));
    }
    for(let k=1;k<levels.length;k++) {
      const low=ring(levels[k-1],k), high=ring(levels[k],k), rise=levels[k][0]-levels[k-1][0];
      for(let i=1;i<low.length;i++) {
        const a=low[i-1],b=low[i],c=high[i-1],d=high[i];
        if(a.part!==b.part || Math.hypot(a.x-b.x,a.z-b.z)+Math.hypot(c.x-d.x,c.z-d.z)<.004) continue;
        const sideways=a.part==="left"||a.part==="right", mid=sideways?(a.x+b.x+c.x+d.x)/4:(a.z+b.z+c.z+d.z)/4;
        const what=paint(a.part,mid-(sideways?f:0),k,sideways?mid>blend((a.y+c.y)/2):0);
        if(!what) continue;
        const pane=what==="glass";
        const into=pane && glass ? glass : m, tag=pane?10:9, rgb=pane?null:rgbOf(what);
        const at=into.n;
        into.room(4,6);
        for(const p of [a,b,c,d]) {
          const out=p===a||p===b?k-1:k, lean=(Math.abs(p.nx)>.5?(p.nx>0?levels[k-1][2]-levels[k][2]:levels[k][1]-levels[k-1][1]):levels[k-1][3]-levels[k][3])/rise;
          const len=127/Math.hypot(p.nx,lean,p.nz), j=into.v(p.x,p.y,p.z,...(rgb||[40,60,76]),tag);
          if(pane) { into.col[4*j]=Math.round((p.z/HALF+1)*127.5);into.col[4*j+1]=out===k?255:0;into.col[4*j+2]=Math.round(Math.max(0,-p.nx)*255); }
          into.lit[4*j]=128+len*(into.c*p.nx+into.s*p.nz);into.lit[4*j+1]=128+len*lean;into.lit[4*j+2]=128+len*(into.c*p.nz-into.s*p.nx);
        }
        into.t(at,at+1,at+3);into.t(at,at+3,at+2);
        if(!lining || pane || k<2) continue;
        // The same plate from inside, four centimetres further in
        const tone=rgbOf(k<4?"#8b959c":k>6?"#e4e6e3":a.part==="front"&&k>5?DARK:LINING), g=m.n;
        m.room(4,6);
        for(const p of [a,b,c,d]) m.v(p.x-p.nx*.04,p.y-(k>6?.04:0),p.z-p.nz*.04,...tone);
        m.t(g,g+3,g+1);m.t(g,g+2,g+3);
      }
    }
    // the roof
    const [y,a,b,w]=levels.at(-1);
    m.box(b-a,.02,w*2,WHITE,(a+b)/2,y-.02,0,{glow:1});
    if(lining) m.box(t.length-1.1,.02,2.1,"#e4e6e3",.1,CEILING+.1,0);
  }
  const pillarsOf=t=>{ const [a,b]=t.doors, list=[a[1]+.12];for(let n=a[1]+1.5;n<b[0]-.5;n+=1.45) list.push(n);list.push(b[0]-.1,b[1]+.1);
    for(let n=b[1]+1.45;n<t.length-.7;n+=1.45) list.push(n);return list; };
  const inDoor=(t,n)=>t.doors.some(d=>n>d[0] && n<d[1]);
  const painter=(t,open)=>(part,n,k,rear)=>{
    const body=rear?LIME:WHITE, front=part.startsWith("front"), back=part.startsWith("rear");
    if(part==="left" && inDoor(t,n) && k>1 && k<6) return open?null:"glass";
    if(k===1) return "#24282a";
    if(k===5) {
      if(back) return part==="rear"?LIME:DARK;
      if(front) return "glass";
      const p=pillarsOf(t).some(p=>Math.abs(p-n)<.036);
      return p||n>t.length-.75?DARK:"glass";
    }
    if(front) return k===2?LIME:k<5?DARK:k===6?(t.brow?LIME:DARK):WHITE;
    if(back) return k<7?LIME:WHITE;
    if(k===6) return t.brow?body:DARK;
    return k<5?body:WHITE;
  };

  function outside(m,t,far) {
    const f=t.front, r=-f, side=(n,y=1)=>HALF-.02*clamp((y-1.08)/1.34,0,1);
    m.box(t.length-.7,.1,2.1,"#101314",0,.2,0);
    // Batteries or the cooler on the roof, in white boxes with sloping ends
    for(const [n,l] of t.name==="amigo"?[[2.5,2.6],[t.length-2.6,2.9]]:[[3,1.4],[t.length-2.4,2.4]]) m.box(l,.2,1.66,"#dedfd9",f+n,2.99,0,{glow:1,tx:.94,tz:.88});
    // The back: a dark window, the engine lid with its slats, lamps and plate
    m.box(.03,.62,1.5,"#1d262c",r-.005,1.5,0,{glow:1});
    m.box(.03,.5,1.7,"#3c5a14",r+.002,.66,0,{glow:1});
    if(!far) for(let i=0;i<6;i++) m.box(.02,.02,1.6,"#27390f",r+.018,.7+i*.07,0);
    for(const s of [-1,1]) {
      m.box(.04,.42,.13,"#8d1a1c",r-.002,.72,s*1.06,{glow:1});
      m.box(.04,.1,.13,"#d98a34",r-.002,1.16,s*1.06,{glow:1});
      // Headlamps: a dark housing with two round lamps
      m.box(.05,.2,.42,"#191c1e",f+.01,.66,s*.88);
      for(const z of [.78,.98]) m.box(.02,.12,.13,"#eef3f2",f-.018,.7,s*z,{glow:1});
      for(const n of t.wheels) {
        const x=f+n, k=far?8:18, z=s*(HALF+.004), top=(q,i)=>{ const a=Math.PI*(-.11+1.22*i/k);return [x+q*Math.cos(a),.5+q*Math.sin(a),z]; };
        m.room(k+2,k*3);
        const hub=m.v(x,.3,z,14,15,16);
        for(let i=0;i<=k;i++) { m.v(...top(.585,i),14,15,16);if(i) s>0?m.t(hub,hub+i,hub+i+1):m.t(hub,hub+i+1,hub+i); }
        if(!far) for(let i=1;i<=k;i++) m.beam(top(.59,i-1),top(.59,i),.017,"#23272a");
      }
      if(far) continue;
      m.beam([f+.22,2.6,s*1.17],[f-.16,2.42,s*1.36],.022,DARK);
      m.box(.1,.46,.2,DARK,f-.18,1.96,s*1.36);
      m.box(.012,.38,.15,"#8fa3ad",f-.127,2,s*1.36,{glow:2});
      for(let n=3.7;n<t.length-1;n+=2.1) if(s<0 || !inDoor(t,n)) m.box(.09,.045,.02,"#d98a34",f+n,.72,s*side(n),{glow:1});
    }
    m.box(.04,.24,1.44,"#0b0d0e",f+.165,2.44,0);   // the housing of the display
    if(far) return;
    for(const s of [-1,1]) m.beam([f-.005,1.12,s*.1],[f+.07,1.8,s*.5],.011,"#101314");
    // The white chin in the shape of a V, the maker's name and the plates
    if(!t.brow) for(const s of [-1,1]) m.beam([f-.012,1.02,s*.84],[f-.012,.7,s*.14],.022,WHITE,{glow:1});
    maltaCars.lettering(m,t.make,.014,f-.022,.86,-1,null,"#d9dcdb");
    for(const s of [-1,1]) m.box(.03,.12,.5,"#eeeae0",s*(r+.012),.4,0,{glow:1});
  }

  // ---------- inside ----------
  function inside(m,t) {
    const f=t.front, L=t.length, raised=t.step+.5;
    const floor=(a,b,y)=>{ m.box(b-a,.05,2.44,"#3d6391",f+(a+b)/2,y-.05,0);for(const s of [-1,1]) m.box(b-a,.06,.03,"#77808a",f+(a+b)/2,y,s*1.215); };
    floor(.25,t.step,FLOOR);floor(t.step,t.step+.25,(FLOOR+HIGH)/2);floor(t.step+.25,L-.1,HIGH);
    for(const [n,y] of [[t.step,(FLOOR+HIGH)/2],[t.step+.25,HIGH]]) m.box(.05,.03,2.4,"#e5c226",f+n+.02,y,0);
    for(const d of t.doors) m.box(d[1]-d[0]-.06,.012,.12,"#e5c226",f+(d[0]+d[1])/2,FLOOR,1.17);
    // Boxes over the front wheels with a shelf for bags, and the driver's place behind glass on the right
    const w=t.wheels[0];
    for(const s of [-1,1]) m.box(1.25,.56,.56,"#9aa3a8",f+w,FLOOR,s*.95);
    m.box(.5,.55,2.1,"#23282b",f+.5,FLOOR+.3,0,{tx:.7});             // dashboard
    m.box(.05,1.0,.86,"#aab1b4",f+2.02,FLOOR,-.8);                    // wall behind the driver
    m.box(1.15,.72,.05,"#aab1b4",f+1.42,FLOOR,-.36);                  // the driver's door, and the ticket machine on it
    m.box(.2,.34,.16,"#20282c",f+1.2,FLOOR+.72,-.27);m.box(.02,.14,.11,"#58c0e0",f+1.31,FLOOR+.86,-.27,{glow:ALWAYS});
    m.box(.46,.12,.5,"#2b3136",f+1.62,FLOOR+.36,-.82);m.box(.12,.66,.48,"#2b3136",f+1.88,FLOOR+.42,-.82);m.box(.3,.34,.3,"#1b1f22",f+1.62,FLOOR,-.82);
    for(let i=0;i<12;i++) { const q=i=>[f+1.02+.13*Math.cos(i*TAU/12),FLOOR+.84+.16*Math.cos(i*TAU/12),-.82+.21*Math.sin(i*TAU/12)];m.beam(q(i),q(i+1),.014,"#14171a"); }
    // Seats in dark shells
    for(const s of t.seats) {
      const y=s.y-.43, col=s.red?RED:FABRIC;
      m.box(.4,.07,.42,col,s.x,y+.36,s.z);m.box(.08,.56,.42,col,s.x+.2,y+.42,s.z);
      m.box(.05,.66,.44,"#2a3036",s.x+.255,y+.34,s.z);m.box(.36,.04,.44,"#2a3036",s.x+.02,y+.33,s.z);
      if(Math.abs(s.z)>.8 || s.z===0) m.box(.1,.34,.1,"#565f66",s.x+.05,y,s.z*.84);
      if(Math.abs(s.z)>.5 && Math.abs(s.z)<.6) { m.beam([s.x+.25,y+.98,s.z-Math.sign(s.z)*.17],[s.x+.25,y+1.1,s.z-Math.sign(s.z)*.17],.014,POLE);m.beam([s.x+.25,y+1.1,s.z-Math.sign(s.z)*.17],[s.x+.25,y+1.1,s.z+.05*Math.sign(s.z)],.014,POLE); }
    }
    // The bay for wheelchairs and prams opposite the middle door
    const bay=(t.doors[1][0]+t.doors[1][1])/2;
    m.box(.09,.9,.44,RED,f+t.doors[1][0]-.05,FLOOR+.42,-.92);m.beam([f+bay-.5,FLOOR+.86,-1.17],[f+bay+.6,FLOOR+.86,-1.17],.017,POLE);
    // Poles: green, with a yellow piece and the stop button at the height of a hand
    const pole=(n,z,button)=>{
      const y=floorAtRow(t,n);
      m.cyl(.017,.017,CEILING-y+.06,LOW?5:8,POLE,f+n,y,z);
      if(!button) return;
      m.cyl(.021,.021,.24,LOW?5:8,"#e8c62c",f+n,y+.95,z);m.box(.045,.09,.05,"#d8342c",f+n-.03,y+1.02,z);
    };
    pole(t.doors[0][1]+.06,.5,true);pole(t.doors[1][0]-.12,.42,true);pole(t.doors[1][1]+.12,.42,true);pole(t.doors[1][1]+.12,-.42);
    for(const n of [...t.rows,...t.high]) pole(n+.25,(n*10|0)%2?.36:-.36,n>4);
    for(const s of [-1,1]) {
      m.beam([f+2.2,2.16,s*.4],[f+L-1,2.16,s*.4],.016,POLE);
      for(let n=2.4;n<L-1;n+=1.6) m.beam([f+n,2.16,s*.4],[f+n,CEILING+.1,s*.52],.012,POLE);
      if(!LOW) for(let n=2.9;n<L-1.2;n+=.8) { m.beam([f+n,2.15,s*.4],[f+n,1.93,s*.4],.012,"#17191b");m.box(.03,.05,.13,"#17191b",f+n,1.86,s*.4); }
      m.box(L-2.2,.03,.12,"#fbfbf4",f+L/2+.3,CEILING+.06,s*.78,{glow:NIGHT});   // light strips
      m.box(L-2.2,.1,.24,"#b9bfbf",f+L/2+.3,CEILING-.02,s*1.06);                 // air channel
    }
    if(!LOW) for(let n=3;n<L-1;n+=1.5) for(let i=0;i<5;i++) m.box(.5,.012,.02,"#8f9696",f+n,CEILING+.085,-.14+i*.07);
    m.box(.14,.24,1.3,"#14181a",f+1.02,2.38,0);                                 // the inner display
  }
  // One leaf of a door, hinged at x = 0 and reaching to +x
  function leaf(m,wide) {
    const h=2.02;
    for(const x of [.03,wide-.03]) m.box(.055,h,.045,DARK,x,0,0);
    for(const y of [0,.95,h-.06]) m.box(wide,.06,.045,DARK,wide/2,y,0);
    m.beam([wide-.1,.8,-.05],[wide-.1,1.5,-.05],.014,"#e8c62c");
  }
  const leafGlass=(m,wide)=>m.pane(wide-.06,1.95,"#31424b",wide/2,.03,0,{glow:1});

  // ---------- the glass ----------
  // Dark from outside with the sky in it, and almost nothing from inside
  const GLASS=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,extensions:{derivatives:true},
    uniforms:{day:U.uDay,night:U.uNight},
    vertexShader:`varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform float day,night;varying vec3 at;
      void main(){
        vec3 v=normalize(at),n=normalize(cross(dFdx(at),dFdy(at)));
        float f=pow(1.-abs(dot(n,v)),3.);
        vec3 r=reflect(v,n),sky=mix(vec3(.3,.31,.3),mix(vec3(.72,.8,.85),vec3(.35,.55,.75),clamp(r.y*1.4,0.,1.)),smoothstep(-.05,.12,r.y))*min(1.,day)*(1.-.5*night);
        if(gl_FrontFacing) gl_FragColor=vec4(mix(vec3(.05,.08,.09),sky,.2+.7*f),.42+.45*f-.12*night);
        else gl_FragColor=vec4(sky,.05+.22*f);
      }`});

  // ---------- displays ----------
  // Amber letters on black, painted once for every text
  const texts=new Map();
  function board(text,w=512,h=72,color="#ffab2e") {
    const key=text+w+color;
    if(texts.has(key)) return texts.get(key);
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const g=c.getContext("2d");
    g.fillStyle="#0a0c0d";g.fillRect(0,0,w,h);
    g.font="700 "+h*.74+"px 'Zen Kaku Gothic New', Arial, sans-serif";g.textBaseline="middle";g.fillStyle=color;
    const [number,...rest]=text.split("|"), right=rest.join("");
    g.textAlign="left";g.fillText(number,h*.2,h*.54);
    const x=right?h*.2+g.measureText(number).width+h*.4:0;
    if(right) g.fillText(right,x,h*.54,w-x-h*.15);
    // the dots of the display
    g.fillStyle="rgba(10,12,13,.45)";
    for(let i=0;i<w;i+=4) g.fillRect(i,0,1,h);
    for(let i=0;i<h;i+=4) g.fillRect(0,i,w,1);
    const map=new THREE.CanvasTexture(c);map.anisotropy=4;
    const made=new THREE.MeshBasicMaterial({map});
    texts.set(key,made);
    if(texts.size>40) { const [old,m]=texts.entries().next().value;texts.delete(old);m.map.dispose();m.dispose(); }
    return made;
  }

  // ---------- one bus ----------
  // near: with its inside and open windows, for a bus that dress() gives glass and doors. mid and far: closed
  const made=new Map();
  function geometries(t) {
    if(made.has(t)) return made.get(t);
    const build=f=>{ const m=new Builder();f(m);return m.geometry(); }, glass=new Builder(), wide=(t.doors[0][1]-t.doors[0][0])/2;
    const got={near:build(m=>{ shell(m,glass,true,t,painter(t,true));outside(m,t,false);inside(m,t); }),glass:glass.geometry(),
      mid:build(m=>{ shell(m,null,false,t,painter(t,false));outside(m,t,LOW); }),far:build(m=>{ shell(m,null,false,t,painter(t,false));outside(m,t,true); }),
      leaf:build(m=>leaf(m,wide)),pane:build(m=>leafGlass(m,wide))};
    made.set(t,got);return got;
  }
  const plane=new THREE.PlaneGeometry(1,1);
  // The displays of a bus, and the glass and doors that only show from close by
  function dress(car,number,to,fleet) {
    const t=car.shape.type, g=geometries(t), f=t.front, signs=new THREE.Group(), cabin=new THREE.Group();
    const sign=(group,mat,w,h,x,y,z,ry)=>{ const p=new THREE.Mesh(plane,mat);p.scale.set(w,h,1);p.position.set(x,y,z);p.rotation.y=ry;group.add(p);return p; };
    const pane=new THREE.Mesh(g.glass,GLASS);pane.renderOrder=3;cabin.add(pane);
    const leaves=[];
    for(const [a,b] of t.doors) for(const [n,turn] of [[a,0],[b,Math.PI]]) {
      const leaf=new THREE.Group(), window=new THREE.Mesh(g.pane,GLASS);
      window.renderOrder=3;leaf.add(new THREE.Mesh(g.leaf,MAT),window);
      leaf.position.set(f+n,.37,HALF-.045);leaf.rotation.y=turn;cabin.add(leaf);
      leaves.push([leaf,turn,turn?-1:1]);
    }
    const plate=board("BUS·"+fleet,192,48,"#e9e6da");
    sign(signs,board(number+"|"+to),1.36,.19,f+.143,2.56,0,-Math.PI/2);
    sign(signs,board(number+"|"+to),.9,.15,f+t.doors[0][1]+1.1,2.3,HALF-.008,0);
    sign(signs,board(number,192,72),.45,.21,-f+.016,2.05,0,Math.PI/2);
    for(const s of [-1,1]) sign(signs,plate,.45,.1,s*(-f+.03),.46,0,s*Math.PI/2);
    const next=sign(cabin,board(" "),1.2,.17,f+1.095,2.5,0,Math.PI/2);
    car.mesh.add(signs,cabin);cabin.visible=false;
    return {cabin,say(text) { next.material=board(text,640,90); },
      open(k) { const q=smooth(0,1,k)*1.45;for(const [leaf,turn,s] of leaves) leaf.rotation.y=turn+s*q; }};
  }
  // For the traffic
  const shape=t=>vehicleRig.shape("bus-"+t.name,{bus:true,type:t.name});
  const chassis=t=>({bus:true,type:t,length:t.length,half:HALF,front:-t.front-t.wheels[0],back:t.wheels[1]+t.front,track:1.145,wheel:"bus",radius:.48,
    lamps:[[-t.front+.02,.92,1.06,.03,.2,.11,false],[t.front-.02,.76,.88,.04,.13,.3,true]]});
  // A standing bus, as part of a street
  function body(m,t,far) {
    shell(m,null,false,t,painter(t,false));outside(m,t,far);
    if(far) return;
    maltaCars.lettering(m,"13 VALLETTA",.031,t.front+.143,2.55,-1,null,"#ffae3d",ALWAYS);
    for(const s of [-1,1]) maltaCars.lettering(m,"BUS 413",.0165,s*(-t.front+.03),.465,s,null,"#181818");
  }

  // Where a passenger may walk: the height of the floor at (x, z), or null. Given for the middle of the body
  function walk(t,x,z) {
    const n=x-t.front, [a,b]=t.doors;
    const ok=Math.abs(z)<.2 && n>1.2 && n<t.length-1 || n>.55 && n<1.95 && z>-.12 && z<1.02 && !(n>1.9) || n>b[0]+.08 && n<b[1]-.05 && z>-.95 && z<1.02;
    return ok?floorAtRow(t,n):null;
  }
  return {TYPES,HALF,FLOOR,GLASS,chassis,shape,body,geometries,dress,walk,board};
})();
