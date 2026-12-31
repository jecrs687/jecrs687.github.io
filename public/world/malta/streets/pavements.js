// Raised pavements. The edge of all carriageways together is followed as one
// line, so that kerbs turn the corner at a junction, close a dead end and run
// on where one mapped road becomes the next. Behind the kerb lies paving that
// is drawn with the material of the ground and that carries people.
"use strict";
const maltaPavements=(()=>{
  const RISE=.11, STONE=.21, WIDEST=2.3, REACH=LOW?95:121;
  // Distance to the nearest carriageway on a grid of one metre, negative on
  // the road. "raw" is the painted edge, "far" has its inner corners rounded.
  const BAND=3.4, N=2*REACH+1;
  const far=new Float32Array(N*N), raw=new Float32Array(N*N), slopeX=new Float32Array(N*N), slopeZ=new Float32Array(N*N);
  const owner=new Int16Array(N*N), next=new Int32Array(2*N*N);
  let floors=new Map();   // of the map in use, or of the one that is being drawn: malta/atlas.js says which
  const use=list=>{ floors=list; };
  let x0=0, z0=0, cx=0, cz=0, segments=[], lines=[];

  function terrain(x,z) {
    const i=Math.floor(x/STEP),j=Math.floor(z/STEP),u=x/STEP-i,v=z/STEP-j,b=gridH(i+1,j),c=gridH(i,j+1);   // the diagonal of groundH
    return u+v<1 ? (1-u-v)*gridH(i,j)+u*b+v*c : (u+v-1)*gridH(i+1,j+1)+(1-v)*b+(1-u)*c;
  }

  // ---------- the edge of the carriageways ----------
  const kerbed=f=>f.val>=3.3 && !f.shoulder && !f.farm && !f.portomaso && !f.esplanade;
  function collect(list) {
    segments=[];
    for(const road of list) {
      if(road.type!==100 || road.walk || road.val<2.3) continue;
      const r=road.val/2+BAND+2;
      if(road.x0-r>cx+REACH || road.x1+r<cx-REACH || road.z0-r>cz+REACH || road.z1+r<cz-REACH) continue;
      for(const {a,b,c,d,half,wide} of maltaCarriageways.pieces(road)) {
        const len=Math.hypot(c-a,d-b);
        if(len<.05 || Math.min(a,c)-r>cx+REACH || Math.max(a,c)+r<cx-REACH ||
           Math.min(b,d)-r>cz+REACH || Math.max(b,d)+r<cz-REACH) continue;
        segments.push({a,b,c,d,len,half,wide,road,ux:(c-a)/len,uz:(d-b)/len,kerbed:kerbed(road)});
      }
    }
  }
  function spread(s,n) {
    const r=Math.max(s.half,s.wide)+BAND, soft=Math.min(2.2,s.half*.75);
    const i0=Math.max(0,Math.ceil(Math.min(s.a,s.c)-r-x0)),i1=Math.min(N-1,Math.floor(Math.max(s.a,s.c)+r-x0));
    const j0=Math.max(0,Math.ceil(Math.min(s.b,s.d)-r-z0)),j1=Math.min(N-1,Math.floor(Math.max(s.b,s.d)+r-z0));
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++) {
      const px=x0+i-s.a,pz=z0+j-s.b,t=clamp(px*s.ux+pz*s.uz,0,s.len);
      const dx=px-t*s.ux,dz=pz-t*s.uz,l=Math.hypot(dx,dz),d=l-lerp(s.half,s.wide,t/s.len);
      if(d>BAND) continue;
      const k=j*N+i,gx=l>.01?dx/l:0,gz=l>.01?dz/l:0,old=far[k];
      raw[k]=Math.min(raw[k],d);
      // Two streets that cross meet in a curve. Pieces of one street do not.
      const blend=owner[k]<0?0:soft*(1-Math.max(0,gx*slopeX[k]+gz*slopeZ[k])), h=Math.max(0,blend-Math.abs(d-old));
      far[k]=Math.min(d,old)-(blend>.01?h*h/(4*blend):0);
      if(d<old) { owner[k]=n; slopeX[k]=gx; slopeZ[k]=gz; }
    }
  }
  function sample(field,x,z) {
    const u=clamp(x-x0,0,N-1.001),v=clamp(z-z0,0,N-1.001),i=Math.floor(u),j=Math.floor(v),k=j*N+i;
    return lerp(lerp(field[k],field[k+1],u-i),lerp(field[k+N],field[k+N+1],u-i),v-j);
  }
  // Every grid cell that the edge crosses joins two sides of that cell. The
  // road is always on the left, so the pieces link up into long lines.
  function trace() {
    next.fill(-1);
    const starts=[], ends=new Set();
    for(let j=0;j<N-1;j++) for(let i=0;i<N-1;i++) {
      const k=j*N+i,a=far[k]<0,b=far[k+1]<0,c=far[k+N+1]<0,d=far[k+N]<0;
      if(a===b && b===c && c===d) continue;
      const top=2*k,right=2*(k+1)+1,bottom=2*(k+N),left=2*k+1, sides=[[a,b,top],[b,c,right],[c,d,bottom],[d,a,left]];
      const out=[], into=[];
      for(const [p,q,e] of sides) if(p!==q) (p?out:into).push(e);
      if(out.length===2 && far[k]+far[k+1]+far[k+N]+far[k+N+1]<0) into.reverse();
      for(let n=0;n<out.length;n++) { next[into[n]]=out[n]; starts.push(into[n]); ends.add(out[n]); }
    }
    starts.sort((a,b)=>ends.has(a)-ends.has(b));   // open lines first, then the closed ones
    const found=[];
    for(const s of starts) {
      if(next[s]<0) continue;
      const line=[];
      let e=s;
      while(e>=0) { line.push(crossing(e)); const n=next[e]; next[e]=-1; e=n; }
      const first=line[0], last=line.at(-1), loop=line.length>3 && first[0]===last[0] && first[1]===last[1];
      if(line.length>2) found.push({points:line,loop});
    }
    return found;
  }
  function crossing(e) {
    const k=e>>1, other=e&1?k+N:k+1, t=far[k]/(far[k]-far[other]), i=k%N, j=Math.floor(k/N);
    return [x0+i+(e&1?0:t),z0+j+(e&1?t:0),owner[far[k]<0?k:other]];
  }
  // Drop the points on straight stretches, then cut those into kerb stones.
  function stones({points,loop}) {
    const keep=new Uint8Array(points.length), last=points.length-1, stack=[];
    keep[0]=keep[last]=1;
    if(loop) { const m=last>>1; keep[m]=1; stack.push([0,m],[m,last]); } else stack.push([0,last]);
    while(stack.length) {
      const [a,b]=stack.pop();
      let worst=.035, at=-1;
      for(let i=a+1;i<b;i++) { const d=segDist(points[i][0],points[i][1],points[a],points[b]); if(d>worst) { worst=d; at=i; } }
      if(at>0) { keep[at]=1; stack.push([a,at],[at,b]); }
    }
    const out=[];
    let from=null;
    for(let i=0;i<=last;i++) {
      if(!keep[i]) continue;
      const p=points[i];
      if(from!==null) {
        const [a,b]=points[from], len=Math.hypot(p[0]-a,p[1]-b), n=Math.max(1,Math.ceil(len/1.52));
        for(let k=1;k<=n;k++) {
          const near=points[Math.round(lerp(from,i,(k-.5)/n))];
          out.push({x:lerp(a,p[0],k/n),z:lerp(b,p[1],k/n),of:segments[near[2]]});
        }
      } else out.push({x:p[0],z:p[1],of:segments[p[2]]});
      from=i;
    }
    if(loop) out.pop();
    return out;
  }

  // ---------- what lies behind the kerb ----------
  function wallAt(x,z,nx,nz,reach) {
    let best=reach;
    const here=keyOf(x,z), there=keyOf(x+nx*reach,z+nz*reach);
    for(const key of here===there?[here]:[here,there]) for(const w of malta.solids.get(key)||[]) {
      if(w.car) continue;
      const dot=nx*w.s+nz*w.c;
      if(Math.abs(dot)<.02) continue;
      const t=((w.x-x)*w.s+(w.z-z)*w.c)/dot;
      if(t>-.05 && t<best && Math.abs((x+t*nx-w.x)*w.c-(z+t*nz-w.z)*w.s)<w.w+.05) best=Math.max(0,t);
    }
    return best;
  }
  const indoors=(x,z)=>malta.roofs.get(keyOf(x,z))?.some(o=>malta.inside(o.f,x,z));
  // Another carriageway beyond a narrow strip: both kerbs share the island.
  function islandAt(s,reach) {
    for(let d=.8;d<reach;d+=.6) if(sample(far,s.x+s.nx*d,s.z+s.nz*d)<d-.45) return d-.3;
    return reach;
  }
  // The planted strip between two carriageways has its own edge and rails.
  function median(s) {
    const {road}=s.of;
    if(road.val<8 && !(road.flags&32)) return false;
    for(let d=2;d<7;d+=1) {
      const i=Math.round(s.x+s.nx*d-x0), j=Math.round(s.z+s.nz*d-z0);
      if(i<0 || j<0 || i>=N || j>=N) return false;
      const o=segments[owner[j*N+i]];
      if(o && o.road!==road && Math.abs(o.ux*s.of.ux+o.uz*s.of.uz)>.92) return true;
    }
    return false;
  }
  const painted=road=>(road.x0-42788)**2+(road.z0-22322)**2<785**2 ? 2.7 : road.val<4 ? 1.1 : 1.36;
  function measure(s,gardens,fields) {
    // Behind the pavement is the forecourt of the house, paved up to garages and
    // steps. A house further back than this has a front garden.
    const {road}=s.of, reach=6.2;
    s.wall=indoors(s.x,s.z) ? 0 : wallAt(s.x,s.z,s.nx,s.nz,reach);
    const walled=s.wall<reach;
    s.pave=walled ? s.wall : painted(road);
    if(walled && s.wall>painted(road) && gardens.some(f=>malta.inside(f,s.x+s.nx*s.wall*.7,s.z+s.nz*s.wall*.7))) s.pave=painted(road);
    // The paint runs in under a wall, but not out behind a garden wall.
    s.paint=s.pave+(s.pave===s.wall ? .25 : 0);
    s.depth=Math.min(s.pave+(walled?.06:0),WIDEST,islandAt(s,WIDEST),s.bend>0?.92/s.bend:9);
    // Up to the wall it stays level. In the open it runs out into the ground.
    s.full=walled && s.wall<WIDEST ? 1e9 : Math.max(s.pave<WIDEST?s.pave:WIDEST,.5);
    s.up=s.of.kerbed && s.wall>.24 && s.depth>STONE+.05 && !barred(s) &&
      !(!walled && fields.some(f=>malta.inside(f,s.x+s.nx*3.2,s.z+s.nz*3.2))) ? 1 : 0;
    if(s.up && lowered(s)) s.up=.16;
  }
  // Places with an edge of their own, and slopes that no kerb can follow.
  function barred(s) {
    const {x,z,nx,nz}=s;
    return malta.distance(x,z)<.7 || maltaRoads.limits(x,z) || maltaStreets.ursulaLane(x,z) || paceville.inLane(x,z) ||
      portomaso.roundabout(x,z) || maltaStairs.near(x,z,1.3) || Math.abs(terrain(x+nx,z+nz)-terrain(x,z))>.22 || median(s);
  }
  const within=(x,z,r)=>Math.abs(x-cx)<REACH+r && Math.abs(z-cz)<REACH+r;
  let crossings=[], footways=[];
  // Level with the road for a zebra crossing and at the mouth of a footpath.
  const lowered=s=>crossings.some(([x,z])=>(x-s.x)**2+(z-s.z)**2<1.7**2) ||
    footways.some(f=>f.x0<s.x+1 && f.x1>s.x-1 && f.z0<s.z+1 && f.z1>s.z-1 &&
      f.pts.some((p,i)=>i && segDist(s.x,s.z,f.pts[i-1],p)<Math.min(1.6,f.val*.5)));
  function openings(list,features) {
    footways=list.filter(f=>f.type===100 && f.walk && f.x0<cx+REACH && f.x1>cx-REACH && f.z0<cz+REACH && f.z1>cz-REACH);
    crossings=[];
    for(const f of features) if(f.type===112) {
      const [x,z]=f.pts[0];
      let best=1.2, at=null;
      for(const s of segments) {
        const d=segDist(x,z,[s.a,s.b],[s.c,s.d]);
        if(d<best) { best=d; at=s; }
      }
      if(at) for(const e of [-1,1]) crossings.push([x-at.uz*at.half*e,z+at.ux*at.half*e]);
    }
  }
  function shape(line) {
    const {s:stones,loop}=line, n=stones.length;
    const before=i=>stones[loop?(i+n-1)%n:Math.max(0,i-1)], after=i=>stones[loop?(i+1)%n:Math.min(n-1,i+1)];
    for(let i=0;i<n;i++) {
      const s=stones[i],p=before(i),q=after(i);
      const ax=s.x-p.x,az=s.z-p.z,bx=q.x-s.x,bz=q.z-s.z,la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;
      // The pavement is on the right of the line.
      let nx=-(p===s?bz/lb:az/la)-(q===s?az/la:bz/lb), nz=(p===s?bx/lb:ax/la)+(q===s?ax/la:bx/lb);
      const l=Math.hypot(nx,nz)||1;
      s.nx=nx/l; s.nz=nz/l;
      s.bend=p===s || q===s ? 0 : (ax*bz-az*bx)/(la*lb)*2/(la+lb);
      s.next=lb;
    }
  }
  // The kerb comes down over a metre wherever it stops or is lowered.
  function ease({s:stones,loop}) {
    const n=stones.length;
    for(let pass=0;pass<2;pass++) {
      for(let i=1;i<n+(loop?1:0);i++) { const a=stones[i-1], b=stones[i%n]; b.up=Math.min(b.up,a.up+a.next*.8); }
      for(let i=n-1-(loop?0:1);i>=0;i--) { const a=stones[i], b=stones[(i+1)%n]; a.up=Math.min(a.up,b.up+a.next*.8); }
      if(!loop) break;
    }
  }
  const back=(s,d)=>s.full>1e8 ? RISE-.01 : (RISE-.01)*Math.max(0,1-d/s.full);

  // ---------- paint, stones, paving and floor ----------
  function eachPiece(run) {
    for(const {s,loop} of lines) for(let i=loop?0:1;i<s.length;i++) run(s[(i||s.length)-1],s[i]);
  }
  // Pave everything from the kerb to the houses, before the asphalt is painted.
  function pave(g) {
    eachPiece((a,b)=>{
      if(a.of.road.farm || a.wall<.05 && b.wall<.05) return;
      if(a.of.road.shoulder && Math.max(a.wall,b.wall)>2.4) return;
      g.fillStyle=maltaBrick(a.of.road)?"#ff5080":"#ff0080";
      const p=a.paint, q=b.paint;
      g.beginPath();
      g.moveTo(a.x-a.nx*.3,a.z-a.nz*.3); g.lineTo(b.x-b.nx*.3,b.z-b.nz*.3);
      g.lineTo(b.x+b.nx*q,b.z+b.nz*q); g.lineTo(a.x+a.nx*p,a.z+a.nz*p);
      g.fill();
    });
  }
  // Lanes for people have no kerb, but they too are paved up to the houses.
  function paveLanes(g,list,gardens) {
    for(const f of list) {
      if(f.type!==100 || !f.walk && f.val>=2.3 || f.shoulder || f.farm) continue;
      g.fillStyle=maltaPaved(f);
      for(let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,len=Math.hypot(dx,dz),n=Math.ceil(len/2);
        if(len<1.5 || !within(a+dx/2,b+dz/2,len/2)) continue;
        for(const side of [-1,1]) {
          const nx=-side*dz/len, nz=side*dx/len, reach=f.val/2+4;
          let last=null;
          for(let k=0;k<=n;k++) {
            const x=a+dx*k/n, z=b+dz*k/n, d=wallAt(x,z,nx,nz,reach);
            const open=d>=reach || indoors(x,z) || gardens.some(o=>malta.inside(o,x+nx*d*.8,z+nz*d*.8));
            const edge=open ? null : [x,z,x+nx*(d+.25),z+nz*(d+.25)];
            if(last && edge) {
              g.beginPath();
              g.moveTo(last[0],last[1]); g.lineTo(edge[0],edge[1]); g.lineTo(edge[2],edge[3]); g.lineTo(last[2],last[3]);
              g.fill();
            }
            last=edge;
          }
        }
      }
    }
  }
  // The asphalt follows the rounded corners.
  function corners(g) {
    eachPiece((a,b)=>{
      if(Math.max(sample(raw,a.x,a.z),sample(raw,b.x,b.z))<.03 || a.of.road.gravel) return;
      g.fillStyle=a.of.road.aisle || (a.of.road.setts?"#ff30a8":"#ff00ff");
      g.beginPath();
      g.moveTo(a.x,a.z); g.lineTo(b.x,b.z);
      g.lineTo(b.x-b.nx*1.1,b.z-b.nz*1.1); g.lineTo(a.x-a.nx*1.1,a.z-a.nz*1.1);
      g.fill();
    });
  }
  const greys=["#ada394","#b3aa9d","#c4b9aa","#bcb4a6","#b5ad9b"];
  // A low, bevelled kerb with a dark gutter along its foot.
  function kerb(m,a,b) {
    const close=(a.x-cx)**2+(a.z-cz)**2<90**2, joint=close?.011/Math.hypot(b.x-a.x,b.z-a.z):0;
    const strip=(l,r,y,h,color)=>{
      const f=m.n, rgb=rgbOf(color), gap=y<0?0:joint;
      m.room(4,6);
      for(const s of [a,b]) for(const [d,up] of [[l,y],[r,h]]) {
        const o=s===a?b:a, x=lerp(s.x+s.nx*d,o.x+o.nx*d,gap), z=lerp(s.z+s.nz*d,o.z+o.nz*d,gap);
        m.v(x,terrain(x,z)+(up<0?.012:.004+(up-.004)*s.up),z,rgb[0],rgb[1],rgb[2],24);
      }
      m.t(f,f+1,f+2); m.t(f+2,f+1,f+3);
    };
    if(close) strip(-.105,STONE,-1,-1,"#524e46");
    strip(0,.022,.004,RISE,"#81796c");
    strip(.022,STONE,RISE,RISE-.01,greys[Math.floor(hash2(a.x*7,a.z*7)*5)]);
  }
  function paving() {
    const at=[], lie=[], col=[], faces=[];
    const corner=(s,d,h)=>{
      const x=s.x+s.nx*d,z=s.z+s.nz*d,i=Math.round(x/STEP),j=Math.round(z/STEP);
      const dx=gridH(i-1,j)-gridH(i+1,j),dz=gridH(i,j-1)-gridH(i,j+1),f=127/Math.hypot(dx,2*STEP,dz);
      at.push(x-cx,terrain(x,z)+h*s.up,z-cz); lie.push(dx*f,dz*f,0,0); col.push(...maltaVerge(x,z),0);
      return at.length/3-1;
    };
    for(const {s:stones} of lines) for(const s of stones) s.front=-1;
    eachPiece((a,b)=>{
      if(!a.up && !b.up) return;
      for(const s of [a,b]) if(s.front<0) { s.front=corner(s,STONE,RISE-.01); corner(s,s.depth,back(s,s.depth)); }
      faces.push(a.front,a.front+1,b.front,b.front,a.front+1,b.front+1);
    });
    if(!faces.length) return null;
    const geo=new THREE.BufferGeometry(), n=at.length/3;
    geo.setAttribute("position",new THREE.Float32BufferAttribute(at,3));
    geo.setAttribute("lie",new THREE.BufferAttribute(new Int8Array(lie),4,true));
    geo.setAttribute("col",new THREE.BufferAttribute(new Uint8Array(col),4,true));
    geo.setAttribute("lit",new THREE.BufferAttribute(new Uint8Array(4*n),4,true));
    geo.setIndex(faces);
    return geo;
  }
  const cellOf=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2);
  // Each piece as two triangles from the front of the kerb to the back.
  function carry(a,b) {
    if(!a.up && !b.up) return;
    const corner=(s,d,h)=>{ const x=s.x+s.nx*d,z=s.z+s.nz*d; return [x,terrain(x,z)+h*s.up,z]; };
    const p=corner(a,0,RISE),q=corner(b,0,RISE),r=corner(b,b.depth,back(b,b.depth)),s=corner(a,a.depth,back(a,a.depth));
    for(const face of [[p,q,r],[p,r,s]]) {
      const [[ax,,az],[bx,,bz],[dx,,dz]]=face, area=(bx-ax)*(dz-az)-(bz-az)*(dx-ax);
      if(Math.abs(area)<1e-4) continue;
      const item={ax,az,bx,bz,dx,dz,area,ha:face[0][1],hb:face[1][1],hd:face[2][1]};
      for(let i=Math.floor(Math.min(ax,bx,dx)/2);i<=Math.floor(Math.max(ax,bx,dx)/2);i++)
        for(let j=Math.floor(Math.min(az,bz,dz)/2);j<=Math.floor(Math.max(az,bz,dz)/2);j++) {
          const key=i*65536+j, there=floors.get(key);
          if(there) there.push(item); else floors.set(key,[item]);
        }
    }
  }
  // The height of the paving over this point, or h where there is none.
  function floor(x,z,h) {
    const near=floors.get(cellOf(x,z));
    if(!near) return h;
    for(const f of near) {
      const u=((f.dx-x)*(f.az-z)-(f.dz-z)*(f.ax-x))/f.area, v=((f.ax-x)*(f.bz-z)-(f.az-z)*(f.bx-x))/f.area;
      if(u<-.001 || v<-.001 || u+v>1.001) continue;
      h=Math.max(h,f.ha*(1-u-v)+f.hb*u+f.hd*v);
    }
    return h;
  }

  // Called when the houses stand and their outlines are painted. In small steps, like all of a new map (malta/atlas.js).
  function* lay(m,g,list,features,x,z) {
    cx=x; cz=z; x0=Math.floor(x)-REACH; z0=Math.floor(z)-REACH;
    far.fill(9); raw.fill(9); owner.fill(-1);
    collect(list);
    segments.forEach(spread);
    openings(list,features);
    yield;
    const near=f=>f.x0<x+REACH && f.x1>x-REACH && f.z0<z+REACH && f.z1>z-REACH;
    const gardens=list.filter(f=>f.type===103 && near(f)), fields=features.filter(f=>f.type===117 && near(f));
    lines=trace().map(line=>({s:stones(line),loop:line.loop})).filter(line=>line.s.length>1);
    yield;
    for(const line of lines) {
      shape(line);
      for(const s of line.s) measure(s,gardens,fields);
      ease(line);
      yield;
    }
    paveLanes(g,list,gardens);
    pave(g);
    yield;
    m.at(0,0,0,0);
    eachPiece((a,b)=>{ if(a.up || b.up) { kerb(m,a,b); carry(a,b); } });
    yield;
    const geo=paving();
    if(geo) {
      const mesh=new THREE.Mesh(geo,MAT_GROUND);
      mesh.position.set(cx,0,cz).sub(ground.mesh.position);   // the ground counts from a point of its own: setOrigin in chunks.js
      mesh.receiveShadow=true;
      mesh.renderOrder=1;
      mesh.userData.still=true;
      malta.stage(mesh,ground.mesh);       // hidden and shown together with the ground
    }
  }
  return {lay,corners,floor,use};
})();
