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
// The colour of a footway or a square in the paving picture. Rose brick belongs to the modern villages. The lanes of the
// walled towns have stone slabs, and a path through open country is trodden earth.
const maltaOldTowns=[[42788,22322,785],[32860,23765,190],[18064,5990,130]];   // Valletta, Mdina and the Cittadella
const inOldTown=f=>maltaOldTowns.some(([x,z,r])=>(f.x0-x)**2+(f.z0-z)**2<r*r);
function maltaPaved(f) {
  if(f.gravel || f.country) return "#ff0000";
  return maltaSettlement(f.x0,f.z0)==="village" && !inOldTown(f) ? "#ff5080" : "#ff0080";
}
// Does this road have pavements of rose brick?
function maltaBrick(road) {
  if(inOldTown(road)) return false;
  if(road.flags&16384) return true;
  return maltaSettlement(road.x0,road.z0)!=="town" && road.val>=4.8 && road.val<=7.3 && hash2(road.id,70)<.29;
}
const malta = (() => {
  const kinds = ["yes","house","apartments","church","hotel","industrial","school","garage","commercial","greenhouse","roof","tower"];
  const pub = [40795.21, 19649.86], angle = Math.PI - .115;
  const bounds = { x0: 12000, z0: 1000, w: 38000, d: 35000 };
  const tiles = new Map(), streetTiles = new Map(), coasts = new Map();
  let buffer, dem, columns;
  // What the survey from the air saw of a building, by its byte offset in islands.bin.gz: metres | colour << 8 | solar << 12.
  const surveyed=new Map();
  let roofColours=[];
  // The colours of the open ground: the picture for the far land, and its pixels for the ground close by.
  const LAND={x:9216,z:-1024,w:46080,d:43008,step:32,image:null,pixels:null};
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
  // The sand beaches, each as the line of its shore. Sand slopes gently into
  // the water, where rock and quays drop off, and waves break on it.
  const sands=[[27478,18378,27558,18517],[27586,18930,27512,19039],[28236,14690,28344,14854],
    [26386,13100,26458,13112],[25690,9420,25668,9482],[21976,4246,22160,4242],[40480,19320,40512,19362]].map(([x0,z0,x1,z1])=>
    ({a:[x0,z0],b:[x1,z1],x:(x0+x1)/2,z:(z0+z1)/2,reach:Math.hypot(x1-x0,z1-z0)/2+44}));
  // The harbours of Sliema, Gzira, Ta' Xbiex and Msida are built up with stone right down to the water.
  // Manoel Island in the middle of them is not.
  const walled=(x,z)=>x>40560 && x<42180 && z>21180 && z<22700 && !(x>41228 && x<42000 && z>21585 && z<22075);
  // 1 on a beach and in the shallows before it, 0 at rocks and quays.
  function sandy(x,z) {
    for(const s of sands) if(Math.abs(x-s.x)<s.reach && Math.abs(z-s.z)<s.reach) return 1-smooth(22,44,segDist(x,z,s.a,s.b));
    return 0;
  }
  function altitude(x,z) {
    return sample(dem,columns,(x-9216)/16,(z+1024)/16)/2;
  }
  // Three coasts and two parks have their measured ground (sights/coast-ground.js); a seam ties it to the rest.
  function height(x,z) {
    const share=coastGround.share(x,z);
    return share===1 ? coastGround.height(x,z) : share ? lerp(natural(x,z),coastGround.height(x,z),share) : natural(x,z);
  }
  const natural=(x,z)=>shoreRoads.lift(x,z,bare(x,z),(x,z)=>bare(x,z,3.2));
  // from: no place counts as closer to the sea than this. A low road keeps its level that way.
  function bare(x,z,from=-99) {
    const shore = distance(x,z), quay = spinola.bed(x,z,shore) ?? portomaso.bed(x,z);
    if (quay != null) return quay;
    const d = Math.max(shore,spinola.dry(x,z) ? 30 : from);
    const deck=stJuliansSights.bridge(x,z);
    if (deck != null && d<4) return Math.max(deck,altitude(x,z)*smooth(0,9,d));
    const sand=sandy(x,z);
    if (d < -6 && !sand) return -4;
    const e = Math.hypot(x-pub[0],z-pub[1]);
    let h = e < 36 ? lerp(altitude(...pub),altitude(x,z),smooth(14,36,e)) : altitude(x,z);
    // Keep the low waterfront streets flat right up to the quay edge.
    if (d<0) return Math.max(-4,d*lerp(.68,.15,sand));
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
    h=vallettaWalls.level(x,z,h);
    return Math.max(1.5,maltaCarParks.level(x,z,maltaSites.level(x,z,paceville.level(x,z,maltaStreets.level(x,z,h))))) * smooth(0,northernSights.bank(x,z,lerp(vallettaWalls.bank(x,z,Math.min(30,2.2 + Math.max(0,h-7))),17,sand)),d);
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
  // The list of a tile, unfolded in small steps. Somebody who needs it at once calls decode() and gets the rest in one go.
  function* opened(tile) {
    while(!tile.list) {
      const {done,value}=(tile.work||=unfold(tile)).next();
      if(done) { tile.list=value; tile.work=null; }
      else yield;
    }
    return tile.list;
  }
  function decode(tile) {
    const work=opened(tile);
    for(;;) { const {done,value}=work.next(); if(done) return value; }
  }
  const SOME=60;   // things unfolded in one step
  function* unfold(tile) {
    // Tags belong to the tile of a road's first point. Its middle can be
    // hundreds of metres away, outside the current furniture search.
    const extra=tile.data?null:streetTiles.get(key(tile.x/1024,tile.z/1024));
    if(extra) yield* opened(extra);
    const tags=tile.data?new Map():extra?.tags;
    const list = [], data = tile.data || buffer;
    let count=0;
    // The houses that the survey added follow in a part of their own.
    for (const [start,end] of tile.more ? [[tile.start,tile.end],tile.more] : [[tile.start,tile.end]]) for (let pos = start; pos < end;) {
      if(++count%SOME===0) yield;
      const id = pos, type = data.getUint8(pos), val = data.getUint16(pos+1,true)/10, n = data.getUint16(pos+3,true);
      pos += 5;
      // Left out by the tools: a ship, a lane inside a block (255), a block that the survey cut into its houses (254).
      if(type>=254) { pos+=4*n; continue; }
      const pts = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      // Decimetres, each point counted from the one before.
      for (let k = 0, u = 0, v = 0; k < n; k++,pos+=4) {
        u = u+data.getInt16(pos,true)<<16>>16; v = v+data.getInt16(pos+2,true)<<16>>16;
        const x = tile.x + u/10, z = tile.z + v/10;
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
        // The packed bits mirror tools/build-malta-streets.py. The width in
        // them is the one on the map. The road itself carries the width that
        // fits between the houses (tools/fit-malta-streets.py).
        const flags=f.flags=tags?.get(roadKey(pts)) || 0;
        f.wide=((flags>>6)&127)/10 || f.val;
        const hamlet=maltaSettlement(f.x0,f.z0)==="village";
        f.farm=!!(flags&8192) && f.wide<6 && !(flags&8) &&
          (!hamlet || f.pts.length>2 || Math.hypot(x1-x0,z1-z0)>32);
        // A short lane between town houses (32768) is paved, even where the map calls it unpaved.
        const alley=!!(flags&32768) && maltaSettlement(f.x0,f.z0)==="town";
        f.gravel=!!(flags&1) && !alley || f.x0>24500 && f.x1<27200 && f.z0>8600 && f.z1<11000 || (f.wide<=5 && !(flags&10) && maltaSettlement(f.x0,f.z0)==="coastal");
        f.walk=!!(flags&2) && !(flags&8) || vallettaCore((x0+x1)/2,(z0+z1)/2);
        f.setts=!!(flags&2) && !f.walk;
        // Streets in Valletta are paved from wall to wall.
        f.shoulder=f.gravel || f.farm || !!(flags&4) && (x0-42788)**2+(z0-22322)**2>785**2;
        if(pts.length>1 && x0<44000 && x1>37500 && z0<23700 && z1>17200) maltaDistricts.prepare(f);
      }
      if(type<100 && !maltaDistricts.footprint(f,list)) continue;
      if(maltaRoads.prepare(f)===false) continue;
      swieqi.prepare(f); stJuliansSights.ground(f);
      if (paceville.include(f) && maltaSites.prepare(f) && !maltaStreets.overSteps(f)
          && (type>=100 || maltaDetails.every(site=>site.prepare?.(f)!==false))) list.push(f);
    }
    if(tile.data) tile.tags=tags;
    else yield* surroundings(list);
    return list;
  }
  const NEXT_DOOR=48;   // side of the squares in which the houses round a thing are looked up
  const span=f=>Math.max(f.x1-f.x0,f.z1-f.z0);
  // Marks what stands in the open: houses without a full-size neighbour ("alone") and footpaths far from any house ("country").
  function* surroundings(list) {
    const homes=new Map(), square=(x,z)=>Math.floor(x/NEXT_DOOR)*1000+Math.floor(z/NEXT_DOOR);
    for(const f of list) if(f.type<100) {
      const k=square((f.x0+f.x1)/2,(f.z0+f.z1)/2);
      if(homes.has(k)) homes.get(k).push(f); else homes.set(k,[f]);
    }
    const near=(x,z,test)=>{
      for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) if(homes.get(square(x+i*NEXT_DOOR,z+j*NEXT_DOOR))?.some(test)) return true;
      return false;
    };
    yield;
    const ends=roadEnds(list);
    let count=0;
    for(const f of list) {
      if(++count%SOME===0) yield;
      const x=(f.x0+f.x1)/2, z=(f.z0+f.z1)/2;
      if(f.type===100) {
        // A scrap of road between two footpaths belongs to the square around it.
        if(ends.has(f)) f.walk=ends.get(f).every(({next})=>next.size>0 && [...next].every(g=>g.walk));
        // The houses beside a street in Valletta may be in another tile.
        f.country=f.walk && !vallettaCore(x,z) && !near(x,z,()=>true);
        f.shoulder||=f.country;   // no kerb and no paved margin either
      }
      else if(f.type<3 && !f.val && !ownModel(f) && span(f)<18) f.alone=!near(x,z,g=>g!==f && span(g)>9 && touching(f,g));
    }
  }
  // For every scrap of road, shorter than it is wide: the other roads that touch its two ends.
  function roadEnds(list) {
    const ends=new Map(), cells=new Map(), cell=(x,z)=>Math.round(x)*1e6+Math.round(z), roads=list.filter(f=>f.type===100);
    for(const f of roads) if(!f.walk && span(f)<f.val) {
      ends.set(f,[f.pts[0],f.pts.at(-1)].map(([x,z])=>{
        const end={f,x,z,next:new Set()};
        for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) {
          const k=cell(x+i,z+j);
          if(cells.has(k)) cells.get(k).push(end); else cells.set(k,[end]);
        }
        return end;
      }));
    }
    for(const g of roads) for(const [x,z] of g.pts) {
      const some=cells.get(cell(x,z));
      if(some) for(const end of some) if(g!==end.f && Math.hypot(x-end.x,z-end.z)<.5) end.next.add(g);
    }
    return ends;
  }
  // Do two houses stand wall to wall?
  function touching(f,g) {
    const gap=1.4;
    if(g.x0>f.x1+gap || g.x1<f.x0-gap || g.z0>f.z1+gap || g.z1<f.z0-gap) return false;
    const meets=(a,b)=>a.pts.some(p=>b.pts.some((q,i)=>segDist(p[0],p[1],q,b.pts[(i+1)%b.pts.length])<gap));
    return meets(f,g) || meets(g,f);
  }
  // The steps lie all over the islands and are built in one go. Their tiles stay open until the last one stands.
  let keepTiles=false;
  const FORGET=600;   // metres, more than any search: a small search must not close what the next large one needs
  // A thing belongs to the tile of its first point and can reach a kilometre into the next one.
  const reaches=(t,x,z,r)=>x>=t.x-1024-r && x<=t.x+2048+r && z>=t.z-1024-r && z<=t.z+2048+r;
  // Unfolds the tiles that the next window will need, for a few milliseconds.
  function openAhead(x,z,budget) {
    const until=performance.now()+budget;
    for(const t of tiles.values()) if(!t.list && reaches(t,x,z,extent+130)) {
      const work=opened(t);
      while(!work.next().done) if(performance.now()>until) return;
    }
  }
  function nearby(x,z,r,source=tiles) {
    const found = [];
    for (const t of source.values()) {
      if (!reaches(t,x,z,r)) {
        if (!keepTiles && !reaches(t,x,z,Math.max(r,FORGET))) t.list = t.tags = t.work = null;
        continue;
      }
      for (const f of decode(t))
        if (f.x0 < x+r && f.x1 > x-r && f.z0 < z+r && f.z1 > z-r) found.push(f);
    }
    if(source===streetTiles) return found;
    for (const f of row)
      if (f.x0<x+r && f.x1>x-r && f.z0<z+r && f.z1>z-r) found.push(f);
    return found;
  }
  // Everything mapped in one square kilometre, for the view from far away.
  // Squares that the detailed city doesn't hold are forgotten again.
  function* square(i,j) {
    const read=function*(source,k) {
      const t=source.get(k);
      return t ? t.list || (yield* unfold(t)) : [];
    };
    const extra=streetTiles.get(key(i,j)), kept=extra?.list;
    // Houses that aren't on the map: Spinola's, Mercury's and their neighbours.
    const drawn=row.filter(f=>Math.floor(f.x0/1024)===i && Math.floor(f.z0/1024)===j);
    const found={features:[...(yield* read(tiles,key(i,j))),...(yield* read(tiles,key(-i,j))),...drawn],land:(yield* read(streetTiles,key(i,j))).filter(f=>f.type>=117 && f.type<=122 && f.type!==120)};
    if(extra && !kept && !tiles.get(key(i,j))?.list) extra.list=extra.tags=null;
    return found;
  }
  function closeTiles() {
    for (const t of [...tiles.values(),...streetTiles.values()]) t.list=t.tags=t.work=null;
  }
  function inside(f,x,z) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) return false;
    const pts = f.pts;
    let odd = false;
    for (let i = 0,j = pts.length-1; i < pts.length; j = i++) {
      // By index: asked for every frame, and this makes no garbage.
      const u = pts[i][0], v = pts[i][1], a = pts[j][0], b = pts[j][1];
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
      touches(s,x,z,.36))) return false;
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
  // What the game knows about the window it plays in (now) and, while a new one is drawn, about that one (next).
  // `use` chooses which of the two the names below stand for.
  // plots: the footprints of the houses by square; squares: open places; floors: what malta/streets/pavements.js keeps.
  const blank = () => ({ cx: NaN, cz: NaN, objects: new Map(), solids: new Map(), roofs: new Map(), plots: new Map(), streetIndex: new Map(),
    floors: new Map(), squares: [], paved: null, meshes: [] });
  let now = blank(), next = blank(), steps = null;
  let { objects, solids, roofs, plots, streetIndex, squares, cx, cz, paved } = now;
  function use(w) {
    ({ objects, solids, roofs, plots, streetIndex, squares, cx, cz, paved } = w);
    maltaPavements.use(w.floors);
  }
  function empty(w) {
    for (const m of w.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    w.meshes.length = 0;
    for (const map of [w.objects, w.solids, w.roofs, w.plots, w.streetIndex, w.floors]) map.clear();
    w.cx = w.cz = NaN; w.paved = null;
  }
  // A mesh of the window that is being drawn. The graphics card takes it in now, but it shows only together with the rest.
  function stage(mesh,parent=scene) {
    mesh.geometry.setDrawRange(0,0);
    mesh.frustumCulled=mesh.matrixAutoUpdate=false;
    next.meshes.push(mesh); parent.add(mesh);
    mesh.updateMatrix(); mesh.updateMatrixWorld();
  }
  function add(map,x,z,item) {
    const k = keyOf(x,z);
    if (!map.has(k)) map.set(k,[]);
    map.get(k).push(item);
  }
  function indexArea(map,x0,z0,x1,z1,item) {
    for(let x=Math.floor(x0/CH);x<=Math.floor(x1/CH);x++)
      for(let z=Math.floor(z0/CH);z<=Math.floor(z1/CH);z++) add(map,x*CH,z*CH,item);
  }
  // Match the outside of each wall to a street centreline in this tile.
  // A short outward ray avoids decorating party walls behind a neighbour.
  function indexStreets(list) {
    for(const f of list) if(f.type===100) {
      for(let j=1;j<f.pts.length;j++) {
        const [a,b]=f.pts[j-1], [c,d]=f.pts[j];
        const dx=c-a,dz=d-b,len=Math.hypot(dx,dz);
        if(len<.25) continue;
        // Houses in the garden suburbs stand well back from the road.
        const reach=f.val*.5+(a>38640 && a<40400 && b>19130 && b<20620 ? 15 : 6.25);
        indexArea(streetIndex,Math.min(a,c)-reach,Math.min(b,d)-reach,
          Math.max(a,c)+reach,Math.max(b,d)+reach,{a,b,dx,dz,reach,len,road:f,i:j});
      }
    }
  }
  // On a mapped street or path? They hold Emma even where the coarse height map makes them too steep.
  function onStreet(x,z) {
    for(const e of streetIndex.get(keyOf(x,z)) || []) {
      const t=clamp(((x-e.a)*e.dx+(z-e.b)*e.dz)/(e.len*e.len),0,1);
      if(Math.hypot(x-e.a-t*e.dx,z-e.b-t*e.dz)<e.road.val*.5+.3) return true;
    }
    return false;
  }
  function onCarriageway(x,z,aisles=true) {
    return !!streetIndex.get(keyOf(x,z))?.some(({a,b,dx,dz,len,road})=>{
      if(road.val<3 || road.walk || !aisles && road.aisle) return false;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1);
      return Math.hypot(x-a-t*dx,z-b-t*dz)<road.val*.5;
    });
  }
  function touches(s,x,z,r) {
    const dx=x-s.x,dz=z-s.z;
    if(s.r) return Math.hypot(dx,dz)<s.r+r;
    return Math.abs(dx*s.c-dz*s.s)<s.w+r && Math.abs(dx*s.s+dz*s.c)<s.d+r;
  }
  // bay: a marked place in a car park (streets/car-parks.js), where the next car stands closer than in the street.
  // Says whether the car found room.
  function park(road,x,z,c,s,seed,bike=false,bay=false) {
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
    if(!bay) for(const edge of streetIndex.get(keyOf(x,z)) || []) {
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
    const half=bike?.37:.825, clearance=bay?half:half+(bike?.12:.215);
    const slope=(groundH(x+s,z+c)-groundH(x-s,z-c))*.5;
    const grade=(groundH(x+c*w,z-s*w)-groundH(x-c*w,z+s*w))/(2*w);
    if(Math.abs(slope)>.125 || Math.abs(grade)>.19) return;
    // Test both axles and the centre against kerbs, walls and prior cars.
    for(const t of bay?[half-w-.2,0,w-half+.2]:[-w,0,w]) {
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
    return true;
  }
  function parking(list) {
    const plazas=list.filter(f=>f.type===104);
    for(const f of list) if(f.type===100) {
      for(let i=1;i<f.pts.length;i++) {
        const rows=maltaKerbs(f,i);
        if(!rows.length) continue;
        const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,len=Math.hypot(dx,dz);
        if(len<10) continue;
        for(const {side,bikes} of rows) {
          const c=side*dx/len,s=-side*dz/len;
          // Leave a pull-in on long parking rows. The traffic survey still checks
          // both the space and the entire approach for walls and junctions.
          const pullIn=!bikes && len>=32 && (side<0 || !(f.flags&16));
          for(let t=4.6;t<len-4.1;t+=5.85) {
            if(pullIn && Math.abs(t-len*.5)<9) continue;
            const [left,right]=maltaCarriageways.through(f,i,(t-2.4)/len,(t+2.4)/len), off=(side<0?-left:right)-.96;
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
  const onSquare=(x,z)=>Math.hypot(x-42666,z-22492)<37 || squares.some(f=>inside(f,x,z));
  function streetFace(x,z,nx,nz) {
    if(onSquare(x+3*nx,z+3*nz)) return true;
    const lines=streetIndex.get(keyOf(x,z));
    if(!lines) return false;
    for(const {a,b,dx,dz,reach,len} of lines) {
      if(Math.abs(nx*dx+nz*dz)>.68*len) continue;
      const t=((x-a)*dx+(z-b)*dz)/(len*len);
      if(t*len < -1.7 || (t-1)*len>1.7) continue;
      const depth=(a+dx*t-x)*nx+(b+dz*t-z)*nz;
      if(depth>.4 && depth<reach) return true;
    }
    return false;
  }
  const ownModel=f=>f.pv || f.site || f.monument || f.harbour || f.central || f.north;
  // The height that the laser survey measured, in metres above the street. 0: unknown, or the map says otherwise.
  const measured=f=>f.val || ownModel(f) ? 0 : surveyed.get(f.id)&255;
  // The colour of a roof as seen from the air.
  const roofColour=id=>surveyed.has(id) ? roofColours[surveyed.get(id)>>8&15] : undefined;
  // 0: no solar panels, 1: a few, 3: they cover the roof.
  const solar=id=>surveyed.get(id)>>12&3;
  // How the open ground looks from the air at a point, or null where nobody saw it.
  function landColour(x,z) {
    if(!LAND.pixels) return null;
    const u=(x-LAND.x)/LAND.step-.5, v=(z-LAND.z)/LAND.step-.5, i=Math.floor(u), j=Math.floor(v), w=LAND.w/LAND.step;
    if(i<0 || j<0 || i>=w-1 || j>=LAND.d/LAND.step-1) return null;
    const a=LAND.pixels, k=(j*w+i)*4, s=u-i, t=v-j;
    return [0,1,2].map(c=>lerp(lerp(a[k+c],a[k+4+c],s),lerp(a[k+4*w+c],a[k+4*w+4+c],s),t));
  }
  const planArea=({pts})=>Math.abs(pts.reduce((sum,[x,z],i)=>{ const [a,b]=pts[(i+1)%pts.length]; return sum+x*b-a*z; },0))/2;
  // The foot and the roof of a building, from the ground at its corners.
  function levels(f,ys) {
    const {type,val,id,x0,z0,x1,z1}=f, base=Math.min(...ys), high=Math.max(...ys);
    const small = Math.min(x1-x0,z1-z0)<5 || type===7 || type===9 || type===10;
    const district=maltaSettlement(x0,z0), dice=hash2(id,41);
    const floors = small ? 1 : type===3 ? 5 : type===4 ? 6 : type===5 ? 2 :
      district==="coastal" && type<2 ? 1 :
      district==="village" && type<2 ? (dice<.23?1:dice<.83?2:3) :
      type===1 ? (dice<.64?2:3) : 2+Math.floor(dice*3);
    // A hut in a garden or on a quay is no tower: without a neighbour the plan has to be wide enough for its storeys.
    const limit=f.alone && !surveyed.has(f.id) ? high+3.2*clamp(Math.round(planArea(f)/38),1,3)  : Infinity;
    // The survey measured the roof above the street, not above the highest corner
    // of the footprint. Preserve a full storey at the uphill end.
    const estimate=measured(f);
    return {base,top:maltaRoof(f,base,Math.min(limit,estimate ? Math.max(high+2.85,(base+high)/2+estimate) :
      high+(val || floors*3.15)))};
  }
  // Metres from this point to the edge of the nearest carriageway.
  function roadside(x,z) {
    let best=9;
    for(const edge of streetIndex.get(keyOf(x,z))||[])
      if(!edge.road.walk && edge.road.val>=2.3) best=Math.min(best,maltaCarriageways.away(edge,x,z));
    return best;
  }
  // Mapped houses can overlap by some centimetres. A window or a door in such a
  // wall would have only its frame in the open, on the wall of the neighbour.
  // Gives the height up to which most of the wall is covered, or nothing.
  const crest=f=>f.crest ??= levels(f,f.pts.map(([x,z])=>groundH(x,z))).top;
  function buried(f,x,z,dx,dz,nx,nz) {
    let hidden=0, low=1e9;
    for(const t of [.1,.3,.5,.7,.9]) {
      const u=x+dx*t+nx*.12, v=z+dz*t+nz*.12;
      let top=-1e9;
      for(const g of plots.get(keyOf(u,v))||[]) if(g!==f && inside(g,u,v)) top=Math.max(top,crest(g));
      if(top>-1e9) { hidden++; low=Math.min(low,top); }
    }
    return hidden>2 ? low : undefined;
  }
  // A long wall can run on past the neighbour that covers most of it. Gives the
  // longest stretch that stands free, from and to as parts of the wall, or nothing.
  function exposed(f,x,z,dx,dz,nx,nz) {
    const len=Math.hypot(dx,dz), n=Math.ceil(len);
    const covered=(t,d)=>{
      const u=x+dx*t+nx*d, v=z+dz*t+nz*d;
      return (plots.get(keyOf(u,v))||[]).some(g=>g!==f && inside(g,u,v));
    };
    let from=0, best=0, at=0;
    for(let i=0;i<=n;i++) {
      const t=(i+.5)/n;
      if(i<n && !covered(t,.12) && !covered(t,.9)) continue;
      if(i-from>best) { best=i-from; at=from; }
      from=i+1;
    }
    if(best*len/n<3) return;
    const t=(at+best/2)/n;
    return {from:at/n,to:(at+best)/n,street:streetFace(x+dx*t,z+dz*t,nx,nz)};
  }
  // Which walls of a house face a street: bit 1 on the one side of the outline,
  // bit 2 on the other. Asked for when the house is drawn, so that a house that
  // came into view during a walk has the same front as one seen on arrival.
  // Bit 4 is a party wall, bare up to the height in "over", but for the stretch in "free".
  function streetWalls(f) {
    if(f.fronts) return f.fronts;
    const {pts}=f;
    const area=pts.reduce((sum,[x,z],i)=>{ const [a,b]=pts[(i+1)%pts.length]; return sum+x*b-a*z; },0), out=area<0?1:-1;
    const over=[], free=[], fronts=pts.map(([x,z],i)=>{
      const [a,b]=pts[(i+1)%pts.length],len=Math.hypot(a-x,b-z);
      if(len<2.3) return 0;
      const nx=(z-b)/len,nz=(a-x)/len, mx=(x+a)/2,mz=(z+b)/2;
      over[i]=buried(f,x,z,a-x,b-z,nx*out,nz*out);
      if(over[i]!==undefined) {
        free[i]=exposed(f,x,z,a-x,b-z,nx*out,nz*out);
        return 4;
      }
      // A long wall can face several short segments either side of a bend.
      let mask=0;
      for(const t of len>9?[.5,.17,.83]:[.5]) {
        const X=mx+(t-.5)*(a-x),Z=mz+(t-.5)*(b-z);
        if(streetFace(X,Z,nx,nz)) mask|=1;
        if(streetFace(X,Z,-nx,-nz)) mask|=2;
      }
      return mask;
    });
    fronts.over=over; fronts.free=free;
    // Roads beyond the edge of this map are not known yet.
    if(Math.max(f.x1-cx,cx-f.x0,f.z1-cz,cz-f.z0)<extent) f.fronts=fronts;
    return fronts;
  }
  // The shopfronts of a house. Heights are from the foot of the house.
  function shopfronts(f) {
    if(f.shops) return f.shops;
    if(!maltaShops.busy(f)) return [];
    const [u,v]=f.pts[0], ys=f.pts.map(([x,z])=>groundH(x,z)), {base,top}=levels(f,ys);
    const spans=malteseBuilding.seat(u,base,v,f.pts.map(([x,z],i)=>[x-u,z-v,ys[i]-base]),top-base,kinds[f.type],f.id,streetWalls(f),maltaShops.of(f));
    if(f.fronts) f.shops=spans;
    return spans;
  }
  // Two lists for all that is drawn again with every map: the last one's and the new one's. Most big houses stand in both.
  // They are carried over: the same corners, moved by the way between the two middles.
  const lists=[0,1].map(()=>Object.assign(new Builder(),{houses:new Map()}));
  function carry(f,wide,detail) {
    const [last]=lists, h=last.houses.get(f);
    if (h?.detail!==detail) return false;
    const n=wide.n, ni=wide.ni, n1=n+h.n1-h.n, ni1=ni+h.ni1-h.ni, dx=last.ox-wide.ox, dz=last.oz-wide.oz;
    wide.room(n1-n,ni1-ni);
    for (let a=3*h.n, b=3*n;b<3*n1;a+=3, b+=3) {
      wide.pos[b]=last.pos[a]+dx; wide.pos[b+1]=last.pos[a+1]; wide.pos[b+2]=last.pos[a+2]+dz;
    }
    for (const k of ["col","lit"]) wide[k].set(last[k].subarray(4*h.n,4*h.n1),4*n);
    for (let i=ni, k=h.ni;i<ni1;i++, k++) wide.idx[i]=last.idx[k]+n-h.n;
    wide.houses.set(f,{detail,n,ni,n1,ni1});
    wide.n=n1; wide.ni=ni1;
    return true;
  }
  function house(f,wide) {
    const {pts,type,id,x0,z0,x1,z1} = f;
    const ys = pts.map(([x,z]) => groundH(x,z)), {base,top} = levels(f,ys);
    // Elevations in 1.25 m increments, plus a stable tint per footprint.
    roofGrid.fillStyle="rgb("+Math.round(top*.8)+","+Math.round(base*.8)+","+Math.floor(hash2(id,68)*255)+")";
    // A square reaches under the tower beside it and must not hide its height.
    roofGrid.globalCompositeOperation=mercury.squares.has(f.mer)?"lighten":"source-over";
    roofGrid.beginPath();
    for (const [x,z] of pts) roofGrid.lineTo(x,z);
    roofGrid.fill();
    const [u,v] = pts[0];
    const local = pts.map(([x,z],i)=>[x-u,z-v,ys[i]-base]);
    const draw = (m,near,plain) => paceville.draw(f,m,near,base,top) || maltaLandmarks(f,m,near,base,top) ||
      malteseBuilding(m,local,top-base,kinds[type],near,id,plain?null:streetWalls(f),plain?[]:shopfronts(f));
    if (Math.max(x1-x0,z1-z0)>34 || !f.spi && maltaRoof(f,0,0)>0) {
      // Drawn again with every map, so the far ones can do without a street front.
      const away=Math.max(x0-cx,cx-x1,z0-cz,cz-z1), near=away<80, plain=away>=110, detail=near?2:plain?0:1;
      if (!carry(f,wide,detail)) {
        const n=wide.n, ni=wide.ni;
        wide.at(u,base,v,0);
        draw(wide,near,plain);
        // Without fronts it stands at the edge of the map, where not every road is known yet.
        if (plain || f.fronts) wide.houses.set(f,{detail,n,ni,n1:wide.n,ni1:wide.ni});
      }
    } else add(objects,(x0+x1)/2,(z0+z1)/2,{x:u,z:v,y:base,ry:0,near:m=>draw(m,true),far:m=>draw(m,false)});
    if (type===10) return;
    f.deck=maltaDeck(f,top);
    // The walls end a parapet above the floor of the roof, even where a dome or a tower gives the building its height.
    const crest=Math.min(top,f.deck+1.3);
    // Mercury Tower has a way through at its foot, and its upper half reaches over this outline: it brings its own solids.
    const tower=f.site==="mercury", over=tower?8:0;
    if(tower) local.solids=mercuryTower.solids;
    indexArea(roofs,x0-over,z0-over,x1+over,z1+over,{f,top:f.deck,crest,local});
    for (let i=0;i<pts.length && !tower;i++) {
      const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length], len=Math.hypot(c-a,d-b);
      if (len<.05) continue;
      const wall={x:(a+c)/2,z:(b+d)/2,w:len/2,d:.095,c:(c-a)/len,s:(b-d)/len,y0:base-2,y1:crest,cam:true};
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
        row.at(-1).bars=[{kind:"pub",name:"",bars:j%2?"#2b6261":"#7c3431",edge:0,at:3.5,space:2}];
      }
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
      coastTexels[4*(i+n*j)+1]=Math.round(255*sandy(x+4*i-extent+2,z+4*j-extent+2));
    }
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
    roofGrid.globalCompositeOperation="source-over";
    roofGrid.fillStyle="black";
    roofGrid.fillRect(x-extent-1,z-extent-1,2*extent+2,2*extent+2);
  }
  function leave() {
    tritonWater.clear();
    maltaRoads.clear();
    maltaTraffic.clear();
    islandDaylight.planLamps(); islandDaylight.switchLamps();
    steps=null; empty(now); empty(next); use(now);
    maltaCanopy.begin(0,0); maltaCanopy.show();
    closeTiles();
  }
  // Is this spot beside a road free of other roads, shopfronts and the lanes with furniture of their own?
  function kerbFree(x,z,road) {
    if(streetIndex.get(keyOf(x,z))?.some(e=>{
      if(e.road===road || e.road.val<3 && !e.road.walk) return false;
      const t=clamp(((x-e.a)*e.dx+(z-e.b)*e.dz)/(e.len*e.len),0,1);
      return Math.hypot(x-e.a-t*e.dx,z-e.b-t*e.dz)<e.road.val*.5+1;
    })) return false;
    if(maltaDistricts.frontageZone(x,z) || Math.hypot(x-42739,z-22290)<8 || maltaRoads.limits(x,z)) return false;
    if(maltaStreets.ursulaLane(x,z) || paceville.inLane(x,z)) return false;
    return Math.hypot(x-pub[0],z-pub[1])>=12 && distance(x,z)>=2;
  }
  // Where street lamps stand along a road. The far city shows them as points of light at the same places.
  function lampSpots(width,pts,apart,visit) {
    let left=apart*hash2(...pts[0]);
    for(let i=1;i<pts.length;i++) {
      const [a,b]=pts[i-1], dx=pts[i][0]-a, dz=pts[i][1]-b, l=Math.hypot(dx,dz)||1, side=width*.55+.25;
      for(;left<l;left+=apart) visit(a+(dx*left-dz*side)/l,b+(dz*left+dx*side)/l,width>7?8.2:4.9,Math.atan2(-dz,dx));
      left-=l;
    }
  }
  // Comino has no street lamps.
  const lampRoad=f=>f.type===100 && !f.aisle && !f.gravel && !f.farm && f.val>=3 && !(f.x0>24500 && f.x1<27200 && f.z0>8600 && f.z1<11000);
  // Lamps for every street that has no other light. Narrow lanes get the old lanterns, roads a steel arm.
  function lampRow(m,list,access) {
    for(const f of list) if(lampRoad(f)) lampSpots(f.val,f.pts,34,(x,z,h,ry)=>{
      if(Math.abs(x-cx)>extent-6 || Math.abs(z-cz)>extent-6) return;
      if(!kerbFree(x,z,f) || access(x,z,.6) || indoors(x,z) || islandDaylight.lampNear(x,z,22)) return;
      const y=groundH(x,z), arm=f.val>7?1.5:.9, [u,v]=turn(0,-arm,ry);
      m.cyl(.075,.045,h+.1,6,"#5d625f",x,y-.1,z);
      m.beam([x,y+h-.25,z],[x+u,y+h+.05,z+v],.03,"#5d625f");
      m.box(.2,.09,.5,"#5d625f",x+u,y+h,z+v,{ry});
      m.box(.15,.03,.38,"#f3e3c4",x+u,y+h-.03,z+v,{ry,glow:NIGHT});
      islandDaylight.streetLamp(x+u,y+h-.05,z+v,{r:h>6?18:14});
    });
  }
  const indoors=(x,z)=>roofs.get(keyOf(x,z))?.some(o=>inside(o.f,x,z));
  // ---------- a new window ----------
  // It is drawn in small steps while the player still walks in the old one. Chunks keep what they planted, so it has to be
  // ready before a chunk comes into view that the old window doesn't hold: LIMIT metres from the middle.
  // The middle of the next one lies ahead of a straight walk, up to AHEAD metres. After a turn it lies where the player is.
  const START=36, LIMIT=60, AHEAD=24, left=[0,0];   // left: where the player was when the last window was begun
  function update(x,z) {
    const want=RF>152?300:200, fits=want===extent && U.uSplat.value===roadTexture;
    const from=w=>Math.max(Math.abs(x-w.cx),Math.abs(z-w.cz)), moved=from(now);
    if (fits && moved<LIMIT) {
      if (!steps && moved>START) {
        const dx=x-left[0], dz=z-left[1], way=Math.hypot(dx,dz)||1, ahead=clamp(way-12,0,AHEAD)/way;
        begin(x+dx*ahead,z+dz*ahead);
        left[0]=x; left[1]=z;
      }
      if (steps) draw((LOW?3:4)*lerp(1,3,smooth(START,LIMIT,moved)));
      else openAhead(x,z,LOW?1:2);
      return;
    }
    // An arrival, a very fast ride or another distance on the slider: all of it at once.
    if (want!==extent) resize(want);
    if (!steps || !fits || !(from(next)<LIMIT)) begin(x,z);
    left[0]=x; left[1]=z;
    draw(Infinity);
  }
  function resize(want) {
    // Chunks keep what they planted. Those built at the rim of the smaller
    // window lack houses, so all of them start again.
    extent=want;roadTexture.dispose();
    roadCanvas.width=roadCanvas.height=extent*(LOW?3.2:5.12);
    for(const [k,c] of CHUNKS) if(c.dist>130) {
      groundDrop(c);drop(c.far);drop(c.near);c.dead=true;CHUNKS.delete(k);delete CHUNKAT[slot(c.i,c.j)];
    }
    SCAN.rf=0;
  }
  function begin(x,z) {
    // Align to texels so window reflections stay fixed when the grid shifts.
    const pixel=400/(LOW?512:1024);
    empty(next);
    next.cx=Math.round(x/pixel)*pixel; next.cz=Math.round(z/pixel)*pixel;
    steps=rebuild(next);
  }
  function draw(budget) {
    const until=performance.now()+budget;
    use(next);
    try { while (!steps.next().done && performance.now()<until); }
    catch (e) { steps=null; throw e; }
    finally { use(now); }
  }
  function* rebuild(w) {
    const x=w.cx, z=w.cz;
    landscape.loadMalta();
    U.uLeaves.value ||= maltaCanopy.picture();
    startRoofGrid(x,z);
    coastMap(x,z);
    yield;
    const list=nearby(x,z,extent+15), features=nearby(x,z,extent+15,streetTiles), wide=lists[1];
    maltaCarParks.prepare(list);
    indexStreets(list);
    squares=w.squares=list.filter(f=>f.type===104);
    for(const f of list) if(f.type<100 && f.type!==10) indexArea(plots,f.x0,f.z0,f.x1,f.z1,f);
    yield* maltaCarriageways.fit(list,plots,x,z,extent);
    maltaShops.assign(x,z,list,streetIndex,extent);
    wide.reset(x,z); wide.houses.clear();
    islandDaylight.planLamps();
    // Trunks, lamps, benches and garden walls. They become solid last: the
    // walls look for free room between buildings and parked cars only.
    const street=[];
    maltaCanopy.begin(x,z,street);
    yield;
    paintLand(x,z,list,features);
    yield;
    const items=yield* buildHouses(list,wide);
    yield;
    yield* paintRoads(x,z,list,features,wide);
    paintNow();
    yield;
    yield* furnish(x,z,list,features,wide,items,street);
    yield* cut(wide,x,z);
    lists.reverse();
    readPaving(w);
    yield;
    // The light asks for these heights in the moment of the swap. Looked up once, they lie ready.
    for (let v=2-extent;v<extent;v+=4) {
      for (let u=2-extent;u<extent;u+=4) groundH(x+u,z+v);
      yield;
    }
    show(w);
    yield;
    tritonWater.update(x,z);
    yield;
    maltaPeople.refresh(x,z,list,streetIndex);
    yield;
    maltaTraffic.survey(x,z,list);
    steps=null;
  }
  // The finished window takes the place of the old one, all of it in the same picture.
  function show(w) {
    const x=w.cx, z=w.cz;
    for (const m of w.meshes) { m.geometry.setDrawRange(0,Infinity); m.frustumCulled=true; }
    [now,next]=[w,now];
    empty(next);
    use(now);
    U.uBox.value.set(x-extent,z-extent,2*extent,2*extent);
    maltaCanopy.show();
    maltaPools.show();
    islandDaylight.switchLamps();
    islandDaylight.survey(x,z,extent);
    U.uSplat.value=roadTexture;
    for (const t of [roadTexture,U.uRoofs.value,sea.material.uniforms.uCoast.value]) t.needsUpdate=true;
    STATS.built++;
  }
  function line(f,color,w) {
    const g=pavement;
    g.strokeStyle=color; g.lineWidth=w; g.beginPath();
    for (const [a,b] of f.pts) g.lineTo(a,b);
    g.stroke();
  }
  // A canvas collects its strokes. Reading a pixel makes it paint them now, a few at a time.
  const paintNow=()=>pavement.getImageData(0,0,1,1);
  // Small terraced plots along the axis of a field, with a number from 0 to 1 for what grows there. The far city paints the
  // same ones. Clips to the field and turns the canvas.
  function fieldPlots(g,f,draw) {
    const angle=f.val*Math.PI/180, x=(f.x0+f.x1)/2, z=(f.z0+f.z1)/2, r=Math.hypot(f.x1-f.x0,f.z1-f.z0)/2;
    const c=Math.cos(angle), s=Math.sin(angle);
    // Green in the picture from the air: sown. Pale: stubble. The rest is ploughed.
    const grown=(u,v,tone)=>{
      const seen=landColour(x+c*u-s*v,z+s*u+c*v);
      if(!seen) return tone;
      const [r,g,b]=seen, green=2*g-r-b;
      return green>30 ? .3*tone : .42+.28*tone+(r+g+b>400 ? .3 : 0);
    };
    g.save(); g.beginPath();
    for(const [a,b] of f.pts) g.lineTo(a,b);
    g.clip("evenodd"); g.translate(x,z); g.rotate(angle);
    for(let v=-r,row=0;v<r;row++) {
      const deep=18+26*hash2(row,f.id);
      for(let u=-r-40*hash2(row,f.id+1),plot=0;u<r;plot++) {
        const wide=34+58*hash2(plot,f.id+row);
        draw(u,v,wide,deep,grown(u+wide/2,v+deep/2,hash2(plot*31+row,f.id+9)));
        u+=wide;
      }
      v+=deep;
    }
    g.restore();
  }
  // Paint a moving material mask. Red selects paving, blue selects asphalt.
  // The terrain, its normals and the collision surface are the same triangles.
  function paintLand(x,z,list,features) {
    const g=pavement, scale=roadCanvas.width/(2*extent);
    g.setTransform(scale,0,0,scale,(extent-x)*scale,(extent-z)*scale);
    g.fillStyle="#000000"; g.fillRect(x-extent-1,z-extent-1,2*extent+2,2*extent+2);
    g.lineJoin=g.lineCap="round";
    // Built-up blocks, green spaces, foot plazas and open car parks, in
    // paint order. Use the same paving mask for vegetation placement.
    const finish=["#ff0080","#000000","#ff0080","#ff00ff"];
    // Blocks and squares are drawn on the map with a gap between them, where grass would grow in strips of a metre or two.
    // A village square has a footpath round it as well, so its paving reaches further out.
    const closing=[5,0,3,0], village="#ff5080";
    for (let layer=0;layer<finish.length;layer++) {
      g.fillStyle=finish[layer];
      for (const f of list) if (f.type===102+layer) {
        if(layer===2) g.fillStyle=maltaPaved(f);
        if(layer===3) g.fillStyle=maltaCarParks.finish(f);
        g.beginPath();
        for (const [a,b] of f.pts) g.lineTo(a,b);
        g.fill();
        if(!closing[layer]) continue;
        g.strokeStyle=g.fillStyle; g.lineWidth=g.fillStyle===village ? 7 : closing[layer]; g.beginPath();
        f.pts.forEach(([a,b],i)=>{
          const [c,d]=f.pts[(i+1)%f.pts.length];
          if(distance((a+c)/2,(b+d)/2)>9) { g.moveTo(a,b); g.lineTo(c,d); }     // the shore keeps its rock
        });
        g.stroke();
      }
      if(layer===1) for(const f of features) if(f.type>=117 && f.type<=119 || f.type===122) {
        // Green is free in the land mask. 220–255 encodes the axis of field rows.
        const green=f.type===117?220+Math.round(35*f.val/180):f.type===118?175:f.type===122?0:100;
        g.fillStyle="rgb(0,"+green+",0)";
        g.beginPath();
        for(const [a,b] of f.pts) g.lineTo(a,b);
        g.fill("evenodd");
        if(f.type===117) fieldPlots(g,f,(u,v,wide,deep,tone)=>{
          g.fillStyle="rgb("+(2+Math.round(56*tone))+","+green+",0)"; g.fillRect(u,v,wide,deep);
        });
      }
    }
    maltaCarParks.paint(g,list);
    if (Math.hypot(x-pub[0],z-pub[1])<260) {
      g.save(); g.translate(...pub); g.rotate(-angle);
      g.fillStyle="#ff0080"; g.fillRect(-37,-1,69,4); g.restore();
    }
  }
  // Houses with their walls and forecourts. Returns the lamps, benches and bins that fit along the streets.
  function* buildHouses(list,wide) {
    const g=pavement, streetItems=[];
    let drawn=0;
    for (const f of list) {
      if (f.type>101) continue;
      if (++drawn%50===0) paintNow();
      yield;
      if (f.type===100) {
        if(!f.shoulder) {
          const slabs=(f.x0-42788)**2+(f.z0-22322)**2<785**2;   // Valletta: stone slabs up to the walls
          line(f,f.walk?maltaPaved(f):maltaBrick(f)?"#ff5080":"#ff0080",f.val+(slabs?5.4:f.walk?.24:f.val<4?1.24:2.72));
        }
        if(f.shoulder || f.walk || f.portomaso || f.esplanade) continue;
        for (let i=1;i<f.pts.length && f.val>=4;i++) {
          const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,l=Math.hypot(dx,dz);
          const seed=f.id+i;
          for (let u=10;u<l;u+=24) {
            const side=hash2(seed,u)<.5 ? -1:1, off=side*(f.val/2+.4);
            const X=a+(u*dx-off*dz)/l, Z=b+(u*dz+off*dx)/l;
            if (!kerbFree(X,Z,f)) continue;
            if (maltaGuide.some(p=>(p.x-X)**2+(p.z-Z)**2<6**2)) continue;
            streetItems.push({x:X,z:Z,y:groundH(X,Z),ry:Math.atan2(-side*dz,side*dx),seed:seed+u,near:m=>malteseStreet(m,seed+u)});
          }
        }
      } else if(f.type<100) {
        house(f,wide);
        line(f,"#ff0080",2);
        g.fillStyle="#ff0080"; g.fill();
      }
    }
    return streetItems;
  }
  // The sloping stone bank of a town harbour, a strip along the line where the land begins.
  function paintBanks(g,cx,cz) {
    const STEP=4, SHORE=3.5, n=Math.ceil(2*extent/STEP), x0=cx-extent, z0=cz-extent;
    let above=null;
    g.beginPath();
    for(let j=0;j<=n;j++) {
      const row=Array.from({length:n+1},(_,i)=>distance(x0+i*STEP,z0+j*STEP)-SHORE);
      if(above) for(let i=0;i<n;i++) {
        const x=x0+i*STEP, z=z0+(j-1)*STEP, ends=[];
        if(!walled(x,z)) continue;
        const corners=[[x,z,above[i]],[x+STEP,z,above[i+1]],[x+STEP,z+STEP,row[i+1]],[x,z+STEP,row[i]]];
        corners.forEach(([a,b,d],k)=>{
          const [u,v,e]=corners[(k+1)%4], t=d/(d-e);
          if(d>0!==e>0) ends.push([lerp(a,u,t),lerp(b,v,t)]);
        });
        if(ends.length>1) { g.moveTo(...ends[0]); g.lineTo(...ends[1]); }
      }
      above=row;
    }
    g.strokeStyle="#ff0080"; g.lineWidth=13; g.stroke();
  }
  function* paintRoads(x,z,list,features,wide) {
    const g=pavement;
    paintBanks(g,x,z);
    // Footways must not erase the centre of a crossing road.
    maltaDistricts.paving(g,x,z);
    for(const f of list) if(f.type===100 && f.walk) line(f,maltaPaved(f),f.val);
    bayStreet.paving(g);
    portomaso.underlay(g);
    // Carry the brickwork to the outer kerb even when a footprint's
    // foundation buffer overlaps the pavement.
    for(const f of list) if(f.type===100 && !f.walk && !f.shoulder && f.flags&16384 && maltaBrick(f))
      line(f,"#ff5080",f.val+2.36);
    yield* maltaPavements.lay(wide,g,list,features,x,z);
    for(const f of list) if(f.type===100 && f.shoulder && !f.gravel && !f.walk && !f.aisle)
      line(f,"#0000ff",f.val+1.1);
    for (const f of list) if (f.type===100 && !f.walk && f.val>2) {
      const surface=f.aisle || (f.gravel?"#ff0000":f.setts?"#ff30a8":"#ff00ff");
      if(f.spots) maltaCarriageways.paint(g,f,surface); else line(f,surface,f.val);
    }
    maltaPavements.corners(g);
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
    portomaso.paving(g);
    maltaGardens.paving(g,x,z);
  }
  function* furnish(x,z,list,features,wide,streetItems,street) {
    const g=pavement;
    const furniture=features.filter(f=>f.type<117 && f.x0<x+125 && f.x1>x-125 && f.z0<z+125 && f.z1>z-125);
    const roadSolid=wall=>{
      const radius=(wall.r||Math.hypot(wall.w,wall.d))+.4;
      indexArea(solids,wall.x-radius,wall.z-radius,wall.x+radius,wall.z+radius,wall);
    };
    if(Math.abs(x-42394)<extent+8 && Math.abs(z-22626)<extent+8) vallettaSights.gateFront(wide);
    maltaRoads.draw(wide,x,z,g,roadSolid,list);
    yield;
    swieqi.draw(wide,x,z,list,roadSolid);
    maltaPools.draw(wide,x,z,features);
    yield;
    maltaDistricts.draw(wide,x,z,roadSolid);
    const shops=maltaShops.names(x,z,list,shopfronts);
    yield;
    const entry=streetAccess(x,z,shops), access=(u,v,r)=>piazza.open(u,v) || entry(u,v,r) || maltaStairs.near(u,v,Math.min(r,1)+.4);
    for(const item of streetItems) {
      if(access(item.x,item.z,1.1) || indoors(item.x,item.z)) continue;
      const parts=malteseStreetSolids(item.x,item.z,item.ry,item.seed);
      if(!parts || parts.some(p=>onCarriageway(p.x,p.z))) continue;
      item.y=maltaPavements.floor(item.x,item.z,item.y);
      add(objects,item.x,item.z,item);
      street.push(...parts);
      if(isLantern(item.seed)) lanternLight(item.x,item.y,item.z,item.ry);
    }
    maltaStreetFurniture(wide,furniture,streetIndex,x,z,roadSolid,access);
    yield;
    maltaCanopy.populate(x,z,streetIndex,pavement,list,access);
    yield;
    yield* maltaCarParks.furnish(wide,x,z,list,{extent,park,solid:roadSolid,
      thing:(u,v,ry,near)=>add(objects,u,v,{x:u,z:v,y:groundH(u,v),ry,near}),free:(u,v)=>!indoors(u,v) && !onCarriageway(u,v,false)});
    parking(list);
    yield;
    yield* maltaStreetEdges(wide,list,streetIndex,x,z,pavement,access,street);
    yield;
    lampRow(wide,list,access);
    street.forEach(roadSolid);
    yield;
  }
  // The window becomes a few long meshes of up to 65,000 corners, sorted by cells of 20 m: what lies outside the picture or the
  // reach of the shadows isn't drawn (engine/culling.js). CURVE visits neighbouring cells one after the other, so that every
  // mesh covers one part of town.
  const SIDE=20, ACROSS=64, SWAY=.6, part=new Builder();   // SWAY: room for flags and boats, which move in the shader
  const spread=v=>{ let r=0; for (let i=0;i<6;i++) r|=(v>>i&1)<<2*i; return r; };
  const CURVE=Uint16Array.from({length:ACROSS*ACROSS},(_,k)=>k).sort((a,b)=>rank(a)-rank(b));
  function rank(k) { return spread(k%ACROSS)|spread(Math.floor(k/ACROSS))<<1; }
  function* cut({n,ni,pos,col,lit,idx},x,z) {
    const cell=v=>clamp(Math.floor(v/SIDE)+ACROSS/2,0,ACROSS-1), all=ni/3;
    const home=new Uint16Array(all), ends=new Uint32Array(ACROSS*ACROSS+1), order=new Uint32Array(all);
    for (let t=0;t<all;t++) {
      const a=idx[3*t]*3;
      home[t]=cell(pos[a])*ACROSS+cell(pos[a+2]);
      ends[home[t]+1]++;
      if (t%50000===49999) yield;
    }
    yield;
    for (let k=0;k<ACROSS*ACROSS;k++) ends[k+1]+=ends[k];
    const fill=ends.slice();
    for (let t=0;t<all;t++) {
      order[fill[home[t]]++]=t;
      if (t%100000===99999) yield;
    }
    yield;
    const words=bytes=>new Uint32Array(bytes.buffer), allCol=words(col), allLit=words(lit);   // four bytes in one go
    const place=new Uint32Array(n);   // where a corner stands in the mesh of the moment, counted on through all of them
    let used=1, first=1, box=[], start=[], count=[];
    part.reset(0,0);
    for (const k of CURVE) {
      if (ends[k]===ends[k+1]) continue;
      const corners=3*(ends[k+1]-ends[k]);
      if (part.n+.7*corners>65000) close();   // 16 bits an index are enough up to there; a cell has some two corners a triangle
      part.room(corners,corners);
      const partCol=words(part.col), partLit=words(part.lit);
      const { pos:partPos, idx:partIdx }=part, before=used;
      let x0=1e9, y0=1e9, z0=1e9, x1=-1e9, y1=-1e9, z1=-1e9, ni=part.ni;
      start.push(ni); count.push(corners);
      for (let i=ends[k];i<ends[k+1];i++) for (let c=0, t=3*order[i];c<3;c++) {
        const a=idx[t+c], known=place[a];
        partIdx[ni++]=(known<first?used:known)-first;
        if (known>=before) continue;
        const u=pos[3*a], v=pos[3*a+1], w=pos[3*a+2];
        if (known<first) {
          const p=used-first;
          place[a]=used++;
          partPos[3*p]=u; partPos[3*p+1]=v; partPos[3*p+2]=w;
          partCol[p]=allCol[a]; partLit[p]=allLit[a];
        }
        if (u<x0) x0=u;
        if (u>x1) x1=u;
        if (v<y0) y0=v;
        if (v>y1) y1=v;
        if (w<z0) z0=w;
        if (w>z1) z1=w;
      }
      part.ni=ni; part.n=used-first;
      box.push(x0-SWAY,y0-SWAY,z0-SWAY,x1+SWAY,y1+SWAY,z1+SWAY);
      yield;
    }
    if (part.ni) close();
    function close() {
      const geometry=part.geometry();
      geometry.cells={box:Float32Array.from(box),start:Uint32Array.from(start),count:Uint32Array.from(count),
        bytes:geometry.index.array.BYTES_PER_ELEMENT};
      const mesh=new THREE.Mesh(geometry,MAT);
      mesh.position.set(x,0,z);
      mesh.customDepthMaterial=islandDaylight.shadowless;
      mesh.castShadow=mesh.receiveShadow=mesh.userData.still=true;
      mesh.userData.ring="in";
      stage(mesh);
      part.reset(0,0);
      first=used; box=[]; start=[]; count=[];
    }
  }
  // The finished mask, for groundAt(): the canvas may already show the next window by then.
  function readPaving(w) {
    const {width}=roadCanvas;
    w.paved=pavement.getImageData(0,0,width,width).data;
  }
  // Where the mask of the window in use says what the ground is at a spot: the place of its red in malta.paved, or -1 outside.
  function groundAt(x,z) {
    const size=roadCanvas.width, i=Math.floor((x-cx+extent)*size/(2*extent)), j=Math.floor((z-cz+extent)*size/(2*extent));
    return i>=0 && j>=0 && i<size && j<size ? 4*(i+size*j) : -1;
  }
  function plant(c,r) {
    for (const o of objects.get(c.key)||[]) c.wild.cmds.push(o);
    if (objects.has(c.key) || roofs.has(c.key)) return;
    const x=c.x+CH*r(), z=c.z+CH*r();
    const shore=distance(x,z);
    if (shore<0) {
      if (shore < -6 && shore > -26 && r()<.19) W3D.kit("luzzu",x,z,{ry:r()*TAU,solid:false,afloat:"x"});
      return;
    }
    if (Math.hypot(x-pub[0],z-pub[1])<24) return;
    if (paved[groundAt(x,z)]>0) return;
    const scrub=shore<18 || x>33000 && z>34500 || x>24900 && x<28200 && z<11200;
    if (scrub || r()<.52) W3D.put(x,z,m=>{
      for (let i=0;i<4;i++) {
        const a=i*2.4, dx=Math.cos(a)*i*.43,dz=Math.sin(a)*i*.43;
        const y=groundH(x+dx,z+dz)-m.y;
        m.blob(.88-i*.14,.41-i*.06,.62-i*.09,i%2?"#ad936f":"#cbb086",dx,y,dz,{rough:.29,glow:7});
        m.tuft(dx+.3,y,dz-.23,.54,"#596239","#9aa85d");
      }
    },undefined,{berth:1.5});
    for(let j=0;j<9;j++) {
      const u=x+r()*4-2,v=z+r()*4-2,h=groundH(u,v);
      if(h>.6) c.wild.grass.push([u,h,v,.24+r()*.44,"#7d7337",j%3?"#c9b266":"#7f8f4c"]);
    }
  }
  // The map opens in two parts. The square kilometres round Paceville come first (start.bin.gz), so that the game can begin.
  // The other islands follow while people already play. tools/split-malta.py has the same numbers.
  const HOME={i0:37,i1:41,j0:17,j1:21}, FIRST={x0:39300,x1:41600,z0:18800,z1:21100};   // tiles; where the first part is enough
  const inStart=(x,z)=>x>FIRST.x0 && x<FIRST.x1 && z>FIRST.z0 && z<FIRST.z1;
  let partial=false, hurry=false, first=null, all=null, begun=null;
  // Staircases are only built round the place where somebody begins. Another place waits for the rest.
  const atStart=(x,z)=>Math.hypot(x-begun[0],z-begun[1])<700;
  const late=(i,j)=>partial && !(i>=HOME.i0 && i<=HOME.i1 && j>=HOME.j0 && j<=HOME.j1);
  const whole=()=>Boolean(all) && !partial;
  // What a place needs: the first part, or everything.
  function open(x,z) {
    if(!inStart(x,z) || !MALTA_EARLY.start && !first || begun && Math.hypot(x-begun[0],z-begun[1])>250) return load();
    begun||=[x,z];
    return first ||= openData(true).catch(error=>{ first=null; throw error; });
  }
  // Everything, as fast as possible. gather() takes its time instead, while somebody plays.
  function load() {
    hurry=true;
    return gather();
  }
  function gather() {
    return all ||= (first ? first.then(openRest) : openData(false)).catch(error=>{ all=null; throw error; });
  }
  // The page has asked for the files already, before the scripts. A download that failed there gets a second try.
  function readBytes(name) {
    const early=MALTA_EARLY[name];
    delete MALTA_EARLY[name];
    return early ? early.catch(()=>maltaFile(name)) : maltaFile(name);
  }
  async function readLayer(name) {
    return new DataView(await unzipped(await readBytes(name)));
  }
  async function unzipped(bytes) {
    return new Uint8Array(bytes)[0]===31 ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : bytes;
  }
  // The four layers in start.bin.gz, each with its length in front.
  async function readStart() {
    const data=await unzipped(await readBytes("start")), sizes=new DataView(data), layers=[];
    for(let p=0;p<data.byteLength;) {
      const size=sizes.getUint32(p,true);
      layers.push(new DataView(data.slice(p+4,p+4+size)));
      p+=4+size;
    }
    return layers;
  }
  const readAll=()=>Promise.all([readLayer("islands"),...["streets","roofs","canopy"].map(name=>readLayer(name).catch(()=>null))]);
  let districtRequest;
  function loadDistricts() {
    return districtRequest ||= readLayer("districts")
      .then(maltaDistricts.load).catch(()=>{ districtRequest=null; });
  }
  // Rows of steps from one point to the next, 16 m apart, in half metres.
  function readGround(data) {
    const rows=data.getUint16(0,true);
    columns=data.getUint16(2,true);
    dem=new Uint16Array(rows*columns);
    for(let k=0,h=0;k<dem.length;k++) {
      if(k%columns===0) h=0;
      dem[k]=h+=data.getInt8(4+k);
    }
  }
  // Sixteen colours, then for each building: bytes since the last one, metres, colour and panels.
  function readRoofs(data,length) {
    surveyed.clear();
    if(!data || data.getUint32(0,true)!==length) return;
    const hex=k=>data.getUint8(k).toString(16).padStart(2,"0");
    roofColours=Array.from({length:16},(_,i)=>"#"+hex(4+3*i)+hex(5+3*i)+hex(6+3*i));
    for(let p=52,id=0;p<data.byteLength;p+=5) {
      id+=data.getUint16(p,true)+data.getUint8(p+2)*65536;
      surveyed.set(id,data.getUint8(p+3)|data.getUint8(p+4)<<8);
    }
  }
  // The picture of the open ground comes last and may be missing: the ground then keeps its own colours.
  async function readLand() {
    const w=LAND.w/LAND.step, d=LAND.d/LAND.step, blob=new Blob([await readBytes("land")],{type:"image/webp"});
    LAND.image=await createImageBitmap(blob,LOW?{resizeWidth:w,resizeHeight:d}:{});
    const canvas=Object.assign(document.createElement("canvas"),{width:w,height:d}), g=canvas.getContext("2d",{willReadFrequently:true});
    g.drawImage(LAND.image,0,0,w,d);
    LAND.pixels=g.getImageData(0,0,w,d).data;
  }
  // Puts the layers in place. Called a second time it adds what the first part left out; tiles in use stay open.
  function useLayers(base,details,roofs,canopy) {
    // Trees and roof colours are optional: without them the map stays playable, with those that it already has.
    if(canopy) maltaCanopy.load(canopy);
    if(roofs) readRoofs(roofs,base.byteLength);
    if(details) for(let p=0;p+8<=details.byteLength;) {
      const a=details.getInt16(p,true), b=details.getInt16(p+2,true), size=details.getUint32(p+4,true), known=streetTiles.get(key(a,b));
      p+=8;
      if(p+size>details.byteLength) break;
      if(known) known.data=details;
      else if(!late(a,b)) streetTiles.set(key(a,b),{x:a*1024,z:b*1024,start:p,end:p+size,data:details});
      p+=size;
    }
    buffer=base;
    const data=base.buffer, fresh=new Map();
    // The first bytes held the ground before it got a file of its own. They stay empty, so that no building changes its number.
    let p=4+buffer.getUint16(0,true)*buffer.getUint16(2,true);
    const n=buffer.getUint16(p,true); p+=2;
    for (let i=0;p<data.byteLength;i++) {
      const a=buffer.getInt16(p,true), b=buffer.getInt16(p+2,true), size=buffer.getUint32(p+4,true), k=key(a,b);
      p+=8;
      if (i<n) {
        const shore=new Int8Array(data,p,size);
        portomaso.shore(shore,a*1024,b*1024);
        coasts.set(k,shore);
      }
      // Negative column keys store the surface overlay for the same tile.
      else if (fresh.has(k)) fresh.get(k).more=[p,p+size];
      else if (!late(Math.abs(a),b)) fresh.set(k,{x:Math.abs(a)*1024,z:b*1024,start:p,end:p+size});
      p+=size;
    }
    for(const [k,tile] of fresh) if(!tiles.has(k)) tiles.set(k,tile);
  }
  async function openData(start) {
    const [layers,ground,valletta,marina]=await Promise.all([
      start ? readStart() : readAll(),
      readLayer("ground"),
      readLayer("valletta").catch(()=>null),
      readLayer("portomaso").catch(()=>null),
      loadDistricts()
    ]);
    partial=start;
    vallettaGround.load(valletta);
    portomasoGround.load(marina);
    useLayers(...layers);
    readGround(ground);
    await readLand().catch(()=>{});
    maltaCars.prepare();
    maltaSites.prepareProps();
    buildBeggars(...pub,angle);
    neighbours();
    maltaStreets.build(row);
    maltaRoads.build();
    keepTiles=true;
    paceville.terraces();
    for(const site of maltaDetails) if(!start || !maltaLater.has(site)) {
      site.build?.(row);
      if(site.flights) for(const _ of site.flights(start ? atStart : null));
    }
    keepTiles=false; closeTiles();
    schreiberStreet(...pub,angle);
    piazza.lettering(); // last, into the space left on the sign sheet
    ATLAS.tex.needsUpdate=true;
    farKeys.fill(0); // heights asked for while the streets were still being read
  }
  // The rest of the islands, a few milliseconds in each picture.
  async function openRest() {
    const layers=await readAll();
    let until=0;
    const breathe=async()=>{
      if(performance.now()<until) return;
      await frameDone();
      until=performance.now()+(hurry?30:3);
    };
    await breathe();
    partial=false;
    useLayers(...layers);
    keepTiles=true;
    try {
      // Unfolding the tiles takes most of the time: done before, the landmarks find them open.
      for(const t of [...tiles.values()]) if(maltaLater.reads(t.x,t.z)) for(const _ of opened(t)) await breathe();
      for(const site of maltaDetails) {
        if(maltaLater.has(site)) { until=0; await breathe(); site.build?.(row); }
        if(site.flights) for(const _ of site.flights((x,z)=>!atStart(x,z))) await breathe();
      }
    } finally { keepTiles=false; }
    ATLAS.tex.needsUpdate=true;
    farKeys.fill(0);
    farCity.refresh();
  }
  return {features:nearby,bounds,roofColour,solar,landColour,land:LAND,leave,nearby,levels,square,squares:()=>[...coasts.keys()],coastline:(i,j)=>coasts.get(key(i,j)),kinds,project,open,load,gather,late,whole,loadDistricts,landing,distance,height,update,plant,stage,groundAt,inside,roadside,onStreet,lampRoad,lampSpots,fieldPlots,sands,
    get solids() { return solids; }, get roofs() { return roofs; }, get paved() { return paved; }, get blocks() { return now.meshes; },
    pub:[...pub,angle],beggars:[pub[0]+.30,pub[1]-2.65,angle-Math.PI]};
})();
