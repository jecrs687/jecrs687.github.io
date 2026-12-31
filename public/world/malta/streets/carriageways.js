// The width of a road at each spot. The map has one width for a whole street, and a house that juts out would stand on the
// asphalt or right at its edge. Here the road bends and narrows for it, so that a strip of pavement stays free.
"use strict";
const maltaCarriageways=(()=>{
  const PAVEMENT=.85, NARROWEST=2.7, EVERY=2, LOOK=1.6;   // metres; LOOK: how far a road may move aside
  const PASSING=3.9;   // two cars that meet need this; it stays where half a metre is left on both sides
  const EASE=.16;   // how fast an edge comes in, in metres per metre of road
  const fits=f=>f.type===100 && !f.walk && !f.shoulder && !f.aisle && !f.portomaso && !f.esplanade && f.val>=2.3;

  // Metres from a point to the first wall in the direction (nx,nz), up to `reach`.
  function toWall(plots,x,z,nx,nz,reach) {
    let best=reach;
    const here=keyOf(x,z), there=keyOf(x+nx*reach,z+nz*reach), seen=here===there?[here]:[here,there];
    for(const key of seen) for(const f of plots.get(key)||[]) {
      const p=f.pts;
      if(f.x0>Math.max(x,x+nx*best) || f.x1<Math.min(x,x+nx*best) || f.z0>Math.max(z,z+nz*best) || f.z1<Math.min(z,z+nz*best)) continue;
      for(let i=0,j=p.length-1;i<p.length;j=i++) {
        const ax=p[j][0]-x, az=p[j][1]-z, ex=p[i][0]-p[j][0], ez=p[i][1]-p[j][1], turn=nx*ez-nz*ex;
        if(Math.abs(turn)<1e-6) continue;
        const far=(ax*ez-az*ex)/turn, at=(ax*nz-az*nx)/turn;
        if(far>=0 && far<best && at>=0 && at<=1) best=far;
      }
    }
    return best;
  }
  // Both edges of a road at one spot, in metres to the left (negative) and right of the line on the map, or null for the width
  // on the map.
  function edges(plots,x,z,nx,nz,half,twoWay) {
    if(plots.get(keyOf(x,z))?.some(f=>malta.inside(f,x,z))) return null;   // a passage under a house
    const reach=half+PAVEMENT+LOOK, L=toWall(plots,x,z,-nx,-nz,reach), R=toWall(plots,x,z,nx,nz,reach);
    if(L>=half+PAVEMENT && R>=half+PAVEMENT) return null;
    let l=Math.max(-half,PAVEMENT-L), r=Math.min(half,R-PAVEMENT);
    // What one side loses, the other one gives if there is room.
    const lost=2*half-(r-l), shore=side=>malta.distance(x+side*nx*(half+2.5),z+side*nz*(half+2.5))<1;
    if(l>-half && r===half && !shore(1)) r+=Math.min(lost,LOOK,R-PAVEMENT-half);
    if(r<half && l===-half && !shore(-1)) l-=Math.min(lost,LOOK,L-PAVEMENT-half);
    const least=twoWay && L+R>=PASSING+1 ? PASSING : NARROWEST;
    if(r-l<least) {
      const middle=(R-L)/2, room=Math.max(.9,Math.min(least/2,(L+R)/2-.35));
      l=middle-room; r=middle+room;
    }
    return [l,r];
  }
  // Looks at the roads of the new map. `plots`: its houses by square. Reaches as far as the houses are known.
  function* fit(list,plots,cx,cz,extent) {
    let count=0;
    for(const f of list) {
      if(!fits(f)) continue;
      const half=f.val/2, last=f.pts.length-1, spots=[], twoWay=!(f.flags&16) && f.val>=PASSING-.05 && f.wide>=PASSING;
      if(f.settled) continue;
      if(++count%25===0) yield;
      let tight=false, whole=true;
      for(let i=1;i<=last;i++) {
        const [a,b]=f.pts[i-1], [c,d]=f.pts[i], len=Math.hypot(c-a,d-b), n=Math.max(1,Math.ceil(len/EVERY));
        for(let k=0;k<=n;k++) {
          const x=lerp(a,c,k/n), z=lerp(b,d,k/n), known=Math.abs(x-cx)<extent && Math.abs(z-cz)<extent && len>.05;
          const found=known ? edges(plots,x,z,(b-d)/len,(c-a)/len,half,twoWay) : null;
          whole&&=known || len<=.05;
          tight||=!!found;
          spots.push({i,t:k/n,far:k?len/n:0,l:found?found[0]:-half,r:found?found[1]:half});
        }
      }
      f.settled=whole;
      f.spots=null;
      if(!tight) continue;
      // An edge comes in and goes out again over some metres.
      for(let k=1;k<spots.length;k++) ease(spots[k],spots[k-1],spots[k].far);
      for(let k=spots.length-2;k>=0;k--) ease(spots[k],spots[k+1],spots[k+1].far);
      f.spots=Array.from({length:last+1},()=>[]);
      for(const s of spots) f.spots[s.i].push(s);
    }
  }
  function ease(s,by,far) {
    s.l=Math.max(s.l,by.l-EASE*far-.02); s.r=Math.min(s.r,by.r+EASE*far+.02);
    if(s.r-s.l<1.8) { const m=(s.l+s.r)/2; s.l=m-.9; s.r=m+.9; }
  }
  // The edges at the share t of piece i (from point i-1 to point i).
  function span(f,i,t) {
    const row=f.spots?.[i];
    if(!row?.length) return [-f.val/2,f.val/2];
    const u=clamp(t,0,1)*(row.length-1), k=Math.min(row.length-2,Math.floor(u)), p=row[Math.max(0,k)], q=row[Math.max(0,k)+1]||p;
    return [lerp(p.l,q.l,u-k),lerp(p.r,q.r,u-k)];
  }
  // The strip that is free over the whole length between two shares of a piece.
  function through(f,i,from=0,to=1) {
    const row=f.spots?.[i];
    if(!row?.length) return [-f.val/2,f.val/2];
    let [l,r]=span(f,i,from);
    const end=span(f,i,to);
    l=Math.max(l,end[0]); r=Math.min(r,end[1]);
    for(const s of row) if(s.t>from && s.t<to) { l=Math.max(l,s.l); r=Math.min(r,s.r); }
    return [l,r];
  }
  // Metres from a point to the carriageway of a piece in the street index of malta/atlas.js.
  function away({a,b,dx,dz,len,road,i},x,z) {
    const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1);
    if(!road.spots) return Math.hypot(x-a-t*dx,z-b-t*dz)-road.val/2;
    const [l,r]=span(road,i,t), m=(l+r)/2;
    return Math.hypot(x-a-t*dx+m*dz/len,z-b-t*dz-m*dx/len)-(r-l)/2;
  }
  // The pieces of a road for the kerbs: straight, with a half width at each end.
  function* pieces(f) {
    for(let i=1;i<f.pts.length;i++) {
      const [a,b]=f.pts[i-1], [c,d]=f.pts[i], row=f.spots?.[i], len=Math.hypot(c-a,d-b);
      if(!row || row.length<2 || len<.05) { yield {a,b,c,d,half:f.val/2,wide:f.val/2}; continue; }
      const at=s=>{ const m=(s.l+s.r)/2; return [lerp(a,c,s.t)-m*(d-b)/len,lerp(b,d,s.t)+m*(c-a)/len,(s.r-s.l)/2]; };
      for(let k=1,p=at(row[0]);k<row.length;k++) {
        const q=at(row[k]);
        yield {a:p[0],b:p[1],c:q[0],d:q[1],half:p[2],wide:q[2]};
        p=q;
      }
    }
  }
  function paint(g,f,colour) {
    g.fillStyle=colour;
    g.beginPath();
    for(const {a,b,c,d,half,wide} of pieces(f)) {
      const len=Math.hypot(c-a,d-b)||1, x=(b-d)/len, z=(c-a)/len;
      g.moveTo(a+x*half,b+z*half); g.lineTo(c+x*wide,d+z*wide); g.lineTo(c-x*wide,d-z*wide); g.lineTo(a-x*half,b-z*half);
      g.closePath();
      g.moveTo(a+half,b); g.arc(a,b,half,0,TAU);
      g.moveTo(c+wide,d); g.arc(c,d,wide,0,TAU);
    }
    g.fill();
  }
  return {fit,span,through,away,pieces,paint};
})();
