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
    {lift:2.5,drop:3,ease:25,pts:[[42294.6,22261.3],[42274.4,22273.1],[42170.0,22331.0]]},
    // The land front. Here the ground is measured (ground.js) and already has its walls and ditch: the lines only
    // say where the edge is (cut) and draw the stone. plain: a straight face with a low parapet and a paved edge.
    // St Michael's and St John's Bastions, with the round shoulder beside City Gate
    {cut:true,pts:[[42260.6,22372.4],[42295.3,22456.6]]},
    {cut:true,pts:[[42306.9,22469.3],[42296,22474.4],[42286.3,22465.9],[42282.3,22457.3],[42277.2,22448.6],[42271.9,22450.2],[42267.9,22454.5],[42266.9,22462.5],[42270.5,22512.2],[42271.5,22535.1],[42272.1,22549.9],[42339.7,22605.1],[42346.6,22608.6],[42352.9,22606.7],[42356.9,22601.6],[42355.7,22592.6],[42347.7,22581.6],[42356.8,22576.1]]},
    // St James's Bastion
    {cut:true,pts:[[42430.3,22676.9],[42439.4,22686.4],[42429.1,22693.8],[42414.3,22677.1],[42410.1,22674],[42403.8,22675],[42401.9,22677.7],[42400.9,22682.8],[42401.2,22689.2],[42434.5,22770.9],[42527,22761.2],[42533.5,22757.5],[42536.5,22750.5],[42535,22744],[42529.5,22739.5],[42522.4,22737.8],[42522.4,22731],[42558.5,22739.8]]},
    // The outer side of the ditch: along Triton Square, on both sides of the bridge, and on to the west
    {cut:true,plain:true,pts:[[42393.1,22719.9],[42377.6,22681.8],[42366.6,22651.8]]},
    {cut:true,plain:true,pts:[[42361.2,22644.3],[42316.2,22611.9],[42291.7,22592],[42260.2,22569.1],[42251.8,22562.5],[42247.6,22538.4],[42246.9,22513.1]]},
    // The terrace over the bus terminus: its side to the ditch, then the one to the buses
    {cut:true,plain:true,pts:[[42553,22774.8],[42496.7,22784],[42442.1,22792.6],[42421.5,22796.6],[42413,22773.6],[42393.6,22721]]},
    {cut:true,plain:true,pts:[[42391.7,22721.1],[42368.4,22738],[42367.8,22860.3],[42434.9,22838.6],[42496.3,22816.6]]},
    // The west side of the square, and the raised corner beside it
    {cut:true,plain:true,pts:[[42281.3,22621.8],[42260.3,22659.4],[42249.1,22680.8]]},
    // Castille Square and Upper Barrakka, above the road into the ditch
    {cut:true,plain:true,pts:[[42578.5,22741.5],[42617.5,22751.9],[42618.3,22760.6],[42608.5,22760],[42602.4,22762.4],[42598.5,22767],[42600.2,22771.1],[42628.2,22791.2],[42656.1,22810.1],[42667.1,22818],[42688.6,22827.7],[42690.8,22822.6]]},
    // The other side of that road: the bastion with the entrance to Lascaris War Rooms
    {cut:true,pts:[[42612.9,22873.7],[42615.6,22879],[42638.7,22868.3],[42661,22851],[42659,22842.5],[42634.7,22825.8],[42617.2,22814.7],[42599.6,22802.8],[42571.5,22786.5]]},
    // Both sides of the road bridge to Castille, Triq Girolamo Cassar
    {cut:true,plain:true,walk:1.4,pts:[[42433.4,22889.9],[42488.9,22877.2],[42515.8,22870.4],[42526.3,22866.3],[42536.1,22860.7],[42547.9,22849.4],[42557.9,22828.9],[42566.9,22784.9],[42571.9,22762],[42576.7,22740.8]]},
    {cut:true,plain:true,walk:1.4,pts:[[42562.5,22737.6],[42557.7,22758.8],[42552.7,22781.9],[42543.9,22824.9],[42535.9,22841.2],[42527.1,22849.1],[42520.1,22853.1],[42511.8,22856.4],[42485.5,22863],[42430.2,22875.7]]},
    // From the head of the right-hand stairs along the granaries, over the street behind Parliament
    {cut:true,plain:true,pts:[[42475.5,22628.6],[42471,22635],[42467.3,22641],[42461.4,22654.6],[42457.2,22664.4],[42450.8,22664.6],[42444.4,22664.4]]},
    // The curtain walls beside City Gate, drawn by valletta.js
    {cut:true,hidden:true,pts:[[42356.8,22576.1],[42394.1,22626.1]]},
    {cut:true,hidden:true,pts:[[42396.3,22629.2],[42430.3,22676.9]]}
  ];
  const CELL=32, REACH=72, grid=new Map();
  for(const l of lines) {
    l.walk??=5.2; l.step??=1.8; l.lift??=0; l.drop??=0; l.ease??=0;
    // The mapped line runs along the upper edge of the stone. in: how far the drawn profile moves into the city.
    l.in=l.cut?l.plain?.4:2.9:0; l.piece=l.cut?10:7;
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
  const outside=(x,z)=>x<42100 || x>43375 || z<21870 || z>22900;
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
      if(d>=REACH || l.cut) continue;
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
  // The survey sees a wall as a slope of a few metres. Give the measured ground its edge back: low up to the
  // stone, high from under the paving behind it.
  const LOW=5.5, HIGH=6.5, EDGE=2.4;
  function cut(x,z,h) {
    if(outside(x,z)) return h;
    let y=h;
    for(const {l,d,across,s} of measure(x,z)) {
      if(!l.cut || d>=HIGH || (s<=0 || s>=l.length) && Math.abs(across)<d*.94) continue;
      const side=across>0?d:-d;
      if(side<=-LOW) continue;
      const g=l.seg.findLast(g=>g.s<=s) || l.seg[0], t=s-g.s, nx=g.uz, nz=-g.ux;
      // On the round shoulders the segments change fast: measure across the nearest one.
      const at=o=>vallettaGround.at(g.a+g.ux*t+nx*o,g.b+g.uz*t+nz*o) ?? h;
      y=side<EDGE ? Math.min(y,at(-LOW)) : Math.max(y,at(HIGH));
    }
    return y;
  }
  const near=(x,z,r)=>measure(x,z).some(o=>!o.l.hidden && o.d<r);
  // Inside the masonry, from the foot of the batter to the wall walk.
  const within=(x,z)=>measure(x,z).some(o=>o.l.hidden ? false : o.across>0 ? o.d<o.l.walk+o.l.in+.2 : o.d<4.2-o.l.in);
  const tones=["#cfb88b","#c4ad80","#d8c396","#bca67c"];
  function build() {
    for(const l of lines) {
      if(l.hidden) continue;
      const at=[], WALK=l.walk;
      for(const g of l.seg) { const n=Math.max(1,Math.round(g.len/l.piece)); for(let k=at.length?1:0;k<=n;k++) at.push({x:g.a+g.ux*g.len*k/n,z:g.b+g.uz*g.len*k/n,g,corner:k===n}); }
      at.forEach((p,i)=>{
        const u=at[i+1]?at[i+1].g:p.g, ax=p.g.uz+u.uz, az=-p.g.ux-u.ux, m=Math.hypot(ax,az)||1, k=Math.min(1.7,1/Math.max(.4,(ax*p.g.uz-az*p.g.ux)/m));
        p.nx=ax/m*k; p.nz=az/m*k; p.turn=p.g.ux*u.uz-p.g.uz*u.ux; p.lo=Math.min(groundH(p.x-p.nx*6,p.z-p.nz*6),groundH(p.x-p.nx*4,p.z-p.nz*4)); p.x+=p.nx*l.in; p.z+=p.nz*l.in; p.hi=groundH(p.x+p.nx*WALK,p.z+p.nz*WALK);
        // A straight edge lies on the highest ground around it, or the paving of the square would come through.
        const most=p.hi+.8;
        if(l.plain) for(const along of [-3.5,0,3.5]) for(const o of [.45,.65,.85,1]) p.hi=Math.max(p.hi,Math.min(most,groundH(p.x+p.nx*WALK*o+p.g.ux*along,p.z+p.nz*WALK*o+p.g.uz*along)));
      });
      // An end that touches a lower square keeps the height of its own terrace.
      if(l.plain) for(const [end,next] of [[at[0],at[1]],[at.at(-1),at.at(-2)]]) if(next.hi-end.hi>2) end.hi=next.hi;
      at.forEach((p,i)=>{ let t=0,w=0; for(let k=-4;k<=4;k++) { const q=at[i+k]; if(q) { t+=q.hi; w++; } } p.top=(l.plain?p.hi:Math.max(t/w,p.hi))+1.2; });
      for(let i=1;i<at.length;i++) {
        const p=at[i-1],q=at[i],x=(p.x+q.x)/2,z=(p.z+q.z)/2,len=Math.hypot(q.x-p.x,q.z-p.z),ry=Math.atan2(-(q.z-p.z),q.x-p.x); if(len<.2) continue;
        const draw=(m,close)=>{
          const strip=(o0,y0,o1,y1,c,tag,k0=1,k1=1)=>{ const f=m.n,[r,g,b]=rgbOf(c); m.room(4,6); for(const e of [p,q]) for(const [o,y,k] of [[o0,y0,k0],[o1,y1,k1]]) { const O=typeof o==="function"?o(e):o; m.v(e.x+e.nx*O-x,typeof y==="function"?y(e):y,e.z+e.nz*O-z,r*k,g*k,b*k,tag); } m.t(f,f+3,f+1); m.t(f,f+2,f+3); };
          if(l.plain) {
            // Big pale courses, a coping at the height of a railing, and the paved edge that hides the drop.
            const foot=e=>-.62-.035*Math.max(0,e.top-e.lo), tone=tones[Math.floor(hash2(i>>1,l.pts.length)*4)], floor=e=>e.top-1.12;
            strip(foot,e=>e.lo-1.6,-.62,e=>floor(e)-.5,tone,8,.74,.96); strip(-.62,e=>floor(e)-.5,-.62,e=>e.top-.16,"#dcc598",24);
            strip(-.62,e=>e.top-.16,-.7,e=>e.top-.16,"#e8d6b0",24,.8,.8); strip(-.7,e=>e.top-.16,-.7,e=>e.top,"#e8d6b0",24); strip(-.7,e=>e.top,-.02,e=>e.top,"#ecdcb9",24);
            strip(-.02,e=>e.top,-.02,e=>e.top-.16,"#e8d6b0",24); strip(-.1,e=>e.top-.16,-.1,floor,"#d9c49c",24,1,.86);
            strip(-.1,floor,WALK,floor,"#d8c5ae",24);
            // Joints between the slabs of that edge.
            if(close) for(let k=0,n=Math.round(len/1.5);k<n;k++) {
              const on=(o,t)=>[lerp(p.x+p.nx*o,q.x+q.nx*o,t)-x,lerp(floor(p),floor(q),t)+.002,lerp(p.z+p.nz*o,q.z+q.nz*o,t)-z];
              m.beam(on(-.1,k/n),on(WALK,k/n),.007,"#8f7e68");
              if(!k) for(const o of [WALK*.36,WALK*.7]) m.beam(on(o,0),on(o,1),.007,"#8f7e68");
            }
            strip(WALK,floor,WALK+.05,e=>floor(e)-1.2,"#c9b793",24,.95,.8);
            return;
          }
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
          if(p.corner && Math.abs(p.turn)>.6 && p.turn>0 && p.top-p.lo>6 && (!l.cut || p.g.len>30 && q.g.len>30)) watch(m,p.x-x-p.nx*2.7,p.top,p.z-z-p.nz*2.7,close,ry);
        };
        W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{y:0,ry:0});
        // The drawn strips fan out at a bend. A solid piece is as long as the longer of its two edges, so no wedge stays open.
        const slab=(o,d)=>{
          const end=(e,o)=>[e.x+e.nx*o,e.z+e.nz*o], [a,b]=end(p,o),[c,e]=end(q,o);
          const long=Math.max(...[-d/2,0,d/2].map(k=>{ const [a,b]=end(p,o+k),[c,e]=end(q,o+k); return Math.hypot(c-a,e-b); }));
          return {x:(a+c)/2,z:(b+e)/2,long,ry:Math.hypot(c-a,e-b)>.3 && (c-a)*(q.x-p.x)+(e-b)*(q.z-p.z)>0?Math.atan2(-(e-b),c-a):ry};
        };
        const side=(o,d,y)=>{ const s=slab(o,d); W3D.block(s.x,s.z,s.long+.5,d,s.ry,Math.min(p.lo,q.lo)-2,y); };
        // The walk behind the parapet is a floor of its own. The ground below it already falls away.
        const walk=(o,d,under)=>{
          const y=e=>e.top-under, s=slab(o,d);
          side(o,d,Math.min(y(p),y(q))-.05);
          W3D.ramp(s.x,s.z,s.long+.7,d,s.ry,(y(p)+y(q))/2,(y(q)-y(p))/Math.max(s.long,len),0);
        };
        if(l.plain) { side(-.36,.6,Math.max(p.top,q.top)); walk(WALK/2,WALK+.2,1.12); continue; }
        side(-3,2.1,Math.max(p.top,q.top)); walk(WALK/2-1,WALK+2.2,1.1);
      }
      for(const [i,p] of at.entries()) {
        const {top,lo}=p, X=p.x-p.nx*(l.plain?.36:3), Z=p.z-p.nz*(l.plain?.36:3), end=l.plain && (!i || i===at.length-1);
        // Straight blocks leave a gap on the outside of a bend. A round one fills it.
        W3D.round(X,Z,end?.8:l.plain?.34:1.15,top-lo+2,lo-2);
        // A pier closes the open end of a parapet.
        if(end) W3D.put(X,Z,m=>{ m.box(1.1,top-lo+1.75,1.1,"#dfcaa0",0,0,0,{trim:1});m.box(1.3,.16,1.3,"#ecdcb9",0,top-lo+1.75,0,{trim:3}); },undefined,{y:lo-1.5,ry:Math.atan2(-p.g.uz,p.g.ux)});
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
  return {level,bank,cut,near,within,build,draw:()=>false};
})();
