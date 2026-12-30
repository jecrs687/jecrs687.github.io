// Real metres, east and south, relative to 14.15 E, 36.1 N. The offset
// separates the archipelago from the original game and the Bay of Naples.
"use strict";
// The unmeasured building stock is not uniform across the archipelago.
// Keep measured heights and authored landmarks ahead of these estimates.
function maltaSettlement(x,z) {
  if(z<12900 && z>10600 && x>25950 && x<31000) return "coastal";
  if((z<10100 && Math.hypot(x-18064,z-6172)>940) ||
     (x<33300 && z>18600) || (z>27900 && x<42300)) return "village";
  return "town";
}
const malta = (() => {
  const kinds = ["yes","house","apartments","church","hotel","industrial","school","garage","commercial","greenhouse","roof","tower"];
  const pub = [40795.21, 19649.86], angle = Math.PI - .115;
  const bounds = { x0: 12000, z0: 1000, w: 38000, d: 35000 };
  const tiles = new Map(), streetTiles = new Map(), coasts = new Map();
  let buffer, dem, columns, ready = false;
  // Indexed by the unchanged byte offset of the footprint in islands.bin.gz.
  const inferredHeights=new Map();
  const key = (i,j) => i * 100 + j;
  const project = (lon,lat) => [10000 + (lon - 14.15) * 90200, (36.1 - lat) * 111000];
  function sample(a, w, x, z) {
    const i = Math.floor(x), j = Math.floor(z), k = i + j*w;
    return lerp(lerp(a[k], a[k+1], x-i), lerp(a[k+w], a[k+w+1], x-i), z-j);
  }
  function distance(x,z) {
    const i = Math.floor(x/1024), j = Math.floor(z/1024), a = coasts.get(key(i,j));
    return !a ? -30 : !a.length ? 30 : sample(a,257,(x-i*1024)/4,(z-j*1024)/4);
  }
  function altitude(x,z) {
    return sample(dem,columns,(x-9216)/32,(z+1024)/32);
  }
  function height(x,z) {
    const d = distance(x,z), quay = spinola.bed(x,z,d);
    if (quay != null) return quay;
    if (d < -6) return -4;
    const e = Math.hypot(x-pub[0],z-pub[1]);
    let h = e < 36 ? lerp(altitude(...pub),altitude(x,z),smooth(14,36,e)) : altitude(x,z);
    // Keep the low waterfront streets flat right up to the quay edge.
    if (d<0) return Math.max(-4,d*.68);
    if (x>33260 && x<33630 && z>34600 && z<34796) return 58*smooth(0,17,d);
    // Restore the shallow sand shelves that the 32 m DEM blends into the cliffs.
    if(Math.abs(x-27575)<125 && Math.abs(z-18724)<400) {
      const radius=Math.hypot(x-27575,Math.min(Math.abs(z-18450),Math.abs(z-18998)));
      h=lerp(Math.min(h,1.5+.44*Math.max(0,d-20)),h,smooth(55,120,radius));
    }
    // The outlook is a cliff edge. The broad coastal ramp elsewhere would
    // pull the player below the raised lookout and put the camera in rock.
    if(Math.abs(x-37548)<32 && Math.abs(z-31107)<32) {
      const r=Math.hypot(x-37548,z-31107);
      if(r<32) {
        const front=.522*(x-37548)-.853*(z-31107);
        const fade=smooth(10,32,r);
        const edge=lerp(3.1,Math.min(30,2.2+Math.max(0,h-7)),fade);
        const ledge=centralSights.level(x,z,h);
        return lerp(ledge,Math.min(ledge,4),smooth(1.8,8,front)*(1-fade))*smooth(0,edge,d);
      }
    }
    h=maltaRoads.level(x,z,h);
    h=northernSights.level(x,z,h);
    h=centralSights.level(x,z,h);
    h=harbourSights.level(x,z,h);
    h=stJuliansSights.level(x,z,h);
    h=vallettaWalls.level(x,z,h);
    return Math.max(1.5,maltaSites.level(x,z,paceville.level(x,z,maltaStreets.level(x,z,h)))) * smooth(0,Math.min(30,2.2 + Math.max(0,h-7)),d);
  }
  // Only the local kilometre tiles are expanded into JS arrays. Their compact
  // binary source stays in memory for return journeys.
  // Republic Street, Merchants Street and the blocks between them are closed
  // to cars, St John's Square included. The map only says so for a few.
  function vallettaCore(x,z) {
    const u=(x-42405)*.798-(z-22618.5)*.603, v=(x-42405)*.603+(z-22618.5)*.798;
    return u>60 && u<560 && v>-8 && v<88;
  }
  const roadKey=pts=>pts[0]+";"+pts[1];
  function decode(tile) {
    // Tags belong to the tile of a road's first point. Its middle can be
    // hundreds of metres away, outside the current furniture search.
    const extra=tile.data?null:streetTiles.get(key(tile.x/1024,tile.z/1024));
    if(extra && !extra.list) extra.list=decode(extra);
    const tags=tile.data?new Map():extra?.tags;
    const list = [], data = tile.data || buffer;
    for (let pos = tile.start; pos < tile.end;) {
      const id = pos, type = data.getUint8(pos), val = data.getUint16(pos+1,true)/10, n = data.getUint16(pos+3,true);
      pos += 5;
      const pts = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < n; k++,pos+=4) {
        const x = tile.x + data.getInt16(pos,true)/10, z = tile.z + data.getInt16(pos+2,true)/10;
        pts.push([x,z]);
        x0 = Math.min(x,x0); x1 = Math.max(x,x1); z0 = Math.min(z,z0); z1 = Math.max(z,z1);
      }
      if (tile.data) {
        if(type===120) tags.set(roadKey(pts),Math.round(val*10));
        else list.push({id,pts,type,val,x0,z0,x1,z1});
        continue;
      }
      // This narrow return in the satellite outline crosses the adjoining
      // terrace on Sant' Ursola. Retain the back wing and the actual frontage.
      if (type===0 && Math.abs(x0-42891.5)<.1 && Math.abs(z0-22428.5)<.1 && pts.length===24)
        pts.splice(13,3);
      const f={id,pts,type,val,x0,z0,x1,z1};
      if(type===100) {
        // The packed bits mirror tools/build-malta-streets.py.
        const flags=f.flags=tags?.get(roadKey(pts)) || 0;
        const width=(flags>>6)&127;
        if(width) f.val=width/10;
        const hamlet=maltaSettlement(f.x0,f.z0)==="village";
        f.farm=!!(flags&8192) && f.val<6 && !(flags&8) &&
          (!hamlet || f.pts.length>2 || Math.hypot(x1-x0,z1-z0)>32);
        f.gravel=!!(flags&1) || (f.val<=5 && !(flags&10) && maltaSettlement(f.x0,f.z0)==="coastal");
        f.walk=!!(flags&2) && !(flags&8) || vallettaCore((x0+x1)/2,(z0+z1)/2);
        f.setts=!!(flags&2) && !f.walk;
        f.shoulder=f.gravel || f.farm || !!(flags&4);
        if(pts.length>1 && x0<44000 && x1>37500 && z0<23700 && z1>17200) maltaDistricts.prepare(f);
      }
      if(type<100 && !maltaDistricts.footprint(f,list)) continue;
      if(maltaRoads.prepare(f)===false) continue;
      swieqi.prepare(f); stJuliansSights.ground(f);
      if (paceville.include(f) && maltaSites.prepare(f) && !maltaStreets.overSteps(f)
          && (type>=100 || maltaDetails.every(site=>site.prepare?.(f)!==false))) list.push(f);
    }
    if(tile.data) tile.tags=tags;
    return list;
  }
  function nearby(x,z,r,source=tiles) {
    const found = [];
    for (const t of source.values()) {
      if (x < t.x-1024-r || x > t.x+2048+r || z < t.z-1024-r || z > t.z+2048+r) {
        t.list = t.tags = null;
        continue;
      }
      for (const f of t.list ||= decode(t))
        if (f.x0 < x+r && f.x1 > x-r && f.z0 < z+r && f.z1 > z-r) found.push(f);
    }
    if(source===streetTiles) return found;
    for (const f of row)
      if (f.x0<x+r && f.x1>x-r && f.z0<z+r && f.z1>z-r) found.push(f);
    return found;
  }
  function inside(f,x,z) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) return false;
    let odd = false;
    for (let i = 0,j = f.pts.length-1; i < f.pts.length; j = i++) {
      const [u,v] = f.pts[i], [a,b] = f.pts[j];
      if ((v>z)!==(b>z) && x < u+(a-u)*(z-v)/(b-v)) odd = !odd;
    }
    return odd;
  }
  function free(x,z,features) {
    const [u,v]=turn(x-pub[0],z-pub[1],-angle);
    // Street pins can fall inside a parked bus or a landmark. Match the
    // vertical range of pushOut so an overhead bridge stays walkable.
    const y=groundH(x,z);
    if(cellAt(x,z)?.solids.some(s=>s.y1>=y+.36 && s.y0<=y+1.05 &&
      (s.r ? Math.hypot(s.x-x,s.z-z)<s.r+.36 : touches(s,x,z,.36)))) return false;
    if (solids.get(keyOf(x,z))?.some(s=>touches(s,x,z,.36))) return false;
    if (u>-36.5 && u<3.65 && v> -10.5 && v<1) return false;
    return distance(x,z) > 1 && !features.some(f => f.type < 100 && inside(f,x,z));
  }
  function landing(x,z,street) {
    const features = nearby(x,z,160);
    if (street) {
      let best = 105, point;
      for (const f of features) if (f.type === 100) for (let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1], dx=f.pts[i][0]-a,dz=f.pts[i][1]-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1), u=a+t*dx,v=b+t*dz;
        const d=Math.hypot(x-u,z-v);
        if (d<best && free(u,v,features)) { best=d; point=[u,v,Math.atan2(dx,dz)]; }
      }
      if (point) return point;
    }
    for (let i=0;i<4000;i++) {
      const r=2*Math.sqrt(i), a=i*2.4, u=x+r*Math.cos(a), v=z+r*Math.sin(a);
      if (free(u,v,features)) return [u,v,Math.PI];
    }
    throw Error("No land at this point");
  }
  const objects = new Map(), solids = new Map(), roofs = new Map();
  function add(map,x,z,item) {
    const k = keyOf(x,z);
    if (!map.has(k)) map.set(k,[]);
    map.get(k).push(item);
  }
  function indexArea(map,x0,z0,x1,z1,item) {
    for(let x=Math.floor(x0/CH);x<=Math.floor(x1/CH);x++)
      for(let z=Math.floor(z0/CH);z<=Math.floor(z1/CH);z++) add(map,x*CH,z*CH,item);
  }
  // Large blocks can span several chunks. Keep their shells visible when
  // the far corner is out of range but the player is walking beside a wall.
  let blocks;
  // Match the outside of each wall to a street centreline in this tile.
  // A short outward ray avoids decorating party walls behind a neighbour.
  const streetIndex=new Map();
  function indexStreets(list) {
    streetIndex.clear();
    for(const f of list) if(f.type===100) {
      for(let j=1;j<f.pts.length;j++) {
        const [a,b]=f.pts[j-1], [c,d]=f.pts[j];
        const dx=c-a,dz=d-b,len=Math.hypot(dx,dz);
        if(len<.25) continue;
        // Houses in the garden suburbs stand well back from the road.
        const reach=f.val*.5+(a>38640 && a<40400 && b>19130 && b<20620 ? 15 : 6.25);
        indexArea(streetIndex,Math.min(a,c)-reach,Math.min(b,d)-reach,
          Math.max(a,c)+reach,Math.max(b,d)+reach,{a,b,dx,dz,reach,len,road:f});
      }
    }
  }
  function touches(s,x,z,r) {
    const dx=x-s.x,dz=z-s.z;
    return Math.abs(dx*s.c-dz*s.s)<s.w+r && Math.abs(dx*s.s+dz*s.c)<s.d+r;
  }
  function park(road,x,z,c,s,seed,bike=false) {
    if(Math.abs(x-cx)>extent+5 || Math.abs(z-cz)>extent+5 || maltaStreets.ursulaLane(x,z) || paceville.inLane(x,z)) return;
    if(Math.hypot(x-pub[0],z-pub[1])<15 || Math.hypot(x-40546,z-19504)<39 ||
       Math.hypot(x-42685,z-22475)<33 || distance(x,z)<3) return;
    if(maltaGuide.some(p=>Math.abs(p.x-x)<9 && Math.abs(p.z-z)<9)) return;
    if(maltaSettlement(x,z)==="coastal") return;
    // Keep the fort gates, ceremonial squares and approaches walkable.
    if(Math.hypot(x-43226,z-22070)<42 || Math.hypot(x-43230,z-23103)<38 ||
       Math.hypot(x-42036,z-21867)<76 || Math.hypot(x-42316,z-22686)<36 ||
       Math.hypot(x-42394,z-22626)<43 || Math.hypot(x-42945,z-22214)<17) return;
    // Leave intersecting carriageways, including the approaches, clear.
    for(const edge of streetIndex.get(keyOf(x,z)) || []) {
      const {a,b,dx,dz,len}=edge;
      if(edge.road===road || edge.road.val<3 || edge.road.walk) continue;
      // A collinear continuation is not a junction. Leave a smaller
      // exclusion at tight bends, while checking both ends of the car.
      const along=(x-a)*dx+(z-b)*dz;
      if(Math.abs(dx*c-dz*s)>.99*len && (along<0 || along>len*len)) continue;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1);
      if(Math.hypot(x-a-t*dx,z-b-t*dz)<edge.road.val*.5+3) return;
    }
    const y=groundH(x,z);
    let car=bike?null:maltaCars.spec(seed);
    if(car && solids.get(keyOf(x,z))?.some(o=>o.car && o.kind===car.kind &&
      o.paint===car.paint && (x-o.x)**2+(z-o.z)**2<49)) car=maltaCars.spec(seed+501);
    const w=bike?1:car.length/2;
    const half=bike?.37:.825, clearance=half+(bike?.12:.215);
    const slope=(groundH(x+s,z+c)-groundH(x-s,z-c))*.5;
    const grade=(groundH(x+c*w,z-s*w)-groundH(x-c*w,z+s*w))/(2*w);
    if(Math.abs(slope)>.125 || Math.abs(grade)>.19) return;
    // Test both axles and the centre against kerbs, walls and prior cars.
    for(const t of [-w,0,w]) {
      const u=x+c*t,v=z-s*t;
      if(maltaStairs.near(u,v,half+1)) return;
      if(solids.get(keyOf(u,v))?.some(o=>touches(o,u,v,clearance))) return;
      if(cellAt(u,v)?.solids.some(o=>o.cam && touches(o,u,v,clearance))) return;
      if(roofs.get(keyOf(u,v))?.some(o=>inside(o.f,u,v))) return;
      for(const side of [-half,half])
        if(Math.abs(groundH(u+s*side,v+c*side)-y-t*grade-side*slope)>.075) return;
    }
    const hit={car:!bike,bike,kind:car?.kind,paint:car?.paint,x,z,c,s,w,d:half,y0:y-.35,y1:y+1.5,cam:true};
    indexArea(solids,x-3.5,z-3.5,x+3.5,z+3.5,hit);
    if(bike) {
      const ry=Math.atan2(s,c);
      function draw(m,far) {
        const start=m.n;
        maltaCars.moped(m,seed,far);
        for(let i=start;i<m.n;i++) {
          const u=m.pos[3*i]-m.x, v=m.pos[3*i+2]-m.z;
          m.pos[3*i+1]+=grade*(c*u-s*v)+slope*(s*u+c*v);
        }
      }
      add(objects,x,z,{x,z,y,ry,near:m=>draw(m,false),far:m=>draw(m,true)});
      pavement.save();
      pavement.translate(x,z); pavement.rotate(-ry);
      pavement.globalCompositeOperation="destination-out";
      for(const t of [0,-.665,.629]) {
        pavement.fillStyle=t?"rgba(0,0,0,.47)":"rgba(0,0,0,.31)";
        pavement.beginPath();
        pavement.ellipse(t,0,t?.23:.94,t?.19:.36,0,0,TAU);
        pavement.fill();
      }
      pavement.restore();
      return;
    }
    add(objects,x,z,{x,z,y,ry:Math.atan2(s,c),near:m=>maltaCars.draw(m,car),far:m=>maltaCars.draw(m,car,true)});
    maltaCars.shade(pavement,x,z,Math.atan2(s,c),car);
  }
  function parking(list) {
    const plazas=list.filter(f=>f.type===104);
    for(const f of list) {
      const rows=maltaKerbs(f);
      if(!rows.length) continue;
      for(let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,len=Math.hypot(dx,dz);
        if(len<10) continue;
        const off=f.val*.5-.96;
        for(const {side,bikes} of rows) {
          const c=side*dx/len,s=-side*dz/len;
          for(let t=4.6;t<len-4.1;t+=5.85) {
            // Keep the kerb free beside a mapped pedestrian square.
            const verge=off+4.18;
            if(plazas.some(p=>inside(p,a+dx*t/len+s*verge,b+dz*t/len+c*verge))) continue;
            const seed=f.id+i*317+Math.round(t*10)+side*71;
            const dice=hash2(seed,117), narrow=bikes;
            if(narrow ? dice>.28 : dice>.91) continue;
            const bike=narrow || dice>.81;
            const dir=f.flags&16?-side:1, gap=bike?off+.38:off;
            park(f,a+dx*t/len+s*gap,b+dz*t/len+c*gap,dir*c,dir*s,seed,bike);
          }
        }
      }
    }
  }
  // Walls also face squares, where the nearest road can be far away.
  let squares=[];
  const onSquare=(x,z)=>Math.hypot(x-42666,z-22492)<37 || squares.some(f=>inside(f,x,z));
  function streetFace(x,z,nx,nz) {
    if(onSquare(x+3*nx,z+3*nz)) return true;
    const lines=streetIndex.get(keyOf(x,z));
    if(!lines) return false;
    for(const {a,b,dx,dz,reach,len,road:f} of lines) {
      if(Math.abs(nx*dx+nz*dz)>.68*len) continue;
      const t=((x-a)*dx+(z-b)*dz)/(len*len);
      if(t*len < -1.7 || (t-1)*len>1.7) continue;
      const depth=(a+dx*t-x)*nx+(b+dz*t-z)*nz;
      if(depth>.4 && depth<reach) return true;
    }
    return false;
  }
  function inferredRise(f,district) {
    if(f.val || f.pv || f.site || f.monument || f.harbour || f.central || f.north ||
       district==="coastal") return 0;
    const rise=inferredHeights.get(f.id);
    if(!rise) return 0;
    // Very low surface samples on broad residential plots can be old
    // terraces or courtyards. Retain a two-storey minimum for apartments.
    if(f.type===2) return Math.max(6.4,rise);
    if(f.type<=1 && Math.min(f.x1-f.x0,f.z1-f.z0)>8 && rise<5)
      return district==="town" ? 6.2 : 5.6;
    return rise;
  }
  function house(f,wide) {
    const {pts,type,val,id,x0,z0,x1,z1} = f;
    const ys = pts.map(([x,z]) => groundH(x,z)), base = Math.min(...ys), high = Math.max(...ys);
    const small = Math.min(x1-x0,z1-z0)<5 || type===7 || type===9 || type===10;
    const district=maltaSettlement(x0,z0), dice=hash2(id,41);
    const floors = small ? 1 : type===3 ? 5 : type===4 ? 6 : type===5 ? 2 :
      district==="coastal" && type<2 ? 1 :
      district==="village" && type<2 ? (dice<.23?1:dice<.83?2:3) :
      type===1 ? (dice<.64?2:3) : 2+Math.floor(dice*3);
    // A roof estimate is relative to street level, not the highest corner
    // of the footprint. Preserve a full storey at the uphill end.
    const estimate=inferredRise(f,district);
    const top = maltaRoof(f,base,estimate ? Math.max(high+2.85,(base+high)/2+estimate) :
      high+(val || floors*3.15));
    // Elevations in 1.25 m increments, plus a stable tint per footprint.
    roofGrid.fillStyle="rgb("+Math.round(top*.8)+","+Math.round(base*.8)+","+Math.floor(hash2(id,68)*255)+")";
    roofGrid.beginPath();
    for (const [x,z] of pts) roofGrid.lineTo(x,z);
    roofGrid.fill();
    const [u,v] = pts[0];
    const local = pts.map(([x,z],i)=>[x-u,z-v,ys[i]-base]);
    const hit = Math.max(x0-cx,cx-x1,z0-cz,cz-z1)<110;
    const fronts = hit ? pts.map(([x,z],i)=>{
      const [a,b]=pts[(i+1)%pts.length],len=Math.hypot(a-x,b-z);
      if(len<2.3) return 0;
      const nx=(z-b)/len,nz=(a-x)/len, mx=(x+a)/2,mz=(z+b)/2;
      // A long wall can face several short segments either side of a bend.
      let mask=0;
      for(const t of len>9?[.5,.17,.83]:[.5]) {
        const X=mx+(t-.5)*(a-x),Z=mz+(t-.5)*(b-z);
        if(streetFace(X,Z,nx,nz)) mask|=1;
        if(streetFace(X,Z,-nx,-nz)) mask|=2;
      }
      return mask;
    }) : null;
    const draw = (m,near) => paceville.draw(f,m,near,base,top) || maltaLandmarks(f,m,near,base,top) || malteseBuilding(m,local,top-base,kinds[type],near,id,fronts);
    if (Math.max(x1-x0,z1-z0)>34 || !f.spi && maltaRoof(f,0,0)>0) {
      wide.at(u,base,v,0);
      draw(wide,Math.max(x0-cx,cx-x1,z0-cz,cz-z1)<80);
    } else add(objects,(x0+x1)/2,(z0+z1)/2,{x:u,z:v,y:base,ry:0,near:m=>draw(m,true),far:m=>draw(m,false)});
    if (type===10) return;
    indexArea(roofs,x0,z0,x1,z1,{f,top});
    for (let i=0;i<pts.length;i++) {
      const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length], len=Math.hypot(c-a,d-b);
      if (len<.05) continue;
      const wall={x:(a+c)/2,z:(b+d)/2,w:len/2,d:.095,c:(c-a)/len,s:(b-d)/len,y0:base-2,y1:top,cam:true};
      indexArea(solids,Math.min(a,c)-1,Math.min(b,d)-1,Math.max(a,c)+1,Math.max(b,d)+1,wall);
    }
  }
  // The survey has a gap either side of the pub. Use terraced shopfronts
  // aligned to the mapped street rather than assigning them real identities.
  const row = [];
  function neighbours() {
    for (const side of [-1,1]) {
      for (let j=0;j<(side<0?1:4);j++) {
        const u=side*(3.56+7.1*j), depth=side>0 ? 4 : 9;
        const pts=[[u,0],[u+7*side,0],[u+7*side,-depth],[u,-depth]].map(([a,b])=>{
          const [dx,dz]=turn(a,b,angle);
          return [pub[0]+dx,pub[1]+dz];
        });
        const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
        row.push({pts,type:2,val:9.6+3.2*((j+(side===1?1:0))%3),id:723+side*(j+1),
          x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
        if(j===0) continue;
        const [dx,dz]=turn(u+3.5*side,0,angle);
        W3D.put(pub[0]+dx,pub[1]+dz,m=>{
          const trim=j%2?"#2b6261":"#7c3431", light=j%2?"#ffd489":"#8ab8df";
          m.box(6.9,.24,.56,trim,0,2.8,.19);
          for (const s of [-1,1]) {
            m.pane(2.24,1.78,"#203440",s*1.94,.5,.18,{trim:5,glow:NIGHT});
            m.box(2.36,.1,.24,"#dbccac",s*1.94,.42,.23);
            m.box(.08,1.75,.1,trim,s*1.94,.5,.24);
            m.pane(2.26,.08,light,s*1.94,2.15,.25,{glow:NIGHT});
          }
          for(let i=-5;i<=5;i++) m.box(.62,.13,.89,i%2?trim:"#e9cfa8",i*.62,2.61,.47);
        },null,{ry:angle});
      }
    }
  }
  function skyline(b,x,z) {
    vallettaChurches.skyline(b,x,z);
    for(const f of nearby(x,z,570)) {
      if (f.type>=100) continue;
      if(f.type===10) continue;
      if(f.site==="mercury") {
        maltaSites.tower(b,false,true);
        b.at(0,0,0,0);
        continue;
      }
      if(f.mer) { mercury.draw(f,b,false);b.at(0,0,0,0);continue; }
      if(f.spi) { spinola.far(f,b);b.at(0,0,0,0);continue; }
      const w=f.x1-f.x0, d=f.z1-f.z0;
      if (w<5 || d<5 || w>130 || d>130) continue;
      const u=(f.x0+f.x1)/2, v=(f.z0+f.z1)/2;
      const h=height(u,v);
      if (h<=0) continue;
      // Keep Portomaso's outline and glass bands when viewed across the bay.
      if(f.type===8 && maltaRoof(f,0,0)===97.5) {
        maltaLandmarks(f,b,false,h,h+97.5);
        continue;
      }
      const district=maltaSettlement(u,v);
      const rise=district==="coastal"?3.2:district==="village"?6.4:9;
      const top=vallettaSights.roof(f)??(h+(f.val||inferredRise(f,district)||rise));
      // Flag footprints which also have a full regional mesh. Their
      // bounding boxes must not obscure angled facades at street level.
      const full=Math.max(w,d)>34 || maltaRoof(f,0,0)>0;
      if(top>h-2) b.box(w*.79,top-h+2,d*.79,"#dec59e",u,h-2,v,{trim:full?5:3});
    }
  }
  // Half the side of the map window, in metres. It grows with the distance
  // that the player wants to see. Texel size stays the same.
  let extent=200;
  const roadCanvas = document.createElement("canvas");
  roadCanvas.width = roadCanvas.height = LOW ? 640 : 1024;
  const pavement=roadCanvas.getContext("2d",{willReadFrequently:true});
  const roadTexture = new THREE.CanvasTexture(roadCanvas);
  roadTexture.flipY = roadTexture.generateMipmaps = false;
  roadTexture.minFilter = THREE.LinearFilter;
  let roofGrid;
  // The atlas stores signed shore distance at 4 m intervals. Retain this
  // resolution instead of upsampling into the much larger road texture.
  let coastTexels=new Uint8Array(100*100*4);
  function coastMap(x,z) {
    const u=sea.material.uniforms.uCoast, n=extent/2;
    if(!u.value || u.value.image.width!==n){
      u.value?.dispose();
      coastTexels=new Uint8Array(n*n*4);
      u.value=new THREE.DataTexture(coastTexels,n,n,THREE.RGBAFormat);
      u.value.minFilter=u.value.magFilter=THREE.LinearFilter;
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const d=distance(x+4*i-extent+2,z+4*j-extent+2);
      coastTexels[4*(i+n*j)]=Math.round(clamp(127.5+6.375*d,0,255));
    }
    u.value.needsUpdate=true;
  }
  function startRoofGrid(x,z) {
    const size=extent*(LOW?2.56:5.12);
    if(roofGrid?.canvas.width!==size) {
      U.uRoofs.value?.dispose();
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=size;
      roofGrid=canvas.getContext("2d",{alpha:false});
      const tex=U.uRoofs.value=new THREE.CanvasTexture(canvas);
      tex.flipY=tex.generateMipmaps=false;
      tex.minFilter=THREE.LinearFilter;
    }
    const scale=roofGrid.canvas.width/(2*extent);
    roofGrid.setTransform(scale,0,0,scale,(extent-x)*scale,(extent-z)*scale);
    roofGrid.fillStyle="black";
    roofGrid.fillRect(x-extent-1,z-extent-1,2*extent+2,2*extent+2);
    U.uRoofs.value.needsUpdate=true;
  }
  let cx = NaN, cz = NaN;
  // Paint a moving material mask. Red selects paving, blue selects asphalt.
  // The terrain, its normals and the collision surface are the same triangles.
  function leave() {
    tritonWater.clear();
    maltaDistricts.clear();
    maltaRoads.clear();
    maltaTraffic.clear();
    maltaCanopy.begin(0,0);
    if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); blocks=null; }
    for (const t of tiles.values()) t.list=null;
    for (const t of streetTiles.values()) t.list=t.tags=null;
    objects.clear(); solids.clear(); roofs.clear(); streetIndex.clear();
    cx=cz=NaN;
  }
  function update(x,z) {
    const want=RF>152?300:200;
    if (Math.abs(x-cx)<60 && Math.abs(z-cz)<60 && want===extent && U.uSplat.value===roadTexture) return;
    if(want!==extent) {
      // Chunks keep what they planted. Those built at the rim of the smaller
      // window lack houses, so all of them start again.
      extent=want;roadTexture.dispose();
      roadCanvas.width=roadCanvas.height=extent*(LOW?3.2:5.12);
      for(const [k,c] of CHUNKS) if(c.dist>130) { groundDrop(c);drop(c.far);drop(c.near);c.dead=true;CHUNKS.delete(k);delete CHUNKAT[slot(c.i,c.j)]; }
      SCAN.rf=0;
    }
    // Align to texels so window reflections stay fixed when the grid shifts.
    const pixel=400/(LOW?512:1024);
    cx=x=Math.round(x/pixel)*pixel; cz=z=Math.round(z/pixel)*pixel;
    landscape.loadMalta();
    U.uLeaves.value ||= maltaCanopy.picture();
    tritonWater.update(x,z);
    U.uBox.value.set(x-extent,z-extent,2*extent,2*extent);
    startRoofGrid(x,z);
    coastMap(x,z);
    objects.clear(); solids.clear(); roofs.clear();
    const list=nearby(x,z,extent+15), g=pavement, scale=roadCanvas.width/(2*extent);
    const features=nearby(x,z,extent+15,streetTiles);
    indexStreets(list);
    squares=list.filter(f=>f.type===104);
    const wide=new Builder(),streetItems=[];
    maltaCanopy.begin(x,z);
    g.setTransform(scale,0,0,scale,(extent-x)*scale,(extent-z)*scale);
    g.fillStyle="#000000"; g.fillRect(x-extent-1,z-extent-1,2*extent+2,2*extent+2);
    g.lineJoin=g.lineCap="round";
    function line(f,color,w) {
      g.strokeStyle=color; g.lineWidth=w; g.beginPath();
      for (const [a,b] of f.pts) g.lineTo(a,b);
      g.stroke();
    }
    // Built-up blocks, green spaces, foot plazas and open car parks, in
    // paint order. Use the same paving mask for vegetation placement.
    const finish=["#ff0080","#000000","#ff0080","#ff00ff"];
    for (let layer=0;layer<finish.length;layer++) {
      g.fillStyle=finish[layer];
      for (const f of list) if (f.type===102+layer) {
        if(layer===2) g.fillStyle=maltaSettlement(f.x0,f.z0)==="village"?"#ff5080":finish[layer];
        g.beginPath();
        for (const [a,b] of f.pts) g.lineTo(a,b);
        g.fill();
      }
      if(layer===1) for(const f of features) if(f.type>=117 && f.type<=119) {
        // Green is free in the land mask. 220–255 encodes the axis of field rows.
        const green=f.type===117?220+Math.round(35*f.val/180):f.type===118?175:100;
        g.fillStyle="rgb(0,"+green+",0)";
        g.beginPath();
        for(const [a,b] of f.pts) g.lineTo(a,b);
        g.fill("evenodd");
      }
    }
    if (Math.hypot(x-pub[0],z-pub[1])<260) {
      g.save(); g.translate(...pub); g.rotate(-angle);
      g.fillStyle="#ff0080"; g.fillRect(-37,-1,69,4); g.restore();
    }
    for (const f of list) {
      if (f.type>101) continue;
      if (f.type===100) {
        if(!f.shoulder) {
          const slabs=(f.x0-42788)**2+(f.z0-22322)**2<785**2;   // Valletta: stone slabs up to the walls
          const brick=!slabs && ((f.flags&16384) || (maltaSettlement(f.x0,f.z0)!=="town" && f.val>=4.8 && f.val<=7.3 && hash2(f.id,70)<.29));
          line(f,brick?"#ff5080":"#ff0080",f.val+(slabs?5.4:f.walk?.24:f.val<4?1.24:2.72));
        }
        if(f.shoulder || f.walk || f.portomaso || f.esplanade) continue;
        for (let i=1;i<f.pts.length && f.val>=4;i++) {
          const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,l=Math.hypot(dx,dz);
          const seed=f.id+i;
          for (let u=10;u<l;u+=24) {
            const side=hash2(seed,u)<.5 ? -1:1, off=side*(f.val/2+.4);
            const X=a+(u*dx-off*dz)/l, Z=b+(u*dz+off*dx)/l;
            if (streetIndex.get(keyOf(X,Z))?.some(e=>{
              if(e.road===f || e.road.val<3 && !e.road.walk) return false;
              const t=clamp(((X-e.a)*e.dx+(Z-e.b)*e.dz)/(e.len*e.len),0,1);
              return Math.hypot(X-e.a-t*e.dx,Z-e.b-t*e.dz)<e.road.val*.5+1;
            })) continue;
            if (maltaDistricts.frontageZone(X,Z) || Math.hypot(X-42739,Z-22290)<8 || maltaRoads.limits(X,Z) || maltaStreets.ursulaLane(X,Z) || paceville.inLane(X,Z)) continue;
            if (Math.hypot(X-pub[0],Z-pub[1])<12 || distance(X,Z)<2) continue;
            if (maltaGuide.some(p=>(p.x-X)**2+(p.z-Z)**2<6**2)) continue;
            streetItems.push({x:X,z:Z,y:groundH(X,Z),ry:Math.atan2(-side*dz,side*dx),near:m=>malteseStreet(m,seed+u)});
          }
        }
      } else if(f.type<100) {
        house(f,wide);
        line(f,"#ff0080",2);
        g.fillStyle="#ff0080"; g.fill();
      }
    }
    // Footways must not erase the centre of a crossing road.
    maltaDistricts.paving(g,x,z);
    for(const f of list) if(f.type===100 && f.walk) line(f,maltaSettlement(f.x0,f.z0)==="village"?"#ff5080":"#ff0080",f.val);
    // Carry the brickwork to the outer kerb even when a footprint's
    // foundation buffer overlaps the pavement.
    for(const f of list) if(f.type===100 && !f.walk && !f.shoulder && f.flags&16384 && !((f.x0-42788)**2+(f.z0-22322)**2<785**2))
      line(f,"#ff5080",f.val+2.36);
    for(const f of list) if(f.type===100 && f.shoulder && !f.gravel && !f.walk)
      line(f,"#0000ff",f.val+1.1);
    for (const f of list) if (f.type===100 && !f.walk && f.val>2) {
      line(f,f.gravel?"#ff0000":f.setts?"#ff3080":"#ff00ff",f.val);
    }
    // Paved approaches in historic squares where land-use polygons stop
    // short of the walls. Retain dirt and grass in the gardens to each side.
    g.save();
    g.lineCap="square";
    for(const [id,width] of [["mdina",8.22],["birgu",7],["rinella",6],["gardjola",3.7],["catacombs",5],["pinu",13]]) {
      const p=maltaGuide.find(g=>g.id===id);
      if(!p || Math.hypot(p.x-x,p.z-z)>extent*1.42) continue;
      line({pts:[[p.x,p.z],[p.tx,p.tz]]},"#ff0080",width);
    }
    g.restore();
    maltaStreets.paving(g,x,z);
    maltaSites.paving(g);
    stJuliansSights.paving(g);
    const furniture=features.filter(f=>f.type<117 && f.x0<x+125 && f.x1>x-125 && f.z0<z+125 && f.z1>z-125);
    const roadSolid=wall=>{
      const radius=Math.hypot(wall.w,wall.d)+.4;
      indexArea(solids,wall.x-radius,wall.z-radius,wall.x+radius,wall.z+radius,wall);
    };
    if(Math.abs(x-42394)<extent+8 && Math.abs(z-22626)<extent+8) vallettaSights.gateFront(wide);
    maltaRoads.draw(wide,x,z,g,roadSolid,list);
    swieqi.draw(wide,x,z,list,roadSolid);
    const shops=maltaDistricts.draw(wide,x,z,list,streetIndex,roadSolid);
    const entry=streetAccess(x,z,shops), access=(u,v,r)=>piazza.open(u,v) || entry(u,v,r) || maltaStairs.near(u,v,Math.min(r,1)+.4);
    for(const item of streetItems)
      if(!access(item.x,item.z,1.1)) add(objects,item.x,item.z,item);
    maltaStreetFurniture(wide,furniture,streetIndex,x,z,roadSolid,access);
    maltaCanopy.populate(wide,x,z,streetIndex,pavement,list,access);
    parking(list);
    maltaStreetEdges(wide,list,streetIndex,x,z,pavement,access);
    maltaCanopy.end();
    islandDaylight.survey(x,z,extent);
    maltaPeople.refresh(x,z,list);
    maltaTraffic.survey(x,z,list);
    if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); blocks=null; }
    if (wide.n) {
      blocks=new THREE.Mesh(wide.geometry(),MAT);
      blocks.customDepthMaterial=islandDaylight.shadowless;
      blocks.castShadow=blocks.receiveShadow=true; scene.add(blocks);
    }
    roadTexture.needsUpdate=true;
    U.uSplat.value=roadTexture;
  }
  function plant(c,r) {
    for (const o of objects.get(c.key)||[]) c.wild.cmds.push(o);
    if (objects.has(c.key) || roofs.has(c.key)) return;
    const x=c.x+CH*r(), z=c.z+CH*r();
    const shore=distance(x,z);
    if (shore<0) {
      if (shore < -6 && shore > -26 && r()<.19) W3D.kit("luzzu",x,z,{y:-.55,ry:r()*TAU,solid:false});
      return;
    }
    if (Math.hypot(x-pub[0],z-pub[1])<24) return;
    const k=roadCanvas.width/(2*extent);
    if (pavement.getImageData((x-cx+extent)*k,(z-cz+extent)*k,1,1).data[0]) return;
    const scrub=shore<18 || x>33000 && z>34500 || x>24900 && x<28200 && z<11200;
    if (scrub || r()<.52) W3D.put(x,z,m=>{
      for (let i=0;i<4;i++) {
        const a=i*2.4, dx=Math.cos(a)*i*.43,dz=Math.sin(a)*i*.43;
        const y=groundH(x+dx,z+dz)-m.y;
        m.blob(.88-i*.14,.41-i*.06,.62-i*.09,i%2?"#ad936f":"#cbb086",dx,y,dz,{rough:.29,glow:7});
        m.tuft(dx+.3,y,dz-.23,.54,"#596239","#9aa85d");
      }
    });
    for(let j=0;j<9;j++) {
      const u=x+r()*4-2,v=z+r()*4-2,h=groundH(u,v);
      if(h>.6) c.wild.grass.push([u,h,v,.24+r()*.44,"#7d7337",j%3?"#c9b266":"#7f8f4c"]);
    }
  }
  let pending;
  function load() {
    return pending ||= openData().catch(error=>{ pending=null; throw error; });
  }
  async function readLayer(url) {
    const response=await fetch(url);
    if (!response.ok) throw Error("Malta map unavailable");
    const bytes=await response.arrayBuffer();
    const data=new Uint8Array(bytes)[0]===31 ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : bytes;
    return new DataView(data);
  }
  let districtRequest;
  function loadDistricts() {
    return districtRequest ||= readLayer("/world/malta/districts.json.gz?v=2")
      .then(maltaDistricts.load).catch(()=>{ districtRequest=null; });
  }
  async function openData() {
    if (ready) return;
    const [base,details,heights,canopy]=await Promise.all([
      readLayer("/world/malta/islands.bin.gz?v=2"),
      readLayer("/world/malta/streets.bin.gz?v=6").catch(()=>null),
      readLayer("/world/malta/heights.bin.gz?v=1").catch(()=>null),
      readLayer("/world/malta/canopy.bin.gz?v=1").catch(()=>null),
      loadDistricts()
    ]);
    // Optional layers leave the core atlas playable on a partial update.
    maltaCanopy.load(canopy);
    inferredHeights.clear();
    if(heights && heights.byteLength>=4 && (heights.byteLength-4)%5===0 &&
        heights.getUint32(0,true)===base.byteLength) {
      let offset=0;
      for(let i=4;i<heights.byteLength;i+=5) {
        offset+=heights.getUint32(i,true);
        const metres=heights.getUint8(i+4);
        if(offset<base.byteLength-5 && metres>=3 && metres<=36) inferredHeights.set(offset,metres);
      }
    }
    if(details) for(let p=0;p+8<=details.byteLength;) {
      const a=details.getInt16(p,true), b=details.getInt16(p+2,true), size=details.getUint32(p+4,true);
      p+=8;
      if(p+size>details.byteLength) break;
      streetTiles.set(key(a,b),{x:a*1024,z:b*1024,start:p,end:p+size,data:details});
      p+=size;
    }
    buffer=base;
    const data=base.buffer;
    columns=buffer.getUint16(2,true);
    dem=new Uint8Array(data,4,buffer.getUint16(0,true)*columns);
    let p=4+dem.length;
    const n=buffer.getUint16(p,true); p+=2;
    for (let i=0;p<data.byteLength;i++) {
      const a=buffer.getInt16(p,true), b=buffer.getInt16(p+2,true), size=buffer.getUint32(p+4,true);
      p+=8;
      if (i<n) coasts.set(key(a,b),new Int8Array(data,p,size));
      // Negative column keys store the surface overlay for the same tile.
      else tiles.set(key(a,b),{x:Math.abs(a)*1024,z:b*1024,start:p,end:p+size});
      p+=size;
    }
    maltaCars.prepare();
    maltaSites.prepareProps();
    buildBeggars(...pub,angle);
    neighbours();
    maltaStreets.build(row);
    for(const site of maltaDetails) site.build?.(row);
    schreiberStreet(...pub,angle);
    piazza.lettering(); // last, into the space left on the sign sheet
    ATLAS.tex.needsUpdate=true;
    ready=true;
  }
  return {features:nearby,bounds,leave,nearby,skyline,project,load,loadDistricts,landing,distance,height,update,plant,solids,roofs,inside,
    pub:[...pub,angle],beggars:[pub[0]+.30,pub[1]-2.65,angle-Math.PI]};
})();
