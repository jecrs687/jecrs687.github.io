// Valletta's outer fortifications: the walls between the ring road at the
// water and the streets above. Lines are the city_wall ways of
// OpenStreetMap (ODbL), listed so that the city lies on the left.
"use strict";
const vallettaWalls=(()=>{
  // lift: how far the terrace behind the parapet is raised above the coarse
  // height map; drop: how far the road below is lowered. Both ease out.
  // walk: how far the wall walk reaches into the city, 5.2 m if not given.
  // step: where the ground climbs, measured from the line. It has to stay
  // hidden inside the masonry and under the walk.
  const lines=[
    {lift:7,drop:3,ease:40,pts:[[43075.7,21954.1],[43089.5,21975.2],[43003.3,22043.9],[42953.9,22083.0],[42916.8,22052.8],[42813.5,21968.0],[42795.0,21950.5],[42781.8,21938.5],[42769.3,21949.1],[42761.2,21956.0],[42749.9,21965.5],[42696.8,22006.9],[42679.2,21988.7],[42622.8,22070.7],[42606.0,22095.1],[42594.3,22112.1],[42573.5,22096.9],[42540.0,22135.3],[42513.2,22163.0],[42523.6,22187.2],[42451.9,22224.2],[42442.6,22227.8],[42433.7,22212.0],[42416.9,22204.4],[42364.0,22182.7],[42328.1,22183.1],[42307.3,22184.3]]},
    {lift:4,drop:2,ease:25,pts:[[43197.8,22384.5],[43232.2,22237.9],[43253.8,22238.5],[43263.2,22226.4],[43275.8,22201.0],[43289.6,22177.7],[43302.3,22152.5]]},
    // St Barbara Bastion. A street runs right behind this parapet.
    {lift:1,drop:22,shelf:3.4,ease:20,walk:1.6,step:-2.6,pts:[[42809.3,22647.5],[42820.9,22650.6],[42913.5,22596.1],[42981.7,22555.6],[42976.8,22540.7],[42976.8,22530]]},
    {lift:2.5,drop:3,ease:25,pts:[[42294.6,22261.3],[42274.4,22273.1],[42170.0,22331.0]]}
  ];
  const CELL=32, REACH=72, grid=new Map();
  for(const l of lines) {
    l.walk??=5.2; l.step??=1.8;
    let s=0; l.seg=[];
    for(let i=1;i<l.pts.length;i++) {
      const [a,b]=l.pts[i-1],[c,d]=l.pts[i],len=Math.hypot(c-a,d-b), g={l,i,a,b,ux:(c-a)/len,uz:(d-b)/len,len,s}; s+=len; l.seg.push(g);
      for(let x=Math.floor((Math.min(a,c)-REACH)/CELL);x<=Math.floor((Math.max(a,c)+REACH)/CELL);x++) for(let z=Math.floor((Math.min(b,d)-REACH)/CELL);z<=Math.floor((Math.max(b,d)+REACH)/CELL);z++) { const k=x*4096+z; if(!grid.has(k)) grid.set(k,[]); grid.get(k).push(g); }
    }
    l.length=s;
  }
  // Signed distance to one line: positive on the city side.
  function measure(x,z,only) {
    const list=grid.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL)); if(!list) return [];
    const best=new Map();
    for(const g of list) {
      if(only && g.l!==only) continue;
      const dx=x-g.a,dz=z-g.b,t=clamp(dx*g.ux+dz*g.uz,0,g.len),px=dx-g.ux*t,pz=dz-g.uz*t,d=Math.hypot(px,pz), across=dx*g.uz-dz*g.ux, o=best.get(g.l);
      // At a corner the segment seen most squarely decides the side.
      if(!o || d<o.d-1e-4 || d<o.d+1e-4 && Math.abs(across)>Math.abs(o.across)) best.set(g.l,{l:g.l,d,across,s:g.s+t});
    }
    return [...best.values()];
  }
  const outside=(x,z)=>x<42100 || x>43375 || z<21870 || z>22730;
  // High ground slopes down to the shore over up to 30 m. Above a wall that
  // stands on a quay it stays level: the wall takes the whole step.
  const quayside=lines.find(l=>l.shelf);
  function bank(x,z,width) {
    if(width<2.3 || outside(x,z)) return width;
    const [o]=measure(x,z,quayside);
    if(!o || o.d>=REACH) return width;
    return lerp(width,2.2,smooth(0,quayside.ease,Math.min(o.s,quayside.length-o.s))*(1-smooth(58,REACH,o.d)));
  }
  function level(x,z,h) {
    if(outside(x,z)) return h;
    let y=h;
    for(const {l,d,across,s} of measure(x,z)) {
      if(d>=REACH) continue;
      const end=smooth(0,l.ease,Math.min(s,l.length-s)), side=across>0?d:-d;
      // The step itself is buried under the wall walk. The ground is only
      // sampled every few metres, so its slope is wider than this.
      const up=smooth(l.step,l.step+1,side);
      // Below Upper Barrakka the quay road runs on a level shelf to the sea.
      // Past both ends of the wall it climbs gently, as the shore does there.
      if(l.shelf) {
        const inner=Math.min(s,l.length-s), sea=malta.distance(x,z);
        const shore=y*smooth(0,Math.min(30,2.2+Math.max(0,y-7)),sea);
        const floor=Math.min(y,l.shelf+.055*Math.max(0,d-12)*(1-smooth(20,60,inner)));
        const quay=lerp(lerp(floor,shore,smooth(60,REACH,d)),lerp(y,floor,end*(1-smooth(36,REACH,d))),smooth(12,18,sea));
        y=lerp(quay,y+l.lift*end*(1-smooth(9,REACH,d)),up);
        continue;
      }
      y+=l.lift*end*(1-smooth(9,REACH,d))*up-Math.min(l.drop,Math.max(0,h-2.6))*end*(1-smooth(12,36,d))*(1-up);
    }
    return y;
  }
  const near=(x,z,r)=>measure(x,z).some(o=>o.d<r);
  // Inside the masonry, from the foot of the batter to the wall walk.
  const within=(x,z)=>measure(x,z).some(o=>o.across>0 ? o.d<o.l.walk+.2 : o.d<4.2);
  const tones=["#cfb88b","#c4ad80","#d8c396","#bca67c"];
  function build() {
    for(const l of lines) {
      const at=[], WALK=l.walk;
      for(const g of l.seg) { const n=Math.max(1,Math.round(g.len/7)); for(let k=at.length?1:0;k<=n;k++) at.push({x:g.a+g.ux*g.len*k/n,z:g.b+g.uz*g.len*k/n,g,corner:k===n}); }
      at.forEach((p,i)=>{
        const u=at[i+1]?at[i+1].g:p.g, ax=p.g.uz+u.uz, az=-p.g.ux-u.ux, m=Math.hypot(ax,az)||1, k=Math.min(1.7,1/Math.max(.4,(ax*p.g.uz-az*p.g.ux)/m));
        p.nx=ax/m*k; p.nz=az/m*k; p.turn=p.g.ux*u.uz-p.g.uz*u.ux; p.lo=Math.min(groundH(p.x-p.nx*6,p.z-p.nz*6),groundH(p.x-p.nx*4,p.z-p.nz*4)); p.hi=groundH(p.x+p.nx*WALK,p.z+p.nz*WALK);
      });
      at.forEach((p,i)=>{ let t=0,w=0; for(let k=-4;k<=4;k++) { const q=at[i+k]; if(q) { t+=q.hi; w++; } } p.top=Math.max(t/w,p.hi)+1.2; });
      for(let i=1;i<at.length;i++) {
        const p=at[i-1],q=at[i],x=(p.x+q.x)/2,z=(p.z+q.z)/2,len=Math.hypot(q.x-p.x,q.z-p.z),ry=Math.atan2(-(q.z-p.z),q.x-p.x); if(len<.2) continue;
        const draw=(m,close)=>{
          const strip=(o0,y0,o1,y1,c,tag,k0=1,k1=1)=>{ const f=m.n,[r,g,b]=rgbOf(c); m.room(4,6); for(const e of [p,q]) for(const [o,y,k] of [[o0,y0,k0],[o1,y1,k1]]) { const O=typeof o==="function"?o(e):o; m.v(e.x+e.nx*O-x,typeof y==="function"?y(e):y,e.z+e.nz*O-z,r*k,g*k,b*k,tag); } m.t(f,f+3,f+1); m.t(f,f+2,f+3); };
          const batter=e=>-3.25-.13*Math.max(0,e.top-e.lo), tone=tones[Math.floor(hash2(i>>2,l.lift)*4)];
          const belt=e=>e.top-1.75, mid=e=>lerp(e.lo,belt(e),.42), midway=e=>lerp(batter(e),-3.25,.42);
          strip(batter,e=>e.lo-1.6,midway,mid,tone,8,.8,.95); strip(midway,mid,-3.25,belt,tone,8,.95,1.02);
          for(const [a,b,c,d,k] of [[-3.25,-.2,-3.5,-.08,.85],[-3.5,-.08,-3.5,.12,1.02],[-3.5,.12,-3.18,.24,1.05]]) strip(a,e=>belt(e)+b,c,e=>belt(e)+d,"#ecd09a",24,k,k);
          strip(-3.18,e=>belt(e)+.24,-3.05,e=>e.top-.12,tone,8,1,1.04); strip(-3.05,e=>e.top-.12,-2,e=>e.top,"#e6cc98",24); strip(-2,e=>e.top,-1.95,e=>e.top-1.1,tone,8,1.02,.86);
          strip(-1.95,e=>e.top-1.1,WALK,e=>e.top-1.1,"#cdb68c",24); strip(WALK,e=>e.top-1.1,WALK+.05,e=>e.top-2.6,"#cdb68c",24,.95,.8);
          // rougher courses at the foot, a drain mouth and capers in the joints
          if(close) {
            const [a,b]=[(p.x+q.x)/2-x,(p.z+q.z)/2-z], nx=(p.nx+q.nx)/2, nz=(p.nz+q.nz)/2, H=(p.top+q.top)/2, L=(p.lo+q.lo)/2;
            for(let k=0;k<3;k++) { const r=hash2(i*3+k,l.drop); if(r<.45 || H-L<4) continue; const v=hash2(i,k+5), y=lerp(L+1.5,H-2.2,v), o=lerp((batter(p)+batter(q))/2,-3.25,(y-L)/(H-1.75-L)), u=(hash2(k,i)-.5)*len*.8; m.blob(.35+.3*r,.24+.2*v,.3,["#6d7f45","#7d8a50","#5e7340"][k],a+nx*(o-.12)+(q.x-p.x)/len*u,y,b+nz*(o-.12)+(q.z-p.z)/len*u); }
            if(i%5===2 && H-L>5) m.box(.3,.22,.7,"#c9a566",a-nx*3.6,H-2.5,b-nz*3.6,{ry});
          }
          if(p.corner && Math.abs(p.turn)>.6 && p.turn>0 && p.top-p.lo>6) watch(m,p.x-x-p.nx*2.7,p.top,p.z-z-p.nz*2.7,close,ry);
        };
        W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{y:0,ry:0});
        const side=(o,d,y)=>W3D.block(x+(p.nx+q.nx)/2*o,z+(p.nz+q.nz)/2*o,len+.5,d,ry,Math.min(p.lo,q.lo)-2,y);
        side(-3,2.1,Math.max(p.top,q.top)); side(WALK/2-1,WALK+2.2,(p.top+q.top)/2-1.1);
      }
    }
  }
  // Sentry box on a corbel at the point of a bastion.
  function watch(m,x,y,z,close,ry) {
    const s="#e3c386", n=close?8:6;
    for(let k=0;k<4;k++) m.cyl(1.05-.24*(3-k),1.05-.24*(2.4-k),.5,n,s,x,y-3+k*.5,z,{trim:3}); m.cyl(1.2,1.2,.2,n,"#efd6a2",x,y-1,z,{trim:3}); m.cyl(1.02,1,3,n,s,x,y-.8,z,{trim:1}); m.cyl(1.24,1.2,.22,n,"#efd6a2",x,y+2.2,z,{trim:3});
    m.cyl(1.06,.7,.55,n,s,x,y+2.42,z,{trim:3}); m.cyl(.7,.2,.4,n,s,x,y+2.97,z,{trim:3}); m.blob(.2,.24,.2,"#efd6a2",x,y+3.6,z,{rough:0});
    for(let k=0;k<4;k++) { const a=k*Math.PI/2+ry; m.pane(.34,1,"#3a2e22",x+Math.sin(a)*1.0,y+.5,z+Math.cos(a)*1.0,{ry:a}); }
  }
  return {level,bank,near,within,build,draw:()=>false};
})();
