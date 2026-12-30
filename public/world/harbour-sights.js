// All points use the local east/south metre grid, including the ramparts
// that are terrain or open space in the source building layer.
"use strict";
const harbourSights=(()=>{
  const stone="#c7ab82", pale="#ecd7ad", shade="#a4835a", dark="#423a30";
  const iron="#34383c", white="#f5eee2", blue="#486a86", sides=[-1,1];
  const key=(x,z)=>Math.round(x*10)*1000000+Math.round(z*10);
  const specials=new Map();
  const mark=(x,z,id,height)=>specials.set(key(x,z),{id,height});
  // The parade ground is a paved surface. Its outline and two slivers
  // around the barracks would otherwise read as high-rise buildings.
  for(const [x,z] of [[42019.1,21846.5],[42014.4,21827.5],[42006.6,21890.8],
    [41104.2,20565.5],[42827.2,23229.6],
    [42021.8,21864.8],[42002,21901.9]]) mark(x,z,"omit");
  // Small kiosk and terrace outlines on the Spinola quay.
  mark(40637.1,19934.4,"belvedere",8.6);
  mark(40676.8,20043.7,"omit");
  mark(40693.5,20023.8,"omit");
  mark(41099.1,20557.7,"carmel",16);
  mark(41038.6,20618.7,"ballutaBuildings",21.4);
  mark(41033.7,20642.3,"omit"); // overlapping wing across the square façade
  // The narrow outline off Balluta's western edge is the pool's return,
  // projecting over the water. It must not receive residential floors.
  mark(40982.4,20475.8,"omit");
  mark(40974.1,20482.8,"pool",3.6);
  mark(40967.4,20496.2,"pool",3.4);
  mark(40980.6,20512.2,"pool",2.2);
  mark(42012.6,21838.4,"chapel",9.8);
  // The four barrack ranges of Fort Manoel open onto the parade ground
  // through arcades. Each entry gives the two outline corners of the front.
  const loggias=new Map();
  for(const [x,z,a,b,storeys,h] of [[42021.7,21813.3,1,2,2,8.7],[41986.1,21861.6,1,2,2,8.7],
    [42046,21823.9,0,1,1,6.3],[42003.4,21893.5,2,3,1,6.3]]) {
    mark(x,z,"range",h);
    loggias.set(key(x,z),{a,b,storeys});
  }
  mark(43150.2,23044.2,"birguChapel",8);
  // Small terraces for the parade ground, entrances and waterfront squares.
  // Leave shoreline attenuation to the common terrain sampler.
  // Fort Rinella. Local +x runs from the gun towards the gate, local -z out
  // to sea. The gun stands in a round pit reached by a ramp. The ring of
  // earth, the ditch and its outer slope are part of the ground itself.
  const rinella={x:44411.1,z:22887.9,ry:-.78,yard:27.5,floor:25.6,lane:2.2};
  const curtain=[[-9,8.6],[-16,6],[-21,-5],[-15,-20],[8,-25],[24,-18],[27.4,-9.2]];
  function rinellaLevel(x,z,h) {
    const [u,v]=turn(x-rinella.x,z-rinella.z,-rinella.ry), far=Math.hypot(u-5,v+5);
    if(far>50) return h;
    const {yard,floor}=rinella, road=1-smooth(7.6,10,v), R=Math.hypot(u,v);
    let y=lerp(yard,h,Math.max(smooth(31,49,far),1-road));
    const ramp=u>0?1-smooth(2.9,4.4,Math.abs(v-rinella.lane)):0;
    y+=.95*smooth(8.6,10,R)*(1-smooth(11.4,16,R))*(1-ramp)*(1-smooth(2,7,v));
    // The curtain wall drops into a ditch on its three outer sides.
    let near=99, out=0;
    for(let i=1;i<curtain.length;i++) {
      const [a,b]=curtain[i-1],[c,d]=curtain[i],l=Math.hypot(c-a,d-b);
      const t=((u-a)*(c-a)+(v-b)*(d-b))/l/l;
      if((i===1&&t<0)||(i===curtain.length-1&&t>1)) continue;
      const q=clamp(t,0,1),dist=Math.hypot(u-a-q*(c-a),v-b-q*(d-b));
      if(dist<near) { near=dist; out=(u-a)*(d-b)-(v-b)*(c-a); }
    }
    if(out>0 && near<18) y+=(-2.3*smooth(.6,4.2,near)*(1-smooth(6,11,near))+.5*smooth(8,11,near)*(1-smooth(11,18,near)))*(1-smooth(-4,5,v));
    const pit=Math.min(floor-.35*(1-ramp)+(ramp?Math.max(0,u-7.2)*(yard-floor)/8.6*ramp:0),y);
    return lerp(pit,y,ramp?smooth(15.4,16,u)*ramp+(1-ramp)*smooth(8.3,9.6,R):smooth(8.3,9.6,R));
  }
  // Old Spinola: middle of each front, local +z facing outward.
  const boats={x:40876.8,z:20046.2,ry:-.561,w:49.6,d:6.9};
  const vault={x:40713.7,z:19961.35,ry:-2.037,w:14.7,d:5};
  const pavilion={x:40649.95,z:19938.7,ry:1.967,floor:17};
  // Outline of the pavilion: two square towers beside a concave front.
  const concave=[[-3.5,0],[-3.4,-1.55],[-2.9,-2.75],[-1.95,-3.6],[1.95,-3.6],[2.9,-2.75],[3.4,-1.55],[3.5,0]];
  const from=({x,z,ry},u,v)=>{const [a,b]=turn(u,v,ry);return [x+a,z+b];};
  function level(x,z,h) {
    if(x>44350 && x<44475 && z>22830 && z<22945) return rinellaLevel(x,z,h);
    if(x<40445 || x>43288 || z<19302 || z>23308) return h;
    if(Math.abs(x-42034)<69 && Math.abs(z-21866)<69)
      return lerp(18,h,smooth(42,69,Math.hypot(x-42034,z-21866)));
    if(Math.abs(x-43244)<38 && Math.abs(z-23117)<38)
      return lerp(6,h,smooth(18,38,Math.hypot(x-43244,z-23117)));
    if(x>43186 && x<43270 && z>22014 && z<22130) return vallettaSights.granaryLevel(x,z,h);
    if(Math.abs(x-43240)<37 && Math.abs(z-22204)<37)
      return lerp(9.8,h,smooth(21,37,Math.hypot(x-43240,z-22204)));
    // Gentle rise from Balluta Square to the southern end of the Art
    // Nouveau block. A hill sample behind it otherwise lifts the roof.
    if(x>41001 && x<41107 && z>20609 && z<20731) {
      const [u,v]=turn(x-41056.65,z-20657.4,2.007);
      const fade=smooth(0,14,Math.max(Math.abs(u)-43,-v-18,v-16,-z+20624,x-41093));
      if(fade<1) return lerp(2.83+.021*u,h,fade);
    }
    if(Math.abs(x-41111)<79 && Math.abs(z-20576)<79)
      return lerp(2.3,h,smooth(52,79,Math.hypot(x-41111,z-20576)));
    // Hold the Senglea walk and sentry box at the same terrace elevation.
    if(Math.abs(x-42844)<57 && Math.abs(z-23251)<57)
      return lerp(8,h,smooth(30,57,Math.hypot(x-42844,z-23251)));
    if(Math.abs(x-40890)<47 && Math.abs(z-19737)<47)
      return lerp(15.4,h,smooth(32,47,Math.hypot(x-40890,z-19737)));
    if(Math.abs(x-40820)<54 && Math.abs(z-19775)<73) {
      // Church Street descends gently past the garage. The shopping
      // centre steps meet a lower forecourt at the side of the podium.
      const [u,d]=turn(x-40823.6,z-19775.3,1.884);
      const fade=smooth(0,18,Math.max(-45-u,u-33,-d-11,d-13));
      if(fade<1)return lerp(16.62+.015*u-.96*smooth(1,11,-d),h,fade);
    }
    // The pavilion garden above Spinola is a small level terrace.
    if(Math.abs(x-40648)<20 && Math.abs(z-19940)<20)
      h=lerp(17,h,smooth(10.5,19,Math.hypot(x-40648,z-19940)));
    if(Math.abs(x-boats.x)<39 && Math.abs(z-boats.z)<39) {
      // A bare rock slip runs down from the boathouse doors to the sea.
      const [u,v]=turn(x-boats.x,z-boats.z,-boats.ry);
      const fade=smooth(0,7,Math.max(Math.abs(u)-26,-v-1.5));
      if(fade<1) h=lerp(2.35-.85*smooth(1.6,8,v),h,fade);
    }
    if(Math.abs(x-40668)<83 && Math.abs(z-20055)<136) {
      // The LOVE apron and the bus lane overlap in the terrain blend.
      // Hold the apron first so the lane can fade smoothly into it.
      h=lerp(2.56,h,smooth(11,20,Math.hypot(x-40675.9,z-20086.8)));
      // Triq San Ġorġ carries a level loading bay and roadside terrace.
      const [t,d]=turn(x-40660.2,z-20062,-1.171);
      const fade=smooth(0,13,Math.max(-5-t,(t-91)*.54,-d-12,d-13));
      if(fade<1) {
        const terrace=smooth(9.4,11.16,d)*(1-smooth(15.7,18,d))*(1-smooth(14.5,18,Math.abs(t-18)));
        return lerp(3.35+.042*Math.max(0,t-33)-1.85*terrace,h,fade);
      }
      return h;
    }
    if(Math.abs(x-40488)<33 && Math.abs(z-19342)<33) {
      const v=(x-40488)*.778-(z-19342)*.628;
      return lerp(1.55-.082*v,h,smooth(24,33,Math.hypot(x-40488,z-19342)));
    }
    return h;
  }
  function prepare(f) {
    if(f.type>=100) return true;
    let spot=specials.get(key(f.x0,f.z0));
    if(spot?.id==="omit") return false;
    if(!spot) {
      const x=(f.x0+f.x1)/2,z=(f.z0+f.z1)/2;
      // Preserve the surveyed perimeter of each range. Suppress modern
      // domestic frontage, penthouses and AC units inside the fort walls.
      if(Math.hypot(x-42036,z-21867)<82 ||
        Math.hypot(x-43228,z-22165)<95 ||
        (Math.hypot(x-43198,z-23059)<93 && z<23118))
        spot={id:"range",height:Math.min(f.val||6.1,8.5)};
    }
    if(spot) { f.harbour=spot.id; f.val=spot.height; }
    // The waterfront block stands behind the row of boathouses, and the
    // corner house on Triq Spinola behind the old stone vault.
    if(key(f.x0,f.z0)===key(40825.8,19994.8)) { f.pts[31]=from(boats,-boats.w/2,-boats.d);f.pts[0]=from(boats,boats.w/2,-boats.d); }
    if(key(f.x0,f.z0)===key(40699.5,19954.8)) {
      f.pts[11]=from(vault,-vault.w/2,-vault.d);f.pts[12]=from(vault,vault.w/2,-vault.d);f.pts[13]=from(vault,vault.w/2,0);
    }
    if(f.harbour==="belvedere") f.pts=[[-6.6,0],...concave,[6.6,0],[6.6,-11.2],[-6.6,-11.2]].map(q=>from(pavilion,...q));
    // Leave room for the relief of these two façades in front of the wall.
    const back=(i,ox,oz,ry,u,v)=>{const [a,b]=turn(u,v,ry);f.pts[i]=[ox+a,oz+b];};
    if(f.harbour==="ballutaBuildings") for(const s of sides) back(s>0?0:4,41056.65,20657.4,-2.007,s*42.7,-2.4);
    if(f.harbour==="carmel") for(const [i,u] of [[0,12.7],[13,-12.5],[14,-5.6],[17,7.3]]) back(i,41106,20570,-1.99,u,1.6);
    const front=loggias.get(key(f.x0,f.z0));
    if(front && !front.at) {
      // Move the shop wall back to leave a covered walk behind the piers.
      const [a,b]=[f.pts[front.a],f.pts[front.b]],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const n=[(b[1]-a[1])/len,-(b[0]-a[0])/len];
      const cx=(f.x0+f.x1)/2,cz=(f.z0+f.z1)/2,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const s=Math.sign((mid[0]-cx)*n[0]+(mid[1]-cz)*n[1]);
      Object.assign(front,{at:mid,len,ry:Math.atan2(n[0]*s,n[1]*s),out:[n[0]*s,n[1]*s]});
    }
    if(front) {
      f.loggia=front;
      for(const i of [front.a,front.b]) f.pts[i]=[f.pts[i][0]-front.out[0]*2.9,f.pts[i][1]-front.out[1]*2.9];
    }
    return true;
  }
  function put(x,z,ry,fn,y=groundH(x,z)) {
    W3D.put(x,z,m=>fn(m,true),m=>fn(m,false),{y,ry});
  }
  function flag(m,x,y,z) {
    m.cyl(.06,.045,5,7,iron,x,y,z);
    m.cyl(.084,.053,.11,8,"#d9b16e",x,y+5,z);
    // Separate edges at the colour boundary keep the two fields distinct.
    m.room(36,192);
    for(let j=0;j<2;j++) for(let i=0;i<=8;i++) {
      const u=(8*j+i)/16, k=m.n;
      for(let v=0;v<2;v++) m.v(x+u*2.25,y+3.36+1.5*v-.18*u+.07*Math.sin(u*8),
        z+(.12+u*.09)*Math.sin(10*u+v*.38),...rgbOf(j?"#b9383b":white));
      if(i) {
        m.t(k-2,k,k+1);m.t(k-2,k+1,k-1);
        m.t(k-2,k+1,k);m.t(k-2,k-1,k+1);
      }
    }
    m.box(.33,.1,.101,iron,x+.29,y+4.62,z+.115);
    m.box(.1,.33,.101,iron,x+.29,y+4.62,z+.115);
  }
  function arch(m,x,y,z,r,t,col=pale) {
    const point=i=>[x+r*Math.cos(i*Math.PI/14),y+r*Math.sin(i*Math.PI/14),z];
    for(let i=0;i<14;i++) m.beam(point(i),point(i+1),t,col);
  }
  // Four corners, counter-clockwise as seen from the front.
  function quad(m,a,b,c,d,col,tag=8) {
    const k=m.n;
    m.room(4,6);
    for(const p of [a,b,c,d]) m.v(...p,...rgbOf(col),tag);
    m.t(k,k+1,k+2);m.t(k,k+2,k+3);
  }
  // A wall from z0 to z1 with a real arched opening: face, soffit, jambs.
  function archWall(m,x0,x1,y0,y1,z0,z1,cx,r,spring,n,col=stone,inner=shade,back=false) {
    const arc=i=>[cx-r*Math.cos(i*Math.PI/n),spring+r*Math.sin(i*Math.PI/n)];
    const faces=back?[[z1,1],[z0,-1]]:[[z1,1]];
    for(const [z,s] of faces) {
      const face=(a,b,c,d)=>s>0?quad(m,[...a,z],[...b,z],[...c,z],[...d,z],col):quad(m,[...b,z],[...a,z],[...d,z],[...c,z],col);
      face([x0,y0],[cx-r,y0],[cx-r,y1],[x0,y1]);
      face([cx+r,y0],[x1,y0],[x1,y1],[cx+r,y1]);
      for(let i=0;i<n;i++) {
        const a=arc(i),b=arc(i+1);
        face(a,b,[b[0],y1],[a[0],y1]);
      }
    }
    for(let i=0;i<n;i++) {
      const a=arc(i),b=arc(i+1);
      quad(m,[...b,z1],[...a,z1],[...a,z0],[...b,z0],inner);
    }
    quad(m,[cx-r,y0,z1],[cx-r,y0,z0],[cx-r,spring,z0],[cx-r,spring,z1],inner);
    quad(m,[cx+r,y0,z0],[cx+r,y0,z1],[cx+r,spring,z1],[cx+r,spring,z0],inner);
  }
  // Raised ring following an arch, drawn as a flat band with its two edges.
  function archBand(m,cx,spring,r0,r1,z,t,n,col=pale) {
    const p=(r,i,d)=>[cx-r*Math.cos(i*Math.PI/n),spring+r*Math.sin(i*Math.PI/n),z+d];
    for(let i=0;i<n;i++) {
      quad(m,p(r0,i,t),p(r0,i+1,t),p(r1,i+1,t),p(r1,i,t),col,24);
      quad(m,p(r1,i,t),p(r1,i+1,t),p(r1,i+1,0),p(r1,i,0),col,24);
      quad(m,p(r0,i+1,t),p(r0,i,t),p(r0,i,0),p(r0,i+1,0),col,24);
    }
  }
  // Bays along the front of a barrack range. Local z=0 is the outer face.
  function loggia(m,near,{at,ry,len,storeys},top) {
    const floor=18, H=top-floor, n=Math.round(len/4.55), w=len/n, seg=near?10:5;
    m.at(at[0],floor,at[1],ry);
    const tall=storeys===2?H*.5:H, r=storeys===2?1.62:1.5;
    for(let level=0;level<storeys;level++) {
      const y=level*tall, spring=y+tall-(storeys===2?.82:1.3)-r;
      for(let i=0;i<n;i++) {
        const x=(i-(n-1)/2)*w;
        archWall(m,x-w/2,x+w/2,level?y:-3,y+tall,-.72,0,x,r,spring,seg,stone,"#b3936a",near);
        if(near) {
          archBand(m,x,spring,r,r+.27,0,.1,seg);
          for(const s of sides) m.box(w/2-r+.04,.2,.95,pale,x+s*(w/2+r)/2,spring-.2,-.36);
          m.box(w-2*r+.16,.42,.98,pale,x+w/2,y,-.36,{trim:3});
          if(level) {
            m.box(2*r,.82,.3,stone,x,y+.1,-.36,{trim:1});
            m.box(2*r,.12,.42,pale,x,y+.92,-.36);
          }
        }
        // Doors and barred windows on the wall at the back of the walk.
        const door=(i+level)%3!==1;
        m.box(door?1.25:1.1,door?2.55:1.25,.16,door?(i%2?"#5a3d2a":"#4a4438"):dark,x,y+(door?.05:1.15),-2.64,door?{trim:2}:{});
        if(near) {
          m.box(1.62,.2,.26,pale,x,y+(door?2.6:2.42),-2.6);
          for(const s of sides) m.box(.18,door?2.6:1.32,.22,pale,x+s*.72,y+(door?0:1.1),-2.61);
        }
      }
      // The sheltered back wall sees little sky.
      quad(m,[-len/2,y-(level?0:3),-2.7],[len/2,y-(level?0:3),-2.7],[len/2,y+tall,-2.7],[-len/2,y+tall,-2.7],"#947449");
      m.box(len+.24,.3,.5,pale,0,y+tall-.34,0,{trim:3});
      // The floor or roof slab above the walk.
      m.box(len,.34,2.95,"#d3bd97",0,y+tall-.36,-1.5,{trim:3});
    }
    m.box(len+.34,.2,.74,pale,0,H-.04,-.08,{trim:3});
    m.box(len+.2,.62,.44,stone,0,H+.12,-.2,{trim:1});
    m.box(len,.16,3,"#c8b28d",0,-.12,-1.5,{trim:3});
    for(const s of sides) quad(m,...(s>0?[[len/2,-3,0],[len/2,-3,-3],[len/2,H,-3],[len/2,H,0]]:[[-len/2,-3,-3],[-len/2,-3,0],[-len/2,H,0],[-len/2,H,-3]]),stone);
  }
  function fortRange(m,f,near,base,top) {
    const poly=f.pts.map(([x,z])=>new THREE.Vector2(x,z));
    const start=m.n,faces=THREE.ShapeUtils.triangulateShape(poly,[]);
    m.room(poly.length,faces.length*3);
    for(const p of poly) m.v(p.x,top,p.y,...rgbOf("#beac8f"));
    for(const [a,b,c] of faces) m.t(start+a,start+c,start+b);
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length],len=a.distanceTo(b);
      if(len<.12) continue;
      m.at((a.x+b.x)/2,top,(a.y+b.y)/2,-Math.atan2(b.y-a.y,b.x-a.x));
      m.box(len+.08,top-base+1,.35,stone,0,base-top-1,0,{trim:1});
      m.box(len+.23,.34,.59,pale,0,-.44);
      m.box(len+.15,.61,.43,stone);
      if(near && len>4 && !(f.loggia && i===f.loggia.a) && f.harbour!=="chapel" && f.harbour!=="belvedere") {
        const n=Math.floor(len/3.8);
        for(let j=0;j<n;j++) {
          const u=((j+.5)/n-.5)*len;
          m.box(.69,1.26,.39,dark,u,-3.3);
          m.box(1.01,.19,.52,pale,u,-3.47);
          m.box(.97,.18,.49,pale,u,-2.04);
        }
      }
    }
  }
  function chapel(m,near,large,h) {
    const w=large?13:7, peak=large?5.9:2.5, tower=large?8:3;
    m.box(w*1.34,h+.33,4.2,stone,0,-h-.33,.22,{trim:1});
    m.roof(1,peak,w,stone,0,0,1.98,{ry:Math.PI/2,trim:1});
    m.box(w+.17,.33,.42,pale,0,-.24,2.39);
    for(const s of sides) {
      const u=s*w*.5;
      m.box(w*.28,h+tower+.33,3.44,stone,u,-h-.33,1.53,{trim:1});
      for(const t of sides) m.box(.43,h+tower+.33,.47,pale,u+t*w*.118,-h-.33,3.19);
      m.box(w*.31,.39,3.73,pale,u,tower,1.53);
      for(const y of [-h+.35,-.42]) m.box(w*.32,.42,3.96,pale,u,y,1.53);
      m.box(w*.126,large?3:1.9,3.53,dark,u,large?4:.59,1.53);
      const sill=large?4:.59;
      m.box(w*.214,.19,.5,pale,u,sill-.14,3.29);
      if(near) {
        for(let j=0;j<(large?10:6);j++) m.box(w*.12,.084,.11,"#665744",u,sill+.13+j*.25,3.319);
        for(const t of sides) {
          m.box(.25,tower-sill,.43,pale,u+t*w*.072,sill,3.28);
          m.box(.57,.32,.62,pale,u+t*w*.094,tower-.54,3.24);
          if(large) {
            const x=u+t*1.44;
            m.cyl(.26,.17,4.4,6,stone,x,2.95,3.54);
            m.cyl(.21,.01,1.31,6,pale,x,7.35,3.54);
          }
        }
      }
      if(near) for(const y of large?[-12,-6.6]:[-5.9]) {
        m.box(w*.107,2.59,.11,dark,u,y,3.25);
        m.box(w*.157,.19,.31,pale,u,y-.17,3.32);
        arch(m,u,y+2.59,3.31,w*.056,.078);
        m.box(.075,2.59,.13,pale,u,y,3.32);
      }
      if(large) {
        m.cyl(2,.07,5.8,8,"#ab9372",u,8.39,1.53);
        for(const t of sides) m.cyl(.37,.04,1.8,6,pale,u+t*1.55,8.39,3);
        if(near) {
          for(const t of sides) {
            // Projecting clustered shafts, stepped offsets and pinnacles.
            const x=u+t*1.45;
            m.box(.68,h,.84,stone,x,-h,3.49,{tx:.72,tz:.6,trim:1});
            m.cyl(.214,.141,h+3.2,8,pale,x,-h,3.91);
            for(const y of [-13.3,-8.4,-3.09,.47,2.93]) m.box(.74,.22,.71,pale,x,y,3.69,{tx:.83,tz:.76});
            m.cyl(.325,.024,1.66,6,pale,x,3.15,3.69);
            m.beam([u+.93*t,6.91,3.51],[u,7.86,3.51],.087,pale);
          }
          m.box(.113,3.04,.24,pale,u,3.94,3.48);
          m.box(2.17,.24,.53,pale,u,3.62,3.39);
          for(let j=-2;j<=2;j++) m.box(.21,.26,.28,pale,u+.48*j,3.39,3.44);
        }
      } else m.cyl(1.16,.08,1.39,8,pale,u,3.39,1.53);
    }
    for(const s of sides) m.beam([s*w*.51,0,2.56],[0,large?5.9:2.5,2.56],.31,pale);
    m.box(.19,2,.21,iron,0,large?5.76:2.4,2.58);
    m.box(1.25,.17,.21,iron,0,large?7:3.6,2.58);
    const r=large?2.07:.92;
    // The round window sits in front of the nave wall at z=2.32.
    const rose=(a,d)=>[Math.cos(a)*d,-r-1+Math.sin(a)*d,2.61];
    const n=large?12:8;
    m.blob(r,r,.18,"#34383a",0,-r-1,2.38,{rough:0});
    for(let i=0;i<n;i++) {
      const a=TAU*i/n, b=TAU*(i+1)/n;
      m.beam(rose(a,.26*r),rose(a,r),.056,pale);
      m.beam(rose(a,.26*r),rose(b,.26*r),.059,pale);
      for(let j=0;j<2;j++) m.beam(rose(a+j*Math.PI/n,r),rose(a+(j+1)*Math.PI/n,r),.11,pale);
      if(near && large) for(const t of sides)
        m.beam(rose((a+b)/2,.91*r),rose(t===1?a:b,.59*r),.041,stone);
    }
    const spring=large?-10.5:-4.63;
    m.box(2.8,h+spring,.38,"#493529",0,-h,2.31);
    m.blob(1.4,1.4,.21,"#493529",0,spring,2.33,{rough:0});
    arch(m,0,spring,2.61,1.53,.19);
    m.box(.08,h+spring,.06,shade,0,-h,2.51);
    for(const s of sides) {
      m.cyl(.23,.2,h+spring,8,pale,s*1.56,-h,2.59);
      m.box(.64,.21,.63,pale,s*1.56,spring-.21,2.59);
      m.box(.53,.55,.59,stone,s*1.56,-h,2.59);
      if(near) {
        const height=(h+spring)/3;
        for(let j=0;j<3;j++) {
          m.box(1.09,height-.18,.067,"#674430",s*.698,-h+.095+j*height,2.524,{trim:2});
          m.box(.87,height-.39,.052,"#4f3326",s*.698,-h+.19+j*height,2.581,{trim:2});
        }
        m.blob(.063,.104,.093,"#b8945d",s*.214,1.36-h,2.67);
      }
      if(large) {
        m.box(.61,15,.67,pale,s*3.84,-15,2.41,{trim:1});
        for(const y of [-14.8,-9.04,-5.28,-.34]) m.box(.91,.33,.86,stone,s*3.84,y,2.5);
        m.cyl(.49,.02,2.54,6,pale,s*3.84,0,2.41);
        m.beam([s*2.86,spring,2.67],[0,spring+4.14,2.67],.18,pale);
        m.box(.38,h+spring,.42,pale,s*2.63,-h,2.58);
        if(near) {
          for(let j=0;j<3;j++) {
            const x=s*(1.91+j*.265),z=2.76+.118*j;
            m.cyl(.136,.122,h+spring,8,j===1?stone:pale,x,-h,z);
            m.box(.33,.26,.36,pale,x,spring-.27,z);
            m.beam([x,spring,z],[0,spring+2.61+j*.429,z],.097,j===1?stone:pale);
          }
          for(let j=0;j<5;j++) {
            const x=(.39+.75*j)*s;
            m.box(.17,4.81-Math.abs(x)*.91,.21,pale,x,.04,2.51);
          }
        }
      }
    }
    for(let j=0;j<3;j++) m.box(4.56-j*.44,.16,.42,pale,0,-h+j*.12,3.41-j*.41);
  }
  // Our Lady of Mount Carmel. Square towers turn into octagonal belfries
  // with stone spires; a steep gable stands between them over the rose and
  // a blind arcade. Gabled dormers with round windows line the nave.
  // y is measured from the eaves, sixteen metres above the square.
  function carmel(m,near) {
    const wash="#e9cd96", edge="#f0d9a8", carved="#c3a87c", roofing="#a89b86", wood="#8a552f", glass="#33414c";
    const H=16, F=2.4, seg=near?10:5;
    const line=(pts,w,col=edge)=>{for(let i=1;i<pts.length;i++) m.beam(pts[i-1],pts[i],w,col);};
    const ring=(x,y,z,q,w,col,n=near?22:12)=>line(Array.from({length:n+1},(_,i)=>[x+q*Math.cos(TAU*i/n),y+q*Math.sin(TAU*i/n),z]),w,col);
    // A filled lancet: two arcs meeting in a point.
    // Each side is an arc struck from the opposite springing point.
    const lancet=(x,y,z,w,h,col,tag=0)=>{
      const n=near?6:3,k=m.n,spring=h-w*1.732,top=[];
      for(let i=0;i<=n;i++) { const t=i/n*Math.PI/3;top.push([-w+2*w*Math.cos(t),spring+2*w*Math.sin(t)]); }
      const pts=[[-w,0],[w,0],...top,...top.slice(0,-1).reverse().map(([a,b])=>[-a,b])];
      m.room(pts.length,3*pts.length);
      for(const p of pts) m.v(x+p[0],y+p[1],z,...rgbOf(col),tag);
      for(let i=1;i<pts.length-1;i++) m.t(k,k+i,k+i+1);
      return [[-w,0],...top.map(([a,b])=>[-a,b]),...top.slice(0,-1).reverse(),[w,0]].map(([a,b])=>[x+a,y+b,z+.05]);
    };
    const pinnacle=(x,y,z,w,h)=>{
      m.box(w,h*.52,w,edge,x,y,z,{trim:3});m.box(w*1.3,.12,w*1.3,carved,x,y+h*.52,z);
      m.cyl(w*.62,.03,h*.4,near?8:5,edge,x,y+h*.56,z);if(near) m.blob(w*.22,w*.22,w*.22,edge,x,y+h*.97,z,{rough:0});
    };
    // Nave, aisles and the plain wall planes of the front.
    m.box(9.4,H+.3,2.2,wash,0,-H-.3,F-1.1,{trim:1});
    m.box(9.4,2.2,42,wash,0,0,-20,{trim:1});
    m.roof(42,4.2,10.4,roofing,0,2.2,-20,{ry:Math.PI/2,trim:3});
    for(const s of sides) {
      // Dormers: a zigzag of gables standing over the aisle roof.
      for(let j=0;j<8;j++) {
        const z=-2.6-j*5, x=s*4.72, P=(u,y,o)=>[x+s*o,y,z-s*u];
        const k=m.n;
        m.room(5,9);
        for(const p of [[-2.4,.2],[2.4,.2],[2.4,1.9],[0,5.5],[-2.4,1.9]]) m.v(...P(p[0],p[1],.5),...rgbOf(wash),8);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);m.t(k,k+3,k+4);
        for(const t of sides) {
          const a=P(t*2.5,1.75,.62),b=P(0,5.55,.62),c=[0,5.55,z],d=[0,1.75+1.6,z-s*t*2.5];
          t>0?quad(m,a,d,c,b,roofing,24):quad(m,a,b,c,d,roofing,24);
          m.beam(a,b,.17,edge);
        }
        const n=near?12:7,q=1.12;
        const kk=m.n;m.room(n+1,3*n);m.v(...P(0,2.7,.56),...rgbOf(glass),2);
        for(let i=0;i<n;i++) m.v(...P(q*Math.cos(TAU*i/n),2.7+q*Math.sin(TAU*i/n),.56),...rgbOf(glass),2);
        for(let i=0;i<n;i++) m.t(kk,kk+1+i,kk+1+(i+1)%n);
        line(Array.from({length:n+1},(_,i)=>P(1.16*Math.cos(TAU*i/n),2.7+1.16*Math.sin(TAU*i/n),.62)),.12);
        if(near) for(const a of [0,Math.PI/2]) m.beam(P(-Math.cos(a),2.7-Math.sin(a),.6),P(Math.cos(a),2.7+Math.sin(a),.6),.045,edge);
        m.box(.7,1.1,.55,edge,s*9.75,-1,z-2.5,{trim:3});
      }
      // Aisle front with its gabled door, quatrefoil and openwork parapet.
      const x=s*9.75;
      m.box(4.9,14.1,.62,wash,x,-H-.3,F-.31,{trim:1});
      m.box(5.1,.2,.9,edge,x,-2.25,F-.2,{trim:3});
      const door=lancet(x,-H+.55,F+.03,.98,4.5,wood,16);line(door,.13,edge);
      line(door.map(([a,b,c])=>[x+(a-x)*1.27,-H+.55+(b+H-.55)*1.06,c+.09]),.12,carved);
      line([[x-1.75,-H+4.05,F+.14],[x,-H+6.95,F+.14],[x+1.75,-H+4.05,F+.14]],.17);
      for(const t of sides) { m.box(.32,3.9,.34,edge,x+t*1.5,-H,F+.12,{trim:3});m.box(.46,.22,.46,carved,x+t*1.5,-H+3.9,F+.12); }
      m.blob(1.02,1.02,.06,glass,x,-H+8.35,F+.02,{rough:0});
      ring(x,-H+8.35,F+.09,1.12,.13,edge);
      for(let i=0;i<4;i++) { const a=i*Math.PI/2+Math.PI/4;ring(x+.45*Math.cos(a),-H+8.35+.45*Math.sin(a),F+.1,.43,.05,edge,near?12:7); }
      const cells=near?9:5;
      for(let i=0;i<=cells;i++) m.box(.16,.62,.22,edge,x+(i/cells-.5)*4.2,-2.05,F-.12);
      if(near) for(let i=0;i<cells;i++) ring(x+((i+.5)/cells-.5)*4.2,-1.72,F-.1,.17,.035,edge,8);
      m.box(4.9,.16,.4,edge,x,-1.45,F-.1,{trim:3});
      // Outer angle buttress carrying a pinnacle.
      const u=s*12.1;
      m.box(1.05,8.6,1.25,edge,u,-H,F-.1,{trim:1});m.box(1.2,.22,1.4,carved,u,-H+8.5,F-.1);
      m.box(.86,6.1,.95,edge,u,-H+8.7,F-.18,{trim:1});m.box(1.1,.2,1.2,carved,u,-1.3,F-.18);
      pinnacle(u,-1.1,F-.18,.72,3.4);
      // Tower shaft, clasped by stepped buttresses.
      const t=s*5.95, T=3.5, top=5.6;
      m.box(T,H+top+.3,T,wash,t,-H-.3,F-T/2+.22,{trim:1});
      for(const a of sides) {
        const b=t+a*(T/2-.3);
        m.box(.86,8.7,.62,edge,b,-H,F+.36,{trim:1});m.box(.98,.2,.78,carved,b,-H+8.6,F+.36);
        m.box(.66,H+top-8.7,.4,edge,b,-H+8.7,F+.32,{trim:1});
        m.box(.42,H+top,.66,edge,t+s*(T/2+.12),-H,F-T/2+.2+a*1.3,{trim:1});
      }
      for(const y of [-H+.02,top-.1]) m.box(T+.5,.3,T+.5,edge,t,y,F-T/2+.24,{trim:3});
      const win=lancet(t,-H+10,F+.26,.42,4.1,glass,2);line(win,.1);
      if(near) { m.box(.06,3.4,.08,edge,t,-H+10,F+.29);m.box(1,.16,.3,edge,t,-H+9.84,F+.3); }
      m.blob(.74,.74,.05,white,t,1.35,F+.27,{rough:0});ring(t,1.35,F+.34,.76,.075,carved,near?18:10);
      m.beam([t,1.35,F+.36],[t+.1,1.88,F+.36],.028,iron);m.beam([t,1.35,F+.36],[t+.3,1.2,F+.36],.034,iron);
      // Octagonal belfry: eight piers, tall open lancets, corner pinnacles.
      const cz=F-T/2+.22, R=1.72, y0=top+.2, h=6.1;
      m.cyl(1.12,1.12,h,8,"#4d4337",t,y0,cz,{cap:false});
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4, c=Math.cos(a),z=Math.sin(a), at=(u,y,o)=>[t+z*u+c*o,y,cz-c*u+z*o];
        const b=a+Math.PI/8;
        m.box(.42,h,.42,edge,t+R*Math.cos(b),y0,cz+R*Math.sin(b),{ry:-b,trim:3});
        const ap=R*Math.cos(Math.PI/8), w=R*Math.sin(Math.PI/8), g=.36, open=i%2===0;
        const wall=(u0,u1,a0,a1)=>quad(m,at(u0,a0,ap),at(u1,a0,ap),at(u1,a1,ap),at(u0,a1,ap),wash,8);
        if(open) {
          wall(-w,-g,y0,y0+h);wall(g,w,y0,y0+h);wall(-g,g,y0,y0+1.1);
          quad(m,at(0,y0+4.95,ap),at(g,y0+4.1,ap),at(g,y0+h,ap),at(0,y0+h,ap),wash,8);
          quad(m,at(-g,y0+4.1,ap),at(0,y0+4.95,ap),at(0,y0+h,ap),at(-g,y0+h,ap),wash,8);
          line([at(g,y0+1.1,ap+.05),at(g,y0+4.1,ap+.05),at(0,y0+4.95,ap+.05),at(-g,y0+4.1,ap+.05),at(-g,y0+1.1,ap+.05)],.07);
          if(near) for(let j=-1;j<=1;j++) m.beam(at(j*.2,y0+.3,ap+.04),at(j*.2,y0+1,ap+.04),.05,edge);
          if(near) m.blob(.3,.42,.3,"#6d6a55",...at(0,y0+3.4,.7),{rough:0});
        } else wall(-w,w,y0,y0+h);
        if(near) line([at(w,y0+h-.75,ap+.09),at(0,y0+h-.1,ap+.09),at(-w,y0+h-.75,ap+.09)],.07);
      }
      m.cyl(1.9,2,.3,8,edge,t,y0+h,cz);
      for(const a of sides) for(const b of sides) pinnacle(t+a*1.5,top+.2,cz+b*1.5,.5,3.7);
      m.cyl(1.86,.2,4.9,8,"#c2b192",t,y0+h+.3,cz,{glow:24});
      m.cyl(.32,.26,.3,8,edge,t,y0+h+5.1,cz);m.cyl(.16,.24,.4,8,edge,t,y0+h+5.4,cz);m.blob(.24,.34,.24,edge,t,y0+h+6.05,cz,{rough:0});
    }
    // Steep gable with a stepped, cusped edge, ending in a pinnacle.
    const g=4.25, base=1.2, apex=9.9, k=m.n;
    m.room(3,3);for(const p of [[-g,base],[g,base],[0,apex]]) m.v(p[0],p[1],F+.03,...rgbOf(wash),8);m.t(k,k+1,k+2);
    m.box(8.5,1.4,.6,wash,0,0,F-.27,{trim:1});
    m.roof(2.2,apex-base,2*g,wash,0,base,F-1.12,{ry:Math.PI/2,trim:1});
    for(const s of sides) {
      line([[s*(g+.1),base,F+.16],[0,apex+.15,F+.16]],.24);
      const n=near?8:4;
      for(let i=0;i<n;i++) {
        const u=(i+.5)/n,x=s*g*.88*(1-u),y=lerp(base+.1,apex-.75,u);
        m.box(.1,.5,.18,carved,x,y-.42,F+.1);
        if(near) m.beam([x,y,F+.12],[x-s*g*.44/n,y+.55,F+.12],.07,edge);
      }
    }
    pinnacle(0,apex-.1,F-.05,.6,2.5);
    m.box(.1,1.7,.1,iron,0,apex+2.2,F-.05);m.box(.95,.1,.1,iron,0,apex+3.15,F-.05);
    if(near) ring(0,apex+3.2,F-.05,.24,.03,iron,10);
    // Rose window, foiled like a flower.
    const ry=1.15;
    m.blob(1.42,1.42,.07,glass,0,ry,F+.04,{rough:0});
    ring(0,ry,F+.12,1.62,.17,edge,near?28:14);ring(0,ry,F+.16,1.86,.07,carved,near?28:14);
    for(let i=0;i<8;i++) { const a=i*TAU/8+TAU/16;ring(.92*Math.cos(a),ry+.92*Math.sin(a),F+.14,.36,.065,edge,near?10:6); }
    ring(0,ry,F+.15,.42,.075,edge,near?12:8);
    // Blind arcade of five lancets on slender shafts.
    for(let i=-2;i<=2;i++) {
      const x=i*1.42;
      line(lancet(x,-H+10.6,F+.03,.6,3.5,"#d9c295",24),.09);
    }
    for(let i=-3;i<3;i++) { const x=(i+.5)*1.42;m.cyl(.1,.1,2.4,near?8:5,edge,x,-H+10.6,F+.16);if(near) m.box(.3,.16,.3,edge,x,-H+13,F+.16); }
    m.box(7.7,.24,.5,edge,0,-H+10.35,F+.1,{trim:3});
    // Central portal in three receding orders beneath a steep gablet.
    const gate=lancet(0,-H+.6,F+.05,1.32,6.4,wood,16);
    for(const [q,z,c] of near?[[1,.06,edge],[1.14,.16,carved],[1.28,.26,edge]]:[[1.14,.16,edge]]) line(gate.map(([a,b,d])=>[a*q,-H+.6+(b+H-.6)*(1+(q-1)*.45),d+z]),.13,c);
    line([[-2.55,-H+7.1,F+.36],[0,-H+10.1,F+.36],[2.55,-H+7.1,F+.36]],.21);
    ring(0,-H+8.55,F+.2,.34,.07,carved,near?12:7);
    for(const s of sides) {
      m.box(.52,7,.62,edge,s*2.3,-H,F+.26,{trim:1});m.box(.74,.26,.84,carved,s*2.3,-H+6.95,F+.26);
      if(!near) continue;
      for(let j=0;j<4;j++) m.box(.86,.98,.05,"#9c6638",s*.56,-H+.8+j*1.12,F+.09,{trim:2});
      m.box(.5,.72,.1,"#e8e4d8",s*3.55,-H+1.9,F+.06);m.box(.38,.56,.04,"#4c5a55",s*3.55,-H+1.98,F+.13);
    }
    if(near) m.box(.06,5,.07,"#4c2e18",0,-H+.6,F+.1);
    m.box(25,.7,.3,edge,0,-H-.1,F+.1,{trim:1});
    for(let j=0;j<5;j++) {
      m.box(24.81,.124,4.16-j*.485,j%2?"#cdbb9c":"#dccbab",0,-H+j*.119,5.321-j*.2425,{trim:3});
    }
    m.floor(25.02,6.63,"#c3bcb2",0,-H+.071,9.49,{trim:3});
  }
  // The rear corners extend uphill. Keep the eaves tied to the front
  // elevation instead of counting the entire slope as an extra floor.
  function roof(f,base) {
    if(f.harbour==="ballutaBuildings") return base+22.42;
  }
  // The three high-arched recesses and paired green windows on the west
  // elevation of Balluta Buildings face the trees across the square.
  // Three projecting blocks, each split by a tall arched recess and crowned
  // with a small pediment. Between them the wall steps back behind deep
  // two-storey loggias. A shop terrace runs below. y=0 is the roof line.
  function ballutaBuildings(m,near,top,base) {
    m.at(41056.65,top,20657.4,-2.007);
    const h=top-base, G=-17.1, step=3.2, wall="#dcb98c", relief="#e6c99c", shadow="#a37c55", deep="#4b382a";
    const green="#2f5a4c", shutter=["#3f7d69","#9b968a","#2f5a4c","#857f74"];
    const seg=near?12:7, tri=(a,b,c,col)=>{const k=m.n;m.room(3,3);for(const p of [a,b,c]) m.v(...p,...rgbOf(col),8);m.t(k,k+1,k+2);};
    const balusters=(x,y,z,w)=>{
      m.box(w,.12,.2,relief,x,y+.78,z);
      if(near) for(let i=0,n=Math.round(w/.27);i<n;i++) m.box(.12,.78,.13,relief,x+((i+.5)/n-.5)*w,y,z);
      else m.box(w,.78,.08,shadow,x,y,z);
    };
    // Twin casements: glass, or closed louvres, in a moulded frame.
    const twin=(x,y,z,tall,seed,rail)=>{
      m.box(2.36,tall+.34,.12,relief,x,y-.12,z+.02,{trim:1});
      for(const s of sides) {
        const closed=hash2(seed,s+3)>.55, u=x+s*.53;
        if(closed) m.box(.8,tall,.06,shutter[Math.floor(hash2(seed,s+9)*4)],u,y,z+.07,{trim:2});
        else {
          m.pane(.8,tall,"#3a4b50",u,y,z+.1,{trim:5,glow:hash2(seed,5)>.6?NIGHT:0});
          if(near) { m.box(.05,tall,.05,green,u,y,z+.11);m.box(.8,.05,.05,green,u,y+tall*.68,z+.11);
            for(const t of sides) m.box(.07,tall,.05,green,u+t*.38,y,z+.11); }
        }
      }
      m.box(.2,tall,.2,relief,x,y,z+.1);
      m.box(2.6,.17,.34,relief,x,y+tall+.12,z+.14);
      if(rail) { m.box(2.5,.12,.42,relief,x,y-.96,z+.18);balusters(x,y-.86,z+.24,2.3); } else m.box(2.5,.14,.32,relief,x,y-.2,z+.14);
    };
    // Shop terrace at street level.
    m.box(85.4,h+G+1,2.8,"#d8b98f",0,-h-1,-1,{trim:1});
    m.box(85.9,.26,3.2,relief,0,G-.24,-.9,{trim:3});
    for(let i=-8;i<=8;i++) {
      const x=i*4.82, door=i%3===0, w=door?1.5:2.9;
      m.pane(w,door?2.7:2.35,door?"#50392a":"#33434a",x,-h+(door?.05:.45),.43,{trim:door?2:5,glow:door?0:NIGHT});
      m.box(.62,h+G-.24,.26,relief,x+2.41,-h,.44,{trim:1});
      if(!near) continue;
      m.box(w+.34,.2,.2,relief,x,-h+2.85,.48);
      if(!door) {
        m.box(w,.09,.08,green,x,-h+2.2,.46);m.box(.06,2.3,.08,green,x,-h+.45,.46);
        if(hash2(i,4)>.45) { const k=[x-1.6,x+1.6],c=hash2(i,6)>.5?"#d8d0bc":"#7d3b34";
          quad(m,[k[0],-h+2.42,1.35],[k[1],-h+2.42,1.35],[k[1],-h+3.05,.46],[k[0],-h+3.05,.46],c,0);
          quad(m,[k[0],-h+2.22,1.35],[k[1],-h+2.22,1.35],[k[1],-h+2.42,1.35],[k[0],-h+2.42,1.35],c,0); }
      }
    }
    // Recessed bays, with the ends of the building stepping back as well.
    for(const c of [-14.06,14.06,-39.65,39.65]) {
      const end=Math.abs(c)>30, w=end?6.3:11.4, z=end?-.8:-1.2;
      m.box(w,-G+.1,z+2.5,wall,c,G,(z-2.5)/2,{trim:1});
      m.box(w,1.15,.5,wall,c,0,z-.2,{trim:1});
      m.box(w,.34,.9,relief,c,-.5,z+.12,{trim:3});m.box(w,.16,.7,relief,c,1.12,z-.15,{trim:3});
      m.box(w,.26,.6,relief,c,-7.72,z+.12,{trim:3});
      if(end) {
        for(let j=0;j<4;j++) twin(c,G+.75+step*j,z,j===3?1.9:1.85,c*3+j,j===1||j===2);
        archWall(m,c-1.5,c+1.5,-4.4,-1.1,z,z+.06,c,.72,-2.5,near?8:5,wall,shadow);
        m.box(1.5,1.9,.04,deep,c,-4.3,z+.005);
        m.pane(1.2,2.3,"#3a4b50",c,-4.2,z+.035,{trim:5});
        archBand(m,c,-2.5,.78,1.1,z+.05,.12,near?10:6,relief);
        for(const s of sides) m.box(.3,1.9,.14,relief,c+s*.94,-4.4,z+.1);
        balusters(c,-4.6,z+.42,2);m.box(2.2,.14,.5,relief,c,-4.72,z+.25);
        for(const s of sides) m.box(.42,-G,.24,relief,c+s*2.86,G,z+.1,{trim:1});
        continue;
      }
      // Deep, shaded loggia with square piers and a terrace on top.
      m.box(8.8,6.3,.05,deep,c,G,z+.02);
      for(let j=0;j<2;j++) {
        const y=G+j*3.2;
        for(const s of sides) { m.pane(1.5,2.3,"#59483a",c+s*2,y+.1,z+.06,{trim:5,glow:j===(c>0?1:0)?NIGHT:0});if(near) m.box(.08,2.3,.05,green,c+s*2,y+.1,z+.08); }
        m.box(8.8,.3,1.7,relief,c,y-.05,z+.8,{trim:3});
        if(j) m.box(8.4,.72,.16,"#ead8b8",c,y+.2,z+1.58,{trim:3}); else balusters(c,y+.2,z+1.58,8.4);
        if(near) for(let i=0;i<6;i++) if(hash2(i,c+j)>.35) m.blob(.5,.2,.2,i%2?"#5c7440":"#8e4462",c-3.4+i*1.35,y+.98,z+1.6,{rough:.25});
      }
      for(const s of sides) {
        m.box(.95,6.5,.9,relief,c+s*4.5,G,z+1.25,{trim:1});
        m.box(1.15,.22,1.1,relief,c+s*4.5,G+6,z+1.25);
      }
      m.box(10.3,.55,2,relief,c,G+6.4,z+.85,{trim:3});balusters(c,G+6.95,z+1.7,9.6);
      for(let j=2;j<5;j++) for(const s of sides) {
        const x=c+s*3.5,y=G+.55+step*j, shut=hash2(j,c+s)>.5;
        m.box(1.3,2.35,.1,relief,x,y-.1,z+.02);
        if(shut) m.box(.96,2.1,.06,shutter[(j+(s>0?1:0))%4],x,y,z+.07,{trim:2}); else m.pane(.96,2.1,"#3a4b50",x,y,z+.1,{trim:5});
        m.box(1.5,.14,.34,relief,x,y+2.2,z+.12);m.box(1.4,.12,.3,relief,x,y-.16,z+.12);
      }
    }
    for(const u of [-28.12,0,28.12]) {
      const R=2.05, spring=-8.15;
      archWall(m,u-8.5,u+8.5,G,-.2,-2.36,0,u,R,spring,seg,wall,"#8d6b49");
      m.box(2*R,spring+R-G,.1,deep,u,G,-1.95);
      for(const s of sides) quad(m,...(s>0?[[u+8.5,G,0],[u+8.5,G,-1.3],[u+8.5,-.2,-1.3],[u+8.5,-.2,0]]:[[u-8.5,G,-1.3],[u-8.5,G,0],[u-8.5,-.2,0],[u-8.5,-.2,-1.3]]),wall);
      archBand(m,u,spring,R,R+.4,0,.16,seg,relief);
      m.box(.5,.8,.4,relief,u,spring+R-.1,.12,{trim:3});
      // One recess holds open landings, the others only a low screen.
      if(u>1) for(let j=1;j<3;j++) { m.box(2*R,.28,1.7,relief,u,G+step*j-.1,-1.2);balusters(u,G+step*j+.18,-.5,2*R-.1); }
      for(const s of sides) m.cyl(.17,.15,2.6,near?8:5,relief,u+s*.95,G,-.4);
      m.box(2*R,.34,.5,relief,u,G+2.6,-.4,{trim:3});
      for(const s of sides) {
        for(let j=0;j<5;j++) twin(u+s*5.42,G+.75+step*j,0,1.85,u*2+s*7+j,j===1||j===2);
        // Giant pilasters with swagged capitals under both cornices.
        for(const d of [2.98,7.95]) {
          const x=u+s*d, w=d>5?.92:.74;
          m.box(w,-G-.4,.26,relief,x,G,.1,{trim:1});
          for(const y of [-8.7,-1.75]) { m.box(w+.18,.2,.42,relief,x,y+.68,.14);if(near) { m.box(w*.62,.62,.16,"#cda577",x,y,.24,{tx:1.35});m.blob(.17,.2,.12,relief,x,y+.3,.36,{rough:0}); } }
        }
        m.box(5.95,.32,.72,relief,u+s*5.6,-7.76,.2,{trim:3});
      }
      // Five narrow lancets over a carved band.
      m.box(4.7,.2,.4,relief,u,-4.62,.12);m.box(4.7,.2,.4,relief,u,-5.62,.12);
      if(near) for(let i=0;i<9;i++) m.box(.27,.6,.14,i%2?shadow:relief,u+(i-4)*.49,-5.36,.06);
      for(let i=-2;i<=2;i++) {
        m.pane(.52,1.85,"#3a4b50",u+i*.88,-4.36,.03,{trim:5});
        m.box(.2,2.1,.22,relief,u+i*.88+.44,-4.42,.08);
        if(near) arch(m,u+i*.88,-2.55,.07,.3,.07,relief);
      }
      m.box(.2,2.1,.22,relief,u-2.2,-4.42,.08);
      // Main cornice, parapet with a panel, and the small pediment.
      m.box(17.5,.42,1.1,relief,u,-.62,.12,{trim:3});m.box(17.9,.2,1.5,relief,u,-.22,.16,{trim:3});
      if(near) for(let i=0;i<34;i++) m.box(.2,.2,.3,relief,u+(i-16.5)*.52,-.82,.32);
      m.box(17,1.75,1.2,wall,u,-.05,-.68,{trim:1});m.box(17.3,.2,1.5,relief,u,1.68,-.64,{trim:3});
      m.box(4.6,.78,.1,"#cda577",u,.42,-.06);
      for(const s of sides) for(const d of [2.98,7.95]) m.box(.8,1.75,.2,relief,u+s*d,-.05,.02,{trim:1});
      tri([u-3.2,1.86,-.02],[u+3.2,1.86,-.02],[u,3,-.02],wall);
      tri([u+3.2,1.86,-.7],[u-3.2,1.86,-.7],[u,3,-.7],wall);
      for(const s of sides) m.beam([u+s*3.35,1.9,-.3],[u,3.08,-.3],.2,relief);
    }
  }
  // The chapel of St Anthony: paired Ionic pilasters, a carved trophy in
  // the pediment, and an attic with urns around a pink-domed lantern.
  function manoelChapel(m,near) {
    const H=9.8, clay="#d8b184", W=5.75;
    // y is measured from the parade ground, x from the middle of the front.
    const box=(w,h,d,col,x,y,z,o)=>m.box(w,h,d,col,x+.4,y-H,z,o);
    const at=(x,y,z)=>[x+.4,y-H,z];
    box(2*W,H+1.5,2.4,stone,0,-1.5,.25,{trim:1});
    // Warmer stone in the recessed middle bay.
    box(4.5,8.1,.06,clay,0,.2,1.46,{trim:1});
    box(2*W+.3,.95,2.6,pale,0,0,.3,{trim:1});
    for(const s of sides) {
      for(const [u,w] of [[5.12,1.16],[2.78,1.08]]) {
        const x=s*u;
        box(w,7.15,.34,pale,x,.95,1.6,{trim:1});
        for(const [y,h,a] of [[.95,.24,.24],[1.19,.14,.14],[7.62,.12,.16]]) box(w+a,h,.44+a*.4,pale,x,y,1.62);
        box(w+.1,.44,.5,"#e2c391",x,7.76,1.62,{tx:1.14,trim:3});
        if(near) for(const t of sides) {
          m.blob(.23,.23,.16,pale,...at(x+t*w*.47,7.98,1.9),{rough:0});
          m.blob(.11,.11,.09,shade,...at(x+t*w*.47,7.98,2.04),{rough:0});
        }
      }
      // The entablature steps forward over each pair of pilasters.
      box(3.62,1.02,.5,pale,s*3.96,8.2,1.62,{trim:3});
      box(3.86,.16,.76,pale,s*3.96,8.72,1.66);
      // Round-headed niche on a bracketed sill.
      const x=s*3.96;
      archWall(m,x+.4-.62,x+.4+.62,3.9-H,7.3-H,1.35,1.72,x+.4,.38,6.15-H,near?8:5,"#ddb98a","#8a6c48");
      box(.8,2.7,.05,"#a98a62",x,3.95,1.47);
      if(near) {
        archBand(m,x+.4,6.15-H,.38,.56,1.72,.08,8);
        m.blob(.36,.32,.12,pale,...at(x,6.22,1.56),{rough:.05});
        box(1.36,.18,.5,pale,x,3.72,1.72);
        for(const t of sides) box(.24,.42,.36,pale,x+t*.42,3.32,1.68,{tz:1.3});
        box(1.1,.14,.36,pale,x,7.1,1.7);
      }
    }
    // Cornice, returned along the open side.
    box(2*W+1.1,.2,.95,pale,0,9.26,1.62,{trim:3});
    box(2*W+1.5,.26,1.25,pale,0,9.46,1.62,{trim:3});
    if(near) for(let j=-14;j<=14;j++) box(.2,.16,.24,pale,j*.4,9.1,2.02);
    box(4,.72,.16,clay,0,8.35,1.5,{trim:3});
    // Pediment: recessed field, deep raking cornices and the trophy.
    const P=3.1, half=W+.62, k=m.n;
    m.room(3,3);
    for(const p of [[-half,H-.1,1.5],[half,H-.1,1.5],[0,H+P,1.5]]) m.v(...at(...p),...rgbOf("#dcbb8b"),8);
    m.t(k,k+1,k+2);
    m.roof(3.2,P,2*half,stone,.4,-.1,-.05,{ry:Math.PI/2,trim:1});
    for(const s of sides) {
      m.beam(at(s*(half+.1),H+.08,2.02),at(0,H+P+.12,2.02),.2,pale);
      m.beam(at(s*(half+.1),H+.3,2.02),at(0,H+P+.34,2.02),.13,pale);
      m.beam(at(s*(half+.1),H+.08,1.72),at(0,H+P+.12,1.72),.25,pale);
    }
    m.blob(.72,.86,.26,"#e4c796",...at(0,H+1.02,1.62),{rough:.08});
    box(1.02,.24,.42,pale,0,H+1.86,1.62,{tx:.7});
    if(near) {
      m.blob(.46,.56,.16,"#c9a876",...at(0,H+1,1.86),{rough:.06});
      for(const s of sides) {
        // Fanned flags, lances and drums on either side of the shield.
        for(let j=0;j<9;j++) {
          const a=.09+j*.105, l=3.3-j*.24;
          m.beam(at(s*.5,H+.5,1.6),at(s*(.5+l*Math.cos(a)),H+.32+l*Math.sin(a)*.74,1.62),j%3?.052:.1,j%2?pale:"#d3b17e");
        }
        for(let j=0;j<6;j++) m.blob(.3-.02*j,.24,.18,j%2?pale:"#cfad7b",...at(s*(1+.44*j),H+.4+.52*hash2(j,s+3)*(1-j*.12),1.68),{rough:.2});
      }
    }
    box(.86,.62,.8,pale,0,H+P+.2,1.1);
    box(.2,1.62,.2,white,0,H+P+.8,1.1);box(1.02,.2,.2,white,0,H+P+1.68,1.1);
    // Panelled door under a bracketed cornice, and the window above it.
    box(2.5,4.1,.3,pale,0,0,1.56,{trim:3});
    box(1.72,3.62,.12,"#7d4c2a",0,.06,1.74,{trim:2});
    box(3.1,.2,.72,pale,0,4.42,1.74);
    box(2.8,.32,.44,"#e2c391",0,4.1,1.66);
    box(2.34,1.9,.22,pale,0,5.05,1.54,{trim:3});
    box(1.66,1.26,.1,"#2b3a48",0,5.3,1.66);
    if(near) {
      for(const s of sides) {
        for(const [y,h] of [[.24,.86],[1.24,1.2],[2.6,.94]]) {
          box(.68,h,.07,"#925c34",s*.42,y,1.8,{trim:2});
          box(.46,h-.24,.05,"#6b3f22",s*.42,y+.12,1.84,{trim:2});
        }
        box(.24,.74,.4,pale,s*1.34,3.7,1.76,{tz:1.3});
        for(let j=0;j<6;j++) m.blob(.13,.17,.12,j%2?pale:"#cfad7b",...at(s*1.42,5.2+j*.28,1.7),{rough:.25});
        box(.34,.22,.36,pale,s*1.1,6.86,1.66);
        m.beam(at(s*1.3,6.98,1.76),at(0,7.42,1.76),.09,pale);
      }
      box(.05,3.62,.08,"#4d2f1b",0,.06,1.84);
      for(const x of [-.28,.28]) box(.045,1.26,.07,"#6f7e83",x,5.3,1.72);
      box(1.66,.045,.07,"#6f7e83",0,5.94,1.72);
      m.blob(.34,.26,.18,pale,...at(0,7.12,1.76),{rough:.2});
      for(const s of sides) m.blob(.07,.07,.06,"#d5b162",...at(s*.14,1.9,1.88),{rough:0});
    }
    for(let j=0;j<4;j++) box(6.9-j*.5,.14,2-j*.42,"#e7d9bf",0,j*.13-.02,2.5-j*.2,{trim:3});
    // Side elevation on the open passage, with four windows and a door.
    for(const z of [.35,-4.3,-8.8,-13.2,-17]) {
      m.box(.3,7.9,.92,pale,-5.52,-H+.3,z,{trim:1});
      m.box(.48,.42,1.2,"#e2c391",-5.56,-1.86,z,{trim:3});
    }
    m.box(.7,.3,19,pale,-5.5,-.42,-8.2,{trim:3});m.box(.42,.5,18.7,pale,-5.45,-1,-8.2,{trim:3});
    for(const [z,round] of [[-2,0],[-6.5,0],[-11,1],[-15.1,1]]) {
      if(round) { m.blob(.1,.72,.5,pale,-5.4,-3.6,z,{rough:0});m.blob(.12,.55,.34,dark,-5.44,-3.6,z,{rough:0}); continue; }
      m.box(.2,1.72,1.2,pale,-5.4,-4.5,z);m.box(.24,1.4,.86,dark,-5.42,-4.36,z);
      m.blob(.12,.42,.43,dark,-5.42,-2.96,z,{rough:0});
    }
    m.box(.24,2.6,1.3,pale,-5.4,-H,-6.5);m.box(.28,2.4,1,"#5a3d2a",-5.42,-H,-6.5,{trim:2});
    // Attic block, urns and lantern.
    m.box(9.2,1.55,14.4,"#e6d4b0",.4,0,-9.3,{tx:.95,tz:.97,trim:3});
    m.box(8.9,.16,14.1,pale,.4,1.5,-9.3);
    for(const s of sides) for(const z of [-2.9,-9.3,-15.6]) {
      const x=.4+s*4.25;
      m.box(.62,.7,.62,pale,x,1.55,z);
      m.cyl(.13,.2,.3,8,pale,x,2.25,z);m.cyl(.24,.46,.46,near?12:7,pale,x,2.5,z);m.cyl(.5,.5,.12,near?12:7,pale,x,2.94,z);
    }
    m.cyl(1.95,1.8,.7,near?16:8,"#e6d4b0",.4,1.6,-6.2);
    m.cyl(1.05,1.05,2.5,8,"#54483a",.4,2.3,-6.2);
    for(let j=0;j<8;j++) {
      const a=(j+.5)*Math.PI/4,x=.4+1.38*Math.cos(a),z=-6.2+1.38*Math.sin(a);
      m.box(.46,2.5,.4,pale,x,2.3,z,{ry:-a+Math.PI/2,trim:3});
      if(near) m.box(.6,.22,.5,"#e2c391",x,4.62,z,{ry:-a+Math.PI/2});
    }
    m.cyl(1.72,1.84,.28,near?16:8,pale,.4,4.8,-6.2);
    const dome=near?6:3,round=near?16:8;
    for(let j=0;j<dome;j++) {
      const a=j/dome*Math.PI/2,b=(j+1)/dome*Math.PI/2;
      m.cyl(1.55*Math.cos(a),1.55*Math.cos(b)+.02,1.42*(Math.sin(b)-Math.sin(a)),round,"#e3ada0",.4,5.08+1.42*Math.sin(a),-6.2,{cap:j===dome-1});
      if(near) for(let q=0;q<8;q++) {
        const t=(q+.5)*Math.PI/4,p=e=>[.4+1.58*Math.cos(e)*Math.cos(t),5.08+1.45*Math.sin(e),-6.2+1.58*Math.cos(e)*Math.sin(t)];
        m.beam(p(a),p(b),.085,pale);
      }
    }
    m.cyl(.3,.2,.3,8,pale,.4,6.46,-6.2);m.blob(.3,.32,.3,pale,.4,7.04,-6.2,{rough:0});
    // Lower screen wall across the passage, with a gate for the path.
    const y0=-H-1, low=5.7-H, ochre="#d9b183";
    archWall(m,-18.6,-5.4,y0,low,-12.7,-11.5,-12.8,2.05,2.75-H,near?12:6,ochre,"#9a7a52",true);
    m.box(13.5,.24,1.5,pale,-12,low,-12.1);
    m.box(13.3,.5,.5,ochre,-12,low+.2,-11.75,{trim:1});
    if(near) archBand(m,-12.8,2.75-H,2.05,2.4,-11.5,.1,12);
    m.box(1.25,3.1,.14,"#2f3f38",-8,-H,-11.46,{trim:2});
  }
  function draw(f,m,near,base,top) {
    // Collect the kerb trees with the adjacent large shoreline footprint
    // so the leaf sprites use the same streaming lifetime as their trunks.
    if(f.x0===40729.2&&f.z0===20098.6) {
      const placement=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
      m.at(0,0,0,0);
      for(const [x,z] of [[40761,20090.49],[40776,20099.2],[40787,20106.6],[40800,20115.1],
        [40813,20123.8],[40824,20134.2],[40836,20144.2]])
        maltaCanopy.tree(m,x,groundH(x,z),z,x,3.56+hash2(x,z)*1.15,"broad");
      m.at(...placement);
    }
    if(!f.harbour) return false;
    const old=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(0,0,0,0);
    fortRange(m,f,near,base,top);
    if(f.loggia) loggia(m,near,f.loggia,top);
    if(f.harbour==="belvedere") belvedere(m,near);
    else if(f.harbour==="carmel") {
      m.at(41106,top,20570,-1.99);
      carmel(m,near);
    } else if(f.harbour==="ballutaBuildings") {
      ballutaBuildings(m,near,top,base);
    } else if(f.harbour==="chapel"||f.harbour==="birguChapel") {
      if(f.harbour==="chapel") {
        m.at(42030.3,top,21852.8,1.014);
        manoelChapel(m,near);
      } else {
        m.at(43159.6,top,23055.5,-.27);
        chapel(m,near,false,f.val);
      }
    }
    m.at(...old);
    return true;
  }

  // Each curtain has a level cap and a thicker, battered foot. Break long
  // walls into manageable spans, following the grade between bastions.
  function rampart(path,height,width=3.8) {
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1],[c,d]=path[i],len=Math.hypot(c-a,d-b),ry=-Math.atan2(d-b,c-a);
      const count=Math.ceil(len/21),w=len/count;
      for(let j=0;j<count;j++) {
        const f=(j+.5)/count,x=a+(c-a)*f,z=b+(d-b)*f;
        const base=groundH(x,z),y=base+height;
        W3D.block(x,z,w,width,ry,base-3,y);
        put(x,z,ry,(m,near)=>{
          m.box(w+.26,height+4,width+.94,stone,0,-height-4,0,{trim:1,tz:width/(width+.94)});
          m.box(w+.33,.34,width+.61,pale,0,-1.22);
          m.box(w+.29,.23,width+.41,pale,0,-.23);
          if(!near||height<3) return;
          for(let k=0;k<Math.floor(w/4);k++) {
            const u=(k+.5)*4-w/2;
            for(const s of sides) {
              const v=s*(width*.5+1.06/(height+4));
              m.box(.29,.78,.16,dark,u,-2.59,v);
              m.box(.64,.135,.37,shade,u,-2.7,v);
            }
          }
        },y);
      }
    }
  }
  // A dressed stone with a raised ridge, as on the banded columns.
  function ashlar(m,x,y,z,w,h,out,col=pale) {
    const a=w/2,k=m.n,c=rgbOf(col);
    m.room(6,18);
    for(const p of [[-a,0,0],[a,0,0],[a,h,0],[-a,h,0],[-a*.62,h/2,out],[a*.62,h/2,out]]) m.v(x+p[0],y+p[1],z+p[2],...c,24);
    m.t(k,k+1,k+5);m.t(k,k+5,k+4);m.t(k+3,k+4,k+5);m.t(k+3,k+5,k+2);m.t(k,k+4,k+3);m.t(k+1,k+2,k+5);
  }
  // Baroque fronts of the two harbour gates. St Angelo has tall banded
  // columns, a flat entablature and stone balls on a balustrade. Fort
  // Manoel has shorter columns under two great scrolls.
  function frontispiece(m,near,h,site) {
    const angelo=site==="birgu", F=2.27, order=angelo?h-1.75:5.5, main=angelo?5.02:3.92, w=angelo?1.9:1.02;
    const top=angelo?h:7.2, half=main+w/2+.55;
    archWall(m,-half,half,-3,top,F-.3,F+.25,0,2.27,3.22,near?14:7,"#e2c79c","#b3946a");
    // Radiating stones, pointed at the tips, and quoins down the jambs.
    const n=angelo?11:9;
    for(let i=0;i<n;i++) {
      const a=Math.PI*(i+.07)/n,b=Math.PI*(i+.93)/n,mid=(a+b)/2,z=F+.25;
      const p=(q,d,o)=>[-d*Math.cos(q),3.22+d*Math.sin(q),z+o];
      const long=angelo||i%2===0?3.42:3.2;
      quad(m,p(a,2.36,.17),p(b,2.36,.17),p(b,long,.17),p(a,long,.17),pale,24);
      const k=m.n;m.room(3,3);for(const q of [p(a,long,.17),p(b,long,.17),p(mid,long+.42,.12)]) m.v(...q,...rgbOf(pale),24);m.t(k,k+1,k+2);
      quad(m,p(a,long,0),p(a,2.36,0),p(a,2.36,.17),p(a,long,.17),stone,24);
      quad(m,p(b,2.36,0),p(b,long,0),p(b,long,.17),p(b,2.36,.17),stone,24);
      quad(m,p(b,2.36,0),p(a,2.36,0),p(a,2.36,.17),p(b,2.36,.17).map((v,j)=>j===2?z+.17:v),stone,24);
    }
    for(const s of sides) {
      if(near) for(let j=0;j<6;j++) m.box(angelo?.98:.8,.47,.2,pale,s*(angelo?2.88:2.78),.03+j*.53,F+.31,{tz:.86});
      // Banded main columns with a slimmer smooth or broken pier outside.
      const x=s*main, course=order/(angelo?14:9);
      m.box(w,order,.62,stone,x,0,F+.5,{trim:1});
      m.box(w+.3,.5,.95,pale,x,0,F+.52,{trim:3});
      if(near) for(let j=1;j<(angelo?13:9);j++) {
        const y=j*course;
        if(j%2) ashlar(m,x,y+.04,F+.81,w+.06,course-.08,.3);
        else m.box(w+.1,course-.1,.5,"#d9bd90",x,y+.05,F+.62,{trim:1});
      }
      if(angelo) {
        m.box(.92,order,.42,stone,s*7.02,0,F+.3,{trim:1});
        if(near) for(let j=1;j<13;j++) m.box(1.02,course-.12,.42,j%2?pale:"#d9bd90",s*7.02,j*course+.06,F+.38,{trim:1});
        m.box(.62,order-.9,.36,pale,s*3.72,.9,F+.32,{trim:3});
        for(const [u,q] of [[7.02,1.24],[3.72,.86]]) m.box(q,.3,.66,pale,s*u,order-1.62,F+.4);
      }
      // Moulded capital, then the shaft again as a frieze block.
      for(const [dy,e,t] of angelo?[[-1.72,.24,.16],[-1.56,.46,.2],[-1.36,.2,.12]]:[[-.5,.2,.18],[-.32,.4,.3]]) m.box(w+e,t,.86+e*.5,pale,x,order+dy,F+.52);
    }
    if(angelo) {
      // Entablature breaking forward over each column.
      for(const [y,t,o] of [[order,.34,.12],[order+.34,.62,.02],[order+.96,.26,.34],[order+1.22,.24,.62],[order+1.46,.29,.86]]) {
        m.box(2*half+o,t,.6+o,y===order+.34?"#e2c79c":pale,0,y,F+.2+o/2,{trim:3});
        for(const s of sides) m.box(w+.5+o,t,.95+o,y===order+.34?"#e2c79c":pale,s*main,y,F+.42+o/2,{trim:3});
      }
      // Marble inscription above a small shield.
      m.box(2.9,1.62,.2,"#cfc6b4",0,6.72,F+.3,{trim:3});
      m.box(2.56,1.3,.08,"#e6e1d6",0,6.88,F+.42,{trim:3});
      if(near) for(let j=0;j<7;j++) m.pane(2.2-.18*(j%3),.055,"#8d8374",0,7.02+.155*j,F+.468);
      m.blob(.5,.66,.2,"#dcc39a",0,5.98-.02,F+.34,{rough:.05});
      if(near) { m.blob(.3,.42,.12,"#bfa27a",0,5.96,F+.5,{rough:.04});for(const s of sides) m.blob(.13,.3,.1,pale,s*.48,6.1,F+.38,{rough:.2}); }
      // Balustrade between pedestals, crowned by stone balls.
      m.box(2*half,.2,.62,pale,0,h,F-.1,{trim:3});
      m.box(2*(main-1.1),.2,.56,pale,0,h+1.14,F-.1,{trim:3});
      const count=near?17:7;
      for(let j=0;j<count;j++) {
        const x=(j/(count-1)-.5)*7.2;
        if(near) { m.cyl(.09,.17,.42,7,pale,x,h+.2,F-.1);m.cyl(.17,.08,.52,7,pale,x,h+.62,F-.1); }
        else m.box(.24,.94,.24,pale,x,h+.2,F-.1);
      }
      for(const s of sides) {
        const x=s*main;
        m.box(w+.3,1.4,1.4,"#e6cfa4",x,h,F-.1,{trim:3});m.box(w+.6,.24,1.7,pale,x,h+1.4,F-.1);
        m.box(1.06,1.2,.9,"#e6cfa4",s*7,h,F-.1,{trim:3});m.box(1.26,.2,1.1,pale,s*7,h+1.2,F-.1);
        if(near) { ashlar(m,x,h+.28,F+.6,1.2,.86,.22);ashlar(m,s*7,h+.24,F+.35,.7,.76,.16); }
        m.cyl(.58,.34,.5,10,pale,x,h+1.64,F-.1);
        const N=near?14:8,R=near?8:5;
        for(let j=0;j<R;j++) {
          const a=(j/R-.5)*Math.PI,b=((j+1)/R-.5)*Math.PI;
          m.cyl(.86*Math.cos(a)+.001,.86*Math.cos(b)+.001,.86*(Math.sin(b)-Math.sin(a)),N,"#dcc59c",x,h+2.94+.86*Math.sin(a),F-.1,{cap:false,shade:1});
        }
      }
    } else {
      for(const [y,t,o] of [[order,.3,.1],[order+.3,.72,0],[order+1.02,.24,.3],[order+1.26,.22,.6]]) {
        m.box(2*half+o,t,.75+o,y===order+.3?"#e2c79c":pale,0,y,F+.36+o/2,{trim:3});
      }
      // Two scrolls of a broken segmental pediment.
      const Y=order+1.48;
      m.box(5.6,2.3,.6,stone,0,Y-.4,F+.1,{tx:.55,trim:1});
      for(const s of sides) {
        const p=t=>[s*(half*Math.cos(t*.92)-.1*t),Y+.1+2.25*Math.sin(t*1.02),F+.42];
        for(let j=0;j<8;j++) { m.beam(p(j*.145),p((j+1)*.145),.24,pale);if(near) m.beam(p(j*.145).map((v,q)=>q===1?v+.3:v),p((j+1)*.145).map((v,q)=>q===1?v+.3:v),.12,"#e2c79c"); }
        const e=p(1.16);
        for(const [q,c,o] of [[.62,pale,0],[.4,"#cfae7f",.2],[.2,pale,.34]]) m.blob(q,q,.32,c,e[0]-s*.12,e[1]-.12,F+.46+o,{rough:0});
        if(near) for(let j=0;j<3;j++) m.box(.5,.5,.12,"#cfae7f",s*(1.1+j*1.3),order+.42,F+.74);
      }
      m.blob(.62,.8,.24,"#dcc39a",0,Y+.62,F+.5,{rough:.05});
      m.blob(.36,.5,.16,"#bfa27a",0,Y+.6,F+.68,{rough:.04});
    }
  }
  function gate(x,z,ry,h,site) {
    const y=groundH(x,z);
    for(const s of sides) {
      const [a,b]=turn(5.72*s,0,ry);
      W3D.block(x+a,z+b,7,4.5,ry,y-3,y+h);
    }
    W3D.block(x,z,4.5,4.5,ry,y+5.3,y+h);
    put(x,z,ry,(m,near)=>{
      m.box(18.45,h-5.29,4.5,stone,0,5.29,0,{trim:1});
      const plain=site!=="birgu"&&site!=="manoel";
      if(plain) m.box(18.74,.38,4.89,pale,0,h-.38);
      else frontispiece(m,near,h,site);
      for(const s of sides) {
        // Step the inner vault up behind the voussoirs, keeping the
        // pedestrian opening unobstructed.
        for(let j=0;j<6;j++) {
          const x=1.1+j*.204,y=3.22+Math.sqrt(2.35**2-x**2);
          m.box(.21,5.34-y,4.49,stone,s*x,y);
        }
        m.box(7.02,8.32,4.5,stone,s*5.72,-3,0,{trim:1});
        if(site==="birgu") {
          // Blue timber leaves folded back against the passage walls.
          m.box(.1,3.5,1.9,"#3c62a3",s*2.13,0,1.1,{trim:2});
          if(near) for(let j=0;j<3;j++) m.box(.13,.12,1.9,"#2f4f86",s*2.13,.35+j*1.3,1.1);
        }
        m.box(.59,6.1,plain?4.95:4.62,pale,s*2.47,-2.72);
        if(plain) m.box(.93,.36,5.31,pale,s*2.47,3.16);
        if(near && plain) {
          for(let j=0;j<6;j++) m.box(1.2,.56,.62,j%2?pale:stone,s*3.64,j*.6,2.42);
          for(const u of [5.34,7.16]) {
            m.box(.37,1.04,.16,dark,u*s,h-3.77,2.23);
            m.box(.65,.17,.31,pale,u*s,h-3.94,2.28);
          }
          m.box(1.44,.3,.85,pale,s*3.64,3.58,2.38);
          m.box(.72,h-4.66,.59,pale,s*3.64,3.88,2.36);
          m.box(.19,.4,.22,iron,s*3.64,2.89,2.81);
          m.box(.32,.41,.32,"#ffdc96",s*3.64,2.93,3.01,{glow:NIGHT});
          m.box(.41,.21,.41,iron,s*3.64,3.34,3.01,{tx:.39,tz:.39});
        }
      }
      for(const s of sides) {
        if(plain||s<0) {
          arch(m,0,3.22,s*2.33,2.45,.29);
          m.box(.82,.97,.62,pale,0,5.08,2.39*s,{tx:1.18});
          m.box(9.62,.36,.76,pale,0,h-.83,s*2.45);
        }
        if(site==="birgu") {
          // Deep covered passage behind the gate and rusticated pilasters.
          m.box(2.31,7.14,5.78,"#958168",3.37*s,-.28,-5.09,{trim:1});
          m.box(2.26,1.58,5.78,"#70634e",1.13*s,5.22,-5.09,{trim:1});
          if(near) {
            for(const dz of [-2.61,-5.13,-7.71]) {
              arch(m,0,3.19,dz,2.18,.144,"#776448");
              m.box(.19,3.31,.29,shade,s*2.14,0,dz);
            }
          }
        }
      }
      if(site==="rinella") {
        // A low military entrance set into the earth-covered battery.
        for(const s of sides) {
          m.box(7.33,.54,4.47,"#888051",s*5.51,h,0,{tx:.84,tz:.85});
          m.box(.29,3.18,1.46,iron,s*2.17,0,-1.45);
          for(let j=0;j<3;j++) m.box(.42,.154,1.61,"#685647",s*2.16,.21+j*1.28,-1.45);
        }
        m.box(2.58,.48,.28,shade,0,6.03,2.76);
      } else if(!plain) flag(m,0,h+(site==="birgu"?0:.1),-1.4);
      else {
        flag(m,0,h,0);
        const crown=1.03;
        m.roof(1.23,crown,8.86,stone,0,h-.51,2.19,{ry:Math.PI/2,trim:1});
        for(const s of sides) m.beam([4.52*s,h-.49,2.85],[0,h-.49+crown,2.85],.15,pale);
        if(near) {
          // Raised escutcheon, scrolls and a projecting crown.
          m.box(.97,.81,.31,"#ab8f68",0,h-1.19,2.97,{tx:1.33});
          m.blob(.51,.39,.18,pale,0,h-1.14,2.99,{rough:0});
          m.box(1.42,.14,.48,pale,0,h-.39,2.95);
          for(const s of sides) {
            m.beam([s*.44,h-1.32,2.99],[s*1.18,h-.63,2.92],.138,stone);
            m.blob(.22,.23,.17,pale,s*1.18,h-.63,2.96,{rough:0});
          }
        }
      }
      if(near && plain) {
        // Recessed hinges and alternating stone joints follow the arch.
        for(let i=1;i<14;i++) {
          const a=i*Math.PI/14;
          const p=r=>[r*Math.cos(a),3.22+r*Math.sin(a),2.627];
          m.beam(p(2.17),p(2.71),.016,shade);
        }
        for(const s of sides) for(const v of [-1.7,1.7]) {
          m.box(.08,3.1,.14,dark,s*2.18,.02,v);
          for(let i=0;i<3;i++) m.cyl(.091,.091,.39,8,iron,s*2.13,.14+i*1.17,v);
        }
      }
    },y);
  }
  function forts() {
    // Manoel: landward bastion returns and the seaward entrance.
    rampart([[42062,21907],[42071,21892],[42102,21879],[42098,21844],[42084,21846],[42055,21822],[42052,21798],[42020,21789],[42009,21815],[41980,21858],[41959,21872],[41958,21896],[41988,21905],[42008,21928],[42040,21948],[42053,21928]],6);
    gate(42057,21918,1.02,7.9,"manoel");
    for(const {at,ry,len,storeys} of loggias.values()) {
      if(!at) continue;
      const n=Math.round(len/4.55),w=len/n,h=storeys===2?8.7:6.3;
      for(let i=0;i<=n;i++) {
        const [a,b]=turn((i-n/2)*w,-.36,ry);
        W3D.block(at[0]+a,at[1]+b,i%n?w-(storeys===2?3.24:3):.7,.72,ry,15,18+h);
      }
      const [a,b]=turn(0,-1.45,ry);
      W3D.plat(at[0]+a,at[1]+b,len,2.9,ry,18+h);
    }
    for(const [u,w] of [[-16.73,3.75],[-8.07,5.35]]) {
      const [a,b]=turn(u,-12.1,1.014);
      W3D.block(42030.3+a,21852.8+b,w,1.2,1.014,16,23.7);
    }
    // Pale slabs of the parade ground mixed with a few honey ones.
    for(let k=0;k<12;k++) {
      const [a,b]=turn(-33+(k%4)*14.6,9+14*Math.floor(k/4),1.014);
      W3D.put(42030.3+a,21852.8+b,m=>{
        for(let j=0;j<34;j++) {
          const u=Math.round((hash2(j,k)-.5)*11)*1.28,v=Math.round((hash2(k+9,j)-.5)*20)*.66;
          m.floor(1.26,.64,["#cdb591","#d6c3a2","#c4a67c"][j%3],u+(Math.round(v/.66)%2)*.64,.035,v,{trim:3});
        }
      },null,{ry:1.014,y:18});
    }
    // Valletta: lower sea wall below Fort St Elmo.
    rampart([[43223,22253],[43259,22253],[43284,22233],[43311,22190],[43325,22153],[43305,22126],[43266,22123],[43256,22104]],6.2);
    // St Angelo: a land gate, the angled seafront and a higher inner battery.
    rampart([[43236,23120.6],[43220,23116],[43182,23097],[43146,23083],[43105,23056],[43097,23032],[43112,22997],[43146,22980],[43178,22998],[43218,23011],[43257,23016],[43288,23034],[43270,23054],[43260,23069],[43251,23075],[43254,23099]],8.3,5.4);
    rampart([[43146,23073],[43129,23045],[43141,23011],[43188,23028],[43217,23028],[43236,23053]],10.1,5);
    rampart([[43252,23114],[43254,23099]],7.8);
    gate(43244,23117,.39,10.2,"birgu");
    for(const s of sides) {
      const [dx,dz]=turn(3.37*s,-5.09,.39);
      W3D.block(43244+dx,23117+dz,2.31,5.78,.39,5.72,12.86);
    }
    const [px,pz]=turn(0,-5.09,.39);
    W3D.block(43244+px,23117+pz,4.52,5.78,.39,11.22,12.8);
    put(43244,23117,.39,m=>{
      for(const s of sides) {
        // Slanted galvanised rails lead onto the threshold.
        for(let j=0;j<5;j++) {
          const v=2.75+j*1.1,u=s*(2.24+j*.18);
          m.beam([u,-.1,v],[u+s*.16,1.12,v],.045,"#8b9291");
        }
        for(const y of [.25,.55,.85,1.14]) m.beam([s*(2.26+y*.13),y,2.7],[s*(3.02+y*.13),y,7.25],y>1?.045:.018,"#9aa2a0");
      }
    });
    rampart([[42814,23267],[42813,23247],[42829,23231],[42848,23216],[42869,23235],[42887,23257]],1.24,1.08);
    put(42829,23231,.72,lookout);
    for(const s of sides) {
      const ry=s===1?.668:Math.PI/4;
      const [dx,dz]=turn(s*8.99,0,ry);
      put(42829+dx,23231+dz,ry,(m,near)=>{
        for(const y of [1.36,1.95,2.09]) m.box(14.61,.046,.054,iron,0,y);
        for(let i=-6;i<=6;i++) {
          const u=i*1.191;
          m.box(.064,.93,.065,iron,u,1.21);
          m.cyl(.083,.019,.147,6,iron,u,2.139);
          if(near && i<6) for(let j=1;j<7;j++) m.box(.024,.762,.028,iron,u+j*.17,1.24);
        }
      },8);
    }
    W3D.round(42829,23231,1.86,5.68);
    for(const s of sides) {
      const [a,b]=turn(s*.86,1.94,.72);
      W3D.block(42829+a,23231+b,.56,.9,.72,7,9.3);
    }
    const place=(u,v)=>{const [a,b]=turn(u,v,rinella.ry);return [rinella.x+a,rinella.z+b];};
    rampart(curtain.map(q=>place(...q)),3,2.4);
    rampart([place(9.5,8.6),place(18,9.4),place(26.6,9.4)],2.2,1);
    gate(44431,22907,.92,6.77,"rinella");
    put(rinella.x,rinella.z,rinella.ry,battery,rinella.floor);
    const solid=(u,v,w,d,ry,y0,y1)=>W3D.block(...place(u,v),w,d,rinella.ry+ry,rinella.floor+y0,rinella.floor+y1);
    for(let i=0;i<26;i++) {
      const a=(130+(i+.5)*12.1)*Math.PI/180;
      solid(7.95*Math.sin(a),-7.95*Math.cos(a),2.06,1.1,-a,-1,2.6);
    }
    for(const s of sides) solid(12.2,rinella.lane+s*3.05,8.2,.7,0,-1,2.5);
    solid(0,1,2.7,9.4,0,0,2.7);solid(0,6,3.1,1.4,0,0,2.2);
    for(const t of [0,Math.PI/3,-Math.PI/3]) W3D.plat(...place(0,0),13.6,7.6,rinella.ry+t,rinella.floor+.06);
  }

  function lookout(m,near) {
    // Senglea's six-sided sentry box. The doorway faces the garden below a
    // carved crane; an eye and an ear watch from the faces beside it.
    const R=1.66, A=R*Math.sqrt(3)/2, warm="#dcb98a", deep="#6f5a3f", top=4.5;
    m.cyl(R+.16,R+.12,1.6,6,stone,0,-1.36,0,{glow:8});
    for(let k=0;k<6;k++) {
      const a=k*Math.PI/3, c=Math.cos(a), s=Math.sin(a), door=k===0;
      const at=(u,y,o=0)=>[c*u+s*(A+o),y,c*(A+o)-s*u];
      const box=(w,h,d,col,u,y,o,opt)=>{const [x,,z]=at(u,0,o);m.box(w,h,d,col,x,y,z,{ry:a,...opt});};
      // Wall panels around a real opening, with splayed reveals inside.
      const g=door?.42:.33, lo=door?.02:1.3, hi=door?2.2:2.42, W=R/2, I=.32;
      for(const [u0,u1,y0,y1] of [[-W,-g,0,top],[g,W,0,top],[-g,g,hi,top],...(door?[]:[[-g,g,0,lo]])])
        quad(m,at(u0,y0),at(u1,y0),at(u1,y1),at(u0,y1),k%2?stone:warm);
      const V=W-I/Math.sqrt(3);
      for(const [u0,u1,y0,y1] of [[-V,-g,0,top],[g,V,0,top],[-g,g,hi,top],...(door?[]:[[-g,g,0,lo]])])
        quad(m,at(u1,y0,-I),at(u0,y0,-I),at(u0,y1,-I),at(u1,y1,-I),deep);
      quad(m,at(-g,lo),at(-g,lo,-I),at(-g,hi,-I),at(-g,hi),shade);
      quad(m,at(g,lo,-I),at(g,lo),at(g,hi),at(g,hi,-I),shade);
      quad(m,at(-g,hi,-I),at(g,hi,-I),at(g,hi),at(-g,hi),deep);
      quad(m,at(-g,lo),at(g,lo),at(g,lo,-I),at(-g,lo,-I),pale);
      // Flat strips clasp each corner.
      for(const t of sides) box(.25,top,.09,pale,t*(W-.1),0,.02,{trim:1});
      box(2*g+.4,.13,.2,pale,0,hi+.12,.05);box(2*g+.26,.14,.1,pale,0,hi,.03);
      for(const t of sides) box(.12,hi-lo,.09,pale,t*(g+.06),lo,.02);
      if(!door) box(2*g+.4,.12,.2,pale,0,lo-.12,.05);
      else box(1.16,.16,.2,pale,0,2.62,.05);
      const p=(u,y,o=.06)=>at(u,y,o), line=(pts,w,col=pale,o=.07)=>{for(let j=1;j<pts.length;j++) m.beam(p(...pts[j-1],o),p(...pts[j],o),w,col);};
      const ball=(u,y,q,h,d,col=pale,o=.06)=>{const [x,yy,z]=p(u,y,o);m.blob(k%3===0?q:Math.max(q*.72,d),h,k%3===0?d:Math.max(q*.72,d),col,x,yy,z,{rough:.03});};
      const y=3.42;
      if(door) {
        // The crane holds a stone, so that it cannot fall asleep.
        ball(.03,3.62,.2,.15,.1);
        line([[-.08,3.68],[-.19,3.82],[-.17,3.97],[-.08,4.04]],.045);
        ball(-.06,4.07,.075,.065,.07);line([[-.1,4.07],[-.27,4.02]],.022);
        if(near) {
          line([[.12,3.66],[.33,3.5],[.36,3.42]],.05,"#d2b083");
          for(let j=0;j<4;j++) line([[.02+j*.05,3.7-j*.02],[.2+j*.035,3.52-j*.03]],.018,shade,.17);
          line([[.02,3.52],[.02,3.2]],.024);line([[.08,3.52],[.18,3.4],[.1,3.33]],.022);ball(.08,3.32,.05,.05,.05);
          // Scrolled motto below.
          line([[-.5,2.98],[-.36,3.08],[-.12,3.12],[.12,3.12],[.36,3.08],[.5,2.98]],.06);
          box(.86,.2,.07,"#e6cfa4",0,2.9,.03);
          for(const t of sides) ball(t*.5,2.95,.09,.1,.07);
          for(let j=0;j<2;j++) box(.62,.022,.02,shade,0,2.95+j*.07,.08);
        }
      } else if(k%2) {
        const ear=[];
        // The outer rim curls from the lobe over the top and back inside.
        for(let j=0;j<=(near?14:7);j++) {
          const t=-1.9+j/(near?14:7)*4.9;
          ear.push([.21*Math.cos(t)+.02,y+.06+.29*Math.sin(t)]);
        }
        line(ear,near?.062:.07);
        ball(.02,y-.22,.1,.09,.07);
        if(near) {
          line([[.1,y+.2],[.13,y+.05],[.06,y-.1],[-.03,y-.13]],.042,"#dcbf92");
          line([[-.13,y+.1],[-.06,y+.02],[-.1,y-.1]],.04);
          ball(.01,y+.03,.07,.1,.03,shade,.03);
        }
      } else {
        const lid=(h,n=near?10:5)=>Array.from({length:n+1},(_,j)=>{const t=j/n*2-1;return [t*.4,y+h*(1-t*t)];});
        ball(0,y,.17,.155,.12,"#ead9b6");
        line(lid(.21),.052);line(lid(-.17),.046);
        if(near) {
          line(lid(.33),.034,"#dcbf92");line(lid(-.27),.022,"#dcbf92",.05);
          ball(0,y+.005,.075,.075,.05,"#7a6245",.17);ball(0,y+.01,.03,.03,.03,"#2d2720",.215);
        } else ball(0,y,.07,.07,.05,"#5e4a34",.17);
      }
    }
    // Cornice in receding and projecting courses, all six-sided.
    const course=[[1.5,4.24,pale],[1.76,4.24,pale],[1.76,4.37,pale],[1.7,4.37,warm],[1.7,4.61,warm],[1.8,4.61,pale],[1.98,4.81,pale],
      [2.04,4.81,pale],[2.2,4.97,pale],[2.27,4.97,pale],[2.27,5.1,pale],[2.12,5.13,"#c9a272"],[2,5.38,"#c9a272"],[2.08,5.38,pale],[2.08,5.48,pale],[1.3,5.56,pale]];
    for(let j=1;j<course.length;j++) for(let i=0;i<6;i++) {
      const P=([q,y],e)=>[q*Math.cos(e*TAU/6),y,q*Math.sin(e*TAU/6)],A=course[j-1],B=course[j];
      quad(m,P(A,i+1),P(A,i),P(B,i),P(B,i+1),B[2],24);
    }
    // Bell-shaped dome in six gores.
    const n=near?7:4, dome=j=>{const t=j/n;return [1.62*Math.pow(1-t**2.3,.52)+.1,5.54+1.12*t];};
    for(let j=0;j<n;j++) {
      const [q0,y0]=dome(j),[q1,y1]=dome(j+1), N=near?18:6;
      for(let i=0;i<N;i++) {
        const P=(q,y,e)=>{const a=e*TAU/N,g=1-.05*Math.abs(((e*6/N)%1)-.5)*2;return [q*g*Math.cos(a),y,q*g*Math.sin(a)];};
        quad(m,P(q0,y0,i+1),P(q0,y0,i),P(q1,y1,i),P(q1,y1,i+1),"#e4cb9f",24);
      }
    }
    m.cyl(.26,.13,.3,10,pale,0,6.62);m.cyl(.2,.2,.08,10,pale,0,6.9);
    const N=near?14:8,Q=near?8:5;
    for(let j=0;j<Q;j++) {
      const a=(j/Q-.5)*Math.PI,b=((j+1)/Q-.5)*Math.PI;
      m.cyl(.34*Math.cos(a)+.001,.34*Math.cos(b)+.001,.34*(Math.sin(b)-Math.sin(a)),N,"#dcc194",0,7.3+.34*Math.sin(a),0,{cap:false,shade:1});
    }
    // Weathered gate posts and a worn step in front of the doorway.
    for(const s of sides) { m.box(.56,1.3,.9,stone,s*.86,-.05,A+.5,{trim:1});m.box(.6,.1,.94,pale,s*.86,1.23,A+.5); }
    m.box(1.2,.1,.95,pale,0,0,A+.5,{trim:3});
  }
  // A turned solid along local z, given as [z, radius] from breech to muzzle.
  // The second colour fills the crown of the barrel between two edges that
  // wander along its length.
  function turned(m,rings,n,y,tilt,base,patch) {
    const edge=v=>Math.asin(clamp(.34+.27*Math.sin(v*2.3)+.17*Math.sin(v*5.7+1)+1.2*smooth(.8,.95,Math.sin(v*1.3+.4)),-.3,.995));
    const p=([v,q],a)=>[q*Math.cos(a),y-v*tilt+q*Math.sin(a),v], half=n/2;
    for(let i=1;i<rings.length;i++) {
      const A=rings[i-1],B=rings[i],bore=A[1]<.23&&B[1]<.23, e=edge(A[0]),f=edge(B[0]);
      for(const [col,from,to] of [[patch,t=>t,t=>Math.PI-t],[base,t=>Math.PI-t,t=>TAU+t]]) for(let j=0;j<half;j++) {
        const at=(t,k)=>lerp(from(t),to(t),k/half);
        quad(m,p(A,at(e,j)),p(A,at(e,j+1)),p(B,at(f,j+1)),p(B,at(f,j)),bore?"#141414":col,0);
      }
    }
  }
  function wheel(m,x,y,z,q,w,n,col) {
    const p=(u,a)=>[u,y+q*Math.cos(a),z+q*Math.sin(a)];
    for(let j=0;j<n;j++) {
      const a=j*TAU/n,b=(j+1)*TAU/n,k=m.n;
      quad(m,p(x-w,b),p(x-w,a),p(x+w,a),p(x+w,b),col,0);
      m.room(6,6);
      for(const s of sides) { for(const v of [[x+s*w,y,z],p(x+s*w,a),p(x+s*w,b)]) m.v(...v,...rgbOf(col)); const f=m.n-3; s>0?m.t(f,f+1,f+2):m.t(f,f+2,f+1); }
    }
  }
  function battery(m,near) {
    // The Armstrong 100-ton gun in its camouflage: pale pink with rusty red
    // patches along the top, on a black riveted slide. y=0 is the pit floor.
    const black="#23272a", rivet="#3b4144", pink="#cfb3a2", red="#8f5a50", concrete="#bfb198";
    m.cyl(7.45,7.45,.4,near?40:20,"#a89d88",0,-.34,0,{glow:24});
    // Racer rail for the rear wheels, about the front pivot.
    for(let i=-7;i<=7;i++) {
      const a=i*.155;
      m.box(1.02,.16,.34,black,6.35*Math.sin(a),.06,-1.2+6.35*Math.cos(a),{ry:a});
    }
    m.cyl(2,2,.14,20,rivet,0,.06,-1.2);m.cyl(1.35,1.35,.95,near?22:12,black,0,.1,-1.2);
    for(const s of sides) {
      m.box(.36,1,9.3,black,s*1.16,.98,1,{tz:.985});
      for(const y of [.98,1.88]) m.box(.56,.1,9.36,black,s*1.16,y,1);
      m.box(.34,.74,3.8,"#1d2123",s*1.06,1.98,.35,{tz:.94});
      m.box(.2,1.02,3.3,pink,s*1.04,2.66,.35,{tz:.24});
      wheel(m,s*1.16,3.42,.35,.19,.12,10,"#a08474");
      // Bogies under the tail.
      m.box(.5,.5,1.5,black,s*.98,.5,5.1,{tz:.7});
      for(const v of [4.6,5.6]) wheel(m,s*.98,.46,v,.32,.14,near?14:8,black);
      if(!near) continue;
      for(let i=0;i<17;i++) for(const y of [1.14,1.8]) m.box(.05,.06,.06,rivet,s*1.36,y,-3.3+i*.54);
      for(let i=0;i<7;i++) for(const y of [2.14,2.52]) m.box(.05,.09,.09,rivet,s*1.25,y,-1.2+i*.52);
      m.beam([s*1.3,2.1,5.3],[s*1.3,3.05,5.3],.03,black);
      m.blob(.1,.14,.05,black,s*1.3,3.12,5.3,{rough:0});
    }
    m.box(2.2,.12,8.8,"#191c1e",0,1.06,1);
    m.box(3.2,1.16,1.4,black,0,1,6);m.box(3.3,.1,1.5,rivet,0,2.14,6);m.box(3.3,.1,1.5,rivet,0,.98,6);
    if(near) {
      for(let i=-7;i<=7;i++) for(const y of [1.16,2.02]) m.box(.07,.07,.05,rivet,i*.21,y,6.72);
      for(let i=0;i<7;i++) for(const s of sides) m.box(.05,.07,.07,rivet,s*1.62,2.02,5.45+i*.19);
      m.box(.62,.36,.04,"#b8403a",1.38,1.36,3.1,{ry:Math.PI/2});
    }
    const shape=[[5.02,.16],[5.02,.5],[4.9,.55],[4.86,.6],[4.72,.78],[4.45,.92],[4.1,.99],[3.2,.99],[3.17,.955],[3.08,.955],[3.05,.99],
      [2.2,.99],[2.17,.95],[2.08,.95],[2.05,.975],[1.1,.965],[1,.87],[.2,.835],[.1,.77],[-1.2,.7],[-1.3,.635],[-2.6,.555],[-3.9,.475],[-4.9,.42],[-4.93,.225],[-4.2,.22],[-4.2,.01]];
    const rings=[shape[0]];
    for(let i=1;i<shape.length;i++) {
      const [a,b]=[shape[i-1],shape[i]],n=near?Math.max(1,Math.round(Math.abs(b[0]-a[0])/.2)):1;
      for(let j=1;j<=n;j++) rings.push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)]);
    }
    turned(m,rings,near?32:12,3.42,.085,pink,red);
    m.blob(.17,.17,.05,"#17181a",0,3.42-5.02*.085,5.02,{rough:0});
    // Concrete parapet to seaward, coursed stone behind, open at the ramp.
    for(let i=0;i<26;i++) {
      const deg=130+(i+.5)*12.1,a=deg*Math.PI/180,front=deg>255,x=7.95*Math.sin(a),z=-7.95*Math.cos(a);
      const h=front?2.62:2.35;
      m.box(2.08,h+1.3,1.1,front?concrete:stone,x,-1.3,z,{ry:-a,trim:front?3:1});
      if(front) m.box(2.12,.12,1.24,"#cabda4",x,h-.02,z,{ry:-a,trim:3}); else m.box(2.1,.2,1.2,pale,x,h-.08,z,{ry:-a,trim:3});
      const [u,v]=[7.38*Math.sin(a),-7.38*Math.cos(a)];
      if(i===14||i===24) {
        // Iron shield of the loading chamber.
        m.box(1.5,2,.2,black,u,.32,v,{ry:-a});m.box(1.84,.3,.42,black,u,.06,v,{ry:-a});
        const [c,d]=[7.24*Math.sin(a),-7.24*Math.cos(a)];
        m.blob(.27,.27,.27,"#0f1112",c,1.42,d,{rough:0});
      } else if(front && i%3===0) m.box(.62,.42,.12,"#4b443a",u,1.2+.3*(i%2),v,{ry:-a});
      else if(front && near && i%3===1) m.box(.78,.16,.12,"#4b443a",u,.62,v,{ry:-a});
    }
    // Ramp: rough stone cheeks stepping down with it, and a worn stone strip.
    const slope=u=>clamp((u-7.2)/8.6,0,1)*1.9;
    for(const s of sides) for(let j=0;j<6;j++) {
      const u=8.7+j*1.42;
      m.box(1.46,2.6-j*.09,.72+.1*(j%2),j%2?stone:"#cdb287",u,-.5+j*.06,rinella.lane+s*3.05,{trim:1});
      m.box(1.5,.2,.9,pale,u,2.1-j*.03,rinella.lane+s*3.05,{trim:3});
    }
    if(near) for(let j=0;j<17;j++) {
      const u=7.5+j*.5;
      m.box(.44,.16,.66+.1*hash2(j,3),j%3?"#cbb48e":"#bda37b",u,slope(u)-.1,rinella.lane+.04*(j%2));
    }
    if(near) for(let j=0;j<26;j++) {
      const a=(200+j*7.6)*Math.PI/180, q=8.7+.9*hash2(j,8);
      if(-q*Math.cos(a)>6.5) continue;
      m.tuft(q*Math.sin(a),2.5+.2*hash2(j,2),-q*Math.cos(a),.42,"#5f7a36","#a9b75a");
    }
  }

  function shadeTable(m,near) {
    m.cyl(.31,.24,.1,10,iron);
    m.cyl(.049,.049,2.76,8,iron);
    m.cyl(1.82,.058,.54,8,white,0,2.31);
    m.cyl(.718,.718,.076,14,"#a97347",0,.73);
    if(!near) return;
    for(let j=0;j<8;j++) {
      const [u,v]=turn(0,1.8,j*Math.PI/4);
      m.beam([0,2.81,0],[u,2.27,v],.019,"#a5967d");
    }
    for(let j=0;j<4;j++) {
      const a=j*Math.PI/2,[x,z]=turn(0,1.09,a);
      m.box(.49,.08,.48,"#705840",x,.465,z);
      m.box(.49,.48,.069,"#826142",x*1.2,.53,z*1.2,{ry:a});
      for(const s of sides) {
        const [dx,dz]=turn(s*.184,0,a);
        m.box(.04,.51,.41,iron,x+dx,.005,z+dz,{ry:a});
      }
    }
  }
  function point() {
    const [x,z,ry]=maltaSites.point;
    for(const s of sides) for(const u of [16,23.5,31]) {
      const [a,b]=turn(s*u,3.42,ry);
      put(x+a,z+b,ry,shadeTable);
      W3D.round(x+a,z+b,1.12,.79);
    }
    // Slender balcony rails sit between, not over, the original columns.
    W3D.put(x,z,m=>{
      for(let i=-8;i<8;i++) {
        const u=(i+.5)*4.75;
        for(const h of [6.07,6.86]) m.box(4.18,.059,.055,iron,u,h,.05);
        for(let j=-7;j<=7;j++) m.box(.032,.83,.032,iron,u+j*.255,6.059,.046);
      }
    },null,{ry,y:15.2});
  }

  function mercury() {
    // Historic entrance to Mercury House, on the shorter, north-facing
    // return of the surveyed L-shaped building.
    put(40604,19614.82,Math.PI+.214,(m,near)=>{
      m.box(19.76,10.13,1.52,stone,0,-1,.145,{trim:1});
      for(const h of [.28,4.6,8.97]) m.box(20.11,.37,2.03,pale,0,h,.28);
      for(let j=-3;j<=3;j++) {
        const x=j*2.73;
        m.box(.59,8.93,.58,pale,x+1.33,0,.87);
        m.pane(1.35,2.04,blue,x,5.85,.942,{trim:5});
        m.box(1.64,.21,.37,pale,x,7.94,1.05);
        m.box(1.87,2.64,.084,dark,x,.16,.931);
        if(!near) continue;
        arch(m,x,2.79,1.053,.94,.115);
        m.blob(.928,.924,.074,dark,x,2.792,.933,{rough:0});
        m.box(.074,2.1,.11,pale,x,5.85,.998);
        m.box(1.51,.19,.44,pale,x,5.64,1.07);
        m.box(1.36,.06,.09,iron,x,6.97,1.018);
        m.pane(1.69,2.54,"#40586a",x,.21,.989,{trim:5,glow:j%3?0:NIGHT});
        m.box(.057,2.59,.103,iron,x,.21,1.037);
        m.box(1.86,.083,.11,iron,x,2.66,1.058);
        for(const s of sides) {
          m.box(.166,2.63,.217,pale,x+s*.977,.149,1.019);
          m.box(.36,.17,.44,pale,x+s*.977,2.66,1.051);
          m.box(.13,2.26,.17,pale,x+s*.718,5.7,1.017);
        }
        for(let k=1;k<6;k++) m.beam([x,2.73,1.067],
          [x+.86*Math.cos(k*Math.PI/6),2.73+.87*Math.sin(k*Math.PI/6),1.067],.027,iron);
      }
      m.box(5.8,.21,1.11,pale,0,9.34,.631);
      m.roof(.92,1.19,5.58,stone,0,9.47,.62,{ry:Math.PI/2,trim:1});
      for(const s of sides) m.beam([s*2.79,9.47,1.14],[0,10.66,1.14],.18,pale);
    },26);
  }
  function portomaso() {
    const ry=-Math.atan2(20.2,20.3);
    // Paired palms in planted strips lead up to the entrance.
    for(const s of sides) {
      for(const v of [11.4,17.6]) {
        const [dx,dz]=turn(7.75+s*6.79,-7.58-v,ry);
        W3D.kit("palm_a",40881.9+dx,19739.6+dz,{s:1.31+v*.012,ry:s*v,solid:false});
      }
      const [dx,dz]=turn(7.75+s*6.79,-22.4,ry);
      put(40881.9+dx,19739.6+dz,ry,(m,near)=>{
        m.box(1.9,.34,11.4,"#d8c5a0",0,-.06,0,{trim:3});
        m.box(1.62,.05,11.1,"#5b4733",0,.27);
        for(let j=0;j<(near?9:4);j++) {
          const v=(j/(near?8:3)-.5)*10.4;
          m.blob(.66,.46,.72,j%3?"#4e7040":"#5f8147",.1*Math.sin(j*2),.55,v);
          if(near) for(let k=0;k<3;k++) m.blob(.09,.08,.09,j%2?"#c7455f":"#e8c24b",.5*Math.cos(j+k*2),.88,v+.3*Math.sin(j*3+k*2));
        }
      });
      W3D.block(40881.9+dx,19739.6+dz,1.9,11.4,ry,14,16.1);
    }
    const [a,b]=turn(7.75,-7.58,ry);
    put(40881.9+a,19739.6+b,ry+Math.PI,(m,near)=>{
      m.box(11.18,.31,5.32,"#a6b4b4",0,4.54,2.37);
      m.box(11.22,.12,5.37,white,0,4.84,2.37);
      for(const s of sides) {
        m.cyl(.273,.218,5.58,12,"#b05f3d",s*5,-1,4.16);
        m.beam([s*5,4.96,4.74],[s*5,7.27,.1],.073,iron);
        m.cyl(.86,.97,1.02,14,white,s*5,-.27,6.31);
        m.blob(.96,1.11,.96,"#4d7246",s*5,1.19,6.31);
      }
      if(!near) return;
      for(let i=-3;i<=3;i++) {
        m.box(1.26,3.89,.19,blue,i*1.36,0,.15,{trim:5});
        m.box(.085,4.53,.14,iron,i*1.36+.65,0,.25);
        m.box(.17,.06,4.76,white,i*1.36,4.49,2.53,{glow:NIGHT});
      }
    });
  }
  function pace() {
    for(const side of sides) {
      const [a,b]=turn(64,side*3.36,-Math.PI/4);
      W3D.put(40575.4+a,19524.3+b,m=>{
        m.cyl(.05,.043,2.86,7,iron,0,-.18);
        m.blob(.404,.404,.054,white,0,2.39,0,{rough:0});
        m.blob(.373,.373,.062,"#bb2832",0,2.39,.018,{rough:0});
        m.box(.483,.124,.033,white,0,2.32,.089);
        m.box(.106,.074,.184,iron,0,2.11,-.071);
        m.cyl(.14,.11,.106,9,iron);
        m.blob(.373,.373,.062,"#a1a1a2",0,2.39,-.019,{rough:0});
      },null,{ry:-Math.PI*.75});
    }
    // Festoon lighting over the pedestrian approach. Keep palms, shop
    // fascias, and the full width between the bollards unobstructed.
    for(let i=0;i<6;i++) {
      const [a,b]=turn(9.54*i+5.3,0,-Math.PI/4);
      W3D.put(40575.4+a,19524.3+b,m=>{
        m.wire([0,7,-6.4],[0,7,6.4],1.31,iron,.022,16);
        for(let j=-8;j<=8;j++) {
          const z=j*.682,h=5.69+1.31*(z/6.4)**2;
          m.cyl(.04,.04,.218,6,iron,0,h-.22,z);
          m.blob(.073,.124,.073,j%2?"#ffbc72":"#fff8d1",0,h-.25,z,{rough:0,glow:NIGHT});
        }
      },null,{ry:-Math.PI/4});
    }
  }
  // Triq San Ġorġ. Distances along the northbound kerb, positive depth
  // towards the sea. The atlas misses the hotel between two party walls.
  function juliani() {
    const angle=1.171,wall=-8.45;
    const at=(u,d)=>{
      const [dx,dz]=turn(u,d,angle);
      return [40660.2+dx,20062+dz];
    };
    const limestone="#dec49e",joinery="#7b3540",brass="#a7794d",glass="#486175";
    const [x,z]=at(6.6,wall);
    put(x,z,angle,(m,near)=>{
      // Recess the restaurant and lobby behind a colonnade. The upper
      // rooms sit back behind the original limestone house.
      m.box(23,14.8,12.4,limestone,0,-3.4,-8.29,{trim:1});
      m.box(23,7.9,2.16,limestone,0,3.51,-1.07,{trim:1});
      m.box(23,.44,2.96,"#ba905f",0,3.14,-.74,{trim:2});
      m.box(23,.47,2.6,"#dac9b3",0,-.36,-.76,{trim:3});
      for(const h of [3.45,3.78,7.14,10.74,11.18])m.box(23.24,.16,1.14,pale,0,h,-.14);
      m.box(20.5,16.41,10.82,"#e8d8b9",-1,11.39,-7.28,{trim:3});
      m.box(17,.37,7.2,white,-1,27.82,-6.2);
      for(let i=0;i<7;i++){
        const u=i*3.27-9.81;
        if(i===3 && near) {
          m.box(3.24,2.96,.35,"#674939",u,.16,-1.91);
          for(const side of sides) {
            m.box(.88,2.88,.34,"#e6ceab",u+side*.991,.18,-1.67,{trim:1});
            m.box(.68,2.66,.14,"#b68160",u+side*.991,.286,-1.464);
            m.box(.53,1.71,.12,"#fff1ca",u+side*.991,.66,-1.38,{glow:NIGHT});
          }
          m.box(1.16,2.76,.12,brass,u,.14,-1.676);
          m.pane(.97,2.57,"#544b41",u,.197,-1.6,{trim:5});
          m.box(.042,.68,.057,"#fbd9a7",u-.29,1.09,-1.54);
        } else {
          m.pane(3.12,2.91,i%2?glass:"#3d5057",u,.13,-2.072,{trim:5});
          if(near)for(const d of [-1,0,1])m.box(.06,2.97,.08,brass,u+d,.14,-2.02);
        }
        if(near) {
          // Low lamps on the oak soffit. Leave sightlines into the
          // lounge between the stone piers and the upholstered benches.
          m.cyl(.076,.112,.118,8,brass,u,3.029,-.81);
          m.cyl(.146,.136,.144,10,"#ffdf9a",u,2.89,-.81,{glow:NIGHT});
          for(const h of [2.877,2.997])m.cyl(.153,.153,.031,10,brass,u,h,-.81);
          if(i!==3) {
            m.box(.29,2.99,.614,limestone,u-1.46,.14,-1.786,{trim:1});
            m.box(2.97,.307,.41,"#e4c79c",u,2.81,-1.862,{trim:2});
            m.box(2.86,.061,.204,"#ffe3a6",u,2.76,-1.827,{glow:NIGHT});
            for(const s of sides) {
              m.box(.292,2.61,.19,i%2?"#d7b07c":"#e2c89d",u+s*1.185,.16,-1.89);
              m.box(.055,2.6,.09,"#b28f64",u+s*1.118,.16,-1.771);
            }
            m.box(2.71,.348,.68,"#755746",u,.119,-1.606,{trim:2});
            m.box(2.71,.149,.692,"#e2cfb4",u,.459,-1.599);
            m.box(2.69,.51,.198,"#d5be9c",u,.586,-1.804);
            for(const s of sides)m.box(.42,.421,.153,s<0?"#1c8b94":"#2f6771",u+s*.891,.605,-1.609,{rz:s*.115});
            if(!(i%2)) {
              m.box(1.91,1.49,.094,"#997856",u,1.168,-1.914);
              m.pane(1.839,1.43,"#ccb48b",u,1.19,-1.852);
              for(let j=0;j<3;j++){
                const shelf=1.196+j*.457;
                m.box(1.866,.052,.184,"#805636",u,shelf,-1.797,{trim:2});
                for(let k=-4;k<=4;k++){
                  const tone=["#416358","#874733","#e6c47f","#4f4337"][(k+4+j)%4];
                  const h=.171+hash2(j,k)*.093;
                  m.cyl(.058,.051,h,6,tone,u+.192*k,shelf+.049,-1.796);
                  m.cyl(.038,.019,.098,6,tone,u+.192*k,shelf+.049+h,-1.796);
                }
              }
            }
          }
        }
        for(let j=0;j<2;j++) {
          const h=4.17+j*3.43;
          const accent=(i===1||i===3||i===5)&&!j;
          m.pane(1.48,1.96,glass,u,h,.022,{trim:5});
          for(const s of sides) {
            m.box(.43,1.93,.13,accent?joinery:"#637575",u+s*1,h,.06);
            if(near)for(let k=1;k<8;k++)m.box(.405,.032,.044,"#473e3d",u+s,h+k*.234,.134);
          }
          m.box(1.76,.113,.38,pale,u,h-.1,.15);
          m.box(.054,1.96,.09,accent?joinery:white,u,h,.073);
          if(!accent)continue;
          m.box(2.49,.17,1.33,pale,u,h-.146,.64);
          m.box(2.42,.061,.07,iron,u,h+.94,1.26);
          for(const s of sides)m.box(.06,.061,1.18,iron,u+s*1.18,h+.94,.67);
          for(let q=-7;q<=7;q++)m.box(.029,.954,.034,iron,u+q*.166,h,1.26);
          for(let q=0;q<12;q++){
            const p=t=>[u+.79*Math.cos(t*Math.PI/12),h+1.99+.79*Math.sin(t*Math.PI/12),.11];
            m.beam(p(q),p(q+1),.075,white);
          }
          for(let q=-4;q<=4;q++) {
            const height=Math.sqrt(.74*.74-(q*.16)**2);
            m.pane(.163,height,joinery,u+q*.16,h+1.955,.065);
          }
        }
      }
      for(let i=0;i<=7;i++){
        const u=(i-3.5)*3.27;
        m.cyl(.2,.158,3.14,10,"#efdebf",u,0,.01);
        for(const h of [.08,.24,2.94,3.06])m.cyl(.26,.24,.13,10,pale,u,h,.01);
      }
      for(let j=0;j<5;j++){
        const h=11.39+j*3.27;
        m.box(20.56,.18,1.53,white,-1,h,-1.25);
        for(let i=0;i<6;i++){
          const u=i*3.32-9.31;
          m.pane(2.58,2.27,"#536872",u,h+.29,-1.84,{trim:5});
          m.box(.124,3.24,1.38,white,u-1.68,h,-1.23);
          m.pane(3.13,.85,"#7d9297",u,h+.19,-.54,{trim:5});
          m.box(3.31,.047,.047,iron,u,h+1.05,-.53);
        }
      }
      if(!near)return;
      // Raised metal letters on the lintel over the café.
      m.box(7.89,.641,.065,"#f1e6ce",0,3.053,.798);
      m.beam([-1.694,3.62,.859],[-1.591,3.683,.859],.024,"#244452");
      const letters=["44040040","002440 1131","000444 0232","44040040 0232","","0444413001",
        "040110304144","040040","2420","002440 1131","00044044","2420"];
      letters.forEach((letter,i)=>{
        if(!letter)return;
        for(const line of letter.split(" ")){
          const p=j=>[(i-5.5)*.58+(line[j]-2)*.094,3.129+line[j+1]*.121,.858];
          for(let k=2;k<line.length;k+=2)m.beam(p(k-2),p(k),.026,"#244452");
        }
      });
      for(let i=0;i<6;i++){
        const u=(i<3?i-3:i-2)*3.27;
        m.cyl(.36,.36,.05,12,"#bcaa91",u,.85,-.32);
        m.cyl(.06,.076,.78,8,white,u,.11,-.32);
        for(const s of sides) {
          m.cyl(.099,.112,.022,10,white,u+s*.172,.898,-.31);
          m.cyl(.052,.073,.095,10,white,u+s*.172,.918,-.31);
          m.cyl(.064,.064,.006,10,"#643320",u+s*.172,1.012,-.31);
        }
        for(const s of sides){
          const a=u+s*.692;
          m.box(.44,.092,.46,"#e7dbc9",a,.49,-.31);
          for(const b of sides) {
            m.beam([a+s*.236,.76,-.31+b*.216],[a-s*.157,.723,-.31+b*.216],.025,"#495259");
            m.beam([a-s*.157,.723,-.31+b*.216],[a-s*.163,.513,-.31+b*.216],.018,"#495259");
          }
          for(let j=-3;j<=3;j++)m.beam([a+s*.196,.52,-.31+j*.067],[a+s*.258,.979,-.31+j*.067],.019,"#495259");
          for(const h of [.681,.79,.966])m.box(.036,.036,.468,"#495259",a+s*(.196+(h-.52)*.142),h,-.31);
          for(const b of sides)for(const c of sides)m.beam([a+b*.19,.11,-.31+c*.19],[a+b*.14,.5,-.31+c*.14],.024,brass);
        }
      }
      for(const u of [4.93,8.26]){
        m.cyl(.045,.034,2.44,8,iron,u,.04,2.12);
        m.cyl(1.47,.106,.37,8,"#eee0be",u,2.38,2.12);
        m.cyl(1.47,1.47,.166,8,"#ded0ae",u,2.218,2.12);
        m.cyl(.525,.524,.07,10,"#765442",u,.821,2.12);
        for(const s of sides){
          const a=u+s*.77;
          m.box(.486,.08,.47,"#d7c1a5",a,.45,2.13);
          for(const b of sides)for(const c of sides)m.beam([a+b*.206,.012,2.13+c*.21],[a+b*.169,.46,2.13+c*.175],.024,"#836347");
          for(const b of sides)m.box(.39,.037,.046,iron,a+s*.034,.696,2.13+b*.203);
          for(let j=-3;j<=3;j++)m.beam([a+s*.188,.517,2.13+j*.071],[a+s*.253,.917,2.13+j*.071],.028,"#44484b");
          m.box(.05,.052,.489,iron,a+s*.257,.918,2.13);
        }
      }
      m.box(.78,1.02,.092,brass,2.92,.06,2.77,{ry:-.68});
      m.box(.69,.93,.107,"#223a40",2.92,.116,2.77,{ry:-.68});
      for(let i=0;i<8;i++)m.box(i===7?.34:i%3?.48:.414,i===7?.064:.014,.01,"#f6e2c6",2.88,.217+i*.099,2.82,{ry:-.68});
      for(const u of [-9.95,-2.18,9.99]) {
        m.cyl(.24,.31,.49,10,"#957953",u,.13,.36);
        for(let i=0;i<6;i++)m.blob(.179,.376,.179,i%2?"#649041":"#4a692f",u+.201*Math.sin(i),.89+.114*Math.cos(3*i),.36+.219*Math.cos(i));
      }
    },3.35);
    W3D.block(...at(6.6,wall-7),23,14.2,angle,0,32);
    for(const t of [11.53,14.86])W3D.block(...at(t,wall+2.12),1.91,.82,angle);
    // Asphalt lettering at the loading bay, aligned with the kerb.
    put(...at(14,-2.08),angle,(m,near)=>{
      if(!near)return;
      const board={B:"000434433242413000 0232",O:"011030414334140301",A:"002440 1131",R:"000434433202 2240",
        D:"00043443413000",I:"2420 0444 0040",N:"00044044",G:"440400404222"};
      for(const [i,c] of [..."BOARDING"].entries())for(const line of board[c].split(" ")) {
        const p=k=>[(i-3.5)*.892+(line[k]-2)*.135,.022,(2-line[k+1])*.194];
        for(let j=2;j<line.length;j+=2)m.beam(p(j-2),p(j),.022,"#c4bb9d");
      }
      for(let i=-5;i<=5;i++)m.floor(1.13,.09,"#eae1c5",i*1.68,.025,.83);
    },3.35);
    // Parked northbound cars opposite a southbound bus with its doors
    // on the sea side. Leave the lettering and approach to the café clear.
    put(...at(24,2.27),angle,(m,near)=>{
      tritonPlaza.bus(m,near);
      if(!near)return;
      m.box(.046,.147,2.33,"#324048",-5.408,.399);
      m.box(.052,.104,.59,"#f9e5b7",-5.431,.607);
      m.box(.065,.126,2.33,"#435843",-5.408,.938);
      for(const s of sides) {
        m.beam([-5.437,1.08,s*.44],[-5.438,1.64,s*.97],.018,"#242729");
        m.beam([-5.437,1.19,s*.47],[-5.438,1.79,s*1.04],.018,"#242729");
      }
    },3.35);
    W3D.block(...at(24,2.27),10.81,2.5,angle,3.35,6.63);
    for(const [t,seed] of [[22.98,104],[29.13,52]]) {
      const car=maltaCars.spec(seed);
      put(...at(t,-1.83),angle+Math.PI,(m,near)=>maltaCars.draw(m,car,!near));
      W3D.block(...at(t,-1.83),car.length,1.76,angle,3.35,5.02);
    }
    // Projecting bus island, slatted shelter roof and brick lower quay.
    const [a,b]=at(22,10.38);
    put(a,b,angle,(m,near)=>{
      m.box(5.1,.38,3.85,pale,0,-.255,.88,{trim:3});
      m.box(5.18,.079,1.24,"#ad9983",0,-.335,2.18);
      for(const s of sides) {
        m.box(.38,1.69,.89,"#a7947c",s*1.74,-2,1.94,{trim:1});
        m.box(.476,.29,1.08,"#89715b",s*1.74,-1.779,1.96,{trim:1});
        m.beam([s*1.74,-1.43,2.21],[s*1.74,-.413,2.796],.155,"#c4af95");
      }
      m.box(3.9,.114,1.91,"#879291",0,2.53,.12);
      for(const s of sides)for(const d of [-.66,.86])m.box(.088,2.51,.088,"#788485",s*1.84,.08,d);
      m.box(3.7,.091,.38,"#849092",0,.56,.59);
      for(const s of sides)m.box(.08,.58,.37,iron,s*1.29,0,.59);
      if(!near)return;
      for(let i=-11;i<=11;i++)m.box(.04,.07,1.88,white,i*.16,2.64,.12);
      for(let i=0;i<=4;i++)m.box(3.6,.043,.047,"#b9c8c4",0,.67+i*.38,.86);
      m.box(.062,1.91,1.34,"#4b615f",1.83,.39,.08);
      m.box(.075,1.79,1.19,white,1.83,.44,.08);
      m.box(.081,.247,1.19,"#78a63b",1.83,1.983,.08);
      for(let j=0;j<11;j++)m.box(.083,.024,.92,"#77868f",1.83,.65+j*.112,.08);
    },3.35);
    W3D.block(...at(22,11.18),3.74,.69,angle);
    const path=[[-4,10.9],[9,11.9],[19.47,11.9],[19.47,13.08],[24.53,13.08],[24.53,12.27],[34,12.36],[45,13.9]];
    walk(path.map(([t,d])=>at(t,d)).reverse(),false,3.35,[3,4,5]);
    // Carry the road footway over the abrupt break in the coarse
    // shoreline elevation grid, keeping a level path to the shelter.
    put(...at(18,10.51),angle,(m,near)=>{
      m.box(31,3.6,3.16,"#c7ab82",0,-3.55,0,{trim:1});
      m.box(31,.073,3.19,"#dfc8aa",0,.05,0);
      if(!near)return;
      // Dark mortar around the drains and salt-stained coping stones.
      for(let i=-19;i<=19;i++) {
        const u=i*.789;
        m.box(.774,.178,.235,i%3?"#d2bc9e":"#bba488",u,-.181,1.51,{trim:1});
        if(i%5)continue;
        m.pane(.32,.135,"#56493b",u,-.392,1.603);
        for(let j=-3;j<=3;j++) {
          const h=.076+hash2(i,j)*.47;
          m.pane(.041,h,j%2?"#98846a":"#ab906e",u+.048*j,-.392-h,1.591);
        }
      }
    },3.35);
    W3D.plat(...at(18,10.51),31,3.19,angle,3.473);
    W3D.plat(...at(22,12.61),5.1,1.15,angle,3.475);
    // Slabs and benches below the high road, against dressed masonry.
    put(...at(18,14.2),angle,(m,near)=>{
      m.box(31,2.69,4.49,"#b28271",0,-2.66,.01,{trim:3});
      if(!near)return;
      for(let j=0;j<21;j++)m.floor(30.97,.186,j%3?"#a2786c":"#a97f72",0,.036,.2*j-2,{trim:3});
      for(const u of [-12,-6,-.32,8.32,11]){
        for(const s of sides)m.box(.084,.438,.59,iron,u+s*.76,.02,-1.54);
        for(let i=0;i<4;i++){
          m.box(1.89,.058,.111,"#72473d",u,.459,-1.79+.131*i);
          m.box(1.89,.117,.058,"#72473d",u,.541+.132*i,-1.79);
        }
      }
    },1.565);
    W3D.plat(...at(18,14.2),31,4.49,angle,1.601);
    W3D.block(...at(18,12.03),31,.29,angle,-.16,3.72);
    // Carry the lower promenade up to the north end at pavement level.
    for(let i=0;i<10;i++) {
      const t=29.81+i*.39,d=14.43,top=1.601+.175*(i+1);
      put(...at(t,d),angle,m=>{
        m.box(.396,1.93,3.68,"#dbbd90",0,-1.93,0,{trim:1});
        m.box(.093,.057,3.69,"#f2e5c9",-.153,-.057);
      },top);
      W3D.plat(...at(t,d),.393,3.68,angle,top);
    }
  }
  function spinola() {
    // Reading from across the water, the inversion puts the uprights in
    // position to read in the reflection. Use open strokes, no sign texture.
    juliani();
    const loveX=40675.9,loveZ=20086.8,face=Math.PI-.61;
    put(loveX,loveZ,face,(m,near)=>{
      m.box(11.2,3.45,2.2,stone,0,-3.22,0,{trim:3});
      if(near) for(let i=-24;i<=24;i++)
        m.box(.222,.06,2.17,i%3?"#897263":"#9e8168",i*.227,.232,0,{trim:2});
      for(const s of sides) {
        m.box(5.38,4.1,1.29,stone,s*8.2,-3.92,0,{trim:1});
        m.box(5.48,.16,1.37,pale,s*8.2,.14);
        m.box(5.34,.079,.079,iron,s*8.18,1.31);
        for(let i=0;i<=6;i++) m.cyl(.047,.038,1.07,6,iron,s*(5.54+i*.878),.29);
        if(!near) continue;
        const x=s*9.94;
        m.cyl(.18,.126,.58,8,iron,x,.29);
        m.cyl(.082,.056,2.19,8,iron,x,.86);
        m.cyl(.27,.31,.57,6,"#ffdc9b",x,3.05,0,{glow:NIGHT});
        m.cyl(.44,.07,.38,6,iron,x,3.62);
        for(let i=0;i<28;i++) m.box(.028,.99,.028,iron,s*(5.59+i*.19),.3);
      }
      // Travertine sawn with the bed upright: every face carries long, uneven
      // vertical streaks. Slabs are cut as thick outlines and set touching.
      const travertine="#cfc5b4", Z=.36, y0=.18, y1=3.72;
      const slab=(points,holes=[])=>{
        const v=p=>p.map(([x,y])=>new THREE.Vector2(x,y)), outer=v(points), inner=holes.map(v);
        const all=[...outer,...inner.flat()], tris=THREE.ShapeUtils.triangulateShape(outer,inner);
        for(const s of sides) {
          const k=m.n;
          m.room(all.length,tris.length*3);
          for(const p of all) m.v(p.x,p.y,s*Z,...rgbOf(travertine),24);
          for(const [a,b,c] of tris) s>0?m.t(k+a,k+b,k+c):m.t(k+a,k+c,k+b);
        }
        for(const ring of [points,...holes]) for(let i=0;i<ring.length;i++) {
          const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
          quad(m,[a,b,Z],[a,b,-Z],[c,d,-Z],[c,d,Z],"#bdb2a0",24);
        }
      };
      // Counter-clockwise as seen from the water, where local +x is right.
      const E=[[1.42,y0],[2.78,y0],[2.78,y0+.62],[2.03,y0+.62],[2.03,1.6],[2.66,1.6],[2.66,2.2],[2.03,2.2],[2.03,y1-.68],[2.78,y1-.68],[2.78,y1],[1.42,y1]];
      const A=[[-.33,y0],[.31,y0],[.545,2.12],[.78,y0],[1.42,y0],[.86,y1],[.23,y1]];
      const oval=(q,h,n,flip)=>Array.from({length:n},(_,i)=>{const a=(flip?-1:1)*TAU*i/n;return [-1.17+q*Math.cos(a),(y0+y1)/2+h*Math.sin(a)];});
      const L=[[-2.62,y0],[-2.04,y0],[-2.04,y1-.72],[-1.62,y1-.72],[-1.62,y1],[-2.62,y1]].map(([x,y])=>[x-.1,y]);
      slab(E);slab(A);slab(oval(.92,(y1-y0)/2+.02,near?36:18),[oval(.4,1.12,near?28:14,true)]);slab(L);
      // Free-standing end slabs of the same stone, a little taller.
      for(const s of sides) {
        m.box(1.86,3.92,.78,travertine,s*4.02,.06,-.1,{trim:3});
        m.box(1.9,.02,.8,"#a99d8a",s*4.02,1.98,-.1);
      }
      if(near) {
        const streak=(x,y,w,h,z,i)=>m.pane(w,h,["#a89b87","#e2dacb","#998a75","#d9cfbd","#b3a692"][i%5],x,y,z,{ry:z<0?Math.PI:0,trim:3});
        for(const z of [-.494,.294]) for(const s of sides) for(let i=0;i<24;i++) {
          const h=.5+2.6*hash2(i,s+z), y=.1+(3.82-h)*hash2(i+3,s*5+z);
          streak(s*4.02+(hash2(i,s*9+z)-.5)*1.76,y,.012+.05*hash2(i,7),h,z,i);
        }
        // Streaks on the letters stay inside the solid strokes.
        const inside=(ring,x,y)=>{let q=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)q=!q;}return q;};
        const O=oval(.92,1.78,36),H=oval(.4,1.12,28);
        for(let i=0;i<150;i++) {
          const x=-2.7+5.46*hash2(i,31),y=y0+(y1-y0)*hash2(i,47),h=.25+.6*hash2(i,59);
          const solid=q=>inside(E,x,q)||inside(A,x,q)||inside(L,x,q)||(inside(O,x,q)&&!inside(H,x,q));
          if(![0,.2,.4,.6,.8,1].every(t=>solid(y+h*t))) continue;
          for(const z of [-Z-.006,Z+.006]) streak(x,y,.01+.035*hash2(i,3),h,z,i);
        }
      }
      if(near) {
        m.box(12.06,.236,1.32,"#bfa989",0,-.145,-1.704,{trim:3});
        m.box(7.66,.054,1.239,travertine,0,.089,-1.709,{trim:3});
        m.box(12.08,.058,.194,"#dbcbab",0,.088,-2.376);
        for(const s of sides) {
          // Pink paving flanks the travertine apron. Keep the central
          // approach clear between two low cast iron bollards.
          for(let k=0;k<3;k++) {
            m.floor(1.86,.398,k%2?"#b78272":"#ba8778",s*5.086,.143,-1.304-k*.414,{trim:3});
            m.floor(.303,.398,"#d5b99b",s*3.988,.143,-1.304-k*.414,{trim:3});
          }
          const u=s*4.029;
          m.cyl(.158,.122,.239,8,iron,u,.046,-1.841);
          m.cyl(.105,.084,.626,8,iron,u,.279,-1.841);
          m.cyl(.136,.113,.066,8,iron,u,.873,-1.841);
          m.blob(.111,.067,.111,iron,u,.935,-1.841);
          for(const j of sides)m.cyl(.039,.033,.085,6,"#655847",u+.132*j,.787,-1.841);
          // Inscription plate on each end slab.
          m.box(1.44,.62,.03,"#d8c9ab",4.02*s,1.16,-.5);
          for(let j=0;j<5;j++) m.box(1.08-.2*(j%2),.032,.012,"#6d6152",4.02*s,1.27+.09*j,-.52);
        }
        // Railing on the street side, hung with love locks.
        for(const y of [.36,1.2,1.32]) m.box(6.1,.054,.06,iron,0,y,-.68);
        for(let j=-16;j<=16;j++) m.box(.034,1.02,.034,iron,j*.186,.3,-.68);
        for(let j=0;j<70;j++) {
          const x=(hash2(j,2)-.5)*5.9, y=.34+.62*hash2(j,5)**2+(Math.abs(x-.3)<.3?.35*hash2(j,8):0);
          m.box(.075,.085,.05,["#b08a3e","#8d9196","#a4483c","#c9a24a","#5d6a7a"][j%5],x,y,-.73-.04*hash2(j,6));
        }
      }
    });
    const base=groundH(loveX,loveZ);
    W3D.block(loveX,loveZ,11.1,1.16,face,base-.25,base+4);
    for(const s of sides) {
      const [dx,dz]=turn(s*8.2,0,face);
      W3D.block(loveX+dx,loveZ+dz,5.37,.21,face,base-.25,base+1.32);
      W3D.plat(loveX+dx,loveZ+dz,5.37,1.36,face,base+.3);
    }
    for(const [x,z,ry] of [[40758,20065,.66],[40773,20075,1.19],[40810,20098,.65],
      [40797,20089,1.25],[40788,20064,.4],[40822,20105,-.38],[40843,20106,.27],
      [40743,20031,.86],[40756,20044,.56],[40693,20069,.41],[40702,20060,1.36],[40712,20053,1.13],
      [40719,20042,.86],[40722,20064,1.77],[40738,20053,1.27]])
      if(malta.distance(x,z)<-6) W3D.kit("luzzu",x,z,{ry,y:-.55,s:1.21,solid:false});
    // Fishing quay and timber landing alongside the existing luzzu field.
    const ry=-.43;
    put(40865,20046,ry,(m,near)=>{
      m.box(3.21,.34,12.3,"#755941",0,-.3,5.5,{trim:2});
      if(near) for(let i=0;i<30;i++) m.box(3.3,.09,.384,"#b58d66",0,.04,i*.4-.41,{trim:2});
      for(const s of sides) for(let j=0;j<5;j++) {
        const v=j*2.83;
        m.cyl(.139,.144,4.79,8,"#473c37",s*1.49,-4,v);
        m.cyl(.15,.15,.12,8,white,s*1.49,.73,v);
        if(near) m.blob(.19,.46,.19,"#d7d0af",s*1.69,-.38,v,{rough:0});
      }
    },1.88);
    const [dx,dz]=turn(0,5.5,ry);
    W3D.plat(40865+dx,20046+dz,3.28,12.3,ry,2.01);
  }
  // A sheet laid over the ground. Local y=0 is the ground at the anchor.
  function drape(m,spot,u0,u1,nu,v0,v1,nv,paint,tag,lift=.09) {
    const base=groundH(spot.x,spot.z),k=m.n;
    m.room((nu+1)*(nv+1),6*nu*nv);
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
      const u=lerp(u0,u1,i/nu),v=lerp(v0,v1,j/nv),[x,z]=from(spot,u,v);
      m.v(u,groundH(x,z)-base+lift,v,...rgbOf(paint(u,v,i,j)),tag);
    }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++) {
      const a=k+j*(nu+1)+i,b=a+nu+1;m.t(a,b,b+1);m.t(a,b+1,a+1);
    }
  }
  function urn(m,x,y,z) {
    m.box(.5,.42,.5,pale,x,y,z,{trim:3});
    m.cyl(.13,.1,.18,7,pale,x,y+.42,z,{glow:24});m.cyl(.12,.36,.4,10,pale,x,y+.58,z,{glow:24});
    m.cyl(.31,.27,.16,10,"#d9c295",x,y+.98,z,{glow:24});m.cyl(.42,.42,.08,10,pale,x,y+1.13,z,{glow:24});
  }
  // Il-Belveder, the baroque garden pavilion of the Spinola estate.
  function belvedere(m,near) {
    const warm="#d3b07c", soot="#8d7855", hole="#2d2720", col=(x,z,y,h,q)=>{
      m.box(q*2.7,.16,q*2.7,pale,x,y,z,{trim:3});m.cyl(q*1.2,q*1.12,.16,near?14:8,pale,x,y+.16,z,{glow:24});
      m.cyl(q,q*.84,h-.62,near?14:7,"#dfc698",x,y+.3,z,{glow:24});
      m.cyl(q*.92,q*1.2,.16,near?14:8,pale,x,y+h-.34,z,{glow:24});m.box(q*2.6,.18,q*2.6,pale,x,y+h-.18,z,{trim:3});
    };
    const bank=(x0,z0,x1,z1,y,h,out,c=pale)=>{const l=Math.hypot(x1-x0,z1-z0);m.box(l+out*.8,h,out,c,(x0+x1)/2,y,(z0+z1)/2,{ry:-Math.atan2(z1-z0,x1-x0),trim:3});};
    m.at(pavilion.x,pavilion.floor,pavilion.z,pavilion.ry);
    for(const s of sides) {
      const x=s*5.05;
      // Rough plinth, arched bay with its keystone, and a giant order.
      m.box(3.35,2.05,.7,warm,x,-.7,.22,{trim:1});m.box(3.5,.16,.86,pale,x,1.35,.24,{trim:3});
      archWall(m,x-1.55,x+1.55,1.5,5.9,.02,.42,x,.62,3.75,near?10:6,"#d9bd8b","#a98a5c");
      m.box(1.24,2.9,.05,hole,x,1.5,.2);m.box(1.24,.95,.06,hole,x,3.7,.16);
      m.box(1.2,1.35,.07,"#cdbd9d",x,1.5,.25,{trim:2});
      archBand(m,x,3.75,.62,.9,.42,.07,near?10:6);m.box(.26,.5,.2,pale,x,4.3,.45,{tx:1.25});
      for(const t of sides) { m.box(.42,.14,.14,pale,x+t*.8,3.66,.46);m.box(.36,4.3,.12,pale,x+t*1.3,1.5,.44,{trim:3}); }
      col(s*3.72,.82,1.51,4.4,.25);col(s*6.38,.82,1.51,4.4,.25);
      for(const t of [3.72,6.38]) m.box(.8,2.1,.8,warm,s*t,-.7,.82,{trim:1});
      m.box(3.4,.3,1.3,pale,x,5.9,.5,{trim:3});m.box(3.3,.36,1.15,"#d9bd8b",x,6.2,.45,{trim:3});
      m.box(3.6,.14,1.55,pale,x,6.56,.55,{trim:3});m.box(3.85,.15,1.8,pale,x,6.7,.6,{trim:3});
      // Plain square room above, with an unglazed opening.
      m.box(3.05,4.5,3.4,warm,x,6.8,-1.32,{trim:1});m.box(3.2,.14,3.55,pale,x,11.25,-1.32,{trim:3});
      m.box(1,1.75,.1,hole,x,8.35,.35);m.box(1.2,.1,.14,pale,x,8.25,.38);
      urn(m,s*6.1,6.85,.95);if(near) urn(m,s*3.9,6.85,.95);
      m.box(.1,1.4,1,hole,s*6.56,9.3,-1.4);
      if(near) for(let i=0;i<9;i++) m.pane(.1+.2*hash2(i,s),.3+.7*hash2(i,7),soot,x+(hash2(i,s+4)-.5)*2.8,10.95-.3-.7*hash2(i,7),.392,{trim:1});
    }
    // Curved wall: two string courses follow it round behind the terrace.
    for(let i=1;i<concave.length;i++) {
      const [a,b]=[concave[i-1],concave[i]];
      bank(...a,...b,5.05,.2,.62);bank(...a,...b,4.72,.2,.5,"#d9bd8b");
    }
    // Middle bay: arched door between paired columns, balcony door above.
    m.box(3.9,3.9,.3,"#d9bd8b",0,1.15,-3.42,{trim:1});
    for(const s of sides) { m.box(.72,3.2,.08,hole,s*1.33,1.3,-3.25);col(s*1.33,-3.05,1.15,3.55,.17);m.box(.3,3.55,.26,pale,s*1.83,1.15,-3.2,{trim:3});m.box(.22,3.55,.22,pale,s*.84,1.15,-3.2,{trim:3}); }
    m.box(1,2,.06,"#a88763",0,1.15,-3.24,{trim:2});m.box(1,.68,.05,hole,0,3.15,-3.25);
    archWall(m,-.75,.75,1.15,4.7,-3.26,-3.14,0,.5,3.3,near?10:6,"#dfc698","#a98a5c");m.box(.2,.4,.16,pale,0,3.78,-3.1,{tx:1.3});
    m.box(4.3,.34,.95,pale,0,4.7,-3.12,{trim:3});m.box(4.6,.14,1.35,pale,0,5.04,-2.98,{trim:3});
    m.box(1.15,2.35,.1,hole,0,5.2,-3.4);for(const s of sides) m.box(.12,2.5,.2,pale,s*.64,5.2,-3.36);m.box(1.5,.14,.26,pale,0,7.6,-3.34);
    for(const y of [5.32,6.12]) { m.box(3.9,.045,.045,iron,0,y,-2.4);for(const s of sides) m.box(.045,.045,.9,iron,s*1.95,y,-2.85); }
    for(let i=0;i<=(near?26:9);i++) m.box(.028,.95,.028,iron,(i/(near?26:9)-.5)*3.9,5.18,-2.4);
    // Terrace with its balustrade, open at the middle for the steps.
    m.box(6.9,1.85,4,warm,0,-.7,-1.75,{trim:1});m.box(7,.1,4.1,"#c9b48d",0,1.09,-1.72,{trim:3});
    for(const s of sides) {
      for(const u of [.98,3.05]) m.box(.44,1.04,.4,pale,s*u,1.15,.02,{trim:3});
      m.box(1.7,.14,.36,pale,s*2.02,1.19,.02,{trim:3});m.box(2.5,.15,.42,pale,s*2.02,2.13,.02,{trim:3});
      if(near) for(let i=0;i<5;i++) {
        const u=s*(1.38+i*.32);
        m.cyl(.06,.115,.3,8,pale,u,1.33,.02,{glow:24});m.cyl(.115,.05,.28,8,pale,u,1.63,.02,{glow:24});m.cyl(.05,.09,.22,8,pale,u,1.91,.02,{glow:24});
      } else m.box(1.5,.8,.12,"#b49467",s*2.02,1.33,.02);
    }
    for(let j=0;j<6;j++) m.box(1.5+.12*j,.21,.34,j%2?"#b9a27a":"#c9b48d",0,.94-.19*j,.38+.3*j,{trim:3});
    if(near) for(let i=0;i<26;i++) { const u=(i/25-.5)*13;if(Math.abs(u)>1.4) m.tuft(u,-.02,.75+.9*hash2(i,5)+(Math.abs(u)>3?.5:0),.35+.3*hash2(i,3),"#5b7434","#94a653"); }
  }
  // Stone wall standing on the slope of the street. The rough kind is laid
  // in uneven courses of field stones that stick out by different amounts.
  function rubble(m,near,spot,len,high,seed,rough=true) {
    const base=groundH(spot.x,spot.z),n=Math.ceil(len/2.1),w=len/n;
    for(let i=0;i<n;i++) {
      const u=(i+.5)*w-len/2,[x,z]=from(spot,u,0),y=groundH(x,z)-base,h=high+(rough?.24:.04)*(hash2(i,seed)-.5);
      m.box(w+.02,h+1,.5,rough?"#8f7a58":"#c9aa76",u,y-1,0,{trim:1});
      m.box(w+.04,.16,.62,i%2?"#9a8764":"#85765a",u,y+h-.06,0,{trim:3});
      if(!near || !rough) continue;
      for(const f of sides) for(let y0=0,j=0;y0<h-.12;j++) {
        const t=Math.min(h-y0,.2+.24*hash2(i*3+j,seed+f));
        for(let a=-w/2,k=0;a<w/2-.1;k++) {
          const q=Math.min(w/2-a,.24+.46*hash2(i*7+k,j+seed*3)),e=hash2(k+i*5,j*3+seed);
          m.box(q-.05-.04*e,t-.05-.05*hash2(k,j+i),.06+.17*e,["#b39c74","#a08a66","#c0aa82","#94805f","#ab9168"][Math.floor(e*5)],u+a+q/2,y+y0+.03*hash2(k+j,i),f*.24,{ry:f*.09*(hash2(j,k+i)-.5),tx:.86+.14*e,trim:3});
          a+=q;
        }
        y0+=t;
      }
    }
  }
  function rubbleSolid(spot,len,high) {
    const n=Math.ceil(len/3);
    for(let i=0;i<n;i++) { const [x,z]=from(spot,(i+.5)*len/n-len/2,0),y=groundH(x,z);W3D.block(x,z,len/n,.6,spot.ry,y-1,y+high); }
  }
  // Loft a hull from stern to bow: keel, chine, waterline and gunwale.
  function hull(m,near,L,B,H,paint) {
    const n=near?14:7, ring=t=>{
      const b=B/2*Math.min(1,.8+t)*Math.pow(Math.max(0,1-Math.pow(t,3.2)),.62), sheer=H*(.86+.3*t*t), keel=H*.62*smooth(.66,1.02,t), z=(t-.42)*L;
      const at=(q,k)=>[b*q,lerp(keel,sheer,k),z+.28*t*t*k*L*.3];
      return [at(0,0),at(.62,.2),at(.86,.46),at(.98,.8),at(1.04,1)];
    };
    const A=Array.from({length:n+1},(_,i)=>ring(i/n)), flip=([x,y,z])=>[-x,y,z];
    for(let i=0;i<n;i++) for(let k=0;k<4;k++) {
      const [a,b,c,d]=[A[i][k],A[i+1][k],A[i+1][k+1],A[i][k+1]];
      quad(m,b,a,d,c,paint[k],1);quad(m,flip(a),flip(b),flip(c),flip(d),paint[k],1);
    }
    // Transom and deck, seen from above.
    for(let k=0;k<4;k++) quad(m,flip(A[0][k]),flip(A[0][k+1]),A[0][k+1],A[0][k],paint[k],1);
    for(let i=0;i<n;i++) quad(m,flip(A[i][4]),A[i][4],A[i+1][4],flip(A[i+1][4]),"#dfe2dc",24);
    for(let i=0;i<n;i++) for(const f of [p=>p,flip]) m.beam(f(A[i][4]),f(A[i+1][4]),.07,"#f3f2ec");
    return A;
  }
  function stored(m,near,paint,cabin,frame) {
    const L=6.9,B=2.5,H=1.75,up=.62;
    const {x,y,z,ox,oz,ry}=m, A=(m.at(x+ox,y+up,z+oz,ry),hull(m,near,L,B,H,paint));
    // Wheelhouse with raked glass, coaming and pulpit rail.
    m.box(1.7,.55,2.5,"#eef0ea",0,H*.9,.2,{trim:3});
    if(cabin) {
      m.box(1.6,1.45,1.6,paint[3],0,H*.9+.5,-.3,{tz:.86,trim:3});m.box(1.8,.12,2.1,"#f3f2ec",0,H*.9+1.95,-.35,{trim:3});
      for(const s of sides) m.pane(1.05,.62,"#22323c",s*.79,H*.9+1.12,-.3,{ry:s*Math.PI/2,glow:2});
      for(const s of sides) m.pane(.66,.62,"#22323c",s*.38,H*.9+1.12,.47,{glow:2});
    } else { m.box(1.62,.42,.08,"#eef0ea",0,H*.9+.5,1.12,{tx:.9,trim:3});m.pane(1.36,.3,"#22323c",0,H*.9+.55,1.17,{glow:2}); }
    if(near) for(const s of sides) {
      const f=q=>[s*q[0]*.92,q[1]+.5,q[2]],n=A.length-2;
      for(let i=Math.ceil(n*.5);i<n;i++) { m.beam(f(A[i][4]),f(A[i+1][4]),.022,"#c9ced0");m.beam([s*A[i][4][0]*.96,A[i][4][1],A[i][4][2]],f(A[i][4]),.018,"#c9ced0"); }
      for(let j=0;j<3;j++) m.beam([s*B*.525,H*.74-j*.12,1],[s*B*.5,H*.76-j*.12,1.75],.018,white);
    }
    m.at(x+ox,y,z+oz,ry);
    // Trailer: two long members, cross beams, props and road wheels.
    for(const s of sides) {
      m.beam([s*.75,.45,-2.7],[s*.6,.45,1.8],.07,frame);m.beam([s*.6,.45,1.8],[0,.4,4.4],.07,frame);
      for(const v of [-1.9,.9]) { m.beam([s*.95,.42,v],[s*1.12,1.32,v],.055,frame);m.box(.16,.34,.4,"#3b3f40",s*1.06,1.22,v,{ry:0}); }
      wheel(m,s*1.22,.34,-1,.34,.11,near?14:8,"#202324");wheel(m,s*1.23,.34,-1,.17,.115,8,"#b9bdbb");
    }
    for(const v of [-1.9,-1,.9]) m.box(2.3,.11,.11,frame,0,.36,v);
    m.box(.09,.44,.09,frame,0,0,4.2);
  }
  // Short words in strokes: each pair of digits is a line on a 3 by 3 grid
  // numbered from the top left.
  function name(m,word,w,h,x,y,z) {
    const glyphs={I:"17",L:"1779",Q:"1339977159",R:"1713366459",O:"13399771",N:"711993",F:"711346",A:"722946","-":"46"};
    const step=w/word.length;
    [...word].forEach((c,i)=>{
      const g=glyphs[c];
      for(let k=0;k<g.length;k+=2) {
        const p=n=>[x-w/2+(i+.18)*step+((n-1)%3)*step*.32,y+h*(1-Math.floor((n-1)/3)/2),z];
        m.beam(p(+g[k]),p(+g[k+1]),.013,white);
      }
    });
  }
  // Around the fishing quay: boathouses, pavilion, palace gate, the old
  // vault on the street, a rubble boundary wall and boats laid up ashore.
  function oldSpinola() {
    const cream="#e6d9ad", hinge="#3c4244", yellow="#d8bb83";
    put(boats.x,boats.z,boats.ry,(m,near)=>{
      const n=12,w=boats.w/n,H=6.1,seg=near?12:6;
      drape(m,boats,-25.5,25.5,near?52:17,.05,8.4,near?11:4,(u,v,i,j)=>v>6.9?(hash2(i,3)>.45?"#4d4f39":"#5b5342"):hash2(i>>1,j)>.6?"#5d564b":["#8b8272","#7b7364","#968b78"][(i+j*2)%3],29,.14);
      m.box(boats.w,H+1.6,boats.d-.8,yellow,0,-1.6,-boats.d/2-.4,{trim:1});
      // End walls close the depth of the arches.
      for(const s of sides) m.box(.4,H+1.6,.86,yellow,s*(boats.w/2-.19),-1.6,-.44,{trim:1});
      m.box(boats.w+.2,.3,.85,pale,0,H-.62,-.32,{trim:3});m.box(boats.w+.1,.5,.42,yellow,0,H,-.35,{trim:1});m.box(boats.w+.15,.12,.56,pale,0,H+.5,-.35,{trim:3});
      for(let i=0;i<n;i++) {
        const x=(i+.5)*w-boats.w/2, r=1.42, spring=3.35, odd=i===4;
        archWall(m,x-w/2,x+w/2,-1.4,H-.3,-.8,0,x,r,spring,seg,i%3?yellow:"#d2b278","#b59562");
        archBand(m,x,spring,r,r+.24,0,.09,seg,"#e0c793");
        m.box(.5,H-.4,.16,"#e0c793",x+w/2,0,.02,{trim:1});m.box(.66,.16,.26,pale,x+w/2,spring-.1,.05);m.box(.62,.3,.28,pale,x+w/2,0,.05);
        // Fanlight of small panes over a planked double door.
        m.box(2*r,r+.1,.05,"#49545a",x,spring,-.5,{glow:0});m.box(2*r,.16,.2,cream,x,spring-.14,-.36);
        const bars=near?5:3;
        for(let j=1;j<bars;j++) { const u=(j/bars*2-1)*r;m.box(.05,Math.sqrt(r*r-u*u),.07,"#eee8d2",x+u,spring,-.44); }
        for(const y of [.45,.9]) m.box(2*Math.sqrt(r*r-y*y),.05,.07,"#eee8d2",x,spring+y,-.44);
        if(odd) { m.box(2*r,spring-.1,.05,"#1d1b19",x,0,-.6);for(const s of sides) m.box(.09,spring-.15,1.15,"#8e9ba0",x+s*(r-.02),0,.4,{trim:2}); continue; }
        for(const s of sides) {
          m.box(r-.03,spring-.15,.1,i%5===2?"#e3d5a6":cream,x+s*r/2,.03,-.38,{trim:3});
          if(!near) continue;
          for(let j=1;j<7;j++) m.box(.018,spring-.2,.01,"#a5956a",x+s*j*r/7,.05,-.325);
          for(const y of [.34,1.72,2.98]) { m.box(1.02,.075,.03,hinge,x+s*(r-.52),y,-.315);m.box(.1,.2,.09,hinge,x+s*(r-.03),y-.06,-.3); }
          m.box(.05,.34,.05,hinge,x+s*.09,1.5,-.3);
        }
        if(near) { m.box(.42,.05,.05,hinge,x,1.86,-.29);if(i%2) m.box(1.9,.2,.05,"#a86f4a",x,.04,-.32); }
      }
      if(near) for(let i=0;i<60;i++) m.pane(.16+.16*hash2(i,3),.12+.16*hash2(i,6),i%2?"#a98d5d":"#dcc593",(Math.floor(hash2(i,1)*13)-6)*w+(i%2?.42:-.42),.2+2.4*hash2(i,9),.012,{trim:1});
    });
    {
      const y=groundH(boats.x,boats.z),[x,z]=from(boats,0,-boats.d/2-.1);
      W3D.block(x,z,boats.w,boats.d-.2,boats.ry,y-2,y+6.1);W3D.plat(x,z,boats.w,boats.d-.2,boats.ry,y+6.1);
      // Terrace and steps of the pavilion.
      const f=pavilion.floor,plat=(u,v,w,d,h)=>{const [a,b]=from(pavilion,u,v);W3D.plat(a,b,w,d,pavilion.ry,f+h);};
      plat(0,-1.7,6.9,4,1.19);for(let j=0;j<6;j++) plat(0,.38+.3*j,1.5+.12*j,.34,1.15-.19*j);
      for(const s of sides) {
        let [a,b]=from(pavilion,s*2.02,.02);W3D.block(a,b,2.5,.4,pavilion.ry,f-1,f+2.28);
        [a,b]=from(pavilion,s*5.05,.55);W3D.block(a,b,3.5,1.3,pavilion.ry,f-1,f+6.8);
      }
    }
    // Palace gate at the head of the lane. Its leaves stand open.
    const gateway={x:40741.2,z:19961.2,ry:2.829}, gy=groundH(gateway.x,gateway.z);
    put(gateway.x,gateway.z,gateway.ry,(m,near)=>{
      const W=1.05;
      for(const s of sides) {
        const x=s*(W+.47);
        m.box(.94,4.1,.8,"#cfae77",x,-.8,0,{trim:1});m.box(1.1,1.4,.96,"#bf9f6a",x,-.8,0,{trim:1});
        for(let j=0;j<5;j++) m.box(1.08,.34,.96,"#d9bb85",x,.72+j*.5,0,{trim:3});
        m.box(1.14,.2,1,pale,x,3.22,0,{trim:3});
        // Lantern on a curled bracket.
        m.beam([x,2.35,.48],[x,2.42,.86],.028,iron);m.beam([x,2.12,.48],[x,2.42,.8],.02,iron);
        m.cyl(.09,.15,.34,6,"#f3dfae",x,2.5,.88,{glow:NIGHT});m.cyl(.2,.05,.16,6,iron,x,2.84,.88);m.cyl(.05,.1,.08,6,iron,x,2.42,.88);m.blob(.04,.06,.04,iron,x,3.03,.88,{rough:0});
        if(near) for(let j=0;j<6;j++) { const a=j*TAU/6;m.beam([x+.1*Math.cos(a),2.5,.88+.1*Math.sin(a)],[x+.16*Math.cos(a),2.84,.88+.16*Math.sin(a)],.012,iron); }
        // Wrought iron leaf, swung inward on its hinge.
        const t=1.25, at=(u,y)=>[s*(W-u*Math.cos(t)),y,-.2-u*Math.sin(t)];
        for(const y of [.1,1.2,2.55,2.95]) m.beam(at(0,y),at(1,y),.026,iron);
        for(let j=0;j<=(near?9:4);j++) m.beam(at(j/(near?9:4),.06),at(j/(near?9:4),3),.016,iron);
        if(near) for(let j=0;j<3;j++) for(const y of [.42,.86,1.5,2.05]) {
          const c=.18+j*.32,q=.13;
          for(let i=0;i<8;i++) { const a=i*TAU/8,b=(i+1)*TAU/8;m.beam(at(c+q*Math.cos(a),y+q*Math.sin(a)),at(c+q*Math.cos(b),y+q*Math.sin(b)),.012,iron); }
        }
      }
      m.box(4.1,.62,.8,"#d2b27c",0,3.4,0,{trim:1});m.box(4.4,.14,1.05,pale,0,3.98,0,{trim:3});m.box(4.65,.12,1.25,pale,0,4.12,0,{trim:3});
      m.roof(4.2,1.05,.85,"#d2b27c",0,4.24,0,{ry:0,ridge:.02,trim:1});
      for(const f of sides) for(const s of sides) m.beam([s*2.4,4.3,f*.44],[0,5.42,f*.44],.11,pale);
      quad(m,[-2.1,4.24,.42],[2.1,4.24,.42],[0,5.26,.42],[0,5.26,.42],"#c9a870",8);
      quad(m,[2.1,4.24,-.42],[-2.1,4.24,-.42],[0,5.26,-.42],[0,5.26,-.42],"#c9a870",8);
    });
    for(const s of sides) {
      let [x,z]=from(gateway,s*1.52,0);W3D.block(x,z,.95,.9,gateway.ry,gy-1,gy+4);
      [x,z]=from(gateway,s*4.4,0);const side={x,z,ry:gateway.ry};
      put(x,z,gateway.ry,(m,near)=>rubble(m,near,side,4.8,3.1,3+s,false));rubbleSolid(side,4.8,3.1);
    }
    // Boundary wall falling with the lane, returning along the main road.
    for(const [ax,az,bx,bz,h] of [[40687.4,19958.9,40701.2,19954.7,3.7],[40701.2,19954.7,40695,19965.8,3.5]]) {
      const len=Math.hypot(bx-ax,bz-az),wall={x:(ax+bx)/2,z:(az+bz)/2,ry:-Math.atan2(bz-az,bx-ax)};
      put(wall.x,wall.z,wall.ry,(m,near)=>{
        rubble(m,near,wall,len,h,h*10);
        const [x,z]=from(wall,len/2,0);
        m.box(.72,h+1.3,.72,"#cfb07a",len/2,groundH(x,z)-groundH(wall.x,wall.z)-1,0,{trim:1});
        if(len>13) { m.beam([-2,2.6,0],[-2,2.52,-.75],.09,"#b89a68");m.beam([-2,2.35,0],[-2,2.3,-.6],.06,"#a98a58"); }
      });
      rubbleSolid(wall,len,h);
    }
    // One low storey of an old vault, now a pizzeria with an invented name.
    const vy=groundH(vault.x,vault.z);
    put(vault.x,vault.z,vault.ry,(m,near)=>{
      const D=vault.d, H=u=>4.55-.05*u, floor=u=>{const [x,z]=from(vault,u,.2);return groundH(x,z)-vy;}, seg=near?14:7;
      m.box(vault.w,H(0)+3,D-.8,"#cbab74",0,-3,-D/2-.4,{trim:1});
      for(const s of sides) m.box(.4,H(s*7)+3,.8,"#cbab74",s*(vault.w/2-.19),-3,-.42,{trim:1});
      for(const [a,b,cx,r,rise] of [[-7.35,-1.2,-4.35,1.45,1.95],[-1.2,7.35,2.9,2.05,1.75]]) {
        const y=floor(cx)+.04,spring=y+rise;
        archWall(m,a,b,-3,H((a+b)/2),-.75,0,cx,r,spring,seg,"#d0b17b","#a4865a");
        archBand(m,cx,spring,r,r+.42,-.01,.05,seg,"#dcc08c");
        m.box(2*r,r+rise+.1,.05,"#2f3c42",cx,y,-.42,{glow:2});
        m.box(2*r+.1,.12,.12,"#1f2224",cx,spring-.06,-.34);
        for(const s of sides) m.box(.1,rise,.12,"#1f2224",cx+s*(r-.06),y,-.34);
        if(r<2) { m.box(.07,rise,.1,"#1f2224",cx,y,-.34);for(const s of sides) m.box(.04,.7,.08,"#aab2b5",cx+s*.16,y+.8,-.27); }
        else for(let j=0;j<2;j++) m.box(2*r-.1,.03,.02,"#cfd8da",cx,y+.95+j*.42,-.36);
        // Threshold down to the sloping pavement.
        m.box(2*r,3,.8,"#b7a27c",cx,y-3,-.4,{trim:3});
      }
      m.box(vault.w+.3,.26,.72,"#8d7b5b",0,H(0)-.02,-.26,{trim:3.625});m.box(vault.w+.1,.3,.5,"#cbab74",0,H(0)+.2,-.35,{trim:1});
      for(const u of [-7.1,-1.2,7.1]) m.box(.8,H(0)+3,.18,"#c4a269",u,-3,.05,{trim:1});
      // Sign, menu case, floodlight, olive trees in pots and long planters.
      m.box(1.35,1.35,.14,"#5b2b33",-.1,2.75,.2);m.box(1.35,.42,.15,"#24262a",-.1,2.75,.205);
      if(near) name(m,"IL-QRONFLA",1.16,.2,-.1,2.86,.29);
      if(near) { for(let i=0;i<9;i++) { const a=i*TAU/9;m.blob(.16,.16,.03,"#d9604c",-.1+.2*Math.cos(a),3.66+.2*Math.sin(a),.28,{rough:0}); }m.blob(.12,.12,.04,"#f1c4a0",-.1,3.66,.3,{rough:0}); }
      m.box(.55,.9,.08,"#1f2224",-.1,floor(0)+1,.18);m.box(.42,.72,.03,"#d9d2bd",-.1,floor(0)+1.09,.225);
      m.box(.3,.2,.12,"#26292b",1.4,H(0)+.55,.12);
      const clay="#a5583c";
      for(const u of [.45,5.6]) {
        const y=floor(u);
        m.cyl(.27,.38,.62,near?12:8,clay,u,y,.62,{glow:24});m.cyl(.42,.42,.08,near?12:8,clay,u,y+.6,.62,{glow:24});
        m.cyl(.035,.03,1.1,6,"#6d5a45",u,y+.6,.62);
        for(let j=0;j<(near?6:3);j++) m.blob(.34,.36,.34,j%2?"#66784f":"#7b8b60",u+.2*Math.cos(j*2.2),y+1.75+.16*j,.62+.2*Math.sin(j*2.2),{rough:.3,glow:6});
      }
      for(let j=0;j<3;j++) {
        const u=1.75+j*1.15,y=floor(u);
        m.box(1.05,.4,.4,clay,u,y,.5,{trim:3});for(let k=0;k<3;k++) m.blob(.26,.24,.24,k%2?"#466434":"#56753f",u+(k-1)*.32,y+.58,.5,{rough:.3,glow:6});
      }
    });
    {
      const [x,z]=from(vault,0,-vault.d/2);
      W3D.block(x,z,vault.w,vault.d,vault.ry,vy-3,vy+4.6);W3D.plat(x,z,vault.w,vault.d,vault.ry,vy+4.6);
      const [a,b]=from(vault,3,.55);W3D.block(a,b,5.9,.6,vault.ry,vy-2,vy+.7);
    }
    // Two painted boats laid up on trailers beside the quay path.
    const yard={x:40729.5,z:20010.2,ry:.13};
    put(yard.x,yard.z,yard.ry,(m,near)=>drape(m,yard,-5.8,5.6,near?12:6,-6.6,6.6,near?14:7,(u,v,i,j)=>["#75564c","#7d5d51","#6c5048"][(i*2+j)%3],8,.07));
    for(const [x,z,ry,paint,cabin,frame] of [[40726.4,20010.3,.2,["#2b3134","#2b3134","#1c78a6","#2389b8"],false,"#d9d0a4"],[40732.9,20009,.34,["#2d5f8f","#e9e4d2","#2b9a94","#ece7d6"],true,"#2f6f62"]]) {
      put(x,z,ry,(m,near)=>stored(m,near,paint,cabin,frame));
      const y=groundH(x,z);W3D.block(x,z,2.6,7.4,ry,y-.5,y+2.6);
    }
  }
  // The black double lamps sit on cream piers at intervals along both
  // bays. Fittings and brackets are geometry in the closest street chunks.
  function twinLamp(m,near,x,y,z) {
    const black="#252c30";
    m.cyl(.181,.086,.61,9,black,x,y,z);
    m.cyl(.078,.053,2.94,8,black,x,y+.57,z);
    for(const h of [.53,3.19,3.48]) m.cyl(.114,.114,.109,7,black,x,y+h,z);
    for(const s of sides) {
      const p=(u,h)=>[x+s*u,y+h,z];
      m.beam(p(0,3.25),p(.27,3.65),.043,black);
      m.beam(p(.27,3.65),p(.64,3.74),.044,black);
      m.beam(p(.64,3.74),p(.94,3.67),.044,black);
      m.cyl(.316,.094,.281,10,black,...p(.94,3.407));
      m.cyl(.323,.32,.054,10,black,...p(.94,3.37));
      m.blob(.229,.185,.229,"#ffe3ad",...p(.94,3.352),{rough:0,glow:NIGHT});
      if(near) {
        m.cyl(.042,.042,.13,7,black,...p(.94,3.608));
        m.cyl(.146,.106,.092,8,black,...p(.94,3.547));
      }
    }
  }
  // Approximate landward edge of the coastal parapet from the atlas shore
  // and road lines. Leave breaks at the beach, ramps and swim ladders.
  function walk(path,low=false,fixed=null,overhang=[]) {
    let bay=0;
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z;
      const length=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx);
      const count=Math.ceil(length/4.14),w=length/count;
      for(let j=0;j<count;j++,bay++) {
        const cx=x+dx*(j+.5)/count,cz=z+dz*(j+.5)/count;
        // Leave the mapped stairways open.
        if([-.45,-.15,.15,.45].some(t=>maltaStairs.near(cx+dx/count*t,cz+dz/count*t,.8)))continue;
        const height=(a,b)=>{
          if(fixed!==null)return fixed;
          const [qx,qz]=turn(a,b,ry);
          return groundH(cx+qx,cz+qz);
        };
        const y=height(0,1.06),l=height(-w/2,1.06)-y,r=height(w/2,1.06)-y;
        const lamp=bay%6===1;
        W3D.block(cx,cz,w,.29,ry,y+Math.min(l,r)-.38,y+Math.max(l,r)+1.07);
        put(cx,cz,ry,(m,near)=>{
          // Form the sea wall and pale rail footing along the actual slope.
          const p=(t,h,b=0)=>[(t-.5)*w,l+(r-l)*t+h,b];
          const wall=(b,h,d,g,col,tag)=>{
            const k=m.n;
            m.room(4,12);
            for(const a of [0,1]) {
              m.v(...p(a,h,b),...rgbOf(col),tag);
              m.v(...p(a,g,d),...rgbOf(col),tag);
            }
            for(const [i,j,k2] of [[0,1,2],[1,3,2],[0,2,1],[1,2,3]]) m.t(k+i,k+j,k+k2);
          };
          const apron=overhang.includes(i);
          wall(-.21,apron?-.32:-3.95,-.21,.27,"#98856c",8);
          wall(.19,apron?-.32:-.69,.19,.27,"#decdb3",8);
          wall(-.21,.27,.19,.27,"#d7c5ac",24);
          const cap=low?.72:1.088;
          m.box(.356,cap+.09,.388,"#ddc9ab",-w*.5,l+.12,0,{trim:3});
          m.box(.401,.134,.441,"#f0eade",-w*.5,l+cap+.152,0,{tx:.75,tz:.75});
          if(low) {
            m.beam(p(0,.74),p(1,.74),.068,"#47504b");
          } else {
            const top=t=>p(t,1.064+.153*Math.sin(Math.PI*t));
            for(let a=0;a<4;a++) m.beam(top(a/4),top((a+1)/4),.034,iron);
            m.beam(p(0,.341),p(1,.341),.024,iron);
            if(near) {
              const n=Math.ceil(w/.168);
              for(let i=1;i<n;i++) m.beam(p(i/n,.308),top(i/n),.016,iron);
            }
          }
          if(lamp) twinLamp(m,near,-w*.5,l+cap+.281,0);
          if(!near) return;
          // A strip of rose and cream flags. Fit each outer edge to its
          // local ground elevation so the path follows the changing grade.
          const width=low?2.23:cx>40860&&cz<20400?2.14:1.91;
          for(let row=0;row<4;row++) {
            const a=.211+row*width/4,b=a+width/4-.016;
            const shade=row===0||row===3?"#c3ae98":"#b99184";
            const k=m.n;
            m.room(4,6);
            for(const t of [-w*.5+.01,w*.5-.01]) for(const d of [a,b])
              m.v(t,height(t,d)-y+.086,d,...rgbOf(shade),24);
            m.t(k,k+1,k+2);m.t(k+1,k+3,k+2);
          }
        },y);
      }
    }
  }
  function dubliner() {
    // The two-storey pub occupies a narrow frontage in a fused outline.
    const x=40766.61,z=20103.59,angle=Math.PI-.487;
    const navy="#234374",wood="#a7573b",glass="#526171";
    const [px,pz]=turn(0,2.41,angle),y=groundH(x+px,z+pz)+.281;
    put(x,z,angle,(m,near)=>{
      m.box(7.63,7.65,6.07,navy,0,-.59,-2.297);
      m.box(7.76,.728,1.779,"#b58d7a",0,-.647,1.546,{trim:3});
      m.box(7.78,.119,.125,"#dec6aa",0,-.038,2.39);
      for(const side of sides) {
        m.box(.112,7.12,5.98,"#c6ae92",side*3.816,-.43,-2.44,{trim:1});
        m.box(.211,.197,6.11,white,side*3.816,6.658,-2.44);
      }
      m.box(7.17,2.34,.083,"#191c24",0,.306,.767);
      m.pane(6.97,2.2,glass,0,3.646,.818,{trim:5});
      m.box(2.83,2.18,.141,"#1b2027",0,3.64,.887);
      m.box(7.61,.219,.53,navy,0,6.92,.897);
      m.box(6.98,.159,.953,"#d3c5a7",0,2.471,1.083);
      for(const y of [2.718,3.512,5.942,6.819])m.box(7.15,.048,.144,white,0,y,.819);
      for(const side of sides) {
        m.box(.067,6.62,.099,white,side*3.561,.149,.821);
        m.box(.116,2.24,.193,navy,side*1.43,3.63,.901);
        for(let i=0;i<4;i++)m.box(.097,2.23,.268,navy,side*(.69+i*.781),.229,.862);
      }
      if(!near)return;
      // Raised letters share the same mesh as the fascia.
      const letters=["00043443413000","040110304144","0004344332413000 0232","040040","2420","00044044","40000444 0232","000434433202 2240"];
      const label=(letters,height,size)=>letters.forEach((paths,i)=>{
        for(const line of paths.split(" ")) {
          const point=j=>[size*((i-(letters.length-1)*.5)*.703+(+line[j]-2)*.124),height+size*(+line[j+1])*.142,.903];
          for(let j=2;j<line.length;j+=2)m.beam(point(j-2),point(j),size*.034,white);
        }
      });
      label(letters,6.096,1);
      const [,u,b,,i,,,r]=letters;
      label([i,r,i,"440402424000","0004 0242 4044","","000434433202",u,b],2.916,.652);
      for(const s of sides) {
        m.pane(.643,1.394,"#39495d",s*.323,.896,.842,{trim:5});
        m.box(.051,2.27,.086,navy,s*.031,.184,.89);
        m.box(.043,.452,.065,"#b8915b",s*.127,1.042,.939);
        for(let j=0;j<3;j++) {
          const a=s*(1.079+j*.781);
          m.pane(.665,1.251,"#455468",a,1.047,.843,{trim:5});
          m.box(.69,.076,.17,navy,a,.974,.928);
        }
      }
      m.box(3.11,.19,.59,iron,0,4.104,1.102);
      for(let j=-9;j<=9;j++) {
        m.box(.033,.69,.049,iron,j*.159,3.577,1.343);
        m.blob(.163,.123,.148,"#465924",j*.161,4.308,1.149);
        m.blob(.075,.064,.076,j%3?"#bf3048":white,j*.159,4.371,1.23);
      }
      for(const side of sides) {
        const u=side*2.24;
        m.cyl(.459,.454,.076,14,wood,u,1.098,1.585);
        m.cyl(.072,.069,1.023,7,iron,u,.079,1.585);
        for(const t of sides) {
          const a=u+t*.606;
          m.cyl(.206,.202,.072,10,wood,a,.743,1.638);
          for(const b of sides)for(const c of sides)
            m.beam([a+b*.163,.078,1.638+c*.163],[a+b*.115,.751,1.638+c*.115],.025,iron);
        }
      }
    },y);
    const [dx,dz]=turn(0,1.546,angle);
    W3D.plat(x+dx,z+dz,7.76,1.779,angle,y+.081);
    const [a,b]=turn(0,-2.297,angle);
    W3D.block(x+a,z+b,7.59,6.06,angle);
    for(const side of sides) {
      const [dx,dz]=turn(side*2.24,1.46,angle);
      W3D.block(x+dx,z+dz,1.76,.75,angle);
    }
  }
  function waterfront() {
    dubliner();
    walk([[40670,20064],[40669,20074],[40667,20080.5]]);
    walk([[40684.8,20093],[40699,20092]]);
    walk([[40725,20081],[40747,20081],[40771,20094],[40813,20122],[40855,20159]],true);
    walk([[40860,20159],[40904,20209],[40950,20260],[40975,20294]]);
    walk([[40978,20298],[40993,20316],[41006,20343],[41015,20369],[41017,20392],
      [41009,20416],[40996,20437],[40972,20465]]);
    walk([[40967,20475],[40970,20520],[40973,20539],[40987,20566]]);
    walk([[41000,20598],[41017,20607],[41040,20611],[41054,20608]]);
    walk([[41056,20606],[41069,20581]]);
    walk([[41091,20532],[41102,20516]]);
    // Low bathing club wall and railing around the pool. The red strip
    // faces the open bay. The apron projects beyond the mapped coastline.
    for(const [x,z,w,ry] of [[40998.4,20477.1,32,.026],[41012.2,20485.6,18,-1.608]]) {
      put(x,z,ry,(m,near)=>{
        m.box(w,1.91,4.33,"#bba585",0,-1.24,0,{trim:1});
        m.box(w,.24,4.51,white,0,.638);
        m.box(w*.83,.336,4.41,"#ae4d42",0,.21);
        for(const y of [1.14,1.78]) m.box(w,.058,.058,iron,0,y,-2.11);
        const n=Math.ceil(w/(near?.19:1.2));
        for(let i=0;i<n;i++) m.box(.044,.981,.044,iron,w*(i/n-.5),.846,-2.11);
      },0);
      W3D.plat(x,z,w,4.47,ry,.878);
    }
    for(const [x,z] of [[41051,20637],[41044,20632],[41036,20635],[41029,20635],
      [41025,20644],[41037,20647],[41020,20632],[41016,20646]]) {
      W3D.kit("tree_oak",x,z,{s:1.15+hash2(x,z)*.36,ry:x,solid:false});
    }
    // Bathing ledge underneath the promenade, on the east side of the bay.
    for(let j=0;j<6;j++) {
      const [dx,dz]=turn(6.17*j,0,1.14);
      const x=41071.1+dx,z=20576.3+dz;
      put(x,z,1.14,(m,near)=>{
        m.box(6.18,.78,4.37,"#c0b498",0,-.71,0,{trim:1});
        m.box(6.18,.42,3.92,"#decfb6",0,2.15,.29);
        m.cyl(.203,.188,2.31,9,"#d4cfbd",-3.083,-.051,-1.562);
        m.box(6.18,.132,.38,pale,0,2.559,-1.504);
        m.box(6.18,.062,.054,iron,0,3.631,-1.504);
        m.box(.274,1.06,.31,stone,-3.085,2.63,-1.504);
        if(near) for(let i=-16;i<=16;i++) m.box(.032,.982,.038,iron,.181*i,2.664,-1.504);
        if(near) for(const s of sides) m.beam([s*3.056,1.72,-1.56],[s*1.45,2.27,-1.56],.16,pale);
      },.09);
      W3D.plat(x,z,6.18,4.37,1.14,.16);
      const [a,b]=turn(0,.29,1.14);
      W3D.plat(x+a,z+b,6.18,3.92,1.14,2.66);
    }
    // The pink-paved head of the steps and a pair of lanterns flank the
    // landing opposite the church. The central path stays open.
    for(const s of sides) {
      const [a,b]=turn(3.18*s,0,-1.99);
      put(41082+a,20558+b,-1.99,(m,near)=>twinLamp(m,near,0,0,0));
    }
    for(let j=0;j<5;j++) {
      const depth=4.16-j*.485;
      const [a,b]=turn(0,5.321-j*.2425,-1.99);
      W3D.plat(41106+a,20570+b,24.81,depth,-1.99,2.424+.119*j);
    }
    // Red dive access cage below the Olivier stop. The mast, glass bus
    // shelter, bench and wheelie bins form one short group on the quay.
    put(40974,20292,-.93,(m,near)=>{
      const red="#ad3134";
      for(const s of sides) {
        for(let j=0;j<4;j++) m.box(.057,4.64,.057,red,1.05*s,-2.69,-.39*j);
        m.box(.101,.071,1.27,red,1.05*s,1.89,-.59);
        m.box(.092,.061,1.29,red,1.05*s,.37,-.59);
        m.box(.104,.75,1.28,red,s*1.06,1.93,-.59);
      }
      m.box(2.22,.75,.11,red,0,1.93);
      m.box(2.23,.087,.16,white,0,2.046);
      m.cyl(.033,.021,6.25,6,iron,-.81,.29);
      m.box(1.216,.609,.042,white,-.213,5.76);
      m.box(1.047,.137,.057,blue,-.213,5.994);
      if(near) for(let j=0;j<8;j++) m.box(1.82,.108,.26,red,0,-.41*j,-.167*j);
    });
    W3D.block(40974.46,20291.68,2.12,1.24,-.93);
    put(40984,20306,-.93,(m,near)=>{
      m.box(4.66,.124,1.42,iron,0,2.46);
      for(const s of sides) {
        for(const t of sides) m.box(.084,2.76,.084,iron,s*2.212,-.183,t*.591);
        m.pane(1.19,2.19,"#75909a",s*2.212,.184,0,{ry:s*Math.PI/2,glow:2});
      }
      m.box(3.28,.118,.47,stone,0,.437,-.187);
      for(const s of sides) m.box(.112,.67,.398,iron,s*1.393,-.163,-.187);
      if(near) for(let i=0;i<3;i++) {
        const x=-4.18-i*.611;
        m.box(.477,1.23,.56,i===1?iron:"#395f59",x,-.19,0,{tx:1.09});
        m.box(.564,.106,.62,iron,x,1.04);
        m.box(.338,.289,.061,"#bd4b39",x,.572,.283);
      }
    });
    W3D.block(40984,20306,4.59,.72,-.93);
    // Small swinging moorings in the sheltered water of Spinola.
    for(let j=0;j<30;j++) {
      const x=40698+hash2(j,29)*130,z=20034+hash2(j,32)*54;
      if(malta.distance(x,z)>-6) continue;
      W3D.put(x,z,m=>{
        m.blob(.173,.24,.173,j%3?white:"#467b9c",0,.052,0,{rough:0});
      },null,{y:-.42});
    }
  }
  function beach() {
    // St George's pocket beach. Face the grouped loungers into the bay,
    // retaining a gap along the line of the guide's arrival.
    const ry=2.25;
    const spot=(u,v)=>{const [a,b]=turn(u,v,ry);return [40488+a,19342+b];};
    // Recycling bins on a post and the jellyfish notice by the promenade.
    for(const [u,v] of [[-4.6,-11.9],[23.6,-4.9],[-25,-6.4]]) {
      const [x,z]=spot(u,v);
      if(malta.distance(x,z)<3) continue;
      put(x,z,ry,(m,near)=>{
        m.box(.12,.72,.12,"#4d5052",0,-.1,0);
        for(const s of sides) {
          m.box(.44,.74,.42,s>0?"#e3c51f":"#23272a",s*.23,.55,0,{trim:3});
          m.box(.46,.16,.44,"#1c1f22",s*.23,1.29,0,{tz:.6});
          if(near) for(const t of sides) m.box(.25,.3,.02,s>0?"#f2efe2":"#b5332f",s*.23,.8,t*.215);
        }
      });
      W3D.block(x,z,.94,.46,ry,groundH(x,z),groundH(x,z)+1.4);
    }
    {
      const [x,z]=spot(-7.1,-12.2);
      put(x,z,ry+Math.PI,(m,near)=>{
        m.cyl(.05,.05,3.1,7,"#9aa0a2",0,-.2,-.05);
        m.box(1.06,.62,.05,"#d9dad6",0,2.42,0);m.box(1.06,1.5,.05,"#1d6f9c",0,.88,0);
        if(!near) return;
        for(let i=0;i<5;i++) m.box(.82-.13*(i%2),.045,.01,"#2a2c2d",0,2.52+i*.095,.03);
        m.box(.46,.4,.01,"#d8d25a",-.26,1.24,.03);m.box(.46,.32,.01,"#2f9560",-.26,.92,.03);m.box(.44,.36,.01,"#0f4f78",-.26,1.86,.03);
        for(let i=0;i<10;i++) { m.box(.2,.22,.01,i<4?"#c23a5c":"#2e9a86",.14+.24*(i%2),.94+.27*(i>>1),.03);m.blob(.06,.05,.012,"#dfe7ee",.14+.24*(i%2),1.05+.27*(i>>1),.04,{rough:0}); }
      });
      W3D.round(x,z,.12,3,groundH(x,z));
    }
    // Beach bar behind a reed screen, at the far end of the loungers.
    {
      const [x,z]=spot(28,-9.4), y=groundH(x,z);
      const reeds=["#b39a68","#9c8252","#c4ad7c","#8b7348"];
      put(x,z,ry,(m,near)=>{
        const screen=(x0,z0,x1,z1)=>{
          const l=Math.hypot(x1-x0,z1-z0), a=Math.atan2(-(z1-z0),x1-x0), n=near?Math.round(l/.13):Math.ceil(l/1.2);
          for(let i=0;i<n;i++) { const t=(i+.5)/n;m.box(l/n+.012,2+.2*hash2(i,x0)*(near?1:0),.07+.03*(i%2),reeds[i*7%4],lerp(x0,x1,t),-.3,lerp(z0,z1,t),{ry:a,trim:2}); }
          for(const h of [.4,1.4]) m.beam([x0,h,z0],[x1,h,z1],.045,"#6d5738");
        };
        screen(-3.6,-2.4,3.6,-2.4);screen(3.6,-2.4,3.6,1.9);
        m.box(5.4,1.02,.7,"#eceae2",-.3,-.06,.4,{trim:3});m.box(5.6,.07,.86,"#8d6b45",-.3,.96,.4,{trim:2});
        for(const s of sides) for(const v of [-2.1,1.1]) m.box(.1,2.7,.1,white,s*3.2,-.1,v);
        // Awning of white canvas falling toward the sea.
        quad(m,[-3.7,2.3,1.9],[3.7,2.3,1.9],[3.7,2.95,-2.5],[-3.7,2.95,-2.5],white,0);
        quad(m,[3.7,2.27,1.9],[-3.7,2.27,1.9],[-3.7,2.92,-2.5],[3.7,2.92,-2.5],"#cfcabd",0);
        quad(m,[-3.7,2.02,1.9],[3.7,2.02,1.9],[3.7,2.3,1.9],[-3.7,2.3,1.9],white,0);
        m.box(2.2,1.9,.6,"#a9b0b2",-1.6,-.05,-1.9);m.box(1.3,1.7,.6,"#d9dcda",1.4,-.05,-1.9);
        if(!near) return;
        for(let i=0;i<7;i++) m.cyl(.045,.03,.26,6,["#3e6b45","#8a3c2a","#c7a54a"][i%3],-2.4+i*.3,1.03,.3);
        m.box(.9,1.3,.07,"#26292a",2.9,0,2.3,{ry:.3});for(let i=0;i<6;i++) m.box(.5-.1*(i%2),.03,.01,"#ddd9cc",2.92,.28+i*.15,2.345,{ry:.3});
        for(const u of [-2.2,-.9,.4,1.6]) { m.cyl(.19,.19,.06,10,"#8d6b45",u,.66,1.25);m.cyl(.03,.03,.7,6,"#8b9296",u,-.04,1.25); }
      });
      const side=(u,v,w,d,h)=>{const [a,b]=turn(u,v,ry);W3D.block(x+a,z+b,w,d,ry,y-1,y+h);};
      side(0,-2.4,7.3,.2,2);side(3.6,-.2,.2,4.4,2);side(-.3,.4,5.5,.74,1);side(0,-1.9,5,.62,1.9);
      // Towels, spread on open sand nearer the water.
      for(let i=0;i<14;i++) {
        const [a,b]=spot(-24+i*3.55+hash2(i,2),-1.6+2.6*hash2(i,9));
        if(malta.distance(a,b)<4) continue;
        put(a,b,ry+.7*(hash2(i,5)-.5),(m,near)=>{
          const c=["#2f7fae","#c8473f","#e8e2d2","#3b9a8c","#e0a93c"][i%5];
          m.box(.92,.05,1.82,c,0,.03,0);
          if(near) for(let k=0;k<4;k++) m.box(.93,.052,.1,i%2?white:"#27455f",0,.031,-.72+k*.48);
          if(near && i%3===0) { m.box(.42,.3,.24,["#39424a","#b8823e"][i%2],.8,.02,.6);m.beam([.66,.3,.6],[.94,.3,.6],.02,dark); }
        });
      }
    }
    W3D.kit("sailboat",40539,19314,{y:-1.2,ry:.96,s:1.1,solid:false});
    W3D.kit("sailboat",40507,19291,{y:-1.2,ry:2.3,s:1.1,solid:false});
    // Beach boundary rope and marker floats follow the offshore contour.
    for(let j=-9;j<=9;j++) {
      const [dx,dz]=turn(j*3.61,22-.055*j*j,ry);
      const x=40488+dx,z=19342+dz;
      if(malta.distance(x,z)<-4) put(x,z,ry,m=>{
        m.blob(.267,.291,.267,j%2?white:"#e4aa38",0,.037,0,{rough:0});
        m.wire([-1.81,.03,.055*j-.0275],[1.81,.03,-.055*j-.0275],.07,"#f9dfad",.027,4);
      },-.42);
    }
    for(const s of sides) for(let row=0;row<2;row++) for(let j=0;j<5;j++) {
      if(row && s<0 && j===0) continue;
      const [dx,dz]=turn((3.28+j*4.02+row*1.63)*s,-6.66-4.11*row+.42*hash2(j,s),ry);
      const x=40488+dx,z=19342+dz;
      if(malta.distance(x,z)<3) continue;
      put(x,z,ry,(m,near)=>{
        m.cyl(.046,.046,2.18,7,white);
        // White canvas throughout, apart from the odd blue one.
        const cloth=(j*3+row+(s>0?1:0))%7?"#efece2":"#457da4";
        m.cyl(1.56,.09,.46,8,cloth,0,1.8);
        m.cyl(1.58,1.56,.12,8,cloth,0,1.68);
        if(near) for(let i=0;i<10;i++) {
          const a=TAU*i/10;
          m.beam([0,2.2,0],[1.5*Math.cos(a),1.76,1.5*Math.sin(a)],.017,"#cec2ac");
        }
        for(const a of sides) {
          m.box(.73,.088,1.94,white,a*.762,.284,.72);
          m.box(.652,.06,1.51,blue,a*.762,.354,.894);
          if(near && hash2(j+row,a)>.4) {
            m.floor(.53,1.11,a<0?"#f3bf68":"#569fa6",a*.762,.418,.931);
            for(let k=0;k<3;k++) m.floor(.54,.041,white,a*.762,.42,1.19+.086*k);
          }
          for(const u of sides) {
            m.box(.061,.51,1.41,white,a*.762+u*.322,-.17,.67);
            m.beam([a*.762+u*.332,.39,.15],[a*.762+u*.332,.78,-.414],.033,white);
          }
          if(near) for(let i=0;i<6;i++) m.box(.642,.084,.11,blue,a*.762,.398+i*.07,.144-i*.101);
        }
      });
    }
    put(41025,20601,.22,(m,near)=>{
      for(const s of sides) for(let i=0;i<4;i++) {
        const u=s*(6.17+3.54*i);
        m.box(3.5,.161,.68,pale,u,.49,-2.6,{trim:3});
        for(const t of sides) m.box(.26,1.15,.52,stone,u+t*1.3,-.66,-2.6);
        if(near) {
          m.box(3.5,.069,.069,iron,u,1.14,-3.06);
          for(let j=0;j<10;j++) m.box(.04,1.36,.04,iron,u+j*.35-1.59,-.22,-3.06);
        }
      }
    });
  }
  function build() {
    forts();point();mercury();portomaso();pace();spinola();oldSpinola();beach();waterfront();
  }
  return {build,prepare,draw,level,roof};
})();
