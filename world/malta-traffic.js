// Moving traffic for Malta. Cars follow the carriageways of the atlas, keep to
// the left, obey one-way streets, give way at junctions and stop for people.
// The lanes are rebuilt with every local tile. A car keeps the piece of road
// ahead of it, so it drives on undisturbed while the network changes.
"use strict";
// Which kerbs of a road take parked vehicles, and how much of it they use.
// Parking never narrows a street below the width that its traffic needs.
function maltaKerbs(f) {
  if(f.type!==100 || f.val<4 || f.val>8 || f.portomaso || f.esplanade || f.shoulder || f.walk || f.flags&32) return [];
  const oneWay=!!(f.flags&16), need=oneWay?2.7:3.8, side=hash2(f.id,22)<.5?-1:1;
  const bikes=f.val-1.95<need;
  if(f.val-(bikes?1:1.95)<need) return [];
  const row={side,bikes,depth:bikes?1:1.95};
  const both=f.val>=6.7 && f.flags&24 && f.val-3.9>=need;
  return both?[row,{...row,side:-side}]:[row];
}
const maltaTraffic=(()=>{
  const cars=[], BUS=12, CELL=16, REACH=205, TOP=LOW?9:24;
  let out=new Map(), lanes=[], total=0, filled=false, timer=0;
  const right=(x,z)=>[-z,x];   // to the right of the direction of travel
  const cell=(x,z)=>Math.floor(x/CELL)*100003+Math.floor(z/CELL);

  // ---------- lanes ----------
  const drivable=f=>f.type===100 && !f.walk && !f.gravel && !f.shoulder && f.val>=3.9;
  // Offset of a lane from the middle of the road, to the right of the drawn line.
  function offsets(f) {
    const half=f.val/2;
    let a=-half,b=half;
    for(const k of maltaKerbs(f)) if(k.side<0) a+=k.depth; else b-=k.depth;
    const w=b-a;
    if(f.flags&16) return w<2.4?[]:[[1,w>6?a+w*.32:(a+b)/2]];
    if(w<3.75) return [];
    const q=Math.min(w/4,1.75);
    return [[1,Math.max(a+.95,(a+b)/2-q)],[-1,Math.min(b-.95,(a+b)/2+q)]];
  }
  // Nothing solid, no steps, no water and no gathering of people on the lane.
  function open(x,z,y) {
    if(malta.distance(x,z)<1.1 || paceville.inLane(x,z) || maltaStreets.ursulaLane(x,z) ||
      maltaRoads.limits(x,z) || maltaStairs.near(x,z,.9)) return false;
    const h=groundH(x,z);
    if(y!==null && Math.abs(h-y)>.62) return false;
    if(malta.roofs.get(keyOf(x,z))?.some(({f,top})=>top>h+.3 && malta.inside(f,x,z))) return false;
    let free=true;
    solidsNear(x,z,s=>{
      if(!free || s.y1<h+.3 || s.y0>h+1.6) return;
      const dx=x-s.x,dz=z-s.z;
      if(s.r) free=Math.hypot(dx,dz)>s.r+.93;
      else free=Math.hypot(Math.max(0,Math.abs(s.c*dx-s.s*dz)-s.w),Math.max(0,Math.abs(s.s*dx+s.c*dz)-s.d))>.93;
    });
    return free && !maltaPeople.walkers.some(w=>w.still && Math.abs(w.still[0]-x)<1.3 && Math.abs(w.still[1]-z)<1.3);
  }
  function survey(x,z,list) {
    const roads=list.filter(drivable), grid=new Map(), segs=[];
    for(const f of roads) for(let i=1;i<f.pts.length;i++) {
      const [a,b]=f.pts[i-1],[c,d]=f.pts[i],len=Math.hypot(c-a,d-b);
      if(len<.05 || Math.max(a,c)<x-REACH || Math.min(a,c)>x+REACH || Math.max(b,d)<z-REACH || Math.min(b,d)>z+REACH) continue;
      const s={f,a,b,dx:c-a,dz:d-b,len,cuts:[0,1]};
      segs.push(s);
      for(let u=Math.floor((Math.min(a,c)-1)/CELL);u<=Math.floor((Math.max(a,c)+1)/CELL);u++)
        for(let v=Math.floor((Math.min(b,d)-1)/CELL);v<=Math.floor((Math.max(b,d)+1)/CELL);v++) {
          const k=u*100003+v;
          if(!grid.has(k)) grid.set(k,[]);
          grid.get(k).push(s);
        }
    }
    // Streets meet where they share a point, where one ends on the other and
    // where two cross. The atlas leaves out some of the shared points.
    for(const f of roads) for(const [u,v] of f.pts) for(const s of grid.get(cell(u,v))||[]) {
      if(s.f===f) continue;
      const t=((u-s.a)*s.dx+(v-s.b)*s.dz)/s.len/s.len;
      if(t*s.len>.8 && (1-t)*s.len>.8 && Math.hypot(u-s.a-t*s.dx,v-s.b-t*s.dz)<.8) s.cuts.push(t);
    }
    for(const box of grid.values()) for(let i=0;i<box.length;i++) for(let j=0;j<i;j++) {
      const p=box[i],q=box[j],den=p.dx*q.dz-p.dz*q.dx;
      if(p.f===q.f || Math.abs(den)<.05*p.len*q.len) continue;
      const t=((q.a-p.a)*q.dz-(q.b-p.b)*q.dx)/den, r=((q.a-p.a)*p.dz-(q.b-p.b)*p.dx)/den;
      if(t<0||t>1||r<0||r>1) continue;
      if(t*p.len>.8 && (1-t)*p.len>.8) p.cuts.push(t);
      if(r*q.len>.8 && (1-r)*q.len>.8) q.cuts.push(r);
    }
    const nodes=new Map();
    function node(u,v) {
      const i=Math.floor(u),j=Math.floor(v);
      for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) {
        const n=nodes.get(a*100003+b);
        if(n && Math.hypot(n.x-u,n.z-v)<.9) return n;
      }
      const n={x:u,z:v,key:Math.round(u)+","+Math.round(v),roads:0,wide:0};
      nodes.set(i*100003+j,n);
      return n;
    }
    lanes=[]; out=new Map();
    for(const s of segs) {
      const cuts=[...new Set(s.cuts)].sort((a,b)=>a-b), ways=offsets(s.f);
      for(let i=1;i<cuts.length;i++) {
        if((cuts[i]-cuts[i-1])*s.len<.3) continue;
        const p=node(s.a+cuts[i-1]*s.dx,s.b+cuts[i-1]*s.dz), q=node(s.a+cuts[i]*s.dx,s.b+cuts[i]*s.dz);
        if(p===q) continue;
        p.roads++; q.roads++;
        p.wide=Math.max(p.wide,s.f.val); q.wide=Math.max(q.wide,s.f.val);
        for(const [dir,side] of ways) {
          const [A,B]=dir>0?[p,q]:[q,p], len=Math.hypot(B.x-A.x,B.z-A.z), dx=(B.x-A.x)/len, dz=(B.z-A.z)/len;
          const [rx,rz]=right(dx,dz), o=dir*side;
          lanes.push({from:A,to:B,len,dx,dz,road:s.f,major:!!(s.f.flags&32),x:A.x+rx*o,z:A.z+rz*o,o:side,dir,
            pace:s.f.flags&32?9.2:s.f.val>5.4?7.4:6});
        }
      }
    }
    // Where a wall or a step stands too close, look for room on either side.
    lanes=lanes.filter(l=>{
      const n=Math.max(1,Math.ceil(l.len/2.2)), inset=Math.min(.45,1.6/l.len);
      const [rx,rz]=right(l.dx,l.dz), sides=l.road.flags&16?[0,.35,-.35,.65,-.65]:[0,l.dir>0?-.3:.3];
      return sides.some(e=>{
        const a=l.x+rx*e*l.dir,b=l.z+rz*e*l.dir;
        let y=null;
        for(let i=0;i<=n;i++) {
          const t=l.len*lerp(inset,1-inset,i/n),u=a+l.dx*t,v=b+l.dz*t;
          if(!open(u,v,y)) return false;
          y=groundH(u,v);
        }
        l.x=a;l.z=b;return true;
      });
    });
    // Remove blind ends, so that nobody drives into a street without a way out.
    // Roads that leave the tile stay: the next tile continues them.
    for(let changed=true;changed;) {
      out=new Map();
      for(const l of lanes) { if(!out.has(l.from)) out.set(l.from,[]); out.get(l.from).push(l); }
      const before=lanes.length;
      lanes=lanes.filter(l=>Math.max(Math.abs(l.to.x-x),Math.abs(l.to.z-z))>REACH-45 ||
        out.get(l.to)?.some(n=>turnOf(l,n)>-.9));
      changed=lanes.length<before;
    }
    rings();
    total=0;
    const named=new Map();
    for(const l of lanes) { total+=l.len; named.set(l.from.key+">"+l.to.key+l.o.toFixed(1),l); }
    // Hand the cars over to the new network. The road ahead is already known.
    for(const c of cars) {
      const l=c.lane;
      if(l) c.lane=named.get(l.from.key+">"+l.to.key+l.o.toFixed(1)) || null;
      if(!c.lane) c.end=true;
    }
  }
  // Roundabouts: one-way circles, driven clockwise, no longer than 130 m.
  function rings() {
    for(const l of lanes) {
      if(l.ring || !(l.road.flags&16)) continue;
      const path=[l];
      let turn=0,len=l.len;
      while(len<130) {
        const a=path[path.length-1];
        // Always the sharpest way round to the right.
        const n=(out.get(a.to)||[]).filter(n=>n.road.flags&16 && turnOf(a,n)>-.3)
          .sort((p,q)=>Math.atan2(a.dx*q.dz-a.dz*q.dx,turnOf(a,q))-Math.atan2(a.dx*p.dz-a.dz*p.dx,turnOf(a,p)))[0];
        if(!n) break;
        turn+=Math.atan2(a.dx*n.dz-a.dz*n.dx,turnOf(a,n));
        if(n===l) { if(turn>5.5 && turn<7) { const ring={length:len};for(const p of path) p.ring=ring; } break; }
        if(path.includes(n)) break;
        path.push(n);len+=n.len;
      }
    }
  }
  const turnOf=(a,b)=>a.dx*b.dx+a.dz*b.dz;   // cosine: 1 straight on, -1 back

  // ---------- the road ahead of one car ----------
  // A list of points half a metre to a metre apart, each with a speed limit.
  // Lane pieces are joined by curves inside the junctions.
  function push(c,x,z,v) {
    const q=c.path,l=q[q.length-1],d=l?Math.hypot(x-l.x,z-l.z):0;
    if(l && d<.05) return;
    q.push({x,z,v,d:l?l.d+d:0});
  }
  // Room for the mirrors where a road bends round the corner of a house.
  function wide(x,z) {
    const o={x,z};
    for(let i=0;i<2;i++) pushOut(o,groundH(o.x,o.z)+.1,1.12);
    return Math.hypot(o.x-x,o.z-z)<.75?[o.x,o.z]:[x,z];
  }
  // The curve from lane l into lane n. Both lane lines meet in its corner.
  function bend(l,n,scale) {
    const t=turnOf(l,n), sharp=t<.94, room=l.to.wide, near=l.dx*n.dz-l.dz*n.dx<0;
    const cut=L=>scale*Math.min(L.len*.46,sharp?near?clamp(room*.5+.4,2.4,4.4):clamp(room*.5+1.5,2.8,6.6):1.6);
    const p=cut(l),q=cut(n), ax=l.x+l.dx*(l.len-p), az=l.z+l.dz*(l.len-p), bx=n.x+n.dx*q, bz=n.z+n.dz*q;
    const den=l.dx*n.dz-l.dz*n.dx;
    let cx=(ax+bx)/2,cz=(az+bz)/2;
    if(Math.abs(den)>.2) {
      const k=((bx-ax)*n.dz-(bz-az)*n.dx)/den;
      if(k>0 && k<p+9) { cx=ax+l.dx*k; cz=az+l.dz*k; }
    }
    return {p,ax,az,bx,bz,at:u=>{ const w=1-u;return [w*w*ax+2*w*u*cx+u*u*bx,w*w*az+2*w*u*cz+u*u*bz]; }};
  }
  // How far a curve reaches back from the corner: 1, less where a wall is
  // close, or 0 where a car can't turn at all. Remembered for each pair.
  function reach(l,n) {
    l.turns ||= new Map();
    if(!l.turns.has(n)) l.turns.set(n,[1,.6,.35].find(s=>{ const b=bend(l,n,s);return [.2,.35,.5,.65,.8].every(u=>open(...b.at(u),null)); })||0);
    return l.turns.get(n);
  }
  function extend(c) {
    while(c.lane && c.path[c.path.length-1].d-c.at<52) {
      const l=c.lane;
      let choice=(out.get(l.to)||[]).filter(n=>turnOf(l,n)>-.86 && (!c.shape.bus || n.major && turnOf(l,n)>-.1));
      const clear=choice.filter(n=>reach(l,n));
      if(clear.length) choice=clear;
      if(!choice.length) { c.lane=null; c.end=true; return; }
      let sum=0;
      const weight=choice.map(n=>{
        const t=turnOf(l,n), same=n.road.id===l.road.id?1.6:1;
        return sum+=same*(n.major?1.5:.8)*(t>.86?3:t>-.3?1:.3)*(Math.abs(n.o-l.o)<1.6||n.dir!==l.dir?1:.15);
      });
      const dice=Math.random()*sum, n=choice[weight.findIndex(w=>w>=dice)];
      const t=turnOf(l,n), junction=l.to.roads>2, {p,ax,az,bx,bz,at}=bend(l,n,reach(l,n)||.35);
      push(c,...wide(ax,az),l.pace);
      const enter=c.path[c.path.length-1].d;
      const chord=Math.hypot(bx-ax,bz-az), steps=Math.max(2,Math.ceil(chord/.8));
      const limit=clamp(Math.sqrt(2.1*chord/Math.max(.05,Math.acos(clamp(t,-1,1)))),2.4,n.pace);
      for(let i=1;i<=steps;i++) {
        push(c,...wide(...at(i/steps)),i<steps?limit:n.pace);
      }
      if(junction) c.gates.push({key:l.to.key,in:Math.max(c.at,enter-merge(l,p)),out:c.path[c.path.length-1].d,from:l.from.key,to:n.to.key,rank:l.ring?2:l.major?1:0,ring:n.ring,enters:n.ring && !l.ring});
      c.lane=n;
    }
  }
  // Two streets that meet at a narrow angle share their last metres. The stop
  // line lies before the place where the lanes come within a car's width.
  function merge(l,p) {
    if(l.merge===undefined) {
      l.merge=0;
      for(const o of lanes) {
        if(o===l || o.to!==l.to || turnOf(l,o)<.3) continue;
        for(let s=0;s<16;s++) {
          const x=l.x+l.dx*(l.len-s),z=l.z+l.dz*(l.len-s),t=clamp((x-o.x)*o.dx+(z-o.z)*o.dz,-6,o.len);
          if(Math.hypot(x-o.x-o.dx*t,z-o.z-o.dz*t)>2.9) break;
          l.merge=Math.max(l.merge,s+1);
        }
      }
    }
    return Math.max(0,l.merge-p);
  }
  // Position on the path. The index only ever moves forward a little.
  const spot={x:0,z:0,v:0};
  function along(c,d) {
    const q=c.path;
    let i=c.i;
    while(i<q.length-2 && q[i+1].d<d) i++;
    while(i>0 && q[i].d>d) i--;
    const a=q[i],b=q[Math.min(i+1,q.length-1)],t=b.d>a.d?(d-a.d)/(b.d-a.d):0;
    spot.x=lerp(a.x,b.x,t);spot.z=lerp(a.z,b.z,t);spot.v=a.v;
    return spot;
  }

  // ---------- models ----------
  const models=new Map();
  function model(n) {
    let got=models.get(n);
    if(got) return got;
    if(n===BUS) {
      const build=near=>{ const m=new Builder();tritonPlaza.bus(m,near);return m.geometry(); };
      models.set(n,got={near:build(!LOW),far:build(false),length:10.8,half:1.25,bus:true});
      return got;
    }
    const paint=["#eeeae2","#a5acb4","#19262e","#882423","#184590","#657385","#efece4","#3e444c","#eae9df","#5c8a86","#bdbfc6","#324a52"][n%12];
    const kind=[0,1,3,0,2,1,4,3,0,5,2,0][n%12], car={...maltaCars.spec(40+n*7),kind,paint};
    car.length=[3.53,4.39,4.48,4.18,4.36,4.12][kind];
    const build=far=>{ const m=new Builder();maltaCars.draw(m,car,far,true);return m.geometry(); };
    models.set(n,got={near:build(LOW),far:build(true),length:car.length,half:.83});
    return got;
  }

  // ---------- coming and going ----------
  const seen=new THREE.Frustum(),grid4=new THREE.Matrix4(),point=new THREE.Vector3();
  const inView=(x,y,z)=>seen.containsPoint(point.set(x,y+.8,z));
  function look() { seen.setFromProjectionMatrix(grid4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); }
  function enter(first) {
    if(!lanes.length) return false;
    const p=RIG.position;
    for(let tries=0;tries<24;tries++) {
      const l=lanes[Math.floor(Math.random()*lanes.length)];
      const bus=!cars.some(c=>c.shape.bus) && l.major && Math.random()<.5;
      if(l.len<(bus?14:5) || Math.random()*60>l.len) continue;
      const t=l.len*(.2+.6*Math.random()),x=l.x+l.dx*t,z=l.z+l.dz*t,d=Math.hypot(x-p.x,z-p.z);
      if(d<(first?15:36) || d>Math.min(REACH-20,RF*1.15+20) || cars.some(c=>Math.hypot(c.x-x,c.z-z)<11)) continue;
      if(!first && d<RF*.9 && inView(x,groundH(x,z),z)) continue;
      const shape=model(bus?BUS:Math.floor(Math.random()*12));
      const mesh=new THREE.Mesh(shape.near,MAT);
      mesh.receiveShadow=true;mesh.rotation.order="YXZ";
      const c={mesh,shape,length:shape.length,lane:l,path:[],gates:[],i:0,at:0,v:l.pace*.6,x,z,y:groundH(x,z),ry:0,idle:0,end:false};
      const back=Math.min(t,shape.length*.5);
      push(c,x-l.dx*back,z-l.dz*back,l.pace);push(c,x,z,l.pace);
      push(c,x+l.dx*.5,z+l.dz*.5,l.pace);
      c.at=shape.length*.5;
      if(back<shape.length*.5) c.at=back+.01;
      extend(c);
      pose(c);
      scene.add(mesh);cars.push(c);
      return true;
    }
    return false;
  }
  function remove(c) { scene.remove(c.mesh);cars.splice(cars.indexOf(c),1); }
  function clear() { while(cars.length) remove(cars[0]);filled=false; }

  // ---------- driving ----------
  function pose(c) {
    const h=c.shape.bus?2.9:c.length*.5-.63;
    let q=along(c,c.at+h);const fx=q.x,fz=q.z;
    q=along(c,Math.max(0,c.at-h));const bx=q.x,bz=q.z;
    const dx=fx-bx,dz=fz-bz,len=Math.hypot(dx,dz)||1,a=groundH(fx,fz),b=groundH(bx,bz);
    c.x=(fx+bx)/2;c.z=(fz+bz)/2;c.y=(a+b)/2;
    c.dx=dx/len;c.dz=dz/len;c.ry=Math.atan2(dx,dz);
    // The model looks towards -x. Lean it with the camber as well.
    const roll=(groundH(c.x-c.dz*.8,c.z+c.dx*.8)-groundH(c.x+c.dz*.8,c.z-c.dx*.8))/1.6;
    c.mesh.position.set(c.x,c.y,c.z);
    c.mesh.rotation.set(-Math.atan(roll),Math.atan2(c.dz,-c.dx),-Math.atan2(a-b,len));
  }
  const brake=(gap,b=2.6)=>Math.sqrt(2*b*Math.max(0,gap));
  // A junction lets one stream through at a time. The main road goes first.
  function mayEnter(c,g) {
    for(const o of cars) {
      if(o===c) continue;
      for(const e of o.gates) {
        if(e.key!==g.key || o.at-o.length*.5>e.out) continue;
        if(e.held) { if(e.from!==g.from) return false; }
        else if(e.from!==g.from && e.rank>g.rank && e.in-o.at<17 && o.v>1) return false;
        break;
      }
    }
    // A full roundabout blocks its own exits. Wait outside until there is room.
    if(g.enters && cars.filter(o=>o!==c && o.on===g.ring).length>=Math.max(2,Math.floor(g.ring.length/13))) return false;
    // Do not stop in the middle: the way out has to be free.
    const end=along(c,g.out+c.length*.5+1),x=end.x,z=end.z;
    return !cars.some(o=>o!==c && o.v<1 && Math.hypot(o.x-x,o.z-z)<c.length*.6+1.2);
  }
  function drive(c,dt) {
    const front=c.at+c.length*.5, p=RIG.position;
    let want=99,held=false;
    // Speed limits and bends ahead.
    for(let i=c.i;i<c.path.length && c.path[i].d<front+34;i++) {
      const q=c.path[i],gap=q.d-c.at;
      if(gap<-1) continue;
      want=Math.min(want,Math.sqrt(q.v*q.v+2*2.2*Math.max(0,gap-.5)));
    }
    // Junctions.
    while(c.gates.length && c.at-c.length*.5>c.gates[0].out) c.on=c.gates.shift().ring||null;
    for(const g of c.gates) {
      if(g.held) continue;
      const gap=g.in-front;
      if(gap>c.v*c.v/4+5) break;
      if(gap<-.6 || mayEnter(c,g)) { g.held=true;if(g.ring) c.on=g.ring;continue; }
      want=Math.min(want,brake(gap-.6));held=true;
      break;
    }
    // Other cars and people on the road ahead.
    const reach=Math.min(24,c.v*c.v/4.4+6);
    for(let d=.5;d<reach;d+=1.1) {
      const q=along(c,front+d-.4),x=q.x,z=q.z;
      let hit=Math.abs(p.y-c.y)<1.9 && Math.hypot(p.x-x,p.z-z)<1.45 && !flying;
      if(hit) c.polite=.6;
      if(!hit) for(const o of cars) {
        if(o===c || Math.abs(o.x-x)>7 || Math.abs(o.z-z)>7) continue;
        const u=(x-o.x)*o.dx+(z-o.z)*o.dz,v=(x-o.x)*o.dz-(z-o.z)*o.dx;
        if(Math.hypot(Math.max(0,Math.abs(u)-o.length*.5+.7),v)<.8+o.shape.half) { hit=true;break; }
      }
      if(!hit) continue;
      want=Math.min(want,brake(d-1.5,3.4));
      break;
    }
    if(c.end) want=Math.min(want,brake(c.path[c.path.length-1].d-front-.5));
    c.polite=Math.max(0,(c.polite||0)-dt);
    c.v=want>c.v?Math.min(want,c.v+1.9*dt):Math.max(want,c.v-7.5*dt,0);
    if(c.v<.04 && want<.3) c.v=0;
    c.at+=c.v*dt;
    c.idle=c.v<.15 && !c.polite?c.idle+dt:0;
    while(c.i<c.path.length-2 && c.path[c.i+1].d<c.at-c.length) c.i++;
    if(c.i>60) { c.path.splice(0,c.i-2);c.i=2; }
    extend(c);
    pose(c);
  }
  function step(dt) {
    const p=RIG.position;
    if(p.x<8000 || !lanes.length && !cars.length) { if(cars.length) clear();return; }
    dt=Math.min(.05,dt);
    if(!OPT.still && !calm) for(const c of cars) drive(c,dt);
    timer-=dt;
    if(timer<0) {
      timer=.5;look();
      const goal=Math.round(TOP*PICTURE.traffic*Math.min(1,total/3200));
      for(const c of [...cars]) {
        const d=Math.hypot(c.x-p.x,c.z-p.z),hidden=d>RF*.95 || !inView(c.x,c.y,c.z);
        if(d>Math.max(REACH,RF*1.2) || hidden && d>24 && (c.end || c.idle>9 || cars.length>goal) || c.idle>40 && d>14) remove(c);
      }
      if(!filled) { filled=true;for(let i=0;i<goal;i++) enter(true); }
      else if(cars.length<goal) enter(false);
    }
    for(const c of cars) {
      const d=Math.hypot(c.x-p.x,c.z-p.z);
      c.mesh.visible=d<RF*1.05;
      c.mesh.geometry=d<Math.min(46,RN*1.05)?c.shape.near:c.shape.far;
      c.mesh.castShadow=d<30;
    }
  }
  ON.step.push(step);
  ON.put.push(P=>{ clear(); });
  // Keep a circle, the player or a scooter, outside the bodywork.
  function shove(q,wide,y=null) {
    let hit=false;
    for(const c of cars) {
      if(Math.abs(c.x-q.x)>7 || Math.abs(c.z-q.z)>7 || y!==null && Math.abs(y-c.y)>1.35) continue;
      const u=(q.x-c.x)*c.dx+(q.z-c.z)*c.dz, v=(q.z-c.z)*c.dx-(q.x-c.x)*c.dz, a=c.length*.5, b=c.shape.half;
      const eu=u-clamp(u,-a,a),ev=v-clamp(v,-b,b),e=Math.hypot(eu,ev);
      if(e>=wide) continue;
      let nu,nv;
      if(e>1e-4) { nu=clamp(u,-a,a)+eu/e*wide;nv=clamp(v,-b,b)+ev/e*wide; }
      else { nu=u;nv=(v<0?-1:1)*(b+wide); }
      q.x=c.x+c.dx*nu-c.dz*nv;q.z=c.z+c.dz*nu+c.dx*nv;hit=true;
    }
    return hit;
  }
  return {survey,clear,shove,cars,get lanes() { return lanes; }};
})();
