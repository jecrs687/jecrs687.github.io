// Real metres, east and south, relative to 14.15 E, 36.1 N. The offset
// separates the archipelago from the original game and the Bay of Naples.
"use strict";
const malta = (() => {
  const kinds = ["yes","house","apartments","church","hotel","industrial","school","garage","commercial","greenhouse","roof","tower"];
  const pub = [40795.21, 19649.86], angle = Math.PI - .115;
  const bounds = { x0: 12000, z0: 1000, w: 38000, d: 35000 };
  const tiles = new Map(), coasts = new Map();
  let buffer, dem, columns, ready = false;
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
    const d = distance(x,z);
    if (d < -6) return -4;
    const e = Math.hypot(x-pub[0],z-pub[1]);
    const h = e < 36 ? lerp(altitude(...pub),altitude(x,z),smooth(14,36,e)) : altitude(x,z);
    // Keep the low waterfront streets flat right up to the quay edge.
    if (d<0) return Math.max(-4,d*.68);
    if (x>33260 && x<33630 && z>34600 && z<34796) return 58*smooth(0,17,d);
    return Math.max(1.5,maltaSites.level(x,z,paceville.level(x,z,maltaStreets.level(x,z,h)))) * smooth(0,Math.min(30,2.2 + Math.max(0,h-7)),d);
  }
  // Only the local kilometre tiles are expanded into JS arrays. Their compact
  // binary source stays in memory for return journeys.
  function decode(tile) {
    const list = [];
    for (let pos = tile.start; pos < tile.end;) {
      const id = pos, type = buffer.getUint8(pos), val = buffer.getUint16(pos+1,true)/10, n = buffer.getUint16(pos+3,true);
      pos += 5;
      const pts = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < n; k++,pos+=4) {
        const x = tile.x + buffer.getInt16(pos,true)/10, z = tile.z + buffer.getInt16(pos+2,true)/10;
        pts.push([x,z]);
        x0 = Math.min(x,x0); x1 = Math.max(x,x1); z0 = Math.min(z,z0); z1 = Math.max(z,z1);
      }
      // This narrow return in the satellite outline crosses the adjoining
      // terrace on Sant' Ursola. Retain the back wing and the actual frontage.
      if (type===0 && Math.abs(x0-42891.5)<.1 && Math.abs(z0-22428.5)<.1 && pts.length===24)
        pts.splice(13,3);
      const f={id,pts,type,val,x0,z0,x1,z1};
      if (paceville.include(f) && maltaSites.prepare(f) && !maltaStreets.overSteps(f)) list.push(f);
    }
    return list;
  }
  function nearby(x,z,r) {
    const found = [];
    for (const t of tiles.values()) {
      if (x < t.x-1024-r || x > t.x+2048+r || z < t.z-1024-r || z > t.z+2048+r) {
        t.list = null;
        continue;
      }
      for (const f of t.list ||= decode(t))
        if (f.x0 < x+r && f.x1 > x-r && f.z0 < z+r && f.z1 > z-r) found.push(f);
    }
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
    if (maltaStreets.ursulaLane(x,z) && cellAt(x,z)?.solids.some(s=>s.cam && touches(s,x,z,.36))) return false;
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
        const reach=f.val*.5+4.8;
        indexArea(streetIndex,Math.min(a,c)-reach,Math.min(b,d)-reach,
          Math.max(a,c)+reach,Math.max(b,d)+reach,{a,b,dx,dz,reach,len,road:f});
      }
    }
  }
  function touches(s,x,z,r) {
    const dx=x-s.x,dz=z-s.z;
    return Math.abs(dx*s.c-dz*s.s)<s.w+r && Math.abs(dx*s.s+dz*s.c)<s.d+r;
  }
  function park(road,x,z,c,s,seed) {
    if(Math.abs(x-cx)>205 || Math.abs(z-cz)>205 || maltaStreets.ursulaLane(x,z) || paceville.inLane(x,z)) return;
    if(Math.hypot(x-pub[0],z-pub[1])<15 || Math.hypot(x-40546,z-19504)<39 ||
       Math.hypot(x-42685,z-22475)<33 || distance(x,z)<3) return;
    // Leave intersecting carriageways, including the approaches, clear.
    for(const edge of streetIndex.get(keyOf(x,z)) || []) {
      const {a,b,dx,dz,len}=edge;
      if(edge.road===road || edge.road.val<3) continue;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1);
      if(Math.hypot(x-a-t*dx,z-b-t*dz)<edge.road.val*.5+3) return;
    }
    const y=groundH(x,z),car=maltaCars.spec(seed),w=car.length/2;
    const slope=(groundH(x+s,z+c)-groundH(x-s,z-c))*.5;
    const grade=(groundH(x+c*w,z-s*w)-groundH(x-c*w,z+s*w))/(2*w);
    if(Math.abs(slope)>.087 || Math.abs(grade)>.17) return;
    // Test both axles and the centre against kerbs, walls and prior cars.
    for(const t of [-w,0,w]) {
      const u=x+c*t,v=z-s*t;
      if(solids.get(keyOf(u,v))?.some(o=>touches(o,u,v,1.04))) return;
      if(cellAt(u,v)?.solids.some(o=>o.cam && touches(o,u,v,1.04))) return;
      if(roofs.get(keyOf(u,v))?.some(o=>inside(o.f,u,v))) return;
      for(const side of [-.81,.81])
        if(Math.abs(groundH(u+s*side,v+c*side)-y-t*grade-side*slope)>.075) return;
    }
    const hit={car:true,x,z,c,s,w,d:.825,y0:y-.35,y1:y+1.5,cam:true};
    indexArea(solids,x-3.5,z-3.5,x+3.5,z+3.5,hit);
    add(objects,x,z,{x,z,y,ry:Math.atan2(s,c),near:m=>maltaCars.draw(m,car),far:m=>maltaCars.draw(m,car,true)});
    maltaCars.shade(pavement,x,z,Math.atan2(s,c),car);
  }
  function parking(list) {
    for(const f of list) if(f.type===100 && f.val>=5 && f.val<=7) {
      for(let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,len=Math.hypot(dx,dz);
        if(len<13) continue;
        const side=hash2(f.id,i)<.5?-1:1, off=f.val*.5-.96;
        const c=side*dx/len,s=-side*dz/len;
        for(let t=6.5;t<len-5;t+=6.3) {
          const seed=f.id+i*317+Math.round(t*10);
          if(hash2(seed,117)>.62) continue;
          park(f,a+dx*t/len+s*off,b+dz*t/len+c*off,c,s,seed);
        }
      }
    }
  }
  function streetFace(x,z,nx,nz) {
    const lines=streetIndex.get(keyOf(x,z));
    if(!lines) return false;
    for(const {a,b,dx,dz,reach,len,road:f} of lines) {
      if(Math.abs(nx*dx+nz*dz)>.52*len) continue;
      const t=((x-a)*dx+(z-b)*dz)/(len*len);
      if(t*len < -1.7 || (t-1)*len>1.7) continue;
      const depth=(a+dx*t-x)*nx+(b+dz*t-z)*nz;
      if(depth>.4 && depth<reach) return true;
    }
    return false;
  }
  function house(f,wide) {
    const {pts,type,val,id,x0,z0,x1,z1} = f;
    const ys = pts.map(([x,z]) => groundH(x,z)), base = Math.min(...ys), high = Math.max(...ys);
    const small = Math.min(x1-x0,z1-z0)<5 || type===7 || type===9 || type===10;
    const floors = small ? 1 : type===3 ? 5 : type===4 ? 6 : type===5 ? 2 : 2 + Math.floor(hash2(id,41)*3);
    const top = maltaRoof(f,base,high + (val || floors*3.15));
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
      return (streetFace(mx,mz,nx,nz)?1:0) | (streetFace(mx,mz,-nx,-nz)?2:0);
    }) : null;
    const draw = (m,near) => paceville.draw(f,m,near,base,top) || maltaLandmarks(f,m,near,base,top) || malteseBuilding(m,local,top-base,kinds[type],near,id,fronts);
    if (Math.max(x1-x0,z1-z0)>34 || maltaRoof(f,0,0)>0) {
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
    for(const f of nearby(x,z,570)) {
      if (f.type>=100) continue;
      if(f.type===10) continue;
      if(f.site==="mercury") {
        maltaSites.tower(b,false,true);
        b.at(0,0,0,0);
        continue;
      }
      const w=f.x1-f.x0, d=f.z1-f.z0;
      if (w<5 || d<5 || w>130 || d>130) continue;
      const u=(f.x0+f.x1)/2, v=(f.z0+f.z1)/2;
      const h=height(u,v);
      if (h<=0) continue;
      b.box(w*.79, (f.val||9)+2, d*.79, "#dec59e",u,h-2,v);
    }
  }
  const roadCanvas = document.createElement("canvas");
  roadCanvas.width = roadCanvas.height = LOW ? 640 : 1024;
  const pavement=roadCanvas.getContext("2d",{willReadFrequently:true});
  const roadTexture = new THREE.CanvasTexture(roadCanvas);
  roadTexture.flipY = roadTexture.generateMipmaps = false;
  roadTexture.minFilter = THREE.LinearFilter;
  let roofGrid;
  function startRoofGrid(x,z) {
    if(!roofGrid) {
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=LOW?512:1024;
      roofGrid=canvas.getContext("2d",{alpha:false});
      const tex=U.uRoofs.value=new THREE.CanvasTexture(canvas);
      tex.flipY=tex.generateMipmaps=false;
      tex.minFilter=THREE.LinearFilter;
    }
    const scale=roofGrid.canvas.width/400;
    roofGrid.setTransform(scale,0,0,scale,(200-x)*scale,(200-z)*scale);
    roofGrid.fillStyle="black";
    roofGrid.fillRect(x-201,z-201,402,402);
    U.uRoofs.value.needsUpdate=true;
  }
  let cx = NaN, cz = NaN;
  // Paint a moving material mask. Red selects paving, blue selects asphalt.
  // The terrain, its normals and the collision surface are the same triangles.
  function leave() {
    if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); blocks=null; }
    for (const t of tiles.values()) t.list=null;
    objects.clear(); solids.clear(); roofs.clear(); streetIndex.clear();
    cx=cz=NaN;
  }
  function update(x,z) {
    if (Math.abs(x-cx)<60 && Math.abs(z-cz)<60 && U.uSplat.value===roadTexture) return;
    // Align to texels so window reflections stay fixed when the grid shifts.
    const pixel=400/(LOW?512:1024);
    cx=x=Math.round(x/pixel)*pixel; cz=z=Math.round(z/pixel)*pixel;
    landscape.loadMalta();
    startRoofGrid(x,z);
    objects.clear(); solids.clear(); roofs.clear();
    const list=nearby(x,z,215), g=pavement, scale=roadCanvas.width/400;
    indexStreets(list);
    const wide=new Builder();
    g.setTransform(scale,0,0,scale,(200-x)*scale,(200-z)*scale);
    g.fillStyle="#000000"; g.fillRect(x-201,z-201,402,402);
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
        g.beginPath();
        for (const [a,b] of f.pts) g.lineTo(a,b);
        g.fill();
      }
    }
    if (Math.hypot(x-pub[0],z-pub[1])<260) {
      g.save(); g.translate(...pub); g.rotate(-angle);
      g.fillStyle="#ff0080"; g.fillRect(-37,-1,69,4); g.restore();
    }
    for (const f of list) {
      if (f.type>101) continue;
      if (f.type===100) {
        line(f,"#ff0080",f.val+2.7);
        for (let i=1;i<f.pts.length && f.val>=4;i++) {
          const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b,l=Math.hypot(dx,dz);
          const seed=f.id+i;
          for (let u=10;u<l;u+=24) {
            const side=hash2(seed,u)<.5 ? -1:1, off=side*(f.val/2+.4);
            const X=a+(u*dx-off*dz)/l, Z=b+(u*dz+off*dx)/l;
            if (maltaStreets.ursulaLane(X,Z) || paceville.inLane(X,Z)) continue;
            if (Math.hypot(X-pub[0],Z-pub[1])<12 || distance(X,Z)<2) continue;
            add(objects,X,Z,{x:X,z:Z,y:groundH(X,Z),ry:Math.atan2(-side*dz,side*dx),near:m=>malteseStreet(m,seed+u)});
          }
        }
      } else if (f.type===101) add(objects,f.x0,f.z0,{tree:true,x:f.x0,z:f.z0});
      else {
        house(f,wide);
        line(f,"#ff0080",2);
        g.fillStyle="#ff0080"; g.fill();
      }
    }
    for (const f of list) if (f.type===100 && f.val>2) line(f,"#ff00ff",f.val);
    maltaStreets.paving(g,x,z);
    maltaSites.paving(g);
    parking(list);
    if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); blocks=null; }
    if (wide.n) {
      blocks=new THREE.Mesh(wide.geometry(),MAT);
      blocks.castShadow=blocks.receiveShadow=true; scene.add(blocks);
    }
    roadTexture.needsUpdate=true;
    U.uSplat.value=roadTexture; U.uBox.value.set(x-200,z-200,400,400);
  }
  function plant(c,r) {
    for (const o of objects.get(c.key)||[]) {
      if (o.tree) W3D.kit("palm_a",o.x,o.z,{solid:false,s:1.3});
      else c.wild.cmds.push(o);
    }
    if (objects.has(c.key) || roofs.has(c.key)) return;
    const x=c.x+CH*r(), z=c.z+CH*r();
    const shore=distance(x,z);
    if (shore<0) {
      if (shore < -6 && shore > -26 && r()<.19) W3D.kit("luzzu",x,z,{y:-.55,ry:r()*TAU,solid:false});
      return;
    }
    if (Math.hypot(x-pub[0],z-pub[1])<24) return;
    const k=roadCanvas.width/400;
    if (pavement.getImageData((x-cx+200)*k,(z-cz+200)*k,1,1).data[0]) return;
    const scrub=shore<18 || x>33000 && z>34500 || x>24900 && x<28200 && z<11200;
    if (!scrub && r()<.34) W3D.kit(r()<.5?"tree_small":"tree_pine",x,z,{s:.75+r()*.6,solid:false});
    else W3D.put(x,z,m=>{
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
  async function openData() {
    if (ready) return;
    const response=await fetch("/world/malta/islands.bin.gz?v=2");
    if (!response.ok) throw Error("Malta map unavailable");
    const bytes=await response.arrayBuffer();
    const data=new Uint8Array(bytes)[0]===31 ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : bytes;
    buffer=new DataView(data);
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
    schreiberStreet(...pub,angle);
    ATLAS.tex.needsUpdate=true;
    ready=true;
  }
  return {bounds,leave,nearby,skyline,project,load,landing,distance,height,update,plant,solids,roofs,inside,
    beggars:[pub[0]+.30,pub[1]-2.65,angle-Math.PI]};
})();
