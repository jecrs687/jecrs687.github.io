// Moving traffic for Malta. Cars follow the carriageways of the atlas, keep to
// the left, obey one-way streets, give way at junctions and stop for people.
// The lanes are rebuilt with every local tile. A car keeps the piece of road
// ahead of it, so it drives on undisturbed while the network changes.
// Buses follow the streets of their line (transit/lines.js) and stop where it stops.
"use strict";
// Which kerbs of a road take parked vehicles, and how much of it they use.
// Parking never narrows a street below the width that its traffic needs.
// `i`: the piece of the road, which can be narrower than the rest (streets/carriageways.js).
function maltaKerbs(f,i) {
  const [left,right]=maltaCarriageways.through(f,i), width=right-left;
  if(f.type!==100 || width<4 || f.val>8 || f.portomaso || f.clearway || f.esplanade || f.shoulder || f.walk || f.flags&32) return [];
  const oneWay=!!(f.flags&16), need=oneWay?2.7:3.8, side=hash2(f.id,22)<.5?-1:1;
  const bikes=width-1.95<need;
  if(width-(bikes?1:1.95)<need) return [];
  const row={side,bikes,depth:bikes?1:1.95};
  const both=width>=6.7 && f.flags&24 && width-3.9>=need;
  return both?[row,{...row,side:-side}]:[row];
}
const maltaTraffic=(()=>{
  const cars=[], CELL=16, REACH=205, TOP=LOW?9:24;
  let arrivals=[];
  let out=new Map(), lanes=[], laneCells=null, total=0, filled=false, timer=0;
  const everyCar=[cars,maltaRoads.cars];   // the traffic here, and the few cars with their own routes at Msida and Lija
  const right=(x,z)=>[-z,x];   // to the right of the direction of travel
  const cell=(x,z)=>Math.floor(x/CELL)*100003+Math.floor(z/CELL);

  // ---------- lanes ----------
  const drivable=f=>f.type===100 && !f.walk && !f.gravel && !f.shoulder && f.wide>=3.9;
  // Offset of a lane from the middle of the road, to the right of the drawn line.
  function offsets(f,i,from,to) {
    let [a,b]=maltaCarriageways.through(f,i,from,to);
    for(const k of maltaKerbs(f,i)) if(k.side<0) a+=k.depth; else b-=k.depth;
    const w=b-a;
    if(f.flags&16) return w<2.1?[]:[[1,w>6?a+w*.32:(a+b)/2]];
    if(w<3.75) return [];
    const q=Math.min(w/4,1.75);
    return [[1,Math.max(a+.95,(a+b)/2-q)],[-1,Math.min(b-.95,(a+b)/2+q)]];
  }
  // Streets of the atlas that belong to people on foot, whatever their width.
  const carFree=(x,z)=>paceville.inLane(x,z) && !bayStreet.road(x,z) || maltaStreets.ursulaLane(x,z) ||
    maltaRoads.limits(x,z) || maltaStairs.near(x,z,.9);
  // Nothing solid, no steps, no water and no gathering of people on the lane.
  function open(x,z,y) {
    if(malta.distance(x,z)<1.1 && stJuliansSights.bridge(x,z)==null || carFree(x,z)) return false;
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
    return free && !maltaPeople.walkers.some(w=>w.still && !w.trip && Math.abs(w.still[0]-x)<1.3 && Math.abs(w.still[1]-z)<1.3);
  }
  function survey(x,z,list) {
    const roads=list.filter(drivable), grid=new Map(), segs=[];
    for(const f of roads) for(let i=1;i<f.pts.length;i++) {
      const [a,b]=f.pts[i-1],[c,d]=f.pts[i],len=Math.hypot(c-a,d-b);
      if(len<.05 || Math.max(a,c)<x-REACH || Math.min(a,c)>x+REACH || Math.max(b,d)<z-REACH || Math.min(b,d)>z+REACH) continue;
      const s={f,i,a,b,dx:c-a,dz:d-b,len,cuts:[0,1]};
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
      // A road that bends around a house has no straight lane over its whole length: take it in short pieces.
      if(s.f.spots?.[s.i]?.length && s.len>9 && !offsets(s.f,s.i,0,1).length)
        for(let n=Math.ceil(s.len/6),k=1;k<n;k++) if(!s.cuts.some(t=>Math.abs(t-k/n)*s.len<2)) s.cuts.push(k/n);
      const cuts=[...new Set(s.cuts)].sort((a,b)=>a-b);
      for(let i=1;i<cuts.length;i++) {
        if((cuts[i]-cuts[i-1])*s.len<.3) continue;
        const p=node(s.a+cuts[i-1]*s.dx,s.b+cuts[i-1]*s.dz), q=node(s.a+cuts[i]*s.dx,s.b+cuts[i]*s.dz);
        if(p===q) continue;
        const ways=offsets(s.f,s.i,cuts[i-1],cuts[i]);
        p.roads++; q.roads++;
        p.wide=Math.max(p.wide,s.f.val); q.wide=Math.max(q.wide,s.f.val);
        for(const [dir,side] of ways) {
          const [A,B]=dir>0?[p,q]:[q,p], len=Math.hypot(B.x-A.x,B.z-A.z), dx=(B.x-A.x)/len, dz=(B.z-A.z)/len;
          const [rx,rz]=right(dx,dz), o=dir*side;
          lanes.push({from:A,to:B,len,dx,dz,road:s.f,i:s.i,major:!!(s.f.flags&32),x:A.x+rx*o,z:A.z+rz*o,o:side,dir,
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
    roundabouts();
    untangle();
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
    laneCells=null;total=0;
    arrivals=planArrivals(x,z);
    const named=new Map();
    for(const l of lanes) { total+=l.len; named.set(l.from.key+">"+l.to.key+l.o.toFixed(1),l); }
    // Hand the cars over to the new network. The road ahead is already known.
    for(const c of cars) {
      const l=c.lane;
      if(c.route) continue;
      if(l) c.lane=named.get(l.from.key+">"+l.to.key+l.o.toFixed(1)) || null;
      if(!c.lane) c.end=true;
    }
  }
  // The map leaves some roundabouts open to both directions. A ring of short
  // pieces that bends to the right all the way round is driven clockwise only.
  function roundabouts() {
    const next=new Map(), against=new Set();
    for(const l of lanes) if(!(l.road.flags&16) && l.len<16) {
      if(!next.has(l.from)) next.set(l.from,[]);
      next.get(l.from).push(l);
    }
    for(const l of lanes) {
      if(l.round || against.has(l) || !next.get(l.from)?.includes(l)) continue;
      const path=[l];
      let turn=0,len=l.len;
      while(len<90) {
        const a=path[path.length-1], n=next.get(a.to)?.find(n=>n.to!==a.from && turnOf(a,n)>.6 && rightOf(a,n)>-.05);
        if(!n) break;
        turn+=rightOf(a,n);
        if(n===l) { if(turn>5.5 && turn<7 && path.length>5) for(const p of path) p.round=true; break; }
        if(path.includes(n)) break;
        path.push(n);len+=n.len;
      }
      if(!l.round) continue;
      for(const p of path) {
        // To the middle of the road, without the lane that came the other way.
        const [rx,rz]=right(p.dx,p.dz), shift=-p.o*p.dir;
        p.x+=rx*shift;p.z+=rz*shift;p.o=0;
        for(const o of next.get(p.to)||[]) if(o.to===p.from) against.add(o);
      }
    }
    if(against.size) lanes=lanes.filter(l=>!against.has(l));
  }
  // Two carriageways that run together can put cars that come towards each other
  // on one line. Each moves to its left as far as there is room. Where that is
  // not enough, the narrower road stays without traffic.
  function untangle() {
    const boxes=new Map(), closed=new Set();
    for(const l of lanes) for(const k of new Set([0,.5,1].map(t=>cell(l.x+l.dx*l.len*t,l.z+l.dz*l.len*t)))) {
      if(!boxes.has(k)) boxes.set(k,[]);
      boxes.get(k).push(l);
    }
    // How much two lanes lack to pass each other with the wheel on the right-hand side.
    const lack=(a,b)=>{
      let most=0;
      for(let t=1;t<a.len;t+=2) {
        const x=a.x+a.dx*t-b.x, z=a.z+a.dz*t-b.z, u=x*b.dx+z*b.dz, v=z*b.dx-x*b.dz;
        if(u>0 && u<b.len && v>-1.9 && v<1.8) most=Math.max(most,1.8-v);
      }
      return most;
    };
    const free=l=>{ for(let t=1;t<l.len;t+=2.2) if(!open(l.x+l.dx*t,l.z+l.dz*t,null)) return false; return true; };
    const move=(l,by)=>{ const [rx,rz]=right(l.dx,l.dz); l.x-=rx*by;l.z-=rz*by; };
    for(const box of boxes.values()) for(let i=0;i<box.length;i++) for(let j=0;j<i;j++) {
      const a=box[i],b=box[j];
      if(a.road===b.road || turnOf(a,b)>-.7 || closed.has(a) || closed.has(b)) continue;
      const by=Math.max(lack(a,b),lack(b,a))/2;
      if(!by) continue;
      for(const l of [a,b]) { move(l,by);if(by>1.1 || !free(l)) { move(l,-by);l.stays=true; } }
      if(a.stays || b.stays) closed.add(a.road.val<b.road.val?a:b);
      a.stays=b.stays=false;
    }
    if(closed.size) lanes=lanes.filter(l=>!closed.has(l));
  }
  // Roundabouts: one-way circles, driven clockwise, no longer than 130 m.
  function rings() {
    for(const l of lanes) {
      if(l.ring || !l.round && !(l.road.flags&16)) continue;
      const path=[l];
      let turn=0,len=l.len;
      while(len<130) {
        const a=path[path.length-1];
        // Always the sharpest way round to the right.
        const n=(out.get(a.to)||[]).filter(n=>(n.round || n.road.flags&16) && turnOf(a,n)>-.3)
          .sort((p,q)=>rightOf(a,q)-rightOf(a,p))[0];
        if(!n) break;
        turn+=rightOf(a,n);
        if(n===l) { if(turn>5.5 && turn<7) { const ring={length:len};for(const p of path) p.ring=ring; } break; }
        if(path.includes(n)) break;
        path.push(n);len+=n.len;
      }
    }
  }
  const turnOf=(a,b)=>a.dx*b.dx+a.dz*b.dz;   // cosine: 1 straight on, -1 back
  const rightOf=(a,b)=>Math.atan2(a.dx*b.dz-a.dz*b.dx,turnOf(a,b));   // angle, positive to the right

  // ---------- the road ahead of one car ----------
  // A list of points half a metre to a metre apart, each with a speed limit.
  // Lane pieces are joined by curves inside the junctions.
  function push(c,x,z,v) {
    const q=c.path,l=q[q.length-1],d=l?Math.hypot(x-l.x,z-l.z):0;
    if(l && d<.05) return;
    q.push({x,z,v,d:l?l.d+d:0});
  }
  // Room for the mirrors where a road bends round the corner of a house.
  function wide(x,z,half=1.12) {
    const o={x,z};
    for(let i=0;i<2;i++) pushOut(o,groundH(o.x,o.z)+.1,half);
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
    return {p,q,ax,az,bx,bz,at:u=>{ const w=1-u;return [w*w*ax+2*w*u*cx+u*u*bx,w*w*az+2*w*u*cz+u*u*bz]; }};
  }
  // How far a curve reaches back from the corner: 1, less where a wall is
  // close, or 0 where a car can't turn at all. Remembered for each pair.
  function reach(l,n) {
    l.turns ||= new Map();
    if(!l.turns.has(n)) l.turns.set(n,[1,.6,.35].find(s=>{ const b=bend(l,n,s);return [.2,.35,.5,.65,.8].every(u=>open(...b.at(u),null)); })||0);
    return l.turns.get(n);
  }
  function extend(c) {
    if(c.route) return follow(c);
    while(c.lane && c.path[c.path.length-1].d-c.at<52) {
      const l=c.lane;
      let choice=(out.get(l.to)||[]).filter(n=>turnOf(l,n)>-.86);
      const clear=choice.filter(n=>reach(l,n));
      if(clear.length) choice=clear;
      if(!choice.length) { c.lane=null; c.end=true; return; }
      let sum=0;
      const weight=choice.map(n=>{
        const t=turnOf(l,n), same=n.road.id===l.road.id?1.6:1;
        return sum+=same*(n.major?1.5:.8)*(t>.86?3:t>-.3?1:.3)*(Math.abs(n.o-l.o)<1.6||n.dir!==l.dir?1:.15);
      });
      const dice=Math.random()*sum, n=choice[weight.findIndex(w=>w>=dice)];
      const t=turnOf(l,n), junction=l.to.roads>2 || t<.4, {p,q,ax,az,bx,bz,at}=bend(l,n,reach(l,n)||.35);
      push(c,...wide(ax,az),l.pace);
      const enter=c.path[c.path.length-1].d;
      const chord=Math.hypot(bx-ax,bz-az), steps=Math.max(2,Math.ceil(chord/.8));
      const limit=clamp(Math.sqrt(2.1*chord/Math.max(.05,Math.acos(clamp(t,-1,1)))),2.4,n.pace);
      for(let i=1;i<=steps;i++) {
        push(c,...wide(...at(i/steps)),i<steps?limit:n.pace);
      }
      if(junction) c.gates.push({key:l.to.key,in:Math.max(c.at,enter-merge(l,p)),out:c.path[c.path.length-1].d+shared(n,q),
        from:l.from.key,to:n.to.key,rank:l.ring?2:l.major?1:0,ring:n.ring,enters:n.ring && !l.ring});
      c.lane=n;
    }
  }
  // ---------- the road ahead of a bus ----------
  // The lane at a point of a line, for somebody who drives in direction (dx, dz): the closest that leads the same way.
  function laneAt(x,z,dx,dz,road) {
    if(!laneCells) {
      laneCells=new Map();
      for(const l of lanes) for(const k of new Set(Array.from({length:Math.ceil(l.len/8)+1},(_,i,n=Math.ceil(l.len/8))=>cell(l.x+l.dx*l.len*i/n,l.z+l.dz*l.len*i/n)))) {
        if(!laneCells.has(k)) laneCells.set(k,[]);
        laneCells.get(k).push(l);
      }
    }
    let best=null,least=7;
    for(const i of [-1,0,1]) for(const j of [-1,0,1]) for(const l of laneCells.get(cell(x+i*CELL,z+j*CELL))||[]) {
      const dot=l.dx*dx+l.dz*dz;
      if(dot<.72) continue;
      const u=(x-l.x)*l.dx+(z-l.z)*l.dz, v=Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx), past=Math.max(0,-u,u-l.len);
      const score=v+past*2+(1-dot)*6+(l.road===road?0:.8);
      if(v<5.5 && past<2.5 && score<least) { best=l;least=score; }
    }
    return best;
  }
  // How far to the left of its lane a bus moves to reach the kerb. Not where cars are parked.
  function toKerb(l) {
    if(l.kerb===undefined) {
      const side=l.dir>0?-1:1, edges=maltaCarriageways.through(l.road,l.i), parked=maltaKerbs(l.road,l.i).some(k=>k.side===side);
      l.kerb=parked || l.ring?0:clamp(((side<0?edges[0]:edges[1])-l.o)*side-1.55,0,2.2);
    }
    return l.kerb;
  }
  // Draws the path along the streets of the line: on its lane, round the corners, to the kerb at the stops
  const A={},B={},C={};
  function follow(c) {
    const r=c.route, {line}=r;
    while(c.path[c.path.length-1].d-c.at<64) {
      if(r.s>=line.length-.5) { c.end=true;return; }
      r.s=Math.min(line.length,r.s+.8);
      let x=0,z=0;
      for(const o of [-4,-2,0,2,4]) { maltaLines.at(line,r.s+o,A);x+=A.x/5;z+=A.z/5; }
      maltaLines.at(line,r.s-2.5,A);maltaLines.at(line,r.s+2.5,B);maltaLines.at(line,r.s+6.5,C);
      let dx=B.x-A.x,dz=B.z-A.z;const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
      const l=laneAt(x,z,dx,dz,r.lane?.road), [rx,rz]=right(dx,dz);
      if(l) {
        const u=(x-l.x)*l.dx+(z-l.z)*l.dz;
        r.to=(l.x+l.dx*u-x)*rx+(l.z+l.dz*u-z)*rz;
        r.pace=l.major?11:l.pace;
        const call=line.calls[r.next];
        r.to-=Math.min(toKerb(l),call && r.s>call.at-15?9:.45);
      }
      r.off+=clamp(r.to-r.off,-.13,.13);
      const bend=Math.acos(clamp((dx*(C.x-B.x)+dz*(C.z-B.z))/(Math.hypot(C.x-B.x,C.z-B.z)||1),-1,1));
      push(c,...wide(x+rx*r.off,z+rz*r.off,1.32),clamp(Math.sqrt(2.2*4.5/Math.max(.03,bend)),2.6,r.pace));
      const d=c.path[c.path.length-1].d;
      // A new lane behind a junction: the gate lies round the corner between the two
      if(l && r.lane && l!==r.lane) {
        const node=r.lane.to;
        if(node.roads>2 && Math.hypot(node.x-l.from.x,node.z-l.from.z)<6 && Math.hypot(node.x-x,node.z-z)<14)
          c.gates.push({key:node.key,in:Math.max(c.at,d-4.5-merge(r.lane,4.5)),out:d+5+shared(l,5),from:r.lane.from.key,to:l.to.key,
            rank:r.lane.ring?2:r.lane.major?1:0,ring:l.ring,enters:l.ring && !r.lane.ring});
      }
      if(l) r.lane=l;
      const call=line.calls[r.next];
      if(call && r.s>=call.at) { c.calls.push({...call,i:r.next,d});r.next++; }
    }
  }
  // Two streets that meet at a narrow angle share their last metres, and a car
  // that turns cuts across the end of the lanes beside it. The stop line lies
  // before the place where another way comes within a car's width.
  function merge(l,p) {
    if(l.merge===undefined) {
      l.merge=0;
      for(const o of lanes) {
        if(o===l || o.to!==l.to) continue;
        if(turnOf(l,o)>=.3) for(let s=0;s<16;s++) {
          const x=l.x+l.dx*(l.len-s),z=l.z+l.dz*(l.len-s),t=clamp((x-o.x)*o.dx+(z-o.z)*o.dz,-6,o.len);
          if(Math.hypot(x-o.x-o.dx*t,z-o.z-o.dz*t)>2.9) break;
          l.merge=Math.max(l.merge,s+1);
        }
        for(const n of out.get(l.to)||[])
          if(turnOf(o,n)>-.86) l.merge=Math.max(l.merge,crossed(l,bend(o,n,reach(o,n)||.35)));
      }
    }
    return Math.max(0,l.merge-p);
  }
  // How far behind the curve, q metres long, the way out still touches lanes that lead to the same junction.
  function shared(n,q) {
    if(n.shared===undefined) {
      n.shared=0;
      for(const l of lanes) {
        if(l.to!==n.from || turnOf(l,n)<-.97 || turnOf(l,n)>-.3) continue;
        for(let s=0;s<Math.min(14,n.len);s++) {
          const x=n.x+n.dx*s-l.x,z=n.z+n.dz*s-l.z,u=x*l.dx+z*l.dz;
          if(u>0 && u<l.len+4 && Math.abs(x*l.dz-z*l.dx)<1.75) n.shared=Math.max(n.shared,s+1);
        }
      }
    }
    return Math.max(0,n.shared-q);
  }
  // How many metres before the end of its lane a car has to stop to stay clear of a curve.
  function crossed(l,b) {
    let back=0;
    for(let i=0;i<=8;i++) {
      const [x,z]=b.at(i/8), u=(x-l.x)*l.dx+(z-l.z)*l.dz, v=(x-l.x)*l.dz-(z-l.z)*l.dx;
      if(Math.abs(v)<1.8 && u>l.len*.4) back=Math.max(back,l.len-u+1);
    }
    return Math.min(back,l.len*.6,9);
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
  function model(n) {
    const paint=["#eeeae2","#a5acb4","#19262e","#882423","#184590","#657385","#efece4","#3e444c","#eae9df","#5c8a86","#bdbfc6","#324a52"][n%12];
    const kind=[0,1,3,0,2,1,4,3,0,5,2,0][n%12], car={...maltaCars.spec(40+n*7),kind,paint,moving:true};
    return vehicleRig.shape("car"+n,car);
  }

  // ---------- coming and going ----------
  const seen=new THREE.Frustum(),grid4=new THREE.Matrix4(),point=new THREE.Vector3();
  const inView=(x,y,z)=>seen.containsPoint(point.set(x,y+.8,z));
  function look() { seen.setFromProjectionMatrix(grid4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); }
  // Reserve an approach and a way out for a compact car parking at the kerb.
  function planArrivals(x,z) {
    const jobs=[];
    for(const l of lanes) {
      if(l.len<32 || !maltaKerbs(l.road,l.i).some(k=>!k.bikes && k.side===-l.dir)) continue;
      const t=l.len/2, shift=l.road.val/2-.99+l.dir*l.o;
      if(shift<1.7 || shift>3.25) continue;
      const a=l.x+t*l.dx+shift*l.dz,b=l.z+t*l.dz-shift*l.dx;
      if(Math.hypot(a-x,b-z)>114) continue;
      let free=true;
      for(let i=-8;i<=8 && free;i++) {
        const u=a+i*l.dx,v=b+i*l.dz;
        free=open(u,v,null) && !maltaLife.actors.some(w=>w.trip.kind==="crossing" && segDist(u,v,w.trip.a,w.trip.b)<3);
      }
      if(free) jobs.push({l,t:t-12,shift,d:Math.hypot(a-x,b-z)});
    }
    return jobs.sort((a,b)=>a.d-b.d);
  }
  function enter(first) {
    if(!lanes.length) return false;
    const p=RIG.position;
    for(let tries=0;tries<24;tries++) {
      const job=tries===0 && !cars.some(c=>c.visit && !c.route) &&
        arrivals.find(j=>!cars.some(c=>Math.hypot(c.x-j.l.x-j.l.dx*j.l.len/2,c.z-j.l.z-j.l.dz*j.l.len/2)<14));
      const l=job?job.l:lanes[Math.floor(Math.random()*lanes.length)];
      if(!job && (l.len<5 || Math.random()*60>l.len)) continue;
      const t=job?job.t:l.len*(.2+.6*Math.random()),x=l.x+l.dx*t,z=l.z+l.dz*t,d=Math.hypot(x-p.x,z-p.z);
      if(d<(first?15:36) || d>Math.min(REACH-20,RF*1.15+20) || cars.some(c=>Math.hypot(c.x-x,c.z-z)<11+1.5*c.v)) continue;
      if(!first && d<RF*.9 && inView(x,groundH(x,z),z)) continue;
      const shape=model(job?0:Math.floor(Math.random()*12));
      const c=Object.assign(vehicleRig.create(shape),{lane:l,path:[],gates:[],i:0,at:0,v:l.pace*.6,x,z,y:groundH(x,z),idle:0,end:false});
      const back=Math.min(t,shape.length*.5);
      push(c,x-l.dx*back,z-l.dz*back,l.pace);push(c,x,z,l.pace);
      push(c,x+l.dx*.5,z+l.dz*.5,l.pace);
      c.at=shape.length*.5;
      if(back<shape.length*.5) c.at=back+.01;
      if(job?.shift) {
        for(let i=-9;i<=9;i++) {
          const side=job.shift*(1-smooth(2,9,Math.abs(i)));
          push(c,x+(12+i)*l.dx+side*l.dz,z+(12+i)*l.dz-side*l.dx,2.8);
          if(i===0) c.visit={at:c.path.at(-1).d};
        }
      }
      extend(c);
      pose(c,0);
      cars.push(c);
      return true;
    }
    return false;
  }
  // A bus on its line, s metres from the start. Gives null where another car stands
  function enterBus(line,s,shape,free=false) {
    maltaLines.unroll(line);
    s=Math.min(s,line.length-shape.length);
    maltaLines.at(line,s,A);
    const {x,z}=A, half=shape.length/2;
    if(!free && cars.some(c=>Math.hypot(c.x-x,c.z-z)<half+c.length/2+4)) return null;
    const c=Object.assign(vehicleRig.create(shape),{lane:null,path:[],gates:[],calls:[],i:0,at:half+.5,v:free?0:5,x,z,y:groundH(x,z),idle:0,end:false});
    c.route={line,s:s-half-1.5,off:0,to:0,pace:7,lane:null,next:Math.max(0,line.calls.findIndex(q=>q.at>s+half-1.2))};
    // begin on the lane, not in the middle of the road
    maltaLines.at(line,c.route.s-2,A);maltaLines.at(line,c.route.s+2,B);
    const dx=(B.x-A.x)/4,dz=(B.z-A.z)/4, l=laneAt(A.x,A.z,dx,dz), [rx,rz]=right(dx,dz);
    if(l) c.route.off=(l.x-A.x)*rx+(l.z-A.z)*rz;
    push(c,A.x+rx*c.route.off,A.z+rz*c.route.off,5);
    extend(c);pose(c,0);cars.push(c);
    return c;
  }
  function remove(c) { maltaLife.release(c);c.gone?.();vehicleRig.remove(c);cars.splice(cars.indexOf(c),1); }
  function clear() { while(cars.length) remove(cars[0]);filled=false; }

  // ---------- driving ----------
  function pose(c,dt) {
    const {front,back}=c.shape;
    let q=along(c,c.at+front+.45);const hx=q.x,hz=q.z;
    q=along(c,c.at+front-.45);const gx=q.x,gz=q.z;
    q=along(c,c.at+front);const fx=q.x,fz=q.z;
    q=along(c,Math.max(0,c.at-back));
    vehicleRig.place(c,fx,fz,q.x,q.z,hx-gx,hz-gz,dt);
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
  // Somebody on foot in front of the car, at most a step from the point (x, z).
  // Whoever walks along the edge of the road does not hold a bus up for long, and somebody in the middle steps aside.
  function walkerAt(c,x,z,dt) {
    const near=c.stuck>3?.95:1.45;
    for(const w of people.awake) {
      if(w.still || Math.abs(w.x-x)>=near || Math.abs(w.z-z)>=near || Math.abs(w.y-c.y)>=1.9) continue;
      if(c.stuck>4 && w.pts) stepAside(w,c,dt);
      return true;
    }
    return false;
  }
  function drive(c,dt) {
    const front=c.at+c.length*.5, p=RIG.position;
    const holding=!c.route && maltaLife.dwell(c);
    let want=holding?0:!c.route && c.visit?brake(c.visit.at-c.at):99, limit=99;
    // The speed for this stretch, then bends and slower roads ahead.
    for(let i=c.i;i<c.path.length && c.path[i].d<front+34;i++) {
      const q=c.path[i],gap=q.d-c.at;
      if(gap<-1) { limit=q.v; continue; }
      want=Math.min(want,Math.sqrt(q.v*q.v+2*2.2*Math.max(0,gap-.5)));
    }
    want=Math.min(want,limit);
    // Junctions.
    while(c.gates.length && c.at-c.length*.5>c.gates[0].out) c.on=c.gates.shift().ring||null;
    for(const g of c.gates) {
      if(g.held) continue;
      const gap=g.in-front;
      if(gap>c.v*c.v/4+5) break;
      if(gap<-.6 || mayEnter(c,g)) { g.held=true;if(g.ring) c.on=g.ring;continue; }
      want=Math.min(want,brake(gap-.6));
      break;
    }
    // Other cars and people on the road ahead. Two that wait for each other squeeze past after some seconds.
    const room=c.shape.half+(c.idle>3?-.25:.07);
    const reach=Math.min(24,c.v*c.v/4.4+6);
    for(let d=.5;d<reach;d+=1.1) {
      const q=along(c,front+d-.4),x=q.x,z=q.z;
      let hit=Math.abs(p.y-c.y)<1.9 && Math.hypot(p.x-x,p.z-z)<1.45 && !flying && !c.carries || walkerAt(c,x,z,dt) || maltaLife.yieldAt(c,x,z);
      if(hit) c.polite=.6;
      if(!hit) for(const o of cars) {
        if(o===c || Math.abs(o.x-x)>7 || Math.abs(o.z-z)>7) continue;
        const u=(x-o.x)*o.dx+(z-o.z)*o.dz,v=(x-o.x)*o.dz-(z-o.z)*o.dx;
        // In a narrow street a bus and whoever comes towards it pass mirror by mirror
        const tight=(c.route || o.route) && c.dx*o.dx+c.dz*o.dz<-.7?(c.route && o.route?1:.5)+(c.squeeze>0?1.3:0):0;
        if(Math.hypot(Math.max(0,Math.abs(u)-o.length*.5),Math.max(0,Math.abs(v)-o.shape.half))<room-tight) { hit=true;break; }
      }
      if(!hit) continue;
      want=Math.min(want,brake(d-1.5,3.4));
      break;
    }
    if(c.route) want=Math.min(want,maltaTransit.stopFor(c,dt,brake));
    if(c.end) want=Math.min(want,brake(c.path[c.path.length-1].d-front-.5));
    c.polite=Math.max(0,(c.polite||0)-dt);
    c.braking=want<c.v-.05 || c.v<.05;
    c.v=want>c.v?Math.min(want,c.v+1.9*dt):Math.max(want,c.v-7.5*dt,0);
    if(c.v<.04 && want<.3) c.v=0;
    c.at+=c.v*dt;
    if(!c.route && c.visit && c.at>=c.visit.at) { c.at=c.visit.at;c.v=0; }
    c.idle=c.v<.15 && !c.polite?c.idle+dt:0;
    c.stuck=c.v<.5 && !(c.dwell>0)?(c.stuck||0)+dt:Math.max(0,(c.stuck||0)-dt);
    c.squeeze=c.idle>2?6:(c.squeeze||0)-dt;
    while(c.i<c.path.length-2 && c.path[c.i+1].d<c.at-c.length) c.i++;
    if(c.i>60) { c.path.splice(0,c.i-2);c.i=2; }
    extend(c);
    pose(c,dt);
  }
  function step(dt) {
    const p=RIG.position;
    if(p.x<8000 || !lanes.length && !cars.length) { if(cars.length) clear();return; }
    dt=Math.min(.05,dt);
    // With less motion the streets stand still, unless Emma called a bus or rides in one
    if(!OPT.still && !calm || cars.some(c=>c.keep || c.carries)) for(const c of cars) drive(c,dt);
    timer-=dt;
    if(timer<0) {
      timer=.5;look();
      const goal=Math.round(TOP*PICTURE.traffic*Math.min(1,total/3200));
      for(const c of [...cars]) {
        if(c.keep || c.carries) continue;
        const d=Math.hypot(c.x-p.x,c.z-p.z),hidden=d>RF*.95 || !inView(c.x,c.y,c.z);
        if(d>Math.max(REACH,RF*1.2) || !c.visit && hidden && d>24 && (c.end || c.idle>9 || cars.length>goal) || c.idle>40 && d>14) remove(c);
      }
      if(!filled) { filled=true;for(let i=0;i<goal;i++) enter(true); }
      else if(cars.length<goal) enter(false);
    }
  }
  ON.before.push(step);
  ON.put.push(clear);
  // Keep a circle, the player or a scooter, outside the bodywork. Gives back the car it touched, or null.
  function shove(q,wide,y=null) {
    let hit=null;
    for(const list of everyCar) for(const c of list) {
      if(Math.abs(c.x-q.x)>7 || Math.abs(c.z-q.z)>7 || y!==null && Math.abs(y-c.y)>1.35) continue;
      const u=(q.x-c.x)*c.dx+(q.z-c.z)*c.dz, v=(q.z-c.z)*c.dx-(q.x-c.x)*c.dz, a=c.length*.5, b=c.shape.half;
      const eu=u-clamp(u,-a,a),ev=v-clamp(v,-b,b),e=Math.hypot(eu,ev);
      if(e>=wide) continue;
      let nu,nv;
      if(e>1e-4) { nu=clamp(u,-a,a)+eu/e*wide;nv=clamp(v,-b,b)+ev/e*wide; }
      else { nu=u;nv=(v<0?-1:1)*(b+wide); }
      q.x=c.x+c.dx*nu-c.dz*nv;q.z=c.z+c.dz*nu+c.dx*nv;hit=c;
    }
    return hit;
  }
  // The lanes are only read by the traffic check.
  return {enterBus,remove,inView:(x,y,z)=>{ look();return inView(x,y,z); },survey,clear,shove,drivable,carFree,cars,get lanes() { return lanes; }};
})();
