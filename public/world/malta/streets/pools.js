// The swimming pools of gardens, hotels and lidos: a stone rim, turquoise water, and a floor that slopes in from the edge
// so that Emma can wade in and out. Their outlines come from the map and the aerial survey (tools/survey-malta.py).
"use strict";
const maltaPools = (()=>{
  const pick=(list,r)=>list[Math.floor(r*list.length)];
  const RIM=.13, WATER=.07, DEEP=1.1, WIDTH=.34;
  // Pools of the finished window and of the one being built. Both lists are short.
  let known=[], coming=[];
  const depthAt=(pool,x,z)=>{
    let d=Infinity;
    for(let i=0,j=pool.pts.length-1;i<pool.pts.length;j=i++) d=Math.min(d,segDist(x,z,pool.pts[j],pool.pts[i]));
    return Math.min(DEEP,d*.85);
  };
  function rim(m,{pts,y},x,z,side) {
    const n=pts.length, stone=rgbOf("#d6cbb4");
    // Mitred corners: every point of the outer edge lies on the lines of both its sides.
    const outer=pts.map((p,i)=>{
      const a=pts[(i+n-1)%n], b=pts[(i+1)%n], u=Math.hypot(p[0]-a[0],p[1]-a[1]), v=Math.hypot(b[0]-p[0],b[1]-p[1]);
      const nx=side*((p[1]-a[1])/u+(b[1]-p[1])/v), nz=-side*((p[0]-a[0])/u+(b[0]-p[0])/v), l=Math.max(.8,nx*nx+nz*nz);
      return [p[0]+nx*2*WIDTH/l,p[1]+nz*2*WIDTH/l];
    });
    for(let i=0;i<n;i++) {
      const j=(i+1)%n, k=m.n;
      for(const [p,h] of [[pts[i],WATER-.06],[pts[j],WATER-.06],[pts[i],RIM],[pts[j],RIM],[outer[i],RIM],[outer[j],RIM],[outer[i],-.7],[outer[j],-.7]])
        m.v(p[0]-x,y+h,p[1]-z,...stone,24);
      for(let q=0;q<6;q+=2) if(side>0) { m.t(k+q,k+q+2,k+q+1); m.t(k+q+1,k+q+2,k+q+3); } else { m.t(k+q,k+q+1,k+q+2); m.t(k+q+1,k+q+3,k+q+2); }
    }
  }
  function draw(m,cx,cz,list) {
    coming=[];
    m.at(cx,0,cz,0);
    for(const f of list) {
      if(f.type!==121 || f.pts.length<3) continue;
      const heights=f.pts.map(([x,z])=>groundH(x,z)), low=Math.min(...heights), y=Math.max(...heights);
      // A pool that the ground of the game can't hold level, and one under a building, stay out.
      const [mx,mz]=[(f.x0+f.x1)/2,(f.z0+f.z1)/2];
      if(y-low>1.6 || y<.9 || malta.nearby(mx,mz,1).some(h=>h.type<100 && malta.inside(h,mx,mz))) continue;
      const area=f.pts.reduce((s,[a,b],i)=>{ const [c,d]=f.pts[(i+1)%f.pts.length]; return s+a*d-c*b; },0);
      const pool={...f,y}, tint=rgbOf(pick(["#8fe6ee","#9beaf0","#7fdcec","#a4ece6"],hash2(f.id,5))), first=m.n;
      for(const [x,z] of f.pts) m.v(x-cx,y+WATER,z-cz,...tint,4);
      for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(f.pts.map(([x,z])=>new THREE.Vector2(x,z)),[])) m.t(first+a,first+c,first+b);
      rim(m,pool,cx,cz,area>0?1:-1);
      coming.push(pool);
    }
  }
  const at=(x,z)=>known.find(p=>x>p.x0 && x<p.x1 && z>p.z0 && z<p.z1 && malta.inside(p,x,z));
  return {draw,show() { known=coming; },
    // The bed under a point, or null outside the pools.
    bed(x,z) { const pool=at(x,z); return pool ? pool.y+WATER-depthAt(pool,x,z) : null; },
    surface(x,z) { const pool=at(x,z); return pool ? pool.y+WATER : null; }};
})();
