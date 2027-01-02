// Northern Malta, Comino and Gozo. Positions are in projected atlas metres.
// Churches use a local origin on the centre of the entrance, with +Z out.
"use strict";
const northernSights=(()=>{
  const stone="#e2bf8d", pale="#f0d9ad", ochre="#bc9162", dark="#443731", teal="#38666c", wood="#8f7a5f", cream="#f5ebd3", both=[-1,1];
  const byBounds=new Map();
  function key(x,z) { return Math.round(x*10)*1000000+Math.round(z*10); }
  function site(x0,z0,id,x,z,ry,h) { byBounds.set(key(x0,z0),{id,x,z,ry,h}); }
  const aquarium=[34644,15694,.25];
  const aquariumReturns=new Set([key(34637.7,15713.8),key(34651.8,15709.4),key(34660.9,15702)]);
  const cathedral=[18083.55,5982.1,-.981];
  site(18077.6,5949.1,"gozo",...cathedral,17.8);
  const gozoLid=13;                                   // the lowest roof, behind the nave; build() adds the taller parts
  // Two flights climb from the sunken square: a broad one, a landing with
  // the bronze figures, then a narrower one to the door. The visible stairs
  // and the platforms used by the walker share these treads.
  const steps=Array.from({length:26},(_,i)=>({
    w:i<18?20.61:13.78,d:16.7-i*.42-(i<18?0:2.9),top:-2.71+(i+1)*.24
  }));
  // The church steps of Ta' Pinu and Xewkija, for the drawing and the walker: size, distance before the door and height.
  const pinuSteps=Array.from({length:5},(_,j)=>({w:15.5-.5*j,d:4.2-.62*j,z:2.1-.31*j,top:.1+j*.2}));
  // The ground falls away in front of the church, so four more steps go on down below its floor.
  const xewkijaSteps=Array.from({length:12},(_,i)=>i-4).map(j=>({w:17.6-.1*j,d:7.4-.62*j,z:3.9-.31*j,top:j*.19}));
  site(15822.2,4201.9,"pinu",15883.35,4243.75,1.124,12.4);
  const xewkija=[20011.2,7555.45,-3.13];
  site(19992.1,7555.3,"xewkija",...xewkija,20.4);
  // malta-heritage registers the position and height of these five.
  site(27385.2,13900.3,"redtower");
  site(26197.6,10319.1,"marytower");
  site(13782.5,5600.2,"dwejra");
  site(20526.6,5562.6,"kola");
  site(34617.3,15669.4,"aquarium");
  // Rock edges the 32 m elevation grid has smoothed away. Each follows a line
  // of points with the high ground on its left. top: height of the lip there;
  // back: how far inland it takes to meet the mapped slope again. The ground,
  // the walker and the rock faces drawn on them all read these lines.
  const scarps=[];
  function scarp(pts,back,{foot=null,drop=2.2,...look}={}){
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),e=back+4,run=[0];
    for(let i=1;i<pts.length;i++)run.push(run[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    scarps.push({pts,back,foot,drop,run,look,x0:Math.min(...xs)-e,x1:Math.max(...xs)+e,z0:Math.min(...zs)-e,z1:Math.max(...zs)+e});
  }
  // The faces wander in and out between the surveyed points.
  const wander=(x,z)=>2.6*noise(x*.061+4,z*.061)+1.1*noise(x*.17,z*.17+8);
  function raised(x,z,h){
    for(const s of scarps){
      if(s.look.measured||x<s.x0||x>s.x1||z<s.z0||z>s.z1)continue;
      let best=1e9,side=0,top=0,t0=0;
      for(let i=1;i<s.pts.length;i++){
        const [ax,az,ah]=s.pts[i-1],[bx,bz,bh]=s.pts[i],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;
        const u=((x-ax)*dx+(z-az)*dz)/L,t=clamp(u,0,1),d=Math.hypot(x-ax-dx*t,z-az-dz*t);
        if(d<best){best=d;side=(z-az)*dx-(x-ax)*dz;top=lerp(ah,bh,t);t0=lerp(s.run[i-1],s.run[i],t);if((i===1&&u<0)||(i===s.pts.length-1&&u>1))side=Math.min(side,-1);}
      }
      const d=(side<0?best:-best)+wander(x,z);                 // positive on the high side
      const L=s.run[s.run.length-1],end=smooth(0,14,t0)*smooth(0,14,L-t0)*(1-smooth(s.back*.55,s.back,best));
      if(d>0)h=lerp(h,Math.max(h,top+.35*noise(x*.09,z*.09)-.02*d),smooth(0,s.drop,d)*end);
      else if(s.foot!=null)h=lerp(h,Math.min(h,s.foot-d*.42),end*(1-smooth(9,20,-d)));
    }
    return h;
  }
  // The survey has a height every 4 m, which leans a cliff back. Along the measured edges the ground
  // of both sides is therefore drawn up to the line, so that the drop stands upright. Gives where to read it.
  const REACH=11;
  function parted(x,z){
    let near=REACH,next=REACH,to=null;
    for(const s of scarps){
      if(!s.look.measured||x<s.x0||x>s.x1||z<s.z0||z>s.z1)continue;
      let best=REACH,px=0,pz=0,side=1,t0=0;
      for(let i=1;i<s.pts.length;i++){
        const [ax,az]=s.pts[i-1],[bx,bz]=s.pts[i],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;
        const u=((x-ax)*dx+(z-az)*dz)/L,t=clamp(u,0,1),d=Math.hypot(x-ax-dx*t,z-az-dz*t);
        if(d<best){best=d;side=(z-az)*dx-(x-ax)*dz<0?1:-1;px=dz/Math.sqrt(L);pz=-dx/Math.sqrt(L);t0=lerp(s.run[i-1],s.run[i],t);}
      }
      if(best>=near){next=Math.min(next,best);continue;}
      next=near;near=best;
      const push=side*(1-best/REACH)*(s.look.push??6.5)*smooth(0,10,t0)*smooth(0,10,s.run[s.run.length-1]-t0);
      to=[px*push,pz*push];
    }
    if(!to)return [x,z];
    const k=smooth(0,5,next-near); // between two edges neither may win at once
    return [x+to[0]*k,z+to[1]*k];
  }
  // Tag 29 is bare rock: the shader cuts the beds, hollows and rain streaks,
  // so the shapes stay coarse and the colours close together.
  const ROCK=29,strata=["#c2a576","#cdb58c","#d8c096","#c8a878","#ddc79f","#cfae7c","#d6c29c","#c9b48f"];
  // The faces round Anchor Bay: orange and tawny above, cream where they are fresh.
  const tawny=["#a98a66","#bfa47c","#d6c5a2","#9a7a58","#cbb48c","#b39269","#ddcfb0"];
  function rock(m,...shape){
    const k=m.n;
    maltaStone.slab(m,...shape);
    for(let i=k;i<m.n;i++)m.col[4*i+3]=ROCK;
  }
  // A big weathered boulder: rounded, with flats and hollows. Its shape holds from afar, where rock() shows a block.
  function crag(m,x,y,z,w,h,d,ry,seed,color){
    const rings=5,n=9,k=m.n,rgb=rgbOf(color),c=Math.cos(ry),s=Math.sin(ry);
    m.room((rings+1)*n,rings*n*6);
    for(let j=0;j<=rings;j++){
      const v=j/rings,y1=v**.85,wide=j===rings?.3:Math.sqrt(1-(v*.93)**3);
      for(let i=0;i<n;i++){
        const a=i/n*TAU,cut=.74+.42*hash2(seed*13+i*3,j>>1)+.14*(hash2(seed+i,j*7)-.5);
        const u=Math.cos(a)*w/2*wide*cut*1.1,t=Math.sin(a)*d/2*wide*cut*1.1,g=(.8+.22*v)*(.93+.14*hash2(i+seed,j));
        m.v(x+u*c+t*s,y+h*y1*(j===rings?1:.93+.12*hash2(seed+j,i)),z-u*s+t*c,rgb[0]*g,rgb[1]*g,rgb[2]*g,ROCK);
        if(j){const p=k+(j-1)*n+i,q=k+(j-1)*n+(i+1)%n;m.t(p,p+n,q);m.t(q,p+n,q+n);}
      }
    }
    m.room(0,(n-2)*3);
    for(let i=1;i<n-1;i++)m.t(k+rings*n,k+rings*n+i+1,k+rings*n+i);
  }
  // Bedded faces over those scarps. Hard beds stand out, soft ones are cut
  // back, and joints break the line every few metres.
  function faces(s){
    const L=s.run[s.run.length-1],piece=12;
    // On measured ground the line is exact and nothing wanders.
    const bend=s.look.measured?()=>0:wander, beds=s.look.warm?tawny:strata;
    const spot=t=>{let i=1;while(i<s.run.length-1&&t>s.run[i])i++;const u=(t-s.run[i-1])/(s.run[i]-s.run[i-1]),a=s.pts[i-1],b=s.pts[i],l=s.run[i]-s.run[i-1];return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),(b[1]-a[1])/l,-(b[0]-a[0])/l];};
    s.far=[];
    for(let a=0;a<L-1;a+=piece){
      const [X,Z]=spot(a+piece/2);
      const columns=near=>{
        const n=Math.round(piece/(near?1.5:2.4)),cols=[];
        for(let i=0;i<=n;i++){
          const t=Math.min(L,a+piece*i/n),[x,z,nx,nz]=spot(t);
          // Find the drop of the ground across the line.
          let q=0;for(let k=0;k<5;k++)q=bend(x+nx*q,z+nz*q);
          const up=s.look.measured?2.6:3.2,down=s.look.measured?2.6:1.6;
          const hi=groundH(x+nx*(up-q),z+nz*(up-q)),lo=groundH(x-nx*(down+q),z-nz*(down+q));
          cols.push({x:x-nx*q,z:z-nz*q,nx,nz,hi,lo,t});
        }
        return cols;
      };
      const drop=cols=>Math.max(...cols.map(c=>c.hi-c.lo));
      // The block that has fallen from column i, or nothing.
      const fallen=(c,i)=>{
        const e=hash2(i+a|0,s.z0|0),w=.8+2.2*e;
        if(e<.7)return {x:c.x-c.nx*(3.4+2.5*e),y:groundH(c.x-c.nx*4,c.z-c.nz*4)-.5,z:c.z-c.nz*(3.4+2.5*e),w,h:.6+w*.55,ry:e*6};
      };
      const draw=(m,near)=>{
        const cols=columns(near),n=cols.length-1,most=drop(cols);
        if(most<1.4)return;
        const rows=Math.max(3,Math.round(most/(near?1.05:1.9))),k=m.n;
        m.room((n+1)*(rows+2),n*(rows+1)*6);
        cols.forEach((c,i)=>{
          for(let j=0;j<=rows+1;j++){
            const u=Math.min(1,j/rows),y=lerp(c.lo-1,c.hi+.12,u);
            // Joints wander as they climb; straight ones would read as pleats.
            const joint=1.25*noise(c.t*.17+y*.13,s.x0+y*.09)+.6*noise(c.t*.5,3+y*.31);
            const bed=Math.floor(y/1.9+.35*noise(c.x*.03,c.z*.03)),hard=hash2(bed,s.x0|0);
            // From afar single chipped corners would read as folded paper.
            let out=(1-u)*2.1+(near?.95:.85)*(hard-.35)+joint*(near?.45+.55*hard:.5)+(near?.5*(hash2(i+a*3|0,j)-.5):0)+.25;
            if(u===1)out=j>rows?-2.6:.35+.6*joint;
            // The far ground is drawn in larger squares and would swallow a face that stands close to it.
            if(!near&&s.look.measured&&j<=rows)out+=1.5;
            const g=near?.86+.16*hash2(i*3+a|0,j*5)+.05*joint:.94+.05*joint;
            // Old faces are crusted grey; fresh falls leave ochre scars.
            const crust=clamp((s.look.warm?.2:.38)+.75*noise(c.x*.045+y*.02,c.z*.045+y*.05),0,s.look.warm?.5:.8);
            const rgb=rgbOf(beds[Math.floor(hash2(bed,7)*beds.length)]).map((v,e)=>lerp(v,[176,166,146][e],crust)*g);
            if(hard<.25&&u<1)rgb.forEach((v,e)=>rgb[e]=v*.88);
            m.v(c.x-c.nx*out-X,y-m.y+(j>rows?.1:0),c.z-c.nz*out-Z,...rgb,ROCK);
            if(i&&j){const p=k+i*(rows+2)+j,o=p-rows-2;m.t(o-1,o,p);m.t(o-1,p,p-1);m.t(o-1,p,o);m.t(o-1,p-1,p);}
          }
        });
        // Fallen blocks along the foot and bushes on the ledges.
        cols.forEach((c,i)=>{
          const e=hash2(i+a|0,s.z0|0),b=i%(near?2:1)?null:fallen(c,i);
          if(b)rock(m,near,b.x-X,b.y-m.y,b.z-Z,b.w,b.h,b.w*.8,b.ry,i+a|0,"#c7a577");
          if(e>.45&&s.look.green!==0){const r=.7+.8*hash2(i,a|0);m.blob(r*1.2,r*.7,r,e>.72?"#6a7a40":"#7f8a4c",c.x-c.nx*(4.2-e)-X,groundH(c.x-c.nx*4,c.z-c.nz*4)-m.y+.25,c.z-c.nz*(4.2-e)-Z);}
        });
      };
      const cols=columns(true);
      if(drop(cols)>=1.4)cols.forEach((c,i)=>{
        const b=i%2?null:fallen(c,i);
        if(b)W3D.mass(b.x,b.z,b.w*.85,b.w*.68,b.ry,b.y-1,b.y+b.h*.95);
      });
      s.far.push([X,Z,draw]);
      W3D.put(X,Z,m=>draw(m,true),s.look.wide?null:m=>draw(m,false),{y:0});
    }
  }
  // A rock as drawn by rock(), standing `y` above the ground of its place. In the water it stays open for swimmers.
  function boulder(x,z,ry,w,h,d,y){
    const g=groundH(x,z);
    if(malta.distance(x,z)>1)W3D.mass(x,z,w*.85,d*.85,ry,g-1,g+y+h*.95);
  }
  // Open ground: no house, and no road or path within reach.
  function open(x,z,e=1){
    return !malta.nearby(x,z,e).some(f=>f.type<100||f.type===100&&f.pts.some(([a,b],i)=>{
      if(!i)return false;
      const [c,d]=f.pts[i-1],u=a-c,v=b-d,t=clamp(((x-c)*u+(z-d)*v)/(u*u+v*v||1),0,1);
      return Math.hypot(x-c-u*t,z-d-v*t)<f.val/2+1+e;
    }));
  }
  // The 32 m DEM blends cliffs and built terraces into ramps. Keep quay,
  // forecourt and beach geometry on the same surface as the walker.
  function level(x,z,h) {
    const [u,v]=parted(x,z);
    // Level sand behind the arrival at Għajn Tuffieħa, or the slope there would hide the bay.
    const stand=Math.hypot(x-27594,z-18970);
    if(stand<18){const g=northernGround.level(x,z,h);return lerp(Math.min(g,3.4+.12*Math.max(0,x-27594)),g,smooth(8,18,stand));}
    return raised(x,z,northernGround.level(x,z,flattened(x,z,h),u,v));
  }
  function flattened(x,z,h) {
    if(x>18030 && x<18096 && z>5964 && z<6026) {
      // The Cittadella square lies well below the cathedral door.
      const [u,v]=turn(x-18083.55,z-5982.1,.981);
      const floor=120.05+Math.max(0,16.4-v)*.31;
      h=lerp(h,Math.min(h,floor),smooth(-1,2,v)*(1-smooth(26,36,v))*(1-smooth(13,20,Math.abs(u))));
    }
    if(x>34570 && x<34730 && z>15630 && z<15766) {
      const r=Math.hypot(x-34651,z-15696);
      return lerp(10.6,h,smooth(41,63,r));
    }
    if(x>27495 && x<27596 && z>18391 && z<18510) {
      const r=Math.hypot(x-27544,(z-18454)*.82);
      return lerp(Math.min(1.8,h),h,smooth(31,45,r));
    }
    return h;
  }
  function prepare(f) {
    if (f.type>=100) return true;
    const code=key(f.x0,f.z0);
    // Outlines the mapping puts on the cliff above the village: there is
    // only garigue up there.
    if(f.x0>27120 && f.x0<27400 && f.z0>15340 && f.z0<15379)return false;
    // The farm sheds and stables above the eastern cliff are no part of the film set.
    if(f.type===0 && f.x0>27270 && f.x0<27400 && f.z0>15378 && f.z0<15450 && (f.x0>27326 || f.z0<15403 || f.x0>27296)){f.north={id:"centre",rise:3.2};return true;}
    // One long red-roofed hall by the beach, bent like a bow; the map has it twice.
    if(code===key(27288.1,15444.5)||code===key(27211.3,15450.1)) return false;
    if(code===key(27278.9,15445.1)){
      f.pts=[...hallLine.map(p=>beside(p,-6.2)),...hallLine.toReversed().map(p=>beside(p,6.2))];
      f.north={id:"hall",x:27288,z:15459,ry:0,h:5.4};
      return true;
    }
    if(code===key(27205.1,15450.9)){f.north={id:"canteen",x:27212.4,z:15457.2,ry:-.1,h:7.2};return true;}
    // One house stands across the street of boards on the map; the photo from the air shows the way open.
    if(f.x0>27184 && f.x0<27187 && f.z0>15436 && f.z0<15438.5) f.pts=f.pts.map(([x,z])=>[x,Math.max(z,15440)]);
    // Nor are there houses on the rocks west of the film set.
    if(f.x0>27096 && f.x0<=27162 && f.z0>15370 && f.z0<15470)return false;
    // These narrow fragments correspond to the outer corners of the
    // aquarium canopy. Freestanding houses here would block its doors.
    if(aquariumReturns.has(code))return false;
    f.north=byBounds.get(code);
    // Roof shade and collisions both follow the footprint. Trim it to the
    // walls that reach the roof: the tower without its plinth, and the
    // basilica without its open porch.
    // Nobody walks into the aquarium: its walls are the round glass under the shell, not the star on the map.
    if(f.north?.id==="aquarium")
      f.pts=Array.from({length:20},(_,j)=>turn(0,18.4,j*TAU/20)).map(([u,v])=>[aquarium[0]+u,aquarium[1]+v]);
    if(f.north?.id==="marytower" && f.monument){
      f.monument={...f.monument,h:16.4};
      f.pts=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>{const [a,b]=turn(u*11.2,v*11.2,-.464);return [26215+a,10337+b];});
    }
    // Beside Ta' Pinu the map holds the balustraded forecourt, not a block of
    // flats, and the visitor centre at Ggantija has a single storey.
    if(code===key(15875.3,4217.7)||code===key(15873.5,4220.9))return false;
    if(code===key(15895.9,4217.6)){f.north={id:"terrace",rise:1.05,rail:1.1};f.parapet=1.1;}
    if(code===key(20710.7,5830.5))f.north={id:"centre",rise:4.4};
    if(f.north?.id==="gozo")f.parapet=17.8-gozoLid;
    if(f.north?.id==="pinu")f.pts=f.pts.filter((p,i)=>i!==6&&i!==7);
    // Small outlines on Paradise Bay repeat parts of the three buildings.
    if([[26393.1,13103.5],[26405.9,13117.3],[26403,13109.2],[26449,13127.1],[26448.5,13122.5],[26386.7,13106.6]].some(p=>key(...p)===code))return false;
    // A yard outline in front of the windmill's door.
    if(code===key(20536,5575.9))return false;
    if(code===key(27303.6,18248.4))f.north={id:"hotel",rise:15};
    const lido=f.type===0 && f.x0>26378 && f.x0<26455 && f.z0>13101 && f.z0<13133;
    // Turn a gable towards the water using the closest footprint axis.
    if(lido || !f.north && (f.type===0 || f.type===8) && f.x0>27162 && f.x0<27365 && f.z0>15379 && f.z0<15465) {
      // Secondary satellite outlines inside the two main waterfront houses.
      if(key(f.x0,f.z0)===key(27268.2,15442.6)||key(f.x0,f.z0)===key(27239.4,15444)) return false;
      let ry=0,len=0;
      f.pts.forEach(([x,z],i)=>{
        const [u,v]=f.pts[(i+1)%f.pts.length], l=Math.hypot(x-u,z-v);
        if(l>len) {len=l;ry=Math.atan2(z-v,u-x);}
      });
      if(Math.cos(ry)<0) ry+=Math.PI;
      if(Math.cos(ry)<.6) ry-=Math.sign(Math.sin(ry))*Math.PI/2;
      if(lido)ry+=Math.PI;
      const local=f.pts.map(([x,z])=>turn(x-f.x0,z-f.z0,-ry));
      const xs=local.map(p=>p[0]),zs=local.map(p=>p[1]);
      const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
      const [u,v]=turn(Math.min(...xs)+w/2,Math.min(...zs)+d/2,ry);
      if(w>2 && d>2 && w<30 && d<30)
        f.north={id:lido?"lido":"popeye",x:f.x0+u,z:f.z0+v,w,d,ry,
          h:lido?3.1:3.71+hash2(f.id,12)*4.67};
      if(lido)f.parapet=-.34;                         // a slab lies on top of the walls
    }
    return true;
  }
  function roof(f,base) {
    const a=f.north;
    if(a?.rise)return base+a.rise+(a.rail||0);
    if (a?.h) return groundH(a.x,a.z)+a.h;
  }
  function draw(f,m,near,base,top) {
    const a=f.north;
    if(!a || a.id==="centre") return false;
    if(a.id==="hotel"){hotel(f,m,near);return true;}
    if(a.id==="terrace"){terrace(f,m,near,a.rise);return true;}
    const loc=a.h?a:f.monument;
    if(!loc) return false;
    const old=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(loc.x,top-loc.h,loc.z,loc.ry);
    const low=base-top+(a.h||loc.h);
    if (a.id==="popeye") {
      cottage(m,near,a,f.id,low);
    }
    else if(a.id==="hall") {
      hall(m,near,low);
      // It also carries the distant version of the cliffs, because houses stay visible for longer than props.
      if(!near)for(const s of scarps)if(s.look.wide)for(const [X,Z,face] of s.far||[]){m.at(X,0,Z,0);face(m,false);}
    }
    else if(a.id==="canteen") canteen(m,near,low);
    else if(a.id==="lido") lido(m,near,a,low);
    else if(a.id==="gozo") cittadella(m,near,Math.min(-6,low-1));
    else if(a.id==="pinu") pinu(m,near,Math.min(-1,low-1));
    else if(a.id==="xewkija") rotunda(m,near,Math.min(-1,low-1));
    else if(a.id==="kola") mill(m,near);
    else if(a.id==="aquarium") canopy(m,near);
    else if(a.id==="redtower") redTower(m,near,loc.h);
    else if(a.id==="marytower") maryTower(m,near,loc.h);
    else dwejraTower(m,near,loc.h);
    m.at(...old);
    return true;
  }
  function disk(m,x,y,z,r,col) {
    m.room(21,60);
    const rgb=rgbOf(col),k=m.v(x,y,z,...rgb);
    for(let i=0;i<20;i++) {
      const a=i*TAU/20;
      m.v(x+r*Math.cos(a),y+r*Math.sin(a),z,...rgb);
      m.t(k,k+i+1,k+(i+1)%20+1);
    }
  }
  function cross(m,x,y,z,s) {
    m.box(.19*s,2.44*s,.19*s,dark,x,y,z);
    m.box(1.55*s,.18*s,.18*s,dark,x,y+1.56*s,z);
  }
  function arch(m,x,y,z,r,h,col) {
    disk(m,x,y+h,z,r,col);
    m.pane(r*2,h,col,x,y,z+.017);
  }
  // Concentric stepped stone bands. Each segment projects independently
  // so the joints and the deeper central keystone catch the sun.
  function surround(m,x,y,z,r,w,n,col){
    for(let j=0;j<n;j++){
      const a=j*Math.PI/n+.004,b=(j+1)*Math.PI/n-.004,k=m.n;
      const key=j*2+1===n;
      m.room(8,30);
      for(const d of [0,key?.41:.27])for(const t of [a,b])for(const l of [r,r+w*(key?1.44:1)]){
        const tone=(d?1:.65)*(j%3===1?.91:1);
        m.v(x+l*Math.cos(t),y+l*Math.sin(t),z+d,...rgbOf(col).map(c=>c*tone),24);
      }
      for(const [a,b,c,d] of [[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]){
        m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);
      }
    }
  }
  function figure(m,x,y,z,col) {
    m.cyl(.43,.26,1.46,9,col,x,y,z);
    m.blob(.31,.41,.26,col,x,y+1.41,z,{rough:0});
    m.blob(.21,.25,.19,col,x,y+1.94,z,{rough:0});
    for(const s of both){
      m.beam([x+s*.21,y+1.56,z],[x+s*.44,y+1.18,z+.18],.11,col);
      m.beam([x+s*.44,y+1.18,z+.18],[x+s*.27,y+1.27,z+.39],.076,col);
      m.beam([x+s*.06,y+1.78,z+.08],[x+s*.29,y+.14,z+.28],.076,col);
    }
    m.cyl(.52,.49,.13,10,col,x,y,z);
  }
  function cittadella(m,near,bottom){
    const stone="#ecd0a0",pale="#f7e5c2";
    // The tall central bay rises above an undomed nave. The outer shoulders
    // curl in to meet the paired pilasters on the second storey.
    m.box(21.4,14.55-bottom,33,stone,0,bottom,-16.5,{trim:1});
    m.box(16,13-bottom,10,stone,-2.65,bottom,-37,{trim:1});
    m.roof(28,3.2,14,"#b5a88f",0,14.48,-17,{ry:Math.PI/2,trim:1.5});
    m.box(6,21-bottom,6,stone,-7.3,bottom,-39,{trim:1});
    m.box(6.7,.54,6.7,pale,-7.3,21,-39);
    m.box(9.82,8.46,3.64,stone,0,14.44,-1.37,{trim:1});
    m.roof(3.87,2.65,10.73,"#c4b496",0,22.89,-1.28,{ry:Math.PI/2,trim:1.5});
    cross(m,0,25.5,-.71,.76);
    for(const [w,y] of [[22.63,13.94],[10.91,22.61]]){
      m.box(w,.43,1.84,pale,0,y,.67);
      if(near)maltaStone.cornice(m,w,y-.43,1.13);
    }
    // Two flights separated by the landing carrying the bronze figures.
    steps.forEach(({w,d,top},i)=>{
      m.box(w,top+6,d,i%3?"#e6cb9b":pale,0,-6,d*.5,{trim:3});
      if(near)m.box(w,.061,.17,pale,0,top-.061,d);
    });
    for(const s of both){
      const shoulder=t=>[s*(4.78+5.32*t),14.64+5.91*(1-Math.sqrt(1-(1-t)**2)),.26];
      for(let j=0;j<10;j++){
        const p=shoulder(j/10),q=shoulder((j+1)/10);
        m.beam(p,q,.24,pale);
        const k=m.n;
        m.room(4,12);
        for(const v of [p,q,[q[0],14.33,.26],[p[0],14.33,.26]])m.v(...v,...rgbOf(stone),8);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);m.t(k,k+2,k+1);m.t(k,k+3,k+2);
      }
      for(const u of [4.07,4.91,9.87]){
        const h=u>9?13.86:22.64;
        m.box(.72,h-2.33,1.08,pale,s*u,2.33,.61,{trim:3});
        for(const y of [3.51,13.12,h-.5])m.box(.97,.38,1.37,pale,s*u,y,.68);
      }
      m.box(1.12,.88,1.29,pale,9.91*s,14.38,.16);
      figure(m,9.91*s,15.26,.16,pale);
      for(const dy of [0,-.81])m.beam([0,25.58+dy,.93],[s*5.44,22.94+dy,.93],.19,pale);
      m.box(1.6,1.75,1.6,cream,7.7*s,1.61,7,{trim:3});
      m.box(1.85,.24,1.85,cream,7.7*s,3.3,7);
      figure(m,7.7*s,3.54,7,"#3a3f39");
      m.box(.62,5.79,1.02,pale,1.84*s,3.46,.65);
      m.beam([0,10.37,1.21],[2.43*s,9.39,1.21],.21,pale);
    }
    m.box(4.9,.57,1.58,pale,0,8.92,.6);
    m.box(2.86,5.4,.41,dark,0,3.52,.32);
    for(const s of both)for(let k=0;k<4;k++)
      m.box(1.21,1.13,.16,"#553328",s*.68,3.68+k*1.29,.52,{trim:2});
    for(const s of both){
      disk(m,s*.72,11.57,.43,.61,ochre);
      disk(m,s*.72,11.57,.48,.47,pale);
      m.box(.88,.51,.29,pale,s*.72,11.59,.39,{tx:.7});
      if(near){
        for(const t of both) m.cyl(.24,.2,4.79,10,pale,s*(1.96+t*.3),3.87,1.31);
        for(const u of [4.07,4.91,9.87]){
          m.box(1.09,.23,1.36,ochre,u*s,12.84,.71);
          m.box(.76,.47,1.26,pale,u*s,12.46,.71,{tx:1.29});
        }
      }
    }
    surround(m,0,18.51,.76,.78,.37,13,pale);
    arch(m,0,15.49,.63,1.14,3.01,pale);
    arch(m,0,15.64,.73,.77,2.94,dark);
    figure(m,0,15.78,.97,pale);
    for(const y of [15.33,20.06])m.box(3.72,.36,1.49,pale,0,y,.65);
  }
  // A battered wall block. Its corners carry the weather: faded, damp and
  // patched areas that a single flat colour can't show. Rows are
  // [height, half width, half depth] from the foot up.
  function battered(m,near,x,z,rows,col,{tag=24,mottle=.3,cell=1.45,seed=1,stain="#7d5b44",fade=null,cap=true}={}){
    const base=rgbOf(col),old=rgbOf(stain),worn=rgbOf(fade||col),step=near?cell:cell*3;
    const ys=[rows[0]];
    for(let j=1;j<rows.length;j++){
      const p=rows[j-1],q=rows[j],n=Math.max(1,Math.round((q[0]-p[0])/step));
      for(let i=1;i<=n;i++)ys.push([0,1,2].map(k=>lerp(p[k],q[k],i/n)));
    }
    const n=Math.max(2,Math.ceil(2*Math.max(...rows.map(r=>Math.max(r[1],r[2])))/step));
    for(let side=0;side<4;side++){
      const c=[1,0,-1,0][side],s=[0,1,0,-1][side],k=m.n;
      m.room(ys.length*(n+1),(ys.length-1)*n*6);
      ys.forEach(([y,w,d],j)=>{
        const a=side%2?d:w,b=side%2?w:d;
        for(let i=0;i<=n;i++){
          const u=(2*i/n-1)*a,px=x+c*u+s*b,pz=z-s*u+c*b;
          const g=noise((px+pz)*.29+seed,y*.23-pz*.17)+.55*noise(px*.93+seed,y*.61+pz*.93);
          const dark=mottle*clamp(g,0,1),pale=mottle*clamp(-g,0,1);
          m.v(px,y,pz,...base.map((v,e)=>lerp(lerp(v,old[e],dark),worn[e],pale)),tag*1);
          if(!i||!j)continue;
          const q=k+j*(n+1)+i;
          m.t(q-n-2,q-n-1,q);m.t(q-n-2,q,q-1);
        }
      });
    }
    if(cap){
      const [y,w,d]=ys[ys.length-1];
      m.floor(2*w,2*d,col,x,y,z,{trim:3});
    }
  }
  // A square cordon: the rounded string course of the Hospitaller towers.
  function cordon(m,near,x,y,z,w,d,r,col){
    m.box(w+r,r*.5,d+r,col,x,y-r*.5,z,{tx:(w+2*r)/(w+r),tz:(d+2*r)/(d+r),trim:3});
    m.box(w+2*r,r*.55,d+2*r,col,x,y,z,{tx:(w+r*.7)/(w+2*r),tz:(d+r*.7)/(d+2*r),trim:3});
  }
  // Straight flight away from a raised door. The walker's platforms in
  // build() use the same numbers as the treads. rise is the height of the
  // door; the flight runs on below that level to where the ground falls away.
  const flights={
    redtower:{x:27395,z:13911,ry:.166,n:18,w:2.3,z0:8.1,run:.4,rise:3,step:.2},
    marytower:{x:26215,z:10337,ry:-.464,n:24,w:2.5,z0:15.4,run:.31,rise:4.3,step:.205},
    dwejra:{x:13789,z:5607,ry:-.238,n:28,w:1.7,z0:6.9,run:.33,rise:4.5,step:.205}
  };
  function flight(m,near,{n,w,z0,run,rise,step},wall,col){
    for(let i=0;i<n;i++){
      const y=rise-i*step;
      m.box(w,y+3,run+.02,i%3?col:"#cfae7f",0,-3,z0+(i+.5)*run,{trim:3});
    }
    // Solid parapets run down beside the treads, coped with sloping slabs.
    const L=n*run,end=rise-n*step;
    for(const s of both){
      const x=s*(w*.5+.21),k=m.n,[r,g,b]=rgbOf(col);
      m.room(8,36);
      for(const [z,y] of [[z0,rise+wall],[z0+L+.3,end+wall]])for(const u of [-.21,.21])for(const h of [-3,y])
        m.v(x+u,h,z,r*(h<0?.8:1),g*(h<0?.8:1),b*(h<0?.8:1),8);
      for(const [a,b,c,d] of [[2,6,7,3],[4,0,1,5],[6,4,5,7]]){m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);}
      m.beam([x,rise+wall+.05,z0-.02],[x,end+wall+.05,z0+L+.34],.27,pale);
    }
  }
  function merlons(m,near,x,z,w,y,col){
    // Four broad merlons on each face, including in the distant silhouette.
    const n=4;
    for(let side=0;side<4;side++)for(let i=0;i<n;i++){
      const u=((i+.5)/n-.5)*(w-.1),ry=side*Math.PI/2,[dx,dz]=turn(u,w*.5-.13,ry);
      if(!near){m.box(.67,.62,.28,col,x+dx,y,z+dz,{ry});continue;}
      m.box(.67,.5,.28,col,x+dx,y,z+dz,{ry,trim:3});
      for(const s of both){
        const [a,b]=turn(u+s*.229,w*.5-.13,ry);
        m.box(.21,.16,.28,col,x+a,y+.49,z+b,{ry,tx:.68});
      }
    }
  }
  function slit(m,x,y,z,ry,w,h,col,near){
    m.box(w+.16,h+.16,.1,col,x,y-.08,z,{ry});
    m.box(w,h,.13,"#33241f",x,y,z,{ry});
    if(near)for(let i=1;i<3;i++){
      const [a,b]=turn((i/3-.5)*w,.08,ry);
      m.box(.03,h,.03,"#5c4a40",x+a,y,z+b,{ry});
    }
  }
  function flag(m,x,y,z){
    m.cyl(.055,.035,5.4,7,"#eceae2",x,y,z);
    m.malteseFlag(x,y+3.9,z,1.8,1.2);
  }
  // St Agatha's Tower: limewashed in a deep pink-red that has faded unevenly.
  // Four turrets hold the corners and rise one room above the roof.
  const redAt=[27395,13911,.166];
  const redWalls=[[[-15,-11],[-15.5,0],[-14,11],[-9,14.5],[-3.4,15]],[[3.8,15],[9,14.4],[14.5,12],[15.6,2],[15,-11]]];
  function redTower(m,near,h){
    const wall="#9c443c",edge="#8e3830",o={stain:"#6a2a2b",fade:"#cf8a80",mottle:1,seed:3};
    battered(m,near,0,0,[[-3,8.5,8.5],[0,8.2,8.2],[h-.1,7.35,7.35]],wall,o);
    // The parapet is a thin wall: the gun platform inside is pale paving.
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2,[x,z]=turn(0,7.1,ry);
      m.box(14.4,.95,.5,wall,x,h-.1,z,{ry,trim:3});
    }
    m.floor(13.7,13.7,"#d5bb92",0,h+.02,0,{trim:3});
    cordon(m,near,0,h-.25,0,14.7,14.7,.3,edge);
    for(const s of both)for(const t of both){
      const x=s*7.15,z=t*7.15;
      battered(m,near,x,z,[[-3,2.95,2.95],[0,2.72,2.72],[h,2.2,2.2]],wall,{...o,seed:s*3+t*7,cell:1.1});
      cordon(m,near,x,h-.02,z,4.35,4.35,.3,edge);
      battered(m,near,x,z,[[h+.12,2.12,2.12],[h+3.25,2.02,2.02]],wall,{...o,seed:s*5+t,cell:1});
      cordon(m,near,x,h+3.2,z,4.04,4.04,.1,edge);
      merlons(m,near,x,z,4.2,h+3.28,wall);
      for(let side=0;side<4;side++){
        const ry=side*Math.PI/2,[u,v]=turn(0,2.09,ry);
        slit(m,x+u,h+1.35,z+v,ry,.46,.52,edge,near);
      }
    }
    // Stone spouts and the pairs of corbels below the parapet.
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2;
      for(const u of [-3.4,-1.15,1.15,3.4]){
        const [x,z]=turn(u,7.75,ry);
        m.box(.42,.42,.85,edge,x,h-.95,z,{ry,trim:3});
      }
      if(side)for(const u of [-2.4,2.4]){
        const [x,z]=turn(u,7.86,ry);
        slit(m,x,4.6,z,ry,.5,.85,edge,near);
      }
    }
    const f=flights.redtower,y=f.rise;
    arch(m,0,y,8.12,.93,1.75,"#d9b98a");
    arch(m,0,y,8.17,.74,1.72,"#2d211d");
    m.box(1.36,1.86,.12,"#5b3a2a",0,y,8.17,{trim:2});
    m.box(.95,.72,.09,"#efe3cc",0,6.3,7.84);
    if(near){
      surround(m,0,y+1.75,7.98,.78,.2,11,"#d9b98a");
      for(const s of both)m.beam([s*(f.w*.5-.07),y+.86,8.2],[s*(f.w*.5-.07),y-f.n*f.step+.7,8.1+f.n*f.run],.04,"#4b3425");
    }
    flight(m,near,f,.95,"#dcb988");
    // Field walls of loose stone hold the scrub back around its rocky base.
    const Y=m.y,ox=m.x+m.ox,oz=m.z+m.oz,ry=m.ry,foot=(x,z)=>{const [u,v]=turn(x,z,ry);return groundH(ox+u,oz+v)-Y;};
    for(const [i,path] of redWalls.entries())cyclopean(m,near,path,foot,(x,z)=>1.25+.35*noise(x*.3,z*.3),near?.36:.6,i*19+3);
    m.cyl(.06,.04,6.2,7,"#eceae2",f.w*.5+1.2,-.6,14.6);
    flag(m,1.2,h,0);
  }
  // St Mary's Tower: a sheer pale cube with shallow corner towers, set on a
  // broad sloping plinth. A stone flight ends at a short timber bridge.
  function maryTower(m,near,h){
    const wall="#dcbf93",o={tag:8,stain:"#a98b66",fade:"#f0dcb8",mottle:.5},p=4.1;
    battered(m,near,0,0,[[-6,15.4,15.4],[-1,14.4,14.4],[p,13.1,13.1]],wall,{...o,cell:2.2});
    cordon(m,near,0,p-.1,0,26.2,26.2,.22,pale);
    battered(m,near,0,0,[[p,10.3,10.3],[h,10.1,10.1]],wall,{...o,cell:2.2,seed:6});
    for(const y of [p+2.1,h-1.15])cordon(m,near,0,y,0,20.5,20.5,.14,pale);
    for(const s of both)for(const t of both){
      const x=s*8.35,z=t*8.35;
      battered(m,near,x,z,[[p,3.02,3.02],[h+.55,2.9,2.9]],wall,{...o,cell:1.8,seed:s*4+t*9});
      for(const y of [p+2.1,h-1.15,h+.47])cordon(m,near,x,y,z,5.9,5.9,.14,pale);
      for(let side=0;side<4;side++)for(const e of both){
        const ry=side*Math.PI/2,[u,v]=turn(e*1.8,2.66,ry);
        m.box(1.5,.6,.46,wall,x+u,h+.6,z+v,{ry,trim:1});
      }
      // Loops stacked in the corner towers, one above another.
      if(near)for(let side=0;side<4;side++)for(let j=0;j<3;j++){
        const ry=side*Math.PI/2,[u,v]=turn(0,2.97,ry);
        m.box(.16,.62,.06,"#4a3b2c",x+u,p+2.9+j*1.75,z+v,{ry});
      }
    }
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2,[u,v]=turn(0,9.9,ry),[a,b]=turn(0,13.6,ry);
      m.box(14,.5,.5,wall,u,h,v,{ry,trim:1});
      for(let i=-3;i<=3;i++){const [x,z]=turn(i*1.55,9.9,ry);m.box(1,.42,.48,wall,x,h+.5,z,{ry,trim:1});}
      if(side)slit(m,...[turn(0,10.33,ry)].flatMap(q=>[q[0],p+4.3,q[1]]),ry,.72,1.2,pale,near);
      if(side)slit(m,a,1.4,b,ry,.6,.8,pale,near);
    }
    m.floor(20,20,"#d9c096",0,h+.02,0,{trim:3});
    arch(m,0,p,10.36,1.05,1.95,pale);
    arch(m,0,p,10.4,.8,1.9,"#2d231c");
    m.box(1.5,1.95,.1,"#5d4532",0,p,10.4,{trim:2});
    if(near)surround(m,0,p+1.95,10.26,.84,.27,11,pale);
    slit(m,0,p+6.4,10.33,0,.72,1.1,pale,near);
    flight(m,near,flights.marytower,.35,"#d9bd90");
    // The bridge from the head of the stair to the terrace, with iron rails.
    m.box(2.2,.2,3,"#7b6148",0,p,14,{trim:2});
    for(const s of both){
      for(let i=0;i<4;i++)m.box(.05,1.05,.05,"#4d463f",s*1.03,p+.2,12.7+i*.88);
      for(const y of [.68,1.2])m.box(.05,.05,2.8,"#4d463f",s*1.03,p+y,14);
    }
    flag(m,0,h,0);
  }
  // Dwejra Tower: low and wide. The lower half leans in to a cordon, the
  // upper half is upright, and a small roof room stands over one corner.
  function dwejraTower(m,near,h){
    const wall="#d6b27c",o={tag:8,stain:"#96764f",fade:"#ecd2a2",mottle:.66,cell:1.2},c=4.35;
    battered(m,near,0,0,[[-4,7.2,7.2],[0,6.5,6.5],[c,5.75,5.75]],wall,o);
    cordon(m,near,0,c,0,11.5,11.5,.17,"#dfbd89");
    battered(m,near,0,0,[[c+.1,5.68,5.68],[h,5.6,5.6]],wall,{...o,seed:8});
    cordon(m,near,0,h-.85,0,11.2,11.2,.13,"#dfbd89");
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2,[x,z]=turn(0,5.4,ry);
      m.box(11.2,.85,.4,wall,x,h-.05,z,{ry,trim:1});
      m.box(11.3,.09,.52,pale,x,h+.8,z,{ry});
      const [a,b]=turn(side===2?-1.6:1.9,5.64,ry);
      slit(m,a,c+1.45,b,ry,.66,1.05,"#c9a873",near);
    }
    m.floor(10.8,10.8,"#cfb286",0,h+.02,0,{trim:3});
    battered(m,near,-2.95,-2.6,[[h,2.55,2.9],[h+3.05,2.5,2.85]],wall,{...o,seed:4});
    m.box(5.25,.14,5.95,pale,-2.95,h+3.05,-2.6);
    m.box(.85,1.75,.1,"#4b3a2d",-1.9,h+.05,.36,{trim:2});
    const f=flights.dwejra,y=f.rise;
    // The door sits deep behind a plain square-cut surround.
    m.box(1.75,2.65,.16,pale,-.2,y-.1,5.68,{trim:3});
    m.box(1.12,2.1,.2,"#2c2018",-.2,y+.02,5.7);
    m.box(.98,2.02,.06,"#69472f",-.2,y+.02,5.8,{trim:2});
    // A little landing joins the wall to the head of the stair.
    m.box(2.5,y+3,1.3,wall,0,-3,6.3,{trim:1});
    m.box(2.6,.12,1.4,pale,0,y-.1,6.3);
    flight(m,near,f,.18,"#d2b07d");
    for(const s of both){
      const x=s*(f.w*.5+.12);
      for(let i=0;i<=(near?8:4);i++){
        const t=i/(near?8:4),z=5.8+t*(f.n*f.run+1),h=Math.min(y,y-(z-f.z0)*f.step/f.run);
        m.box(.045,1,.045,"#463d34",x,h+.1,z);
      }
      for(const u of [.6,1.06]){
        m.beam([x,y+u,5.8],[x,y+u,f.z0],.028,"#463d34");
        m.beam([x,y+u,f.z0],[x,y-f.n*f.step+u,f.z0+f.n*f.run],.028,"#463d34");
      }
    }
    flag(m,4,h,-4);
  }
  // Turned stone. rows: [height, radius, colour]; oval stretches it along z.
  function lathe(m,x,z,rows,n,{tag=24,oval=1,mottle=.1}={}){
    const k=m.n;
    m.room(n*rows.length,6*n*(rows.length-1));
    rows.forEach(([y,r,col],j)=>{
      const [a,b,c]=rgbOf(col);
      for(let i=0;i<n;i++){
        const t=i*TAU/n,q=1-mottle*hash2(i*7+j,j*13+n);
        m.v(x+r*Math.sin(t),y,z+r*oval*Math.cos(t),a*q,b*q,c*q,tag);
        if(!j)continue;
        const p=k+(j-1)*n+i,o=k+(j-1)*n+(i+1)%n;
        m.t(p,o,p+n);m.t(o,o+n,p+n);
      }
    });
  }
  // Ribbed dome with a lantern of small columns, a cone and a cross.
  function dome(m,near,x,y,z,r,rise,col,ribs,lantern){
    const n=near?ribs*3:ribs*2,rows=[],k=near?9:5;
    for(let j=0;j<=k;j++){const a=j/k*1.36;rows.push([y+rise*Math.sin(a)/Math.sin(1.36),r*Math.cos(a),col]);}
    lathe(m,x,z,rows,n);
    if(near)for(let i=0;i<ribs;i++){
      const t=i*TAU/ribs;let a=null;
      for(const [h,q] of rows){const b=[x+(q+.06)*Math.sin(t),h+.03,z+(q+.06)*Math.cos(t)];if(a)m.beam(a,b,r*.017+.05,pale);a=b;}
    }
    const top=y+rise,q=r*Math.cos(1.36),h=lantern;
    lathe(m,x,z,[[top-.2,q*1.5,pale],[top+h*.08,q*1.5,pale],[top+h*.1,q*.72,"#b3946a"],[top+h*.55,q*.72,"#b3946a"],[top+h*.56,q*1.4,pale],[top+h*.62,q*1.4,pale],[top+h*.66,q*1.05,col],[top+h*.8,q*.72,col],[top+h*.92,q*.2,col],[top+h,q*.12,pale]],near?16:8);
    for(let i=0;i<8;i++){
      const t=(i+.5)*TAU/8,u=x+q*1.12*Math.sin(t),v=z+q*1.12*Math.cos(t);
      m.cyl(q*.17,q*.15,h*.46,near?8:4,pale,u,top+h*.1,v,{cap:false});
      m.box(q*.42,h*.36,.06,dark,x+q*.75*Math.sin(t+.39),top+h*.13,z+q*.75*Math.cos(t+.39),{ry:t+.39});
    }
    cross(m,x,top+h,z,r*.09+.25);
  }
  // A stone balustrade between two points at one level.
  function balustrade(m,near,x0,z0,x1,z1,y,col=pale){
    const L=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(z0-z1,x1-x0),x=(x0+x1)/2,z=(z0+z1)/2;
    m.box(L,.2,.42,col,x,y,z,{ry});
    m.box(L,.17,.46,col,x,y+.93,z,{ry});
    if(!near){m.box(L,.5,.12,stone,x,y+.2,z,{ry});return;}
    const n=Math.max(2,Math.round(L/.62));
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,u=lerp(x0,x1,t),v=lerp(z0,z1,t);
      m.box(i%6?.17:.42,.75,i%6?.17:.44,col,u,y+.19,v,{ry});
    }
  }
  // A group of round-headed lights on any wall. ry is the way it faces.
  function lights(m,near,x,y,z,ry,n,w,h,gap,col=pale){
    for(let i=0;i<n;i++){
      const [a,b]=turn((i-(n-1)/2)*gap,0,ry),r=w/2;
      const X=x+a,Z=z+b,seg=near?10:5,k=m.n,c=rgbOf(dark),[o,p]=turn(0,.09,ry);
      m.room(seg+4,seg*3+9);
      const [ux,uz]=turn(1,0,ry);
      m.v(X+o,y+h,Z+p,...c);
      m.v(X+o-ux*r,y,Z+p-uz*r,...c);m.v(X+o+ux*r,y,Z+p+uz*r,...c);
      for(let j=0;j<=seg;j++){const t=j*Math.PI/seg;m.v(X+o+ux*r*Math.cos(t),y+h+r*Math.sin(t),Z+p+uz*r*Math.cos(t),...c);if(j)m.t(k,k+2+j,k+3+j);}
      m.t(k,k+1,k+2);m.t(k,k+2,k+3);m.t(k,k+3+seg,k+1);
      if(near){
        // Moulded head and slim shafts either side of each light.
        let a=null;
        for(let j=0;j<=6;j++){const t=j*Math.PI/6,q=r+.1,b=[X+o+ux*q*Math.cos(t),y+h+q*Math.sin(t),Z+p+uz*q*Math.cos(t)];if(a)m.beam(a,b,.085,col);a=b;}
        for(const s of both)m.box(.17,h,.2,col,X+o+ux*s*(r+.1),y,Z+p+uz*s*(r+.1),{ry});
        m.box(w+.5,.16,.34,col,X+o,y-.16,Z+p,{ry});
      }
    }
  }
  function wheel(m,near,x,y,z,ry,r){
    // A wheel window: eight round petals about a hub, in stone tracery.
    const at=(u,v,d)=>{const [a,b]=turn(u,d,ry);return [x+a,y+v,z+b];};
    const ring=(u,v,q,d,col,n)=>{const k=m.n,c=rgbOf(col);m.room(n+1,n*3);m.v(...at(u,v,d),...c,24);for(let i=0;i<n;i++){const t=i*TAU/n;m.v(...at(u+q*Math.cos(t),v+q*Math.sin(t),d),...c,24);m.t(k,k+1+i,k+1+(i+1)%n);}};
    ring(0,0,r,.1,pale,near?28:12);
    ring(0,0,r*.84,.13,"#c59a66",near?24:10);
    for(let i=0;i<8;i++){const t=i*TAU/8+.39;ring(r*.53*Math.cos(t),r*.53*Math.sin(t),r*.19,.17,"#2f3a40",near?12:6);}
    ring(0,0,r*.2,.17,"#2f3a40",near?12:6);
    if(near)for(let i=0;i<24;i++){const t=i*TAU/24,b=t+TAU/24;m.beam(at(r*Math.cos(t),r*Math.sin(t),.14),at(r*Math.cos(b),r*Math.sin(b),.14),.11,pale);}
  }
  // The raised forecourt keeps its mapped outline, edged with a balustrade.
  function terrace(f,m,near,h){
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry],n=f.pts.length;
    m.at(prev[0],prev[1],prev[2],0);
    const local=f.pts.map(([x,z])=>[x-prev[0],z-prev[2]]);
    for(let i=0;i<n;i++){
      const [a,b]=local[i],[c,d]=local[(i+1)%n],L=Math.hypot(c-a,d-b);
      m.box(L+.2,h+2,.5,"#dcb583",(a+c)/2,-2,(b+d)/2,{ry:Math.atan2(b-d,c-a),trim:1});
      balustrade(m,near,a,b,c,d,h);
    }
    const [r,g,b]=rgbOf("#d9c7a6"),area=THREE.ShapeUtils.triangulateShape(local.map(p=>new THREE.Vector2(...p)),[]),k=m.n;
    m.room(n,area.length*3);
    for(const [x,z] of local)m.v(x,h,z,r,g,b,24);
    for(const [a,b,c] of area){
      const u=local[a],v=local[b],w=local[c];
      const up=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])<0;
      m.t(k+a,k+(up?b:c),k+(up?c:b));
    }
    m.at(...prev);
  }
  const honey="#dfb07a";
  // Ta' Pinu. A tall gabled front with a wheel window and an open porch, low
  // aisles propped by sloping buttresses, a stone dome over the crossing and
  // a campanile standing on its own at the back.
  function pinu(m,near,bottom){
    const b=(w,h,d,x,z,col=honey)=>m.box(w,h-bottom,d,col,x,bottom,z,{trim:1});
    const band=(w,d,x,y,z,h=.34,col=pale)=>m.box(w,h,d,col,x,y,z);
    b(26.6,12.4,22.4,0,-14.2);                        // aisles
    b(13.6,21,22,0,-14.6);                            // nave
    b(38.2,21,32,-.7,-42);                            // transept and choir
    for(const [w,d,x,z,y] of [[27.2,23,0,-14.2,12.1],[14.2,22.4,0,-14.6,20.6],[38.8,32.6,-.7,-42,20.6],[38.7,32.5,-.7,-42,11.6]]){
      band(w,d,x,y,z);
      if(near)band(w-.3,d-.3,x,y-.36,z,.24,"#c29661");
    }
    // Front gable.
    b(13.9,24.4,4.6,0,-5.4);
    m.roof(4.9,3.5,14.6,honey,0,24.4,-5.4,{ry:Math.PI/2,trim:1,under:honey});
    for(const s of both){
      m.beam([0,28.05,-2.95],[s*7.45,24.45,-2.95],.24,pale);
      if(near)for(let i=0;i<8;i++){const t=(i+.6)/8.4;m.box(.32,.4,.4,pale,s*7*t,27.2-3.45*t,-2.98);}
      b(1.1,24.3,.7,s*6.4,-2.95);
    }
    cross(m,0,28.1,-5,.95);
    m.box(13.4,.3,.5,pale,0,12.35,-2.95);m.box(13.4,.26,.45,pale,0,18.55,-2.95);
    for(let i=-2;i<=2;i++)lights(m,near,i*1.75,19.3,-3.03,0,1,1.05,3.7-Math.abs(i)*.85,1);
    m.box(5.6,5.7,.12,"#d3a26b",0,12.72,-3.02);
    wheel(m,near,0,15.55,-2.95,0,2.35);
    // Aisle fronts with a small door and a pair of lights over it.
    for(const s of both){
      const x=s*10.2;
      m.beam([s*6.9,16.3,-2.95],[s*13.4,12.55,-2.95],.22,pale);
      const k=m.n,c=rgbOf(honey);
      m.room(6,12);
      for(const z of [-3.02,-25.2])for(const [u,y] of [[6.8,16.2],[13.3,12.4],[6.8,12.4]])m.v(s*u,y,z,...c,24);
      if(s>0){m.t(k,k+2,k+1);m.t(k,k+1,k+4);m.t(k,k+4,k+3);}else{m.t(k,k+1,k+2);m.t(k,k+4,k+1);m.t(k,k+3,k+4);}
      arch(m,x,1.4,-2.92,.95,2.5,pale);arch(m,x,1.4,-2.89,.72,2.45,"#5d3b28");
      lights(m,near,x,6.6,-3.0,0,2,.75,1.9,1.15);
      b(.8,12.2,.7,s*13,-2.95);b(.8,12.2,.7,s*7.4,-2.95);
      m.box(6.3,.24,.5,pale,x,5.7,-2.95);
    }
    // Flanks: buttresses, small wheel windows, props up to the nave wall.
    for(const s of both)for(let i=0;i<4;i++){
      const z=-6.2-i*5.9;
      m.box(1.7,11.4-bottom,1.25,honey,s*13.7,bottom,z,{tx:.62,trim:1});
      m.box(1.3,.24,1.45,pale,s*13.6,11.3,z);
      if(i<3)wheel(m,near,s*13.32,7.6,z-2.95,s*Math.PI/2,1.12);
      const k=m.n,c=rgbOf(honey);
      m.room(6,18);
      for(const d of [-.45,.45])for(const [u,y] of [[6.7,20.2],[12.6,14.9],[6.7,12.4]])m.v(s*u,y,z+d,...c,24);
      for(const [a,b,c] of [[0,2,1],[3,4,5],[0,1,4],[0,4,3]]){m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+b);}
      m.beam([s*6.7,20.35,z],[s*13,14.75,z],.32,pale);
      if(i<3)lights(m,near,s*6.8,15.6,z-2.95,s*Math.PI/2,3,.8,2.1,1.2);
    }
    for(const s of both){
      balustrade(m,near,s*13.3,-3.6,s*13.3,-25.2,12.4);
      balustrade(m,near,s*7,-8.2,s*7,-25.6,21);
      const x=s<0?-20.1:18.7,ry=s*Math.PI/2;
      balustrade(m,near,x,-26,x,-58,21);
      balustrade(m,near,s*7,-26,x,-26,21);
      for(const z of [-26.5,-34.5,-49.5,-57.5]){
        m.box(1.5,21-bottom,1.5,honey,x,bottom,z,{trim:1});
        m.box(1.15,1.5,1.15,pale,x,21,z);m.box(1.35,.24,1.35,pale,x,22.5,z);
      }
      for(const z of [-30.5,-53.5])lights(m,near,x,14.3,z,ry,2,1,2.4,1.4);
      // The arms of the crossing carry two tiers of grouped lights.
      lights(m,near,x,13.7,-42,ry,3,1.35,3,1.9);
      lights(m,near,x,3.4,-42,ry,3,1.3,2.6,1.9);
      lights(m,near,s*(s<0?17.2:16),14.2,-26,0,1,1.05,2.6,1);
    }
    balustrade(m,near,-20.1,-58,18.7,-58,21);
    // Octagonal drum and stepped dome, all in the same stone.
    const z=-39,y=21;
    lathe(m,0,z,[[y,8.6,honey],[y+1.2,8.6,honey],[y+1.25,8,honey],[y+5.6,8,honey],[y+5.65,8.7,pale],[y+6.2,8.7,pale],[y+6.25,7.6,"#c99f6b"]],16);
    for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;lights(m,near,8*Math.sin(a),y+1.8,z+8*Math.cos(a),a,3,.8,2.1,1.35);}
    const rows=[],n=near?7:4;
    for(let j=0;j<n;j++){const a=j*1.2/n,b=(j+1)*1.2/n;rows.push([y+6.2+6.4*Math.sin(a),7.7*Math.cos(a),j%2?"#d2a771":honey]);rows.push([y+6.2+6.4*Math.sin(b)-.12,7.7*Math.cos(b)+.22,honey]);}
    lathe(m,0,z,rows,near?32:16);
    lathe(m,0,z,[[33,2.9,pale],[33.4,2.9,pale],[33.45,1.35,"#b98d5c"],[35.9,1.35,"#b98d5c"],[35.95,1.95,pale],[36.3,1.95,pale],[36.35,1.5,honey],[37.4,.9,honey],[38,.15,honey]],near?16:8);
    for(let i=0;i<8;i++){const a=i*TAU/8;m.cyl(.2,.18,2.5,6,pale,1.6*Math.sin(a),33.4,z+1.6*Math.cos(a),{cap:false});}
    cross(m,0,38,z,.8);
    // The porch: three open arches under a tiled gable.
    for(const [x,w] of [[-5.9,1.7],[-2.55,.8],[2.55,.8],[5.9,1.7]])b(w,6,1.1,x,-.55);
    for(const s of both)b(1,6,2.4,s*6.25,-1.8);
    m.box(13.5,1.9,1.1,honey,0,6.9,-.55,{trim:1});
    m.box(13.6,.32,3.3,pale,0,8.6,-1.5);
    m.roof(3.5,2.5,14.2,"#c79c69",0,8.9,-1.45,{ry:Math.PI/2,trim:1,under:honey});
    for(const s of both){
      m.beam([0,11.5,.33],[s*7.2,8.95,.33],.2,pale);
      surround(m,s*4,5.1,-.42,1.05,.36,9,pale);
    }
    surround(m,0,5.2,-.42,2.15,.5,near?15:9,pale);
    for(const s of both)for(const u of [2.2,2.95,4.95]){
      m.cyl(.25,.21,3.9,near?10:6,"#c98f63",s*u,1.2,-.05);
      m.box(.62,.36,.62,pale,s*u,5,-.05);m.box(.6,.3,.6,pale,s*u,.95,-.05);
    }
    m.pane(12,7.8,"#55402d",0,.9,-2.9);
    arch(m,0,1,-2.86,1.7,3.5,"#c49461");arch(m,0,1,-2.82,1.35,3.4,"#5a3524");
    if(near){
      disk(m,0,9.9,.36,.55,"#9a7b52");
      for(let i=-1;i<=1;i++)m.box(.05,3.4,.05,"#3b2318",i*.66,1,-2.78);
      maltaStone.cornice(m,13.2,8.25,.05);
    }
    for(const {w,d,z,top} of pinuSteps)m.box(w,.2,d,pale,0,top-.2,z);
    // Campanile. Tall sunk panels run the height of each face.
    const tx=-27.6,tz=-49.5,t=6.2;
    b(8.2,3,8.2,tx,tz);b(7.4,11.6,7.4,tx,tz);b(t,43.5,t,tx,tz);
    for(const [y,w,h] of [[3,8.6,.35],[11.6,7.9,.5],[35.4,7,.42],[36.1,7.2,.25],[43.2,7.6,.6],[49.4,7.4,.5]])m.box(w,h,w,pale,tx,y,tz);
    b(5.5,49.6,5.5,tx,tz);
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2,p=(u,d)=>{const [a,b]=turn(u,d,ry);return [tx+a,tz+b];};
      for(let i=0;i<4;i++){const [x,z]=p((i-1.5)*1.72,3.14);m.box(.62,23.2,.34,honey,x,12.1,z,{ry,trim:1});}
      for(let i=-1;i<=1;i++){const [x,z]=p(i*1.72,3.12);m.box(.42,2.4,.08,dark,x,31,z,{ry});if(near)for(const y of [15,21,26])m.box(.34,1.2,.07,dark,x,y,z,{ry});}
      // Clock between the two upper string courses.
      const [cx,cz]=p(0,3.16),seg=near?20:10;
      for(const [r,d,col] of [[1.55,0,pale],[1.28,.06,"#3a3530"]]){
        const [ox,oz]=turn(0,d,ry),[ux,uz]=turn(1,0,ry),k=m.n,c=rgbOf(col);m.room(seg+1,seg*3);m.v(cx+ox,39.4,cz+oz,...c);
        for(let i=0;i<seg;i++){const a=i*TAU/seg;m.v(cx+ox+ux*r*Math.cos(a),39.4+r*Math.sin(a),cz+oz+uz*r*Math.cos(a),...c);m.t(k,k+1+i,k+1+(i+1)%seg);}
      }
      if(near)for(const [a,l] of [[.7,.95],[2.5,.65]]){const [ox,oz]=turn(0,.12,ry),[ux,uz]=turn(1,0,ry);m.beam([cx+ox,39.4,cz+oz],[cx+ox+ux*l*Math.cos(a),39.4+l*Math.sin(a),cz+oz+uz*l*Math.cos(a)],.05,cream);}
      const [bx,bz]=p(0,2.76);
      lights(m,near,bx,44.3,bz,ry,3,1.05,3.1,1.55);
      const [px,pz]=p(3.3,3.3);
      m.box(.85,1.7,.85,pale,px,49.9,pz);m.box(.8,1.4,.8,honey,px,51.6,pz,{tx:.1,tz:.1});
      const e=p(-3.2,3.4),f=p(3.2,3.4);
      balustrade(m,near,e[0],e[1],f[0],f[1],49.9);
    }
    m.cyl(3.05,2.8,2.2,8,honey,tx,49.8,tz);
    m.cyl(2.95,.16,8.8,8,honey,tx,52,tz);
    if(near)for(let i=0;i<8;i++){const a=i*TAU/8;m.beam([tx+2.95*Math.cos(a),52,tz+2.95*Math.sin(a)],[tx,60.8,tz],.1,pale);}
    cross(m,tx,60.7,tz,.75);
    // Low sacristy between the choir and the tower.
    m.box(5,4.6-bottom,9,honey,-22.4,bottom,-50,{trim:1});m.box(5.3,.28,9.3,pale,-22.4,4.6,-50);
  }
  // The Rotunda of St John the Baptist at Xewkija. Giant columns carry the
  // front, one cupola rides behind its pediment and the great dome rises from
  // a ring of chapels behind.
  function rotunda(m,near,bottom){
    const s0="#e4b678",col=(x,y0,y1,r,z)=>{
      const n=near?16:9;
      m.cyl(r*1.02,r*.86,y1-y0,n,pale,x,y0,z,{cap:false});
      m.box(r*2.9,.5,r*2.9,pale,x,y0-.45,z);m.cyl(r*1.32,r*1.12,.45,n,pale,x,y0,z);
      // Leafy capital: two flaring rows and a square abacus.
      m.cyl(r*.88,r*1.22,.9,n,"#d9ab70",x,y1-.1,z);m.cyl(r*.95,r*1.42,.8,n,pale,x,y1+.7,z);
      if(near)for(let i=0;i<9;i++){const a=i*TAU/9;for(const [q,h] of [[1.24,.75],[1.44,1.45]])m.box(.34,.26,.24,pale,x+r*q*Math.sin(a+h),y1+h-.2,z+r*q*Math.cos(a+h),{ry:a+h});}
      m.box(r*3,.36,r*3,pale,x,y1+1.5,z);
    };
    // Vestibule and front wall.
    m.box(22.2,22.4-bottom,10,s0,0,bottom,-5,{trim:1});
    m.box(23.2,4.6-bottom,1.9,"#d9a869",0,bottom,.35,{trim:1});
    m.box(9.2,4.7-bottom,2.2,s0,0,bottom,.05,{trim:1});
    for(const x of [-9.9,-5.55,5.55,9.9]){
      m.box(2.9,4.6-bottom,2.9,s0,x,bottom,.6,{trim:1});
      m.box(3.15,.32,3.15,pale,x,4.55,.6);m.box(3.1,.4,3.1,pale,x,.8,.6);
      col(x,5.4,16.6,.94,.75);
    }
    // Entablature: architrave, frieze and a deep bracketed cornice. The
    // middle breaks forward with the inner pair of columns.
    for(const [w,x] of [[22.9,0]]){
      m.box(w,.9,2.6,pale,x,18.45,.55);m.box(w-.3,1.5,2.3,s0,x,19.35,.45,{trim:3});
      m.box(w+.7,.4,3.2,pale,x,20.85,.75);m.box(w+1.5,.55,4,pale,x,21.6,.95);
    }
    m.box(13.6,3.1,.6,s0,0,18.5,1.85,{trim:3});m.box(14.2,.55,.9,pale,0,21.62,2.75);
    const teeth=near?36:0;
    for(let i=0;i<teeth;i++)m.box(.3,.42,.85,"#cfa067",(i+.5-teeth/2)*.66,21.2,2.3);
    // Pediment over the full front.
    m.roof(3,3.9,24.2,s0,0,22.15,.6,{ry:Math.PI/2,trim:1,under:s0});
    for(const s of both){
      m.beam([0,26.35,2.3],[s*12.3,22.35,2.3],.36,pale);m.beam([0,25.6,2.15],[s*10.6,22.2,2.15],.16,"#cfa067");
      if(near)for(let i=0;i<13;i++){const t=(i+.5)/13;m.box(.3,.34,.6,pale,s*11.6*t,25.55-3.75*t,2.3);}
    }
    // Arched centre bay with its half-moon window over the great door.
    surround(m,0,13.4,.2,3.7,.85,near?21:11,pale);
    surround(m,0,13.4,.12,3.05,.5,near?17:9,"#cfa067");
    {
      const k=m.n,seg=near?20:10;
      m.room(seg+2,seg*3);m.v(0,13.4,.17,...rgbOf("#33404c"));
      for(let i=0;i<=seg;i++){const t=i*Math.PI/seg;m.v(3.05*Math.cos(t),13.4+3.05*Math.sin(t),.17,...rgbOf("#3d4f63"));if(i)m.t(k,k+i,k+i+1);}
      for(let i=1;i<6;i++){const t=i*Math.PI/6;m.beam([0,13.4,.24],[3*Math.cos(t),13.4+3*Math.sin(t),.24],.05,"#c9b48e");}
    }
    m.box(9.3,1.15,1.4,pale,0,12.1,.5);m.box(8.6,.7,1.15,"#cfa067",0,11.45,.45);
    for(const s of both){m.box(1.3,10.2,1,pale,s*3.25,1.3,.55,{trim:3});m.box(.55,10,.6,"#cfa067",s*2.55,1.4,.5);m.box(1.55,.7,1.3,pale,s*3.25,10.75,.6);}
    m.box(4.7,9.7,.25,"#7c3f2c",0,1.45,.62,{trim:2});
    m.box(5,.35,.7,"#cfa067",0,11.1,.62);
    if(near)for(const s of both)for(let i=0;i<6;i++){m.box(1.75,1.22,.09,"#6a3323",s*1.12,1.75+i*1.55,.75);m.box(1.4,.88,.09,"#8a4a34",s*1.12,1.92+i*1.55,.79);}
    m.box(.07,9.6,.1,"#472217",0,1.45,.77);
    // Two tiers of statues between the paired columns.
    for(const s of both){
      const x=s*7.72;
      for(const y of [5.7,12.1]){
        arch(m,x,y,.13,1.2,3.4,"#a87d4e");
        surround(m,x,y+3.4,-.02,1.2,.32,near?11:7,pale);
        for(const e of both)m.box(.3,3.4,.42,pale,x+e*1.36,y,.12);
        m.box(3.1,.36,.95,pale,x,y-.36,.4);
        m.box(.9,.5,.7,pale,x,y,.42);
        figure(m,x,y+.45,.45,cream);
      }
      m.box(3.2,.5,.6,"#cfa067",x,10.6,.15);
      m.box(1.1,2.1,.1,cream,x,1.6,1.35);
      // Volutes ease the front down to the lower ring of chapels.
      balustrade(m,near,s*11.3,-1,s*11.3,-10,22.4);
    }
    lathe(m,0,-6.6,[[22.4,6.7,s0],[24,6.7,s0],[24.05,6.1,s0],[27.3,6.1,s0],[27.35,6.7,pale],[27.8,6.7,pale]],near?32:16);
    for(let i=0;i<8;i++){const a=i*TAU/8;lights(m,near,6.1*Math.sin(a),24.5,-6.6+6.1*Math.cos(a),a,1,1.3,1.5,1);}
    dome(m,near,0,27.8,-6.6,6.05,6,"#e6c18c",12,7.4);
    // Ring of chapels. The footprint is longer than it is wide.
    const z=-35.8,seg=near?48:24,o=1.24;
    lathe(m,0,z,[[bottom,20,s0],[1.8,20,s0],[1.85,19.6,pale],[2.2,19.4,s0],[17.6,19.4,s0],[17.7,20.4,pale],[18.6,20.6,pale],[18.7,19.2,s0],[20.4,19.2,pale],[20.5,16.6,"#cfa97a"],[23,16.4,"#cfa97a"]],seg,{oval:o,tag:8});
    for(let i=0;i<20;i++){
      const a=(i+.5)*TAU/20;
      if(Math.cos(a)>.86)continue;
      const X=19.45*Math.sin(a),Z=z+19.45*o*Math.cos(a),ry=Math.atan2(Math.sin(a)*o,Math.cos(a));
      if(i%2)lights(m,near,X,6.4,Z,ry,1,3.2,3.6,1);
      else for(const e of both){const [u,v]=turn(e*1.1,.15,ry);m.box(1.05,14.4,.75,pale,X+u,2.2,Z+v,{ry,trim:3});m.box(1.35,.8,1,pale,X+u,16.6,Z+v,{ry});}
      if(i%2===0){const [u,v]=turn(0,-1.6,ry);m.box(3.6,4.4,3.6,s0,X+u,18.6,Z+v,{ry,tx:.4,tz:.3,trim:1});m.blob(.7,.95,.7,pale,X+u,23.2,Z+v,{rough:0});}
    }
    // Drum of tall windows between paired columns, and the ribbed grey dome.
    const zz=-35;
    lathe(m,0,zz,[[20,16.4,s0],[25.6,16.2,s0],[25.7,16.8,pale],[26.4,16.8,pale],[26.5,15,s0],[36.4,15,s0],[36.5,16.2,pale],[37.6,16.5,pale],[37.7,15.3,s0],[39.6,15.2,pale]],seg);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      lights(m,near,15*Math.sin(a),27.6,zz+15*Math.cos(a),a,1,2.5,5,1);
      for(const e of both){const t=a+TAU/32+e*.045;m.cyl(.5,.43,9,near?9:5,pale,15.55*Math.sin(t),26.5,zz+15.55*Math.cos(t),{cap:false});}
      const t=a+TAU/32;m.box(2.5,1.5,1.5,s0,16.1*Math.sin(t),37.6,zz+16.1*Math.cos(t),{ry:t,tx:.7,tz:.5});
    }
    dome(m,near,0,39.6,zz,14.7,16.2,"#ab9878",16,15.4);
    // Slender belfry on the far side of the dome.
    m.box(4.6,46-bottom,4.6,s0,13.6,bottom,-55,{trim:1});
    for(const [y,h] of [[22,.5],[37,.5],[45.8,.6]])m.box(5.4,h,5.4,pale,13.6,y,-55);
    for(let i=0;i<4;i++){const a=i*Math.PI/2,[u,v]=turn(0,2.3,a);lights(m,near,13.6+u,38.6,-55+v,a,1,1.7,4.4,1);}
    dome(m,false,13.6,46.4,-55,2.3,2.6,"#cfa97a",8,5);
    // Broad steps between stone parapets, with lamps on the piers.
    xewkijaSteps.forEach(({w,d,z,top},j)=>m.box(w,.2,d,j%3?pale:"#dcb887",0,top-.2,z));
    for(const s of both){
      m.box(1.2,1.9,6.6,s0,s*9.7,-.4,4.4,{trim:1});m.box(1.4,.22,6.8,pale,s*9.7,1.5,4.4);
      m.cyl(.13,.09,3.6,8,"#3f8f78",s*9.7,1.7,7);m.blob(.3,.32,.3,"#fff6df",s*9.7,5.5,7,{rough:0,glow:NIGHT});
    }
  }
  // Ta' Kola. The miller's house is a plain high block of masonry; the round
  // stone tower, turquoise cap and six lattice sails stand above it.
  function mill(m,near){
    const H=6.8,wall="#dcb67e",o={tag:8,stain:"#8f7452",fade:"#ecd3a4",mottle:.6};
    battered(m,near,0,-.3,[[-2,6.75,6.55],[H,6.55,6.35]],wall,{...o,cell:1.7});
    for(let side=0;side<4;side++){
      const ry=side*Math.PI/2,[x,z]=turn(0,6.2,ry);
      m.box(13,.62,.42,wall,x,H,z-.3,{ry,trim:1});m.box(13.2,.13,.56,pale,x,H+.6,z-.3,{ry});
    }
    m.floor(12.4,12.2,"#d8c197",0,H+.03,-.3,{trim:3});
    // Entrance front: three plain brown doors, small windows set high, and
    // two old millstones leaning on the wall.
    const f=6.2;
    for(const [x,w,h] of [[-1.7,1,2.15],[1.3,1.12,2.3],[4.3,1,2.15]]){
      m.box(w+.24,h+.13,.12,"#c79f6b",x,0,f+.04);
      m.box(w,h,.13,"#4c2a20",x,0,f+.06,{trim:2});
      m.box(w+.3,.12,.4,pale,x,-.1,f+.2);
    }
    for(const x of [-1.7,1.6,4.7]){m.box(.86,1.2,.12,"#c79f6b",x,4.1,f);m.box(.62,.96,.14,"#39332f",x,4.22,f+.02);m.box(.96,.1,.26,pale,x,4.05,f+.06);}
    m.box(.62,.42,.05,"#a83a30",.32,1.85,f+.12);
    for(const x of [-.2,2.85]){
      const n=near?18:9,k=m.n,c=rgbOf("#8d8a80");
      m.room(2*n+1,n*9);
      for(let i=0;i<n;i++){const a=i*TAU/n;for(const d of [.12,.42])m.v(x+.74*Math.cos(a),.78+.74*Math.sin(a),f+d+.1-.12*Math.sin(a),...c.map(v=>v*(.85+.2*hash2(i,4))),24);}
      const mid=m.v(x,.78,f+.5,...c,24);
      for(let i=0;i<n;i++){const a=k+2*i,b=k+2*((i+1)%n);m.t(a,b,b+1);m.t(a,b+1,a+1);m.t(mid,a+1,b+1);}
      m.box(.17,.17,.08,"#2f2b27",x,.7,f+.46);
    }
    m.beam([-3.3,3.4,f],[-3.3,3.4,f+.6],.03,"#3a332c");m.box(.24,.36,.24,"#d8a24a",-3.3,2.98,f+.6,{tx:1.25,tz:1.25});
    // Rubble planter wrapping the corner, spilling bougainvillea.
    const rows=near?5:2,size=near?.62:1.4;
    for(const [n,X,Z,dx,dz] of [[Math.round(4.4/size),-7.9,7.75,size,0],[Math.round(5/size),-8.35,7.4,0,-size]])
      for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
        const s=i*7+j*31+dx*9;
        rock(m,false,X+dx*(i+.3*(j%2)),-.35+j*1.75/rows*1.12,Z+dz*(i+.3*(j%2)),size*1.12,2.1/rows,.62,hash2(s,3)*.3,s,j%2?"#cdb58c":"#bca077");
      }
    m.box(4.2,1.35,1.4,"#6b5138",-6,-.2,6.95);m.box(1.5,1.35,5,"#6b5138",-7.4,-.2,5);
    for(let j=0;j<(near?16:7);j++){
      const t=hash2(j,33),side=j%3===2,u=side?-7.5:-7.4+3.4*t,v=side?6-3.6*t:6.95;
      m.blob(.85,.72,.72,"#5a7538",u,1.55+.8*hash2(j,11),v,{rough:.28});
      m.blob(.62,.46,.6,j%3?"#a8286f":"#c23f8d",u+.1,2.15+.9*hash2(j,11),v+.3,{rough:.34});
    }
    // Trailing stems over the front lip of the planter.
    if(near)for(let j=0;j<7;j++){
      const x=-7.8+j*.52,y=1.9+.46*hash2(j,18);
      m.beam([x,y+.25,7.1],[x,y,8.17],.04,"#526232");
      for(let i=0;i<3+4*hash2(j,12);i++){
        const u=x+.11*Math.sin(i*2+j);
        m.blob(.26,.24,.17,"#475f2e",u,y-i*.19,8.14,{rough:.28});
        if((j+i)%3)m.blob(.15,.14,.12,j%2?"#cd3f87":"#a82562",u+.09,y-i*.19,8.29,{rough:.32});
      }
    }
    // Tapering tower. Courses of small blocks, a string course at the top.
    const n=near?28:16,rowsT=[];
    for(let j=0;j<=(near?9:4);j++){const t=j/(near?9:4);rowsT.push([H+8.6*t,2.98-.42*t,j%2?"#dfb982":"#d5ad74"]);}
    lathe(m,0,0,rowsT,n,{tag:8,mottle:.2});
    lathe(m,0,0,[[H+8.3,2.62,"#c9a26c"],[H+8.45,2.8,pale],[H+8.7,2.8,pale],[H+8.75,2.5,pale]],n);
    slit(m,0,H+1.3,2.86,0,.75,1.35,"#c79f6b",near);
    for(const a of [1.6,3.3,4.9])m.box(.5,.72,.2,"#2f2721",2.72*Math.sin(a),H+4.9,2.72*Math.cos(a),{ry:a});
    // The turning cap: boarded, painted copper green, a shallow cone.
    lathe(m,0,0,[[H+8.7,2.72,"#4fa893"],[H+8.95,2.72,"#4fa893"],[H+10.5,.16,"#6cbfa8"],[H+10.7,.05,"#6cbfa8"]],near?20:12,{tag:0,mottle:.2});
    const y=H+8.15;
    m.box(1.1,1.05,1.3,"#6d5038",0,y-.55,2.75,{trim:2});
    // Shaft, long bowsprit and the stays from it to every sail.
    m.beam([0,y,1],[0,y+.1,3.9],.2,"#5a4030");
    m.beam([0,y+.1,3.7],[.25,y+1.5,9.3],.075,"#46362b");
    const tip=[.25,y+1.5,9.3],R=7.3,wood="#d9d3c4",web="#cfc8b8";
    for(let i=0;i<6;i++){
      const a=i*TAU/6+.23,c=Math.cos(a),s=Math.sin(a),p=(r,d=0)=>[r*c-d*s,y+r*s+d*c,3.62+d*.12];
      m.beam(p(0),p(R),.085,wood);
      for(const d of near?[.42,.84,1.26]:[1.26])m.beam(p(1.5,d),p(R,d),near?.027:.05,web);
      const bars=near?15:6;
      for(let k=0;k<=bars;k++)m.beam(p(1.5+(R-1.5)*k/bars,-.12),p(1.5+(R-1.5)*k/bars,1.32),near?.024:.045,web);
      const b=a+TAU/6;
      m.beam(p(R),[R*Math.cos(b),y+R*Math.sin(b),3.62],.014,"#a59c8b");
      if(near)m.beam(p(R),tip,.014,"#a59c8b");
    }
    m.cyl(.34,.34,.3,near?12:6,"#4b372b",0,y-.15,3.62);
  }
  // The aquarium's starfish: one smooth white shell that comes down to the
  // ground on five feet. Between the feet its rim lifts into wide arches over
  // dark, set-back glazing. The main arch (middle at 36 degrees) faces the
  // forecourt.
  function canopy(m,near){
    const H=10.6,wall=18.4,front=Math.PI/2-Math.PI/5;
    // Height of the rim: nothing at a foot, 8 m in the middle of an arch.
    const lift=a=>.25+7.7*(1-Math.abs(((a/TAU*5)%1+1)%1*2-1)**1.75);
    const rim=a=>25.4+2.1*Math.cos(5*a);
    const shell=(a,t,d=0)=>{const r=rim(a)*t;return [r*Math.cos(a),H-(H-lift(a))*t**2.15-d,r*Math.sin(a)];};
    const n=near?100:50,ring=near?[.16,.34,.52,.7,.86,1]:[.35,.7,1],col=[214,220,223];
    const k=m.n,w=ring.length;
    m.room((n+1)*(w+4)+1,(n)*(w+4)*6);
    const top=m.v(0,H,0,...col);
    for(let j=0;j<=n;j++){
      const a=j*TAU/n;
      ring.forEach((t,i)=>m.v(...shell(a,t),...col.map(v=>v*(i%2?.985:1))));
      // Thick rolled lip, then the shaded underside back to the glass.
      const [x,y,z]=shell(a,1);
      m.v(x*1.012,Math.max(-.1,y-.42),z*1.012,232,236,237);
      m.v(x*.985,Math.max(-.2,y-.85),z*.985,176,184,188);
      m.v(...shell(a,.87,.75),118,126,132);
      m.v(...shell(a,wall/rim(a),.5),84,92,98);
      if(!j)continue;
      const p=k+1+(j-1)*(w+4),q=p+w+4;
      m.t(top,q,p);
      for(let i=1;i<w+4;i++){m.t(p+i-1,q+i-1,p+i);m.t(p+i,q+i-1,q+i);}
    }
    if(near)for(let j=0;j<20;j++){
      // Panel seams run out along the shell.
      const a=j*TAU/20;let p=shell(a,.16);
      for(const t of [.35,.52,.7,.86,.995]){const q=shell(a,t);m.beam([p[0],p[1]+.02,p[2]],[q[0],q[1]+.02,q[2]],.028,"#aab3b8");p=q;}
    }
    const N=near?70:35,s=TAU/N,W=2*wall*Math.tan(s/2);
    for(let j=0;j<N;j++){
      const a=(j+.5)*s,x=wall*Math.cos(a),z=wall*Math.sin(a),ry=Math.PI/2-a;
      const h=Math.min(shell(a-s/2,wall/rim(a-s/2))[1],shell(a+s/2,wall/rim(a+s/2))[1])-.3;
      const low=Math.min(h,3.5);
      m.pane(W,low,j%4?"#1e3b46":"#2b4a54",x,-.2,z,{ry,trim:5});
      if(h>3.6)m.pane(W,h-3.5,j%3?"#223f4b":"#304f5a",x,3.35,z,{ry,trim:5});
      m.box(.08,h+.6,.16,"#2b3338",wall*Math.cos(a-s/2),-.2,wall*Math.sin(a-s/2),{ry});
      m.box(W,.1,.2,"#2b3338",x,3.28,z,{ry});if(near&&h>6)m.box(W,.07,.16,"#2b3338",x,5.6,z,{ry});
    }
    // Concrete feet.
    for(let j=0;j<5;j++){
      const a=j*TAU/5,r=26.6,x=r*Math.cos(a),z=r*Math.sin(a),ry=Math.PI/2-a;
      m.box(3.5,2.6,3.4,"#d9dad6",x,-1.5,z,{ry,tx:.55,tz:.7,trim:3});
      m.box(1.5,.9,2.4,"#c8cbc9",x*.95,.7,z*.95,{ry,tx:.8,tz:.6});
    }
    // Lobby: white portal frames either side of the ticket window.
    const put=(u,d,f)=>{const [x,z]=turn(u,d,front);f(x,z);};
    put(0,19.4,(x,z)=>{
      m.box(6.6,3.1,2.2,"#25333a",x,-.2,z,{ry:front,trim:3});
      m.box(7.4,1.15,2.8,"#dfe8ee",x,2.95,z,{ry:front});
    });
    put(0,20.56,(x,z)=>{m.pane(5.9,2.1,"#4b6b76",x,.65,z,{ry:front,trim:5});m.box(6.3,.85,.3,"#e4e8e8",x,-.2,z,{ry:front});});
    for(const s of both)put(s*5.3,18.9,(x,z)=>{
      m.box(2.9,2.95,.3,"#eef1ef",x,-.15,z,{ry:front});
      put(s*5.3,19.08,(x,z)=>{for(const e of both){const [u,v]=turn(e*.64,0,front);m.pane(1.14,2.55,"#35545e",x+u,-.05,z+v,{ry:front,trim:5});}});
    });
  }

  function lido(m,near,{w,d,h},low){
    const z=d*.5,n=Math.ceil(w/2.29);
    m.box(w,h-low+1,d,"#e6dcc6",0,low-1,0,{trim:3});
    m.box(w+.47,.34,d+.47,cream,0,h,0);
    m.box(w+.32,.2,2.28,"#a89377",0,h-.38,z+.97,{trim:2});
    m.box(w,.63,.36,pale,0,.12,z+.15);
    for(let i=0;i<n;i++){
      const x=w*((i+.5)/n-.5);
      m.pane(w/n-.16,h-1.23,i%3?"#294a53":"#395c61",x,.67,z+.06,{trim:5});
      m.box(.12,h,.12,"#a08c70",x-w/(2*n),0,z+1.92);
      if(near){
        m.box(w/n,.11,.11,cream,x,1.11,z+1.89);
        for(let j=0;j<5;j++)m.box(.14,.12,2.36,"#b5916b",x+(j-2)*w/(5*n),h-.15,z+1.02);
      }
    }
  }
  // Weathered film-set houses: walls out of true, patched clapboard and
  // grey split-shingle roofs that sag between the gables.
  const shackPaint=["#8a6a48","#776349","#5f7a70","#c4ad78","#5f9e80","#8f4a38","#a87f3c","#6a5f50","#8f759c","#7d5c3e","#b8a680","#6f5a44"];
  const shinglePaint=["#544b45","#463d38","#603f33","#645048","#423f3e"];
  function shack(m,near,x,z,w,d,h,ry,seed,low){
    const r=i=>hash2(seed*31+i,i*17+5),prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    const [ox,oz]=turn(x,z,m.ry);
    m.at(prev[0]+ox,prev[1],prev[2]+oz,m.ry+ry+(r(1)-.5)*.16);
    const col=shackPaint[Math.floor(r(2)*shackPaint.length)],trim=r(3)<.3?"#8c4236":r(3)<.65?"#e6dcc4":"#6d5a48";
    const W=w/2,D=d/2,lx=(r(4)-.5)*.55,lz=(r(5)-.5)*.4,pitch=w*(.5+.24*r(6));
    const at=(u,y,v)=>[u*(1+.03*y/h)+lx*y/h,y,v+lz*y/h];
    const quad=(a,b,c,e,rgb,tag)=>{const k=m.n;m.room(4,6);for(const p of [a,b,c,e])m.v(...p,...rgb,tag);m.t(k,k+1,k+2);m.t(k,k+2,k+3);};
    // Clapboard in three bands, each a little more bleached than the last.
    const base=rgbOf(col),bands=near?4:2;
    for(let j=0;j<bands;j++){
      const y0=j?h*j/bands:low-.6,y1=h*(j+1)/bands,rgb=base.map(v=>v*(.8+.2*(j+.7*r(20+j))/bands));
      quad(at(-W,y0,D),at(W,y0,D),at(W,y1,D),at(-W,y1,D),rgb,16);
      quad(at(W,y0,-D),at(-W,y0,-D),at(-W,y1,-D),at(W,y1,-D),rgb,16);
      quad(at(W,y0,D),at(W,y0,-D),at(W,y1,-D),at(W,y1,D),rgb.map(v=>v*.93),16);
      quad(at(-W,y0,-D),at(-W,y0,D),at(-W,y1,D),at(-W,y1,-D),rgb.map(v=>v*.93),16);
    }
    const rx=lx*1.3+(r(7)-.5)*w*.12,sag=.05*d*(.3+r(8));
    for(const s of both){
      const k=m.n;
      m.room(3,6);
      for(const p of [at(-W*s,h,D*s),at(W*s,h,D*s),[rx,h+pitch*.97,D*s+lz]])m.v(...p,...base,16);
      m.t(k,k+1,k+2);
    }
    // Shingle courses. Each lifts at its lower edge and no two are the same grey.
    const tone=rgbOf(shinglePaint[Math.floor(r(9)*shinglePaint.length)]),rows=near?9:4,cols=Math.max(3,Math.round(d/(near?.85:2))),over=.55;
    const slope=(s,t,v)=>{                                   // t: 0 ridge, 1 eave; v: along the ridge
      const wave=sag*4*v*(1-v)*(1-.7*t)+.09*Math.sin(v*9+seed)*t;
      const e=at(s*(W+over),h-.32,0),u=lerp(rx,e[0],t);
      return [u,lerp(h+pitch,e[1],t)-wave-.13*pitch*Math.sin(t*Math.PI)*.5,lerp(-D-over,D+over,v)+lz+.1*Math.sin(t*5+seed)];
    };
    for(const s of both)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const g=.72+.5*hash2(seed+i*7+s,j*13+i),t0=j/rows,t1=(j+1.12)/rows,v0=i/cols,v1=(i+1)/cols;
      const p=[slope(s,t0,v0),slope(s,t0,v1),slope(s,t1,v1),slope(s,t1,v0)];
      const lift=near?.035+.07*hash2(i+seed,j):.04;
      p[2][1]+=lift;p[3][1]+=lift;
      const rgb=[tone[0]*g*1.03,tone[1]*g,tone[2]*g*(.95+.1*r(j))];
      if(s>0)quad(p[3],p[2],p[1],p[0],rgb,24);else quad(p[0],p[1],p[2],p[3],rgb,24);
      if(near&&j===rows-1){const q=p.map(v=>[v[0],v[1]-.12,v[2]]);if(s>0)quad(q[0],q[1],q[2],q[3],rgb.map(v=>v*.5),24);else quad(q[3],q[2],q[1],q[0],rgb.map(v=>v*.5),24);}
    }
    // Barge boards, crooked window frames and a leaning brick chimney.
    for(const e of both){
      for(const s of both){const a=slope(s,0,e>0?1:0),b=slope(s,1,e>0?1:0);m.beam([a[0],a[1]-.1,a[2]],[b[0],b[1]-.05,b[2]],.09,trim);}
      const f=(u,y,ww,hh,tilt)=>{
        const p=at(u,y,D*e);
        m.box(ww+.24,hh+.22,.1,trim,p[0],y-.11,p[2]+.05*e,{ry:0,tx:1+tilt});
        m.box(ww,hh,.13,"#39474e",p[0],y,p[2]+.06*e,{tx:1+tilt});
        if(near){m.box(.05,hh,.16,trim,p[0],y,p[2]+.06*e);m.box(ww,.05,.16,trim,p[0],y+hh*.5,p[2]+.06*e);}
      };
      f(rx*.4,h+pitch*.24,.72,.95,.08);
      if(h>3.6)for(const s of both)f(s*W*.52,h-1.75,.78,1.12,.1*(r(11)-.5));
      f(W*.5*(r(12)<.5?1:-1),.95,.85,1.1,.07);
      m.box(1.05,2.05,.12,r(13)<.5?"#5f7f86":"#75503a",-W*.42*(r(12)<.5?1:-1),.05,(D+.05)*e,{trim:2});
    }
    for(const s of both)for(const v of [-.24,.27])m.box(.12,1.05,.8,"#39474e",(W+.03)*s+lx*.4,h*.45,v*d,{ry:0});
    const cx=(r(14)<.5?-1:1)*W*.45,cz=(r(15)-.5)*d*.5;
    m.box(.72,pitch+.9,.66,"#9c6a52",cx,h-.1,cz,{ry:.1,tx:.82,tz:.82});
    if(near){m.box(.78,.18,.72,"#7e5442",cx,h+pitch+.72,cz);m.cyl(.16,.13,.55,7,"#a9583c",cx,h+pitch+.85,cz);}
    // Half of them have a gallery on crooked posts across the front.
    if(r(16)<.6){
      const y=h>4.4&&r(17)<.6?h*.5:.12,g=1.7;
      m.box(w+.3,.16,g,"#8b7762",lx*.5,y-.16,D+g/2,{trim:2});
      for(let i=0;i<=(near?3:2);i++){
        const u=(i/(near?3:2)-.5)*w;
        m.beam([u,low-1,D+g-.1],[u+(hash2(i,seed)-.5)*.2,y+2.35,D+g-.1],.075,"#6d5847");
        if(near)m.beam([u,y+2.3,D+g-.1],[u*.98,y+2.45,D],.05,"#6d5847");
      }
      for(const u of [.45,.98])m.box(w+.2,.07,.07,u>.9?"#8c4a3a":"#6d5847",lx*.5,y+u,D+g-.1);
      if(near)for(let i=0;i<w/.5;i++)m.box(.05,.95,.05,"#6d5847",i*.5-W+.2,y,D+g-.1);
      if(r(18)<.55)m.roof(w+.6,.45,g+.6,shinglePaint[seed%5],0,y+2.4,D+g*.45,{under:"#5a4b3e",trim:2});
    }
    if(low<-1.2)for(const s of both)for(const e of both)m.beam([s*(W-.2),low-1.5,e*(D-.2)],[s*(W-.2),.1,e*(D-.2)],.14,"#5f4d3f");
    m.at(...prev);
  }
  // Large mapped outlines hold two or three houses.
  function cottage(m,near,a,id,low){
    const {w,d,h}=a,seed=id%9973,r=hash2(seed,3);
    const across=w>=d,L=Math.max(w,d),S=Math.min(w,d,8),n=L>9.2?2:1,size=Math.min(7.6,L/n);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*(size-.3),v=(hash2(seed,i+4)-.5)*Math.min(2,S*.25);
      shack(m,near,across?u:v,across?v:u,Math.max(3.6,Math.min(size,6.6)*(.84+.16*r)),Math.max(4,S*(.86+.14*hash2(i,seed))),h*(i?.72:1),(hash2(seed,i+9)<.4?Math.PI/2:0),seed+i*77,low);
    }
  }
  // Four corners of a plank or a sheet, in the order of a hand that turns left. Seen from both sides.
  function sheet(m,a,b,c,d,rgb,tag,back=true){
    const k=m.n;
    m.room(4,12);
    for(const p of [a,b,c,d])m.v(...p,...rgb,tag);
    m.t(k,k+1,k+2);m.t(k,k+2,k+3);
    if(back){m.t(k,k+2,k+1);m.t(k,k+3,k+2);}
  }
  // The middle of the bent hall, and a point beside it.
  const hallLine=Array.from({length:8},(_,i)=>{const t=i/7;return [27280+17*t-3*t*t,15449+16*t+6.4*t*t,Math.atan2(16+12.8*t,17-6*t)];});
  const beside=([x,z,a],d)=>[x-Math.sin(a)*d,z+Math.cos(a)*d];
  function hall(m,near,low){
    const eave=3.2,ridge=5.3,red=rgbOf("#8f3f36"),wall=rgbOf("#c4b08a");
    const at=(p,d,y)=>{const [x,z]=beside(p,d);return [x-27288,y,z-15459];};
    hallLine.forEach((q,i)=>{
      if(!i)return;
      const p=hallLine[i-1];
      for(const s of both){
        const k=.94+.06*(i%2);
        sheet(m,at(p,s*6,low-1),at(q,s*6,low-1),at(q,s*6,eave),at(p,s*6,eave),wall.map(v=>v*k),16);
        const n=near?5:1;
        for(let j=0;j<n;j++){
          const y=t=>lerp(ridge,eave-.25,t),g=.82+.3*hash2(i*7+j,s+4);
          sheet(m,at(p,s*6.7*j/n,y(j/n)),at(q,s*6.7*j/n,y(j/n)),at(q,s*6.7*(j+1)/n,y((j+1)/n)-.05),at(p,s*6.7*(j+1)/n,y((j+1)/n)-.05),red.map(v=>v*g),24);
        }
      }
      // Wide shutters towards the bay.
      const [x,z]=beside([(p[0]+q[0])/2,(p[1]+q[1])/2,p[2]],6.08);
      m.box(2.5,2,.12,i%2?"#5b7f86":"#6b4a35",x-27288,.5,z-15459,{ry:-p[2],trim:2});
      if(near)for(const e of both)m.box(.1,2.2,.16,"#ede4cc",x-27288+e*1.2*Math.cos(p[2]),.42,z-15459+e*1.2*Math.sin(p[2]),{ry:-p[2]});
    });
    for(const [p,e] of [[hallLine[0],-1],[hallLine[7],1]]){
      const k=m.n,c=wall.map(v=>v*.9);
      m.room(5,18);
      for(const v of [at(p,-6,low-1),at(p,6,low-1),at(p,6,eave),at(p,0,ridge),at(p,-6,eave)])m.v(...v,...c,16);
      for(const [a,b] of [[1,2],[2,3],[3,4]]){if(e<0)m.t(k,k+b,k+a);else m.t(k,k+a,k+b);m.t(k,k+a,k+b);}
    }
  }
  // The canteen above the water: an open timber floor on posts under a crimson tin roof, with a gallery round it.
  function canteen(m,near,low){
    const post="#5d4636",rail="#8a5a3f";
    m.box(12.6,3.2-low+1,9,"#8d7a5e",0,low-1,-1,{trim:1});
    m.box(14.4,.22,12.6,"#7b5a42",0,3.2,.2,{trim:2});
    m.box(5.4,2.7,8.4,"#a4805a",-3.4,3.4,-1.2,{trim:2});
    for(const s of both)for(const e of both){m.beam([s*6.9,low-3,e*5.8+.2],[s*6.9,3.2,e*5.8+.2],.15,post);m.beam([s*6.2,3.4,e*4.8],[s*6.2,6.1,e*4.8],.11,post);}
    for(const e of both)for(const u of [-2,2])m.beam([u,3.4,e*4.8],[u,6.1,e*4.8],.1,post);
    m.roof(14,1.5,11.4,"#8a2f38",0,6,0,{ridge:.94,trim:2});
    for(const [w,x,z,ry] of [[14.4,0,6.4,0],[14.4,0,-6,0],[12.6,7.1,.2,Math.PI/2],[12.6,-7.1,.2,Math.PI/2]]){
      for(const y of [3.85,4.35])m.box(w,.09,.08,rail,x,y,z,{ry});
      if(near)for(let i=0;i<w/.42;i++){const u=i*.42-w/2;m.box(.05,.95,.05,rail,x+(ry?0:u),3.4,z+(ry?u:0));}
    }
    if(near)for(const u of [1.4,3.6,5.6])for(const v of [-3,0,3]){m.box(1.1,.08,.8,"#94704c",u,4.12,v);m.box(.1,.7,.1,post,u,3.42,v);for(const e of both)m.box(1.1,.07,.28,"#94704c",u,3.85,v+e*.7);}
  }
  function prop(x,z,ry,draw,y,afloat,berth) {
    W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{ry,y,afloat,berth});
  }
  function parasol(x,z,ry,col,bed=col,plain=false) {
    if(malta.distance(x,z)<2.7) return;
    const g=groundH(x,z);
    W3D.round(x,z,.05,2);
    for(const s of both){
      const [u,v]=turn(s*.81,.17,ry);
      W3D.mass(x+u,z+v,.73,1.93,ry,g-1,g+.4);
      W3D.seats(x,z,g+.405,ry,[[s*1,.2,s*Math.PI/2]],true);
    }
    prop(x,z,ry,(m,near)=>{
      m.cyl(.046,.041,2.44,6,wood,0,-.13);
      m.room(30,60);
      for(let i=0;i<10;i++) {
        const a=i*TAU/10,b=(i+1)*TAU/10,k=m.n;
        const color=rgbOf(i%2&&!plain?cream:col);
        m.v(0,2.58,0,...color);
        for(const t of [a,b]) m.v(1.52*Math.sin(t),2.04,1.52*Math.cos(t),...color);
        m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      }
      if(near){
        for(let i=0;i<10;i++){
          const a=i*TAU/10,b=a+TAU/10;
          m.beam([0,2.55,0],[1.52*Math.sin(a),2.02,1.52*Math.cos(a)],.018,wood);
          m.box(.94,.13,.035,i%2&&!plain?cream:col,1.44*Math.sin((a+b)/2),1.91,1.44*Math.cos((a+b)/2),{ry:(a+b)/2});
        }
        m.cyl(.09,.057,.18,6,cream,0,2.53);
      }
      for(const s of both) {
        m.box(.73,.22,1.93,cream,s*.81,.11,.17);
        m.box(.65,.064,1.75,bed,s*.81,.34,.13);
        if(near) {
          m.box(.57,.13,.32,cream,s*.81,.41,-.54);
          for(const t of both) m.box(.7,.27,.063,dark,s*.81,-.09,t*.72+.14);
        }
      }
    });
  }
  // Walk short transects from the sea onto the mapped shore. The horizontal
  // bands share their fracture lines, but the softer courses retreat further.
  // Split the strip every 12 metres so distant terrain stays cheap.
  function shore(x,z,dx,dz,count,inland,height,clay=false){
    const c=Math.cos(inland),s=Math.sin(inland);
    const edge=t=>{
      const u=x+t*dx,v=z+t*dz;
      let lo=-22,hi=22;
      for(let i=0;i<9;i++){
        const d=(lo+hi)*.5;
        if(malta.distance(u+c*d,v+s*d)>0)hi=d;else lo=d;
      }
      const X=u+c*hi,Z=v+s*hi;
      if(Math.abs(malta.distance(X,Z))>.4)return;
      const cut=noise(.145*X,.145*Z);
      const y=Math.max(.24,groundH(X+c*3,Z+s*3)*.77+height*(.75+.29*cut));
      return {X,Z,cut,y};
    };
    const layers=clay?[[-1,-1],[-.2,.02],[1,.16],[2,.53],[3,.81],[5,1],[10,-1]]:
      [[-2,-1],[-1.7,.09],[-.61,.19],[-.27,.44],[-.69,.48],[-.51,.62],[.1,.67],[.23,.88],[.61,.96],[2.37,1],[5,-1]];
    const palette=clay?["#735b42","#a8845c","#b69160","#a08359","#999052","#92904f","#826f4c"]:
      ["#5c5d4c","#8d8061","#bfa67c","#b0946a","#cdb58c","#d8c096","#c3a97e","#cdb58c","#ddc79f","#d3bd93","#b49d74"];
    const n=layers.length;
    carry(Array.from({length:count+1},(_,i)=>edge(i)),c,s,clay);
    for(let first=0;first<count;first+=8){
      const path=[];
      for(let i=first;i<=Math.min(count,first+8);i++)path.push(edge(i));
      const root=path.find(Boolean);
      if(!root)continue;
      prop(root.X,root.Z,0,(m,near)=>{
        m.room(path.length*n,(path.length-1)*(n-1)*12);
        path.forEach((e,j)=>{
          if(!e)return;
          const {X,Z,cut,y}=e;
          // A transect can switch to the opposite bank of a narrow inlet.
          // Leave that gap open, especially at the boat landings.
          const prev=path[j-1];
          const joined=prev && (prev.X-X)**2+(prev.Z-Z)**2<32;
          const seed=first+j;
          layers.forEach(([d,h],i)=>{
            const chip=hash2(seed,i), shift=d+(clay?2.12:1.02)*cut+.43*(chip-.5);
            const u=X+shift*c,v=Z+shift*s;
            const Y=h<0?(i===0?-2:groundH(u,v)-1.24):y*h+.126*chip;
            const rgb=rgbOf(palette[i]), k=.87+.09*chip+.093*cut;
            const a=m.v(u-root.X,Y,v-root.Z,rgb[0]*k,rgb[1]*k,rgb[2]*k,clay?7:ROCK);
            if(!i || !joined)return;
            m.t(a-n-1,a-n,a);m.t(a-n-1,a,a-1);
            m.t(a-n-1,a,a-n);m.t(a-n-1,a-1,a);
          });
        });
        // Append decorations only after all indexed columns are complete.
        if(!near)return;
        path.forEach((e,j)=>{
          if(!e || j===0)return;
          const {X,Z,cut,y}=e,seed=first+j;
          if(seed%2)rock(m,false,X-root.X-c*1.46,-.74,Z-root.Z-s*1.46,
            1.92,.82+hash2(seed,9)*.84,1.62,seed,seed,clay?"#a68558":"#b29a76");
          if(seed%4===1 && cut>-.57) {
            const d=clay?4.86:2.05;
            for(let k=0;k<3;k++){
              const r=.61+hash2(seed,k)*.63;
              m.blob(r,.55*r,.8*r,k%2?"#868745":"#636d37",
                X-root.X+c*d+(k-1)*.45,y-.17,Z-root.Z+s*d+.32*k,{rough:.29,glow:6});
            }
          }
        });
      },0);
    }
  }
  // The rock edge drawn above, as something to stand on: a solid lip towards the sea and a slope down to the land behind it.
  // Every 27 metres, and beside the landings, three metres stay open for swimmers to come ashore.
  function carry(path,c,s,clay){
    const ry=Math.atan2(c,s);
    path.forEach((e,j)=>{
      const prev=path[j-1];
      if(!e||!prev||(prev.X-e.X)**2+(prev.Z-e.Z)**2>=32)return;
      const X=(e.X+prev.X)/2,Z=(e.Z+prev.Z)/2,y=(e.y+prev.y)/2,shift=(clay?2.12:1.02)*(e.cut+prev.cut)/2;
      const w=Math.abs((e.X-prev.X)*s-(e.Z-prev.Z)*c)+.3;
      // A length of the slope between two distances from the water line.
      const slope=(d0,y0,d1,y1)=>{
        const d=shift+(d0+d1)/2;
        W3D.ramp(X+c*d,Z+s*d,w,d1-d0,ry,(y0+y1)/2,0,(y1-y0)/(d1-d0));
      };
      if(clay){slope(-.2,0,5,y);slope(5,y,10,-1);return;}
      slope(2.4,y,5,-1);
      if(j%18<2||jetties.some(([u,v])=>Math.hypot(u-X,v-Z)<6))return;
      W3D.mass(X+c*(shift+1.35),Z+s*(shift+1.35),w,2.1,ry,-4,y*.98);
    });
  }
  // Wet stones and small tracts of seagrass show through the shallow shelf.
  function shallows(x,z,dx,dz,n){
    for(let i=0;i<n;i++){
      const u=x+i*dx,v=z+i*dz;
      if(malta.distance(u,v)>-2)continue;
      prop(u,v,hash2(i,x)*TAU,(m,near)=>{
        for(let j=0;j<(near?6:2);j++){
          const r=hash2(i,j),w=.69+2.51*r;
          rock(m,false,j-.71,-4.95,(r-.5)*4,w,3.42+r*.94,w*.69,j,i*8+j,
            j%2?"#4f5c48":"#6d6a52");
        }
      },0);
    }
  }
  // Low tufts, lentisk and thyme over a hillside. Each clump takes the height
  // of the ground under it and keeps clear of roads and houses.
  function garigue(x,z,rx,rz,count,seed,tones=["#66753a","#7c8447","#58692f"],low=4){
    for(let i=0;i<count;i++){
      const a=hash2(seed,i)*TAU,r=Math.sqrt(hash2(i,seed+5)),px=x+Math.cos(a)*r*rx,pz=z+Math.sin(a)*r*rz;
      if(malta.distance(px,pz)<4||groundH(px,pz)<low||!open(px,pz,1.5))continue;
      prop(px,pz,hash2(i,3)*TAU,(m,near)=>{
        for(let j=0;j<(near?5:3);j++){
          const u=(hash2(i,j)-.5)*4.6,v=(hash2(j,i+seed)-.5)*4.6,w=.8+1.1*hash2(j,i);
          const [dx,dz]=turn(u,v,hash2(i,3)*TAU);
          m.blob(w*1.15,w*.62,w,tones[(i+j)%3],u,groundH(px+dx,pz+dz)-groundH(px,pz)+w*.18,v,{rough:.32,glow:6});
        }
        if(near)for(let j=0;j<6;j++)m.tuft((hash2(j,i)-.5)*5,-.1,(hash2(i,j+9)-.5)*5,.5+.5*hash2(j,3),"#776335","#c7b66c");
        if(i%4===0)rock(m,false,1.9,-.5,-1.2,1.5,1,1.3,i,i,"#cbb189");
      },undefined,undefined,2.9);
    }
  }
  // A bare face of blue clay: rain has cut it into close, sharp ribs.
  function clay(x,z,w,l,seed){
    const ry=Math.atan2(groundH(x+4,z)-groundH(x-4,z),groundH(x,z+4)-groundH(x,z-4));
    const draw=(m,near)=>{
      const nx=near?44:26,nz=near?16:7,k=m.n;
      m.room((nx+1)*(nz+1),nx*nz*6);
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const u=(i/nx-.5)*w,v=(j/nz-.5)*l,[dx,dz]=turn(u,v,ry),e=Math.min(1,3*(1-Math.hypot((i/nx-.5)*2,(j/nz-.5)*2))+.8*noise(u*.16,v*.16+seed));
        const rib=Math.abs(Math.sin(u*.8+1.6*noise(u*.09,v*.1+seed)))**.7,y=groundH(x+dx,z+dz)-m.y+(.8*rib+.25*noise(u*.6,v*.4))*smooth(0,.7,e)-1.4*(1-smooth(-.1,.35,e));
        const g=.72+.34*rib+.08*(hash2(i,j)-.5),rgb=rgbOf(noise(v*.23,seed)>.15?"#9f9678":"#ada07d");
        m.v(u,y,v,...rgb.map(c=>c*g),7);
        if(i&&j){const p=k+j*(nx+1)+i,o=p-nx-1;m.t(o-1,p,o);m.t(o-1,p-1,p);}
      }
    };
    W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{ry});
  }
  function boat(x,z,ry,mast,i){
    if(malta.distance(x,z)>-5)return;
    prop(x,z,ry,(m,near)=>{
      m.box(2.25,.94,6.42,cream,0,-.57,0,{tx:1.15,tz:1.28});
      m.box(2.6,.18,8.21,i%3?teal:"#933d34",0,.32,0);
      m.box(2.63,.22,8.36,cream,0,.5,0);
      m.box(2.01,mast?.43:1.12,3.88,"#4c6269",0,.71,.72,{tx:.8,tz:.72});
      m.box(1.87,.14,3.49,cream,0,mast?1.14:1.83,.72);
      if(mast){
        m.cyl(.075,.045,10.31,6,cream,0,.62,-.49);
        m.box(.14,.23,3.4,teal,0,2.3,1.21);
        for(const t of both)m.beam([0,10.86,-.49],[0,.71,t*3.88],.022,dark);
      }
      if(near)for(const t of both)m.beam([1.16*t,.82,3.8],[1.16*t,.82,-3.8],.033,cream);
    },-.25,"z");
  }
  // Square canvas shades in rows, as the beach clubs set them out.
  function shades(x,z,ry,cols,rows,gap,col="#f1ead9"){
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const [u,v]=turn((i-(cols-1)/2)*gap,(j-(rows-1)/2)*gap,ry);
      if(malta.distance(x+u,z+v)<4)continue;
      for(const s of both)W3D.seats(x+u,z+v,groundH(x+u,z+v)+.4,ry,[[s*.88,.2,s*Math.PI/2]],true);
      prop(x+u,z+v,ry,(m,near)=>{
        m.cyl(.05,.05,2.5,6,"#d8d2c4",0,-.1);
        m.roof(2.9,.42,2.9,col,0,2.25,0);
        m.box(2.92,.2,2.92,col,0,2.07,0);
        for(const s of both){m.box(.68,.2,1.9,"#e9e4d6",s*.72,.12,.1);m.box(.62,.08,1.8,col,s*.72,.32,.1);if(near)m.box(.62,.09,.6,col,s*.72,.44,-.62,{rx:.3});}
      });
    }
  }
  // The long hotel above Golden Bay: white floors that step back from the sea
  // one behind another, each with its strip of shaded balconies.
  function hotel(f,m,near){
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry],floors=10,H=3.4,Y=7;
    m.at(prev[0],0,prev[2],0);
    const all=f.pts.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>5.5);
    const area=all.reduce((s,[x,z],i)=>{const [u,v]=all[(i+1)%all.length];return s+x*v-u*z;},0),side=area>0?Math.PI:0;
    for(let j=0;j<floors;j++){
      const y=Y+j*H,rear=18354-j*7.6,p=[];
      for(const [x,z] of all){const q=[x-prev[0],Math.min(z,rear)-prev[2]],o=p[p.length-1];if(!o||Math.hypot(q[0]-o[0],q[1]-o[1])>1)p.push(q);}
      p.forEach(([a,b],i)=>{
        const [c,d]=p[(i+1)%p.length],L=Math.hypot(c-a,d-b),ry=Math.atan2(b-d,c-a);
        if(L<.6)return;
        const x=(a+c)/2,z=(b+d)/2,yaw=ry+side,[nx,nz]=[Math.sin(yaw),Math.cos(yaw)];
        m.box(L,H,.4,"#ddd6c8",x-nx*.3,y,z-nz*.3,{ry,trim:3});
        // Strong horizontal bands project over recessed rooms on the sea side.
        const reach=nz>.2?1.68:1.04;
        m.box(L+.5,.72,.24,"#f3eee2",x+nx*reach,y-.1,z+nz*reach,{ry});
        m.box(L+.4,.27,reach+.54,"#e8e1d2",x+nx*(reach-.34)*.5,y+H-.27,z+nz*(reach-.34)*.5,{ry});
        m.box(L+.4,.08,.12,"#b6b4ad",x+nx*reach,y+.97,z+nz*reach,{ry});
        const n=Math.floor(L/4.4);
        for(let k=0;k<n;k++){
          const u=((k+.5)/n-.5)*L,[dx,dz]=turn(u,0,ry);
          m.pane(3,2.15,k%3?"#53626a":"#6d7a7c",x+dx+nx*.02,y+.3,z+dz+nz*.02,{ry:yaw,trim:5});
          if(near||k%2) {
            const [u,v]=turn(L/n/2,0,ry);
            m.box(.2,H,reach+.15,"#ebe5d7",x+dx+u+nx*reach*.46,y,z+dz+v+nz*reach*.46,{ry});
          }
        }
      });
      const [r,g,b]=rgbOf("#d9cdb4"),k=m.n,tri=THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(...q)),[]);
      m.room(p.length,tri.length*3);
      for(const [x,z] of p)m.v(x,y+H,z,r,g,b,24);
      for(const [a,b,c] of tri){const u=p[a],v=p[b],w=p[c],up=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])<0;m.t(k+a,k+(up?b:c),k+(up?c:b));}
    }
    m.at(...prev);
  }
  // Ochre headlands around Golden Bay, the flat-topped spur of Qarraba and
  // the clay hill between the two beaches.
  scarp([[27668,18514,25],[27632,18528,26],[27596,18546,26],[27566,18566,24],[27538,18590,22],[27512,18618,20]],46,{foot:9});
  scarp([[27322,18360,15],[27380,18358,16],[27440,18360,14],[27496,18366,11]],26,{foot:4});
  scarp([[27168,19166,29],[27186,19196,29],[27226,19206,30],[27268,19198,30],[27296,19172,29],[27300,19144,28],[27268,19124,29],[27226,19118,29],[27186,19130,29],[27166,19158,29]],30,{foot:18,drop:3});
  function golden() {
    shallows(27471,18384,2.78,4.1,11);
    shallows(27501,18480,2.3,4.2,14);
    garigue(27640,18420,44,60,60,31);
    garigue(27596,18590,70,40,60,33);
    // Rows of canvas at the hotel end, loose parasols on the public sand.
    shades(27545,18396,-1.05,7,5,3.7);
    for(let i=-5;i<=6;i++) for(let j=0;j<2;j++) {
      if(Math.abs(i)<2 || (i===3 && !j)) continue;
      parasol(27529+2.4*i+4.7*j,18451+4.8*i-2.35*j,-1.1,["#3f9a86","#d2573b","#daa438","#4877ab"][(i+j+8)%4]);
    }
    // The timber beach kiosk under its red roof.
    const K=[27583,18425];
    prop(K[0],K[1],-1.15,(m,near)=>{
      m.box(11,.5,8,"#a08c70",0,-.3,0,{trim:2});
      m.box(9.6,2.7,4.6,"#5d4331",0,.2,-1.4,{trim:2});
      m.box(8.6,1.2,.14,"#2d2a27",0,1.25,.92);
      m.box(9,.12,.7,"#caa878",0,1.12,1.2,{trim:2});
      m.roof(11.8,1.5,8.6,"#a3473a",0,2.95,0,{trim:4});
      for(let i=0;i<5;i++)m.box(.14,2.8,.14,"#4c382b",(i-2)*2.6,.2,3.75);
      if(near)for(let i=0;i<4;i++){m.cyl(.5,.5,.07,9,"#cbb592",(i-1.5)*2.4,.95,2.6);m.cyl(.05,.05,.8,5,dark,(i-1.5)*2.4,.2,2.6);}
    });
    W3D.mass(K[0],K[1],11,8,-1.15,groundH(...K)-1,groundH(...K)+.2);
    W3D.block(K[0],K[1],9.8,5,-1.15,groundH(...K)-1,groundH(...K)+4);
    // The square Lascaris watchtower on the brow of the headland.
    const T=[27592,18606];
    prop(T[0],T[1],.5,(m,near)=>{
      battered(m,near,0,0,[[-1,5.6,5.6],[3.6,5.1,5.1],[7.6,4.9,4.9]],"#d6b27c",{tag:8});
      cordon(m,near,0,3.6,0,5.2,5.2,.12,pale);
      m.box(5.2,.7,5.2,"#dfc08d",0,7.5,0,{trim:1});
      for(const s of both)m.box(1,1.1,.3,"#dfc08d",s*1.4,8.1,2.4,{trim:1});
      m.box(.8,1.4,.12,dark,0,4.5,2.52);
    });
    W3D.block(T[0],T[1],5.4,5.4,.5,groundH(...T)-1,groundH(...T)+8.2);
    // Lifeguard lookout with safety pennants, flotation ring and ladder.
    prop(27540,18459,-1.1,(m,near)=>{
      for(const s of both) for(const t of both) m.box(.12,3.9,.12,cream,s*.95,-.48,t*.8);
      m.box(2.3,.15,2,wood,0,1.45,0,{trim:2});
      m.box(2.1,.8,1.8,"#be3832",0,1.6,0);
      m.roof(2.7,.42,2.5,"#d03c32",0,3.4,0);
      m.cyl(.035,.03,4.6,7,dark,1,0,.8);
      for(let i=0;i<2;i++) m.flag(1,3.9+i*.3,.8,.95,.3,[i?"#cd3b2f":"#f9be3e"]);
      if(near) {
        for(let i=0;i<6;i++) m.box(.7,.05,.2,cream,0,.15+i*.24,1.6-i*.08);
        disk(m,0,2,.93,.32,cream);disk(m,0,2,.95,.19,"#be3832");
      }
    });
  }
  function mellieha() {
    // Pale, fine sand along the whole head of the bay.
    maltaStone.groundCover(28262,14764,60,120,"#d8c6a0",24);
    // Mooring field beyond the swimming area. Check both ends of the hull.
    for(let i=0;i<19;i++)boat(28249+10.2*i,14682+8*i-41*hash2(i,2),-.61+.66*hash2(i,7),i%3!==0,i);
    for(let i=-6;i<8;i++) for(let j=0;j<2;j++) if(Math.abs(i)>1)
      parasol(28287+i*3.18-j*4.3,14781+i*4.31+j*3.18,2.21,i<0?"#dd7f34":"#3a78ae","#4f93c4",true);
    // The round white beach bar: a curved wall, blue doors, a roof terrace
    // behind white rails and two sails stretched over it.
    const B=[28249,14752];
    prop(B[0],B[1],1.05,(m,near)=>{
      const white="#efece2",n=near?28:14;
      for(let i=0;i<n;i++){
        const a=(i+.5)/n*TAU,l=TAU*7/n+.12,[u,v]=[Math.sin(a),Math.cos(a)];
        m.box(l,4.5,.35,white,u*7,-.8,v*7,{ry:a,trim:3});
        m.box(l+.05,.3,.7,"#f6f3ea",u*7,3.55,v*7,{ry:a});
        m.box(l,.06,.06,white,u*6.9,4.75,v*6.9,{ry:a});
        if(near)m.box(.06,1,.06,white,u*6.9,3.8,v*6.9,{ry:a});
        const front=Math.cos(a)>-.2;
        if(front&&i%(near?4:2)===0)m.pane(1.25,2.3,"#2f7f95",u*7.2,0,v*7.2,{ry:a});
        else if(front&&near&&i%4===2)m.pane(1.5,1.2,"#4a5c62",u*7.2,1,v*7.2,{ry:a,trim:5});
      }
      const k=m.n;m.room(17,48);m.v(0,3.6,0,...rgbOf("#cfc4ae"),24);
      for(let i=0;i<16;i++)m.v(7*Math.sin(i*TAU/16),3.6,7*Math.cos(i*TAU/16),...rgbOf("#cfc4ae"),24);
      for(let i=0;i<16;i++)m.t(k,k+1+i,k+1+(i+1)%16);
      for(const [a,b,c,d] of [[[-6,5.6,3],[0,7.4,5],[5,5.4,1],[-1,6.4,-3]],[[1,6.6,4],[6.4,5.4,-1],[2,7.4,-5.4],[-4,5.5,-3]]]){
        const q=m.n,rgb=rgbOf("#dfcf9c"),mid=[(a[0]+c[0])/2,(a[1]+b[1]+c[1]+d[1])/4-.35,(a[2]+c[2])/2];
        m.room(5,24);for(const p of [a,b,c,d,mid])m.v(...p,...rgb);
        for(let i=0;i<4;i++){const e=(i+1)%4;m.t(q+4,q+i,q+e);m.t(q+4,q+e,q+i);}
        for(const p of [a,b,c,d])m.beam([p[0]*1.05,3.6,p[2]*1.05],[p[0],p[1]+.25,p[2]],.055,"#e6e2d6");
      }
      for(const u of [-4.6,0,4.6]){
        m.cyl(.05,.05,2.9,6,"#dcd8cc",u,-.2,9.6);
        m.roof(3.6,.62,3.6,"#f6f3ea",u,2.5,9.6);
        if(near)for(const s of both){m.cyl(.4,.4,.05,8,"#5f8ea3",u+s*.95,.72,9.6);m.cyl(.04,.04,.75,5,"#dcd8cc",u+s*.95,0,9.6);}
      }
    });
    W3D.round(B[0],B[1],7.2,5);
    // Small sailing dinghies moored in shallow water.
    for(let i=0;i<3;i++) prop(28301+i*11,14739+i*9,-.48+i*.21,(m,near)=>{
      m.box(1.28,.51,4.76,cream,0,-.18,0,{tx:1.35,tz:1.12});
      m.box(1.29,.09,4.36,teal,0,.34,0);
      m.cyl(.051,.042,5.39,6,dark,0,.4,0);
      const k=m.n;
      m.room(3,6);
      for(const p of [[0,5.76,0],[0,.93,0],[.64,.93,2.3]]) m.v(...p,...rgbOf(["#ed8246",cream,"#3a85c9"][i]));
      m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      if(near) m.beam([0,5.7,0],[0,.4,-2],.02,cream);
    },-.44,"z");
  }
  function ledge(x,z,w,seed) {
    const g=groundH(x,z);
    // The beds and the two large blocks on them, in widths of the ledge.
    const beds=[[0,0,1.4,.77+.52*hash2(seed,18),0,.3],[-.23,0,1.03,1.12,-.27,.39],[.72,.35,.78,.61,.36,.14]];
    for(const [u,v,a,b,ry,top] of beds){
      const [dx,dz]=turn(u*w,v*w,seed*1.82);
      W3D.mass(x+dx,z+dz,a*w,b*w,seed*1.82+ry,g-1,g+top*w);
    }
    prop(x,z,seed*1.82,(m,near)=>{
      const r=hash2(seed,18);
      // Vary both the plan and the height of the tilted bedding planes.
      const n=8,k=m.n;
      m.room(n*3+1,n*15);
      for(let j=0;j<3;j++) for(let i=0;i<n;i++) {
        const a=i*TAU/n, scale=w*(.67+hash2(seed,i)*.45)*(1-.11*j);
        const u=Math.sin(a)*scale,v=Math.cos(a)*scale*(.55+r*.37);
        const y=w*[-.66,.11,.22][j]+u*.12+w*hash2(seed,i+11)*.09;
        m.v(u,y,v,...rgbOf(!j?"#bd9f70":j===1?"#cdb58c":"#d9c297"),ROCK);
        if(j) {
          const p=k+(j-1)*n+i,q=k+(j-1)*n+(i+1)%n;
          m.t(p,q,p+n);m.t(p+n,q,q+n);
        }
      }
      const peak=m.v(0,w*.34,0,...rgbOf("#ddc79f"),ROCK);
      for(let i=0;i<n;i++) m.t(peak,k+n*2+i,k+n*2+(i+1)%n);
      if(near) {
        rock(m,true,.72*w,-.33*w,.35*w,.87*w,.49*w,.68*w,.36,seed,"#aa8962");
        rock(m,true,-.23*w,.12*w,0,1.14*w,.29*w,1.25*w,-.27,seed+15,stone);
        for(let j=0;j<4;j++){
          const width=w*(.19+hash2(seed,j)*.31);
          rock(m,false,w*(.55-j*.37),-.25*w,.62*w,width,.36*w,width*.85,j,seed+j,pale);
        }
      }
    });
  }
  function tuffieha() {
    // Orange-gold sand; the clay above it is grey, and mostly overgrown.
    maltaStone.groundCover(27590,18916,22,50,"#d3a368",24);
    maltaStone.groundCover(27558,18998,28,50,"#d3a368",24);
    maltaStone.groundCover(27520,19050,30,30,"#d3a368",24);
    garigue(27625,18828,64,26,110,48,["#a99a5a","#94894f","#7d8048"],6);
    shallows(27560,18950,-2,3.6,12);
    shore(27425,19107,1.44,-.87,34,Math.PI/2,2.6,true);
    for(const [x,z,w,l] of [[27612,19090,30,26],[27584,19110,26,24],[27640,19064,24,26],[27646,18966,24,20],[27552,19124,28,22],[27650,19018,26,24]])clay(x,z,w,l,x%7);
    garigue(27650,18950,42,72,110,41,["#5b6c33","#6f7c3f","#8a8c50"],5);
    garigue(27580,19130,90,46,110,43,["#5b6c33","#6f7c3f","#8a8c50"],5);
    garigue(27628,18890,40,40,40,47,["#7a7440","#6f7c3f","#94854f"],6);
    // Fallen boulders where the low northern shelf meets the sand.
    for(let i=0;i<20;i++){
      const x=27598+hash2(i,2)*14,z=18912+i*1.6;
      if(malta.distance(x,z)>7||malta.distance(x,z)<-2)continue;
      const w=1.2+1.6*hash2(i,8),h=1+.9*hash2(i,4),g=groundH(x,z);
      W3D.mass(x,z,w*.85,1,2*i,g-1,g+h*.95-.6);
      prop(x,z,i,(m,near)=>rock(m,near,0,-.6,0,w,h,1.2,i,i,i%3?"#c5a673":"#9a8d74"));
    }
    // Paths trodden through the scrub, as the photo from the air has them.
    track([[27616,18853],[27609,18890],[27613,18906],[27612,18955],[27627,18966],[27646,18965],[27682,18940],[27695,18926],[27695,18880],[27712,18824]],3.4,[205,190,152]);
    track([[27646,18965],[27632,18985],[27634,19005],[27646,19030],[27610,19060],[27570,19088],[27530,19105]],3.4,[205,190,152]);
    track([[27612,18955],[27600,18964],[27588,18980]],2.4,[205,190,152]);
    maquis(27660,18920,42,80,120,45,6);
    maquis(27590,19070,80,40,120,46,6);
    // The long concrete stair from the road, with its low wall on the side of the bay.
    for(let i=0;i<30;i++) {
      const x=27591+i*2.88,z=18868-i*1.475;
      const slope=(groundH(x+1.44,z-.74)-groundH(x-1.44,z+.74))*.5,n=1+Math.floor(Math.abs(slope)*10),g=groundH(x,z);
      const along=(u,v)=>{const [a,b]=turn(u,v,-1.097);return [x+a,z+b];};
      for(let j=0;j<n;j++){
        const u=(j+.5)/n-.5;
        W3D.plat(...along(0,3.26*u),2.5,3.26/n,-1.097,g+.12-u*2*slope);
      }
      W3D.block(...along(1.5,0),.42,3.3,-1.097,g-1,g+.53,false);
      prop(x,z,-1.097,(m,near)=>{
        for(let j=0;j<n;j++) {
          const u=(j+.5)/n-.5;
          m.box(2.5,.46,3.26/n,j%2?"#bdb7a6":"#b1ab9a",0,-.34-u*2*slope,3.26*u,{trim:3});
        }
        const k=near?3:1;
        for(let j=0;j<k;j++){const u=(j+.5)/k-.5;m.box(.42,1.15,3.3/k,"#c9c0a8",1.5,-.62-u*2*slope,3.3*u,{trim:1});}
      });
    }
  }
  // Landings of cast stone: x, z, width, length, direction and height.
  const jetties=[[16026,7708.5,3,34,-.927,1.5],[16066,7788,3,9,-2.6,1.5],
    [27286,15481,2.6,10,-.43,1.3],[25686,9478,3.4,11,-1.62,1.5]];
  function deck([x,z,w,d,ry,y]) {
    // Stained by the sea at its foot.
    W3D.plat(x,z,w,d,ry,y);
    prop(x,z,ry,(m,near)=>{
      m.box(w,1.1,d,"#cdbd9d",0,-1.1,0,{trim:3});
      m.box(w-.24,7,d-.24,"#8d7f66",0,-8.1,0,{trim:1});
      m.box(w+.14,.16,d+.14,"#d9cbad",0,-.15,0,{trim:3});
      for(const s of both) {
        m.beam([s*.4,.8,d*.5-.42],[s*.4,.8,d*.5+.27],.035,"#c9cdca");
        m.cyl(.035,.035,3.93,6,"#c9cdca",s*.4,-3.12,d*.5+.27);
        for(let i=-1;i<=1;i++)m.cyl(.13,.1,.42,7,"#3c4a4d",s*(w*.5-.4),0,i*d*.34);
      }
      for(let j=0;j<8;j++) m.box(.8,.05,.09,"#c9cdca",0,-.28*j,d*.5+.27);
      if(near)for(let i=1.4;i<d;i+=2.2)m.floor(w,.05,"#7e7059",0,.022,i-d/2);
    },y);
  }
  // The edge of the plateau round Paradise Bay, and the gully in the middle where the path comes down.
  const garden={measured:true,push:7};
  scarp([[26560,13122,0],[26545,13126,0],[26524,13138,0],[26498,13144,0],[26484,13150,0],[26472,13160,0],[26462,13176,0],[26452,13190,0]],14,garden);
  scarp([[26384,13166,0],[26366,13153,0],[26350,13149,0],[26336,13143,0],[26318,13130,0],[26302,13121,0],[26292,13115,0]],14,garden);
  function paradise() {
    maltaStone.groundCover(26428,13110,40,20,"#dfc89a",24);
    shore(26347,13067,1.43,.96,27,Math.PI/2,2.6);
    shore(26463,13087,.89,-1.17,24,0,2.6);
    shallows(26361,13061,2.5,1.29,15);
    maquis(26478,13140,34,34,70,51,4);
    maquis(26520,13090,26,60,55,52,5);
    maquis(26350,13118,42,30,55,53,5);
    garigue(26520,13060,40,60,60,54,undefined,3);
    for(let i=0;i<7;i++) parasol(26412+i*4.4,13112-i*.4,3.08,"#dec290","#e8dcc0",true);
    // Boulders that have come down from the cliffs on either side.
    for(let i=0;i<34;i++){
      const e=i%2,x=e?26470+hash2(i,2)*20:26350+hash2(i,2)*32,z=e?13112-i*1.6:13122-i*1.7;
      if(malta.distance(x,z)<-3)continue;
      const w=1.6+3*hash2(i,6);
      boulder(x,z,i*2.1,w,.9+w*.55,w*.8,-.8);
      prop(x,z,i*2.1,m=>crag(m,0,-.9,0,w,1+w*.6,w*.8,0,i,["#c3ac84","#a99471","#d0b98f"][i%3]));
    }
  }
  // The cliff on the west side of Xlendi drops straight into the inlet.
  scarp([[15944,7757,0],[15958,7752,0],[15971,7745,0],[15982.5,7736,0],[15989.5,7722,0],[15993,7702,0],[15995.5,7682,0],[15995,7662,0],[15992,7644,0]],16,{measured:true,push:9});
  function xlendi() {
    shore(16055,7794,-1.47,.75,46,Math.PI/2,3.3);
    deck(jetties[0]);
    deck(jetties[1]);
    // The slopes above the cliff and the hillside opposite are dark with scrub.
    maquis(15968,7700,22,60,46,91,14);
    maquis(16196,7790,30,26,60,92,8);
    garigue(15950,7690,30,70,60,93,["#6d7040","#5b6336","#878250"],14);
    // Restaurant tables under canvas along the water.
    for(let i=0;i<9;i++){
      const x=16063.5+i*2.45,z=7732+i*4.15,y=groundH(x,z);
      if(malta.distance(x,z)<2.4||Math.hypot(x-16080,z-7766)<8)continue;
      W3D.round(x,z,.07,2.4);
      prop(x,z,-1.035,(m,near)=>{
        m.cyl(.05,.05,2.5,6,"#6b5a48",0,0,0);m.roof(3.1,.6,3.1,["#efe6d2","#b9473d","#e9dcc0"][i%3],0,2.35,0,{ridge:.02});
        for(const e of both){m.box(.8,.06,.8,"#8a6446",e*.85,.72,0);m.cyl(.04,.04,.72,5,"#3d4145",e*.85,0,0);if(near)for(const v of both){m.box(.42,.06,.42,"#4d7f96",e*.85,.44,v*.72);m.box(.42,.45,.05,"#4d7f96",e*.85,.48,v*.92);}}
      },y);
    }
    for(const [x,z,a] of [[16051,7759,.61],[16038,7751,.16],[16043,7770,.44],[16018,7757,.97]]) {
      W3D.kit("luzzu",x,z,{ry:a,s:1.16,solid:false,afloat:"x"});
    }
    for(let i=0;i<6;i++) {
      const x=16064+i*3.07,z=7737+i*5.2;
      W3D.plat(x,z,6.09,1.7,-1.035,groundH(x,z)+.09);
      if(i%2===0) W3D.streetLamp(x,2.74,z);
      prop(x,z,-1.035,(m,near)=>{
        if(i%2===0){
          m.cyl(.145,.077,3.34,8,"#284352",.01,0,-.39);
          m.cyl(.11,.24,.27,8,"#284352",.01,3.25,-.39);
          m.blob(.29,.31,.29,"#ffebbf",.01,3.77,-.39,{rough:0,glow:NIGHT});
        }
        // A battered stone toe meets the pavement along the back.
        m.box(6.08,3.05,1.05,stone,0,-3.16,-.81,{tz:.79,trim:1});
        // Continuous seawall reaches below the low-tide surface even where
        // the sampled shore falls away sharply between neighbouring segments.
        m.box(6.09,6.9,1.55,ochre,0,-7,0,{trim:1});
        m.box(6.09,.28,1.7,pale,0,-.19,0,{trim:3});
        if(near)for(let j=-2;j<=2;j++){
          m.box(.035,.04,1.66,ochre,j*1.22,.054,0);
          m.box(.13,.87,.13,"#335464",j*1.22,-1.18,.79);
        }
        for(const s of both) {
          m.cyl(.094,.081,.97,7,"#284352",s*1.52,.08,.11);
          if(near) m.cyl(.142,.127,.12,8,ochre,s*1.52,1.05,.11);
        }
        for(const y of [.58,.98]) m.box(6.05,.068,.072,"#284352",0,y,.11);
      });
    }
  }
  // The edge of the plateau round Anchor Bay, and the great slab that has come loose from it above the village.
  const cliff={measured:true,warm:true,wide:true};
  scarp([[27122,15380,0],[27140,15372,0],[27160,15377,0],[27176,15382,0],[27190,15382,0],[27206,15385,0],[27222,15391,0],[27240,15394,0],
    [27250,15397,0],[27260,15405,0],[27270,15413,0],[27284,15421,0],[27292,15427,0],[27300,15438,0],[27311,15451,0],[27317,15468,0],
    [27313,15485,0],[27309,15498,0],[27304,15510,0],[27298,15519,0],[27288,15528,0],[27278,15537,0],[27261,15545,0],[27245,15549,0],
    [27222,15553,0],[27204,15562,0],[27194,15573,0],[27188,15587,0]],20,cliff);
  scarp([[27126,15411,0],[27150,15411,0],[27164,15406,0],[27185,15410,0],[27198,15407,0],[27202,15394,0]],14,cliff);
  // A floor of boards between two points, on posts, at one height. The paint on its rails: posts, bars.
  function boards(x0,z0,x1,z1,w,y,{rails=[1],paint=["#6a4c39","#8a5a3f"],col="#7a4f43",foot=null}={}){
    const L=Math.hypot(x1-x0,z1-z0)+.3,ry=Math.atan2(z0-z1,x1-x0),X=(x0+x1)/2,Z=(z0+z1)/2;
    W3D.plat(X,Z,L,w,ry,y);
    for(const s of rails){const [u,v]=turn(0,s*(w/2-.08),ry);W3D.block(X+u,Z+v,L,.12,ry,y,y+1,false);}
    prop(X,Z,ry,(m,near)=>{
      m.box(L,.2,w,col,0,-.2,0,{trim:2});
      if(near)for(let i=0;i<L/.62;i++)m.floor(.035,w,"#4b322b",i*.62-L/2,.012,0);
      const n=Math.max(1,Math.round(L/2.8));
      for(let i=0;i<=n;i++)for(const s of both){
        const u=(i/n-.5)*(L-.3),v=s*(w/2-.15),[a,b]=turn(u,v,ry),g=Math.min(y-.3,foot??groundH(X+a,Z+b))-y;
        m.beam([u,g-.8,v],[u,rails.includes(s)?1.05:-.1,v],.09,paint[0]);
      }
      for(const s of rails){
        const v=s*(w/2-.15);
        for(const h of [.5,.98])m.box(L,.08,.07,paint[1],0,h,v);
        // Crossed laths between the posts.
        if(near)for(let i=0;i<n;i++){const a=(i/n-.5)*(L-.3),b=((i+1)/n-.5)*(L-.3);m.beam([a,.06,v],[b,.95,v],.035,paint[1]);m.beam([a,.95,v],[b,.06,v],.035,paint[1]);}
      }
    },y);
  }
  // Evergreen scrub as thick as a hedge: lentisk, carob and wild olive below the cliffs, in clumps as large as rooms.
  function maquis(x,z,rx,rz,count,seed,low=3){
    for(let i=0;i<count;i++){
      const a=hash2(seed,i)*TAU,q=Math.sqrt(hash2(i,seed+5)),px=x+Math.cos(a)*q*rx,pz=z+Math.sin(a)*q*rz,g=groundH(px,pz);
      if(LOW&&i%3===2||malta.distance(px,pz)<5||g<low||!open(px,pz,2.4)||Math.abs(groundH(px+2,pz)-groundH(px-2,pz))>5)continue;
      prop(px,pz,a,(m,near)=>{
        for(let j=0;j<(near?4:2);j++){
          const w=1.5+1.6*hash2(j,i),u=(hash2(i,j)-.5)*6.5,v=(hash2(j,i+seed)-.5)*6.5,[dx,dz]=turn(u,v,a);
          m.blob(w*1.25,w*.8,w*1.1,["#3f5130","#4d5f35","#5a6a3a","#46552f"][(i+j)%4],u,groundH(px+dx,pz+dz)-g+w*.3,v,{rough:.3,glow:6});
        }
      },undefined,undefined,3.4);
    }
  }
  // An unmade road: trodden dust with two paler ruts, which hides the asphalt the map would lay.
  function track(path,w,rgb=[214,193,150]){
    const across=[-.72,-.5,-.24,0,.24,.5,.72];
    path.forEach(([x1,z1],i)=>{
      if(!i)return;
      const [x0,z0]=path[i-1],[xa,za]=path[Math.max(0,i-2)],[xb,zb]=path[Math.min(path.length-1,i+1)];
      const side=(x,z)=>{const l=Math.hypot(x,z)||1;return [-z/l*w,x/l*w];},a=side(x1-xa,z1-za),b=side(xb-x0,zb-z0);
      const X=(x0+x1)/2,Z=(z0+z1)/2,n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/2));
      const draw=m=>{
        const k=m.n,c=across.length;
        m.room((n+1)*c,n*(c-1)*6);
        for(let j=0;j<=n;j++)across.forEach((v,e)=>{
          const t=j/n,x=lerp(x0,x1,t)+v*lerp(a[0],b[0],t),z=lerp(z0,z1,t)+v*lerp(a[1],b[1],t),rim=Math.abs(v)>.6;
          const g=(.93+.1*noise(x*.3,z*.3)+(Math.abs(v)===.24?.05:0));
          m.v(x-X,groundH(x,z)+(rim?-.12:.13),z-Z,...(rim?[214,198,152]:rgb.map(q=>q*g)),24);
          if(j&&e){const p=k+j*c+e;m.t(p-c-1,p-c,p-1);m.t(p-c,p,p-1);}
        });
      };
      W3D.put(X,Z,draw,draw,{y:0});
    });
  }
  // A day boat from Sliema or Buġibba: white, with an open deck above the saloon.
  function dayBoat(x,z,ry,L,seed){
    const w=L*.2;
    prop(x,z,ry,(m,near)=>{
      m.box(w*.9,2.2,L*.74,"#f3f1ea",0,-.9,-L*.1,{tx:1.1});
      m.box(w*.9,2.3,L*.26,"#f3f1ea",0,-.9,L*.38,{tx:.55,tz:1.25});
      m.box(w*1.01,.26,L*.76,["#1f4f7d","#a5402f","#2f7a78"][seed%3],0,.75,-L*.1);
      m.box(w*.86,2.2,L*.6,"#f7f5ef",0,1.35,-L*.12);
      m.box(w*.88,.95,L*.55,"#26343c",0,2,-L*.12);
      m.box(w,.16,L*.72,"#e9e6dc",0,3.55,-L*.1);
      m.box(w*.6,1.9,L*.1,"#f7f5ef",0,3.7,L*.16);m.box(w*.62,.8,L*.105,"#26343c",0,4.4,L*.16);
      m.box(w*.95,.12,L*.34,["#2d6ca3","#ece7d8","#c9503c"][seed%3],0,5.95,-L*.2);
      for(const e of both){
        for(let i=0;i<5;i++)m.beam([e*w*.45,3.7,L*(.04-.12*i)],[e*w*.45,i?5.95:4.7,L*(.04-.12*i)],.06,"#dfe3e2");
        for(const y of [4.2,4.65])m.box(.05,.05,L*.7,"#dfe3e2",e*w*.48,y,-L*.1);
        if(near)for(let i=0;i<6;i++)m.box(.5,.45,L*.05,"#3e6f95",e*w*.2,3.72,-L*(.02+.07*i));
      }
      m.cyl(.05,.05,3,5,"#dfe3e2",0,5.6,L*.13);
    },-.25,"z");
  }
  // One of the food trucks and huts above the landing, with its awning and counter.
  function kiosk(x,z,ry,col,seed){
    const y=Math.max(...[-1,1].map(e=>groundH(x+e*2,z)),...[-1,1].map(e=>groundH(x,z+e*2)))+.12;
    W3D.block(x,z,4.6,2.3,ry,y-1,y+2.7);
    prop(x,z,ry,(m,near)=>{
      m.box(4.5,2.3,2.1,"#f1ede2",0,.35,0);m.box(4.54,.8,2.14,col,0,.35,0);m.box(4.7,.12,2.3,"#dcd6c6",0,2.65,0);
      m.box(3,1.05,.1,"#2c3338",0,1.25,1.06);m.box(3.3,.1,.5,"#c8b08a",0,1.15,1.25);
      m.beam([-1.7,2.5,1.1],[1.7,2.5,1.1],.03,col);
      for(let i=0;i<6;i++)m.box(.6,.06,1.5,i%2?"#f5f1e6":col,(i-2.5)*.6,2.42,1.75);
      for(const e of both){m.cyl(.36,.36,.2,8,"#2e3032",e*1.4,-.02,.9);m.beam([e*1.7,0,2.4],[e*1.7,2.45,2.4],.04,"#cfd3d1");m.box(.3,1.4,.3,"#7d8b90",e*2.05,.3,-1.3);}
      if(near)for(let i=0;i<4;i++)m.box(.35,.5,.03,["#f2c84b","#e8e3d4","#d9634b","#6fa8b8"][(i+seed)%4],(i-1.5)*.7,1.9,1.12);
    },y);
  }
  // Boards laid on the ground, from point to point.
  function boardwalk(path,w,col){
    path.forEach(([x1,z1],i)=>{
      if(!i)return;
      const [x0,z0]=path[i-1],L=Math.hypot(x1-x0,z1-z0),X=(x0+x1)/2,Z=(z0+z1)/2,nx=-(z1-z0)/L*w/2,nz=(x1-x0)/L*w/2;
      prop(X,Z,0,(m,near)=>{
        const n=Math.ceil(L/(near?1:3)),k=m.n;
        m.room(2*(n+1),6*n);
        for(let j=0;j<=n;j++){
          const x=lerp(x0,x1,j/n),z=lerp(z0,z1,j/n),y=Math.max(groundH(x+nx,z+nz),groundH(x-nx,z-nz),groundH(x,z))+.07-m.y,rgb=rgbOf(col).map(v=>v*(.86+.24*hash2(j,i)));
          m.v(x-nx-X,y,z-nz-Z,...rgb,16);m.v(x+nx-X,y,z+nz-Z,...rgb,16);
          if(j){const q=k+2*j;m.t(q-2,q-1,q);m.t(q-1,q+1,q);}
        }
      },0);
    });
  }
  function anchorBay() {
    // The street of the film set, and a path up to its gate.
    boardwalk([[27139,15436.5],[27170,15438.4],[27184,15437.8],[27200,15437.7],[27211,15437.6],[27229,15436],[27246,15434.4],[27256,15436.4],[27264,15437.4]],2.7,"#80564a");
    // The bathing terrace over the water with its blue rails, the bridge to the rock and the slip for the boats.
    const blue={paint:["#2f4fa0","#dfe4ea"],col:"#7a3f3f"};
    boards(27221,15460.5,27241,15460.5,7.4,3.3,{rails:[1],...blue});
    boards(27241,15462.4,27250,15466.4,2.4,3.3,{rails:both,...blue});
    boards(27250,15466.4,27256.6,15460.6,2.4,3.3,{rails:both,...blue});
    prop(27211,15470,-1.02,m=>{m.beam([-6,5.2,-.9],[6,.4,-.9],.13,"#6a5c50");m.beam([-6,5.2,.9],[6,.4,.9],.13,"#6a5c50");const c=rgbOf("#8d8378");sheet(m,[-6,5.4,-1.2],[-6,5.4,1.2],[6,.6,1.2],[6,.6,-1.2],c,16);for(const s of both)for(const u of [-4,0,3.5])m.beam([u,-3,s],[u,3-.4*u,s],.1,"#5d5046");},0);
    for(let i=0;i<9;i++){
      const x=27223.5+i*2.05;
      prop(x,15460.4,0,(m,near)=>{
        m.box(.66,.26,1.9,"#e9e4d6",0,.08,0);m.box(.6,.07,1.8,i%2?"#4c7fb4":"#f1ead9",0,.34,0);
        if(i%2){m.cyl(.04,.04,2.5,6,"#d8d2c4",.95,0,-.6);m.cyl(.2,.07,1.5,7,"#e6dfd2",.95,1.05,-.6);}
      },3.3);
      W3D.seats(x,15460.4,3.7,0,[[0,.2,0]],true);
    }
    // The walkway along the eastern shore.
    const way=[[27277,15457],[27284,15471],[27288.5,15485],[27293.4,15502],[27286,15514],[27283,15523]];
    way.forEach(([x,z],i)=>{if(i)boards(...way[i-1],x,z,3,2.6,{rails:[1]});});
    maltaStone.groundCover(27266,15472,18,12,"#d9c596",24);
    shallows(27232,15492,5.1,.6,14);
    // The old concrete breakwater across the mouth of the bay.
    {
      const [x0,z0,x1,z1]=[27148,15527,27183,15573],L=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(z0-z1,x1-x0),X=(x0+x1)/2,Z=(z0+z1)/2;
      W3D.plat(X,Z,L,7,ry,1.5);
      prop(X,Z,ry,(m,near)=>{
        for(let i=0;i<5;i++){
          const u=(i-2)*L/5;
          m.box(L/5-.12,6.5,7,["#a59c89","#b1a893","#988f7d"][i%3],u,-6.5-.04*(i%2),0,{trim:3});
          if(near)for(let j=0;j<3;j++)m.floor(1.5+2*hash2(i,j),.9+hash2(j,i),"#8b8571",u+(hash2(i,j+4)-.5)*8,.012,(hash2(j,i+2)-.5)*5);
        }
        m.box(L,.7,.1,"#5f6247",0,-1.5,3.52);m.box(L,.7,.1,"#5f6247",0,-1.5,-3.52);
      },1.5);
    }
    for(const [x,z,ry] of [[27211,15526,.2],[27238,15503,.66],[27224,15512,-.5],[27249,15480,-.41],[27255,15477,.5],[27196,15508,1.03]])
      W3D.kit("luzzu",x,z,{ry,s:1.2,solid:false,afloat:"x"});
    for(const [x,z,k] of [[27204,15433,1.3],[27244,15445.5,1.5],[27257,15448,1.2],[27180,15434,1.1],[27268,15440,1.2],[27230,15434,1]]){
      W3D.kit("palm_a",x,z,{s:k,ry:x,solid:false});
      W3D.round(x,z,.3,4);
    }
    // Great boulders have rolled from the cliff to the western shore, the largest out on the point.
    for(let i=0;i<78;i++){
      const x=27062+i*1.95+2*hash2(i,1);
      let z=15440;
      while(z<15500 && malta.distance(x,z)>1)z+=1;
      if(z>=15500)continue;
      const out=i<24?1:.55,w=(2.4+5.4*hash2(i,4)**1.5)*(.7+.5*out),d=hash2(i,2)*9-2.5;
      z-=d;
      if(x>27204 && z>15452 || !open(x,z,w*.5))continue;
      const h=w*(.62+.4*hash2(i,9));
      boulder(x,z,i*1.7,w,h+1,w*.85,-1.2);
      prop(x,z,i*1.7,m=>crag(m,0,-1.6,0,w,h+1.6,w*.85,0,i,["#c2ad8c","#ab987b","#cfbd9c","#9b8b70"][i%4]));
    }
    // Scree and salt-tolerant bushes between the houses and below the cliff.
    for(let i=0;i<90;i++){
      const x=27126+hash2(i,5)*180,z=15388+hash2(i,8)*82;
      if(malta.distance(x,z)<2||!open(x,z,1.5)||Math.abs(z-15437)<3)continue;
      const w=1+2.2*hash2(i,6);
      if(i%3===0)boulder(x,z,hash2(i,3)*TAU,w*1.3,.8+w*.45,w,-.7);
      prop(x,z,hash2(i,3)*TAU,(m,near)=>{
        if(i%3===0)crag(m,0,-.8,0,w*1.3,.8+w*.45,w,0,i,"#c4ad88");
        for(let j=0;j<(near?4:2);j++)m.blob(w*.7,w*.46,w*.62,["#53652f","#66753a","#7d8245"][(i+j)%3],(j-1)*w*.75,.2,.5*Math.sin(j*2+i),{rough:.3,glow:6});
      });
    }
    garigue(27225,15566,46,9,46,81,["#8a8353","#737a45","#a3966a"],12);
    garigue(27200,15362,90,14,50,83,["#7d7f4c","#8f8a5e","#6c7440"],20);
  }
  function plaza() {
    // Porphyry setts laid in fans, with pale curved bands sweeping across.
    const C=[34644,15694],P=[34674,15704];                // P on the two-metre grid of the ground, so the paving fits it
    maltaStone.groundCover(...P,40,40,"#8d7b70",8);
    prop(...P,0,(m,near)=>{
      const [r,g,b]=rgbOf("#d8d3c8"),y=(x,z)=>groundH(x,z)-m.y+.075;
      for(const [d,a0,a1,off] of [[27,-.5,.75,0],[31.5,-.2,1.05,1.4],[36,-.62,.5,3],[40.5,-.05,.95,1.2],[45,-.5,.62,4],[50,-.22,.8,2],[55.5,-.45,.45,5]]){
        const n=near?26:12,k=m.n;m.room(2*n+2,n*6);
        for(let i=0;i<=n;i++){
          const a=.31+lerp(a0,a1,i/n);
          for(const w of [0,.24]){const x=C[0]+(d+w)*Math.cos(a)-off*.4,z=C[1]+(d+w)*Math.sin(a)+off;m.v(x-P[0],y(x,z),z-P[1],r,g,b,24);}
          if(i){const q=k+2*i;m.t(q-2,q,q-1);m.t(q-1,q,q+1);}
        }
      }
    });
    // Slatted benches on black frames follow the bands.
    for(const [d,a] of [[36.4,-.2],[36.4,-.09],[41,.86],[41,.96],[50.6,.12],[50.6,.2],[50.6,.72]]){
      const x=C[0]+d*Math.cos(a+.31),z=C[1]+d*Math.sin(a+.31);
      if(Math.hypot(x-34687,z-15708)<4)continue;
      W3D.mass(x,z,3.3,.6,Math.PI/2-a-.31,groundH(x,z)-1,groundH(x,z)+.51);
      W3D.seats(x,z,groundH(x,z)+.51,Math.PI/2-a-.31,[[-1,.05,0],[-.2,-.05,Math.PI],[.9,.05,0]]);
      prop(x,z,Math.PI/2-a-.31,(m,near)=>{
        for(let i=0;i<(near?5:1);i++)m.box(3.3,.07,near?.1:.6,"#6f6257",0,.44,near?(i-2)*.13:0,{trim:2});
        for(const s of both)m.box(.14,.46,.66,"#2c2e31",s*1.45,-.02,0);
      });
    }
    // A shallow round pool with a ring of upright jets, right of the doors.
    const [fx,fz]=turn(15,29,1.24),F=[C[0]+fx,C[1]+fz];
    W3D.skin(Array.from({length:32},(_,i)=>[F[0]+4.6*Math.sin(i*TAU/32),F[1]+4.6*Math.cos(i*TAU/32)]),.11);
    prop(...F,0,(m,near)=>{
      m.cyl(4.6,4.6,.12,32,"#b9b2a6",0,-.03);
      m.cyl(4.3,4.3,.13,32,"#6f97a4",0,-.02,0);
      for(let i=0;i<(near?12:6);i++){
        const a=i*TAU/(near?12:6),h=1.5+.9*hash2(i,4),x=2.7*Math.sin(a),z=2.7*Math.cos(a);
        m.cyl(.03,.09,h,5,"#e6f1f3",x,.08,z);
        if(near){m.blob(.17,.3,.17,"#eef6f7",x,h-.05,z,{rough:.5});m.cyl(.36,.3,.05,8,"#dfeef0",x,.1,z);}
      }
      m.cyl(.04,.13,3.1,6,"#eaf4f5",0,.08);
    });
    // Low planting and washingtonia palms at the foot of the arches.
    for(const s of both)for(let j=0;j<4;j++){
      const [dx,dz]=turn(s*(12+j*4.3),24.6-j*2.6,1.24),x=C[0]+dx,z=C[1]+dz;
      if(s>0&&j<2)continue;
      W3D.plat(x,z,4,2.4,1.24+s*.5,groundH(x,z)+.15);
      prop(x,z,1.24+s*.5,(m,near)=>{
        m.box(4,.2,2.4,"#5a4038",0,-.05,0);
        for(let k=0;k<(near?6:3);k++)m.blob(.7,.42,.6,k%2?"#566b37":"#74853f",(k-2.5)*.62,.32,.4*Math.sin(k*2),{rough:.33,glow:6});
      });
    }
    for(const [u,v] of [[22,30],[26,36],[-25,31],[-29,38],[29,43]]){
      const [dx,dz]=turn(u,v,1.24);
      W3D.kit("palm_a",C[0]+dx,C[1]+dz,{s:1.35+.02*Math.abs(u%7),ry:u,solid:false});
      W3D.round(C[0]+dx,C[1]+dz,.3,5);
    }
    // Slender lamp masts.
    for(const [u,v] of [[18,33],[-19,34]]){
      const [dx,dz]=turn(u,v,1.24);
      prop(C[0]+dx,C[1]+dz,1.24,(m,near)=>{
        m.cyl(.11,.07,9.5,8,"#dfe1df",0,-.1);
        for(const s of both){m.box(.8,.07,.07,"#dfe1df",s*.4,8.6,0);m.box(.42,.13,.3,"#c9cdcc",s*.8,8.52,0);m.box(.34,.03,.24,"#fff3cf",s*.8,8.49,0,{glow:NIGHT});}
      });
      W3D.round(C[0]+dx,C[1]+dz,.2,8);
      W3D.streetLamp(C[0]+dx,groundH(C[0]+dx,C[1]+dz)+8.4,C[1]+dz,{r:17});
    }
  }
  scarp([[25548,9650,11],[25528,9610,16],[25512,9566,17],[25474,9524,17],[25442,9478,14],[25404,9450,10]],44,{foot:4});
  function lagoon() {
    // White sand in the little cove, and the dust roads that come down to it from the tower.
    maltaStone.groundCover(25720,9536,12,24,"#eadbb8",24);
    track([[25984,9455],[25952,9434],[25933,9428],[25851,9421],[25814,9418],[25777,9417],[25754,9421],[25743,9425],[25725,9438],[25714,9451],[25711,9462],[25712,9472],[25717,9481],[25727,9499],[25738,9517],[25747,9536],[25746,9544],[25735,9555]],5.2);
    track([[25735,9556],[25728,9549],[25736,9537],[25722,9527],[25708,9517]],9);
    track([[25737,9463],[25746,9454],[25769,9444],[25784,9437],[25805,9426],[25827,9420]],6);
    track([[25735,9555],[25743,9575],[25746,9588],[25771,9618],[25792,9647]],4);
    track([[25737,9463],[25748,9473],[25776,9485],[25798,9489],[25820,9506],[25837,9527]],4);
    track([[25715,9588],[25723,9568],[25735,9555]],4);
    // The landing: a quay of rough concrete along the rock, where the day boats put down their gangways.
    for(const [x,z,w,ry] of [[25686,9425,17,.98],[25679,9440,15,1.35]]){
      W3D.plat(x,z,w,5,ry,1.7);
      prop(x,z,ry,(m,near)=>{m.box(w,7,5,"#b9ab8f",0,-7,0,{trim:3});if(near)for(let i=0;i<5;i++)m.floor(2,1.4,"#a2957b",(i-2)*3,.015,1.4*Math.sin(i*2));for(let i=0;i<4;i++)m.cyl(.16,.13,.5,7,"#3c4a4d",(i-1.5)*4,0,-2);},1.7);
    }
    dayBoat(25650,9441,1.75,36,0);
    dayBoat(25678,9399,.62,25,1);
    dayBoat(25669,9407,.66,19,2);
    dayBoat(25662,9470,1.62,17,1);
    dayBoat(25683,9500,2.1,12,0);
    [[25730,9524,.5,"#d8573f"],[25739,9527,.35,"#2f7f94"],[25751,9548,-1.2,"#e2b13c"],[25743,9561,-2.5,"#4b8a55"],[25729,9560,2.7,"#c94f6d"],[25727,9510,-2.2,"#e58a3a"]].forEach(([x,z,ry,c],i)=>kiosk(x,z,ry,c,i));
    // Sunbeds in the cove and up the slope behind it.
    for(let i=0;i<16;i++)parasol(25714+(i%4)*3.6+(i>>2)*.8,9516+(i>>2)*9.5+(i%4)*.8,1.7,i%2?"#c5443c":"#e4dcc8","#dfe3e2",true);
    shore(25698,9404,-.65,1.31,6,0,1.1);
    shore(25680,9468,.28,1.48,22,0,1.3);
    shallows(25645,9396,.6,9,12);
    for(let i=0;i<14;i++){
      const t=i/13;
      prop(25655-6*Math.sin(t*3),9410+t*84,0,m=>{m.cyl(.12,.2,.22,7,"#f3efe4",0,-.12);m.cyl(.2,.08,.16,7,i%3?"#f3efe4":"#e98a3a",0,.1);},SEA_Y,"x");
    }
    for(let i=0;i<11;i++)boat(25592+hash2(i,3)*44,9402+i*12.4,.3+hash2(i,8)*1.1,i%4===1,i);
    // Karst pavement: low, cracked and pitted plates with thyme in the joints.
    for(let i=0;i<70;i++){
      const x=25680+hash2(i,2)*42,z=9404+hash2(i,5)*124,d=malta.distance(x,z);
      if(d<1||Math.hypot(x-25709,z-9466)<6||!open(x,z,2)||(d<16&&Math.abs(z-9450)<22))continue;
      const w=2+3.4*hash2(i,9);
      boulder(x,z,hash2(i,7)*TAU,w,.72+.3*hash2(i,1),w*.72,-.55);
      prop(x,z,hash2(i,7)*TAU,(m,near)=>{
        rock(m,near,0,-.55,0,w,.72+.3*hash2(i,1),w*.72,0,i,["#d8c09a","#c5af8b","#e2cda8"][i%3]);
        rock(m,false,w*.55,-.5,w*.3,w*.55,.6,w*.5,.8,i+9,"#bda683");
        if(i%2===0)m.blob(.8,.34,.7,i%4?"#7c8450":"#66753a",-w*.45,.12,w*.4,{rough:.34,glow:6});
      });
    }
    // Stacks and fallen blocks stand in the shallows off both shores.
    for(const [x,z,w,h] of [[25694,9390,8,3.6],[25703,9399,6,2.4],[25690,9511,7,2.2],[25696,9524,5,1.6],[25690,9582,9,3.4],[25684,9597,7,2.6],[25552,9560,8,3.6],[25562,9580,10,4.4],[25549,9534,6,2.6]])
      prop(x,z,x,m=>{crag(m,0,-2.4,0,w,h+2.4,w*.8,0,x|0,"#c3ad88");crag(m,w*.5,-2.4,w*.3,w*.6,h*.5+2.4,w*.5,1,z|0,"#b29b77");},0);
    garigue(25758,9490,46,110,150,61,["#7a7c4a","#667040","#8f8752"],3);
    garigue(25470,9580,70,80,130,63,["#7f8450","#6c7841","#9a9058"],6);
    deck(jetties[3]);
    // Keep a clear strip down the middle of the landing for walkers.
    const [x,z,w,d,ry,y]=jetties[3];
    for(const s of both){
      const u=s*(w*.5-.12),[a,b]=turn(u,-.6,ry);
      W3D.block(x+a,z+b,.08,d-2.4,ry,y,y+1.03);
      prop(x+a,z+b,ry,(m,near)=>{
        const span=d*.5-1.2,blue="#2777ab";
        for(let i=-3;i<=3;i++)m.cyl(.042,.042,1.05,6,blue,0,0,i*span/3);
        for(const h of [.54,1.04])m.beam([0,h,-span],[0,h,span],.042,blue);
        if(near)for(let i=-3;i<=3;i++)m.box(.17,.05,.17,"#525658",0,0,i*span/3);
      },y);
    }
  }
  // Limestone caps along the two ridges that close Ramla.
  scarp([[22408,4070,74],[22424,4130,80],[22436,4190,83],[22432,4250,82],[22418,4310,78],[22400,4370,74]],70,{drop:3});
  scarp([[21742,4400,64],[21738,4350,62],[21752,4300,58],[21776,4256,48],[21800,4222,34]],60,{drop:3});
  function ramla() {
    maltaStone.groundCover(22070,4262,120,40,"#c27538",24,true);
    // Low dunes with marram and tamarisk recede behind the open sand.
    for(let i=0;i<34;i++){
      const x=21996+i*5+3*hash2(i,2),z=4277+Math.sin(i*.55)*3+hash2(i,6)*6;
      if(Math.hypot(x-22094,z-4271)<9)continue;
      const r=hash2(i,8),ry=hash2(i,4)*.6;
      // Feet follow the rounded sand in three rings.
      for(const t of [.88,.7,.45]){
        const rise=(.45+r*.7)*Math.sqrt(1-t*t)-.35;
        if(rise>.03)W3D.skin(Array.from({length:12},(_,k)=>{
          const [u,v]=turn(4.4*t*Math.sin(k*TAU/12),2.9*t*Math.cos(k*TAU/12),ry);
          return [x+u,z+v];
        }),rise);
      }
      prop(x,z,ry,(m,near)=>{
        m.blob(4.4,.45+r*.7,2.9,"#c18a52",0,-.35,0,{rough:.12,glow:7});
        for(let j=0;j<(near?4:2);j++)m.blob(1+r,.55+.4*r,.9,["#66753a","#7f874a","#5b6b36"][(i+j)%3],(hash2(i,j)-.5)*6,.25,(hash2(j,i)-.5)*3,{rough:.32,glow:6});
        if(near)for(let j=0;j<18;j++)m.tuft(hash2(i,j)*5-2.5,.05+.4*r,hash2(j,i)*2.4-1.2,.6+hash2(7,j)*.5,"#795128","#bd9749");
      });
    }
    maquis(22200,4315,90,46,110,75,5);
    maquis(21915,4320,80,50,90,76,5);
    maquis(22060,4350,110,50,90,77,3);
    garigue(22230,4300,80,60,90,71,["#5d6e35","#738043","#8b8e52"],7);
    garigue(21900,4320,80,60,70,73,["#5d6e35","#738043","#8b8e52"],7);
    prop(22086,4260,-2.97,(m,near)=>{
      for(let i=0;i<3;i++) m.box(2.9-i*.5,.2,2.9-i*.5,"#efe9da",0,i*.19-.11,0);
      m.box(1.3,1.7,1.3,"#f1ecdf",0,.4,0,{tx:.82,tz:.82});
      m.box(1.35,.2,1.35,"#f6f2e8",0,2.05,0);
      figure(m,0,2.25,0,"#f6f2e8");
      if(near) for(const s of both) m.box(.62,.42,.06,"#a59c89",0,.95,.6*s);
    });
    for(let i=0;i<3;i++)W3D.plat(22086,4260,2.9-i*.5,2.9-i*.5,-2.97,groundH(22086,4260)+.09+i*.19);
    W3D.round(22086,4260,.85,4.6);
  }
  // Ggantija: two temples side by side inside one great boundary wall. The
  // space between the chambers and the wall is packed with rubble and earth,
  // so from outside it reads as a single rounded mass. +Z faces the forecourt.
  const GG=[20785.6,5886.6,Math.PI/4];
  const ggWall=[[-19,1],[-14,-.6],[-10.4,-2],[-8.8,-2.3],null,[-5.2,-2.3],[-1,-1.7],[4,-.3],[8.5,.3],[11.6,-.2],null,[14.4,-.2],[17,.3],[19.6,.4],[22,-3.6],[22.6,-9.6],[20.6,-16],[16,-20.4],[9.4,-24.6],[2,-29],[-5,-32],[-12,-31.6],[-18.8,-27.4],[-22.4,-20],[-23,-11],[-21.8,-3.6],[-19,1]];
  const ggRooms=[[-13.2,-9,5],[-.8,-9,5],[-14.3,-20.5,5.6],[.3,-20.5,5.6],[-7,-26.4,3.9],[8.6,-7,3.5],[17.4,-7,3.5],[9.4,-14,3.3],[16.6,-14,3.3],[13,-16.9,1.9]];
  const ggAisles=[[-8.7,-5.3,-26,1],[11.7,14.3,-16.5,1]];
  function ggOpen(x,z,e=0){
    return ggRooms.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+e)||ggAisles.some(([a,b,c,d])=>x>a-e&&x<b+e&&z>c&&z<d);
  }
  function ggInside(x,z){
    let hit=false;const p=ggWall.filter(Boolean);
    for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])hit=!hit;
    return hit;
  }
  const ggTop=(x,z)=>4.9+1.5*smooth(2,-14,z)*smooth(12,-2,x)+1.1*noise(x*.13+3,z*.13);
  // Lines of stone the walker cannot cross: the outer wall and each chamber.
  function ggLines(){
    const lines=[];let run=[];
    for(const p of [...ggWall,null])if(p)run.push(p);else{if(run.length>1)lines.push({p:run,out:true});run=[];}
    for(const [x,z,r] of ggRooms){
      const n=Math.round(r*7);let arc=[];const arcs=[];
      for(let i=0;i<=n;i++){
        const a=-i/n*TAU,p=[x+r*Math.sin(a),z+r*Math.cos(a)];
        if(ggOpen(x+(r+.12)*Math.sin(a),z+(r+.12)*Math.cos(a))){if(arc.length>1)arcs.push(arc);arc=[];}else arc.push(p);
      }
      if(arc.length>1){
        // Join the ends when the first sample lies in the middle of a wall.
        if(arcs.length&&arcs[0][0][0]===x+r*Math.sin(0)&&arcs[0][0][1]===z+r)arcs[0]=[...arc,...arcs[0].slice(1)];else arcs.push(arc);
      }
      lines.push(...arcs.map(p=>({p,out:false})));
    }
    // Passage sides, wherever no chamber opens off them.
    for(const [a,b,c,d] of ggAisles)for(const [x,t] of [[a,-1],[b,1]]){
      let seg=[];
      for(let i=0;i<=Math.round((d-c)/.7);i++){
        const z=t<0?d-i*.7:c+i*.7;
        if(ggRooms.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)){if(seg.length>1)lines.push({p:seg,out:false});seg=[];}else seg.push([x,z]);
      }
      if(seg.length>1)lines.push({p:seg,out:false});
    }
    return lines;
  }
  const coralline=["#b3aa98","#c6b99f","#a69c88","#d3c4a5","#bdae92","#968d7c"];
  // Rough blocks in courses. Each has its own bulge, tilt and tone, with a
  // dark open joint around it. The faces look towards the right of the path.
  function cyclopean(m,near,path,foot,head,size,seed,lean=0){
    const run=[0];
    for(let i=1;i<path.length;i++)run.push(run[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    const L=run[run.length-1];
    // A dark core shows in the open joints and at the broken top.
    path.forEach(([x,z],i)=>{
      const [a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(path.length-1,i+1)],l=Math.hypot(c-a,d-b)||1,y=foot(x,z),h=head(x,z);
      const nx=-(d-b)/l,nz=(c-a)/l;
      m.room(2,i?6:0);
      const k=m.v(x-nx*.12,y-.8,z-nz*.12,74,66,54,7);m.v(x-nx*(.12+lean*h),y+h-.15,z-nz*(.12+lean*h),104,95,79,7);
      if(i){m.t(k-2,k,k+1);m.t(k-2,k+1,k-1);}
    });
    const at=s=>{let i=1;while(i<run.length-1&&s>run[i])i++;const u=(s-run[i-1])/(run[i]-run[i-1]||1),a=path[i-1],b=path[i],l=run[i]-run[i-1]||1;return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),-(b[1]-a[1])/l,(b[0]-a[0])/l];};
    const grow=near?1:1.45;
    for(let j=0,y=0;j<14&&y<9;j++){
      const ch=(j?size*(.55+.35*hash2(seed,j)):size*1.7)*grow;
      for(let s=0,i=0;s<L-.05;i++){
        const r=hash2(seed+i,j*7+3);let e=s+size*grow*(j?.65+1.1*r:.8+1.5*r);
        if(L-e<size*.55)e=L;                                   // no slivers at the end of a run
        const mid=at((s+e)/2);
        const base=foot(mid[0],mid[1]),limit=head(mid[0],mid[1]);
        if(y<limit){
          const h=Math.min(ch,limit-y+.5*r)*(.96+.1*hash2(i,seed+j)),bulge=(.16+.3*hash2(j,i+seed))*Math.min(1.5,size),k=m.n;
          const rgb=rgbOf(coralline[Math.floor(hash2(i*3+seed,j)*coralline.length)]).map(v=>v*(.86+.2*r)*(near?1:.88));
          m.room(8,30);
          [[s,y],[e,y],[e,y+h],[s,y+h]].forEach(([t,v])=>{const [x,z,nx,nz]=at(t),o=-lean*v;m.v(x+nx*o,base+v-(j?0:.7),z+nz*o,...rgb.map(c=>c*.5),7);});
          const q=.13*Math.min(e-s,h);
          [[s+q,y+q],[e-q,y+q],[e-q*1.3,y+h-q],[s+q*1.2,y+h-q*1.1]].forEach(([t,v],c)=>{const w=hash2(i*5+c,j+seed)-.5,[x,z,nx,nz]=at(clamp(t+w*q,s,e)),o=bulge*(1+w)-lean*v;m.v(x+nx*o,base+v+w*q-(j?0:.7*(c<2)),z+nz*o,...rgb.map(g=>g*(1+w*.16)),7);});
          for(let c=0;c<4;c++){const d=(c+1)%4;m.t(k+c,k+d,k+4+d);m.t(k+c,k+4+d,k+4+c);}
          m.t(k+4,k+5,k+6);m.t(k+4,k+6,k+7);
        }
        s=e;
      }
      y+=ch;
    }
  }
  function temples() {
    const [X,Z,ry]=GG,Y=groundH(X,Z);
    const world=(x,z)=>{const [u,v]=turn(x,z,ry);return [X+u,Z+v];};
    const ground=(x,z)=>groundH(...world(x,z))-Y;
    const [cx,cz]=world(0,-13);
    maltaStone.groundCover(cx-4,cz+4,60,60,"#837d50",7);
    const lines=ggLines();
    for(const {p,out} of lines)for(let i=1;i<p.length;i++){
      const [a,b]=p[i-1],[c,d]=p[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/3));
      for(let k=0;k<n;k++){
        const u=(k+.5)/n,s=out?-.5:-.75,x=lerp(a,c,u)-(d-b)/l*s,z=lerp(b,d,u)+(c-a)/l*s,[wx,wz]=world(x,z);
        W3D.block(wx,wz,l/n+.3,out?1.5:1.2,ry-Math.atan2(d-b,c-a),groundH(wx,wz)-1,groundH(wx,wz)+5);
      }
    }
    const draw=(m,near)=>{
      // The packed fill between the walls.
      const g=near?1.15:2.6,cols=Math.ceil(47/g),rows=Math.ceil(35/g),[r,gg,b]=rgbOf("#a89a7c"),grass=rgbOf("#8b8a55");
      const pick=(i,j)=>[-23.6+i*g,-33+j*g];
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const [x,z]=pick(i+.5,j+.5);
        if(!ggInside(x,z)||ggOpen(x,z,.1))continue;
        const k=m.n;m.room(4,6);
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
          const [a,c]=pick(i+u,j+v),t=smooth(-.1,.5,noise(a*.21,c*.21)),s=.85+.3*hash2(i+u,j+v);
          m.v(a,ground(a,c)+ggTop(a,c)-.35+.5*hash2(i+u,j+v),c,lerp(r,grass[0],t)*s,lerp(gg,grass[1],t)*s,lerp(b,grass[2],t)*s,7);
        }
        m.t(k,k+3,k+2);m.t(k,k+2,k+1);
      }
      lines.forEach(({p,out},i)=>cyclopean(m,near,p,ground,out?(x,z)=>ggTop(x,z)+.35:(x,z)=>ggTop(x,z)-.2,out?1.55:.92,i*37+5,out?.09:-.05));
      // Upright slabs taller than a person alternate along the outer face.
      lines.filter(l=>l.out).forEach(({p},q)=>{
        for(let i=1;i<p.length;i++){
          const [a,b]=p[i-1],[c,d]=p[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/3.1)),face=-Math.atan2(d-b,c-a);
          for(let k=0;k<n;k++){
            const u=(k+.5)/n,s=hash2(i*7+k,q),x=lerp(a,c,u)-(d-b)/l*.25,z=lerp(b,d,u)+(c-a)/l*.25,tall=s>.42;
            maltaStone.slab(m,near,x,ground(x,z)-.6,z,tall?1.25+s*.5:2.7,tall?3.5+1.9*s:1.9,tall?.95:1.1,face,i*13+k,coralline[(i+k)%6]);
          }
        }
      });
      // Each doorway: a threshold slab, paired uprights in the passage, lintels.
      const golden="#dcbd85";
      for(const [x,w,h,depths] of [[-7,1.7,4.6,[-.6,-2.6,-4.4,-13.6,-15.6]],[13,1.3,3.6,[.3,-1.4,-3,-10.2]]]){
        depths.forEach((z,i)=>{
          for(const s of both)maltaStone.slab(m,near,x+s*(w+.35),ground(x,z)-.5,z,.95,h+.5-(i%2)*.5,1.35,.06*s,i*5+s+30,golden);
          if(i===1)maltaStone.slab(m,near,x,ground(x,z)+h-.25,z,w*2+2.3,.75,1.5,0,i+60,"#b9ae98");
        });
        maltaStone.slab(m,near,x,ground(x,1.2)-.32,1.2,w*2+1.2,.46,2.2,0,71,"#cdbb95");
      }
      // Altar tables in the first left and inner right apses of the south temple.
      for(const [x,z,a] of [[-16.8,-9,Math.PI/2],[4.6,-20.5,-Math.PI/2],[-17.9,-20.5,Math.PI/2]]){
        for(let i=-2;i<=2;i++){
          const [u,v]=turn(i*1.25,0,a),h=i%2?1.35:2.3;
          maltaStone.slab(m,near,x+u,ground(x+u,z+v)-.3,z+v,.42,h+.3,.5,a,i+80,golden);
          if(i%2&&near)maltaStone.slab(m,false,x+u,ground(x+u,z+v)+1.3,z+v,2.2,.3,.95,a,i+90,"#cbb287");
        }
      }
      if(near)for(let i=0;i<34;i++){
        const x=-25+hash2(i,4)*50,z=hash2(i,9)<.5?2+hash2(i,2)*7:-33-hash2(i,2)*4,w=.5+1.5*hash2(i,1);
        maltaStone.slab(m,false,x,ground(x,z)-.3,z,w,.35+w*.5,w*.8,i,i,coralline[i%6]);
      }
    };
    // Measured from the middle of the mass, so the whole wall gains its
    // detail at once as the player comes up the hill.
    const at=(m,near)=>{const o=[m.x+m.ox,m.y,m.z+m.oz,m.ry];m.at(X,Y,Z,ry);draw(m,near);m.at(...o);};
    W3D.put(...world(-6,-13),m=>at(m,true),m=>at(m,false),{ry,y:Y});
  }
  function build() {
    const [x,z,ry]=cathedral,y=groundH(x,z);
    for(const {w,d,top} of steps){
      const [u,v]=turn(0,d*.5,ry);
      W3D.tread(x+u,z+v,w,d,ry,y+top);
    }
    lanterns([[-11.6,17.4],[11.6,17.4],[-13,27],[13,27]].map(p=>{const [u,v]=turn(...p,ry);return [x+u,z+v];}),ry);
    const fronts=[[15883.35,4243.75,1.124,pinuSteps],[20011.2,7555.45,-3.13,xewkijaSteps]];
    for(const [X,Z,ry,list] of fronts)for(const {w,d,z,top} of list){
      const [u,v]=turn(0,z,ry);
      W3D.tread(X+u,Z+v,w,d,ry,groundH(X,Z)+top);
    }
    // The stone parapets beside the steps of the rotunda.
    for(const s of both){
      const [u,v]=turn(s*9.7,4.4,-3.13),g=groundH(20011.2,7555.45);
      W3D.mass(20011.2+u,7555.45+v,1.4,6.8,-3.13,g-1,g+1.72);
    }
    for(const {x,z,ry,n,w,z0,run,rise,step} of Object.values(flights)){
      const y=groundH(x,z);
      if(z0>15){const [u,v]=turn(0,14.2,ry);W3D.plat(x+u,z+v,2.2,3,ry,y+rise);}
      for(let i=0;i<n;i++){const [u,v]=turn(0,z0+(i+.5)*run,ry);W3D.tread(x+u,z+v,w,run+.02,ry,y+rise-i*step);}
    }
    // Taller parts that rise out of a lower mapped roof: local centre, width,
    // depth, foot and top. They stop the player and can be landed on.
    const nave=Array.from({length:9},(_,i)=>[0,-17,14*(1-i/9),28,gozoLid-1,14.48+3.2*(i+.5)/9]);
    for(const [X,Z,ry,parts] of [
      [...cathedral,[[0,-16.5,21.4,33,gozoLid-1,14.55],...nave,[-7.3,-39,6.7,6.7,gozoLid-1,21.54],[0,-1.37,9.82,3.64,14,23],[0,-1.28,5,3.87,14,24.6]]],
      [15883.35,4243.75,1.124,[[0,-14.6,13.8,22,12,21],[0,-5.4,14,4.8,12,24.6],[-.7,-42,38.4,32.2,12,21],[0,-39,14,14,21,28],[-27.6,-49.5,6.4,6.4,-1,49.8]]],
      [...xewkija,[[0,-5,22.2,10,20,22.4],[0,-6.6,8.4,8.4,22,27.6],[0,-35,21,21,20,38],[0,-35,14,14,20,50]]],
      [26215,10337,-.464,[[0,0,26.8,26.8,-3,4.1]]]
    ]){
      const y=groundH(X,Z);
      for(const [u,v,w,d,a,b] of parts){
        const [dx,dz]=turn(u,v,ry);
        W3D.block(X+dx,Z+dz,w,d,ry,y+a,y+b-.02);W3D.plat(X+dx,Z+dz,w,d,ry,y+b);
      }
    }
    // The two domes of Xewkija and their drums, as rings of [radius, top, foot].
    const cap=(r,y,rise,n)=>Array.from({length:n},(_,i)=>{
      const a=(i+.5)/n*1.36;
      return [r*Math.cos(a),y+rise*Math.sin(a)/Math.sin(1.36)];
    });
    for(const [v,rings] of [
      [-6.6,[[6.7,24],[6.1,27.4],[6.7,27.8,27.4],...cap(6.05,27.8,6,12)]],
      [-35,[[16.4,25.6],[16.8,26.4,25.6],[15.1,36.4],[16.4,37.6,36.4],[15.3,39.6],...cap(14.7,39.6,16.2,30)]]
    ]){
      const [dx,dz]=turn(0,v,xewkija[2]),y=groundH(xewkija[0],xewkija[1]);
      for(const [r,top,foot=20] of rings) W3D.round(xewkija[0]+dx,xewkija[1]+dz,r,top-foot,y+foot);
    }
    for(const [u,r] of [[6.1,.85],[-6.1,.85],[2.5,.6],[-2.5,.6]]){
      const [dx,dz]=turn(u,-.5,1.124);W3D.round(15883.35+dx,4243.75+dz,r,6);
    }
    for(const path of redWalls)for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[c,d]=path[i],[u,v]=turn((a+c)/2,(b+d)/2,redAt[2]),x=redAt[0]+u,z=redAt[1]+v,y=groundH(x,z);
      W3D.block(x,z,Math.hypot(c-a,d-b),.8,redAt[2]-Math.atan2(d-b,c-a),y-1,y+1.2);
    }
    // Large footprints share one mesh that carries no lettering, so the name
    // over the aquarium's ticket window is placed by itself.
    const board=sign("MALTA NATIONAL AQUARIUM",{w:512,h:58,bg:"#e4ecf1",fg:"#2a78a8",font:"'Zen Kaku Gothic New', Arial, sans-serif"});
    const facing=aquarium[2]+Math.PI*.3,floor=groundH(aquarium[0],aquarium[1]),[bx,bz]=turn(0,20.86,facing);
    prop(aquarium[0]+bx,aquarium[1]+bz,facing,m=>m.sign(board,6.4,.72,0,3.17,0),floor);
    // Freestanding aquarium emblem on the gravel left of the ticket desk.
    const [ex,ez]=turn(-7.1,24.8,facing),ax=aquarium[0]+ex,az=aquarium[1]+ez,base=groundH(ax,az);
    W3D.block(ax,az,3.55,.87,facing,base-.4,base+2.1);
    prop(ax,az,facing,(m,near)=>{
      const white="#f4f6f5";
      m.box(4.3,.17,1.6,"#c2bdb2",0,-.13,0,{trim:3});
      m.box(3.6,.4,.9,"#29333b",0,0,0);
      for(const s of both)m.beam([s*.94,.42,0],[0,2.83,0],.18,white);
      m.beam([-.57,1.32,0],[.59,1.32,0],.14,white);
      for(const [x,y,r] of [[.58,1.91,.45],[1.23,2.25,.32],[1.59,1.64,.22]]){
        m.blob(r,r*.4,.12,white,x,y,.23);
        for(const s of both)m.beam([x+r*.61,y,.23],[x+r*1.34,y+r*s*.38,.23],r*.14,white);
      }
      if(near)for(let i=0;i<54;i++)m.blob(.07,.05,.08,i%2?"#999b99":"#dedacf",4*hash2(i,7)-2,.05,(i%2?1:-1)*(.49+.26*hash2(i,23)));
    },base);
    // The lobby in front of the glass and the five concrete feet of the shell.
    const [lx,lz]=turn(0,19.4,facing);
    W3D.block(aquarium[0]+lx,aquarium[1]+lz,6.7,2.4,facing,floor-1,floor+3.9);
    for(let j=0;j<5;j++){
      const ry=aquarium[2]+Math.PI/2-j*TAU/5,[u,v]=turn(0,26.6,ry);
      W3D.block(aquarium[0]+u,aquarium[1]+v,3.1,3.1,ry,floor-1.5,floor+1.4,false);
    }
    for(const [x,z,r] of [[27395,13911,13],[26215,10337,19],[13789,5607,12]]){
      for(let i=0;i<24;i++){
        const a=i*TAU/24;
        if(Math.cos(a)>.63)continue;
        const d=r+hash2(x,i)*5,w=1.13+hash2(i,z)*2.81;
        boulder(x+d*Math.sin(a),z+d*Math.cos(a),a+.24,w,1.34+.17*w,2.28,-1.17);
        prop(x+d*Math.sin(a),z+d*Math.cos(a),a,(m,near)=>{
          rock(m,near,0,-1.17,0,w,1.34+.17*w,2.28,.24,i,"#bfab88");
          if(near && i%2)maltaStone.scrub(m,1.13,.16,1.12,.74,i);
        });
      }
    }
    golden();tuffieha();mellieha();paradise();ramla();xlendi();lagoon();temples();
    anchorBay();plaza();
    scarps.forEach(faces);
    for(const args of [[27408,13942,-2.75,4.66,19,8],[13764,5627,2.24,4.5,23,10],[26210,10384,3.04,2.6,26,21],
      [25709,9466,-1.94,2.75,21,12],[27591,18974,-.81,3.7,17,8],
      [20745,5902,2.45,4.8,14,6],[26451,13118,-1.93,5,10,4]])
      maltaStone.verge(...args);
  }
  return {build,prepare,roof,draw,level,bank:northernGround.bank};
})();
