// Local street furniture is rebuilt in the same batch as large buildings.
// Coordinates along the centreline are in metres, positive offsets to its right.
"use strict";
// A room can be missing from the footprint layer. Its threshold and the
// space from each fitted shop to its kerb must stay free of infill walls.
function streetAccess(cx,cz,shops=[]) {
  // Project the floor plan into the same normal/tangent frame as a shop.
  // Reserve both ends, including the approach outside the room's outline.
  const fronts=shops.slice();
  for(const room of ROOMS) {
    const {x,z,w,d,c,s}=room;
    if(Math.hypot(x-cx,z-cz)>165+w+d)continue;
    fronts.push({u:x-s*(d+4),v:z-c*(d+4),nx:s,nz:c,half:w+.6,space:2*d+8});
  }
  return (x,z,pad=0)=>{
    for(const {u,v,nx,nz,half,space} of fronts) {
      const dx=x-u,dz=z-v;
      if(Math.abs(dx*nz-dz*nx)>half+pad) continue;
      const offset=dx*nx+dz*nz;
      if(offset>=-pad && offset<=Math.max(1,space)+pad) return true;
    }
    return false;
  };
}
// A pole or a tree in the street, as something solid.
const streetPost=(x,y,z,r,h)=>({x,z,r,y0:y-.2,y1:y+h});
// What stands along the kerbs goes into `solids`. The caller makes it solid
// afterwards: a finished length of wall must not refuse the next one.
function* maltaStreetEdges(m, list, index, cx, cz, pavement, access, solids) {
  const start=m.n, cap=LOW?22500:49000, radius=LOW?95:121;
  const plazas=list.filter(f=>f.type===104);
  const lines=[], gardens=list.filter(f=>f.type===103);
  let plants=0,verges=0,brushCount=0;
  const vergeCap=LOW?10500:24200,plantCap=LOW?7500:15500;
  const medianTrees=[];
  // Guardrails, boundary walls and poles have their own budget so an open
  // road or planted parcel cannot consume the pavement mesh for a town.
  const guide=maltaGuide.filter(g=>Math.hypot(g.x-cx,g.z-cz)<190 || Math.hypot(g.tx-cx,g.tz-cz)<190);
  const protectedSite=(x,z)=>guide.some(g=>(x-g.x)**2+(z-g.z)**2<35**2 ||
    (x-g.tx)**2+(z-g.tz)**2<24**2);
  m.at(0,0,0,0);
  for(const road of list) {
    if(road.type!==100 || road.walk || road.aisle || road.val<3.3) continue;
    for(let i=1,start=0,length=0;i<road.pts.length;i++) {
      start+=length;                             // metres along the whole road
      const [x,z]=road.pts[i-1], [u,v]=road.pts[i]; length=Math.hypot(u-x,v-z);
      if(length<2) continue;
      const c=(u-x)/length,s=(v-z)/length;
      const t=clamp((cx-x)*c+(cz-z)*s,0,length);
      const dist=Math.hypot(x+t*c-cx,z+t*s-cz);
      if(dist<radius) lines.push({x,z,c,s,length,road,i,dist,t,start});
    }
  }
  // Use a single read of the material mask for verge planting. Sampling
  // individual canvas pixels along every road forces repeated GPU readbacks.
  const size=pavement.canvas.width, reach=U.uBox.value.z/2, scale=size/(2*reach);
  const ground=pavement.getImageData(0,0,size,size).data;
  function clear(x,z,r) {
    return !access(x,z,r) && !malta.roofs.get(keyOf(x,z))?.some(o=>malta.inside(o.f,x,z)) &&
      !malta.solids.get(keyOf(x,z))?.some(w=>
        Math.abs((x-w.x)*w.s+(z-w.z)*w.c)<w.d+r &&
        Math.abs((x-w.x)*w.c-(z-w.z)*w.s)<w.w+r);
  }
  function field(x,z){
    const i=Math.floor((x-cx+reach)*scale),j=Math.floor((z-cz+reach)*scale);
    const p=4*(i+size*j);
    return ground[p]<25 && ground[p+1]>210;
  }
  function vacant(x,z) {
    const i=Math.floor((x-cx+reach)*scale),j=Math.floor((z-cz+reach)*scale);
    return ground[4*(i+size*j)]<25 && !malta.roofs.get(keyOf(x,z))?.some(o=>malta.inside(o.f,x,z));
  }
  function facade(x,z,dx,dz) {
    let depth=10;
    for(const wall of malta.solids.get(keyOf(x+dx*5,z+dz*5))||[]) {
      if(wall.car || wall.r) continue;
      const dot=dx*wall.s+dz*wall.c;
      if(Math.abs(dot)<.45) continue;
      const t=((wall.x-x)*wall.s+(wall.z-z)*wall.c)/dot;
      if(t<1 || t>=depth || Math.abs((x+t*dx-wall.x)*wall.c-(z+t*dz-wall.z)*wall.s)>wall.w) continue;
      const u=x+t*dx, v=z+t*dz;
      if(wall.y1<groundH(u,v)+5.8) continue;
      const hit=malta.roofs.get(keyOf(u,v))?.some(o=>
        o.crest===wall.y1 && malta.inside(o.f,u+.2*dx,v+.2*dz));
      if(hit) depth=t;
    }
    return depth;
  }
  lines.sort((a,b)=>a.dist-b.dist);
  for(const {x,z,c,s,length,road,i,t,start:along} of lines) {
    const seed=road.id+i*317, half=road.val*.5;
    yield; // one street is one small step of a new window (malta/atlas.js)
    const ry=Math.atan2(-s,c);
    const parkingSide=hash2(road.id,i)<.5?-1:1;
    const X=(along,d)=>x+along*c-d*s, Z=(along,d)=>z+along*s+d*c;
    function Y(along,d) {
      const x=X(along,d)/STEP, z=Z(along,d)/STEP, i=Math.floor(x), j=Math.floor(z);
      const u=x-i,v=z-j,b=gridH(i+1,j),c=gridH(i,j+1);   // the diagonal of groundH
      return u+v<1 ? (1-u-v)*gridH(i,j)+u*b+v*c : (u+v-1)*gridH(i+1,j+1)+(1-v)*b+(1-u)*c;
    }
    // A box of w by thick metres around (along,d), solid from below the
    // ground to h above it. drift: how far its far end leaves the kerb line.
    function hold(along,d,w,thick,h,drift=0) {
      const y=Y(along,d), len=Math.hypot(w,drift), u=(w*c-drift*s)/len, v=(w*s+drift*c)/len;
      solids.push({x:X(along,d),z:Z(along,d),w:len/2,d:thick/2,c:u,s:-v,y0:y-.5,y1:y+h,cam:false});
    }
    // Other centre lines cut back both pavements at a crossroads, but leave
    // the opposite side of a T junction uninterrupted.
    function junction(a,d,other) {
      const p=X(a,d),q=Z(a,d);
      for(const e of index.get(keyOf(p,q))||[]) {
        if(e.road.walk || e.road.val<2.3 || e.road===other || e.road===road && e.a===x && e.b===z) continue;
        if(Math.abs(e.dx*c+e.dz*s)>.96*e.len && (e.road===road ||
          (p-e.a)*e.dx+(q-e.b)*e.dz<0 || (p-e.a-e.dx)*e.dx+(q-e.b-e.dz)*e.dz>0)) continue;
        const k=clamp(((p-e.a)*e.dx+(q-e.b)*e.dz)/(e.len*e.len),0,1);
        if((p-e.a-k*e.dx)**2+(q-e.b-k*e.dz)**2<(e.road.val*.5+.45)**2) return true;
      }
      return false;
    }
    function strip(a,b,l,r,y,h,color,trim=0,shift=0) {
      const f=m.n, rgb=rgbOf(color);
      m.room(4,6);
      for(const k of [a,b]) {
        const L=k===a?l:l+shift, R=k===a?r:r+shift;
        m.v(X(k,L),Y(k,L)+y,Z(k,L),...rgb,trim);
        m.v(X(k,R),Y(k,R)+h,Z(k,R),...rgb,trim);
      }
      if(l<r) { m.t(f,f+1,f+2); m.t(f+2,f+1,f+3); }
      else { m.t(f,f+2,f+1); m.t(f+2,f+3,f+1); }
    }
    // A cast iron lid in its frame, round or square, level with the asphalt.
    function manhole(a,d,round) {
      if(!round) {
        strip(a-.36,a+.36,d-.36,d+.36,.014,.014,"#8d887e",24);
        strip(a-.31,a+.31,d-.31,d+.31,.02,.02,"#66625b",24);
        for(const u of [-.2,.2]) strip(a+u-.035,a+u+.035,d-.02,d+.02,.025,.025,"#3a3733",24);
        return;
      }
      for(const [r,rise,color] of [[.37,.014,"#8d887e"],[.315,.02,"#66625b"],[.05,.025,"#3a3733"]]) {
        const f=m.n, rgb=rgbOf(color), n=r>.1?14:4;
        m.room(n,(n-2)*3);
        for(let k=0;k<n;k++) {
          const u=a+r*Math.cos(k*TAU/n), v=d+r*Math.sin(k*TAU/n);
          m.v(X(u,v),Y(u,v)+rise,Z(u,v),...rgb,24);
          if(k>1) m.t(f,f+k,f+k-1);
        }
      }
    }
    // Fade and break up paint along the direction of travel. Use the
    // endpoint heights of each chip so no bright stripe bridges a crest.
    function paint(a,b,l,r,color){
      const wear=hash2(seed+Math.round(l*137),a*193);
      if(wear>.72 && b-a>.63 && !LOW){
        const cut=lerp(a,b,hash2(seed,a*109)*.58+.2);
        strip(a,cut-.024,l,r,.022,.022,color,24);
        strip(cut+.025,b,l+(r-l)*.18,r,.022,.022,color,24);
      }else strip(a,b,l,r,.022,.022,color,24);
    }
    // Folded steel crash barrier. The sloping top and bottom returns catch
    // separate highlights, with a darker web between the raised shoulders.
    function rail(a,b,d,side,drift,post){
      const u=d+side*.08, v=d-side*.061;
      strip(a,b,u,v,.43,.49,"#72736f",24,drift);
      strip(a,b,v,u,.49,.575,"#b5b4a9",24,drift);
      strip(a,b,u,v,.575,.658,"#686c6a",24,drift);
      strip(a,b,v,u,.658,.733,"#c2c1b4",24,drift);
      hold((a+b)/2,d+drift/2,b-a,.18,.74,drift);
      if(post){
        const q=(a+b)*.5,r=d+.5*drift;
        m.box(.129,.79,.146,"#6d706c",X(q,r),Y(q,r)-.073,Z(q,r),{ry});
        m.box(.091,.083,.186,"#e4c98e",X(q,r),Y(q,r)+.71,Z(q,r),{ry});
      }
    }
    // Connect adjacent utility poles along the same verge only. Avoid a
    // dangling wire if a junction, an entrance or a building breaks the run.
    function overhead(side){
      const coastal=maltaSettlement(x,z)==="coastal";
      const d=side*(half+(coastal?.41:.82));
      let prev;
      const count=Math.max(1,Math.round((length-6)/22));
      for(let j=0;j<=count;j++){
        const jitter=(j===0||j===count)?0:2.41*(hash2(seed,j)-.5);
        const a=3+(length-6)*j/count+jitter, u=X(a,d),v=Z(a,d);
        if((u-cx)**2+(v-cz)**2>88**2 || protectedSite(u,v) || !clear(u,v,.49) ||
           junction(a,d) || malta.distance(u,v)<3 || paceville.inLane(u,v) || maltaStreets.ursulaLane(u,v)){
          prev=null;continue;
        }
        const y=Y(a,d), timber=coastal || hash2(road.id,11)<.39;
        const before=m.n;
        m.cyl(.103,.067,6.66,8,timber?"#735f4c":"#8a837a",u,y-.14,v);
        m.cyl(.165,.149,.45,6,"#635f54",u,y-.11,v);
        solids.push(streetPost(u,y,v,.14,6.5));
        m.box(.111,.099,.92,"#4d504d",u,y+6.08,v,{ry});
        for(const off of [-.35,0,.35]){
          const p=X(a,d+off),q=Z(a,d+off);
          m.cyl(.067,.048,.19,5,"#364044",p,y+6.16,q);
          if(prev && Math.abs(prev.y-y)<4)
            m.wire([X(prev.a,d+off),prev.y+6.31,Z(prev.a,d+off)],[p,y+6.31,q],.41+off*.24,"#2b2925",.016,LOW?4:7);
        }
        const arm=d-side*(1.15+.61*hash2(seed,j));
        m.beam([u,y+4.97,v],[X(a,arm),y+5.53,Z(a,arm)],.031,"#514d46");
        if(!LOW)m.beam([u,y+5.49,v],[X(a,arm),y+5.53,Z(a,arm)],.019,"#67635e");
        m.box(.23,.11,.57,"#656660",X(a,arm),y+5.46,Z(a,arm),{ry});
        m.box(.19,.046,.44,"#eedbb6",X(a,arm),y+5.42,Z(a,arm),{ry,glow:NIGHT});
        islandDaylight.streetLamp(X(a,arm),y+5.4,Z(a,arm));
        if(!LOW){
          m.box(.24,.46,.23,"#655e51",u,y+3.64,v,{ry});
          if(prev)m.wire([X(prev.a,d),prev.y+4.98,Z(prev.a,d)],[u,y+4.98,v],.55,"#382f29",.021,7);
        }
        prev={a,y};verges+=m.n-before;
      }
    }
    // Valletta has its cables on the walls of the houses, not on poles.
    const districtAtStart=maltaSettlement(x,z), inValletta=(x-42788)**2+(z-22322)**2<785**2;
    if(!inValletta && length>(districtAtStart==="coastal"?12:18) && half<3.6 && verges<vergeCap*.7 &&
       (road.farm || hash2(road.id,i+75)<(districtAtStart==="town"?.29:districtAtStart==="village"?.59:1)))overhead(-parkingSide);
    // Work in road coordinates so the face follows the grade. The upper
    // ring is narrower than the foot and each shoulder breaks differently.
    function fieldStone(u,d,y,w,h,depth,k){
      const colors=["#c0af95","#958874","#b3a17c","#ad987a","#bba783"];
      const [r,g,b]=rgbOf(colors[Math.floor(hash2(k,6)*colors.length)]);
      const start=m.n;
      m.room(11,45);
      for(let layer=0;layer<2;layer++)for(let j=0;j<5;j++){
        const a=(j+.14*hash2(k,j))*TAU/5;
        const radius=(layer?.64:.91)+.29*hash2(j+5*layer,k);
        const t=u+w*radius*Math.sin(a),v=d+depth*radius*Math.cos(a);
        const l=layer?.9:.54;
        m.v(X(t,v),y+h*(layer+.22*(hash2(k,j+9)-.5)),Z(t,v),r*l,g*l,b*l,7);
      }
      const top=m.v(X(u,d),y+h*1.14,Z(u,d),r,g,b,7);
      for(let j=0;j<5;j++){
        const f=start+j,n=start+(j+1)%5;
        m.t(f,n,f+5);m.t(n,n+5,f+5);m.t(top,f+5,n+5);
      }
    }
    function rubble(a,b,d,side,h,j,close) {
      const k=seed+j*61+side;
      const n=close?3+Math.floor(hash2(k,14)*2):2, w=(b-a)/n;
      for(let i=0;i<n;i++){
        const q=k+i*47, r=hash2(q,27), t=a+w*(i+.5), u=d+(r-.5)*.14;
        const y=Y(t,u)+h;
        fieldStone(t,u,y-.13,w*.72,.17+r*.14,.286,q);
        if(close){
          const t0=t+.22*w*(hash2(q,31)-.5);
          fieldStone(t0,u-side*.177,y-.42,w*.64,.24+.1*hash2(q,8),.175,q+33);
          if(r>.57)fieldStone(t0+.07,d-side*.205,y-.63,w*.51,.23,.159,q+51);
        }
      }
    }
    // The same branch cutouts as the tree canopy, clustered around low
    // woody stems. The varying patch size follows the parcel, not the kerbs.
    function brush(u,d,h,span,k,thick){
      if(brushCount++>=(LOW?82:195))return;
      const x=X(u,d),z=Z(u,d),y=Y(u,d);
      const tint=hash2(k,74)>.48?[.091,.143,.036]:[.145,.178,.059];
      const n=thick?(LOW?5:9):(LOW?3:5);
      for(let i=0;i<n;i++){
        const a=k+i*2.4,r=hash2(k,13+i),t=u+Math.sin(a)*span*r,v=d+span*.44*Math.cos(a)*r;
        const H=h*(.63+.57*hash2(k,i)),b=Y(t,v)+.17*H;
        const U=X(t,v),V=Z(t,v);
        if(i%3===0)m.beam([x,y-.05,z],[U,b+.28*H,V],.016+.011*h,"#645a3d");
        maltaCanopy.spray(U,b,V,a,.52+.86*r,H*.93,span*.59+H*.47,tint,.81+.42*r);
        if(thick)maltaCanopy.spray(U,b+.21*H,V,a+2.01,.49+.41*r,H*.61,H*.73,tint,.93+.31*r);
      }
    }
    // Small leaves and flowers grow around the top of the boundary.
    function vine(a,b,d,side,h,j){
      const k=seed+j+side, mid=(a+b)/2;
      const y=Y(mid,d)+h;
      m.blob(.71,.41,.68,"#485b35",X(mid,d),y+.11,Z(mid,d),{rough:.29,glow:6});
      const hue=hash2(k,138)>.38?"#a8325b":"#c86339";
      const n=LOW?5:11;
      for(let i=0;i<n;i++){
        const t=a+(b-a)*hash2(k,i),v=d-side*(hash2(i,k)*.51+.13);
        m.blossom(X(t,v),y+.23+.17*Math.sin(i*1.67)-.67*((t-mid)**2),Z(t,v),.24+.16*hash2(k,i+110),hue);
      }
    }
    // Service lines terminate on two actual street walls, never in mid-air.
    if(half<=3.5 && length>9) for(let a=6+7*hash2(seed,61);a<length-2;a+=24) {
      const p=X(a,0), q=Z(a,0);
      if((p-cx)**2+(q-cz)**2>87**2 || junction(a,0) || paceville.inLane(p,q) || maltaStreets.ursulaLane(p,q)) continue;
      const left=facade(p,q,s,-c), right=facade(p,q,-s,c);
      if(left>=10 || right>=10) continue;
      for(const d of [-left,right]) {
        const rx=X(a,d),rz=Z(a,d),y=Y(a,d)+5.16;
        m.box(.155,.41,.25,"#535353",rx,y,rz,{ry:Math.atan2(-s,c)});
        m.box(.206,.065,.308,"#b6ad92",rx,y+.28,rz,{ry:Math.atan2(-s,c)});
      }
      for(const [offset,sag] of [[0,.44],[.12,.59]]) {
        const A=[X(a,-left-.16),Y(a,-left)+5.27+offset,Z(a,-left-.16)];
        const B=[X(a,right+.16),Y(a,right)+5.31+offset,Z(a,right+.16)];
        m.wire(A,B,sag,"#322f2c",.016,7);
      }
    }
    // Match bays to the measured parked row. Allow for the vehicle facing
    // either way and leave unoccupied stretches clear on the opposite side.
    const occupied=new Set(),signed=new Set();
    if(half>=2.4 && half<=4)for(let a=2;a<length;a+=5){
      for(const car of malta.solids.get(keyOf(X(a,0),Z(a,0)))||[]){
        if(!car.car || Math.abs(car.c*c-car.s*s)<.985)continue;
        const u=(car.x-x)*c+(car.z-z)*s,v=(car.z-z)*c-(car.x-x)*s;
        if(u>=1 && u<=length-1 && Math.abs(Math.abs(v)-half+.96)<.54)occupied.add(Math.sign(v));
      }
    }
    const n=Math.ceil(length/1.52), step=length/n;
    for(let j=Math.max(0,Math.floor((t-radius)/step));j<Math.min(n,(t+radius)/step);j++) {
      if(m.n-start-plants-verges>=cap) return;
      const a=j*step, b=a+step, mid=(a+b)/2, p=X(mid,0),q=Z(mid,0);
      if((p-cx)**2+(q-cz)**2>radius**2 || maltaRoads.limits(p,q) || maltaStreets.ursulaLane(p,q) || paceville.inLane(p,q)) continue;
      if(Math.abs(Y(b,0)-Y(a,0))>step*.24 || malta.distance(p,q)<half+.7) continue;
      const random=hash2(seed,j);
      const district=maltaSettlement(p,q), coastal=road.gravel;
      if(coastal && !road.farm && Math.hypot(p-42739,q-22290)>7) {
        // Gravel track with broken limestone edging rather than lane paint.
        for(const side of [-1,1]) {
          const d=side*(half+.32);
          if(junction(mid,d) || hash2(seed,j+side)<.23) continue;
          for(let n=0;n<3;n++) {
            const u=a+(n+.5)*step/3;
            m.blob(.31,.13+.15*hash2(seed+n,j),.25,"#b7a386",X(u,d),Y(u,d),Z(u,d),{rough:.31,glow:7});
          }
        }
      }
      // Compare the edges of lanes rather than assuming a fixed width
      // between centrelines. A parallel access lane can share a planted
      // strip with an arterial even when their recorded directions agree.
      let pairedSide=0,pair,delta=15;
      const major=half>=4 || road.flags&32;
      if(major || !road.shoulder && !(road.flags&8))for(const side of [-1,1]){
        const probe=side*(half+2.57);
        for(const e of index.get(keyOf(X(mid,probe),Z(mid,probe)))||[]){
          if(e.road===road || e.road.walk || e.road.farm)continue;
          const tangent=(e.dx*c+e.dz*s)/e.len;
          const gap=half+e.road.val*.5;
          const opposed=major && e.road.val>=8 && tangent<-.956;
          const service=major?e.road:road;
          const trunk=major?road:e.road;
          const access=service.val<=5.4 && service.val>=3.3 && !(service.flags&8) &&
            trunk.val>=8 && trunk.flags&32 && Math.abs(tangent)>.924;
          if(!opposed && !access)continue;
          const u=((p-e.a)*e.dx+(q-e.b)*e.dz)/(e.len*e.len);
          if(u<0 || u>1)continue;
          const off=(e.b+e.dz*u-q)*c-(e.a+e.dx*u-p)*s;
          if(off*side<(access?gap+1.5:3.5) || Math.abs(off)>gap+6.5 || Math.abs(off)>=Math.abs(delta))continue;
          const centre=(off+side*(half-e.road.val*.5))*.5;
          if(!clear(X(mid,centre),Z(mid,centre),.62))continue;
          delta=off;pair=e;
        }
      }
      if(pair){
        pairedSide=Math.sign(delta);
        const other=pair.road.val*.5;
        // Build once, from the narrower road, breaking ties by record id.
        if(half<other || half===other && road.id<pair.road.id){
          const d=(delta+pairedSide*(half-other))*.5;
          const u=X(mid,d),v=Z(mid,d),h=Y(mid,d);
          const drift=(pair.dz*c-pair.dx*s)/(pair.dx*c+pair.dz*s)*step*.5;
          const left=d-drift*.5;
          const gap=Math.abs(delta)-half-other;
          // Taper the verge on curves and reserve a sightline through
          // connecting roads. No poles, trees or barriers on the crossing.
          const width=clamp(gap*.5-.14,.29,3.07);
          const room=width>.81, onJunction=junction(mid,d,pair.road) ||
            junction(a,left,pair.road) || junction(b,left+drift,pair.road);
          if(!onJunction && !floriana.clear(u,v)) {
            strip(a,b,left-width,left-width+.06,-.043,.191,"#978e7f",24,drift);
            strip(a,b,left-width+.06,left+width-.06,.191,.191,room?"#7e734b":"#b6aa91",24,drift);
            strip(a,b,left+width-.06,left+width,.191,-.043,"#978e7f",24,drift);
            for(const edge of [-1,1]){
              const edgeD=left+width*edge;
              strip(a,b,edgeD+.13*edge,edgeD+.21*edge,.022,.022,"#cbc5b7",24,drift);
              rail(a,b,edgeD-.15*edge,edge,drift,j%2===0);
            }
            if(room && !protectedSite(u,v) && plants<plantCap){
              const before=m.n;
              if(!medianTrees.some(([x,z])=>(x-u)**2+(z-v)**2<54) &&
                !junction(mid-1.5,d,pair.road) && !junction(mid+1.5,d,pair.road)){
                streetTree(u,h+.17,v,seed+j*19,5.6+random*2.54);
                medianTrees.push([u,v]);
              }
              brush(mid,d,.84+random*.59,.73,seed+j*15,true);
              plants+=m.n-before;
            }else if(!room && j%8===4 && Math.abs(delta)>7){
              m.cyl(.065,.041,5.59,8,"#666765",u,h+.16,v);
              solids.push(streetPost(u,h,v,.07,5.7));
              m.box(.16,.12,2.18,"#737475",u,h+5.67,v,{ry});
              for(const e of [-1,1])m.box(.38,.081,.66,"#efdfc6",X(mid,d+e),h+5.59,Z(mid,d+e),{ry,glow:NIGHT});
              islandDaylight.streetLamp(u,h+5.55,v,{r:14});
            }
          }
        }
      }
      const [left,right]=maltaCarriageways.span(road,i,mid/length), middle=(left+right)/2;
      if(!occupied.size && !road.shoulder && half>=3.5 && j%4===1 && !junction(mid,0))
        paint(a,b,middle-.057,middle+.057,random<.32?"#b0ada3":"#d4cdb8");
      // One lid in each stretch of 38 m, anywhere in it and off the middle.
      const part=Math.floor((along+mid)/38), lid=38*(part+.1+.8*hash2(road.id,part+61))-along;
      if(!road.farm && !coastal && lid>=a && lid<b && !junction(lid,0)) {
        const side=hash2(road.id,part)<.5?-1:1;
        manhole(lid,middle+side*Math.min(1.6,half*(.24+.3*random)),hash2(part,road.id)<.6);
      }
      for(const side of [-1,1]) {
        if(side===pairedSide)continue;
        const k=side*half;
        if(junction(mid,k) || Math.abs(Y(mid,k)-Y(mid,k+side))>.22) continue;
        // Keep shoulders clear across driveways, pavements, plazas and
        // mapped building fronts. Detect deep setbacks even if the base map
        // classifies an entire residential parcel as paved.
        const unpaved=road.farm || road.shoulder;
        const enclosed=district==="village" && half<1.99 && !unpaved && (road.flags&8);
        const verge=k+side*(half>=4?1.12:unpaved?.63:enclosed?.58:1.78);
        const gx=X(mid,verge),gz=Z(mid,verge), depth=verge+side*1.44;
        const wide=half>=4, close=(gx-cx)**2+(gz-cz)**2<(LOW?34:57)**2;
        const allowed=!floriana.clear(gx,gz) && !access(gx,gz,step*.5+.4) && !maltaDistricts.frontageZone(gx,gz) && !protectedSite(gx,gz) && malta.distance(gx,gz)>3;
        const plaza=allowed && plazas.some(p=>malta.inside(p,gx,gz) || malta.inside(p,X(mid,depth),Z(mid,depth)));
        // The northern bend of Dragunara runs clockwise around the bay.
        // Keep cars and simulated property walls off the sea walk.
        if(road.portomaso || road.esplanade) {
          const port=road.portomaso, promenade=!port && side===-1 && p>40585 && q<19376;
          const color=random<.23?"#aa8e52":"#d1ab57";
          for(const r of [.14,.304])paint(a,b,k-r*side,k-(r+.085)*side,color);
          const edge=k+side*.19, d=edge+side*(promenade?2.04:1.12);
          const paving=port?"#b7ab96":"#c3b095";
          strip(a,b,k,edge,.011,.139,"#847b70",24);
          strip(a,b,edge,d,.14,.13,paving,24);
          strip(a,a+.023,edge,d,.145,.14,"#887b69");
          if(port) {
            if(j%2===0) {
              const offset=k+(side===-1?-.21:.27);
              const u=X(mid,offset), v=Z(mid,offset), y=Y(mid,offset)+(side===-1?0:.12);
              if(clear(u,v,.14)) {
                m.cyl(.099,.077,.84,8,"#232323",u,y,v);
                solids.push(streetPost(u,y,v,.1,.9));
                for(const h of [.55,.78])m.cyl(.089,.088,.053,8,"#dad9cc",u,y+h,v);
                m.cyl(.087,.041,.074,8,"#272b31",u,y+.84,v);
              }
            }
            if(side===-1 && q>19894 && j%4===1) {
              const t=k-.39,u=X(mid,t),v=Z(mid,t),y=Y(mid,t),before=m.n;
              if(clear(u,v,.31) && !junction(mid,t)) {
                m.cyl(.56,.49,.26,14,"#c9bfa8",u,y,v);
                m.cyl(.41,.41,.024,14,"#554235",u,y+.26,v);
                maltaRoads.palm(m,u,y+.275,v,seed+j);
                solids.push(streetPost(u,y,v,.56,.27),streetPost(u,y,v,.3,3.6));
                plants+=m.n-before;
              }
            }
            if(side===-1 && q>19894 && clear(X(mid,d-1.6),Z(mid,d-1.6),.49))
              brush(mid,d-1.6,.89,.69,seed+j,true);
          } else if(promenade) {
            const pt=(t,h,r=d)=>[X(t,r),Y(t,r)+h,Z(t,r)];
            strip(a,b,d,d-.13,.14,.36,"#b8ae98",24);
            for(const h of [.34,1.19])m.beam(pt(a,h),pt(b,h),.035,h>1?"#932d31":"#21456a");
            hold(mid,d,step,.14,1.22);
            const count=LOW?3:6;
            for(let i=0;i<count;i++){
              const t=a+i*step/count;
              m.cyl(.022,.022,.85,5,"#1e476e",...pt(t,.34));
            }
            if(j%4===0) {
              m.cyl(.159,.159,1.09,9,"#ebe5d5",...pt(a,.14));
              m.cyl(.182,.094,.14,9,"#c9c4b8",...pt(a,1.23));
            }
            if(j===4 && length>13) {
              const foot=d+.33, steel="#495355";
              m.cyl(.156,.082,1.21,8,steel,...pt(mid,.13,foot));
              solids.push(streetPost(X(mid,foot),Y(mid,foot),Z(mid,foot),.15,5));
              m.cyl(.067,.047,3.66,8,steel,...pt(mid,1.34,foot));
              let prev=pt(mid,5,foot);
              for(let i=1;i<=8;i++){
                const a=i*Math.PI/8,next=pt(mid,5+.56*Math.sin(a),foot+.45*(1-Math.cos(a)));
                m.beam(prev,next,.036,steel);prev=next;
              }
              m.cyl(.31,.059,.23,12,steel,...pt(mid,4.77,foot+.9));
              m.cyl(.19,.26,.067,10,"#f3e3c8",...pt(mid,4.71,foot+.9),{glow:NIGHT});
              islandDaylight.streetLamp(...pt(mid,4.7,foot+.9));
            }
          } else if(side===1 && p>40601 && q<19365 && clear(gx,gz,.83)){
            for(let k=0;k<3;k++)
              m.box(step+.06,.23,1.45-k*.24,k===1?"#a18b69":"#c6ae87",gx,Y(mid,verge)-.13+k*.18,gz,{ry,trim:1,tx:.91,tz:.83});
            hold(mid,verge,step,1.4,.46);
            if(j%2===1)brush(mid,verge,.48,.9,seed+j,true);
          } else if(side===-1 && p<40579 && p>40541 && clear(gx,gz,.46)){
            m.box(step+.023,1.1,.52,"#bbaa90",gx,Y(mid,verge)-.19,gz,{ry,trim:1});
            hold(mid,verge,step,.52,.91);
            m.cyl(.21,.32,.41,10,"#a95532",gx,Y(mid,verge)+.91,gz);
            brush(mid,verge,.68,1.59,seed+j,true);
          }
          continue;
        }
        if(plaza && close && j%6===3 && clear(gx,gz,1.1) && !junction(mid,verge)) {
          const before=m.n, turned=ry+(side<0?Math.PI:0), choice=j%12===3?.59:.06;
          const parts=malteseStreetSolids(gx,gz,turned,seed+j,choice);
          if(parts) {
            m.at(gx,Y(mid,verge),gz,turned);
            malteseStreet(m,seed+j,choice);
            m.at(0,0,0,0);
            solids.push(...parts);
            if(j%12!==3) lanternLight(gx,Y(mid,verge),gz,turned);
          }
          verges+=m.n-before;
        }
        const green=allowed && vacant(X(mid,depth),Z(mid,depth));
        const garden=green && gardens.some(f=>malta.inside(f,gx,gz));
        // Leave the pavement and outdoor seating at the Dubliner open.
        const open=allowed && !plaza && Math.hypot(gx-40766.61,gz-20103.59)>6.7 &&
          !junction(mid,verge) && !junction(mid,depth) &&
          clear(gx,gz,.67) && clear(X(mid,depth),Z(mid,depth),.65);
        const farm=road.farm || green && field(X(mid,depth),Z(mid,depth));
        const rural=farm || !wide && (unpaved || district==="village" && green);
        const run=hash2(road.id+side,Math.floor(j/17));
        const apron=!wide && (rural ? n>14 && (j+seed)%31<2 : j%17===0 || j%17===1);
        const deep=open && !junction(mid,depth+side*1.44) &&
          clear(X(mid,depth+side*1.44),Z(mid,depth+side*1.44),1.1);
        // Check the neighbouring lengths too. Isolated 1.5 m wall stubs are
        // inappropriate where a plot abruptly narrows or a driveway opens.
        const connects=u=>u>=0 && u<=length &&
          !junction(u,verge) && clear(X(u,verge),Z(u,verge),.68);
        // Do not close pedestrian passages at their junction with a road.
        const passage=(index.get(keyOf(gx,gz))||[]).some(e=>{
          if(!e.road.walk || e.road===road)return false;
          const t=clamp(((gx-e.a)*e.dx+(gz-e.b)*e.dz)/(e.len*e.len),0,1);
          return Math.hypot(e.a+e.dx*t-gx,e.b+e.dz*t-gz)<e.road.val*.5+1.3;
        });
        // In town the houses meet the pavement: only real gardens get a wall.
        // Inside Valletta's walls there are none: only parapets above the sea.
        const city=(gx-42788)**2+(gz-22322)**2<785**2;
        const plot=city ? malta.distance(gx,gz)<22 && !vallettaWalls.near(gx,gz,7) : district==="town" ? garden || green || deep : rural || garden || wide || green || deep || run>.62;
        const boundary=open && !passage && !apron && Math.hypot(gx-42739,gz-22290)>7 && plot && !stJuliansSights.open(gx,gz) && !portomaso.open(gx,gz) && !maltaGardens.open(gx,gz) &&
          (connects(mid-step) || connects(mid+step)) &&
          !junction(a,verge) && !junction(b,verge);
        if(boundary && verges<vergeCap) {
          const before=m.n;
          const fall=Y(mid,depth)-Y(mid,k);
          const high=(enclosed || wide && (fall>.12 || pairedSide || run>.61)) &&
            connects(mid-step) && connects(mid+step);
          const villa=!high && !rural && !wide && !city && district==="town";
          const h=high?2.18+.7*run:villa?.62+.5*(run>.66):rural?.52+.16*run+.065*noise(gx*.34,gz*.34):deep?1.18+.25*run:.79+.34*run;
          const face=rural?"#978163":villa?["#dcc08c","#ead9b4","#efe6cf","#d3b27a"][Math.floor(run*39)%4]:high?"#b7a488":run>.61?"#d8c8ac":"#c0ac89";
          // Recessed foot, splayed face, projecting coping and intermittent piers.
          strip(a,b,verge-.24,verge-.21,-.19,h,face,rural?7:8);
          strip(a,b,verge-.21,verge+.21,h,h,rural?"#b7a486":"#ddceb4",24);
          strip(a,b,verge+.21,verge+.24,h,-.19,face,rural?7:8);
          const fence=(coastal || high && !enclosed) && close, low=villa && run<=.66;
          hold(mid,verge,step,.48,h+(fence?1:low?.9:.09));
          // Close both ends at stepped heights and openings in the run.
          if(close)for(const u of [a+.006,b-.006]){
            const k=m.n;
            m.room(4,12);
            for(const offset of [-.21,.21])for(const rise of [-.13,h]){
              const d=verge+offset;
              m.v(X(u,d),Y(u,d)+rise,Z(u,d),...rgbOf(face),rural?7:8);
            }
            m.t(k,k+1,k+2);m.t(k+1,k+3,k+2);
            m.t(k,k+2,k+1);m.t(k+1,k+2,k+3);
          }
          const foot=verge-side*.24;
          strip(a,b,foot-side*.16,foot,.012,.015,"#817661",24);
          if(rural) {
            rubble(a,b,verge,side,h,j,close);
            if(farm && j%18===3) {
              // Turn a field wall into the plot, stopping at any new surface.
              for(let t=0;t<7;t++) {
                const d=verge+side*(.91+t*1.8),u=X(mid,d),v=Z(mid,d);
                if(!field(u,v)||!clear(u,v,.64)||junction(mid,d))break;
                const y=Y(mid,d);
                m.box(1.86,.99,.45,"#a59172",u,y-.31,v,{ry:ry+Math.PI/2,glow:7,tz:.78});
                hold(mid,d,.45,1.86,.72);
                for(let n=-1;n<=1;n++){
                  const off=d+.61*n;
                  m.box(.64,.21+.12*hash2(t,n),.48,"#b8a181",X(mid,off),Y(mid,off)+.56,Z(mid,off),
                    {ry:ry+Math.PI/2+.24*hash2(j+t,n),tx:.71,glow:7});
                }
              }
            }
            const patch=noise(.22*gx,.22*gz),key=seed+side*167+j*31;
            if(close && patch>-.25){
              brush(mid+.43*(random-.5),foot-side*.13,.17+.39*hash2(key,16),.44+.29*random,key,false);
            }
            // Narrow land margins contain uneven, contiguous thickets with
            // gaps. Keep taller growth behind the dry stone boundary.
            const thicket=farm && half<1.96 && !(road.flags&4) && side===-1;
            if((thicket || patch>-.04 && (!farm || hash2(key,24)>.18)) && open){
              const d=verge+side*(.46+.51*random);
              const height=thicket?2.9+.51*noise(gx*.125,gz*.125):(.78+.82*run)*(1+.48*patch);
              brush(mid,d,height,.87+.44*random,key+87,true);
              if(thicket && close && j%3===0) vine(a,b,d,side,height*.56,j);
            }
          } else {
            const cap=high?"#9b8a71":"#ddcaa5";
            strip(a,b,verge-.26,verge-.25,h-.04,h+.085,cap,24);
            strip(a,b,verge-.25,verge+.25,h+.085,h+.085,cap,24);
            strip(a,b,verge+.25,verge+.26,h+.085,h-.04,cap,24);
            // Dwarf walls of the housing estates: stone balusters, an iron
            // railing or just a painted coping, between capped piers.
            if(low) {
              const y=Y(mid,verge)+h+.08, rail=run>.36, ink=run>.5?"#e9e4d6":"#2b2e2f";
              if(!rail) { m.box(step+.03,.12,.27,"#eadcb8",gx,y+.62,gz,{ry,trim:3}); if(close) for(let i=0;i<4;i++) { const u=a+step*(i+.5)/4; m.cyl(.05,.09,.31,5,"#eadcb8",X(u,verge),y,Z(u,verge),{cap:false}); m.cyl(.09,.05,.33,5,"#eadcb8",X(u,verge),y+.3,Z(u,verge),{cap:false}); } else m.box(step*.62,.62,.1,"#dccba4",gx,y,gz,{ry}); }
              else { for(const t of [.1,.78]) m.box(step+.03,.045,.045,ink,gx,y+t,gz,{ry}); if(close) for(let i=0;i<8;i++) { const u=a+step*(i+.5)/8; m.box(.022,i%2?.95:.86,.022,ink,X(u,verge),y,Z(u,verge),{ry}); } else m.box(step,.7,.02,"#a39b88",gx,y+.08,gz,{ry}); }
            }
            if(villa && j%4===2) {
              const y=Y(mid,verge); m.box(.5,h+1.05,.5,face,gx,y-.13,gz,{ry,trim:3}); m.box(.64,.13,.64,"#eadcb8",gx,y+h+.9,gz,{ry,trim:3}); m.box(.46,.2,.46,"#eadcb8",gx,y+h+1.03,gz,{ry,trim:3,tx:.3,tz:.3});
              if(close && run>.2 && run<.42) { m.cyl(.05,.05,.22,6,"#26292a",gx,y+h+1.18,gz); m.blob(.13,.15,.13,"#f4ead0",gx,y+h+1.48,gz,{rough:0,glow:NIGHT}); }
            } else if(j%4===2){
              const y=Y(mid,verge);
              m.box(.46,h+.47,.57,face,gx,y-.13,gz,{ry,trim:1});
              m.box(.57,.14,.68,run>.8?"#758479":"#d4bc98",gx,y+h+.32,gz,{ry,tx:.8,tz:.8});
            }
            if(villa && close && hash2(seed+Math.floor(j/5),side)<.72) {
              const d=verge+side*.8, tone=["#4d6b34","#5c7b3c","#456030","#66803f"][(j+seed)&3];
              for(let i=0;i<2;i++) { const u=a+step*(i+.5)/2, up=h+.25+.45*hash2(j*2+i,seed); m.blob(.62,up*.62,.5,tone,X(u,d),Y(u,d)+up*.55,Z(u,d)); }
            } else if(close && !villa && !city && !high && !wide && hash2(seed+Math.floor(j/2),side)<.51)
              vine(a,b,verge+side*.35,side,h,j);
          }
          if(fence){
            const base=h+(rural?.12:.06);
            m.box(.06,1.03,.061,"#505347",gx,Y(mid,verge)+base-.09,gz,{ry});
            for(const t of [.24,.55,.86]){
              const y=base+t;
              m.beam([X(a,verge),Y(a,verge)+y,Z(a,verge)],
                [X(b,verge),Y(b,verge)+y,Z(b,verge)],.014,"#50554b");
            }
          }
          if(!pairedSide && (wide && (fall<-.17 || run>.57) || !rural && deep && n>6 && half<=2 && fall<-.1))
            rail(a,b,k+side*.36,side,0,j%2===1);
          verges+=m.n-before;
        }
        if(!farm && plants<plantCap && open && j%6===2 && half>=2 && random>.12 && (p-cx)**2+(q-cz)**2<85**2) {
          const d=k+side*3.27, u=X(mid,d),v=Z(mid,d);
          if((city ? garden && !vallettaWalls.near(u,v,6) : green || (deep && boundary)) && clear(u,v,.95) && clear(X(mid-1.4,d),Z(mid-1.4,d),.61) && clear(X(mid+1.4,d),Z(mid+1.4,d),.61) &&
             malta.distance(u,v)>12 && !junction(mid,d) &&
             !maltaGuide.some(g=>(u-g.x)**2+(v-g.z)**2<37**2)) {
            const h=groundH(u,v), before=m.n;
            if(wide || garden || deep || hash2(j,seed+side)>.47) streetTree(u,h,v,seed+j+side);
            for(let r=-1;r<=1;r++) {
              const a=mid+r*.83, d=k+side*(2.69+hash2(seed+r,j)*1.18);
              if(!vacant(X(a,d),Z(a,d))) continue;
              brush(a,d,.49+.75*hash2(j,seed+r),.72,seed+j*7+r,true);
            }
            plants+=m.n-before;
          }
        }
        if(farm || coastal)continue;
        if(unpaved){
          if(wide)paint(a,b,k-.18*side,k-.289*side,random<.12?"#a19e93":"#d1ccbb");
          continue;
        }
        if(half<2.45 || length<11 && !wide) continue;
        if(occupied.has(side)) {
          const pole=k+side*.56;
          if(j>=2 && !signed.has(side) && close && allowed && length>26 &&
            !junction(mid,pole) && clear(X(mid,pole),Z(mid,pole),.32)) {
            const u=X(mid,pole),v=Z(mid,pole),y=Y(mid,pole);
            m.cyl(.039,.031,2.37,6,"#706c60",u,y-.08,v);
            solids.push(streetPost(u,y,v,.05,2.4));
            m.box(.49,.58,.068,"#85847d",u,y+1.88,v,{ry:ry+Math.PI/2});
            streetPlateLegend(m,u,y+2.17,v,ry+Math.PI/2,"parking");
            signed.add(side);
          }
          // The same spacing as parking(), with an open end at junctions.
          if(mid<3 || mid>length-2 || junction(mid,0)) continue;
          const end=k-2.04*side;
          for(let d=1.675+Math.ceil((a-1.675)/5.85)*5.85;d<b;d+=5.85)
            paint(d-.04,d+.04,k-.15*side,end,"#d5d0c3");
          if(j%2===0) paint(a+.06,b-.11,end,end+.078*side,random<.22?"#9d9b8f":"#c9c7b6");
        } else if(wide){
          paint(a,b,k-.18*side,k-.289*side,random<.12?"#a19e93":"#d1ccbb");
        } else if(!rural && hash2(seed,13)>.45) {
          paint(a+.009,b-.016,k-.18*side,k-.266*side,random<.24?"#a48b58":"#c89f50");
          if(hash2(road.id,19)>.81)paint(a+.009,b-.016,k-.31*side,k-.39*side,"#bf9c52");
        }
        if(j%11===4) {
          const d=k-.31*side;
          strip(mid-.35,mid+.35,d-.19,d+.19,.014,.014,"#585650");
          for(let g=-3;g<=3;g++) strip(mid+g*.084-.023,mid+g*.084+.023,d-.145,d+.145,.02,.02,"#252623");
        }
      }
    }
  }
}

// Letter strokes on the surveyed plates share the street mesh. These signs
// therefore do not need an extra texture, DOM overlay or per-sign draw call.
function streetPlateLegend(m,x,y,z,ry,label){
  const white="#ece9d9", blue="#1b5180";
  for(const a of [ry,ry+Math.PI]){
    const c=Math.cos(a),s=Math.sin(a);
    function panel(u,v,w,h,col,depth){
      m.pane(w,h,col,x+u*c+depth*s,y+v-h*.5,z-u*s+depth*c,{ry:a});
    }
    if(label==="parking"){
      panel(0,0,.48,.57,white,.044);
      panel(0,0,.443,.533,blue,.049);
      panel(-.087,0,.059,.39,white,.055);
      panel(.004,.168,.22,.055,white,.055);
      panel(.006,-.007,.21,.053,white,.055);
      panel(.11,.078,.055,.169,white,.055);
    }else if(label==="bus"){
      panel(0,0,.29,.22,blue,.05);
      panel(0,.033,.225,.098,white,.057);
      for(const side of [-1,1]){
        panel(side*.088,-.059,.047,.034,white,.057);
        panel(side*.093,-.128,.048,.058,blue,.05);
      }
      // Route tiles under the pictogram and the framed timetable on the pole.
      const inks=["#139c77","#3987ae","#414c79","#ad5038"];
      for(let i=0;i<4;i++) for(let j=0;j<2;j++)
        panel((i-1.5)*.089,-.184-j*.052,.081,.044,inks[(i+j)%4],.049);
      panel(0,-.75,.353,.51,"#505c60",.044);
      panel(0,-.75,.311,.461,white,.048);
      panel(0,-.551,.289,.032,blue,.052);
      for(let i=0;i<8;i++){
        panel(-.107,-.602-.043*i,.049,.024,inks[i%3],.052);
        panel(.034,-.602-.043*i,.193,.01,"#697273",.052);
      }
    }else{
      // STOP in block capitals on the inner red octagon.
      const bar=(u,v,w,h)=>panel(u,v,w,h,white,.072);
      for(const v of [-.076,0,.076])bar(-.178,v,.094,.021);
      bar(-.218,.038,.021,.077);bar(-.14,-.038,.021,.077);
      bar(-.059,.076,.102,.021);bar(-.059,0,.021,.156);
      for(const u of [.063,.182]){
        bar(u,.076,.085,.021);bar(u-.037,0,.021,.155);
      }
      bar(.101,0,.021,.155);bar(.063,-.076,.085,.021);
      bar(.219,.037,.021,.079);bar(.182,.005,.085,.021);
    }
  }
}

// Paint on the road: a flat shape, cut along the squares of the ground and their
// diagonals, so that it lies `up` metres over the road wherever the slope changes.
function layFlat(m,shape,up,rgb) {
  const cut=(pts,a,b,c)=>{   // the part of the shape where a*x + b*z >= c
    const out=[];
    pts.forEach((p,i)=>{
      const q=pts[(i+1)%pts.length], d=a*p[0]+b*p[1]-c, e=a*q[0]+b*q[1]-c;
      if(d>=0) out.push(p);
      if(d<0!==e<0) out.push([lerp(p[0],q[0],d/(d-e)),lerp(p[1],q[1],d/(d-e))]);
    });
    return out;
  };
  const xs=shape.map(p=>p[0]/STEP), zs=shape.map(p=>p[1]/STEP);
  for(let i=Math.floor(Math.min(...xs));i<Math.max(...xs);i++) for(let j=Math.floor(Math.min(...zs));j<Math.max(...zs);j++) {
    const cell=cut(cut(cut(cut(shape,1,0,i*STEP),-1,0,-(i+1)*STEP),0,1,j*STEP),0,-1,-(j+1)*STEP);
    for(const side of [1,-1]) {
      const part=cell.length>2 ? cut(cell,side,side,side*(i+j+1)*STEP) : cell, n=part.length, f=m.n;
      if(n<3) continue;
      m.room(n,3*n-6);
      for(const [x,z] of part) m.v(x,groundH(x,z)+up,z,...rgb,24);
      for(let k=2;k<n;k++) m.t(f,f+k,f+k-1);
    }
  }
}
// All survey data uses the same projection as the footprints. Snap crossings
// to their road tangents and keep signs on the pavement side of the kerb.
function maltaStreetFurniture(m,features,index,cx,cz,solid,access) {
  m.at(0,0,0,0);
  const start=m.n, cap=LOW?18000:36500;
  // Keep each list with its own streaming window, including while the next one builds.
  index.stops=[];
  index.zebras=[];
  const metal="#676966", stone="#baab8c", red="#ae2924";
  function nearest(x,z) {
    let gap=Infinity, edge;
    for(const {a,b,dx,dz,len,road} of index.get(keyOf(x,z))||[]) {
      if(road.val<3) continue;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1);
      const u=a+t*dx,v=b+t*dz,r=Math.hypot(x-u,z-v);
      if(r<gap) {
        gap=r;
        edge={u,v,c:dx/len,s:dz/len,half:road.val*.5,gap};
      }
    }
    return edge;
  }
  function inside(x,z) {
    return malta.roofs.get(keyOf(x,z))?.some(o=>malta.inside(o.f,x,z));
  }
  function protectedSite(x,z) {
    return floriana.clear(x,z) || maltaDistricts.frontageZone(x,z) || Math.hypot(x-40676,z-20048)<15 || maltaRoads.limits(x,z) || paceville.inLane(x,z) || maltaStreets.ursulaLane(x,z) ||
      maltaGuide.some(p=>(p.x-x)**2+(p.z-z)**2<11**2 || (p.tx-x)**2+(p.tz-z)**2<12**2);
  }
  const dist=f=>Math.max(0,cx-f.x1,f.x0-cx,cz-f.z1,f.z0-cz);
  features.sort((a,b)=>dist(a)-dist(b));
  for(const {type,pts,val,id} of features) {
    if(m.n-start>cap) break;
    if(type===110 || type===116) {
      for(let i=1;i<pts.length;i++) {
        const [x,z]=pts[i-1], [a,b]=pts[i], len=Math.hypot(a-x,b-z);
        if(len<.33) continue;
        const c=(a-x)/len, s=(b-z)/len, ry=Math.atan2(-s,c);
        const count=Math.ceil(len/(type===116?6.8:2.8)), w=len/count;
        for(let j=0;j<count;j++) {
          const u=x+(j+.5)*w*c,v=z+(j+.5)*w*s;
          if((u-cx)**2+(v-cz)**2>113**2 || inside(u,v) || protectedSite(u,v) || access(u,v,w/2+.2) || [-.5,-.2,.2,.5].some(t=>maltaStairs.near(u+c*w*t,v+s*w*t,.8)) || malta.distance(u,v)<2) continue;
          const edge=nearest(u,v);
          if(edge && edge.gap<edge.half+.36) continue;
          const y=groundH(u,v);
          if(type===116) {
            if(w>2.7) streetTree(u,y,v,id+i+j);
            continue;
          }
          const h=val || (edge?.gap < 6 ? .73 : .91);
          const slope=groundH(u+c*w*.5,v+s*w*.5)-groundH(u-c*w*.5,v-s*w*.5);
          if(Math.abs(slope)>1.3) continue;
          // Rough lower courses, separate individual coping blocks.
          const rise=Math.abs(slope)*.5;
          m.box(w+.012,h+.3+rise,.347,stone,u,y-.3-rise,v,{ry,trim:1});
          const n=Math.ceil(w/1.1);
          for(let k=0;k<n;k++) {
            const t=w*((k+.5)/n-.5);
            m.box(w/n-.012,.112,.388,hash2(id+j,k)<.5?"#d2bd99":"#cdbba1",u+c*t,y+h,v+s*t,{ry,trim:3});
          }
          solid({x:u,z:v,w:w/2,d:.174,c,s:-s,y0:y-.3-rise,y1:y+h+.112,cam:true});
        }
      }
      continue;
    }
    const [x,z]=pts[0], e=nearest(x,z);
    if(!e || protectedSite(x,z)) continue;
    const {u,v,c,s,half}=e, ry=Math.atan2(-s,c);
    if(type===112) {
      if(e.gap>1.1) continue;
      index.zebras.push({id,u,v,c,s,half});
      // A pair of striped poles and amber beacons marks the mapped crossing.
      for(const side of [-1,1]){
        const d=side*(half+.44),x=u-s*d,z=v+c*d,y=groundH(x,z),road=nearest(x,z);
        if(access(x,z,.19)||inside(x,z)||road && road.gap<road.half+.21)continue;
        for(let j=0;j<7;j++)m.cyl(.057,.057,.34,6,j%2?"#e8dfca":"#292a27",x,y+j*.34,z);
        m.blob(.157,.157,.157,"#efa335",x,y+2.5,z,{rough:0,glow:NIGHT});
        solid(streetPost(x,y,z,.06,2.4));
      }
      // Break the crossing into short stripes that follow changing grades.
      for(let d=-half+.44;d<half-.25;d+=.79) {
        for(const t of [-.72,.72]) {
          const at=(i,j)=>[u+c*(t+i)-s*(d+j),v+s*(t+i)+c*(d+j)];
          layFlat(m,[at(-.72,-.204),at(.72,-.204),at(.72,.204),at(-.72,.204)],.014,[199,196,179]);
        }
      }
      continue;
    }
    const side=(z-v)*c-(x-u)*s<0?-1:1;
    const d=side*(half+.52), X=u-s*d,Z=v+c*d;
    const near=nearest(X,Z);
    if(access(X,Z,.36) || inside(X,Z) || near && near.gap<near.half+.24) continue;
    const y=groundH(X,Z);
    if(type===115) {
      m.cyl(.227,.224,1.13,10,red,X,y,Z);
      solid(streetPost(X,y,Z,.24,1.24));
      m.cyl(.263,.203,.114,10,red,X,y+1.12,Z);
      m.cyl(.241,.238,.18,10,"#342f30",X,y,Z);
      m.box(.278,.059,.04,"#1e1c1c",X+s*-.208*side,y+.91,Z+c*-.208*side,{ry});
      continue;
    }
    m.cyl(.041,.035,2.48,7,metal,X,y-.08,Z);
    solid(streetPost(X,y,Z,.05,2.4));
    if(type===111) {
      m.box(.44,.619,.066,"#f0f0e1",X,y+1.82,Z,{ry});
      for(const [h,color] of [[2.344,"#23875c"],[2.248,"#58a252"],[1.833,"#355784"]])
        m.box(.448,.088,.071,color,X,y+h,Z,{ry});
      m.box(.32,.447,.067,"#ddd9ce",X,y+1.13,Z,{ry});
      streetPlateLegend(m,X,y+2.11,Z,ry,"bus");
      // A short strip of tactile paving parallel to the kerb, clear of driveways.
      for(let i=-2;i<=2;i++) {
        const a=X+c*i*.49+s*side*.28,b=Z+s*i*.49-c*side*.28;
        if(access(a,b,.26) || inside(a,b)) continue;
        for(let k=-1;k<=1;k++) {
          const px=a-s*k*.063,pz=b+c*k*.063;
          const top=maltaPavements.floor(px,pz,groundH(px,pz));
          m.box(.47,.015,.033,"#d7c297",px,top+.007,pz,{ry});
        }
      }
      index.stops.push({id,x:X,z:Z,dx:-side*c,dz:-side*s});
    } else {
      // Stop octagon or inverted yield triangle, white inset and metal back.
      const n=type===113?8:3;
      function plate(radius,offset,color) {
        const f=m.n;
        m.room(n,(n-2)*6);
        for(let j=0;j<n;j++) {
          const a=(j+(n===8?.5:0))*TAU/n, d=radius*Math.sin(a);
          m.v(X-s*d+c*offset,y+2.31-radius*Math.cos(a),Z+c*d+s*offset,...rgbOf(color));
          if(j>=2) {m.t(f,f+j-1,f+j);m.t(f,f+j,f+j-1);}
        }
      }
      plate(.386,0,metal);
      for(const e of [-1,1]) {
        plate(.382,e*.041,red);
        plate(n===8?.34:.27,e*.053,"#ede7d6");
        if(n===8) plate(.316,e*.065,red);
      }
      if(n===8)streetPlateLegend(m,X,y+2.31,Z,ry+Math.PI/2,"stop");
    }
  }
}
